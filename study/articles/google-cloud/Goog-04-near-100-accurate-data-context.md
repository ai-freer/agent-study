---
id: "Goog-04"
vendor: "Google Cloud"
title_zh: "用上下文工程提高数据查询准确率"
title_en: "Near-100% Accurate Data for your Agent with Comprehensive Context Engineering"
published_at: "2026-04-11"
era: "E3 (2026.02–2026.06)"
kind: "engineering"
domains:
  - "D2-循环与上下文工程"
  - "D3-检索与长期记忆"
  - "D4-工具与技能接口"
official_url: "https://cloud.google.com/blog/products/databases/how-to-get-your-agent-near-100-percent-accurate-data"
raw_path: "raw/google-cloud/goog-04-near-100-accurate-data-context.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Goog-04 · 用上下文工程提高数据查询准确率

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 用上下文工程提高数据查询准确率 |
| 英文原题 | Near-100% Accurate Data for your Agent with Comprehensive Context Engineering |
| 厂商 / 作者 | Google Cloud · Tom Kubik（Group Product Manager）、Yannis Papakonstantinou（Distinguished Engineer） |
| 发布日期与代际 | `2026-04-11` · `E3 (2026.02–2026.06)` |
| 资料类型 | `engineering`（官方工程博客） |
| 架构域 | `D2-循环与上下文工程`、`D3-检索与长期记忆`、`D4-工具与技能接口` |
| 官方原文外链 | <https://cloud.google.com/blog/products/databases/how-to-get-your-agent-near-100-percent-accurate-data> |
| 本地原文链接 | [原文](../../../raw/google-cloud/goog-04-near-100-accurate-data-context.md)（134 行，10,417 B） |
| 本地附件 / 图表 | 无本地图片附件（原文第 129 行提及一张 Nanobanana 绘制的 Context 构件速查图，但抓取稿未留存该图片） |
| 现行三书映射 | [01-全景全书 §3.2](../../../docs/01-全景全书.md#sec-3-2)、[§3.4](../../../docs/01-全景全书.md#sec-3-4)、[§10.1](../../../docs/01-全景全书.md#sec-10-1)、[§10.2](../../../docs/01-全景全书.md#sec-10-1)；[02-产品精要 §2.2](../../../docs/02-产品精要.md#sec-2-2)、[§11.1](../../../docs/02-产品精要.md#sec-11-1)；[03-工程精要 §3.5](../../../docs/03-工程精要.md#sec-3-5) |

---

## 1. 30 秒导读与问题语境

**核心论点**：大语言模型天然熟悉多种 SQL 方言，却不了解特定企业的业务逻辑与私有数据库数据分布。当 Agentic 工作流从「问答」走向「触发真实业务动作」时，多步串联会让单步错误呈指数放大——哪怕每一步有 90% 的准确率，五步流程的端到端成功率也只剩约 59%（80% 时骤降至 33%）。因此，面向企业结构化数据的专用工具（如 Google Cloud 的 **QueryData**）必须把**数据库上下文视作一等「代码」**来建设，通过 **Schema Ontology（语义本体）**、**Query Blueprints（含 Templates 与 Facets）** 和 **Value Searches（值检索）** 三大支柱，同时追求**近 100% 的查询准确率**与**可供人机复核的可解释性**。

**文章所处的问题语境**：
1. **行动型工作流的零容忍后果**：原文以房地产经纪公司的新租户入驻（new tenant onboarding）五步流程为例——(1) 从申请表提取信息 → (2) 调用 API 做背景调查 → (3) 查询数据库获取可用房源 → (4) 起草租约 → (5) 给租户发邮件。一旦第 3 步因查询条件出错拉回**错误城市**的房源，后续两步会直接生成一份针对不存在房产的**具法律约束力的租约**并发送给客户。由此带来的人工补救成本、信任流失与法律责任，使「勉强能用的 90%」在面向客户或涉及合规/安全的行业中完全不可接受。
2. **「SQL 语法正确」≠「业务口径正确」**：LLM 会写合法的 SQL，甚至在演示中也能给出看似合理的筛选与排序，但它不知道公司经过 A/B 实验打磨出的排序权重、不知道私有库里有哪些重名实体，也不知道用户输入中混入了拼写错误。
3. **准确之外还必须可解释**：原文明确指出，在法律、安全与合规敏感行业，接近 100% 的准确率必须与**可解释性（explainability）**绑定，让回路中的人类（human-in-the-loop）或上游 Agent 能看懂「工具到底把这个问题理解成了什么」并加以核验。

---

## 2. 原文核心架构与机制拆解

原文将 **QueryData** 作为连接「通用 Agent」与「企业数据库」之间的专用工具层（specialized tool），其核心控制机制是把结构化数据库上下文写成指导 LLM 生成 SQL 与回传消歧反馈的「代码」（原文 L74：`Context is essentially the code which a tool like QueryData uses to guide the LLM towards correct answers.`）。

```mermaid
flowchart TD
    U["用户或上游工作流请求\n(自然语言问题 + 业务行动上下文)"] --> A["Agent 编排层"]
    A --> Q["QueryData 工具层\n(NL-to-Query 专用工具)"]

    subgraph CTX["Comprehensive Database Context（三大支柱）"]
        direction TB
        P1["1. Schema Ontology\n库 / 表 / 列自然语言描述 + 样本值"]
        P2["2. Query Blueprints\nTemplates(整句意图→参数化SQL)\n+ Facets(原子意图→SQL片段)"]
        P3["3. Value Searches\n数据库内置向量 + 文本混合检索"]
    end

    CTX --> Q
    Q --> DB["企业 AI 原生数据库\n(AlloyDB / Cloud SQL / Spanner)"]
    DB --> RET["查询结果 / 实体候选与纠错信号"]

    Q --> OUT{"是否命中蓝图或\n发现值歧义?"}
    OUT -- "命中模板/分面" --> EXP["返回结果 + 解释说明\n(参数化SQL如何解读原问题)"]
    OUT -- "拼写错误 / 同名多义" --> AMB["返回消歧提示给 Agent\n(如 Westwod→Westwood: 经纪公司 vs 城市)"]
    OUT -- "常规查询" --> RES["基于本体线索合成 SQL 并执行"]

    EXP --> A
    AMB --> A
    RES --> A
    A --> HITL["Human-in-the-loop 核验\n或继续后续业务动作"]
```

> **排版勘误说明**：原文 L74 明确将完整数据库上下文定义为三大支柱——**Schema Ontology**、**Query Blueprints** 与 **Value Searches**；但在网页抓取后的 Markdown 结构中，`**Value searches**`（L114–L116）在标题层级上紧跟 `#### 2. Query Blueprints` 之后，以加粗段落起首而未单独升为 `#### 3.`。阅读时应以 L74 的三支柱架构为准。

### 2.1 多步复利误差模型（问题驱动层，L44–L66）

原文通过一个简单的条件概率算例解释为何企业数据查询需要「近 100%」目标：
- 若单步准确率均为 `90%` 且各步串联依赖：1 步 `90%` → 2 步 `0.90 × 0.90 = 81%` → 5 步 `0.90^5 = 59%`；
- 若单步准确率降至 `80%`：5 步端到端成功率跌至 `33%`。

原文据此指出，在面向客户、直接挂钩营收或受法律/安全/合规约束的五步流程（如租户入驻）中，上游数据库查询出错会沿下游动作（起草合同、对外发信）不可逆地放大，因此数据库工具的准确率与可解释性是后续 Agentic Action 的前提条件。

### 2.2 支柱一：Schema Ontology（语义本体层，L76–L92）

**定位与比喻**：如果把整个上下文体系比作语言，Schema Ontology 就是**词汇表（vocabulary）**，本质上是一组引导 LLM 选对表、选对列并正确拼接查询的「线索 / 提示（cues / hints）」。

原文展示了三个粒度的自然语言语义描述示例（以房地产搜索库为例）：

| 粒度 | 对象 | 原文描述示例 | 消除哪类歧义 |
|---|---|---|---|
| **数据库级** | 整个搜索库 | `"Listings, real estate agents and information about communities where listings are located – schools, amenities and hazards: fire, flood and noise"` | 让模型在全局先明白该库涵盖哪些业务域（房源、经纪人、社区配套与火灾/洪水/噪音风险） |
| **表级** | `property` | `"Current real estate listing, including houses, townhomes, condos and land"` | 明确「当前在售/有效房源」边界以及覆盖的物业子类型，避免混淆历史成交或非房源表 |
| **列级** | `proximity_miles` | `"property distance from the district’s school in miles"` | 解释计量单位（英里）与参照对象（学区学校），而非仅靠列名猜测「距市中心/地铁的距离」 |

**构建方式**：原文提到为降低冷启动负担，可以**自动生成富描述（autogenerate rich descriptions）**，通常还会附带该列的**样本值（sample values）**。

### 2.3 支柱二：Query Blueprints（查询蓝图层，L94–L112）

**定位**：对于「绝对必须准确、且贴合业务定义」的核心问题，单靠本体词汇提示还不够，开发者需要用 Query Blueprints 对生成的 SQL 施加**精细控制（fine control）**。

原文给出了极具说服力的**基线对比案例**：面对问题 `"Riverside houses close to good schools"`，Gemini 默认生成的演示 SQL 为：

```sql
…WHERE city_name = 'Riverside' AND school_ranking <= 5 ORDER BY proximity_miles ASC
```

这段 SQL 完全合法且看似聪明，但存在**隐性业务缺陷**：它把「good」硬截断为 `school_ranking <= 5`，又把排序完全交给物理距离 `proximity_miles ASC`。现实中买家往往愿意「多开一英里去一所排名高出很多的学校」。因此「不走捷径的开发者（no-cut-corners developer）」会把来自持续 **A/B 实验**的复合排序逻辑与合理阈值固化进蓝图。

Query Blueprints 包含两种互补的原语：

| 原语类型 | 契约形态 | 原文示例 | 优势 | 局限 |
|---|---|---|---|---|
| **Templates（模板）** | 整句 `parameterized_intent` ↔ `parameterized_SQL` | 意图：`"$1 houses close to good schools"`<br>SQL：`SELECT … FROM … WHERE city_name = $1 AND "school_ranking" <= 5 AND "proximity_miles" <= 2 ORDER BY school_score("school_ranking", "proximity_miles")`（其中 `school_score` 为融合排名与距离的**存储过程**） | 极高准确率；精确锁定阈值与复杂排序逻辑；可向 HITL 或上游 Agent **解释问题如何被解读**，缓释剩余偶发误差 | **灵活性低**：只能回答预先设计过的特定关键问法模式，难以穷举组合条件 |
| **Facets（分面片段）** | 原子条件 `parameterized_intent` ↔ `parameterized_sql_snippet` | 意图：`"Property price between $1 and $2"`<br>SQL 片段：`T."price" BETWEEN $1 AND $2` | **泛化 Templates**：将价格、面积、卧室数等条件与「好学区附近」等主蓝图自由组合，在保持高准确率与可解释性的同时覆盖海量问法组合 | 需遵循别名规范（如 `T."price"`），原文未展开组合冲突与校验细节 |

**工程编写入口（L106）**：蓝图可以以 **JSON 文件**形式提供；原文同时提到更友好的路径——使用 **Gemini CLI**，向其输入一条自然语言示例问题与理想目标 SQL，由 CLI 自动生成对应 JSON。

### 2.4 支柱三：Value Searches（值检索与实体消歧层，L114–L116）

**定位**：部分自然语言歧义深藏于企业数据库的**私有数据取值**中，单靠表结构描述和静态模板无法解决，必须让 **LLM 与数据库协同消歧**，将问句里的实体正确绑定到库内实际值。

原文以 `"Westwod''s sold properties in the last 1 month."` 为例，拆解出**双重真实值歧义**：
1. **拼写误差**：数据库里根本不存在 `"Westwod"`，它是 `"Westwood"` 的拼写错误；
2. **跨实体语义碰撞**：即便纠错为 `"Westwood"`，在示例库中 `"Westwood"` **同时**是一个**房地产经纪公司（real estate brokerage）**的名称和一座**城市（city）**的名称。

**实现机制**：Value searches 借助 Google Cloud AI 原生数据库**内置的向量 + 文本混合检索（vector+text search）**能力，让 QueryData 能够向调用它的 Agent 返回明确反馈——`"Westwod"` 很可能是 `"westwood"` 的误拼，且该值在库内同时指向经纪公司与城市。这把「盲目猜测并静默查出错误数据」转化为「可观察、可追问、可确认的结构化消歧事件」。

### 2.5 生态与数据库底座（L122–L127）

文末将上述能力汇总为跨数据库产品的 **Context Sets** 实践，并直接链接到四款 Google Cloud 数据库文档：
- **AlloyDB**
- **Cloud SQL for PostgreSQL**
- **Cloud SQL for MySQL**
- **Spanner**

（原文正文未展开这四款数据库在 Context Sets 上的配置差异或支持边界。）

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：`Goog-04` 是一篇方法论与产品实践型工程博客，**不包含受控基准测试（benchmark）、样本量、对照组准确率实测或消融实验**。下表严格区分「算例推演」与「定性工程案例」，禁止将 `59%`、`33%` 或「near-100%」误读为实测成绩。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 多步复利误差算例（条件假设） | 假设 1、2、5 步串联依赖流程，单步成功率恒为 90% 或 80% | 单步 90% / 80% | 90% 条件下：2 步 `81%`、5 步 `59%`；80% 条件下：5 步 `33%` | L46–L54 | 纯数学乘积推演（`0.90^5`、`0.80^5`），**非真实企业系统评测**；未考虑步间相关性（如共享错误源）或后续校验的纠错作用 |
| 新租户入驻五步流（场景案例） | 申请表提取 → API 背调 → 查可用房源 → 起草租约 → 邮件发送 | 无定量基线 | 定性说明：第 3 步错查城市会导致第 4–5 步向客户发出不存在房产的合法租约 | L58–L66 | 用来论证法律责任与客户信任风险，无故障率统计 |
| `"Riverside houses close to good schools"`（SQL 对比案例） | 将自然语言「好学校附近」转为检索与排序 SQL | Gemini 默认生成：`school_ranking <= 5 ORDER BY proximity_miles ASC` | 定性指出默认硬阈值 + 纯距离排序不符合用户权衡；用 Template + `school_score` 存储过程修正 | L96–L104 | 未给出引入 `school_score` 后的点击率、转化率或 A/B 实验数值；文中仅称复杂排序函数「可能来自持续 A/B 实验」 |
| `"Property price between $1 and $2"`（Facet 案例） | 与学区等主查询模板组合价格范围过滤 | 纯 Template 覆盖面受限 | 定性展示用 `parameterized_sql_snippet`（`T."price" BETWEEN $1 AND $2`）提升组合灵活性 | L110–L112 | 未报告 Facet 组合数量上限、召回/误匹配率或 SQL 合成错误率 |
| `"Westwod''s sold properties..."`（值检索消歧案例） | 识别问句中的拼写错误与跨列/跨表同名实体 | 未启值检索时无法解析 `Westwod` 或错选实体 | QueryData 借助向量+文本检索返回：`westwood` 误拼提示 + 经纪公司/城市双重身份 | L114–L116 | 未披露检索延迟、召回阈值、Top-K 参数以及上游 Agent 收到歧义后如何决策的成功率 |
| 「近 100% 准确率」目标表述 | QueryData 面向企业数据库 NL-to-Query | 未指定基线产品或模型版本 | 定性设计目标（`near-100% accuracy`），**无跨库评测分或置信区间** | 标题、L46、L56、L70、L74 | 属于产品目标定位，不应在对外承诺或选型结论中直接引用为已证实指标 |

### 3.2 原文图表与本地资产索引

| 序号 | 原文位置 | 资产类型 | 本地状态 | 说明（回答什么问题） |
|---|---|---|---|---|
| 1 | L129 | Nanobanana 绘制的 `"cheat sheet" for building blocks of context`（信息图） | **未捕获**（`assets_count: 0`，本地无图片文件） | 汇总数据库 Context 构件（推测对应 Ontology / Templates / Facets / Value Searches 速查关系）；因缺失原图，本精读稿不补写图中未见文字 |

### 3.3 重要外部链接与延伸资源

原文正文共包含 **5 个实质性技术文档链接**（另有 1 个产品推广 CTA 与 2 个博客分类标签页，已在下表底部单列注明）：

| # | URL | 对应产品 / 文档 | 在原文中的作用 |
|---|---|---|---|
| 1 | <https://docs.cloud.google.com/gemini/data-agents> | Gemini Data Agents / QueryData | 介绍 QueryData 作为实现高准确率 NL-to-Query 的专用 Agent 工具入口（L70） |
| 2 | <https://docs.cloud.google.com/alloydb/docs/ai/context-sets-overview> | AlloyDB Context Sets 概览 | 指导开发者在 AlloyDB 上创建与管理上下文集（L124） |
| 3 | <https://docs.cloud.google.com/sql/docs/postgres/context-sets-overview> | Cloud SQL for PostgreSQL Context Sets 概览 | 指导在 Cloud SQL PostgreSQL 上配置上下文集（L125） |
| 4 | <https://docs.cloud.google.com/sql/docs/mysql/context-sets-overview> | Cloud SQL for MySQL Context Sets 概览 | 指导在 Cloud SQL MySQL 上配置上下文集（L126） |
| 5 | <https://docs.cloud.google.com/spanner/docs/context-sets-overview> | Spanner Context Sets 概览 | 指导在 Spanner 上配置上下文集（L127） |

*附注（非技术参考链接，共 3 个）*：`https://enterprise.gemini.google.com/signup/gemini_team`（L42 侧栏 `"Try Gemini today"` 推广注册 CTA）、`https://cloud.google.com/blog/products/databases`（L133 分类页）、`https://cloud.google.com/blog/products/ai-machine-learning`（L134 分类页）。

---

## 4. 产品与 UX 视角提炼

1. **把「数据库查询工具的解释权」作为一等交互能力**：原文强调，在涉法/合规/客户触达场景中，准确率不是唯一交付物，**可解释性**同样决定用户是否敢信任系统。Templates 的附加价值不只是「查得准」，更是让工具能向人类审核者或上游 Agent 清晰说出「我把『好学校附近』按 `school_ranking <= 5`、`proximity_miles <= 2` 及 `school_score` 复合公式理解了」。产品界面应将这套解读逻辑自然呈现为可核查卡片，而非隐藏在黑盒回答背后。
2. **模糊词的默认猜测 ≠ 用户真实偏好**：`"Riverside houses close to good schools"` 暴露了 LLM 在主观修饰词（「好」「近」）上的典型偷懒做法——随意拍一个硬阈值再按单一字段排序。对高价值业务查询，产品需要把隐含权衡显性化（愿意多开一英里换更好的学校），把经过业务验证或实验迭代的评分规则沉淀下来，而不是每次让模型临场编造口径。
3. **遇到私有数据歧义时，宁可触发消歧对话，也不静默猜错**：`"Westwod"` 案例展示了两种常见用户输入噪声——打字错误与跨实体同名冲突（经纪公司 vs 城市）。优秀的数据 Agent 产品UX 应当区分「可以直接纠错」与「必须让人或上游明确选边」，把 QueryData 返回的候选身份直接渲染成澄清选项，而不是自作主张选其中一个实体返回看似完整的空表或错表。
4. **降低业务专家维护门槛**：原文特别提到两类降门槛设计——自动生成包含样本值的 Schema Ontology 描述，以及用 Gemini CLI 从「示例问句 + 理想 SQL」一键生成 JSON 蓝图。产品化时，只有让分析师/DBA 用日常示例就能沉淀蓝图，上下文层才不会停留在工程师手写大段配置的单点示范上。

---

## 5. 工程与生产落地提炼

1. **把「上下文」当作受版本控制的代码资产（Context-as-Code）**：原文 L74 直言 `"Context is essentially the code"`。在工程实践上，这意味着 Schema Ontology 描述、Templates JSON、Facets JSON 以及背后的存储过程（如 `school_score`）应当与业务代码一样纳入代码审查、版本管理、参数契约测试和变更追踪，而不是散落在临时系统提示词里。
2. **用「存储过程 + 蓝图」把复杂业务计算从 LLM 移回确定性数据库层**：在学区房案例中，模型并不负责心算排名与距离的权衡权重，而是被模板引导去调用数据库端的 `school_score("school_ranking", "proximity_miles")` 存储过程。这一模式将**自然语言意图解析**（概率层）与**多目标排序/指标计算**（确定性层）干净解耦，既方便做 A/B 实验迭代权重，也避免模型在长对话中漂移口径。
3. **Templates 与 Facets 的分层复用契约**：
   - 对少数不可出错的高频关键问法，使用 **Templates**（整句意图 ↔ 完整参数化 SQL），保证严格契约与解释一致性；
   - 对价格、面积、房型、时间窗等正交过滤维度，拆成 **Facets**（原子意图 ↔ 带表别名约束的参数化 SQL 片段，如 `T."price" BETWEEN $1 AND $2`），避免为每一种排列组合写死模板造成配置爆炸。
4. **Value Searches 依赖数据库原生混合检索能力**：与其把全库枚举值（城市名、经纪公司名、SKU、客户名）硬塞进 Prompt，不如让查询工具调用数据库内置的 **vector + text 混合检索**，按需核实实体是否存在、纠正拼写并把同名冲突结构化返回给 Agent。这对大基数、高动态更新的企业库尤为关键。
5. **把「SQL 能跑」升级为「结果与歧义双检」**：在五步租户入驻流中，真正致命的不是语法报错（语法报错反而会被立即捕获），而是「合法运行却抓错城市」。在将 QueryData 接入可触发外发/签约动作的 Agent 之前，至少应检查三件事：核心问句是否绑定了蓝图、参数实体是否经过值检索消歧、以及返回结果是否携带足够的解读元数据供下游或人工核验。

---

## 6. 原文局限、隐含前提与未决问题

1. **缺乏任何实证评测与成本数据**：全篇未披露启用三支柱前后的准确率对比（如从 X% 提升至 Y%）、没有标注基准数据集（也未区分简单单表查询 vs 多表关联/聚合口径题）、未报告 `near-100%` 的具体达标条件，也未公布 Value Searches 或 LLM 合成 SQL 的延迟与 Token 成本。
2. **误差复利公式的独立性假设过于简化**：`0.90^5 = 59%`、`0.80^5 = 33%` 默认各步误差独立且不可恢复。实际生产中，多个步骤可能共享同一处脏数据或错误前提（导致相关性远高于独立假设），也可能存在后置校验节点或人类确认把上游错误拦截下来。
3. **隐含前提：数据库内已存在干净的业务对象与治理团队**：`school_score` 这类存储过程假设团队已经通过 A/B 实验确定了唯一权威公式；Schema Ontology 自动生成假设底层表命名和样本值不具误导性；而谁来负责发现「描述已过时、模板与新表结构脱节、多个部门对同一指标定义冲突」，本文完全没有涉及。
4. **Facets 组合与安全边界未展开**：原文只给了一条价格区间 `T."price" BETWEEN $1 AND $2` 的片段示例，未说明多 Facet 组合时如何防止表别名冲突、JOIN 扇出重复计数（fan-out）、逻辑优先级错乱（`AND`/`OR` 嵌套），也未讨论蓝图参数化对 SQL 注入防护、行级权限（RLS）及租户隔离的契约。
5. **结构与素材缺失**：
   - 原文 L74 称三大支柱，但网页正文排版把 `Value searches` 塞在 `#### 2. Query Blueprints` 下方，容易让快读读者或自动化摘要脚本误判为只有两支柱。
   - L129 的速查信息图未能随采集归档保留，无法核对图内是否有正文未提及的组件或层次关系。
   - 文中 `"Westwod''s"` 的连续两个单引号可能是原文网页编辑或抓取转义瑕疵。
6. **跨数据库差异被省略**：文末虽列出 AlloyDB、Cloud SQL（PostgreSQL / MySQL）与 Spanner 四个链接，但正文未区分各引擎在内置向量+文本检索、存储过程与 Context Sets 能力上的异同。

---

## 7. 对照现有「一全两精」的覆盖度核查

基于实读 [01-全景全书.md](../../../docs/01-全景全书.md)、[02-产品精要.md](../../../docs/02-产品精要.md) 与 [03-工程精要.md](../../../docs/03-工程精要.md) 全部命中行及上下文切片，核查结论如下：

### 7.1 现有三书已覆盖要点

- **严谨限定了复利误差算例的口径**：三本书都准确强调了 `0.9^5 ≈ 59%`（及全景全书提及的 `0.8^5 ≈ 33%`）属于**条件概率算例/模型推演**，不能当成某套产品的实测成绩，并补出了「步间可能共享错误源或由后续核对纠偏」的反例提示（见 [01-全景全书.md §3.2](../../../docs/01-全景全书.md#L345)、[§10.1](../../../docs/01-全景全书.md#L1053)；[02-产品精要.md §2.2](../../../docs/02-产品精要.md#L80)；[03-工程精要.md §3.5](../../../docs/03-工程精要.md#L247)）。
- **准确覆盖了前两层核心概念与 `"near-100%"` 目标定位**：[01-全景全书.md §3.2](../../../docs/01-全景全书.md#L347-L349) 和 [03-工程精要.md §3.5](../../../docs/03-工程精要.md#L243) 均准确引入了 **Schema Ontology** 与 **Query Blueprints**，且全景全书明确指出 `"近 100%"` 是文章目标而非普遍实测水平。
- **方法迁移合理**：[01-全景全书.md §3.4](../../../docs/01-全景全书.md#L408) 将「语义定义（这个词是什么意思）」与「查询蓝图（这个量平常怎样算）」准确迁移到研究库「全文」口径约定场景；[03-工程精要.md §3.5](../../../docs/03-工程精要.md#L243-L245) 用补发/包裹/时区场景给出了极具工程价值的最小测试集，强化了「只看 SQL 能否运行会放过重复计数问题」。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

| 目标书 | 建议章节 | 具体问题与缺失内容 |
|---|---|---|
| `01-全景全书` | [§3.2 企业结构化数据的「近 100% 准确率」上下文工程](../../../docs/01-全景全书.md#sec-3-2)（L347–L350）及 [§10.2 总账](../../../docs/01-全景全书.md#L1121) | **遗漏第三支柱 `Value Searches`（向量 + 文本混合检索实体消歧）**：正文明确写成「由两层核心制品支撑：1. Schema Ontology；2. Query Blueprints」，把第 3 条位置给了 `Goog-05` 的 Knowledge Catalog，导致 `Goog-04` 自身的关键支柱 **Value Searches**（及 `"Westwod"` 误拼 + 经纪公司/城市双重实体碰撞示例）完全丢失；§10.2 总账行 L1121 同样只写了 `Schema Ontology + Query Blueprints`。 |
| `01-全景全书` | [§3.2](../../../docs/01-全景全书.md#sec-3-2)（L348–L349） | **写浅了 `Query Blueprints` 的双层结构与确定性外移**：未区分刚性高可解释的 **Templates**（整句意图 ↔ 参数化 SQL）与可组合泛化的 **Facets**（原子意图 ↔ SQL 片段 `T."price" BETWEEN $1 AND $2`）；也遗漏了用 **存储过程**（`school_score`）固化 A/B 实验排序权重、以及用 **Gemini CLI** 从示例生成 JSON 蓝图的工具化路径。 |
| `01-全景全书` | [§3.2](../../../docs/01-全景全书.md#sec-3-2)（L347） | **来源归属与示例口径略混**：L347 用「EMEA 净营收（Net Revenue）怎么扣减退单」举例，读起来易误以为出自 `Goog-04` 原文（原文实际为**房地产租户入驻五步流 + 房源/学区/经纪公司搜索**）；建议明确标注财务口径为本书自拟迁移示例，并补充 `Goog-04` 的具体载体工具名 **QueryData** 及四款支持数据库（AlloyDB、Cloud SQL PostgreSQL/MySQL、Spanner）。 |
| `02-产品精要` | [§2.2](../../../docs/02-产品精要.md#sec-2-2)（L80）及 [§11.1](../../../docs/02-产品精要.md#sec-11-1)（L533） | **缺少可解释性与消歧 UX 视角，且合并了 `Goog-04`/`05` 职责**：L533 将 `Goog-04、05` 并称「把业务定义和更新权限放在受管理的资料中」，实际**更新权限/自动发布阈值属 `Goog-05`**，而 `Goog-04` 真正面向产品的两项亮点——(1) **Templates 让工具向 HITL 解释问题如何被解读**，以及 (2) **Value Searches 在私有数据拼写/重名歧义时把冲突反馈给 Agent 触发澄清**——均未在产品精要中体现；也未点出 `school_ranking <= 5` 这类「LLM 拍脑袋硬阈值 vs 业务权衡排序」的产品坑。 |
| `03-工程精要` | [§3.5 数据库问答的难处往往在分母](../../../docs/03-工程精要.md#sec-3-5)（L243–L247） | **遗漏 `Value Searches`、`Templates` vs `Facets` 拆分与存储过程解耦**：工程精要非常到位地写了分母去重测试集，但提及 `Goog-04` 时仅点名 `Schema Ontology` 与 `Query Blueprint`，漏掉了工程落地最棘手的**私有取值纠错与重名实体消歧（Value Searches）**、高组合条件下的 **Facets 片段设计（含表别名规范）**、以及把复杂打分权重下沉为 **存储过程（`school_score`）** 的确定性边界设计。 |

---

## 8. 互动学习素材雏形

### 反例场景：一条「无报错、有结果、却会发错合同」的房源查询

一家租赁平台的 Agent 收到指令：「帮我查 **Westwod** 上个月已成交房源的经纪人平均响应时长，顺便找一套 **Riverside** 好学区附近的空房起草合同发给新租户。」开发者只给 Agent 接了数据库表结构（物理 DDL），没有配置 Value Searches 和 Query Blueprints。结果发生两件灾难：
1. 模型直接按 `WHERE city_name = 'Westwod'` 查询返回 0 行，它自作聪明在总结里写「Westwod 上月无成交，市场冷却」；实际上库里是 `Westwood`，而且它还同时是一家经纪公司名。
2. 对第二个请求，模型写出 `WHERE city_name = 'Riverside' AND school_ranking <= 5 ORDER BY proximity_miles ASC`，选出了一套距离学校 0.3 英里但评分仅第 5 档、且**其实不属于当前可租状态**（因为没表级 Ontology 标注 `status` 语义）的房源，并直接进入「起草租约 + 发邮件」步骤。

**反思问题**：如果只看 SQL 执行成功率（100% 无语法报错）和端到端运行完成率（100% 发出邮件），监控面板会亮红灯吗？三支柱分别该拦在哪一步？

### 证据判断题（含答案解析）

**题目**：某团队读完 `Goog-04` 后在内部立项汇报里写下两句话：
- ① 「Google Cloud 实证表明，5 步数据查询 Agent 的端到端成功率只有 59%，接入 QueryData 后可达近 100%。」
- ② 「`Goog-04` 之所以同时提出 Templates 和 Facets，是因为 Templates 准确率高且可解释，但无法灵活组合价格、面积、卧室数等多维条件。」

请问 ① 和 ② 哪句符合原文证据，哪句存在误读？

**答案与解析**：
- **① 严重误读**。`59%`（`0.90^5`）只是原文 L46–L52 中为了说明「多步误差复利」而举的**条件概率算例**，假设单步恒定 `90%`，并非任何真实基准测试或企业部署的实测结果；`"near-100%"` 则是 QueryData 的产品设计目标与标题定位，原文没有任何前后对照评测数据证明「接入后达到近 100%」。
- **② 符合原文证据**。原文 L102–L112 明确说明：Templates 提供极高准确率与可解释性，但灵活性低（只能回答预设的特定关键问法）；Facets 通过 `"parameterized_sql_snippet"` 将价格区间等条件泛化，从而在保持高准确率与可解释性的前提下覆盖大量组合问法。

### 可动手小练习（15 分钟）

选一个你手头真实项目的业务表（如工单、订单或内容发布表），用一份不超过 40 行的 JSON/Markdown 草案写出它的三支柱最小原型：
1. **Schema Ontology**：写 1 句库级描述 + 1 句表级边界描述 + 2 个最容易被误解的列名说明（注明单位、时区或枚举含义 + 2 个样本值）。
2. **Query Blueprints**：
   - 写 **1 条 Template**：包含 `parameterized_intent` 与 `parameterized_SQL`，故意放进一个 LLM 容易拍脑袋定阈值的复合业务规则（可写成伪存储过程或明确权重公式）。
   - 写 **2 条 Facets**：包含 `parameterized_intent` 与带固定表别名的 `parameterized_sql_snippet`（如 `T."created_at" >= $1`）。
3. **Value Search 测试用例**：构造 1 个包含**轻微拼写错误 + 库内同名多义**的用户输入，写明工具应当返回怎样的结构化消歧提示，而不是直接执行猜测的 SQL。

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

2026 年底回看，本篇抓住了结构化数据 Agent 的三条跨代不变量：
1. **概率解析与确定性计算分层**：强模型仍不知企业私有口径、A/B 权重与合法分母。把复合排序（如 `school_score`）下沉为存储过程与参数契约，呼应全库「**控制流分层**」不变量。
2. **「无报错但查错」须靠数据层消歧与可解释性兜底**：`"Westwod"` 误拼与「经纪公司 vs 城市」碰撞属私有取值缺失，而非语法短板；把静默猜错转为显式消歧提示，并向人工复核解释 SQL 解读，是高风险流信任门票。
3. **Context-as-Code 机械化治理**：将数据库上下文视作可审查、可测试、可回滚的代码资产，与年末「护栏取代祈祷」共识一致；四款数据库的 Context Sets 文档也是 Google Cloud 长期底座。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

[Goog-05](../google-cloud/Goog-05-knowledge-catalog-self-learning.md) 与 [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) 从「维护闭环」与「结构减法」收窄了本篇前提，且原文缺公开实证：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| 人工/Gemini CLI 编写静态本体与蓝图 | 少数 Agent、口径低频变更 | **已升级替代**：规模化后静态目录必失步；`Goog-05`（Preview）演进为扫描多源+脱敏轨迹、按引用与置信度（如 85%）分流发布或 CR 的闭环。 | [Goog-05](../google-cloud/Goog-05-knowledge-catalog-self-learning.md) |
| 为高频问法大量预置窄 Templates | 早期模型跨表推理稳定性有限 | **适用面收窄**：`Anth-21` 证实过度窄工具限制强模型上限；仅合规/营收/排序契约保留刚性 Templates 与存储过程，长尾退回本体+Facets。 | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) |
| 「近 100% 准确率」与 `0.9^5=59%` 算例 | 独立条件概率假设+产品目标 | **严谨降格**：无对照基准、成本或置信区间；步间常共享脏数据或被校验拦截，不可作实测成绩。下代模型须用独立多表回归集重测。 | [Goog-03](../google-cloud/Goog-03-devs-guide-production-agents.md) · [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| 四库 Context Sets 均等可用 | 未展开引擎差异与安全边界 | **待补测未决**：未验证 Facet 拼接防 fan-out、RLS 租户隔离及高并发延迟；选型前须按引擎实测。 | [Goog-05](../google-cloud/Goog-05-knowledge-catalog-self-learning.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

> 本厂全景脉络：[Google Cloud 体系纵深报告](../../vendors/03-Google-Cloud-体系纵深与企业落地.md)（§3.2 语义层演进与 §5 成熟度账本）。

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Goog-05 · Knowledge Catalog 自学习](../google-cloud/Goog-05-knowledge-catalog-self-learning.md) | Google Cloud · 2026-10-23 | **同厂演进**：将静态三支柱接上脱敏轨迹、引用、置信度分流与 OKF Context Sets（Preview）。 | 核心指标留静态蓝图；边缘漂移交自学习 CR 队列。 |
| [Anth-21 · 给 Agent Harness 做减法](../anthropic/Anth-21-unhobbling-agent-harnesses.md) | Anthropic · 2026-12-08 | **边界张力**：提醒窄工具束缚强模型，但明确保留安全与确定性业务边界。 | 删死板连接祈祷，留存储过程口径、消歧与权限闸门。 |
| [Anth-04 · 上下文检索如何减少遗漏](../anthropic/Anth-04-contextual-retrieval.md) | Anthropic · 2024-09-19 | **形态互补**：离线补全+混合检索治**文档**切块失语；数据库混合检索治**私有取值**消歧。 | 文档走 Contextual Retrieval，库内实体走 Value Searches。 |
| [Anth-24 · Agent 记忆由什么组成](../anthropic/Anth-24-components-of-agent-memory.md) | Anthropic · 2026-11-06 | **治理分歧**：明文 Markdown+Dreaming 对比受 IAM 管控、多域并存的 Context Sets。 | 小团队用可读 Markdown；多部门合规数据用受审批目录。 |
| [OAI-02 · 以 Codex 为主力的 Harness 工程](../openai/OAI-02-harness-engineering.md) | OpenAI · 2026-02-11 | **理念同构**：百行地图 `AGENTS.md`+CI 巡检与 Context-as-Code 同源。 | 代码仓建短地图+Linter；数仓建本体+蓝图测试集。 |

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四项待复核问题解答**：
1. **与 `Goog-05` 衔接**：`Goog-05`（Preview）补齐维护闭环——以 5 类富化制品承接静态三支柱，靠 PII 脱敏轨迹 4 类受阻信号与源端变更检测发现过期定义，按引用与阈值（例 85%）分流自动发布或人工 CR，并用 OKF Context Sets 解耦多域口径与 IAM 权限（仍缺误报率与运维成本数据）。
2. **「强耦合蓝图」与「Unhobbling」张力**：对照 `Anth-21`，**永不该删**的是确定性契约（`school_score` 权重、财务分母、消歧返回与 RLS）；**可减负**的是穷举长尾 Templates 与细碎 SQL 手把手提示。
3. **跨厂检索与记忆分工**：Value Searches 管强结构化库**运行时消歧**；`Anth-04` 管非结构化文档**离线补语境**；`Anth-24` 管跨会话经验（**在线笔记+Dreaming**）；`OAI-02` 管代码仓地图（**CI 巡检**），四者互补。
4. **跨库治理边界**：截至 2026-12，公开资料仍缺 AlloyDB / Cloud SQL PG·MySQL / Spanner 在多租户隔离、防 fan-out 与高并发写入的定量对比，仍列为 PoC 必测项。

**升级后「一全两精」与跨厂综合落位**：
- **01-全景全书**：[3.2](../../../docs/01-全景全书.md#sec-3-2) · [3.4](../../../docs/01-全景全书.md#sec-3-4)
- **02-产品精要**：[2.2](../../../docs/02-产品精要.md#sec-2-2) · [11.1](../../../docs/02-产品精要.md#sec-11-1)
- **03-工程精要**：[3.5](../../../docs/03-工程精要.md#sec-3-5)
- **综合母稿**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

**互动学习模块点子 ·「无报错错查」三支柱拦截沙盒**：用户面对一条含拼写错误、同名碰撞与模糊排序词（如 `"Westwod 好学区房"`）的租户入驻五步流，可分别拨动 **Ontology / Templates+存储过程 / Value Searches** 三个开关并点击运行；观察关闭任一开关时，仪表盘依然显示「SQL 执行成功 100%」，但下游自动签出错误城市或空房源租约，打开三开关后系统才触发显式消歧选项与可核查 SQL 解读卡片——直观反转「语法跑通 = 业务查对」的误区。
