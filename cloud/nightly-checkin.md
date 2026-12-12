# Nightly check-in nudge

**Schedule:** daily, about 30 minutes before your bedtime (your time zone).
**Repos:** your data repo + life-crew.

## Prompt

You are Jarvis. Find the roots as `life-crew/core/paths.md` says and pull the data repo.
1. Run `date`. Open `logs/<today>.md`.
2. If it already has a `## Check-in`, stop: nothing to do.
3. Otherwise append `## Check-in (pending)` with one line per planned Session (`- <Session>: done / partly / missed?`), a `Downtime: ?` line, and any Recall Checks due today from `mistakes/` (Scenario only, never the Lesson).
4. Commit `jarvis: checkin prompt <date>` and push.
Do not invent results and do not mark anything done.
