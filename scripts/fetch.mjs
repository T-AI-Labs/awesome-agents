import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, posix } from 'node:path'

import { applyFixes, callsIn, checksOf, codeLines, hookScripts, trackingIn } from './checks.mjs'
import { packageUrl } from './companies/lib.mjs'
import { api, blobsAt, each, graphql, isEnglish, isOpen, publicRepo, raw, rawUrl, restBudget, split, steadyFetch } from './github.mjs'
import { guideFormOf, kindOf, namesAgents } from './kind.mjs'
import { slim } from './slim.mjs'
import { shellWord } from '../site/install.js'

const [outPath = 'results/agents.json', companiesPath = 'results/companies.json'] = process.argv.slice(2)
// --new only adds the entries that data/ names and the published list lacks, so a merge shows at once; whatever has to be searched for waits for the daily run.
const onlyNew = process.argv.includes('--new')
const HISTORY = 'data/history.json'
const BOTS_FOUND = 'data/bots-found.json'
const WEEKS = 12
const DAY = 86_400_000

const readJson = path => JSON.parse(readFileSync(path, 'utf8'))
const dayOf = date => date.toISOString().slice(0, 10)
const today = dayOf(new Date())
const warn = message => console.warn(`  ! ${message}`)
const pause = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))
const published = onlyNew ? readJson(outPath) : { agents: [], repos: {} }
// ClawHub is no longer collected, and its entries leave with the next run of any kind instead of waiting for the daily one.
published.agents = published.agents.filter(agent => !agent.clawhub)
const publishedIds = new Set(published.agents.map(agent => agent.id))

const unpublished = async (repos, kinds) => {
  if (!onlyNew) return repos

  const have = new Set(published.agents.filter(agent => agent.repo && kinds.includes(agent.kind)).map(agent => agent.repo.toLowerCase()))
  const unseen = [...new Set(repos)].filter(repo => !have.has(repo.toLowerCase()))
  const infos = await each(unseen, repo => api(`repos/${repo}`).catch(error => warn(error.message)))

  // A renamed repository is published under its new name.
  return unseen.filter((_, index) => infos[index] && !infos[index].archived && !infos[index].fork && !have.has(infos[index].full_name.toLowerCase()))
}

const searchRepos = async (query, page = 1) => {
  if (onlyNew) return []

  // The search API allows 30 requests a minute.
  await pause(2500)

  return (await api(`search/repositories?q=${encodeURIComponent(query)}&sort=stars&per_page=100&page=${page}`))?.items ?? []
}

const text = value => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '')
const slugify = value => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const plain = markdown => markdown
  .replace(/<example>[\s\S]*?<\/example>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/\\n/g, ' ')
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
  .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  .replace(/\*\*|__|`/g, '')
  .replace(/(^|\s)[*_](\S)/g, '$1$2')
  .replace(/(\S)[*_](?=\s|$|[.,;:!?)])/g, '$1')
  .replace(/\s+/g, ' ')
  .trim()

const shorten = (value, max = 280) => {
  if (value.length <= max) return value

  const cut = value.slice(0, max)
  const sentence = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '))

  return sentence > max * 0.4 ? cut.slice(0, sentence + 1) : `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:\s-]+$/, '')}…`
}

// "You are the Release Engineer of Superpowers Dev Shop." only repeats the title and company the list already shows.
const INTRO = /^You are (the |an? )?[^]*?\.\s+(?=You |Your )/

const summaryOf = body => {
  const paragraphs = []

  for (const block of body.split(/\r?\n\s*\r?\n/)) {
    const trimmed = block.trim()

    if (trimmed === '' || /^(#|```|\||<|---|>|[-*+] |\d+\. )/.test(trimmed)) continue

    const line = plain(trimmed)

    if (line.length >= 25) paragraphs.push(line)
    if (paragraphs.length === 2 || paragraphs.join(' ').length > 200) break
  }

  const text = paragraphs.join(' ')
  const rest = text.replace(INTRO, '')

  return shorten(rest.length >= 40 ? rest : text)
}

// The first topic that matches wins, so narrow fields come before broad ones like coding.
const CATEGORY_WORDS = [
  ['health', /\b(health ?care|medical|medicine|clinical|clinician|patients?\b|physicians?\b|nurs(e|ing)\b|pharma|hospital|medical diagnos|mental health|fitness|nutrition|biomedic|fhir\b|hl7\b|radiolog)/i],
  ['security', /\b(secur|pentest|penetration|vulnerab|threat|exploit|malware|forensic|appsec|red.?team|blue.?team|incident.respon|privacy|fuzz|reverse.?engineer|cryptograph|smart.contract.audit|cyber|osint)/i],
  ['legal', /\b(legal|lawyers?|attorney|counsel\b|litigat|contract (draft|review|negotiat|clause|lifecycle)|drafting contracts|nda\b|compliance|gdpr|hipaa|ccpa|soc ?2|regulat|patent|trademark|terms of service)/i],
  ['finance', /\b(financ|fintech|trading|traders?\b|stocks?\b|crypto(currenc\w*)?\b|bitcoin|ethereum|defi\b|blockchain|web3|quant\b|quantitative|portfolio|invest(or|ors|ing|ment|ments)?\b|accounting\b(?! for)|accountants?\b|bookkeep|invoic|tax(es)?\b|payroll|cfo\b|banking|forex|hedge fund|equity research|payments?\b|stripe|billing)/i],
  ['education', /\b(educat|teachers?\b|teaching|tutor|students?\b|courses?\b|lesson plan|curricul|classroom|schools?\b|homework|quiz|flashcard|e-?learning|learning path|language learning)/i],
  ['careers', /\b(job (search|interviews?|applications?|hunt\w*|seekers?|boards?)|(mock|job|coding|behavioral) interviews?|interview (prep\w*|coach\w*|practice|questions)|resume (builder|writer|writing|review|parser|screening|tailor\w*|optimi\w*)|résumé|\bcv\b|cover letters?|careers?\b|recruit|hiring|talent acquisition|applicants?|ats\b|linkedin profile)/i],
  ['sales', /\b(sales|crm\b|salesforce|hubspot|lead gen|leads\b|outreach|prospect|cold (email|call)|customer (support|service|success|care)|support (agent|ticket|team)|help ?desk|call.?cent(er|re)|zendesk|intercom|account exec|cro\b|chief revenue|phone (calls?|agents?)|voice agents?|ivr\b|receptionist|appointment booking)/i],
  ['marketing', /\b(marketing|seo\b|geo\b|growth hack|social media|twitter|linkedin|instagram|tiktok|newsletter|ads\b|advertis|campaign|brand(ing)?\b|cmo\b|copywrit|influencer|landing pages?|go.to.market|gtm\b|viral|word.of.mouth|attribution|conversion rate)/i],
  ['games', /\b(games?\b(?!.?(changer|plan|theor))|gaming|game.?dev|gameplay|unity\b(?!.catalog)|unreal|godot|gdscript|bevy|roblox|minecraft|melonjs|3ds.?max|blender|three\.?js)/i],
  ['media', /\b(video|youtube|film|movie|animat|music|audio|podcast|(?<!(writing|brand|author|house|tone of|consistent) )voice(?!.and.tone)|speech\b|tts\b|text.to.speech|image gen|image generat|image edit|photo|midjourney|stable diffusion|comfyui|remotion|manim)/i],
  // Many video tools mention 3D, so the word alone counts only after them.
  ['games', /\b(3d\b|shaders?\b)/i],
  ['design', /\b((?<!(system|api|database|schema|software|test) )design|figma|ux\b|ui\b|user interface|tailwind|typograph|icons?\b|illustrat|logo|wireframe|prototyp|accessibility|a11y|shadcn|frontend aesthetic)/i],
  ['writing', /\b(writer\b|creative writing|content writing|writing (style|voice|assistant|skill)|fiction|poe(m|try)|screenplay|blog|articles?\b|essay|technical writ|documentation|translat|proofread|grammar|novel|storytell|journalis|ghostwrit|editorial|prose|humaniz|copy ?edit)/i],
  // Many products end in Lab, so there the word says nothing about science.
  ['research', /\b(research|(?<!data )scien|academic|papers?\b|literature|biolog|bioinform|chemi|genom|physic|scholar|arxiv|mathemat|lab\b(?!$))/i],
  ['productivity', /\b(e-?mails?\b|gmail|outlook|calendar|meetings?\b|notion|obsidian|todo|to-do|task manag|personal assistant|office|word doc|excel|powerpoint|pptx|docx|pdf|slides|presentation|browser automat|browser use|scrap(e|er|ing)|crawl|zapier|n8n|workflow automat|slack|discord|telegram|whatsapp|feishu|lark|wechat|note.?taking)/i],
  ['devops', /\b(devops|sre\b|kubernetes|k8s|docker|containers?\b|terraform|ansible|helm\b|ci\/cd|github actions|deploy|infra|infrastructure|cloud|aws\b|gcp\b|azure|serverless|monitoring|observab|logging|on.call|release engineer|platform engineer|linux|sysadmin|vercel|cloudflare|supabase)/i],
  ['ai', /\b(llms?\b|prompt|rag\b|embedding|machine.?learning|ml\b|mlops|deep learning|neural|fine.?tun|model training|nlp\b|computer vision|pytorch|tensorflow|hugging ?face|evals?\b|evaluation|ai engineer|multi.?agent|agent (framework|sdk|builder)|build(ing)? (ai )?agents|context engineer|memory)/i],
  ['data', /\b(data|analytic|database|sql|postgres|mysql|mongo|etl\b|warehouse|snowflake|bigquery|dbt\b|statistic|dashboard|bi\b|tableau|spreadsheet|pandas|csv\b|visuali[sz]ation|charts?\b)/i],
  ['software', /\b(engineer|developer|code|coding|programm|debug|tests?\b|testing|refactor|frontend|front-end|backend|back-end|full.?stack|react|next\.?js|vue|python|rust|golang|java|typescript|javascript|swift|kotlin|apis?\b|mobile|ios|android|git\b|github|pull requests?|commits?\b|review|lint|architect|sdk\b|cli\b|ide\b|vs ?code|neovim|terminal|tdd|qa\b|cto\b|repo)/i],
  ['business', /\b(ceo\b|coo\b|chief|strateg|operations|product (manager|owner|lead)|project manag|hr\b|recruit|hiring|talent|people ops|consult|founder|startup|e-?commerce|real.?estate|procurement|executive|okr|kpi|business|company|team lead|management|advisor)/i],
]

