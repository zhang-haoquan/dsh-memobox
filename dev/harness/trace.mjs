/* Frame-by-frame trace of expanding a memobox entry in the harness page. */
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchBrowser } from '../browser.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const b = await launchBrowser()
const page = await b.newPage({ viewport: { width: 1180, height: 900 } })
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[console.' + m.type() + ']', m.text().slice(0, 160)) })
page.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 300)))
await page.goto('http://127.0.0.1:11099/', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.mbx-item', { timeout: 15000 })
await page.waitForTimeout(1500)

const ids = await page.evaluate(() => [...document.querySelectorAll('.mbx-item')].map(el => ({
  id: el.querySelector('.mbx-id, .mbx-ctime')?.textContent,
  text: (el.querySelector('.mbx-preview')?.textContent || '').slice(0, 24),
  hasImg: !!el.querySelector('.mbx-thumbs img'),
})))
console.log('rows:', ids.length)
console.log(ids.map((r, i) => `  [${i}] ${r.text || '(no text)'}${r.hasImg ? ' 🖼' : ''}`).join('\n'))

const trace = async (label, idx) => {
  const out = await page.evaluate(async ({ idx, label }) => {
    const items = [...document.querySelectorAll('.mbx-item')]
    const el = items[idx]
    el.querySelector('.mbx-cardbody').scrollIntoView({ block: 'center' })
    const frame = () => new Promise(r => requestAnimationFrame(r))
    const snap = (t) => {
      const card = document.querySelector('.mbx-item.open .mbx-cardbody') || el.querySelector('.mbx-cardbody')
      const imgs = [...card.querySelectorAll('img')].map(i => ({ cw: i.clientWidth, nat: i.naturalWidth, complete: i.complete }))
      return {
        t: +t.toFixed(1),
        h: +card.getBoundingClientRect().height.toFixed(1),
        open: el.className.includes('open'),
        loading: /加载中|Loading/.test(card.textContent || ''),
        noDetail: /没加载上/.test(card.textContent || ''),
        nImgs: imgs.length,
        imgNotReady: imgs.filter(i => !i.complete || !i.naturalWidth).length,
        chars: (card.innerText || '').length,
      }
    }
    const t0 = performance.now()
    el.querySelector('.mbx-cardbody').click()
    const rows = [snap(0)]
    for (let i = 0; i < 40; i++) { await frame(); rows.push(snap(performance.now() - t0)); if (rows.length > 3 && i > 12) break }
    await new Promise(r => setTimeout(r, 400))
    rows.push(snap(performance.now() - t0))
    return { label, rows }
  }, { idx, label })
  console.log('\n=== ' + label + ' ===')
  for (const r of out.rows) {
    console.log(`t=${String(r.t).padStart(7)}ms h=${String(r.h).padStart(6)} ${r.open ? 'open ' : '     '}`
      + `${r.loading ? '[加载中] ' : ''}${r.noDetail ? '[noDetail] ' : ''}`
      + `imgs=${r.nImgs} notReady=${r.imgNotReady} textChars=${r.chars}`)
  }
}

// 1) text-only entry, first open (uncached)
await trace('A first-open text entry #2', 2)
await page.waitForTimeout(300)
// collapse it
await page.evaluate(() => document.querySelector('.mbx-item.open .mbx-cardbody').click())
await page.waitForTimeout(400)
// 2) same entry, second open (cached full)
await trace('B second-open same entry #2', 2)
await page.evaluate(() => document.querySelector('.mbx-item.open .mbx-cardbody')?.click())
await page.waitForTimeout(400)
// 3) image entry, first open
const imgIdx = ids.findIndex(r => r.hasImg)
if (imgIdx >= 0) {
  await trace('C first-open image entry #' + imgIdx, imgIdx)
  await page.screenshot({ path: path.join(HERE, 'open-image.png') })
}
await b.close()
