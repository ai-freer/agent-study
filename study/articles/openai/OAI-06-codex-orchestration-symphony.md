---
id: "OAI-06"
vendor: "OpenAI"
title_zh: "Symphony 如何按工单调度 Codex"
title_en: "An open-source spec for Codex orchestration: Symphony"
published_at: "2026-04-06"
era: "E3 (2026.02–2026.06)"
kind: "engineering"
domains:
  - "D1-编排与控制流"
  - "D5-长程框架与运行时"
  - "D8-规模并发与无人值守"
  - "D9-效率与注意力经济学"
official_url: "https://openai.com/index/open-source-codex-orchestration-symphony/"
raw_path: "raw/openai/oai-06-codex-orchestration-symphony.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# OAI-06 · Symphony 如何按工单调度 Codex

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | Symphony 如何按工单调度 Codex |
| 英文原题 | An open-source spec for Codex orchestration: Symphony |
| 厂商与作者 | OpenAI · Alex Kotliarskyi, Victor Zhu, Zach Brock |
| 发布日期与代际 | 2026-04-06（档案元数据口径）· E3 (2026.02–2026.06)；*注：采集正文抬头标注 `April 27, 2026`，文末另引用 `as of April 23` 的社区数据，疑为初发后更新页* |
| 资料类型 | `engineering`（工程博文 + 内嵌完整语言无关服务规范 `SPEC.md` Draft v1） |
| 架构域 | `D1-编排与控制流` · `D5-长程框架与运行时` · `D8-规模并发与无人值守` · `D9-效率与注意力经济学` |
| 官方原文外链 | https://openai.com/index/open-source-codex-orchestration-symphony/ |
| 本地原文链接 | [原文](../../../raw/openai/oai-06-codex-orchestration-symphony.md)（1,514 行，65,382 B） |
| 本地附件 / 图表 | 无本地图片附件（`assets_count: 0`；全文以散文 + 完整 Markdown 规范 `SPEC.md` 组成） |
| 现行三书映射 | [01-全景全书](../../../docs/01-全景全书.md) `§0.2 / §1.4 / §4.4 / §5.3 / §8.3 / §8.5` · [02-产品精要](../../../docs/02-产品精要.md) `§3.4 / §4.1 / §4.4 / §5.1 / §8.3 / §9.1` · [03-工程精要](../../../docs/03-工程精要.md) `§1.5 / §4.1 / §4.3` |

---

## 1. 30 秒导读与问题语境

六个月前，本文作者团队在开发一个内部效率工具时做过一个「零手写代码」决定——仓库里的每一行代码都必须由 Codex 生成（前情见 OpenAI 此前发布的 Harness Engineering 博文）。工程流程重构跑通之后，团队很快撞上了**下一层系统瓶颈：人类注意力与上下文切换（context switching）**。

无论是 Web 端还是 CLI，编码 Agent 本质上仍是**交互式工具**。随着任务量放大，工程师同时打开多个 Codex 会话，分配、审阅、纠偏、等待……实践上大多数人**舒服管理 3–5 个并发会话就已经见顶**。再往上，生产力不升反降：记不清哪个终端在做什么、不断切窗口把跑偏的 Agent 拉回正轨、调试中途卡死的长任务。作者打了一个精准的比方：**团队像造出了一群能力极强的初级工程师，然后让人类工程师专门去做微管理**。

Symphony 的核心视角转换非常简单：**不要再围绕「会话（sessions）」和「合并 PR（merged PRs）」优化系统，因为它们只是手段；软件研发真正的组织单位是交付物（issues / tasks / tickets / milestones）**。于是团队把项目管理看板 Linear 变成了编码 Agent 的控制平面，核心不变量浓缩成一句话：

> **对于每一项处于打开状态的任务，保证都有一个 Agent 在其独立工作区里持续运行。**

文章同时完整内嵌了开源仓库 `openai/symphony` 中的 **`SPEC.md`（Draft v1，语言无关服务规范）**，把这一理念落成一套极简、可移植、无需持久化数据库的守护进程规范。全文的价值不止于「又一个多 Agent 调度器」，而在于它同时回答了三个层面的问题：
1. **组织与控制面层**：工单状态如何驱动调度、阻塞依赖、自动重试与停跑对账；
2. **协议与契约层**：仓库内 `WORKFLOW.md` 如何承载策略与参数，以及 Codex App Server 如何通过 JSON-RPC + 动态工具替代 `tmux` 与 MCP；
3. **认知演进教训**：为什么团队最终放弃了把 Agent 当作「死板状态机节点」，转向**给目标（objectives）+ 工具 + 上下文，让模型自行推理推进**。

---

## 2. 原文核心架构与机制拆解

### 2.1 三代演进与系统总览

原文披露了 Symphony 的三步演化路径：
- **v1**：一个运行在 `tmux` 里的 Codex 会话，轮询 Linear 并为新任务派生子代理——「能跑，但不够可靠」；
- **v2**：驻留在主项目仓库内部，直接接入团队此前建好的 Harness（技能、测试、文档与观测能力）；
- **v3（开源形态）**：剥离特定仓库与 Linear MCP 依赖，抽象为独立的 **`SPEC.md`**，并用 **Elixir** 写出参考实现（原因直白：「当代码几乎免费时，终于可以按语言强项选型，比如 Elixir 的并发与监督原语」）。

`SPEC.md`（§3）将服务拆为 **8 个主组件**与 **6 个抽象层**，以便跨语言移植：

```mermaid
flowchart LR
    subgraph Repo["仓库契约 (Policy & Config Layer)"]
        WF["WORKFLOW.md (YAML Front Matter + Liquid 模板)"]
        WL["Workflow Loader"]
        CF["Config Layer (Typed Getters + $VAR 解析)"]
        WF --> WL --> CF
    end

    subgraph Tracker["集成层 (Integration Layer)"]
        LN["Linear GraphQL API (只读查询 + 可选工具透传)"]
        TC["Issue Tracker Client (Normalization)"]
        LN <--> TC
    end

    subgraph Core["协调层 (Coordination Layer)"]
        OR["Orchestrator (单权威内存态 + Poll Tick)"]
    end

    subgraph Exec["执行层 (Execution Layer)"]
        WM["Workspace Manager (每工单独立目录 + 4 钩子)"]
        AR["Agent Runner (Codex App Server 子进程)"]
        CX["codex app-server (JSON-RPC over stdio)"]
        WM --> AR <--> CX
    end

    subgraph Obs["可观测层 (Observability Layer)"]
        LG["Structured Logs (key=value)"]
        SS["Status Surface (可选快照/终端/HTTP)"]
    end

    CF --> OR
    TC --> OR
    OR --> AR
    AR -. "事件流 / Token / 限流" .-> OR
    CX -. "可选动态工具: linear_graphql (凭据不出宿主)" .-> LN
    OR --> LG
    OR --> SS
```

