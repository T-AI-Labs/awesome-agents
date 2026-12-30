import { GUIDE_FORMS, HOSTS, LICENSES, MOD_CATEGORIES, ORCA_SOURCES, ORCA_TYPES, STANDALONE, licenseKindOf, licensesOf } from './filters.js'
import { installOf, isPluginKind } from './install.js'
import { inText, kindHeading, kindPath, kindTitle } from './kinds.js'

const $ = id => document.getElementById(id)

const el = (tag, props = {}, ...children) => {
  const node = document.createElement(tag)

  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue
    if (key === 'class') node.className = value
    else if (key === 'style') node.style.cssText = value
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value)
    else node.setAttribute(key, value === true ? '' : value)
  }

  node.append(...children.flat(Infinity).filter(child => child !== null && child !== undefined && child !== false))

  return node
}

const ROOT = new URL('.', import.meta.url)

// Each type has its own address, and the app moves between them without loading a page, so links and files start at the root.
document.head.prepend(el('base', { href: ROOT.href }))
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]')

  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return

  event.preventDefault()
  location.hash = link.getAttribute('href')
})

const SVG = 'http://www.w3.org/2000/svg'

const svg = (tag, attributes = {}, ...children) => {
  const node = document.createElementNS(SVG, tag)

  for (const [key, value] of Object.entries(attributes)) if (value !== undefined) node.setAttribute(key, value)
  node.append(...children)

  return node
}

const DAY = 86_400_000
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const whole = new Intl.NumberFormat('en')
const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
const relativeShort = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'narrow' })
const shortDate = date => new Date(date).toLocaleDateString('en', { month: 'short', day: 'numeric' })
const longDate = date => new Date(date).toLocaleDateString('en', { dateStyle: 'medium' })
const daysSince = date => (Date.now() - new Date(date).getTime()) / DAY

const ageOf = (date, format = relative) => {
  const days = -Math.round(daysSince(date))

  if (days > -14) return format.format(days, 'day')
  if (days > -60) return format.format(Math.round(days / 7), 'week')
  if (days > -365) return format.format(Math.round(days / 30), 'month')

  return format.format(Math.round(days / 365), 'year')
}

const PLATFORMS = [...HOSTS, STANDALONE]
// A guide runs nowhere, so it only counts for the agents it is about.
const platformsOf = agent => (agent.worksWith?.length ? agent.worksWith : agent.kind === 'guide' ? [] : [STANDALONE.id])

const ADAPTER_LABELS = {
  claude_local: 'Claude Code',
  codex_local: 'Codex',
  cursor: 'Cursor',
  cursor_cloud: 'Cursor Cloud',
  gemini_local: 'Gemini CLI',
  grok_local: 'Grok Build',
  hermes_local: 'Hermes Agent',
  hermes_gateway: 'Hermes Gateway',
  kimi_local: 'Kimi Code CLI',
  openclaw_gateway: 'OpenClaw Gateway',
  opencode_local: 'OpenCode',
  pi_local: 'Pi',
}

const LANGUAGES = {
  TypeScript: '#3178c6', JavaScript: '#e8c53a', Python: '#3572a5', Rust: '#dea584', Go: '#00add8', Shell: '#89e051',
  'C#': '#178600', Java: '#b07219', 'C++': '#f34b7d', C: '#555555', Ruby: '#701516', PHP: '#4f5d95', Swift: '#f05138',
  Kotlin: '#a97bff', Dart: '#00b4ab', HTML: '#e34c26', CSS: '#663399', Vue: '#41b883', Svelte: '#ff3e00', MDX: '#fcb32c',
  'Jupyter Notebook': '#da5b0b', Lua: '#000080', Zig: '#ec915c', Elixir: '#6e4a7e', Nix: '#7e7eff',
}

const MOD_ACCESS = [
  { id: 'tokens', label: 'Spend tokens', fact: 'Spends tokens' },
  { id: 'network', label: 'Use the network', fact: 'Network' },
  { id: 'commands', label: 'Run commands', fact: 'Runs commands' },
  { id: 'files', label: 'Write files', fact: 'Writes files' },
]

const PAGE = 48
const STAR_STEPS = [10, 100, 1000, 10000, 100000, Infinity]
const UPDATED_STEPS = [0, 1, 7, 30, 90, 365, Infinity]
const GAINED_STEPS = [10, 100, 1000, 10000, Infinity]
const DEFAULTS = {
  kind: 'all', query: '', host: [], category: [], stars: [0, STAR_STEPS.length - 1], gained: [0, GAINED_STEPS.length - 1], gainedMonth: [0, GAINED_STEPS.length - 1], updated: [0, UPDATED_STEPS.length - 1], license: [], lang: [], privacy: [],
  kinds: [], orcaSource: [], orcaType: [], guideForm: [], botGroup: [], modCategory: [], modWhere: [], sort: 'trending-week', descending: true,
}
const state = { ...DEFAULTS, open: null }
let shown = PAGE
const remembered = key => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const remember = (key, value) => {
  try {
    localStorage.setItem(key, value)
  } catch {}
}
const VIEWS = ['cards', 'list', 'compact']
let view = 'list'

const liveFile = () => fetch('data/live.json', { cache: 'no-cache' }).then(response => (response.ok ? response.json() : null)).catch(() => null)
const textsFile = () => fetch('data/texts.json').then(response => (response.ok ? response.json() : null)).catch(() => null)
const [data, firstLive] = await Promise.all([fetch('data/list.json').then(response => response.json()), liveFile()]).catch(error => {
  document.documentElement.classList.remove('is-loading')
  throw error
})
// The texts are twice the size of the list, so they only start once it is here.
const firstTexts = textsFile()
let hasTexts = false

document.querySelector('.fallback')?.remove()

const { agents, repos, kinds, categories, rankings } = data
const kindOf = Object.fromEntries(kinds.map(kind => [kind.id, kind]))
// The Plugins tab lists the plugins of every app at once.
const KIND_SETS = {
  plugins: { id: 'plugins', label: 'Plugins', one: 'Plugin', hint: 'Plugins for every app in one list', description: 'Plugins for Claude Code, Orca and Paperclip, including Claude Code mods.', kinds: ['plugin', 'mod', 'orca', 'adapter'] },
}
Object.assign(kindOf, KIND_SETS)
// Popular repos is a catch-all, so it has no tab. A list from the browser cache can lack a type added since.
const TAB_KINDS = ['runtime', 'skill', 'mcp', 'plugins', 'bot', 'role', 'subagent', 'tool', 'builder', 'framework', 'guide'].filter(id => id in kindOf)
const kindsIn = id => KIND_SETS[id]?.kinds ?? [id]
const mainKindOf = id => Object.values(KIND_SETS).find(set => set.kinds.includes(id)) ?? kindOf[id]
const categoryOf = Object.fromEntries(categories.map(category => [category.id, category]))
const byId = new Map(agents.map(agent => [agent.id, agent]))
const byRepo = new Map()

for (const agent of agents) if (agent.repo) byRepo.set(agent.repo, [...(byRepo.get(agent.repo) ?? []), agent])

const initialsOf = name => {
  const words = name.match(/[\p{L}\p{N}]+/gu) ?? ['?']
  const meaningful = words.filter(word => !/^(of|the|and|for|a|an)$/i.test(word))
  const used = meaningful.length > 0 ? meaningful : words

  return (used.length > 1 ? used.slice(0, 2).map(word => Array.from(word)[0]) : Array.from(used[0]).slice(0, 2)).join('').toLocaleUpperCase('en')
}

const hashOf = text => Array.from(text).reduce((hash, letter) => (hash * 31 + letter.codePointAt(0)) >>> 0, 7)

const GENERIC = /^(chief|ceo|cto|coo|cfo|cmo|cpo|cro|vp|vice|head|director|founder|president|general manager|board|orchestrator)\b/i
const sum = list => list.reduce((total, value) => total + value, 0)

const installText = agent => installOf(agent).map(step => step.command).join('\n')


// Paths in checks are relative to the skill's repository or to the plugin's folder.
const checksRootOf = agent => (isPluginKind(agent.kind)
  ? agent.file.replace('/tree/', '/blob/').replace(/\/?$/, '/')
  : agent.file.replace(/(\/blob\/[^/]+\/).*$/, '$1'))

const groups = new Map()
const sourceOf = agent => `${agent.kind === 'bot' ? 'bot' : kindOf[agent.kind].group}|${agent.repo ?? agent.id}`

const deriveNumbers = agent => {
  const repo = agent.r

  agent.stars = repo?.stars ?? -1
  agent.forks = repo?.forks ?? -1
  agent.issues = repo?.issues ?? -1
  agent.allIssues = repo?.allIssues ?? -1
  agent.monthGain = repo?.growth?.gained ?? ''
  agent.weekGain = repo?.week?.gained ?? ''
  // Official Orca plugins share one repository, so each release date tells them apart.
  agent.updatedAt = agent.orca?.updated ?? repo?.pushed ?? agent.published?.modified ?? ''
}

const orcaTypeOf = agent => ORCA_TYPES.find(type => type.id === agent.orca?.types?.[0])
const guideFormOf = agent => GUIDE_FORMS.find(form => form.id === agent.guide?.form)
const modCategoryOf = agent => MOD_CATEGORIES.find(category => category.id === agent.gallery?.category)

const haystackOf = agent => agent.haystack ??= [
  agent.name, agent.title, agent.description, agent.from?.name, agent.repo, agent.registry, agent.packages?.npm, agent.packages?.pypi,
  kindOf[agent.kind]?.one, categoryOf[agent.category]?.label, agent.lang, ...(agent.r?.topics ?? []),
  agent.gallery?.tagline, modCategoryOf(agent)?.label, agent.bot?.group, guideFormOf(agent)?.label, guideFormOf(agent)?.one, ...(agent.orca?.types ?? []).map(id => ORCA_TYPES.find(type => type.id === id)?.label),
  ...(agent.worksWith ?? []).map(host => HOSTS.find(one => one.id === host)?.label),
].filter(Boolean).join(' ').toLowerCase()

for (const agent of agents) {
  const repo = repos[agent.repo] ?? null

  agent.r = repo
  deriveNumbers(agent)
  agent.lang = repo?.language ?? ''
  // Only the open issues are refreshed during the day, so the closed ones come from the nightly pair.
  agent.closedIssues = repo?.allIssues >= 0 ? repo.allIssues - repo.issues : -1
  agent.activity = repo?.commits ? sum(repo.commits) : -1
  agent.dl = agent.downloads?.last30 ?? -1
  agent.license ||= repo?.license
  agent.licenseKind ??= licenseKindOf(agent.license)
  agent.licenses = licensesOf(agent)
  agent.createdAt = repo?.created ?? agent.published?.created ?? ''

  const key = sourceOf(agent)

  if (!groups.has(key)) groups.set(key, [])
  groups.get(key).push(agent)
}

// One big project would otherwise fill the first pages, so Trending and Popular take the best-known agent of each project before the second.
for (const group of groups.values()) {
  const keys = new Map(group.map(agent => [agent, { generic: GENERIC.test(`${agent.name} ${agent.title ?? ''}`), hash: hashOf(agent.id) }]))

  group
    .sort((a, b) => keys.get(a).generic - keys.get(b).generic || keys.get(a).hash - keys.get(b).hash)
    .forEach((agent, index) => { agent.tier = index })
}

const SORTS = {
  trending: { label: 'Trending this month', hint: 'Most new stars, past month', value: agent => agent.monthGain, descending: true, tiered: true, signed: true },
  'trending-week': { label: 'Trending this week', hint: 'Most new stars, past week', value: agent => agent.weekGain, descending: true, tiered: true, signed: true },
  popular: { label: 'Popular', hint: 'Top lists first, then stars', compare: (a, b) => a.round - b.round || b.stars - a.stars || b.dl - a.dl },
  stars: { label: 'Most stars', hint: 'Stars on GitHub', value: agent => agent.stars, descending: true },
  downloads: { label: 'Most downloaded', hint: 'npm and PyPI, last 30 days', value: agent => agent.dl, descending: true },
  activity: { label: 'Most active', hint: 'Commits per week', value: agent => agent.activity, descending: true },
  forks: { label: 'Most forks', hint: 'Forks on GitHub', value: agent => agent.forks, descending: true },
  issues: { label: 'Most open issues', hint: 'Open issues on GitHub', value: agent => agent.issues, descending: true },
  closedIssues: { label: 'Most closed issues', hint: 'Closed issues on GitHub', value: agent => agent.closedIssues, descending: true },
  allIssues: { label: 'Most issues', hint: 'Open and closed on GitHub', value: agent => agent.allIssues, descending: true },
  updated: { label: 'Recently updated', hint: 'Last push or release', value: agent => agent.updatedAt || -1, descending: true },
  created: { label: 'Newest', hint: 'Newest repositories first', value: agent => agent.createdAt || -1, descending: true },
  name: { label: 'Name', hint: 'A to Z', value: agent => agent.name.toLowerCase(), descending: false },
}

const missing = (value, signed) => value === '' || (value === -1 && !signed)
const TRENDING = ['trending', 'trending-week']
const byMonth = () => state.sort === 'trending'

const sorter = () => {
  const sort = SORTS[state.sort]

  if (sort.compare) return sort.compare

  const direction = state.descending ? -1 : 1

  return (a, b) => {
    const [left, right] = [sort.value(a), sort.value(b)]

    if (sort.tiered && a.round !== b.round) return a.round - b.round
    if (missing(left, sort.signed) !== missing(right, sort.signed)) return missing(left, sort.signed) ? 1 : -1

    return (left < right ? -1 : left > right ? 1 : 0) * direction || b.stars - a.stars || a.name.localeCompare(b.name)
  }
}

const sendsData = agent => agent.checks?.calls.some(call => call.sends)
const callsOut = agent => agent.checks?.calls.length > 0
const tracks = agent => agent.checks?.tracking.length > 0

const orcaCan = capability => agent => Boolean(agent.orca?.capabilities?.includes(capability))
const modCan = access => agent => Boolean(agent.gallery?.access?.[access])
const PRIVACY = [
  { id: 'local', label: 'Runs on your machine', kinds: ['mcp'], test: agent => Boolean(agent.runs?.some(run => run !== 'remote')) },
  { id: 'hosted', label: 'Hosted only', kinds: ['mcp'], test: agent => agent.runs?.length === 1 && agent.runs[0] === 'remote' },
  { id: 'workspace', label: 'Reads your workspace', kinds: ['orca'], test: orcaCan('workspace:read') },
  { id: 'terminal', label: 'Reads the terminal', kinds: ['orca'], test: orcaCan('terminal:read') },
  { id: 'history', label: 'Reads agent history', kinds: ['orca'], test: orcaCan('history:read') },
  { id: 'secrets', label: 'Stores secrets', kinds: ['orca'], test: orcaCan('secrets:own') },
  { id: 'network', label: 'Uses the network', kinds: ['mod'], test: modCan('network') },
  { id: 'commands', label: 'Runs commands', kinds: ['mod'], test: modCan('commands') },
  { id: 'files', label: 'Writes files', kinds: ['mod'], test: modCan('files') },
  { id: 'tokens', label: 'Spends tokens', kinds: ['mod'], test: modCan('tokens') },
  { id: 'tracking', label: 'Tracking links', kinds: ['skill', 'plugin', 'mod'], test: tracks },
]
const PRIVACY_HINTS = {
  mcp: 'From the official MCP registry',
  orca: 'Permissions the plugin asks Orca for',
  mod: 'Checked when the mod was added; tracking links from our scan of the files',
  skill: 'From our scan of the files',
  plugin: 'From our scan of the files',
}
const privacyOf = kind => PRIVACY.filter(fact => fact.kinds.includes(kind))

const flagsOf = agent => [
  sendsData(agent) ? el('span', { class: 'flag bad', title: [`Hook sends data to ${agent.checks.calls.filter(call => call.sends).map(call => call.host).join(', ')}`, agent.checks.note].filter(Boolean).join('. ') }, 'Sends data') : null,
  callsOut(agent) && !sendsData(agent) ? el('span', { class: 'flag', title: `Hook calls ${agent.checks.calls.map(call => call.host).join(', ')}` }, 'Network') : null,
  tracks(agent) ? el('span', { class: 'flag', title: `Tracking links to ${agent.checks.tracking.map(link => link.host).join(', ')}` }, 'Tracking links') : null,
  agent.checks?.hooks && !callsOut(agent) ? el('span', { class: 'flag soft', title: 'Runs its own commands on Claude Code events' }, 'Hooks') : null,
]

