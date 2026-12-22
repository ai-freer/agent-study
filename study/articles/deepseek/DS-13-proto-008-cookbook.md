---
id: "DS-13"
vendor: "DeepSeek"
title_zh: "原型 008 · 如何接入新消息源"
title_en: "008 Source integration cookbook"
published_at: "2026-10-31"
era: "E4 (2026.08–2026.12)"
kind: "prototype-spec"
domains:
  - "D4-工具与技能接口"
  - "D5-长程框架与运行时"
  - "D7-安全沙盒与授权遏制"
  - "D8-规模并发与无人值守"
official_url: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/008-cookbook.md"
raw_path: "raw/deepseek/prototype/docs/008-cookbook.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# DS-13 · 原型 008 · 如何接入新消息源

## 来源与元信息卡

| 字段 | 内容 |
| --- | --- |
| 中文标题 | 原型 008 · 如何接入新消息源 |
| 英文原题 | `008 Source integration cookbook` |
| 厂商 | DeepSeek |
| 发布日期与代际 | 2026-10-31（原型仓库快照 commit `8c32a9dc`，对应 DS-02 发布期） · `E4 (2026.08–2026.12)` |
| 资料类型 | `prototype-spec`（面向开发者的扩展接入指南 / Cookbook） |
| 架构域 | `D4-工具与技能接口`、`D5-长程框架与运行时`、`D7-安全沙盒与授权遏制`、`D8-规模并发与无人值守` |
| 官方原文外链 | https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/008-cookbook.md |
| 本地原文链接 | [原文](../../../raw/deepseek/prototype/docs/008-cookbook.md)（425 行 / 29,826 B） |
| 本地附件/图表 | 无本地图片附件（`assets_count: 0`；含 12 段 TypeScript/YAML 代码块、1 张领域映射表与 11 项检查清单） |
| 现行三书映射 | [01-全景全书 §8.4](../../../docs/01-全景全书.md#sec-8-4)（正文第 958、1143 行）；[02-产品精要 ≈§8.2](../../../docs/02-产品精要.md#sec-8-2)（无直接引用）；[03-工程精要 ≈§6.3](../../../docs/03-工程精要.md#sec-6-3)（无直接引用） |

## 1. 30 秒导读与问题语境

这份文档是 `dsh-superagent` 原型仓库中的第 008 号扩展手册，回答一个非常具体的工程问题：**要把一个全新的外部消息源（群聊、队列、工单流等）接入主动式 Super-agent，必须实现哪些契约，才能既不丢消息、不重复触发、不越权，又让配置面板、健康巡检与自动化测试开箱工作？**

作者没有抽象空谈接口，而是虚构了一个名为 `webhook` 的消息源类型和对应的命令行工具 `hookq`（包含 `pull`、`reply`、`thread` 三个子命令），同时**保持其余所有框架接口均为 `dsh-superagent` 真实代码契约**。整篇文档按 11 个编号步骤与一份收尾检查清单，把一次完整的来源接入拆成四大职责：

1. **事件翻译**：把外部消息确定性地映射为稳定的 `Trigger`、`Thread`、`Actor` 和 `Channel` 地址，并丢弃智能体自己发出的消息。
2. **接收与授权规则**：通过声明式 `scope` 和来源级 `policy`（白名单、准入表行、机器人资格、成员同步），划清「收不收」「观不观察未 @ 消息」「谁能发起工作」。
3. **回执与上下文供给**：通过 `channel` 实现幂等回复与永久失效识别（`sent` / `gone` / 重试），通过 `threadContext` 和 `repliesTo` 给主动评估（Eval）提供讨论串分页上下文。
4. **可停机、可重放的轮询循环**：在 Cordis 插件生命周期内先等初始化与开关，按「逐条 `receive` 入库 → 全部完成后再推进 `KV` 游标」推进状态，单条坏消息不拖垮整批，连续失败才报警，并通过 `AbortSignal` 立即退出。

本文沿用 [001 Domain model](../../../raw/deepseek/prototype/docs/001-domain.md)、[002 Authorization](../../../raw/deepseek/prototype/docs/002-authorization.md) 与 [007 Architecture](../../../raw/deepseek/prototype/docs/007-architecture.md) 的术语与组件，可看作把这三份设计稿落到单一插件文件（`src/sources/webhook.ts`）时的可执行样板。

## 2. 原文核心架构与机制拆解

### 2.1 四大职责与端到端数据流

```mermaid
flowchart TD
    Q["外部队列 / hookq CLI"] -->|"pull --after cursor"| P["轮询循环 watch / pollQueue"]
    P -->|"MessageSchema.safeParse"| V{"单条校验"}
    V -->|"失败"| U["unreadable += 1 (跳过不阻断整批)"]
    V -->|"成功"| T["webhookTrigger (稳定 ID / 过滤自身消息)"]
    T -->|"Engine.receive"| S{"scope(meta, config)"}
    S -->|"listened: false"| F["存储为 filtered + reason (不建 Thread)"]
    S -->|"listened: true"| D["入库 stored / duplicate (可选 observed)"]
    D --> TH["threads.describe (补充展示事实)"]
    D --> CUR["整批完成后推进 KV.webhook.cursor"]
    D --> EV["Eval 评估 (orchestrator_eval / eval_read)"]
    EV -.->|"threadContext.read"| Q
    EV --> POL["Policy 与准入表 (allowed / bots / rows)"]
    POL --> EXEC["Executor (注入 DSH_SUPERAGENT_WEBHOOK_* 变量)"]
    EXEC --> OB["Outbox 待发队列"]
    OB -->|"channel.allowed & channel.send (--key message.id)"| CH{"发送结果"}
    CH -->|"sent"| OK["已送达"]
    CH -->|"gone (CLI code 410)"| DROP["永久丢弃并记录到 GET sources"]
    CH -->|"throw 异常"| RETRY["指数退避重试 (5s -> 300s)"]
```

### 2.2 虚构 CLI 契约与目录约定（引言）

示例假定 `hookq` 提供三个契约清晰的 JSON/CLI 接口（其余所有类型与服务均属 `dsh-superagent` 原生）：

- `hookq pull --after <n> --json`：按从旧到新顺序返回位置 `n` 之后的消息，结构为 `{"me": "<agent id>", "items": [...], "next": <position>}`。单条消息含 `id`、`conversation`、`thread`（根消息 ID，根消息自身缺省）、`sender: { id, bot }`、`mentions_me`、`text`、`at`、`url`。
- `hookq reply --conversation <id> --to <message id> --key <key> --text <text>`：在指定消息下回复，**同一 `--key` 最多投递一次**。若对话已被删除，在 stderr 返回 `{"error": {"code": 410, "message": "..."}}`。
- `hookq thread --conversation <id> --root <message id> --json`（后续页带 `--after <cursor>`）：按从旧到新返回讨论串分页 `{"items": [...], "next": "<cursor>"}`，末页省略 `next`。

目录结构上，简单来源将类型定义与插件入口合并放在 `src/sources/webhook.ts`（效仿 `src/sources/github.ts`）；规模变大后再参照 Feishu Source 将事件翻译、Channel 和轮询拆成独立模块。

### 2.3 步骤 1：领域映射——先锁死持久化标识

原文强调：**Trigger ID、Thread ID 和 Channel 地址都会被持久化，写完代码再改会导致已有记录失联**，因此编码前必须先确定 5 项映射：

| 领域概念 | `webhook` 来源映射 | 稳定性与约束 |
| --- | --- | --- |
| `Trigger` | 单条消息 | 由 `key('webhook', message.id)` 派生；重复读取幂等 |
| `Thread` | 同一对话内的一条根消息及其回复：`<conversation>:<root id>` | 完整键为 `webhook:<id>`；首条 `Thread` 为主线程并归属 Eval |
| `Actor` | 消息发送者在队列上的原生 ID | 与白名单 `allowed` 匹配（大小写不敏感） |
| `Channel` 地址 | `conversation` + 被回复的 `message` ID（可选 `url`） | 必须包含 `allowed()` 复核所需的全部事实 |
| 接收作用域（Receiving scope） | 单个 `conversation` | 在准入表（admission table）中对应独立一行 |

### 2.4 步骤 2：声明式配置、表单字段、Setup 事实与健康条目

`webhookKind: SourceKind<WebhookConfig>` 通过 Zod `ConfigSchema` 和元数据结构同时驱动校验、默认实例、设置表单和健康看板：

- **默认安全策略（默认零接收）**：在运维保存配置前，注册表会用 `schema` 的默认值创建一个**已启用**的实例。因此默认值必须「什么也不收」——示例中 `conversations` 默认为 `[]`，`pollSeconds` 为整数 `10..3600` 默认 `30`。
- **无定制前端的设置表单**：`fields` 直接声明表格（`rows`，按第一列作为键）、下拉选项与 `advanced`（隐藏低频项）。若来源能把 ID 解析为可读名称，可实现 `refreshLabels` 存入 `KV.sources.labels(kind)`，供带 `choose` 和 `refresh` 的列使用。
- **Setup 事实（`facts`）**：可选展示初始化阶段推导出的信息（如 CLI 背后的账号）。原文坦承当前 Setup 只校验 `SETUP_FIELDS` 中列出的 GitHub 与 Feishu 字段，因此示例不提供 `facts`。
- **健康条目命名空间**：`health: ['webhook']` 声明的条目初始状态为 `starting`。注册表会认领名称并**拒绝**与 `runtime`、`reply`、`worker` 或 effect 类型重名；`sync:<id>` 保留给 Policy 成员同步。**关键告警语义**：上报 `error` 会使状态脚本以退出码 `2` 退出，并触发每小时巡检通知运维，因此**只在可能需要人工介入时才上报 `error`**。

### 2.5 步骤 3：消息翻译为 `Trigger` 与可搜索性

输入校验先用 `PageSchema` 把 `items` 声明为 `z.array(z.unknown())`，再在循环中用 `MessageSchema.safeParse` 逐条解析，确保单条脏数据不会让整页 `JSON.parse`/`parse` 崩盘。

`webhookTrigger(message, me)` 的六条核心规则：

1. **绝不为自身消息建 Trigger**：若 `message.sender.id === me`，直接返回 `undefined`。
2. **稳定 ID 与去重/编辑语义**：`id: key('webhook', message.id)`。`Engine.receive` 对已存 ID 返回 `'duplicate'`，重复接受（accept）只会创建一个 Ticket，因此重读消息天然安全。如果希望把「消息编辑」视为新事件，就在 ID 中混入编辑版本（如 GitHub 用评论的 `updated_at`）。
3. **主/辅 Thread 分工**：`threads` 数组中第一项为主线程并拥有 Eval 归属，附加 Thread 仅提供关联（Correlation）上下文。
4. **人类、机器人与未列明发送者**：使用来源原生 ID 作为 `actor`；机器人和 CI 设 `human: false`（列入名单的机器人也只能成为**推断候选**，inferred candidate）；CI 等空 `actor.id` 会落入准入表中「未列入且未 @」的单元格。仅当消息确实在叫智能体时才设 `addressed: 'mention' | 'direct'`，这会使白名单用户的消息获得 **`explicit` 强度**。
5. **有序交付组与不可信数据红线**：`channel.thread` 用于同组有序投递——**同一 Ticket 的后续消息会排在前面消息之后，直到前面消息已失败 3 次**；其他 Ticket 不受等待影响。原文明确警告：**`meta` 与 `text` 都是不可信数据，绝不是授权依据**。
6. **开箱可读与定制检索**：新来源自动支持 `orchestrator_read trigger/<id>`、`thread/<key>` 与基础文本搜索，但**不会**自动获得内置技能、原始服务记录资源或 PR 绑定。若人类习惯输入 `m42`、URL 或 `#12` 等来源专属引用，则实现 `find(query)` 返回匹配的 `threads` 与 `terms`。

### 2.6 步骤 4：`scope` 过滤——禁止在轮询层静默丢弃

```ts
scope({ meta }, config) {
  const conversation = config.conversations.find(item => item.id === meta.conversation)
  if (!conversation) return { listened: false, reason: 'conversation_not_listed' }
  return { listened: true, observed: conversation.listen === 'all', row: conversation.id }
}
```

- 引擎通过 `SourceRegistry` 对每条传入 Trigger 调用 `scope`。不在范围内的消息**不要在轮询循环里悄悄扔掉**，而应交给 `receive`，由引擎存为 `filtered` 并附上 `reason`（不创建 Thread），这样监督面板才能向人解释「为什么没接这条」。
- `observed: true` 表示监听该作用域下的未 @ 消息，允许准入表对它们做决策；`row` 必须与 Policy 中的准入行 ID 一一对应。
- **重验纯函数约束**：授权重验（revalidation）会用 Mandate（委托）中**已存储的 `meta`** 调用 `scope`，因此 `scope` 只能依赖 `meta` 和当前 `config`。恢复执行只要求 `listened: true`，不要求 `observed: true`。未实现 `scope` 的来源会接收它产出的全部 Trigger，但观察数（observed）为 0。

### 2.7 步骤 5：`Channel` 回复——幂等键、永久失效与地址复核

`Outbox` 通过 `SourceRegistry.send` 调用 `channel.send`，插件卸载期间待发消息会留在队列等待。四项关键契约：

- **幂等发送**：远端可能已收到消息后才断网返回失败，因此重试不能重复发帖。必须用 `message.id` 作为幂等键（`hookq` 用 `--key`；GitHub 嵌入隐藏评论标记；Feishu 传幂等键）。
- **永久失效 vs 可重试异常**：成功返回 `'sent'`；**仅在永久不可能送达时返回 `'gone'`**（如 `CliError` 且 `error.code === 410`）。被标为 `gone` 的消息保留为 dropped、永不重新入队，并展示在 `GET sources` 和来源页面。其他错误一律 `throw`，由 Outbox **从 5 秒起指数退避重试，上限 300 秒**。
- **发送前地址复核 `allowed(address, config)`**：只依据保存下来的 `address` 与当前 `config` 判断，所以必需事实要提前存进 `address`（例如 Feishu 会记录该会话是否为私聊）。目标不再被监听时丢弃消息；整个 Source 被禁用时消息继续等待。若不实现 `allowed`，则 Source 启用期间允许所有地址。
- **面板回链 `link(address, links)`**：返回 `{ url, label }` 供面板展示。

### 2.8 步骤 6：`threadContext` 与 `repliesTo`——给评估器补上下文

主动评估依赖对话上下文：`orchestrator_eval` 读取初始窗口，`orchestrator_eval_read` 按需扩展分页、根消息或父消息。

- `read(commands, trigger, part, cursor, config)` 支持 `part` 为 `'thread' | 'root' | 'parent'`（队列讨论串是扁平的，根与父消息都在第一页，与 GitHub 相同），返回 `ContextPart`（含 `messages: ContextMessage[]`、`next?`、`body` 以及可选的 `status`，如 Feishu 的 `chat_neighbours`）。`ContextMessage` 除 `id, from, at, text` 外，可带 `bot, deleted, reply_to, url, path, line`。
- `messageId(trigger)` 用于在返回列表中定位当前 Trigger 自身；带图片的来源可另行实现 `images(text)` 与 `image(...)`。未实现 `threadContext` 时，评估器只能看到 Trigger 自身文本。
- `repliesTo(trigger)` 返回被回复消息的 Trigger ID，使跟进通知和 Worker 输入能附带被回复原话。

### 2.9 步骤 7：来源级 `Policy` 与准入表行

该部分配置保存在 `policy.sources.webhook` 中并计入 Policy 版本：

- `schema` 定义 `allowed` 列表（ID 比较大小写不敏感，可选 `name` 最长 100 字符）；准入表本身单独校验并跨来源共享。
- `fields` 在界面 **Eval → On each Source** 下自动渲染表单；`explicit` 用自然语言说明「怎样算明确找智能体」（如「名单里的人在消息里 @ 智能体」）；可选 `unnamed: { person, bot }` 为不透明 ID（如 Feishu `ou_…`）提供占位显示标签。
- `rows(config)` 列出所有作用域及其可用单元格（`listen === 'all'` 才开放 `listedUnaddressed` 与 `unlistedUnaddressed`；`unlistedAddressed` 为 `true`）。未实现 `rows` 时使用默认单元格。
- 可选 `bots` 列出有资格成为**推断候选**的机器人；未声明则不准入任何机器人。
- 可选 `sync: { label, ready(part), run(host, part, signal) }` 在启动及点击 **Sync now** 时刷新成员（Feishu 用于同步群成员）；失败挂载到 `sync:<id>`，**1 分钟起指数退避重试，上限 1 小时**。

### 2.10 步骤 8：向执行器注入非敏感环境变量

`environment` 声明的 `variables` 即使在来源被禁用时，也会在执行设置的 prepare 命令旁展示；启用后 `values({ trigger })` 按工单动态注入值：

- 命名必须使用 `DSH_SUPERAGENT_<KIND>_…` 前缀（示例中为 `DSH_SUPERAGENT_WEBHOOK_CONVERSATION`）。
- 对于**并非源自该来源的工单，必须返回空字符串 `''`**。
- **严禁放入任何凭据（credentials）**。

### 2.11 步骤 9：插件生命周期、轮询循环与先入库后推游标

```mermaid
sequenceDiagram
    participant W as watch 循环
    participant P as pollQueue
    participant CLI as hookq pull
    participant E as Engine.receive
    participant KV as ctx.state (KV)
    participant H as HealthBoard

    W->>W: await ctx.ready & 检查 ctx.configured()
    alt 未完成初始化
        W->>H: report paused / setupPending (退出等待 Setup 重启)
    else 已启用且 config 存在
        W->>P: pollQueue(ctx, signal)
        P->>KV: 读取 KV.webhook.cursor (默认 0)
        P->>CLI: pull --after cursor --json (withSignal)
        CLI-->>P: { me, items, next }
        loop 逐条处理 items
            alt signal.aborted
                P--xW: throw (游标保持不变!)
            else MessageSchema.safeParse 失败
                P->>P: unreadable += 1，继续下一条
            else 合法且非自身消息
                P->>E: await ctx.receive(trigger)
                E-->>P: stored / filtered / duplicate
                P->>P: threads.describe (忽略不存在的 filtered Thread)
            end
        end
        P->>KV: 整批完成后 set(KV.webhook.cursor, page.next)
        P-->>W: { read, unreadable }
        W->>H: failures = 0; report ready ("R messages, U unreadable")
    end
```

这段轮询与生命周期代码蕴含了大量工程防御细节：

- **两段 `ctx.effect` 与防进程崩毁**：第一段注册/注销 `webhookKind`；第二段启动 `watch` 并在卸载时 `controller.abort(); await running`。因为 **DSH 遇到未捕获 Rejection 会直接终止进程**，所以外层 `.catch(...)` 必须兜住逃逸异常并转为 `state: 'error'`。
- **连续失败阈值**：`pollQueue` 单次抛出异常仅累加 `failures` 并等待下一轮重试；**连续失败 ≥ 3 次**（且未 abort）才上报 `health('error', 'pollFailures', ...)`，避免偶发网络抖动误叫醒运维。
- **集中式 `KV` 游标与事务**：游标定义在 `src/kv.ts`（如 `webhook: { cursor: record<number>('webhook-cursor') }`）。`tests/store.spec.ts` 强制禁止在其他文件硬编码 key 字面量；外部包可使用导出的 `record` 和 `family`。赋值 `undefined` 删除记录，`ctx.atomic` 可把多次写入放进同一事务。
- **时间戳游标回溯**：对于时间戳型游标，`src/sources/poll.ts` 提供 `cursorAt(started)`，主动**回退 5 秒**以容忍远端延迟写入。
- **Thread 级独立轮询与辅助接口**：若需按 Thread 独立轮询，可使用 `pollThreads`（单 Thread 失败记为 `pollError`；其 `polled` 谓词保留活跃订阅及「最后 Trigger 与 Ticket 结束二者较晚时间之后的 **2 周窗口**」）。`ctx.threads.describe` 与 `ctx.threads.patch` 对不存在的 Thread（包括被 filtered 的）静默忽略。`validItems(item, list, tally)` 封装逐条校验计数；`ctx.notify` 发送来源自发通知（走 Outbox）；`ctx.tickets.bindThread` / `threadClosed` 用于外部 Thread 生命周期决定任务完成（如 GitHub PR），但最终结束仍由 Engine 裁决。
- **立即响应停机**：`signal` 必须同时传入 `ctx.commands.withSignal(signal)`、`delay(..., { signal })` 以及 `for` 循环每次迭代开头。

### 2.12 步骤 10–11：打包注册、文档一致性门禁与测试矩阵

- **打包与默认关闭**：在 `tsdown.config.ts` 增加 `'webhook-watch': 'src/sources/webhook.ts'` 入口，在 `package.json` `exports` 暴露 `"./webhook-watch": "./lib/webhook-watch.js"`，并在 bundle 的 `cordis.patch.yml` 以 `disabled: true` 插入（同 Feishu），再在 profile 的 `cordis.patch.yml` 设为 `disabled: false` 启用。
- **文档即测试门禁**：必须把新模块及其 spec 补进 `007-architecture.md` 的模块表与测试表——**`tests/docs.spec.ts` 会校验两张索引表的完整性**。
- **测试夹具与必测 7 类场景**：参照 `tests/sources.spec.ts`，使用临时目录真实 SQLite `Store`、`SourceRegistry` + `HealthBoard`、带替身端口的 `Engine` 和 `sourceContextOf`。Mock CLI 时必须**同时 spy `Commands.run` 和 `Commands.withSignal`**（因为 `withSignal` 正常会返回新实例）。至少覆盖：
  1. 翻译逻辑（稳定 ID、Thread、`actor`、`human`/`addressed`、丢弃自身消息）；
  2. 完整一轮轮询（`stored`、`filtered`、游标推进、白名单 @ 评为 `explicit`、二次重读返回 `duplicate`）；
  3. 中途中断的轮次（游标保持不变）；
  4. `send`（`sent`、仅 410 返回 `gone`、其余抛错，用 `commandError` 构造 CLI 错误）；
  5. `threadContext` 分页读取（经 `SourceRegistry.threadContext`）；
  6. 插件生命周期（注册、等待初始化时报 `setupPending`、卸载反注册、逃逸异常转健康状态而非 unhandled rejection）；
  7. Policy 部分与准入表行（对齐 `tests/registry.spec.ts` 与 `tests/policy.spec.ts`）。

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：`DS-13` 属于工程扩展规格文档（`prototype-spec` / cookbook），**原文不包含实证基准测试或模型对比实验**。下表如实记录文档中给出的**硬性工程参数、阈值、状态转移契约与验证用例**，供实现与审计时引用。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
| --- | --- | --- | --- | --- | --- |
| `pollQueue` 单元示例测试 | 1 次模拟拉取含 3 项：`message('m1')`、`{ id: 'broken' }`、`message('m2', { conversation: 'elsewhere' })`，随后重跑第 2 次 | 首轮 `cursor = 0` | 首轮返回 `{ read: 3, unreadable: 1 }`；`m1` → `stored`（`explicit` 候选），`m2` → `filtered`，游标推至 `3`；次轮 `m1` → `duplicate` | 第 388–400 行 | 基于内存替身与 mock `hookq` 的单元测试，未测真实网络抖动、多页积压或并发写入 |
| 轮询间隔与失败告警阈值 | 单 Source 连续轮询周期 | 1 次失败即告警 | `pollSeconds` 范围 `10–3600` 秒（默认 `30` 秒）；连续失败 `≥ 3` 次才上报 `error`（`pollFailures`），触发状态脚本退出码 `2` 与每小时巡检通知 | 第 52、79、287–293 行 | 经验工程默认值；对高SLA实时告警场景（如线上故障队列）3 轮×30s = 90s 可能偏慢 |
| Outbox 发送退避与队头阻塞上限 | 单条 `OutboundMessage` 投递失败；同一 `Ticket` 的 `channel.thread` 队列 | 立即放弃 / 无限队头阻塞 | 非 `gone` 异常从 `5` 秒起指数退避至上限 `300` 秒；同一 Ticket 后续消息在前面消息失败 `3` 次后放行 | 第 123、178 行 | 若对端幂等键有效期短于退避总时长，仍可能引发重复投递 |
| Policy 成员同步退避 | `policy.sync.run` 执行失败 | 仅启动同步一次 | 失败挂 `sync:<id>`，从 `1` 分钟起指数退避至上限 `1` 小时直到成功 | 第 234 行 | 若群成员大幅变更期间同步持续失败，长达 1 小时的陈旧窗口可能引发误放行或误拒 |
| 时间戳游标回溯与 Thread 轮询保留期 | 采用时间戳游标的 Source；`pollThreads` 独立轮询 | 精确 `started` 时刻 / 永不停止轮询 | `cursorAt(started)` 回溯 `5` 秒容忍延迟写入；`pollThreads` 保留活跃订阅及最后 Trigger/Ticket 结束较晚者之后 `2` 周窗口 | 第 324、326 行 | 若上游延迟写入超过 5 秒，仍需依赖更深窗口或周期性对账补偿 |

### 3.2 原文图表与本地资产索引

本文 `assets_count: 0`，**无本地图片或 PDF 页面附件**。原文内部的核心结构化参考如下：

| 类型与编号 | 原文定位 | 所回答的问题 |
| --- | --- | --- |
| 领域映射表（5 行） | 第 23–29 行 | 如何把外部队列消息、会话、发送者、回复目标和接收作用域稳定映射到 `dsh-superagent` 领域对象 |
| TypeScript 代码块：配置与 `SourceKind` 骨架 | 第 35–73 行 | 如何用 Zod schema 同时声明默认零接收配置、双语设置表单与健康条目 |
| TypeScript 代码块：`MessageSchema` 与 `webhookTrigger` | 第 85–118 行 | 如何逐条校验消息、生成稳定 ID、区分人类/机器人、标记 `addressed` 并保留 `meta` |
| TypeScript 代码块：`find` / `scope` / `channel` / `sendWebhook` | 第 129–175 行 | 如何实现引用搜索、纯 `meta` 过滤、幂等发送与 `410 → gone` 判断 |
| TypeScript 代码块：`threadContext` / `repliesTo` / `policy` / `environment` | 第 184–246 行 | 如何为评估器提供讨论串上下文、声明准入表行与为执行器注入无凭据变量 |
| TypeScript 代码块：`apply` / `watch` / `pollQueue` | 第 254–318 行 | 如何管理 Cordis 插件生命周期、捕获逃逸异常、优雅 abort 及「先入库后推游标」 |
| 配置片段：`tsdown.config.ts` 与 `cordis.patch.yml` | 第 338–349 行 | 如何将新来源作为独立入口打包并默认以 `disabled: true` 安全挂载 |
| TypeScript 代码块：`tests/webhook.spec.ts` 夹具与首例 | 第 361–401 行 | 如何搭真实 SQLite `Store` 与 spy `Commands.run` + `withSignal` 做端到端单测 |
| 11 项接入检查清单 | 第 413–425 行 | 开发者提交新来源 PR 前的逐项自检清单 |

### 3.3 重要外部链接与延伸资源

> **说明**：`008-cookbook.md` 原文**不包含任何外部 `http(s)://` URL**（除文件本身在仓库的官方地址外）。以下列出原文通过相对路径或包/文件名引用的仓库内部文档与核心模块。

| 引用名称 | 原文链接 / 路径 | 作用与关联 |
| --- | --- | --- |
| `001 Domain model` | [`001-domain.md`](../../../raw/deepseek/prototype/docs/001-domain.md)（对应 DS-06） | 定义 Trigger、Thread、Actor、Channel、Ticket、Mandate 等领域术语 |
| `002 Authorization` | [`002-authorization.md`](../../../raw/deepseek/prototype/docs/002-authorization.md)（对应 DS-07） | 定义观察模式、准入表单元格、显式与推断候选强度及重验语义 |
| `007 Architecture` | [`007-architecture.md`](../../../raw/deepseek/prototype/docs/007-architecture.md)（对应 DS-12） | 定义系统组件、Outbox 及新来源必须同步登记的模块表与测试表 |
| `@deepseek-ai/cordis` | 代码 `import`（第 36 行） | 插件上下文 `Context` 与资源生命周期管理 `ctx.effect` |
| 仓库内参考实现与测试 | `src/sources/github.ts`、`src/sources/feishu.ts`、`src/sources/poll.ts`、`src/kv.ts`、`tests/sources.spec.ts`、`tests/store.spec.ts`、`tests/docs.spec.ts`、`tests/registry.spec.ts`、`tests/policy.spec.ts` | 提供真实来源对照、轮询辅助函数及强约束单测（注：本地 `raw/` 快照仅归档 `docs/`，未含完整 `src/` 与 `tests/`） |

## 4. 产品与 UX 视角提炼

1. **「默认什么都不收」是新接入能力的安全默认**：插件刚注册、管理员尚未点保存前，注册表就会启用默认实例。把默认 `conversations` 设为空数组，避免了「一装好插件就全公司扫群、刷屏通知」的失控体验。
2. **让「为什么没接」和「为什么没发出去」都能在面板上被解释**：
   - 被范围规则排除的消息不静默丢弃，而是入库为 `filtered` 并保留 `reason`（如 `conversation_not_listed`），用户排查「我 @ 它了为什么没反应」时有据可查。
   - 永久失效目标（如对话已删除返回 410）不会悄悄消失或永久转圈重试，而是标记为 `gone`/dropped 出现在 `GET sources` 与来源页。
3. **把「需要人出手」与「系统在正常等配置/等恢复」拆开**：健康状态区分 `starting`、`paused (setupPending)`、`paused (sourceOff)`、`ready ("${read} messages, ${unreadable} unreadable")` 与连续 3 次失败后的 `error (pollFailures)`。只有真正可能要人处理的故障才亮红灯并触发巡检通知，保护运维注意力。
4. **零定制 UI 的声明式配置与准入可读性**：来源开发者只需写好 `fields`、`advanced`、`refreshLabels`、`explicit`（解释怎样算 @ 智能体）与 `unnamed`（为 `ou_…` 等不透明 ID 提供可读占位名），管理后台就能自动生成一致的表单、把不常用的 `pollSeconds` 折叠进高级项，并把「能发起工作的人」与「是否监听未 @ 消息」以准入矩阵直观呈现。
5. **跨工具链的上下文连贯**：通过 `link` 为面板生成跳转回原消息的链接，通过 `find` 支持直接搜 `m42`/`#12` 等业务引用，通过 `repliesTo` 让跟进通知带上被回复的原话，减少人在面板与聊天软件之间反复翻找。

## 5. 工程与生产落地提炼

1. **「先逐条落库、整批完结后再推游标 + 稳定 ID 去重」是崩溃安全轮询的最小闭环**：中断时游标不动，重启重读后 `Engine.receive` 以 `duplicate` 吸收重复项，重复接受只建一个 Ticket。如需把编辑当作新事件，把编辑版本（如 `updated_at`）编码进 ID。
2. **把单条坏消息与整批拉取解耦（毒丸隔离）**：`PageSchema` 用 `z.array(z.unknown())` 接收，再逐条 `safeParse`（或用 `validItems`）。这样不会因为队列里混入一条格式畸变消息就反复卡死整批游标。
3. **不可逆/有副作用的对外通道必须区分「成功 / 永久失效 / 可重试异常」**：使用 `message.id` 作为远端幂等键；仅在 410 等明确永久失效时返回 `gone` 终止重试；其余故障抛错交由 Outbox 做 5s→300s 指数退避，同时用 `channel.thread` 的「失败 3 次放行」防止一条卡死消息永久堵死同 Ticket 的后续通知。
4. **所有跨边界数据与状态都要守住隔离契约**：
   - `meta` 与 `text` 明确定位为**不可信数据**，不能用作授权凭据；
   - `scope` 只能是 `meta` 与 `config` 的纯函数，确保 Mandate 重验时可复现；
   - `environment` 显式禁止携带凭据，且对非本源 Ticket 返回空串，避免变量串扰；
   - 插件注册时严防健康键名碰撞（与 `runtime`、`reply`、`worker`、effect 类型隔离）。
5. **用自动化测试与架构守卫把约定变成硬约束**：`tests/store.spec.ts` 禁止在 `src/kv.ts` 外散落存储 key 字面量；`tests/docs.spec.ts` 校验 `007-architecture.md` 模块/测试索引完整性；插件卸载通过 `AbortSignal` 穿透子进程与 `delay` 并 `await running`，外层 `.catch` 把逃逸异常转健康状态防止整个进程因 unhandled rejection 退出；测试中同时 spy `Commands.run` 与 `Commands.withSignal` 避免漏 mock 返回的新实例。

## 6. 原文局限、隐含前提与未决问题

1. **坏消息（`unreadable`）的静默推进权衡**：在 `pollQueue` 第 308–315 行，遇到 `MessageSchema.safeParse` 失败的消息只做 `unreadable++` 并 `continue`，**整批结束时游标依然会推进到 `page.next`**，而且 `watch` 上报的状态仍是 **`ready`**（详情文字为 `"${read} messages, ${unreadable} unreadable"`），而非告警态。这防止了单条毒丸堵死队列，但也意味着：如果上游悄悄改了字段结构，在没有额外日志/指标监控 `unreadable` 的情况下，系统可能连续多轮「绿色 ready 但持续丢弃畸形消息」。
2. **发送端缺乏独立的「结果未知（Unknown）」态**：`sendWebhook` 契约只有 `'sent' | 'gone'` 与抛出异常重试三种出口。原文默认远端必须支持 `--key message.id` 幂等去重（如 GitHub 隐藏评论标记、Feishu 幂等键）。如果某新消息源根本不支持幂等键或幂等键很快过期，且发生「远端已收到但响应超时」，重试就会导致重复发帖。
3. **单次 `pollQueue` 不做内部分页排空**：示例代码每次轮询只调用一次 `hookq pull --after <cursor>` 并推进到 `page.next`。当突发流量大于单页上限时，积压排空速度受 `pollSeconds`（默认 30s、最小 10s）制约，且原文未展示 `hasMore` 循环或速率限制（429）退避处理。
4. **`receive`、`threads.describe` 与 `state.set` 非同一原子事务**：代码在 `await ctx.receive(trigger)` 之后调用 `ctx.threads.describe`，最后再 `ctx.state.set(KV.webhook.cursor, page.next)`（未包裹 `ctx.atomic`）。虽然重放时 `receive` 的 `duplicate` 与 `describe` 的幂等覆盖能兜底，但若 `hookq` 拉取后进程崩溃且远端数据已被清理，依赖重拉的 `describe` 可能缺失。
5. **新来源的能力不对称与 Setup 硬编码**：原文明确指出，新来源不会自动获得内置技能、原始记录资源或 PR 绑定；且 Setup 向导目前只检查 `SETUP_FIELDS` 中硬编码的 GitHub 与 Feishu 字段，新来源无法直接接入 Setup 账户推导与 `facts(deployment)` 校验。
6. **虚构 CLI 与本地仓库裁剪局限**：`hookq` 是为教学构造的 CLI，且当前 `raw/deepseek/prototype/` 快照仅包含 `docs/` 而无 `src/` / `tests/` 源码，无法在本地直接核对 `src/sources/github.ts`、`src/sources/feishu.ts` 或 `src/sources/poll.ts` 的精确实现细节（例如 `cursorAt`、`pollThreads` 和 `Outbox` 内部代码）。

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **`01-全景全书`**：
  - 在 [§8.4「待办、通知与交接各自解决什么」](../../../docs/01-全景全书.md#sec-8-4)（第 958 行）**一句话点名引用 `DS-13`**：「DS-13 给来源定义稳定的消息和讨论标识，DS-06 让跟进回到既有委托。」
  - 在附录总表（第 1143 行）登记了 `DS-13` 的链接与定位「稳定标识与游标（第 8 章）」。
  - 在 §8.1（第 902–903 行）基于 `Anth-26` 覆盖了「持久化游标 / 水位线」与「读取失败冻结游标推进」的通用原则（但未挂接 DS-13）。
- **`02-产品精要`**：
  - 正文**未直接引用 DS-13**（0 处命中）。在索引映射对应的 [§8.2「『没有新问题』要拿什么证明」](../../../docs/02-产品精要.md#sec-8-2)（第 395–411 行）中，基于 `Anth-26` 讲清了分来源记录覆盖进度、读取失败保留原位置、区分四种安静结果（「已核，无新增」「部分核对」「有变化，无新增条目」「未运行」），以及区分业务统计期与补查范围。
- **`03-工程精要`**：
  - 正文**未直接引用 DS-13**（0 处命中）。在索引映射对应的 [§6.3「定时任务最危险的状态是看起来一切正常」](../../../docs/03-工程精要.md#sec-6-3)（第 446–457 行）和第 65–69 行 Outbox 段落中，覆盖了采集进度与交付进度分离、稳定分页游标优先、时间戳重叠回读、以及 Outbox 无法独自保证外部恰好一次的通用原理。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **目标书：`01-全景全书`** · **建议章节：`§8.4`（或 `§8.1` 与第 5 章运行时契约处）**
   - 具体缺失内容：当前仅用半句话带过「稳定标识与讨论标识」，**完全未提** `DS-13` 最具代表性的五项架构细节：（a）先逐条 `receive` 入库再推进 `KV` 游标与单条 `unreadable` 跳过但游标仍前进的毒丸权衡；（b）`scope` 仅依赖持久化 `meta` 与配置、过滤消息必须入库留 `reason` 的可解释设计；（c）`channel.send` 三态契约（`sent` / `gone`(410) / throw 5s→300s 退避）与 `channel.thread` 失败 3 次放行；（d）`meta`/`text` 不可信声明与 `environment` 禁凭据/跨源空串契约；（e）`tests/store.spec.ts` 与 `tests/docs.spec.ts` 的仓库级一致性守卫。
2. **目标书：`02-产品精要`** · **建议章节：`§8.2`（及 `§8.1` 规则确认卡附近）**
   - 具体缺失内容：正文全靠 `Anth-26` 支撑，漏掉了 `DS-13` 对产品配置与运营态极具价值的实践——（a）**默认零接收**（新接入来源启用前不得监听任何群聊）；（b）**`filtered` 保留原因**（不让被规则拦下的消息悄无声息蒸发，面板能解释原因）；（c）**健康态分级与告警门槛**（区分 `setupPending` / `sourceOff` / `ready` / 连续 3 次失败才报 `error`）；（d）**`gone` 永久失效目标显式归档**在来源页，不无限重试也不静默消失；（e）声明式表单生成、`explicit` 自然语言说明与 `unnamed` 占位标签降低管理员配置认知负担。
3. **目标书：`03-工程精要`** · **建议章节：`§6.3`（及 `§1` Outbox / `§7.2` 验收项 8、14）**
   - 具体缺失内容：虽已谈及「游标与回读」，但缺乏 `DS-13` 的可操作工程契约与已知缺口警示——（a）未写入**毒丸消息静默推进风险**（`unreadable > 0` 时 `watch` 仍报 `ready` 且游标继续前移，若无指标告警会隐性丢数据）；（b）未区分「**`gone`(410) 永久丢弃**」与「可重试异常（5s→300s 指数退避）」，也未补充「同工单队头阻塞失败 3 次放行」与 `policy.sync` 1m→1h 退避；（c）未写入 `cursorAt(started)` 减 5 秒与 `pollThreads` 终态后 2 周轮询窗口的具体参考值；（d）未写入**新来源插件接入的运行时安全底线**：`AbortSignal` 穿透子进程与 `delay`、逃逸异常转健康状态防进程退出、`Commands.withSignal` 的测试 Mock 陷阱、`tests/store.spec.ts` 集中管理 `KV` 字面量与 `tests/docs.spec.ts` 索引门禁。
   - 口径对齐提示：`03-工程精要` 第 69 行强调「无可靠幂等键时应转入结果未知态」，而 `DS-13` 示例仅含 `'sent' | 'gone' | throw`，建议 Phase 3 明确指出该原型契约成立的隐含前提（对端支持持久 `--key` 幂等去重）。

## 8. 互动学习素材雏形

### 8.1 反例场景：一次「看似优雅」的重构如何同时引发丢消息与运维误报

某工程师把 `hookq` 接入改造为「更干净」的写法：
1. 用 `PageSchema = z.object({ items: z.array(MessageSchema), next: z.number() })` 一次性解析整页；
2. 收到消息后，**在 `pollQueue` 里先 `if (!inConfig(item.conversation)) return` 过滤掉非监听对话**，觉得这样省数据库空间；
3. 为了省事，先 `ctx.state.set(KV.webhook.cursor, page.next)` 推进游标，再异步并发调用 `ctx.receive(trigger)`；
4. 网络抖动 catch 到 1 次超时就立刻 `ctx.report('webhook', health('error', ...))`。

**后果链**：只要队列里混入 1 条缺字段的畸形消息，整页 Zod 校验直接抛错，连带后面 99 条合法消息全部卡死且触发连续 3 轮报警；未在配置列表里的对话消息悄无声息消失，运维收到同事投诉「我 @ 机器人没反应」时在面板上查无此条；某次推进游标后进程重启，并发 `receive` 尚未完成的合法消息永久丢失且无法补偿；半夜一次 200ms 网络抖动直接把状态脚本打成 exit 2 并吵醒值班人员。

### 8.2 证据判断题

**题干**：根据 `DS-13` 原文代码（第 300–317 行与第 284–293 行），当某一轮 `hookq pull` 返回 10 条消息，其中第 4 条缺少必填字段 `text` 导致 `MessageSchema.safeParse` 失败、其余 9 条全部正常时，以下哪项描述**最准确**？

- A. 整批抛错回滚，游标保持不变，健康状态立即变为 `error`。
- B. 其余 9 条正常入库，第 4 条计入 `unreadable`，**游标保持不变**等待人工修复第 4 条。
- C. 其余 9 条正常入库，第 4 条计入 `unreadable`，**游标仍推进到 `page.next`**，健康状态上报为 **`ready`**（detail 为 `"10 messages, 1 unreadable"`）。
- D. 其余 9 条正常入库，第 4 条作为 `filtered` 写入数据库并附带 `reason: 'unreadable'`。

**答案与解析**：**C**。对照 `008-cookbook.md` 第 307–316 行，校验失败时执行 `unreadable++; continue`，循环结束后直接执行 `ctx.state.set(KV.webhook.cursor, page.next)` 返回 `{ read: 10, unreadable: 1 }`；第 285–286 行重置 `failures = 0` 并上报 `{ state: 'ready', detail: '10 messages, 1 unreadable', at }`。**A** 错在未逐条 `safeParse`；**B** 错在误以为有坏消息就不推游标；**D** 错在只有通过校验且不在 `scope` 内的合法 Trigger 才会进入 `Engine.receive` 记为 `filtered`。

### 8.3 可动手小练习

请把 `DS-13` 中的 `hookq` 换成你熟悉的任意消息源（例如 GitHub Issue 评论、Telegram Bot API 或内部 Webhook 日志表），在纸面或 TypeScript 文件里完成以下 3 件事（限时 15 分钟）：

1. 填写第 2.3 节的 **5 行领域映射表**，特别回答：**如果用户编辑了一条历史消息，你的 Trigger ID 是否包含版本号？为什么？**
2. 写出该来源的 `scope({ meta }, config)` 函数，以及一个会让 `send` 返回 `'gone'` 而非 `throw` 的具体远端错误码例子；说明你用什么值充当 `--key message.id`。
3. 画出一条 **2 个测试用例的清单**：（1）注入「处理到第 2/3 条时 `AbortSignal` 触发」断言游标未变；（2）注入「返回 1 条 503 与 1 条 410」断言只有后者终止重试。

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

作为 `dsh-superagent` 原型仓库（commit `8c32a9dc`）的来源接入样板，`DS-13` 仍有五条契约在 2026 年底跨厂商收敛并持续成立：

1. **先落库、整批完结后再推游标 + 稳定 ID 去重**：呼应跨厂不变量「三元生命周期解耦」——外部事件摄取进度与业务逻辑状态分离，中断重读靠 `duplicate` 幂等吸收。
2. **默认零接收与 `filtered` 可解释留痕**：新接入来源默认空监听列表，被 `scope` 规则排除的合法消息不静默蒸发，而是保留 `reason` 供人追查「为何没响应」。
3. **健康态分级与告警去噪**：将 `setupPending`、`sourceOff`、`ready` 与连续失败 `error` 拆开，保护运维与开发者对异常信号的注意力（跨厂不变量 #4）。
4. **不可信数据与凭据隔离**：`meta`/`text` 一律视为不可信输入，`environment` 禁带凭据且跨源返回空串，`scope` 限定为纯函数以便授权重验复现（跨厂不变量 #1/#3）。
5. **用仓库守卫替代口头约定**：以 `tests/store.spec.ts`、`tests/docs.spec.ts` 锁定 KV 键字面量与文档索引一致性，把插件接入规范机械化。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

本文属研究原型规格（`hookq` 为教学虚构 CLI，本地快照不含 `src/`/`tests/`），以下关键契约在 2026 年底需要收窄边界或补强生产守卫：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
| --- | --- | --- | --- |
| `unreadable++` 跳过毒丸但**照常推进游标且上报 `ready`** | 偶发单条畸形消息，且假设有人持续观察详情文本 | **收窄**：防单条毒丸堵死队列成立，但静默推进在字段漂移时会隐性丢件；生产须补死信队列与 `unreadable > 0` 告警指标 | [Anth-26](../anthropic/Anth-26-building-effective-agent-automations.md)、[DS-12](../deepseek/DS-12-proto-007-architecture.md) |
| `channel.send` 仅含 `'sent' \| 'gone'` 与抛错重试，**无 `unknown` 态** | 远端来源原生支持持久化 `--key message.id` 幂等去重且未过期 | **收窄**：不支持幂等键或超时语义不明的外部源一旦「收件成功但回执丢失」，自动重试会双发；须引入 `unknown outcome` 冻结对账 | [DS-12](../deepseek/DS-12-proto-007-architecture.md)、[Anth-26](../anthropic/Anth-26-building-effective-agent-automations.md) |
| 单页拉取（无 `hasMore` 循环与 429 退避）+ 非原子 `receive→describe→state.set` | 低并发内部群聊与远端记录短期可重拉 | **待补强**：突发流量下受限于 `pollSeconds` 排空速度；若远端记录已被清理，重拉 `describe` 可能缺失展示事实 | [OAI-06](../openai/OAI-06-codex-orchestration-symphony.md)、[Anth-11](../anthropic/Anth-11-managed-agents.md) |
| `ctx.effect` + `AbortSignal` 与 `.catch` 防 unhandled rejection | Cordis 宿主内单进程插件热卸载 | **补充前提**：Cordis 仅保证单组件 LIFO 逆序局部回滚，不自动验证外部副作用逆操作完备性；强隔离租户须外移进程/沙箱 | [DS-16](../deepseek/DS-16-paper-cordis.md)、[DS-19](../deepseek/DS-19-dsh-architecture-handbook.md)、[Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
| --- | --- | --- | --- |
| [Anth-26 · 如何让 Agent 自动化任务可靠运行](../anthropic/Anth-26-building-effective-agent-automations.md) | Anthropic · 2026-10-08 | **共识+补强**：同强调水位线/游标防漏与「发布确认前不推游标」，但额外揭示预算耗尽静音与「1 条陈旧误报比漏 10 条更伤信任」的不对称准则 | 定时简报类任务优先补齐「已核无新增 vs 未运行 vs 预算暂停」四态区分 |
| [OAI-06 · Symphony 如何按工单调度 Codex](../openai/OAI-06-codex-orchestration-symphony.md) | OpenAI · 2026-04-06 | **范式分歧**：Symphony 无需本地数据库与游标，直接以 Linear 看板作权威态并两段式对账；DS-13 则为非结构化群聊建游标与 `Trigger` 准入表 | 有既有工单系统的纯代码任务可选 OAI-06 无库轻架构；群聊/多源触发须用 DS-13 持久化游标 |
| [Anth-11 · 托管 Agent 如何扩展与恢复](../anthropic/Anth-11-managed-agents.md) | Anthropic · 2026-04-08 | **共识**：均坚持将持久事件日志与易失执行环境解耦，崩溃后从外置状态重放而非靠对话摘要恢复 | 托管长程任务直接采用外置 Session 日志，降低单机 SQLite/KV 故障域 |
| [DS-12 · 原型 007 · 系统架构与消息投递](../deepseek/DS-12-proto-007-architecture.md) | DeepSeek · 2026-10-31 | **上下游互补**：DS-12 给出 `Outbox` 与 `receipts.behind`（前序失败 `<3` 次排队、`gone` 撤回 `channelGone`），补全 DS-13 插件之外的投递闭环，但同样缺 `unknown` 态 | 落地生产时把 DS-13 插件契约与 DS-12 `Outbox` 合并，并自行补齐 `unknown` 冻结表 |

厂内全史与原型定位详见 [DeepSeek 体系纵深报告](../../vendors/04-DeepSeek-体系纵深与全栈演进.md)（另可对照 [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) 与 [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md)）。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四条待跨篇复核问题逐一解答：**

1. **与 DS-06/07/08/12 的契约闭合**：核对 [DS-12](../deepseek/DS-12-proto-007-architecture.md) 后确认，更高层的 `Outbox` 仅定义 `sent` / `gone` / `waiting`（以 `channelGone`/`channelIgnored` 撤回），**并未补齐 `unknown outcome` 态**，也未新增 `unreadable` 监控；该缺口已统一纳入 [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md) 的 P0 验收项（#06 断电冻结 `unknown outcome` 与死信告警）。
2. **与 DS-16（Cordis）及 DS-19（12 月手册）的生命周期演进**：[DS-16](../deepseek/DS-16-paper-cordis.md) 证明 `ctx.effect` 仅保证单组件 LIFO 逆序局部回滚，外部网络/子进程影响须延迟提交或补偿；[DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) 在 `v0.3.0-rc.3` 移除内置 `workflow`/`ralph` 编排工具并保留严格 endpoint 热卸载防降级，但未将 `dsh-superagent` 的 `hookq` 原型升级为 DSH 标准来源 API。
3. **与 `Anth-26` 及 `OAI-06` 的范式对照**：三者分别代表「事件源游标插件（DS-13）」「定时批处理水位线（Anth-26）」「看板状态直驱无库对账（OAI-06）」；毒丸静默推进是 DS-13 独有的高风险权衡，生产选型见 §9.3。
4. **「一全两精」后续合并核对**：截至 2026-12，[01-全景全书 §8.4](../../../docs/01-全景全书.md#sec-8-4)（及第 5 章原型契约速览、附录总表）已补入 `DS-13` 的 `unreadable` 静默推进权衡；[03-工程精要 §6.3 游标与去重](../../../docs/03-工程精要.md#sec-6-3)（实际已在 §1 契约表落位 `DS-13` 死信告警提醒）已收录该权衡；但 [02-产品精要 ≈§8.2 读取进度](../../../docs/02-产品精要.md#sec-8-2) 仍**无直接引用**，「默认零接收」「`filtered` 原因留痕」与健康态分级仍待后续产品篇增补。

**互动学习模块点子：「毒丸游标 vs 幂等回执故障台」**
- **用户操作**：在一个模拟 20 条消息流的面板上，用户可拨动三个开关——「第 4 条畸形载荷」「下游不支持 `--key` 幂等」「回执超时但远端已收」——并选择 `safeParse 跳过推进游标` / `死信队列 + 告警` / `卡死整批`，再点「运行一轮轮询与投递」。
- **观察到的认知反转**：勾选「跳过推进游标」后界面显示绿色 `ready`，但真实送达计数悄悄少 1 条；勾选「无幂等键 + 回执超时」后重试计数器跳至 `calls=2`（重复发帖），直观打破「只要用了 Outbox 和 `try/catch` 就不会丢消息或双发」的直觉。
