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
          annHead: 'AI 批注',
          add: '收藏', adding: '保存中…',
          placeholder: '写点什么，或拖拽 / 粘贴图片与文件…',
          attach: '附件', attachHint: '拖拽或粘贴图片/文件', search: '搜索收藏 (/)', refresh: '刷新', retry: '重试',
          dropHint: '松手添加到附件', editAddTag: '添加标签，回车确认…', editAttHint: '可拖拽/粘贴附件',
          editUndoRm: '撤销移除', editKeys: 'Ctrl+Enter 保存 · Esc 取消',
          viewList: '单栏时间流', viewGrid: '双栏卡片视图',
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
          tagHint: '左键筛选/取消 · 右键或 Alt+点击排除', tagAllBtn: '全部满足', tagAnyBtn: '任一满足',
          tagClear: '清除筛选', tagMatch: n => '命中 ' + n + ' 条', tagUntagged: n => '未打标 ' + n,
          moreTags: n => '+' + n + ' 更多', infoTitle: '统计与存储信息', clearSearch: '清空搜索',
          allNotes: '全部笔记', sideToggle: '切换标签栏', tagSearch: '筛选标签…', tagOrderHint: '最新在前',
          excludeTag: '排除该标签', unexcludeTag: '取消排除', noTagsMatch: '没有匹配的标签',
          bulkCount: n => '已选 ' + n + ' 条', bulkAi: '交给 AI 分析', bulkClear: '取消选择',
          emptyBtn: '写下第一条', clearAllFilters: '清除全部筛选',
          tagRemove: '从正文里去掉这个标签', tagUse: '用这个标签', tagNewTip: '这是个新标签，确认要新建吗',
          all: '全部', onlyLink: '链接', onlyImage: '图片', onlyText: '文字',
          tabCapture: '写下此刻', tabAi: 'AI 分析', tabList: '记录与 AI 分析', tabPending: '有一条分析范围待确认',
          aiLead: '每次分析都先让你确认范围——不会自己读库。',
          tplLabel: '快捷模板', tplWeekly: '周回顾', tplConnect: '找关联', tplGems: '灵感卡', tplTags: '标签整理',
          customPlaceholder: '向 AI 下达分析指令，如“总结近期关于产品的想法”…', send: '发送',
          aiFootHint: '发送前先确认范围 · 私密条目永不发给 AI',
          taskSent: '已发送到分析会话 · 右栏可查看进度', taskBusy: '发送中…',
          selectedHint: n => `已选 ${n} 条作为分析焦点`,
          reset: '重置会话', resetDone: '已重置，下次分析将新建会话',
          noAgent: '会话服务尚未就绪，稍后重试（记录与浏览不受影响）',
          askPlaceholder: '就这条问 AI…', preview: '图片预览',
          privNoAi: '私密条目不会发送给 AI，如需分析请先点击右上角「私密」解除封存',
          priv: '私密', privHint: '私密条目永不发送给 AI',
          sealTip: '开启后这条只写本机、不进 AI 分析；解除只能在 MemoBox 视图里做',
          addPriv: '存为私密', privLive: '这条只写本机 · 不进 AI',
          edit: '编辑', save: '保存', cancel: '取消', edited: '已编辑',
          collapse: '收起', collapseTip: '点这里收起（或按 Esc）',
          editUrl: '链接', editTags: '标签（逗号分隔）', rmAtt: '移除',
          scopeTitle: '确认分析范围', scopeSel: n => `已选中 ${n} 条`, scopeFilter: n => `当前筛选 ${n} 条`,
          scopeWeek: '最近 7 天',
          scopeOnlyPriv: n => `该范围内仅有 ${n} 条私密条目，不会发送给 AI（如需分析请先解除私密）`,
          willSend: (n, kb, excl) => `将发送 ${n} 条 · 约 ${kb} KB` + (excl ? ` · 已自动排除 ${excl} 条私密` : ''),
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
          annHead: 'AI notes',
          add: 'Save', adding: 'Saving…',
          placeholder: 'Write a note, or drop / paste images & files…',
          attach: 'Attach', attachHint: 'Drop or paste files', search: 'Search notes (/)', refresh: 'Refresh', retry: 'Retry',
          dropHint: 'Drop files to attach', editAddTag: 'Add tag, Enter…', editAttHint: 'Drop or paste files',
          editUndoRm: 'Undo', editKeys: 'Ctrl+Enter save · Esc cancel',
          viewList: 'List view', viewGrid: '2-column grid',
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
          tagHint: 'Click to filter/clear · Right-click or Alt+click to exclude', tagAllBtn: 'match all', tagAnyBtn: 'match any',
          tagClear: 'clear filter', tagMatch: n => n + ' match', tagUntagged: n => 'untagged ' + n,
          moreTags: n => '+' + n + ' more', infoTitle: 'Stats & storage', clearSearch: 'Clear search',
          allNotes: 'All notes', sideToggle: 'Toggle tags sidebar', tagSearch: 'Filter tags…', tagOrderHint: 'Newest first',
          excludeTag: 'Exclude tag', unexcludeTag: 'Clear exclude', noTagsMatch: 'No matching tags',
          bulkCount: n => n + ' selected', bulkAi: 'Analyze with AI', bulkClear: 'Clear',
          emptyBtn: 'Write first note', clearAllFilters: 'Clear all filters',
          tagRemove: 'remove this tag from the text', tagUse: 'use this tag', tagNewTip: 'this would create a new tag',
          all: 'All', onlyLink: 'Links', onlyImage: 'Images', onlyText: 'Text',
          tabCapture: 'Capture', tabAi: 'AI analysis', tabList: 'Capture and analysis', tabPending: 'An analysis scope is waiting for confirmation',
          aiLead: 'Every analysis asks you to confirm its scope first — it never reads the store on its own.',
          tplLabel: 'Templates', tplWeekly: 'Weekly digest', tplConnect: 'Connections', tplGems: 'Gem card', tplTags: 'Tag cleanup',
          customPlaceholder: 'Ask AI to analyze your notes…', send: 'Send',
          aiFootHint: 'Confirm scope before sending · private never sent',
          taskSent: 'Queued to the analysis session · watch the right bar', taskBusy: 'Sending…',
          selectedHint: n => `${n} selected as analysis focus`,
          reset: 'Reset session', resetDone: 'Reset; the next analysis creates a fresh session',
          noAgent: 'Session services are not ready yet — retry shortly (capture and browsing still work)',
          askPlaceholder: 'Ask AI about this note…', preview: 'Image preview',
          privNoAi: 'Private entries cannot be sent to AI — unlock above first to analyze',
          priv: 'Private', privHint: 'Private entries are never sent to AI',
          sealTip: 'While on, the note stays in your local store and out of AI; unlock only from the MemoBox view',
          addPriv: 'Save private', privLive: 'stored locally · never sent',
          edit: 'Edit', save: 'Save', cancel: 'Cancel', edited: 'edited',
          collapse: 'Fold', collapseTip: 'Click to fold (or press Esc)',
          editUrl: 'URL', editTags: 'Tags (comma separated)', rmAtt: 'remove',
          scopeTitle: 'Confirm analysis scope', scopeSel: n => `selected ${n}`, scopeFilter: n => `filtered ${n}`,
          scopeWeek: 'last 7 days',
          scopeOnlyPriv: n => `Only ${n} private entry(ies) in this scope — unlock first to analyze`,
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
.mbx-shell *, .mbx-shell *::before, .mbx-shell *::after { box-sizing: border-box; }
.mbx-shell { --mono: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
  width: 100%; height: 100%; display: flex; justify-content: flex-start; overflow: hidden;
  position: relative; container-type: inline-size;
  color: var(--dsw-alias-label-primary); font-size: 13px; }
/* Left floating tag card (unified with main cards via matching surface/radius
   and tight proximity — NO dividing wall line between tags and notes).
   Collapses smoothly via width/opacity/transform so main content glides LEFT
   and expands to claim the freed space instead of bouncing right. */
.mbx-side { width: 184px; flex: 0 0 184px; height: 100%; overflow: hidden;
  padding: 22px 0 32px 16px; display: flex; flex-direction: column;
  transition: width 220ms cubic-bezier(.22, 1, .36, 1),
              flex-basis 220ms cubic-bezier(.22, 1, .36, 1),
              padding 220ms cubic-bezier(.22, 1, .36, 1),
              opacity 160ms ease,
              transform 220ms cubic-bezier(.22, 1, .36, 1); }
.mbx-sidecard { width: 168px; max-height: 100%; overflow-y: auto; overscroll-behavior: contain;
  scrollbar-width: none; -ms-overflow-style: none;
  padding: 10px 8px; display: flex; flex-direction: column; gap: 4px;
  background: var(--dsw-alias-bg-layer-1);
  border: 0.5px solid color-mix(in srgb, var(--dsw-alias-border-l2) 80%, transparent);
  border-radius: var(--dsw-radius-xl);
  box-shadow: 0 1px 4px color-mix(in srgb, var(--dsw-alias-label-primary) 4%, transparent); }
.mbx-sidecard::-webkit-scrollbar { width: 0; height: 0; display: none; }
.mbx-shell.side-collapsed .mbx-side { width: 0; flex-basis: 0; padding-left: 0; padding-right: 0;
  opacity: 0; transform: translateX(-14px); pointer-events: none; }
.mbx-side-backdrop { display: none; }
.mbx-side-nav { display: flex; flex-direction: column; gap: 2px; }
.mbx-sitem { width: 100%; height: 30px; padding: 0 8px; border: none; border-radius: var(--dsw-radius-md);
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
  font: inherit; font-size: 12.5px; font-weight: 500; color: var(--dsw-alias-label-secondary);
  background: transparent; cursor: pointer; text-align: left;
  transition: background-color 120ms ease, color 120ms ease; }
.mbx-sitem:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.mbx-sitem.on { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent);
  color: var(--dsw-alias-brand-primary); font-weight: 600; }
.mbx-sitem .scnt { font-family: var(--mono); font-size: 11px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.mbx-sitem.on .scnt { color: var(--dsw-alias-brand-primary); }
.mbx-sdiv { height: 0; border-top: 0.5px solid color-mix(in srgb, var(--dsw-alias-border-l2) 65%, transparent); margin: 6px 4px; }
.mbx-shead { display: flex; align-items: baseline; justify-content: space-between; gap: 4px; padding: 2px 8px 4px; }
.mbx-shead-t { font-size: 11.5px; font-weight: 600; color: var(--dsw-alias-label-tertiary); }
.mbx-shead-sub { font-size: 10px; color: var(--dsw-alias-label-tertiary); opacity: .75; }
.mbx-ssearch { position: relative; display: flex; align-items: center; margin: 2px 2px 6px; }
.mbx-ssearch input { width: 100%; height: 27px; padding: 0 22px 0 8px; font: inherit; font-size: 12px;
  color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1);
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); }
.mbx-ssearch input:focus { outline: none; border-color: var(--dsw-alias-brand-primary); }
.mbx-slist { display: flex; flex-direction: column; gap: 2px; }
.mbx-srow { position: relative; display: flex; align-items: center; height: 30px; border-radius: var(--dsw-radius-md);
  border: 1px solid transparent; background: transparent;
  transition: background-color 130ms ease, border-color 130ms ease, box-shadow 130ms ease; }
.mbx-srow:hover { background: color-mix(in srgb, var(--tg, var(--dsw-alias-brand-primary)) 10%, transparent); }
.mbx-srow.on {
  background: color-mix(in srgb, var(--tg, var(--dsw-alias-brand-primary)) 20%, var(--dsw-alias-bg-base));
  border-color: var(--tg, var(--dsw-alias-brand-primary));
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--tg, var(--dsw-alias-brand-primary)) 14%, transparent); }
.mbx-srow.on:hover {
  background: color-mix(in srgb, var(--tg, var(--dsw-alias-brand-primary)) 26%, var(--dsw-alias-bg-base)); }
.mbx-srow.off { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l2); }
.mbx-smain { flex: 1; min-width: 0; height: 100%; padding: 0 24px 0 8px; border: none; background: transparent;
  display: flex; align-items: center; gap: 7px; font: inherit; font-size: 12.5px; font-weight: 500;
  color: var(--dsw-alias-label-primary); cursor: pointer; text-align: left; }
