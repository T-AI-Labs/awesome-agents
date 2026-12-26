import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { slim } from './slim.mjs'

const [agentsPath = 'results/agents.json', out = 'public'] = process.argv.slice(2)
const readJson = path => JSON.parse(readFileSync(path, 'utf8'))
const { generatedAt, repos, agents } = readJson(agentsPath)

rmSync(out, { recursive: true, force: true })
mkdirSync(join(out, 'data'), { recursive: true })
cpSync('site', out, { recursive: true })

writeFileSync(join(out, 'data', 'agents.json'), JSON.stringify({
  generatedAt,
  kinds: readJson('data/kinds.json'),
  categories: readJson('data/categories.json'),
  rankings: readJson('data/rankings.json').map(({ id, label }) => ({ id, label })),
  repos,
  agents: agents.map(slim),
}))

// Paperclip Studio reads this file for its templates; each company is pinned to the commit the import check passed.
cpSync('results/companies.json', join(out, 'data', 'companies.json'))

console.log(`Site with ${agents.length} agents assembled in ${out}`)
