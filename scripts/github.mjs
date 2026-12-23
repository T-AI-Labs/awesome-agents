import { execFileSync } from 'node:child_process'

import yaml from 'js-yaml'

const token = process.env.GITHUB_TOKEN || execFileSync('gh', ['auth', 'token'], { encoding: 'utf8' }).trim()
const headers = { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' }

export const restBudget = { remaining: null, limit: null }

// A dropped connection or a connect timeout throws instead of returning a status, so it is retried here.
export const steadyFetch = async (url, options, attempt = 1) => {
  try {
    return await fetch(url, options)
  } catch (error) {
    if (attempt >= 4) throw error
    await new Promise(resolve => setTimeout(resolve, 2000 * attempt))

    return steadyFetch(url, options, attempt + 1)
  }
}

export const api = async (path, attempt = 1) => {
  const response = await steadyFetch(`https://api.github.com/${path}`, { headers })

  if (!path.startsWith('search/') && response.headers.has('x-ratelimit-remaining')) {
    restBudget.remaining = Number(response.headers.get('x-ratelimit-remaining'))
    restBudget.limit = Number(response.headers.get('x-ratelimit-limit'))
  }

  if (response.status >= 500 && attempt < 4) return api(path, attempt + 1)

  // Searches have a limit of their own per minute. Past it GitHub answers with 403 or 429 and names the wait or when the limit resets.
  if ((response.status === 429 || (response.status === 403 && path.startsWith('search/'))) && attempt < 4) {
    const untilReset = path.startsWith('search/') && response.headers.get('x-ratelimit-remaining') === '0' ? Math.max(1, Math.ceil(response.headers.get('x-ratelimit-reset') - Date.now() / 1000) + 1) : 60
    const seconds = Number(response.headers.get('retry-after')) || untilReset

    console.warn(`  GitHub asks to wait ${seconds} seconds before ${path.split('?')[0]}`)
    await new Promise(resolve => setTimeout(resolve, seconds * 1000))

    return api(path, attempt + 1)
  }

  if (response.status === 404 || response.status === 409) return null
  if (!response.ok) throw new Error(`GitHub ${path}: HTTP ${response.status}`)

  return response.json()
}

export const graphql = async (query, attempt = 1) => {
  const response = await steadyFetch('https://api.github.com/graphql', { method: 'POST', headers, body: JSON.stringify({ query }) })

  if (response.status >= 500 && attempt < 4) return graphql(query, attempt + 1)

  // Long runs of lookups trip GitHub's secondary rate limit, which clears after the wait it names.
  if ((response.status === 403 || response.status === 429) && attempt < 6) {
    await new Promise(resolve => setTimeout(resolve, Number(response.headers.get('retry-after') ?? 60) * 1000))

    return graphql(query, attempt + 1)
  }

  if (!response.ok) throw new Error(`GitHub GraphQL: HTTP ${response.status}`)

  const { data, errors } = await response.json()
  const fatal = (errors ?? []).filter(error => !['NOT_FOUND', 'FORBIDDEN'].includes(error.type) && !error.message?.includes('IP allow list'))

  // GitHub reports its own passing failures here too, with status 200.
  if (fatal.length > 0 && attempt < 4) {
    await new Promise(resolve => setTimeout(resolve, 10_000 * attempt))

    return graphql(query, attempt + 1)
  }

  if (fatal.length > 0) throw new Error(`GitHub GraphQL: ${fatal.map(error => error.message).join('; ')}`)

  return data
}

export const publicRepo = async repo => {
  const response = await steadyFetch(`https://api.github.com/repos/${repo}`, { headers: { accept: 'application/vnd.github+json' } })

  return response.ok ? response.json() : null
}

const rawUrl = (repo, commit, path) => `https://raw.githubusercontent.com/${repo}/${commit}/${path.split('/').map(encodeURIComponent).join('/')}`

export const raw = async (repo, commit, path, attempt = 1) => {
  const response = await steadyFetch(rawUrl(repo, commit, path))

  if (response.status === 429 && attempt < 6) {
    await new Promise(resolve => setTimeout(resolve, Math.max(Number(response.headers.get('retry-after')) * 1000 || 0, 10_000 * attempt)))

    return raw(repo, commit, path, attempt + 1)
  }

  if (response.status >= 500 && attempt < 4) return raw(repo, commit, path, attempt + 1)
  if (!response.ok) throw new Error(`${repo}/${path}: HTTP ${response.status}`)

  return response.text()
}

export { rawUrl }

export const each = async (items, work, parallel = 16) => {
  const results = new Array(items.length)
  let next = 0

  await Promise.all(Array.from({ length: parallel }, async () => {
    while (next < items.length) {
      const index = next++
      results[index] = await work(items[index])
    }
  }))

  return results
}

const FRONTMATTER = /^﻿?---\r?\n([\s\S]*?)\r?\n---\r?\n?/

export const split = source => {
  const match = FRONTMATTER.exec(source)

  if (match === null) return { meta: {}, body: source }

  try {
    return { meta: yaml.load(match[1]) ?? {}, body: source.slice(match[0].length) }
  } catch (error) {
    if (!(error instanceof yaml.YAMLException)) throw error

    return { meta: null, body: source.slice(match[0].length) }
  }
}

export const blobsAt = async (repo, commit) => {
  const answer = await api(`repos/${repo}/git/trees/${commit}?recursive=1`)

  if (answer === null || answer.truncated) return null

  return answer.tree.filter(entry => entry.type === 'blob').map(entry => entry.path)
}

const OPEN_LICENSES = new Set(['MIT', 'APACHE-2.0', 'BSD-2-CLAUSE', 'BSD-3-CLAUSE', 'ISC', '0BSD', 'UNLICENSE', 'CC0-1.0', 'CC-BY-4.0', 'CC-BY-SA-4.0'])

const ENGLISH_WORDS = /\b(the|and|of|for|with|that|from|to|an?|in|on|your|by|through|into|agents?|adapter|run|runs)\b/gi
const OTHER_WORDS = /\b(und|der|die|das|mit|für|von|ein|eine|para|com|uma|um|de|da|do|em|que|el|los|las|y|et|le|la|les|pour|des|une|ao|na|no|sob|por|adaptador|externo|seguro)\b/gi

export const isEnglish = text => {
  const letters = text.match(/\p{L}/gu) ?? []
  const latin = letters.filter(letter => /\p{Script=Latin}/u.test(letter)).length

  if (letters.length > 0 && latin / letters.length < 0.9) return false

  return (text.match(OTHER_WORDS) ?? []).length <= (text.match(ENGLISH_WORDS) ?? []).length
}

export const isOpen =license => typeof license === 'string' && OPEN_LICENSES.has(license.toUpperCase())
