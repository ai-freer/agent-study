---
id: "Anth-05"
vendor: "Anthropic"
title_zh: "如何与 Agent 一起改进工具"
title_en: "Writing effective tools for agents — with agents"
published_at: "2025-09-11"
era: "E2 (2025.09–2026.01)"
kind: "engineering"
domains:
  - "D4-工具与技能接口"
  - "D6-评测与自进化飞轮"
  - "D2-循环与上下文工程"
official_url: "https://www.anthropic.com/research/writing-tools-for-agents"
raw_path: "raw/anthropic/05-writing-tools-for-agents.md"
assets_count: 8
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-05 · 如何与 Agent 一起改进工具

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 如何与 Agent 一起改进工具 |
| 英文原题 | Writing effective tools for agents — with agents |
| 厂商与署名 | Anthropic（主笔 Ken A；Research、MCP、Product Engineering、Marketing、Design、Applied AI 团队协作） |
| 发布日期与代际 | 2025-09-11 · E2 (2025.09–2026.01) |
| 资料类型 | `engineering`（工程方法论与内部评测复盘） |
| 架构域 | `D4-工具与技能接口`、`D6-评测与自进化飞轮`、`D2-循环与上下文工程` |
| 官方原文外链 | <https://www.anthropic.com/research/writing-tools-for-agents> |
| 本地原文链接 | [原文](../../../raw/anthropic/05-writing-tools-for-agents.md)（251 行，24,627 B，完整归档） |
| 本地附件/图表 | 8 张 WebP 图表：`05-00.webp` 至 `05-07.webp`（见第 3.2 节） |
| 现行三书映射 | [01-全景全书 §4.1](../../../docs/01-全景全书.md#sec-4-1) / [§4.4](../../../docs/01-全景全书.md#sec-4-4) · [02-产品精要 ≈§10.5](../../../docs/02-产品精要.md#sec-10-5) · [03-工程精要 §3.1](../../../docs/03-工程精要.md#sec-3-1) |

---

## 1. 30 秒导读与问题语境

**核心论点**：工具不是传统 API 的 1:1 封装，而是一类全新的软件契约——**确定性系统与非确定性 Agent 之间的交互契约**。因此，在不训练底层模型的前提下（原文脚注 1：`Beyond training the underlying LLMs themselves.`），提升 Agent 工具调用能力最有效的方式，不是凭直觉手写接口，而是建立「**快速原型 → 贴近真实业务的评测集 → 交给编码 Agent 阅读原始轨迹并批量重构工具**」的迭代闭环，并据此落实五条以人类直觉与上下文效率为核心的设计原则。

**历史与技术语境**：本文发表于 2025 年 9 月，正值 Model Context Protocol（MCP）让 LLM Agent 能够一次挂载潜在数百个工具的节点。开发者普遍陷入的误区是把既有 REST API 或数据库操作直接包成 MCP Server 丢给模型。Anthropic 以自家内部工作区（Slack、Asana、Gmail 等真实项目、文档与消息）为实验场，用 Claude Code 对工具进行多轮评测与重构，最终在留出测试集（held-out test set）上反超了人类研究员与初代 Claude 生成的「专家版」实现。

**一句话带走**：对 Agent 最「符合人体工学」的工具往往也最容易被人类新同事一眼看懂；而报错信息、截断提示和工具描述本身，都是运行在模型上下文里的 Prompt。

---

## 2. 原文核心架构与机制拆解

原文由两大部分组成：**前半部是开发与优化工作流（How to write tools）**，回答「怎么和 Agent 一起把工具写好」；**后半部是五项核心设计原则（Principles for writing effective tools）**，回答「好工具长什么样」。两者并非平行的七八条口号，而是「方法论闭环 + 沉淀出的设计模式」的上下游关系。

### 2.1 前提重构：从确定性契约到非确定性契约

传统函数调用（如 `getWeather("NYC")`）建立在确定性系统之间，相同输入必然产生相同输出。Agent 工具则面向非确定性调用方：用户问「今天要带伞吗？」，Agent 可能调用天气工具、凭通识作答、先追问城市，甚至产生幻觉或误解工具用法。因此设计目标不再是「向开发者暴露完整底层能力」，而是**最大化 Agent 借由工具采用多种成功策略解决问题的有效边界（surface area）**。

### 2.2 端到端闭环：与 Agent 协同编写与优化工具

```mermaid
flowchart LR
    P["1. 构建原型 (Prototype)<br/>llms.txt + 本地 MCP / DXT"] --> E["2. 设计真实评测集 (Eval Tasks)<br/>多步真实业务 + 可验证结果"]
    E --> R["3. 程序化执行循环 (Eval Loop)<br/>单任务独立 while 循环 + 采集指标"]
    R --> A["4. 轨迹诊断 (Analyze Transcripts)<br/>CoT/Interleaved Thinking + 原始轨迹"]
    A --> O["5. 协同重构 (Claude Code)<br/>拼接轨迹并批量更新实现与描述"]
    O --> H["6. 留出测试集验收 (Held-out Set)<br/>防止对训练评测过拟合"]
    H -->|"指标未达标"| E
    H -->|"泛化提升"| D["上线发布与持续观测"]
```

这一闭环包含三个阶段、若干关键工程机制：

1. **构建原型（Building a prototype）**
   - 凭空很难预判 Agent 对哪些工具顺手，必须先做可运行原型。若让 Claude Code 一次生成（one-shot），应先喂入相关库/API/MCP SDK 的 LLM 友好平铺文档（如官方 `llms.txt`，原文引用了 `docs.anthropic.com/llms.txt`）。
   - 封装方式有三条：本地 MCP Server（在 Claude Code 中用 `claude mcp add <name> <command> [args...]` 接入）、桌面扩展 DXT（在 Claude Desktop 的 `Settings > Developer` 或 `Settings > Extensions` 挂载），以及直接传入 Anthropic API 做程序化测试。
   - 人类亲自上手并收集早期用户反馈，建立对真实使用场景与提示词分布的直觉。

2. **运行评测（Running an evaluation）**
   - **构造强评测任务**：让 Claude Code 探索原型并生成数十组 prompt–response 对。强任务必须源于真实数据源与内部服务（避免过于简化的 toy sandbox），往往需要**数次甚至数十次工具调用**。原文给出鲜明对比：

   | 维度 | 强评测任务（推荐） | 弱评测任务（应避免） |
   |---|---|---|
   | 会议安排 | 下周约 Jane 讨论最新 Acme Corp 项目，附上上次规划会纪要并预订会议室 | 下周约 `jane@acme.corp` 开会 |
   | 日志排查 | 客户 ID `9182` 反馈单次购买被扣款 3 次，查出相关日志并判断是否波及其他客户 | 在支付日志中搜索 `purchase_complete` 和 `customer_id=9182` |
   | 客户挽留 | 客户 Sarah Chen 刚提交取消请求，准备挽留方案：说明离开原因、最有吸引力的方案及风险因素 | 查找客户 ID `45892` 的取消请求 |

   - **验证器（Verifier）设计**：每个任务配可验证的预期结果，既可以是精确字符串比对，也可以由 Claude 担任判官（LLM-as-judge）。但必须**避免过度严格的验证器**误杀格式、标点或等价措辞不同但语义正确的答案。可按需标注「预期调用工具」以检验 Agent 是否理解工具用途，但因同一任务常有多条有效路径，**切忌过度限定或过拟合到单一策略**。
   - **执行架构与可观测指标**：推荐直接通过 LLM API 跑程序化评测，每个任务一个独立的简单 `while` 循环（交替 LLM 调用与工具调用）。在评测 Agent 的系统提示中，要求先输出推理（reasoning）和反馈（feedback）块，**再**输出工具调用与结果块——这既诱发思维链（CoT），也暴露选型动机；若使用 Claude，可直接开启 **Interleaved Thinking（交错思考）** 获得开箱即用的同类诊断视野。
   - **必采指标清单**：除顶层准确率（accuracy）外，同步采集**单次工具与整任务耗时、工具调用总次数、总 Token 消耗、工具报错数**。高频冗余调用提示分页/Token 阈值或合并机会；高频参数校验报错提示描述或示例不足。

3. **结果分析与与 Agent 协同改进（Analyzing results & Collaborating with agents）**
   - **关键警示——Agent 不会说出所有真相**：原文明确提醒，Agent 反馈中「**没说什么（omissions）**」往往比「说了什么」更重要，因为 LLM 并不总是「说自己真正想的」（引用 *Tracing the thoughts of a large language model*）。因此不能只读 Agent 的自述反馈或 CoT，必须**交叉审查原始轨迹（raw transcripts，含完整工具入参与返回值）**，学会「读出言外之意（read between the lines）」。
   - **真实线上回归案例（Web Search 工具）**：Anthropic 发布 Claude 网页搜索工具时发现，模型会无必要地在 `query` 参数后附加 `2025`，导致搜索结果出现时间偏差并拉低性能；最终通过改进工具描述纠正了该行为。
   - **批量协同重构与防过拟合**：把评测轨迹拼接后直接贴给 Claude Code，由它一次性诊断并协同重构多个工具的实现与描述，维持改动后的一致性。最关键的是**拆分训练集与留出测试集（held-out test set）**，验证改动带来的是泛化收益，而非对评测题目死记硬背。

### 2.3 五项核心工具设计原则（Principles for writing effective tools）

```mermaid
flowchart TD
    T["Agent 发起任务"] --> S1["原则 1: 选对工具并面向工作流整合<br/>少而精 + 合并多步链"]
    S1 --> S2["原则 2: 清晰命名空间 (Namespacing)<br/>服务/资源边界 + 评测前缀/后缀"]
    S2 --> C{"调用工具并执行"}
    C -->|"成功返回"| S3["原则 3: 返回高信号语义<br/>人类可读字段 + response_format 开关"]
    S3 --> S4["原则 4: Token 效率上限<br/>分页/过滤/切片 + 25K 默认截断引导"]
    C -->|"参数/执行报错"| S4E["原则 4 延伸: 可执行报错提示<br/>合法格式示例 + 下一步解析工具"]
    S4 --> CTX["进入有限上下文窗口"]
    S4E --> CTX
    S5["原则 5: 工具描述 Prompt 工程<br/>新员工视角 + 消除参数歧义 + MCP Annotations"] -.->|"预先引导选型与填参"| S1
    S5 -.->|"约束参数命名与格式"| C
```

1. **选择对 Agent 合适的工具（Choosing the right tools for agents）**
   - 工具并非越多越好。传统软件内存廉价、可逐条遍历；LLM 上下文有限，暴力读取全部结果会迅速耗尽预算（就像**从第一页逐行翻通讯录**，而人类会按字母直接跳到目标页）。
   - **反模式 → 整合模式**（原文三组对照）：
     - `list_contacts` → `search_contacts` / `message_contact`
     - `list_users` + `list_events` + `create_event` → `schedule_event`（内部查空闲并建日程）
     - `read_logs` → `search_logs`（只返回命中行及周边上下文）
     - `get_customer_by_id` + `list_transactions` + `list_notes` → `get_customer_context`（一次性汇总客户近期相关信息）
   - 每个工具应有清晰、互斥的职责，减少中间输出占用的上下文，并防止重叠工具分散 Agent 注意力。

2. **用命名空间划清边界（Namespacing your tools）**
   - 当 Agent 接入数十个 MCP Server、数百个工具时，命名空间可清晰划分功能边界：按服务（`asana_search`、`jira_search`）和按资源（`asana_projects_search`、`asana_users_search`）。
   - **实证发现**：**前缀式（prefix-based）与后缀式（suffix-based）命名空间在评测中有不可忽视的差异**，且不同 LLM 的敏感度不同，必须结合自身评测来选择。
   - 合理拆分与命名既减少加载进上下文的工具描述总量，也把部分推理计算从 Agent 上下文下沉回工具内部，降低错选、错参、漏调和误读返回值的整体风险。

3. **从工具返回有意义的上下文（Returning meaningful context）**
   - 优先考虑**上下文相关性而非灵活性**，剔除底层技术标识（如 `uuid`、`256px_image_url`、`mime_type`），保留对下游决策直接有用的语义字段（如 `name`、`image_url`、`file_type`）。
   - **消除晦涩 ID 幻觉**：仅把无规律的字母数字 UUID 映射为可读自然语言（或 **0-indexed 简短整数编号**），就能显著提高 Claude 在检索任务中的准确率并减少幻觉。
   - **双模返回开关 `response_format`**：当下级工具调用确实需要技术 ID 时（如先搜用户再发消息 `search_user(name='jane') -> send_message(id=12345)`），暴露枚举参数：
     ```ts
     enum ResponseFormat {
        DETAILED = "detailed",
        CONCISE = "concise"
     }
     ```
     还可进一步做成类似 GraphQL 的按需字段选择。在原文 Slack 搜索示例中，`detailed` 模式（含 `channel_id`、`user_id`、完整 UTC 时间、`thread_ts`、附件文件名）消耗 **206 tokens**，而 `concise` 模式仅保留可读内容消耗 **72 tokens**，约为前者的 **1/3**（节省约 65%）。
   - **响应序列化格式无银弹**：XML、JSON 还是 Markdown 表现更好，取决于模型训练分布与具体任务，必须通过评测决定。

4. **为 Token 效率优化工具返回（Optimizing tool responses for token efficiency）**
   - 不仅要优化上下文的**质量**，还要控制**数量**。任何可能膨胀的工具必须内置**分页（pagination）、范围选择（range selection）、过滤（filtering）与/或截断（truncation）**，并设定合理默认值。
   - **默认硬上限**：在 **Claude Code** 中，Anthropic 默认将工具返回值限制在 **25,000 tokens**。即使未来有效上下文继续增长，工具的上下文效率依然重要。
   - **截断与报错都是引导 Prompt**：
     - 截断示例（`05-05.webp`，Stripe `transactions_search`）：明确告知命中总数（`2,847 transactions`）、仅展示前 3 行表格、附上**全量 2,847 条的汇总统计**（总收入 `$458,291.00`、日期范围 `Jan 1 - Jan 15, 2024`），并给出可执行下一步（按 `payee` 搜、按 `minAmount`/`maxAmount` 过滤、翻到 `page: 2`）。
     - 报错对照（`05-06.webp` vs `05-07.webp`，Asana `user_info`）：反例只返回冷冰冰的 HTTP 422 JSON（`RESOURCE_NOT_FOUND` / `invalid_value`）；正例改用结构化 Markdown，点明错误接口 `/api/user/info` 与错误原因、给出合法数字 ID 示例（`1928298149291729`、`9381719375914731`），并直接提示「调用 `user_search()` 获取 ID」。

5. **对工具描述和规范做 Prompt 工程（Prompt-engineering your tool descriptions）**
   - 工具描述与 Schema 会被直接加载进 Agent 上下文，是成本最低、杠杆最高的改进点之一。
   - **「新员工入职」心智模型**：像向团队新同事解释一样，把原本默认熟知的隐性背景——特殊查询格式、领域术语、底层资源关系——全部显式写出来。
   - **参数去歧义与强类型**：不要把参数含糊命名为 `user`，改用 `user_id`；用严格数据模型约束输入输出。
   - **细微改写带来跃迁**：原文引用 **Claude Sonnet 3.5 在 SWE-bench Verified** 上的经验，称精确打磨工具描述后显著降低了错误率并提升了任务完成率。
   - **MCP Tool Annotations**：面向 MCP Server 的开发者，应利用 2025-06-18 规范中的 tool annotations，显式标明工具是否需要开放世界访问（open-world access）或是否具有破坏性（destructive changes）。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| **内部 Slack MCP 工具优化评测** | Anthropic 内部工作区留出测试集（held-out test set）；**未披露任务数 `n`、具体工具清单与置信区间** | 人类编写的 MCP Server | **67.4% → 80.1%**（+12.7 个百分点） | 图 `05-01.webp`；正文 L86–88、L136–138 | 仅报告单一内部工作区准确率；未披露优化轮次、Token 消耗、耗时变化及是否跨模型复测 |
| **内部 Asana MCP 工具优化评测** | Anthropic 内部工作区留出测试集（held-out test set）；**未披露任务数 `n` 与任务难度分布** | 人类编写的 MCP Server | **79.6% → 85.7%**（+6.1 个百分点） | 图 `05-02.webp`；正文 L120–122、L136–138 | 同上；且人类基线已接近 80%，提升幅度小于 Slack，不能假定所有业务系统都有 +12pp 收益 |
| **Claude Code 优化 Gmail MCP 示例** | 终端演示截图（`evaluate_mcp.py` 报告，20 题样本） | 无对照基线（仅展示单次迭代中快照） | Accuracy **17/20 (85.0%)**；平均任务耗时 **15.77s**；随后定位并修补 `send_email` 23 行代码 | 图 `05-00.webp`（示意图） | **仅作流程演示**，非正式受控实验结果，不能作为通用 MCP 性能基准 |
| **`response_format` 开关 Token 压缩** | 单次 Slack 搜索示例（`query: "bug"`，前 2 条展开结果对比） | `detailed` 模式（**206 tokens**） | `concise` 模式 **72 tokens**（约为详细的 **1/3**，实算 35.0%，节省 65.0%） | 正文 L195–203；图 `05-03.webp` / `05-04.webp` | 仅单条查询的示意核算；若后续任务必须用到 `thread_ts` 或 `channel_id`，多一轮补查反而可能增加往返延迟与总 Token |
| **Claude Code 工具返回默认上限** | 工程配置默认值（非 AB 实验） | 无 | 默认限制为 **25,000 tokens** | 正文 L211 | 特定于 Claude Code 的经验默认；不同任务、上下文窗口和成本约束下需重设 |
| **Web Search 工具参数偏差案例** | 线上/内部轨迹诊断（定性工程案例，无量化前后对照） | 旧版工具描述 | 模型无必要地向 `query` 追加 `2025` 导致结果时间偏置；改进描述后纠正 | 正文 L130 | 无具体错误率降幅数据；随年份与模型演进，硬编码时间偏置的表现形式可能变化 |
| **SWE-bench Verified（Sonnet 3.5）** | 引用旧文定性佐证（本文未重跑或列出具体分值） | 优化前工具描述 | 精确改进工具描述后错误率显著降低、完成率提升（SOTA） | 正文 L235（外链 `swe-bench-sonnet`） | 系「工具描述 Prompt 工程」的历史例证，**非**本文 Claude Code 自动读轨迹优化闭环的实验结果 |

### 3.2 原文图表与本地资产索引

| 本地资产 | 原文位置 | 画面核心内容与所回答的问题 |
|---|---|---|
| [05-00.webp](../../../raw/anthropic/assets/05-00.webp) | 导言 L48 | **流程示意图（Collaborating with Claude Code）**：展示工程师在终端让 Claude Code 写入 `gmail_mcp.py`（1,219 行）→ 跑 `evaluate_mcp.py`（17/20, 85.0%, 15.77s）→ 发现 `send_email` Bug 并写补丁（23 行），右侧扇出 4 个子 Agent 任务（发邮件、搜报告、总结线程、删垃圾邮件）。回答「如何把工具编写-评测-修复串成一个终端闭环」。 |
| [05-01.webp](../../../raw/anthropic/assets/05-01.webp) | 评测节 L86 | **柱状图（Slack tools）**：内部留出测试集准确率对比，Human-written MCP server **67.4%** vs Claude-optimized MCP server **80.1%**（正文未写具体百分比，**仅存于图内**）。 |
| [05-02.webp](../../../raw/anthropic/assets/05-02.webp) | 评测节 L120 | **柱状图（Asana tools）**：内部留出测试集准确率对比，Human-written MCP server **79.6%** vs Claude-optimized MCP server **85.7%**（正文未写具体百分比，**仅存于图内**）。 |
| [05-03.webp](../../../raw/anthropic/assets/05-03.webp) | 原则 3 L197 | **终端示例（`detailed`，206 tokens）**：调用 `slack - search (MCP)(..., responseFormat: "detailed")`，返回含 `C1234567890`、`U123456789`、完整 UTC 时间戳、`TS: 1705316445.123456` 与附件 `bug-report-123.pdf` 的多行结果。 |
| [05-04.webp](../../../raw/anthropic/assets/05-04.webp) | 原则 3 L201 | **终端示例（`concise`，72 tokens）**：相同查询改为 `concise`，仅保留编号、频道/私信来源、发送人、正文摘要与 `[Jan 15]`/`[Jan 14]` 短日期，直观看清约 2/3 Token 删减了哪些字段。 |
| [05-05.webp](../../../raw/anthropic/assets/05-05.webp) | 原则 4 L217 | **截断引导示例（Stripe `transactions_search`）**：Agent 传入 `limit: 5000`，工具截断至前 3 行表格，附全量 2,847 条聚合摘要（总收入 `$458,291.00`），并给出 3 条改写调用建议（`payee`、`minAmount`/`maxAmount`、`page: 2`）。*注：截图内第 3 条建议写了 `query: <query>`，但原始调用并未传 `query`，可见示范代码亦有小瑕疵。* |
| [05-06.webp](../../../raw/anthropic/assets/05-06.webp) | 原则 4 L221 | **反例报错（Asana `user_info`）**：传入邮箱 `"john.doe@acme.corp"` 作为 `userId`，仅返回 422 裸 JSON 错误对象（`RESOURCE_NOT_FOUND` / `invalid_value`），Agent 无从得知合法格式和下一步动作。 |
| [05-07.webp](../../../raw/anthropic/assets/05-07.webp) | 原则 4 L225 | **正例报错（Asana `user_info`）**：同样入参，改用结构化 Markdown 错误响应，包含 Error Summary、Valid User IDs 数字示例（`1928298149291729`、`9381719375914731`）及 Resolving 指引（`Call user_search()`）。 |

### 3.3 重要外部链接与延伸资源

原文正文共引用 **16 个外部链接**（不含文章自身官方链接 `official_url` 与归档元数据 `via`）：

| # | 资源名称 | URL | 原文用途与关联章节 |
|---|---|---|---|
| 1 | MCP 入门文档 | https://modelcontextprotocol.io/docs/getting-started/intro | 引出 MCP 可为 LLM 挂载数百工具的背景（导言） |
| 2 | MCP 官网 | https://modelcontextprotocol.io/ | 强调 MCP Server 应面向 Agent 而非开发者设计 |
| 3 | Claude Code | https://www.anthropic.com/claude-code | 用于一键生成原型、分析轨迹并批量重构工具 |
| 4 | MCP SDK 文档 | https://modelcontextprotocol.io/docs/sdk | 喂给 Claude Code 的原型开发依赖文档 |
| 5 | Anthropic API `llms.txt` | https://docs.anthropic.com/llms.txt | 平铺式 LLM 友好文档范例 |
| 6 | 连接本地 MCP Server 指南 | https://modelcontextprotocol.io/docs/develop/connect-local-servers | 在 Claude Desktop 中调试本地原型 |
| 7 | Desktop Extensions (DXT) | https://www.anthropic.com/engineering/desktop-extensions | 打包为桌面扩展进行本地体验评测 |
| 8 | Anthropic Tool Use 总览 | https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/overview | 直接通过 API 传工具做程序化测试 |
| 9 | Tool Evaluation Cookbook | https://platform.claude.com/cookbook/tool-evaluation-tool-evaluation | 端到端工具评测工作流可运行代码示例 |
| 10 | Extended Thinking: Interleaved Thinking | https://docs.anthropic.com/en/docs/build-with-claude/extended-thinking#interleaved-thinking | 开箱即用获取工具调用前后的推理轨迹 |
| 11 | Tracing the thoughts of a language model | https://www.anthropic.com/research/tracing-thoughts-language-model | 佐证「LLM 不总是说自己真正想的」，必须审查原始轨迹 |
| 12 | Claude Web Search Tool 发布文 | https://www.anthropic.com/news/web-search | 引出 `query` 自动追加 `2025` 偏置的诊断案例 |
| 13 | Raising the bar on SWE-bench Verified | https://www.anthropic.com/engineering/swe-bench-sonnet | 佐证工具描述精细打磨对 Sonnet 3.5 的显著影响 |
| 14 | 工具定义最佳实践（开发文档） | https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/implement-tool-use#best-practices-for-tool-definitions | 补充官方 Schema 与描述规范 |
| 15 | Tool Use 系统提示加载机制 | https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/implement-tool-use#tool-use-system-prompt | 解释工具定义如何动态注入 Claude 系统提示 |
| 16 | MCP Spec 2025-06-18: Tool Annotations | https://modelcontextprotocol.io/specification/2025-06-18/server/tools | 用注解声明开放世界访问与破坏性操作 |

---

## 4. 产品与 UX 视角提炼

- **把 Agent 当作第一类「用户」做人体工学设计**：原文最有洞见的观察是「对 Agent 最符合人体工学的工具，通常也最符合人类直觉」。如果一个产品工程师看了工具名称、参数和报错后还要去翻后端文档，Agent 在上下文里大概率也会犯错。
- **「新员工入职手册」是编写工具说明的黄金标尺**：产品定义好一个业务能力后，最容易漏掉的是内部黑话、隐藏格式要求（如 Asana `userId` 是 16 位数字而非邮箱）和对象关联逻辑。在产品评审时，可以让不熟悉后端的同事仅凭工具描述尝试拆解一个任务。
- **区分「用户任务复杂度」与「玩具测试」**：产品验收与评测集必须像 Sarah Chen 客户挽留、Acme Corp 会议附纪要一样包含跨步骤意图、消歧与隐含判断；如果只拿「查客户 45892 的取消请求」当标准题，上线后必然在真实多步需求中崩盘。
- **不要盲信 Agent 的「自我反馈」**：产品日志里，Agent 可能会流畅地解释「已尽力查找但无结果」，却隐瞒了自己其实传错了参数格式或只看了第一页截断。产品团队做周度复盘时，不能只看用户点踩或模型自述，必须抽样核查原始调用与返回链。
- **渐进式信息密度兼顾阅读与行动**：`concise` 与 `detailed` 的切换思路同样适用于用户侧界面——浏览列表时给高信号摘要，进入下一步操作（引用、回复、追踪）时再拉取精确 ID 和元数据，避免用户与模型同时被噪声淹没。
- **可行动的空态与报错体验**：把 422 裸报错改成带合法示例和替代入口的指引，直接对应 B 端产品的空状态与校验提示设计，减少用户在失败处反复碰壁或求助人工。

---

## 5. 工程与生产落地提炼

- **搭建最小可行评测 Harness（不必上重型平台）**：按原文建议，直接用 LLM API 写一个每任务独立的 `while` 循环即可启动工具评测；在系统提示中强制先输出 `reasoning`/`feedback` 再调用工具，或直接开启 Interleaved Thinking，即可同时拿到可验证结果与推理诊断。
- **建立五维观测基线**：除任务准确率外，每次工具迭代必须对比 `tool_duration`、`task_duration`、`tool_call_count`、`token_consumption` 和 `tool_error_count`。这五项数字能把「准确率没变但工具变啰嗦了」或「调了 10 次重试才碰巧蒙对」的隐性退化立刻暴露出来。
- **严格区分「训练评测集」与「留出测试集」**：让编码 Agent 读轨迹改工具极易产生针对特定考题的过拟合（例如在描述里塞入针对某个样本的特判）。Anthropic 在 Slack/Asana 实验里明确依赖 held-out test set 才确认优化具有泛化收益。
- **按高频工作流做接口聚合，保留明确边界**：上线前扫描历史轨迹中固定成串的 `A → B → C` 调用，把它们合并成 `schedule_event`、`search_logs`、`get_customer_context` 这类高层动作，同时确保所有工具配合服务/资源前缀命名空间，并随 MCP 规范标注 `openWorldHint` / `destructiveHint` 等工具注解。
- **落地「截断 + 摘要 + 改写指引」三位一体协议**：
  1. 设定硬性 Token 上限（参照 Claude Code 默认 `25,000 tokens`）；
  2. 截断时不要默默丢掉尾部数据，必须返回匹配总数、关键聚合统计（如时间窗、总额）以及明确的分页/过滤参数示例；
  3. 校验报错返回结构化文本，包含「错在哪、合法值长什么样、调用哪个前置工具获取合法值」。
- **响应格式与命名方案纳入 AB 评测**：不要把「XML 比 JSON 好」「前缀比后缀好」当教条；在换模型、扩工具集时，把命名方式（prefix vs suffix）和输出格式（XML / JSON / Markdown）列为可评测配置项。

---

## 6. 原文局限、隐含前提与未决问题

1. **实验透明度和统计严谨性不足**：图 `05-01.webp` 和 `05-02.webp` 只展示了最终柱状图百分比（Slack 67.4%→80.1%，Asana 79.6%→85.7%），**没有公布测试集题量 `n`、运行次数（多次采样的方差或 `pass@k`）、人类基线的投入工时、也没有同时公布优化后的 Token 成本与耗时变化**。如果 Claude 优化版靠更多调用或更长描述才涨分，工程权衡会完全不同。
2. **「合并工具」与「通用能力/灵活性」的张力未展开**：原文大力推崇把细粒度端点合并为 `schedule_event`、`get_customer_context`，但未讨论业务长尾场景下「过度整合导致的接口膨胀、隐藏参数组合爆炸或难以复用」，也没有界定何时应该保留底层原子工具。
3. **示范截图与文字本身存在细微瑕疵**：
   - `05-05.webp` 中截断提示教模型使用 `transactions_search(query: <query>, page: 2)`，但原始调用根本没传 `query`；且在截断仅显示 3 行的同时给出了全量 2,847 笔的 `Total Revenue: $458,291.00`，这隐含了「后端仍能快速做全量聚合」的前提。
   - `05-00.webp` 的示例把 1,219 行 `gmail_mcp.py` 一次性写入，实际生产级 MCP Server 往往伴随鉴权、幂等、并发与安全审计，难以靠一次轨迹拼接直接全自动改写。
4. **安全与权限边界几乎空白**：原文除文末提了一句 MCP Tool Annotations（标注破坏性/开放世界操作）外，**未讨论**：错误提示泄漏敏感存在性（如「该 `userId` 不存在」vs「无权限」）、将用户/工具返回的不可信内容直接送进优化 Agent 时可能引发的 Prompt 注入、以及自动重构工具描述后可能悄悄弱化写操作确认或权限约束。
5. **隐含前提——「有稳定可验证的真值 + 单一主力模型」**：原文假设团队能造出可程序化验证或 LLM 判官可判定的几十道强任务，且所有工具围绕 Claude 优化；对于强主观/开放式任务、跨多模型共享的公共 MCP Server，原文并未提供跨模型回归方法。
6. **没有讨论「百级/千级工具的上下文加载成本」**：虽然导言提到 MCP 带来数百个工具，但本文仍假设所测工具定义可以全部放进上下文，靠命名空间与精简描述解决混淆；并未处理工具 Schema 本身占爆窗口的问题。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **[01-全景全书 §4.1](../../../docs/01-全景全书.md#sec-4-1)**（L418, L429–434）：准确抓住了 ACI 作为「确定性系统与概率性模型之间的认知契约」的核心定义；覆盖了面向工作流整合（`schedule_event`、`search_logs`）、命名空间（前缀 vs 后缀需评测）、`response_format: "concise" | "detailed"`（含约 2/3 Token 节省口径）、0-indexed 整数替代 UUID、25,000 Token 默认截断上限及报错即 Prompt、Agent 读失败轨迹优化工具等核心思想。
- **[01-全景全书 §4.4](../../../docs/01-全景全书.md#sec-4-4)**（L497）：将 Anth-05 的工具设计与后续结果裁剪思路迁移到了研究项目采集工具的三层返回设计（异常概览 → 局部差异 → 稳定路径与校验值）。
- **[03-工程精要 §3.1](../../../docs/03-工程精要.md#sec-3-1)**（L166）：准确引用 Anth-05 说明工具界面是专门的设计对象，并给出了极具实操性的 `lookup_replacement_case` 领域整合示例与 `not_found` / `ambiguous` / `unavailable` / `forbidden` 失败体验设计。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · 建议章节 `§4.1`（L434）· 严重遗漏量化实证 + 事实张冠李戴风险**
   - 现有文本完全遗漏了原文两张核心评测图表的数据：**Slack MCP 67.4% → 80.1%（+12.7 pp）** 与 **Asana MCP 79.6% → 85.7%（+6.1 pp）**（数据仅在 `05-01.webp` / `05-02.webp` 中，正文未写，易被漏采）。
   - 同时 L434 将 **SWE-bench Verified（Sonnet 3.5）** 放进「Claude 自主读失败轨迹优化工具」的括号里作例证，容易误导读者以为 SWE-bench Verified 是自动轨迹优化跑出来的；原文实际是在**工具描述 Prompt 工程**一节（L235）引用它作为「人工精确打磨工具描述」的案例。
   - L434 还称「准确率与**效率**甚至超过人类工程师手工精修的版本」，但原文 `05-01`/`05-02` **只展示了准确率**，未公布效率（耗时/Token）对照数据。
2. **`01-全景全书` · 建议章节 `§4.1`（L429–434）· 遗漏完整「与 Agent 协同改进」工作流与结构失真**
   - 现有文本把原文压缩为「ACI 五准则」，把第 5 条替换成了「Agent 协同优化」，反而**挤掉了原文真正的第 5 条独立原则「工具描述 Prompt 工程」**（含新员工入职心智模型、`user` → `user_id` 参数去歧义）。
   - 同时漏掉了原文前半部最可操作的一整套流程：使用 `llms.txt` + `claude mcp add` / DXT 快速建原型、**强 vs 弱评测任务对照表**、用 CoT / **Interleaved Thinking** 采集选型动机、**五维评测指标**、**拆分 held-out test set 防过拟合**、以及「Agent 不会说出所有真相（引用 *Tracing thoughts*），必须读原始轨迹」。
3. **`01-全景全书` · 建议章节 `§4.1`（L432–433）· 示例口径偏差与细节缺失**
   - L432 将可读字段写为 `name`、`email`、`file_type`（原文为 `name`、`image_url`、`file_type` 对比 `uuid`、`256px_image_url`、`mime_type`），且未标出 `concise` vs `detailed` 的原始核算（`72` vs `206` tokens）。
   - L433 自编了一个「`assignee` 需传邮箱而非显示名」的报错示例，恰好与原文 `05-06`/`05-07`（Asana `user_info` 错传邮箱、要求传数字 ID 并指引调 `user_search()`）方向相反，也漏掉了 `05-05.webp`「截断时附全量聚合摘要」的做法。
   - 另漏掉了：**Web Search `query` 追加 `2025` 偏置案例**、**响应序列化格式（XML/JSON/Markdown）无银弹需评测**、以及 **MCP 2025-06-18 Tool Annotations**。
4. **`02-产品精要` · 建议章节 `§10.5`（L509–523）· 索引映射存在但正文零引用、遗漏产品洞察**
   - `02-产品精要` 索引虽标注了 `≈10.5`，但正文完全未提及 `Anth-05`。建议补入：①「人类新同事能看懂 ≈ Agent 好用」的评审启发式；② 强/弱任务用例标准（避免拿 toy 任务做上线验收）；③ 明确警示「模型自我解释会遗漏关键错误原因，周度评审须抽样核查原始调用与返回」。
5. **`03-工程精要` · 建议章节 `§3.1`（L164–194）· 缺少关键工程契约与评测闭环**
   - 现有 `§3.1` 的业务封装与四类错误码写得很扎实，但未涵盖 `Anth-05` 的以下核心工程模式：① `response_format: "concise" | "detailed"` 双模开关与 `206 → 72` tokens 示例；② 默认 Token 截断硬上限（如 `25,000 tokens`）与「总匹配数 + 全量摘要 + 改写查询指引」三件套；③ 前缀 vs 后缀命名空间及输出格式需实测；④ MCP tool annotations 声明破坏性与开放世界访问；⑤ 用 API `while` 循环 + held-out test set + 原始轨迹重构工具描述的自动化迭代方法（含 `web_search` 追加 `2025` 这类隐蔽回归）。

---

## 8. 互动学习素材雏形

### 反例场景：把 REST API 1:1 包成 MCP Server 的「精准踩坑」
某团队给内部客服 Agent 接了 4 个直译的 CRM MCP 工具：`list_all_users`（返回含 `uuid`、`avatar_256px_url`、`mime_type` 的 500 条用户 JSON）、`get_user(user)`（要求传 16 位内部数字 ID，否则返回 `422 invalid_value`）、`list_orders(user_id)` 和 `list_tickets(user_id)`。上线第一天，客服问「Sarah Chen 最近申请退货的订单为什么还没退款？」Agent 调用 `list_all_users` 直接塞爆上下文；好不容易找到邮箱后传给 `get_user("sarah.chen@...")`，连续收到 3 次 `422 invalid_value` 后放弃，礼貌回复「系统中未查到 Sarah Chen 的账号」。
- **症结映射**：踩中了 Anth-05 的全部四个雷区——未整合高层工作流（缺 `get_customer_context`）、返回全量低信号技术字段且无分页截断、参数命名含糊（`user` 未写明 `user_id`）、报错信息无格式示例和前置解析工具指引。

### 证据判断题
**题目**：某工程师在重构内部 Asana MCP Server 时，把 Claude Code 读过评测轨迹后改写的工具上线前，只在原评测集上跑出准确率从 79.6% 涨到 89.2%，耗时不变，他据此宣布「Claude 自动优化的工具在所有内部工作流上都显著优于人类工程师版本」。根据 `Anth-05` 的原文证据，这句话有几处不严谨？（选出所有正确项）
- A. 原文在 Asana MCP 上报告的是留出测试集（held-out test set）从 79.6% 到 85.7%，该工程师未做留出集验证，存在对训练评测过拟合风险。
- B. 原文已经证明优化后所有内部工具的延迟和 Token 消耗都会同步下降，因此只需看准确率即可。
- C. 仅凭准确率无法判断是否掩盖了冗余调用或参数报错升高，原文建议同时采集耗时、工具调用数、Token 消耗和报错数。
- D. 原文强调 SWE-bench Verified 就是由 Claude Code 自动阅读失败轨迹重构工具跑出来的，可直接类比外推。

**答案与解析**：**A、C**。
- **A 正确**：原文 L138 明确依赖 held-out test set 避免对训练评测过拟合，且 `05-02.webp` 的 Asana 留出集结果是 79.6% → 85.7%。
- **B 错误**：原文两张柱状图均未公布优化前后的耗时或 Token 效率数据，原文也从未证明所有工具都会同步降本提速。
- **C 正确**：原文 L118 明确要求与准确率并行追踪单工具/整任务耗时、调用次数、总 Token 与工具报错数。
- **D 错误**：原文 L235 引用 SWE-bench Verified 是为了佐证「精确改进工具描述（Prompt 工程）」的价值，而非自动轨迹优化闭环。

### 可动手小练习（15 分钟）
挑一个你手头正在用的 API / MCP 工具（哪怕只有一个搜索接口）：
1. **写 1 对「强 vs 弱」评测任务**：参照第 2.2 节，把「按 ID 查某条记录」改造成需要跨信息消歧与汇总的真实需求；
2. **补齐 `response_format` 与截断**：写出一份 `concise` 返回体（≤ 80 tokens，去掉无用 UUID）和一份 `detailed` 返回体，估算 Token 压缩率；
3. **重写最常触发的一条 4xx 报错**：按 `05-07.webp` 结构改成含「Error Summary + 合法值示例 + 下一步应调用工具」的 Markdown 提示；
4. **盲测**：把工具说明和报错交给一个没看过后端代码的人（或新开的空对话模型），检验其第一轮能否选对工具并填对参数。

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

以 2026 年底的视角回看 2025 年 9 月发布的 `Anth-05`，它确立的四条底层方法论跨代际依然稳固：

1. **工具是面向概率性调用方的认知契约，而非 REST API 的 1:1 映射**：这一判断不仅被 Anthropic 自身后续工具架构沿用，也在 [Goog-03](../google-cloud/Goog-03-devs-guide-production-agents.md) 与 [DS-14](../deepseek/DS-14-paper-deepseek-v3.2.md) 的真实多步工具基准中得到印证。参数消歧（`user` → `user_id`）、字段去噪与「人类新同事一眼能看懂」仍是高质量接口的底线。
2. **「真实多步任务 + 读原始轨迹 + 留出集验收」的迭代飞轮不可替代**：模型自述会隐瞒格式误传或截断遗漏，必须核查原始轨迹并在 held-out set 上防过拟合；这一原则已成为 2026 年跨厂评测共识的雏形。
3. **返回体预算与可行动报错机制具有跨模型生命力**：[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) 的跨家族迁移表（表 14）证明，**约束重复读取与膨胀的结构性机制跨代际留存**。`Anth-05` 提出的 `response_format` 精简开关（示例 `206 → 72` tokens）、默认截断上限（`25,000 tokens`）与「总匹配数 + 摘要 + 下一步调用指引」报错协议，始终在保护上下文信噪比。
4. **五维同步观测理念**：将准确率与单工具/整任务耗时、调用次数、总 Token、报错数并行追踪，与 2026 年底严防「省 Token 不省墙钟、涨分但翻倍重试」的效率审计口径完全同向。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

作为 `T1` 早期奠基篇，`Anth-05` 的多条**战术建议**在 2025 Q4 至 2026 Q4 被模型升级与工具规模膨胀显式修正或收窄：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **大力合并原子操作为高层窄工具**（如 `schedule_event`、`get_customer_context`） | 2025 年模型对多步组合规划偏弱，常因找不到入口或串联失误失败 | **显式反转/收窄**：强模型时代转向 Shell / SQL / Git 等**通用原语优先**（FLT 拆 Prove2Me 迁 Git+SQL 五表，输出 Token 降为 `1/3`，但含模型升级与复用证明双混杂）。窄工具退守**安全权限边界**或**实测高收益热点**，避免预设能力上限 | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[OAI-03](../openai/OAI-03-skills-shell-compaction.md)、[DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) |
| **工具定义全量入模，靠命名空间与精简描述减混** | 单会话挂载工具较少，全部 Schema 可塞进窗口 | **已被架构跃迁取代**：百级/千级 MCP 场景下，先发定义即占 `55K–134K` tokens。改用**延迟加载 Tool Search**（`defer_loading` / 目录索引）与**代码执行调用 MCP（PTC）**，将定义与中间明细移出模型上下文 | [Anth-06](../anthropic/Anth-06-advanced-tool-use.md)、[Anth-07](../anthropic/Anth-07-code-execution-with-mcp.md)、[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| **详尽工具描述补丁与手写格式说明**（如修复 `web_search` 追加 `2025`） | 旧模型易受时间/格式偏置，缺乏原生 `input_examples` 与强自省 | **需定期瘦身重测（Unhobbling）**：无损参数修复垫片在强模型上已被吸收（MiniMax 表 14：M3.1-Flash `3.15%→0.46%` 有效，M4 `0.41%→0.31%` 无显著差异）；复杂嵌套格式改用 `input_examples`（`72%→90%`），过期补丁须经 `prompt-audit` 清理 | [Anth-06](../anthropic/Anth-06-advanced-tool-use.md)、[Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md)、[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| **单 `while` 循环评测与「报错即 Prompt」裸奔策略** | 内部封闭实验场、单一 Claude 模型、未单列统计显著性与红队威胁 | **补齐统计与安全双轨**：评测须升级为多 Trial 的 `pass@k` / `pass^k` 与预设非劣效 `ε`（并警惕单一百分比漏报样本量 `n`）；报错与自动改工具必须防存在性泄漏、提示词注入与权限弱化 | [Anth-12](../anthropic/Anth-12-demystifying-evals-for-ai-agents.md)、[OAI-09](../openai/OAI-09-eval-skills.md)、[Anth-14](../anthropic/Anth-14-claude-code-auto-mode.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

以下精选 4 篇跨厂对读篇目（另附同厂演进锚点与 [Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)）：

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [DS-14 · DeepSeek-V3.2 技术报告](../deepseek/DS-14-paper-deepseek-v3.2.md) | DeepSeek · 2025-12-01 | **共识+契约延伸**：同指工具角色封装失误会毁掉性能；DS-14 揭示框架若把 `tool` 返回包成 `user` 会清空推理轨迹（并建 1,827 个合成环境做 RL），说明工具接口不仅是 Prompt 也是训练契约 | 接开源思考模型时严守 `role: tool` 协议；搜索长轨迹溢出错别依赖盲目摘要（DS-14 中 `Discard-all 67.6` > `Summary 60.2`） |
| [Goog-03 · Agent 上线前的开发指南](../google-cloud/Goog-03-devs-guide-production-agents.md) | Google Cloud · 2026-02-26 | **共识补位**：同样把 MCP 界定为外部无状态工具协议，并将「工具选择、错误恢复、是否该追问」列为轨迹分析核心维度，补上 `sandbox → canary → production` 三阶灰度 | 用 `Anth-05` 磨好单工具人体工学后，按 `Goog-03` 串联单元测试→轨迹分析→三阶发布，勿跳过灰度 |
| [OAI-03 · 用 Shell、Skills 和上下文压缩完成长任务](../openai/OAI-03-skills-shell-compaction.md) | OpenAI · 2026-02-11 | **路径收敛（分歧→汇合）**：直接押注「通用 Shell + 按需 `SKILL.md` + 托管容器」三原语，而非为每个业务流堆砌专用窄工具，并补齐 Sidecar `domain_secrets` 凭据隔离 | 复杂数据/文件处理优先开受控 Shell 与 Skills；只有跨团队强契约写操作或无容器环境才封装窄工具 |
| [MiniMax-01 · 面向 Agent 效率的 Harness 工程](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) | MiniMax · 2026-12-08 | **定量校准+反例警示**：实测验证 Tool Search 跨三模型留存（`G_tok = 1.85–2.02`），同时给出参数修复垫片被强模型吸收的证据，以及 PTC **省 Token 但挂钟耗时反升**（Zulip `17.6→19.5 min`）的反例 | 每次换模型重测「纠错垫片」并评估删除；启用延迟加载或 PTC 时必须同时盯端到端耗时与 `ε` 门禁 |

> 延伸对照：厂内演进脉络见 [Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)（重点看「窄工具 vs 通用原语」跃迁）；横向决策见 [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) 与 [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**逐条解答 Pass-1 遗留的 4 条「待跨篇复核问题」**：

1. **工具整合 vs 极简通用原语的演化张力**：已收束。[Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)（2026-12）与 [OAI-03](../openai/OAI-03-skills-shell-compaction.md) 明确了强模型时代的分界线——**通用原语（Shell / SQL / Git）负责探索与组合灵活性，窄工具仅在安全授权边界、跨系统稳定副作用或实测有明确净收益时保留**。需注意 [DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) 表 4（单 bash `Minimal 72.6/90.6` > 26 工具 `Standard 70.5/85.8`）同时更换了提示词与协议，不可据此机械断言“工具越少必越准”。
2. **「百级 MCP 工具」与工具定义膨胀衔接**：已由 [Anth-06](../anthropic/Anth-06-advanced-tool-use.md) 与 [Anth-07](../anthropic/Anth-07-code-execution-with-mcp.md) 补齐双层方案——发现层用 `defer_loading: true` 的 Tool Search（大库 Opus 4.5 `79.5%→88.1%`；[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) 证实超过 `~27.5k` 或 64 个扩展工具后净收益稳定），执行层用 PTC / 代码 API 将中间明细留在容器内（仅在 3 步以上聚合场景启用，防 Zulip 式耗时回退）。
3. **工具描述 Prompt 工程与「定期瘦身」的边界**：已校准。`web_search` 追加 `2025` 这类面向旧模型的行为补丁、以及无损参数修复垫片（MiniMax 表 14），在 2026 年强模型上必须结合 [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) 的 `harness-audit` 与 [Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) 的 `/doctor prompt-audit` 定期复测剥离；而**业务字段定义、ID 格式示例（`input_examples`）与不可逆操作约束**属于永久契约，不可随减法误删。
4. **工具评测系统化与安全/授权补盲**：已由 [Anth-12](../anthropic/Anth-12-demystifying-evals-for-ai-agents.md) 与 [OAI-09](../openai/OAI-09-eval-skills.md) 完成方法论升级（Outcome 终态优先、区分能力/回归套件、多 Trial `pass@k` vs `pass^k`、确定性检查器 + Rubric 双轨）；安全盲区则由 [Anth-13](../anthropic/Anth-13-claude-code-sandboxing.md)（OS 双界沙盒）、[Anth-14](../anthropic/Anth-14-claude-code-auto-mode.md)（两阶段盲审分类器，FPR `0.4%` / 真实过度积极 FNR `17%`，防工具输出污染审批）与 [Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)（白名单=能力授权）补齐——**「报错即 Prompt」须防敏感存在性探测，自动改工具描述须锁住 Deny/沙盒硬边界，严禁由优化 Agent 自行放宽写权限**。

**升级后「一全两精」与综合母稿落位**：
- **01-全景全书**：[4.1](../../../docs/01-全景全书.md#sec-4-1)（工具契约与窄/通用原语演进） · [4.4](../../../docs/01-全景全书.md#sec-4-4)（三层返回与上下文效率）
- **02-产品精要**：[≈10.5 工具漏查](../../../docs/02-产品精要.md#sec-10-5)（人类直觉标尺与原始轨迹抽检）
- **03-工程精要**：[3.1](../../../docs/03-工程精要.md#sec-3-1)（接口聚合、`response_format` 与报错契约）
- **综合速查**：[三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md) · [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md)

**互动学习模块点子：「工具契约进化沙盘（REST 直译 → 窄工具 → 通用原语+Tool Search）」**
- **用户操作**：针对同一个「查 Sarah Chen 近期退货与审批进度」任务，在三档架构间切换滑块并选择模型代际（2025 弱模型 vs 2026 强模型），同时拨动工具库规模（5 vs 150 个 MCP 工具）：① 直译 REST 工具（`get_user(user)` + 全量列表）；② 高层整合窄工具（`get_customer_context` + `concise`/`detailed` 开关）；③ 通用 SQL/Shell 原语 + 延迟加载 Tool Search + 最小权限边界。实时查看上下文占用、参数报错率、端到端耗时与能否解决未预设长尾追问。
- **观察到的认知反转**：用户会先看到方案②在 2025 弱模型与 5 个工具下完胜方案①，随后切到「2026 强模型 + 长尾追问」和「150 个 MCP 工具」时发现方案②反而因能力锁死和 Schema 爆窗落败，唯有把**结构性机制（截断/报错指引/Tool Search）**保留、把**解题自由度**交还通用原语，才能兼顾准确率、成本与安全边界。
