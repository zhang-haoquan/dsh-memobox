/* D-27 regression: annotations must be readable, and copying them must not fold
 * the card. Drives dev/harness/fixture.mjs in Chromium.
 *
 *   node dev/harness/fixture.mjs      # one terminal
 *   node dev/harness/detail.mjs       # another */
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchBrowser } from '../browser.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
// MEMBOX_SHOTS lets a sandboxed session drop the images somewhere writable.
const OUT = process.env.MEMBOX_SHOTS || path.join(HERE, 'shots')
const BASE = process.env.MEMBOX_FIXTURE || 'http://127.0.0.1:11098'

await mkdir(OUT, { recursive: true })
const results = []
const check = (name, ok, detail) => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`) }

const b = await launchBrowser()
const page = await b.newPage({ viewport: { width: 1120, height: 1000 } })
const errors = []
page.on('pageerror', e => errors.push(String(e).slice(0, 200)))
await page.goto(BASE + '/?which=after', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.mbx-item', { timeout: 15000 })
await page.waitForTimeout(500)

const openEntry = async (re) => {
  const ok = await page.evaluate((src) => {
    const row = [...document.querySelectorAll('.mbx-item')].find(r => new RegExp(src).test(r.textContent || ''))
    if (!row) return false
    row.querySelector('.mbx-cardbody').click()
    return true
  }, re.source)
  if (!ok) throw new Error('entry not found: ' + re)
  await page.waitForSelector('.mbx-item.open .mbx-annitem', { timeout: 8000 })
  await page.waitForTimeout(200)
}

/* an entry with an annotation (mfx1) */
await openEntry(/收藏不该只是囤积/)
const isOpen = () => page.evaluate(() => !!document.querySelector('.mbx-item.open'))

/* 1. typography: no faux italic, no serif, readable size */
const type = await page.evaluate(() => {
  const el = document.querySelector('.mbx-item.open .mbx-annitem .mbx-full')
  const cs = getComputedStyle(el)
  return { style: cs.fontStyle, family: cs.fontFamily, size: cs.fontSize, lh: cs.lineHeight, color: cs.color }
})
check('annotation is not italic', type.style === 'normal', 'font-style=' + type.style)
check('annotation is not serif', !/serif/i.test(type.family) || /sans-serif/i.test(type.family), type.family.slice(0, 60))
check('annotation is at reading size', parseFloat(type.size) >= 13 && parseFloat(type.lh) >= 20, type.size + '/' + type.lh)
await page.screenshot({ path: path.join(OUT, 'detail-annotation.png') })

/* 2. drag-select across the annotation text must not fold the card */
const box = await page.locator('.mbx-item.open .mbx-annitem .mbx-full').boundingBox()
await page.mouse.move(box.x + 4, box.y + box.height / 2)
await page.mouse.down()
await page.mouse.move(box.x + Math.min(box.width - 4, 260), box.y + box.height / 2, { steps: 12 })
await page.mouse.up()
await page.waitForTimeout(250)
const drag = await page.evaluate(() => ({ sel: String(window.getSelection()), open: !!document.querySelector('.mbx-item.open') }))
check('drag-selecting annotation text keeps the card open', drag.open === true, 'open=' + drag.open)
check('drag-selecting actually selects text', drag.sel.trim().length > 0, JSON.stringify(drag.sel.slice(0, 24)))
await page.screenshot({ path: path.join(OUT, 'detail-selected.png') })

/* 3. a double-click to select one word must not fold it either */
await page.evaluate(() => window.getSelection().removeAllRanges())
const abox = await page.locator('.mbx-item.open .mbx-annitem .mbx-full').boundingBox()
await page.mouse.dblclick(abox.x + 10, abox.y + 10)
await page.waitForTimeout(250)
const dbl = await page.evaluate(() => ({ sel: String(window.getSelection()).trim(), open: !!document.querySelector('.mbx-item.open') }))
check('double-clicking annotation text keeps the card open', dbl.open === true, 'open=' + dbl.open)
check('double-click selected a word', dbl.sel.length > 0, JSON.stringify(dbl.sel.slice(0, 20)))

/* 4. the fold handle still works: a click on the card's meta strip */
await page.evaluate(() => window.getSelection().removeAllRanges())
await page.click('.mbx-item.open .mbx-meta .mbx-id')
await page.waitForTimeout(300)
check('clicking the meta strip still folds the card', (await isOpen()) === false)

/* 5. Esc folds it from the keyboard */
await openEntry(/收藏不该只是囤积/)
await page.focus('.mbx-item.open .mbx-cardbody')
await page.keyboard.press('Escape')
await page.waitForTimeout(250)
check('Escape folds the open card', (await isOpen()) === false)

/* 6. clicking the entry body text is a no-toggle zone as well */
await openEntry(/收藏不该只是囤积/)
await page.click('.mbx-item.open > .mbx-cardbody > .mbx-detail > .mbx-full')
await page.waitForTimeout(250)
check('clicking the body text does not fold the card', (await isOpen()) === true)

/* 7. typing a space in the ask box used to bubble to the card's keydown and
   fold the card mid-typing (the space was eaten too) */
await page.click('.mbx-item.open .mbx-ask input')
await page.keyboard.type('两个词 中间有空格')
await page.waitForTimeout(250)
const typed = await page.evaluate(() => ({
  open: !!document.querySelector('.mbx-item.open'),
  value: (document.querySelector('.mbx-item.open .mbx-ask input') || {}).value || '',
}))
check('typing spaces in the ask box keeps the card open', typed.open === true)
check('the typed spaces survive', typed.value === '两个词 中间有空格', JSON.stringify(typed.value))

/* 8. Escape inside that input must not fold the card either */
await page.keyboard.press('Escape')
await page.waitForTimeout(250)
check('Escape while typing does not fold the card', (await isOpen()) === true)

check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '))
await b.close()
const failed = results.filter(r => !r.ok)
console.log(`\n${results.length - failed.length}/${results.length} passed · shots in ${OUT}`)
process.exit(failed.length ? 1 : 0)