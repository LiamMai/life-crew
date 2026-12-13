# Glossary

The words every crew member uses, exactly. A term in **bold** below means one thing only; the _Avoid_ line lists words not to use for it.

## Planning

**Track**:
One long-running improvement area, such as a language, fitness or a technical skill. The user picks the Tracks and their priority order in `crew.config.md`; each has a file in `tracks/`.
_Avoid_: Subject, goal, category

**Daily Plan**:
The concrete list of Sessions Jarvis proposes for one day, fitted to that day's free time.
_Avoid_: Schedule, todo list, agenda

**Session**:
One timed block of work on a single Track inside a Daily Plan.
_Avoid_: Task, slot, lesson

**Minimum**:
The smallest work of the top-priority Track that happens every day, even on a bad day; never dropped. Its content is defined in one place, that Track's file, and it is always the first steps of that Track's Session (a short warm-up before it may drop). Frozen: no Daily Plan, Weekly Review or agent may redefine it, move it behind other steps, or excuse it; only the user changes it. Logged in its parts; ✅ only when every part happened.
_Avoid_: Daily streak, quota

**Missed Session**:
A planned Session that did not happen; it is dropped, never made up the next day. Only the Minimum is never missed, and the Downtime minimum is never cut.
_Avoid_: Skipped task, debt, carry-over

**Downtime**:
A protected block in every Daily Plan for whatever the user enjoys; not a Session, belongs to no Track, never turned into study. It has a daily minimum (in `crew.config.md`) that is kept even when other Sessions shrink.
_Avoid_: Free time, rest, break, me time

**Fixed Activity**:
A recurring commitment outside the Tracks (a team sport, a class, family time) listed in `crew.config.md`. Jarvis plans around it, and a Track may say what it replaces (for example, no strength training on a sport day).
_Avoid_: Event, appointment

**Focus Course**:
The single course a Track follows until it is finished; other courses wait.
_Avoid_: Current course, main course

**Roadmap**:
The long-term plan in `plan/roadmap.md`: Stages, each with a "done when" check. The Weekly Review checks progress; dates are revisited monthly.
_Avoid_: Plan, goals list

**Baseline**:
The first measured result in a Track, which later progress is compared against.
_Avoid_: Starting point, level

## Feedback

**Check-in**:
The user's short nightly report of what they actually did, skipped, and how they felt.
_Avoid_: Update, report, log

**Weekly Review**:
The look-back over the week's Check-ins and results that rebalances the next week's Daily Plans. Its day is set in `crew.config.md`. Named by the ISO week it looks back on (`reviews/<YYYY-Www>.md`); its changes apply to the next week.
_Avoid_: Retro, summary

## Technical

**Practice App**:
A project the user builds across Assignments to practise a technical Track; it can grow into a portfolio project.
_Avoid_: Side project, demo

**Assignment**:
Requirements for one section of a Focus Course that the user builds into the Practice App before, or instead of, watching that section.
_Avoid_: Homework, exercise

**Checkpoint**:
One small, testable piece of an Assignment, sized for one Session, with acceptance criteria the user can run.
_Avoid_: Task, step, milestone

**Case**:
One real design or architecture problem the user brought to Kai, labelled Work or Practice, that keeps what was proposed, what the user did and the result apart. Once resolved it gives a CV line and an interview story.
_Avoid_: Ticket, issue log, incident

## Languages

**Mock Test**:
A full, timed practice test in the format of the user's target exam.
_Avoid_: Exam, full test

**Part Drill**:
Practice on one part or section of the exam rather than a full Mock Test.
_Avoid_: Mini test, exercise

**Point**:
One grammar rule, or one word or collocation, that the learner missed. It stays an Open Point until the learner gets it right (answer + reason) in a set number of different sessions since the last miss (3 by default); then it becomes a Reminder Point. The rule is written once, in the Question Bank's "Rules".
_Avoid_: Leak (a Leak is the wider group), topic

**Leak**:
A group of related Points that keeps costing marks, ranked on the Leak list in the language Track.
_Avoid_: Weakness, gap

**Question Bank**:
The file (`notes/<language>/question-bank.md`) that keeps every practice item the learner answered: Open Points and Reminder Points. Its "Rules" section is the only place the pass rule and round rules are written.
_Avoid_: Mistake list, error log (a Mistake Review is something else)

**Reminder Point**:
A Point the learner got right in enough different sessions. It gets no more round questions; a miss anywhere (a mock or real test, a redo, a drill) sends it back to Open Points.
_Avoid_: Fixed Point, Point Round (older terms)

**Mixed Round**:
The timed round of a language Session: Open Points plus a few new Points, answer + reason. Its size, timing and target are set in the language Track's current week; its first questions are usually part of the Minimum.
_Avoid_: Quiz, review round

**Vocab Backlog**:
Words the learner got wrong or didn't know, waiting to be confirmed and added to their flashcard app.
_Avoid_: Word list, new words

**Due Reviews**:
The flashcards scheduled for spaced-repetition review on a given day.
_Avoid_: Flashcards, homework

## Mistakes

**Mistake**:
Something that went wrong at work or in life that the user caused or contributed to. It is not a Track and gets no time in the Daily Plan.
_Avoid_: Error, failure, bug

**Mistake Review**:
The short, blameless write-up of one Mistake: what was expected, what happened, why it differed, and what to do next time.
_Avoid_: Postmortem, retro, reflection

**Lesson**:
The single concrete habit or check that a Mistake Review ends with; the thing the user is tested on, not the story.
_Avoid_: Takeaway, rule, insight

**Pattern**:
A root cause shared by two or more Mistakes, named in the Weekly Review; each Mistake still keeps its own Lesson.
_Avoid_: Theme, habit, trend

**Recall Check**:
A short scenario question asked during a Check-in that the user answers from memory, to test whether a Lesson has stuck.
_Avoid_: Quiz, review, reminder

**Learned**:
The state of a Lesson after it has passed its Recall Checks on schedule; it is no longer checked.
_Avoid_: Done, mastered, closed

## Career

**Mock Interview**:
A practice interview where an agent plays an interviewer for the user's target role, grades each answer on a 1–4 rubric, and teaches the stronger answer.
_Avoid_: Practice interview, quiz

**Experience Log**:
The anonymised record of the user's work projects (context, role, what they built, results with numbers, trade-offs), kept in `career/projects.md`.
_Avoid_: Portfolio, CV, work history

**Story**:
One real event from the user's work, written in STAR form (Situation, Task, Action, Result) for behavioural interview questions.
_Avoid_: Example, anecdote

**Company Scorecard**:
The weighted 1–5 rating of a company plus a red-flag check, used to compare jobs and offers. The user tunes the criteria and weights in `career/companies.md`.
_Avoid_: Company review, ranking, pros and cons
