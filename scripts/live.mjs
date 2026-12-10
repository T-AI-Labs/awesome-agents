import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { graphql } from './github.mjs'

const [site = 'public'] = process.argv.slice(2)
const { repos } = JSON.parse(readFileSync(join(site, 'data', 'agents.json'), 'utf8'))
const names = Object.keys(repos)
const BATCH = 50
const fresh = {}

for (let start = 0; start < names.length; start += BATCH) {
  const batch = names.slice(start, start + BATCH)
  const data = await graphql(`{ ${batch.map((repo, index) => {
    const [owner, name] = repo.split('/')

    return `r${index}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { stargazerCount forkCount pushedAt issues(states: OPEN) { totalCount } }`
  }).join('\n')} }`)

  batch.forEach((repo, index) => {
    const answer = data[`r${index}`]

    if (answer) fresh[repo] = [answer.stargazerCount, answer.forkCount, answer.issues.totalCount, answer.pushedAt]
  })
}

writeFileSync(join(site, 'data', 'live.json'), JSON.stringify({ at: new Date().toISOString(), repos: fresh }))

console.log(`Live numbers for ${Object.keys(fresh).length} of ${names.length} repositories written to ${site}/data/live.json`)
