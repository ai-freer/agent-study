---
id: "Anth-02"
vendor: "Anthropic"
title_zh: "如何搭建多 Agent 研究系统"
title_en: "How we built our multi-agent research system"
published_at: "2025-06-13"
era: "E1 (2024.09–2025.06)"
kind: "engineering"
domains:
  - "D1-编排与控制流"
  - "D2-循环与上下文工程"
  - "D6-评测与自进化飞轮"
  - "D9-效率与注意力经济学"
official_url: "https://www.anthropic.com/research/multi-agent-research-system"
raw_path: "raw/anthropic/02-multi-agent-research-system.md"
assets_count: 4
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-02 · 如何搭建多 Agent 研究系统

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 如何搭建多 Agent 研究系统 |
| 英文原题 | How we built our multi-agent research system |
| 厂商 / 作者 | Anthropic（Jeremy Hadfield, Barry Zhang, Kenneth Lien, Florian Scholz, Jeremy Fox, Daniel Ford） |
| 发布日期与代际 | 2025-06-13 · E1 (2024.09–2025.06) |
| 资料类型 | `engineering`（生产工程复盘博客，含架构图、实证数据、Clio 分布图与附录） |
| 架构域 | `D1-编排与控制流`、`D2-循环与上下文工程`、`D6-评测与自进化飞轮`、`D9-效率与注意力经济学` |
| 官方原文外链 | [https://www.anthropic.com/research/multi-agent-research-system](https://www.anthropic.com/research/multi-agent-research-system) |
| 本地原文链接 | [原文](../../../raw/anthropic/02-multi-agent-research-system.md)（141 行 / 27,643 B，完整性：`full`） |
| 本地附件 / 图表 | [02-00.webp](../../../raw/anthropic/assets/02-00.webp)（高层架构图）、[02-01.webp](../../../raw/anthropic/assets/02-01.webp)（端到端时序流程）、[02-02.webp](../../../raw/anthropic/assets/02-02.webp)（Clio 用例聚类图）、[02-03.svg](../../../raw/anthropic/assets/02-03.svg)（文末课程装饰插图） |
| 现行三书映射 | `01-全景全书`：[1.4](../../../docs/01-全景全书.md#sec-1-4)、[1.5](../../../docs/01-全景全书.md#sec-1-5)、[10.1–10.2](../../../docs/01-全景全书.md#sec-10-1) ｜ `02-产品精要`：[2.3](../../../docs/02-产品精要.md#sec-2-3) ｜ `03-工程精要`：[4.1](../../../docs/03-工程精要.md#sec-4-1)、[4.2](../../../docs/03-工程精要.md#sec-4-2) |

---

## 1. 30 秒导读与问题语境

**核心论点**：开放式研究是动态、路径依赖且无法硬编码固定路径的问题，**搜索的本质是压缩**。多 Agent 在广度研究上胜出，核心是靠**相互隔离的独立窗口并行消耗足够多的 Token**；但代价是 Token 剧增（约普通聊天的 15 倍），故仅适合**高价值、可高度并行、信息超单窗口、需接多类复杂工具**的任务。

**语境**：本文发布于 2025 年 6 月，复盘 Claude **Research**（跨 Web、Google Workspace 与集成搜索）从原型到生产的实践。彼时刚推出 Claude Opus 4 / Sonnet 4 及 **Extended / Interleaved thinking**。全文围绕四个问题展开：多 Agent 适用边界、Orchestrator-Worker 架构、8 条提示词原则、非确定性系统评测与生产可靠性。

---

## 2. 原文核心架构与机制拆解

### 2.1 为什么开放式研究适合多 Agent（而不是 RAG 或单 Agent）

原文首先将传统检索增强生成（RAG）与研究型多 Agent 架构做本质区分：

- **传统静态 RAG**：仅按输入查询的相似度检索固定一批文档块（chunks），再一次性生成回答，无法根据中间发现调整方向。
- **动态多步研究 Agent**：在循环中自主调用搜索工具、评估中间结果、追踪新出现的线索并随时转向，属于「路径依赖（path-dependent）」的多轮决策过程，线性单次流水线无法胜任。
- **子代理（Subagent）的双重机制价值**：
  1. **并行压缩**：每个 Subagent 拥有独立上下文窗口，并行消化大量原始搜索噪声，只向主 Agent 回传凝练后的高价值 Token；
  2. **关注点分离（Separation of Concerns）**：各自拥有独立工具、提示词与探索轨迹，降低单一路径依赖，实现相互独立的深入调查。
- **适用与不适用边界**：原文用类比指出，个体智能跨过门槛后，集体协作能指数级放大能力；但同时明确划出负面边界——**需要所有 Agent 共享同一份上下文，或 Agent 之间存在强耦合依赖的领域，在当前阶段不适合多 Agent**。例如大多数编程任务（coding tasks）的真实可并行度远低于研究任务，且当时 LLM Agent 尚不擅长实时相互协调与动态委派。

### 2.2 编排器–工作者架构（Orchestrator-Worker）与完整运行流

根据正文及两张原图（`02-00.webp`、`02-01.webp`），Claude Research 系统由五类组件构成：

1. **System（宿主编排与持久化层）**：接收用户查询、创建 `LeadResearcher`、衔接后处理引用代理、持久化最终结果并返回给用户。
2. **LeadResearcher / Lead agent（主研究编排器）**：架构图 `02-00.webp` 显式列出其工具面为 **`search tools + MCP tools + memory + run_subagent + complete_task`**。负责分析查询、制定研究计划、持久化计划至外部记忆、按需派发并行子代理、汇总评估结果，并在信息充分时退出循环。
3. **Memory（外部记忆）**：由于上下文窗口超过 **200,000 Token** 会被截断，主 Agent 必须先把研究计划写入 `Memory`，并在后续迭代中读回上下文以防计划丢失。
4. **Search Subagents（并行搜索子代理）**：数量动态可变（图示中分别展示了 3 个和 2 个），各自执行独立的 `web_search` 与内部评估循环（结合交错思考），完成后通过 `complete_task` 将发现返回主 Agent。
5. **CitationAgent（引用归因代理）**：研究循环结束后介入，处理已检索文档与研究报告草稿，定位具体可引用的来源位置并插入引用，确保所有主张（claims）都准确归因于原始来源。

```mermaid
sequenceDiagram
    participant U as "User (用户)"
    participant S as "System (宿主系统)"
    participant L as "LeadResearcher (主研究编排器)"
    participant M as "Memory (外部记忆)"
    participant SA1 as "Subagent 1 (并行搜索)"
    participant SA2 as "Subagent 2 (并行搜索)"
    participant C as "CitationAgent (引用归因)"

    U->>S: "提交开放式研究查询"
    S->>L: "Create Lead Researcher"
    loop "Iterative Research Process (迭代研究循环)"
        L->>L: "think (规划策略、复杂度与角色)"
        L->>M: "save plan (防超 200K Token 截断)"
        M-->>L: "retrieve context (取回计划与上下文)"
        par "同步批次内并行派发子代理 (通常 3-5 个)"
            L->>SA1: "run_subagent (方向 A: 目标/格式/工具/边界)"
            L->>SA2: "run_subagent (方向 B: 目标/格式/工具/边界)"
        end
        SA1->>SA1: "web_search (3+ 并行工具) & interleaved thinking 评估"
        SA2->>SA2: "web_search (3+ 并行工具) & interleaved thinking 评估"
        SA1-->>L: "complete_task (返回凝练发现)"
        SA2-->>L: "complete_task (返回凝练发现)"
        L->>L: "think (汇总结果，判断是否需要继续研究)"
    end
    L->>S: "complete_task (完整研究草稿)"
    S->>C: "移交文档集 + 研究报告"
    C-->>S: "返回插入精确引用后的报告"
    S->>S: "Persist results (持久化结果)"
    S-->>U: "返回带完整引用的研究报告"
```

*注：在原图 `02-01.webp` 的可视化绘制中，有两处连线箭头存在轻微绘图笔误（`Subagent1`/`Subagent2` 的两条 `complete_task` 回传起点与上方各自 `web_search` 竖线交叉，`CitationAgent` 阶段两条消息箭头均朝向左侧 `System`）。上图按正文第 66 行文字语义忠实还原了意图流程，并在 3.2 节保留了对原图细节的核对说明。*

### 2.3 提示词工程 8 大原则（驯服多 Agent 协调复杂度）

在早期版本中，多 Agent 系统出现了典型失控现象：**对简单问题派生 50 个子代理、为不存在的信源无休止搜索、因过度汇报彼此干扰**。原文将提示词视为操控多 Agent 行为的首要杠杆，提炼出 8 条启发式原则（heuristics，而非僵化硬规则）：

| 编号 | 原则 | 关键机制 / 反例 |
|---|---|---|
| **1** | **像 Agent 一样思考（Think like your agents）** | 在 Anthropic Console 中使用与生产完全一致的提示词与工具构建仿真，逐步观看 Agent 执行轨迹；直观暴露「结果已够仍继续搜」「查询词过长过细」「选错工具」等失效模式。 |
| **2** | **教会编排器如何委派（Teach the orchestrator how to delegate）** | 每次委派必须包含**四要素**：① 目标（objective）、② 输出格式（output format）、③ 工具与信息源指引（tools & sources）、④ 清晰任务边界（task boundaries）。*反例*：只给「research the semiconductor shortage」这类短指令，导致 1 个子代理去查 2021 汽车芯片危机，另 2 个重复查 2025 供应链。 |
| **3** | **按查询复杂度缩放工作量（Scale effort to query complexity）** | 将**缩放规则**直接写入提示词：简单事实查证 = **1 Agent × 3–10 次工具调用**；直接对比 = **2–4 Subagents × 各 10–15 次调用**；复杂深度研究 = **10+ Subagents** 且职责切分清晰。 |
| **4** | **工具设计与选择至关重要（Tool design and selection are critical）** | 类比人机界面（HCI），Agent–工具接口决定成败。例：去 Web 搜只存在于 Slack 的上下文注定失败。接入描述质量参差不齐的 MCP Server 时，必须给出显式启发式规则：先审视全部可用工具、将工具匹配用户意图、广度外部探索用 Web、**专用工具优先于通用工具**。 |
| **5** | **让 Agent 自我改进（Let agents improve themselves）** | Claude 4 可充当提示词工程师，给定提示词与失败模式即可诊断并给出改写建议。Anthropic 更构建了专门的 **tool-testing agent**：面对有缺陷的 MCP 工具，它反复试调用数十次并重写工具描述，最终使后续 Agent **任务完成时间降低 40%**。 |
| **6** | **先宽后窄（Start wide, then narrow down）** | 纠正模型默认拼写过长过细查询词导致命中稀少的倾向，提示其模仿资深研究员：先用短而宽的查询摸清全局，评估结果后再逐步收窄钻探。 |
| **7** | **引导思考过程（Guide the thinking process）** | 将 **Extended thinking** 用作可控草稿纸：主 Agent 借此规划工具、复杂度、子代理数量与分工；子代理先规划，并在每次工具返回后用 **Interleaved thinking** 评估质量、识别缺口并修正下一次查询。 |
| **8** | **双层并行调用彻底改变速度与表现（Parallel tool calling）** | 早期串行搜索极慢。引入**两层并行**：① 主 Agent 一次并行拉起 **3–5 个子代理**；② 每个子代理并行调用 **3 个以上工具**。复杂查询总研究时间**最高削减 90%**（从数小时压缩至数分钟）。 |

### 2.4 评测方法论（应对非确定性与多路径）

传统评测假设「输入 X → 固定路径 Y → 输出 Z」，但多 Agent 系统即使起点完全相同，也可能一个查 3 个源、另一个查 10 个源并走通不同工具组合。因此原文提出三层评测组合：

1. **小样本立即启动（Start evaluating immediately with small samples）**：早期改动往往带来巨大效应量（例如提示词微调可让成功率从 **30% 跃升至 80%**），无需等攒齐数百条测试集。Anthropic 直接用 **约 20 条** 代表真实使用模式的查询起步，高频回归即可看清趋势。
2. **LLM-as-judge 规模化评分**：针对自由文本、无唯一标准答案的研究报告，定义 **5 维 Rubric**：
   - 事实准确性（factual accuracy）：主张是否与信源相符；
   - 引用准确性（citation accuracy）：所引来源是否真正支撑对应主张；
   - 完整性（completeness）：是否覆盖全部所问维度；
   - 信源质量（source quality）：是否优先采信一手权威来源而非低质二手源；
   - 工具效率（tool efficiency）：是否以合理次数调用了正确工具。
   - **关键工程发现**：团队曾尝试为每个维度拆分多个独立 Judge，但实测发现**单次 LLM 调用 + 单份提示词输出 `0.0–1.0` 分数与 `pass-fail` 判定**的一致性最高、与人类判断对齐最好，尤其在存在明确客观答案的评测题（如「研发预算前三的药企」）上能稳健扩展至数百条输出。
3. **人工评测捕捉自动化盲区（Human evaluation catches what automation misses）**：人工测试发现了评测集漏掉的边缘案例、罕见查询幻觉和细微选源偏见。最具代表性的发现是：**早期 Agent 持续偏好 SEO 优化的内容农场（content farms），而非排名靠后但更权威的学术 PDF 或个人技术博客**，最终通过向提示词补充信源质量启发式规则修复。

此外，原文强调多 Agent 存在**涌现行为（emergent behaviors）**——对主 Agent 的微小改动可能不可预测地改变子代理行为，因此提示词不应只是死板指令，而是定义分工、方法与预算的协作框架。

### 2.5 生产可靠性、工程挑战与附录补充模式

正文「Production reliability and engineering challenges」与附录（Appendix）覆盖了从原型到生产的 4 项硬工程约束与 3 项延伸模式：

- **有状态与错误级联放大（Stateful & Compounding Errors）**：长程执行中微小故障可能引发轨迹彻底偏航，且不能粗暴重头再来（成本高且挫伤用户体验）。解法是**「确定性护栏 + 模型自适应」双保险**：一方面做持久执行（durable execution）、重试逻辑与定期检查点（checkpoint）断点续跑；另一方面**把工具报错信息如实告诉模型，让模型自行调整策略**。
- **调试与隐私保护型高阶可观测性**：因运行具有非确定性，仅听用户反馈「找不到显而易见的信息」无法定位是查询词差、选源差还是工具失败。必须建立**完整生产链路追踪（full production tracing）**；同时为保护用户隐私，监控重心放在**决策模式与交互结构**上，而不查看具体会话正文。
- **彩虹部署（Rainbow Deployments）**：持续运行的有状态多 Agent 随时处于执行中途，无法一次性全量替换版本。采用彩虹部署让新旧版本并行运行、逐步切换流量，防止代码/提示词更新打断在途任务。
- **同步执行的瓶颈（Synchronous Execution Bottlenecks）**：当前主 Agent **同步等待**每一批子代理全部完成，优点是简化协调，但带来三大瓶颈：① 主 Agent 无法中途纠偏（steer）子代理；② 子代理之间无法互相协作；③ **单一慢子代理会阻塞整个系统**。异步执行能解锁更高并行度，但会引入结果协调、状态一致性和错误传播三大难题；随着模型能胜任更长更复杂任务，异步收益将逐渐抵消其复杂度。
- **附录 3 项补充模式**：
  1. **多轮状态变更任务的终态评测（End-state evaluation）**：对于会持续修改外部环境的 Agent，逐轮校验路径过于脆弱，应评估最终状态是否达成目标，或在复杂工作流的关键节点设置离散状态检查点。
  2. **超长对话管理（Long-horizon conversation management）**：数百轮交互会打爆标准上下文窗口；采用「阶段完成即摘要并存入外部记忆」「接近上限时拉起全新干净上下文的子代理并做好交接」「随时从记忆取回研究计划」的分布式续接方式。
  3. **子代理直写文件系统，避免「传话筒失真（game of telephone）」**：让子代理通过工具将代码、报告、可视化图表等结构化产物直接写入外部制品系统（artifact systems），仅向主协调器回传轻量引用路径。这既避免多级转述丢失细节，也省下将大产物拷贝进主对话历史的 Token 开销。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

| 实验 / 案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 内部广度研究评测（S&P 500 IT 板块董事会成员案例） | Anthropic 内部研究评测集（广度优先、多独立方向并行查询） | 单 Agent `Claude Opus 4` | 多 Agent（`Claude Opus 4` 主 + `Claude Sonnet 4` 子）提升 **+90.2%**；单 Agent 串行搜查失败 | 正文 `Benefits of a multi-agent system`（第 46 行） | 未披露评测集规模、具体任务分布、基线绝对分与统计显著性；仅代表广度可并行研究题，不能外推为通用任务成功率提高 90.2 个百分点。 |
| BrowseComp 方差归因分析 | [BrowseComp](https://openai.com/index/browsecomp/) 评测（定位难以查找信息的浏览型 Agent） | 方差解释度拆解（三因子模型） | 三因子合计解释 **95%** 表现方差；其中 **Token 消耗量单独解释 80%**，其余两因子为工具调用次数与模型选择 | 正文第 48 行 | 属相关性/方差归因分析，并非「只要盲目堆 Token 就必涨分」的因果保证；前提是任务允许有效并行探索。 |
| 模型代际效率倍增对照 | BrowseComp 语境下的模型效率比较 | `Claude Sonnet 3.7`（**2× Token 预算**） | 升级到 **`Claude Sonnet 4`** 带来的性能增益大于将 Sonnet 3.7 Token 预算翻倍 | 正文第 48 行 | 未给出具体绝对分数差或费用折算比；说明架构扩 Token 需与模型升级收益协同权衡。 |
| 生产使用量 Token 倍数估计 | Anthropic 实际使用数据（“In our data”） | 普通聊天交互（Chat = 1×） | 单 Agent 约 **4×** Token；多 Agent 约 **15×** Token | 正文第 50 行 | 以「普通聊天」为分母的使用量经验估计，并非同一批固定题目下的受控 A/B 测试；**不可直接与 +90.2% 相除计算 ROI**。 |
| MCP 工具描述自我改进实验 | `tool-testing agent` 对有缺陷的 MCP 工具反复试调用数十次并重写描述 | 使用原版缺陷工具描述的 Agent | 后续 Agent **任务完成时间降低 40%** | 正文原则 5（第 76 行） | 未公布工具数量、样本规模与失败率变化，属工程经验案例；收益高度依赖原始工具描述有多差。 |
| 双层并行提速实测 | 复杂研究查询（3–5 个并行子代理 + 每个子代理 3+ 并行工具） | 早期串行搜索 Agent | 复杂查询研究耗时**最高削减 90%**（从数小时缩至数分钟） | 正文原则 8（第 79 行） | 口径为「up to 90%」（上限而非中位数），依赖任务真实并行度与外部搜索接口吞吐限制。 |
| 早期小样本评测效应量举例 | 约 **20 条** 代表真实使用模式的查询 | 初始提示词版本 | 示例性指出早期改动可把成功率从 **30% → 80%** | 正文 `Effective evaluation`（第 87 行） | 原文使用 `might boost` 语气，属方法论量级示意而非某次正式发布的实验报告。 |
| LLM-as-judge 方案对比 | 数百条自由文本研究输出（5 维 Rubric） | 拆分为多个独立 Judge 分别打分 | **单次 LLM 调用**（输出 `0.0–1.0` + `pass-fail`）最一致、与人工判断对齐最好 | 正文第 89 行 | 未公开 Judge 模型型号、与人类评分者间的一致性系数（如 Cohen's kappa）。 |
| Clio 真实生产用例分布 | Research 功能真实线上对话的 Clio 嵌入聚类 | 全部 Research 用例 | Top 5：专业领域软件系统 **10%**、专业与技术内容 **8%**、商业增长与创收策略 **8%**、学术研究与教育材料 **7%**、人物/地点/组织核验 **5%**（合计 38%） | 文末 `02-02.webp` 及说明（第 115 行） | 仅展示前 5 大类比例（其余 62% 分散在长尾聚类），反映早期采纳者画像，不等同于全部企业场景需求分布。 |

*此外，原文还记录了三组具象定性反例：① 早期无缩放规则时简单问题触发 **50 个子代理**；② 模糊委派指令「research the semiconductor shortage」导致 1 个子代理误查 2021 汽车芯片危机、2 个重复查 2025 供应链；③ 人工评测发现早期 Agent 系统性偏好 SEO 内容农场而非学术 PDF 或个人博客。*

### 3.2 原文图表与本地资产索引

| 本地资产链接 | 图题 / 类型 | 回答的问题与关键视觉信息 |
|---|---|---|
| [02-00.webp](../../../raw/anthropic/assets/02-00.webp) | *High-level Architecture of Advanced Research*（架构图） | 明示 `Claude.ai` 与多 Agent 系统的交互及 `Lead agent` 的 5 类工具（`search tools + MCP tools + memory + run_subagent + complete_task`）；左侧示例查询为列出 2025 年美国至少 100 家 AI Agent 公司；右侧含 `Citations subagent`、`Memory` 与 3 个带自循环的 `Search subagent`。 |
| [02-01.webp](../../../raw/anthropic/assets/02-01.webp) | *Multi-agent System Process Diagram*（时序图） | 展示 `User → System → LeadResearcher → Memory / Subagent1 / Subagent2 → More research needed? → CitationAgent → Persist results → User` 全流程。**核查注记**：原图有两处疑似绘图笔误——两条 `complete_task` 回传起点互换交叉，`CitationAgent` 阶段两道横向箭头均朝左指 `System`，应以正文第 66 行为准。 |
| [02-02.webp](../../../raw/anthropic/assets/02-02.webp) | *Clio embedding plot*（聚类散点图） | 呈现真实用户用法分布：除图注 Top 5 外，可见金融投资、量化交易、法律合规、设备排障、翻译学习、语音方案、可视化设计、社媒策略、体育赔率、药理/脑科学及宗教文化研究等簇群。 |
| [02-03.svg](../../../raw/anthropic/assets/02-03.svg) | *Want to learn more?*（装饰图） | 文末「Explore courses」区块的 1000×1000 单色线条插画，无技术信息。 |

### 3.3 重要外部链接与延伸资源

正文共含 **11 条唯一 URL**（含 1 条文首自链指向原文，以及 **10 条**被引用的外部文档/资源；另 frontmatter `via` 字段记录了二次转载捕获来源，不计入原作者引用）：

| # | 链接标题 / 锚文本 | URL | 在原文中的作用 |
|---|---|---|---|
| 1 | Anthropic（自链） | `https://www.anthropic.com/research/multi-agent-research-system` | 文首导航条指向官方原文 |
| 2 | Research capabilities | `https://www.anthropic.com/news/research` | 介绍本文背后的 Claude Research 产品发布背景 |
| 3 | BrowseComp | `https://openai.com/index/browsecomp/` | 80% / 95% 方差归因分析所依托的浏览研究基准 |
| 4 | interleaved thinking | `https://docs.anthropic.com/en/docs/build-with-claude/extended-thinking#interleaved-thinking` | 子代理在工具调用后评估结果与修正查询的核心机制文档（文内引用 2 次） |
| 5 | Console | `https://console.anthropic.com/` | 原则 1「像 Agent 一样思考」搭建 1:1 仿真观测环境的官方平台 |
| 6 | MCP servers | `https://modelcontextprotocol.io/introduction` | 原则 4 外部工具接入与描述质量参差问题对应的协议简介 |
| 7 | Extended thinking mode | `https://docs.anthropic.com/en/docs/build-with-claude/extended-thinking` | 原则 7 主/子 Agent 可控草稿纸能力文档 |
| 8 | open-source prompts in our Cookbook | `https://platform.claude.com/cookbook/patterns-agents-basic-workflows` | 文中导流至官方开源提示词与基础工作流示例 |
| 9 | rainbow deployments | `https://brandon.dimcheff.com/2018/02/rainbow-deploys-with-kubernetes/` | 生产运维中引用 Kubernetes 彩虹部署经典实践 |
| 10 | Clio | `https://www.anthropic.com/research/clio` | 隐私保护型对话聚类分析方法，用于生成 `02-02.webp` 用例分布 |
| 11 | Explore courses | `https://anthropic.skilljar.com/` | 文末延伸学习课程入口 |

---

## 4. 产品与 UX 视角提炼

1. **只对「高价值、可并行」启动深查**：15× 普通聊天的 Token 成本决定了它不是默认聊天模式，而是面向复杂技术选型、商业策略、学术综合与多源核验的专门产品。原文记录的用户收益为发现盲区商机、理清复杂医疗选项、排查棘手 Bug 及节省数天工作。
2. **`CitationAgent` 筑牢核查信任**：把引用归因拆成独立后处理阶段，让每条主张回指原始文档，是研究类产品可信交付的核心。
3. **人工走查守住信息源品质**：自动指标易漏掉 SEO 内容农场偏好，需持续靠真人测试发现并将权威一手源偏好固化为提示词启发式。
4. **断线续跑是长耗时 UX 底线**：长任务不能因单步抖动让用户从头等；需支持检查点续跑，并允许模型感知报错后换路。
5. **隐私保护型聚合洞察**：用 Clio 只看主题聚类、不看对话正文，兼顾需求洞察与隐私边界。

---

## 5. 工程与生产落地提炼

1. **先画并行边界与 Token 预算，再决定是否上多 Agent**：如果任务需要全体成员共享一份紧密耦合的上下文（原文以大多数编程任务为例），拆多 Agent 只会放大协调失败与成本。确认可并行后，必须在系统提示词中写死**工作量缩放规则**（1 / 2–4 / 10+ 档位）和**委派四要素**（目标、格式、工具与源、边界）。
2. **防截断持久化 + 防传话筒落盘**：当主窗口有硬上限（如本文的 200,000 Token）时，在规划完成的第一时间就将研究计划写入 `Memory`；同时对代码、报告、图表等结构化大产物采用**子代理直写外部制品/文件系统 + 回传轻量引用**的模式，既省 Token 又保真。
3. **双层并行是延迟杀手锏，但需正视同步木桶效应**：主拉起 3–5 个子代理、子并行调 3+ 个工具即可削减最高 90% 等待时间；但在同步批次架构下，要做好超时治理与重试，并提前规划何时为「中途纠偏 / 子间协同 / 避免单慢阻塞」引入异步机制。
4. **高杠杆工程飞轮：Console 仿真 + Agent 修工具描述 + 20 题小样本 + 单次 Judge**：
   - 先用 20 条真实查询建立可快速回归的评测集；
   - 用单次 LLM-as-judge 调用（5 维 Rubric、`0.0–1.0` + `pass-fail`）替代复杂多 Judge 编排；
   - 搭建自动化 `tool-testing agent` 对新接入的 MCP 工具批量压测并重写模糊描述，直接回收效率红利；
   - 上线前通过 1:1 Console 仿真把常见失败模式肉眼走查一遍。
5. **生产运维三件套**：**① 确定性重试/检查点 + 错误回传模型自适应**；**② 隐私保护型全链路 Trace（聚焦决策模式与交互结构）**；**③ 彩虹部署（Rainbow Deployment）**确保发布不斩断长跑中的在途会话。

---

## 6. 原文局限、隐含前提与未决问题

1. **核心基准透明度不足**：`+90.2%` 来自未公开的内部研究评测（缺题目数量、评分 Rubric、基线绝对分、置信区间及是否统计了同成本预算对比——即多 Agent 多花数倍 Token 是否公平比较），读者无法据此独立复现或精确计算投入产出比。
2. **4× / 15× 倍数口径偏粗**：该倍数来自 Anthropic 线上使用数据中相对「普通聊天」的粗略估计，没有按任务难度分层，也未拆分输入/输出/缓存命中 Token 与真实美元账单。
3. **「Token 解释 80% 方差」的因果边界**：在 BrowseComp 上的方差归因本质上是统计相关性，不能推导出「无限增加 Token 必然线性涨分」；原文自己也在紧接着的段落承认升级模型（Sonnet 4 vs 3.7×2）可能比翻倍预算更划算。
4. **未展开成本护栏与安全风险**：全文讨论了避免过度派生（如 50 个子代理）和工具选型，但几乎没有涉及**硬预算熔断器、外部网页提示词注入（prompt injection）防护、Google Workspace/MCP 私有数据跨源外泄隔离、以及 `CitationAgent` 自身的幻觉/张冠李戴误差率**。
5. **同步到异步仍是未决路线**：原文坦言当前同步执行存在明显瓶颈，但尚未给出异步协调、状态一致性与错误传播的落地方案或生产实测。
6. **未正面回答 `Opus 4 + Sonnet 4` 异构选型的消融对比**：没有展示「全 Sonnet 4」或「全 Opus 4」在同评测集上的分数与成本对照，因此难以量化强主弱子搭配各自的边际贡献。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **`01-全景全书`**：
  - [0.2（第 47 行）](../../../docs/01-全景全书.md#sec-0-2)：准确将 `Anth-02` 作为「按部门划分子代理何时成立」的对照正例（研究任务可独立追查线索）。
  - [1.4（第 153–163 行）](../../../docs/01-全景全书.md#sec-1-4)：覆盖了上下文隔离、真实墙钟并行、4×/15× 账单、BrowseComp 80%/95%、委派四要素、缩放规则（1 / 2–4 / 10+）、共享文件系统传长产物、断点恢复与彩虹部署五项约束。
  - [1.5（第 190 行）](../../../docs/01-全景全书.md#sec-1-5)：用非常精准的判断标准（「扩大搜索覆盖 vs 维持不断变化的承诺」）对比 `Anth-02` 与其他反例。
  - [10.1（第 1051 行）](../../../docs/01-全景全书.md#sec-10-1)：准确区分了 `+90.2%` 来自内部广度研究评测、4×/15× 为「另据使用量估计」、80%/95% 来自 BrowseComp。
- **`02-产品精要`**：
  - [2.3（第 85 行）](../../../docs/02-产品精要.md#sec-2-3)：极其克制准确地指出 `+90.2%` 与 `4× / 15×` 分母不同、不能直接相除估算性价比，并据此设计出「快速查看 vs 补查遗漏」两档交互承诺。
- **`03-工程精要`**：
  - [4.1（第 263–273 行）](../../../docs/03-工程精要.md#sec-4-1)：准确复述了 S&P 500 IT 董事会案例、`+90.2%`、4×/15× 的分母边界，并将其归入「各分支能独立产出可验证结果」的拆分场景。
  - [4.2（第 282 行）](../../../docs/03-工程精要.md#sec-4-2)：准确引用了 `Opus 4 主 + Sonnet 4 并行检索` 作为「难在拆解和验收」的强协调弱执行配置案例。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · 口径细微偏严（`#sec-1-4` 第 159 行）**：该行写作「Anthropic **实测**单 Agent 消耗约普通聊天的 4 倍 Token，多 Agent 消耗约 15 倍 Token」；但原文用词是 `In our data, agents typically use about 4×...`（使用量估计，第 1051 行和 `02-产品精要` 第 85 行已准确写成「估计/估算」），建议把第 159 行「实测」改为「线上使用量估计」，并补入原文的**模型代际效率倍增对照**（升级 Sonnet 4 > 给 Sonnet 3.7 翻倍 Token 预算）及原文关于「编码任务当前真实并行度低、LLM 不擅长实时协作」的边界说明。
2. **`01-全景全书` · 遗漏核心架构组件与提示词原则（建议补入 `#sec-1-4` 或交叉链接第 2/4/5 章）**：完全漏写了独立后处理 **`CitationAgent`**、主 Agent 在 **200,000 Token 截断前将计划存入 `Memory`** 的持久化设计、以及 `02-00.webp` 的 5 类工具契约；同时 8 条提示词原则只收了 3 条，漏掉了「**先宽后窄搜索**」「**Extended / Interleaved thinking 作为可控草稿纸**」「**tool-testing agent 重写 MCP 工具描述使耗时降 40%**」「**双层并行（3–5 子 × 3+ 工具）使耗时最高降 90%**」和「**Console 1:1 仿真观察**」。
3. **`01-全景全书` · 遗漏评测与运维关键经验及索引映射（建议补入第 6 章、第 5 章及 `#sec-10-2` 第 1067 行）**：`10.2` 表目前只把 `Anth-02` 标在「第 1 章」，实际它还为第 2 章（超长对话/Memory）、第 4 章（工具描述自迭代）、第 5 章（错误级联、模型自适应报错、隐私保护型结构观测、同步瓶颈 vs 异步风险）和第 6 章（**20 条小样本起步**、**单次 LLM-as-judge 调用胜过多 judge 拆分**、**人工测试抓出 SEO 内容农场偏见**、**多轮状态变更终态评测**）提供了一手证据。
4. **`02-产品精要` · 遗漏 `CitationAgent` 信任设计、Clio 真实场景分布与断线续跑 UX（建议补入 `#sec-2-3`）**：当前 `#sec-2-3` 聚焦深查档位与成本账，但缺少原文最直接的产品侧证据——**Clio Top 5 真实用户场景占比**（专业软件 10%、专业内容 8%、商业增长 8%、学术教育 7%、人物/组织核验 5%）、通过独立 `CitationAgent` 确保主张可溯源、人工走查拦截低质 SEO 内容农场、以及长耗时任务「不让用户因局部故障重头再等」的续跑预期。
5. **`03-工程精要` · 遗漏双层并行量化、同步执行瓶颈与工具自优化闭环（建议补入 `#sec-4-1` / `#sec-4-2`）**：`#sec-4-2` 用 15/30/50/65 秒假设算例讲清了最长路径木桶效应，但漏掉了原文 **3–5 子 × 3+ 工具最高降 90% 耗时**的真实实践、**同步执行三大瓶颈**（不能中途纠偏、子间不能协作、单慢子阻塞全局）与异步化三大代价（结果协调、状态一致性、错误传播）。同时建议补充 **`tool-testing agent` 重写 MCP 工具描述降 40% 耗时**、**单次 LLM-as-judge 反超多 judge 拆分**、**彩虹部署 + 隐私保护型轨迹可观测性 + 错误回传模型自适应**等生产级经验。

---

## 8. 互动学习素材雏形

### 反例场景：把「半导体短缺」拆给三个模糊的子代理
某团队照搬多 Agent 架构做行业研究平台，主 Agent 接到用户问题「梳理半导体短缺的现状与影响」，直接向 3 个子代理派发同一句极简指令：「research the semiconductor shortage」。结果运行 8 分钟、烧掉 18× 普通聊天的 Token 后：子代理 A 花了 12 轮深挖 2021 年汽车芯片危机；子代理 B 和 C 搜索了几乎相同的 2025 年供应链新闻；且三者均优先摘抄了排名靠前的 SEO 内容农场汇总文章。**诊断**：同时踩中原文三个已知反模式——① 委派缺少四要素（目标、格式、工具源、边界），② 缺少「按复杂度缩放」与「先宽后窄」约束，③ 缺少信源质量启发式（一手学术 PDF/公告优先）。

### 证据判断题
**题干**：根据 `Anth-02` 的原文数据，以下哪项推论**可以成立**？
- A. 在 BrowseComp 评测中 Token 消耗量单独解释了 80% 方差，因此把单 Agent 的 Token 预算直接翻倍，一定比升级新一代模型更划算。
- B. 既然多 Agent 在内部研究评测中较单 Agent 提升 90.2%，而消耗约为普通聊天的 15 倍（单 Agent 为 4 倍），因此每多花 3.75 倍 Token 就能稳定换取 +90.2% 的业务准确率。
- C. 对于「需要追踪多种独立线索的开放式研究」，将主研究计划在达到窗口截断前存入外部记忆，并把子代理的大产物直写文件系统、只回传引用，可以同时缓解上下文溢出与多级转述失真。
- D. 只要给评估 Agent 的自由文本报告拆配 5 个专职 LLM Judge（各管一个维度），其一致性必然高于单次 LLM 调用打分。

**答案与解析**：**选 C**。
- A 错：原文明确指出升级到 `Claude Sonnet 4` 的性能增益**大于**将 `Claude Sonnet 3.7` 的 Token 预算翻倍。
- B 错：`+90.2%` 来自内部广度研究评测（分母是单 Agent），`4× / 15×` 来自线上使用量估计（分母是普通聊天），两组数据口径不同，不能直接相除推导线性 ROI。
- C 对：分别直接对应原图 `02-01.webp`（防 200,000 Token 截断保存计划至 Memory）与附录第 3 条（artifact systems 避免 "game of telephone"）。
- D 错：原文实测恰恰相反——尝试拆分多个 Judge 后，发现**单次 LLM 调用 + 单份提示词输出 `0.0–1.0` 和 `pass-fail`** 最一致、与人类判断对齐最好。

### 可动手小练习
**任务**：为你的内部调研助手设计一份**「主 Agent 委派子代理的 4 要素模板 + 缩放规则」**，并在本地 5 条真实查询（含 2 条简单事实、2 条双对象对比、1 条多维行业盘点）上做前后对照：
1. **旧版对照**：允许主 Agent 只传一句话子任务；
2. **新版约束**：在提示词中加入缩放档位（`1 Agent × 3–10 次` / `2–4 × 10–15 次` / `10+`）、委派四要素（`Objective` / `Output Format` / `Tools & Sources` / `Boundaries`）及「先宽后窄 + 一手权威源优先」启发式；
3. **检查表**：记录每题的**子代理数量、重复查询数、总耗时、Token 消耗**，并用单次 LLM-as-judge（5 维 Rubric，`0.0–1.0` + `pass-fail`）与人工抽查对比哪一类查询最值得开多 Agent。

---

## 9. 2026-12 终局回望校准

> 校准基准：2026-12-21 ｜ 分级：`T1-高漂移/早期奠基或被显式修正` ｜ 厂内主线：[Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

站在 2026 年底看，`Anth-02`（2025-06-13，E1）并非过时旧案，而是**边界清晰的奠基原型**。五条不变量跨代仍成立：

1. **「搜索的本质是压缩」与上下文隔离**：把噪声检索隔离在独立子窗口、只回传凝练结论，仍是并行研究突破单窗口信噪比的底层逻辑；[Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) 将其正式提炼为「按上下文切分」。
2. **大产物外置引用（防传话失真）**：子代理直写外部制品/文件系统并回传引用，已被 `DS-02` 的 Inline & Spill、`Anth-18` 的共享 Git 与 `DS-17` 的单检出协作共同印证。
3. **溯源归因独立后处理**：`CitationAgent` 让每条主张回指原文，仍是研究类产品的信任底线；后续只是扩展为测试、差分神谕等更广义的可核验交付。
4. **模型代际效率压过盲堆 Token**：「升级 Sonnet 4 > 给 Sonnet 3.7 翻倍预算」至今仍是防止靠烧钱补架构缺口的清醒剂。
5. **生产三件套与小样本起步**：检查点续跑+错误自适应回传、隐私保护型轨迹观测、彩虹部署防断流，以及 ~20 条真实查询抓大效应量，仍是上线底盘。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

2025-06 至 2026-12 间，真正改变 `Anth-02` 结论的不是“研究需要并行”，而是**三类前提变化**：① 前沿模型跨过 `Opus 4.6 / 5 / Fable 5 / Opus 5.5` 门槛（内置 thinking 常开、长窗口与按需工具加载成熟）；② 行业从“按部门造常驻子代理”撞上康威定律；③ 评测与效率研究补齐了成本方差与环境噪声视角。

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **多 Agent 拓扑默认作为扩展方向** | 广度研究可独立并行、窗口截断硬限制为 200k Token | **收窄为 3 条件例外**：按组织墙常驻子代理 + 顶层编排器会触发康威定律 5 类失效（Latency 客户实测单主循环约快 2×）；默认折回「单主循环 + Skills + Tool Search」，仅在上下文膨胀实测降质、并行需全新临时窗口、或工具/提示词冲突时拆子代理。 | [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) |
| **强制委派与固定缩放档位（1 / 2–4 / 10+）** | Opus 4 / Sonnet 4 易对简单题派生 50 个子代理、缺自觉边界 | **需重测/减负**：在 2026 强模型上，“强制委派”在 44 张模拟工单上额外推高约 `+55%` 开销，硬写过程与助推词反而压缩恰当结构区间（goldilocks zone）；缩放档位仅作软启发式或弱模型护栏，不宜死锁。 | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) |
| **「编程等强耦合任务不适合多 Agent」** | 2025 年模型不擅长实时协同、缺共享状态与验证 Oracle | **部分改写（加条件成立）**：强耦合任务仍忌随意按角色拆，但一旦存在**可切分的外部验证 Oracle + 共享状态原语**（如 `Anth-18` 的 GCC + Git 锁文件，或 `DS-17` 的共享任务板 + 乐观 `revision`），多 Agent 在限时工程基准上可显著领先单 Agent。 | [Anth-18](../anthropic/Anth-18-building-c-compiler.md)、[DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) |
| **同步批次是唯一生产形态，异步化过于昂贵** | 当时缺乏耐久邮箱、任务板与全双工 ReAct 运行时 | **被部分突破**：`DS-02` 以异步 `start()/stop()` 解除会话阻塞，`DS-17` 以持久邮箱 + `advisory write scopes` + 仅限 Lead 的 `interrupt_agent` 跑通长程团队协作；但**错误传播与无消融等成本账仍未彻底封口**。 | [DS-02](../deepseek/DS-02-super-agent-architecture.md)、[DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) |
| **`+90.2%` 与 `4× / 15×` 粗账、单次 Judge 稳健** | 内部广度研究评测 + 线上估计口径；缺环境与 Harness 变量控制 | **口径补严、须防混淆**：同一模型检查点换不同 Harness 单任务 Token 可相差 **2.3×–2.8×**；仅改容器资源配置可在 `Terminal-Bench 2.0` 制造 **6pp** 噪声（`p < 0.01`）。20 题小样本 + 单 Judge 仅适合原型初筛，进入上线须补 `pass@k/pass^k`、环境固定与人工校准。 | [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md)、[Anth-12](../anthropic/Anth-12-demystifying-evals-for-ai-agents.md)、[Anth-17](../anthropic/Anth-17-infrastructure-noise.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Anth-22 · 什么时候该把子 Agent 并回主循环](../anthropic/Anth-22-fold-subagents-into-main-loop.md) | Anthropic · 2026-10-22 | **同厂显式修正**：肯定 `Anth-02` 并行研究正例，但反制其被误用为部门制常驻子代理模板；给出 5 类康威失效与 3 条保留判准。 | 默认用单主循环 + Skills + Tool Search；只有命中上下文膨胀/并行新窗口/指令冲突才拆。 |
| [DS-17 · DeepSeek-V4.1-Flash 技术报告](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) | DeepSeek · 2026-09-17 | **跨厂互补与边界推进**：突破 `Anth-02` “编码不适合多 Agent”与纯同步假设——用共享任务板、`revision` 锁、持久邮箱与 `DAG 关键路径延迟` RL 奖励，在 `ProgramBench`（8h `30.04% vs 20.39%`）和 `FrontierSWE v2`（20h `32.90% vs 28.20%`）胜出，但 `12h` 回落且缺等成本/去训练消融。 | 长跑工程拆多 Agent 前，先确认有无可验证测试 Oracle 和任务时长拐点，别盲目照搬限时分数。 |
| [DS-02 · Super-agent 设计探索](../deepseek/DS-02-super-agent-architecture.md) | DeepSeek · 2026-10-31 | **跨厂同步→异步演进**：直面 `Anth-02` 未解的同步阻塞与单人注意力上限（约 3–5 活跃会话），将同步 ReAct 改为全双工异步 `start()/stop()` + Inline & Spill + 投机执行，仍停留在架构探索/模拟负载阶段。 | 对用户长耗时交互体验借鉴异步双工与外置溢出；对强一致任务仍保留乐观锁与人工打断权。 |
| [MiniMax-01 · MiniMax Code Harness 效率工程](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) | MiniMax · 2026-12-08 | **跨厂成本标尺校准**：把 `Anth-02` 粗略的 `4×/15×` 使用量估计升级为受控效率科学——证明同检查点跨 Harness 成本差达 **2.3×–2.8×**（得分仅差 1.31pp）。 | 别再把 Token 翻倍简单归因于“多 Agent 本身”；先审计 Harness 冗余与工具回包膨胀。 |
| [Goog-03 · Agent 上线前的开发指南](../google-cloud/Goog-03-devs-guide-production-agents.md) | Google Cloud · 2026-02-26 | **跨厂生命周期对照**：与 `Anth-02` 生产运维三件套呼应，补齐五维交付地图（偏框架导读，无定量基准或源码）。 | 用作团队上线自检清单；具体原语与数值仍须回落到 Anthropic/DeepSeek 一手实验。 |

*本厂全史脉络详见：[Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)；跨厂全景详见：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。*

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 遗留「待跨篇复核问题」逐条解答**：
1. **「多 Agent 并行 vs 单主循环折叠」边界演进**：已收束——`Anth-02` 的“强耦合慎拆”依然成立，但拆分阈值变得更严：不是“任务听起来复杂就拆”，而是先折回单主循环 + Skills + Tool Search，仅在 `Anth-22` 的三条硬判准成立时才拆；`4×/15×` 则被校准为非受控粗估，叠加 Harness 自身 2.3×–2.8× 方差与强制委派 +~55% 惩罚，拆分前必须算清“额外窗口 vs 协调损耗”。
2. **同步阻塞是否被异步/看板调度取代**：部分取代但风险未清零——`DS-02`（异步 ReAct + Inline & Spill）、`Anth-18`（Git + 任务锁文件）、`DS-17`（共享任务板 + 乐观 `revision` + 持久邮箱 + Lead-only interrupt）分别给出了三种落地路径；但状态冲突、错误级联及“超时回落”（如 `ProgramBench` 8h 见顶、12h 下滑）证明异步化只是换了一组工程债。
3. **8 条提示词规则在新模型上哪些已过时**：**保留**“委派四要素”“先宽后窄（无权威线索时）”“双层并行”“tool-testing 改工具描述”与“Console 观察轨迹”；**精简/重测**“Extended/Interleaved thinking 人工草稿纸指引”（新模型 thinking 常开）、“硬写全大写助推词与验证仪式”（+11%/+23%）及死板的“固定缩放档位”（弱模型保底，强模型改为 `effort` 旋钮 + 目标约束）。
4. **评测与安全护栏纵深对齐**：`Anth-02` 的 20 题小样本 + 单次 Judge 在原型期依旧有效，但生产阶段必须补入 `Anth-12` 的终态/轨迹双维度与 `pass@k/pass^k`、`Anth-17` 的容器资源噪声控制（6pp 警钟），以及 `Anth-13/14/15` 的沙盒遏制与提示词注入防护（补足 `Anth-02` 当年缺失的跨源外泄隔离与硬预算熔断）。

**升级后三书精确落位锚点**：
- `01-全景全书`：[1.4](../../../docs/01-全景全书.md#sec-1-4)（并行窗口隔离、双层并行、防传话落盘、账单与部署五约束）· [1.5](../../../docs/01-全景全书.md#sec-1-5)（“扩大搜索覆盖 vs 维持变化承诺”判断尺）
- `02-产品精要`：[2.3](../../../docs/02-产品精要.md#sec-2-3)（`+90.2%` 与 `4×/15×` 分母不可相除、快查 vs 补漏双档承诺、`CitationAgent` 溯源信任）
- `03-工程精要`：[4.1](../../../docs/03-工程精要.md#sec-4-1)（独立可验证结果才拆分支）· [4.2](../../../docs/03-工程精要.md#sec-4-2)（强协调弱执行选型与最长路径木桶效应）

**未来互动学习网站模块切入点**：
- **模块名**：「多 Agent 拆分决策台（Split-or-Fold Lab）」
- **用户操作**：选 3 类任务（① 简单事实核验、② 行业多维盘点、③ 共享代码库强耦合重构），调节三个旋钮——**架构**（单主循环+Skills / 同步 Orchestrator-Worker / 共享任务板异步）、**委派指令**（模糊一句话 vs 四要素+缩放）、**模型与 Harness**（2025 堆砌规则 vs 2026 减法+`effort`）；点击回放轨迹与账单。
- **观察到的认知反转**：① 简单题上“多 Agent+模糊委派”比单主循环慢 2×、烧 15×–18× Token 且更易命中 SEO 农场；② 2026 强模型上强制委派反多花 ~55% 预算；③ 唯有“独立窗口减噪并行”或“有外部验证 Oracle”时，多 Agent 墙钟曲线才反超单循环，并直观理解为何 `+90.2%` 与 `15×` 不能直接相除算 ROI。