.mbx-smain:focus-visible { outline: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); outline-offset: -2px; border-radius: var(--dsw-radius-md); }
.mbx-srow.on .mbx-smain { font-weight: 600; }
.mbx-srow.off .mbx-smain { color: var(--dsw-alias-label-tertiary); font-weight: 400; }
.mbx-smain .dot { width: 7px; height: 7px; flex: 0 0 7px; border-radius: 50%; background: var(--tg, var(--dsw-alias-label-tertiary)); }
.mbx-smain .sym { display: inline-flex; align-items: center; justify-content: center; width: 12px; flex: 0 0 12px; }
.mbx-srow.on .mbx-smain .sym { color: color-mix(in srgb, var(--tg, var(--dsw-alias-brand-primary)) 82%, var(--dsw-alias-label-primary)); }
.mbx-srow.off .mbx-smain .sym { color: var(--dsw-alias-label-secondary); }
.mbx-sname { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mbx-scnt { position: absolute; right: 8px; pointer-events: none; font-family: var(--mono); font-size: 11px;
  color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; transition: opacity 110ms ease; }
.mbx-sexcl { position: absolute; right: 3px; width: 22px; height: 22px; padding: 0; border: none; border-radius: var(--dsw-radius-sm);
  display: inline-flex; align-items: center; justify-content: center; background: transparent;
  color: var(--dsw-alias-label-tertiary); cursor: pointer; opacity: 0; pointer-events: none;
  transition: opacity 110ms ease, color 110ms ease, background-color 110ms ease; }
.mbx-sexcl:hover { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent); }
.mbx-srow.off .mbx-sexcl { color: var(--dsw-alias-label-secondary); }
.mbx-srow:hover .mbx-scnt, .mbx-srow.off .mbx-scnt, .mbx-srow:has(:focus-visible) .mbx-scnt { opacity: 0; }
.mbx-srow:hover .mbx-sexcl, .mbx-srow.off .mbx-sexcl, .mbx-srow:has(:focus-visible) .mbx-sexcl { opacity: 1; pointer-events: auto; }
.mbx-sempty { padding: 12px 8px; font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.mbx-sidebtn { position: relative; }
.mbx-sidebtn .bdot { position: absolute; top: 4px; right: 4px; width: 6px; height: 6px; border-radius: 50%;
  background: var(--dsw-alias-brand-primary); }
.mbx { --inset: clamp(16px, 2.2vw, 24px);
  flex: 1 1 auto; min-width: 0; width: 100%; max-width: 860px; height: 100%; box-sizing: border-box;
  margin: 0;
  overflow-y: auto; overscroll-behavior: contain;
  scrollbar-width: none; -ms-overflow-style: none;
  padding: 22px var(--inset) 64px 16px; display: flex; flex-direction: column; gap: 16px;
  color: var(--dsw-alias-label-primary); font-size: 13px;
  transition: max-width 220ms cubic-bezier(.22, 1, .36, 1), padding-left 220ms cubic-bezier(.22, 1, .36, 1); }
.mbx-shell.side-collapsed .mbx { max-width: 1044px; padding-left: var(--inset); }
.mbx::-webkit-scrollbar { width: 0; height: 0; display: none; }
.mbx-mast { display: flex; flex-direction: column; gap: 6px; }
.mbx-mast-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 16px; }
.mbx-mast-l { display: inline-flex; align-items: center; gap: 8px; }
.mbx-title { margin: 0; font-size: 20px; font-weight: 600; line-height: 28px; letter-spacing: -0.01em; }
.mbx-total { font-family: var(--mono); font-size: 11.5px; color: var(--dsw-alias-label-tertiary);
  background: var(--dsw-alias-bg-layer-2); padding: 2px 8px; border-radius: 999px; font-variant-numeric: tabular-nums; }
.mbx-popwrap { position: relative; display: inline-flex; align-items: center; }
.mbx-iconbtn { width: 26px; height: 26px; padding: 0; display: inline-flex; align-items: center; justify-content: center;
  border-radius: 50%; border: 0.5px solid transparent; background: transparent;
  color: var(--dsw-alias-label-tertiary); cursor: pointer; transition: color 120ms ease, background-color 120ms ease, border-color 120ms ease; }
.mbx-iconbtn:hover, .mbx-iconbtn.on { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l2); }
.mbx-iconbtn:focus-visible { outline: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); outline-offset: 1px; }
.mbx-pop { position: absolute; top: calc(100% + 6px); left: 0; z-index: 30;
  background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-lg); padding: 12px 14px;
  box-shadow: 0 8px 24px color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent);
  animation: mbx-pop-in 160ms cubic-bezier(.22, 1, .36, 1); }
.mbx-infopop { min-width: 268px; max-width: min(360px, 84vw); display: flex; flex-direction: column; gap: 10px; }
.mbx-infogrid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.mbx-statbox { display: flex; flex-direction: column; gap: 2px; padding: 6px 8px; border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-2); }
.mbx-statbox b { font-family: var(--mono); font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; }
.mbx-statbox span { font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.mbx-statbox.priv b { color: var(--dsw-alias-state-warn-primary); }
.mbx-infodir { font-size: 11px; color: var(--dsw-alias-label-tertiary); display: flex; flex-direction: column; gap: 3px;
  padding-top: 8px; border-top: 0.5px solid var(--dsw-alias-border-l2); }
.mbx-infodir code { font-family: var(--mono); font-size: 11px; color: var(--dsw-alias-label-secondary); word-break: break-all; user-select: all; }
.mbx-morepop { width: min(320px, 80vw); display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 12px; }
.mbx-tools { display: flex; align-items: center; gap: 8px; flex: 0 1 auto; }
.mbx-search { position: relative; display: inline-flex; align-items: center; }
.mbx-search > svg { position: absolute; left: 9px; pointer-events: none; color: var(--dsw-alias-label-tertiary); }
.mbx-search input { width: 220px; height: 30px; box-sizing: border-box; padding: 0 26px 0 30px; font: inherit; font-size: 13px;
  color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md); transition: border-color 120ms ease; }
.mbx-search input:focus { outline: none; border-color: var(--dsw-alias-brand-primary); }
.mbx-search-x { position: absolute; right: 5px; width: 20px; height: 20px; padding: 0; border: none; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center; background: transparent;
  color: var(--dsw-alias-label-tertiary); cursor: pointer; transition: color 120ms ease, background-color 120ms ease; }
.mbx-search-x:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
.mbx-btn { height: 30px; box-sizing: border-box; padding: 0 12px; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  font: inherit; font-size: 13px; color: var(--dsw-alias-label-primary); background: transparent;
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease; }
.mbx-btn.icon { width: 30px; padding: 0; }
.mbx-btn:hover { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l3); }
.mbx-btn:focus-visible { outline: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); outline-offset: 1px; }
.mbx-btn:disabled { opacity: .45; cursor: default; }
/* Primary fill is brand-primary, which INVERTS per theme (near-black in light,
   near-white in dark): the ink must invert with it, so it is bg-base. */
.mbx-btn.primary { background: var(--dsw-alias-brand-primary); border-color: transparent; color: var(--dsw-alias-bg-base); }
.mbx-btn.primary:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 88%, var(--dsw-alias-bg-base)); }
.mbx-btn.mini { height: 26px; padding: 0 10px; font-size: 12px; border-radius: var(--dsw-radius-sm); }
.mbx-ledger { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px;
  font-family: var(--mono); font-size: 11.5px; color: var(--dsw-alias-label-tertiary); }
.mbx-ledger b { font-weight: 600; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.mbx-ledger .sep { color: color-mix(in srgb, var(--dsw-alias-border-l2) 70%, transparent); }
.mbx-ledger .mbx-dir { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 280px; }
.mbx-tagrow { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.mbx-card { background: var(--dsw-alias-bg-layer-1);
  border: 0.5px solid color-mix(in srgb, var(--dsw-alias-border-l2) 82%, transparent);
  border-radius: var(--dsw-radius-xl); }
/* One card, two modes (D-24): capture and analysis share one card and a twin
   two-zone skeleton (frameless composer top + tinted .mbx-row-end footer) so
   switching tabs has zero height or layout jump.
   min-height + flex: 0 0 auto keeps the deck from collapsing when ScopeBar opens. */
.mbx-deck { padding: 0; display: flex; flex-direction: column; min-height: 166px; flex: 0 0 auto;
  box-shadow: 0 1px 4px color-mix(in srgb, var(--dsw-alias-label-primary) 4%, transparent); }
.mbx-tabs { display: flex; align-items: flex-end; gap: 4px; padding: 6px 10px 0;
  border-bottom: 0.5px solid color-mix(in srgb, var(--dsw-alias-border-l2) 80%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 65%, transparent);
  border-radius: calc(var(--dsw-radius-xl) - 0.5px) calc(var(--dsw-radius-xl) - 0.5px) 0 0; }
.mbx-tab { height: 32px; margin-bottom: -0.5px; padding: 0 13px; display: inline-flex; align-items: center; gap: 6px;
  font: inherit; font-size: 12.5px; font-weight: 500;
  color: var(--dsw-alias-label-secondary); background: transparent; cursor: pointer;
  border: 0.5px solid transparent; border-bottom: none;
  border-radius: var(--dsw-radius-lg) var(--dsw-radius-lg) 0 0;
  transition: color 120ms ease, background-color 120ms ease; }
.mbx-tab:hover { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 65%, transparent); }
.mbx-tab.on, .mbx-tab.on:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1);
  border-color: color-mix(in srgb, var(--dsw-alias-border-l2) 82%, transparent); }
.mbx-tab:focus-visible { outline: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); outline-offset: -2px; }
.mbx-tab .n { font-family: var(--mono); font-size: 11px; color: var(--dsw-alias-brand-primary); font-variant-numeric: tabular-nums; }
.mbx-tab .tip { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-brand-primary); }
.mbx-pane { min-width: 0; flex: 1 1 auto; display: flex; flex-direction: column; }
.mbx-pane[hidden] { display: none; }
.mbx-pane.has-ext .mbx-row-end { border-radius: 0; }
.mbx-pane-ext { display: flex; flex-direction: column; gap: 8px; padding: 10px 14px 12px;
  border-top: 0.5px solid color-mix(in srgb, var(--dsw-alias-border-l2) 75%, transparent); }
.mbx-compose { padding: 0; position: relative; flex: 1 1 auto; display: flex; flex-direction: column; }
/* the deck has a min-height so switching tabs never jumps the timeline;
   the action row therefore pins to the bottom instead of floating mid-card */
.mbx-compose .mbx-row-end { margin-top: auto; }
.mbx-compose textarea { display: block; width: 100%; box-sizing: border-box; min-height: 54px; max-height: 220px; resize: vertical;
  font-family: inherit; font-size: 14px; line-height: 22.5px; color: var(--dsw-alias-label-primary);
  background: transparent; border: none; padding: 12px 16px 6px;
  white-space: pre-wrap; word-break: break-word;
  caret-color: var(--dsw-alias-brand-primary); }
.mbx-compose textarea:focus { outline: none; }
.mbx-compose textarea::placeholder { color: var(--dsw-alias-label-tertiary); transition: color 120ms ease; }
.mbx-compose textarea:focus::placeholder { color: color-mix(in srgb, var(--dsw-alias-label-tertiary) 60%, transparent); }
.mbx-compose .mbx-chips { padding: 0 16px 4px; }
.mbx-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.mbx-chips img { width: 52px; height: 52px; object-fit: cover; border-radius: var(--dsw-radius-md); border: 0.5px solid var(--dsw-alias-border-l3); }
.mbx-chip-x { position: relative; display: inline-flex; }
.mbx-chip-x button { position: absolute; top: -6px; right: -6px; width: 18px; height: 18px; border-radius: 50%; border: none;
  background: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-bg-base); font-size: 11px; line-height: 18px; cursor: pointer; padding: 0; }
.mbx-row-end { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 8px;
  padding: 10px 14px; border-top: 0.5px solid color-mix(in srgb, var(--dsw-alias-border-l2) 75%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 40%, transparent);
  border-radius: 0 0 calc(var(--dsw-radius-xl) - 0.5px) calc(var(--dsw-radius-xl) - 0.5px); }
.mbx-warn { font-size: 12px; color: var(--dsw-alias-state-warn-primary); }
.mbx-hint { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.mbx-hint.live { color: var(--dsw-alias-state-warn-primary); font-size: 12px; }
.mbx-hintbtn { border: none; background: transparent; padding: 0; font: inherit; font-size: inherit;
  color: var(--dsw-alias-label-secondary); cursor: pointer; text-decoration: underline;
  text-decoration-color: color-mix(in srgb, var(--dsw-alias-label-tertiary) 45%, transparent);
  text-underline-offset: 2px; transition: color 120ms ease, text-decoration-color 120ms ease; }
.mbx-hintbtn:hover { color: var(--dsw-alias-brand-primary); text-decoration-color: var(--dsw-alias-brand-primary); }
.mbx-hintbtn:disabled { opacity: .45; cursor: default; }
.mbx-privcount { display: inline-flex; align-items: center; gap: 4px; color: var(--dsw-alias-state-warn-primary); }
.mbx-privcount svg { display: block; }
.mbx-privcount b { color: inherit; font-weight: 600; }
.mbx-hint code, .mbx-row-end code { font-family: var(--mono); font-size: 11px; color: var(--dsw-alias-label-secondary);
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm); padding: 1px 5px; }
.mbx-ai { flex: 1 1 auto; display: flex; flex-direction: column; }
.mbx-ai textarea { display: block; width: 100%; box-sizing: border-box; min-height: 40px; max-height: 180px; resize: vertical;
  font-family: inherit; font-size: 14px; line-height: 22.5px; color: var(--dsw-alias-label-primary);
  background: transparent; border: none; padding: 12px 16px 4px;
  white-space: pre-wrap; word-break: break-word; caret-color: var(--dsw-alias-brand-primary); }
.mbx-ai textarea:focus { outline: none; }
.mbx-ai textarea::placeholder { color: var(--dsw-alias-label-tertiary); transition: color 120ms ease; }
.mbx-ai textarea:focus::placeholder { color: color-mix(in srgb, var(--dsw-alias-label-tertiary) 60%, transparent); }
.mbx-tpls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 2px 16px 8px; }
.mbx-tpls .lbl { font-size: 11.5px; color: var(--dsw-alias-label-tertiary); }
.mbx-btn.mbx-tpl { height: 24px; padding: 0 10px; border-radius: 999px; font-size: 12px;
  color: var(--dsw-alias-label-secondary); background: transparent; }
.mbx-btn.mbx-tpl:hover { color: var(--dsw-alias-label-primary); }
.mbx-ai .mbx-row-end { margin-top: auto; }
.mbx-ai-line { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.mbx-ai-label { font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-secondary); }
.mbx-note { font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
.mbx-note.ok { color: var(--dsw-alias-state-success-primary); }
.mbx-note.warn { color: var(--dsw-alias-state-warn-primary); }
.mbx-scope { padding: 12px 14px; display: flex; flex-direction: column; gap: 10px;
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 40%, var(--dsw-alias-border-l2));
  animation: mbx-enter 180ms cubic-bezier(.22, 1, .36, 1); }
/* One private language everywhere: a pill that LATCHES, whose padlock draws
   open or closed, so state never depends on colour alone. */
