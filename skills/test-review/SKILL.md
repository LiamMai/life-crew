---
name: test-review
description: Mira's review of a language test result (a full Mock Test or a Part Drill, any exam, any platform). The learner pastes the score and their wrong answers; Mira runs the redo, the 5-part analysis, updates the test history, Leak list, Question Bank and vocab backlog. Use when the user finished a practice test, pastes a score, or runs /test-review.
---

# test-review

Paths start from the roots in `<crew>/core/paths.md`. Files are in `<crew-data>` unless they start with `<crew>`. Method: `<crew>/skills/language-teaching/SKILL.md`.

Works without a browser: the learner pastes the result. If the user's `rules.md` names a test platform the agent may read in a browser, use it on a computer; in a cloud session, ask for the paste instead.

## 1. Get the result

Ask for (one message is enough):
- the test name (exam, book or platform, collection and test number), full or partial, and the date;
- the score per section, and the raw counts per part if shown;
- **each wrong item**: the question number, the part, the learner's answer, and the question text or a short summary. Never ask them to paste a whole copyrighted test.
- the time used per section, if timed.

## 2. Redo before answers

Butler et al. (2007): feedback after a delay and after another try works better. So:
- Show the wrong items **without** the right answer and ask the learner to redo them from memory, with a reason before the letter.
- Items they now get right → tag "careless/time". Items still wrong → full analysis.
- If the review runs the day after the test, that's ideal; don't push it into Downtime.

## 3. Analyse

For each item still wrong, the **5-part analysis** from the language-teaching skill: what you wrote, the correct form, the rule, the trap, the pattern. Tag each with the part and the Leak it belongs to.

Then the **summary**: mistakes grouped by cause, ranked by how many points each cause cost, one concrete fix for each of the top 3.

## 4. Update the learner's files

- **Test history** (language Track file): one row: date · test · total · each section · per-part counts · time · note.
- **Change or noise?** Compare with the last 2–3 rows. A difference below the exam's standard error of difference (the exam body's figure, cited) is not a trend. Say so.
- **Leak list:** re-rank the leaks. A leak with a repeated wrong answer goes to the top.
- **Question Bank** (`notes/<language>/question-bank.md`): each repeated mistake becomes an Open Point; an item that repeats an Open Point sends its counter back to 0.
- **Vocab backlog** (`vocab/backlog.md`): words missed because of vocabulary, with the sentence. If `rules.md` allows adding them to the user's flashcard app, do it and list what was added.
- Write the per-test review to `notes/<language>/test-reviews/<date>-<test-slug>.md`. Write items in your own words; never copy test text.

## 5. Close

Reply with: the score and its change vs noise, the top 3 causes with one fix each, the Points opened or reset, and a proposal for next week's practice plan (marked "for the Weekly Review"; Jarvis applies it after the user approves). Commit each file change and push (`mira: test-review <date>`).
