<div align="center">

<a href="https://t-ai-labs.github.io/awesome-agents/"><img src="site/favicon.svg" width="72" height="72" alt=""></a>

# Awesome Agents

**Every AI agent, skill and plugin, ranked.**<br>
2,573 roles, subagents, runtimes, adapters, frameworks, tools and top projects, plus 6,716 skills, 1,139 plugins, 126 mods, 566 MCP servers, 950 Orca plugins and 4,156 bots, filterable by where they run and sorted by stars, growth and activity.

[![Agents](https://img.shields.io/badge/agents-2573-0f766e)](https://t-ai-labs.github.io/awesome-agents/)
[![Skills](https://img.shields.io/badge/skills-6716-a16207)](https://t-ai-labs.github.io/awesome-agents/?kind=skill)
[![Plugins](https://img.shields.io/badge/plugins-1139-4d7c0f)](https://t-ai-labs.github.io/awesome-agents/?kind=plugin)
[![Mods](https://img.shields.io/badge/mods-126-b91c1c)](https://t-ai-labs.github.io/awesome-agents/?kind=mod)
[![MCP servers](https://img.shields.io/badge/MCP_servers-566-0e7490)](https://t-ai-labs.github.io/awesome-agents/?kind=mcp)
[![Orca plugins](https://img.shields.io/badge/Orca_plugins-950-a21caf)](https://t-ai-labs.github.io/awesome-agents/?kind=orca)
[![Bots](https://img.shields.io/badge/bots-4156-c2410c)](https://t-ai-labs.github.io/awesome-agents/?kind=bot)
[![Updated nightly](https://img.shields.io/badge/updated-nightly-0f766e)](#how-it-works)
[![License: MIT](https://img.shields.io/badge/license-MIT-555)](LICENSE)

### [Browse all 2,573 agents →](https://t-ai-labs.github.io/awesome-agents/) &nbsp; [Browse skills, plugins, mods and MCP servers →](https://t-ai-labs.github.io/awesome-agents/?kind=skill)

[Runs in Claude Code](https://t-ai-labs.github.io/awesome-agents/?runs=claude-code) &nbsp;·&nbsp; [Runs in Paperclip](https://t-ai-labs.github.io/awesome-agents/?runs=paperclip) &nbsp;·&nbsp; [Runtimes](#runtimes) &nbsp;·&nbsp; [Adapters](#paperclip-adapters) &nbsp;·&nbsp; [Frameworks](#frameworks) &nbsp;·&nbsp; [Tools](#tools) &nbsp;·&nbsp; [Top projects](#top-projects) &nbsp;·&nbsp; [Skills](#skills) &nbsp;·&nbsp; [Plugins](#plugins) &nbsp;·&nbsp; [Mods](#mods) &nbsp;·&nbsp; [MCP servers](#mcp-servers)

</div>

## What is in here

| Category | Count | What it is | How you use it |
| :--- | ---: | :--- | :--- |
| [Roles](https://t-ai-labs.github.io/awesome-agents/?kind=role) | 1454 | Agents with a job, from import-tested Paperclip companies | `npx companies.sh add <company> --target existing --agents <role>` |
| [Subagents](https://t-ai-labs.github.io/awesome-agents/?kind=subagent) | 794 | Specialist agent files for Claude Code | Save the file to `.claude/agents/` |
| [Runtimes](https://t-ai-labs.github.io/awesome-agents/?kind=runtime) | 40 | Coding CLIs and assistants you run | Install it; many run Paperclip employees through an adapter |
| [Adapters](https://t-ai-labs.github.io/awesome-agents/?kind=adapter) | 77 | Community plugins that bring more runtimes to Paperclip | Paperclip → Settings → Adapters → Install from npm |
| [Frameworks](https://t-ai-labs.github.io/awesome-agents/?kind=framework) | 33 | Libraries for building your own agents | `pip install` or `npm install` |
| [Tools](https://t-ai-labs.github.io/awesome-agents/?kind=tool) | 31 | Software that runs, hosts, routes or watches agents | Install it next to the agents you already use |
| [Projects](https://t-ai-labs.github.io/awesome-agents/?kind=project) | 144 | The top 100 GitHub repositories for AI Agents, Claude, Claude Code and Paperclip | Read the project |
| [Skills](https://t-ai-labs.github.io/awesome-agents/?kind=skill) | 6716 | Agent Skills folders that teach an agent one job, for Claude Code, Codex, Cursor and more | `npx skills add <repo> --skill <name>` |
| [Plugins](https://t-ai-labs.github.io/awesome-agents/?kind=plugin) | 1139 | Claude Code plugins that bundle agents, skills, commands and hooks | `/plugin marketplace add <repo>`, then `/plugin install <plugin>@<marketplace>` |
| [Mods](https://t-ai-labs.github.io/awesome-agents/?kind=mod) | 126 | Claude Code plugins with a hooks module that change Claude Code itself: panes, status lines, themes, commands | `/plugin marketplace add <repo>`, then `/plugin install <mod>@<marketplace>` |
| [MCP servers](https://t-ai-labs.github.io/awesome-agents/?kind=mcp) | 566 | Servers that give agents tools and data over the Model Context Protocol | `claude mcp add <name> -- npx -y <package>`, or the same server in any other MCP client |
| [Orca plugins](https://t-ai-labs.github.io/awesome-agents/?kind=orca) | 950 | Themes, panels, commands and languages for the Orca agent IDE, from its official and community catalogs | Orca → Plugins, or the plugin's page on orca.dev |
| [Bots](https://t-ai-labs.github.io/awesome-agents/?kind=bot) | 4156 | Ready-made bots as SOUL.md folders from OpenClaw, Hermes and Orca collections, plus the templates built into Orca | Orca → New bot → Import from another app, or pick a template |

Every entry on the site has its command ready to copy.

## Runtimes

| # | Runtime | Stars | Growth | Downloads / 30d | Paperclip | Description | Last commit |
| ---: | :--- | ---: | ---: | ---: | ---: | :--- | :--- |
| 1 | [OpenClaw](https://github.com/openclaw/openclaw) | 396K | +1.7K in 30d | 13.1M | built-in adapter | Personal AI assistant you run yourself, reachable from the chat apps you already use. | 2026-12-12 |
| 2 | [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) | 293.7K | – | 2.9M | – | DeepSeek's agent harness, in the terminal and the browser, where everything is a plugin. | 2026-12-11 |
| 3 | [Hermes Agent](https://github.com/NousResearch/hermes-agent) | 270.8K | +8K in 30d | 278.4K | built-in adapter | Nous Research's self-improving personal agent with memory, skills and many messaging gateways. | 2026-12-12 |
| 4 | [OpenCode](https://github.com/anomalyco/opencode) | 232.6K | +6.3K in 30d | 15.4M | built-in adapter | Open-source coding agent for the terminal that works with any model provider. | 2026-12-12 |
| 5 | [AutoGPT](https://github.com/Significant-Gravitas/AutoGPT) | 188.5K | +471 in 30d | – | – | Platform to build, deploy and run continuous AI agents that automate workflows. | 2026-12-12 |
| 6 | [Claude Code](https://github.com/anthropics/claude-code) | 159K | +3.7K in 30d | 66.2M | built-in adapter | Anthropic's agentic coding tool for the terminal, IDE and desktop. Reads your codebase, edits files, runs… | 2026-12-12 |
| 7 | [Codex CLI](https://github.com/openai/codex) | 138K | +3.1K in 30d | 121.6M | built-in adapter | OpenAI's lightweight coding agent that runs in your terminal. | 2026-12-12 |
| 8 | [Pi](https://github.com/earendil-works/pi) | 126.9K | +5.3K in 30d | 34.9M | built-in adapter | Minimal, extensible coding agent and toolkit for the terminal. | 2026-12-12 |
| 9 | [Gemini CLI](https://github.com/google-gemini/gemini-cli) | 109.9K | +1.1K in 30d | 2.4M | built-in adapter | Google's open-source agent that brings Gemini into your terminal. | 2026-12-12 |
| 10 | [OpenHands](https://github.com/OpenHands/OpenHands) | 95.4K | +2.1K in 30d | 292.9K | – | Open platform for software development agents that code, run commands and browse. | 2026-12-12 |
| 11 | [Cline](https://github.com/cline/cline) | 72.2K | +652 in 30d | 323.8K | – | Autonomous coding agent for VS Code and the terminal that asks before each step. | 2026-12-11 |
| 12 | [Open Interpreter](https://github.com/openinterpreter/openinterpreter) | 69.1K | +189 in 30d | – | – | Natural-language interface that lets models run code on your computer. | 2026-12-12 |
| 13 | [Warp](https://github.com/warpdotdev/warp) | 66.3K | +319 in 30d | – | – | Agentic development environment built around a modern terminal. | 2026-12-12 |
| 14 | [OpenManus](https://github.com/FoundationAgents/OpenManus) | 59.1K | +151 in 30d | – | – | Open-source general agent that plans and uses tools to finish tasks. | 2026-11-02 |
| 15 | [goose](https://github.com/aaif-goose/goose) | 57.6K | +1.1K in 30d | – | – | Open-source, extensible agent that goes beyond code suggestions: install, run, edit and test. | 2026-12-11 |
| 16 | [Aider](https://github.com/Aider-AI/aider) | 50.4K | +367 in 30d | 285.7K | – | AI pair programming in your terminal, with git built in. | 2026-05-22 |
| 17 | [Oh My Pi](https://github.com/can1357/oh-my-pi) | 41K | +2.3K in 30d | – | community adapter | Batteries-included fork of the Pi coding agent with more tools and a richer UI. | 2026-12-12 |
| 18 | [Continue](https://github.com/continuedev/continue) | 36.7K | +198 in 30d | 25.7K | – | Open-source agents in the IDE, the terminal and CI. | 2026-12-09 |
| 19 | [Cursor](https://github.com/cursor/cursor) | 33.4K | +72 in 30d | – | built-in adapter | AI code editor with a background agent and a CLI. Closed source; the repository tracks issues. | 2026-05-12 |
| 20 | [Qwen Code](https://github.com/QwenLM/qwen-code) | 31.3K | +1.8K in 30d | 938K | – | Coding agent for the terminal, tuned for the Qwen coder models. | 2026-12-12 |
| 21 | [NanoClaw](https://github.com/nanocoai/nanoclaw) | 31.3K | +150 in 30d | – | community adapter | Small personal assistant that runs agents in isolated containers. | 2026-12-11 |
| 22 | [Crush](https://github.com/charmbracelet/crush) | 29.6K | +514 in 30d | 35K | – | Glamorous AI coding agent for your terminal from Charm. | 2026-12-12 |
| 23 | [Kilo Code](https://github.com/Kilo-Org/kilocode) | 28.3K | +334 in 30d | 203.3K | – | Open-source coding agent for VS Code, JetBrains and the terminal. | 2026-12-12 |
| 24 | [Grok Build](https://github.com/xai-org/grok-build) | 28.3K | +508 in 30d | – | built-in adapter | xAI's coding agent harness and terminal UI. | 2026-09-29 |
| 25 | [Prime Agent](https://github.com/PrimeIntellect-ai/prime-agent) | 23.1K | – | – | – | Self-improving agent from Prime Intellect for coding work and long-running autonomous tasks. | 2026-12-12 |
| 26 | [SWE-agent](https://github.com/SWE-agent/SWE-agent) | 21K | +190 in 30d | – | – | Takes a GitHub issue and tries to fix it automatically. Built by Princeton and Stanford researchers. | 2026-12-08 |
| 27 | [MiMo Code](https://github.com/XiaomiMiMo/MiMo-Code) | 13.8K | – | – | – | Xiaomi's coding agent for the terminal. | 2026-12-10 |
| 28 | [Trae Agent](https://github.com/bytedance/trae-agent) | 12.2K | +48 in 30d | – | – | ByteDance's research-friendly agent for general software engineering tasks. | 2026-02-05 |
| 29 | [GitHub Copilot CLI](https://github.com/github/copilot-cli) | 11.6K | +157 in 30d | 8.5M | – | GitHub Copilot's coding agent, in your terminal. | 2026-12-12 |
| 30 | [FreeHand](https://github.com/microsoft/FreeHand) | 10.7K | – | 22K | – | Minimal agent from Microsoft: one bash tool, a short prompt and a context the model manages itself. | 2026-12-12 |
| 31 | [ZCode](https://github.com/zai-org/ZCode) | 9.2K | – | – | – | Z.ai's extensible coding agent. | 2026-12-07 |
| 32 | [Kimi Code](https://github.com/MoonshotAI/kimi-code) | 8.4K | +213 in 30d | 1.1M | built-in adapter | Moonshot AI's coding agent for the terminal, built on the Kimi models. | 2026-12-12 |
| 33 | [Nod](https://github.com/n8n-io/nod) | 7.4K | – | – | – | Personal agent from n8n with its own computer. It works on real websites, with the model you choose, and asks… | 2026-12-12 |
| 34 | [Mistral Vibe](https://github.com/mistralai/mistral-vibe) | 5.6K | +247 in 30d | 987.4K | community adapter | Mistral's command-line coding assistant. | 2026-12-11 |
| 35 | [Kiro Crew](https://github.com/kirodotdev/KiroCrew) | 5.3K | – | – | – | Persistent workspace for development work that improves itself and continues beyond one session. | 2026-12-12 |
| 36 | [Kiro](https://github.com/kirodotdev/Kiro) | 4.5K | +77 in 30d | – | community adapter | Agentic IDE and CLI built around specs. Closed source; the repository tracks issues. | 2026-12-08 |
| 37 | [Letta Code](https://github.com/letta-ai/letta-code) | 4K | +183 in 30d | 266.5K | community adapter | Memory-first coding agent that keeps learning across sessions. | 2026-12-12 |
| 38 | [Taku OS](https://github.com/Taku-OS/taku-os) | 1K | +880 in 12d | – | – | Android system ROM with a built-in agent that works across apps, system settings, the camera and sensors; also… | 2026-12-12 |
| 39 | [agent-qa](https://github.com/vostride/agent-qa) | 839 | +-15 in 30d | 6.8K | – | Local QA agent that tests web, Android and iOS apps from plain-language instructions and keeps steps and… | 2026-12-11 |
| 40 | [Pandora Station](https://github.com/willmakes1/Pandora-Station) | 3 | – | – | – | Desktop workbench for local AI agents on Windows and macOS, with knowledge-graph memory, sandboxed tools and a… | 2026-12-11 |

## Paperclip adapters

The 20 most downloaded community adapters on npm. [See all 77 →](https://t-ai-labs.github.io/awesome-agents/?kind=adapter&sort=-downloads)

| # | Adapter | Package | Downloads / 30d | Description | Released |
| ---: | :--- | ---: | ---: | :--- | :--- |
| 1 | Hermes | [`hermes-paperclip-adapter`](https://www.npmjs.com/package/hermes-paperclip-adapter) | 108.5K | Paperclip adapter for Hermes Agent — run Hermes as a managed employee in a Paperclip… | 2026-03-31 |
| 2 | Hermes | [`@microvac/hermes-paperclip-adapter`](https://www.npmjs.com/package/@microvac/hermes-paperclip-adapter) | 16.3K | Paperclip adapters for Hermes Agent local CLI and Hermes Gateway HTTP/SSE runs | 2026-12-04 |
| 3 | Claude Auth | [`paperclip-claude-auth`](https://www.npmjs.com/package/paperclip-claude-auth) | 4.3K | Sign in to Claude from the Paperclip UI. Drives claude setup-token on a pseudo-terminal… | 2026-09-24 |
| 4 | OpenAI Compatible | [`@bbugs280/openai-compatible-paperclip-adapter`](https://www.npmjs.com/package/@bbugs280/openai-compatible-paperclip-adapter) | 714 | A Paperclip adapter that connects agents to any OpenAI-compatible LLM API — Dashscope… | 2026-04-10 |
| 5 | Qwen OpenRouter | [`paperclip-adapter-qwen-openrouter`](https://www.npmjs.com/package/paperclip-adapter-qwen-openrouter) | 658 | Paperclip adapter that runs Qwen, Gemma, Hermes, and other OpenRouter models as a… | 2026-04-27 |
| 6 | Ivy OpenRouter | [`ivy-paperclip-adapter-openrouter`](https://www.npmjs.com/package/ivy-paperclip-adapter-openrouter) | 652 | Paperclip external adapter for OpenRouter — call any free or paid model on openrouter.ai.… | 2026-05-02 |
| 7 | DeepSeek | [`deepseek-paperclip-adapter`](https://www.npmjs.com/package/deepseek-paperclip-adapter) | 633 | DeepSeek external adapter plugin for Paperclip with DeepSeek Flash, V4 Pro, and free… | 2026-11-03 |
| 8 | DeepSeek Compatible | [`deepseek-compatible-paperclip-adapter`](https://www.npmjs.com/package/deepseek-compatible-paperclip-adapter) | 632 | DeepSeek adapter for Paperclip using the OpenAI-compatible chat completions API | 2026-10-11 |
| 9 | Phantomagent | [`@phantomagent/plugin-paperclip`](https://www.npmjs.com/package/@phantomagent/plugin-paperclip) | 546 | Sync Phantom capabilities, manage runtime facade adapters, and expose Proxy mobile APIs… | 2026-10-19 |
| 10 | Litellm | [`@nihaopaul/paperclip-litellm-adapter`](https://www.npmjs.com/package/@nihaopaul/paperclip-litellm-adapter) | 526 | Lite-Harness SDK adapter for Paperclip: run Claude Code / Codex / Pi through a LiteLLM… | 2026-10-25 |
| 11 | OpenRouter | [`@xaedian/paperclip-adapter-openrouter`](https://www.npmjs.com/package/@xaedian/paperclip-adapter-openrouter) | 519 | OpenRouter adapter for Paperclip - 300+ AI models (free & paid) via a single API key.… | 2026-08-26 |
| 12 | Claude K8S | [`paperclip-adapter-claude-k8s`](https://www.npmjs.com/package/paperclip-adapter-claude-k8s) | 505 | Paperclip adapter plugin that runs Claude Code agents as Kubernetes Jobs | 2026-04-30 |
| 13 | OpenRouter | [`@gorkamolero/paperclip-adapter-openrouter`](https://www.npmjs.com/package/@gorkamolero/paperclip-adapter-openrouter) | 466 | Paperclip external adapter for running agents through OpenRouter chat completions. | 2026-06-27 |
| 14 | Opencode Ollama Cloud | [`@joly0/paperclip-adapter-opencode-ollama-cloud`](https://www.npmjs.com/package/@joly0/paperclip-adapter-opencode-ollama-cloud) | 398 | Paperclip adapter that runs OpenCode on Ollama Cloud models and retries issues right after… | 2026-10-13 |
| 15 | Devin CLI | [`devin-cli-adapter`](https://www.npmjs.com/package/devin-cli-adapter) | 391 | Paperclip agent adapter that runs the Devin CLI as a local process. | 2026-11-16 |
| 16 | OpenRouter | [`openrouter-paperclip-adapter`](https://www.npmjs.com/package/openrouter-paperclip-adapter) | 386 | Paperclip external adapter for OpenRouter — access 300+ LLMs through a single API key | 2026-04-27 |
| 17 | Mistral Vibe | [`paperclip-adapter-mistral-vibe`](https://www.npmjs.com/package/paperclip-adapter-mistral-vibe) | 354 | Mistral Vibe (vibe-acp) external adapter plugin for Paperclip | 2026-11-02 |
| 18 | Ollama | [`paperclip-ollama-adapter`](https://www.npmjs.com/package/paperclip-ollama-adapter) | 350 | Local Ollama adapter for Paperclip. | 2026-04-28 |
| 19 | Custom LLM Local | [`paperclip-adapter-custom-llm-local`](https://www.npmjs.com/package/paperclip-adapter-custom-llm-local) | 340 | Paperclip adapter for OpenAI- and Anthropic-compatible local or proxy LLM HTTP endpoints. | 2026-07-02 |
| 20 | Oauth | [`@cenmax/paperclip-oauth`](https://www.npmjs.com/package/@cenmax/paperclip-oauth) | 328 | Cenmax AI subscription OAuth adapter for Paperclip using OpenCode | 2026-11-25 |

## Frameworks

| # | Framework | Stars | Growth | Downloads / 30d | Language | Description | Last commit |
| ---: | :--- | ---: | ---: | ---: | ---: | :--- | :--- |
| 1 | [Dify](https://github.com/langgenius/dify) | 162.9K | +1.9K in 30d | – | Python | Production-ready platform for agentic workflows, with a visual builder. | 2026-12-12 |
| 2 | [Langflow](https://github.com/langflow-ai/langflow) | 157.2K | +685 in 30d | 36.4K | Python | Visual builder for agents and AI workflows. | 2026-12-12 |
| 3 | [LangChain](https://github.com/langchain-ai/langchain) | 150.7K | +1.3K in 30d | 164.4M | Python | The widely used framework for building LLM apps and agents from composable parts. | 2026-12-12 |
| 4 | [Browser Use](https://github.com/browser-use/browser-use) | 123.3K | +2.5K in 30d | 8.2M | Python | Make websites accessible to agents and automate tasks in the browser. | 2026-12-12 |
| 5 | [MetaGPT](https://github.com/FoundationAgents/MetaGPT) | 71.6K | +369 in 30d | 2.4K | Python | Multi-agent framework that turns one requirement into a software company's output. | 2026-01-21 |
| 6 | [AutoGen](https://github.com/microsoft/autogen) | 62K | +199 in 30d | 451.4K | Python | Microsoft's framework for multi-agent conversations and event-driven agents. | 2026-11-12 |
| 7 | [CrewAI](https://github.com/crewAIInc/crewAI) | 61.8K | +980 in 30d | 2.5M | Python | Orchestrate role-playing agents that work together as a crew. | 2026-12-12 |
| 8 | [LlamaIndex](https://github.com/run-llama/llama_index) | 53.2K | +353 in 30d | 1.7M | Python | Framework for agents over your data: indexing, retrieval and workflows. | 2026-12-11 |
| 9 | [LangGraph](https://github.com/langchain-ai/langgraph) | 46.2K | +1.4K in 30d | 63.8M | Python | Build resilient, stateful agents as graphs, with memory and human-in-the-loop. | 2026-12-12 |
| 10 | [Agno](https://github.com/agno-agi/agno) | 43.5K | +308 in 30d | 2.9M | Python | Fast framework and runtime for multi-agent systems with memory and knowledge. | 2026-12-11 |
| 11 | [DSPy](https://github.com/stanfordnlp/dspy) | 39.5K | +483 in 30d | 7.4M | Python | Program language models instead of prompting them, and optimize the result. | 2026-12-12 |
| 12 | [OpenAI Agents SDK](https://github.com/openai/openai-agents-python) | 31.2K | +532 in 30d | 20.4M | Python | Lightweight, provider-agnostic framework for multi-agent workflows with handoffs and guardrails. | 2026-12-12 |
| 13 | [smolagents](https://github.com/huggingface/smolagents) | 30.8K | +460 in 30d | 720.3K | Python | Barebones library for agents that think in code. | 2026-12-11 |
| 14 | [Mastra](https://github.com/mastra-ai/mastra) | 30.2K | +680 in 30d | 16M | TypeScript | TypeScript framework for agents, workflows, RAG and evals. | 2026-12-12 |
| 15 | [Semantic Kernel](https://github.com/microsoft/semantic-kernel) | 28.9K | +115 in 30d | – | C# | Model-agnostic SDK to build and orchestrate agents in C#, Python and Java. | 2026-12-11 |
| 16 | [AI SDK](https://github.com/vercel/ai) | 28.5K | +641 in 30d | 205.5M | TypeScript | Vercel's TypeScript toolkit for AI apps and agents. | 2026-12-12 |
| 17 | [Haystack](https://github.com/deepset-ai/haystack) | 27.2K | +219 in 30d | 749.1K | Python | Orchestration framework for production agents and RAG pipelines. | 2026-12-11 |
| 18 | [Letta](https://github.com/letta-ai/letta) | 25.7K | +301 in 30d | 8.4K | – | Platform for stateful agents with long-term memory (formerly MemGPT). | 2026-10-18 |
| 19 | [Agent Development Kit](https://github.com/google/adk-python) | 22.6K | +441 in 30d | 12M | Python | Google's code-first toolkit to build, evaluate and deploy agents. | 2026-12-12 |
| 20 | [Pydantic AI](https://github.com/pydantic/pydantic-ai) | 21.7K | +506 in 30d | 6.9M | Python | Type-safe agent framework from the Pydantic team. | 2026-12-12 |
| 21 | [ElizaOS](https://github.com/elizaOS/eliza) | 20K | +126 in 30d | 7.2K | TypeScript | Framework for autonomous agents that live on social and chat platforms. | 2026-12-12 |
| 22 | [CAMEL](https://github.com/camel-ai/camel) | 18.1K | +83 in 30d | 55K | Python | Multi-agent framework for finding the scaling laws of agents. | 2026-12-10 |
| 23 | [Omnigent](https://github.com/omnigent-ai/omnigent) | 11.8K | – | 49.5K | Python | Framework and meta-harness that runs Claude Code, Codex, Cursor and your own agents behind one interface, with… | 2026-12-12 |
| 24 | [VoltAgent](https://github.com/VoltAgent/voltagent) | 11.1K | +167 in 30d | 164.7K | TypeScript | Open-source TypeScript framework for agents, with built-in observability. | 2026-12-07 |
| 25 | [Strands Agents](https://github.com/strands-agents/harness-sdk) | 9.5K | +276 in 30d | 38.9M | TypeScript | Model-driven SDK from AWS to build agents in a few lines. | 2026-12-11 |
| 26 | [Claude Agent SDK](https://github.com/anthropics/claude-agent-sdk-python) | 8.8K | +250 in 30d | 43.3M | Python | Build agents on the same harness that powers Claude Code, from Python. | 2026-12-11 |
| 27 | [PaperOrchestra](https://github.com/google-research/paper-orchestra) | 7.6K | – | – | Python | Multi-agent framework from Google Research that writes AI research papers. | 2026-12-09 |
| 28 | [TrueForge](https://github.com/truefoundry/trueforge) | 6.8K | – | 9.9K | TypeScript | Open-source agent harness: the runtime layer that turns an LLM into a working agent. | 2026-12-12 |
| 29 | [AG2](https://github.com/ag2ai/ag2) | 5.1K | +61 in 30d | 252.6K | Python | Community-driven AgentOS, the continuation of the original AutoGen. | 2026-12-10 |
| 30 | [OpenAI Agents SDK (JS)](https://github.com/openai/openai-agents-js) | 4.1K | +78 in 30d | 10M | TypeScript | The OpenAI Agents SDK for TypeScript, including voice agents. | 2026-12-12 |
| 31 | [Claude Agent SDK (TS)](https://github.com/anthropics/claude-agent-sdk-typescript) | 1.9K | +60 in 30d | 89.6M | Shell | Build agents on the same harness that powers Claude Code, from TypeScript. | 2026-12-11 |
| 32 | [Agent Development Kit (JS)](https://github.com/google/adk-js) | 1.5K | +51 in 30d | 2.1M | TypeScript | Google's Agent Development Kit for TypeScript. | 2026-12-12 |
| 33 | [Microsoft Agent Framework](https://github.com/microsoft/agent-framework) | 300 | +-14.3K in 30d | 155.5K | Python | Successor to AutoGen and Semantic Kernel for building agents and multi-agent workflows in Python and .NET. | 2026-12-12 |

## Tools

Agent workspaces, gateways, sandboxes and observability: software around agents that is not an agent itself.

| # | Tool | Stars | Growth | Downloads / 30d | Runs in | Description | Last commit |
| ---: | :--- | ---: | ---: | ---: | ---: | :--- | :--- |
| 1 | [Orca](https://github.com/stablyai/orca) | 176.7K | +54.1K in 30d | – | Claude Code, Codex, OpenCode, OpenClaw, Hermes | Runs a fleet of coding agents such as Claude Code and Codex on your own subscriptions, from desktop, mobile or… | 2026-12-12 |
| 2 | [CC Switch](https://github.com/farion1231/cc-switch) | 160.7K | +6.9K in 30d | – | Claude Code, Codex, OpenCode, Hermes | Desktop app that manages providers, settings and MCP servers for Claude Code, Codex, OpenCode and other coding… | 2026-12-12 |
| 3 | [CLIProxyAPI](https://github.com/router-for-me/CLIProxyAPI) | 60.5K | +2.2K in 30d | – | Claude Code, Codex | Serves coding CLIs such as Codex and Claude Code as an OpenAI-, Gemini- and Claude-compatible API. | 2026-12-12 |
| 4 | [Multica](https://github.com/multica-ai/multica) | 60.2K | +4.4K in 30d | – | – | Self-hostable workspace where people and agents share tasks and work as one team. | 2026-12-12 |
| 5 | [herdr](https://github.com/herdrdev/herdr) | 55.2K | +4.8K in 30d | – | Claude Code, Codex | Terminal workspace that runs and supervises many coding agents side by side. | 2026-12-05 |
| 6 | [Claude Code Router](https://github.com/musistudio/claude-code-router) | 38.6K | +464 in 30d | 160.1K | Claude Code | Local gateway that routes Claude Code and other agents to the model providers you choose. | 2026-11-21 |
| 7 | [Langfuse](https://github.com/langfuse/langfuse) | 38.5K | +1.2K in 30d | – | – | Open-source platform for tracing, evaluating and monitoring agents and LLM apps, built on OpenTelemetry. | 2026-12-12 |
| 8 | [AionUi](https://github.com/iOfficeAI/AionUi) | 34.8K | +591 in 30d | – | Claude Code, Codex, Gemini CLI, OpenCode, OpenClaw, Hermes | Desktop cowork app that drives OpenClaw, Hermes, Claude Code, Codex and more than 20 other CLI agents. | 2026-11-05 |
| 9 | [Vibe Kanban](https://github.com/BloopAI/vibe-kanban) | 29K | +326 in 30d | 36K | Claude Code, Codex | Kanban board that hands tasks to Claude Code, Codex and other coding agents and lets you review what they did. | 2026-12-05 |
| 10 | [Moli](https://github.com/lexmount/moli) | 25.1K | – | – | – | Light, fast headless browser for AI agents, built in Rust. | 2026-12-12 |
| 11 | [Opik](https://github.com/comet-ml/opik) | 23.6K | +93 in 17d | 2.5M | – | Traces, evaluates and monitors LLM apps and agent workflows. | 2026-12-12 |
| 12 | [opcode](https://github.com/winfunc/opcode) | 22.5K | +59 in 30d | – | Claude Code, Cursor | Desktop GUI for Claude Code to manage sessions, build custom agents and run them in the background. | 2026-11-06 |
| 13 | [E2B](https://github.com/e2b-dev/E2B) | 15.2K | +202 in 17d | 15.2M | Copilot | Cloud sandboxes where agents run code and use real tools in isolation. | 2026-12-09 |
| 14 | [Codex Security](https://github.com/openai/codex-security) | 14.7K | – | 819.9K | Codex | OpenAI's CLI and SDK that find, validate and fix security vulnerabilities with Codex. | 2026-12-12 |
| 15 | [Phoenix](https://github.com/Arize-ai/phoenix) | 12.6K | +206 in 17d | 563.3K | – | Arize's observability and evaluation tool for agents and LLM apps. | 2026-12-12 |
| 16 | [BrowserSkill](https://github.com/Tencent/BrowserSkill) | 11.1K | – | – | – | CLI and browser extension that let any shell-capable agent use your real, logged-in browser. | 2026-12-11 |
| 17 | [Claude Code Action](https://github.com/anthropics/claude-code-action) | 10.3K | +210 in 17d | – | Claude Code | GitHub Action that runs Claude Code on pull requests and issues. | 2026-12-12 |
| 18 | [Computer](https://github.com/cloudflare/computer) | 10K | – | – | – | Gives an agent a computer to work in, from Cloudflare. | 2026-12-10 |
| 19 | [Claude Squad](https://github.com/smtg-ai/claude-squad) | 9K | +97 in 17d | – | Claude Code, Codex, OpenCode | Terminal app that runs several Claude Code, Codex, OpenCode or Amp sessions in parallel, each in its own git… | 2026-11-13 |
| 20 | [TokenEconomizer](https://github.com/microsoft/TokenEconomizer) | 8.9K | – | – | Claude Code, Codex, Copilot | Cost control for coding agents that learns from past runs, from Microsoft. | 2026-12-01 |
| 21 | [Orkas](https://github.com/Orkas-AI/Orkas) | 7.4K | +-263 in 7d | – | Claude Code, Codex | Desktop workspace that coordinates specialist agents and runs installed coding agents such as Claude Code and… | 2026-12-11 |
| 22 | [LoopX](https://github.com/loopx-project/loopx) | 6.8K | – | 3.3K | Claude Code, Codex | Control plane for always-on agents that turns long goals into checked results across Codex, Claude Code and… | 2026-12-12 |
| 23 | [agentgateway](https://github.com/agentgateway/agentgateway) | 6.8K | +370 in 17d | – | – | Proxy that secures and routes traffic between agents, MCP servers and model APIs. | 2026-12-12 |
| 24 | [Open Connector](https://github.com/oomol-lab/open-connector) | 6.4K | – | – | – | Auth gateway that connects agents to more than 1,700 SaaS providers through an SDK, CLI, MCP, HTTP and… | 2026-12-12 |
| 25 | [Sandstorm](https://github.com/deeplethe/sandstorm) | 5.9K | – | – | – | Runs thousands of agent sandboxes on cheap machines. | 2026-12-10 |
| 26 | [HarnessRouter](https://github.com/HarnessRouter/harnessrouter) | 4.7K | – | – | Claude Code, Codex, Hermes | Self-hosted API that runs Codex, Claude Code, Hermes and other agent harnesses behind one interface. | 2026-12-12 |
| 27 | [Agent Barn](https://github.com/aai-labs/agent-barn) | 120 | +4 in 12d | – | OpenClaw, Hermes | Self-hosted control plane that runs OpenClaw and Hermes agents on your Kubernetes cluster, connects them to… | 2026-12-12 |
| 28 | [ProPR](https://github.com/integry/propr) | 53 | – | 1.1K | Claude Code, Codex, OpenCode | Self-hosted service that turns labeled GitHub issues into reviewed pull requests, running Claude Code, Codex,… | 2026-12-12 |
| 29 | [Kite](https://github.com/kitedotnew/kite-agent-plugins) | 0 | – | – | Claude Code, Codex, Cursor | Hosted design canvas where Claude Code, Codex, Cursor and other MCP agents draw editable layers in the same… | 2026-12-12 |
| 30 | [Open Agent API](https://openagentapi.pages.dev) | -1 | – | – | Claude Code, Codex | Self-hosted gateway that serves Codex, Claude Code, ACP agents and its own built-in agent through OpenAI-,… | – |
| 31 | [EverythingACP](null) | -1 | – | – | – | Wraps existing CLIs and HTTP APIs as standalone ACP agents that can hand tasks to each other. macOS for now. | – |

## Top projects

The most-starred projects from GitHub's top 100 searches for AI Agents, Claude, Claude Code and Paperclip that are not listed above. [See all 144 →](https://t-ai-labs.github.io/awesome-agents/?kind=project&sort=-stars)

| # | Project | Stars | Forks | Language | Open issues | Runs in | Description | Last commit |
| ---: | :--- | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| 1 | [agency-agents](https://github.com/msitarzewski/agency-agents) | 174.3K | 28.5K | Shell | 44 | Paperclip | A complete AI agency at your fingertips - From frontend wizards to Reddit community… | 2026-12-03 |
| 2 | [system-prompts-and-models-of-ai-tools](https://github.com/x1xhlol/system-prompts-and-models-of-ai-tools) | 145.1K | 34.6K | – | 91 | Claude Code, Cursor, Copilot | FULL Augment Code, Claude Code, Cluely, CodeBuddy, Comet, Cursor, Devin AI, Junie, Kiro,… | 2026-10-12 |
| 3 | [autoresearch](https://github.com/karpathy/autoresearch) | 102.1K | 14K | Python | 54 | – | AI agents running research on single-GPU nanochat training automatically | 2026-03-26 |
| 4 | [NextChat](https://github.com/ChatGPTNextWeb/NextChat) | 89K | 58.3K | TypeScript | 706 | – | ✨ Zero-config AI chat assistant. No API key needed — sign up and instantly chat with… | 2026-10-20 |
| 5 | [crawl4ai](https://github.com/unclecode/crawl4ai) | 88.9K | 9.3K | Python | 64 | – | Official Crawl4AI Cloud: a hosted web scraping, extraction, and search API for AI agents.… | 2026-11-30 |
| 6 | [OpenMontage](https://github.com/OpenMontageInc/OpenMontage) | 87.1K | 11.9K | Python | 106 | Cursor, Copilot | World's first open-source, agentic video production system. 12 production pipelines, 100+… | 2026-12-11 |
| 7 | [ai-agents-for-beginners](https://github.com/microsoft/ai-agents-for-beginners) | 82.9K | 27.1K | Jupyter Notebook | 0 | – | 18 Lessons to Get Started Building AI Agents | 2026-12-11 |
| 8 | [Prompt-Engineering-Guide](https://github.com/dair-ai/Prompt-Engineering-Guide) | 80.7K | 8.8K | MDX | 193 | – | 🐙 Guides, papers, lessons, notebooks and resources for prompt engineering, context… | 2026-03-11 |
| 9 | [codegraph](https://github.com/colbymchenry/codegraph) | 80.1K | 5.4K | TypeScript | 191 | Claude Code, Codex, Cursor, OpenCode, Copilot, Hermes | Pre-indexed code knowledge graph, auto syncs on code changes, for Claude Code, Codex,… | 2026-12-12 |
| 10 | [free-claude-code](https://github.com/Alishahryar1/free-claude-code) | 78.9K | 12.3K | Python | 374 | Claude Code, Codex, OpenCode, OpenClaw | Use Claude Code, Codex, Antigravity, VSCode, Pi, and OpenCode (and 6 other harnesses) for… | 2026-12-12 |
| 11 | [ai-job-search](https://github.com/ai-job-search-dev/ai-job-search) | 75.7K | 24K | Python | 4 | Claude Code | The job search that runs on your machine. AI job application framework built on Claude… | 2026-12-12 |
| 12 | [claude-code-best-practice](https://github.com/shanraisshan/claude-code-best-practice) | 69.8K | 6.9K | HTML | 8 | Claude Code | from vibe coding to agentic engineering - practice makes claude perfect | 2026-12-12 |
| 13 | [get-shit-done](https://github.com/gsd-build/get-shit-done) | 64K | 5.5K | JavaScript | 0 | Claude Code | A light-weight and powerful meta-prompting, context engineering and spec-driven… | 2026-05-31 |
| 14 | [awesome-claude-code](https://github.com/hesreallyhim/awesome-claude-code) | 59.9K | 5.1K | Python | 1.5K | Claude Code | A hand-picked collection of the finest of resources for the most awesome of agents, Claude… | 2026-12-12 |
| 15 | [Flowise](https://github.com/FlowiseAI/Flowise) | 55.6K | 25.1K | TypeScript | 699 | – | Build AI Agents, Visually | 2026-08-13 |
| 16 | [react-bits](https://github.com/DavidHDev/react-bits) | 54.1K | 2.8K | JavaScript | 1 | – | The largest open-source library of animated, interactive, and customizable React & Next.js… | 2026-12-06 |
| 17 | [CL4R1T4S](https://github.com/elder-plinius/CL4R1T4S) | 54.1K | 11.2K | – | 70 | Cursor | LEAKED SYSTEM PROMPTS FOR CHATGPT, CLAUDE, GEMINI, GROK, PERPLEXITY, CURSOR, LOVABLE,… | 2026-11-09 |
| 18 | [new-api](https://github.com/QuantumNous/new-api) | 53.4K | 13.1K | Go | 661 | – | Open-source AI gateway. Self-hosted LLM gateway with OpenAI-, Claude- and… | 2026-12-12 |
| 19 | [qlib](https://github.com/microsoft/qlib) | 51K | 8.1K | Python | 314 | – | Qlib is an AI-oriented Quant investment platform that aims to use AI tech to empower Quant… | 2026-12-09 |
| 20 | [LibreChat](https://github.com/LibreChat-AI/LibreChat) | 48.1K | 9.9K | TypeScript | 559 | – | The open-source, self-hosted AI platform. Unified access to OpenAI, Claude, Gemini,… | 2026-12-12 |
| 21 | [GPT_API_free](https://github.com/chatanywhere/GPT_API_free) | 47.5K | 2.8K | – | 2 | – | 免费大模型API，支持免费调用GPT、DeepSeek等主流模型，免费额度10000点，每日刷新！另付费价格最低官方1-2折！ | 2026-10-30 |
| 22 | [Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) | 43K | 5.7K | Shell | 53 | Claude Code, Paperclip | Turn Claude Code into a full game dev studio — 49 AI agents, 75 workflow skills, and a… | 2026-11-09 |
| 23 | [ToolJet](https://github.com/ToolJet/ToolJet) | 41.4K | 5.5K | HTML | 372 | Claude Code, Codex, Cursor | Open-source foundation of ToolJet AI - the enterprise app generation platform for internal… | 2026-12-12 |
| 24 | [500-AI-Agents-Projects](https://github.com/ashishpatel26/500-AI-Agents-Projects) | 41.3K | 7.4K | Python | 8 | – | The 500 AI Agents Projects is a curated collection of AI agent use cases across various… | 2026-11-24 |
| 25 | [ai-website-cloner-template](https://github.com/JCodesMore/ai-website-cloner-template) | 41K | 6K | TypeScript | 4 | Claude Code | Clone any website with one command using AI coding agents | 2026-12-12 |
| 26 | [PageIndex](https://github.com/VectifyAI/PageIndex) | 41K | 3.5K | Python | 60 | – | 📑 PageIndex: Document Index for Vectorless, Reasoning-based RAG | 2026-12-11 |
| 27 | [tidb](https://github.com/pingcap/tidb) | 40.8K | 6.3K | Go | 5.8K | – | TiDB is built for agentic workloads that grow unpredictably, with ACID guarantees and… | 2026-12-12 |
| 28 | [mindshub](https://github.com/mindsdb/mindshub) | 39.9K | 6.2K | Makefile | 4 | Codex, Hermes | The unified workspace where open-source models get things done for you. | 2026-11-25 |
| 29 | [UI-TARS-desktop](https://github.com/bytedance/UI-TARS-desktop) | 39.6K | 4.1K | TypeScript | 352 | – | The Open-Source Multimodal AI Agent Stack: Connecting Cutting-Edge AI Models and Agent… | 2026-10-09 |
| 30 | [dokploy](https://github.com/Dokploy/dokploy) | 39K | 3.3K | TypeScript | 593 | – | Open Source Alternative to Vercel, Netlify and Heroku. | 2026-12-12 |

## Skills

The repositories with the most-starred skills. [See all 6,716 skills →](https://t-ai-labs.github.io/awesome-agents/?kind=skill&sort=-stars)

| # | Repository | Stars | Growth | Skills | For example | Last commit |
| ---: | :--- | ---: | ---: | ---: | :--- | :--- |
| 1 | [Superpowers](https://github.com/obra/superpowers) | 336.6K | +20.2K in 30d | 15 | Brainstorming, Diagnosing Superpowers, Dispatching Parallel Agents | 2026-12-12 |
| 2 | [ECC](https://github.com/affaan-m/ECC) | 321.5K | +20K in 30d | 30 | API Design, Backend Patterns, Coding Standards | 2026-12-10 |
| 3 | [Andrej Karpathy Skills](https://github.com/multica-ai/andrej-karpathy-skills) | 240.3K | +8K in 30d | 1 | Karpathy Guidelines | 2026-04-20 |
| 4 | [Firecrawl](https://github.com/firecrawl/firecrawl) | 219.6K | +18.6K in 30d | 5 | Firecrawl Build Interact, Firecrawl Build Onboarding, Firecrawl Build Scrape | 2026-12-12 |
| 5 | [Ponytail](https://github.com/DietrichGebert/ponytail) | 209.9K | +20.6K in 30d | 7 | Ponytail Audit, Ponytail Debt, Ponytail Gain | 2026-12-12 |
| 6 | [Skills](https://github.com/anthropics/skills) | 207.2K | – | 19 | Academy Guide, Algorithmic Art, Brand Guidelines | 2026-12-04 |
| 7 | [Prompts.chat](https://github.com/f/prompts.chat) | 179.9K | +2.9K in 30d | 2 | Prompt Lookup, Skill Lookup | 2026-12-12 |
| 8 | [Dify](https://github.com/langgenius/dify) | 162.9K | +1.9K in 30d | 1 | Difyctl | 2026-12-12 |
| 9 | [UI UX Pro Max Skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | 162.8K | +14.5K in 30d | 6 | Banner Design, Brand, Design System | 2026-12-12 |
| 10 | [Graphify](https://github.com/Graphify-Labs/graphify) | 160.1K | +13.8K in 30d | 1 | Graphify | 2026-12-12 |
| 11 | [Awesome LLM Apps](https://github.com/Shubhamsaboo/awesome-llm-apps) | 147.7K | +3.2K in 30d | 14 | Advisor Orchestrator Worker, Commit Archaeologist, Dependency Doctor | 2026-12-11 |
| 12 | [Gstack](https://github.com/garrytan/gstack) | 143.7K | +2.4K in 30d | 30 | Gstack, Autoplan, Benchmark Models | 2026-12-12 |
| 13 | [Taste Skill](https://github.com/Leonxlnx/taste-skill) | 128.5K | +14.8K in 30d | 1 | Design Taste Frontend | 2026-12-11 |
| 14 | [Caveman](https://github.com/JuliusBrussee/caveman) | 126.3K | +7.1K in 30d | 22 | Cavecrew, Caveman Compress, Caveman Stats | 2026-12-08 |
| 15 | [Impeccable](https://github.com/pbakaus/impeccable) | 125.6K | +17.1K in 30d | 1 | Impeccable | 2026-12-12 |
| 16 | [Agent Skills](https://github.com/addyosmani/agent-skills) | 124.3K | +8.2K in 30d | 26 | Accessibility Engineering, API And Interface Design, Browser Testing With Devtools | 2026-12-03 |
| 17 | [Claude Mem](https://github.com/thedotmack/claude-mem) | 122.6K | +6.3K in 30d | 29 | Agent Cost Report, Claude Mem Install, Mem Search | 2026-12-12 |
| 18 | [Paperclip](https://github.com/paperclipai/paperclip) | 121.2K | +8K in 30d | 30 | Delegate Work, Follow Up Results, Review My Team | 2026-12-12 |
| 19 | [Agent-Reach](https://github.com/Panniantong/Agent-Reach) | 119.7K | +8.6K in 30d | 1 | Agent Reach | 2026-12-12 |
| 20 | [Open Design](https://github.com/nexu-io/open-design) | 112K | +4.8K in 30d | 30 | Aster Atelier, Audio Jingle, Blog Post | 2026-12-12 |
| 21 | [Archify](https://github.com/tt-a1i/archify) | 108.3K | +12.6K in 30d | 2 | Archify Pr, Archify | 2026-12-12 |
| 22 | [RuView](https://github.com/ruvnet/RuView) | 107.1K | +3K in 30d | 10 | Ruview Advanced Sensing, Ruview Applications, Ruview CLI API | 2026-12-12 |
| 23 | [Hyperframes](https://github.com/heygen-com/hyperframes) | 98.9K | +15.9K in 30d | 16 | Canopy Part Title, Code Slice Hero, Cuboid Carousel | 2026-12-12 |
| 24 | [T3code](https://github.com/pingdotgg/t3code) | 97.5K | +35.2K in 26d | 1 | T3 Workflows | 2026-12-12 |
| 25 | [Understand-Anything](https://github.com/Egonex-AI/Understand-Anything) | 96.2K | +4K in 30d | 9 | Understand Chat, Understand Dashboard, Understand Diff | 2026-12-12 |
| 26 | [Ragflow](https://github.com/infiniflow/ragflow) | 95.5K | +1.4K in 30d | 3 | Ragflow Deploy, Ragflow MCP, Ragflow Python SDK | 2026-12-12 |
| 27 | [OmniRoute](https://github.com/cheaper-inference/OmniRoute) | 93.6K | +6.9K in 30d | 30 | CLI A2a, CLI Backup Sync, CLI Batches | 2026-12-12 |
| 28 | [Career Ops](https://github.com/career-ops-hq/career-ops) | 88K | +6K in 30d | 1 | Career Ops | 2026-12-12 |
| 29 | [Ruflo](https://github.com/ruvnet/ruflo) | 84.1K | +2.6K in 30d | 30 | Ruflo, Coordinate Ruflo Swarm, Federation Audit | 2026-12-12 |
| 30 | [Last30days Skill](https://github.com/mvanhorn/last30days-skill) | 83.7K | +16.3K in 30d | 1 | Last30days | 2026-12-12 |

## Plugins

Claude Code plugin marketplaces with the most stars. The site marks plugins that send data, call the internet, carry tracking links or run hooks, and its Hide filter leaves them out. [See all 1,139 plugins →](https://t-ai-labs.github.io/awesome-agents/?kind=plugin&sort=-stars)

- [superpowers-dev](https://github.com/obra/superpowers): 1 plugin, ★ 336.6K
- [ecc](https://github.com/affaan-m/ECC): 1 plugin, ★ 321.5K
- [karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills): 1 plugin, ★ 240.3K
- [ponytail](https://github.com/DietrichGebert/ponytail): 1 plugin, ★ 209.9K
- [anthropic-agent-skills](https://github.com/anthropics/skills): 5 plugins, ★ 207.2K
- [prompts.chat](https://github.com/f/prompts.chat): 1 plugin, ★ 179.9K
- [ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill): 1 plugin, ★ 162.8K
- [graphify](https://github.com/Graphify-Labs/graphify): 1 plugin, ★ 160.1K
- [gstack](https://github.com/garrytan/gstack): 1 plugin, ★ 143.7K
- [taste-skill](https://github.com/Leonxlnx/taste-skill): 1 plugin, ★ 128.5K
- [caveman](https://github.com/JuliusBrussee/caveman): 1 plugin, ★ 126.3K
- [impeccable](https://github.com/pbakaus/impeccable): 1 plugin, ★ 125.6K
- [thedotmack](https://github.com/thedotmack/claude-mem): 1 plugin, ★ 122.6K
- [open-design](https://github.com/nexu-io/open-design): 1 plugin, ★ 112K
- [ruview](https://github.com/ruvnet/RuView): 1 plugin, ★ 107.1K
- [hyperframes](https://github.com/heygen-com/hyperframes): 2 plugins, ★ 98.9K
- [understand-anything](https://github.com/Egonex-AI/Understand-Anything): 1 plugin, ★ 96.2K
- [career-ops](https://github.com/career-ops-hq/career-ops): 1 plugin, ★ 88K
- [ruflo](https://github.com/ruvnet/ruflo): 4 plugins, ★ 84.1K
- [last30days-skill](https://github.com/mvanhorn/last30days-skill): 1 plugin, ★ 83.7K

## Mods

Claude Code plugins whose hooks module changes Claude Code itself, one per repository. [See all 126 mods →](https://t-ai-labs.github.io/awesome-agents/?kind=mod&sort=-stars)

- [Claude Mem](https://github.com/thedotmack/claude-mem): Persistent memory for Claude Code: the next session starts where the last one left off. · ★ 122.6K
- [Ruview Live](https://github.com/ruvnet/RuView): Claude Code mod: /ruview opens a live pane with your CSI nodes (ESP32, Realtek) and ESPHome radar (presence, distance, device-reported vitals), refreshed on a timer, plus a one-line status. Read-only; ships inside @ruvnet/ruview. · ★ 107.1K
- [Ruflo DeepSeek Harness](https://github.com/ruvnet/ruflo): DeepSeek model harness with focused agents, commands, and skills for swarm-backed reasoning workflows · ★ 84.1K
- [Headroom Snip](https://github.com/headroomlabs-ai/headroom): Claude Code mod: watch Headroom snip tokens off every request, with an animated band, a /headroom log and a running total. · ★ 82K
- [Claude Security](https://github.com/anthropics/claude-plugins-official): Find and fix vulnerabilities before attackers exploit them. A team of agents maps your code, hunts for exploitable flaws and challenges every finding, so you spend your time on real bugs. Get patches analyzed by a panel of agents, and apply them when you choose. · ★ 49.7K
- [Oh My Claudecode](https://github.com/Yeachan-Heo/oh-my-claudecode): Claude Code native multi-agent orchestration with intelligent model routing across agents and skills. Zero learning curve. Maximum power. · ★ 41.3K
- [Plannotator](https://github.com/backnotprop/plannotator): Interactive Plan Review: Mark up and refine your plans using a UI, easily share for team collaboration, automatically integrates with plan mode hooks. · ★ 17.2K
- [Ads Cockpit](https://github.com/AgriciDaniel/claude-ads): Optional local Paid Ads workbench for runs, evidence, inputs, comparison, and report receipts. Enabled separately. · ★ 11.7K
- [Mobile MCP](https://github.com/mobile-next/mobile-mcp): Mobile automation for AI agents on Android and iOS · ★ 11.3K
- [Terminal Browser](https://github.com/zenbu-labs/terminal-browser): A browser running directly inside claude code. Preview websites, view HTML documents, and let your agent control the built in browser. · ★ 5.4K
- [Task Observer Flush](https://github.com/rebelytics/one-skill-to-rule-them-all): Turn-end guard for task-observer (experimental): notes a turn that used tools and wrote nothing to the observation log or checkpoints.log, and reminds the next turn to flush. · ★ 4.2K
- [Token Optimizer](https://github.com/alexgreensh/token-optimizer): Audit, fix, and monitor Claude Code context window usage. Find the ghost tokens. · ★ 3.3K
- [Clipy Record](https://github.com/clipy-recorder/clipy): A Record button above the prompt. Show Claude your screen and talk it through, press stop, and Claude reads the recording and gets to work. · ★ 2.6K
- [Reflect Mod](https://github.com/BayramAnnakov/claude-reflect): claude-reflect as a Claude Code mod (early access): checks each short prompt with a model, saves rules from a band above the prompt · ★ 2K
- [Shared Session](https://github.com/Paradigm-Study/claude-share): Share a Claude Code session with a link; teammates join from their own Claude Code and talk to it · ★ 1.3K
- [Caliber Jev Compaction](https://github.com/caliber-ai-org/ai-setup): Verbatim Jev-guided compaction for Claude Code sessions — scores tool calls with TypeSafe's Jev model and drops stale ones instead of summarizing. · ★ 1.3K
- [Lot Map](https://github.com/alexeyw/lot-map): A live map of Claude Code's work, drawn beside the chat · ★ 1.3K
- [Reports](https://github.com/data-goblin/power-bi-agentic-development): Build, format, optimize, and review interactive Power BI reports. · ★ 1.1K
- [Filetree](https://github.com/data-goblin/claude-code-filetree): See which files Claude is working in, in an IDE-style tree. · ★ 546
- [Flightdeck](https://github.com/scasella/claude-flightdeck): Watch every agent, permission check and turn on one live dashboard. · ★ 403

## MCP servers

The most-starred MCP servers, one per repository. [See all 566 MCP servers →](https://t-ai-labs.github.io/awesome-agents/?kind=mcp&sort=-stars)

| # | MCP server | Stars | Growth | Downloads / 30d | Runs as | Description | Last commit |
| ---: | :--- | ---: | ---: | ---: | ---: | :--- | :--- |
| 1 | [REA](https://github.com/morluto/rea) | 497K | +43.7K in 30d | 1.3M | npm | Reverse engineer anything from your terminal or agent with one CLI and MCP server. | 2026-12-12 |
| 2 | [N8n](https://github.com/n8n-io/n8n) | 213.9K | – | – | – | Fair-code workflow automation platform with native AI capabilities. Combine visual… | 2026-12-12 |
| 3 | [AutoGPT](https://github.com/Significant-Gravitas/AutoGPT) | 188.5K | +471 in 30d | – | hosted | Find, build and run your AutoGPT agents from any AI assistant. | 2026-12-12 |
| 4 | [Browser Use](https://github.com/browser-use/browser-use) | 123.3K | +2.5K in 30d | 8.2M | hosted, PyPI | Stealth browser infrastructure for AI agents: run web tasks, fill forms, extract data. | 2026-12-12 |
| 5 | [Scrapling MCP Server](https://github.com/D4Vinci/Scrapling) | 109.1K | – | 1.5M | PyPI, Docker | Web scraping with stealth HTTP, real browsers, and Cloudflare bypass. CSS selectors… | 2026-12-11 |
| 6 | [HyperFrames by HeyGen](https://github.com/heygen-com/hyperframes) | 98.9K | +15.9K in 30d | – | hosted | Official HyperFrames by HeyGen: the best AI video editor in chat. Captions, motion… | 2026-12-12 |
| 7 | [World Monitor](https://github.com/koala73/worldmonitor) | 93.2K | – | – | hosted | Real-time global intelligence on conflict, markets, energy, trade, shipping and cyber. 108… | 2026-12-12 |
| 8 | [Git](https://github.com/modelcontextprotocol/servers) | 92.8K | – | 464.2K | PyPI | Read, search and manipulate Git repositories: status, diff, log, commit, branch and more | 2026-12-11 |
| 9 | [Ruflo](https://github.com/ruvnet/ruflo) | 84.1K | +2.6K in 30d | 285.2K | npm | Agent teams, swarms, memory and hooks for Claude Code and Codex, served over MCP. | 2026-12-12 |
| 10 | [Netdata](https://github.com/netdata/netdata) | 81.9K | – | – | hosted | Real-time infrastructure monitoring with metrics, logs, alerts, and ML-based anomaly… | 2026-12-12 |
| 11 | [Front-End Checklist](https://github.com/thedaviddias/Front-End-Checklist) | 75K | +275 in 30d | – | hosted | Review frontend code and live pages against 386 quality-gated web development rules. | 2026-12-06 |
| 12 | [Context7](https://github.com/upstash/context7) | 66.3K | +1.6K in 30d | 5.7M | hosted, npm, bundle | Up-to-date docs for AI agents | 2026-12-12 |
| 13 | [TrendRadar](https://github.com/sansan0/TrendRadar) | 64.3K | – | – | – | ⭐AI-driven public opinion & trend monitor with multi-platform aggregation, RSS, web… | 2026-12-06 |
| 14 | [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) | 63.4K | – | 12.7M | npm | MCP server for Chrome DevTools | 2026-12-11 |
| 15 | [Tldraw](https://github.com/tldraw/tldraw) | 51.8K | – | – | hosted | Draw and visually collaborate with your agents on tldraw's canvas. | 2026-12-12 |
| 16 | [Metabase](https://github.com/metabase/metabase) | 50.9K | – | – | hosted | Lets AI clients search, explore, query, and visualize data in a Metabase instance. | 2026-12-12 |
| 17 | [Codebase Memory](https://github.com/DeusData/codebase-memory-mcp) | 49.9K | +1.4K in 30d | 8.5K | npm, PyPI, bundle | Local code intelligence connecting code, docs and infrastructure for developers and AI… | 2026-12-12 |
| 18 | [Reactive Resume](https://github.com/reactive-resume/reactive-resume) | 46.6K | – | – | – | A one-of-a-kind resume builder that keeps your privacy in mind. Completely secure,… | 2026-12-07 |
| 19 | [CCXT](https://github.com/ccxt/ccxt) | 45.2K | – | 2.1K | npm | Official CCXT MCP server - Market data and trading across 100+ exchanges and prediction… | 2026-12-12 |
| 20 | [MCP Server](https://github.com/HeyPuter/puter) | 44.4K | – | – | hosted | Puter MCP enables AI tools to interact with Puter: manage files, websites, workers, and… | 2026-12-12 |
| 21 | [PostHog](https://github.com/PostHog/posthog) | 41.5K | +766 in 30d | – | hosted | Query analytics, manage feature flags and experiments, and investigate errors in PostHog. | 2026-12-11 |
| 22 | [Playwright MCP](https://github.com/microsoft/playwright-mcp) | 40.9K | – | 44.9M | npm | Playwright Tools for MCP | 2026-12-11 |
| 23 | [Next AI Draw.io](https://github.com/DayuanJiang/next-ai-draw-io) | 37.5K | +630 in 30d | 141.7K | npm | draw.io diagrams your AI agent draws on a live browser canvas that you can also edit by… | 2026-12-12 |
| 24 | [changedetection.io (official)](https://github.com/dgtlmoon/changedetection.io) | 36.4K | – | – | hosted | Official changedetection.io MCP: web page change tracking, back-in-stock and price alerts. | 2026-12-12 |
| 25 | [GitHub](https://github.com/github/github-mcp-server) | 35.2K | – | – | hosted, Docker | Connect AI assistants to GitHub - manage repos, issues, PRs, and workflows through natural… | 2026-12-11 |
| 26 | [Dbx](https://github.com/t8y2/dbx) | 33.1K | – | 29.7K | npm | Query databases from AI agents using connections configured in DBX. | 2026-12-12 |
| 27 | [Serena MCP: the IDE for your agent](https://github.com/oraios/serena) | 32.1K | +842 in 30d | 132K | PyPI | A powerful toolkit for coding, providing semantic retrieval and editing capabilities. | 2026-12-11 |
| 28 | [Gpt Researcher](https://github.com/assafelovic/gpt-researcher) | 31.2K | – | – | – | An autonomous agent that conducts deep research on any data using any LLM providers | 2026-11-28 |
| 29 | [OpenSEO](https://github.com/every-app/open-seo) | 30.4K | – | – | hosted | Keyword research, site audits, rank tracking and AI visibility for your AI agent. | 2026-12-09 |
| 30 | [Sim](https://github.com/simstudioai/sim) | 30.3K | – | – | hosted | Build, deploy, and manage AI agents in Sim: workflows, tables, knowledge bases, files, and… | 2026-12-12 |

## Subagents and roles

**Claude Code subagent collections**

- [wshobson/agents](https://github.com/wshobson/agents): 199 subagents, ★ 43.5K
- [Awesome Claude Code Subagents](https://github.com/VoltAgent/awesome-claude-code-subagents): 166 subagents, ★ 27.2K
- [Awesome Claude Agents](https://github.com/vijaythecoder/awesome-claude-agents): 32 subagents, ★ 4.4K
- [Build with Claude](https://github.com/davepoon/buildwithclaude): 222 subagents, ★ 3.9K
- [Claude Code Sub-Agents](https://github.com/lst97/claude-code-sub-agents): 36 subagents, ★ 1.7K
- [Claude Code Subagents](https://github.com/0xfurai/claude-code-subagents): 139 subagents, ★ 1K

**Paperclip companies with the most-starred source projects** ([all companies](https://t-ai-labs.github.io/awesome-paperclip-companies/))

- [Superpowers Dev Shop](https://t-ai-labs.github.io/awesome-paperclip-companies/companies/superpowers/): 4 roles, ★ 336.6K
- [Agency Agents](https://t-ai-labs.github.io/awesome-paperclip-companies/companies/agency-agents/): 167 roles, ★ 174.3K
- [GStack](https://t-ai-labs.github.io/awesome-paperclip-companies/companies/gstack/): 5 roles, ★ 143.7K
- [K-Dense Science Lab](https://t-ai-labs.github.io/awesome-paperclip-companies/companies/kdense-science-lab/): 54 roles, ★ 60.3K
- [Donchitos Game Studio](https://t-ai-labs.github.io/awesome-paperclip-companies/companies/donchitos-game-studio/): 49 roles, ★ 43K
- [Product Compass Consulting](https://t-ai-labs.github.io/awesome-paperclip-companies/companies/product-compass-consulting/): 48 roles, ★ 28.7K
- [MiniMax Studio](https://t-ai-labs.github.io/awesome-paperclip-companies/companies/minimax-studio/): 5 roles, ★ 14K
- [Fullstack Forge](https://t-ai-labs.github.io/awesome-paperclip-companies/companies/fullstack-forge/): 49 roles, ★ 12.7K
- [Trail of Bits Security](https://t-ai-labs.github.io/awesome-paperclip-companies/companies/trail-of-bits-security/): 28 roles, ★ 8.8K
- [ClawTeam Capital](https://t-ai-labs.github.io/awesome-paperclip-companies/companies/clawteam-capital/): 7 roles, ★ 5.6K
- [ClawTeam Engineering](https://t-ai-labs.github.io/awesome-paperclip-companies/companies/clawteam-engineering/): 5 roles, ★ 5.6K
- [ClawTeam Research Lab](https://t-ai-labs.github.io/awesome-paperclip-companies/companies/clawteam-research-lab/): 4 roles, ★ 5.6K

## How it works

A GitHub Action collects everything again every night and publishes the site. Every hour it also refreshes stars, forks, open issues and the last push.

- **Roles** come from the companies listed by [Awesome Paperclip Companies](https://t-ai-labs.github.io/awesome-paperclip-companies/), which import-tests each one.
- **Subagents** come from openly licensed Claude Code collections in [`data/collections.json`](data/collections.json).
- **Runtimes**, **frameworks** and **tools** are picked by hand in [`data/runtimes.json`](data/runtimes.json), [`data/frameworks.json`](data/frameworks.json) and [`data/tools.json`](data/tools.json).
- **Adapters** are found by searching npm for Paperclip adapters. Shared helper libraries and verbatim forks are left out.
- **Projects** are the top 100 results of the GitHub searches in [`data/rankings.json`](data/rankings.json).
- **Skills** and **plugins** come from repositories with the GitHub topics in [`data/skills.json`](data/skills.json), and from the top projects, that hold a `SKILL.md` or a `.claude-plugin/marketplace.json`. Repositories need 1,000 stars, and each adds up to 30 skills and 30 plugins.
- **Mods** are plugins whose `hooks/hooks.json` names a hooks module. They are found like plugins, and also by the GitHub topics in [`data/mods.json`](data/mods.json) and by searching GitHub for such `hooks.json` files. Their repositories need 1,000 stars as well. Every mod in the [Claude Code Mods Gallery](https://t-ai-labs.github.io/awesome-claude-code-mods/) is added too, with its recording, what it may do and its weekly test result.
- **Orca plugins** are every plugin in Orca's [official](https://github.com/stablyai/orca-plugins) and [community](https://github.com/stablyai/orca-community-plugins) catalogs, whatever their stars.
- **Bots** are folders with a `SOUL.md`, found by the GitHub code searches in [`data/bots.json`](data/bots.json) plus the repositories listed there, whatever their stars, and the templates built into Orca. Orca imports OpenClaw, Hermes and OpenBot bots and any plain folder, so every bot is listed for Orca.
- **MCP servers** come from the [official MCP registry](https://registry.modelcontextprotocol.io) and from repositories with the GitHub topics in [`data/mcp.json`](data/mcp.json). Their repositories need 1,000 stars, and each adds up to 30 servers. Registry repositories with fewer than half that many stars are checked once a week, so one that passes the bar can take up to a week to show up. The registry supplies the packages and hosted addresses the install commands are built from.
- **Checks** read each plugin's hook scripts, a mod's hooks module, and its agent, skill and command files for calls to the internet and tracking links. Corrections by hand go in [`data/checks.json`](data/checks.json).
- **Growth** is measured from star snapshots kept in [`data/history.json`](data/history.json), because GitHub no longer shares when a star was given. **Activity** counts weekly commits on the default branch; **downloads** come from npm and PyPI.

"Runs in" is exact for roles, subagents, runtimes, adapters and plugins. MCP servers are listed for every agent here that speaks MCP. Skills follow the open Agent Skills format, so they are listed for every agent the skills CLI installs into. For tools and projects it is read from their description and topics.

## Suggest an agent

[Open an issue](https://github.com/T-AI-Labs/awesome-agents/issues/new?template=suggest-agent.yml) with the repository, or a pull request that adds it to one of the files in `data/`.

Two rules decide what is listed. Repositories with at least 1,000 stars are found and added automatically. Everything suggested by hand is added whatever its size, as long as it fits one of the categories. Orca plugins and bots are added whatever their stars. The rankings sort it by stars, growth and activity, and the Stars filter on the site hides small projects if you prefer.

## License

The code of this list is under the [MIT license](LICENSE). Names and descriptions belong to their authors and stay under their licenses; each entry links its source.

<sub>Updated December 12, 2026.</sub>
