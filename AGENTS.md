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
| `package.json` 的 `files` / 包内容 | 跑 `npm run check:pack`；进不进包只由 `files` 决定，见 §8 |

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

**组件调用规矩（D-26 已修，别再退回去）**：`Compose`、`AiBand`、`ScopeBar`、`Item`、`ItemDetail`、`View`、`Lightbox`、`Boundary` 一律用 `h(Comp, props)` 调用（`Item` 的 `key` 写在 props 里）。历史上它们是被当普通函数调用的，hooks 全挂在父组件上——把面板改成条件渲染就会 hook 顺序错乱、整块白屏（v2.3 事故的形态）。现在 hooks 各归各位，条件渲染是安全的；`hidden` 保持挂载是产品选择（草稿不丢），不再是正确性约束。**新增含 hooks 的组件时，禁止 `Foo({...})` 这种写法。**

## 6. 文档回写（D-6）

- 决策进 §0 表格（一行一条，写清"为什么"和代价）；实现细节进对应小节；**变更日志每条控制在 3 行内**，长解释放正文小节，别把 changelog 写成散文。
- 破坏性/隐私相关的取舍必须写"诚实边界"（现有三处：栅栏可被混淆路径绕过、明文落盘直到 v5、已批准发送的内容会留在分析会话日志）。

## 7. 模型与节奏（本项目实测）

- 日常改动用 **`qwen3.8-flash`**。`deepseek-v4.1-flash-1017` 的单步输出预算是 384K，容易在一个 turn 里跑上百步、越走越慢（实测：1 个 turn = 99 步 / 118 次工具调用 / 36 个后台任务，用户体感"10 分钟还在思考"）。
- 提示词里写清**只要方案还是直接动手**，以及**不要自建截图环境**（如果要的话另说）。搭 harness 很贵，一次 turn 就能吃掉几十步。
- 一次 turn 只做一件事：方案 → 确认 → 实现 → 验证，分轮走比一口气跑完快。

## 8. 发布与包内容

- **进不进包只由 `package.json` 的 `files` 白名单决定**：`.gitignore` 对 `npm pack` 无效，也没有 `.npmignore`。`dev/`、`docs/`、`dist/`、`scripts/` 全靠「没列进 `files`」排除。新增运行时文件（JS 模块、locale、图标）必须同步加进 `files`，否则包会静默缺文件、别人装上就坏——这是比「dev 泄漏」更现实的风险。
- **固定校验**：`npm run check:pack`（= `node scripts/check-pack.mjs`）调 `npm pack --dry-run --json` 读真实打包清单，断言恰好的 11 个文件、不含 `dev/` `docs/` `dist/` `scripts/` 或任何 `.tgz` / `.env` / `.pem`。期望清单写死在脚本的 `EXPECTED` 里，**加/删发布文件时 `files` 与 `EXPECTED` 两处一起改**，否则 CI 会红。
- **CI**：`.github/workflows/test.yml` 在 push / PR 时跑 `node selftest.mjs` + `npm run check:pack`，任一失败即红。
- **Release 一律中文在前、英文在后**，标题与正文都这样：
  - 标题：`<版本> · <中文一句话> / <English one-liner>`，例 `4.2.4 · 首个公开版本 / First public release`
  - 正文：`## 中文` 段（版本说明 + 变更列表 + 安装方式）→ `## English` 段（同内容英文）
  - 命令：`gh release create v<版本> "dist/dsh-memobox-<版本>.tgz" --title "<标题>" --notes "<正文>"`
- GitHub 的两个硬限制：仓库描述是单行文本（中英用 ` | ` 分隔，换行会被吃掉）；Topics 只能是 ASCII slug，写不了中文。

## 9. 提交信息用中文

- **提交标题与正文一律中文**（`CI`、`README`、`npm` 这类术语可以直接用英文）。格式：`<类型>: <一句话>`，类型取 `功能` / `修复` / `文档` / `工程` / `发布`，例：`文档: 补上 Actions 状态徽章`、`修复: 私密条目的标签不再外泄`。
- 标题 40 个汉字以内，写清「改了什么」；动机、代价、验证方式放正文，中文分点，不写成散文。
- 一次提交只做一件事；版本号与 `docs/` 变更日志对齐。
- 历史提交默认不回改——重写历史会让别人已有的 clone 失效；确需改写先单独确认。
