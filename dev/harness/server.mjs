/* Standalone harness: runs the real memobox client.js against a fake DSH host,
 * proxying /memobox/* to the live desktop host so data and assets are real.
 * Used to watch the DOM frame by frame while an entry is expanded. */
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const CLIENT = fileURLToPath(new URL('../../client.js', import.meta.url))
const BUNDLE = fileURLToPath(new URL('./react-bundle.js', import.meta.url))
// A running DSH Web host that serves /memobox/*; override for another port.
const UPSTREAM = process.env.MEMBOX_UPSTREAM || 'http://127.0.0.1:11050'
const PORT = Number(process.env.MEMBOX_PORT || 11099)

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
  sidebarRight: { openResource () {} },
  remote: {}, sessions: {}, layout: {},
}
const mod = window.__ModuleLoader__.registry['dsh-memobox']
mod.apply(ctx)
window.ReactDOMClient.createRoot(document.getElementById('root')).render(React.createElement(registered['main']))
window.__ready = true
`

const page = `<!doctype html><html><head><meta charset="utf-8">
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
<script src="/client.js"></script>
<script>${HOST}</script>
</body></html>`

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x')
  const send = (buf, type) => { res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }); res.end(buf) }
  if (url.pathname === '/') return send(page, 'text/html; charset=utf-8')
  if (url.pathname === '/react-bundle.js') return send(await readFile(BUNDLE), 'text/javascript; charset=utf-8')
  if (url.pathname === '/client.js') return send(await readFile(CLIENT), 'text/javascript; charset=utf-8')
  if (url.pathname.startsWith('/memobox/')) {
    const body = req.method === 'POST' ? await collect(req) : undefined
    const upstream = await fetch(UPSTREAM + url.pathname + url.search, {
      method: req.method,
      headers: { 'content-type': 'application/json', host: '127.0.0.1:11050' },
      body,
    })
    const buf = Buffer.from(await upstream.arrayBuffer())
    res.writeHead(upstream.status, {
      'content-type': upstream.headers.get('content-type') || 'application/json',
      'cache-control': upstream.headers.get('cache-control') || 'no-store',
    })
    return res.end(buf)
  }
  res.writeHead(404); res.end('nope')
})
function collect (req) {
  return new Promise((resolve) => {
    const cs = []
    req.on('data', c => cs.push(c))
    req.on('end', () => resolve(Buffer.concat(cs)))
  })
}
server.listen(PORT, '127.0.0.1', () => console.log('harness on http://127.0.0.1:' + PORT))
