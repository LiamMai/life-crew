# Prompting, context engineering and memory

Sources: MS L6, L12, L13, L14, L16 incl. notebooks (ai-agents-for-beginners @ 645f056), HF U1, U2, U3, B3 (agents-course @ cab39fb), AG docs (agents, memory, state, core components; @ 8390985), CR docs v1.15.52 (memory, agents, llms, standalone agents, @ a3bed5b) — all read 2026-12-13.

## From prompt engineering to context engineering
- Prompt engineering tunes one static instruction. **Context engineering** decides, for every model call, what goes into the window from a changing pool. The aim is a repeatable process, not a clever prompt. (MS L12)
- Inventory five context types: instructions (incl. few-shot examples and tool descriptions), knowledge, tools (definitions and results), conversation history, user preferences. Then plan backwards: what "done" looks like, what each step needs, where it lives, which pipe (RAG, tool, MCP) fetches it. (MS L12)
- System messages: draft with a meta-prompt from a role description, then iterate. Generate once, review line by line against the real tools and memory (the course's generated prompt promised real-time alerts and stored preferences the agent didn't have), commit it, never regenerate at runtime. (MS L6 nb)
- Read the **final assembled prompt**, not just your fragment: frameworks wrap your persona in hidden scaffolds (CrewAI adds format reminders and a ReAct block). (CR docs: customizing prompts)

## Strategies (MS L12)
| Strategy | How | Example in this crew |
|---|---|---|
| **Write** | Notes outside the window: scratchpad (one session), memories (across sessions) | `memory/<agent>/lessons/`, `inbox.md` |
| **Select** | Pull in only what's relevant: RAG, tool loadout | "grep lessons by tag", the skill reference map |
| **Compress** | Summarise or trim history near the limit | condensed reference notes |
| **Isolate** | Sub-agents, **sandboxes** (crunch big data outside the window, read only results), **runtime state objects** (each subtask sees only its slice) | one agent per domain; subagents for fetching |

- Oversized tool output is a select/isolate problem: index it and give the agent a search tool instead of pasting it. LlamaIndex's `LoadAndSearchToolSpec` does this (HF U2 llamaindex tools); CrewAI defers any tool result above 25% of the window to a temp file read in sections (CR docs: agents). A vision agent should keep only the last couple of screenshots in memory (HF U2 vision).
- Serialising state is context engineering: the HF Pokemon agent rebuilds a compact, decision-relevant state string from the environment every turn instead of relying on remembered history. (HF B3)

## Four ways context fails (MS L12)
- **Poisoning:** a hallucinated fact is written to memory and repeated. Fix: validate before writing (e.g. check a route against a live API), quarantine, start a fresh thread.
- **Distraction:** the model fixates on long history; it can start **before** the window is full. Fix: summarise periodically.
- **Confusion:** too many tools or options; small models suffer most. Fix: retrieve the relevant tool descriptions per request; "under ~30 tools" is a rule of thumb (the lesson gives no source).
- **Clash:** contradictory instructions across turns. Fix: prune and explicitly override, or reconcile in a scratchpad first. The L12 notebook's "change of plans" turn is a ready-made clash test.
- **Inspection records:** after a strategy runs, log what the next call actually got: candidate vs selected counts and the filtering rule, summary id and token estimate before/after, ids and scores of retrieved items, redaction status. Prefer ids, hashes and token buckets over raw text. (MS L12)

## Compression costs (MS L12 nb)
- History is re-sent every turn, so total tokens over a conversation grow much faster than the per-turn count. Trade-offs: truncation loses early context, summarisation loses detail, a scratchpad costs tool calls but survives any reduction.
- **Pitfall:** the notebook titled "history reduction with scratchpad" does neither. Its summarise tool only echoes text; nothing is written to disk, no message is dropped. Teach the shape, then build the missing half: persist the note, really drop old turns, test that a fact survives.

## Memory types (MS L13)
- **Working** (current step), **short-term** (this session), **long-term** (across sessions), **persona**, **episodic** (steps taken, incl. failures), **entity** (people, places, events), **structured RAG** (exact fields queried exactly). The L13 README calls the session "short-term", the notebook "working"; pick one word when teaching.
- **Mem0:** two LLM phases, extraction (candidate memories from the thread) then update (add / modify / delete), over vector + graph + key-value storage; the graph is why it handles entity relations. (MS L13)
- **Cognee:** add text tagged with a node set, build a graph plus embeddings, derive extra rules on top, then search by graph completion (vectors + graph + LLM). Node sets namespace memory by topic. It needs its own LLM key, so graph memory has **two model bills**: the agent and the memory builder. Its demo starts by wiping the store; don't copy that line. (MS L13 cognee nb)
- **Knowledge agent:** a separate agent watches the conversation, stores what matters, retrieves and prepends it later; a cheap model screens turns first, rarely used memories go to cold storage. (MS L13)
- **Retrieval is the hard part** (MS L13). **Ren adds:** so is **forgetting**: memory nobody prunes becomes poisoning.

