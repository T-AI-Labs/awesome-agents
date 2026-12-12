import { readFileSync, writeFileSync } from 'node:fs'

const SITE = 'https://t-ai-labs.github.io/awesome-agents/'
const REPO = 'https://github.com/T-AI-Labs/awesome-agents'

const [agentsPath = 'results/agents.json'] = process.argv.slice(2)
const { generatedAt, repos, agents } = JSON.parse(readFileSync(agentsPath, 'utf8'))
const discovery = JSON.parse(readFileSync('data/skills.json', 'utf8'))
const mcpConfig = JSON.parse(readFileSync('data/mcp.json', 'utf8'))

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const cell = text => String(text ?? '').replaceAll('|', '\\|').replace(/\s+/g, ' ').trim()
const short = (text, max = 110) => (text.length > max ? `${text.slice(0, text.lastIndexOf(' ', max))}…` : text)
const starsOf = agent => repos[agent.repo]?.stars ?? -1
const growthOf = agent => {
  const growth = repos[agent.repo]?.growth

  return growth ? `+${compact.format(growth.gained)} in ${growth.days}d` : '–'
}
const dayOf = date => (date ? date.slice(0, 10) : '–')
const link = agent => (agent.repo ? `[${cell(agent.name)}](https://github.com/${agent.repo})` : `[${cell(agent.name)}](${agent.url})`)
const count = kind => agents.filter(agent => agent.kind === kind).length
const EXTENSIONS = new Set(['skill', 'plugin', 'mod', 'mcp', 'orca', 'bot'])
const agentCount = agents.filter(agent => !EXTENSIONS.has(agent.kind)).length

const HOST_LABELS = { 'claude-code': 'Claude Code', paperclip: 'Paperclip', codex: 'Codex', cursor: 'Cursor', 'gemini-cli': 'Gemini CLI', opencode: 'OpenCode', copilot: 'Copilot', openclaw: 'OpenClaw', hermes: 'Hermes', orca: 'Orca' }
const PAPERCLIP = { 'built-in': 'built-in adapter', community: 'community adapter', plugin: 'adapter plugin', company: 'as a company', import: 'import' }

const table = (header, rows) => [
  `| ${header.join(' | ')} |`,
  `| ${header.map((_, index) => (index === 0 || index > 1 && index < header.length - 2 ? '---:' : ':---')).join(' | ')} |`,
  ...rows.map(row => `| ${row.join(' | ')} |`),
].join('\n')

const byStars = kind => agents.filter(agent => agent.kind === kind).sort((a, b) => starsOf(b) - starsOf(a))

const runtimes = table(['#', 'Runtime', 'Stars', 'Growth', 'Downloads / 30d', 'Paperclip', 'Description', 'Last commit'], byStars('runtime').map((agent, index) => [
  index + 1, link(agent), compact.format(starsOf(agent)), growthOf(agent), agent.downloads ? compact.format(agent.downloads.last30) : '–',
  agent.paperclip ? PAPERCLIP[agent.paperclip.how] : '–', cell(short(agent.description)), dayOf(repos[agent.repo]?.pushed),
]))

const frameworks = table(['#', 'Framework', 'Stars', 'Growth', 'Downloads / 30d', 'Language', 'Description', 'Last commit'], byStars('framework').map((agent, index) => [
  index + 1, link(agent), compact.format(starsOf(agent)), growthOf(agent), agent.downloads ? compact.format(agent.downloads.last30) : '–',
  repos[agent.repo]?.language ?? '–', cell(short(agent.description)), dayOf(repos[agent.repo]?.pushed),
]))

const tools = table(['#', 'Tool', 'Stars', 'Growth', 'Downloads / 30d', 'Runs in', 'Description', 'Last commit'], byStars('tool').map((agent, index) => [
  index + 1, link(agent), compact.format(starsOf(agent)), growthOf(agent), agent.downloads ? compact.format(agent.downloads.last30) : '–',
  (agent.worksWith ?? []).map(host => HOST_LABELS[host]).join(', ') || '–', cell(short(agent.description)), dayOf(repos[agent.repo]?.pushed),
]))