**六个抽象层的职责切分**（SPEC §3.2）：
1. **Policy Layer（仓库定义）**：`WORKFLOW.md` 的 Markdown 正文，写明团队的工单处理、验证与交接规则；
2. **Configuration Layer（类型化配置）**：解析 front matter、默认值、环境变量间接引用与路径归一化；
3. **Coordination Layer（编排器）**：轮询循环、准入判断、并发上限、重试退避与活跃运行对账；
4. **Execution Layer（执行层）**：文件系统工作区生命周期、钩子脚本与编码 Agent 协议；
5. **Integration Layer（集成层）**：Linear GraphQL 调用与字段归一化；
6. **Observability Layer（可观测层）**：结构化日志与可选状态面（纯只读投影，**不得作为正确性依赖**）。

### 2.2 一条关键架构边界：只读调度器 vs Agent 自写工单

SPEC §1 与 §11.5 反复强调一条容易被误读的边界：
- **Symphony 本身是调度器、运行器与看板读取器（scheduler/runner and tracker reader），不要求内置一等公民级别的工单写入 API。**
- 工单状态流转、评论、关联 PR、附演示视频等**写操作，均由编码 Agent 借助工作流与运行时提供的工具完成**。
- 即便实现了可选客户端动态工具 `linear_graphql`，它也**属于 Agent 工具链，而非 Orchestrator 业务逻辑**。
- 一次成功的运行可以停在工作流定义的**交接态（例如 `Human Review`）**，而不必直达终态 `Done`。

### 2.3 目标、非目标与核心领域模型（SPEC §2 & §4）

**设计目标（§2.1）**：固定节奏轮询与有界并发派发；单一权威内存编排态；确定性且跨运行复用的每工单工作区；工单不再满足条件时中止活跃运行；指数退避恢复瞬时故障；从仓库 `WORKFLOW.md` 加载策略；至少输出结构化日志；**无需持久化数据库即可支持重启恢复**。

**明确非目标（§2.2）**：不做富 Web UI 或多租户控制面；不规定具体仪表盘实现；不做通用工作流引擎或分布式作业调度器；不内置工单/PR/评论编辑业务逻辑；**不强制要求超出宿主 OS 与编码 Agent 自身能力的强沙盒或单一默认审批姿态**（要求各实现自行显式文档化信任与安全姿态）。

**8 个核心领域实体与归一化规则（§4）**：

| 实体 | 关键字段与语义 |
|---|---|
| `Issue` | `id`（内部稳定 ID）、`identifier`（人类可读键如 `ABC-123`）、`title`、`description`、`priority`（整数，越小越优先）、`state`、`branch_name`、`url`、`labels`（统一小写）、`blocked_by`（含 `id`/`identifier`/`state`）、`created_at`、`updated_at` |
| `WorkflowDefinition` | `config`（YAML front matter 根对象，不嵌套在 `config` 键下）+ `prompt_template`（trim 后的 Markdown 正文） |
| `ServiceConfig` | 合并环境变量与默认值后的类型化视图 |
| `Workspace` | `path`、`workspace_key`（非 `[A-Za-z0-9._-]` 字符替换为 `_`）、`created_now`（门控 `after_create` 钩子） |
| `RunAttempt` | `issue_id`、`issue_identifier`、`attempt`（首跑 `null`，重试/续跑 `>=1`）、`workspace_path`、`started_at`、`status`、`error` |
| `LiveSession` | `session_id`（`<thread_id>-<turn_id>`）、`codex_app_server_pid`、最近事件/时间戳/摘要、累计 Token 与 `last_reported_*_tokens`、`turn_count` |
| `RetryEntry` | `issue_id`、`identifier`、`attempt`（1-based）、`due_at_ms`（单调时钟）、`timer_handle`、`error` |
| `OrchestratorRuntimeState` | 单权威内存态：`poll_interval_ms`、`max_concurrent_agents`、`running`、`claimed`（预留/运行/重试中集合）、`retry_attempts`、`completed`（**仅用于记账，不参与派发门控**）、`codex_totals`、`codex_rate_limits` |

### 2.4 仓库契约 `WORKFLOW.md` 与配置校验语义（SPEC §5 & §6）

`WORKFLOW.md` 把团队原本口头相传、隐式执行的研发流程（建分支、标 In Progress、提 PR、转 Review、附视频、甚至完成后附自检反思）版本化放进仓库。若文件从 `---` 开始，则 front matter 必须解析为 YAML map（未知顶层键应忽略以利前向兼容，如扩展键 `server` / `worker`），正文为 **严格模式 Liquid 兼容模板**（未知变量或未知过滤器**必须**报错失败）。模板输入只有 `issue` 和 `attempt` 两个对象；正文为空时允许回退极简默认提示词，但文件读取或 YAML 解析错误**禁止**静默回退。

**配置优先级（§6.1）**：启动路径显式指定 > 当前目录 `WORKFLOW.md` → YAML front matter → `$VAR_NAME` 环境变量间接解析 → 内置默认值。路径字段支持 `~` 与 `$VAR` 展开，但**不得改写 URI 或任意 shell 命令串**。

**动态热重载（§6.2，强制要求）**：监听 `WORKFLOW.md` 并在派发前做防御性重载，无需重启即可生效新轮询间隔、并发上限、活跃/终态集合、Codex 设置、工作区路径/钩子和后续运行模板（不要求重启已在途会话；监听端口等扩展资源变更可要求重启）。**关键稳健性**：重载失败时**不得崩溃**，保持上一次已知良好的有效配置运行并输出运维可见错误。

**预检校验与错误分级（§5.5 & §6.3）**：
- 启动校验失败：直接启动失败并报错；
- 每轮 Tick 派发前校验失败：**跳过本轮派发，但仍保持活跃运行对账（reconciliation）照常执行**；
- 校验项：文件可读可解析、`tracker.kind` 受支持、`tracker.api_key`（经 `$` 解析后）非空、`tracker.project_slug` 存在、`codex.command` 非空。
- 错误类影响范围：`missing_workflow_file`、`workflow_parse_error`、`workflow_front_matter_not_a_map` 阻断全部新派发；`template_parse_error` 与 `template_render_error` 仅使受影响的当次运行尝试失败。

**核心配置速查表（SPEC §5.3 & §6.4）**：

| 配置项 | 默认值 | 备注与热重载行为 |
|---|---|---|
| `tracker.kind` | 必填（当前 `linear`） | 仅支持 `linear`，其他值预检拦截 |
| `tracker.endpoint` | `https://api.linear.app/graphql` | Linear GraphQL 端点 |
| `tracker.api_key` | 推荐 `$LINEAR_API_KEY` | 支持字面量或 `$VAR`；空串视为缺失 |
| `tracker.project_slug` | Linear 下必填 | 映射至 Linear 项目 `slugId` |
| `tracker.active_states` | `["Todo", "In Progress"]` | 归一化小写比对 |
| `tracker.terminal_states` | `["Closed", "Cancelled", "Canceled", "Duplicate", "Done"]` | 含英美两种 canceled 拼写 |
| `polling.interval_ms` | `30000` | 动态影响后续 Tick 间隔 |
| `workspace.root` | `<system-temp>/symphony_workspaces` | 含分隔符路径与 `~` 会展开；裸相对名保留 |
| `hooks.timeout_ms` | `60000` | 非正值回退默认；覆盖 4 个钩子 |
| `agent.max_concurrent_agents` | `10` | 全局并发上限，动态生效 |
| `agent.max_turns` | `20` | 单次 worker 生命周期内同线程最大连续回合（见 §6.4、§7.1） |
| `agent.max_retry_backoff_ms` | `300000`（5 分钟） | 失败重试退避封顶 |
| `agent.max_concurrent_agents_by_state` | `{}` | 键归一化小写；无效项忽略 |
| `codex.command` | `codex app-server` | 通过 `bash -lc` 在工作区启动 |
| `codex.approval_policy` / `thread_sandbox` / `turn_sandbox_policy` | 实现自定（透传） | 规范不硬编码枚举，建议跑 `codex app-server generate-json-schema` 核对 |
| `codex.turn_timeout_ms` | `3600000`（1 小时） | 单回合流总超时 |
| `codex.read_timeout_ms` | `5000` | 启动与同步请求响应超时 |
| `codex.stall_timeout_ms` | `300000`（5 分钟） | `<= 0` 时完全关闭卡死检测 |
| `worker.ssh_hosts` / `max_concurrent_agents_per_host` | 可选扩展 | 未设则本地运行；设定后按 SSH 宿主限流 |
| `server.port` | 可选扩展 | `0` 可绑定临时本地端口；CLI `--port` 覆盖 |

