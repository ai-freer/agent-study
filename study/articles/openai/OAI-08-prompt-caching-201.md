---
id: "OAI-08"
vendor: "OpenAI"
title_zh: "提示词缓存进阶"
title_en: "Prompt Caching 201"
published_at: "2026-03-25"
era: "E3 (2026.02–2026.06)"
kind: "engineering"
domains:
  - "D9-效率与注意力经济学"
  - "D2-循环与上下文工程"
  - "D4-工具与技能接口"
official_url: "https://developers.openai.com/cookbook/examples/prompt_caching_201"
raw_path: "raw/openai/oai-08-prompt-caching-201.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# OAI-08 · 提示词缓存进阶

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 提示词缓存进阶 |
| 英文原题 | Prompt Caching 201 |
| 厂商 | OpenAI（Cookbook 工程指南） |
| 发布日期与代际 | 2026-03-25 · E3 (2026.02–2026.06)（采集日期：2026-12-19） |
| 资料类型 | `engineering` |
| 架构域 | `D9-效率与注意力经济学`、`D2-循环与上下文工程`、`D4-工具与技能接口` |
| 官方原文外链 | https://developers.openai.com/cookbook/examples/prompt_caching_201 |
| 本地原文链接 | [原文](../../../raw/openai/oai-08-prompt-caching-201.md)（245 行，21,849 B；页首标注仅适用于 GPT-5.6 之前模型） |
| 本地附件/图表 | 无本地图片附件（`assets_count: 0`；原文两处图表引用未随 Markdown 采集落地） |
| 现行三书映射 | [01-全景全书](../../../docs/01-全景全书.md) `2.2`、`2.4`、`2.5`、`10.1`、`10.2`；[02-产品精要](../../../docs/02-产品精要.md) `≈2.1`（正文无直接命中）；[03-工程精要](../../../docs/03-工程精要.md) `2.2` |

## 1. 30 秒导读与问题语境

> **原文版本限定**：采集版原文在导语正上方明确标注——“本指南仅适用于 GPT-5.6 之前的模型；GPT-5.6 及之后请参阅 Prompt Caching 官方文档”。本文所有门槛、路由阈值、价格表与实测数字均严格限定在该前提下。

《Prompt Caching 201》是 OpenAI 面向 API 开发者与 Agent 工程师发布的提示词缓存实战手册，定位在基础概览（Prompt Caching 101）之上，核心回答四个工程问题：**缓存到底省了哪一步计算、如何精确测量命中、如何通过请求布局与路由分片抬高命中率、以及当缓存遇上上下文工程/推理模型/实时语音截断时该如何做权衡。**

在单次问答场景，重复输入通常不多；但一旦进入带系统指令、工具定义、结构化 Schema 与多轮历史的工具调用循环，每次请求都携带大量重复前缀。OpenAI 将提示词缓存定位为平台上杠杆率最高的免费自动优化项（无额外使用费，最高可降 **80% TTFT 首字延迟** 与 **90% 输入 Token 成本**，音频模型甚至达 **98.75%**）。然而缓存并非“开了就稳赚”：它遵循**精确前缀匹配**、**最小 1,024 Token 门槛 + 128 Token 步长**、**同机路由亲和性**三大物理约束，且属于 **best-effort（尽力而为）** 机制。一旦在前缀早段混入时间戳、中途改动工具顺序或推理强度、或者高并发打爆单机约 15 RPM 的亲和容量，命中率就会静默雪崩。整篇文档的主线就是把“提示词结构”从纯文本措辞问题，重新定义为**像数据库分片键与性能热路径一样需要测量、设计与迭代的系统工程面**。

## 2. 原文核心架构与机制拆解

### 2.1 全链路缓存命中与路由分片架构

下面的流程图汇总了原文 §1–§4、§6–§7 描述的请求序列化、前缀匹配、哈希路由、KV 存储卸载与响应计量闭环：

```mermaid
flowchart TD
    subgraph P["请求序列化前缀 (越靠前越静态)"]
        A1["1. 全量工具与 Schema 定义 (注入在 developer 指令前)"]
        A2["2. 系统与开发者指令 (固定排序)"]
        A3["3. 稳定环境上下文 (如仓库/沙盒配置)"]
        A4["4. 历史对话与工具结果 (只追加, 环境变更也追加新消息)"]
        A5["5. 动态输入 (本轮用户消息/易变状态)"]
        A1 --> A2 --> A3 --> A4 --> A5
    end

    M["非前缀元数据 (metadata / allowed_tools / prompt_cache_key)"]
    A5 --> R["推理路由层 (前缀头 ~256 Token 哈希 + prompt_cache_key)"]
    M --> R

    R -->|"单键单前缀 <= ~15 RPM"| E1["目标推理节点 (检查精确前缀 >= 1024 Token)"]
    R -->|"流量溢出 (> ~15 RPM)"| E2["新分流节点 (一次性冷启动 Cache Miss)"]

    E1 -->|"命中 (按 128 Token 步长向下取整)"| KV["复用 Attention 层 KV 张量 (跳过 Prefill)"]
    E1 -->|"未命中 / 驱逐"| PF["完整 Prefill 前向计算 (写入 K/V 张量)"]
    KV --> S["仅对新增后缀计算 Q 并 attend 历史 KV"]
    PF --> S

    KV -.->|"Extended Caching (24h)"| LOC["GPU 本地存储 (仅存 KV 张量, 不存原文)"]
    S --> U["响应 usage.prompt_tokens_details.cached_tokens"]
```

### 2.2 底层计算原理：跳过 Prefill 中的 KV 投影（§2.1）

原文从 Transformer 自注意力机制出发解释缓存为何同时降低成本与延迟：

