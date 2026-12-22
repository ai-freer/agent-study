---
id: "OAI-12"
vendor: "OpenAI"
title_zh: "用 Agents API 运行云端 Agent"
title_en: "Introducing the Agents API"
published_at: "2026-09-10"
era: "E4 (2026.08–2026.12)"
kind: "engineering"
domains:
  - "D5-长程框架与运行时"
  - "D4-工具与技能接口"
  - "D2-循环与上下文工程"
  - "D1-编排与控制流"
official_url: "https://openai.com/index/introducing-the-agents-api/"
raw_path: "raw/openai/oai-12-introducing-agents-api.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# OAI-12 · 用 Agents API 运行云端 Agent

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 用 Agents API 运行云端 Agent |
| 英文原题 | Introducing the Agents API |
| 厂商 / 作者 | OpenAI（署名 `OpenAI`；归类标签：`Product`、`API`、`Codex`、`2026`） |
| 发布日期与代际 | `2026-09-10` · `E4 (2026.08–2026.12)`（发布状态：Public Beta；本地采集日期：`2026-12-19`） |
| 资料类型 | `engineering`（产品发布公告 + API 契约示例 + 客户证言合集） |
| 架构域 | `D5-长程框架与运行时`、`D4-工具与技能接口`、`D2-循环与上下文工程`、`D1-编排与控制流` |
| 官方原文外链 | https://openai.com/index/introducing-the-agents-api/ |
| 本地原文链接 | [原文](../../../raw/openai/oai-12-introducing-agents-api.md) |
| 本地附件/图表 | 无本地图片附件（原文含 1 段 JavaScript 代码、2 段 JSON 片段、8 条轮播客户证言） |
| 现行三书映射 | [01-全景全书](../../../docs/01-全景全书.md)（`#sec-0-3`、`#sec-1-1`、`#sec-1-2`、`#sec-4-4`、`#sec-5-3`、`#sec-10-1`、`#sec-10-2`）· [02-产品精要](../../../docs/02-产品精要.md)（索引近似映射 `#sec-6-2`，正文未直接提及）· [03-工程精要](../../../docs/03-工程精要.md)（`#sec-1-1`） |

## 1. 30 秒导读与问题语境

这篇文章是 OpenAI 在 2026 年 9 月 10 日发布的 **Agents API（Public Beta）** 官方介绍。它试图回答一个工程团队在把演示级 Agent 推向生产时反复撞到的核心问题：**如果每家团队都要从头维护上下文压缩、工具检索、子代理编排、跨天恢复和沙箱生命周期，业务团队究竟是在做自己的产品，还是在重复造一套运行框架？**

OpenAI 的解法是把支撑 Codex 与 ChatGPT for Work（原文称已扩展至全球数百万用户）的同一套运行框架（Codex harness）与托管基础设施产品化为一个 API，并保留执行环境的可选性。原文开篇明确将长程 Agent 的工程需求拆成两半：

1. **足够强的 Harness（控制框架）**：负责管理上下文、高效使用工具、协调子代理；
2. **能连续运行数天的 Infrastructure（执行基础设施）**：提供文件操作、代码执行与中间结果保存的可靠环境。

在这个分工里，**OpenAI 负责托管并随模型迭代维护 Harness**，而**开发者按数据合规、网络部署、冷启动与成本偏好选择执行环境**——既可使用 OpenAI 托管沙箱，也可部署在自有基础设施（VPC / self-hosted），或接入 9 家合作沙箱厂商。同时，OpenAI 强调底层 Codex harness 已开源，开发者可以审查与学习控制模型调用、工具与上下文的核心逻辑，而不必自行运维它。

值得注意的是，本文体裁是**官方发布博客而非工程深潜论文**：全文没有披露架构内部的状态机细节、失败恢复语义、评测脚本或基准测试分母，也没有展开示例代码中 `vault_ids` 等字段的协议规则。它的真实信息价值在于**明确勾勒了 OpenAI 对托管 Agent 运行时的产品边界、最小 API 契约、生态合作格局，以及“Harness 与 Sandbox 分离 + 随模型版本化演进”的核心主张**。

## 2. 原文核心架构与机制拆解

### 2.1 分层架构：托管 Harness 与可插拔执行环境解耦

依据原文正文（“Build cloud agents with a single API call”“Choose your agent environment”“OpenAI hosted sandboxes”“Build with an evolving Codex harness”“An open-source foundation”），Agents API 的运行视图可以拆分为三层职责：

