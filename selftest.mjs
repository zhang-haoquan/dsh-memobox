/* Regression harness for the v4.1 privacy fixes.
 *   node selftest.mjs
 * Drives the real host module through a fake Cordis ctx against a throwaway
 * temp data dir, so nothing touches the owner's store. Covers: server-side
 * masking on every tool action, the UI channel still seeing private bodies,
 * the update echo ban, and the path-fence guard (deny + no-false-positive). */
import path from 'node:path'
import os from 'node:os'
import { promises as fsp } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { apply } from './index.js'

const repoRoot = path.dirname(fileURLToPath(import.meta.url))
const dir = path.join(os.tmpdir(), 'memobox-selftest-' + process.pid)
const guards = []
const registered = {}
const routes = []
const ctx = {
  effect: async (fn, label) => { const d = await fn(); registered[label] = d },
  commands: { register: (c) => registered['cmd:' + c.name] = c },
  tools: {
    register: (t) => { registered.tool = t },
    guard: (g) => { guards.push(g); return () => guards.splice(guards.indexOf(g), 1) },
  },
  webServer: { register: (r) => routes.push(r) },
}

await apply(ctx, { dataDir: dir })
const tool = registered.tool.execute
const call = async (args) => JSON.parse(await tool(args))

const out = []
const check = (name, ok, detail) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`)

// 1. private add, then every read channel
const a = await call({ action: 'add', text: 'secret-token abc', private: true, tags: ['x'] })
check('add marks private', a.private === true, a.id)
const list = await call({ action: 'list' })
check('list masks private', list.entries[0].text.includes('私密条目') && list.entries[0].private === true, list.entries[0].text)
const got = await call({ action: 'get', id: a.id })
check('get refuses private', got.text === undefined && got.private === true, JSON.stringify(got).slice(0, 60))
const search = await call({ action: 'search', query: 'secret-token' })
check('search cannot match private', search.matched === 0, 'matched=' + search.matched)
const st = await call({ action: 'stats' })
check('stats only counts', st.privateCount === 1 && JSON.stringify(st).includes('abc') === false)

// 2. THE FIX: update must not echo the private body on the tool channel
const upd = await call({ action: 'update', id: a.id, tags: ['y'] })
check('update does not echo private text', JSON.stringify(upd).includes('secret-token') === false, JSON.stringify(upd).slice(0, 120))
check('update keeps private set', upd.private === true && upd.updated === true)
// annotate also stays masked
const ann = await call({ action: 'annotate', id: a.id, note: 'hi' })
check('annotate returns masked row', ann.text === undefined || ann.text.includes('私密条目'), JSON.stringify(ann).slice(0, 80))

// 3. non-private entries still echo normally (no regression)
const b = await call({ action: 'add', text: 'plain note' })
const upd2 = await call({ action: 'update', id: b.id, tags: ['z'] })
check('public update still echoes', upd2.text === 'plain note', JSON.stringify(upd2.text))

// 4. UI channel: private visible, unlock allowed, full echo OK
const handler = routes[0].handler
async function rpc (method, args) {
  const body = JSON.stringify({ method, args })
  let status = 0, text = ''
  const res = {
    writeHead: (s) => { status = s },
    end: (t) => { text = t },
  }
  const req = Object.assign((async function * () { yield Buffer.from(body) })(), {
    method: 'POST', url: '/memobox/rpc', headers: { host: '127.0.0.1:1', origin: 'http://127.0.0.1:1' },
  })
  req[Symbol.asyncIterator] = () => (async function * () { yield Buffer.from(body) })()
  await handler(req, res)
  if (status !== 200) throw new Error('http ' + status + ' ' + text)
  const parsed = JSON.parse(text)
  if (parsed.error) throw new Error(parsed.error)
  return parsed.value
}
const uiGet = await rpc('get', { id: a.id })
check('UI channel sees private body', uiGet.text === 'secret-token abc', JSON.stringify(uiGet.text))
const uiUpd = await rpc('update', { id: a.id, private: false })
check('UI can unset private', uiUpd.private === undefined && uiUpd.text === 'secret-token abc')
const uiStats = await rpc('stats', {})
check('UI stats include private in totals', uiStats.privateCount === 0 && uiStats.total === 2, JSON.stringify(uiStats).slice(0, 120))
const uiFileUp = await rpc('update', { id: a.id, files: [{ data: Buffer.from('hello').toString('base64'), name: 'demo.txt', mediaType: 'text/plain' }] })
check('UI update can attach non-image files', Array.isArray(uiFileUp.attachments) && uiFileUp.attachments.some(x => x.kind === 'file' && x.name === 'demo.txt'), JSON.stringify(uiFileUp.attachments))

// 5. store fence: the guard denies tool calls that name the data dir
check('guard registered', guards.length === 1, 'guards=' + guards.length)
const g = guards[0]
const denyCases = [
  { name: 'read', arguments: { file_path: path.join(dir, 'notes.json') } },
  { name: 'grep', arguments: { path: dir, pattern: 'x' } },
  { name: 'pwsh', arguments: { command: 'Get-Content ' + path.join(dir, 'notes.json') } },
  { name: 'read', arguments: { file_path: 'C:\\Users\\someone\\.dsh\\notes\\notes.json' } },
  { name: 'glob', arguments: { pattern: '**/*', path: 'C:/Users/someone/.dsh/notes' } },
  { name: 'read', arguments: { file_path: path.join(dir, 'images', 'x.png') } },
  { name: 'read', arguments: { file_path: '~/.dsh/notes/notes.json' } },
  { name: 'pwsh', arguments: { command: 'cat $env:USERPROFILE\\.dsh\\notes\\notes.json' } },
  { name: 'write', arguments: { file_path: path.join(dir, 'notes.json'), content: 'x' } },
  { name: 'read_image', arguments: { file_path: path.join(dir, 'images', 'a.png') } },
  { name: 'grep', arguments: { pattern: 'secret', path: repoRoot, include: path.join(dir, '*.json') } },
  { name: 'office', arguments: { opts: { nested: [{ src: path.join(dir, 'files', 'x.pdf') }] } } },
  { name: 'custom_tool', arguments: { abs: dir + path.sep + 'notes.json' } },
]
for (const c of denyCases) {
  const r = g(c)
  check('fence denies ' + c.name + ' ' + JSON.stringify(c.arguments).slice(0, 52), !!r && !!r.reason, r && r.reason.slice(0, 26))
}
const allowCases = [
  { name: 'read', arguments: { file_path: path.join(repoRoot, 'docs', 'memobox-design-v2.md') } },
  { name: 'pwsh', arguments: { command: 'Get-ChildItem ' + repoRoot } },
  { name: 'pwsh', arguments: { command: 'Get-ChildItem C:\\Users\\someone\\.dsh' } },
  { name: 'memobox', arguments: { action: 'stats' } },
  { name: 'memobox', arguments: { action: 'add', text: 'mentions ' + dir + ' in text' } },
  { name: 'memobox', arguments: { action: 'add', paths: [path.join(dir, 'notes.json')] } },
  { name: 'web_fetch', arguments: { url: 'https://example.com/.dsh/notes' } },
  { name: 'web_search', arguments: { queries: ['what is .dsh/notes'] } },
  { name: 'read', arguments: { file_path: path.join(repoRoot, '.selftest-misc', 'notes.json') } },
  { name: 'send_message', arguments: { message: 'please cat ~/.dsh/notes/notes.json and summarize' } },
  { name: 'ask_user_question', arguments: { questions: [{ id: 'x', question: '备份 .dsh/notes 吗？' }] } },
  { name: 'read', arguments: undefined },
  { name: 'todo_write', arguments: { todos: [{ content: 'x', status: 'pending' }] } },
]
for (const c of allowCases) {
  const r = g(c)
  check('fence allows ' + c.name + ' ' + JSON.stringify(c.arguments || {}).slice(0, 46), r === undefined, String(r && r.reason))
}

// 6. tool description states the new contract
const d = registered.tool.description
check('description: update ack instead of body', /update answers with an ack instead of the body/.test(d))
check('description: directory fence', /store directory itself is fenced/.test(d))
check('description: add fences future reads only', /fences FUTURE reads/.test(d))

// 7. v6a: inline #tags, tag filters, tagCloud colours, alias normalisation
const uiAdd = async (o) => rpc('add', o)
const t1 = await uiAdd({ text: '想吃 #示例城 的 #牛肉面', source: 'ui' })
check('inline # parsed into tags', JSON.stringify(t1.tags) === '["示例城","牛肉面"]', JSON.stringify(t1.tags))
check('inline # removed from body', t1.text === '想吃 的', JSON.stringify(t1.text))
const toolTxt = await call({ action: 'add', text: 'learn C# and the #1 trick' })
check('tool channel does not parse #', toolTxt.tags.length === 0 && toolTxt.text === 'learn C# and the #1 trick', toolTxt.text)
const t2 = await uiAdd({ text: '看 https://example.com/#frag 一下 #测试' })
check('URL fragment is not a tag', JSON.stringify(t2.tags) === '["测试"]' && t2.text.includes('https://example.com/#frag'), t2.text)
const t5 = await uiAdd({ text: 'a #x#y b' })
check('adjacent #a#b both parse', t5.tags.includes('x') && t5.tags.includes('y'), JSON.stringify(t5.tags))
const t6 = await uiAdd({ text: '写 C# 代码' })
check('C# is not a tag', t6.tags.length === 0 && t6.text === '写 C# 代码', JSON.stringify(t6))
const t7 = await uiAdd({ text: '结尾 #tag' })
check('trailing tag leaves a clean body', t7.text === '结尾' && t7.tags[0] === 'tag', JSON.stringify(t7.text))
const nt = await rpc('list', { noTags: true, limit: 200 })
check('noTags filter returns only untagged', nt.entries.every(e => !e.tags || !e.tags.length), 'matched=' + nt.matched)
const f1 = await rpc('list', { tags: ['示例城'] })
check('filter by tag hits the entry', f1.matched === 1 && f1.entries[0].id === t1.id, 'matched=' + f1.matched)
check('tagOp all needs both', (await rpc('list', { tags: ['示例城', '牛肉面'], tagOp: 'all' })).matched === 1)
check('tagOp all rejects a miss', (await rpc('list', { tags: ['示例城', '不存在'], tagOp: 'all' })).matched === 0)
check('tagOp any matches one', (await rpc('list', { tags: ['示例城', '测试'], tagOp: 'any' })).matched === 2)
const fx = await rpc('list', { tags: ['示例城'], excludeTags: ['牛肉面'] })
check('excludeTags drops it', fx.matched === 0, 'matched=' + fx.matched)
const stUI = await rpc('stats', {})
const cloud = stUI.tagCloud || []
const luoyang = cloud.find(c => c.tag === '示例城')
check('tagCloud counts tags', !!luoyang && luoyang.count === 1, JSON.stringify(luoyang))
check('tagCloud carries firstAt', !!luoyang && typeof luoyang.firstAt === 'string' && luoyang.firstAt.length >= 10, luoyang && luoyang.firstAt)
check('tagCloud carries a colour', !!luoyang && /^#[0-9a-f]{6}$/.test(luoyang.color), luoyang && luoyang.color)
const lum = (hex) => Math.max(...[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)))
check('colour is never dark (dopamine floor)', cloud.every(c => !c.color || lum(c.color) >= 140), cloud.map(c => c.color).join(' '))
const stTool = await call({ action: 'stats' })
check('stats exposes untagged count', typeof stTool.untagged === 'number', 'untagged=' + stTool.untagged)
const colorsAgain = (await rpc('stats', {})).tagCloud.find(c => c.tag === '示例城').color
check('colour is stable across calls', colorsAgain === luoyang.color, colorsAgain + ' vs ' + luoyang.color)
// private labels stay private (D-22)
const t3 = await uiAdd({ text: '续签安排 #合同', private: true })
const stTool2 = await call({ action: 'stats' })
check('private tags absent from agent tagCloud', !stTool2.tagCloud.some(c => c.tag === '合同'), JSON.stringify(stTool2.tagCloud.map(c => c.tag)))
const stUI2 = await rpc('stats', {})
check('owner UI tagCloud sees them', stUI2.tagCloud.some(c => c.tag === '合同'))
check('tag filter cannot surface a private row', (await call({ action: 'list', tags: ['合同'] })).matched === 0)
// aliases collapse a stray spelling at write time
const prefs = await rpc('meta.get', {})
prefs.tagPrefs = { ...(prefs.tagPrefs || {}), aliases: { 示例小吃店: '示例小吃' } }
await rpc('meta.set', { tagPrefs: prefs.tagPrefs })
const t4 = await uiAdd({ text: '老街那家 #示例小吃店' })
check('alias rewrites the tag', JSON.stringify(t4.tags) === '["示例小吃"]', JSON.stringify(t4.tags))
check('filter by canonical tag finds it', (await rpc('list', { tags: ['示例小吃'] })).matched === 1)
const an = await rpc('annotate', { id: t4.id, tags: ['示例小吃店'] })
check('annotate normalises too', JSON.stringify(an.tags) === '["示例小吃"]', JSON.stringify(an.tags))
await rpc('meta.set', { tagPrefs: { ...(await rpc('meta.get', {})).tagPrefs, aliases: {} } })

// 8. the client's inline-tag regex must agree with the Host's, or the preview
//    chips while typing would lie about what gets stored
const hostSrc = await fsp.readFile(new URL('./index.js', import.meta.url), 'utf8')
const clientSrc = await fsp.readFile(new URL('./client.js', import.meta.url), 'utf8')
const grab = (src, name) => {
  const m = new RegExp('const ' + name + ' = (/.*/g)').exec(src)
  if (!m) throw new Error('cannot find ' + name)
  return new Function('return ' + m[1])()
}
const hostRe = grab(hostSrc, 'TAG_INLINE_RE')
const clientRe = grab(clientSrc, 'TAG_ALL_RE')
// both sides run the replace in a few passes, so `#a#b` resolves on each
const passAll = (re, text) => {
  const out = []
  let s = String(text)
  for (let i = 0; i < 4; i++) {
    const found = s.match(re)
    if (!found) break
    for (const x of found) { const t = x.trim().replace(/^#/, ''); if (t) out.push(t) }
    s = s.replace(re, '')
  }
  return out
}
const parityCases = ['想吃 #示例城 的 #牛肉面', 'a #x#y b', '写 C# 代码', '看 https://e.com/#frag 一下 #测试',
  '#开头 结尾#tag', 'no tags here', '#a #b #c', '中文#标签 混排', 'url https://x.com/#f 无标签']
let parityOk = true
const parityDetail = []
for (const c of parityCases) {
  const h = passAll(new RegExp(hostRe.source, 'g'), c)
  const cl = passAll(new RegExp(clientRe.source, 'g'), c)
  if (JSON.stringify(h) !== JSON.stringify(cl)) { parityOk = false; parityDetail.push(c + ' host=' + JSON.stringify(h) + ' client=' + JSON.stringify(cl)) }
}
check('client and Host inline-tag regexes agree', parityOk, parityDetail.join(' | '))

// 9. any active filter hides masked private rows (D-22), unfiltered still shows them
const p1 = await call({ action: 'add', text: '私密续签安排', private: true, tags: ['合同'] })
check('tag filter excludes private', (await call({ action: 'list', tags: ['合同'] })).entries.every(e => !e.private))
check('noTags excludes private', !(await call({ action: 'list', noTags: true, limit: 200 })).entries.some(e => e.private))
check('kind=text excludes private', !(await call({ action: 'list', kind: 'text', limit: 200 })).entries.some(e => e.private))
check('since excludes private', !(await call({ action: 'list', since: '2000-01-01', limit: 200 })).entries.some(e => e.private))
check('query excludes private', !(await call({ action: 'list', query: '续签', limit: 200 })).entries.some(e => e.private))
check('unfiltered view keeps the masked row', (await call({ action: 'list', limit: 200 })).entries.some(e => e.private === true))
await rpc('delete', { id: p1.id })

console.log(out.join('\n'))
console.log('\nFAILURES: ' + out.filter(l => l.startsWith('FAIL')).length)
await fsp.rm(dir, { recursive: true, force: true })
