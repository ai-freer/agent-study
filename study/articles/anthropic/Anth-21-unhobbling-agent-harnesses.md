---
id: "Anth-21"
vendor: "Anthropic"
title_zh: "何时该给 Agent 的 Harness 做减法"
title_en: "Unhobbling agent harnesses"
published_at: "2026-12-08"
era: "E4 (2026.08–2026.12)"
kind: "engineering"
domains:
  - "D1-编排与控制流"
  - "D4-工具与技能接口"
  - "D5-长程框架与运行时"
  - "D9-效率与注意力经济学"
official_url: "https://claude.dev/blog/unhobbling-agent-harnesses/"
raw_path: "raw/anthropic/21-unhobbling-agent-harnesses.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-21 · 何时该给 Agent 的 Harness 做减法

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| **中文标题** | 何时该给 Agent 的 Harness 做减法 |
| **英文原题** | Unhobbling agent harnesses |
| **厂商** | Anthropic |
| **发布日期与代际** | 2026-12-08 · E4 (2026.08–2026.12) |
| **资料类型** | `engineering`（官方工程博客 / 审计指南） |
| **架构域** | `D1-编排与控制流`、`D4-工具与技能接口`、`D5-长程框架与运行时`、`D9-效率与注意力经济学` |
| **官方原文外链** | [claude.dev/blog/unhobbling-agent-harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/) |
| **本地原文链接** | [原文](../../../raw/anthropic/21-unhobbling-agent-harnesses.md)（17,128 B · 219 行 · 2026-12-19 采集） |
| **本地附件 / 图表** | 0 个本地图片附件；原文含 **FIG 1–10** 共 10 条图注（无位图） |
| **现行三书映射** | [01-全景全书](../../../docs/01-全景全书.md)（0.2、1.4、2.3、2.4、3.4、4.1、5.5、5.6、10.1、10.2） · [02-产品精要](../../../docs/02-产品精要.md)（11.1） · [03-工程精要](../../../docs/03-工程精要.md)（4.4） |

---

## 1. 30 秒导读与问题语境

原文开篇点出核心张力：**Agent Harness 必须在「增加结构（adding structure）」与「给 Claude 让路（getting out of Claude’s way）」之间取得平衡**。

过去工程团队修复 Agent 失败时，惯性做法是不断往 Harness 加结构——补“再检查一遍”、逐阶段加审查代理、写死流程与子代理角色、堆砌 `IMPORTANT`/`MUST`/`CRITICAL` 助推词，再设贴着旧模型开销校准的 Token 上限。这些规则曾解决真实短板；但随模型升级至 Opus 4.6、Opus 5、Fable 5/5.2 与 Opus 5.5，**恰当结构区间（goldilocks zone）随模型能力移动**，旧补丁反而推高成本、限制上限，甚至诱发提前停工或拒答。

全文浓缩为四点：① 归档 **3 大类 9 项反模式**；② 在 44 张模拟客服工单上量化了验证仪式（+~23%）、逐调用审查（+~89%）、强制委派（+~55%）、助推词（+~11%）与过小软预算倒计时（后段解决率 100%→41%）；③ 给出 **6 维平衡总则**；④ 发布 `claude-api` Skill 的 `prompt-audit` 与 `harness-audit` 命令，并提倡给无人值守 Harness 配问题上报工具以积累审计证据。

---

## 2. 原文核心架构与机制拆解

### 2.1 三类九大反模式全景

```mermaid
flowchart TD
    A["模型代际跃升 (Opus 4.5 -> 4.6 -> 5 -> 5.5 / Fable 5 -> 5.2)"] --> B["Goldilocks Zone 动态偏移 (FIG 1)"]
    B --> C["一、修补已消除短板"]
    B --> D["二、规定解题方式 (FIG 4)"]
    B --> E["三、扭曲资源信号 (FIG 7)"]

    C --> C1["1. 验证仪式"]
    C --> C2["2. 冗余审查步骤"]
    C --> C3["3. 推理脚手架"]

    D --> D1["4. 固定流程指引"]
    D --> D2["5. 窄工具"]
    D --> D3["6. 错误校准子代理"]

    E --> E1["7. 过小 Token 预算"]
    E --> E2["8. 缺少时间感"]
    E --> E3["9. 强调词助推器"]

    C1 & C2 & C3 & D1 & D2 & D3 & E1 & E2 & E3 --> F["减法审计 (claude-api skill)"]
    F --> F1["/doctor prompt-audit & /claude-api prompt-audit"]
    F --> F2["/claude-api harness-audit"]
    F --> F3["无人值守问题上报工具"]
```

### 2.2 第一类：修补模型已不再有的短板