```mermaid
flowchart TD
    App["开发者应用 (任务输入 / 业务工具 / 自有 UX)"] -->|"client.beta.agents.sessions.create()"| Harness["OpenAI 托管 Codex Harness (版本化演进 / 开源底座 github.com/openai/codex)"]

    subgraph HCap["Harness 内置核心机制"]
        Comp["Automatic Compaction (跨窗口自动压缩)"]
        TS["Tool Search (按需加载工具定义 / 保缓存)"]
        PTC["Programmatic Tool Calling (代码内并行/链式/过滤)"]
        MA["Multi-Agent 协调 (max_concurrent_subagents)"]
    end

    Harness --- HCap
    Harness -->|"凭据引用: vault_ids"| Vault["凭据层 (Vault, 原文未展开实现细节)"]
    Harness -->|"MCP HTTP / 自定义函数 / 内置工具 (如 Web Search)"| Tools["外部工具与数据 (示例: observability / openai_docs MCP)"]

    Harness -->|"解耦计算环境"| EnvChoice{"选择 Sandbox 执行环境"}
    EnvChoice -->|"快速启动与弹性扩展"| Hosted["OpenAI Hosted Sandbox (Codex/ChatGPT 同源沙箱)"]
    EnvChoice -->|"VPC / 文件与密钥 / CPU·GPU·内存定制"| Partners["9 家生态合作沙箱 (Blaxel / Cloudflare / Daytona / DigitalOcean / E2B / Modal / Oracle / Runloop / Vercel)"]
    EnvChoice -->|"自有基础设施"| Self["Self-hosted Infrastructure (开发者自管环境)"]

    Hosted --- Cap["capability_directories (/workspace/capabilities/skills) 与 /workspace/outputs"]
```

从客户证言 Long Lake（Rasmus Wissmann）与 Nash.ai（Aziz Alghunaim）的描述也能反向确认这一边界划分：平台交付 **Harness、持久会话（durable session）与编排层（context、recovery、multi-step execution）**；业务方保留 **environment、context、tools 与 UX**，以及把 Agent 接到物理或业务系统的能力。

### 2.2 单次 API 调用的最小契约与示例字段

原文给出了一段 JavaScript 示例，通过 `client.beta.agents.sessions.create(...)` 在一次调用中拉起一个生产级云端 Agent（场景为排查 `service-api` 过去 30 分钟的 5xx 升高故障）。逐字段拆解其公开接口契约如下：

| 字段路径 | 原文示例值 | 机制含义与原文说明程度 |
|---|---|---|
| `agent.model` | `"gpt-6-astra"` | 指定运行模型；正文称每次模型发布都会提供对应能力与 Harness 的版本化访问 |
| `agent.tools[]` | `{ type: "mcp", server_label: "observability", transport: { type: "http", server_url: "https://observability.example.com/mcp" } }` | 挂载工具定义；正文补充除 MCP 外还支持自定义函数（custom functions）与内置工具（如 web search） |
| `agent.multi_agent` | `{ enabled: true, max_concurrent_subagents: 3 }` | 启用主代理—子代理并行委派并限制最大并发子代理数（注意：原文两段示例均显式设为 `3`，未说明默认值） |
| `vault_ids` | `["vault_YOUR_VAULT_ID"]` | 在会话顶层引用凭据库 ID；**原文正文中未对此字段做任何解释**，仅出现在示例代码里 |
| `environment.type` | `"openai_hosted"` | 选择执行环境类型；正文另提及自有基础设施与 9 家合作沙箱提供方 |
| `environment.capability_directories` | `["/workspace/capabilities/skills"]` | 向沙箱挂载能力/技能目录；正文在 hosted sandboxes 一节提及可配置 files、packages、skills 与 plugins |
| `input` | 排查 5xx、将 deployment / error / dependency 分析委派给子代理、结果写入 `/workspace/outputs` | 任务自然语言指令；体现“子任务分析 + 产物落盘到共享工作区目录”的使用模式 |

### 2.3 三类可选执行环境与 9 家生态伙伴

原文没有把云端沙箱做成封闭绑定，而是按工作负载差异列出了三类环境选型维度：

1. **托管形态与网络边界**：全托管环境（fully managed）或部署在客户自己的 VPC 内；
2. **存储与密钥机制**：支持特定的文件存储（file storage）与密钥存储（secret storage）方案；
3. **计算与经济特征**：可按任务匹配不同的 CPU、GPU、内存配置，以及对应的性能、冷启动（cold-start）与成本曲线。

具体生态名单中，原文点名了 **9 家沙箱合作方**（按原文顺序）：`Blaxel`、`Cloudflare`、`Daytona`、`DigitalOcean`、`E2B`、`Modal`、`Oracle`、`Runloop`、`Vercel`。对于希望快速起步与弹性扩缩的团队，OpenAI 同步推出 **OpenAI hosted sandbox**——复用 Codex 与 ChatGPT 的同源沙箱基础设施，支持跑代码、操作文件、生成产物（artifacts），并可灵活配置自有文件、依赖包（packages）、技能（skills）与插件（plugins）。

### 2.4 随模型版本化演进的 Codex Harness 三大内置能力

原文指出，每当新模型发布，团队往往被迫重写自己的 Harness，挤占打磨应用本身的时间。Agents API 的回应是**随每次模型发布提供版本化访问（versioned access）**，并在托管层持续同步升级 Harness。原文重点展示了三项近期改进：

1. **自动上下文压缩（Automatic Compaction）**：面向数小时级长会话，在会话逼近上下文窗口上限时自动压缩早期上下文，保留继续推进所需的信息。开发者可构建横跨多个上下文窗口的工作流，无需自写压缩逻辑。
2. **高效工具使用（Tool Search + Programmatic Tool Calling）**：
   - **Tool Search（工具检索）**：按需加载相关的工具定义，降低 Token 消耗与费用，同时**保留模型的前缀缓存（preserving the model’s cache）**。
   - **Programmatic Tool Calling（程序化工具调用）**：让 Agent 在代码中**并行执行调用、串联相关操作、并过滤或聚合大规模结果**，只把与任务相关的结果带回模型上下文。
   - 支持范围：MCP、自定义函数及内置工具（如 web search）。原文补充了一段连接 `https://developers.openai.com/mcp`（`server_label: "openai_docs"`）的 JSON 片段。
