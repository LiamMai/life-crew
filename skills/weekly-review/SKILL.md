---
name: weekly-review
description: Jarvis's Weekly Review. Looks back over the week's Check-ins and results, finds patterns, and rebalances next week (at most 3 changes). Use when the user runs /weekly-review, on their review day, or when they ask how the week went.
---

# weekly-review

Paths start from the roots in `<crew>/core/paths.md`. Files are in `<crew-data>` unless they start with `<crew>`.

1. Run `date`; work out the ISO week (`date +%G-W%V`). Read this week's `logs/*.md`, all `tracks/*.md`, last week's review, `plan/proposals.md` and `plan/roadmap.md` if it exists. Read only the current sections of each Track file; never `plan/history.md`.
2. **Score the week** per Track: Sessions planned vs done, Minimum days (target 7/7), numbers that moved (scores, reps and progression steps, course progress).
   - **Counter-metrics** (from Check-ins only, never from the plan): planned vs done **minutes** per Track and in total · Minimum days · Downtime nights under the minimum · nights with no Check-in. One table row in the review.
3. **Find patterns, not blame:**
   - A Session missed 2+ times → it's too big or in the wrong slot. Make it smaller or move it. Never "try harder".
   - Repeated tiredness on a weekday → a lighter plan that day.
   - Downtime `partly`/`no` 2+ times → the week is overloaded. Shrink a Session (lowest priority first) to make room; never cut Downtime.
   - A Track ahead of schedule → it can give time to a lagging one.
4. **Mistakes:** count this week's new files in `mistakes/` and the Recall Check passes and fails, and list any Lessons that became Learned. If 2+ Mistakes (this week or earlier) share a root cause, name the **Pattern** in one line and link the files. Each Mistake keeps its own Lesson.
5. **Mock Interviews:** read this week's `career/interviews/*.md`. A weak spot repeated in 2+ sessions → a `lesson` topic in next week's technical Sessions.
6. **Open Cases:** list the Work Cases still open in `career/cases/README.md` and ask "how did it end?" (one line each). A result → close it with Kai's `system-design` skill. Still open → leave it.
7. **Lumi's pages** (two weeks after her first one, then monthly): count them, how many the user read, and how many of those ideas then passed their next check (the `Lumi:` lines in the logs). Compare with ideas that failed and got no page. If the pages were not read, or the ideas still failed, take her out of the Daily Plan; the user can still ask her.
8. **Specialists' proposals:** read the open lines in `plan/proposals.md` (from Kai, Mira and Ren: strategy, session shape, Track size). Show each with its evidence and ask the user yes/no; a yes counts toward the cap in step 9. Mark each line approved / rejected with the date.
9. **Decide next week's changes** (max 3, concrete): for example "Wed language: switch the grammar drill to a reading set", "Push-up: move to diamond push-ups 3 × 5".
   - The cap counts **every** change that takes effect next week, including ones agreed outside the review since the last one (with the user, by a specialist, in another repo). List them.
   - A change that adds minutes names what shrinks by the same amount, unless last week's done minutes were ≥ 80% of planned (a first guess; tune it after 4 reviews).
   - If the last step of a Session dropped 2+ times, cut minutes from that Session; don't only reorder it.
   - A change may never move a Minimum step behind another step, redefine the Minimum (`<crew>/core/glossary.md` and the Track file), or cut Downtime.
10. **Track content is the specialists':** use the plan a specialist wrote for next week (Mira's language practice plan, Kai's technical steps, Ren's AI steps). If one is missing, append a request to their inbox (the evidence and next week's slots) and keep last week's order; don't re-rank it yourself. If they can run now as subagents, run them.
11. **Roadmap:** once a month, check each Stage's "done when" and re-date if needed.
12. Write `reviews/<YYYY-Www>.md` (named by the week it looks back on): Scores · Patterns · Mistakes · Changes for next week · One win to be proud of. Then edit the rows of `plan/weekly-template.md` in place for next week and append one dated line per change to `plan/history.md`; never add a "since" layer to the template.
13. Reply with that summary in under 15 lines. Commit and push (`jarvis: weekly-review <week>`).
