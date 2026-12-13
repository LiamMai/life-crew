# Multi-agent systems and orchestration

Sources: MS L6, L7, L8, L10, L14 (ai-agents-for-beginners @ 645f056), HF U2 (agents-course @ cab39fb), AG docs (AgentChat teams, selector, swarm, Magentic-One, GraphFlow, human-in-the-loop, termination; Core design patterns and cookbook; @ 8390985, v0.4–0.6.2), CR docs v1.15.52 (collaboration, crews, processes, flows, human-in-the-loop, evaluating-use-cases) — all read in full 2026-12-13.

## When more than one agent
- Justified by: work that parallelises, tasks that split by speciality, different expertise, or roles that need **separate permissions or audit trails**. Each agent gets its own context window and tools, so it stays focused. (MS L8)
- The sharpest evidence for splitting is **token isolation**, not roles: one 20-step agent filled its context; a manager plus a web sub-agent each kept their own memory, and input tokens per step fell. (HF U2 smolagents multi_agent_systems)
- Not justified when one instruction set and one toolset suffice (MS L8 knowledge check). AutoGen says to tune one agent first and build a team only when it fails (AG docs: agentchat/tutorial/teams). CrewAI scores a use case on complexity and precision; only high complexity earns a multi-agent crew, and high precision earns a Flow around it (CR docs: evaluating-use-cases; treat the 1–10 scoring as a conversation aid).
- Over-decomposition is the common error: MS L8's refund scenario has fifteen agents, several of which (notification, reporting, analytics) are plain services. An agent is justified by judgement or language work; deterministic steps are code. **"Fault tolerance"** only exists if you code fallbacks or independent branches; in a pipeline one failed stage stops the chain. (MS L8, reader's analysis)

## Building blocks (MS L8)
Communication (who shares what), coordination (resolving conflicts), each agent's decision logic, **visibility** (log agent, action, time, outcome), topology (centralised, decentralised, hybrid), human-in-the-loop rules.
- Core framing: a pattern *is* its set of message types and who handles them; design the message types first. (AG docs: core/design-patterns/intro)
- **Execution graph ≠ message graph:** edges decide who runs; by default everyone still sees everything. Restrict context explicitly (AutoGen `MessageFilterAgent`, CrewAI task `context`, a Core topic per specialist). (AG docs: agentchat/graph-flow; CR docs: tasks)

