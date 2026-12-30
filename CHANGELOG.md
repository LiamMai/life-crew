# Changelog

Versions follow [semver](https://semver.org): a new agent or skill is a minor version, a rule or text change is a patch.

## 0.3.0

- New agent **Vera**, the feature checker: tests a finished feature, PR or branch against its ticket (happy flow first, then about five edge cases by risk), labels every check RAN, READ or NOT CHECKED, and never edits the code.
- New agent **Lumi**, the explainer and general teacher: explains code, tickets and business processes in both directions, in chat or as an offline HTML page in the user's two languages, and teaches topics no other agent owns. Skill `teaching`: a shared way of explaining that Kai, Mira and Ren also follow, and Lumi's lessons.
- New skill `upgrade-version` (Kai): version upgrades in any stack, deep for .NET, with local tests.
- Jarvis: at most one page from Lumi a day, inside an existing Session, with no added minutes; the Check-in logs it and the Weekly Review checks if it helps. `lesson` hands topics outside the Tracks to Lumi.
- Kai: simplifies first, follows the conventions of the code, writes for the human reader, covers the real risks and stays inside the ticket. `backend` and `frontend` list the conventions to look for.
- Ren: writes explicit rules and follows the conventions of the place; the review rubric rewards explicit rules over short ones.
- Mira: `round-items.md`, how to vary the items of a round and explain a miss.
- `interview`: questions from learned topics and own work, with deeper follow-ups.
- `core/persona.md`: easy to read matters more than short.
- `data-template/`: memory folders for Vera and Lumi, and every crew member in `crew.config.md`.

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
