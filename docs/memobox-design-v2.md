# Memobox 功能设计文档

> 版本 v2.0（决策已确认） · 2026-12-02
> 状态：v1 已安装运行（保持，作为兜底）；v2 实施中
> 包：`dsh-memobox`（发布名；开发期以本地目录 link 安装，旧名 `@local/memobox`。仓库根即包根，源码 [../index.js](../index.js)，已在 DSH Desktop 0.3.0-rc.2 上验证，`engines.dsh: ">=0.2.2-rc.5 <0.4.0"`）

## 0. 已确认的产品决策（2026-12-02，用户拍板）

| # | 决策 |
|---|---|
| D-1 | 视图定名 **MemoBox**（左栏条目文案 `MemoBox`） |
| D-2 | 左栏位置：自动化任务（schedule, order 10）之后 → `sidebar.panellist` **order 20** |
| D-3 | 分析会话：**复用一条专用会话**（sessionId 持久化在 `notes/meta.json`），后续按实际体验再调整 |
| D-4 | 结果呈现 **直接对齐宿主对话页**（嵌入式原生 Conversation，见 §5-G2/D4'），不做轻量渲染中间态 |
| D-5 | 设置分区**保留为兜底**（防左栏注册失败），后续版本视情况移除 |
| D-6 | 流程约定：**所有待办与设计变更持续回写本文档**（§7 待办与变更日志） |
| D-7 | **二次编辑**（2026-12-07 确认）：update 合并语义；UI 与工具通道均可编辑，但**解除私密仅 UI** |
| D-8 | **私密条目**（2026-12-07 确认）：v4 采用「明文 + AI 隔离」（服务端硬过滤），本地加密列 v5 |
| D-9 | **发送前范围确认**（2026-12-07 确认）：**每次必确认**；范围=选中/筛选/近7天/单条；内容内联进提示词，模板不再引用数据目录 |
| D-10 | 私密速记语法（2026-12-07 确认，用户提议）：`/note ? 内容` 与 compose 里 `? ` 前缀 → private；compose 另有 🔒 勾选 |
| D-11 | **update 不回显**（2026-12-07）：agent 通道 `update` 命中私密条目时只回确认对象（id/private/updated/updatedAt/note），**绝不回显正文与标签**——修复 v4 的泄漏面 |
| D-12 | **路径栅栏**（2026-12-07）：`ctx.tools.guard()` 单调拒绝任何参数中出现数据目录的工具调用（read/grep/glob/pwsh/write/…），`fence: false` 行配置可关；定位为纵深防御，硬边界仍是服务端过滤 + v5 静态加密 |
| D-13 | **私密开关重做**（2026-12-07，用户反馈「勾选框太丑」）：compose 改用 **封存开关（seal pill）**——挂锁开/合图元 + 高亮填充 + 卡片描边与左缘色带 + 主按钮文案变「存为私密」+ 提示语切换；状态**常驻锁定**并写入 `meta.prefs.privMode`；编辑态/详情锁/范围确认条统一同一控件语言 |
| D-14 | **列表与详情去重**（2026-12-07，用户反馈「展开后正文又展示一遍」）：折叠行 = 2 行摘要（弱化墨色）+ 缩略图 + 徽章；**展开后行内容整体让位给详情**，正文只在详情里渲染一次（选择框移入详情 meta），不再有"标题" |
| D-15 | **缓存失效即重取**（2026-12-07，用户截图报「改私密后这条什么都不显示」）：任何改动条目后**不得只删 `fulls[id]`**——展开态下 `open && !full` 会渲染空卡片；统一走 `reloadFull(id)`，并在 Item 里补「详情没加载上 + 重试」兜底，空白态从此不可达 |
| D-16 | **编辑必须从全文取种**（2026-12-07，修 D-15 时顺带查出的静默数据损坏）：`startEdit` 原先用**列表行**播种，而行 `text` 是 `oneLine(…,160)` 的压平截断——长条目点「编辑」再保存会把正文截成 160 字。改为 `startEdit(id)` 只从 `fulls[id]`（详情全文）取种，取不到就不进入编辑态 |
| D-17 | **发布形态**（2026-12-07 确认）：改名 `dsh-memobox`、版本 4.1.1 首包（现为 4.3.3）、MIT、`engines.dsh ">=0.2.2-rc.5 <0.4.0"`（区间放行 + 差分复核，见 D-29）；**暂不发 registry**，分发走「本地目录安装」（tarball 作版本快照，已实测可装）。详见 §10 |
| D-18 | **展开不闪烁**（2026-12-07，用户反馈「第一次点开条目会闪一下，第二次正常」）：折叠行内容让位给详情的条件从 `open` 改为 **`open && full`**（`rowVisible = !open || !full`）——详情没到手时行内容继续留在屏上，只多一条 `mbx-pending` 提示线，杜绝"塌成一行再撑回来"；另加 **hover/focus 预取**（`prefetch` + `inflight` 去重），常见路径连 loading 帧都没有。状态矩阵四格必须都非空：折叠×有缓存、展开×无缓存、展开×有缓存、折叠×无缓存 |
| D-19 | **撤销 D-5：移除设置分区**（2026-12-08，用户明确要求「设置中的 memobox 视图就不要了，只在主界面有视图和菜单」）：删掉 `settings.section` + `settings.section.icon` 两处注册与 `dsh.client.inject` 里的 `dsh-client-ui-settings`；视图唯一入口 = 左侧栏 MemoBox（`sidebar.panellist` order 20）+ 中央 `main` 面板。**代价**：v2 时代留的"左栏注册失败则设置分区兜底"逃生门没有了——宿主升级后若这两个 slot 契约变化，UI 会整体消失（`/note`、`/notes`、`memobox` 工具与数据不受影响）。因此把「左栏条目 + 中央视图存在性」列入宿主升级回归清单 |
| D-20 | **标签体系 v6a（2026-12-08 实施）**：① 正文内联 `#词` 自动成为标签（UI 通道 + `/note`；**agent 工具通道不解析**，模型必须显式传 `tags`，避免把 `C#`、`#1` 误当标签）；② `list/search` 支持 `tags / tagOp(all|any) / excludeTags / noTags`，标签行本身即筛选器（点=包含，再点=排除，三下取消），不再"点标签=变搜索词"；③ compose 有**候选气泡**（前缀 > 近似 > 包含，Tab 补全）+「新建标签」虚线条，让复用成为默认路径；④ 写入归一化 `meta.tagPrefs.aliases`（碎片拼写在 add/update/annotate 时折叠到规范标签）；⑤ `stats` 新增 `tagCloud`（全部标签 + count + lastAt + color）与 `untagged` 计数 |
| D-21 | **彩色标签**（2026-12-08，用户要求"多点色彩、同一标签颜色一致、避免很暗、多巴胺"）：颜色由 **Host 分配并持久化**在 `meta.json tagPrefs.colors`，规则 = 全色相随机 + 与已用色相保持 ≥30° 间隔 + `S 0.66-0.86 / L 0.56-0.66`（数学上保证最亮通道 ≥0.85，永不出暗色）；UI 用 `color-mix(标签色 74%, label-primary)` 前景 + 6px 圆点，因此**深浅主题都可读且零新增字面色**；`--tg` 未设时自动退回中性芯片样式 |
| D-22 | **私密条目的标签不开放给 agent**（2026-12-08，用户拍板"暂时不开放"）：`compact()` 对私密行返回 `tags: []`，`stats` 的 `tagCloud/untagged` 在非 UI 通道**不计私密条目**，标签筛选也不能把私密行筛出来。理由：`#合同`、`#裁员` 这类标签的重复出现本身就是生活轨迹，属于元数据泄漏面。将来若要开放，做成显式开关而不是默认 |
| D-23 | **正文里的标签高亮 = 镜像药丸，不隐藏真实文字**（2026-12-08，用户要求「识别到的 `#XXX` 整体变绿，比下方提示更明显」）：在 textarea **下面**放一个同度量的 mirror，只给识别到的 token 画 `mark` 背景（圆角 + 1px ring），**textarea 自己的文字照常渲染**，所以 IME 拼音合成、原生光标、选区高亮全部保持原生。为什么不照用户字面意思把文字变绿：那需要把 textarea 文字设成 `color: transparent`，而 v3.2/v3.3 已经在本 Electron 上验证过这条路（双光标压不住、覆盖层类名冲突导致列表全乱）并回滚；更关键的是**中文输入法合成期间文字会完全不可见**，那是比"不够显眼"严重得多的退化。颜色语义：已有标签 → 用该标签自己的持久色；**没见过的词 → 绿色（state-success）表示"这将是新标签"**，与候选气泡的虚线「新建」项同一语义。想改成"一律绿色"只需把 `--hl` 固定为 success（一行） |
| D-24 | **记录与 AI 分析合成一张「页签卡片」**（2026-12-09，用户提出「这两个模块放着很占地方，改成页签切换：左页签=输入此刻内容，右页签=AI 分析，因为 AI 分析不太常用」）：`Compose` 与 `AiBand` 从「上下两张卡」改为**一张卡两个页签**（`.mbx-deck` + `.mbx-tabs`：`写下此刻` / `AI 分析`；页签做成卡片目录柜的**索引页签**——活动页签填成正文底色并吃掉下缘细线，与卡片身体连成一体）。六条落地约束：① 两个 pane **始终挂载**，非活动侧只加 `hidden`——卸载会丢草稿、待发图片和已锁定的私密封存，这是页签改造最容易踩的坑；② 默认停在「写下此刻」且**不持久化**（分析是偶发差事，不该成为落地页；这与 `prefs.privMode` 的常驻锁定相反，因为那是"连记多条"的场景）；③ 页签内的分析动作（模板/自定义指令）一律 `selectTab('ai')`，**范围确认条搬进分析 pane**——否则从列表深处发起时确认条会开在屏幕外，点击看起来毫无反应（原设计里「就这条问 AI」也走这条路，D-25 已把它单独拆出原地发送）；④ 有待确认范围时分析页签带一个品牌色圆点（+ 选中条数 `· n`），切走也不丢线索；⑤ 键盘走 WAI-ARIA tabs 模式（←/→/Home/End + roving tabIndex + `aria-controls`/`aria-selected`），**只有点击**页签才把光标交给输入框，方向键不抢焦点（否则连按两下方向键第二下就落到 textarea 里）；⑥ 私密封存的外显从「卡片描边变 warn」改成 pane 内**暖色水洗 + 左缘 2px 色带**（卡片描边现在归共用卡片所有，不能再由 compose 自己翻色）。收益：1120×1040 下时间线首行 550px → 446px（+104px 内容），且 AI 常驻文案（标题、4 个模板、自定义输入、重置）不再长期占版面。代价：多一次点击；草稿在切换期间不可见（但不丢）；`AiBand` 里的 `AI 分析` 小标题删除（页签已经说了），位置让给一句范围规则提示 |
| D-25 | **单条提问不再「确认范围」**（2026-12-09，用户反馈「我针对单条问的时候点了发送，它再跳回 AI 分析让我确认，很奇怪；意图已经非常明确，还要确认就是多余，而且界面抖一下，用户以为有 bug」）：单条提问的范围由**入口位置**表达——你就是在这一条的详情里打的字。所以：① 非私密条目**直接发送**，页签不动、滚动不动，结果行「已发送到分析会话 · 右栏可查看进度」出现在你打字的输入框**下方**（回调 ref 把它滚进视野；之所以放下面而不是上面：出现在输入框上方的元素会把正在输入的那一行顶下去，那正是用户抱怨的「抖」）；② **私密条目仍要一次确认**（D-8 的硬边界不能松），但确认条也**在原地**出现（输入框下方的 warn 色条），确认后同样原地发送，不跳页签；③ `ScopeBar` 删掉「仅这一条」模式（`T.scopeOne` 一并删除），它只服务批量范围（已选中 / 当前筛选 / 最近 7 天）；④ 两条发送路径共用 `scopePrompt()` 拼提示词，避免同一请求在会话里出现两种方言。代价：范围确认在单条场景下让位给「入口即范围」，这条边界要写清——单条提问恒等于你正看着的那一条，不可能指向别处 |
| D-28 | **关闭全部私密→AI 通道（覆盖 D-9 / D-25 的私密例外）**（2026-12-10，用户拍板「私密内容既然 Agent 看不见，就不该再有问 AI 或发给 AI 的通道，只有改为公开才能给 AI 看」）：① 展开的私密卡片隐藏「就这条问 AI」输入框，改为安静提示（需先点右上角「私密」解封）；② `ScopeBar` 移除「包含私密条目」开关，批量范围恒定过滤掉所有私密条目；③ `askEntry` / `sendSingle` / `scopePrompt` / `confirmScope` 全部加代码级 `!private` 硬过滤兜底。代价：分析原本标为私密的条目需多一步「手动解除私密」，换取绝对清晰、零误发风险的隐私心智 |
| D-29 | **`engines.dsh` 采用「区间放行 + 差分复核」（v4.3.3 定稿）**（2026-12-14 起，2026-12-16 修正）：过程是两次踩坑换来的——v4.3.1 沿用旧习惯放宽成 `<0.4.0`，用户质疑「0.4 没得验证凭什么放行」；v4.3.2 遂收窄成 `<=0.3.0-rc.1`，两天后宿主升到 `0.3.0-rc.2`，插件被宿主按版本门整条剔除（`rows: []`，左栏入口、中央视图、`memobox` 工具一起消失）。**结论：上限贴着「最新验证版」写是错的**——预发布版迭代以天计，每发一个 rc 就要改一次版本、重打一次包，维护成本全转嫁给用户。v4.3.3 改回 `>=0.2.2-rc.5 <0.4.0`，配套的纪律是**每次宿主升级后逐条比对新增的差分升级指南**：0.2.2-rc.5→0.3.0-rc.2 全程只有 `tool-registry-roots` 触及本插件，且删的是 `register(tool, { when })` 条件注册，本插件用无条件 `ctx.tools.register` 不在名单；`webServer.register`/`ctx.commands.register`/`ctx.tools.guard` 三面零破坏；React 18→19 不影响工厂式 `require('react')`；`v0.3.0-rc.1` 与 `v0.3.0-rc.2` 两版指南均未触及本插件接口。代价（诚实写出）：`<0.4.0` 在 semver 下连 `0.4.0-rc.1` 都放行，所以真正接近 0.4 时必须重跑本节流程；区间内未逐一验证的版本，靠的是差分指南零触及这一证据，不是实测 |
| D-26 | **组件调用归位（工程，2026-12-10）**：`Compose/AiBand/ScopeBar/Item/ItemDetail/View` 原先被当普通函数调用，hooks 实际挂在父组件上——面板一旦改成条件渲染就会 hook 顺序错乱、整块白屏（v2.3 事故形态）。全部改成 `h(Comp, props)`（`Item` 的 `key` 移进 props），`SafeView` 也改为 `h(View, {})`。**行为零变化**；`hidden` 保持挂载降级为产品选择（草稿不丢），不再是正确性约束。代价：diff 触及 6 个调用点，必须靠 harness 证明。同批修好 `dev/browser.mjs` 的 playwright/浏览器解析（本机 playwright 在 DSH checkout 的 `.pnpm` 里，裸 `import('playwright')` 必失败 → 上个会话因此差点跳过 UI 验证） |
| D-27 | **边注改回可读的正文字 + 卡片区分「按钮区」与「阅读区」**（2026-12-10，用户反馈两条：①「AI 标注是斜体、字体很奇怪、根本看不清」；②「复制 AI 标注某一行时，选中后会触发条目折叠，根本复制不了；不要新增按钮」）：① 斜体是浏览器给**中文**强行倾斜的假斜体，`--serif` 在 13px 下倾斜后就是一团糊——边注改为**继承 UI 无衬线 + `font-style: normal` + 13.5/21px + `label-primary`**，「边注」这个身份改由左侧细竖线 + 等宽时间戳承担（结构叙事，不靠字形）。② 折叠热区不再包含阅读文字：`cardClick()` 对 `.mbx-full` / `.mbx-annitem` 内的点击**直接返回**，且只要**存在非空选区**就一定不折叠（覆盖"从文字拖选到文字外松手"的情形）；折叠手柄改为**卡片信息条**（id/时间那一行，`cursor: pointer` + `title`）与 **Esc**，日志/输入框/按钮各自 `stopPropagation` 不变。这样双击选词（第一次 click 不再折叠）、拖选、三击选段都能用，且**没有新增任何按钮**。同一处根因还揪出一个更隐蔽的洞：`onKeyDown` 同样走冒泡，在「就这条问 AI」输入框里**打空格会折叠卡片并吃掉那个空格**，按 Esc 也会折叠——现在键盘折叠只在卡片自身持有焦点时生效（`ev.target === ev.currentTarget`）。代价：折叠从「点卡片任意处」收窄为「点信息条 / 按 Esc」，需要在 README 写一句；harness 新增 `detail.mjs`（14 项）把字形、拖选、双击、信息条、Esc、正文点击、输入框空格/ Esc 七条路径钉住 |