.mbx-seal { height: 30px; padding: 0 11px; display: inline-flex; align-items: center; gap: 5px;
  font: inherit; font-size: 12px; font-weight: 500;
  color: var(--dsw-alias-label-secondary); background: transparent;
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 999px; cursor: pointer;
  transition: color 140ms ease, border-color 140ms ease, background-color 140ms ease; }
.mbx-seal:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l3); background: var(--dsw-alias-bg-layer-2); }
.mbx-seal:focus-visible { outline: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); outline-offset: 1px; }
.mbx-seal:disabled { opacity: .45; cursor: default; }
.mbx-seal.on { color: var(--dsw-alias-state-warn-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 55%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 13%, transparent); }
.mbx-seal.mini { height: 26px; padding: 0 9px; font-size: 12px; gap: 4px; }
.mbx-seal.mini svg { width: 12px; height: 12px; }
.mbx-seal svg { display: block; }
/* while private mode is latched, the capture pane itself reads as sealed: the
   card border belongs to the shared deck, so the accent moves inside —
   a 2px left colour band plus a warm wash. */
.mbx-compose.priv { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 6%, transparent); }
.mbx-compose.priv::before { content: ''; position: absolute; left: 0; top: 14px; bottom: 14px; width: 2px;
  border-radius: 2px; background: var(--dsw-alias-state-warn-primary); }
.mbx-compose.drop { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent); }
.mbx-dropmask { position: absolute; inset: 6px; z-index: 5; pointer-events: none;
  display: flex; align-items: center; justify-content: center;
  border: 1.5px dashed var(--dsw-alias-brand-primary); border-radius: var(--dsw-radius-lg);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 76%, transparent); backdrop-filter: blur(2px);
  font-size: 13px; font-weight: 600; color: var(--dsw-alias-brand-primary); }
.mbx-priv { font-size: 11.5px; font-weight: 500; gap: 4px; color: var(--dsw-alias-state-warn-primary);
  border: 0.5px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent);
  border-radius: 999px; padding: 0 8px; height: 20px; display: inline-flex; align-items: center; }
.mbx-priv svg { display: block; }
.mbx-edited { font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.mbx-edit { gap: 10px; position: relative; }
.mbx-edit.drop { border-radius: var(--dsw-radius-lg); }
.mbx-edit-text { width: 100%; box-sizing: border-box; resize: vertical; min-height: 72px;
  font-family: inherit; font-size: 14px; line-height: 22.5px; color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-2); border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); padding: 10px 12px; }
.mbx-edit-text:focus, .mbx-edit .mbx-ask input:focus { outline: none; border-color: var(--dsw-alias-brand-primary); }
.mbx-edit .mbx-ask input { background: var(--dsw-alias-bg-layer-2); }
.mbx-edit-tags { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 6px 8px;
  background: var(--dsw-alias-bg-layer-2); border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); }
.mbx-edit-tags:focus-within { border-color: var(--dsw-alias-brand-primary); }
.mbx-edit-tags input { flex: 1; min-width: 110px; height: 24px; padding: 0 4px; border: none; background: transparent;
  font: inherit; font-size: 12.5px; color: var(--dsw-alias-label-primary); }
.mbx-edit-tags input:focus { outline: none; }
.mbx-edit-sugs { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.mbx-edit-hint { margin-left: auto; font-family: var(--mono); font-size: 10.5px; color: var(--dsw-alias-label-tertiary); }
.mbx-chip-x.removed { opacity: .45; }
.mbx-rm { font-size: 11px; color: var(--dsw-alias-state-error-primary); align-self: center; cursor: pointer; border: none; background: transparent; padding: 0 4px; text-decoration: underline; }
.mbx-banner { display: flex; gap: 10px; align-items: center; font-size: 12.5px; color: var(--dsw-alias-state-error-primary);
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg); padding: 8px 12px; background: var(--dsw-alias-bg-layer-1); }
/* Unified filter toolbar: sliding segmented kind control + active tags + view switch */
.mbx-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; }
.mbx-seg { position: relative; display: inline-flex; align-items: center; padding: 2px; gap: 2px; border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2); border: 0.5px solid color-mix(in srgb, var(--dsw-alias-border-l2) 75%, transparent); }
.mbx-seg-ind { position: absolute; top: 2px; bottom: 2px; left: 0; opacity: 0; border-radius: 999px; pointer-events: none; z-index: 0;
  transform-origin: 0 50%; will-change: transform;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, var(--dsw-alias-bg-layer-1));
  box-shadow: 0 1px 4px color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent); }
.mbx-seg button { position: relative; z-index: 1; height: 24px; padding: 0 11px; border: none; border-radius: 999px; background: transparent;
  font: inherit; font-size: 12px; font-weight: 500; color: var(--dsw-alias-label-secondary); cursor: pointer;
  transition: color 180ms ease; }
.mbx-seg button:hover { color: var(--dsw-alias-label-primary); }
.mbx-seg button.on { color: var(--dsw-alias-brand-primary); font-weight: 600; }
.mbx-vdiv { width: 1px; height: 16px; background: var(--dsw-alias-border-l2); flex: 0 0 1px; }
.mbx-pill { height: 26px; padding: 0 10px; display: inline-flex; align-items: center; gap: 4px; border-radius: 999px;
  font: inherit; font-size: 12px; color: var(--dsw-alias-label-secondary); background: transparent;
  border: 0.5px solid var(--dsw-alias-border-l2); cursor: pointer; transition: all 120ms ease; }
.mbx-pill:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l3); background: var(--dsw-alias-bg-layer-1); }
.mbx-pill.on { color: var(--dsw-alias-brand-primary); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 50%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); font-weight: 500; }
.mbx-count { margin-left: auto; font-family: var(--mono); font-size: 11.5px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; white-space: nowrap; }
.mbx-bulk { position: sticky; bottom: 16px; align-self: center; z-index: 20;
  display: inline-flex; align-items: center; gap: 10px; padding: 7px 10px 7px 14px; border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 88%, transparent); backdrop-filter: blur(12px);
  border: 0.5px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, var(--dsw-alias-border-l3));
  box-shadow: 0 8px 24px color-mix(in srgb, var(--dsw-alias-label-primary) 14%, transparent);
  animation: mbx-bulk-in 200ms cubic-bezier(.22, 1, .36, 1); }
.mbx-bulk-n { font-size: 12.5px; font-weight: 600; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; white-space: nowrap; }
.mbx-bulk .mbx-btn { height: 28px; border-radius: 999px; font-size: 12px; padding: 0 12px; }
.mbx-stream { display: flex; flex-direction: column; transition: opacity 140ms ease; }
.mbx-stream.busy { opacity: .55; }
.mbx-stream.switching { opacity: .72; }
@keyframes mbx-enter { from { opacity: 0; transform: translate3d(0, 6px, 0); } to { opacity: 1; transform: none; } }
@keyframes mbx-detail-in { from { opacity: 0; transform: translate3d(0, 4px, 0); } to { opacity: 1; transform: none; } }
@keyframes mbx-pop-in { from { opacity: 0; transform: translate3d(0, -4px, 0) scale(.97); } to { opacity: 1; transform: none; } }
@keyframes mbx-bulk-in { from { opacity: 0; transform: translate3d(0, 10px, 0) scale(.97); } to { opacity: 1; transform: none; } }
.mbx-group-items { display: flex; flex-direction: column; }
.mbx-stream.grid .mbx-group-items { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; align-items: start; }
.mbx-stream.grid .mbx-item { padding: 0; }
.mbx-stream.grid .mbx-item.open { grid-column: 1 / -1; }
.mbx-viewseg { margin-left: auto; display: inline-flex; align-items: center; padding: 2px; gap: 2px; border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-2); border: 0.5px solid color-mix(in srgb, var(--dsw-alias-border-l2) 70%, transparent); }
.mbx-count + .mbx-viewseg { margin-left: 0; }
.mbx-viewseg button { width: 26px; height: 22px; padding: 0; border: none; border-radius: calc(var(--dsw-radius-md) - 2px);
  display: inline-flex; align-items: center; justify-content: center; background: transparent;
  color: var(--dsw-alias-label-tertiary); cursor: pointer; transition: color 140ms ease, background-color 140ms ease, box-shadow 140ms ease; }
.mbx-viewseg button:hover { color: var(--dsw-alias-label-primary); }
.mbx-viewseg button.on {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 20%, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-brand-primary);
  box-shadow: 0 1px 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 15%, transparent); }
.mbx-day { position: sticky; top: 0; z-index: 3; display: flex; align-items: center; gap: 8px;
  padding: 16px 2px 8px; font-size: 12px; font-weight: 600;
  color: var(--dsw-alias-label-secondary); background: linear-gradient(var(--dsw-alias-bg-base) 78%, transparent); }
.mbx-day i { font-style: normal; font-family: var(--mono); font-size: 11px; font-weight: 400; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.mbx-day .ln { flex: 1; height: 0; border-top: 0.5px solid color-mix(in srgb, var(--dsw-alias-border-l2) 70%, transparent); }
.mbx-item { position: relative; padding: 0 0 12px; }
.mbx-cardbody { position: relative; min-width: 0; background: var(--dsw-alias-bg-layer-1);
  border: 0.5px solid color-mix(in srgb, var(--dsw-alias-border-l2) 80%, transparent);
  border-radius: var(--dsw-radius-xl); padding: 14px 16px; contain: layout style;
  cursor: pointer; transition: border-color 140ms ease, box-shadow 140ms ease, background-color 140ms ease; }
.mbx-item:hover .mbx-cardbody {
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, var(--dsw-alias-border-l3));
  box-shadow: 0 2px 10px color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent); }
.mbx-item.open .mbx-cardbody {
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 48%, var(--dsw-alias-border-l2));
  box-shadow: 0 3px 14px color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); }
.mbx-cardbody:focus-visible { outline: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); outline-offset: 1px; }
/* Card header strip: time, type dot, private/edited badges on the left;
   clean in-card action buttons on the right. Serves as fold handle when open. */
.mbx-cardhead { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; min-height: 26px; }
.mbx-cardhead-l { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
/* Cross-fade slot: shows a quiet 7px kind dot at rest, morphs smoothly into the
   checkbox on hover/focus/selection with zero layout shift. */
.mbx-lead { position: relative; width: 16px; height: 16px; flex: 0 0 16px; display: inline-flex; align-items: center; justify-content: center; }
.mbx-kdot { width: 7px; height: 7px; border-radius: 50%; background: var(--dsw-alias-border-l3); transition: opacity 120ms ease, transform 120ms ease; }
.mbx-item.k-link .mbx-kdot { background: var(--dsw-alias-brand-primary); }
.mbx-item.k-image .mbx-kdot { background: var(--dsw-alias-state-success-primary); }
.mbx-lead .mbx-ck { position: absolute; inset: 0; margin: auto; opacity: 0; transition: opacity 120ms ease; }
.mbx-item:hover .mbx-kdot, .mbx-item.open .mbx-kdot, .mbx-item.sel .mbx-kdot, .mbx-stream.selecting .mbx-kdot, .mbx-lead:focus-within .mbx-kdot { opacity: 0; transform: scale(.7); }
.mbx-item:hover .mbx-lead .mbx-ck, .mbx-item.open .mbx-lead .mbx-ck, .mbx-item.sel .mbx-lead .mbx-ck, .mbx-stream.selecting .mbx-lead .mbx-ck, .mbx-lead:focus-within .mbx-ck { opacity: 1; }
.mbx-item.sel .mbx-cardbody { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, var(--dsw-alias-border-l2));
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 4%, var(--dsw-alias-bg-layer-1)); }
.mbx-time { font-family: var(--mono); font-size: 11.5px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.mbx-cardacts { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; flex: 0 0 auto;
  opacity: 0; transition: opacity 140ms ease; }
.mbx-item:hover .mbx-cardacts, .mbx-item.open .mbx-cardacts, .mbx-cardacts:focus-within, .mbx-cardacts.armed { opacity: 1; }
.mbx-actbtn { height: 26px; padding: 0 9px; display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  font: inherit; font-size: 12px; color: var(--dsw-alias-label-secondary);
  background: transparent; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 999px; cursor: pointer;
  transition: color 120ms ease, border-color 120ms ease, background-color 120ms ease; }
.mbx-actbtn.icon { width: 26px; padding: 0; }
.mbx-actbtn:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l3); background: var(--dsw-alias-bg-layer-2); }
.mbx-actbtn:focus-visible { outline: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); outline-offset: 1px; }
.mbx-actbtn.danger:hover { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 55%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); }
.mbx-actbtn.armed { width: auto; padding: 0 10px; white-space: nowrap;
  color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); font-weight: 500; }
