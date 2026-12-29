// Paths hang on the type id, so renaming a type keeps its URL, and the hourly run, which reads last night's labels, writes the same paths.
const KIND_PATHS = { runtime: 'ai-agents', tool: 'agent-tools', bot: 'bots', skill: 'skills', plugin: 'claude-code-plugins', subagent: 'subagents', mcp: 'mcp-servers', mod: 'claude-code-mods', orca: 'orca-plugins', role: 'paperclip-agents', adapter: 'paperclip-adapters', builder: 'ai-builders', framework: 'frameworks', guide: 'guides', project: 'popular-repos' }

const whole = new Intl.NumberFormat('en')

export const kindPath = id => `${KIND_PATHS[id] ?? id}/`
export const agentPath = id => `agent/${id}/`
export const inText = label => (/^(Claude|Orca|Paperclip)\b/.test(label) ? label : label.replace(/^[A-Z](?=[a-z])/, letter => letter.toLowerCase()))
export const kindHeading = label => `Find awesome ${inText(label)}`
export const kindTitle = (label, count) => `${label}: ${whole.format(count)} ranked by stars and growth | Awesome Agents`