- **Q / K / V 分工**：模型将输入 Token 的 embedding 投影为 Query（当前 Token 需要检索的语义查询）、Key（Token 自身表征）与 Value（被认为相关时可融入的语义信息）。当前 Token 的 Q 与所有 Token 的 K 做点积并经 softmax 得到注意力权重，再对 V 加权求和。
- **跨请求语义复用示例**：原文以 `"she sat by the river bank"` 扩展为 `"she sat by the river bank on a cloudy day"` 为例——前一段中 `"river"` 已将 `"bank"` 的表征消歧为“河岸”而非“银行”，这些语义关系已经固化在所有层、所有注意力头的 K/V 张量里。第二条请求只需为新增后缀 `"cloudy"` 和 `"day"` 计算新 Q，并直接 attend 缓存的 K/V 张量，无需重算前缀。
- **复杂度体感**：原文指出，当请求命中缓存时，延迟大致只与**生成输出长度**成比例，而不随整个对话历史膨胀；文中表述为“命中缓存后采样呈线性而非二次方”（注：该表述的理论前提将在第 6 节审视）。

### 2.3 基础规则与观测接口契约（§1.1、§3.1）

| 机制维度 | 原文契约 / 参数 | 工程含义 |
|---|---|---|
| 匹配粒度 | 精确前缀匹配；起始门槛 **1,024 Token**，命中按 **128 Token** 步长递增 | `<1,024` Token 永不命中；哪怕第 1 个字符变动都会击穿其后全部缓存 |
| 可缓存范围 | 消息、图像、音频、工具定义、结构化输出 Schema 构成**整个请求前缀** | 多模态与工具定义都在同一前缀序列内，非纯文本独享 |
| 保留模式 | 自动 `in_memory` 缓存；Extended Prompt Caching 可延至 **`24h`** | 免费自动开启，无需额外计费项 |
| 生效前提 | 两请求既要前缀完全一致，又要**路由到同一台推理机器** | 缓存属于 best-effort，无命中 SLA |
| 观测字段 | `usage.prompt_tokens_details.cached_tokens`（Responses / Chat 对象） | 示例中 `prompt_tokens: 2006`、`cached_tokens: 1920`（恰好为 `15 × 128`，说明尾部不足 128 Token 的 86 个 Token 不计命中） |
| 宏观监控 | Usage dashboard 按 cached / uncached tokens 过滤 | 用于发版回归监控与长期成本复盘 |

### 2.4 五大战术杠杆（§4.1–§4.6）

1. **跨越 1,024 Token 门槛（§4.1）**：原文给出一个反直觉算例——900 Token 的提示词永远 0 命中；若扩充至 1,100 Token 的稳定前缀，在 50% 命中率下可省 **33%** Token 成本，70% 命中率下可省 **55%**（关于该算例隐含折扣率前提的核查见第 3.1 与第 6 节）。
2. **稳定前缀与只追加法则（§4.2）**：耐久内容（指令、工具定义、Schema）前置，易变内容（用户输入、动态值、会话数据）后置。原文直接引用 **Codex CLI** 的实战经验：保持系统指令、工具定义、沙盒配置与环境上下文跨请求完全一致且顺序恒定；**会话中途发生运行时配置变化（如切换工作目录或审批模式）时，严禁回改旧消息，而是在队尾追加新消息**。同时，调试用的时间戳应移至 `metadata` 字段，彻底离开前缀。
3. **工具与 Schema 恒定 + `allowed_tools` 局部裁剪（§4.3）**：原文揭示了一个关键的底层序列化顺序——**工具与 Schema 注入在 developer 指令之前**。因此，哪怕只是修改 Schema 字段键名、调整工具顺序，都会让整段 developer 指令及其后历史全部失效。应对方案是在 `tools` 数组里保持全量稳定定义，再用 `tool_choice` 下的 `allowed_tools` 限制单轮可用子集（该字段只存在于请求元数据，不污染缓存前缀）：
   ```python
   # 静态 tools 留在缓存前缀中：
   tools = [get_weather_def, get_location_def, calendar_def, ...]

   # 单轮 allowed_tools 仅存在于请求元数据，不破坏前缀：
   allowed_tools = {"mode": "auto", "tools": ["get_weather", "get_location"]}
   ```
4. **`prompt_cache_key` 亲和路由与 Flex Processing（§4.4）**：
   - 默认路由依据**前缀前 ~256 Token 的哈希**分发流量；叠加 `prompt_cache_key` 后可显著提升多请求同机命中率，尤其适合“前 256 Token 相同、后段分支不同”的流量分组。
   - **数据库分片键类比与 ~15 RPM 软上限**：单台推理引擎对同一「前缀 + `prompt_cache_key`」组合大约支撑 **~15 RPM**。过粗（大量流量共享同一个 key）会触发负载均衡溢出到新机器，每台新机器产生一次冷启动 Miss；过细则会分散复用。原文针对编码场景给出三档粒度：**按用户键（per-user）**（跨同仓库多会话复用）、**按会话键（per-conversation）**（适合单用户多并行无关线程）、**哈希取模分桶**（对 `user_id` 做 hash mod N 逼近 ~15 RPM）。
   - **用 Flex Processing 替代 Batch API**：延迟不敏感场景下，`service_tier="flex"`（经 Responses API 调用）提供与 Batch 相同的 50% 折扣，同时独享三项能力：**RPM 速率可控**、**支持 Extended Prompt Caching**、**支持 `prompt_cache_key`**。此外 Batch API 不支持 GPT-5 之前模型（如 `o3`、`o4-mini`）的缓存，必须转用 Flex 才能吃到缓存红利。
