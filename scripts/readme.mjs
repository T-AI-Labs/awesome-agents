import { readFileSync, writeFileSync } from 'node:fs'

import { agentPath, kindPath } from '../site/kinds.js'

const SITE = 'https://t-ai-labs.github.io/awesome-agents/'
const REPO = 'https://github.com/T-AI-Labs/awesome-agents'
const SLUG = 'T-AI-Labs/awesome-agents'

const [agentsPath = 'results/agents.json'] = process.argv.slice(2)
const readJson = path => JSON.parse(readFileSync(path, 'utf8'))
const { generatedAt, repos, agents } = readJson(agentsPath)
const kinds = readJson('data/kinds.json')
const discovery = readJson('data/skills.json')
const agentSearch = readJson('data/agent-search.json')
const mcpConfig = readJson('data/mcp.json')

const TOP = 5
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const whole = number => number.toLocaleString('en')
const cell = text => String(text ?? '').replaceAll('|', '\\|').replace(/\s+/g, ' ').trim()
const short = (text, max = 100) => (text.length > max ? `${text.slice(0, text.lastIndexOf(' ', max))}…` : text)
const starsOf = agent => repos[agent.repo]?.stars ?? -1
const urlOf = agent => (agent.repo ? `https://github.com/${agent.repo}` : agent.url ?? `${SITE}${agentPath(agent.id)}`)
const count = kind => agents.filter(agent => agent.kind === kind).length
const seeAll = (kind, label, sort = '-stars') => `[See all ${whole(count(kind))} ${label} →](${SITE}?type=${kind}&sort=${sort})`

const face = repo => (repo ? `<img src="https://github.com/${repo.split('/')[0]}.png?size=40" width="20" height="20" alt=""> ` : '')
const pick = (name, url, stars, text, repo) => `- ${face(repo)}**[${cell(name)}](${url})**${stars >= 0 ? ` ★ ${compact.format(stars)}` : ''}${text ? ` · ${cell(short(text))}` : ''}`
const pickAgent = agent => pick(agent.name, urlOf(agent), starsOf(agent), agent.description, agent.repo)

const byStars = kind => agents.filter(agent => agent.kind === kind).sort((a, b) => starsOf(b) - starsOf(a))
const onePerRepo = list => list.filter((agent, index) => list.findIndex(other => other.repo === agent.repo) === index)
const bySource = kind => Object.values(Object.groupBy(agents.filter(agent => agent.kind === kind), agent => agent.repo))
  .sort((a, b) => starsOf(b[0]) - starsOf(a[0]))
const sourcePick = (group, many) => pick(group[0].from.name, `https://github.com/${group[0].repo}`, starsOf(group[0]),
  group.length === 1 ? group[0].description : `${group.length} ${many}, for example ${group.slice(0, 3).map(member => member.name).join(', ')}`, group[0].repo)

const tops = {
  skill: bySource('skill').slice(0, TOP).map(group => sourcePick(group, 'skills')),
  plugin: bySource('plugin').slice(0, TOP).map(group => sourcePick(group, 'plugins')),
  mcp: onePerRepo(byStars('mcp')).slice(0, TOP).map(pickAgent),
  mod: onePerRepo(byStars('mod')).slice(0, TOP).map(pickAgent),
  subagent: bySource('subagent').slice(0, TOP).map(group => sourcePick(group, 'subagents')),
  bot: bySource('bot').filter(group => group[0].repo && !group[0].bot?.template).slice(0, TOP).map(group => sourcePick(group, 'bots')),
  runtime: byStars('runtime').slice(0, TOP).map(pickAgent),
  framework: byStars('framework').slice(0, TOP).map(pickAgent),
  tool: byStars('tool').slice(0, TOP).map(pickAgent),
  builder: byStars('builder').slice(0, TOP).map(pickAgent),
  guide: byStars('guide').slice(0, TOP).map(pickAgent),
  project: byStars('project').slice(0, TOP).map(pickAgent),
  adapter: agents.filter(agent => agent.kind === 'adapter')
    .sort((a, b) => (b.downloads?.last30 ?? 0) - (a.downloads?.last30 ?? 0))
    .slice(0, TOP)
    .map(agent => `- ${face(agent.repo)}**[${cell(agent.name)}](${agent.url})** \`${agent.packages.npm}\` · ${compact.format(agent.downloads?.last30 ?? 0)} downloads in 30 days · ${cell(short(agent.description))}`),
  role: Object.values(Object.groupBy(agents.filter(agent => agent.kind === 'role'), agent => agent.from.url))
    .sort((a, b) => starsOf(b[0]) - starsOf(a[0]) || b.length - a.length)
    .slice(0, TOP)
    .map(group => pick(group[0].from.name, group[0].from.url, starsOf(group[0]), `${group.length} agents, for example ${group.slice(0, 3).map(role => role.title || role.name).join(', ')}`, group[0].repo)),
}

