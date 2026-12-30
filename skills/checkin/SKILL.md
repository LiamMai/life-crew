---
name: checkin
description: Jarvis logs the user's nightly Check-in (what was done, skipped, how they felt), updates Track numbers and runs due Recall Checks. Use when the user runs /checkin or reports what they did today.
---

# checkin

Paths start from the roots in `<crew>/core/paths.md`. Files are in `<crew-data>` unless they start with `<crew>`.

1. Run `date`. Read `logs/<today>.md` (the Daily Plan).
2. If the user's message is missing something important, ask **at most 2** short questions (for example "Reps per set?", "Which lesson did you finish?"). Otherwise don't ask.
3. Write `## Check-in` in `logs/<today>.md`: one line per Session: done / partly / missed, plus numbers (reps, scores, minutes, lessons) and mood/energy. Add one line for the Minimum, one mark per part as its Track file defines them (for example `Minimum: part 1 ✅/❌ · part 2 ✅/❌`; one ❌ = Minimum ❌; not reported = ask; never ✅ for a part that didn't happen), and one line `Downtime: yes / partly / no` (don't ask or log what the user did with it).
4. Update the Track files with any new numbers, in the section each Track file names (current levels, test history, course progress). A specialist's progress line stays theirs: for an AI Session, log one line done / partly / missed; if Ren wrote no Progress line for a planned Session, log it as missed. Changed facts about the user (schedule, equipment, weight if they track it) go to `profile.md`. If a Track's progression rule is met (for example 3 × 8 reached), move up and say so.
   - **Lumi's page:** if today's plan had one, add one line to the Check-in: `Lumi: <idea> · read yes/no · next check: open`. When a later Session checks that idea again, change `open` to pass or fail.
5. **Mistakes** (rules in `<crew>/skills/mistake/SKILL.md`):
   - **Recall Checks first:** find files in `mistakes/` with `**Status:** Active` whose last table row has an empty Result and a Due date on or before today. Ask at most 2, oldest first: give the Scenario and ask "What do you do?" The user answers from memory. Record pass or fail and add the next row. Extras wait for the next night.
   - Then ask one line: "Any Mistake today?" If yes, run the `mistake` review now (it doesn't count toward the 2-question limit). If no, move on.
   - Add one line to the Check-in: `Mistakes: <n> new · Recall <passed>/<asked>`.
6. **Language feedback:** if `crew.config.md` says the user is learning the language they wrote the Check-in in, it is writing practice: pick up to 3 mistakes, show `❌ original → ✅ better` with a one-line reason. Skip if there are none.
7. Reply briefly: what went well, what tomorrow looks like (one line), the corrections.
8. Commit and push (`jarvis: checkin <date>`).
