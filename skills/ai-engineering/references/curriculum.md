# AI Engineering track: curriculum

Ren's default plan for an AI engineering track, built on the two courses: MS = microsoft/ai-agents-for-beginners (@ 645f056, 18 lessons), HF = Hugging Face Agents Course (@ cab39fb), plus the AutoGen (@ 8390985) and CrewAI (v1.15.52) docs for stage 4. All read in full 2026-12-13. The week ranges assume about three 45-minute sessions a week; the real budget is in the learner's track. HF plans about 3–4 hours a week per unit, so at that budget each HF unit takes about 1.5–2 weeks.

**Goals** come from the learner's track (`<crew-data>/tracks/ai.md`) and `<crew-data>/memory/ren/goals.md`: for example, using AI better in their current work, moving toward an AI engineer role, or running their own agent crew well. Ren orders and weights the stages to fit them. The capstone runs through every stage: **improving this crew**.

**Session shape** (`../SKILL.md` → Teach): one concept (the mechanism) → the learner writes a **prediction** → a small build or experiment → "why did that happen?" → one check question → a progress line in `<crew-data>/tracks/ai.md`. Every step ends with something built or run.

**Bug hunts:** where a step's build matches a known defect in the course or docs sample, the step lists it under the stage table. The learner gets the original sample first, finds the defect before reading `course-code-bugs.md`, writes a test that fails on it, then fixes it. Each hunt trains the same habit: question AI outputs and official samples alike.

**Language:** Python for the course labs (both courses use it); the learner's own stack where a step connects to their work. Provider: whatever key the learner has. A hosted free tier or a local model (MS L17) is fine for most steps.

## Stage 1: Foundations (weeks 1–3)
| # | Concept | Read | Build | Crew tie-in |
|---|---|---|---|---|
| 1.1 | What an LLM does: tokens, sampling, chat templates, no memory between calls | HF U1 what-are-llms, messages | Send the same prompt at temperature 0 and 1, 5 times each; predict the spread first | why agents re-read memory files each task |
| 1.2 | Agents and the agency spectrum | HF U1 what-are-agents; MS L1 | Classify 5 of the learner's own work tasks on the spectrum | where Kai, Mira, Ren, Jarvis sit |
| 1.3 | Thought → Action → Observation, stop-and-parse | HF U1 thoughts/actions/observations, dummy agent | A ReAct loop in plain Python with one tool and a stop sequence; break it by removing the stop | — |
| 1.4 | Tools and function calling | HF U1 tools; MS L4; HF B1 (concepts only) | A CLI agent with 3 tools, argument validation, a read-only SQL tool | tool permissions vs `paths.md` write table |
| 1.5 | First framework agent | HF U1 tutorial | The smolagents template Space with one custom tool | **Checkpoint:** HF Unit 1 certificate (fundamentals) |

Bug hunts:
- 1.4: MS L4 nb (city match by substring; `hash()` confirmation numbers), `course-code-bugs.md` §8, §9. MS L17 nb tool loop that crashes on malformed JSON, §7.

## Stage 2: Building blocks (weeks 4–7)
| # | Concept | Read | Build | Crew tie-in |
|---|---|---|---|---|
| 2.1 | Context engineering: write / select / compress / isolate, 4 failure modes | MS L12 | A context-budget logger over a 10-turn chat | audit one agent's start routine for context bloat |
| 2.2 | Memory types | MS L13 | Preference memory with a "forget" step; with vs without retrieval | the lessons → rules loop as episodic memory |
| 2.3 | RAG and agentic RAG | MS L5; HF U3 | Agentic RAG over 20 docs with a 4-iteration cap vs one-shot RAG on 10 questions, including "not in the data" questions | — |
| 2.4 | Planning and structured output | MS L7 | A Pydantic plan schema with an agent-name enum; re-plan after a simulated failure | — |
| 2.5 | Reflection and metacognition | MS L9; MS L3 | A maker–checker with an external check and a switch cap | — |
| 2.6 | MCP and protocols | MS L11 | A small MCP server (one tool, one resource) connected to a client | which crew file reads could be an MCP resource? |

Bug hunts:
- 2.1: MS L12 nb, titled history reduction with a scratchpad, does neither (§10). Build the missing half and test that a fact survives truncation.
- 2.2: MS L13 nb takes `user_id` from the model (§1) and falls back to the first three hotels (§7). MS L14 context provider shared by all users (§2).
- 2.3: MS L5 nb retriever that returns every document for any sentence, and a "checker" that repeats the same lookup (§8).
- 2.4: MS L7 nb, where dependencies are prompt-only, `assigned_agent` is a free string and booking tools have no approval (§4, §10). L7 README interpolates the class instead of the plan (§11).
- 2.5: MS L9 nb judge grading the wrong question/answer pair (§11) and a fallback that looks like success (§7). MS L3 nb instruction with no tool to carry it out (§10).
- 2.6: MS L11 MCP and A2A notebooks that use neither protocol (§10). The github-mcp token on the command line (§12).

