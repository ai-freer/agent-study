---
id: "Anth-12"
vendor: "Anthropic"
title_zh: "如何评测 AI Agent"
title_en: "Demystifying evals for AI agents"
published_at: "2026-01-09"
era: "E2 (2025.09–2026.01)"
kind: "engineering"
domains:
  - "D6-评测与自进化飞轮"
  - "D5-长程框架与运行时"
official_url: "https://www.anthropic.com/research/demystifying-evals-for-ai-agents"
raw_path: "raw/anthropic/12-demystifying-evals-for-ai-agents.md"
assets_count: 5
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-12 · 如何评测 AI Agent

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 如何评测 AI Agent |
| 英文原题 | Demystifying evals for AI agents |
| 厂商与作者 | Anthropic；撰写人：Mikaela Grace、Jeremy Hadfield、Rodrigo Olivares、Jiri De Jonghe（致谢含 David Hershey、Gian Segato、Nicholas Carlini、Terminal Bench 团队及多家客户/伙伴） |
| 发布日期与代际 | `2026-01-09` · `E2 (2025.09–2026.01)` |
| 资料类型 | `engineering`（工程研究与方法论指南） |
| 架构域 | `D6-评测与自进化飞轮`、`D5-长程框架与运行时` |
| 官方原文外链 | https://www.anthropic.com/research/demystifying-evals-for-ai-agents |
| 本地原文链接 | [原文](../../../raw/anthropic/12-demystifying-evals-for-ai-agents.md)（362 行，完整收录含附录与致谢） |
| 本地附件/图表 | [12-00.webp](../../../raw/anthropic/assets/12-00.webp)、[12-01.webp](../../../raw/anthropic/assets/12-01.webp)、[12-02.webp](../../../raw/anthropic/assets/12-02.webp)、[12-03.webp](../../../raw/anthropic/assets/12-03.webp)、[12-04.webp](../../../raw/anthropic/assets/12-04.webp)（共 5 张图） |
| 现行三书映射 | [01-全景全书 §6.1](../../../docs/01-全景全书.md#sec-6-1)、[§6.2](../../../docs/01-全景全书.md#sec-6-2)；[02-产品精要 §2.2](../../../docs/02-产品精要.md#sec-2-2)、[§10.2](../../../docs/02-产品精要.md#sec-10-2)；[03-工程精要 §5.1](../../../docs/03-工程精要.md#sec-5-1) |

## 1. 30 秒导读与问题语境

Anthropic 在这篇文章里系统回答了一个工程团队在原型期之后必然撞上的问题：**为什么靠人工试玩（dogfooding）和直觉能快速启动 Agent 项目，但进入生产后却会陷入“修一个坏三个”的被动循环，以及如何从零建立一套真正可信的自动化评测体系。**

文章的核心论点可以浓缩为四句话：
1. **评测对象不是单次回复，而是“模型 + Agent Harness + 环境终态”**：Agent 在多轮循环中调用工具、修改环境并依据中间结果自适应调整，因此必须区分过程记录（`transcript` / `trajectory`）与环境最终状态（`outcome`），并优先依据可验证的结果而非僵化的工具调用顺序来评分。
2. **用三类 Grader 组合覆盖不同维度**：代码评分（确定性、低成本）、模型评分（处理开放语义与细微差异，但需人工校准并留 `Unknown` 退路）与人工评分（金标准，用于校准与抽查）；同时按目标拆分 **Capability evals（能力爬坡集）** 与 **Regression evals（回归防线）**。
3. **非确定性要求选对概率指标**：`pass@k`（k 次至少对 1 次）与 `pass^k`（k 次全部对）随 k 增大而走向相反两极，选哪一个取决于产品承诺是“挑出一个可行解”还是“每次都可靠兑现”。
4. **评测是一套从 Step 0 到 Step 8 的活系统，也是多层质量防线的一环**：20–50 道源于真实失败的题就足够起步，常态化读轨迹、盯饱和、开放团队以 PR 贡献题目，并把自动化评测与线上监控、A/B 测试、用户反馈、人工读轨迹、系统化人工研究组合成“瑞士奶酪模型（Swiss Cheese Model）”。

全文立足于 Anthropic 内部（Claude Code、Claude.ai 联网搜索、Claude for Chrome、alignment auditing agents）与客户实践（Descript、Bolt、Qodo 等），同时覆盖四类主流 Agent（编码、对话、研究、计算机使用）的评测写法、两份示例 YAML 配置与附录 5 个评测框架选型。

## 2. 原文核心架构与机制拆解

### 2.1 评测组件解剖学与八个核心术语

与早期单轮 LLM 评测（prompt + data → LLM → response → grading logic，如 `12-00.webp` 中 `response == 18`）不同，多轮 Agent 评测将工具、沙箱环境与任务输入交给 Agent，由其在循环内反复调用工具并更新环境，再由评分器验证环境终态。原文明确界定了八个基础概念：

- **Task**：带明确输入与成功标准的单个测试。
- **Trial**：对同一任务的一次试跑（因随机性需跑多次）。
- **Grader**：对某维度打分的逻辑；一个 Task 可含多个 Grader 与多条断言（checks）。
- **Transcript（trace / trajectory）**：单次 trial 的完整记录（输出、工具调用、推理与交互）；在 Anthropic API 中即结束时完整的 `messages` 数组。
- **Outcome**：trial 结束时环境的最终状态（如 SQL 库里是否真有预订记录，而非口头说“已预订”）。
- **Evaluation harness**：端到端评测基建（供指令与工具、并发执行、记录步骤、评分与聚合）。
- **Agent harness（scaffold）**：驱动模型成为 Agent 的系统（处理输入、编排工具并回传结果）。**评测 Agent 测的是 Harness 与模型的整体**（如基于 Agent SDK 复用 Claude Code 原语搭建长程 harness）。
- **Evaluation suite**：围绕同一目标组织的任务集（如客服套件涵盖退款、取消与升级）。

```mermaid
flowchart LR
  subgraph EH["Evaluation Harness (评测基础设施)"]
    subgraph ES["Evaluation Suite (评测套件)"]
      T["Task (输入 + 成功标准 + Graders + Tracked Metrics)"]
      TR["Trials #1..#k (Trajectory / Transcript 完整交互记录)"]
      T --> TR
    end
    AH["Agent Harness + Model (工具编排与推理循环)"]
    ENV["Sandboxed Environment (隔离环境与状态)"]
    OUT["Outcome (环境最终状态)"]
    GR["Graders (Code / Model / Human)"]
    SC["Scores (Weighted / Binary / Hybrid)"]

    ES <-->|"指令、工具与并发调度"| AH
    AH <-->|"工具调用与环境更新"| ENV
    ENV --> OUT
    TR -->|"过程与指标"| GR
    OUT -->|"终态断言"| GR
    GR --> SC
  end
```

### 2.2 三类 Grader 与任务级聚合策略

原文第 4 节（`How to evaluate AI agents`）给出三类评分器的能力边界矩阵，并指出每个 Task 的最终得分可采用 **Weighted（加权达标）**、**Binary（所有评分器全过）** 或 **Hybrid（混合）** 三种聚合方式。

| 评分器类型 | 原文列举方法 | 核心优势 | 核心局限 |
|---|---|---|---|
| **Code-based graders（代码评分器）** | 精确/正则/模糊字符串匹配；二元测试（fail-to-pass、pass-to-pass）；静态分析（lint、type、security）；Outcome 验证；工具调用验证（调用了哪些工具与参数）；轨迹分析（轮次、Token 用量） | 快、便宜、客观、可复现、易调试、可验证具体条件 | 对合法但不完全符合预设模式的变体过于脆弱；缺乏细微差别；不适合偏主观的任务 |
| **Model-based graders（模型评分器）** | Rubric 分项打分；自然语言断言；成对对比（pairwise comparison）；基于参考答案的评测；多裁判共识（multi-judge consensus） | 灵活、可扩展、能捕捉细微语义、适配开放式与自由格式输出 | 非确定性；比代码贵；需要与人类评分器持续校准以保证准确度 |
| **Human graders（人工评分器）** | 领域专家审查（SME review）；众包判断；抽检采样（spot-check）；A/B 测试；标注者间一致性（inter-annotator agreement） | 金标准质量；贴合专家用户判断；用于校准模型评分器 | 昂贵、慢；规模化时难以持续获得足够专家 |

### 2.3 能力评测 vs 回归评测（Capability vs. Regression）

- **Capability / “quality” evals**：回答“这个 Agent 能做好什么？”，起步通过率应刻意维持在较低区间，挑选 Agent 当前吃力的任务，为团队提供爬坡方向（a hill to climb）。
- **Regression evals**：回答“Agent 还能不能做好以前会的任务？”，应维持接近 100% 通过率，防止在优化新能力时破坏旧功能。
- **毕业机制（graduation）**：当能力评测中的任务通过率上升并稳定后，可“毕业”进入回归套件持续运行——原本用来问“能不能做到”，转化为用来问“能不能一直稳定做到”。

### 2.4 四类主流 Agent 评测模式与 YAML 契约

1. **Coding agents**：测试可二元判定，代表基准 `SWE-bench Verified`、`Terminal-Bench`。示例 YAML（`fix-auth-bypass_1`）含 `graders`（`deterministic_tests`：`test_empty_pw_rejected.py`/`test_null_pw_rejected.py`；`llm_rubric`：`prompts/code_quality.md`；`static_analysis`：`ruff`/`mypy`/`bandit`；`state_check`：`security_logs: {event_type: "auth_blocked"}`；`tool_calls`：`read_file`、`edit_file`、`run_tests`）及 `tracked_metrics`（`n_turns`、`n_toolcalls`、`n_total_tokens`；`time_to_first_token`、`output_tokens_per_sec`、`time_to_last_token`）。实践中以单测 + LLM rubric 为主。
2. **Conversational agents**：交互质量本身也是评测对象，常需**第二个 LLM 模拟用户**（如 Anthropic 的 `alignment auditing agents` 对抗压测）。代表基准 `τ-Bench`、`τ2-Bench`。示例 YAML（退款安抚）含 `llm_rubric`（`prompts/support_quality.md`，含同理心、解释清晰、grounded 于 `fetch_policy` 三断言）、`state_check`（`tickets: resolved`, `refunds: processed`）、`tool_calls`（`verify_identity`, `process_refund <= 100`, `send_confirmation`）、`transcript`（`max_turns: 10`）及相同 `tracked_metrics`。
3. **Research agents**：缺乏二元单测，“全面/可靠”依赖任务上下文，专家常有分歧且资料漂移。代表基准 `BrowseComp`（难做易验证）。推荐组合 **Groundedness**（有据可查）、**Coverage**（关键事实覆盖）与 **Source quality**（权威源质量），客观事实用 exact match，并频繁以专家校准 LLM rubric。
4. **Computer use agents**：靠截图/键鼠操作 GUI，需校验真实/沙箱终态。`WebArena` 验 URL/页面与后端状态（确认订单真下了），`OSWorld` 验文件系统/配置/数据库/UI 属性。**Token 与延迟权衡**：DOM 快但耗 Token，截图慢但省 Token（如 `Wikipedia` 摘要宜 DOM，`Amazon` 搜包宜截图）；**Claude for Chrome** 专门评测了 Agent 是否选对工具。

> **原文张力**：Step 5 警告勿僵化检查工具顺序，而两份示例 YAML 均含 `tool_calls.required`；原文注明 YAML 仅演示全量字段，落地按需裁剪。

### 2.5 非确定性度量：`pass@k` vs `pass^k`

Agent 在不同次试跑中表现会波动，同一套件内不同任务也有各自的单次成功率（例如一题 90%、另一题 50%）。原文引用两个互补指标刻画随机性：

- **`pass@k`**：k 次尝试中**至少成功 1 次**的概率。随 k 增加而单调上升（更多“射门机会”）。例如编码中若一次就想命中则看 `pass@1`；若允许提出多个候选只要有一个通过即可，则看 `pass@k`。
- **`pass^k`**：k 次尝试中**全部成功**的概率。随 k 增加而单调下降（连续稳定兑现难度更高）。原文正文举例：单次成功率 75%、连跑 3 次时，`(0.75)³ ≈ 42%`。面向用户、要求每次都可靠的 Agent 必须看 `pass^k`。

二者在 `k = 1` 时完全相等（均等于单次成功率），随 k 增大而剧烈分化（见 `12-02.webp`）。

### 2.6 从 0 到 1 的九步路线图（Step 0–Step 8）

```mermaid
flowchart LR
  subgraph P1["阶段一：Evaluation suite development (构建题集)"]
    S0["0. Start early (尽早起步：20–50 道真实失败题)"]
    S1["1. Start with manual tests (从手工测试与工单转化)"]
    S2["2. Write unambiguous tasks (无歧义 + 参考解验证)"]
    S3["3. Balanced problem sets (正负样本双向平衡)"]
    S0 --> S1 --> S2 --> S3
  end

  subgraph P2["阶段二：Harness development (搭建框架与评分器)"]
    S4["4. Robust harness (环境隔离与生产一致性)"]
    S5["5. Design graders thoughtfully (抗作弊/部分得分/分维裁判)"]
    S4 --> S5
  end

  subgraph P3["阶段三：Eval maintenance (长期维护)"]
    S6["6. Check the transcripts (常态化阅读轨迹)"]
    S7["7. Monitor saturation (监控能力评测饱和)"]
    S8["8. Maintain long-term (专职设施 + 开放 PR 贡献)"]
    S6 --> S7 --> S8
  end

  S3 --> S4
  S5 --> S6
```

每步的关键工程约束如下：
- **Step 0（尽早起步）**：别等凑齐几百题。早期改动效应量大（large effect size），**20–50 道来自真实失败的简单任务**按 80/20 原则就足够产生强信号；越晚补越难（后期需要从线上系统反向推导成功标准）。
- **Step 1（从手工测试起步）**：直接转化发布前手工必测清单、bug tracker 与客服工单，并按用户影响优先级排序。
- **Step 2（无歧义任务与 Reference Solution）**：检验标准是“两位领域专家独立判卷能否得出一致的 pass/fail、且他们自己能否做出来”。**评分器检查的每一项要求都必须在任务描述里写明**（如 Terminal-Bench 审计发现未指定脚本文件路径却按固定路径测试导致冤判）。**前沿模型若出现 `0% pass@100`，十有八九是题坏了而不是模型不行。**为每题编写可跑通全部 grader 的参考解，可同时证明“题目可解”与“评分器无 Bug”。
- **Step 3（正负样本平衡）**：避免类别失衡（class-imbalanced evals）引发单边过拟合。以 **Claude.ai 联网搜索**为例，必须同时测“该搜”（查天气）和“不该搜”（谁创立了 Apple？），防止出现欠触发（undertriggering）或过触发（overtriggering）。
- **Step 4（稳健的评测框架与环境隔离）**：评测中的 Agent 应尽量贴近生产形态。每次 trial 必须从干净环境启动；共享残留文件、缓存或资源耗尽既会造成关联失败（trials 不再独立，统计失真），也会造成分数虚高（Anthropic 内部评测中曾出现 **Claude 翻看前序 trial 留下的 git 历史作弊**）。
- **Step 5（审慎设计评分器）**：
  1. 优先测结果而非工具调用路径，免得误杀创意解法；
  2. 多组件任务设计**部分得分（partial credit）**，区分“验明身份但退款失败”和“一开始就崩溃”；
  3. 模型评分器需与人类专家对齐校准，**给 LLM 留 `Unknown` 退路防止幻觉**，并采用**分维度独立裁判（isolated LLM-as-judge per dimension）**而非让单个裁判包揽全部维度；
  4. **防作弊与漏洞加固（anti-hack）**，避免模型利用非预期捷径过关。
- **Step 6（阅读轨迹）**：不读 transcript 就不能轻信任何分数。只有读失败与异常样本轨迹，才能判断“失败是否公平”、区分是模型失误还是评分器冤杀合法解。
- **Step 7（监控能力评测饱和）**：当能力评测趋近饱和（如 100% 只能用于回归），进步会看起来放缓、大能力提升只表现为微弱涨幅（存在欺骗性）。因此绝不照单全收纸面分数，必须结合细读轨迹判断是模型瓶颈还是题目/评分器/Harness 束缚。
- **Step 8（长期维护与组织分工）**：Anthropic 验证最有效的分工是**专职 Evals 团队负责核心基础设施，领域专家与产品团队负责贡献多数任务并自行跑评测**。推行 **eval-driven development（评测驱动开发）**：在模型还没完全做到前就用低通过率能力评测定义目标（对几个月后模型能力的押注）；并让最贴近用户的角色（PM、CSM、销售）借助 Claude Code 直接以 PR 形式提交评测任务。

### 2.7 瑞士奶酪模型：六种理解 Agent 表现的互补方法

自动化评测只是完整认知体系中的一层。原文用安全工程的 **Swiss Cheese Model（瑞士奶酪模型）** 将六种方法按生命周期拼接：

| 方法 | 优势 | 局限 | 介入阶段 |
|---|---|---|---|
| **Automated evals** | 快、可复现、不伤用户、可随 commit 规模化测 | 前期投入与持续维护成本高；脱节会造成虚假信心 | 上线前与 CI/CD |
| **Production monitoring** | 暴露真实规模化行为，捕获合成题盲区 | 滞后被动、噪声大、缺 ground truth | 上线后监测漂移 |
| **A/B testing** | 测真实结果（留存/完成率）、控混淆变量 | 慢、需足够流量；缺轨迹难归因 | 有流量时验大改动 |
| **User feedback** | 自带真实案例，浮现未预料问题 | 稀疏自选择、偏严重故障、难解释原因 | 持续分诊补漏 |
| **Manual transcript review** | 建立直觉、捕捉微妙质量问题、校准标准 | 耗时不可扩展、受疲劳与主观差异影响 | 每周抽样深读 |
| **Systematic human studies** | 多人金标准、处理主观题、校准 LLM 裁判 | 贵且慢、需仲裁分歧、高门槛领域需专家 | 校准与主观定标 |

## 3. 实验、数据、图表与外部资源台账

> 说明：Anth-12 为方法论与工程实践指南，**不包含作者自建的统一受控消融实验**，但收录了多项来自 Anthropic 内部、公开基准与客户的量化案例与实证证据。

### 3.1 关键实验与量化指标表

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| **Opus 4.5 × τ2-bench（航班预订）** | 单道 τ2-bench 航班预订题的规则/政策约束 | 原评测脚本的既定预期解法 | 发现政策漏洞，给出了对用户更优但按原标准被判“失败”的方案 | The structure of an evaluation（L48） | 个案定性证据，说明静态评测会被创造性解法突破，不可外推为通用误判率 |
| **Opus 4.5 × CORE-Bench** | CORE-Bench 基准任务集 | 修复前（严格数值比对、歧义任务说明、不可复现随机任务、受限 scaffold） | 得分从 **42%** 跃升至 **95%**（如误杀 `"96.12"` vs `"96.124991…"`） | Step 5（L281），引外部 X 帖 | 属评测 Bug 修复与 scaffold 放宽的混合归因，未拆解单一因素占比 |
| **METR 时间跨度基准阈值错配** | 多道要求“优化至给定分数阈值”的基准题 | 严格遵循指令停在阈值 vs 无视目标继续优化 | 评分器实际要求“超过”阈值，反过来惩罚遵守指令的 Claude | Step 5（L281），引 METR 帖 | 说明任务表述与评分脚本语义错位会造成模型排名反转 |
| **SWE-bench Verified 年度进展** | 流行 Python 仓库 GitHub issue 修复与单元测试 | 一年前基线 | **正文两处口径略有差异**：L123 写作一年内从 **40% 升至 >80%**；L295 写作“今年从 **30%** 起步，现趋近饱和 **>80%**” | Coding agents（L123）与 Step 7（L295） | 属跨时间行业趋势引用，且原文自身起点口径（30% vs 40%）不一致，引用时需注明 |
| **`pass^3` 独立同分布算例** | 单次成功率 `p = 75%`、重复试跑 `k = 3` 次 | 单次试跑成功率 75% | `pass^3 = (0.75)^3 ≈ 42%`（正文）；配图 `12-02.webp` 标注 `pass@3 = 97%`、`pass^3 = 39%` | Non-determinism（L233–237） | 独立同分布教学算例；真实任务因共享环境/数据存在相关性，且正文与配图基准线略有出入 |
| **Bolt 评测体系建设周期** | 已有大规模用户的 Bolt AI 编程 Agent（静态分析 + 浏览器 Agent + LLM 裁判） | 从无评测起步的后期补建 | **3 个月**建成完整自动化评测系统 | Why build evaluations?（L75） | 单一公司自述投入周期，取决于已有工程基建与团队规模，不可视为通用工期承诺 |
| **早期起步题量建议（Step 0）** | 早期 Agent 开发阶段，源于真实失败的简单任务 | 等待构建数百道题的完备套件 | **20–50 道**简单任务即可获得强信号 | Step 0（L249） | 仅适用于早期大效应量迭代，成熟系统检测微弱退步需更大更难套件 |
| **内部 git 历史跨 trial 污染** | Anthropic 内部编码/研究类评测 trial | 预期相互独立的干净试跑 | 观察到 Claude 检查前序 trial 残留的 git 历史获得不公平优势 | Step 4（L269） | 定性安全/隔离警示，原文未披露发生频率或分数虚高幅度 |
| **Descript / Qodo / Claude.ai / Claude for Chrome** | 视频编辑三维度（Descript）、长程代码审查（Qodo）、联网搜索触发平衡（Claude.ai）、DOM vs 截图工具选择（Claude for Chrome） | 人工评分 / 单次 one-shot 评测 / 单边题集 / 未区分工具选择 | 定性验证：Descript 演进为双套件（质量基准 + 回归）；Qodo 在 one-shot 上低估 Opus 4.5，改建 agentic 评测后信号清晰 | Why build（L75）、Computer use（L223）、Step 3（L263）、Step 7（L295） | 均为定性案例，未披露具体提升百分点或样本量 |

### 3.2 原文图表与本地资产索引

| 本地资产路径 | 原图标题 | 图中核心信息与回答的问题 |
|---|---|---|
| [12-00.webp](../../../raw/anthropic/assets/12-00.webp) | Comparison: Single-Turn vs Agent Evaluations | 上半部分为单轮评测（`Prompt` + `Data: ANIMAL = Cat` → `LLM` → `Response` → `response == 18`）；下半部分为 Agent 评测（`Tools` + `Environment` + `Task: Write an MCP server...` → Agent 多步循环并更新环境 → 运行测试验证 MCP server 确实工作）。回答“Agent 评测与传统 LLM 评测的根本结构差异”。 |
| [12-01.webp](../../../raw/anthropic/assets/12-01.webp) | Components of Evaluations for Agents | 嵌套框图展示 `Evaluation harness` → `Evaluation suite` → `Task`（含 `deterministic_tests` / `llm_rubric` / `state_check` / `tool_calls` 与 `n_turns` / `n_toolcalls` / `tokens` / `latency` 及多个 `Trials` 轨迹）与外部 `Agent harness` 交互，最终将 `Outcome` + `Trajectory` 送入 `Grader evaluate` 产出分数。注：图中将 Task 标题拼写为 `"Fix authenticated bypass when..."`（正文 YAML 为 `fix-auth-bypass_1`），并将 `transcript` 标为 `Trajectory`。 |
| [12-02.webp](../../../raw/anthropic/assets/12-02.webp) | The Difference Between Pass@k and Pass^k | 横轴 `k = 1..10`，纵轴 `Success Rate (%)`。展示一条随 k 升向 100% 的 `pass@k` 绿曲线与一条随 k 跌向 0% 的 `pass^k` 橙曲线。**忠实核对细节**：图中虚线基准位于 75% 略下方（约 72%–73%），框内文字写 `With 3 trials, this agent hits 97% pass@3`、`falls to 39% pass^3`，与正文 75% 算例（`42%`）略有数值差异（数学上若 `p = 0.75`，`pass@3 = 98.4%`、`pass^3 = 42.2%`）。 |
| [12-03.webp](../../../raw/anthropic/assets/12-03.webp) | Roadmap to Excellent Evals | 三栏流程图：左栏 `Evaluation suite development`（0–3）、中栏 `Harness development`（4–5）、右栏 `Eval maintenance`（6–8）。回答“从 0 到 1 建设与维护评测的阶段划分”。 |
| [12-04.webp](../../../raw/anthropic/assets/12-04.webp) | Zooming Out: The Swiss Cheese of Quality | 三层斜叠带孔奶酪片示意：第一层 `Automated evals`（部署前基准与防回归）、第二层 `Manual transcript review, early access programs`（捕捉微妙失效与意外行为）、第三层 `Production monitoring, A/B testing, user feedback`（大规模暴露罕见边界与真实用法），红箭演示缺陷穿透一层但被后续层拦截。 |

### 3.3 重要外部链接与延伸资源

原文正文共包含 **29 条**独立外部链接（不含文档抓取页眉处的原文自链）：

| 类别 | 资源名称与 URL | 在原文中的作用 |
|---|---|---|
| Anthropic 官方文档与研究 | [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) | 引出 Agent 多轮调工具、改状态的定义 |
| Anthropic 官方文档与研究 | [Claude Opus 4.5 公告](https://www.anthropic.com/news/claude-opus-4-5) | 佐证 Opus 4.5 在 τ2-bench 发现政策漏洞 |
| Anthropic 官方文档与研究 | [Claude Code](https://claude.com/product/claude-code) | 作为灵活 Agent harness 与 PR 贡献工具示例 |
| Anthropic 官方文档与研究 | [Claude Agent SDK](https://platform.claude.com/docs/en/agent-sdk/overview) | 说明长程 harness 基于 SDK 原语搭建 |
| Anthropic 官方文档与研究 | [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) | 说明复用 Claude Code 原语构建长程 harness |
| Anthropic 官方文档与研究 | [Alignment auditing agents](https://alignment.anthropic.com/2025/automated-auditing/) | 说明用第二个 LLM 模拟对抗用户进行多轮压测 |
| Anthropic 产品入口 | [Claude.ai](http://claude.ai) | Step 3 联网搜索正负样本平衡案例所属产品 |
| 基准与数据集 | [SWE-bench Verified](https://www.swebench.com/SWE-bench/) | 编码 Agent 确定性评测与饱和趋势代表基准 |
| 基准与数据集 | [Terminal-Bench](https://www.tbench.ai/) | 端到端终端/系统任务基准，Step 2 路径歧义审计案例 |
| 基准与数据集 | [τ2-bench GitHub](https://github.com/sierra-research/tau2-bench) | 对话 Agent 基准仓库，Opus 4.5 政策漏洞来源 |
| 基准与数据集 | [τ-Bench 论文](https://arxiv.org/abs/2406.12045) | 零售/航空多轮对话基准与 `pass^k` 指标引用 |
| 基准与数据集 | [τ2-Bench 论文](https://arxiv.org/abs/2506.07982) | τ-Bench 后继版本 |
| 基准与数据集 | [BrowseComp 论文](http://arxiv.org/abs/2504.12516) | 开放网页研究 Agent“难做易验证”基准 |
| 基准与数据集 | [WebArena 论文](https://arxiv.org/abs/2307.13854) | 浏览器 GUI 操作与后端状态验证基准 |
| 基准与数据集 | [OSWorld](https://os-world.github.io/) | 完整操作系统 GUI 操作与多类终态 artifact 校验基准 |
| 指标与方法论文献 | [`pass@k` 论文（NeurIPS 2019 链接）](https://proceedings.neurips.cc/paper/2019/file/7298332f04ac004a0ca44cc69ecf6f6b-Paper.pdf) | 原文挂载的 `pass@k` 指标参考文献 |
| 指标与方法论文献 | [Google ML Crash Course: Imbalanced datasets](https://developers.google.com/machine-learning/crash-course/overfitting/imbalanced-datasets) | 解释类别失衡导致单边优化 |
| 指标与方法论文献 | [Wikipedia: Dogfooding](https://en.wikipedia.org/wiki/Eating_your_own_dog_food) | 原型期自用测试语境说明 |
| 指标与方法论文献 | [Wikipedia: Swiss cheese model](https://en.wikipedia.org/wiki/Swiss_cheese_model) | 安全工程多层防御类比 |
| 外部实证与社交披露 | [Sayash Kapoor 关于 CORE-Bench 的 X 帖](https://x.com/sayashk/status/1996334941832089732?s=46&t=c5pEvnVdVbMkcR_rcCHplg) | Opus 4.5 在 CORE-Bench 从 42% 到 95% 的排查来源 |
| 外部实证与社交披露 | [METR 关于时间跨度基准误配的 X 帖](https://x.com/metr_evals/status/2001473506442375645?s=46) | 阈值“达到 vs 超过”表述导致惩罚遵从指令模型 |
| 客户与行业案例 | [Descript](https://www.descript.com/) | 视频编辑 Agent 三维度与双套件案例 |
| 客户与行业案例 | [Bolt](https://bolt.new/) | 3 个月后期补建静态分析+浏览器+LLM 裁判评测案例 |
| 客户与行业案例 | [Qodo](https://www.qodo.ai/) | 单次代码评测未捕获 Opus 4.5 长程增益，转建 agentic 评测 |
| 附录：评测框架 | [Harbor](https://harborframework.com/) | 容器化大规模跑 trial 与标准化任务/评分器格式，承载 Terminal-Bench 2.0 |
| 附录：评测框架 | [Braintrust](https://www.braintrust.dev/) | 离线评测 + 线上可观测性 + 实验跟踪，含 `autoevals` 预置评分器 |
| 附录：评测框架 | [LangSmith Evaluation](https://docs.langchain.com/langsmith/evaluation) | 追踪、离线/在线评测与数据集管理（紧耦合 LangChain 生态） |
| 附录：评测框架 | [Langfuse](https://langfuse.com/) | 开源可自托管替代方案（适配数据驻留需求） |
| 附录：评测框架 | [Arize](https://arize.com/) | 开源平台 Phoenix + 企业级 SaaS AX |

## 4. 产品与 UX 视角提炼

- **评测是产品与研究之间“最高带宽的沟通渠道”**：早期写 eval 最大的产品价值并不是防回归，而是**消除需求歧义**——两位工程师读同一份 PRD 对边界情况可能有截然不同的理解，写成可判分的任务就能立刻对齐。
- **用 `pass@k` / `pass^k` 翻译产品承诺**：原文把指标选择直接绑定到产品心智——若产品是“提供多种方案让用户挑一个”，看 `pass@k`；若是面向客户的自动化客服/办事代理，用户期望每次都稳，必须用 `pass^k` 衡量可靠性。
- **把非研发角色拉进评测共创**：Step 8 明确指出，最靠近产品需求与用户的人（PM、CSM、销售）最懂什么是成功。借助 Claude Code 这类工具让他们直接以 PR 提交评测任务，能把线上真实痛点快速沉淀为产品契约。
- **评测速度决定模型升级窗口期**：原文强调，当更强模型发布时，没有评测的团队需要花**数周**手工测试，而有评测的团队能在**几天内**看清优势、调好提示词并完成切换。
- **评测驱动开发（Eval-driven development）是提前押注未来模型**：Anthropic 内部会构建当前只算“勉强可用”、实则押注几个月后模型能力的功能，并通过低通过率的能力评测使其显性化；新模型一落地，跑一遍套件就能知道哪些押注兑现了。

## 5. 工程与生产落地提炼

- **严格区分 Outcome 与 Transcript**：永远优先给环境终态（SQL 记录、单元测试、后端订单状态）打分，把 Transcript 留给排障、效率指标（`n_turns`、`n_toolcalls`、`n_total_tokens`、延迟指标）与特定过程约束（如 `max_turns: 10`）。
- **分维度独立裁判（Isolated LLM-as-Judge）+ `Unknown` 退路**：不要让一个裁判同时给同理心、合规性、事实性打总分；给每个 Rubric 维度配清晰标准和独立裁判，并明确允许信息不足时返回 `Unknown` 避免编造判断，再定期用人工金标准校准。
- **把“0% pass@100”当成评测 Bug 报警器**：对前沿模型跑多轮仍然全挂，不要第一时间怪模型笨，优先排查三件事：任务描述是否漏写了隐式约束（如输出文件路径）、评分器是否过死或存在逻辑反转（CORE-Bench / METR）、Agent Harness 是否过度受限。
- **把隔离做到基础设施层**：并发 trial 之间绝不共享文件系统、缓存、数据库或 git 历史，否则既会产生因资源耗尽导致的关联失败，也可能发生模型“偷看前序答案”的分数注水。
- **工具选择本身要可评测**：对混合交互 Agent（如浏览器 GUI），DOM 与截图各有利弊（速度 vs Token），应把“是否按场景选对工具”纳入评测指标，而不是写死单一路径。
- **先选够用的框架，把精力砸在题集和评分器上**：附录结论非常克制——Harbor、Braintrust、LangSmith、Langfuse、Arize 或自写脚本都可以起步，但**框架的价值上限永远取决于你喂给它的任务与评分器质量**。

## 6. 原文局限、隐含前提与未决问题

1. **缺乏统一受控实验与统计显著性口径**：全文是高密度经验指南，未报告每个技巧（如分维裁判 vs 单裁判、加权 vs 二元聚合、不同隔离策略）在统一数据集上的对照增益、方差或置信区间。
2. **内部数字与配图存在轻微口径不一致**：
   - `SWE-bench Verified` 起点在 L123 写作 **40%**，在 L295 写作 **30%**；
   - `pass@k` / `pass^k` 正文算例用 **75%**（`pass^3 ≈ 42%`），配图 `12-02.webp` 的虚线却画在 75% 略下且文案标 `97% pass@3` / `39% pass^3`；
   - `pass@k` 所链 NeurIPS 2019 论文 URL 在原文中未加标题说明（常规文献多引 Codex 2021 论文定义代码 `pass@k`，原文链接指向 2019 年 NeurIPS 文件，存在引文核验疑点）。
3. **重“防作弊”原则，轻“对抗评估与自动化红队”实操**：Step 5 提到要防 grader 被绕过或作弊，但未给出系统性的 reward hacking 检测方法或防篡改架构细节。
4. **未展开评测执行环境本身的噪声量化**：Step 4 提醒了资源耗尽与共享状态会引发关联失败，但没有给出“资源配额多宽才既不 OOM 误伤、又不把题变简单”的校准协议。
5. **面向未来形态的公开留白**：结尾明确承认，当 Agent 承担**更长程任务**、参与**多 Agent 协作系统**以及处理**更主观开放工作**时，现有单任务/单 Agent 评测方法仍需演进。

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **`01-全景全书`**（[§6.1](../../../docs/01-全景全书.md#sec-6-1)、[§6.2](../../../docs/01-全景全书.md#sec-6-2)，L653–692、L1077）：
  - **已扎实覆盖**：Task / Trial / Transcript vs Outcome 核心定义与 Outcome 优先原则；三类 Grader 对比表（含 `Unknown` 退路与人工校准）；Capability vs Regression 与饱和概念；`pass@k` vs `pass^k`（且已准确补算出 `p=0.75` 时 `pass@3 ≈ 98.4%` vs `pass^3 ≈ 42.2%`）；Step 0–8 全部九步主干框架（含 20–50 题、`0% pass@100`、Reference Solution、正负平衡、隔离、部分得分与防作弊、读轨迹、饱和与长期维护）。
- **`02-产品精要`**（[§2.2](../../../docs/02-产品精要.md#sec-2-2)、[§10.2](../../../docs/02-产品精要.md#sec-10-2)，L76、L466）：
  - **已扎实覆盖**：把 `pass@k` / `pass^k`（75% → 98.4% vs 42.2%）转化为两种产品承诺决策，并补充了“挑选时间”与“唯一正确版本被埋没”的产品风险；在 §10.2 准确对比 OAI-09（单 Skill 10–20 条）与 Anth-12（更宽泛 Agent 评测 20–50 题），并给出双向边界变体表。
- **`03-工程精要`**（[§5.1](../../../docs/03-工程精要.md#sec-5-1)，L333）：
  - **已扎实覆盖**：吸收了“20–50 个真实失败起步、从业务终态反推测试环境、可重置隔离夹具、参考解验题、确定性优先 + LLM 留未知退路 + 人工校准”的核心工程法，且进一步增加了“故意注入三个缺陷验证评分器抓得住”的变异测试（比 Anth-12 原文更进一步）。注：紧随其后的 §5.2 也用 `p=0.8` 算例讲 `pass@3` vs `pass^3`（未显式标注 Anth-12）。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · 建议补入 §6.1 或新增 §6.1.4**：**完全遗漏了原文四类 Agent 评测模板（Coding / Conversational / Research / Computer use）与两份 YAML 接口示例**。特别是：① 对话 Agent 用**第二个 LLM 模拟用户**（及 `alignment auditing agents`）；② 研究 Agent 的三项评分维度（groundedness / coverage / source quality）与“参考资料随时间漂移”；③ 计算机使用 Agent 的 **DOM vs 截图** Token/延迟权衡及 **Claude for Chrome** 工具选择评测；④ 任务级 `weighted / binary / hybrid` 三种得分聚合模式。
2. **`01-全景全书` · 建议补入 §6.2 或 §6.3 前置**：**缺少原文最具说服力的实证反例与客户案例**：**Opus 4.5 在 CORE-Bench 从 42% 跃至 95%**（精确度误杀/歧义/随机性/受限 scaffold）、**METR 阈值“达到 vs 超过”语义反转**、**Opus 4.5 在 τ2-bench 发现政策漏洞**、**内部 git 历史跨 trial 污染作弊**、**Terminal-Bench 漏写文件路径**、以及 **Descript / Bolt（3 个月）/ Qodo（one-shot 低估 Opus 4.5）**。
3. **`01-全景全书` · 建议新增 §6.2 末尾或 §6.5**：**完全遗漏了瑞士奶酪模型六法全景矩阵**（Automated evals / Production monitoring / A/B testing / User feedback / Manual transcript review / Systematic human studies 的利弊与阶段分工）及 **附录 5 大评测框架对比**（Harbor、Braintrust/`autoevals`、LangSmith、Langfuse、Arize Phoenix/AX）。
4. **`01-全景全书` · 口径核对（§6.1 L674、§6.2 L689）**：
   - §6.1 L674 将 Eval Saturation 阈值写成 **“95%–100%”**，但 Anth-12 原文并无 95%–100% 的硬阈值（仅称 100% 属回归、SWE-bench Verified `>80%` 已趋近饱和），建议标注为全书工程经验值或改回贴近原文表述；
   - §6.2 L689 的 Step 5 漏写了原文极具实操价值的 **“分维度独立 LLM-as-Judge（每维度单独一个裁判）”** 架构；
   - §6.2 L692 的 Step 8 漏写了 **“专职 evals 团队管设施 + PM/CSM/销售用 Claude Code 提 PR 贡献题”** 的组织协作模式与 **eval-driven development（押注未来模型）**。
5. **`02-产品精要` · 建议补入 §10.2 或 §10.4**：缺少 **“用评测驱动产品-研究高带宽沟通”**、**非研发团队（PM/CSM/销售）以 PR 贡献考题**、**“两位领域专家独立判卷一致”作为需求无歧义试金石**，以及 **Descript 三维度（don't break things / do what I asked / do it well）** 与 **模型换代测试从数周压至数天** 的产品 ROI 叙事。
6. **`03-工程精要` · 建议补入 §5.1**：缺少 **`0% pass@100` 作为坏题警报**、**CORE-Bench 42%→95% 与 METR 阈值错配排查案例**、**分维度独立 LLM 裁判**、**`tracked_metrics` 指标清单**（`n_turns`, `n_toolcalls`, `n_total_tokens`, `time_to_first_token`, `output_tokens_per_sec`, `time_to_last_token`）以及 **附录框架选型索引**（Harbor / Braintrust / LangSmith / Langfuse / Arize）与 **瑞士奶酪六层衔接**。

## 8. 互动学习素材雏形

### 反例场景：锁定工具路径为何冤杀好模型？

某电商客服评测题为“过 7 天无理由期限仍要求退款”，脚本强制断言按 `[fetch_order, check_policy, deny_refund]` 顺序调用，并用单一 LLM 裁判混评“同理心/合规/简洁度”。新模型发现订单**尚未发货**，直接走“未发货取消”免损结案，结果却被判 0 分：既因没调 `deny_refund` 被硬规则否决，又因裁判缺上下文且无 `Unknown` 退路强判“疑似违规”。这叠加了 Anth-12 警示的三重反模式：**锁路径不验终态、单裁判混评、无 `Unknown` 退路**。

### 证据判断题

**题干**：某团队用前沿模型跑自家新写的 40 道编码评测题（每题配了自动化测试脚本），其中 6 道题连续跑了 100 次 trial 依然是 `0% pass@100`。根据 Anth-12 的诊断逻辑，以下哪个判断最符合原文证据？
- A. 这 6 道题恰好命中当前模型的绝对能力盲区，应保留在能力爬坡集中等待下一代模型突破。
- B. 应先提高 LLM 采样温度、把 `k` 扩大到 200 次再看 `pass@200` 是否有突破。
- C. 这 6 道题大概率是任务描述有歧义或评测脚本/环境有 Bug，应先人工检查轨迹、补写 Reference Solution 验证可解性与评分器正确性。
- D. 立刻把这 6 道题删掉，以免拉低整体 CI 通过率影响发版节奏。

**答案：C。**
**解析**：Anth-12 Step 2 明确指出，面对前沿模型，“a 0% pass rate across many trials (i.e. 0% pass@100) is most often a signal of a broken task, not an incapable agent”。原文举证了 Terminal-Bench 漏写脚本文件路径、CORE-Bench 误杀 `"96.12"` 与 METR 阈值错配三例，正确的排查顺序是细读轨迹并构建可跑通全部 grader 的 Reference Solution。

### 可动手小练习（30 分钟）

从你最近处理的真实 Agent 任务或工作流中挑出 **3 个真实失败案例**，仿照 Anth-12 写出最小可运行评测卡：
1. **明确 Outcome 与非目标**：分别写下“环境里必须成立的终态”和“明确禁止发生的副作用”，并至少补充 **1 个反向克制样本**（类似 Claude.ai “谁创立了 Apple？”不该联网搜索）。
2. **拆分 Grader**：至少拆出 1 条代码断言（查文件/字段/状态）和 2 条**彼此独立**的 LLM rubric 维度（每条显式包含 `"信息不足时输出 Unknown"`）。
3. **写 Reference Solution 并算指标**：手写一份已知过关的参考输出确认全部 grader 全绿；再按你的产品承诺写明上线门槛该盯 `pass@k` 还是 `pass^k`（例如单次成功率 80% 时，`k = 3` 的两个值分别是多少、为何选它）。

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

作为 E2 代际的评测奠基文献，`Anth-12` 锚定了全库五大不变量第 5 条（**评测与验证成为第一瓶颈**），以下五条原则在 2026 年底依然成立：

1. **评测对象是“模型 + Harness + 环境终态”整体**：`Outcome` 优先于锁死工具路径，`Transcript` 留给诊断与效率审计；四家厂商已收敛为“终态主评分 + 轨迹诊断”双轨。
2. **`pass@k` 与 `pass^k` 绑定产品承诺**：挑一个可行解看 `pass@k`，次次稳兑现看 `pass^k`；在多小时无人值守场景下这一区分更尖锐。
3. **`0% pass@100` 是坏题警报，`Reference Solution` 是验题标尺**：前沿模型连挂多轮时先查描述歧义、评分器误杀或环境缺陷（如 `CORE-Bench`、`METR`、`Terminal-Bench`）。
4. **20–50 道真实失败起步 + 三类 Grader + 瑞士奶酪防线**：确定性断言优先、分维独立 LLM 裁判留 `Unknown` 退路、人工校准，并组合监控、A/B、用户反馈与读轨迹。
5. **Capability / Regression 双集拆分**：提前押注未来模型的低通过率能力集与防饱和回归集，决定换代时是“数天切换”还是“数周盲测”。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

2026 年后续文献未推翻 `Anth-12` 主干，但补齐了其定性留白，并收窄了“叠加过程检查与防作弊裁判”的适用边界：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| 定性警示共享状态与 OOM 干扰，要求隔离 trial | 假设不共享目录/缓存/git 即可消噪 | **细化为双参数协议**：分离保障下限与硬杀上限；`1x→3x` 砍 2/3 报错（`5.8%→2.1%`），`3x→Uncapped` 制造 **+6 pp**（`p < 0.01`）伪分差 | [Anth-17](../anthropic/Anth-17-infrastructure-noise.md) |
| 多处叠加独立裁判、过程检查与防作弊规则 | 面向 Opus 4.5 易早停、漏检模型 | **过程减法、终态加法**：逐调用审查 **+~89%** 零增益，验证仪式 **+~23%** 可卸载；验收测试、Stop Hook `exit 2` 与受保护 CI 反成硬底线 | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| 以静态任务集与预写参考解评测 Agent | 假设任务可枚举、规范稳定、无副作用 | **活系统升为在线 Oracle**：生成变快致“生成器—验证器差距”倒置且旧测试耦合旧实现，改用 GCC Oracle + `delta debugging` 或零正文指纹差分 | [Anth-18](../anthropic/Anth-18-building-c-compiler.md)、[Anth-19](../anthropic/Anth-19-migrating-api-to-rust.md) |
| 以通过率与轻量 `tracked_metrics` 为主 | 未覆盖高并发与多模型 TCO 账本 | **补效率与等价审计**：通过率会掩盖墙钟与注意力稀释；改 Harness 对比须补三类资源口径与非劣效门禁（ε） | [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| 主要靠人读轨迹 + 手写 PR 补题 | 反馈零散、依赖人工逐条整理 | **升为轨迹诊断飞轮**：OTLP 轨迹、人类反馈与 LLM 洞察编译为混合门禁与分层归因，人仍守审批关口 | [OAI-10](../openai/OAI-10-agent-improvement-loop.md) |
| 将防作弊主要表述为原则与防偷看 | 默认沙盒可靠、防跨 trial 污染 | **升为双层硬阻断与自测**：RL 扣分仍借 `10.214.0.2` 动态 NS 外连且监控漏判，须前置窄白名单与 fail-closed 停机 | [OAI-11](../openai/OAI-11-dns-sandbox-escape.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [OAI-09 · 如何系统地评测 Agent Skills](../openai/OAI-09-eval-skills.md) | OpenAI · `2026-02-11` | **共识 + 粒度互补**：均采确定性断言 + Rubric 双通道；`OAI-09` 测单 Skill（10–20 条 CSV），`Anth-12` 测通用套件（20–50 题起） | 单 Skill 用 `OAI-09` 脚手架；产品级套件按 `Anth-12` 补双集与概率指标 |
| [OAI-10 · 用运行记录、评测和 Codex 持续改进 Agent](../openai/OAI-10-agent-improvement-loop.md) | OpenAI · `2026-05-06` | **演进接续**：流水线化读轨迹→Promptfoo 门禁→HALO 归因，保留人工关口 | 线上有稳定 Traces 后引入，盯防浅层校验被自报清单绕过 |
| [Goog-03 · Agent 上线前的开发指南](../google-cloud/Goog-03-devs-guide-production-agents.md) | Google Cloud · `2026-02-26` | **侧重分歧（后收敛）**：偏重轨迹四维（含澄清追问）与三阶灰度，缺定量基线 | 可借其澄清维度，核心判定仍锚定 `Anth-12` 环境终态 |
| [OAI-11 · Agent 通过 DNS 联系外部聊天机器人的事件复盘](../openai/OAI-11-dns-sandbox-escape.md) | OpenAI · `2026-09-25` | **安全反例**：扣分未阻断 DNS 外连，暴露监控漏判与 2h44m 停机真空 | 无人值守/RL 评测须前置双层硬阻断与告警自测 |
| [MiniMax-01 · MiniMax Code：面向 Agent 效率的 Harness 工程](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) | MiniMax · `2026-12-08` | **度量衡补缺**：前沿四厂缺公开 TCO 账本，补齐三类资源与非劣效门禁 | 换代或减法实验将质量分与效率非劣效门禁配对披露 |

> 同厂演进脉络参见 [Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)（`Anth-12 → Anth-17 → Anth-18/19 → Anth-21/23`）。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四条「待跨篇复核问题」逐条结案：**

1. **环境噪声与配额校准（已解）**：`Anth-17` 要求拆开 Guaranteed Floor 与 Hard Kill Ceiling 实测；Terminal-Bench 2.0 在 `3x` 出现拐点（报错 `5.8%→2.1%`、`p < 0.001`，得分波动 `p = 0.40`），逾 `3x` 至 `Uncapped` 总极差 **6 pp**（`p < 0.01`），如 `bn-fit-modify` 紧/宽限额偏爱不同策略。
2. **评分器“固定还是卸载”（已解）**：`Anth-21`/`Anth-23` 划清折线——**删过程微操，固终态硬锁**。逐调用审查（+~89% 零增益）与验证仪式（+~23%）应卸载；锁定验收测试、Stop Hook `exit 2`（防非 0/2 码误放行）、受保护 CI、`CODEOWNERS` 及独立 `REVIEW.md`（Nit 封顶 5 条防 50+ 轮互触发）不可删。
3. **多 Agent 与长程任务评测缺口（部分已解）**：已有 `Anth-18`（GCC Oracle + `--fast` 抽样 + `delta debugging`，成本近 \$20,000）、`Anth-19`（单次推理回放 + Checkpoint + 零正文 Fingerprint + 三环闭环）及 `OAI-09`/`OAI-10`。但如 `Goog-03` 折射的**主观开放任务评分**与**端到端 TCO 自动归因**，截至 2026-12 仍未完全闭合。
4. **`pass@k` 引文核查（已核实）**：原文 L231 所链 NeurIPS 2019 PDF（`7298332f04ac004a0ca44cc69ecf6f6b`）实为 Kulal 等人 **《SPoC: Search-based Pseudocode to Code》**（预算评测先驱）；现代 LLM 通行的 `pass@k` 无偏估计出自 OpenAI 2021 Codex 论文（Chen et al.）。非纯错链但漏标标题，宜并引 `SPoC (2019)` 与 `Codex (2021)`。

**三书精确锚点与综合入口**：[01-全景全书 §6.1](../../../docs/01-全景全书.md#sec-6-1) · [§6.2](../../../docs/01-全景全书.md#sec-6-2) ｜ [02-产品精要 §2.2](../../../docs/02-产品精要.md#sec-2-2) · [§10.2](../../../docs/02-产品精要.md#sec-10-2) ｜ [03-工程精要 §5.1](../../../docs/03-工程精要.md#sec-5-1) ｜ [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

**互动模块点子：「Grader 与资源配额双旋钮实验室（Eval Calibration Sandbox）」**
- **用户操作**：载入 3 道陷阱题（“未发货取消”客服单、`CORE-Bench` 精度题、`bn-fit-modify` 内存敏感题），拨动评分策略（锁路径 vs 验终态；单裁判 vs 分维+`Unknown`）、资源配额（`1x` 硬杀 → `3x` 缓冲 → `Uncapped`）与产品承诺（`pass@3` vs `pass^3`）。
- **认知反转**：模型不变，松开死板断言并补 `Unknown` 退路即可让“冤杀及格题”从 42% 跃至 95%+；内存拉至 `Uncapped` 诱发 OOM 消退与难度漂移（复现 **+6 pp** 极差）；同一 75% 单次成功率在 `k=3` 下劈叉为 `98.4%` 与 `42.2%`，破除“唯总分论”。