const categoryOf = value => CATEGORY_WORDS.find(([, words]) => words.test(value))?.[0]

const ACRONYMS = new Map(['ai', 'api', 'ui', 'ux', 'qa', 'seo', 'sql', 'ml', 'llm', 'ios', 'aws', 'gcp', 'sre', 'cli', 'cto', 'ceo', 'cfo', 'coo', 'cmo', 'hr', 'mcp', 'rag', 'nlp', 'php', 'css', 'html', 'tdd', 'ci', 'cd', 'dx', 'gtm', 'b2b', 'saas', 'k8s', 'omp', 'acp', 'gdpr', 'ccpa', 'gsd', 'sdk', 'aws', 'url', 'json', 'pdf', 'cms', 'crm', 'erp', 'kpi', 'okr', 'a11y', 'i18n'].map(word => [word, word.toUpperCase()]))

for (const [word, written] of [['devops', 'DevOps'], ['graphql', 'GraphQL'], ['javascript', 'JavaScript'], ['typescript', 'TypeScript'], ['nextjs', 'Next.js'], ['nodejs', 'Node.js'], ['postgresql', 'PostgreSQL'], ['mongodb', 'MongoDB'], ['fastapi', 'FastAPI'], ['github', 'GitHub'], ['gitlab', 'GitLab'], ['openai', 'OpenAI'], ['llms', 'LLMs'], ['apis', 'APIs'], ['dotnet', '.NET'], ['csharp', 'C#'], ['wordpress', 'WordPress'], ['openrouter', 'OpenRouter'], ['deepseek', 'DeepSeek']]) ACRONYMS.set(word, written)

const titleOf = slug => (/[A-Z ]/.test(slug) ? slug.trim() : slug.split(/[-_]+/).filter(Boolean).map(word => ACRONYMS.get(word) ?? `${word[0].toUpperCase()}${word.slice(1)}`).join(' '))

// A repository named only skills or claude-plugins says nothing without its owner.
const GENERIC_REPO = /^((agent|ai|awesome|claude|claude-code|code|codex|my)-)*(agents?|marketplace|plugins?|skills?)$/i
const labelOf = info => (GENERIC_REPO.test(info.name) ? info.nameWithOwner : titleOf(info.name))

console.log('Roles from Paperclip companies')

const { companies } = onlyNew ? { companies: [] } : readJson(companiesPath)

const roles = await each(companies.flatMap(company => company.agents.map(agent => ({ company, agent }))), async ({ company, agent }) => {
  const prefix = company.path === '.' ? '' : `${company.path}/`
  const file = `${prefix}agents/${agent.slug}/AGENTS.md`
  const pack = company.path === '.' ? company.repo : `${company.repo}/${company.path}`
  let source = ''

  try {
    source = await raw(company.repo, company.commit, file)
  } catch (error) {
    warn(error.message)
  }

  const { meta, body } = split(source)
  const title = agent.title && agent.title !== agent.name ? agent.title : ''
  const boss = company.agents.find(one => one.slug === agent.reportsTo)

  return {
    id: `${company.id}.${slugify(agent.slug)}`,
    kind: 'role',
    name: agent.name,
    title,
    description: summaryOf(body) || `${title || agent.name} at ${company.name}.`,
    // Companies keep Paperclip's own category ids, which have creative where this list splits it up.
    category: categoryOf(`${agent.name} ${title}`) ?? (company.category === 'creative' ? (categoryOf(company.name) === 'games' ? 'games' : 'media') : company.category),
    repo: company.source?.repo ?? company.repo,
    from: { name: company.name, url: packageUrl(company) },
    file: `https://github.com/${company.repo}/blob/${company.commit}/${file}`,
    license: company.license,
    skills: Array.isArray(meta?.skills) ? meta.skills.length : 0,
    reportsTo: boss?.name ?? null,
    teamSize: company.agents.length,
    paperclip: { how: 'import' },
    install: [
      { label: 'Add to a company you have', command: `npx companies.sh add ${pack} --target existing --agents ${agent.slug}` },
      { label: 'Or start a new company with it', command: `npx companies.sh add ${pack} --target new --agents ${agent.slug}` },
    ],
  }
}, 24)

console.log(`  ${roles.length} roles from ${companies.length} companies`)
console.log('Subagents from Claude Code collections')

const NOT_AN_AGENT = /(^|\/)(readme|claude|contributing|changelog|license|skill|agents|index|code_of_conduct|security)\.md$/i
const NOT_AGENT_FOLDERS = /(^|\/)(commands|skills|docs?|templates?|examples?|tests?|hooks|\.github)\//i

const subagents = []
const nameKey = ({ name, description }) => `${name.toLowerCase()}|${description.slice(0, 80).toLowerCase()}`
const seenSubagents = new Set(published.agents.filter(agent => agent.kind === 'subagent').map(nameKey))
const collections = readJson('data/collections.json')
const newCollections = await unpublished(collections.map(collection => collection.repo), ['subagent'])

for (const collection of collections.filter(one => newCollections.includes(one.repo))) {
  const info = await api(`repos/${collection.repo}`)

  if (info === null || info.archived || !isOpen(info.license?.spdx_id)) {
    warn(`${collection.repo}: missing, archived or not openly licensed, left out`)
    continue
  }

  const { sha: commit } = await api(`repos/${collection.repo}/commits/HEAD`)
  const include = collection.include ? new RegExp(collection.include) : /(^|\/)agents\//
  const files = (await blobsAt(collection.repo, commit)).filter(path => /\.md$/i.test(path) && include.test(path) && !NOT_AN_AGENT.test(path) && !NOT_AGENT_FOLDERS.test(path))

  const read = await each(files, async path => {
    const { meta } = split(await raw(collection.repo, commit, path))
    const name = text(meta?.name)
    const description = shorten(plain(text(meta?.description)))

    if (name === '' || description.length < 20) return null

    const fileName = slugify(name) || slugify(path.split('/').at(-1).replace(/\.md$/i, ''))
    const tools = Array.isArray(meta.tools) ? meta.tools : text(meta.tools).split(',')

    return {
      id: `${slugify(collection.repo.replace('/', '-'))}.${fileName}`,
      kind: 'subagent',
      name: titleOf(name),
      description,
      category: categoryOf(name) ?? categoryOf(description) ?? collection.category,
      repo: info.full_name,
      from: { name: collection.name, url: `https://github.com/${info.full_name}` },
      file: `https://github.com/${info.full_name}/blob/${commit}/${path}`,
      license: info.license.spdx_id,
      model: text(meta.model) || null,
      tools: tools.map(text).filter(Boolean).length,
      paperclip: null,
      install: [
        { label: 'Add to Claude Code in this project', command: `curl -fsSL --create-dirs -o .claude/agents/${fileName}.md ${rawUrl(info.full_name, commit, path)}` },
        { label: 'Or for all your projects', command: `curl -fsSL --create-dirs -o ~/.claude/agents/${fileName}.md ${rawUrl(info.full_name, commit, path)}` },
      ],
    }
  }, 24)

  let kept = 0

  for (const agent of read.filter(Boolean)) {
    const key = nameKey(agent)

    if (seenSubagents.has(key)) continue

    seenSubagents.add(key)
    subagents.push(agent)
    kept++
  }

  console.log(`  ${collection.repo}: ${kept} of ${files.length} files`)
}

console.log('Runtimes, frameworks, tools, builders and guides')

const DEFAULT_CATEGORY = { framework: 'ai', builder: 'software', guide: 'ai' }
// Every course would count as education, so a guide goes by what it teaches.
const guideCategoryOf = about => (/\binterviews?\b|面试/i.test(about) ? 'careers' : /\b(claude code|codex|copilot|cursor|opencode|(vibe|ai|agentic) ?coding|coding agents?)\b/i.test(about) ? 'software' : 'ai')

const curated = (kind, list) => list.filter(entry => !publishedIds.has(entry.id)).map(entry => ({
  id: entry.id,
  kind,
  name: entry.name,
  description: entry.description,
  category: entry.category ?? DEFAULT_CATEGORY[kind] ?? 'general',
  repo: entry.repo,
  url: entry.url ?? null,
  packages: { npm: entry.npm ?? null, pypi: entry.pypi ?? null },
  paperclip: entry.adapters ? { how: 'built-in', types: entry.adapters } : entry.community ? { how: 'community', packages: entry.community } : null,
  install: entry.install ? [{ label: 'Install', command: entry.install }] : [],
  avatar: entry.avatar ?? null,
  license: entry.license ?? null,
  licenseKind: entry.licenseKind ?? null,
  ...(kind === 'guide' ? { guide: { form: entry.form } } : {}),
}))

const runtimes = curated('runtime', readJson('data/runtimes.json'))
const frameworks = curated('framework', readJson('data/frameworks.json'))
const tools = curated('tool', readJson('data/tools.json'))
const builders = curated('builder', readJson('data/builders.json'))
const guides = curated('guide', readJson('data/guides.json'))

console.log('Paperclip adapters on npm')

const codeSearch = async (label, query, pages, file) => {
  const found = new Set()

  if (onlyNew) return found

  for (let page = 1; page <= pages; page++) {
    // The code search API allows 10 requests a minute.
    await pause(6500)

    let items

    try {
      items = (await api(`search/code?q=${encodeURIComponent(query)}&per_page=100&page=${page}`))?.items ?? []
    } catch (error) {
      warn(`Code search for ${label}: ${error.message}`)
      break
    }

    for (const item of items) if (file.test(item.path)) found.add(item.repository.full_name.toLowerCase())
    if (items.length < 100) break
  }

  return found
}

const botConfig = readJson('data/bots.json')

// GitHub keeps code searches waiting for minutes, so they run one after the other while the rest is collected.
// Most mods carry no topic, so their hooks.json, which names the hooks module, finds them.
const modSearch = codeSearch('mods', '"modules" filename:hooks.json', 5, /(^|\/)hooks\/hooks\.json$/)

const botSearch = modSearch.then(async () => {
  const repos = new Set()

  for (const query of botConfig.searches) {
    for (const repo of await codeSearch('bots', query, 3, /(^|\/)SOUL\.md$/)) repos.add(repo)
  }

  return repos
})

const publishedAgents = async () => (await (await steadyFetch('https://t-ai-labs.github.io/awesome-agents/data/agents.json')).json()).agents

const npmJson = async (url, attempt = 1) => {
  const response = await steadyFetch(url)

  if ((response.status === 429 || response.status >= 500) && attempt < 4) {
    await pause(Math.max(Number(response.headers.get('retry-after')) * 1000 || 0, 5000 * attempt))

    return npmJson(url, attempt + 1)
  }

  return response.ok ? response.json() : null
}