---

## 1. 背景与产品目标

用户的现状习惯是把灵感、链接、截图随手发进微信「文件传输助手」。目标是把这个角色搬进 DSH，并更进一步：**记录只是入口，终点是 AI 知识库**。

三层递进：

| 层 | 能力 | 用户价值 |
|---|---|---|
| L1 收藏 | 随手记文字/链接/图片/文件，本地持久化 | 不再丢东西，数据是自己电脑上的普通文件 |
| L2 视图 | 左侧栏一等视图：浏览、搜索、筛选、展开、管理 | 像收藏夹一样可逛、可整理 |
| L3 智能 | 在视图内直接驱动 DSH 原生 Agent：一键分析、流式看结果、AI 批注回写条目 | 收藏之间长出关联，知识库自我生长 |

v1 交付了 L1 的全部 + 一个过渡性的浏览界面（设置分区）。v2 的主题是 **L2 的一等视图形态 + L3 的视图内 Agent 编排**。

## 2. v1 现状盘点（保持不动的部分）

**数据层**（核心资产，v2 完全复用）：

```
~/.dsh/notes/            ← dataDir，插件行 config.dataDir 可改
  notes.json             ← { version:1, entries:[ {id, createdAt, text, url,
                             tags[], attachments[], annotations[], source} ] }
  images/  files/        ← 副本附件（文件名 = 条目id-序号.扩展名）
```

- 普通文件存储：任何 Agent 的 read/grep 可直接 bulk 分析，不依赖插件工具；删插件不删数据。
- 原子写（tmp+rename）、损坏自动备份为 `notes.json.broken-*` 并从空库继续。

**入口**：

| 入口 | 形态 | 状态 |
|---|---|---|
| `/note <文字或链接>`（可带粘贴图片/附件） | 任意会话输入框的 slash command，URL 自动识别 | ✅ 已注册 |
| `/notes` | 最近 15 条速览 | ✅ 已注册 |
| `memobox` 工具 | add/list/get/search/annotate/delete/stats，供 AI 读写 | ✅ 已注册（新会话可见） |
| `POST /memobox/rpc` + `GET /memobox/asset` | 同源 JSON RPC + 附件回读（v2 视图的数据通道） | ✅ 已验证 |
| 设置 → 「收藏与备忘」分区 | 添加/搜索/展开详情/批注展示/删除 | ✅ 过渡形态 |

**已验证**：CRUD 全链路、图片落盘回读、Origin 跨源拒绝、路径穿越防护、超限/空附件的 `skipped` 报告、UX 评审（1 blocker + 7 major 已修复）。

## 3. v2 设计目标

### G1 一等视图（左侧栏入口 + 中央面板）

DSH 的左侧「菜单栏」是 **panel list**（`Plugins`、`定时任务` 的入口就挂在这里），点条目后中央区域（`main` keyed slot）渲染对应面板。机制与判例：

- `dsh-client-ui-layout/client/AppFrame.tsx:46-49`：`renderSlot('main', {}, { entryKey: activePanelId ?? 'conversation' })` — 中央面板按选中的 panel id 分发，`null` 时回到对话。
- `dsh-client-ui-layout/client/service.ts:36,72-77`：`ctx.layout.selectPanel(panelId | null)`，未注册的 key 抛错。
- 判例（第一方完全相同的双注册）：
  - `dsh-client-ui-plugin-manager/client/index.ts:133`（main key）+ `:168`（`sidebar.panellist` order 0）
  - `dsh-client-ui-schedule/client/index.ts:219`（main key）+ `:241`（`sidebar.panellist` order 10）
- 实时 Slot 树验证：`main` 的 keyDomain **open**（现仅占用 `conversation`），`sidebar.panellist` kind=list, scope=root, replaceRisk=none（图标内容组件收 `{size, active}` owner props），`sidebar.panellist.actions` 提供条目右键 More 菜单行。

注册形状（安装型 bundle 的 client.js，真实 client ctx）：

```js
// 中央面板
ctx.slots.inject('main', () => ctx.slots.register(
  { name: 'main', key: 'memobox' }, MemoBoxView))
// 左侧栏条目（id 与 main key 对齐；点击行为由宿主 SidebarRoot 完成）
ctx.slots.inject('sidebar.panellist', () => ctx.slots.register(
  { name: 'sidebar.panellist', id: 'memobox', order: 20, label: () => T.section }, PanelIcon))
```

**设计决策 D1**：新视图沿用 v1 的 RPC 数据层与双语/主题 token 约束；把「收藏浏览」的完整形态做进 main 面板（布局更宽、可以分栏），设置分区保留为轻量入口并加「打开完整视图」按钮（`ctx.layout.selectPanel('memobox')`），避免功能两处维护——浏览核心组件两边共享。

### G1 视图布局

```
┌───────────────────────────────────────────────────────────┐
│ [工具条] 搜索 · 标签 chips · 类型筛选(全部/链接/图片/文字) ·      │
│          [+ 快速记录] · [AI 分析 ▾] · 统计徽章 N 条/本周 +k    │
├──────────────┬────────────────────────────────────────────┤
│ 收藏流(时间线)  │  详情区(选中条目)                              │
│ · 卡片:日期 摘要 │   全文(链接可点) · 图片大图 · 附件 · 标签         │
│   缩略图 标签    │   ✦ AI 批注列表(时间序)                        │
│ · 无限滚动+计数  │   [让 AI 就这条提问…] 输入框                    │
│ · 多选(批量送AI) │   [分析这条] [找关联] 按钮                      │
├──────────────┴────────────────────────────────────────────┤
│ (右侧抽屉,用时滑出) AI 任务面板:                                  │
│   当前分析会话状态 · 流式结果 · [在宿主对话中打开] [中断]            │
└───────────────────────────────────────────────────────────┘
```

