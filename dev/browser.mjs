/* Playwright resolution for the local UI harness.
 *
 * The harness drives a real Chromium against fake data; it is a development
 * tool and is not needed at runtime. Resolution order:
 *   MEMBOX_PLAYWRIGHT  an explicit module spec (e.g. a checkout's
 *                      node_modules/playwright/index.mjs)
 *   playwright         the ordinary package spec, resolved from the caller
 *   <sibling DSH checkout>/.pnpm 里的 playwright 包 index.mjs
 *                      — the machine this project is developed on installs
 *                      Playwright there, not here, so bare `playwright` fails
 * MEMBOX_CHROME overrides the Chromium binary; otherwise the newest
 * ms-playwright chromium build, then a system Chrome/Edge.
 *
 * Without these fallbacks the harness dies with "install playwright" on a
 * machine that has it, and a session then skips UI verification.
 */
import { readdirSync } from 'node:fs'
import path from 'node:path'

const CHECKOUTS = ['D:/Project/deepseek-harness-dsh']
const BROWSER_DIRS = [
  path.join(process.env.LOCALAPPDATA || '', 'ms-playwright'),
]
const SYSTEM_BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
]

function playwrightCandidates () {
  const out = []
  for (const root of CHECKOUTS) {
    const store = path.join(root, 'node_modules', '.pnpm')
    let names = []
    try { names = readdirSync(store) } catch { continue }
    for (const n of names.filter(x => /^playwright@\d/.test(x)).sort().reverse()) {
      const entry = path.join(store, n, 'node_modules', 'playwright', 'index.mjs')
      try { readdirSync(path.dirname(entry)); out.push('file:///' + entry.split(path.sep).join('/')) } catch { /* not there */ }
    }
  }
  return out
}

function browserCandidate () {
  for (const dir of BROWSER_DIRS) {
    let names = []
    try { names = readdirSync(dir) } catch { continue }
    const hit = names.filter(x => /^chromium-\d+$/.test(x)).sort().reverse()
      // Playwright ships chrome-win64 on 64-bit Windows; older builds used
      // chrome-win, so try both before falling back to a system browser.
      .flatMap(x => ['chrome-win64', 'chrome-win', 'chrome-win32'].map(sub => path.join(dir, x, sub, 'chrome.exe')))
      .find(p => { try { readdirSync(path.dirname(p)); return true } catch { return false } })
    if (hit) return hit
  }
  return SYSTEM_BROWSERS.find(p => { try { readdirSync(path.dirname(p)); return true } catch { return false } }) || undefined
}

export async function loadChromium () {
  const specs = [process.env.MEMBOX_PLAYWRIGHT, 'playwright', ...playwrightCandidates()].filter(Boolean)
  let last = null
  for (const spec of specs) {
    try {
      const mod = await import(spec)
      const chromium = mod.chromium || (mod.default && mod.default.chromium)
      if (chromium) return chromium
      last = new Error('module has no chromium export')
    } catch (err) { last = err }
  }
  throw new Error(
    'cannot load Playwright from ' + JSON.stringify(specs) + ' (' + (last && last.message) + ')\n' +
    'install it with `npm i -D playwright && npx playwright install chromium`, ' +
    'or point MEMBOX_PLAYWRIGHT at an existing playwright entry.'
  )
}

export async function launchBrowser(options = {}) {
  const chromium = await loadChromium()
  return chromium.launch({ ...options, executablePath: process.env.MEMBOX_CHROME || browserCandidate() })
}