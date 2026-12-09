/* Measure the real latency of the RPC calls the MemoBox view makes,
 * including the keep-alive / connection-reuse behaviour a browser sees.
 * Requires a running DSH Web host; MEMBOX_RPC overrides the endpoint. */
const RPC = process.env.MEMBOX_RPC || 'http://127.0.0.1:11050/memobox/rpc'
const ORIGIN = new URL(RPC).origin

async function call (method, args) {
  const t = performance.now()
  const res = await fetch(RPC, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: ORIGIN, host: new URL(RPC).host },
    body: JSON.stringify({ method, args: args || {} }),
  })
  const json = await res.json()
  return { ms: performance.now() - t, bytes: JSON.stringify(json).length, ok: res.ok, err: json.error }
}

const stat = (xs) => {
  const s = [...xs].sort((a, b) => a - b)
  const p = (q) => s[Math.min(s.length - 1, Math.floor(q * s.length))]
  return `min ${s[0].toFixed(1)} p50 ${p(0.5).toFixed(1)} p90 ${p(0.9).toFixed(1)} max ${s[s.length - 1].toFixed(1)} ms`
}

const list = await call('list', { limit: 100, offset: 0, query: '', kind: 'all' })
const ids = (await call('list', { limit: 100 })).value?.entries?.map(e => e.id) || []
console.log('entries:', ids.length)

const getTimes = [], listTimes = [], statsTimes = []
for (let i = 0; i < 40; i++) {
  const r = await call('get', { id: ids[i % ids.length] })
  getTimes.push(r.ms)
  if (i % 10 === 9) {
    const a = await call('list', { limit: 100, offset: 0, query: '', kind: 'all' })
    listTimes.push(a.ms)
    const s = await call('stats', {})
    statsTimes.push(s.ms)
  }
}
console.log('get   x40 ', stat(getTimes), '| last bytes', (await call('get', { id: ids[0] })).bytes)
console.log('list  x' + listTimes.length, stat(listTimes))
console.log('stats x' + statsTimes.length, stat(statsTimes))

/* concurrent: what the page sees while the 15s auto-refresh overlaps a click */
const burst = await Promise.all([
  call('list', { limit: 100 }), call('stats', {}),
  call('get', { id: ids[0] }), call('get', { id: ids[1] }),
])
console.log('burst:', burst.map(r => r.ms.toFixed(1)).join(' / '))