## Orchestration patterns and their implementations
| Pattern | How it decides who's next | Implementations |
|---|---|---|
| **Sequential / pipeline** | fixed order in code | CrewAI sequential process; MAF sequential; AutoGen RoundRobin (`max_turns` = agent count for one pass); AutoGen Core **topic chain** (each agent publishes to the next stage's topic type, run key as topic source, so concurrent runs stay apart) |
| **Concurrent / fan-out** | parallel branches, then merge | MAF concurrent (results arrive in completion order, key by executor id); GraphFlow fan-out/fan-in with activation groups; Core: several subscribers on one topic, topic routing by priority, or `gather` over direct sends to differently keyed workers; CrewAI `async_execution` tasks joined by `context`, Flow `and_`/`or_` |
| **Group chat, model-routed** | an LLM picks the next speaker from names and descriptions | AutoGen SelectorGroupChat (`selector_func` / `candidate_func` override, cheaper selector model); Core group chat (manager publishes `RequestToSpeak`; excludes the last speaker) |
| **Hand-off / swarm** | the current agent hands off by a tool call | AutoGen Swarm (latest `HandoffMessage` wins; shared transcript); Core handoffs (**delegate tools** whose result is a topic: the agent publishes the whole chat to the target and stops answering); LlamaIndex AgentWorkflow (root agent, one active speaker); MAF hand-off; CrewAI's two delegation tools |
| **Agent-as-tool** | one model calls specialists as functions; no shared transcript | AutoGen `AgentTool`/`TeamTool` (parallel calls off); smolagents `managed_agents` (sub-agent needs `name` and `description`) |
| **Manager / hierarchical** | a manager plans, delegates, reviews | CrewAI hierarchical (needs `manager_llm` or `manager_agent`; every manager step is a call); Magentic-One (task and progress ledgers, re-plans on stall); AutoGen nested team (`SocietyOfMindAgent`, an information silo) |
| **Graph / workflow** | edges in code, LLM only at decision nodes | AutoGen GraphFlow (experimental); LangGraph; LlamaIndex Workflows; CrewAI Flows (`@router` labels); MAF workflows (Pregel-style supersteps) |
| **Mixture of agents** | layers of workers; each layer sees the previous layer's answers; an orchestrator synthesises | AutoGen Core (fresh instance per layer and index; synthesis prompt says inputs may be wrong). Cost = layers × workers calls |
| **Multi-agent debate** | solvers revise after hearing neighbours, then **majority vote** | AutoGen Core: four solvers in a ring, each hears two neighbours (sparse topology keeps cost down), fixed rounds, aggregator votes |
| **Reflection (maker–checker)** | producer and reviewer alternate until approval | AutoGen RoundRobin writer + critic; Core coder/reviewer with a JSON rubric; CrewAI guardrails; details in `patterns.md` |
| **Collaborative filtering** | several experts each contribute to one recommendation | MS L8 example |

Sources for the table: MS L8, L14; AG docs (agentchat teams pages; core/design-patterns/*); CR docs (processes, collaboration, flows, tasks); HF U2 smolagents, llamaindex.

Pattern notes:
- **Prefer rules to a router model** where rules suffice (editor always after writer); model routing costs a call per turn and is unpredictable. The Core group-chat sample maps the model's reply to a role by substring, which breaks if one name contains another: use constrained output. (AG docs: core/design-patterns/group-chat)
- **Hand-off pitfalls** (Core sample): the source agent can keep talking after a delegate call if the same turn had ordinary tool calls (return at once); the full history is copied on every hop; the delegate tool's description is the only routing logic. On Swarm, resume after a human with a `HandoffMessage` to the asking agent. (AG docs: core/design-patterns/handoffs; agentchat/swarm)
- **Parallel only if independent:** MS L8's concurrent notebook had to tell the planner it would not see the research. If one branch needs another's output, use a sequential edge. (MS L8)
- **Typed decision nodes:** LLM output → Pydantic validation → code picks the edge is the cleanest way to mix judgement and routing. Always include a catch-all route ("unknown", `default_agent`); a router that dumps unrecognised labels into one branch hides classifier noise. (MS L7, L8; CR docs: migrating-from-langgraph)
- **State keys:** per-instance state under one shared key ("default") mixes concurrent runs, which is how the debate sample breaks on a second question. Key by session or request id. (AG docs: core/design-patterns/multi-agent-debate)

## Termination and control
- Every multi-agent run needs explicit stop conditions: max messages, token budget, timeout, a keyword, a hand-off to the user, or an external stop. Combine them (either / both). AutoGen has eleven built-ins, checked once per agent response. (AG docs: agentchat/tutorial/termination)
- **Keyword stops are brittle:** "TERMINATE" can fire on a quote or never fire. A critic that calls an `approve()` tool, stopped by a function-call condition, is sturdier; always add a message or token cap behind it. (AG docs: agentchat/tutorial/termination)
- **Stop vs abort:** a graceful stop ends after the current agent's turn with state consistent; cancellation aborts mid-turn and can leave state half-written. In Core, `stop()` does not cancel running handlers, and a publish loop with no stop rule ends only when agents go quiet. (AG docs: agentchat/tutorial/teams; core/framework/agent-and-agent-runtime)
- **LLM-conditioned loops need a hard cap:** a GraphFlow review loop or a CrewAI revision loop may never exit on its own. Several official samples (Core reflection, group chat, handoffs) have no iteration cap at all. (AG docs: agentchat/graph-flow; core/design-patterns/*)
- CrewAI: delegation is exactly two tools ("delegate work", "ask question"); a coworker knows only what goes in `context`. Delegation loops are a named failure; fix with a clear hierarchy and `allow_delegation=False` on specialists (the default, despite the sequential page implying otherwise). Five identical tool calls with identical results stop the task, not configurable in 1.15.x. (CR docs: collaboration, agents, sequential-process)
- Multi-agent drift: give agents distinct prompts and a routing controller; for planning-heavy loops consider a stronger model. Limiting turns also limits multi-turn prompt attacks. (MS L10, L6)

## Human in the loop
- **In-run, blocking:** AutoGen `UserProxyAgent` blocks the team, and a blocked run can't be saved; only for quick approvals. `input_func` connects it to a web socket. (AG docs: agentchat/tutorial/human-in-the-loop)
- **Between runs:** stop on a turn cap or hand-off to the user, save state, resume when the reply arrives. (AG docs: agentchat/tutorial/human-in-the-loop)
- **On the message path:** an AutoGen Core intervention handler intercepts tool calls sent to a tool agent and asks a person; denial returns to the model as an error. Agents don't know the gate exists. (AG docs: core/cookbook/tool-use-with-intervention) Other equivalents: Magentic-One `approval_func` for code; CrewAI `PRE_TOOL_CALL` hook raising `HookAborted` (any other exception is swallowed, so the gate fails open), `tools_requiring_approval` (list every state-changing tool: calls already run in a parallel batch are not undone), `@human_feedback` in Flows (an LLM maps free text to an outcome; set `default_outcome`), task `human_input`; MAF `RequestInfoEvent` and approval flags. (CR docs: execution-hooks, standalone-agent-projects, human-in-the-loop; MS L14)
- Approval belongs **before** the side effect, decided on the tool name and arguments, not on the model's own description of the action. (MS L6)

## Cost
- Every turn is a model call; model-routed selection, manager steps, crew planning and feedback classification each add one. Shared histories grow on every message and every hand-off. Cap with token budgets, bounded contexts and a cheaper routing model. (AG docs: selector-group-chat; CR docs: processes, flows)
- Track it yourself: AutoGen's `TaskResult` has no cost field (sum `models_usage` or an event-logger handler; streaming reports zero usage unless enabled); CrewAI's `flow.usage_metrics` covers the whole run while `kickoff().token_usage` is only the last crew. (AG docs: migration-guide, core/framework/logging; CR docs: flows)

## Applying it to this crew (Ren adds)
- The crew is a **file-based hand-off topology**: Jarvis decides when; Kai, Mira and Ren decide content; requests between agents travel through each agent's `<crew-data>/memory/<agent>/inbox.md`, changes to the plan go as proposals to `<crew-data>/plan/proposals.md` (Jarvis applies them at the weekly review once the user approves), and permissions are explicit in `core/paths.md`. In pattern terms it is closest to Core's handoffs with typed messages: each inbox entry is a message to a known agent type, and the topic is the file. It has no runtime, so no loops can run away, and the cost is that nothing happens until a person starts a session.
- What the material sharpens: (1) the inbox entry is the hand-off payload, so it must carry everything the receiver needs (Core copies the whole chat; CrewAI's coworker knows only `context`); (2) the user's review is the approval gate, and it sits before the side effect (a merged change), which is the right place; (3) token isolation is already free here, since each agent session starts with its own context.
- A runtime framework is only worth it if it fixes a failure this has (see the framework gate in `skills/agent-engineering/SKILL.md`).
