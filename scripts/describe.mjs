import { readFileSync, writeFileSync } from 'node:fs'

const [agentsPath = 'results/agents.json'] = process.argv.slice(2)
const readJson = path => JSON.parse(readFileSync(path, 'utf8'))
const written = readJson('data/descriptions.json')
const data = readJson(agentsPath)
const unused = new Set(Object.keys(written))

for (const agent of data.agents) {
  if (!Object.hasOwn(written, agent.id)) continue

  Object.assign(agent, written[agent.id])
  unused.delete(agent.id)
}

writeFileSync(agentsPath, JSON.stringify(data))

console.log(`${Object.keys(written).length - unused.size} descriptions of our own used${unused.size > 0 ? `, no entry any more for ${[...unused].join(', ')}` : ''}`)
