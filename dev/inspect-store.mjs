/* Print a structural summary of the live store over the plugin's own RPC.
 * Requires a running DSH Web host; MEMBOX_RPC overrides the endpoint. */
const RPC = process.env.MEMBOX_RPC || 'http://127.0.0.1:11050/memobox/rpc'
const ORIGIN = new URL(RPC).origin
async function rpc (method, args) {
  const res = await fetch(RPC, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ method, args: args || {} }),
  })
  const j = await res.json()
  if (j.error) throw new Error(j.error)
  return j.value
}
const l = await rpc('list', { limit: 100 })
console.log('total', l.total, 'matched', l.matched, 'rows', l.entries.length)
for (const r of l.entries) {
  const f = await rpc('get', { id: r.id })
  const bytes = JSON.stringify(f).length
  console.log([
    r.id,
    'textLen=' + (f.text || '').length,
    'newlines=' + ((f.text || '').match(/\n/g) || []).length,
    'url=' + (f.url ? 'y' : 'n'),
    'tags=' + (f.tags || []).length,
    'ann=' + (f.annotations || []).length,
    'atts=' + (f.attachments || []).map(a => a.kind + ':' + a.name).join(','),
    'private=' + !!f.private,
    'rowPreview=' + JSON.stringify((r.text || '').slice(0, 40)),
    'getPayload=' + bytes + 'B',
  ].join(' | '))
  for (const a of (f.attachments || [])) {
    if (a.kind !== 'image') continue
    const t = performance.now()
    const res = await fetch(ORIGIN + '/memobox/asset?path=' + encodeURIComponent(a.rel))
    const buf = await res.arrayBuffer()
    console.log('   asset', a.rel, res.status, (buf.byteLength / 1024).toFixed(0) + 'KB', (performance.now() - t).toFixed(1) + 'ms')
  }
}