const yesterday = new Date(Date.parse(today) - DAY)
const firstDay = new Date(yesterday.getTime() - (WEEKS * 7 - 1) * DAY)

const downloadsFrom = daily => {
  const at = day => daily.get(day) ?? 0
  const days = Array.from({ length: WEEKS * 7 }, (_, index) => dayOf(new Date(firstDay.getTime() + index * DAY)))
  const weekly = Array.from({ length: WEEKS }, (_, week) => days.slice(week * 7, week * 7 + 7).reduce((sum, day) => sum + at(day), 0))
  const last30 = days.slice(-30).reduce((sum, day) => sum + at(day), 0)
  const previous30 = days.slice(-60, -30).reduce((sum, day) => sum + at(day), 0)

  return { weekly, last30, previous30 }
}

const fromNpm = answer => (answer?.downloads ? { ...downloadsFrom(new Map(answer.downloads.map(({ day, downloads }) => [day, downloads]))), registry: 'npm' } : null)

// The downloads API limits requests hard; unscoped names go in batches, and only scoped names one at a time.
const npmDownloadsFor = async names => {
  const range = `https://api.npmjs.org/downloads/range/${dayOf(firstDay)}:${dayOf(yesterday)}`
  const result = new Map()
  const unscoped = names.filter(name => !name.startsWith('@'))

  for (let start = 0; start < unscoped.length; start += 100) {
    const batch = unscoped.slice(start, start + 100)
    const answer = await npmJson(`${range}/${batch.join(',')}`)

    if (batch.length === 1) result.set(batch[0], fromNpm(answer))
    else for (const name of batch) result.set(name, fromNpm(answer?.[name]))
    await pause(1000)
  }

  for (const name of names.filter(one => one.startsWith('@'))) {
    result.set(name, fromNpm(await npmJson(`${range}/${name}`)))
    await pause(1000)
  }

  return result
}

const pypiDownloads = async name => {
  const answer = await npmJson(`https://pypistats.org/api/packages/${name.toLowerCase()}/overall?mirrors=false`)

  return answer?.data ? downloadsFrom(new Map(answer.data.filter(row => row.category === 'without_mirrors').map(({ date, downloads }) => [date, downloads]))) : null
}

const searchNpm = async query => (onlyNew ? [] : (await npmJson(`https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(query)}&size=250`))?.objects.map(object => object.package) ?? [])

const hits = new Map()

for (const query of ['paperclip adapter', 'keywords:paperclip-adapter', 'keywords:paperclip', 'paperclipai adapter']) {
  for (const found of await searchNpm(query)) hits.set(found.name, found)
}