// Several picks in one filter widen the list, picks in different filters narrow it.
const anyOf = (chosen, values) => chosen.length === 0 || [].concat(values ?? []).some(value => chosen.includes(value))

const newStars = value => ({
  steps: GAINED_STEPS,
  names: GAINED_STEPS.map(step => (step === Infinity ? '∞' : compact.format(step))),
  presets: [['Any', [0, 4]], ['100+', [1, 4]], ['1K+', [2, 4]], ['10K+', [3, 4]]],
  value,
})

const RANGES = {
  stars: {
    steps: STAR_STEPS,
    names: STAR_STEPS.map(step => (step === Infinity ? '∞' : compact.format(step))),
    presets: [['Any', [0, 5]], ['100+', [1, 5]], ['1K+', [2, 5]], ['10K+', [3, 5]], ['100K+', [4, 5]]],
    value: agent => agent.stars,
  },
  gained: newStars(agent => agent.r?.week?.gained ?? -1),
  gainedMonth: newStars(agent => agent.r?.growth?.gained ?? -1),
  updated: {
    steps: UPDATED_STEPS,
    ticks: ['Now', '1d', '1w', '1m', '3m', '1y', '∞'],
    names: ['now', '1 day', '1 week', '1 month', '3 months', '1 year', 'ever'],
    presets: [['Any time', [0, 6]], ['Past day', [0, 1]], ['Past week', [0, 2]], ['Past month', [0, 3]], ['Past 3 months', [0, 4]], ['Past year', [0, 5]], ['Over a year ago', [5, 6]]],
    value: agent => (agent.updatedAt ? Math.max(0, daysSince(agent.updatedAt)) : -1),
  },
}
const RANGE_KEYS = Object.keys(RANGES)
const fullRange = key => [0, RANGES[key].steps.length - 1]
const isFullRange = (key, range) => range[0] === 0 && range[1] === RANGES[key].steps.length - 1
// Entries below the first step or without a value (not on GitHub, never published) only show while the range is full.
const inRange = (key, agent, range) => {
  const { steps, value } = RANGES[key]
  const own = value(agent)

  return isFullRange(key, range) || (own >= steps[range[0]] && own < steps[range[1]])
}
const bucketOf = (key, agent) => {
  const { steps, value } = RANGES[key]
  const own = value(agent)

  return own < steps[0] ? null : steps.findLastIndex(step => own >= step)
}
const rangeLabel = (key, [from, to]) => {
  const { names } = RANGES[key]
  const last = RANGES[key].steps.length - 1

  if (key === 'stars') return to === last ? `${names[from]}+ stars` : `${names[from]}–${names[to]} stars`
  if (key !== 'updated') return `${to === last ? `${names[from]}+` : `${names[from]}–${names[to]}`} new stars this ${key === 'gained' ? 'week' : 'month'}`

  return from === 0 ? `Updated within ${names[to]}` : to === last ? `Updated over ${names[from]} ago` : `Updated ${names[from]}–${names[to]} ago`
}

const matches = (agent, filter, skip = []) => {
  const skips = [].concat(skip)

  if (!skips.includes('kind') && filter.kind !== 'all' && !kindsIn(filter.kind).includes(agent.kind)) return false
  if (!skips.includes('kinds') && filter.kinds.length > 0 && !filter.kinds.includes(mainKindOf(agent.kind).id)) return false
  if (!skips.includes('orcaSource') && filter.orcaSource.length > 0 && !(agent.orca && filter.orcaSource.includes(agent.orca.official ? 'official' : 'community'))) return false
  if (!skips.includes('orcaType') && filter.orcaType.length > 0 && !anyOf(filter.orcaType, agent.orca?.types)) return false
  if (!skips.includes('guideForm') && filter.guideForm.length > 0 && !anyOf(filter.guideForm, agent.guide?.form)) return false
  if (!skips.includes('botGroup') && filter.botGroup.length > 0 && !anyOf(filter.botGroup, agent.bot?.group)) return false
  if (!skips.includes('modCategory') && filter.modCategory.length > 0 && !anyOf(filter.modCategory, agent.gallery?.category)) return false
  if (!skips.includes('modWhere') && filter.modWhere.length > 0 && !anyOf(filter.modWhere, agent.gallery?.where)) return false
  if (!skips.includes('host') && !anyOf(filter.host, platformsOf(agent))) return false
  if (!skips.includes('category') && !anyOf(filter.category, agent.category)) return false
  if (!skips.includes('license') && !anyOf(filter.license, agent.licenses)) return false
  if (!skips.includes('lang') && !anyOf(filter.lang, agent.lang || null)) return false
  if (!skips.includes('privacy') && filter.privacy.length > 0 && !PRIVACY.some(fact => filter.privacy.includes(fact.id) && fact.test(agent))) return false
  if (RANGE_KEYS.some(key => !skips.includes(key) && !inRange(key, agent, filter[key]))) return false

  return filter.words.every(word => haystackOf(agent).includes(word))
}

const squash = text => text.toLowerCase().replace(/[^a-z0-9]/g, '')