### 2.5 双层状态机：编排认领态与运行尝试生命周期（SPEC §7）

规范刻意将**编排器内部认领态**与 **Linear 看板态**（`Todo` / `In Progress` 等）分开，仅允许 Orchestrator 单权威变更内部态：

```mermaid
stateDiagram-v2
    [*] --> Unclaimed
    Unclaimed --> Claimed: "Poll Tick 选中合格工单"
    state Claimed {
        [*] --> Running
        Running --> RetryQueued: "正常退出 (1s 续跑复核) / 异常退出或 Stall (指数退避)"
        RetryQueued --> Running: "Retry Timer 到期且仍合格+有槽位"
        RetryQueued --> RetryQueued: "仍合格但无槽位 (requeue)"
    }
    Claimed --> Released: "工单变为终态 / 非活跃 / 失踪 / 重试不再合格"
    Released --> Unclaimed: "下次轮询若重新满足准入条件"
```

单次 **`RunAttempt` 生命周期包含 11 个阶段**：`PreparingWorkspace` → `BuildingPrompt` → `LaunchingAgentProcess` → `InitializingSession` → `StreamingTurn` → `Finishing` → 终结原因（区分日志与重试策略）：`Succeeded`、`Failed`、`TimedOut`、`Stalled`、`CanceledByReconciliation`。

**同线程多轮续跑（in-process continuation）是极为精妙的设计（§7.1）**：
- 一次 `turn/completed` 后 Worker **不急着退出进程**，而是重查工单状态；
- 若工单仍处于 `active_states`，就在**同一个存活的 `thread_id` 与工作区**上发起下一轮 `turn/start`（上限 `agent.max_turns`）；
- **首轮发送完整渲染后的任务 prompt；后续续跑回合只发送简短 continuation guidance，绝不重发已存在于线程历史中的完整任务 prompt**；
- 当 Worker 正常退出（或耗尽 `max_turns`）后，Orchestrator 仍安排一次**约 1,000 ms 的短续跑重试（attempt=1）**，以复核工单是否依然活跃、是否需要新会话接力。

### 2.6 轮询调度、三层并发、指数退避与两段式对账（SPEC §8）

启动时依次执行：配置校验 → **启动终端态工作区清理**（拉取终态工单并删除对应遗留目录；拉取失败仅记警告继续启动）→ 立即触发首次 Tick → 按 `polling.interval_ms` 周期运行。

**每个 Tick 严格执行 6 步**：
1. 对账活跃运行（**即使配置校验失败也要先执行！**）；
2. 派发前预检校验；
3. 拉取活跃态候选工单；
4. 按稳定顺序排序：`priority` 升序（1..4 优先，`null`/未知垫底）→ `created_at` 最早优先 → `identifier` 字典序破平；
5. 在有空闲槽位时逐个派发合格工单；
6. 通知可观测/状态消费方。

**候选工单准入 7 条件（§8.2）**：具备 `id`/`identifier`/`title`/`state`；处于 `active_states` 且不在 `terminal_states`；不在 `running` 中；不在 `claimed` 中；有全局槽位；有分状态槽位；**`Todo` 阻塞规则通过——若状态为 `Todo`，则任意 `blocked_by` 关联处于非终态时禁止派发**。（注意：仅明确对 `Todo` 状态施加阻塞检查。）

**三层并发控制（§8.3）**：全局可用槽位 `max(max_concurrent_agents - running_count, 0)`；按归一化状态查 `max_concurrent_agents_by_state[state]`（未配置回退全局）；可选 SSH 扩展按 `worker.max_concurrent_agents_per_host` 限流。

**重试退避公式（§8.4）**：
- 正常退出后的续跑检查：固定延迟 `1000 ms`；
- 异常/失败驱动的重试：`delay = min(10000 * 2^(attempt - 1), agent.max_retry_backoff_ms)`（默认封顶 `300000 ms` / 5 分钟）。
- 重试定时器触发后只查活跃候选列表：找不到或不再活跃 → 释放认领；仍合格但无槽位 → 以 `no available orchestrator slots` 重新入队。

**活跃运行两段式对账（§8.5，每 Tick 必跑）**：
- **Part A · 卡死检测（Stall Detection）**：若 `stall_timeout_ms > 0`，计算当前时间距 `last_codex_timestamp`（若尚未收到事件则取 `started_at`）的 `elapsed_ms`；超时则杀进程并入队重试。
- **Part B · 看板状态刷新**：拉取所有活跃运行工单的最新状态：
  - 变为 **terminal**：中止 Worker 并**清理工作区**；
  - 仍为 **active**：更新内存中的工单快照；
  - **既非 active 也非 terminal**（如 `Human Review` / `Paused`）：中止 Worker，但**不清理工作区**；
  - **刷新请求失败**：**保持所有 Worker 继续运行**，等下一个 Tick 再试。

### 2.7 工作区管理、钩子失败语义与三条安全不变量（SPEC §9）

每个工单映射至 `<workspace.root>/<sanitized_issue_identifier>`，**跨运行复用且成功完成后不自动删除**（仅在启动清理或对账发现工单进入终态时删除）。规范不假设具体 VCS（如 Git），克隆/同步/依赖安装通过 4 个生命周期钩子完成（POSIX 下经 `sh -lc` 或 `bash -lc` 在工作区内执行，默认超时 `60000 ms`）：

| 钩子 | 触发时机 | 失败 / 超时语义 |
|---|---|---|
| `after_create` | 仅当目录本次新建（`created_now=true`） | **致命**——中止工作区创建（可清理半成品目录） |
| `before_run` | 每次尝试启动 Agent 前 | **致命**——中止当次运行尝试（复用目录不做破坏性重置） |
| `after_run` | 每次尝试结束后（无论成功/失败/超时/取消） | **记录日志并忽略** |
| `before_remove` | 删除已存在工作区目录前 | **记录日志并忽略，继续删除** |

**三条移植安全不变量（§9.5，规范称为「最重要的可移植约束」）**：
1. 仅在每工单工作区路径内运行编码 Agent：启动前强制校验 `cwd == workspace_path`；
2. 工作区路径必须留在 `workspace_root` 内：双路径转为绝对路径后强制校验前缀关系，拒绝目录穿越；
3. `workspace_key` 经白名单字符清洗（仅保留 `[A-Za-z0-9._-]`，其余替换为 `_`）。

