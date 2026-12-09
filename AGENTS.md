# MemoBox — 给 agent 的项目说明

包根 = 仓库根（`package.json` / `index.js` / `client.js` / `selftest.mjs` / `locale/` / `docs/` / `dev/` / `dist/`）。
插件名 `dsh-memobox`，宿主 profile 以 `link:` 指向本目录。改代码前先读这一页，再按下面的顺序进文件。

## 1. 冷启动必读顺序（照这个来，别乱翻）

1. `README.md`（英文）/ `README.zh-CN.md`（中文）—— 功能与隐私边界，用户视角。两份内容必须对齐，改功能时同步改。
2. `docs/memobox-design-v2.md` 的 **§0 决策表**（D-1…D-24）和 **§7 待办** —— 只读这两块就够开工；**变更日志按需查，不要整篇读完**（455 行 / 约 4 万字符，是这个库最大的冷启动税）。
3. 要改哪半就读哪半：Host = `index.js`（752 行），Client = `client.js`（1415 行）。

**禁止整读 `client.js`。** 先用 `grep` 定位函数名（`function Compose` / `function Item` / `function ItemDetail` / `function View` / `function ScopeBar` / `function AiBand`），再用 `read` 的 `offset/limit` 取 40-80 行区间。`index.js` 同理。

## 2. 绝对不要读的文件（读了会把上下文打爆）

| 路径 | 为什么 |
|---|---|
| `dev/harness/react-bundle.js` | **1.2 MB** 生成物（`dev/build-react.mjs` 从宿主 checkout 抽出来的 React）。已被 `.gitignore` 排除，但 glob/grep 仍会看见它——**永远不要 read** |
| `dev/harness/shots/*.png`、`dev/**/*.png` | 截图产物，几百 KB 起 |
| `dev/harness/baseline/client-4.2.1.js` | 上一版快照，只用于 `git diff --no-index` 对比，不要读进上下文 |
| `dist/*.tgz` | 打包产物 |

数据目录 `~/.dsh/notes` **由插件自己的工具栅栏拒绝读取**（任何参数里出现该路径的工具调用都会被单调拒绝）。这是设计，不是故障：要看内容就用 `memobox` 工具（`list` 分页 + `get`），别去读文件。

## 3. 改完怎么生效

| 改动 | 生效方式 |
|---|---|
| `index.js`（Host） | 重载 bundle：`plugin_manager` 把 `dsh-memobox` 关一次再开一次；或重启 DSH。然后**必须重跑 `node selftest.mjs`** |
| `client.js` / `locale/` | 刷新 GUI 页面即可（不用重载插件） |
| `package.json` 的 `dsh.client.inject` | 只影响激活排序，需重启宿主才吃到新清单 |

版本号规则：功能 `4.x.0`、修复 `4.x.y`，与 `docs/` 里的变更日志对齐；改完顺手 `npm pack --pack-destination dist ./`（并删掉旧 tgz，dist 只留最新一个）。

## 4. 验证纪律（按成本从低到高，别跳级）

1. `node --check index.js && node --check client.js` —— 注意 **CSS 是一段模板字符串**，注释里出现反引号会直接语法错误（已踩过两次）。
2. `node selftest.mjs` —— 约 74 项断言（数量会长，判据始终是输出的 `FAILURES: 0`），假 ctx + 临时目录，覆盖双通道掩码/解锁、`update` 不回显、路径栅栏 deny/allow、内联 `#` 解析、标签过滤、颜色稳定性、Host 与 Client 正则等价性对拍。**必须 FAILURES: 0**。
3. UI 改动用本地 harness 截图：`node dev/harness/fixture.mjs`（+ `tabs.mjs` 驱动状态），产出 `dev/harness/shots/*.png`，然后**用 read_image 看这些图**。
   - ⚠️ **不要用真实 GUI 的 URL 截图验证**：会拿到 `dsh web authentication required; reopen the URL printed by dsh web.`（`live-*.png` 全是这张图，等于没验证）。
   - harness 用的是 fixture 假数据，只能证明布局；**真实数据下的观感必须由用户在 GUI 里确认**，报告时要写清这一点。
4. 交互/无障碍自查：tab 用 `role=tablist` + roving `tabIndex` + 方向键；三态筛选控件用 `aria-pressed` true/mixed/false；状态不能只靠颜色表达（挂锁开/合就是为此）。

## 5. 动手前必须确认没撞坏的回归锚点

`grep` 这些标识，少一个就说明改坏了：

- `rowVisible = !open || !full` —— 展开态空白卡片（D-15/D-18 的修法，四格状态矩阵都必须非空）
- `reloadFull(` / `onReloadFull` / `mbx-pending` —— 详情缓存失效即重取，禁止再出现"删缓存但保持展开"
- `prefetch (` / `onPrefetch` / `inflight` —— hover/focus 预取与去重（首次展开不闪）
- `mbx-mirror` / `mirrorNodes` / `dropInline` —— 标签药丸高亮；**textarea 的真实文字绝不能设成透明**（中文 IME 合成期会看不见，v3.2/v3.3 已验证并回滚过一次）
- `mbx-seal` / `latch` / `privMode` —— 记录卡封存开关（常驻锁定 + 持久化）
- `TagChip` / `tagView` / `cycleTag` —— 标签行即筛选器（点=包含，再点=排除，三下取消）
- `compact(e, includePrivate)` / `allowPrivate` / `inlineTags: false` —— 私密条目的正文与**标签**都不外泄给 agent 通道（D-11/D-22）；任何筛选条件生效时不得放出掩码行
- `mbx-deck` 的高度规则必须写成 `min-height: …; flex: 0 0 auto`：`.mbx` 是滚动 flex 列，**只给数值 min-height 会覆盖 flex 项目自带的 `min-height:auto` 地板**，卡片会被压缩、内容溢出盖住下面的筛选行（v4.2.4 就这么引入过真 bug，靠 harness 的「点取消」抓出来）

**架构地雷（务必别碰）**：`Compose(...)`、`AiBand(...)`、`Item(...)`、`ItemDetail(...)`、`ScopeBar(...)` 是被当**普通函数**调用的，所以它们内部的 `useState/useEffect/useRef/useMemo` 全部挂在 `View` 的 hook 列表上。因此**任何一个含 hooks 的面板绝不能改成条件渲染**（`tab === 'x' ? Compose(...) : null` 这种写法会立刻造成 hook 顺序错乱 → 整块白屏，就是 v2.3 那次事故的同一个坑）。隐藏一律用 `hidden` 属性保持挂载。

## 6. 文档回写（D-6）

- 决策进 §0 表格（一行一条，写清"为什么"和代价）；实现细节进对应小节；**变更日志每条控制在 3 行内**，长解释放正文小节，别把 changelog 写成散文。
- 破坏性/隐私相关的取舍必须写"诚实边界"（现有三处：栅栏可被混淆路径绕过、明文落盘直到 v5、已批准发送的内容会留在分析会话日志）。

## 7. 模型与节奏（本项目实测）

- 日常改动用 **`qwen3.8-flash`**。`deepseek-v4.1-flash-1017` 的单步输出预算是 384K，容易在一个 turn 里跑上百步、越走越慢（实测：1 个 turn = 99 步 / 118 次工具调用 / 36 个后台任务，用户体感"10 分钟还在思考"）。
- 提示词里写清**只要方案还是直接动手**，以及**不要自建截图环境**（如果要的话另说）。搭 harness 很贵，一次 turn 就能吃掉几十步。
- 一次 turn 只做一件事：方案 → 确认 → 实现 → 验证，分轮走比一口气跑完快。