窄屏（<900px）降级为「列表 ↔ 详情」两级切换。

### G2 视图内驱动 Agent（核心诉求）

Client 插件可用真实 ctx 的 **`ctx.remote.session` / client 侧 `sessions` 服务**原生操纵 Agent（出处 `dsh-api-session-controller/client/sessions/manager.ts:490-526`、`session.ts:270-323`、`transport.ts:172-221`）：

| 操作 | API | 说明 |
|---|---|---|
| 建/复用分析会话 | `remote.session.create({ cwd?, sessionId?, agentPreset? })` → `{ sessionId }` | 可指定 preset（见 G3）；返回可复用的空会话 |
| 发任务 | `remote.session.prompt({ requestId, sessionId, mode:'queue'|'steer', content: PromptContentPart[], clientTimeZone }, signal)` | content 支持 text/图片/文件 part |
| 实时取流 | `remote.session.follow({ address, activate:true, assistantStream:true, ... }, signal)` → snapshot / assistant-stream / event 帧 | 增量日志 + token 级流 |
| 分页历史 | `remote.session.page({ address, throughSeq, ... })` | 冷开回读 |
| 中断 | `remote.session.cancel({ sessionId })` | 任务面板的「停止」 |

**设计决策 D2（已确认）**：默认复用**一条专用「MemoBox 分析」会话**（sessionId 记在 `~/.dsh/notes/meta.json`），所有分析任务以 `queue` 模式排队进入——AI 对收藏库的上下文跨任务累积、宿主会话列表可回看追问。设置分区与视图中提供「重置分析会话」逃生门（清 meta，下次重建）。

**设计决策 D3 — 任务提示词模板**（视图内置动作，全部走同一条 prompt 通道）：

| 内置动作 | 提示词骨架（可编辑） |
|---|---|
| 周报回顾 | 「统计本周新增收藏（stats/list），归纳 3 个主题趋势，annotate 重点条目」 |
| 找关联 | 「通读最近 N 条（可 grep 数据目录），找出跨条目的隐含关联与可行动项，逐条 annotate」 |
| 单条深挖 | 「收藏 mmxxxx 讲了什么？与库里哪些条目相关？给出 3 个追问」 |
| 精选灵感卡 | 「从收藏里挑 5 条最有价值的，说明理由，存成一条『灵感卡』条目(source:analysis)」 |
| 批量送分析 | 多选条目 → 「围绕这些条目…」（ids 直接写进 prompt，AI 用 get 取全文） |

**设计决策 D4'（取代 D4，按 D-4 确认）**——宿主级一致的嵌入式对话，机制已按第一方判例完整核实（`dsh-client-ui-subagent/client/sidebar-chat/index.tsx:1-199`、`dsh-client-ui-deliverables/client/index.ts:80-89`、`dsh-client-ui-open-in-app/client/context-menus.tsx:118,193`），五件套：

1. **资源地址**：`dsh-resource://memobox/session/<sessionId>`；
2. **资源 provider**：`ctx.resources.register({ protocol:'memobox', *open(addr,{signal}) { const reference = ctx.sessions.retain(<会话地址>, { source:'memobox', signal }); try { yield { ok:true, value:{ address, reference } }; await waitAbort(signal) } finally { reference.release() } } })`（`sessions.retain` 的确切入参在实现时对照 `ISessions` 验证）；
3. **tab 类型**：`ctx.sidebarRightTabs.register({ id, kind:'memobox', patterns:['dsh-resource://memobox/session/**'], canOpen, title })`；
4. **tab body**：注册 `sidebar.right.pane.tab`（key=tab id；声明 `children:{ 'memobox.chat': { kind:'single', scope:'session' } }`）——该 slot 是 session scope，运行时注入 `useResource/useTabInfo/SessionProvider/renderSlot`；组件内 `resource.value` 就绪后 `<SessionProvider session={reference}>{renderSlot('memobox.chat',{})}</SessionProvider>`；
5. **对话面板**：注册 `'memobox.chat'` 内容，组件收 `useSession/useConversation/useSessions/renderFactorySlot`，照抄判例的 phase 推导后 `renderFactorySlot('conversation.content', { variant:'embedded', phase, hero }, { slots:{ views: FixedChatConversationView } })`，`FixedChatConversationView = props => props.renderSlot('conversation.session', { view:'chat' })`。

效果：在 MemoBox 视图点「AI 分析」→ 确保专用会话存在并向其 `prompt` → `ctx.sidebarRight.openResource('dsh-resource://memobox/session/<id>')` → 右侧栏出现一条宿主级原生对话 tab（与主对话同一套 Conversation 装配，含输入框可持续追问）。保底动作：任务面板提供「在主对话中打开」（左栏选中该会话）。

**回流**：AI 的 `annotate/add` 通过 memobox 工具写库 → 视图 5s 轮询 `stats`（`lastAt`/`total`/`weekAdded` 变化即刷 + follow 帧到达时也刷）。

### G3 知识库生长（v3 展望，只列不展开）

- **策展人 preset**：Host 侧 `ctx.agentPresets.register(…)` 一个「Memobox 策展人」preset（限定 fs/web_fetch/memobox 工具 + 策展 system prompt），`create({ agentPreset: 'memobox-curator' })` 直接用——分析行为与标准会话隔离。
- **定期分析**：与 DSH 定时任务（schedule_create）文档级打通：一键生成「每周日 21:00 回顾我的收藏并 annotate」的定时任务（用户确认后创建）。
- 关联视图（标签共现/时间热力）、导出（Markdown 知识库/Obsidian vault）、图片 OCR。

## 4. 技术实施要点（v2）

1. **bundle 结构不变**：仍是一个 client.js + 一个 index.js；main 面板与设置分区共享组件工厂（`buildView(ctx, opts)` 内部函数），样式类前缀统一 `.mbx-`，只用 `--dsw-alias-*` token（现有清单：bg-base/layer-1/layer-2/overlay、border-l1/l2、brand-primary、label-primary/secondary、state-error/idle/success/warn）。
2. **client 依赖声明**：factory 返回 `inject: ['slots', 'layout', 'remote', 'remote.session', 'sessions']`（`ctx.get()` + undefined 判断做软依赖，layout/remote 缺失时退化为设置分区形态）。`package.json dsh.client.inject` 增列 `@deepseek-ai/dsh-client-ui-layout`、`@deepseek-ai/dsh-client-ui-sidebar`、`@deepseek-ai/dsh-api-remotes`（只影响激活排序）。
3. **数据层增量**：新增 `meta.json`（`{ analysisSessionId, lastAnalysisAt, prefs }`）；`/memobox/rpc` 增 `meta.get/meta.set`、`list` 支持 `since`/`kind` 过滤、`stats` 增 `weekAdded`。
4. **Agent 编排层**（client 内新模块）：
   ```
   TaskRunner(sessionId, promptParts):
     ensure()  → meta.get → create(queue)/复用 → meta.set
     run(tpl)  → remote.session.prompt(mode:'queue', content:[text 模板+ids])
     open()    → remote.session.follow(assistantStream:true, activate:true)
                 AbortController 绑定面板生命周期；断线 → 重连 page() 补齐
     stop()    → remote.session.cancel
   ```
   fold 规则：`assistant/message`(或流帧)→流式文本；`tool/call+result`→「工具: memobox.annotate ✓」摘要行；`turn/end`→完成态 + 刷新收藏列表。
5. **风险与边界**：
   - `main`/`sidebar.panellist` 是宿主第一方页面同款机制，但属跨包私有契约——把注册做成失败静默降级（try/catch + ctx.get 判空），分区入口永远兜底；
   - 多页面 peer 同时开面板：follow 是 per-peer 流，各页独立，无冲突；
   - 分析会话写库仅通过 memobox 工具（受 guard/审批体系约束），插件不加特权通道；
   - 不新增会话事件类型（遵守 practices：session log 是 source of truth，插件数据在自己的存储）。

## 4.6 宿主对齐设计值（v2.2，来源 `dsh-client-ui-plugin-manager/src/client/PluginManagerPage.module.css`）

| 项 | 值 |
|---|---|
| 页面 | `max-width: 960px` 居中；水平内边距 `clamp(20px, 4vw, 44px)`；顶部 26px、底部 56px |
| 标题 | 页题 20px/500/28lh；节题 14px/500；正文 13–13.5px/20lh；meta 11.5–12.5px `label-secondary/tertiary` |
| 圆角 | 卡片 `--dsw-radius-xl`；控件 `--dsw-radius-md`；小按钮 `--dsw-radius-sm`；pill 999px |
| 描边 | hairline `0.5px`，色 `--dsw-alias-border-l2`（卡片）/`l3`（图标框）；hover `l3` |
| 列表 | 行间 `gap: 2px`，行 `padding: 12px 8px`，hover/选中整行 `bg-layer-1`；缩略图 40px `radius-md` 0.5px l3 框 |
| 等宽 | 条目 id 用 `--dsw-font-mono, ui-monospace…` 11–11.5px（宿主 rowModule 同款） |
| 签名元素 | 按日分组 sticky 日期头（12px/500，含条数）——收藏天然是时间流，分组即信息本身 |
| 动效 | 仅 hover 120ms 背景过渡；`prefers-reduced-motion` 全关 |
| 控件 | 按钮/输入高 30px（mini 26px）；主按钮 brand-primary + 白字；焦点环 `outline 2px color-mix(brand 45%)` |
| 空态 | 引导行动而非摆烂文案（书签大图标 + 「第一条：写点什么，或粘贴一张图」） |

## 4.7 视觉语言（v2.7，frontend-design 流程产出）

**概念：卡片目录柜（Commonplace / Index-card cabinet）**——收藏的本质是"随手记下、日后重读"的条目卡片，设计从卡片柜与手记的语汇出发，而非通用 dashboard。

| 轴 | 决定 |
|---|---|
| 字体三角色 | **衬线**（`ui-serif, Georgia, Noto Serif SC…`）只用于"内容"：条目正文、详情原文、边注——被收藏的文字值得当文章读；**等宽**（`--dsw-font-mono`）用于"工具"：眉题、账本、日期头、时间、条目 id、计数——柜子的标签纸质感；**无衬线**（宿主默认）只留给控件。字阶 26/17/14.5/12.5/11.5/10.5 |
| 配色 | 零新色：全部 `--dsw-alias-*` + `color-mix` 派生；语义节点色（链接=brand、图片=success、文字=l3）只出现在 9px 结点上 |
| 布局 | 960px 单栏；流 = `58px 轨道 + 卡片` 网格：**轨道右缘 1px 竖线是时间装订线**，每条收藏在线上打一个类型结；日组头等宽 + 吸顶 + 向右延伸细线 |
| 签名元素 | **时间装订线 + 结**：滚动时线不断，结点标记类型，开合时结点被品牌色"点亮"——结构即内容（时间流），不是装饰 |
| 次级签名 | **边注 MARGINALIA**：AI 批注以衬线斜体 + 等宽时间戳呈现，像页边手写批注，与"原文"形成字面层次 |
| 动效 | 一处编排：空态/记录卡的等宽光标 `▍` 呼吸闪烁（打字机在等你），卡片 hover 140ms 描边渐变；`prefers-reduced-motion` 全停 |
| 文案 | 全行动导向：`收藏`/`找关联`/`就这条问 AI…`；空态邀请行动（`M E M O B O X ▍` + 第一条提示）；错误说明怎么办（重试按钮）而非渲染情绪 |
| 克制检查 | 去掉了空态的书签大图标（打字机行更强）；缩略图从右侧挤压改为卡内自然流；删除按钮 hover 才显形但 focus-within 可达 |

