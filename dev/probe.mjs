/* Smoke probe against a running DSH Web host: opens the app in Chromium and
 * prints the title, URL and a slice of body text.
 *
 *   DSH_URL=http://127.0.0.1:11050 node dev/probe.mjs
 *   MEMBOX_SHOTS=<dir> node dev/probe.mjs     # where the screenshot lands
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchBrowser } from './browser.mjs'

const URL = process.env.DSH_URL || 'http://127.0.0.1:11050'
const HERE = path.dirname(fileURLToPath(import.meta.url))
const OUT = process.env.MEMBOX_SHOTS || HERE

const b = await launchBrowser()
const page = await b.newPage({ viewport: { width: 1440, height: 900 } })
page.on('console', m => { if (m.type() === 'error') console.log('[console.error]', m.text().slice(0, 200)) })
page.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 200)))
await page.goto(URL, { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(4000)
console.log('title:', await page.title())
console.log('url:', page.url())
const text = await page.evaluate(() => document.body.innerText.slice(0, 1500))
console.log('--- body text ---\n' + text)
const sidebar = await page.evaluate(() => {
  const els = [...document.querySelectorAll('aside, [class*="sidebar"], [class*="panel"]')]
  return els.slice(0, 8).map(e => e.className + ' :: ' + (e.innerText || '').replace(/\n/g, ' | ').slice(0, 200))
})
console.log('--- sidebar-ish ---\n' + sidebar.join('\n'))
await page.screenshot({ path: path.join(OUT, 'probe.png') })
await b.close()