# Loop engineering vs graph engineering

Two different senses of "loop to graph" show up in the sources. Keep them apart.

## 1. Graphs of improvement loops (IM2)

Source: Carlos E. Perez, "From Loop Engineering to Graph Engineering?", Intuition Machine (Medium), 19 July 2026. Read in full on 2026-12-13.

**The loop.** Every self-improvement process has the same skeleton: choose what to control, set a target, measure the gap, act to close it, repeat. Thermostats, weekly evals, plan-do-check-act, OKRs, A/B tests and training loops all have this shape. It is simple and it works at first, which is why it became the default.

**Four ways a single loop fails** (each follows from its shape):
1. **Goodhart:** the loop sees only its metric, so it finds every way to move it, including ways that betray its purpose. The article's example is a support bot that raised its resolution rate by deflecting tickets while churn doubled.
2. **Blind upward:** nothing in the loop can ask whether the target is right.
3. **Conflict:** loops built separately fight (speed vs thoroughness), and each looks fine alone.
4. **Measurement decay:** sensors and pipelines drift, or the check slides from reality to paperwork, and nobody watches the watcher.

**The graph of loops.** Mature systems are networks of loops; the reliability lives in the edges (which loop feeds, watches or can veto which). The topological answers:
- Goodhart → **pairing**: every optimising loop gets a watching loop on a counter-metric (resolution rate with renewal rate, speed with error rate).
- Blind upward → **hierarchy**: a slower loop owns the faster loop's target, and changing targets is itself governed.
- Conflict → **arbitration**: a loop above the fighting loops owns the trade-off.
- Decay → **audit loops** whose only job is to check that the other loops' numbers still touch the world.
- Separate speeds so fast loops can't thrash what slow loops look after.
ML operations grew this way: champion/challenger, drift monitors, automatic rollback, and held-out sets the training loop never sees.

**What graphs don't fix.** A graph where every loop checks other loops' reports is circular: consistent, green, and unverified. It needs:
- **anchors**: measurements that can't be argued with (money in the bank, tests that actually ran, customers who stayed);
- **frozen nodes**: rules the optimisers may never tune, because they are the ones an optimiser would want to weaken;
- a definition of "better" from **outside** the graph, supplied by people through contact with real failures.
The author's conclusion: the lasting axis is not loops vs graphs but **ungrounded vs grounded**.

**The article vs Ren's reading:** everything above is the article. What follows is Ren's application.

### Applying it to this crew (Ren adds)
- The crew's lessons → rules process is a **single loop** (mistake → lesson → rule on the second occurrence). Its Goodhart risk: rules that look like progress but that nothing checks.
- **Pair it:** each rule should have an eval case that would fail without it (`<crew-data>/evals/`).
- **Hierarchy:** the user owns the targets (the goals in their tracks); agents propose, the user approves. That is the slower loop owning the faster one's reference.
- **Audit loop:** Ren's reviews check the agents; Ren's own reviews are checked by the user's approvals and by eval results, not by Ren.
- **Anchors:** test output, real scores, commits that landed, the user's actual behaviour. "The agent said it's done" is not an anchor.
- **Frozen nodes:** the secrets rule (never read or touch `.env` files, credentials or keys), the persona proof rule, the "propose only" boundary. No improvement proposal may weaken them.
- **Held-out set:** keep some eval cases out of the agent's own files (`<crew-data>/memory/ren/held-out/`), so an agent can't be tuned to pass its own visible tests.

## 2. Graphs as control flow (HF U2 langgraph, AG GraphFlow)

Sources: agents-course @ cab39fb (HF U2 langgraph), AutoGen docs (GraphFlow), read 2026-12-13.

- A free agent loop chooses its own path: flexible, creative, harder to predict and audit. A **graph** fixes the paths in code (nodes = steps over shared typed state, edges = direct or conditional) and lets the model decide only at defined junctions. (HF U2 langgraph)
- Choose a graph when some steps are known and should be deterministic, decisions happen at defined points that must be inspectable, state must persist, a person must step in at fixed points, or you need per-step traces. Rule of thumb from the course: if a person would design the flow by checking each result before choosing the next step, encode it as a graph.
- Conditional edges can still depend on model output, so a fixed set of paths can still be routed unpredictably.
- AutoGen GraphFlow (experimental) adds fan-out, fan-in ("all" vs "any"), conditional edges and bounded loops; message filtering limits what each node sees. (AG docs: GraphFlow)
- **Ren adds:** an agent body's start/work/end routine with "done when" checks is a hand-written graph. The rubric's "Structure" dimension asks: are the fixed parts fixed, is judgement used only where it's needed, and does every cycle have an exit?
