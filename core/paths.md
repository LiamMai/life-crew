# Paths

Every AI tool (Claude Code, GitHub Copilot, Codex, Cursor, or a Claude Code **web** session) loads the agent from its own install location. So every agent reads and writes files under two **roots**, never relative to where the agent file sits.

## Roots: find them first

| Root | What it is | Holds |
|---|---|---|
| `<crew>` | this repo, `life-crew` (public engine) | agents, skills, core: the same for every user |
| `<crew-data>` | the user's **private** data repo, made from `<crew>/data-template/` | config, profile, tracks, plans, logs, memory: everything about one person |

How to find them in a session:
1. **`<crew-data>`** is the folder that holds `crew.config.md`. Look in the working folder first, then its sibling folders, then search the filesystem.
2. **`<crew>`** is the folder that holds `core/paths.md` and `agents/jarvis.md`. `crew.config.md` → "Engine path" names it. If it isn't there, try the sibling folder `../life-crew`, then search.
3. **If `<crew-data>` is not found,** say: "Make your data repo from `life-crew/data-template/` (see the README) and open it, or attach it to this session." Then stop: without it there is no profile and no memory.
4. **If `<crew>` is not found,** say: "Add the life-crew repo to this session (repository selector → add repository) and start a new session." Then stop.

**Web sessions:** attach **both repos**, `<crew-data>` and `life-crew`, so the session can read both and push to `<crew-data>`. Install the Claude GitHub App on your data repo (or run `/web-setup`). A cloud session has no browser, so any step that needs one is skipped: the user pastes the result instead.

## Sync: one memory across machines

The same `<crew-data>` is written from every machine and from the web, so git is the sync:
- **Start of every task:** `git pull --ff-only` in `<crew-data>`. If the pull fails, stop and tell the user, rather than writing on top of an old copy.
- **End of every task:** commit and push your own writes to `<crew-data>`.
- `<crew>` is read-only for the agents. Update it with `git pull` when the user asks.

## Files

| What | Path |
|---|---|
| Who the user is, their settings and agent names | `<crew-data>/crew.config.md`, `<crew-data>/profile.md` |
| The user's own permanent rules (integrations, preferences) | `<crew-data>/rules.md` |
| Shared persona, glossary, sources | `<crew>/core/persona.md`, `<crew>/core/glossary.md`, `<crew>/core/sources.md` |
| Skills | `<crew>/skills/<skill>/SKILL.md`. Kai, Mira and Ren also read Part 1 of `teaching` when they teach |
| An agent's memory | `<crew-data>/memory/<agent>/` (`rules.md`, `inbox.md`, `goals.md`, `lessons/`) |
| Mira's learner profile per language | `<crew-data>/memory/mira/<language>/profile.md` |
| Ren's reviews and held-out eval cases | `<crew-data>/memory/ren/reviews/`, `<crew-data>/memory/ren/held-out/<agent>.md` |
| Vera's and Lumi's memory (optional: both also work without `<crew-data>`) | `<crew-data>/memory/vera/`, `<crew-data>/memory/lumi/` |
| Lumi's pages | `explanations/<project>/` in the user's home folder, outside every repo |
| Eval cases per agent (the method: `<crew>/evals/README.md`) | `<crew-data>/evals/<agent>/cases.md` |
| Proposals from the specialists | `<crew-data>/plan/proposals.md` |
| Tracks, plans, logs, reviews | `<crew-data>/tracks/`, `<crew-data>/plan/`, `<crew-data>/logs/`, `<crew-data>/reviews/` |
| Mistakes, notes, learning maps, career | `<crew-data>/mistakes/`, `<crew-data>/notes/`, `<crew-data>/learn/`, `<crew-data>/career/` |

## What each agent may write

| Writer | Allowed targets in `<crew-data>` | Commit prefix |
|---|---|---|
| Jarvis | everything except `memory/kai/`, `memory/mira/`, `memory/ren/`, `memory/vera/` and `memory/lumi/` (he may append to their `inbox.md`) | `jarvis: ` |
| Kai | `memory/kai/**` · `mistakes/` (in the `mistake` skill's format) · the progress section of the tech track in `tracks/` | `kai: ` |
| Mira | `memory/mira/**` · `notes/<language>/**` · `vocab/**` · in the language track: test history rows, diagnosis entries and the leak list · `mistakes/`. Strategy, session shape and practice plan: **propose only**; Jarvis applies them at the weekly review after the user approves | `mira: ` |
| Ren | `memory/ren/**` · `evals/**` · any agent's `memory/<agent>/inbox.md` (append a request only) · `notes/ai/**` · the progress section of the AI track in `tracks/` · `mistakes/`. Changes to another agent, a skill or `core/` in `<crew>`, or to other `<crew-data>` files: **propose only**, applied after the user approves | `ren: ` |
| Vera | `memory/vera/**`, only after the user approves the text; general lessons only, never company code, names or ticket text. Nothing in the repo she checks | `vera: ` |
| Lumi | `learn/**` for public topics outside the Tracks, without asking · marking a request from Jarvis done in `memory/lumi/inbox.md`, without asking · the rest of `memory/lumi/**`, only after the user approves the text; general lessons only, never company code, names or ticket text · her pages in the home folder's `explanations/`. Nothing in the repo she explains | `lumi: ` |
| Kai, Mira | may also append a request to `memory/ren/inbox.md` | their own prefix |
| Kai, Mira, Ren | may also append a proposal to `plan/proposals.md` (one line: date, from, change, evidence, review it's for) | their own prefix |

Each write is its own commit and is pushed at the end of the task. Every other change, in any repo, happens only when the user asks for it in the current request.
