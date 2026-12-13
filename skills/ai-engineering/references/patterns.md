# Planning, reflection and agentic design patterns

Sources: MS L3, L5, L6, L7, L9 (ai-agents-for-beginners @ 645f056; L9 and its notebook now read in full), HF U1, U2 (agents-course @ cab39fb), AG docs (Magentic-One, Core design patterns @ 8390985), CR docs v1.15.52 (planning, tasks, human-in-the-loop) — read 2026-12-13.

## Planning (MS L7)
- A planner breaks a vague goal into subtasks, each sent to a specialist agent or tool; a later step merges the results. Small steps are easier to get right.
- **Router vs planner:** if one specialist suffices, route straight to it; plan only when several are needed (the L7 flow then hands the plan to a group-chat manager and a summariser). A greeting flag lets small talk skip planning. (MS L7)
- The plan is **structured output** validated against a schema, so **code**, not prose, routes each subtask. The L7 notebook's `TravelPlan` holds subtasks with `task_id`, `description`, `assigned_agent`, `priority` and `dependencies: list[int]`, plus a budget total and notes; the planner is separate from the executor ("what" vs "how"). (MS L7)
- Make the schema do the work: the README's agent field is an enum of seven names including a catch-all `default_agent`, but the notebook's is a free string, so an invalid agent passes. Keep the enum and the catch-all. (MS L7)
- **Dependencies in prose are not ordering.** The sample only tells the executor to "respect dependencies", so the model decides the order. If order matters, sort topologically in code and run step by step. The model's budget estimate is not a verified number, and the booking tools need no approval, so the plan spends money unchecked: planning can be free, execution must pass a gate. (MS L7, L6)
- **Re-planning:** when a subtask reveals new facts or the user changes a preference, send the previous plan instance plus history back to the planner. Pitfalls in the sample: the class, not the plan, is interpolated into the prompt (the model sees a repr), and a bool arrives as the string "False" because the README asked for JSON in the prompt instead of enforcing `response_format`. Validate before use. (MS L7)
- Magentic-One: an **outer loop** keeps a task ledger (facts, guesses, plan); an **inner loop** writes a progress ledger each step (done? stuck?) and assigns one subtask; a stall for several steps triggers a re-plan. (AG docs: agentchat/magentic-one)
- CrewAI agent planning (`PlanningConfig`): plan, refine until ready, run each step in its own tool loop (`max_step_iterations` 15), observe, re-plan up to `max_replans` 3. Traps: `max_attempts` defaults to unbounded refinement; `max_steps` (20) is only a hint in the prompt, not enforced; a bad placeholder in a custom prompt silently disables planning; medium and high `reasoning_effort` add a review call per step. Crew-level `planning=True` appends a plan to every task and, with the default planner, needs an OpenAI key. (CR docs: planning)
- smolagents `planning_interval=N` inserts a planning step every N steps (one extra call each). (HF U2 smolagents)

## Reasoning patterns (HF U1)
- **Chain-of-thought:** step-by-step reasoning, no tools.
- **ReAct:** reasoning interleaved with actions and observations; the default loop of most frameworks.
- **Code actions** (smolagents CodeAgent) let one step compose several tools with variables and loops, often needing fewer steps than JSON calls; the price is sandboxing. (HF U2 smolagents)
- Reasoning models change the recipe: AutoGen's selector example drops the planner agent and shortens prompts for them, since they plan internally. (AG docs: agentchat/selector-group-chat)

## Reflection and self-correction
- **Maker–checker:** one pass produces, another evaluates and sends it back. Agentic RAG uses it to rewrite queries (MS L5). AutoGen's writer + critic round-robin is its reflection pattern (AG docs: agentchat/tutorial/teams). CrewAI task guardrails return `(ok, feedback)`, and on failure the feedback goes back for a retry, capped by `guardrail_max_retries` (3) (CR docs: tasks). smolagents `final_answer_checks` raise to reject an answer (HF U2 smolagents).
- **Reflection as a protocol:** AutoGen Core builds it from message types (code request, code result, review request, review result): the reviewer runs in JSON mode with a fixed rubric (correctness, efficiency, safety, approval, suggestions) and sees only the last review as feedback; each side keeps per-session memory. (AG docs: core/design-patterns/reflection)
- Papers cited by MS L5: Self-Refine, Reflexion, CRITIC; plus a survey of agentic RAG (arXiv 2501.09136).
- **Ren adds:** a checker with the same model, prompt and context as the maker shares its blind spots. Give it different information (a rubric, a test, a tool result, a second source). Evidence: the Core reflection sample uses one model for both, so the rubric is its only edge; MS L5's checker re-searches the same source, which catches retrieval misses but not a wrong knowledge base; MS L9 asks the agent to evaluate its own answer in the same context. (AG docs: core/design-patterns/reflection; MS L5, L9)
- Put mechanical checks in code: models count words badly, so a "more than 200 words" rule belongs in code, not in an LLM reviewer. And a reject must have somewhere to go: MS L8's conditional workflow tells the writer to "rewrite until it meets the requirements" but has no back-edge, so a reject just ends the run. The graph wins over the prompt. (MS L8)