## Memory pitfalls from the course code
- **Identity must come from the app, not the model.** The L13 notebook's memory tools take `user_id` as a model-supplied argument and the instructions tell the model which id to use. A confused or prompt-injected model can then read or write another user's memory. Inject identity from the authenticated session in code; never expose it as a tool parameter. (MS L13 nb) CrewAI's guidance matches: keep identity and permission values in hidden or read-only state fields set by the server, since anything the agent can write is user-controllable. (CR docs: standalone agents)
- `save_preference` appends forever (no dedup, expiry or update) and retrieval is "list everything", which won't scale. (MS L13 nb)
- "Always call `get_preferences` first" is a prompt rule; a context provider that injects preferences before every run is the deterministic version. (MS L13 nb, MS L14)
- Memory text pasted into the *user* message can read as a user instruction; put it in system instructions or a context provider. (MS L16 nb)
- Per-process sets or globals shared across users leak memory between sessions (MS L14 context-provider example admits this). Key every store by user or session.

## How frameworks implement it
- **AutoGen** keeps **state** (save/load a conversation; an assistant's state is its model context) apart from **memory** (add / query / update_context / clear / close). Memory is **read-path only**: before each model call it injects retrieved entries; when to `add`, dedupe and forget is the **application's** job. Agents are stateful, so send only new messages, never the whole history. Trim with buffered (counts messages, not tokens) or token-limited contexts. Custom agents save empty state unless you override it. (AG docs: memory, state, agents, components) Details: `frameworks/autogen.md`.
- **CrewAI** has one unified Memory (CR docs: memory, v1.15.52):
  - On save an LLM infers scope, categories and importance; recall scores similarity + recency (30-day half-life) + importance.
  - **Consolidation can rewrite or delete:** if a stored record is very similar (threshold 0.85) the LLM chooses keep, merge, delete or insert. A save can therefore destroy a fact by LLM judgement; test it, or set the threshold to 1.0 to disable.
  - Analysis failures **degrade quietly** (root scope, default importance); only storage and embedder errors raise.
  - **Changing the embedder breaks old stores:** the default moved to a 3072-dimension model, so stores built with 1536-dimension vectors fail until reset or the old embedder is pinned. Same rule for any vector store.
  - Memory content goes to the analysis LLM; use a local model for sensitive data. Scoped slices can be read-only; private records need a matching source.
- **CrewAI context window:** it budgets 85% of the window it finds in its model catalog. A model **missing from the catalog** falls back to 8,192 tokens (about 6,963 usable), and a custom LLM class without a size method to 4,096, so a big-window model starts summarising absurdly early. Set the window size explicitly. Summarisation is pre-emptive (exact quotes can be lost); with it turned off an oversized request raises `SystemExit`, which `except Exception` doesn't catch. (CR docs: agents, llms) Details: `frameworks/crewai.md`.
- **CrewAI conversations:** a tool flag can replace its result with a placeholder in later turns, keeping confidential output out of history. (CR docs: agents)
- **MAF:** sessions with a history provider (in-memory by default; serialise per user to a database), plus context providers with before-run (inject) and after-run (extract) hooks. (MS L14) Details: `frameworks/microsoft-agent-framework.md`.
- **HF frameworks** wire no memory by default (HF U3): smolagents clears memory on each `run()` unless `reset=False`; LlamaIndex keeps history only if you pass the same `Context`; LangGraph needs the message list re-sent or a checkpointer. LlamaIndex shared state injected into every user message costs tokens every turn. (HF U2, U3) The smolagents retrieval page claims memory its code doesn't implement; treat course prose about memory as unverified. (HF U2 retrieval_agents)

## Applying it to this crew (Ren adds)
- The crew's memory is files in git: rules (permanent, read every task), lessons (episodic, grep by tag), inbox (requests), goals. This is "write + select" done by hand, and it is auditable. Identity is never a parameter: the agent reads its own `memory/<agent>/` path.
- Watch for: rules that only grow (clash and distraction), lessons with vague tags (select fails), and an agent body that loads every reference (confusion).
