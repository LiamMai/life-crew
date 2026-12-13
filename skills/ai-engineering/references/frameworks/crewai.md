# CrewAI

Sources: crewAIInc/crewAI README and the versioned docs v1.15.52 at commit a3bed5b (concepts, MCP, guides, learn pages, tools and observability catalogs, telemetry), read 2026-12-13. All concept, MCP, guide and learn pages were read in full; the tool catalog pages only for their requirements and warnings. Facts below hold for v1.15.52 unless a release is named; the API moves fast.

## Model
- **Agent:** role, goal and backstory, plus `llm`, tools, step cap (`max_iter`), `max_rpm`, `max_retry_limit` (2), tool-result `cache` (on) and `allow_delegation` (off). Delegation is just two extra tools ("delegate work", "ask question") whose only context is what the caller writes into them. (CR docs: agents, collaboration)
- **Task:** `description` (the process) and `expected_output` (the deliverable) are required; optional `agent`, per-task `tools` (replace the agent's), `context` (earlier tasks), `async_execution`, `human_input`, `output_pydantic`/`output_json` (one only, pass the class not an instance), `guardrail(s)`, `output_file`. (CR docs: tasks; CR guide: upgrading)
- **Crew + process:** `Process` has exactly two values. Sequential: in order, every task names an agent. Hierarchical: needs `manager_llm` or `manager_agent`, tasks are not pre-assigned, the manager assigns by role and reviews, and every manager decision is a model call. The "hybrid" wording on the index page is marketing. (CR docs: processes; CR learn: hierarchical process)
- **Standalone agent:** `Agent.kickoff(messages, response_format=Model)` runs one agent with no crew or task; `crewai create agent` makes a one-agent project. The lightest option, and the one to use inside a Flow step. (CR docs: agents; CR guide: standalone agent projects)
- **Project layout:** `crewai create crew` is now JSON-first (`crew.jsonc`, `agents/<name>.jsonc`); YAML plus `@CrewBase` is `--classic`. `custom:<tool>` and `{"python": "module.attr"}` references run local Python at load, so only open JSON crews you trust. (CR guide: first crew; CR docs: crews)
- **ConditionalTask** runs when `condition(previous_output) -> bool` is true; give the previous task typed output so the check is plain code. (CR learn: conditional tasks)

## LLM layer
- Model strings are `provider/model-id`. **Five providers are native** with their own extra (OpenAI, Anthropic, Gemini incl. Vertex, Azure, Bedrock via Converse); everything else (Ollama, Groq, Mistral, Hugging Face, OpenRouter, watsonx …) goes through LiteLLM and needs `crewai[litellm]`. The LiteLLM removal guide says the `litellm` package was quarantined on PyPI after an incident and recommends native providers; `custom_openai=True` plus a `base_url` points the native OpenAI client at any compatible server (vLLM, Ollama, proxies). (CR docs: llms; CR learn: llm connections, litellm removal)
- **Context window:** CrewAI uses 85% of the window listed in its bundled catalog. A model missing from the catalog falls back to 8,192 for most providers (about 6,963 usable) and a custom `BaseLLM` without `get_context_window_size()` to 4,096. Set `LLM(context_window_size=...)` for any new or self-hosted model, or summarising starts absurdly early. (CR docs: agents, llms)
- **Overflow:** with `respect_context_window=True` older turns are summarised before sending (exact quotes can be lost); with `False` an oversize request raises `SystemExit`, which `except Exception` misses. Tool results over 25% of the window become a preview plus a temp file. (CR docs: agents) See `../context-and-memory.md`.
- Always set `llm`: the default comes from `OPENAI_MODEL_NAME` and pages name different default models. Some reasoning models reject `temperature` (`drop_params`). No model fallback or router is built in. (CR docs: llms; CR learn: llm connections)
- `function_calling_llm` is a separate, cheaper model for the tool-call step; spend the strong model on manager, planner and analysis roles (the guide's June 2025 leaderboard is stale). (CR docs: agents; CR learn: llm selection guide)

## Flows and persistence
- `@start` (several allowed), `@listen(method | "label" | or_(...) | and_(...))`, `@router` returning a label string. Declare labels with a `Literal[...]` return type or `emit=[...]` so `flow.plot()` can draw them. A `@start` method runs once and cannot loop; a revision loop listens to `or_("draft", "needs_revision")`. Router labels must match exactly, so normalise a classifier's free text or nothing runs. (CR docs: flows; CR learn: human feedback in flows; CR guide: evaluating use cases)
- State is a dict or a typed `Flow[Model]`, always with an `id`. `flow.usage_metrics` totals every model call in the run; `kickoff().token_usage` is only the last crew's. (CR docs: flows)
- **Two separate persistence systems** (the flows page says so; the CLI tools differ):

| | Flow `@persist` | Checkpointing |
|---|---|---|
| Saves | flow state after each persisted method | full runtime: config, task progress, outputs, memory, events, lineage |
| Store | SQLite (`FlowPersistence` pluggable) | `./.checkpoints`, JSON (atomic) or SQLite |
| Resume / fork | `restore_from_state_id` forks under a new id; `inputs={"id"}` resumes but is deprecated since 1.14.5 | `X.from_checkpoint()`, `Crew.fork(branch=...)` |
| Browse | `crewai flow states / state / diff` | `crewai checkpoint` TUI |
| Trap | unknown id silently starts fresh | callables, lambdas, `@tool` functions not importable, custom LLMs and Pydantic classes don't fully come back |

  Combining the two on one kickoff raises `ValueError`. Callbacks restore only with `CREWAI_DESERIALIZE_CALLBACKS=1`; a checkpoint is data, so enable that only for trusted files. (CR docs: checkpointing, flows; CR guide: mastering flow state, inputs-id deprecation)
- For conversational flows, put `@persist` on one terminal step: class-level persist can leave a mid-turn snapshot as "latest". (CR guide: conversational flows)
- `crewai replay -t <task_id>` is the older, simpler mechanism: rerun the latest kickoff from one task. (CR learn: replay tasks)

## Memory and Knowledge (brief)
- **Memory:** one `Memory` class with an LLM that infers scope, importance and categories on save, recall scored by similarity, recency and importance, and **consolidation that can update or delete an older record by LLM judgement**. LanceDB at `./.crewai/memory`; default embedder is 3072-dim, so older 1536-dim stores break on upgrade. Analysis failures degrade quietly (scope `/`, importance 0.5). Content goes to the memory LLM. (CR docs: memory) Detail in `../context-and-memory.md`.
- **Knowledge:** pre-loaded sources injected per task, top 3 above score 0.35 on a rescaled 0–1 scale (permissive; raise to 0.5+). Default store is a **per-process temp Qdrant folder deleted on exit**, so every process re-embeds; a fixed local path allows one process at a time; share via a Qdrant server or ChromaDB. Old ChromaDB-default data is not migrated. Default embedder is OpenAI `text-embedding-3-small` even with a Claude LLM. Collections are named per agent role, so two agents with one role share chunks and a rename orphans data. The agent's LLM rewrites each task into a search query first (a hidden call). (CR docs: knowledge) Detail in `../rag.md`.

## Tools, MCP and security
- Tools are `BaseTool` subclasses or `@tool` functions; the description is what the model reads to choose, so write it as a trigger. Typed (Pydantic) returns reach the agent as JSON. `result_as_answer=True` makes the tool output the final answer unreviewed. (CR docs: tools; CR guide: publish custom tools)
- **Tool failures:** an error payload that doesn't raise looks like success. Return `ToolFailure(...)`; `tool_failure_policy` is `warn` by default (`ignore`, `raise`), and a crew can finish with a non-empty `tool_failures` list, so check it before trusting `raw`. (CR docs: tools)
- **MCP** (this page exists; the old note was wrong): `Agent(mcps=[...])` with URLs, `url#tool`, platform slugs or `MCPServerStdio/HTTP/SSE` configs; `MCPServerAdapter` for manual lifecycle (`stop()` in `finally`). Tool filters, prefixed names, lazy connections; unreachable servers are skipped with a warning. Only MCP tools are adapted (no prompts or resources) and only a result's first text part is read. (CR docs: mcp overview, DSL, adapters) The protocol itself is in `../tools-and-mcp.md`.
- **MCP security page:** trust before connecting; **tool metadata alone can inject instructions** once listed, even if never called; stdio runs commands with your rights; confused deputy, DNS rebinding, token passthrough. **Ren adds:** the docs' own examples put API keys in URL query strings, which end up in logs and traces; use headers or `auth`. Static allow-lists are a security control, not a convenience. (CR docs: mcp security)
- **Code execution:** `allow_code_execution` and `CodeInterpreterTool` are deprecated and removed; use a remote sandbox (E2B, Daytona, Modal). The learn page on coding agents still describes the old flag. (CR docs: agents; CR tools catalog)
- **Telemetry:** on by default; collects role and tool names, not prompts or outputs. Opt out with `CREWAI_DISABLE_TELEMETRY=true`. AMP tracing is separate (`tracing=False` or `CREWAI_TRACING_ENABLED=false`); a first-run prompt can switch it on. Leave `share_crew` off: it sends backstories and outputs. (CR docs: telemetry, cli)

## Guardrails, hooks and human-in-the-loop
- **Task guardrails:** a function `(TaskOutput) -> (bool, value)` that can validate or transform; a string builds an LLM guardrail on the task agent's model. `guardrails=[...]` chain in order and silently override `guardrail`. Retries default to 3 (`guardrail_max_retries`). `DecisionGuardrail` asks an external yes/no service and fails closed. (CR docs: tasks)
- **`@on` hooks:** one API, `@on(InterceptionPoint.X, agents=, tools=)`, at run boundaries (`EXECUTION_START`, `INPUT`, `OUTPUT`, `EXECUTION_END`), model calls, tool calls and steps. A hook proceeds, mutates in place, replaces (returns a value) or aborts with `HookAborted`. **Fail-open: any other exception is swallowed**, so a guard that raises `ValueError` guards nothing. A blocked tool call returns a "blocked" message and the agent carries on. A global boundary hook fires twice per `crew.kickoff()` (crew and flow), so check `ctx.crew`. (CR learn: execution hooks, tool hooks, boundary hooks)
- **Human-in-the-loop, four mechanisms:** task `human_input=True` (console); `@human_feedback` in Flows, where an LLM collapses free text into one `emit` outcome (exact matches skip the LLM; set `default_outcome`; async providers pause and resume via `Flow.from_pending(...)`); `tools_requiring_approval`; and a `PRE_TOOL_CALL` hook calling `ctx.request_human_input`. (CR learn: human-in-the-loop, human feedback in flows; CR guide: standalone agent projects)
- **`tools_requiring_approval` details:** a parallel batch runs the calls before the first listed tool and holds the rest, and a reject doesn't undo what already ran, so **list every state-changing tool**. Outside a conversation turn a listed tool never runs; a pending approval is lost on restart without durable flow storage. (CR guide: standalone agent projects)
- `@human_feedback(learn=True)` writes LLM-distilled lessons into memory and pre-edits the next draft: an unreviewed feedback-to-memory loop (see the Goodhart note in `../evals-and-safety.md`). (CR learn: human feedback in flows)

## Planning, reasoning, training, testing
- **Agent planning:** `PlanningConfig` plans, refines, runs each step in its own tool loop, observes and replans (up to 3). `reasoning_effort` low adds no review call; medium (default) reviews every step with a model call; high may also finish early. `max_attempts=None` refines without bound and `max_steps` is only a hint; a stray `{` in a custom prompt silently disables planning. `reasoning=True` is deprecated (`planning=True` ≈ low effort, one attempt). (CR docs: planning, reasoning)
- **Crew planning** (`planning=True`) appends a plan to every task; the default planner model needs an OpenAI key whatever the agents use. (CR docs: planning)
- **`crewai train`** is interactive (forces `human_input`), stores feedback in pickle files and appends LLM-written suggestions to prompts, keyed by role. A role rename drops them. **Ren adds:** never load a `.pkl` from an untrusted source. (CR docs: training)
- **`crewai test -n 3`** scores tasks 1–10 with an OpenAI-only evaluator and an undocumented rubric: a regression signal, not ground truth. (CR docs: testing) Judge validation is in `../evals-and-safety.md`.

## Designing agents and tasks
- **80/20:** put about 80% of the design effort into tasks and 20% into role, goal and backstory; a sharp task lifts a plain agent, a vague task sinks a perfect persona. (CR guide: crafting agents)
- **Agent:** role = job title plus niche; goal = outcome plus quality bar; backstory = working style, method and values that agree with the role. Specialise the role, stay versatile in application. The guide's "15 years of experience" backstories are flavour with no evidence behind them. (CR guide: crafting agents)
- **Task:** description carries process, inputs, scope, purpose; expected output carries format, sections, counts and ideally an example. One purpose and one output per task; name keys for machine-readable results and use `output_pydantic` for the real guarantee. (CR guide: crafting agents)
- **Anti-patterns:** vague one-liners; "god tasks" (split and link by `context`); description and expected output asking for different things; automating a process you haven't done by hand; starting hierarchical; vague agents. (CR guide: crafting agents)
- **Print the assembled prompt.** CrewAI wraps the persona in its own hidden scaffolds (a format reminder, a ReAct block for tool users, a "JSON only" note for structured output). Print it from `crewai.utilities.prompts.Prompts` or a trace before shipping; override with `system_template`/`prompt_template` or a `prompt_file`. (CR guide: customizing prompts)
- **Ren adds, for Markdown-defined agents** (like `agents/<name>.md` here): the persona paragraph is the cheap 20%; review effort belongs in the procedure, the inputs each step reads and the expected-output sections. Check that each skill's one-line description reads as a trigger condition (the guides make the same point for tool descriptions and flow routes), replace years-of-experience claims with testable decision rules, split god procedures, and read what the host tool actually sends, not just our file. CrewAI's own scaffold writes `AGENTS.md` with one-line `CLAUDE.md`/`GEMINI.md` imports, the same tool-neutral layout this repo uses. (CR guide: agents-md, conversational flows)

## Production architecture: crews vs flows
- The docs' stance: **start with a Flow, even for one crew.** The Flow owns typed, minimal state, branching and persistence; crews are units of work for a focused goal, fed with explicit `kickoff(inputs=...)` and written back to state. Use structured outputs between steps and hooks for sanitising; `akickoff` is true async while `kickoff_async` just wraps a thread. (CR docs: production architecture, crews)
- Use-case scoring: rate **complexity** and **precision**. Low/low: a simple crew. High precision, low complexity: a Flow with direct LLM calls or one structured-output crew. High complexity, low precision: a multi-agent crew. High/high: a Flow orchestrating crews with validation steps. A conversation aid, not a measurement. (CR guide: evaluating use cases)
- The LangGraph migration guide maps StateGraph → Flow and conditional edges → `@router`; its "better in production" lines are vendor claims. (CR guide: migrating from LangGraph)

## Tool catalog and observability (summary)
`crewai[tools]` has about 85 tool pages (the catalog still says "40+") in these categories: search, scraping and browsers, files and documents (sandboxed read/write, per-format RAG search), databases and vector stores, cloud, remote sandboxes, AI/ML and automation. Most need a vendor key; many `*SearchTool`s quietly need an OpenAI key for embeddings; NL2SQL with DML can destroy data; `CREWAI_TOOLS_ALLOW_UNSAFE_PATHS=true` disables path and SSRF checks for every tool. Observability plugs in through OpenTelemetry instrumentors, vendor SDK init calls (some before importing CrewAI) or a gateway `base_url`. Event listeners must stay referenced or they are garbage-collected and never fire. (CR tools catalog; CR docs: telemetry, event listener)

## Failure modes
- Delegation loops (fix: specialists `allow_delegation=False`, clear hierarchy). (CR docs: collaboration)
- Hidden model calls: memory analysis, consolidation, knowledge query rewriting, string guardrails, planning reviews, hierarchical manager turns, human-feedback classification. A schema-conversion call happens **only when the final answer doesn't already fit** the output model; with tools on, the schema is only in the prompt. If conversion fails, `pydantic` is `None` and only `raw` is set. (CR docs: tasks, knowledge, memory, planning)
- **Ren adds**, gathering the sections above: silent fallbacks are the common thread: unknown persisted id, failed planner, memory analysis errors, swallowed hook exceptions, router labels that match nothing, a `.pkl` keyed by an old role.
- Docs drift: stale sample code (a router sample that runs both branches, a ConditionalTask comment contradicting its logic, a README router that never sets its state), MCP pages still using `reasoning=True`.

## Doc contradictions (v1.15.52)
| Topic | Page A | Page B | Ren's call |
|---|---|---|---|
| Repeated identical calls | Agents (1.15.29 upgrade notes): 5 identical calls with the same result **anywhere in the run**, cache hits count, raises `ToolExecutionFailedError`, ignores `tool_failure_policy` | Tools: **consecutive** only, note on the 4th, forced final answer on the 5th, any different call resets, policy `raise` aborts | Unresolved; test on your version before relying on either |
| `max_iter` default | Agents: 20 | Customizing agents: 25 | Set it explicitly (upgrade guide says defaults changed) |
| Checkpoint defaults | Crews: `task_completed` only, `from_checkpoint("latest.json")` | Checkpointing: three triggers, `restore_from` | Checkpointing page |
| Flow resume | Production architecture, flows: `inputs={"id"}` resumes | Inputs-id deprecation: deprecated since 1.14.5, use `restore_from_state_id` (which forks) | Deprecation guide; note the replacement forks rather than resumes |
| Telemetry off | README: `OTEL_SDK_DISABLED` | Telemetry: `CREWAI_DISABLE_TELEMETRY` | Telemetry page |
| Code execution | Coding agents: `allow_code_execution=True` | Agents, catalog: deprecated, removed | Deprecated |
| Delegation default | Sequential process: "automatically set up" | Agents: `allow_delegation=False` | False |
| Flow state store | LangGraph migration: LanceDB | Flows: SQLite (LanceDB is memory) | SQLite |
| MCP timeouts | DSL: 10/30/15 s | Overview: 30 s; adapter 30 s | Unverified |
| Native providers | Connections: five | Llms: also Snowflake, DeepInfra | Five with own extras; the others ride native clients |

## Choose when / avoid when
- **Choose** for several roles with distinct goals and tools where some autonomy helps, in Python, with memory, guardrails, hooks, checkpointing and HITL in one package; or a Flow-first app calling agents and crews at a few steps.
- **Avoid** for a single prompt or fixed pipeline (plain code or a Flow with direct LLM calls), when every hidden call counts, when sensitive data can't reach the memory LLM or default OpenAI embedder, or when you need APIs stable for months.
- **Ren adds:** prefer native providers over LiteLLM, set `llm`, `context_window_size`, `max_iter` and telemetry flags explicitly, and enforce approvals with `HookAborted` or `tools_requiring_approval`, never with prompt text.

## Exercises
1. **Approval that gates.** A crew with `read_inbox` and `send_email`. Add a `PRE_TOOL_CALL` hook scoped to `send_email` that raises `HookAborted`; test that the send is blocked, then swap in `ValueError` and show it runs anyway (fail-open). Repeat with `tools_requiring_approval` and a parallel read+send batch.
2. **Repeated-call probe.** A polling tool that returns the same value; call it five times consecutively, then interleave a different call, under each `tool_failure_policy`. Record which page's description matches v1.15.52, and fix the contradiction row above.
3. **Persona vs task (80/20).** Rewrite one of this repo's agent files against the crafting guide, keep the persona fixed and vary only the task text (vague vs description plus expected output), score both on a rubric over five fixed prompts, and print CrewAI's assembled prompt to list what the framework adds.
