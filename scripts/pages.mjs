import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { GUIDE_FORMS, HOSTS, LICENSES, MOD_CATEGORIES, ORCA_SOURCES, ORCA_TYPES, STANDALONE, licenseKindOf, licensesOf } from '../site/filters.js'
import { installOf } from '../site/install.js'
import { agentPath as pathOfAgent, inText, kindHeading, kindPath as pathOfKind, kindTitle } from '../site/kinds.js'

const [site = 'public'] = process.argv.slice(2)
const SITE = 'https://t-ai-labs.github.io/awesome-agents/'
const LISTED = 200
const hostLabel = id => HOSTS.find(host => host.id === id)?.label ?? id

const { generatedAt, kinds, categories, repos, agents } = JSON.parse(readFileSync(join(site, 'data', 'agents.json'), 'utf8'))
const kindOf = Object.fromEntries(kinds.map(kind => [kind.id, kind]))
const categoryOf = Object.fromEntries(categories.map(category => [category.id, category]))
const whole = new Intl.NumberFormat('en')
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const longDate = value => new Date(value).toLocaleDateString('en', { dateStyle: 'long', timeZone: 'UTC' })
const day = value => new Date(value).toISOString().slice(0, 10)

const escape = text => String(text ?? '').replace(/[&<>"']/g, letter => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[letter])
const shorten = (text, length) => {
  const plain = String(text ?? '').replace(/\s+/g, ' ').trim()

  if (plain.length <= length) return plain

  const space = plain.lastIndexOf(' ', length - 1)

  return `${plain.slice(0, space > length / 2 ? space : length - 1).replace(/[,.;:–—-]+$/, '')}…`
}
const jsonLd = value => `<script type="application/ld+json">${JSON.stringify(value).replace(/</g, '\\u003c')}</script>`

const kindPath = kind => pathOfKind(kind.id)
const agentPath = agent => pathOfAgent(agent.id)
const repoOf = agent => (agent.repo ? repos[agent.repo] ?? null : null)
const starsOf = agent => repoOf(agent)?.stars ?? -1
const ownerImage = (agent, size, loading = 'lazy') => (agent.avatar || agent.repo ? `<img class="page-avatar" src="${escape(agent.avatar ?? `https://github.com/${agent.repo.split('/')[0]}.png?size=${size * 2}`)}" width="${size}" height="${size}" alt="" loading="${loading}" onerror="this.remove()">` : '')
const byStars = (a, b) => starsOf(b) - starsOf(a) || a.name.localeCompare(b.name)

const byRepo = new Map()

for (const agent of agents) if (agent.repo) byRepo.set(agent.repo, [...(byRepo.get(agent.repo) ?? []), agent])

const baseTitle = agent => {
  const source = agent.from?.name

  return `${agent.name}: ${kindOf[agent.kind].one}${source && source !== agent.name ? ` from ${source}` : ''}`
}
const NAMES = [agent => agent.file?.match(/github\.com\/([^/]+\/[^/]+)\/blob\//)?.[1], agent => agent.repo, agent => agent.packages?.npm, agent => agent.packages?.pypi]
const filePartsOf = agent => (agent.file?.match(/\/blob\/[^/]+\/(.+)$/)?.[1] ?? '').split('/')
// Entries that would share a title get the part that tells them apart: their repository or package, or else the folders their files differ in.
const distinctOf = group => {
  const name = NAMES.find(nameOf => group.every(nameOf) && new Set(group.map(nameOf)).size === group.length)

  if (name) return group.map(name)

  const parts = group.map(filePartsOf)
  const shortest = Math.min(...parts.map(one => one.length))
  let head = 0
  let tail = 0

  while (head < shortest && parts.every(one => one[head] === parts[0][head])) head++
  while (tail < shortest - head && parts.every(one => one.at(-1 - tail) === parts[0].at(-1 - tail))) tail++

  return parts.map((one, index) => one.slice(head, one.length - tail).join('/').replace(/\.md$/i, '') || group[index].id)
}
const titleOf = new Map()
const byTitle = Map.groupBy(agents, baseTitle)

for (const [title, group] of byTitle) {
  if (group.length === 1) titleOf.set(group[0].id, title)
  else distinctOf(group).forEach((part, index) => titleOf.set(group[index].id, `${title} (${part})`))
}

const rootOf = path => '../'.repeat(path.split('/').filter(Boolean).length)

// The same tabs as in app.js, where the plugins of every app share one.
const PLUGIN_APPS = [['plugin', 'Claude Code'], ['mod', 'Claude Code mods'], ['orca', 'Orca'], ['adapter', 'Paperclip']]
const TABS = ['runtime', 'skill', 'mcp', 'plugin', 'bot', 'role', 'subagent', 'tool', 'builder', 'framework', 'guide'].filter(id => id in kindOf)
const isPlugin = id => PLUGIN_APPS.some(([plugin]) => plugin === id)
const countOf = Object.fromEntries(kinds.map(kind => [kind.id, agents.filter(agent => agent.kind === kind.id).length]))
// A type added in data/kinds.json has no entries and no page before the next daily run.
const PLUGINS = PLUGIN_APPS.filter(([id]) => countOf[id] > 0)
const pluginCount = PLUGINS.reduce((sum, [id]) => sum + countOf[id], 0)

const navLink = (css, href, label, count, current) => `<a class="${css}${current ? ' is-current' : ''}" href="${href}"${current ? ' aria-current="true"' : ''}>${escape(label)}<small>${compact.format(count)}</small></a>`

const tabsRow = (current, root) => `<div class="tabs-row">${navLink('tab', root, 'All', agents.length, false)}${TABS.map(id => (id === 'plugin'
      ? navLink('tab', `${root}${pathOfKind(id)}`, 'Plugins', pluginCount, isPlugin(current))
      : navLink('tab', `${root}${pathOfKind(id)}`, kindOf[id].label, countOf[id], id === current))).join('')}</div>`

const tabs = (current, root) => `<nav class="page-tabs" aria-label="Types">
    ${tabsRow(current, root)}
  </nav>`

const pluginChips = (current, root) => (isPlugin(current) ? `
    <nav class="type-sub" aria-label="Plugins for"><span class="type-sub-label">For</span>${PLUGINS.map(([id, label]) => navLink('chip', `${root}${pathOfKind(id)}`, label, countOf[id], id === current)).join('')}</nav>` : '')

const FILTERS_SHOWN = 6
const LANGUAGES_SHOWN = 20
const STARS = [['100+', '100-', 100], ['1K+', '1000-', 1000], ['10K+', '10000-', 10000], ['100K+', '100000-', 100000]]
const UPDATED = [['Past day', '0-1', 1], ['Past week', '0-7', 7], ['Past month', '0-30', 30], ['Past 3 months', '0-90', 90], ['Past year', '0-365', 365]]
const updatedOf = agent => agent.orca?.updated ?? repoOf(agent)?.pushed ?? agent.published?.modified
const licensesIn = agent => {
  const license = agent.license ?? repoOf(agent)?.license

  return licensesOf({ license, licenseKind: agent.licenseKind ?? licenseKindOf(license) })
}

const filterGroup = (kind, title, key, items, shut = false) => {
  const listed = items.filter(item => item.count > 0)

  if (listed.length === 0) return ''

  const link = ({ value, label, count, nested }) => `<a${nested ? ' class="is-nested"' : ''} rel="nofollow" href="{root}${pathOfKind(kind.id)}?${key}=${encodeURIComponent(value)}">${escape(label)}<small>${whole.format(count)}</small></a>`
  const all = shut || listed.length <= FILTERS_SHOWN + 2
  const first = all ? listed : listed.slice(0, FILTERS_SHOWN)
  const rest = all ? '' : `<details class="facet-rest"><summary class="facet-more">See all ${listed.length}</summary><div class="facet-items">${listed.slice(FILTERS_SHOWN).map(link).join('')}</div></details>`

  return `<details class="facet"${shut ? '' : ' open'}><summary>${title}</summary><div class="facet-items">${first.map(link).join('')}</div>${rest}</details>`
}

const byCount = (a, b) => b.count - a.count

// The current type leads back to all types, as if its tick were taken away.
const typeGroup = kind => {
  const link = ({ id, label, count, current, nested }) => `<a${nested ? ' class="is-nested"' : ''} href="{root}${current ? '' : pathOfKind(id)}"${current ? ' aria-current="true" title="Show all types"' : ''}>${escape(label)}<small>${whole.format(count)}</small></a>`
  const apps = isPlugin(kind.id) ? PLUGINS.map(([id, label]) => ({ id, label, count: countOf[id], current: id === kind.id, nested: true })) : []
  const types = [...TABS, 'project']
    .map(id => (id === 'plugin' ? { id, label: 'Plugins', count: pluginCount, current: isPlugin(kind.id) } : { id, label: kindOf[id].label, count: countOf[id], current: id === kind.id }))
    .filter(type => type.count > 0)
    .sort(byCount)

  return `<details class="facet" open><summary>Type</summary><div class="facet-items">${types.flatMap(type => (type.id === 'plugin' ? [type, ...apps] : [type])).map(link).join('')}</div></details>`
}

const filterGroups = kind => {
  const members = agents.filter(agent => agent.kind === kind.id)
  const tally = valuesOf => {
    const counts = new Map()

    for (const member of members) for (const value of [].concat(valuesOf(member) ?? [])) counts.set(value, (counts.get(value) ?? 0) + 1)

    return counts
  }
  const known = (list, valuesOf) => {
    const counts = tally(valuesOf)

    return list.map(({ id, label, family }) => ({ value: id, label, count: counts.get(id) ?? 0, nested: Boolean(family) }))
  }
  const named = valuesOf => [...tally(valuesOf)].map(([value, count]) => ({ value, label: value, count })).sort(byCount)
  const platforms = known([...HOSTS, STANDALONE], member => (member.worksWith?.length ? member.worksWith : member.kind === 'guide' ? [] : [STANDALONE.id])).sort(byCount)
  const age = member => (updatedOf(member) ? (Date.parse(generatedAt) - Date.parse(updatedOf(member))) / 86_400_000 : Infinity)

  return [
    typeGroup(kind),
    ...(kind.id === 'orca' ? [
      filterGroup(kind, 'Source', 'orcaSource', known(ORCA_SOURCES, member => (member.orca?.official ? 'official' : 'community'))),
      filterGroup(kind, 'Plugin type', 'orcaType', known(ORCA_TYPES, member => member.orca?.types).sort(byCount)),
    ] : kind.id === 'bot' ? [filterGroup(kind, 'Bot category', 'botGroup', named(member => member.bot?.group))]
      : kind.id === 'mod' ? [filterGroup(kind, 'Mod category', 'modCategory', known(MOD_CATEGORIES, member => member.gallery?.category))]
      : kind.id === 'guide' ? [filterGroup(kind, 'Format', 'guideForm', known(GUIDE_FORMS, member => member.guide?.form).sort(byCount))]
      : []),
    ['orca', 'bot', 'mod'].includes(kind.id) ? '' : filterGroup(kind, 'Category', 'topic', known(categories, member => member.category).sort(byCount)),
    filterGroup(kind, 'Stars', 'stars', STARS.map(([label, value, least]) => ({ label, value, count: members.filter(member => starsOf(member) >= least).length }))),
    // Types whose entries all share one set of platforms have nothing to narrow here.
    platforms.some(({ count }) => count > 0 && count < members.length) ? filterGroup(kind, 'Platform', 'runs', platforms) : '',
    filterGroup(kind, 'Updated', 'updated', UPDATED.map(([label, value, days]) => ({ label, value, count: members.filter(member => age(member) < days).length }))),
    filterGroup(kind, 'License', 'license', known(LICENSES, licensesIn), true),
    filterGroup(kind, 'Language', 'lang', named(member => repoOf(member)?.language).slice(0, LANGUAGES_SHOWN), true),
  ].join('')
}

// Written into the page while it loads, so it does not flicker in, and kept once per type instead of in every one of the pages.
const filterScript = kind => `{
  const here = document.currentScript
  here.insertAdjacentHTML('beforebegin', ${JSON.stringify(`<div class="facets-head"><h2 id="facets-title">Filters</h2><button class="d-close facets-close" id="facets-close" type="button" aria-label="Close filters"><span aria-hidden="true">×</span></button></div><div class="facet-list">${filterGroups(kind)}</div>`)}.replaceAll('{root}', new URL('..', here.src).pathname))
}
`

mkdirSync(join(site, 'filters'), { recursive: true })
for (const kind of kinds) writeFileSync(join(site, 'filters', `${kind.id}.js`), filterScript(kind))

const SHARE_IMAGE = { file: 'og.png', alt: 'The Awesome Agents site: type tabs and a ranked table of AI agents, skills and MCP servers with stars, trending and activity' }

const page = ({ path, kind, title, description, body, data, image = SHARE_IMAGE, dataFrom = generatedAt }) => {
  const root = rootOf(path)

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${SITE}${path}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Awesome Agents">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${SITE}${path}">
  <meta property="og:image" content="${SITE}${image.file}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escape(image.alt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="color-scheme" content="dark light">
  <link rel="icon" href="${root}favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${root}style.css">
  <script>try { const t = localStorage.getItem('theme'); if (t) document.documentElement.dataset.theme = t } catch {}</script>
  ${data.map(jsonLd).join('\n  ')}
</head>
<body>
  <a class="skip" href="#content">Skip to the content</a>
  <header class="top">
    <div class="top-inner">
      <a class="brand" href="${root}" aria-label="Awesome Agents, home"><img src="${root}favicon.svg" width="24" height="24" alt=""><span>Awesome Agents</span></a>
      <form class="search" role="search" action="${root}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input type="search" name="q" placeholder="Search ${whole.format(agents.length)} skills, plugins, MCP servers and agents" aria-label="Search agents" autocomplete="off" spellcheck="false"></form>
      <nav class="top-nav" aria-label="Sections"><a href="${root}#how">How it works</a><a href="https://github.com/T-AI-Labs/awesome-agents">GitHub</a></nav>
    </div>
  </header>
  ${tabs(kind?.id, root)}
  <script>{ const tab = document.querySelector('.tab.is-current'); if (tab) tab.parentElement.scrollLeft = tab.offsetLeft - 60 }</script>
  ${kind ? `<main class="shop page-shop">
    <aside class="facets" id="facets" aria-labelledby="facets-title"><script src="${root}filters/${kind.id}.js"></script></aside>
    <div class="page" id="content">
      <button class="button filters-open" id="facets-open" type="button" aria-controls="facets" aria-expanded="false">Filters</button>` : `<main class="page-shop">
    <div class="page year" id="content">`}
${body}
    </div>
  </main>
  <footer class="bottom">
    <p>An independent list, not affiliated with Anthropic, Paperclip, Orca or any project listed. Names, texts and images belong to their authors and stay under their licenses. Data from ${escape(longDate(dataFrom))}.</p>
  </footer>${kind ? `
  <div class="scrim facets-scrim" id="facets-scrim" hidden></div>
  <script src="${root}page.js" defer></script>` : ''}
</body>
</html>
`
}

const crumbs = trail => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: trail.map(([name, path], index) => ({ '@type': 'ListItem', position: index + 1, name, item: `${SITE}${path}` })),
})

const crumbLinks = (trail, root) => `    <nav class="crumbs" aria-label="Breadcrumb">${trail.map(([name, path], index) => (index === trail.length - 1 ? `<span aria-current="page">${escape(name)}</span>` : `<a href="${root}${path}">${escape(name)}</a>`)).join(' <span aria-hidden="true">›</span> ')}</nav>`

const home = join(site, 'index.html')
const written = []
const write = (path, html, lastmod) => {
  mkdirSync(join(site, path), { recursive: true })
  writeFileSync(join(site, path, 'index.html'), html)
  written.push({ path, lastmod })
}

const entryPage = agent => {
  const kind = kindOf[agent.kind]
  const repo = repoOf(agent)
  const path = agentPath(agent)
  const source = agent.from?.name
  const title = `${titleOf.get(agent.id)} | Awesome Agents`
  const description = shorten(`${agent.title ? `${agent.title}. ` : ''}${agent.description}`, 155)
  const homepage = agent.url ?? repo?.homepage ?? null
  const facts = [
    repo ? ['Stars', whole.format(repo.stars)] : null,
    repo ? ['Forks', whole.format(repo.forks)] : null,
    repo?.pushed ? ['Last push', longDate(repo.pushed)] : null,
    agent.downloads?.last30 ? ['Downloads', `${whole.format(agent.downloads.last30)} in 30 days on ${agent.downloads.registry}`] : null,
    agent.published?.version ? ['Version', agent.published.version] : null,
    repo?.language ? ['Language', repo.language] : null,
    agent.license ?? repo?.license ? ['License', agent.license ?? repo.license] : null,
    categoryOf[agent.category] ? ['Category', categoryOf[agent.category].label] : null,
    agent.worksWith?.length ? ['Platform', agent.worksWith.map(hostLabel).join(', ')] : ['Platform', 'Standalone'],
  ].filter(Boolean)
  const steps = installOf(agent)
  const siblings = (byRepo.get(agent.repo) ?? []).filter(one => one.id !== agent.id).sort(byStars).slice(0, 12)
  const links = [
    agent.file ? ['Source', agent.file] : agent.repo ? ['Source', `https://github.com/${agent.repo}`] : null,
    homepage ? ['Website', homepage] : null,
  ].filter(Boolean)
  const trail = [['Awesome Agents', ''], [kind.label, kindPath(kind)], [agent.name, path]]
  const root = rootOf(path)
  const body = `${crumbLinks(trail, root)}
    <article class="entry">
      <p class="page-kind">${escape(kind.one)}${source ? ` · ${escape(source)}` : ''}${agent.repo ? ` · <a href="https://github.com/${escape(agent.repo)}">${escape(agent.repo)}</a>` : ''}</p>
      <div class="page-head">${ownerImage(agent, 52, 'eager')}<h1>${escape(agent.name)}</h1></div>
      ${agent.title ? `<p class="page-sub">${escape(agent.title)}</p>` : ''}
      <p class="page-lede">${escape(agent.description)}</p>
      <dl class="page-facts">${facts.map(([name, value]) => `<div><dt>${escape(name)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
      ${steps.length > 0 ? `<h2>Install</h2>
      <ol class="page-steps">${steps.map(step => `<li><p>${escape(step.label)}</p><pre><code>${escape(step.command)}</code></pre></li>`).join('')}</ol>` : ''}
      <p class="page-links">${links.map(([name, url]) => `<a href="${escape(url)}">${escape(name)}</a>`).join('')}<a class="button primary" href="${root}?agent=${encodeURIComponent(agent.id)}">Open in Awesome Agents</a></p>
      ${siblings.length > 0 ? `<h2>More from ${escape(agent.repo)}</h2>
      <ul class="page-list">${siblings.map(one => `<li><a href="${root}${agentPath(one)}">${escape(one.name)}</a> <small>${escape(kindOf[one.kind].one)}</small></li>`).join('')}</ul>` : ''}
    </article>`
  const code = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: agent.name,
    description: shorten(agent.description, 300),
    url: `${SITE}${path}`,
    ...(agent.repo ? { codeRepository: `https://github.com/${agent.repo}` } : {}),
    ...(repo?.language ? { programmingLanguage: repo.language } : {}),
    ...(agent.license ?? repo?.license ? { license: agent.license ?? repo.license } : {}),
    ...(repo?.pushed ? { dateModified: repo.pushed } : {}),
  }

  write(path, page({ path, kind, title, description, body, data: [code, crumbs(trail)] }), repo?.pushed)
}

const listPath = (kind, number) => (number === 1 ? kindPath(kind) : `${kindPath(kind)}page/${number}/`)

const pageLinks = (kind, number, total, root) => {
  const link = (to, text, rel = '') => `<a${rel && ` rel="${rel}"`} href="${root}${listPath(kind, to)}">${text}</a>`
  const numbers = Array.from({ length: total }, (_, index) => index + 1)

  return `
    <nav class="pages" aria-label="Pages">${number > 1 ? link(number - 1, 'Previous', 'prev') : ''}${numbers.map(one => (one === number ? `<span aria-current="page">${one}</span>` : link(one, one))).join('')}${number < total ? link(number + 1, 'Next', 'next') : ''}</nav>`
}

const swap = (html, changes) => changes.reduce((text, [from, to]) => {
  if (text.split(from).length !== 2) throw new Error(`index.html must hold this once: ${from}`)

  return text.replace(from, () => to)
}, html)

// The first page of a type is the home page with that type picked, and holds the plain list until the app has its data.
const appPage = ({ path, kind, title, description, body, data }) => {
  const root = rootOf(path)

  return swap(readFileSync(home, 'utf8'), [
    ['<meta charset="utf-8">', `<meta charset="utf-8">\n  <base href="${root}">\n  <script>document.documentElement.classList.add('is-loading')</script>`],
    [/<title>.*<\/title>/, `<title>${escape(title)}</title>`],
    [/<meta name="description" content=".*">/, `<meta name="description" content="${escape(description)}">`],
    [/<link rel="canonical" href=".*">/, `<link rel="canonical" href="${SITE}${path}">`],
    [/<meta property="og:title" content=".*">/, `<meta property="og:title" content="${escape(title)}">`],
    [/<meta property="og:description" content=".*">/, `<meta property="og:description" content="${escape(description)}">`],
    [/<meta property="og:url" content=".*">/, `<meta property="og:url" content="${SITE}${path}">`],
    [/<script type="application\/ld\+json">.*<\/script>/, data.map(jsonLd).join('\n  ')],
    [/<h1>.*<\/h1>/, `<h1>${escape(kindHeading(kind.label))}</h1>`],
    [/<div class="tabs-row" aria-hidden="true">.*<\/div>/, tabsRow(kind.id, './')],
    ['<p class="kind-note" id="kind-note" hidden></p>', `<p class="kind-note" id="kind-note"><span class="facet-dot" aria-hidden="true"></span><span><strong>${escape(kind.label)}</strong> ${escape(kind.description)}</span></p>`],
    ['<div class="frame" id="frame" hidden>', `<div class="fallback">${body}</div>\n          <div class="frame" id="frame" hidden>`],
  ])
}

const listPage = (kind, members, number, total) => {
  const offset = (number - 1) * LISTED
  const listed = members.slice(offset, offset + LISTED)
  const path = listPath(kind, number)
  const count = `${whole.format(members.length)} ${inText(members.length === 1 ? kind.one : kind.label)}`
  const first = number === 1
  const title = first ? kindTitle(kind.label, members.length) : `${kind.label}: ${whole.format(members.length)} ranked by GitHub stars, page ${number} | Awesome Agents`
  const trail = [['Awesome Agents', ''], [kind.label, kindPath(kind)], ...(first ? [] : [[`Page ${number}`, path]])]
  const root = first ? './' : rootOf(path)
  const head = first ? '' : `${crumbLinks(trail, root)}${pluginChips(kind.id, root)}
    <h1>${escape(kind.label)}, page ${number}</h1>
    `
  const body = `${head}<p class="page-sub">${escape(count)}, ${total > 1 ? `${whole.format(offset + 1)} to ${whole.format(offset + listed.length)} ` : ''}by GitHub stars. Data from ${escape(longDate(generatedAt))}.${first ? '' : ` <a href="${root}${kindPath(kind)}">Search and filter all ${escape(count)}</a>`}</p>
    <ol class="page-list ranked"${first ? '' : ` start="${offset + 1}"`}>${listed.map(agent => `<li>${ownerImage(agent, 20)}<a href="${root}${agentPath(agent)}">${escape(agent.name)}</a>${starsOf(agent) >= 0 ? ` <small>${compact.format(starsOf(agent))} stars</small>` : ''}<p>${escape(shorten(agent.description, 160))}</p></li>`).join('')}</ol>${total > 1 ? pageLinks(kind, number, total, root) : ''}`
  const list = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: kind.label,
    description: kind.description,
    url: `${SITE}${path}`,
    mainEntity: { '@type': 'ItemList', numberOfItems: members.length, itemListElement: listed.map((agent, index) => ({ '@type': 'ListItem', position: offset + index + 1, url: `${SITE}${agentPath(agent)}`, name: agent.name })) },
  }

  const description = shorten(first ? `${count}, ranked by stars and growth. ${kind.description}` : `Page ${number} of ${total}: ${count}, ranked by GitHub stars. ${kind.description}`, 155)

  write(path, (first ? appPage : page)({ path, kind, title, description, body, data: [list, crumbs(trail)] }), generatedAt)
}

const kindPage = kind => {
  const members = agents.filter(agent => agent.kind === kind.id).sort(byStars)
  const total = Math.max(1, Math.ceil(members.length / LISTED))

  for (let number = 1; number <= total; number++) listPage(kind, members, number, total)
}

const YEARS = 'data/years'
const monthName = index => new Date(Date.UTC(2000, index)).toLocaleDateString('en', { month: 'long', timeZone: 'UTC' })
const percent = (part, all) => `${Math.round(100 * part / all)}%`
const bar = (value, most) => `<span class="year-bar" style="width:${(100 * value / most).toFixed(1)}%" aria-hidden="true"></span>`

// The numbers of a review were taken once by scripts/year.mjs and stay, while its links lead to the entries of today.
const yearPage = review => {
  const { year, taken, least, levels, years, kinds: types, languages, leaders, top, months } = review
  const path = `${year}/`
  const root = rootOf(path)
  const [, listed, fresh] = levels[0]
  const kindOne = one => kindOf[one.kind]?.one ?? ''
  const linkOf = one => (titleOf.has(one.id) ? `${root}${pathOfAgent(one.id)}` : `https://github.com/${one.repo}`)
  const nameOf = one => { const [owner, name] = one.repo.split('/'); return `<span class="year-owner">${escape(owner)}/</span>${escape(name)}` }
  const early = year - 7
  const columns = [
    [`≤ ${early}`, years.filter(([value]) => value <= early).reduce((sum, [, count]) => sum + count, 0)],
    ...Array.from({ length: 7 }, (_, index) => early + 1 + index).map(value => [value, years.find(([one]) => one === value)?.[1] ?? 0]),
  ]
  const highest = Math.max(...columns.map(([, count]) => count))
  const busiest = Math.max(...months.map(month => month.count))
  const mostUsed = languages[0][1]
  const leading = leaders.filter(one => one.created.startsWith(year)).length
  const [, big, bigFresh] = levels[1]
  const [, huge, hugeFresh] = levels[2]
  const trail = [['Awesome Agents', ''], [`${year} in review`, path]]
  const title = `AI agents on GitHub in ${year}: the year in numbers | Awesome Agents`
  const description = `${whole.format(fresh)} of the ${whole.format(listed)} AI agent projects with ${whole.format(least)}+ stars on this list were created in ${year}. The biggest newcomers, month by month and by type.`
  const body = `${crumbLinks(trail, root)}
    <h1>${percent(fresh, listed)} of today's popular AI agent projects did not exist a year ago</h1>
    <p class="page-lede">This list holds ${whole.format(listed)} projects with at least ${whole.format(least)} stars on GitHub: agents, skills, plugins, MCP servers and the tools around them. ${whole.format(fresh)} of them were created in ${year}.</p>
    <dl class="year-facts">
      <div><dt>new projects with ${whole.format(least)}+ stars</dt><dd>${whole.format(fresh)}</dd></div>
      <div><dt>of them already above 10,000</dt><dd>${whole.format(bigFresh)}</dd></div>
      <div><dt>of the ${huge} projects above 100,000 are new</dt><dd>${hugeFresh}</dd></div>
      <div><dt>of the 10 most-starred are new</dt><dd>${leading}</dd></div>
    </dl>

    <h2>When today's projects were created</h2>
    <ol class="year-columns" aria-label="Projects with ${whole.format(least)}+ stars by the year they were created">${columns.map(([label, count]) => `<li${label === year ? ' class="is-now"' : ''}><b>${whole.format(count)}</b><span class="year-column" style="height:${(100 * count / highest).toFixed(1)}%" aria-hidden="true"></span><small>${label}</small></li>`).join('')}</ol>

    <h2>The ${top.length} biggest newcomers</h2>
    <ol class="page-list ranked">${top.map(one => `<li>${ownerImage(one, 20)}<a href="${escape(linkOf(one))}">${nameOf(one)}</a> <small>${compact.format(one.stars)} stars · ${escape(kindOne(one))} · ${monthName(Number(one.created.slice(5, 7)) - 1)}</small><p>${escape(shorten(one.text, 150))}</p></li>`).join('')}</ol>

    <h2>Month by month</h2>
    <p class="page-sub">New projects that passed ${whole.format(least)} stars by the end of the year, and the biggest one of each month. Later months are lower because their projects had less time.</p>
    <ol class="year-rows year-months">${months.map(({ count, first }, index) => `<li><span>${monthName(index)}</span><span class="year-track">${bar(count, busiest)}<b>${whole.format(count)}</b></span>${first ? `<span class="year-first">${ownerImage(first, 18)}<a href="${escape(linkOf(first))}">${nameOf(first)}</a> <small>${compact.format(first.stars)}</small></span>` : ''}</li>`).join('')}</ol>

    <h2>${types.slice(0, 2).map(([kind]) => escape(kindOf[kind].label)).join(' and ')} are the youngest</h2>
    <p class="page-sub">Share of each type that was created in ${year}.</p>
    <ol class="year-rows year-shares">${types.map(([kind, all, count]) => `<li><a href="${root}${pathOfKind(kind)}">${escape(kindOf[kind].label)}</a><span class="year-track is-share">${bar(count, all)}</span><span class="year-value"><b>${percent(count, all)}</b> <small>${whole.format(count)} of ${whole.format(all)}</small></span></li>`).join('')}</ol>

    <h2>What they are written in</h2>
    <p class="page-sub">Main language of the projects created in ${year}, as GitHub names it.</p>
    <ol class="year-rows year-languages">${languages.map(([language, count]) => `<li><span>${escape(language)}</span><span class="year-track">${bar(count, mostUsed)}<b>${whole.format(count)}</b></span></li>`).join('')}</ol>

    <h2>How this was counted</h2>
    <p class="year-note">Stars are from ${escape(longDate(taken))} and stay as they were that day. Counted are the projects on this list with at least ${whole.format(least)} stars, not all of GitHub. A project counts as new when its repository was created in ${year}, even if the code is older or moved there. One with entries of several types counts once. Stars show attention, not quality, and can be bought.</p>
    <p class="page-links"><a href="https://github.com/T-AI-Labs/awesome-agents/blob/main/data/years/${year}.json">The numbers as JSON</a><a class="button primary" href="${root}">Search all ${whole.format(agents.length)} entries</a></p>`
  const article = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: `AI agents on GitHub in ${year}: the year in numbers`,
    description,
    url: `${SITE}${path}`,
    image: `${SITE}${year}.png`,
    datePublished: taken,
    author: { '@type': 'Organization', name: 'Awesome Agents', url: SITE },
  }

  write(path, page({ path, title, description, body, data: [article, crumbs(trail)], image: { file: `${year}.png`, alt: `${percent(fresh, listed)} of today's popular AI agent projects were created in ${year}` }, dataFrom: taken }), taken)
}

const browse = kinds.map(kind => `<a href="${kindPath(kind)}">${escape(kind.label)}</a>`).join('\n        ')

writeFileSync(home, readFileSync(home, 'utf8')
  .replace('<!-- categories -->', browse)
  .replace('<!-- total -->', whole.format(agents.length))
  .replace('<!-- entries -->', compact.format(agents.length))
  .replace('<!-- repositories -->', whole.format(Object.keys(repos).length))
  .replace('<!-- updated -->', `updated ${new Date(generatedAt).toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`))

for (const agent of agents) entryPage(agent)
for (const kind of kinds) kindPage(kind)
for (const file of readdirSync(YEARS)) yearPage(JSON.parse(readFileSync(join(YEARS, file), 'utf8')))

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}</loc><lastmod>${day(generatedAt)}</lastmod></url>
${written.map(({ path, lastmod }) => `  <url><loc>${SITE}${path}</loc>${lastmod ? `<lastmod>${day(lastmod)}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`

writeFileSync(join(site, 'sitemap.xml'), sitemap)

console.log(`${written.length} pages and a sitemap with ${written.length + 1} URLs written to ${site}`)