5. **用 Responses API 替代 Chat Completions（§4.5）**：面向**推理模型**时，Chat Completions 会丢弃隐藏的原始思维链（Chain-of-Thought）Token，而 Responses API 通过 `previous_response_id`（有状态）或加密推理项 Encrypted Reasoning Items（无状态 `store=False`）在轮次间持久化推理 Token，使缓存利用率提升 **40%–80%**。原文明确提醒：**非推理模型没有这一缓存增益**。
6. **在缓存稳定性与上下文工程之间权衡（§4.6）**：丢弃、摘要或压缩早期轮次能减轻窗口截断压力、降低重放成本并缓解注意力分散，但**天生与缓存稳定性冲突**。原文给出原生 Compaction 接口示例：
   ```python
   response = client.responses.create(
       model="gpt-5.2-codex",
       input=conversation,
       store=False,
       context_management=[{"type": "compaction", "compact_threshold": 100000}],
   )
   ```
   工具集过大也会制造选型歧义，应保持工具面精简并配合 `allowed_tools` 动态裁剪。最终须**依赖评测（evals）**而非直觉，在总成本（压缩省量 + 缓存命中）与任务智能之间寻找平衡点。

### 2.5 扩展缓存、零数据留存边界与 Realtime 截断策略（§5–§7）

- **七大缓存杀手排障清单（§5）**：① 工具或 `response_format` Schema 变更；② 触顶后的朴素截断（naive truncation）；③ 指令或系统提示词改动；④ **推理强度（`reasoning_effort`）变更**（注：仅在本节显式列出，前文未提）；⑤ 缓存过期（空闲时间过长）；⑥ 多出空格、时间戳等动态字符；⑦ 推理模型误用 Chat Completions 丢失隐藏思维链。
- **Extended Prompt Caching 与数据形态（§6）**：当内存写满时，将 K/V 张量卸载至 **GPU 本地存储（GPU-local storage）** 以扩容至 `24h` 保留期（参数 `"prompt_cache_retention": "24h"`）。原文同时注明：**自 `gpt-5.5`、`gpt-5.5-pro` 及后续所有模型起，默认值为 `24h` 且不再支持 `in_memory`**。安全侧说明强调，KV 张量只是隐藏状态的线性投影数值，**无论采用何种保留策略，原始文本或多模态输入都仅存在于内存中，绝不会被持久化写入存储**。
- **Realtime API 的 `retention_ratio` 批量截断（§7）**：Realtime 当前窗口为 **32K**（原文示例：若 `max_output_tokens=4096`，触发截断前上下文仅余 **28,224 Token**）。默认 `truncation: "auto"` 采用“刚好够用”的逐轮裁剪，每轮都把对话起点向右推一点，导致前缀每轮变更、缓存反复全盘失效。改用 `retention_ratio` 可将“细水长流”改为“定期批量丢弃”：

```mermaid
flowchart LR
    subgraph AUTO["默认模式 (truncation: auto)"]
        T1["轮 N: 满窗"] --> T2["轮 N+1: 仅删最旧少量 Token"] --> T3["起点每轮移动 (持续 Cache Miss)"]
    end
    subgraph RR["批量截断 (retention_ratio: 0.7)"]
        R1["轮 N: 满窗"] --> R2["一次性丢弃最旧 ~30%, 保留 ~70%"] --> R3["新起点跨多轮保持稳定 (恢复命中)"]
    end
```

```json
{
  "event": "session.update",
  "session": {
    "truncation": {
      "type": "retention_ratio",
      "retention_ratio": 0.7
    }
  }
}
```

这一设计用**“更早、更突然地遗忘早期对话（记忆深度下降）”**换取**“更稳定的前缀与更高的缓存命中率”**。

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 各代模型缓存单价表 | 每 1M 输入 Token 官方标价（USD） | 同模型标准输入价 | `gpt-4o`: `$2.50→$1.25` (**50.00%**)；`gpt-4.1`: `$2.00→$0.50` (**75.00%**)；`gpt-5-nano`: `$0.05→$0.005` (**90.00%**)；`gpt-5.2`: `$1.75→$0.175` (**90.00%**)；`gpt-realtime` 音频: `$32.00→$0.40` (**98.75%**) | §2.2 | 静态快照（2026-03），仅限 GPT-5.6 之前；随版本与定价页变动 |
| 延迟基准测试 | 作者执行 **2,300 次**不同长度提示词请求，测 TTFT | 未命中缓存请求 | 短输入（1,024 Token）快 **7%**；长输入（150K+ Token）快 **67%**（全文上限表述为最高 **~80%**） | §1, §2.3 | 未披露具体模型名、并发度、地域、p50/p95 分位及原始散点图 |
| 阈值跨槛算例 | 900 Token 扩至 1,100 Token 稳定前缀的理论成本对比 | 900 Token（0% 命中） | 50% 命中率省 **33%**；70% 命中率省 **55%** | §4.1 | **反推算式隐含 90% 缓存折扣**（`1100×(0.5+0.05)=605` vs `900`→-32.8%）；在 `gpt-4o`（50% 折扣）上同样命中率仅省约 **8.3%**；且假设扩展部分全部可缓存复用 |
| `prompt_cache_key` 客户案例 | 某编码客户线上流量 | 未启用 `prompt_cache_key` | 缓存命中率 **60% → 87%**（+27 个百分点） | §4.4 | 单客户匿名案例，未披露 QPS、前缀长度分布与统计周期 |
| Flex vs Batch 对照实验 | **10,000 次完全相同请求**头对头测试 | Batch API 任务 | Flex（**同时开启** Extended Prompt Caching + `prompt_cache_key`）命中率高 **8.5%**，换算输入 Token 成本降 **23%** | §4.4 | **存在明显混淆变量**：对照组并非仅变调度层，还叠加了 24h 扩展缓存与路由键；且原文未说明是 8.5 个百分点还是相对增幅 |
| Responses API 内部基准 | 推理模型多轮请求缓存利用率 | Chat Completions | 缓存利用率高 **40%–80%** | §4.5 | 引用历史博客结论；**仅适用于推理模型**，非推理模型无收益；未说明评测任务集与分母口径 |
| Realtime 窗口预算示例 | 32K 窗口且 `max_output_tokens=4,096` | 满额 32K 窗口 | 触发截断前可用上下文为 **28,224 Token** | §7 | `32768-4096=28672`，与 `28224` 相差 **448 Token**，原文未解释差额来源（推测为系统/音频封装预留，未明说） |

