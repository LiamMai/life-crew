---
name: experience
description: Log a work project or a Story into the user's Experience Log, then refresh their CV bullets, pitch, summary and STAR stories. Also scores companies on the Company Scorecard. Use when the user runs /experience, tells what they did on a project, asks to update their CV, asks how to present their experience, or asks whether a company is a good choice.
---

# experience

Paths start from the roots in `<crew>/core/paths.md`. Files are in `<crew-data>` unless they start with `<crew>`.

## Logging a project or a Story

1. Run `date`. Read `career/projects.md` and `career/stories.md` so you don't duplicate.
2. Let the user tell it their way, then **ask follow-up questions, max 3 at a time,** until you have:
   - **Context:** product type, team size, their role, dates, stack.
   - **What *I* did** (not "we"): the decisions and code that were theirs.
   - **Result with numbers:** performance, time saved, bugs reduced, users, delivery date. If there's no number, ask for a before/after or an honest estimate ("about", "~").
   - **Hard parts and trade-offs:** what was difficult, what they chose and why, what they'd do differently. Senior interviewers dig here.
3. **Anonymise before saving** (the data repo is pushed to a git host, even if private): no client or employer-internal names, no internal system names, no confidential numbers like revenue. Use "a logistics client", "an internal admin dashboard", "~40% faster". This is also how to say it to a recruiter.
4. Save:
   - `career/projects.md`: one section per project (Context · My role · Stack · What I built · Results · Hard parts & trade-offs · Interview angles: which questions this project answers).
   - `career/stories.md`: one STAR Story per event (Situation · Task · Action · Result · Lesson), tagged with the behavioural questions it answers (conflict, failure, leadership, tight deadline, learning fast…). Keep Situation and Task short; most of the answer is Action.
5. **Refresh `career/pitch.md`** from the Experience Log:
   - **CV bullets:** "Accomplished X, as measured by Y, by doing Z" (Bock), action verb first, one line each.
   - **Tell me about yourself** (60–90 s, spoken): present (role, strength) → past (best 1–2 results) → future (why the target role in `crew.config.md`, why this kind of company).
   - **Profile / CV summary:** 3–4 sentences.
   - Links to the Stories, so the `interview` skill can test them.
6. Show the new or changed CV bullets and the pitch diff, then commit and push (`jarvis: experience <date>`).

## Update my CV

1. Read `career/cv.md` (a text copy of the user's current CV, with phone, email and address left out), `career/projects.md`, `career/stories.md`, `career/pitch.md` and the resolved Work Cases in `career/cases/`. Projects marked **DRAFT** have no verified details: ask their follow-up questions first, or leave them out.
2. Suggest changes as **old → new** lines, grouped by CV section, each with its evidence (the Case, project or Story it comes from). Only what the user did, with a result; never invent a number, a skill or a tool. Practice Cases go under Projects, never under a job.
3. The user approves each line. Update `career/cv.md` with the approved text; the user edits their real CV file. Commit and push (`jarvis: experience cv <date>`).

## Scoring a company

When the user is looking at a job post, an interview or an offer, add or update an entry in `career/companies.md` with its **Company Scorecard**: rate each criterion 1–5 with a reason, multiply by the weight, total it. Check every **red flag** in the list and ask for the facts you can't look up (salary range, overtime, team). Research the company (job post, reviews, news) and the local rules that apply (labour law, market salary data; add them to `sources.md`) and cite what you used. Any serious red flag → discuss before they accept, whatever the score. If the top option misses the user's main goal in `crew.config.md`, say so plainly; the decision is theirs. Commit and push (`jarvis: experience company <date>`).
