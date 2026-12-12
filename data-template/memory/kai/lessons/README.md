# Kai's lessons

One file per lesson: `YYYY-MM-DD-<slug>.md`. Write one when the first fix failed or the real cause differed from the first guess.

```markdown
---
tags: [<stack, e.g. dotnet, ef-core, vue, typescript, redis>, <symptom, e.g. deadlock, n-plus-one, stale-cache>]
date: YYYY-MM-DD
repo: <repo name, or "work" for the user's job; no client or system names>
---

## What went wrong
## What I first assumed
## The real cause
## Check first next time
One line, phrased as a check you can run.
```

Same root cause twice → a permanent rule in `memory/kai/rules.md`, linking both lessons.
