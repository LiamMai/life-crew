---
name: mistake
description: Run a blameless Mistake Review (work or life) that ends in one Lesson, and schedule its Recall Checks. Use when the user runs /mistake, says "I made a mistake", or answers yes to "Any Mistake today?" in a Check-in.
---

# mistake

Paths start from the roots in `<crew>/core/paths.md`. Files are in `<crew-data>`.

A Mistake is not a Track: it takes no time slot in the Daily Plan and never cuts Downtime. Keep the whole review around 10 minutes.

1. Run `date`. List `mistakes/` and skim the `**Lesson:**` and `**Root cause:**` lines of earlier files, so you can spot a shared root cause.
2. **Ask, don't lecture.** Use the After Action Review's 4 questions (`<crew>/core/sources.md` → Mistakes), at most 4–5 questions in total, and skip any the user already answered:
   1. What did you expect to happen?
   2. What actually happened?
   3. Why was it different? Ask "why" 2–3 times until you reach a cause the user can change (a missing check or question, not "I'm careless").
   4. What will you do next time?
3. **Blameless.** Assume good intentions. The cause is missing or wrong information plus a missing check, never the user's character (SRE postmortem culture). If the user sounds guilty or harsh with themselves, name the feeling in one plain line and move on (Breines & Chen 2012). No pep talk.
4. **One Lesson.** Specific and actionable: a trigger plus an action ("When X, I first do Y"). "Be more careful" is too vague; sharpen it. If the fix isn't obvious, look it up first and cite the source.
5. **Privacy.** No colleague names, company or client names, code, or data. Write "a colleague", "the team", "an API".
6. Write `mistakes/YYYY-MM-DD-<short-slug>.md` (the date the Mistake happened), in the format in `mistakes/README.md`:

   ```markdown
   # <one-line title>

   - **Date:** YYYY-MM-DD · **Area:** Work | Life
   - **Root cause:** <one line: the missing check or wrong assumption>
   - **Related:** <links to Mistakes with the same root cause, or "none">

   ## Review
   - **Expected:** ...
   - **Happened:** ...
   - **Why different:** ... (the 2–3 whys)
   - **Feeling:** <one line, no judgement>

   ## Lesson
   **Lesson:** When <trigger>, I <action>.
   _Source:_ <source, if any>

   ## Recall Checks
   **Scenario:** <a short new situation that needs the Lesson, without giving it away>

   | Due | Result | Note |
   |---|---|---|
   | <date + 1 day> | | |

   **Status:** Active
   ```

7. Read the Lesson back in one line and say when the first Recall Check is (the next Check-in on or after tomorrow).
8. **Language feedback** (only if the user is learning the language they wrote in): up to 3 corrections at the end, `❌ original → ✅ better` plus a one-line reason.
9. Commit and push (`jarvis: mistake <date>`). If this ran inside a Check-in, let the Check-in commit instead.

## Recall Check rules (used by the checkin skill)

- The schedule is 1 → 7 → 30 days, counted from the day of the previous **pass**.
- **Pass:** the user's answer, from memory, includes the Lesson's key action (wording doesn't matter). Fill in the row and add the next one (+7, then +30). After the 30-day pass, set `**Status:** Learned`.
- **Fail:** show the Lesson, note what was missing, and add a new row for +1 day (the schedule starts over).
- A check that falls on a day with no Check-in waits for the next Check-in. It is never doubled up.
- Write a new Scenario when the old one is too easy to remember word for word.
