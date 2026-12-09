/* Playwright resolution for the local UI harness.
 *
 * The harness drives a real Chromium against fake data; it is a development
 * tool and is not needed at runtime. Resolution order:
 *   MEMBOX_PLAYWRIGHT  an explicit module spec (e.g. a checkout's
 *                      node_modules/playwright/index.mjs)
 *   playwright         the ordinary package spec, resolved from the caller
 * MEMBOX_CHROME overrides the Chromium binary; by default Playwright's own
 * bundled browser is used.
 */
export async function loadChromium () {
  const spec = process.env.MEMBOX_PLAYWRIGHT || 'playwright'
  try {
    const mod = await import(spec)
    const chromium = mod.chromium || (mod.default && mod.default.chromium)
    if (!chromium) throw new Error('module has no chromium export')
    return chromium
  } catch (err) {
    throw new Error(
      'cannot load Playwright from ' + JSON.stringify(spec) + ' (' + (err && err.message) + ')\n' +
      'install it with `npm i -D playwright && npx playwright install chromium`, ' +
      'or point MEMBOX_PLAYWRIGHT at an existing playwright entry.'
    )
  }
}

export async function launchBrowser (options = {}) {
  const chromium = await loadChromium()
  return chromium.launch({ ...options, executablePath: process.env.MEMBOX_CHROME || undefined })
}