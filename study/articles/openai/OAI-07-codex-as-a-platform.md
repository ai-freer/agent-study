---
id: "OAI-07"
vendor: "OpenAI"
title_zh: "把 Codex 接入自己的产品"
title_en: "Codex as a platform: build on the open agent harness"
published_at: "2026-04-16"
era: "E3 (2026.02–2026.06)"
kind: "engineering"
domains:
  - "D5-长程框架与运行时"
  - "D4-工具与技能接口"
  - "D7-安全沙盒与授权遏制"
  - "D1-编排与控制流"
official_url: "https://developers.openai.com/blog/codex-as-a-platform"
raw_path: "raw/openai/oai-07-codex-as-a-platform.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# OAI-07 · 把 Codex 接入自己的产品

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 把 Codex 接入自己的产品 |
| 英文原题 | Codex as a platform: build on the open agent harness |
| 厂商 | OpenAI |
| 发布日期与代际 | 2026-04-16（归档采集日期：2026-12-19） · `E3 (2026.02–2026.06)` |
| 资料类型 | `engineering`（平台架构与集成指南） |
| 架构域 | `D5-长程框架与运行时`、`D4-工具与技能接口`、`D7-安全沙盒与授权遏制`、`D1-编排与控制流` |
| 官方原文外链 | <https://developers.openai.com/blog/codex-as-a-platform> |
| 本地原文链接 | [原文](../../../raw/openai/oai-07-codex-as-a-platform.md)（113 行，10,031 B） |
| 本地附件/图表 | 无本地附件（`assets_count: 0`）；保留 `Figure 1`、`Figure 2` 图注 |
| 现行三书映射 | [01-全景全书 5.3](../../../docs/01-全景全书.md#sec-5-3)（L561, L1106） · [02-产品精要 ≈3.4](../../../docs/02-产品精要.md#sec-3-4) · [03-工程精要 ≈1.1](../../../docs/03-工程精要.md#sec-1-1) |

## 1. 30 秒导读与问题语境

多数人通过 Codex App、CLI 或 IDE 扩展认识 Codex，但本文强调：**这些终端产品只是同一套底层系统的几种外壳**，真正可复用的是开源的 **Codex harness**（管理会话状态、流式执行、工具调用、沙盒/审批策略与跨轮推进）。

核心矛盾在于：把 Agent 带进业务软件（运维看板、安全队列、客服控制台等）时，要么迫使用户离开工作台挤进通用聊天框，要么从零重造运行时。OpenAI 给出的路径是**「复用开源 Harness，保留业务界面主场」**，按控制粒度提供三层接入面：`codex exec`（脚本/CI）、官方 `Codex SDK`（程序化启停/恢复/流式消费）与 `Codex app-server`（产品内嵌、持久会话、中断与审批）。文章以虚构货运示例 **Relay** 演示闭环，并转引了 GitHub/JetBrains、Cisco 与 Thrive Holdings/Crete 的公开案例。

## 2. 原文核心架构与机制拆解

### 2.1 可复用的核心是 Agent Loop，而非单次 Prompt

原文在「The reusable part is the agent loop」一节明确界定了 **Harness** 的边界：一个能干活的 Agent 不只是一段提示词加一次模型回复，它必须具备八项运行期能力——理解任务、跨时间维持上下文、检查相关信息、调用工具、暴露执行进度、处理失败、在必要时请求人类审批、返回可用结果。包裹在模型外围的这套执行系统就是 Harness。

为佐证 Harness 设计本身会显著影响任务结果，原文引用了另一篇 OpenAI 博客（ARC-AGI-3）的一组数据：保留推理状态（retained reasoning）与上下文压缩（context compaction）将 `GPT-5.6 Sol` 的得分从 **13.3%** 提升至 **38.3%**，同时将输出 Token 减少为原来的六分之一（sixfold reduction）。原文未展开该实验的具体实现细节，而是以此支撑一个工程主张：团队不必各自重造运行时，可以从已经处理了以下职责的 Codex harness 起步：

1. **会话状态管理（conversation state）**：跨轮次延续任务上下文与进度。
2. **流式执行（stream execution）**：向外持续输出执行活动而非黑盒等待。
3. **工具调用（use tools）**：接入模型可操作的工具与外部服务。
4. **策略执行（sandbox and approval policies）**：落实预先配置的沙盒边界与审批规则。
5. **跨轮次推进（carry work across turns）**：让多步调查与执行不断线。

在产品接入层面，原文特别指出：**`Codex app-server` 通过带文档的客户端协议暴露上述能力**，应用可以据此完成四类核心协议动作——创建线程（`threads`）、发起轮次（`turns`）、接收事件（`events`），以及处理审批请求（`approval requests`）。

### 2.2 开源边界与三层控制面

在「An open harness developers can inspect and adapt」一节，原文把开源带来的可控性落到三个具体层次，并明确划出了一条容易被忽略的商业/托管边界：

- **界面层（The interface）**：团队可以保留既有的看板、编辑器、队列、地图、业务记录与审批流，而不必把所有交互强行压进通用聊天窗口。
- **上下文与工具层（Context and tools）**：应用只向 Agent 暴露当前工作流相关的系统、文档、数据与操作，包括由应用自身拥有并维护的 **MCP 服务（application-owned MCP services）**。
- **运行边界层（Operational boundaries）**：宿主应用决定五件关键事情——Agent 在哪里运行、可访问哪些文件或工具、哪些动作需要审批、如何观测执行过程、结果如何回写到事实源系统（system of record）。

原文列出的开源组件包括 **Codex CLI**、**Codex app-server** 和 **官方 Codex SDK**（另有 `open-source components guide` 汇总组件清单与仓库位置）。紧接着，原文用单独一句划清边界：**「开源层是 Harness 与集成表面；模型访问与托管服务仍保持分离。」**（*The open-source layer is the harness and integration surface; model access and managed services remain separate.*）这意味着「开源可审查、可改写」并不等于「零托管依赖」或「推理完全离线自包含」。

### 2.3 三层集成选型模型

「Choose the right integration layer」一节是全文最核心的工程决策表。原文没有把 Codex 打包成唯一入口，而是按控制粒度、生命周期归属与交互需求给出三档分层：

| 集成层 | 典型场景 | 核心能力与接口特征 | 生命周期与 UX 控制权 | 不适合的场景 |
|---|---|---|---|---|
| **`codex exec`**（CLI 非交互模式） | 脚本、CI 任务、一次性后台任务 | 运行有边界的 Agent 工作流，返回**结构化输出（structured output）** | 由外部脚本/CI 单次触发并接收结果，无常驻交互 | 需要持续对话、实时打断或界面内审批的交互式产品 |
| **Official Codex SDK** | 需要在应用代码中直接驱动 Codex 任务 | 提供程序化接口，支持**启动（start）、恢复（resume）、流式消费（stream）**任务 | 简化常见程序化工作流，开发者聚焦业务代码调用 | 需要精细掌控本地进程、双向事件流、工具注入与审批弹窗的产品级嵌入 |
| **Codex app-server** | Agent 本身就是产品的一部分 | 连接到**本地 Codex 进程（local Codex process）**，保持会话开启、流式推送事件、**中断工作（interrupt work）**、暴露工具、响应审批请求 | 宿主应用直接控制生命周期与完整用户体验 | 简单的单次 CI 脚本或无状态批处理（引入常驻协议复杂度过高） |

原文用一句非常克制的对比总结 SDK 与 `app-server` 的分工：SDK 简化常见程序化工作流；`app-server` 把生命周期与 UX 的直接控制权交给产品团队。

```mermaid
flowchart LR
    subgraph App["宿主应用 (自有界面 / 业务规则 / 事实源)"]
        UI["业务视图 (看板 / 队列 / 地图 / 记录)"]
        MCP["应用自有 MCP 服务 (读数据 / 写操作)"]
        Rules["策略与审批流 (Operational Boundaries)"]
    end

    subgraph Select["三层接入选型 (按控制粒度)"]
        Exec["codex exec (脚本 / CI / 结构化输出)"]
        SDK["Codex SDK (启动 / 恢复 / 流式消费)"]
        AS["Codex app-server (线程 / 轮次 / 事件 / 中断 / 审批)"]
    end

    subgraph OSS["开源 Codex Harness (可审查 / 可适配)"]
        Loop["Agent Loop (会话状态 / 工具调用 / 跨轮推进)"]
        SBX["沙盒与审批策略执行"]
    end

    subgraph Separate["独立分离层 (非开源核心)"]
        Model["模型访问与托管服务"]
    end

    UI -->|"单次后台触发"| Exec
    UI -->|"程序化任务驱动"| SDK
    UI <-->|"双向协议 (本地进程)"| AS
    Exec --> Loop
    SDK --> Loop
    AS <--> Loop
    Loop <-->|"调用与结果回传"| MCP
    Rules -->|"审批响应与边界配置"| AS
    Loop --- SBX
    MCP -->|"变更后刷新"| UI
    Loop -.->|"独立鉴权与计费"| Model
```

### 2.4 围绕工作流设计软件与 Relay 参考闭环

在「Build software around the workflow」一节，原文反对「给 Codex App 换个 Logo」，并给出三个具体的非聊天框工作流草图：

- **安全分析员（Security analyst）**：保留调查队列、近期告警与受影响服务列表，在**创建修复工单之前**插入审批步骤。
- **客服工程师（Support engineer）**：围绕账号历史、产品日志与内部文档，生成回复草稿供人工审阅。
- **产品团队（Product team）**：在任务看板上，**将某个 Issue 拖入 `ready` 状态**即触发一个范围受限的实现工作流。

在这些设计里，界面同时承担三重职责：**告诉 Agent 用户当前正在看什么（上下文接地）**、**给 Agent 暴露对应的工具（能力接地）**、**给用户一个审阅下一步动作的地方（控制接地）**。

随后，原文用 **Relay**（一个基于 `Codex app-server` 构建的虚构货运运维示例应用）把这个模式具体化为可落地的时序闭环：

```mermaid
sequenceDiagram
    actor User as 运维人员
    participant UI as Relay 货运看板
    participant AS as Codex app-server (本地进程)
    participant MCP as 应用自有 MCP 工具
    participant DB as 业务记录 (虚构示例数据)

    User->>UI: 选中一票货物并点击 "Compare recovery"
    UI->>AS: 创建/续接线程并发起轮次 (注入当前货物上下文)
    AS->>MCP: 调用只读 MCP 工具查询最新运维数据
    MCP->>DB: 读取样本货运状态与备选方案
    DB-->>MCP: 返回当前记录
    MCP-->>AS: 返回数据结果
    AS-->>UI: 流式推送分析活动与备选恢复方案
    Note over UI,User: 涉及改签/重订等高后果写操作，不可静默执行
    AS->>UI: 发起审批请求 (approval request: 重订货运)
    UI->>User: 在业务看板侧边展示待审批变更
    User->>UI: 人工批准重订操作
    UI->>AS: 回传审批通过
    AS->>MCP: 调用写操作 MCP 工具执行重订
    MCP->>DB: 更新货运底层记录
    DB-->>MCP: 写入完成
    MCP-->>AS: 返回执行结果
    AS-->>UI: 推送完成事件
    UI->>DB: 刷新货运业务视图 (保持事实源一致)
```

Relay 展示了一个关键交互转折：**用户并非从空白输入框写 Prompt 起步，而是先选中业务对象，再点击具有明确语义的动作按钮（如 `Compare recovery`）。** 应用把对象上下文传给 Codex，Codex 通过 MCP 获取实时数据并解释选项；一旦涉及「重订货运（rebooking）」这类有后果的写操作，必须经过人工审批；工具改写底层记录后，应用负责刷新业务视图。

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

**说明**：`OAI-07` 本身是一篇平台架构与集成指南博文，**不包含作者在本篇中独立设计并报告的受控消融实验、对照基准表或吞吐/延迟压测数据**。文章中出现的两项量化数字均系**转引其他发布页或试点案例**，下表连同无量化指标的公开落地案例一并列账并严格标注分母与证据边界。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| **ARC-AGI-3 Harness 参数案例**（转引） | 在 ARC-AGI-3 上运行 `GPT-5.6 Sol`；原文未给出任务总数、超时/重试预算及采样次数 | 原文未明写基线设置名称，仅与加入「保留推理 + 上下文压缩」后的配置对比 | 得分 **13.3% → 38.3%**；输出 Token 降至 **1/6**（sixfold reduction） | 第 2 节 `The reusable part is the agent loop`（第 42 行，外链 `how-two-settings-tripled-our-arc-agi-3-scores`） | 属于转引结果，OAI-07 未披露推理保留机制细节、评测脚本版本或是否受基础设施噪声影响；不能直接外推至通用企业 CRUD、运维或客服场景，亦不能替代本团队业务评测 |
| **Thrive Holdings 与 Crete 税务试点**（转引） | 税务申报准备（tax-preparation）工作流，融入从业人员反馈；试点规模 **7,000 份报税表（7,000 returns）** | 原文未披露基线流程、样本分布、抽样方式及是否设并行对照组 | 准备时间减少**约三分之一（about a third）** | 第 6 节 `What developers are building`（第 101 行，外链 `building-self-improving-tax-agents-with-codex`） | 原文未给出返工率、差错率、人工复核耗时占比、单位成本或合规责任划分；无法仅凭「省时约 1/3」推断无人审核可行性或外推至其他受监管行业 |
| **Relay 货运运维示例**（定性工程案例） | 虚构货运看板上的恢复方案对比与审批后重订（`fictional seeded data`） | 无对照组（用于演示集成模式） | 完整串通「对象选择 → 上下文动作 → MCP 查数 → 人工审批 → 写记录 → 视图刷新」 | 第 5 节 `Example: Relay`（第 83–93 行） | 官方明确说明使用虚构种子数据，不证明真实生产环境下的并发冲突、鉴权失效、网络超时或幂等重试表现 |
| **GitHub 与 JetBrains**（定性公开集成） | 将 Codex 接入现有 IDE 工作流 | 无量化指标 | 公开集成案例（原文未披露采纳率或效率变化） | 第 6 节（第 99 行） | 外链 URL 含日期 `2026-07-07`，晚于本文标注发布日 `2026-04-16`（详见第 3.3 节与第 6 节）；正文未说明具体采用的集成层（SDK 还是 `app-server`） |
| **Cisco Cloud Control App Builder**（定性公开集成） | 在 Cisco Cloud Control 内的 App Builder 中嵌入 **Codex SDK** | 无量化指标 | 公开 SDK 落地案例 | 第 6 节（第 100 行） | 仅点名使用了 `Codex SDK`，未披露任务恢复、流式 UI、权限边界或生产稳定性数据 |

### 3.2 原文图表与本地资产索引

本次归档的本地原文 `raw/openai/oai-07-codex-as-a-platform.md` **不含任何本地图片附件**（`assets_count: 0`），但原文正文保留了两条图注（Figure captions），说明原网页存在两张架构/产品示意图：

| 图号 | 本地附件状态 | 原文定位 | 原文图注与推测回答的核心问题 |
|---|---|---|---|
| **Figure 1** | 无本地图片文件（仅保留图注文字，见 [原文第 81 行](../../../raw/openai/oai-07-codex-as-a-platform.md#L81)） | `Build software around the workflow` 节末尾 | 图注：*"Your application owns product context, business rules, and tools; Codex app-server provides the agent loop and sandboxed execution."* 回答**「宿主应用与 `Codex app-server` 的职责边界怎么画」**——业务上下文、规则与工具归应用，循环与沙盒执行归 Codex。因无原图，无法核实图中是否标出了具体协议字段、进程拓扑或传输方式（如 stdio / WebSocket）。 |
| **Figure 2** | 无本地图片文件（仅保留图注文字，见 [原文第 93 行](../../../raw/openai/oai-07-codex-as-a-platform.md#L93)） | `Example: Relay` 节末尾 | 图注：*"Relay embeds Codex in a shipment operations dashboard, with application-owned MCP tools and human approval for consequential actions."* 回答**「嵌入式 Agent 如何在不取代业务看板的前提下工作」**——展示货运看板与侧栏 Agent、MCP 工具及审批确认的布局关系。因无原图，无法核对审批卡片具体呈现了哪些确认字段、风险提示或取消入口。 |

### 3.3 重要外部链接与延伸资源

原文正文共引用 **14 个**不重复外部 URL（不含文章自身 URL）：

| # | 链接与名称 | 类型 | 原文引用作用 | 备注 |
|---|---|---|---|---|
| 1 | <https://github.com/openai/codex> | 开源仓库 | 开源 Codex harness 主仓库与起步入口（引用 2 次） | 文档/代码级核验入口 |
| 2 | <https://developers.openai.com/codex/app> | 官方产品文档 | 介绍公众熟知的 Codex App 外壳 | 对比「通用外壳 vs 平台嵌入」 |
| 3 | <https://developers.openai.com/codex/cli> | 官方产品文档 | Codex CLI 组件说明（引用 2 次） | 三大开源组件之一 |
| 4 | <https://developers.openai.com/codex/ide> | 官方产品文档 | Codex IDE 扩展说明 | 对比「通用外壳 vs 平台嵌入」 |
| 5 | <https://developers.openai.com/codex/app-server> | 官方协议文档 | `Codex app-server` 客户端协议、线程/轮次/事件/审批（引用 3 次） | 嵌入式产品集成层权威规范 |
| 6 | <https://developers.openai.com/codex/codex-sdk> | 官方 SDK 文档 | 官方 Codex SDK 接口说明（引用 3 次） | 程序化集成层 |
| 7 | <https://developers.openai.com/codex/non-interactive-mode> | 官方 CLI 文档 | `codex exec` 非交互模式与结构化输出（引用 2 次） | 脚本与 CI 集成层 |
| 8 | <https://developers.openai.com/codex/extend/mcp> | 官方扩展文档 | 应用自有 MCP 服务接入 | 上下文与工具层核心机制 |
| 9 | <https://developers.openai.com/codex/open-source> | 官方指南 | 开源组件清单与源码位置说明 | 确认开源覆盖范围 |
| 10 | <https://learn.chatgpt.com/docs/codex-sdk> | 教程/文档 | Codex SDK 可运行示例文档 | 快速验证入口 |
| 11 | <https://openai.com/index/how-two-settings-tripled-our-arc-agi-3-scores/> | 官方博客 | 支撑「Harness 设计显著改变得分与 Token 消耗」（13.3% → 38.3%，输出 ÷6） | 需单独精读以核实实验条件 |
| 12 | <https://github.blog/changelog/2026-07-07-codex-as-agent-provider-and-agentic-enhancements-in-jetbrains-ides/> | 第三方博客 | 佐证 GitHub 与 JetBrains 将 Codex 接入现有 IDE 工作流 | **时间戳异常**：URL 日期为 `2026-07-07`，晚于本文标注发布日 `2026-04-16`，推测原网页在 `2026-12-19` 采集前曾被更新补链 |
| 13 | <https://blogs.cisco.com/ai/from-an-idea-to-a-live-app-on-cisco-in-minutes> | 第三方博客 | 佐证 Cisco Cloud Control App Builder 使用 Codex SDK | 未披露量化效果 |
| 14 | <https://openai.com/index/building-self-improving-tax-agents-with-codex/> | 官方案例 | 佐证 Thrive Holdings 与 Crete 的税务试点（7,000 份，时间减约 1/3） | 需单独核对基线与复核机制 |

## 4. 产品与 UX 视角提炼

1. **反「万能聊天框」**：看板、时间线、地图、文档与系统记录是用户理解现状、决策与保持控制感（stay in control）的认知脚手架；替换成通用聊天框只会丢失视觉锚点并迫使用户反复抄录上下文。
2. **「对象 + 语义动作」替代空白 Prompt**：Relay 先选中货物再点 **Compare recovery**；研发看板将 Issue 拖入 `ready` 即启动受限工作流。这既降低冷启动门槛，又精确绑定当前业务实体。
3. **界面的三重契约**：宿主 UI 同时告诉 Agent 当前关注点、暴露场景化工具，并为用户提供审阅下一步动作的空间。
4. **高后果写操作显式审批门**：查数与方案比较可自动流畅推进；改变业务记录的动作（如货运重订）必须停下等人批准。
5. **写入后自动刷新业务视图**：工具改动底层记录后必须同步刷新 UI，避免对话说「已改签」而看板仍显示旧状态，诱发重复操作。
6. **立项自检**：原文反对 *"reproduce the Codex app with a different logo"*。若关掉聊天窗就无法表达对象、证据、风险与审批状态，说明只是套壳。

## 5. 工程与生产落地提炼

1. **按控制粒度选型**：CI/批处理要结构化输出用 `codex exec`；应用代码启停/恢复/流式读取用 `Codex SDK`；需持久对话、实时推流、`interrupt`、动态 MCP 工具与审批接管才上 `Codex app-server`。
2. **责任清晰切分**：Harness 负责 Agent 循环、会话状态、流式活动、工具执行、沙盒/审批策略与跨轮推进；宿主应用负责上下文采集注入、业务规则与事实源记录、应用自有 MCP 服务、UI/审批交互及视图刷新。
3. **开源层与托管层分账评估**：代码审查与定制能力只覆盖开源 Harness；数据出域、SLA、配额与计费归模型访问及托管服务层，须分别立项核对。
4. **应用自有 MCP 收敛权限**：把查询与写操作封装在应用自有 MCP 服务后，宿主才能统一控制可读字段、脱敏口径、业务规则与审批校验。
5. **协议原语落成状态机**：围绕 `threads` / `turns` / `events` / `approval requests`，工程上必须补齐进程启动、断线重连、`interrupt`、审批超时及并发修改冲突处理。
6. **留好观测与回写通道**：原文在 Operational boundaries 中并列「如何观测执行」与「结果如何回写事实源」，流式事件应同时服务 UI 与运维审计。

## 6. 原文局限、隐含前提与未决问题

1. **只给了「本地进程」集成形态，未讨论多租户与服务端部署拓扑**：原文在介绍 `Codex app-server` 时明确表述为 *"connect to a local Codex process"*。这对桌面应用、IDE 插件或单机工具很顺手，但在多租户 SaaS Web 应用（如文章开篇提到的客服控制台、运维平台）中，这个「本地进程」究竟该跑在每用户临时容器、共享 Worker 池还是远端网关背后？进程崩溃恢复、资源隔离、横向扩缩容和连接保活均未涉及。
2. **协议契约只列概念名词，缺硬约束与错误处理语义**：文章提到 `threads`、`turns`、`events`、`interrupt`、`approval requests`，但完全没有披露：审批请求是同步阻塞还是异步挂起？用户关掉页面 2 小时后回来审批，状态与超时如何处理？审批通过后到写操作执行前，业务记录若已被他人改写（如货物已发车），是否需要版本校验或重新审批？MCP 写操作超时导致「结果未知」时如何做幂等去重与对账？
3. **「开源 Harness + 分离的模型/托管服务」留有合规与成本黑洞**：文章强调开源层可审查、可改写，却没有说明开源 Harness 在运行时是否仍强制依赖特定模型接口、云端状态同步或遥测；也未披露不同集成层（`exec` / `SDK` / `app-server`）的许可证细节、兼容升级策略与 API 版本冻结承诺。
4. **量化证据全部为转引且缺少可复现口径**：全文仅有的两个数字（ARC-AGI-3 的 `13.3% → 38.3%` 与输出 Token ÷6；Thrive Holdings/Crete 的 `7,000` 份报税表减时约 `1/3`）都是指向其他文章的链接摘要。原文既未给出任何分母定义与错误率/返工率指标，也没有证明这些收益源于「嵌入式平台架构」本身。
5. **归档元信息与内文外链存在时间线错位**：本地原文标注 `published_at: '2026-04-16'`、`captured_at: '2026-12-19'`，但正文「What developers are building」一节引用了一条 URL 日期为 **`2026-07-07`** 的 GitHub/JetBrains 公告。这说明原网页很可能在首次发布后发生过静默修订/增补，而正文没有标注「Updated on ...」。引用本文做历史代际定位时必须区分 `2026-04-16` 首发的平台论述与后续补入的生态案例。
6. **图注缺失原图导致部分架构细节无法核验**：`Figure 1` 与 `Figure 2` 只有文字图注而无本地图像文件，无法确认 OpenAI 官方示范的 Relay UI 具体如何呈现流式活动、工具调用证据与审批风险说明。
7. **未展开「何时不该复用 Codex harness」的反例条件**：文章带有明显的平台布道视角，几乎没有讨论在超低延迟简单问答、强确定性 BPM 审批流、极窄受限设备或需要完全自有状态机/非 Codex 风格循环的场景下，引入 Codex harness（哪怕是 `exec`）反而增加多余复杂度或锁定风险的边界。

## 7. 对照现有「一全两精」的覆盖度核查

基于对三本书命中行号、映射小节及全文关键词（`OAI-07`、`codex exec`、`Codex SDK`、`app-server`、`Relay`、`Thrive`、`Crete`、`ARC-AGI-3`、`5.6 Sol`）的实际检索与切片核对，结果如下：

### 7.1 现有三书已覆盖要点

- **`01-全景全书.md`**：
  - 在 [5.3 元框架解耦（Meta-Harness）：大脑、双手与会话三元分离](../../../docs/01-全景全书.md#sec-5-3) 第 561 行用**约半句话**提及：*「OpenAI（OAI-07、12）。Codex 可经 CLI、SDK 或 App Server 嵌入。」*（后半句实为 `OAI-12` 的 Agents API 与 Ciridae 数据）。
  - 在文末索引表第 1106 行给出准确摘要定位：*「Codex 作为可嵌入开放 Harness 平台（CLI / `exec` / SDK / App Server）（第 5 章）」*。
- **`02-产品精要.md`**：
  - **正文零直接引用**。索引弱映射为 `≈3.4`（[入口可以统一，责任要能找得到](../../../docs/02-产品精要.md#sec-3-4)），但核对第 138–146 行仅涉及 `Anth-22`、`MiniMax §4.1` 和 `OAI-06`；相邻的 [3.1 先看工作现场，少发一张表单](../../../docs/02-产品精要.md#L95)（第 95–110 行）和 [6.3 一张审批卡应该装什么](../../../docs/02-产品精要.md#sec-6-3)（第 290–312 行）思想契合，但未引用 `OAI-07`。
- **`03-工程精要.md`**：
  - **正文零直接引用**。索引仅将其弱映射为 `≈1.1`（[从一条请求开始，找出需要持久化的东西](../../../docs/03-工程精要.md#sec-1-1)），但核对第 16–36 行正文仅引用了 `Anth-01`、`Anth-11`、`OAI-12`、`Goog-06`，未覆盖 `OAI-07` 的三层接入面、`app-server` 协议或开源边界。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · 建议章节：`5.3 元框架解耦（Meta-Harness）`（第 561 行附近）**：当前把 `OAI-07` 与 `OAI-12` 合并为半句话，**写浅并遗漏了核心区分**。缺少：(a) `codex exec`（非交互/结构化输出）、`Codex SDK`（程序化 start/resume/stream）与 `Codex app-server`（本地进程、持久线程、流式事件、中断、工具注入、审批请求）的**三层集成选型矩阵**；(b) **开源 Harness 层与模型访问/托管服务分离**的明确边界；(c) Relay 参考闭环（对象选中 → 语义动作触发 → 应用自有 MCP → 人工审批写操作 → 视图刷新）；(d) 正文转引的 `ARC-AGI-3`（13.3% → 38.3%，输出 Token ÷6）及 `Thrive/Crete`（7,000 份，减时约 1/3）需注明其转引属性与证据缺口；(e) 正文中 `2026-07-07` 补链时间戳异常提示。
2. **`01-全景全书` · 建议章节：`4.1/4.2`（MCP 工具接口与宿主边界）或 `5.3`**：遗漏了 **`application-owned MCP services`（应用自有 MCP 服务）**作为宿主应用暴露领域数据与受控写操作、同时保有权限与事实源控制权的设计模式。
3. **`02-产品精要` · 建议章节：`三、1. 先看工作现场，少发一张表单` 或 `三、4. 入口可以统一，责任要能找得到`（#sec-3-4）**：缺失 `OAI-07` 最鲜明的产品命题——**不要用通用聊天框取代专业界面（看板/时间线/地图/记录）**，以及**「从业务对象点语义动作（如 `Compare recovery`）而非从空白 Prompt 开始」**的启动范式；同时可补入 Relay 中「审批写操作后必须自动刷新业务视图」的一条 UX 验收检查。
4. **`02-产品精要` · 建议章节：`六、3. 一张审批卡应该装什么`（#sec-6-3）**：当前聚焦群发/截图脱敏审批，可补一个运维/业务系统侧的对照示例（如 Relay 的货运重订审批），并明确指出原博文未交代审批期间记录变更、超时与撤回状态，需由产品层补齐。
5. **`03-工程精要` · 建议章节：`1.1 从一条请求开始，找出需要持久化的东西`（#sec-1-1）或新增嵌入选型小表**：缺失 **`codex exec` vs `Codex SDK` vs `Codex app-server`** 的工程选型决策表，以及针对 `app-server` 提出的关键追问：**「连接本地 Codex 进程」如何映射到多租户服务端部署、审批挂起恢复与业务写操作幂等？** 同时应在 `6.1`（或 `1.1`）提示开源 Harness 代码可控不等于模型/托管层隔离或零依赖。

## 8. 互动学习素材雏形

### 8.1 反例场景：给客服台强贴「通用 Chat 侧栏」

某售后团队把工单详情页压窄一半，右侧塞进通用 Codex 聊天框，每次回车调用一次 `codex exec`。一周后暴露四类问题：客服须反复复制订单号；无法追问或打断执行；写接口未设审批就发出了补偿券；改完状态左侧工单也不刷新，引发重复重发。该方案同时踩中了 `OAI-07` 反对的三个坑：**丢失业务上下文接地、选错集成层、破坏审批与视图刷新闭环**。

### 8.2 证据判断题

**题干**：根据 `OAI-07` 原文，哪项判断**最符合**原文直接证据？

- A. 因 Codex harness 开源，企业拉回内网后无需另行考虑模型访问与托管服务边界。
- B. 原文通过 `Relay` 对照实验证明，审批模式将货运改签错误率降低约 1/3。
- C. 需要持续会话、流式事件、中断、暴露工具与审批请求的产品级嵌入应选 `Codex app-server`，而非仅用于脚本/CI 的 `codex exec`。
- D. 原文所有引用案例的日期均严格早于标注发布日 `2026-04-16`。

**答案**：**C**。**解析**：A 错（第 60 行明确开源层与模型/托管层分离）；B 错（Relay 为虚构种子数据，减时约 1/3 系转引 Thrive/Crete 税务试点且指准备时间）；C 对（符合第 66–71 行分层）；D 错（第 99 行 GitHub/JetBrains 外链含 `2026-07-07`）。

### 8.3 可动手小练习：填一张「Codex 接入边界卡」

选一个你手头的业务系统，用 15 分钟写清 5 项：(1) **集成层**：在 `exec` / `SDK` / `app-server` 中选一档并写明升降档代价；(2) **语义动作**：写出 2 个「选对象 → 点按钮」入口（禁写「有什么可以帮你？」）；(3) **应用自有 MCP**：列 2 个只读工具 + 1 个高后果写工具及其作用域；(4) **审批与刷新**：明确审批字段、并发改写处理及写后须刷新的视图；(5) **分离层核对**：区分可审计开源代码与外部模型/托管依赖。

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

将 `OAI-07`（2026-04）置于 2026 年 12 月视野，以下三条原则经受住了下半年托管化演进的检验：

1. **业务界面主场优先**：看板、队列与审批卡是人保持控制感的脚手架；Relay「选对象 → 语义动作 → 查数 → 审批写入 → 刷新视图」闭环，与下半年突破人盯 3–5 并发会话上限的工单看板（[OAI-06](../openai/OAI-06-codex-orchestration-symphony.md)）一脉相承。
2. **控制流与责任分层**：Harness 管循环、事件流与沙盒策略，宿主管上下文、事实源、授权与视图刷新；托管 API 出现后，开源 Codex 底座仍保留代码可审计价值。
3. **按控制粒度选接入面**：`codex exec`（CI/脚本）、`Codex SDK`（程序化调用）与 `app-server`（产品内嵌）的梯度切分，与 [Goog-08](../google-cloud/Goog-08-io26-agent-developers.md) 四阶梯同属工程常态——只取够用的控制面。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

下半年 OpenAI 将 Harness 交付从「自拼/本地 `app-server` 嵌入」推进至随模型版本化演进的托管 **Agents API**（Public Beta，[OAI-12](../openai/OAI-12-introducing-agents-api.md)），并收窄了原文以下前提：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| `app-server` 连「本地 Codex 进程」作主路径 | 桌面/IDE/单机工作台；自担进程生命周期与隔离 | **收窄**：多租户 SaaS 与数天长跑迁向托管 Harness + 可插拔沙箱（9 家伙伴/VPC），本地嵌入与之并存 | [OAI-12](../openai/OAI-12-introducing-agents-api.md)、[Anth-11](../anthropic/Anth-11-managed-agents.md) |
| 宿主直连「应用自有 MCP」承载读写与权限 | 宿主统一脱敏与规则；未单列密钥泄漏与缓存失效 | **补强**：保留业务收口，但凭据须外移——动态工具代发、Sidecar 密钥注入或 `vault_ids` + 保缓存 Tool Search | [OAI-06](../openai/OAI-06-codex-orchestration-symphony.md)、[OAI-12](../openai/OAI-12-introducing-agents-api.md)、[Anth-11](../anthropic/Anth-11-managed-agents.md) |
| 审批请求仅列概念原语（`approval requests`） | 在线同步、单操作者、审批期记录不变 | **修正**：异步后台须补齐待人优先阶段机、超时失效、并发版本校验与幂等对账 | [DS-06](../deepseek/DS-06-proto-001-domain.md)、[DS-08](../deepseek/DS-08-proto-003-execution.md) |
| 开源 Harness 与模型/托管分离即「可控」 | 偏重代码可读改，未分账核对 SLA 与行为漂移 | **重测**：须分账审计代码、驻留与计费；托管 API 需防随模型升级引入行为漂移 | [OAI-12](../openai/OAI-12-introducing-agents-api.md)、[DS-01](../deepseek/DS-01-dsh-everything-is-plugin.md) |
| 转引 `ARC-AGI-3` 与税务试点佐证收益 | 借外部摘要说明 Harness 影响得分，无同口径基线 | **保留警示**：本库 68 篇未收上游原文，不能外推为嵌入式架构收益，须跑自有终态基准 | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

精选 5 篇同题对读；厂内全史见 [OpenAI 体系纵深报告](../../vendors/02-OpenAI-体系纵深与平台演进.md)：

| 对读篇目（精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [OAI-12 · 用 Agents API 运行云端 Agent](../openai/OAI-12-introducing-agents-api.md) | OpenAI · 2026-09-10 | **同厂演进**：同基开源 Codex；本文重本地嵌入，OAI-12 收口托管 Harness + 可插拔沙箱（Public Beta） | 强定制本地 UX 留 `app-server`；多租户长跑优先评估 Agents API |
| [Anth-11 · 托管 Agent 如何扩展与恢复](../anthropic/Anth-11-managed-agents.md) | Anthropic · 2026-04-08 | **共识与分歧**：同反「单容器宠物」；Anth-11 将 Session 外置、大脑双手全服务化（p50 TTFT -~60% / p95 >90%） | 不愿自建断线恢复与密钥隔离，优先选三元解耦托管契约 |
| [Goog-08 · Google I/O 2026 后的 Agent 开发路径](../google-cloud/Goog-08-io26-agent-developers.md) | Google Cloud · 2026-05-20 | **同题分层**：均提供渐进阶梯；Goog-08 兼容第三方编码 Agent，但 A2A/治理多标 *coming soon* | 选型核清 GA/Preview，勿依赖路线图能力 |
| [DS-01 · DeepSeek Harness 开发者预览版：一切皆插件](../deepseek/DS-01-dsh-everything-is-plugin.md) | DeepSeek · 2026-08-13 | **架构分歧**：一体化 Harness + MCP vs MIT Cordis 微内核全插件化（开发者预览版） | 深改循环或科研消融选微内核；速嵌业务选成熟一体化 Harness |
| [DS-06 · 原型 001 · 消息、任务与执行的领域模型](../deepseek/DS-06-proto-001-domain.md) | DeepSeek · 2026-10-31 | **互补补齐**：Relay 止步同步审批；DS-06（配 [DS-08](../deepseek/DS-08-proto-003-execution.md)）切开 `Ticket`/`Mandate`/`Assignment` | 转向异步多通道接单时，须补齐此类领域对象与恢复状态机 |

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四条「待跨篇复核问题」逐条解答**：

1. **与 `OAI-12`/`OAI-14` 关系**：**并行分层而非替代**。`OAI-07` 管脚本与本地/强定制 UI 嵌入；[OAI-12](../openai/OAI-12-introducing-agents-api.md) 托管压缩、Tool Search、`vault_ids` 与沙箱；[OAI-14](../openai/OAI-14-agents-api-multi-agent.md) 提供单会话共享文件系统并行协作（`max_concurrent_subagents=6`）。开源底座保留审计性，运行态托管边界显著前移。
2. **与 `Anth-11`/`Goog-08` 的让渡**：`OAI-07` 保宿主 UX 与本地进程掌控，让渡了多租户运维；`Anth-11` 以接口契约约束换无凭据沙盒与故障可归因；`Goog-08` 降起步门槛，代价是深绑云平台且部分治理项尚在预览/待发。
3. **转引数据核验与 `2026-07-07` 补链**：本库未归档 `ARC-AGI-3` 与 `Thrive/Crete` 上游原文，无法补全配置或差错率口径，仍定性为二手线索。库内亦无 `OAI-07` 修订日志，`2026-07-07` 外链应视作采集前的静默补链。
4. **与 `OAI-06`、`DS-06/DS-08` 的交互收敛**：迈向后台自动派单时，Relay 工作台须补四项语义：任务与会话解耦、待人优先阶段机、审批挂起期版本校验与授权失效、写超时幂等对账与视图刷新回执。

**书内与综合落位**：[01-全景全书 5.3](../../../docs/01-全景全书.md#sec-5-3) · [02-产品精要 ≈3.4 产品入口](../../../docs/02-产品精要.md#sec-3-4) · [03-工程精要 ≈1.1 会话与控制循环](../../../docs/03-工程精要.md#sec-1-1) · [OpenAI 体系纵深报告](../../vendors/02-OpenAI-体系纵深与平台演进.md) · [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

**互动模块：「Relay 工作台改造实验室：从万能聊天框到受控业务闭环」**
- **操作**：在货运/工单看板上切换 `exec` / `SDK` / `app-server`（附托管 API 对照）、开关「自有 MCP + 审批门」及「写后刷新 + 乐观锁」，触发“AI 提议重订时另一人提前改签”的并发冲突回放。
- **认知反转**：用 `exec` 做侧栏立刻复现上下文丢失与视图过期；即便上 `app-server` 加审批卡，缺乐观锁与幂等键仍会覆盖新状态——破除“聊天框=AI 产品”与“接协议=可上线”双重误区。
