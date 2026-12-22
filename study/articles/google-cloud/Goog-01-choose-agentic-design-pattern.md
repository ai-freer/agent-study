---
id: "Goog-01"
vendor: "Google Cloud"
title_zh: "如何选择 Agent 系统的设计模式"
title_en: "Choose a design pattern for your agentic AI system"
published_at: "2026-11-13"
era: "E4 (2026.08–2026.12)"
kind: "guide"
domains:
  - "D1-编排与控制流"
  - "D2-循环与上下文工程"
  - "D5-长程框架与运行时"
  - "D7-安全沙盒与授权遏制"
official_url: "https://docs.cloud.google.com/architecture/choose-design-pattern-agentic-ai-system"
raw_path: "raw/google-cloud/goog-01-choose-agentic-design-pattern.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Goog-01 · 如何选择 Agent 系统的设计模式

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 如何选择 Agent 系统的设计模式 |
| 英文原题 | Choose a design pattern for your agentic AI system |
| 厂商 / 作者 | Google Cloud（主笔：Samantha He，Technical Writer；另有 16 位工程师、架构倡导者与 DevRel 审校贡献） |
| 发布日期与代际 | `2026-11-13`（原文页首标注 `Last reviewed 2026-11-13 UTC`） · `E4 (2026.08–2026.12)` |
| 资料类型 | `guide`（Cloud Architecture Center 架构选型指南） |
| 架构域 | `D1-编排与控制流`、`D2-循环与上下文工程`、`D5-长程框架与运行时`、`D7-安全沙盒与授权遏制` |
| 官方原文外链 | [Choose a design pattern for your agentic AI system](https://docs.cloud.google.com/architecture/choose-design-pattern-agentic-ai-system) |
| 本地原文链接 | [原文](../../../raw/google-cloud/goog-01-choose-agentic-design-pattern.md)（235 行，采集日期 `2026-12-19`，`completeness: full`） |
| 本地附件 / 图表 | `assets_count: 0`（无本地图片附件；原文正文引用 11 张高层架构示意图，当前 Markdown 快照未抓取图源，详见 3.2） |
| 现行三书映射 | [`01-全景全书`](../../../docs/01-全景全书.md#sec-1-2)（导言、§1.1、§1.2、§1.4、§1.5、§5.5 及第 10 章索引）、[`02-产品精要`](../../../docs/02-产品精要.md#sec-1-1)（§1.1、§2.3、§4.1）、[`03-工程精要`](../../../docs/03-工程精要.md#sec-4-1)（§4.1） |

> 原文页首标注 `Last reviewed 2026-11-13 UTC`，本文全部引用基于上述本地原文快照。

---

## 1. 30 秒导读与问题语境

本文是 Google Cloud Architecture Center 面向云架构师与 AI 开发者的 **Agentic AI 系统设计模式选型指南**。全文围绕一个核心权衡展开：**如何在延迟、成本、可靠性与工作流复杂度之间取得平衡**，并据此为系统选择合适的组件组织、模型集成与单/多 Agent 编排方式。

全文的叙事起点很务实：并不是所有 AI 应用都需要 Agent。原文首先划清**非 Agentic 应用**（直接模型推理、RAG、单次模型调用即可完成的摘要/翻译/分类）与 **AI Agent**（面向开放式问题、需要自主决策、外部实时数据与多步管理）的边界，随后给出**四维需求自检问题**——任务特征、延迟与性能、成本、人工介入——作为进入设计模式目录前的过滤门。

在模式目录部分，原文给出了一套**层次清晰的分类学**：

1. **单 Agent 基线**：`Single-agent system`（官方明确建议早期开发从单 Agent 起步，先打磨核心逻辑、提示词与工具定义）。
2. **8 种多 Agent 模式**（包含两对明确的「父模式 → 子实现」关系）：
   - 预定义确定性编排（不咨询 AI 模型做路由）：`Sequential`、`Parallel`（又称 `concurrent`）、`Loop`（含两个子实现：`Review and critique` 与 `Iterative refinement`）。
   - AI 模型动态编排与协作：`Coordinator`（含一个子实现：`Hierarchical task decomposition`）、`Swarm`（去中心化全互联协作，由不负责编排的 `dispatcher` 充当入口与对话媒介）。
3. **2 个跨层/正交模式**：`Reason and act (ReAct)`（思考-行动-观察循环，可提升单 Agent 推理韧性）与 `Human-in-the-loop`（在关键检查点暂停并通过外部消息系统交由人工审批或修订）。

最后，原文用开源框架 **Agent Development Kit（ADK）** 将上述模式收束到三类工程化工作流原语：**Graph-based workflows**、**Dynamic workflows** 与 **Collaborative coordination workflows**，并在多 Agent 总述中单列 **Context engineering 三策略**与 **Google Cloud 三件套治理组件**（`Agent Gateway`、`Agent Identity`、`Agent Registry`）。

---

## 2. 原文核心架构与机制拆解

### 2.1 选型前置：四维需求过滤门（Define your requirements）

原文特意说明以下四问「不是穷尽式规划清单」，而是定位系统主目标与模式选型的起点：

| 维度 | 原文核心追问 | 直接导向的架构分叉 |
|---|---|---|
| **Task characteristics（任务特征）** | 任务能否用预定义工作流步骤完成，还是开放式？是否需要 AI 模型来编排工作流？ | 固定可预知 → 非 Agentic 或 `Sequential` / `Parallel` / `Loop`；需动态路由/拆解 → `Single-agent`、`ReAct`、`Coordinator` / `Hierarchical` / `Swarm` |
| **Latency and performance（延迟与性能）** | 是否要牺牲部分准确率/质量以换取快速交互？还是能容忍延迟以换取更彻底、更准确的结果？ | 低延迟交互 → 非 Agentic、`Sequential`、`Parallel`（降墙钟延迟）；高质量容忍延迟 → `Review and critique`、`Iterative refinement`、`Hierarchical`、`Swarm` |
| **Cost（成本）** | 推理成本预算如何？能否支撑单次请求触发多次模型调用的模式？ | 预算敏感 → 单次调用 / 单 Agent / 无模型编排流水线；预算宽裕 → 多 Agent 并行扇出、循环评审、多层委托或蜂群对话 |
| **Human involvement（人工介入）** | 任务是否涉及高风险决策、安全关键操作或需要人类主观判断的审批？ | 涉及 → 引入 `Human-in-the-loop` 检查点（暂停 + 外部消息审批/修订闭环） |

**非 Agentic 早退条件**：如果工作负载可预测、高度结构化，或单次模型调用即可完成（如**文档摘要、文本翻译、客户反馈分类**），直接采用非 Agentic 方案更划算。

### 2.2 全景模式分类与继承拓扑

原文的 11 个模式并非平铺罗列，而是存在明确的**「基类模式 → 具体实现」**关系与**「是否由 AI 模型负责编排」**的核心分界。下图忠实还原原文的分类与决策骨架：

```mermaid
flowchart TD
    Q0["新任务需求 (四维评估: 任务特征/延迟/成本/人工)"] --> Q1{"是否可预测/单次调用完成?"}
    Q1 -->|是| NonAgent["非 Agentic 方案 (直接推理 / RAG)"]
    Q1 -->|否| Q2{"处于早期开发或单职责可控?"}
    Q2 -->|是| Single["Single-agent system (模型 + 工具 + System Prompt)"]
    Single -. "推理增强与调试轨迹" .-> ReAct["ReAct pattern (Thought -> Action -> Observation)"]
    Single -. "工具/复杂度膨胀导致退化" .-> Multi["Multi-agent systems (拆分专职子代理)"]
    Q2 -->|否| Multi

    Multi --> Gov["横切底座: Context Engineering + Agent Gateway / Identity / Registry"]

    Multi --> Hard["预定义/代码逻辑编排 (无模型路由)"]
    Hard --> Seq["Sequential pattern (线性串联)"]
    Hard --> Par["Parallel / Concurrent pattern (扇出并发 + 汇合)"]
    Hard --> Loop["Loop pattern (重复执行 + 退出条件)"]
    Loop --> RC["Review & critique / Generator & critic (生成 + 评审)"]
    Loop --> IR["Iterative refinement (会话状态 + 质量评估 + Prompt 增强)"]

    Multi --> Dyn["动态/协作编排"]
    Dyn --> Coord["Coordinator pattern (中心模型动态拆解与路由)"]
    Coord --> Hier["Hierarchical task decomposition (多层 root -> subagent -> worker)"]
    Dyn --> Swarm["Swarm pattern (Dispatcher 仅传话 + 全互联同伴辩论)"]

    Single -. "高风险/主观审批检查点" .-> HITL["Human-in-the-loop pattern (暂停 -> 外部消息审批 -> 恢复)"]
    Multi -. "高风险/主观审批检查点" .-> HITL
```

### 2.3 单 Agent 与多 Agent 总述：退化信号、上下文工程与安全治理

- **Single-agent system**：由三要素构成——**AI 模型 + 明确定义的工具集 + 详尽的 System Prompt**（定义核心任务、人设、操作流程以及每个工具的具体调用条件）。适合查订单数据库、调 API 汇总新闻等多步+外部数据任务。
  - **推荐起步策略**：先构建单 Agent，集中打磨核心逻辑、提示词与工具定义，再按需引入更复杂拓扑。
  - **性能退化信号**：当工具数量与任务复杂度上升时，可能出现①延迟上升、②工具选错或用错、③任务无法完成。原文建议先用 **ReAct** 改善推理流程；若仍需承担多种彼此独立的职责，再升级到多 Agent。
- **Multi-agent systems 核心原则**：将大目标拆解为小任务，分派给具备专长技能的专职 Agent，通过协作或分层工作流完成。相比「巨石型提示词（monolithic prompt）」的单 Agent，模块化多 Agent 可提升**可扩展性、可靠性与可维护性**。
- **Context engineering（上下文工程）**：原文将上下文定义为文档、历史偏好、相关链接、对话历史与操作约束，并明确列出多 Agent 信息流管理的**三项策略**：
  1. **隔离上下文（Isolating context）**：为特定 Agent 提供专属上下文；
  2. **跨步持久化（Persisting information）**：在多步骤间保留关键信息；
  3. **数据压缩（Compressing large amounts of data）**：压缩大规模数据以提升效率。
- **专属安全治理三件套**：原文强调 AI Agent 会引入传统确定性安全手段难以充分缓解的新风险，并给出三个 Google Cloud 平台组件：
  - **`Agent Gateway`**：入向与出向流量路由及安全防护（ingress/egress traffic routing and security）；
  - **`Agent Identity`**：绑定工作负载的身份认证与最小权限访问控制（workload-bound authentication and least-privilege access control）；
  - **`Agent Registry`**：确保只使用经过验证的工具与子代理（verified tools and subagents）。

### 2.4 八种多 Agent 模式逐项契约与权衡

| 模式（别名 / 继承） | 控制流与状态 | 模型编排 | 原文案例 | 核心收益 | 代价与失效风险 |
|---|---|---|---|---|---|
| **Sequential** | 固定线性，前输出直作后输入 | 否 | 抽取 → 清洗 → 入库 | 低延迟、低成本 | 僵化，无法跳过慢/多余步骤，累积延迟上升 |
| **Parallel / Concurrent** | 预定义扇出并发 + 最终汇合 | 否 | 反馈并发做情感/关键词/分类/紧急度后汇合 | 降低墙钟延迟，多源并行 | 瞬时资源与 Token 成本高；汇合层需解决冲突结果 |
| **Loop（父模式）** | 重复预定义序列，末步或任意点判退出 | 否 | 内容生成 → critic 评审达标 | 支持迭代改进与自纠错 | 死循环风险（条件错误或未产出退出状态）致成本失控 |
| **Review & critique / Generator & critic（Loop 子）** | 双代理：`Generator` 初稿 → `Critic` 按准则审批/驳回/返修 | 否 | 代码生成 → 安全审计扫漏洞与测单测 | 独立验证提升准确与可靠性 | 至少 +1 次调用；返修轮数叠加延迟成本 |
| **Iterative refinement（Loop 子）** | 循环修改 `session state`：`Generator loop` → `Quality evaluator` → `Prompt enhancer` 回流 | 否 | 博客写作：初稿 → 评流畅度/语气 → 重写 | 产出单步难企及的高打磨成品 | 每轮叠加成本延迟；须设质量阈值 + 最大轮数双保险 |
| **Coordinator（父模式）** | 中央模型分析拆解请求，动态派发专职代理 | **是** | 客服分流：订单状态 / 退货 / 退款 | 运行时自适应路由，灵活性高 | 协调器与子代理均推理，调用、Token 与延迟高于单 Agent |
| **Hierarchical task decomposition（Coordinator 子）** | 多层树状：`root` → 下层子代理 → 底层 `worker` | **是** | 研究项目：采集/分析/撰写可继续下拆 | 应对高度模糊开放的多步规划 | 复杂度高难调试维护；多层调用显著推高延迟成本 |
| **Swarm** | `Dispatcher` 仅接入对话；组内全互联辩论与 handoff | 无中心协调 | 产品设计：市场/工程/财务辩论收敛规格 | 模拟团队协作，产出具创造性 | 最复杂最昂贵；易无产出循环或不收敛，须设轮数/时限/共识退出 |

### 2.5 ReAct、Iterative Refinement 与 HITL 核心运行机制

除总体模式树外，原文对 **Iterative refinement** 的会话状态闭环、**ReAct** 的微循环以及 **Human-in-the-loop** 的跨系统审批挂起给出了最具体的运行时交互描述：

```mermaid
sequenceDiagram
    participant U as "用户 / 下游系统"
    participant A as "Agent 系统 (含 Checkpointer)"
    participant T as "外部工具 / 环境"
    participant M as "外部消息系统"
    participant H as "人工审批者 (如合规官)"

    rect rgb(240, 246, 255)
        Note over A,T: "ReAct 内部循环 (Thought -> Action -> Observation)"
        loop 直到得出结论 / 达最大轮数 / 出错
            A->>A: "Thought: 评估已收集信息是否足够回答"
            A->>T: "Action: 选择工具并构造查询"
            T-->>A: "Observation: 返回工具结果并写入内存避免重复"
        end
    end

    rect rgb(255, 248, 235)
        Note over A,H: "Human-in-the-loop 检查点 (以医疗数据脱敏放行为例)"
        A->>A: "识别并脱敏 PHI，到达预定义检查点暂停执行"
        A->>M: "触发评审请求 (附拟交付结果)"
        M->>H: "转发给人工审阅"
        H-->>M: "返回审批结果 (Approved / Rejected / 修订意见)"
        M-->>A: "回传评估决策"
        alt 已批准 (Approved)
            A-->>U: "释放脱敏数据集 / 发送最终响应"
        else 未批准 (Rejected / Revise)
            A->>A: "按预定义流程重新生成或吸纳修订意见后继续"
        end
    end
```

关于 **ReAct pattern** 的两个易被忽略的原文细节：
- **机器人路径规划实例**：原文并非只拿问答举例，还以机器人从初始态移动到目标态说明动态环境适应——`Thought` 优化时间/能耗选候选路径，`Action` 执行该段移动，`Observation` 保存新位置及环境变化（新障碍物、交通规则）并持续更新计划。
- **调试与错误传播双刃剑**：正面是借助 **Model thinking** 提供的推理文字记录（transcript）辅助排障；负面是**某一步工具返回错误或误导性观察结果，会在后续循环中向后传播**，直接导致最终答案错误。

### 2.6 在 ADK 中落地三类编排工作流

原文最后将设计模式映射到开源框架 **Agent Development Kit（ADK）** 的三类工作流抽象，允许把 Agent、工具与确定性代码函数统一组合：

1. **Graph-based workflows（图工作流）**：将应用逻辑定义为声明式的执行节点与边（declarative graph of nodes and edges），灵活路由数据于 AI Agent、工具、确定性代码函数以及嵌套工作流之间。
2. **Dynamic workflows（动态工作流）**：使用标准编程语言的命令式结构（`if`/`else`、`while`/`for` 循环与并发任务执行）编写工作流逻辑；支持在节点调用间直接传递**带类型的输出（typed outputs）**，且 ADK **自动追踪并为每个子节点执行打检查点（checkpoints）**。
3. **Collaborative coordination workflows（协作协调工作流）**：将逻辑定义为可沟通协作的多 Agent 团队；协调器用 AI 模型理解请求、拆解问题并动态委派给专职子代理。**ADK 会为每个声明的子代理自动生成委派工具（delegation tools）**，供协调器在运行时路由调用。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：本文为定性指南（`guide`），**原文无定量基准、Token 倍率、延迟或准确率实验**。下表登记原文工程说明案例，不可外推为定量结论。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果（定性） | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 非 Agentic 例 | 摘要、翻译、反馈分类 | 单次调用 vs Agentic | 更具成本效益 | L47 | 无成本差/准确率数字 |
| Single-agent 例 | 客服查订单、新闻 API 汇总 | 非 Agentic | 可自主调工具完成多步 | L57 | 未量化工具退化阈值 |
| Sequential 流水线 | 抽取→清洗→入库 | 模型动态编排 | 低延迟低成本，缺跳过弹性 | L79–81 | 无对比值 |
| Parallel 反馈分析 | 4 路并发分析后汇合 | Sequential | 降墙钟延迟，升成本与冲突复杂度 | L89–91 | 无加速比/冲突率 |
| Review & critique | 代码生成→安全/单测审计 | 单次生成 | 更可靠，至少 +1 次调用 | L109–111 | 无检出率/轮数 |
| Iterative refinement | 博客初稿→评估→重写 | 单步生成 | 打磨度高，每轮叠加成本 | L117–121 | 无阈值/轮数 |
| Coordinator 路由 | 订单/退货/退款动态分派 | 固定流程 / 单 Agent | 灵活，调用与延迟上升 | L133–135 | 无路由准确率 |
| Hierarchical 研究 | 多层拆解采集/分析/撰写 | 简单模式 | 产出全面，成本与复杂度极高 | L143–145 | 无层级上限建议 |
| Swarm 设计辩论 | 市场/工程/财务全互联辩论 | 中心协调模式 | 具创造性，最贵且有不收敛风险 | L157–159 | 无收敛率 |
| ReAct 路径规划 | 机器人动态避障导航 | 静态单次规划 | 可适应变化，观察错误会传播 | L175–183 | 概念例，无实机指标 |
| HITL 医疗脱敏 | PHI 脱敏后暂停待合规审批 | 全自动放行 | 更安全合规，需建外部消息系统 | L191–193 | 无 SLA/超时策略 |

### 3.2 原文图表与本地资产索引

本地原文目录无图片附件（`assets_count: 0`）。原文正文中**共有 11 处**出现了 `"The following diagram shows a high-level view of..."` 图表引导句，但网页抓取转 Markdown 快照时未保留对应 SVG/PNG 图像。下表逐一建档以便后续如回访官方页面核验时对照：

| 序号 | 原文图位（行号） | 对应模式 | 缺失状态 | 推测该图核心回答的问题 |
|---|---|---|---|---|
| D1 | L55 | Single-agent system | 本地未捕获 | 模型、工具集与 System Prompt 的单循环交互拓扑 |
| D2 | L77 | Sequential pattern | 本地未捕获 | 专职 Agent 线性首尾衔接的数据流方向 |
| D3 | L87 | Parallel pattern | 本地未捕获 | 预定义扇出（fan-out）与最终汇合（gather）结构 |
| D4 | L97 | Loop pattern | 本地未捕获 | 子代理序列重复执行与退出条件判断节点 |
| D5 | L107 | Review and critique pattern | 本地未捕获 | Generator 与 Critic 的通过/驳回返修分支 |
| D6 | L119 | Iterative refinement pattern | 本地未捕获 | Session state 驱动的评估器 + Prompt enhancer 回环 |
| D7 | L131 | Coordinator pattern | 本地未捕获 | 中央协调器按模型决策动态路由至专职子代理 |
| D8 | L141 | Hierarchical task decomposition | 本地未捕获 | 多层 `root` → 子代理 → 底层 `worker` 的树状分解 |
| D9 | L151 | Swarm pattern | 本地未捕获 | `dispatcher` 对外衔接与组内 Agent 全互联拓扑 |
| D10 | L173 | ReAct pattern | 本地未捕获 | Thought → Action → Observation 闭环与终止条件 |
| D11 | L189 | Human-in-the-loop pattern | 本地未捕获 | 检查点挂起、外部消息系统与人工审阅者回流路径 |

### 3.3 重要外部链接与延伸资源

下表列出原文正文中引用的 **15 个唯一技术与文档外链**（不含本文自身 URL；第 8 项在原文 L71 带 `#design_considerations` 锚点、在 L210 不带锚点，合并计为 1 条；另原文 `Contributors` 区含 17 条 LinkedIn 个人主页链接，不计入技术资源总数）。

| # | 外链 URL | 出现行号 | 类型 | 在原文中的作用 |
|---|---|---|---|---|
| 1 | https://docs.cloud.google.com/docs/ai-ml/generative-ai/glossary#ai-agents | L34 | 术语表 | 锚定 AI agents 官方定义 |
| 2 | https://cloud.google.com/discover/what-are-ai-agents#what-is-the-difference-between-ai-agents-ai-assistants-and-bots | L34 | 概念科普 | 区分 AI Agent、AI Assistant 与 Bot 的边界 |
| 3 | https://docs.cloud.google.com/docs/ai-ml/generative-ai/glossary#retrieval-augmented-generation | L36 | 术语表 | 锚定 RAG 作为非 Agentic 架构对比基准 |
| 4 | https://cloud.google.com/discover/ai-context-engineering | L67 | 概念专文 | 展开多 Agent 场景下的上下文工程策略 |
| 5 | https://docs.cloud.google.com/gemini-enterprise-agent-platform/govern/gateways/agent-gateway-overview | L69 | 产品文档 | `Agent Gateway`：入/出向流量路由与安全 |
| 6 | https://docs.cloud.google.com/gemini-enterprise-agent-platform/govern/agent-identity-overview | L69 | 产品文档 | `Agent Identity`：工作负载身份认证与最小权限 |
| 7 | https://docs.cloud.google.com/agent-registry/overview | L69 | 产品文档 | `Agent Registry`：核验工具与子代理来源 |
| 8 | https://docs.cloud.google.com/architecture/multiagent-ai-system | L71, L210 | 架构指南 | 多 Agent 系统设计考量与部署最佳实践（L71 指向 `#design_considerations`） |
| 9 | https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/thinking | L183 | 产品文档 | `Model thinking`：获取模型推理轨迹辅助调试 |
| 10 | https://adk.dev/ | L197 | 开源框架 | Agent Development Kit (ADK) 官方入口 |
| 11 | https://adk.dev/workflows/ | L197, L207 | 框架文档 | 用 ADK 工作流实现设计模式的具体指导 |
| 12 | https://docs.cloud.google.com/run/docs/ai-agents | L208 | 部署文档 | 在 Cloud Run 上托管 AI 应用与 Agent |
| 13 | https://docs.cloud.google.com/gemini-enterprise-agent-platform/build/runtime/quickstart-adk | L209 | 快速入门 | 使用 ADK 构建 Agent 的实操入口 |
| 14 | https://docs.cloud.google.com/architecture/choose-agentic-ai-architecture-components | L211 | 架构指南 | 姊妹篇：如何选择 Agentic AI 架构组件 |
| 15 | https://docs.cloud.google.com/architecture | L212 | 索引页 | Google Cloud Architecture Center 参考架构库 |

---

## 4. 产品与 UX 视角提炼

从产品设计与用户体验出发，Goog-01 给出了四条直接可执行的决策抓手（严格基于原文表述）：

1. **先问「要不要 Agent」，再谈模式选择**：原文用四个业务化问题（任务是否可预定义、是否愿以延迟换准确率、单请求能承受几次模型调用、是否涉及高风险或主观审批）把架构选型翻译成产品权衡。对于摘要、翻译、反馈分类这类单次调用任务，直接不走 Agentic 流程能同时改善成本与响应体验。
2. **「速度 vs 质量」要显式映射为不同工作流等级**：`Sequential` 与 `Parallel` 服务于可预期的快响应体验；`Review and critique`、`Iterative refinement` 与 `Hierarchical` 则是用用户可感知的等待时间换取更高的约束遵从度（如安全扫描、合规脱敏、长文润色）。产品端若承诺高可靠，就必须在交互与 SLA 上容纳多轮验证开销。
3. **Human-in-the-loop 不是一个对话框，而是一条跨系统审批流**：原文指出 HITL 需要在预定义检查点暂停执行，并**通过外部消息系统**将拟交付结果转发给人类评审者（例如医疗数据集脱敏后的合规官复核），收到批准/驳回/修订意见后再继续或重生。这意味着产品必须正面承接「暂停期间用户看到什么」和「外部审批系统建设与维护成本」。
4. **可解释与排障体验取决于推理轨迹可见性**：原文在 ReAct 一节提到 `Model thinking` 提供的推理 transcript 有助于调试，这同时也揭示出面向专家用户或内部运维的产品价值——在多步决策失败时，需要能回溯是哪一步 `Observation` 提供了误导性结果。

---

## 5. 工程与生产落地提炼

1. **起步顺序：Single-agent 优先，出现退化再演进**：先在单 Agent 中把核心业务逻辑、System Prompt（含每个工具的明确使用条件）和工具定义打磨清楚。出现延迟上升、选错/用错工具或任务失败时，先用 ReAct 优化推理，仅当单一 Agent 难以兼顾多项独立职责时才拆为多 Agent。
2. **明确区分「硬编排」与「模型编排」**：`Sequential`、`Parallel`、`Loop` 不消耗额外的协调模型调用，成本延迟更可控但灵活性受限；`Coordinator` 与 `Hierarchical` 借助模型动态路由，能处理开放式输入，但调用次数、Token 吞吐与延迟都会上升。工程设计上应避免把本质上固定的扇出查询误建成需要模型决策的 `Coordinator`。
3. **为所有循环与全互联模式强制设定终止条件**：
   - `Loop` 与 `Iterative refinement` 必须定义清晰的退出条件——**质量阈值 + 最大迭代次数上限（或自定义状态）**，否则将遭遇死循环导致的账单爆炸与服务无响应。
   - `Swarm` 因缺少中心监督器，必须显式设定**最大轮数、时间上限或共识判定**，防止多代理之间无休止辩论而不收敛。
4. **提前正视三类容易被低估的工程隐藏成本**：
   - `Sequential`：无法跳过不需要的步骤，慢节点会拖累全链路累积延迟；
   - `Parallel`：`gather` 汇合阶段必须编写复杂逻辑处理子代理之间**相互冲突的结果**；
   - `ReAct`：单步工具返回错误或误导性内容会在后续循环中**错误传播**。
5. **把 Context Engineering 与多 Agent 安全当成一等架构项**：
   - 围绕子代理交接落实隔离、跨步持久化与数据压缩三项策略；
   - 在企业生产环境中落地三层治理：**`Agent Gateway`**（统一出入向路由与安全）、**`Agent Identity`**（工作负载绑定认证与最小权限）、**`Agent Registry`**（限制只调用已验证的工具与子代理）。
6. **用 ADK 三类原语对齐控制粒度**：确定性有向图用 `Graph-based`；需要 `if/else`、`while/for`、强类型节点输出和**自动子节点检查点**时用 `Dynamic workflows`；需要模型动态委派且希望框架自动生成子代理调用工具时用 `Collaborative coordination workflows`。

---

## 6. 原文局限、隐含前提与未决问题

1. **纯定性指南，缺少任何定量基准或决策阈值**：原文通篇反复使用 "increased latency"、"higher operational costs"、"significantly increases" 等定性形容词，没有给出工具数达到多少会触发单 Agent 退化、Parallel 汇合冲突出现频率、Hierarchical 最大建议深度，或任何 Token/延迟实测区间。
2. **本地快照缺失全部 11 张架构图**：原文正文有 11 处依赖图示说明拓扑，虽然文字描述相对完整，但例如 `Iterative refinement` 的 `session state` 写入边界与 `Swarm` 中 `dispatcher` 的回流路径仍需要对照原站图示做二次核验。
3. **Swarm 模式的内部表述张力**：L155 称 `dispatcher` 不编排工作流、组内任意 Agent 可移交给更合适的同伴；L159 却写道 *"The lack of an agent that uses an AI model to orchestrate can introduce the risk of unproductive loops..."*。更严谨的说法应是「缺少**中心化**的模型协调者」，因为同伴间的动态 handoff 同样依赖各自 AI 模型的判断。
4. **单 Agent 退化归因过于单一**：L61 把工具数增加导致的选错/用错直接引向 ReAct 或拆多 Agent，未讨论工具描述质量、按需/动态加载工具、上下文隔离与强耦合任务拆解后的交接失真风险。
5. **HITL 缺少生产容错设计**：虽然点出了外部消息系统带来的架构复杂度，但未涉及检查点状态过期（TTL）、并发修改、审批超时回退、重复投递幂等性以及审批疲劳治理。
6. **安全建议偏产品名词罗列，缺少威胁模型展开**：L69 给出 `Agent Gateway`、`Agent Identity`、`Agent Registry` 三个名词与链接，但未展开间接提示词注入、跨子代理委派的权限放大（Confused Deputy）等具体风险，也未给出厂商中立的等价实现标准。
7. **ADK 工作流与 11 种模式缺少显式映射矩阵**：文章在末尾介绍 `Graph-based`、`Dynamic`、`Collaborative coordination` 三类 ADK 工作流，但没有给出哪一种模式默认对应哪一类 ADK 原语（尤其是 `Loop`、`Iterative refinement` 与 `Swarm`），也没有点出确定性 `if/else` 分支编排作为独立基础模式的地位。
8. **ReAct「内存防重复」前提较理想化**：L169 假设模型把相关工具输出存入内存即可避免重复与丢失上下文，未触及上下文窗口上限、长历史压缩失真或过期/受污染观察结果长期滞留的风险。

---

## 7. 对照现有「一全两精」的覆盖度核查

基于对三书命中切片的逐行核实（[`01-全景全书`](../../../docs/01-全景全书.md) L1–35、L80–120、L150–220、L600–645、L1095–1140；[`02-产品精要`](../../../docs/02-产品精要.md) L20–60、L68–105、L155–195；[`03-工程精要`](../../../docs/03-工程精要.md) L250–295 及关键词检索确认）：

### 7.1 现有三书已覆盖要点

- **`01-全景全书`**：
  - 导言（L14）将 Goog-01 的「拓扑选型」与其它厂商实践并列定位；
  - §1.2（L99–111）已将 Goog-01 的 8 种多 Agent 模式与 Single-agent、ReAct、HITL 并入九行全景决策表，并保留了「无模型编排 vs 动态路由」的核心分界；
  - §1.4（L169）与 §1.5（L198）正确提取了「已知依赖并行不需要动态分派」及串/并/迭代/人工介入的组合思路；
  - §5.5（L622）提炼出一个非常有价值的迁移原则：**「具体编排工具退役不代表业务先后依赖消失」**；
  - 第 10 章索引（L1118）已准确登记本地归档路径与对应章节。
- **`02-产品精要`**：
  - §1.1（L40）准确吸收了 Goog-01 将「可靠性、延迟、成本与复杂度」放进同一选型框架的观点，并转化为「先做低成本对照版」的产品动作；
  - §2.3（L87）准确用 Goog-01 说明固定口径并行拉取只需普通并行查询；
  - §4.1（L174）在用户连发两条消息场景中引用 Goog-01 的「按依赖编排」，并指出固定流程难以穷举临时改口。
- **`03-工程精要`**：
  - §4.1（L271–272）用 Goog-01 的「已知依赖并行」与「汇合条件」解释了并发只读查询不必派生推理代理，以及多工单等待时的步骤标记。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **目标书：`01-全景全书` · 建议章节：§1.2（L99–111）与第 10 章索引（L1118）**
   - **缺失 / 写偏点**：
     - 索引 L1118 将 `ReAct` 与 `Human-in-the-loop` 概括为「两种交互模式」，但 Goog-01 原文并未作此归类；`ReAct` 是推理-行动循环模式，`HITL` 才是人工审批介入检查点。
     - §1.2 表格第 4 行把 `Loop`、`Review and critique`、`Iterative refinement` 合并为一行，**遗漏了 Goog-01 显式给出的「父模式 → 子实现」关系，以及 `Iterative refinement` 的三角色会话状态闭环（`Generator` → `Quality evaluator` → `Prompt enhancer`）**。
     - §1.2 表格第 7 行将 Google 的 `Swarm`（包含不负责编排的 `dispatcher` + 全互联辩论）与 `transfer_to_agent` 交接及文件锁集群混在一行，弱化了 Google `Swarm` 缺失中心监督时的「不收敛风险」和 `dispatcher` 非编排定位（且同一行内前后出现「18 并行文件锁集群」与「16 并行 Agent」数字不一致，审计时可一并核校）。
     - §1.2 未交代 Goog-01 原文在多 Agent 章节明确推荐的三件套治理组件：**`Agent Gateway` + `Agent Identity` + `Agent Registry`**（全书仅在第 7 章 L827 经由 Goog-06 提及 `Agent Gateway`，未把 `Agent Registry`「只调用已验证工具与子代理」纳入多 Agent 编排选型检查项）。
2. **目标书：`01-全景全书` · 建议章节：§1.2 或 §5.3（Google Platform / ADK 段落，L562 附近）**
   - **缺失内容**：全书虽在 L562 提到 ADK 是 Google 四阶梯中的底层可定制框架，但**完全遗漏了 Goog-01 对 ADK 三类工作流原语的官方划分**——`Graph-based workflows`、`Dynamic workflows`（命令式控制流 + typed outputs + **自动子节点 checkpointing**）、`Collaborative coordination workflows`（**自动为声明的子代理生成 delegation tools**）。
3. **目标书：`02-产品精要` · 建议章节：§1.1（L40）与 §4.1 或人工审批相关小节**
   - **缺失内容**：
     - 遗漏了 Goog-01 `Human-in-the-loop` 模式的关键产品事实：**暂停后必须接入外部消息系统转发审批与回收修订意见**（如医疗数据脱敏放行场景），而不仅仅是会话内弹窗；
     - 未完整吸收原文的四维前置过滤清单（尤其是明确列出摘要、翻译、反馈分类等非 Agentic 早退例）及 `Review and critique` 与 `Iterative refinement` 在「单次校验 vs 多轮返修」上给用户等待时间带来的差异。
4. **目标书：`03-工程精要` · 建议章节：§4.1（L271–272）或新增编排与安全落地小节**
   - **缺失内容**：`03-工程精要` 仅引用 Goog-01 两次（并行查询与汇合条件），**完全未覆盖**：
     - `Loop` / `Iterative refinement` / `Swarm` 的退出条件设计缺陷导致的死循环/不收敛风险；
     - `Sequential` 无法跳过多余步骤引起的累积延迟，以及 `Parallel` **gather 汇合层处理冲突结果的开发维护复杂度**；
     - `ReAct` 工具观察错误向后传播及利用 `Model thinking` transcript 排障；
     - `Agent Identity` + `Agent Registry` + `Agent Gateway` 的多 Agent 治理组合，以及 ADK 三类工作流原语（尤其 `Dynamic workflows` 自动子节点检查点与强类型节点输出）。

---

## 8. 互动学习素材雏形

### 8.1 反例场景：固定四维度分析误建成 Swarm

某团队做「客户反馈分析助手」，固定执行**情感、关键词、分类、紧急度**四项独立任务并输出 JSON。团队怕单 Agent 提示词太长，直接上了 `Swarm`（`dispatcher` + 4 全互联代理「辩论达共识」）。上线后响应拖至数十秒、Token 暴涨，且代理常为「语气客气但提到数据丢失算不算紧急」争论到超时。

**诊断**：四项任务独立且预定义，无需模型编排或全互联辩论。应改用 **`Parallel` 模式**并发扇出，再由确定性 `gather` 规则（如「提及数据丢失标 P0」）裁决冲突。

### 8.2 证据判断题

**题**：据 Goog-01 原文，下列哪项表述最准确？

- A. `Coordinator` 与 `Parallel` 的区别在于前者串行、后者并行。
- B. `Swarm` 中的 `dispatcher` 负责全局编排并决定何时结束。
- C. `Iterative refinement` 是 `Loop` 的实现，循环更新 `session state` 并需质量阈值或最大轮数防死循环。
- D. 原文基准测试证明 `Hierarchical` 可显著提升准确率且成本可控。

**答案**：**C**。解析：A 错（核心区别在于**是否由 AI 模型动态编排路由**）；B 错（`dispatcher` 不编排，靠最大轮数/时限/共识退出）；C 对（见 L115–123）；D 错（原文无定量基准，且警示其高成本高复杂度）。

### 8.3 可动手小练习：写一张「选型一页卡」

选一个手头 AI 流程，按序填完 5 行：

1. **非 Agentic 早退**：只用代码或 1 次 LLM 调用能完成 80% 吗？不能则标明缺哪步实时外部证据。
2. **预定义 vs 动态**：哪些边可写死（`Sequential`/`Parallel`/`Loop`），哪些必须看运行时结果（`ReAct`/`Coordinator`）？
3. **拆解边界**：先假设只用 1 个 Agent，需几个工具？哪类职责干扰大到必须隔离上下文？
4. **退出与冲突**：用循环/`Swarm` 时写下硬上限；用 `Parallel` 时写一句冲突裁决规则。
5. **HITL 与治理**：高风险动作暂停后的审批通道在哪？如何校验仅调用已验证工具与子代理（`Gateway`/`Identity`/`Registry`）？

---

## 9. 2026-12 终局回望校准

> **漂移分级**：`T3-2026年底终局校准与前沿底座` ｜ **校准基准**：`2026-12-21` ｜ **配套纵深**：[Google Cloud 体系纵深报告](../../vendors/03-Google-Cloud-体系纵深与企业落地.md)

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

`Goog-01`（`2026-11-13`）作为 Google Cloud 在 `E4` 末期收束的架构选型总表，有三项核心判断经四家前沿厂商与 `MiniMax-01` 独立印证为跨代不变量：

1. **控制流分层与「非 Agentic 早退」**：摘要、翻译、分类及固定查询先走确定性代码或单次调用，拒绝盲目代理化；确定性骨架（`Sequential` / `Parallel` / `Loop`）守住零额外协调调用与硬边界，AI 模型只在开放式路由处接管。
2. **循环与去中心协作的硬断路器**：厂内演进从 [Goog-02](../google-cloud/Goog-02-what-is-agent-harness.md) 简写的「直到模型表明已完整回答」的软自报，明确升级为 [Goog-07](../google-cloud/Goog-07-agent-factory-harnesses.md) 的 **5 轮硬上限**与 `Goog-01` 的**「质量阈值 + 最大轮数 / 时限 / 共识」双保险**，杜绝 `Loop`、`Iterative refinement` 与 `Swarm` 的不收敛账单失控。
3. **正交外部 HITL 与三件套治理面**：高敏节点（如 PHI 脱敏）必须暂停并经**外部消息系统**异步审批，而非仅做会话内弹窗；多 Agent 须把 `Agent Gateway`、`Agent Identity`、`Agent Registry` 视为一等架构项。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

`Goog-01` 纠正了 2024–2025 年「万物皆多 Agent、无脑上辩论蜂群、靠模型自觉停机」的粗放教条，但它自身也隐藏**零定量基准、默认前沿强推理模型可用、部分治理集成未完全兑现**等前提。下代模型上线时，需重点重测「单 Agent 退化工具阈值」与「显式 `Review & critique` 返修是否已退化为纯延迟税」。

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **工具增多性能退化 → 直接引入 `ReAct` 或拆多 Agent** | 传统全量注入工具 Schema、无按需搜索或无窗口冻结机制 | **收窄为末位手段**：未先上 Tool Search / 渐进 Skills 与分组目录（阈值 `>30–50` 工具或 `>min(27.5k, 15% 窗)`）并实测退化前，禁按工具数量拆多 Agent | [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) · [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) · [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| **`Swarm` 全互联辩论 & `Hierarchical` 多层委派** | 纯定性介绍灵活性，未给墙钟与 Token 约束，且含 `dispatcher` 非编排张力 | **严限实验/高价值探索**：缺乏中心监督易死循环且最贵；生产默认须被单主循环或隔离 Worker 替代，立项须等时、等成本对比 | [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) · [Anth-02](../anthropic/Anth-02-multi-agent-research-system.md) · [DS-02](../deepseek/DS-02-super-agent-architecture.md) |
| **`ReAct` 靠内存防重复 + `Model thinking` 排障** | 短程低污染工具环境，且平台保留推理轨迹 | **须补强边界**：需防工具错误向后传播与历史压缩失真；不可把提示词自查或思维链本身当硬安全门禁，须配外部 CI/Hook | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) · [Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) · [Goog-07](../google-cloud/Goog-07-agent-factory-harnesses.md) |
| **治理三件套（`Gateway` / `Identity` / `Registry`）默认闭环** | 作为目标架构列出，未区分跨入口成熟度 | **核对成熟度再上线**：Rung 2 Managed Agents 的 A2A 与治理安全集成在 `Goog-08` 仍标 `Coming Soon`；`Skill Registry` 为 `Public Preview`；须逐层核验 | [Goog-08](../google-cloud/Goog-08-io26-agent-developers.md) · [Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目 | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Anth-22 折回单主循环](../anthropic/Anth-22-fold-subagents-into-main-loop.md) | Anthropic · 2026-10-22 | **关键反例/收窄**：列 5 类失效（单主循环延迟快 ~`2×`），反对因组织图或工具略多拆多 Agent | 先用单主循环 + Skills + Tool Search 跑出可测退化，再用 3 条判准放行子 Agent |
| [Anth-25 动态工作流](../anthropic/Anth-25-dynamic-workflows-claude-code.md) | Anthropic · 2026-06-02 | **分层互补**：模型现场写 JS（`agent`/`parallel`/`pipeline`），与 ADK `Dynamic workflows` 的宿主检查点分居不同层 | 开放式编排交模型生成脚本，合规审计与断电续跑交宿主持久化图引擎 |
| [OAI-14 多 Agent 协作](../openai/OAI-14-agents-api-multi-agent.md) | OpenAI · 2026-09-10 | **结构分歧**：默认 `max_concurrent_subagents=6` 且共享文件系统、继承凭据，易用优先于 Google 的 `Gateway/Identity/Registry` 强隔离 | 高敏多租户遵循 Google 强隔离；内部探索原型可借 OpenAI 并发默认快速验证 |
| [DS-02 Super-agent 探索](../deepseek/DS-02-super-agent-architecture.md) | DeepSeek · 2026-10-31 | **精细补全**：严格区分「多件事并发」（常驻禁 Bash Router + 隔离 Worker）与「一件事协作」，补齐 `Goog-01` 缺失的吞吐/并发维度 | 跨工单/IM 高并发优先 `DS-02` 路由；单任务固定步骤走 `Goog-01` `Parallel` |
| [DS-19 DSH 架构手册](../deepseek/DS-19-dsh-architecture-handbook.md) | DeepSeek · 2026-12-17 | **极简对照**：主动移除内置 `workflow`/`ralph` 与持久邮箱，与 `Goog-01` 的 11 模式完备目录形成强烈对照 | 中小团队避免预埋重型编排器，先守插件化与真实入口 e2e 门禁 |

*本厂全史与成熟度缺口总表见 [Google Cloud 体系纵深报告](../../vendors/03-Google-Cloud-体系纵深与企业落地.md)。*

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 遗留 4 问逐条终局解答**：

1. **「工具多 → 拆多 Agent」vs 折叠单主循环**：2026 年底共识已倒向**「先按需发现，后谨慎拆解」**。据 [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md)、[Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) 与 [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md)，工具超过 `30–50` 个时优先启 Tool Search、`≤2k` 分组目录与窗口冻结；只有出现**上下文重污染、明确可并行独立子域、或强隔离/权限边界**时，才启动 `Goog-01` 的多 Agent 拆解。
2. **Google 内部 8 篇衔接核对**：`Goog-01` 点名的抽象件在其余篇目中各有落点——[Goog-02](../google-cloud/Goog-02-what-is-agent-harness.md) 切分运行时 Harness 与编排框架；[Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) 把 `Agent Identity` 落到 ACE 四重身份（箱内仅持 `ID-3: SPIFFE`，网关验三元组）与 `Agent Gateway` 飞行换票；[Goog-07](../google-cloud/Goog-07-agent-factory-harnesses.md) 落出 `Capability Overhang`、5 轮硬上限与 ADK 预执行 Hook；[Goog-08](../google-cloud/Goog-08-io26-agent-developers.md) 补齐 `ADK 2.0` 的 `>2` 分支迁图阈值、`chat`/`task`/`single-turn` 三档打扰预算，并揭示 `Skill Registry` 拟并入 `Agent Registry` 及 Rung 2 A2A/治理仍处 `Coming Soon`。
3. **跨厂量化账本挂接**：补入外部约束后，默认生产甜区明显收窄——[Anth-02](../anthropic/Anth-02-multi-agent-research-system.md) 报告 `+90.2%` 与 `4×/15×` Token（**分母不同禁相除算 ROI**）；[Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) 提示强制委派 `+~55%`、验证仪式 `+~23%`、逐调用审查 `+~89%`；[OAI-14](../openai/OAI-14-agents-api-multi-agent.md) 给出并发上限 `6`（不含协调器）却未披露公开端到端 TCO；[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) 提醒缓存读占 `94.5%–97.7%`。因此，`Sequential`/`Parallel`（硬编排）与单主循环仍是 2026 年底性价比最高默认，`Swarm` 与多层 `Hierarchical` 仅作预算宽裕的受控特例。
4. **ADK `Dynamic workflows` vs [Anth-25](../anthropic/Anth-25-dynamic-workflows-claude-code.md) vs [OAI-06](../openai/OAI-06-codex-orchestration-symphony.md)**：三者并非同类替代，而是分处三层——`Anth-25` 负责**「让模型现场写流程」**（动态生成 JS 扇出）；ADK `Dynamic workflows` 负责**「宿主可靠持久化流程」**（命令式控制流 + 强类型输出 + 自动子节点检查点）；`OAI-06` Symphony 则是**「外部工单控制面」**（仅对 Linear `Todo` 检查 `blocked_by`，非内置 DAG 引擎）。

**升级后「一全两精」精确落位与综合母稿**：
- **01-全景全书**：[0](../../../docs/01-全景全书.md#sec-0) · [1.1](../../../docs/01-全景全书.md#sec-1-1) · [1.2](../../../docs/01-全景全书.md#sec-1-2) · [1.4](../../../docs/01-全景全书.md#sec-1-4) · [5.5](../../../docs/01-全景全书.md#sec-5-5)
- **02-产品精要**：[1.1](../../../docs/02-产品精要.md#sec-1-1) · [2.3](../../../docs/02-产品精要.md#sec-2-3) · [4.1](../../../docs/02-产品精要.md#sec-4-1)
- **03-工程精要**：[4.1](../../../docs/03-工程精要.md#sec-4-1)
- **跨厂综合母稿**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

**互动学习网站切入点**：
- **模块名**：「模式选型与成本账本模拟器（Pattern Over-Engineering Meter）」
- **用户操作**：拖动 4 项任务滑块（步骤确定性、独立工具数、高敏风险等级、延迟预算），在 `Single-agent`、`Tool Search`、`Parallel`、`Iterative refinement` 与 `Swarm` 之间切换并开启/关闭「硬断路器上限」。
- **观察到的认知反转**：勾选「固定四维度客户反馈分类」时，误选 `Swarm` 的墙钟延迟与 Token 曲线会远超 `Parallel`，且关闭硬断路器后模拟出现无休止辩论超时；而当工具数调至 45 且勾选「同域读写」时，启用 `Tool Search` 即可拉回准确率，无需立刻拆成多层 `Coordinator`。
