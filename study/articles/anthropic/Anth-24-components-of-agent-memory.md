---
id: "Anth-24"
vendor: "Anthropic"
title_zh: "Agent 记忆由什么组成"
title_en: "The components of agent memory"
published_at: "2026-11-06"
era: "E4 (2026.08–2026.12)"
kind: "engineering"
domains:
  - "D3-检索与长期记忆"
  - "D2-循环与上下文工程"
  - "D6-评测与自进化飞轮"
  - "D9-效率与注意力经济学"
official_url: "https://www.anthropic.com/research/components-of-agent-memory"
raw_path: "raw/anthropic/24-components-of-agent-memory.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-24 · Agent 记忆由什么组成

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | Agent 记忆由什么组成 |
| 英文原题 | The components of agent memory |
| 厂商 / 作者 | Anthropic（撰写：Lance Martin；编辑：Caitlin Love、Tom Chivers、Rebecca Hiscott、Jake Eaton、Blake Wilson；图表：Monika Tuchowska） |
| 发布日期与代际 | 2026-11-06 · `E4 (2026.08–2026.12)` |
| 资料类型 | `engineering`（官方研究博客 / 评测与架构总结） |
| 架构域 | `D3-检索与长期记忆`、`D2-循环与上下文工程`、`D6-评测与自进化飞轮`、`D9-效率与注意力经济学` |
| 官方原文外链 | [https://www.anthropic.com/research/components-of-agent-memory](https://www.anthropic.com/research/components-of-agent-memory) |
| 本地原文链接 | [原文](../../../raw/anthropic/24-components-of-agent-memory.md)（196 行，26,820 B，采集于 2026-12-19） |
| 本地附件 / 图表 | 无本地图片附件（原文正文共引用 Figure 1–15，Markdown 采集稿保留了图注文本，未嵌入图床文件） |
| 现行三书映射 | [01-全景全书](../../../docs/01-全景全书.md#sec-3-3) §3.3、§3.4（及表 0.2、§10.1/10.2）；[02-产品精要](../../../docs/02-产品精要.md#sec-7-1) §7.1、§7.4；[03-工程精要](../../../docs/03-工程精要.md#sec-3-6) §3.6 |

---

## 1. 30 秒导读与问题语境

原文开篇借用克尔凯郭尔的名言：“生活只能*向后*理解，但必须*向前*度过。”这正是 AI Agent 记忆设计的核心困境：**Agent 只能在当下执行任务时写入记忆，却无法预知未来哪条信息会真正有用、哪条笔记其实是错的或即将过期。**

针对这一矛盾，Anthropic 给出了一个受神经科学“海马体快速编码 + 离线睡眠重放巩固至新皮层”启发的分工框架，并结合 Letta / UC Berkeley 的 `sleep-time compute` 与 Google 的 SLEEP 框架，将后台离线整理称为 **Dreaming（梦境整合）**。全文通过三组递进实证——**CL-Bench 1.0 数据库问答、Pokémon Red 长程游戏（含 Mt. Moon 错记忆陷阱）、以及企业级/法务文档 Wiki 构建（Stainless 内部语料 + 并购 24 题 + Harvey LAB）**——回答了两个核心问题：

1. **会话内写入（Memory Notes）能走多远？** 随模型代际演进，Claude 已经从“盲目归档一切”或“只提未经验证的猜测”，进步到能主动判断显著性（Salience）并闭合“失败—假设—验证—规则”学习闭环；对前沿强模型，过度僵化的写入规则反而会削弱收益。
2. **会话外离线整理（Dreaming）到底贡献了什么？** 原文将 Dreaming 的具体能力拆解为五项：**对照原始 Transcript 纠错、构建互联 Wiki 等新表征、把高价值笔记提升至顶层预加载层、围绕特定目标与指令迭代记忆结构、以及跨会话巡检补缺（修复断链与缺失索引）**。

阅读本文需要抓住它的边界声明：Anthropic 明确把 **Agent Memory** 限定为“从经验（用户交互与任务执行）中获得、跨会话保留、以可读上下文形式保存的知识”，**排除**权重更新（weights）、单会话上下文内学习（in-context learning）以及为续跑上下文而做的摘要压缩（compaction）。

---

## 2. 原文核心架构与机制拆解

### 2.1 双阶段记忆分工与分层读写拓扑

原文描述的记忆系统由 **“会话内在线编码”** 与 **“会话间离线 Dreaming”** 两条通路组成，并通过三层存储结构协同：底层是不可变的原始 **Session Logs / Transcripts（事实真值来源）**，中层是按需读取/检索的 **Memory Directory & Representations（散落笔记与互联 Wiki）**，顶层是每次新会话启动时由 Harness 预先注入的 **Injected Context（受严格长度约束的入口索引，如 Claude Code 的 `MEMORY.md` 前 200 行或 25 KB）**。

```mermaid
flowchart TD
    subgraph Online["会话内在线路径 (Live Session)"]
        U["用户与任务环境"] --> A["Claude Agent 主循环"]
        A -->|"记录动作与输出 (含显著性标记)"| T["底层: Session Logs / Transcripts"]
        A -->|"即时写入经验规则 (Memory Notes)"| M["中层: Memory Directory (笔记目录)"]
        I["顶层: Injected Context (如 MEMORY.md ≤ 200行/25KB)"] -->|"新会话启动前由 Harness 预加载"| A
        M -->|"按需读取 / 搜索 (Read / Search)"| A
        W["中层衍生: Linked Wiki (互联知识页)"] -->|"作为地图导航 + 配合 Search"| A
    end

    subgraph Offline["会话间离线路径 (Dreaming / Sleep-time Compute)"]
        T -->|"回看日志作为 Ground Truth"| D["Dreaming 整理流程 (后台异步算力)"]
        M --> D
        D -->|"1. 纠错重写错误笔记"| M
        D -->|"2. 增量构建 / 合并去重 / 核对出处"| W
        D -->|"3. 晋升精简规则并下沉细节留链"| I
        D -->|"4. 围绕特定目标与指令迭代结构"| W
        D -->|"5. 二次巡检修复断链并补建索引"| W
    end
```

### 2.2 概念边界：什么是 Agent 记忆，什么不是

| 机制 | 是否属于本文 Agent Memory | 原因（据原文 §Memory notes） |
|---|---|---|
| 跨会话保存、供后续读取的上下文文件（如笔记目录、Wiki、数据库） | **是** | 来自交互与任务经验，跨会话持久存在，可被读取和修订 |
| 权重更新（Weights） | 否 | 属于训练阶段改变模型内部参数 |
| 上下文内学习（In-context learning） | 否 | 仅发生在单次对话窗口内 |
| 上下文压缩（Compaction） | 否 | 用摘要替代旧轮次以在单个新窗口中继续工作，而非跨会话经验沉淀 |

### 2.3 在线写入侧的三大机制

#### (1) 记忆作为预测与学习闭环（CL-Bench 1.0）
写入规则是对“未来会再遇到”的预测。在 CL-Bench 1.0 数据库问答（每题开新会话、共享记忆目录、答后告知真值）中，五代模型呈现清晰阶梯：
- **Sonnet 4.6**：能生成错因理论，但目录散落多个文件，内容是**未检验的猜测**。
- **Opus 4.7**：整合为**单一参考文档**，开始标注已核实/未确认。
- **Sonnet 5**：收到反馈后标 confirmed，答错时补写修正。
- **Opus 5**：**首次闭合学习循环**，条目含规则、**验证依据**、过往答案及**踩坑警告（traps）**。
- **Opus 5.5 / Sonnet 5.5**：同样闭环，挂记忆得分与 Opus 5 相当，但**无记忆基线略高**。

#### (2) 显著性判断（Pokémon Red）
约 10,000 步快照对比显示，记什么决定记忆是助力还是累赘：
- **Sonnet 3.7**：把战斗、道具、NPC 与屏幕可见的金钱/坐标逐一建档，共 **225 目录 / 413 文件**，仅得 **1 徽章**；第 10,000 步附近启动第 4 个“master”目录，**17 步建 6 删 9、游戏零操作**。
- **Fable 5**：只记屏幕不显式的策略、规划与实测规则，共 **`global.md` 仪表盘 + `locations/`、`gameplay/` 2 目录 9 文件**，得 **4 徽章**（如连扔 7 球抓鲤鱼王失败后记下：“连败 3 颗以上改变按键时序，插入额外 wait”）。
- **Opus 5.5**：维持精简目标/下一步笔记并随进程改写，最终通关。

#### (3) 引导策略（Steering）
- **旧模型需过程引导**：Sonnet 4.6 无提示读记忆 `<50%`，加“先读记忆再测假设”提示后得分**接近翻倍**；Sonnet 5 无提示主动读记忆 **9/10**。
- **强模型忌硬规则**：仅告知有记忆目录即可提升 Opus 4.7/5；强加 **“record only failures / 只记失败”** 反而使记忆增益大幅缩水。因此前沿模型只给宽泛目标，把显著性判断交还模型。

### 2.4 离线 Dreaming 的五大功能

```mermaid
flowchart LR
    D["Dreaming 离线整合"] --> C1["1. 纠错自愈<br/>(对照 Transcript 验证)"]
    D --> C2["2. 构建新表征<br/>(维护互联 Wiki)"]
    D --> C3["3. 层级晋升<br/>(顶层精简 + 细节下沉)"]
    D --> C4["4. 目标聚焦<br/>(按任务迭代构库指令)"]
    D --> C5["5. 跨会话补缺<br/>(巡检断链与补建索引)"]
```

1. **纠错自愈**：对照原始 Transcript 验证会话笔记，纠正错记或环境漂移（如 Mt. Moon 陷阱，见 §3.1）。
2. **构建新表征**：借鉴 Karpathy 的 LLM Wiki，用互相链接的页面作知识地图。Stainless 实验由 Opus 5 经 **128 个顺序会话**（**shared log** 协调）增量构建；Wiki **与 Search 配合最优**，单文档直搜任务无明显增益，且某 LAB 任务出现 Wiki **大于原文件**的博尔赫斯地图膨胀。
3. **层级晋升**：把关键笔记提至顶层由 Harness **上下文注入**，但有三项代价：占 Token、错笔记污染全会话、**过长降低遵循度**。因此顶层需做减法留链，如 Claude Code 仅加载 `MEMORY.md` 前 **200 行或 25 KB**。
4. **目标聚焦与指令迭代**：结构随产品目标而变（如 Claude Duet 围绕被服务者组织）。LAB 收购合同中，初始泛化指令致多 Agent 并发写同一共享表并互相覆写，仅存 **41/57（72%）** 事实；经“反思失败 → 改指令 → 重建 Wiki”闭环改为**“一合同一页、单 Agent、逐字引用”**后升至 **57/57（100%）**。
5. **跨会话补缺**：second dreaming pass 扫视全局，修复了 **9 条指向缺失页面的断链**（重指同文档已有页），并新增 **3 个页面（含索引页）**。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **数据口径说明**：本地 Markdown 采集稿不含嵌入式图片（Figure 1–15），因此图中柱状图/折线图未在正文以文字打印的具体百分比不在本表臆测，严格仅采信正文与图注明文给出的数值。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| **CL-Bench 1.0 数据库问答（模型演进）** | 跨题新会话 + 持久记忆目录（Claude Managed Agents）；答后反馈真值；比较 Sonnet 4.6 / Opus 4.7 / Sonnet 5 / Opus 5 / Opus 5.5 / Sonnet 5.5 | 同模型无记忆（stateless）基线 | 正文未打印具体总分数字（见原站 Figure 3）。质性结论：Opus 5 首次闭合学习循环；Opus 5.5 / Sonnet 5.5 挂记忆与 Opus 5 相当，无记忆基线略高 | §Memory can be a prediction (L56–70); Figure 3 | 依赖“答后即时告知正确答案”的监督反馈，开放生产环境往往缺少明确 Grader |
| **CL-Bench 1.0（提示引导干预）** | 测试“主动读记忆+测假设”提示（左）与固定规则 `record only failures`（右） | 无额外规则引导的同模型记忆基线 | **Sonnet 4.6**：无提示读记忆 `<50%`，加提示后分数**接近翻倍**；**Sonnet 5**：无提示主动读记忆 **9/10**；**Opus 4.7 / Opus 5**：加“只记失败”规则后**失去大部分记忆增益** | §Steering Claude to write memory (L90–102); Figure 5 | 未公布题目总数与置信区间；说明干预方向高度依赖模型代际，不可把旧模型 prompt 套给前沿模型 |
| **Pokémon Red 记忆显著性对比** | 约 10,000 步快照；单次运行（one run each）对比 Sonnet 3.7 vs Fable 5；另有 Opus 5.5 完整运行 | 彼此对照（同游戏环境与记忆目录接口） | **Sonnet 3.7**：**413 个文件 / 225 个文件夹**，**1 枚徽章**（第 10,000 步附近连续 17 步建 6 删 9、零游戏动作）；**Fable 5**：**9 个文件 / 2 个文件夹 + `global.md`**，**4 枚徽章**；**Opus 5.5**：精简笔记，**通关游戏** | §Claude has learned to judge salience (L72–88); Figure 4 | 每个模型仅报告单次运行轨迹（one run each），存在随机性与版本差异，不可直接当作稳定期望值 |
| **Pokémon Red · Mt. Moon 错记忆纠偏** | 在 Managed Agents 挂载记忆目录运行；含误记“精灵中心在东侧”的初始记忆 | Raw memory（未纠错笔记）与 No memory（无记忆） | **Raw memory**：掉下不可逆单向悬崖 **3 次**，触发放弃念头后被自动催促退回 Pewter City，**未到达 Cerulean City**；**No memory**：同样未过山；**Dreaming 纠错后**：核对 Transcript 修正位置，重进山洞并**到达 Cerulean City** | §Dreaming can correct memory (L104–122); Figures 6–8 | 单一关键案例；且同时叠加了**导航工具未显示单向落差**的观测盲区，属于“工具盲区 × 错误记忆”复合失效 |
| **Stainless 企业内部语料 Wiki 构建** | Anthropic 收购公司约 **350,000 文件 / 420M Token** 内部文档；**25 道评测题**；Opus 5 经 **128 个顺序会话**（shared log 协调）增量构建 Wiki | Search-only 基线（纯搜索工具） | 纯 Search：**53%**；纯 Wiki：随 2→128 轮从 **13% → 48%**；**Wiki + Search**：随 Wiki 成长从 **54% → 61%**，且每题平均**省 ~20,000 Token** | §Dreaming can build new memory representations (L130–136); Figure 10 | 题集仅 25 题；未披露 128 轮 Dreaming 离线构库总算力与成本账单，也未说明文档随时间更新时的再同步开销 |
| **并购文档 24 题评测** | 多为公开披露文件，共 **24 题**，其中超过一半需跨多文档整合信息，许多需判断或数学计算 | Search-only（直接文件搜索） | 跨文档/需判断计算子集（Figure 11 红/橙线）：Wiki **87%** vs 纯 Search **73%** | §Dreaming can build new memory representations (L140–142); Figure 11, left | 仅汇报特定子集得分（未写明红/橙线对应精确题数与总 24 题均分）；偏静态披露文档场景 |
| **Harvey LAB · 单文档检索与 Wiki 膨胀** | 依据一组文档生成法律简报并按评分标准打分 | Search-only / 原始文件体积 | 单文档即可检索的任务：**无明确收益**；另一任务：**Wiki 体积超过原始文件本身**（博尔赫斯地图陷阱） | §Dreaming can build new memory representations (L144–146); Figures 11 (right) & 12 | 原文未给出该两项 LAB 任务的具体分数差或体积膨胀倍率，属定性反例 |
| **Harvey LAB · 收购合同条款提取（目标聚焦）** | 模拟公司收购合同集；按 **57 条**被评分合同条款统计进入 Wiki 的数量及简报达标率 | 泛化构库指令（多 Agent 并发写同一张共享条款表） | 初始共享表：**41/57（72%）**（因并发覆写与过度汇总丢失条款）；经“反思—改指令—重建”后（**一合同一页、单 Agent、逐字引用**）：**57/57（100%）** | §Dreaming can focus memory on a specific goal (L162–172); Figure 14 | 高度依赖逐字引用的合同场景，推广到需要跨文档抽象的综合任务时需另行权衡 |
| **Harvey LAB · 二次 Dreaming 巡检补缺** | 对已有 LAB Wiki 执行 second dreaming pass | 首轮构库后 Wiki | 修复 **9 条**指向缺失页面的断链（重指已有同文档页），新增 **3 个页面**（含索引页） | §Dreaming can fill in gaps (L174–180); Figure 15 | 未公布二次巡检后的下游简报评分变化与额外算力耗时 |
| **Claude Code Auto Memory 注入上限（工程参数）** | 生产产品默认启动预加载机制 | 全量加载 auto memory | 仅预加载 `MEMORY.md` 的前 **200 行或 25 KB** 作为顶层索引 | §Dreaming can promote notes up the memory hierarchy (L154) | 属特定产品的工程折中值，并非跨产品普适最优常数 |

### 3.2 原文图表与本地资产索引

本地采集稿 [`raw/anthropic/24-components-of-agent-memory.md`](../../../raw/anthropic/24-components-of-agent-memory.md) **无本地图片附件**（`assets_count: 0`）。下表依据原文正文引用与图注还原全部 **15 张图表（Figure 1–15）** 所回答的问题；如需核对原图数值细节，需访问官方原文页面。

| 图号 | 原文定位 | 该图回答什么问题 |
|---|---|---|
| Figure 1 | L36, L40 | 离线 Dreaming 如何纠错、建笔记、生成新表征并塑造下次会话预加载内容（总览架构图） |
| Figure 2 | L48, L50 | 会话中 Claude 如何标记显著事件并写入记忆目录（Memory notes 机制图） |
| Figure 3 | L64, L68, L92 | CL-Bench 数据库任务上，六款模型“挂记忆 vs 无记忆”得分对比与闭环能力演进 |
| Figure 4 | L74, L80 | Pokémon Red 中 Sonnet 3.7（225 目录 / 413 文件）与 Fable 5（2 目录 / 9 文件 + `global.md`）记忆树对比 |
| Figure 5 (left/right) | L94, L96, L100 | 左：Sonnet 4.6 加/不加记忆使用提示的得分差；右：强制“只记失败”后各模型记忆增益变化 |
| Figure 6 | L108, L110 | Dreaming 回看 Transcript 校验并修正记忆笔记的工作流示意 |
| Figure 7 | L114, L116 | Mt. Moon 场景轨迹对照：错笔记导致走向错误出口掉崖 vs 纠错后返洞 |
| Figure 8 | L122, L186 | Pokémon Mt. Moon 结果曲线/对比：Dreaming 到达下一城 vs Raw memory 与 No memory 均受困 |
| Figure 9 | L126, L128 | Dreaming 构建互联表征（如 Wiki）的概念示意图 |
| Figure 10 | L132, L136, L188 | Stainless 35 万文件实验：2 轮 vs 128 轮 Wiki 图谱密度可视化 + 25 题得分随会话数爬升曲线 |
| Figure 11 (left/right) | L140, L142, L144 | 左：并购 24 题中多文档/计算题 Wiki（87%）胜纯 Search（73%）；右：单文档 LAB 任务无显著增益 |
| Figure 12 | L144, L146 | 博尔赫斯地图反例：LAB 任务上生成的 Wiki 体积反超原始文件 |
| Figure 13 | L150, L156 | 记忆层级金字塔：顶层预加载 Injected context，下层按需 Read/Search |
| Figure 14 (left/right) | L164, L166, L178 | 收购合同 57 条关键事实留存对照：左（共享表并发覆写 41/57）vs 右（单页逐字引用 57/57） |
| Figure 15 | L178, L180 | 二次 Dreaming 巡检前后 Wiki 图谱对比（修复 9 条断链 + 增建 3 页含索引） |

### 3.3 重要外部链接与延伸资源

原文正文共引用 **22 处内联链接（21 个独立 URL）**，覆盖神经科学、睡眠计算研究、Anthropic 产品文档/Cookbook、评测基准与开源仓库：

| 类别 | 资源 / 标题 | URL | 在原文中的作用 |
|---|---|---|---|
| 神经科学 | McClelland, McNaughton & O'Reilly (1995) 海马体互补学习系统 | [stanford.edu](https://stanford.edu/~jlmcc/papers/McCMcNaughtonOReilly95.pdf) | 支撑海马体快速编码与新皮层慢速整合的类比 |
| 神经科学 | *Science* (2024) 经验选择性巩固 | [science.org](https://www.science.org/doi/10.1126/science.adk8261?referrer=https%3A%2F%2Fwww.google.com%2F) | 佐证只有部分经验会被巩固进长期知识 |
| 神经科学 | *Nature Communications* (2018) 静息态离线重放 | [nature.com](https://www.nature.com/articles/s41467-018-06213-1) | 佐证安静休息期间的经验重放 |
| 神经科学 | *Nature Neuroscience* (2019) 记忆蒸馏与整合 | [nature.com](https://www.nature.com/articles/s41593-019-0467-3) | 佐证经验逐步整合进新皮层 |
| 神经科学 | *Nature* (1997) 化学信号标记重要记忆 | [nature.com](https://www.nature.com/articles/385533a0) | 类比会话内对显著事件的即时打标（replay 优先级） |
| AI 研究 | Letta / UC Berkeley · Sleep-time compute | [arxiv.org/abs/2504.13171](https://arxiv.org/abs/2504.13171) | 提出利用交互空闲时间重组上下文的直接先导工作 |
| AI 研究 | Google Research · The SLEEP framework | [research.google](https://research.google/blog/the-sleep-framework-a-new-way-for-llms-to-retain-knowledge-in-continual-learning/) | 持续学习领域的睡眠式知识保持框架参考 |
| AI 研究 | Anthropic · In-context learning and induction heads | [anthropic.com](https://www.anthropic.com/research/in-context-learning-and-induction-heads) | 界定并排除单会话上下文内学习 |
| 概念启发 | Andrej Karpathy · LLM Wiki Gist | [gist.github.com](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) | 给出由模型编写并相互链接的 Wiki 记忆表征原型 |
| 评测基准 | Continual Learning Bench (CL-Bench) 1.0 | [continual-learning-bench.com](https://continual-learning-bench.com/news/cl-bench-1-0/) | 长程记忆闭环与引导策略实验基准 |
| 评测基准 | Harvey LAB（Legal Agent Benchmark） | [github.com/harveyai/harvey-labs](https://github.com/harveyai/harvey-labs) | 法律简报、跨文档问答与合同条款 Wiki 实验基准 |
| 案例演示 | Claude Plays Pokémon 视频 | [youtube.com](https://www.youtube.com/watch?v=CXhYDOvgpuU) | 长程游戏环境背景演示 |
| 官方文档 | Managed Agents · Dreams | [platform.claude.com](https://platform.claude.com/docs/en/managed-agents/dreams) | Dreaming 官方文档定义 |
| 官方文档 | Managed Agents · Overview | [platform.claude.com](https://platform.claude.com/docs/en/managed-agents/overview) | CL-Bench 与 Pokémon 实验的运行环境 |
| 官方文档 | Managed Agents · Memory | [platform.claude.com](https://platform.claude.com/docs/en/managed-agents/memory) | 跨会话持久化记忆目录接口 |
| 官方文档 | Build with Claude · Compaction | [platform.claude.com](https://platform.claude.com/docs/en/build-with-claude/compaction) | 界定并排除上下文压缩机制 |
| 官方文档 | Tool Use · Memory Tool | [platform.claude.com](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool) | 在线写入记忆笔记的工具接口 |
| 官方文档 | Claude Code · Memory（原文引用 2 次） | [code.claude.com](https://code.claude.com/docs/en/memory) | `MEMORY.md` 200 行/25 KB 截断规则与长指令降遵守度警告 |
| 官方产品 | Claude Duet 入门指南 | [support.claude.com](https://support.claude.com/en/articles/17631495-get-started-with-claude-duet) | 围绕“被服务者”定向组织记忆的个人助手案例 |
| 工程实践 | Cookbook · Getting started with dreaming | [platform.claude.com](https://platform.claude.com/cookbook/managed-agents-cma-dreaming-with-a-dynamic-workflow) | 用动态工作流实现 Dreaming 的官方操作手册 |
| 工程实践 | Quickstart · Knowledge Wikis | [github.com/anthropics/claude-quickstarts](https://github.com/anthropics/claude-quickstarts/tree/main/managed-agents/knowledge-wiki) | 托管 Agent 构建知识 Wiki 的开源起步仓库 |

---

## 4. 产品与 UX 视角提炼

1. **把“实时记笔记”与“后台整理”对用户的代价显式分开**：会话内写入会分散模型对当前主任务的注意力，但结果立即可用；离线 Dreaming 不打扰当前交互，却有生效延迟且消耗额外算力。产品设计需要明确区分“用户刚才说要记住、下轮就要生效”与“后台稍后帮你归档/纠错”。
2. **记忆结构应围绕产品目标定制，而非千篇一律**：个人助手（如原文提到的 Claude Duet）适合以“用户这个人”为中心组织记忆；而法律合同/合规审阅类产品则要求以“单份文件 + 原文逐字引用”为单元，不能把关键条款压缩成模糊摘要。
3. **预加载索引必须“短而可读”，且允许用户看见截断边界**：既然产品侧只加载顶层索引（如 Claude Code 的前 200 行或 25 KB），如果超出上限而用户毫不知情，就会产生“明明存进记忆了，为什么新会话还是没记住”的信任崩塌。顶层应该只放路标与关键规则，细节下沉留链。
4. **冷启动期待管理（新员工 → 老员工）**：Stainless 实验表明 Wiki 随 Dreaming 轮次递增才逐步成熟（2 轮 13% → 128 轮 48%）。面向企业的记忆产品不应在接入第一天就承诺“脱离原搜索全靠知识图谱回答”，而应默认与原文搜索并存，并坦诚呈现覆盖率。
5. **注意工具盲区造成的“自信犯错”体验**：在 Mt. Moon 案例里，导航工具没显示单向悬崖，加上错误笔记，Agent 反复掉崖并得出错误自圆其说（“我跑过头了”），甚至尝试提前放弃。产品层不仅要允许纠偏记忆，还应在发现重复失败循环时暴露原始证据与关键环境反馈，而不是用一句“继续”硬推回去。

---

## 5. 工程与生产落地提炼

1. **分层架构与真值锚定（Ground Truth）**：将 **Session Logs / Transcripts** 保留为不可变的底层事实源，把 **Memory Notes / Wiki** 视为可重写、可回滚的派生视图，把 **Injected Context** 严格限长当作路由索引。所有离线纠错必须回到原始 Transcript 对账，而不是在摘要上再做摘要。
2. **避免多 Agent 并发写同一张共享抽象页**：LAB 合同实验证明，多 Agent 并行更新一张共享汇总表会因相互覆写与过度总结丢掉关键事实（**41/57 = 72%**）。工程落地应推行 **“单写者所有权（一实体/合同一页）” + 关键事实逐字引用原文**，或通过共享协调日志（如 Stainless 的 shared log）串行化增量修改。
3. **Wiki 不是银弹，上线前先用“跨文档占比”做准入评估**：
   - 若高频问题可由单文档关键词检索解决 → **直接用 Search**（省去构库与防漂移成本）；
   - 若核心问题大量需要跨文档整合、判断与计算 → **Search + Wiki 组合**（既提升精度又可显著省下每次问答的探索 Token）；
   - **上线体积护栏**：监控派生 Wiki 相对原始语料的压缩比，防止出现“地图比帝国大”的零抽象膨胀（Figure 12）。
4. **把“构库指令”本身纳入评测驱动的迭代闭环**：Anthropic 并非靠人工一次拍脑袋写出最优 Wiki 规则，而是跑 **“评测失败 → 反思根因 → 修改构库指令 → 重建并复测”** 的自动化改进环，最终自己发现了合同条款页的正确切分粒度（72% → 100%）。
5. **用二次巡检（Multi-pass Dreaming）处理引用完整性**：第一轮构库常会产生指向尚未创建页面的断链。定期执行第二轮巡检，专门扫描断链、合并同义文档引用、补建索引页，是低风险高回报的图谱卫生工程。
6. **按“信息易变性 × 访问频率”调度 Dreaming 算力**：原文明确指出，对全部历史记忆做持续全量校验是不现实的。工程上应把 Dreaming 资源优先投向**容易变动或高频被读取**的记忆区域，并依据目标环境重新标定运行节奏。

---

## 6. 原文局限、隐含前提与未决问题

1. **缺乏 Dreaming 的端到端算力与 ROI 账单**：Stainless 跑了 **128 个顺序 Opus 5 会话**才把纯 Wiki 分数推到 48%、Wiki+Search 推到 61%（省 ~20,000 Token/题），但原文**没有披露 128 轮构库消耗的总 Token 与费用**，无法直接算出需要多少次线上查询才能回本。
2. **评测样本偏小且部分为单次轨迹**：Stainless 仅 25 题、并购测试 24 题（且只报告了部分子集数值）、Pokémon 显著性对比明确标注为每个模型 `one run each`，缺乏方差与多次重复统计。
3. **正文未公开部分关键图表的精确数字**：CL-Bench 1.0 六款模型的挂记忆/无记忆绝对分（Figure 3）、引导干预的精确变化幅度（Figure 5）、以及 LAB 单文档与膨胀任务的定量数值（Figure 11 右 / Figure 12）均未以文字给出，外部复核成本较高。
4. **缺少“持续变化环境”下的大规模漂移测试**：Stainless、并购文件与 Harvey LAB 都是**相对静态**的文档快照；真正棘手的企业场景是文档、API 与业务口径天天变动，Dreaming 如何在不误删历史依据、不引入新幻觉的前提下保持增量同步，原文尚未给出定量验证。
5. **未涵盖多用户协作与权限隔离**：全文默认单一 Agent/用户或单一静态语料库，没有讨论跨团队/多角色共享 Wiki 时的访问控制、冲突裁决与隐私脱敏问题。
6. **原文自认的三大开放问题**：① 在线实时写入（分散注意力、立即可用）与离线 Dreaming（不干扰主任务、延迟生效）如何切分触发时机；② 怎样在不烧穿算力的前提下保持记忆鲜活；③ Transcript 检索与维护易生误差的派生表征之间如何取得最佳计算分配。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **[`01-全景全书.md`](../../../docs/01-全景全书.md)（表 0.2 L50、§3.3 L358–391、§3.4 L406、§10.1 L1053、§10.2 L1093）**：
  - 准确提炼了“记忆是预测、不可把单一规则写死（CL-Bench `只记失败` 负收益）”、“Claude Code `MEMORY.md` 200 行/25 KB 顶层索引”、“Pokémon Red Sonnet 3.7（413 文件/225 目录/1 徽章、17 步建 6 删 9）vs Fable 5（9 文件/2 目录+`global.md`/4 徽章）”、“Mt. Moon 错记忆与 Dreaming 对照 Transcript 纠错”、“Stainless 35 万文件/4.2 亿 Token 的 13%→48% 与省 ~20,000 Token”、“并购 24 题跨文档/判断子集 87% vs 73%”，以及单文档任务无明显增益的提醒。
- **[`02-产品精要.md`](../../../docs/02-产品精要.md)（§7.1 L332、§7.4 L368）**：
  - 抓住了“写入记忆等于预测未来有用”的产品判断锚点，并在 §7.4 用通俗语言点出“有些任务直接搜单文档就行、生成的知识库可能比原始材料还大”。
- **[`03-工程精要.md`](../../../docs/03-工程精要.md)（§3.6 L252）**：
  - 清晰区分了会话原始记录、整理后笔记与启动注入三层，并正确提醒 `200 行 / 25 KB` 只是 Claude Code 案例参数，不可硬编码照搬到其他产品。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · §3.3（L360–365）· 归因混杂风险**：现行文本把“四类记忆分类（用户偏好 / 显式反馈含 Why+How to apply / 项目状态 / 禁止存可推导状态）”以及“相对时间词（「明天」「上周」）”直接放在 `Anth-24` 标题下叙述，但 **Anth-24 原文并未给出这套四分类与相对时间词规则**（很可能来自其他 Claude Code 记忆文档/经验）。建议在 §3.3 明确标注来源边界，避免把外部经验误记为 Anth-24 原文内容。
2. **`01-全景全书` · §3.3（L367–371）· 遗漏 CL-Bench 五代模型闭环阶梯 & 模型表述略含混**：漏掉了 `Sonnet 4.6（未验证猜测）→ Opus 4.7（单文档+核实标记）→ Sonnet 5（核分后标记确认/纠错）→ Opus 5（首次完整闭环：规则+验证依据+答案+陷阱）→ Opus 5.5/Sonnet 5.5` 的演进光谱；且 L370 把 `Fable 5` 与 `Opus 5.5` 并列写为“9 份文件/4 枚徽章”，而原文只说了 **Fable 5** 是 9 文件/4 徽章，**Opus 5.5** 则是“采取类似策略并最终通关”，建议拆开表述。
3. **`01-全景全书` · §3.3（L373–385）· 严重遗漏 Dreaming 的第 4、第 5 项能力与核心实验**：仅写了“纠错、建 Wiki、常驻层”，**完全遗漏**：
   - **目标聚焦与并发覆写事故（Figure 14）**：LAB 收购合同多 Agent 并发写共享表导致 `41/57（72%）`，经“反思—改指令—重建”闭环改成“一合同一页、单 Agent、逐字引用”后达 `57/57（100%）`；
   - **二次 Dreaming 巡检补缺（Figure 15）**：修复 **9 条断链** + 增建 **3 个页面（含索引）**；
   - **Stainless 数字细节缺漏**：L381 写成“Wiki 与搜索结合从纯搜索基线 53% 跃升至 61%”，漏掉了 **Wiki 初期+Search 为 54% → 成长后 61%** 的中间锚点，也漏了“Opus 5 + 128 个顺序会话通过 `shared log` 协调”。
   - **博尔赫斯地图膨胀案例（Figure 12）**：L382 仅作泛化风险提示，建议显式写出这是原文实测到的一个真实 LAB 失败案例。
   - **Mt. Moon 复合失效原因**：L376 漏掉了**“导航工具未显示单向落差”**这一工具观测盲区，及“掉崖 3 次想放弃却被自动回复推回 Pewter City，且 No memory 也未过山”的对照细节。
   - **三大未决张力**：L358–391 未系统收束原文结尾的“在线注意力损耗 vs 离线延迟可用”、“按易变性/频次调 Dreaming 算力”、“Transcript 检索 vs 表征维护开销”。
4. **`01-全景全书` · §10.1（L1053）· 指标台账缺项**：建议补入 `LAB 收购合同 41/57 (72%) → 57/57 (100%)`、`Wiki+Search 54%→61%（vs 纯搜索 53%）` 与 `Sonnet 4.6 提示后接近翻倍、Sonnet 5 主动读记忆 9/10`，使总账更完整。
5. **`02-产品精要` · §7.1 与 §7.4 · 产品权衡补强**：
   - §7.1 可补充**“在线即时写入（立即可用但分散注意力）vs 后台 Dreaming（不打扰主任务但有延迟）”**的用户体验切分，以及顶层索引截断（200 行/25 KB）导致的“隐性遗忘”透明性问题；
   - §7.4 可补充 **Stainless 冷启动曲线（新员工 → 老员工：13%→48%）** 与 **省 ~20,000 Token/题**的效率依据，以及 **LAB 合同 72%→100%** 对应的产品启示——合规/法务类场景不能只存抽象摘要，必须保留逐字原话与文件级页面。
6. **`03-工程精要` · §3.6（L252–256）· 工程机制补强**：建议补充 **4 项可直接落地的工程教训**：① 禁止多 Agent 并发写同一共享汇总页（防覆写丢数 41/57→57/57）；② 用 `shared log` 协调多轮离线构库 + 二次 Dreaming 扫断链（9 断链 + 3 新页）；③ 按易变性与访问频率调度 Dreaming 算力，而非全量重扫；④ 在结尾附上 Anth-24 给出的两份官方工程实现入口（Dreaming dynamic workflow Cookbook 与 `knowledge-wiki` Quickstart）。

---

## 8. 互动学习素材雏形

### 反例场景：并发“共享总表”导致的静默失忆
某法务团队用多 Agent 离线解析 20 份并购合同，提示词要求“各 Agent 将条款浓缩成一句话，共同写入同一张 `contract_terms.md`”。跑完后表格整齐，复核却发现近三成例外条款消失、两条赔偿上限被后写覆盖。对照 `Anth-24` 的 LAB 实验（41/57 → 57/57），根因是**多写者共享热点 + 过早摘要**，而非模型理解不足。

### 证据判断题
**题目**：某团队升级前沿模型后发现，旧规则“只记失败经验，不记成功经验”让 CL-Bench 得分低于“只告知有记忆目录”。据 `Anth-24`，哪项解释最准确？
- A. 前沿模型不需要记忆，挂目录就会拉低基线
- B. 固定规则替模型做了显著性判断，剥夺了其保存已验证规则、依据和环境地图的空间
- C. “只记失败”触发了 `MEMORY.md` 200 行截断
- D. 禁用在线写入、全部改用后台 Dreaming 即可根治

**答案与解析**：**B**。据原文 §Steering Claude to write memory（Figure 5 右），“record only failures”让 Opus 4.7/5 损失大部分记忆增益；A 与 CL-Bench 正向增益相反；C 混淆了 Claude Code 预加载上限与 CL-Bench；D 把原文明确列为开放问题的写入时机当成了定论。

### 可动手小练习：15 分钟记忆切片体检
抽查你项目最近 1 次长任务的记忆目录：
1. 筛出“命令/实时库可直接查到的易变状态”，计算占比；
2. 找出被多处改写的汇总页，核查是否丢了出处、验证依据或例外原话；
3. 抽 3 条旧结论回到原始 Transcript 对账，记录矛盾数与核验耗时。

---

## 9. 2026-12 终局回望校准

> **终局定级（`T3` · `E4` 前沿底座 · 2026-12-21）**：`Anth-24` 将检索与记忆演进（[Anth-04](../anthropic/Anth-04-contextual-retrieval.md) 离线切块 → [Anth-03](../anthropic/Anth-03-effective-context-engineering-for-ai-agents.md) JIT 指针）收束为“Transcript 真值底层 + 在线宽写/Wiki 中层 + 限长注入顶层”的三层底座，但结论仍依赖前沿模型与静态语料假设。

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **Transcript 为唯一真值源**：原始日志不可变，笔记与 Wiki 皆为可纠错、可回滚的派生视图（Mt. Moon 对账自愈即证）。
2. **顶层预加载限长留链**：Claude Code `MEMORY.md` 限 `200 行 / 25 KB` 是产品折中，但“启动只注索引、细节留链”防污染与降遵守度原则通用。
3. **写热点须分片隔离**：LAB 并发写汇总表导致静默丢款（`41/57 → 57/57`），单写者分片与逐字引用比换大模型更稳。
4. **Wiki 非检索替代品**：单文档定位仍用 Search；仅高频跨文档综合且控住膨胀（防“博尔赫斯地图”）时，Wiki+Search 才值回票价。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

本文推翻两条 2024–2025 教条：① **“写入规则越细越好”**（`record only failures` 反削弱前沿模型收益）；② **“单靠在线笔记即可扛长程”**（已被 `Sonnet 3.7` 建 413 文件仅 1 徽章及 Mt. Moon 错记忆击穿）。同时自身隐含前提须按下表重测：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| 取消硬性写入规则，交还显著性判断 | 前沿强模型（`Opus 4.7/5`、`Fable 5`、`Opus 5.5`） | **须按代际分流**：`Sonnet 4.6` 无提示读记忆 `<50%`，加引导才翻倍；升级时须重测阈值 | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[Anth-03](../anthropic/Anth-03-effective-context-engineering-for-ai-agents.md) |
| 128 轮 Dreaming 构库（`13%→48%`，省 `~20k` tok/题） | Stainless 静态快照，未披露构库总账单 | **ROI 待补账**：高频变更场景未证，日更语料须重测增量同步与回本周期 | [Anth-04](../anthropic/Anth-04-contextual-retrieval.md)、[Goog-05](../google-cloud/Goog-05-knowledge-catalog-self-learning.md) |
| 自治回看日志纠错与改指令 | 单用户、单库、无合规审批约束 | **须补治理闸门**：多团队场景需接置信度分流、人审与约束台账，防静默越权 | [Goog-05](../google-cloud/Goog-05-knowledge-catalog-self-learning.md)、[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| LAB 单 Agent 一合同一页逐字引用（`57/57`） | 合同核查、24–25 题小样本或单次轨迹 | **场景绑定偏强**：向抽象推理推广须权衡压缩度；下代模型须重测多写者与方差 | [OAI-05](../openai/OAI-05-run-long-horizon-codex.md)、[OAI-10](../openai/OAI-10-agent-improvement-loop.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

本厂演进见 [Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)（`Anth-04` → `Anth-03` → `Anth-24`）。跨厂对读如下：

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Goog-05 · Knowledge Catalog 自学习](../google-cloud/Goog-05-knowledge-catalog-self-learning.md) | Google Cloud, 2026-10-23 | **互补**：同扫脱敏轨迹；`Anth-24` 偏自治，`Goog-05` 以置信度（例 `85%`）+ 人审 + Context Sets 解耦 IAM | 企业共享记忆必加审批与权限边界，并拦超阈值“原地改公式” |
| [MiniMax-01 · MiniMax Code Harness 效率](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) | MiniMax, 2026-12-08 | **互补**：`MiniMax-01` 用 `≤500` tok 约束台账记录替代/失效链，并在 `0.6 L_max` 压缩时绑定检索（防 BEAM `0.65→0.47`） | 改口频繁先上约束台账，再叠离线 Dreaming |
| [OAI-05 · 让 Codex 持续推进长任务](../openai/OAI-05-run-long-horizon-codex.md) | OpenAI, 2026-03-27 | **共识**：均用纯 Markdown 外置记忆（四文件契约 vs 笔记目录）；`OAI-05` 限单仓里程碑审计 | 单仓长跑用四文件；跨月复用再上 Dreaming |
| [OAI-10 · Agent 改进飞轮](../openai/OAI-10-agent-improvement-loop.md) | OpenAI, 2026-05-06 | **分歧**：`Anth-24` 沉淀至记忆；`OAI-10` 把轨迹与反馈编译进 Eval 与 `codex_handoff.md` 改 Harness | 工具盲区等契约缺陷优先走 `OAI-10` 修代码 |
| [DS-17 · DeepSeek-V4.1-Flash](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) | DeepSeek, 2026-09-17 | **正交**：CED+FP4 分层将 Global KV 压至 `890 bytes/token`，抬高活跃上下文驻留上限 | 低成本重读减轻预构库压力，但跨周纠偏仍靠分层 |

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

- **Pass-1 四项复核终局答复**：
  1. **与 `Anth-21` 同构性**：完全同构，分水岭在模型能否自主判断显著性与自查。跨过门槛后（`Opus 4.7/5`），`record only failures` 同 [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) 旧提示词/审查（`+~89%` 零收益）一样化作枷锁。
  2. **与 `Goog-05`/`OAI-10` 互补**：三者构成“自治记忆 + 口径审批 + 契约进化”闭环。`Goog-05` 补高危变更人审与 IAM；`OAI-10` 把重复失败转为 Eval 与 Harness 修复单，治工具盲区。
  3. **与 `Anth-04`/`Anth-03` 统一选型**：`<200k` tok 直接缓存入模；更大单文档定位优先 `Anth-04` 静态头注+混合检索（一次性约 \$1.02/百万文档 tok，失败率 `5.7%→1.9%`）或 `Anth-03` JIT 指针；千万级且高频跨文档推理再上 `Wiki+Search` 并核算回本周期。
  4. **“四类记忆”与“相对时间词”溯源**：核对 `raw/anthropic/` 全库及 `Anth-23` 均无此二处原文；升级后的 [01-全景全书](../../../docs/01-全景全书.md#sec-3-3) §3.3 已明标为**整理层归纳**，不误挂 `Anth-24`（相对时间词单列待核）。

- **升级后三书与综合锚点**：**01-全景全书** [3.3](../../../docs/01-全景全书.md#sec-3-3) · [3.4](../../../docs/01-全景全书.md#sec-3-4)｜**02-产品精要** [7.1](../../../docs/02-产品精要.md#sec-7-1) · [7.4](../../../docs/02-产品精要.md#sec-7-4)｜**03-工程精要** [3.6](../../../docs/03-工程精要.md#sec-3-6)｜[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

- **互动学习模块 ·「记忆写入策略 × 并发拓扑模拟器」**：用户拨动三滑杆——模型（`Sonnet 4.6` vs `Opus 5`）、约束（无/`只记失败`/宽泛目标）、构库（并发写总表 vs 单写者一页一份 + 二次巡检）——并注入工具盲区错记忆，实时对比读记忆率、LAB `41/57→57/57`、修复断链 `+9` 与 `MEMORY.md` 200 行截断线，直观看到“加规则反而跌分、总表越整齐丢款越多”。