## Stage 3: Evaluation and trust (weeks 8–10)
| # | Concept | Read | Build | Crew tie-in |
|---|---|---|---|---|
| 3.1 | Observability: traces, spans, metrics | MS L10; HF B2 | Instrument an agent with OpenTelemetry → Langfuse; find the costliest span | — |
| 3.2 | Offline and online evals, LLM-as-judge | MS L10; HF B2 | 20 golden cases, pass/fail, run 3× each; validate a judge on 5 hand-labelled cases | **write `<crew-data>/evals/kai/cases.md` with Ren** |
| 3.3 | Loops that fool themselves: Goodhart, counter-metrics, anchors | IM2; `loop-to-graph.md` | Pair one crew metric with a counter-metric; name its anchor | audit the lessons → rules loop |
| 3.4 | Trustworthy agents: threats and controls | MS L6, L15, L18 | A tool agent with read/write/destructive tags, approval in code, an audit log; try 10 injections | check every agent's write permissions |

Bug hunts:
- 3.1: HF B2 nb, with a global `trace_id`, an unscored dataset and an email in trace metadata (§2). MS L10 nbs that promise observability and contain none (§10).
- 3.2: MS L16 nb release gate (threshold 0.5 vs documented 0.8, unused parameter, no refund cases) (§4). Reuse the MS L9 wrong-pair judge as a judge test.
- 3.4: MS L6 nb gate that classifies the model's description instead of the call (§4). A CrewAI hook that raises `ValueError` and fails open (§4). MS L18 `ReceiptedTool` gaps (§13).

## Stage 4: Frameworks and multi-agent (weeks 11–15)
| # | Concept | Read | Build | Crew tie-in |
|---|---|---|---|---|
| 4.1 | Framework landscape; code vs JSON actions | MS L2; HF U2 intro; `frameworks/` | The same task in smolagents CodeAgent vs ToolCallingAgent | — |
| 4.2 | Graphs as control flow | HF U2 langgraph; `loop-to-graph.md` §2 | The mail-sorting graph with structured output, an approval node and a retry cap | draw one agent's routine as a graph |
| 4.3 | RAG-first framework | HF U2 llama-index | Index + query-engine tool + AgentWorkflow; faithfulness eval | — |
| 4.4 | Multi-agent patterns | MS L8; AutoGen teams; CrewAI crews/flows | A writer + critic team (AutoGen) with stop conditions, then the same in CrewAI; compare turns, tokens, loops | — |
| 4.5 | Production frameworks | MS L14 (MAF) | A MAF workflow with a conditional edge and an approval node | — |
| 4.6 | **Framework gate in practice** | `skills/agent-engineering/SKILL.md` → Framework gate | Prototype one crew hand-off in CrewAI or MAF on a branch; evals before/after; write the gate proposal | **a real crew decision** |
| 4.7 | *Optional:* propose → validate → fall back | HF B3 (Pokémon agent) | A tool-calling agent for a turn-based game (poke-env `TemplateAgent`, or tic-tac-toe if the Showdown setup is too heavy): state serialiser, legality check, random legal fallback; 30 games vs a random player; report win rate, illegal-move rate, fallback rate | where a crew agent proposes and code should validate |

Bug hunts:
- 4.1: HF U2 smolagents `final_answer_checks` that tests `"FAIL" in output` (§4), and the vision callback's wrong variable (§11).
- 4.2: HF U2 langgraph mail-sorting graph: substring parsing, the `draft_response`/`email_draft` key mismatch, a no-op node (§5, §11).
- 4.3: HF U2 llama-index coin-flip loop guarded only by a timeout (§6).
- 4.4: AG Core reflection with no round cap, group-chat speaker chosen by substring, a handoff that keeps talking (§5, §6). CR README flow whose router never sees `confidence` set (§10).
- 4.5: MS L8 nb conditional workflow ("rewrite until" with no back-edge, `response_format` commented out) (§5, §10). MS L16 approval that trusts the model's amount (§1).

## Stage 5: Production and the capstone (weeks 16–20)
| # | Concept | Read | Build | Crew tie-in |
|---|---|---|---|---|
| 5.1 | Cost, latency, routing, caching, fine-tuning last | IM1; MS L16; `production.md` | A router + cache + 8-case eval gate with a cost report | — |
| 5.2 | Local models | MS L17 | A local doc reviewer with a sandboxed file tool | — |
| 5.3 | Deployment and smoke tests | MS L16 | Deploy one agent with a post-deploy smoke test | — |
| 5.4 | Benchmark project | HF U4 | Run an agent on the GAIA level-1 subset; tag failures; fix the top category; aim for ≥ 30% (**HF completion certificate**) | — |
| 5.5 | **Capstone** | everything | Design, gate and ship one new crew improvement end to end: review → proposal → evals → applied → measured | a portfolio piece |

Bug hunts:
- 5.1: MS L16 nb cache keyed on the question alone, which also caches refund replies (§3), plus the keyword router. Write the two-customer test first.
- 5.2: MS L17 nb: in-memory Chroma described as on disk, tool loop with no error handling, `LOCAL_MCP_COMMAND.split()` (§7, §8, §12).
- 5.4: no code bug, but an eval lesson: the leaderboard uses public validation questions and accepts unverified scores, so keep your own held-out set (`evals-and-safety.md`).

## Progress and adaptation
- Each session adds one line to `<crew-data>/tracks/ai.md` (date, step id, built, check-question result).
- A step that fails its check repeats with a different build, not the same one (persona: change the hypothesis).
- Ren re-orders steps when a need from the learner's work or goals comes up. The order is a default, not a contract.
- Not covered by the two courses and left for later: model training internals, classic ML, deep fine-tuning. Add them only if the learner's goals require them.