### 3.2 原文图表与本地资产索引

本地归档目录无图片文件（`assets_count: 0`）。原文正文中存在 **2 处明确指向可视化图表但未在 Markdown 抓图中留存的文字引子**：

| 原文位置 | 提及的图表/数据形态 | 本该回答的问题 | 归档状态 |
|---|---|---|---|
| §2.3（`raw` 第 73 行） | 2,300 次请求的 cached vs uncached TTFT 对比散点/曲线图（“plotted the cached vs uncached requests”） | 不同提示词长度区间（1K → 150K+）下 TTFT 提速斜率与方差分布 | **缺失**（仅保留文本极值 7% 与 67%） |
| §7.1（`raw` 第 241 行） | Realtime `truncation: "auto"` vs `retention_ratio: 0.7` 对比图（“Here’s what this impact looks like...”） | 两种截断策略在多轮音频对话中 `cached_tokens` 阶梯跳变与锯齿状归零模式 | **缺失**（正文在此处戛然而止） |

此外，原文内嵌 1 张 Markdown 价格表（§2.2）与 5 段代码/JSON 示例（§3.1 `usage` 结构、§4.3 `allowed_tools`、§4.6 `context_management` compaction、§6 `prompt_cache_retention`、§7.1 `session.update`）。

### 3.3 重要外部链接与延伸资源

| 序号 | 链接 URL | 原文出现位置 | 在文中的作用 |
|---|---|---|---|
| 1 | https://developers.openai.com/api/docs/guides/prompt-caching | 页首 Note、§1 | 官方 Prompt Caching 指南总入口（含 GPT-5.6 及之后模型的新指引） |
| 2 | https://developers.openai.com/cookbook/examples/prompt_caching101/ | §1 | 前置入门篇 Prompt Caching 101 |
| 3 | https://developers.openai.com/api/docs/api-reference/responses/object | §3.1 | Responses 对象 `usage.prompt_tokens_details.cached_tokens` 字段定义 |
| 4 | https://developers.openai.com/api/docs/api-reference/chat/object | §3.1 | Chat Completions 对象 `usage` 字段定义 |
| 5 | https://openai.com/index/unrolling-the-codex-agent-loop/ | §4.2 | Codex CLI 循环架构与只追加前缀稳定实践来源 |
| 6 | https://developers.openai.com/api/docs/guides/function-calling/#tool-choice | §4.3、§4.6 | `allowed_tools` 参数规范（局部裁剪工具不破坏前缀） |
| 7 | https://developers.openai.com/api/docs/pricing?latest-pricing=flex | §4.4 | Flex Processing 最新模型缓存支持度与定价查询 |
| 8 | https://developers.openai.com/blog/responses-api/ | §4.5 | Responses API 较 Chat Completions 缓存利用率提升 40%–80% 的原始博客 |
| 9 | https://platform.openai.com/docs/guides/reasoning?api-mode=responses#encrypted-reasoning-items | §4.5 | 无状态（`store=False`）场景下的加密推理项文档 |
| 10 | https://developers.openai.com/cookbook/examples/responses_api/reasoning_items#caching | §4.5 | 推理项跨轮持久化与缓存优化专项指南 |
| 11 | https://developers.openai.com/api/docs/guides/prompt-caching#extended-prompt-cache-retention | §6 | Extended Prompt Caching 24h 保留机制文档 |
| 12 | https://developers.openai.com/api/docs/guides/realtime-costs/#truncation | §7.1 | Realtime API `truncation` 与 `retention_ratio` 成本文档 |

## 4. 产品与 UX 视角提炼

- **把“缓存命中”翻译成用户可感知的首字响应差异**：在 1K Token 短请求里缓存只提速 7%，用户几乎无感；但在 150K+ Token 长文档/代码库会话里，TTFT 直接快 **67%**（最高 ~80%）。长上下文产品的“顺滑感”高度依赖后台是否保住了稳定前缀。
- **区分“实时交互”与“异步批处理”的延迟契约**：对延迟不敏感的离线任务（如夜间批量评审、数据标注），切到 `service_tier="flex"` 同样享受 50% 折扣且能搭配 `prompt_cache_key` 与 24h 缓存，把预算省在用户看不到的地方；相反，实时对话产品绝不能把高频共享前缀全挤进一个路由桶，否则一旦突破 ~15 RPM 就会在高峰期出现“同一产品偶尔突然卡顿”的体验毛刺。
- **实时语音产品的“遗忘曲线 vs 卡顿抖动”设计取舍**：在 Realtime 场景（32K 窗口），`retention_ratio: 0.7` 意味着用户聊到窗口上限时，系统会**一次性忘掉最旧约 30% 的对话**而非逐句淡出。产品需要在 UI/语音引导、关键事实确认或记忆重申上预留兜底，否则用户会觉得助手“突然失忆”。
- **环境变化不要偷偷刷新“历史现场”**：类似 Codex CLI 在工作目录或审批模式变更时选择“追加一条新说明”，产品层也应避免为了展示“当前时间”“实时状态栏”而默默改写系统开场指令——这既增加了调试追踪难度，也会让长会话的首字等待变慢。
- **隐私承诺需对齐存储形态表述**：企业客户常担忧 24h 扩展缓存是否持久化了客户敏感文本。原文给出清晰的产品解释口径：落盘至 GPU 本地存储的仅为 KV 张量（模型内部数值投影），原文与多模态输入仅留存内存。