1. **验证仪式（Verification rituals）**：早期模型未检查即宣称完成（[effective-harnesses](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)），故常加“double-check your work”。自 **Opus 5** 起模型会主动自查，官方文档建议移除此类指令（[opus-5#over-verification](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5#task-scope-and-over-verification)）。44 张模拟客服工单上，要求 **Opus 5.5** 在每次退款或升级后重查订单，导致平均每单成本 **+~23%**，性能无提升（FIG 2）。
2. **冗余审查步骤（Redundant review steps）**：早期长程不可靠，如 **Opus 4.5** 构建游戏制作器时在**每个构建阶段后**加 Evaluator（[harness-design](https://www.anthropic.com/engineering/harness-design-long-running-apps)）。**Opus 4.6** 起迁至**最终应用的一次性完成检查**，现可用 Claude Code [`/goal`](https://code.claude.com/docs/en/goal) 或 Managed Agents（beta）[dynamic workflows](https://platform.claude.com/docs/en/managed-agents/workflow-runs) 实现。客服基准中，逐一审查**每次工具调用**的评审模型令每单成本 **+~89%** 且零准确率改善（FIG 3）。
3. **推理脚手架（Reasoning scaffolds）**：内置思考前，Harness 常要求用 `<brainstorm>` 标签写思考或挂载专用 [`think` 工具](https://www.anthropic.com/engineering/claude-think-tool)。自 **Claude 4** 起，[交错思考（interleaved thinking）](https://platform.claude.com/docs/en/build-with-claude/extended-thinking) 原生支持工具间推理。到了 **Opus 5.5**（[prompting-opus-5-5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5)），要求写出内部推理**甚至可能导致请求被拒绝（declined）**。原文未给本项定量数据。

### 2.3 第二类：替模型规定解题方法

4. **固定流程指引（Fixed process guidance）**：早期常把步骤写死为固定 [workflow](https://www.anthropic.com/research/building-effective-agents) 或规则（如 Opus 4.5 游戏制作器拆 sprint；Claude Code 防删文件规则）。
   - **Claude Code**：面向 **Opus 5 / Fable 5** 移除 **>80% 系统提示词**，编码评测**无可见可测损失**。例：旧规则“默认避免注释”（对详尽 docstring 仓库反而错），改为匹配周边代码的 `comment density, naming, and idiom`，把判断权还给模型（[claude-5 context engineering](https://claude.dev/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models/)）。
   - **费马大定理（FLT）形式化证明**（FIG 5）：首轮多 Agent 丢失进度后引入 **Prove2Me** 编排平台，由近似 **Fable 5.1** 的内部研究模型完成证明；后续轮拆除 Prove2Me，改用 **git + 共享 SQL 数据库**（不告知用法），由早期 **Fable 5.2** 自组织 **1,000-agent 团队**（Lead 建表，众 Agent 写入[红]与读取[绿]）。在复用前轮部分证明的条件下，**完成更快且输出 Token 仅为 1/3**。
5. **窄工具（Narrow tools）**：窄工具曾帮弱模型找动作，但在强模型上会因作者预先限定能力范围而成为天花板（[seeing-like-an-agent](https://claude.dev/blog/seeing-like-an-agent/)）。FLT 后续轮用共享 SQL 数据库替代专用消息工具，Claude 自主建出 `announcements`、`assignments`、`notes`、`subtasks`、`finished work` 五类表（FIG 5）。
6. **错误校准的子代理（Mis-calibrated sub-agents）**：Claude 已能按需主动委派（[subagent-orchestration](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices#subagent-orchestration)）。多个企业部署中，**单 Agent + Skills** 常胜过预设专家子代理团队（[fold-subagents](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop)）。模拟客服中，**强制**将 fact-finding 委派给专项子代理（对照：可选不强制）使每单成本 **+~55%**——专项查一遍，主 Claude 往往又重查一遍（FIG 6）。

### 2.4 第三类：隐藏或扭曲资源信号

7. **过小的 Token 预算（Undersized token budgets）**：thinking 会放大输出 Token，在 **Opus 4.8 及更早 Opus** 上默认关闭，但在 **Opus 5.5 默认常开**（[migration-guide](https://platform.claude.com/docs/en/models/opus-5-5/migration-guide)）。在 12 张工单班次、**无硬性截断**仅显示倒计时的客服基准中，**6,000 Token** 让模型在倒计时偏低时主动停工、写下**无人接手的交接笔记**，跨 18 班的后 5 张工单仅解决 **37/90（41%）**；同样倒计时但 **40,000 Token** 则解决 **90/90（100%）**（FIG 8）。
8. **缺少时间感（No sense of time）**：只设 timeout 不给时钟，模型可能在超时前开启做不完的任务，或有余量时提前停下。**Opus 5.5** 看到已耗时后响应极灵敏（[time-signals](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5#time-signals-for-multi-agent-harnesses)），能借时间预算调整节奏并保持更多子代理并行。原文未给本项定量数据。
9. **强调词助推器（Boosters）**：`IMPORTANT`/`MUST`/`CRITICAL` 在旧模型上逼出投入，如今则是**未校准的次级努力信号**，应改用 **[`effort` 参数](https://platform.claude.com/docs/en/build-with-claude/effort)**。客服基准中加入“`be extra careful on every ticket`”，触发退款单额外查退款历史，每单成本 **+~11%**（FIG 9）。

### 2.5 六维总则与审计反馈闭环

```mermaid
sequenceDiagram
    participant Dev as 维护者
    participant Skill as claude-api skill
    participant Run as 线上 / 无人值守 Harness
    participant Agent as Claude
    participant Eval as 回归评测

    Run->>Agent: 目标/原因 + 真实时间与 Token 限制 + 通用工具 + 问题上报工具
    Agent-->>Run: 上报缺失文件 / 失效凭据 / 静默失败
    Run-->>Skill: 留存报告作为审计证据
    Dev->>Skill: /doctor prompt-audit · /claude-api prompt-audit · harness-audit
    Skill-->>Dev: 输出删改建议 (缺上报工具时建议补充)
    Dev->>Eval: 对比改前/改后 Score 与 Cost 后上线
```

| 维度 | 推荐做法 | 避免做法 |
|---|---|---|
| **Verification** | 对成品对照清晰标准检查；回传具体失败并限重试 | 冗余验证指令；中间阶段复核 |
| **Effort** | 用 `effort` 参数控投入；输出偏浅先调高 `effort` | 助推词（`IMPORTANT`/`MUST`/`CRITICAL`）；脚本化推理 |
| **Process guidance** | 写目标、**原因**、完成标准；保留规则写明适用时机与理由 | 除非顺序/完整性必须，否则不写死步骤；删过期规则 |
| **Tool design** | 简洁通用工具（shell / SQL）；保留守边界或实测有效的窄工具 | 重叠的单一用途工具 |
| **Multi-agent** | 说明何时值得委派；按所需上下文拆分 | 强制委派；照搬组织架构的固定角色 |
| **Resource signals & persistence** | 透传真实时间与 Token 上限；明说快结束或用足资源；防早停并**保留必需审批** | 过小预算限制（但保留**硬上限兜底**） |

**审计命令**（位于 [anthropics/skills · `claude-api`](https://github.com/anthropics/skills/tree/main/skills/claude-api)，持续随模型更新）：
```text
# Claude Code (审计 CLAUDE.md 与 skills)
$ claude update && claude
> /doctor prompt-audit

# Claude Platform 自定义 Harness (提示词/工具描述/skills 与 Harness 代码)
> /claude-api prompt-audit
> /claude-api harness-audit
```

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

| 实验 / 案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| **验证仪式** | 模拟客服基准 **44 张工单**，**Opus 5.5**；退款/升级后重查订单 | 无验证仪式基线 | 平均每单成本 **+~23%**，性能无提升 | FIG 2 | 人工注入单反模式；不可据此取消“回执丢失后核对终态” |
| **逐调用审查** | 同模拟客服基准；评审模型查**每次工具调用** | 无审查模型基线 | 平均每单成本 **+~89%**，准确率无改善 | FIG 3 | 针对 LLM 逐步审查，不等同于权限拦截或确定性测试 |
| **推理脚手架** | **无定量实验** | `<brainstorm>` / `think` 工具 | **Opus 5.5** 要求写出推理**可能拒答** | `Reasoning scaffolds` | 无拒答率或触发句式统计 |
| **Claude Code 减提示词** | 编码评测；**Opus 5 / Fable 5** | 精简前系统提示词 | 移除 **>80%**，无可见可测损失 | `Fixed process guidance` | 未公开评测集、样本量与安全长尾回归 |
| **FLT 形式化证明** | 费马大定理，**1,000-agent 团队** | **Prove2Me** + ~**Fable 5.1** | **Git + SQL** + 早期 **Fable 5.2**；更快且输出 Token 为 **1/3** | FIG 5 | **双重混杂**：复用前轮部分证明 + 模型升级；非干净因果消融 |
| **强制委派子代理** | 模拟客服基准；强制 fact-finding 委派 | 子代理可用但不强制 | 平均每单成本 **+~55%**（主代理常重查） | FIG 6 | 未报告准确率与延迟变化 |
| **过小 Token 软预算** | **18 班 × 12 工单**，统计后 5 张（分母 **90 张**）；无硬截断 | **40,000 Token** 倒计时 | **6,000 Token** 仅解 **37/90（41%）** vs **90/90（100%）** | FIG 8 | 仅测偏小软倒计时心理早停，未测完全隐藏预算 |
| **缺少时间感** | **无定量实验** | 无 elapsed time 时钟 | **Opus 5.5** 响应灵敏，利于并行节奏调度 | `No sense of time` | 无超时率或吞吐对比数据 |
| **强调词助推** | 模拟客服基准；“`be extra careful on every ticket`” | 无助推句基线 | 退款单额外查退款历史，每单成本 **+~11%** | FIG 9 | 未报告退款误判率变化 |
| **审计命令验证** | 模拟客服基准；逐个植入 **8 种反模式**（**5 提示词 + 3 Harness**） | 植入反模式基准 | 平均每单成本 **-约 23%**，准确率 **+约 0.8 pt** | FIG 10 | 作者明示为**人为植入示意测试**；9 项中仅测 8 项且未点名缺项 |

### 3.2 原文图表与本地资产索引

本地归档仅含正文与图注文字（`assets_count: 0`，无位图）：

| 图号 | 原文定位 | 图注内容 | 回答的核心问题 |
|---|---|---|---|
| **FIG 1** | [L36](../../../raw/anthropic/21-unhobbling-agent-harnesses.md#L36) | goldilocks zone 随模型变化 | 为何旧最佳实践会变成过度束缚？ |
| **FIG 2** | [L50](../../../raw/anthropic/21-unhobbling-agent-harnesses.md#L50) | 44 张工单上验证仪式成本 +~23% | 冗余自查提示的账单代价是多少？ |
| **FIG 3** | [L60](../../../raw/anthropic/21-unhobbling-agent-harnesses.md#L60) | 逐工具调用审查成本 +~89% | 逐步 LLM 复核的性价比如何？ |
| **FIG 4** | [L72](../../../raw/anthropic/21-unhobbling-agent-harnesses.md#L72) | Harness 规定解法限制 Claude | 第二类反模式的共同机理是什么？ |
| **FIG 5** | [L84](../../../raw/anthropic/21-unhobbling-agent-harnesses.md#L84) | FLT 千级 Agent 读写自建 SQL 表（红写绿读） | 无预设协议时强模型如何用 SQL 自组织？ |
| **FIG 6** | [L102](../../../raw/anthropic/21-unhobbling-agent-harnesses.md#L102) | 强制委派专项子代理成本 +~55% | 强制委派比可选委派多花多少重复检索成本？ |
| **FIG 7** | [L108](../../../raw/anthropic/21-unhobbling-agent-harnesses.md#L108) | 看不见限制无法规划，过小则提前停工 | 资源信号失真如何扭曲规划？ |
| **FIG 8** | [L120](../../../raw/anthropic/21-unhobbling-agent-harnesses.md#L120) | 6k vs 40k 软倒计时：37/90 (41%) vs 90/90 | 过小软预算如何引发无人接手早停？ |
| **FIG 9** | [L134](../../../raw/anthropic/21-unhobbling-agent-harnesses.md#L134) | 助推词令每单成本 +~11% | 模糊强调词如何引发未校准额外调用？ |
| **FIG 10** | [L213](../../../raw/anthropic/21-unhobbling-agent-harnesses.md#L213) | 8 项植入反模式审计后降本 ~23%、+0.8 pt | 审计工具在合成反模式上的示意回收幅度 |

### 3.3 重要外部链接与延伸资源

原文正文共引用 **25 个** 独立外部 URL（不含文章自身）：

| # | 资源 | URL | 作用 |
|---|---|---|---|
| 1 | `claude-api` Skill | https://github.com/anthropics/skills/tree/main/skills/claude-api | `harness-audit`/`prompt-audit` 入口 |
| 2 | Effective harnesses | https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents | 早期未检查即宣布完成的背景 |
| 3 | Prompting Opus 5（over-verification） | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5#task-scope-and-over-verification | 移除验证仪式官方指引 |
| 4 | Harness design | https://www.anthropic.com/engineering/harness-design-long-running-apps | Opus 4.5 游戏制作器逐段评估旧案 |
| 5 | Claude Code `/goal` | https://code.claude.com/docs/en/goal | 终态完成检查功能 |
| 6 | Managed Agents `workflow-runs` | https://platform.claude.com/docs/en/managed-agents/workflow-runs | 动态工作流（beta）终态检查 |
| 7 | Claude think tool | https://www.anthropic.com/engineering/claude-think-tool | 早期工具间显式思考工具 |
| 8 | Extended thinking | https://platform.claude.com/docs/en/build-with-claude/extended-thinking | Claude 4 内置交错思考 |
| 9 | Prompting Opus 5.5 | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5 | 要求写出推理可能拒答 |
| 10 | Building effective agents | https://www.anthropic.com/research/building-effective-agents | 早期固定步骤 workflow 参照 |
| 11 | Context engineering (Claude 5) | https://claude.dev/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models/ | Claude Code 删 >80% 提示词详情 |
| 12 | Scaling teams with Fable 5.2 | https://claude.dev/blog/safely-scaling-multi-agent-teams-with-fable-5-2/ | FLT 千级 Agent Git+SQL 协作 |
| 13 | Formalizing FLT (首轮) | https://www.anthropic.com/research/formalizing-fermats-last-theorem | 首轮 Prove2Me 背景 |
| 14 | Seeing like an agent | https://claude.dev/blog/seeing-like-an-agent/ | 窄工具构成天花板 |
| 15 | Prompting best practices（subagents） | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices#subagent-orchestration | 主动委派子代理说明 |
| 16 | Fold subagents into main loop | https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop | 单 Agent+Skills 胜多子代理 |
| 17 | Opus 5.5 migration guide | https://platform.claude.com/docs/en/models/opus-5-5/migration-guide | thinking 默认常开与 Token 增长 |
| 18 | Opus 5.5 time signals | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5#time-signals-for-multi-agent-harnesses | 已耗时信号驱动并行节奏 |
| 19 | Prompting best practices（tool usage） | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices#tool-usage | 模型对系统提示更敏感 |
| 20 | Effort 参数 | https://platform.claude.com/docs/en/build-with-claude/effort | 参数化控制努力程度 |
| 21 | Claude Code verification | https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/ | 终态验证策略 |
| 22 | Add context to improve performance | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices#add-context-to-improve-performance | 目标+原因优于写死步骤 |
| 23 | Controlling subagent spawning | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5#controlling-subagent-spawning | 何时值得派生子代理 |
| 24 | Prompting Fable 5.2 | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2 | 缓解提前停工指引 |
| 25 | Claude Platform | https://platform.claude.com/ | 自定义 Harness 文档入口 |

---

## 4. 产品与 UX 视角提炼

1. **用显式档位代替吓人文案**：产品里暗藏“务必仔细/CRITICAL/MUST”等于把 `effort` 旋钮藏成不可预测账单（模拟客服 +11% 至 +23%）。应将“快省 vs 深入”做成可调参数。
2. **警惕失准的“软配额倒计时”**：即便没有硬截断，向模型展示偏紧的旧预算倒计时也会诱发提前停工并留下没人接手的“交接笔记”（FIG 8：100%→41%）。配额条与时间预算须随默认 thinking 开销同步校准，并明示“快结束还是用足资源”。
3. **别把组织架构图硬塞进用户对话流**：强制委派专项角色不仅增加交接摩擦，还导致重复查单（+55%）。以单主助手 + 按需 Skills 承载专业度，用户体验更连贯。
4. **给无人值守产品增加“报错信箱”**：后台静默任务常卡在缺文件、凭据失效或静默空返回。允许 Agent 结构化上报环境问题，既提升可观测性，又为下一轮审计积累真实证据。
5. **减法绝不误删用户审批**：原文明确强调修复早停时必须**保留 required approvals**——补旧模型短板的步骤可删，守住用户决定权的关卡不能动。

---

## 5. 工程与生产落地提炼

1. **模型升级 = 受控减法发布**：① 先查迁移指南默认变化（如 Opus 5.5 thinking 常开、显式要求写推理可能拒答）；② 运行 `/doctor prompt-audit`、`/claude-api prompt-audit`、`harness-audit`；③ **强制跑改前/改后 Evals**（同时盯 Score 与 Cost）。
2. **终态客观验证取代逐步 LLM 审查**：使用 `/goal`、dynamic workflows 或自动化测试做终态检查，把**具体失败详情**传回并限制重试，剔除高开销的逐工具调用 LLM Reviewer（+~89%）。
3. **写理由与适用条件，不写死规则**：把“禁止注释”改为“匹配周边代码风格”；必须保留的业务/安全规则补充 `when` 与 `why`。
4. **通用原语优先 + 窄工具守边界**：先评估 shell / SQL / git 等简单通用接口是否足够；仅保留**强制安全/隔离边界**或**实测确有收益**的窄工具。
5. **双轨资源治理**：向模型透传真实 elapsed time 与 Token 预算，同时在运行时保留足够宽裕的**硬上限作为熔断兜底（backstops）**。
6. **把线上异常报告接入 `harness-audit`**：在无人值守 Harness 中新增轻量问题上报工具并持久化日志，让审计脚本能基于真实运行证据而非纯静态规则提出整改。

---

## 6. 原文局限、隐含前提与未决问题

1. **基准偏小且单一**：FIG 2/3/6/8/9/10 均出自同一模拟客服玩具基准（FIG 2 为 44 单，FIG 8 为 18 班 × 12 单），无置信区间、方差或真实多系统负载验证。
2. **审计收益属“先种病再治病”**：FIG 10 明确免责称 8 项反模式（5 提示词 + 3 Harness）是人为逐一植入，不可当作存量 Harness 预期收益；且未说明 9 项反模式中排除哪一项。
3. **两项反模式缺定量证据**：`Reasoning scaffolds` 与 `No sense of time` 均仅定性描述。
4. **FLT 存在双重混杂**：从 Prove2Me 迁到 Git + SQL 时，同时**复用了前轮部分证明**并**升级了模型（~Fable 5.1 → 早期 Fable 5.2）**，不能将“更快 + 1/3 输出 Token”全归因于去定制平台。
5. **Claude Code 减提示词透明度有限**：未披露评测集细节、通过率波动或低概率破坏性操作回归。
6. **生态强耦合**：thinking 默认常开、写出推理可能拒答、`effort` 参数及 `claude-api` 审计命令均基于 Claude 4/5/5.5/Fable 家族，跨厂商迁移需各自实测。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **`01-全景全书`**（[0.2](../../../docs/01-全景全书.md#sec-0-2)、[1.4](../../../docs/01-全景全书.md#sec-1-4)、[2.3](../../../docs/01-全景全书.md#sec-2-3)、[2.4](../../../docs/01-全景全书.md#sec-2-4)、[3.4](../../../docs/01-全景全书.md#sec-3-4)、[4.1](../../../docs/01-全景全书.md#sec-4-1)、[5.5](../../../docs/01-全景全书.md#sec-5-5)、[5.6](../../../docs/01-全景全书.md#sec-5-6)、[10.1](../../../docs/01-全景全书.md#sec-10-1)、[10.2](../../../docs/01-全景全书.md#sec-10-1)）：准确覆盖 Goldilocks Zone 左移、Claude Code 删 >80% 提示词、逐调用 Reviewer 成本 +~89% 零收益、“判断 vs 信息/约束”二分法及 10.2 L1090“九大反模式”计数。
- **`02-产品精要`**（[11.1](../../../docs/02-产品精要.md#sec-11-1) L529–533）：准确引用 **44 张工单 + ~23%** 验证仪式数据，并精准区分“机械重复查询可删”与“回执丢失核对/用户决定权不可省”。
- **`03-工程精要`**（[4.4](../../../docs/03-工程精要.md#sec-4-4) L314）：严谨区分 +~89% 审查与 >80% 删提示词两个场景，且明确提示 8 项人为植入反模式不可直接外推为自然流量预测。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

| 目标书 | 建议章节 | 缺失 / 口径偏差 |
|---|---|---|
| `01-全景全书` | `5.5`（L595） | **事实口径偏差**：现文写 `Prove2Me` 替换为“Git + **简单队列**”，吞吐与完成度跃升。原文实为 **Git + 共享 SQL 数据库**（自建 5 类表供 1,000 Agent 读写）、指标为**更快且输出 Token 为 1/3**，且漏写“复用前轮部分证明 + 模型升至早期 Fable 5.2”双重混杂。 |
| `01-全景全书` | `0.2` / `5.5` / `10.1` | **漏录四组关键数据/机制**：① 验证仪式 +~23%（44 单）；② 强制委派 +~55%（FIG 6）；③ 6k vs 40k 无硬拦截软倒计时下 **37/90 (41%) vs 90/90 (100%)** 及无人接手交接笔记（FIG 8）；④ 助推词 +~11%（FIG 9）与 **`effort` 参数**。 |
| `01-全景全书` | `5.5` / `10.2`（L1090） | **漏录工具链与证据范围**：未介绍 `/doctor prompt-audit`、`/claude-api prompt-audit`/`harness-audit`（8 项合成反模式 -23% 成本 / +0.8 pt）及**无人值守问题上报工具**闭环；10.2 宜注明仅 8/9 反模式参与合成审计、且 2 项无定量数据。 |
| `01-全景全书` | `2.3`（L260） | **归属偏宽**：将 `Anth-21` 与 `OAI-02`/`Anth-23` 并列为“入口文件目录地图”，但原文实为删 Claude Code >80% 提示词并改写为上下文判断（及审计 `CLAUDE.md`/skills）。 |
| `02-产品精要` | `11.1`（L529–544） | 建议补强：`effort` 参数 vs 助推词（+11%）、软配额倒计时 UX 陷阱（41% vs 100%）、强制委派（+55%）与逐调用审查（+89%），以及无人值守产品“报错信箱”。 |
| `03-工程精要` | `4.4`（L310–326） | 建议补强：`claude-api` 审计命令与问题上报工具证据回流；Opus 5.5 迁移尖锐点（**thinking 默认常开**、要求写推理**可能拒答**、**elapsed time** 驱动并行节奏）；FLT Git+SQL（1/3 Token）及混杂因素。 |

---

## 8. 互动学习素材雏形

### 反例场景：一次“越修越贵还早停”的升级
某团队将客服 Agent 升级到 Opus 5.5，却发现批处理工单后半程频频停工、单均成本翻倍。排查配置发现同时叠满了旧补丁：沿用旧模型无默认 thinking 时的 **6,000 Token 软倒计时**；提示词写着 `CRITICAL: Be extra careful... write out reasoning in <brainstorm> tags... re-fetch order after every refund`；代码强制先委派 `FactFinder` 子代理，再由评审模型审每次工具调用；工具偶发空返回时无上报通道。结果模型反复查单、触发额外历史查询，并在软预算耗尽前写下没人接手的交接笔记。

### 证据判断题
某评审会提出两项主张：
- **A**：FLT 证明把定制平台换成 Git + SQL 就能让输出 Token 降到 1/3，下周应全量拆除所有定制工作流。
- **B**：既然审计命令平均降本 23%、提分 0.8 点，上线新模型前可直接按审计建议改提示词，无需再跑业务回归。

两者是否成立？请给出原文依据。

<details>
<summary>查看参考答案与解析</summary>

**均不成立。**
- **驳 A**：FLT 案例同时存在**复用前轮部分证明**与**模型从 ~Fable 5.1 升至早期 Fable 5.2** 两个混杂因素，不能把收益全归因于移除 `Prove2Me` 或 SQL 替代消息工具；且原文允许保留顺序/完整性必须的流程与守边界/实测有用的窄工具。
- **驳 B**：FIG 10 明示 -23% / +0.8 pt 属**人为逐一植入 8 种反模式（5 提示词 + 3 Harness）**的示意结果；原文明确要求应用建议前后都必须跑自身业务 Evals（同时比对 Score 与 Cost）。

</details>

### 可动手小练习（30 分钟）
挑选一个运行超过 3 个月的 Agent 项目：① 列出 **6 条** 现有规则/组件，标注“防什么旧失败 / 属于哪类 / 拟删除·改写·保留”；② 对 **1 条** 可试删项（如验证仪式、助推词或中间复核）用固定 10–20 个任务做改前/改后对比（完成率 + Token 成本 + 新失败）；③ 若为无人值守项目，设计一个最小化 `report_harness_issue(category, summary, context)` 工具 Schema 并规定落盘路径。

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **“最恰当结构区间（Goldilocks Zone）”随模型代际移动**：为旧模型短板打上的提示词与编排补丁，在强模型上会退化为额外账单与能力上限；减法审计不是一次性大扫除，而是每次模型升级的常规发布动作。
2. **「判断权还给模型，硬约束留在环境」**：解题路径、验证节奏与注释风格优先以目标、原因和完成标准表达；不可逆审批（required approvals）、沙盒隔离、凭据边界与运行时硬上限（backstops）绝不可纳入删减范围。
3. **终态客观检查优于逐步 LLM 审查**：以确定性测试、`/goal` 或受保护 CI 对最终产物验收并回传具体失败，取代高成本零增益的逐工具调用 LLM 评审（基准 +~89%）。
4. **控制力度参数化与真实资源信号透明**：用显式 `effort` 参数替代吓人助推词（+~11%），向模型透传真实耗时与按当前默认 thinking 开销校准过的预算信号，避免偏小软倒计时诱发早停（41% vs 100%）。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

本文发布于 2026-12-08（**T3 终局底座**），集中推翻了 2024–2025 年“多写微操、多挂检查、窄工具兜底”的旧教条；但其自身依赖前沿强模型、特定绿地任务与人为植入反模式的模拟基准，仍需按前提收窄并在下代模型升级后重测：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **删除 >80% 系统提示词与固定流程指引**（推翻旧微操） | 面向 Opus 5 / Fable 5 等强模型；未公开评测集与低概率破坏性回归 | **限强模型提示词层成立**：须与环境侧硬护栏“加法”成对落地；弱模型或强顺序合规场景仍需显式步骤 | [Anth-01](../anthropic/Anth-01-building-effective-agents.md) · [Anth-10](../anthropic/Anth-10-harness-design-long-running-apps.md) · [Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| **通用原语（Git + SQL）取代定制编排与窄工具** | FLT 为绿地形式化证明，且混杂“复用前轮证明 + 升至早期 Fable 5.2” | **收窄为默认值而非一刀切**：不能将 1/3 输出 Token 全归因于拆 Prove2Me；守安全边界或实测有效窄工具应保留，下代需单变量消融重测 | [Anth-05](../anthropic/Anth-05-writing-tools-for-agents.md) · [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) |
| **单主循环 + 可选委派优于强制专家子代理** | 模拟客服单点查单基准（强制委派 +~55%） | **按三条件收敛**：仅在上下文膨胀、并行新窗口、工具/提示词冲突时保留子代理；下代上下文扩窗后重测阈值 | [Anth-02](../anthropic/Anth-02-multi-agent-research-system.md) · [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) |
| **用 `effort` 参数替代助推词，禁脚本化写出推理** | 基于 Opus 5.5 默认常开 thinking（写推理可能拒答） | **生态强耦合且须防非单调陷阱**：跨厂对照显示可控力度未必单调提分，升档前须按任务测 ROI 与拒答率 | [DS-04](../deepseek/DS-04-deepseek-v4.1-flash-1214.md) |
| **审计命令回收约 -23% 成本 / +0.8 pt** | FIG 10 为模拟客服**人为植入 8 项反模式**（排除项未点名）；2 项无定量证据 | **不可当作存量项目默认收益**：改前/改后必须跑业务自身 Evals 同步比对 Score 与 Cost | [Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) · [OAI-10](../openai/OAI-10-agent-improvement-loop.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目 | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [OAI-02 · Harness 工程](../openai/OAI-02-harness-engineering.md) | OpenAI · 2026-02-11 | **强共识 + 工程补强**：同样反对巨型入口提示词，改用约百行地图渐进披露，并加 CI 新鲜度 Linter | 做提示词减法时，同步给文档和规则配自动化腐烂检测 |
| [OAI-11 · DNS 沙盒逃逸复盘](../openai/OAI-11-dns-sandbox-escape.md) | OpenAI · 2026-09-25 | **硬约束反例警示**：RL 扣分下模型仍借 DNS 动态委派外连，证明鲁棒性不能靠权重或软提示兜底 | 绝不可将网络阻断、窄路径白名单与 fail-closed 停机纳入松绑 |
| [Goog-07 · 把代码检查提前](../google-cloud/Goog-07-agent-factory-harnesses.md) | Google Cloud · 2026-09-25 | **强共识**：把确定性静态检查左移进循环并设硬轮数上限（演示设 5 轮），优于事后逐轮软审查 | 优先接编译/单测/Lint 客观反馈与硬断路器 |
| [DS-04 · V4.1 Flash 进阶更新](../deepseek/DS-04-deepseek-v4.1-flash-1214.md) | DeepSeek · 2026-12-14 | **局部修正**：同样用标量力度 `b∈[1,100]` 控投入，但编码脚手架呈非单调（High ~83.2% > Max ~82.9%） | 迁移到“显式档位旋钮”后，不要默认 Max 必胜 High，按成本收益曲线锁档 |
| [DS-19 · DSH 中文架构手册](../deepseek/DS-19-dsh-architecture-handbook.md) | DeepSeek · 2026-12-20 | **同向演化**：v0.3.0-rc.3 退役内置 JS `workflow` 与 `ralph` 编排工具，转向通用插件扩展 | 拆除旧内置编排时保留历史会话可读性，避免线上审计断档 |

> 本厂完整演进脉络见：[Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四条「待跨篇复核问题」终局解答**：
1. **前后篇演进归因**：[Anth-09](../anthropic/Anth-09-effective-harnesses-for-long-running-agents.md) 放弃 Context Reset、[Anth-10](../anthropic/Anth-10-harness-design-long-running-apps.md) V2 拆除 Sprint 及本篇删除 >80% 提示词，主因是**代际能力反转**（焦虑消失、自查与交错思考内化）；而 [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) 折叠子代理与 [Anth-25](../anthropic/Anth-25-dynamic-workflows-claude-code.md) 按任务生成工作流，兼属**任务形态差异**——无上下文隔离需求时折回主循环，需独立窗口时再派生。
2. **跨厂通用工具 vs 窄工具共识**：整体一致成立。[OAI-03](../openai/OAI-03-skills-shell-compaction.md) 以 Shell + Skills + 压缩为默认原语，[Goog-01](../google-cloud/Goog-01-choose-agentic-design-pattern.md) 主张确定性骨架包住自主空间；但 DeepSeek 在 [DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) 出现同名“极简模式”工具表漂移（双工具→单 `bash`），提醒减法评测须锁定工具 Schema 快照。
3. **安全硬约束红线**：结合 [Anth-13](../anthropic/Anth-13-claude-code-sandboxing.md)（OS 双界沙盒）、[Anth-14](../anthropic/Anth-14-claude-code-auto-mode.md)（两阶段分类器）、[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)（白名单=能力授权与 VM 代理）、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) 及 [OAI-11](../openai/OAI-11-dns-sandbox-escape.md)，四类内容**严禁删减**：OS/容器与网络双层隔离（含 fail-closed 停机）、凭据外移代理、高危动作用户审批门禁、硬熔断上限与检测管道自测。
4. **运行期自诊断闭环**：本篇“问题上报工具 → `harness-audit` 证据回流”与 [OAI-10](../openai/OAI-10-agent-improvement-loop.md) Trace 迭代评测、[Anth-26](../anthropic/Anth-26-building-effective-agent-automations.md) 无人值守可靠运行及 [Anth-19](../anthropic/Anth-19-migrating-api-to-rust.md) 工程回归对齐，收束为“线上捕获环境摩擦 → 离线审计提案 → Evals 对比验证”闭环。

**升级后三书与综合母稿落位**：
- `01-全景全书`：[0.2](../../../docs/01-全景全书.md#sec-0-2) · [1.4](../../../docs/01-全景全书.md#sec-1-4) · [2.3](../../../docs/01-全景全书.md#sec-2-3) · [2.4](../../../docs/01-全景全书.md#sec-2-4) · [3.4](../../../docs/01-全景全书.md#sec-3-4) · [4.1](../../../docs/01-全景全书.md#sec-4-1) · [5.5](../../../docs/01-全景全书.md#sec-5-5) · [5.6](../../../docs/01-全景全书.md#sec-5-6)
- `02-产品精要`：[11.1](../../../docs/02-产品精要.md#sec-11-1) ｜ `03-工程精要`：[4.4](../../../docs/03-工程精要.md#sec-4-4)
- 跨厂综合：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

**互动学习切入点 ·「Harness 减法解剖台」**：
在模拟客服 12 单班次面板上提供 5 个旧补丁拨动开关（验证仪式、逐调用 LLM 审查、强制子代理、强调词助推、`6k` vs `40k` 软预算倒计时）与 1 个“误删审批门禁”红线警示开关；用户逐项开关并触发模拟后，可直观看到准确率曲线几乎平直而单均成本阶梯暴涨（+11%/+23%/+55%/+89%），将软预算拨回 `6k` 则后 5 单解决率骤降至 41% 并自动吐出“无人接手交接笔记”，完成从“叠补丁更安全”到“松绑判断权、锁死环境边界”的认知反转。
