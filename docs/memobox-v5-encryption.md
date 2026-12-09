# Memobox v5 方案：私密内容静态加密（明文不落盘）

> 版本草案 v5.0-draft · 2026-12-07 · 状态：**待用户拍板 §9 的 4 个决策，未开工**
> 上游：[memobox-design-v2.md](memobox-design-v2.md) 的 D-8（私密条目）、D-11（update 不回显）、D-12（路径栅栏）
> 包：`dsh-memobox`（仓库根即包根，源码 [../index.js](../index.js)，DSH Desktop 0.2.2-rc.5）

## 1. 为什么还需要 v5

v4.1 之后，agent 侧的读取面已经收到三层：

| 层 | 机制 | 强度 |
|---|---|---|
| L1 | 工具通道服务端过滤（list/search/get/stats/update） | 代码硬约束，可证明 |
| L2 | `update` 不回显正文（D-11） | 代码硬约束，可证明 |
| L3 | 路径栅栏 `ctx.tools.guard()`（D-12） | **策略栅栏**，可被混淆路径绕过 |

L3 挡不住"铁了心"的 agent。根因不在 memobox，而在平台：**DSH 的 sandbox mode 只管写、不管读**（`dsh-fs-sandbox` README:30/52、`dsh-sandbox-policy` README:162、`dsh-credentials-local` README:199 —— "the file-effect sandbox modes do not deny reads"），也没有 deny-path 配置项；`ctx.tools.restrict()` 只能按名字藏工具，`ctx.fs` 换 provider 属部署级改造。结论：**只要明文以可读文件形式存在，读得到就是读得到**。所以 v5 的目标只有一句话——

> 让磁盘上不存在可读的私密正文。

## 2. 威胁模型（明确防什么、不防什么）

**防**：
- agent（含子代理）通过 fs/shell 工具顺手或刻意读到私密内容；
- 备份、同步盘、`git add`、截图外的批量拷贝把 `notes.json` 整个带走；
- 提示词注入诱导 agent 去"顺手 grep 一下备忘录"。

**不防**（写清楚，避免虚假安全感）：
- 已解锁状态下、拥有同一用户权限的恶意进程读宿主进程内存（那需要内核级隔离，DSH 不提供）；
- 用户自己把口令告诉别人，或在解锁状态下用范围确认条把私密条目发给 AI（那是用户显式授权，D-9 的确认条就是为此存在）；
- 屏幕录像、键盘记录、以及你已批准发送后留在分析会话日志里的内容。

## 3. 方案总览：口令 → KEK → 信封 DEK → 逐条 AES-256-GCM

```
口令（只进内存，永不落盘）
  └─ scrypt(N=2^14, r=8, p=1, salt) → KEK          # 无新依赖，node:crypto
       └─ 解密 private.json.wrap → DEK（库级数据密钥，随机 256bit）
            └─ 逐条 box：AES-256-GCM(DEK, iv=随机12B, aad=id+"|"+rev)
                 └─ 附件：HKDF-SHA256(DEK, info=rel) → 每文件独立密钥，GCM
```

- **信封（DEK 用 KEK 包裹）**：改口令只需重包 `wrap`，不必重写全部条目与附件；KDF 参数也随文件走，便于以后升级。
- **逐条 box + AAD**：单条被篡改/回放到别处会 GCM tag 失败；`rev` 递增防同条旧密文重放。
- **附件 HKDF 派生**：密钥从 DEK + 相对路径推出，密文文件自描述（头部存 iv/tag），不额外记密钥表。
- **口令校验**：不做独立 hash 校验串——`wrap` 解不开（tag 失败）即"口令错误"，天然区分。

## 4. 数据布局

```
~/.dsh/notes/
  notes.json        明文条目（private 字段消失，不再出现私密内容）
  private.json      { version:1, kdf:{algo,N,r,p,salt}, wrap:{iv,tag,data},
                      entries:[ { id, rev, box:{iv,tag,data} } ] }
  images/ files/    明文附件（非私密条目）
  sealed/           私密条目附件密文：<id>-<seq>.bin（头：iv|tag|len）
  meta.json         不变（analysisSessionId、prefs.privMode、prefs.lockAfterMin）
```

- 分文件而非字段级加密：`notes.json` 保持"可读的普通收藏"，任何 bulk 分析、备份、diff 都不受私密影响；私密的存在性（条数、id、时间）可见，内容不可见——这正是 agent 需要的最小信息量。
- `sealed/` 单独目录，栅栏与 `.gitignore` 建议都只针对它。

## 5. 密钥生命周期与界面

