/* Fixture harness: renders the real memobox client.js in a browser with NO
 * live DSH behind it. The RPC calls the view makes are answered from the
 * synthetic store below, so a layout change can be inspected (and screenshotted)
 * without touching — or exposing — the owner's real collection.
 *
 *   node dev/harness/fixture.mjs           # http://127.0.0.1:11098/
 *   node dev/harness/fixture.mjs?which=before   # serves the frozen pre-change copy
 *                                            in ./baseline/ (or MEMBOX_BEFORE)
 *
 * Used by dev/harness/tabs.mjs (the D-24 tab check). */
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const CLIENT_AFTER = fileURLToPath(new URL('../../client.js', import.meta.url))
/* Frozen copy of the pre-change client.js, kept in the repo so ?which=before
 * keeps working after the old checkout was removed. Override with MEMBOX_BEFORE. */
const CLIENT_BEFORE = process.env.MEMBOX_BEFORE || fileURLToPath(new URL('./baseline/client-4.2.1.js', import.meta.url))
const BUNDLE = fileURLToPath(new URL('./react-bundle.js', import.meta.url))
const PORT = Number(process.env.MEMBOX_PORT || 11098)

/* ---------------------------------------------------------------- fixture data */
const now = Date.now()
const iso = (ms) => new Date(ms).toISOString()
const at = (mins) => iso(now - mins * 60000)
const CLOUD = [
  { tag: '灵感', count: 4, firstAt: at(2900), lastAt: at(4), color: '#5cec34' },
  { tag: 'AI', count: 3, firstAt: at(2900), lastAt: at(26), color: '#3cc7ec' },
  { tag: '待调研', count: 2, firstAt: at(1500), lastAt: at(26), color: '#8b45e0' },
  { tag: '示例城', count: 2, firstAt: at(140), lastAt: at(140), color: '#ec8c3c' },
  { tag: '饭店', count: 1, firstAt: at(140), lastAt: at(140), color: '#e0459b' },
  { tag: '生活', count: 1, firstAt: at(200), lastAt: at(200), color: '#ec586c' },
  { tag: '产品', count: 1, firstAt: at(4), lastAt: at(4), color: '#c9d43c' },
]
const ENTRIES = [
  { id: 'mfx1', at: at(4), text: '收藏不该只是囤积，而应该是「随手放进去、过两周自己长出关联」。', url: undefined, tags: ['灵感', '产品'], attachments: [], annotationCount: 1 },
  { id: 'mfx2', at: at(26), text: '上下文缓存那篇论文值得细看，尤其是命中率与成本的那张图。', url: 'https://example.com/cache-paper', tags: ['AI', '待调研'], attachments: [], annotationCount: 0 },
  { id: 'mfx3', at: at(95), text: '墙上那家店的招牌，配色想抄一下。', tags: ['灵感'], attachments: [{ kind: 'image', rel: 'images/sign.png', name: 'sign.png', mediaType: 'image/png' }], annotationCount: 0 },
  { id: 'mfx4', at: at(140), text: '城南小吃店——下午四点就卖完，得早去。', tags: ['示例城', '饭店'], attachments: [], annotationCount: 0 },
  { id: 'mfx5', at: at(200), text: '取件提醒改到下周三上午。', tags: ['生活'], attachments: [], annotationCount: 0, private: true },
  { id: 'mfx6', at: at(1500), text: '客户发来的报价模板，第二页的付款条款要改。', url: 'https://example.com/quote', tags: ['待调研'], attachments: [], annotationCount: 2, updatedAt: at(300) },
  { id: 'mfx7', at: at(2900), text: '灵感卡：把「随手记」和「定期回看」拆成两个动作，做完整的人很少。', tags: ['灵感', 'AI'], attachments: [], annotationCount: 0 },
]
const STATS = {
  dir: 'C:\\Users\\owner\\.dsh\\notes',
  total: ENTRIES.length,
  privateCount: 1,
  weekAdded: 5,
  withUrl: 2,
  withImages: 1,
  untagged: 0,
  firstAt: ENTRIES[ENTRIES.length - 1].at,
  lastAt: ENTRIES[0].at,
  tagCloud: CLOUD,
  topTags: CLOUD.slice(0, 4).map(({ tag, count }) => ({ tag, count })),
}

/* ------------------------------------------------------------------- the stub */
const ROUTE_JS = `
window.__MBX = ${JSON.stringify({ entries: ENTRIES, stats: STATS })};
window.__MBX_ROUTE = function (method, args) {
  const D = window.__MBX
  const full = (id) => {
    const row = D.entries.find(e => e.id === id)
    if (!row) throw new Error('no entry with id ' + id)
    return Object.assign({}, row, {
      createdAt: row.at,
      attachments: (row.attachments || []).map(a => Object.assign({}, a, { hostPath: 'C:\\\\tmp\\\\' + a.rel })),
      annotations: (row.annotationCount ? [{ at: row.at, note: 'AI 批注示例：这条和「回看频率」那条是同一条线。' }] : []),
    })
  }
  switch (method) {
    case 'stats': return D.stats
    case 'list': {
      const q = String(args.query || '').toLowerCase()
      let rows = D.entries.filter(e => !q || (e.text || '').toLowerCase().includes(q))
      if (args.kind === 'link') rows = rows.filter(e => e.url)
      else if (args.kind === 'image') rows = rows.filter(e => (e.attachments || []).some(a => a.kind === 'image'))
      else if (args.kind === 'text') rows = rows.filter(e => !e.url && !(e.attachments || []).length)
      return { total: D.entries.length, matched: rows.length, offset: 0, entries: rows }
    }
    case 'get': return full(args.id)
    case 'meta.get': return { prefs: { privMode: false } }
    case 'meta.set': return {}
    default: return { ok: true }
  }
};
const __realFetch = window.fetch;
window.fetch = function (url, opts) {
  const u = String(url);
  if (u.indexOf('/memobox/rpc') === 0) {
    let body = {};
    try { body = JSON.parse((opts && opts.body) || '{}') } catch (e) {}
    let payload;
    try { payload = { value: window.__MBX_ROUTE(body.method, body.args || {}) } }
    catch (err) { payload = { error: String((err && err.message) || err) } }
    return Promise.resolve(new Response(JSON.stringify(payload), { status: 200, headers: { 'content-type': 'application/json' } }))
  }
  return __realFetch(url, opts)
};
`

