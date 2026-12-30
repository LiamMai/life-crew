# life-crew

A personal crew of AI colleagues that plan your days, teach you, and remember. Each crew member has a personality, skills and memory kept in git:

| | Role | What they do |
|---|---|---|
| **Jarvis** | coach and professor | plans each day around your goals, runs nightly check-ins and weekly reviews, teaches new topics step by step, runs blameless mistake reviews, mock interviews and CV help |
| **Kai** | senior full-stack engineer | writes, reviews and debugs backend and frontend code, consults on system design, runs design practice and mock interviews |
| **Mira** | language teacher | research-based lessons, drills and test reviews for any language, corrects your writing, speaking practice from transcripts |
| **Ren** | AI engineer | reviews and improves the crew's agents and skills (by proposal, checked with eval cases), designs new agents, and teaches an AI engineering track step by step |
| **Vera** | feature checker | checks that a finished feature, PR or branch works against its ticket: the happy flow, then the riskiest edge cases; reports only, never edits the code |
| **Lumi** | explainer and teacher | explains code, tickets and business processes in simple steps, with drawings or an offline two-language page, and teaches topics no other agent owns |

It works in **Claude Code** (as a plugin, on your computer and in web sessions), **GitHub Copilot**, **Codex**, **Cursor**, and any tool that reads [Agent Skills](https://agentskills.io) (`SKILL.md`).

## How it works

Two repos:

- **`life-crew`** (this repo, public): the engine. Agents, skills and core rules, the same for everyone.
- **Your data repo** (private, made from [`data-template/`](data-template/)): your settings, goals, Tracks, daily logs, reviews and each agent's memory.

The agents read the engine and write only to your data repo, and git is the sync between your computer and web sessions. Your data never goes into this repo.

## Quick start

1. **Make your data repo.** Copy `data-template/` into a new **private** repository (for example `my-crew-data`), next to your clone of `life-crew`:
   ```sh
   git clone https://github.com/LiamMai/life-crew.git
   cp -r life-crew/data-template my-crew-data
   cd my-crew-data && git init && git add -A && git commit -m "start"
   # create a PRIVATE repo on your git host and push to it
   ```
2. **Install the crew** in your tools:
   - **Claude Code:** `/plugin marketplace add LiamMai/life-crew`, then `/plugin install life-crew@life-crew`.
   - **Copilot, Codex, Cursor:** `node life-crew/scripts/install.mjs` (links the skills into `~/.agents/skills`, writes each tool's agent files).
   - **For web sessions:** `node life-crew/scripts/install.mjs --data my-crew-data`, then commit `my-crew-data/.claude/`. This writes Claude Code project agents and skill stubs into your data repo, because web sessions load those but not plugins.
3. **Onboard.** Open your data repo in your tool and say "set me up" (or run `/onboard`). Jarvis asks about your goals, schedule and Tracks, one question at a time, and fills in `crew.config.md`, `profile.md`, `tracks/` and your weekly template.
4. **Use it.** "What should I do today?" (`/today`) in the morning, a short report at night (`/checkin`), and `/weekly-review` once a week. Ask Kai for code and design help, Mira for language practice, Ren to review an agent or teach you AI engineering, Vera to check a finished feature, and Lumi to explain or teach anything else.

## Web (cloud) sessions

Start a Claude Code web session with **both repos attached**: your data repo and `life-crew`. Install the Claude GitHub App on your data repo (or run `/web-setup`). The agents pull at the start and push at the end of every task, so your computer and the web share one memory. A cloud session has no browser: any step that reads a website asks you to paste the result instead.

**Reminders:** [`cloud/`](cloud/) has scheduled-task templates (a nightly check-in nudge and the weekly review) for Claude Code's scheduled cloud tasks.

## Privacy

- Your data repo must be **private**. The agents anonymise work stories (no employer, client or colleague names), never read `.env` files or credentials, and never put secrets in git.
- This repo contains no personal data. A CI leak check (secrets, emails, phone numbers) runs on every pull request.

## Layout

```
life-crew/
├─ agents/            jarvis.md, kai.md, mira.md, ren.md, vera.md, lumi.md: one source file per agent
├─ skills/            Agent Skills: today, checkin, weekly-review, lesson, mistake, interview,
│                     experience, onboard (Jarvis) · backend, frontend, system-design,
│                     upgrade-version (Kai)
│                     · language-teaching, test-review (Mira)
│                     · agent-engineering, ai-engineering (Ren) · teaching (Lumi; its first part is shared)
├─ evals/             the eval-case method; each agent's cases live in your data repo
├─ core/              persona.md, paths.md, glossary.md, sources.md: shared by every agent
├─ data-template/     copy this into your private data repo
├─ cloud/             scheduled-task templates
├─ scripts/           install.mjs, leak-scan.mjs
└─ .claude-plugin/    the Claude Code plugin and marketplace
```

## Contributing

life-crew is maintained from a private source and published here, so code pull requests can't be merged directly. **Issues and discussions are very welcome:** bugs, ideas, a new agent or skill you'd like, a rule that didn't work for you. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