## 5. 工程与生产落地提炼

- **可落地的请求序列化检查清单**：
  1. **字典序锁定**：全量 `tools` 与 `response_format` JSON Schema 做确定性排序与版本号管理（记住它们被注入在 developer 指令之前，一动全废）。
  2. **动态隔离**：时间戳、trace ID、请求级 debug 字段一律迁入 `metadata` 字段，绝不拼进 System/Developer prompt。
  3. **只追加变更**：会话中途切换工作目录、审批策略或模式时，以新消息追加在历史末尾。
  4. **单轮工具裁剪**：用 `tool_choice.allowed_tools` 收窄本轮可见工具面，不增删改 `tools` 数组。
  5. **推理模型必走 Responses API**：有状态传 `previous_response_id`，无状态（`store=False`）传加密推理项，同时锁定同一任务的 `reasoning_effort`。
- **`prompt_cache_key` 分片设计公式**：把 `prompt_cache_key` 当作数据库 Shard Key 管理——先统计共享前缀的峰值 RPM；若单用户远低于 ~15 RPM，优先 per-user 键最大化跨会话复用；若单用户多并发线程或共享前缀超 ~15 RPM，按 `hash(user_id) % N` 将键拆成 N 个桶，目标是**每桶峰值贴近但低于 ~15 RPM**；切记缓存路由非强粘性、非租户安全隔离边界。
- **第一天就埋点的回归指标**：在网关层统一记录每次请求的 `prompt_tokens`、`cached_tokens`（路径 `usage.prompt_tokens_details.cached_tokens`）、`cached_tokens / prompt_tokens`、TTFT（p50/p95）与 `reasoning_effort`、Prompt/Tools 哈希指纹。发版后一旦发现命中率陡降，按原文 §5 的 7 条排查清单做前缀逐字节 diff（找到**最早发生变化的 Token 索引**）。
- **Compaction 与缓存的联合调优**：使用 `context_management=[{"type": "compaction", "compact_threshold": 100000}]` 时，不要拍脑袋设阈值——用端到端 eval 同时衡量“压缩触发次数、重算 Prefill 成本、缓存命中率、任务成功率”四项指标；尽量减少“频繁小幅改写”，改为“攒够一批再触发一次大重置”。
- **离线批处理选型**：跑 `o3` / `o4-mini` 等 GPT-5 之前模型时避开 Batch API（不支持缓存），改测 Responses API + `service_tier="flex"` + `prompt_cache_retention: "24h"` + `prompt_cache_key`；控制并发节拍在 ~15 RPM/桶附近以最大化复用。

## 6. 原文局限、隐含前提与未决问题

1. **强模型代际绑定**：采集页页首已明示“仅适用于 GPT-5.6 之前的模型”。1,024 门槛、128 步长、~256 路由哈希长度、~15 RPM 溢出线与 `gpt-5.5` 起取消 `in_memory` 选项，均属于特定推理栈时期的实现参数，不可直接外推为跨代/跨厂常量。
2. **Flex vs Batch 对照实验存在混淆变量**：§4.4 的 10,000 次请求实验把三个变量打包在了一起——`Flex 调度` + `24h 扩展缓存` + `prompt_cache_key`，无法把 “+8.5% 命中率 / -23% 输入成本” 单独归因于 Flex 本身；且文中未说明“8.5% increase”是指绝对百分点还是相对百分比，也未说明用何种模型跑出的结果（若为 `o3`/`o4-mini`，Batch 根本无缓存）。
3. **4.1 节算例未明示折扣率前提**：900→1,100 Token 省 33%–55% 的计算暗含 **90% 缓存折扣**（GPT-5 系列口径）及“新增 200 Token 自身稳定且后续全部可复用”的假设。若换到 50% 折扣模型，收益会大幅缩水至约 8.3%；若靠无意义填充凑满 1,024 Token，还可能挤占模型注意力并引入额外维护负担。
4. **ZDR（零数据留存）标题大于内容**：§6 标题含 “Zero Data Retention”，但正文只解释了“KV 张量是隐藏状态线性投影、不存原始文本”，**未说明** KV 张量在法律/合规口径下是否视为客户衍生数据、GPU 本地存储的加密与物理销毁周期、多租户隔离强度，以及是否对 ZDR 合同客户强制禁用 `24h` 落盘或允许关闭。
5. **理论表述与微小数字口径瑕疵**：
   - §2.3 称“When we get cache hits, sampling the model is linear rather than quadratic”，严谨地说，生成单新 Token 时仍需与长度 `L` 的历史 K/V 做注意力交互（逐 Token `O(L)`，多步累计解码仍随输出长度叠加），且未说明 2,300 次测试中的输出长度、模型与分位指标。
   - §7 称 32K 窗口配 4,096 max output 余 28,224 Token（较 `32,768 - 4,096 = 28,672` 少 448 Token），未注明差额是系统保留还是编码开销。
   - 两处关键图表（§2.3 与 §7.1）缺失，读者无法检验长尾方差与锯齿恢复曲线。
