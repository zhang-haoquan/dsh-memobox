/* D-24 regression: the capture / analysis deck. Renders dev/harness/fixture.mjs
 * in Chromium and checks the things the redesign can actually break:
 *   1. two tabs, exactly one visible pane, correct ARIA wiring;
 *   2. the draft (text + chip preview) SURVIVES a round trip through the AI tab;
 *   3. an entry-level "ask AI" auto-reveals the analysis pane instead of opening
 *      a confirmation bar off-screen;
 *   4. arrow keys walk the tab strip.
 * Also writes before/after screenshots into dev/harness/shots/.
 *
 *   node dev/harness/fixture.mjs      # in one terminal
 *   node dev/harness/tabs.mjs         # in another */
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { launchBrowser } from '../browser.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
// MEMBOX_SHOTS lets a sandboxed session drop the images somewhere writable.
const OUT = process.env.MEMBOX_SHOTS || path.join(HERE, 'shots')
const BASE = process.env.MEMBOX_FIXTURE || 'http://127.0.0.1:11098'

await mkdir(OUT, { recursive: true })
const results = []
const check = (name, ok, detail) => { results.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`) }

const b = await launchBrowser()
const page = await b.newPage({ viewport: { width: 1120, height: 1040 }, deviceScaleFactor: 1 })
const errors = []
page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)) })
page.on('pageerror', e => errors.push('pageerror: ' + String(e).slice(0, 200)))

const shot = (name) => page.screenshot({ path: path.join(OUT, name + '.png') })
const ready = async (which) => {
  await page.goto(BASE + '/?which=' + which, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.mbx-item', { timeout: 15000 })
  await page.waitForTimeout(500)
}

/* ------------------------------------------------------------------ before */
await ready('before')
/* the pre-change client already logs these in a dev React build; record them
   so "no new console errors" means exactly that. */
const beforeErrors = errors.length
errors.length = 0
const before = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('.mbx > .mbx-card')]
  const first = document.querySelector('.mbx-item').getBoundingClientRect()
  return {
    cards: cards.length,
    composes: document.querySelectorAll('.mbx-compose').length,
    ai: document.querySelectorAll('.mbx-ai').length,
    tabs: document.querySelectorAll('.mbx-tab').length,
    firstItemTop: Math.round(first.top),
    scrollY: Math.round(document.querySelector('.mbx').scrollTop),
    deckHeight: null,
  }
})
await shot('before')
console.log('before:', JSON.stringify(before))

/* ------------------------------------------------------------------- after */
await ready('after')
const after = await page.evaluate(() => {
  const deck = document.querySelector('.mbx-deck')
  const first = document.querySelector('.mbx-item').getBoundingClientRect()
  const tabs = [...document.querySelectorAll('.mbx-tab')]
  const paneOf = (id) => document.getElementById(id)
  return {
    cards: document.querySelectorAll('.mbx > .mbx-card').length,
    deck: !!deck,
    deckHeight: Math.round(deck.getBoundingClientRect().height),
    tabs: tabs.map(t => ({ label: t.textContent.trim(), sel: t.getAttribute('aria-selected'), controls: t.getAttribute('aria-controls'), tabIndex: t.tabIndex })),
    captureHidden: !!paneOf('mbx-pane-capture').hidden,
    aiHidden: !!paneOf('mbx-pane-ai').hidden,
    firstItemTop: Math.round(first.top),
  }
})
console.log('after:', JSON.stringify(after))
await shot('after-capture')

check('deck is one card', after.deck && after.cards >= 1, 'cards=' + after.cards + ' deckH=' + after.deckHeight)
check('two tabs', after.tabs.length === 2, JSON.stringify(after.tabs.map(t => t.label)))
check('capture tab selected by default', after.tabs[0] && after.tabs[0].sel === 'true' && after.tabs[1].sel === 'false')
check('ARIA: tab controls its pane', after.tabs[0].controls === 'mbx-pane-capture' && after.tabs[1].controls === 'mbx-pane-ai')
check('ARIA: roving tabindex', after.tabs[0].tabIndex === 0 && after.tabs[1].tabIndex === -1)
check('exactly one pane visible on load', after.captureHidden === false && after.aiHidden === true)
check('timeline moved up vs the old stacked layout', after.firstItemTop < before.firstItemTop,
  `before=${before.firstItemTop}px after=${after.firstItemTop}px (-${before.firstItemTop - after.firstItemTop}px)`)

/* draft + chip preview survive a tab round trip */
await page.click('.mbx-compose textarea')
await page.type('.mbx-compose textarea', '测试草稿 #灵感')
await page.waitForTimeout(150)
const draftBefore = await page.inputValue('.mbx-compose textarea')
const chipsBefore = await page.evaluate(() => document.querySelectorAll('.mbx-compose .mbx-inline .mbx-tag').length)
check('draft chip preview appears while typing', chipsBefore === 1, 'chips=' + chipsBefore)

await page.click('.mbx-tab >> nth=1')
await page.waitForTimeout(200)
const onAi = await page.evaluate(() => ({
  capture: !!document.getElementById('mbx-pane-capture').hidden,
  ai: !!document.getElementById('mbx-pane-ai').hidden,
  sel: [...document.querySelectorAll('.mbx-tab')].map(t => t.getAttribute('aria-selected')),
}))
check('AI tab shows the analysis pane only', onAi.capture === true && onAi.ai === false, JSON.stringify(onAi.sel))
await shot('after-ai')

await page.click('.mbx-tab >> nth=0')
await page.waitForTimeout(200)
const back = await page.evaluate(() => ({
  value: document.querySelector('.mbx-compose textarea').value,
  focused: document.activeElement === document.querySelector('.mbx-compose textarea'),
  chips: document.querySelectorAll('.mbx-compose .mbx-inline .mbx-tag').length,
}))
check('draft survives the switch', back.value === draftBefore, JSON.stringify(back.value))
check('caret returns to the box', back.focused === true)
check('chip preview survives the switch', back.chips === 1, 'chips=' + back.chips)

/* A BROAD action still confirms its scope, inside the analysis pane. */
await page.click('.mbx-tab >> nth=1')
await page.waitForTimeout(150)
await page.click('#mbx-pane-ai .mbx-btn:has-text("周回顾")')
await page.waitForTimeout(600)
const broad = await page.evaluate(() => {
  const bar = document.querySelector('.mbx-scope')
  const pane = document.getElementById('mbx-pane-ai')
  const vis = (el) => !!el && !el.hidden && el.getBoundingClientRect().height > 0
  return {
    scope: !!bar,
    inPane: !!bar && !!bar.closest('#mbx-pane-ai'),
    paneVisible: vis(pane),
    tabSel: document.querySelectorAll('.mbx-tab')[1].getAttribute('aria-selected'),
    barInViewport: !!bar && bar.getBoundingClientRect().top >= 0 && bar.getBoundingClientRect().bottom <= window.innerHeight,
  }
})
check('template action keeps the scope confirmation', broad.scope === true && broad.paneVisible === true, JSON.stringify(broad))
check('scope bar lives inside the analysis pane', broad.inPane === true)
check('scope bar is on screen when it opens', broad.barInViewport === true)
await shot('after-scope')
await page.click('.mbx-scope .mbx-btn:has-text("取消")')
await page.waitForTimeout(200)

/* D-25: asking about ONE entry is already scoped. It must send immediately,
   leave the deck's tab exactly as it was, and report back in place — no tab
   jump, no confirmation of something the user just said. */
await page.click('.mbx-tab >> nth=0')
await page.waitForTimeout(150)
await page.evaluate(() => { window.__MBX_SENT = [] })
const tabBeforeAsk = await page.evaluate(() => [...document.querySelectorAll('.mbx-tab')].map(t => t.getAttribute('aria-selected')))
await page.evaluate(async () => {
  const rows = [...document.querySelectorAll('.mbx-item')]
  const row = rows.find(r => /收藏不该只是囤积/.test(r.textContent || ''))
  row.querySelector('.mbx-cardbody').click()
  return true
})
await page.waitForSelector('.mbx-item.open .mbx-ask input', { timeout: 8000 })
await page.fill('.mbx-item.open .mbx-ask input', '这条和哪条相关？')
await page.keyboard.press('Enter')
await page.waitForTimeout(900)
const single = await page.evaluate(() => {
  const item = document.querySelector('.mbx-item.open')
  return {
    tabSel: [...document.querySelectorAll('.mbx-tab')].map(t => t.getAttribute('aria-selected')),
    scope: !!document.querySelector('.mbx-scope'),
    note: (item.querySelector('.mbx-note') || {}).textContent || '',
    sent: (window.__MBX_SENT || []).length,
    promptHasId: (window.__MBX_SENT || []).join('\n').includes('mfx1'),
    asked: (window.__MBX_SENT || []).join('\n').includes('这条和哪条相关'),
    inputCleared: item.querySelector('.mbx-ask input').value === '',
  }
})
check('single-entry ask leaves the tab alone', JSON.stringify(single.tabSel) === JSON.stringify(tabBeforeAsk),
  'before=' + JSON.stringify(tabBeforeAsk) + ' after=' + JSON.stringify(single.tabSel))
check('single-entry ask does NOT ask for confirmation', single.scope === false)
check('single-entry ask sends exactly that entry', single.sent === 1 && single.promptHasId === true, 'sent=' + single.sent)
check('single-entry ask carries the question', single.asked === true)
check('result line appears where you asked', /已发送|Queued/.test(single.note), single.note)
await shot('after-ask-single')

/* D-25/private: consent stays, but in place. */
const tabBeforePriv = await page.evaluate(() => [...document.querySelectorAll('.mbx-tab')].map(t => t.getAttribute('aria-selected')))
await page.evaluate(() => {
  const rows = [...document.querySelectorAll('.mbx-item')]
  const row = rows.find(r => /取件提醒/.test(r.textContent || ''))
  row.querySelector('.mbx-cardbody').click()
  return !!row
})
await page.waitForSelector('.mbx-item.open .mbx-ask input', { timeout: 8000 })
await page.fill('.mbx-item.open .mbx-ask input', '这条要复查什么？')
await page.keyboard.press('Enter')
await page.waitForTimeout(600)
const privAsk = await page.evaluate(() => {
  const item = document.querySelector('.mbx-item.open')
  return {
    strip: !!item.querySelector('.mbx-askwarn'),
    warn: (item.querySelector('.mbx-askwarn') || {}).textContent || '',
    scope: !!document.querySelector('.mbx-scope'),
    tabSel: [...document.querySelectorAll('.mbx-tab')].map(t => t.getAttribute('aria-selected')),
    sent: (window.__MBX_SENT || []).length,
  }
})
check('private ask pauses for consent, in place', privAsk.strip === true && privAsk.scope === false, JSON.stringify(privAsk.warn))
check('private ask leaves the tab alone', JSON.stringify(privAsk.tabSel) === JSON.stringify(tabBeforePriv),
  'before=' + JSON.stringify(tabBeforePriv) + ' after=' + JSON.stringify(privAsk.tabSel))
check('private ask sends nothing yet', privAsk.sent === 1, 'sent=' + privAsk.sent)
await shot('after-ask-private')
await page.click('.mbx-item.open .mbx-askwarn .mbx-btn.primary')
await page.waitForTimeout(800)
const privSent = await page.evaluate(() => ({
  sent: (window.__MBX_SENT || []).length,
  last: (window.__MBX_SENT || []).slice(-1).join('\n'),
  stripGone: !document.querySelector('.mbx-item.open .mbx-askwarn'),
}))
check('consenting sends the private entry', privSent.sent === 2 && privSent.last.includes('private: included by owner'),
  'sent=' + privSent.sent)

/* keyboard: arrows walk the strip */
await page.click('.mbx-tab >> nth=1')
await page.keyboard.press('ArrowLeft')
await page.waitForTimeout(120)
const kb1 = await page.evaluate(() => ({
  sel: [...document.querySelectorAll('.mbx-tab')].map(t => t.getAttribute('aria-selected')),
  focus: document.activeElement && document.activeElement.textContent.trim(),
}))
await page.keyboard.press('ArrowRight')
await page.waitForTimeout(120)
const kb2 = await page.evaluate(() => [...document.querySelectorAll('.mbx-tab')].map(t => t.getAttribute('aria-selected')))
check('ArrowLeft moves to the capture tab', kb1.sel[0] === 'true' && kb1.focus === '写下此刻', JSON.stringify(kb1.focus))
check('ArrowRight moves back to the AI tab', kb2[1] === 'true', JSON.stringify(kb2))

/* The dev React bundle warns about the icon SVGs' kebab-case attributes in
   BOTH versions (before=4); those are noise here, anything else is a regression. */
const freshErrors = errors.filter(e => !/Invalid DOM property/.test(e))
check('no new console errors', freshErrors.length === 0,
  `(known kebab SVG warnings: before=${beforeErrors} after=${errors.length}) ${freshErrors.slice(0, 2).join(' | ')}`)

/* the sealed (private) latch lost its border flip when the deck took over the
   card chrome, so check the accent still reads */
await page.click('.mbx-tab >> nth=0')
await page.waitForTimeout(150)
await page.click('.mbx-compose .mbx-seal')
await page.waitForTimeout(250)
const sealed = await page.evaluate(() => {
  const c = document.querySelector('.mbx-compose')
  const cs = c && getComputedStyle(c)
  const band = c && getComputedStyle(c, '::before')
  return {
    cls: c ? c.className : '',
    warn: !!c && /state-warn/.test(cs.backgroundColor) === false ? cs.backgroundColor : cs.backgroundColor,
    bandWidth: band ? band.width : '',
    primary: document.querySelector('.mbx-compose .mbx-btn.primary').textContent,
  }
})
check('private latch tints the capture pane', / priv$/.test(sealed.cls) && sealed.bandWidth === '2px', JSON.stringify(sealed))
check('private latch renames the primary button', /私密|private/i.test(sealed.primary), sealed.primary)
await shot('after-private')
await page.click('.mbx-compose .mbx-seal')
await page.waitForTimeout(150)

/* narrow window: the strip must not overflow the card */
const narrow = await b.newPage({ viewport: { width: 560, height: 900 } })
await narrow.goto(BASE + '/?which=after', { waitUntil: 'domcontentloaded' })
await narrow.waitForSelector('.mbx-item', { timeout: 15000 })
await narrow.waitForTimeout(400)
const fit = await narrow.evaluate(() => {
  const v = document.querySelector('.mbx')
  const deck = document.querySelector('.mbx-deck')
  const tabs = [...document.querySelectorAll('.mbx-tab')]
  return {
    overflow: v.scrollWidth - v.clientWidth,
    deckW: Math.round(deck.getBoundingClientRect().width),
    tabsW: tabs.reduce((s, t) => s + t.getBoundingClientRect().width, 0),
  }
})
check('narrow window: no horizontal overflow', fit.overflow <= 1, JSON.stringify(fit))
await narrow.screenshot({ path: path.join(OUT, 'narrow-capture.png') })
await narrow.close()

/* a 2x crop of the deck, for looking at the tab affordance itself */
const zoom = await b.newPage({ viewport: { width: 1120, height: 1040 }, deviceScaleFactor: 2 })
await zoom.goto(BASE + '/?which=after', { waitUntil: 'domcontentloaded' })
await zoom.waitForSelector('.mbx-item', { timeout: 15000 })
await zoom.waitForTimeout(500)
const clip = await zoom.evaluate(() => {
  const r = document.querySelector('.mbx-deck').getBoundingClientRect()
  return { x: Math.max(0, r.x - 10), y: Math.max(0, r.y - 10), width: Math.min(r.width + 20, 1100), height: r.height + 20 }
})
await zoom.screenshot({ path: path.join(OUT, 'zoom-capture.png'), clip })
await zoom.click('.mbx-tab >> nth=1')
await zoom.waitForTimeout(300)
await zoom.screenshot({ path: path.join(OUT, 'zoom-ai.png'), clip })
await zoom.close()

await b.close()
const failed = results.filter(r => !r.ok)
console.log(`\n${results.length - failed.length}/${results.length} passed · shots in ${OUT}`)
process.exit(failed.length ? 1 : 0)