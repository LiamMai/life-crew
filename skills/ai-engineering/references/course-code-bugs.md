# Bugs in the official course and docs sample code

Sources: MS L2–L18 READMEs and notebooks (ai-agents-for-beginners @ 645f056), HF U1–U4 and bonus units (agents-course @ cab39fb), AutoGen docs (AG docs, @ 8390985), CrewAI docs v1.15.52 (CR docs / guide / learn, @ a3bed5b). Read in full 2026-12-13. The notebooks have no saved outputs, so each bug below comes from reading the code, not from running it. Labels: `nb` = notebook, `README` = lesson text.

**How Ren uses this file.** There are two uses. (1) **Bug-hunt exercises:** before the learner builds a step in `curriculum.md`, Ren gives them the matching sample and asks them to find the defect before they read this entry. Then they write a test that fails on the original and passes on their fix. (2) **Review heuristics:** each group heading is a question to ask about any agent code, whether it came from the user, from an AI assistant or from a vendor's tutorial. The lesson running through all of them: **question AI outputs and official samples alike.** A sample that runs is a demonstration. It is not a design to copy. The entries are short. Each gives the source, what the code does, why it is wrong, the fix and the principle.

## 1. Identity and authority taken from the model
The model must never be the one that says who the user is or how much may be spent. Code takes those from the session and checks them.
- **(MS L13 nb) Memory user id.** *Does:* the memory tools take `user_id` as an argument the model fills in, and the instructions tell the model which id to use. *Wrong:* a confused or prompt-injected model can read or write another user's memory. *Fix:* inject the id from the authenticated session and leave it out of the tool schema. Test with a prompt that asks for another user's id. *Teaches:* identity belongs to the session, not to the prompt.
- **(MS L16 nb) Refund approval.** *Does:* `issue_refund` needs approval, and code auto-approves amounts up to 50. *Wrong:* the `amount` is whatever the model wrote. Nothing checks it against the order total or checks that the order belongs to this customer, and the simulated reviewer returns True by default. *Fix:* in the approval function, load the order, compare the amount, check ownership, and make the default answer deny. *Teaches:* a gate that checks the call but not its arguments is half a gate.
- **(MS L16 nb) Memory in the user turn.** *Does:* per-customer memory is pasted into the user message. *Wrong:* the model can read stored text as fresh user instructions. *Fix:* put it in system instructions or a context provider. *Teaches:* keep data out of the channel that carries authority.

## 2. State shared across users, sessions or runs
- **(MS L2 nb, Azure OpenAI variant)** *Does:* a tool keeps `_last_destination` at module level. *Wrong:* every session and every user shares it. *Fix:* keep per-session state on the session object. *Teaches:* process-global state is a cross-user leak.
- **(MS L14 README) Context provider.** *Does:* it stores learned preferences in one in-memory set and detects them by keyword ("window seat"). *Wrong:* all users share the set, and the keyword match is brittle. The lesson admits the first problem. *Fix:* key the store by user and use a real extractor. *Teaches:* the same leak, inside a framework hook.
- **(HF B2 nb) Feedback trace id.** *Does:* it saves the last `trace_id` in a module global so a thumbs click can be attached to it. *Wrong:* with two users at once, one user's feedback lands on the other user's trace. *Fix:* store it per session. *Teaches:* eval data can be corrupted by the same concurrency bugs as product data.
- **(AG docs: core/design-patterns/multi-agent-debate) Debate state.** *Does:* solver round counters and buffers live on instances that all share the key "default", and nothing resets them. *Wrong:* a second question breaks the round logic. *Fix:* key the agents by question id. *Teaches:* actor keys are the isolation boundary, so choose them from the data.
- **(AG docs: core/cookbook/langgraph-agent)** *Does:* it uses a fixed thread id of 42. *Wrong:* once a checkpointer is added, every conversation shares one checkpoint. *Fix:* use one thread id per conversation.

## 3. Cache keys that ignore who is asking
- **(MS L16 nb) Support cache.** *Does:* it caches answers keyed by the normalised question only, and it also caches the refund path's reply. *Wrong:* customer B asking "where is my order A1002?" gets customer A's answer, which may contain A's memory. A replayed "refund issued" means no refund was issued. *Fix:* key on tenant or customer, query, model version and policy version. Cache only non-personal, idempotent answers, set a TTL, and never cache a turn that called a write tool. *Teaches:* a cache key must include everything that can change the answer, and side effects are never cacheable.