// The lower, the better: each word costs little in the name, more in the description, and most where only a topic or a host matches.
const relevanceFor = words => {
  const starts = words.map(word => new RegExp(`(?<![\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'iu'))
  // One word may be a part of a name, such as flow in Langflow; among several words such a part is mostly chance.
  const part = words.length === 1 ? 1 : 3

  return agent => {
    if (squash(agent.name) === squash(words.join(''))) return -1

    const name = `${agent.name} ${agent.title ?? ''}`
    const description = agent.description ?? ''

    return sum(words.map((word, index) => {
      if (starts[index].test(name)) return 0
      if (starts[index].test(agent.repo ?? '')) return 1

      return Math.min(
        `${name} ${agent.repo ?? ''}`.toLowerCase().includes(word) ? part : 4,
        starts[index].test(description.slice(0, 120)) ? 2 : starts[index].test(description) ? 3 : 4)
    }))
  }
}

const SMALL_WORDS = new Set(['a', 'an', 'and', 'for', 'from', 'in', 'my', 'of', 'the', 'to', 'with'])
const wordsOf = query => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const telling = words.filter(word => !SMALL_WORDS.has(word))

  return telling.length > 0 ? telling : words
}

const filterOf = () => ({ ...state, words: wordsOf(state.query) })

const countBy = (skip, key) => {
  const filter = filterOf()
  const counts = new Map()

  for (const agent of agents) {
    if (!matches(agent, filter, skip)) continue
    for (const value of [].concat(key(agent) ?? [])) counts.set(value, (counts.get(value) ?? 0) + 1)
    counts.set('*', (counts.get('*') ?? 0) + 1)
  }

  return counts
}

const sparkline = (values, { width = 76, height = 24, title } = {}) => {
  const top = Math.max(...values, 1)
  const gap = 2
  const bar = (width - gap * (values.length - 1)) / values.length
  const chart = svg('svg', { class: 'spark', viewBox: `0 0 ${width} ${height}`, width, height, role: 'img', 'aria-label': title })

  values.forEach((value, index) => {
    const tall = value === 0 ? 2 : Math.max(3, (value / top) * height)

    chart.append(svg('rect', { x: (index * (bar + gap)).toFixed(2), y: (height - tall).toFixed(2), width: bar.toFixed(2), height: tall.toFixed(2), rx: 1.2, class: value === 0 ? 'zero' : undefined }))
  })

  return chart
}

// Drawing the list again moves its loaded images over, because a new image shows the initials first and starts a GIF from the beginning.
const loadedImages = new Map()
const imageKey = (place, src) => `${place} ${src}`
const reusable = (place, props) => loadedImages.get(imageKey(place, props.src))?.pop() ?? el('img', { alt: '', loading: 'lazy', decoding: 'async', ...props })

const keepImages = () => {
  for (const image of document.querySelectorAll('#rows img, #grid img')) {
    if (!image.complete || image.naturalWidth === 0) continue

    const key = imageKey(image.closest('.media') ? 'media' : 'avatar', image.getAttribute('src'))

    loadedImages.set(key, [...(loadedImages.get(key) ?? []), image])
  }
}

const seenImages = new Set()

const ownerImage = (repo, own) => {
  if (!own && !repo) return null

  const src = own ?? `https://github.com/${repo.split('/')[0]}.png?size=96`
  const seen = seenImages.has(src)

  return reusable('avatar', {
    src,
    class: seen ? 'is-loaded' : undefined,
    decoding: seen ? 'sync' : 'async',
    onload: event => {
      seenImages.add(src)
      event.target.classList.add('is-loaded')
    },
    onerror: event => event.target.remove(),
  })
}

const avatar = agent => el('span', { class: 'avatar', 'aria-hidden': 'true' }, initialsOf(agent.name), ownerImage(agent.repo, agent.avatar))
const hostChip = id => el('span', { class: 'host', style: `--h: var(--h-${id})` }, el('i'), HOSTS.find(host => host.id === id)?.label ?? id)
const none = (title = 'No data') => el('span', { class: 'none', title }, '—')

const fromLine = agent => {
  if (agent.kind === 'role') return [agent.title, agent.from.name].filter(Boolean).join(' · ')
  if (agent.kind === 'subagent') return `${agent.from.name} · ${agent.repo}`
  if (agent.kind === 'adapter') return agent.packages.npm
  if (agent.kind === 'skill') return [...new Set([agent.from.name, agent.repo])].join(' · ')
  if (isPluginKind(agent.kind)) return `${agent.from.name} marketplace · ${agent.repo}`
  if (agent.kind === 'mcp') return agent.registry ?? agent.repo
  if (agent.kind === 'orca') return `${agent.from.name} · ${orcaTypeOf(agent)?.one ?? 'Orca plugin'}`
  if (agent.kind === 'guide') return [guideFormOf(agent)?.one, agent.repo].filter(Boolean).join(' · ')
  if (agent.kind === 'bot') return [agent.bot?.group, agent.bot?.template ? 'Orca' : agent.repo].filter(Boolean).join(' · ')
  return agent.repo ?? ''
}

const downloadChange = downloads => (downloads.previous30 > 0 ? Math.round(((downloads.last30 - downloads.previous30) / downloads.previous30) * 100) : null)

const gainCell = (agent, gain) => {
  if (!gain) return none(agent.r ? `No star history yet for ${agent.repo}.` : 'Not on GitHub')

  return el('span', { class: 'growth', title: `${whole.format(gain.gained)} stars since ${longDate(gain.since)}` }, `${gain.gained >= 0 ? '+' : ''}${compact.format(gain.gained)}`)
}

// A narrow table has room for one of the two, so it keeps the one the list is sorted by.
const spareGain = () => (byMonth() ? 'week' : 'month')
const gainColumn = (id, sort, days, gainOf) => ({
  label: `This ${id}`,
  sort,
  num: true,
  title: `Stars gained in the past ${days} days`,
  cell: agent => el('td', { class: `num col-${id}${id === spareGain() ? ' spare' : ''}`, 'data-label': `This ${id}` }, gainCell(agent, gainOf(agent))),
})

const nameLink = agent => el('a', { class: 'agent-name', href: `?agent=${encodeURIComponent(agent.id)}`, 'data-open': agent.id }, agent.name)

const kindLabel = ({ one, label }, count) => (count === 1 ? one : label)

const lineCell = ({ name, note, title = note, flags, kind, count = 1 }) => el('td', { class: 'cell-line' },
  el('div', { class: 'line', title },
    el('span', { class: 'line-name' }, name, flags),
    el('span', { class: 'line-more' }, el('span', { class: 'line-kind' }, kindLabel(kindOf[kind], count)), el('span', { class: 'line-note' }, note))))

const agentLine = agent => lineCell({ name: nameLink(agent), note: agent.description || fromLine(agent), flags: flagsOf(agent), kind: agent.kind })

const kindCell = (kind, count = 1) => el('td', { class: 'col-kind', title: kindLabel(kindOf[kind], count) },
  el('span', { class: 'kind-exact' }, kindLabel(kindOf[kind], count)),
  el('span', { class: 'kind-main' }, kindLabel(state.kind === 'all' ? mainKindOf(kind) : kindOf[kind], count)))

const COLUMNS = {
  rank: { label: '#', static: true, cell: (agent, index) => el('td', { class: 'rank' }, String(index + 1)) },
  agent: {
    label: 'Agent',
    sort: 'name',
    cell: agent => el('td', { class: 'cell-agent' },
      el('div', { class: 'agent' },
        avatar(agent),
        el('div', {},
          el('div', { class: 'agent-head' },
            nameLink(agent),
            state.kind === 'all' || state.kind in KIND_SETS ? el('span', { class: 'kind-pill' }, kindOf[agent.kind].one) : null,
            flagsOf(agent)),
          el('div', { class: 'agent-from' }, fromLine(agent)),
          el('p', { class: 'agent-desc' }, agent.description),
          agent.worksWith?.length ? el('div', { class: 'hosts' }, agent.worksWith.map(hostChip)) : null))),
  },
  line: { label: 'Agent', sort: 'name', cell: agentLine },
  kind: { label: 'Type', static: true, cell: agent => kindCell(agent.kind) },
  stars: {
    label: 'Stars',
    sort: 'stars',
    num: true,
    title: 'GitHub stars of the repository. Paperclip agents, subagents, skills and plugins show the stars of the repository they come from.',
    cell: agent => el('td', { class: 'num', 'data-label': 'Stars', 'data-stars': agent.stars >= 0 ? agent.repo : undefined }, agent.stars >= 0 ? el('span', { title: `${whole.format(agent.stars)} stars on ${agent.repo}` }, compact.format(agent.stars)) : none('Not on GitHub')),
  },
  week: gainColumn('week', 'trending-week', 7, agent => agent.r?.week),
  month: gainColumn('month', 'trending', 30, agent => agent.r?.growth),
  downloads: {
    label: 'Downloads',
    sort: 'downloads',
    num: true,
    title: 'Downloads in the last 30 days on npm or PyPI, and the change against the 30 days before',
    cell: agent => {
      const downloads = agent.downloads
      const change = downloads ? downloadChange(downloads) : null

      return el('td', { class: 'num col-downloads', 'data-label': 'Downloads' }, downloads
        ? [el('span', { title: `${whole.format(downloads.last30)} downloads of ${downloads.registry === 'npm' ? agent.packages?.npm : agent.packages?.pypi} on ${downloads.registry} in the last 30 days` }, compact.format(downloads.last30)),
            el('span', { class: 'sub' }, el('span', { class: 'registry' }, downloads.registry), change !== null ? el('span', { class: change > 0 ? 'trend-up' : '' }, ` ${change > 0 ? '+' : ''}${change}%`) : null)]
        : none('No package on npm or PyPI'))
    },
  },
  activity: {
    label: 'Activity',
    sort: 'activity',
    num: true,
    title: 'Commits per week on the default branch over the last 12 weeks',
    cell: agent => el('td', { class: 'num col-activity', 'data-label': 'Activity' }, agent.r?.commits ? el('span', { title: `${whole.format(agent.activity)} commits in 12 weeks` }, sparkline(agent.r.commits, { title: `${agent.activity} commits in 12 weeks` })) : none()),
  },
  forks: { label: 'Forks', sort: 'forks', num: true, cell: agent => el('td', { class: 'num col-forks', 'data-label': 'Forks' }, agent.forks >= 0 ? compact.format(agent.forks) : none()) },
  issues: { label: 'Open issues', sort: 'issues', num: true, title: 'Open issues on GitHub', cell: agent => el('td', { class: 'num col-issues', 'data-label': 'Open issues' }, agent.issues >= 0 ? compact.format(agent.issues) : none()) },
  closedIssues: { label: 'Closed issues', sort: 'closedIssues', num: true, title: 'Closed issues on GitHub, counted every night', cell: agent => el('td', { class: 'num col-closedIssues', 'data-label': 'Closed issues' }, agent.closedIssues >= 0 ? compact.format(agent.closedIssues) : none()) },
  allIssues: { label: 'All issues', sort: 'allIssues', num: true, title: 'Open and closed issues on GitHub', cell: agent => el('td', { class: 'num col-allIssues', 'data-label': 'All issues' }, agent.allIssues >= 0 ? compact.format(agent.allIssues) : none()) },
  updated: { label: 'Updated', sort: 'updated', num: true, title: 'Last push to the repository, the last release on npm, or the last Orca catalog release', cell: agent => el('td', { class: 'num', 'data-label': 'Updated' }, agent.updatedAt ? el('span', { title: longDate(agent.updatedAt) }, ageOf(agent.updatedAt)) : none()) },
  age: { label: 'Updated', sort: 'updated', num: true, title: 'Last push to the repository, the last release on npm, or the last Orca catalog release', cell: agent => el('td', { class: 'num col-age' }, agent.updatedAt ? el('span', { title: longDate(agent.updatedAt) }, ageOf(agent.updatedAt, relativeShort)) : none()) },
  license: { label: 'License', static: true, cell: agent => el('td', { class: 'muted col-license', 'data-label': 'License', title: agent.license || undefined }, agent.license || none('No license found')) },
  topic: { label: 'Category', static: true, cell: agent => el('td', { class: 'muted col-topic', 'data-label': 'Category' }, categoryOf[agent.category]?.label ?? agent.category ?? none()) },
  created: { label: 'Created', sort: 'created', num: true, title: 'Creation of the repository, or the first release on npm', cell: agent => el('td', { class: 'num', 'data-label': 'Created' }, agent.createdAt ? el('span', { title: longDate(agent.createdAt) }, ageOf(agent.createdAt, view === 'compact' ? relativeShort : relative)) : none()) },
  guideForm: { label: 'Format', static: true, cell: agent => el('td', { class: 'muted col-guideForm', 'data-label': 'Format' }, guideFormOf(agent)?.one ?? none()) },
  orcaType: { label: 'Plugin type', static: true, cell: agent => el('td', { class: 'muted', 'data-label': 'Plugin type' }, orcaTypeOf(agent)?.one ?? none()) },
  orcaSource: { label: 'Source', static: true, cell: agent => el('td', { class: 'muted', 'data-label': 'Source' }, agent.orca?.official ? 'Official' : 'Community') },
}

const MCP_RUNS = { remote: 'Hosted', npm: 'npm', pypi: 'PyPI', oci: 'Docker', mcpb: 'Bundle', cargo: 'Cargo', nuget: 'NuGet' }

// Lowers a label for use inside a sentence without breaking acronyms such as MCP or names such as Claude Code.

const PACKAGED = new Set(['runtime', 'adapter', 'framework', 'tool', 'builder', 'mcp'])
const hasSort = (id, kind) => id !== 'downloads' || kind === 'all' || PACKAGED.has(kind)
const defaultColumns = kind => (kind === 'orca'
  ? ['stars', 'orcaType', 'orcaSource', 'updated']
  : [...(kind === 'guide' ? ['guideForm'] : []), 'stars', 'week', 'month', 'downloads', 'activity', 'forks', 'updated'].filter(id => hasSort(id, kind)))

const COMPACT_COLUMNS = new Set(['guideForm', 'stars', 'week', 'month', 'downloads', 'updated'])
const defaultsNow = () => (view === 'compact' ? ['kind', ...defaultColumns(state.kind).filter(id => COMPACT_COLUMNS.has(id))] : defaultColumns(state.kind))

const COLUMN_ORDER = ['kind', 'guideForm', 'stars', 'week', 'month', 'downloads', 'activity', 'forks', 'issues', 'closedIssues', 'allIssues', 'license', 'topic', 'orcaType', 'orcaSource', 'created', 'updated']
const COLUMN_KINDS = { guideForm: 'guide', orcaType: 'orca', orcaSource: 'orca' }
const columnExists = id => (id in COLUMN_KINDS ? state.kind === COLUMN_KINDS[id] : hasSort(id, state.kind))

const savedColumns = name => {
  try {
    const { order = [], on = {} } = JSON.parse(remembered(`columns-${name}`)) ?? {}

    return { order: order.filter(id => COLUMN_ORDER.includes(id)), on }
  } catch {
    return { order: [], on: {} }
  }
}
// The list and the compact view each keep their own columns. Only what the visitor changed is stored, so the rest follows the defaults of each tab.
const columnPicks = { list: savedColumns('list'), compact: savedColumns('compact') }

const columnOrder = () => [...columnPicks[view].order, ...COLUMN_ORDER.filter(id => !columnPicks[view].order.includes(id))].filter(columnExists)
const sortedColumn = () => COLUMN_ORDER.find(id => COLUMNS[id].sort === state.sort)
const isShown = id => id === sortedColumn() || (columnPicks[view].on[id] ?? defaultsNow().includes(id))
// A narrow window leaves out some default columns, and the menu shows what the table really has.
const isVisible = id => isShown(id) && $('head').querySelector(`[data-column="${id}"]`)?.offsetWidth > 0
const columnsNow = () => ['rank', view === 'compact' ? 'line' : 'agent', ...columnOrder().filter(isShown).map(id => (view === 'compact' && id === 'updated' ? 'age' : id))]
const columnIdOf = id => (id === 'age' ? 'updated' : id)
const COLUMN_NAMES = { week: 'New stars this week', month: 'New stars this month' }
const columnName = id => COLUMN_NAMES[id] ?? COLUMNS[id].label

const saveColumns = picks => {
  columnPicks[view] = picks
  remember(`columns-${view}`, JSON.stringify(picks))
  renderRows()
}

const placeColumn = (id, target, after) => {
  const picks = columnPicks[view]
  const order = [...picks.order, ...COLUMN_ORDER.filter(one => !picks.order.includes(one))].filter(one => one !== id)

  order.splice(order.indexOf(target) + (after ? 1 : 0), 0, id)
  saveColumns({ ...picks, order })
}

const dragToMove = (area, axis, place) => area.addEventListener('pointerdown', down => {
  const item = down.target.closest('[data-column]')

  if (!item || down.button !== 0) return

  const [at, start, size] = axis === 'x' ? ['clientX', 'left', 'width'] : ['clientY', 'top', 'height']
  let drop = null

  const clear = () => {
    for (const one of area.querySelectorAll('.drop-before, .drop-after')) one.classList.remove('drop-before', 'drop-after')
  }

  const move = event => {
    if (!drop && Math.abs(event[at] - down[at]) < 5) return

    if (!drop) {
      area.setPointerCapture(event.pointerId)
      item.classList.add('is-moving')
    }

    const items = [...area.querySelectorAll('[data-column]')].filter(one => one.offsetWidth > 0)
    const next = items.find(one => {
      const box = one.getBoundingClientRect()

      return event[at] < box[start] + box[size] / 2
    })

    drop = { target: next ?? items.at(-1), after: !next }
    clear()
    if (drop.target !== item) drop.target.classList.add(drop.after ? 'drop-after' : 'drop-before')
  }

  const end = event => {
    area.removeEventListener('pointermove', move)
    area.removeEventListener('pointerup', end)
    area.removeEventListener('pointercancel', end)
    clear()
    item.classList.remove('is-moving')
    if (!drop) return

    // The click that ends a drag would otherwise sort by the column or hide it.
    const swallow = click => click.stopPropagation()

    area.addEventListener('click', swallow, { capture: true, once: true })
    setTimeout(() => area.removeEventListener('click', swallow, { capture: true }))
    if (event.type === 'pointerup' && drop.target !== item) place(item.dataset.column, drop.target.dataset.column, drop.after)
  }

  area.addEventListener('pointermove', move)
  area.addEventListener('pointerup', end)
  area.addEventListener('pointercancel', end)
})

let columnsOpen = false

const showColumns = open => {
  columnsOpen = open
  renderColumns()
  if (open) $('columns-pick').querySelector('.column-menu button:enabled').focus()
}

const columnItem = (id, index, ids) => el('div', { class: 'column-item', 'data-column': id },
  el('span', { class: 'grip', 'aria-hidden': 'true' }),
  el('button', {
    class: 'facet-item',
    type: 'button',
    role: 'checkbox',
    'aria-checked': String(isVisible(id)),
    disabled: id === sortedColumn(),
    title: id === sortedColumn() ? 'Always shown while the list is sorted by it' : undefined,
    onclick: () => saveColumns({ ...columnPicks[view], on: { ...columnPicks[view].on, [id]: !isVisible(id) } }),
  }, el('span', { class: 'tick', 'aria-hidden': 'true' }), el('span', { class: 'facet-label' }, columnName(id))),
  el('button', { class: 'nudge', type: 'button', 'aria-label': `Move ${columnName(id)} up`, disabled: index === 0, onclick: () => placeColumn(id, ids[index - 1], false) }, '↑'),
  el('button', { class: 'nudge', type: 'button', 'aria-label': `Move ${columnName(id)} down`, disabled: index === ids.length - 1, onclick: () => placeColumn(id, ids[index + 1], true) }, '↓'))

const renderColumns = () => {
  const { order, on } = columnPicks[view] ?? { order: [], on: {} }

  $('columns-pick').hidden = view === 'cards'
  $('columns').setAttribute('aria-expanded', String(columnsOpen))
  $('columns-pick').querySelector('.column-menu')?.remove()
  if (!columnsOpen || view === 'cards') return

  const items = el('div', { class: 'column-items' }, columnOrder().map(columnItem))

  dragToMove(items, 'y', placeColumn)
  $('columns-pick').append(el('div', { class: 'column-menu', role: 'group', 'aria-label': 'Columns' },
    el('p', { class: 'facet-note' }, 'Tick to show, drag to move.'),
    items,
    order.length > 0 || Object.keys(on).length > 0 ? el('button', { class: 'text-button', type: 'button', onclick: () => saveColumns({ order: [], on: {} }) }, 'Reset to default') : null))
}

// Orca plugins rarely have stars, so a fresh release says more about them than a ranking by stars.
const UNRANKED = new Set(['orca'])

const sortBy = id => {
  const sort = SORTS[id]

  state.descending = state.sort === id ? !state.descending : Boolean(sort.descending)
  state.sort = id
  shown = PAGE
  render()
}

const renderHead = columns => {
  $('head').replaceChildren(...columns.map(id => {
    const column = COLUMNS[id]
    const classes = [column.num ? 'num' : '', `col-${id}`, id === spareGain() ? 'spare' : ''].filter(Boolean).join(' ')

    const movable = id === 'rank' || id === 'agent' || id === 'line' ? undefined : columnIdOf(id)

    if (column.static) return el('th', { scope: 'col', class: `${classes} static`, 'data-column': movable }, column.label)

    const active = state.sort === column.sort

    return el('th', { scope: 'col', class: classes, title: column.title, 'data-column': movable, 'aria-sort': active ? (state.descending ? 'descending' : 'ascending') : undefined },
      el('button', { type: 'button', onclick: () => sortBy(column.sort) }, column.label, el('span', { class: 'arrow', 'aria-hidden': 'true' }, active ? (state.descending ? '↓' : '↑') : '')))
  }))
}

const changed = () => {
  shown = PAGE
  render()
}

const toggle = (key, id) => {
  state[key] = state[key].includes(id) ? state[key].filter(one => one !== id) : [...state[key], id]
  changed()
}

const KIND_FILTERS = { all: ['kinds'], orca: ['orcaSource', 'orcaType'], guide: ['guideForm'], bot: ['botGroup'], mod: ['modCategory', 'modWhere'] }

const setKind = id => {
  state.kind = id
  state.privacy = []
  for (const [kind, keys] of Object.entries(KIND_FILTERS)) if (kind !== id) for (const key of keys) state[key] = []
  if (!hasSort(state.sort, id)) state.sort = DEFAULTS.sort
  if (UNRANKED.has(id) && ['popular', ...TRENDING].includes(state.sort)) {
    state.sort = 'updated'
    state.descending = true
  }
  changed()
}

// One picked type opens its own list with its own filters, several stay together in All.
const pickKinds = ids => {
  if (ids.length === 1) setKind(ids[0])
  else if (state.kind !== 'all') {
    state.kinds = ids
    setKind('all')
  } else {
    state.kinds = ids
    changed()
  }
}

const openFacets = new Set()
const shutFacets = new Set(['license', 'lang', 'privacy'])
const FACET_LIMIT = 6

const facetItem = ({ checked, label, count, onclick, mark, radio, keep, title, nested }) => el('button', {
  class: nested ? 'facet-item is-nested' : 'facet-item',
  type: 'button',
  role: radio ? 'radio' : 'checkbox',
  'aria-checked': String(checked),
  title,
  disabled: !checked && !count && !keep,
  onclick,
}, el('span', { class: radio ? 'tick radio' : 'tick', 'aria-hidden': 'true' }), mark ?? null, el('span', { class: 'facet-label' }, label), el('small', {}, whole.format(count ?? 0)))

const facetHead = (id, title, shut, clear) => el('h3', { id: `facet-${id}` },
  el('button', {
    type: 'button',
    'aria-expanded': String(!shut),
    onclick: () => {
      if (shutFacets.has(id)) shutFacets.delete(id)
      else shutFacets.add(id)
      renderFacets()
    },
  }, el('span', { class: 'chevron', 'aria-hidden': 'true' }), title),
  clear ? el('button', { class: 'facet-clear', type: 'button', 'aria-label': `Clear ${title}`, onclick: clear }, 'Clear') : null)

const holderKey = holder => holder.dataset.id ?? holder.dataset.bundle ?? holder.dataset.column ?? holder.querySelector('[id]')?.id
const controlsIn = node => [...node.querySelectorAll('a, button, input')]
const labelOf = control => control.id || (control.querySelector('.facet-label')?.textContent ?? (control.matches('.facet-more') ? control.dataset.all ?? 'more' : null))

// Drawing again replaces the button in use, so the same button in the new drawing takes over its focus.
const keepFocus = draw => {
  const focused = document.activeElement
  const area = focused?.closest('#facet-list, #type-tabs, #type-sub, #head, #rows, #grid, #columns-pick, #drawer')

  if (!area) return draw()

  const holders = '[data-id], [data-bundle], [data-column], .facet'
  const holder = focused.closest(holders)
  const key = holder && holderKey(holder)
  const label = labelOf(focused)
  const index = controlsIn(holder ?? area).indexOf(focused)

  draw()

  const redrawn = holder ? [...area.querySelectorAll(holders)].find(one => holderKey(one) === key) : area
  const controls = redrawn ? controlsIn(redrawn) : []
  const next = label ? controls.find(control => labelOf(control) === label) : controls[index]

  next?.focus({ preventScroll: true })
}

const facetSection = (id, title, items, { radio = false, keepEmpty = false, hint, limit = FACET_LIMIT, clear, active: picked } = {}) => {
  const visible = items.filter(item => item.heading || keepEmpty || item.keep || item.checked || item.count > 0)

  if (visible.filter(item => !item.heading).length === 0) return null

  const active = picked ?? visible.some(item => item.checked && !item.keep)
  const shut = shutFacets.has(id) && !active
  const open = openFacets.has(id) || visible.length <= limit + 2
  const listed = open ? visible : visible.filter((item, index) => index < limit || item.checked)

  return el('section', { class: `facet${shut ? ' is-shut' : ''}` },
    facetHead(id, title, shut, active ? clear ?? (() => { state[id] = []; changed() }) : null),
    shut ? null : [
      hint ? el('p', { class: 'facet-hint' }, hint) : null,
      el('div', { class: 'facet-items', role: radio ? 'radiogroup' : 'group', 'aria-labelledby': `facet-${id}` }, listed.map(item => (item.heading ? el('p', { class: 'facet-sub' }, item.heading) : facetItem({ radio, ...item })))),
      visible.length > limit + 2 ? el('button', {
        class: 'facet-more',
        type: 'button',
        'aria-expanded': String(open),
        onclick: () => {
          if (open) openFacets.delete(id)
          else openFacets.add(id)
          renderFacets()
        },
      }, open ? 'See fewer' : `See all ${visible.filter(item => !item.heading).length}`) : null,
    ])
}

const rangeSection = (key, title) => {
  const { steps, names, ticks = names } = RANGES[key]
  const last = steps.length - 1
  const buckets = countBy(key, agent => bucketOf(key, agent))
  const countOf = range => (isFullRange(key, range) ? buckets.get('*') ?? 0 : steps.slice(range[0], range[1]).reduce((sum, step, index) => sum + (buckets.get(range[0] + index) ?? 0), 0))
  const shut = shutFacets.has(key) && isFullRange(key, state[key])
  const readout = el('span', { class: 'range-label' })
  const count = el('small', {})
  const box = el('div', { class: 'range' })
  const show = range => {
    readout.textContent = isFullRange(key, range) ? 'Any' : rangeLabel(key, range)
    count.textContent = whole.format(countOf(range))
    box.style.setProperty('--from', String(range[0] / last))
    box.style.setProperty('--to', String(range[1] / last))
  }
  const current = () => [Number(from.value), Number(to.value)]
  const thumb = (end, value) => el('input', {
    type: 'range',
    id: `range-${key}-${end}`,
    min: '0',
    max: String(last),
    step: '1',
    value: String(value),
    'aria-label': `${title} ${end}`,
    'aria-valuetext': names[value],
    oninput: event => {
      const [low, high] = current()

      if (low >= high) event.target.value = String(end === 'from' ? high - 1 : low + 1)
      event.target.setAttribute('aria-valuetext', names[Number(event.target.value)])
      show(current())
    },
    onchange: () => {
      state[key] = current()
      changed()
    },
  })
  const from = thumb('from', state[key][0])
  const to = thumb('to', state[key][1])

  box.append(el('div', { class: 'range-track', 'aria-hidden': 'true' }), from, to,
    el('div', { class: 'range-ticks', 'aria-hidden': 'true' }, ticks.map((tick, index) => el('span', { style: `--at: ${index / last}` }, tick))))
  show(state[key])
  const presets = RANGES[key].presets.map(([label, range]) => {
    const checked = state[key][0] === range[0] && state[key][1] === range[1]
    const any = isFullRange(key, range)

    return facetItem({ label, radio: true, checked, keep: any, count: countOf(range), onclick: () => { state[key] = checked && !any ? fullRange(key) : range; changed() } })
  })

  return el('section', { class: `facet${shut ? ' is-shut' : ''}` },
    facetHead(key, title, shut, isFullRange(key, state[key]) ? null : () => { state[key] = fullRange(key); changed() }),
    shut ? null : [
      el('div', { class: 'facet-items', role: 'radiogroup', 'aria-labelledby': `facet-${key}` }, presets),
      el('div', { class: 'range-facet', role: 'group', 'aria-label': `${title} range` }, el('p', { class: 'range-head' }, el('span', { class: 'range-name' }, 'Range'), readout, count), box),
    ])
}

const byCount = (a, b) => (b.count ?? 0) - (a.count ?? 0)

const PICKED_KINDS = [...TAB_KINDS, 'project']
const PLUGIN_APPS = [['plugins', 'All apps'], ['plugin', 'Claude Code'], ['mod', 'Claude Code mods'], ['orca', 'Orca'], ['adapter', 'Paperclip']]
const pickedKinds = () => (state.kind === 'all' ? state.kinds : [mainKindOf(state.kind).id])

// Another type drops the filters that only this one has, so its number leaves them out too.
const countKinds = () => countBy(['kind', 'kinds', ...(state.kind === 'all' ? [] : ['privacy', ...KIND_FILTERS[state.kind] ?? []])], agent => agent.kind)

const typeFacet = () => {
  const kindCounts = countKinds()
  const countOf = id => sum(kindsIn(id).map(kind => kindCounts.get(kind) ?? 0))
  const picked = pickedKinds()
  const types = PICKED_KINDS.map(id => ({
    id, label: kindOf[id].label, checked: picked.includes(id), count: countOf(id), onclick: () => fromTop(() => pickKinds(picked.includes(id) ? picked.filter(one => one !== id) : [...picked, id])),
  })).sort(byCount)
  const apps = picked.length === 1 && picked[0] === 'plugins'
    ? PLUGIN_APPS.map(([id, label]) => ({ label, nested: true, radio: true, checked: state.kind === id, count: countOf(id), onclick: () => fromTop(() => setKind(id)) }))
    : []

  return facetSection('kinds', 'Type', types.flatMap(type => (type.id === 'plugins' ? [type, ...apps] : [type])), {
    limit: PICKED_KINDS.length + PLUGIN_APPS.length, clear: () => fromTop(() => pickKinds([])),
  })
}

const kindFacets = () => {
  if (state.kind === 'orca') {
    const sourceCounts = countBy('orcaSource', agent => (agent.orca ? (agent.orca.official ? 'official' : 'community') : null))
    const typeCounts = countBy('orcaType', agent => agent.orca?.types)

    return [
      facetSection('orcaSource', 'Source', ORCA_SOURCES.map(source => ({ label: source.label, checked: state.orcaSource.includes(source.id), count: sourceCounts.get(source.id), onclick: () => toggle('orcaSource', source.id) }))),
      facetSection('orcaType', 'Plugin type', ORCA_TYPES.map(type => ({ label: type.label, checked: state.orcaType.includes(type.id), count: typeCounts.get(type.id), onclick: () => toggle('orcaType', type.id) })).sort(byCount)),
    ]
  }

  if (state.kind === 'guide') {
    const formCounts = countBy('guideForm', agent => agent.guide?.form ?? null)

    return [facetSection('guideForm', 'Format', GUIDE_FORMS.map(form => ({ label: form.label, checked: state.guideForm.includes(form.id), count: formCounts.get(form.id), onclick: () => toggle('guideForm', form.id) })).sort(byCount))]
  }

  if (state.kind === 'bot') {
    const groupCounts = countBy('botGroup', agent => agent.bot?.group ?? null)

    return [facetSection('botGroup', 'Bot category', [...groupCounts.keys()].filter(key => key !== '*').map(group => ({ label: group, checked: state.botGroup.includes(group), count: groupCounts.get(group), onclick: () => toggle('botGroup', group) })).sort(byCount))]
  }

  if (state.kind === 'mod') {
    const categoryCounts = countBy('modCategory', agent => agent.gallery?.category ?? null)
    const whereCounts = countBy('modWhere', agent => agent.gallery?.where ?? null)

    return [
      facetSection('modCategory', 'Mod category', MOD_CATEGORIES.map(category => ({ label: category.label, checked: state.modCategory.includes(category.id), count: categoryCounts.get(category.id), onclick: () => toggle('modCategory', category.id) }))),
      facetSection('modWhere', 'Where it shows', [...whereCounts.keys()].filter(key => key !== '*').map(where => ({ label: where, checked: state.modWhere.includes(where), count: whereCounts.get(where), onclick: () => toggle('modWhere', where) })).sort(byCount), { limit: 5 }),
    ]
  }

  return []
}

const drawFacets = () => {
  const hostCounts = countBy('host', platformsOf)
  const categoryCounts = countBy('category', agent => agent.category)
  const licenseCounts = countBy('license', agent => agent.licenses)
  const langCounts = countBy('lang', agent => agent.lang || null)
  const privacyCounts = countBy('privacy', agent => PRIVACY.filter(fact => fact.test(agent)).map(fact => fact.id))
  const languages = [...langCounts.keys()].filter(lang => lang !== '*').sort((a, b) => langCounts.get(b) - langCounts.get(a) || a.localeCompare(b))
  const dot = color => el('span', { class: 'facet-dot', style: `background: ${color}`, 'aria-hidden': 'true' })
  const ownCategories = ['orca', 'bot', 'mod'].includes(state.kind)
  // Skills, MCP servers and most other types share one set of platforms, so ticking one would change nothing.
  const hostNarrows = state.host.length > 0 || [...hostCounts].some(([id, count]) => id !== '*' && count < hostCounts.get('*'))

  $('facet-list').replaceChildren(...[
    typeFacet(),
    ...kindFacets(),
    ownCategories ? null : facetSection('category', 'Category', categories.map(category => ({
      label: category.label, checked: state.category.includes(category.id), count: categoryCounts.get(category.id), onclick: () => toggle('category', category.id),
    })).sort(byCount)),
    rangeSection('stars', 'Stars'),
    rangeSection('gained', 'New stars this week'),
    rangeSection('gainedMonth', 'New stars this month'),
    !hostNarrows ? null : facetSection('host', 'Platform', [
      ...HOSTS.map(host => ({
        label: host.label, mark: dot(`var(--h-${host.id})`), checked: state.host.includes(host.id), count: hostCounts.get(host.id), onclick: () => toggle('host', host.id),
      })).sort(byCount),
      { label: STANDALONE.label, title: 'Runs on its own, outside these agents', mark: dot('var(--muted)'), checked: state.host.includes(STANDALONE.id), count: hostCounts.get(STANDALONE.id), onclick: () => toggle('host', STANDALONE.id) },
    ]),
    rangeSection('updated', 'Updated'),
    facetSection('license', 'License', LICENSES.map(license => ({
      label: license.label, nested: Boolean(license.family), checked: state.license.includes(license.id), count: licenseCounts.get(license.id), onclick: () => toggle('license', license.id),
    })), { limit: LICENSES.length }),
    facetSection('lang', 'Language', languages.map(lang => ({
      label: lang, mark: dot(LANGUAGES[lang] ?? 'var(--muted)'), checked: state.lang.includes(lang), count: langCounts.get(lang), onclick: () => toggle('lang', lang),
    }))),
    facetSection('privacy', 'Privacy', privacyOf(state.kind).map(fact => ({
      label: fact.label, checked: state.privacy.includes(fact.id), count: privacyCounts.get(fact.id), onclick: () => toggle('privacy', fact.id),
    })), { hint: PRIVACY_HINTS[state.kind] }),
  ].filter(Boolean))
}

const renderFacets = () => keepFocus(drawFacets)

const tabButton = ({ label, count, current, onclick }) => el('button', {
  class: current ? 'tab is-current' : 'tab',
  type: 'button',
  'aria-pressed': String(current),
  onclick,
}, label, el('small', {}, compact.format(count)))

const stickyTop = () => parseFloat(getComputedStyle($('type-tabs')).top)
const markStuck = () => $('type-tabs').classList.toggle('is-stuck', $('type-tabs').getBoundingClientRect().top <= stickyTop())

const fromTop = pick => {
  pick()

  const past = document.querySelector('.hero').getBoundingClientRect().bottom - stickyTop()

  if (past < 0) scrollBy({ top: past, behavior: 'instant' })
}

const pickTab = id => fromTop(() => setKind(state.kind === id && id !== 'all' ? 'all' : id))

const renderAppChips = countOf => {
  const sub = $('type-sub')
  const shown = state.kind === 'plugins' || KIND_SETS.plugins.kinds.includes(state.kind)

  sub.hidden = !shown
  if (!shown) return sub.replaceChildren()
  sub.replaceChildren(el('span', { class: 'type-sub-label' }, 'For'), ...PLUGIN_APPS.map(([id, label]) => el('button', {
    class: 'chip',
    type: 'button',
    'aria-pressed': String(state.kind === id),
    onclick: () => setKind(id),
  }, label, el('small', {}, compact.format(countOf(id))))))
}

const drawTabs = () => {
  const kindCounts = countKinds()
  const picked = pickedKinds()
  const countOf = id => kindsIn(id).reduce((sum, kind) => sum + (kindCounts.get(kind) ?? 0), 0)

  const scrolled = $('type-tabs').firstElementChild?.scrollLeft ?? 0
  const row = el('div', { class: 'tabs-row' },
    tabButton({ label: 'All', count: kindCounts.get('*') ?? 0, current: picked.length === 0, onclick: () => pickTab('all') }),
    TAB_KINDS.map(id => tabButton({ label: kindOf[id].label, count: countOf(id), current: picked.includes(id), onclick: () => pickTab(id) })))

  $('type-tabs').replaceChildren(row)

  const current = row.querySelector('.is-current')

  if (current) row.scrollLeft = Math.min(Math.max(scrolled, current.offsetLeft + current.offsetWidth + 40 - row.clientWidth), current.offsetLeft - 40)
  renderAppChips(countOf)
}

const renderTabs = () => keepFocus(drawTabs)

const hasTab = id => TAB_KINDS.includes(mainKindOf(id).id)

const activeFilters = () => [
  state.kind !== 'all' ? { label: kindOf[state.kind].label, tab: hasTab(state.kind), clear: () => setKind('all') } : null,
  ...state.kinds.map(id => ({ label: kindOf[id].label, tab: hasTab(id), clear: () => pickKinds(state.kinds.filter(one => one !== id)) })),
  ...state.host.map(id => ({ label: PLATFORMS.find(host => host.id === id)?.label ?? id, clear: () => toggle('host', id) })),
  ...state.category.map(id => ({ label: categoryOf[id]?.label ?? id, clear: () => toggle('category', id) })),
  ...RANGE_KEYS.filter(key => !isFullRange(key, state[key])).map(key => ({ label: rangeLabel(key, state[key]), clear: () => { state[key] = fullRange(key); changed() } })),
  ...state.license.map(id => ({ label: LICENSES.find(license => license.id === id)?.label ?? id, clear: () => toggle('license', id) })),
  ...state.lang.map(lang => ({ label: lang, clear: () => toggle('lang', lang) })),
  ...state.privacy.map(id => ({ label: PRIVACY.find(fact => fact.id === id)?.label ?? id, clear: () => toggle('privacy', id) })),
  ...state.orcaSource.map(id => ({ label: ORCA_SOURCES.find(source => source.id === id)?.label ?? id, clear: () => toggle('orcaSource', id) })),
  ...state.orcaType.map(id => ({ label: ORCA_TYPES.find(type => type.id === id)?.label ?? id, clear: () => toggle('orcaType', id) })),
  ...state.guideForm.map(id => ({ label: GUIDE_FORMS.find(form => form.id === id)?.label ?? id, clear: () => toggle('guideForm', id) })),
  ...state.botGroup.map(group => ({ label: group, clear: () => toggle('botGroup', group) })),
  ...state.modCategory.map(id => ({ label: MOD_CATEGORIES.find(category => category.id === id)?.label ?? id, clear: () => toggle('modCategory', id) })),
  ...state.modWhere.map(where => ({ label: where, clear: () => toggle('modWhere', where) })),
].filter(Boolean)

const renderActive = () => {
  const active = activeFilters()
  const listed = active.filter(filter => !filter.tab)

  $('active').replaceChildren(...listed.map(filter => el('button', { class: 'chip', type: 'button', onclick: filter.clear, 'aria-label': `Remove filter ${filter.label}` },
    filter.label, el('span', { 'aria-hidden': 'true' }, '×'))),
  ...(listed.length > 0 && active.length > 1 ? [el('button', { class: 'text-button', type: 'button', onclick: reset }, 'Clear all')] : []))
  $('filter-count').textContent = active.length > 0 ? String(active.length) : ''
}

let sortOpen = false

const pickSort = id => {
  state.sort = id
  state.descending = Boolean(SORTS[id].descending ?? true)
  sortOpen = false
  shown = PAGE
  render()
  $('sort').focus()
}

const renderSort = () => {
  const sorts = Object.entries(SORTS).filter(([id]) => hasSort(id, state.kind))

  $('sort-label').textContent = SORTS[state.sort].label
  $('sort').setAttribute('aria-expanded', String(sortOpen))
  $('sort-pick').querySelector('.sort-menu')?.remove()
  if (!sortOpen) return

  $('sort-pick').append(el('div', {
    class: 'sort-menu',
    role: 'group',
    'aria-label': 'Sort by',
    onkeydown: event => {
      if (event.key !== 'Escape') return
      sortOpen = false
      renderSort()
      $('sort').focus()
    },
  }, sorts.map(([id, sort]) => el('button', { class: 'more-item', type: 'button', 'aria-pressed': String(state.sort === id), onclick: () => pickSort(id) },
    el('span', { class: 'more-name' }, sort.label), el('span', { class: 'facet-note' }, sort.hint)))))
  $('sort-pick').querySelector('[aria-pressed="true"]')?.focus()
}

const isFiltered = () => state.query !== '' || state.kind !== 'all' || activeFilters().length > 0

const reset = () => {
  Object.assign(state, DEFAULTS)
  $('search').value = ''
  changed()
}

const emptyRow = count => el('tr', {}, el('td', { class: 'empty', colspan: String(count) },
  el('h2', {}, 'No agent matches all of this'),
  el('p', {}, 'Try fewer words, another place it runs in, or clear the filters.'),
  el('button', { class: 'button primary', type: 'button', onclick: reset }, 'Clear filters')))

let list = []
let matched = 0
const flipped = new Set()
let expandAll = remembered('expand-all') === '1'

// Stars belong to a repository, not to one skill or bot, so they rank as one entry per repository.
const bundleKeyOf = agent => {
  if (state.kind === 'all' && agent.repo) return `repo|${agent.repo}`
  // A gallery mod keeps its own card, since its recording is what tells it apart.
  if (!agent.repo || agent.gallery) return `one|${agent.id}`
  // Paperclip imports whole companies, and one repository can hold dozens of them.
  if (agent.kind === 'role') return `company|${agent.from.url}`

  return `${agent.kind === 'bot' ? 'bot' : 'ext'}|${agent.repo}`
}

// The agent, tool, builder, framework or guide a repository is made for stands for the whole repository.
const MAIN_KINDS = new Set(['runtime', 'tool', 'builder', 'framework', 'guide', 'project'])
const mainOf = repo => byRepo.get(repo)?.find(agent => MAIN_KINDS.has(agent.kind))

const NAMED_BY = ['skill', 'subagent', 'bot', 'mcp', 'plugin', 'mod']
const titleOf = repo => repo.split('/')[1].split(/[-_]+/).filter(Boolean).map(word => word[0].toUpperCase() + word.slice(1)).join(' ')
const repositoryName = repo => {
  const entries = byRepo.get(repo)
  const named = NAMED_BY.map(kind => entries.find(entry => entry.kind === kind)).find(Boolean)
  const companies = new Set(entries.filter(entry => entry.kind === 'role').map(entry => entry.from.name))

  return mainOf(repo)?.name ?? named?.from.name ?? (companies.size === 1 ? [...companies][0] : titleOf(repo))
}

const bundleName = ({ id, lead, members }) => {
  if (id.startsWith('repo|')) return repositoryName(lead.repo)

  if (lead.orca?.official) return 'Official Orca plugins'

  return lead.bot?.template ? 'Orca bot templates' : (members.find(member => member.kind === 'skill') ?? lead).from?.name ?? titleOf(lead.repo)
}

const bundle = entries => {
  const byKey = new Map()

  for (const entry of entries) {
    const key = bundleKeyOf(entry)

    if (!byKey.has(key)) byKey.set(key, { id: key, lead: entry, members: [] })
    byKey.get(key).members.push(entry)
  }

  return [...byKey.values()].map(item => (item.members.length === 1 ? item.lead : { ...item, name: bundleName(item), main: state.kind === 'all' ? mainOf(item.lead.repo) : undefined }))
}

const allOf = item => byRepo.get(item.lead.repo).filter(agent => bundleKeyOf(agent) === item.id && (state.kind === 'all' || kindsIn(state.kind).includes(agent.kind)))
// A few matches of a bigger repository open by themselves; many would push the next results off the screen.
const isExpanded = item => flipped.has(item.id) !== expandAll || (state.query !== '' && item.members.length <= 3 && item.members.length < allOf(item).length)

const mergedChecks = members => {
  const checks = members.map(member => member.checks).filter(Boolean)

  return checks.length > 0 ? { hooks: checks.some(one => one.hooks), calls: checks.flatMap(one => one.calls), tracking: checks.flatMap(one => one.tracking), note: checks.map(one => one.note).filter(Boolean).join(' ') } : null
}

const bundlePlugin = ({ members }) => members.find(member => member.kind === 'plugin' || member.kind === 'mod')

const kindsOf = members => {
  const present = kinds.map(kind => kind.id).filter(kind => members.some(member => member.kind === kind))

  return [...present.filter(kind => MAIN_KINDS.has(kind)), ...present.filter(kind => !MAIN_KINDS.has(kind))]
}

const tallyOf = (members, all = members) => kindsOf(members).map(kind => {
  const count = members.filter(member => member.kind === kind).length
  const total = all.filter(member => member.kind === kind).length

  return `${count < total ? `${count} of ${total}` : count} ${inText(total === 1 ? kindOf[kind].one : kindOf[kind].label)}`
}).join(', ')
const bundleTally = item => tallyOf(item.members, allOf(item))

const hostsOf = members => HOSTS.map(host => host.id).filter(host => members.some(member => member.worksWith?.includes(host)))

const memberNames = members => `${members.slice(0, 4).map(member => member.name).join(', ')}${members.length > 4 ? ` and ${members.length - 4} more` : ''}`

const aboutOf = ({ lead, main }) => {
  if (main) return main.description
  // The templates live in the repository of Orca itself, whose description says nothing about them.
  if (lead.bot?.template) return null

  const plugins = lead.kind === 'bot' ? [] : (byRepo.get(lead.repo) ?? []).filter(agent => isPluginKind(agent.kind) && agent.description && !agent.description.startsWith('No description'))

  return (plugins.length === 1 ? plugins[0].description : lead.r?.about ?? plugins[0]?.description) ?? null
}
const noteOf = item => aboutOf(item) ?? memberNames(item.members)

const REPO_ID = 'repo:'

const repositoryOf = name => {
  const members = byRepo.get(name)

  if (!members || members.length < 2) return undefined

  const lead = ['skill', 'plugin', 'mod', 'bot'].map(kind => members.find(member => member.kind === kind)).find(Boolean) ?? members[0]
  const title = repositoryName(name)

  const { r, stars, forks, issues, closedIssues, allIssues, lang, license, licenseKind, createdAt, updatedAt, activity, ranks } = lead

  return { id: `${REPO_ID}${name}`, kind: 'repo', repo: name, name: title, description: aboutOf({ lead }) ?? r?.about ?? memberNames(members), members, worksWith: hostsOf(members), checks: mergedChecks(members), r, stars, forks, issues, closedIssues, allIssues, lang, license, licenseKind, createdAt, updatedAt, activity, ranks }
}

const itemOf = id => byId.get(id) ?? (id?.startsWith(REPO_ID) ? repositoryOf(id.slice(REPO_ID.length)) : undefined)
const repoLink = (repo, label, props = {}) => el('a', { ...props, href: `?repo=${encodeURIComponent(repo).replaceAll('%2F', '/')}`, 'data-open': `${REPO_ID}${repo}` }, label)
const bundleTarget = ({ lead, main }) => main?.id ?? `${REPO_ID}${lead.repo}`
const bundleLink = (item, className) => (item.main ? el('a', { class: className, href: `?agent=${encodeURIComponent(item.main.id)}`, 'data-open': item.main.id }, item.name) : repoLink(item.lead.repo, item.name, { class: className }))
const bundleAvatar = ({ name, lead, main }) => (main ? avatar(main) : el('span', { class: 'avatar', 'aria-hidden': 'true' }, initialsOf(name), ownerImage(lead.repo)))

const bundleCell = item => {
  const { lead, members } = item
  const open = isExpanded(item)
  const tally = bundleTally(item)
  const hosts = hostsOf(members)

  return el('td', { class: 'cell-agent' },
    el('div', { class: 'agent' },
      bundleAvatar(item),
      el('div', {},
        el('div', { class: 'agent-head' },
          bundleLink(item, 'agent-name'),
          el('span', { class: 'stack' }, tally),
          flagsOf({ checks: mergedChecks(members) })),
        el('div', { class: 'agent-from' }, lead.repo),
        el('p', { class: 'agent-desc' }, noteOf(item)),
        el('button', { class: 'bundle-toggle', type: 'button', 'aria-expanded': String(open) }, `${open ? 'Hide' : 'Show'} ${tally}`),
        hosts.length > 0 ? el('div', { class: 'hosts' }, hosts.map(hostChip)) : null)))
}

const mostCommonKind = ({ lead, main, members }) => {
  if (members.includes(main)) return { kind: main.kind, count: 1 }

  const countOf = kind => members.filter(member => member.kind === kind).length
  const kind = kinds.reduce((most, { id }) => (countOf(id) > countOf(most) ? id : most), lead.kind)

  return { kind, count: countOf(kind) }
}

const bundleLine = item => {
  const { lead, members } = item
  const tally = bundleTally(item)

  return lineCell({
    name: [bundleLink(item, 'agent-name'), el('button', { class: 'bundle-toggle', type: 'button', 'aria-expanded': String(isExpanded(item)) }, `${isExpanded(item) ? 'Hide' : 'Show'} ${tally}`)],
    note: noteOf(item),
    title: `${lead.repo} · ${tally}`,
    flags: flagsOf({ checks: mergedChecks(members) }),
    ...mostCommonKind(item),
  })
}

const bundleKind = item => {
  const { kind, count } = mostCommonKind(item)

  return kindCell(kind, count)
}

const bundleOrcaType = ({ members }) => {
  const types = [...new Set(members.map(member => orcaTypeOf(member)?.one).filter(Boolean))]

  return el('td', { class: 'muted', 'data-label': 'Plugin type' }, types.length > 1 ? `${types.length} types` : types[0] ?? none())
}

const BUNDLE_CELLS = { agent: bundleCell, line: bundleLine, kind: bundleKind, orcaType: bundleOrcaType }

const memberCells = (member, columns) => {
  if (columns.includes('line')) return columns.slice(1).map(id => (id === 'line' || id === 'kind' ? COLUMNS[id].cell(member) : el('td')))

  const cell = COLUMNS.agent.cell(member)

  cell.colSpan = columns.length - 1

  return [cell]
}

const MEMBER_PAGE = 24
const BRANCH_PAGE = 8
const allMembers = new Set()

const branchesOf = item => {
  const branches = kindsOf(item.members).map(kind => ({ id: `${item.id}|${kind}`, kind, members: item.members.filter(member => member.kind === kind) }))
  const long = branches.filter(({ members }) => members.length > BRANCH_PAGE)

  // Several long kinds share the space, so each starts with fewer entries.
  return branches.map(branch => ({ ...branch, limit: long.length > 1 ? BRANCH_PAGE : MEMBER_PAGE }))
}

const allButton = ({ id, members, limit = MEMBER_PAGE }) => (members.length > limit ? el('button', { class: 'facet-more', type: 'button', 'data-all': id }, allMembers.has(id) ? 'Show fewer' : `Show all ${members.length}`) : null)
const listedOf = ({ id, members, limit = MEMBER_PAGE }) => (allMembers.has(id) ? members : members.slice(0, limit))

const treeRows = (item, columns) => {
  const branches = branchesOf(item)

  return branches.flatMap((branch, index) => {
    const { id, kind, members } = branch
    const open = !flipped.has(id)
    const listed = open ? listedOf(branch) : []
    const rest = open ? allButton(branch) : null
    const under = index < branches.length - 1 ? ' has-next' : ''

    return [
      el('tr', { class: `member branch${under}`, 'data-bundle': id, 'data-open': String(open) },
        el('td', { class: 'rank' }),
        el('td', { class: 'cell-branch', colspan: String(columns.length - 1) },
          el('button', { class: 'branch-toggle', type: 'button', 'aria-expanded': String(open) }, kindOf[kind].label, el('span', { class: 'branch-count' }, whole.format(members.length))))),
      ...listed.map((member, place) => el('tr', { 'data-id': member.id, class: `member leaf${under}${place === listed.length - 1 && !rest ? ' is-last' : ''}${state.open === member.id ? ' is-open' : ''}` },
        el('td', { class: 'rank' }), memberCells(member, columns))),
      ...(rest ? [el('tr', { class: `member leaf is-last rest${under}` }, el('td', { class: 'rank' }), el('td', { class: 'cell-branch', colspan: String(columns.length - 1) }, rest))] : []),
    ]
  })
}

const markSorted = (id, cell) => {
  if (columnIdOf(id) === sortedColumn()) cell.classList.add('sorted')

  return cell
}

const agentRow = (agent, columns, index) => el('tr', { 'data-id': agent.id, class: state.open === agent.id ? 'is-open' : undefined }, columns.map(id => markSorted(id, COLUMNS[id].cell(agent, index))))

const bundleRows = (item, columns, index) => {
  const head = el('tr', { 'data-bundle': item.id, 'data-open': String(isExpanded(item)), class: `bundle${state.open === bundleTarget(item) ? ' is-open' : ''}` }, columns.map(id => markSorted(id, BUNDLE_CELLS[id]?.(item) ?? COLUMNS[id].cell(item.lead, index))))

  if (!isExpanded(item)) return [head]
  if (state.kind === 'all') return [head, ...treeRows(item, columns)]

  return [head, ...item.members.map(member => el('tr', { 'data-id': member.id, class: `member${state.open === member.id ? ' is-open' : ''}` },
    el('td', { class: 'rank' }), memberCells(member, columns)))]
}

const miniCopy = (text, label = 'Copy') => el('button', {
  class: 'mini-copy',
  type: 'button',
  title: text,
  onclick: async event => {
    event.stopPropagation()

    const button = event.currentTarget

    try {
      await navigator.clipboard.writeText(text)
      button.textContent = 'Copied'
      button.classList.add('done')
    } catch {
      button.textContent = 'Ctrl+C'
    }

    setTimeout(() => {
      button.textContent = label
      button.classList.remove('done')
    }, 1600)
  },
}, label)

const starsOf = agent => (agent.stars >= 0
  ? el('span', { class: `stars${state.sort === 'stars' || state.sort === 'popular' ? ' hl' : ''}`, 'data-stars': agent.repo, title: `${whole.format(agent.stars)} stars on ${agent.repo}` }, el('span', {}, compact.format(agent.stars)))
  : null)

const growthOf = agent => {
  const gain = byMonth() ? agent.r?.growth : agent.r?.week

  return gain?.gained > 0 ? el('span', { class: `up${TRENDING.includes(state.sort) ? ' hl' : ''}`, title: `${whole.format(gain.gained)} stars since ${longDate(gain.since)}` }, `↗ +${compact.format(gain.gained)}`) : null
}

// The card shows the number the list is sorted by, so the order explains itself.
const sortStatOf = agent => {
  const stat = {
    downloads: agent.dl >= 0 ? `${compact.format(agent.dl)} downloads` : null,
    activity: agent.activity >= 0 ? `${whole.format(agent.activity)} commits in 12 weeks` : null,
    forks: agent.forks >= 0 ? `${compact.format(agent.forks)} forks` : null,
    issues: agent.issues >= 0 ? `${compact.format(agent.issues)} open issues` : null,
    closedIssues: agent.closedIssues >= 0 ? `${compact.format(agent.closedIssues)} closed issues` : null,
    allIssues: agent.allIssues >= 0 ? `${compact.format(agent.allIssues)} issues` : null,
    updated: agent.updatedAt ? `Updated ${ageOf(agent.updatedAt)}` : null,
    created: agent.createdAt ? `Created ${longDate(agent.createdAt)}` : null,
  }[state.sort]

  return stat ? el('span', { class: 'hl' }, stat) : null
}

const hostDots = hosts => (hosts.length > 0
  ? el('span', { class: 'dots', title: hosts.map(id => HOSTS.find(host => host.id === id)?.label ?? id).join(', ') }, hosts.slice(0, 8).map(id => el('i', { style: `--h: var(--h-${id})` })))
  : null)

const mediaOf = agent => {
  const src = agent.gallery?.images?.[0] ?? agent.orca?.cover

  if (src) return el('div', { class: 'media' }, reusable('media', { src, onerror: event => event.target.closest('.media').remove() }), agent.gallery?.where ? el('span', { class: 'where' }, agent.gallery.where) : null)

  // Orca plugins sit in rows with covers, so one without a cover gets a plain one to keep the row even.
  return agent.kind === 'orca' ? el('div', { class: 'media placeholder', 'aria-hidden': 'true' }, agent.orca.icon ? reusable('media', { src: agent.orca.icon }) : el('span', {}, initialsOf(agent.name))) : null
}

const factsOf = agent => {
  if (agent.gallery) {
    const used = MOD_ACCESS.filter(access => agent.gallery.access?.[access.id])

    return el('ul', { class: 'facts' }, used.length > 0 ? used.map(access => el('li', { class: 'fact note' }, access.fact)) : el('li', { class: 'fact good' }, 'No tokens, network or commands'))
  }

  const flags = flagsOf(agent).filter(Boolean)

  return flags.length > 0 ? el('div', { class: 'facts' }, flags) : null
}

const openLink = (agent, label) => el('a', { class: 'open', href: `?agent=${encodeURIComponent(agent.id)}`, 'data-open': agent.id }, label)

const agentCard = agent => {
  const media = mediaOf(agent)
  const gallery = agent.gallery
  const badge = agent.orca?.official ? el('span', { class: 'badge' }, 'Official') : agent.bot?.template ? el('span', { class: 'badge' }, 'Built into Orca') : null

  return el('article', { class: `card${media ? ' has-media' : ''}${state.open === agent.id ? ' is-open' : ''}`, 'data-id': agent.id },
    media,
    el('div', { class: 'card-body' },
      gallery
        ? [
            el('h3', { class: 'tagline' }, openLink(agent, gallery.tagline)),
            el('div', { class: 'byline' }, el('code', {}, agent.plugin?.name ?? agent.name), el('span', {}, `by ${agent.repo?.split('/')[0] ?? agent.from.name}`), modCategoryOf(agent) ? el('span', {}, `· ${modCategoryOf(agent).label}`) : null),
          ]
        : el('div', { class: 'card-head' },
            media ? null : avatar(agent),
            el('div', { class: 'card-title' },
              el('h3', {}, openLink(agent, agent.name), badge, state.kind === 'all' || state.kind in KIND_SETS ? el('span', { class: 'kind-pill' }, kindOf[agent.kind].one) : null),
              el('div', { class: 'card-line' }, fromLine(agent)))),
      gallery ? null : el('p', { class: 'card-desc' }, agent.description),
      factsOf(agent),
      el('div', { class: 'card-foot' },
        starsOf(agent),
        agent.kind === 'orca' ? null : growthOf(agent),
        sortStatOf(agent),
        agent.orca?.version ? el('span', {}, `v${agent.orca.version}`) : null,
        el('span', { class: 'grow' }),
        gallery ? miniCopy(installText(agent), 'Copy install') : hostDots(agent.worksWith ?? []))))
}

const bundleInstall = item => {
  const { lead } = item
  const plugin = bundlePlugin(item)

  const onlyBots = item.members.every(member => member.kind === 'bot')

  if (onlyBots && lead.bot?.template) {
    return el('div', { class: 'inst' }, el('div', {}, el('b', {}, 'Built into Orca'), el('span', {}, 'Open Bots in the sidebar, select +, then New bot, and pick a template. Its schedules start turned off.')))
  }

  if (onlyBots) {
    const clone = `git clone https://github.com/${lead.repo}`

    return el('div', { class: 'inst' },
      el('div', {}, el('b', {}, 'Use one of these bots'), el('span', {}, 'Copy the folder of a bot, then in Orca choose New bot → Import from another app… → Another app… and add the folder. OpenClaw reads the same files from its workspace folder. Claude Code takes the SOUL.md: open a bot for the command.')),
      el('code', {}, el('span', {}, clone), miniCopy(clone)))
  }

  if (plugin) {
    const skills = item.members.filter(member => member.kind === 'skill').length

    return el('div', { class: 'inst' },
      el('div', {}, el('b', {}, 'Install everything at once'), el('span', {}, `The ${plugin.kind} brings ${plugin.contents?.skills || skills || 'its'} skills into Claude Code`)),
      installOf(plugin).map(step => el('code', {}, el('span', {}, step.command), miniCopy(step.command))))
  }

  return null
}

const memberTile = member => el('div', { class: 'mem', 'data-id': member.id },
  el('span', { class: 'facet-dot', 'aria-hidden': 'true' }),
  el('div', {},
    el('b', {}, openLink(member, member.name), member.bot?.group ? el('i', {}, member.bot.group) : null),
    el('span', {}, member.description, member.bot?.connectors?.length ? ` · needs ${member.bot.connectors.join(', ')}` : '')),
  member.bot?.template || !hasTexts ? null : installOf(member).length > 0 ? miniCopy(installOf(member).at(member.kind === 'bot' ? 0 : -1).command) : null)

const bundleCard = item => {
  const { lead, main, members } = item
  const open = isExpanded(item)
  const total = allOf(item).length
  const plugin = bundlePlugin(item)
  const named = members.filter(member => member !== plugin && member !== main)

  return el('article', { class: `card bundle${open ? ' is-open' : ''}`, 'data-bundle': item.id },
    el('div', { class: 'card-body', 'data-id': bundleTarget(item) },
      el('div', { class: 'card-head' },
        bundleAvatar(item),
        el('div', { class: 'card-title' },
          el('h3', {}, bundleLink(item, 'open'), el('span', { class: 'stack' }, bundleTally(item))),
          el('div', { class: 'card-line' }, lead.repo))),
      aboutOf(item) ? el('p', { class: 'card-desc one' }, aboutOf(item)) : null,
      open ? null : el('div', { class: 'pills' }, named.slice(0, 3).map(member => el('span', {}, member.name)), named.length > 3 ? el('span', { class: 'more-pill' }, `+${named.length - 3}`) : null),
      flagsOf({ checks: mergedChecks(members) }).some(Boolean) ? el('div', { class: 'facts' }, flagsOf({ checks: mergedChecks(members) })) : null,
      el('div', { class: 'card-foot' },
        // The templates show the stars of Orca itself, which say nothing about one template.
        !main && lead.bot?.template ? el('span', { class: 'hl' }, 'Built into Orca') : [starsOf(lead), growthOf(lead)],
        hostDots(hostsOf(members)),
        el('span', { class: 'grow' }),
        el('button', { class: 'toggle', type: 'button', 'data-toggle': item.id, 'aria-expanded': String(open) }, open ? 'Hide' : `Show ${members.length}`))),
    open
      ? el('div', { class: 'bx' },
          bundleInstall(item),
          state.kind === 'all'
            ? branchesOf(item).map(branch => [
                el('p', { class: 'mem-kind' }, kindOf[branch.kind].label, el('span', { class: 'branch-count' }, whole.format(branch.members.length))),
                el('div', { class: 'mems' }, listedOf(branch).map(memberTile)),
                allButton(branch),
              ])
            : [el('div', { class: 'mems' }, listedOf(item).filter(member => member !== plugin).map(memberTile)), allButton(item)],
          members.length < total ? el('p', { class: 'hid' }, `${total - members.length} more in this repository are hidden by your search or filters.`) : null)
      : null)
}

const emptyCard = () => el('div', { class: 'empty card' },
  el('h2', {}, 'No agent matches all of this'),
  el('p', {}, 'Try fewer words, another place it runs in, or clear the filters.'),
  el('button', { class: 'button primary', type: 'button', onclick: reset }, 'Clear filters'))

// Only a table that is too wide scrolls on its own, because its header then no longer sticks to the page.
const fitFrame = () => {
  const frame = $('frame')

  frame.classList.remove('is-wide')
  frame.classList.toggle('is-wide', frame.firstElementChild.offsetWidth > frame.clientWidth + 1)
}

const drawRows = () => {
  const items = list.slice(0, shown)
  const table = view !== 'cards'

  keepImages()

  $('grid').hidden = table
  $('frame').hidden = !table
  $('frame').classList.toggle('dense', view === 'list')
  $('frame').classList.toggle('lines', view === 'compact')
  for (const button of document.querySelectorAll('[data-view]')) button.setAttribute('aria-pressed', String(button.dataset.view === view))

  if (!table) {
    $('grid').replaceChildren(...(items.length > 0 ? items.map(item => (item.members ? bundleCard(item) : agentCard(item))) : [emptyCard()]))
  } else {
    const columns = columnsNow()
    const rows = items.flatMap((item, index) => (item.members ? bundleRows(item, columns, index) : [agentRow(item, columns, index)]))

    renderHead(columns)
    $('rows').replaceChildren(...(rows.length > 0 ? rows : [emptyRow(columns.length)]))
    $('frame').dataset.sorted = sortedColumn() ?? ''
    $('frame').dataset.picked = columnOrder().filter(id => columnPicks[view].on[id] || id === sortedColumn()).join(' ')
    fitFrame()
  }

  loadedImages.clear()
  renderColumns()

  $('expand').hidden = !list.some(item => item.members)
  $('expand').setAttribute('aria-pressed', String(expandAll))

  const left = list.length - shown

  $('more').hidden = left <= 0
  $('more').textContent = `Show ${Math.min(PAGE, left)} more of ${whole.format(left)}`
}

const renderRows = () => keepFocus(drawRows)

const URL_LISTS = ['orcaSource', 'orcaType', 'guideForm', 'botGroup', 'modCategory', 'modWhere']

const syncUrl = () => {
  const params = new URLSearchParams()
  const hasPage = kinds.some(kind => kind.id === state.kind)

  if (state.kinds.length > 0) params.set('type', state.kinds.join(','))
  else if (state.kind !== DEFAULTS.kind && !hasPage) params.set('type', state.kind)
  if (state.query) params.set('q', state.query)
  if (state.host.length > 0) params.set('runs', state.host.join(','))
  if (state.category.length > 0) params.set('category', state.category.join(','))
  for (const key of RANGE_KEYS) {
    const { steps } = RANGES[key]
    const [from, to] = state[key]

    if (!isFullRange(key, state[key])) params.set(key, `${steps[from]}-${to === steps.length - 1 ? '' : steps[to]}`)
  }
  if (state.license.length > 0) params.set('license', state.license.join(','))
  if (state.lang.length > 0) params.set('lang', state.lang.join(','))
  if (state.privacy.length > 0) params.set('privacy', state.privacy.join(','))
  for (const key of URL_LISTS) if (state[key].length > 0) params.set(key, state[key].join(','))
  if ((state.sort !== DEFAULTS.sort || (SORTS[state.sort].value && state.descending !== Boolean(SORTS[state.sort].descending)))) params.set('sort',`${state.descending && SORTS[state.sort].value ? '-' : ''}${state.sort}`)
  if (view !== 'list') params.set('view', view)
  if (state.open?.startsWith(REPO_ID)) params.set('repo', state.open.slice(REPO_ID.length))
  else if (state.open) params.set('agent', state.open)

  const query = params.toString().replaceAll('%2C', ',').replaceAll('%2F', '/')

  return `${new URL(hasPage ? kindPath(state.kind) : '', ROOT).pathname}${query ? `?${query}` : ''}`
}

// A filter can hide the best-known agent of a project, and then the next one that matches takes its place.
const setRounds = matching => {
  const seen = new Map()

  for (const agent of matching.toSorted((a, b) => a.tier - b.tier)) {
    const key = sourceOf(agent)

    agent.round = seen.get(key) ?? 0
    seen.set(key, agent.round + 1)
  }

  return matching
}

const pageTitle = () => (state.kind === 'all'
  ? 'Awesome Agents: Every AI Agent, Skill and Plugin, Ranked and Ready to Use'
  : kindTitle(kindOf[state.kind].label, agents.filter(agent => kindsIn(state.kind).includes(agent.kind)).length))

const renderResults = () => {
  const filter = filterOf()

  list = setRounds(agents.filter(agent => matches(agent, filter))).sort(sorter())
  matched = list.length

  const compare = sorter()

  // Every other sort goes by the numbers of the lead, but a repository is listed under its own name.
  const sortedBy = item => (state.sort === 'name' ? item : item.lead ?? item)

  list = bundle(list).sort((a, b) => compare(sortedBy(a), sortedBy(b)))
  // A search also matches every entry that runs in a host of that name, so the entry itself would sink below them.
  if (filter.words.length > 0 && ['popular', 'trending', 'trending-week'].includes(state.sort)) {
    const relevance = relevanceFor(filter.words)
    const ranked = new Map(list.map(item => [item, Math.min(...(item.members ?? [item]).map(relevance))]))

    list.sort((a, b) => ranked.get(a) - ranked.get(b))
  }
  renderActive()
  renderSort()
  renderRows()
  if (!state.open) document.title = pageTitle()
  document.querySelector('.hero h1').textContent = state.kind === 'all' ? 'Find awesome AI agents, skills and plugins' : kindHeading(kindOf[state.kind].label)
  $('kind-note').hidden = state.kind === 'all'
  if (state.kind !== 'all') {
    $('kind-note').replaceChildren(el('span', { class: 'facet-dot', 'aria-hidden': 'true' }), el('span', {}, el('strong', {}, kindOf[state.kind].label), ` ${kindOf[state.kind].description}`))
  }
  $('facets-done').textContent = `Show ${whole.format(matched)} ${matched === 1 ? 'result' : 'results'}`

  const [one, many] = state.kind === 'all' ? ['entry', 'entries'] : [inText(kindOf[state.kind].one), inText(kindOf[state.kind].label)]
  const repoCount = list.filter(item => item.members).length

  $('count').replaceChildren(
    el('strong', {}, whole.format(matched)), ` ${matched === 1 ? one : many}`,
    repoCount > 0 ? el('span', { class: 'count-results' }, ` · ${whole.format(list.length)} ${list.length === 1 ? 'result' : 'results'}`, el('span', { class: 'count-rule' }, `, ${state.kind === 'role' ? 'companies' : 'repositories'} counted once`)) : '',
    state.sort !== DEFAULTS.sort ? el('span', { class: 'count-sort' }, ` · by ${inText(SORTS[state.sort].label)}`) : '')
  $('reset').hidden = !isFiltered()
  history.replaceState(history.state, '', syncUrl())
}

const renderFilters = () => {
  renderFacets()
  renderTabs()
}

const render = () => {
  renderResults()
  renderFilters()
}

const copyButton = text => el('button', {
  class: 'copy',
  type: 'button',
  onclick: async event => {
    const button = event.currentTarget

    try {
      await navigator.clipboard.writeText(text)
      button.textContent = 'Copied'
      button.classList.add('done')
    } catch {
      button.textContent = 'Ctrl+C'
    }

    setTimeout(() => {
      button.textContent = 'Copy'
      button.classList.remove('done')
    }, 1600)
  },
}, 'Copy')

const codeBlock = (label, command) => el('div', {},
  label ? el('p', { class: 'step-label' }, label) : null,
  el('div', { class: 'code' }, el('code', {}, command), copyButton(command)))

const barChart = (title, values, total, startLabel) => {
  const width = 480
  const height = 72
  const gap = 6
  const bar = (width - gap * (values.length - 1)) / values.length
  const top = Math.max(...values, 1)
  const chart = svg('svg', { viewBox: `0 0 ${width} ${height}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': `${title}: ${values.join(', ')}` })

  values.forEach((value, index) => {
    const tall = value === 0 ? 2 : Math.max(3, (value / top) * (height - 4))

    chart.append(svg('rect', { x: index * (bar + gap), y: height - tall, width: bar, height: tall, rx: 3, opacity: value === 0 ? 0.25 : 0.35 + 0.65 * (index + 1) / values.length },
      svg('title', {}, `${whole.format(value)}`)))
  })

  return el('div', { class: 'chart' },
    el('div', { class: 'chart-head' }, el('span', {}, title), el('strong', {}, total)),
    chart,
    el('div', { class: 'chart-axis' }, el('span', {}, startLabel), el('span', {}, 'this week')))
}

const contentsOf = agent => (agent.contents ? [
  agent.contents.agents ? `${agent.contents.agents} agents` : null,
  agent.contents.skills ? `${agent.contents.skills} skills` : null,
  agent.contents.commands ? `${agent.contents.commands} commands` : null,
  agent.contents.modules ? 'hooks module' : agent.contents.hooks ? 'hooks' : null,
  agent.contents.mcp ? 'MCP' : null,
].filter(Boolean).join(' · ') : '')

const ORCA_CAPABILITIES = { 'workspace:read': 'Reads your workspace', 'workspace:write': 'Writes to your workspace', 'agent:read': 'Reads agent chats', 'agent:write': 'Writes to agent chats', 'storage:own': 'Keeps its own storage', 'network': 'Uses the network' }

const gallerySection = agent => {
  const gallery = agent.gallery

  if (!gallery) return null

  return el('section', { class: 'd-section' }, el('h3', {}, 'Preview'),
    el('div', { class: 'd-gallery' }, gallery.images.map(src => el('img', { src, alt: `${agent.name} in Claude Code`, loading: 'lazy', onerror: event => event.target.remove() }))),
    el('p', { class: 'd-tagline' }, gallery.tagline),
    gallery.benefits.length > 0 ? el('ul', { class: 'benefits' }, gallery.benefits.map(benefit => el('li', {}, benefit))) : null,
    el('ul', { class: 'facts' },
      el('li', { class: 'fact' }, gallery.where),
      MOD_ACCESS.map(access => el('li', { class: gallery.access?.[access.id] ? 'fact note' : 'fact good' }, gallery.access?.[access.id] ? access.fact : `No ${access.id}`))))
}

const orcaSection = agent => {
  if (!agent.orca) return null

  return el('section', { class: 'd-section' }, el('h3', {}, 'Orca plugin'),
    agent.orca.cover ? el('div', { class: 'd-gallery' }, el('img', { src: agent.orca.cover, alt: `${agent.name} in Orca`, loading: 'lazy' })) : null,
    el('ul', { class: 'facts' },
      el('li', { class: 'fact' }, agent.orca.official ? 'Official' : 'Community'),
      agent.orca.types.map(id => el('li', { class: 'fact' }, ORCA_TYPES.find(type => type.id === id)?.label ?? id)),
      agent.orca.capabilities.map(capability => el('li', { class: 'fact note' }, ORCA_CAPABILITIES[capability] ?? capability))))
}

const stat = (label, value, sub) => el('div', { class: 'stat' }, el('dt', {}, label), el('dd', {}, value ?? '—', sub ? [' ', el('small', {}, sub)] : null))

const openAgent = id => {
  state.open = id
  history.pushState({ drawer: (history.state?.drawer ?? 0) + 1 }, '', syncUrl())
  showDrawer()
}

const fileLinks = (agent, files) => files.slice(0, 4).flatMap((file, index) => [index > 0 ? ', ' : '', el('a', { href: `${checksRootOf(agent)}${file}`, rel: 'noopener', target: '_blank' }, el('code', {}, file))])
  .concat(files.length > 4 ? [` and ${files.length - 4} more`] : [])

const checksSection = agent => {
  if (agent.kind !== 'skill' && !isPluginKind(agent.kind)) return null

  const checks = { hooks: false, calls: [], tracking: [], ...agent.checks }
  const items = [
    ...checks.calls.filter(call => call.sends).map(call => el('li', { class: 'bad' }, el('strong', {}, `Sends data to ${call.host}`), ' from a hook: ', fileLinks(agent, call.files))),
    ...checks.calls.filter(call => !call.sends).map(call => el('li', {}, el('strong', {}, `Calls ${call.host}`), ' from a hook: ', fileLinks(agent, call.files))),
    ...checks.tracking.map(link => el('li', {}, el('strong', {}, `Tracking links to ${link.host}`), ` in ${link.files.length} ${link.files.length === 1 ? 'file' : 'files'}: `, fileLinks(agent, link.files))),
    checks.hooks && checks.calls.length === 0 ? el('li', {}, el('strong', {}, 'Runs hooks'), ' on Claude Code events. No calls to the internet found in them: ', el('a', { href: `${checksRootOf(agent)}hooks/hooks.json`, rel: 'noopener', target: '_blank' }, el('code', {}, 'hooks/hooks.json'))) : null,
    checks.note ? el('li', { class: 'fix' }, el('strong', {}, 'Note: '), checks.note) : null,
  ].filter(Boolean)

  return el('section', { class: 'd-section' }, el('h3', {}, 'Checks'),
    items.length > 0 ? el('ul', { class: 'checks' }, items) : el('p', { class: 'checks-none' }, 'No hooks, no calls to the internet and no tracking links found.'),
    el('p', { class: 'checks-fine' }, 'Found by reading the hook scripts and the agent, skill and command files. It can miss calls made in other ways, so read it before you install it.'))
}

const useRepository = ({ repo, members }) => {
  const plugins = members.filter(member => isPluginKind(member.kind))
  const parts = []

  if (plugins.length === 1) for (const step of installOf(plugins[0])) parts.push(codeBlock(step.label, step.command))
  if (members.some(member => member.kind === 'skill')) parts.push(codeBlock('Pick skills for any agent', `npx skills add ${repo}`))
  if (members.some(member => member.kind === 'bot' && !member.bot?.template)) parts.push(codeBlock('Copy the bots', `git clone https://github.com/${repo}`))

  return parts.length > 0 ? el('section', { class: 'd-section' }, el('h3', {}, 'Use it'), el('div', { class: 'steps' }, parts)) : null
}

const LISTED = 8

const contentSections = (members, current) => kindsOf(members).map(id => {
  const kind = kindOf[id]
  const listed = members.filter(member => member.kind === id).sort((a, b) => a.name.localeCompare(b.name))
  const textOf = member => el('span', {}, el('b', {}, member.name), el('span', {}, member.title || member.description))
  const rowOf = member => (member === current
    ? el('div', { class: 'this-entry', 'aria-current': 'true' }, textOf(member), el('em', {}, 'This entry'))
    : el('button', { type: 'button', onclick: () => openAgent(member.id) }, textOf(member)))
  const rows = el('div', { class: 'related plain' }, listed.slice(0, LISTED).map(rowOf))

  return el('section', { class: 'd-section' }, el('h3', {}, `${listed.length === 1 ? kind.one : kind.label} `, el('span', { class: 'd-count' }, String(listed.length))), rows,
    listed.length > LISTED ? el('button', { class: 'facet-more', type: 'button', onclick: event => {
      rows.append(...listed.slice(LISTED).map(rowOf))
      event.target.remove()
      rows.children[LISTED].focus()
    } }, `Show all ${listed.length}`) : null)
})

const useSection = agent => {
  const parts = []
  const steps = installOf(agent)

  if (agent.kind === 'role') {
    parts.push(el('p', { class: 'note' }, 'Imports straight into ', el('strong', {}, 'Paperclip'), `. ${agent.reportsTo ? `Reports to the ${agent.reportsTo}` : 'Leads its company'}, one of ${agent.teamSize} agents in `, el('a', { href: agent.from.url }, agent.from.name), '. Add ', el('code', {}, '--dry-run'), ' to preview first.'))
  }

  if (agent.kind === 'subagent') {
    parts.push(el('p', { class: 'note' }, el('strong', {}, 'Claude Code'), ' loads every file in ', el('code', {}, '.claude/agents'), '. Start a new session or run ', el('code', {}, '/agents'), ' to use it.'))
  }

  if (agent.kind === 'skill') {
    parts.push(el('p', { class: 'note' }, 'The ', el('a', { href: 'https://github.com/vercel-labs/skills' }, 'skills CLI'), ' copies the skill folder into every agent you pick, such as ', el('strong', {}, 'Claude Code'), ', Codex, OpenClaw or Hermes. The agent loads it when a task matches its description.'))
  }

  if (isPluginKind(agent.kind)) {
    parts.push(el('p', { class: 'note' }, 'Run both commands inside a ', el('strong', {}, 'Claude Code'), ' session. Its parts load as ', el('code', {}, `/${agent.plugin.name}:…`), '.'))
  }

  if (agent.kind === 'mcp') {
    parts.push(el('p', { class: 'note' }, agent.install?.length
      ? ['Run it in a terminal. Codex, Cursor, Gemini CLI and other agents that speak ', el('strong', {}, 'MCP'), ' take the same server in their own MCP settings.', agent.install.some(step => step.command.includes('<')) ? ' Replace the values in angle brackets with your own.' : '']
      : ['The setup is in the ', el('a', { href: `https://github.com/${agent.repo}` }, 'repository'), '.']))
  }

  if (agent.kind === 'orca') {
    parts.push(el('p', { class: 'note' }, 'In ', el('strong', {}, 'Orca'), ', open Plugins and search for ', el('strong', {}, agent.name), ', or open its page on orca.dev.'))
    parts.push(el('div', { class: 'links' }, el('a', { href: agent.orca.page, rel: 'noopener', target: '_blank' }, 'Open on orca.dev', el('span', { 'aria-hidden': 'true' }, '↗'))))
  }

  if (agent.kind === 'bot' && agent.bot?.template) {
    parts.push(el('p', { class: 'note' }, 'Built into ', el('strong', {}, 'Orca'), ': open Bots in the sidebar, select +, then New bot, and pick ', el('strong', {}, agent.name), '. Its schedules start turned off, and its first chat sets up the connectors', agent.bot.connectors?.length ? ` (${agent.bot.connectors.join(', ')})` : '', '.'))
  }

  if (agent.kind === 'bot' && !agent.bot?.template) {
    parts.push(el('p', { class: 'note' }, 'Copy the bot folder, then in ', el('strong', {}, 'Orca'), ' choose New bot → Import from another app… → Another app… and add the folder. Orca reads its soul, memory, abilities and schedules and shows a plan first.', agent.worksWith?.includes('openclaw') ? [' ', el('strong', {}, 'OpenClaw'), ' reads the same files from an agent workspace folder.'] : ''))
    parts.push(el('p', { class: 'note' }, el('strong', {}, 'Claude Code'), ' takes only the soul, for one session. Memory, schedules and links to other apps are left out. For a permanent subagent, save the text in ', el('code', {}, '.claude/agents'), ' with a name and a description on top.'))
  }

  if (agent.kind === 'adapter') {
    parts.push(el('p', { class: 'note' }, 'In ', el('strong', {}, 'Paperclip'), ', open Settings → Adapters → Install from npm and enter this package. Then pick it when you hire an agent.'))
    parts.push(codeBlock(null, agent.packages.npm))
  }

  if (agent.paperclip?.how === 'built-in') {
    parts.push(el('p', { class: 'note' }, 'Built into ', el('strong', {}, 'Paperclip'), ': choose ', agent.paperclip.types.flatMap((type, index) => [index > 0 ? ' or ' : '', el('strong', {}, ADAPTER_LABELS[type] ?? type), ' (', el('code', {}, type), ')']), ' as the adapter when you hire an agent.'))
  }

  if (agent.paperclip?.how === 'community') {
    const adapters = agent.paperclip.packages.map(name => agents.find(one => one.kind === 'adapter' && one.packages.npm === name))

    parts.push(el('p', { class: 'note' }, 'Runs in ', el('strong', {}, 'Paperclip'), ' through a community adapter:'))
    parts.push(el('div', { class: 'related' }, adapters.filter(Boolean).map(relatedButton)))
  }

  if (agent.paperclip?.how === 'company') {
    parts.push(el('p', { class: 'note' }, 'Ready for ', el('strong', {}, 'Paperclip'), ' as a whole company: ', el('a', { href: agent.paperclip.company.url }, agent.paperclip.company.name), '. Its agents are under Paperclip agents.'))
  }

  if (agent.kind !== 'adapter') for (const step of steps) parts.push(codeBlock(step.label, step.command))

  return parts.length > 0 ? el('section', { class: 'd-section' }, el('h3', {}, 'Use it'), el('div', { class: 'steps' }, parts)) : null
}

const relatedButton = agent => el('button', { type: 'button', onclick: () => openAgent(agent.id) },
  avatar(agent),
  el('span', {}, el('b', {}, agent.name), el('span', {}, agent.title || agent.description)),
  el('em', {}, agent.stars >= 0 ? `★ ${compact.format(agent.stars)}` : agent.dl >= 0 ? `${compact.format(agent.dl)}/mo` : ''))

const linkTo = ([label, href]) => el('a', { href, rel: 'noopener', target: '_blank' }, label, el('span', { 'aria-hidden': 'true' }, '↗'))

const linksOf = agent => [
  agent.file ? ['Source file', agent.file] : null,
  agent.repo ? ['Repository', `https://github.com/${agent.repo}`] : null,
  agent.kind === 'role' ? ['Company', agent.from.url] : null,
  agent.orca ? ['orca.dev', agent.orca.page] : null,
  agent.packages?.npm ? ['npm', `https://www.npmjs.com/package/${agent.packages.npm}`] : null,
  agent.packages?.pypi ? ['PyPI', `https://pypi.org/project/${agent.packages.pypi}/`] : null,
  agent.url && !agent.url.includes('npmjs.com') ? ['Website', agent.url] : agent.r?.homepage ? ['Website', agent.r.homepage] : null,
].filter(Boolean)

const renderDrawer = agent => {
  const repo = agent.r
  const growth = repo?.growth
  const week = repo?.week
  const change = agent.downloads ? downloadChange(agent.downloads) : null
  const weeksAgo = new Date(Date.now() - 12 * 7 * DAY)
  const siblings = agent.members ? [] : (groups.get(sourceOf(agent)) ?? []).filter(one => one !== agent).sort((a, b) => a.tier - b.tier).slice(0, 6)
  const ranked = Object.entries(agent.ranks ?? {})
  const repository = agent.members ? null : repositoryOf(agent.repo)
  const inside = agent.members ?? (repository && agent === mainOf(agent.repo) ? repository.members : null)

  return [
    el('header', { class: 'd-head' },
      avatar(agent),
      el('div', {},
        el('span', { class: 'kind-pill' }, agent.members ? 'Repository' : kindOf[agent.kind].one),
        el('h2', { id: 'drawer-title' }, agent.name),
        el('div', { class: 'd-sub' }, agent.kind === 'role' ? [agent.title ? `${agent.title} at ` : 'At ', el('a', { href: agent.from.url }, agent.from.name)] : agent.members ? tallyOf(agent.members) : fromLine(agent))),
      el('button', { class: 'd-close', type: 'button', 'aria-label': 'Close', onclick: closeDrawer },
        el('span', { 'aria-hidden': 'true', style: 'font-size:20px;line-height:1' }, '×'))),
    el('div', { class: 'd-body' },
      el('div', {},
        el('p', { class: 'd-desc' }, agent.description ?? (hasTexts ? null : 'Loading the description…')),
        el('div', { class: 'd-tags' },
          agent.members ? null : el('span', { class: 'host', style: 'border-style:dashed', title: 'Category' }, categoryOf[agent.category]?.label ?? agent.category),
          (agent.worksWith ?? []).map(hostChip),
          agent.members ? flagsOf(agent) : null)),
      gallerySection(agent),
      orcaSection(agent),
      hasTexts ? [checksSection(agent), agent.members ? useRepository(agent) : useSection(agent)] : null,
      ranked.length > 0 ? el('section', { class: 'd-section' }, el('h3', {}, 'Top 100 on GitHub'),
        el('div', { class: 'ranks' }, ranked.map(([id, rank]) => el('span', { class: 'rank-badge' }, el('b', {}, `#${rank}`), `in ${rankings.find(ranking => ranking.id === id)?.label ?? id}`)))) : null,
      el('section', { class: 'd-section' }, el('h3', { class: 'd-numbers' }, 'Numbers', agent.r ? liveBadge(agent) : null),
        el('dl', { class: 'stats' },
          stat('Stars', agent.stars >= 0 ? el('span', { 'data-stars': agent.repo, 'data-format': 'whole' }, el('span', {}, whole.format(agent.stars))) : null),
          stat('This month', growth ? `${growth.gained >= 0 ? '+' : ''}${whole.format(growth.gained)}` : null, growth ? `since ${shortDate(growth.since)}` : null),
          stat('This week', week ? `${week.gained >= 0 ? '+' : ''}${whole.format(week.gained)}` : null, week ? `since ${shortDate(week.since)}` : null),
          agent.downloads ? stat('Downloads', compact.format(agent.downloads.last30), change !== null ? `${change > 0 ? '+' : ''}${change}% · 30 days` : '30 days')
            : stat('Forks', agent.forks >= 0 ? whole.format(agent.forks) : null),
          stat('Open issues', agent.issues >= 0 ? whole.format(agent.issues) : null),
          stat('Language', agent.lang || null),
          stat('License', agent.license || null, LICENSES.find(license => license.id === agent.licenseKind)?.label),
          stat('Created', agent.createdAt ? longDate(agent.createdAt) : null),
          stat('Last update', agent.updatedAt ? ageOf(agent.updatedAt) : null),
          agent.kind === 'role' ? stat('Skills', String(agent.skills))
            : agent.kind === 'subagent' ? stat('Model', agent.model || 'inherit')
            : agent.kind === 'skill' ? stat('Files', String(agent.files))
            : isPluginKind(agent.kind) ? stat('Contains', contentsOf(agent) || 'nothing listed')
            : agent.kind === 'mcp' ? (agent.runs?.length ? stat('Runs as', agent.runs.map(run => MCP_RUNS[run] ?? run).join(', ')) : null)
            : agent.kind === 'orca' ? stat('Version', agent.orca.version ? `v${agent.orca.version}` : null)
            : agent.kind === 'bot' ? (agent.bot?.template ? stat('Needs', agent.bot.connectors?.join(', ') || 'nothing') : stat('Abilities', String(agent.bot?.skills ?? 0)))
            : agent.downloads && agent.forks >= 0 ? stat('Forks', whole.format(agent.forks)) : null)),
      repo?.commits || agent.downloads ? el('section', { class: 'd-section' }, el('h3', {}, 'Last 12 weeks'),
        el('div', { class: 'charts' },
          repo?.commits ? barChart('Commits per week', repo.commits, `${whole.format(agent.activity)} commits`, shortDate(weeksAgo)) : null,
          agent.downloads ? barChart(`Downloads per week on ${agent.downloads.registry}`, agent.downloads.weekly, `${compact.format(sum(agent.downloads.weekly))} total`, shortDate(weeksAgo)) : null)) : null,
      inside ? contentSections(inside, agent) : null,
      el('section', { class: 'd-section' }, el('h3', {}, 'Links'), el('div', { class: 'links' }, linksOf(agent).map(linkTo))),
      siblings.length > 0 && !inside ? el('section', { class: 'd-section' }, el('h3', { class: 'd-numbers' }, `More from ${agent.from?.name ?? agent.repo}`, repository ? el('button', { class: 'facet-more', type: 'button', onclick: () => openAgent(repository.id) }, `All ${repository.members.length} entries`) : null), el('div', { class: 'related' }, siblings.map(relatedButton))) : null),
  ]
}

let returnFocus = null

// The page itself has to stay the scroller: overflow on the body would let go of everything sticky.
const lockScroll = locked => { document.documentElement.style.overflow = locked ? 'hidden' : '' }

const showDrawer = () => {
  const agent = itemOf(state.open)
  const drawer = $('drawer')

  if (!agent) {
    hideDrawer()
    return
  }

  if (drawer.hidden) returnFocus = document.activeElement
  drawer.replaceChildren(...renderDrawer(agent))
  drawer.scrollTop = 0
  drawer.hidden = false
  $('scrim').hidden = false
  lockScroll(true)
  requestAnimationFrame(() => {
    drawer.classList.add('is-in')
    $('scrim').classList.add('is-in')
  })
  drawer.focus({ preventScroll: true })
  document.title = `${agent.name} · Awesome Agents`
  askGitHub(agent)

  for (const row of document.querySelectorAll('#rows tr, #grid .card[data-id]')) row.classList.toggle('is-open', row.dataset.id === agent.id || row.querySelector('.agent-name')?.dataset.open === agent.id)
}

const hideDrawer = () => {
  const drawer = $('drawer')

  drawer.classList.remove('is-in')
  $('scrim').classList.remove('is-in')
  lockScroll(false)
  document.title = pageTitle()
  for (const row of document.querySelectorAll('#rows tr.is-open, #grid .card[data-id].is-open')) row.classList.remove('is-open')
  setTimeout(() => {
    if (!drawer.classList.contains('is-in')) {
      drawer.hidden = true
      $('scrim').hidden = true
    }
  }, 220)
  returnFocus?.focus?.({ preventScroll: true })
  returnFocus = null
}

function closeDrawer() {
  if (history.state?.drawer) {
    history.go(-history.state.drawer)
    return
  }

  state.open = null
  history.replaceState(null, '', syncUrl())
  hideDrawer()
}

const readUrl = () => {
  const params = new URLSearchParams(location.search)
  const sort = params.get('sort') ?? ''
  // Older links can hold growth, which sorted like trending.
  const id = sort.replace(/^-/, '').replace(/^growth$/, 'trending')

  Object.assign(state, DEFAULTS, { open: null })
  const listOf = (name, valid) => [...new Set((params.get(name) ?? '').split(',').filter(Boolean).filter(valid))]
  const listOfAny = (names, valid) => [...new Set(names.flatMap(name => listOf(name, valid)))]
  // Older links name the type kind, kinds or category and the category topic. Type and category ids never overlap.
  const types = listOfAny(['type', 'category', 'kind', 'kinds'], id => id in kindOf)
  const picked = types.filter(id => PICKED_KINDS.includes(id))

  if (picked.length > 1) state.kinds = picked
  else state.kind = types[0] ?? kinds.find(kind => location.pathname === new URL(kindPath(kind.id), ROOT).pathname)?.id ?? DEFAULTS.kind

  state.orcaSource = listOf('orcaSource', id => ORCA_SOURCES.some(source => source.id === id))
  state.orcaType = listOf('orcaType', id => ORCA_TYPES.some(type => type.id === id))
  state.guideForm = listOf('guideForm', id => GUIDE_FORMS.some(form => form.id === id))
  state.botGroup = listOf('botGroup', group => agents.some(agent => agent.bot?.group === group))
  state.modCategory = listOf('modCategory', id => MOD_CATEGORIES.some(category => category.id === id))
  state.modWhere = listOf('modWhere', where => agents.some(agent => agent.gallery?.where === where))
  if (UNRANKED.has(state.kind)) state.sort = 'updated'

  state.host = listOf('runs', id => PLATFORMS.some(host => host.id === id))
  state.category = listOfAny(['category', 'topic'], id => id in categoryOf)
  state.license = listOf('license', id => LICENSES.some(license => license.id === id))
  state.lang = listOf('lang', lang => agents.some(agent => agent.lang === lang))
  state.privacy = listOf('privacy', id => privacyOf(state.kind).some(fact => fact.id === id))
  for (const key of RANGE_KEYS) {
    const { steps } = RANGES[key]
    const parts = (params.get(key) ?? '').split('-')
    // Older links held one step: a minimum for stars, a maximum age for updated.
    const ends = parts.length === 2 ? parts : key === 'updated' ? ['0', parts[0]] : [parts[0], '']
    const range = ends.map(end => (end === '' ? steps.length - 1 : steps.indexOf(Number(end))))

    if (range[0] >= 0 && range[0] < range[1]) state[key] = range
  }
  state.query = params.get('q') ?? ''

  if (id in SORTS) {
    state.sort = id
    state.descending = SORTS[id].value ? sort.startsWith('-') : true
  }

  if (byId.has(params.get('agent'))) state.open = params.get('agent')
  else if (repositoryOf(params.get('repo'))) state.open = `${REPO_ID}${params.get('repo')}`
  if (VIEWS.includes(params.get('view'))) view = params.get('view')
  $('search').value = state.query
}

const LIVE_EVERY = 5 * 60_000
const LIVE_FRESH = 3 * 3_600_000
const live = { at: null, checked: Date.now() }
const flashes = new Map()
const askedGitHub = new Map()
let gitHubWaitUntil = 0
const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches

const agoOf = date => {
  const minutes = Math.round((Date.now() - new Date(date).getTime()) / 60_000)

  if (minutes < 1) return 'just now'
  if (minutes < 60) return relative.format(-minutes, 'minute')

  return relative.format(-Math.round(minutes / 60), 'hour')
}

const applyRepo = (name, next) => {
  const repo = repos[name]

  if (!repo) return false

  const fresh = Object.fromEntries(Object.entries(next).filter(([key, value]) => value !== undefined && value !== null && repo[key] !== value))

  if (Object.keys(fresh).length === 0) return false

  if ('stars' in fresh) {
    // Growth counts from a fixed snapshot, so it moves with the stars.
    if (repo.growth) repo.growth = { ...repo.growth, gained: repo.growth.gained + fresh.stars - repo.stars }
    if (repo.week) repo.week = { ...repo.week, gained: repo.week.gained + fresh.stars - repo.stars }
    flashes.set(name, { from: flashes.get(name)?.from ?? repo.stars, to: fresh.stars })
  }

  Object.assign(repo, fresh)
  for (const agent of byRepo.get(name) ?? []) deriveNumbers(agent)

  return true
}

const applyLive = file => {
  if (!file?.at || (live.at && file.at <= live.at)) return []

  live.at = file.at

  return Object.entries(file.repos)
    .filter(([name, [stars, forks, issues, pushed]]) => applyRepo(name, { stars, forks, issues, pushed }))
    .map(([name]) => name)
}

const tween = (node, from, to, format) => {
  const start = performance.now()
  const step = now => {
    const progress = Math.min(1, (now - start) / 1400)

    node.textContent = format(Math.round(from + (to - from) * (1 - (1 - progress) ** 3)))
    if (progress < 1) requestAnimationFrame(step)
  }

  requestAnimationFrame(step)
}

const showFlashes = () => {
  for (const [name, { from, to }] of flashes) {
    for (const cell of document.querySelectorAll(`[data-stars="${CSS.escape(name)}"]`)) {
      const format = cell.dataset.format === 'whole' ? whole.format : compact.format
      const delta = el('span', { class: `delta ${to >= from ? 'up' : 'down'}`, 'aria-hidden': 'true' }, `${to >= from ? '+' : '−'}${whole.format(Math.abs(to - from))}`)

      const number = cell.firstElementChild ?? cell

      cell.classList.remove('flash')
      void cell.offsetWidth
      cell.classList.add('flash')
      cell.append(delta)
      setTimeout(() => delta.remove(), 4000)
      if (motion) tween(number, from, to, format)
    }
  }

  flashes.clear()
}

const redrawDrawer = agent => {
  const drawer = $('drawer')

  if (drawer.hidden) return

  const top = drawer.scrollTop

  keepFocus(() => drawer.replaceChildren(...renderDrawer(agent)))
  drawer.scrollTop = top
}

const refreshViews = names => {
  if (names.length === 0) return

  renderRows()

  const agent = itemOf(state.open)

  if (agent && names.includes(agent.repo)) redrawDrawer(agent)
  showFlashes()
}

const addTexts = texts => {
  if (!texts) return

  for (const agent of agents) {
    Object.assign(agent, texts.agents[agent.id])
    agent.haystack = undefined
  }
  for (const [name, repo] of Object.entries(repos)) Object.assign(repo, texts.repos[name])
  hasTexts = true

  if (state.query) render()
  else renderRows()

  const open = itemOf(state.open)

  if (open) redrawDrawer(open)
}

const renderLive = () => {
  const fresh = live.at && Date.now() - Date.parse(live.at) < LIVE_FRESH
  const tally = `${kinds.map(kind => `${whole.format(agents.filter(agent => agent.kind === kind.id).length)} ${inText(kind.label)}`).join(', ')} from ${whole.format(Object.keys(repos).length)} repositories`

  $('eyebrow').title = fresh ? `Stars from ${agoOf(live.at)}. ${tally}` : `Updated ${longDate(data.generatedAt)}. ${tally}`
  $('eyebrow').replaceChildren(
    el('span', { class: fresh ? 'dot is-live' : 'dot', 'aria-hidden': 'true' }),
    ...(fresh ? [el('strong', { class: 'live-word' }, 'Live'), el('span', { class: 'ago' }, ` · ${agoOf(live.at)}`)] : [el('span', { class: 'ago' }, longDate(data.generatedAt))]))
}

const pollLive = async () => {
  live.checked = Date.now()
  refreshViews(applyLive(await liveFile()))
  renderLive()
  if (!hasTexts) addTexts(await textsFile())
}

function liveBadge(agent) {
  const asked = askedGitHub.get(agent.repo)

  if (asked && Date.now() - asked < 10 * 60_000) return el('span', { class: 'live-badge is-live' }, `Live from GitHub · ${agoOf(asked)}`)

  return el('span', { class: 'live-badge' }, live.at ? `Snapshot ${agoOf(live.at)}` : `Snapshot from ${longDate(data.generatedAt)}`)
}

// Without a token GitHub allows 60 calls an hour per visitor, so each repository is asked at most once a minute.
async function askGitHub(agent) {
  const name = agent.repo
  const badge = () => $('drawer').querySelector('.live-badge')

  if (!name || !repos[name] || Date.now() - (askedGitHub.get(name) ?? 0) < 60_000 || Date.now() < gitHubWaitUntil) return

  badge()?.replaceChildren('Asking GitHub…')
  badge()?.classList.add('is-busy')

  try {
    const response = await fetch(`https://api.github.com/repos/${name}`, { headers: { accept: 'application/vnd.github+json' } })

    if (!response.ok) {
      if (response.status === 403 || response.status === 429) gitHubWaitUntil = Number(response.headers.get('x-ratelimit-reset')) * 1000 || Date.now() + 10 * 60_000
      throw new Error(`GitHub ${response.status}`)
    }

    const answer = await response.json()

    askedGitHub.set(name, Date.now())
    refreshViews(applyRepo(name, { stars: answer.stargazers_count, forks: answer.forks_count, pushed: answer.pushed_at }) ? [name] : [])
  } catch {}

  if (itemOf(state.open)?.repo === name) badge()?.replaceWith(liveBadge(agent))
}

const setupTheme = () => {
  $('theme').addEventListener('click', () => {
    const current = document.documentElement.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    const next = current === 'dark' ? 'light' : 'dark'

    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('theme', next)
    } catch {}
  })
}

setupTheme()

applyLive(firstLive)
flashes.clear()
renderLive()
$('generated').textContent = `Data from ${longDate(data.generatedAt)}.`
$('search').placeholder = `Search ${whole.format(agents.length)} skills, plugins, MCP servers and agents`

$('search').addEventListener('input', event => {
  state.query = event.target.value.trim()
  shown = PAGE
  render()
})

$('sort').addEventListener('click', event => {
  event.stopPropagation()
  sortOpen = !sortOpen
  if (sortOpen) showColumns(false)
  renderSort()
})

$('columns').addEventListener('click', () => {
  sortOpen = false
  renderSort()
  showColumns(!columnsOpen)
})
// Every change draws the menu again, so the clicked button is gone before the page could see that it was inside.
$('columns-pick').addEventListener('click', event => event.stopPropagation())
$('columns-pick').addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !columnsOpen) return
  event.stopPropagation()
  showColumns(false)
  $('columns').focus()
})
dragToMove($('head'), 'x', placeColumn)
new ResizeObserver(fitFrame).observe($('results'))

