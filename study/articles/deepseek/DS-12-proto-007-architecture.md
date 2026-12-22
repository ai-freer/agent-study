---
id: "DS-12"
vendor: "DeepSeek"
title_zh: "原型 007 · 系统架构与消息投递"
title_en: "007 Architecture & delivery"
published_at: "2026-10-31"
era: "E4 (2026.08–2026.12)"
kind: "prototype-spec"
domains:
  - "D5-长程框架与运行时"
  - "D1-编排与控制流"
  - "D4-工具与技能接口"
  - "D8-规模并发与无人值守"
official_url: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/007-architecture.md"
raw_path: "raw/deepseek/prototype/docs/007-architecture.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# DS-12 · 原型 007 · 系统架构与消息投递

## 来源与元信息卡

| 字段 | 内容 |
| --- | --- |
| 中文标题 | 原型 007 · 系统架构与消息投递 |
| 英文原题 | 007 Architecture & delivery |
| 厂商 | DeepSeek |
| 发布日期与代际 | 2026-10-31 · E4 (2026.08–2026.12)（原型仓库快照 commit `8c32a9dc`） |
| 资料类型 | `prototype-spec`（面向开发者的实现架构手册与代码索引） |
| 架构域 | `D5-长程框架与运行时`、`D1-编排与控制流`、`D4-工具与技能接口`、`D8-规模并发与无人值守` |
| 官方原文外链 | [deepseek-ai/dsh-superagent-prototype · docs/007-architecture.md](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/007-architecture.md) |
| 本地原文 | [原文](../../../raw/deepseek/prototype/docs/007-architecture.md)（617 行，70,507 B） |
| 本地附件/图表 | 0 个本地图片附件；原文含 1 张内嵌 Mermaid 架构图与多张结构化契约/模块/测试索引表 |
| 现行三书映射 | `01-全景全书`：[5.3](../../../docs/01-全景全书.md#sec-5-3)（L570）、附录索引（L1142）；`02-产品精要`：[≈8.3](../../../docs/02-产品精要.md#sec-8-3)（L413）；`03-工程精要`：[1.3](../../../docs/03-工程精要.md#sec-1-1)（L65–L69，无显式 DS-12 编号引用）、[1.5](../../../docs/03-工程精要.md#sec-1-5)（L80–L93） |

> 注：原文文档主标题写作 `# 007 Architecture`，本项目归档中文标题补充了「与消息投递」，以凸显文档中 `Effects` 队列、`Outbox` 事务回执与 `Sessions` / `DshExecutor` 投递链路的核心工程分量。

## 1. 30 秒导读与问题语境

`007-architecture.md` 是 `dsh-superagent-prototype` 系列文档（`000`–`008`）中承上启下的**开发者实现指南**。它把 `001-domain.md` 到 `006-deployment.md` 的概念、授权、执行、提示词、面板与部署规格，逐一落实为 TypeScript 类、接口、SQLite 表结构、副作用队列、模型工具面、测试套件与代码目录索引。

如果要解决的核心工程问题是——**如何在一个嵌入 DeepSeek Harness 的常驻单进程应用里，同时维持严格的领域一致性、可靠的跨渠道消息投递、可恢复的后台执行、有界的模型阅读面，以及可测试的模块边界**——原文给出了非常清晰的五条架构支柱：

1. **核心与胶水分离 + 单写者（One writer per state）**：`Engine` 处于纯内存同步核心层（`src/core`，除 Node 哈希外无外部依赖、不做 I/O），所有领域状态只允许通过 `Engine` 事务修改，外部世界经由 `Effects`、`Outbox`、`DshExecutor`、`MasterAssessor`、`SourceRegistry` 等适配器端口驱动。
2. **事务内落回执 + 入队，提交后再执行（Transactional Outbox & Effects）**：每条 `Engine` 命令在一个 SQLite 事务内同步变更聚合根，并通过 `Outbox.send` 同事务写入回执（`outbox` 表）与 `reply` 副作用（`effect` 表）；真正调用外部渠道 API、唤醒主会话或启动 Worker 的动作都在 `commit` 之后由 `Effects` 异步执行，从而避免「本地状态已改但外部任务丢失」或「事务回滚却已向外部发出请求」。
3. **角色化的最小接口切片**：外部调用方拿不到完整的 `Engine`，只能通过 `Pick` 类型获得所属角色的受限视图（`EngineForSources`、`EngineForMainSession`、`EngineForPeople`、`EngineForSettings`、`EngineForExecutor`），且命名严格区分祈使句命令（可拒绝）与过去式事实（适配器回报）。
4. **双层模型交互面（Main Session vs Executor）**：主会话拥有 14 个应用工具与 `dsh-superagent-router` 预设（硬性禁止长等待的 `noWait` 守卫），负责评估、路由、回复与配置；每个 Ticket 独享一个目录和 Executor 会话，只有 6 个应用工具且被限制在自身 Ticket 数据范围内，任务结束后拒绝工具调用。
5. **诚实记录架构债与未决边界**：原文没有掩盖原型阶段的局限——明确列出了通用模块中仍残留的 8 处 GitHub/Feishu 硬编码依赖、只增不删的 SQLite 表与 KV 记录、重启即失的内存读缓存（`TextCache`），以及尚未收口的信任边界与部署隔离两个开放问题。

## 2. 原文核心架构与机制拆解

### 2.1 总体拓扑与核心类关系

原文开篇用一张 `flowchart TB` 描述了入口层、`Engine`、端口适配器、`Effects` 队列与 `Store` 的单向控制和数据流。下面基于原文第 9–25 行及各小节说明还原完整架构拓扑：

```mermaid
flowchart TB
  plugins["Source plugins (GitHub / Feishu)"] -->|SourceContext| engine["Engine (src/core/engine.ts)"]
  tools["Session tools (Main 14 / Executor 6)"] --> engine
  http["Management routes (/orchestrator/api)"] --> engine
  settings["Settings (src/app/settings.ts)"] -->|policyChanged| engine
  passes["Passes (2s loop / on-demand)"] -->|evaluateDue| engine

  engine -->|Repositories| store["Store (orchestrator.sqlite)"]
  engine -->|Policy| policy["Policy (src/policy.ts)"]
  engine -->|SourceScope| registry["SourceRegistry"]
  engine -->|Assessor| assessor["MasterAssessor"]
  engine -->|Executor| executor["DshExecutor"]
  engine -->|Outbox| outbox["Outbox (only receipt writer)"]

  assessor -->|decide| engine
  executor -->|"assignmentStarted / inputsDelivered / inputsRead / turnEnded / report"| engine

  assessor & executor & sessions["Sessions (src/app/sessions.ts)"] & outbox -->|enqueue inside tx| effects["Effects (durable queue)"]
  effects -->|after commit execution| store
  outbox -->|reply effect via SourceRegistry.send| plugins
```

`Runtime`（`src/app/runtime.ts`）是应用的组合根（composition root），**不包含任何领域规则**。它负责：
- **构造期**：锁定状态目录（`stateDir`），打开 SQLite `Store`，实例化各组件；由于 `DshExecutor` 和 `MasterAssessor` 需要回调 `Engine`，`Runtime` 通过 getter 注入引用以消除构造环依赖。若构造失败，立即关闭 `Store` 并释放目录锁。
- **启动期**：注册管理 HTTP 路由 → 执行 `Setup` → 安装 `Sessions` 和 `DshExecutor` 钩子 → 确保主会话存在 → 启动 Policy 同步 → 调用 `resume` 恢复被中断的 Assignment → 启动 `Passes` 和 `Effects` → 置位 `ready`。
- **关闭期**：取消进行中的 turns → 等待 `Passes`、`Effects` 和 agents 退出 → 恢复进程环境变量 → 关闭 `Store` → 释放目录锁。
- **对外暴露**：Source 插件通过窄接口 `SourceHost` 注入 `Runtime` 作为 `orchestrator` 服务。

`Runtime` 内部还协同四个关键部件：

| 部件 | 模块路径 | 核心职责 |
| --- | --- | --- |
| `Setup` | `src/app/setup.ts` | 按 worker shell 的执行方式探测 CLI，解析仓库与账号，写入并应用 worker 环境变量与命令 shim，保存 setup 问题；`Settings` 变更账号字段时通过它校验并重启 |
| `Passes` | `src/app/passes.ts` | 单线程串行调度：每 2 秒或在命令请求时执行一轮（先跑到期 `Effects`，再跑 `Engine.evaluateDue`）；期间若收到新请求，合并为当前轮结束后再跑一轮 |
| `Outbox` | `src/app/outbox.ts` | `Engine` 的 `Outbox` 端口实现，也是**唯一写 `outbox` 回执表**的组件；`send` 在同一事务保存回执并入队 `reply` 副作用；处理函数经 `SourceRegistry.send` 发送 |
| `Notices` | `src/app/notices.ts` | 将领域事件与 worker 活动转换为主会话消息：`eventNotice` 处理领域通知；`reportRelay` 立即转发向人提问、将普通进度留在 Ticket 上并中继其他报告；`followupRelay` 标出拥有人工追问的 Ticket |

### 2.2 `Engine` 纯核心、五部件分层与角色切片

`Engine`（`src/core/engine.ts`）是 `Trigger`、`Thread`、`Decision`、`Ticket`、`Assignment` 五类核心聚合根的唯一写者。它的所有方法都是**同步（synchronous）**的：每条命令在一个事务内完成状态变更；例外是 `evaluateDue`，它对每个发生变化的 `Eval` 或 `Ticket` 各自开启独立事务，避免单一异常拖垮整批调度。无效请求统一抛出 `UserError(code, values)`（`src/core/errors.ts`）。

内部通过继承 `EnginePart`（`src/core/part.ts`）的五个子部件组织，依赖严格单向无环：

| 子部件 | 核心职责 | 单向依赖 |
| --- | --- | --- |
| `Intake` | 接收 Source 的 `Trigger`：按去重与过滤结果落库一次、记录所属 `Thread` 及关联、扇出给订阅该 `Thread` 的 Ticket；除非是已触达 Ticket 的人类消息，否则在主 `Thread` 排队等待 Eval | `Tickets` |
| `Evals` | `Thread` 级评估生命周期：批处理、准入门槛强度/执行者/依据（`primary` Trigger）、从候选实际送达时刻起算的超时与暂停顺延、超时重排队、重放/退回、Policy 变更重排、以及终态 Decision（`accept`/`stop`/`ignore`/`unavailable`） | `Tickets` |
| `Tickets` | `Ticket` 生命周期：接受时原子创建 Mandate/Subscriptions/首个 Assignment、跟踪外部 `Thread` 及关闭聚合（`followsDone`）、挂载/上下文订阅、Inputs 与 notes、恢复（及拒绝恢复的条件）、重试、重启、停止与结束、Policy 变更受影响 Ticket 通知 | `Replies` |
| `Assignments` | 承接执行器与 worker 上报的事实：Assignment 启动、Inputs 送达/读取/失败、重启中断、worker 的 `Report` 及向人提问 | `Tickets`、`Replies` |
| `Replies` | 经由 `Outbox` 发起渠道写入：`acknowledgement`、`answer`、`result`、`attention` 四类消息各自遵循准入规则 | 无 |

对外接口采用 `Pick<Engine, ...>` 拆分为 5 类角色视图加 1 个调度入口，并严格执行**祈使句 = 请求（可拒绝）、过去式 = 事实（适配器已发生）、名词 = 查询**的命名纪律：

- **`EngineForSources`**：`receive(trigger)`（返回 `stored` / `duplicate` / `filtered`）、`bindThread(ticketId, thread, own)`、`threadClosed(thread, outcome, at)`。
- **`EngineForMainSession`**：`candidate(triggerId)`、`candidateDelivered(evalId)`（超时从**实际送达主会话**起算，而非创建时！）、`decide(triggerId, outcome)`、`attach(ticketId, triggerId, note?)`、`requestStatus(ticketId)`、`note(ticketId, text)`、`reply(request)`。
- **`EngineForPeople`**：`stopTicket(ticketId, reason?)`、`retryTicket(ticketId)`（仅针对 `canRetry` 状态）、`reevaluate(triggerId)`、`unsubscribe(thread)`、`dismiss(decisionId)`。
- **`EngineForExecutor`**：`assignmentStarted`、`inputsDelivered`、`inputsRead`、`turnEnded`、`deliveryFailed`、`report`、`markUnrelated`、`followForContext`、`handback`、`assignmentInterrupted`。
- **`Passes`**：`evaluateDue()`（暂停期间不产生 Eval 超时，恢复后所有 Eval 截止时间整体顺延暂停时长；连续超时 2 次重排，第 3 次记录 `unavailable`）。
- **`Settings`**：`policyChanged(from, to, effects)`。

在状态机一致性上，原文特别强调了几组关键不变量：
- **`inputsDelivered` 与 `inputsRead` 严格区分**：前者仅代表消息到达 Executor 会话等待某个 step 拾取；后者代表消息已真正写入会话历史（`user/message` 事件），**被取消或失败的 step 声明拾取不计为已读**，必须在后续出现 `Report` 或 `turnEnded` 时才正式确认已读。
- **`followsDone` 结束条件**：绑定了外部 `Thread`（如 PR）的 Ticket，不是靠 `ready` 报告直接关单，而是在「所有自己打开的（`own`）Thread 均已关闭；若无 `own` 则所有跟随的 Thread 均已关闭」时按最新关闭结果结束（`merged`/`closed`），除非关闭后恢复的工作尚未报 `ready`，或执行器接手了最新非 `progress` 报告之后的人类追问（此时需等 `dropped` 报告再按关闭结果收尾）。
- **`assignmentInterrupted` 恢复判据**：主机停止时正在运行的 Assignment，若属于中途打断或最新报告后又收到了新 Input，则像 retry 一样开启新 Assignment 并附带恢复说明与未拾取的 Inputs（按最老 Ticket 优先）；若中断前已提交报告且无新 Input，则保留原会话。
- **四个共享谓词**：`waitsForPerson`（最近报告为 `blocked`/`failed` 且此后无新人类消息，期间扣留自动 Inputs 与失败启动）、`followupOwners`（仍对某条人类追问负责的 Ticket 集合）、`settled`（已解决请求的 Decision 集合，排除 `stop`/`unavailable`/`routed`/`refused-stop`）、`ticketStage`（实现 `003-execution.md` 的阶段表）。
- **Ticket 结束时的追问回收**：未读追问会重新进入 Eval（除非仍有其他 Ticket 拥有或已被其他 disposition 结算）；已确认/已答复/已退回的消息排除在外；旧记录缺少 acknowledgement disposition 时由 `outbox` 回执兜底。导致 Ticket 被停止的那条消息**不会**自动重新评估。
- **12 个领域事件（`DomainEvents`）**：`trigger.received`、`eval.started`、`decision.recorded`、`ticket.created`、`ticket.resumed`、`ticket.ended`、`assignment.started`、`assignment.ended`、`thread.subscribed`、`thread.unsubscribed`、`trigger.requeued`、`policy.changed`。当前真正有消费者的是 `ticket.ended`、`trigger.requeued`、`thread.unsubscribed`（转 Notice），人类 `trigger.received`（转 `followupRelay`），以及合并/关闭结束时的 `pullEndNotices`（以稳定 id 发一条聊天通知）；其余事件**目前暂无消费者**。

### 2.3 模型、授权基线与 `Policy`

- **`src/core/model.ts` 与 `src/core/reasons.ts`**：`Decision.reason` 是结构化 `Reason` 列表（`code`、`values`、`triggerId`），既供 agent 通过 `reasonText` 读取英文解释，也供面板按 `reason.<code>` 多语言渲染。Ticket 坚持「每项事实只存一份」，关键类型化字段包括 `origin`、`execution`、`delivery`、`follows`（`{thread, own, closed?}`）以及 `ended`。
- **`MandateBasis` 的四种 `via` 依据**：

| `via` | 准入依据说明 |
| --- | --- |
| `addressed` | 允许名单内的发送者直接指向 agent |
| `followup` | 消息落在已有 Ticket 的 Thread 上 |
| `admission` | 命中准入表单元格；`observation` 标记为推断候选 |
| `bot` | 名单内的机器人产生了推断候选 |

- **无状态 `Policy`（`src/policy.ts`）**：每次使用由 `settingsPolicy(settings, scope)` 生成，暴露 `version`、`paused`、`evalTimeoutMs`、`gate()`、`revalidate()`、`admitsInferred()`。`assessmentOutcome` 把模型评估转换为 Engine 结果：强制要求对**每条已启用规则**给出判断、方向明确、命中规则且具备意图证据；非 `auto` 模式下，推断式 accept 会降级记录为「would accept」。`policyVersion` 对规则、接受模式以及各 Source 的 Policy 片段（含 bot 名单）做哈希。

### 2.4 持久化（`Store`）与副作用队列（`Effects` + `Outbox`）

`Store`（`src/app/store.ts`）独占单一 SQLite 文件 `<stateDir>/orchestrator.sqlite`（当前 `SCHEMA_VERSION = 11`），由目录锁保证同一时间只有一个进程可迁移或写入。9 张表结构如下：

| 表名 | 存储内容与关键设计 | 唯一写者 |
| --- | --- | --- |
| `trigger` | 每条 Trigger；`at` 统一使用 `Date#toISOString` 格式以便按文本比较排序 | `Engine` |
| `disposition` | Trigger 去向：Source 过滤码、Eval/Decision、触达 Tickets、重排队、退回原因、确认/答复 Ticket | `Engine` |
| `trigger_thread` | Trigger 与 Thread 的多对多索引，含时间与是否人工消息；时间线分页采用 `<at>|<id>` 游标，避免同时间戳漏条 | `Store`（随 Trigger 写入） |
| `thread` | 订阅、上下文跟随、排队 Triggers、运行中 Eval、连续超时计数、`meta`；含生成列 `active`、`subscribed` | `Engine`（`meta` 由 Source 写） |
| `ticket` | Mandate、origin、execution、Assignments、Channels、Inputs、follows；含生成列 `open`、`active` | `Engine` |
| `decision` | 按 Thread 记录的 Decisions | `Engine` |
| `effect` | 持久副作用队列：按 `kind`/`key` 唯一，含 payload、顺序、失败次数、最近错误与到期时间 | `Effects`（含 schema 11 迁移） |
| `outbox` | 渠道消息回执：按 id 唯一，含 `ticket` 与 `status`（`pending`/`sent`/`dropped`），**永久保留以防同一 id 二次入队**；含生成列 `dropped` | `Outbox` |
| `kv` | `KV`（`src/kv.ts`）统一声明的其他配置/游标/版本记录 | 各命名所有者 |

生成列（generated column）直接从 JSON 列计算并建立索引，因此调度器每轮 `pass` 只扫描活跃集合而无需全表扫。`afterCommit` 确保诸如取消 worker turn 这样的外部动作**只在事务提交后执行，绝不在回滚后误触发**。

`Effects`（`src/app/effects.ts`）对同一 `kind/key` 只保留一行：重复入队会覆盖 payload 并立刻设为到期，但不改变排队顺序。抛出 `Later` 表示暂时延后（如槽位已满、Source 关闭、前序消息未发），**不计入失败次数**。6 类副作用的并发、顺序与重试契约如下：

| `kind` | 处理器 | 语义 | 并发 / 暂停规则 | 重试退避与健康告警 |
| --- | --- | --- | --- | --- |
| `assessment` | `MasterAssessor` | 将 Eval 候选卡 steer 进主会话 turn，送达后通知 Engine 启动超时计时 | 并发 4；暂停时不跑 | 2 s 倍增至 60 s；连续失败 3 次报 health error |
| `launch` | `DshExecutor` | 启动待办 Assignment（prepare 命令、建 Executor 会话、发首条任务消息） | 按空闲 worker 槽位；暂停时不跑 | 瞬态模型/网络错 5 s→300 s 重试 3 次；其他错及 prepare 失败直接失败 Ticket；槽位满/暂停延后 5 s |
| `delivery` | `DshExecutor` | 按顺序把 Ticket 的等待 Inputs 交给运行中 Assignment | 并发 4；暂停时不跑 | 2 s 倍增至 60 s；等槽位延后 2 s；**失败挂在 Ticket 上，不报入 `delivery` 健康项** |
| `relay` | `Sessions` | 将 worker 报告/提问或人类追问 steer 进主会话 turn | **并发 1，严格保序** | 2 s 倍增至 60 s；前一条失败会阻塞后续 `relay` |
| `notice` | `Sessions` | 向主会话静默注入通知（不唤醒） | **并发 1，严格保序** | 2 s 倍增至 60 s；前一条失败会阻塞后续 `notice` |
| `reply` | `Outbox` | 经 Source 发送渠道消息，受同 Ticket 同会话未达 3 次失败的前序消息阻塞；撤回即取消 | **并发 1**；暂停时不跑 | 5 s 倍增至 300 s；Source 关闭或被前序阻塞延后 5 s |

下面用时序图呈现一次经由 `Engine` + `Outbox` + `Effects` 的**事务化消息投递与状态推进**闭环：

```mermaid
sequenceDiagram
  participant Caller as "Main / Executor / Engine"
  participant Engine as "Engine (sync tx)"
  participant Outbox as "Outbox"
  participant Store as "SQLite Store"
  participant Effects as "Effects Queue"
  participant Source as "SourceRegistry.send"

  Caller->>Engine: "reply(request) / decide(accept)"
  Engine->>Store: "BEGIN TRANSACTION"
  Engine->>Store: "Write domain aggregates (Ticket / Disposition)"
  Engine->>Outbox: "send(message)"
  Outbox->>Store: "Insert outbox row (status = pending, unique id)"
  Outbox->>Effects: "enqueue('reply', id, payload)"
  Effects->>Store: "Upsert effect row"
  Engine->>Store: "COMMIT"
  Note over Engine,Effects: "Rollback skips afterCommit and drops queued rows"
  Effects->>Outbox: "Run due 'reply' (concurrency = 1)"
  Outbox->>Store: "Check receipts.behind (< 3 failures)"
  alt "Blocked by earlier pending or Source off"
    Outbox-->>Effects: "Throw Later (retry in 5s, no failure count)"
  else "Ready to send"
    Outbox->>Source: "send(message, commands)"
    alt "Result = sent"
      Outbox->>Store: "receipts.settle(sent)"
    else "Result = gone / unsubscribed"
      Outbox->>Store: "receipts.withdraw(channelGone / channelIgnored)"
    else "Result = waiting (kind not installed)"
      Outbox-->>Effects: "Throw Later (retry in 5s)"
    else "Transient send error"
      Outbox-->>Effects: "Increment attempts (5s -> 300s backoff)"
    end
  end
```

### 2.5 `Sources`、`DshExecutor`、`MasterAssessor`、`Settings`、`Prompts` 与 `Sessions`

- **`Sources` 扩展协议**：`SourceKind`（`src/sources/kind.ts`）声明配置 schema、派生事实、health 条目及可选的 `scope`/`channel`（`allowed`/`send`/`link`）/`threadContext`/`find`/`policy`/`environment`/`refreshLabels`。`SourceRegistry`（`src/sources/registry.ts`）向 `HealthBoard` 声明健康项（禁止重复认领与占用保留名 `sync:`），保证插件注销后的写入无效。通用代码只经 `SourceRegistry` 访问；插件仅拿到窄接口 `SourceContext`（`src/app/source-context.ts`），不能直接碰 `Store` 或 `Engine` 全集。
- **`DshExecutor`（`src/executor/dsh.ts`）**：每个 Ticket 独享一个会话（`workerSessionId`）和目录。`stop` 通过 `Store.afterCommit` 取消 turn。`WorkerSlots` 在启动或唤醒空闲 worker 前预留容量：**人类消息可突破 `maxWorkers` 多占 1 个槽位，且唤醒（wake）优先于新启动（launch）**。瞬态 provider/网络错误各重试 3 次：launch 走 `effect` 退避（5 s→300 s），已运行 turn 失败则分别在 **15 s、30 s、60 s** 后发送续跑消息。
- **`MasterAssessor`（`src/app/assessment.ts`）**：服务 `orchestrator_eval`、`orchestrator_eval_read`、`orchestrator_eval_decide`，为评估会话提供有界的 Thread 上下文与仓库上下文，Eval 结束时 `release` 释放缓存。
- **`Settings`（`src/app/settings.ts`）**：每次保存必须声明 `origin`（`panel` / `tool` / `sync`）；**只有 `panel` 可以修改执行环境或 `SETUP_FIELDS`（`src/deployment.ts`）**。Policy 版本变化时精确计算 `policyEffects` 并只通知受影响的在线 Ticket。
- **`Prompts`（`src/app/prompts.ts`）**：以编号 `Versions` 保存。内置片段（`builtInParts`）覆盖项同时记录团队 `text` 和原始默认键 `base`（默认全文存入 `KV.prompts.builtIn`），据此通过 `defaultChanged` 向用户提示上游默认值已变更或已移除；校验时继承缺失的 `base`、自动丢弃已移除的旧键，使保存工具能安全 round-trip。
- **`Sessions`（`src/app/sessions.ts`）**：管理双角色会话。`AgentDelivery`（`src/app/delivery.ts`）确保每条消息按 `request id` **仅投递一次，跨会话恢复也成立**。每次模型请求都会将当前提示词版本持久化绑定到会话，`mayRead` 限制 worker 只能查阅自身运行过的提示词版本。

### 2.6 依赖规则、现存 Source 耦合债与模块/测试索引

原文定义了 6 条强依赖纪律：
1. **显式窄接口**：核心类与胶水层全部通过 `Pick` 类型（如 `ExecutorHost`、`OutboxHost`、`MainToolsHost`）注入依赖。
2. **目录导入墙**：`src/core` 除 Node 哈希外不导入任何外部模块、不做 I/O；`src/sources` 不导入 `src/app`；面板 `src/client` 仅从服务端导入类型与少量纯常量文件（`admission.ts`、`limits.ts`、`setup.ts`、`navigation.ts`、`host.ts`、`errors.ts`、`reasons.ts` 与 `api.ts` 的筛选列表）。
3. **单写者矩阵**：7 类状态（领域对象、Source 游标与 meta、Settings、Prompts、Effects、Outbox 回执、`HealthBoard` 各条目）各自唯一写者，严格禁止越权写。
4. **动词时态规范**：请求用祈使句、事实用过去式。
5. **类型化字段与数据归属**：Source 不在 Ticket 上存私有字段，只通过 `Ticket.follows` 和 Trigger/Thread 的 `meta` 协作。
6. **固定错误码**：`UserError`（`missing` 映射 404，其余 400）、`SetupError`、`HealthCode` 均用统一错误码跨后端、主会话与双语面板复用。

同时，原文 `### Source-specific dependencies` 坦诚列出了原型中**尚未彻底抽象干净的 8 处硬编码耦合**：
1. `Outbox` 直接应用了飞书聊天字数限制；
2. `src/app/links.ts` 与 `Runtime` 直接用 `feishuSettings` 解析飞书链接与 `repliedTo`；
3. `src/app/resources.ts` 直接读取 `feishu/` 与 `github/` 原始记录，`src/app/cards.ts` 直接调用 `pullOf`；
4. `Runtime` 直接发送 `pullEndNotices`；
5. Executor 工具直接暴露 GitHub 上下文并调用 `readPull` / `claimPull`；
6. `MasterAssessor` 直接调用 `readRepositoryPath`；
7. `Sessions` 与 `Prompts` 仅内置注册 GitHub 与 Feishu 技能，迁移脚本只转换这两类的 schema 10 记录；
8. `Setup` 仅探测 GitHub 与 Feishu 的 `SETUP_FIELDS`，仅这两类 Source 通过 `SourceContext.problem` 接收账号问题。

代码库按 6 个清晰目录组织（详见第 3.2 节表索引）：`src/` 顶层入口与共享契约（8 文件）、`src/core/` 纯领域核心（15 文件）、`src/app/` 应用层与胶水/视图（~39 文件）、`src/executor/` 执行器（2 文件）、`src/infra/` 基础设施（5 文件）、`src/sources/` 来源插件（16 文件，含导出入口 `./github-watch` 与 `./feishu-watch`）、`src/client/` 双语面板 UI（~22 文件），配套约 45+ 个测试文件与 `tests/fixtures/`。其中几项**架构守护测试**尤其值得注意：
- `tests/model-surface.spec.ts`：检查所有模型可见表面（工具、提示词、技能、Inputs）与 schema、执行环境、词汇表的一致性，并**卡死各角色的尺寸预算**；
- `tests/store.spec.ts`：校验所有 `KV` 键名**只允许**拼写在 `src/kv.ts` 与迁移脚本中；
- `tests/class-docs.spec.ts`：要求 `src/` 中每个类前必须有 JSDoc 注释；
- `tests/docs.spec.ts`：要求编号文档**只能单向链接到更早编号的文档**、所有本地链接有效、无合并冲突标记，且本文件（`007-architecture.md`）的模块表与测试表完整列出仓库里的每个模块与测试文件。

### 2.7 面向模型的接口契约与预设护栏

- **主会话工具（14 个应用工具）**：`orchestrator_read`、`orchestrator_route`（单批 1–20 条决策，逐条独立事务，单条非法/被拒返回 `refused` 不中断整批）、`orchestrator_ticket_retry`、`orchestrator_ticket_request_status`、`orchestrator_ticket_note`（仅传事实不授予权限）、`orchestrator_trigger_requeue`、`orchestrator_eval`、`orchestrator_eval_read`、`orchestrator_eval_decide`、`orchestrator_reply`、`orchestrator_thread_unsubscribe`、`orchestrator_settings_save`（支持 `policy`/`eval`/`executor`/`pause`/`source`）、`orchestrator_policy_sync`、`orchestrator_prompts_save`（`preview: true` 仅合成不落库）。此外还挂有 Harness 基础工具（`skill`、`bash`、`read`、`read_image`、`job_output`、`job_list`、`job_kill`）——**「不读代码」在主会话只是提示词纪律，而非工具层硬拦截**。
- **主会话预设与 `noWait` 硬守卫**：新主会话默认 `dsh-superagent-router`（`ROUTER_PRESET`），shell 与 job 等待默认 5 秒返回。`src/app/sessions.ts` 的 `noWait` 守卫在代码层**直接拒绝**：命令位置出现 `sleep`、shell `timeoutMs > 30 s`、`job_output` 等待 `> 5 s`。理由很直接：报告与任务结果会自动推送，主会话原地等待只会拖慢新候选评估。若存量主会话仍停留在 `standard` 预设，则必须显式指定超时，否则默认会阻塞 60 s（命令）或 30 s（job）。
- **Executor 工具（6 个应用工具）**：`orchestrator_read`（限本 Ticket 可见范围）、`orchestrator_ack`（确认限 100 词）、`orchestrator_report`、`orchestrator_thread_unrelated`、`orchestrator_thread_follow`、`orchestrator_trigger_handback`（若另一 Ticket 仍拥有或本 Ticket 从未拥有则返回 `queued: false`）。`WORKER_PRESET` 在 `cordis.patch.yml` 中定义，保留文件/搜索/shell/job/web/skill/todo/subagent 工具，**显式剥夺**向人提问/展示、修改 profile、越过 worker 槽位排程、启停或联系其他会话、编辑外部文档等工具；**Ticket 结束后一律拒绝工具调用**。
- **评估上下文窗口（`orchestrator_eval`）**：只返回数据不夹带指令（指令在 `prompts/admission.md`，规则在 `runtime/policy`）。内容含：Trigger 正文（上限 4,000 字符）、最多 8 张 `related_tickets`（活跃优先）与 `tickets_total`、`policy_version`、Thread 窗口（首 5 条 + Trigger 前后各 5 条；常规单条 400 字符、紧邻前后各 2 条 1,200 字符）、其余已加载消息为 50 字符 `{id, from, preview}` 存根（需用 `orchestrator_eval_read` 按 id 展开）。
- **统一读资源面（`RESOURCES`）**：涵盖 `tickets`/`triggers`/`threads`/`decisions` 分页列表、单对象及 8 个 Ticket 子资源（`/assignments`、`/inputs`、`/assignment`、`/result`、`/report/<assignment id>`、`/transcript`、`/message/<n>`、`/input/<id>`）、`settings`、`prompts`、`models` 与 `feishu/`、`github/` 原始记录。统一归一化形状（`{id, from, at, text, reply_to?, path?, line?, url?}`）；默认分页文本 4,000（最大 8,000）UTF-16 码元、列表 20（最大 50）项；Executor 视图剥离无权访问的 id、Decisions 与其他 Tickets。内部哈希（如 Eval id、Policy version）不暴露给页面漫游。兼容旧路径前缀 `event/`、`task/`、`observation/`。
- **投递给会话的消息形状**：主会话有 4 类 **steer（唤醒介入）** 消息（`Candidate`、`follow_up`、`worker_report` 摘要上限 600 字符、`worker_attention`），其余（`ticket_ended`、`settings_saved`、prompt 保存、重排、取消订阅、上下文跟随）均静默注入且**对主会话自身触发的操作不发冗余通知**。Worker 接收内联 assignment（首条标题 + 最多 1,500 字符 + 源 Trigger 卡片）和 Input（最多 600 字符 Trigger 卡或纯文本），仅在截断时附带读取指针。
- **仅限面板操作（Panel-only）**：以下 4 项刻意**不提供模型工具**——忽略 `unavailable` Decision、重跑 setup、刷新 Source 显示名、以及把 Executor 拥有的人类追问强制送回 Eval（最后一项由 `orchestrator_trigger_requeue` 主动拒绝）。

### 2.8 热重载与真实数据验证法

- **配置热重载**：除 `stateDir` 外的所有插件配置项均为 volatile（易失热生效），经 Harness 配置表单写入 `cordis.patch.yml` 并原地更新，无需重启。唯独修改 setup 读取的 Source 字段（如账号 CLI）或在 setup 等待期间保存，会触发 `dsh-superagent` 自重启，并在重启后通知 Harness 设置服务重新读取条目以恢复表单可编辑状态。
- **用真实数据评审变更的标准步骤**：将 `DSH_HOME` 指向临时目录建新 profile → 从备份拷贝 SQLite → 禁用全部 Source → 暂停处理 → 删除主会话 id → 给 GitHub/Feishu CLI 挂上只读替身。

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

**原文性质说明**：`007-architecture.md` 是一份实现架构规范与代码索引，**不包含任何经验性基准测试、消融实验或吞吐/准确率对比数据**。下表忠实整理原文中明确写死的**系统量化契约、阈值边界与工程验证基线**（不得误读为实验评测结果）：

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
| --- | --- | --- | --- | --- | --- |
| 无经验实验（仅列出硬编码调度与重试契约） | `Passes` 轮询、`Effects` 6 类副作用与 `DshExecutor` 瞬态错误重试参数 | 无对照基线 | 轮询间隔 2 s；`assessment`/`delivery` 并发 4，`relay`/`notice`/`reply` 并发 1；`assessment`/`delivery`/`relay`/`notice` 退避 2 s→60 s；`launch`/`reply` 退避 5 s→300 s；turn 失败续跑 15 s/30 s/60 s；连续失败 3 次触发 health error | `## Core classes` / `### Effects`（L40, L172–L181）；`### DshExecutor`（L205） | 属原型实现常量，非最优性能压测结论；无吞吐量或延迟 p95/p99 实测 |
| `Evals` 超时与重试计数契约 | 单个 `Thread` 上 `Eval` 候选送达主会话后的超时处理 | 无对照基线 | 连续超时前 2 次重新排队，第 3 次记录 `unavailable`；暂停期间不计超时且截止时间按暂停时长顺延 | `### Engine`（L93） | 取决于主会话实际负荷与模型延迟，文中未报告生产环境 `unavailable` 率 |
| `WorkerSlots` 突发插队边界 | 人类消息唤醒空闲 worker 时的槽位上限 | `maxWorkers` 常规上限 | 人类消息可临时突破 `maxWorkers` 多占 1 个槽位；唤醒优先级高于新启动 | `### DshExecutor`（L203） | 单机单进程并发策略，多节点部署不适用 |
| 模型阅读面与输入截断预算 | 单次工具调用、评估上下文、通知消息与确认文案的尺寸上限 | 无对照基线 | `orchestrator_route` 1–20 条/批；`orchestrator_eval` Trigger ≤4,000 字符、关联 Ticket ≤8、首 5 + 前后各 5 消息（常规 400 / 紧邻 1,200 字符、存根 50 字符）；确认 ≤100 词；`worker_report` 摘要 ≤600 字符；`assignment` 内联 ≤1,500 字符；资源分页文本 4,000 默认 / 8,000 最大 UTF-16 码元、列表 20 默认 / 50 最大 | `## Model-facing interfaces`（L503, L542–L548, L577, L589, L594） | 只规定截断阈值，未给出 Token 节省率或命中率对照实验 |
| 主会话等待上限（`noWait`） | `dsh-superagent-router` 预设 vs `standard` 预设的默认阻塞时长 | `standard` 预设（命令 60 s / job 30 s） | 新预设默认 5 s 返回；`noWait` 拒绝 `sleep`、shell `timeoutMs > 30 s`、`job_output > 5 s` | `### Presets and wait limits`（L511–L515） | 属防阻塞护栏设计参数，未测对端到端响应延迟的量化改善 |
| 持久化与缓存工程约束 | SQLite schema 与内存读缓存 | schema 10（预发布旧版） | 当前 `SCHEMA_VERSION = 11`，单步迁移 schema 10 并拒绝更旧/更新版本；`TextCache` 进程内有界 LRU，重启即丢 | `### Store`（L162）；`## Persistence`（L482, L486） | 文档明确指出历史表与 KV 目前「只增不删」，未报告磁盘膨胀速率 |

### 3.2 原文图表与本地资产索引

原文**无任何本地图片附件**（`assets_count: 0`）。下表索引原文内置的 Mermaid 图与核心结构化表格：

| 图/表位置 | 类型与原文定位 | 回答什么问题 |
| --- | --- | --- |
| 内嵌架构图（未编号） | Mermaid `flowchart TB`（L9–L25） | 核心类（`Runtime`、`Engine`、`Store`、`Policy`、`SourceRegistry`、`MasterAssessor`、`DshExecutor`、`Outbox`、`Sessions`、`Effects`）与入口层的调用方向及依赖拓扑 |
| Runtime 内部部件表 | 表格（L37–L42） | `Setup`、`Passes`、`Outbox`、`Notices` 四部件的模块路径与分工 |
| Engine 五子部件表 | 表格（L54–L60） | `Intake`、`Evals`、`Tickets`、`Assignments`、`Replies` 的单向依赖链 |
| Engine 角色方法契约表 | 表格（L66–L94） | 6 个调用角色共 26 个核心方法的语义与副作用边界 |
| `MandateBasis.via` 表 | 表格（L127–L132） | 四种准入依据（`addressed`/`followup`/`admission`/`bot`）如何支持复核 |
| `Effects` 队列契约表 | 表格（L172–L181） | 6 类副作用的并发、暂停、退避、保序与健康告警策略 |
| `Glue` 层职责表 | 表格（L245–L253） | 运行时、通知、工具、HTTP/视图、资源/卡片、Source 与基础设施胶水层的翻译边界 |
| 单写者状态矩阵 | 表格（L261–L269） | 7 类持久化/运行态各自唯一的写者是谁 |
| 模块代码索引表 | 表格（L291–L398） | 全仓库 `src/` 模块的逐文件职责索引（受 `tests/docs.spec.ts` 强制校验完整性） |
| 测试覆盖索引表 | 表格（L404–L446） | 全仓库 `tests/` 单测、集成测、面板测与架构守护测试索引 |
| SQLite 9 表结构与 KV 表 | 表格（L454–L478） | `orchestrator.sqlite` 的每张表、生成列、索引用途、写者与 KV 命名空间 |
| 模型接口与消息形状多表 | 表格（L494–L590） | 主会话 14 工具、Executor 6 工具、`RESOURCES` 分页资源与 4 类 steer 消息结构 |

### 3.3 重要外部链接与延伸资源

经核查，**原文正文包含 0 个 `http://` 或 `https://` 外部 URL**，仅存在 5 处仓库内相对文档链接（指向编号更早的 4 份同系列规格文档，受 `tests/docs.spec.ts` 的「编号文档只能链接更早编号」规则约束）：

| 引用文档 | 本地相对路径 | 在 `007-architecture.md` 中的作用 |
| --- | --- | --- |
| `001 Domain model` | [001-domain.md](../../../raw/deepseek/prototype/docs/001-domain.md) | 领域概念起点，并定义 `src/client/locales.ts` 同步的词汇表（L3, L397） |
| `003 Execution` | [003-execution.md](../../../raw/deepseek/prototype/docs/003-execution.md) | `src/core/stage.ts`（`ticketStage` / `canRetry`）所实现的 Ticket 阶段表规范（L101, L310） |
| `004 Prompts` | [004-prompts.md](../../../raw/deepseek/prototype/docs/004-prompts.md) | 团队可编辑的内置提示词片段（`builtInParts`）覆盖规则说明（L602） |
| `006 Deployment` | [006-deployment.md](../../../raw/deepseek/prototype/docs/006-deployment.md) | 概念映射范围终点，覆盖部署环境与隔离假设（L3） |

## 4. 产品与 UX 视角提炼

虽然 `007-architecture.md` 面向开发者，但它的大量设计决定直接塑造了最终用户（监督人、请求者）与操作面板的可信体验：

1. **把「机器自动做」与「必须人拍板」在工具面硬切开**：仅限面板（Panel-only）保留的 4 项动作——忽略 `unavailable` Decision、重跑 setup、刷新 Source 显示名、把 Executor 拥有的人类追问强行退回 Eval——明确保障了模型不能绕过人去消除故障告警、改动环境探针或抢夺正在处理中的人类追问。
2. **「谁说了算」与「提示词变更透明」**：`Settings` 强制记录保存来源（`panel`/`tool`/`sync`），且禁止主会话工具修改部署与账号字段（`SETUP_FIELDS`），避免聊天指令误伤生产凭据。`Prompts` 保存原始默认键 `base`，在系统升级改变内置提示词时主动告知团队「默认值已变，请决定保留覆盖还是切回新版」，把升级摩擦转化为可控的对比决策。
3. **消息静默与主动打扰分层**：`Notices` 和 `Effects` 把向人提问、工人关键报告、人类追问、新候选设计为可唤醒主会话的 `steer`，而普通进度留在 Ticket 页面上、`ticket_ended`/配置保存/重排队等则静默注入且对自我触发操作去重，从机制上避免主会话和用户被冗余通知淹没。
4. **人类追问享有轻微抢占特权与不丢单保证**：`WorkerSlots` 允许人类消息临时多占 1 个槽位，并让唤醒优先于新任务启动；当消息受限于前序消息未送达或 Source 暂关时，`Outbox` 会保留回执并延后重试，同时在 `failingReplies` / `droppedReplies` 查询中把失败与丢弃（`channelGone` / `channelIgnored`）明确呈现给面板，避免「静默吞消息」。
5. **用真实备份安全排练变更**：文档提供的「真实数据评审清单」（临时 `DSH_HOME` + 关 Source + 暂停 + 删主会话 id + 只读 CLI 替身）本质上是面向运维/产品评审者的零副作用沙盘模式。

## 5. 工程与生产落地提炼

1. **同步纯核心 + 事务内 Outbox/Effects 是单机可靠性样板**：`src/core` 无 I/O、所有命令同步单事务、`afterCommit` 隔离外部取消、`Outbox` 同事务写入 `outbox` 回执与 `reply` 副作用行，彻底消除了「状态改了没入队」和「事务回滚却已外发」两类经典竞态。配合 `MemoryRepositories`（甚至模拟嵌套回滚），绝大多数复杂领域规则都能在毫秒级纯内存单测里跑通。
2. **SQLite 生成列 + 索引替代独立调度表**：用 JSON 列上的生成列（`active`、`subscribed`、`open`、`dropped`）建局部索引，既保持聚合根文档模型简单、免去多表同步维护，又让每 2 秒一次的 `Passes` 只扫描活跃工作集。
3. **精确区分 `delivered` 与 `read`，防止恢复期静默丢输入**：把「消息投进会话队列」和「模型在未被取消的 step 里真正读进历史并产出报告/turnEnd」拆成两个事实（`inputsDelivered` vs `inputsRead`），是实现重启无漏消息与追问准确回收的关键细节。
4. **双层防阻塞：架构级推送 + 运行时 `noWait` 守卫**：只靠提示词提醒主会话「别 `sleep`」往往无效；原文把 `noWait` 写进 `src/app/sessions.ts`，直接拦截 `sleep` 与长 `timeoutMs`，同时在 `ROUTER_PRESET` 下把默认等待压到 5 秒。
5. **有序副作用队列的「队头阻塞」取舍**：`relay` 和 `notice` 采用并发 1 且严格保序，代价是一条反复失败的消息会卡住同队列后续通知；而 `delivery` 把失败挂回所属 Ticket 而不是全局 health，实现了局部故障隔离。`reply` 则按「同 Ticket 同会话且前序未达 3 次失败」做细粒度排队，兼顾了消息顺序与避免单条死信永久阻塞。
6. **把架构规范写成 CI 可执行的守护测试**：`tests/docs.spec.ts`（防模块/测试表漂移、防逆向文档依赖）、`tests/model-surface.spec.ts`（防提示词/工具/词汇表漂移与膨胀）、`tests/store.spec.ts`（防 `KV` 键名散落）比口头 Code Review 规则可靠得多。

## 6. 原文局限、隐含前提与未决问题

1. **Outbox 的能力边界——不提供外部端到端 Exactly-Once**：原文明确 `Outbox` 保存 `outbox` 回执以防**本地同一 id 二次入队**，并在 `reply` 处理器中按 `SourceRegistry.send` 返回的 `sent` / `gone` / `waiting` 结算。但文档**没有**描述当外部渠道 CLI（GitHub/Feishu）已实际收到消息、返回前进程崩溃或网络超时时的远端幂等键、对端反查或「结果未知（unknown outcome）」冻结状态；按现有 `reply` 重试逻辑（5 s 倍增至 300 s），若发生「发出成功但抛异常」而外部接口无幂等保护，仍存在重复发送风险。
2. **存储与 KV 只增不删（无保留/归档策略）**：`## Persistence`（L484）明确承认目前没有任何机制清理旧数据——`trigger`、`disposition`、`decision`、已结束 `ticket`/`thread`、`outbox` 回执，以及 `kv` 中的历史设置/提示词版本、会话提示词记录和 Source 游标/已见消息集合都会**无限增长**。
3. **进程内易失读缓存**：`TextCache` 丢失于重启；会话若正在翻页读原始 Source 记录或提示词预览，重启后必须从 offset 0 重读；后解析的飞书链接在重启后也会在链接搜索中暂时「消失」，直到当前进程生命周期内再次读过该链接。
4. **单进程单文件 SQLite 假设**：整个架构建立在目录锁 + 本地单机 SQLite + 内存 `Passes` 循环之上，未设计多实例水平扩容、分布式锁或跨主机故障转移。
5. **通用层仍有 8 处 Source 硬编码耦合**：虽然 `SourceKind` 协议已抽象成型，但飞书字数限制、链接解析、技能/提示词注册、setup 探测和 PR 绑定等 8 处仍直接依赖 GitHub/Feishu，接入第三类来源时（见 `008-cookbook.md`）仍需触动通用模块。
6. **主会话的工具权限与提示词约束不对称**：文档坦承主会话「避免读代码」**只是提示词规则，不是工具限制**，因为主会话仍挂载着 `bash`、`read` 等 Harness 通用工具。
7. **2 个显式开放问题（Open questions）**：
   - **信任边界（Trust）**：尚未完全厘清哪些 Trigger 字段可信（如 Source 提供的发送者与 Thread 归属），哪些不可信（如消息正文与引用内容）。
   - **部署隔离（Deployment isolation）**：尚需把 agent 的 profile 运行在独立锁定版本的 DeepSeek Harness 安装上，避免外部升级 DeepSeek Harness 导致本插件损坏。
8. **若干领域事件无消费者 & 缺少定量压测**：12 个 `DomainEvents` 中有大半目前没有消费者；全篇无任何端到端压测、故障注入恢复率、延迟分位或真实重复发送率数据。

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **`01-全景全书`**：在 [5.3 元框架解耦](../../../docs/01-全景全书.md#sec-5-3)（L570）对比表里用一句话准确概括了 DS-12 的核心边界——「DS-12 的 Outbox 保障本地待发记录，无法独自确认外部效果」；并在附录 E（L1142）将 DS-12 归位为「待发动作与回执（第 5 章）」。
- **`02-产品精要`**：在 [8.3 留意「结果已经存在，记录却没跟上」](../../../docs/02-产品精要.md#sec-8-3)（L412–L418）未显式点名 DS-12，但提炼了对应的产品心智——区分草稿/确认/提交/接收/已读五个事实，回执丢失时先查对端再决定是否重试，查不清则保留「待核对」。
- **`03-工程精要`**：在 [1.3 在四个位置切断电源](../../../docs/03-工程精要.md#sec-1-1)（L65–L69）详细阐述了 Outbox 模式只能解决「本地提交但队列漏投」、不能独自保障外部恰好一次的工程原则（但未显式引用 `DS-12` 编号）；在 [1.5 哪一层恢复了，为什么客户还会收到两条消息](../../../docs/03-工程精要.md#sec-1-5)（L80–L93）将 `DS-08、12、19` 合并列入对比表，概括为「在原 Ticket 下另开执行尝试，保留待发动作和可回放的会话事实」，并提醒需进一步查证接收端回执、业务键与后台作业结算。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

| 目标书 | 建议章节 | 具体遗漏、写浅或口径待补强点 |
| --- | --- | --- |
| `01-全景全书` | `5.3`（或新增原型架构小节） | 现行全书仅在表格一句话提到 DS-12 的 `Outbox` 边界，**完全漏掉了**支撑该原型可靠运行的另外三根核心支柱：① `Engine` 纯同步核心 + 单写者矩阵 + 5 个角色 `Pick` 接口切片 + `afterCommit`；② SQLite 9 表 + JSON 生成列索引（及只增不删的存储局限）；③ `Effects` 6 类副作用的并发/退避/队头阻塞契约与 `inputsDelivered` vs `inputsRead` 区分。 |
| `01-全景全书` | `5.4` Harness Engineering（L576–L585） | 现行 `5.4` 主要援引 OpenAI 与 Google，漏掉了 DS-12 非常具象的 **4 个「机械化护栏」守护测试实例**：`tests/model-surface.spec.ts`（模型阅读面与尺寸预算校验）、`tests/docs.spec.ts`（文档单向链接与模块/测试表完整性）、`tests/store.spec.ts`（`KV` 键名集中管理）、以及 `noWait` 守卫拦截主会话 `sleep` 与长等待。 |
| `02-产品精要` | `8.3`（L412–L420）及 `9.1` | 现行 `8.3` 未显式关联 DS-12，也未提炼 `007-architecture.md` 中对产品经理极有价值的机制：**4 类 Panel-only 动作**（严禁模型替人消错、重跑 setup 或抢夺追问）、`Settings` 的 `origin` 与 `SETUP_FIELDS` 保护、`Prompts` 的 `base` 默认变更对比提示、以及人类追问突破 `maxWorkers` 多占 1 槽位的体验设计。 |
| `03-工程精要` | `1.3`（L65–L69）与 `1.5`（L80–L93） | 现行 `1.3` 论述 Outbox 极为到位，但**未显式引注 DS-12 原文佐证**，且遗漏了原文 `Outbox` 的具体阻断机制细节（`receipts.behind` 检查「同 Ticket 同会话前序失败 `< 3` 次」、`channelGone`/`channelIgnored` 撤回语义、以及 `reply` 在未区分超时/已发出时仍按 5 s→300 s 重试的真实风险）。此外，`1.5` 的表格把 `DS-08、12、19` 笼统合并，容易让读者误以为 DS-12 本身已经实现了「可回放的会话事实」或远端幂等对账——事实上 DS-12 只负责本地 `outbox` 回执与 `effect` 队列，且 `TextCache` 重启即丢，**连原记录分页进度都不会跨重启保留**。 |
| `03-工程精要` | 第 2 章 / 第 4 章（上下文预算与接口契约） | 完全未收录 DS-12 中可直接复用的工程预算模板：主会话/Executor 双层工具切分、`noWait`（5 s 默认 / 30 s 上限）、评估窗口双档截断（400/1,200 字符 + 50 字符存根）、`RESOURCES` 统一形状与分页上限（4,000/8,000 UTF-16 码元）。 |

## 8. 互动学习素材雏形

### 反例场景：事务回滚后的幽灵取消与「队头阻塞」连环雪崩

某团队仿照 `dsh-superagent` 搭建客服编排系统，但犯了两个看似微小的实现错误：
1. 在 `Engine.stopTicket` 内部直接调用了 `dshExecutor.cancelTurn(ticketId)`（而不是包在 `Store.afterCommit` 里）。某天数据库因锁超时在提交阶段回滚，Ticket 状态依然是 `open`，但执行器的 turn 已经被不可逆地取消，前端显示「运行中」而后台早已停摆。
2. 同时，他们把所有渠道通知、工人报告和状态变更通知全部塞进同一个并发度为 1 的队列且不设 `Later` / 失败阈值放行。结果某一个客户群被解散，导致一条消息持续报错 5 s→300 s 重试，不仅拖垮了该群，还连带阻塞了全公司其他 50 个活跃工单的进度中继与回复。

对照 DS-12 的解法：外部副作用一律延后至 `afterCommit` / `Effects` 执行；`Outbox` 通过 `receipts.behind` 仅让**同一 Ticket 同一会话且前序失败 `< 3` 次**的消息排队，并对群解散返回 `gone` 直接 `withdraw(channelGone)` 结案，避免单点死信拖垮全局。

### 证据判断题

**题干**：根据 `DS-12`（`007-architecture.md`）的实现描述，以下哪一项陈述**严格符合原文证据**？

- A. 只要消息写入了 `outbox` 表并成功出队执行了 `reply` 副作用，就可以 100% 保证外部渠道（飞书/GitHub）不会收到重复消息。
- B. 当主会话收到一条 `worker_report` 时，如果同一时刻主会话正在执行工具，系统会先丢弃该报告并在 2 秒后通过 `Passes` 重新生成。
- C. Executor 收到一条人工追问并触发 `inputsDelivered` 后，如果在模型真正读取该消息前 step 被取消了，Engine 仍不会把它计入 `inputsRead`，因此 Ticket 结束或重启恢复时该追问不会被静默吞掉。
- D. 主会话和 Executor 会话都无法调用 `read` 或 `bash` 查看原型自身源代码，因为工具层已经硬性移除了这些能力。

**答案与解析**：**C**。
- A 错：`outbox` 表确保的是**本地同一个 id 不会被二次入队**；若远端已收件但返回时网络超时或进程崩溃，原文并未提供远端幂等键或对端反查机制。
- B 错：`relay` 副作用在 `Effects` 中持久化且并发为 1、按队列保序重试，到达 turn 期间的 relays 会通过 DeepSeek Harness inbox 在下一步合并投递，不会被丢弃。
- C 正确：原文 L85 明确规定 `inputsRead` 要求消息进入会话历史（`user/message` 事件），**被取消或失败的 step 声明拾取不算已读**，且必须后续跟上 `Report` 或 `turnEnded` 才确认已读。
- D 错：原文 L507 明确指出主会话仍挂有 `bash`/`read` 等工具，「避免读代码」只是提示词规则，而非工具层限制。

### 可动手小练习：设计一个「丢回执」测试夹具

参考 DS-12 的 `Store` + `Outbox` + `Effects` 架构与 `Reviewing a change against real data` 的替身思路，用你熟悉的语言（TS/Python）写一个不超过 80 行的最小单元测试夹具：
1. 建一个带事务回滚能力的内存或 SQLite `Store`，包含 `ticket`、`outbox(id PK, status, reason)`、`effect(kind, key, payload, attempts, due_at)` 三张表；
2. 模拟外部渠道替身 `FakeChannel`，记录每次调用的 `calls[]`，并允许注入 `failBeforeSend`、`succeedThenThrow`（模拟收件成功但回执丢失）和 `returnGone` 三种故障；
3. 断言三件事：① 事务回滚时，`FakeChannel.calls` 长度为 0；② 连续入队相同 `id` 时 `outbox` 与 `effect` 不产生第二条记录；③ 注入 `succeedThenThrow` 后，观察当前原型级 `Outbox`（无远端幂等键）在第二次重试时 `FakeChannel.calls` 变成 2——然后亲手为 `FakeChannel` 加上 `idempotencyKey` 反查或 `unknown` 状态冻结分支，对比两次结果。

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

对照 2026-12 跨厂商五大收敛不变量，`DS-12`（`007-architecture.md`）在 **E4 原型实现层**依然站得住脚的核心贡献有三项：

1. **控制流与副作用分层（纯核心 + `afterCommit` + 角色 `Pick` 切片）**：`Engine` 零 I/O 同步单写者、外部调用一律延后至事务提交后执行，并按调用者身份裁剪命令视图（区分祈使请求与过去式事实），与四家厂商收束出的「确定性骨架管不可逆状态转换」完全同向。
2. **区分 `delivered` 与 `read` 的恢复事实边界**：将「投进队列」与「未被取消地进入会话历史并产出报告/回合结束」拆开记录，呼应了全行业「崩溃恢复不能靠对话摘要猜状态」的共识。
3. **机械化护栏优于文字叮嘱**：`noWait`（硬拦 `sleep` 与长 `timeoutMs`）、`tests/docs.spec.ts`、`tests/model-surface.spec.ts`、`tests/store.spec.ts` 把易腐烂的架构规范变成 CI 与运行时硬门禁，印证了 2026 年底「用确定性检查替代巨型提示词」的共识。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

`DS-12` 属 **`prototype-spec`（单仓库研究原型，commit `8c32a9dc`）**，其工程取舍在 2026-12 视角下必须收窄适用边界，不能直接外推为生产级分布式 SLA：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
| --- | --- | --- | --- |
| `Outbox` 同事务落回执 + 5s→300s 重试 | 外部渠道接口支持幂等键，且关注防本地重复入队 | **需收窄**：只保本地不二次入队；遇「远端已收件但回执超时」无独立 `unknown` 冻结态，存在重发风险 | [DS-13](../deepseek/DS-13-proto-008-cookbook.md)、[OAI-06](../openai/OAI-06-codex-orchestration-symphony.md) |
| 单进程内存 `Passes` + 本地 SQLite 9 表 | 单机部署、低至中等并发、目录锁保护 | **场景限定**：不适于多实例水平扩容与跨节点故障转移；且表与 `KV` 只增不删，`TextCache` 重启即失 | [Anth-11](../anthropic/Anth-11-managed-agents.md)、[OAI-12](../openai/OAI-12-introducing-agents-api.md) |
| 主会话「避免读代码」靠提示词约束 | 可信内网协作与单一运维主体 | **已被修正趋势收窄**：提示词软规则无法充当安全边界，2026-12 共识要求移至工具层裁剪与宿主硬隔离 | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[DS-11](../deepseek/DS-11-proto-006-deployment.md) |
| 通用层保留 8 处 GitHub/Feishu 硬编码 | 原型阶段先跑通首批双渠道 | **演进债已证实**：接第三类来源时仍无法自动获得技能、记录资源、PR 绑定与 Setup 校验 | [DS-13](../deepseek/DS-13-proto-008-cookbook.md) |
| 默认 `noWait` 强压 5s/30s 等待预算 | 路由会话绝不能同步阻塞于长任务 | **仍成立但需随模型重测**：随着异步推送与并行工具调用成熟，需重测强拦截是否误伤合理短轮询 | [DS-04](../deepseek/DS-04-deepseek-v4.1-flash-1214.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目 | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
| --- | --- | --- | --- |
| [Anth-11 · 托管 Agent 如何扩展与恢复](../anthropic/Anth-11-managed-agents.md) | Anthropic · 2026-04-08 | **分歧（运行时形态）**：三元解耦（会话日志/控制循环/沙箱）vs `DS-12` 单机进程内同步 `Engine` + SQLite | 多租户高可用选三元解耦；团队自托管中小并发优先 `DS-12` 简洁事务模型 |
| [OAI-06 · Symphony 如何按工单调度 Codex](../openai/OAI-06-codex-orchestration-symphony.md) | OpenAI · 2026-04-06 | **分歧（状态事实源）**：无数据库守护进程、以外部看板为事实源 vs `DS-12` 本地 9 表 + `Outbox` | 已有强看板系统且接受最终一致时选 Symphony；需精细本地投递与退避控制选 `DS-12` |
| [Anth-21 · 何时该给 Agent 的 Harness 做减法](../anthropic/Anth-21-unhobbling-agent-harnesses.md) | Anthropic · 2026-12-08 | **对照/校准**：强模型时代削减冗余提示词规则，保留环境硬门禁；映衬 `DS-12` 用 `noWait` 与守护测试取代提醒 | 提示词做减法，但事务提交、角色视图与 `Panel-only` 硬切边界绝不能减 |
| [Goog-07 · Agent Factory 如何把代码检查提前](../google-cloud/Goog-07-agent-factory-harnesses.md) | Google Cloud · 2026-09-25 | **共识（机械化左移）**：CI 自动检查左移 vs `DS-12` 用 `docs`/`model-surface`/`store` 守护测试防漂移 | 把工具面膨胀、文档断链与 KV 键散落直接写成可阻断 PR 的单测 |

同厂全局脉络与三层垂直栈定位见 [DeepSeek 体系纵深报告](../../vendors/04-DeepSeek-体系纵深与全栈演进.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

#### Pass-1 待跨篇复核问题逐条解答
1. **与 `DS-08`、`DS-16`、`DS-19` 的精确分工**：四者各管一层，不可混谈。[DS-16](../deepseek/DS-16-paper-cordis.md)（Cordis）提供微内核 `ctx.effect` 与一次性 `dispose`（不校验逆函数见证、不管越界外发）；[DS-19](../deepseek/DS-19-dsh-architecture-handbook.md)（DSH 宿主）提供不可变 JSONL generation、`shadowedSeqs`、未知事件拒绝重建、`job/settled` 后台结算及 `RunnerFailureRule`；[DS-08](../deepseek/DS-08-proto-003-execution.md) 定义原型业务层 7 态阶段表、手动 Retry 与重启新建 Assignment 提示；`DS-12` 则实现原型自己的纯内存 `Engine`、SQLite 9 表（含 `outbox`/`effect`）、`afterCommit` 与 `inputsDelivered`/`inputsRead` 分离——且 `TextCache` 易失、不具备跨重启分页回放。
2. **与 `DS-13` 的耦合债对照**：[DS-13](../deepseek/DS-13-proto-008-cookbook.md) 实证了 `DS-12` 所列硬编码债——新来源 `hookq` 无法自动获得内置技能、原始记录资源与 PR 绑定，Setup 校验也仍锁死在 `SETUP_FIELDS` 的 GitHub/Feishu 字段；同时补暴露 `sendWebhook` 缺 `unknown` 态、单批不分页排空与 `receive`/`describe`/`cursor` 非原子三处风险。
3. **跨厂商横向对比（故障域 / 扩展 / 幂等）**：`DS-12` 故障域为单机单进程（单条死信靠 `receipts.behind < 3` 局部隔离），水平扩展受单文件 SQLite 与目录锁约束，外部幂等仅限本地不重入队；`Anth-11` 与 `OAI-12`（[Agents API](../openai/OAI-12-introducing-agents-api.md)）把运行面云端化与弹性隔离，但均仍为 `Beta`；`OAI-06` 去本地库以看板对账恢复。**四家均未替业务层兜底跨系统外部 Exactly-Once。**
4. **2 个开放问题是否已解决**：经核查 [DS-04](../deepseek/DS-04-deepseek-v4.1-flash-1214.md)（聚焦异构训练、并行工具调用与 CUA 演示）与 [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md)（聚焦宿主运行时与 `postmortem/0004`），两者均**未针对原型收口** `Trust`（Trigger 可信元数据与不可信正文边界）与 `Deployment isolation`（将 superagent profile 锁定在独立 DSH 安装版本）；结合 [DS-11](../deepseek/DS-11-proto-006-deployment.md) 默认 `danger-full-access` 风险，截至 2026-12 仍属未结项，生产引入须自建硬隔离与字段级信任分层。

#### 升级后三书锚点与跨厂综合入口
- **01-全景全书**：[5.3](../../../docs/01-全景全书.md#sec-5-3)（单写者 `Engine`、SQLite 9 表与 `Outbox` 边界速览）
- **02-产品精要**：[≈8.3 投递与回执](../../../docs/02-产品精要.md#sec-8-3)（`maybe posted` 三态与回执丢失处理心智；注：三书现行局部编号对 `DS-09/10/12/13` 偶有错位，引用以本文 `007` 编号为准）
- **03-工程精要**：[1.5](../../../docs/03-工程精要.md#sec-1-5)（故障恢复分层、`job/settled` 晚到演练与远端幂等核对）
- **跨厂综合母稿**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

#### 互动学习模块提案：**「Outbox 断电与回执迷雾实验室」**
- **用户操作**：用户面对一个可视化状态机（`Engine` 内存事务 → SQLite `outbox`/`effect` → `FakeChannel` 外部群），在 4 个断点拨动故障开关：① 事务提交前 DB 锁超时回滚；② 队列出队前杀进程；③ `FakeChannel` 收件成功但掐断回执；④ 某个群解散触发连续 410/报错。切换「直接调 API」vs「`afterCommit` + `receipts.behind < 3`」vs「增加远端幂等键 / `unknown` 冻结态」三档模式重放。
- **观察到的认知反转**：绝大多数学习者原以为「上了事务 Outbox 就再也不会发重消息」。点击断点 ③ 后，亲眼看到本地回执表干净无误、外部群却在重试后收到 **2 条**消息，立刻建立「本地事务可靠性 ≠ 外部端到端 Exactly-Once」的工程直觉。
