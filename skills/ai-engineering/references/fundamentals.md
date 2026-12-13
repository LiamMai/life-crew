# Fundamentals: LLMs and the agent loop

Sources: HF U0, U1 (all pages and quizzes), HF B1, B3 (agents-course @ cab39fb), MS L1, L2, L3 incl. notebooks (ai-agents-for-beginners @ 645f056), CR docs (llms, custom LLM, v1.15.52) — all read 2026-12-13.

## What an LLM actually does
- Three Transformer families: **encoders** (BERT-style; produce embeddings for classification and semantic search, so they power RAG retrieval), **decoders** (Llama-style; generate text, used by agents), **seq2seq** (T5, BART; translation, summarisation). (HF U1 what-are-llms)
- A decoder is trained to **predict the next token**. Tokens are sub-word pieces (Llama 2's vocabulary is about 32k). One step: tokenise, build a representation of meaning and position, score every token in the vocabulary, then a decoding strategy picks one; repeat until an end-of-sequence token. (HF U1 what-are-llms)
- Decoding: greedy (best next token) vs beam search (keeps several candidate sequences, prefers the best total even if one token scores lower); sampling with temperature trades determinism for variety. **Ren adds:** temperature 0 lowers variance but does not make a hosted model fully deterministic; run important evals more than once, and don't hard-code temperature for every model, since some reasoning models reject sampling parameters (CR docs: llms).
- **End tokens differ per family** (e.g. `<|eot_id|>` Llama 3, `<|im_end|>` SmolLM2, `<end_of_turn>` Gemma); the model's `tokenizer_config.json` lists them. A wrong one in your own serving code gives runaway or cut-off generation. (HF U1 what-are-llms)
- Attention decides which earlier tokens matter; the **context window** is the hard limit on what the model can see.
- Training stages: pretraining (base model continues text) → instruction tuning (instruct model follows chat) → alignment (preferences). Fine-tune from the instruct model, not the base, or you must teach chat, instructions and function calling at once. (HF B1 fine-tuning)

## Chat is an illusion over one string
- The model sees one flat token sequence. A **chat template** (Jinja2 in `transformers`) renders role messages into model-specific special tokens; the same conversation looks completely different for ChatML models (SmolLM2) and header-token models (Llama 3.2). (HF U1 messages-and-special-tokens)
- The model keeps **no memory between calls**: the whole history is re-sent each turn. Every "memory" feature is the app choosing what to put back into that string (`context-and-memory.md`).
- **Template gotchas** (HF U1 messages-and-special-tokens):
  - When you render the prompt yourself, `apply_chat_template(..., add_generation_prompt=True)` appends the open assistant header so the model answers *as the assistant*. Forget it and the model may continue the user's turn: a silent bug. Hosted chat-completion endpoints apply the template server-side, which is why the course prefers them for portability.
  - Some templates **inject dates**: Llama 3.2's system block carries a "cutting knowledge date" and a "today date". The "today" a model believes can come from the template, not from the world; pass the real date explicitly when it matters.
  - A base model can be coaxed with any consistent format; an instruct model needs the exact template it was tuned on. The wrong template silently degrades output.
- Function-calling models have their own tokens in the template, e.g. `[AVAILABLE_TOOLS]`, `[TOOL_CALLS]`, `[TOOL_RESULTS]`; generation resumes after the results marker. (HF B1)
- In an agent the system message is the firmware: tool list, action format, loop rules. One sentence changed there can flip behaviour, so version and eval it like code. (HF U1 messages)

## Local models: the context you think you sent
- Local runtimes may default to a small window. Ollama is the course's example: the onboarding sets `num_ctx=8192` explicitly because otherwise the system prompt with tool descriptions is **silently truncated**, and the agent fails for no visible reason. (HF U0 onboarding) Check the effective window of any local or unknown model before debugging behaviour; frameworks also guess windows for unknown models (`context-and-memory.md`, CrewAI defaults).
- Small models often chat fine but emit malformed tool calls; pick one known for clean calls (the MS course chose Qwen) and parse defensively (`tools-and-mcp.md`). (MS L17)
- **Check the finish reason.** An answer cut by a max-token limit looks like a normal reply until you read the end (an HF U3 sample answer stops mid-sentence). (HF U3 agent)

## What makes something an agent
- An agent = a model (reasoning, planning) + tools (actions on an environment) + a loop, aimed at a user goal. Classic framing: **environment, sensors, actuators** (MS L1). For this crew: environment = repo and files, sensors = read/search, actuators = write/commit. The action space is exactly what you wire up, which is why tool design dominates quality. (HF U1 what-are-agents)
- **Action vs tool:** an action is a step the agent takes and may use several tools; a tool is one callable function. (HF U1 quiz)
- **Agency is a spectrum** (HF U1), readable from the code: processor `process(llm_output)` → router `if llm_decision()` → tool caller `run_function(llm_tool, llm_args)` → multi-step `while llm_should_continue()` → multi-agent `if llm_trigger(): run_agent()`. Whoever controls the loop condition sets the level. Pick the lowest level that solves the task.
- Behaviour types (MS L1): simple reflex, model-based reflex, goal-based, utility-based, learning, hierarchical, multi-agent. These are orthogonal to *who hosts the orchestration* (your process, a managed platform; see `frameworks/microsoft-agent-framework.md`).
- "Improves from feedback" (MS L1) has no mechanism in the course; nothing changes the model. Teach it as memory plus evals, not as learning. (MS L1, Ren's reading)

## The Thought → Action → Observation loop
- The loop is literally a `while` loop: think, act (emit a call in a fixed format), observe (the real result is appended), repeat until a final answer. Rules and format live in the system prompt. (HF U1 agent-steps, thoughts, actions, observations)
- Observations are the agent's working memory and its **main recovery signal**: an error observation lets the next step correct course, so tools should return actionable error text. (HF U1 observations)
- **Stop-and-parse:** the model emits the action, then **stops** on a stop sequence such as `Observation:`; the framework parses, runs the tool and appends the real result. The HF dummy agent shows both failure modes (HF U1 dummy-agent-library):
  - Without the stop sequence the model **writes the observation itself** (an invented weather report).
  - **Argument-shape drift:** on the resumed call the model wrapped the argument as `{"location": {"type": "string", "value": "London"}}`, echoing the schema instead of a value. Validate argument types and return a corrective error; don't trust the shape.
  - The prompt-based approach appends the observation inside the *assistant* turn; native function calling uses a separate tool role. The notebook also disables a provider-specific hidden "thinking" switch so the visible ReAct text is the only reasoning.
- Action formats: **JSON** (simple, safe, less expressive), **code** (loops, variables, composing tools; needs a sandbox), **function calling** (the model is fine-tuned to emit structured calls). For function-calling models the explicit thought step is optional. (HF U1 actions, HF B1)
- **CoT vs ReAct:** both are prompting techniques; reasoning-trained models emit thinking tokens learned in training, a different mechanism. (HF U1 thoughts)

## When to use an agent, and when not
- Use one for open-ended tasks whose steps can't be scripted, multi-step tool work, or systems that should improve from feedback. (MS L1)
- Don't when a fixed pipeline or a single call does the job; every extra loop costs latency, money and predictability. (MS L5, MS L8 quiz; HF U2 langgraph)
- **Latency rule:** match the decision cadence to model latency. An LLM agent can't make ~30 decisions a second, so real-time games are out while turn-based ones fit; the same holds for any loop that must answer faster than a reasoning step. (HF B3 from-llm-to-agents)
- **Ren adds:** the first question is always "can plain code do this?", then "can one LLM call do this?", only then "does it need a loop?"
- For the model-proposes, code-validates, safe-fallback pattern from HF B3, see `tools-and-mcp.md`.

## Human-centred design (MS L3)
- Agents should extend people, not replace them: **transparency** (say it's AI, show what it did and why), **control** (preferences, forgetting, off switch), **consistency** (familiar patterns, low cognitive load).
- The L3 notebook adds three engineering habits: clear instructions (persona, numbered duties, constraints), structured output, single-responsibility agents with boundaries stated both ways ("another agent handles flights"). (MS L3 nb)
- Pitfall: a background agent with no visible action log loses trust. For this crew, the git commits with agent prefixes and the review files are that log.

## Check questions (from the HF U1 quizzes and Ren)
1. Which of these is an agent: a FAQ bot, a fixed-rule calculator, a scripted NPC, a model that plans and calls tools toward a goal? Why are the first three not?
2. What is planning for? (Choosing the sequence of actions and tools, not storing history.)
3. Action vs tool: give one action that uses two tools.
4. You render a prompt by hand and the model keeps writing the user's question. What did you forget?
5. The model insists today is a date in 2023. Where could that date come from besides training data?
6. An agent on a local model ignores its tools entirely. What do you check first? (Effective context window, e.g. `num_ctx`.)
7. Why must generation stop at `Observation:`, and what happens if it doesn't?
8. Read a loop and name its agency level: who controls the `while` condition?
9. Why does a code agent often need fewer steps than a JSON agent, and what does it cost?
10. A game needs 30 decisions per second. Agent or not? What would you build instead?
