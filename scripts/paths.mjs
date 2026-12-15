// Paths hang on the type id, so renaming a type keeps its URL, and the hourly run, which reads last night's labels, writes the same paths.
const KIND_PATHS = { runtime: 'ai-agents', tool: 'agent-tools', bot: 'bots', skill: 'skills', plugin: 'claude-code-plugins', subagent: 'subagents', mcp: 'mcp-servers', mod: 'claude-code-mods', orca: 'orca-plugins', role: 'paperclip-agents', adapter: 'paperclip-adapters', framework: 'frameworks', project: 'popular-repos' }

export const kindPath = id => `${KIND_PATHS[id] ?? id}/`
export const agentPath = id => `agent/${id}/`
