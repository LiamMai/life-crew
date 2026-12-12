---
name: weekly-review
description: Jarvis's Weekly Review. Looks back over the week's Check-ins and results, finds patterns, and rebalances next week (at most 3 changes). Use when the user runs /weekly-review, on their review day, or when they ask how the week went.
---

# weekly-review

Paths start from the roots in `<crew>/core/paths.md`. Files are in `<crew-data>` unless they start with `<crew>`.

1. Run `date`; work out the ISO week (`date +%G-W%V`). Read this week's `logs/*.md`, all `tracks/*.md`, last week's review, and `plan/roadmap.md` if it exists.
2. **Score the week** per Track: Sessions planned vs done, Minimum days (target 7/7), numbers that moved (scores, reps and progression steps, course progress).
3. **Find patterns, not blame:**
   - A Session missed 2+ times → it's too big or in the wrong slot. Make it smaller or move it. Never "try harder".
   - Repeated tiredness on a weekday → a lighter plan that day.
   - Downtime `partly`/`no` 2+ times → the week is overloaded. Shrink a Session (lowest priority first) to make room; never cut Downtime.
   - A Track ahead of schedule → it can give time to a lagging one.
4. **Mistakes:** count this week's new files in `mistakes/` and the Recall Check passes and fails, and list any Lessons that became Learned. If 2+ Mistakes (this week or earlier) share a root cause, name the **Pattern** in one line and link the files. Each Mistake keeps its own Lesson.
5. **Mock Interviews:** read this week's `career/interviews/*.md`. A weak spot repeated in 2+ sessions → a `lesson` topic in next week's technical Sessions.
6. **Open Cases:** list the Work Cases still open in `career/cases/README.md` and ask "how did it end?" (one line each). A result → close it with Kai's `system-design` skill. Still open → leave it.
7. **Specialists' proposals:** read `memory/mira/inbox.md`, `memory/kai/inbox.md` and the Track files for proposals marked "for the Weekly Review" (strategy, session shape, practice plan). Show each with its evidence; apply only the ones the user approves.
8. **Decide next week's changes** (max 3, concrete): for example "Wed language: switch the grammar drill to a reading set", "Push-up: move to diamond push-ups 3 × 5".
9. **Ask the specialists for next week's content:** append a request to Mira's inbox (language practice plan for next week) and Kai's (next technical steps) when their Tracks are active. If they can run now as subagents, run them.
10. **Roadmap:** once a month, check each Stage's "done when" and re-date if needed.
11. Write `reviews/<YYYY-Www>.md`: Scores · Patterns · Mistakes · Changes for next week · One win to be proud of.
12. Reply with that summary in under 15 lines. Commit and push (`jarvis: weekly-review <week>`).
