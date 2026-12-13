import { exec } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'

import { each } from '../github.mjs'
import { listPackages, rawBytes, treeAt } from './lib.mjs'

const run = promisify(exec)

const [outPath = 'results/companies-check.json'] = process.argv.slice(2)
const CLI = process.env.PAPERCLIP_CLI ?? 'paperclipai'
const API_BASE = process.env.PAPERCLIP_API_BASE ?? 'http://127.0.0.1:3100'
const TIMEOUT = 150_000
const MAX_FILES = 2_000
const MAX_BYTES = 30 * 1024 * 1024

const trees = new Map()

const treeOf = (repo, commit) => {
  const key = `${repo}@${commit}`

  if (!trees.has(key)) trees.set(key, treeAt(repo, commit))

  return trees.get(key)
}

const download = async ({ repo, path, commit }, into) => {
  const blobs = await treeOf(repo, commit)
  const prefix = path === '.' ? '' : `${path}/`
  const files = (blobs ?? []).filter(blob => blob.path.startsWith(prefix))

  if (files.length === 0) throw new Error('the package is gone from its commit')
  if (files.length > MAX_FILES) throw new Error(`more than ${MAX_FILES} files`)
  if (files.reduce((sum, blob) => sum + (blob.size ?? 0), 0) > MAX_BYTES) throw new Error('larger than 30 MB')

  await each(files, async blob => {
    const target = join(into, ...blob.path.slice(prefix.length).split('/'))

    mkdirSync(dirname(target), { recursive: true })
    // Empty files have nothing to fetch, and in CI raw.githubusercontent.com answered some of them with HTTP 501.
    writeFileSync(target, blob.size === 0 ? '' : await rawBytes(repo, commit, blob.path))
  }, 12)
}

// The package only ever sits in a numbered folder, so nothing it names reaches the shell.
const dryRun = async dir => {
  const { stdout } = await run(`${CLI} company import "${dir}" --target new --dry-run --json --yes --api-base ${API_BASE}`, { timeout: TIMEOUT, maxBuffer: 256 * 1024 * 1024, cwd: tmpdir() })

  return JSON.parse(stdout.slice(stdout.indexOf('{')))
}

const verdictOf = preview => {
  const errors = preview.errors ?? []
  const agents = preview.plan?.agentPlans?.length ?? 0

  if (errors.length > 0) return { ok: false, problem: errors.join('; ').slice(0, 300) }
  if (agents === 0) return { ok: false, problem: 'the import plan has no agents' }

  return { ok: true, agents, skills: preview.manifest?.skills?.length ?? 0, warnings: (preview.warnings ?? []).length }
}

const root = mkdtempSync(join(tmpdir(), 'companies-check-'))
const packages = await listPackages()
let numbered = 0

const check = async one => {
  const dir = join(root, String(numbered++))

  const attempt = async () => {
    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    await download(one, dir)

    return verdictOf(await dryRun(dir))
  }

  try {
    try {
      return { ...one, ...(await attempt()) }
    } catch {
      // A slow runner, a busy server or a failed download should not cost a package its place.
      return { ...one, ...(await attempt()), attempts: 2 }
    }
  } catch (error) {
    const message = String(error.stderr || error.message).replace(/\u001b\[[0-9;]*m/g, '').trim()

    return { ...one, ok: false, problem: message.slice(0, 300) }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const results = await each(packages, check, 3)

rmSync(root, { recursive: true, force: true })

const passed = results.filter(result => result.ok)
const { stdout: version } = await run(`${CLI} --version`, { cwd: tmpdir() })

mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, `${JSON.stringify({ checkedAt: new Date().toISOString(), paperclipVersion: version.trim(), packages: results }, null, 1)}\n`)
console.log(`${passed.length} of ${results.length} packages pass the import dry run on Paperclip ${version.trim()}`)

for (const { repo, path, problem } of results.filter(result => !result.ok)) console.log(`  FAIL ${repo}/${path}: ${problem}`)

// So many failures mean the check is broken, not the packages, and the published list should stay as it is.
if (passed.length < results.length / 2) {
  console.error('More than half of the packages failed.')
  process.exit(1)
}