## 5. 分期计划（v2 已合并原 v2a/v2b，按 D-4 一次到位）

| 阶段 | 内容 | 验收 |
|---|---|---|
| **v2** | 左栏 `MemoBox` 条目（main order 20）+ 中央视图（时间线/详情双栏、搜索/筛选/标签/多选、快速记录）；meta.json + RPC meta 读写 + list since/kind 过滤；TaskRunner（复用专用会话 + 5 个内置分析模板）；右栏原生嵌入会话 tab（D4' 五件套）+「在主对话中打开」兜底；annotate 回流刷新；设置分区收敛为共享组件 + 兜底/降级 | 左栏出现 MemoBox → 一键「找关联」→ 右栏出现宿主级对话并流式输出 → 批注回写后视图自动刷新 |
| **v2.1** | UX 复审驱动的打磨：键盘流、窄屏两级布局、错误 banner、分页细节 | 复审通过 |
| **v3** | memobox-curator preset（`create({agentPreset})` 即用）、定时分析一键创建、关联视图/导出/OCR | 按用户反馈取舍 |

## 6. 已确认问题 → 见 §0；原开放问题 4（轻量渲染过渡）已被 D-4 否决

## 7. 待办与变更日志（持续维护）

### 待办
- [ ] **v4.2.2/v4.2.3 生效验证**（只需刷新页面）：① 记录卡上方出现 `写下此刻 | AI 分析` 两个页签，默认停在左边；② 敲一段字（带 `#标签`）后切到 AI 页签再切回来——草稿、预览芯片、锁定中的「私密」都还在，光标回到输入框；③ 点「周回顾」→ 停在 AI 页签，范围确认条出现在那张卡里；④ **单条**：展开某条 → 输入问题 → 发送，应**原地**出现「已发送到分析会话 · 右栏可查看进度」，页签与滚动都不动、没有范围确认条；⑤ 单条×**私密**：发送 → 输入框下方出现 warn 色确认条（取消/发送），确认后才发出；⑥ 待确认时切回「写下此刻」，AI 页签上应有一个小圆点；⑦ 键盘：Tab 到页签后按 ←/→ 能切换且焦点留在页签条上
- [x] **记录 / AI 分析合并为页签（2026-12-09，D-24）**：`client.js` 新增 `.mbx-deck`/`.mbx-tabs`/`.mbx-tab`/`.mbx-pane`，两个 pane 常挂载 + `hidden` 切换；范围确认条迁入分析 pane；点击才交还光标；私密封存外显改为 pane 内水洗 + 左缘色带。验证走 `dev/harness/fixture.mjs`（假数据、不碰真库）+ `dev/harness/tabs.mjs`（Chromium，21 项断言全绿：页签/ARIA/草稿存活/自动切换/键盘/私密封存/窄屏无横向溢出；`before.png` 从 `dist/dsh-memobox-4.2.1.tgz` 取旧 client 对照）
- [x] **标签体系 v6a（2026-12-08 实施）**：内联 `#词` → 标签、`list` 标签过滤（all/any + 排除 + 仅未打标）、compose 候选气泡与近似提示、`tagPrefs.aliases` 写入归一、`tagCloud/untagged`、彩色标签（Host 分配并持久化）。用户 2026-12-07 定调"标签作用应该非常大"，12-08 拍板：直接开干 v6a + 要彩色 + 私密标签不开放。详见 D-20/D-21/D-22 与 §11.6
- [x] **标签冷启动（可见部分，2026-12-08）**：8 条可见条目按确认表写回，`untagged` 归零，词表 13 个（形态 / 主题 / 场景三层的词表，具体内容属个人数据，不在此展开）。三层规则 = 形态（灵感/链接/截图）+ 主题（AI/工具/设计/产品）+ 场景状态（想去/待调研）；既有标签复用 v6a 自检时已分配的颜色，没有新造近义标签。**仍待用户手打**：2 条私密条目（agent 看不到内容）
- [ ] **v6b/v6c/v6d 待做**：标签级 `rename/merge/drop` + 预览 + 撤销（v6c 的核心，没有它"整理"仍是空话）；标签审计（本地相似+共现算法出合并建议）；可折叠标签侧栏与钉住；行内 `#想去⇄#去过` 一键切换（打卡场景）；ScopeBar 增加「仅某标签」范围；`/note` 的 `#` 已支持
- [ ] **v6a 生效验证**（需重载插件 + 刷新页面）：① 记录卡里敲 `#` 应弹候选、Tab 可补全、下方出现彩色预览芯片；② 保存后正文里不再有 `#词`，标签行出现彩色芯片且带计数；③ 点芯片 → 列表只剩该标签条目，再点变排除（划线+半透明），三下取消；④ 点「N 条还没标签」应筛出未打标的；⑤ 同一标签在行内/详情/标签行颜色一致，深浅主题都可读
- [x] **v4（2026-12-07 实施+验证）**：二次编辑 + 私密条目 + 发送前范围确认；工具通道泄漏回归 PASS（子代理四通道验证）；测试私密条目已清理
- [x] **v4.1（2026-12-07）**：update 回显泄漏修复（D-11）+ 数据目录栅栏（D-12）+ compose 封存开关（D-13）+ 列表/详情去重（D-14）；`selftest.mjs` 42 项全绿
- [ ] **v4.1 生效验证**（需重启 DSH，client 侧刷新页面）：① 对 agent 说「把私密那条 update 一下标签」→ 回执应只有 ack，无正文；② `read ~/.dsh/notes/notes.json` → 应被栅栏拒绝；③ MemoBox 视图：seal 开关高亮锁定 + 展开条目正文只出现一次
- [ ] **发布前收尾**（用户暂不发布，先记账）：① `LICENSE` 版权行换成真名/GitHub ID；② 有仓库后补 `repository`/`homepage`/`bugs`；③ 真发 npm 时 `npm publish --registry=https://registry.npmjs.org`（本机 registry 是 npmmirror 只读镜像），发完触发镜像同步；④ 若要让英文用户在市场页看到英文详情，补 `docs/DETAIL.md` + `meta.detail`（现 README 仅中文，作兜底）
- [ ] **v4.1.1 生效验证**（只需刷新页面）：展开某条 → 点「私密」封存/解封 → 卡片内容应立即刷新且**不再空白**；编辑保存后同样；断网/RPC 失败时显示「重试」而非空白；**长条目（>160 字）编辑保存后正文完整、未被截断**
- [ ] **v4.1.3 生效验证**（刷新页面）：① 全新加载后**第一次**点开某条不应再塌成一行再撑回（鼠标先掠过该条则连「加载中」都不出现）；② 点开→收起后，该行内容仍正常显示（缓存命中路径）；③ 快速上下扫过多条不产生报错或重复读
- [ ] **v5（已出方案，待拍板）** → [memobox-v5-encryption.md](memobox-v5-encryption.md) §9 四问（口令 vs 免口令、自动重锁、恢复码、锁定态 `/note ?` 行为）；其余候选：memobox-curator preset（可 `ctx.tools.restrict` 只留 memobox）、定时分析一键、关联视图/导出
- [x] v2 实施 + 冷启动时序（ctx.inject）+ 白屏（hooks）+ 图片 lightbox + 滚动 + 隐藏滚动条，全部修复（见变更日志 v2.2–v2.6）
- [x] `sessions.retain` 入参确认：`SessionTarget = SessionId | SubagentAddress`
- [x] **v2.2 修复**：冷启动时 `ctx.get` 快照导致「缺少会话服务」——改为 `ctx.inject([...7 项], cb)` 依赖门控（判例 `dsh-client-ui-file-actions/client/index.ts:29`），deps 就绪后再注册嵌入五件套；视图/记录功能与门控解耦，永远可用
- [x] **v2.2 UI 重设计**：全面对齐宿主参考页 `PluginManagerPage.module.css`（数值见 §4.6）
- [ ] **用户页面验证**（刷新后）：
  - [ ] 左栏 `MemoBox` 条目（自动化任务之后），中央视图样式
  - [ ] AI 分析区按钮可用（不再提示缺少服务；若仍提示，等 1-2 秒或反馈）
  - [ ] 「找关联」→ 右栏「MemoBox 分析」原生对话 tab；条目详情展开/批注回流/按日分组时间线
  - [ ] 设置里**不应**再出现 MemoBox 分区（D-19 已移除）；左栏条目 + 中央视图成为唯一 UI 入口
  - [ ] Settings → Plugins 无 page-local 同步失败；console 无 slot 崩溃
- [ ] 右栏 tab 在窄栏/浮动面板状态下的表现（人工）
- [ ] 宿主升级后回归 `main`/`sidebar.panellist`/`sidebar.right.pane.tab`/`conversation.content` 契约——D-19 之后这些是 UI 的**唯一**入口（设置分区兜底已删），任一注册失败就等于没有界面，必须当场发现
- [x] ~~v2 稳定后设置分区收敛为最小兜底（D-5 后续）~~ → **D-19：2026-12-08 按用户要求彻底移除设置分区**，只留左栏条目 + 中央视图
- [x] ~~**待推送：v4.3.2 收窄 `engines.dsh`**~~ → **2026-12-16 作废**：收窄方案在 `0.3.0-rc.2` 上被版本门整条剔除，v4.3.3 已改回 `<0.4.0` 并随本次一起发布，见 D-29
- [ ] v3：memobox-curator preset / 定时分析一键 / 关联视图 / 导出