const LOADER = `
window.__ModuleLoader__ = {
  registry: {},
  load ({ id, factory }) {
    const req = (name) => {
      if (name === 'react') return window.React
      throw new Error('unexpected require: ' + name)
    }
    this.registry[id] = factory(req)
  },
}
`

const HOST = `
const React = window.React
const registered = {}
const ctx = {
  effect (fn) { try { fn() } catch (e) { console.error('effect failed', e) } },
  inject (names, cb) { cb(ctx) },
  slots: {
    inject (name, fn) { registered[name] = fn(); return () => {} },
    register (spec, Comp) { return Comp },
  },
  resources: { register () {} },
  sidebarRightTabs: { register () {} },
  sidebarRight: { openResource (addr) { window.__MBX_OPENED = addr } },
  layout: {},
  /* enough of the session service that a send really "succeeds", so the view's
     own success line can be asserted (D-25). Prompts are recorded, not run. */
  remote: {
    session: {
      create: async () => ({ ok: true, value: { sessionId: 'sess-fixture' } }),
      prompt: async (args) => {
        /* NOTE: this block lives inside a template literal, so no \n escape may
           appear here — it would become a real newline and break the page. */
        const text = (args.content || []).map(c => c.text).join(String.fromCharCode(10))
        window.__MBX_SENT = (window.__MBX_SENT || []).concat(text)
        return { ok: true, value: { queued: true } }
      },
    },
  },
  sessions: {},
}
const mod = window.__ModuleLoader__.registry['dsh-memobox']
mod.apply(ctx)
window.ReactDOMClient.createRoot(document.getElementById('root')).render(React.createElement(registered['main']))
window.__ready = true
`

function page (which) {
  return `<!doctype html><html><head><meta charset="utf-8">
<style>
  :root {
    --dsw-alias-bg-base: #ffffff; --dsw-alias-bg-layer-1: #f7f7f8; --dsw-alias-bg-layer-2: #efeff1;
    --dsw-alias-label-primary: #17181a; --dsw-alias-label-secondary: #5b5f66; --dsw-alias-label-tertiary: #9aa0a6;
    --dsw-alias-border-l2: #e2e2e6; --dsw-alias-border-l3: #d0d0d6;
    --dsw-alias-brand-primary: #1f6feb; --dsw-alias-state-error-primary: #dd3333; --dsw-alias-state-warn-primary: #b7791f;
    --dsw-alias-state-success-primary: #137a4a;
    --dsw-radius-sm: 4px; --dsw-radius-md: 6px; --dsw-radius-lg: 10px; --dsw-radius-xl: 14px;
    --dsw-font-mono: ui-monospace, Menlo, Consolas, monospace;
  }
  html, body { margin: 0; height: 100%; background: var(--dsw-alias-bg-base); font-family: system-ui, -apple-system, "Segoe UI", "Noto Sans SC", sans-serif; }
  #root { height: 100vh; }
</style></head><body>
<div id="root"></div>
<script src="/react-bundle.js"></script>
<script>${LOADER}</script>
<script>${ROUTE_JS}</script>
<script src="/client.js?which=${which}"></script>
<script>${HOST}</script>
</body></html>`
}

/* a neutral 320x200 placeholder so thumbnails render something */
const PLACEHOLDER = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="320" height="200" fill="#d8dbe0"/>'
  + '<path d="M0 200 L110 96 L180 158 L232 118 L320 200Z" fill="#b6bcc6"/>'
  + '<circle cx="252" cy="52" r="22" fill="#c6ccd6"/></svg>')

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x')
  const send = (buf, type) => { res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }); res.end(buf) }
  const which = url.searchParams.get('which') === 'before' ? 'before' : 'after'
  if (url.pathname === '/') return send(page(which), 'text/html; charset=utf-8')
  if (url.pathname === '/react-bundle.js') return send(await readFile(BUNDLE), 'text/javascript; charset=utf-8')
  if (url.pathname === '/client.js') {
    const file = which === 'before' ? CLIENT_BEFORE : CLIENT_AFTER
    let src
    try { src = await readFile(file) } catch {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('missing client copy for "before": ' + file)
      return
    }
    return send(src, 'text/javascript; charset=utf-8')
  }
  if (url.pathname === '/memobox/asset') return send(PLACEHOLDER, 'image/svg+xml')
  res.writeHead(404); res.end('nope')
}).listen(PORT, '127.0.0.1', () => console.log('memobox fixture on http://127.0.0.1:' + PORT))