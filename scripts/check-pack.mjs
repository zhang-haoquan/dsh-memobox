/* Verify what `npm pack` would publish.
 *
 * `package.json` -> `files` is the only gate: anything not listed there never
 * reaches the tarball, and `.gitignore` is irrelevant to npm. This script packs
 * in dry-run mode (no file is written), reads the real file list and fails when
 * it drifts from what this package must contain.
 *
 *   npm run check:pack
 *   node scripts/check-pack.mjs
 */
import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))

/** Exactly what ships. Update deliberately when the package gains a file. */
const EXPECTED = [
  'LICENSE',
  'README.md',
  'README.zh-CN.md',
  'client.js',
  'cordis.patch.yml',
  'icon.svg',
  'index.js',
  'locale/en.json',
  'locale/zh.json',
  'package.json',
  'selftest.mjs',
]

/** Paths that must never be published (dev tooling, docs, build output, secrets). */
const FORBIDDEN = [
  /^dev\//,
  /^docs\//,
  /^dist\//,
  /^scripts\//,
  /^node_modules\//,
  /^\.git/,
  /(^|\/)\.env/,
  /\.tgz$/,
  /\.pem$/,
]

const exec = (cmd) => execSync(cmd, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })

let meta
try {
  const out = exec('npm pack --dry-run --json --ignore-scripts')
  meta = JSON.parse(out.slice(out.indexOf('[')))[0]
} catch (err) {
  console.error('check:pack — `npm pack --dry-run --json` failed:', err.message)
  process.exit(1)
}

const actual = meta.files.map((f) => f.path).sort()
const problems = []

if (meta.name !== pkg.name) problems.push(`packed name ${meta.name} != package.json name ${pkg.name}`)
if (meta.version !== pkg.version) problems.push(`packed version ${meta.version} != package.json version ${pkg.version}`)
const expectedTarball = `${pkg.name}-${pkg.version}.tgz`
if (meta.filename !== expectedTarball) problems.push(`tarball is ${meta.filename}, expected ${expectedTarball}`)

for (const want of EXPECTED) {
  if (!existsSync(path.join(root, want))) problems.push(`expected file is missing on disk: ${want}`)
  if (!actual.includes(want)) problems.push(`expected in package but absent: ${want}`)
}
for (const got of actual) {
  if (!EXPECTED.includes(got)) problems.push(`unexpected file in package: ${got}`)
  for (const pattern of FORBIDDEN) {
    if (pattern.test(got)) problems.push(`forbidden path in package: ${got}`)
  }
}

if (problems.length) {
  console.error('check:pack — the published file list is wrong:\n')
  for (const line of [...new Set(problems)]) console.error('  ✗ ' + line)
  console.error(`\npacked ${actual.length} files: ${actual.join(', ')}`)
  console.error('fix `files` in package.json, or update EXPECTED in scripts/check-pack.mjs on purpose.')
  process.exit(1)
}

const kb = (meta.size / 1024).toFixed(1)
console.log(`check:pack — ok: ${actual.length} files, ${kb} kB, ${meta.filename}`)