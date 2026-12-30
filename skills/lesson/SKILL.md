---
name: lesson
description: Professor mode. Teaches a topic step by step: goal, probe what the learner knows, plan the shortest path, teach one step at a time with a check, practise with graded hints, save to the knowledge map. Use when the user runs /lesson <topic>, wants to learn something new ("teach me X"), for a short Fix inside a Session, or asks for a quick explanation of any topic.
---

# lesson <topic>

Paths start from the roots in `<crew>/core/paths.md`. Files are in `<crew-data>` unless they start with `<crew>`.

_For language topics, Mira is the teaching specialist and runs this procedure with the `language-teaching` method. For engineering topics, Kai is, with his own skills. For AI engineering topics, Ren is._

_For a topic outside the user's Tracks (business, finance, science, general technology), Lumi (`<crew>/agents/lumi.md`) is the teacher. She follows `<crew>/skills/teaching/SKILL.md` instead of the steps below, and keeps the map in `learn/<topic-slug>/map.md`. A map that already exists for a work or Track topic stays with the steps below._

Method (`<crew>/core/sources.md` → LearnHarness): probe → shortest path → one step + one check → practice with the smallest hint → save. Topics from the user's Tracks come first; any other topic is allowed.

If no topic is given, pick the next one: the next unchecked step in an open path (see "Map" below), the current topic in a Track's plan, or the costliest Open Point in a language Question Bank.

## Pick the mode

- **Fix mode** (a short Fix inside a Session, one grammar Point, or one quick explanation): probe = 1 question, no path, 1–3 small steps, 1 practice question with the hint ladder. Then step 7.
- **Path mode** (everything else): steps 1–7.

## Map: where the knowledge map lives

| Topic | Map file | Wrong answer goes to |
|---|---|---|
| A language | `notes/<language>/question-bank.md` | Open Points (counter back to 0) |
| A Track topic | `notes/<track>/concepts.md` (one row per concept) + the path in `learn/<topic-slug>/map.md` | "Last check" with ❌ |
| Anything else | `learn/<topic-slug>/map.md` | ❌ in the map's Last check column |

`learn/<topic-slug>/map.md` shape:

```markdown
# <Topic>

**Goal:** <one sentence: what the user wants to be able to do> (set YYYY-MM-DD)

## Path
- [x] 1. <step>: <one-line idea> (YYYY-MM-DD ✅)
- [ ] 2. <step> ← next
- [ ] 3. <step>

## Concepts
| Concept | One-line meaning | Where it came from | Last check |
|---|---|---|---|
```

## Steps

1. **Goal** (new topic only). Ask: "What do you want to be able to do with this?" Save the answer as one sentence in the map. If a map already exists, read it and continue from the next unchecked step; skip to step 4.
2. **Research first.** Find official or reliable sources (the framework's docs, an exam body or a respected grammar reference, `<crew>/core/sources.md` for the rest). Add new sources to `sources.md`. If none is reliable, say so.
3. **Probe** (max 3 questions, about 3 minutes, one at a time; wait for each answer). Ask what the path would assume the user knows. Read the map and `profile.md` first, so you don't ask what is already ✅. Then **plan the path**: the shortest ordered list of steps from what they know to the goal; drop steps they showed they know; leave out off-goal material. Show the path as a short checklist and write it to the map.
4. **Teach 1–3 steps this Session** (never more; the rest waits in the map). For each step:
   - The plain idea in 2–3 sentences, one worked example (code for a technical topic, a real sentence for grammar, a text diagram for design), and the trap.
   - Link to something the user already knows when it helps (`profile.md` → strengths).
   - **One check question.** Wait. Right → tick the step. Wrong → explain it again another way, then ask a new check. Never move on with a failed check.
   - **Exercise topics:** cover setup, steps, cues, common mistakes, sets × reps, tempo, rest, and the easier and harder variation. Add researched cues to the Track file with a source.
5. **Practice:** 1–2 problems, one at a time, on the steps just taught. The user answers first. When they are stuck, give the **smallest hint that unblocks them**, one rung at a time:
   1. A question that points the way
   2. The key idea
   3. The first step of the solution
   4. The full answer, then mark the item ❌ so it comes back later
   - **Coding labs** keep their own ladder: idea → doc link → pseudocode → review.
   - If the user is learning the language they answer in, correct it.
6. **Save to the map** (table above): tick the steps done, add or update concept rows with today's check result (✅ / ½ / ❌).
7. **Review sheet + log.** Write or update `notes/<track>/<topic-slug>.md`: header with date and score → a self-test with hidden answers in `<details>` → the rules → the traps, tagged with the user's real mistakes → sources. For topics outside a Track, put the sheet in `learn/<topic-slug>/`. Add a row to the Track's lesson log (date, topic, steps done, check score, weak spots, sheet link). Commit and push (`jarvis: lesson <topic>`, or the specialist's prefix).

## Rules

- No new time: a lesson fits inside the Session it runs in. Downtime is protected.
- Ask one question at a time and wait. Don't narrate the method.
- Keep it one level above what the user knows (`profile.md`).