### 变更日志
- 2026-12-16 v4.3.3：**修复升级到 0.3.0-rc.2 后插件被版本门剔除**（D-29 定稿）。现象：宿主升级后 `list_bundles` 报 `incompatible-version` 且 `rows: []`，MemoBox 左栏入口、中央视图与模型工具全部消失。根因是 v4.3.2 把上限收成 `<=0.3.0-rc.1`，而 rc 版两三天就迭代一次。改为 `>=0.2.2-rc.5 <0.4.0`，并确立「区间放行 + 每次宿主升级逐条复核差分指南」的纪律；本次差分复核：`v0.3.0-rc.1`、`v0.3.0-rc.2` 两版指南均未触及本插件接口。验证：`node --check`、`selftest.mjs` FAILURES: 0、`check:pack` 通过、真实宿主重载后插件恢复激活
- 2026-12-14 v4.3.2（**已作废，从未发布**，仅存在于本地历史 742d45f）：`engines.dsh` 由 v4.3.1 的 `>=0.2.2-rc.5 <0.4.0` 收窄为 `>=0.2.2-rc.5 <=0.3.0-rc.1`（D-29）。理由：`<0.4.0` 在 semver 下连 `0.4.0-rc.1` 都放行，而 0.4 从未验证过，等于替未来版本担保；新写法只包含两个实测通过的宿主。README 中英双语、§0 D-17/D-29、§10 同步。
- 2026-12-14 v4.3.1：**兼容 DSH 0.3.0-rc.1**（D-29，桌面 stable 自动升级所致）。`engines.dsh` 由 `>=0.2.2-rc.5 <0.3.0` 放宽到 `>=0.2.2-rc.5 <0.4.0`，README 中英双语的环境要求表同步，设计文档 §0 / §10 的 engines 描述同步；代码零改动。验证：`node --check`、`selftest.mjs` FAILURES: 0、真实宿主 `ctx.tools.guard` 探针生效、`npm run check:pack` 通过
- 2026-12-11 v4.3.0：**方案 B 轻盈卡片风全面重设计 + 左侧独立标签栏 + 私密零 AI 出口（D-28）**（详见 [memobox-ui-redesign-antigravity.md](memobox-ui-redesign-antigravity.md)）。全站切回宿主无衬线、修复 `.mbx-tag` 色点并升级 Apple/M3 多巴胺三态、新增卡片化左侧标签栏（Host `tagCloud` 补 `firstAt` 按创建时间倒序、平滑左收起扩宽、窄屏抽屉）、孪生 AI 分析页签（0px 切换抖动）、2A 极简水平分隔 AI 批注、拖拽/全文件上传（Host `update` 补 `patch.files`）、编辑态标签芯片与快捷键、单/双栏切换、GPU 合成层 Q 弹果冻分段指示器，并彻底关闭全部私密→AI 通道。验证：`node --check`、`selftest.mjs` FAILURES: 0、`npm run check:pack` 通过、harness `tabs` 31/31 全绿。
- 2026-12-10 v4.2.6：**边注可读化 + 复制不再折叠卡片**（D-27，用户报两条）。边注去掉假斜体与衬线，改 UI 无衬线 13.5/21px；`Item.cardClick()` 把 `.mbx-full`/`.mbx-annitem` 与"存在选区"一并列为不折叠条件，折叠手柄收窄为信息条（id/时间行，含 title）与 `Esc`，无新增按钮；顺带修掉键盘冒泡——在提问框里打空格/按 Esc 不再折叠卡片。新增 `dev/harness/detail.mjs`（14 项：字形、拖选、双击选词、信息条折叠、Esc、点正文不折叠、输入框空格与 Esc）。验证：`node --check`、`selftest.mjs` FAILURES: 0、harness `tabs` 30/30 + `detail` 14/14、`npm run check:pack` 通过
- 2026-12-10 v4.2.5：**组件调用归位**（D-26，工程重构，行为零变化）。6 处 `Foo({...})` 改为 `h(Foo, {...})`（`Item` 的 `key` 移入 props，`SafeView` 用 `h(View, {})`），hooks 回到各自组件——条件渲染从此安全。同批修好 `dev/browser.mjs`：自动在 DSH checkout 的 `.pnpm` 里找 playwright、回退 ms-playwright/系统 Chrome，harness 不再需要手动设环境变量。验证：`node --check` 全过、`selftest.mjs` FAILURES: 0、**harness 30/30（零 env）**、`npm run check:pack` 通过。
- 2026-12-09 v4.2.4：**页签收尾 5 项**（用户点单 2-6）。挂锁小图标 11→13px 且账本补文字「私密 N」（原来糊成一团，像警告三角）；placeholder 从「写下此刻…」换成 `T.placeholder`，不再和页签标题撞词；`.mbx-deck` 加 `min-height:172px` 消除切页签时时间线上下跳——**第一版只写 min-height 反而引入真 bug**：`.mbx` 是滚动 flex 列，数值 min-height 覆盖了 flex 项目自动的 `min-height:auto`，deck 被压回 172px、ScopeBar 溢出盖住筛选行，harness 点「取消」被 `图片` pill 拦截；补 `flex: 0 0 auto` 修好。`.gitignore` 增 `dev/harness/baseline/`；重打包 4.2.4（53.6 kB），dist 只留最新一个。验证：`node --check` 通过、`selftest.mjs` 74 项 FAILURES: 0、**harness 30/30**（含新截图复核）。
- 2026-12-09 v4.2.3：**单条提问不再确认范围**（D-25，用户：意图明确还让确认、还跳页签像 bug）。`askEntry()` 分流：公开条目 → `sendSingle()` 直接发，页签与滚动都不动，结果行落在那条详情的输入框下方（回调 ref 滚进视野）；私密条目 → 原地确认条 `mbx-askwarn` 后再发。`ScopeBar` 删除「仅这一条」模式，批量范围壳的三条路径共用新的 `scopePrompt()`。harness 30/30 全绿
- 2026-12-09 v4.2.2：**记录与 AI 分析合成一张页签卡片**（D-24，用户提出「两个模块放着很占地方」）。client.js：`Compose`/`AiBand` 去掉各自的 `mbx-card` 外壳，由 `View` 新包一层 `.mbx-card.mbx-deck`——顶上是 `.mbx-tabs`（`role=tablist`，两个 `.mbx-tab`，活动页签填 `layer-1` 并 `margin-bottom:-0.5px` 吃掉下缘细线，读作卡片目录柜的索引页签），下面是两个 `.mbx-pane`（`role=tabpanel`，非活动侧 `hidden`，**不卸载**）。行为：`tab` 状态默认 `capture` 且不持久化；`request()` 现在会 `selectTab('ai')` + `scrollIntoView({block:'nearest'})`，范围确认条迁进分析 pane 并在页签上留一个待确认圆点；`onTabKey` 实现 ←/→/Home/End + roving tabIndex，方向键**不**把焦点交给输入框（点击才交，`focusToken`）；私密封存的外显从"卡片翻色"改成 pane 内 `state-warn 6%` 水洗 + 左缘 2px 色带。AiBand 删掉重复的 `AI 分析` 小标题，换成一句范围规则提示（`aiLead`）。新增 `dev/harness/fixture.mjs`（纯假数据的假宿主：`window.fetch` 拦截 `/memobox/rpc`）与 `dev/harness/tabs.mjs`（Chromium 21 项断言 + 截图，`baseline/client-4.2.1.js` 作 before 对照），**21/21 全绿**：时间线首行 550px→446px。`selftest.mjs`（Host 侧）仍全绿，`node --check client.js` 通过。版本 4.2.1 → 4.2.2。生效：刷新页面即可
- 2026-12-09 清理：**删除旧工作区里的遗留副本**（旧快照 22 文件 / 1.58 MB），内容已全部在本仓库有对应副本。旧工作区目录本身保留：还有与本项目无关的会话把 `SessionHeader.cwd` 指向它，而宿主 `workingDirectory.ensure()` 在目录不存在时会抛 `WORKING_DIRECTORY_UNAVAILABLE`。连带把 `fixture.mjs` 的「改动前」对照版本冻结为 `dev/harness/baseline/client-4.2.1.js`（可由 `MEMBOX_BEFORE` 覆盖），旧目录删掉后 `?which=before` 不受影响。一次性的会话迁移脚本属本地工具，不入库。
- 2026-12-09 工程：**仓库迁出并规整目录**（无代码改动）。包根提到仓库根——`package.json`/`index.js`/`client.js`/`selftest.mjs`/`locale/` 直接在根，旧 `memobox/` 子目录取消；`docs/` 平移；开发调试用的 `tmp/` 改名 `dev/`（`dev/harness/` 为假宿主）。同步改掉硬编码绝对路径：`selftest.mjs` 栅栏用例（deny/allow 各条）、`dev/build-react.mjs`、`dev/probe.mjs`、`dev/harness/server.mjs`、`dev/harness/trace.mjs`；文档内 `../memobox/x` 相对链接随之改为 `../x`。安装侧改为 `link:<repo>`；数据目录 `~/.dsh/notes` 不在项目内，未受影响。
- 2026-12-08 数据：**标签冷启动写回**（用户确认"全部按表写回"）。8 条可见条目经 `memobox update` 打标，`untagged` 8 → 0，`tagCloud` 13 个标签全部自动配色并落盘 `tagPrefs.colors`；`#示例城 #饭店` 命中已有色（证明持久化生效）。筛选冒烟测试：`tags=[灵感] + excludeTags=[待调研]` → 命中 3 条正确。**两个已知限制**：① 色相间隔 ≥30° 只在标签数 ≤12 时可达，13 个标签时最小间隔降到 14-16°（#5cec34 与 #5ce465 两个绿、#8b45e0 与 #c859e0 两个紫已经接近），继续增长会出现"两个标签看着同色"——解法是 v6b 的「换个颜色」用户覆盖，或按主题分组弱化对色的依赖；② 镜像药丸用绿色表示"新词将建标签"，而 `#待调研` 本身也被分到了绿色，语义有轻微撞车（新词 pill 只有绿色可用，因为它还没有颜色）。两处都记在这里，等真实使用两周后再决定是否处理。
- 2026-12-08 v4.2.1：**正文内标签高亮**（D-23，用户要求"识别到的 `#XXX` 整体变绿更明显"）。实现选择：镜像药丸而非隐藏 textarea 文字——理由与 v3.2/v3.3 的回滚记录一致（原生 caret 压不住、覆盖层类名冲突），且中文 IME 合成期文字必须可见。新增 `.mbx-inputwrap` / `.mbx-mirror` / `mark`，`mirrorNodes()` 用与 Host 同一套边界规则切出 token；颜色语义 = 已有标签用持久色、新词用 `state-success` 绿；textarea 隐藏滚动条以保证与 mirror 逐行对齐；滚动经 `onScroll` 同步 `scrollTop`。版本 4.2.0 → 4.2.1。**待用户视觉验收**：药丸与文字是否逐行对齐、深浅主题是否都显眼。
- 2026-12-08 v4.2.0：**标签体系 v6a 落地**（D-20/D-21/D-22，§11.6）。Host：`extractInlineTags` 多趟解析 + URL 屏蔽、`normalizeTags`（alias 归一）、`pickTagColor/ensureTagColors`（色相间隔 ≥30°、S/L 区间保证不暗、持久化 meta.tagPrefs.colors）、`list/search` 新增 `tags/tagOp/excludeTags/noTags`、`stats` 新增 `tagCloud/untagged`、`/note` 回执回显标签、工具描述与参数同步（工具通道**不**解析 `#`）。Client：compose 内联标签预览芯片 + 候选气泡（前缀/近似/包含 + 虚线"新建"项 + Tab 补全）、标签行即筛选器（三态 cycle + all/any + 命中数 + 清除）、「N 条还没标签」一键筛、行内与详情芯片上色（`--tg` + `color-mix` 保主题可读）。回归 65 项全绿，含 Host/Client 正则等价性对拍。版本 4.1.4 → 4.2.0。
- 2026-12-08 v4.1.4：**移除设置分区**（D-19，用户要求"只在主界面有视图和菜单"）。client.js 删 `settings.section`(order 65) 与 `settings.section.icon` 两处注册，留注释说明兜底逃生门已不存在；package.json 的 `dsh.client.inject` 去掉 `@deepseek-ai/dsh-client-ui-settings`（仅影响激活排序，需重启宿主才吃到新清单，行为无差异）；locale `meta.description` 中英两份、README 采集入口段、client.js 头注释同步改写；版本 4.1.3 → **4.1.4** 并重打 `dist\dsh-memobox-4.1.4.tgz`。Host 侧代码未动，`selftest.mjs` 仍全绿。生效：刷新页面即可看到设置里不再有 MemoBox；`node --check` 通过，渲染结果待用户确认。
- 2026-12-07 v4.1.3 记录：**标签体系立项为 v6**（用户定调"标签作用应该非常大"，明日开工）。§7 待办置顶该项；新增 §11 草案——现状盘点（含代码事实：`normTags` 24 字符/10 个上限、`list` 无标签过滤、点 chip 只是变搜索词、私密条目 tags 对 agent 返回空、现有 10 条全无标签）、7 条设计要点（筛选一等公民、标签级 rename/merge/drop、flat+前缀 vs 层级、打卡"状态"先用约定标签、tagPrefs 元数据、自动打标、`/note` 的 `#tag` 解析）、4 个待拍板问题、v6a–v6d 分期与验收。本轮无代码改动。
- 2026-12-07 v4.1.3：**修第一次展开的闪烁**（D-18）。根因链：D-14 把折叠行内容按 `open` 全部隐藏 + 详情是异步 `get` → 首次点开 render#1 = `open && !full && loadingFull` → 只剩一条「加载中…」，render#2 详情落地才撑回来；第二次因 `fulls[id]` 命中缓存、`toggle` 提前 return，故不闪。修法：① 行内容改为 `rowVisible = !open || !full` 时才隐藏（顺带挡住我第一版误写成 `!full` 导致「展开过再折叠后行变空」的新回归）；② pending 线加 `.mbx-pending` 类，CSS 用 `:not(.mbx-pending)` 保留虚线分隔；③ `prefetch(id)` 挂到 cardbody 的 `onMouseEnter`/`onFocus`，`inflight` Set 去重，命中缓存或已在飞就不重复读。`node --check` 通过；渲染结果需人工刷新确认（无浏览器控制能力）。
- 2026-12-07 v4.1.2：**打包为可分发包**（D-17，§10）。包名 `@local/memobox` → `dsh-memobox`（三处 id 同步：package.json / cordis.patch.yml / client.js 的 loader id）；删 `private`、版本对齐 4.1.1、加 MIT `LICENSE`（版权行占位 `dsh-memobox contributors`，署名待用户替换）、`keywords`、`engines.node/dsh`、`exports` 补 `./cordis.patch.yml` 与 `./package.json`、`files` 收 `selftest.mjs` + `LICENSE`、`scripts.test`。产物 `dist\dsh-memobox-4.1.1.tgz`（37.7 kB / 10 文件）。安装项切换与三种安装源的实测结论见 §10.2–10.4；profile 最终状态：依赖仅 `dsh-memobox: link:<repo>`，bundles 选中 `dsh-memobox`，旧 `@local/memobox` 已卸净。改名后回归重跑全绿（掩码/ack/栅栏）。
- 2026-12-07 v4.1.1：**修复展开态空白卡片**（D-15，用户截图）。根因：`togglePriv()` / `saveEdit()` 用 `setFulls(delete fulls[id])` 做缓存失效，而条目此时仍是 `openId`——Item 的 `open && !full && !loadingFull` 分支渲染 `null`，整张卡片只剩描边和删除角标（反向解锁同一路径，故两个方向都空白）。修法：抽出 `reloadFull(id)`（带 fullSeq 竞态保护，失败写 `undefined` + 错误条），`toggle()` 复用它，`togglePriv/saveEdit` 改为 `Promise.all([loadPage('first'), reloadFull(id)])`；Item 补「这条详情没加载上 · 重试」兜底，空白态从此不可达。同批修复 **D-16**（`startEdit` 从列表行播种会把长条目正文截成 160 字再写回，属静默数据损坏）：改 `startEdit(id)` 从 `fulls[id]` 取种，取不到直接不进编辑态。附带：README 全文中文化（不再保留英文版）。
- 2026-12-07 v5 方案落档：[memobox-v5-encryption.md](memobox-v5-encryption.md)——口令→scrypt→KEK→信封 DEK→逐条 AES-256-GCM + 附件 HKDF 派生；`private.json`/`sealed/` 分文件；锁定态四通道行为表；迁移与回滚；v5a–v5d 分期；§9 待拍板 4 问。明确排除 DPAPI/credentials 免口令路线（同用户 agent 可读 = 假安全感）。
- 2026-12-07 v4.1：**隐私收口 + 交互重做**（用户复核驱动）。Host：`update` 命中私密条目改为掩码确认（D-11，实测旧行为会把私密正文原样回显给 agent）；新增 `ctx.tools.guard()` 路径栅栏（D-12，`fence:false` 可关，工具描述同步声明）；工具描述改写（add 只锁未来读取 / update 只回 ack / 目录被栅栏）。Client：compose 勾选框 → **封存开关 seal pill**（挂锁开合图元、挂起锁定态写 `meta.prefs.privMode`、卡片描边+左缘色带、主按钮文案「存为私密」、提示语「这条只写本机 · 不进 AI」），编辑态/详情锁/范围确认条统一 seal 语言，账本与行内 🔒 emoji 换成 SVG 挂锁；**列表折叠=2 行摘要、展开=详情独占正文**（D-14，`.mbx-text` → `.mbx-preview`，选择框移入详情 meta，`.mbx-privck` 全数退役）。新增回归 `selftest.mjs`（42 项，双通道 + 栅栏 deny/allow，全绿）。生效条件：Host 侧改动需重启 DSH，client 侧刷新页面。
- 2026-12-07 v4.0：**实施完成**——Host：`update`（合并编辑、removeAttachments、追加附件）、`private` 字段、工具通道服务端硬过滤（list/search 掩码、get 拒正文、stats 只给 privateCount）、`/note ? ` 私密语法、RPC `update`+`includePrivate`（仅 UI 通道）、工具描述删除“grep 数据目录”指引并声明私密规则。Client：详情区编辑态（正文/url/标签/附件增删/私密开关）、行内 🔒 与「已编辑」标记、compose 🔒 勾选 + `? ` 前缀、**ScopeBar 范围确认条**（选中/筛选/近7天/单条 + 包含私密勾选 + 条数/体积/排除数预览 + 开始/取消）、提示词内联范围全文、账本显示 🔒 计数。回归：UI 通道增改/解锁/掩码行/查询命中私密（owner 可见）全部通过；工具通道泄漏测试由子代理执行中。
- 2026-12-07 v4 设计草案（§8）：二次编辑（D-7）、私密条目服务端过滤（D-8）、发送前范围确认+内容内联取代“AI grep 全库”（D-9）。自查确认：现模板提示词授权 AI 读全库是真实泄漏面，v4 必须一并废除。
- 2026-12-04 v3.4：**删除按钮改为角标**——从卡片内部（top:8 right:10）移到卡片右上角**骑跨边框**（top:-10 right:-10），22px 圆形 chip（layer-2 底 + hairline 边框），hover 卡片才浮现；点一次变“再点一次删除”胶囊（向左展开、错误色描边）；展开态保持可见；键盘 Tab 进入时经 `:focus-within` 自动显形。
- 2026-12-04 v3.3：**回滚自定义光标，修复列表重叠**——v3.2 的透明文本+覆盖层方案有两个致命问题：(1) 覆盖层 `.mbx-text` 绝对定位规则与列表正文 `.mbx-text` 类名冲突，把列表每条文字也变成绝对定位，导致文字/边框全重叠、交互坏掉；(2) 原生 caret 在该 Electron 下仍压不住，双光标未根治。彻底移除覆盖层、`.mbx-fakecaret`、`caretPosition`、`syncCaret` 及全部 caret/sel/scrollY 状态，textarea 回归原生受控组件 + `caret-color: var(--dsw-alias-brand-primary)`（单根、品牌色、聚焦才现、placeholder 聚焦即隐）。keyframes 迁到空态。教训：覆盖层必须用独立类名，绝不与既有语义类名（`.mbx-text`）重名。
- 2026-12-04 v3.2：**根治双光标**——`caret-color: transparent` 在该 Electron 中不可靠（原生光标仍会显形，与自绘光标以不同频率闪烁）。改为**透明文本 + 覆盖层**方案：textarea 的 `color` 与 `caret-color` 同时透明（原生 caret 回退取 color，也是透明，任何实现下都不可见）；可见文字由 `.mbx-text` 覆盖层渲染（字体/行高/内边距/宽度/换行规则与 textarea 完全一致，随 scrollTop 位移）；零宽 marker 插在 `selectionStart` 处，effect 在 React 重排后测量其 rect 差值，自绘 `.mbx-fakecaret` 定位。选区高亮改半透明品牌色带（文字由覆盖层透出）。聚焦时 placeholder 透明，未聚焦无光标。
- 2026-12-04 v3.1：**自定义宽光标**——原生的细竖线 caret 宽度不可改，改为 `caret-color: transparent` 隐藏原生光标 + 自绘 `.mbx-fakecaret`（2.5px 品牌色、圆角、闪烁）。位置由隐藏 mirror（复用 textarea 的字体/行高/宽度/换行规则）+ 零宽字符标记实测得出，跟随输入、点击、方向键、选区、滚动、IME 合成事件同步更新。未聚焦时**不显示任何光标**（原装饰性 ▍ 已移除），placeholder 恢复为纯文本提示。`prefers-reduced-motion` 下停止闪烁。
- 2026-12-03 v3.0：**深色模式按钮对比度修复**——`brand-primary` 会随主题反转（浅色 rgb(15,17,21) 近黑 / 深色 rgb(249,250,251) 近白），原 `.mbx-btn.primary { color:#fff }` 在深色下等于白底白字。改为**墨色跟随反转**：前景用 `--dsw-alias-bg-base`（浅色 #fff / 深色 rgb(21,21,23)），hover 用 `color-mix(brand 88%, bg-base)` 替代 `filter: brightness()`；同源修复 `.mbx-chip-x` 的 × （error 色深色下转亮红）；移除两处深色下会变成白雾的 `label-primary` 混色阴影（lightbox 图片、展开卡片）。至此 CSS 内**零字面颜色**（无 #fff/无 rgba/无 filter），全部公开 alias token + color-mix。
- 2026-12-03 v2.9：**修复轨道与卡片重叠**——根因是 `.mbx-rail` 未设 `box-sizing`，`width 50 + padding 13 + border 1` 实占 64px，装订线正好压在卡片左缘、结点骑进内容。修复：全局补 `.mbx * { box-sizing: border-box }`；引入 `--gutter`（72px，≤900px 58px，≤640px 轨道隐藏）统一管理页边沟；装订线定位在卡片左缘外 20px，结点居中于线上（距卡片 15.5px），时间文字与线留 10px 呼吸。布局思路不变（common margin 绝对定位），盒模型与间距修正。
- 2026-12-03 v2.8：**版心对齐（用户截图反馈）**——轨道从 grid 列改为**页边沟绝对定位**（common margin，日历/期刊式）：`.mbx` 左内边距 = inset+64px，卡片、筛选、AI 框、记录卡全部左缘对齐，时间线/时间戳/结点突出在正文左侧沟内；≤900px 沟收窄 46px，≤640px 隐藏轨道（时间见详情与 title）。
- 2026-12-03 v2.7：**视觉语言重做（frontend-design 流程）**——概念“卡片目录柜”，衬线=内容/等宽=工具/无衬线=控件的三角色分工；时间装订线 + 类型结作为签名元素；AI 批注改“边注 MARGINALIA”；空态打字机光标；零新色（全 alias token + color-mix）；reduced-motion 与窄屏（轨道收窄、隐藏缩略图）处理。详见 §4.7。
- 2026-12-03 v2.6：**隐藏滚动条**——按用户要求去掉显式滚动条。`.mbx` 改 `scrollbar-width: none`（Firefox）+ `.mbx::-webkit-scrollbar { display:none }`（Chromium），仍用 `overflow-y: auto` 保留滚轮/触摸/键盘滚动，仅不显示滚动条本体；同时撤掉 v2.5 的宿主滚动条配色变量（不再需要）。
- 2026-12-03 v2.5：**修复视图无法滚动**——`main` 面板的滚动容器归页面自己（宿主参考页 `.page` 即自带 height+overflow，其注释明言 “The page itself scrolls”）。`.mbx` 补 `height: 100%; overflow-y: auto; overscroll-behavior: contain`，并按宿主滚动条契约设 `--dsh-scrollbar-thumb(-hover)` 变量；按日吸顶头随滚动容器正确吸顶。
- 2026-12-03 v2.4：**图片改为视图内预览（lightbox）**——`target=_blank` 的 asset 链接在 DSH 桌面 GUI 中被外层拦截（点击无反应），改为：缩略图/详情图点击 → 视图内全屏预览层（背景 blur、92vw/78vh 自适应、同条目多图 ←/→ 或按钮切换、ESC/点背景关闭、「原图」链接仍可跳浏览器）。Lightbox 是真正的 React 组件（h(Lightbox)），hooks 安全。链接类收藏维持新标签打开（桌面行为，用户已接受）。
- 2026-12-03 v2.3：**修复白屏崩溃**——`ItemDetail` 内含 `useState` 却被条件调用（`open ? … : null`），违反 React hooks 顺序规则，点开任意条目即炸、slot 置空白屏。修复：追问输入状态上提到 View（`askText`），`ItemDetail` 改纯 props；并新增 React 错误边界（Boundary/SafeView），渲染异常降级为可重试横幅，不再整块白屏。图片预览增强：详情内图片 168×116，点击新标签打开原图（asset 路由实测 200/148KB）。教训：**槽位组件树内不得条件调用含 hooks 的函数式组件**（practices.md 的 slot entry crash 即此形态）。
- 2026-12-02 v2.2：修复冷启动依赖时序（`ctx.inject` 门控，v2.1 用 `ctx.get` 快照在服务就绪前 apply 导致「缺少会话服务」）；UI 按宿主参考页重设计（§4.6）；locale/README 命名统一为 MemoBox；GUI 端口变化（10924→3277）不影响相对路径。Host 冒烟通过。
- 2026-12-02 v2.1：实施完成（main 面板 + 左栏条目 + 右栏原生嵌入会话 + TaskRunner + meta 通道）。已核实：`PromptContentPart`（types.ts:80）、`SessionAddress`（types.ts:407）、`SessionTarget`（contract/sessions.ts:22）、`ISessions.retain/create`、`SidebarRightTabDefinition`（tab-registry.ts:94-139，priority 缺省即 extension）。Host 回归：meta.get/set（含 null 重置）、kind 过滤 all/link/image/text、stats.weekAdded 全部通过，测试数据已清理。
- 2026-12-02 v2.0：确认 D-1…D-6；D4 改为宿主级嵌入（D4'），取消 v2a 轻量渲染阶段；嵌入机制五件套依据 `dsh-client-ui-subagent/client/sidebar-chat` 判例落档。
- 2026-12-02 v1.x：交付命令/工具/RPC/设置分区；修复 ctx.effect disposer 误用（B0）、Origin 误杀（B1）及 UX 评审 1 blocker + 7 major。

