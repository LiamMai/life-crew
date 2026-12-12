# Scheduled cloud tasks (templates)

Claude Code can run a cloud agent on a schedule. These templates turn the crew's daily rhythm into reminders that run without your computer. Each one needs **both repos attached**: your private data repo and `life-crew`, and the Claude GitHub App installed on your data repo.

| Template | When | What it does |
|---|---|---|
| [`nightly-checkin.md`](nightly-checkin.md) | every evening, ~30 min before your bedtime | checks whether today's Check-in is logged; if not, leaves a short prompt in today's log and runs due Recall Checks when you answer |
| [`weekly-review.md`](weekly-review.md) | your Weekly Review day | prepares the Weekly Review draft from the week's logs, so the live review takes 10 minutes |

## How to set one up

1. In Claude Code, run `/schedule` (or open the scheduled tasks page) and create a task.
2. Attach the two repos.
3. Paste the template's **Prompt** section as the task prompt, and set the schedule in **your** time zone.
4. Run it once by hand to check it can pull and push your data repo.

A scheduled task can't ask you questions while it runs, so the templates only prepare and remind; the conversation happens when you next open a session.
