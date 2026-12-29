export const HOSTS = [
  { id: 'claude-code', label: 'Claude Code' },
  { id: 'paperclip', label: 'Paperclip' },
  { id: 'codex', label: 'Codex' },
  { id: 'cursor', label: 'Cursor' },
  { id: 'gemini-cli', label: 'Gemini CLI' },
  { id: 'opencode', label: 'OpenCode' },
  { id: 'copilot', label: 'Copilot' },
  { id: 'openclaw', label: 'OpenClaw' },
  { id: 'hermes', label: 'Hermes' },
  { id: 'orca', label: 'Orca' },
]
export const STANDALONE = { id: 'standalone', label: 'Standalone' }

export const ORCA_TYPES = [
  { id: 'panels', label: 'Panels', one: 'Panel' },
  { id: 'commands', label: 'Commands', one: 'Commands' },
  { id: 'integrations', label: 'Integrations', one: 'Integration' },
  { id: 'themes', label: 'Themes', one: 'Theme' },
  { id: 'terminal-themes', label: 'Terminal themes', one: 'Terminal theme' },
  { id: 'keybindings', label: 'Keybindings', one: 'Keybindings' },
  { id: 'languages', label: 'Languages', one: 'Code language' },
  { id: 'language-packs', label: 'Translations', one: 'Translation' },
  { id: 'icons', label: 'Icons', one: 'Icon theme' },
  { id: 'vm-recipes', label: 'Remote/VMs', one: 'VM recipes' },
  { id: 'games', label: 'Games', one: 'Game' },
  { id: 'editors', label: 'Editors', one: 'Editor' },
]
export const GUIDE_FORMS = [
  { id: 'course', label: 'Courses', one: 'Course' },
  { id: 'tutorial', label: 'Tutorials', one: 'Tutorial' },
  { id: 'guide', label: 'Guides', one: 'Guide' },
  { id: 'book', label: 'Books', one: 'Book' },
  { id: 'examples', label: 'Examples', one: 'Examples' },
  { id: 'cheatsheet', label: 'Cheat sheets', one: 'Cheat sheet' },
]
export const ORCA_SOURCES = [{ id: 'official', label: 'Official' }, { id: 'community', label: 'Community' }]
export const MOD_CATEGORIES = [
  { id: 'cost', label: 'Cost & Usage' },
  { id: 'overview', label: 'Monitoring' },
  { id: 'safety', label: 'Security' },
  { id: 'read', label: 'Themes & Display' },
  { id: 'flow', label: 'Productivity' },
  { id: 'fun', label: 'Games & Fun' },
]

export const LICENSES = [
  { id: 'open', label: 'Open source' },
  { id: 'mit', label: 'MIT', family: /^MIT\b/i },
  { id: 'apache', label: 'Apache 2.0', family: /^Apache-/i },
  { id: 'gpl', label: 'GPL', family: /^GPL-/i },
  { id: 'agpl', label: 'AGPL', family: /^AGPL-/i },
  { id: 'weak', label: 'LGPL, MPL and EPL', family: /^(LGPL|MPL|EPL)-/i },
  { id: 'bsd', label: 'BSD, ISC and similar', family: /^(BSD|ISC|0BSD|Unlicense|Zlib|OFL|BSL|Artistic|Python|PostgreSQL|WTFPL)\b/i },
  { id: 'cc', label: 'Creative Commons', family: /^CC/i },
  { id: 'source', label: 'Source-available' },
  { id: 'closed', label: 'Proprietary or custom' },
  { id: 'none', label: 'None or unknown' },
]
const OPEN_LICENSE = /^(MIT|MIT-0|Apache-2\.0|BSD-[234]-Clause(-\w+)?|ISC|0BSD|Unlicense|CC0-1\.0|CC-BY(-SA)?-4\.0|A?GPL-[23]\.0(-only|-or-later)?|LGPL-(2\.1|3\.0)(-only|-or-later)?|MPL-2\.0|EPL-2\.0|Zlib|OFL-1\.1|BSL-1\.0|Artistic-2\.0|Python-2\.0|PostgreSQL|WTFPL)$/i
const SOURCE_AVAILABLE = /\b(FSL|BUSL|PolyForm|Elastic-2\.0|SSPL)/i
export const licenseKindOf = license => {
  if (!license) return 'none'

  const choices = license.replace(/[()]/g, '').split(/\s+OR\s+/i)

  if (choices.some(choice => choice.split(/\s+AND\s+/i).every(part => OPEN_LICENSE.test(part.trim())))) return 'open'

  return SOURCE_AVAILABLE.test(license) ? 'source' : 'closed'
}
export const licensesOf = ({ license, licenseKind }) => {
  if (licenseKind !== 'open') return [licenseKind]

  const parts = license.replace(/[()]/g, '').split(/\s+(?:OR|AND)\s+/i)

  return ['open', ...LICENSES.filter(({ family }) => family && parts.some(part => family.test(part.trim()))).map(({ id }) => id)]
}
