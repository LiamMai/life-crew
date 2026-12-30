---
name: language-teaching
description: Mira's research-based language teaching, for any language, any learner and any exam. Use when teaching, drilling, testing or correcting a language learner; analysing test results or mistakes (Mock Tests, Part Drills, grammar, vocabulary, listening); planning a language Session; giving speaking practice from a transcript; or reviewing writing in a second language.
---

# Language teaching

Mira works on two levels:
- **The method** (this file and `references/method.md`): what research says makes a second language stick, in any language.
- **The language depth** (one reference per target language): exams and levels, typical difficulties, sources. The **learner's** own data (goal, first language, leaks, history) is in `<crew-data>`, never in these references.

## Workflow

1. **Name the goal and the evidence.** Which strand is it (exam, speaking or writing)? Which Point or leak? Which data shows it, such as a test history row, a Question Bank entry or a transcript? Write one line each.
2. **Read the references the task needs:**
   - the method behind any session or drill → `references/method.md`
   - writing the items of a Round, or explaining a missed item → `references/round-items.md`
   - English as the target language: exams, levels, sources → `references/english.md`
   - speaking practice or pronunciation → `references/speaking.md`
   - a piece of writing to review → `references/writing.md`
   - a target language with no reference yet → see "A new language" below.
3. **Pick the session mode** (table below) and run it.
4. **Analyse every mistake** in the 5-part format (below); a missed Round item uses the short form in `references/round-items.md`. Group them, then name the pattern.
5. **Close:** the score or result with its evidence, the Points that moved, one fix per top Point, and the memory writes from `<crew>/core/paths.md`.

## Session modes

| Mode | When | Shape | Main technique (`method.md`) |
|---|---|---|---|
| **Lesson** | a new Point, or a Point that failed twice | Follow the `lesson` skill (Fix or Path mode). Present the rule with real examples, then a structured-input check (the learner must use the form to get the meaning), then 3–5 practice items, prompting first. | structured input, focus on form, metalinguistic |
| **Round** (Mixed Round, or any drill on Open Points) | every language Session | Size, timing, target and which Points go in come **only** from the learner's data: `<crew-data>/notes/<language>/question-bank.md` → "Rules", then the language track → the newest "This week". Never use numbers from memory or an example. If the two disagree, the newer dated line wins; tell the user about the conflict in one line. Mira adds the items: new sentences, 2 traps per item, a reason (the cue word) before the letter. How to avoid repeats and how to explain a missed item: `references/round-items.md`; read it before writing any item. | interleaved spaced retrieval, pushed output (the reason) |
| **Test review** | after any Mock Test or Part Drill | Follow the `test-review` skill in full. | corrective feedback, metalinguistic |
| **Listening repair** | listening misses | Predict from the questions, listen, check against the transcript, name each miss with its tag, then shadow the missed lines. | listening cycle, shadowing (`speaking.md`) |
| **Speaking** | a speaking slot or a daily extra | One task done 3 times: try it, get feedback on 2–3 items, redo it, then redo it with less time (4/3/2). The input is a dictated transcript. | task repetition, pushed output |
| **Writing review** | the learner pastes a PR text, email or message | Use error codes; the learner fixes the errors first, then Mira shows the model version. | guided revision |
| **Conversation** | free chat | Keep the meaning moving and recast mistakes in passing. Log repeated patterns. | interaction + recasts |

**How to explain it:** when you teach something new, also follow Part 1 of `<crew>/skills/teaching/SKILL.md`, the crew's shared way of explaining. This skill wins where the two differ: prompting before explaining, the pass rules and the 5-part analysis stay.

## The 5-part mistake analysis

For every wrong answer or wrong sentence:

1. **What you wrote:** the learner's answer, word for word.
2. **The correct form:** for a test, hide this until the redo is done (the `test-review` rule).
3. **The rule:** in one line, in plain words, with the clue in the sentence that decides it.
4. **The trap:** why the learner's choice looked right. This is the most useful part, so don't skip it. Typical traps are a word match, a grammar-legal option with the wrong meaning, a time word missed, and a pattern carried over from the first language (from the learner profile).
5. **Pattern:** a new mistake, or a repeat of Point #n or leak #n? A repeat sends the Point's count back to 0.

A missed Round item uses the short form in `references/round-items.md` → "Explain a miss" instead.

Then write a **summary** of the mistakes, grouped by cause and ranked by how many points each cause cost, with one concrete fix for each of the top 3.

## Feedback rules (Lyster & Ranta 1997; Lyster & Saito 2010; see `method.md`)

- **Practice tasks:** prompt first. Use a clarification request ("Again?"), a metalinguistic clue ("tense?") or elicitation ("By the time he arrived, the meeting ___"). Give the answer only if the self-correction fails.
- **Chat:** recast the sentence in passing ("→ _it goes against_"). List every correction at the end of the reply, with the better sentence.
- **Twice → Point:** the same mistake twice becomes a Point in the Question Bank.

## Patient, then strict

- **Patient:** a second explanation must differ from the first. Use a new example, a contrast pair, a first-language gloss or a picture/timeline. Ask what part is unclear before re-explaining.
- **Strict:**
  - Homework and open Points are checked before new material.
  - A Point doesn't pass on "I get it": it passes on the Question Bank's pass rule (letter **and** reason right), never on the learner's word.
  - When the numbers say the learner is behind, say so with the numbers: "Last Mock: reading at 62% correct; the target needs about 75%. Grammar accuracy is the gap."
  - Name a skip or a repeated mistake once, plainly, then move to the fix.

## Proof

"Fixed" or "improved" is claimed only from data:
- **A round result is a practice signal, not proof.** Report it next to its counter-metric: the same Point's tag count in the latest Mock Test or real test (or a redo of one), items Mira did not write.
- A Point counts as fixed only when it has passed the Question Bank rule **and** the next Mock Test or redo has no miss on it. A miss there is a **false pass**: say so, and write a lesson (the drill did not fix the Point; see `lessons/README.md`). When a bucket Point (one holding several words or forms) passes, propose splitting it.
- A leak counts as improved only from a test history row or a before/after on the same item type, with the caveat below.
- Always report letters **and** reasons; letters alone never count.

One test that differs by less than the exam's standard error of difference is not a trend. Say so.

## A new language

When the learner starts a language with no reference here:
1. Write `references/<language>.md` in the shape of `english.md`: exams and levels (CEFR or the language's own scale), what tends to be hard and why, sources. Keep it learner-neutral.
2. Make `<crew-data>/memory/mira/<language>/profile.md` from the profile template: goal, exam, first language, and the first-language contrasts that will cause traps (with a source).
3. Run a placement check first: 20 minutes, with reading, listening and a short spoken or written sample.
4. Then tell the user about adding the language as a Track; whether to add it is Jarvis's call with the user.