const adapters = table(['#', 'Adapter', 'Package', 'Downloads / 30d', 'Description', 'Released'], agents
  .filter(agent => agent.kind === 'adapter')
  .sort((a, b) => (b.downloads?.last30 ?? 0) - (a.downloads?.last30 ?? 0))
  .slice(0, 20)
  .map((agent, index) => [index + 1, cell(agent.name), `[\`${agent.packages.npm}\`](${agent.url})`, compact.format(agent.downloads?.last30 ?? 0), cell(short(agent.description, 90)), dayOf(agent.published?.modified)]))

const projects = table(['#', 'Project', 'Stars', 'Forks', 'Language', 'Open issues', 'Runs in', 'Description', 'Last commit'], byStars('project').slice(0, 30).map((agent, index) => {
  const repo = repos[agent.repo] ?? {}

  return [index + 1, link(agent), compact.format(repo.stars ?? 0), compact.format(repo.forks ?? 0), repo.language ?? '–', compact.format(repo.issues ?? 0),
    (agent.worksWith ?? []).map(host => HOST_LABELS[host]).join(', ') || '–', cell(short(agent.description, 90)), dayOf(repo.pushed)]
}))

const collections = Object.values(Object.groupBy(agents.filter(agent => agent.kind === 'subagent'), agent => agent.repo))
  .sort((a, b) => starsOf(b[0]) - starsOf(a[0]))
  .map(group => `- [${group[0].from.name}](https://github.com/${group[0].repo}): ${group.length} subagents, ★ ${compact.format(starsOf(group[0]))}`)

const bySource = kind => Object.values(Object.groupBy(agents.filter(agent => agent.kind === kind), agent => agent.repo))
  .sort((a, b) => starsOf(b[0]) - starsOf(a[0]))

const skillSources = table(['#', 'Repository', 'Stars', 'Growth', 'Skills', 'For example', 'Last commit'], bySource('skill').slice(0, 30).map((group, index) => [
  index + 1, `[${cell(group[0].from.name)}](https://github.com/${group[0].repo})`, compact.format(starsOf(group[0])), growthOf(group[0]), group.length,
  cell(group.slice(0, 3).map(skill => skill.name).join(', ')), dayOf(repos[group[0].repo]?.pushed),
]))

const mods = byStars('mod').filter((mod, index, list) => list.findIndex(other => other.repo === mod.repo) === index).slice(0, 20)
  .map(mod => `- [${mod.name}](https://github.com/${mod.repo}): ${cell(mod.description)} · ★ ${compact.format(starsOf(mod))}`)
const marketplaces = bySource('plugin').slice(0, 20)
  .map(group => `- [${group[0].from.name}](https://github.com/${group[0].repo}): ${group.length} ${group.length === 1 ? 'plugin' : 'plugins'}, ★ ${compact.format(starsOf(group[0]))}`)

const RUNS = { remote: 'hosted', npm: 'npm', pypi: 'PyPI', oci: 'Docker', mcpb: 'bundle', cargo: 'Cargo', nuget: 'NuGet' }

const mcpServers = table(['#', 'MCP server', 'Stars', 'Growth', 'Downloads / 30d', 'Runs as', 'Description', 'Last commit'], byStars('mcp').filter((agent, index, list) => list.findIndex(one => one.repo === agent.repo) === index).slice(0, 30).map((agent, index) => [
  index + 1, link(agent), compact.format(starsOf(agent)), growthOf(agent), agent.downloads ? compact.format(agent.downloads.last30) : '–',
  (agent.runs ?? []).map(run => RUNS[run] ?? run).join(', ') || '–', cell(short(agent.description, 90)), dayOf(repos[agent.repo]?.pushed),
]))

