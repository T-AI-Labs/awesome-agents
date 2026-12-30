import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [site = 'public'] = process.argv.slice(2)
const fileOf = name => join(site, 'data', `${name}.json`)
const { repos, agents, ...rest } = JSON.parse(readFileSync(fileOf('agents'), 'utf8'))

const AGENT_TEXTS = ['description', 'file', 'install']
const REPO_TEXTS = ['about', 'topics', 'homepage']
const FIRST_ROWS = 60
const FEW = 3

const only = (item, keys) => Object.fromEntries(keys.filter(key => key in item).map(key => [key, item[key]]))
const without = (item, keys) => Object.fromEntries(Object.entries(item).filter(([key]) => !keys.includes(key)))
const mapValues = (object, change) => Object.fromEntries(Object.entries(object).map(([key, value]) => [key, change(value, key)]))

const freshness = agent => (agent.orca ? Date.parse(agent.orca.updated ?? 0) : repos[agent.repo]?.week?.gained ?? -Infinity)
const starsOf = agent => repos[agent.repo]?.stars ?? -1
const byDefault = (a, b) => (freshness(a) === freshness(b) ? starsOf(b) - starsOf(a) : freshness(b) - freshness(a))

// The rows a list opens with keep their texts, or they would grow under the reader when the second file arrives.
const describedAgents = new Set()
const describedRepos = new Set()

for (const kind of rest.kinds) {
  const rows = Map.groupBy(agents.filter(agent => agent.kind === kind.id).sort(byDefault), agent => (agent.orca ? agent.id : agent.repo ?? agent.id))

  for (const row of [...rows.values()].slice(0, FIRST_ROWS)) {
    describedRepos.add(row[0].repo)
    if (row.length <= FEW) for (const agent of row) describedAgents.add(agent.id)
  }
}

const list = {
  ...rest,
  repos: mapValues(repos, (repo, name) => without(repo, REPO_TEXTS.filter(key => key !== 'about' || !describedRepos.has(name)))),
  agents: agents.map(agent => without(agent, AGENT_TEXTS.filter(key => key !== 'description' || !describedAgents.has(agent.id)))),
}
const texts = {
  repos: mapValues(repos, repo => only(repo, REPO_TEXTS)),
  agents: Object.fromEntries(agents.map(agent => [agent.id, only(agent, AGENT_TEXTS)])),
}

writeFileSync(fileOf('list'), JSON.stringify(list))
writeFileSync(fileOf('texts'), JSON.stringify(texts))

console.log(`List of ${agents.length} entries split in ${site}/data, ${describedAgents.size} of them with their description in the first file`)
