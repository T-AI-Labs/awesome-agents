// Lists, courses and prompt collections carry agent topics without being something to run or build with. Only what teaches is listed, as a guide.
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

const GUIDE_ABOUT = /\b(a\.?i|aigc|gen ?ai|llms?|language models?|gpts?|gpt-?\d\S*|chatgpt|openai|claude|codex|gemini|copilot|cursor|deepseek|llama\d?|langchain|langgraph|rag|agents?|agentic|prompts?|prompting|vibe[- ]?coding|mcp|openclaw|claw|hermes|harness|transformers?|stable ?diffusion|generative)\b|大模型|大语言|智能体|提示词/i
const GUIDE_FORMS = [
  ['cheatsheet', /\bcheat ?-?sheets?\b|速查/i],
  ['book', /(?<!\bcook )\b(text)?books?$|^(a |official )?(text)?book for\b|\b(open|online|this|the|orange|free|interactive|companion|practical|chinese|o'reilly) (text)?book\b|\b(this|the|my|our) ([\w-]+ )?book\b|橙皮书|书稿/i],
  ['examples', /\bcook ?books?\b/i],
  ['course', /\b(courses?|lessons|curriculum|bootcamp|zoomcamp|workshop|academy|for beginners)\b|课程/i],
  ['tutorial', /\b(tutorials?|from (scratch|zero)|hands-? ?on|step[- ]by[- ]step|zero to|learn(ing)? (track|path|how|to|about|ai|llms?|prompt\w*|agentic|claude|harness)|101)\b|教程|入门|从零|从 ?0/i],
  ['guide', /\b(guides?|handbook|playbook|roadmap|best practices?|how ?-?to|interviews?|techniques)\b|指南|手册|面试/i],
]
// Too many tools come with samples as well, so these words only name the format of what already is a guide.
const SAMPLES = /\b(recipes|showcase|(sample|example) (code|apps?))\b/i
const LINK_LIST = /\b(awesome|curated|papers?|survey|list of|links to|collection of links)\b|合集|大全/i
// A skill or tool often speaks of guides and best practices as well, but it is something to install and not to read.
const NOT_TO_READ = /\b((re)?built|(re)?written|trained|prompts) from scratch\b|\b(skills?|plugins?|extension|sdk|boilerplate|proxy|cli|server|library|framework|toolkit|platform|app|browser|assistant|autonomous|alternative) (that|for|to|which|with|based|suite)\b|\b(agent|claude code|codex) skills?\b|\bskill$|\b(open-source|self-hosted) ([\w-]+ ){0,3}(tool|app|alternative|platform|assistant|agent|client)\b/i
const OTHER_SUBJECT = /\b(java|spring|rust|kubernetes|devops|golang|go|blender|nas|c\+\+|cpp|tensorflow|pytorch|mxnet|deep learning|deeplearning|machine learning|reinforcement|vision|jetson|self hosting|python|algebra|algorithm)\b/i

// Without a topic to vouch for it, a repository has to name AI agents or their apps right away. An audience such as "for people and agents" does not count.
const NAMES_AGENTS = /\b(ai|coding|llm|autonomous|software|browser|voice|personal|research|computer[- ]use|gui|web|code|your|for|any) ?-?agents?\b|\bagentic\b|\bmulti-?agents?\b|\bagent[- ](skills?|frameworks?|harness|native|orchestrat\w+|teams?|swarms?|memory|sandbox\w*|sdk|platform|os)\b|\b(claude( code)?|codex|gemini cli|open ?code|open ?claw|hermes agent|cursor|antigravity)\b|\bai (assistant|companion|employee|co-?worker|teammate)s?\b|智能体/i
const AUDIENCES = /\b(humans?|people|teams?|users?|developers?|devs?|engineers?|enterprises|analysts|quants|apps?|applications?|machines?|microservices|analytics|pipelines?|workflows?|warehouses|puppeteer|playwright|llms?|blocks)(,? (and|or)|,| &)( your| for| their)?( ai| llm| coding| autonomous)* agents?\b|\bagents?(,? (and|or)|,| &) (devs|developers|humans|people|teams|apps|applications|users|analytics|data)\b/i

const START = 120

const titleOf = name => name.replace(/[-_.]/g, ' ').replace(/([a-z\d])([A-Z])/g, '$1 $2')
const formIn = (name, description) => {
  const firstOf = forms => [titleOf(name), (description ?? '').slice(0, START)].map(text => forms.find(([, words]) => words.test(text))?.[0]).find(Boolean)

  // The code for a book often carries the name of the book, such as Hands-On Large Language Models.
  return firstOf(GUIDE_FORMS.slice(0, 2)) ?? firstOf(GUIDE_FORMS)
}

export const guideFormOf = (name, description) => {
  const form = formIn(name, description) ?? 'guide'

  return ['tutorial', 'guide'].includes(form) && SAMPLES.test(`${titleOf(name)}. ${(description ?? '').slice(0, 40)}`) ? 'examples' : form
}

const isGuide = (name, description) => {
  const title = titleOf(name)
  const start = description.slice(0, START)

  return (GUIDE_ABOUT.test(title) || (GUIDE_ABOUT.test(start) && !OTHER_SUBJECT.test(title)))
    && !LINK_LIST.test(title) && !LINK_LIST.test(start.slice(0, 40)) && !NOT_TO_READ.test(`${title}. ${description}`)
    && formIn(name, description) !== undefined
}

const softwareKindOf = (name, description, holdsExtensions) => {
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

export const kindOf = (name, description, holdsExtensions = false) =>
  softwareKindOf(name, description, holdsExtensions) ?? (isGuide(name, description ?? '') ? 'guide' : null)

export const namesAgents = (name, description) => {
  const start = `${titleOf(name)} ${description ?? ''}`.slice(0, START)

  return NAMES_AGENTS.test(start) && !AUDIENCES.test(start)
}
