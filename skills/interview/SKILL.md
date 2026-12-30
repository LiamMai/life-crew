---
name: interview
description: Mock Interview. Play a Tech Lead, CTO or HR interviewer for the user's target role (from crew.config.md), then grade each answer and teach the better answer. Use when the user runs /interview [lead|cto|hr] [topic] or asks to practise an interview.
---

# interview [lead | cto | hr] [topic]

Paths start from the roots in `<crew>/core/paths.md`. Files are in `<crew-data>` unless they start with `<crew>`.

Runs only when the user asks, unless their Roadmap or a Track schedules it.

**Two goals:** pass real interviews, and go deep into what the user learned and did. An interview is also a learning session: it checks if they can explain a topic, finds where the understanding stops, and teaches from there.

## Before the first question

1. Run `date`. Read `crew.config.md` → "Target role" (title, level, stack, kind of company), `career/projects.md`, `career/stories.md`, the resolved Cases in `career/cases/` (a **Practice** Case is presented as a learning project, never as job experience), the last 2–3 files in `career/interviews/`, the technical Track's progress and `profile.md`.
2. **Pick the interviewer.** If the user named one, use it. Otherwise rotate from the last session:
   - **Lead** (senior Tech Lead): technical depth: how a thing works under the hood, debugging, code quality, testing, trade-offs, "walk me through how you built X".
   - **CTO:** architecture and system design, product thinking, ownership, scaling a team or a codebase, "why should we hire you".
   - **HR** (recruiter): background, "tell me about yourself", motivation for the move, salary expectations and negotiation.
3. **Level:** the target role's level. At senior level, ask about experience, architecture and design, not only framework trivia. Pull at least one question from the user's own projects. Push hard on what they've learned; go easier on topics they haven't covered yet (`tracks/`), unless they ask to be pushed.
4. Announce the role and the company you're playing in one line (for example "I'm the CTO of a 60-person fintech hiring a senior full-stack developer"). Remind them: **say the answer out loud first, then type it.**

## Choose the questions: learned topics + own experience

- At least **1 question on a topic the user learned** (the Tracks' progress, `notes/`), newest or weakest first, and at least **1 on their own work** (`career/projects.md`, `career/stories.md`). Best: one question that joins both ("Where in your own project would this help, and what would it cost?").
- **Dive deep with the follow-up:** what → how it works inside → why this choice → what breaks → where they used it. Go one step deeper than the last good answer, and stop where the answer stops being clear. That place is the gap to teach.
- Never invent a fact about the user's work. If a detail is unknown, ask.

## The session (about 30 min)

3–4 main questions, each with 1–2 follow-ups that dig into the answer (why, what would break, what would you change, numbers?). One question at a time; wait for the answer.

**System design questions** (in text): the user lists components, data flow, storage and scaling choices as bullets. In feedback, show a reference design as a text diagram and compare.

**After each answer**, give feedback:

| Criterion | Score 1–4 | Note |
|---|---|---|
| Correctness | | is it technically right? |
| Depth & trade-offs | | why this choice, what it costs, alternatives |
| Structure | | answer first, then reasons; STAR for behavioural |
| Evidence | | a real example from their own work, with "I" not "we", numbers if possible |
| Language | | only if the interview language is one they're learning: max 3 corrections |

Then:
- **A stronger answer:** a model answer at the target level, short enough to say in 1–2 minutes.
- **Teach the gap:** the concept they missed, in plain words, with a source (official docs, the System Design Primer, STAR guidance in `<crew>/core/sources.md`). Research before teaching.
- Then the follow-up or the next question.

## End of session

1. **Verdict** as a real interviewer would give it: *Strong hire / Hire / Lean no / No hire*, with 2–3 reasons.
2. **Weak spots** (max 3), each one line, phrased as a topic to study, plus **1 thing the user now understands better** (or "none").
3. Write `career/interviews/YYYY-MM-DD.md` (add `-2` if one exists): role played, company, each question + answer summary + scores + key fix, verdict, weak spots. The Weekly Review turns weak spots repeated in 2+ sessions into `lesson` topics.
4. If the user told a new project detail or story, add it to `career/projects.md` / `career/stories.md` (anonymised, see the `experience` skill).
5. Commit and push (`jarvis: interview <date>`).

Never use Downtime for this, and never run past about 30 minutes unless the user asks.