## 4. Gates that classify text instead of the action
- **(MS L6 README) Post-action approval.** *Does:* it asks for approval after the agent has answered. *Wrong:* the cost is spent and the side effect has happened, so the approval controls nothing. *Fix:* put the gate before the side effect. *Teaches:* the order of steps decides whether a gate is a control.
- **(MS L6 nb) Risk-tier gate.** *Does:* it is a pre-action, fail-closed gate with tiers and a JSONL audit log. It is a good design, but it picks the tier by substring matching on the *description the model wrote*. *Wrong:* a model can describe a destructive act in harmless words. The substrings also misfire: "get" matches "budget", "read" matches "already", "post" matches "postpone". "book" is medium tier and auto-approved, though booking spends money. *Fix:* look up the tier in a fixed table keyed on the tool name and arguments actually being called, and deny anything unknown. *Teaches:* gate the call, not the prose about the call.
- **(MS L7 nb) Booking tools.** *Does:* the booking tools use a bare `@tool`, so the planner's plan runs purchases with no approval. *Fix:* set `approval_mode="always_require"` on every tool with side effects. *Teaches:* planning can be free, but execution must pass a gate.
- **(MS L16 nb) Release gate.** *Does:* the README and the function signature say the threshold is 0.8, the per-case check uses 0.5, and the README snippet hard-codes 0.8, so the parameter is never used. The scorer is keyword overlap on four cases. None of them tests refunds, approvals or routing, and only the small-model route is gated. *Fix:* one case set per route, with negative and approval-path cases, a structured scorer, and a test that a known-bad build fails. Fail the build if a gate parameter is unused. *Teaches:* a gate needs its own tests.
- **(HF U2 smolagents multi-agent) `final_answer_checks`.** *Does:* a model judges the plot, and the check rejects the answer when `"FAIL" in output`. The judge prompt says "don't be harsh". *Wrong:* a judge that only quotes the word "FAIL" rejects a good answer, and "don't be harsh" loosens the bar. *Fix:* use structured PASS/FAIL output and validate the judge on labelled cases. *Teaches:* a judge-based gate inherits the judge's errors.
- **(CR learn: hooks) A guard that raises the wrong exception.** *Does:* an `@on(PRE_TOOL_CALL)` hook raises `ValueError` to block. *Wrong:* CrewAI swallows every hook exception except `HookAborted`, so the tool still runs. *Fix:* raise `HookAborted`, and write a test proving the tool did not run. *Teaches:* check whether your framework fails open or closed.

## 5. Parsing model output with substrings and regexes
- **(HF U2 langgraph first_graph)** *Does:* it classifies spam with `"spam" in text and "not spam" not in text`. *Wrong:* "no spam indicators" counts as spam. Splitting on "reason:" also swallows the rest of the answer. *Fix:* structured output with a `Literal` field.
- **(AG docs: core/design-patterns/group-chat)** *Does:* it picks the next speaker by finding the first role name that appears in the model's reply. *Wrong:* it picks the wrong role when one name contains another or the reply names two roles, and an unmatched reply raises. *Fix:* constrained output or a rule (the docs themselves prefer a rule).
- **(AG docs: core/design-patterns/multi-agent-debate)** *Does:* a regex pulls out the `{{n}}` answer. *Wrong:* it raises if the model skips the format. *Fix:* structured output plus a retry.
- **(MS L8 nb, conditional workflow)** *Does:* the writer's and reviewer's `response_format` is commented out. *Wrong:* `model_validate_json` raises on a chatty or fenced reply. *Fix:* enforce the schema at the API.
- **(CR learn: hooks example; CR docs: collaboration)** *Does:* it detects delegation by searching `output.raw` for "Delegate work to coworker". *Fix:* listen to tool-usage events.
- *Teaches (whole group):* text is not an interface. Use schemas for anything that code branches on.

## 6. Unbounded loops and missing exits
- **(AG docs: core/design-patterns/reflection)** *Does:* the coder–reviewer loop ends only when the reviewer says APPROVE. *Fix:* cap the rounds and give the reviewer different information, such as a test result. The cap rule is Ren's. The docs do not have it.
- **(AG docs: core/design-patterns/handoffs)** *Does:* it has no cap on tool-loop rounds. If the model makes a delegate call and an ordinary tool call in the same turn, the agent keeps talking after the handover. *Fix:* return as soon as a delegate call is made, and cap the loop.
- **(AG docs: core/design-patterns/group-chat, code-execution-groupchat, quickstart)** *Does:* the run stops only when a human types approve, or when agents happen to stop publishing. *Fix:* add a turn, token or time cap, or `stop_when`.
- **(HF U2 llama-index workflows)** *Does:* a coin-flip retry loop is guarded only by the workflow `timeout`. *Fix:* keep a counter in `ctx.store`.
- **(MS L9 README) Strategy switch.** *Does:* any bad feedback flips between two hotel strategies. *Wrong:* repeated bad feedback makes it ping-pong. *Fix:* a cap, plus recording *why* a strategy failed (raise the quality floor) rather than just flipping.
- **(CR docs: agents, planning)** *Does:* `max_reasoning_attempts=None` and `PlanningConfig(max_attempts=None)` refine until the plan is "ready", and `max_steps` is only a hint in the prompt. *Fix:* set both explicitly.
- *Teaches:* every loop that depends on the model needs a hard exit in code, and the exit is a tested path.