### 2.8 Agent Runner 协议：Codex App Server 与凭据隔离（SPEC §10）

这是 Symphony 替代 `tmux` 与 MCP 的核心技术底座。`codex app-server` 是 Codex 内置的无头程序化模式，通过**子进程 stdio 上的行分隔 JSON-RPC 消息**通信（stdout 专走协议帧，单行缓冲建议上限 **10 MB**；stderr 仅作诊断日志，**绝不参与 JSON 解析**）。

```mermaid
sequenceDiagram
    participant OR as "Orchestrator"
    participant AR as "Agent Runner (Client)"
    participant CX as "codex app-server (stdio)"
    participant LN as "Linear GraphQL API"

    OR->>AR: "派发工单 (workspace + prompt_template + attempt)"
    AR->>CX: "1. initialize (clientInfo, capabilities)"
    CX-->>AR: "initialize result (read_timeout_ms)"
    AR->>CX: "2. initialized (notification)"
    AR->>CX: "3. thread/start (approvalPolicy, sandbox, cwd, 动态工具声明)"
    CX-->>AR: "result.thread.id"
    AR->>CX: "4. turn/start (threadId, 完整渲染 Prompt, title)"
    CX-->>AR: "result.turn.id -> session_id"
    Note over AR,CX: "流式执行回合 (turn_timeout_ms)"
    CX-->>AR: "item/tool/call: linear_graphql (query, variables)"
    AR->>LN: "携带宿主 LINEAR_API_KEY 代发单次 GraphQL"
    LN-->>AR: "GraphQL 响应 (无原始 Token 泄露给容器)"
    AR-->>CX: "结构化工具结果 (top-level errors -> success=false 保留 body)"
    CX-->>AR: "turn/completed"
    AR->>LN: "复核工单状态是否仍 active"
    AR->>CX: "同 threadId 续跑 turn/start (仅发 continuation guidance)"
    AR-->>OR: "上报 12 类结构化事件 / 绝对 Token 计数 / 限流快照"
```

**关键防挂起与安全策略（§10.4–10.6）**：
- **12 类上行事件**：`session_started`、`startup_failed`、`turn_completed`、`turn_failed`、`turn_cancelled`、`turn_ended_with_error`、`turn_input_required`、`approval_auto_approved`、`unsupported_tool_call`、`notification`、`other_message`、`malformed`。
- **防永久卡死原则**：审批请求与用户输入请求**绝不能让运行无限期挂起**。文中给出的**高信任示例策略**：自动批准命令执行与文件修改审批；**遇 `item/tool/requestUserInput` 立即作为硬失败终止尝试**。
- **未支持动态工具调用**：收到未实现的 `item/tool/call` 时返回 `{success: false, error: "unsupported_tool_call"}` 并**继续会话**，防止流程卡死。
- **`linear_graphql` 动态工具契约**：仅在 `tracker.kind == "linear"` 且认证有效时启用；单次调用只允许**恰好一个 GraphQL 操作**（拒绝多操作文档，不支持 `operationName` 选择）；复用宿主配置鉴权，**避免将 Linear Access Token 暴露给子代理或容器**；顶层出现 `errors` 时返回 `success=false` 但**保留响应体**供模型调试。
- **9 类归一化错误码**：`codex_not_found`、`invalid_workspace_cwd`、`response_timeout`、`turn_timeout`、`port_exit`、`response_error`、`turn_failed`、`turn_cancelled`、`turn_input_required`。

### 2.9 Linear 集成契约与 Token 记账规则（SPEC §11 & §13）

- **3 个必需只读操作**：`fetch_candidate_issues()`（分页默认每页 `50`，网络超时 `30000 ms`，按 `project: { slugId: { eq: $projectSlug } }` 过滤）、`fetch_issues_by_states(state_names)`（启动清理）、`fetch_issue_states_by_ids(issue_ids)`（变量类型 `[ID!]`，用于活跃对账）。`blocked_by` 从 `blocks` 的反向关系派生。
- **8 类错误码**：`unsupported_tracker_kind`、`missing_tracker_api_key`、`missing_tracker_project_slug`、`linear_api_request`、`linear_api_status`、`linear_graphql_errors`、`linear_unknown_payload`、`linear_missing_end_cursor`（分页完整性错误）。
- **容错降级矩阵**：候选拉取失败 → 跳过本轮派发；状态刷新失败 → 保留活跃 Worker；启动终态清理失败 → 警告并继续启动。
- **可观测与防双倍 Token 计费规则（§13.1–13.6）**：日志须含 `issue_id`、`issue_identifier`（会话级另含 `session_id`），采用 `key=value`；支持多 Sink 且单 Sink 故障不拖垮主服务；**Token 统计必须优先采信绝对线程累计值（如 `thread/tokenUsage/updated`、`total_token_usage`），忽略增量型载荷（如 `last_token_usage`），并通过与 `last_reported_*` 做差避免重复累加**；通用 `usage` map 除非事件类型明确定义为累计值，否则不得直接累加。总运行时长报告 = 已结束会话累计时长 + 活跃会话当前已运行时间（无需后台定时器每秒 tick）。可选的人类可读事件摘要**严格限定为可观测用途，Orchestrator 逻辑绝不能依赖这些字符串**。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **方法论声明**：本文为工程实践复盘与开放服务规范（`SPEC.md`），**不包含受控 A/B 对照实验、正式 Benchmark 或成本/Token 账本**。下表忠实列出文中出现的全部量化数字与定性工程证据及其边界。

| 实验 / 案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 交互式会话注意力上限 | OpenAI 内部工程师同时管理多个 Codex 交互会话（Web/CLI） | 单人日常并行工作 | 大多数工程师舒适管理上限约 **3–5 个**并发会话，超过后切换成本显著拖累效率 | `L52` | 团队实践观察，无样本量、任务复杂度分层或计时实验 |
| 内部团队 PR 落地量变化 | OpenAI **部分团队（some teams）**启用 Symphony 后的前 **3 周** | 启用前的落地 PR 数（具体数值未披露） | 落地 PR 数提升 **500%** | `L46`, `L88` | **未披露基线 PR 数、团队数、PR 粒度、返工率、回滚率与人类审阅耗时**；不可直接外推为工程产出提升 5 倍 |
| 外部 Linear 工作区增长 | 发布 Symphony 后外部用户反应 | 发布前常态（未量化） | Linear 创始人 Karri Saarinen 发文指出新建工作区出现 **spike（激增）** | `L88` | 定性第三方社媒观察，无绝对增量或留存数据 |
| 开源仓库社区关注度 | GitHub `openai/symphony`（截至 4 月 23 日） | 无 | **超过 15K GitHub stars** | `L1514` | Star 数反映关注度，不等于生产部署数或有效性 |
| `SPEC.md` 多语言互证 | 让 Codex 根据同一份 `SPEC.md` 实现多语言版本 | Elixir 参考实现（Codex 一次性构建） | **TypeScript、Go、Rust、Java、Python** 全部成功实现，并反向用于发现规范歧义、简化系统 | `L1494` | 未披露人工修正轮次、测试覆盖率或各语言实现是否达到生产级稳定性 |
| 移动端离线级发起任务 | 1 名工程师在信号糟糕的小木屋通过 Linear 手机 App 派单 | 桌面端交互式 Codex | 远程完成 **3 项重要改动（three significant changes）** | `L84` | 孤立轶事，未说明改动规模与是否需要后续人工修补 |
| 规范内建关键默认参数 | `SPEC.md` Draft v1 服务默认阈值 | — | 轮询 `30s`、并发 `10`、`max_turns=20`、钩子超时 `60s`、读超时 `5s`、回合超时 `1h`、卡死超时 `5m`、退避上限 `5m`、分页 `50`、正常续跑延迟 `1s` | `L479–703`, `L871–873`, `L1299` | 作者明确标注为 Draft v1 建议默认值，非通用最优参数 |