| 状态 | 表现 |
|---|---|
| **锁定**（进程启动后默认） | 视图顶部一条「已锁定 · N 条私密」+ 口令输入框（`type=password`，不写日志、不进会话）；列表仍显示 `🔒` 徽章行（id/时间来自 private.json 明文头），点开是"需解锁"占位 |
| **解锁** | scrypt ~150ms 后 KEK/DEK 存内存；`private.json` 载入，私密行进列表与详情，范围确认条可选「包含私密」 |
| **自动重锁** | 空闲 N 分钟（默认 10，`prefs.lockAfterMin`，0=不重锁）或手动「锁定」按钮：清内存密钥，`global.gc` 不指望，只丢引用并覆盖本地缓冲 |
| **改口令** | 重包 `wrap`（原子写），无需重新加密条目 |
| **进程重启** | 回到锁定态。口令**任何情况下不落盘**，包括 `ctx.credentials`（同用户进程可读，文档自陈 "discretion, not a boundary"，存了等于没加密） |

**忘记口令 = 数据不可恢复。** 建议：首次设置口令时强制生成一张一次性**恢复码**（随机 20 字符，直接是 DEK 的十六进制），让用户抄下来存到别处；`private.json` 里存一个用恢复码包裹的 DEK 副本（`rescue` 字段）。要不要做，见 §9-Q3。

## 6. 各通道行为变更

| 通道 | 锁定态 | 解锁态 |
|---|---|---|
| 工具 `list/search/get/stats/update` | 与现在一致：掩码行、拒正文、`privateCount`（从 private.json 明文头计数） | **仍然一致**——L1/L2 过滤不因解锁而放宽，这是纵深 |
| UI RPC（`includePrivate`） | 只回锁定占位 + 条数 | 全量可见可编辑 |
| `/note ? xxx`（agent 通道） | **拒绝**并提示"库已锁定，请在视图解锁后再存私密"（不能拿明文写进 notes.json，也不能没密钥就写密文） | 接受：加密写入 private.json；回执只回 id 与 `sealed: true`，**不回显正文**（顺带把 v4 里"add 回显自己写的文本"这条也收紧） |
| 范围确认条 | 私密条目计入「N 条已锁定，未包含」，勾选框禁用 | 与现在一致 |
| `/notes` 命令 | `🔒 (locked)` | `🔒 (hidden)` |
| `asset` 路由 | 私密附件走 `sealed/`，只在解锁且 UI 通道请求时解密回吐（流式，不落临时明文文件） | 同左 |
| 路径栅栏（D-12） | 保留，但降级为"防误读 + 明确报错"，不再是主边界 | 同左 |

## 7. 迁移与回滚

1. **升级检测**：`notes.json` 里存在 `private: true` 条目 → 视图顶部横幅「发现 N 条 v4 明文私密条目」→ 用户设定口令后：逐条加密进 `private.json`，从 `notes.json` 删除该条目及其附件（移到 `sealed/`），写前把旧 `notes.json` 备份为 `notes.json.pre-v5`。
2. **未解锁不迁移**：升级后没设口令前，v4 行为原样保留（不假装安全，横幅常驻提醒）。
3. **回滚**：`private.json` + `sealed/` 可一键"解密回明文"（解锁状态下执行，写回 notes.json 并删除密文），数据不锁死。
4. **损坏**：`private.json` 解析失败沿用现有策略——改名 `private.json.broken-*`、从空库继续、UI 提示可恢复备份。

## 8. 分期与验收

| 阶段 | 内容 | 验收 |
|---|---|---|
| v5a | `Store` 拆分 + 加密层（scrypt/信封/GCM box/HKDF 附件）+ 迁移与回滚 + 单测 | `selftest.mjs` 新增：锁定态四通道零泄漏、口令错误、改口令不重加密、迁移幂等、密文篡改被 tag 拒 |
| v5b | UI：锁定横幅与口令输入、锁定/解锁/改口令/恢复码、列表与详情的锁定态、范围确认条联动 | 手工：重启后需解锁才能看到私密；解锁后一切如 v4.1 |
| v5c | `/note ?` 在锁定态的拒绝文案、`/notes` 的 `(locked)`、asset 流式解密、`prefs.lockAfterMin` | 手工 + 文案双语 |
| v5d | 文档与栅栏降级说明（README「诚实边界」改写、设计文档 D-15+） | 复查无夸大表述 |

预估工作量：v5a 最重（约 250 行 Host 代码 + 回归），v5b 次之，v5c/d 小。**不做**：多设备同步、云密钥、TPM/DPAPI（同用户 agent 可调用，给了假安全感，明确排除）。

## 9. 需要你拍板的 4 个问题

1. **口令 vs 免口令**：坚持"口令永不落盘"（真边界，代价是每次重启要解锁）？还是接受"存进 `ctx.credentials` 免口令"（方便，但对同用户 agent 只是混淆——我不推荐）？
2. **自动重锁**：默认 10 分钟空闲重锁、可设 0=不重锁，可以吗？还是"每次打开视图都要解锁"？
3. **恢复码**：要不要强制生成一次性恢复码（忘记口令时唯一退路，代价是多一份能解密的东西）？
4. **`/note ?` 在锁定态**：直接拒绝（我推荐，语义干净），还是"先暂存到待密封队列、下次解锁时自动加密入库"？