/* collapsed row = a crisp 2-line preview; expanded card renders full body once */
.mbx-preview { font-family: inherit; font-size: 14px; line-height: 22px; white-space: pre-wrap; word-break: break-word;
  color: color-mix(in srgb, var(--dsw-alias-label-primary) 90%, var(--dsw-alias-label-secondary));
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.mbx-item:hover .mbx-preview { color: var(--dsw-alias-label-primary); }
.mbx-meta { display: flex; flex-wrap: wrap; gap: 6px 8px; align-items: center; margin-top: 10px;
  font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.mbx-item.open .mbx-cardhead { cursor: pointer; }
.mbx-ck { width: 15px; height: 15px; accent-color: var(--dsw-alias-brand-primary); cursor: pointer; margin: 0; }
.mbx-annb { margin-left: auto; font-family: var(--mono); font-size: 11px; color: var(--dsw-alias-brand-primary); }
/* a recognised hash-token gets a coloured pill painted BEHIND the native
   textarea text: the mirror renders the same glyphs transparently, so the
   IME composition, the caret and the selection all stay 100% native. */
.mbx-inputwrap { position: relative; }
/* the textarea must wrap exactly like the mirror: a visible scrollbar would
   steal ~10px of content width and shift every line, so keep it hidden here */
.mbx-compose textarea { scrollbar-width: none; -ms-overflow-style: none; }
.mbx-compose textarea::-webkit-scrollbar { width: 0; height: 0; display: none; }
.mbx-mirror { position: absolute; inset: 0; overflow: hidden; pointer-events: none;
  font-family: inherit; font-size: 14px; line-height: 22.5px; padding: 12px 16px 6px;
  white-space: pre-wrap; word-break: break-word; color: transparent; }
.mbx-mirror mark { color: transparent; background: color-mix(in srgb, var(--hl, var(--dsw-alias-state-success-primary)) 22%, transparent);
  border-radius: 4px; box-shadow: 0 0 0 1px color-mix(in srgb, var(--hl, var(--dsw-alias-state-success-primary)) 45%, transparent); }
.mbx-compose textarea { position: relative; z-index: 1; }
/* Each tag keeps one colour forever (assigned by the Host, stored in meta
   tagPrefs.colors). Apple HIG / Material 3 inspired 3-state dopamine chips:
   - default: clean transparent pill + soft tinted hairline + vivid 7px dot
   - .on (include): bright pure-hue pastel tint (mixed with bg-base, NEVER dark)
     + vivid 1.5px border + soft dopamine halo + crisp check icon
   - .off (exclude): calm frosted neutral surface + SF-style minus-circle icon
     + muted text (desaturated "silenced" look, no harsh red or strikethrough) */
.mbx-tag { display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 10px; border-radius: 999px;
  font: inherit; font-size: 12px; font-weight: 500; line-height: 1; cursor: pointer;
  border: 1px solid color-mix(in srgb, var(--tg, var(--dsw-alias-border-l2)) 38%, var(--dsw-alias-border-l2));
  background: transparent;
  color: var(--dsw-alias-label-primary);
  transition: color 140ms ease, border-color 140ms ease, background-color 140ms ease, box-shadow 140ms ease, transform 120ms ease; }
.mbx-tag .dot { width: 7px; height: 7px; flex: 0 0 7px; border-radius: 50%;
  background: var(--tg, var(--dsw-alias-label-tertiary)); }
.mbx-tag .sym { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; }
.mbx-tag .tlabel { line-height: 1; }
.mbx-tag:hover { border-color: color-mix(in srgb, var(--tg, var(--dsw-alias-brand-primary)) 75%, var(--dsw-alias-border-l2));
  background: color-mix(in srgb, var(--tg, var(--dsw-alias-brand-primary)) 10%, var(--dsw-alias-bg-base)); }
.mbx-tag.on {
  background: color-mix(in srgb, var(--tg, var(--dsw-alias-brand-primary)) 22%, var(--dsw-alias-bg-base));
  border: 1.5px solid var(--tg, var(--dsw-alias-brand-primary));
  padding: 0 9.5px;
  color: var(--dsw-alias-label-primary); font-weight: 600;
  box-shadow: 0 0 0 2.5px color-mix(in srgb, var(--tg, var(--dsw-alias-brand-primary)) 18%, transparent),
              0 1px 3px color-mix(in srgb, var(--tg, var(--dsw-alias-brand-primary)) 18%, transparent); }
.mbx-tag.on .sym { color: color-mix(in srgb, var(--tg, var(--dsw-alias-brand-primary)) 82%, var(--dsw-alias-label-primary)); }
.mbx-tag.on:hover {
  background: color-mix(in srgb, var(--tg, var(--dsw-alias-brand-primary)) 28%, var(--dsw-alias-bg-base));
  border-color: var(--tg, var(--dsw-alias-brand-primary)); }
.mbx-tag.off {
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-tertiary); font-weight: 400;
  box-shadow: inset 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent); }
.mbx-tag.off .sym { color: var(--dsw-alias-label-secondary); }
.mbx-tag.off:hover {
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 82%, var(--dsw-alias-border-l2));
  border-color: var(--dsw-alias-border-l3);
  color: var(--dsw-alias-label-secondary); }
.mbx-tag.mbx-newtag { border-style: dashed; }
.mbx-tag.hi {
  border-color: var(--tg, var(--dsw-alias-brand-primary));
  background: color-mix(in srgb, var(--tg, var(--dsw-alias-brand-primary)) 18%, var(--dsw-alias-bg-base));
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--tg, var(--dsw-alias-brand-primary)) 26%, transparent); }
.mbx-tagrow .lbl { font-size: 12px; color: var(--dsw-alias-label-tertiary); align-self: center; margin-right: 2px; }
.mbx-tagstate { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: -6px;
  font-size: 12px; color: var(--dsw-alias-label-secondary); }
/* inline hash-tag preview + the suggestion popover inside the compose card */
.mbx-inline { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 2px 16px 8px;
  font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.mbx-sugs { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 9px 14px;
  border-top: 0.5px dashed var(--dsw-alias-border-l2);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 45%, transparent); }
.mbx-sugs .lbl { font-size: 11.5px; color: var(--dsw-alias-label-tertiary); }
.mbx-sugs kbd { font-family: var(--mono); font-size: 10.5px; border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm); padding: 1px 4px; color: var(--dsw-alias-label-secondary); }
.mbx-link { color: var(--dsw-alias-brand-primary); text-decoration: none; word-break: break-all; }
.mbx-link:hover { text-decoration: underline; }
.mbx-thumbs { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.mbx-thumbs a { display: block; }
.mbx-thumbs img, .mbx-filechip { width: 48px; height: 48px; object-fit: cover; border-radius: var(--dsw-radius-md);
  border: 0.5px solid var(--dsw-alias-border-l3); display: block; }
.mbx-filechip { display: flex; align-items: center; justify-content: center; font-family: var(--mono); font-size: 10.5px;
  color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); overflow: hidden; text-align: center; padding: 2px; word-break: break-all; }
.mbx-more { align-self: center; font-family: var(--mono); font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.mbx-detail { display: flex; flex-direction: column; gap: 12px; margin-top: 10px; padding-top: 10px;
  border-top: 0.5px dashed color-mix(in srgb, var(--dsw-alias-border-l2) 85%, transparent);
  font-size: 13px; color: var(--dsw-alias-label-secondary);
  animation: mbx-detail-in 180ms cubic-bezier(.22, 1, .36, 1); }
/* the detail IS the card body when open, so it needs no separator above itself —
   except the pending line, which sits under the row content still on screen */
.mbx-item.open .mbx-detail:not(.mbx-pending) { margin-top: 0; padding-top: 0; border-top: none; }
.mbx-detail .mbx-chips { padding: 0; }
.mbx-detail .mbx-chips img { width: 176px; height: 120px; object-fit: cover; cursor: zoom-in; }
.mbx-detail .mbx-chips .mbx-filechip { width: 100px; height: 44px; }
.mbx-full { font-family: inherit; font-size: 14px; line-height: 23px; color: var(--dsw-alias-label-primary);
  white-space: pre-wrap; word-break: break-word; cursor: text; }
.mbx-anns { display: flex; flex-direction: column; gap: 10px; margin-top: 2px; padding-top: 12px;
  border-top: 0.5px solid color-mix(in srgb, var(--dsw-alias-border-l2) 75%, transparent); }
.mbx-annitem { display: flex; flex-direction: column; gap: 3px; }
.mbx-annitem + .mbx-annitem { padding-top: 10px; border-top: 0.5px dashed color-mix(in srgb, var(--dsw-alias-border-l2) 65%, transparent); }
.mbx-annitem .t { display: flex; align-items: baseline; gap: 6px; font-size: 11.5px; color: var(--dsw-alias-label-tertiary); }
.mbx-annitem .t b { font-weight: 500; color: var(--dsw-alias-label-secondary); }
.mbx-annitem .t time { font-family: var(--mono); font-size: 11px; font-variant-numeric: tabular-nums; }
.mbx-annitem .mbx-full { font-family: inherit; font-style: normal; font-size: 13.5px; line-height: 21.5px;
  color: color-mix(in srgb, var(--dsw-alias-label-primary) 92%, var(--dsw-alias-label-secondary)); }
.mbx-ask { display: flex; align-items: center; gap: 8px; }
.mbx-ask input { flex: 1; height: 28px; padding: 0 10px; font: inherit; font-size: 12.5px; color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-2); border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); }
.mbx-ask .mbx-btn.mini { height: 28px; }
.mbx-ask input:focus { outline: none; border-color: var(--dsw-alias-brand-primary); }
/* D-28: private entries can never be sent to AI — show a calm locked notice
   instead of an ask input until the owner explicitly unlocks the entry. */
