import { readFileSync, writeFileSync } from 'node:fs'

import { bestEnglish, englishReadme, isNamedAfterRepo, needsEnglish } from './english.mjs'
import { each, graphql } from './github.mjs'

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
  const batches = Array.from({ length: Math.ceil(repos.length / BATCH) }, (_, index) => repos.slice(index * BATCH, (index + 1) * BATCH))

  await each(batches, async batch => {
    const found = await graphql(`{ ${batch.map((repo, index) => {
      const [owner, name] = repo.split('/')

      return `r${index}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { ${fields(repo)} }`
    }).join('\n')} }`)

    batch.forEach((repo, index) => answers.set(repo, found[`r${index}`]))
  }, 4)

  return answers
}

const file = path => `object(expression: ${JSON.stringify(`HEAD:${path}`)}) { ... on Blob { text } }`
const entriesOf = Map.groupBy(data.agents, agent => agent.repo)
const used = { own: 0, github: 0, readme: 0 }

const improve = (agent, github, readmes) => {
  const best = bestEnglish(agent, github, readmes)

  if (!best) return false

  agent.description = best.text
  used[best.source]++

  return true
}

const foreign = data.agents.filter(agent => !Object.hasOwn(written, agent.id) && needsEnglish(agent))
// GitHub describes the repository, so its words only fit an entry that has the repository to itself or is named after it, and a bot is one part of a project.
const lookedUp = foreign.filter(agent => !improve(agent) && agent.repo && agent.kind !== 'bot' && (entriesOf.get(agent.repo).length === 1 || isNamedAfterRepo(agent)))
const abouts = await ask([...new Set(lookedUp.map(agent => agent.repo))], () => 'description tree: object(expression: "HEAD:") { ... on Tree { entries { name } } }')
const readmesOf = new Map()

for (const [repo, about] of abouts) {
  const names = (about?.tree?.entries ?? []).map(entry => entry.name)

  readmesOf.set(repo, { main: names.find(name => /^readme\.(md|markdown)$/i.test(name)), english: names.find(name => /^readme[._-]?(en|eng|english|en[-_]us)\.(md|markdown)$/i.test(name)) })
}

const mains = await ask([...readmesOf].filter(([, names]) => names.main).map(([repo]) => repo), repo => file(readmesOf.get(repo).main))

for (const [repo, names] of readmesOf) names.english ??= englishReadme(mains.get(repo)?.object?.text ?? '')

const translations = await ask([...readmesOf].filter(([, names]) => names.english).map(([repo]) => repo), repo => file(readmesOf.get(repo).english))

for (const agent of lookedUp) improve(agent, abouts.get(agent.repo)?.description ?? '', [translations, mains].map(texts => texts.get(agent.repo)?.object?.text ?? ''))

writeFileSync(agentsPath, JSON.stringify(data))

console.log(`${Object.keys(written).length - unused.size} descriptions of our own used${unused.size > 0 ? `, no entry any more for ${[...unused].join(', ')}` : ''}`)
console.log(`${foreign.length} other descriptions are not in English: ${used.own} say it in English too, ${used.github} taken from GitHub, ${used.readme} from the README, ${foreign.length - used.own - used.github - used.readme} left as they are`)