### 3.2 原文图表与本地资产索引

| 资产 | 本地路径 / 定位 | 内容与回答的问题 |
|---|---|---|
| 本地图片 / PDF 附件 | 无（`assets_count: 0`） | 原文发布页采集归档为纯文本 Markdown，无配图附件 |
| 内嵌文档：`SPEC.md` Draft v1 | [原文 L120–L1484](../../../raw/openai/oai-06-codex-orchestration-symphony.md) | 占据全文约 90% 篇幅的语言无关规范（13 章），完整回答「如何不依赖特定仓库/语言/数据库复刻一个看板驱动编码 Agent 调度服务」 |

### 3.3 重要外部链接与延伸资源

| 外部链接 | 类型 | 在原文中的作用 |
|---|---|---|
| https://openai.com/index/harness-engineering/ | 官方前序博文 | 记录团队此前「零手写代码」打造仓库 Harness（测试、护栏、Agent 友好结构）的历程，是 Symphony 的前提 |
| https://github.com/openai/symphony | 官方开源仓库 | Symphony 规范与 Elixir 参考实现主仓库（文末称截至 4 月 23 日超 15K stars） |
| https://github.com/openai/symphony/blob/main/SPEC.md | 官方规范文件 | 独立于语言的 `SPEC.md` 源链接，供开发者直接交给编码 Agent 按自身环境实现 |
| https://x.com/karrisaarinen/status/2031773828284919878 | 第三方社媒信号 | Linear 创始人 Karri Saarinen 指出 Symphony 发布后 Linear 新工作区数量激增 |
| https://developers.openai.com/codex/app-server/ | 官方协议文档 | Codex App Server 无头 JSON-RPC 模式参考（SPEC §10.2 直接引用） |
| https://developers.openai.com/codex/app-server/#dynamic-tool-calls-experimental | 官方协议文档 | 实验性动态工具调用文档，支撑 `linear_graphql` 方案以隔离凭据、替代 MCP |
| https://api.linear.app/graphql | 外部 API 端点 | SPEC §5.3.1 与 §11.2 指定的 Linear GraphQL 默认端点 |
| https://openai.com/news/engineering/ | 官方栏目页 | 原文所属 OpenAI Engineering 分类入口 |

---

## 4. 产品与 UX 视角提炼

1. **控制面迁移：从「管终端标签页」到「管交付物看板」**
   人脑在多任务交互会话下的舒适区只有 3–5 个并发窗口。当执行速度远超人工跟进速度时，把入口迁回团队本就用来管理交付物的 Linear 看板，既消除了「切窗口找上下文」的认知负荷，也让**一个工单可以自然对应多个跨仓 PR 或纯调研报告**，不再把工作单位绑死在单会话或单 PR 上。
2. **「发起人扩圈」与低成本探索经济学**
   当提单不再要求拉代码、配环境或盯终端，**PM 和设计师也可以直接向看板投递需求**，收回的是附带**真实产品运行演示视频（video walkthrough）的审阅包（review packet）**。同时，「试错成本逼近零」彻底改变了团队行为——工程师愿意低成本抛出投机性/原型工单（speculative tasks），只保留看起来有前景的结果，丢弃不满意的探索。
3. **跨层隐式流程显性化为 `WORKFLOW.md`**
   「开工先标 In Progress 让 PM 知道、挂上 PR、切到 Review、贴演示视频、顺手写自检反思」——这些以前只存在于人类默契里的协作礼仪，如今变成可评审、可演进的文本契约。团队协作规则每改一条，Agent 立刻同步遵循。
4. **明确划清「异步工单」与「交互共创」的产品边界**
   Symphony 并不适合所有任务。**高模糊度、需要强判断力与专业直觉的难题，仍属于工程师与交互式 Codex 一对一深耕**（恰恰也是工程师最享受的部分）。产品定位上，异步后台调度承接常规实现与收尾（CI 盯盘、rebase、解冲突、重跑 flaky check），把工程师的时间解放给「一次只专注一个难题」。
5. **从「死板状态机」走向「管理者式目标委派」**
   早期只让 Codex「按流程实现单一任务」很快显得束手束脚。随着推理能力变强，更符合产品直觉的协作模型是**像优秀管理者对直属下属布置目标一样——给出目标、工具和上下文，放手让它跨多 PR 完成实现、回应评审、关闭旧 PR 或产出盘点报告**。

---

## 5. 工程与生产落地提炼

1. **「失败即修环境」而非手改结果**
   异步工单意味着丧失了中途打断微调（mid-flight steering）的能力，必然会出现部分结果完全跑偏的工单。团队的反直觉铁律是：**不人工补丁产出，而是把每次失败视为 Harness 缺口**——补端到端测试、接入 Chrome DevTools 操作真实应用、加 QA 冒烟测试、澄清「什么是好」的文档。
2. **用 `linear_graphql` 动态工具替代 MCP，实现凭据不出宿主**
   这是一个非常干净的架构取舍：早期方案依赖 Linear MCP，既增加耦合又有凭据面问题。改用 Codex App Server 的动态工具调用后，宿主进程保留 `LINEAR_API_KEY` 代发经校验的单操作 GraphQL，**Agent 子进程与容器完全接触不到原始 Token**。
3. **极简「无数据库重启恢复」范式**
   只要把权威业务状态留在外部看板、把执行现场留在确定性工作区目录，调度器本身可以纯内存运行：重启后靠**清理终态目录 + 重新轮询活跃态**即可恢复，大幅降低运维复杂度。代价是对工单系统的查询一致性与本地工作区安全性提出更高要求。
4. **面向「不会停不下来」的工程防御细节清单**
   `SPEC.md` 提供了大量可直接抄作业的生产防坑模式：
   - **配置热重载防崩**：坏配置保留 last known good，Tick 校验失败仅跳过派发但**绝不停对账**；
   - **状态刷新失败保活**：看板网络抖动时绝不误杀在跑 Worker；
   - **防双倍 Token 计费**：仅采信绝对线程累计值做差，忽略 delta 字段；
   - **防协议阻塞**：stderr 绝不进 JSON 解析；不支持的动态工具返回错误后继续会话；`requestUserInput` 立即硬失败；stdout 单行缓冲 10 MB；
   - **续跑省上下文**：同线程续跑只发 continuation guidance，不重发完整初始 Prompt；
   - **工作区防穿越**：强制校验绝对路径前缀、`cwd == workspace_path` 与字符白名单清洗；
   - **非活跃态区分清理**：变为终态才删目录，转为中间等待态（如 `Human Review`）只停进程不删目录，避免抹掉现场。
