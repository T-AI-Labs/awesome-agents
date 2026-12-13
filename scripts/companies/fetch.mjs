import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

import yaml from 'js-yaml'

import { api, each, raw } from '../github.mjs'
import { frontmatter, isEnglish, levelsOf, licenseFileIn, licenseProblem, reachedBy, readJson, treeAt } from './lib.mjs'

const [checkPath = 'results/companies-check.json', outPath = 'results/companies.json'] = process.argv.slice(2)
const { checkedAt, paperclipVersion, packages } = readJson(checkPath)

// The catalog has no LICENSE file GitHub can read; its README grants the license instead.
const LICENSE_STATEMENTS = { 'paperclipai/companies': 'https://github.com/paperclipai/companies#license' }

class Unlistable extends Error {}

const text = value => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : null)
const agentSlug = reference => (typeof reference === 'string' ? (/([^/]+)\/AGENTS\.md$/.exec(reference)?.[1] ?? reference) : null)
const skillSlug = reference => (typeof reference === 'string' ? (/([^/]+)\/SKILL\.md$/.exec(reference)?.[1] ?? reference) : null)

// The same file copied into several companies gets the same key, so a page can list it once.
const keyOf = source => createHash('sha1').update(source.replace(/\r\n/g, '\n').trim()).digest('hex').slice(0, 10)

const SUMMARY = 280
const plainOf = markdown => markdown.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]+/g, '').replace(/\s+/g, ' ').trim()

