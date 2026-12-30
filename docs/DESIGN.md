# Design: life-crew

## 1. What this is

A crew of AI agents, each a colleague with a personality, skills and memory in git:
- **Jarvis:** coach and professor. Plans each day around the user's Tracks, runs check-ins, weekly reviews, lessons, mistake reviews, mock interviews and CV help.
- **Kai:** senior full-stack engineer. Code, review, debugging, system design.
- **Mira:** language teacher. Research-based method for any language and any exam.
- **Ren:** AI engineer. Reviews and improves the crew's agents, teaches AI engineering.
- **Vera:** feature checker. Tests a finished feature against its ticket and reports; never edits the code.
- **Lumi:** explainer and general teacher. Explains only; teaches topics no other agent owns.

## 2. Engine and data are separate

| Root | Repo | Visibility | Holds |
|---|---|---|---|
| `<crew>` | `life-crew` | public | agents, skills, core rules, the data template |
| `<crew-data>` | the user's data repo | **private** | config, profile, Tracks, plans, logs, reviews, memory |

Why: users can pull engine updates without merge conflicts in their own data, and personal data never sits in a repo that is public or forked. Agents treat `<crew>` as read-only and write only to `<crew-data>`.

## 3. Tool-neutral

- One source file per agent (`agents/<name>.md`) and the Agent Skills standard (`skills/<name>/SKILL.md`).
- Text says "read", "search", "run" (never one tool's function names) and writes paths from the two roots, never a drive letter.
- `scripts/install.mjs` generates each tool's agent format (Copilot, Cursor, Codex) and links the skills into `~/.agents/skills`. Claude Code on a computer uses the plugin (`.claude-plugin/`).

## 4. Web (cloud) sessions

- A web session attaches both repos; its git proxy can push only to attached repos.
- Plugins aren't installed in cloud sessions, but a repo's committed `.claude/agents/` and `.claude/skills/` are. So `install.mjs --data <path>` writes project agents and skill stubs into the data repo, where they are committed. Each stub tells the agent to read the real skill in `<crew>`.
- Git is the sync: pull (`--ff-only`) at the start of every task, push at the end. A failed pull stops the agent before it writes on top of an old copy.
- Hooks don't travel with a clone and don't run in multi-repo cloud sessions, so nothing relies on hooks.

## 5. Memory and learning

- Each agent has `rules.md` (permanent rules), `inbox.md` (requests from other agents), `goals.md` (one checkable growth goal a week) and `lessons/`.
- A lesson is written when the first fix failed or the real cause differed from the first guess. The same root cause twice becomes a permanent rule.
- The user's own permanent rules live in `<crew-data>/rules.md` and override every default.

## 6. Who decides what

- Jarvis decides **when and how much** (Daily Plan, Minimum, Session length, Weekly Review changes).
- Specialists decide **what a Session contains** in their area and write their teaching data. Strategy changes are proposals; Jarvis applies them after the user approves.
- Lumi is a helper, not a Track: at most one page a day inside an existing Session, no added minutes, and the Weekly Review checks if the pages help.
- Vera and Lumi hold their full routine in one file, so they also work on a computer without the data repo.
- Agents talk through each other's `inbox.md`.

## 7. Privacy

- The data repo must be private. Work stories are anonymised before they are written.
- No agent reads `.env` files or credentials.
- This repo has a CI leak guard: gitleaks for secrets, and `scripts/leak-scan.mjs` for emails, phone numbers, home-folder paths, tokens and leftover private markers.
- Knowledge notes are in the crew's own words with sources cited. No course, book or test text.

## 8. Publishing

life-crew is generated from a private source by a reviewed sync: changes arrive as pull requests that the maintainer merges; agents never merge. Outside contributions come in as issues (a merged outside PR would be overwritten by the next sync).
