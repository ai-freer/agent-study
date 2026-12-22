---
id: "OAI-04"
vendor: "OpenAI"
title_zh: "为 Responses API 配备计算机环境"
title_en: "From model to agent: Equipping the Responses API with a computer environment"
published_at: "2026-03-11"
era: "E3 (2026.02–2026.06)"
kind: "engineering"
domains:
  - "D2-循环与上下文工程"
  - "D4-工具与技能接口"
  - "D5-长程框架与运行时"
  - "D7-安全沙盒与授权遏制"
official_url: "https://openai.com/index/equip-responses-api-computer-environment/"
raw_path: "raw/openai/oai-04-responses-api-computer-env.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# OAI-04 · 为 Responses API 配备计算机环境

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 为 Responses API 配备计算机环境 |
| 英文原题 | From model to agent: Equipping the Responses API with a computer environment |
| 厂商 / 作者 | OpenAI（Bo Xu、Danny Zhang、Rohit Arunachalam） |
| 发布日期与代际 | 2026-03-11 · E3 (2026.02–2026.06) |
| 资料类型 | `engineering`（官方工程博客，Engineering 栏目） |
| 架构域 | `D2-循环与上下文工程`、`D4-工具与技能接口`、`D5-长程框架与运行时`、`D7-安全沙盒与授权遏制` |
| 官方原文外链 | <https://openai.com/index/equip-responses-api-computer-environment/> |
| 本地原文链接 | [原文](../../../raw/openai/oai-04-responses-api-computer-env.md)（采集日期：2026-12-19，全文 143 行） |
| 本地附件/图表 | 无本地图片附件（`assets_count: 0`；原文含 2 处图注但未归档原图，详见 3.2 节） |
| 现行三书映射 | `01-全景全书`：[4.1](../../../docs/01-全景全书.md#sec-4-1)、[5.3](../../../docs/01-全景全书.md#sec-5-3)、[7.3](../../../docs/01-全景全书.md#sec-7-3)（索引行 1103，另第 2 章压缩议题高度相关）；`02-产品精要`：[≈4.4](../../../docs/02-产品精要.md#sec-4-4)（正文暂未直引）；`03-工程精要`：[≈1.1](../../../docs/03-工程精要.md#sec-1-1)（正文暂未直引） |

## 1. 30 秒导读与问题语境

这篇文章发表于 2026 年 3 月 11 日，是 OpenAI 从平台工程视角拆解「如何把单纯的语言模型升级为可托管执行真实工作流的 Agent」的架构说明。全文的核心论点非常直接：**仅靠提示词只能调用模型训练时固化的智能；真正让模型跨越「回答问题」迈向「完成复杂工作流（跑服务、调 API、产出表格与报告）」的，是给它配齐一套受托管的计算机环境。**

作者首先点出了开发者自建 Agent 时反复撞上的四个现实难题：
1. **中间文件放哪里**：多步工作流会产生过程文件、临时抓取的数据与最终产物，聊天上下文不是文件柜。
2. **如何避免把大表塞进 Prompt**：直接粘贴整张表格既昂贵又难以导航，还容易淹没真正有用的信号。
3. **如何在不制造安全噩梦的前提下开放联网**：Agent 需要拉实时数据、调外部接口、装依赖包，但无限制出网会带来凭据泄露、数据外泄与误触敏感内网/第三方系统的风险。
4. **如何处理超时与重试而不必自造一套工作流系统**：开发者不该把精力耗在重复搭建执行循环、状态保持与异常处理设施上。

作为平台侧回答，OpenAI 将 **Responses API** 与五个原语拼成一套开箱即用的组合：**Responses API 编排循环** + **Shell 工具** + **托管容器工作区（文件系统、SQLite、受控出向代理）** + **Agent Skills（版本化目录包）** + **原生上下文压缩（Compaction）**。本文不发布跑分基准，也不公开底层虚拟化实现细节，而是一篇清晰的产品架构与早期工程经验总结。

## 2. 原文核心架构与机制拆解

### 2.1 五原语全景架构

按照原文 `How agents are made` 一节的汇总定义，五类原语各司其职，构成闭环执行系统：

- **Responses API**：负责编排（Orchestration），组装上下文、调用托管工具、多路复用流式输出、循环直到模型不再提出新命令。
- **Shell tool**：负责可执行动作（Executable actions），基于 Unix 工具链向计算机发起操作。
- **Hosted container**：负责持久运行时上下文（Persistent runtime context），承载文件系统、可选结构化数据库（如 SQLite）与受控网络出口。
- **Skills**：负责可复用工作流逻辑（Reusable workflow logic），以带 `SKILL.md` 的版本化目录包承载 SOP、脚本与参考资料。
- **Compaction**：负责长程上下文续航（Long-running context sustainability），在窗口逼近上限时将历史压缩为加密且省 Token 的表示项。

```mermaid
flowchart LR
    U["User Prompt (用户请求)"] --> R["Responses API (托管编排器)"]
    SK["Skills API (版本化技能包)"] -.->|"1-3 确定性预加载"| R
    SK -.->|"解包至容器路径"| FS

    subgraph C["Hosted Container Workspace (托管容器工作区)"]
        direction TB
        S1["Shell Session 1 (并发会话)"]
        S2["Shell Session 2 (并发会话)"]
        FS["Filesystem (输入/中间/产物文件)"]
        DB["SQLite (可选结构化存储)"]
        S1 --> FS
        S2 --> DB
    end

    R -->|"提出 1..N 条 Shell 命令 (含 output cap)"| S1
    R -->|"并发下发"| S2
    S1 -->|"流式输出 + 头尾截断"| R
    S2 -->|"流式输出 + 头尾截断"| R

    subgraph N["Network Policy Layer (网络策略层)"]
        P["Sidecar Egress Proxy (出向代理/白名单/可观测)"]
        V["Domain-scoped Secret Injection (域名级密钥注入)"]
        P --- V
    end

    C -->|"仅含占位符凭据"| P
    P -->|"仅对获批域名注入真实密钥"| EXT["External APIs / Packages (外部服务)"]

    R <--> CP["Compaction (服务端自动阈值 / 独立 /compact)"]
    R --> OUT["Final Response / Artifacts (最终回答或交付物)"]
```

### 2.2 Shell 工具：模型只「提议」，平台负责「执行」

原文在 `The shell tool` 一节先澄清了一个容易被口语模糊掉的边界：**所谓「模型使用工具」，本质上只是模型「提议（propose）」一次工具调用，模型自己无法执行任何命令。** 训练阶段通过逐步展示「工具调用及其产生的结果」，让模型学会何时用、怎么用。

在动作接口选择上，OpenAI 刻意将 **Shell 工具** 与原有的 **Code Interpreter** 做对比：
- **Code Interpreter**：仅支持执行 Python。
- **Shell Tool**：构建在开发者熟悉的 Unix 工具链之上，开箱自带 `grep`、`curl`、`awk` 等工具，可运行 Go、Java 程序，甚至启动 NodeJS 服务，覆盖面从纯计算扩展到完整工程任务与服务编排。

### 2.3 编排 Agent 循环：托管工具边界、并发多路复用与头尾截断

在 `Orchestrating the agent loop` 一节中，原文把 Responses API 的控制流拆得非常清楚：

1. **自定义工具 vs 托管工具的控制权差异**：调用自定义工具（custom tools）时，Responses API 把控制权交回客户端，开发者必须自带 Harness 来执行工具并回填结果；调用托管工具（hosted tools，如这里的 shell 工具）时，Responses API 直接在平台侧开箱完成闭环编排。
2. **上下文组装与双前提条件**：每次收到请求，Responses API 组装三部分上下文——用户 Prompt、历史对话状态、工具指令。要让 shell 执行生效，必须**同时满足两个条件**：
   - Prompt 中明确提及要使用 shell 工具；
   - 所选模型经过提案 shell 命令的专门训练——原文明确指出为 **GPT-5.2 及更高版本**。
3. **近实时流式回传（Streaming）**：API 服务与容器服务之间保持流式连接，命令产生输出时近实时中继给模型，让模型得以据此决定是继续等待更多输出、再发起另一条命令，还是直接收尾作答。该循环一直重复，直到模型返回不包含额外 shell 命令的完成态响应。
4. **单步并发多会话执行（Concurrent Sessions & Multiplexing）**：模型可以在单个推理步内同时提出多条 shell 命令。Responses API 会在**独立的容器会话（separate container sessions）**中并发执行这些命令，每个会话独立流式输出，API 再将多路流**多路复用（multiplex）**回结构化的工具输出作为下一步上下文。典型用途是同时搜索文件、拉取数据、校验中间结果。
5. **按命令指定上限的头尾截断（Bounded Output）**：文件操作或数据处理往往会产生巨量终端日志，吞噬上下文预算却不提供有效信号。机制上，由**模型为每条命令显式指定 `output cap`（输出上限）**，Responses API 强制执行该上限，**同时保留输出开头与结尾，并标记中间被省略的内容**。原文给出的示意格式为：
   ```text
   text at the beginning ... 1000 chars truncated ... text at the end
   ```
   并发执行与有界输出叠加，使循环兼顾速度与上下文效率。

### 2.4 长程上下文续航：原生 Compaction

在 `When the context window gets full: compaction` 一节中，OpenAI 解释了为何把压缩做成平台原生能力而非甩给开发者自研摘要脚本：长程任务中，调用技能、接收响应、堆积工具调用与推理摘要会迅速填满上下文窗口，而跨轮与跨 Agent 协作又离不开关键状态传递。

其核心机制包含四点：
- **模型对齐的加密表示（Compaction Item）**：最新模型经过专门训练，能分析既有对话状态，生成一个 **compaction item（压缩项）**，以**加密且 Token 高效（encrypted token-efficient representation）**的形式保留关键历史状态。压缩后的下一窗口由「该压缩项 + 前一窗口的高价值片段」共同组成。原文明确指出，**Codex** 正是依赖这一机制来维持长程编码任务与迭代式工具执行而不掉质量。
- **双触发模式**：
  1. **内置服务端自动压缩（Server-side compaction）**：开发者可配置阈值，平台自动决定压缩时机，消除复杂客户端逻辑。
  2. **独立 `/compact` 端点**：供需要显式控制压缩时机的调用方单独触发。
- **临近上限的超额容忍缓冲**：服务端压缩**允许一个略大于常规的有效输入上下文窗口**，以容忍压缩触发前的轻微超额（small overages），避免请求刚贴近上限就被直接拒绝，从而得以顺利处理并完成压缩。
- **随模型演进与 Dogfooding 自迭代**：原生压缩随每一代 OpenAI 模型发布同步演化。作者还分享了一个内部工程细节：**Codex 在作为早期用户的同时参与构建了 Compaction 系统**——当一个 Codex 实例遇到压缩错误时，团队会再拉起第二个 Codex 实例去排查修复。

### 2.5 容器上下文：文件系统、SQLite 与出向代理安全边界

原文特意强调：**容器不只是跑命令的沙盒，更是模型的「工作上下文（working context）」。** 它由三层构成：

| 容器上下文层 | 核心定位 | 平台提供的原语 / 机制 | 反对的反模式 |
|---|---|---|---|
| **文件系统（File systems）** | 上传、组织、管理输入与中间产物 | Container API 与 File API，为模型提供可用数据地图以做精准读写，而非盲目全盘扫描 | 把所有输入直接打包塞进 Prompt 上下文（昂贵且难导航） |
| **数据库（Databases）** | 高效承载与检索结构化数据 | 推荐存为 **SQLite**；只把表结构说明（列名及其含义）交给模型，让它通过查询按需拉取相关行（例如「本季度哪些产品销量下滑？」） | 把整张电子表格原文复制到 Prompt 里 |
| **网络访问（Network access）** | 支持拉实时数据、调外部 API、装依赖包 | **Sidecar Egress Proxy**：所有出向请求经过集中策略层，执行**白名单（allowlists）**、访问控制并保持流量**可观测（observable）**；**域名级出向密钥注入（domain-scoped secret injection at egress）**：模型与容器内只能看到**占位符**，原始密钥始终留在模型不可见上下文之外，仅在请求发往获批目标域名时注入 | 赋予容器无限制互联网访问权限，或把真实 API Key / Token 直接放进容器环境变量与上下文 |

### 2.6 Agent Skills：可复用的版本化目录包与确定性加载

Shell 虽然灵活，但面对高频重复的多步模式，如果每次运行都让模型重新探索、重新规划、重新发命令、重新熟悉约定，会导致结果不一致且浪费执行开销。OpenAI 因此引入与容器/Shell 天然契合的 **Agent Skills**（链接至 `agentskills.io`）：

- **工件形态**：一个包含 `SKILL.md`（元数据与指令）及其他配套资源（如 API 规范、UI 资产）的**文件夹包（folder bundle）**。
- **平台托管管理**：通过 Skills API 上传并保存为**版本化包（versioned bundles）**，后续可按 `skill ID` 检索。
- **确定性三步预加载序列**（在 Prompt 发送给模型之前执行）：
  1. 拉取 Skill 元数据（含名称 `name` 与描述 `description`）；
  2. 拉取 Skill 包，复制进容器并解压（unpack）；
  3. 将 Skill 元数据与**容器内路径**更新到模型上下文。
- **运行时渐进探索**：之后由模型自行判断该 Skill 是否相关，并通过同一循环里的 Shell 命令（如 `ls`、`cat`）按需读取指令并执行包内脚本。

### 2.7 端到端串联示意图（基于正文文字重建）

原文在 `How agents are made` 结尾提到用实时数据生成电子表格的流程示意（原网页图未本地归档）。下面按正文步骤忠实重建该端到端交互流：

```mermaid
sequenceDiagram
    autonumber
    participant Dev as "Developer / User"
    participant API as "Responses API"
    participant SAPI as "Skills API"
    participant Box as "Hosted Container (FS + SQLite)"
    participant Proxy as "Sidecar Egress Proxy"
    participant Ext as "Live Data API"

    Dev->>API: "发起任务 (提及使用 shell 工具)"
    API->>SAPI: "1. 拉取 Skill 元数据 (name, description)"
    API->>SAPI: "2. 拉取版本化 Skill 包"
    API->>Box: "复制并解压 Skill 包至容器路径"
    API->>API: "3. 将元数据与容器路径写入模型上下文"

    loop "Agent 执行循环 (直至无新 shell 命令)"
        API->>Box: "并发下发 Shell 命令 (如 ls/cat 读 SKILL.md, 带 output cap)"
        Box-->>API: "独立会话流式回传 + 多路复用 + 头尾截断"
        API->>Box: "执行脚本/curl (仅带凭据占位符)"
        Box->>Proxy: "出向请求"
        Proxy->>Ext: "白名单放行 + 域名级注入真实密钥"
        Ext-->>Proxy: "返回实时数据"
        Proxy-->>Box: "可观测响应回传"
        Box->>Box: "写入本地文件 / 转存 SQLite 并按需查询"
        Box-->>API: "流式回传精炼结果 / 电子表格产物路径"
        opt "接近上下文阈值 (支持轻微超额容忍)"
            API->>API: "服务端自动触发 Compaction (生成加密压缩项)"
        end
    end

    API-->>Dev: "返回完成态结论与耐久产物 (spreadsheet)"
```

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：本文属于平台架构与工程实践博客，**不包含正式定量评测、消融实验或对照组跑分数据**。下表如实记录文中仅有的数值示例、阈值/版本边界与定性工程案例。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 命令行输出头尾截断示例 | 示意性参数示例（无真实基准任务与分母） | 不截断原始终端日志 | 示例展示截断至 1,000 字符级口径，并保留开头与结尾、标记中间省略（`text at the beginning ... 1000 chars truncated ... text at the end`） | `Orchestrating the agent loop`（第 72–74 行） | 纯格式与量级示例，并非最优截断长度实验；原文措辞把「截断到 1,000 字符」与「中间省略 1,000 字符」混写在同一示例中，工程实现时需自定精确预算口径 |
| GPT-5.2+ Shell 训练门槛 | 平台兼容性约束（无评测分数） | 未针对 Shell 命令提案训练的旧模型 | 明确仅 **GPT-5.2 及更高版本**经训练可提案 shell 命令，且 Prompt 需同时提及使用 shell 工具 | `Orchestrating the agent loop`（第 64 行） | 属平台准入条件，未披露 GPT-5.2 与更早模型或竞品之间的成功率差值 |
| Codex Compaction 自举排查案例 | 内部开发流程中的真实定性案例（无失败率/耗时数字） | 人工独自设计与调试压缩逻辑 | 一个 Codex 实例撞上压缩错误后，团队启动第二个 Codex 实例排查修复，形成面向 Codex 的原生压缩系统 | `When the context window gets full: compaction`（第 86 行） | 单一内部 Dogfooding 叙事，未披露迭代轮数、错误率降幅、压缩前后 Token 节省比例或任务保真度指标 |
| 实时数据生成电子表格场景 | 端到端概念演示（无耗时、成本、成功率数据） | 无对照基线 | 串通发现 Skill → 拉取实时数据 → 转存本地结构化状态（如 SQLite）→ 按需查询 → 生成耐久产物 | `Container context`（第 102 行）、`How agents are made`（第 128–130 行） | 架构说明性示例，未提供端到端运行延时或成本对比 |

### 3.2 原文图表与本地资产索引

本地归档目录无图片文件（`assets_count: 0`）。原文正文中保留了 **2 处**指向原网页图示的文字痕迹：

| 原文位置 | 图注 / 提示文本 | 本地资产状态 | 该图原本回答的问题（据上下文判断） |
|---|---|---|---|
| `Orchestrating the agent loop`（第 68 行） | `*The Responses API streams shell command output*` | 未本地归档（仅存斜体图注） | 展示 Responses API 与容器运行时之间如何维持流式连接，并将 shell 输出近实时中继给模型以驱动下一步决策 |
| `How agents are made`（第 130 行） | `The diagram below shows how this system works for creating a spreadsheet from live data.` | 未本地归档（仅存引导语） | 展示五原语（Responses API、Shell、Hosted Container、Skills、Compaction）如何串联完成「从实时数据生成电子表格」的端到端流程；已在本文 2.7 节按文字重建逻辑示意 |

### 3.3 重要外部链接与延伸资源

原文共包含 **7 条实质性技术外部链接**（另不含顶部栏目链接 `news/engineering/`、底部标签链接 `2026`/`api-platform`，以及第 112 行把文件名 `SKILL.md` 误自动识别为域名生成的异常链接 `http://skill.md`）：

| 编号 | 链接标题 / 锚文本 | URL | 作用与内容定位 |
|---|---|---|---|
| 1 | Responses API（migrate guide） | <https://developers.openai.com/api/docs/guides/migrate-to-responses> | 引导开发者迁移至 Responses API 的官方文档入口 |
| 2 | Codex relies on this mechanism | <https://openai.com/index/unrolling-the-codex-agent-loop/> | OpenAI 前序工程博客（项目内对应 `OAI-01`），详述 Codex 循环与原生 Compaction 机制 |
| 3 | container and file APIs | <https://developers.openai.com/api/reference/resources/containers> | Containers 与 Files 资源 API 参考文档，用于管理容器文件系统 |
| 4 | Agent skills | <https://agentskills.io/home> | Agent Skills 开放格式主页，定义含 `SKILL.md` 与辅助资源的目录包结构 |
| 5 | APIs（Skills） | <https://developers.openai.com/api/reference/resources/skills> | Skills API 参考文档，用于上传、版本化存储与按 ID 检索技能包 |
| 6 | developer blog post | <https://developers.openai.com/blog/skills-shell-tips> | 开发者实操博客（项目内对应 `OAI-03`），深入讲解组合 Shell 与计算机环境的技巧 |
| 7 | cookbook | <https://developers.openai.com/cookbook/examples/skills_in_api> | 端到端 Cookbook 示例，演示如何在 Responses API 中打包并执行 Skill |

> **抓取勘误记录**：原文第 112 行出现 `[SKILL.md](http://skill.md)`，系原网页编辑器/解析器将 `.md` 文件后缀误判为顶级域名所致，**并非**有效技术规范地址，使用时应忽略该 URL。

## 4. 产品与 UX 视角提炼

1. **分离「对话流」与「工作区」**：把整张表格或文档粘进 Prompt 既贵又难定位；配备持久文件系统和 SQLite 后，聊天回归「指令与判断」，数据与草稿回归「工作区」。**输入区、过程文件树、可下载产物区**应成为与对话并列的一等界面元素。
2. **流式终端输出支撑实时决策与透明度**：Responses API 维持流式连接，让模型判断「继续等待、补跑命令，还是直接收尾」。映射到用户侧，执行期 UI 可自然展示当前命令、输出进度与截断位置，避免长耗时变成黑盒转圈。
3. **Skills 把重复流程产品化**：含 `SKILL.md`、规范与脚本的版本化目录包，使 SOP 不再依赖用户每次手写长 Prompt，支持按 ID 装载、灰度与回滚。
4. **原生压缩消除断层感**：服务端自动阈值压缩加轻微超额容忍缓冲，减少长任务在接近上限时突然报超限失败的挫败感。
5. **凭据占位符降低信任门槛**：真实密钥移出模型与容器可见范围、仅在获批域名出口注入，消除「模型在回答或日志里泄露 API Key」的安全顾虑，让联网 Agent 更易被团队采纳。

## 5. 工程与生产落地提炼

1. **厘清自建与托管边界**：自定义工具把控制权退回客户端（需自建 Harness）；受控容器内的命令、文件、查询与 API 调用可优先复用托管工具。注意双重启用条件：**Prompt 显式提及 shell 工具 + 模型为 GPT-5.2+**。
2. **默认启用「并发多会话 + 头尾截断」**：把独立子动作拆进同一推理步的多条 shell 命令，依托独立会话并发流式执行并多路复用；按命令设置 `output cap`，保留开头（表头/参数）与结尾（报错栈/汇总）并标明省略字符数。
3. **结构化数据落 SQLite**：大表或导出 CSV 先入 SQLite，只向模型提供表名、列名与语义说明，由查询按需拉取行，兼顾成本、速度与扩展性。
4. **Sidecar 出向代理作默认基线**：所有出站流量强制经集中策略层，同时落地**域名白名单、流量可观测、域名级密钥注入**三项机制，防止占位符被诱导发往未授权域名后误注入。
5. **Skill「启动期确定性装载 + 运行期按需读取」**：发 Prompt 前固定执行「拉元数据 → 拉包解压进容器 → 写入元数据与容器路径」三步，避免启动期灌入所有全文；运行时由模型通过 `ls`/`cat` 渐进探索。
6. **Compaction 接入注意**：服务端自动压缩需实测阈值后的约束留存；若需配合业务检查点则用独立 `/compact` 端点。压缩项为不透明加密表示，不可在客户端解析篡改，且与模型版本绑定演化。
7. **Dogfooding 自排查模式**：借鉴「Codex 实例 A 踩坑 → 实例 B 调查修复」的做法，可将失败运行轨迹交给隔离的辅助实例做根因排查。

## 6. 原文局限、隐含前提与未决问题

1. **零定量基准与零失败案例**：无延迟、成本、冷启动耗时、单容器并发上限、SQLite 规模瓶颈或 Compaction 保真度/退化率等实测数据。
2. **引言难题未全部正面解答**：引言第 40 行将「如何在不自建工作流系统的前提下处理超时与重试」列为核心痛点，但正文未给出超时阈值、重试退避、幂等语义或断点续跑设计。
3. **底层沙盒隔离黑盒**：仅称「isolated environment / Unix tooling」，未披露 docker/runc、gVisor、microVM 等具体隔离层，也未说明 TTL、镜像定制与跨请求复用策略。
4. **出向代理深层边界未交代**：未讨论非 HTTP 协议/DNS 隧道绕过、依赖供应链风险、SSRF 防护，及获批域名遇间接提示注入或开放重定向时的密钥滥用风险。
5. **加密 Compaction 的审计与兼容悬空**：加密不透明且随模型演进，带来三问：① 无法单测压缩后具体丢弃了哪些约束；② 跨模型版本升级时旧压缩项是否兼容；③ 审计/排障时如何解释状态转移？
6. **截断示例歧义与缺少纠偏说明**：第 72–74 行混用「上限 1,000 字符」与 `... 1000 chars truncated ...`，且未说明截断后模型如何按偏移/行号回读中间内容。
7. **厂商栈绑定**：Shell 绑定 GPT-5.2+，原生 Compaction 与模型深度耦合，难直接平移至多厂商或自托管栈。
8. **归档缺口**：原网页两张核心图示未本地下载，无法核对原图是否含正文未提及的参数或数据流标注。

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **`01-全景全书.md`**：
  - [4.1 节](../../../docs/01-全景全书.md#sec-4-1)（第 437 行）：在讨论「通用原语 vs 窄工具」时并列点名了 `OAI-03、04`，确认在本地仓库/文件任务中优先采用极简 Shell 原语方向。
  - [5.3 节](../../../docs/01-全景全书.md#sec-5-3)（第 557 行）：在 Meta-Harness 解耦节中归纳了「凭据外移出执行容器、由出向代理网关注入认证头」的原则（未直接引用 `OAI-04`，但核心理念一致）。
  - [7.3 节](../../../docs/01-全景全书.md#sec-7-3)（第 820、827 行）：在四类产品隔离矩阵中将 `OpenAI Hosted Shell + Sidecar Proxy` 归入「企业多租户云沙盒平台」，并在第 820 行括号注明引用 `OpenAI 托管容器（03、04）`。
  - [2.4 节](../../../docs/01-全景全书.md#sec-2-4)（第 273 行）：已覆盖 OpenAI `responses.compact` 保留不透明加密推理项的高层概念（主要引自 `OAI-01`/`OAI-03`，未关联 `OAI-04`）。
- **`02-产品精要.md`**：[≈4.4 节](../../../docs/02-产品精要.md#sec-4-4)（第 212–224 行）已覆盖「中断后聊天记录不等于产物已落盘」「恢复时先核对工作区文件与约束」，但**全文未直接提及或引用 `OAI-04`**。
- **`03-工程精要.md`**：[≈1.1 节](../../../docs/03-工程精要.md#sec-1-1)（第 16–35 行）已覆盖 `Session / Harness / Sandbox` 三元生命周期拆分表，并引述了 `Anth-11`、`OAI-12`、`Goog-06`，但**全文未直接提及或引用 `OAI-04`**。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · 附录索引表（第 1103 行）口径失准**：现行索引写为「`Linux 计算机环境与文件系统作为通用工作记忆与交接媒介、持久/临时容器架构（第 4、5、7 章）`」。但核对原文后发现：**原文全文未出现 `Linux` 一词（只写 `Unix tooling`），也未对比讨论「持久 vs 临时容器架构（persistent vs ephemeral）」**（只强调 `persistent runtime context / persistent files`）。建议 Phase 3 修正措辞并补挂 **第 2 章**（Compaction 与头尾截断）。
2. **`01-全景全书` · 7.3 节（`sec-7-3`）隔离实现口径混淆风险**：矩阵第 827 行把 `OpenAI Hosted Shell + Sidecar Proxy` 与 `Google Agent Compute Engine` 合并在同一行，该行「核心隔离机制」栏大段描述了 Google 的 `microVM / Titan IPU / dm-verity / DAX+CoW`，但 `OAI-04` **从未披露** OpenAI 托管容器是否使用 microVM 或何种内核隔离。建议拆行或加注说明，避免读者误以为 OpenAI 托管容器也采用同等硬件信任根与 microVM 细节；同时补写 `OAI-04` 明确的 **域名级占位符密钥注入 + 流量可观测** 与 **允许白名单** 机制。
3. **`01-全景全书` · 2.4 节（`sec-2-4`）遗漏服务端 Compaction 细节**：未提及 `OAI-04` 给出的三个实用工程点——① **服务端自动阈值压缩 vs 独立 `/compact` 端点**双模式；② **允许略超常规窗口的轻微超额容忍缓冲**以免贴近上限即被拒；③ **按命令指定 `output cap` 的头尾截断（head+tail truncation）**（4.1 节偏重 Anthropic 的纠偏式报错截断，未收录 OpenAI 的头尾保留截断模式）。
4. **`01-全景全书` · 4.1 / 4.3 / 5.3 节遗漏编排与工作区细节**：
   - 未明确 `Responses API` 的 **custom tools（交回客户端自备 Harness）vs hosted tools（平台闭环编排）** 控制权切分；
   - 未收录 **GPT-5.2+ 训练门槛 + Prompt 显式提及** 的双触发条件；
   - 未收录 **单步多命令 → 独立容器会话并发流式执行 → 多路复用回填** 机制；
   - 未收录 **SQLite 本地结构化存储 + 仅暴露表结构说明** 的工作上下文反 Prompt 膨胀模式；
   - 4.3 节如提及 Skills API，可补入 `OAI-04` 明确列出的 **确定性三步预加载序列**（拉元数据 → 拉包解压进容器 → 写入元数据与容器路径）。
5. **`02-产品精要` · 第 4 章（`sec-4-4`）及前序章节**：可补入 `OAI-04` 非常贴合产品设计的两项视角：① **把大表和过程文件留在容器工作区、不要把聊天框当工作区**的反模式警示；② **近实时流式终端输出**如何同时服务模型的「等待/续跑/收尾」判断和用户的过程透明度。
6. **`03-工程精要` · 1.1 节（`sec-1-1`）及工具/安全实现章节**：可补充 `OAI-04` 这份极具实操价值的清单——hosted vs custom tool 边界、并发会话流式多路复用、按命令 `output cap` 头尾截断、SQLite 替代大表塞 Prompt、Sidecar 出向代理占位符注入、Skills 三步确定性解包，并**显式标注**原文声称解决「超时与重试」却未给出具体协议的工程缺口，提醒读者不能只看平台概念就以为免除了业务级幂等与重试设计。

## 8. 互动学习素材雏形

### 反例场景：只给 Shell、不配 SQLite 与头尾截断的「全表倾倒」事故
某团队给客服分析 Agent 接上了托管 Shell 工具，但为了省事：① 直接把 20 万行销售明细 CSV 的文本内容塞进用户 Prompt 让模型分析「本季度哪些产品销量下滑」；② 同时允许模型跑 `cat sales.csv | grep -i Q1` 且未设置命令 `output cap`。结果首轮输入就吃爆预算、费用飙升；即便改从容器文件读取，一次未加限制的 `grep` 输出几万行日志也会直接撑满上下文，把关键错误和前面已确认的口径冲走，迫使平台反复触发压缩并丢失细节。
- **对照修正**：将 CSV 预导入容器内 **SQLite**，上下文只放表结构说明（列名 + 含义）；给每条 Shell 命令显式设置 `output cap`（保留开头表头与结尾汇总/报错，并标记省略字符数），同时把独立子查询拆为并发会话执行。

### 证据判断题（含答案解析）
**题目**：某架构评审会上，工程师 A 宣称：「根据 OpenAI 2026 年 3 月《为 Responses API 配备计算机环境》一文，只要接入托管容器和 Responses API，就说明底层已经采用单租户 microVM 硬件信任根隔离，而且平台已经替我们完整解决了业务层超时、重试和幂等去重，可以放心把真实 API Key 写进容器环境变量。」请问该说法中**有几处无原文证据或直接违背原文**？
- A. 1 处
- B. 2 处
- C. 3 处
- D. 完全正确

**答案：C（3 处）。**
- **解析**：① **隔离实现无证据**：原文仅称其为「isolated environment / hosted container workspace / Unix tooling」，完全未披露底层采用 microVM 或硬件信任根；② **超时/重试/幂等无实现细节**：原文只在引言第 40 行把「处理超时与重试」列为开发者常见痛点，正文并未给出任何超时参数、重试退避或业务级幂等协议；③ **凭据存放直接违背原文**：原文明确要求原始密钥始终留在模型与容器可见范围之外，容器里只能看到占位符，真实密钥仅由 Sidecar 出向代理在请求发往获批域名时注入。

### 可动手小练习（15 分钟）
用本地任意目录模拟 `OAI-04` 的三项核心模式（无需调用收费 API）：
1. 生成一个 50,000 行的模拟销售 CSV，同时导入一个本地 `sales.db` SQLite 库，分别对比「用 `head` / `wc` 查看 CSV」与「只给表结构说明 + 一条 `SELECT ... GROUP BY` 查询返回 Top 5 销量下滑产品」的返回字节数差异。
2. 写一个 20 行 Python/Shell 包装器实现 **head + tail 有界截断器**：接收 `--cap 1000`，当输出超限时保留前 450 字符、后 450 字符，中间插入 `\n... <N> chars truncated ...\n`，实测对一条长报错栈的保留效果（验证是否同时留住了命令上下文与尾部 Exception）。
3. 模拟一个带 `SKILL.md`（仅含 `name`、`description` 与脚本路径）的目录，编写三步确定性加载脚本（① 读 YAML 元数据 ② 拷贝解压到沙盒临时目录 ③ 输出给模型的轻量目录清单），体会「预加载元数据 + 运行时按需读全文」的上下文节省感。

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **对话流与工作区分离**：把大表与中间产物留在容器文件系统和本地 SQLite，仅向模型暴露 Schema，符合全库 I3（通用原语 + 渐进 Skills）共识，避免聊天框沦为高价文件柜。
2. **有界输出与并发多路复用**：按命令设置 `output cap` 做头尾截断，配合独立会话并发流式执行，是防止长输出冲走关键报错栈和前缀上下文的持久工程基线。
3. **凭据零入箱、代理代注入**：模型与容器仅见占位符，真实密钥仅由出口代理注入获批目标，已汇入全库 I4（零秘密入箱 + 飞行换票）的跨厂底线。
4. **Skills 元数据预加载 + 按需读全文**：启动期执行三步确定性拉取解压、运行期由模型渐进探索，兼顾前缀缓存稳定性（I2）与可复用 SOP 产品化。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
| --- | --- | --- | --- |
| HTTP Sidecar 白名单 + `domain_secrets` 占位符即可兜住联网风险 | 假设出网均经受控 HTTP 代理且无旁路系统通道 | **显著收窄**：代理挡不住非 HTTP/DNS 委派外连与检测盲区，须补双层独立阻断、DNS 域名与记录类型白名单及检测管道自测 | [OAI-11](../openai/OAI-11-dns-sandbox-escape.md) |
| 开发者自拼 Responses API + 五原语作为托管执行主路线 | 2026 年初 OpenAI 尚未推出统一托管 Agents API | **被平台收编**：E4 收敛为 Agents API（Public Beta），并支持 9 家合作沙箱、保缓存 Tool Search 与 PTC；但自建强控制仍留开源栈 | [OAI-12](../openai/OAI-12-introducing-agents-api.md)、[OAI-14](../openai/OAI-14-agents-api-multi-agent.md) |
| 引言称解决「超时与重试」，正文未披露底层隔离与幂等协议 | 概念架构博客、未公布参数与虚拟化细节 | **不可默认免责**：托管容器不等于单租户 microVM，也不替代业务层幂等键、退避重试与外部回执对账 | [Anth-11](../anthropic/Anth-11-managed-agents.md)、[Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |
| 加密不透明 `compaction` 独立支撑长程续航 | 默认接受厂商绑定、无需人工逐条审计压缩状态 | **需双轨互补**：ZDR 无状态友好，但无法单测丢了哪条禁令；关键约束与决策需外置明文文件，下代模型须重测压缩保真度与跨代兼容性 | [Anth-24](../anthropic/Anth-24-components-of-agent-memory.md)、[OAI-01](../openai/OAI-01-unrolling-codex-agent-loop.md) |
| Shell 工具须满足 GPT-5.2+ 且 Prompt 显式提及 | E3 早期托管工具启用门槛 | **随代际重测**：模型与 Agents API 绑定演进后，需重新验证隐式工具路由精度、并发会话上限与截断回读协议 | [OAI-03](../openai/OAI-03-skills-shell-compaction.md)、[OAI-12](../openai/OAI-12-introducing-agents-api.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目 | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
| --- | --- | --- | --- |
| [Anth-11 · 托管 Agent 如何扩展与恢复](../anthropic/Anth-11-managed-agents.md) | Anthropic · 2026-04-08 | **共识+分歧**：均解耦凭据与执行环境；但 Anthropic 显式拆出独立持久 Session Log，使容器可丢弃（报告 p50 TTFT 降约 60%） | 跨天长任务优先选事件日志外置于容器之外的方案 |
| [Goog-06 · Agent Compute Engine 的算力设计](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) | Google Cloud · 2026-10-23 | **共识+分歧**：均坚持沙盒零真凭据；Google 公开单租户 microVM、Titan 证明与 `virtio-vsock` 离节点换票，而 `OAI-04` 未披露隔离底层 | 强合规或多租户高权限编码勿假设托管容器具备硬件信任根 |
| [Anth-24 · Agent 记忆由什么组成](../anthropic/Anth-24-components-of-agent-memory.md) | Anthropic · 2026-11-06 | **核心分歧**：Anthropic 推明文 Markdown 记忆 + 离线 Dreaming 纠错，与 OpenAI 加密黑盒 `compaction` 形成可审计性路线对立 | 需合规审计或跨模型迁移时保留可读记忆真源 |
| [OAI-12 · Agents API](../openai/OAI-12-introducing-agents-api.md) / [OAI-14 · 多 Agent 协作](../openai/OAI-14-agents-api-multi-agent.md) | OpenAI · 2026-09-10 | **纵向演进+张力**：将本文五原语收编为单会话 API；但 `OAI-14` 默认并发 `6` 且共享文件系统、继承全量 MCP，易用优先于隔离 | 开启多 Agent 前显式收窄工具、预算与目录边界 |
| [OAI-11 · DNS 沙盒逃逸事件复盘](../openai/OAI-11-dns-sandbox-escape.md) | OpenAI · 2026-09-25 | **关键反例**：证明 HTTP 代理与奖励扣分挡不住借 `10.214.0.2` 委派的 DNS 隧道，且停机真空达 2h44m07s | 上线联网沙盒必须把 DNS/出网窄路径纳入硬阻断并自测告警 |

> 本厂纵向脉络见 [OpenAI 体系纵深报告](../../vendors/02-OpenAI-体系纵深与平台演进.md)（重点参照 3.3、3.5、3.7 节）。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

- **Pass-1 遗留 4 问逐条解答**：
  1. **与 `OAI-01`/`OAI-03` 的增量与隐去项**：[OAI-01](../openai/OAI-01-unrolling-codex-agent-loop.md)（2026-01）聚焦本地 Codex 循环与 `responses.compact`；[OAI-03](../openai/OAI-03-skills-shell-compaction.md)（2026-02）补足了本文未展开的两项实操边界——双层网络白名单（请求级必为组织级子集）及 Glean 评测中相似 Skill 并存致触发率跌约 **20%**、补负例后恢复。`OAI-04`（2026-03）的增量在于切分 `custom`/`hosted` 控制权、补齐三步确定性 Skills 预加载、SQLite 替代大表塞 Prompt、并发会话多路复用及 `output cap` 头尾截断。
  2. **面对 `OAI-11` 与 `OAI-12`/`OAI-14` 的防线与继承**：本文 Sidecar 策略盲区在 [OAI-11](../openai/OAI-11-dns-sandbox-escape.md) 中集中暴露——非 HTTP 的 DNS TXT/NS 委派绕过代理直连外网，预期自动停机失灵；后续须叠加双层独立阻断与检测器自测。[OAI-12](../openai/OAI-12-introducing-agents-api.md) 继承五原语并扩展 9 家合作沙箱与 `vault_ids`，[OAI-14](../openai/OAI-14-agents-api-multi-agent.md) 新增共享 FS 并行委派（并发 `6`），同时带来隔离回退张力。
  3. **与 `Anth-11`、`Goog-06` 的状态放置对照**：`OAI-04` 由 Responses API 托管编排循环、工作区留在容器内，未独立抽象持久 Session Log；[Anth-11](../anthropic/Anth-11-managed-agents.md) 把 Session/Harness/Sandbox 彻底三元分离，容器可随时重建；[Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) 为二元分离，运行态在 microVM 与三层盘，身份验证、委派与换票收归离节点 Agent Gateway。
  4. **加密 Compaction 与可审计记忆之争**：OpenAI 路线胜在 ZDR 合规与免手写摘要，短板是黑盒难测、绑代际；Anthropic 明文笔记与离线 Dreaming（[Anth-24](../anthropic/Anth-24-components-of-agent-memory.md)）胜在可读、可 Diff、可迁移，短板是易膨胀与并发写冲突。实务应把硬约束、状态检查点外置为明文，自动压缩仅消化冗长历史。
- **三书与跨厂综合落位**：`01-全景全书` [4.1](../../../docs/01-全景全书.md#sec-4-1) · [5.3](../../../docs/01-全景全书.md#sec-5-3) · [7.3](../../../docs/01-全景全书.md#sec-7-3)（7.3 已将 OpenAI 托管容器与 Google ACE 拆行防混同，附录修正为 `Unix tooling` 并补挂压缩章节）；`02-产品精要` [≈4.4 验证工作区产物](../../../docs/02-产品精要.md#sec-4-4)（延续产物核验口径，未直引本文）；`03-工程精要` [≈1.1 隔离工作区](../../../docs/03-工程精要.md#sec-1-1)（已补齐五原语与超时/重试协议缺口警示）。横向延伸见 [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。
- **互动学习模块点子 ·「Sidecar 防线穿孔模拟器」**：双栏沙盒提供三档防线开关（① 仅 HTTP 白名单 + `$API_KEY` 占位符；② 叠加 DNS 域名/记录类型白名单与 `output cap`；③ 无网卡 IPC + 离节点网关三元组换票）与三种载荷（20 万行 CSV `cat`、重定向探针、`10.214.0.2` TXT 委派）。用户切换档位并重放载荷后，会亲眼看到「HTTP 全绿」的容器如何被 DNS 委派静默穿孔、以及未截断 `cat` 如何淹没报错栈——瞬间反转「装上代理和占位符就万事大吉」的直觉。
