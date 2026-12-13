# Tool use, function calling, MCP and agent protocols

Sources: MS L2, L4, L6, L9, L11 (incl. mcp-agents and github-mcp READMEs), L16, L17 incl. notebooks (ai-agents-for-beginners @ 645f056), HF U1 tools, U2, B1, B3 (agents-course @ cab39fb), AG docs (core components, cookbook, @ 8390985), CR docs v1.15.52 (tools, MCP, MCP security, standalone agents, hooks, tools catalog; @ a3bed5b), IM1 — read 2026-12-13.

## The mechanism
- The model never runs anything. It sees each tool's **schema**, chooses one, and returns a call with arguments as a **JSON string**; the app parses, validates, runs it and sends a string result back. The tool-call message is not the answer. (MS L4; HF U1 tools; HF B1)
- A tool has four parts: description, callable, typed arguments, optional typed output. The model sees only their **text rendering** in the prompt, so build it from the signature and docstring (one source of truth); missing type hints or docstrings degrade it to "no description". (HF U1 tools)
- **The schema is the parser.** The model extracts "origin, destination, date" by filling typed arguments; no separate parser is involved. (MS L2, correcting the README)
- Function-calling models are fine-tuned to emit calls as special tokens and rely less on prompt format. LoRA trains small adapters on a frozen model. (HF B1)

