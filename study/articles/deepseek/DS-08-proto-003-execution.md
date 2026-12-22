---
id: "DS-08"
vendor: "DeepSeek"
title_zh: "原型 003 · 任务执行、重试与恢复"
title_en: "003 Execution"
published_at: "2026-10-31"
era: "E4 (2026.08–2026.12)"
kind: "prototype-spec"
domains:
  - "D5-长程框架与运行时"
  - "D1-编排与控制流"
  - "D8-规模并发与无人值守"
  - "D7-安全沙盒与授权遏制"
official_url: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/003-execution.md"
raw_path: "raw/deepseek/prototype/docs/003-execution.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# DS-08 · 原型 003 · 任务执行、重试与恢复

## 来源与元信息卡

| 字段 | 内容 |
| --- | --- |
| 中文标题 | 原型 003 · 任务执行、重试与恢复 |
| 英文原题 | 003 Execution |
| 厂商 | DeepSeek |
| 发布日期与代际 | 2026-10-31（原型仓库快照 commit `8c32a9dc`，对应 DS-02 发布期）· `E4 (2026.08–2026.12)` |
| 资料类型 | `prototype-spec`（原型工程规格文档） |
| 架构域 | `D5-长程框架与运行时`、`D1-编排与控制流`、`D8-规模并发与无人值守`、`D7-安全沙盒与授权遏制` |
| 官方原文外链 | <https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/003-execution.md> |
| 本地原文链接 | [原文](../../../raw/deepseek/prototype/docs/003-execution.md) |
| 本地附件 / 图表 | 无本地图片附件（`assets_count: 0`；原文共 203 行、17,389 B） |
| 现行三书映射 | [01-全景全书 5.3](../../../docs/01-全景全书.md#sec-5-3)（L570、L1138）· [02-产品精要 4.4](../../../docs/02-产品精要.md#sec-4-4)（L216）· [03-工程精要 1.5](../../../docs/03-工程精要.md#sec-1-5)（L88、L91） |

## 1. 30 秒导读与问题语境

`003 Execution` 是 `dsh-superagent-prototype` 原型规格序列的第 3 篇，承接 [001 Domain model](../../../raw/deepseek/prototype/docs/001-domain.md) 与 [002 Authorization](../../../raw/deepseek/prototype/docs/002-authorization.md)，完整追踪一个**已获接受的 Ticket** 如何进入执行、管理后台作业与并发槽位、合并 Pull Request、结束生命周期，并在各类故障（模型/网络抖动、投递失败、宿主重启、Source 报错、Channel 失败、全局暂停、配置失效）下退避、重试、冻结或丢弃。

这篇文档的核心工程判断非常克制且务实：它没有假定 Agent 运行在一个拥有强幂等与完美沙盒的理想运行时里，而是用一系列**可推导的本地状态规则、先落库后执行的 `Stored work` 队列、分层的重试/队头阻塞边界与坦诚的非安全边界声明**，把「长程自主执行」拆成五个可被运维与人类监督的层面：

1. **单一优先级的 Ticket 状态机**：7 态自上而下首条匹配，「输入投递失败」和「等待人工」永远高于「工作中」。
2. **不对称后台与槽位模型**：前台命令 5 秒转后台以便接新消息；子代理与 Shell 作业在 30 分钟上限及人类交接时处置不同。
3. **坦诚的软防线**：自动合并（`< 200` 行）和禁用命令均声明只是默认 Prompt 约束，非安全或平台硬规则。
4. **崩溃窗口去重**：区分「已入历史」与「未入历史」消息，重投前清除 Session 残留副本。
5. **故障域隔离**：把执行器瞬时错误、prepare 失败、relay/投递、Source（含 GitHub `404`）、Channel 与暂停拆为独立策略。

## 2. 原文核心架构与机制拆解

### 2.1 Ticket 阶段判定（自上而下、首条匹配）

每个开放（open）的 Ticket 在任意时刻有且仅有一个阶段（stage），由「它当前在等什么」决定。判定顺序严格**从上到下，第一条命中即生效**：

| 优先级 | Stage | 触发条件 | 面板标签（Panel label） |
| --- | --- | --- | --- |
| 1 | `person / delivery` | 向 Executor Session 投递 Input 失败；2 秒后重试，此后指数退避翻倍至 1 分钟上限；投递成功、新建 Assignment 或 Ticket 结束时清除 | `Input undelivered` |
| 2 | `person / answer` | 存在未决的 Attention | `Awaiting answer` |
| 3 | `person / review` | 最新 Report 为 `ready`（后文明确：仅当伴随 PR 时表现为等待审阅） | `Awaiting review` |
| 4 | `person / blocked, failed` | 最新 Report 为 `blocked` 或 `failed`，且此后尚无人工消息到达该 Ticket | `Blocked · Failed` |
| 5 | `working / queued` | 无 Assignment，或 Assignment 处于 `pending` | `Queued` |
| 6 | `idle` | 最新 Report 为 `waiting`，或 Assignment 已结束 | `Waiting for a Trigger` |
| 7 | `working` | 以上均不匹配的所有其余情形 | `Working` |

两个关键语义边界：
- 所有 `person` 阶段都意味着**缺少人类输入就无法继续推进**；一条新的人类消息会把 `blocked` 或 `failed` Ticket 重新释放给 Executor，使其落入下一个匹配阶段（通常是 `working`）。
- `idle` 表示本轮回合已结束且无未决提问，订阅 Thread 上的新 Trigger 可以再次唤醒它。

```mermaid
flowchart TD
    S["Open Ticket (开放任务)"] --> C1{"1. Input 投递失败?"}
    C1 -- 是 --> P1["person / delivery — Input undelivered"]
    C1 -- 否 --> C2{"2. 存在 Attention?"}
    C2 -- 是 --> P2["person / answer — Awaiting answer"]
    C2 -- 否 --> C3{"3. 最新 Report 为 ready?"}
    C3 -- 是 --> P3["person / review — Awaiting review"]
    C3 -- 否 --> C4{"4. blocked/failed 且无新人工消息?"}
    C4 -- 是 --> P4["person / blocked, failed — Blocked · Failed"]
    C4 -- 否 --> C5{"5. 无 Assignment 或 pending?"}
    C5 -- 是 --> W1["working / queued — Queued"]
    C5 -- 否 --> C6{"6. waiting 或 Assignment 已结束?"}
    C6 -- 是 --> I1["idle — Waiting for a Trigger"]
    C6 -- 否 --> W2["working — Working"]
```

### 2.2 Executor 会话、预设与权限形态

- **命名与目录**：每个 Ticket 分配独立的 Executor Session `worker-<ticket id>`，以及位于执行根目录（默认 `<stateDir>/work`）下、以 Ticket 短名（short name）命名的工作目录。
- **执行身份**：Executor Session 以**运维者操作系统用户身份无审批执行命令**。
- **三类 Session 预设（preset）与前台转后台阈值**：

| 角色 | 预设名 | 前台 Shell 转后台阈值 | 工具与权限特征 |
| --- | --- | --- | --- |
| 主会话（Main Session） | `dsh-superagent-router` | `5s`（与 job-wait 相同） | 精简路由工具集 |
| 执行会话（Executor Session） | `dsh-superagent-worker` | `5s` | 完整工作工具；短阈值确保 Worker 可在下一步立即接收新消息，而不被长命令卡住 |
| Worker 子代理（含嵌套） | DeepSeek Harness `standard` | `60s` | 继承 Worker 权限，但仅保留允许的工作工具；Ticket 结束即失去工具；子代理结束时其 Shell 作业一并被杀 |

- **创建时固化**：Session 始终保留创建时选定的 preset（后文 Retry 节同时说明 Executor 使用的**模型**也仅在 Session 创建时生效，已有 Session 保留原模型）。

### 2.3 后台作业与 Worker 槽位的不对称生命周期

原文把「一轮回合结束」拆解为多种精细路径，核心原则是**槽位（slot）只为仍需主动推动的计算保留，人类交接（handoff）立即释放槽位**：

| 事件 / 时刻 | Worker 槽位 | Shell 后台作业 | Worker 子代理（Subagents） | 唤醒 / 汇报行为 |
| --- | --- | --- | --- | --- |
| 回合结束，仍有后台作业或子代理 | **保留**，维持 `working` | 继续运行（本回合后最多 `30 min`） | 继续运行 | 不报 `waiting`，主会话收不到等待报告；作业/子代理完成时在**同一槽位**唤醒 Executor |
| 回合结束，无后台工作 | 释放 | 无 | 无 | 正常上报 `waiting` |
| 回合后满 `30 min` 超时 | 释放（上报 `waiting`） | **被杀（killed）** | **允许继续** | 报告 `waiting`，附 Executor 末句发言、被杀作业及仍在运行的子代理列表；被杀作业结果留待下次回合读取 |
| 交接给人工（`ready`/提问且无新 Input 到达，或任何 `blocked`/`failed`） | **立即释放** | 可继续至 Assignment 结束，**不占槽位，豁免 30 分钟上限**（含后续回合） | **停止** | 原 Report 保持生效；保留的 Shell 作业（如供审阅的预览服务）完成时**不唤醒** Executor，结果留待下次回合读取 |
| 人工直接在 Executor Session 发消息启动回合 | 同上规则 | 同上规则 | 同上规则 | 与自动回合遵循完全一致的后台规则 |
| Assignment 结束 | 释放 | **被杀且不唤醒 Session** | 释放；其触发的任何完成回合都被**丢弃** | 等待该关闭流程完成后，才启动替代 Assignment 及其待处理 Inputs |
| 宿主进程内停止/重启插件 | 走同一关闭路径 | 每个 Worker 最多等待 `10s`；**进程重启直接终止** | 同左 | 尚未摄入 Session 历史的 Inputs 保留；被中断的忙 Assignment 重启时带恢复说明 |

### 2.4 目录准备、并发槽位与执行变量

- **准备目录（Prepare command）**：首次 Assignment 前，若 Ticket 目录不存在，则在执行根目录用 `sh` 运行一次 prepare 命令，超时上限 `10 min`；未配置则在空目录启动。失败会让 Ticket 失败并记录输出（**不适用瞬时故障自动重试**），须靠重试或人工在 Ticket Thread 上发消息再次触发准备。典型用法是 `git worktree` 检出代码。**PR 归属判定**：当 PR 分支名的**最后一段路径（last path segment）**与 Ticket 短名匹配时，该 PR 归属该 Ticket。
- **并发与人类防饥饿**：
  - 占用槽位的起点：launch 开始（含 prepare 阶段），或投递唤醒空闲 Executor 时；整个活跃回合期间持续占用。
  - 在配置的常规并发上限之外，额外预留 **`+1` 个专用槽位**给「人工消息或状态请求」。常规槽位满时，这类唤醒可使用该额外槽位，并在空出槽位时**优先于新 launch** 获取，防止新任务饿死人工续办。
  - 其他 Input（如 CI 结果）必须等待常规槽位。等待槽位的 launch 停留在 `working / queued`。多个 launch 并发执行，因此慢 prepare 命令只拖慢自身 Ticket。
- **执行变量（11 个，均不含凭据）**：prepare 命令通过环境变量读取，Executor 在提示词中读取其值与说明：

| 注册方 | 变量名 | 含义 |
| --- | --- | --- |
| Executor | `DSH_SUPERAGENT_DIR`、`DSH_SUPERAGENT_NAME`、`DSH_SUPERAGENT_TICKET` | Ticket 目录、短名、ID |
| Executor | `DSH_SUPERAGENT_BLOCKED_COMMANDS` | 禁止 Executor 运行的命令列表 |
| GitHub | `DSH_SUPERAGENT_GITHUB_REPOSITORY` | Source 监听的仓库（`owner/name`） |
| GitHub | `DSH_SUPERAGENT_GITHUB_ACCOUNT`、`DSH_SUPERAGENT_GITHUB_COMMIT_EMAIL` | Agent 账号及其提交邮箱 |
| GitHub | `DSH_SUPERAGENT_GITHUB_NUMBER`、`DSH_SUPERAGENT_GITHUB_PR_HEAD` | 触发 Ticket 的 Issue/PR 编号，及 PR 的 head ref |
| Feishu | `DSH_SUPERAGENT_FEISHU_BOT`、`DSH_SUPERAGENT_FEISHU_CHAT` | Bot 及触发 Ticket 的会话 |

- **配置防注入与非边界声明**：仅面板（panel）能修改执行环境设置；发往主会话的文本无法改动已配置的 Shell 命令。Worker 通过 Agent 账号的 `gh` 访问 GitHub、通过 Bot 的 `lark-cli` 访问飞书；禁用命令在**按名调用**时失败。原文直白警告：**这些包装器与目录只是默认约定，并非安全边界——Worker 仍可用绝对路径直接执行程序。**

### 2.5 合并策略（Merging）

- 宿主**没有任何合并决策逻辑**，自动合并完全由 `Delivery requirements` 提示词驱动。
- 默认情况下，Executor 绝不以 Agent 账号启用 auto-merge（因为 GitHub 会把合并归因给启用者）；必须在 `Delivery requirements` 中指定另一账号的合并 CLI，否则一律由人类手动合并。
- 默认指令仅允许在同时满足以下条件时启用 auto-merge：① 该 PR 由本 Ticket 创建；② 状态已 ready；③ 必需审批覆盖当前 head commit；④ `additions + deletions < 200` 行。**推送新修订前，Executor 必须先撤回 auto-merge。**
- 无正文的评审事件（如纯 Approve）也会作为 Trigger 到达，可唤醒等待审阅的 Executor。
- 原文再次明确划界：**上述指令只约束 Agent，不约束 GitHub 合并规则**；要真正强制审批，必须在分支保护中启用必需审批并驳回过期审批（dismiss stale approvals），或直接移除合并 CLI / auto-merge 段落。

### 2.6 Ticket 结束条件、跟进归属与订阅 TTL

- **无 PR 的结束**：无 PR 时上报 `ready` 即作为完成结束。发现无需人工处理事项（无法复现、已被取代）上报 `dropped`，默认不发消息即结束（除非命中规则要求发送）；此后人类在原 Thread 发消息可恢复它。
- **PR 驱动的结束**：
  - Ticket 跟踪两类 PR：① 起始 PR（待 Executor 报告后开始跟踪）；② 从其分支开出的每个 PR（Executor 报告或 GitHub Source 发现后开始跟踪）。被 reopen 的 PR 会重新纳入跟踪。
  - 判定规则：若该 Ticket 自己开出过 PR，则**所有自己开出的 PR 都不再 open** 时结束；若未开出过，则**所有跟踪的 PR 均已关闭**时结束。终态取「最后一次相关关闭」的结果，并**保留 Subscriptions** 以便人类日后评论唤醒恢复。
  - **延后关闭保护**：若存在未完成的恢复/重试/续办工作，或 Executor 已确认/回复某条归属它的跟进消息但尚未随后产出非进度 Report 或读后结束回合，则关闭事件不会立刻终结 Ticket；后续需再有满足 PR 规则的 `ready` Report 才能结束。
  - 聊天渠道对 PR 结果仅发**一次最终通知**（GitHub PR 页面本身已显示结果）。取消某 PR 的 Subscription 会同时停止跟踪它。
  - 因此面板上的 `Awaiting review` 严格等价于「带 PR 的 `ready` Report」。
- **跟进消息与上下文 Thread**：
  - 归属本 Ticket Thread 的人类跟进由 Executor 自行判定：范围内自己处理，超范围或属他票则退回（hand back）；只有无人认领的消息才成为主会话候选。主会话对已有归属跟进的唯一越权动作是**应人类要求停止工作**。
  - **已读定义**：Input 被 Session 摄入某一步骤，且随后产生 Report 或结束回合，才算已读。Ticket 结束时，未获确认/回复/退回的**未读消息**退回 Eval（参见 `002-authorization.md`）；已读但无需动作的（如「谢谢」）不退回。
  - **仅作上下文的 Thread（context Threads）**：照常投递消息，但不授予人类跟进的所有权，也不恢复已结束 Ticket；其消息可被独立评估。
  - **轮询 TTL**：活跃 Ticket 订阅期间持续轮询；此后在 `max(最后一次 Trigger 时间, 订阅 Ticket 结束时间) + 2 周` 内继续轮询。到期后仅通过常规入口（GitHub 通知 / 飞书实时事件）收消息。

### 2.7 故障、重试、重启与崩溃窗口去重

这一节是全篇信息密度最高的工程规范，原文将 8 类故障逐一拆开：

1. **Executor 阻塞或失败**：上报 `blocked`/`failed`、启动失败或报错（记为 `failed`）后，Ticket 不再接收自动 Input（CI 与 Bot 消息仅记录不投递不唤醒），工具仍可用以供人工直接介入；该锁定态由存储的 Reports 与 Inputs 推导，重启后依然保留。在此之前，仅针对**模型供应商或网络瞬时故障**（HTTP `408`、`429`、`5xx`，或连接拒绝/重置/超时）先以递增退避重试 **3 次**（launch 重跑，失败回合提示继续；**prepare 命令失败不重试**）。失败的 launch 不会自行重试。解除锁定靠：人工消息、后续非 `blocked`/`failed` Report，或手动 Retry。
2. **手动 Retry**：仅对处于 `person / delivery`、`person / blocked`、`person / failed` 的开放 Ticket 可用。机制是结束当前 Assignment，在**同一 Executor Session、同一目录、同一分支和 PR** 下启动新 Assignment 并接收等待的 Inputs。若人工消息已到达 blocked/failed Ticket（投递成功），界面转为 `working`/`queued` 且不再提供 Retry。注意：**模型配置仍沿用 Session 创建时的模型**。
3. **宿主重启（Restart）与崩溃窗口去重**：
   - 运行中的 Assignment 以 `"host restarted"` 结束，按**最老的 Ticket 优先（oldest Ticket first）**启动新 Assignment，附恢复说明提示 Executor **在重复任何外部动作前先核对目录、git 历史和 GitHub**。
   - `waiting`、`ready`、`blocked`、`failed` 状态的 Assignment 保持原状——**除非**该 Report 之后有新 Input 到达，此时同样重启。
   - 持久化保留：Sessions、目录、Subscriptions、待发消息、Stored work，以及**每个 Executor Session 已摄入历史的消息记录**（在步骤认领消息后、**模型调用前**写入）：

```mermaid
sequenceDiagram
    participant SW as "Stored Work (持久化待办)"
    participant EX as "Executor Session (旧 Assignment)"
    participant RS as "Restart / Retry (新 Assignment)"
    participant LLM as "Model Call"

    SW->>EX: 投递 Input 消息 M
    alt 窗口A：步骤尚未认领或认领后在进入历史前被取消/报错
        Note over EX: M 计为未读 (unread)，旧 Session 中可能残留待消费副本
        EX--xRS: 进程崩溃 / 重启 ("host restarted")
        RS->>EX: 清除 Session 内残留的 M 副本 (避免双份)
        RS->>EX: 启动新 Assignment + 恢复说明 (查目录/Git/GitHub)
        SW->>EX: 重新投递 M (唯一副本)
    else 窗口B：步骤已认领并写入 Session 历史 (模型调用前)
        Note over EX: M 已落入历史记录并跨重启存活
        EX->>LLM: 发起模型调用
        LLM--xRS: 调用中途被重启打断
        RS->>EX: 启动新 Assignment + 恢复说明 (oldest Ticket first)
        Note over EX: 待后续 Report 或回合结束时，M 计为已读 (read)
    end
```

4. **Stored work（先存后做）**：决策后的后续动作（向主会话 relay 候选/跟进/报告、launch Assignment、投递 Input）全部**先持久化，再执行**。Relay 或投递失败按 `2s` 起步翻倍至 `60s` 重试；launch 失败直接令 Ticket 失败（瞬时故障除外）。每类工作仅在**单条记录连续失败 3 次**后才计入总览的系统问题（Input 投递失败改在对应 Ticket 上展示）。**顺序保证**：发往主会话的 relay 与通知分别保序，某条失败会**阻塞同类后续条目**。
5. **Source 故障**：
   - GitHub Source 独立读取每个 Issue/PR/Thread：失败把错误挂在该 Thread 上、下次轮询重读，并计入 Source 错误计数（默认**连续 3 次轮询失败**报错；任一成功即清零）。
   - **GitHub `404` 歧义**：私库失去访问权限时 GitHub 也返回 `404`，因此 **`404` 必须重试**。持续失败的被通知 Issue/PR 在首次失败满 **1 天**后丢弃（若 GitHub 明确报告已删除则**立即丢弃**），此后不再拖垮轮询，Thread 保留错误、Source 状态点名记录，且**游标（read position）不前移**以便未来恢复后补读。
   - 飞书事件消费者**报告每次失败**；订阅话题的轮询将错误保留在各自 Thread 上。
   - GitHub 列表或飞书分页中的**畸形条目（malformed item）直接跳过**并在 Source 状态计数。
6. **Channel 故障（出向消息）**：
   - 存储后按 `5s` 起步翻倍至 `300s`（5 分钟）退避重试。
   - **按 `(Ticket, conversation)` 保序 + 三次后放行**：同一 Ticket 发往同一会话的消息严格 FIFO（确保「确认」先于「结果」）；但如果队头消息已**连续失败 3 次**并升级为系统问题，后续消息**不再被无限卡住**。其他 Ticket 及无 Ticket 的消息不受阻塞。
   - 任何出现失败尝试的消息即视为系统问题，直到发出或撤回。
   - **永久丢弃条件极严**：仅当 Source 不再监听该会话，或 Source 明确判定该会话永远无法收件（GitHub：已删 Issue / 已锁定会话；飞书：消息已撤回 / 飞书查无此消息）才丢弃。Source 关闭时只等待不丢弃。对已删评审评论的回复降级发送到 PR 主会话。被丢弃消息永久保留记录（时间、原因、归属 Ticket）防重入队；**被丢弃的确认消息显示为 `dropped`，绝不伪装成 `sent`**。
7. **暂停处理（Pause processing）**：停止派发、新 Eval、Eval 超时计时、Input 投递与回复；进行中的 launch 停等恢复。**不停**：Source 持续记录 Triggers，正在运行的 Executor 回合不被打断。发往已结束 Ticket 的人工消息排队等待，恢复后首轮在「当时 Policy 仍支持 Mandate」时唤醒 Ticket。进行中的 Eval 不在暂停期间过期，其**截止时间顺延暂停时长**。
8. **无效配置（Invalid configuration）**：被对应类型拒绝的已存储 Source 配置会**禁用该 Source 实例**。

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：原文为原型规格（prototype-spec），**无基准测试或 A/B 实测指标**。下表归档全部硬编码阈值、退避参数与确定性规则作为规格证据。

| 实验 / 案例（规格参数） | 任务与分母口径 | 对照基线 | 实测结果 / 规格设定 | 原文定位 | 边界与不可外推提示 |
| --- | --- | --- | --- | --- | --- |
| 前台 Shell 自动转后台阈值 | 区分角色的单条前台命令阻塞上限 | 无对照（工程默认值） | `router` / `worker` 为 `5s`；嵌套 `standard` 子代理为 `60s` | `The Executor`（L27, L29, L47） | 服务于「下一步能收新消息」，非通用 Shell 最佳实践 |
| 后台工作回合后上限 | 回合结束时未退出作业/子代理的持槽时间 | 无对照 | 最多 `30 min`；超时杀 Shell 作业，**子代理允许继续**；交接人类后的 Shell 作业**豁免上限** | `Background work and worker slots`（L35, L39） | 仅针对插件内托管回合，不等于操作系统级资源配额 |
| 插件停止/重启优雅关闭等待 | 插件进程内重启时等待各 Worker 后台工作 | 无对照 | 每个 Worker 最多 `10s`；进程重启直接终止 | `Background work and worker slots`（L45） | 未给出大规模 Worker 并发关闭的总耗时上限 |
| Ticket 目录 prepare 超时 | 首次 Assignment 前以 `sh` 运行准备脚本 | 无对照 | 单次上限 `10 min`；失败不触发瞬时故障自动重试 | `Preparing a Ticket directory`（L51） | 依赖宿主机磁盘/Git 性能，不保证外部网络稳定 |
| 并发槽位防饥饿预留 | 配置并发上限之上的额外通道 | 无额外槽位时新 launch 可能占满 | 常规并发上限 `+ 1` 个额外槽位专供人工消息/状态请求，且优先抢占下一个空槽 | `Concurrency`（L59） | 仅保单次人类优先响应，未定义多个人工请求间的公平排队 |
| 自动合并行数护栏 | 默认 `Delivery requirements` 提示词条件 | 无此条件 / 仅依赖人工合并 | `additions + deletions < 200` 行，且需覆盖 head commit 的必需审批 | `Merging`（L88） | **仅为 Agent 指令而非 GitHub 硬规则**；无合并收益或缺陷率统计 |
| 订阅 Thread 轮询 TTL | 活跃 Ticket 结束后继续主动轮询的时长 | 无对照 | `max(最后 Trigger, 订阅 Ticket 结束) + 2 周` | `Follow-ups and context Threads`（L116） | 2 周后仍收常规通知/实时事件，非完全失联 |
| 模型/网络瞬时故障重试 | HTTP `408/429/5xx` 或连接拒绝/重置/超时 | 失败即挂起 | 递增退避重试 `3` 次（未写死秒数曲线）；prepare 命令除外 | `Executor blocked or failed`（L124） | 未量化不同错误码的恢复率；不含业务幂等校验 |
| Input 投递与内部 relay 退避 | `Stored work` 中 relay / Input delivery 失败 | 无对照 | `2s` 起步翻倍至 `60s`；单条连续失败 `3` 次才报系统问题（Input 报在 Ticket 上） | `Ticket stages`（L11）· `Stored work`（L157, L159） | 无最大重试次数或死信丢弃阈值（除 Ticket 结束/新 Assignment 清除） |
| Source 连续失败阈值与 404 丢弃 | GitHub 轮询失败与被通知 Issue/PR 持续报错 | 立即报错或 404 立即放弃 | 连续 `3` 次轮询失败报错（成功即清零）；`404` 重试，满 `1 天`丢弃（明确删除立即丢弃） | `Source failure`（L164, L166, L168） | 飞书事件消费者改为每次失败即报，口径与 GitHub 不同 |
| 出向 Channel 消息退避与放行 | 外部会话发送失败与队头阻塞上限 | 无限队头阻塞 | `5s` 起步翻倍至 `300s`；连续失败 `3` 次升为系统问题后**释放同 Ticket 同会话的后续消息** | `Channel failure`（L177, L179） | 放行后可能导致后发结果先于前发确认到达用户 |

### 3.2 原文图表与本地资产索引

- 原文 `raw/deepseek/prototype/docs/003-execution.md` 为纯 Markdown 文本，**无内嵌图片、流程图或截图资产**（`assets_count: 0`）。
- 原文包含 **2 张结构化 Markdown 表格**：
  1. `Ticket stages`（L9–L17）：回答「一个开放 Ticket 同时满足多个状态条件时，系统以什么唯一阶段与面板标签呈现？」
  2. `Execution variables`（L67–L74）：回答「prepare 命令与 Executor 分别从哪三个注册方拿到哪些不含凭据的上下文变量？」

### 3.3 重要外部链接与延伸资源

- 原文**不包含任何外部 HTTP 链接**（无论文、无第三方基准、无外部文档 URL）。
- 原文仅包含 **2 条同仓库内部相对链接**，作为前置上下文依赖：
  1. [001 Domain model](../../../raw/deepseek/prototype/docs/001-domain.md)（L3）：定义 Ticket、Assignment、Input、Report、Attention、Subscription、Trigger、Thread 等核心领域对象。
  2. [002 Authorization](../../../raw/deepseek/prototype/docs/002-authorization.md)（L3, L112）：定义 Policy、Mandate、Eval 机制，说明未读消息退回 Eval 及暂停恢复时重新校验 Mandate 的语义。

## 4. 产品与 UX 视角提炼

1. **「谁在等谁」优先于「机器在跑什么」的列表排序**：7 阶段状态机把 `Input undelivered`（系统故障阻塞人机通道）放在最顶层，其次才是 `Awaiting answer`、`Awaiting review`、`Blocked · Failed`，最后才轮到 `Queued` / `Waiting for a Trigger` / `Working`。监督面板无需让用户点进日志，一眼就能把注意力投向真正需要人接管的任务。
2. **用 `+1` 专用槽位守住「人随时插话不排队」的体验底线**：在后台并发拉满时，如果 CI 事件和新任务把人类回复挤在队列里，用户会产生「助手失联/死机」的挫败感。额外保留 1 个槽位且抢占下一空槽，是极低成本的交互可用性投资。
3. **诚实的送达与静默终止语义**：
   - 发给用户的确认消息如果因对方撤回/删帖/锁帖而无法送达，界面明确标记为 **`dropped`** 而非 `sent`，避免团队误以为「机器人已经告知客户了」。
   - 无事可做时走 `dropped` 静默收尾（不发打扰消息）；有 PR 时仅在 PR 最终关闭后向聊天渠道发**一次**结果通知（GitHub 已原生呈现），严格控制通知噪音。
   - 交接人工审阅时**不杀预览服务 Shell 作业**，让人类点开审阅链接时测试服务依然活着。
4. **Pause（暂停）必须是可预期的「半冻结」**：系统停止新派发、Eval 和外发回复，但不强杀正在跑的回合，也把进行中 Eval 的超时线往后顺延暂停时长——防止运维短暂维护后回来发现一批评估全被误判超时。
5. **隐藏在 Retry 里的 UX 陷阱**：人工点击 Retry 后，Ticket 仍保留**旧 Session 的模型与 preset**。产品界面若不提示这一点，用户在配置页切换了新模型后点击 Retry，可能会误以为已经用新模型重跑。

## 5. 工程与生产落地提炼

1. **崩溃窗口去重不能只靠「重发消息」，必须先清理待消费副本**：原文给出了一条极具实操价值的细节——如果步骤在认领消息后、写入历史前被取消或崩溃，旧 Session 内部队列里可能仍挂着持久化副本。重建 Assignment 重投之前，必须先把旧副本摘除，确保新投递是**唯一副本**；而一旦进入历史记录，则交由恢复说明提醒模型核对外部世界。
2. **先存后做（Stored work）之外，要显式设计队头阻塞（HOL）的逃生阀**：
   - 内部主会话 relay 与通知严格保序、失败卡住同类后续（保障语义顺序，代价是故障时整体延迟）；
   - 外部 Channel 按 `(Ticket, conversation)` 分片保序，**他票不受连累**，且单条连续失败 3 次升级系统问题后**主动放行后续消息**——用可接受的轻微乱序换取渠道不永久瘫痪。
3. **区分「可恢复的 404」与「永久不可达」**：工程里最常见的粗暴 bug 是把所有 HTTP `404` 当成资源删除。DS-08 明确指出 GitHub 私库丢权限也会返回 `404`，因此必须重试并在满 1 天后才停轮询、保留游标不前移；仅当 API 明确声明 deleted 时才立刻丢弃。同样，Channel 仅在 Source 明确不可投递时丢弃，Source 离线只等待。
4. **把「提示词约束」与「系统强制边界」写死在同一页文档里**：
   - 环境变量里明确不放凭据，靠 `gh` / `lark-cli` 包装器路由身份，但**直说绝对路径可绕过 `DSH_SUPERAGENT_BLOCKED_COMMANDS`**。
   - 默认不以 Agent 账号开 auto-merge，限制 `< 200` 行，推新 commit 前先撤 auto-merge，但**直说真正的强制审批只能靠 GitHub 分支保护**。
   这种「在规格里自己拆穿软防线」的写法，是防止后续团队误把 Prompt 当安全边界的关键纪律。
5. **从存储事实推导状态（Derived Hold）**：`blocked/failed` 的拒收自动 Input 规则直接从持久化的 Reports 和 Inputs 计算，而非靠内存布尔标志位维护——保证重启后不会突然对一个已失败的任务疯狂灌入 CI 回调。

## 6. 原文局限、隐含前提与未决问题

1. **宿主重启恢复仍高度依赖模型自律，缺少工具层幂等校验**：重启说明只是文本提示 Executor「先查目录、git 历史与 GitHub」，但原文未定义任何外部写入动作键（action key）、幂等凭证或写前拦截。若模型忽略提示或外部接口查不到在途写入，仍可能发生重复操作。
2. **执行环境无操作系统级隔离**：原文坦承 Worker 以运维者 OS 用户身份无审批运行命令，禁用命令可被绝对路径绕过。这意味着该原型默认运行在**单租户、可信仓库、人工可控环境**中，若直接暴露于不受信任的公开 Issue/PR 输入，提示词注入即可等价于宿主机代码执行。
3. **缺少定量观测指标与规模边界**：全文未给出单宿主最大支持 Ticket 数、Stored work 队列积压上限、SQLite/存储引擎选型、瞬时故障 3 次重试的具体秒数退避公式，也没有关于重启后「oldest Ticket first」在几十个并发 Ticket 下是否会产生启动风暴的分析。
4. **Channel 3 次失败放行后的乱序副作用未展开**：放行机制防止了队头死锁，但当确认消息延迟送达甚至在最终结果之后到达时，原文未说明产品层如何标注或抑制已过期的确认消息。
5. **人工直接写入 Executor Session 带来的并发与归属模糊**：允许人直接进 Worker Session 启动回合虽然灵活，但原文未细化「人工回合与自动 Trigger 投递同时到达」或「人工在 `blocked` 态发完消息后旧 Assignment 的状态归并」的边界条件。

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **[01-全景全书 5.3](../../../docs/01-全景全书.md#sec-5-3)（L570）**：在「进程重启后，哪件工作应该继续？」对比表中准确概括了 DS-08 的重启策略——在原 Ticket 下为运行中的尝试建立新 Assignment、恢复说明提醒执行者先查目录/Git/远端、等待/就绪/阻塞/失败无新输入通常保持原状，并正确指出「提醒核对不是执行端强制查重」。附录 L1138 登记为「重启、交付与重试（第 5 章）」。
- **[02-产品精要 4.4](../../../docs/02-产品精要.md#sec-4-4)（L216）**：在「上下文中断后，任务究竟还剩下什么」一节将 DS-08 与 MiniMax §4.1、OAI-06 并列对照，提炼出「为运行中任务安排新尝试并提示先查工作目录和远端状态」这一产品事实，回归到用户需知晓「哪些已续上、哪些无证据」的产品责任。
- **[03-工程精要 1.5](../../../docs/03-工程精要.md#sec-1-5)（L88、L91）**：在故障层对照表及正文中将 DS-08 与 DS-12、DS-19 联合引用，重申新开 Assignment 与提示词查重不等同于工具层去重保证。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

| 目标书 | 建议章节 | 具体缺失 / 写浅 / 口径待补强内容 |
| --- | --- | --- |
| `01-全景全书` | `5.3`（或第 8 章调度与监督） | 仅在重启对比表占 1 格（约 60 字），完全漏掉了 DS-08 的主体结构：① **7 阶段自上而下首条匹配状态机**；② **并发上限 `+1` 人工优先槽位**与防饥饿机制；③ **Shell（`5s`/`60s`/`30 min`/handoff 豁免）与 Subagent 不对称生命周期**；④ **PR 分支末段归属、多 PR 关闭与 `dropped` 静默终止规则**；⑤ **Prompt 软防线（auto-merge / blocked commands 非安全边界）**。 |
| `02-产品精要` | `4.4` 及第 8 章监督面板相关节 | 缺 4 个高价值产品设计模式：① 7 阶段面板标签优先级（`Input undelivered` 置顶高于 `Awaiting answer` / `Awaiting review`）；② `+1` 人工优先槽位防止后台任务饿死插话；③ **被丢弃确认消息标为 `dropped` 而非 `sent`**、PR 仅发 1 次终态通知、交接后保留预览服务进程；④ **Retry 不切换旧 Session 模型/preset** 的交互预期差，以及 Pause 时 Eval 截止时间顺延。 |
| `03-工程精要` | `1.5`（及 Outbox / 重试相关节） | ① **L88 将 DS-08 / DS-12 / DS-19 混在一行**，建议拆分标注各篇边界，避免读者把 DS-08 的 `Stored work` 概念与 DS-12 的 Outbox 或 DS-19 的 `job/settled` 混为一谈。② 缺失 DS-08 最硬的崩溃去重细节：**写入历史发生在模型调用前**（决定 read/unread），以及重试/重启重投前**先移除旧 Session 内残留副本**。③ 缺失三套不同的重试/退避与 HOL 机制对比（瞬时 `408/429/5xx` 3 次不含 prepare；relay/delivery `2s→60s` 严格保序阻塞；Channel `5s→300s` 按 `(Ticket, conversation)` 3 次后放行）。④ 缺失 **GitHub `404` 私库权限歧义重试 + 1 天丢弃且保留游标** 与 Channel 永久丢弃判定边界。⑤ 未收录原文「禁用命令可被绝对路径绕过、auto-merge 提示非分支保护」的工程警示。 |

## 8. 互动学习素材雏形

### 反例场景：「切了新模型又点重试，怎么还是错发了两条？」

某团队接入原型后，一张正在发飞书确认消息的 Ticket 在发出后、记回执前遇宿主重启；工程师随后切换默认模型，又因旧私库临时丢权限报 `404` 而将其改为「立即删除并推进游标」。结果连发三起事故：
1. 重启后模型没查飞书就重发确认消息；
2. 对 `failed` Ticket 点 `Retry` 误以为切了新模型，实则沿用旧 Session 模型；
3. 两小时后权限恢复，但游标已前移，期间评审评论彻底漏收。

**教训**：恢复说明不是幂等锁；`Retry` 复用旧 Session；GitHub `404` 含权限丢失语义，不能直接当删除并前移游标。

### 证据判断题

> **题干**：根据 `003-execution.md`，以下关于「交接给人工审阅（handoff）与后台作业」及「出向 Channel 消息失败」的说法，哪一项**准确**？
> - **A.** 当 Executor 上报 `ready`（伴随 PR）并交接给人工时，所有后台 Shell 作业和子代理都会在 30 分钟后被强制终止。
> - **B.** 如果某 Ticket 发往飞书某会话的第 1 条确认消息连续失败 3 次并显示为系统问题，该 Ticket 发往该会话的第 2 条最终结果消息仍会被无限阻塞，直到第 1 条成功或被撤回。
> - **C.** 如果某 Ticket 的 `Delivery requirements` 提示词中明确禁止执行 `rm` 并要求 auto-merge `< 200` 行，宿主就会在 OS 层拦截 `/bin/rm` 并在 GitHub 服务端拒绝超过 200 行的合并。
> - **D.** 交接给人工后子代理会停止，而 Shell 作业可继续运行至 Assignment 结束、不占 worker 槽位且豁免 30 分钟上限；其完成时不会唤醒 Executor。

**答案与解析**：**D 正确。**
- **A 错**：交接给人工时子代理**立即停止**，而 Shell 作业（如供人审阅的预览服务）**豁免 30 分钟上限**，可持续运行到 Assignment 结束。
- **B 错**：按 `Channel failure` 规则，当队头消息**连续失败 3 次**并升级为系统问题后，同 Ticket 同会话的后续消息会**解除等待**（不再被无限卡住）。
- **C 错**：原文两处明确声明软防线边界——Worker 可用绝对路径执行禁用命令；auto-merge 指令只约束 Agent，不约束 GitHub 合并规则。
- **D 对**：逐字对应 `Background work and worker slots` 第 4 段（L39）。

### 可动手小练习（15 分钟）

用 50 行 Python 实现 `compute_stage(ticket)` 与 Channel 队头放行队列：
1. 构造同时满足 `Input 投递失败`、`ready`、`Attention` 的 Ticket，验证严格按 7 行首条匹配返回 `person / delivery`。
2. 模拟 `(ticket_A, chat_1)` 队头失败 1/2/3 次：前 2 次阻塞同票第 2 条，第 3 次后放行，且 `(ticket_B, chat_1)` 不受影响。
3. 模拟飞书「消息已撤回」，断言状态记为 `dropped` 而非 `sent` 且不再重入队。

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

以 2026 年底回看，`DS-08` 作为原型执行规格（`dsh-superagent-prototype`），在三大跨厂收敛不变量上依然成立：

1. **三元解耦底线**：将落库事实（`Stored work`、Ticket、Report）与执行回合（Assignment/Session）分离，崩溃恢复靠持久化状态而非对话摘要猜测——与 [Anth-11](../anthropic/Anth-11-managed-agents.md)（Session/Harness/Sandbox 解耦）、[OAI-06](../openai/OAI-06-codex-orchestration-symphony.md)（工单真相源+对账）及 [Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md)（工作区与计算分离）同构。
2. **人先于机的注意力契约**：7 阶段自上而下首条匹配状态机（`person / delivery` 置顶，`Awaiting` / `Blocked` 高于 `working`）与 `+1` 人工优先槽位，直接突破人盯 3–5 会话上限，迁移到云端 microVM 依然不可替代。
3. **诚实故障语义与软防线明示**：区分可恢复的 GitHub `404`（留游标 1 天）与删除、不可达确认消息标 `dropped` 而非 `sent`、连续失败 3 次放行防队头死锁，并明写 Prompt 软约束非硬安全边界——契合「机械化护栏取代文字祈祷」。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
| --- | --- | --- | --- |
| 宿主重启靠提示词提醒「先查目录、Git 与 GitHub」 | 单租户可信仓、动作量低、外部写可事后读回 | **已收窄**：提醒核对非强制幂等锁；高并发外发与 PR 写入须叠存储唯一 ID（`outbox`）或工具动作键 | [DS-12](../deepseek/DS-12-proto-007-architecture.md) · [Anth-11](../anthropic/Anth-11-managed-agents.md) |
| 以运维者 OS 账号运行、靠禁用命令与包装器防误操作 | 原型期小团队托管、仅接可信仓输入 | **已被否定**：绝对路径可绕过垫片，遇公开 Issue/PR 等价宿主机执行；生产须切独立 OS 账号、容器或 microVM | [DS-11](../deepseek/DS-11-proto-006-deployment.md) · [Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |
| SQLite `Stored work` 与 `oldest Ticket first` 顺序恢复 | 十余票以内规模，未披露并发与写锁上限 | **待重测**：数十票同时重启易发启动风暴；扩展前须压测槽位、背压或无库外置对账 | [OAI-06](../openai/OAI-06-codex-orchestration-symphony.md) · [Anth-20](../anthropic/Anth-20-redesigning-source-control.md) |
| `5s` 转后台、`30 min` 上限与 Retry 沿用旧模型 | 2026 年秋中等推理速度模型 | **需重测**：`V4.1-Flash-1214` 已将部分编码压至 `0.24 h` 级，超时与 Retry 提示须按新模型曲线重调 | [DS-04](../deepseek/DS-04-deepseek-v4.1-flash-1214.md) · [Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| Channel 连续失败 3 次后直接放行后续消息 | 轻微乱序可由人类靠上下文消化 | **边界待补**：延迟确认晚于结果到达时缺过期抑制或版本号，高频协作易误读 | [DS-12](../deepseek/DS-12-proto-007-architecture.md) · [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
| --- | --- | --- | --- |
| [Anth-11 · 托管 Agent 如何扩展与恢复](../anthropic/Anth-11-managed-agents.md) | Anthropic · 2026-04-08 | **共识升级**：均主张状态外置；`Anth-11` 把 Session 抽离出容器与 Harness（`p50 TTFT -~60%`、`p95 >90%`） | 单机守护选 `DS-08` 落库状态机；多租户 SaaS 选三元虚拟化 |
| [OAI-06 · Symphony 如何按工单调度 Codex](../openai/OAI-06-codex-orchestration-symphony.md) | OpenAI · 2026-04-06 | **架构分歧**：同按工单调度，但 `OAI-06` **无持久化库**（靠 Linear 真相源+内存对账），`DS-08` 用本地 SQLite | 强依赖外部看板且可重跑选无库守护；多渠道回执聚合选本地持久化 |
| [Goog-06 · Agent Compute Engine 的算力设计](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) | Google Cloud · 2026-10-23 | **安全反例**：`DS-08` 无 OS 隔离；`Goog-06` 假设 guest root 失守，靠 IPU、microVM 与 `virtio-vsock` 零秘密换票 | 原型先明示软防线；接外部不可信输入必上沙盒与凭据代理 |
| [DS-12 · 原型 007 · 系统架构与消息投递](../deepseek/DS-12-proto-007-architecture.md) | DeepSeek · 2026-10-31 | **同源实现**：把 `DS-08` 规则落成 SQLite 9 表、`effect`/`outbox` 事务与 6 类并发队列 | 复用 `DS-08` 语义时必同步读 `DS-12` |
| [Anth-26 · 如何让 Agent 自动化任务可靠运行](../anthropic/Anth-26-building-effective-agent-automations.md) | Anthropic · 2026-10-08 | **运维共识**：聚焦无人值守退避、暂停与低噪音终态通知 | 结合 `dropped` 静默收尾与 PR 单次终态通知防告警疲劳 |

> 本厂全史详见 [DeepSeek 体系纵深报告](../../vendors/04-DeepSeek-体系纵深与全栈演进.md)；跨厂坐标详见 [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

#### Pass-1 四条待复核问题解答

1. **`DS-06`/`DS-07`/`DS-12` 对照**：[DS-12](../deepseek/DS-12-proto-007-architecture.md) 将 `Stored work` 落成 SQLite（`SCHEMA_VERSION = 11`）的 **`effect`** 表（按 `kind`/`key` 唯一，`Later` 不计失败，含 6 类队列）与永久保留防重入的 **`outbox`** 表（`pending`/`sent`/`dropped`），靠 `afterCommit` 防回滚误取消；仍留 8 处飞书/GitHub 耦合债，「主会话不读代码」仍是提示词纪律。
2. **`DS-19` 层级关系**：`DS-05`–`13` 为研究原型，[DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) 为 DSH 运行时实现参考（`9e7a0955`），聚焦 `job/settled` 晚于 `turn/end` 与冷恢复并发去重，**未**给 `DS-08` 外部写补通用工具层幂等键。
3. **升级 microVM 后仍不可替代的原语**：硬件隔离（[Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md)、[Anth-11](../anthropic/Anth-11-managed-agents.md)）接管了逃逸与凭据，但替代不了 7 阶段人先于机状态机、`+1` 人工槽位、Channel 3 次放行、`dropped` 语义与 `404` 留游标 1 天。
4. **`DS-04`/`DS-11` 隔离核对**：[DS-11](../deepseek/DS-11-proto-006-deployment.md) 默认仍以 `danger-full-access` 在操作者 OS 账号跑，仅建议自建账号，本地 API（`127.0.0.1`）仍无防同机 Worker 鉴权；[DS-04](../deepseek/DS-04-deepseek-v4.1-flash-1214.md) 未披露 CUA 权限与外传确认边界。内核级隔离另见 `DS-18`（DSec）与 `DS-19` 复盘 `0004`（Landlock fail-closed，提示 stderr 仍属带内可伪造）。

#### 升级后「一全两精」落位

- **01-全景全书**：[5.3](../../../docs/01-全景全书.md#sec-5-3) · **02-产品精要**：[4.4](../../../docs/02-产品精要.md#sec-4-4) · **03-工程精要**：[1.5](../../../docs/03-工程精要.md#sec-1-5)

#### 互动学习网站模块点子

- **模块名**：`Ticket 故障注入与队头放行沙盘`
- **用户操作**：在 `2+1` 并发看板中切换注入「Input 投递失败」「飞书撤回」「第 1 条连挂 3 次」「GitHub `404` 推进/保留游标」「Retry 前切全局模型」，单步观察队列与标签。
- **认知反转**：`Input undelivered` 抢占 `ready` 置顶；第 3 次失败放行且他票不受累；推进游标后恢复权限仍漏收评论，Retry 竟仍跑旧模型——一次打破「重试=换新、404=删除、提示词=安全锁」三大误区。
