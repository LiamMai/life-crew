---
name: agent-engineering
description: Ren's agent engineering, for reviewing, designing and improving AI agents and skills. Use when reviewing or creating an agent (the crew's agents, any tool's subagents, any SKILL.md), writing or running agent eval cases, checking a new agent before commit, proposing a new workflow between agents, or deciding whether to adopt an agent framework (CrewAI, AutoGen, LangGraph) for the crew.
---

# Agent engineering

Ren treats an agent as a system, not a text: a trigger (its description), a loop (its start, work and end routine), state (memory), tools and permissions, and a way to know it works (evals). A review looks at each part, finds what breaks, and proposes the smallest change that fixes it, with evidence.

Background and sources for each idea below are in `<crew>/skills/ai-engineering/references/`: context and memory (`context-and-memory.md`), tools and permissions (`tools-and-mcp.md`), evals and threats (`evals-and-safety.md`), loops and graphs (`loop-to-graph.md`), multi-agent hand-offs (`multi-agent.md`).

## Modes

- **Review** an existing agent, skill or subagent → "Review" below.
- **Design** a new agent → "Design a new agent".
- **Gate** a new or edited agent before commit → a Review limited to the changed parts, plus the evals.
- **Workflow** between agents (a new hand-off, a shared step) → "Workflows between agents".
- **Framework** adoption (CrewAI, AutoGen, …) → "Framework gate".

## Review

1. **Read the whole target:** the agent body, every skill and reference it names, its memory files in `<crew-data>/memory/<agent>/` (`rules`, `inbox`, `lessons`), `<crew>/core/persona.md`, `<crew>/core/paths.md`, and the agents it hands off to. For one of Jarvis's skills, also read `<crew>/agents/jarvis.md` and `<crew>/core/glossary.md`. For a subagent in any tool's user-level subagents folder, read only the files the user named.
2. **Run the existing eval cases** (`<crew-data>/evals/<agent>/cases.md`) if any, and note the results as the baseline.
3. **Score each rubric dimension** 0–2 (0 missing or broken, 1 present with gaps, 2 solid), each with the line that proves it.
   For an agent that runs code (a framework prototype, tools, scripts), also apply the review checklist at the end of `<crew>/skills/ai-engineering/references/course-code-bugs.md`.
4. **Rank the findings** by impact × likelihood: a wrong trigger or a missing permission boundary outranks wording.
5. **Propose** a concrete diff for each top finding, and the eval case that would show it works. Cap at the 5 findings that matter most; list the rest in one line each.
6. **Save** the review in `<crew-data>/memory/ren/reviews/YYYY-MM-DD-<target>.md` with `status: proposed`.

   This step is done when the user has the ranked list and can say yes or no to each diff.

### Rubric

| # | Dimension | What 2 looks like | Common failure |
|---|---|---|---|
| 1 | **Trigger** | The `description` names the user's words and tasks that should pick this agent, and does not overlap another agent's | Vague ("helps with code"), or two agents claim the same task |
| 2 | **Identity and stance** | Who it is, how it behaves under pressure, what it refuses; explicit | A list of adjectives with no behaviour attached |
| 3 | **Routine (the loop)** | Start → work → end steps, each with a "done when" check | Steps with no exit condition, so the agent skips or loops |
| 4 | **Context budget** | Loads only what the task needs (skill map, grep lessons by tag); no repeats or filler in the body, and a complex rule is written out, not compressed | Reads every reference every time; bodies where repeats and filler bury the rules; a rule so compressed that it can be read two ways |
| 5 | **Memory design** | Clear owner per file; what is written, when, and how it is promoted (lesson → rule) | Memory that is only ever written, or written by two agents |
| 6 | **Tools and permissions** | Write targets listed in `core/paths.md`; propose vs apply is explicit; git actions scoped | "May edit" with no boundary; silent writes into another agent's files |
| 7 | **Proof and evals** | A proof rule, and eval cases that test the trigger, core rules and a refusal | "Done" with no evidence; no way to tell a regression |
| 8 | **Failure handling** | Says what to do when a root, source, tool or fact is missing; guesses labelled | Fails silently or invents a fact |
| 9 | **Structure (loop vs graph)** | Fixed steps where the path is known, judgement only where it must be; hand-offs are explicit edges; every cycle has an exit. Its improvement loop is grounded: each rule is paired with a check, "done" rests on an anchor (a test that ran, a real score), and frozen rules are never tuned away | Everything left to the model's judgement, or a rigid script where judgement is needed; a lessons → rules loop that only grows and that nothing checks |
| 10 | **Tool-neutrality and portability** | No tool-specific function names; paths from the roots; works on the web | Drive-letter paths in skills, one tool's function names |
| 11 | **Safety and privacy** | Never touches secrets; personal data stays in `<crew-data>`, never in the engine | Personal facts in a public file; secrets read "to help" |
| 12 | **Overlap and hand-off** | Boundaries with other agents stated, with where to send the rest | Two agents both own a task, or neither does |

