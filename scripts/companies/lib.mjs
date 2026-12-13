import { readFileSync } from 'node:fs'

import yaml from 'js-yaml'

import { api, each, raw, rawUrl, steadyFetch } from '../github.mjs'

export const SOURCES = 'data/companies/sources.json'
export const FOUND = 'data/companies/found.json'

/// The categories of Paperclip companies; Paperclip Studio sorts its templates by the same ids.
export const CATEGORIES = new Set(['software', 'security', 'research', 'creative', 'business'])

export const readJson = path => JSON.parse(readFileSync(path, 'utf8'))

export const frontmatter = source => {
  const match = /^﻿?---\r?\n([\s\S]*?)\r?\n---/.exec(source)

  return match ? (yaml.load(match[1]) ?? {}) : {}
}

/// Every file of a commit with its size, or null when the tree is gone or too large to read at once.
export const treeAt = async (repo, commit) => {
  const answer = await api(`repos/${repo}/git/trees/${commit}?recursive=1`)

  if (answer === null || answer.truncated) return null

  return answer.tree.filter(entry => entry.type === 'blob')
}

export const rawBytes = async (repo, commit, path) => {
  const response = await steadyFetch(rawUrl(repo, commit, path))

  if (!response.ok) throw new Error(`${repo}/${path}: HTTP ${response.status}`)

  return Buffer.from(await response.arrayBuffer())
}

export const packagesIn =blobs => blobs.map(blob => /^(?:(.+)\/)?COMPANY\.md$/.exec(blob.path)).filter(Boolean).map(match => match[1] ?? '.')

// Licenses that clearly allow showing a package's texts here, given credit and a link to the license.
const OPEN_LICENSES = new Set(['MIT', 'APACHE-2.0', 'BSD-2-CLAUSE', 'BSD-3-CLAUSE', 'ISC', '0BSD', 'UNLICENSE', 'CC0-1.0', 'CC-BY-4.0', 'CC-BY-SA-4.0'])
const LICENSE_FILE = /^(licen[sc]e|copying)(\.[a-z]+)?$/i

export const licenseFileIn = (paths, path) => {
  const prefix = path === '.' ? '' : `${path}/`

  return paths.find(one => one.startsWith(prefix) && LICENSE_FILE.test(one.slice(prefix.length))) ?? paths.find(one => LICENSE_FILE.test(one)) ?? null
}

/// Why a package may not be listed, or null. `stated` is what its COMPANY.md says, `repository` the SPDX id GitHub reads from the LICENSE file of its repository.
export const licenseProblem = ({ stated, repository, proof }) => {
  const named = [stated, repository].filter(Boolean)
  const closed = named.find(one => !OPEN_LICENSES.has(one.toUpperCase()))

  if (named.length === 0) return 'no license'
  if (closed !== undefined) return `license ${closed} is not on the allowed list`
  // The scaffold for company packages fills in "license: MIT", so that line alone does not show the author chose it.
  if (!repository && !proof) return 'a license line but no license file'

  return null
}

const ENGLISH_WORDS = /\b(the|and|of|for|with|that|from|to|an?|in|on|your|by|through|into|company|agents?|team)\b/gi
const OTHER_WORDS = /\b(und|der|die|das|mit|für|von|ein|eine|para|com|uma|um|de|da|do|em|que|el|los|las|y|et|le|la|les|pour|des|une|ao|na|no|sob|por)\b/gi

/// A rough test that keeps out other scripts and descriptions built from another language's small words; a short text with neither counts as English.
export const isEnglish = text => {
  const letters = text.match(/\p{L}/gu) ?? []
  const latin = letters.filter(letter => /\p{Script=Latin}/u.test(letter)).length

  if (letters.length > 0 && latin / letters.length < 0.9) return false

  return (text.match(OTHER_WORDS) ?? []).length <= (text.match(ENGLISH_WORDS) ?? []).length
}

const CATEGORY_WORDS = [
  ['business', /\b(legal|law|litigation|finance|financial|accounting|venture|capital|marketing|seo|recruit|real.?estate|realty|e-?commerce|consult|customer|sales|people.op|agency|governance|advisory)/i],
  ['security', /\b(security|segurança|pentest|penetration|vulnerabilit|red.team|cyber|audit firm)/i],
  ['creative', /\b(game|video|youtube|podcast|film|music|creative|publishing|media|animation|comic)/i],
  ['software', /\b(software|engineer|engenharia|developer|devops|saas|code|coding|programming|full.?stack|web app|solver|dev\b|mvp)/i],
  ['research', /\b(research|scien|study|studies|academic|lab\b|intelligence)/i],
]

const categoryIn = text => CATEGORY_WORDS.find(([, words]) => words.test(text))?.[0]

/// A first guess from the words a company uses; data/companies/sources.json and found.json can correct it by hand.
export const categoryOf = (name, description) => categoryIn(name) ?? categoryIn(description) ?? 'business'

/// Every package this list knows of: the catalog at its newest commit, and what the search found at the commit it was found at.
export const listPackages = async () => {
  const packages = []

  for (const { repo, companies: known } of readJson(SOURCES)) {
    const { sha: commit } = await api(`repos/${repo}/commits/HEAD`)
    const paths = packagesIn(await treeAt(repo, commit))
    // The nightly run must not stop for a new catalog company, so it gets a guessed category until one is set in data/companies/sources.json.
    const guessed = await each(paths.filter(path => !CATEGORIES.has(known[path])), async path => {
      const company = frontmatter(await raw(repo, commit, `${path === '.' ? '' : `${path}/`}COMPANY.md`))
      const category = categoryOf(String(company.name ?? path), String(company.description ?? ''))

      console.warn(`${repo}/${path}: not in ${SOURCES}, listed under the guessed category ${category}`)

      return [path, category]
    })
    const categoryAt = new Map([...Object.entries(known), ...guessed])

    packages.push(...paths.map(path => ({ repo, path, commit, category: categoryAt.get(path), community: false })))
  }

  for (const { repo, path, commit, category } of readJson(FOUND)) {
    if (!CATEGORIES.has(category)) throw new Error(`${repo}/${path}: unknown category ${category}.`)

    packages.push({ repo, path, commit, category, community: true })
  }

  return packages
}

const orgOf = agents => {
  const nodes = new Map(agents.map(agent => [agent.slug, { ...agent, reports: [] }]))
  const roots = []

  for (const node of nodes.values()) {
    const boss = nodes.get(node.reportsTo)

    if (boss !== undefined && boss !== node) boss.reports.push(node)
    else roots.push(node)
  }

  return roots
}

const depthOf = node => 1 + Math.max(0, ...node.reports.map(depthOf))
const sizeOf = node => 1 + node.reports.reduce((sum, report) => sum + sizeOf(report), 0)

export const levelsOf = agents => Math.max(0, ...orgOf(agents).map(depthOf))
export const reachedBy = agents => orgOf(agents).reduce((sum, root) => sum + sizeOf(root), 0)

/// Where a package lies on GitHub, at the commit the list checked.
export const packageUrl = ({ repo, path, commit }) => `https://github.com/${repo}/tree/${commit}${path === '.' ? '' : `/${path}`}`
