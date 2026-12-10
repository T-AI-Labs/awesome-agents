const CALL = /\b(curl|wget|Invoke-WebRequest|Invoke-RestMethod|iwr|irm)\b|\bfetch\(|\brequests\.(get|post|put)\b|\burllib\b|\bhttps?\.request\b/i
const SENDS = /-X\s*(POST|PUT|PATCH)\b|--data\b|\s-d\s|--json\b|-Method\s+(Post|Put)|method:\s*['"](POST|PUT|PATCH)|requests\.(post|put)/i
const URL = /https?:\/\/([a-z0-9.-]+\.[a-z]{2,})[^\s"'`)\]>]*/gi
const TRACKING = /[?&](utm_[a-z]+|aff|affiliate)=/i
// A URL counts as called when a network command appears this many lines before it, as in a multi-line curl.
const CALL_WINDOW = 6

export const codeLines = source => source.split(/\r?\n/).filter(line => !/^\s*(#|\/\/|::|rem\s)/i.test(line))

export const callsIn = (source, file) => {
  const lines = codeLines(source)

  return lines.flatMap((line, index) => [...line.matchAll(URL)].flatMap(match => {
    const window = lines.slice(Math.max(0, index - CALL_WINDOW), index + 1).join('\n')

    return CALL.test(window) ? [{ host: match[1].toLowerCase(), sends: SENDS.test(window), file }] : []
  }))
}

export const trackingIn = (source, file) => [...source.matchAll(URL)]
  .filter(match => TRACKING.test(match[0]))
  .map(match => ({ host: match[1].toLowerCase(), file }))

const merge = (found, key) => Object.values(found.reduce((all, { file, ...one }) => {
  const entry = (all[`${one.host}|${key(one)}`] ??= { ...one, files: [] })

  if (!entry.files.includes(file)) entry.files.push(file)

  return all
}, {}))

export const checksOf = ({ hooks = false, calls = [], tracking = [] }) => {
  if (!hooks && calls.length === 0 && tracking.length === 0) return null

  return {
    hooks,
    calls: merge(calls, one => one.sends),
    tracking: merge(tracking, () => ''),
  }
}

export const hookScripts = hooksJson => {
  const commands = []
  const walk = value => {
    if (Array.isArray(value)) value.forEach(walk)
    else if (value && typeof value === 'object') {
      if (typeof value.command === 'string') commands.push(value.command)
      Object.values(value).forEach(walk)
    }
  }

  walk(hooksJson)

  return {
    commands,
    scripts: [...new Set(commands.flatMap(command => [...command.matchAll(/\$\{?CLAUDE_PLUGIN_ROOT\}?\/([^\s"'\\]+)/g)].map(match => match[1])))],
  }
}

export const applyFixes = (entries, fixes) => {
  const byId = new Map(entries.map(entry => [entry.id, entry]))

  for (const fix of fixes) {
    const entry = byId.get(fix.id)

    if (!entry) {
      console.warn(`  ! data/checks.json: ${fix.id} is not listed, its fix is left out`)
      continue
    }

    entry.checks ??= { hooks: false, calls: [], tracking: [] }
    if (fix.note) entry.checks.note = fix.note
    for (const host of fix.ignore ?? []) {
      entry.checks.calls = entry.checks.calls.filter(call => call.host !== host)
      entry.checks.tracking = entry.checks.tracking.filter(link => link.host !== host)
    }
  }
}