## 8. v4 设计（2026-12-07 确认并已实施）：二次编辑 + 私密 + 范围确认

### 8.1 需求还原

1. **编辑缺失**：条目落库后无法修改。典型场景：收藏图片时忘了写标题，事后想补；文本/链接同理。
2. **分析不安全**：点「周回顾/找关联」立即全量发送。用户在 MemoBox 里会记密码等敏感内容，不希望它们未经选择就进入 AI 会话。用户提出的候选：分析前多选、只分析已选中、按标签圈定范围。

### 8.2 现状风险点（自查）

- 四个模板的提示词写着「memobox list/get，或 grep <dir>/notes.json」——**等于授权 AI 读全库**，任何"范围控制"若保留这句话都形同虚设；
- 多选（selected）只是往提示词追加"聚焦条目 ids"，AI 仍可自由浏览其余内容；
- 分析会话是**复用会话**（D-2），历史消息里累积着此前每次发送的全文。

### 8.3 设计：D-7 二次编辑

| 层 | 变更 |
|---|---|
| 数据 | 条目新增 `updatedAt`；`private?: boolean`（见 D-8） |
| RPC | 新增 `update {id, text?, url?, tags?, private?, images?[base64], removeAttachments?[rel]}`——合并语义、原子写；`list` 支持 `includePrivate`（UI 传 true，工具默认 false） |
| 工具 | `memobox` 新增 `update` action（同字段，AI 可帮你补标题/改标签，但不能解除私密→设私密，解除只能在 UI） |
| UI | 详情区加「编辑」：正文→textarea、url/tags→行内输入（tags 沿用 chips 交互）、附件逐个可删、可追加粘贴图片；保存/取消；行 meta 显示「已编辑」标记 |
| 命令 | `/note` 保持只追加（不扩语法，编辑走 UI/对话） |

