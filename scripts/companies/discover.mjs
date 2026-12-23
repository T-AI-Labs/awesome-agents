import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

import yaml from 'js-yaml'

import { api, each, raw } from '../github.mjs'
import { FOUND, SOURCES, categoryOf, frontmatter, isEnglish, licenseFileIn, licenseProblem, readJson, treeAt } from './lib.mjs'

const [reportPath = 'results/companies-discovered.json'] = process.argv.slice(2)
const QUERY = 'filename:COMPANY.md "agentcompanies/v1"'
const PAGES = 5
const MIN_AGENTS = 2

const catalogRepos = readJson(SOURCES).map(source => source.repo.toLowerCase())
const catalogSlugs = new Set(readJson(SOURCES).flatMap(source => Object.keys(source.companies)))
const known = existsSync(FOUND) ? readJson(FOUND) : []

const NOT_A_RELEASE = /(^|\/)(tests?|fixtures?|__misc__|samples?|examples?|worked-examples|exports?|backups?|temp|tmp|locales?|[^/]*\.bak)(\/|$)/i

const pause = ms => new Promise(resolve => setTimeout(resolve, ms))

const GIVE_UP_AT = Date.now() + 45 * 60_000

// The code search API allows 10 requests a minute, and in CI it refuses many of them although api() waits as long as GitHub asks.
const searchPage = async page => {
  await pause(6500)

  try {
    return await api(`search/code?q=${encodeURIComponent(QUERY)}&per_page=100&page=${page}`)
  } catch (error) {
    if (Date.now() > GIVE_UP_AT || !/HTTP (403|429)/.test(error.message)) throw error
    await pause(60_000)

    return searchPage(page)
  }
}

const search = async () => {
  const hits = []

  for (let page = 1; page <= PAGES; page++) {
    let answer

    // A later page lost to the limit keeps the pages before it; the night run, which rarely hits the limit, finds the rest.
    try {
      answer = await searchPage(page)
    } catch (error) {
      if (page === 1) throw error
      console.warn(`Stopped at page ${page}: ${error.message}`)
      break
    }

    const items = answer?.items ?? []

    hits.push(...items.map(item => ({ repo: item.repository.full_name, file: item.path })).filter(hit => /(^|\/)COMPANY\.md$/.test(hit.file)))
    if (items.length < 100) break
  }

  return [...new Map(hits.map(hit => [`${hit.repo}/${hit.file}`, { repo: hit.repo, path: hit.file.replace(/\/?COMPANY\.md$/, '') || '.' }])).values()]
}

const hits = await search()
const repos = new Map()
const repoOf = name => {
  if (!repos.has(name)) repos.set(name, (async () => {
    const repository = await api(`repos/${name}`)

    if (repository === null) return null

    const { sha: commit } = (await api(`repos/${name}/commits/HEAD`)) ?? {}

    return { repository, commit, blobs: commit ? await treeAt(name, commit) : null }
  })())

  return repos.get(name)
}

const judge = async ({ repo, path }) => {
  if (catalogRepos.includes(repo.toLowerCase())) return { repo, path, rejected: 'catalog' }
  if (NOT_A_RELEASE.test(path)) return { repo, path, rejected: 'test, example or backup folder' }

  const details = await repoOf(repo)

  if (details === null || details.blobs === null) return { repo, path, rejected: 'unreadable repository' }

  const { repository, commit, blobs } = details

  if (repository.fork) return { repo, path, rejected: 'fork' }
  if (repository.archived) return { repo, path, rejected: 'archived' }

  const prefix = path === '.' ? '' : `${path}/`
  const agents = blobs.filter(blob => blob.path.startsWith(prefix) && /^agents\/[^/]+\/AGENTS\.md$/.test(blob.path.slice(prefix.length))).length

  if (agents < MIN_AGENTS) return { repo, path, rejected: `fewer than ${MIN_AGENTS} agents` }

  let company

  try {
    company = frontmatter(await raw(repo, commit, `${prefix}COMPANY.md`))
  } catch (error) {
    if (!(error instanceof yaml.YAMLException)) throw error

    return { repo, path, rejected: 'unreadable COMPANY.md' }
  }

  const name = typeof company.name === 'string' ? company.name.trim() : ''
  const description = typeof company.description === 'string' ? company.description.trim() : ''
  const slug = typeof company.slug === 'string' ? company.slug : path.split('/').at(-1)
  const stated = typeof company.license === 'string' ? company.license.trim() : ''
  const license = stated || repository.license?.spdx_id || ''
  const problem = licenseProblem({ stated, repository: repository.license?.spdx_id, proof: licenseFileIn(blobs.map(blob => blob.path), path) })

  if (name === '' || description === '') return { repo, path, rejected: 'no name or description' }
  if (!isEnglish(description)) return { repo, path, rejected: 'description not in English' }
  if (catalogSlugs.has(slug)) return { repo, path, rejected: 'copy of a catalog company' }
  if (problem !== null) return { repo, path, rejected: problem }

  return { repo, path, commit, slug, name, description, license, agents, stars: repository.stargazers_count, category: categoryOf(name, description) }
}

const judged = await each(hits, judge, 8)
const candidates = judged.filter(one => !one.rejected).sort((a, b) => b.stars - a.stars || a.repo.localeCompare(b.repo))
const firstOf = new Map()
const unique = []

for (const candidate of candidates) {
  const key = candidate.name.toLowerCase()

  if (firstOf.has(key)) judged.push({ repo: candidate.repo, path: candidate.path, rejected: `same company as ${firstOf.get(key)}` })
  else {
    firstOf.set(key, `${candidate.repo}/${candidate.path}`)
    unique.push(candidate)
  }
}

// What is listed already stays as it is: its commit passed the check, and its category may be corrected by hand.
const seen = new Set(known.map(one => `${one.repo}/${one.path}`))
const added = unique.filter(one => !seen.has(`${one.repo}/${one.path}`))
const next = [...known, ...added.map(({ repo, path, commit, category }) => ({ repo, path, commit, category }))]
const rejected = judged.filter(one => one.rejected && !unique.includes(one))

writeFileSync(FOUND, `${JSON.stringify(next, null, 2)}\n`)
mkdirSync(dirname(reportPath), { recursive: true })
writeFileSync(reportPath, `${JSON.stringify({ candidates: unique, rejected }, null, 1)}\n`)

const reasons = {}

for (const { rejected: reason } of rejected) {
  const label = reason.startsWith('same company') ? 'same company as another' : reason
  reasons[label] = (reasons[label] ?? 0) + 1
}

console.log(`${hits.length} packages found, ${unique.length} candidates, ${added.length} new in ${FOUND}`)
console.log(reasons)