3. **子代理并行化（Subagents / Multi-Agent）**：把复杂任务拆解为彼此独立的部分，委派给并行子代理执行；**每个子代理维护独立上下文（its own context）**以保持专注，主代理负责协调与汇总结果。原文面向的典型场景为 research、analysis 与 coding，并给出 `multi_agent: { enabled: true, max_concurrent_subagents: 3 }` 的配置片段。

### 2.5 开源底座与计费声明

- **开源透明度**：Agents API 运行在开源 Codex harness（`github.com/openai/codex`）之上。原文强调这是一种“可审计的托管”模式：OpenAI 承担线上运营与维护，开发者可检查和学习底层协调模型调用、工具与上下文的核心代码。
- **计费口径**：原文明确写明 **Agents API 本身无额外附加费**（“There are no additional fees for using the Agents API”），开发者只需按定价页为实际消耗的 **tokens 和 tools** 付费。但原文未在正文中单独拆解 OpenAI hosted sandbox 计算资源的计费方式（是否按时长/资源归入 tools 或另计，需跳转定价页核实）。

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **证据性质说明**：本文**不包含**受控基准实验、消融实验或学术数据集评测结果。文中的所有数字均来自官方精选的 **8 条客户证言（轮播 1–8）**，属于自报生产/测试体验（self-reported customer testimonials），**缺少样本量、基线架构、评测 Rubric、置信区间与成本口径**。下表如实记录全部 8 条案例（4 条含定量数字，4 条为定性工程证据）。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| Ciridae（Jack Weissenberger, CTO） | 客户内部 workflow 评测；分母、任务类型与评分规则**未披露** | 客户原有 setup（文中称其“观察与编排 subagent 较繁琐”） | 评测分数 **`0.71 → 0.85`**；延迟降低 **`4x`** | `What our customers are saying` 1 of 8 | 未说明任务数、模型版本是否同步变更及对比优化投入，不可直接外推为更换 API 的普遍收益 |
| SafetyKit（Bhavyansh Sabharwal, MTS） | 案件审核（case review）工作流；案例量与计价方式**未披露** | 迁移前的既有审核工作流 | 单案成本下降 **`60%`**，延迟更低、Token 效率显著提升，既有表现持平 | `What our customers are saying` 4 of 8 | 未披露基线是否为同一模型、是否含工具检索/PTC 优化及是否计入沙箱费 |
| Hypha（Serhii Shchoholiev, Lead Engineer） | 金融服务场景的线上 Agent 响应；请求总数与“失败响应”定义**未披露** | 分离 Harness 与 Sandbox 之前的架构 | 失败响应（failed agent responses）减少 **`86%`** | `What our customers are saying` 6 of 8 | 未区分失败根因（超时、容器崩溃、工具报错或格式错误），无法证明仅靠解耦即可消除业务层重复动作或幻觉 |
| Long Lake（Rasmus Wissmann, CTO） | 在 Nexus AI 平台跨住宅服务、建筑等行业搭建 Agent（定性案例） | 既往自建方式（未量化） | 可在“数小时内（in hours）”上线新行业 Agent | `What our customers are saying` 2 of 8 | 仅说明接入速度，未报告后续稳定性、维护成本与错误率 |
| WithCoverage（Cole Striler, Director of Eng） | 复杂多步工作流（定性案例） | 团队此前手写 prompt chains 并自行管理 tool calls | 可像本机 Codex 一样直接在代码中调用 Agent，免去自建基础框架 | `What our customers are saying` 3 of 8 | 无定量对比；并未给出“何时仍应保留确定性 prompt chain”的判据 |
| Dwelly（Dmitry Khanukov, Co-founder & CTO） | 突发流量（bursty workloads）批处理测试（定性案例） | 峰谷之间常驻闲置基础设施 | 可异步扇出（fan out）至“数百个 Agent（hundreds of agents）”并在完成后回收结果 | `What our customers are saying` 5 of 8 | 未给出端到端吞吐、队列排队延迟、并发配额或失败重试表现 |
| deepsense.ai（Maks Operlejn, Senior ML Eng） | 真实活跃代码仓库中的实现、独立审查、修复与真实浏览器验证（定性案例） | 无对照基线 | 作者评价整体工程质量“非常强（very strong）” | `What our customers are saying` 7 of 8 | 主观定性证言，未说明仓库规模、通过率或人工介入次数 |
| Nash.ai（Aziz Alghunaim, Co-founder & CTO） | 全球物流网络调度（定性规模自述：数千长程 Agent、数亿次配送） | 无对照基线 | 持续数小时至数天的推理、执行、恢复与协作 | `What our customers are saying` 8 of 8 | 未披露 Agents API 承担的流量占比、SLA、人工兜底率及“数亿次配送”对应的统计周期 |

### 3.2 原文图表与本地资产索引

本地归档目录无独立图片/PDF 附件（`assets_count: 0`）。原文的结构化展示单元如下：