### 8.4 设计：D-8 私密条目（默认不进 AI）

- 条目字段 `private: true`。设置途径：① 记录卡「🔒 私密」勾选；② 详情行内锁开关；③ 对 AI 说“这条私密存”→ `add/update {private}`。解除私密仅 UI（防提示词注入式误操作）。
- **服务端硬边界**（工具通道默认过滤，而非仅靠提示词）：`list/search/get/stats` 对 agent 工具**永不返回私密条目正文**（list 行显示 `🔒 mmx…（私密，已隐藏）`占位，stats 计数含 `privateCount` 但无内容）；`includePrivate` 参数**不对工具通道开放**，仅 UI RPC 使用。
- 模板提示词**删除一切“grep notes.json”指令**（见 D-9 后不再需要）。
- 诚实边界声明（v4.1 收紧）：私密内容仍以明文存在本地 `notes.json`，但 agent 侧读取面收窄为三层——① 工具通道服务端过滤（`list/search/get/stats`，v4）；② `update` 不再回显正文（v4.1，补 D-8 漏掉的一条通道，见 D-11）；③ **路径栅栏** `ctx.tools.guard()`：参数里出现数据目录的工具调用一律单调拒绝（v4.1，见 D-12）。仍未解决“刻意混淆路径的 shell 读取”，那要靠 v5 静态加密（AES-GCM + 口令，明文不落盘）。
- **DSH 能力核实**（2026-12-07 调研，出处 `@deepseek-ai/dsh-tools` README:92 与 src/contracts.ts:402-410、`dsh-sandbox-policy` README:45-49、`dsh-fs-sandbox` README:30/52、`dsh-credentials-local` README:198-199）：sandbox 三种 mode 只管**写**，读不受限（“the file-effect sandbox modes do not deny reads”），且没有 deny-path 配置项；`ctx.tools.guard()` 是单调 deny（pre-execute 之后、tool body 之前，后续 listener 无法翻案），全局注册对所有 agent 生效；`ctx.tools.restrict()` 只能按名字藏工具；credentials 文件同用户可读，文档自陈 “That is discretion, not a boundary”。结论：DSH 现成机制里“让 agent 读不到”只有工具层策略栅栏一档，真正的隔离必须让明文不存在。
- `/notes` 命令对私密行显示 `🔒 (hidden)`。

### 8.5 设计：D-9 发送前范围确认（分析主流程重构）

原则：**AI 只看到你在确认面板上批准的内容**——内容随提示词**内联**发送，不再让 AI 自行取库。

1. 点「周回顾 / 找关联 / 灵感卡 / 标签整理 / 发送 / 就这条问 AI」→ 不再直接发，弹出**范围确认条**：
   - 范围单选：`已选中 n 条`（有选择时默认）｜`当前筛选结果 n 条`（搜索/标签/类型过滤后）｜`最近 N 天`（周回顾默认 7 天）｜`仅这一条`（详情追问默认）；
   - 复选 `包含私密条目`（默认关；勾选时警示色 + 计数提示）；
   - 预览行：`将发送 12 条 · 约 4.3KB · 已排除 2 条私密` + 「开始分析」「取消」；
   - 偏好开关（meta.prefs）：`每次确认（默认）/ 非私密范围免确认`。
2. 提示词组装改为：模板文案 + **范围内条目全文内联**（id/时间/文字/url/标签；图片仅列文件名，AI 需要图时经 `memobox get` 拿范围内条目路径）+ 固定尾句「结果 annotate 回对应条目」。
3. 模板不再引用数据目录路径；工具描述同步改写（bulk 分析建议从“grep 文件”改为“list 分页 + get”）。
4. 会话卫生：范围确认条常驻「重置分析会话」入口（清历史=清已发送内容）；文档明示**已发送内容会留在分析会话日志里**。

### 8.6 v4 分期（全部完成 2026-12-07）

| 步 | 内容 | 状态 |
|---|---|---|
| v4a | 数据字段 + RPC update/includePrivate + 工具 update + 私密过滤（服务端） | ✅ |
| v4b | UI：编辑态、私密勾选/锁开关、compose 私密 checkbox、行内 🔒 标记 | ✅ |
| v4c | 范围确认条 + 内联提示词组装 + 模板/工具描述改写 | ✅ |
| v4d | 泄漏回归（list/get/search/stats 四通道，子代理）+ UI 通道增改回归 | ✅ PASS |

### 8.7 决策记录（用户 2026-12-07 回复）

1. 私密存储：明文 + AI 隔离（v4），本地加密列 v5 → **D-8**
2. 范围确认：每次必确认 → **D-9**
3. 编辑范围：文字/url/标签/增删附件，足够 → **D-7**
4. 私密速记语法：`? ` 前缀（半角问号+空格），compose 与 /note 通用 → **D-10**

## 10. 发布形态（v4.1.1 打包实测，2026-12-07）

### 10.1 包与清单

| 项 | 值 |
|---|---|
| 发布名 | `dsh-memobox`（旧 `@local/memobox` 只用于开发期 link；裸名 `memobox` 在 npm 上已被占用——实测 `npm pack memobox` 拉到了别人的 `memobox@2.6.3`） |
| 三处 id 必须一致 | `package.json` 的 `name`、`cordis.patch.yml` 行的 `name`、`client.js` 的 `__ModuleLoader__.load({ id })`（`dsh-client-modules` README:43：`<id>/client` 与裸 id 解析到同一 exports，不一致则视图加载失败） |
| 版本 | `4.1.4`（4.1.1 首次打包 → 4.1.3 闪烁修复 → 4.1.4 移除设置分区；每次改动都重打包并删旧 tgz） |
| engines | `node >=20`，`dsh ">=0.2.2-rc.5 <0.4.0"`（区间放行但每次宿主升级都复核差分指南，判据见 D-29） |
| 其它 | 删 `private: true`；`license: MIT` + `LICENSE`；`keywords`；`exports` 补 `./cordis.patch.yml`、`./package.json`；`files` 含 `selftest.mjs`（随包发布，`npm test` 可用）；`scripts.test` |
| 产物 | `dist\dsh-memobox-4.1.4.tgz`，38.3 kB / 10 文件（README、LICENSE、index.js、client.js、selftest.mjs、cordis.patch.yml、icon.svg、locale/{en,zh}.json、package.json）；`npm pack --pack-destination dist ./memobox` 重打，注意 `npm pack memobox`（不带 `./`）会被当成**包名**去 registry 拉别人的同名包 |