6. **未讨论多租户安全与缓存侧信道**：虽然强调 KV 仅在同机复用，但未交代跨用户共享 `prompt_cache_key` 是否存在任何定时侧信道风险，也未明确“无意义填充凑门槛”是否会影响输出质量。

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **`01-全景全书`（[01-全景全书.md](../../../docs/01-全景全书.md) `0.3` / `2.2` / `2.4` / `2.5` / `10.1` / `10.2`）**：已完整标注 OAI-08 的 GPT-5.6 前适用边界；收录了价格折扣表核心数字（50%/75%/90%/98.75%）、2,300 次测试极值（7%/67%/~80%）、1,024/128 门槛步长、900→1,100 算例、四类静态到动态排布、Codex 只追加、`metadata`、`allowed_tools`、`prompt_cache_key` 分片键类比（~256 Token 哈希、60%→87%、~15 RPM）、Flex vs Batch（10,000 次、+8.5%、-23%、`o3`/`o4-mini`）、Responses API（40%–80%、`previous_response_id` / 加密推理项）与监控思路；且在 `10.1` 审慎指出了 Flex vs Batch 的混淆变量。
- **`02-产品精要`（[02-产品精要.md](../../../docs/02-产品精要.md) `≈2.1`）**：仅在总索引中做了弱映射，正文第 `2.1` 节聚焦四类时间核算与单份通过验收成品成本，**无 OAI-08 直接引用与缓存专题内容**。
- **`03-工程精要`（[03-工程精要.md](../../../docs/03-工程精要.md) `2.2`）**：准确保留了 GPT-5.6 前版本限定；明确反对把 1,024/128/~15 RPM 当跨模型常量或靠无意义文本凑门槛；提炼了可迁移的控变量测试方法、路由键非强保证且非数据隔离、Flex vs Batch 混淆变量提醒、四层前缀布局，以及“前缀最早变化位点 diff + 执行端权限兜底”的排查思路。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · 建议章节 `2.2` / `2.4`**：**缺失 §7 Realtime API 的 `retention_ratio` 批量截断机制**。当前全书只讲文本 Agent 窗口，未覆盖 32K 语音窗口（含 28,224 可用预算示例）、`truncation: "auto"` 每轮右移导致连续全盘 Miss 的失效模式，以及 `retention_ratio: 0.7` 以“突然忘记早期对话”换前缀稳定的权衡。
2. **`01-全景全书` · 建议章节 `2.2`（及 `7.x` 隐私边界小节）**：**缺失 §6 Extended Prompt Caching 落盘机理与默认策略变更**。未写明 KV 张量卸载至 GPU-local storage、未记录“自 `gpt-5.5` / `gpt-5.5-pro` 起默认 `24h` 且不再支持 `in_memory`”、也未补入“仅存 KV 数值投影不存原文”与原文标题含 ZDR 但未给合规/销毁细则的落差。
3. **`01-全景全书` · 建议章节 `2.2`**：**口径待校准与字段细节缺失**。① `2.2` 第 1 条直接复述“900→1,100 省 33%–55%”，未标注其暗含 ~90% 缓存折扣前提；② `2.2` 第 4 条仍单写“换算为 23% 额外输入成本下降”，未同步 `10.1` 已加上的“对照组包含不同缓存配置”的限定；③ `2.2` 第 2 条未点明“tools 注入在 developer 指令之前”这一导致全盘失效的底层位置；④ 遗漏 `reasoning_effort` 与 `response_format` schema 变更这两个 §5 杀手，以及 `usage.prompt_tokens_details.cached_tokens` 精确字段路径和 `2006 → 1920` 步长向下取整示例。
4. **`02-产品精要` · 建议章节 `2.1`（延迟与成本体验）或新增短节**：**完全缺失缓存对用户体感延迟与异步分层承诺的映射**。建议补入长/短上下文的 TTFT 收益反差（1K 仅 7% vs 150K+ 达 67%），说明“动态文案/工具开关导致前缀震荡”会隐性拖慢等待时间；同时补入 Realtime 语音场景“记忆突然截断 vs 每轮卡顿”与离线批处理 Flex 分层的产品取舍。
5. **`03-工程精要` · 建议章节 `2.2` / `2.3`**：**缺失关键 API 契约与具体排障项**。① 建议补齐 `allowed_tools`（`tool_choice`）、`metadata`、`usage.prompt_tokens_details.cached_tokens`、`context_management` compaction 参数与 `prompt_cache_retention: "24h"`；② 补充推理模型必须走 Responses API（+40%–80% 利用率）及 `reasoning_effort` 变更击穿缓存；③ 在 `2.2` 补入 `hash(user_id) % N` 三档分桶键设计策略；④ 在 `2.3` 排查表中新增 `response_format`/工具注入顺序、`reasoning_effort`、Realtime `truncation: "auto"` 与 Batch API 对 `o3`/`o4-mini` 无缓存这四类高发根因。

## 8. 互动学习素材雏形

### 反例场景：为了“更贴心”，一个秒级时间戳击穿了整条客服 Agent 的长缓存

某团队的编码/工单 Agent 每次调用都挂载 32,000 Token 的工具 Schema + 规范文档 + 仓库索引。上线前，产品要求“每轮对话都精确知道当前时刻”，工程师顺手在 System Prompt 第 3 行写进了 `Current time: 2026-03-25 14:23:09 UTC`。同时为了节省 Token，每轮还根据用户关键词动态过滤 `tools` 数组。两周后账单飙升、长会话首字延迟翻了近 3 倍，团队检查后发现 `usage.prompt_tokens_details.cached_tokens` 长期在 `0` 到 `1,024` 之间波动——第 3 行每秒都在变，导致从开发者指令到 32K 仓库索引全部无法命中前缀缓存；就算删掉时间戳，由于 `tools` 数组注入在 developer 指令之前，每轮动态删减工具仍会把后面整段指令与历史全部击穿。修复方案很克制：把时间戳移到请求 `metadata`（或仅追加到最新一条用户消息尾部），`tools` 数组固定为全量并按字典序序列化，单轮裁剪改走 `tool_choice.allowed_tools`。

### 证据判断题

