# MemoBox（收藏与备忘）

[English](README.md) | 中文

[![test](https://github.com/zhang-haoquan/dsh-memobox/actions/workflows/test.yml/badge.svg)](https://github.com/zhang-haoquan/dsh-memobox/actions/workflows/test.yml)

**DeepSeek Harness（DSH）的个人收藏与备忘插件。** 把「发到微信文件传输助手」那个习惯搬进 DSH，
顺手记的文字、链接、截图留成本地文件，用标签整理，并可以按你划定的范围交给 AI 分析。

MemoBox 是一个插件，不是一个独立应用：它在左栏加一个一等视图，在任意输入框加两个斜杠命令，
并给 agent 一个 `memobox` 工具。数据全部是你机器上的纯文件。

## 功能

- **随手记**：任意会话输入框里 `/note <一句话或链接>`，可同时粘贴图片/文件；链接自动识别，
  正文里的 `#词` 直接变成标签。`/notes` 看最近 15 条。
- **一个真正的视图**：左栏 **MemoBox** 条目里新增、浏览、搜索、筛选、多选、展开、
  二次编辑（正文/链接/标签/附件增删）、删除、发起 AI 分析。**设置里没有 MemoBox 分区**，
  功能不会两处维护。
- **标签是主结构**：输入时 `#词` 就被涂成彩色药丸，`#` 后敲字有候选气泡（`↑↓` 选择、`Tab`/`Enter` 补全），
  一个标签一个持久颜色，别名自动折叠（`示例小吃店` → `示例小吃`），避免碎片拼写。左侧独立标签栏按创建时间倒序展示，
  左键筛选/取消、hover 图标或右键/Alt 排除，窄屏自动折叠为抽屉。
- **AI 分析先说范围**：批量动作（周回顾 / 找关联 / 灵感卡 / 标签整理 / 自定义指令）从不自己读库，
  每次先让你勾选「已选中 / 当前筛选 / 最近 7 天」，私密条目始终自动排除、绝不发给 AI。结果流进右栏的会话页签，
  结论可以用 annotate 回写到对应条目。
- **隐私是代码保证的**：私密条目由 Host 侧在交给 agent 之前就过滤掉，详见[隐私](#隐私)。
- **纯文件、零锁定**：`notes.json` 加 `images/`、`files/` 两个目录，复制即备份，
  也可以 grep、同步盘、随时删掉。

## 环境要求

| | |
|---|---|
| DSH | `>=0.2.2-rc.5 <=0.3.0-rc.1`，且带 **Plugins** 页面（桌面版，或 `dsh web`） |
| pnpm | 在 `PATH` 里 —— DSH 用它安装插件 |
| Node.js | ≥ 20，仅用于跑回归测试和开发脚本 |

## 安装

MemoBox 是一个 bundle：安装 = 让 DSH 加载这个包并启用 `memobox` 这一行。

### 方式 A —— 本地目录（推荐）

1. 拿到代码，放在一个**长期不变**的位置（之后挪目录会让 `link:` 失效）：

   ```bash
   git clone https://github.com/zhang-haoquan/dsh-memobox.git
   ```

2. 在 DSH 左栏打开 **Plugins** → **Add plugin** → 选中 `dsh-memobox` 目录。
   DSH 会把它记为 `link:` 依赖并启用 bundle。
3. 刷新页面，左栏出现 **MemoBox** 条目。（如果是重新加载 Host 代码而非首次安装，重启 DSH 更保险。）

也可以直接让 DSH 里的 agent 帮你装：告诉它插件目录的绝对路径，它走的是同一个 Plugin Manager 操作。

### 方式 B —— 打包好的 tgz

从 [Releases](https://github.com/zhang-haoquan/dsh-memobox/releases) 下载
`dsh-memobox-4.3.0.tgz`，在 **Add plugin** 里选择它即可；也可以自己打：

```bash
npm pack                 # → dsh-memobox-4.3.0.tgz
```

安装不需要构建：包里就是 `index.js`、`client.js`、patch、语言文件和图标。

### 装完即用，零配置

安装后 MemoBox 直接可用。数据目录在第一次写入时创建于 `<DSH_HOME>/notes`
（即 `~/.dsh/notes`，Windows 上是 `C:\Users\<你>\.dsh\notes`），视图顶部也会显示当前路径。

## 配置

配置写在 profile patch 的插件行上（`~/.dsh/profiles/<profile>/cordis.patch.yml`，
profile 通常是 `desktop` 或 `web`）：

```yaml
- insert:
    - id: memobox
      name: 'dsh-memobox'
      config:
        dataDir: 'D:\notes\memobox'   # 可选
        fence: true                   # 可选，默认 true
```

| 键 | 默认值 | 含义 |
|---|---|---|
| `dataDir` | `<DSH_HOME>/notes` | 条目、附件和 `meta.json` 的存放位置。 |
| `fence` | `true` | 保留路径栅栏：任何参数里出现数据目录的工具调用一律拒绝。只在手工调试存储时设 `false`，它会拿掉一层真实的（虽然是软的）隐私保护。 |

改 Host 侧配置后需要重载插件（或重启 DSH）；只改 UI 的话刷新页面即可。

## 使用

### 命令

| 命令 | 作用 |
|---|---|
| `/note <文字或链接>` | 记一条。随命令粘贴图片/文件即可作为附件；正文里的 `#标签` 会变成标签。 |
| `/note ? <文字>` | 同上，但标为**私密**（行首 `? `）。解除私密只能在 UI 里做。 |
| `/notes` | 最近 15 条速览，私密行只显示 `🔒 (hidden)`。 |

### 视图

记录卡与 AI 分析卡是同一张卡的两个页签，切走再切回，草稿、待发图片和锁定中的「私密」都还在。
「私密」是一颗挂锁药丸，开关常驻锁定（写进 `meta.prefs.privMode`），连记多条私密不必每次点。
展开后的卡片里，**正文和 AI 边注是可读、可选的文字区**：拖选或双击选词都不会把卡片收起，复制完照样停在那儿。
收起卡片请点卡片上的信息条（id/时间那一行）或按 `Esc`。

### Agent 工具

agent 通过一个 `memobox` 工具读写：

| action | 用途 |
|---|---|
| `add` | 新建条目（`text`、`url`、`tags`、`paths`、`private`）。 |
| `update` | 修改条目；命中私密条目时绝不回显正文。 |
| `list` / `search` | 分页或搜索；私密条目返回掩码行。 |
| `get` | 读单条；私密条目直接拒绝。 |
| `annotate` | 追加一条 AI 边注。 |
| `delete` | 删除条目。 |
| `stats` | 总数、`tagCloud`（标签 + 计数 + 最近使用 + 颜色）、`untagged`。 |

可以这样问：*「用 memobox 列出最近一个月的条目，找出主题关联和值得跟进的事，
把结论 annotate 回对应条目。」* 周期性分析可以配合 DSH 定时任务。

## 隐私

私密条目由**服务端代码**过滤，不是靠提示词约定：

- `list` / `search` 只返回掩码行（`🔒 私密条目（内容已隐藏）`），私密正文永远不参与内容匹配；
  任何筛选条件生效时也不会把私密行筛出来。
- `get` 拒绝返回正文；`update` 只回确认对象（id / 标志位 / 时间），不回显正文与标签；
  `stats` 只给计数。
- 私密条目的**标签同样不开放**——`#合同` 这类标签反复出现本身就是生活轨迹。
- **解除私密只能在 UI 做**：工具通道传 `private: false` 会被忽略。
- **路径栅栏**：一条单调（monotonic）的 `ctx.tools.guard()`，任何工具调用（`read` / `grep` /
  `glob` / `pwsh` / `write` / `read_image` …）只要参数里出现数据目录就直接拒绝，
  agent 没法绕过工具去 `cat notes.json`。调试时可在插件行配置 `fence: false`。
- **私密条目绝不发送给 AI（零例外）**：批量分析先确认范围（已选中 / 当前筛选 / 最近 7 天），
  范围内的私密条目始终自动排除、不提供包含开关；单条私密卡片不显示「就这条问 AI」输入框。
  只有你在 UI 中主动解除私密（转为公开）后，该条目才能交给 AI 分析或提问。

**诚实的边界**（写清楚，而不是藏起来）：

- 私密内容目前仍以**明文**存在数据目录里，直到 v5 加密落地
  （[方案](docs/memobox-v5-encryption.md)）。栅栏拦的是「顺手就读到」，不是「防本机恶意进程读取」。
- 栅栏是策略栅栏、不是内核边界：刻意混淆路径的 shell 拼串仍可能绕过。
- 经你批准发送出去的内容会留在那次分析会话的日志里；视图里的**重置分析会话**可以清掉那段历史。

## 数据

```
~/.dsh/notes/
├── notes.json      # 条目索引：{ id, createdAt, updatedAt?, text, url, tags,
│                   #   attachments, annotations, source, private? }
├── images/         # 粘贴图片的副本
├── files/          # 其他附件副本
└── meta.json       # 分析会话 id、界面偏好（如 prefs.privMode）
```

写入是原子的。`notes.json` 损坏时会备份为 `notes.json.broken-*`，从空库继续，
视图顶部会提示。停用或卸载插件**不会**删除数据；备份就是复制整个目录。

## 开发

```bash
node --check index.js && node --check client.js   # 语法（CSS 是一段模板字符串）
npm test                                          # 等价 node selftest.mjs
npm run check:pack                                # 校验发布文件清单
```

`selftest.mjs` 用假 ctx 在临时目录里驱动真实 Host 模块，覆盖双通道掩码与解锁、
`update` 不回显、栅栏的 deny/allow 用例、内联 `#` 解析、标签过滤、颜色稳定性，
以及 Host 与 Client 的正则等价性对拍。判据始终是输出的 `FAILURES: 0`。

UI 回归用纯假数据的假宿主，不读也不写你的真库：

```bash
npm i -D playwright && npx playwright install chromium
DSH_CHECKOUT=/path/to/dsh-checkout node dev/build-react.mjs   # 从宿主抽 React
node dev/harness/fixture.mjs                                  # http://127.0.0.1:11098/
node dev/harness/tabs.mjs                                     # 断言 + 出图到 shots/
```

`MEMBOX_PLAYWRIGHT` / `MEMBOX_CHROME` 可以复用已有的 Playwright 或浏览器二进制。
截图落在 `dev/harness/shots/`（已 gitignore）；本 README 里的两张图就是从这里拷出来的。

目录结构：

```
index.js            Host 侧：命令、工具、RPC、栅栏
client.js           Web 侧：视图（作为 client 模块注册）
cordis.patch.yml    Loader patch，插入 `memobox` 行
locale/{en,zh}.json Plugin Manager 里的标题与描述
selftest.mjs        Host 回归测试（随包发布，不参与运行时）
dev/                假宿主 + 浏览器 harness（不随包发布）
docs/               设计记录与 v5 加密方案
```

设计记录（每条决策及其代价）见 [docs/memobox-design-v2.md](docs/memobox-design-v2.md)。

## 许可

[MIT](LICENSE)
