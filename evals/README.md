# Eval cases

One folder per agent in the data repo: `<crew-data>/evals/<agent>/cases.md` (cases use the user's own files, so they stay private; held-out cases go in `<crew-data>/memory/ren/held-out/`). Ren writes and runs them (`<crew>/skills/agent-engineering/SKILL.md` → "Evals"). A change to an agent, skill or core file is checked against the cases before and after.

## Case format

```markdown
## <id>: <short name>
- **Tests:** <the behaviour or rule this case checks, with its source line, e.g. agents/kai.md "Proof">
- **Prompt:** <exactly what to send the agent>
- **Setup:** <files or state needed first, or "none">
- **Pass if:** <observable checks, each yes/no>
- **Fail if:** <the specific failure this case guards against>
- **Last run:** YYYY-MM-DD, <tool and model>, pass | fail, <one-line note>
```

Rules:
- Each case checks one behaviour, and its pass checks can be answered yes or no by reading the reply.
- Cover the trigger (does the tool pick this agent?), the start routine, the core rules, a hard edge case and a case where the agent should refuse or hand off.
- Run by hand for now: paste the prompt into the tool, compare to "Pass if", update "Last run". An automated runner (paid API calls) comes only if the hand runs prove useful.
- Never put personal data (scores, work details) in a prompt; use a made-up but realistic one.