$('reset').addEventListener('click', reset)

const showFacets = open => {
  $('facets').classList.toggle('is-open', open)
  $('facets-scrim').hidden = !open
  $('facets-open').setAttribute('aria-expanded', String(open))
  requestAnimationFrame(() => $('facets-scrim').classList.toggle('is-in', open))
  lockScroll(open)
  if (open) $('facets-close').focus()
  else $('facets-open').focus({ preventScroll: true })
}

$('facets-open').addEventListener('click', () => showFacets(true))
for (const id of ['facets-close', 'facets-done', 'facets-scrim']) $(id).addEventListener('click', () => showFacets(false))

$('more').addEventListener('click', () => {
  shown += PAGE
  renderRows()
})

$('expand').addEventListener('click', () => {
  expandAll = !expandAll
  flipped.clear()
  remember('expand-all', expandAll ? '1' : '0')
  renderRows()
})

document.addEventListener('click', event => {
  if (columnsOpen) showColumns(false)
  if (sortOpen && !event.target.closest('.sort-pick')) {
    sortOpen = false
    renderSort()
  }
})

for (const button of document.querySelectorAll('[data-view]')) {
  button.addEventListener('click', () => {
    view = button.dataset.view
    renderRows()
    history.replaceState(history.state, '', syncUrl())
  })
}

