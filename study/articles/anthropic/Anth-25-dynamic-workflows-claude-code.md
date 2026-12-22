---
id: "Anth-25"
vendor: "Anthropic"
title_zh: "Claude Code 如何按任务生成工作流"
title_en: "A harness for every task: dynamic workflows in Claude Code"
published_at: "2026-06-02"
era: "E3 (2026.02–2026.06)"
kind: "engineering"
domains:
  - "D1-编排与控制流"
  - "D2-循环与上下文工程"
  - "D7-安全沙盒与授权遏制"
  - "D8-规模并发与无人值守"
official_url: "https://claude.dev/blog/a-harness-for-every-task-dynamic-workflows-in-claude-code/"
raw_path: "raw/anthropic/25-dynamic-workflows-claude-code.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-25 · Claude Code 如何按任务生成工作流

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | Claude Code 如何按任务生成工作流 |
| 英文原题 | A harness for every task: dynamic workflows in Claude Code |
| 厂商 / 作者 | Anthropic · Thariq Shihipar、Sid Bidasaria（Claude Code 技术团队成员） |
| 发布日期与代际 | 2026-06-02（文中称「上周」已发布动态工作流能力）· `E3 (2026.02–2026.06)` |
| 资料类型 | `engineering`（官方工程博客，含运行机制、设计模式、用例矩阵与使用提示） |
| 架构域 | `D1-编排与控制流`、`D2-循环与上下文工程`、`D7-安全沙盒与授权遏制`、`D8-规模并发与无人值守` |
| 官方原文外链 | https://claude.dev/blog/a-harness-for-every-task-dynamic-workflows-in-claude-code/ |
| 本地原文链接 | [原文](../../../raw/anthropic/25-dynamic-workflows-claude-code.md)（236 行 / 17,500 B，采集于 2026-12-19） |
| 本地附件 / 图表 | 无本地图片附件（`assets_count: 0`；原文网页含 8 张配图 `FIG A`–`FIG H`，本地存档仅保留文字图注） |
| 现行三书映射 | [01-全景全书 §1.3](../../../docs/01-全景全书.md#sec-1-3)（另命中第 76、1094 行）；[02-产品精要 §3.3](../../../docs/02-产品精要.md#sec-3-3)（第 136 行）；[03-工程精要 §4.2](../../../docs/03-工程精要.md#sec-4-2)（第 291 行） |

## 1. 30 秒导读与问题语境

默认版 Claude Code 提供的是一套面向常规编码的统一运行框架（harness）。它足以顺带处理许多「长得像写代码」的任务，但一旦任务进入长程推进、大规模并行、高度结构化或需要对抗性核验的区间，团队此前往往不得不**在 Claude Code 之上另行手工搭建专用 harness**——例如 Research、自动安全审查、agent teams 或 Code Review。

2026 年 6 月 2 日发布的这篇工程博客（作者 Thariq Shihipar 与 Sid Bidasaria）介绍了 Claude Code 前一周刚上线的 **Dynamic Workflows（动态工作流）**：不再由开发者提前用 Claude Agent SDK 或 `claude -p` 写死一套兼顾所有边缘情况的通用静态编排脚本，而是让模型（文中明确点名 **Claude Opus 4.8**）**按当前任务临时编写一段 JavaScript 工作流脚本**，现场生成、编排并运行只服务于这一件事的多 Agent harness。

一句话概括其核心主张：**当任务需要独立上下文、对抗单窗口退化，却不值得长期维护专用流水线时，把「编写编排脚本」本身交给模型**。作者也反复提醒：动态工作流通常消耗显著更多的 Token，最佳实践仍在演进中，主要适合复杂、高价值任务而非日常编码。

开篇 8 个示例提示词（Example Prompts）直接划出了作者眼中的典型边界：
1. **偶发竞态复现**：1/50 概率失败的测试，建立竞争性假设直到一条存活；
2. **跨会话挖掘**：回看最近 50 次会话的反复纠正，提炼为 `CLAUDE.md` 规则；
3. **Slack 故障考古**：排查 `#incidents` 半年记录，找无人建单的重复根因；
4. **多视角商业计划拆解**：由投资人、客户、竞争对手视角各自攻击方案；
5. **批量简历筛选**：先用 `AskUserQuestion` 访谈 rubric，再排 80 份简历并复核前 10 名；
6. **命名锦标赛**：头脑风暴 CLI 名称并淘汰赛选前 3 名；
7. **全库模型重命名**：全局把 `User` 改为 `Account`；
8. **博文事实核查**：逐条对照代码库核实技术论断。

## 2. 原文核心架构与机制拆解

### 2.1 运行时基元与执行生命周期

根据原文 `HOW DYNAMIC WORKFLOWS WORK` 一节及 `FIG A` 图注，动态工作流的底层载体是一份由模型现场生成的 **JavaScript 文件**，由运行时赋予以下最小能力集：

- **三项编排原语（`FIG A`）**：
  - `agent()`：派生单个子 Agent（subagent），拥有独立上下文窗口与聚焦目标；
  - `parallel()`：并发组合多个子 Agent 执行；
  - `pipeline()`：按阶段串联组合子 Agent 执行。
- **标准 JavaScript 数据处理能力**：脚本可直接使用 `JSON`、`Math`、`Array` 等标准 JS 内置函数在模型之外做确定性数据清洗、汇总与状态维护（例如在排序任务中由确定性循环持有锦标赛对阵表，而不让所有条目同时占满单个上下文）。
- **单子 Agent 级资源与隔离控制**：脚本可以按子任务决定**使用的模型档位**（intelligence level，例如让分类器先侦察复杂度再路由到 Sonnet 或 Opus），以及**是否为该子 Agent 分配独立的 git worktree**（isolation）。
- **中断恢复（Resumability）**：若工作流因用户操作或退出终端而中断，恢复会话（resuming the session）即可从中断处继续执行，不必全盘重来。
- **控制入口与预算约束**：用户既可以直接用自然语言要求生成工作流，也可以通过触发词 **`ultracode`** 确保 Claude Code 创建工作流；还可配合 `/goal`（设定硬完成条件）、`/loop`（按固定间隔重复运行）以及显式 Token 预算提示（如「use 10k tokens」）约束运行范围。
- **沉淀与复用机制（`FIG H`）**：在动态工作流面板中按 `s` 键即可保存本次运行结果，提交至 `~/.claude/workflows`，或将 JS 工作流文件放进 Skill 目录并在 `SKILL.md` 中引用——作者特别建议将 Skill 里的工作流提示为「模板（template）」而非必须一字不差照跑的脚本，以保留动态适配弹性。

```mermaid
flowchart TD
    U["用户任务输入 / 触发词 ultracode"] --> Opt["可选控制项: AskUserQuestion 标准访谈 / Token 预算 / /goal 与 /loop"]
    Opt --> Gen["主模型 (文中提及 Claude Opus 4.8) 现场编写 JS 工作流脚本"]
    Gen --> JS["动态工作流运行时: agent() / parallel() / pipeline() + JSON / Math / Array"]
    JS --> S1["子 Agent A (独立上下文 + 指定模型档位 + 可选 git worktree)"]
    JS --> S2["子 Agent B (独立上下文 + 指定模型档位 + 可选 git worktree)"]
    JS --> S3["子 Agent C (独立上下文 + 审查/反证/隔离读者角色)"]
    S1 --> Gate["确定性汇总/屏障/锦标赛状态/可疑点过滤"]
    S2 --> Gate
    S3 --> Gate
    Gate --> Int{"是否中断?"}
    Int -- "是 (用户中断/退出终端)" --> Res["恢复会话: 从断点续跑"]
    Res --> JS
    Int -- "否 (满足停止条件/预算上限)" --> Out["输出最终结果"]
    Out --> Save["面板按 s 保存至 ~/.claude/workflows 或封装为 Skill (模板化)"]
```

### 2.2 为什么单上下文默认 Harness 会失效（三类具名失效模式）

原文 `WHY DYNAMIC WORKFLOWS` 一节明确指出：在默认 harness 中，规划（plan）与执行（execute）被迫共用同一个上下文窗口；任务一旦变长或变复杂，模型会逐渐陷入三类具体失效模式：

| 失效模式 | 原文定义与机制 | 原文具体例子 | 动态工作流如何结构化缓解 |
|---|---|---|---|
| **Agentic laziness（代理惰性）** | 在复杂的多部件任务中，未完成全部条目就提前停下并宣布「已完成」 | 安全审查中只处理了 50 项里的 35 项就收尾 | 将大任务拆成独立子项并行/逐项派发给拥有独立上下文与清晰目标的子 Agent，并由确定性屏障或循环追踪完成度 |
| **Self-preferential bias（自我偏好偏误）** | 模型倾向于偏爱自己生成的结论或发现，尤其在被要求按评分标准自我验证或排障时 | 单窗口调试时锚定在第一个猜测，不愿证伪自己 | 引入独立上下文的对抗性验证者（adversarial verifier）或基于互不重叠证据（日志/文件/数据）并行生成竞争性假设 |
| **Goal drift（目标漂移）** | 多轮对话与上下文压缩（compaction）是有损摘要过程，边缘条件或「不要做 X」类约束会随轮次逐渐丢失 | 经过多次压缩后遗漏原始需求里的否定性约束与边界情况 | 每个子 Agent 只携带精简、隔离且聚焦的子目标，不背负不断膨胀压缩的历史包袱 |

### 2.3 动态工作流 vs 静态工作流

原文 `DYNAMIC VS STATIC WORKFLOWS`（配 `FIG B`）的对比口径非常克制且聚焦：
- **静态工作流（Static workflows）**：过去工程师使用 Claude Agent SDK 或 `claude -p` 手工编排多个 Claude Code 实例。为了覆盖所有边缘情况，静态流程不得不写得更加通用（generic），对每个问题都跑同一套步骤。
- **动态工作流（Dynamic workflows）**：随着 Claude Opus 4.8 具备足够的能力，模型可以直接针对眼前这一个具体问题现场定制专属 harness（shaped to the one in front of it），避免用「万金油步骤」迁就高度异质的任务。

### 2.4 六大可组合工作流模式（`FIG C`）

原文 `HELPFUL PATTERNS WHEN USING DYNAMIC WORKFLOWS` 列出 Claude 在构造工作流时会调用并相互组合的 **6 种基础模式**：

| 模式 | 原文机制 | 核心结构特性 |
|---|---|---|
| **1. Classify-and-act（先分类再行动）** | 用分类器 Agent 判断任务类型，再路由至不同 Agent 或行为；也可放在末端做分类决定输出形式 | 条件分流，可配合模型档位选择 |
| **2. Fan-out-and-synthesize（扇出并综合）** | 把任务拆成许多互不干扰的小步骤，各自在干净上下文中执行，最后在**屏障（barrier）**处等待全部子 Agent 返回并合并结构化输出 | 上下文隔离 + 确定性同步屏障，防止串味/交叉污染 |
| **3. Adversarial verification（对抗性验证）** | 为每个执行 Agent 配一个**独立派生的验证 Agent**，对照评分标准（rubric）或准则做对抗式复核 | 结构性切断自我偏好偏误 |
| **4. Generate-and-filter（生成并过滤）** | 先批量生成候选想法，再依据 rubric 或实际验证过滤、**去重**，只保留经过检验的最高质量结果 | 收敛发散产出，过滤重复与低质项 |
| **5. Tournament（锦标赛）** | 不拆分任务，而是让 `N` 个 Agent 用不同方法/提示词/模型**竞争同一任务**，由裁判 Agent **两两比较（pairwise）**晋级直至选出胜者 | 用相对比较替代绝对打分 |
| **6. Loop until done（循环直至完成）** | 面对工作量事先未知的任务，持续派生 Agent 循环推进，直到满足停止条件（如无新发现、日志无新报错），而非固定轮次 | 终止由真实发现/状态收敛驱动 |

### 2.5 十大应用场景与安全隔离模式（Quarantine）

原文 `USE CASES` 展示了上述 6 种模式在技术与非技术领域的 10 类落地方式，作者甚至评论「有时候在非技术工作上反而更有用」：

1. **Migrations and refactors（迁移与重构）**：引用 Bun 从 Zig 到 Rust 的重写案例及 Anthropic 百万行代码库 AI 迁移实践。做法是将改动拆分为调用点（callsites）、失败测试、模块等单元，**每个修复派生一个独立 git worktree 中的子 Agent**，再派对抗性审查 Agent 复核并合并。提示：若要最大化并行度，需告诫子 Agent **不要运行高资源占用命令**，防止打爆本机资源。
2. **Deep research（深度研究）**：Claude Code 内置的 `/deep-research` Skill 底层即采用动态工作流：扇出网页搜索 → 抓取来源 → 对抗性核实论断 → 综合生成带引用报告；同样可扩展至 Slack 状态报告或代码库机制调研。
3. **Deep verification（深度核查，`FIG D`）**：先由一个 Agent 抽出报告中的所有事实论断，再为**每条论断派生一个独立核查 Agent**，必要时在其后再挂一个**来源审计 Agent（source auditor）**检查来源本身是否高质量。
4. **Sorting（定性排序，`FIG E`）**：如按缺陷严重度排 1,000+ 条客服工单。单提示词塞入千行会质量退化且爆上下文；改用锦标赛（pairwise 比较比绝对打分更可靠）或并行分桶排序再归并。每次比较使用全新 Agent，确定性 JS 循环保存对阵表，上下文里只保留当前排位（running order）。
5. **Memory and rule adherence（记忆与规则遵循，`FIG F`）**：正向用法是针对 `CLAUDE.md` 中经常被漏掉的规则，**每条规则配一个干净上下文的校验 Agent**，再挂一个**怀疑论者（skeptic persona）子 Agent** 复审标记结果以压低误报（false positives）。反向用法是挖掘近期会话和代码评审评论里的反复纠正，并行聚类后做对抗性验证（「这条规则当时真能阻止一次真实错误吗？」），最后将幸存规则蒸馏回 `CLAUDE.md`。
6. **Root-cause investigation（根因排查）**：结构化防锚定——基于**互不重叠的证据来源**（例如分别查日志、文件、数据）各自派生 Agent 生成竞争性假设，再让验证者与反驳者面板（panel of verifiers and refuters）逐一拷问。同样适用于销售下滑分析、数据管道故障与事后复盘。
7. **Triaging at scale（大规模分诊，`FIG G`）**：针对客服队列、Bug 报告等人类处理不完的积压项，执行分类、与既有追踪项去重、自动尝试修复或升级人工。**核心安全模式为 Quarantine（隔离）**：让**接触不可信公开内容的阅读 Agent 没有任何高权限动作能力**，高权限操作仅交由只接收摘要的**执行 Agent（actor agent）**完成。还可配 `/loop` 持续运行。
8. **Exploration and taste（探索与审美判断）**：适合设计、命名等依赖品味与 rubric 的开放探索；让评审 Agent 按标准判定达标终止，或通过锦标赛排序筛选方案。
9. **Evals（轻量评测）**：在独立 worktree 中派生多个待测 Agent，再派生比较 Agent 对照 rubric 对输出打分/对比，例如评测并迭代自己写的 Skill。
10. **Model and intelligence routing（模型与智能路由）**：先用一个轻量侦察/分类 Agent 调研任务规模（如查看 `auth` 模块有多少文件、代码库形状如何），再依据预期复杂度将后续多轮工具调用路由给 **Sonnet 或 Opus**。

```mermaid
flowchart LR
    Ext["不可信外部输入 (工单/公开 Bug 报告/网页)"] --> R1["Reader Agent 1 (只读/零高权限)"]
    Ext --> R2["Reader Agent 2 (只读/零高权限)"]
    R1 -->|"仅传递结构化摘要"| A["Actor Agent (持有高权限操作能力)"]
    R2 -->|"仅传递结构化摘要"| A
    A --> Dedup["分类/去重核对"]
    Dedup --> Fix["尝试修复或执行受控动作"]
    Dedup --> Esc["不确定/高风险: 升级人工处理"]
```

### 2.6 反面清单：什么时候不要用动态工作流

原文专设 `WHEN NOT TO USE DYNAMIC WORKFLOWS` 一节明确刹车：
- **Token 成本显著更高**：动态工作流往往会消耗远高于单主循环的 Token，只适合能换回超额产出的场景。
- **普通编码任务无需堆评审团**：作者反问「它真的需要更多算力吗？绝大多数传统编码任务并不需要一个 5 人审查面板。」
- **多 Agent 协调成本必须被证明值得**：沿用 Anthropic 多 Agent 架构指南的原则——并行度与专业分工必须自己赚回其协调开销（earn their coordination cost）。

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：`Anth-25` 是一篇新功能发布与实践模式介绍的**工程博客，不包含正式的对照基准实验或量化评测表**。以下台账忠实列出文中出现的全部定量表述与具名工程案例，严禁将启发式示例误写为实测基准。

| 实验 / 案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 偶发测试竞态复现（示例提示词） | 约 `1 in 50` 概率失败的测试，用竞争假设排查 | 单上下文默认调试 | 无实测指标，仅作提示词示例 | `EXAMPLE PROMPTS`（第 44 行） | 示例性场景，未给出成功率或 Token 消耗 |
| 代理惰性示例 | `50` 项安全审查条目 | 单窗口默认 Claude Code | 示例称可能只完成 `35 / 50` 项即停下 | `WHY DYNAMIC WORKFLOWS`（第 78 行） | 定性机制举例，非统计实测均值 |
| 历史会话挖掘与批量简历筛选（示例） | 最近 `50` 个会话；`80` 份简历排前 `10` 名 | 未设对照 | 无实测结果 | `EXAMPLE PROMPTS`（第 46、52 行） | 说明典型任务量级，不构成基准成绩 |
| 千级定性排序（用例描述） | `1,000+` 行工单/条目按严重度定性排序 | 单次提示词塞入全部条目 | 定性报告单提示词会质量退化且放不下上下文；锦标赛法仅保留当前排位 | `Sorting` / `FIG E`（第 150–152 行） | 未公布准确率、调用次数或耗时对比 |
| Bun Zig → Rust 重写（外部案例引用） | 开源运行时 Bun 从 Zig 迁移至 Rust | 未提供 | 原文仅声明「使用 workflows 完成」，详情外链至 Jarred Sumner 帖子 | `Migrations and refactors`（第 132 行） | 二手引述外部 X 帖子，本文未披露模型、耗时、人工介入量或成本 |
| 百万行代码库 AI 迁移（外链案例） | Anthropic 百万行级代码库迁移 | 未提供 | 未在本文披露数据，引导跳转至专门博客 | `Migrations and refactors`（第 132 行） | 需另读外链原文验证，不能从本篇直接外推 |
| 显式 Token 预算示例 | 动态工作流成本上限设置 | 未设预算 | 示例提示为 `"use 10k tokens"` | `Token usage budgets`（第 220 行） | 仅说明支持提示级预算约束，未说明硬截断精度或超支容忍度 |
| 过度审查反例提示 | 传统日常编码任务 | 单主循环默认 Claude Code | 定性提醒通常不需要 `5` 个审查者面板 | `WHEN NOT TO USE`（第 202 行） | 经验性警示，无量化 Token 对比倍数 |

### 3.2 原文图表与本地资产索引

本地归档目录 `raw/anthropic/` 中**无对应图片附件（`assets_count: 0`）**；原文网页含 8 张配图，本地 Markdown 存档保留了全部图注文本（`FIG A`–`FIG H`）：

| 图号 | 原文行号 | 原文图注核心内容 | 这张图回答什么问题 | 本地资产状态 |
|---|---|---|---|---|
| `FIG A` | 第 64 行 | 工作流脚本的三块积木：`agent()` 派生单个子 Agent，`parallel()` 与 `pipeline()` 组合多个 | 动态工作流的最小编排原语是什么 | 仅图注文本（无本地图片） |
| `FIG B` | 第 90 行 | 静态 harness 对每个问题跑相同步骤；动态工作流按眼前问题塑形 | 动态工作流与静态编排脚本的本质区别 | 仅图注文本（无本地图片） |
| `FIG C` | 第 100 行 | Claude 组合工作流时用到的六种基础模式 | 模型如何复用有限原语搭出多样流程 | 仅图注文本（无本地图片） |
| `FIG D` | 第 144 行 | 深度核查：每条事实论断配一个核查 Agent，后端可选配来源审计 Agent | 如何把长文事实核查结构化并提升证据质量 | 仅图注文本（无本地图片） |
| `FIG E` | 第 150 行 | 锦标赛排序：每次两两比较使用全新 Agent，无需单上下文装下全部 1,000 项 | 如何克服定性排序的上下文上限与打分漂移 | 仅图注文本（无本地图片） |
| `FIG F` | 第 156 行 | 逐条规则审查：每条规则配干净上下文校验者，再由怀疑论者过滤标记 | 如何在强化规则遵循的同时压低误报噪声 | 仅图注文本（无本地图片） |
| `FIG G` | 第 172 行 | Quarantine 再行动：读者 Agent 零权限接触不可信内容，执行者只看摘要 | 如何在规模化外部内容分诊中隔断提示注入危害 | 仅图注文本（无本地图片） |
| `FIG H` | 第 226 行 | 动态工作流面板——按 `s` 键将一次运行保存为可复用工作流 | 一次性的动态探索如何沉淀为个人/团队资产 | 仅图注文本（无本地图片） |

### 3.3 重要外部链接与延伸资源

原文正文共引用 **18 条外部链接**（不含本文自身 `official_url`）：

| # | 外链 URL | 链接文本 / 归属章节 | 在原文中的作用 |
|---|---|---|---|
| 1 | https://code.claude.com/docs/en/workflows | `dynamic workflows`（导言） | 动态工作流官方文档与完整 API 参考 |
| 2 | https://code.claude.com/docs/en/glossary#agentic-harness | `harness`（导言） | 术语表对 Agentic Harness 的定义 |
| 3 | https://claude.com/product/claude-code | `Claude Code`（导言） | 产品主页 |
| 4 | https://support.claude.com/en/articles/11088861-using-research-on-claude | `Research`（导言） | 曾需手工构建专用 harness 的代表功能之一 |
| 5 | https://support.claude.com/en/articles/11932705-automated-security-reviews-in-claude-code | `security analysis`（导言） | 曾需手工构建专用 harness 的自动安全审查 |
| 6 | https://code.claude.com/docs/en/agent-teams | `agent teams`（导言） | 曾需专用多 Agent 机制的功能文档 |
| 7 | https://code.claude.com/docs/en/code-review | `Code Review`（导言） | 曾需专用 harness 的代码审查功能文档 |
| 8 | https://code.claude.com/docs/en/sub-agents | `subagents`（运行机制） | 工作流所派生子 Agent 的官方文档 |
| 9 | https://www.anthropic.com/news/claude-opus-4-8 | `Claude Opus 4.8`（动态 vs 静态） | 点名支撑模型按任务自写 harness 的发布公告 |
| 10 | https://bun.com/ | `Bun`（迁移与重构） | 外部运行时项目主页 |
| 11 | https://x.com/jarredsumner/status/2060050578026189172 | `Jarred’s thread`（迁移与重构） | Bun 使用 workflows 完成 Zig→Rust 重写的一手线索 |
| 12 | https://claude.com/blog/ai-code-migration | `AI code migrations`（迁移与重构） | Anthropic 百万行代码库 AI 迁移博客 |
| 13 | https://claude.com/resources/articles/enterprise-guide-to-securing-coding-agents | `high-privilege actions`（大规模分诊） | 企业编码 Agent 安全指南（Quarantine 语境） |
| 14 | https://claude.dev/blog/automating-eval-design-and-hillclimbing/ | `evaluating and then refining a skill`（评测） | 自动化评测设计与迭代优化 Skill 博客 |
| 15 | https://claude.dev/blog/building-with-claude-sonnet-5-5/ | `route to Sonnet or Opus`（模型路由） | 结合 Sonnet/Opus 分级路由的官方参考 |
| 16 | https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them | `multi-agent vs single agent`（何时不用） | 判断多 Agent 协调开销是否值得的架构指南 |
| 17 | https://claude.com/resources/articles/getting-started-with-loops | `run at regular intervals`（`/goal` 与 `/loop`） | 定时/循环运行 Agent 的官方入门文章 |
| 18 | https://claude.com/blog/harnessing-claudes-intelligence | `harness design patterns`（结语） | 说明什么原本就应该放进 harness 的设计原则文章 |

## 4. 产品与 UX 视角提炼

从产品设计角度看，`Anth-25` 展示了一套**「渐进显性化」的多 Agent 编排交互模型**——用户不需要先学 DAG 编辑器或写 SDK 代码，就能按任务临时拉起多 Agent 协作：

1. **三档低门槛触发**：自然语言直接要求、触发词 `ultracode` 保证启动，以及 `"quick workflow"` 轻量快检。
2. **先对齐标准再扇出**：简历示例在并发前先调用 `AskUserQuestion` 访谈 rubric，避免整批白跑。
3. **可中断、可续跑**：退出终端或手动中断后，恢复会话即可断点续跑，缓解长任务焦虑。
4. **观测与沉淀闭环**：工作流面板（`FIG H`）按 `s` 可存至 `~/.claude/workflows` 或放入 Skill 目录；建议把 Skill 内脚本提示为「模板」以保留弹性。
5. **诚实预期管理**：兼顾非技术场景（命名、复盘、排序），同时警示高 Token 消耗、普通编码不必上 5 人评审团。
6. **风险隔离与升级出口**：大规模分诊中保留人工升级出口，并用 Quarantine 隔断不可信输入与高权限动作。

## 5. 工程与生产落地提炼

1. **「确定性 JS 胶水 + 隔离推理节点」**：把屏障同步、去重、锦标赛对阵表和收敛检查放进标准 JS（`JSON`、`Math`、`Array`），LLM 只做语义判断。
2. **结构化治理三类退化**：用分片独立上下文治 Agentic laziness，用独立对抗验证或异源假设 + 反驳面板治 Self-preferential bias，用精简子目标治 Goal drift。
3. **压低误报的 Skeptic 层**：逐条规则审查（`FIG F`）叠加 **skeptic persona** 过滤误报；反哺 `CLAUDE.md` 前也先对抗核验「该规则能否阻止真实错误」。
4. **并发与隔离双重约束**：代码修改子 Agent 分配独立 git worktree；大规模并行重构时**禁止运行高资源占用命令**以免打满本机资源；先用分类 Agent 侦察规模再路由 Sonnet / Opus。
5. **相对比较做大排序**：1,000+ 行主观排序优先用 `pairwise` 锦标赛或分桶归并，避免绝对打分退化。
6. **Privilege Quarantine**：处理公开队列/网页时剥离阅读 Agent 的高权限工具，执行端仅消费摘要。
7. **持续化与封顶**：周期性任务配 `/loop`、`/goal` 与显式预算（如 `"use 10k tokens"`）。

## 6. 原文局限、隐含前提与未决问题

1. **缺乏量化证据与成本披露**：全篇无动态工作流 vs 单主循环/静态脚本的定量对比，未给出 Token 放大倍数，也未说明 `"use 10k tokens"` 是软提示还是硬熔断。
2. **关键运行契约未展开**：未贴出真实 JS 工作流代码，未说明 `agent()`/`parallel()`/`pipeline()` 签名、超时重试、部分失败时的屏障降级、并发上限及断点持久化粒度。
3. **Quarantine 残余注入风险**：`FIG G` 隔离了阅读者权限，但投毒内容仍可能经由看似合法的摘要误导高权限执行者；原文未讨论摘要校验或二次确认门槛。
4. **模型门槛与模板漂移**：高度依赖 `Claude Opus 4.8`；较弱模型编写的 JS 脚本或无轮次上限的 `Loop until done` 存在失控风险。把 Skill 内工作流当作可改写模板虽灵活，却会削弱合规场景下的可重放性与审计确定性。
5. **外部大案未经本篇核验**：Bun Zig→Rust 重写与百万行迁移仅作外链引述，未披露拓扑、人工审核率、返工率及总算力账单。

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **[01-全景全书](../../../docs/01-全景全书.md)**：
  - 第 76 行在界定 Non-Agent / Workflow / Autonomous Agent 的控制流分水岭时并列引用了 `Anthropic（01、25）`。
  - [§1.3](../../../docs/01-全景全书.md#sec-1-3)（第 114–124 行）单辟小节引入 `Anth-25`，区分了固定工作流与动态工作流，并给出三条高价值模板抽象（Classify-and-Act、Goal + Independent Verifier、Bounded Parallelism with Merge Gates）。
  - 第 1094 行参考文献索引收录了 `Anth-25` 的本地链接与核心标签。
- **[02-产品精要](../../../docs/02-产品精要.md)**：
  - [§3.3](../../../docs/02-产品精要.md#sec-3-3)（第 136 行）抓住了一项重要产品原则：用户决定结果、成本上限与停止条件，系统依新增信息调步骤；且同意「按计划开始」不等于授权未来任意扩大来源、启用付费服务或联系他人。
- **[03-工程精要](../../../docs/03-工程精要.md)**：
  - [§4.2](../../../docs/03-工程精要.md#sec-4-2)（第 291 行）提到了面对未知规模任务时先读样本再动态生成分组与验证方法、外层控预算与终止条件的思路，并给出「重复稳定后固化为普通程序」的工程建议。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · §1.3（第 116–124 行）与索引表（第 1094 行）——口径改写过度且漏掉 4/6 原生模式**：
   - 现有正文将 `Anth-25` 归纳为三条模板，其中 `Goal + Independent Verifier` 实际把提示词技巧 `/goal` 与 `Adversarial verification` 混写成一条；同时索引表写「静态 DAG vs 动态工作流（`/goal`）」，而原文对比的是 **Claude Agent SDK / `claude -p` 编写的通用静态工作流** vs **Opus 4.8 按任务现场写的 JS 工作流**，并未用「静态 DAG」定义。
   - **缺失关键内容**：原文明确列出的六大可组合模式（尤其是 **`Generate-and-filter`**、**`Tournament` 锦标赛相对比较排序**、**`Loop until done`**、以及 `Fan-out-and-synthesize` 的**屏障语义**），以及支撑机制的 **JS 运行时三原语**（`agent()`、`parallel()`、`pipeline()` + `JSON`/`Math`/`Array`）与单窗口三类失效模式（`Agentic laziness`、`Self-preferential bias`、`Goal drift`）。
2. **`01-全景全书` · 索引表（第 1094 行）——跨章映射严重偏窄**：
   - 目前仅映射「第 1 章」，实际上 `Anth-25` 还直接提供：**第 2 章**（单窗口三类退化机制与独立上下文治本）、**第 4 章**（把工作流 JS 文件以「模板」形式封装进 `SKILL.md`）、**第 7 章**（`FIG G` **Quarantine 隔离模式**——零权限读者 vs 高权限执行者）、**第 8 章**（`/loop` 持续分诊、worktree 并行迁移禁止重型命令防打爆资源）。
3. **`01-全景全书` · §1.1（第 76 行）——混同二分法与混合中间层**：
   - 把 `Anth-25` 仅作为「代码决定 vs 模型决定」二分法的佐证略显粗糙；`Anth-25` 真正的架构增量在于**「由模型现场生成确定性 JS 编排代码」的混合层**。
4. **`02-产品精要` · §3.3（第 136 行）及第 4–5 章相关交互节——漏掉关键 UX 机制与预期管理**：
   - 现有文本只用一句话概括了结果/预算/停止条件。缺失：`ultracode` 与 `"quick workflow"` 的渐进触发体验、**批量扇出前用 `AskUserQuestion` 访谈 rubric**（简历案例）、中断后恢复会话续跑的安心感、**面板按 `s` 键保存为 `~/.claude/workflows` 或 Skill 的资产沉淀 UX**、以及作者明确警示的「高 Token 消耗、普通编码无需 5 人评审团」。
5. **`03-工程精要` · §4.2（第 291 行）——混入外推建议且漏掉关键生产工程细节**：
   - 现有文本「把每天重复生成的稳定分组固化为普通程序」属于**本书作者的合理工程外推**，并非 `Anth-25` 原话——原文主张的是保存可复用 JS 工作流并提示 Claude 把它当作「模板」而非逐字照跑脚本，二者存在张力，应在书中区分归属。
   - **缺失关键内容**：三类单窗口失效模式的工程成因、`Tournament` 锦标赛用 JS 循环外置状态做千级定性排序、`skeptic persona` 压低规则审查误报、每子 Agent 可选模型档位与 git worktree 隔离、并发重构时**禁跑高资源命令**、以及 **`Quarantine` 权限隔离拓扑**。

## 8. 互动学习素材雏形

- **反例场景（哪一步做错了？）**  
  某工程团队看到动态工作流很强大，立刻把所有日常 Bug 修复请求都挂上了 `ultracode`：每次收到「把按钮文案改成提交」或「修一个单行空指针」，主 Agent 都会先派生 5 个审查子 Agent 做对抗验证，再把结果交给一个怀疑论者过滤，最后跑两轮锦标赛挑出最佳提交信息。月底账单飙升且响应变慢，团队抱怨「动态工作流不实用」。**请问他们违背了 `Anth-25` 里的哪条核心判据？**  
  *要点提示*：违背了 `WHEN NOT TO USE DYNAMIC WORKFLOWS` 的核心原则——并行度与专业分工必须自己赚回协调成本与额外 Token；常规小任务不存在长窗口下的 Agentic laziness / Goal drift，根本不需要 5 人评审团。

- **证据判断题（含答案与解析）**  
  > 判断正误：根据 `Anth-25` 原文，在 `FIG G` 的大规模分诊（Triaging at scale）工作流中，只要让「阅读不可信内容的 Agent」和「高权限执行 Agent」分开，就已彻底解决了所有间接提示注入与误操作风险，并且原文提供了量化基准证明误操作率降至 0.5% 以下。
  - **答案**：**错误（False）**。
  - **解析**：有两个事实错误。① 原文**未提供任何量化基准或误操作率数字**（整篇为工程模式博客，无实验评测表）；② 虽然 `Quarantine` 阻止了阅读者 Agent 直接执行高权限动作，但执行者 Agent 仍依赖阅读者传回的摘要做决策，原文并未证明或宣称该模式能彻底阻断投毒摘要诱导的间接风险，也未给出摘要校验或二次授权机制。

- **可动手小练习（30 分钟）**  
  挑一个你自己的实际清单（例如 30 条待办需求、20 条历史 PR 评审意见或 15 篇文档草稿）：
  1. 先用单提示词直接要求 LLM「按严重度/价值从高到低排好序」，记录它的遗漏项与前后不一致处；
  2. 再对照 `Anth-25` 的模式，手写一份精简的编排伪代码或 JS 流程，至少包含 **1 个 `Generate-and-filter` 或 `Tournament` 两两比较步骤** + **1 个独立上下文的 `Adversarial verification` 检查步骤** + **显式停止条件/预算上限**；
  3. 对比两次结果在「最前 5 项的稳定性」「是否遗漏尾部条目」「额外增加的调用次数/成本」三项上的差异，判断这项任务是否值得动用动态工作流。

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

至 2026 年底，本篇的混合控制流核心——“确定性 JS 胶水持状态 + 隔离推理节点做判断”——仍属五大跨厂收敛不变量：

1. **状态与同步归代码，推理归模型**：用 `JSON`/`Math`/`Array` 托管屏障、去重与 `Tournament` 锦标赛状态，与 [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[OAI-06](../openai/OAI-06-codex-orchestration-symphony.md)、[DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) 控制流分层一致。
2. **独立窗口并行与对抗核验**：为互不干扰的分片分配独立 `git worktree` 与新上下文，命中 [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) 保留子 Agent 的三条判准，可结构性缓解 `Agentic laziness` 与自我偏好偏误。
3. **非对称模型路由**：先侦察规模再分派强弱模型档位，被 [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) 90/10 角色实验（强协调+轻量执行 `0.23×–0.45×`，反向 `1.08×`、`Q=0.654`）印证。
4. **先对齐标准 + 权限隔离直觉**：先用 `AskUserQuestion` 定 rubric 再扇出，以及 `Quarantine` 剥离读者高权限工具的方向仍成立。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

2026 年下半年实证与自我修正收窄了本篇（E3 工程模式博客）的适用边界：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **按任务现场编写 JS 工作流** | 依赖 `Opus 4.8`；任务异质且长程 | **收窄为按需高级工具**：`Anth-22` 警示常驻多 Agent 致传话失真与约 2× 延迟；`DS-19` 在 `v0.3.0-rc.3` 移除内核内置 JS `workflow`/`ralph` | [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md)、[DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) |
| **逐条规则审查 + 多人对抗面板** | 旧模型易漏规则、缺终态测试 | **强模型下退场**：`Anth-21` 测得验证仪式 `+~23%`、逐调用审查 `+~89%` 零增益；转向 Stop Hook / 受保护 CI / 独立 PR 评审 | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| **Skill 内 JS 当“模板”改写** | 探索与排序，容忍非确定性 | **生产审计须固化**：合规与批处理应固化代码/契约（如 `WORKFLOW.md`），仅探索阶段留弹性 | [Anth-06](../anthropic/Anth-06-advanced-tool-use.md)、[OAI-06](../openai/OAI-06-codex-orchestration-symphony.md) |
| **`FIG G` `Quarantine` 隔离** | 假定逻辑隔离即可防越权 | **不可单独兜底**：投毒摘要仍可诱导执行者，需叠加分类器、微虚拟机沙盒与离节点凭据换票 | [Anth-14](../anthropic/Anth-14-claude-code-auto-mode.md)、[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)、[Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md)、[OAI-11](../openai/OAI-11-dns-sandbox-escape.md) |
| **软预算提示（`"use 10k tokens"`）** | 未披露放大倍数与墙钟耗时 | **需补硬限与墙钟账本**：`Anth-21` 提示过小软倒计时诱发早停；`MiniMax-01` 示 PTC 省 Token 仍拖慢墙钟（`17.6→19.5 min`） | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [DS-19 · DSH 架构手册](../deepseek/DS-19-dsh-architecture-handbook.md) | DeepSeek, 2026-12-20 | **分歧/反例**：`v0.3.0-rc.3` 退役内置 JS `workflow`/`ralph`，退回插件调 `subagent` | 勿将脚本引擎焊死在内核；稳定流程放插件，一次性扇出再动态编排 |
| [OAI-06 · Symphony 调度](../openai/OAI-06-codex-orchestration-symphony.md) | OpenAI, 2026-04-06 | **互补**：固定 `WORKFLOW.md`（热重载+保旧）与 `linear_graphql` 隔秘钥 | 无人值守与审计用固定契约；异质探索用动态脚本 |
| [Goog-01 · Agent 设计模式](../google-cloud/Goog-01-choose-agentic-design-pattern.md) | Google Cloud, 2026-11-13 | **共识**：按自治度选型并配硬断路器（缺定量基准） | 立项先评估是否真需多 Agent；`Loop until done` 必设硬轮次上限 |
| [MiniMax-01 · 效率工程](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) | MiniMax, 2026-12-08 | **实证校准/反例**：PTC 未必省墙钟、共享会话 `K=3` 恶化至 `2.055×` | 并发走独立窗口而非共享会话；同步审 Token、墙钟与人工复核 |
| [Anth-22 · 折叠子 Agent](../anthropic/Anth-22-fold-subagents-into-main-loop.md) | Anthropic, 2026-10-22 | **厂内张力**：折回常驻部门代理，保留因上下文切分的临时实例 | 按上下文而非组织墙切分；定期清理冗余审查节点 |

> 厂内演进脉络见 [Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四条悬念终局解答：**
1. **动态工作流 vs 折叠 Subagents**：维度不同。`Anth-22` 反对按部门常驻并套中央编排器的多代理；`Anth-25` 主张任务内临时隔离窗口。两者在“3 条保留判准”处合拢——强模型下日常 5 人审查面板退场，仅留大分片并行、对抗核查与 `worktree` 迁移。
2. **「模板式复用」vs「固化确定性程序」**：分三层——探索用 `Anth-25` 模板改写；稳定批量工具编排用 `Anth-06`/`Anth-07` 沙箱脚本；生产守护调度用 `OAI-06` 固定 `WORKFLOW.md`。
3. **`Quarantine` 安全定位**：仅是逻辑层。`Anth-14`（`17% FNR`）、`Anth-15`（用户粘贴载荷 24/25 外泄及子代理信任提权）、`OAI-11`（DNS 隧道逃逸）表明，零权限读者必须叠加沙盒、离节点换票（如 `Goog-06` `virtio-vsock`）与摘要校验闸门。
4. **`ultracode` 回本门槛**：官方仍缺定量账本；结合 `MiniMax-01` 与 `Anth-23`，仅在具备可并行分片（百级工单/多模块重构）、高人工返工成本、90/10 强弱配对且有硬熔断时才划算。

**三书与综合落位：**
- **三书锚点**：[01-全景全书 · §1.3](../../../docs/01-全景全书.md#sec-1-3) ｜ [02-产品精要 · §3.3](../../../docs/02-产品精要.md#sec-3-3) ｜ [03-工程精要 · §4.2](../../../docs/03-工程精要.md#sec-4-2)
- **综合母稿**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

**互动模块 — 「编排器温度计：动态扇出值不值？」**：
- **用户操作**：调节*分片规模*（改文案→千条工单）、*可客观验证性*（无测试→CI/Oracle）、*模型代际*（旧→强），勾选“5 人面板 / Quarantine / 90/10 路由”，切换单主循环、动态 JS 与 `WORKFLOW.md`。
- **认知反转**：小任务+强模型挂 5 人面板，Token 与墙钟飙升而质量持平（复现 `Anth-21` `+~89%` 零增益）；弱协调+强执行反而比全强模型更贵（复现 `MiniMax-01` `1.08×`）；开启 `Quarantine` 注入测试，可见读者被拦但**投毒摘要仍诱发执行端误操作**。
