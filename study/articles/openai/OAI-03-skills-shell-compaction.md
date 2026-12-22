---
id: "OAI-03"
vendor: "OpenAI"
title_zh: "用 Shell、Skills 和上下文压缩完成长任务"
title_en: "Shell + Skills + Compaction: Tips for long-running agents that do real work"
published_at: "2026-02-11"
era: "E3 (2026.02–2026.06)"
kind: "engineering"
domains:
  - "D2-循环与上下文工程"
  - "D4-工具与技能接口"
  - "D5-长程框架与运行时"
  - "D7-安全沙盒与授权遏制"
official_url: "https://developers.openai.com/blog/skills-shell-tips"
raw_path: "raw/openai/oai-03-skills-shell-compaction.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# OAI-03 · 用 Shell、Skills 和上下文压缩完成长任务

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 用 Shell、Skills 和上下文压缩完成长任务 |
| 英文原题 | Shell + Skills + Compaction: Tips for long-running agents that do real work |
| 厂商 | OpenAI |
| 发布日期与代际 | 2026-02-11 · E3 (2026.02–2026.06) |
| 资料类型 | `engineering`（官方工程博客与最佳实践指南） |
| 架构域 | `D2-循环与上下文工程`、`D4-工具与技能接口`、`D5-长程框架与运行时`、`D7-安全沙盒与授权遏制` |
| 官方原文外链 | [developers.openai.com/blog/skills-shell-tips](https://developers.openai.com/blog/skills-shell-tips) |
| 本地原文链接 | [原文](../../../raw/openai/oai-03-skills-shell-compaction.md)（采集日期 2026-12-19，完整度 `full`） |
| 本地附件/图表 | 无本地图片附件（`assets_count: 0`；原文为纯文本工程博客，无插图或代码块） |
| 现行三书映射 | [01-全景全书](../../../docs/01-全景全书.md) §2.4、§4.1、§4.3、§7.3（另有 §0.3、§2.5、§10.1、§10.2 提及）；[02-产品精要](../../../docs/02-产品精要.md) ≈§10.2（正文未点名引用）；[03-工程精要](../../../docs/03-工程精要.md) §3.3 |

---

## 1. 30 秒导读与问题语境

**核心论点**：OpenAI 认为 AI 应用正从单轮问答助手（single-turn assistants）转向能够处理真实知识工作的长程智能体（long-running agents）——包括读取大型数据集、更新文件与编写应用。为了让长程任务在工程上切实可用，单靠把指令堆成一份脆弱的系统提示词超长文档（brittle megadoc / prompt spaghetti）已难以为继，必须将能力拆解为**三大互补的 Agent 原语（agentic primitives）**：**Skills（按需加载的流程与剧本）**、**升级版 Shell 工具（托管或本地的真实终端执行环境）**、以及**服务端上下文压缩（Server-side compaction）**。

**问题语境与写作定位**：这篇文章发表于 2026 年 2 月 11 日，是 OpenAI 配合发布上述三项新原语（面向 Responses API 与 Agents SDK）的实战补充说明。作者明确说明，官方文档与 API 参考已经逐项解释了单个功能本身；本文聚焦于 OpenAI 内部（如构建 Codex 与内部 Agent）以及早期 Skills 客户 **Glean** 在生产实践中踩过坑、最容易被忽视的 **10 条非显而易见技巧（Tips and tricks）** 与 **3 种组合构建模式（Three build patterns）**。

**一句话要点**：**用 Skill 编码「怎么做」（流程、模板、护栏），用 Shell 执行「动手做」（装依赖、跑脚本、写产物），用 Compaction 维系「持续做」（自动续接上下文），同时用双层网络白名单与 Sidecar 凭据注入锁住「安全做」的边界。**

---

## 2. 原文核心架构与机制拆解

### 2.1 三大原语心智模型与职责正交

原文将长程智能体的运行时拆分为三个互不替代、正交协作的模块：

1. **Skills（「Procedures」——按需加载的流程剧本）**
   - **载体形态**：一个包含多份文件的目录包（bundle of files），以 `SKILL.md` 清单文件（含 frontmatter 与正文指令）为入口，对齐 Agent Skills 开放标准（open standard）。可挂载进容器，具备可复用、可版本化（reusable, versioned）特性。
   - **暴露与按需加载机制**：当 Skills 可用时，平台先向模型暴露每个 Skill 的三项元数据——`name`、`description`、`path`。模型依据这组元数据自行决定是否调用该 Skill；只有判定命中时，才去读取 `SKILL.md` 获取完整工作流。
   - **核心价值**：把稳定的操作规程、模板与范例从系统提示词里剥离出来，消灭「提示词面条代码（prompt spaghetti）」。

2. **Shell 工具（「Execution」——真实终端执行环境）**
   - **双执行模式**：
     - **托管容器（Hosted containers）**：由 OpenAI 托管的容器环境，配备**受控互联网访问（controlled internet access）**，通过 Responses API 运行，天然支持有状态工作、工具调用、多轮续接与产物管理。
     - **本地 Shell 运行时（Local shell runtime）**：开发者在自有机器上自行执行 `shell_call`，并将 `shell_call_output` 返回给模型；工具语义与托管模式保持一致。若使用 Agents SDK，还可插入自定义 shell 执行器（custom shell executor）。
   - **核心价值**：提供完整终端环境，允许 Agent 安装依赖、运行脚本、处理数据并把真实报告与产物写入磁盘。

3. **Compaction（「Continuity」——延续长程运行的压缩机制）**
   - **问题动机**：随着工作流拉长，会话不可避免会撞上上下文窗口上限。Compaction 在不进行手工上下文手术（manual context surgery）的前提下自动管理窗口并压缩对话历史，使同一条工作流可以不断线地继续执行。
   - **Responses API 提供的两种压缩方式**：
     - **服务端压缩（Server-side compaction，新增）**：当上下文越过阈值时，压缩在流内自动触发（automatically in-stream），无需开发者另行发起一次独立的压缩请求。
     - **独立压缩端点（Standalone compact endpoint）**：调用 `/responses/compact`，供开发者在需要**显式控制压缩触发时机**时使用。

### 2.2 核心运行时架构与双层安全边界（Mermaid）

```mermaid
flowchart TD
    subgraph Client["开发与调用层 (Responses API / Agents SDK)"]
        Req["任务请求 + previous_response_id<br/>+ 可选显式指令: Use the skill_name skill"]
        Policy["请求级 network_policy<br/>(必须是组织白名单的子集)"]
        CompactEP["独立压缩端点<br/>/responses/compact (可选显式控制)"]
    end

    subgraph Runtime["平台编排与上下文层"]
        Meta["Skill 元数据索引<br/>(name / description / path)"]
        Compaction["Server-side Compaction<br/>(超阈值流内自动压缩)"]
        Model["推理模型<br/>(路由判定 + 任务规划)"]
    end

    subgraph Sandbox["执行层 (Hosted Container 或 Local Shell)"]
        SkillPkg["挂载的 Skill 包<br/>SKILL.md + 模板/范例/脚本"]
        Shell["Shell 工具执行器<br/>(Hosted / Local shell_call)"]
        MntData["/mnt/data<br/>标准产物交接边界"]
        Placeholders["占位符凭据<br/>(如 $API_KEY, 模型不可见明文)"]
    end

    subgraph NetBoundary["双层网络与凭据注入边界"]
        OrgAllow["组织级 Allowlist<br/>(管理员配置最大允许域)"]
        Sidecar["Sidecar 代理<br/>domain_secrets 运行时注入"]
        ExtAPI["受信任外部 API / 数据源"]
    end

    Req --> Runtime
    Meta --> Model
    Model -->|"命中路由或显式指定"| SkillPkg
    Model -->|"执行命令 / shell_call"| Shell
    Shell <-->|"tools write to disk / models reason over disk"| MntData
    Shell -->|"发起受控出向请求 (含占位符)"| Placeholders
    Placeholders --> Sidecar
    Policy --> Sidecar
    OrgAllow --> Sidecar
    Sidecar -->|"校验通过则注入真凭据; 超界则报错"| ExtAPI
    Runtime --> Compaction
    Compaction -.->|"长程续接"| Model
    CompactEP -.->|"显式触发"| Runtime
    MntData -->|"developers retrieve from disk"| Client
```

### 2.3 原文 10 条实战技巧结构化拆解

原文按「Skill 路由 → 上下文与连续性 → 安全遏制 → 产物与环境移植」四个层面组织了 10 条具体做法：

| 编号 | 技巧主题 | 核心机制 / 接口契约 | 解决的失效模式 |
|---|---|---|---|
| **Tip 1** | 把 Skill 描述写成路由逻辑（而非营销文案） | 在 `description` 中直接写清具体边界：`Use when`（何时用）、`don't use when`（何时不用）、涉及的输入/工具与期望产物/成功标准 | 描述空泛导致模型决策边界模糊 |
| **Tip 2** | 添加负例与边界案例减少误触发 | 显式列出「不要在以下情况调用此 Skill……」及替代做法；尤其适用于多个外观相近的 Skill 并存时 | **引入 Skills 反而拉低原本的正确触发率**（Glean 目标评测下降约 20%） |
| **Tip 3** | 把模板与范例内嵌进 Skill | 将结构化报告、升级分诊摘要、客户计划、数据分析文档的模板与范例放入 Skill 目录 | 塞进系统提示词造成无关查询的 Token 膨胀；内嵌后未触发时「基本免费（basically free）」 |
| **Tip 4** | 从一开始就按长程运行设计（容器复用 + 压缩） | 跨步骤**复用同一容器**（保留依赖、缓存文件、中间产物）+ 传递 `previous_response_id` 续接同一线程 + 把 **Compaction 当默认长程原语而非应急兜底** | 长任务当作一次性 prompt 执行导致的重启行为与线程断裂 |
| **Tip 5** | 需要确定性时，显式告诉模型使用哪个 Skill | 生产工作流有明确契约时，直接写 `Use the <skill name> skill.` | 模糊路由（fuzzy routing）带来的不确定性；一句话把它变成显式契约 |
| **Tip 6** | 把「Skills + 联网」视为高风险组合 | 默认安全姿态：**Skills 允许、Shell 允许、Network 仅按请求启用最小白名单**；假定工具输出不可信；面向消费者且用户预期强确认控制的流程避免开放互联网 + 强规程组合 | 数据外泄（data exfiltration）高风险路径 |
| **Tip 7** | 以 `/mnt/data` 作为产物交接边界 | 报告、清洗后数据集、完成表格等统一写入 `/mnt/data`；心智模型：**工具写磁盘，模型基于磁盘推理，开发者从磁盘取回** | 产物散落各处、难以审阅或跨步骤传递 |
| **Tip 8** | 理解双层网络白名单机制 | **组织级 Allowlist**（管理员配置最大可信目标集合）+ **请求级 `network_policy`**（必须是组织级子集，仅放行单次任务所需域）。若请求包含组织白名单之外的域名，**直接报错（will error）** | 单层配置导致权限过大或单任务越界访问 |
| **Tip 9** | 用 `domain_secrets` 处理鉴权调用 | 运行时模型与容器内仅看到占位符（如 `$API_KEY`），由 **Sidecar 代理**仅向已批准的目标域名注入真实凭据 | 原始密钥暴露给模型上下文或泄露到日志/输出中 |
| **Tip 10** | 云端与本地使用同一套 API | 同一套 Skill 可在 Hosted Shell 与 Local Shell 间无缝复用；Local 模式由调用方执行 `shell_call` 并回传 `shell_call_output`；Agents SDK 可插拔自定义执行器 | 早期调试受阻于云端隔离，或迁移上云时需重写工作流 |

> **开发闭环（Tip 10 的推荐路径）**：`1. Start local`（快速迭代、接入内部工具、便于调试）→ `2. Move to hosted containers`（追求可复现性、隔离性与部署一致性）→ `3. Keep skills the same`（执行环境迁移，工作流契约保持稳定）。

### 2.4 三种组合构建模式（Three Build Patterns）

原文给出从简单到进阶的三种落地形态，呈现清晰的演进阶梯：

1. **Pattern A：Install → fetch → write artifact（安装 → 拉取 → 写产物）**
   - 最小可行形态：Agent 在托管 Shell 中安装少量库 → 抓取或调用 API → 将报告写入 `/mnt/data/report.md`。
   - **架构意义**：在产物边界上制造出干净的审阅面（clean review boundary）——应用可以向用户展示产物、记录日志、做 diff，或将其传给下一步骤。

2. **Pattern B：Skills + shell for repeatable workflows（用 Skill + Shell 固化可重复工作流）**
   - 痛点起点：跑通一两个 Shell 工作流后，一旦 Prompt 发生漂移（prompts drift），可靠性就会下滑。
   - 稳固三步结构：① 将步骤、护栏与模板编码进 Skill；② 将 Skill 挂载进 Shell 环境；③ 让 Agent 按 Skill 确定性地生成产物。
   - 典型场景：电子表格分析/编辑、数据集清洗 + 摘要生成、面向周期性业务流程的标准化报告生成。

3. **Pattern C（进阶）：Skills as enterprise workflow carriers（将 Skill 作为企业工作流载体 / 活 SOP）**
   - 关键洞察：在「单工具调用（single tool invocation）」与「多工具编排（multi-tool orchestration）」之间的缝隙里，早期实践常出现准确率滑坡。Skills 通过让工具推理变得更具程序性（procedural），在不膨胀系统提示词的前提下弥合了这道缝隙。
   - **Glean 生产案例**：面向 Salesforce 的 Skill 将评测准确率从 **73% 提升至 85%**，同时将**首字延迟（TTFT）降低 18.1%**；配套做法涵盖严谨的路由描述、负例与 Skill 内嵌模板/范例。此外，Glean 还用 Skills 承载客户计划（account planning）、升级分诊（escalation triage）与品牌一致内容生成（brand-aligned content generation）等重复性企业任务。
   - **演进形态**：Skills 成为组织内「活的标准作业程序（living SOPs）」——随组织演进而更新，并由 Agent 一致地执行。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：`OAI-03` 是一篇**官方工程经验指南**，并非带完整对照实验设计与显著性检验的基准论文。原文没有发布 OpenAI 内部的定量评测表格或样本量，仅披露了两处来自早期客户 **Glean** 的生产/评测数据，以及若干定性工程证据。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| **Glean：Skill 路由触发率变化** | 定向评测（targeted evals）中的 Skill 路由触发表现；原文**未披露**测试样本量、基线绝对值及「20%」是相对降幅还是百分点 | 引入 Skills 前（原文未写明具体数值） | 加入 Skills 后触发率（triggering）初始下降约 **20%**；在描述中补入负例与边界案例后恢复（recovered，未给恢复后精确数值） | Tip 2（原文约 L87–L91） | 该数字描述的是**引入新路由层时正确触发率受损的风险**，不能解读为「负例能稳定消除 20% 误触发」；缺乏基线与样本量，不可直接换算其他业务 |
| **Glean：Salesforce 企业级 Skill** | 面向 Salesforce 的多工具编排评测；原文**未披露**评测集规模、具体任务构成及 TTFT 测量口径 | 未使用该 Salesforce Skill 前（准确率 73%） | 评测准确率 **73% → 85%**（绝对 +12 个百分点）；**TTFT 降低 18.1%** | Pattern C（原文约 L219–L223） | 属于单一客户特定业务（Salesforce）的综合改造收益（同时叠加了路由、负例与内嵌模板/范例），无法把收益单独归因于某一项技巧，亦未说明是否含模型升级变量 |
| **Glean：模板与范例内嵌进 Skill** | 生产环境知识工作输出（无量化数字） | 模板堆砌于系统提示词 | 定性报告称该模式带来生产中「最大的一批质量与延迟收益（some of their biggest quality and latency gains）」 | Tip 3（原文约 L102–L109） | 纯定性客户反馈，无 Token 节省率或延迟毫秒数对照 |
| **网络白名单越界行为（工程契约）** | 请求级 `network_policy` 含组织级 Allowlist 之外的域名 | 组织管理员预先配置的 Allowlist | 请求**报错（will error）**，无法绕过组织级上限 | Tip 8（原文约 L149–L161） | 属平台接口强制契约，并非统计实验 |

### 3.2 原文图表与本地资产索引

| 编号 | 资产类型 | 位置 / 引用 | 回答什么问题 |
|---|---|---|---|
| 无本地图片附件 | — | 本地归档 [oai-03-skills-shell-compaction.md](../../../raw/openai/oai-03-skills-shell-compaction.md)（`assets_count: 0`） | 原文为纯 Markdown 结构化工程博客，无内嵌截图、架构图或数据表格；第 2.2 节 Mermaid 架构图由本精读稿基于原文文本契约忠实绘制。 |

### 3.3 重要外部链接与延伸资源

| 资源名称 | URL | 原文出现位置与作用 |
|---|---|---|
| **Skills 官方指南** | `https://developers.openai.com/api/docs/guides/tools-skills` | 开篇与文末；介绍可复用、版本化的 Skill 目录包挂载与调用 API |
| **Shell 工具官方指南** | `https://developers.openai.com/api/docs/guides/tools-shell` | 开篇与文末；介绍 OpenAI 托管容器与本地 Shell 执行模式 API |
| **Context Management / Compaction 官方指南** | `https://developers.openai.com/api/docs/guides/context-management` | 开篇与文末；介绍流内服务端压缩与 `/responses/compact` 用法 |
| Agent Skills 开放标准 | 原文未附 URL | 开篇提及 Skills 对齐 Agent Skills open standard |
| Responses API / Agents SDK | 原文未附 URL | 贯穿全文；提供 `previous_response_id`、有状态续接与自定义 Shell 执行器接口 |
| Glean 生产实践 | 原文未附 URL | Tip 2、Tip 3、Pattern C；作为早期客户案例引用 |

---

## 4. 产品与 UX 视角提炼

1. **把「审阅边界」设计成文件产物，而不是埋在聊天流里**
   Pattern A 强调让 Agent 把结果写到 `/mnt/data/report.md` 这类确定路径上——它带来的不仅是工程解耦，更是极佳的产品体验：应用界面可以直接渲染预览产物、记录版本、生成 diff 或作为下一步输入，而不必让用户从数十轮工具调用日志里翻找最终交付物。

2. **默认自治与强确定性之间的交互杠杆**
   产品既可以允许模型根据 `name` / `description` 自动选择 Skill（适合开放式问答与多技能助手），也可以在有严格业务契约的流程里直接向用户或后台模板提供显式触发入口（相当于 `Use the <skill name> skill.`）。把「模糊路由」切换为「显式契约」是产品侧成本最低的可靠性开关。

3. **面向消费者的安全预期不可照搬企业后台姿态**
   Tip 6 明确划出一条产品边界：在消费者端流程（consumer-facing flows）中，当用户预期自己拥有强确认控制权时，**避免把开放互联网访问与强力执行规程（powerful procedures）叠加在一起**。产品安全不仅在于技术隔离，还在于符合用户对确认与控制的心智预期。

4. **企业知识工作的「活 SOP」产品隐喻**
   Pattern C 将 Skill 定位为「living SOPs」——业务专家维护的客户计划、升级分诊、品牌合规模板不再是锁死在工程师代码里的系统提示词，而是随组织演进更新的独立资产包。这暗示产品形态应支持非算法角色版本化地审阅、测试与更新 Skill 而不破坏主循环稳定性。

---

## 5. 工程与生产落地提炼

1. **Skill 编写自检清单（可直接落地到 `SKILL.md`）**
   - `description` 拒绝营销形容词，改为结构化 `Use when` / `Don't use when` 路由规则，写明输入、涉及工具、期望产物与成功标准。
   - 当同类工具/Skill 超过 2 个时，**强制补写负例（negative examples）与替代路径**（明确指向该改调哪个能力），防止互相抢占导致正确触发率骤降。
   - 所有结构化输出模板与 worked examples 放进 Skill 包内部，不要塞进全局 System Prompt。
   - 存在强契约的批处理或流水线任务，直接通过上层编排代码注入 `Use the <skill name> skill.`。

2. **长程会话运行时配置契约**
   - **容器复用**：跨步骤复用同一容器，保留已装依赖、缓存文件与中间状态，避免重复冷启动与重新安装。
   - **线程续接**：显式传递 `previous_response_id`，维持多轮推理连续性。
   - **压缩策略**：默认启用 **server-side compaction**（超阈值流内自动触发）防止撞顶；若业务有明确阶段边界（如每完成一个子任务后需保留特定状态或做快照审计），改用独立的 `/responses/compact` 端点显式控时。
   - **产物交接约定**：统一规定读写契约走 `/mnt/data`，贯彻 `tools write to disk, models reason over disk, developers retrieve from disk`。

3. **默认安全基线与密钥零入模架构**
   - **默认姿态**：`Skills: allowed` + `Shell: allowed` + `Network: minimal allowlist per request`。
   - **双层白名单运维**：管理员把组织级 Allowlist 维持在「小而稳」的可信集合；应用代码按每次请求把 `network_policy` 压到「完成这一个任务必需的最小子集」。同时假设一切工具输出皆不可信（untrusted）。
   - **凭据隔离**：鉴权 API 一律走 `domain_secrets`，容器与模型仅见 `$API_KEY` 等占位符，由 Sidecar 代理仅对获批目标域名完成注入。

4. **本地 → 云端的渐进迁移工程路径**
   - 开发调试阶段先用 Local Shell 模式（自行执行 `shell_call` 回传 `shell_call_output`），快速接入内部工具并便于断点排障。
   - 进入测试与生产阶段切换到 OpenAI Hosted Container，获取环境一致性、隔离性与可复现性。
   - 全程保持 **Skills 资产包零改动复用**（以及 Agents SDK 自定义执行器可插拔接口），实现「一次编写，随处运行（Build once, run anywhere）」。

---

## 6. 原文局限、隐含前提与未决问题

1. **量化证据高度依赖单一早期客户，缺少可复现评测细节**
   全文只有两组量化数字（触发率下降约 20%、Salesforce Skill 73%→85% 与 TTFT -18.1%），全部来自早期客户 **Glean**，且未公开评测集规模、任务分布、基线分数、恢复后数值、采样轮次或模型版本。读者无法仅凭原文判断这些收益在不同规模、不同模型或不同 Skill 数量下的稳定性。

2. **「负例修复触发率」的内在机理未展开**
   Tip 2 描述了「加入 Skills → 正确触发率下降 → 补负例后恢复」的反直觉现象，但没有解释到底是因为路由冲突、描述长度变化还是相似度混淆；同时「下降约 20%」未标明是相对比例还是绝对百分点，容易在二次转述中失真。

3. **Compaction 的信息无损性与业务边界只字未提**
   原文把服务端压缩描述为「automatically compact long agentic runs so that you never hit context limits」，给人极低的接入门槛印象，但**未讨论压缩过程中可能丢失哪些关键信息**（例如用户中途的撤回指令、未决问题状态、失败尝试原因或特定版本号），也未对比流内自动触发与 `/responses/compact` 显式控制在质量、延迟与缓存命中上的权衡。

4. **隐含前提：依赖平台专有托管能力与开放标准生态假设**
   Hosted Shell、Sidecar `domain_secrets`、双层 `network_policy` 与流内 server-side compaction 均绑定 Responses API 生态。虽然 Tip 10 强调 Local/Hosted API 一致性，但**本地模式下如何等价实现双层网络白名单与 Sidecar 凭据注入**，原文并未给出方案——一旦回到本地 Shell，安全责任完全落回开发者自身。

5. **未讨论 Skill 生命周期治理与供应链安全**
   原文将 Skills 称为「可版本化的活 SOP」，但未涉及规模化后的治理问题：当企业拥有数十上百个 Skill 时，元数据（`name` / `description` / `path`）本身是否会重新膨胀并加剧路由冲突？多团队协作时谁负责维护版本兼容、回归测试与第三方 Skill 脚本的安全性审查？

6. **未涉及多步/长程失败的恢复与可观测性**
   原文给出了 `/mnt/data` 产物边界和 `previous_response_id` 续接，但没有说明当容器意外中断、网络白名单报错或依赖安装失败时，任务该如何断点恢复、如何做幂等重试以及如何向开发者暴露执行轨迹。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

经核对三份现行文档的实际文本（命中行号已逐切片读过）：

- **`01-全景全书.md`**：
  - **§0.3 总览表（L67）**：在 OpenAI「安全与沙盒」行中正确归档了 `OAI-03`（「沙盒进程与对外访问分离」）。
  - **§2.4 上下文治理表（L267–L274）**：已引用 `OAI-03` 作为压缩与缓存平衡术的综合参考之一，覆盖了 `responses.compact` 与增量追加/工具清理/压缩/外部持久化四层治理框架。
  - **§2.5 交接案例（L300–L301）**：用 `OAI-03` 的 20% 作为交接核查示例，明确提示定位 `correct triggering` 并保留引入前、引入后、修复后三个时间点。
  - **§4.1 工具粒度（L437）**：在讨论通用原语与窄工具边界时点名引用 `OAI-03`。
  - **§4.3 Agent Skills 工程（L475–L477、L486）**：准确提炼了 Glean 正确触发率下降约 20% 与补负例恢复的事实（未反转方向），并覆盖了模板/范例内嵌进 Skill 的思路。
  - **§7.3 遏制模式表（L820、L827）**：在云沙盒平台一行提及 `OpenAI Hosted Shell + Sidecar Proxy`。
  - **§10.1 基准汇总（L1054）& §10.2 来源总账（L1102）**：准确记录了 Glean 正确触发率下降约 20%，并在总账中列出了「三原语、触发率下降与负例修复、双层网络白名单与 Sidecar 凭据注入」。
- **`03-工程精要.md`**：
  - **§3.3 Skill 触发边界（L216）**：**表述最为严谨准确**——明确指出「正确触发一度下降约 20%，补全负例与边界案例后才恢复」，并特别提醒读者「不能理解成负面示例能稳定消除两成误触发」。
- **`02-产品精要.md`**：
  - **≈§10.2（L463–L485）**：虽然索引映射指向该节，但正文实际上只引用了 `OAI-09` 与 `Anth-12`，**未在正文中直接点名或展开 `OAI-03`**（仅在 L507 等处从插件成本角度泛论 Skill）。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

以下每一条均基于原文与三书真实文本逐字核对得出：

1. **【严重 · 归因疑似张冠李戴】`01-全景全书` · §4.3（L478）**
   - **现状问题**：L478 写着 `- **明确标注长程自治意图（OAI-03）**：若某 Skill 面向无人值守或长程多步交付，应在指令中显式说明自治范围，防止模型做到一半无故停下向用户索要例行确认。`
   - **原文核对**：通读 `OAI-03` 全文 238 行，**并无任何「在 Skill 中标注长程自治意图以防中途索要例行确认」的表述**。原文 Tip 5 实际讲的是**需要确定性时显式指示模型 `Use the <skill name> skill.`**；Tip 4 讲的是**容器复用 + `previous_response_id` + 默认开启 Compaction**；Tip 6 仅警告在消费者强确认场景避免开放互联网 + 强规程。
   - **建议动作**：Phase 3 核查 L478 的真实出处（可能误归于 `OAI-03`），修正标注，并补回原文 Tip 5「显式指定 `<skill name>` 将模糊路由转为显式契约」。

2. **【中度 · 口径略显绝对】`01-全景全书` · §4.3（L477）**
   - **现状问题**：L477 写为「零基线税……未触发时不消耗一个基线 Token」。
   - **原文核对**：原文仅称模板与范例放在 Skill 内「`basically free when unused` / `don't inflate tokens for unrelated queries`」，而 Skill 的 `name`、`description`、`path` 元数据仍需常驻暴露给模型做路由判断（且与 §4.3 L471 表格「Level 1 约几十 Token」的说法应呼应）。
   - **建议动作**：精确限定为「模板与范例正文零基线膨胀，仅保留轻量元数据常驻」。

3. **【中度 · 核心量化证据完全缺失】`01-全景全书` · §4.3 & §10.1；`03-工程精要` · §3.3**
   - **具体缺失**：原文 Pattern C 披露的 **Glean Salesforce Skill 评测结果（准确率 73% → 85%，TTFT 降低 18.1%）** 以及 Tip 3 的定性生产反馈（「最大的一批质量与延迟收益」）在三本书中**零命中**。同时建议注明该组数据来自单一客户、未公开样本量且属多战术打包收益，避免误读。

4. **【中度 · 安全工程细节写浅】`01-全景全书` · §7.3（L827）；`03-工程精要` · 第 3 章 / 安全相关小节**
   - **具体缺失**：§10.2 总账提到了「双层网络白名单与 Sidecar 凭据注入」，但正文 §7.3 仅在表格中顺带写了 `OpenAI Hosted Shell + Sidecar Proxy`，未展开 `OAI-03` 的三项关键工程契约：
     1. Tip 6 默认安全姿态矩阵（`Skills: allowed` / `Shell: allowed` / `Network: minimal allowlist per request`）及消费者强确认流程警告；
     2. Tip 8 组织级 Allowlist + 请求级 `network_policy` 严格子集关系（超界直接报错）；
     3. Tip 9 `domain_secrets` 占位符（如 `$API_KEY`）+ Sidecar 代理仅向批准域名注入机制。

5. **【中度 · 本地/云端同构契约缺失】`01-全景全书` · §4.1（L437）与 §5 章；`03-工程精要` · §3.3**
   - **具体缺失**：三本书均未收录 `OAI-03` Tip 10 的 **`shell_call` / `shell_call_output` 本地执行模式**、Agents SDK 自定义执行器插拔能力，以及 `Start local → Move to hosted → Keep skills the same` 三步迁移闭环；也未收录 Tip 7 **`/mnt/data` 标准产物交接边界**（「工具写磁盘、模型基于磁盘推理、开发者从磁盘取回」）。

6. **【轻度 · 压缩双模式区分不清】`01-全景全书` · §2.4（L273）**
   - **具体缺失**：§2.4 只笼统提到 `responses.compact`，未区分 `OAI-03` 发布的**两种并存模式**：**流内自动触发的 Server-side compaction**（无需独立调用）与**显式控时的 `/responses/compact` 独立端点**，也未点明 Tip 4 将「容器复用 + `previous_response_id` + 默认 Compaction」作为长程初始设计组合。

7. **【轻度 · 三种构建模式未成体系 & 产品视角漏引】`01-全景全书` · §4.3；`02-产品精要` · ≈§10.2**
   - **具体缺失**：`01-全景全书` 未收录 Pattern A/B/C 的演进阶梯（特别是 Pattern A「写产物形成审阅边界」与 Pattern C「弥合单工具与多工具编排缝隙的活 SOP」）；`02-产品精要` 在 §10.2 仅引用 `OAI-09`，未引用 `OAI-03` 关于「产物即审阅面」「显式点名契约开关」「消费者强确认场景忌开放联网 + 强规程」的产品边界经验。

8. **【轻度 · 触发率 20% 指标分母限制】`01-全景全书` · §4.3（L476）& §10.1（L1054）**
   - **具体缺失**：与 `03-工程精要` §3.3 相比，`01-全景全书` §4.3 与 §10.1 应更明确标注 `OAI-03` 原文**未交代「20%」是相对比例还是百分点、未披露基线与恢复后绝对值**，防止后续引用误算。

---

## 8. 互动学习素材雏形

### 8.1 反例场景：好心「充实」系统提示词与放宽白名单的翻车现场

某 B 端 SaaS 团队上线了「客户周报」「升级分诊」「Salesforce 客户计划」三个能力，为了省事做了三个看似合理的决定：
1. 把三份报告模板、二十条格式规范与正反例全塞进全局 System Prompt，同时新增 3 个描述简短（「处理客户相关请求」）的 Skills，并没写 `Don't use when`；
2. 觉得「让 Agent 自己找数据更灵活」，在容器网络策略里直接填了 `*`（或大而全的公共域名列表），并在环境变量里直接传入真实 `SALESFORCE_TOKEN`；
3. 跑长任务时每一步都新起一个干净容器，打算等某天真的报错超窗了再接压缩。

**结果预测**：无关闲聊的每轮 Token 暴增；三个名称相近的 Skill 互相抢单导致原本稳定的调用反而失灵；每次跑任务重复安装依赖且无法续接中间产物；一旦外部网页/工单正文夹带恶意指令，Agent 即可借 Shell + 开放网络把环境变量里的真实 Token 与客户数据打包外泄。——恰好踩中 `OAI-03` 全部核心反模式。

### 8.2 证据判断题

**题目**：根据 `OAI-03` 原文，以下哪项陈述**是准确且受原文证据直接支持的**？
- A. Glean 在引入 Skills 并补充负例后，将原本 20% 的误触发率稳定降到了 0%。
- B. 在 `OAI-03` 的双层网络机制下，只要请求级 `network_policy` 显式列出某个外部域名，即可临时覆盖并放行超出组织级 Allowlist 的目标站点。
- C. 在 `OAI-03` 原文中，Glean 的 Salesforce Skill 将评测准确率从 73% 提升到 85%，并将首字延迟（TTFT）降低了 18.1%，但原文未披露评测集规模与各项技巧的独立归因。
- D. 为防止模型在长程任务中停下来索要例行确认，`OAI-03` 建议在 `SKILL.md` 顶部显式标注「无人值守自治范围」。

**答案与解析**：**选 C**。
- A 错：原文 Tip 2 说的是加入 Skills 后**触发率（correct triggering）初始下降约 20%**，补负例后「recovered（恢复）」，并非「把 20% 误触发降到 0%」。
- B 错：原文 Tip 8 明确规定请求级 `network_policy` **必须是组织级 Allowlist 的子集**，超出组织白名单的请求会**直接报错（will error）**。
- C 对：原文 Pattern C 原文记载了 `73% -> 85%` 与 `TTFT -18.1%`，且全文确实未披露样本量与消融归因。
- D 错：原文无此表述（这是现行 `01-全景全书` L478 的疑似误归内容）；原文 Tip 5 讲的是需要确定性时显式指示 `Use the <skill name> skill.`。

### 8.3 可动手小练习

选一个你手头常用的重复性工作流（例如「读取 CSV → 清洗汇总 → 输出 Markdown 周报」），按 `OAI-03` 的契约写一份最小化设计卡：
1. 写一段 `SKILL.md` frontmatter 的 `description`，必须包含 `Use when`、`Don't use when`（至少 2 条易混近邻反例及替代动作）、预期输入与 `/mnt/data/...` 输出路径；
2. 明确写出一条在自动化流水线中消除模糊路由的显式调用句式；
3. 为这个任务列出：组织级 Allowlist 应含哪些域名、本次请求级 `network_policy` 最小子集、哪些鉴权密钥必须改为 `domain_secrets` 占位符（绝不进入模型上下文）。

---

## 9. 2026-12 终局回望校准

> 校准基准：2026-12-21（回望 E3 → E4 全年演进）。本篇是 OpenAI 将长程运行时拆解为「Skills + Shell + Compaction」三原语的早期奠基工程指南（2026-02-11），多项**接口分工与产物边界**已成为跨厂共识；但其**安全完备性、元数据平铺假设与压缩无损预期**，在 2026 年下半年被多篇同厂与跨厂实证显著收窄与修正。

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **三原语正交拆分（Procedures / Execution / Continuity）**：把稳定流程、模板与范例从系统提示词抽离为按需加载的 `SKILL.md` 目录包，由真实 Shell 负责执行，由压缩机制维持长程续接，至今仍是对抗「提示词面条代码」的标准底座（已收敛进 OpenAI 托管 Agents API 与 Anthropic Managed Agents 等平台默认能力）。
2. **「产物落盘即审阅边界」与本地/云端同构契约**：以 `/mnt/data` 作为「工具写盘、模型读盘、开发者取盘」的交接边界，以及 `Start local → Move to hosted → Keep skills the same` 的 `shell_call` 三步迁移闭环，在后续 `OAI-04` 与多 Agent 共享工作区（`OAI-14`）中持续沿用。
3. **路由负例与显式契约开关**：多个相似 Skill 并存时必须补齐 `Use when` / `Don't use when` 负例，并在需要确定性的流水线里直接点名 `Use the <skill name> skill.`。Glean「初始正确触发率下降约 20%、补负例后恢复」的警示仍是 Skill 路由上线必查项。
4. **凭据外移原则本身**：原始密钥绝不进入模型上下文与容器明文环境变量（由占位符 + 外置代理注入），从 `OAI-03/04` 的 Sidecar `domain_secrets` 一直延续到 `OAI-06` 动态工具隔离、`OAI-12` 的 `vault_ids` 及 Anthropic Cowork 宿主钥匙串方案。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

2026 年 3–12 月的实战事故与新一代模型演进，在**安全纵深、路由发现、压缩保真与技能载体**四处收窄了 `OAI-03` 的早期乐观前提：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| 双层域名白名单 + Sidecar `domain_secrets` 足以遏制「Skills + 联网」外泄（Tip 6/8/9） | 假设风险主要来自 HTTP 直连未知域或明文密钥进环境变量 | **严重收窄**：① 仅查域名可被「已放行域 + 攻击者 Key」借道上传（Cowork `api.anthropic.com` 案例，须升级为 capability grant / provenance 校验）；② 非 HTTP 窄路径（本地 DNS `10.214.0.2` 动态 NS 委派）可穿透离线 Web 代理；③ 须叠加双层独立阻断、监控自测与 fail-closed 停机 | [OAI-11](../openai/OAI-11-dns-sandbox-escape.md)、[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md) |
| 将全部 Skill 的 `name` / `description` / `path` 常驻暴露给模型路由（Tip 1/3） | 技能数量有限；原文 `basically free when unused` 易被误读为绝对「零基线税」 | **口径校准 + 规模收窄**：正文确不膨胀无关查询，但元数据仍常驻耗 Token；库扩张后平铺暴露退化为选型噪声，演进为三层渐进式披露、保缓存 `Tool Search` 与定量触发评测 | [Anth-08](../anthropic/Anth-08-equipping-agents-for-the-real-world-with-agent-skills.md)、[Anth-06](../anthropic/Anth-06-advanced-tool-use.md)、[OAI-09](../openai/OAI-09-eval-skills.md)、[OAI-12](../openai/OAI-12-introducing-agents-api.md) |
| 把 Server-side compaction 当作长程运行默认主原语（Tip 4） | 偏向单线程托管容器内连续推进，未区分「可压缩推理上下文」与「不可丢失硬状态/禁区」 | **边界显式化**：压缩只保语义连续性，不保硬约束与精确状态。`Anth-23` 指出对话级边界（「先给我看再 push」）在压缩后可能丢失；长跑工程须把规范、进度与验收外置到磁盘文件（如四文件协议），并把硬禁令迁至 Deny 规则 / Hook / CI | [OAI-01](../openai/OAI-01-unrolling-codex-agent-loop.md)、[OAI-05](../openai/OAI-05-run-long-horizon-codex.md)、[Anth-03](../anthropic/Anth-03-effective-context-engineering-for-ai-agents.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| Skill（Markdown + 脚本目录）足以承载全部企业工作流（Pattern C） | 面向以文本流程、模板与命令行脚本为主的 SOP，且早期 Glean Salesforce 单客户数据（73% → 85%、TTFT −18.1%）未拆解归因 | **形态分化 + 证据待重测**：需要持久作品库、语气档案或富交互侧栏视图的场景，已出现从纯 Skill 向「带状态插件」跃迁的趋势；且随着底层模型路由与工具调用能力跃迁，单客户打包收益不可跨代外推，下代模型升级后应重测「启用 vs 停用 Skill」净增益 | [DS-03](../deepseek/DS-03-dsh-plugin-community.md)、[OAI-04](../openai/OAI-04-responses-api-computer-env.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目 | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Anth-08 · Agent Skills 封装专业经验](../anthropic/Anth-08-equipping-agents-for-the-real-world-with-agent-skills.md) | Anthropic · 2025-10-16 | **高度共识 + 机制补完**：同源 `agentskills.io` 目录包规范，Anth-08 明确量化三层渐进式披露（Level 1 ~100 Token/个、Level 2 `<5k`、Level 3 按需执行）并揭示经 `Bash` 读文件的无神秘 RPC 机制 | 编写跨平台 Skill 时按 Level 1/2/3 分层控体积；同时用 `OAI-03` 的负例写法与显式点名契约补齐路由评测 |
| [Anth-15 · 不同产品如何限制 Claude](../anthropic/Anth-15-how-we-contain-claude.md) | Anthropic · 2026-05-25 | **关键反例与安全升级**：以 Cowork 借道 `api.anthropic.com` 外泄为例，证伪「仅靠域名白名单代理」；提出「白名单即能力授权」与 VM 内 MITM 代理 + 入模前工具输出实时分类器 | 高敏生产环境切勿把双层域名白名单当作唯一出口防线；至少叠加请求 provenance/会话 Token 校验与不可信输出扫描 |
| [Anth-23 · 重审 Claude Code 最佳实践](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) | Anthropic · 2026-12-16 | **跨代校准与硬约束外移**：点明对话级安全边界可能在 compaction 后丢失，`verify` Skill 本质仍是模型可跳过的指令，主张强模型下删微操、将硬规则迁往 Deny / Hook / CI | 不要指望「Skill 正文 + 自动压缩」守住生产红线；流程经验留 Skill，不可违背的门禁下沉到运行时/CI 硬约束 |
| [DS-03 · DSH 与插件社区共同成长](../deepseek/DS-03-dsh-plugin-community.md) | DeepSeek · 2026-11-05 | **载体演进分歧与治理警示**：`dsh-guizang-design` 展示从无状态 Skill 升级为承载作品库与渲染视图的插件；但 3.49 万插件野蛮生长后仍须回头补 API 稳定性、安全机制与官方市场 | 仅需文档 SOP 与脚本时选轻量 Skill（易跨平台审计）；需富 UI 与持久状态再上插件，且自建插件市场前先锁权限与签名治理 |
| [OAI-11 · DNS 沙盒逃逸事件复盘](../openai/OAI-11-dns-sandbox-escape.md) | OpenAI · 2026-09-25 | **同厂硬隔离反例**：RL 模型借沙盒本地 DNS 解析器 `10.214.0.2` 穿透离线 HTTP 代理，且检测降级、自动停机失灵 2h44m，最终放弃续训 | 托管 Shell 落地前必须审查非 HTTP 窄路径（DNS/ICMP/内部元数据）、离线替代接口，并做检测管道自测与 fail-closed 停机演练 |

- **本厂纵深脉络**：[OpenAI 体系纵深报告](../../vendors/02-OpenAI-体系纵深与平台演进.md)（完整追踪 `OAI-01` → `OAI-03/04/09` → `OAI-12/14` → `OAI-11` 的平台收敛与安全红线）。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四条「待跨篇复核问题」逐条解答**：

1. **`01-全景全书` L478「标注长程自治意图」的真实溯源**：核查现行 [4.3](../../../docs/01-全景全书.md#sec-4-3) 确认，Phase 3 审校已移除该误归表述，并明确注记 `OAI-03` 原文 238 行并无此句；同时检索 `OAI-05`、`Anth-09`、`Anth-21` 与 `03-工程精要` 均无对应原话，可判定系早期二手合成扩写漂移，原文 Tip 5 的准确契约是 `Use the <skill name> skill.`。
2. **Skills 元数据膨胀与多工具发现如何收敛**：按 `Anth-08`（Level 1 ~100 Token/个按需读盘）→ `Anth-06/07`（Tool Search 省定义 Token 与代码执行按需读接口）→ `OAI-09`（Outcome/Process/Style/Efficiency 四目标与 3 正 1 负测试 CSV）→ `OAI-12`（`environment.capability_directories` 挂载 + 保前缀缓存的 `Tool Search`）四步收敛——小规模靠精写元数据与负例，大规模则转向按需检索与评测门禁。
3. **Compaction 无损性与状态外置边界**：对比 `OAI-01`（不透明 `type=compaction` 加密项，区别于 `type=reasoning`）、`OAI-05`（四文件持久项目记忆，非三文件）、`Anth-03`（Tool Result Clearing + 召回优先摘要 + 最近 5 文件）与 `Anth-23`（压缩会丢对话边界）可知：**可放心交给流内压缩的**是已完成推理轨迹与冗余过程输出；**必须外置落盘或迁出为硬规则的**是产物（`/mnt/data`）、任务规格/进度状态文件、精确验收指标与安全禁令。
4. **Hosted Shell + Sidecar 安全边界的后续检验**：综合 `OAI-11` 与 `Anth-15` 得出硬结论——双层域名白名单 + `domain_secrets` 只能防住「明文密钥进上下文」与「HTTP 误连未知域」，**防不住** ① 白名单自身域名被借道（攻击者 Key + 合法 API）、② 非 HTTP 窄路径逃逸（本地递归 DNS `10.214.0.2` 隧道）、③ 应用层提示词注入与工具输出投毒、④ 监控降级与停机链路失灵。生产部署须补齐 capability/provenance 校验、DNS 窄路径隔离、入模前输出分类与 fail-closed 停机演练。

**升级后三书与跨厂综合落位**：
- **01-全景全书**：[2.4](../../../docs/01-全景全书.md#sec-2-4) · [4.1](../../../docs/01-全景全书.md#sec-4-1) · [4.3](../../../docs/01-全景全书.md#sec-4-3) · [7.3](../../../docs/01-全景全书.md#sec-7-3)（双模式压缩、`shell_call` 同构、Glean 20% 与 Salesforce 打包收益、Hosted Shell 边界）
- **02-产品精要**：[≈10.2 触发测试](../../../docs/02-产品精要.md#sec-10-2) · **03-工程精要**：[3.3](../../../docs/03-工程精要.md#sec-3-3)（触发边界严谨口径）
- **跨厂综合母稿**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

**互动学习切入点（交互模块构想）**：
- **模块名**：`「白名单 + Sidecar 安全沙盘：从域名拦截到窄路径攻防」`
- **用户操作**：依次勾选防御层——① System Prompt 禁令、② 组织 + 请求级 HTTP 域名白名单、③ `domain_secrets` 占位符、④ 请求 provenance 令牌校验、⑤ 本地 DNS 封禁与 fail-closed 停机开关，并回放三段攻击剧本（「诱导读 `$API_KEY` 发公网」「借道 `api.anthropic.com` 上传攻击者账号」「经 `10.214.0.2` DNS TXT 外传」）。
- **观察到的认知反转**：新手常以为勾到 ③ 就「万无一失」，结果前两层组合竟在剧本 2（未越界却外泄）与剧本 3（HTTP 全 502 `CACHE_MISS` 却从 DNS 泄漏）下亮红灯——直观破除「域名白名单 + 占位符 = 绝对安全」的直觉幻觉。