### Caps: the rule and the evidence
- **Every reflection or revision loop needs an iteration cap and an explicit stop.** This is Ren's rule, not the docs': several official samples have **no cap** and are exactly the anti-pattern. AutoGen Core reflection ends only on APPROVE; the Core group chat ends only when a human types approve; the Core handoff and tool samples loop tools without a limit; LlamaIndex's retry-loop workflow is guarded only by a timeout; GraphFlow's own docs warn an LLM-conditioned loop may never exit. (AG docs: core/design-patterns/reflection, group-chat, handoffs, core/components/tools, agentchat/graph-flow; HF U2 llamaindex workflows)
- Good examples to copy: CrewAI guardrail retries (3), CrewAI `max_replans` (3), MS L6's bounded `max_revisions` on a denied action, smolagents `max_steps`. (CR docs: tasks, planning; MS L6; HF U2)
- Stop sturdily: an `approve()` tool call beats a keyword like "APPROVE" (`multi-agent.md`).

## Metacognition (MS L9)
- **The test:** does the agent reason about its *method* ("I ranked by popularity, so my choice is biased"), or only fix the answer? Most L9 code is the second kind. (MS L9)
- **Strategy switching:** the hotel example moves from cheapest to highest quality on bad feedback, but the demo hard-codes the second strategy, and with two strategies and a flip on every complaint it ping-pongs. Better: record *why* the first failed (quality under a threshold) and change the constraint (a minimum quality), not just the strategy name. (MS L9)
- **Bootstrapping:** build a feasible first plan within the budget, then improve it by swaps. The sample's greedy swap stops after one replacement and can make the plan worse: it shows "start from a feasible baseline", not optimisation. (MS L9)
- **Corrective RAG, as L9 uses the term:** a prompt + tool + evaluation loop driven by *user feedback* (add avoid/favourite preferences, search again, rebuild). That is not the Corrective RAG (CRAG) research method, where a retrieval evaluator grades the retrieved documents and decides to use, discard (and search elsewhere) or refine them. **Ren adds:** the CRAG description comes from the paper as Ren knows it, not from these sources; don't cite L9 to explain CRAG, and check the paper before teaching it.
- **Context loading choices:** pre-load a small, stable fact table (fast, but costs window on every call and covers only what you loaded) vs retrieve on demand (flexible, one more step and failure mode); choose by corpus size and change rate. RAG as a hand-wired prompting technique gives control; RAG as a packaged tool is easier to integrate. (MS L9)
- **Two-stage ranking:** cheap recall, then a model re-ranks and scores; a hand-weighted relevance score (category, price, location) is the baseline to beat first. The sample calls a legacy completions endpoint: keep the pattern, not the code. (MS L9)
- **Search with intent:** informational / navigational / transactional; the sample uses keyword rules, a cheap classifier is better, and transactional intents should go through an approval gate. (MS L9, L6)
- **Unsafe as shown:** generated code run with bare `exec` (needs a sandbox, no network, a time limit) and SQL built with f-strings from preferences (use parameters, give the model the schema, a read-only role). (MS L9)

### Fallbacks: use an error taxonomy (MS L9 notebook)
- The notebook tells the model to call a backup flight tool when the primary errors with "404". Three flaws: "not found" and "service down" are different, so falling back on both wastes calls and hides outages; a model-chosen fallback costs turns and depends on how the framework shows exceptions; and the exhausted backup returns "No flights found in any system" as a normal string, so failure looks like success.
- **Ren adds:** classify errors (not found, transient, permission, invalid input) and fall back only on transient ones; do the fallback deterministically inside one tool with try/except, where it is cheap and testable; return an explicit error result when everything fails, and count fallbacks as a metric.
- The notebook's `ResponseEvaluator` grades a Paris question against a Berlin answer because a variable was reassigned: a ready-made test that a judge notices irrelevant answers. Its 1–5 scores have no anchors and no repeats, so they prove little (see `evals-and-safety.md`). (MS L9)

## Human-centred design principles (MS L3)
Space (connect people and knowledge, work in the background), time (use history, nudge rather than notify, adapt), core (embrace uncertainty, build trust, let people switch it off). Transparency, control, consistency.

## Choosing a pattern (Ren's synthesis of the above)
| Need | Pattern |
|---|---|
| Steps known in advance | fixed pipeline / graph edges, no agent choice |
| One decision point | router (a single classification call) with a catch-all route |
| Unknown number of tool steps | ReAct loop with a step cap |
| Quality bar that can be checked | maker–checker with an external check and a retry cap |
| Several plausible answers, accuracy matters | mixture of agents or debate with a majority vote (`multi-agent.md`); costs several calls per answer |
| Long task that may stall | planner + progress check + re-plan, with a re-plan cap |
| Flaky dependency | deterministic fallback on transient errors only |
| Different expertise or permissions | multi-agent (`multi-agent.md`) |
