import { readFileSync, writeFileSync } from 'node:fs'

import { bestEnglish, englishReadme, needsEnglish, readmeText } from './english.mjs'
import { graphql } from './github.mjs'

const [agentsPath = 'results/agents.json'] = process.argv.slice(2)
const readJson = path => JSON.parse(readFileSync(path, 'utf8'))
const written = readJson('data/descriptions.json')
const data = readJson(agentsPath)
const unused = new Set(Object.keys(written))
const BATCH = 20

for (const agent of data.agents) {
  if (!Object.hasOwn(written, agent.id)) continue

  Object.assign(agent, written[agent.id])
  unused.delete(agent.id)
}

const ask = async (repos, fields) => {
  const answers = new Map()

  for (let start = 0; start < repos.length; start += BATCH) {
    const batch = repos.slice(start, start + BATCH)
    const found = await graphql(`{ ${batch.map((repo, index) => {
      const [owner, name] = repo.split('/')

      return `r${index}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { ${fields(repo)} }`
    }).join('\n')} }`)

    batch.forEach((repo, index) => answers.set(repo, found[`r${index}`]))
  }

  return answers
}

const file = path => `object(expression: ${JSON.stringify(`HEAD:${path}`)}) { ... on Blob { text } }`
const entriesOf = Map.groupBy(data.agents, agent => agent.repo)
const used = { own: 0, github: 0, readme: 0 }

const improve = (agent, github, readme) => {
  const best = bestEnglish(agent, github, readme)

  if (!best) return false

  agent.description = best.text
  used[best.source]++

  return true
}

const foreign = data.agents.filter(agent => !Object.hasOwn(written, agent.id) && needsEnglish(agent))
// GitHub describes the repository, so its words only fit an entry that has the repository to itself, and a bot is one part of a project.
const lookedUp = foreign.filter(agent => !improve(agent) && agent.repo && agent.kind !== 'bot' && entriesOf.get(agent.repo).length === 1)
const abouts = await ask(lookedUp.map(agent => agent.repo), () => `description english: ${file('README_EN.md')} readme: ${file('README.md')}`)
const linked = new Map()

for (const [repo, about] of abouts) {
  const path = englishReadme(about?.readme?.text ?? '')

  if (path && !about.english?.text && readmeText(about.readme.text) === '') linked.set(repo, path)
}

const translations = await ask([...linked.keys()], repo => `english: ${file(linked.get(repo))}`)

for (const agent of lookedUp) {
  const about = abouts.get(agent.repo)

  improve(agent, about?.description ?? '', about?.english?.text ?? translations.get(agent.repo)?.english?.text ?? about?.readme?.text ?? '')
}

writeFileSync(agentsPath, JSON.stringify(data))

console.log(`${Object.keys(written).length - unused.size} descriptions of our own used${unused.size > 0 ? `, no entry any more for ${[...unused].join(', ')}` : ''}`)
console.log(`${foreign.length} other descriptions are not in English: ${used.own} say it in English too, ${used.github} taken from GitHub, ${used.readme} from the README, ${foreign.length - used.own - used.github - used.readme} left as they are`)
