# Changelog

Versions follow [semver](https://semver.org): a new agent or skill is a minor version, a rule or text change is a patch.

## 0.2.0

- New agent **Ren**, the AI engineer: reviews and improves the crew's agents and skills by proposal only, checks changes with eval cases, designs new agents, and teaches an AI engineering track. Skills `agent-engineering` (a 12-point review rubric, gate, workflow and framework modes) and `ai-engineering` (sourced notes on LLMs, context and memory, tools and MCP, RAG, multi-agent systems, evals, production, loop vs graph engineering, AutoGen, Microsoft Agent Framework, CrewAI, smolagents, LangGraph, LlamaIndex, and a staged curriculum).
- `evals/README.md`: the eval-case method; cases live in the data repo (`evals/<agent>/cases.md`).
- Jarvis: proposals from Kai, Mira and Ren go to `plan/proposals.md` and are closed yes/no at the Weekly Review; the review tracks planned vs done minutes, counts every change toward its cap, and edits the weekly template in place with `plan/history.md`; the Minimum is defined in one place, frozen, comes first and is logged in parts.
- Kai: secrets files stay closed in every task; states the assumed situation before a recommendation; stops at the system view and hands AI design to Ren; the system-design spoiler gate runs before any case file is opened (`memory/kai/case-progress.md`).
- Mira: round rules come only from the learner's question bank and week plan; a Point is fixed only when the next real or mock test has no miss on it; a lean start step; proposals and hand-offs to Kai and Ren.
- `data-template/`: Ren's memory, `plan/proposals.md`, `plan/history.md`, `tracks/examples/ai.md`, `evals/`.
- Glossary, Mira's method notes and the question-bank and language templates: a Point becomes a Reminder Point after it is right in 3 different sessions since its last miss; the Point Round and Right Items are retired; the rules are written once, in the Question Bank.
- `skills/backend/references/dotnet.md`: nullable reference types, middleware for cross-cutting concerns, when to use which pattern, `using`/`await using`.

## 0.1.2

- `core/persona.md`: when a fact depends on a version (a framework, an API, an exam format), agents say which version or date it comes from.

## 0.1.1

- `core/persona.md`: clearer heading for the growth principles.

## 0.1.0

- First public version: Jarvis (coach and professor), Kai (senior full-stack engineer) and Mira (language teacher).
- Jarvis's skills: `onboard`, `today`, `checkin`, `weekly-review`, `lesson`, `mistake`, `interview`, `experience`.
- Kai's skills: `backend`, `frontend`, `system-design`. Mira's skills: `language-teaching`, `test-review`.
- `data-template/` for a private data repo; `scripts/install.mjs` for Claude Code, Copilot, Codex and Cursor, with `--data` for web sessions; scheduled-task templates in `cloud/`.