| 单元标识 | 原文位置 | 形式 | 该单元回答什么问题 |
|---|---|---|---|
| 客户证言轮播 `1 of 8` – `8 of 8` | `raw/openai/oai-12-introducing-agents-api.md` L42–L90 | 8 段带署名的轮播引文（无图片） | 说明早期客户如何使用 Agents API（评测提分、降本、降失败率、突发并发、多小时物流运行、替代自建链） |
| 代码块 1（JavaScript） | `raw/openai/oai-12-introducing-agents-api.md` L96–L128 | `client.beta.agents.sessions.create` 完整调用示例 | 回答“单次 API 调用如何同时声明模型、MCP 工具、并发子代理、凭据库、托管沙箱、技能目录与任务输入” |
| 代码块 2（JSON） | `raw/openai/oai-12-introducing-agents-api.md` L164–L179 | `agent.tools` 的 MCP HTTP 配置片段 | 展示如何以声明式方式接入 `openai_docs` MCP 服务器 |
| 代码块 3（JSON） | `raw/openai/oai-12-introducing-agents-api.md` L185–L195 | `agent.multi_agent` 配置片段 | 展示启用子代理并行及 `max_concurrent_subagents: 3` 的最小参数形状 |

### 3.3 重要外部链接与延伸资源

下表列出原文正文中具有实质文档、代码或定价意义的 **11 条外部链接**（另注：页首/页尾的分类与标签链接 `news/product-releases`、`stories/api`、`news/?tags=...` 以及示例代码中的占位地址 `https://observability.example.com/mcp` 不计入实质参考资料）：

| 编号 | 链接 URL | 类型 | 原文引用语境与作用 |
|---|---|---|---|
| 1 | https://developers.openai.com/api/docs/guides/agents-api/overview | 官方文档 | 开篇与文末引导；Agents API 完整能力总览 |
| 2 | https://developers.openai.com/api/docs/guides/agents-api/quickstart | 官方文档 | 文末快速上手教程 |
| 3 | https://developers.openai.com/api/docs/guides/agents-api/environments/self-hosted#sandbox-providers | 官方文档 | 9 家沙箱生态伙伴与自托管环境集成说明 |
| 4 | https://developers.openai.com/api/docs/guides/agents-api/environments/openai-hosted | 官方文档 | OpenAI 托管沙箱的配置与使用指南 |
| 5 | https://developers.openai.com/api/docs/guides/compaction | 官方文档 | 长会话自动上下文压缩机制说明 |
| 6 | https://developers.openai.com/api/docs/guides/tools-tool-search | 官方文档 | 按需加载工具定义与保缓存机制说明 |
| 7 | https://developers.openai.com/api/docs/guides/tools-programmatic-tool-calling | 官方文档 | 代码内并行/链式/聚合工具调用说明 |
| 8 | https://developers.openai.com/api/docs/guides/agents-api/multi-agent | 官方文档 | 多代理 / 子代理委派机制文档 |
| 9 | https://github.com/openai/codex | 开源仓库 | Agents API 背后的开源 Codex harness 代码库，供开发者审查与学习 |
| 10 | https://developers.openai.com/api/docs/pricing | 官方定价 | 核实 Tokens 与 Tools 计费明细（正文中称 API 本身无额外费用） |
| 11 | https://developers.openai.com/mcp | 官方 MCP 端点 | JSON 示例中用于演示 HTTP MCP 接入的 OpenAI 文档服务 |

## 4. 产品与 UX 视角提炼

1. **清晰的“平台托管 vs 产品自有”责任边界**：Long Lake 的表述（“Agents API supplies the harness; the environment, context, and UX stay ours”）点明了 Agent 平台与上层业务产品的关系——底层基础设施可以标准化外包，但决定用户价值的仍是业务上下文、工具覆盖和交互体验。
2. **用“可选项菜单”替代“非黑即白的锁死”**：面对不同行业（如金融合规、物流物理接入、跨行业 SaaS）的约束，产品将执行环境抽象为托管沙箱、合作方云/VPC 沙箱与自有基础设施三种路径，并在计费上承诺“无额外 API 附加费”，显著降低了企业的初次试用门槛与长期锁定焦虑。
3. **开源底座作为信任产品设计**：在托管黑盒 API 与完全自建之间，OpenAI 提供了“托管运维 + 开源代码可见（`github.com/openai/codex`）”的中间形态，帮助技术负责人理解系统行为而不必背负运维负担。
4. **“一次调用即跑通”与“可观测协作”并存**：示例代码把模型、工具、子代理并发数、凭据引用、环境目录与自然语言目标收敛在单个 `sessions.create` 请求内，降低了入门摩擦；但从 Ciridae 的证言（旧架构“observe and orchestrate subagents”很繁琐）可以看出，一旦产品进入多子代理阶段，**用户和开发者对过程可见性、可观测性与控制权的需求会迅速上升**——遗憾的是，原文并没有展示对应的监控或审批 UI 契约。

## 5. 工程与生产落地提炼

