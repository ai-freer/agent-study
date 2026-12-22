---
id: "Goog-08"
vendor: "Google Cloud"
title_zh: "Google I/O 2026 后的 Agent 开发路径"
title_en: "What Google I/O '26 means for developing agents on Google Cloud"
published_at: "2026-05-20"
era: "E3 (2026.02–2026.06)"
kind: "engineering"
domains:
  - "D5-长程框架与运行时"
  - "D4-工具与技能接口"
  - "D1-编排与控制流"
  - "D7-安全沙盒与授权遏制"
official_url: "https://cloud.google.com/blog/topics/developers-practitioners/io26-news-for-agent-developers-on-google-cloud"
raw_path: "raw/google-cloud/goog-08-io26-agent-developers.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Goog-08 · Google I/O 2026 后的 Agent 开发路径

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | Google I/O 2026 后的 Agent 开发路径 |
| 英文原题 | What Google I/O '26 means for developing agents on Google Cloud |
| 厂商 / 作者 | Google Cloud（Addy Osmani，Director, Google Cloud AI；Alan Blount，Product Manager） |
| 发布日期与代际 | `2026-05-20` · `E3 (2026.02–2026.06)` |
| 资料类型 | `engineering`（Google Cloud 官方开发者博客与产品架构路线说明） |
| 架构域 | `D5-长程框架与运行时`、`D4-工具与技能接口`、`D1-编排与控制流`、`D7-安全沙盒与授权遏制` |
| 官方原文外链 | [What Google I/O '26 means for developing agents on Google Cloud](https://cloud.google.com/blog/topics/developers-practitioners/io26-news-for-agent-developers-on-google-cloud) |
| 本地原文链接 | [原文](../../../raw/google-cloud/goog-08-io26-agent-developers.md)（132 行，14,218 字节，采集日期 `2026-12-19`，`completeness: full`） |
| 本地附件 / 图表 | `assets_count: 0`（无本地图片附件，原文 Markdown 快照中亦未包含配图或架构图） |
| 现行三书映射 | [`01-全景全书`](../../../docs/01-全景全书.md#sec-5-3)（§5.3 第 562 行简述四阶梯；附录 D 第 1125 行索引）、[`02-产品精要`](../../../docs/02-产品精要.md#sec-6-2)（索引标为 `≈6.2` 云端处理范围，正文暂无直接引用）、[`03-工程精要`](../../../docs/03-工程精要.md#sec-1-1)（索引标为 `≈1.1` 托管与执行环境，正文暂无直接引用） |

> 本文全部技术陈述、成熟度标注与外部链接均忠实依据上述本地原文快照（发布于 `2026-05-20`）。原文正文中带有 `coming soon`、`public preview`、`Beta`、`Once ... releases` 等时间限定语的组件，均严格保留原状态说明，不视为当时已全面可用（GA）。

---

## 1. 30 秒导读与问题语境

这篇文章是 Google Cloud 在 Google I/O '26 之后发布的**开发者生态全景与入门路线指南**。它要解决的核心工程与产品矛盾非常具体：**本地高速原型开发**与**企业级安全合规云端部署**之间的断层。在 Vertex AI 演进为 **Gemini Enterprise Agent Platform**（补齐会话记忆 `session memory` 与集中治理 `centralized governance` 等平台能力）之后，Google 试图把这些云端平台能力直接延伸到开发者的本地工具链中，让团队既能快速起步，又不至于在业务变复杂后被迫推倒重来。

文章的主线由三部分构成：

1. **「四级阶梯」（The four rungs）分层架构**：按「开箱即用配置 ↔ 完全代码优先控制」的连续光谱，把 Agent 开发入口组织为 **Agent Studio（low code）→ Managed Agents API → Antigravity and friends → Agent Development Kit（ADK 2.0）** 四个可叠加、不锁定的层次，并声明其底层由 **A2A 协议（Agent2Agent）** 串联互操作。
2. **开放的第三方编码 Agent 兼容层**：虽然 Google 主推 Antigravity 作为编码与编排 Harness，但同时强调不强行绑定——通过 **Agent CLI / Agents CLI**、**ADK** 与开源的 **Skills for Google products**，开发者可以继续使用 **Claude Code**、**Gemini CLI**、**Cursor** 等偏好工具，同时让底层推理与数据留在 Google Cloud 安全边界内。
3. **五步实操起步路线（What we'd actually try first）**：给出作者团队实际会采用的上手顺序——从 Antigravity 2.0 桌面端建立直觉，到用 Managed Agents API 试水并在分支超过两条时迁入 ADK 2.0 图引擎，再依次接入 **Skill Registry（public preview）**、**评估套件（evaluation suite）** 与 **治理安全组件（Agent Identity / Agent Gateway / Agent Security / Agent Registry）**，并注明可用 **Google Cloud Starter Tier** 无账单账号体验（前两次应用部署免费）。

对精读者而言，这篇文章的价值**不在于给出性能基准或底层内核实现**（全文零定量实验），而在于它清晰展示了 Google Cloud 在 2026 年 5 月如何划定**产品阶梯、API 职责切分、多 Agent 协作模式（`chat` / `task` / `single-turn`）、跨工具 Skill 生态**，以及**哪些关键集成在发布当下仍处于「即将推出」或「公开预览」阶段**。

---

## 2. 原文核心架构与机制拆解

### 2.1 全栈分层架构：四级阶梯与共用协议/平台底座

原文明确将四级阶梯定义为**刻意设计为可叠加（deliberately additive）**的连续滑块：低阶梯起步不会阻止团队日后向高阶梯演进，而且低阶梯产出的 Agent 在架构目标上可被高阶梯作为子代理（sub-agent）调用。

```mermaid
flowchart TD
    subgraph Surfaces["开发者入口与四级阶梯 (从低代码配置到代码优先控制)"]
        R1["Rung 1: Agent Studio (low code)\n可视化工作台 · Model Garden · 提示与工具连线"]
        R2["Rung 2: Managed Agents API (I/O 新增)\n配置: Managed Agents API | 调用: Interactions API"]
        R3["Rung 3: Antigravity 2.0 / CLI / SDK\n统一编码 Harness · 并行子代理编排"]
        R4["Rung 4: ADK 2.0 (GA) & Kotlin (Beta)\n图引擎 · 协作工作流 · 动态工作流"]
        EXT["第三方编码 Agent (如 Claude Code / Cursor / Gemini CLI)\n经 Agent(s) CLI 与 Skills for Google products 接入"]
    end

    subgraph RuntimeAndReuse["共享运行、技能复用与观测闭环"]
        SBX["Google Cloud Sandbox (临时隔离沙盒)\n预置 Skills · MCP Servers · Server-side Tools"]
        SR["Skill Registry (public preview)\n经 API / SDK / SkillToolset 复用 (将并入 Agent Registry)"]
        EVAL["Evaluation Suite\n合成用户模拟 · Mock API · LLM Autoraters · Trace Logging"]
    end

    subgraph ProtocolAndGov["底层协议、身份边界与治理底座"]
        A2A["A2A Protocol (跨阶梯互操作声明)"]
        GOV["Gemini Enterprise Agent Platform\nCloud OAuth · Project ID & Region · Agent Identity\nAgent Gateway · Agent Security · Agent Registry"]
    end

    R1 -->|"同底层运行时"| GOV
    R2 -->|"服务端 Harness 运行于"| SBX
    R2 -.->|"完整集成 coming soon"| A2A
    R2 -.->|"治理/安全完整集成 coming soon"| GOV
    R3 -->|"Cloud OAuth 绑定区域端点"| GOV
    EXT -->|"推理留在云边界 / 复用 Skills"| GOV
    R4 -->|"工程优先 / 任意架构与模型"| A2A
    R2 --> SR
    R4 --> SR
    EXT --> SR
    R1 --> A2A
    R3 --> A2A
    A2A --> GOV
    RuntimeAndReuse --> GOV
```

> **图读提示**：图中虚线专门标注原文第 66 行明文写出的 2026-05-20 成熟度边界——Managed Agents API 与 A2A 及 Agent Platform 治理/安全的「完整集成」在发文时仍为 `coming soon`，切勿误读为已全部闭环。

### 2.2 四级阶梯逐层契约与关键机制对比

| 阶梯 | 定位与哲学 | 核心组件 / 接口 | 运行与部署形态 | 目标人群与适用边界 | 原文标注状态（2026-05-20） |
|---|---|---|---|---|---|
| **Rung 1** | **Agent Studio**（`low code`） | 可视化工作台、`Model Garden` 选模、提示工程、工具连线 | 与下层各阶梯运行在**完全相同的运行时（exact same runtime）**上 | 业务团队、快速原型验证；无需编写代码 | 已集成在 Agent Platform 内 |
| **Rung 2** | **Managed Agents API**（「管任务，不管机器」/ `configuration-first`） | **Managed Agents API**（配置：打包指令、Skills、工具并 `POST`）+ **Interactions API**（调用） | Agent-as-a-service；Harness 跑在 Google 服务端；每个 Agent 分配独立**临时 Google Cloud Sandbox**，预置 Skills、**MCP Servers** 与服务端工具 | 希望托管 Harness 与环境的技术团队 | I/O 新发布；**与 A2A、Agent Platform 治理及安全的完整集成 `coming soon`** |
| **Rung 3** | **Antigravity and friends**（编码与 Agent 编排统一 Harness） | **Antigravity 2.0**（独立桌面端）、**Antigravity CLI**（终端端）、**Antigravity SDK**（自建运行时） | 与 Gemini 系列模型联合优化；桌面端与 CLI 共享同一 Harness、认证、上下文、Skills 与配置；通过 **Cloud OAuth + Project ID + Region** 把推理绑定到客户云项目边界 | 软件开发团队、代码重构、单测生成、按规格脚手架搭建、并行多 Agent 编排 | 扩展发布（新增 2.0 桌面端、CLI、企业 Cloud OAuth 接入） |
| **Rung 4** | **ADK 2.0**（「低门槛、高上限」/ `engineering-first`） | 统一图引擎（unified graph-based engine）、**Collaborative workflows（Python v2.0.0）**、**Dynamic workflows**、**ADK Kotlin（Beta）** | 代码优先，不限架构与模型；可从端侧 Android Agent 协同后端 Python Agent；配合 **Agents CLI** 串起开发与运维技能 | 需要显式分支路由、复杂多 Agent 网格（agent mesh）与完全控制权的软件工程师 | Next 推出的增强已**全面可用（GA）**；ADK Kotlin 处于 **Beta** |

### 2.3 Rung 2 双 API 契约与临时沙盒模型

原文第 64–66 行明确拆开了 Managed Agents 的两个接口面，形成「声明式构建」与「运行时交互」的分离：

1. **配置面 —— `Managed Agents API`**：开发者将 `instructions`（指令）、`skills`（技能）与 `tools`（工具）打包后通过 `POST` 提交，由 Gemini 负责构建并运行该 Agent。
2. **调用面 —— `Interactions API`**：独立负责向已构建的托管 Agent 发起调用与交互。
3. **执行隔离 —— `Google Cloud Sandbox`**：原文称其「从设计上即安全（secure by design）」。Agent Harness 运行于 Google 服务端，**每个 Agent 拥有自己的临时沙盒（ephemeral sandbox）**，按配置注入：
   - 用户的 `skills`
   - **Model Context Protocol（MCP）** 服务器
   - 服务端工具（`server-side tools`）
4. **明确未完成的集成**：同一段落紧接着注明——*「Full integration with A2A and Agent Platform governance and security are coming soon.」* 这意味着 Rung 2 在 2026 年 5 月发布时，虽然能独立提供托管沙盒运行，但尚未完全打通 A2A 互操作与 Agent Platform 的统一治理安全体系。

### 2.4 Rung 3 多端同构 Harness 与企业数据边界

Google 将面向开发者的编码策略收拢进 **Antigravity** 这一套**跨表面共享的单一 Harness（single, powerful harness shared across multiple surfaces）**：

- **Antigravity 2.0 桌面端**：独立桌面应用，作为引导、定制与编排编码 Agent 的集中工作空间。典型任务包括代码重构、生成单元测试、依据规格说明搭建新服务组件。支持从**单条提示词派生子代理（spin subagents from a single prompt）**，并通过多 Agent 编排让任务**并行执行**。
- **Antigravity CLI**：与桌面端是**同一套 Harness、同一个 Agent、同等智能质量**，但针对终端体验做了速度与低开销优化。两者紧密联动，共享四类状态：**认证（authentication）、上下文（context）、技能（skills）与配置（configurations）**。
- **Antigravity SDK**：供开发者基于同一套能力构建自定义运行时。
- **企业安全与合规绑定路径**：无需替换开发工具，只需三步即可让本地 Antigravity 2.0 / CLI 纳入企业云边界：
  1. 使用 **Cloud OAuth** 登录；
  2. 设置 **Agent Platform Project ID**；
  3. 指定 **region（区域）**。
  结果是所有 Agent 推理都经由客户安全云边界内的 Agent Platform 模型运行，继承 Google Cloud 标准数据隐私保护与服务条款（ToS），并可使用**区域化模型端点（regional model endpoints）**，确保客户数据留在自身控制之内。

此外，在「Integrating other coding agents」小节中，原文展示了**开放生态姿态**：通过 **Agent CLI**（后文又称 **Agents CLI**）与 **ADK**，团队可以保留 **Claude Code** 等原有编码界面，同时把底层推理放到 Google Cloud 上运行；配合在 Cloud Next 发布的 **Skills for Google products**（开源仓库 `google/skills`），同一套能力可以跨多种编码工具保持一致。

### 2.5 Rung 4：ADK 2.0 的图引擎、三模式协作与端云扩展

ADK 2.0 是全文工程密度最高的一节，核心是在「动态模型主导推理」与「严格确定性工作流」之间提供一个可调节的**滑块（slider）**：

```mermaid
flowchart LR
    Coord["Coordinator (协调者 Agent)"]
    Coord -->|"chat 模式\n完整用户交互 · 手动返回父级\n(移交对话给子代理)"| SubChat["Sub-agent (对话接管)"]
    Coord -->|"task 模式\n仅在澄清时与用户交互 · 自动返回父级\n(委派任务协作)"| SubTask["Sub-agent (任务协作)"]
    Coord -->|"single-turn 模式\n无用户交互 · 并行执行 · 自动返回\n(Agent 作为工具)"| SubST["Sub-agent (单轮并行工具)"]
    SubTask -->|"自动交回结果"| Coord
    SubST -->|"并行结果自动返回"| Coord
    SubChat -.->|"人工/显式返回"| Coord
```

1. **统一图引擎（Unified graph-based engine）**：管理子代理、工具与数据在节点间的传递。作者在推荐路线中给出了一条具体的工程分水岭经验值：**一旦分支路径超过两条（more than two branching paths），图模型的学习曲线就值得投入。**
2. **协作工作流（Collaborative workflows，Python `v2.0.0`）**：原名 *Task-based Agent Collaboration API*，让协调者以三种显式运行模式向子代理委派工作：
   - `chat`：**完整用户交互 + 手动返回父级**（即「把对话移交给子代理」，`handoff conversation to sub-agents`）。
   - `task`：**仅用于澄清的用户交互 + 自动返回父级**（即「为当前指派任务协作」，`collaborate for this assignment`，作者评价其为「兼得另外两种模式之长」）。
   - `single-turn`：**无用户交互 + 并行执行 + 自动返回**（即「把 Agent 当作工具」，`agent as tool`）。
3. **动态工作流（Dynamic workflows）**：当开发者不想受限于预设图路径时，可以直接使用宿主编程语言的完整表达力——通过简单装饰器（`simple decorators`），将工作流节点作为函数调用（`invoke workflow nodes as functions`），编写复杂路由逻辑。
4. **ADK Kotlin（Beta）**：定位为「ADK for Android」，加入既有的 Python、Go、Java 语言家族，使**端侧移动 Agent** 能够与**后端 Python Agent** 无缝协同。
5. **Agents CLI**：将 Google 关于 **ADK、评测（eval）、部署（deploy）、可观测性（observability）与发布（publishing）** 的专家技能打包，使任意 AI 编码 Agent（原文点名 **Antigravity、Gemini CLI、Claude Code、Cursor**）都能成为 **agent app building（应用构建）** 与 **agent ops（运行运维）** 专家，支持开发者持续迭代优化（`hillclimbing`）Agent 构建。

### 2.6 五步推荐采用路径与复用/评测/治理组件

| 步骤 | 原文动作 | 涉及关键组件与机制 | 原文标注状态 / 门槛 |
|---|---|---|---|
| **1. 建立直觉** | 先试 **Antigravity 2.0 桌面端** | 添加预置 Agent 并交互，先理解核心体验再钻入 API 细节 | 已发布 |
| **2. 构建网格** | 用 Skill 试水 **Managed Agents API**，复杂时迁往 **ADK 2.0** | `Agents API skill`、`Interactions API skill`、**Agents CLI**；触发条件：需显式路由或**超过两条分支路径** | ADK 2.0 图引擎已 GA |
| **3. 治理与复用领域逻辑** | 接入 **Skill Registry** | 集中目录管理打包后的领域逻辑；经 **Managed Agents API**、**Agent Platform SDK** 与 **ADK（通过 `SkillToolset`）** 访问 | **Public preview**；计划不久并入 **Agent Registry** |
| **4. 系统化评测** | 用 **evaluation suite** 替代文本匹配式 `vibe checks` | ① 合成用户模拟（auto-generate multi-turn scenarios）② 安全 Mock API 环境（压测工具韧性）③ LLM autoraters ④ Trace logging（评估复杂逻辑、聚类失败、持续优化） | 已有文档与套件 |
| **5. 加固交付流水线** | 启用平台治理并关注 CI/CD 主动安全 | **Agent Identity**、**Agent Gateway**、**Agent Security**、**Agent Registry**；未来引入 **CodeMender** 主动加固人类与 AI 开发者提交的代码 | **CodeMender 尚未发布**（`Once CodeMender releases`） |

**入门成本门槛**：原文特别注明，上述完整闭环可以在 **Google Cloud Starter Tier** 账号上完成，**无需绑定账单账号（without a billing account attached）**，且**前两次应用部署免费（first two app deployments are on us）**。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **重要说明**：`Goog-08` 是一篇**产品路线与开发者实践指南型博文**，全文**不包含任何定量性能基准、延迟/成本对比实验、A/B 测试或客户评测数字**。为避免伪造或外推证据，下表仅忠实登记原文中出现的**具体工程门槛、模式枚举、启发式阈值与免费额度**。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| **无定量评测实验** | 开发者架构选型与平台能力说明 | 无对照组 | 原文未报告任何延迟、吞吐、成本、准确率或通过率指标 | 全文（第 1–132 行） | 不能据此断言 Antigravity、Managed Agents API 或 ADK 2.0 在特定基准上优于其他方案或自建方案 |
| **ADK 图引擎迁移经验阈值** | 何时从 Managed Agents API / 简单编排迁移到 ADK 2.0 图模型 | 经验建议，无统计样本 | **分支路径超过 2 条**（`more than two branching paths`）时值得投入学习曲线 | 「What we'd actually try first」第 2 步（第 112 行） | 属作者主观工程启发式规则，非实验得出的最优切换点 |
| **ADK Python 协作工作流三模式枚举** | Coordinator 向子代理委派任务时的用户交互与返回语义 | Python `v2.0.0`（原 Task-based Agent Collaboration API） | 明确列出 `chat` / `task` / `single-turn` 三种模式；并定性评价 `task` 为「最佳折中」 | 「Rung four」第 97–101 行 | 原文未提供三种模式在失败率、延迟或人类中断次数上的实测对比 |
| **Antigravity 与 Gemini 联合优化** | 编码任务与开发周期 | 未指明基线模型或对比工具 | 定性宣称「高效率、加速开发周期、降低成本」（`high efficiency to speed up development cycles and reduce costs`） | 「Rung three」第 72 行 | 无具体 Token、耗时或美元账单数据支持 |
| **Starter Tier 免费试用额度** | 完整体验「Build → Eval → Govern」五步闭环 | 需绑定账单的标准云账号 | 无需绑定账单账号；**前 2 次应用部署免费** | 第 117 行 Note | 未说明免费部署的算力配额、并发上限、模型调用额度或有效期限 |

### 3.2 原文图表与本地资产索引

| 资产/图表编号 | 来源与路径 | 回答的问题 / 说明 |
|---|---|---|
| 无本地图片附件 | `assets_count: 0`；[本地原文](../../../raw/google-cloud/goog-08-io26-agent-developers.md)（132 行） | 原文 Markdown 快照为纯文字加超链接结构，**未包含架构图、界面截图、流程图或数据表**。上文 §2.1 与 §2.5 的 Mermaid 图为本次精读依据原文文字结构绘制的忠实拓扑还原。 |

### 3.3 重要外部链接与延伸资源

原文正文中共出现 **23 处 Markdown 超链接**（去重后为 **20 个独立 URL**；此外文首引用行重复出现本文官方 URL）。完整台账如下：

| # | 链接锚文本（原文） | URL | 资源类别 | 在原文中的作用 | 备注 |
|---|---|---|---|---|---|
| 1 | `new developer tools shared at I/O` | https://cloud.google.com/blog/products/ai-machine-learning/innovations-from-google-io-26-on-google-cloud | 官方博客 | I/O '26 Google Cloud 创新汇总总览 | — |
| 2 | `evolution` | https://cloud.google.com/blog/products/ai-machine-learning/introducing-gemini-enterprise-agent-platform?e=48754805 | 官方博客 | Vertex AI 演进为 Gemini Enterprise Agent Platform 的背景公告 | — |
| 3 | `A2A protocol` | https://google.github.io/A2A/ | 协议规范 | 四级阶梯底层跨 Agent 互操作协议 | — |
| 4 | `Managed Agents API` | https://docs.cloud.google.com/gemini-enterprise-agent-platform/build/managed-agents | 官方文档 | Rung 2 托管 Agent 构建与配置文档 | 原文引用 2 次 |
| 5 | `Antigravity` / `Antigravity 2.0 desktop app` | https://antigravity.google/blog/introducing-google-antigravity-2-0 | 官方博客 | Antigravity 2.0 桌面端与编码 Harness 发布文 | 原文引用 2 次 |
| 6 | `Skills for Google products` | https://github.com/google/skills | 开源仓库 | Next 发布的跨编码工具共享技能集合 | — |
| 7 | `ADK` | http://adk.dev | 官方站点 | Agent Development Kit 主站与文档入口 | 原文引用 2 次 |
| 8 | `Agents API skill` | https://github.com/google/skills/tree/main/skills/cloud/gemini-agents-api | 开源仓库 | 在编码 Agent 中调用 Managed Agents API 的技能包 | — |
| 9 | `Interactions API skill` | https://github.com/google/skills/tree/main/skills/cloud/gemini-interactions-api | 开源仓库 | 在编码 Agent 中调用 Interactions API 的技能包 | — |
| 10 | `Agents CLI` | https://github.com/google/agents-cli | 开源仓库 | 封装 ADK / eval / deploy / observability / publishing 专家技能的 CLI | — |
| 11 | `Skill Registry` | https://docs.cloud.google.com/gemini-enterprise-agent-platform/build/skill-registry | 官方文档 | 领域逻辑技能的集中治理与复用目录（`public preview`） | — |
| 12 | `Agent Registry` | https://docs.cloud.google.com/agent-registry/overview | 官方文档 | 统一 Agent 资产注册表（计划纳入 Skill Registry） | — |
| 13 | `evaluation suite` | https://docs.cloud.google.com/gemini-enterprise-agent-platform/optimize/evaluation/agent-evaluation | 官方文档 | 合成用户模拟、Mock API、LLM autoraters 与 Trace 聚类分析 | — |
| 14 | `Agent Identity` | https://docs.cloud.google.com/gemini-enterprise-agent-platform/govern/agent-identity-overview | 官方文档 | 面向 Agent 的身份治理能力 | — |
| 15 | `Agent Gateway` | https://docs.cloud.google.com/gemini-enterprise-agent-platform/govern/gateways/agent-gateway-overview | 官方文档 | Agent 出向/接入治理网关 | — |
| 16 | `Google Cloud Starter Tier` | https://docs.cloud.google.com/docs/starter-tier | 官方文档 | 无账单账号试用阶梯（含前两次免费应用部署说明） | — |
| 17 | `Agents overview in the Agent Platform documentation` | https://docs.cloud.google.com/gemini-enterprise-agent-platform/overview | 官方文档 | 文末推荐「若只读一份文档就读这篇」的总入口 | — |
| 18 | `Try now` | https://enterprise.gemini.google.com/signup/gemini_team | 产品入口 | 页首侧栏营销注册按钮（非正文技术引用） | 页面导航 |
| 19 | `Developers & Practitioners` | https://cloud.google.com/blog/topics/developers-practitioners | 博客栏目 | 文末分类标签 | 页面导航 |
| 20 | `AI & Machine Learning` | https://cloud.google.com/blog/products/ai-machine-learning | 博客栏目 | 文末分类标签 | 页面导航 |

---

## 4. 产品与 UX 视角提炼

1. **「低门槛、不锁定」的连续光谱设计（Additive Ladder）**：面向同时覆盖业务人员、全栈开发者与基础设施工程师的平台，原文没有强推单一「万能入口」，而是给出四级阶梯并承诺可叠加、不锁定——让业务团队能在 Agent Studio 跑通原型，同时让工程团队在 ADK 2.0 中接管复杂控制流而不必推翻重做。产品设计的关键是**用同一底层运行时与协议降低「毕业成本（graduation cost）」**。
2. **多 Agent 协作中的「人类打扰预算」显式分档**：ADK 2.0 的 `chat` / `task` / `single-turn` 三模式，从产品体验看本质上是**三种不同的人类参与契约**：
   - `chat` 把用户完整交给子代理（容易打断主线心智，需手动返回）；
   - `task` **只在需要澄清时打扰用户，完成后自动回到父任务**（显著降低切换成本，故被原文称为两者之长）；
   - `single-turn` 完全静默并行（后台工具语义）。
   这比单纯讨论「多 Agent 协作」更具 UX 可操作性：产品经理应明确每个子代理究竟拥有多大的「用户对话接管权」。
3. **跨界面状态一致性的桌面 + CLI 双栖体验**：Antigravity 2.0 与 Antigravity CLI 刻意共享认证、上下文、Skills 与配置，且「先在桌面端建立直觉、再切换到终端提速」被排为官方第一推荐动作。这体现了面向开发者工具的重要 UX 原则——**GUI 负责可视化发现与复杂编排全景，CLI 负责低开销高频操控，但绝不能让用户在两端重复配两套大脑与权限。**
4. **「自带工具、数据留云」消除企业采纳阻力**：原文不仅支持 Antigravity 接入 Cloud OAuth + Project ID + Region，还明确拥抱 **Claude Code / Cursor / Gemini CLI** 等竞品界面。把**开发者手感（客户端 UI）**与**企业合规边界（云端推理与区域端点）**解耦，比强制替换团队编辑器更容易获得 CISO 与一线工程师的双重点头。
5. **零账单入门降低试错门槛**：将「构建 → 评测 → 治理」全流程塞进无需绑定信用卡的 **Starter Tier**（含前 2 次免费应用部署），把开发者从「先走采购和绑卡审批」的漏斗流失中解放出来。

---

## 5. 工程与生产落地提炼

1. **何时从托管配置转向代码优先图引擎**：原文给出了一条可直接落地的架构分界——用 Managed Agents API 做「指令 + Skill + 工具」声明式快速验证；**一旦出现需要显式控制的路由决策，或分支路径超过 2 条**，就迁移到 ADK 2.0 的图模型；若连图结构都显得死板，则切换到 ADK Dynamic workflows，用宿主语言装饰器与函数调用写路由。
2. **Skill 作为一等可治理资产进行跨层复用**：原文把 Skill 从「某个 IDE 里的私有提示片段」提升为平台级复用原语——通过 **Skill Registry（public preview）** 集中管理领域逻辑，同时暴露给 Managed Agents API、Agent Platform SDK 与 ADK（`SkillToolset`），并借助 `google/skills` 与 `Agents CLI` 分发给多款编码 Agent。团队落地上可以借鉴这种思路：**不要把领域规程散落在各产品线 Prompt 里，而是统一打包成可版本化、可注册、跨运行时挂载的 Skill 包。**
3. **把「Agent 运维」技能也打包给编码 Agent**：`Agents CLI` 的巧妙之处在于它不只服务业务 Agent 运行时，而是把 **ADK 构建、评测、部署、可观测性与发布** 封装成专家技能，直接喂给团队正在使用的编码 Agent，把多环节生态缝合成一条可 `hillclimbing` 的工程装配线。
4. **超越 `vibe checks` 的四件套最小评测闭环**：原文在生产化步骤里明确否定了仅靠人工文本匹配的直觉评测，给出了企业级 Agent 评测的四个具体工程组件：① **合成用户模拟**（自动生成多轮测试对话）② **Mock API 环境**（在无真实副作用前提下压测工具异常与韧性）③ **LLM autoraters**（判定复杂逻辑）④ **Trace logging + 失败聚类**（支撑持续迭代）。
5. **上线前先逐项核查「成熟度状态标签」**：对照原文用词，在 2026-05-20 时点做架构选型必须给每个依赖项打状态标签——
   - `GA / 可直接依赖`：ADK 2.0 图引擎增强、Antigravity 2.0/CLI 与 Cloud OAuth 绑定；
   - `Public preview / Beta`：Skill Registry（public preview）、ADK Kotlin（Beta）；
   - `Coming soon / 未发布`：Managed Agents API 与 A2A 及 Agent Platform 治理/安全的完整集成、CodeMender。
   **生产设计绝不能把标记为 `coming soon` 的安全或互操作集成当成上线前提。**

---

## 6. 原文局限、隐含前提与未决问题

1. **零实证数据与营销口径风险**：全文无任何基准测试、延迟/成本数据、失败案例或对比实验。例如「Antigravity 与 Gemini 联合优化降低成本」「`task` 模式兼得两者之长」「安全沙盒从设计上即安全」均为厂商声明，缺乏第三方或可复现口径。
2. **关键成熟度缺口（截至 2026-05-20）**：
   - Managed Agents API 的 **A2A 互操作与 Agent Platform 治理/安全完整集成仍为 `coming soon`**；
   - **Skill Registry** 处于 `public preview`，且尚未完成向 **Agent Registry** 的并入；
   - **ADK Kotlin** 处于 `Beta`；
   - **CodeMender** 尚未发布；
   - 文章未说明 `Managed Agents API` 与 `Interactions API` 的版本演进、SLA、配额或定价模型。
3. **「共用协议 / 无缝互通」表述存在细节留白**：
   - 现有资料索引的一句话摘要称「Antigravity 和 Managed Agents API 共用协议，开发者可以把本地调试过的工作流接到云端托管环境」；但细读原文可见：**正文并未描述把本地 Antigravity 会话状态或工作流一键部署为 Managed Agents API 实例的具体转换机制**。原文实际表达的是两者同属 Gemini Enterprise Agent Platform 生态、建立在共享协议层上，并通过可移植的 `Skills`、`Cloud OAuth` 云端推理绑定、以及人工/CLI 辅助向 ADK 2.0 迁移（`port your logic`）来衔接本地与云端。
   - 同样，原文宣称「Rung 1 建成的 Agent 可在 Rung 4 作为子代理调用」，但在同一篇文章中又写到 Rung 2 的完整 A2A 集成 `coming soon`，导致「全四阶梯立即可通过 A2A 互通」在 2026-05-20 当下其实存在一个**中间层断点**。
4. **运行语义与故障恢复细节完全缺席**：文章只谈能力分层与生态入口，**未涉及任何**崩溃恢复（Crash Recovery）、任务幂等去重、副作用对账、临时沙盒空闲挂起策略、出向凭据注入原理、或工具调用超时重试规则。
5. **概念命名略不一致**：原文第 86 行写 **Agent CLI**，第 105、112 行则写 **Agents CLI**（对应 `github.com/google/agents-cli`），且第 58 行「exact same runtime」与第 66 行「agent harness runs on our servers」之间的精确运行时边界（例如 Studio、Managed Agents 与 ADK 部署后的底层容器/进程是否完全同构）未展开说明。
6. **「Starter Tier」隐含前提未明**：原文称无需绑卡即可跑通完整五步闭环，但未说明企业治理功能（如 Agent Identity、Agent Gateway、区域合规端点）在无账单账号下的实际可用边界。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

经实际核对本地 `docs/` 目录：

- **[`01-全景全书.md`](../../../docs/01-全景全书.md#sec-5-3)**（第 562 行，位于 `§5.3 元框架解耦（Meta-Harness）：大脑、双手与会话三元分离` 之「进程重启后，哪件工作应该继续？」小节；以及第 1125 行附录 D 索引）：
  - 已正确概括 **Gemini Enterprise Agent Platform 四阶梯**（无代码工作台 → Managed Agents API + Interactions API → Antigravity 2.0/CLI → ADK）及 **A2A 协议互操作**的核心骨架，并注明了「在协议兼容前提下」的限定语。
  - 在第 60 行全景对照表表头提及 `Google Cloud（ADK / A2A / Agent Engine / Antigravity）`。
- **[`02-产品精要.md`](../../../docs/02-产品精要.md#sec-6-2)**（索引映射为 `≈6.2 四级渐进授权，按后果划分`，标为「云端处理范围」）：
  - `§6.2` 正文讨论了「数据来源、处理位置与外部服务范围」的通用产品边界原则，**但正文完全没有直接引用或提及 `Goog-08`、`Antigravity`、`ADK 2.0`、`Managed Agents API` 或四级阶梯**。
- **[`03-工程精要.md`](../../../docs/03-工程精要.md#sec-1-1)**（索引映射为 `≈1.1 从一条请求开始，找出需要持久化的东西`，标为「托管与执行环境」）：
  - `§1.1` 正文对比了 `Anth-11`、`OAI-12` 与 `Goog-06` 在 Session / Harness / Sandbox 三元拆分上的层次差异，并强调不可臆断产品内部事件模型与业务去重保证，**但正文同样没有直接引用 `Goog-08`**。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · `§5.3`（第 562 行）——口径微偏与关键成熟度缺口未标明**：
   - 将 Rung 1 写作「**无代码**可视化工作台」，而原文标题与定位是 **`Agent Studio (low code)`（低代码）**，并漏掉了其与 `Model Garden` 及同源运行时的关系。
   - **更关键的遗漏**：紧接「声明通过 A2A 协议在各层之间互操作」之后，未补充原文第 66 行明确给出的 **2026-05-20 时点限制**——Managed Agents API 与 A2A 及 Agent Platform 治理/安全的完整集成仍为 **`coming soon`**。
   - 漏掉了 **Antigravity SDK**、通过 **Cloud OAuth + Project ID + Region** 把本地工具推理绑定回企业云边界的路径，以及对 **Claude Code / Gemini CLI / Cursor** 等第三方编码工具的开放兼容。
2. **`01-全景全书` · `§1.2 / §1.5` 或 `§5.3` 与附录 D（第 1125 行）——ADK 2.0 核心编排机制与 `> 2` 分支阈值完全缺失**：
   - 附录 D 仅把 `Goog-08` 归入第 5 章，漏掉了原文工程密度最高的 **ADK 2.0** 细则：统一图引擎（动态 ↔ 确定性滑块）、Python v2.0.0 协作工作流三种显式模式（`chat` / `task` / `single-turn`）、Dynamic workflows（装饰器/函数节点）、**ADK Kotlin（Beta / Android）**、以及「分支路径超过 2 条时迁移到图模型」的经验阈值。
3. **`01-全景全书` · `§4`（工具与技能）与 `§6`（评测）——`Skill Registry`、`Agents CLI` 与评测四件套未覆盖**：
   - 未记录 `Skill Registry`（public preview，`SkillToolset` 跨 API/SDK/ADK 复用，计划并入 `Agent Registry`）、`google/skills` 与 `Agents CLI`（把 ADK/eval/deploy/observability/publishing 打包成编码 Agent 技能），以及评测套件四件套（合成用户模拟、Mock API、LLM autoraters、Trace 失败聚类）。
4. **`02-产品精要` · `§6.2` 及相关协作/入门章节——缺少三项高价值产品模式**：
   - `§6.2` 可补充 Google 的 **Cloud OAuth + Project ID + Region** 具体落地方式：如何让用户保留本地/第三方 IDE，同时把「处理位置与数据主权」显式锁定在企业云边界内。
   - 产品协作设计可引入 ADK 2.0 的 **`chat` / `task` / `single-turn` 三种用户打扰与控制权移交模式**（尤其 `task` 的「仅澄清时提问、完成后自动回归主任务」）。
   - 平台型产品设计可补充 **Additive Ladder（低代码 → 托管 API → 桌面/CLI → 代码框架）** 毕业路径与 **Starter Tier 免绑卡前 2 次免费部署**的入门策略。
5. **`03-工程精要` · `§1.1` 及第 4、6 章——缺少托管双 API 契约、ADK 路由分水岭与无定量证据提示**：
   - `§1.1` 若要纳入 `Goog-08`，应精确写出 **配置面（Managed Agents API）与调用面（Interactions API）分离**、临时沙盒预置 `Skills + MCP + server-side tools`，以及**该文不提供任何恢复语义、幂等保证、SLA 或延迟数字**，且发文时 A2A/治理集成尚在 `coming soon`。
   - 第 4 章（编排）建议增补 `> 2` 分支阈值与 `Dynamic workflows` vs 图引擎的选型取舍；第 6 章（评测）可对照其合成用户模拟 + Mock API + autoraters + trace 聚类清单。
6. **核心索引 `00-核心资料索引.md` 第 74 行摘要口径建议复核**：
   - 现有摘要「开发者可以把本地调试过的工作流接到云端托管环境」略强于原文表述；建议后续修订时明确为「通过共享协议层（A2A / MCP）、可移植 Skills 与 Cloud OAuth 云端推理绑定，衔接本地编码工具（Antigravity / 第三方 CLI）与托管平台（Managed Agents API / ADK 2.0）」。

---

## 8. 互动学习素材雏形

### 反例场景：把「声明支持 A2A」当成「上线即全通且零配置安全」

某金融科技团队读完 `Goog-08` 后，决定两周内上线一套三层混合 Agent 系统：业务部在 Rung 1（Agent Studio）搭建客服初筛 Agent，平台组在 Rung 2（Managed Agents API）配置带内部 MCP 工具的报销核验 Agent，核心工程组用 Rung 4（ADK 2.0）编写主调度器，并设计为「主调度器通过 A2A 直接调用 Rung 2，同时自动继承 Agent Platform 全套安全审计与 Agent Identity 治理」。项目联调前一周才发现，在 `2026-05-20` 博文发布时点上，原文明确写着 Managed Agents API 的 **A2A 与 Agent Platform 治理/安全完整集成仍为 `coming soon`**；而且团队也未提前设计合成用户模拟和 Mock API 压测，结果报销工具超时后无法安全回放验证。**教训**：读平台总览博文做选型时，必须逐条核对每个子组件的成熟度限定词（`GA` / `public preview` / `Beta` / `coming soon`），不能用总纲愿景覆盖分节的未完成声明。

### 证据判断题（含答案解析）

**题目**：根据 `Goog-08` 原文，以下哪项陈述**有原文直接证据支持**？

- A. Antigravity 与 Gemini 模型联合优化后，在 SWE-bench 类编码基准上使单任务成本降低了 40%。
- B. 在 ADK 2.0 Python `v2.0.0` 的协作工作流中，`task` 模式允许子代理在需要澄清时与用户交互，并在完成后自动返回父 Agent。
- C. 截至 `2026-05-20`，Managed Agents API 已全面完成与 A2A 协议、Agent Identity 及 Agent Gateway 的生产级集成。
- D. 团队只要把本地工作流写进 Antigravity 2.0，就能一键将其会话状态与运行镜像无损推送至 Managed Agents API 托管运行。

**答案**：**B**

**解析**：
- **B 正确**：见原文第 100 行——`task: User interaction for clarifications, automatic return to parent, this is a new "collaborate for this assignment"`。
- **A 错误**：原文第 72 行仅定性提及联合优化「`reduce costs`」，全文**零基准、零百分比数字**。
- **C 错误**：原文第 66 行明确指出 `Full integration with A2A and Agent Platform governance and security are coming soon.`。
- **D 错误**：原文只强调共享协议层、可移植 Skills、Cloud OAuth 云端推理绑定，以及复杂后迁移（`port your logic`）到 ADK 2.0，并未描述「一键无损推送 Antigravity 会话镜像至 Managed Agents API」的机制。

### 可动手小练习（15 分钟）

**任务**：挑选你团队当前正在做（或设想）的一个多步业务 Agent（例如「周报汇总 + 风险升级 + 发邮件草稿」），完成一张 **4 列选型与边界检查表**：

1. **落入哪个阶梯（Rung 1–4）**：说明为什么选它而不是更低或更高一阶；如果你目前超过 **2 条分支路径**，画出 ADK 图节点草图。
2. **每个子代理的协作模式**：逐一标注应采用 `chat`、`task` 还是 `single-turn`，并写清「什么情况下允许打扰用户」。
3. **Skill 与数据边界**：列出哪些领域规程应抽离进类似 `Skill Registry` 的独立包；若团队用本地编码 Agent（如 Antigravity / Claude Code），推理与凭据必须绑定哪个云项目/区域。
4. **成熟度与评测清单**：标出至少 1 个你无法假设「开箱即用」的依赖状态，并写出 3 条用于 **Mock API** 的失败场景（超时、权限拒绝、脏字段）替代肉眼 `vibe checks`。

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

以 2026 年 12 月回读，`Goog-08` 虽缺定量基准，但四项结构判断经受住了下半年多厂检验：

- **可叠加阶梯与不锁定迁移**：`Agent Studio (low-code) → Managed Agents API → Antigravity 2.0/CLI/SDK → ADK 2.0` 的配置到代码光谱，精准匹配「原型低门槛、复杂不推倒」，并与 `Goog-01`（`2026-11-13`）及 `OAI-07` 的三层接入面呼应。
- **配置/调用分离与打扰预算**：`Managed Agents API` 与 `Interactions API` 解耦，`ADK 2.0` Python `v2.0.0` 将协作固化为 `chat` / `task` / `single-turn`（尤以 `task`「仅澄清时打扰、完事回父级」最佳），契合年底共识 I5（保护人类注意力）。
- **本地开发体验与云边界解耦**：保留 `Antigravity`、`Claude Code`、`Cursor` 等本地工具，靠 `Cloud OAuth + Project ID + Region` 把推理与凭据锁回企业云，兼顾采纳率与主权。
- **评测去肉眼化与 Skill 资产化**：合成用户模拟、Mock API、LLM autoraters 与 Trace 聚类四件套延续至 `Goog-07`；跨 Harness 复用 `Skills` 的路线亦获 `google/skills`（`19k+` stars）印证。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

下文对 `Goog-08` 在 2026-05-20 偏路线宣讲的命题逐项校准：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **Rung 2「ephemeral sandbox」一句带过** | 面向入门简化托管实现，未披露凭据与挂载细节 | **下沉但未 GA**：`Goog-06` 补全为 ACE 单租户 microVM（Titan/IPU、`vsock` 飞行换票、DAX/CoW、三层存储），但截至 `2026-10-23` 仍待 Preview，且未公布四阶梯映射 | [Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |
| **四阶梯经 A2A 无缝互通、治理即用** | 愿景与现状并置；正文第 66 行明标 Rung 2 集成 `coming soon` | **显著收窄**：存中间层断点；至 `2026-11-13` 语料仍未确认 Rung 2 A2A/治理 GA，上线须逐项核验成熟度 | [Goog-01](../google-cloud/Goog-01-choose-agentic-design-pattern.md) · [Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |
| **评测偏重轨迹四维与四件套** | 延续 `Goog-03` 过程轨迹口径，缺上游左移与终态验收 | **收敛为双轨**：演进为 Trace 聚类（`Goog-08`）+ 终态工件验收与 Shift Left（`Goog-07`），即 **Outcome 主评分 + Trajectory 诊断** | [Goog-03](../google-cloud/Goog-03-devs-guide-production-agents.md) · [Goog-07](../google-cloud/Goog-07-agent-factory-harnesses.md) |
| **纯规程 `Skill` 跨工具即插即用** | 假定轻量文本包足覆盖复杂垂直流程 | **边界收窄**：简单规程互通，`DS-03` 实测复杂场景需承载作品库与视图的**带状态插件**，且野蛮放量暴露弱治理空白 | [DS-03](../deepseek/DS-03-dsh-plugin-community.md) · [DS-01](../deepseek/DS-01-dsh-everything-is-plugin.md) |
| **`>2` 分支迁图与联合降本声明** | 团队经验与定性宣称；零基准、SLA、定价与恢复语义 | **待重测**：非通用硬阈值或 ROI 承诺；下代模型跃迁后应重测编排切换点与托管成本 | [Goog-01](../google-cloud/Goog-01-choose-agentic-design-pattern.md) · [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [OAI-07 · 把 Codex 接入自己的产品](../openai/OAI-07-codex-as-a-platform.md) | OpenAI · `2026-04-16` | **共识+入口分歧**：同按控制粒度分层且开源与托管分离；`OAI-07` 重嵌回自有 UI/本地进程，`Goog-08` 重云端平台延伸 | 嵌入既有 SaaS 工作台学 `app-server`；强合规云端集中治理选四阶梯 |
| [Anth-11 · Managed Agents 托管架构](../anthropic/Anth-11-managed-agents.md) | Anthropic · `2026-04-08` | **解耦粒度分歧**：`Goog-06` 属 Harness/Sandbox 二元分离，`Anth-11` 为 **Brain/Hands/Session** 三元解耦（外置事件流） | 需跨崩溃重放与多容器接力时，必查会话日志是否独立于沙箱 |
| [OAI-12 · Agents API 托管平台](../openai/OAI-12-introducing-agents-api.md) | OpenAI · `2026-09-10` | **同题竞品**：均把易变层托管化；`OAI-12` 主打 9 家可插拔沙箱（Beta），`Goog-08` 押注自有治理三件套 | 防跨云绑定看可插拔沙箱；单云合规先核查治理组件 GA 状态 |
| [DS-03 · 插件社区生态里程碑](../deepseek/DS-03-dsh-plugin-community.md) | DeepSeek · `2026-11-05` | **反例与互补**：3.49 万插件印证开放放量，亦暴露纯 Skill 局限与弱治理，反衬 `Skill Registry` 前瞻性 | 冷启动学 `DS-03` 低门槛；内网复用必须上签名与权限审批 |
| [Anth-15 · 不同产品如何限制 Claude 操作范围](../anthropic/Anth-15-how-we-contain-claude.md) | Anthropic · `2026-05-25` | **安全深度反差**：同期 `Goog-08` 偏路线叙事，`Anth-15` 直面多产品遏制、弹窗疲劳与真实防线 | 安全评审须用遏制实录与 `Goog-06` 威胁模型补齐 |

本厂演进与全 8 篇成熟度核验见：[Google Cloud 体系纵深报告](../../vendors/03-Google-Cloud-体系纵深与企业落地.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四条待跨篇复核问题解答：**

1. **成熟度兑现与时间线**：至 `2026-11`，`ADK 2.0` 图引擎、`Antigravity 2.0/CLI/SDK`、`Agent Studio` 与 `google/skills`/`Agents CLI` 已稳态 **GA**；但 Rung 2 的 **A2A/治理集成**、`Skill Registry`（`Public Preview`）、`ADK Kotlin`（`Beta`）、`CodeMender`（`Coming Soon`）与 `ACE`（待 Preview）均**未确认 GA**，仍缺 SLA/定价/幂等契约。
2. **沙盒与网关对齐**：`Goog-06` 用内部 `ACE`（microVM + 无网卡 `vsock` + `Agent Gateway` 换票）填补了临时沙盒黑盒，但未公开与四阶梯映射；托管边界上属 **Harness/Sandbox 二元分离**，区别于 `Anth-11` 三元解耦与 `OAI-12` 合作沙箱。
3. **协议与生态收敛**：`MCP` 已成无状态工具事实标准；`A2A` 主要在 Google 生态推进，未成四厂统一总线；`Skills` 轻规程互通，复杂场景转向 `DS-03` 的**带状态插件**。
4. **厂内叙事分工**：`Goog-02` 定概念、`Goog-03` 搭五维总纲、`Goog-08` 宣讲 I/O 四阶梯、`Goog-07` 收敛左移/工件验收/三层栈、`Goog-01` 定 8 模式选型表；引用须剥离 I/O 愿景与年底定稿。

**三书落位与综合母稿：**
- 三书：`01-全景全书` [5.3](../../../docs/01-全景全书.md#sec-5-3) · `02-产品精要` [≈6.2 云端处理范围](../../../docs/02-产品精要.md#sec-6-2) · `03-工程精要` [≈1.1 托管与执行环境](../../../docs/03-工程精要.md#sec-1-1)
- 综合：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

**互动模块点子：「四阶梯成熟度 × 打扰预算沙盘」**
- **用户操作**：选定「报销核验+跨部门审批+回写」流程，拖拽分支数（1–5）与合规等级，切换 Rung 1–4 并为子代理指定 `chat`/`task`/`single-turn`；再点击「按 `2026-05-20` 严格校验成熟度」开关。
- **认知反转**：开关打开即亮红断开 Rung 2 → A2A → 治理连线（`Coming Soon`），同时对比全程 `chat` 弹窗轰炸与 `task` 澄清回父级——直觉打破「架构图愿景=当天可上线」，证实交接权是可工程化的 UX 预算。