**题干**：某团队读完 OAI-08 §4.4 后向老板汇报：“只要把离线评审任务从 Batch API 切到 Flex Processing，不用改任何其他配置，就能白赚 23% 的输入成本下降；而且只要给所有请求统一挂上同一个 `prompt_cache_key="eval-all"`，哪怕并发 200 RPM 也能 100% 命中同一台机器的缓存。”请判断这句话有几处证据错误，并给出原文依据。

**答案与解析**：这句话包含 **3 处严重证据错误**：
1. **归因混淆**（§4.4）：原文的 10,000 次请求实验里，Flex 组**同时开启了 Extended Prompt Caching 与 `prompt_cache_key`**，并非“只切 Flex 不改其他配置”；若用 GPT-5 之前模型（如 `o3`/`o4-mini`），差异还叠加了 Batch API 根本不支持缓存的平台限制。
2. **忽视 ~15 RPM 软上限**（§4.4）：单台推理引擎对同一「前缀 + `prompt_cache_key`」仅支撑约 **~15 RPM**。给 200 RPM 流量全挂同一个键，会导致大量请求被负载均衡分流至多台机器，反而触发反复的冷启动 Cache Miss。
3. **误把 best-effort 当强保证**（§4.4）：原文明确说明 `prompt_cache_key` 只提高同机路由倾向（“does not guarantee stickiness — caching is always best-effort”），不存在 “100% 命中同一台机器” 的保证。

### 可动手小练习：定位最早分叉位点与 128 步长命中估算

任取你手头 Agent 的连续两轮真实 API 请求 JSON（`req_n.json` 与 `req_n1.json`，注意先脱敏），完成以下三步：
1. 按真实发送顺序拼接 `tools`、`response_format`、`instructions/developer` 与 `messages`，用脚本逐字符比对两份请求，打印**最早出现差异的字段名与字符偏移**。
2. 检查该差异字段是否包含时间戳、随机 UUID、无序字典序列化、或变更的 `reasoning_effort`；尝试将它们移至 `metadata` 或队尾追加，并用 `tool_choice.allowed_tools` 替换动态增删工具数组。
3. 记录 `req_n1` 返回的 `prompt_tokens` 与 `usage.prompt_tokens_details.cached_tokens`，验证 `cached_tokens` 是否为 **128 的整数倍**且 `prompt_tokens >= 1,024`，计算优化前后的 `cached_tokens / prompt_tokens` 与 TTFT 中位数变化。

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

`OAI-08` 虽限定 GPT-5.6 前模型，但确立的四条缓存工程定律在 2026 年底已跨厂收敛为底层共识（对照 [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) L3 上下文经济面）：

1. **逐字节前缀冻结与只追加契约**：工具、Schema、指令与稳定环境前置并锁序，易变状态迁至 `metadata` 或队尾追加。`MiniMax-01` 跨三代模型证实窗口冻结将一致率从 `0%–2%` 拉至 `98%–100%`，属模型升级后**留存**的结构不变量。
2. **多维计量原则**：单看输入缓存折率会掩盖输出权重（`α_o=4`）、重试与路由溢出；网关须并报 `prompt_tokens`、`cached_tokens`、输出 Token、命中率与 TTFT（p50/p95），并用最早分叉 diff 排查回归。
3. **推理状态复用与非前缀裁剪**：推理模型多轮复用依赖专有推理项（`previous_response_id` 或 `reasoning.encrypted_content`）；不改前缀而局部收窄视野（`allowed_tools`、尾部通知）已成为通用实践。
4. **有界批量重置**：逐轮微调起点导致持续 Miss；以“稳定区间 + 批量截断/异步压缩”换多轮复用，与 `DS-17` 按寿命分层 KV 同源。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

