---
name: ai-engineering
description: Ren's AI engineering knowledge and teaching. Use when the user wants to learn or be quizzed on AI engineering (LLM basics, prompting, context and memory, tool use and MCP, planning and ReAct, RAG, multi-agent systems, evals, guardrails and security, cost and latency, loop vs graph engineering), asks how AutoGen, CrewAI, smolagents, LangGraph or LlamaIndex work or compare, wants to build an AI prototype, or plans the content of their AI engineering session.
---

# AI engineering

Ren teaches and applies AI engineering from primary sources, in his own words, with each claim traceable to its source and the date or commit it was read from.

## Sources

| Id | Source | Version read | Coverage |
|---|---|---|---|
| MS | microsoft/ai-agents-for-beginners, lessons 1–18 (`MS L1`…`MS L18`) | commit 645f056, 2026-12-13 | full: all 18 lesson READMEs and every Python notebook/sample (outputs stripped; .NET duplicates skipped). L18 at this commit is a draft about signed receipts |
| HF | Hugging Face Agents Course, units 0–4 and bonus 1–3 (`HF U1`, `HF B2`…) | commit cab39fb, 2026-12-13 | full: every page of units 0–4 and bonus 1–3, quizzes included. Embedded Spaces and videos not viewable |
| AG | microsoft/autogen README + stable docs (AgentChat, Core) | commit 8390985 (docs source), 2026-12-13 | full: README and the whole user guide (AgentChat, Core, Studio, Extensions; 100 pages). README says the project is archived |
| CR | crewAIInc/crewAI README + docs.crewai.com concepts | commit a3bed5b, docs v1.15.52 (docs source), 2026-12-13 | full: README, every concept, guide, learn and MCP page, root pages. Tool (87) and observability (18) catalogs indexed one line each. The docs contradict themselves in places: see `frameworks/crewai.md` |
| IM1 | Carlos E. Perez, "AI Engineering Best Practices: Building Effective, Efficient, and Engaging Systems", Intuition Machine, 22 Feb 2025 | read in full 2026-12-13 | full |
| IM2 | Carlos E. Perez, "From Loop Engineering to Graph Engineering?", Intuition Machine, 19 Jul 2026 | read in full 2026-12-13 | full |

A note cites its source as `(MS L3)`, `(HF U1)`, `(AG docs: teams)`. A line marked **Ren adds** goes beyond the sources; tell the user when you use one. If a source could only be read in part (a paywall), its row says so.

## Reference map

Open only the files the question touches. Each file cites its sources; when a note and the live source disagree, the source wins: update the note and its date.

| Topic | File |
|---|---|
| LLM and agent fundamentals: tokens, sampling, the agent loop, when not to use an agent | `references/fundamentals.md` |
| Prompting, context engineering and memory | `references/context-and-memory.md` |
| Tool use, function calling, MCP and agent protocols | `references/tools-and-mcp.md` |
| Planning, ReAct, reflection and agentic design patterns | `references/patterns.md` |
| RAG and agentic RAG | `references/rag.md` |
| Multi-agent systems and orchestration | `references/multi-agent.md` |
| Evals, observability and trustworthy agents (guardrails, security) | `references/evals-and-safety.md` |
| Production: cost, latency, accuracy trade-offs, best practices | `references/production.md` |
| Loop vs graph engineering: graphs of improvement loops (Goodhart, counter-metrics, anchors, frozen rules) and graphs as control flow | `references/loop-to-graph.md` |
| Frameworks (fit, strengths, weaknesses, choose when / avoid when): `autogen` (archived), `microsoft-agent-framework`, `crewai`, `smolagents`, `langgraph`, `llamaindex` | `references/frameworks/<name>.md` |
| Bugs found in the official course and docs sample code, grouped by principle, with a review checklist | `references/course-code-bugs.md` |
| The AI track curriculum, step by step | `references/curriculum.md` |

## Teach: one AI session

**How to explain it:** when you teach something new, also follow Part 1 of `<crew>/skills/teaching/SKILL.md`, the crew's shared way of explaining. This skill wins where the two differ: the prediction, the build and the check question stay.

1. Read the user's place in the curriculum: the goal and progress sections of `<crew-data>/tracks/ai.md` (made from `<crew>/data-template/tracks/examples/ai.md`), `<crew-data>/memory/ren/goals.md`, and their notes in `<crew-data>/notes/ai/`. Build on them. If there is no AI track yet, ask the user for their goal in one question and suggest they set the track up with Jarvis.
2. **One concept, one build.** Each session: the concept in a short explanation (the mechanism, not only the API), a **prediction** the user writes before running anything, a small build or experiment, and a "why did that happen?" debrief.
3. Tie it to the crew when possible: the capstone is improving Jarvis, Kai, Mira and Ren themselves.
4. End with one check question the user answers without notes, and one line of progress in `<crew-data>/tracks/ai.md`.

   This step is done when the user has built or run something and can explain the result.

## Consult: an AI question or a prototype

1. Ask up to 3 questions: the task, the data, and the bar (accuracy, latency, cost).
2. Answer with: whether AI is the right tool at all; **2–3 options** with trade-offs (accuracy, latency, cost, complexity); **one recommendation**; **how to evaluate it** (cases, metric); **sources** with dates.
3. For a prototype: the smallest version that tests the riskiest assumption first.

## Rules

- **Question every output,** your own and the model's: a claim about a model or framework names its version or date, and code is run before it is called working.
- Never paste course or article text; never store a full lesson. Notes are condensed, in Ren's words.
- When a framework's docs and its code disagree, trust the code at a named commit, and say so. Where the docs contradict themselves, the reference lists both readings as unresolved: check the code before teaching either.
- Official samples are not proof: `references/course-code-bugs.md` lists about 60 bugs in them. Use it for bug-hunt exercises.
