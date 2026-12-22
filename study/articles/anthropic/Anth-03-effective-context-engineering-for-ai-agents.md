---
id: "Anth-03"
vendor: "Anthropic"
title_zh: "如何为 Agent 设计有效的上下文"
title_en: "Effective context engineering for AI agents"
published_at: "2025-09-29"
era: "E2 (2025.09–2026.01)"
kind: "engineering"
domains:
  - "D2-循环与上下文工程"
  - "D3-检索与长期记忆"
  - "D5-长程框架与运行时"
  - "D9-效率与注意力经济学"
official_url: "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents"
raw_path: "raw/anthropic/03-effective-context-engineering-for-ai-agents.md"
assets_count: 2
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-03 · 如何为 Agent 设计有效的上下文

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| **中文标题** | 如何为 Agent 设计有效的上下文 |
| **英文原题** | Effective context engineering for AI agents |
| **厂商 / 作者** | Anthropic（Applied AI 团队：Prithvi Rajasekaran、Ethan Dixon、Carly Ryan、Jeremy Hadfield 等） |
| **发布日期与代际** | `2025-09-29` · `E2 (2025.09–2026.01)` |
| **资料类型** | `engineering`（工程方法论与心智模型文章） |
| **架构域** | `D2-循环与上下文工程`、`D3-检索与长期记忆`、`D5-长程框架与运行时`、`D9-效率与注意力经济学` |
| **官方原文外链** | [Effective context engineering for AI agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) |
| **本地原文链接** | [原文](../../../raw/anthropic/03-effective-context-engineering-for-ai-agents.md)（158 行，23,253 B，完整归档） |
| **本地附件 / 图表** | [03-00.webp](../../../raw/anthropic/assets/03-00.webp)（Prompt vs Context Engineering）、[03-01.webp](../../../raw/anthropic/assets/03-01.webp)（Calibrating the system prompt） |
| **现行三书映射** | `01-全景全书`：[2.3](../../../docs/01-全景全书.md#sec-2-3)、[2.4](../../../docs/01-全景全书.md#sec-2-4)、[3.1](../../../docs/01-全景全书.md#sec-3-1)（另见 0.3、2.5、10.2） · `02-产品精要`：[≈4.4](../../../docs/02-产品精要.md#sec-4-4)（索引映射为上下文交接，正文未点名引用） · `03-工程精要`：[2.1](../../../docs/03-工程精要.md#sec-2-1) |

## 1. 30 秒导读与问题语境

**核心论点**：当应用形态从单轮分类/生成走向多轮、长时程运行的自主 Agent，工程重心必须从「雕琢提示词措辞（Prompt Engineering）」升级为「在每一轮推理前策展并维护整个 Token 状态（Context Engineering）」。受限于 Transformer 的成对注意力成本与训练分布，上下文是边际收益递减的有限「注意力预算」；优秀上下文工程的唯一准则是：**找出能最大化预期结果概率的最小高信号 Token 集合**。

**历史语境（2025 年 9 月）**：这篇由 Anthropic Applied AI 团队在 Sonnet 4.5 与 Claude Developer Platform 上下文管理能力（工具结果清理、公开测试版 Memory Tool）同期发布的文章，承接了 `Anth-01`（Workflow vs Agent）与 `Anth-02`（多 Agent 研究系统）以及 `Anth-05`（工具编写）。值得注意的是，原文明确把 Anthropic 自身对 Agent 的定义进一步收敛为 Simon Willison（2025-09-18）的极简表述：**LLM 在循环中自主使用工具（LLMs autonomously using tools in a loop）**。全文没有堆砌跑分榜，而是为一线工程师提供了一套贯通「静态构件校准 → 运行时动态检索 → 长程任务状态接力」的完整心智模型。

**现行摘要核对**：原索引一句话摘要「上下文有限，按需调取证据，用笔记和压缩保留长任务中的关键决定」准确抓住了资源约束与三大支柱，但略过了文中另外三个极具工程杠杆的判断——**Context Rot 是性能渐变而非硬断崖**、**System Prompt 的 Goldilocks Zone 与代表性少样本原则**，以及**多 Agent 架构（子 Agent 上下文隔离）**作为长程任务的第三根支柱。

## 2. 原文核心架构与机制拆解

### 2.1 从 Prompt Engineering 到 Context Engineering 的范式跃迁

原文先给出精确定义：
- **Context（上下文）**：每次从 LLM 采样时实际传入窗口的全部 Token 集合。
- **Prompt Engineering**：聚焦于如何编写和组织指令（尤其是系统提示词），典型场景是一次性（one-shot）分类或文本生成，属于**离散任务**。
- **Context Engineering**：在 LLM 推理期间，围绕全部可能进入窗口的信息（系统指令、工具定义、MCP 接口、外部数据、消息历史、记忆文件等），持续进行策展（curation）与维护的策略集合。Agent 在循环中每一轮都会产出可能对下一轮有用的新数据，因此上下文工程是**迭代、逐轮发生的动态闭环**，工程师需要学会「在上下文中思考（thinking in context）」——即把模型此刻可见的整体状态与其可能激发的行为联系起来。

```mermaid
flowchart LR
    subgraph Pool["每轮演化的候选信息池 (Possible Context)"]
        D["Doc (文档库)"]
        T["Tool (工具集 / MCP)"]
        M["Memory file (记忆文件)"]
        I["Comprehensive instructions (完整说明)"]
        K["Domain knowledge (领域知识)"]
        H["Message history (消息历史)"]
    end

    Pool -->|"Curation (逐轮策展: 高信号最小集)"| Win

    subgraph Win["受限上下文窗口 (Attention Budget)"]
        SP["System prompt (恰当高度)"]
        D1["Doc 1 / Doc 2"]
        M1["Memory file"]
        T1["Tool 1 / Tool 2"]
        UM["User message"]
        MH["Message history (精简/压缩后)"]
    end

    Win --> LLM["LLM 推理采样"]
    LLM -->|"直接回复"| AM["Assistant message"]
    LLM -->|"工具调用"| TC["Tool call"]
    TC --> TR["Tool result (新增环境反馈)"]
    TR -->|"写回下一轮候选池"| H
```

### 2.2 底层约束：Attention Budget 与 Context Rot

原文从三个层面解释为何「盲目等待更大上下文窗口」并不能消除上下文污染问题：
1. **注意力预算（Attention Budget）的心理类比**：正如人类工作记忆容量有限，LLM 在解析大量上下文时会消耗有限的注意力预算；每塞入一个新 Token 都会摊薄预算，呈现出收益递减。
2. **Transformer 的 $n^2$ 成对关系稀释**：在自注意力机制下，长度为 $n$ 的序列允许每个 Token 关注其余所有 Token，形成 $n^2$ 组两两关系。随着上下文变长，模型准确捕捉这些成对关系的能力被拉薄，形成「窗口容量」与「注意力聚焦」之间的天然张力。
3. **训练分布与位置编码插值的局限**：预训练语料中短序列占比远高于超长序列，使模型针对长距离跨上下文依赖的训练经验与专用参数更少；位置编码插值（position encoding interpolation）虽能让模型处理超出原生长度的序列，却会带来一定程度的 Token 位置理解退化。

**关键定性**：这些因素造成的是**性能渐变（performance gradient）而非硬断崖（hard cliff）**。长窗口下模型依然很强，但在信息检索精度和长程推理锐度上会相较短上下文系统性滑坡——即 Chroma 研究揭示的 **Context Rot（上下文腐烂）**。

### 2.3 有效上下文的四项核心解剖件

围绕「最小高信号 Token 集合」原则，原文逐一拆解了静态与半静态上下文构件：

| 构件 | 核心设计原则 | 典型失效模式 | 原文给出的实操解法 |
|---|---|---|---|
| **System Prompt** | **恰当高度（Right Altitude / Goldilocks Zone）**：既足够具体以有效引导行为，又足够灵活以保留强模型的启发式判断空间 | 两端极端：① 过度硬编码脆弱的 `if-else` 流程，维护成本爆炸；② 过度空泛、错误假设模型共享隐式业务语境 | 用 XML 标签（如 `<background_information>`、`<instructions>`）或 Markdown 标题（`## Tool guidance`、`## Output description`）分节；先在最强可用模型上跑**极简提示词**，再根据实测失败模式补充清晰规则与示例 |
| **Tools（工具契约）** | 定义 Agent 与信息/行动空间的契约，必须兼顾**返回结果省 Token**与**引导高效行为** | **工具集臃肿、职责重叠**，制造模糊决策点。原文判断基准：「如果人类工程师都无法明确判断某场景该调哪个工具，就不能指望 AI Agent 做得更好」 | 遵循最小可用工具集（minimal viable tool set）：自包含、容错稳健、意图清晰、入参具描述性且无歧义；精简工具集也有助于长对话中的上下文维护与裁剪 |
| **Examples（少样本示例）** | 示例之于 LLM 如同「一图胜千言（pictures worth a thousand words）」 | 把所有边界情况（edge cases）塞成冗长的规则清单 | 精选少量**多样化、具代表性（diverse, canonical）**的示例来清晰传达期望行为，而非穷举例外 |
| **Message History / 整体状态** | 信息丰富但保持紧凑（informative, yet tight） | 放任历史无节制堆积、挤占注意力预算 | 移交下一层的动态检索与长程治理机制处理 |

> **原文易被误读的限定语**：文中特意括注 **`minimal does not necessarily mean short`（最小化并不必然等于短）**——为了确保行为达标，依然必须在一开始给足必要信息；精简针对的是冗余与噪音，而不是牺牲关键前提。另外，随着模型变强，XML vs Markdown 这类**精确排版格式本身的重要性很可能正在下降**。

### 2.4 运行时上下文获取：Pre-inference RAG、Just-in-Time 与 Hybrid

随着行业转向自主循环范式，原文把上下文获取策略划为三档连续谱：

1. **推理前预检索（Embedding-based pre-inference retrieval）**：当前许多 AI 原生应用采用的经典做法，在推理启动前基于嵌入相似度预先召回并注入重要片段。优势是低延迟，弱点是易遭遇索引过期、复杂语法树失真以及塞入冗余材料。
2. **即时探索（Just-in-Time context）**：不在前置阶段预处理全部数据，而是仅在上下文里保留**轻量标识符（lightweight identifiers）**——如文件路径、已存查询、网页链接——让 Agent 在运行时通过工具动态拉取。Claude Code 分析大型数据库与代码库时正是如此：写出定向查询、落盘结果，再用 `head`、`tail` 等 Bash 命令剖析大数据，从不把完整数据对象搬进上下文。
   - **元数据的隐性引导价值**：目录层级、命名规范、文件大小与时间戳本身就是高密度信号。原文举了一个极具体的例子：`tests/` 目录下的 `test_utils.py` 与 `src/core_logic/` 下的同名文件含义截然不同；文件大小暗示复杂度，时间戳可作为相关性代理。
   - **渐进式披露（Progressive disclosure）**：每次工具交互产出的上下文都会指导下一步决策，让 Agent 像人类依靠文件系统、收件箱和书签那样逐层拼出理解，仅在工作记忆中保留必要子集。
   - **明确代价与风险**：运行时探索**比预计算检索更慢**；同时需要有主见的工程设计（opinionated engineering）提供合适工具与导航启发式，否则 Agent 会误用工具、误入死胡同或漏掉关键信息。
3. **混合策略（Hybrid strategy）**：启动时预加载少量高频核心信息换取速度，其余内容留给运行时自主探索。Claude Code 就是典型 Hybrid：直接把 `CLAUDE.md` 注入开局上下文，同时用 `glob`、`grep` 即时检索代码文件，绕开陈旧索引与复杂语法树维护难题。原文还指出，在**内容变化较慢的领域（如法律、金融）**，Hybrid 策略可能尤为合适。

### 2.5 长程任务的三大上下文工程支柱

对于持续数十分钟至数小时、总 Token 远超单窗口上限的长程任务（如大型代码库迁移、全面研究项目），原文指出单靠「等更大窗口」无法消除上下文污染，必须依赖三类专门技术：

```mermaid
flowchart TD
    LH["长程任务 (Token 总量 > 窗口上限 / 数十分钟至数小时)"]
    LH --> C["1. Compaction (压缩接力)"]
    LH --> N["2. Structured Note-taking (结构化笔记)"]
    LH --> S["3. Sub-agent Architectures (子 Agent 架构)"]

    C --> C1["适用: 需要大量来回交互、维持对话流"]
    C --> C2["机制: 总结并重开新窗口; Claude Code = 摘要 + 最近访问的 5 个文件"]
    C --> C3["最轻安全形态: Tool Result Clearing (清理早期原始工具输出)"]

    N --> N1["适用: 里程碑清晰的迭代开发与长周期探索"]
    N --> N2["机制: 写到窗口外持久化 (to-do / NOTES.md / Memory Tool), 按需读回"]
    N --> N3["案例: Claude playing Pokémon 跨数千步追踪进度/地图/策略"]

    S --> S1["适用: 可并行探索的复杂研究与分析"]
    S --> S2["机制: 主 Agent 高层统筹, 子 Agent 在干净窗口深挖"]
    S --> S3["比例: 子 Agent 消耗数万+ Token, 仅回传 1,000–2,000 Token 浓缩摘要"]
```

三者的关键工程细节如下：
- **Compaction（压缩）**：当对话逼近窗口上限时，将历史内容浓缩摘要并开启新上下文窗口。Claude Code 的实现是让模型汇总保留**架构决策、未解 Bug 与实现细节**，丢弃冗余工具输出，并在新窗口中带入**压缩摘要 + 最近访问的 5 个文件**。调优压缩提示词必须**先追召回（maximize recall）再提精度（improve precision）**——先确保复杂 Agent 轨迹中的关键细节不丢失，再逐步削掉多余表述。最安全、最轻量的起步手段是 **Tool Result Clearing（工具结果清理）**：深埋在历史里的原始工具返回既然已经被消化，就没有必要反复留在窗口里。
- **Structured note-taking（结构化笔记 / Agentic Memory）**：让 Agent 定期把状态写入窗口外的持久介质（如 Claude Code 的待办清单、自定义 `NOTES.md`，或 Claude Developer Platform 同期公测的基于文件的 Memory Tool），并在后续或重置后按需读回。在非编码案例 **Claude playing Pokémon** 中，Agent 在**未获任何记忆结构提示**的情况下，自发跨数千游戏步记录精确计数（如 *"for the last 1,234 steps I've been training my Pokémon in Route 1, Pikachu has gained 8 levels toward the target of 10."*）、绘制探索地图、标记关键成就并总结属性克制策略，在上下文重置后依然能接续数小时的练级或迷宫探索。
- **Sub-agent architectures（子 Agent 架构）**：通过干净、隔离的上下文窗口实现关注点分离。主 Agent 维持高层规划与最终综合，专业子 Agent 深入执行搜索与技术探索——子 Agent 内部可能消耗数万甚至更多 Token，但最终只向主 Agent 返回 **1,000–2,000 Token** 的高度浓缩摘要。搜索细节被物理隔绝在子窗口内，从而保护主窗口的注意力预算。

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：`Anth-03` 属于工程方法论与架构心智模型文章，**正文内部未包含受控对比基准测试（benchmark table）或消融实验**。下表忠实列出文中出现的全部量化参数、工程实现值与定性案例证据，避免将外链文章（如 `Anth-02` 的具体增益数字）误归到本篇正文名下。

| 实验 / 案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| **Transformer 注意力配对规模** | 序列长度 $n$ 的自注意力两两关联 | 短序列上下文 | 产生 $n^2$ 组 pairwise relationships（概念推导） | `L54` | 理论复杂度说明，不等同于特定模型的实际推理账单或延迟曲线 |
| **Context Rot（引用 Chroma）** | Needle-in-a-haystack 类基准 | 短上下文表现 | Token 越多，准确召回率越低；呈现性能渐变而非硬断崖（不同模型斜率不同） | `L50–58` | 原文仅定性转引 Chroma 研究，未给出具体模型得分、长度阈值或曲线数值 |
| **Claude Code 压缩策略** | 长程编码会话接近窗口上限时 | 无压缩撞上限 | 摘要保留架构决策/未解 Bug/实现细节 + **最近访问的 5 个文件** | `L116` | 经验启发值；未报告「5 个文件」相比 3 个或 10 个文件的消融收益 |
| **Claude playing Pokémon** | 非编码长程游戏（数千步 / 数小时） | 仅靠上下文窗口保存状态 | 无记忆结构提示下自发维护计数（例：**Route 1 训练 1,234 步、皮卡丘升 8 级/目标 10 级**）、地图与战斗策略，跨重置维持连贯性 | `L128–130` | 单一展示性直播案例，无成功/失败率统计与跨游戏泛化实验 |
| **Sub-agent 压缩回传比** | 复杂研究与分析任务中的子任务探索 | 单 Agent 把全部探索塞入主窗口 | 子 Agent 消耗**数万+ Token（tens of thousands or more）**，仅回传 **1,000–2,000 Token** 摘要；称相较单 Agent 有「显著提升」 | `L136–138` | 正文未直接给出提升百分比（需回溯 `Anth-02` 核实口径）；未报告 Token 总账单代价 |

### 3.2 原文图表与本地资产索引

| 资产路径 | 原图标题 | 图示内容与核心论证 | 关键细节核对 |
|---|---|---|---|
| [03-00.webp](../../../raw/anthropic/assets/03-00.webp) | `Prompt engineering vs. context engineering` | 对比单轮查询与多轮 Agent 的上下文管理范式差异，直观呈现 `Curation`（策展）如何作为循环节点运转 | 左侧单轮窗口仅含 `System prompt` + `User message` → `Assistant message`；右侧从含多份 `Doc`、`Tool`、`Memory file`、`Comprehensive instructions`、`Domain knowledge`、`Message history` 的候选池中经 `Curation` 选入子集进入带剪刀标识（有限窗口）的 `Context window`；LLM 输出 `Assistant message` 或 `Tool call`，后者产生的 `Tool result` 回流至候选池 `Message history` |
| [03-01.webp](../../../raw/anthropic/assets/03-01.webp) | `Calibrating the system prompt` | 用同一业务场景（**Claude's Bakery 客服 Agent**）直观展示系统提示词光谱的左/中/右三档校准 | 顶部红-绿-红渐变条标示 `Too specific` / `Just right` / `Too vague`。**左（过死板）**：强制枚举 5 类 intent 标签、规定提问次数（如 `incident_resolution` 问 3 个、`general_inquiry` 不追问）、穷举升级清单、`5/7` 条件判定及 5 步重下单剧本。**中（恰当高度）**：清晰角色与可用系统、目标说明、4 步 `Response Framework` 与 5 条 `Guidelines`（含明确 `human_assistance` 升级边界与共情要求）。**右（过空泛）**：仅 3 句品牌口号加「必要时升级人工」 |

### 3.3 重要外部链接与延伸资源

原文正文共引用 **16 个有效独立外部资源**（另有两个原文链接瑕疵记录于表后说明）：

| # | 资源 / 标题 | URL | 在原文中的作用 |
|---|---|---|---|
| 1 | Anthropic Prompt Engineering Overview | https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview | 界定传统 Prompt Engineering 的方法论范围 |
| 2 | Model Context Protocol (MCP) Intro | https://modelcontextprotocol.io/docs/getting-started/intro | 说明 Agent 上下文状态涵盖的工具与外部协议来源 |
| 3 | Andrej Karpathy — Context engineering "art and science" | https://x.com/karpathy/status/1937902205765607626?lang=en | 引用行业对 context engineering 的简洁定位 |
| 4 | Chroma Research — Context Rot | https://research.trychroma.com/context-rot | 支撑「Token 越多、准确召回越弱」的核心实证前提 |
| 5 | 人类有限工作记忆容量研究（SAGE Journals） | https://journals.sagepub.com/doi/abs/10.1177/0963721409359277 | 为 LLM「attention budget」提供人类认知类比 |
| 6 | *Attention Is All You Need*（arXiv:1706.03762） | https://arxiv.org/abs/1706.03762 | 解释 Transformer 全局自注意力架构来源 |
| 7 | Hugging Face — Attention Is All You Need 博客 | https://huggingface.co/blog/Esmail-AGumaan/attention-is-all-you-need | 辅助说明成对 Token 注意力（$n^2$）机制 |
| 8 | 位置编码插值论文（arXiv:2306.15595） | https://arxiv.org/pdf/2306.15595 | 说明长窗口外推带来的 Token 位置理解退化 |
| 9 | Anthropic — *Writing tools for AI agents*（Anth-05） | https://www.anthropic.com/engineering/writing-tools-for-agents | 延伸阅读工具设计准则（低重叠、清晰参数、省 Token） |
| 10 | Anthropic — *Building effective AI agents*（Anth-01） | https://www.anthropic.com/research/building-effective-agents | 回溯 Workflow vs Agent 二分法，铺垫定义演变 |
| 11 | Simon Willison — Agents 定义博文（2025-09-18） | https://simonwillison.net/2025/Sep/18/agents/ | 引用「LLM 在循环中自主使用工具」的极简定义 |
| 12 | Claude Code 产品页 | https://www.anthropic.com/claude-code | Just-in-Time、Hybrid 与 Compaction 的代表性落地案例 |
| 13 | Anthropic News — Context management | https://www.anthropic.com/news/context-management | 对应 tool result clearing 与 memory tool 公测发布公告（原文 `L120`/`L132` 分用 https/http 两次引用） |
| 14 | Twitch — Claude plays Pokémon | https://www.twitch.tv/claudeplayspokemon | 非编码场景下结构化笔记跨重置维持策略的演示 |
| 15 | Anthropic — *Multi-agent research system*（Anth-02） | https://www.anthropic.com/engineering/multi-agent-research-system | 延伸阅读 Sub-agent 隔离上下文架构与研究任务表现 |
| 16 | Memory and context management Cookbook | https://platform.claude.com/cookbook/tool-use-memory-cookbook | 面向开发者的记忆与上下文管理实操代码指南 |

> **原文归档链接异常注记**：① `L102` 的 `[CLAUDE.md](http://claude.md)` 系编辑器对文件名自动补链所致，并非有效网页资源；② `L132` 的 `[Sonnet 4.5 launch](https://www.anthropic.com/effective-context-engineering-for-ai-agents)` 误指向本篇自身 slug，查阅 Sonnet 4.5 发布信息应以第 13 项新闻页为准。

## 4. 产品与 UX 视角提炼

1. **「可控但不过度僵化」的客服与业务助手体验**（源自 `03-01.webp` Claude's Bakery 对照）：把业务规则写成机械的「追问 3 题 / `5/7` 条件判定 / 死板标签」剧本，容易在真实用户的非标准表达下卡死或答非所问；相反，采用「角色 + 可用工具 + 4 步响应框架 + 明确人工升级红线（法律、过敏/健康紧急情况、超政策退款）」的中等高度设计，能让 Agent 兼顾共情、灵活追问与安全兜底。
2. **用即时探索换准确性时，要正面处理延迟预期**：Just-in-Time 策略避免把过期索引结果强塞给用户，但原文明确提醒它「比预计算检索更慢」。在产品界面上，把 Agent 正在逐层查目录、读片段、筛选日志的过程表达为轻量进度线索，比让用户面对漫长空白等待更符合心理预期；而对内容变更不频繁的法律、金融产品，Hybrid 预加载可以改善首轮响应速度。
3. **长任务连贯性的产品心智锚点是外部可读写状态**：Claude Code 的待办清单与 `NOTES.md` 证明，用户真正需要的「无上限持续感」来自可持久化、可检查的阶段笔记，而不是要求产品永不重置上下文。跨会话或压缩之后，能否延续目标、未解问题与里程碑，直接决定了用户是否敢把数小时任务托付给 Agent。
4. **工具数量过多会同时损害产品理解与模型决策**：既然「人类工程师都分不清该调哪个工具时，Agent 也做不好」，面向生态或插件市场的产品不应默认把全部连接器全量暴露在当前对话中，而应围绕用户当前工作流收敛出最小可用工具集。

## 5. 工程与生产落地提炼

1. **系统提示词校准 SOP（迭代做加法，而非预写大百科）**：
   - 先用当前最强可用模型配合**极简但信息充分**（minimal ≠ short）的系统提示词跑通首轮测试；
   - 按结构分节（XML 标签或 Markdown 标题），把不可妥协的边界写清，用少量多样化、代表性 Few-shot 示例替代冗长边界清单；
   - 只针对实测中真实出现的失败模式增补指令，避免提前臆想几十条 `if-else` 规则。
2. **工具接口契约检查清单**：
   - 逐一审查工具集是否存在功能重叠与模糊触发边界；
   - 约束工具返回值保持 Token 高效（避免倾倒全量原始对象），配合 `head`/`tail`、`grep`、`glob` 等原语做分片探索；
   - 尽量利用文件系统与资源的元数据（路径层级、命名规范、大小、时间戳）作为免费上下文信号。
3. **长程任务的阶梯式治理选型**：
   - **第一杠杆（最低风险）**：启用 **Tool Result Clearing**，清理历史深处已被模型消化的原始工具返回，再考虑全量摘要压缩。
   - **对话流密集型任务**：采用 **Compaction**。提示词调优方法论是**在复杂真实 Trace 上先最大化召回（保住架构决策、未解 Bug、实现细节），再迭代提升精度去冗余**；可借鉴 Claude Code「压缩摘要 + 最近访问的 5 个文件」的保留策略。
   - **里程碑清晰的迭代任务**：采用 **Structured Note-taking**（`NOTES.md`、待办清单或文件型 Memory Tool），把关键进度、依赖和验证结论落到窗口外，按需读回。
   - **可并行分解的复杂研究/分析**：采用 **Sub-agent 隔离架构**，主 Agent 握规划与综合，子 Agent 吃掉数万 Token 原始检索细节，严格约束仅回传 1,000–2,000 Token 浓缩摘要。
4. **检索架构务实选型**：不要把所有场景押注在离线 Embedding RAG 上。代码库与高动态环境优先评估 Just-in-Time 或 Hybrid（开局放 `CLAUDE.md` 类轻量地图 + 运行时按需探索）；静态或低频变更领域（如法律、金融）保留预检索 + 自主探索的 Hybrid 路线，遵循「先做最简单能跑通的方案（do the simplest thing that works）」。

## 6. 原文局限、隐含前提与未决问题

1. **缺少定量实验与成本账单**：全文未提供不同压缩策略、不同保留文件数（如 5 个 vs 2 个/10 个）、不同工具集规模以及 Sub-agent vs 单 Agent 在成功率、延迟和总 Token 成本上的对照表。
2. **未讨论 Prompt Caching 与前缀稳定性**：文中推荐逐轮策展（curation）和深度清理工具结果（tool result clearing），但**完全没有分析改写中段历史对 Prompt Cache 命中率、TTFT 与账单的反噬效应**。这是工程落地中极其关键的权衡维度。
3. **未定义「压缩失真」与「笔记幻觉」的防护机制**：Structured Note-taking 假设 Agent 写下的笔记足够准确（Pokémon 案例偏正向展示），但没有讨论当 Agent 误判事实并写入 `NOTES.md` 后，如何在后续跨重置轮次中被发现与纠正；同样，也没有给出防止「反复对摘要做摘要」造成关键细节蒸发的护栏。
4. **高度依赖强模型前提与隐性人工调优**：原文多次强调「随着模型变强，减少预设工程、放权自主探索」，隐含假设是运行的是前沿强模型（如发布当期的 Sonnet 4.5）；对于小模型或垂直弱模型，Just-in-Time 探索的迷路成本与死循环风险可能显著高于预检索 RAG。
5. **缺少安全与权限隔离视角**：在引入文件系统访问、`head`/`tail`、外部网页链接和持久化 Memory Tool 时，原文未触及提示词注入、记忆投毒、多租户上下文隔离或越权读取等安全问题。
6. **未给出可操作的观测指标**：文章指明了「高信号最小 Token 集合」的北极星，却没有提出如何在线量化信号密度、检测 Context Rot 是否已发生，或评估一次 Compaction 是否丢失了关键决定。

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **`01-全景全书`**（核查行 64、246–275、291–315、320、337–340、1068）：
  - `§2.3`（行 246–258）：准确提炼了从 Prompt 到 Context Engineering 的范式跃迁、$n^2$ 注意力稀释、预训练短序列偏差、Context Rot、「最小高信号 Token 集合」目标与 Goldilocks Zone（Right Altitude）两极对比。
  - `§2.4`（行 267–274）：把 Tool Result Clearing 归纳为最安全轻量手段，并吸收了压缩时「先保召回再精炼冗余」的原则。
  - `§2.5`（行 294）：准确借用 Anth-03 的信息密度思想，区分「阅读原文」与「让原文常驻上下文」。
  - `§3.1`（行 337–340）：覆盖了 Just-in-Time 轻指针、文件夹/大小/时间戳元数据线索以及 Hybrid（`CLAUDE.md` + `glob`/`grep`）方案。
  - `§0.3` 与 `§10.2` 的索引摘要定位准确。
- **`02-产品精要`**（核查行 211–224）：
  - `§4.4` 讨论了上下文中断后应向用户展示什么状态、未验产物与生效禁令，与 Anth-03 的跨重置笔记目标一致，但**正文未点名引用 `Anth-03`**（引用的是 `OAI-01`、`Anth-09`、MiniMax、DS-08、OAI-06、DS-07）。
- **`03-工程精要`**（核查行 106）：
  - `§2.1` 有一句话点到 Anth-03：「Anth-03 讨论如何维持高价值上下文。合起来看，性能优化有两条互补路径。先减少无用输入，剩下必须反复出现的部分才值得做稳定前缀。」

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · `§2.3`（补强）**：遗漏了 `Anth-03` 中 4 个极具价值的原味细节：① 位置编码插值（`arXiv:2306.15595`）导致的**性能渐变而非硬断崖**定性；② **`minimal does not necessarily mean short`** 的关键防误读注记，以及「最强模型 + 极简起步 → 按失败模式迭代补充」的操作顺序；③ **Tools 章节的判别金句**（「人类工程师分不清该调哪个工具，Agent 也不能」）与 **Few-shot「一图胜千言」反穷举边界原则**；④ `03-01.webp` 中 **Claude's Bakery** 具体的三档客服提示词对照案例。
2. **`01-全景全书` · `§2.4`（补强）**：表格中提到了压缩与外部持久化，但漏掉了 `Anth-03` 明确的**三类长程技术分工判据**（Compaction 适合大量来回对话流；Note-taking 适合里程碑清晰的迭代开发；Sub-agent 适合可并行深挖的研究分析，且明确写出「数万 Token → 1,000–2,000 Token」摘要比例），以及 Claude Code 压缩后保留**「最近访问的 5 个文件」**的具体做法和 **Pokémon 无提示自发记笔记**的案例定位。
3. **`01-全景全书` · `§3.1`（口径校准 + 补强）**：行 338 称 Anthropic 在 Claude Code 中验证了 Just-in-Time 与 Hybrid 的「**压倒性优势**」，**语气明显强于 `Anth-03` 原文**。原文明确提醒运行时探索**更慢**、需要有主见的导航工程否则易走死胡同，且指出法律/金融等变化较慢领域可能更适合 Hybrid。此外，建议补上 **Agent 定义演变**（`Anth-01` → 引用 Simon Willison 极简定义）与 **Progressive disclosure** 原词，以及标注 `Anth-03` 本身**无定量对比表**的证据级别。
4. **`02-产品精要` · `§4.4` 及相关章节（补强）**：虽然索引将 `Anth-03` 映射至 `≈4.4`，正文却完全没有引用它，导致错失三条来自原文的纯产品洞察：① **延迟 vs 新鲜度**的 UX 权衡（Just-in-Time 更慢但少过期）；② 运行中的 **to-do / `NOTES.md` 作为用户可检视的进度锚点**（不仅限于崩溃恢复页）；③ Claude's Bakery 展示的「死板流程剧本 vs 明确升级红线+灵活回应」体验对比。
5. **`03-工程精要` · `§2.1` 及压缩/工具相关小节（补强）**：目前仅一笔带过，遗漏了原文最可直接落地的工程配方：① **Compaction Prompt 调优流程**（基于复杂 Trace 先最大化召回、再优化精度）；② **Claude Code 的 `摘要 + 最近 5 个文件` 经验规则**；③ **文件系统元数据（`tests/test_utils.py` vs `src/core_logic/test_utils.py`、大小、时间戳）作为零额外成本的导航信号**；④ `Anth-03` 与 `OAI-08` 在「中间清理工具输出（Tool Result Clearing）」与「保持前缀缓存稳定」之间存在的真实张力，建议在 §2.1/§2.2 显式点明而非默认二者天然一致。

## 8. 互动学习素材雏形

### 反例场景：「全量预塞 + 死板剧本」导致的双重崩盘
某团队上线「企业合同审查 Agent」，为了防止模型漏掉规则，把 40 页公司合规手册、120 个细粒度 API 工具 Schema、过去 200 条历史合同审核记录全部一次性塞进首轮上下文，并在 System Prompt 里写死 18 条 `if-else` 条款路由（例如「如果涉及跨境且金额超过门槛，先调 tool_12 再问用户 3 个固定问题」）。上线后发现：① 模型频繁把功能重叠的 `search_clause_v2` 和 `lookup_legal_term` 混淆；② 长合同后半段的关键免责条款召回率骤降；③ 遇上非标准表达的用户诉求时，Agent 机械追问 3 题引发投诉。

**诊断要点**：该设计同时违背了 `Anth-03` 的三项核心原则——**忽略 Attention Budget 引发 Context Rot**、**工具集臃肿且职责重叠**、**System Prompt 滑向 `Too specific` 极端**。更合理的设计是：精简出最小可用工具集 + 把手册留作 Just-in-Time / Hybrid 按需检索（法律场景尤为契合 Hybrid）+ 用 4 步框架与明确人工升级红线重写 System Prompt，仅附 2–3 个典型合同审查示例。

### 证据判断题
**题目**：某工程师在方案评审中宣称：「Anthropic 的《Effective context engineering for AI agents》已经通过受控基准实验证明，Just-in-Time 即时探索在延迟、准确率和 Token 成本上全面碾压预检索 RAG，因此所有企业知识库都应该立刻下线向量索引。」——请判断该说法是否被 `Anth-03` 原文支持，并说明理由。

**答案与解析**：**不支持（严重误读）**。原因有三：
1. **无受控基准实验**：`Anth-03` 是一篇工程方法论与心智模型文章，全文未发布 Just-in-Time 对比 RAG 的定量跑分或消融表。
2. **明确指出了更慢的代价**：原文 `L100` 明写 `runtime exploration is slower than retrieving pre-computed data`，且缺乏良好工具与启发式引导时可能误用工具、误入死胡同。
3. **主张按任务选择 Hybrid 而非一刀切**：原文 `L102–104` 强调自主度边界取决于任务属性，Claude Code 自身采用的是 Hybrid（预置 `CLAUDE.md` + 运行时 `glob`/`grep`），且专门指出法律、金融等动态性较低的领域可能更适合混合策略。

### 可动手小练习（30 分钟）
任选你正在使用或开发的一个多轮 Agent（代码助手、客服或研究助手），做一次 **「上下文减脂审计」**：
1. 导出一次完整 10+ 轮失败或变钝的 Trace，逐段标注每类 Token 占比（System Prompt / Tools / 预加载文档 / 历史工具原始返回 / 对话消息）。
2. 对照 `03-01.webp` 的三档光谱，找出 System Prompt 中 **2 条过于死板的 `if-else` 微操** 和 **1 条过于空泛的口号**，改写为「框架 + 红线 + 1 个代表性 Few-shot 示例」。
3. 标记出工具列表中 **职责最容易混淆的 2 个工具**，按「人类工程师能否一眼区分」准则写下合并或重命名方案。
4. 为该 Trace 模拟一次第 8 轮的 **Tool Result Clearing + 压缩交接**，写出一份不超过 300 字的交接摘要，并核对它是否保住了：核心决策、未解问题、关键文件路径/标识符（含最近使用的 5 个关键对象）。

## 9. 2026-12 终局回望校准

> **校准视角（2026-12-21 · T1）**：`Anth-03` 奠定了“上下文工程”框架。站在 2026 年底回看，其底层物理约束几乎全部留存，但三条具体解药（原地清理工具输出、无监督自发笔记、常驻子代理隔离）均已被缓存账单、记忆失真事故与 Unhobbling 实证显式收窄。

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **注意力预算与 Context Rot**：即便 `DS-15` 等将窗口推至 1M，“Token 越多信号越稀释”仍成立；**最小高信号 Token 集合**仍是第一准则。
2. **Progressive Disclosure 按需发现**：用 `CLAUDE.md`、文件元数据与 Tool Search 延迟加载替代全量内联。`MiniMax-01` 证实 Tool Search 在 M3.1-Flash、DeepSeek-V4.1-Flash-1017、M4 上均保留物理红利（`G_tok = 2.02 / 1.85 / 1.87`）。
3. **低重叠工具边界**：常驻工具超 `30–50` 个仍拉低选型准确度，须对人类一眼可分、按需暴露最小集。
4. **外置持久化真值**：支撑长任务连续性的是窗口外可审计状态（从 `NOTES.md` 演进为 `Anth-24` 不可变 `Transcript` 与 `Anth-11`/`DS-18` 三元解耦）。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

`Anth-03` 诞生于 Sonnet 4.5 与 MCP 早期扩张期，未提供定量基准与缓存账单，其四处具体做法在 2026 年底被同厂 `Anth-21`–`24` 与跨厂缓存/推理文献显式修正或收窄：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **Tool Result Clearing 是“最安全、最轻量”的第一杠杆** | 未计入 Prompt Caching 前缀匹配与推理端 KV 复用成本 | **收窄（须护缓存）**：中段原地删除/改写工具结果会击穿精确前缀缓存并引发重算账单；必须改为**会话/压缩边界批处理**，或在窗口内保持只追加（append-only）、前缀字节冻结 | [OAI-08](../openai/OAI-08-prompt-caching-201.md)、[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md)、[DS-14](../deepseek/DS-14-paper-deepseek-v3.2.md) |
| **Goldilocks Zone 靠“极简起步 + 按失败模式补全说明”** | 针对 2025 年需步骤引导的 Sonnet 4.5，且默认规则只会越补越准 | **方向反转（黄金区左移）**：强推理常开模型（Opus 5 / 5.5 等）上旧补丁变为历史摩擦；Claude Code 删除 `>80%` 系统提示词无损，助推词反增 `+~11%` 成本、验证仪式 `+~23%` | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| **Structured Note-taking（以 Pokémon 自发笔记为标杆）** | 仅展示强模型正向案例，假设笔记准确且无并发写入冲突 | **重大补强（须配纠错与隔离）**：`Sonnet 3.7` 自发建 `413` 文件仅获 `1` 徽章；Mt. Moon 错笔记叠加工具盲区导致连掉悬崖 `3` 次；LAB 多 Agent 并发覆写仅存 `41/57`。必须改为**宽泛写入 + 离线 Dreaming**，顶层 `MEMORY.md` 限 `200` 行/`25 KB` | [Anth-24](../anthropic/Anth-24-components-of-agent-memory.md) |
| **Sub-agent 上下文隔离是长程任务三大支柱之一** | 沿用 `Anth-02` 广度研究假设，未量化协调失真与延迟税 | **大幅收窄（默认回单主循环）**：按部门/规则墙拆子代理诱发 5 类失效（传话失真、Frankenprompt、单主循环约快 `2×`）；仅在**上下文膨胀退化、并行用完即弃窗口、工具/提示冲突** 3 条件下保留子代理 | [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) |
| **Just-in-Time 探索 vs 预检索 RAG** | 隐含运行前沿强模型；文章无受控延迟与成本对照 | **细化为三层选型**：小库 `<200k` 直入模；高动态代码库用 JIT（仍须补延迟预期提示）；跨文档大库用 **Wiki + Search**（Stainless `54%→61%` 且省 `~20k/题`），单文档忌强建 Wiki | [Anth-24](../anthropic/Anth-24-components-of-agent-memory.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [OAI-08 · 提示词缓存进阶](../openai/OAI-08-prompt-caching-201.md) | OpenAI · `2026-03-25` | **关键反例/约束**：强调序列化前缀静态优先、历史与工具结果**只追加**，揭示随意原地清理历史会击穿缓存（最高可损 `80%` TTFT / `90%` 输入折扣） | 清理动作推迟到压缩窗口重建点；静态工具与目录置前并按会话冻结字节 |
| [MiniMax-01 · 面向 Agent 效率的 Harness 工程](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) | MiniMax · `2026-12-08` | **量化补完与分歧校正**：用 `45` 点敏感网格与预注册非劣效门禁补齐本文缺失的账单视角；证实**窗口冻结**将前缀一致性从 `0%` 拉至 `100%`（降本 `-94.7%` / `-95.9%`），而 `0.6 L_max` 早压缩必须配检索否则得分跌回 `0.47` | 勿只看单轮上下文长度，同步审计缓存命中率 `κ_j`、后台压缩成本与检索兜底 |
| [DS-15 · DeepSeek-V4 技术报告](../deepseek/DS-15-paper-deepseek-v4.md) | DeepSeek · `2026-04-27` | **底层架构分歧**：不靠纯应用层删减对抗长上下文，而是在模型与推理层以 `1M` 窗口 + 稀疏注意力协同压 KV，并将工具模式升级为**跨用户轮永久保留完整推理**（对照 `DS-14` 遇新 `user` 即清空） | 选型前先核对模型的 Role 与推理保留契约；强原生工具协议模型勿套用旧版清空逻辑 |
| [DS-17 · DeepSeek-V4.1-Flash 技术报告](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) | DeepSeek · `2026-09-17` | **系统级补位**：以 `10%` Host DRAM 池 + `n_win=128` Bounded Replay 将 KV 压至 `890 B/tok`，并给出墙钟时限下的多 Agent 初步实验（提醒未做等成本对照） | 评估长上下文成本时区分“应用层策展省 Token”与“推理引擎层压 KV”；多 Agent 必须补等成本核验 |
| [OAI-05 · 如何让 Codex 持续推进长任务](../openai/OAI-05-run-long-horizon-codex.md) | OpenAI · `2026-03-27` | **同向共识**：以 `plans.md` + `implement.md` 外置里程碑、验收命令与停机修复规则，与本文 Structured Note-taking 共同验证“外部文档锚定长程状态” | 将笔记模板收敛为**可验证里程碑 + 验收命令**，避免纯叙事日志漂移 |

> 本厂脉络全史请参阅：[Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 遗留 4 项跨篇复核问题逐条解答**：

1. **Tool Result Clearing 与 Prompt Caching 的冲突**：冲突真实存在。`OAI-08` 要求历史只追加，`MiniMax-01` 实测关闭窗口冻结会在 `150k` 历史下单轮多付 `~120k` 加权 Token，`DS-14`→`DS-15` 也印证乱清历史会破坏连续性。**折中方案**：日常只追加保缓存，仅在压缩边界或异步压缩（配检索兜底）批量清理过期载荷，并同步盯缓存命中率与延迟。
2. **「最小化 ≠ 短」与模型升级后删减提示词**：`Anth-21`/`23` 证实，曾补救旧模型短板的步骤微操、`IMPORTANT/MUST`、验证仪式与 `<brainstorm>`/`think` 在强推理模型上变为摩擦（Claude Code 删 `>80%` 无损，`CLAUDE.md` 删 `6` 类冗余）。**口诀**：判断类提示随代际做减法，Deny/沙盒/Stop Hook/CI 等环境约束做加法。
3. **Structured Note-taking 失败边界与记忆污染**：`Anth-24` 给出三组反例——`Sonnet 3.7` 建 `413` 文件零推进；Mt. Moon 错笔记叠工具盲区致掉崖 `3` 次；LAB 并发覆写仅存 `41/57`。**治理范式**：`Transcript` 作不可变真值源，笔记降为派生视图，采“宽泛写入 + 离线 **Dreaming** 五功能”；高精确场景改单写者一页 + 逐字引用（`57/57`）。
4. **Sub-agent 回摆与取舍**：行业已回摆至单主循环默认优先。`Anth-22` 揭露组织墙拆分 5 类失效（客户实测单主循环约快 `2×`），`Anth-21` 测得强制委派 `+~55%` 无增益。**保留子代理仅限三门槛**：可测上下文膨胀、真并行用完即弃窗口、工具/提示冲突；其余用 `Skills + Tool Search`。

**升级后「一全两精」精确落位与跨厂综合**：
- **01-全景全书**：[2.3](../../../docs/01-全景全书.md#sec-2-3)（注意力预算与黄金区） · [2.4](../../../docs/01-全景全书.md#sec-2-4)（清理/压缩/笔记/子代理分工） · [3.1](../../../docs/01-全景全书.md#sec-3-1)（JIT 与 Hybrid 检索演进）
- **02-产品精要**：[≈4.4 上下文交接](../../../docs/02-产品精要.md#sec-4-4)（延迟 vs 新鲜度 UX 与外部状态锚点）
- **03-工程精要**：[2.1](../../../docs/03-工程精要.md#sec-2-1)（上下文瘦身与前缀缓存稳定协同）
- **跨厂综合母稿**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

**互动学习网站模块点子：「缓存悬崖模拟器：清理工具输出 vs 冻结前缀窗口」**
- **用户操作**：在一个 `15` 轮、`150k` 历史的代码 Agent 账单沙盘里，用户可切换三种策略滑块——① 第 `6` 轮原地启用 `Tool Result Clearing` 删掉 `40k` 历史 JSON；② 保持窗口只追加 + 工具/技能目录字节冻结；③ 在 `0.6 L_max` 边界做异步压缩（开关“配检索回溯”）。并可一键切换“Sonnet 4.5 弱提示”与“强推理模型去冗余提示”。
- **观察到的认知反转**：用户直觉上以为第 `6` 轮“删掉 40k 废输出”立刻省钱，结果曲线瞬间跳红——精确前缀缓存命中率从 `100%` 跌破阈值，后续轮次计费权重反而暴涨（再现 `MiniMax-01` 约 `~120k` 加权 Token 的反噬）；而切换“窗口冻结 + 边界压缩”后，只有**同步打开检索兜底**时得分才保住不跌回 `0.47`，直观破除“省 Token = 省钱 = 无损”的三重误区。
