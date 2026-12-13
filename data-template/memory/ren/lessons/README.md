# Ren's lessons

One file per lesson: `YYYY-MM-DD-<slug>.md`. Write one when a review finding was wrong, when a proposed change made an eval worse, when an experiment disproved the first hypothesis, or when a teaching step did not land.

```markdown
---
tags: [<area, e.g. prompt, memory, tool-use, multi-agent, eval, crewai, autogen, teaching>, <symptom, e.g. wrong-trigger, context-bloat, hallucination, regression>]
date: YYYY-MM-DD
target: <the agent, skill or topic involved>
---

## What went wrong
## What I first assumed
## The real cause
## Check first next time
One line, phrased as a check you can run.
```

Same root cause twice → a permanent rule in `memory/ren/rules.md`, linking both lessons.