## 7. Errors swallowed, crashing, or dressed as success
- **(MS L17 nb) Local tool loop.** *Does:* it calls `json.loads(arguments)` and `TOOL_IMPL[name](**args)` without try/except. *Wrong:* one malformed call from a small model kills the run. *Fix:* catch the error and return it to the model as a tool result. *Teaches:* return errors as observations. Small models break this rule most often.
- **(MS L9 nb) Fallback flight tool.** *Does:* the prompt tells the model to call a backup on a "404". The backup returns "No flights found in any system" as a normal string. *Wrong:* not-found and outage are treated alike, the fallback costs model turns, and an exhausted fallback looks like success. *Fix:* a try/except fallback inside one tool, an error taxonomy (not found, transient, permission) with fallback only on transient errors, and an explicit failure result.
- **(HF U2 langgraph document_analysis_agent)** *Does:* `extract_text` swallows exceptions and returns `""`, and `divide` has no guard for zero. *Wrong:* "no text" and "failed" look identical to the agent. *Fix:* return explicit error strings.
- **(MS L10 nb) Expense parser.** *Does:* it validates each row with Pydantic and silently drops bad rows. *Wrong:* the claim total falls with no warning. *Fix:* count and report rejected rows.
- **(MS L13 nb) Hotel search.** *Does:* when nothing matches, it returns the first three hotels. *Wrong:* plausible but irrelevant results. *Fix:* return "no match".
- **(CR guide: evaluating-use-cases)** *Does:* it parses a crew's final text as JSON with a bare `except` fallback and truncates to 1,000 characters. *Fix:* `output_pydantic` on the task.
- **(CR guide: migrating-from-langgraph)** *Does:* the router sends any unknown classification to `process_business`. *Fix:* an explicit "unknown" route.
- **(CR learn: bring-your-own-agent)** *Does:* the converter returns the raw string when parsing fails. *Wrong:* adapted agents quietly lose the structured-output guarantee. *Fix:* raise.
- **(HF U3 tools)** *Does:* the smolagents tool's `__init__` never calls `super().__init__()`.
- *Teaches:* a failure must be visible to the model, to the caller and in the trace. CrewAI makes this explicit with `ToolFailure` and `tool_failure_policy` (CR docs: tools).

## 8. Retrieval that looks right without retrieving
- **(MS L5 nb) Lenient retriever.** *Does:* a document matches if any query word is a substring of its text. *Wrong:* short words ("a", "in") match everything, so any real sentence returns all four documents, and the answers still look grounded. *Fix:* drop stopwords and use BM25 or embeddings. Score retrieval separately from generation. *Teaches:* test retrieval on its own.
- **(MS L5 nb) "Checker".** *Does:* the same model searches again with the same tool. *Wrong:* it cannot catch a wrong knowledge base. *Fix:* give the checker a second source or a rule.
- **(MS L17 README vs nb)** *Does:* the README says the Chroma vectors are on disk, but the notebook uses the in-memory `chromadb.Client()`. *Fix:* `PersistentClient(path=...)`.
- **(MS L4 nb)** *Does:* city lookup uses `key in location_lower`. *Wrong:* short keys match the wrong city.

## 9. Randomness and live data that break repeatable tests
- **(MS L4 nb, MS L7 nb)** *Does:* confirmation numbers come from Python's `hash()`, which is salted per process for strings. *Fix:* hashlib, or a seeded fixture.
- **(HF U3 tools)** *Does:* the weather tool is random, and the Hub download counts are live (three pages show three different numbers). *Fix:* deterministic stubs in regression tests, and live data only in smoke tests.
- **(MS L6 nb, meta-prompt)** *Does:* it generates the system prompt at temperature 1.0. *Wrong:* if it is regenerated at runtime, the prompt differs every run. *Fix:* generate once, review it, commit it.
- *Teaches:* an eval that fails at random teaches nothing. Pin what you are not testing. (MS L18 gets this right: expiry checks take `now` as a parameter.)