5. **把规范写成 Agent 可执行的「语言无关规格」**
   先写出清晰边界的 `SPEC.md`，让 Codex 一次性实现 Elixir 主版本，再用 TypeScript/Go/Rust/Java/Python 多语言互证反查歧义并削减偶然复杂度——这本身就是面向 AI 时代的一种新型规范工程（spec-driven engineering）范式。

---

## 6. 原文局限、隐含前提与未决问题

1. **核心收益指标缺乏可复核分母**：文章高调引用「部分团队前 3 周落地 PR 增长 500%」，但**未披露选择范围、基线 PR 数、PR 粒度、人工审查时长、合并后缺陷/回滚率、Token 总账与单 PR 成本**。在「近零成本发起投机性任务」的机制下，PR 数量暴涨也完全可能伴随审查积压或弃用率上升。
2. **高度依赖「前序 Harness 工程已到位」的隐含前提**：本文开篇坦承，Symphony 是建立在团队已投入大量精力建好「Agent 友好仓库、自动化测试、护栏与可观测工具」之上。对于测试覆盖薄弱、环境启动脆弱或缺少 E2E 验证的仓库，直接接上自动看板只会高速制造更多半成品 PR。
3. **非目标刻意绕开了生产级隔离与审批难点**：`SPEC.md` 明确不规定强沙盒与默认审批策略，且示例「高信任配置」直接自动批准所有命令与文件改动。文档将风险转移给各实现方自行文档化——对于不可信输入、多租户或涉及生产凭据/外部写动作的仓库，这份规范并不构成开箱即用的安全基线。
4. **单机内存权威态与无内置防重放保证**：尽管无数据库很轻量，但规范只保证「单调度器实例内」的 `claimed` 去重；若部署双活、进程重启发生在「Agent 已外发 PR/评论但看板状态尚未回写」的窗口，或 `Todo` 之外的活跃态遇到阻塞，规范并未给出分布式租约或外部动作幂等协议。
5. **规范自身的细节缝隙与口径差异**：
   - 正文采集日期出现**三处不一致**：元数据标 `2026-04-06`，网页抬头显示 `April 27, 2026`，文末社区数据标注 `as of April 23`（疑为博文发布后曾更新修订）；
   - **`agent.max_turns`** 在 §6.4 速查表与 §7.1 被列为默认 `20` 的核心参数，但漏列在 §5.3.5 `agent` schema 正文中；
   - **阻塞依赖门控仅覆盖 `Todo` 状态**（§8.2）：若工单已处于 `In Progress` 却被新增阻塞项拦住，按字面规范不会被停止或阻断派发；
   - **规范与「反对死板状态机」叙事的轻微张力**：博文后半强调「转向给目标而非严格状态转移」，但核心 `SPEC.md` 仍以工单状态枚举和轮询状态机驱动派发与强杀（可理解为「外层调度按状态机管资源与停跑，内层会话按目标给自由度」，原文未明确点破这一双层区分）。

---

## 7. 对现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

经核对三书对应章节真实文本：
- **`01-全景全书`**：
  - `§0.2`（L52）：在「需要重测的做法」表中将 OAI-06 列为工单编排与版本控制规模对照。
  - `§1.4`（L171）：区分并发层时正确指出 OAI-06 从已立项看板领取工单（对比 DS-02/06 从连续消息识别委托）。
  - `§4.4`（L491）：收录了本项目**采集 OAI-06 归档时遇到的网页行号污染反例**（5 万字符单行与嵌套代码围栏问题——属本项目采集工程案例，非 OAI-06 原文机制）。
  - `§5.3`（L569）：在重启恢复对比表中概括「结合工单系统与工作目录恢复调度，退出活动状态停止运行，刷新失败保留运行」，并补出「工单仍在进行不代表上一次发送尚未发生」的边界。
  - `§8.3`（L922–927）：专节《从管终端到管看板：OpenAI Symphony 范式（OAI-06）》，用 3 条 bullet 涵盖看板轮询、`WORKFLOW.md`、阻塞依赖不派发、刷新失败不杀进程、Proof of Work 与草案前提。
  - `§8.5`（L975）：在周更研究维护场景中正确指出规模阈值（每周一两篇无需看板调度）。
  - `§10` 索引表（L1105）：一行总览。
- **`02-产品精要`**：
  - `§3.4`（L141）：提及为同时盯多项长任务，OAI-06 将入口迁至工单看板以隔离状态。
  - `§4.1`（L173）：用「独立工作项（OAI-06）」对照共享判断与消息分流，指出手动建单会把负担推回用户。
  - `§4.4`（L216）：提及中断后根据工单与工作区重建继续资格。
  - `§5.1`（L231）：引用 OAI-06 真实产品演示视频审阅包阐释 Proof of Work。
  - `§8.3`（L419）：引用工单资格检查类比周期规则在项目归档后自动停跑。
  - `§9.1`（L426、L430）：讨论切换成本与审核新瓶颈，以及「分卡看 vs 合并简报」。
- **`03-工程精要`**：
  - `§1.5`（L87）：恢复分层表中列出 OAI-06 的工单+工作目录资格重建。
  - `§4.1`（L272）：30 张独立工单场景中引用 OAI-06 工单资格调度。
  - `§4.3`（L307）：仓库可读性处简短提及 `WORKFLOW.md` 与「状态映射避免已关工单被重开」。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · 建议章节 `§8.3`（及 `§10` 索引表口径校准）**：
   - **遗漏核心量化线索与叙事教训**：未写 **3–5 个并发交互会话上限**、**「前三周落地 PR 增长 500%」及其无分母局限**，也未提团队最核心的认知转折——**不要把 Agent 当严格状态机节点，而要像管理者一样给目标（objectives）+ 工具**。
   - **索引口径略偏**：`§10` L1105 写作「DAG 依赖调度」，容易让读者误以为 Symphony 内置了 DAG 执行引擎；严格按原文，**DAG 由规划 Agent 写入 Linear 的 `blocks` 关系，Orchestrator 本身只对 `Todo` 工单做 `blocked_by` 终态准入检查（§8.2、§11.3）**，建议校准为「基于工单阻塞关系的准入控制」。
   - **遗漏 `SPEC.md` 多语言互证方法**：未提 Elixir 参考实现与 Codex 在 TS/Go/Rust/Java/Python 五语言复现以暴露规范歧义的做法。
2. **`01-全景全书` · 建议章节 `§7`（安全沙盒与凭据章节，当前完全零覆盖）**：
   - 漏掉了极具工程价值的 **「弃用 Linear MCP → 改用 Codex App Server 动态工具 `linear_graphql`」** 方案（使原始 `LINEAR_API_KEY` 永不进入子代理/容器），以及工作区 **3 条安全不变量**（`cwd == workspace_path`、绝对路径前缀防穿越、字符白名单清洗）与 **高信任示例下 `requestUserInput` 硬失败防挂起**策略。