### 10.2 安装源实测（不是只能靠地址）

| 源 | 结论 |
|---|---|
| **本地目录** | ✅ `install_bundle` 传绝对目录 → profile 写入 `dsh-memobox: link:D:/…/memobox` 并选中 bundle；UI 侧等价入口是 **Plugins → Add plugin**。这是"发给别人就能装"的零发布路径。 |
| **本地 tarball** | ✅ `install_bundle` 接受 `file:D:/…/dsh-memobox-4.1.1.tgz`（exit 0、applied）。在本机 profile 里 pnpm 会把它 **dedupe 成已有的同版本 link**（lock 里 `version: link:`），所以我另开隔离目录验证真实消费方行为：`Packages: +1 / reused 1`，`node_modules\dsh-memobox` 指向 store 解包副本、lock 解析为 `file:…tgz` → **别人拿到 tgz 装的是快照副本，与我的目录无关**（代价：装了 tgz 后改源码不生效）。 |
| registry | 未做（用户暂不发布）。发布须 `npm publish --registry=https://registry.npmjs.org`——本机配置的 registry 是 `registry.npmmirror.com`，只读镜像。 |
| git / 插件 index | 官方 index format 支持 commit 固定的 `git+https`（可带 `path:`）；index 是 https JSON 目录，最终仍解析成上面几种 spec。 |

### 10.3 改名切换踩到的两个坑（复现记录）

1. **两个 bundle 名解析到同一个 row id `memobox`** → `remove_bundle @local/memobox` 报 `bundle-in-use`。按 `nextStep` 走：`set_plugin include:memobox enabled:false` → `remove_bundle`（成功，pnpm `- @local/memobox`）→ `set_plugin … enabled:true`。
2. **同 name+version 重复安装** → `install_bundle` 报 `already-installed`，须先 `remove_bundle` 再装（用它把 tgz 快照换回目录 link）。
3. 附带事实：`link:` 依赖的 alias 与目标包 `name` 不一致时 **pnpm 不报错**（隔离探针 exit 0），所以残留的旧名依赖不会让下次启动挂掉，只是脏。

### 10.4 切换后的回归（全部在改名重装之后重跑）

`stats` 正常；`add {private}` 后 `update` 仍只回 ack（D-11 未因重装丢失）；`grep notes.json` 被栅栏拒绝（D-12 生效）；测试条目已删除，库回到 10 条（含用户自己的 2 条私密）。





## 11. 标签体系 v6（**v6a 已于 2026-12-08 实施**，见 D-20/D-21/D-22 与 §11.6；v6b–v6d 仍为草案）

### 11.1 现状盘点（代码事实，非推测）

| 面 | 现状 | 出处 |
|---|---|---|
| 数据 | `tags: string[]`；`normTags` 规则：去 `#`、每个 ≤24 字符、**每条最多 10 个**、大小写不敏感去重 | [index.js:36-49](../index.js) |
| 检索 | `match()` 把 tags 纳入 query 子串匹配；但 `list` 的参数只有 `query/limit/offset/since/kind/includePrivate`——**没有标签过滤**，无法"只看某标签" | [index.js:202-247](../index.js) |
| 展示 | 行 meta 最多 6 个 tag chip；账本 `stats.topTags` 最多 12 个；**点 chip = `setQuery(tag)`**，是把标签当搜索词，不是加筛选 | [client.js](../client.js) Item / View |
| 编辑 | 详情编辑态一个逗号分隔输入框，保存时**整体替换** tags；工具通道 `update {tags}` 同义 | index.js `normTags` 调用点 |
| AI | 已有「标签整理」模板（合并近义/补标/去无标条目），走范围确认条发送 | client.js `taskTemplates` |
| 与私密的接缝 | 私密条目的 `compact()` 返回 `tags: []` → **agent 看不见私密条目的标签**，自动打标与"按标签找关联"天然只覆盖非私密 | [index.js:216-217](../index.js) |
| 数据实况 | 库里 10 条，**全部无标签**（`stats.topTags` 为空） | 2026-12-07 实测 |

### 11.2 为什么值得做

标签是这个库唯一"用户自己长出来的结构"。没有它，MemoBox 只是一条时间流，回访全靠搜索；有了它，才能回答"我攒了哪些想打卡的饭店""哪类想法我反复记"。用户举的场景——**记想打卡的饭店**——本质是"同一标签下的条目集合 + 可反复回访"，这正是标签（或标签+状态）的主用途。

### 11.3 设计要点（候选，明天拍板后定稿）

1. **筛选成一等公民**：`list { tags: [], tagOp: 'all'|'any' }`；UI 加标签筛选条（多选 chips + 每个标签的条目数），点 chip 从"变搜索词"改为"加筛选条件"，并常驻显示「当前筛选：#饭店 #示例城 · 3 条」。
2. **标签级操作必须有**：`rename / merge / drop`（RPC + 工具动作）。现在"整理标签"只能逐条 `update {tags}`，10 条尚可、100 条不可行。合并要带预览（影响 N 条）与撤销（原子写 + 先备份 `notes.json.pre-tagmerge`）。
3. **层级 vs 前缀**：`餐厅/示例城` 这类斜杠层级会让筛选、topTags、显示都复杂化。建议 v6 **flat tag + 前缀约定**，UI 按前缀分组渲染（零 schema 变更，AI 也能自然读写）。
4. **状态要不要**：打卡场景需要"想去 / 去过 / 复访 / 评分"。两个选项——(a) 约定式标签 `#想去` `#去过`（v6 零成本，筛选/统计直接复用）；(b) 条目加 `status`/`checkins[]` 字段（结构化，但要动 schema、编辑态、工具描述、私密过滤）。**建议先 (a)**，跑两周看是否逼出 (b)。
5. **标签元数据**：颜色（只用现有 `--dsw-alias-*` 派生，别自造色）、描述、`pinned`（常用筛选置顶）。存 `meta.json` 的 `tagPrefs`，不进 `notes.json`。
6. **自动打标**：记录时 AI 建议 1-3 个标签（要说明额外模型请求的成本与"私密条目不参与"），或做成手动触发的「批量补标」任务。
7. **接缝**：`/note` 解析正文里的 `#tag` 进 tags（现在只是当普通文字存）；ScopeBar 增加"仅某标签"范围模式；`/notes` 与账本显示 topTags。

### 11.4 明天要先问用户的 4 个问题

1. 打卡类回访集合：先用 `#想去 / #去过` 约定标签，还是直接给条目加 `status`（甚至打卡时间线）？
2. 标签要不要层级（`餐厅/示例城`），还是 flat + 前缀约定 + UI 分组？
3. 标签级 **重命名/合并/删除** 要不要一起做（我认为没有它"整理"就是空话）——要不要撤销？
4. 私密条目的标签要不要对 agent 开放（只暴露 tag、不暴露正文）？这直接决定 AI 能否参与私密条目的打标与关联分析。

### 11.6 v6a 实施记录（2026-12-08）

| 面 | 落地 |
|---|---|
| 解析 | `TAG_INLINE_RE`（Host）与 `TAG_ALL_RE`（Client）多趟替换；URL 先屏蔽再匹配，`C#`/`#frag`/`foo#bar` 不误伤；正文里被吃掉的标签只留一个空格，不产生双空格 |
| 通道 | UI RPC 与 `/note` 解析内联标签；**工具通道 `add/update` 传 `inlineTags:false` 不解析**，工具描述明写"先读 tagCloud、复用已有标签，别造近义拼写" |
| 过滤 | `list/search {tags, tagOp, excludeTags, noTags}`；私密行不参与标签命中（D-22） |
| 归一 | `normalizeTags = normTags → alias 表 → normTags`，add/update/annotate 全部走它；`meta.tagPrefs.aliases` 由 Host 持有 |
| 颜色 | `pickTagColor`（色相间隔 ≥30°、S/L 区间见 D-21）+ `ensureTagColors` 在写入与 `stats` 时惰性补齐并落盘 |
| UI | compose 的 `#` 候选气泡（Tab 补全、虚线"新建"项、近似邻居排第二）、内联标签预览芯片（点=从正文去掉）；标签行 = 筛选器（包含/排除/取消三态，`aria-pressed` true/mixed/false）+ all/any 切换 + 命中数 + 清除；「N 条还没标签」一键筛未打标；行内与详情芯片全部带色 |
| 高亮 | D-23：textarea 下方同度量 mirror 给识别到的 token 画彩色 `mark` 药丸（真实文字不隐藏，IME/光标/选区全原生）；已有标签用其持久色，新词用绿色表示"将新建"；textarea 隐藏滚动条以保证与 mirror 逐行对齐 |
| 回归 | `selftest.mjs` 扩到 71 项：内联解析（含 `#a#b`、`C#`、URL、行尾标签）、过滤四态、tagCloud 计数与颜色、**颜色非暗的亮度下限断言**、颜色跨调用稳定、私密标签不外泄（含"任何筛选条件都不放掩码行"）、alias 归一、`noTags`，外加**客户端与 Host 正则的等价性对拍**（9 个用例逐一比对） |
| 未做 | 标签级 rename/merge/drop 与撤销、标签审计、侧栏抽屉、行内 `#想去⇄#去过` 快切、批量补标、ScopeBar「仅某标签」——留给 v6b/v6c/v6d |


### 11.5 分期与验收

| 阶段 | 内容 | 验收 |
|---|---|---|
| v6a ✅ 已完成 | `list {tags,tagOp,excludeTags,noTags}` 过滤 + 标签行即筛选条（三态 cycle、计数、清除）+ compose 内联 `#` 与候选气泡 + alias 归一 + 彩色芯片 | 现有 10 条全部打上标签；按标签定位集合 ≤1 次点击；筛选态下搜索/多选/范围确认仍自洽 |
| v6b | 标签级 rename/merge/drop（RPC + 工具动作 + 预览 + 撤销） | 合并两个近义标签后条目数不变、可撤销、agent 通道不泄漏私密 tags |
| v6c | `/note` 的 `#tag` 解析、批量补标、ScopeBar 标签范围、tagPrefs 置顶与颜色 | 记录一条带 `#饭店` 的内容 → 标签自动入库；按标签发起分析只需一次确认 |
| v6d | 文档回写（README 标签章节、D-19+ 决策、变更日志） | 复查无夸大表述 |

## 附录 · v2 原开放问题（历史记录；原编号 §9，已由 §0 回答，原开放问题 4「轻量渲染过渡」被 D-4 否决）

1. **入口命名**：左栏条目叫「收藏」「灵感库」还是「Memo」？（占一个左侧栏位置）
2. **order: 20** 落在 Plugins(0)/Schedule(10) 之后，是否符合你期望的位置？
3. 分析默认**复用专用会话**（记忆累积、可回看追问）还是**每次新会话**（干净上下文）？
4. v2a 的流式结果用自带轻量渲染先跑通，接受与宿主对话页有视觉差（v3 再统一）吗？
5. 设置分区保留为快捷入口 + 降级兜底，还是 v2 完成后移除？

