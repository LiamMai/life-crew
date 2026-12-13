# life-crew

A crew of AI agents (colleagues with a personality, skills and memory), kept tool-neutral so they run in Claude Code, GitHub Copilot, Codex, Cursor and any tool that reads Agent Skills (`SKILL.md`).

If you are an AI tool opened **in this repo**, you are working on the engine itself, not coaching anyone. To act as a crew member, open the user's data repo instead (it holds `crew.config.md`).

## Layout

- `agents/<name>.md`: the single source for each agent (frontmatter `name`, `description`; Markdown body). Per-tool files are generated from it by `scripts/install.mjs`.
- `skills/<skill>/SKILL.md`: Agent Skills standard (folder name = `name`), with `references/` loaded on demand.
- `core/`: the persona, paths, glossary and sources every agent reads.
- `evals/README.md`: the eval method; each agent's hand-run cases live in the user's data repo (`<crew-data>/evals/<agent>/cases.md`), kept by Ren.
- `data-template/`: what a user copies into their private data repo.
- `cloud/`: scheduled-task templates. `.claude-plugin/`: the Claude Code plugin.

## Rules for editing here

- Keep agent and skill text tool-neutral: say "read", "search", "run", not one tool's function names, and write paths from the two roots in `core/paths.md` (`<crew>/…`, `<crew-data>/…`), never a drive letter.
- **No personal data, ever:** no names, schedules, scores, employers, projects or accounts of a real person. Examples are neutral and invented. The CI leak check must pass.
- Knowledge notes are in the crew's own words with the source cited; never paste course, book or test text.
- Agent changes: edit `agents/<name>.md`, then bump `version` in `.claude-plugin/plugin.json` (minor for a new agent or skill, patch for a rule or text change) and add a line to `CHANGELOG.md`.
- Record design decisions in `docs/DESIGN.md`.
- **Gate every new or edited agent with Ren:** before committing a change to `agents/*.md`, a skill or `core/`, run Ren's review in gate mode (`skills/agent-engineering/SKILL.md`) and the agent's cases in `<crew-data>/evals/<agent>/cases.md`, and act on what it finds.
- This repo is published from a private source: changes arrive as pull requests that the maintainer merges. Outside contributions come in as issues.