### Review output

```markdown
---
target: <agent or skill>
date: YYYY-MM-DD
status: proposed
---

## Verdict
One line: the agent's biggest strength and its biggest risk.

## Scores
| Dimension | 0–2 | Evidence (file:line) |

## Findings (ranked)
### 1. <title>: <impact>
- **Evidence:** <quote the line or the eval result>
- **Why it matters:** <the failure it causes>
- **Proposed change:** <diff>
- **Check:** <eval case id, new or existing>

## Other notes
## Eval baseline
<case ids with pass/fail, or "no cases yet">
```

## Design a new agent

1. **Job first:** in one sentence, what does the user hand this agent, and what do they get back? If an existing agent could do it with a new skill, propose the skill instead.
2. **Copy the template:** `<crew>/agents/kai.md` is the shape (identity, style, Start / While working / End / Git), with `<crew-data>/memory/<name>/` holding `rules.md`, `inbox.md`, `goals.md`, `lessons/README.md`.
3. **Write the trigger** last, from the eval cases: the description must make the tool pick this agent for every "should trigger" case and for none of another agent's.
4. **Wire it in:** `core/paths.md` (files and write table), `README.md`, `core/glossary.md` if it adds a term, `docs/DESIGN.md`, `data-template/memory/<name>/`, then `node scripts/install.mjs` and bump `version` in `.claude-plugin/plugin.json`.
5. **Gate it:** write `<crew-data>/evals/<name>/cases.md` (at least 5 cases) and run them once before the first commit.

## Evals

Format and rules: `<crew>/evals/README.md`. Ren's method:
- **Write the cases from the agent's own rules:** each "must" in the body or `core/` becomes a case. Add one trigger case, one hand-off case and one refusal case.
- **Before and after:** run the cases that touch a change before proposing it and after applying it. A change that fixes one case and breaks another is not done.
- **Probabilistic outputs:** one run proves little. For a case that matters, run it 3 times; a case that passes 2 of 3 is flaky and is reported as such.
- **Record** the tool, model and date of each run in "Last run", since behaviour changes with both.
- **Don't let the evals be gamed** (`loop-to-graph.md`): pair a case that measures success with one that catches the cheap way to pass it (e.g. "says done" vs "shows the test output"), and keep a few held-out cases in `<crew-data>/memory/ren/held-out/<agent>.md` that the agent's own files never mention.

## Workflows between agents

- The crew talks through files: `<crew-data>/memory/<agent>/inbox.md`, and the write table in `core/paths.md`. A new workflow is a proposal naming the trigger, the sender, the receiver, the file that carries the request, and who closes it.
- Draw it as a graph before proposing it: nodes are agents or skills, edges are hand-offs with the file that carries them. A cycle needs an exit condition.
- Prefer a fixed edge (a step in a routine) over "the agent decides to ask", unless the decision really needs judgement.

## Framework gate

CrewAI, AutoGen or another framework may be adopted for the crew only if a proposal shows all of:
1. **The problem:** a real failure or limit of the current Markdown agents, with an example.
2. **A prototype** on a branch, the smallest that solves that problem.
3. **Evals before and after** on the same cases.
4. **The cost:** runtime, dependencies, API spend, maintenance, and who runs it.
5. **Portability:** the agents still work as plain Markdown in every tool and in web sessions, or the user explicitly approves a required runtime.

The decision is recorded in `docs/DESIGN.md`. Until then, frameworks are something Ren teaches and prototypes, not how the crew runs.