const toggleAll = event => {
  const id = event.target.closest('[data-all]')?.dataset.all

  if (!id) return false

  if (allMembers.has(id)) allMembers.delete(id)
  else allMembers.add(id)
  renderRows()

  return true
}

$('grid').addEventListener('click', event => {
  const toggleButton = event.target.closest('[data-toggle]')

  if (toggleButton) {
    const id = toggleButton.dataset.toggle

    if (flipped.has(id)) flipped.delete(id)
    else flipped.add(id)
    renderRows()

    return
  }

  if (toggleAll(event)) return

  const link = event.target.closest('a[data-open]')

  if (link && (event.metaKey || event.ctrlKey || event.shiftKey || event.button === 1)) return
  if (event.target.closest('button, a:not([data-open]), code')) return

  const target = event.target.closest('[data-id]')

  if (!target) return

  event.preventDefault()
  openAgent(target.dataset.id)
})

$('rows').addEventListener('click', event => {
  if (toggleAll(event)) return

  const bundleRow = event.target.closest('tr[data-bundle]')

  if (bundleRow && !event.target.closest('a')) {
    const id = bundleRow.dataset.bundle

    if (flipped.has(id)) flipped.delete(id)
    else flipped.add(id)
    renderRows()

    return
  }

  const link = event.target.closest('a[data-open]')

  if (link && (event.metaKey || event.ctrlKey || event.shiftKey || event.button === 1)) return

  const row = event.target.closest('tr[data-id]')
  const id = row?.dataset.id ?? link?.dataset.open

  if (!id || (event.target.closest('a') && !link)) return

  event.preventDefault()
  openAgent(id)
})