const SHORT = {
  skill: 'Folders with a SKILL.md that teach an agent one job; one skill works in Claude Code, Codex, Cursor and more',
  plugin: 'Bundles of agents, skills, commands, hooks and MCP servers from public marketplaces',
  mcp: 'Servers that give any MCP-speaking agent tools and data',
  subagent: 'Specialist agent files for Claude Code, ready in `.claude/agents/`',
  mod: 'Plugins that change Claude Code itself: panes, status lines, themes, games',
  orca: 'Themes, panels, commands and languages for the Orca agent IDE',
  bot: 'Ready-made bots as SOUL.md folders for Orca, OpenClaw and Hermes',
  runtime: 'Agents you run yourself, for coding, support, SEO and more',
  framework: 'Libraries and SDKs for building your own agents',
  tool: 'Tools that run, route, sandbox or watch your agents',
  builder: 'Build apps, workflows and agents on a canvas or from a prompt',
  guide: 'Courses, tutorials, books and cheat sheets for working and building with AI',
  project: 'The most-starred AI repos on GitHub not listed elsewhere',
  role: 'Job-ready agents from import-tested Paperclip companies',
  adapter: 'Community plugins that connect more agents and models to Paperclip',
}

const GROUPS = { agents: 'Agents', extend: 'Add to your agent', apps: 'For Orca and Paperclip', build: 'Build your own' }

const categoryTable = [
  '| Type | Entries | What it is |',
  '| :--- | ---: | :--- |',
  ...Object.entries(GROUPS).flatMap(([group, heading]) => [
    `| **${heading}** | | |`,
    ...kinds.filter(kind => kind.group === group).map(kind => `| [${kind.label}](${SITE}${kindPath(kind.id)}) | ${whole(count(kind.id))} | ${SHORT[kind.id]} |`),
  ]),
].join('\n')

const section = (title, intro, lines, more) => `### ${title}\n\n${intro}\n\n${lines.join('\n')}\n\n${more}`

const total = agents.length
const sources = new Set(agents.map(agent => agent.repo).filter(Boolean)).size
const typeLinks = ['skill', 'plugin', 'mcp', 'runtime', 'subagent', 'bot']
  .map(id => `[${kinds.find(kind => kind.id === id).label}](${SITE}${kindPath(id)}) ${whole(count(id))}`)
  .join(' &nbsp;·&nbsp; ')
const searches = ['pdf', 'postgres', 'code review', 'browser', 'seo']
  .map(words => `[${words}](${SITE}?q=${encodeURIComponent(words)})`)
  .join(' &nbsp;·&nbsp; ')
const date = new Date(generatedAt).toLocaleDateString('en', { dateStyle: 'long' })