1. **Harness 与 Sandbox 解耦是可靠性的关键杠杆**：Hypha 自述分离 Harness 与 Sandbox 后失败响应下降 86%；在架构上，这种分离同时带来三项实际收益——故障爆炸半径隔离、按任务特征匹配不同 CPU/GPU/冷启动配置、以及更自然地支持异步扇出（如 Dwelly 在突发负载下跑数百个并发 Agent 而无需在低谷期保留闲置容器）。
2. **三项上下文/工具原语共同应对长程退化与成本膨胀**：
   - 逼近窗口上限时靠 **Automatic Compaction** 接力，避免业务团队自维护脆性摘要规则；
   - 工具库变大时靠 **Tool Search** 按需注入定义，**特别强调保前缀缓存**——这是工具发现与成本优化耦合的重要工程约束；
   - 数据返回量巨大时靠 **Programmatic Tool Calling** 在代码层完成并发、串行编排与过滤聚合，仅回传精炼结果。
3. **用独立上下文换取并行吞吐，同时用上限防止失控**：`multi_agent: { enabled: true, max_concurrent_subagents: 3 }` 体现了“开启自主委派但显式卡死并发上限”的护栏思路。示例任务（SRE 排查 5xx）进一步示范了合理的产物交接方式：让子代理在独立上下文做专题分析，把发现、证据与缓解建议落盘到 `/workspace/outputs`。
4. **凭据与能力目录的显式声明**：虽然正文没展开，但代码示例将 `vault_ids` 与 `environment.capability_directories` 作为与 `tools` 平级的一等配置字段。这提示落地团队在设计自己的会话启动契约时，应把**凭据引用**和**技能/能力挂载路径**从 prompt 正文中剥离出来，变成可审计、可版本化的配置参数。
5. **模型升级周期内的 Harness 债转移**：原文把“每次新模型上线都要重写 Harness”视为核心痛点，并给出“versioned access”承诺。工程上这意味着团队需要区分两件事：**哪些代码应跟随厂商版本化 Harness 免费获得升级，哪些业务不变式（权限、审计、领域验收）必须留在自己仓库里固定回归。**

## 6. 原文局限、隐含前提与未决问题

1. **发布公告体裁导致实证透明度极低**：全文 8 条客户证言无一提供可复现的任务集、统计周期、样本分母、对照配置或置信区间。尤其是 Ciridae（`0.71 → 0.85`、`4x` 延迟）、SafetyKit（`-60%` 成本）与 Hypha（`-86%` 失败响应），**无法排除同时升级模型、顺带重写提示词或重新挑选工具带来的混杂效应**。
2. **关键接口与运行语义完全留白**：
   - `vault_ids` 在代码中出现，正文却零解释（作用域、注入位置、是否进入容器、轮换/撤销如何生效均未说明）；
   - `Automatic Compaction` 的触发阈值、保留策略与信息丢失处理未披露；
   - `OpenAI hosted sandbox` 的网络出口策略、文件系统持久性、超时回收、冷启动时延与单价未在正文中交代；
   - “versioned access” 的具体版本号参数与向后兼容策略未在示例代码里体现。
3. **计费陈述存在容易误解的留白**：“no additional fees for using the Agents API – you simply pay for the tokens and tools” 没有直接区分**模型 Token 费、工具调用费与托管沙箱算力/存储费**，真实总拥有成本（TCO）必须结合定价页和合作沙箱账单另算。
4. **可靠性只谈“恢复”，未谈外部副作用去重**：Nash.ai 提到 durable session 与 recovery，但全文未讨论当外部写入已发出、进程中断而回执丢失时，托管 Harness 是否提供业务级幂等键、Outbox 或对账原语。
5. **安全、权限与人工审批缺位**：全文没有提及人工确认门控（HITL）、子代理权限收敛（子代理是否继承主代理全部工具和 Vault）、Prompt 注入防护或沙箱逃逸边界。
6. **默认并发与子模型选择未在本文说明**：两段示例均手动写入 `max_concurrent_subagents: 3`，原文并未提及系统默认值，也未说明能否给不同子代理指定异构模型。
7. **开源版本与托管版本的等价性未证明**：文章称底层采用开源 Codex harness，但未明确托管服务与 `github.com/openai/codex` 主分支之间是否存在私有补丁、版本延迟或专有调度层。
8. **隐含的“云端托管可控”前提**：选择 OpenAI 托管 Harness 意味着对话轨迹、上下文压缩结果与控制流状态经由 OpenAI 托管层流转；对于严监管或数据驻留敏感团队，仅把 Sandbox 放进 VPC 并不能自动解决控制面数据驻留问题。

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **`01-全景全书`**：
  - 在 `#sec-0-3`（L63）与 `#sec-5-3`（L561）正确概括了 OAI-12 提供“托管 Harness 与可选执行环境”，并严谨地标注了 Ciridae `0.71 → 0.85` 系发布页自述、缺乏足以复现的评分细节（`#sec-5-3` L561、`#sec-10-1` L1055、`#sec-10-2` L1111）。
  - 在 `#sec-4-4`（L495）将 OAI-12 作为**网页归档反例**收录（轮播客户引文只显示 1/8 而实际有 8/8；本次核查确认本地 `raw/` 文件已完整收录全部 8 条）。
  - 在 `#sec-1-2`（L99、L107）将 OpenAI Agents API 的主代理—子代理协调并入 Coordinator/Manager 模式对照表。