const companies = Object.values(Object.groupBy(agents.filter(agent => agent.kind === 'role'), agent => agent.from.url))
  .sort((a, b) => starsOf(b[0]) - starsOf(a[0]) || b.length - a.length)
  .slice(0, 12)
  .map(group => `- [${group[0].from.name}](${group[0].from.url}): ${group.length} roles${starsOf(group[0]) >= 0 ? `, ★ ${compact.format(starsOf(group[0]))}` : ''}`)

const date = new Date(generatedAt).toLocaleDateString('en', { dateStyle: 'long' })

const readme = `<div align="center">

<a href="${SITE}"><img src="site/favicon.svg" width="72" height="72" alt=""></a>

# Awesome Agents

**Every AI agent, skill and plugin, ranked.**<br>
${agentCount.toLocaleString('en')} roles, subagents, runtimes, adapters, frameworks, tools and top projects, plus ${count('skill').toLocaleString('en')} skills, ${count('plugin').toLocaleString('en')} plugins, ${count('mod').toLocaleString('en')} mods, ${count('mcp').toLocaleString('en')} MCP servers, ${count('orca').toLocaleString('en')} Orca plugins and ${count('bot').toLocaleString('en')} bots, filterable by where they run and sorted by stars, growth and activity.

[![Agents](https://img.shields.io/badge/agents-${agentCount}-0f766e)](${SITE})
[![Skills](https://img.shields.io/badge/skills-${count('skill')}-a16207)](${SITE}?kind=skill)
[![Plugins](https://img.shields.io/badge/plugins-${count('plugin')}-4d7c0f)](${SITE}?kind=plugin)
[![Mods](https://img.shields.io/badge/mods-${count('mod')}-b91c1c)](${SITE}?kind=mod)
[![MCP servers](https://img.shields.io/badge/MCP_servers-${count('mcp')}-0e7490)](${SITE}?kind=mcp)
[![Orca plugins](https://img.shields.io/badge/Orca_plugins-${count('orca')}-a21caf)](${SITE}?kind=orca)
[![Bots](https://img.shields.io/badge/bots-${count('bot')}-c2410c)](${SITE}?kind=bot)
[![Updated nightly](https://img.shields.io/badge/updated-nightly-0f766e)](#how-it-works)
[![License: MIT](https://img.shields.io/badge/license-MIT-555)](LICENSE)

### [Browse all ${agentCount.toLocaleString('en')} agents →](${SITE}) &nbsp; [Browse skills, plugins, mods and MCP servers →](${SITE}?kind=skill)

[Runs in Claude Code](${SITE}?runs=claude-code) &nbsp;·&nbsp; [Runs in Paperclip](${SITE}?runs=paperclip) &nbsp;·&nbsp; [Runtimes](#runtimes) &nbsp;·&nbsp; [Adapters](#paperclip-adapters) &nbsp;·&nbsp; [Frameworks](#frameworks) &nbsp;·&nbsp; [Tools](#tools) &nbsp;·&nbsp; [Top projects](#top-projects) &nbsp;·&nbsp; [Skills](#skills) &nbsp;·&nbsp; [Plugins](#plugins) &nbsp;·&nbsp; [Mods](#mods) &nbsp;·&nbsp; [MCP servers](#mcp-servers)

</div>

## What is in here

| Category | Count | What it is | How you use it |
| :--- | ---: | :--- | :--- |
| [Roles](${SITE}?kind=role) | ${count('role')} | Agents with a job, from import-tested Paperclip companies | \`npx companies.sh add <company> --target existing --agents <role>\` |
| [Subagents](${SITE}?kind=subagent) | ${count('subagent')} | Specialist agent files for Claude Code | Save the file to \`.claude/agents/\` |
| [Runtimes](${SITE}?kind=runtime) | ${count('runtime')} | Coding CLIs and assistants you run | Install it; many run Paperclip employees through an adapter |
| [Adapters](${SITE}?kind=adapter) | ${count('adapter')} | Community plugins that bring more runtimes to Paperclip | Paperclip → Settings → Adapters → Install from npm |
| [Frameworks](${SITE}?kind=framework) | ${count('framework')} | Libraries for building your own agents | \`pip install\` or \`npm install\` |
| [Tools](${SITE}?kind=tool) | ${count('tool')} | Software that runs, hosts, routes or watches agents | Install it next to the agents you already use |
| [Projects](${SITE}?kind=project) | ${count('project')} | The top 100 GitHub repositories for AI Agents, Claude, Claude Code and Paperclip | Read the project |
| [Skills](${SITE}?kind=skill) | ${count('skill')} | Agent Skills folders that teach an agent one job, for Claude Code, Codex, Cursor and more | \`npx skills add <repo> --skill <name>\` |
| [Plugins](${SITE}?kind=plugin) | ${count('plugin')} | Claude Code plugins that bundle agents, skills, commands and hooks | \`/plugin marketplace add <repo>\`, then \`/plugin install <plugin>@<marketplace>\` |
| [Mods](${SITE}?kind=mod) | ${count('mod')} | Claude Code plugins with a hooks module that change Claude Code itself: panes, status lines, themes, commands | \`/plugin marketplace add <repo>\`, then \`/plugin install <mod>@<marketplace>\` |
| [MCP servers](${SITE}?kind=mcp) | ${count('mcp')} | Servers that give agents tools and data over the Model Context Protocol | \`claude mcp add <name> -- npx -y <package>\`, or the same server in any other MCP client |
| [Orca plugins](${SITE}?kind=orca) | ${count('orca')} | Themes, panels, commands and languages for the Orca agent IDE, from its official and community catalogs | Orca → Plugins, or the plugin's page on orca.dev |
| [Bots](${SITE}?kind=bot) | ${count('bot')} | Ready-made bots as SOUL.md folders from OpenClaw, Hermes and Orca collections, plus the templates built into Orca | Orca → New bot → Import from another app, or pick a template |

Every entry on the site has its command ready to copy.

## Runtimes

${runtimes}

## Paperclip adapters

The 20 most downloaded community adapters on npm. [See all ${count('adapter')} →](${SITE}?kind=adapter&sort=-downloads)

${adapters}

## Frameworks

${frameworks}

## Tools

Agent workspaces, gateways, sandboxes and observability: software around agents that is not an agent itself.

${tools}

## Top projects

The most-starred projects from GitHub's top 100 searches for AI Agents, Claude, Claude Code and Paperclip that are not listed above. [See all ${count('project')} →](${SITE}?kind=project&sort=-stars)

${projects}

## Skills

The repositories with the most-starred skills. [See all ${count('skill').toLocaleString('en')} skills →](${SITE}?kind=skill&sort=-stars)

${skillSources}

## Plugins

Claude Code plugin marketplaces with the most stars. The site marks plugins that send data, call the internet, carry tracking links or run hooks, and its Hide filter leaves them out. [See all ${count('plugin').toLocaleString('en')} plugins →](${SITE}?kind=plugin&sort=-stars)

${marketplaces.join('\n')}

## Mods

Claude Code plugins whose hooks module changes Claude Code itself, one per repository. [See all ${count('mod').toLocaleString('en')} mods →](${SITE}?kind=mod&sort=-stars)

${mods.join('\n')}

## MCP servers

The most-starred MCP servers, one per repository. [See all ${count('mcp').toLocaleString('en')} MCP servers →](${SITE}?kind=mcp&sort=-stars)

${mcpServers}

## Subagents and roles

**Claude Code subagent collections**

${collections.join('\n')}

**Paperclip companies with the most-starred source projects** ([all companies](https://t-ai-labs.github.io/awesome-paperclip-companies/))

${companies.join('\n')}

## How it works

A GitHub Action collects everything again every night and publishes the site. Every hour it also refreshes stars, forks, open issues and the last push.

- **Roles** come from the companies listed by [Awesome Paperclip Companies](https://t-ai-labs.github.io/awesome-paperclip-companies/), which import-tests each one.
- **Subagents** come from openly licensed Claude Code collections in [\`data/collections.json\`](data/collections.json).
- **Runtimes**, **frameworks** and **tools** are picked by hand in [\`data/runtimes.json\`](data/runtimes.json), [\`data/frameworks.json\`](data/frameworks.json) and [\`data/tools.json\`](data/tools.json).
- **Adapters** are found by searching npm for Paperclip adapters. Shared helper libraries and verbatim forks are left out.
- **Projects** are the top 100 results of the GitHub searches in [\`data/rankings.json\`](data/rankings.json).
- **Skills** and **plugins** come from repositories with the GitHub topics in [\`data/skills.json\`](data/skills.json), and from the top projects, that hold a \`SKILL.md\` or a \`.claude-plugin/marketplace.json\`. Repositories need ${discovery.minStars.toLocaleString('en')} stars, and each adds up to ${discovery.perRepo} skills and ${discovery.perRepo} plugins.
- **Mods** are plugins whose \`hooks/hooks.json\` names a hooks module. They are found like plugins, and also by the GitHub topics in [\`data/mods.json\`](data/mods.json) and by searching GitHub for such \`hooks.json\` files. Their repositories need ${discovery.minStars.toLocaleString('en')} stars as well. Every mod in the [Claude Code Mods Gallery](https://t-ai-labs.github.io/awesome-claude-code-mods/) is added too, with its recording, what it may do and its weekly test result.
- **Orca plugins** are every plugin in Orca's [official](https://github.com/stablyai/orca-plugins) and [community](https://github.com/stablyai/orca-community-plugins) catalogs, whatever their stars.
- **Bots** are folders with a \`SOUL.md\`, found by the GitHub code searches in [\`data/bots.json\`](data/bots.json) plus the repositories listed there, whatever their stars, and the templates built into Orca. Orca imports OpenClaw, Hermes and OpenBot bots and any plain folder, so every bot is listed for Orca.
- **MCP servers** come from the [official MCP registry](https://registry.modelcontextprotocol.io) and from repositories with the GitHub topics in [\`data/mcp.json\`](data/mcp.json). Their repositories need ${mcpConfig.minStars.toLocaleString('en')} stars, and each adds up to ${mcpConfig.perRepo} servers. Registry repositories with fewer than half that many stars are checked once a week, so one that passes the bar can take up to a week to show up. The registry supplies the packages and hosted addresses the install commands are built from.
- **Checks** read each plugin's hook scripts, a mod's hooks module, and its agent, skill and command files for calls to the internet and tracking links. Corrections by hand go in [\`data/checks.json\`](data/checks.json).
- **Growth** is measured from star snapshots kept in [\`data/history.json\`](data/history.json), because GitHub no longer shares when a star was given. **Activity** counts weekly commits on the default branch; **downloads** come from npm and PyPI.

"Runs in" is exact for roles, subagents, runtimes, adapters and plugins. MCP servers are listed for every agent here that speaks MCP. Skills follow the open Agent Skills format, so they are listed for every agent the skills CLI installs into. For tools and projects it is read from their description and topics.

## Suggest an agent

[Open an issue](${REPO}/issues/new?template=suggest-agent.yml) with the repository, or a pull request that adds it to one of the files in \`data/\`.

Two rules decide what is listed. Repositories with at least ${discovery.minStars.toLocaleString('en')} stars are found and added automatically. Everything suggested by hand is added whatever its size, as long as it fits one of the categories. Orca plugins and bots are added whatever their stars. The rankings sort it by stars, growth and activity, and the Stars filter on the site hides small projects if you prefer.

## License

The code of this list is under the [MIT license](LICENSE). Names and descriptions belong to their authors and stay under their licenses; each entry links its source.

<sub>Updated ${date}.</sub>
`

writeFileSync('README.md', readme)
console.log('README.md written')
