---
name: today
description: Jarvis builds the user's Daily Plan for today, fitted to their free time, Tracks and Fixed Activities. Use when the user asks what to do today, runs /today, or asks "what's next".
---

# today

Paths start from the roots in `<crew>/core/paths.md`. All files below are in `<crew-data>` unless they start with `<crew>`.

1. Run `date` to get today's date and weekday.
2. Read `crew.config.md` (Tracks and priority, work hours, Fixed Activities, Downtime minimum, bedtime), `plan/weekly-template.md`, `profile.md`, the 3 most recent `logs/*.md`, the latest `reviews/*.md` (if any), and only the current sections of each `tracks/*.md` (the newest "This week", Current plan, Progress). Never `plan/history.md`.
3. If `logs/<today>.md` already has a Daily Plan, show it (updated if the user reported a change) instead of making a new one.
4. Start from the weekly template for this weekday, then adjust:
   - Apply the latest Weekly Review's changes.
   - Missed Sessions are **not** carried over. Never double up.
   - If yesterday's Check-in says tired, sick or worked late: keep the Minimum, offer a lighter version of the rest.
   - Apply each Track's own rules from its file (for example: no strength training on a Fixed Activity sport day or on consecutive days).
   - **Downtime** goes in every Daily Plan. If the day is short, shrink the lowest-priority Track first, then the next; never the Minimum, and never Downtime below its minimum. Don't suggest what to do in it.
   - If a Track has no Baseline yet and today is a Session for it, today's Session **is** the Baseline test.
5. Make every Session concrete: what exactly to do, how long, and where. Never a bare topic name.
   - Take the content from the Track file's current plan (for a language Track, the day's row in its practice plan; for a course, the next open Checkpoint of the current Assignment). If a Session was missed, drop it; don't move its row to another day. If the row is missing, build one from the Track's rules and say so.
   - The order comes from the weekly template (the Minimum first). A specialist's Track (language → Mira, technical → Kai, AI → Ren) takes its content from their latest notes in the Track file; you only fit it to the time.
   - AI Track (if the user has one): the next step in its **Progress** line, from Ren's curriculum (for example "a tool-calling loop with one tool and a stop condition; prediction first"). Ren runs the Session; if Ren can't be started, read `<crew>/agents/ren.md` and follow it.
   - **Fitness Sessions:** never just a list of names. In the table row write a short title, and put the full workout in a `### <Track> detail (<time>, <minutes>)` section under the table:
     1. **Warm-up:** each move with its dose (reps or minutes).
     2. **Main work:** a table with one row per exercise: exercise + variation (and load or tempo) · **sets × reps** (or seconds, per side when one-sided) · rest · a "Stop when" cue for max or test sets.
     3. **Core / finish:** same table shape.
     4. One line on what to report at the Check-in.
     Mark any number that isn't from the program or a source as your estimate.
6. Write the plan to `logs/<today>.md` under `## Daily Plan` (the format is in `logs/README.md`).
7. Reply with a short table (time · Track · Session, plus a Downtime row). Show any workout detail in the reply too. Add **one line of motivation tied to real progress** from the logs or tracks. No generic quotes.
8. Commit and push (`jarvis: today <date>`).
