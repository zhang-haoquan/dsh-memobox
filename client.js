/* Memobox client half (v4.2.3):
 * - first-class MemoBox view: sidebar.panellist entry + main panel; the view
 *   lives there only — the old Settings section fallback was removed (D-19),
 *   so these two registrations are the single point of failure for the UI;
 * - one action card, two tabs (D-24): capture and AI analysis share a single
 *   body. Both panes stay MOUNTED and the inactive one is only `hidden`, so a
 *   switch never loses the draft, the pending images or the latched seal;
 * - native embedded Conversation for the analysis session as a right-sidebar
 *   tab (dsh-resource://memobox/session/<id>), per the shipped sidebar-chat
 *   precedent (dsh-client-ui-subagent);
 * - agent services are resolved through ctx.inject so a cold boot cannot
 *   freeze them as missing (v2.1 defect);
 * - styling mirrors the host reference page (PluginManagerPage.module.css):
 *   960px centered page, clamp insets, 0.5px hairlines, --dsw-radius-*
 *   tokens, 13/12/11.5 type scale, --dsw-font-mono ids. */
window.__ModuleLoader__.load({
  id: 'dsh-memobox',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const zh = (navigator.language || '').toLowerCase().startsWith('zh')
    const T = zh
      ? {
          section: 'MemoBox',
          eyebrow: '随身手记 · COMMONPLACE BOOK',
          caret: '写下此刻…',
          orHint: '或在任意聊天框发',
          annHead: '边注 MARGINALIA',
          add: '收藏', adding: '保存中…',
          placeholder: '一句话、一个链接、一张截图…',
          attach: '图片', search: '搜索收藏', refresh: '刷新', retry: '重试',
          loading: '加载中…', more: '加载更多', noDetail: '这条详情没加载上',
          noResult: '没有匹配的收藏',
          emptyHero: '这里会越攒越厚', emptyGo: '第一条：写点什么，或粘贴一张图',
          confirm: '再点一次删除', del: '删除',
          stat: (p) => p,
          withUrl: '链接', withImages: '图片', notes: '条', week: '本周新增', dir: '数据目录',
          broken: s => `索引文件曾损坏，已备份为 ${s}，当前从空库开始。`,
          error: '操作失败', skipped: n => `已跳过 ${n} 个附件（过大或不可读）`,
          attachedOnly: '（仅附件）',
          ann: 'AI 批注', tags: '标签', atts: '附件',
          tagSug: '可用标签', tagInline: '正文里的 #词 会成为标签', tagTab: 'Tab 补全', tagNew: '新标签',
          tagHint: '点标签：筛选 → 排除 → 取消', tagAllBtn: '全部满足', tagAnyBtn: '任一满足',
          tagClear: '清除筛选', tagMatch: n => '命中 ' + n + ' 条', tagUntagged: n => n + ' 条还没标签',
          tagRemove: '从正文里去掉这个标签', tagUse: '用这个标签', tagNewTip: '这是个新标签，确认要新建吗',
          all: '全部', onlyLink: '链接', onlyImage: '图片', onlyText: '文字',
          tabCapture: '写下此刻', tabAi: 'AI 分析', tabList: '记录与 AI 分析', tabPending: '有一条分析范围待确认',
          aiLead: '每次分析都先让你确认范围——不会自己读库。',
          tplWeekly: '周回顾', tplConnect: '找关联', tplGems: '灵感卡', tplTags: '标签整理',
          customPlaceholder: '自定义指令，发送到分析会话…', send: '发送',
          taskSent: '已发送到分析会话 · 右栏可查看进度', taskBusy: '发送中…',
          selectedHint: n => `已选 ${n} 条作为分析焦点`,
          reset: '重置分析会话', resetDone: '已重置，下次分析将新建会话',
          noAgent: '会话服务尚未就绪，稍后重试（记录与浏览不受影响）',
          askPlaceholder: '就这条问 AI…', preview: '图片预览',
          askPrivWarn: '这条是私密条目，正文会随提示词发给 AI',
          priv: '私密', privHint: '私密条目不会进入 AI 分析',
          sealTip: '开启后这条只写本机、不进 AI 分析；解除只能在 MemoBox 视图里做',
          addPriv: '存为私密', privLive: '这条只写本机 · 不进 AI',
          edit: '编辑', save: '保存', cancel: '取消', edited: '已编辑',
          editUrl: '链接', editTags: '标签（逗号分隔）', rmAtt: '移除',
          scopeTitle: '确认分析范围', scopeSel: n => `已选中 ${n} 条`, scopeFilter: n => `当前筛选 ${n} 条`,
          scopeWeek: '最近 7 天',
          includePriv: '包含私密条目', includePrivOff: '该范围内没有私密条目', privWarn: n => `含 ${n} 条私密，将随提示词发送给 AI`,
          willSend: (n, kb, excl) => `将发送 ${n} 条 · 约 ${kb} KB` + (excl ? ` · 已排除 ${excl} 条私密` : ''),
          start: '开始分析', confirmCancel: '取消',
          scopeEmpty: '该范围内没有可分析的条目',
          tabTitle: 'MemoBox 分析', day: n => `${n.getMonth() + 1} 月 ${n.getDate()} 日`,
          today: '今天', yesterday: '昨天',
        }
      : {
          section: 'MemoBox',
          eyebrow: 'PERSONAL · COMMONPLACE BOOK',
          caret: 'capture this moment…',
          orHint: 'or send',
          annHead: 'MARGINALIA',
          add: 'Save', adding: 'Saving…',
          placeholder: 'A thought, a link, a screenshot…',
          attach: 'Image', search: 'Search notes', refresh: 'Refresh', retry: 'Retry',
          loading: 'Loading…', more: 'Load more', noDetail: 'this detail did not load',
          noResult: 'No matching notes',
          emptyHero: 'This is where it accumulates', emptyGo: 'First one: write something, or paste an image',
          confirm: 'Click again to delete', del: 'Delete',
          stat: (p) => p,
          withUrl: 'links', withImages: 'images', notes: 'notes', week: 'this week', dir: 'Data directory',
          broken: s => `Index was corrupt, backed up to ${s}; starting empty.`,
          error: 'Action failed', skipped: n => `${n} attachment(s) skipped (too large or unreadable)`,
          attachedOnly: '(attachment only)',
          ann: 'AI notes', tags: 'Tags', atts: 'Attachments',
          tagSug: 'tags', tagInline: 'a #word in the text becomes a tag', tagTab: 'Tab completes', tagNew: 'new tag',
          tagHint: 'click a tag: filter → exclude → off', tagAllBtn: 'match all', tagAnyBtn: 'match any',
          tagClear: 'clear filter', tagMatch: n => n + ' match', tagUntagged: n => n + ' untagged',
          tagRemove: 'remove this tag from the text', tagUse: 'use this tag', tagNewTip: 'this would create a new tag',
          all: 'All', onlyLink: 'Links', onlyImage: 'Images', onlyText: 'Text',
          tabCapture: 'Capture', tabAi: 'AI analysis', tabList: 'Capture and analysis', tabPending: 'An analysis scope is waiting for confirmation',
          aiLead: 'Every analysis asks you to confirm its scope first — it never reads the store on its own.',
          tplWeekly: 'Weekly digest', tplConnect: 'Connections', tplGems: 'Gem card', tplTags: 'Tag cleanup',
          customPlaceholder: 'Custom instruction for the analysis session…', send: 'Send',
          taskSent: 'Queued to the analysis session · watch the right bar', taskBusy: 'Sending…',
          selectedHint: n => `${n} selected as analysis focus`,
          reset: 'Reset analysis session', resetDone: 'Reset; the next analysis creates a fresh session',
          noAgent: 'Session services are not ready yet — retry shortly (capture and browsing still work)',
          askPlaceholder: 'Ask AI about this note…', preview: 'Image preview',
          askPrivWarn: 'This entry is private — its text will be sent to the AI with the prompt',
          priv: 'Private', privHint: 'Private entries never reach AI analysis',
          sealTip: 'While on, the note stays in your local store and out of AI; unlock only from the MemoBox view',
          addPriv: 'Save private', privLive: 'stored locally · never sent',
          edit: 'Edit', save: 'Save', cancel: 'Cancel', edited: 'edited',
          editUrl: 'URL', editTags: 'Tags (comma separated)', rmAtt: 'remove',
          scopeTitle: 'Confirm analysis scope', scopeSel: n => `selected ${n}`, scopeFilter: n => `filtered ${n}`,
          scopeWeek: 'last 7 days',
          includePriv: 'include private entries', includePrivOff: 'no private entries in this scope', privWarn: n => `${n} private entries will be sent to the AI`,
          willSend: (n, kb, excl) => `sending ${n} · ~${kb} KB` + (excl ? ` · ${excl} private excluded` : ''),
          start: 'Start analysis', confirmCancel: 'Cancel',
          scopeEmpty: 'Nothing to analyze in this scope',
          tabTitle: 'MemoBox analysis', day: n => n.toLocaleDateString(undefined, { month: 'long', day: 'numeric' }),
          today: 'Today', yesterday: 'Yesterday',
        }

    const CHAT_KIND = 'memobox'
    const CHAT_ADDR = sid => 'dsh-resource://memobox/session/' + encodeURIComponent(sid)
    function parseSid (addr) {
      try {
        const u = new URL(addr)
        if (u.protocol !== 'dsh-resource:' || u.hostname !== 'memobox') return undefined
        if (!u.pathname.startsWith('/session/')) return undefined
        return decodeURIComponent(u.pathname.slice('/session/'.length)) || undefined
      } catch { return undefined }
    }

    const CSS = `
.mbx *, .mbx *::before, .mbx *::after { box-sizing: border-box; }
.mbx { --inset: clamp(20px, 4vw, 44px);
  --gutter: 72px;
  --mono: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
  --serif: ui-serif, Georgia, "Times New Roman", "Noto Serif SC", "Songti SC", SimSun, serif;
  width: 100%; height: 100%; max-width: 960px; margin: 0 auto; box-sizing: border-box;
  overflow-y: auto; overscroll-behavior: contain;
  /* hidden scrollbar: scroll by wheel/touch, no explicit bar */
  scrollbar-width: none; -ms-overflow-style: none;
  padding: 30px var(--inset) 64px calc(var(--inset) + var(--gutter)); display: flex; flex-direction: column; gap: 22px;
  color: var(--dsw-alias-label-primary); font-size: 13px; }
.mbx::-webkit-scrollbar { width: 0; height: 0; display: none; }
.mbx-mast { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 16px 24px; }
.mbx-eyebrow { display: flex; align-items: center; gap: 10px; font-family: var(--mono); font-size: 10.5px;
  letter-spacing: .18em; color: var(--dsw-alias-label-tertiary); }
.mbx-eyebrow .ln { flex: 1; min-width: 24px; max-width: 140px; height: 0; border-top: 0.5px solid var(--dsw-alias-border-l2); }
.mbx-title { margin: 6px 0 0; font-size: 26px; font-weight: 600; line-height: 34px; letter-spacing: -0.015em; }
.mbx-tools { display: flex; align-items: center; gap: 8px; flex: 0 1 auto; }
.mbx-search { position: relative; display: inline-flex; align-items: center; }
.mbx-search svg { position: absolute; left: 9px; pointer-events: none; color: var(--dsw-alias-label-tertiary); }
.mbx-search input { width: 220px; height: 30px; box-sizing: border-box; padding: 0 10px 0 30px; font: inherit; font-size: 13px;
  color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md); }
.mbx-search input:focus { outline: none; border-color: var(--dsw-alias-brand-primary); }
.mbx-btn { height: 30px; box-sizing: border-box; padding: 0 12px; display: inline-flex; align-items: center; gap: 6px;
  font: inherit; font-size: 13px; color: var(--dsw-alias-label-primary); background: transparent;
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease; }
.mbx-btn:hover { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l3); }
.mbx-btn:focus-visible { outline: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); outline-offset: 1px; }
.mbx-btn:disabled { opacity: .45; cursor: default; }
/* Primary fill is brand-primary, which INVERTS per theme (near-black in light,
   near-white in dark): the ink must invert with it, so it is bg-base. */
.mbx-btn.primary { background: var(--dsw-alias-brand-primary); border-color: transparent; color: var(--dsw-alias-bg-base); }
.mbx-btn.primary:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 88%, var(--dsw-alias-bg-base)); }
.mbx-btn.mini { height: 26px; padding: 0 10px; font-size: 12.5px; border-radius: var(--dsw-radius-sm); }
.mbx-ledger { margin-top: 10px; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px;
  font-family: var(--mono); font-size: 11.5px; color: var(--dsw-alias-label-tertiary); }
.mbx-ledger b { font-weight: 600; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; }
.mbx-ledger .sep { color: color-mix(in srgb, var(--dsw-alias-border-l2) 70%, transparent); }
.mbx-ledger .mbx-dir { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 300px; }
.mbx-tagrow { display: flex; flex-wrap: wrap; gap: 6px; }
.mbx-card { background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-xl); }
/* One card, two modes (D-24): capture and analysis used to be two stacked
   cards competing with the timeline. They now share one card and one body;
   the tab strip is an index-card tab — the active one fills with the card
   colour and drops its bottom hairline, so it merges into the body and the
   pair reads as ONE object instead of two panels. */
/* min-height alone is NOT enough: .mbx is a scrolling flex column, and a
   numeric min-height replaces a flex item's automatic min-height:auto floor —
   the deck then shrinks back to 172px and its content overflows onto the row
   below (the harness caught the scope bar's 取消 button being covered).
   flex-shrink:0 restores the "never smaller than my content" guarantee. */
.mbx-deck { padding: 0; display: flex; flex-direction: column; min-height: 172px; flex: 0 0 auto; }
.mbx-tabs { display: flex; align-items: flex-end; gap: 2px; padding: 7px 10px 0;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  border-radius: calc(var(--dsw-radius-xl) - 0.5px) calc(var(--dsw-radius-xl) - 0.5px) 0 0; }
.mbx-tab { height: 32px; margin-bottom: -0.5px; padding: 0 13px; display: inline-flex; align-items: center; gap: 7px;
  font: inherit; font-family: var(--mono); font-size: 12px; letter-spacing: .1em;
  color: var(--dsw-alias-label-secondary); background: transparent; cursor: pointer;
  border: 0.5px solid transparent; border-bottom: none;
  border-radius: var(--dsw-radius-lg) var(--dsw-radius-lg) 0 0;
  transition: color 120ms ease, background-color 120ms ease; }
.mbx-tab:hover { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 65%, transparent); }
.mbx-tab.on, .mbx-tab.on:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1);
  border-color: var(--dsw-alias-border-l2); }
.mbx-tab:focus-visible { outline: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); outline-offset: -2px; }
.mbx-tab .n { font-size: 10.5px; color: var(--dsw-alias-brand-primary); font-variant-numeric: tabular-nums; letter-spacing: 0; }
.mbx-tab .tip { width: 5px; height: 5px; border-radius: 50%; background: var(--dsw-alias-brand-primary); }
.mbx-pane { min-width: 0; flex: 1 1 auto; display: flex; flex-direction: column; }
.mbx-pane[hidden] { display: none; }
.mbx-panebody { display: flex; flex-direction: column; gap: 10px; padding: 12px 14px; }
.mbx-compose { padding: 0; position: relative; flex: 1 1 auto; display: flex; flex-direction: column; }
/* the deck has a min-height so switching tabs never jumps the timeline;
   the action row therefore pins to the bottom instead of floating mid-card */
.mbx-compose .mbx-row-end { margin-top: auto; }
.mbx-compose textarea { display: block; width: 100%; box-sizing: border-box; min-height: 64px; max-height: 220px; resize: vertical;
  font-family: var(--serif); font-size: 14.5px; line-height: 22px; color: var(--dsw-alias-label-primary);
  background: transparent; border: none; padding: 14px 15px 6px;
  white-space: pre-wrap; word-break: break-word;
  caret-color: var(--dsw-alias-brand-primary); }
.mbx-compose textarea:focus { outline: none; }
/* placeholder only before focus; the native caret owns the focused state */
.mbx-compose textarea::placeholder { color: var(--dsw-alias-label-tertiary); transition: color 120ms ease; }
.mbx-compose textarea:focus::placeholder { color: transparent; }
.mbx-compose .mbx-chips { padding: 0 12px; }
.mbx-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.mbx-chips img { width: 52px; height: 52px; object-fit: cover; border-radius: var(--dsw-radius-md); border: 0.5px solid var(--dsw-alias-border-l3); }
.mbx-chip-x { position: relative; display: inline-flex; }
.mbx-chip-x button { position: absolute; top: -6px; right: -6px; width: 18px; height: 18px; border-radius: 50%; border: none;
  background: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-bg-base); font-size: 11px; line-height: 18px; cursor: pointer; padding: 0; }
.mbx-row-end { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 10px;
  padding: 10px 12px; border-top: 0.5px solid var(--dsw-alias-border-l2);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 45%, transparent);
  border-radius: 0 0 calc(var(--dsw-radius-xl) - 0.5px) calc(var(--dsw-radius-xl) - 0.5px); }
.mbx-warn { font-size: 12px; color: var(--dsw-alias-state-warn-primary); }
.mbx-hint { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.mbx-hint.live { color: var(--dsw-alias-state-warn-primary); font-family: var(--mono); font-size: 11px; letter-spacing: .04em; }
.mbx-privcount { display: inline-flex; align-items: center; gap: 4px; color: var(--dsw-alias-state-warn-primary); }
.mbx-privcount svg { display: block; }
.mbx-privcount b { color: inherit; font-weight: 600; }
.mbx-hint code, .mbx-row-end code { font-family: var(--mono); font-size: 11px; color: var(--dsw-alias-label-secondary);
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm); padding: 1px 5px; }
.mbx-ai { display: flex; flex-direction: column; gap: 10px; }
.mbx-ai-line { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.mbx-ai-label { font-family: var(--mono); font-size: 10.5px; letter-spacing: .18em; color: var(--dsw-alias-label-tertiary); }
.mbx-ai input { flex: 1; min-width: 180px; height: 30px; box-sizing: border-box; padding: 0 10px; font: inherit; font-size: 13px;
  color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); }
.mbx-ai input:focus { outline: none; border-color: var(--dsw-alias-brand-primary); }
.mbx-note { font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
.mbx-note.ok { color: var(--dsw-alias-state-success-primary); }
.mbx-note.warn { color: var(--dsw-alias-state-warn-primary); }
.mbx-scope { padding: 12px 14px; display: flex; flex-direction: column; gap: 10px;
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 40%, var(--dsw-alias-border-l2)); }
/* One private language everywhere: a pill that LATCHES, whose padlock draws
   open or closed, so state never depends on colour alone. */
.mbx-seal { height: 30px; padding: 0 11px; display: inline-flex; align-items: center; gap: 6px;
  font-family: var(--mono); font-size: 11.5px; letter-spacing: .04em;
  color: var(--dsw-alias-label-secondary); background: transparent;
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 999px; cursor: pointer;
  transition: color 140ms ease, border-color 140ms ease, background-color 140ms ease; }
.mbx-seal:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l3); }
.mbx-seal:focus-visible { outline: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); outline-offset: 1px; }
.mbx-seal:disabled { opacity: .45; cursor: default; }
.mbx-seal.on { color: var(--dsw-alias-state-warn-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 55%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 13%, transparent); }
.mbx-seal.mini { height: 26px; padding: 0 9px; font-size: 11px; gap: 5px; }
.mbx-seal.mini svg { width: 12px; height: 12px; }
.mbx-seal svg { display: block; }
/* while private mode is latched, the capture pane itself reads as sealed: the
   card border now belongs to the shared deck, so the accent moves inside —
   a left colour band plus a warm wash, no border flip. */
.mbx-compose.priv { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 6%, transparent); }
.mbx-compose.priv::before { content: ''; position: absolute; left: 0; top: 14px; bottom: 14px; width: 2px;
  border-radius: 2px; background: var(--dsw-alias-state-warn-primary); }
.mbx-priv { font-family: var(--mono); font-size: 10.5px; gap: 4px; color: var(--dsw-alias-state-warn-primary);
  border: 0.5px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 50%, transparent);
  border-radius: 999px; padding: 0 7px; height: 18px; display: inline-flex; align-items: center; }
.mbx-priv svg { display: block; }
.mbx-edited { font-family: var(--mono); font-size: 10px; color: var(--dsw-alias-label-tertiary); }
.mbx-tag.priv { color: var(--dsw-alias-state-warn-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 50%, transparent); }
.mbx-edit { gap: 8px; }
.mbx-edit-text { width: 100%; box-sizing: border-box; resize: vertical; min-height: 60px;
  font-family: var(--serif); font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-2); border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); padding: 8px 10px; }
.mbx-edit-text:focus, .mbx-edit .mbx-ask input:focus { outline: none; border-color: var(--dsw-alias-brand-primary); }
.mbx-edit .mbx-ask input { background: var(--dsw-alias-bg-layer-2); }
.mbx-rm { font-size: 10.5px; color: var(--dsw-alias-state-error-primary); align-self: center; }
.mbx-banner { display: flex; gap: 10px; align-items: center; font-size: 12.5px; color: var(--dsw-alias-state-error-primary);
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg); padding: 8px 12px; background: var(--dsw-alias-bg-layer-1); }
.mbx-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.mbx-pill { height: 24px; padding: 0 10px; display: inline-flex; align-items: center; border-radius: 999px;
  font: inherit; font-size: 12px; color: var(--dsw-alias-label-secondary); background: transparent;
  border: 0.5px solid var(--dsw-alias-border-l2); cursor: pointer; transition: all 120ms ease; }
.mbx-pill:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l3); }
.mbx-pill.on { color: var(--dsw-alias-brand-primary); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); }
.mbx-count { margin-left: auto; font-family: var(--mono); font-size: 11px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.mbx-stream { display: flex; flex-direction: column; }
.mbx-stream.busy { opacity: .55; }
.mbx-day { position: sticky; top: 0; z-index: 3; display: flex; align-items: center; gap: 10px;
  padding: 20px 0 8px; font-family: var(--mono); font-size: 11px; letter-spacing: .14em;
  color: var(--dsw-alias-label-secondary); background: linear-gradient(var(--dsw-alias-bg-base) 76%, transparent); }
.mbx-day i { font-style: normal; font-size: 10.5px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.mbx-day .ln { flex: 1; height: 0; border-top: 0.5px solid var(--dsw-alias-border-l2); }
.mbx-item { position: relative; padding: 2px 0 12px; }
.mbx-rail { position: absolute; left: calc(-1 * var(--gutter)); top: 0; bottom: 0; width: calc(var(--gutter) - 20px);
  text-align: right; padding: 17px 10px 0 0;
  border-right: 1px solid color-mix(in srgb, var(--dsw-alias-border-l2) 75%, transparent); }
.mbx-ctime { font-family: var(--mono); font-size: 10.5px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.mbx-node { position: absolute; right: -5px; top: 19px; width: 9px; height: 9px; border-radius: 50%;
  background: var(--dsw-alias-bg-base); border: 1.5px solid var(--dsw-alias-border-l3); transition: all 140ms ease; }
.mbx-item.k-link .mbx-node { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 65%, transparent); }
.mbx-item.k-image .mbx-node { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 65%, transparent); }
.mbx-item.open .mbx-node { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
.mbx-cardbody { position: relative; min-width: 0; background: var(--dsw-alias-bg-layer-1);
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-xl); padding: 12px 14px;
  cursor: pointer; transition: border-color 140ms ease, box-shadow 140ms ease; }
.mbx-item:hover .mbx-cardbody { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, var(--dsw-alias-border-l2)); }
.mbx-item.open .mbx-cardbody { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, var(--dsw-alias-border-l2)); }
.mbx-cardbody:focus-visible { outline: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); outline-offset: 1px; }
/* collapsed row = a quiet 2-line preview; the expanded card renders the body
   exactly once, inside the detail — no title, no repeat (.mbx-text is gone:
   v3.3 taught us not to share class names between layers) */
.mbx-preview { font-family: var(--serif); font-size: 14px; line-height: 21.5px; white-space: pre-wrap; word-break: break-word;
  color: var(--dsw-alias-label-secondary);
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.mbx-item:hover .mbx-preview { color: var(--dsw-alias-label-primary); }
.mbx-meta { display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: center; margin-top: 8px;
  font-size: 11.5px; color: var(--dsw-alias-label-tertiary); }
.mbx-meta time { font-family: var(--mono); font-variant-numeric: tabular-nums; }
.mbx-ck { width: 15px; height: 15px; accent-color: var(--dsw-alias-brand-primary); cursor: pointer; }
.mbx-id { font-family: var(--mono); font-size: 10.5px; }
.mbx-annb { font-family: var(--mono); font-size: 10.5px; color: var(--dsw-alias-brand-primary); }
.mbx-tag { border: 0.5px solid var(--dsw-alias-border-l2); background: transparent; border-radius: 999px; padding: 0 8px; height: 18px;
  font: inherit; font-size: 11px; color: var(--dsw-alias-label-secondary); cursor: pointer; }
/* a recognised hash-token gets a coloured pill painted BEHIND the native
   textarea text: the mirror renders the same glyphs transparently, so the
   IME composition, the caret and the selection all stay 100% native.
   (v3.2/v3.3 already proved that hiding the real text to fake a caret breaks
   in this Electron — this variant never hides the real text.) */
.mbx-inputwrap { position: relative; }
/* the textarea must wrap exactly like the mirror: a visible scrollbar would
   steal ~10px of content width and shift every line, so hide it (the app
   already hides scrollbars everywhere) */
.mbx-compose textarea { scrollbar-width: none; -ms-overflow-style: none; }
.mbx-compose textarea::-webkit-scrollbar { width: 0; height: 0; display: none; }
.mbx-mirror { position: absolute; inset: 0; overflow: hidden; pointer-events: none;
  font-family: var(--serif); font-size: 14.5px; line-height: 22px; padding: 14px 15px 6px;
  white-space: pre-wrap; word-break: break-word; color: transparent; }
.mbx-mirror mark { color: transparent; background: color-mix(in srgb, var(--hl, var(--dsw-alias-state-success-primary)) 24%, transparent);
  border-radius: 4px; box-shadow: 0 0 0 1px color-mix(in srgb, var(--hl, var(--dsw-alias-state-success-primary)) 48%, transparent); }
.mbx-compose textarea { position: relative; z-index: 1; }
.mbx-tag:hover { color: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
/* Each tag keeps one colour forever (assigned by the Host, stored in meta
   tagPrefs.colors). The hue is mixed with theme ink so a dopamine-bright chip
   stays readable on light and dark alike; with --tg unset the chip falls back
   to the plain neutral style. */
.mbx-tag { border-color: color-mix(in srgb, var(--tg, var(--dsw-alias-border-l2)) 55%, var(--dsw-alias-border-l2));
  color: color-mix(in srgb, var(--tg, var(--dsw-alias-label-secondary)) 74%, var(--dsw-alias-label-primary));
  transition: color 120ms ease, border-color 120ms ease, background-color 120ms ease; }
.mbx-tag .dot { width: 6px; height: 6px; flex: 0 0 6px; border-radius: 50%;
  background: var(--tg, var(--dsw-alias-label-tertiary)); }
.mbx-tag:hover { border-color: var(--tg, var(--dsw-alias-brand-primary)); }
.mbx-tag.on { background: color-mix(in srgb, var(--tg, var(--dsw-alias-brand-primary)) 16%, transparent);
  border-color: var(--tg, var(--dsw-alias-brand-primary)); font-weight: 600; }
.mbx-tag.off { opacity: .55; text-decoration: line-through; }
.mbx-tag.mbx-newtag { border-style: dashed; }
/* the tag row doubles as the filter strip: click = 包含, again = 排除, again = 取消 */
.mbx-tagrow .lbl { font-family: var(--mono); font-size: 10.5px; letter-spacing: .16em;
  color: var(--dsw-alias-label-tertiary); align-self: center; }
.mbx-tagstate { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 2px;
  font-family: var(--mono); font-size: 11px; color: var(--dsw-alias-label-secondary); }
/* inline hash-tag preview + the suggestion popover inside the compose card */
.mbx-inline { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 0 15px 8px;
  font-size: 11.5px; color: var(--dsw-alias-label-tertiary); }
.mbx-sugs { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 9px 12px;
  border-top: 0.5px dashed var(--dsw-alias-border-l2);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 45%, transparent); }
.mbx-sugs .lbl { font-family: var(--mono); font-size: 10.5px; letter-spacing: .14em; color: var(--dsw-alias-label-tertiary); }
.mbx-sugs kbd { font-family: var(--mono); font-size: 10px; border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm); padding: 1px 4px; color: var(--dsw-alias-label-secondary); }
.mbx-link { color: var(--dsw-alias-brand-primary); text-decoration: none; word-break: break-all; }
.mbx-link:hover { text-decoration: underline; }
.mbx-thumbs { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.mbx-thumbs a { display: block; }
.mbx-thumbs img, .mbx-filechip { width: 40px; height: 40px; object-fit: cover; border-radius: var(--dsw-radius-md);
  border: 0.5px solid var(--dsw-alias-border-l3); display: block; }
.mbx-filechip { display: flex; align-items: center; justify-content: center; font-family: var(--mono); font-size: 10px; letter-spacing: .02em;
  color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); overflow: hidden; text-align: center; padding: 2px; word-break: break-all; }
.mbx-more { align-self: center; font-family: var(--mono); font-size: 10.5px; color: var(--dsw-alias-label-tertiary); }
/* delete chip floats on the card's top-right corner, overlapping the border */
.mbx-acts { position: absolute; top: -10px; right: -10px; display: flex; gap: 4px; align-items: center;
  opacity: 0; transition: opacity 140ms ease; z-index: 1; }
.mbx-item:hover .mbx-acts, .mbx-item.open .mbx-acts, .mbx-acts:focus-within { opacity: 1; }
.mbx-x { width: 22px; height: 22px; padding: 0; display: inline-flex; align-items: center; justify-content: center;
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 50%;
  background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 13px; cursor: pointer;
  transition: color 120ms ease, border-color 120ms ease; }
.mbx-x:hover { color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); }
.mbx-x.armed { width: auto; height: 22px; padding: 0 9px; border-radius: 999px; white-space: nowrap;
  color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); font-size: 11.5px; }
.mbx-detail { display: flex; flex-direction: column; gap: 10px; margin-top: 12px; padding-top: 12px;
  border-top: 0.5px dashed color-mix(in srgb, var(--dsw-alias-border-l2) 90%, transparent);
  font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
/* the detail IS the card when open, so it needs no separator above itself —
   except the pending line, which sits under the row content still on screen */
.mbx-item.open .mbx-detail:not(.mbx-pending) { margin-top: 0; padding-top: 0; border-top: none; }
.mbx-detail .mbx-chips { padding: 0; }
.mbx-detail .mbx-chips img { width: 168px; height: 116px; object-fit: cover; cursor: zoom-in; }
.mbx-detail .mbx-chips .mbx-filechip { width: 96px; height: 40px; }
.mbx-full { font-family: var(--serif); font-size: 14.5px; line-height: 23px; color: var(--dsw-alias-label-primary);
  white-space: pre-wrap; word-break: break-word; }
.mbx-annlist-label { font-family: var(--mono); font-size: 10.5px; letter-spacing: .16em; color: var(--dsw-alias-label-tertiary); }
.mbx-annitem { padding: 3px 0 3px 12px; border-left: 1.5px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 40%, transparent); }
.mbx-annitem .t { font-family: var(--mono); font-size: 10.5px; color: var(--dsw-alias-label-tertiary); margin-bottom: 2px; }
.mbx-annitem .mbx-full { font-style: italic; font-size: 13px; line-height: 20px; }
.mbx-ask { display: flex; gap: 8px; }
.mbx-ask input { flex: 1; height: 28px; padding: 0 10px; font: inherit; font-size: 12.5px; color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-2); border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); }
.mbx-ask input:focus { outline: none; border-color: var(--dsw-alias-brand-primary); }
/* D-25: private entries keep a consent step, but it happens INSIDE the entry
   the question is about — no tab jump, no global scope bar. */
.mbx-askwarn { align-items: center; padding: 8px 10px; border-radius: var(--dsw-radius-md);
  border: 0.5px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent); }
.mbx-morerow { display: flex; justify-content: center; padding: 10px 0 0; }
.mbx-empty { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 64px 20px; text-align: center; }
.mbx-empty .type { font-family: var(--mono); font-size: 13px; letter-spacing: .22em; color: var(--dsw-alias-label-tertiary); }
.mbx-empty .type i { font-style: normal; color: var(--dsw-alias-brand-primary); animation: mbx-blink 1.15s steps(2, start) infinite; }
@keyframes mbx-blink { 50% { opacity: 0; } }
.mbx-empty .big { font-family: var(--serif); font-size: 17px; line-height: 26px; font-weight: 500; color: var(--dsw-alias-label-secondary); }
.mbx-empty .small { font-size: 12.5px; color: var(--dsw-alias-label-tertiary); }
.mbx-chatwrap { height: 100%; display: flex; flex-direction: column; min-height: 0; }
.mbx-zoom img { cursor: zoom-in; }
.mbx-lb { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center;
  background: color-mix(in srgb, var(--dsw-alias-bg-base) 84%, transparent); backdrop-filter: blur(8px); cursor: zoom-out; }
.mbx-lb-box { position: relative; display: flex; flex-direction: column; gap: 12px; align-items: center; cursor: default; }
.mbx-lb-box img { max-width: min(1120px, 92vw); max-height: 78vh; object-fit: contain; border-radius: var(--dsw-radius-lg);
  border: 0.5px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); }
.mbx-lb-cap { display: flex; gap: 14px; align-items: center; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.mbx-lb-nav { position: absolute; top: 50%; transform: translateY(-60%); width: 36px; height: 36px; padding: 0;
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 50%; background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary); font-size: 20px; line-height: 1; cursor: pointer; }
.mbx-lb-nav:hover { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
.mbx-lb-nav.prev { left: -52px; } .mbx-lb-nav.next { right: -52px; }
@media (max-width: 860px) { .mbx-lb-nav.prev { left: 4px; } .mbx-lb-nav.next { right: 4px; } }
@media (prefers-reduced-motion: reduce) { .mbx * { transition: none !important; animation: none !important; } }
@media (max-width: 900px) { .mbx { --gutter: 58px; } .mbx-rail { padding-right: 8px; } .mbx-ctime { font-size: 9.5px; } }
@media (max-width: 640px) { .mbx { padding-left: var(--inset); } .mbx-rail { display: none; }
  .mbx-search input { width: 150px; } }
`

    const U = '/memobox/asset?path='
    /* D-24 deck: two tabs, two panes, one card. Ids are fixed so the ARIA
       wiring between tab and panel is literal rather than derived. */
    const TAB_IDS = ['mbx-tab-capture', 'mbx-tab-ai']
    const PANE_IDS = ['mbx-pane-capture', 'mbx-pane-ai']
    const fmtTime = (at) => { const d = new Date(at); if (isNaN(d)) return ''; const p = x => String(x).padStart(2, '0'); return `${p(d.getHours())}:${p(d.getMinutes())}` }
    const dayKey = (at) => { const d = new Date(at); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` }
    function dayLabel (at) {
      const d = new Date(at), now = new Date()
      const days = Math.floor(new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5
      if (days === 0) return T.today
      if (days === 1) return T.yesterday
      return T.day(d)
    }
    function linkify (text) {
      const parts = String(text || '').split(/(https?:\/\/[^\s<>"')\]，。；！？、]+)/)
      if (parts.length === 1) return parts[0]
      return parts.map((seg, i) => i % 2 === 1
        ? h('a', { className: 'mbx-link', href: seg, target: '_blank', rel: 'noreferrer', key: i, onClick: ev => ev.stopPropagation() }, seg)
        : seg)
    }
    const asset = a => U + encodeURIComponent(a.rel)
    function Att (a, onImage) {
      const inner = a.kind === 'image'
        ? h('img', { src: asset(a), alt: a.name || '', loading: 'lazy' })
        : h('span', { className: 'mbx-filechip', title: a.name }, (a.name || 'file').split('.').pop().toUpperCase().slice(0, 4))
      if (a.kind === 'image' && onImage) {
        return h('a', { key: a.rel, href: asset(a), title: a.name, className: 'mbx-zoom',
          onClick: ev => { ev.preventDefault(); ev.stopPropagation(); onImage(a) } }, inner)
      }
      return h('a', { key: a.rel, href: asset(a), target: '_blank', rel: 'noreferrer', onClick: ev => ev.stopPropagation(), title: a.name }, inner)
    }
    function Lightbox (props) {
      const { list, idx, onClose, onGo } = props
      React.useEffect(() => {
        const onKey = ev => {
          if (ev.key === 'Escape') onClose()
          else if (ev.key === 'ArrowRight' && list.length > 1) onGo(1)
          else if (ev.key === 'ArrowLeft' && list.length > 1) onGo(-1)
        }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
      }, [list.length])
      const cur = list[idx]
      if (!cur) return null
      return h('div', { className: 'mbx-lb', onClick: onClose, role: 'dialog', 'aria-modal': 'true', 'aria-label': T.preview },
        h('div', { className: 'mbx-lb-box', onClick: ev => ev.stopPropagation() },
          h('img', { src: asset(cur), alt: cur.name || '', key: cur.rel }),
          list.length > 1 ? h('button', { className: 'mbx-lb-nav prev', 'aria-label': 'prev', onClick: () => onGo(-1) }, '‹') : null,
          list.length > 1 ? h('button', { className: 'mbx-lb-nav next', 'aria-label': 'next', onClick: () => onGo(1) }, '›') : null,
          h('div', { className: 'mbx-lb-cap' },
            h('span', null, cur.name || ''),
            list.length > 1 ? h('span', null, (idx + 1) + ' / ' + list.length) : null,
            h('a', { className: 'mbx-link', href: asset(cur), target: '_blank', rel: 'noreferrer' }, zh ? '原图' : 'full'),
            h('button', { className: 'mbx-btn mini', onClick: onClose }, '✕ ' + (zh ? '关闭' : 'close')))))
    }
    const SearchIcon = () => h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round' },
      h('circle', { cx: 7, cy: 7, r: 4.4 }), h('path', { d: 'M10.4 10.4 13.4 13.4' }))
    const BookmarkIcon = ({ size }) => h('svg', {
      viewBox: '0 0 16 16', width: size || 16, height: size || 16, 'aria-hidden': true,
      style: { display: 'block', color: 'currentColor' },
      fill: 'none', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round',
    }, h('path', { d: 'M4 2.5h8a0.8 0.8 0 0 1 .8.8v10.2l-4.8-3.2-4.8 3.2V3.3A0.8 0.8 0 0 1 4 2.5z' }),
      h('path', { d: 'M6.2 5.8h3.6M6.2 8h2.4' }))
    const IconGlyph = () => BookmarkIcon({ size: 16 })
    /* Padlock whose shackle opens and closes: the private state reads at a
       glance without leaning on colour alone. */
    const LockIcon = ({ open, size }) => h('svg', {
      viewBox: '0 0 16 16', width: size || 13, height: size || 13, 'aria-hidden': true,
      fill: 'none', stroke: 'currentColor', 'stroke-width': 1.4,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }, h('rect', { x: 3.3, y: 7.2, width: 9.4, height: 6.1, rx: 1.7 }),
      open ? h('path', { d: 'M5.6 7.2V5.4a2.4 2.4 0 0 1 4.7-.7' })
        : h('path', { d: 'M5.6 7.2V5.4a2.4 2.4 0 0 1 4.8 0v1.8' }),
      h('path', { d: 'M8 9.6v1.6' }))

    /* --------------------------------------------------------------- tag tools
       The inline `#tag` rule mirrors the Host one, so the chips you see while
       typing are exactly what gets stored. */
    const TAG_TOKEN_RE = /#[^\s#，。；、！？)）]{0,24}$/
    const TAG_BOUNDARY = /[\s，。；、！？(（#]/
    const TAG_ALL_RE = /(?<=^|[\s，。；、！？(（#])#[^\s#，。；、！？)）]{1,24}/g
    function inlineTags (text) {
      const out = []
      let s = String(text || '')
      // same multi-pass rule as the Host, so `#a#b` previews as two tags
      for (let pass = 0; pass < 4; pass++) {
        const found = s.match(TAG_ALL_RE)
        if (!found) break
        for (const x of found) {
          const t = x.trim().replace(/^#/, '')
          if (t && !out.includes(t)) out.push(t)
        }
        s = s.replace(TAG_ALL_RE, '')
      }
      return out
    }
    /** The `#frag` the caret sits inside, or null — drives the suggestion row. */
    function fragAt (value, caret) {
      const before = String(value || '').slice(0, caret)
      const m = TAG_TOKEN_RE.exec(before)
      if (!m) return null
      const prev = before[m.index - 1]
      if (prev && !TAG_BOUNDARY.test(prev)) return null
      return { from: m.index, to: caret, frag: m[0].slice(1) }
    }
    function dropInline (text, tag) {
      const esc = String(tag).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      return String(text || '').replace(new RegExp('(?<=^|[\\s，。；、！？(（#])#' + esc + '[ \\t]?', 'g'), '').trim()
    }
    /** Within one edit, or one contains the other: catches 示例小吃 vs 示例小吃店. */
    function nearTag (a, b) {
      const x = String(a || '').toLowerCase(); const y = String(b || '').toLowerCase()
      if (!x || !y || x === y) return false
      if (x.includes(y) || y.includes(x)) return true
      if (Math.abs(x.length - y.length) > 1) return false
      let i = 0; let j = 0; let d = 0
      while (i < x.length && j < y.length) {
        if (x[i] === y[j]) { i++; j++ } else {
          d++
          if (d > 1) return false
          if (x.length > y.length) i++
          else if (y.length > x.length) j++
          else { i++; j++ }
        }
      }
      return d + (x.length - i) + (y.length - j) <= 1
    }
    const TagChip = ({ tag, color, count, state, isNew, onClick, title }) => h('button', {
      key: tag,
      type: 'button',
      className: 'mbx-tag' + (state === 'on' ? ' on' : state === 'off' ? ' off' : '') + (isNew ? ' mbx-newtag' : ''),
      style: color ? { '--tg': color } : undefined,
      title: title,
      'aria-pressed': state === undefined ? undefined : state === 'on' ? 'true' : state === 'off' ? 'mixed' : 'false',
      onClick: ev => { ev.stopPropagation(); if (onClick) onClick(tag) },
    }, h('span', { className: 'dot' }), '#' + tag + (count ? ' ' + count : ''))
    /** The draft with every recognised `#token` wrapped in a coloured <mark>.
     *  Text itself stays transparent here — the real textarea draws the glyphs. */
    function mirrorNodes (text, colorOf) {
      const s = String(text || '')
      const out = []
      const re = new RegExp(TAG_ALL_RE.source, 'g')
      let last = 0
      let m
      while ((m = re.exec(s)) !== null) {
        if (m.index > last) out.push(s.slice(last, m.index))
        const color = colorOf(m[0].replace(/^#/, ''))
        out.push(h('mark', { key: m.index, style: color ? { '--hl': color } : undefined }, m[0]))
        last = m.index + m[0].length
      }
      out.push(s.slice(last) + ' ')
      return out
    }

    return {
      inject: ['slots'],
      apply (ctx) {
        let deps = null
        const depWaiters = new Set()
        ctx.effect(() => ctx.inject(
          ['remote', 'remote.session', 'sessions', 'sidebarRight', 'sidebarRightTabs', 'resources', 'layout'],
          (child) => {
            deps = child
            depWaiters.forEach(f => f())
            child.effect(() => child.resources.register({ protocol: 'memobox', open: memoboxResourceProvider(child.sessions) }), 'memobox: chat resource')
            child.effect(() => child.sidebarRightTabs.register({
              id: CHAT_KIND, kind: CHAT_KIND,
              patterns: ['dsh-resource://memobox/session/**'],
              canOpen: a => parseSid(a) !== undefined,
              title: () => T.tabTitle,
            }), 'memobox: chat tab type')
            child.effect(() => child.slots.inject('sidebar.right.pane.tab', () => child.slots.register({
              name: 'sidebar.right.pane.tab', key: CHAT_KIND,
              children: { 'memobox.chat': { kind: 'single', scope: 'session' } },
            }, ChatTabBody)), 'memobox: chat tab body')
            child.effect(() => child.slots.inject('memobox.chat', () => child.slots.register({ name: 'memobox.chat' }, ChatPanel)), 'memobox: chat panel')
          }), 'memobox: agent services')

        async function rpc (method, args) {
          const res = await fetch('/memobox/rpc', {
            method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ method, args: args || {} }),
          })
          let json = {}
          try { json = await res.json() } catch { json = { error: 'HTTP ' + res.status } }
          if (!res.ok || json.error) throw new Error(json.error || 'HTTP ' + res.status)
          return json.value
        }
        const uuid = () => (self.crypto && self.crypto.randomUUID) ? self.crypto.randomUUID()
          : 'mbx-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
        function useDepsReady () {
          const [ok, setOk] = React.useState(!!deps)
          React.useEffect(() => { if (ok || !ctx.inject) return; const f = () => setOk(true); depWaiters.add(f); return () => depWaiters.delete(f) }, [ok])
          return ok
        }

        /* ---------------------------------------------------- task templates */
        /* Templates no longer name the data directory: the scoped entries are
           inlined into the prompt by the confirmation flow (D-9). */
        function taskTemplates () {
          return zh
            ? [
                { id: 'weekly', label: T.tplWeekly, text: '请执行「MemoBox 周回顾」：基于下面附上的范围内条目，归纳本周关注趋势（不超过 3 条），并对最重要的 2-3 条用 memobox annotate 写一句点评。' },
                { id: 'connect', label: T.tplConnect, text: '请执行「MemoBox 关联分析」：基于下面附上的范围内条目，找出跨条目的隐含关联、重复主题与可行动组合；把结论用 memobox annotate 逐条写回相关条目（批注里写明其它相关条目 id），不要改动原文。' },
                { id: 'gems', label: T.tplGems, text: '请执行「MemoBox 灵感卡」：从下面附上的范围内条目挑出最有价值的 5 条，用 memobox add 新建一条灵感卡（tags 含「灵感卡」，正文写选择理由），并给入选条目各 annotate 一句理由。' },
                { id: 'tags', label: T.tplTags, text: '请执行「MemoBox 标签整理」：基于下面附上的范围内条目，合并近义/重复标签（memobox update 传规范 tags），为无标签条目补 1-3 个主题标签，保持标签体系精简。' },
              ]
            : [
                { id: 'weekly', label: T.tplWeekly, text: 'Run a MemoBox weekly digest over the scoped entries attached below: summarize up to 3 themes and annotate the 2-3 most important via memobox annotate.' },
                { id: 'connect', label: T.tplConnect, text: 'Run a MemoBox connections pass over the scoped entries attached below: find cross-entry links, recurring themes and actionable combos; annotate each involved entry citing the other ids. Do not modify originals.' },
                { id: 'gems', label: T.tplGems, text: 'Make a MemoBox gem card from the scoped entries attached below: pick the 5 most valuable, add one card entry (tags: gems, with reasons), annotate each chosen entry with one reason line.' },
                { id: 'tags', label: T.tplTags, text: 'Run a MemoBox tag cleanup over the scoped entries attached below: merge near-duplicate tags via memobox update, add 1-3 topic tags to untagged entries, keep the tag set lean.' },
              ]
        }
        async function sendToAnalysis (text) {
          if (!deps) throw new Error(T.noAgent)
          let sid = (await rpc('meta.get', {})).analysisSessionId
          if (!sid) {
            const created = await deps.remote.session.create({})
            if (!created.ok) throw new Error((created.error && created.error.message) || 'session create failed')
            sid = created.value.sessionId
            await rpc('meta.set', { analysisSessionId: sid })
          }
          const r = await deps.remote.session.prompt({
            requestId: uuid(), sessionId: sid, mode: 'queue',
            content: [{ type: 'text', text }],
            clientTimeZone: (Intl.DateTimeFormat().resolvedOptions().timeZone) || 'UTC',
          })
          if (!r.ok) throw new Error((r.error && r.error.message) || 'prompt failed')
          try { deps.sidebarRight.openResource(CHAT_ADDR(sid)) } catch { /* tab open is best-effort */ }
          return sid
        }

        /* -------------------------------------------------------- components */
        function Compose ({ onAdded, onError, tagCloud, focusToken }) {
          const [draft, setDraft] = React.useState('')
          const [pending, setPending] = React.useState([])
          const [busy, setBusy] = React.useState(false)
          const [warn, setWarn] = React.useState('')
          const [priv, setPriv] = React.useState(false)
          const [frag, setFrag] = React.useState(null)
          const metaRef = React.useRef(null)
          const fileRef = React.useRef(null)
          const taRef = React.useRef(null)
          const mirrorRef = React.useRef(null)
          // Private mode LATCHES: capturing a run of secrets should not need a
          // click every time, and the latched card is impossible to misread.
          React.useEffect(() => {
            let alive = true
            rpc('meta.get').then(m => {
              if (!alive) return
              metaRef.current = m || {}
              if (m && m.prefs && m.prefs.privMode) setPriv(true)
            }).catch(() => {})
            return () => { alive = false }
          }, [])
          /* Selecting the capture tab means "I want to type": put the caret in
             the box. The pane stays mounted (see the deck), so the draft, the
             pending images and the latched seal all survive a switch. */
          React.useEffect(() => {
            if (!focusToken) return
            const el = taRef.current
            if (el) el.focus()
          }, [focusToken])
          function latch (on) {
            setPriv(on)
            const prefs = Object.assign({}, (metaRef.current || {}).prefs, { privMode: !!on })
            metaRef.current = Object.assign({}, metaRef.current, { prefs })
            rpc('meta.set', { prefs }).catch(() => {})
          }
          const cloud = tagCloud || []
          const colorOf = (t) => { const c = cloud.find(x => x.tag === t); return c ? c.color : null }
          function noteFrag (el) { if (el) setFrag(fragAt(el.value, el.selectionStart || 0)) }
          function acceptTag (tag) {
            const el = taRef.current
            if (!el) return undefined
            const f = fragAt(el.value, el.selectionStart || 0)
            const insert = '#' + tag + ' '
            const next = f
              ? el.value.slice(0, f.from) + insert + el.value.slice(f.to)
              : (el.value.trim() ? el.value.replace(/\s+$/, '') + ' ' + insert : insert)
            setDraft(next)
            setFrag(null)
            requestAnimationFrame(() => {
              const n = taRef.current
              if (!n) return
              n.focus()
              const pos = f ? f.from + insert.length : next.length
              n.setSelectionRange(pos, pos)
              noteFrag(n)
            })
            return undefined
          }
          /* Suggestions: prefix hits first, then one-edit neighbours (that is
             where tag fragmentation actually starts), then substring hits, and
             finally an explicit dashed “new tag” chip so creating one is a
             deliberate act. */
          const sugs = React.useMemo(() => {
            const f = frag && frag.frag ? frag.frag.toLowerCase() : ''
            if (!f) return { list: [], isNew: false }
            const starts = []; const close = []; const subs = []
            for (const c of cloud) {
              const low = String(c.tag).toLowerCase()
              if (low === f) return { list: [], isNew: false }
              if (low.startsWith(f)) starts.push(c)
              else if (nearTag(f, low)) close.push(c)
              else if (low.includes(f)) subs.push(c)
            }
            return { list: [...starts, ...close, ...subs].slice(0, 6), isNew: !cloud.some(c => String(c.tag).toLowerCase() === f) }
          }, [frag, cloud])
          function readFiles (files) {
            const all = [...files]
            const imgs = all.filter(f => f.type && f.type.startsWith('image/'))
            const over = imgs.filter(f => f.size > 20 * 1024 * 1024)
            const take = imgs.filter(f => f.size <= 20 * 1024 * 1024).slice(0, Math.max(0, 8 - pending.length))
            const dropped = all.length - imgs.length + over.length + (imgs.length - over.length - take.length)
            if (dropped > 0) setWarn(T.skipped(dropped))
            take.forEach(f => {
              const r = new FileReader()
              r.onload = () => setPending(p => [...p, { dataUrl: String(r.result), mediaType: f.type || 'image/png', name: f.name }])
              r.readAsDataURL(f)
            })
          }
          async function submit () {
            if (busy || (!draft.trim() && !pending.length)) return
            let snapText = draft
            let isPriv = priv
            // micro-syntax: leading "? " marks the note private (like md fences)
            if (/^\?\s/.test(snapText)) { isPriv = true; snapText = snapText.replace(/^\?\s+/, '') }
            const snapPend = pending
            setBusy(true); setWarn('')
            try {
              const r = await rpc('add', {
                text: snapText,
                private: isPriv || undefined,
                images: snapPend.map(p => ({ data: String(p.dataUrl).split(',')[1], mediaType: p.mediaType, name: p.name })),
              })
              setDraft(d => (d === draft ? '' : d))
              setFrag(null)
              setPending(p => (p === snapPend ? [] : p))
              if (r.skipped && r.skipped.length) setWarn(T.skipped(r.skipped.length))
              onAdded(r)
            } catch (e) { onError(T.error + ': ' + e.message) } finally { setBusy(false) }
          }
          return h('div', { className: 'mbx-compose' + (priv ? ' priv' : '') },
            h('div', { className: 'mbx-inputwrap' },
              h('div', { className: 'mbx-mirror', ref: mirrorRef, 'aria-hidden': 'true' }, mirrorNodes(draft, colorOf)),
              h('textarea', {
              ref: taRef,
              'aria-label': T.placeholder, placeholder: priv ? T.privLive : T.placeholder, value: draft, disabled: busy,
              onScroll: ev => { const mi = mirrorRef.current; if (mi) mi.scrollTop = ev.target.scrollTop },
              onChange: ev => {
                const v = ev.target.value
                setDraft(v)
                // the `? ` micro-syntax latches the seal instead of overriding it
                if (!priv && /^\?\s/.test(v)) latch(true)
                noteFrag(ev.target)
              },
              onKeyDown: ev => {
                if (ev.key === 'Tab' && frag && (sugs.list.length || sugs.isNew)) {
                  ev.preventDefault()
                  acceptTag(sugs.list.length ? sugs.list[0].tag : frag.frag)
                  return
                }
                if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); submit() }
              },
              onKeyUp: ev => { if (ev.key !== 'Tab') noteFrag(ev.target) },
              onClick: ev => noteFrag(ev.target),
              onPaste: ev => {
                const files = [...((ev.clipboardData || {}).files || [])]
                const txt = (ev.clipboardData || {}).getData ? ev.clipboardData.getData('text/plain') : ''
                if (!files.length) return
                ev.preventDefault()
                if (txt) setDraft(d => (d ? d + '\n' : '') + txt)
                readFiles(files)
              },
            })),
            pending.length ? h('div', { className: 'mbx-chips' }, pending.map((p, i) =>
              h('span', { className: 'mbx-chip-x', key: i },
                h('img', { src: p.dataUrl, alt: '' }),
                h('button', { onClick: () => setPending(ps => ps.filter((_, j) => j !== i)), 'aria-label': T.del }, '×')))) : null,
            /* what the `#words` in the draft will become — click a chip to undo it */
            inlineTags(draft).length ? h('div', { className: 'mbx-inline' },
              h('span', null, T.tagInline),
              inlineTags(draft).map(t => TagChip({
                tag: t, color: colorOf(t), title: T.tagRemove,
                onClick: (tag) => setDraft(d => dropInline(d, tag)),
              }))) : null,
            /* the suggestion row: reuse beats reinvent */
            frag && (sugs.list.length || sugs.isNew) ? h('div', { className: 'mbx-sugs', onMouseDown: ev => ev.preventDefault() },
              h('span', { className: 'lbl' }, T.tagSug),
              sugs.list.map(c => TagChip({ tag: c.tag, color: c.color, count: c.count, title: T.tagUse, onClick: acceptTag })),
              sugs.isNew ? TagChip({ tag: frag.frag, isNew: true, title: T.tagNewTip, onClick: acceptTag }) : null,
              h('span', { className: 'lbl' }, h('kbd', null, 'Tab'), ' ' + T.tagTab)) : null,
            h('div', { className: 'mbx-row-end' },
              h('button', { className: 'mbx-btn primary', disabled: busy, onClick: submit },
                busy ? T.adding : (priv ? T.addPriv : T.add)),
              h('button', { className: 'mbx-btn', disabled: busy, onClick: () => fileRef.current && fileRef.current.click() }, T.attach),
              h('input', { ref: fileRef, type: 'file', accept: 'image/*', multiple: true, style: { display: 'none' },
                onChange: ev => { readFiles([...(ev.target.files || [])]); ev.target.value = '' } }),
              h('button', {
                type: 'button', className: 'mbx-seal' + (priv ? ' on' : ''), disabled: busy,
                'aria-pressed': priv ? 'true' : 'false', 'aria-label': T.sealTip, title: T.sealTip,
                onClick: () => latch(!priv),
              }, LockIcon({ open: !priv }), T.priv),
              warn ? h('span', { className: 'mbx-warn' }, warn) : null,
              h('span', { className: 'mbx-hint' + (priv ? ' live' : ''), style: { marginLeft: 'auto' } },
                priv ? T.privLive
                  : [T.orHint + ' ', h('code', { key: 'slash' }, '/note'), zh ? ' 记录' : ' to capture'])))
        }
        function AiBand (props) {
          const ready = useDepsReady()
          const [custom, setCustom] = React.useState('')
          const tpls = taskTemplates()
          async function reset () {
            try { await rpc('meta.set', { analysisSessionId: null }); props.onNote && props.onNote(T.resetDone) } catch (e) { props.onError(T.error) }
          }
          return h('div', { className: 'mbx-ai' },
            /* the tab strip already names the mode, so this line carries only
               what the tab cannot say: the scope rule (or the focus count) and
               the reset door. */
            h('div', { className: 'mbx-ai-line' },
              props.selected.length
                ? h('span', { className: 'mbx-hint' }, T.selectedHint(props.selected.length))
                : h('span', { className: 'mbx-note' }, T.aiLead),
              h('span', { style: { marginLeft: 'auto' } },
                h('button', { className: 'mbx-btn mini', onClick: reset }, T.reset))),
            h('div', { className: 'mbx-ai-line' },
              tpls.map(t => h('button', { key: t.id, className: 'mbx-btn', disabled: !ready, onClick: () => props.request({ text: t.text }) }, t.label)),
              h('input', {
                placeholder: T.customPlaceholder, value: custom, disabled: !ready,
                onChange: ev => setCustom(ev.target.value),
                onKeyDown: ev => { if (ev.key === 'Enter' && custom.trim()) { const t = custom.trim(); setCustom(''); props.request({ text: t }) } },
              }),
              h('button', { className: 'mbx-btn primary', disabled: !ready || !custom.trim(),
                onClick: () => { const t = custom.trim(); setCustom(''); props.request({ text: t }) } }, T.send)),
            !ready ? h('div', { className: 'mbx-note' }, T.noAgent) : null,
            h('div', { className: 'mbx-note' }, T.privHint))
        }
        /* Scope confirmation bar (D-9): nothing is sent until the owner approves
           an explicit set of entries; their full text is inlined into the prompt. */
        function ScopeBar (props) {
          const { scope, mode, setMode, includePriv, setIncludePriv, rows, loading, onConfirm, onCancel } = props
          const privRows = rows.filter(r => r.private)
          const included = includePriv ? rows : rows.filter(r => !r.private)
          const kb = (included.reduce((s, r) => s + (r.text || '').length + (r.url || '').length, 0) / 1024).toFixed(1)
          const modes = []
          // no "one entry" mode any more (D-25): a single-entry ask is sent
          // from the entry's own detail, so a scope bar never applies to it
          if (scope.selectedCount) modes.push(['sel', T.scopeSel(scope.selectedCount)])
          modes.push(['filter', T.scopeFilter(scope.filterCount)])
          modes.push(['week', T.scopeWeek])
          return h('div', { className: 'mbx-card mbx-scope', role: 'dialog', 'aria-label': T.scopeTitle },
            h('div', { className: 'mbx-ai-line' },
              h('span', { className: 'mbx-ai-label' }, T.scopeTitle),
              modes.map(([m, label]) => h('button', { key: m, className: 'mbx-pill' + (mode === m ? ' on' : ''), onClick: () => setMode(m) }, label)),
              h('button', {
                type: 'button', className: 'mbx-seal mini' + (includePriv ? ' on' : ''),
                style: { marginLeft: 'auto' }, 'aria-pressed': includePriv ? 'true' : 'false',
                title: privRows.length ? T.privWarn(privRows.length) : T.includePrivOff,
                onClick: () => setIncludePriv(!includePriv),
              }, LockIcon({ open: !includePriv }), T.includePriv)),
            loading ? h('div', { className: 'mbx-note' }, T.loading)
              : !rows.length ? h('div', { className: 'mbx-note' }, T.scopeEmpty)
                : h('div', { className: 'mbx-note' + (includePriv && privRows.length ? ' warn' : '') },
                  T.willSend(included.length, kb, includePriv ? 0 : privRows.length)
                    + (includePriv && privRows.length ? ' · ' + T.privWarn(privRows.length) : '')),
            h('div', { className: 'mbx-ai-line' },
              h('button', { className: 'mbx-btn primary', disabled: loading || !included.length, onClick: () => onConfirm(included) }, T.start),
              h('button', { className: 'mbx-btn', onClick: onCancel }, T.confirmCancel)))
        }
        function ItemDetail ({ full, onTag, tagView, onAsk, askBusy, ask, setAsk, askNote, askPending, onAskConfirm, onAskCancel, onImage, editing, edit, setEdit, onEdit, onCancelEdit, onSaveEdit, onTogglePriv, selectedSel, onSelectChange }) {
          const e = full
          const submitAsk = (ev) => {
            if (ev) ev.stopPropagation()
            if (!ask.trim()) return
            onAsk(ask.trim())
            setAsk('')
          }
          if (editing && edit) {
            return h('div', { className: 'mbx-detail mbx-edit', onClick: ev => ev.stopPropagation() },
              h('textarea', {
                className: 'mbx-edit-text', value: edit.text, rows: Math.min(12, Math.max(3, edit.text.split('\n').length + 1)),
                onChange: ev => setEdit(s => ({ ...s, text: ev.target.value })),
              }),
              h('div', { className: 'mbx-ask' },
                h('input', { placeholder: T.editUrl, value: edit.url, onChange: ev => setEdit(s => ({ ...s, url: ev.target.value })) })),
              h('div', { className: 'mbx-ask' },
                h('input', { placeholder: T.editTags, value: edit.tags, onChange: ev => setEdit(s => ({ ...s, tags: ev.target.value })) })),
              (e.attachments || []).length ? h('div', { className: 'mbx-chips' }, e.attachments.map(a =>
                h('span', { className: 'mbx-chip-x', key: a.rel },
                  a.kind === 'image' ? h('img', { src: asset(a), alt: a.name || '' })
                    : h('span', { className: 'mbx-filechip' }, (a.name || 'file').split('.').pop().toUpperCase().slice(0, 4)),
                  edit.rm.includes(a.rel) ? null : h('button', {
                    title: T.rmAtt, 'aria-label': T.rmAtt,
                    onClick: () => setEdit(s => ({ ...s, rm: [...s.rm, a.rel] })),
                  }, '×'),
                  edit.rm.includes(a.rel) ? h('span', { className: 'mbx-rm' }, T.rmAtt) : null))) : null,
              h('div', { className: 'mbx-ask' },
                h('button', {
                  type: 'button', className: 'mbx-seal mini' + (edit.priv ? ' on' : ''),
                  'aria-pressed': edit.priv ? 'true' : 'false', title: T.sealTip,
                  onClick: () => setEdit(s => ({ ...s, priv: !s.priv })),
                }, LockIcon({ open: !edit.priv }), T.priv),
                h('button', { className: 'mbx-btn primary mini', onClick: onSaveEdit }, T.save),
                h('button', { className: 'mbx-btn mini', onClick: onCancelEdit }, T.cancel)))
          }
          return h('div', { className: 'mbx-detail' },
            h('div', { className: 'mbx-full' }, e.text ? linkify(e.text) : T.attachedOnly),
            e.url && !(e.text || '').includes(e.url) ? h('a', { className: 'mbx-link', href: e.url, target: '_blank', rel: 'noreferrer' }, e.url) : null,
            h('div', { className: 'mbx-meta' },
              h('input', { className: 'mbx-ck', type: 'checkbox', checked: !!selectedSel,
                onClick: ev => ev.stopPropagation(), onChange: onSelectChange, 'aria-label': 'select' }),
              h('span', { className: 'mbx-id', title: e.id }, e.id),
              h('span', null, new Date(e.createdAt).toLocaleString()),
              e.updatedAt ? h('span', { title: e.updatedAt }, T.edited) : null,
              e.attachments && e.attachments.length ? h('span', null, T.atts + ' ' + e.attachments.length) : null,
              h('button', { className: 'mbx-tag', onClick: ev => { ev.stopPropagation(); onEdit() } }, T.edit),
              h('button', {
                type: 'button', className: 'mbx-seal mini' + (e.private ? ' on' : ''),
                'aria-pressed': e.private ? 'true' : 'false', title: T.sealTip,
                onClick: ev => { ev.stopPropagation(); onTogglePriv(!e.private) },
              }, LockIcon({ open: !e.private }), T.priv)),
            e.attachments && e.attachments.length ? h('div', { className: 'mbx-chips' }, e.attachments.map(a => Att(a, onImage))) : null,
            e.tags && e.tags.length ? h('div', { className: 'mbx-tagrow' }, e.tags.map(t =>
              TagChip({ tag: t, color: tagView.colorOf(t), state: tagView.stateOf(t), title: T.tagHint, onClick: onTag }))) : null,
            (e.annotations || []).length ? h('div', { className: 'mbx-annlist-label' }, T.annHead) : null,
            (e.annotations || []).slice().reverse().map((a, i) => h('div', { className: 'mbx-annitem', key: i },
              h('div', { className: 't' }, new Date(a.at).toLocaleString()),
              h('div', { className: 'mbx-full' }, a.note))),
            h('div', { className: 'mbx-ask' },
              h('input', { placeholder: T.askPlaceholder, value: ask, disabled: askBusy,
                onClick: ev => ev.stopPropagation(),
                onChange: ev => setAsk(ev.target.value), onKeyDown: ev => { if (ev.key === 'Enter') submitAsk(ev) } }),
              h('button', { className: 'mbx-btn mini', disabled: askBusy || !ask.trim(), onClick: submitAsk }, T.send)),
            /* D-25: the answer to "where did it go" appears right here, under the
               box you typed in — never by jumping the page to another tab. The
               callback ref reveals the line if the card sits at the fold, since
               an element below the input cannot shift what you are typing. */
            askNote ? h('div', {
              className: 'mbx-note ' + (askNote.bad ? 'warn' : 'ok'),
              ref: el => { if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }) },
            }, askNote.t) : null,
            askPending ? h('div', {
              className: 'mbx-ask mbx-askwarn', role: 'group', 'aria-label': T.priv,
              ref: el => { if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }) },
            },
              h('span', { className: 'mbx-note warn', style: { flex: 1 } }, T.askPrivWarn),
              h('button', { className: 'mbx-btn mini', disabled: askBusy, onClick: onAskCancel }, T.confirmCancel),
              h('button', { className: 'mbx-btn primary mini', disabled: askBusy,
                onClick: () => onAskConfirm(askPending.text) }, T.send)) : null)
        }
        function Item ({ entry, open, full, loadingFull, selectedSel, armed, onToggle, onReloadFull, onPrefetch, onSelectChange, onDelete, onTag, tagView, onAsk, askBusy, ask, setAsk, askNote, askPending, onAskConfirm, onAskCancel, onImage, editing, edit, setEdit, onEdit, onCancelEdit, onSaveEdit, onTogglePriv }) {
          const e = entry
          const atts = e.attachments || []
          const kindClass = atts.some(a => a.kind === 'image') ? 'k-image' : e.url ? 'k-link' : 'k-note'
          const shown = atts.slice(0, 6)
          const extra = atts.length - shown.length
          /* The row hands its content over to the detail only once the detail is
             actually in hand. Gating these blocks on `open` alone made a FIRST
             expand collapse to one thin loading line and then jump back open —
             the flicker (the second expand has the cache, so it never showed). */
          const rowVisible = !open || !full
          return h('div', { className: 'mbx-item ' + kindClass + (open ? ' open' : '') },
            h('div', { className: 'mbx-rail' },
              h('span', { className: 'mbx-ctime', title: e.at }, fmtTime(e.at)),
              h('span', { className: 'mbx-node' })),
            h('div', { className: 'mbx-cardbody', role: 'button', tabIndex: 0,
              'aria-expanded': open ? 'true' : 'false',
              onMouseEnter: onPrefetch, onFocus: onPrefetch,
              onClick: onToggle, onKeyDown: ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onToggle() } } },
              h('div', { className: 'mbx-acts' },
                h('button', { className: 'mbx-x' + (armed ? ' armed' : ''), title: armed ? T.confirm : T.del,
                  onClick: ev => { ev.stopPropagation(); onDelete(e.id) } }, armed ? T.confirm : '×')),
              rowVisible ? h('div', { className: 'mbx-preview' }, e.text ? linkify(e.text) : T.attachedOnly) : null,
              rowVisible ? (shown.length ? h('div', { className: 'mbx-thumbs' }, shown.map(a => Att(a, onImage)),
                extra > 0 ? h('span', { className: 'mbx-more' }, '+' + extra) : null) : null) : null,
              rowVisible ? h('div', { className: 'mbx-meta' },
                h('input', { className: 'mbx-ck', type: 'checkbox', checked: selectedSel, onClick: ev => ev.stopPropagation(),
                  onChange: onSelectChange, 'aria-label': 'select' }),
                e.private ? h('span', { className: 'mbx-priv', title: T.privHint }, LockIcon({ open: false, size: 13 }), T.priv) : null,
                e.updatedAt ? h('span', { className: 'mbx-edited', title: e.updatedAt }, T.edited) : null,
                (e.tags || []).slice(0, 6).map(t => TagChip({
                  tag: t, color: tagView.colorOf(t), state: tagView.stateOf(t), title: T.tagHint, onClick: onTag,
                })),
                e.annotationCount ? h('span', { className: 'mbx-annb', title: T.ann + ' × ' + e.annotationCount }, '✎ ' + e.annotationCount) : null) : null,
              open ? (full ? h(ItemDetail, {
                full, onTag, tagView, onAsk, askBusy, ask, setAsk, askNote, askPending,
                onAskConfirm, onAskCancel, onImage,
                editing, edit, setEdit, onEdit, onCancelEdit, onSaveEdit, onTogglePriv,
                selectedSel, onSelectChange,
              })
                /* still no detail row: keep the card body above this line, and
                   offer a retry instead of a blank when the read failed */
                : h('div', { className: 'mbx-detail mbx-pending' },
                  h('span', { className: 'mbx-hint' }, loadingFull ? T.loading : T.noDetail),
                  loadingFull ? null : h('button', { className: 'mbx-btn mini', onClick: ev => { ev.stopPropagation(); onReloadFull() } }, T.retry))) : null))
        }
        function View () {
          const [entries, setEntries] = React.useState([])
          const [st, setSt] = React.useState(null)
          const [matched, setMatched] = React.useState(0)
          const [query, setQuery] = React.useState('')
          const [kind, setKind] = React.useState('')
          const [loading, setLoading] = React.useState(true)
          const [err, setErr] = React.useState('')
          const [openId, setOpenId] = React.useState(null)
          const [fulls, setFulls] = React.useState({})
          const [loadingFull, setLoadingFull] = React.useState({})
          const [selected, setSelected] = React.useState([])
          const [armedId, setArmedId] = React.useState(null)
          const [askText, setAskText] = React.useState('')
          /* D-25: the single-entry ask answers in place — a per-entry result
             line and, for private entries only, an in-place consent strip.
             Both live here so ItemDetail stays hook-free (it is a plain
             function, see the hook-order landmine). */
          const [askNotes, setAskNotes] = React.useState({})
          const [askPending, setAskPending] = React.useState(null)
          const [viewer, setViewer] = React.useState(null)
          const [scope, setScope] = React.useState(null)
          const [scopeMode, setScopeMode] = React.useState('filter')
          const [includePriv, setIncludePriv] = React.useState(false)
          const [scopeRows, setScopeRows] = React.useState([])
          const [scopeLoading, setScopeLoading] = React.useState(false)
          const [taskNote, setTaskNote] = React.useState('')
          const [editId, setEditId] = React.useState(null)
          const [edit, setEdit] = React.useState(null)
          /* tag filter state: click a chip = include, again = exclude, again = off */
          const [tagSel, setTagSel] = React.useState([])
          const [tagExc, setTagExc] = React.useState([])
          const [tagAll, setTagAll] = React.useState(false)
          const [noTags, setNoTags] = React.useState(false)
          const [cloud, setCloud] = React.useState([])
          /* D-24: capture and analysis were two stacked cards, so the third
             panel down the page pushed the timeline away. They now share one
             card; `tab` picks which body it shows. Deliberately NOT persisted:
             capture is the default on every open, because analysis is the
             occasional errand, not the home screen. */
          const [tab, setTab] = React.useState('capture')
          const [focusToken, setFocusToken] = React.useState(0)
          function openImage (entry, a) {
            const list = (entry.attachments || []).filter(x => x.kind === 'image')
            setViewer({ list, idx: Math.max(0, list.findIndex(x => x.rel === a.rel)) })
          }
          const lbGo = (d) => setViewer(v => (v ? { list: v.list, idx: (v.idx + d + v.list.length) % v.list.length } : v))
          const seq = React.useRef(0)
          const fullSeq = React.useRef(0)
          const inflight = React.useRef(new Set())
          const queryRef = React.useRef(''); queryRef.current = query
          const kindRef = React.useRef(kind); kindRef.current = kind
          const entriesRef = React.useRef(entries); entriesRef.current = entries
          const tagRef = React.useRef({}); tagRef.current = { tagSel, tagExc, tagAll, noTags }
          const colorOf = (t) => { const c = cloud.find(x => x.tag === t); return c ? c.color : null }
          const stateOf = (t) => (tagSel.includes(t) ? 'on' : tagExc.includes(t) ? 'off' : undefined)
          const tagView = { colorOf, stateOf }
          function cycleTag (t) {
            setNoTags(false)
            if (tagSel.includes(t)) { setTagSel(tagSel.filter(x => x !== t)); setTagExc([...tagExc, t]) }
            else if (tagExc.includes(t)) { setTagExc(tagExc.filter(x => x !== t)) }
            else setTagSel([...tagSel, t])
          }
          const clearTags = () => { setTagSel([]); setTagExc([]); setNoTags(false) }
          const ready = useDepsReady()
          async function loadPage (mode) {
            const my = ++seq.current
            setLoading(true)
            const offset = mode === 'more' ? entriesRef.current.length : 0
            try {
              const [l, s] = await Promise.all([
                rpc('list', {
                  limit: 100, offset,
                  query: (queryRef.current || '').trim(),
                  kind: kindRef.current || 'all',
                  tags: tagRef.current.tagSel, excludeTags: tagRef.current.tagExc,
                  tagOp: tagRef.current.tagAll ? 'all' : 'any',
                  noTags: tagRef.current.noTags || undefined,
                }),
                rpc('stats', {}),
              ])
              if (my !== seq.current) return
              setEntries(mode === 'more' ? entriesRef.current.concat(l.entries) : l.entries)
              setMatched(l.matched); setSt(s); setCloud(s.tagCloud || []); setErr('')
            } catch (e) { if (my === seq.current) setErr(T.error + ': ' + e.message) } finally { if (my === seq.current) setLoading(false) }
          }
          React.useEffect(() => { const t = setTimeout(() => loadPage('first'), queryRef.current ? 300 : 0); return () => clearTimeout(t) }, [query, kind, tagSel, tagExc, tagAll, noTags])
          React.useEffect(() => { loadPage('first'); const iv = setInterval(() => { if (!document.hidden) loadPage('first') }, 15000); return () => clearInterval(iv) }, [])
          /* Re-read one entry into the detail cache. Mutations used to DELETE
             the cache row while the card stayed open, and `open && !full`
             rendered nothing at all — the blank card after toggling private. */
          async function reloadFull (id) {
            const my = ++fullSeq.current
            setLoadingFull(m => ({ ...m, [id]: true }))
            try {
              const f = await rpc('get', { id })
              if (my === fullSeq.current) setFulls(m => ({ ...m, [id]: f }))
            } catch (e) {
              if (my === fullSeq.current) { setFulls(m => ({ ...m, [id]: undefined })); setErr(T.error + ': ' + e.message) }
            } finally { if (my === fullSeq.current) setLoadingFull(m => ({ ...m, [id]: false })) }
          }
          /* Hover or keyboard focus warms the detail cache, so the click that
             follows usually renders the expanded card in one pass — no loading
             frame at all. `inflight` keeps rapid sweeps from stacking reads. */
          function prefetch (id) {
            if (fulls[id] || inflight.current.has(id)) return undefined
            inflight.current.add(id)
            return reloadFull(id).finally(() => inflight.current.delete(id))
          }
          async function toggle (id) {
            if (openId === id) {
              setOpenId(null)
              // the result line belongs to the open card; drop it on close so a
              // stale “已发送” never greets you next time
              setAskNotes(n => (n[id] ? { ...n, [id]: null } : n))
              setAskPending(null)
              return
            }
            setOpenId(id); setAskText(''); setAskPending(null)
            if (fulls[id]) return
            await reloadFull(id)
          }
          async function del (id) {
            if (armedId !== id) { setArmedId(id); setTimeout(() => setArmedId(a => (a === id ? null : a)), 4000); return }
            setArmedId(null)
            try { await rpc('delete', { id }); if (openId === id) setOpenId(null); await loadPage('first') }
            catch (e) { setErr(T.error + ': ' + e.message) }
          }
          /* D-9/D-25: a BROAD analysis (template, custom instruction, a
             multi-entry scope) still confirms its scope first. A single-entry
             ask deliberately does not come through here — see askEntry(). */
          function request (spec) {
            setScope(spec)
            setScopeMode(selected.length ? 'sel' : 'filter')
            setIncludePriv(false)
            setTaskNote('')
            selectTab('ai') // the confirmation bar lives in that pane
          }
          function selectTab (id, grabFocus) {
            setTab(id)
            // A CLICK means "let me type", so hand the caret over. Arrow-key
            // navigation must NOT: it would yank focus out of the tab strip and
            // the next arrow would go nowhere (APG keeps focus on the tab).
            if (id === 'capture' && grabFocus !== false) setFocusToken(t => t + 1)
          }
          /* WAI-ARIA tab pattern: arrows walk the strip, Home/End jump to the
             ends, and focus follows selection because there is no lazy pane. */
          function onTabKey (ev, idx) {
            const k = ev.key
            if (k !== 'ArrowRight' && k !== 'ArrowLeft' && k !== 'Home' && k !== 'End') return
            ev.preventDefault()
            const next = k === 'Home' ? 0 : k === 'End' ? 1 : idx === 0 ? 1 : 0
            selectTab(next === 0 ? 'capture' : 'ai', false)
            const el = ev.currentTarget.parentNode.children[next]
            if (el && el.focus) el.focus()
          }
          /* D-25: "ask AI about this entry" is already a complete instruction —
             the entry is whichever detail you are typing in. Asking you to
             confirm that, and jumping the page to another tab to ask, made a
             clear intent look like a glitch. So a public entry is sent straight
             away and the result line appears WHERE YOU ASKED; a PRIVATE entry
             still needs consent, but it happens in place too (D-8 stays intact:
             private content never reaches the AI without an explicit act). */
          function askEntry (id, text, isPrivate) {
            setAskNotes(n => (n[id] ? { ...n, [id]: null } : n))
            if (isPrivate) { setAskPending({ entryId: id, text }); return }
            setAskPending(null)
            sendSingle(id, text)
          }
          async function sendSingle (id, text) {
            setAskNotes(n => ({ ...n, [id]: { t: T.taskBusy } }))
            try {
              const full = fulls[id] || await rpc('get', { id })
              await sendToAnalysis(scopePrompt([full], zh
                ? `请基于以下 MemoBox 条目回答：${text}\n`
                : `Answer from the following MemoBox entries: ${text}\n`))
              setAskNotes(n => ({ ...n, [id]: { t: T.taskSent } }))
              setTimeout(() => loadPage('first'), 2500)
            } catch (e) { setAskNotes(n => ({ ...n, [id]: { t: T.error + ': ' + e.message, bad: true } })) }
          }
          React.useEffect(() => {
            if (!scope) { setScopeRows([]); return undefined }
            let alive = true
            setScopeLoading(true)
            ;(async () => {
              try {
                let rows = []
                if (scopeMode === 'sel') {
                  rows = entries.filter(e => selected.includes(e.id))
                } else if (scopeMode === 'filter') {
                  rows = entries.slice()
                } else {
                  const since = new Date(Date.now() - 7 * 864e5).toISOString()
                  rows = (await rpc('list', { since, limit: 200, includePrivate: true })).entries
                }
                if (alive) setScopeRows(rows)
              } catch (e) { if (alive) setErr(T.error + ': ' + e.message) } finally { if (alive) setScopeLoading(false) }
            })()
            return () => { alive = false }
          }, [scope, scopeMode])
          /* One prompt format for both send paths (D-25): the scoped bar and
             the single-entry ask must frame the entries identically, or the
             analysis session would receive two dialects of the same request. */
          function scopePrompt (full, head) {
            const body = full.map(e => [
              `--- ${e.id} · ${e.createdAt}` + (e.private ? ' · [private: included by owner]' : ''),
              e.text || T.attachedOnly,
              e.url ? 'url: ' + e.url : '',
              (e.tags || []).length ? 'tags: ' + e.tags.join(', ') : '',
              (e.attachments || []).length ? 'attachments: ' + e.attachments.map(a => a.name).join(', ') : '',
            ].filter(Boolean).join('\n')).join('\n\n')
            return head + (zh
              ? '\n\n【范围条目全文——仅此范围；不要读取其它条目或数据目录文件】\n'
              : '\n\n[Scoped entries, full text — this is the only scope; do not read other entries or data-dir files]\n')
              + body
              + (zh ? '\n\n结论用 memobox annotate 写回对应条目；不要改动原文。' : '\n\nWrite conclusions back with memobox annotate; do not modify originals.')
          }
          async function confirmScope (included) {
            setScopeLoading(true)
            try {
              const full = await Promise.all(included.map(r => fulls[r.id] || rpc('get', { id: r.id })))
              await sendToAnalysis(scopePrompt(full, scope.text + '\n'))
              setTaskNote(T.taskSent)
              setSelected([])
              setScope(null)
              setTimeout(() => loadPage('first'), 2500)
            } catch (e) { setErr(T.error + ': ' + e.message) } finally { setScopeLoading(false) }
          }
          function startEdit (id) {
            // seed from the FULL entry, never the list row: the row's `text` is
            // a 160-char flattened preview, and saving that back would truncate
            // the real body.
            const f = fulls[id]
            if (!f) return undefined
            setEditId(id)
            setEdit({ text: f.text || '', url: f.url || '', tags: (f.tags || []).join(', '), priv: !!f.private, rm: [] })
          }
          async function saveEdit () {
            try {
              await rpc('update', {
                id: editId, text: edit.text, url: edit.url,
                tags: String(edit.tags).split(/[,，]/).map(s => s.trim()).filter(Boolean),
                private: edit.priv,
                removeAttachments: edit.rm.length ? edit.rm : undefined,
              })
              setEditId(null); setEdit(null)
              await Promise.all([loadPage('first'), reloadFull(editId)])
            } catch (e) { setErr(T.error + ': ' + e.message) }
          }
          async function togglePriv (id, on) {
            try {
              await rpc('update', { id, private: on })
              await Promise.all([loadPage('first'), reloadFull(id)])
            } catch (e) { setErr(T.error + ': ' + e.message) }
          }
          const groups = []
          for (const e of entries) {
            const k = dayKey(e.at)
            const last = groups[groups.length - 1]
            if (last && last.k === k) last.rows.push(e)
            else groups.push({ k, label: dayLabel(e.at), rows: [e] })
          }
          const filters = [['', T.all], ['link', T.onlyLink], ['image', T.onlyImage], ['text', T.onlyText]]
          const tabButton = (idx, id, label, extra) => h('button', {
            key: id, type: 'button', role: 'tab', id: TAB_IDS[idx],
            className: 'mbx-tab' + (tab === id ? ' on' : ''),
            'aria-selected': tab === id ? 'true' : 'false',
            'aria-controls': PANE_IDS[idx],
            tabIndex: tab === id ? 0 : -1,
            title: id === 'ai' && scope && tab !== 'ai' ? T.tabPending : undefined,
            onClick: () => selectTab(id),
            onKeyDown: ev => onTabKey(ev, idx),
          }, label, extra)
          const aiBadge = [
            selected.length ? h('span', { className: 'n', key: 'n' }, '· ' + selected.length) : null,
            // a pending scope must be findable even while you look at the timeline
            scope && tab !== 'ai' ? h('span', { className: 'tip', key: 'tip' }) : null,
          ]
          return h('div', { className: 'mbx' },
            h('style', null, CSS),
            h('div', { className: 'mbx-mast' },
              h('div', null,
                h('div', { className: 'mbx-eyebrow' }, T.eyebrow, h('span', { className: 'ln' })),
                h('h1', { className: 'mbx-title' }, 'MemoBox'),
                st ? h('div', { className: 'mbx-ledger' },
                  h('span', null, h('b', null, st.total), ' ' + T.notes),
                  h('span', { className: 'sep' }, '·'),
                  h('span', null, T.week, ' ', h('b', null, '+' + st.weekAdded)),
                  h('span', { className: 'sep' }, '·'),
                  h('span', null, h('b', null, st.withUrl), ' ' + T.withUrl),
                  h('span', { className: 'sep' }, '·'),
                  h('span', null, h('b', null, st.withImages), ' ' + T.withImages),
                  st.privateCount ? h('span', { className: 'mbx-privcount', title: T.privHint }, LockIcon({ open: false, size: 13 }), T.priv, ' ', h('b', null, st.privateCount)) : null,
                  st.firstAt ? h('span', null, h('span', { className: 'sep' }, '·'), (zh ? '自 ' : 'since ') + st.firstAt.slice(5, 10)) : null,
                  h('span', { className: 'sep' }, '·'),
                  h('span', { className: 'mbx-dir', title: st.dir }, st.dir)) : null),
              h('div', { className: 'mbx-tools' },
                h('span', { className: 'mbx-search' }, SearchIcon(),
                  h('input', { placeholder: T.search, value: query, onChange: ev => setQuery(ev.target.value) })),
                h('button', { className: 'mbx-btn', title: T.refresh, disabled: loading, onClick: () => loadPage('first') }, '⟳'))),
            st && st.broken ? h('div', { className: 'mbx-banner' }, T.broken(st.broken)) : null,
            /* D-24: one card, two modes. Both panes stay MOUNTED and the
               inactive one is just `hidden` — an unmount would throw away the
               draft, the pending images and the latched private seal. */
            h('div', { className: 'mbx-card mbx-deck' },
              h('div', { className: 'mbx-tabs', role: 'tablist', 'aria-label': T.tabList },
                tabButton(0, 'capture', T.tabCapture, null),
                tabButton(1, 'ai', T.tabAi, aiBadge)),
              h('div', {
                className: 'mbx-pane', role: 'tabpanel', hidden: tab !== 'capture',
                id: PANE_IDS[0], 'aria-labelledby': TAB_IDS[0],
              }, h(Compose, { onAdded: () => loadPage('first'), onError: m => setErr(m), tagCloud: cloud, focusToken })),
              h('div', {
                className: 'mbx-pane mbx-panebody', role: 'tabpanel', hidden: tab !== 'ai',
                id: PANE_IDS[1], 'aria-labelledby': TAB_IDS[1],
              },
                h(AiBand, { selected, request, onNote: m => setTaskNote(m), onError: m => setErr(m) }),
                scope ? h(ScopeBar, {
                  scope: { ...scope, selectedCount: selected.length, filterCount: entries.length },
                  mode: scopeMode, setMode: setScopeMode,
                  includePriv, setIncludePriv,
                  rows: scopeRows, loading: scopeLoading,
                  onConfirm: confirmScope, onCancel: () => setScope(null),
                }) : null,
                taskNote ? h('div', { className: 'mbx-note ok' }, taskNote) : null)),
            /* the tag row IS the filter: no separate strip, no search-word hack */
            cloud.length || (st && st.untagged) ? h('div', { className: 'mbx-tagrow' },
              cloud.length ? h('span', { className: 'lbl' }, T.tagSug) : null,
              cloud.slice(0, 24).map(c => TagChip({ tag: c.tag, color: c.color, count: c.count, state: stateOf(c.tag), title: T.tagHint, onClick: cycleTag })),
              st && st.untagged ? h('button', {
                type: 'button', className: 'mbx-pill' + (noTags ? ' on' : ''), title: T.tagHint,
                onClick: () => { setNoTags(v => !v); setTagSel([]); setTagExc([]) },
              }, T.tagUntagged(st.untagged)) : null) : null,
            (tagSel.length || tagExc.length || noTags) ? h('div', { className: 'mbx-tagstate' },
              h('button', { type: 'button', className: 'mbx-pill' + (tagAll ? ' on' : ''), onClick: () => setTagAll(v => !v) }, tagAll ? T.tagAllBtn : T.tagAnyBtn),
              h('span', null, T.tagMatch(matched)),
              h('button', { type: 'button', className: 'mbx-btn mini', onClick: clearTags }, T.tagClear)) : null,
            h('div', { className: 'mbx-filters' },
              filters.map(([k, label]) => h('button', { key: k || 'all', className: 'mbx-pill' + (kind === k ? ' on' : ''), onClick: () => setKind(k) }, label)),
              h('span', { className: 'mbx-count' }, zh ? `显示 ${entries.length} / 匹配 ${matched}` : `${entries.length} / ${matched}`)),
            err ? h('div', { className: 'mbx-banner', role: 'alert', 'aria-live': 'polite' }, err,
              h('button', { className: 'mbx-btn mini', onClick: () => loadPage('first') }, T.retry)) : null,
            h('div', { className: 'mbx-stream' + (loading && !entries.length ? ' busy' : ''), 'aria-busy': loading ? 'true' : 'false' },
              !entries.length && !loading ? h('div', { className: 'mbx-card mbx-empty' },
                h('div', { className: 'type' }, 'M E M O B O X ', h('i', null, '▍')),
                query || kind ? h('div', { className: 'big' }, T.noResult)
                  : h('div', { className: 'big' }, T.emptyHero),
                h('div', { className: 'small' }, T.emptyGo))
                : groups.map(g => h('div', { key: g.k },
                  h('div', { className: 'mbx-day' }, g.label, h('i', null, g.rows.length + ' ' + (zh ? '条' : 'notes')), h('span', { className: 'ln' })),
                  g.rows.map(e => h(Item, {
                    key: e.id,
                    entry: e, open: openId === e.id, full: fulls[e.id], loadingFull: !!loadingFull[e.id],
                    selectedSel: selected.includes(e.id), armed: armedId === e.id,
                    onToggle: () => toggle(e.id),
                    onSelectChange: () => setSelected(s => s.includes(e.id) ? s.filter(x => x !== e.id) : [...s, e.id]),
                    onDelete: del, onTag: cycleTag, tagView,
                    onAsk: (text) => askEntry(e.id, text, !!e.private),
                    askBusy: !ready, ask: askText, setAsk: setAskText,
                    askNote: askNotes[e.id] || null,
                    askPending: askPending && askPending.entryId === e.id ? askPending : null,
                    onAskConfirm: (text) => { setAskPending(null); sendSingle(e.id, text) },
                    onAskCancel: () => setAskPending(null),
                    onImage: (a) => openImage(e, a),
                    editing: editId === e.id, edit, setEdit,
                    onEdit: () => startEdit(e.id), onCancelEdit: () => { setEditId(null); setEdit(null) },
                    onSaveEdit: saveEdit, onTogglePriv: (on) => togglePriv(e.id, on),
                    onReloadFull: () => reloadFull(e.id), onPrefetch: () => prefetch(e.id),
                  }))))),
            entries.length && entries.length < matched ? h('div', { className: 'mbx-morerow' },
              h('button', { className: 'mbx-btn', disabled: loading, onClick: () => loadPage('more') }, T.more)) : null,
            viewer ? h(Lightbox, { list: viewer.list, idx: viewer.idx, onClose: () => setViewer(null), onGo: lbGo }) : null)
        }

        /* ------------------------------- right-bar embedded native chat */
        function FixedChat (props) { return props.renderSlot('conversation.session', { view: 'chat' }) }
        function ChatPanel (props) {
          const session = props.useSession(v => v)
          const conversation = props.useConversation(v => v)
          const active = (conversation && conversation.activeTargets ? conversation.activeTargets.size > 0 : false)
            || (!session.blank && !session.awaitingFirstTurn) || session.running
          const shellPhase = active ? 'active' : session.promptAttempted ? 'engaging' : 'blank'
          const settling = shellPhase === 'blank' && session.openState === 'loading'
          const hero = shellPhase === 'blank' && session.openState === 'open'
          const phase = settling ? 'settling' : hero ? 'hero' : 'active'
          return h('div', { className: 'mbx-chatwrap' },
            props.renderFactorySlot('conversation.content', { variant: 'embedded', phase, hero }, { slots: { views: FixedChat } }))
        }
        function ChatTabBody (props) {
          const { tab } = props.useTabInfo()
          const resource = props.useResource(tab.contentId)
          return h('div', { className: 'mbx-chatwrap' },
            resource.value === undefined ? null
              : h(props.SessionProvider, { session: resource.value.reference }, props.renderSlot('memobox.chat', {})))
        }
        function memoboxResourceProvider (sessionsSvc) {
          return async function * open (address, { signal }) {
            const sid = parseSid(address)
            if (!sid) throw new Error('memobox: bad chat address ' + address)
            let reference
            try { reference = sessionsSvc.retain(sid, { source: CHAT_KIND, signal }) }
            catch { reference = sessionsSvc.retain(sid, { source: 'controllerOperation', signal }) }
            try {
              yield { ok: true, value: { address: { sessionId: sid }, reference } }
              await new Promise((r) => { if (signal.aborted) r(); else signal.addEventListener('abort', () => r(), { once: true }) })
            } finally { reference.release() }
          }
        }

        /* -------------------------------------------------- registrations */
        // Error boundary: a render fault degrades to a retry notice inside the
        // seat instead of blanking the whole slot (host behavior for crashes).
        class Boundary extends React.Component {
          constructor (props) { super(props); this.state = { err: null } }
          static getDerivedStateFromError (err) { return { err } }
          componentDidCatch (err) { console.error('[memobox]', err) }
          render () {
            if (this.state.err) return h('div', { className: 'mbx' },
              h('style', null, CSS),
              h('div', { className: 'mbx-mast' }, h('div', null,
                h('div', { className: 'mbx-eyebrow' }, T.eyebrow),
                h('h1', { className: 'mbx-title' }, 'MemoBox'))),
              h('div', { className: 'mbx-banner', role: 'alert' },
                (zh ? '界面渲染出错：' : 'View render failed: ') + String((this.state.err && this.state.err.message) || this.state.err),
                h('button', { className: 'mbx-btn mini', onClick: () => this.setState({ err: null }) }, T.retry)))
            return this.props.children
          }
        }
        /* Real component calls (D-26): `Compose`/`AiBand`/`ScopeBar`/`Item`/
           `ItemDetail`/`View` used to be invoked as plain functions, so every
           hook inside them actually belonged to the caller — turning a pane
           into conditional rendering would have broken hook order and blanked
           the slot (the v2.3 crash). Now each owns its own hook list. Panes are
           still kept mounted with `hidden`, but that is a product choice
           (draft survival), no longer a correctness constraint. */
        function SafeView () { return h(Boundary, null, h(View, {})) }
        ctx.effect(() => ctx.slots.inject('main', () =>
          ctx.slots.register({ name: 'main', key: CHAT_KIND }, SafeView)), 'memobox: main panel')
        ctx.effect(() => ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register({ name: 'sidebar.panellist', id: CHAT_KIND, order: 20, label: () => T.section }, IconGlyph)), 'memobox: sidebar entry')
        /* No Settings section (D-19, 2026-12-08): the view lives in the main
           panel behind the left-bar entry only. The old v2 fallback is gone —
           if these two registrations ever fail, /note and the memobox tool
           still work, but there is no UI, so keep an eye on them after host
           upgrades (see the regression checklist in the design doc). */
      },
    }
  },
})
