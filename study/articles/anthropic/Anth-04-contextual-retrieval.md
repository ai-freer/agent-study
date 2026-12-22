---
id: "Anth-04"
vendor: "Anthropic"
title_zh: "上下文检索如何减少遗漏"
title_en: "Introducing Contextual Retrieval"
published_at: "2024-09-19"
era: "E1 (2024.09–2025.06)"
kind: "engineering"
domains:
  - "D3-检索与长期记忆"
  - "D2-循环与上下文工程"
  - "D9-效率与注意力经济学"
official_url: "https://www.anthropic.com/research/contextual-retrieval"
raw_path: "raw/anthropic/04-contextual-retrieval.md"
assets_count: 7
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-04 · 上下文检索如何减少遗漏

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 上下文检索如何减少遗漏 |
| 英文原题 | Introducing Contextual Retrieval |
| 厂商与作者 | Anthropic（研究与撰文：Daniel Ford；致谢：Orowa Sikder、Gautam Mittal、Kenneth Lien、Samuel Flamini、Lauren Polansky、Alex Albert、Susan Payne、Stuart Ritchie、Brad Abrams） |
| 发布日期与代际 | `2024-09-19` · `E1 (2024.09–2025.06)` |
| 资料类型 | `engineering`（检索架构方法论与跨领域实验报告） |
| 架构域 | `D3-检索与长期记忆`、`D2-循环与上下文工程`、`D9-效率与注意力经济学` |
| 官方原文外链 | <https://www.anthropic.com/research/contextual-retrieval> |
| 本地原文链接 | [原文](../../../raw/anthropic/04-contextual-retrieval.md)（214 行，17,291 B） |
| 本地附件/图表 | [04-00](../../../raw/anthropic/assets/04-00.webp)、[04-01](../../../raw/anthropic/assets/04-01.webp)、[04-02](../../../raw/anthropic/assets/04-02.webp)、[04-03](../../../raw/anthropic/assets/04-03.webp)、[04-04](../../../raw/anthropic/assets/04-04.webp)、[04-05](../../../raw/anthropic/assets/04-05.webp)、[04-06](../../../raw/anthropic/assets/04-06.webp)（共 7 张 `.webp`） |
| 现行三书映射 | [01-全景全书 §3.1](../../../docs/01-全景全书.md#sec-3-1)（另见 [§10.1](../../../docs/01-全景全书.md#sec-10-1)、[§10.2](../../../docs/01-全景全书.md#sec-10-1)）；[02-产品精要 ≈§7.4](../../../docs/02-产品精要.md#sec-7-4)；[03-工程精要 §3.4](../../../docs/03-工程精要.md#sec-3-4) |

---

## 1. 30 秒导读与问题语境

当 AI 模型需要接入企业客服知识库、法律判例或财报档案等专属背景知识时，开发者通常采用检索增强生成（RAG）从语料库中按需取出相关片段拼入提示词。但传统 RAG 有一个结构性病灶：**切块（chunking）会把片段从所属文档的语境里剥离出去**。原文以美国 SEC 财报库为例：面对提问 *"What was the revenue growth for ACME Corp in Q2 2023?"*，相关切片可能只写着 *"The company's revenue grew by 3% over the previous quarter."*——既没有公司名，也没有季度信息，导致语义向量检索与关键词检索双双失准。

Anthropic 在本文中提出 **Contextual Retrieval（上下文检索）**，包含两项对称的子技术：**Contextual Embeddings（上下文嵌入）** 与 **Contextual BM25（上下文 BM25）**。其核心动作极其克制：在离线预处理阶段，借助 Claude 3 Haiku 与 Prompt Caching（将整篇文档缓存复用，在基准假设下一次性成本为 **\$1.02 / 百万文档 Token**），为每个切片生成一段 **50–100 Token** 的定位头注并前置拼接，再分别送入 Embedding 模型与 TF-IDF/BM25 索引；运行时再用秩融合（rank fusion）合并两路候选并叠加 **Reranking（重排）**。

在原文以 `Gemini Text 004` 为代表、跨越多个知识域的评测中，Top-20 检索失败率（`1 - recall@20`）从单纯 Embedding 的 **5.7%** 降至 Contextual Embeddings 的 **3.7%**（降幅 35%）、再降至 Contextual Embeddings + Contextual BM25 的 **2.9%**（降幅 49%），叠加 Cohere Reranker 后进一步降至 **1.9%**（相对 5.7% 降幅 **67%**）。同时，原文开篇即给出一条朴素前提：**若知识库小于 200,000 Token（约 500 页材料），根本不需要 RAG，配合 Prompt Caching 直接把整个知识库放进提示词即可**。

---

## 2. 原文核心架构与机制拆解

### 2.1 第一道分流门：直接入模 vs RAG

原文在介绍 RAG 前专设 *"A note on simply using a longer prompt"* 一节，按语料规模做二分：

- **小型知识库（`< 200,000` Token，约 500 页材料）**：直接将全量知识库放入提示词，无需构建 RAG 或同类检索管线。结合数周前发布的 Claude Prompt Caching，跨 API 调用缓存高频复用前缀可将**延迟降低 `> 2x`、成本降低最高 90%**。
- **大型知识库（超出单窗口容量）**：才需要进入切块与索引管线。

### 2.2 标准双路 RAG 基线（Embedding + BM25）

原文指出单一稠密向量检索擅长语义关系，却容易漏掉唯一标识符或精确技术术语（典型反例：用户查询技术支持库中的 `"Error code TS-999"`，Embedding 可能找回泛化的错误码文档，却漏掉包含 `"TS-999"` 的精确记录）。为此，原文梳理了 **Embedding + BM25** 标准混合基线（BM25 建立在 TF-IDF 之上，引入文档长度归一化与词频饱和函数，防止高频常见词主导排序）：

1. 将文档语料库（corpus）切分为通常不超过数百 Token 的小块；
2. 分别为每个切片生成 TF-IDF 编码与语义向量（embedding）；
3. 运行时用 BM25 做精确词法匹配，用向量数据库做语义相似度匹配；
4. 用秩融合技术（rank fusion techniques；原文未限定具体公式或参数，仅作泛称）合并并去重两路结果；
5. 取 Top-K 切片拼入生成模型提示词产出回答。

### 2.3 Contextual Retrieval 预处理与组合运行时架构

Contextual Retrieval 并不发明新的检索算法，而是**前移语境恢复的时机**：在编码进向量库和 BM25 索引**之前**，用 LLM 读取「整篇文档 + 单个切片」，生成一段简短、切片专属的定位说明并前置拼接（prepend）。

原文给出的 ACME Corp 转换示例：

```text
original_chunk = "The company's revenue grew by 3% over the previous quarter."

contextualized_chunk = "This chunk is from an SEC filing on ACME corp's performance in Q2 2023; the previous quarter's revenue was $314 million. The company's revenue grew by 3% over the previous quarter."
```

注意这段头注不仅补齐了文档来源、主体（ACME corp）与时间（Q2 2023），还从全文其他位置带入了计算口径相关的关键锚点（上一季度营收 `$314 million`）。

```mermaid
flowchart LR
    subgraph PREP["预处理阶段 (Offline Preprocessing)"]
        D["原始文档 (Whole Document)"] --> S["切块 (Chunk 1..X)"]
        D --> P["Claude 3 Haiku (命中 Prompt Caching)"]
        S --> P
        P -->|"50-100 Token 定位头注"| C["Context_i + Chunk_i"]
        C --> EMB["Embedding 模型"]
        C --> TF["TF-IDF 编码器"]
        EMB --> VDB["向量数据库 (Contextual Embeddings)"]
        TF --> IDX["TF-IDF/BM25 索引 (Contextual BM25)"]
    end

    subgraph RUN["运行时阶段 (Online Runtime)"]
        Q["用户查询 (Query)"] --> VDB
        Q --> IDX
        VDB --> RF["秩融合与去重 (Rank Fusion)"]
        IDX --> RF
        RF -->|"Top-N 候选 (原文取 150)"| RR["重排模型 (Reranker: Cohere)"]
        RR -->|"Top-K 精选 (原文取 20)"| GM["生成模型 (Claude)"]
        GM --> R["最终回答 (Response)"]
    end
```

### 2.4 语境生成提示词契约（Prompt Contract）

原文公开了在实验中使用 Claude 3 Haiku 生成切片语境的完整提示词模板：

```text
<document> 
{{WHOLE_DOCUMENT}} 
</document> 
Here is the chunk we want to situate within the whole document 
<chunk> 
{{CHUNK_CONTENT}} 
</chunk> 
Please give a short succinct context to situate this chunk within the overall document for the purposes of improving search retrieval of the chunk. Answer only with the succinct context and nothing else.
```

该契约有三个工程设计要点：
- **输入结构固定**：`<document>` 在前、`<chunk>` 在后，利用稳定前缀最大化 Prompt Caching 命中率；
- **目标明确限定**：显式要求生成服务于「改善搜索检索定位（improving search retrieval of the chunk）」的简短语境，而非泛泛总结全文；
- **输出无噪声**：`"Answer only with the succinct context and nothing else."` 避免寒暄或解释文字污染向量和 BM25 词频。根据附图 `04-02.webp` 与正文说明，返回头注通常为 **50–100 Token**。

### 2.5 与既有上下文增强方案的区隔

原文明确将 Contextual Retrieval 与三类既有方案区分开，并直接交代了其中两类的内部评测印象（未展开详细数值）：

| 既有方法 | 原文引用 | Anthropic 内部态度 |
|---|---|---|
| 给切片附加通用文档摘要（adding generic document summaries to chunks） | `aclanthology.org/W02-0405.pdf` | 已实验，**收益非常有限（very limited gains）** |
| 假设性文档嵌入（HyDE） | `arxiv.org/abs/2212.10496` | 仅列为差异化既有方法，未报告本文对比数据 |
| 基于摘要的索引（summary-based indexing） | LlamaIndex 博客 | 已评测，**效果较差（low performance）** |

### 2.6 运行时重排（Reranking）与四项实施考量

在融合召回后，大知识库往往产生大量相关性参差不齐的候选切片。原文接入 Reranking 形成两阶段检索漏斗：
1. 初始混合检索返回 **Top-N**（原文实验取 **150**）；
2. 将 Top-150 切片与用户查询一并送入重排模型（原文使用 **Cohere reranker**，并行打分）；
3. 按相关性得分精选 **Top-K**（原文实验比较 5、10、20，取 **20**）；
4. 将 Top-20 切片注入生成模型上下文生成答案。

此外，原文列出 4 项实现考量与 1 条评测叮嘱：
1. **切块边界（Chunk boundaries）**：切块大小、边界与重叠度会影响检索表现（原文此处标有脚注 `<sup>1</sup>`，但抓取文本未包含脚注正文）；
2. **嵌入模型（Embedding model）**：所有被测模型都从语境化中受益，但受益幅度不一，**Gemini 与 Voyage** 表现尤其突出；
3. **定制语境化提示词（Custom contextualizer prompts）**：通用模板效果已不错，结合业务域定制（例如注入仅在其他文档里定义过的关键术语表 glossary）可能进一步提升；
4. **召回数量（Number of chunks）**：在 5 / 10 / 20 三档测试中，**Top-20** 效果最佳，但过多内容也可能分散模型注意力，需结合自身场景实验；
5. **始终跑评测（Always run evals）**：生成回答时，传入带语境的切片并**明确区分哪部分是生成语境、哪部分是原始切片**，可能会改善回答质量。

### 2.7 Prompt Caching 成本模型

原文给出一次性生成上下文切片的算例前提与结果：
- 切片长度：`800` Token
- 文档长度：`8k` Token（约 10 个切片共用 1 次文档缓存）
- 上下文指令长度：`50` Token
- 每切片生成的上下文长度：`100` Token
- 结论：**一次性预处理成本为 `$1.02` / 百万文档 Token**（注：原文未在文中列出 Claude 3 Haiku 的单价拆解、缓存写入/读取倍率以及后续 Embedding、存储与线上 Reranker 费用）。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

#### A. 正文主结果（`Gemini Text 004` · 五个评估子集均值）

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 直接入模阈值与 Prompt Caching | 小型知识库（`< 200,000` Token，约 500 页） | 不使用缓存的重复全量提示 | 延迟降低 **`> 2x`**，成本降低最高 **90%** | *"A note on simply using a longer prompt"* | 属于 Claude Prompt Caching 特性宣称，非本文针对 RAG 的端到端对照实验；未注明计费口径与并发条件 |
| 语境预处理成本算例 | 800-token chunk、8k-token doc、50-token prompt、100-token context | 不使用 Prompt Caching 时每次重复传入全文 | **`$1.02` / 百万文档 Token**（一次性） | *"Using Prompt Caching to reduce the costs..."* | 仅覆盖语境生成调用，不含切片重跑、Embedding API、向量/BM25 索引存储与线上 Rerank 费用 |
| Standard Hybrid (`Embedding + BM25`) | `1 - recall@20`（附录 I 五子集均值，`Gemini Text 004`） | Standard `Embedding` (**5.7%**) | **5.0%**（精确均值 4.96%；相对降约 12.3%） | 附图 `04-03.webp` / `04-05.webp`（正文未写此值） | 仅基于 `Gemini Text 004`；非语境 BM25 在部分子集（如 Codebases-Vague 6.9%→7.0%）反而略微变差 |
| Standard Reranked (`Reranked Embedding + BM25`) | `1 - recall@20`（五子集均值，Cohere Reranker，Top-150→Top-20） | Standard `Embedding` (**5.7%**) / `Embedding + BM25` (**5.0%**) | **3.5%**（精确均值 3.48%；相对 5.7% 降约 38.6%） | 附图 `04-05.webp`（正文未写此值） | 极关键但易被忽略的基线：**不加语境仅加重排，就已拿下大半收益** |
| Contextual Embeddings | `1 - recall@20`（五子集均值，`Gemini Text 004`） | Standard `Embedding` (**5.7%**) | **3.7%**（相对降 **35%**；绝对差 2.0pp） | *"Performance improvements"*、`04-03.webp` | 仅衡量 Top-20 是否命中相关文档，不代表最终回答正确率 |
| Contextual Embeddings + Contextual BM25 | `1 - recall@20`（五子集均值，`Gemini Text 004`） | Standard `Embedding` (**5.7%**) | **2.9%**（相对降 **49%**；绝对差 2.8pp） | *"Performance improvements"*、`04-03.webp` | 相对 `Reranked Embedding + BM25`（3.5%）领先 0.6pp，但在 ArXiv / Science 部分模型上落后于「标准混合+重排」 |
| Reranked Contextual Embeddings + cBM25 | `1 - recall@20`（五子集均值，Cohere Reranker，Top-150→Top-20） | Standard `Embedding` (**5.7%**) / Standard Reranked (**3.5%**) | **1.9%**（相对 5.7% 降 **67%**，Δ=3.8pp；相对 3.5% 降约 **45.7%**，Δ=1.6pp） | *"Further boosting performance with Reranking"*、`04-05.webp` | 所有收益叠加的最高配；若基线已是「标准混合+重排」，增量边际收益是 **1.6pp（而非 3.8pp）** |
| 召回切片数 Top-5 / 10 / 20 | 比较不同 Top-K 对检索表现的影响 | Top-5、Top-10（详细数值见外链 Appendix II PDF） | **Top-20** 在三档中最优 | *"Implementation considerations"* 第 4 条、Conclusion | 正文未贴具体数值；且 Top-20 会增加生成侧输入 Token 与潜在干扰 |

#### B. 附录 I 全量矩阵（`04-06.webp` 逐项转录 · `% Failed Retrievals @ 20`）

> 格式：`Embedding` / `Emb+BM25` / `Reranked Emb+BM25` / `Ctx Emb` / `Ctx Emb+cBM25` / `Reranked Ctx Emb+cBM25`（数值单位：`%`，越低越好）

| 评估子集 | Voyage-2 | Voyage Large-2 | Cohere Multi v3.0 | Cohere Eng v3.0 | Gemini 001 | Gemini Text 004 |
|---|---|---|---|---|---|---|
| **Codebases** | 9.9 / 9.2 / 4.9 / 7.2 / 4.9 / **2.9** | 7.7 / 8.1 / 5.6 / 6.2 / 5.3 / **2.1** | 9.1 / 9.4 / 5.5 / 5.4 / 5.5 / **3.3** | 10.1 / 10.5 / 5.4 / 8.2 / 5.6 / **2.9** | 8.8 / 7.0 / 5.6 / 6.7 / 4.9 / **2.9** | 9.6 / 8.2 / 5.2 / 6.5 / 5.0 / **2.9** |
| **Codebases-Vague** | 8.5 / 7.1 / 5.2 / 3.9 / 4.1 / **3.7** | 7.6 / 6.6 / 5.2 / 6.2 / 4.6 / **4.2** | 9.1 / 8.8 / 5.2 / 6.8 / 5.4 / **3.7** | 7.9 / 7.2 / 5.2 / 7.7 / 5.1 / **4.2** | 10.8 / 8.1 / 5.1 / 5.9 / 5.2 / **4.1** | 6.9 / 7.0 / 5.1 / 5.6 / 5.0 / **4.1** |
| **Fiction** | 13.0 / 7.8 / 5.5 / 7.0 / 2.9 / **1.4** | 13.1 / 6.8 / 4.8 / 7.8 / 2.8 / **1.1** | 19.0 / 8.5 / 5.3 / 8.0 / 2.9 / **1.1** | 17.9 / 9.7 / 5.9 / 7.9 / 3.3 / **1.7** | 9.5 / 7.9 / 5.5 / 4.2 / 2.8 / **1.3** | 7.4 / 6.4 / 5.2 / 3.1 / 2.4 / **1.2** |
| **ArXiv Papers** | 3.5 / 2.7 / **1.0** / 2.9 / 2.0 / **1.0** | 2.2 / 2.3 / **1.0** / 2.0 / 1.6 / **1.0** | 15.4 / 5.2 / 1.6 / 4.6 / 2.6 / **1.0** | 14.2 / 4.6 / 1.5 / 4.4 / 1.9 / **1.0** | 7.0 / 4.0 / **1.1** / 2.5 / 1.9 / **1.1** | 2.7 / 2.3 / **1.0** / 2.0 / 1.5 / **1.0** |
| **Science Papers** | 3.8 / 1.6 / 0.7 / 2.7 / 1.0 / **0.4** | 3.2 / 1.4 / 0.9 / 2.3 / 0.9 / **0.3** | 5.8 / 1.9 / 0.9 / 3.6 / 1.0 / **0.6** | 4.7 / 1.6 / 0.7 / 3.3 / 0.8 / **0.5** | 3.7 / 1.7 / 0.9 / 2.5 / 0.8 / **0.5** | 1.9 / 0.9 / 0.9 / 1.4 / 0.6 / **0.4** |

从这张完整矩阵可核算出原文正文未曾强调的三项重要观察：
1. **五子集算术均值与正文完全吻合**：对 `Gemini Text 004` 列求平均得 `5.70%` / `4.96%` / `3.48%` / `3.72%` / `2.90%` / `1.92%`，四舍五入后与 `04-05.webp` 柱值（`5.7%` / `5.0%` / `3.5%` / `3.7%` / `2.9%` / `1.9%`）逐一对应。
2. **领域敏感度悬殊**：在 **ArXiv Papers** 上，只要启用了重排 + BM25，Voyage-2（`1.0%`）、Voyage Large-2（`1.0%`）、Gemini 001（`1.1%`）、Gemini Text 004（`1.0%`）四款模型**叠加 Contextual Retrieval 的增量收益为 0**（仅 Cohere 两款仍从 `1.6%/1.5%` 降至 `1.0%`）。而在 **Codebases** 与 **Fiction** 这类指代隐晦、跨段依赖强的语料上，Contextual Retrieval + 重排的叠加优势最为显著（如 Codebases `Voyage Large-2` 从 `5.6% → 2.1%`，Fiction `Cohere Multi v3.0` 从 `5.3% → 1.1%`）。
3. **局部非单调现象**：不加语境的 `BM25` 在部分代码与论文组合上反而拉高失败率（如 Codebases 上 `Voyage Large-2` `7.7% → 8.1%`、`Cohere Eng v3.0` `10.1% → 10.5%`、`Cohere Multi v3.0` `9.1% → 9.4%`）；甚至 `Contextual BM25` 也有两处轻微回退（Codebases-Vague `Voyage-2` `3.9% → 4.1%`、Codebases `Cohere Multi v3.0` `5.4% → 5.5%`）。这说明「BM25 总是增益」并非绝对规律，必须针对自身语料验证。

### 3.2 原文图表与本地资产索引

| 本地资产 | 图题/类型 | 回答的核心问题 | 关键视觉信息与正文补充 |
|---|---|---|---|
| [04-00.webp](../../../raw/anthropic/assets/04-00.webp) | 题图（抽象插画） | 视觉隐喻 | 蓝底散落绿色网格圆点，隐喻分散的知识片段 |
| [04-01.webp](../../../raw/anthropic/assets/04-01.webp) | `Standard RAG` 架构图 | 传统双路混合 RAG 如何区分预处理与运行时？ | 清晰划分 `PREPROCESSING`（Corpus→Chunks→Embedding/TF-IDF→Vector DB/TF-IDF index）与 `RUNTIME`（Query→双路检索→Rank fusion→Top K chunks→Generative model→Response） |
| [04-02.webp](../../../raw/anthropic/assets/04-02.webp) | `Contextual Retrieval Preprocessing` 架构图 | Contextual Retrieval 改动了流水线的哪一段？ | 新增蓝框环节：将整篇文档与 `Chunk 1..X` 一并送入 Claude，每块输出 **50–100 Token** 定位语境并前置拼接为 `Context i + Chunk i` 后再入双索引（图中标为 `TF-IDF vectors`） |
| [04-03.webp](../../../raw/anthropic/assets/04-03.webp) | `AVERAGE % Failed Retrievals @20` 柱状图（无重排） | 不加重排时，Contextual Embeddings 与 cBM25 各自贡献多少？ | 补齐了正文漏写的 `Embedding + BM25` 基线柱值：**5.7% → 5.0% → 3.7% → 2.9%** |
| [04-04.webp](../../../raw/anthropic/assets/04-04.webp) | `Combined` 架构图 | 完整方案（Contextual Retrieval + Reranking）如何串联？ | 在 `Rank fusion`（输出 `Top N chunks`）与 `Generative model`（输入 `Top K chunks`）之间插入 `Reranker` |
| [04-05.webp](../../../raw/anthropic/assets/04-05.webp) | `AVERAGE % Failed Retrievals @20` 柱状图（含重排） | 重排在「标准 RAG」与「上下文检索」中各能降多少失败率？ | 补齐了正文漏写的 `Reranked embedding + BM25` 关键基线：**5.7% / 5.0% / 3.5% vs 3.7% / 2.9% / 1.9%** |
| [04-06.webp](../../../raw/anthropic/assets/04-06.webp) | Appendix I 五子集 × 六模型分组柱状图 | 结论是否在所有领域和 Embedding 提供商上一致成立？ | 揭示正文未点名的第 5 个子集 `Codebases-Vague`、ArXiv 上的重排饱和现象（4/6 模型增量归零），以及 BM25 局部略增失败率的非单调细节 |

### 3.3 重要外部链接与延伸资源

| 外部链接 | 类型 | 原文引用语境与作用 |
|---|---|---|
| <https://platform.claude.com/cookbook/capabilities-contextual-embeddings-guide> | 官方 Cookbook | 全文出现 3 次，提供使用 Claude 部署 Contextual Retrieval 的可运行实现教程 |
| <https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching> | 官方文档 | Claude Prompt Caching 说明（`<200k` 直接入模与低成本语境生成的基础） |
| <https://platform.claude.com/cookbook/misc-prompt-caching> | 官方 Cookbook | Prompt Caching 实现演示 |
| <https://aclanthology.org/W02-0405.pdf> | 学术论文 | 既有方法参考：给切片附加通用文档摘要（Anthropic 称实测收益很有限） |
| <https://arxiv.org/abs/2212.10496> | 学术论文 | 既有方法参考：假设性文档嵌入（HyDE），作为差异化对照引用 |
| <https://www.llamaindex.ai/blog/a-new-document-summary-index-for-llm-powered-qa-systems-9a32ece2f9ec> | 工程博客 | 既有方法参考：LlamaIndex 基于摘要的索引（Anthropic 称实测效果较差） |
| <https://assets.anthropic.com/m/1632cded0a125333/original/Contextual-Retrieval-Appendix-2.pdf> | 官方附录 PDF | **Appendix II**：包含 `Retrievals @10` 与 `@5` 分解结果，以及各领域问答示例 |
| <https://ai.google.dev/gemini-api/docs/embeddings> | 模型文档 | Gemini Embeddings（文中表现最优的两家向量模型之一，`Gemini Text 004` 为主图基准） |
| <https://www.voyageai.com/> | 模型官网 | Voyage Embeddings（文中表现最优的两家向量模型之一） |
| <https://cohere.com/rerank> | 模型/服务页 | Cohere Rerank（本文全部重排实验实际使用的重排模型） |
| <https://docs.voyageai.com/docs/reranker> | 模型文档 | Voyage Reranker（原文明确注明因时间有限未测试） |

---

## 4. 产品与 UX 视角提炼

1. **先帮用户省掉不该建的复杂系统**：原文把「小于 200,000 Token（约 500 页）就不要上 RAG」放在第一章开篇，对产品规划有极强约束力——许多垂直助手（产品手册、小团队 FAQ、单个案件卷宗）上线初期强行引入向量库，只会把用户本来能靠全文阅读得到的完整回答变成碎片拼接。
2. **「拿漏了」比「答错了」更隐蔽**：在客服、法务和财报分析场景里，模型漏召回一条限定条件或例外条款时，往往仍能用剩余片段生成流畅却片面的答案。Contextual Retrieval 解决的是前端召回遗漏；但从产品信任角度看，如果将 LLM 生成的 50–100 Token 头注直接当成原文展示给用户，用户可能无法区分哪句是原始披露、哪句是 AI 补写（原文也提示生成侧应区分 context 与 chunk）。因此 UI 引用卡片应始终锚定原始切片文本。
3. **重排是「延迟 vs 准确性」的显性产品旋钮**：原文指出重排虽可并行打分，仍会增加运行时延迟和成本。产品上应根据交互形态区分：实时客服对话或补全提示可缩减 `Top-N` 候选数换取低首字延迟，异步法务/财务研报分析则可拉高 `Top-N` 与 `Top-K` 换取更低遗漏率。

---

## 5. 工程与生产落地提炼

1. **把算力前置到索引期并利用前缀缓存**：`document` 在 `<chunk>` 之前的提示词布局，使整篇 8k-token 文档只需缓存一次即可为约 10 个切片并发生成头注，将一次性构建成本压至 **\$1.02 / 百万文档 Token**（800-token chunk 等前提下）。
2. **双路混合不是万能开关，而是需按语料验证的组件**：原文结论虽概括「Embeddings+BM25 优于纯 Embeddings」，但附录 I 证明在代码库等场景下未经语境化的 BM25 可能拉低 Recall@20。落地时应分别记录 `Emb`、`Emb+BM25`、`Reranked Emb+BM25`、`Ctx Emb`、`Ctx Emb+cBM25`、`Reranked Ctx Emb+cBM25` 六档消融，**尤其要先测「标准混合+重排」基线**，判断 1.6pp（甚至在 ArXiv 上的 0pp）增量是否值得引入离线 LLM 预处理与索引重建复杂度。
3. **分层调优 checklist**：
   - 切块策略：关注大小、边界与重叠（原文未给统一最优值）；
   - 定制语境提示词：针对专业领域把跨文档术语表（glossary）注入提示词；
   - 两阶段漏斗：初始混合召回 `Top-150` → 重排 → 精选 `Top-20`，按自身用例在 5/10/20 或更高档位做对照实验；
   - 生成侧隔离标记：向生成模型传参时，用明确边界区分生成的 `context` 与原始 `chunk`，并通过端到端评测确认是否真能提升最终答案质量。
4. **切忌混淆指标层**：原文主指标是 `1 - recall@20`（检索层失败率），并不等同于端到端回答准确率。工程验收必须同时建立检索层（是否拿到必读证据）与生成层（是否用对证据、未发生幻觉或旧值污染）两套评测。

---

## 6. 原文局限、隐含前提与未决问题

1. **缺少端到端生成质量与人工评估数字**：开篇称检索提升 *"directly translates to better performance in downstream tasks"*，但正文与附录 I 均只报告 `1 - recall@20` 检索失败率，未给出回答准确率、忠实度或幻觉率的量化对比。
2. **基线叙事存在选择性聚焦**：正文与两张主柱图标题都以纯 `Embedding`（5.7%）为分母强调「-49%」「-67%」，未在正文显式讨论 `Reranked Embedding + BM25`（3.5%）这一更强的工程基线，也未解释为何在 **ArXiv Papers** 上 4/6 模型启用 Contextual Retrieval 后相对重排混合基线零增益。
3. **数据规模、评测集构造与文档更新成本未公开**：正文未披露五个子集各有多少文档与查询（示例需跳转 Appendix II PDF），未提供切块参数、脚注 `<sup>1</sup>` 正文（本地抓取稿缺失）、秩融合具体算法（未明确是否为 RRF 及常数 `k`），也未讨论**高频变更文档库**（如持续编辑的 Wiki、增删频繁的代码仓库）在每次修改时重跑整篇上下文头注的维护成本与一致性问题。
4. **单文档假设与多文档/权限边界未涉及**：语境化提示词只把当前切片所属的 `WHOLE_DOCUMENT` 喂给 Claude；若文档本身大于单个窗口、或信息依赖跨文档定义（原文第 3 条考量轻描淡写提了一句 glossary），以及企业多租户权限场景下「文档含高敏章节而低敏切片能否携带该语境头注」，原文均未处理。
5. **重排器与 LLM 覆盖单一**：仅测试了 Claude 3 Haiku 生成语境（未对比更小/更大模型或开源模型）和 Cohere reranker（未测 Voyage reranker），也没有给出延迟（ms）与线上 QPS 成本曲线。
6. **模型生成的语境头注存在事实漂移风险**：若 LLM 在生成头注时误读数字或时间（如把 Q1 营收写成 Q2），这一错误将被永久写入向量与 BM25 双索引，并污染后续检索与生成——原文未给出头注幻觉抽检率或纠错机制。
7. **2024 年 9 月的静态快照局限**：`<200k` 阈值、`$1.02` 单价、以及 6 款 2024 年中期 Embedding 模型均对应发文当时的定价与能力边界，换用后续模型或窗口后需重新测算。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **[01-全景全书 §3.1](../../../docs/01-全景全书.md#sec-3-1)（另见 [§10.1](../../../docs/01-全景全书.md#sec-10-1)、[§10.2](../../../docs/01-全景全书.md#sec-10-1)）**：准确提炼了 `<200,000` Token 先直接入模的第一判断门、ACME 财报切块丢语境示例、50–100 Token 语境头注 + Prompt Caching（`$1.02 / 百万文档 Token`）、Contextual Embeddings + Contextual BM25 + 重排（Top-150 → Top-20）的双路管线，以及 `-49%` / `-67%`（`5.7% → 1.9%`）的核心数字。
- **[03-工程精要 §3.4](../../../docs/03-工程精要.md#sec-3-4)**：精准转述了 `5.7% → 3.7% → 2.9% → 1.9%` 的递进关系与 3.8 个百分点绝对差，并做出极佳的工程区分——指出该指标度量的是检索失败，**无法推出最终工单答复也有 98.1% 正确率**；同时补上了「语境说明是检索辅助，最终证据仍应指向原文」及「跨访问级别生成语境需防高权限信息泄露」两项实用原则。
- **[02-产品精要 ≈§7.4](../../../docs/02-产品精要.md#sec-7-4)**：仅在「后台整理也要证明自己值得运行」一节以 `Anth-24` 为例讨论离线知识整理 ROI，**正文未直接引用或提及 `Anth-04`**（仅在索引中被弱映射至此）。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · 建议章节：`§3.1`（静态大文档库 Contextual Retrieval）**
   - **遗漏强基线数字**：正文只写了 `5.7% → 2.9% (-49%) → 1.9% (-67%)`，漏掉了 **`Embedding + BM25`（5.0%）**、**`Contextual Embedding` 单步（3.7%，-35%）** 以及最关键的 **`Reranked Embedding + BM25`（3.5%）**——缺少 3.5% 基线会使读者误把重排自身的贡献也全算在 Contextual Retrieval 头上。
   - **未核验术语溯源**：`§3.1` 第 333 行写道「通过**倒数排名融合（RRF）**合并两路候选（例如取 Top-150）」，但 `Anth-04` 原文只泛称 `rank fusion techniques`，并未指明 RRF。建议注明「具体秩融合算法原文未限定，工程上常用 RRF」。
   - **缺失 `$1.02` 成本前提与覆盖范围**：第 330 行直接写 `$1.02 / 百万文档 Token`，建议补齐 800-token chunk、8k-token doc、50-token prompt、100-token context 与 Claude 3 Haiku 这一组假设，并明确不含 Embedding、存储与线上 Rerank 费用。
   - **附录 I 关键反例与子集遗漏**：漏掉了第 5 个评估子集 **`Codebases-Vague`**，以及两个极有价值的实证边界——（a）`ArXiv Papers` 上 4/6 模型在「标准混合+重排」后 Contextual Retrieval 增量为 0；（b）非语境 BM25 在多组代码库测试上反而略微推高失败率。
   - **缺失 `<200k` Prompt Caching 指标、提示词模板与生成侧区分提示**：未提延迟降 `>2x` / 成本降最高 90%、未附可复用的 Claude 语境生成提示词结构，也未提示「生成侧传入切片时应区分 context 与 chunk」。
2. **`02-产品精要` · 建议章节：`≈§7.4`（或新增检索交互小节）**
   - **正文完全缺席 `Anth-04`**：`§7.4` 目前仅讨论 `Anth-24` 的后台知识整理。建议补入三类产品权衡——（1）小库（`200k` 级别）不盲目建检索的产品克制；（2）Reranking 带来的「延迟 vs 遗漏率」体验旋钮；（3）AI 生成的语境头注不应混充原文引用展示给终端用户，避免归因失真。
3. **`03-工程精要` · 建议章节：`§3.4`（文档检索先关心「有没有拿到」，再关心「有没有用对」）**
   - **遗漏关键基线与边界**：虽写准了 `5.7% → 3.7% → 2.9% → 1.9%`，但缺少 `Embedding + BM25`（5.0%）与 **`Reranked Embedding + BM25`（3.5%）** 两个对照点，读者无法判断「只加重排、不重建离线 LLM 索引」到底能拿走多少收益；也未提及 `ArXiv Papers` 上重排已饱和、以及 BM25 在代码子集上的局部非单调现象。
   - **漏掉实施细节**：未写明原文推荐的 `50–100 Token` 头注长度、`<document>` 在前的缓存友好模板、`Top-150 → Top-20` 重排漏斗，以及 `$1.02 / 百万文档 Token` 预处理成本算例。

---

## 8. 互动学习素材雏形

- **反例场景（为什么「直接上 Contextual Retrieval」有时是负收益？）**
  一支学术文献助手团队管理着 10,000 篇 ArXiv PDF，当前线上已经部署了 `Gemini Text 004 + BM25 + Cohere Reranker (Top-150 → Top-20)`。经理读到 `Anth-04` 标题「失败率降低 67%」，拍板投入两周预算把所有论文重跑 Claude 生成语境头注并重建双索引。**结果如何？** 对照附录 I `ArXiv Papers` 数据，`Gemini Text 004` 在 `Reranked Embedding + BM25` 下失败率已是 **1.0%**，加上 Contextual Retrieval 之后**仍然是 1.0%**——团队白白承担了预处理费用、流水线维护复杂度与潜在的头注幻觉风险。

- **证据判断题**
  *题目*：根据 `Anth-04` 正文及附图 `04-05.webp`、`04-06.webp`，以下说法正确的是？
  - A. Contextual Retrieval 将端到端问答错误率从 5.7% 降到 1.9%（准确率为 98.1%）。
  - B. 在 `Gemini Text 004` 五子集均值上，若基线已是 `Reranked Embedding + BM25`，再叠加 Contextual Retrieval 仍能将失败率再降约 67%。
  - C. 在所有被测的 5 个数据集 × 6 款 Embedding 模型中，加入非语境 BM25 总是严格降低 Top-20 检索失败率。
  - D. 在 `Gemini Text 004` 五子集均值上，相对 `Reranked Embedding + BM25`（3.5%），完整方案（1.9%）带来的绝对降幅为 1.6 个百分点（相对降幅约 45.7%）。
  - **答案与解析**：**D**。A 错：`1 - recall@20` 只度量 Top-20 是否漏召回相关文档，不是最终回答准确率。B 错：67% 是相对纯 `Embedding`（5.7%）计算的，相对已带重排的混合基线（3.5%）降幅约为 `(3.5-1.9)/3.5 ≈ 45.7%`。C 错：附录 I 中多组代码库与 ArXiv 实验里，非语境 BM25 反而小幅推高了失败率（例如 Codebases 上 `Cohere Eng v3.0` 从 10.1% 升至 10.5%）。

- **可动手小练习（15 分钟验证）**
  找一份 20–50 页的内部制度或技术文档，构造 10 个含指代词或跨段依赖的查询（如「华东区的例外退货时限是几天？」），手工挑出 5 个容易丢失上下文的切片，用 `Anth-04` 的 `<document>/<chunk>` 提示词生成 50–100 Token 头注。在同一个检索脚本里分别对比 4 组 Top-5 命中情况：（1）原始切片 Embedding；（2）原始切片 Embedding+BM25；（3）原始切片 Embedding+BM25+重排；（4）带头注切片 Embedding+BM25+重排。记录**究竟有几道题是「重排救不回来、必须靠头注才能救回来」的**，再决定你自己的业务语料是否值得上线 Contextual Retrieval。

---

## 9. 2026-12 终局回望校准

> **漂移分级**：`T1`（高漂移 / 早期奠基并被收窄）｜ **校准日期**：`2026-12-21` ｜ **定位**：`E1` 奠基期首篇检索工程文献，[范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) **R09** 起点及 12 篇最易误读篇目之首。

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

即使窗口迈向 `1M`、Agent 能自主 `grep` 与进沙箱，`Anth-04` 四条工程直觉依然成立：

1. **先省掉不该建的索引**：开篇把 `< 200,000` Token（约 500 页）直入模与 Prompt Caching 放在 RAG 之前，确立「能用稳定前缀解决，就不提前建向量库」的克制纪律（呼应 `OAI-08` 与 `Anth-21`）。
2. **「语义 + 精确词法 + 重排」骨架**：对需精确命中错误码、条款号与专名的**静态非结构化大文档库**，稠密向量 + BM25 + 两阶段漏斗（`Top-150 → Top-20`）仍是生产最稳 `GA` 基线（见 [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) 配方 A）。
3. **把算力前置到稳定前缀**：`<document>` 置于 `<chunk>` 前，使整篇文档缓存一次即可并发服务约 10 个切片，与 `OAI-08`、`DS-15` 的跨厂不变量 **I2「前缀缓存神圣化」** 同构。
4. **检索与生成拆开验收，头注不混充原文**：原文提示区分 `context` 与 `chunk`；`Anth-24` 进一步收束为「原始文档/Transcript 是唯一真值源，派生索引仅作路由辅助」。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

最大误读是把 2024-09 在**静态语料 + 召回指标**上成立的法则，外推到动态代码库、多租户 Agent 与强推理模型。对照如下：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **全库预跑 LLM 头注为默认首选** | 静态文档库，缺成熟 Agentic 文件探索 | **收窄为三层选型之一**：动态代码库改走 JIT 探索，跨文档综合大库评估 `Wiki + Search`（Stainless `54%→61%` vs 纯搜索 `53%`）；仅**单段精查静态库**保留本方案。 | [`Anth-03`](../anthropic/Anth-03-effective-context-engineering-for-ai-agents.md) · [`Anth-24`](../anthropic/Anth-24-components-of-agent-memory.md) |
| **`< 200,000` Token 直接入模** | 单租户静态库，假设窗口内等权可读 | **升级为四维判断门**：`DS-15` 显示 1M 窗口 MRCR 8-needle 在 `>128K` 后掉点（1024K：`0.59`/`0.49`）；叠加 Context Rot 与权限隔离，须同看**容量 × 注意力 × 权限 × 更新频率**。 | [`Anth-03`](../anthropic/Anth-03-effective-context-engineering-for-ai-agents.md) · [`DS-15`](../deepseek/DS-15-paper-deepseek-v4.md) |
| **标题强调「-49% / -67%」** | 以纯 `Embedding`（`5.7%`）为分母的 `1 - recall@20` | **须补强基线并重测端到端**：相对 `Reranked Emb+BM25`（**`3.5%`**），完整方案（`1.9%`）仅增 **1.6pp**；**ArXiv 上 4/6 模型零增益**，且非最终答对率。 | 本篇附录 I `04-06.webp` · [`MiniMax-01`](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| **`\$1.02` / 百万文档 Token 账本** | Haiku 当期定价、8k 文档/800 切片、静态不变 | **需按当前价差重算**：`OAI-08` `24h` GPU-local 缓存与高频重跑改变盈亏点；且未含 Embedding、存储、线上 Rerank 与纠错成本。 | [`OAI-08`](../openai/OAI-08-prompt-caching-201.md) · [`Anth-24`](../anthropic/Anth-24-components-of-agent-memory.md) |
| **零风控静态写入与双路混合** | 无头注幻觉审计、无源端退役、单文档假设 | **补齐治理护栏**：企业级需来源引用、Diff、冲突标记与审批退役；代码库非语境 BM25 局部回退亦证明须先消融再开。 | [`Goog-05`](../google-cloud/Goog-05-knowledge-catalog-self-learning.md) · [`Anth-24`](../anthropic/Anth-24-components-of-agent-memory.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

> **厂内完整演进脉络**：[Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)（§4 观念升级台账 #7「RAG vs JIT vs Wiki」与 §6 量化总表）。跨厂落地速查见 [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Anth-24 · Agent 记忆由什么组成](../anthropic/Anth-24-components-of-agent-memory.md) | Anthropic · `2026-11-06` | **同厂终局修正**：补上 `Wiki + Search` 与离线 `Dreaming` 纠错/巡检层；反证静态索引与单一抽象表（LAB `41/57` 覆写）的风险。 | 单文档精查用 Search/Contextual RAG；跨文档推理与计算大库叠加 Wiki，并发写强制「单写者一页 + 逐字引用」。 |
| [Goog-04 · 用上下文工程提高数据查询准确率](../google-cloud/Goog-04-near-100-accurate-data-context.md) | Google Cloud · `2026-04-11` | **形态互补**：`Anth-04` 治非结构化**文档**切块失语；`Goog-04` 用本体/蓝图/`Value Searches`（混合检索）治**结构化数仓**实体消歧。 | 企业混合问答将文档走 Contextual Retrieval，库内专名与口径走结构化语义层。 |
| [Goog-05 · Knowledge Catalog 自学习](../google-cloud/Goog-05-knowledge-catalog-self-learning.md) | Google Cloud · `2026-10-23` | **维护闭环对照**：回应 `Anth-04` 缺失的源端变更与退役机制，引入引证、置信度分流与 Change Request（`Preview`）。 | 静态头注上线即老化的高敏业务库，须配套变更检测与人工 CR，勿放任无审自动改写。 |
| [DS-15 · DeepSeek-V4 技术报告](../deepseek/DS-15-paper-deepseek-v4.md) | DeepSeek · `2026-04-26` | **反例边界**：1M 窗口并非消灭检索的万能药——MRCR 8-needle `>128K` 显著掉点，且搜索代理 BrowseComp 仍采 `discard-all` 清历史。 | 切勿因模型标称 1M 就取消检索或把无关历史全塞入窗；保留按需召回并关注 `128K` 有效注意力区间。 |
| [MiniMax-01 · MiniMax Code Harness 效率](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) | MiniMax · `2026-12-08` | **强佐证/警示**：BEAM 1M 实验证实提前异步压缩（`0.6 L_max`）配合按需检索得 `0.65`，一旦**关掉检索**暴跌回 **`0.47`**。 | 上下文压缩与检索不是替代关系而是共生关系；压缩越激进，底层可检索原文越不可或缺。 |

> *跨厂盲区提醒*：截至 2026 年 12 月，**D3（检索与长期记忆）是四厂证据最不均衡的域**（仅 7 篇专题，集中在 Anthropic 与 Google Cloud；OpenAI 缺 RAG/Dreaming 专题，DeepSeek 与 MiniMax 专题数为 0），切勿将其误读为「四厂已就离线头注方案达成量化共识」。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

#### 升级后三书精确落位
- **01-全景全书**：[§3.1](../../../docs/01-全景全书.md#sec-3-1)（已补齐 `5.7% → 5.0% → 3.7% → 3.5% → 2.9% → 1.9%` 六档消融、第 5 子集 `Codebases-Vague`、`ArXiv` 4/6 零增益、`\$1.02` 假设前提与秩融合未指明 RRF 的溯源边界）
- **02-产品精要**：[≈§7.4 检索与整理](../../../docs/02-产品精要.md#sec-7-4)（已直接收束 `Anth-04` 三条产品原则：小库克制、延迟旋钮、头注不混充原文）
- **03-工程精要**：[§3.4](../../../docs/03-工程精要.md#sec-3-4)（已补入 `3.5%` 强基线、D3 证据密度警示、领域反例及「非最终答对率」区分）

#### 逐条解答 Pass-1 遗留的「待跨篇复核问题」
1. **与 `Anth-03` JIT、`Anth-24` Dreaming/Wiki 在代码库与动态文档上的胜负边界？**  
   已明确切分为三层象限：**代码库与高频变更文档**优先走 `Anth-03` 的 Hybrid（极简地图 + `glob`/`grep` 运行时探索）——这恰好解释了为何 `Anth-04` 在 `Codebases` 与 `Codebases-Vague` 即使拉满重排仍遗留 `2.1%–4.2%` 失败率且静态头注易腐烂；**低频变更、单段精查的静态文档库**保留 `Anth-04`；**跨文档整合、比较与计算占比高的超大规模企业语料**叠加 `Anth-24` 的 `Wiki + Search`。
2. **`< 200,000` Token「不需要 RAG」是否已修正为多维判断门？**  
   **是**。结合 `Anth-03`（Context Rot）、`DS-15`（8-needle `>128K` 掉点至 `0.59`/`0.49`）与多租户安全约束，2026 年底应使用**「容量 × 有效注意力衰减 × 权限隔离 × 源端更新频率」四维判断门**，不再把 `200K` 当作无条件安全线。
3. **四厂后续文献是否直接测出 Contextual Retrieval 对端到端准确率、头注幻觉传播或高频增量更新成本的影响？**  
   **尚无受控直测，仍属 D3 公开空白**。截至 2026-12，`Anth-24` 在 Stainless 语料测的是 `Wiki + Search`（且未披露 128 轮构库成本），`Goog-05` 报告的是未公开基准协议的内部宣称（且未标定置信度阈值），`MiniMax-01` 仅间接证明「压缩若失去检索会暴跌至 `0.47`」。**「头注幻觉污染双索引率」与「高频编辑文档增量重跑 ROI」目前仍需团队在自有语料上实测**。
4. **「离线切片头注」与 `Anth-21`「随模型变强减负过期脚手架」是什么关系？**  
   二者构成**「运行时代价 vs 预处理代价」的动态替代关系**：`Anth-04` 的 LLM 头注本质上是为 2024 年弱检索与短上下文模型预付的**静态注意力补丁**。面对 2026 年强模型，若语料能通过轻量工具（`grep`/SQL）或高命中率重排混合检索（如 `ArXiv` 已达 `1.0%` 饱和）稳定找回原文，离线头注就是可按 `Anth-21` 减法原则退场的冗余脚手架；**只有当实证消融确认「重排混合仍救不回强指代切片」（如 `Codebases` / `Fiction` 缺口）时，它才仍值得保留。**

#### 互动学习模块切入点
- **模块名**：**「基线消融与反例账本模拟器（RAG Baseline & Illusion Lab）」**
- **用户操作**：用户选择 4 类语料（`SEC 财报`、`Codebases-Vague`、`ArXiv 论文`、`Fiction 小说`）与 6 款 Embedding 模型，依次勾选「+BM25」「+重排（Top-150→20）」「+离线 LLM 头注（Contextual）」，并切换对比分母（`vs 纯 Embedding` 还是 `vs 重排混合基线`）以及拖动「文档月变更率（0%–100%）」滑块查看年化维护成本与检索失效风险。
- **观察到的认知反转**：在 `ArXiv` 上把分母切到「重排混合基线」后，用户亲眼看到「-67% 神话」瞬间归零为 **`0.0pp` 增量**；再将 `Codebases-Vague` 的月变更率拉高，则会直观体会到「为什么同样一份技术方案，在静态财报里是降本利器，在动态代码仓里却会变成拖垮准确率的陈旧脚手架」。