## Wire format: Responses API (MS L4)
- Tools are declared flat (`type: "function"`, `name`, `description`, `parameters` JSON Schema), not in the nested Chat Completions shape.
- The reply's `output` holds `function_call` items, each with a `call_id`, `name` and JSON-string `arguments`. Append those items to the input, run each function, append a `function_call_output` item with the **same `call_id`**, call again. Looping over all items handles parallel calls.
- With `store=False` the call is stateless, so you resend everything each turn.
- **Ren adds** (from the MS L1-9 reader's knowledge, verify): every call needs a matching output, so dispatch through a name→function table and return an error string for unknown names rather than skipping.
- AutoGen Core has the same shape: `FunctionCall` (id, name, JSON args) answered by a result carrying the call id and an **`is_error` flag**; errors go back as results, not exceptions. (AG docs: core components)

## Design rules
- Precise names and descriptions; write the description as a trigger ("use when…") and list allowed argument values in the docstring to cut invented values. (MS L4; HF U2 smolagents tools; CR docs: custom tools)
- **Tool coverage:** every question you expect must be answerable by some tool, or the model fills the gap from training data (an MS L2 agent was asked "which destinations?" with no list tool). An instruction that needs a capability the agent lacks ("check availability" with no tool) **generates hallucinations**; audit instructions against the tool list. (MS L2, L3 nb)
- Validate arguments; return clear, actionable errors so the next step can correct itself. Small local models break this most: parse arguments inside try/except and return the error as the tool result instead of crashing the loop. (MS L17 nb)
- Make failure distinguishable: "unknown" or "not found" as explicit data, never an empty string or `None` from a swallowed exception. (MS L4 nb; HF U2 langgraph)
- No process-level state in tools (an MS L2 tool kept the last destination in a module global, shared by every user). Per-session state lives in the session. (MS L2 nb)
- Least privilege: generated SQL under a read-only role, with parameterised queries (MS L4, L9). Fewer tools is better (MS L12). Test tools outside the agent first (MS L10).
- Make demo or stub tools say they fake work; random or live tools (weather, download counts) break regression tests, so stub them deterministically. (MS L11 mcp-agents; HF U3)

## Failures and fallbacks
- **Error taxonomy:** not found, transient, permission. Fall back only on transient; falling back on "not found" wastes calls and hides outages. A deterministic try/except fallback inside one tool is cheaper and testable than telling the model "if 404, call the backup". An exhausted fallback must not return a success-shaped string. (MS L9 nb)
- **Propose, validate, fall back** (HF B3): the Pokemon agent's model proposes a move by tool call; code matches it against the legal moves (normalised id first), rejects anything illegal, and on any failure plays a safe default so the loop never stalls. **Ren adds:** count the fallback and invalid-proposal rates, or the default silently masks a failing model. Outside games, the fallback is often "ask a human".
- **Framework failure policies:** CrewAI treats an error payload that doesn't raise as success unless the tool returns a `ToolFailure`; a policy (ignore / warn (default) / raise) then decides, and a crew can finish "successfully" with a non-empty failure list, so check it. It also stops repeated identical calls. (CR docs: tools) Details: `frameworks/crewai.md`.

## Approval in code, not in the prompt
- A prompt that says "ask first" is not a gate (MS L6). Gate **before** the side effect, classify by the **tool name and arguments actually called** (a static tool→tier table, unknown = high), never by the model's prose, and fail closed on bad input. (MS L6 nb)
- Framework gates:
  - **MAF:** `approval_mode="always_require"` on a tool pauses the run with pending requests that code answers on the same session; set it explicitly on anything with side effects. The L16 sample auto-approves refunds under a limit but trusts the model's `amount`: validate arguments against the real order inside the approval function. (MS L4, L16 nb)
  - **CrewAI:** `tools_requiring_approval` pauses a conversational turn; in a parallel batch, calls before the first listed tool already ran and a reject doesn't undo them, so **list every state-changing tool**; outside a conversation a listed tool never runs; waiting approvals need durable storage. A `PRE_TOOL_CALL` hook can also gate, but only `HookAborted` blocks: any other exception is swallowed (fail-open). (CR docs: standalone agents, hooks)
  - **AutoGen:** an intervention handler on the runtime intercepts a `FunctionCall` sent to a tool agent and can drop it or return "denied"; agents don't need to know it exists. Magentic-One takes an `approval_func` for code. (AG docs: cookbook, Magentic-One)

## Code execution and file/URL tools
- CrewAI **deprecated its local code execution** (`CodeInterpreterTool`, `allow_code_execution`) in favour of remote sandboxes: E2B, Modal, Daytona (ephemeral per call unless persistent). (CR docs: agents, tools catalog) AutoGen's command-line executors run each block in a new process; prefer the Docker variant, the local one runs on the host; Azure sessions keep state across blocks. (AG docs: components) smolagents' import allow-list is a guardrail, not a security boundary (HF U2). `exec()` of generated code with no sandbox (MS L9) is the anti-pattern.
- **File tools:** resolve the joined path and require the (once-resolved) project root among its parents; return a refusal string. The sandbox protects paths, not prompts: file contents are untrusted text. (MS L17) CrewAI's file read/write tools are confined to a base directory. (CR docs: tools catalog)
- **URL tools and SSRF:** a model-chosen URL can target internal services. CrewAI's URL reader blocks private, loopback and cloud-metadata addresses; one env flag disables every path and SSRF check, so never set it. Its spreadsheet tool only fetches URLs present in the agent's input, not ones a model or tool produced. (CR docs: tools catalog, agents)

## MCP (Model Context Protocol)
- An open standard: **host** (app), **clients** (one per server), **servers**; primitives **tools**, **resources** (read-only data), **prompts**. Tools are discovered at runtime. (MS L11) "One auth method for everything" is a goal, not current fact: auth is per server and the spec moves fast. (MS L11)
- **Warning:** the MS L11 MCP and A2A notebooks only **simulate** the protocols (plain local functions; an in-process workflow). Cite the mcp-agents README instead. (MS L11 nb)
- Long-running agents over MCP (MS L11 mcp-agents README, Python SDK 2.3.0):
  - **Progress:** the server reports done/total/message; the client passes a progress callback. Partial-result payloads were only a proposal.
  - **Resumability:** Streamable HTTP can replay missed events after an event id if the server has an **event store**; the sample's is in-memory and dies with the process, and the client must keep its session id.
  - **Durability:** a tool creates a resource, returns a **resource link** at once, works in the background; the client polls or subscribes (costly at scale).
  - **Elicitation:** the server asks the human mid-run (accept / decline) via a client callback. It's only a gate if the tool refuses to proceed on decline.
  - **Sampling** (server asks the host's model) is deprecated for new integrations per MAF's migration guide; call a provider directly.
  - With several servers, the host does decomposition, retries and synthesis: multi-agent over MCP without A2A.
- Frameworks consume servers directly: AutoGen `McpWorkbench`, smolagents `ToolCollection.from_mcp` (pin the server version), LlamaIndex `McpToolSpec`, MAF MCP tools, CrewAI `mcps=[...]` (URL, `url#tool`, or stdio/HTTP/SSE configs with static or per-role tool filters). CrewAI adapts **tools only** (no resources or prompts) and reads only the first text part of a result. (AG docs; HF U2; MS L4; CR docs: MCP) Details: framework files.
- **Security** (MS L16, L17; CR docs: MCP security):
  - Trust before connecting; pin, scope identity, validate output, no secrets. Remote servers see the queries the model writes. A stdio server runs arbitrary commands with your permissions; a command read from an env var is itself an execution surface.
  - **Tool-metadata prompt injection:** names and descriptions enter the context on listing, so a malicious server injects instructions without any tool being called. **Ren adds:** static allow-lists limit which descriptions reach the model (assuming filtering precedes exposure; unconfirmed).
  - **Confused deputy:** a proxy server with a static OAuth client id can be tricked into forwarding codes if it skips per-client consent.
  - **DNS rebinding** on local HTTP/SSE servers: validate Origin and Host, bind to 127.0.0.1, authenticate.
  - **Token passthrough:** a server must accept only tokens issued for it (audience check).
  - Server side: validate inputs, rate-limit, hide stack traces, log. Keep keys out of URLs and command lines (CrewAI's docs put them in query strings; MS L11's GitHub sample passes a token on the command line); use headers or per-request auth.
  - Pin SDK majors: MS L11's Chainlit demo needs `mcp<2` while other samples use 2.x.

## Other protocols
- **A2A:** an **Agent Card** (name, description, skills, endpoint, version, capabilities such as streaming and push), JSON-RPC, task states (submitted, working, completed, failed), SSE progress, push for long tasks; results come back as **Artifacts**. Each side runs its own model and tools. (MS L11) CrewAI's A2A client by default doesn't trust a remote "completed" status. Remote output is untrusted text. (CR docs: A2A) MCP connects models to tools; A2A connects agents. (HF U4)
- **NLWeb:** natural-language access to a site's Schema.org catalogue; every instance is also an MCP server with an `ask` method, so answers cite real entries. (MS L11)

## Capabilities that change cost (IM1, Feb 2025)
Prompt caching (cited up to 90% cost and 50% latency savings on repeated prefixes), batch APIs (about 50% off), token counting, citations, computer use, contextual retrieval (about +35%). **Ren adds:** early-2025 vendor figures; verify current pricing.