// Agents rarely state a description, so the first paragraph of prose stands in for one.
const summaryOf = (stated, source) => {
  const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---/, '')
  const paragraph = text(stated) || body.split(/\r?\n\s*\r?\n/).map(block => block.trim()).find(block => block && !/^(#|```|\||-|\*|>|<|\d+\.)/.test(block))
  const plain = paragraph ? plainOf(paragraph) : ''
  const cut = plain.lastIndexOf(' ', SUMMARY)

  return plain.length <= SUMMARY ? plain : `${plain.slice(0, cut > SUMMARY / 2 ? cut : SUMMARY)}…`
}

const lenientFrontmatter = source => {
  try {
    return frontmatter(source)
  } catch (error) {
    if (error instanceof yaml.YAMLException) return {}
    throw error
  }
}

const licenseOf = repository => (repository?.license?.spdx_id && repository.license.spdx_id !== 'NOASSERTION' ? repository.license.spdx_id : null)

const repositories = new Map()

const repositoryOf = name => {
  if (!repositories.has(name)) repositories.set(name, api(`repos/${name}`))

  return repositories.get(name)
}

const trees = new Map()

const pathsOf = (repo, commit) => {
  const key = `${repo}@${commit}`

  if (!trees.has(key)) trees.set(key, treeAt(repo, commit).then(blobs => blobs?.map(blob => blob.path) ?? null))

  return trees.get(key)
}

// The catalog's short names read well in a URL; anywhere else the owner keeps two packages apart.
const idOf = ({ repo, path, community }) => {
  const [owner, name] = repo.split('/')
  const parts = !community ? [path] : path === '.' ? [owner, name] : [owner, path.split('/').at(-1)]

  return parts.join('-').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()
}

const readCompany = async pack => {
  const { repo, commit, path, category, community } = pack
  const blobs = await pathsOf(repo, commit)

  if (blobs === null) throw new Unlistable('the package is gone from its commit')

  const prefix = path === '.' ? '' : `${path}/`
  const inside = pattern => blobs.filter(blob => blob.startsWith(prefix) && pattern.test(blob.slice(prefix.length)))
  const folderOf = blob => blob.split('/').at(-2)

  const company = frontmatter(await raw(repo, commit, `${prefix}COMPANY.md`))
  const readme = blobs.includes(`${prefix}README.md`) ? await raw(repo, commit, `${prefix}README.md`) : ''
  const config = blobs.includes(`${prefix}.paperclip.yaml`) ? (yaml.load(await raw(repo, commit, `${prefix}.paperclip.yaml`)) ?? {}) : {}

  const read = await each(inside(/^agents\/[^/]+\/AGENTS\.md$/), async blob => {
    const file = await raw(repo, commit, blob)

    return { folder: folderOf(blob), agent: frontmatter(file), file }
  })
  // A reporting line can name an agent's slug as well as its folder, and the two can differ.
  const folders = new Map(read.flatMap(({ folder, agent }) => [[folder, folder], [text(agent.slug) ?? folder, folder]]))

  const agents = read.map(({ folder, agent, file }) => ({
    slug: folder,
    name: text(agent.name) ?? folder,
    title: text(agent.title),
    reportsTo: folders.get(agentSlug(agent.reportsTo)) ?? null,
    key: keyOf(file),
    description: summaryOf(agent.description, file),
    skills: (Array.isArray(agent.skills) ? agent.skills : []).map(skillSlug).filter(Boolean),
  }))

  // One broken skill file should not cost a company that imports fine.
  const skills = await each(inside(/^skills\/[^/]+\/SKILL\.md$/), async blob => {
    const file = await raw(repo, commit, blob)
    const skill = lenientFrontmatter(file)
    const slug = folderOf(blob)

    return { slug, name: text(skill.name) ?? slug, key: keyOf(file), description: summaryOf(skill.description, file) }
  })

  const teams = await each(inside(/^teams\/[^/]+\/TEAM\.md$/), async blob => {
    const team = frontmatter(await raw(repo, commit, blob))
    const slug = folderOf(blob)

    return { slug, name: text(team.name) ?? slug, members: Array.isArray(team.includes) ? team.includes.length : 0 }
  })

  const inputs = new Map()

  for (const agent of Object.values(config.agents ?? {})) {
    for (const [key, input] of Object.entries(agent?.inputs?.env ?? {})) inputs.set(key, inputs.get(key) || input?.requirement === 'required')
  }

  // A catalog package's README names the project it was generated from, e.g. "based on [gstack](https://github.com/garrytan/gstack)". A community package counts as its own project, or writing that line would borrow another project's stars.
  const named = community ? undefined : /based on \[[^\]]*\]\(https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?[/)]/i.exec(readme)?.[1]
  const source = (named && await repositoryOf(named)) ?? await repositoryOf(repo)
  const commits = await api(`repos/${repo}/commits?per_page=1&sha=${commit}${path === '.' ? '' : `&path=${encodeURIComponent(path)}`}`)
  const licenseFile = licenseFileIn(blobs, path)
  const licenseUrl = licenseFile ? `https://github.com/${repo}/blob/${commit}/${licenseFile}` : LICENSE_STATEMENTS[repo] ?? null
  const problem = licenseProblem({ stated: text(company.license), repository: (await repositoryOf(repo))?.license?.spdx_id, proof: licenseUrl }) ?? (named ? licenseProblem({ repository: source?.license?.spdx_id, proof: licenseUrl }) : null)

  if (problem !== null) throw new Unlistable(problem)
  if (!isEnglish(text(company.description) ?? '')) throw new Unlistable('description not in English')

  return {
    id: idOf(pack),
    name: text(company.name) ?? path,
    description: text(company.description) ?? '',
    category,
    community,
    repo,
    path,
    commit,
    license: text(company.license) ?? licenseOf(await repositoryOf(repo)),
    licenseUrl,
    authors: (Array.isArray(company.authors) ? company.authors : []).map(author => text(author?.name)).filter(Boolean),
    goals: (Array.isArray(company.goals) ? company.goals : []).map(text).filter(Boolean),
    inputs: [...inputs].map(([key, required]) => ({ key, required })).sort((a, b) => b.required - a.required || a.key.localeCompare(b.key)),
    source: source ? { repo: source.full_name, stars: source.stargazers_count, forks: source.forks_count, issues: source.open_issues_count, license: licenseOf(source), language: source.language ?? undefined, createdAt: source.created_at, pushedAt: source.pushed_at } : null,
    updatedAt: commits?.[0]?.commit?.committer?.date ?? null,
    checkWarnings: pack.warnings ?? 0,
    levels: levelsOf(agents),
    agents,
    teams,
    skills: skills.sort((a, b) => a.slug.localeCompare(b.slug)),
  }
}

const companies = []

for (const pack of packages.filter(one => one.ok)) {
  try {
    const company = await readCompany(pack)

    if (company.agents.length === 0) {
      console.warn(`${pack.repo}/${pack.path}: no agents, left out`)
      continue
    }

    const lost = company.agents.length - reachedBy(company.agents)

    if (lost > 0) console.warn(`${pack.repo}/${pack.path}: ${lost} agents report in a circle and miss the org chart`)

    companies.push(company)
  } catch (error) {
    if (error instanceof Unlistable) {
      console.warn(`${pack.repo}/${pack.path}: ${error.message}, left out`)
      continue
    }

    if (!(error instanceof yaml.YAMLException)) throw error
    console.warn(`${pack.repo}/${pack.path}: unreadable YAML, left out: ${error.reason}`)
  }
}

const ids = companies.map(company => company.id)
const twice = ids.filter((id, index) => ids.indexOf(id) !== index)

if (twice.length > 0) throw new Error(`Two companies share the id ${twice.join(', ')}.`)

mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, `${JSON.stringify({ fetchedAt: new Date().toISOString(), checkedAt, paperclipVersion, companies }, null, 1)}\n`)
console.log(`${companies.length} companies written to ${outPath}`)
