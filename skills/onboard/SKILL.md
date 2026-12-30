---
name: onboard
description: Jarvis's first-run setup. Interviews a new user about their goals, schedule, Tracks and languages, then fills crew.config.md, profile.md, the track files and the weekly template in their data repo. Use when crew.config.md is still the empty template, when the user runs /onboard, or when they want to change their setup (add a Track, rename an agent, change their schedule).
---

# onboard

Paths start from the roots in `<crew>/core/paths.md`. Files are in `<crew-data>`.

The goal is a working first Daily Plan in about 20 minutes, without the user editing templates by hand. Ask **one question at a time**, in plain words, and offer a sensible default for each.

## 0. Check the data repo

- `<crew-data>` exists and holds `crew.config.md`. If not, explain how to make it (README → "Quick start": copy `<crew>/data-template/` into a new **private** repo) and stop.
- The repo must be **private**: personal plans, logs and memory go there. If the user isn't sure, tell them how to check on their git host.
- If `crew.config.md` is already filled in, ask what they want to change and run only those parts.

## 1. About you (→ `crew.config.md` → "You")

1. What should the crew call you, and which pronouns do you use? (Default: your first name, they/them.)
2. Your time zone.
3. Which language do you want to chat in? Are you learning it? (This decides whether the crew corrects your writing.)

## 2. Your week (→ "Schedule", then `plan/weekly-template.md`)

1. Work or study hours on weekdays and weekends.
2. Times that must stay free (meals, naps, commute, family).
3. Usual bedtime and wake time.
4. Fixed Activities: anything weekly you never move (a sport, a class). Day and time.
5. Downtime: how much protected free time per day, at least? (Default: 30 min on weekdays.)
6. Which day is the Weekly Review? (Default: Sunday.)

## 3. Your Tracks (→ "Tracks", then one file per Track in `tracks/`)

1. "What do you want to get better at over the next months?" List up to 3, then ask for a priority order. The first one gets the daily **Minimum**.
2. For each Track: the goal in one sentence, how it is measured (a test score, reps, a finished course, a project), the resources (course, app, equipment) and a first guess at the level.
3. Copy the closest example from `tracks/examples/` (language, fitness, tech skill) to `tracks/<track>.md` and fill it in. Set the Minimum in the top Track (for example 10 review questions + due flashcards, 15 minutes).
4. Each Track's first Session is its **Baseline** test. Say so.

## 4. Specialists (→ "Crew")

- A language Track → Mira. Make `memory/mira/<language>/profile.md` from `memory/mira/profile-template.md`: target and exam, first language, current level guess. Mira runs a placement check in her first Session.
- A technical Track, or engineering work → Kai. Note the stack and the target role.
- An AI Track, or agents they want reviewed → Ren. Code they review or ship → Vera.
- Lumi is on by default: she explains anything, and teaches topics outside the Tracks. Fill in "First language" in the config, because her pages use it as their second language.
- Ask if the user wants to rename any crew member (names only; the roles stay).

## 5. Career (optional, → "Target role")

If they want interview practice or CV help: target role, level, stack, kind of company, remote or on-site. Copy the Company Scorecard in `career/companies.md` and ask which 2–3 criteria matter most to them, then adjust the weights.

## 6. Finish

1. Write `crew.config.md`, `profile.md`, the track files and `plan/weekly-template.md` (a table per weekday: time · Track · Session, plus Downtime, built from steps 2–3).
2. Show a one-screen summary and ask "Anything to change?"
3. Commit and push (`jarvis: onboard`).
4. Offer the first Daily Plan now (`today`), and point to the cloud tasks in `<crew>/cloud/` if they want reminders.
