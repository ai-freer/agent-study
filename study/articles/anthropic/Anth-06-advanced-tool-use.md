---
id: "Anth-06"
vendor: "Anthropic"
title_zh: "Claude 的高级工具调用"
title_en: "Introducing advanced tool use on the Claude Developer Platform"
published_at: "2025-11-24"
era: "E2 (2025.09–2026.01)"
kind: "engineering"
domains:
  - "D4-工具与技能接口"
  - "D2-循环与上下文工程"
  - "D9-效率与注意力经济学"
  - "D1-编排与控制流"
official_url: "https://www.anthropic.com/research/advanced-tool-use"
raw_path: "raw/anthropic/06-advanced-tool-use.md"
assets_count: 4
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-06 · Claude 的高级工具调用

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | Claude 的高级工具调用 |
| 英文原题 | Introducing advanced tool use on the Claude Developer Platform |
| 厂商 / 作者 | Anthropic（主笔 Bin Wu；Claude Developer Platform 团队多名成员及生态研究致谢） |
| 发布日期与代际 | `2025-11-24` · `E2 (2025.09–2026.01)` |
| 资料类型 | `engineering`（平台 Beta 特性发布与工程指南，含 `advanced-tool-use-2025-11-20` Beta 接口契约） |
| 架构域 | `D4-工具与技能接口`、`D2-循环与上下文工程`、`D9-效率与注意力经济学`、`D1-编排与控制流` |
| 官方原文外链 | https://www.anthropic.com/research/advanced-tool-use |
| 本地原文链接 | [原文](../../../raw/anthropic/06-advanced-tool-use.md)（573 行 / 26,143 B；归档标注 `completeness: full`） |
| 本地附件 / 图表 | [06-00.webp](../../../raw/anthropic/assets/06-00.webp)（头图）、[06-01.jpeg](../../../raw/anthropic/assets/06-01.jpeg)（演示视频封面，原视频 https://youtu.be/2MJDdzSXL74）、[06-02.webp](../../../raw/anthropic/assets/06-02.webp)（Tool Search 上下文占比图）、[06-03.webp](../../../raw/anthropic/assets/06-03.webp)（PTC 交互时序图） |
| 现行三书映射 | [01-全景全书](../../../docs/01-全景全书.md#sec-4-2)（`4.2`、`4.4`，及 `0.2`、`10.1`、`10.2`） · [02-产品精要](../../../docs/02-产品精要.md#sec-10-2)（索引标 `≈10.2`，正文无直接提及） · [03-工程精要](../../../docs/03-工程精要.md#sec-3-2)（`3.2`） |

## 1. 30 秒导读与问题语境

当 Agent 从「接三五个工具的演示原型」进入真实IDE或企业运营协调场景，必须同时连接 Slack、GitHub、Google Drive、Jira、数据库及数十个 MCP 服务器时，传统「全量工具定义前置 + 自然语言逐次调用 + 纯 JSON Schema 约束」的模式会撞上三堵彼此独立的墙：**定义空间被塞爆**（5 个常见服务器 58 个工具就占约 55K Token，Anthropic 内部优化前曾见 134K Token），**中间结果污染上下文且推理往返昂贵**（每次工具调用都要完整跑一遍模型推理，原始日志或明细记录无论有用与否全部堆进窗口），以及 **JSON Schema 表达不了使用约定**（格式、ID 风格、嵌套条件与可选参数联动仍导致错调）。

本文宣布在 Claude Developer Platform 上以 Beta 形式（`betas=["advanced-tool-use-2025-11-20"]`）推出三项互补的平台级原语，分别对应「发现、执行、调用」三个环节：

1. **Tool Search Tool**：通过 `defer_loading: true` 将大部分工具定义为可延迟发现状态，仅常驻搜索工具和少量核心高频工具，按需检索并展开定义。
2. **Programmatic Tool Calling（PTC）**：通过 `allowed_callers: ["code_execution_20250825"]` 允许 Claude 在沙盒化的 Code Execution 工具中编写 Python 脚本，用循环、条件、并发（`asyncio.gather`）和内存聚合编排工具调用，让中间数据停留在脚本容器内，只将最终输出交回模型上下文。
3. **Tool Use Examples**：通过工具定义中的 `input_examples` 字段直接提供 1–5 组真实调用示例，补充 JSON Schema 无法刻画的格式规范、嵌套结构模式与参数联动规律。

原文强调三项能力不是捆绑开关，而是按最大瓶颈**分层叠加**。作者同时披露了来自内部测试和产品落地的证据——其中最明确的生产级示例是 **Claude for Excel** 使用 PTC 读写数千行电子表格而不撑爆模型上下文。

## 2. 原文核心架构与机制拆解

### 2.1 三原语分层协同总览

三项原语在一次工具调用生命周期里各司其职，互不重叠，也可单独启用：

```mermaid
flowchart LR
    B1["瓶颈一: 工具定义膨胀与相似工具误选"] --> F1["Tool Search Tool (defer_loading: true)"]
    B2["瓶颈二: 海量中间结果污染与多轮往返"] --> F2["Programmatic Tool Calling (allowed_callers)"]
    B3["瓶颈三: Schema 合法但用法与格式出错"] --> F3["Tool Use Examples (input_examples)"]

    F1 --> S1["发现层: 仅展开当前任务所需的 3-5 个工具"]
    F2 --> S2["执行层: 沙盒 Python 完成循环/并发/过滤/聚合"]
    F3 --> S3["调用层: 从 1-5 组真实示例学习格式与联动约定"]

    S1 --> OUT["低噪声上下文 + 显式代码控制流 + 准确参数调用"]
    S2 --> OUT
    S3 --> OUT
```

### 2.2 机制一：Tool Search Tool（按需发现与缓存友好性）

- **问题规模**：原文列举了一个五服务器 MCP 组合——GitHub（35 工具，~26K Token）、Slack（11 工具，~21K Token）、Sentry（5 工具，~3K Token）、Grafana（5 工具，~3K Token）、Splunk（2 工具，~2K Token）——合计 58 个工具在对话开始前消耗约 **55K Token**；再叠加 Jira（单服务 ~17K Token）即逼近 **100K+ Token**，Anthropic 内部优化前曾观测到 **134K Token** 的工具定义开销。比 Token 更棘手的是**选错工具与填错参数**，尤其在 `notification-send-user` 与 `notification-send-channel` 这类命名相近的工具之间。
- **工作流与接口契约**：
  - 开发者仍向 API 传入完整工具清单，但为非核心工具标记 `"defer_loading": true`。
  - 初始上下文中只保留 **Tool Search Tool 本身**（约 500 Token）以及标记为 `defer_loading: false` 的 3–5 个高频核心工具。
  - 平台开箱提供**正则搜索**（示例类型名 `tool_search_tool_regex_20251119`）与 **BM25 搜索**（原文提及开箱可用，但未打印其精确 `type` 字符串），也支持开发者用 Embedding 等策略自定义搜索工具。
  - 当 Claude 需要特定能力（例如操作 GitHub）时，先发出搜索请求（如搜索 `"github"`）；搜索返回匹配工具的引用，API 将其展开为完整定义注入上下文（如仅加载 `github.createPullRequest` 和 `github.listIssues`）。
- **MCP 服务器级配置契约**：支持 `type: "mcp_toolset"`，通过 `default_config: {"defer_loading": true}` 一键延迟加载整个 MCP 服务器，同时在 `configs` 映射中对高频工具单独覆盖为 `{"defer_loading": false}`（原文示例保留了 Google Drive 的 `search_files`）。
- **Prompt Caching 兼容性**：原文专门注明，Tool Search Tool **不会破坏 Prompt Caching**，因为延迟工具完全被排除在初始 Prompt 之外，仅在 Claude 搜索后才被追加到上下文中，从而使系统提示词和核心工具定义前缀保持稳定可缓存。
- **启用阈值（原文经验规则）**：
  - 适用：工具定义超过 **10K Token**、出现工具选择准确率问题、多 MCP 服务器架构、可用工具 **10+** 个。
  - 收益较低：小工具库（**<10 个工具**）、每次会话几乎都要用到全部工具、或单个工具定义很紧凑。

### 2.3 机制二：Programmatic Tool Calling（沙盒代码编排与暂停/恢复协议）

传统自然语言工具调用面临双重瓶颈：一是**中间结果污染**（如分析 10MB 日志或逐人拉取差旅报销明细，所有原始数据涌入上下文挤占预算）；二是**推理开销与手工综合**（5 个工具需 5 次完整模型推理往返，且模型只能靠「肉眼扫数据」在自然语言里做求和、比较与拼接，又慢又易错）。

原文以**「Q3 差旅预算合规检查」**（谁超过了部门 Q3 差旅预算）演示 PTC 的四步运行契约：

- **步骤 1（注册允许代码调用）**：在 `tools` 数组中加入 `{"type": "code_execution_20250825", "name": "code_execution"}`，并在业务工具（`get_team_members`、`get_expenses`、`get_budget_by_level`）上显式设置 `"allowed_callers": ["code_execution_20250825"]`。API 将这些工具定义转换为 Claude 可调用的 Python 函数。
- **步骤 2（生成编排代码）**：Claude 不再逐个发起工具请求，而是输出一个 `type: "server_tool_use"`、`name: "code_execution"` 的内容块（ID 形如 `srvtoolu_abc`），其 `input.code` 是包含循环、去重集合、`asyncio.gather` 并发调用、字典查表、金额求和与 `json.dumps` 筛选输出的 Python 脚本。
- **步骤 3（暂停脚本、回传客户端执行、结果回灌容器）**：脚本在托管沙盒容器里执行到业务工具调用时**暂停**。API 向调用方（User / Host 应用）返回标准 `tool_use` 块，并附带关键归属字段：
  ```json
  "caller": {
    "type": "code_execution_20250825",
    "tool_id": "srvtoolu_abc"
  }
  ```
  调用方执行真实工具后，将结果提交回 API。API 把结果直接喂给**正在暂停等待的 Python 脚本继续运行**，而**不触发 Claude 推理，也不把中间结果写入模型上下文**。
- **步骤 4（仅最终标准输出入模）**：脚本运行完毕后，只有类似 `type: "code_execution_tool_result"` 的最终输出（例如 `content.stdout` 中 2–3 名超预算员工的 JSON 列表）返回给 Claude 做最终解释与回答。

对照本地图表 [06-03.webp](../../../raw/anthropic/assets/06-03.webp)，完整暂停/恢复时序如下：

```mermaid
sequenceDiagram
    participant U as "User (调用方宿主)"
    participant A as "API (Claude Developer Platform)"
    participant E as "Code Execution Tool (沙盒容器)"
    participant C as "Claude (推理模型)"

    U->>A: "Request (含工具与 allowed_callers)"
    A->>C: "Sampling"
    C-->>A: "生成 Python 编排脚本 (server_tool_use)"
    A->>E: "Run script in container"
    E-->>A: "Script pauses at custom tool call"
    A-->>U: "Response: tool_use (附 caller.tool_id)"
    U->>A: "Request: tool_result"
    A->>E: "Resume script with custom tool result"
    Note over E,C: "中间明细在容器内处理, 不唤醒 Claude"
    E-->>A: "Script result (stdout)"
    A->>C: "Sampling with script result"
    C-->>A: "Claude interprets script result"
    A-->>U: "Response (最终答复)"
```

- **启用阈值（原文经验规则）**：
  - 最有益：只需要聚合或摘要的大数据集处理、**3 个及以上**有依赖关系的工具调用、需要先过滤/排序/转换结果再给 Claude 看、中间数据不应干扰模型推理、对大量对象并行操作（如检查 50 个端点）。
  - 收益较低：简单的单次工具调用、需要 Claude 通览并基于全部中间结果推理的任务、返回体很小的快速查询。
- **工程前置条件**：在工具 `description` 中清晰写明**返回数据结构与字段类型**（示例展示了带字段名、类型、枚举值和 ISO 8601 时间戳说明的 `Returns:` 文档块），因为现在是 Claude 写的 Python 代码去解析返回值，而非模型靠自然语言猜字段。此外原文建议优先将**可并行（彼此独立）**和**可安全重试（幂等）**的工具开放给 PTC。

### 2.4 机制三：Tool Use Examples（示范参数约定与联动）

JSON Schema 擅长定义**结构合法性**（类型、必填项、枚举值），却无法表达**使用模式**。原文以工单接口 `create_ticket` 指出四类典型盲区：
1. **格式歧义**：`due_date` 应写 `"2024-11-06"`、`"Nov 6, 2024"` 还是 `"2024-11-06T00:00:00Z"`？
2. **ID 约定**：`reporter.id` 是 UUID、`"USR-12345"` 还是纯数字 `"12345"`？
3. **嵌套结构何时填充**：什么时候应该补上 `reporter.contact` 对象？
4. **参数联动规律**：`escalation.level`、`notify_manager`、`sla_hours` 与 `priority` 之间如何对应？

解法是在工具定义中直接新增 `input_examples` 数组。原文给出 3 组递增示例（**完整态**：`critical` 生产 Bug，含 `kebab-case` 标签、完整联系人、`YYYY-MM-DD` 日期与 4 小时升级 SLA；**部分态**：功能需求，仅含 `id` 和 `name`；**极简态**：内部文档任务，仅含 `title`）。Claude 从这 3 组样本中即可同时习得格式习惯、嵌套构造与可选字段的业务相关性。

- **编写准则（原文建议）**：使用真实感数据（真实城市、合理价格，而非 `"string"` / `"value"`）；覆盖极简、部分、完整三种模式；每个工具保持 **1–5 个**示例；只为 Schema 本身不足以说明清楚的歧义点加示例。
- **适用边界**：有益于复杂嵌套结构、多可选参数且组合语义重要、含领域约定、以及区分相近工具（如 `create_ticket` vs `create_incident`）；对单参数简单工具、URL/邮箱等通用标准格式、或应由 JSON Schema 强校验约束的规则收益较低。

### 2.5 API 最小接入契约（Beta）

原文 `Getting started` 给出统一启用方式：

```python
client.beta.messages.create(
    betas=["advanced-tool-use-2025-11-20"],
    model="claude-sonnet-4-5-20250929",
    max_tokens=4096,
    tools=[
        {"type": "tool_search_tool_regex_20251119", "name": "tool_search_tool_regex"},
        {"type": "code_execution_20250825", "name": "code_execution"},
        # 业务工具按需挂载 defer_loading、allowed_callers 与 input_examples
    ]
)
```

同时，针对 Tool Search 的系统提示词最佳实践是显式告知模型「你有哪些域的工具可用，并通过 tool search 查找具体能力」，并把工具命名与描述写得具备检索区分度（好示例：`search_customer_orders`；坏示例：`query_db_orders`）。

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 5-Server MCP 工具定义开销估算 | GitHub(35)/Slack(11)/Sentry(5)/Grafana(5)/Splunk(2)，合计 58 个工具（对话开始前） | 无对照（静态清单计数） | ~55K Token；加 Jira（~17K）逼近 100K+；内部曾见优化前 **134K Token** | `Tool Search Tool / The challenge` | 属于特定 SaaS 工具定义体积估算，非全行业平均值；不同 MCP 描述详略差异极大 |
| Tool Search 上下文保留对比 | 200K 窗口，50+ MCP 工具（图 `06-02.webp` 细项：System prompt 3K + Custom/System tools 2K + Messages 200） | 传统全量加载：总消耗 `77.2K`（含 MCP `72K`），剩余 `122,800`（61.4%） | 开启 Tool Search：工具搜索 `500` + 按需发现 3–5 个 MCP 工具 `3K`，总消耗 **`8.7K`**，剩余 **`191,300`**（正文称 95%，图注 95.65%）；正文声称省 **85%** | `Tool Search Tool / Our solution` + `06-02.webp` | **口径差异须留意**：按图 `77.2K→8.7K` 降幅为 **88.7%**，单看 MCP `72K→3.5K` 降幅为 **95.1%**，与正文「85%」不完全吻合；且未计入额外检索步骤的延迟与失败重搜成本 |
| Tool Search 大工具库 MCP 评测 | 原文称「internal testing / MCP evaluations with large tool libraries」；**未披露样本量 N、工具总数与任务明细** | 关闭 Tool Search | **Opus 4**：`49% → 74%`（+25pp）；**Opus 4.5**：`79.5% → 88.1%`（+8.6pp） | `Tool Search Tool / Our solution` | 无置信区间、无工具漏召回率（false negative）拆解；强模型基线更高，边际增益明显收窄 |
| 差旅预算合规案例（PTC 演示例） | 20 名员工 × 每人 50–100 条 Q3 报销明细（共 2,000+ 条）+ 职级预算查表 | 传统逐人调用 20+ 次 | 仅返回 2–3 名超预算者结果；正文前后分别写 **`50 KB+`** 与 **`200KB → 1KB`**；消除 **19+ 次**推理往返 | `Programmatic Tool Calling / Example` | **教学推演示例**（非实测基准），且原文同一案例前后原始体积出现 `50 KB+` 与 `200KB` 四倍不一致 |
| PTC 复杂研究任务 Token 消耗 | 原文称「complex research tasks」均值；**未披露样本量 N、模型版本与任务集** | 传统自然语言工具调用：`43,588` Token | PTC：**`27,297` Token**（**-37%**） | `Programmatic Tool Calling / Our solution` | 若工作流仅 1–2 步或需通览全部中间结果，代码执行步骤反而可能增加开销 |
| PTC 检索与通用基准准确率 | 内部知识检索 & GAIA 基准（原文误拼为 `GIA`，链接指向 `arxiv.org/abs/2311.12983`）；**未披露子集与模型版本** | 内部知识检索：`25.6%`；GAIA：`46.5%` | 内部知识检索：**`28.5%`**（+2.9pp）；GAIA：**`51.2%`**（+4.7pp） | `Programmatic Tool Calling / Our solution` | 未披露评测配置、温度、重试策略与容器执行超时失败是否计入分母 |
| Tool Use Examples 参数准确率 | 原文称「internal testing / complex parameter handling」；**未披露样本量 N、工具数与模型版本** | 仅 JSON Schema：`72%` | 提供 `input_examples`：**`90%`**（+18pp） | `Tool Use Examples / Our solution` | 仅针对复杂嵌套/多可选参数场景；未披露加入示例后增加的 Token 税及跨多工具时的锚定偏差风险 |
| Claude for Excel 内部生产案例 | 读写含数千行的电子表格（原文未披露量化指标） | 传统模式易撑爆上下文 | 借助 PTC 在不超载上下文前提下完成读写与修改 | 开篇导语 | 定性产品证据，无延迟/成本/准确率对照数字 |
| 演示视频 Escape Room 对比 | 视频封面 `06-01.jpeg` 展示：左 `Sonnet 4.5`（Chinese puzzle box 2/7），右 `Opus 4.5 + advanced tool use`（Medieval shield lock 3/7） | 左：`46%` 窗口 / `1,207,000` 计费 Token | 右：`5.9%` 窗口 / `146,000` 计费 Token | `06-01.jpeg` / YouTube 视频封面 | **严重非受控对比**：左右同时换了**模型**（Sonnet 4.5 vs Opus 4.5）与**关卡**（2/7 vs 3/7），仅作直观演示，绝不可引作「降 88% 计费 Token」的基准证据 |

### 3.2 原文图表与本地资产索引

| 本地资产 | 类型与原图内容 | 它回答什么问题 | 关键细节与观察 |
|---|---|---|---|
| [06-00.webp](../../../raw/anthropic/assets/06-00.webp) | 题图（像素网格插画） | 文章视觉隐喻 | 蓝底灰色小方格矩阵中点亮绿、橙、红三块大型集群，隐喻在庞大工具库中按需激活少数相关工具簇 |
| [06-01.jpeg](../../../raw/anthropic/assets/06-01.jpeg) | 演示视频封面截图（对应 https://youtu.be/2MJDdzSXL74） | 直观展示传统试错调用与 PTC 代码执行的体感差异 | 左图 Sonnet 4.5 在自然语言里反复试错提交密码（`46%` 上下文、`1,207,000` 计费 Token）；右图 Opus 4.5 用 `asyncio` 执行取模计算后调用工具（`5.9%` 上下文、`146,000` 计费 Token）。注意两者模型与题目均不同，不能作受控归因 |
| [06-02.webp](../../../raw/anthropic/assets/06-02.webp) | 横向堆叠条形图：`Context Usage: Traditional vs. Tool Search Tool` | 直观拆解 200K 窗口中各类固定开销与可用余量 | 顶部传统模式 `77.2k/200k`（System prompt `3,000`、Custom tools `2,000`、MCP tools `72,000`、Messages `200`、Free `122,800` / `61.4%`）；底部 Tool Search 模式 `8.7k/200k`（System prompt `3,000`、System tools `2,000`、Tool Search Tool `500`、Discovered MCP tools `3,000`、Messages `200`、Free `191,300` / `95.65%`）。细看标签从 `Custom tools` 变为 `System tools` |
| [06-03.webp](../../../raw/anthropic/assets/06-03.webp) | 四泳道时序图：`Programmatic Tool Calling Flow` | 解释 PTC 如何在「不唤醒 Claude 推理」的情况下把工具调用委托回宿主应用 | 清晰画出 `User` ↔ `API` ↔ `Code Execution Tool` ↔ `Claude` 四方边界：脚本在容器内暂停于 `custom tool call`，由 API 回传 `User`，`User` 返回结果后直接恢复容器脚本，直到输出最终 `Script result` 才再次对 `Claude` 采样 |

### 3.3 重要外部链接与延伸资源

下表收录原文正文（及视频引用）出现的所有 12 条独立外部链接（不含本文自身 `official_url`）：

| 外部链接 | 类型 | 在原文中的作用 |
|---|---|---|
| https://www.anthropic.com/research/building-effective-agents | Anthropic 博客 | 开篇铺垫高效 Agent 构建前提 |
| https://www.anthropic.com/engineering/code-execution-with-mcp | Anthropic 工程博客 | 开篇引出 50K+ 工具定义/结果开销问题；致谢中列为灵感来源 |
| https://www.claude.com/claude-for-excel | 产品页 | 举证内部产品 **Claude for Excel** 使用 PTC 处理数千行表格 |
| https://youtu.be/2MJDdzSXL74 | 演示视频（YouTube） | 展示 Escape Room 对比演示（对应封面 `06-01.jpeg`） |
| https://arxiv.org/abs/2311.12983 | 论文（GAIA 基准） | 支撑 PTC 基准提升证据（`46.5% → 51.2%`；原文将 GAIA 误拼为 `GIA`） |
| https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool | 官方 API 文档 | Tool Search Tool 详细接口文档 |
| https://github.com/anthropics/claude-cookbooks/blob/main/tool_use/tool_search_with_embeddings.ipynb | 官方 Cookbook | 演示如何用 Embeddings 实现自定义工具搜索 |
| https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling | 官方 API 文档 | Programmatic Tool Calling 详细接口文档 |
| https://github.com/anthropics/claude-cookbooks/blob/main/tool_use/programmatic_tool_calling_ptc.ipynb | 官方 Cookbook | 演示 PTC 端到端实现代码 |
| https://platform.claude.com/docs/en/agents-and-tools/tool-use/implement-tool-use#providing-tool-use-examples | 官方 API 文档 | Tool Use Examples 参数规范文档 |
| https://github.com/9600dev/llmvm | 开源项目（LLMVM） | 致谢中点名的外部生态灵感来源（Joel Pobar） |
| https://blog.cloudflare.com/code-mode/ | 技术博客（Cloudflare） | 致谢中点名的外部生态灵感来源（Code Mode） |

> 归档溯源注记：本地原文 YAML `via` 字段另记录一条转载发现链接 https://x.com/mr_mofun/status/2133530353814192356，不计入原文正文外链。

## 4. 产品与 UX 视角提炼

- **按用户真实瓶颈选能力，不一次性全开**：三项特性都带有各自的新增步骤或定义开销（多一次搜索、多一次代码容器运行、多几组示例 Token）。产品侧应把它们视作可组合开关，而非「凡接 Agent 必全开」。
- **决定哪些高频动作永远「立即可见」**：对客户高频操作（如每个会话都用的 3–5 个核心工具），保留 `defer_loading: false` 避免首轮多等待一次搜索往返，让产品首响体验保持干脆。
- **区分「适合静默聚合的任务」与「需要透明审阅中间过程的任务」**：差旅超标名单、数千行 Excel 汇总适合用 PTC 静默计算只呈交结论；但涉及需要模型（或用户）逐条权衡、解释依据或判断异常的业务场景，把原始记录藏进容器反而损害可解释性与信任感。
- **示例即是产品规范的具象表达**：`input_examples` 让产品团队能直接把「紧急 Bug 与内部任务的工单填写标准」沉淀到工具契约里，减少反复靠系统提示词补丁叮嘱格式与业务联动。
- **透明化延迟与执行状态**：启用 PTC 时，宿主界面可能面对「容器内脚本暂停 → 多次业务工具往返 → 脚本恢复」的静默等待窗口；产品体验上需要区分「正在检索工具」「正在批量查询并汇总」等进度提示，而非长时间空白转圈。

## 5. 工程与生产落地提炼

- **宿主运行时必须识别 `caller` 字段并支持暂停/恢复循环**：传统工具执行循环只需把 `tool_result` 塞回消息历史即可。接入 PTC 后，宿主收到的 `tool_use` 可能带有 `caller: {"type": "code_execution_20250825", "tool_id": "srvtoolu_abc"}`，意味着结果会回灌至沙盒脚本而非模型上下文；日志与链路追踪需要把子调用归因到对应 `srvtoolu_abc`，否则排查问题时看不清是哪个脚本发起了 20 次查询。
- **面向「代码调用」重写工具返回契约**：当工具只给自然语言模型看时，描述重在说明「何时调用」；当开放 `allowed_callers` 给 PTC 时，工具 `description` 必须像 SDK 文档一样显式声明返回结构、字段名、类型、枚举与时间格式（如原文的 `get_orders` 返回文档），减少 Claude 生成的解析脚本发生 `KeyError` 或类型转换错误。
- **严格筛选 PTC 白名单（并发与幂等性）**：不要把全部工具批量打开 `allowed_callers`。优先放行只读、可并行（彼此独立）且幂等可重试的工具；对有副作用的写入操作保持谨慎，防止脚本循环条件写错导致批量重复写入。
- **保持核心前缀稳定以保护 Prompt Caching**：Tool Search Tool 利用「延迟工具不进初始 Prompt」维持系统提示词和核心工具前缀可缓存。工程实现中切忌在检索命中后去回改请求顶部的静态 `tools` 数组来插入新工具，否则会直接击穿前缀缓存。
- **搜索质量取决于命名与描述语义**：BM25 / 正则工具搜索只匹配工具名和描述文本。命名应包含动作、对象与可检索维度（如 `search_customer_orders`），并在系统提示词中给出可用工具域的高层清单，否则模型可能不知道该搜哪个关键词而漏掉能力。
- **示例精炼与防锚定**：为复杂工具精选 1–5 组涵盖「极简 / 部分 / 完整」模式的真实感示例，既能覆盖联动逻辑，又避免示例堆砌推高每轮固定定义 Token。
- **API 迁移与 Beta 管理**：所有三项能力在该文中均处于 Beta 头 `advanced-tool-use-2025-11-20` 下（配合 `code_execution_20250825` 与 `tool_search_tool_regex_20251119`），生产接入需封装特征开关并关注 GA 后的接口演进。

## 6. 原文局限、隐含前提与未决问题

1. **评测透明度极低，多项关键数字缺少分母**：原文公布的 Opus 4 `49% → 74%`、Opus 4.5 `79.5% → 88.1%`、PTC Token `43,588 → 27,297`、内部知识检索 `25.6% → 28.5%`、GAIA `46.5% → 51.2%` 以及 `input_examples` `72% → 90%`，**全部未披露样本量 N、任务列表、工具数量分布、模型版本（除 Tool Search 标注了 Opus 4/4.5）及方差/置信区间**。
2. **内部数字与代码片段存在多处不一致**：
   - Tool Search 正文称节省 **85%**、保留 **95%** 窗口；但图 `06-02.webp` 的精确明细为 `77.2K → 8.7K`（总降幅 **88.7%**，仅算 MCP 工具为 `72K → 3.5K` 即 **95.1%**）、可用空间 **95.65%**。此外 5-Server 示例小计约 `55K`（58 工具），紧接着对照图又变为 `72K`（50+ 工具），基准口径未统一。
   - 差旅预算案例前文写 `50 KB+` 原始明细，后文汇总段写成 `200KB` 降至 `1KB`，同一算例前后差 4 倍。
   - PTC 示例脚本使用 `await` / `asyncio.gather` 异步写法，而步骤 2 的 `server_tool_use` 片段却写成同步 `team = get_team_members('engineering')`；且多处 JSON 片段混用了 `//` 与 `#` 注释，复制即报错。
   - 正文将 GAIA 基准拼写为 `GIA benchmarks`。
3. **只讲「延迟收益」，未报「新增延迟与错误成本」**：Tool Search 明确承认增加一次搜索步骤，却未给出端到端延迟对比、搜索失败/漏召回率（false negative）以及模型因此错误断言「没有权限/能力」的比例；PTC 未报告沙盒容器启动、脚本语法报错重试、以及多次 `pause/resume` 的实际耗时分布。
4. **缺少失败语义、部分重试与安全边界讨论**：当 `asyncio.gather` 并发 20 个 `get_expenses` 调用时，如果第 7 个超时或返回 429，脚本如何部分降级或区分「无数据」与「拉取失败」？如果在循环中调用含权限审批或敏感 PII 的工具，宿主端如何在暂停期间做逐条鉴权、防提示词注入扩散（脚本读取不可信文本后打印回 `stdout`）及防容器超时？原文完全未展开。
5. **三特性叠加时的交互细节留白**：原文没有明确展示 `defer_loading: true` 与 `input_examples` 叠加时，示例是否随工具定义一并延迟加载（避免闲置示例白耗前缀 Token）；也未交代 `tool_search_tool_bm25` 的精确 `type` 字符串，以及自定义搜索工具返回引用的完整协议格式。
6. **演示视频封面存在非受控变量**：`06-01.jpeg` 中左右同时更换了模型（Sonnet 4.5 vs Opus 4.5）与谜题关卡（2/7 vs 3/7），无法将 `1,207,000 → 146,000` 计费 Token 单独归因于高级工具调用特性。

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **`01-全景全书`（命中行 46、418、442–461、497、1054、1071）**：
  - `sec-4-2`（路径 A 表）完整收录了三原语的名字、核心机制与四组主要数字（Tool Search `-85%`、`~77K → ~8.7K`、Opus 4 `49%→74%`、Opus 4.5 `79.5%→88.1%`；PTC `-37%`、`43,588→27,297`、消去 `19+` 往返、内部检索 `25.6%→28.5%`、正确还原了 `GAIA（原文作 GIA）` `46.5%→51.2%`；`input_examples` `72%→90%`）。
  - `sec-4-2` 末段提示了 Prompt Caching 协同原则（切忌回改顶部静态 `tools` 数组）。
  - `sec-0-2` 与 `sec-4-4` 正确将 `Anth-06` 与 `Anth-07` 并置，讨论「定义空间 vs 结果空间」以及按需分层返回思路；`sec-10-1`、`sec-10-2` 汇总了指标并保留了原文归档链接。
- **`03-工程精要`（命中行 207）**：
  - `sec-3-2` 将 `Anth-06` 的三项数字精准对应到「工具定义浪费 / 参数填错 / 多次调用间筛选计算」三类成本表，并特别提醒**三项指标分母不同，不能相乘算出综合节省率**，同时给出「十几个高频工具先直接可见，再与延迟加载配对对照」的保守落地建议（该节还引入了后续 MiniMax 复测作对照）。
- **`02-产品精要`**：
  - 索引中标注了 `≈10.2`，但核查正文（第 463–495 行）及全文检索后确认：**`02-产品精要` 正文并未直接引用或讨论 `Anth-06` 的三项能力**，仅在 `10.2` 讨论了通用边界样本测试（引用了 `OAI-09` 和 `Anth-12`）。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **目标书：`01-全景全书` · 建议章节：`sec-4-2`（路径 A 表格及紧随其后的说明）**
   - **具体缺失内容**：① 表格直接把 `~77K → ~8.7K` 与 `下降 85%` 并写，未标注两者算数不一致（`77.2K→8.7K` 为 `-88.7%`，仅 MCP `72K→3.5K` 为 `-95.1%`），也未列出 `500` Token 搜索工具与 `3K` 已发现工具的精确拆分（出自 `06-02.webp`）；② 遗漏了 PTC 的核心 API 协议契约——**沙盒暂停/恢复时序**（`server_tool_use` → 宿主接收含 `caller: {"type": "code_execution_20250825", "tool_id": ...}` 的 `tool_use` → 结果直喂容器不唤醒模型 → `code_execution_tool_result`）；③ 未指出原文 **Claude for Excel** 生产案例、`mcp_toolset` 服务器级 `defer_loading` 配置以及「建议仅对并行独立 + 幂等可重试工具开启 `allowed_callers`」与「必须补全返回数据结构文档」两项关键工程前提；④ 未提醒 `06-01.jpeg` 视频封面的 `1.2M → 146K` 存在换模型与换关卡的非受控对比，防止读者误引。
2. **目标书：`01-全景全书` · 建议章节：`sec-4-2` 或 `sec-10-1`**
   - **具体缺失内容**：未提示 `Anth-06` 所有核心基准均缺样本量 N、工具总数与方差/CI，也未记录差旅预算案例内部 `50 KB+` vs `200KB` 的口径矛盾及 PTC 未讨论部分失败（如 `asyncio.gather` 单点超时）与逐条权限边界。
3. **目标书：`03-工程精要` · 建议章节：`sec-3-2`**
   - **具体缺失内容**：已很好地处理了分母警示与 Tool Search 成本权衡，但漏掉了 PTC 落地最容易踩坑的三条硬契约：① `caller` 字段日志归因与暂停/恢复状态机；② 工具 `description` 中显式写明返回字段 Schema（供生成代码解析）与幂等/并发白名单原则；③ `Tool Use Examples` 的 1–5 例「极简/部分/完整」覆盖策略与 Token 税权衡（包括其与 `defer_loading` 的配合需实测）。
4. **目标书：`02-产品精要` · 建议章节：`sec-10-2` 或工具体验/状态反馈相关小节**
   - **具体缺失内容**：现行映射标 `≈10.2`，但正文完全零覆盖 `Anth-06`。建议至少补入两个与产品体验直接相关、且来自原文的决策点：① **可见性分层**——高频常用工具保持常驻可见，避免每次会话都先触发「搜工具」等待；② **静默聚合 vs 可审阅明细**——类似表格批量汇总可用 PTC 隐藏中间过程，需要人工权衡依据或逐条核对的任务则不应盲目隐藏中间结果，并需在 UI 层对容器运行与批量查询提供清晰进度状态。

## 8. 互动学习素材雏形

### 反例场景：把「非幂等退款接口」和「模糊命名工具」同时塞进高级工具调用

某电商客服 Agent 接入 60 个 MCP 工具后，团队一口气做了三件事：① 全部标记 `defer_loading: true`（连最高频的 `get_order` 也不留），且保留了 `query_db_orders`、`exec_ops_2` 等缩写名；② 把 `issue_refund`（立即原路退款，非幂等）也加上 `allowed_callers: ["code_execution_20250825"]`，未写返回字段说明；③ 给每个工具塞了 12 条用 `"string"` / `"123"` 占位生成的 `input_examples`。上线首周出现三类事故：首轮经常搜不到 `query_db_orders`；PTC 脚本在 `asyncio.gather` 中遇到网络抖动重试时，对同一订单重复调用了两次 `issue_refund`；且 `input_examples` 额外吃掉了大量前缀 Token 却未降低日期格式错误率。

### 证据判断题

> **题目**：某团队在评审会上引用 `Anth-06` 宣称：「我们应该立刻开启 Anthropic 高级工具调用三件套，因为官方测试证明：**开启后整体计费 Token 下降了 88%（从 120.7 万降到 14.6 万），且 Tool Search 省 85%、PTC 再省 37%，叠加起来能省 90.5%**。」请判断这段表述有几处证据口径错误，并逐条指出。

**答案与解析**：共有 **3 处严重证据口径错误**：
1. **将非受控视频封面当成基准**：`1,207,000 → 146,000` 出自演示视频封面 `06-01.jpeg`，左侧是 `Sonnet 4.5` 解「Chinese puzzle box（2/7）」，右侧是 `Opus 4.5` 解「Medieval shield lock（3/7）」，同时更换了模型与关卡，不能把差异归因于高级工具调用。
2. **跨分母直接相乘**：Tool Search 的 `85%`（图注 `77.2K→8.7K` 实为 `88.7%`）衡量的是**初始工具定义上下文**；PTC 的 `37%`（`43,588→27,297`）衡量的是**复杂研究任务的平均 Token**。二者分母与任务集完全不同，绝不能用 `1 - (1-0.85)×(1-0.37) = 90.5%` 叠加推算综合节省率。
3. **忽略适用阈值与缺失样本信息**：原文明确指出 `<10` 工具、单步简单调用或需通览全部中间结果时不适合开启对应特性，且未披露上述内部测试的样本量 N、延迟成本与失败率，不能不经本业务基线对比直接「全量必开」。

### 可动手小练习（30 分钟）

从你当前的项目或日常工作流中挑出 **10 个以上工具**（若不足可用 GitHub/Slack/Jira 模拟清单），完成一次最小分层改造设计：
1. 选出 **3–5 个最高频工具**标为 `defer_loading: false`，其余标 `true`，并把其中 2 个晦涩工具名和描述重写成可被正则/BM25 检索命中的格式（对照原文 `search_customer_orders` vs `query_db_orders`）。
2. 从中挑出 **2 个满足「只读 + 独立可并行 + 幂等」的工具**标记 `allowed_callers: ["code_execution_20250825"]`，补写 `Returns:` 字段说明；再明确指出哪 **1 个工具严禁开放给 PTC** 并写清理由。
3. 挑出 **1 个嵌套最深或可选字段最多的工具**，编写 **3 组真实感 `input_examples`**（极简态 / 部分态 / 完整态），记录相比纯 JSON Schema 新增了多少字符/Token，以及它消除了哪几条格式或联动歧义。

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

以 2026 年 12 月底四家前沿厂商与独立基准的视角回看，`Anth-06`（`2025-11-24`）提出的「发现、执行、调用」三层解耦中，有三条结构性机制跨越了模型代际与厂商边界，依然成立：

1. **工具定义空间按需披露 + 稳定前缀保缓存**：当外部 MCP 工具库膨胀到数十上百个时，全量 Schema 注入既浪费重读 Token 又干扰选型。无论是 Anthropic 后续将 `defer_loading` 纳入单主循环收敛标配（[Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md)），OpenAI 在 [OAI-08](../openai/OAI-08-prompt-caching-201.md) 用元数据 `allowed_tools` 局部裁剪、在 [OAI-12](../openai/OAI-12-introducing-agents-api.md) 提供保缓存 Tool Search，还是 [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) 以 `tool_search` + `mcp_invoke` 在 M4 上实测 `G_tok = 1.87`（主套件输入 `1,016k → 545k`，通过率 `88.5% → 93.0%` 非劣效通过），「不破坏顶部前缀、按需加载能力」已固化为跨厂效率不变量。
2. **用代码控制流隔离海量中间结果**：PTC 将循环、过滤、聚合留在沙盒容器而非模型窗口的思路，在 2026 年被 OpenAI（[OAI-12](../openai/OAI-12-introducing-agents-api.md) 内置 PTC）与 MiniMax（[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) `run_code`）共同吸收；控制流分层（「确定性脚本管数据搬运与批量过滤，模型管语义决策」）仍是对抗二次方上下文重读的核心杠杆。
3. **示例与契约优于巨型文字叮嘱**：`input_examples` 将格式、枚举与联动规则下沉为可执行契约，呼应了跨厂「机械化护栏取代文字祈祷」的不变量——在强模型时代依然比往 System Prompt 里反复塞 `IMPORTANT/MUST` 更低噪、更易维护。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

`Anth-06` 属于 `T1` 早期奠基文献（发布时仍处于 Beta 头 `advanced-tool-use-2025-11-20`）。2026 年的工程演进与独立复测对其核心主张做了四项关键修正与边界收窄：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **>10 工具或 10K Token 即启用 Tool Search** | 2025 年底 200K 窗口、未计入搜索往返延迟与漏召回成本 | **阈值明显上移且须计过程代价**：`Anth-22` 观测到超过 **30–50** 个定义选型才显著退化；`MiniMax-01` 将默认触发线上调至 **`> 64` 扩展工具或 `> min(27.5k, 0.15 × window)`**（PTC 轮次为 `0.15 × window`），并实测请求数 `+26%`（`13.3 → 16.8`）、首调推迟 `2.9 → 3.9`、单会话错误翻倍（`0.13 → 0.26`）。工具极少的短会话强制开启反增成本。 | [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md)、[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| **PTC 默认省 Token 即全面提效（`-37%`）** | 内部研究/检索与 GAIA（原文误拼 `GIA`）基准，未报端到端墙钟、超时失败率与并发写异常 | **收窄为「省 Token ≠ 省墙钟 ≠ 零风险」**：`MiniMax-01` 独立复测（M4）虽在编码（Token `-23%`、请求 `-28%`）与 GDPval（Token `-44%`、请求 `-36%`）显著压降消耗，但 GDPval 超时/提前终止零分从 2 次增至 4 次（得分 `81.9 → 80.2`），Zulip Mobile 编码更出现**耗时反升 `17.6 → 19.5 min`**；且 `run_code` 须改成**结构化错误值而非抛异常**以防单点失败拖垮整批并发。 | [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md)、[Anth-07](../anthropic/Anth-07-code-execution-with-mcp.md) |
| **以精细窄工具 + `input_examples` 覆盖全场景** | 2025 年模型在复杂参数组装上易错（文中未披露样本量报 `72% → 90%`） | **适用面收窄至受控边界与低代际模型**：`Anth-21` 在强模型时代确立 **Shell / SQL / Git 通用原语优先**（FLT 后续轮拆专用平台迁 Git+SQL，输出 Token 仅为 `1/3`）；`MiniMax-01` 表 14 亦证实无损参数修复垫片在弱模型 M3.1-Flash 降错近 7 倍，但在 M4 / DeepSeek-V4.1-Flash 上已被原生能力吸收。 | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| **基准数字口径与安全前提隐含完整** | 博客级 Beta 发布，未报 N/CI，默认受控容器与良性只读工具 | **禁止跨分母相乘，且须补宿主侧鉴权**：正文 `-85%` vs 配图明细 `77.2K → 8.7K`（实为 `-88.7%`）与 PTC `-37%` 分母不同，视频封面 `1.2M → 146K` 存在换模型与换关卡混杂；容器内子调用鉴权与防注入必须由宿主运行时和隔离层硬强制，不能仅靠提示词或 API 白名单假设。 | [Anth-11](../anthropic/Anth-11-managed-agents.md)、[Anth-14](../anthropic/Anth-14-claude-code-auto-mode.md)、[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目 | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Anth-07 · 用代码更高效地调用 MCP 工具](../anthropic/Anth-07-code-execution-with-mcp.md) | Anthropic · `2025-11-04` | **同厂互补与口径辨析**：`Anth-07` 用文件树 `./servers/*.ts` 按需读定义（示例 `150K → 2K` 即 `-98.7%` 测的是**定义加载**，非逐字稿端到端），`Anth-06` 是平台 API 原生 `defer_loading` 与托管 PTC（`-37%` 测任务平均 Token）。 | 若已有托管代码容器且工具需强权限归因，优先 `Anth-06` 平台原语；若为开放编码环境且依赖文件树浏览，可走 `Anth-07` 脚本直调。 |
| [OAI-08 · 提示词缓存进阶](../openai/OAI-08-prompt-caching-201.md) | OpenAI · `2026-03-25` | **同题异构方案（保缓存裁剪）**：`OAI-08` 指出 `tools` 序列化在 developer 指令之前，主张保持静态 `tools` 数组恒定、用请求元数据 `allowed_tools` 局部裁剪；`Anth-06` 则通过 API 层 `defer_loading` 避免未命中定义进初始窗口。 | 工具总数可控（数十个内）且命中缓存成本更低时用 `allowed_tools`；工具达百级以上且前缀爆窗时上 `defer_loading` Tool Search。 |
| [OAI-12 · 用 Agents API 运行云端 Agent](../openai/OAI-12-introducing-agents-api.md) | OpenAI · `2026-09-10` | **跨厂高度收敛**：托管运行时直接内置「保缓存 Tool Search + Programmatic Tool Calling」双原语，并用顶层 `vault_ids` 与解耦 Sandbox 补齐凭据隔离（但未公开状态机与单案成本分母）。 | 评估自研 `caller` 暂停/恢复状态机与托管 Agents API 时，重点核验凭据隔离、VPC 定制需求及失败归因透明度。 |
| [MiniMax-01 · 面向 Agent 效率的 Harness 工程](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) | MiniMax · `2026-12-08` | **强定量反例与阈值校准**：首次用预注册非劣效门禁 `ε` 与 200+ 配对运行独立复测 Tool Search（`G_tok = 1.87`，触发线抬至 `>64` / `27.5k`）与 PTC（揭示 Zulip 耗时反升与超时零分翻倍）。 | 接入前先记录自身工具池 Schema Token、请求数涨幅与墙钟 P95，绝不照抄 2025 年博客数字盲开全量三件套。 |
| [Anth-22 · 什么时候该把子 Agent 并回主循环](../anthropic/Anth-22-fold-subagents-into-main-loop.md) | Anthropic · `2026-10-22` | **厂内演进升级**：将 `Anth-06` 的 `defer_loading` Tool Search 升级为替代「部门制多子 Agent」的核心底座（单主循环 + Skills + Tool Search + KB）。 | 团队若因工具多而强拆多子 Agent，优先改用意图分组 + `defer_loading` Tool Search 收回单主循环，仅保留上下文隔离/冲突场景。 |

> 完整厂内演进脉络见 [Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)（特别是「MCP 规模化双路径」与「窄工具 vs 通用原语」跃迁）。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**逐条解答 Pass-1 遗留的 4 个待跨篇复核问题：**

1. **平台级 PTC（`Anth-06`）vs 文件树化 `Code Execution with MCP`（`Anth-07`）如何校准？**  
   两者的百分比不可直接比大小：`Anth-07` 的 `-98.7%`（`150,000 → 2,000`）测的是**浏览 `./servers/*.ts` 按需读取工具定义**这一静态开销示例（逐字稿双程 `50,000` Token 为另行估算）；`Anth-06` 的 `-37%`（`43,588 → 27,297`）测的是**任务平均 Token 消耗**。工程上，两者分别演化为托管 API 的 `caller` 协议模式（如 [OAI-12](../openai/OAI-12-introducing-agents-api.md)）与沙盒内代码执行模式（如 [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) 紧凑 TypeScript 签名 `run_code`）。
2. **Tool Search 的真实端到端净收益与触发阈值是否改变？**  
   **已改变。** 结合 [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md)（`>30–50` 定义开始退化）与 [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) 的 200 组配对实验（`G_tok = 1.87`，请求数 `+26%`、错误翻倍 `0.13 → 0.26`），1M 窗口时代更稳妥的触发线已上移到 **`> 64` 扩展工具或 `> min(27.5k, 0.15 × window)`**，并须搭配按服务端分组的 `≤ 2k` 轻量目录与窗口冻结。
3. **「通用极简原语（Shell/文件）」对「精细工具三原语」的冲击如何？**  
   在编码与数据分析等强模型长程场景，[Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) 已推动明显回撤——能用 Shell / SQL / Git 解决的，优先删去重叠窄工具；但在**企业 SaaS 授权边界、幂等写入与非技术用户产品**中，[Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) 仍保留「意图分组 MCP 工具 + `defer_loading`」作为主干。`Tool Search` 未被淘汰，`input_examples` 与窄工具则需随每次模型升级重新消融。
4. **PTC 缺失的并发子调用鉴权、防注入与部分失败恢复是否补齐？**  
   **架构层部分补齐，但 API 事务语义仍待宿主自建。** [Anth-11](../anthropic/Anth-11-managed-agents.md) 通过 `Session/Harness/Sandbox` 三元解耦把凭据移出沙盒与 Harness，[Anth-14](../anthropic/Anth-14-claude-code-auto-mode.md) 补齐两阶段防污染轨迹分类器（FPR `0.4%` / FNR `17%`），[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md) 以 `gVisor`/OS 沙盒/VM 内 MITM 代理收紧出向边界；[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) 则给出 PTC 内「每次 `tools.*` 仍过宿主权限门禁 + 返回结构化错误而非抛异常」的工程样板。但对于跨外部副作用的分布式事务与幂等锁，托管 Beta 仍未替开发者兜底。

**升级后「一全两精」精确落位与跨厂综合入口：**
- **01-全景全书**：[4.2](../../../docs/01-全景全书.md#sec-4-2)（工具发现、PTC 契约与缓存协同） · [4.4](../../../docs/01-全景全书.md#sec-4-4)（`Anth-06` vs `Anth-07` 定义空间/结果空间并置）
- **02-产品精要**：[≈10.2 调用时机](../../../docs/02-产品精要.md#sec-10-2)（高频常驻可见性、静默聚合 vs 可审阅明细、进度透明化）
- **03-工程精要**：[3.2](../../../docs/03-工程精要.md#sec-3-2)（分母警示、触发阈值对照与 `MiniMax-01` 复测校准）
- **跨厂综合母稿**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

**互动学习网站模块点子：**
- **模块名**：**「工具池效率账本模拟器：Tool Search vs PTC vs 静态全量」**
- **用户操作**：拖动滑块调节 **MCP 工具数（5–180 个）**、**单工具 Schema 体积（200–1,000 tok）**、**任务并发批次（1–25 次查询）**、**模型代际（弱模型 / 2026 强模型）** 以及 **是否含非幂等写工具**，并勾选是否启用 `Tool Search`、`PTC` 与 `input_examples`；右侧实时切换「跨分母误算法」与「真实配对账本视图」。
- **观察到的认知反转**：① 工具 `< 30` 个时开启 Tool Search 反而因多出搜索轮次导致总延迟上升、费用不降反升；② 跨分母直接算 `1 - (1-0.85)×(1-0.37) = 90.5%` 与真实净省幅相差悬殊，且在某批次高重试场景下 PTC 省了 Token 却推高墙钟耗时；③ 一旦把非幂等写工具（如 `issue_refund`）划入 PTC 并发，立即触发红色「重复扣款/部分失败」警报，直观呈现「幂等白名单 + 结构化错误回传」比追求账面压缩率更关键。