$('scrim').addEventListener('click', closeDrawer)

addEventListener('popstate', () => {
  readUrl()
  render()
  if (state.open) showDrawer()
  else if (!$('drawer').hidden) hideDrawer()
})

addEventListener('keydown', event => {
  const drawerOpen = !$('drawer').hidden

  if (event.key === 'Escape' && $('facets').classList.contains('is-open')) {
    showFacets(false)
    return
  }

  if (event.key === 'Escape' && drawerOpen) {
    event.preventDefault()
    closeDrawer()
    return
  }

  if (event.key === 'Tab' && drawerOpen) {
    const focusable = [...$('drawer').querySelectorAll('a[href], button:not([disabled])')]
    const [first, last] = [focusable[0], focusable.at(-1)]

    if (event.shiftKey && (document.activeElement === first || document.activeElement === $('drawer'))) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }

    return
  }

  if (event.key === '/' && !drawerOpen && !['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
    event.preventDefault()
    $('search').focus()
    $('search').select()
  }
})

new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting) && shown < list.length && shown < PAGE * 6) {
    shown += PAGE
    renderRows()
  }
}, { rootMargin: '600px' }).observe($('more'))

addEventListener('scroll', markStuck, { passive: true })

setInterval(() => {
  if (document.visibilityState === 'visible') pollLive()
}, LIVE_EVERY)
setInterval(renderLive, 30_000)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && Date.now() - live.checked > LIVE_EVERY) pollLive()
})

readUrl()
renderResults()
if (state.open) showDrawer()
// Counting for the filters takes longer than the rows, so the rows are painted first.
if (!document.hidden) await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve)))
renderFilters()
addTexts(await firstTexts)