3. **`01-全景全书` · 建议章节 `§5.3` & `03-工程精要` · 建议章节 `§1.5`**：
   - 现有描述把恢复语义压得过扁，漏掉了关键区分：**① 启动时终端态工作区清理**；**② 正常退出后固定 1 秒 continuation retry**；**③ 对账时「终态杀进程+删目录」vs「既非活跃也非终态（如 Human Review）只杀进程不删目录」**；**④ 配置热重载失败保留 last known good 且 Tick 预检失败仍继续跑对账**；**⑤ `Orchestrator` 不负责写工单（只读调度器）且 `completed` 集合不参与派发门控**。
4. **`02-产品精要` · 建议章节 `§5.1`、`§9.1` 与 `§3.4`**：
   - 遗漏 **「发起人扩圈」**（PM/设计师免拉代码直接提单、拿视频审阅包）和 **「近零成本投机性/探索性工单经济学」**，以及 **异步工单 vs 交互式 Codex 的明确任务分工边界**（模糊强判断难题留给工程师单点专注）。
5. **`03-工程精要` · 建议章节 `§4.1`、`§4.3` 及监控/预算相关小节**：
   - 缺少可落地的协议与防坑细则：**Codex App Server 4 步握手与 JSON-RPC over stdio 隔离 stderr（10 MB 行上限）**、**同线程续跑只发 continuation guidance 不重发初始 prompt**、**4 个生命周期钩子的致命/忽略失败语义**、**仅 `Todo` 状态受阻塞检查的边界**、**未支持动态工具返回失败但不断开会话**，以及 §13.5 的 **「只采信绝对线程累计 Token 做差，忽略 delta 载荷防双倍计费」**。

---

## 8. 互动学习素材雏形

### 8.1 反例场景：把 `Human Review` 也写进 `terminal_states` 会发生什么？

某团队照着 Symphony `SPEC.md` 搭了一套内部调度器，顺手把看板的 `Human Review` 状态也加进了 `terminal_states`。结果一位工程师刚想打开某工单的工作区查本地调试日志和构建产物，发现目录已经被清空；更糟的是，如果测试同学随后在审阅时发现小问题、把工单打回 `In Progress`，系统只能重新拉仓、重跑 `after_create` 安装全部依赖，丢掉了先前保留的上下文与临时产物。

**诊断要点**：按照 `SPEC.md` §1、§8.5 与 §9.1，`Human Review` 是**交接态（handoff state）**，既不在 `active_states` 也不在 `terminal_states`。对账逻辑遇到它时应当**中止 Worker 但保留工作区目录**，只有在工单真正进入 `Done` / `Closed` / `Cancelled` 等终态时才触发清理。

### 8.2 证据判断题

**题目**：根据 OpenAI OAI-06 原文披露的证据，以下哪项陈述**成立**？
- A. 受控 A/B 实验证明，使用 Symphony 后研发团队的净交付效率稳定提升 500%，且 PR 质量无下降。
- B. Symphony 服务内建了持久化关系数据库与分布式锁，以保证多实例部署下工单绝不重复派发。
- C. 团队发现早期只让 Codex 充当「严格状态机里的实现节点」过于受限，于是为其配备 `gh` CLI 等工具并转向按目标（objectives）委派。
- D. 为了让 Agent 更安全地更新 Linear 工单状态，SPEC 强制要求 Orchestrator 自己内置写工单 API，并向容器注入 `LINEAR_API_KEY` 供 MCP 使用。

**答案与解析**：**C 成立**（见原文 `L110–112`）。
- A 错：原文只说「部分团队前三周落地 PR 提升 500%」，无对照实验、基线分母、质量或返工率数据；
- B 错：§2.1 明确追求「无需持久化数据库」，且规范是单权威内存态，不含分布式锁；
- D 错：§1 与 §11.5 明确 Symphony 是只读调度器，写动作由 Agent 工具链完成，且正因为不想向容器暴露 token 才放弃 MCP 改用 `linear_graphql` 动态工具。

### 8.3 可动手小练习：编写一份最小 `WORKFLOW.md` 契约

在本地临时目录创建一份模拟仓库的 `WORKFLOW.md`，要求满足以下 4 项规范检查：
1. YAML front matter 正确配置 `tracker`（`kind: linear`、`api_key: $LINEAR_API_KEY`、自定义 `active_states` 与不含 `Human Review` 的 `terminal_states`）、`polling.interval_ms: 30000`、`agent.max_concurrent_agents: 4` 与 `codex.stall_timeout_ms: 300000`；
2. 编写 `hooks.before_run` 与 `hooks.after_run`，并口头标注哪个失败会中止尝试、哪个仅记日志忽略；
3. 在 Markdown 正文使用严格模板变量 `{{ issue.identifier }}`、`{{ issue.title }}` 与 `{% if attempt %}` 分支，区分首跑与重试/续跑提示词；
4. 故意在正文里写一个未知变量 `{{ issue.nonexistent_field }}`，说明按 §5.4–5.5 应报什么错误类、是否会阻断其他工单的派发（提示：`template_render_error`，仅使当前尝试失败，不阻断其他派发）。

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **突破 3–5 并发会话的注意力天花板**：从肉眼盯交互式终端转向以交付物（Issue / Ticket）为控制平面的异步派发，并在 2026 年下半年获跨厂商验证——[DS-02](../deepseek/DS-02-super-agent-architecture.md)（持续在线 Router）、[Anth-20](../anthropic/Anth-20-redesigning-source-control.md)（在线服务化 VCS）与 [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md)（单协调器收敛注意力税）均指向同一物理瓶颈。
2. **「外层硬契约 + 内层目标委派」分层**：OAI-06 从死板工作流节点转向给目标（objectives）+ 工具让模型自主推理，这一跃迁延续至托管多 Agent [OAI-14](../openai/OAI-14-agents-api-multi-agent.md) 并与 [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) 的减法原则合流——确定性代码只管并发限额、终态清理与交接态保护，不微操推理步骤。
3. **凭据外移与工作区边界硬校验**：弃用向容器暴露原始密钥的直连 MCP、改用宿主侧动态工具 `linear_graphql` 隔离 `LINEAR_API_KEY`，以及 `cwd == workspace_path` 等路径防穿越校验，至 2026 年底仍是各家零信任运行时的共同底线。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