- **`03-工程精要`**：
  - 在 `#sec-1-1`（L35）以一句话并列引用了 OAI-12 与 Goog-06，并给出了审慎边界：这些文章提供的是拆分责任的思路，无法证明每套产品内部采用相同的事件模型，也不能据此推断应用已获得业务级去重保证。
- **`02-产品精要`**：
  - 索引中近似映射至 `#sec-6-2`（`四级渐进授权，按后果划分`），但正文 L265–L330 经核查**未提及 OAI-12 或 Agents API**。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **目标书：`01-全景全书` · 建议章节：`#sec-1-1`（L76、L89）** — **引用归属偏差待纠正**。正文在界定“非 Agent / Workflow / Autonomous Agent”三分法及“何时值得引入 Autonomous Agent”的三条落地判据时引用了 `OAI-12`；但核对原文后，OAI-12 **并未形式化定义这三分法或三条判据**，仅有 WithCoverage 客户一句定性对比（过去写 prompt chains、现在直接用 agents）。建议移除或弱化此处对 OAI-12 的理论归属标注，避免夸大一手原文。
2. **目标书：`01-全景全书` · 建议章节：`#sec-5-3`（L561）** — **机制与生态细节写浅**。当前仅用一句话概括 OAI-12，漏掉了原文最具工程参考价值的 4 项事实：① 单次调用契约 `client.beta.agents.sessions.create` 与核心字段（`agent.model`、`agent.tools` MCP HTTP、`multi_agent.max_concurrent_subagents`、`vault_ids`、`capability_directories`）；② **9 家沙箱合作生态**（Blaxel、Cloudflare、Daytona、DigitalOcean、E2B、Modal、Oracle、Runloop、Vercel）及 VPC / 密钥存储 / CPU·GPU·冷启动选型维度；③ **开源 Codex harness（`github.com/openai/codex`）+ 随模型版本化托管升级**的混合交付形态；④ 原文明确捆绑的三大内置 Harness 能力（自动压缩、保缓存 Tool Search、Programmatic Tool Calling）。
3. **目标书：`01-全景全书` · 建议章节：`#sec-10-1`（L1055）与 `#sec-5-3`** — **客户证言覆盖偏窄，缺少完整度标签**。当前只引述了 Ciridae 的 `0.71 → 0.85`，漏掉了同一篇里常被外部引用的其他 3 项自报数字（Ciridae `4x` 延迟下降、SafetyKit `-60%` 单案成本、Hypha `-86%` 失败响应）以及 Nash.ai / Dwelly 反映长程突发场景的证言。Phase 3 可统一补入“官方精选客户自述（无复现口径）”小注，既防读者漏看，也防团队误当成行业基准。
4. **目标书：`01-全景全书` · 建议章节：`#sec-1-2` / `#sec-1-3`（多 Agent 并发数字口径）** — **需明确区分 OAI-12 与 OAI-14 的参数来源**。全书 `#sec-0-3`（L65）写“默认并发 6”，该数值并未出现在 OAI-12 原文中（OAI-12 两段示例均显式设为 `max_concurrent_subagents: 3`）。虽然在 `#sec-0-3` 与 `#sec-1-2` 已同时引用 OAI-14，仍建议在引用并发上限时明确标注来源编号，避免读者误以为出自 OAI-12。
5. **目标书：`02-产品精要` · 建议章节：`#sec-6-2` 或平台边界相关小节** — **缺少对“托管控制面 vs 产品自有 UX/环境”与无附加费定价信号的讨论**。Long Lake 的边界划分（平台管 Harness，团队管 environment、context、UX）以及 `vault_ids` 将凭据从指令正文中抽离的做法，很适合作为产品层设计“控制权与托管边界”的对照素材。同时，`02-产品精要` 索引虽标注了 `≈6.2`，但正文并无对应落点，应补充或清理该索引映射。
6. **目标书：`03-工程精要` · 建议章节：`#sec-1-1`（L35）** — **缺少 API 契约级与计费/数据驻留风险的落地提示**。现行段落只提到责任拆分思路，漏掉了工程评估托管 Agents API 时必问的四项核查点：① **控制面数据驻留**（Sandbox 迁入 VPC 不等于 Harness 控制面不出境）；② **`vault_ids` 与沙箱隔离的具体鉴权契约**（发布页未解释）；③ **versioned harness 的变更回归风险**（自动随模型升级 vs 生产稳定性）；④ **真实 TCO 核算**（API 无附加费之外的托管沙箱计算费、外部合作方账单与 Token/Tool 费）。

## 8. 互动学习素材雏形

### 反例场景：把“Sandbox 放进 VPC”误当成“全链路数据不出境”
一家金融科技团队读完 OAI-12 后，认为只要选择合作方 VPC 沙箱（如自行部署在云 VPC 中），就能满足内部数据零出境合规要求，于是把含客户敏感明细的工单直接塞进 `sessions.create` 的 `input` 和 MCP 工具返回中。结果安全审计指出：虽然代码执行与文件存储落在团队 VPC 的沙箱里，但 **Harness 本身由 OpenAI 托管**，模型的推理上下文、自动压缩摘要与工具返回结果仍会经过外部托管控制面。**教训**：评估“可插拔沙箱”时，必须分别画出**控制面数据流（Prompt/Context/Compaction/Tool IO）**与**执行面数据流（代码/临时文件/VPC 内网访问）**，不能用执行面部署位置代替全链路合规审查。