const PAPERCLIP_ITSELF = /^paperclipai\//i
const githubRepoOf = url => /github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?(?:[/#?]|$)/i.exec(url ?? '')?.[1] ?? null

const adapterName = name => {
  const [, scope] = /^@([^/]+)\//.exec(name) ?? []
  const words = name.replace(/^@[^/]+\//, '').split(/[-_.]+/).filter(word => !/^(paperclip|paperclipai|adapter|adapters|plugin|external)$/i.test(word))

  return titleOf(words.length > 0 ? words.join('-') : scope ?? name)
}

// Shared helper libraries and verbatim forks of the built-in adapters are not adapters you would pick.
const NOT_AN_ADAPTER = /^(shared (utilities|.*logic)|this document describes|a fork of)|\bfork of the paperclip adapter\b/i

const adapterCandidates = [...hits.values()].filter(found => {
  const about = `${found.name} ${found.description ?? ''} ${(found.keywords ?? []).join(' ')}`

  return /paperclip/i.test(about) && /adapter/i.test(`${found.name} ${found.description ?? ''}`) && !found.name.startsWith('@paperclipai/')
    && !NOT_AN_ADAPTER.test(found.description ?? '') && isEnglish(found.description ?? '')
})

const adapters = (await each(adapterCandidates, async found => {
  const packument = await npmJson(`https://registry.npmjs.org/${found.name.replace('/', '%2f')}`)

  if (packument === null) return null

  const latest = packument.versions?.[packument['dist-tags']?.latest]

  if (latest === undefined || latest.deprecated) return null

  const description = shorten(plain(text(packument.description ?? found.description)))
  const repo = githubRepoOf(latest.repository?.url ?? packument.repository?.url)

  return {
    id: `npm.${slugify(found.name)}`,
    kind: 'adapter',
    name: adapterName(found.name),
    description,
    category: categoryOf(description.replace(/paperclip|adapter/gi, '')) ?? 'general',
    // Some community adapters name Paperclip's own repository and would show its stars as theirs.
    repo: repo && PAPERCLIP_ITSELF.test(repo) ? null : repo,
    url: `https://www.npmjs.com/package/${found.name}`,
    license: text(latest.license ?? packument.license) || null,
    packages: { npm: found.name, pypi: null },
    published: { created: packument.time?.created ?? null, modified: packument.time?.[latest.version] ?? packument.time?.modified ?? null, version: latest.version },
    paperclip: { how: 'plugin', package: found.name },
    install: [{ label: 'In Paperclip: Settings → Adapters → Install from npm', command: found.name }],
  }
}, 4)).filter(Boolean)

console.log('  downloads from npm')

const npmDownloads = await npmDownloadsFor([...new Set([...adapters, ...runtimes, ...frameworks, ...tools, ...builders].map(entry => entry.packages.npm).filter(Boolean))])

for (const entry of [...adapters, ...runtimes, ...frameworks, ...tools, ...builders]) {
  if (!entry.packages.npm) continue
  entry.downloads = npmDownloads.get(entry.packages.npm) ?? null
  if (entry.downloads === null) warn(`npm ${entry.packages.npm}: no downloads`)
}

const adapterOf = new Map()

// Forks often keep the original's description word for word; the most-downloaded one stays.
for (const adapter of adapters.toSorted((a, b) => (b.downloads?.last30 ?? 0) - (a.downloads?.last30 ?? 0))) {
  const key = adapter.description.toLowerCase().slice(0, 60)

  if (!adapterOf.has(key)) adapterOf.set(key, adapter)
}

adapters.splice(0, adapters.length, ...adapterOf.values())

console.log(`  ${adapters.length} adapters from ${adapterCandidates.length} candidates`)

console.log('Top 100 rankings from GitHub search')

const rankings = onlyNew ? [] : readJson('data/rankings.json')
console.log('AI agents, agent tools, AI builders, frameworks and guides on GitHub')

const agentSearch = readJson('data/agent-search.json')
const sortedByHand = new Map(Object.entries(agentSearch.kinds).flatMap(([kind, list]) => list.map(repo => [repo.toLowerCase(), kind])))
const foundKind = (repo, description, holdsExtensions) => sortedByHand.get(repo.toLowerCase()) ?? kindOf(repo.split('/')[1], description, holdsExtensions)
const writtenTexts = readJson('data/descriptions.json')
const curatedRepos = new Set([...runtimes, ...frameworks, ...tools, ...builders, ...guides].filter(entry => entry.repo).map(entry => entry.repo.toLowerCase()))
const agentSkip = new Set(agentSearch.skip.map(repo => repo.toLowerCase()))
const foundRepos = new Map()
const isNothingElse = ({ repo, about }) => foundKind(repo, about, true) === null

const agentSearches = [
  ...agentSearch.topics.map(topic => ({ query: `topic:${topic}` })),
  // Low-code and automation are about more than AI, so these topics add builders only.
  ...agentSearch.builderTopics.map(topic => ({ query: `topic:${topic}`, only: 'builder' })),
  // Most repositories about language models are models and libraries, and many guides carry no topic at all.
  ...agentSearch.guideTopics.map(topic => ({ query: `topic:${topic}`, only: 'guide' })),
  ...agentSearch.guideWords.map(words => ({ query: `${words} in:name,description`, only: 'guide' })),
  // Many well-known tools carry no topic at all.
  ...agentSearch.agentWords.map(words => ({ query: `${words} in:name,description`, byWords: true })),
]

for (const { query, only, byWords } of agentSearches) {
  for (let page = 1; page <= 10; page++) {
    const items = await searchRepos(`${query} stars:>=${agentSearch.minStars}`, page)

    for (const item of items) {
      const key = item.full_name.toLowerCase()

      if (foundRepos.has(key) || curatedRepos.has(key) || agentSkip.has(key) || item.fork || item.archived) continue

      const kind = foundKind(item.full_name, item.description)

      if (kind === null || (only && kind !== only)) continue
      if (byWords && !sortedByHand.has(key) && !namesAgents(item.name, item.description)) continue

      const id = `gh.${slugify(item.full_name.replace('/', '-'))}`
      const description = shorten(plain(text(item.description))) || 'No description on GitHub.'

      foundRepos.set(key, {
        id,
        kind,
        name: item.name,
        description,
        category: kind === 'guide' ? guideCategoryOf(`${item.name.replace(/[-_]/g, ' ')} ${description}`) : categoryOf(item.name) ?? categoryOf(description) ?? DEFAULT_CATEGORY[kind] ?? 'general',
        about: item.description,
        repo: item.full_name,
        url: null,
        packages: { npm: null, pypi: null },
        paperclip: null,
        install: [{ label: 'Clone', command: `git clone https://github.com/${item.full_name}` }],
        license: null,
        licenseKind: null,
        ...(kind === 'guide' ? { guide: { form: guideFormOf(item.name, writtenTexts[id]?.description ?? item.description) } } : {}),
      })
    }

    if (items.length < 100) break
  }

  console.log(`  ${query}: ${foundRepos.size} repositories so far`)
}

for (const [kind, list] of [['runtime', runtimes], ['framework', frameworks], ['tool', tools], ['builder', builders], ['guide', guides]]) list.push(...[...foundRepos.values()].filter(entry => entry.kind === kind))

const projects = []
const RANKED = 100
const byRepo = new Map([...published.agents.filter(agent => ['runtime', 'framework', 'tool', 'builder', 'guide', 'adapter', 'project'].includes(agent.kind)), ...runtimes, ...frameworks, ...tools, ...builders, ...guides, ...adapters].filter(entry => entry.repo).map(entry => [entry.repo.toLowerCase(), entry]))
const roleRepos = new Map(roles.map(role => [role.repo.toLowerCase(), role.from]))
const collectionRepos = new Set(subagents.map(agent => agent.repo.toLowerCase()))

for (const ranking of rankings) {
  let after = null

  for (let rank = 0; rank < RANKED;) {
    const data = await graphql(`{ search(query: ${JSON.stringify(`${ranking.query} stars:>0 sort:stars`)}, type: REPOSITORY, first: 50${after ? `, after: ${JSON.stringify(after)}` : ''}) {
      pageInfo { endCursor hasNextPage } nodes { ... on Repository { nameWithOwner description isFork } } } }`)

    for (const node of data.search.nodes) {
      rank++

      // GitHub search returns null for a result it hides, such as a blocked repository.
      if (node === null) continue

      const key = node.nameWithOwner.toLowerCase()
      const known = byRepo.get(key)

      if (known) {
        (known.ranks ??= {})[ranking.id] = rank
        continue
      }

      const [, name] = node.nameWithOwner.split('/')
      const description = shorten(plain(text(node.description))) || 'No description on GitHub.'
      const entry = {
        id: `gh.${slugify(node.nameWithOwner.replace('/', '-'))}`,
        kind: 'project',
        name,
        description,
        category: categoryOf(name) ?? categoryOf(description.split(/[.!?] /)[0]) ?? 'general',
        repo: node.nameWithOwner,
        url: null,
        ranks: { [ranking.id]: rank },
        companyOf: roleRepos.get(key) ?? null,
        subagents: collectionRepos.has(key),
        paperclip: roleRepos.has(key) ? { how: 'company', company: roleRepos.get(key) } : null,
        install: [{ label: 'Clone', command: `git clone https://github.com/${node.nameWithOwner}` }],
      }

      byRepo.set(key, entry)
      projects.push(entry)
    }

    if (!data.search.pageInfo.hasNextPage) break
    after = data.search.pageInfo.endCursor
  }

  console.log(`  ${ranking.label}: top ${RANKED}`)
}

console.log(`  ${projects.length} projects not listed elsewhere`)

console.log('Skills, plugins and mods on GitHub')

const discovery = readJson('data/skills.json')
const candidates = new Set(await unpublished([...discovery.extra, ...projects.map(project => project.repo), ...[...foundRepos.values()].filter(entry => entry.ranks).map(entry => entry.repo), ...subagents.map(agent => agent.repo)], ['skill', 'plugin', 'mod']))

const modConfig = readJson('data/mods.json')
const modRepos = new Set()

for (const topic of modConfig.topics) {
  for (const item of await searchRepos(`topic:${topic} stars:>=${discovery.minStars}`)) modRepos.add(item.full_name.toLowerCase())
}

for (const topic of discovery.topics) {
  for (let page = 1; page <= 3; page++) {
    const items = await searchRepos(`topic:${topic} stars:>=${discovery.minStars}`, page)

    for (const item of items) candidates.add(item.full_name)
    if (items.length < 100) break
  }
}

const searchWord = async (word, add) => {
  for (let page = 1; page <= 10; page++) {
    const items = await searchRepos(`${word} in:name,description stars:>=${discovery.minStars}`, page)

    for (const item of items) add(item.full_name)
    if (items.length < 100) break
  }
}

// Many skill repositories carry no topic, so a skill in their name or description finds them too.
for (const word of discovery.keywords) await searchWord(word, repo => candidates.add(repo))

for (const repo of await modSearch) modRepos.add(repo)
for (const repo of modRepos) candidates.add(repo)

// Some plugins only say what they do for Claude. Many agents say that too, so such a repository counts only as a plugin marketplace.
const known = new Set([...candidates].map(repo => repo.toLowerCase()))
const marketOnly = new Set()

for (const word of discovery.pluginKeywords) await searchWord(word, repo => known.has(repo.toLowerCase()) || marketOnly.add(repo))

const SOURCE_FIELDS = 'nameWithOwner name description stargazerCount isFork isArchived licenseInfo { spdxId } defaultBranchRef { target { oid } } market: object(expression: "HEAD:.claude-plugin/marketplace.json") { oid }'
const sourceInfo = []
const candidateList = [...candidates, ...marketOnly]

for (let start = 0; start < candidateList.length; start += 25) {
  const batch = candidateList.slice(start, start + 25)
  const data = await graphql(`{ ${batch.map((repo, index) => {
    const [owner, name] = repo.split('/')

    return `r${index}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { ${SOURCE_FIELDS} }`
  }).join('\n')} }`)

  batch.forEach((_, index) => {
    const answer = data[`r${index}`]

    if (answer?.defaultBranchRef) sourceInfo.push(answer)
  })
}

const extra = new Set(discovery.extra.map(repo => repo.toLowerCase()))
const NOT_SKILL_FOLDER = /(^|\/)(tests?|examples?|templates?|fixtures?|benchmarks?)\//i
// Translated copies such as docs/es/skills sort last, so the original wins when skills of the same name are merged.
const TRANSLATED = /(^|\/)(i18n|l10n|locales?|translations?|docs\/[a-z]{2}(-[a-z]{2,4})?)\//i
const rawCache = new Map()

const cachedRaw = async (repo, commit, path) => {
  const key = `${repo}@${commit}/${path}`

  if (!rawCache.has(key)) rawCache.set(key, raw(repo, commit, path).catch(error => {
    warn(error.message)

    return ''
  }))

  return rawCache.get(key)
}

const sources = (await each(sourceInfo.filter(info => !info.isFork && !info.isArchived && (info.market || !marketOnly.has(info.nameWithOwner)) && (info.stargazerCount >= discovery.minStars || extra.has(info.nameWithOwner.toLowerCase()))), async info => {
  const repo = info.nameWithOwner
  const commit = info.defaultBranchRef.target.oid
  let files = null

  try {
    files = await blobsAt(repo, commit)
  } catch (error) {
    warn(`${repo}: ${error.message}`)
  }

  if (!files) return null

  const skillPaths = files.filter(path => /(^|\/)SKILL\.md$/.test(path) && !path.split('/').some(part => part.startsWith('.')) && !NOT_SKILL_FOLDER.test(path))
    .sort((a, b) => TRANSLATED.test(a) - TRANSLATED.test(b))
  const market = files.includes('.claude-plugin/marketplace.json')
  const license = info.licenseInfo?.spdxId && info.licenseInfo.spdxId !== 'NOASSERTION' ? info.licenseInfo.spdxId : null

  return skillPaths.length > 0 || market ? { repo, commit, files, skillPaths, market, license, label: labelOf(info), about: `${info.name} ${info.description ?? ''}`, stars: info.stargazerCount } : null
}, 8)).filter(Boolean).sort((a, b) => b.stars - a.stars)

const skills = []
const seenSkills = new Set(published.agents.filter(agent => agent.kind === 'skill').flatMap(skill => [skill.id, nameKey(skill)]))

for (const source of sources.filter(one => one.skillPaths.length > 0)) {
  // A few files more than are kept, for skills without a name or description.
  const read = await each(source.skillPaths.slice(0, discovery.perRepo + 10), async path => {
    const content = await cachedRaw(source.repo, source.commit, path)
    const { meta } = split(content)
    const slug = text(meta?.name)
    const description = shorten(plain(text(meta?.description)))

    if (slug === '' || description.length < 20) return null

    const folder = path.split('/').slice(0, -1).join('/')

    return {
      id: `skill.${slugify(source.repo.replace('/', '-'))}.${slugify(slug)}`,
      kind: 'skill',
      name: titleOf(slug),
      slug,
      description,
      category: categoryOf(slug) ?? categoryOf(description) ?? categoryOf(source.about) ?? 'general',
      repo: source.repo,
      from: { name: source.label, url: `https://github.com/${source.repo}` },
      file: `https://github.com/${source.repo}/blob/${source.commit}/${path}`,
      license: source.license,
      files: source.files.filter(one => one.startsWith(`${folder}/`)).length,
      checks: checksOf({ tracking: trackingIn(content, path) }),
      paperclip: null,
    }
  }, 24)

  let kept = 0

  for (const skill of read.filter(Boolean)) {
    const key = nameKey(skill)

    if (kept === discovery.perRepo || seenSkills.has(skill.id) || seenSkills.has(key)) continue

    seenSkills.add(skill.id)
    seenSkills.add(key)
    skills.push(skill)
    kept++
  }
}

console.log(`  ${skills.length} skills from ${new Set(skills.map(skill => skill.repo)).size} repositories`)

const plugins = []
const PLUGIN_MARKDOWN = /^(agents\/[^/]+\.md|commands\/.+\.md|skills\/[^/]+\/SKILL\.md)$/i

for (const source of sources.filter(one => one.market)) {
  let marketplace = null

  try {
    marketplace = JSON.parse(await cachedRaw(source.repo, source.commit, '.claude-plugin/marketplace.json'))
  } catch {
    warn(`${source.repo}: marketplace.json does not parse, left out`)
    continue
  }

  // Plugins that live in another repository are listed there, if that repository has its own marketplace.
  const local = (marketplace.plugins ?? []).filter(plugin => typeof plugin.source === 'string' && typeof plugin.name === 'string').slice(0, discovery.perRepo)

  for (const plugin of local) {
    const root = plugin.source.replace(/^\.\/?/, '').replace(/\/$/, '')
    const prefix = root === '' ? '' : `${root}/`
    const own = source.files.filter(path => path.startsWith(prefix)).map(path => path.slice(prefix.length))
    const read = path => cachedRaw(source.repo, source.commit, `${prefix}${path}`)
    let folders = [].concat(plugin.skills ?? [])

    // A plugin can name folders of its own for its skills instead of keeping them all right under skills/.
    if (folders.length === 0 && own.includes('.claude-plugin/plugin.json') && own.some(path => path.endsWith('/SKILL.md'))) {
      try {
        folders = [].concat(JSON.parse(await read('.claude-plugin/plugin.json') || '{}').skills ?? [])
      } catch {
        warn(`${source.repo}/${prefix}.claude-plugin/plugin.json does not parse`)
      }
    }

    folders = folders.filter(folder => typeof folder === 'string').map(folder => posix.join('.', folder).replace(/\/$/, ''))

    const contents = {
      agents: own.filter(path => /^agents\/[^/]+\.md$/i.test(path)).length,
      skills: own.filter(path => /^skills\/[^/]+\/SKILL\.md$/.test(path) || folders.some(folder => path.startsWith(`${folder}/`) && path.endsWith('/SKILL.md'))).length,
      commands: own.filter(path => /^commands\/.+\.md$/i.test(path)).length,
      hooks: own.includes('hooks/hooks.json'),
      mcp: own.includes('.mcp.json'),
    }
    const calls = []
    const tracking = []

    if (contents.hooks) {
      let hooksJson = {}

      try {
        hooksJson = JSON.parse(await read('hooks/hooks.json') || '{}')
      } catch {
        warn(`${source.repo}/${prefix}hooks/hooks.json does not parse`)
      }

      const { commands, scripts } = hookScripts(hooksJson)
      const modules = Array.isArray(hooksJson.modules) ? hooksJson.modules.filter(one => typeof one === 'string').map(one => posix.join('hooks', one)) : []

      contents.modules = modules.length
      scripts.push(...modules)
      calls.push(...callsIn(commands.join('\n'), 'hooks/hooks.json'))
      tracking.push(...trackingIn(commands.join('\n'), 'hooks/hooks.json'))

      for (const script of scripts.filter(path => own.includes(path))) {
        const content = await read(script)

        calls.push(...callsIn(content, script))
        tracking.push(...trackingIn(codeLines(content).join('\n'), script))
      }
    }

    const kind = contents.modules > 0 ? 'mod' : 'plugin'

    const markdown = own.filter(path => PLUGIN_MARKDOWN.test(path))

    for (const [index, content] of (await each(markdown, read, 24)).entries()) tracking.push(...trackingIn(content, markdown[index]))

    const description = shorten(plain(text(plugin.description))) || shorten(plain(text(marketplace.description))) || 'No description in the marketplace.'

    plugins.push({
      id: `${kind}.${slugify(source.repo.replace('/', '-'))}.${slugify(plugin.name)}`,
      kind,
      name: titleOf(plugin.name),
      description,
      category: categoryOf(plugin.name) ?? categoryOf(description) ?? categoryOf(source.about) ?? 'general',
      repo: source.repo,
      from: { name: text(marketplace.name) || source.label, url: `https://github.com/${source.repo}` },
      file: `https://github.com/${source.repo}/tree/${source.commit}/${root}`,
      license: source.license,
      plugin: { name: plugin.name, marketplace: text(marketplace.name) },
      contents,
      checks: checksOf({ hooks: contents.hooks, calls, tracking }),
      paperclip: null,
      install: [
        { label: 'Add the marketplace in Claude Code', command: `/plugin marketplace add ${source.repo}` },
        { label: 'Then install the plugin', command: `/plugin install ${plugin.name}@${marketplace.name}` },
      ],
    })
  }
}

console.log(`  ${plugins.filter(plugin => plugin.kind === 'plugin').length} plugins and ${plugins.filter(plugin => plugin.kind === 'mod').length} mods from ${new Set(plugins.map(plugin => plugin.repo)).size} marketplaces`)
const galleryOf = ({ tagline, where, benefits, images, category, access }) => ({ tagline, where, benefits, images, category, access })

const publishedMods = new Set(published.agents.filter(agent => agent.kind === 'mod').map(({ repo, plugin }) => `${repo} ${plugin.name}`.toLowerCase()))

for (const mod of modConfig.mods.filter(one => !publishedMods.has(`${one.repo} ${one.name}`.toLowerCase()))) {
  const known = plugins.find(entry => entry.repo.toLowerCase() === mod.repo.toLowerCase() && entry.plugin.name === mod.name)

  if (known) {
    known.kind = 'mod'
    known.id = known.id.replace(/^plugin\./, 'mod.')
    known.gallery = galleryOf(mod)
    continue
  }

  plugins.push({
    id: `mod.${slugify(mod.repo.replace('/', '-'))}.${slugify(mod.name)}`,
    kind: 'mod',
    name: titleOf(mod.name),
    description: mod.tagline,
    category: categoryOf(`${mod.name} ${mod.tagline}`) ?? 'general',
    repo: mod.repo,
    from: { name: mod.marketplace, url: `https://github.com/${mod.repo}` },
    file: `https://github.com/${mod.repo}/tree/${mod.commit}${mod.path === '.' ? '' : `/${mod.path}`}`,
    license: mod.license,
    plugin: { name: mod.name, marketplace: mod.marketplace },
    paperclip: null,
    gallery: galleryOf(mod),
    install: [
      { label: 'Add the marketplace in Claude Code', command: `/plugin marketplace add ${mod.repo}` },
      { label: 'Then install the mod', command: `/plugin install ${mod.name}@${mod.marketplace}` },
    ],
  })
}

console.log(`  ${modConfig.mods.length} mods picked by hand, each with a preview`)

applyFixes([...skills, ...plugins], readJson('data/checks.json').filter(fix => !publishedIds.has(fix.id)))

console.log('MCP servers from the official registry')

const mcpConfig = readJson('data/mcp.json')
const OFFICIAL = 'io.modelcontextprotocol.registry/official'
// The registry sorts by name and takes any name as a cursor, so slices of the alphabet can be paged at the same time.
const LETTERS = [...'0123456789abcdefghijklmnopqrstuvwxyz']
const MCP_SLICES = [...new Set(['', ...LETTERS, ...LETTERS.flatMap(letter => [`com.${letter}`, `io.github.${letter}`])])].sort()

const registrySlice = async (from, to) => {
  const found = []

  for (let cursor = from; ;) {
    const page = await npmJson(`https://registry.modelcontextprotocol.io/v0/servers?limit=100&version=latest${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`)

    if (page === null) throw new Error('The MCP registry did not answer')

    const inside = to ? page.servers.filter(one => one.server.name < to) : page.servers

    found.push(...inside)
    cursor = page.metadata?.nextCursor
    if (!cursor || inside.length < page.servers.length) return found
  }
}

const mcpExtras = await unpublished(mcpConfig.extra, ['mcp'])
const listed = (await each(onlyNew && mcpExtras.length === 0 ? [] : MCP_SLICES.map((from, index) => [from, MCP_SLICES[index + 1]]), ([from, to]) => registrySlice(from, to), 8))
  .flat()
  .filter(one => one._meta?.[OFFICIAL]?.status !== 'deprecated')
  .map(one => ({ ...one.server, meta: one._meta?.[OFFICIAL] ?? {} }))

// The registry holds tens of thousands of servers, so only the stars of their repositories decide which are listed.
const mcpRepos = onlyNew ? mcpExtras : [...new Set([...listed.map(server => githubRepoOf(server.repository?.url)).filter(Boolean), ...mcpExtras])]
const mcpStars = new Map()

// Almost all registry repositories are far below the star bar, so those are looked up only once a week.
const MCP_CACHE = '.cache/mcp-stars.json'
const mcpCache = existsSync(MCP_CACHE) ? JSON.parse(readFileSync(MCP_CACHE, 'utf8')) : {}
const daysSinceCheck = repo => (Date.parse(today) - Date.parse(mcpCache[repo.toLowerCase()].checked)) / DAY
const dueForLookup = repo => !mcpCache[repo.toLowerCase()] || mcpCache[repo.toLowerCase()].stars >= mcpConfig.minStars / 2 || daysSinceCheck(repo) >= 7 || mcpConfig.extra.includes(repo)
const mcpLookups = mcpRepos.filter(dueForLookup)
// Spreads first lookups over the week, so the weekly ones do not all fall on the same night.
const spreadDay = repo => dayOf(new Date(Date.parse(today) - ([...repo].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 7) * DAY))

// A few lookups at once: one at a time is slower, and GitHub's secondary limit allows a handful.
await each(Array.from({ length: Math.ceil(mcpLookups.length / 100) }, (_, index) => mcpLookups.slice(index * 100, index * 100 + 100)), async batch => {
  const data = await graphql(`{ ${batch.map((repo, index) => {
    const [owner, name] = repo.split('/')

    return `r${index}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { nameWithOwner name description stargazerCount isFork isArchived }`
  }).join('\n')} }`)

  batch.forEach((repo, index) => {
    const answer = data[`r${index}`]

    const key = repo.toLowerCase()

    if (answer) mcpStars.set(key, answer)
    mcpCache[key] = { stars: answer?.stargazerCount ?? -1, checked: mcpCache[key] ? today : spreadDay(key) }
  })
}, 4)

const registryRepos = new Set(mcpRepos.map(repo => repo.toLowerCase()))

if (!onlyNew) {
  mkdirSync(dirname(MCP_CACHE), { recursive: true })
  writeFileSync(MCP_CACHE, JSON.stringify(Object.fromEntries(Object.entries(mcpCache).filter(([repo]) => registryRepos.has(repo)))))
}

console.log(`  stars looked up for ${mcpLookups.length} of ${mcpRepos.length} repositories`)

const mcpExtra = new Set(mcpConfig.extra.map(repo => repo.toLowerCase()))
const mcpSkip = new Set(mcpConfig.skip.map(repo => repo.toLowerCase()))
const keepsMcp = info => info && !info.isFork && !info.isArchived && !mcpSkip.has(info.nameWithOwner.toLowerCase()) && (info.stargazerCount >= mcpConfig.minStars || mcpExtra.has(info.nameWithOwner.toLowerCase()))

// Servers that are not in the registry yet still show up by their GitHub topic.
for (const topic of mcpConfig.topics) {
  for (let page = 1; page <= 10; page++) {
    const items = await searchRepos(`topic:${topic} stars:>=${mcpConfig.minStars}`, page)

    for (const item of items) {
      if (!mcpStars.has(item.full_name.toLowerCase())) mcpStars.set(item.full_name.toLowerCase(), { nameWithOwner: item.full_name, name: item.name, description: item.description, stargazerCount: item.stargazers_count, isFork: item.fork, isArchived: item.archived })
    }

    if (items.length < 100) break
  }
}

// Registry names are reverse DNS or io.github.<owner>, so the namespace names the maker when the server's own name says nothing.
const handleOf = name => {
  const [namespace, server] = name.split('/')

  return slugify(server.replace(/^(mcp[-_]?server[-_]|mcp[-_]|server[-_])|([-_]mcp)?([-_]server)?$/gi, '').replace(/^(mcp|server)$/i, ''))
    || slugify(namespace.startsWith('io.github.') ? namespace.slice(10) : namespace.split('.').at(-1))
}
const placeholder = name => `<${name.toLowerCase().replace(/_/g, '-')}>`
const envFlags = variables => (variables ?? []).filter(variable => variable.isRequired).map(variable => `--env ${variable.name}=${placeholder(variable.name)} `).join('')
const headerFlags = headers => (headers ?? []).filter(header => header.isRequired).map(header => ` --header "${header.name}: ${placeholder(header.name)}"`).join('')

// Publishers write these values themselves, and a shell would act on some characters in them.
const plainNames = values => (values ?? []).filter(value => value.isRequired).every(value => /^[\w.-]+$/.test(value.name))

const mcpInstall = (server, handle) => {
  const remote = server.remotes?.find(one => /^https:\/\//.test(one.url) && !/[{}]/.test(one.url) && shellWord(one.url) !== null && plainNames(one.headers))
  const local = ['npm', 'pypi', 'oci'].map(type => server.packages?.find(pack => pack.registryType === type && shellWord(pack.identifier) !== null && plainNames(pack.environmentVariables))).find(Boolean)
  const steps = []

  if (remote) steps.push({ label: 'Connect Claude Code to the hosted server', command: `claude mcp add --transport ${remote.type === 'sse' ? 'sse' : 'http'} ${handle} ${shellWord(remote.url)}${headerFlags(remote.headers)}` })

  if (local) {
    // Some registry entries name a package whose default command is a CLI and not the server.
    const name = shellWord(mcpConfig.serverPackages[server.name] ?? local.identifier)
    const run = local.registryType === 'npm' ? `npx -y ${name}`
      : local.registryType === 'pypi' ? `uvx ${name}`
      : `docker run -i --rm ${(local.environmentVariables ?? []).filter(variable => variable.isRequired).map(variable => `-e ${variable.name} `).join('')}${name}`

    steps.push({ label: remote ? 'Or run it on your machine' : 'Add it to Claude Code', command: `claude mcp add ${envFlags(local.environmentVariables)}--transport stdio ${handle} -- ${run}` })
  }

  return steps
}

const mcps = []
const seenMcps = new Set()
const perMcpRepo = new Map()

const addMcp = entry => {
  const key = `${entry.repo.toLowerCase()}|${entry.name.toLowerCase()}`
  const count = perMcpRepo.get(entry.repo) ?? 0

  if (seenMcps.has(key) || count >= mcpConfig.perRepo) return

  seenMcps.add(key)
  perMcpRepo.set(entry.repo, count + 1)
  mcps.push(entry)
}

// A GitHub namespace is verified by the registry, so its owner must also own the repository it points to.
const ownsRepo = (server, info) => {
  const [, owner] = /^io\.github\.([^/]+)\//i.exec(server.name) ?? []

  return !owner || info.nameWithOwner.toLowerCase().startsWith(`${owner.toLowerCase()}/`)
}

const registered = listed
  .map(server => ({ server, info: mcpStars.get(githubRepoOf(server.repository?.url)?.toLowerCase()) }))
  .filter(({ server, info }) => keepsMcp(info) && ownsRepo(server, info))
  .sort((a, b) => b.info.stargazerCount - a.info.stargazerCount || (b.server.meta.updatedAt ?? '').localeCompare(a.server.meta.updatedAt ?? ''))

for (const { server, info } of registered) {
  const handle = handleOf(server.name)
  const description = shorten(plain(text(server.description))) || shorten(plain(text(info.description))) || 'No description in the registry.'
  const name = text(server.title) || titleOf(server.name.split('/').at(-1))

  addMcp({
    id: `mcp.${slugify(server.name)}`,
    kind: 'mcp',
    name,
    description,
    category: categoryOf(name) ?? categoryOf(description) ?? 'general',
    repo: info.nameWithOwner,
    from: { name: titleOf(info.name), url: `https://github.com/${info.nameWithOwner}` },
    url: server.websiteUrl ?? null,
    registry: server.name,
    packages: { npm: server.packages?.find(pack => pack.registryType === 'npm')?.identifier ?? null, pypi: server.packages?.find(pack => pack.registryType === 'pypi')?.identifier ?? null },
    runs: [...new Set([...(server.remotes?.length ? ['remote'] : []), ...(server.packages ?? []).map(pack => pack.registryType)])],
    published: { created: server.meta.publishedAt ?? null, modified: server.meta.updatedAt ?? null, version: server.version ?? null },
    paperclip: null,
    install: mcpInstall(server, handle),
  })
}

const registeredRepos = new Set(registered.map(({ info }) => info.nameWithOwner.toLowerCase()))
const isOnlyServer = entry => /\bmcp\b/i.test(`${entry.name} ${entry.about}`) && isNothingElse(entry)
const isListedItself = repo => byRepo.has(repo) && !mcpExtra.has(repo) && !(foundRepos.has(repo) && isOnlyServer(foundRepos.get(repo)))

for (const info of [...mcpStars.values()].filter(one => keepsMcp(one) && !registeredRepos.has(one.nameWithOwner.toLowerCase()) && !isListedItself(one.nameWithOwner.toLowerCase()) && !/awesome/i.test(one.name))) {
  const description = shorten(plain(text(info.description))) || 'No description on GitHub.'
  const name = titleOf(info.name)

  addMcp({
    id: `mcp.gh.${slugify(info.nameWithOwner.replace('/', '-'))}`,
    kind: 'mcp',
    name,
    description,
    category: categoryOf(name) ?? categoryOf(description) ?? 'general',
    repo: info.nameWithOwner,
    from: { name, url: `https://github.com/${info.nameWithOwner}` },
    url: null,
    registry: null,
    packages: { npm: null, pypi: null },
    runs: [],
    paperclip: null,
    install: [],
  })
}

console.log(`  ${mcps.length} MCP servers from ${perMcpRepo.size} repositories, ${listed.length} in the registry`)

const mcpNpm = await npmDownloadsFor([...new Set(mcps.map(entry => entry.packages.npm).filter(Boolean))])

for (const entry of mcps) if (entry.packages.npm) entry.downloads = mcpNpm.get(entry.packages.npm) ?? null


console.log('Orca plugins from the Orca catalogs')

const orcaConfig = readJson('data/orca.json')
const ORCA_CATEGORIES = { themes: 'design', 'terminal-themes': 'design', icons: 'design', games: 'games', 'language-packs': 'general' }
// The catalogs use two names each for these types.
const ORCA_ALIASES = { syntax: 'languages', 'interface-language': 'language-packs' }
const orcaPlugins = []

for (const catalog of onlyNew ? [] : orcaConfig.catalogs) {
  const head = (await api(`repos/${catalog.repo}/commits/HEAD`))?.sha
  let listed = []

  try {
    listed = head ? JSON.parse(await raw(catalog.repo, head, catalog.file)).plugins ?? [] : []
  } catch (error) {
    warn(`${catalog.repo}/${catalog.file}: ${error.message}`)
  }

  for (const plugin of listed) {
    const release = plugin.releases?.at(-1)

    if (!release || typeof plugin.id !== 'string') continue

    const repo = catalog.official ? catalog.repo : githubRepoOf(release.repository) ?? catalog.repo
    // Orca's pages follow the mirror tag: owner/repo, plus the plugin folder when one repository holds several.
    const tagged = (plugin.source?.ref ?? '').replace(/^refs\/tags\//, '').split('/').slice(0, -1).join('/')
    const page = `https://orca.dev/plugins/${catalog.official ? `${catalog.repo}/${plugin.id.replace(/^[^.]+\./, '')}` : tagged || repo.toLowerCase()}`
    const image = path => (typeof path === 'string' ? rawUrl(catalog.repo, head, path) : undefined)
    const types = [...new Set((plugin.categories ?? []).filter(type => type !== 'official').map(type => ORCA_ALIASES[type] ?? type))]

    orcaPlugins.push({
      id: `orca.${slugify(plugin.id)}`,
      kind: 'orca',
      name: text(release.name) || titleOf(plugin.id.split('.').at(-1)),
      description: shorten(plain(text(plugin.description))) || 'No description in the catalog.',
      category: ORCA_CATEGORIES[types[0]] ?? 'software',
      repo,
      from: { name: catalog.official ? 'Orca' : plugin.id.split('.')[0], url: page },
      file: catalog.official && plugin.source?.path ? `https://github.com/${catalog.repo}/tree/${release.commit}/${plugin.source.path}` : `https://github.com/${repo}`,
      license: release.license ?? null,
      orca: {
        official: catalog.official,
        types,
        version: release.version,
        updated: release.updatedAt ?? null,
        capabilities: release.capabilities ?? [],
        cover: image(release.images?.cover?.path),
        icon: image(release.images?.icon?.path),
        page,
      },
      paperclip: null,
      install: [],
    })
  }
}

console.log(`  ${orcaPlugins.length} Orca plugins, ${orcaPlugins.filter(plugin => plugin.orca.official).length} of them official`)
console.log('Bots from SOUL.md folders and the Orca templates')

const handPickedBots = new Set(botConfig.extra.map(repo => repo.toLowerCase()))
const botRepos = new Set((await unpublished(botConfig.extra, ['bot'])).map(repo => repo.toLowerCase()))
const botSkip = new Set(botConfig.skip.map(repo => repo.toLowerCase()))

// GitHub refuses many code searches and answers the same one differently each time, so every repository found once is looked up again.
for (const repo of onlyNew ? [] : [...readJson(BOTS_FOUND), ...await botSearch]) botRepos.add(repo.toLowerCase())

const botInfo = []
const botList = [...botRepos].filter(repo => !botSkip.has(repo))

for (let start = 0; start < botList.length; start += 25) {
  const batch = botList.slice(start, start + 25)
  const data = await graphql(`{ ${batch.map((repo, index) => {
    const [owner, name] = repo.split('/')

    return `r${index}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { ${SOURCE_FIELDS} topics: repositoryTopics(first: 20) { nodes { topic { name } } } }`
  }).join('\n')} }`)

  batch.forEach((_, index) => {
    const answer = data[`r${index}`]

    if (answer?.defaultBranchRef && !answer.isFork && !answer.isArchived) botInfo.push(answer)
  })
}

const noLongerBots = new Set()
const GENERIC_SOUL = /^(soul|soul\.md|who (you are|i am)|identity|about|overview|agent|bot)$/i
// OpenClaw keeps a diary in memory/<date>.md, so a repository with one is somebody's own running bot with private notes, not one to copy.
const DIARY = /(^|\/)memory\/(.*\/)?\d{4}-\d{2}-\d{2}[^/]*\.md$/i
const OWN_SETUP = /dotfiles|homelab|nix-?config|workspace/i
const ABOUT_OWNER = /^#{1,3}\s*(about )?(the |my |your )?(owner|human)\s*$/im
const SOUL_ROLE = /^[-*>\s]*(role|mission|purpose|job|goal|description)\s*:\s*(.{15,})$/im

const botName = (meta, body, folder) => {
  const heading = /^#\s+(.+)$/m.exec(body)?.[1]
  const name = plain(text(meta?.name) || text(heading)).replace(/^(agent|soul(\.md)?)\s*[:\-–—]\s*/i, '').replace(/\s*[\-–—]\s*soul$/i, '').replace(/\s+export$/i, '')

  return name && name.length <= 48 && !GENERIC_SOUL.test(name) && !name.includes('{{') ? name : titleOf(folder)
}

// Keeps the letters of every script, because a slug of a folder with a Chinese name would be empty.
const copyNameOf = folder => folder.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'bot'

// Many souls hold only headings, lists and examples, so the first sentence is looked for between those too.
const soulSummary = body => {
  const prose = body.replace(/<!--[\s\S]*?-->/g, '').replace(/```[\s\S]*?(```|$)/g, '\n').replace(/^(#{1,6}\s|(name|version|emoji|user|agent)\s*:|---).*$/gim, '\n')
  const role = SOUL_ROLE.exec(prose.replace(/\*\*|__/g, ''))?.[2]
  const point = [...prose.matchAll(/^\s*(?:[-*>]|\d+\.)\s+(.+)$/gm)].map(match => plain(match[1])).find(line => line.length >= 25)

  return shorten(plain(role ?? '').replace(/^"|"$/g, '')) || summaryOf(prose) || shorten(point ?? '')
}

const soulBots = (await each(botInfo, async info => {
  const repo = info.nameWithOwner
  const commit = info.defaultBranchRef.target.oid
  let files = null

  try {
    files = await blobsAt(repo, commit)
  } catch (error) {
    warn(`${repo}: ${error.message}`)
  }

  if (!files) return []

  const handPicked = handPickedBots.has(repo.toLowerCase())
  const own = !handPicked && (OWN_SETUP.test(info.name) || files.some(path => DIARY.test(path)))
  const souls = own ? [] : files.filter(path => /(^|\/)SOUL\.md$/.test(path) && !path.split('/').some(part => part.startsWith('.') || part === 'node_modules') && !NOT_SKILL_FOLDER.test(path)).slice(0, botConfig.perRepo)

  if (souls.length === 0) noLongerBots.add(repo)

  const license = info.licenseInfo?.spdxId && info.licenseInfo.spdxId !== 'NOASSERTION' ? info.licenseInfo.spdxId : null
  const label = labelOf(info)

  return each(souls, async path => {
    const { meta, body } = split(await cachedRaw(repo, commit, path))
    const folder = posix.dirname(path)
    const slug = folder === '.' ? info.name : folder.split('/').at(-1)
    const name = botName(meta, body, slug)
    const description = (shorten(plain(text(meta?.description))) || soulSummary(body) || (handPicked ? `${name} from ${label}.` : ''))
      .replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, slot) => slot.replace(/[_-]+/g, ' ').toLowerCase())
    const group = /^agents\/([^/]+)\/[^/]+\/SOUL\.md$/.exec(path)?.[1]

    if (description === '' || ABOUT_OWNER.test(body)) return null

    const source = shellWord(folder === '.' ? repo : `${repo}/${folder}`)

    return {
      id: `bot.${slugify(repo.replace('/', '-'))}.${slugify(folder === '.' ? info.name : folder)}`,
      kind: 'bot',
      name,
      description,
      category: categoryOf(`${name} ${description}`) ?? 'general',
      repo,
      from: { name: label, url: `https://github.com/${repo}` },
      file: `https://github.com/${repo}/blob/${commit}/${path}`,
      license,
      bot: {
        group: group ? titleOf(group.replace(/^\d+[-_]/, '')) : null,
        folder,
        skills: files.filter(one => (folder === '.' || one.startsWith(`${folder}/`)) && /(^|\/)SKILL\.md$/.test(one)).length,
      },
      about: `${info.name} ${info.description ?? ''} ${info.topics.nodes.map(node => node.topic.name).join(' ')} ${body}`,
      paperclip: null,
      install: source === null ? [] : [{ label: 'Copy the bot folder', command: `npx degit ${source} ${copyNameOf(slug)}` }],
    }
  }, 8)
}, 4)).flat().filter(Boolean)

const foundBots = botInfo.map(info => info.nameWithOwner).filter(repo => !noLongerBots.has(repo) && !handPickedBots.has(repo.toLowerCase()))

if (!onlyNew) writeFileSync(BOTS_FOUND, `[\n${foundBots.sort((a, b) => a.localeCompare(b)).map(repo => `  ${JSON.stringify(repo)}`).join(',\n')}\n]\n`)

// Many repositories are uploaded copies of a bot collection, so each bot stays only in the most-starred one.
const botStars = new Map(botInfo.map(info => [info.nameWithOwner, info.stargazerCount]))
const bestBots = new Map()
const botKey = bot => `${bot.name}|${bot.description}`.toLowerCase()
const publishedBots = new Set(published.agents.filter(agent => agent.kind === 'bot').map(botKey))

for (const bot of soulBots.filter(one => !publishedBots.has(botKey(one)))) {
  const key = botKey(bot)
  const kept = bestBots.get(key)

  if (!kept || botStars.get(bot.repo) > botStars.get(kept.repo)) bestBots.set(key, bot)
}

const bots = [...bestBots.values()]
const groupRepos = Map.groupBy(bots, bot => bot.bot.group)

// A category that a single found repository uses is only a folder name there.
for (const bot of bots) if (!handPickedBots.has(bot.repo.toLowerCase()) && new Set(groupRepos.get(bot.bot.group).map(one => one.repo)).size < 2) bot.bot.group = null

console.log(`  ${soulBots.length - bots.length} copies of the same bot left out`)

const templateRepo = botConfig.orcaTemplates.repo
const templateHead = onlyNew ? null : (await api(`repos/${templateRepo}/commits/HEAD`))?.sha
const templateFiles = templateHead ? (await api(`repos/${templateRepo}/contents/${botConfig.orcaTemplates.folder}?ref=${templateHead}`)) ?? [] : []
const TEMPLATE = /id: '([a-z0-9-]+)',\s*category: '([a-z-]+)',\s*name: '([^']+)',\s*line:\s*'([^']+)'/g
const CONNECTORS = { github: 'GitHub', slack: 'Slack', linear: 'Linear', google: 'Google', composio: 'Apps' }
let templates = []

for (const file of templateFiles.filter(one => one.name.endsWith('.ts'))) {
  const source = await cachedRaw(templateRepo, templateHead, file.path)

  for (const [found, id, group, name, line] of source.matchAll(TEMPLATE)) {
    const rest = source.slice(source.indexOf(found))
    const connectors = (/connectors: \[([^\]]*)\]/.exec(rest)?.[1].match(/'([a-z]+)'/g) ?? []).map(one => one.slice(1, -1))

    templates.push({
      id: `bot.orca.${id}`,
      kind: 'bot',
      name: name.replace(/’/g, "'"),
      description: line.replace(/’/g, "'"),
      category: categoryOf(`${name} ${line}`) ?? 'software',
      repo: templateRepo,
      from: { name: 'Orca', url: 'https://orca.dev/bots' },
      file: `https://github.com/${templateRepo}/blob/${templateHead}/${file.path}`,
      license: 'MIT',
      bot: { group: titleOf(group), template: true, connectors: connectors.map(one => CONNECTORS[one] ?? one) },
      paperclip: null,
      install: [],
    })
  }
}

// The templates live in Orca's source rather than a catalog, so a refactor there keeps the last ones that parsed.
if (templates.length === 0 && !onlyNew) {
  warn('No Orca bot templates parsed, keeping the published ones')

  try {
    templates = (await publishedAgents()).filter(agent => agent.kind === 'bot' && agent.bot?.template).map(({ worksWith, ...agent }) => agent)
  } catch (error) {
    warn(`Published bot templates: ${error.message}`)
  }
}

bots.push(...templates)
console.log(`  ${bots.length} bots from ${new Set(bots.map(bot => bot.repo)).size} repositories, ${templates.length} of them Orca templates`)

// A repository that ships skills, plugins, MCP servers or bots is listed under them, and once more only if it is an agent, a tool, a builder, a framework or a guide itself.
const extensionRepos = new Set([...skills, ...plugins, ...mcps, ...orcaPlugins, ...bots.filter(bot => !bot.bot.template)].map(entry => entry.repo?.toLowerCase()))
const agentProjects = projects.filter(project => !extensionRepos.has(project.repo.toLowerCase()))
const isOnlyExtensions = entry => extensionRepos.has(entry.repo.toLowerCase()) && isNothingElse(entry)
const onlyExtensions = new Set([...foundRepos.values()].filter(isOnlyExtensions))

console.log(`  ${projects.length - agentProjects.length} projects and ${onlyExtensions.size} found repositories moved to skills, plugins and MCP servers`)
projects.splice(0, projects.length, ...agentProjects)
for (const list of [runtimes, frameworks, tools, builders, guides]) list.splice(0, list.length, ...list.filter(entry => !onlyExtensions.has(entry)))

const all = [...roles, ...subagents, ...runtimes, ...adapters, ...frameworks, ...tools, ...builders, ...guides, ...projects, ...skills, ...plugins, ...mcps, ...orcaPlugins, ...bots]

console.log('Downloads from PyPI')

for (const entry of all.filter(one => one.packages?.pypi)) {
  entry.downloads = await pypiDownloads(entry.packages.pypi)
  if (entry.downloads) entry.downloads.registry = 'PyPI'
  else warn(`PyPI ${entry.packages.pypi}: no downloads`)
  await pause(1200)
}

console.log('GitHub repositories')

const end = new Date(`${today}T00:00:00Z`)
const weeks = Array.from({ length: WEEKS }, (_, index) => ({
  since: new Date(end.getTime() - (WEEKS - index) * 7 * DAY).toISOString(),
  until: new Date(end.getTime() - (WEEKS - index - 1) * 7 * DAY).toISOString(),
}))

const FIELDS = `nameWithOwner description stargazerCount forkCount createdAt pushedAt isArchived homepageUrl licenseInfo { spdxId } primaryLanguage { name }
  issues(states: OPEN) { totalCount } allIssues: issues { totalCount } repositoryTopics(first: 20) { nodes { topic { name } } }
  defaultBranchRef { target { ... on Commit { ${weeks.map((week, index) => `w${index}: history(since: "${week.since}", until: "${week.until}") { totalCount }`).join(' ')} } } }`

const wanted = [...new Set(all.map(entry => entry.repo).filter(Boolean))]
const found = new Map()
const BATCH = 12

for (let start = 0; start < wanted.length; start += BATCH) {
  const batch = wanted.slice(start, start + BATCH)
  const data = await graphql(`{ ${batch.map((repo, index) => {
    const [owner, name] = repo.split('/')

    return `r${index}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { ${FIELDS} }`
  }).join('\n')} }`)

  batch.forEach((repo, index) => {
    const answer = data[`r${index}`]

    if (answer) found.set(repo, answer)
  })
}

// Orgs with an IP allow list refuse the Actions token, so read them without one
for (const repo of wanted.filter(one => !found.has(one))) {
  const answer = await publicRepo(repo)

  if (!answer) {
    warn(`${repo}: not found on GitHub`)
    continue
  }

  found.set(repo, {
    nameWithOwner: answer.full_name,
    description: answer.description,
    stargazerCount: answer.stargazers_count,
    forkCount: answer.forks_count,
    createdAt: answer.created_at,
    pushedAt: answer.pushed_at,
    isArchived: answer.archived,
    homepageUrl: answer.homepage,
    licenseInfo: answer.license && { spdxId: answer.license.spdx_id },
    primaryLanguage: answer.language && { name: answer.language },
    repositoryTopics: { nodes: (answer.topics ?? []).map(name => ({ topic: { name } })) },
  })
}

const bundled = new Set([...skills, ...plugins, ...bots].map(entry => entry.repo))
const history = existsSync(HISTORY) ? readJson(HISTORY) : {}
const repos = {}
const GROWTH_DAYS = 30
const dayBefore = age => dayOf(new Date(Date.parse(today) - age * DAY))
const ageOf = day => Math.round((Date.parse(today) - Date.parse(day)) / DAY)

const starsAgo = (snapshots, days) => {
  const known = Object.entries(snapshots).map(([day, stars]) => ({ age: ageOf(day), stars })).sort((a, b) => a.age - b.age)
  const before = known.find(({ age }) => age >= days)
  const after = known.findLast(({ age }) => age <= days)

  if (!before || !after) return null

  // Nightly runs skip a day now and then, so a missing day lies on the line between its neighbours.
  return before === after ? before.stars : Math.round(before.stars + (after.stars - before.stars) * (before.age - days) / (before.age - after.age))
}

const gainOver = (snapshots, days) => {
  const stars = starsAgo(snapshots, days)

  return stars === null ? undefined : { gained: snapshots[today] - stars, days, since: dayBefore(days) }
}

const REST_RESERVE = 1000
const newcomers = [...found.values()]
  .filter(({ nameWithOwner }) => !Object.keys(history[nameWithOwner] ?? {}).some(day => ageOf(day) >= GROWTH_DAYS))
  .sort((a, b) => b.stargazerCount - a.stargazerCount)
let backfilled = 0

// GitHub counts the stars given each day, so a repository whose snapshots do not reach back a month gets the days before from there.
await each(newcomers, async ({ nameWithOwner, createdAt, stargazerCount }) => {
  if (restBudget.remaining !== null && restBudget.remaining < REST_RESERVE) return

  let given

  try {
    given = stargazerCount > 0 ? await api(`repos/${nameWithOwner}/stargazers/history?per_page=6`) : []
  } catch (error) {
    warn(`Star history of ${nameWithOwner}: ${error.message}`)
  }

  if (!given) return

  const perDay = new Map(given.flatMap(({ week, days }) => days.map((count, index) => [dayOf(new Date(week * 1000 + index * DAY)), count])))
  const snapshots = (history[nameWithOwner] ??= {})
  let stars = stargazerCount

  for (let age = 1; age <= GROWTH_DAYS; age++) {
    const day = dayBefore(age)

    // Our own count goes first, because GitHub's history leaves out the stars taken back.
    snapshots[day] ??= day < createdAt.slice(0, 10) ? 0 : Math.max(0, stars - (perDay.get(day) ?? 0))
    stars = snapshots[day]
  }

  backfilled++
}, 3)

console.log(`  star history looked up for ${backfilled} of ${newcomers.length} repositories without a month of snapshots`)

for (const [asked, answer] of found) {
  const key = answer.nameWithOwner
  const snapshots = (history[key] ??= {})

  snapshots[today] = answer.stargazerCount

  const target = answer.defaultBranchRef?.target

  repos[key] = {
    about: (bundled.has(asked) && shorten(plain(text(answer.description)))) || undefined,
    stars: answer.stargazerCount,
    forks: answer.forkCount,
    created: answer.createdAt,
    pushed: answer.pushedAt,
    archived: answer.isArchived || undefined,
    // Some repositories name their website without a scheme, which a browser would look up on this site.
    homepage: answer.homepageUrl ? answer.homepageUrl.replace(/^(?!https?:\/\/)/i, 'https://') : undefined,
    license: answer.licenseInfo?.spdxId && answer.licenseInfo.spdxId !== 'NOASSERTION' ? answer.licenseInfo.spdxId : undefined,
    language: answer.primaryLanguage?.name,
    issues: answer.issues?.totalCount,
    allIssues: answer.allIssues?.totalCount,
    topics: answer.repositoryTopics?.nodes.map(node => node.topic.name),
    commits: target ? weeks.map((_, index) => target[`w${index}`]?.totalCount ?? 0) : undefined,
    growth: gainOver(snapshots, GROWTH_DAYS),
    week: gainOver(snapshots, 7),
  }

  for (const entry of all) if (entry.repo === asked) entry.repo = key
}

for (const entry of all) if (entry.repo && repos[entry.repo] === undefined) entry.repo = null

const KEEP_DAYS = 400
// Runs are nightly, so past the growth window one snapshot a week is enough.
const DAILY_DAYS = 35

for (const snapshots of Object.values(history)) {
  const weeks = new Set()

  for (const day of Object.keys(snapshots).sort()) {
    const age = (Date.parse(today) - Date.parse(day)) / DAY
    const week = Math.floor(Date.parse(day) / (7 * DAY))

    if (age > KEEP_DAYS || (age > DAILY_DAYS && weeks.has(week))) delete snapshots[day]
    else if (age > DAILY_DAYS) weeks.add(week)
  }
}

const sortedHistory = Object.keys(history).sort((a, b) => a.localeCompare(b)).map(repo => `  ${JSON.stringify(repo)}: ${JSON.stringify(Object.fromEntries(Object.entries(history[repo]).sort()))}`)

if (!onlyNew) writeFileSync(HISTORY, `{\n${sortedHistory.join(',\n')}\n}\n`)

const HOSTS = [
  ['claude-code', 'anthropics/claude-code', /claude[\s-]?code|\.claude\/|claude-plugin|claude-skills?/i],
  ['paperclip', 'paperclipai/paperclip', /paperclip/i],
  ['codex', 'openai/codex', /\bcodex\b/i],
  ['cursor', 'cursor/cursor', /\bcursor\b/i],
  ['gemini-cli', 'google-gemini/gemini-cli', /gemini[\s-]?cli/i],
  ['opencode', 'anomalyco/opencode', /\bopen[\s-]?code\b/i],
  ['copilot', 'github/copilot-cli', /copilot/i],
  ['openclaw', 'openclaw/openclaw', /openclaw|clawdbot|moltbot/i],
  ['hermes', 'NousResearch/hermes-agent', /\bhermes\b/i],
  ['orca', 'stablyai/orca', /orca\.dev|stablyai\/orca|\borca (bots?|ide|plugins?)\b/i],
]

// Skills follow the open Agent Skills format, which these hosts load and the skills CLI installs into; all of them also speak MCP.
const FIXED_HOSTS = { role: ['paperclip'], subagent: ['claude-code'], adapter: ['paperclip'], skill: ['claude-code', 'codex', 'cursor', 'gemini-cli', 'opencode', 'copilot', 'openclaw', 'hermes'], plugin: ['claude-code'], mod: ['claude-code'], mcp: ['claude-code', 'codex', 'cursor', 'gemini-cli', 'opencode', 'copilot', 'openclaw', 'hermes'], orca: ['orca'], bot: ['orca'] }

for (const entry of all) {
  const hosts = new Set(FIXED_HOSTS[entry.kind] ?? [])

  if (entry.paperclip) hosts.add('paperclip')
  if (entry.subagents) hosts.add('claude-code')

  // Orca imports any bot folder; OpenClaw and Hermes only count where the repository or the SOUL.md names them.
  if (entry.kind === 'bot' && entry.about) for (const [host, , words] of HOSTS) if ((host === 'openclaw' || host === 'hermes') && words.test(entry.about)) hosts.add(host)

  if (['project', 'tool', 'builder', 'guide'].includes(entry.kind)) {
    const about = `${entry.name} ${entry.description} ${(repos[entry.repo]?.topics ?? []).join(' ')}`

    for (const [host, home, words] of HOSTS) if (entry.repo !== home && words.test(about)) hosts.add(host)
  }

  entry.worksWith = HOSTS.map(([host]) => host).filter(host => hosts.has(host))
  delete entry.subagents
  delete entry.about
}

const ids = new Set(publishedIds)

for (const entry of all) {
  let id = entry.id

  for (let count = 2; ids.has(id); count++) id = `${entry.id}-${count}`

  entry.id = id
  ids.add(id)
}

if (onlyNew) {
  const listedNow = new Map([...runtimes, ...frameworks, ...tools, ...builders, ...guides].filter(entry => entry.repo).map(entry => [entry.repo.toLowerCase(), entry]))
  // An entry found on GitHub makes way for the one that is now kept by hand, as in the daily run.
  const replaced = published.agents.filter(agent => agent.id.startsWith('gh.') && agent.repo && (listedNow.has(agent.repo.toLowerCase()) || isOnlyExtensions({ repo: agent.repo, about: agent.description })))

  for (const { repo, ranks } of replaced) if (ranks && listedNow.has(repo.toLowerCase())) listedNow.get(repo.toLowerCase()).ranks = ranks

  writeFileSync(outPath, JSON.stringify({ ...published, kinds: readJson('data/kinds.json'), repos: { ...repos, ...published.repos }, agents: [...published.agents.filter(agent => !replaced.includes(agent)), ...all.map(slim)] }))
  console.log(`${all.length} new entries added to ${outPath}: ${all.map(entry => entry.id).join(', ') || 'none'}`)
} else {
  mkdirSync(dirname(outPath), { recursive: true })
  writeFileSync(outPath, `${JSON.stringify({ generatedAt: new Date().toISOString(), repos, agents: all })}\n`)

  const counts = Object.entries(Object.groupBy(all, entry => entry.kind)).map(([kind, list]) => `${list.length} ${kind}s`).join(', ')

  console.log(`${all.length} agents written to ${outPath}: ${counts}, ${Object.keys(repos).length} repositories`)
}

console.log(`GitHub REST requests left this hour: ${restBudget.remaining} of ${restBudget.limit}`)