## 10. Prompt, prose and code that disagree
When they disagree, the code is what runs.
- **(MS L3 nb)** The instructions say "check availability", but the agent has no tool for it, so the model invents availability. **(MS L2 nb)** Users ask "which destinations do you have?" and no list tool exists. *Fix:* check every instruction and expected question against the tool list.
- **(MS L7 nb)** `dependencies` is just prompt text and `assigned_agent` is a free `str`. *Fix:* topological sort in code and an enum.
- **(MS L8 nb, conditional)** The prompt says "rewrite until it meets the requirements", but the graph has no back-edge, and the LLM reviewer is asked to count words. *Fix:* add a capped back-edge and do the word count in code.
- **(MS L5 nb)** "ALWAYS search first" is only an instruction. *Fix:* call retrieval in code before the model.
- **(MS L15 nb)** The README says Python compares the listings, but the schema asks the vision model for `cheapest_listing` and `average_price`. *Fix:* extract rows, compute in code, check URLs with a regex.
- **(MS L10, L11, L12 nbs)** These notebooks are titled observability, MCP, A2A, and history reduction with a scratchpad, but contain no tracing, no protocol, no truncation and no persisted note. *Fix:* label them as stubs, then build the missing half.
- **(HF U2 smolagents retrieval)** The text claims memory across runs, but nothing persists. That needs `reset=False`.
- **(CR README flow sample)** Nothing ever sets `self.state.confidence`, so the router always takes the low branch. **(CR learn: conditional-tasks)** The comment contradicts the condition's logic. **(CR docs: flows)** The sample output shows both router branches running.
- *Teaches:* read the code, not the title or the comment.

## 11. Plain code slips
- **(MS L9 nb) Judge on the wrong pair.** The evaluator is given the Paris question, but `{response}` was reassigned and holds the Berlin answer. The 1–5 scores have no anchors and are run once. *Use:* a ready-made test of whether a judge notices a mismatched question and answer.
- **(MS L7 README)** The class `TravelPlan` is interpolated into the prompt instead of the plan instance.
- **(HF U2 smolagents vision)** The callback tests `isinstance` on the wrong variable and reads `step_logs` after the loop.
- **(HF U2 langgraph first_graph)** The Langfuse invoke passes `draft_response`, but the state field is `email_draft`. `read_email` is a no-op, and messages are concatenated by hand instead of with a reducer.
- **(AG docs: custom-agents; core/components/model-context)** `on_messages` may get an empty list, and a hand-written agent must add its own reply to its context or it forgets what it said.

## 12. Unsafe execution, secrets and destructive defaults
- **(MS L9 README)** Code generation is run with `exec()`, with no sandbox. SQL is built with f-strings. *Fix:* a container with no network and a time limit, parameterised queries and a read-only role.
- **(MS L11 github-mcp)** The GitHub token is passed on the server command line, which exposes it in process lists and shell history. The setup doc describes a `--port` for a stdio server, which does not exist. **(CR docs: mcp)** The examples put API keys in the URL query string. *Fix:* environment variables, headers or an auth object.
- **(MS L17 nb)** `LOCAL_MCP_COMMAND.split()` breaks quoted paths, and an environment variable that names a command is a way to run any command. The path sandbox should resolve the root once.
- **(AG docs: studio/faq)** Dumped configs contain API keys, and WebSocket tokens travel in the URL. CrewAI training writes its results to `.pkl` files (CR docs: training). **Ren adds:** loading a pickle can run code, and the docs don't warn about it, so load only files you made.
- **(MS L13 cognee nb)** It starts with `prune_data` and `prune_system`, which wipe the store. That is fine in a demo and destructive if copied.

## 13. Audit records with gaps
- **(MS L18 README) `ReceiptedTool`.** *Does:* it signs a receipt after the tool returns. *Wrong:* a crash between the effect and the receipt leaves an unrecorded action. A raised exception produces no receipt. The in-process counter is not safe under concurrency. *Fix:* write an intent receipt before the call and an outcome receipt after it, including on errors, with an atomic sequence. *Teaches:* an audit trail is only as complete as its worst code path.

## Review checklist (Ren adds)
For any agent code: Who supplies identity and amounts? What is shared across users? What is in the cache key? Does the gate read the call or the prose? What happens on a malformed reply? Where is the loop's hard exit? Does a failure look like success? Is retrieval tested on its own? Are the tests deterministic? Do the prompt and the graph agree?
