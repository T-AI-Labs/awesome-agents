import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [agentsPath = 'results/agents.json', out = 'public'] = process.argv.slice(2)
const readJson = path => JSON.parse(readFileSync(path, 'utf8'))
const { generatedAt, repos, agents } = readJson(agentsPath)

// The site derives these commands from the entry's own fields, which keeps the download small.
const DERIVED_INSTALL = new Set(['role', 'subagent', 'skill', 'plugin', 'mod'])

const slim = agent => {
  const { install, packages, ...rest } = agent
  const kept = Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== null && value !== undefined && !(Array.isArray(value) && value.length === 0)))

  if (!DERIVED_INSTALL.has(agent.kind) && install?.length) kept.install = install
  if (packages?.npm || packages?.pypi) kept.packages = Object.fromEntries(Object.entries(packages).filter(([, value]) => value))

  return kept
}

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

const SITE = 'https://t-ai-labs.github.io/awesome-agents/'

writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE}</loc></url>\n</urlset>\n`)
console.log(`Site with ${agents.length} agents assembled in ${out}`)
