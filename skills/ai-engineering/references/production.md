# Production: accuracy, latency and cost

Sources: MS L2, L10, L14, L16, L17 (ai-agents-for-beginners @ 645f056), HF U0, B3 (agents-course @ cab39fb), AG docs (AgentChat, Core, migration guide @ 8390985), CR docs v1.15.52 (production-architecture, llms, agents, flows, telemetry; learn: llm-connections, litellm-removal-guide; guide: evaluating-use-cases, @ a3bed5b), IM1 (Feb 2025). Read 2026-12-13. Sample bugs: `course-code-bugs.md`.

## Fine-tuning last (IM1)
- Don't reach for fine-tuning first. It needs curated data, compute and expertise. Try prompt and context changes and parameter tuning first. Fine-tune only with a measured gap, a success metric decided in advance, and a clear return. CrewAI's "training" is prompt suggestions, not fine-tuning. (CR docs: training)

## Balance intelligence against latency
- Pick the metric the user cares about: some tasks need speed (fraud checks), some need depth (legal research). Optimise **time to value**, not raw latency or raw quality. Long tasks need progress, partial results and async delivery. (IM1)
- Match the decision cadence to the model's latency. A reason-and-act loop takes seconds, so agents fit turn-based games and not real-time ones at about 30 decisions per second. (HF B3)
- If model calls take most of a run's time, use a faster model or parallel calls. (MS L10)

