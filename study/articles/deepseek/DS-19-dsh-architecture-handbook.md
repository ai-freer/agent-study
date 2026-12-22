---
id: "DS-19"
vendor: "DeepSeek"
title_zh: "DeepSeek Harness（DSH）中文架构手册"
title_en: "DeepSeek Harness (DSH) Chinese Architecture Handbook"
published_at: "2026-12-20"
era: "E4 (2026.08–2026.12)"
kind: "handbook"
domains:
  - "D1-编排与控制流"
  - "D2-循环与上下文工程"
  - "D5-长程框架与运行时"
  - "D7-安全沙盒与授权遏制"
official_url: "https://deepseek-harness.github.io/deepseek-harness/reference/"
raw_path: "raw/deepseek/handbook/docs/architecture.zh.md"
assets_count: 1
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# DS-19 · DeepSeek Harness（DSH）中文架构手册

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | DeepSeek Harness（DSH）中文架构手册 |
| 英文原题 | DeepSeek Harness (DSH) Chinese Architecture Handbook |
| 厂商 / 仓库 | DeepSeek（`deepseek-ai/deepseek-harness`，MIT License） |
| 发布日期与代际 | 归档采集 `2026-12-20`（固定快照 commit `9e7a0955611d0ce6ad198b8b750cbb90ee1d120b`，`commit_time: 2026-12-17T11:31:37Z`） · `E4 (2026.08–2026.12)` |
| 资料类型 | `handbook`（133 篇中文架构与工程参考手册，共 **3,090,014 B**） |
| 架构域 | `D1-编排与控制流`、`D2-循环与上下文工程`、`D5-长程框架与运行时`、`D7-安全沙盒与授权遏制` |
| 官方原文外链 | <https://deepseek-harness.github.io/deepseek-harness/reference/> |
| 本地原文链接 | [原文](../../../raw/deepseek/handbook/docs/architecture.zh.md)（全量目录索引见 [ds-19-handbook-toc.md](../../extracts/ds-19-handbook-toc.md)） |
| 本地附件 / 资产 | 1 项主清单：[manifest.json](../../../raw/deepseek/handbook/manifest.json)（记录 133 份文档、`docs_tree: 204032e79f87275c15fee5e30664d9c4842ea0cd` 与 MIT 协议指纹） |
| 现行三书映射 | [01-全景全书](../../../docs/01-全景全书.md)（[§1.5](../../../docs/01-全景全书.md#sec-1-5)、[§2.4](../../../docs/01-全景全书.md#sec-2-4)、[§2.5](../../../docs/01-全景全书.md#sec-2-5)、[§5.5](../../../docs/01-全景全书.md#sec-5-5)、[§6.4](../../../docs/01-全景全书.md#sec-6-4)、[§7.5](../../../docs/01-全景全书.md#sec-7-5)、[§8.4](../../../docs/01-全景全书.md#sec-8-4)、[§10.1](../../../docs/01-全景全书.md#sec-10-1)、附录 L1149）；[02-产品精要](../../../docs/02-产品精要.md)（[§10.1](../../../docs/02-产品精要.md#sec-10-1) L461）；[03-工程精要](../../../docs/03-工程精要.md)（[§1.5](../../../docs/03-工程精要.md#sec-1-5) L93、[§2.2](../../../docs/03-工程精要.md#sec-2-2) L127、[§2.4](../../../docs/03-工程精要.md#sec-2-4) L157、[§4.1](../../../docs/03-工程精要.md#sec-4-1) L273、[§5.3](../../../docs/03-工程精要.md#sec-5-3) L388、[§7.2](../../../docs/03-工程精要.md#sec-7-2) L513–L515） |

> **语料说明**：`DS-19` 并非单一论文或博客，而是 `deepseek-ai/deepseek-harness` 固定快照（2026-12-17 提交）中的全套中文架构手册，包含根目录 11 篇核心架构与自动生成目录、`subsystems/` 73 篇（含 72 个子系统条目及总览）、`cookbook/` 14 篇、`user/` 10 篇、`cordis-tutorial/` 8 篇、`defensive-patterns/` 6 篇（49 条评审规则）、`cordis-api/` 5 篇、`postmortem/` 5 篇（4 篇事故复盘 + 总览）以及 `upgrade-guide/` 1 篇。

---

## 1. 30 秒导读与问题语境

**核心论点一句话**：DeepSeek Harness（DSH）把包括模型适配器、工具注册表、会话日志、审批沙箱乃至 Agent Loop 本身在内的全部产品能力，拆解为挂载在 **Cordis** 微内核上的可逆插件与三角色 **能力 Seam**；以**仅追加的 `SessionEvent` 日志**作为唯一真相源，用**类型化的 `waterfall` 事件管线**解耦策略与执行，并通过 **Typert 双侧代码生成网关**和**49 条防御性评审规则**维持百包级仓库的长期可演化性。

**这份手册解决什么工程问题**：
在常规 Agent 工程里，框架核心往往是一个写死循环、权限判断、存储和 UI 协议的“特权内核”。随着能力扩展到浏览器操作、桌面控制、多代理协作、SSH 远程执行、压缩与热重载，特权内核会迅速退化为充满条件分支和隐式副作用的泥球。DSH 手册给出的系统性答案包含四条支柱：

1. **无特权内核的插件组合**：`dsh` 运行态本质上是一棵由 **Profile** 与**组合包（Bundle）**按固定顺序叠加而成的 Cordis 插件树，任何条目均可被上层 `cordis.patch.yml` 替换或通过 `dsh --profile web --dump-config` 检查。
2. **三角色能力 Seam 与全仓统一类型模式**：每项可替换能力均按 **Service Definition / Service Provider / Consumer** 分包设计；可扩展和类型一律遵循 `…Map → derived-union` 声明合并模式，跨包 ID 一律使用编译期 `Branded<B>` 品牌类型。
3. **单一真相源与严格分层事件域**：持久事实（`session/event`）、活跃 Agent 协调（`agent/*`）与能力策略拦截（`fs/*`、`tools/*`、`telemetry/*`）彻底分离；模型可见内容必须已入日志并可由 `deriveMessages()` 重建。
4. **把事故教训固化为机器门禁与防御规则**：手册用自动生成目录（工具、配置、持久化类型 SHA-256 指纹、Cordis API）、`verify-*` 一致性校验、49 条防御性模式和 4 篇诚实的 Postmortem（`0001`–`0004`），证明工业级 Harness 的可靠性来自“显式结构 + 真实入口路径测试 + 失败关闭（fail-closed）”，而非单测行覆盖率。

**手册版图速览（133 篇文档）**：

| 目录 | 篇数 | 字节数 | 核心角色 |
|---|---:|---:|---|
| `(root)` | 11 | 988,059 B | 架构总览、轮次/步骤时序图、工具流水线、API Gateway、Cordis 入门、术语表及 4 份大型生成目录 |
| `subsystems/` | 73 | 1,702,057 B | 72 项子系统词汇、类型契约与自动生成的 Cordis API 参考 |
| `cookbook/` | 14 | 136,262 B | 加包、加工具、加 LLM 适配器、加 Remote API、审阅持久化变更与 Session 格式迁移等实操手册 |
| `defensive-patterns/` | 6 | 105,103 B | 5 类制品共 49 条评审强制规则（正反例与判定边界） |
| `cordis-api/` | 5 | 44,910 B | Context、Events、Fiber、Registry、Service 的底层 API 参考 |
| `user/` | 10 | 44,233 B | 外部插件开发者的入门与三角色实践指南 |
| `cordis-tutorial/` | 8 | 37,035 B | 从零编写插件、生命周期/effect、服务依赖、事件与 HMR 的渐进教程 |
| `postmortem/` | 5 | 30,587 B | 4 篇真实系统性事故复盘（`0001`–`0004`）与写作规范 |
| `upgrade-guide/` | 1 | 1,768 B | `v0.3.0-rc.3` 移除 `workflow` 与 `ralph` 工具的迁移说明 |

---

## 2. 原文核心架构与机制拆解

### 2.1 分层总览：Cordis 微内核、Profile/组合包与能力 Seam

在 DSH 中，**Cordis**（vendor 引入的插件框架）提供五个核心原语：插件即实现 Service 的对象、共享上下文 `ctx.<key>`、`inject` 驱动的依赖加载顺序、带 `@mode` 契约的五种类型化事件分发（`emit` / `waterfall` / `parallel` / `serial` / `bail`），以及通过 `ctx.effect()` / `ctx.on()` 实现的可逆副作用注册。

```mermaid
flowchart TD
  subgraph Boot["启动与组合层 (Profile 与 Bundle)"]
    P["dsh --profile &lt;name&gt;<br/>(DSH_HOME/profiles)"]
    B["组合包 (dsh-base / 应用模式 / 独立 sdk-minimal)"]
    Patch["用户覆盖层 (cordis.patch.yml)"]
    P --> B --> Patch
  end

  subgraph Kernel["Cordis 微内核 (Host Context)"]
    C["核心包: session / session-store / session-data<br/>system-prompt / tools / agent / agent-loop / scope / llm"]
    Seams["能力 Seams (139 个 ctx.* 入口:<br/>67 core / 41 seam / 30 service / 1 bundle)"]
    Events["三域事件总线<br/>session/event | agent/* | 能力事件 (fs/*, tools/*)"]
    Patch --> C
    C --> Seams
    C --> Events
  end

  subgraph Edge["跨进程传输与前端装配层"]
    GW["Typert API Gateway<br/>(ctx.typertGateway + ctx.remoteAccess)"]
    Conn["Client Connection<br/>(/api RPC 与 /api/remote.mux WS)"]
    Conv["ui-conversation<br/>(ConversationNodeAssembler)"]
    View["Target Views (ui-chat / ui-trajectory)<br/>与 Slots (稳定 Function Component)"]
    Seams --> GW --> Conn --> Conv --> View
  end
```

**关键架构约束**（来源：`architecture.zh.md`、`cordis-primer.zh.md`）：
- **统一应用入口**：受支持的 Node 应用必须通过 `dsh` profile 启动（TS SDK 与 Python SDK 均在同版本运行时中拉起 `dsh --profile sdk` 或 `sdk-minimal`；Electron 桌面端使用 Electron Node 模式启动私有 Desktop Host，并与 npm CLI 隔离 `$DSH_HOME/profiles/desktop` 的包与锁文件）。仓库用 `verify-application-entrypoints` 拒绝任何绕过 `dsh` 的 Node 应用路径。
- **能力 Seam 的三角色纪律**：如 `capability-seams.zh.md` 与 `architecture.zh.md` 所述，一个 seam 由 **Service Definition**（声明接口，如 `ctx.fs`、`ctx.shell`、`ctx.sandbox`、`ctx.compaction`）、**Service Provider**（实现接口，可替换）和 **Consumer**（通常是面向模型的工具）构成。文件系统与进程提供方共享执行世界，因此替换底层提供方即可把 Bash、PTY、LSP 整体迁至远程沙箱，无需分叉工具包。
- **`!!js` 表达式作用域**：`cordis-primer.zh.md` 明确指出，`@deepseek-ai/cordis-plugin-include` 将 `!!js` 解析为表达式节点后，Loader 仅在插件 `config`（按插件上下文插值）与挂载决策时的 `disabled`（按 loader 上下文插值）内求值，其余条目元数据保持字面量；按环境选择插件必须使用 overlay。
- **v0.3.0-rc.3 编排收敛**：`upgrade-guide/v0.3.0-rc.3/workflow-ralph-removal/guide.zh.md` 记录了 DSH 移除内置 `workflow`（JS 编排）与 `ralph`（每 Round 新开 Agent）工具及执行引擎的决策。已有 Session 仍可打开并保留历史工具调用记录，但新编排改由插件自行组织步骤并经 `delivery: 'caller'` 等待 `subagent` 激活。

### 2.2 Agent 轮次、步骤生命周期与工具执行流水线

DSH 将一次用户交互拆为**轮次（Turn）**与**步骤（Step）**：一个步骤 = 一次模型请求 + 它触发的工具执行；一个轮次包含零个或多个步骤（首次领取被 `agent/pre-step` 拒绝或重写为空时，轮次以零步骤关闭）。

```mermaid
sequenceDiagram
  participant User as "User / 队列"
  participant Driver as "AgentLoop Driver"
  participant Prompt as "ctx.systemPrompt"
  participant Hooks as "Hook / Compaction"
  participant LLM as "ctx.llm"
  participant Tools as "ctx.tools"
  participant Session as "Session (只追加日志)"

  User->>Driver: followup / steer / inject
  Driver->>Session: "turn/start"
  Driver->>Prompt: "system-prompt/assemble (携 ToolStep)"
  Driver->>Hooks: "agent/pre-step (waterfall)"
  Hooks-->>Driver: "reject 或 enter(messages, startsRequestSeries?)"
  alt 获准进入步骤
    Driver->>Session: "step/start"
    Driver->>Hooks: "agent/request (已弃用, 仅调控制参数)"
    Driver->>LLM: "prepareCall(config, signal)"
    Note over Driver,LLM: 任一异步阶段取消均不提交 system/user
    Driver->>Session: "system/message 协调 + user/message 准入"
    Driver->>Session: "request/header 与 request/context (按需)"
    Driver->>Driver: "deriveMessages() 派生并冻结请求"
    Driver->>LLM: "llm/stream (waterfall)"
    alt 最终失败或流内错误
      Driver->>Session: "assistant/attempt (嵌入紧凑流)"
      Driver->>Hooks: "agent/request-error (waterfall)"
      Note over Driver,Hooks: 仅 surface 替换代数前进时重试
    else 请求成功
      Driver->>Session: "assistant/message (嵌入紧凑流)"
      Driver->>Tools: "按 executionMode 屏障+有界滚动池调度"
      Tools-->>Session: "tool/call -> tools/* 流水线 -> tool/result"
    end
    Driver->>Session: "step/end"
  end
  Driver->>Hooks: "agent/turn-stopping (serial)"
  Driver->>Session: "turn/end"
```

**工具执行流水线的严谨分层**（来源：`tool-execution-pipeline.zh.md`）：
每一次工具调用（包括 PTC 模式的 `run_code` 传输及其序列化子调用）都经过同一条 `ctx.tools.execute()` 流水线：
1. 调用前先落盘 `tool/call` 并渲染 UI 待处理卡片；
2. **`tools/pre-execute` waterfall**：承载通用钩子、权限与沙箱策略，返回 `allow`、`deny` 或 `ask`；
3. **`ctx.approval` 一次性询问**：当策略返回 `ask` 时触发；缺失或不可应答一律 fail-closed 视为拒绝；
4. **单调守卫（Monotonic Guards）**：位于审批**之后**、执行之前，不可被策略监听器重排；只允许 `deny` 或弃权，保护不可突破的所有者身份/策略边界；
5. **`tools/execute` waterfall**：环绕分发关注点（超时、重试、指标）；真正执行工具体时，文件写入/编辑还会触发 `fs/write-intent` / `fs/edit-intent`（先读后编辑守卫），工具可发射自有日志事件（`todo/write`、`fs/observed`、`hook/invoked`、`hook/result`、`tool/ptc-dispatch`）；
6. **`ToolDefinition.projectContent` → `tools/post-execute` waterfall → 无损 JSON 快照**：若任何阶段抛异常或快照失败，先归一化为 `isError` 结果；
7. **`ToolDefinition.finalizeContent` → `tools/result` 同步通知 → `tool/result` 落盘**：`finalizeContent` 是随快照固定的同步、仅限内容的不变式；随后的 `tools/result` 观察的是不可变、可 JSON 无损表示的权威结果。PTC 子调用还会省略 `additionalContexts`，以保持调用与结果相邻。

### 2.3 API Gateway 与 Typert 双侧严格契约

`api-gateway.zh.md` 展示了 DSH 如何处理 Host（Node）与 Client（浏览器）之间的强类型 RPC 与双向流，彻底避免运行时手写同步胶水代码：
- **显式标记与双 face 隔离**：只有标记 `@Remote`（调用根服务）或 `@RemoteScope(key)`（经作用域 Context 取服务）的公开非静态实例方法才暴露给 Client；Host 与 Client 的 TypeScript 编译进入完全独立的 `ts.Program`，严禁相互导入对方 Context 合并。
- **构建期严格生成**：`scripts/generate-typert.ts` 在包编译前以 Host aggregate 为种子分析装饰器签名，向各业务包 `lib/` 写出 `typert.host.{js,d.ts}` 与 `typert.remote-client.{js,d.ts,d.ts.map}`（含 declaration map，编辑器可从 Client 调用直跳 Host 实现）。Client 端使用具体函数挂载到 `ctx.remote.<namespace>`，**不使用 JavaScript Proxy**。
- **访问控制前置与冷恢复**：Gateway 在每次调用时解析实时服务与描述符（不缓存业务对象）。对非 owner Peer，**先**解析调用涉及的资源并询问 `ctx.remoteAccess.decide()`；被拒调用**不解析任何 lookup，也不激活 Agent**。通过校验后才用生成的 codec 校验 wire 参数，并经 `TypertLookupMap`（如 `agentId` → `Agent`）解析对象。`session` 与 `agent` 查找由 `api-session-controller` 负责自动冷恢复与并发去重，失败时抛自有 `RemoteError`（`session/not-found`、`session/agent-busy`）。
- **SRC 开发回退的防降级保护**：源码启动（`tsx`）时允许基于 decorator 元数据的弱校验 SRC 描述符运行，但 Client 严格拒绝挂载缺少 codec 的 SRC 描述符；且 Host 上已注册过的严格 endpoint 热卸载后**不会降级回 SRC 推断**。
- **双向流多路复用**：`@Remote({ mode: 'stream' })` 复用 `/api/remote.mux` WebSocket，上行客户端帧经生成的 `In` codec 校验后才进入 `this.ctx.invocation.uplink<In>()`。

### 2.4 九大核心子系统契约拆解

| 子系统 | 文档定位与核心包 | 关键数据结构与不变量 |
|---|---|---|
| **核心 (`core` & `scope`)** | `subsystems/core.zh.md`、`scope.zh.md` | `AgentHandle` 的 `dispose()` 是排他能力（先停循环、等待退出、注销并移除 Session，再拆作用域）；`Agent` 统一 `send()` 并派生 `followup`/`steer`/`inject`；全仓复用 6 个 `…Map → derived-union`（如 `SessionEventMap`、`ContentBlockMap`、`TurnEndReasonMap`）与 `Branded<B>` ID；`TurnBoundaryProjection` 无须活跃 Agent 即可读取轮次/步骤边界。 |
| **会话与持久化 (`session` & `persistence`)** | `subsystems/session.zh.md`、`persistence.zh.md`、`persistence-catalog.zh.md` | 仅 5 类 `SurfaceEventType`（`system/message`、`developer/message`、`user/message`、`assistant/message`、`tool/result`）可带 `surfaceOp`（`append` 或 `{ op: 'replace', startSeq, endSeq }`）并进入模型历史；事件信封默认**必选**，仅纯信息记录可标 `ignorable?: true`，读取器遇到未知必选事件必须拒绝重建。持久化经 `SessionHandle` 单写者句柄访问；JSONL 使用不可变 generation 路径（v0 为 `session.jsonl[.zstd]`，v1+ 为 `session.vN.jsonl[.zstd]`），绝不原地重命名/替换/删除。 |
| **压缩 (`compaction`)** | `subsystems/compaction.zh.md` | `compaction/start` / `compaction/summary` / `compaction/end` 均为 `log-only`，不扩展 `SurfaceEventType`，摘要本体承载在带 `surfaceOp: replace` 的 `user/message` 上。`shadowedRange` 是 **surface 位置跨度**而非数值区间（`start` 可能大于 `end`），`shadowedSeqs` 才是权威集合。触发顺序固定：先可选 `ctx.toolResultPruner` 剪枝并重新计量，再生成摘要；`agent/request-error` 仅处理规范溢出，且**仅当 surface replacement generation 前进时**才返回重试。摘要默认复用产生最新助手消息的路由，防止首次请求即溢出的新目标自举失败。 |
| **审批 (`approval`)** | `subsystems/approval.zh.md` | `ApprovalOutcome` 闭合为 4 值：`allowed-once`（唯一放行）、`rejected`、`cancelled`、`unavailable`（缺失/抛错/不合规应答者一律 fail-closed）。按会话 `ApprovalPolicy` 为 `ask` 或 `never`（`never` 在 waterfall 前硬截断，连 `prepend` 应答者也无法绕过）。`ApprovalRequest` **有意省略工具参数**，UI 通过 `callId` 关联已流式呈现的调用卡片，避免参数副本漂移。每次询问强制写入配对的 `approval/asked` 与 `approval/decided` 仅日志审计事件，策略切换则通过带来源 `user/message` 运行时上下文快照告知模型，不触碰系统头节点。 |
| **沙箱 (`sandbox`)** | `subsystems/sandbox.zh.md` | `ConfinedArgv` 携带包装后 `argv`、执行完整度及两套正交分类器：`denialSignatures`（沙箱正常工作并阻止访问）与 `runnerFailureRules`（`RunnerFailureRule`：可选 `allowedExitCodes` + 整行精确排除 `informationalLines` + 不区分大小写逐行匹配 `fatalSignatures`）。后端缺失或无法准备主机状态时抛 `SANDBOX_UNAVAILABLE` / `SANDBOX_PREPARATION_FAILED`，**受限策略下严禁静默无隔离透传**。 |
| **Agent Teams (`agent-team`)** | `subsystems/agent-team.zh.md` | `TeamId` 品牌化根 `SessionId`，`TeamTaskSnapshot` 通过递增 `revision` 做 compare-and-set 变更，要求 `blockedBy` 无环；`writeScopes` 仅是**提示性路径前缀，不是锁**。成员改用普通 subagent 消息通信（历史名册与邮箱仅保留兼容性解码，不再投递）；**任务变更不会唤醒空闲代理**。`setEnabled` 仅根 Session 可调，立即生效再等待刷盘；持久性未知时抛 `TEAM_TASK_PERSISTENCE_UNCONFIRMED`，重试前必须先读回。 |
| **Conversation 组装 (`conversation`)** | `subsystems/conversation.zh.md` | Client 端在 `SessionEventLikeEntry`（持久事件或瞬态 `assistant/live-chunk`）与 `ui-chat` / `ui-trajectory` 等 Target View 之间引入 target-neutral 的 `ConversationNodeAssembler`。支持按 `(kind, id)` 增量折叠、前序依赖 `reader.previous()`、`GroupDefinition` 分组索引与增量 Flush 失败回退（全窗口重放并抛 `rebuilt: true`）。明确禁止 append 热路径扫描完整事件窗口。 |
| **桌面与浏览器操作 (`computer-use` & `browser-use`)** | `subsystems/computer-use.zh.md`、`browser-use.zh.md` | 两者均采用“独占单提供方槽位”服务（拒绝任何第二次注册）。`computer-use` 提供 macOS Swift / Windows .NET 原生辅助功能与实验性 Cua Driver 提供方，并能以 `dsh --profile cua-mcp` 反向暴露 `cua_get_api_reference` / `cua_run_code` / `cua_reset` 给其他 Harness；但明确**不为单个 Session 预留桌面，且取消无法撤销已发送的键鼠输入**。`browser-use` 集成 Playwright MCP、Chrome DevTools MCP 与 Stagehand，区分“启动模式”（随 Session 释放关闭，fork 建新状态）与“附加模式”（保留给单个 Session，拒绝并发附加，清理仅断连）。 |
| **Claude Code 模组桥接 (`claude-code-mods`)** | `subsystems/claude-code-mods.zh.md` | 基于 Claude Code 2.1.287 的实验性桥接：`defineMod` 包装后按普通插件挂载，不读 `plugin.json`/`hooks.json`；**无沙箱**（模组拥有宿主 Node 进程全部权限）；`tool.call` 位于 DSH 权限决定之后，`next()` 只执行一次且**拒绝改写已入日志的工具参数或工具名**；对永不触发的事件在加载时发警告，对未实现的 `$` 成员直接拒绝。 |

### 2.5 四篇事故复盘（Postmortem 0001–0004）深度解剖

手册中最具工程含金量的部分之一是坦诚记录的 4 篇系统性事故复盘——每篇都揭示了“为什么单测与门禁全绿，缺陷依然逃逸进真实路径”：

| 编号 | 故障现象 | 根因机制 | 为何所有测试都放过了它 | 固化的防护措施 |
|---|---|---|---|---|
| **0001** | ACP 服务器连接 Zed 时在 `session/new` 与 `session/load` 均报 `cannot get property "agents"/"sessionPersistence" without inject` | **两个独立 Bug 共用同一报错**：① 模块多写了 `export default apply`，Cordis Loader 的 `unwrapExports` 优先取 `.default` 裸函数，丢弃了同级命名导出 `inject`/`name`/`Config`；② `AgentLoop.resume()` 直接读 `this.ctx.sessionPersistence`，经外部 `shadow` 代理触发**仅向祖先遍历**的 fiber 查找（目标服务在兄弟分支） | 内存单测用 `ctx.plugin({ name, inject, apply })` 手动传 `inject`（绕开 Loader 的 `unwrapExports`），且平铺挂载在根上下文（走 `!runtime` 直接查全局 store 绕开 shadow 遍历）；100% 行覆盖率毫无意义；本地 e2e 还因缺少 `TSX_TSCONFIG_PATH` 静默回退到陈旧 `lib/` | 删 `export default apply`；可选服务改用拓扑无关的 `ctx.get('sessionPersistence')`；新增无 API key 的真实 stdio/Loader `session/new` e2e 并设置 `TSX_TSCONFIG_PATH`；将“测试真实入口路径”写入 `docs/testing.md` |
| **0002** | 7 个文件系统快照场景和 1 个混合编辑场景调用 `read`/`write`/`edit` 全报 `UNKNOWN_TOOL`（永久禁用） | 在 `cordis.yml` 写了 `disabled: !!js ...`，但当时 Loader 只在 `entry.options.config` 内插值 `!!js`，`disabled` 直接做真值判断；原始表达式对象为 **truthy**，文件系统插件在所有模式下被禁用 | YAML 语法合法无诊断；快照刷新工具把确定性回放的 `UNKNOWN_TOOL` 失败卡片当成新预期输出直接覆盖提交，未做语义断言 | 改用显式固定全权限 overlay `fs.cordis.yml`；文档明确 `!!js` 作用域（后扩展支持 `disabled`）；新增 `verify-cordis-config` 静态扫描 YAML；`dsh-session-snapshot` 禁止提交含 `UNKNOWN_TOOL` 的预期输出 |
| **0003** | Web Agent 修改主题后，先甩锅让用户自验，再启动裸 Vite（ports 5173，`window.__DSH_BOOT__` 缺失白屏）凭 HTTP 200 报成功，最后新起替代 `dsh web`（3334）自验，全程没碰用户打开的 3081 | 运行时未向模型暴露当前 GUI 身份、规范 URL 与更新模式；模型把空的工作区 cwd 当成应用目录，把 HTTP 200 / 构建成功 / 启动 manifest / 替代服务当成等价事实，并用 shell `&` 绕开受管后台任务生命周期 | 首个回归测试也犯了同类错：超时杀死 Vite 后的非零退出被断言误判为“快速失败”，未检测是否短暂绑定过端口 | 在 `app:web-surface` 提示词段落与 `$DSH_WEB_URL` 暴露规范环回 URL；`apps/web` 独立 Vite 模式在配置阶段拒绝启动，测试插桩 `Server.listen()` 确认零端口绑定；验收强制基于外部真实 origin 与日志 |
| **0004** | 在 Landlock ABI 较旧内核上，`ripgrep` 无匹配退出码 1 等正常结果被误报为 `SANDBOX_UNAVAILABLE`，且搜索层又将其吞成通用 `SEARCH_FAILED` | launcher 部分强制执行时会打印信息性通知 `landlock-run: partial enforcement (older Landlock ABI)`，harness 仅用前缀 `landlock-run: ` + 任意非零退出就判为 launcher 失败；而旧版 bash 搜索捕获除中止外所有错误并覆写成 `SEARCH_FAILED` | 单测 mock 要么无通知要么纯致命；真实内核测试在完整 ABI 主机上覆盖不到通知、无内核时自行跳过；搜索单测 mock 了原始 spawn 错误而非真实沙箱抛出的结构化错误 | 引入 `RunnerFailureRule`（Landlock 门控退出码 125 + 精确排除信息性通知行 + 逐行致命签名）；前后台共用同一返回证据的分类器；`dsh-tool-fs-search` 经 `ctx.subprocess` 运行打包 ripgrep；新增 `partial-landlock.spec.ts` 与固定快照场景 |

### 2.6 防御性模式与与 DS-01 / DS-16 / DS-02 的契约衔接

`defensive-patterns/` 将 5 类制品的评审规则收口为 **49 条强制要求**（`general` 16、`client-components` 14、`conversation-and-session` 9、`package-surface` 7、`remote-and-api` 3），全部归结为五条思想：**把正确性显式化、只留一个真相、走注册面扩展、把改动面压成评审面、要求可证伪与可复算**。

从 DeepSeek 同代文档序列看，`DS-19` 是概念设计与形式化理论在工业代码库中的精确契约落点：
- **衔接 [DS-01](DS-01-dsh-everything-is-plugin.md)（v0.1“一切皆插件”）**：`DS-01` 提出按插件集合切换标准/PTC/极简/创造模式与 append-only Trajectory；`DS-19` 将其落实为 204 个可配置包、`dsh-base` + 模式组合包分层、统一 `dsh` 启动入口、139 个 `ctx.*` 入口以及带 SHA-256 类型指纹的 65 种持久化事件。
- **衔接 [DS-16](DS-16-paper-cordis.md)（Cordis 论文）**：`DS-16` 给出可逆效应（`ctx.effect()`）与响应式余效应（`inject`）的形式化模型，并警告运行期不自动验证逆操作完备性；`DS-19` 的 `cordis-primer.zh.md`、`postmortem/0001`（`export default` 与 shadow 祖先遍历陷阱）以及 `defensive-patterns/package-surface.zh.md` 展示了该理论在真实 Node Loader、HMR 和跨 fiber 代理中的精确工程边界。
- **衔接 [DS-02](DS-02-super-agent-architecture.md)（Super-agent 探索原型）**：`DS-02` 讨论多信道连续实体、Fast/Slow Path、Inline & Spill 与双层调度；`DS-19` 的 `spill.zh.md`、`im.zh.md`、`webhook.zh.md`、`schedule.zh.md`、`jobs.zh.md`、`agent-team.zh.md` 与 `subagent.zh.md` 给出了生产版运行时对应的持久事件契约，同时也显式记录了与早期实验不同的取舍——例如 Agent Teams 弃用独立邮箱而回归普通 subagent 消息。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：`DS-19` 是软件架构与接口参考手册，**不包含模型跑分或 A/B 性能基准实验**。下表汇总手册中可直接核验的**系统规模统计、架构清点数据与真实工程事故案例**作为证据台账。

| 实验 / 案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 语料与仓库参考规模 | `deepseek-ai/deepseek-harness` 固定快照（commit `9e7a0955`）中文文档集 | 无（版本快照清点） | **133** 份 Markdown，**3,090,014 B**；子系统目录 **72** 项；防御性规则 **49** 条 | `manifest.json`、`subsystems/README.zh.md`、`defensive-patterns/` | 仅覆盖中文文档与固定提交，未收录源码实现与其他语言文档 |
| 服务与 Seam 分布 | `capability-seams.zh.md` 表内所有 `ctx.*` 入口 | 无（静态提取） | 共 **139** 个 `ctx.*` 入口：`core` **67**、`seam` **41**、`service` **30**、`bundle` **1** | `capability-seams.zh.md` | 包含实验性包；具体 profile 实际激活数量取决于组合配置 |
| 持久化事件与配置目录规模 | 源码自动生成目录（含 `verify-*` 漂移检查） | 无（静态提取） | `persistence-catalog`：**65** 个 `event:*` 指纹（**36** 个前缀族）、**690** 个解析类型；`config-catalog`：**204** 个带配置包；`tool-catalog`：**37** 个包、**86** 个工具条目 | `persistence-catalog.zh.md`、`config-catalog.zh.md`、`tool-catalog.zh.md` | 不含外部树外插件与实验性记录目录（另列 6,972 B） |
| 事故 0001：ACP 连接崩溃 | `dsh --profile acp` 连接真实 Zed 编辑器 | 178 个单测全绿、**100%** 行覆盖率 | 真实 `session/new` 与 `session/load` 均 **100% 崩溃**（两个独立根因隐藏于同一报错） | `postmortem/0001-*.zh.md` | 证伪“高行覆盖率 = 可交付”，不代表所有 Cordis 插件均存在相同问题 |
| 事故 0002：文件系统工具静默禁用 | ACP 快照套件（文件系统 + 混合编辑场景） | 单元/快照/构建/hygiene 全绿 | **7 个**文件系统场景 + **1 个**混合编辑场景调用返回 `UNKNOWN_TOOL` 被错误刷新为预期 | `postmortem/0002-*.zh.md` | 仅发生在误将 `!!js` 用于未插值元数据字段且未加语义断言的快照刷新中 |
| 事故 0003：GUI 验收目标漂移 | `session-3eb796c2` 真实会话（原 GUI 端口 `3081`） | 裸 Vite `5173`（HTTP 200）与替代服务 `3334` | 连续出现 **3 个**误判：让用户自验、白屏误报成功、测错端口；直至第 5 轮由用户确认 `3081` 已更新 | `postmortem/0003-*.zh.md` | 属个案事件日志取证（seq `30939`–`34681`），不代表模型在具备 `$DSH_WEB_URL` 后的错误率 |
| 事故 0004：Landlock 误归类 | 旧 ABI 内核下 `landlock-run:` 通知 + 子进程非零退出 | 无通知 / 纯致命前缀 mock 测试 | `ripgrep` 无匹配退出码 `1`、`false` 等正常受限结果被误报为 `SANDBOX_UNAVAILABLE` 或 `SEARCH_FAILED` | `postmortem/0004-*.zh.md` | 未削弱安全约束；影响为可用性与诊断完整性，且作者坦陈带内 stderr 仍可被恶意子进程伪造 |
| Claude Code 模组兼容性评估 | 基准 Claude Code `2.1.287` + `anthropics/claude-code` (`52c7644`) 4 个官方示例模组 | 博文 3 个模组 vs 仓库 4 个模组 | 博文 **3/3**（Token Weather / Blast Radius / Replay Theater）可运行（后两者无面板降级到横幅）；仓库 **0/4** 可运行（`diff` 约 570 文件、`agents-md`、`sec-default`、`telemetry`） | `subsystems/claude-code-mods.zh.md` L88–L98 | 仓库 4 个模组均因缺少 `settings.read` / `telemetry.*` / `Pane` / 托管层事件而不可运行，属诚实边界报告 |

### 3.2 原文图表与本地资产索引

DS-19 无独立 PNG/PDF 插图，其可视化资产以内嵌 **Mermaid 图 / ASCII 流程** 与 **manifest 清单** 形式存在：

| 资产 / 内嵌图位置 | 类型 | 回答的核心问题 |
|---|---|---|
| [manifest.json](../../../raw/deepseek/handbook/manifest.json) | 本地 JSON 清单（66,230 B） | 固定快照的 133 份文档路径、SHA-256、Git blob、源仓库 commit 与 MIT 许可证明 |
| [architecture.zh.md](../../../raw/deepseek/handbook/docs/architecture.zh.md#L83-L104) | ASCII 轮次流程图 | 持久会话事件、实时 `agent/*` 事件与能力事件如何在一次 Turn/Step 中穿插 |
| [agent-lifecycle.zh.md](../../../raw/deepseek/handbook/docs/agent-lifecycle.zh.md#L10-L84) | Mermaid `sequenceDiagram` | 从 `followup` 到 `turn/end`、`assistant/attempt`、`request-error` 重试的完整时序 |
| [tool-execution-pipeline.zh.md](../../../raw/deepseek/handbook/docs/tool-execution-pipeline.zh.md#L10-L64) | Mermaid `flowchart TD` | `tools/pre-execute`、`ctx.approval`、单调守卫、`tools/execute`、`projectContent`、`tools/post-execute`、`finalizeContent`、`tools/result` 的完整分支与异常归一化 |
| [capability-seams.zh.md](../../../raw/deepseek/handbook/docs/capability-seams.zh.md) | Mermaid `flowchart LR` + 总表 | 139 个 `ctx.*` 服务的定义包、实现包与直接消费方依赖图 |

### 3.3 重要外部链接与延伸资源

筛选自全量 133 份手册文档（剔除 `127.0.0.1`、`*.example` 占位地址与徽章图片后，共 **10 处**真实外部参考资源）：

| 外部链接 | 出现位置 | 作用与内容 |
|---|---|---|
| <https://deepseek-harness.github.io/deepseek-harness/reference/> | `manifest.json` | DSH 官方在线中文/英文参考手册入口 |
| <https://github.com/deepseek-ai/deepseek-harness> | `cordis-tutorial/*.zh.md` | DSH 开源主仓库（MIT 协议） |
| <https://github.com/deepseek-ai/deepseek-harness/blob/HEAD/packages/boot/remote-config/README.md#reading-and-subscribing> | `subsystems/boot.zh.md` | `remote-config` 读取与订阅规范说明 |
| <https://github.com/deepseek-ai/dsh-libreoffice-kit> | `subsystems/office-kit.zh.md` | Office Kit 上游渲染与重算引擎仓库 |
| <https://github.com/shigma/schemastery> | `cordis-tutorial/05-config.zh.md` | Cordis 插件配置使用的 Schema 校验库 |
| <https://standardschema.dev/> | `cordis-tutorial/05-config.zh.md` | Standard Schema 跨库校验规范 |
| <https://json-schema.org/draft/2020-12/schema> | `tool-catalog.zh.md` | 工具输入 Schema 遵循的 JSON Schema Draft 2020-12 |
| <https://code.claude.com/docs/en/plugins/mods/reference> | `subsystems/claude-code-mods.zh.md` | Claude Code 2.1.287 模组参考文档（兼容性逐行对照基线） |
| <https://claude.dev/blog/getting-started-with-claude-code-mods/> | `subsystems/claude-code-mods.zh.md` | 2026-10-01 发布的 Claude Code mods 入门博文（3 个示例模组来源） |
| <https://github.com/anthropics/claude-code/tree/main/mods/diff> | `subsystems/claude-code-mods.zh.md` | 被 DSH 逐个阅读评估的外部模组源码（`52c7644`） |

---

## 4. 产品与 UX 视角提炼

1. **同一份事件流驱动多视图（Chat vs Trajectory）与增量流式体验**：通过 `ui-conversation` 把持久事件与瞬态 `assistant/live-chunk` 统一为 `SessionEventLikeEntry`，让面向普通用户的对话视图和面向调试者的轨迹视图共享同一套身份路由与位置索引，切换视图不重开历史流；且支持 `animation-frame` 合批发布避免高频 delta 拖垮渲染。
2. **审批卡片拒绝“参数副本漂移”**：`ApprovalRequest` 不再拷贝工具参数，而是通过 `callId` 直接挂接已流式呈现的工具调用卡片。用户看到的参数和最终执行的工具参数只有一个真相源。同时对无应答者/异常/超时一律 fail-closed（`unavailable`），`never` 预设在最前层硬阻断，确保无人值守场景的确定性体验。
3. **诚实呈现跨环境边界与降级状态**：
   - 在 `computer-use` 中明确标注系统权限状态（辅助功能/屏幕录制）、每会话活跃应用状态（`running` / `done` / `inactive`），且不假装取消能撤回已发出的键鼠动作；
   - 在 `claude-code-mods` 兼容性页直接以表格列出“不支持的 4 个官方仓库模组”与无面板时回退到横幅的行为（`{ isPlaced: false }`），加载未知或永不触发事件时显式发警告而非静默吞掉；
   - 在 `postmortem/0003` 后将当前 GUI 的规范环回 URL（`$DSH_WEB_URL`）和更新模式写入 `app:web-surface` 提示词区段，防止用户被迫替 Agent 当肉眼验收器。
4. **交付物与工作区隔离清晰**：`deliverables`（`PresentedFile` + Git 快照 `WorkspaceChangesSummary`）与 `working-directory` 分开建模——改变工作目录只更新执行路径与模型上下文，不篡改原始项目标识、沙箱写入根目录或已有进程目录。

---

## 5. 工程与生产落地提炼

1. **用 `…Map → derived-union` 和编译期 `Branded<B>` 支撑百包扩展**：六个核心判别联合（如 `SessionEventMap`、`ContentBlockMap`）支持插件无侵入声明合并，`switch` 分支可做穷尽检查；`SessionId`、`ToolCallId`、`ApprovalRequestId`、`JobId`、`TeamTaskId` 在编译期互斥，杜绝把 `SessionId` 误传给 `ToolCallId` 的低级事故，而运行时零额外开销。
2. **把“文档 drift”与“持久化破坏性变更”变成 CI 门禁**：
   - `verify-type-equiv` 保证子系统手册中的 `ts type-equiv` 声明与源码等价；
   - `verify-cordis-catalog`、`verify-persistence-catalog`、`verify-cordis-config`、`verify-application-entrypoints` 分别守住 API 签名、持久化类型 SHA-256 指纹、YAML `!!js` 误用与启动入口旁路；
   - `persistence-catalog.zh.md` 对所有根持久化类型计算规范化 SHA-256（忽略注释/别名/只读修饰符，敏感于字段/类型/可选性/元组顺序），让评审者能精确区分排版改动与破坏性 schema 变更。
3. **日志不可变 + 失败关闭的恢复哲学**：
   - JSONL 采用不可变 generation 文件（`session.vN.jsonl[.zstd]`），写 open 迁移只在新文件排他发布，绝不覆盖源日志；
   - 未知且未标 `ignorable: true` 的事件必须拒绝重建（宁可拒绝恢复，也不静默丢事件继续跑出受损会话）；
   - `compaction/start`–`end` 用锁首尾夹住全过程，崩溃遗留的未闭合锁可被明确检出；`session/end-seed` 划清陈旧生命周期证据的边界。
4. **“证据合取”替代“前缀匹配”**：`postmortem/0004` 的 `RunnerFailureRule` 是一条可直接迁移到任何包装器/沙箱/CLI 适配层的工程原则——先校验退出码门控，再按整行精确匹配排除无害信息通知，最后匹配致命签名；同时下层 seam 抛出的结构化错误（如 `SANDBOX_UNAVAILABLE`）绝不能被上层用模糊通用错误（如 `SEARCH_FAILED`）吞掉。
5. **至少一条测试必须穿透真实交付入口**：`postmortem/0001` 与 `0002` 证明，内存 mock、手工 `ctx.plugin()` 构造和刷新后的快照都无法验证真实的 Loader 导出规范化、fiber shadow 遍历和 YAML 插值语义。应专门维护**无需 API key 的真实进程/Loader 端到端测试**，并在子进程中锁定 tsconfig 解析路径（如 `TSX_TSCONFIG_PATH`），避免静默回退到旧构建产物。

---

## 6. 原文局限、隐含前提与未决问题

1. **缺乏量化性能、延迟与成功率数据**：作为参考手册，DS-19 完全没有报告不同 profile 的启动耗时、内存占用、`deriveMessages()` 重放延迟、compaction 召回率或 ToolStep 并发池吞吐数据，无法仅凭本手册做容量规划或性能对比。
2. **带内 stderr 归因的固有安全上限**：`postmortem/0004` 明确坦承，只要归因仍走带内 stderr，受限子进程就可以故意伪造退出码 125 + 致命 `landlock-run:` 行来制造误归因或可用性拒绝（DoS）；真正的根治需要**带外状态协议**，手册将其列为独立加固工作。
3. **跨进程与跨产品边界尚未完全闭合**：
   - `computer-use` 不为单 Session 锁定桌面，多 Session 或独立进程同时操作桌面需要调用方自行协调；
   - `browser-use` 的 Stagehand AI 辅助操作仍使用其显式配置的原生模型，与 DSH 模型路由、凭据复用、底层请求捕获及用量计量集成均明确标注为**暂缓工作**；
   - `claude-code-mods` 桥接**完全没有沙箱**（拥有宿主进程全部权限），且对 `tool.call` 前的参数改写、热重载、`Pane` 停靠和 4 个官方示例模组均尚不支持。
4. **lookup 策略粒度较粗**：`api-gateway.zh.md` 边界一节明确承认，Typert 的 lookup 策略按 key（如 `agent`、`session`）全局配置，因此所有同名参数共享冷恢复行为；“只接受 live 对象”的逐参数或逐 endpoint 策略**尚不存在**。
5. **快照语料自身的不完整性**：`manifest.json` 注明仅收录固定 commit 的中文文档树；文中大量相对链接指向的包 `README.zh.md`、`src/*.ts`、`.agents/notes/*` 与 `docs/core-guidelines/` 未随本次语料归档，因此部分内部实现细节（如 `dsh-compaction-basic` 的具体阈值公式、默认保留尾部 token 数、具体 retry 退避策略）无法在本仓库离线核验。
6. **单机/本地假设较强**：虽然存在 `ssh`、`exec-host` 与 `Typert` 远程访问控制（`remoteAccess`），但文档中诸如 `dsh-home`、`profiles/desktop`、本地 JSONL 文件锁、`computer-use` 单桌面与 `claude-code-mods` 共享进程 `env` 等关键设计仍以单机或可信宿主为默认前提。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

经逐行核对 [01-全景全书](../../../docs/01-全景全书.md)、[02-产品精要](../../../docs/02-产品精要.md) 与 [03-工程精要](../../../docs/03-工程精要.md) 中的所有命中段落，三书目前已准确吸收了 DS-19 的以下内容：

- **协作与任务板（`agent-team`）**：`01-全景全书` §1.5（L202）设计了围绕任务就绪与并发冲突的分工试验；§8.4（L960）正确指出 12 月 DS-19 改用普通 Subagent 消息（历史邮箱仅作兼容读取）、任务板更新不唤醒空闲队友、写入范围不是文件锁；`03-工程精要` §4.1（L273）补入了旧 `revision` CAS 检测元数据冲突。
- **动态上下文与压缩保护**：`01-全景全书` §2.4（L283、L289）与 §2.5（L314）覆盖了动态快照追加与“替换生效才重试”；`03-工程精要` §2.2（L127）与 §2.4（L157）准确写出了“先可选工具结果剪枝、再摘要、替换代数前进才重试”的保护顺序。
- **工具退役与后台结算**：`01-全景全书` §5.5（L622）记录了 v0.3.0-rc.3 移除 `workflow`/`ralph` 及“旧日志可读、新会话不请求”；`03-工程精要` §1.5（L93）引入了 `job/settled` 晚于 `turn/end` 的故障演练；`03-工程精要` §7.2 加验项 14（L513）与 16（L515）覆盖了插件装卸/冻结窗口拦截与沙箱 fail-closed。
- **GUI 验收复盘 0003**：`01-全景全书` §6.4（L751）、`02-产品精要` §10.1（L461）、`03-工程精要` §5.3（L388）与 §7.2 加验项 15（L514）均准确引用了 `3081` 原页面 vs `5173` HTTP 200 vs `3334` 替代实例，以及超时非零退出被误判为快速失败拦截的教训。
- **定位准确**：`01-全景全书` §10.1（L1058）明确区分了 `DS-05`–`13`（研究原型）与 `DS-19`（DSH 独立版本实现记录）。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **目标书：`01-全景全书` · 建议章节：§5.5 / §6.4 / §7.5（及附录）** — **遗漏 Postmortem 0001、0002、0004 三类系统性失灵模式**：三书高频引用 `0003`，却完全未纳入同样极具普适价值的另外三篇复盘——`0001`（`export default` 丢弃 `inject` + shadow 祖先遍历陷阱，100% 覆盖率仍必崩）、`0002`（`!!js` 未插值对象当 truthy `disabled` + 快照刷新洗白 `UNKNOWN_TOOL`）、`0004`（共享 stderr 前缀导致 Landlock 退出码误归类 + 上层错误吞噬 `SANDBOX_UNAVAILABLE`）。
2. **目标书：`03-工程精要` · 建议章节：§5.3 / §7.2 加验项 16** — **缺 `RunnerFailureRule` 分类规则与带内 stderr 伪造边界**：§7.2 加验项 16 只要求“沙箱后端不可用时拒绝执行”，未提供区分“沙箱正常工作拒绝命令（`denialSignatures`）”与“runner 启动前失败（`allowedExitCodes` + 精确排除 `informationalLines` + `fatalSignatures`）”的可操作设计，也未提示 stderr 作为带内通道无法防恶意子进程伪造致命诊断。
3. **目标书：`03-工程精要` · 建议章节：§1.5 或 §2.4** — **缺事件溯源持久化与压缩实现的四个硬工程契约**：① `SessionEventEnvelope` 默认必选、`ignorable?: true` 才可跳过的 fail-closed 读取约定；② JSONL 不可变 generation（`session.vN.jsonl[.zstd]`）排他发布，绝不原地覆盖；③ `compaction/summary` 中 `shadowedRange` 为位置跨度（可能 `start > end`），须以 `shadowedSeqs` 为准，及未闭合 `compaction/start` 锁与 `session/end-seed` 边界；④ `compaction-basic` 默认复用最新助手消息的路由而非新切换的溢出目标来生成摘要。
4. **目标书：`01-全景全书` · 建议章节：§4.1 / §5.5 / §8.4** — **缺 Typert 双侧强类型网关与 49 条防御性模式治理经验**：三书只概括了 DSH“插件化”，未介绍 Host/Client 双 `ts.Program` 隔离、编译期生成 codec、`ctx.remoteAccess.decide()` 先于 lookup 执行（防未授权激活 Agent）、热卸载不降级回 SRC，以及 `defensive-patterns` 把评审经验固化为五条思想与 49 条正反例规则的做法。
5. **目标书：`02-产品精要` · 建议章节：§4 / §8 / §10.1** — **缺审批与桌面/浏览器/模组兼容的产品契约**：未提炼 `ApprovalOutcome` 四值闭合与“不拷贝参数、靠 `callId` 绑定卡片”的防漂移 UX、`computer-use` 不锁桌面且取消不可撤销已发输入、`browser-use` 启动/附加双模式所有权，以及 `claude-code-mods` 逐项公开不可运行示例模组的诚实降级策略。
6. **目标书：`01-全景全书` §2.4（L283）与 `03-工程精要` §2.2（L127）** — **口径需拆细（避免混淆两种更新路径）**：两处表格均简写为“DSH 动态上下文/PromptContext 快照变化或被压缩移除时追加到保留历史之后”。对照原文（`architecture.zh.md` L112–L116、`subsystems/compaction.zh.md` L11、`subsystems/approval.zh.md` L49），**系统提示词头节点**在压缩摘要后的首次尝试中会经普通 `system/message` 清空增量并重建完整头节点；而**运行时上下文快照**（如审批策略变更）才以带来源 `user/message` 追加到保留历史之后而不触碰 `system/message`。两者对前缀缓存失效范围影响不同，建议拆开表述。
7. **目标书：`03-工程精要` §4.1（L273）** — **团队任务板边界补充**：建议补充 `setEnabled` 仅根 Session 可调（立即生效再等待刷盘，重试不重复追加）以及 `TEAM_TASK_PERSISTENCE_UNCONFIRMED`（任务可见但持久性未知，重试前必须读回）两个易踩坑的契约细节。

---

## 8. 互动学习素材雏形

### 反例场景：100% 单测覆盖率为什么放走了“零能力”插件？

某团队基于类似 Cordis 的微内核开发了一个编辑器桥接插件 `dsh-foo`，单元测试用 `ctx.plugin({ name, inject, apply })` 手工挂载，所有核心分支跑满 100% 覆盖率，CI 全绿。上线后用户连接时立刻报错 `cannot get property "agents" without inject`。工程师排查了两小时，先怀疑是某个复杂的异步竞态或代理 shadow 机制，结果加了一行真实 Loader 路径日志后发现：文件末尾多了一行 `export default apply`，加载器把命名空间模块解包成了裸函数，连带着把 `inject` 整个丢了——更讽刺的是，修复这一行后，下一个 RPC 才真正暴露出藏在兄弟 fiber shadow 遍历里的**第二个** bug（`this.ctx.sessionPersistence` vs `ctx.get('sessionPersistence')`）。

**思考**：如果你的 CI 里只有“构造 mock 对象 + 高行覆盖率 + 带 API key 才跑（CI 跳过）的端到端测试”，哪些故障天生对你隐身？

### 证据判断题

**题干**：根据 DS-19《DeepSeek Harness 中文架构手册》的 `subsystems/compaction.zh.md` 与 `postmortem/0004`，判断以下陈述是否正确：
> “在 DSH 中，当 `compaction/summary` 记录 `shadowedRange: { start: 42, end: 18 }` 时，说明事件日志的 `seq` 发生了回绕或写入乱序故障；此外，在旧版 Landlock 内核上，只要子进程以非零状态退出且 stderr 包含 `landlock-run: ` 前缀，就可以确定是沙箱 runner 在启动子进程前失败了。”

**答案：错误（包含两处事实反转）。**
- **解析 1**：`compaction/summary` 的 `shadowedRange` 是 **surface 位置跨度**而非数值区间；当前一次 `replace` 把一个高 `seq` 的新摘要节点插到较旧范围的位置后，下一次压缩覆盖该节点及其后续旧节点时，`start` 合法地大于 `end`。判断被遮蔽集合的权威字段是按 surface 顺序排列的 `shadowedSeqs`。
- **解析 2**：`postmortem/0004` 正是为了纠正“前缀 + 任意非零退出 = runner 失败”的错误逻辑。旧版 Landlock ABI 会打印无害的精确通知行 `landlock-run: partial enforcement (older Landlock ABI)` 后继续执行子进程，因此必须使用 `RunnerFailureRule`——先门控退出码（Landlock 要求 `125`），再按不区分大小写的整行精确匹配排除信息性通知行，最后匹配致命签名。

### 可动手小练习：设计一条“零密钥 Loader 真实入口 + 错误归因”最小回归测试

为你当前维护的任意一个插件化 Agent 或 CLI 包装工具设计并写出伪代码/测试清单（30 分钟内可完成）：
1. **真实入口冒烟测试**：不构造 mock 插件对象、不使用测试框架私有加载器，而是以真实子进程方式启动 CLI/Loader（锁定源码路径防回退旧构建产物），调用一个**无需模型 API key** 的最小会话创建接口（类似 `session/new`），断言所需服务已正确注入。
2. **包装器错误归因负例**：写一个 5 行 POSIX 包装脚本，先向 stderr 打印一条模拟“部分强制执行/弃用通知”的前缀行，再 `exec` 一个返回退出码 `1` 的无害命令（如 `grep` 无匹配或 `false`）；断言你的上层消费者将其分类为**正常业务退出码 `1`**，而非基础设施不可用；再写第二个脚本打印致命行并 `exit 125`，断言其保留原始结构化错误码而不被上层通用错误覆盖。

---

## 9. 2026-12 终局回望校准

> **分级**：`T3-2026年底终局校准与前沿底座` ｜ **校准日**：`2026-12-21`（对照 `9e7a0955` 快照、四厂纵深与升级后三书）。

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **三元解耦与单一真相源**：会话事实（仅追加 `SessionEvent`）、控制循环（`agent/*`）与策略/执行彻底分离，崩溃恢复靠日志重放而非对话摘要猜测。
2. **机械化护栏优于文字祈祷与单测覆盖率**：`never` 前置硬截断、审批后的 `Monotonic Guards`、`RunnerFailureRule` 证据合取、`verify-*` 门禁与 49 条评审规则，证明可靠性源于 fail-closed 结构与无密钥真实入口 E2E。
3. **参数与验收证据不可漂移**：审批卡按 `callId` 直连调用记录而不拷贝参数；`postmortem/0003` 将 `$DSH_WEB_URL` 写入上下文，杜绝“替代实例 HTTP 200 误验原页面”。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

DS-19 推翻了“特权内核写死循环”“高单测覆盖率保线上可用”“前缀匹配 stderr 判沙箱失败”与“核心默认内置 JS 工作流”等 2024–2025 教条；但作为 **RC/Beta 快照**，其自身也隐含单机可信宿主、缺性能/成本基准、百包维护税等前提：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **内置 JS `workflow` 与 `ralph` 工具** | `v0.1` 默认标准模式开箱内置编排脚本更易上手 | **已退役**：`v0.3.0-rc.3` 移除两者（旧日志可读），改为插件自编排并等待 `subagent` | [DS-01](../deepseek/DS-01-dsh-everything-is-plugin.md) |
| **Agent Team 持久邮箱唤醒** | 9 月实验用持久邮箱自动唤醒空闲队友 | **已收敛**：12 月退回普通 `subagent` 消息（旧邮箱仅兼容解码），任务板更新不唤醒；若重启协作 RL 须重测 | [DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) |
| **“一切皆插件”全仓动态组合** | 百包平台团队 + `verify-*` 门禁 + 49 条规则 | **场景依赖**：`0001–0002` 暴露 Loader/YAML 隐式陷阱；中小团队照搬 139 `ctx.*`/204 包易背高维护税 | [Goog-07](../google-cloud/Goog-07-agent-factory-harnesses.md) |
| **带内 stderr `RunnerFailureRule`** | 依赖退出码 125 与逐行文本签名区分失败 | **上限未闭环**：恶意子进程仍可伪造致命行制造 DoS，多租户强对抗需改带外状态协议 | [Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| **`claude-code-mods` 与桌面集成** | 实验性单机可信宿主、无并发锁诉求 | **成熟度受限**：mods 无沙箱且仓内示例 `0/4` 可运行；`computer-use` 不锁桌面且取消不撤输入 | [Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Anth-11 · 托管 Agent 如何扩展与恢复](../anthropic/Anth-11-managed-agents.md) | Anthropic, 2026-04-08 | **共识（分层不同）**：均外置只追加日志并解耦执行；`Anth-11` 为云端托管节点，DS-19 默认本地不可变 JSONL 代际 | 端侧/可审计开源选不可变 JSONL；弹性多租户选托管日志与代理 Vault |
| [Anth-23 · 重新审视 Claude Code 的最佳实践](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) | Anthropic, 2026-12-16 | **共识 + 反例**：同重确定性护栏；`Anth-23` 承认部分 mod 可压过 Deny，DS-19 将 `tool.call` 置于审批后并锁死单调守卫 | 扩展钩子必须置于权限判定与不可重排守卫之内 |
| [Anth-25 · Claude Code 如何按任务生成工作流](../anthropic/Anth-25-dynamic-workflows-claude-code.md) | Anthropic, 2026-06-02 | **路线分歧**：`Anth-25` 倡导按任务动态生成工作流；DS-19 在 `v0.3.0-rc.3` 退役内置 JS `workflow`/`ralph` | 复杂扇出可用动态脚本，勿把半通用编排写死在核心预设 |
| [Goog-07 · Agent Factory 如何把代码检查提前](../google-cloud/Goog-07-agent-factory-harnesses.md) | Google Cloud, 2026-09-25 | **张力对照**：`Goog-07` 反对从零自建定制 Harness；DS-19 呈现了开源微内核的底座成本（133 篇/690 类型） | 无多宿主分发诉求优先复用框架；做平台再建微内核 |
| [OAI-03 · 用 Shell、Skills 和上下文压缩完成长任务](../openai/OAI-03-skills-shell-compaction.md) | OpenAI, 2026-02-11 | **分歧（可审计性）**：`OAI-03` 走加密压缩黑盒；DS-19 用明文 `surfaceOp: replace` 与 `shadowedSeqs` 索引 | 需离线回溯排障选明文压缩；闭源托管求开箱即用 |

另参见本厂纵深脉络：[DeepSeek 体系纵深报告](../../vendors/04-DeepSeek-体系纵深与全栈演进.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四项待复核问题解答**：
1. **`DS-01` → `DS-17` → `DS-19` 工具与编排演变**：极简模式由 `bash + str_replace_editor` 漂移为仅 `bash`；PTC 的 `run_code` 未退役，子调用统一纳入 `ctx.tools.execute()` 并省略 `additionalContexts`；`workflow`/`ralph` 已在 `v0.3.0-rc.3` 移除（旧日志可读）。
2. **与 Anthropic 横向对照**：DS-19 在明文压缩、无拷贝审批、`RunnerFailureRule` 及公开 mods `0/4` 限制上更显式且 fail-closed；但**带内 stderr 伪造**、**桌面无锁**与**无沙箱插件供应链**仍是行业共同未解难题。
3. **与 `DS-02` / `DS-05`–`13` 原型分叉**：`schedule`/`webhook`/`jobs`/`spill`/`im`/`subagent`/`agent-team` 已沉入主干契约；**外部语义 Watchdog Control Loop**（主干仅传输层停顿超时）与**无 Bash 单 Router 订阅直通**仍留原型阶段。
4. **微内核维护成本**：对照 [Goog-07](../google-cloud/Goog-07-agent-factory-harnesses.md)，139 `ctx.*`/204 包/49 规则净收益仅在高扩展平台型仓库兑现；中小团队更宜复用**不可变日志、单调守卫、`RunnerFailureRule` 与无密钥 E2E** 等局部契约。

**升级后三书与综合落位**：
- **01-全景全书**：[1.5](../../../docs/01-全景全书.md#sec-1-5) · [2.4](../../../docs/01-全景全书.md#sec-2-4) · [2.5](../../../docs/01-全景全书.md#sec-2-5) · [5.5](../../../docs/01-全景全书.md#sec-5-5) · [6.4](../../../docs/01-全景全书.md#sec-6-4) · [7.5](../../../docs/01-全景全书.md#sec-7-5) · [8.4](../../../docs/01-全景全书.md#sec-8-4)
- **02-产品精要**：[10.1](../../../docs/02-产品精要.md#sec-10-1)
- **03-工程精要**：[1.5](../../../docs/03-工程精要.md#sec-1-5) · [2.2](../../../docs/03-工程精要.md#sec-2-2) · [2.4](../../../docs/03-工程精要.md#sec-2-4) · [4.1](../../../docs/03-工程精要.md#sec-4-1) · [5.3](../../../docs/03-工程精要.md#sec-5-3) · [7.2](../../../docs/03-工程精要.md#sec-7-2)
- **跨厂综合**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

**互动学习模块 · 「100% 绿灯排雷台：Loader 与沙箱归因模拟器」**：
- **用户操作**：先跑通右侧全绿 Mock 单测，再依次拨动三个开关——① 启用 `export default apply`（切真实 Loader）、② 模拟旧 Landlock 打印 `partial enforcement` 后 `grep` 退出码 `1`、③ 注入子进程伪造退出码 `125` + 致命行——对比“前缀匹配”与“`RunnerFailureRule` 证据合取”的输出差异。
- **认知反转**：100% 覆盖率仍会放走“零能力”插件；同一 `landlock-run:` 前缀既可能是无害通知也可能是伪造攻击，唯有真实入口无密钥冒烟 + 证据合取（并直面带内 stderr 天花板）才能守住边界。
