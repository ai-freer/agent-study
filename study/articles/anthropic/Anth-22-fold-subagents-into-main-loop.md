---
id: "Anth-22"
vendor: "Anthropic"
title_zh: "什么时候该把子 Agent 并回主循环"
title_en: "Building agents: When to fold subagents into your main agent loop"
published_at: "2026-10-22"
era: "E4 (2026.08–2026.12)"
kind: "engineering"
domains:
  - "D1-编排与控制流"
  - "D2-循环与上下文工程"
  - "D4-工具与技能接口"
  - "D6-评测与自进化飞轮"
official_url: "https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop"
raw_path: "raw/anthropic/22-fold-subagents-into-main-loop.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-22 · 什么时候该把子 Agent 并回主循环

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| **中文标题** | 什么时候该把子 Agent 并回主循环 |
| **英文原题** | Building agents: When to fold subagents into your main agent loop |
| **厂商 / 作者** | Anthropic（Applied AI 团队实践总结） |
| **发布日期与代际** | 2026-10-22 · `E4 (2026.08–2026.12)` |
| **资料类型** | `engineering`（官方工程博客 / 架构迁移指南，随文发布迁移工具包） |
| **架构域** | `D1-编排与控制流`、`D2-循环与上下文工程`、`D4-工具与技能接口`、`D6-评测与自进化飞轮` |
| **官方原文外链** | https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop |
| **本地原文链接** | [原文](../../../raw/anthropic/22-fold-subagents-into-main-loop.md)（共 178 行，19,659 B；采集日期 2026-12-19，完整性 `full`） |
| **本地附件 / 图表** | 无本地图片附件（`assets_count: 0`；原文为纯文本结构化指南） |
| **现行三书映射** | [01-全景全书](../../../docs/01-全景全书.md#sec-1-4)（`#sec-1-4`、`#sec-1-5`、`#sec-4-3`）、[02-产品精要](../../../docs/02-产品精要.md#sec-3-4)（`#sec-3-4`、`#sec-4-1`、`#sec-11-1`）、[03-工程精要](../../../docs/03-工程精要.md#sec-4-1)（`#sec-4-1`） |

---

## 1. 30 秒导读与问题语境

**核心论断**：Anthropic Applied AI 团队在多起企业生产部署中发现，**将路由器、规划器和按部门拆分的领域子 Agent 逐步折叠回单一主循环，配合 Skills 与 Tool Search 做渐进式披露，往往能在质量上同时超越「巨型单一提示词」与「多子 Agent」方案，且单任务成本与延迟更低**（原文 L30、L36）。

**问题缘起**：原文并非否定子 Agent——它在核验、并行与模块化权限上仍有效（如自家多 Agent 研究系统，L34）。真正的症结是**康威定律**：各团队各自造一个 Agent，平台团队再在顶部套编排器（L50、L56–L58）。许多提案还沿袭「意图分类器 → 固定多步管线 → 分群桶 → 推荐分支 → 顶层编排器」的旧套路（L40），大部分结构已在替新模型做冗余工作；**一个清晰系统提示词、4–5 个薄数据工具与硬性输出护栏就足以覆盖多数场景**（L42）。

本文围绕四部分展开：**5 类大组织失效与 3 条保留判准**（L44–L66）、**单主循环 + 渐进式披露目标态**（L68–L98）、**从最小 Eval 出发的渐进折叠法**（L102–L140），以及**多团队通过 DRI/MCP/Skills/KB 协作与迁移工具链**（L142–L178）。

---

## 2. 原文核心架构与机制拆解

### 2.1 保留子 Agent 的三条判准与「按上下文切分」原则

原文先划定了**仍应保留子 Agent** 的三条明确条件（L44–L48）：
1. **上下文膨胀导致可测量的性能下降**（context bloat）；
2. **并行任务需用完即弃的全新上下文窗口**；
3. **工具选择困难或系统提示词存在冲突指令**。

即使采用多 Agent，也应从最简模式起步（generator-verifier 或 orchestrator-subagent），并**「按上下文切分」（dividing by context）**——让子 Agent 少依赖外部状态、只回传紧凑结果（独立研究路径、干净模块、黑盒核验）。**按「问题类型 / 部门」切分只会引发传话游戏（telephone game），交接逐层失真**（L82）。

### 2.2 大型组织多 Agent 架构的 5 类失效模式

放任各团队自建 Agent、中央套编排器（或暴露为 MCP 工具），会立刻引入五类复杂度（L54–L66）：

| 失效模式 | 核心机制 | 后果 |
|---|---|---|
| **1. 上下文管理** | 反复决定传递哪些上下文（L62） | 往返转述丢细节 |
| **2. 子代理蔓延（Subagent sprawl）** | 各团队上线数百个重叠子代理，无标准无归属（L63） | 维护失控、路由模糊 |
| **3. 拼接怪物提示词（Frankenprompt）** | 各团队往系统提示词塞规则（L64） | 规则冲突、声音分裂（L38） |
| **4. 局部化未审评测** | 各自过度优化子任务 Eval，无人维护全集（L65） | 决策被稀释的局部高分误导 |
| **5. 延迟叠加（Latency）** | 嵌套循环与协调增加往返（L66） | 客户实测单主循环**约快 2 倍** |

### 2.3 目标架构：单主循环 + 渐进式披露

目标态为：**「单模型、单上下文窗口、开放式工具循环 + Harness 硬约束」**（L86–L96），靠三项支柱避免退化成 Frankenprompt：
1. **共享上下文**：同一模型看见此前每步原始结果，跨步骤关联优于拼接压缩摘要，且减少交接失真（L74）。
2. **渐进式披露**：启动仅暴露 Skill 与 Tool 的短描述，按需加载；援引先前实践，Claude Code 为先进模型精简了 **>80%** 系统提示词（L70、L75）。
3. **模型能力跃升**：从 **Opus 4.5** 起单循环可承载复杂度大增；**Opus 5.5 与 Fable 5.1 无法关闭 thinking**，模型边做边叙述并自查。简单循环也更易迁移到下一代模型——僵化的多 Agent 结构往往反而限制新模型（L76）。

#### 架构对比图（Mermaid）

```mermaid
flowchart TD
    subgraph Old["康威定律式多 Agent 架构 (5 大失效源)"]
        U1["用户请求"] --> O["顶层编排器 / 意图路由器"]
        O -->|"转述损细节 (上下文管理)"| SA1["团队 A 子 Agent (独立 Prompt/Eval)"]
        O -->|"重叠建设 (子代理蔓延)"| SA2["团队 B 子 Agent (独立 Prompt/Eval)"]
        O -->|"嵌套循环 (+延迟)"| SA3["团队 C 子 Agent (独立 Prompt/Eval)"]
        SA1 -->|"压缩摘要"| O
        SA2 -->|"压缩摘要"| O
        SA3 -->|"压缩摘要"| O
        FP["Frankenprompt (规则冲突) & 局部化 Eval"] -.-> O
    end

    subgraph New["目标架构: 单主循环 + 渐进式披露"]
        U2["用户请求"] --> L["单模型主循环 (同一上下文窗口)"]
        L -->|"Turn 1 写入计划并在中途修订"| P["上下文内动态计划"]
        L -->|"按需触发 (仅先见短描述)"| SK["Skills (步骤/规则/判断标准)"]
        L -->|"Tool Search (defer_loading)"| MT["MCP Tools (按用户意图聚合)"]
        L -->|"主动搜索/查阅"| KB["Knowledge Bases (政策/指标/规格)"]
        MT -->|"原始结果并行回传"| L
        H["Harness 硬边界: 回合/成本预算 + 写门控 + 权限校验"] -.-> L
        V["可选: 答案后独立 Goal/Verifier 检查"] -.-> L
    end
```

#### 单主循环契约与「代码 vs 模型」分工（L88–L96）

- **循环与终止**：每轮模型发出一批工具调用，Harness **并行执行**并回传**原始结果**，模型决定继续调用、提问或作答；触达**预算上限（turn/cost/task budgets）**或作答后停止，**可选**运行一次 Goal/Verifier 检查（L89–L90）。
- **计划归属反转**：模型首轮在上下文写出计划并随结果动态修订——**写计划者即执行者**（L91）。
- **迁入 / 删除 / 保留边界**：① **删除**按规则目录改写计划的编排代码（L93）；② **迁入 Skills**：步骤、规则与判断口径（L94）；③ **迁入 Tools**：硬前置条件、审批门控、会话中途查询（如记忆）与**按用户权限校验**（返回模型可读的拒绝提示，L95、L150）；④ **保留在代码**：低成本高命中预加载（如实体消解）及工具内机械逻辑（payload 构造、流解析、澄清恢复，L96）。

### 2.4 四阶段渐进折叠与验证机制

```mermaid
flowchart LR
    S0["阶段 0: 建最小端到端 Eval (起步 10 条黄金样本)"] --> S1["阶段 1: 合并高频耦合子代理 (按共享上下文/串行流量)"]
    S1 --> S2["阶段 2: 子代理降级为工具调用 (保留主循环对话权)"]
    S2 --> G{"是否仍满足 3 条保留判准?"}
    G -->|"否 (默认试迁)"| S3["阶段 3: 逐个折叠为 Skill + MCP Tool"]
    G -->|"是 (上下文膨胀/并行/冲突)"| K["维持子代理-工具形态 (共享 Schema 校验)"]
    S3 --> T["重复运行 Eval + 核查任务翻转 (Flips)"]
    T -->|"无退化或更优"| D["保留折叠版本并推进下一个"]
    T -->|"关键链路退化 (如 1/2 偶发)"| R["回滚该项或用 hillclimb 迭代描述后复测"]
```

- **阶段 0 · 端到端 Eval**：中央团队维护共享全集，各团队随 Skill 附带小 Eval，**10 条黄金样本**即可起步（L104）。用 Rubric 评最终回答；编排器期测**路由准确率**，折叠后改为核查**是否选对 Skill/Tool**（L106）。难以重放的内部系统可给关键事件打时间戳以便回放（L108）。
- **阶段 1 · 合并耦合子代理**：按共享上下文与生产串行流量优先合并高频耦合对（L116–L118）。
- **阶段 2 · 子代理作为工具**：仅在须直接面对用户对话时才做完整交接（full handoff），其余由主循环持对话权并以工具调用子代理（L122–L124）。无需重写即可定义共享响应 Schema、核验真实数据、建立基线（L126），但仍残留 **3 类失效**：① 独立 Prompt/上下文/团队/Eval；② 有损摘要；③ 嵌套循环增延迟（L128–L132）。
- **阶段 3 · 逐个折叠为 Skill + MCP Tool**：一次折一个，**必须核查哪些任务发生翻转（flips）并重复运行多次**，以防非确定性退化漏网（L136–L140）。

### 2.5 多团队协作与三种能力载体

**精干中央团队**拥有系统提示词、端到端质量并审查上线制品（L80、L144），各业务团队 **DRI** 转向维护三类制品（L144–L165）：

| 载体 | 适用场景 | 关键约束与治理 |
|---|---|---|
| **MCP Tools** | 动作、实时数据、固定返回结构或过渡期包装子代理（L148） | **按用户意图分组**；超过 **30–50 个工具定义**选型往往退化（L148）；开 **Tool Search（`defer_loading`）**；前置条件与逐用户权限放进工具内返回可读拒绝（L150） |
| **Skills** | 原专职子代理 Prompt 里的步骤、规则与判断标准（L154） | 随附小 Eval，DRI 自治；`/skill-creator` 新建/审计/去重，`/skill-doctor` 查成本与使用频次、清死重（L156–L161） |
| **Knowledge Bases** | 政策、指标定义、规格等低频参考资料（L165） | 放搜索工具后或 Skill 参考文件内；**避免代码预检索硬塞进提示词**（L165） |

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

原文为面向企业落地的工程指南，**未公布标准化基准表或完整实验的样本量与显著性检验**，以下严格按原文口径列出全部观察与经验阈值：

| 实验 / 案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| **多项企业部署对比（引用）** | 多起企业 Agent 部署（未披露样本量，外链电商 Agent 文章） | ① 单一巨型 Prompt ② 多子 Agent | 带 Skills 的单 Agent 在质量上频繁优于两基线，往往成本与延迟更低 | L36 | 定性总结与外链引用，无具体分数与任务分布 |
| **客户客服多子代理案例** | 某企业面向客户的 Agent，含十几个（dozen）领域专家子 Agent | 一致品牌体验与响应速度 | 难以维护一致品牌体验，延迟损害 UX | L38 | 匿名个案，无前后定量指标 |
| **客户运行时延迟对比** | 某客户评估自家多 Agent Harness 与单主循环 | 原有多 Agent Harness | 单主循环运行时**约快 2 倍（roughly 2x faster）** | L66 | 单客户实测，受嵌套深度影响，不可泛化 |
| **Claude Code 提示词精简（引用）** | 为更先进模型精简 Claude Code 系统提示词 | 精简前系统提示词 | 削减 **>80%**（含配合渐进式披露 Skills/Tools） | L75 | 特定编码产品与模型代际，未附评测得分变化 |
| **示例客服折叠回归测试** | 测试将一子代理折入另一子代理（含订单查询与物流专家） | 折叠前通过流程 | 延迟下降，但**主 Agent 凭订单查询直接作答，未问物流送达日期**；**2 次运行出现 1 次（1/2）** | L138、L140 | 2 次样本无法估算退化率，但证伪了单次验收 |
| **工具定义退化经验值** | 系统提示词中常驻工具定义的选型表现 | 低于该阈值的工具集 | 超过 **30–50 个**工具定义后选型往往退化 | L148 | 经验区间，非硬性上限 |
| **最小 Eval 启动规模** | 评估折叠决策的首个共享端到端评测集 | 无 Eval / 仅局部 Eval | **10 条黄金样本**即可起步 | L104 | 仅用于启动，覆盖全链路仍需扩充 |
| **旧管线简化经验** | 「意图分类器 + 固定管线 + 分群 + 编排器」提案反馈 | 复杂多阶段编排 | 多数场景可用 1 个清晰提示词 + **4–5 个薄数据工具** + 硬输出护栏覆盖 | L42 | 经验启发式表述，非消融实验 |

### 3.2 原文图表与本地资产索引

- 原文 `raw/anthropic/22-fold-subagents-into-main-loop.md` **无图片、无表格、无代码块、无本地附件**（`assets_count: 0`）。
- 第 2 节两张 Mermaid 图为依据原文文字重建的逻辑示意，非原图复刻。

### 3.3 重要外部链接与延伸资源

原文正文引用 **12 条唯一外部 URL**（`single-agent-loop-kit` 与 `building-multi-agent-systems-when-and-how-to-use-them` 各出现 2 次，共 14 处锚点）：

| # | 标题 / 锚文本 | URL | 原文位置 | 作用 |
|---|---|---|---|---|
| 1 | migration kit（`single-agent-loop-kit`） | https://github.com/anthropics/single-agent-loop-kit | L32、L169 | 开源迁移工具包，串联 `/claude-api` 技能并提供 mock 演示 |
| 2 | orchestrated by a coordinator | https://claude.com/resources/articles/multi-agent-coordination-patterns | L34 | 协调器编排子代理的多 Agent 模式 |
| 3 | multi-agent research system | https://www.anthropic.com/engineering/multi-agent-research-system | L34 | 保留子代理的正面案例（Anth-02） |
| 4 | comparisons across several enterprise deployments | https://claude.com/resources/articles/the-anatomy-of-effective-commerce-agents#:~:text=In%20our%20comparisons%20across%20several%20enterprise%20deployments,latency%20per%20task | L36 | 支撑带 Skills 单 Agent 在企业部署更优 |
| 5 | a single agent with skills | https://claude.com/resources/articles/building-agents-with-skills-equipping-agents-for-specialized-work | L36 | Skills 机制官方介绍 |
| 6 | fewer lossy handoffs / Merge specialists | https://claude.com/resources/articles/building-multi-agent-systems-when-and-how-to-use-them | L74、L118 | 减少交接失真与合并耦合专家 |
| 7 | reduced Claude Code's system prompt... by over 80% | https://claude.dev/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models/ | L75 | 佐证渐进式披露瘦身提示词 |
| 8 | budget（Task budgets） | https://platform.claude.com/docs/en/build-with-claude/task-budgets | L90 | 单主循环回合/成本预算控制 |
| 9 | shared response schema（Structured outputs） | https://claude.com/resources/articles/structured-outputs-on-the-claude-developer-platform | L126 | 子代理作工具时的统一响应 Schema |
| 10 | tool search（Tool Search Tool） | https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool | L150 | 延迟加载工具搜索文档 |
| 11 | Avoid having code retrieve and paste this context | https://claude.com/resources/articles/seeing-like-an-agent | L165 | 支撑知识库由模型按需检索 |
| 12 | released（Claude Code commands） | https://code.claude.com/docs/en/commands | L169 | `/claude-api` 系列命令官方文档 |

---

## 4. 产品与 UX 视角提炼

1. **统一体验胜过暴露组织架构**：十几个专家子 Agent 直接支撑同一入口时，用户感知到的是品牌声音分裂与转接延迟（L38）。产品应按连续对话体验组织，不让用户替企业承担部门墙。
2. **「谁拿对话权」是清晰的产品边界**：只有子代理必须直接与用户对话时才做 full handoff；其余领域能力留在后台作为 Tool/Skill，由主 Agent 维护同一段上下文与语气（L122–L124）。
3. **跨步骤连续理解**：所有原始结果同处一个窗口，用户追问前文或跨领域冲突时无需转述摘要，也贴合「理解高层目标并代为行动」的终局方向（L74、L98）。
4. **单入口兼容多权限**：权限校验下沉到工具内并返回可读拒绝，无需按权限拆分多套 Agent（L150），但界面需准确提示「无权限」而非静默失败。
5. **用端到端用户任务定义好坏**：局部子任务高分可能掩盖交接断裂（L65），上线准绳应是跨部门**任务完成评测**及是否破坏已有关键旅程（L104、L138）。

---

## 5. 工程与生产落地提炼

1. **渐进迁移纪律**：用 **10 条黄金样本**启动端到端 Eval（难重放系统给事件打时间戳，L104、L108）→ 先合并高频串行耦合对（L116–L118）→ 暂留项改为「子代理作为工具 + 共享 Schema」（L122–L126）→ **一次只折一个**，查任务翻转并**多次运行**（L136–L140）。
2. **工具接口硬规则**：按**用户意图**聚合，警惕超过 **30–50 个**常驻工具定义退化（L148）；开 **Tool Search（`defer_loading`）**；把硬前置条件和逐用户权限放进工具内返回可读提示/拒绝（L150）。
3. **治理由人 + 命令共担**：中央小团队把关系统提示词与评审（L80、L144）；业务 DRI 用 `/skill-creator` 与 `/skill-doctor` 维护与清理死重（L156–L161）。
4. **官方 `single-agent-loop-kit` 与 `/claude-api` 技能链（L169–L174）**：

| 命令 | 工程用途 | 迁移位置 |
|---|---|---|
| `/claude-api build-eval` | 协助构建中央端到端 Eval 与 Skill 小 Eval | 阶段 0 启动与持续补例（L171） |
| `/claude-api prompt-audit` | 标记旧模型过时规则并以 diff 提议精简 | 瘦身系统提示词与 DRI 自查（L172） |
| `/claude-api hillclimb` | 基于现有 Eval 迭代优化描述与配置 | 验证折叠版能否打平或超越原版（L173） |
| `/claude-api cost-optimize` | 分析调用，逐项建议缓存、裁剪 token、effort 与选型 | 压降选定架构的成本与延迟（L174） |

---

## 6. 原文局限、隐含前提与未决问题

1. **量化证据稀疏**：虽给出「~2× 加速」「>80% 提示词精简」等方向性论断，但正文无完整对照表、任务分母、模型矩阵或置信区间，核心定量结论多依赖外链与匿名个案。
2. **「1/2 偶发退化」未收束**：示例客服折叠案例（L138–L140）说明单次验收不可靠，但未交代稳定判据（如跑几次算过）或最终修复方式。
3. **强模型前提未分级**：核心论据依赖 Opus 4.5 / 5.5 / Fable 5.1（L76）；受限于成本或私有部署使用弱模型时，单循环拐点未必一致。
4. **中央小团队瓶颈风险**：将全公司 Skill/Tool/Eval 审查集中于 small central team（L80、L144），缺乏百线并发发版下的 SLA 与自动化门禁设计。
5. **权限下沉与强安全隔离边界模糊**：开篇肯定子代理擅长模块化权限（L34），后文又主张工具内明文拒绝替代按权限拆 Agent（L150），未区分普通业务 RBAC 与防注入/不可信代码执行的沙盒隔离。
6. **缺少多项阈值与写冲突治理**：除「30–50 工具定义」外，无 Skill 数量/加载预算盈亏线；也未讨论主循环每轮并行批量写工具（L89）的顺序一致性与回滚补偿。

---

## 7. 对照现有「一全两精」的覆盖度核查

> 基于核读 `docs/01-全景全书.md`（L35–L75、L115–L210、L450–L495、L1075–L1115）、`docs/02-产品精要.md`（L130–L195、L515–L550）、`docs/03-工程精要.md`（L250–L295）。

### 7.1 现有三书已覆盖要点

- **[01-全景全书](../../../docs/01-全景全书.md#sec-1-4)**：`0.2`（L47）将 Anth-22 作为部门制子代理重测案例；`1.4`（L126–L156）纳入康威定律、传话失真、Sprawl、Frankenprompt、局部 Eval、单主循环 + 渐进式披露、四阶段折叠路径与 Git/CI 制品转向；`1.5`（L186–L203）用 Anth-02/22 形成依赖对比；`4.3`（L466）引用其为 Skills 标准共同来源。
- **[02-产品精要](../../../docs/02-产品精要.md#sec-3-4)**：`3.4`（L139–L145）还原十余子 Agent 损害品牌与延迟的案例并给出统一入口三问；`4.1`（L172）用连续改口检验共享判断取舍；`11.1`（L529）将其纳入模型升级后重审旧步骤的脉络。
- **[03-工程精要](../../../docs/03-工程精要.md#sec-4-1)**：`4.1`（L261–L273）用假设的售后四 Agent 案例阐明传话丢背景，区分单工单改口、多工单独立并发与跨区/同题协作。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · `#sec-1-4`（及索引 L1091）**：原文 L54–L66 为 **5 类失效模式**，含 **Latency（客户实测单主循环约快 2 倍）**；现行 §1.4 与索引均写「四类/四大失效」，遗漏了 Latency 与 ~2× 实测口径。
2. **`01-全景全书` · `#sec-1-4`（保留条件，L152–L156）**：三书归纳的第 3 条「权限分区和模型选型」混入了其他篇目视角，**漏掉了 Anth-22 原文 L48 的第 3 条判准**（「工具选择困难或提示词规则冲突」），且未说明 Anth-22 主张普通用户权限下沉到工具内返回明文拒绝（L150）。
3. **`01-全景全书` · `#sec-1-4` 与 `03-工程精要` · `#sec-4-1`**：均未收录原文 L138–L140 的真实回归反例——**示例客服 Agent 折叠降延迟后，主 Agent 仅查订单即跳过物流专家，且 2 次运行仅暴露 1 次（1/2）**。`03-工程精要` L265 为假设案例，需补强「翻转核查 + 多次运行」纪律。
4. **`01-全景全书` · `#sec-1-4`/`#sec-4-3` 与 `03-工程精要` · `#sec-4-1`**：遗漏多项具体抓手——**30–50 个工具定义**退化阈值与按意图分组（L148）、**10 条黄金样本**与事件时间戳回放（L104、L108）、**`/skill-creator` 与 `/skill-doctor`**（L160–L161）、**`single-agent-loop-kit`** 及四枚 `/claude-api` 命令（L169–L174）、子代理作工具的 **3 类残留失效**与 full handoff 边界（L124–L132）。
5. **`01-全景全书` · `#sec-1-4`**：未注明原文 L76 的模型代际前提——**Opus 4.5** 起单循环跃迁，**Opus 5.5 / Fable 5.1 不可关闭 thinking**，且僵化多 Agent 会阻碍模型升级。
6. **`02-产品精要` · `#sec-3-4`**：可补「工具级明文拒绝权限使单入口兼容不同权限用户」（L150）对无权限提示 UX 的要求，以及中央小团队审查跨部门 Skill 对一致性的意义（L80、L144）。

---

## 8. 互动学习素材雏形

### 反例场景：「首轮 10/10 通过就全量上线」

团队把「订单查询」和「物流追踪」两个子 Agent 折成 Skill + MCP 工具后跑了一遍 10 条 Eval：延迟降 35%、10/10 通过，当晚全量上线。次日线上客诉爆发：遇到「加急件明天能否送到」，主 Agent 查完订单“已发货”后有近半概率直接作答，跳过物流查询送达日期。这正是 `Anth-22`（L138–L140）警示的**翻转退化**——局部提速打坏了原链路，单次运行未必能发现。

### 证据判断题

> 某企业有 4 个按部门拆分的客服子 Agent，以及 1 个每晚并发扫描 8 国法规网站的长尾调研子 Agent。按 `Anth-22`，哪项改造最符合证据？
> - **A.** 全部折进单主循环，并去掉权限校验。
> - **B.** 先建端到端 Eval（哪怕 10 条黄金样本起步），把高频互调的 4 个客服子 Agent 分阶段折叠（作工具或转 Skill + 按意图分组 MCP 工具）并多次运行查翻转；保留并行且上下文可丢弃的 8 国调研为子 Agent。
> - **C.** 把 4 个部门 Prompt 拼成一个总 Prompt，接口不到 100 个就不开 Tool Search。
> - **D.** 把客服子 Agent 改成工具调用即达成零损耗终态，不必再验折叠成 Skill。

<details>
<summary>点击查看答案与解析</summary>

**正确答案：B**。① 遵循 Eval 先行、渐进折叠与重复运行查翻转（L104、L136–L140）；② 4 个紧耦合部门子 Agent 适合折叠，8 国调研符合「并行 + 用完即弃上下文」保留判准（L47、L118）。A 违背保留条件与工具级权限原则；C 是 Frankenprompt 且忽略 **30–50 个**工具阈值（L64、L148）；D 忽略工具调用过渡态仍残留 3 类失效（L128–L132）。
</details>

### 可动手小练习：15 分钟折叠前体检卡

选出项目里最常串联的一对子 Agent（`A → B`）：① 列出 A→B 转述中被省略的 3 类关键信息；② 逐条核对 `Anth-22` 三条保留判准（L46–L48），全 `否` 才进候选池；③ 写 10 条黄金样本（含 2 条专门防「拿到 A 后跳过 B」的必经链路），标明每条跑 ≥3 次；④ 把步骤/判断拆入 `SKILL.md`、数据/动作/前置条件/权限拆入 MCP 工具，检查工具数是否低于 30–50。

---

## 9. 2026-12 终局回望校准

> **校准档位**：`T3-2026年底终局校准与前沿底座` ｜ **基准日**：2026-12-21 ｜ **厂内纵深**：[Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **按上下文切分优于按部门墙切分**：子代理的价值在独立干净窗口与并行探索，而非映射组织架构；按部门拆常驻子代理会触发康威定律与 5 类失效（上下文损耗、蔓延、Frankenprompt、局部 Eval、Latency 叠加）。
2. **默认单主循环 + 渐进式披露**：以薄工具层、`SKILL.md` 与 `Tool Search` 按需加载规则和接口，减少转述失真，并显著降低跨代际迁移成本（与 `Anth-21` Unhobbling 合流）。
3. **三条保留判准持久成立**：仅当「上下文膨胀致可测退化」「并行需用完即弃的新窗口」「工具选择困难或提示词规则冲突」至少命中一项时，才引入子代理。
4. **端到端 Eval + 多次运行查翻转**：折叠优化必须在黄金样本上重复采样查链路翻转（如查订单后跳过物流专家），不可凭单次全绿或局部高分上线。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

`Anth-22` 推翻了 2024–2025 年「复杂任务默认拆多专家子 Agent 再套编排器」的旧教条（对照 [Anth-02](../anthropic/Anth-02-multi-agent-research-system.md)），但自身也隐含强模型、普通业务权限与匿名个案前提；切到弱模型、高隔离或大规模并发发版时需重测：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| 单主循环质量与延迟双优（约快 `2×`） | 依赖 **Opus 4.5 / 5.5 / Fable 5.1**（后两者禁关 thinking），正文缺对照分母 | **方向成立、需重测**：与 [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) 强制委派 `+~55%` 同向；弱模型/私有化部署须重测折叠拐点 | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[Anth-02](../anthropic/Anth-02-multi-agent-research-system.md) |
| 「>80% 提示词精简」 | Claude Code 面向新模型的规则瘦身 | **收窄口径**：只删过时助推词与冗余指令，不削弱验证 Hook、沙盒与 CI 脚手架 | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| 「30–50 常驻工具退化阈值」 | 企业 MCP 经验区间，未区分工具相似度与模型版本 | **经验值非硬上限**：[Anth-06](../anthropic/Anth-06-advanced-tool-use.md) 在 58 工具/~55K Token 已建议超 10K Token 或 10+ 工具即开 Tool Search；新模型宜按实测路由准确率触发 | [Anth-06](../anthropic/Anth-06-advanced-tool-use.md)、[Anth-07](../anthropic/Anth-07-code-execution-with-mcp.md) |
| 工具内明文拒绝替代按权限拆 Agent | 普通业务 RBAC/ABAC 与可信调用链 | **边界收窄**：防注入、不可信代码或凭据隔离须靠 OS 沙盒与外置代理，不可用软拒绝替代强隔离 | [Anth-13](../anthropic/Anth-13-claude-code-sandboxing.md)、[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)、[OAI-11](../openai/OAI-11-dns-sandbox-escape.md) |
| 中央小团队统审全司 Skill/Tool/Eval | 组织规模可控且配套 CI 门禁 | **下代模型重测**：随上下文容量与原生路由提升，重测人工把关与自动化门禁 + `/skill-doctor` 的分工 | [Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md)、[Goog-07](../google-cloud/Goog-07-agent-factory-harnesses.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [OAI-14 · Agents API 中的多 Agent 协作](../openai/OAI-14-agents-api-multi-agent.md) | OpenAI · 2026-09-10 | **分歧**：默认开放 `max_concurrent_subagents=6` 与异构子模型，但共享文件系统且直继 MCP 凭据 | 只读并行降本用 `OAI-14` 并严审凭据继承；强耦合对话折回 `Anth-22` |
| [Goog-01 · 如何选择 Agent 系统的设计模式](../google-cloud/Goog-01-choose-agentic-design-pattern.md) | Google Cloud · 2026-11-13 | **张力**：系统枚举确定性/动态/正交多模式，企业云语境下易惯性先拆多 Agent | 用 `Goog-01` 判是否需 Agent，再用 `Anth-22` 三判准防过度拆分 |
| [DS-02 · Super-agent 设计探索](../deepseek/DS-02-super-agent-architecture.md) | DeepSeek · 2026-10-31 | **互补**：轻模型 Router（Slow Path）+ 订阅直通 Worker（Fast Path）突破同步单会话 | 同步问答用 `Anth-22`；持续在线多 Thread 引入双通道 |
| [MiniMax-01 · Harness 效率工程](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) | MiniMax · 2026-12-08 | **共识**：非劣效门禁下兼顾 Token 效率与「人类注意力税」，同用 Tool Search/PTC | 折叠验收须将人工排查成本纳入上线门禁 |
| [Anth-25 · 动态工作流](../anthropic/Anth-25-dynamic-workflows-claude-code.md) | Anthropic · 2026-06-02 | **厂内互补**：按任务现场生成 `agent()`/`parallel()`/`pipeline()` 临时扇出 | 一次性并行用临时脚本，避免沉淀常驻子代理群 |

另参见 [Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)、[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) 与 [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1「待跨篇复核问题」逐条核定：**

1. **`Anth-02`→`21`→`22`→`25` 自洽吗？** **自洽**。[Anth-02](../anthropic/Anth-02-multi-agent-research-system.md)（Opus 4+Sonnet 4）的 `+90.2%` 仅限可高度并行的广度研究（`4×/15×` Token）；[Anth-25](../anthropic/Anth-25-dynamic-workflows-claude-code.md) 将其转为临时脚本扇出；`Anth-22` 与 [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)（Opus 4.6→5→5.5 / Fable 5→5.2）口径虽细部代号略异，但结论一致：强模型下强制委派反成负收益（`+~55%`）。
2. **`Anth-06/07/08/23` 的工具阈值与 `>80%` 精简有否冲突？** **无冲突**。[Anth-06](../anthropic/Anth-06-advanced-tool-use.md)（10K Token/10+ 工具）与 [Anth-07](../anthropic/Anth-07-code-execution-with-mcp.md)（`150K→2K` 省 `98.7%`）控 Token 账；`Anth-22` 的「30–50 个」标定路由退化区；[Anth-08](../anthropic/Anth-08-equipping-agents-for-the-real-world-with-agent-skills.md)（Level 1 ~100 Token/个）为 `Anth-21/22` 删 `>80%` 提示词及 [Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) 精简 `CLAUDE.md` 提供底座。
3. **`OAI-14`/`Goog-01` 是哲学分歧还是形态差异？** **兼有**：`OAI-14` 属托管云运行时把并发子代理原语化（形态差异）；`Goog-01` 缺折叠反思易诱发惯性拆分（习惯张力）。
4. **「工具明文拒绝」与安全隔离如何划界？** **严格二分**：业务 RBAC/ABAC 由工具明文拒绝保单入口；对抗性越界（[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)）、审批疲劳 `93%`（[Anth-14](../anthropic/Anth-14-claude-code-auto-mode.md)）、凭据外置沙盒（[Anth-13](../anthropic/Anth-13-claude-code-sandboxing.md)）及 DNS 逃逸（[OAI-11](../openai/OAI-11-dns-sandbox-escape.md)）必须靠内核/网络硬隔离。

**升级后三书与综合母稿落位**：**01-全景全书** [1.4](../../../docs/01-全景全书.md#sec-1-4) · [1.5](../../../docs/01-全景全书.md#sec-1-5) · [4.3](../../../docs/01-全景全书.md#sec-4-3) ｜ **02-产品精要** [3.4](../../../docs/02-产品精要.md#sec-3-4) · [4.1](../../../docs/02-产品精要.md#sec-4-1) · [11.1](../../../docs/02-产品精要.md#sec-11-1) ｜ **03-工程精要** [4.1](../../../docs/03-工程精要.md#sec-4-1) ｜ [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

**互动模块点子：「子代理折叠模拟器与翻转探测器」**
- **用户操作**：在含 3 个部门客服子代理 + 8 国法规并行调研的混合系统中，逐个切换折叠回主循环、调整常驻工具数（`12` vs `48`）与 Tool Search，并切换 Eval 采样次数（`N=1` vs `N=5`）。
- **认知反转**：折叠耦合客服后延迟骤降约 `~2×`，`N=1` 显示 `10/10` 全绿；切到 `N=5` 立刻标红暴露「查订单跳过物流」的 `1/2` 翻转退化；若强折 8 国并行调研，上下文污染条与失败率飙升，直观印证「该折则折、该留则留、多跑验过」。