.mbx-priv-lock { display: flex; align-items: center; gap: 6px; padding-top: 2px;
  font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.mbx-priv-lock svg { flex: 0 0 auto; color: var(--dsw-alias-state-warn-primary); }
.mbx-morerow { display: flex; justify-content: center; padding: 8px 0 0; }
.mbx-empty { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 52px 20px; text-align: center;
  animation: mbx-enter 220ms cubic-bezier(.22, 1, .36, 1); }
.mbx-empty .ico { color: var(--dsw-alias-label-tertiary); opacity: .7; }
.mbx-empty .big { font-family: inherit; font-size: 15.5px; line-height: 24px; font-weight: 500; color: var(--dsw-alias-label-primary); }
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
@media (prefers-reduced-motion: reduce) { .mbx-shell * { transition: none !important; animation: none !important; } }
@container (max-width: 879px) {
  .mbx { max-width: 100%; padding-left: var(--inset); }
  .mbx-shell.side-collapsed .mbx { max-width: 100%; }
  .mbx-side { position: absolute; left: 0; top: 0; bottom: 0; z-index: 40;
    width: min(244px, 78cqw); flex: none; padding: 14px;
    background: var(--dsw-alias-bg-layer-1);
    border-right: 0.5px solid var(--dsw-alias-border-l3);
    box-shadow: 8px 0 28px color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent);
    transform: translateX(-100%); opacity: 0; pointer-events: none; }
  .mbx-sidecard { width: 100%; background: transparent; border: none; box-shadow: none; padding: 0; border-radius: 0; }
  .mbx-shell.drawer-open .mbx-side { transform: translateX(0); opacity: 1; pointer-events: auto; }
  .mbx-shell.drawer-open .mbx-side-backdrop { display: block; position: absolute; inset: 0; z-index: 35;
    background: color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent); backdrop-filter: blur(2px); }
}
@container (max-width: 679px) {
  .mbx-stream.grid .mbx-group-items { grid-template-columns: 1fr; }
  .mbx-viewseg { display: none; }
}
@media (max-width: 640px) { .mbx-search input { width: 150px; } .mbx-cardbody { padding: 12px 14px; } }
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
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.4,
      strokeLinecap: 'round', strokeLinejoin: 'round',
    }, h('rect', { x: 3.3, y: 7.2, width: 9.4, height: 6.1, rx: 1.7 }),
      open ? h('path', { d: 'M5.6 7.2V5.4a2.4 2.4 0 0 1 4.7-.7' })
        : h('path', { d: 'M5.6 7.2V5.4a2.4 2.4 0 0 1 4.8 0v1.8' }),
      h('path', { d: 'M8 9.6v1.6' }))
    const RefreshIcon = () => h('svg', {
      viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': true,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.4,
      strokeLinecap: 'round', strokeLinejoin: 'round',
    }, h('path', { d: 'M13.2 8a5.2 5.2 0 1 1-1.3-3.4' }),
      h('path', { d: 'M13.2 2.8v2.6h-2.6' }))
    const EditIcon = () => h('svg', {
      viewBox: '0 0 16 16', width: 12, height: 12, 'aria-hidden': true,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.4,
      strokeLinecap: 'round', strokeLinejoin: 'round',
    }, h('path', { d: 'M11.2 2.8a1.5 1.5 0 0 1 2.1 2.1L6 12.2l-2.8.7.7-2.8 7.3-7.3z' }))
    const ChevronUpIcon = () => h('svg', {
      viewBox: '0 0 16 16', width: 12, height: 12, 'aria-hidden': true,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.5,
      strokeLinecap: 'round', strokeLinejoin: 'round',
    }, h('path', { d: 'M4.2 10 8 6.2 11.8 10' }))
    const CloseIcon = () => h('svg', {
      viewBox: '0 0 16 16', width: 12, height: 12, 'aria-hidden': true,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.5,
      strokeLinecap: 'round',
    }, h('path', { d: 'M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5' }))
    const CheckIcon = () => h('svg', {
      viewBox: '0 0 16 16', width: 12, height: 12, 'aria-hidden': true,
      fill: 'none', stroke: 'currentColor', strokeWidth: 2.1,
      strokeLinecap: 'round', strokeLinejoin: 'round',
    }, h('path', { d: 'M3.2 8.4 6.5 11.6 12.8 4.8' }))
    const MinusCircleIcon = () => h('svg', {
      viewBox: '0 0 16 16', width: 13, height: 13, 'aria-hidden': true,
      fill: 'none',
    }, h('circle', { cx: 8, cy: 8, r: 6.2, fill: 'currentColor', opacity: 0.18 }),
      h('circle', { cx: 8, cy: 8, r: 6.2, stroke: 'currentColor', strokeWidth: 1.2 }),
      h('path', { d: 'M5.2 8h5.6', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }))
    const InfoIcon = () => h('svg', {
      viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': true,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.4,
      strokeLinecap: 'round', strokeLinejoin: 'round',
    }, h('circle', { cx: 8, cy: 8, r: 5.8 }),
      h('path', { d: 'M8 7.4v3.4' }),
      h('circle', { cx: 8, cy: 5.1, r: 0.6, fill: 'currentColor', stroke: 'none' }))
    const ChevronDownIcon = () => h('svg', {
      viewBox: '0 0 16 16', width: 12, height: 12, 'aria-hidden': true,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.5,
      strokeLinecap: 'round', strokeLinejoin: 'round',
    }, h('path', { d: 'M4.2 6.2 8 10 11.8 6.2' }))
    const SidebarIcon = () => h('svg', {
      viewBox: '0 0 16 16', width: 15, height: 15, 'aria-hidden': true,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.4,
      strokeLinecap: 'round', strokeLinejoin: 'round',
    }, h('rect', { x: 2.2, y: 2.8, width: 11.6, height: 10.4, rx: 2 }),
      h('path', { d: 'M6.2 2.8v10.4' }))
    const ListIcon = () => h('svg', {
      viewBox: '0 0 16 16', width: 13, height: 13, 'aria-hidden': true,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.4,
      strokeLinecap: 'round',
    }, h('path', { d: 'M2.8 4.2h10.4M2.8 8h10.4M2.8 11.8h10.4' }))
    const GridIcon = () => h('svg', {
      viewBox: '0 0 16 16', width: 13, height: 13, 'aria-hidden': true,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.4,
      strokeLinecap: 'round', strokeLinejoin: 'round',
    }, h('rect', { x: 2.5, y: 2.5, width: 4.5, height: 4.5, rx: 1 }),
      h('rect', { x: 9, y: 2.5, width: 4.5, height: 4.5, rx: 1 }),
      h('rect', { x: 2.5, y: 9, width: 4.5, height: 4.5, rx: 1 }),
      h('rect', { x: 9, y: 9, width: 4.5, height: 4.5, rx: 1 }))
    const isIme = (ev) => !!(ev && (ev.isComposing || (ev.nativeEvent && ev.nativeEvent.isComposing) || ev.keyCode === 229))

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
    const TagChip = ({ tag, color, count, state, isNew, hi, onClick, onExclude, title }) => h('button', {
      key: tag,
      type: 'button',
      className: 'mbx-tag' + (state === 'on' ? ' on' : state === 'off' ? ' off' : '') + (isNew ? ' mbx-newtag' : '') + (hi ? ' hi' : ''),
      style: color ? { '--tg': color } : undefined,
      title: title,
      'aria-pressed': state === undefined ? undefined : state === 'on' ? 'true' : state === 'off' ? 'mixed' : 'false',
      onClick: ev => {
        ev.stopPropagation()
        if (onExclude && ev.altKey) { onExclude(tag); return }
        if (onClick) onClick(tag)
      },
      onContextMenu: onExclude ? ev => { ev.preventDefault(); ev.stopPropagation(); onExclude(tag) } : undefined,
    },
      state === 'on' ? h('span', { className: 'sym', 'aria-hidden': true }, CheckIcon())
        : state === 'off' ? h('span', { className: 'sym', 'aria-hidden': true }, MinusCircleIcon())
          : h('span', { className: 'dot', 'aria-hidden': true }),
      h('span', { className: 'tlabel' }, '#' + tag + (count ? ' ' + count : '')))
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
          const [sugIdx, setSugIdx] = React.useState(0)
          const [dragging, setDragging] = React.useState(false)
          const dragDepth = React.useRef(0)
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
          const sugItems = React.useMemo(() => {
            if (!frag) return []
            const out = sugs.list.map(c => ({ tag: c.tag, color: c.color, count: c.count, isNew: false }))
            if (sugs.isNew) out.push({ tag: frag.frag, isNew: true })
            return out
          }, [frag, sugs])
          React.useEffect(() => { setSugIdx(0) }, [frag && frag.frag])
          function readFiles (files) {
            const all = [...files]
            const over = all.filter(f => f.size > 20 * 1024 * 1024)
            const take = all.filter(f => f.size <= 20 * 1024 * 1024).slice(0, Math.max(0, 8 - pending.length))
            const dropped = over.length + (all.length - over.length - take.length)
            if (dropped > 0) setWarn(T.skipped(dropped))
            take.forEach(f => {
              const isImg = !!(f.type && f.type.startsWith('image/'))
              const r = new FileReader()
              r.onload = () => setPending(p => [...p, {
                kind: isImg ? 'image' : 'file',
                dataUrl: String(r.result),
                mediaType: f.type || (isImg ? 'image/png' : 'application/octet-stream'),
                name: f.name || (isImg ? 'image.png' : 'file'),
              }])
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
              const pack = (p) => ({ data: String(p.dataUrl).split(',')[1], mediaType: p.mediaType, name: p.name })
              const images = snapPend.filter(p => p.kind === 'image').map(pack)
              const files = snapPend.filter(p => p.kind !== 'image').map(pack)
              const r = await rpc('add', {
                text: snapText,
                private: isPriv || undefined,
                images: images.length ? images : undefined,
                files: files.length ? files : undefined,
              })
              setDraft(d => (d === draft ? '' : d))
              setFrag(null)
              setPending(p => (p === snapPend ? [] : p))
              if (r.skipped && r.skipped.length) setWarn(T.skipped(r.skipped.length))
              onAdded(r)
            } catch (e) { onError(T.error + ': ' + e.message) } finally { setBusy(false) }
          }
          return h('div', {
            className: 'mbx-compose' + (priv ? ' priv' : '') + (dragging ? ' drop' : ''),
            onDragEnter: ev => {
              if (!ev.dataTransfer || ![...ev.dataTransfer.types].includes('Files')) return
              ev.preventDefault(); dragDepth.current += 1; setDragging(true)
            },
            onDragOver: ev => {
              if (!ev.dataTransfer || ![...ev.dataTransfer.types].includes('Files')) return
              ev.preventDefault()
            },
            onDragLeave: ev => {
              if (!ev.dataTransfer || ![...ev.dataTransfer.types].includes('Files')) return
              dragDepth.current = Math.max(0, dragDepth.current - 1)
              if (dragDepth.current === 0) setDragging(false)
            },
            onDrop: ev => {
              ev.preventDefault(); dragDepth.current = 0; setDragging(false)
              const files = [...((ev.dataTransfer && ev.dataTransfer.files) || [])]
              if (files.length) readFiles(files)
            },
          },
            dragging ? h('div', { className: 'mbx-dropmask' }, T.dropHint) : null,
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
                if (isIme(ev)) return
                if (frag && sugItems.length) {
                  if (ev.key === 'ArrowDown') { ev.preventDefault(); setSugIdx(i => (i + 1) % sugItems.length); return }
                  if (ev.key === 'ArrowUp') { ev.preventDefault(); setSugIdx(i => (i - 1 + sugItems.length) % sugItems.length); return }
                  if (ev.key === 'Escape') { ev.preventDefault(); setFrag(null); return }
                  if (ev.key === 'Tab' || (ev.key === 'Enter' && !ev.shiftKey)) {
                    ev.preventDefault()
                    acceptTag(sugItems[Math.min(sugIdx, sugItems.length - 1)].tag)
                    return
                  }
                }
                if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); submit() }
              },
              onKeyUp: ev => { if (!['Tab', 'Escape', 'ArrowUp', 'ArrowDown'].includes(ev.key)) noteFrag(ev.target) },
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
              h('span', { className: 'mbx-chip-x', key: i, title: p.name },
                p.kind === 'image' ? h('img', { src: p.dataUrl, alt: p.name || '' })
                  : h('span', { className: 'mbx-filechip' }, (p.name || 'file').split('.').pop().toUpperCase().slice(0, 4)),
                h('button', { onClick: () => setPending(ps => ps.filter((_, j) => j !== i)), 'aria-label': T.del }, '×')))) : null,
            /* what the `#words` in the draft will become — click a chip to undo it */
            inlineTags(draft).length ? h('div', { className: 'mbx-inline' },
              h('span', null, T.tagInline),
              inlineTags(draft).map(t => TagChip({
                tag: t, color: colorOf(t), title: T.tagRemove,
                onClick: (tag) => setDraft(d => dropInline(d, tag)),
              }))) : null,
            /* the suggestion row: arrow keys + Tab/Enter + Esc */
            frag && sugItems.length ? h('div', { className: 'mbx-sugs', onMouseDown: ev => ev.preventDefault() },
              h('span', { className: 'lbl' }, T.tagSug),
              sugItems.map((c, idx) => TagChip({
                tag: c.tag, color: c.color, count: c.count, isNew: c.isNew, hi: idx === Math.min(sugIdx, sugItems.length - 1),
                title: c.isNew ? T.tagNewTip : T.tagUse, onClick: acceptTag,
              })),
              h('span', { className: 'lbl' }, h('kbd', null, '↑↓'), ' ', h('kbd', null, 'Tab'), ' ' + T.tagTab)) : null,
            h('div', { className: 'mbx-row-end' },
              h('button', { className: 'mbx-btn primary', disabled: busy, onClick: submit },
                busy ? T.adding : (priv ? T.addPriv : T.add)),
              h('input', { ref: fileRef, type: 'file', multiple: true, style: { display: 'none' },
                onChange: ev => { readFiles([...(ev.target.files || [])]); ev.target.value = '' } }),
              h('button', {
                type: 'button', className: 'mbx-seal' + (priv ? ' on' : ''), disabled: busy,
                'aria-pressed': priv ? 'true' : 'false', 'aria-label': T.sealTip, title: T.sealTip,
                onClick: () => latch(!priv),
              }, LockIcon({ open: !priv }), T.priv),
              warn ? h('span', { className: 'mbx-warn' }, warn) : null,
              h('span', { className: 'mbx-hint' + (priv ? ' live' : ''), style: { marginLeft: 'auto' } },
                priv ? T.privLive
                  : [
                      h('button', {
                        key: 'att', type: 'button', className: 'mbx-hintbtn', disabled: busy,
                        onClick: () => fileRef.current && fileRef.current.click(),
                      }, T.attachHint),
                      ' · ',
                      h('code', { key: 'slash' }, '/note'),
                    ])))
        }
        function AiBand (props) {
          const ready = useDepsReady()
          const [custom, setCustom] = React.useState('')
          const tpls = taskTemplates()
          async function reset () {
            try { await rpc('meta.set', { analysisSessionId: null }); props.onNote && props.onNote(T.resetDone) } catch (e) { props.onError(T.error) }
          }
          function submitCustom () {
            if (!ready || !custom.trim()) return
            const t = custom.trim()
            setCustom('')
            props.request({ text: t })
          }
          return h('div', { className: 'mbx-ai' },
            h('textarea', {
              rows: 1,
              'aria-label': T.customPlaceholder,
              placeholder: T.customPlaceholder,
              value: custom,
              disabled: !ready,
              onChange: ev => setCustom(ev.target.value),
              onKeyDown: ev => {
                if (isIme(ev)) return
                if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); submitCustom() }
              },
            }),
            h('div', { className: 'mbx-tpls' },
              h('span', { className: 'lbl' }, T.tplLabel),
              tpls.map(t => h('button', {
                key: t.id, type: 'button', className: 'mbx-btn mbx-tpl', disabled: !ready,
                onClick: () => props.request({ text: t.text }),
              }, t.label))),
            h('div', { className: 'mbx-row-end' },
              h('button', { className: 'mbx-btn primary', disabled: !ready || !custom.trim(), onClick: submitCustom }, T.send),
              h('button', { type: 'button', className: 'mbx-btn', onClick: reset }, T.reset),
              h('span', { className: 'mbx-hint', style: { marginLeft: 'auto' } },
                !ready ? T.noAgent
                  : props.selected.length ? T.selectedHint(props.selected.length)
                    : T.aiFootHint)))
        }
        /* Scope confirmation bar (D-9 / D-28): nothing is sent until the owner
           approves an explicit set of PUBLIC entries; private entries are always
           excluded and can only be analyzed after unlocking them in the UI. */
        function ScopeBar (props) {
          const { scope, mode, setMode, rows, loading, onConfirm, onCancel } = props
          const privRows = rows.filter(r => r.private)
          const included = rows.filter(r => !r.private)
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
              modes.map(([m, label]) => h('button', { key: m, className: 'mbx-pill' + (mode === m ? ' on' : ''), onClick: () => setMode(m) }, label))),
            loading ? h('div', { className: 'mbx-note' }, T.loading)
              : !rows.length ? h('div', { className: 'mbx-note' }, T.scopeEmpty)
                : !included.length ? h('div', { className: 'mbx-note warn' }, T.scopeOnlyPriv(privRows.length))
                  : h('div', { className: 'mbx-note' }, T.willSend(included.length, kb, privRows.length)),
            h('div', { className: 'mbx-ai-line' },
              h('button', { className: 'mbx-btn primary', disabled: loading || !included.length, onClick: () => onConfirm(included) }, T.start),
              h('button', { className: 'mbx-btn', onClick: onCancel }, T.confirmCancel)))
        }
        function ItemDetail ({ full, onTag, onTagExclude, tagView, tagCloud, onAsk, askBusy, ask, setAsk, askNote, onImage, editing, edit, setEdit, onCancelEdit, onSaveEdit }) {
          const e = full
          const editFileRef = React.useRef(null)
          const [editDrag, setEditDrag] = React.useState(false)
          const editDragDepth = React.useRef(0)
          const submitAsk = (ev) => {
            if (ev) ev.stopPropagation()
            if (!ask.trim()) return
            onAsk(ask.trim())
            setAsk('')
          }
          if (editing && edit) {
            const addEditTag = (raw) => {
              const t = String(raw || '').trim().replace(/^#/, '').slice(0, 24)
              if (!t) return
              setEdit(s => {
                if (!s) return s
                const exists = s.tags.some(x => x.toLowerCase() === t.toLowerCase())
                return { ...s, tags: exists ? s.tags : [...s.tags, t], tagInput: '' }
              })
            }
            const addEditFiles = (fileList) => {
              const all = [...fileList].filter(f => f.size <= 20 * 1024 * 1024).slice(0, 8)
              all.forEach(f => {
                const isImg = !!(f.type && f.type.startsWith('image/'))
                const r = new FileReader()
                r.onload = () => setEdit(s => (s ? {
                  ...s,
                  addFiles: [...(s.addFiles || []), {
                    kind: isImg ? 'image' : 'file',
                    dataUrl: String(r.result),
                    mediaType: f.type || (isImg ? 'image/png' : 'application/octet-stream'),
                    name: f.name || (isImg ? 'image.png' : 'file'),
                  }],
                } : s))
                r.readAsDataURL(f)
              })
            }
            const onEditKeys = (ev) => {
              if (isIme(ev)) return
              if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') { ev.preventDefault(); onSaveEdit(); return }
              if (ev.key === 'Escape') { ev.preventDefault(); onCancelEdit() }
            }
            const tq = String(edit.tagInput || '').trim().replace(/^#/, '').toLowerCase()
            const editSugs = (tagCloud || [])
              .filter(c => !edit.tags.some(x => x.toLowerCase() === c.tag.toLowerCase()))
              .filter(c => !tq || c.tag.toLowerCase().includes(tq) || nearTag(tq, c.tag))
              .slice(0, 6)
            return h('div', {
              className: 'mbx-detail mbx-edit' + (editDrag ? ' drop' : ''),
              onClick: ev => ev.stopPropagation(),
              onKeyDown: onEditKeys,
              onDragEnter: ev => {
                if (!ev.dataTransfer || ![...ev.dataTransfer.types].includes('Files')) return
                ev.preventDefault(); editDragDepth.current += 1; setEditDrag(true)
              },
              onDragOver: ev => {
                if (!ev.dataTransfer || ![...ev.dataTransfer.types].includes('Files')) return
                ev.preventDefault()
              },
              onDragLeave: ev => {
                if (!ev.dataTransfer || ![...ev.dataTransfer.types].includes('Files')) return
                editDragDepth.current = Math.max(0, editDragDepth.current - 1)
                if (editDragDepth.current === 0) setEditDrag(false)
              },
              onDrop: ev => {
                ev.preventDefault(); editDragDepth.current = 0; setEditDrag(false)
                const files = [...((ev.dataTransfer && ev.dataTransfer.files) || [])]
                if (files.length) addEditFiles(files)
              },
            },
              editDrag ? h('div', { className: 'mbx-dropmask' }, T.dropHint) : null,
              h('textarea', {
                className: 'mbx-edit-text', autoFocus: true, value: edit.text, rows: Math.min(12, Math.max(3, edit.text.split('\n').length + 1)),
                onChange: ev => setEdit(s => ({ ...s, text: ev.target.value })),
                onPaste: ev => {
                  const files = [...((ev.clipboardData || {}).files || [])]
                  if (!files.length) return
                  ev.preventDefault()
                  addEditFiles(files)
                },
              }),
              h('div', { className: 'mbx-ask' },
                h('input', { placeholder: T.editUrl, value: edit.url, onChange: ev => setEdit(s => ({ ...s, url: ev.target.value })) })),
              h('div', { className: 'mbx-edit-tags' },
                edit.tags.map(t => TagChip({
                  tag: t, color: tagView.colorOf(t), title: T.tagRemove,
                  onClick: (tag) => setEdit(s => ({ ...s, tags: s.tags.filter(x => x !== tag) })),
                })),
                h('input', {
                  placeholder: T.editAddTag, value: edit.tagInput || '',
                  onChange: ev => {
                    const v = ev.target.value
                    if (/[,，]$/.test(v)) { addEditTag(v.slice(0, -1)); return }
                    setEdit(s => ({ ...s, tagInput: v }))
                  },
                  onKeyDown: ev => {
                    if (isIme(ev)) return
                    if (ev.key === 'Enter' && !ev.ctrlKey && !ev.metaKey) {
                      ev.preventDefault(); ev.stopPropagation()
                      if ((edit.tagInput || '').trim()) addEditTag(edit.tagInput)
                      return
                    }
                    if (ev.key === 'Backspace' && !(edit.tagInput || '') && edit.tags.length) {
                      setEdit(s => ({ ...s, tags: s.tags.slice(0, -1) }))
                    }
                  },
                })),
              editSugs.length ? h('div', { className: 'mbx-edit-sugs' },
                editSugs.map(c => TagChip({
                  tag: c.tag, color: c.color, title: T.tagUse,
                  onClick: (tag) => addEditTag(tag),
                }))) : null,
              ((e.attachments || []).length || (edit.addFiles || []).length) ? h('div', { className: 'mbx-chips' },
                (e.attachments || []).map(a => {
                  const removed = edit.rm.includes(a.rel)
                  return h('span', { className: 'mbx-chip-x' + (removed ? ' removed' : ''), key: a.rel, title: a.name },
                    a.kind === 'image' ? h('img', { src: asset(a), alt: a.name || '' })
                      : h('span', { className: 'mbx-filechip' }, (a.name || 'file').split('.').pop().toUpperCase().slice(0, 4)),
                    !removed ? h('button', {
                      title: T.rmAtt, 'aria-label': T.rmAtt,
                      onClick: () => setEdit(s => ({ ...s, rm: [...s.rm, a.rel] })),
                    }, '×') : h('button', {
                      type: 'button', className: 'mbx-rm', title: T.editUndoRm,
                      onClick: () => setEdit(s => ({ ...s, rm: s.rm.filter(r => r !== a.rel) })),
                    }, T.editUndoRm))
                }),
                (edit.addFiles || []).map((p, idx) => h('span', { className: 'mbx-chip-x', key: 'add-' + idx, title: p.name },
                  p.kind === 'image' ? h('img', { src: p.dataUrl, alt: p.name || '' })
                    : h('span', { className: 'mbx-filechip' }, (p.name || 'file').split('.').pop().toUpperCase().slice(0, 4)),
                  h('button', {
                    title: T.del, 'aria-label': T.del,
                    onClick: () => setEdit(s => ({ ...s, addFiles: s.addFiles.filter((_, j) => j !== idx) })),
                  }, '×')))) : null,
              h('div', { className: 'mbx-ask' },
                h('input', { ref: editFileRef, type: 'file', multiple: true, style: { display: 'none' },
                  onChange: ev => { addEditFiles(ev.target.files || []); ev.target.value = '' } }),
                h('button', {
                  type: 'button', className: 'mbx-seal mini' + (edit.priv ? ' on' : ''),
                  'aria-pressed': edit.priv ? 'true' : 'false', title: T.sealTip,
                  onClick: () => setEdit(s => ({ ...s, priv: !s.priv })),
                }, LockIcon({ open: !edit.priv }), T.priv),
                h('button', { className: 'mbx-btn primary mini', onClick: onSaveEdit }, T.save),
                h('button', { className: 'mbx-btn mini', onClick: onCancelEdit }, T.cancel),
                h('span', { className: 'mbx-edit-hint' },
                  h('button', {
                    type: 'button', className: 'mbx-hintbtn',
                    onClick: () => editFileRef.current && editFileRef.current.click(),
                  }, T.editAttHint),
                  ' · ' + T.editKeys)))
          }
          return h('div', { className: 'mbx-detail' },
            h('div', { className: 'mbx-full' }, e.text ? linkify(e.text) : T.attachedOnly),
            e.url && !(e.text || '').includes(e.url) ? h('a', { className: 'mbx-link', href: e.url, target: '_blank', rel: 'noreferrer' }, e.url) : null,
            e.attachments && e.attachments.length ? h('div', { className: 'mbx-chips' }, e.attachments.map(a => Att(a, onImage))) : null,
            e.tags && e.tags.length ? h('div', { className: 'mbx-tagrow' }, e.tags.map(t =>
              TagChip({ tag: t, color: tagView.colorOf(t), state: tagView.stateOf(t), title: T.tagHint, onClick: onTag, onExclude: onTagExclude }))) : null,
            (e.annotations || []).length ? h('div', { className: 'mbx-anns' },
              (e.annotations || []).slice().reverse().map((a, i) => h('div', { className: 'mbx-annitem', key: i },
                h('div', { className: 't' }, h('b', null, T.annHead), h('span', null, '·'), h('time', null, new Date(a.at).toLocaleString())),
                h('div', { className: 'mbx-full' }, a.note)))) : null,
            e.private
              ? h('div', { className: 'mbx-priv-lock' }, LockIcon({ open: false, size: 12 }), h('span', null, T.privNoAi))
              : h('div', { className: 'mbx-ask' },
                h('input', { placeholder: T.askPlaceholder, value: ask, disabled: askBusy,
                  onClick: ev => ev.stopPropagation(),
                  onChange: ev => setAsk(ev.target.value), onKeyDown: ev => { if (isIme(ev)) return; if (ev.key === 'Enter') submitAsk(ev) } }),
                h('button', { className: 'mbx-btn mini', disabled: askBusy || !ask.trim(), onClick: submitAsk }, T.send)),
            /* D-25: the answer to "where did it go" appears right here, under the
               box you typed in — never by jumping the page to another tab. */
            !e.private && askNote ? h('div', {
              className: 'mbx-note ' + (askNote.bad ? 'warn' : 'ok'),
              ref: el => { if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }) },
            }, askNote.t) : null)
        }
        function Item ({ entry, open, full, loadingFull, selectedSel, armed, onToggle, onReloadFull, onPrefetch, onSelectChange, onDelete, onTag, onTagExclude, tagView, tagCloud, onAsk, askBusy, ask, setAsk, askNote, onImage, editing, edit, setEdit, onEdit, onCancelEdit, onSaveEdit, onTogglePriv }) {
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
          const openReady = open && !!full
          const isPriv = openReady ? !!full.private : !!e.private
          const hasFooter = rowVisible && ((e.tags && e.tags.length) || e.annotationCount)
          /* D-27: a card is both a button and a reading surface, and the button
             half used to win: dragging over an annotation selected the text and
             then the mouseup click folded the card, so copying was impossible.
               · reading text (.mbx-full / .mbx-annitem) never toggles;
               · a live text selection never toggles (drag ending outside it too);
               · the card header / chrome folds it, plus the explicit fold button & Esc. */
          function cardClick (ev) {
            const t = ev.target
            if (t && t.closest && t.closest('.mbx-full, .mbx-annitem')) return
            const sel = typeof window !== 'undefined' && window.getSelection ? String(window.getSelection()) : ''
            if (sel.trim()) return
            onToggle()
          }
          return h('div', {
            className: 'mbx-item ' + kindClass + (open ? ' open' : '') + (selectedSel ? ' sel' : ''),
          },
            h('div', { className: 'mbx-cardbody', role: 'button', tabIndex: 0,
              'aria-expanded': open ? 'true' : 'false',
              onMouseEnter: onPrefetch, onFocus: onPrefetch,
              onClick: cardClick,
              onKeyDown: ev => {
                /* D-27: keydown BUBBLES. Only the card itself may toggle from the keyboard. */
                if (ev.target !== ev.currentTarget) return
                if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onToggle(); return }
                if (ev.key === 'Escape' && open) { ev.preventDefault(); onToggle() }
              } },
              h('div', { className: 'mbx-cardhead', title: openReady ? T.collapseTip : undefined },
                h('div', { className: 'mbx-cardhead-l' },
                  h('span', { className: 'mbx-lead' },
                    h('span', { className: 'mbx-kdot', 'aria-hidden': true }),
                    h('input', { className: 'mbx-ck', type: 'checkbox', checked: !!selectedSel,
                      onClick: ev => ev.stopPropagation(), onChange: onSelectChange, 'aria-label': 'select' })),
                  h('span', { className: 'mbx-time', title: e.id + ' · ' + (openReady ? full.createdAt : e.at) },
                    openReady ? new Date(full.createdAt).toLocaleString() : fmtTime(e.at)),
                  !openReady && isPriv ? h('span', { className: 'mbx-priv', title: T.privHint }, LockIcon({ open: false, size: 12 }), T.priv) : null,
                  (openReady ? full.updatedAt : e.updatedAt) ? h('span', { className: 'mbx-edited', title: openReady ? full.updatedAt : e.updatedAt }, T.edited) : null),
                h('div', { className: 'mbx-cardacts' + (armed ? ' armed' : '') },
                  openReady && !editing ? h('button', {
                    type: 'button', className: 'mbx-actbtn', title: T.edit,
                    onClick: ev => { ev.stopPropagation(); onEdit() },
                  }, EditIcon(), T.edit) : null,
                  openReady && !editing ? h('button', {
                    type: 'button', className: 'mbx-seal mini' + (isPriv ? ' on' : ''),
                    'aria-pressed': isPriv ? 'true' : 'false', title: T.sealTip,
                    onClick: ev => { ev.stopPropagation(); onTogglePriv(!isPriv) },
                  }, LockIcon({ open: !isPriv }), T.priv) : null,
                  !editing ? h('button', {
                    type: 'button', className: 'mbx-actbtn danger' + (armed ? ' armed' : ' icon'),
                    title: armed ? T.confirm : T.del, 'aria-label': armed ? T.confirm : T.del,
                    onClick: ev => { ev.stopPropagation(); onDelete(e.id) },
                  }, armed ? T.confirm : CloseIcon()) : null)),
              rowVisible ? h('div', { className: 'mbx-preview' }, e.text ? linkify(e.text) : T.attachedOnly) : null,
              rowVisible ? (shown.length ? h('div', { className: 'mbx-thumbs' }, shown.map(a => Att(a, onImage)),
                extra > 0 ? h('span', { className: 'mbx-more' }, '+' + extra) : null) : null) : null,
              hasFooter ? h('div', { className: 'mbx-meta' },
                (e.tags || []).slice(0, 6).map(t => TagChip({
                  tag: t, color: tagView.colorOf(t), state: tagView.stateOf(t), title: T.tagHint, onClick: onTag, onExclude: onTagExclude,
                })),
                e.annotationCount ? h('span', { className: 'mbx-annb', title: T.ann + ' × ' + e.annotationCount }, '✎ ' + e.annotationCount) : null) : null,
              open ? (full ? h(ItemDetail, {
                full, onTag, onTagExclude, tagView, tagCloud, onAsk, askBusy, ask, setAsk, askNote, onImage,
                editing, edit, setEdit, onCancelEdit, onSaveEdit,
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
          const [viewer, setViewer] = React.useState(null)
          const [scope, setScope] = React.useState(null)
          const [scopeMode, setScopeMode] = React.useState('filter')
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
          const [showInfo, setShowInfo] = React.useState(false)
          const [sideCollapsed, setSideCollapsed] = React.useState(false)
          const [drawerOpen, setDrawerOpen] = React.useState(false)
          const [tagFilter, setTagFilter] = React.useState('')
          const [layoutMode, setLayoutMode] = React.useState(() => {
            try { return localStorage.getItem('mbx-layout') === 'grid' ? 'grid' : 'list' } catch { return 'list' }
          })
          const setViewMode = (m) => { setLayoutMode(m); try { localStorage.setItem('mbx-layout', m) } catch {} }
          const segRef = React.useRef(null)
          const segIndRef = React.useRef(null)
          const segPosRef = React.useRef(null)
          const segAnimRef = React.useRef(null)
          const streamRef = React.useRef(null)
          const filterSigRef = React.useRef(null)
          const shellRef = React.useRef(null)
          const deckRef = React.useRef(null)
          const searchRef = React.useRef(null)
          const editIdRef = React.useRef(null); editIdRef.current = editId
          const viewerRef = React.useRef(null); viewerRef.current = viewer
          /* 100% GPU compositor-thread jelly physics (transform ONLY — zero
             layout/paint per frame, immune to React main-thread work). */
          const syncSeg = React.useCallback((animate) => {
            const box = segRef.current
            const el = segIndRef.current
            if (!box || !el) return
            const btn = box.querySelector('button.on')
            if (!btn) return
            const l = btn.offsetLeft
            const w = btn.offsetWidth
            const r = l + w
            const prev = segPosRef.current
            let fromL = prev ? prev.l : l
            let fromR = prev ? prev.r : r
            if (animate && prev) {
              const br = box.getBoundingClientRect()
              const er = el.getBoundingClientRect()
              if (er.width > 0) {
                fromL = er.left - br.left - box.clientLeft
                fromR = er.right - br.left - box.clientLeft
              }
            }
            segPosRef.current = { l, r, w }
            if (segAnimRef.current) { try { segAnimRef.current.cancel() } catch {} segAnimRef.current = null }
            el.style.width = w + 'px'
            el.style.transform = `translate3d(${l}px, 0, 0)`
            el.style.opacity = '1'
            if (!animate || !prev || (Math.abs(fromL - l) < 0.5 && Math.abs(fromR - r) < 0.5)) return
            if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
            if (typeof el.animate !== 'function') return
            const goingRight = l > fromL
            const fastOut = (u) => 1 - Math.pow(1 - u, 3.0)
            const spring = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.exp(-4.4 * u) * Math.cos(6.4 * u))
            const STEPS = 28
            const frames = []
            for (let i = 0; i <= STEPS; i++) {
              const t = i / STEPS
              const lead = fastOut(Math.min(1, t / 0.44))
              const trail = t <= 0.24 ? 0 : spring((t - 0.24) / 0.76)
              const curL = goingRight ? fromL + (l - fromL) * trail : fromL + (l - fromL) * lead
              const curR = goingRight ? fromR + (r - fromR) * lead : fromR + (r - fromR) * trail
              const curW = Math.max(w * 0.78, curR - curL)
              const sx = i === STEPS ? 1 : curW / w
              // Volume-conserving 2D jelly squish: thins visibly while stretched, plumps on elastic bounce
              const sy = i === STEPS ? 1 : 1 / Math.pow(sx, 0.24)
              const x = i === STEPS ? l : curL
              frames.push({
                offset: t,
                transform: `translate3d(${x.toFixed(2)}px, 0, 0) scaleX(${sx.toFixed(4)}) scaleY(${sy.toFixed(4)})`,
              })
            }
            segAnimRef.current = el.animate(frames, { duration: 420, easing: 'linear' })
          }, [])
          React.useLayoutEffect(() => { syncSeg(true) }, [kind, syncSeg])
          React.useEffect(() => {
            const onResize = () => syncSeg(false)
            window.addEventListener('resize', onResize)
            return () => window.removeEventListener('resize', onResize)
          }, [syncSeg])
          function toggleSidebar () {
            const narrow = shellRef.current ? shellRef.current.clientWidth < 880 : false
            if (narrow) setDrawerOpen(v => !v)
            else setSideCollapsed(v => !v)
          }
          React.useEffect(() => {
            if (!showInfo && !drawerOpen) return undefined
            const onDocClick = (ev) => {
              if (showInfo && (!ev.target || !ev.target.closest || !ev.target.closest('.mbx-popwrap'))) setShowInfo(false)
            }
            const onEsc = (ev) => { if (ev.key === 'Escape') { setShowInfo(false); setDrawerOpen(false) } }
            document.addEventListener('mousedown', onDocClick)
            document.addEventListener('keydown', onEsc)
            return () => { document.removeEventListener('mousedown', onDocClick); document.removeEventListener('keydown', onEsc) }
          }, [showInfo, drawerOpen])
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
          /* P1-3: intuitive 2-state left-click (include <-> off); right-click or
             Alt+click toggles exclude (calm silenced state). */
          function cycleTag (t, mode) {
            setNoTags(false)
            if (mode === 'exclude') {
              setTagSel(s => s.filter(x => x !== t))
              setTagExc(x => (x.includes(t) ? x.filter(k => k !== t) : [...x, t]))
              return
            }
            if (tagSel.includes(t)) { setTagSel(tagSel.filter(x => x !== t)); return }
            if (tagExc.includes(t)) { setTagExc(tagExc.filter(x => x !== t)); return }
            setTagSel([...tagSel, t])
          }
          const excludeTag = (t) => cycleTag(t, 'exclude')
          const clearTags = () => { setTagSel([]); setTagExc([]); setNoTags(false) }
          const clearAllFilters = () => { setQuery(''); setKind(''); clearTags() }
          const ready = useDepsReady()
          async function loadPage (mode) {
            const my = ++seq.current
            const isPoll = mode === 'poll'
            const isFilter = mode === 'filter'
            if (!isPoll) setLoading(true)
            const offset = mode === 'more' ? entriesRef.current.length : 0
            // P2-4: polling preserves the owner's loaded pagination depth so
            // "Load more" results are never snapped back to the first 100 items.
            const limit = isPoll ? Math.max(100, entriesRef.current.length) : 100
            try {
              const listReq = rpc('list', {
                limit, offset,
                query: (queryRef.current || '').trim(),
                kind: kindRef.current || 'all',
                tags: tagRef.current.tagSel, excludeTags: tagRef.current.tagExc,
                tagOp: tagRef.current.tagAll ? 'all' : 'any',
                noTags: tagRef.current.noTags || undefined,
              })
              // Skip redundant stats recomputation on pure filter switches to keep
              // switching instant and avoid main-thread stalls during animations.
              const [l, s] = isFilter ? [await listReq, null] : await Promise.all([listReq, rpc('stats', {})])
              if (my !== seq.current) return
              const commit = () => {
                setEntries(mode === 'more' ? entriesRef.current.concat(l.entries) : l.entries)
                setMatched(l.matched)
                if (s) { setSt(s); setCloud(s.tagCloud || []) }
                setErr('')
              }
              if (isFilter && typeof React.startTransition === 'function') React.startTransition(commit)
              else commit()
              if (isFilter) {
                requestAnimationFrame(() => {
                  const box = streamRef.current
                  if (!box || typeof box.animate !== 'function') return
                  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
                  box.querySelectorAll('.mbx-group-items').forEach(g => {
                    g.animate(
                      [{ opacity: 0.35, transform: 'translate3d(0, 6px, 0)' }, { opacity: 1, transform: 'translate3d(0, 0, 0)' }],
                      { duration: 190, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
                    )
                  })
                })
              }
            } catch (e) { if (my === seq.current && !isPoll) setErr(T.error + ': ' + e.message) } finally { if (my === seq.current && !isPoll) setLoading(false) }
          }
          React.useEffect(() => {
            const sig = [kind, tagSel.join(','), tagExc.join(','), tagAll ? '1' : '0', noTags ? '1' : '0', query.trim()].join('|')
            const changed = filterSigRef.current !== null && filterSigRef.current !== sig
            filterSigRef.current = sig
            const t = setTimeout(() => loadPage(changed ? 'filter' : 'first'), queryRef.current ? 300 : 0)
            return () => clearTimeout(t)
          }, [query, kind, tagSel, tagExc, tagAll, noTags])
          React.useEffect(() => {
            loadPage('first')
            const iv = setInterval(() => { if (!document.hidden && !editIdRef.current) loadPage('poll') }, 15000)
            return () => clearInterval(iv)
          }, [])
          /* P2-4: global keyboard shortcuts when not typing in a field:
             `/` focuses search; `n` jumps straight to capture compose box. */
          React.useEffect(() => {
            const onKey = (ev) => {
              if (isIme(ev)) return
              if (ev.key === 'Escape' && editIdRef.current) {
                ev.preventDefault(); setEditId(null); setEdit(null); return
              }
              if (ev.ctrlKey || ev.metaKey || ev.altKey) return
              if (viewerRef.current || editIdRef.current) return
              const t = ev.target
              if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return
              if (ev.key === '/') {
                ev.preventDefault()
                if (searchRef.current) { searchRef.current.focus(); searchRef.current.select() }
              } else if (ev.key === 'n' || ev.key === 'N') {
                ev.preventDefault()
                setTab('capture'); setFocusToken(n => n + 1)
                if (deckRef.current && deckRef.current.scrollIntoView) deckRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
              }
            }
            window.addEventListener('keydown', onKey)
            return () => window.removeEventListener('keydown', onKey)
          }, [])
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
              return
            }
            setOpenId(id); setAskText('')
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
          /* D-25 / D-28: a public entry is sent straight away and the result line
             appears in place. Private entries have NO AI channel at all — the UI
             hides the ask input and this handler hard-refuses as a second guard. */
          function askEntry (id, text, isPrivate) {
            setAskNotes(n => (n[id] ? { ...n, [id]: null } : n))
            if (isPrivate) return
            sendSingle(id, text)
          }
          async function sendSingle (id, text) {
            setAskNotes(n => ({ ...n, [id]: { t: T.taskBusy } }))
            try {
              const full = fulls[id] || await rpc('get', { id })
              if (full.private) { setAskNotes(n => ({ ...n, [id]: null })); return }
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
            // D-28 hard floor: private entries are never inlined into AI prompts.
            const body = full.filter(e => !e.private).map(e => [
              `--- ${e.id} · ${e.createdAt}`,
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
            const pubRows = included.filter(r => !r.private)
            if (!pubRows.length) return
            setScopeLoading(true)
            try {
              const full = (await Promise.all(pubRows.map(r => fulls[r.id] || rpc('get', { id: r.id })))).filter(e => !e.private)
              if (!full.length) return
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
            setEdit({ text: f.text || '', url: f.url || '', tags: [...(f.tags || [])], tagInput: '', priv: !!f.private, rm: [], addFiles: [] })
          }
          async function saveEdit () {
            try {
              const extra = String(edit.tagInput || '').trim().replace(/^#/, '')
              const finalTags = extra && !edit.tags.some(x => x.toLowerCase() === extra.toLowerCase())
                ? [...edit.tags, extra] : edit.tags
              const pack = (p) => ({ data: String(p.dataUrl).split(',')[1], mediaType: p.mediaType, name: p.name })
              const addImgs = (edit.addFiles || []).filter(p => p.kind === 'image').map(pack)
              const addDocs = (edit.addFiles || []).filter(p => p.kind !== 'image').map(pack)
              await rpc('update', {
                id: editId, text: edit.text, url: edit.url,
                tags: finalTags,
                private: edit.priv,
                removeAttachments: edit.rm.length ? edit.rm : undefined,
                images: addImgs.length ? addImgs : undefined,
                files: addDocs.length ? addDocs : undefined,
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
          // Left tag sidebar sorted by creation time DESC (newest created first).
          // Order never changes when selecting/excluding, so clicks never jump.
          const sideTags = React.useMemo(() => {
            const q = tagFilter.trim().toLowerCase()
            return cloud
              .filter(c => !q || c.tag.toLowerCase().includes(q))
              .slice()
              .sort((a, b) => (b.firstAt || b.lastAt || '').localeCompare(a.firstAt || a.lastAt || '')
                || b.count - a.count
                || a.tag.localeCompare(b.tag, 'zh'))
          }, [cloud, tagFilter])
          const hasTagFilter = !!(tagSel.length || tagExc.length || noTags)
          const hasAnyFilter = !!(query.trim() || kind || hasTagFilter)
          return h('div', {
            ref: shellRef,
            className: 'mbx-shell' + (sideCollapsed ? ' side-collapsed' : '') + (drawerOpen ? ' drawer-open' : ''),
          },
            h('style', null, CSS),
            h('div', { className: 'mbx-side-backdrop', onClick: () => setDrawerOpen(false), 'aria-hidden': true }),
            h('aside', { className: 'mbx-side', 'aria-label': T.tags, 'aria-hidden': sideCollapsed ? 'true' : undefined },
              h('div', { className: 'mbx-sidecard' },
                h('div', { className: 'mbx-side-nav' },
                  h('button', {
                    type: 'button', className: 'mbx-sitem' + (!hasTagFilter ? ' on' : ''),
                    onClick: () => { clearTags(); setDrawerOpen(false) },
                  }, h('span', null, T.allNotes), st ? h('span', { className: 'scnt' }, st.total) : null),
                  st && st.untagged ? h('button', {
                    type: 'button', className: 'mbx-sitem' + (noTags ? ' on' : ''),
                    onClick: () => { setNoTags(v => !v); setTagSel([]); setTagExc([]) },
                  }, h('span', null, zh ? '未打标' : 'Untagged'), h('span', { className: 'scnt' }, st.untagged)) : null),
                h('div', { className: 'mbx-sdiv' }),
                h('div', { className: 'mbx-shead' },
                  h('span', { className: 'mbx-shead-t' }, T.tags + (cloud.length ? ' · ' + cloud.length : '')),
                  h('span', { className: 'mbx-shead-sub' }, T.tagOrderHint)),
                cloud.length > 8 ? h('div', { className: 'mbx-ssearch' },
                  h('input', {
                    placeholder: T.tagSearch, value: tagFilter,
                    onChange: ev => setTagFilter(ev.target.value),
                    onKeyDown: ev => { if (ev.key === 'Escape' && tagFilter) { ev.preventDefault(); setTagFilter('') } },
                  }),
                  tagFilter ? h('button', {
                    type: 'button', className: 'mbx-search-x', title: T.clearSearch, 'aria-label': T.clearSearch,
                    onClick: () => setTagFilter(''),
                  }, CloseIcon()) : null) : null,
                h('div', { className: 'mbx-slist' },
                  !sideTags.length ? h('div', { className: 'mbx-sempty' }, tagFilter ? T.noTagsMatch : (zh ? '暂无标签' : 'No tags yet'))
                    : sideTags.map(c => {
                      const stt = stateOf(c.tag)
                      return h('div', {
                        key: c.tag,
                        className: 'mbx-srow' + (stt === 'on' ? ' on' : stt === 'off' ? ' off' : ''),
                        style: c.color ? { '--tg': c.color } : undefined,
                      },
                        h('button', {
                          type: 'button', className: 'mbx-smain', title: T.tagHint,
                          'aria-pressed': stt === 'on' ? 'true' : stt === 'off' ? 'mixed' : 'false',
                          onClick: ev => { if (ev.altKey) excludeTag(c.tag); else cycleTag(c.tag) },
                          onContextMenu: ev => { ev.preventDefault(); excludeTag(c.tag) },
                        },
                          stt === 'on' ? h('span', { className: 'sym', 'aria-hidden': true }, CheckIcon())
                            : stt === 'off' ? h('span', { className: 'sym', 'aria-hidden': true }, MinusCircleIcon())
                              : h('span', { className: 'dot', 'aria-hidden': true }),
                          h('span', { className: 'sname' }, '#' + c.tag)),
                        h('span', { className: 'mbx-scnt' }, c.count),
                        h('button', {
                          type: 'button', className: 'mbx-sexcl',
                          title: stt === 'off' ? T.unexcludeTag : T.excludeTag,
                          'aria-label': (stt === 'off' ? T.unexcludeTag : T.excludeTag) + ' ' + c.tag,
                          onClick: ev => { ev.stopPropagation(); excludeTag(c.tag) },
                        }, MinusCircleIcon()))
                    })))),
            h('div', { className: 'mbx' },
              h('div', { className: 'mbx-mast' },
                h('div', { className: 'mbx-mast-top' },
                  h('div', { className: 'mbx-mast-l' },
                    h('button', {
                      type: 'button', className: 'mbx-iconbtn mbx-sidebtn' + (!sideCollapsed || drawerOpen ? ' on' : ''),
                      title: T.sideToggle, 'aria-label': T.sideToggle,
                      onClick: toggleSidebar,
                    }, SidebarIcon(), hasTagFilter ? h('span', { className: 'bdot', 'aria-hidden': true }) : null),
                    h('h1', { className: 'mbx-title' }, 'MemoBox'),
                    st ? h('span', { className: 'mbx-total' }, st.total + ' ' + T.notes) : null,
                    st ? h('span', { className: 'mbx-popwrap' },
                      h('button', {
                        type: 'button', className: 'mbx-iconbtn' + (showInfo ? ' on' : ''),
                        title: T.infoTitle, 'aria-label': T.infoTitle, 'aria-expanded': showInfo ? 'true' : 'false',
                        onClick: () => setShowInfo(v => !v),
                      }, InfoIcon()),
                      showInfo ? h('div', { className: 'mbx-pop mbx-infopop', role: 'dialog', 'aria-label': T.infoTitle },
                        h('div', { className: 'mbx-infogrid' },
                          h('div', { className: 'mbx-statbox' }, h('b', null, st.total), h('span', null, T.notes)),
                          h('div', { className: 'mbx-statbox' }, h('b', null, '+' + st.weekAdded), h('span', null, T.week)),
                          h('div', { className: 'mbx-statbox' }, h('b', null, st.withUrl), h('span', null, T.withUrl)),
                          h('div', { className: 'mbx-statbox' }, h('b', null, st.withImages), h('span', null, T.withImages)),
                          h('div', { className: 'mbx-statbox' + (st.privateCount ? ' priv' : '') },
                            h('b', null, st.privateCount || 0), h('span', null, T.priv)),
                          st.firstAt ? h('div', { className: 'mbx-statbox' },
                            h('b', null, st.firstAt.slice(5, 10)), h('span', null, zh ? '始于' : 'since')) : null),
                        h('div', { className: 'mbx-infodir' },
                          h('span', null, T.dir),
                          h('code', null, st.dir))) : null) : null),
                  h('div', { className: 'mbx-tools' },
                    h('span', { className: 'mbx-search' }, SearchIcon(),
                      h('input', {
                        ref: searchRef,
                        placeholder: T.search, value: query,
                        onChange: ev => setQuery(ev.target.value),
                        onKeyDown: ev => { if (ev.key === 'Escape' && query) { ev.preventDefault(); setQuery('') } },
                      }),
                      query ? h('button', {
                        type: 'button', className: 'mbx-search-x', title: T.clearSearch, 'aria-label': T.clearSearch,
                        onClick: () => setQuery(''),
                      }, CloseIcon()) : null),
                    h('button', { className: 'mbx-btn icon', title: T.refresh, 'aria-label': T.refresh, disabled: loading, onClick: () => loadPage('first') }, RefreshIcon())))),
              st && st.broken ? h('div', { className: 'mbx-banner' }, T.broken(st.broken)) : null,
              /* D-24: one card, two modes. Both panes stay MOUNTED and the
                 inactive one is just `hidden` — an unmount would throw away the
                 draft, the pending images and the latched private seal. */
              h('div', { className: 'mbx-card mbx-deck', ref: deckRef },
                h('div', { className: 'mbx-tabs', role: 'tablist', 'aria-label': T.tabList },
                  tabButton(0, 'capture', T.tabCapture, null),
                  tabButton(1, 'ai', T.tabAi, aiBadge)),
                h('div', {
                  className: 'mbx-pane', role: 'tabpanel', hidden: tab !== 'capture',
                  id: PANE_IDS[0], 'aria-labelledby': TAB_IDS[0],
                }, h(Compose, { onAdded: () => loadPage('first'), onError: m => setErr(m), tagCloud: cloud, focusToken })),
                h('div', {
                  className: 'mbx-pane' + (scope || taskNote ? ' has-ext' : ''), role: 'tabpanel', hidden: tab !== 'ai',
                  id: PANE_IDS[1], 'aria-labelledby': TAB_IDS[1],
                },
                  h(AiBand, { selected, request, onNote: m => setTaskNote(m), onError: m => setErr(m) }),
                  scope || taskNote ? h('div', { className: 'mbx-pane-ext' },
                    scope ? h(ScopeBar, {
                      scope: { ...scope, selectedCount: selected.length, filterCount: entries.length },
                      mode: scopeMode, setMode: setScopeMode,
                      rows: scopeRows, loading: scopeLoading,
                      onConfirm: confirmScope, onCancel: () => setScope(null),
                    }) : null,
                    taskNote ? h('div', { className: 'mbx-note ok' }, taskNote) : null) : null)),
              /* Main filter bar: sliding segmented kind control + active tag filter echo */
              h('div', { className: 'mbx-toolbar' },
                h('div', { className: 'mbx-seg', ref: segRef, role: 'group', 'aria-label': zh ? '按类型筛选' : 'Filter by type' },
                  h('span', {
                    ref: segIndRef,
                    className: 'mbx-seg-ind', 'aria-hidden': true,
                  }),
                  filters.map(([k, label]) => h('button', {
                    key: k || 'all', type: 'button', className: kind === k ? 'on' : undefined,
                    'aria-pressed': kind === k ? 'true' : 'false',
                    onClick: () => setKind(k),
                  }, label))),
                hasTagFilter ? h('div', { className: 'mbx-tagrow' },
                  tagSel.map(t => TagChip({
                    tag: t, color: colorOf(t), state: 'on', title: T.tagHint, onClick: cycleTag, onExclude: excludeTag,
                  })),
                  tagExc.map(t => TagChip({
                    tag: t, color: colorOf(t), state: 'off', title: T.tagHint, onClick: cycleTag, onExclude: excludeTag,
                  })),
                  noTags ? h('button', {
                    type: 'button', className: 'mbx-pill on', onClick: () => setNoTags(false),
                  }, zh ? '未打标 ×' : 'Untagged ×') : null,
                  tagSel.length >= 2 ? h('button', {
                    type: 'button', className: 'mbx-pill' + (tagAll ? ' on' : ''), onClick: () => setTagAll(v => !v),
                  }, tagAll ? T.tagAllBtn : T.tagAnyBtn) : null,
                  h('button', { type: 'button', className: 'mbx-btn mini', onClick: clearTags }, T.tagClear)) : null,
                (entries.length < matched || hasAnyFilter)
                  ? h('span', { className: 'mbx-count' },
                    entries.length < matched ? `${entries.length} / ${matched}` : T.tagMatch(matched)) : null,
                h('div', { className: 'mbx-viewseg', role: 'group', 'aria-label': zh ? '切换布局' : 'View layout' },
                  h('button', {
                    type: 'button', className: layoutMode === 'list' ? 'on' : undefined,
                    title: T.viewList, 'aria-label': T.viewList, 'aria-pressed': layoutMode === 'list' ? 'true' : 'false',
                    onClick: () => setViewMode('list'),
                  }, ListIcon()),
                  h('button', {
                    type: 'button', className: layoutMode === 'grid' ? 'on' : undefined,
                    title: T.viewGrid, 'aria-label': T.viewGrid, 'aria-pressed': layoutMode === 'grid' ? 'true' : 'false',
                    onClick: () => setViewMode('grid'),
                  }, GridIcon()))),
              err ? h('div', { className: 'mbx-banner', role: 'alert', 'aria-live': 'polite' }, err,
                h('button', { className: 'mbx-btn mini', onClick: () => loadPage('first') }, T.retry)) : null,
              h('div', { ref: streamRef, className: 'mbx-stream' + (layoutMode === 'grid' ? ' grid' : '') + (loading && !entries.length ? ' busy' : loading ? ' switching' : '') + (selected.length ? ' selecting' : ''), 'aria-busy': loading ? 'true' : 'false' },
                !entries.length && !loading ? h('div', { className: 'mbx-card mbx-empty' },
                  h('div', { className: 'ico' }, BookmarkIcon({ size: 28 })),
                  hasAnyFilter ? h('div', { className: 'big' }, T.noResult)
                    : h('div', { className: 'big' }, T.emptyHero),
                  !hasAnyFilter ? h('div', { className: 'small' }, T.emptyGo) : null,
                  hasAnyFilter
                    ? h('button', { type: 'button', className: 'mbx-btn mini', onClick: clearAllFilters }, T.clearAllFilters)
                    : h('button', { type: 'button', className: 'mbx-btn primary mini', onClick: () => selectTab('capture', { focusInput: true }) }, T.emptyBtn))
                  : groups.map(g => h('div', { key: g.k },
                    h('div', { className: 'mbx-day' }, g.label, h('i', null, g.rows.length + ' ' + (zh ? '条' : 'notes')), h('span', { className: 'ln' })),
                    h('div', { className: 'mbx-group-items' },
                      g.rows.map(e => h(Item, {
                        key: e.id,
                        entry: e, open: openId === e.id, full: fulls[e.id], loadingFull: !!loadingFull[e.id],
                        selectedSel: selected.includes(e.id), armed: armedId === e.id,
                        onToggle: () => toggle(e.id),
                        onSelectChange: () => setSelected(s => s.includes(e.id) ? s.filter(x => x !== e.id) : [...s, e.id]),
                        onDelete: del, onTag: cycleTag, onTagExclude: excludeTag, tagView, tagCloud: cloud,
                        onAsk: (text) => askEntry(e.id, text, !!e.private),
                        askBusy: !ready, ask: askText, setAsk: setAskText,
                        askNote: askNotes[e.id] || null,
                        onImage: (a) => openImage(e, a),
                        editing: editId === e.id, edit, setEdit,
                        onEdit: () => startEdit(e.id), onCancelEdit: () => { setEditId(null); setEdit(null) },
                        onSaveEdit: saveEdit, onTogglePriv: (on) => togglePriv(e.id, on),
                        onReloadFull: () => reloadFull(e.id), onPrefetch: () => prefetch(e.id),
                      })))))),
              entries.length && entries.length < matched ? h('div', { className: 'mbx-morerow' },
                h('button', { className: 'mbx-btn', disabled: loading, onClick: () => loadPage('more') }, T.more)) : null,
              selected.length ? h('div', { className: 'mbx-bulk', role: 'region', 'aria-label': T.bulkCount(selected.length) },
                h('span', { className: 'mbx-bulk-n' }, T.bulkCount(selected.length)),
                h('button', {
                  type: 'button', className: 'mbx-btn primary',
                  onClick: () => {
                    selectTab('ai')
                    if (deckRef.current && deckRef.current.scrollIntoView) deckRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                  },
                }, T.bulkAi),
                h('button', { type: 'button', className: 'mbx-btn', onClick: () => setSelected([]) }, T.bulkClear)) : null),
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
