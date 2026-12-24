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
const tally = () => ({ own: 0, github: 0, readme: 0 })
const used = tally()
const usedForRepos = tally()

const improve = (entry, github, readmes) => {
  const best = bestEnglish(entry, github, readmes)

  if (!best) return false

  if (entry.kind) entry.description = best.text
  else data.repos[entry.repo].about = best.text

  const counts = entry.kind ? used : usedForRepos

  counts[best.source]++

  return true
}

const isPlugin = ({ kind }) => kind === 'plugin' || kind === 'mod'
// The site shows the text of the only plugin in a repository as the repository's own.
const standsForRepo = agent => entriesOf.get(agent.repo).length === 1 || isNamedAfterRepo(agent) || (isPlugin(agent) && entriesOf.get(agent.repo).filter(isPlugin).length === 1)
const foreign = data.agents.filter(agent => !Object.hasOwn(written, agent.id) && needsEnglish(agent))
// GitHub describes the repository, so its words only fit an entry that stands for it, and a bot is one part of a project.
const lookedUp = foreign.filter(agent => !improve(agent) && agent.repo && agent.kind !== 'bot' && standsForRepo(agent))
// Only a repository with several entries has a card of its own that shows this text.
const foreignRepos = Object.entries(data.repos)
  .filter(([repo, { about }]) => about && entriesOf.get(repo)?.length > 1 && needsEnglish({ description: about }))
  .map(([repo, { about }]) => ({ repo, name: repo.split('/')[1], description: about }))

lookedUp.push(...foreignRepos.filter(repo => !improve(repo)))

const abouts = await ask([...new Set(lookedUp.map(entry => entry.repo))], () => 'description tree: object(expression: "HEAD:") { ... on Tree { entries { name } } }')
const readmesOf = new Map()

for (const [repo, about] of abouts) {
  const names = (about?.tree?.entries ?? []).map(entry => entry.name)

  readmesOf.set(repo, { main: names.find(name => /^readme\.(md|markdown)$/i.test(name)), english: names.find(name => /^readme[._-]?(en|eng|english|en[-_]us)\.(md|markdown)$/i.test(name)) })
}

const mains = await ask([...readmesOf].filter(([, names]) => names.main).map(([repo]) => repo), repo => file(readmesOf.get(repo).main))

for (const [repo, names] of readmesOf) names.english ??= englishReadme(mains.get(repo)?.object?.text ?? '')

const translations = await ask([...readmesOf].filter(([, names]) => names.english).map(([repo]) => repo), repo => file(readmesOf.get(repo).english))

for (const entry of lookedUp) improve(entry, abouts.get(entry.repo)?.description ?? '', [translations, mains].map(texts => texts.get(entry.repo)?.object?.text ?? ''))

writeFileSync(agentsPath, JSON.stringify(data))

console.log(`${Object.keys(written).length - unused.size} descriptions of our own used${unused.size > 0 ? `, no entry any more for ${[...unused].join(', ')}` : ''}`)

for (const [what, all, { own, github, readme }] of [['other descriptions', foreign, used], ['repository descriptions', foreignRepos, usedForRepos]]) {
  console.log(`${all.length} ${what} are not in English: ${own} say it in English too, ${github} taken from GitHub, ${readme} from the README, ${all.length - own - github - readme} left as they are`)
}
