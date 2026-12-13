# RAG and agentic RAG

Sources: MS L5, L9, L13, L17 incl. notebooks (ai-agents-for-beginners @ 645f056), HF U1, U2 (smolagents retrieval, llamaindex), U3 (agents-course @ cab39fb), CR docs v1.15.52 (knowledge, tools catalog; @ a3bed5b), AG docs (memory, @ 8390985), IM1 — read 2026-12-13.

## Plain RAG vs agentic RAG
- Plain RAG retrieves once, then generates. **Agentic RAG** loops: the model plans, calls a retrieval tool, judges the result, rewrites the query or switches source, and repeats until it has enough evidence; state stops it repeating failed queries. (MS L5)
- Retrieval is **several tools chosen per need** (web, search index, SQL), not one pipeline. (MS L5)
- Named techniques: query reformulation, decomposition (split a multi-part question), expansion (several phrasings), cross-encoder re-ranking, multi-step retrieval, multi-source integration, result validation. (HF U2 retrieval_agents)
- Why an agent: the data isn't in training, it changes, exact details matter, and retrieval combines with other tools. (HF U3)
- Cost: each loop adds latency, tokens and unpredictability. Worth it for correctness-first work, messy sources, long workflows; not for one lookup on a stable corpus. (MS L5)
- **Preload vs retrieve:** a small, stable fact table can sit in the context (fast, no failure mode, but costs window every call); retrieve on demand when the corpus is big or changing. (MS L9) CrewAI knowledge is the preload style: a fixed top-k injected whether needed or not. (CR docs: knowledge)

## The pipeline
Load → split into chunks → embed → store → retrieve → synthesise → evaluate. (HF U2 llamaindex)
- Embeddings come from **encoder** models (HF U1 what-are-llms). **Use the same embedding model at query time as at ingestion**; a mismatch fails silently or as a dimension error. (HF U2 llamaindex) Changing the embedder on an existing store breaks it: reset and re-embed (CR docs: knowledge).
- **Chunking decides quality.** AutoGen's example slices fixed 1,500-character chunks that cut sentences (k=3, threshold 0.4) and says production needs smarter chunking and metadata filters (AG docs: memory). The smolagents recipe uses 500-character chunks with 50 overlap and BM25 k=5 (HF U2). Treat all these as toy values. For small structured records (a guest list), **one record per document** beats chunking (HF U3).
- **BM25** (lexical) needs no embeddings and suits name lookup; it misses paraphrases (HF U3). **Ren adds:** hybrid (BM25 + vectors) is the usual production default.
- **Structured RAG:** parse fields into records and query them exactly (MS L13). SQL as retrieval needs the real schema in the prompt, **parameterised** queries (MS L9's sample builds SQL with f-strings: injectable) and a read-only role (MS L4).
- **Two-stage retrieval:** cheap recall, then an LLM re-ranks and scores candidates (MS L9). A hand-weighted relevance score (category, price, location) is the baseline to beat first (MS L9).
- **Contextual retrieval** (document context added to each chunk before embedding) reportedly lifts retrieval quality about 35% (IM1, quoting Anthropic, Feb 2025).
- "Corrective RAG" in MS L9 means re-searching after user feedback; it is **not** the CRAG paper's retrieval evaluator. Don't cite L9 for CRAG. (MS L9, reader's knowledge)

## LlamaIndex specifics (HF U2 llamaindex)
- Index → `as_retriever` (scored nodes), `as_query_engine` (one answer), `as_chat_engine` (with memory). Synthesisers: `refine` (one call per chunk, costliest), `compact` (default), `tree_summarize`.
- Evaluators catch different failures: faithfulness (supported by context), answer relevancy (addresses the question), correctness. Faithful-but-irrelevant and relevant-but-unfaithful are both possible. They are LLM judges; validate them.
- **Utility tools** for big tool output: `OnDemandToolLoader` loads, indexes and queries in one call; `LoadAndSearchToolSpec` splits any tool into "load" and "search", so large results go into an index, not the context. Details: `frameworks/llamaindex.md`.

## Framework defaults (CrewAI knowledge, v1.15.52, as of 2026-12-13)
- Default store is a **per-process temp Qdrant folder**, deleted on exit: nothing persists and every process re-embeds. A fixed local path allows one process at a time; share via a Qdrant server or Chroma. Data indexed under the old Chroma default is not migrated. (CR docs: knowledge)
- **Score threshold 0.35 is permissive:** scores are cosine rescaled to 0–1 as (cos+1)/2, so 0.35 ≈ raw cosine −0.3. Raise it (0.5+) if junk comes back. Top 3 results by default.
- Default embedder is OpenAI's small embedding model even when the LLM is another vendor's; many crewai-tools search tools also default to OpenAI embeddings: a hidden key dependency. (CR docs: knowledge, tools catalog)
- **Collections are keyed by agent role** (`knowledge_<role>`): two agents with the same role share one, and renaming a role orphans its data. Keep roles unique and stable.
- Before searching, the agent's LLM rewrites the task into a query: one hidden call per task. Chunk-size defaults are undocumented; set them in tests. Details: `frameworks/crewai.md`.
- **Local RAG:** local embeddings + Chroma + a small model for privacy and zero token cost (MS L17). But the L17 notebook's `chromadb.Client()` is **in-memory**, not "on disk" as the README says; persistence needs a persistent client with a path. (MS L17 nb)

## Evaluate retrieval separately from the answer
- **The MS L5 bug:** the notebook's search tool matches if *any* query word is a substring of a document. Short words ("a", "in", "to") occur in every document, so any sentence-length query returns the whole corpus, and the agent still answers correctly with **no real retrieval**. A good final answer proves nothing about the retriever. Log what each retrieval returned, score it on its own (hit rate, precision, miss rate), then score the answer. (MS L5 nb)
- "ALWAYS search first" is an instruction, not a guarantee; if retrieval must happen, call it in code and inject the result. (MS L5 nb)
- A "checker" that re-searches the same source with the same model catches retrieval misses, not errors in the knowledge base; a real checker needs different information. (MS L5 nb)
- **Silent fallbacks** are worse than misses: the L13 hotel search returns the first three hotels when nothing matches, so a bad query yields plausible irrelevant results. Return an explicit "not found". (MS L13 nb)
- Ready-made eval data: MS L5's knowledge base supports a numeric-plus-month case ("175 a day, April": Barcelona fits, Paris just over, Cape Town wrong season); its `document.md` insurance policy supports answerable, excluded and **absent** questions (a dental limit it never states). (MS L5)

## Failure modes
- Irrelevant or wrong content trusted as fact; query rewrites that get worse; loops without a cap; no trace of what was retrieved. Keep an audit trail of queries, sources and reasoning. (MS L5)
- The agent inventing an answer when the data has none. HF U3's retriever returns a fixed "no matching guest" string but nothing tests that path. **Ren adds:** the absent-answer case ("I don't know") is the single most valuable RAG eval.
- Course prose overclaims: HF U2 says its retrieval agent stores information for later, but the code persists nothing; HF U3 states a "no politics" rule that is never implemented. Check the code, not the claim. (HF U2, U3)
- Live or random tool outputs (weather, download counts) make expected answers drift between runs; stub them in tests. (HF U3)