## Cost levers (MS L16 order of impact)
1. **Right-size the model,** proven by eval. Evaluation sets the quality floor, and routing and caching push cost down toward it.
2. **Route by complexity:** Foundry Model Router or your own classifier. The L16 router uses keywords and a 20-word limit, which is cheap and brittle: "where is my refund?" goes to the large model. Validate the router on logged traffic, compare cost and eval score per tier, and log the routing reason as a span attribute. A cheaper model can also do the routing itself: AutoGen's selector and CrewAI's `function_calling_llm` take separate clients. (MS L16 nb; AG docs: selector-group-chat; CR docs: agents)
3. **Cache:** key on tenant or customer, normalised query, model version and policy version. Set a TTL. Cache only non-personal, idempotent answers, and never cache a turn that called a write tool (the L16 sample breaks both rules). Caching tool results is often safer than caching answers. AutoGen's `ChatCompletionCache` keys on the exact arguments, so it suits repeatable evals and tests. (MS L10 nb, L16 nb; AG docs: core/components/model-clients)
- Set `max_tokens` budgets. Batch several queries into one call only when the work is independent and not personal. Count tokens before sending. (MS L10 nb; IM1)
- **Hidden calls:** CrewAI memory analysis and consolidation, string guardrails, structured-output conversion (made only when the answer doesn't already fit), crew planning (one call per task), agent planning (plus a review call per step at medium or high effort), knowledge query rewriting, and the classification of each `@human_feedback` reply. AutoGen's selector adds one call per turn. smolagents' `planning_interval=N` adds a call every N steps. (CR docs: planning, knowledge, tasks; AG docs; HF U2)
- **Token accounting traps:** AutoGen streaming reports zero usage unless you opt in. AutoGen v0.4 dropped built-in cost tracking, so sum `models_usage` yourself. CrewAI `flow.usage_metrics` covers the whole run, while `kickoff().token_usage` covers only the last crew. Cached and reasoning tokens are subsets of the total, so don't add them twice, and Anthropic cache reads and writes are folded into prompt tokens. (AG docs: migration-guide, model-clients; CR docs: flows)

## Reliability
- Stateless instances with threads in a store (no sticky sessions), concurrency limits, exponential backoff, and a graceful "still working" reply instead of an error. Add retries, a dead-letter path and alerts. (MS L16)
- **Fallback provider:** if provider A is down, switch to B (MS L10). No framework here does it for you. AutoGen v0.4 removed v0.2's `config_list` failover, and CrewAI documents no model fallback. CrewAI does convert gateway errors returned with HTTP 200 into the matching exception, so ordinary retry logic works. (AG docs: migration-guide; CR docs: llms)
- **Loops:** termination conditions, and for planning-heavy tasks a larger reasoning model. (MS L10)
- **Context limits:** CrewAI uses 85% of the catalogued context window. An unknown model gets 8,192 (6,963 effective), so deferral and summarising start far too early: set `context_window_size`. With `respect_context_window=False`, an oversized request raises `SystemExit`, which `except Exception` does not catch. (CR docs: agents)

## Operations (MS L16)
- The model is a small part of a production agent (the lesson's rough figure is about 20%). The rest is hosting, identity, state, failure handling, cost, quality gates and trust controls.
- Deployment shapes: client-hosted loop (you own everything), hosted container (the platform runs your framework), managed prompt agent (the platform owns orchestration), workflow graph (explicit branches, approvals, checkpoints). Choose by who owns orchestration, not by where users see the agent. (MS L2)
- Identity: one managed identity per agent with least privilege (read-only on the knowledge base). MCP servers are untrusted dependencies.
- **Testing pyramid:** smoke tests on every deploy (a CI job calls the endpoint under an OIDC federated identity with a consumer-only role), offline eval before promotion, online eval continuously. Lifecycle: author, version, evaluate offline, deploy, observe, feed failures back, retire.

## CrewAI production architecture: Flow first (CR docs: production-architecture; CR guide: evaluating-use-cases)
- The official stance is to start with a Flow, even for one crew. It gives typed Pydantic state, explicit branches and loops, and traceable steps. Crews are "units of work" for steps that need autonomy. Plain Python steps or a single structured `LLM` call cover the rest.
- Keep state minimal and typed. Pass data into a crew explicitly (`crew.kickoff(inputs=...)`) and write the result back into state. Use structured outputs for anything another step or the app reads.
- Choose with two axes, complexity and precision. High precision points to a Flow with direct calls. High complexity with low precision points to a crew. Both high points to a Flow orchestrating crews with validation steps. The guide offers this as a conversation aid, not a measured rule.
- Run long work with `akickoff` (truly async); `kickoff_async` only wraps the sync call in a thread. Use `@persist` for crash recovery, placed on a terminal step: class-level persist can snapshot mid-run. Resume with `restore_from_state_id` (forks a new id). `inputs={"id": ...}` is deprecated, and an unknown id silently starts fresh. (CR guide: conversational-flows, mastering-flow-state)

## Local models
- Foundry Local SDK 2.x: initialise the manager, register the execution providers (CPU always works), download the model by alias, load it, start the web service, then point the ordinary OpenAI client at `<url>/v1` with a dummy key and `model.id`. The agent code stays the same and only `base_url` changes. The lesson picks Qwen because it emits well-formed tool calls. It estimates 8 GB of RAM as the minimum for a 7B model and 16 GB as comfortable. Wrap argument parsing in try/except: small models break JSON most often. (MS L17)
- Ollama: set `num_ctx` (the course uses 8192), or the system prompt with the tool list is silently truncated (HF U0). AutoGen marks its Ollama client experimental and needs `model_info` flags for unknown models (AG docs). In CrewAI, `custom_openai=True` with a `base_url` sends any OpenAI-compatible local server through the native SDK, without LiteLLM (CR learn: llm-connections).
- Hybrid routing: sensitive or simple work goes local, hard non-sensitive work goes to the cloud, and when the cloud is down, degrade to local rather than fail. (MS L17)

## Choosing a framework in 2026 (as of 2026-12-13)
- **AutoGen is archived:** its README says no fixes or support and points new projects to **Microsoft Agent Framework**, which it calls "1.0, production-ready, stable APIs", with a first-party migration guide. Note what has no MAF counterpart before migrating (selector functions, termination algebra). (AG README @ 8390985)
- MAF: `frameworks/microsoft-agent-framework.md`.
- **CrewAI and LiteLLM:** CrewAI's removal guide says the `litellm` package was quarantined on PyPI after an incident and recommends native providers to shrink the supply-chain surface. Prefixes such as `ollama/`, `groq/` and `mistral/` still route through LiteLLM. The Learn page counts five native providers, and the LLMs concept page adds Snowflake and DeepInfra. Check with `pip show litellm`. Also budget for default-on telemetry (opt-out in `evals-and-safety.md`). (CR learn: litellm-removal-guide; CR docs: llms)
- Per-framework notes: `frameworks/`.

## Common production issues (MS L10)
Inconsistent output: sharper prompts, smaller tasks. Loops: termination conditions. Bad tool calls: test tools alone, use better names. Multi-agent drift: distinct prompts, a routing controller.
