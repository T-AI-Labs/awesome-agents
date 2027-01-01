import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

// Run once at the end of a year: node scripts/year.mjs <agents.json> <year>. The file stays as it is, so the review keeps its numbers.
const [agentsPath, year] = process.argv.slice(2)
const { generatedAt, repos, agents } = JSON.parse(readFileSync(agentsPath, 'utf8'))

const LEAST = 1000
const LEVELS = [LEAST, 10_000, 100_000]
const TOP = 20
const FEWEST = 40
const LANGUAGES = 8
// A repository can hold entries of several types and counts for the first of these.
const ORDER = ['runtime', 'builder', 'framework', 'tool', 'mcp', 'mod', 'plugin', 'skill', 'subagent', 'bot', 'role', 'adapter', 'guide', 'project', 'orca']
const BUNDLES = ['mod', 'plugin', 'skill', 'subagent', 'bot', 'role']

const entriesOf = Map.groupBy(agents.filter(agent => agent.repo), agent => agent.repo)
const projects = [...entriesOf]
  .filter(([name]) => repos[name]?.stars >= LEAST)
  .map(([name, entries]) => ({ name, ...repos[name], entry: entries.toSorted((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))[0] }))
  .sort((a, b) => b.stars - a.stars)
const isNew = project => project.created.startsWith(year)
const fresh = projects.filter(isNew)

const pick = ({ name, stars, created, about, entry }) => ({
  repo: name,
  stars,
  created: created.slice(0, 10),
  kind: entry.kind,
  id: entry.id,
  text: BUNDLES.includes(entry.kind) ? about ?? entry.description : entry.description,
})
const tally = (list, valueOf) => [...Map.groupBy(list, valueOf)].map(([value, group]) => [value, group.length, group.filter(isNew).length])

mkdirSync('data/years', { recursive: true })
writeFileSync(`data/years/${year}.json`, `${JSON.stringify({
  year: Number(year),
  taken: generatedAt,
  least: LEAST,
  levels: LEVELS.map(stars => [stars, projects.filter(project => project.stars >= stars).length, fresh.filter(project => project.stars >= stars).length]),
  years: tally(projects, project => Number(project.created.slice(0, 4))).map(([value, count]) => [value, count]).sort(([a], [b]) => a - b),
  kinds: tally(projects, project => project.entry.kind).filter(([, count]) => count >= FEWEST).sort((a, b) => b[2] / b[1] - a[2] / a[1]),
  languages: tally(fresh.filter(project => project.language), project => project.language).map(([value, count]) => [value, count]).sort((a, b) => b[1] - a[1]).slice(0, LANGUAGES),
  leaders: projects.slice(0, 10).map(pick),
  top: fresh.slice(0, TOP).map(pick),
  months: Array.from({ length: 12 }, (_, index) => {
    const born = fresh.filter(project => Number(project.created.slice(5, 7)) === index + 1)

    return { count: born.length, first: born[0] ? pick(born[0]) : null }
  }),
}, null, 2)}\n`)

console.log(`${fresh.length} of ${projects.length} projects are from ${year}, written to data/years/${year}.json`)