`OAI-06` 属 `T2` 中期架构规范，其核心理念跨代站稳，但下半年文献收窄了若干适用前提与外推口径：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **前三周 PR 增长 500%** | 内部高信任小团队、前序 Harness 与测试已到位；未披露基线、返工率与审阅耗时 | **收窄为吞吐信号而非净收益指标**：高并发合入很快把瓶颈推向评审与 Git 基础设施，必须叠加风险分级审阅与非劣效质量门禁 | [Anth-20](../anthropic/Anth-20-redesigning-source-control.md)、[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| **无数据库单机内存态 + 1 秒续跑** | 单调度器实例、可安全重放的纯代码 PR 工作流 | **场景限定**：涉及跨信道消息、外部不可逆写入或双活故障恢复时，内存态无法防重放，须升级为持久化事件日志或事务 Outbox | [Anth-11](../anthropic/Anth-11-managed-agents.md)、[DS-08](../deepseek/DS-08-proto-003-execution.md)、[DS-12](../deepseek/DS-12-proto-007-architecture.md)、[Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |
| **仅对 `Todo` 做阻塞检查 + 状态枚举驱动** | 规划阶段依赖关系已写清且执行期极少动态插单 | **边界待补**：`In Progress` 态新增阻塞不会被停跑；随着动态工作流与托管多 Agent 兴起，任务拓扑控制逐步迁出静态看板枚举 | [Anth-25](../anthropic/Anth-25-dynamic-workflows-claude-code.md)、[OAI-12](../openai/OAI-12-introducing-agents-api.md)、[OAI-14](../openai/OAI-14-agents-api-multi-agent.md) |
| **`SPEC.md` 示例高信任自动批准与无内置沙盒** | 受控内部仓库、低风险输入；安全边界外包给实现方自定 | **不可作生产安全基线**：真实逃逸案例表明必须保留不可绕过的审批、网络与环境硬隔离，Prompt 减法绝不含安全减法 | [OAI-11](../openai/OAI-11-dns-sandbox-escape.md)、[Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

厂商纵向演进详见 [OpenAI 体系纵深报告](../../vendors/02-OpenAI-体系纵深与平台演进.md)（重点对照 `OAI-01` → `OAI-06` 控制面迁移、`OAI-06` → `OAI-14` 目标委派与 `OAI-01` → `OAI-12` 凭据外移三条跃迁）。

| 对读篇目 | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Anth-20 · 为高并发开发重新设计版本控制](../anthropic/Anth-20-redesigning-source-control.md) | Anthropic · 2026-10-13 | **下游接力**：揭示当自动派发把合并推至日均 30,000+ 次时，传统 Git 检出与人工 PR 审阅会先后爆仓，须配 Scion/Antique | 日合并量不大时保持 Git + Symphony；超千级并发再重构 VCS 与批量评审 |
| [Anth-21 · 何时该给 Agent 的 Harness 做减法](../anthropic/Anth-21-unhobbling-agent-harnesses.md) | Anthropic · 2026-12-08 | **理念合流**：量化了强制委派（+~55%）与逐调用审查（+~89%）的反作用，为 OAI-06「弃死板节点、给目标」补上实验证据 | 随模型升级审计并拆除推理脚手架，但保留交接态、路径校验与安全审批 |
| [DS-02 · Super-agent 设计探索](../deepseek/DS-02-super-agent-architecture.md) | DeepSeek · 2026-10-31 | **控制面分歧**：同破 3–5 会话上限，但 OAI-06 从「已立项看板」领单，DS-02 直接从连续消息流（IM/GitHub）识别委托 | 需求已结构化时选工单看板；协作碎片化、强主动响应场景引入常驻 Router |
| [DS-12 · 原型 007 · 系统架构与消息投递](../deepseek/DS-12-proto-007-architecture.md) | DeepSeek · 2026-10-31 | **持久化反例**：以 SQLite 单写者、`Effects` 与事务 `Outbox` 对冲崩溃重放，补足 Symphony 无数据库内存态的短板 | 仅改代码仓可轻装无库；跨系统发消息或写账本务必落盘回执与 Outbox |
| [MiniMax-01 · MiniMax Code 效率报告](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) | MiniMax · 2026-12-08 | **度量衡补强**：确立注意力税、三类分母与非劣效门禁，补齐 OAI-06「+500% PR」缺失的成本与审阅负担审计框架 | 启用投机性异步工单前，先约定合并率、返工率、人审时长与单交付物成本 |

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四条「待跨篇复核问题」逐条解答**：
1. **「PR 数量 +500%」与审阅瓶颈衔接**：`OAI-06` 只解决了发起端吞吐；`Anth-20`（Antique 批量审查与自动 bisect/revert）、[DS-10](../deepseek/DS-10-proto-005-panel.md)（围绕「现在是否需我处理」的三问监督面板）与 `MiniMax-01`（轮次边界汇总与注意力税核算）共同补齐了下游审阅端——若不配分级合并与异常聚合，高产看板只会把编码瓶颈转成评审积压。
2. **「外层看板状态机 vs 内层目标自治」与 Unhobbling 对齐**：对照 `Anth-21`、`Anth-25`、[OAI-07](../openai/OAI-07-codex-as-a-platform.md) 与 `OAI-12/14`，可拆开两层判断：可随模型变强拆除的是「固定推理步骤、强制分工角色」等能力拐杖；永不该拆的是「工单交接态不删工作区、并发上限、终止超时与路径防穿越」等外部环境硬契约。
3. **无数据库内存编排器 vs 事件日志/Outbox 恢复范式**：对照 `Anth-11`（外部耐久 Session 日志）、`Goog-06`（VM 检查点挂起恢复）与 `DS-08/12`（`Assignment` + `Outbox`），恢复强度应匹配副作用等级：纯代码分支可按 `OAI-06` 借「外部看板 + 本地目录」轻装重建；涉及不可逆外部动作则必须先落日志/回执再投递。
4. **凭据外移机制横向对照**：四家已收敛为「模型与沙盒永不接触原始凭据」，按耦合度形成四级选型——本机/宿主页动态工具代理（`OAI-06` `linear_graphql`）、容器 Sidecar 域名注入（[OAI-03](../openai/OAI-03-skills-shell-compaction.md) `domain_secrets`）、托管保险库引用（`OAI-12` `vault_ids` 与 `Anth-11` Vault + 专用代理），以及零信任微虚机离节点网关飞行换票（`Goog-06`）。

**升级后三书与综合母稿锚点**：
- **01-全景全书**：[1.4](../../../docs/01-全景全书.md#sec-1-4) · [4.4](../../../docs/01-全景全书.md#sec-4-4) · [5.3](../../../docs/01-全景全书.md#sec-5-3) · [8.3](../../../docs/01-全景全书.md#sec-8-3) · [8.5](../../../docs/01-全景全书.md#sec-8-5)
- **02-产品精要**：[3.4](../../../docs/02-产品精要.md#sec-3-4) · [4.1](../../../docs/02-产品精要.md#sec-4-1) · [4.4](../../../docs/02-产品精要.md#sec-4-4) · [5.1](../../../docs/02-产品精要.md#sec-5-1) · [8.3](../../../docs/02-产品精要.md#sec-8-3) · [9.1](../../../docs/02-产品精要.md#sec-9-1)
- **03-工程精要**：[1.5](../../../docs/03-工程精要.md#sec-1-5) · [4.1](../../../docs/03-工程精要.md#sec-4-1) · [4.3](../../../docs/03-工程精要.md#sec-4-3)
- **跨厂综合**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

**互动学习模块点子 · 「看板调度与恢复边界沙盘」**：用户在一张模拟 Linear 看板上同时拖入并发工单，并可切换 3 个开关——（a）把 `Human Review` 误划入 `terminal_states` 或设为交接态；（b）在 `In Progress` 途中追加 `blocked_by` 依赖并模拟「已发 PR 但未回写看板时进程重启」；（c）在直连 MCP 传密钥与 `linear_graphql` 动态工具间切换。沙盘实时演示目录误删、重放重复评论与 Token 暴露风险，让用户亲眼看到：**控制流松绑给模型，但交接态、幂等回执与凭据边界必须锁死在外层契约。**
