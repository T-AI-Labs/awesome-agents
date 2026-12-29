// Lists, courses and prompt collections carry agent topics without being something to run or build with.
const NOT_SOFTWARE = /\b(awesome|curated|list of|collection of|tutorials?|courses?|curriculum|lessons|workshops?|for beginners|from scratch|cookbook|recipes|handbook|guides?|books?|roadmap|survey|research papers|papers (on|related|about)|paper list|resources|best practices?|interview questions|dataset|leaderboard|prompts?|jailbreak|boilerplate|starter kit|samples|examples)\b|教程|面试|指南|笔记|破甲|越狱/i
// The topic alone is no proof, so the name or description has to speak of agents or of the models and apps they run on.
const ABOUT_AGENTS = /\b(agents?|agentic|multi-?agent|assistants?|autonomous|bots?|copilot|harness|claw|companions?)\b/i
const ABOUT_MODELS = /\b(llms?|large language models?|gen(erative )?ai|mcp|model context protocol|claude code|codex|gemini cli|opencode|openclaw|hermes)\b/i

// What people build with on a canvas or from a prompt, while a framework is code to build on.
const BUILDER = /\b(no[- ]?code|low[- ]?code|(app|website|site) builder|(workflow automation|app generation|vibe[- ]coding) platform|visual ([\w-]+ ){0,2}(builder|playground)|(build|create|design)( [\w-]+,?){1,4} visually|((v0|lovable|bolt|replit|retool|zapier|n8n)[ ,/]+((and|or) )?)+alternative|alternative to ([\w.]+,? (and |or )?){0,3}(v0|lovable|bolt|retool|zapier|n8n)|describe your (app|site|website))\b|低代码|零代码/i
const WITH_AI = /\b(ai|llms?|agents?|agentic)\b/i

const FRAMEWORK = /\b(sdks?|librar(y|ies)|framework|toolkit|(python|npm) package|building blocks|protocol|agent(ic)?( [\w-]+){0,2} platform|platform for( [\w-]+){0,4} agents|(build|creat|develop|compos|author)(e|es|ing)? (and [\w-]+ )?([\w-]+,? ){0,5}(agents|assistants|mcp servers|llm[ -](powered )?(apps|applications))|agent development)\b/i
const PLAIN = String.raw`(?!(for|to|with|that|of|in|from|and|by|on|your|claude|chatgpt|codex|cursor)\b)[\w'&/.+-]+,? `
// "A coding agent that …" is an agent, "memory for your coding agent" and "an agent sandbox" are not.
const AGENT = new RegExp(String.raw`(^|[.!:|—–]\s+|\bis |(?<!\b(for|give|gives|let|lets|show|into|any) )\ban? )((an?|the|your|our) )?(${PLAIN}){0,7}(agent|assistant|harness(?! for ([\w-]+ )*agents)|companion|copilot|co-?worker|bot|(ai|autonomous) agents (that|for|which))\b(?![ -](framework|sdk|memory|orchestrat|platform|develop|workspace|skill|infra|build|gateway|runtime|sandbox|router|manage|tool|library|swarm|os\b|network|simulat|secur|session|observ|bench|evaluat|native|first|friendly|ready|control|team|fleet|identity|registry|desktop|dashboard|detect|multiplex|status|activity|panel|hub|package|govern|traffic|environment|sidebar|preset|service))`, 'i')
const TOOL = /\b(memory|sandbox(es|ing)?|infrastructure|gateway|router|proxy|observability|monitor(s|ing)?|tracing|evaluat(e|es|ing|ion)|orchestrat(e|es|or|ion|ing)|workspace|dashboard|control (plane|center)|mission control|kanban|worktrees?|usage|costs?|databases?|knowledge graphs?|search|scraping|crawler|browser|integrations?|authentication|identity|security|scanner|vault|terminal|desktop (app|client)|web ?ui|gui|mcp|(for|to|let|lets|give|gives|connects?|controls?|manages?|runs?) ([\w-]+,? ){0,4}(agents?|claude code|codex|openclaw|hermes))\b/i
// An SDK to watch agents is a tool, and a framework that trades or hacks by itself is an agent.
const WATCHES_AGENTS = /\b(observability|monitoring|governance|gateway|sandbox|benchmark|tracing|(for|built for) (ai |your )?coding agents|for claude code)\b/i
const HAS_ONE_JOB = /\b(pentest\w*|penetration|bug bounty|offensive|trading|financial|investment|phone|smartphones?|zotero|film|video|powerpoint)\b/i
// Whoever speaks of "your agents" or of Claude Code offers something for them.
const FOR_AGENTS = /\b((your|any|every|coding|independent|and) ([\w-]+ )?agents?|agent-(native|friendly|aware|agnostic|driven|ready)|claude code|codex|openclaw|hermes|deepseek harness)\b/i
// A repository of nothing but skills, plugins or MCP servers is listed as those already.
const EXTENSION_NAME = /(^|[-_.])(skills?|plugins?|marketplace|mcp|subagents?|rules|prompts?)([-_.]|$)/i
const EXTENSION = /\b(skills?|mcp servers?|plugins?|marketplace|subagents|slash commands)\b/i

const START = 120

export const kindOf = (name, description, holdsExtensions = false) => {
  const about = `${name.replace(/[-_]/g, ' ')} ${description ?? ''}`
  const start = about.slice(0, START)

  if (NOT_SOFTWARE.test(about)) return null
  if (holdsExtensions && (EXTENSION_NAME.test(name) || EXTENSION.test(start))) return null
  if (BUILDER.test(about) && WITH_AI.test(about)) return 'builder'
  if (!(ABOUT_AGENTS.test(about) || ABOUT_MODELS.test(about))) return null
  if (FRAMEWORK.test(start)) return WATCHES_AGENTS.test(about) ? 'tool' : HAS_ONE_JOB.test(about) ? 'runtime' : 'framework'
  if (AGENT.test(description ?? '')) return 'runtime'
  if (TOOL.test(about)) return 'tool'
  if (holdsExtensions) return null
  if (FOR_AGENTS.test(about)) return 'tool'

  return ABOUT_AGENTS.test(about) ? 'runtime' : null
}