const readme = `<div align="center">

<a href="${SITE}"><img src="site/favicon.svg" width="96" height="96" alt=""></a>

# Awesome Agents

### Find AI skills, agents and plugins on GitHub

Skills, agents, plugins, MCP servers and bots are scattered across thousands of GitHub repositories.<br>
Awesome Agents puts them in one list: **${whole(total)} entries from ${whole(sources)} repositories**, ready to search, filter and sort.

### [🔍 Search the list](${SITE})

Try &nbsp;${searches}

<a href="${SITE}">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/screenshot-light.png">
    <img src="docs/screenshot.png" width="880" alt="The Awesome Agents site: a headline with the number of entries, type tabs, filters on the left, and a compact ranked list with owner avatars, stars, weekly trending and activity">
  </picture>
</a>

${typeLinks}

[**2026 in review**](${SITE}2026/): the year of AI agents on GitHub in numbers

<sub><a href="#how-it-works">Updated every night</a> &nbsp;·&nbsp; <a href="LICENSE">MIT license</a> &nbsp;·&nbsp; If this list saves you a search, <a href="${REPO}">⭐ star it</a> so others find it too.</sub>

</div>

## What you can do here

- **Search everything at once.** One search covers the names, descriptions, repositories and GitHub topics of all entries.
- **See what is inside a repository.** One repository can hold dozens of skills and plugins. Here each has its own entry, grouped under its repository.
- **Filter by what fits you.** Type, category, stars, license, language and where it runs: Claude Code, Codex, Cursor, Gemini CLI, OpenCode, Copilot, OpenClaw, Hermes, Orca or Paperclip.
- **Sort by real numbers.** Stars, growth this week or this month, commits and downloads, collected again every night.
- **Copy and use.** Install commands are ready to copy, and plugins that call the internet, track or run hooks are marked.

Repositories with at least ${whole(discovery.minStars)} stars are found on their own. Smaller ones are welcome too: [suggest one](${REPO}/issues/new?template=suggest-agent.yml).

## Browse by type

${categoryTable}

## Let your agent search the list

The free \`find-agents\` skill lets Claude Code, Codex, Cursor and other agents search this list for you. It needs Node.js, but no account and no key:

\`\`\`bash
npx skills add T-AI-Labs/awesome-agents --skill find-agents
\`\`\`

Then ask for what you need, such as "find me a skill for PDF forms" or "is there an MCP server for Postgres?". The skill tells the agent to ask you before it installs anything. Assistants without a shell can read [llms.txt](${SITE}llms.txt), which explains the search files.

## Top picks

The five most-starred of each type. The site ranks all of them, by stars, growth, activity or downloads.

${section('Skills', 'Repositories with the most-starred skills. Install one with `npx skills add <repo> --skill <name>`.', tops.skill, seeAll('skill', 'skills'))}

${section('MCP servers', 'One per repository. Add one with `claude mcp add <name> -- npx -y <package>`, or in any other MCP client.', tops.mcp, seeAll('mcp', 'MCP servers'))}

${section('Subagents', 'Openly licensed collections. Save a file to `.claude/agents/` and it is ready.', tops.subagent, seeAll('subagent', 'subagents'))}

${section('Claude Code plugins', 'Plugin marketplaces. Add one with `/plugin marketplace add <repo>`, then `/plugin install <plugin>@<marketplace>`.', tops.plugin, seeAll('plugin', 'Claude Code plugins'))}

${section('Claude Code mods', 'Plugins whose hooks module changes Claude Code itself.', tops.mod, seeAll('mod', 'Claude Code mods'))}

${section('Bots', 'SOUL.md folders. In Orca: New bot → Import from another app. In Claude Code: `claude --append-system-prompt-file <folder>/SOUL.md`.', tops.bot, seeAll('bot', 'bots'))}

${section('AI agents', 'Agents you run yourself, for coding, support, SEO and more.', tops.runtime, seeAll('runtime', 'AI agents'))}

${section('Frameworks', 'Libraries and SDKs for building your own agents.', tops.framework, seeAll('framework', 'frameworks'))}

${section('Agent tools', 'Tools that run, route, sandbox or watch your agents without being one.', tops.tool, seeAll('tool', 'agent tools'))}

${section('AI builders', 'Build apps, workflows and agents with AI, on a canvas or from a prompt.', tops.builder, seeAll('builder', 'AI builders'))}

${section('Guides', 'Courses, tutorials, books and cheat sheets for working and building with AI.', tops.guide, seeAll('guide', 'guides'))}

${section('Paperclip agents', 'Companies with the most-starred source projects. Import an agent with `npx companies.sh add <company> --target existing --agents <role>`.', tops.role, seeAll('role', 'Paperclip agents'))}

${section('Paperclip adapters', 'The most downloaded on npm. Install one in Paperclip → Settings → Adapters.', tops.adapter, seeAll('adapter', 'adapters', '-downloads'))}

${section('Popular repos', 'The most-starred projects from GitHub\'s top 100 searches for AI Agents, Claude, Claude Code and Paperclip.', tops.project, seeAll('project', 'popular repos'))}

${count('orca') > 0 ? `[Browse all ${whole(count('orca'))} Orca plugins →](${SITE}?type=orca)\n\n` : ''}## How it works

A GitHub Action collects everything again every night and publishes the site. A merged suggestion is added within minutes. Several times a day it also refreshes stars, forks, open issues and the last push, and an open page picks them up on its own.

- **Found automatically:** repositories with at least ${whole(discovery.minStars)} stars that hold skills, Claude Code plugins and mods, or MCP servers, repositories with at least ${whole(agentSearch.minStars)} stars that have an agent topic or speak of AI agents in their name or description, guides to AI from the same number, the official MCP registry, GitHub's top 100 agent searches, npm for Paperclip adapters, and Orca's plugin catalogs.
- **Picked by hand:** well-known AI agents, frameworks, agent tools, AI builders, guides and subagent collections, in [\`data/\`](data).
- **Growth** comes from our own nightly star snapshots in [\`data/history.json\`](data/history.json). Where they do not reach back 30 days yet, the days before come from GitHub's own star history, which runs a little higher than our own counts.

<details>
<summary><b>Where each type comes from</b></summary>

- **Paperclip agents** come from Paperclip companies found on GitHub, each with a license file and import-tested every night in a throwaway Paperclip. The companies themselves are in [data/companies.json](https://t-ai-labs.github.io/awesome-agents/data/companies.json).
- **Subagents** come from openly licensed Claude Code collections in [\`data/collections.json\`](data/collections.json).
- **AI agents**, **agent tools**, **AI builders** and **frameworks** are picked by hand in [\`data/runtimes.json\`](data/runtimes.json), [\`data/tools.json\`](data/tools.json), [\`data/builders.json\`](data/builders.json) and [\`data/frameworks.json\`](data/frameworks.json). Every repository with at least ${whole(agentSearch.minStars)} stars and one of the topics in [\`data/agent-search.json\`](data/agent-search.json) joins on its own, unless it is a list or a prompt collection. So does one that is found by the words under \`agentWords\` in the same file and names AI agents, or an app such as Claude Code or Codex, at the start of its description. Its name and description decide which of these it is, and the same file corrects those they place wrongly. A repository that holds skills, plugins or MCP servers is listed here as well only if it is an agent, a tool, a builder, a framework or a guide itself. Topics such as \`low-code\` and \`workflow-automation\` add builders only.
- **Guides** are courses, tutorials, books, cheat sheets and example collections. Some are picked by hand in [\`data/guides.json\`](data/guides.json). The rest are found by the same topics and by the topics and words under \`guideTopics\` and \`guideWords\` in [\`data/agent-search.json\`](data/agent-search.json), from ${whole(agentSearch.minStars)} stars as well. Their name and description decide the format. Plain lists of links are left out.
- **Adapters** are found by searching npm for Paperclip adapters. Shared helper libraries and verbatim forks are left out.
- **Projects** are the top 100 results of the GitHub searches in [\`data/rankings.json\`](data/rankings.json).
- **Skills** and **Claude Code plugins** come from repositories with the GitHub topics in [\`data/skills.json\`](data/skills.json) or a skill in their name or description, from plugin marketplaces that mention Claude there, and from the top projects, that hold a \`SKILL.md\` or a \`.claude-plugin/marketplace.json\`. Repositories need ${whole(discovery.minStars)} stars, and each adds up to ${discovery.perRepo} skills and ${discovery.perRepo} plugins.
- **Claude Code mods** are plugins whose \`hooks/hooks.json\` names a hooks module. They are found like plugins, and also by the GitHub topics in [\`data/mods.json\`](data/mods.json) and by searching GitHub for such \`hooks.json\` files. Their repositories need ${whole(discovery.minStars)} stars as well. The mods listed by hand in the same file are added too, whatever their stars, with a screenshot or recording and what they may do.
- **Orca plugins** are every plugin in Orca's [official](https://github.com/stablyai/orca-plugins) and [community](https://github.com/stablyai/orca-community-plugins) catalogs, whatever their stars.
- **Bots** are folders with a \`SOUL.md\`, found by the GitHub code searches in [\`data/bots.json\`](data/bots.json) plus the repositories listed there, whatever their stars, and the templates built into Orca. A repository found once stays in [\`data/bots-found.json\`](data/bots-found.json) and is read again every night, because GitHub's code search misses many of them on some days. Orca imports OpenClaw, Hermes and OpenBot bots and any plain folder, so every bot is listed for Orca.
- **MCP servers** come from the [official MCP registry](https://registry.modelcontextprotocol.io) and from repositories with the GitHub topics in [\`data/mcp.json\`](data/mcp.json). Their repositories need ${whole(mcpConfig.minStars)} stars, and each adds up to ${mcpConfig.perRepo} servers. Registry repositories with fewer than half that many stars are checked once a week, so one that passes the bar can take up to a week to show up. The registry supplies the packages and hosted addresses the install commands are built from.
- **Descriptions** come from the projects themselves. Where that text is not in English, a fixed rule takes the English part of it, else the repository's description on GitHub, else the first fitting paragraph of its README. The texts of repositories with several entries follow the same rule. For AI agents, agent tools, frameworks, guides, popular repos and MCP servers that have none of these, we write one in [\`data/descriptions.json\`](data/descriptions.json).
- **Checks** read each plugin's hook scripts, a mod's hooks module, and its agent, skill and command files for calls to the internet and tracking links. Corrections by hand go in [\`data/checks.json\`](data/checks.json).
- **Activity** counts weekly commits on the default branch; **downloads** come from npm and PyPI.

"Runs in" is exact for roles, subagents, runtimes, adapters and plugins. MCP servers are listed for every agent here that speaks MCP. Skills follow the open Agent Skills format, so they are listed for every agent here that loads it. For tools and projects it is read from their description and topics.

</details>

A popular repository does not prove that an agent does good work, and nothing here is a security review: agents act with the access you give them, so read one before you use it.

## Suggest an agent

Missing something? **[Suggest it in an issue](${REPO}/issues/new?template=suggest-agent.yml)** with the repository, or open a pull request that adds it to one of the files in \`data/\`.

Two rules decide what is listed. Repositories with at least ${whole(discovery.minStars)} stars are found and added automatically. Everything suggested by hand is added whatever its size, as long as it fits one of the types. Orca plugins and bots are added whatever their stars.

## Star history

<a href="https://star-history.com/#${SLUG}&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=${SLUG}&type=Date&theme=dark">
    <img src="https://api.star-history.com/svg?repos=${SLUG}&type=Date" width="600" alt="Star history of ${SLUG}">
  </picture>
</a>

If Awesome Agents helped you find something, [give it a star](${REPO}): it is how others find the list.

## License

The code of this list is under the [MIT license](LICENSE). Names and descriptions belong to their authors and stay under their licenses; each entry links its source.

<sub>Updated ${date}.</sub>
`

writeFileSync('README.md', readme)
console.log('README.md written')
