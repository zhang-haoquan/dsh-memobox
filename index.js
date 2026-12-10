/**
 * Memobox — a personal bookmarks & notes store (Host half).
 *
 * Capture: the `/note` slash command (text, links, pasted images/files), the
 * `memobox` agent tool, and the left-bar MemoBox view (no Settings section
 * since D-19 — the view registers `main` + `sidebar.panellist` only).
 *
 * Data lives as plain files under `<dataDir>` (default `<DSH_HOME>/notes`,
 * row config `dataDir` may override):
 *   notes.json        entry index, atomically rewritten
 *   images/<file>     image attachments
 *   files/<file>      other attachments
 * Plain files keep the collection backup- and grep-friendly, but private
 * entries are never handed out through the agent channel: the tool masks them
 * server-side, and a tool guard denies any call that names this directory.
 *
 * @module dsh-memobox
 */
import { promises as fsp } from 'node:fs'
import path from 'node:path'
import os from 'node:os'

export const name = 'memobox'
export const inject = ['tools', 'commands', 'webServer']

const IMAGE_EXT_MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' }
const IMAGE_MIME_EXT = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' }
const EXT_MIME = { ...IMAGE_EXT_MIME, '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.json': 'application/json' }
const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024
const MAX_BODY_BYTES = 30 * 1024 * 1024
const URL_RE = /https?:\/\/[^\s<>"')\]，。；！？、]+/

/** Monotonic-ish short id, sortable by prefix time. */
function newId () {
  return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

function normTags (tags) {
  const out = []
  const seen = new Set()
  for (const raw of Array.isArray(tags) ? tags : typeof tags === 'string' ? tags.split(/[,，\s]+/) : []) {
    const tag = String(raw || '').trim().replace(/^#/, '').slice(0, 24)
    if (!tag) continue
    const key = tag.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(tag)
    if (out.length >= 10) break
  }
  return out
}

function oneLine (text, max) {
  const flat = String(text || '').replace(/\s+/g, ' ').trim()
  return flat.length > max ? flat.slice(0, max) + '…' : flat
}

/* ---------------------------------------------------------------- inline tags */
/** A `#tag` counts only at the start or after whitespace/CJK punctuation (or
 *  another tag), so `C#`, a URL `#fragment`, and `foo#bar` are never mistaken
 *  for one. One trailing space is eaten with it, which keeps the body from
 *  growing double spaces. */
const TAG_INLINE_RE = /(?<=^|[\s，。；、！？(（#])#[^\s#，。；、！？)）]{1,24}[ \t]?/g
const URL_RE_G = new RegExp(URL_RE.source, 'g')

/** Split a note into body text (inline tags stripped) + the tags it carried. */
function extractInlineTags (text) {
  const urls = []
  const shielded = String(text || '').replace(URL_RE_G, m => { urls.push(m); return '\u0000' + (urls.length - 1) + '\u0000' })
  const tags = []
  let bare = shielded
  // a few passes, so adjacent tags (`#a#b`) all resolve: one pass leaves the
  // second without a boundary character to look behind at
  for (let pass = 0; pass < 4; pass++) {
    let hits = 0
    bare = bare.replace(TAG_INLINE_RE, (m) => {
      hits++
      const t = m.trim().replace(/^#/, '').trim()
      if (t) tags.push(t)
      return ''
    })
    if (!hits) break
  }
  const body = bare.replace(/\u0000(\d+)\u0000/g, (m, i) => urls[Number(i)] || '').trim()
  return { text: body, tags }
}

/* ------------------------------------------------------------------ tag colors */
/* Dopamine by construction: the whole hue wheel, saturation 0.66-0.86 and
 * lightness 0.56-0.66, so no tag is ever dark or muddy. The hue is random but
 * picked to sit away from hues already in use, and it is then PERSISTED per tag
 * (meta.json tagPrefs.colors), so one tag, one colour, forever. */
function hslToHex (h, s, l) {
  const chan = n => {
    const k = (n + h / 30) % 12
    const a = s * Math.min(l, 1 - l)
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
      .toString(16).padStart(2, '0')
  }
  return '#' + chan(0) + chan(8) + chan(4)
}
function hexToHue (hex) {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(String(hex || ''))
  if (!m) return null
  const [r, g, b] = [1, 2, 3].map(i => parseInt(m[i], 16) / 255)
  const max = Math.max(r, g, b); const min = Math.min(r, g, b); const d = max - min
  if (!d) return null
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return ((h * 60) + 360) % 360
}
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d }
function pickTagColor (taken) {
  const hues = (taken || []).map(hexToHue).filter(h => h !== null)
  let best = Math.floor(Math.random() * 360)
  let bestGap = -1
  for (let i = 0; i < 32 && hues.length; i++) {
    const h = Math.floor(Math.random() * 360)
    const gap = Math.min(...hues.map(x => hueGap(h, x)))
    if (gap > bestGap) { bestGap = gap; best = h }
    if (gap >= 30) break
  }
  return hslToHex(best, 0.66 + Math.random() * 0.2, 0.56 + Math.random() * 0.1)
}

/** JSON-file-backed entry store with atomic saves. */
class Store {
  constructor (dir) {
    this.dir = dir
    this.indexPath = path.join(dir, 'notes.json')
    /** @type {any[] | null} */
    this.entries = null
    this.broken = null
    this.saving = Promise.resolve()
  }

  async load () {
    if (this.entries) return
    try {
      const raw = JSON.parse(await fsp.readFile(this.indexPath, 'utf8'))
      this.entries = Array.isArray(raw.entries) ? raw.entries : []
    } catch (err) {
      if (err && err.code === 'ENOENT') { this.entries = []; return }
      // A corrupt index must not hide the whole feature: move it aside and
      // start empty; the UI surfaces `broken` so the user can recover data.
      this.broken = 'notes.json.broken-' + Date.now().toString(36)
      await fsp.rename(this.indexPath, path.join(this.dir, this.broken)).catch(() => { this.broken = null })
      this.entries = []
    }
    for (const e of this.entries) {
      if (!Array.isArray(e.attachments)) e.attachments = []
      if (!Array.isArray(e.annotations)) e.annotations = []
      if (!Array.isArray(e.tags)) e.tags = []
    }
  }

  async save () {
    const payload = JSON.stringify({ version: 1, entries: this.entries })
    this.saving = this.saving.then(async () => {
      await fsp.mkdir(this.dir, { recursive: true })
      const tmp = this.indexPath + '.tmp'
      await fsp.writeFile(tmp, payload, 'utf8')
      await fsp.rename(tmp, this.indexPath)
    })
    return this.saving
  }

  /** Newest first. */
  sorted () {
    return this.entries.slice().reverse()
  }

  find (id) {
    return this.entries.find(e => e.id === id)
  }
}

/**
 * @param ctx Host Cordis context.
 * @param {{ dataDir?: string }} [config] Row config.
 */
export async function apply (ctx, config = {}) {
  const dataDir = path.resolve(String(config && config.dataDir
    || (process.env.DSH_HOME ? path.join(process.env.DSH_HOME, 'notes') : path.join(os.homedir(), '.dsh', 'notes'))))
  // Row config `fence: false` lifts the path guard (debugging the store by hand).
  const fenceEnabled = !(config && config.fence === false)
  const store = new Store(dataDir)
  await store.load()

  // Sidecar settings: analysis session reuse, user prefs. Separate from notes.json.
  const metaPath = path.join(store.dir, 'meta.json')
  let metaCache = null
  async function getMeta () {
    if (metaCache) return metaCache
    try { metaCache = JSON.parse(await fsp.readFile(metaPath, 'utf8')) } catch { metaCache = {} }
    return metaCache
  }
  async function setMeta (patch) {
    const m = await getMeta()
    Object.assign(m, patch || {})
    await fsp.mkdir(store.dir, { recursive: true })
    const tmp = metaPath + '.tmp'
    await fsp.writeFile(tmp, JSON.stringify(m), 'utf8')
    await fsp.rename(tmp, metaPath)
    return m
  }

  /* ------------------------------------------------------------- tag registry */
  // tagPrefs lives in meta.json: { colors: {tag:'#rrggbb'}, aliases:{碎片:规范}, pinned:[] }.
  // The Host owns it, so every channel — UI, agent tool, /note — agrees on the same
  // canonical name and the same colour for a tag.
  async function tagPrefs () {
    const m = await getMeta()
    const p = m.tagPrefs || (m.tagPrefs = {})
    if (!p.colors || typeof p.colors !== 'object') p.colors = {}
    if (!p.aliases || typeof p.aliases !== 'object') p.aliases = {}
    if (!Array.isArray(p.pinned)) p.pinned = []
    return p
  }
  /** Alias map + normTags rules: a stray spelling collapses onto the canonical
   *  tag instead of starting a rival one. */
  async function normalizeTags (raw) {
    const p = await tagPrefs()
    const alias = (t) => {
      const a = p.aliases[t] || p.aliases[String(t).toLowerCase()]
      return String(a || t).trim().replace(/^#/, '').slice(0, 24)
    }
    return normTags(normTags(raw).map(alias))
  }
  /** Give every tag that lacks one a persisted dopamine colour. */
  async function ensureTagColors (tags) {
    const p = await tagPrefs()
    let dirty = false
    for (const t of tags || []) {
      if (p.colors[t]) continue
      p.colors[t] = pickTagColor(Object.keys(p.colors).map(k => p.colors[k]))
      dirty = true
    }
    if (dirty) await setMeta({ tagPrefs: p })
    return p.colors
  }

  let attachSeq = 0
  const attachName = (hint) => `${Date.now().toString(36)}-${(attachSeq++).toString(36)}${hint}`

  /** Persist raw bytes under images/ or files/, return entry attachment meta. */
  async function saveAttachment (entry, { kind, bytes, name: origName, mediaType }) {
    const sub = kind === 'image' ? 'images' : 'files'
    const orig = String(origName || (kind === 'image' ? 'image' : 'file')).replace(/[\\/:*?"<>|]+/g, '_').slice(0, 80)
    let ext = path.extname(orig).toLowerCase()
    if (!EXT_MIME[ext]) ext = (IMAGE_MIME_EXT[mediaType] || (kind === 'image' ? '.png' : '.bin'))
    const rel = `${sub}/${entry.id}-${attachName(ext)}`
    const abs = path.join(store.dir, rel)
    await fsp.mkdir(path.dirname(abs), { recursive: true })
    await fsp.writeFile(abs, Buffer.from(bytes))
    const meta = { kind, rel, name: orig, sizeBytes: bytes.length }
    if (kind === 'image') meta.mediaType = EXT_MIME[ext] || mediaType || 'image/png'
    entry.attachments.push(meta)
    return meta
  }

  async function toBuffer (item) {
    if (typeof item === 'string') return Buffer.from(item.replace(/^data:[^,]+,/, ''), 'base64')
    if (item && typeof item.data === 'string') return Buffer.from(item.data.replace(/^data:[^,]+,/, ''), 'base64')
    if (item && (item.data || item.bytes)) return Buffer.from(item.data || item.bytes)
    return Buffer.alloc(0)
  }

  async function add (input = {}) {
    // `#tag` in the body is a tag, not prose — except on the agent tool channel,
    // where the model must pass `tags` explicitly (see the tool description).
    const inline = input.inlineTags === false
      ? { text: String(input.text || '').trim(), tags: [] }
      : extractInlineTags(input.text)
    const text = inline.text.slice(0, 200000)
    const tags = await normalizeTags([...normTags(input.tags), ...inline.tags])
    const entry = {
      id: newId(),
      createdAt: new Date().toISOString(),
      text,
      url: String(input.url || '').trim() || (text.match(URL_RE) || [''])[0],
      tags,
      attachments: [],
      annotations: [],
      source: String(input.source || 'ui').slice(0, 20),
    }
    if (input.private) entry.private = true
    const skipped = []
    const plain = Array.isArray(input.images) ? input.images : []
    const other = Array.isArray(input.files) ? input.files : []
    for (const item of [...plain.map(i => ({ ...i, _kind: 'image' })), ...other.map(i => ({ ...i, _kind: 'file' }))]) {
      const bytes = await toBuffer(item)
      if (!bytes.length) { skipped.push({ name: item.name || 'attachment', reason: 'empty' }); continue }
      if (bytes.length > MAX_ATTACHMENT_BYTES) { skipped.push({ name: item.name || 'attachment', reason: 'too large (max 20MB)' }); continue }
      await saveAttachment(entry, { kind: item._kind, bytes, name: item.name, mediaType: item.mediaType })
    }
    for (const p of Array.isArray(input.paths) ? input.paths : []) {
      const abs = path.resolve(String(p))
      let stat
      try { stat = await fsp.stat(abs) } catch { skipped.push({ name: String(p), reason: 'unreadable path' }); continue }
      if (!stat.isFile()) { skipped.push({ name: String(p), reason: 'not a file' }); continue }
      if (stat.size > MAX_ATTACHMENT_BYTES) { skipped.push({ name: path.basename(abs), reason: 'too large (max 20MB)' }); continue }
      const bytes = await fsp.readFile(abs)
      const ext = path.extname(abs).toLowerCase()
      await saveAttachment(entry, { kind: IMAGE_EXT_MIME[ext] ? 'image' : 'file', bytes, name: path.basename(abs), mediaType: EXT_MIME[ext] })
    }
    if (!entry.text && !entry.url && !entry.attachments.length) {
      throw new Error('nothing to save: pass text, url or attachments')
    }
    await ensureTagColors(entry.tags)
    store.entries.push(entry)
    await store.save()
    return { ...entry, skipped: skipped.length ? skipped : undefined }
  }

  function match (entry, query) {
    if (!query) return true
    const q = String(query).trim().toLowerCase()
    if (!q) return true
    return entry.text.toLowerCase().includes(q)
      || (entry.url || '').toLowerCase().includes(q)
      || entry.tags.some(t => t.toLowerCase().includes(q))
      || entry.annotations.some(a => String(a.note || '').toLowerCase().includes(q))
  }

  const MASKED = { text: '🔒 私密条目（内容已隐藏）', private: true }

  /** compact row; private content is masked unless includePrivate (UI channel). */
  function compact (e, includePrivate) {
    if (e.private && !includePrivate) {
      return { id: e.id, at: e.createdAt, text: MASKED.text, private: true, tags: [], attachments: [], annotationCount: 0 }
    }
    const row = {
      id: e.id,
      at: e.createdAt,
      text: oneLine(e.text, 160),
      url: e.url || undefined,
      tags: e.tags,
      source: e.source,
      attachments: e.attachments.map(a => ({ kind: a.kind, rel: a.rel, name: a.name, mediaType: a.mediaType })),
      annotationCount: e.annotations.length,
    }
    if (e.private) row.private = true
    if (e.updatedAt) row.updatedAt = e.updatedAt
    return row
  }

  async function list ({ query, limit = 50, offset = 0, since, kind, includePrivate, tags, tagOp, excludeTags, noTags } = {}) {
    const want = await normalizeTags(tags || [])
    const not = await normalizeTags(excludeTags || [])
    const allOf = String(tagOp || 'any') === 'all'
    const tagged = (e) => (!noTags || !e.tags.length) && (!want.length || (allOf
      ? want.every(t => e.tags.includes(t))
      : e.tags.some(t => want.includes(t)))) && !not.some(t => e.tags.includes(t))
    const q = String(query || '').trim()
    // A masked private row is only meaningful in the UNFILTERED view: we cannot
    // evaluate query, tag, kind or date conditions against content we refuse to
    // read, so any active filter hides those rows entirely (D-22).
    const filtering = !!(q || want.length || not.length || noTags || since || (kind && kind !== 'all'))
    const rows = store.sorted()
      .filter(e => (e.private && !includePrivate)
        ? !filtering
        : match(e, q) && tagged(e)
          && (!since || e.createdAt >= String(since))
          && (kind === 'link' ? !!e.url
            : kind === 'image' ? e.attachments.some(a => a.kind === 'image')
              : kind === 'text' ? !e.url && !e.attachments.length : true))
      .map(e => compact(e, includePrivate))
    const shown = rows.slice(Math.max(offset, 0), Math.max(offset, 0) + Math.min(Math.max(limit, 1), 200))
    return { total: store.entries.length, matched: rows.length, offset: Math.max(offset, 0), entries: shown }
  }

  function get (id, includePrivate) {
    const e = store.find(id)
    if (!e) throw new Error('no entry with id ' + id)
    if (e.private && !includePrivate) {
      return { id: e.id, createdAt: e.createdAt, private: true, note: '私密条目：正文仅在本机 UI 可见，agent 通道不读取其内容' }
    }
    return { ...e, attachments: e.attachments.map(a => ({ ...a, hostPath: path.join(store.dir, a.rel) })) }
  }

  /** Merge-edit one entry. `private` may only be set through the UI channel (RPC). */
  async function update (id, patch = {}, { allowPrivate } = {}) {
    const e = store.find(id)
    if (!e) throw new Error('no entry with id ' + id)
    let inlineTags = []
    if (patch.text !== undefined) {
      const inline = patch.inlineTags === false
        ? { text: String(patch.text).trim(), tags: [] }
        : extractInlineTags(patch.text)
      e.text = inline.text.slice(0, 200000)
      inlineTags = inline.tags
    }
    if (patch.url !== undefined) e.url = String(patch.url).trim() || (e.text.match(URL_RE) || [''])[0]
    if (patch.tags !== undefined || inlineTags.length) {
      const keep = patch.tags !== undefined ? normTags(patch.tags) : e.tags
      e.tags = await normalizeTags([...keep, ...inlineTags])
    }
    if (allowPrivate && patch.private !== undefined) {
      if (patch.private) e.private = true
      else delete e.private
    }
    const skipped = []
    if (Array.isArray(patch.removeAttachments)) {
      for (const rel of patch.removeAttachments) {
        const i = e.attachments.findIndex(a => a.rel === rel)
        if (i < 0) continue
        const [a] = e.attachments.splice(i, 1)
        fsp.rm(path.join(store.dir, a.rel), { force: true }).catch(() => {})
      }
    }
    const upImgs = Array.isArray(patch.images) ? patch.images : []
    const upFiles = Array.isArray(patch.files) ? patch.files : []
    for (const item of [...upImgs.map(i => ({ ...i, _kind: 'image' })), ...upFiles.map(i => ({ ...i, _kind: 'file' }))]) {
      const bytes = await toBuffer(item)
      if (!bytes.length) { skipped.push({ name: item.name || 'attachment', reason: 'empty' }); continue }
      if (bytes.length > MAX_ATTACHMENT_BYTES) { skipped.push({ name: item.name || 'attachment', reason: 'too large (max 20MB)' }); continue }
      await saveAttachment(e, { kind: item._kind, bytes, name: item.name, mediaType: item.mediaType })
    }
    for (const p of Array.isArray(patch.paths) ? patch.paths : []) {
      const abs = path.resolve(String(p))
      let stat
      try { stat = await fsp.stat(abs) } catch { skipped.push({ name: String(p), reason: 'unreadable path' }); continue }
      if (!stat.isFile()) { skipped.push({ name: String(p), reason: 'not a file' }); continue }
      if (stat.size > MAX_ATTACHMENT_BYTES) { skipped.push({ name: path.basename(abs), reason: 'too large (max 20MB)' }); continue }
      const bytes = await fsp.readFile(abs)
      const ext = path.extname(abs).toLowerCase()
      await saveAttachment(e, { kind: IMAGE_EXT_MIME[ext] ? 'image' : 'file', bytes, name: path.basename(abs), mediaType: EXT_MIME[ext] })
    }
    if (!e.text && !e.url && !e.attachments.length) throw new Error('entry would be empty: keep text, url or an attachment')
    e.updatedAt = new Date().toISOString()
    await ensureTagColors(e.tags)
    await store.save()
    // Private content never echoes back on the agent channel: the raw entry
    // would leak the body this function exists to protect (v4.1).
    if (e.private && !allowPrivate) {
      return { id: e.id, private: true, updated: true, updatedAt: e.updatedAt,
        note: '已更新；该条目为私密，正文与标签不在工具通道回显' }
    }
    return { ...e, skipped: skipped.length ? skipped : undefined }
  }

  async function annotate (id, note, tags, includePrivate) {
    const e = store.find(id)
    if (!e) throw new Error('no entry with id ' + id)
    if (note) e.annotations.push({ at: new Date().toISOString(), note: String(note).slice(0, 20000) })
    if (tags) { e.tags = await normalizeTags([...e.tags, ...normTags(tags)]); await ensureTagColors(e.tags) }
    await store.save()
    return compact(e, includePrivate)
  }

  async function remove (id) {
    const i = store.entries.findIndex(e => e.id === id)
    if (i < 0) throw new Error('no entry with id ' + id)
    const [e] = store.entries.splice(i, 1)
    for (const a of e.attachments) fsp.rm(path.join(store.dir, a.rel), { force: true }).catch(() => {})
    await store.save()
    return { deleted: id, remaining: store.entries.length }
  }

  async function stats (includePrivate) {
    const agg = new Map()
    let withUrl = 0, withImages = 0, privateCount = 0, untagged = 0
    const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString()
    let weekAdded = 0
    const bump = (e) => {
      if (e.url) withUrl++
      if (e.attachments.some(a => a.kind === 'image')) withImages++
      if (!e.tags.length) untagged++
      for (const t of e.tags) {
        const cur = agg.get(t) || { tag: t, count: 0, firstAt: '', lastAt: '' }
        cur.count++
        const cAt = e.createdAt || ''
        if (cAt && (!cur.firstAt || cAt < cur.firstAt)) cur.firstAt = cAt
        const at = e.updatedAt || e.createdAt
        if (at > cur.lastAt) cur.lastAt = at
        agg.set(t, cur)
      }
    }
    for (const e of store.entries) {
      if (e.createdAt >= weekAgo) weekAdded++
      // D-22: a private entry's LABELS stay private too — `#合同` repeated across
      // entries is a life pattern, not metadata. Only the owner's UI counts them.
      if (e.private) { privateCount++; if (includePrivate) bump(e); continue }
      bump(e)
    }
    const colors = await ensureTagColors([...agg.keys()])
    const tagCloud = [...agg.values()]
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh'))
      .slice(0, 200)
      .map(t => ({ tag: t.tag, count: t.count, firstAt: t.firstAt, lastAt: t.lastAt, color: colors[t.tag] || null }))
    const sorted = store.sorted()
    return {
      dir: store.dir,
      broken: store.broken,
      total: store.entries.length,
      privateCount,
      weekAdded,
      withUrl,
      withImages,
      untagged,
      firstAt: sorted.length ? sorted[sorted.length - 1].createdAt : null,
      lastAt: sorted.length ? sorted[0].createdAt : null,
      topTags: tagCloud.slice(0, 12).map(({ tag, count }) => ({ tag, count })),
      tagCloud,
    }
  }

  // ---------------------------------------------------------------- commands
  ctx.effect(() => ctx.commands.register({
    name: 'note',
    description: 'Save a note, link or attachment into the memobox collection',
    input: { hint: '<text or link> | ? <private text> | 正文里写 #标签', attachments: true },
    handler: async ({ rawInput, attachments }) => {
      try {
        let text = String(rawInput || '').trim()
        // own micro-syntax: a leading "? " marks the entry private (like md fences)
        let priv = false
        if (/^\?\s/.test(text)) { priv = true; text = text.replace(/^\?\s+/, '').trim() }
        const images = [], files = []
        for (const a of attachments || []) {
          const bytes = a.attachment && a.attachment.bytes
          if (!bytes) continue
          const item = { data: Buffer.from(bytes), name: a.attachment.name, mediaType: a.attachment.mediaType }
          if (a.type === 'image') images.push(item)
          else files.push(item)
        }
        if (!text && !images.length && !files.length) {
          return { kind: 'success', text: `Usage: /note <a thought or a link> — or /note ? <private text>. Write #标签 anywhere in the text to tag it. Paste/attach images with it. memobox holds ${store.entries.length} entries.` }
        }
        const entry = await add({ text, images, files, source: 'command', private: priv })
        const skipped = entry.skipped ? ` · skipped ${entry.skipped.map(s => `${s.name} (${s.reason})`).join(', ')}` : ''
        const tagged = (entry.tags || []).length ? ' · ' + entry.tags.map(t => '#' + t).join(' ') : ''
        return { kind: 'success', text: `Saved ${entry.id}${priv ? ' 🔒 private' : ''} · ${store.entries.length} in memobox${entry.url ? ' · link captured' : ''}${tagged}${skipped}` }
      } catch (err) {
        return { kind: 'error', text: 'memobox: ' + (err && err.message || String(err)) }
      }
    },
  }), 'memobox: /note')

  ctx.effect(() => ctx.commands.register({
    name: 'notes',
    description: 'List the newest memobox entries',
    handler: async () => {
      const rows = await list({ limit: 15 })
      if (!rows.entries.length) return { kind: 'success', text: 'memobox is empty — use /note <text> to capture something' }
      const lines = rows.entries.map(e => {
        const d = e.at.slice(5, 10) + ' ' + e.at.slice(11, 16)
        const flags = [e.url ? 'link' : '', e.attachments.length ? e.attachments.length + ' att' : '', e.annotationCount ? '✎' + e.annotationCount : ''].filter(Boolean).join(', ')
        return `${e.id}  ${d}  ${e.text || '(attachment)'}${flags ? '  [' + flags + ']' : ''}`
      })
      return { kind: 'success', text: `memobox: ${rows.total} entries\n` + lines.join('\n') }
    },
  }), 'memobox: /notes')

  // -------------------------------------------------------------------- tool
  let defineTool = null
  try { ({ defineTool } = await import('@deepseek-ai/dsh-tools')) } catch { /* fall back to raw registration below */ }
  const spec = {
    name: 'memobox',
    description:
      'Read and maintain the user\'s personal memobox (bookmarks/notes). '
      + 'Actions: add {text?,url?,tags?,paths?,private?} — paths copies local image/file paths into the store; '
      + 'update {id,text?,url?,tags?,paths?,removeAttachments?} — edit an existing entry (merge semantics); '
      + 'list {query?,tags?,tagOp?,excludeTags?,limit?,offset?} — newest first, preview rows; `tags` filters by '
      + 'label (tagOp "all" = every one required, default "any"), `excludeTags` drops entries carrying them; '
      + 'get {id} — full entry with host attachment paths; '
      + 'search {query,limit?} — substring match on text/url/tags/annotations; '
      + 'annotate {id,note?,tags?} — record an AI observation or tag on an entry; '
      + 'delete {id}; stats {} — totals, `untagged` count, `tagCloud` [{tag,count,lastAt,color}] and the data directory. '
      + 'TAGS: pass `tags` explicitly — a `#` inside text is NOT parsed on this channel (only the view and /note parse it). '
      + 'Names are canonicalised through meta tagPrefs.aliases, and each tag keeps one colour forever. Read tagCloud first and REUSE an existing tag instead of inventing a near-duplicate spelling. '
      + 'PRIVACY: once an entry is stored as private its content is never handed to you — list/search return a masked row, '
      + 'get refuses, and update answers with an ack instead of the body (add echoes back only what you passed). '
      + 'Private entries also never contribute tags or counts to tagCloud. '
      + 'Setting `private` on add fences FUTURE reads, not the text you just wrote. Unsetting private is UI-only. '
      + 'The store directory itself is fenced' + (fenceEnabled ? '' : ' (currently off for this install)')
      + ': tool calls naming it are denied, so never read or grep those files for bulk analysis — '
      + 'page through list/get instead, and only analyze entries the owner explicitly scoped.',
    parameters: {
      action: { type: 'string', required: true, enum: ['add', 'update', 'list', 'get', 'search', 'annotate', 'delete', 'stats'], description: 'Operation to perform.' },
      text: { type: 'string', description: 'add: the note body (a musing, a quote, a description). update: replacement body.' },
      url: { type: 'string', description: 'add/update: bookmark URL; auto-detected from text when omitted.' },
      tags: { type: 'array', items: { type: 'string' }, description: 'add/annotate: topic tags (max 10, ≤24 chars each). update: replacement tag list. list/search: filter to entries carrying these tags.' },
      tagOp: { type: 'string', enum: ['any', 'all'], description: 'list/search: "all" requires every listed tag; default "any".' },
      excludeTags: { type: 'array', items: { type: 'string' }, description: 'list/search: skip entries carrying any of these tags (e.g. exclude 去过 to get a to-visit list).' },
      noTags: { type: 'boolean', description: 'list: only entries with no tags yet — use it to finish tagging what stats reports as `untagged`.' },
      paths: { type: 'array', items: { type: 'string' }, description: 'add/update: absolute host paths of images/files to attach and copy into the store.' },
      removeAttachments: { type: 'array', items: { type: 'string' }, description: 'update: attachment rel paths to delete from the entry.' },
      private: { type: 'boolean', description: 'add: mark the entry private (excluded from AI reads). update cannot unset it.' },
      id: { type: 'string', description: 'get/annotate/delete/update: entry id (m... form).' },
      note: { type: 'string', description: 'annotate: AI observation to append to the entry.' },
      query: { type: 'string', description: 'list/search: case-insensitive substring filter.' },
      limit: { type: 'integer', description: 'list/search: max rows, default 50, cap 200.' },
      offset: { type: 'integer', description: 'list/search: paging offset.' },
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    execute: async (args) => {
      const run = async () => {
        switch (args.action) {
          // The tool channel never parses `#` out of prose — the model must pass
          // `tags` explicitly, so a note about C# or a "#1" stays intact.
          case 'add': return await add({ ...args, source: 'tool', inlineTags: false })
          case 'update': return await update(args.id, { ...args, inlineTags: false }, { allowPrivate: false })
          case 'list': return await list(args)
          case 'search': return await list({ ...args, limit: args.limit || 30 })
          case 'get': return get(args.id, false)
          case 'annotate': return await annotate(args.id, args.note, args.tags, false)
          case 'delete': return await remove(args.id)
          case 'stats': return await stats(false)
          default: throw new Error('unknown action: ' + args.action)
        }
      }
      return JSON.stringify(await run(), null, 1)
    },
    presentCall: (args) => ({ card: 'generic', title: `Memobox: ${args.action}`, kind: 'other' }),
  }
  ctx.effect(() => ctx.tools.register(defineTool ? defineTool(spec) : spec), 'memobox: tool')

  // ------------------------------------------------------- agent file fence
  // DSH's sandbox modes govern writes, not reads, so this data directory stays
  // reachable by any agent's fs/shell tools unless something denies it. This
  // monotonic tool guard rejects any tool call that NAMES the store: the model
  // cannot argue past a guard, and ordering cannot turn the denial back into
  // permission. Honest scope: it stops an agent from reading the store the
  // obvious way (an obfuscated path in a shell command is still possible); the
  // hard boundary for private entries remains the server-side filtering above,
  // and at-rest encryption is the v5 option.
  const norm = (s) => s.toLowerCase().replace(/\\/g, '/')
  const dirNeedle = norm(dataDir)
  const homeNeedle = norm(path.join(os.homedir(), '.dsh', 'notes'))
  // URLs are not paths; `https://x/.dsh/notes` must not trip the fence.
  const SCHEME_RE = /[a-z][a-z0-9+.-]*:\/\/[^\s'",;]*/gi
  // Arguments under these keys are read as paths/commands. Anywhere else, only
  // the store's own absolute path matches — so a chat message merely mentioning
  // “.dsh/notes” is not denied.
  const PATH_KEY = /^(?:[\w-]*paths?[\w-]*|[\w-]*dirs?[\w-]*|directory|directories|file|files|filepath|file_path|filename|src|dst|dest|destination|source|target|cwd|workdir|working_directory|command|commands|cmd|script|code|pattern|patterns|include|includes|glob|globs|abs|abspath|fullpath)$/i
  const looksLikeStore = (raw, pathish) => {
    const flat = norm(String(raw).replace(SCHEME_RE, ' '))
    if (dirNeedle && flat.includes(dirNeedle)) return true
    if (homeNeedle && flat.includes(homeNeedle)) return true
    if (!pathish) return false
    return flat.includes('.dsh/notes') || flat.includes('/notes/notes.json') || /(?:^|[\s"'`(=])~\/\.dsh\/notes/.test(flat)
  }
  const mentionsStore = (value, key, depth = 0) => {
    if (value == null || depth > 5) return false
    const pathish = !key || PATH_KEY.test(key)
    if (typeof value === 'string') return looksLikeStore(value, pathish)
    if (typeof value !== 'object') return false
    if (Array.isArray(value)) return value.some(v => mentionsStore(v, key, depth + 1))
    return Object.entries(value).some(([k, v]) => mentionsStore(v, k, depth + 1))
  }
  ctx.effect(() => {
    if (!fenceEnabled || typeof ctx.tools.guard !== 'function') return undefined // off, or older host: filtering still holds
    const dispose = ctx.tools.guard((execution) => {
      const name = execution && execution.name
      if (name === 'memobox') return undefined
      if (!mentionsStore(execution && execution.arguments)) return undefined
      return {
        reason: 'memobox 的数据目录是你的私人收藏库，agent 通道不开放直接读取。'
          + '需要内容请让用户在 MemoBox 视图里用「确认分析范围」发送，或用 memobox 工具读取（私密条目会自动掩码）。'
          + ' This path is the private Memobox store; ask the owner to scope-share it instead of reading the files.',
      }
    })
    return typeof dispose === 'function' ? dispose : undefined
  }, 'memobox: store fence')

  // ------------------------------------------------------------ web RPC route
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: '/memobox',
    handler: async (req, res) => {
      const url = new URL(req.url || '/memobox', 'http://memobox.invalid')
      const origin = req.headers.origin
      if (origin) {
        // The page fetches same-origin with an Origin header; browsers send it
        // even for GET/POST from their own origin, so compare hosts verbatim.
        let originHost
        try { originHost = new URL(origin).host } catch { originHost = '' }
        if (originHost !== (req.headers.host || url.host)) {
          res.writeHead(403, { 'content-type': 'application/json' })
          res.end(JSON.stringify({ error: 'forbidden origin' }))
          return
        }
      }
      if (req.method === 'GET' && url.pathname === '/memobox/asset') {
        const rel = url.searchParams.get('path') || ''
        const abs = path.resolve(store.dir, rel)
        const inside = path.relative(store.dir, abs)
        if (!inside || inside.startsWith('..') || path.isAbsolute(inside)) {
          res.writeHead(400, { 'content-type': 'application/json' })
          res.end(JSON.stringify({ error: 'bad path' }))
          return
        }
        let buf
        try { buf = await fsp.readFile(abs) } catch {
          res.writeHead(404, { 'content-type': 'application/json' })
          res.end(JSON.stringify({ error: 'not found' }))
          return
        }
        const ext = path.extname(abs).toLowerCase()
        res.writeHead(200, {
          'content-type': EXT_MIME[ext] || 'application/octet-stream',
          'content-length': buf.length,
          'cache-control': 'private, max-age=31536000, immutable',
          'x-content-type-options': 'nosniff',
        })
        res.end(buf)
        return
      }
      if (req.method === 'POST' && url.pathname === '/memobox/rpc') {
        const chunks = []
        let size = 0
        for await (const c of req) {
          size += c.length
          if (size > MAX_BODY_BYTES) {
            res.writeHead(413, { 'content-type': 'application/json' })
            res.end(JSON.stringify({ error: 'request too large (max 30MB)' }))
            return
          }
          chunks.push(c)
        }
        let body, value
        try {
          body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
          const args = body.args || {}
          switch (body.method) {
            // UI channel: the owner may see and edit private content
            case 'stats': value = await stats(true); break
            case 'list': value = await list({ ...args, includePrivate: true }); break
            case 'meta.get': value = await getMeta(); break
            case 'meta.set': value = await setMeta(args); break
            case 'get': value = get(args.id, true); break
            case 'add': value = await add({ ...args, source: 'ui' }); break
            case 'update': value = await update(args.id, args, { allowPrivate: true }); break
            case 'annotate': value = await annotate(args.id, args.note, args.tags, true); break
            case 'delete': value = await remove(args.id); break
            default: throw new Error('unknown method')
          }
        } catch (err) {
          res.writeHead(200, { 'content-type': 'application/json' })
          res.end(JSON.stringify({ error: (err && err.message) || String(err) }))
          return
        }
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ value }))
        return
      }
      res.writeHead(404, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ error: 'not found' }))
    },
  }), 'memobox: route')
}