### 证据判断题
**题目**：某团队引用 OAI-12 提出立项结论：“只要把我们现有的自建 Agent 迁移到 OpenAI Agents API，并把 Harness 与 Sandbox 分离，就能把线上失败响应减少 86%、单案成本下降 60%，而且使用平台没有任何额外费用。”根据 OAI-12 原文，以下哪项评价最准确？

- A. 结论完全成立，因为 86% 和 60% 来自 OpenAI 发布的生产基准测试。
- B. 结论部分错误：86% 和 60% 来自两家不同客户（Hypha 与 SafetyKit）在各自场景下的自报结果，原文未披露分母、对照基线与是否混杂模型升级；且“无额外费用”仅指 API 本身，开发者仍需为 Tokens、Tools 付费，托管沙箱算力口径在正文中也未单独拆解。
- C. 结论完全错误，因为 OAI-12 只支持 OpenAI hosted sandbox，不支持分离部署。
- D. 结论基本成立，唯一遗漏是需要把 `max_concurrent_subagents` 固定设为 3。

**答案与解析**：**B**。86%（Hypha，6 of 8）与 60%（SafetyKit，4 of 8）分别是不同客户的定性/定量证言，无统一评测基准、无基线控制、无样本量，不能相加或当成可保证收益；“no additional fees” 明确排除的是 API 附加费，不包括 tokens、tools 与需到定价页核实的托管沙箱开销。C 与原文矛盾；D 误把示例代码值当成了硬性要求。

### 可动手小练习
打开你自己团队现有的一个多步 Agent（或原型脚本），按 OAI-12 的 `client.beta.agents.sessions.create` 结构写一份**迁移评估对照表**（无需真调 API），逐项回答 5 个问题：
1. 当前哪些逻辑属于“通用 Harness 债”（如自写压缩、全量注入工具定义、串行查多个源）？
2. 哪些逻辑属于“必须自管的业务不变式”（如幂等键、外部写入对账、权限边界、审批门控）？
3. 工具集合里，哪些高体积查询适合改成 Programmatic Tool Calling 只回传过滤后摘要？
4. 若把执行环境拆成 `openai_hosted` / 合作沙箱 / 自建 VPC 三选一，你最敏感的约束是冷启动、GPU、秘密存储还是控制面数据驻留？
5. 如果把现有自报指标重测一次，你需要补齐哪 3 项对照口径（任务集、基线版本、失败定义）？

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

作为 E4（2026-09-10）的前沿底座，OAI-12 有四条判断在年底依然成立：**① Harness 与执行环境解耦**——控制面与 Sandbox 物理分离，收敛爆炸半径并支持按合规/负载切换托管、9 家合作沙箱或自建环境；**② 三大长程原语平台化**——Automatic Compaction（流内与独立端点双模式）、保缓存 Tool Search 与 Programmatic Tool Calling 替代团队自写的脆性摘要与全量工具注入；**③ 开源可见 + 托管升级**——`github.com/openai/codex` 底座可审计，降低黑盒评估摩擦；**④ 配置外置化**——`vault_ids` 与 `capability_directories` 抽离出 Prompt，成为可版本化的一等契约。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

OAI-12 推翻了 2024–2025 年“生产 Agent 须自拼循环/压缩/容器”和“刚性状态机绑死工作流”的旧教条；但其自身依赖 **Public Beta、发布公告体裁（零复现分母）与“执行面可选即够用”**三大前提。校准如下：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **客户证言 `0.71→0.85` / `-60%` / `-86%`** | 客户自述，缺分母、基线与模型变量 | **收窄为定性信号**：难排除模型升级混杂，迁入须同基线 A/B 重测 | `OAI-12` §6；[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) |
| **“托管 Harness + VPC Sandbox”** | 隐含控制面轨迹可出境流转 | **场景受限**：执行面入 VPC ≠ 全链路不出境；Prompt、摘要与工具返回仍过外部控制面 | [Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md)（`PSC+VPC-SC`） |
| **可插拔沙箱即可安全长跑** | 默认基础隔离与代理可拦越界 | **被事故修正**：15 天后 `OAI-11` 曝 RL 沙盒 DNS 逃逸（2h44m07s 停机真空），须补双层阻断、DNS 白名单与 fail-closed | [OAI-11](../openai/OAI-11-dns-sandbox-escape.md)；[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md) |
| **并发 `3` + 独立上下文** | 简略示例，未明默认上限与边界 | **补齐约束**：`OAI-14` 默认并发 `6`（不含协调器），**共享文件系统、继承全量 MCP/凭据、无 `function tools`** | [OAI-14](../openai/OAI-14-agents-api-multi-agent.md)；[Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) |
| **“API 无额外费用”与耐久性** | 仅免 API 附加费，未谈去重 | **补 TCO 与幂等账**：Token/Tool/沙箱算力另计；写操作回执丢失仍须业务侧补幂等键与对账 | [Anth-11](../anthropic/Anth-11-managed-agents.md)；[OAI-06](../openai/OAI-06-codex-orchestration-symphony.md) |