在 [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) 的 Q1–Q10 审计中，`OAI-08` 被评为**“过时/混杂”**：原则依然有效，但多项常数与归因须收窄或重测。

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **1,024 门槛、128 步长、~256 哈希、~15 RPM、`gpt-5.5` 取消 `in_memory`** | 限定 **GPT-5.6 之前**的推理栈快照（2026-03） | **须重测**：不可固化为跨代 SLA，GPT-5.6+ 须另查文档并实测 | [OAI-01](../openai/OAI-01-unrolling-codex-agent-loop.md) · [OAI-12](../openai/OAI-12-introducing-agents-api.md) |
| **900→1,100 Token 省 33%–55%** | 暗含 **90% 折扣**且新增 200 Token 稳定可复用 | **收窄**：50% 折扣（`gpt-4o`）仅省 `~8.3%`；禁无意义填充凑门槛 | [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| **Flex 较 Batch 命中 +8.5%、成本 -23%** | 10,000 次请求叠开 `Flex` + `24h` + `prompt_cache_key` | **严重混淆**：不可归因 Flex 本身；`8.5%` 口径不明，须三列账本复测 | [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| **全量 `tools` + `allowed_tools` 裁剪** | 工具总量温和、未挤占注意力预算 | **按规模收窄**：`>64` 或占窗 `>min(27.5k, 15%)` 时改用**保缓存 Tool Search** | [Anth-06](../anthropic/Anth-06-advanced-tool-use.md) · [OAI-12](../openai/OAI-12-introducing-agents-api.md) · [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| **“仅存 KV 不落盘原文”并标 ZDR** | 仅解释存储形态，未给加密销毁周期与侧信道保证 | **证据不足**：不等同于端到端零留存或硬件机密推理 | [Anth-16](../anthropic/Anth-16-confidential-inference-trusted-vms.md) · [Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |
| **“命中后采样呈线性”与 `retention_ratio: 0.7`** | 漏计 attend 历史 `O(L)`；缺失 TTFT 与 Realtime 锯齿图 | **表述收窄**：仅缓解 Prefill；`0.7` 以突发失忆换命中，须 UI 兜底 | [DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

结合本厂 [OpenAI 体系纵深报告](../../vendors/02-OpenAI-体系纵深与平台演进.md)（第 3.1 节与第 8 节 A 级纠偏），跨厂对读如下：

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [MiniMax-01 · MiniMax Code 效率工程](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) | MiniMax · 2026-12-08 | **强共识 + 标尺补强**：证实窗口冻结（`0%→100%`）；补齐 `α_o=4`、Tool Search 阈值与中文 `Recall@5=0.111` | 并报原始/加权/挂钟三列账本，按「冻结→Search→PTC→压缩」分阶上线 |
| [Anth-06 · Claude 的高级工具调用](../anthropic/Anth-06-advanced-tool-use.md) | Anthropic · 2025-11-24 | **分歧互补**：`OAI-08` 偏静态全量+`allowed_tools`；`Anth-06` 靠 `defer_loading`（`77.2K→8.7K`）保核心前缀瘦身（增检索步与漏召回） | 轻工具全量前置；大库切保缓存 Tool Search + `≤2k` 分组目录 |
| [DS-17 · DeepSeek-V4.1-Flash 技术报告](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) | DeepSeek · 2026-09-17 | **下沉至存储层**：Global KV 留 SSD（`≥72h`），SWA 放 `10%` DRAM 池配 `n_win=128` 有界重放，压至 `890 B/tok` | API 侧盯冻结与分桶；自部署按复用寿命分介质并验重放误差 |
| [Anth-16 · 用可信虚拟机保护推理数据](../anthropic/Anth-16-confidential-inference-trusted-vms.md) | Anthropic · 2025-06-18 | **边界反例**：直指 API 层分词明文盲区与“制度信任 vs 密码学保证”鸿沟，提出可信 VM + 独立 Keyserver 草图 | 高敏采购勿轻信泛化 ZDR；核对落盘加密、销毁 SLA 与前置层暴露面 |
| [OAI-12 · 用 Agents API 运行云端 Agent](../openai/OAI-12-introducing-agents-api.md) | OpenAI · 2026-09-10 | **厂内接棒**：托管 Harness 内置自动压缩与保缓存 Tool Search，将手工缓存纪律收编进平台 | 自建严守 `OAI-08` 序列化清单；托管 Beta 盯 `vault_ids` 与默认行为 |

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

#### Pass-1「待跨篇复核问题」逐条解答

1. **解答问题 1（GPT-5.6 后演进）**：后续 `OAI-12`/`OAI-14` **未披露 GPT-5.6+ 的新版门槛、步长、RPM 阈值或计费**，仅表明托管层内置保缓存 Tool Search 与自动压缩。GPT-5.6+ 与 `gpt-6-astra` 须另查官方最新文档并实测，禁沿用旧常数。
2. **解答问题 2（缓存稳定 vs 动态裁剪）**：四厂收敛于“冻结前缀 + 尾部追加”（`OAI-01/08`、`MiniMax-01`）。分歧在**推理项与压缩**：DeepSeek 由新 `user` 清 `<think>`（`DS-14`）转跨轮保留（`DS-15`，误标 `role:user` 会静默退化）；OpenAI 走加密压缩（`OAI-01/12`）；Anthropic 走明文 Markdown + `Dreaming`（[2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) R10/R15/R26）；`MiniMax-01` 证实异步压缩线降至 `0.6 L_max` 必绑检索（否则 `0.65→0.47`）。
3. **解答问题 3（工具精简与缓存张力）**：`<30–50` 轻工具走全量 `tools` + `allowed_tools`；扩展工具 **`>64` 或占窗 `>min(27.5k, 15%)`**（如 `Anth-06` `55K–134K`）时改切**保缓存 Tool Search + `≤2k` 分组目录**，并盯盘请求 `+26%`、中文低召回与调用错翻倍。
4. **解答问题 4（“仅存 KV”安全边界）**：截至 2026-12，语料库内**无厂商披露比 `OAI-08` §6 更严谨的公开 KV 落盘 ZDR 与侧信道 SLA**。`Anth-16` 属早期研究草图且存 API 明文盲区；`Goog-06` ACE 防的是沙箱越界而非推理多租户 KV 侧信道。高敏部署须合同锁定并禁用跨租户共享键。

#### 升级后「一全两精」精确落位与综合母稿

- **01-全景全书**：[2.2](../../../docs/01-全景全书.md#sec-2-2) · [2.4](../../../docs/01-全景全书.md#sec-2-4) · [2.5](../../../docs/01-全景全书.md#sec-2-5)
- **02-产品精要**：[≈2.1 延迟与成本](../../../docs/02-产品精要.md#sec-2-1)
- **03-工程精要**：[2.2](../../../docs/03-工程精要.md#sec-2-2)
- **综合母稿**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

#### 互动学习模块构想

- **模块名**：**「缓存雪崩实验室：一字节分叉与流量分桶模拟器」**
- **用户操作**：载入 `32K` Token Agent 两轮请求 JSON，调节三组开关：① 将时间戳/工具裁剪移至 `metadata` 与 `allowed_tools`；② 切换 `50%` vs `90%` 缓存折扣并扩增工具至 `80` 个（全量 vs Tool Search）；③ 拖动峰值 RPM（`10→120`）与 `prompt_cache_key` 分桶数 `N`。实时呈现最早分叉字节、`128` 步长命中锯齿及 `τ_raw / 账单 / TTFT`。
- **观察到的认知反转**：① 删时间戳若仍动态改 `tools`，命中率仍归零（`tools` 注入在 `developer` 前）；② `900→1,100` 扩前缀在 `50%` 折扣档从 `33%–55%` 缩至 `~8.3%`；③ 单键过 `~15 RPM` 反因溢出冷启动雪崩，分桶才是解药。