> **下代重测清单**：待下代模型上线且转 `GA` 后重测：① 托管版与 `codex` 主干等价性及回滚能力；② 高工具数（>30–50）下 `Tool Search` 召回与 TTFT；③ `vault_ids` 鉴权契约与子代理权限拆分。

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Anth-11 · 托管 Agent 如何扩展与恢复](../anthropic/Anth-11-managed-agents.md) | Anthropic · 2026-04-08 | **共识+互补**：均解耦控制/执行；`Anth-11` 显式暴露 `Session` 追加日志并延迟建箱（`p50 TTFT -~60%` / `p95 >90%`），同样缺写防重入 | 重恢复切片选 `Anth-11`；重多云沙箱生态选 `OAI-12` |
| [Anth-15 · 不同产品如何限制 Claude 的操作范围](../anthropic/Anth-15-how-we-contain-claude.md) | Anthropic · 2026-05-25 | **纵深互补**：展示三产品分层遏制（`gVisor`、OS 沙盒、独立 VM + `vsock` + MITM 代理），补齐 `OAI-12` 缺失的威胁模型 | 云端长跑必补出站代理与检测自测 |
| [Goog-06 · Agent Compute Engine 的算力设计](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) | Google Cloud · 2026-10-23 | **执行面分歧**：`OAI-12` 推 9 家沙箱菜单；`Goog-06` 自研微虚机（等待归零、三层盘、guest `root` 失守仍零凭据） | 高密等待并发与强企业网边界优先微虚机 |
| [Goog-08 · Google I/O 2026 后的 Agent 开发路径](../google-cloud/Goog-08-io26-agent-developers.md) | Google Cloud · 2026-05-20 | **协议分歧**：`Goog-08` 推四级阶梯与 `MCP + A2A`；`OAI-12` 推单调用契约 + 内部协调器，均含多项 `Beta/Preview` | 跨厂互调看 `A2A`；快速托管且可审源码看 `OAI-12` |
| [DS-01 · 一切皆插件（DSH 开发者预览）](../deepseek/DS-01-dsh-everything-is-plugin.md) | DeepSeek · 2026-08-13 | **交付反例**：`DS-01` 押注全开放插件微内核（`Cordis`），把编排、工具与治理全部下放生态 | 强私有定制选插件内核；免维护循环债选托管 API |

> **厂内纵深**：`OAI-01` → `OAI-14` 完整脉络与 Beta 台账见 [OpenAI 体系纵深报告](../../vendors/02-OpenAI-体系纵深与平台演进.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**逐条解答 Pass-1 的 4 项待复核问题**：
1. **对核 `OAI-14`**：默认 `max_concurrent_subagents = 6`（不含协调器，示例 `3` 为覆写），创建时冻结；子模型靠 `instructions` 软建议（无硬白名单）；子 Agent **共享文件系统**并**继承全部 MCP/凭据**，但不支持 `function tools`；严禁将 `create`/`wait` 的 `item.done` 当完成。
2. **纵向对核 `OAI-01` / `OAI-03` / `OAI-07`**：手工 `/compact`、三原语容器接力及本地 `app-server` 均已收敛为托管默认；但 **`vault_ids` 在 OAI-12 零解释，无法等同 `OAI-03` Sidecar `domain_secrets` 代理换票**，落地须核实是否进容器及撤销机制。
3. **横向对核 `Anth-11` 与 `Goog-06` / `Goog-08`**：共识在控制/执行分离，分歧在状态粒度与生态押注：`Anth-11` 暴露追加日志，`Goog-06` 压微虚机挂起归零，`Goog-08` 赌 `MCP+A2A`，`OAI-12` 赌单调用 + 9 家沙箱 + 开源 Codex 内核。
4. **安全对核 `OAI-11` / `Anth-15`**：可插拔沙箱无安全兜底；结合 `10.214.0.2` DNS 隧道逃逸与 `Host-loop`/MITM 复盘，须自补双层出站阻断、窄路径 DNS 白名单、检测自测与 fail-closed 停机。

**升级后「一全两精」与综合落位**：
- **01-全景全书**：[1.1](../../../docs/01-全景全书.md#sec-1-1) · [1.2](../../../docs/01-全景全书.md#sec-1-2) · [4.4](../../../docs/01-全景全书.md#sec-4-4) · [5.3](../../../docs/01-全景全书.md#sec-5-3)
- **02-产品精要**：[≈6.2 执行环境授权](../../../docs/02-产品精要.md#sec-6-2)
- **03-工程精要**：[1.1](../../../docs/03-工程精要.md#sec-1-1)
- **跨厂综合母稿**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

**互动学习切入点**：**「控制面 vs 执行面数据流与权限透视沙盘」**——用户切换 Sandbox 模式（托管 / 合作 VPC / 自建 VPC），调节 `max_concurrent_subagents`（1–6）与 `vault_ids`，发射含敏感工单的 5xx 任务并触发 DNS 探测；双色连线实时标出留在 VPC 的文件、穿越外部控制面的 Prompt/摘要/工具返回，以及被子 Agent 静默继承的凭据与共享 `/workspace`，打破“入 VPC = 零出境”和“独立上下文 = 权限隔离”的误区。
