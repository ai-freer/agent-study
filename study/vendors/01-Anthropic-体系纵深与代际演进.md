---
vendor: "Anthropic"
corpus_count: 26
date_span: "2024-09-19 至 2026-12-16"
eras_covered:
  - "E1 (2024.09–2025.06)"
  - "E2 (2025.09–2026.01)"
  - "E3 (2026.02–2026.06)"
  - "E4 (2026.08–2026.12)"
primary_domains:
  - "D1-编排与控制流"
  - "D2-循环与上下文工程"
  - "D4-工具与技能接口"
  - "D5-长程框架与运行时"
  - "D6-评测与自进化飞轮"
  - "D7-安全沙盒与授权遏制"
source_ids:
  - "Anth-04"
  - "Anth-01"
  - "Anth-02"
  - "Anth-16"
  - "Anth-05"
  - "Anth-03"
  - "Anth-08"
  - "Anth-13"
  - "Anth-07"
  - "Anth-06"
  - "Anth-09"
  - "Anth-12"
  - "Anth-17"
  - "Anth-18"
  - "Anth-10"
  - "Anth-14"
  - "Anth-11"
  - "Anth-15"
  - "Anth-25"
  - "Anth-26"
  - "Anth-20"
  - "Anth-22"
  - "Anth-24"
  - "Anth-19"
  - "Anth-21"
  - "Anth-23"
completed_at: "2026-12-21"
status: "phase2-complete"
---

# Anthropic Agent 体系纵深与代际演进（2024.09–2026.12 · 26 篇全量梳理）

> **口径声明**：基于全量 26 篇 Anthropic Pass-1 精读底稿（`Anth-01`–`Anth-26`）与 [Anthropic-工程导读](../../docs/专题/Anthropic-工程导读.md) 重组；严格区分**实测事实 / 示例 / 启发值 / 编者归纳**。经核对 `raw/anthropic/` frontmatter，既有导读含 5 处日期或原题误差（详见 §8），本报告一律以 `raw/` 元数据为准。

---

## 1. 厂商世界观、产品矩阵与技术底座总览

### 1.1 核心世界观：围绕《苦涩的教训》持续做减法

贯穿 27 个月、26 篇文献的核心公理是：**“每个 Harness 组件都编码了一条关于模型当下做不到什么的假设；随模型跃升，旧假设会从承重墙退化为死重甚至反噬上限。”**（`Anth-10`/`11`/`21`）四阶段折射如下：
1. **反抽象税（2024.12 · `Anth-01`）**：直调 API 起步，沿“单次增强 LLM → 确定性 Workflow → 自主 Agent”阶梯升级，反对过早引入遮蔽底层 Prompt 的重框架。
2. **注意力预算与渐进披露（2025.09–11 · `Anth-03`/`06`/`07`/`08`）**：围绕 `Context Rot`，以 Tool Search、PTC/MCP 代码执行与 Agent Skills 三层披露压低常驻上下文税。
3. **接口稳定、实现可换（2026.04 · `Anth-11`）**：将托管运行时解耦为 `Session` / `Harness` / `Sandbox`，对接口形状有主见、对内部实现保持中立。
4. **提示词减法与环境加法并行（2026.10–12 · `Anth-21`/`22`/`23`/`24`）**：拆除补旧模型短板的提示词、固定流程与部门制子代理，同时把不可逆边界、客观验收、记忆整合与版本底座做得前所未有地确定。

### 1.2 产品矩阵与五层技术栈全景

| 产品 / 平台层 | 目标用户与监督假设 | 核心执行拓扑 | 代表出处 |
|---|---|---|---|
| **claude.ai / Research / Excel / Duet** | 大众与知识工作者（无本机权限） | 服务端 `gVisor + seccomp` 临时容器；Research 走 `Opus 4` 主 + `Sonnet 4` 子；Excel 用 PTC 处理千行表 | `Anth-02`/`06`/`15`/`24` |
| **Claude Code（本机/Web/Projects/Ship）** | 专业开发者（走向多并发云端无人值守） | 本机 `Seatbelt`/`bubblewrap`（开源 `sandbox-runtime`）+ Auto mode；云端独立 Ubuntu + Network secrets；Projects 编排与 Ship 三件套 | `Anth-13`/`14`/`15`/`23`/`25` |
| **Claude Cowork** | 非技术知识工作者（不应审 Shell） | Apple Virtualization / Windows HCS 独立 Linux VM；由 `Full-VM` 迁至 `Host-loop` + `vsock` + VM 内防御性 MITM 代理 | `Anth-15` |
| **Developer Platform / Managed Agents** | 第三方企业与内部自动化（`daily-brief`） | API 原语（Prompt Caching、Tool Search、PTC、`input_examples`、`effort`）；Managed Agents 三元解耦 + Vault Proxy | `Anth-04`/`06`/`11`/`26` |
| **开放标准与内部底座** | 生态与超大规模研发 | `MCP`、`Agent Skills`（`agentskills.io`）；内部 `Scion` VCS + `Antique` + Rust `Messages API` + `Trusted Loader` 原型 | `Anth-07`/`08`/`16`/`19`/`20` |

```mermaid
flowchart TB
    subgraph L1["层 1: 产品入口与人机协作面"]
        P1["claude.ai / Research / Duet"]
        P2["Claude Code (本机 / Cloud / Projects / Ship)"]
        P3["Claude Cowork (非技术桌面端)"]
        P4["Developer Platform / Managed Agents"]
    end
    subgraph L2["层 2: 编排、上下文与能力接口层"]
        O1["单主循环 + effort (Anth-21/22)"]
        O2["动态工作流 JS 原语 / ultracode (Anth-25)"]
        O3["并行专项 / Orchestrator-Worker (Anth-02/18)"]
        T1["Agent Skills 三层披露 (Anth-08)"]
        T2["MCP + Tool Search / PTC / Examples (Anth-06/07)"]
        T3["通用原语: Shell / Git / SQL (Anth-21)"]
    end
    subgraph L3["层 3: 持久状态与记忆层"]
        S1["Session 只追加事件日志 (Anth-11)"]
        S2["跨窗口工件: feature_list / progress / git (Anth-09/10)"]
        S3["Transcript -> Notes/Wiki -> MEMORY.md (Anth-24)"]
        S4["离线 Dreaming & 双库 pref/state (Anth-24/26)"]
    end
    subgraph L4["层 4: 安全遏制与验收门控"]
        SEC1["Auto mode 两阶段分类器 + 探针 (Anth-14/23)"]
        SEC2["CLAUDE.md + Deny + Stop Hook (Anth-23)"]
        SEC3["Seatbelt / bubblewrap / gVisor / VM+vsock (Anth-13/15)"]
        SEC4["Vault / MITM / Network secrets / Trusted VM (Anth-11/15/16)"]
        QA1["Playwright/Puppeteer + CI + CODEOWNERS + REVIEW.md (Anth-09/10/23)"]
    end
    subgraph L5["层 5: 评测去噪与研发底座"]
        INF1["pass@k vs pass^k + 瑞士奶酪模型 (Anth-12)"]
        INF2["资源 Floor/Ceiling 校准 (Anth-17)"]
        INF3["生产差分神谕 Rust API 三环 (Anth-19)"]
        INF4["Scion VCS + Antique 语义审批 (Anth-20)"]
    end
    P1 & P2 & P3 & P4 --> L2
    L2 --> L3
    L2 & L3 --> L4
    L4 --> L5
```

Anthropic 最独特的方法论飞轮是**“内部自用即最严测试床”**：用 `tool-testing agent` 和 Claude Code 读原始轨迹改进 MCP 工具（`Anth-02`/`05`）；用 16 路并行 Opus 4.6 写 C 编译器压测自治边界（`Anth-18`）；用内部日合并量 >30,000 次/天倒逼 7 人团队借助 Claude 5 个月建成 Scion（`Anth-20`）；用 ~1,800× 流量增长倒逼约 1 周产出 Rust API 首版并借生产差分神谕零停机切换（`Anth-19`）；最终沉淀出 `/doctor prompt-audit`、`/claude-api` 系列审计与十点仓库初始化总 Prompt（`Anth-21`/`22`/`23`）。

---

## 2. 时间轴与代际演进脉络

```mermaid
flowchart TB
    subgraph E1["E1 奠基期 (2024.09–2025.06) · 4 篇"]
        direction LR
        A04["Anth-04 (2024-09-19)<br/>Contextual Retrieval"] --> A01["Anth-01 (2024-12-19)<br/>简朴可组合工作流"]
        A01 --> A02["Anth-02 (2025-06-13)<br/>多 Agent 研究系统"]
        A02 --> A16["Anth-16 (2025-06-18)<br/>Trusted VM 机密推理"]
    end
    subgraph E2["E2 工业化期 (2025.09–2026.01) · 8 篇"]
        direction LR
        A05["Anth-05 (2025-09-11)<br/>ACI 与改工具闭环"] --> A03["Anth-03 (2025-09-29)<br/>上下文工程 / Rot"]
        A03 --> A08["Anth-08 (2025-10-16)<br/>Agent Skills"]
        A08 --> A13["Anth-13 (2025-10-20)<br/>OS 双界沙盒"]
        A13 --> A07["Anth-07 (2025-11-04)<br/>Code Exec w/ MCP"]
        A07 --> A06["Anth-06 (2025-11-24)<br/>工具三板斧"]
        A06 --> A09["Anth-09 (2025-11-26)<br/>跨窗口接力 Harness"]
        A09 --> A12["Anth-12 (2026-01-09)<br/>评测解剖学"]
    end
    subgraph E3["E3 规模化与托管解耦期 (2026.02–2026.06) · 7 篇"]
        direction LR
        A17["Anth-17 (2026-02-05)<br/>基建噪声 6 pp"] --> A18["Anth-18 (2026-02-05)<br/>16 并行 C 编译器"]
        A18 --> A10["Anth-10 (2026-03-24)<br/>P/G/E 与去 Sprint"]
        A10 --> A14["Anth-14 (2026-03-25)<br/>Auto mode 分类器"]
        A14 --> A11["Anth-11 (2026-04-08)<br/>Meta-Harness 解耦"]
        A11 --> A15["Anth-15 (2026-05-25)<br/>三产品三层遏制"]
        A15 --> A25["Anth-25 (2026-06-02)<br/>动态工作流 JS"]
    end
    subgraph E4["E4 三大自我修正与终局校准期 (2026.10–2026.12) · 7 篇"]
        direction LR
        A26["Anth-26 (2026-10-08)<br/>无人值守自动化六律"] --> A20["Anth-20 (2026-10-13)<br/>Scion VCS"]
        A20 --> A22["Anth-22 (2026-10-22)<br/>折叠子代理"]
        A22 --> A24["Anth-24 (2026-11-06)<br/>记忆与 Dreaming"]
        A24 --> A19["Anth-19 (2026-11-25)<br/>API 迁 Rust"]
        A19 --> A21["Anth-21 (2026-12-08)<br/>Unhobbling 减负"]
        A21 --> A23["Anth-23 (2026-12-16)<br/>重思最佳实践"]
    end
    E1 -->|"Opus 4 -> Sonnet 4.5"| E2
    E2 -->|"Opus 4.5 -> 4.6 -> 4.8"| E3
    E3 -->|"Opus 5 / Fable 5 / Opus 5.5"| E4
```

- **E1 奠基期（2024.09–2025.06 · 4 篇）**：确立 `<200k` 直入模与语境头注检索（`Anth-04`）、Workflow vs Agent 与框架选型克制（`Anth-01`）、广度研究并行窗口价值与 15× Token 代价（`Anth-02`），并埋下 `Trusted VM` 机密推理草图（`Anth-16`）。默认前提为短窗口、人全程在环、受信任环境。
- **E2 工业化期（2025.09–2026.01 · 8 篇）**：MCP 爆发引爆“定义爆窗、中间数据膨胀、弹窗疲劳、跨窗口失忆”四痛点，4 个月密集落地 `Anth-05`（ACI 迭代）、`Anth-03`（上下文工程）、`Anth-08`（Skills）、`Anth-13`（OS 双界沙盒）、`Anth-07`（MCP 文件树代码执行）、`Anth-06`（Tool Search/PTC/Examples）、`Anth-09`（Initializer+Coding 接力）与 `Anth-12`（Evals 解剖学）。
- **E3 规模化与托管解耦期（2026.02–2026.06 · 7 篇）**：从单机跑通走向长程并发与多租户托管——量化基建噪声（`Anth-17`）、极限并发 C 编译器（`Anth-18`）、对抗 P/G/E 并首现组件退出（`Anth-10`）、两阶段 Auto mode（`Anth-14`）、Meta-Harness 三元解耦（`Anth-11`）、跨产品三层遏制复盘（`Anth-15`）及 Opus 4.8 现场生成 JS 工作流（`Anth-25`）。
- **E4 自我修正与终局校准期（2026.10–2026.12 · 7 篇）**：形成**三大自我修正**（`Anth-21` Unhobbling、`Anth-22` 折叠子代理、`Anth-23` 环境脚手架化）+ **四块生产底座**（`Anth-26` 自动化六律、`Anth-20` Scion VCS、`Anth-24` Dreaming 记忆、`Anth-19` Rust API 差分神谕）。

---

## 3. 核心技术架构与工程实践纵深

### 3.1 编排控制流：静态五模式 → 并行蜂群 → 动态 JS → 折叠回单主循环

1. **起点：三档阶梯与五模式（`Anth-01`）**：按控制流划为 `单次增强 LLM` → `Workflow` → `Autonomous Agent`。五类 Workflow 为 `Prompt Chaining`（含 Gate 退出）、`Routing`（可用传统分类器替代 LLM）、`Parallelization`（Sectioning/Voting，双调用护栏分离优于单次兼顾）、`Orchestrator-Workers`（运行时动态拆边）、`Evaluator-Optimizer`（须满足“人能言传 + LLM 能给同类批评”）。“何时及如何使用框架”专节明确点名 Claude Agent SDK、AWS Strands、Rivet、Vellum 等抽象会遮蔽 Prompt/响应，倡导直调 API 起步、用框架须读源码；透明性原则要求 `Until tasks clear` 先澄清对齐再展示规划步骤；默认仍假设“受信任环境”。
2. **扩张：广度研究、无中心并发与动态 JS（`Anth-02`/`18`/`25`）**：
   - **`Anth-02` Orchestrator-Worker**：`Opus 4` 主先将计划写入 `Memory` 防 200k 截断，按缩放规则（1/2–4/10+）与委派四要素（目标、格式、工具与源、边界）并发 3–5 个 `Sonnet 4` 子代理 × 3+ 工具（双层并行耗时最高降 90%）；大产物直写文件系统防传话失真；独立 `CitationAgent` 溯源归因。同步批次有三大瓶颈（难中途纠偏、子间不协作、单慢子阻塞），异步化又引入协调、一致与错误传播三项新代价。
   - **`Anth-18` 无中心并发**：16 个并行 `Opus 4.6` 在断网（clean-room）裸容器中靠无限 Bash 循环（Ralph-loop）+ 裸 Git + `current_tasks/*.txt` 锁文件完成 ~2,000 次会话、产出 ~10 万行 Rust C 编译器，并设 6 类专职角色（主力攻坚、去重、编译器自身性能、目标代码效率、Rust 重构、文档）。**核心发现**：切入 Linux 内核单体阻塞时 16 路瞬间互相覆写，唯有引入 **GCC 在线 Oracle + delta debugging** 才重新拆解独立子问题；`--fast`（1%–10%）遵循“单 Agent 确定性、跨 VM 随机”防时间盲区；监督器与 Agent 同权导致单次 `pkill -9 bash` 自杀循环。
   - **`Anth-25` 动态工作流混合层**：`Opus 4.8` 现场编写 JS 脚本，依托三原语（`agent()`、`parallel()`、`pipeline()`）+ 标准 JS（`JSON`/`Math`/`Array`）封装确定性屏障、去重与锦标赛状态，总结 6 种原生模式：`Classify-and-act`、`Fan-out-and-synthesize`、`Adversarial verification`、`Generate-and-filter`、`Tournament`（相对比较排 1,000+ 条工单）、`Loop until done`。直治单窗口三退化：**`Agentic laziness`（如 50 项审查只做 35 项）、`Self-preferential bias`、`Goal drift`**；以 `skeptic persona` 压误报、独立 `git worktree` 隔离重构（禁跑重型命令）、`Quarantine` 隔离零权限读者与高权限执行者；支持 `ultracode` 触发与按 `s` 存为 Skill 模板。
3. **校准：折叠部门制子代理 + 去定制编排器（`Anth-22`/`21`）**：
   - **`Anth-22` 大型企业 5 类失效模式**：① **上下文管理**（传话游戏丢细节）；② **子代理蔓延**（数百重叠子代理无归属）；③ **Frankenprompt**（多团队塞规则引发冲突与品牌声音分裂）；④ **局部化未审评测**（过度优化局部而误导全局决策）；⑤ **Latency 延迟叠加**（嵌套循环增加往返——**某客户实测单主循环比多 Agent Harness 约快 2 倍**）。
   - **3 条保留子 Agent 硬判准**：仅当 **(1) 上下文膨胀致可测量性能下降**、**(2) 并行任务需用完即弃的全新上下文窗口**、**(3) 工具选择困难或提示词规则冲突** 时保留，且须“按上下文切分”。**四阶段折叠**：阶段 0 以 **10 条黄金样本**起中央端到端 Eval → 阶段 1 合并高频耦合对 → 阶段 2 降级为“子代理作工具”（仅须直面用户对话时 `full handoff`，仍残留独立 Prompt/有损摘要/嵌套延迟 3 失效）→ 阶段 3 一次只折一个为 `Skill + MCP Tool`，**核查任务翻转并多次运行**（客服示例折叠降延迟后跳过物流专家，2 次运行仅露 1 次）。
   - **`Anth-21` FLT 去平台化**：费马大定理 1,000-Agent 团队拆除定制 **Prove2Me**，改用 **Git + 共享 SQL 数据库**（不教用法，早期 `Fable 5.2` 自主建出 **`announcements`、`assignments`、`notes`、`subtasks`、`finished work` 五类表**），在复用前轮部分证明与模型升级双重混杂下，完成更快且输出 Token 为 **1/3**。

> **统一判别**：Anthropic 否定的是**常驻、按部门切分、经有损摘要串联的组织墙子代理**；保留的是**任务内按上下文隔离的临时并行扇出**与**独立终态核验**。

### 3.2 注意力预算、ACI 与能力载体分层（Skills × MCP × 通用原语）

- **上下文工程（`Anth-03`）**：采用极简定义（*LLMs autonomously using tools in a loop*）。自注意力 `n²` 成对关联叠加位置编码插值（`arXiv:2306.15595`）导致 `Context Rot` 呈**性能渐变而非硬断崖**；目标是“最小高信号 Token 集合”（`minimal ≠ short`）。四级工具按形态选：**Tool Result Clearing**（最轻量第一杠杆）→ **Compaction**（对话密集型，先保召回再精简，Claude Code 留**摘要 + 最近 5 文件**）→ **Structured Note-taking**（`NOTES.md`/待办）→ **Sub-agent 干净窗口**（数万+ Token 探索压缩回传 1k–2k）。检索扩展出 **Just-in-Time 轻指针**（利用 `glob`/`grep`/路径/大小/时间戳元数据，但更慢）与 **Hybrid**。
- **ACI 源头与协同迭代（`Anth-01` → `Anth-05`）**：`Anth-01` 附录 2 奠定格式三准则（留足思考 Token、贴近自然文本、消 diff 预计数与 JSON 转义负担）与 Poka-yoke 防呆（强制绝对路径）。`Anth-05` 建立“快速原型 → 强任务 + held-out test set → 五维观测（`tool_duration`/`task_duration`/`tool_call_count`/`token_consumption`/`tool_error_count`）→ Agent 读原始轨迹批量重构”闭环（模型自述不可尽信），并提出五原则：工作流聚合、前缀/后缀命名空间、`response_format: "concise" | "detailed"`（示例 206→72 tokens）、`25,000 tokens` 默认截断+摘要+改写指引、以及独立第 5 原则**工具描述 Prompt 工程**。
- **MCP 规模化双路径对照**：

| 维度 | 平台原语：Advanced Tool Use（`Anth-06` · 2025-11-24） | 环境侧：Code Execution with MCP（`Anth-07` · 2025-11-04） |
|---|---|---|
| **痛点** | 5-Server 58 工具定义占 ~55K（优化前 134K）；逐次往返与参数盲区 | 数千工具定义爆窗；中间数据双程穿过模型（2h 逐字稿 ~50K Token） |
| **发现** | **Tool Search**（`defer_loading: true`，禁回改顶部静态 `tools` 保护前缀缓存） | `./servers/*.ts` 强类型文件树按需读，或 `search_tools` + `detail_level` |
| **编排** | **PTC**（`allowed_callers: ["code_execution_20250825"]`）：宿主识别 `caller: {type, tool_id}` 暂停/恢复容器，结果直喂容器；限只读/并行/幂等工具 | 沙盒内直接循环/筛选（万行表 `.filter` 后仅印计数 + `slice(0, 5)`） |
| **参数/隐私** | **`input_examples`**（1–5 例补 JSON Schema 盲区） | **PII Token 化**（替为 `[EMAIL_1]` 等，模型见明文 PII 为 **0 条**）；跑通脚本可配 `SKILL.md` 沉淀 |
| **代表指标** | 省 **85%**（图明细 `77.2K→8.7K` 实 -88.7%）；Opus 4 `49%→74%`、4.5 `79.5%→88.1%`；PTC Token **-37%**；Examples `72%→90%` | 定义按需加载 **`150,000→2,000` Token（-98.7%）**；非逐字稿/万行表端到端账单 |

- **Agent Skills 与通用原语（`Anth-08`/`21`/`22`）**：`Anth-08` 将程序性知识封装为挂载于 `Bash/Python/Nodejs` 的目录 + `SKILL.md`（2025-12-18 开放为 `agentskills.io`）：Level 1（`name`/`description`，图示意 `~100` Token/个）→ Level 2（`SKILL.md`，`<5k` Token）→ Level 3+（附属文件/脚本，`unlimited*`，须**显式标注脚本是“直接运行”还是“作文档阅读”**）。`Anth-22` 警示超过 **30–50 个**常驻工具定义即退化，推荐 `MCP Tools + Tool Search + Skills + Knowledge Bases` 组合并配 `/skill-creator`/`/skill-doctor`；`Anth-21` 则确立**通用原语（Shell/SQL/Git）优先**，窄工具仅守安全边界或实测收益处。

### 3.3 长程运行时：接力四件套 → 对抗 P/G/E → Meta-Harness 三元解耦

1. **跨窗口接力（`Anth-09`）**：脚注 `[^1]` 明确 `Initializer` 与 `Coding Agent` 是**同一 Harness、同一系统提示与工具集，仅首轮用户提示不同**。首轮生成 `feature_list.json`（200+ 条，选 JSON 因比 Markdown 更不易误改/覆盖，全初始 `passes: false`）、`init.sh`（启服务 + 冒烟）、`claude-progress.txt` 与初始 commit。每轮严格执行 `pwd` → 读日志与 `git log --oneline -20` → 读清单 → 跑 `init.sh`（先修旧伤）→ 单轮只做一项 → **Puppeteer MCP** 端到端自验（盲区：看不见原生 `alert` 弹窗）→ 仅改 `passes` 并留 `clean state`。
2. **对抗式 P/G/E 与逐项消融（`Anth-10`）**：直面 `Context Anxiety`（Sonnet 4.5 提前收尾，须 Reset）与 `Self-Evaluation Bias`。**V1（Opus 4.5）** 已消除 Context Anxiety，**率先放弃 Context Reset 回退连续会话 + 自动 Compaction**，搭 `Planner`（高层规格防微观错误级联）+ `Generator` + `Evaluator`（Playwright MCP 实测 UI/API/DB + 四维硬阈值 + 文件通信 + 逐 Sprint 契约，RetroForge 6h / `\$200`）。**V2（Opus 4.6）** 经逐项消融**移除 Sprint 拆解**，保留 `Planner`（防 `under-scope`）+ 末尾多轮 `Evaluator`（DAW 3 轮 Build+QA，3h50m / `\$124.70`：Build 91.3%、QA 8.3%、Planner 0.4%），确立“仅在任务超模型单跑可靠边界时启用 Evaluator”。
3. **Meta-Harness 三元解耦与六组件契约（`Anth-11`）**：根治单容器 `Pet` 三大死结（WebSocket 单窗难辨 Harness Bug/丢包/离线且含数据不能 SSH、VPC 写死、代码与凭据同室），还原自 `11-01.webp` 的六组件薄契约：

| 组件 | 伪代码接口契约 | 关键约束与可替换后端 |
|---|---|---|
| **Session** | `getSession(id)` / `getEvents(id)` / `emitEvent(id, event)` | 窗口外只追加日志（Postgres/SQLite），要求**幂等追加（idempotent appends）**与位置切片 |
| **Orchestration** | `wake(session_id) -> void` | 调度器（cron/队列/while-loop），携 ID 重启无状态 Harness |
| **Harness** | `yield Effect<T> -> EffectResult<T>` | 完全无状态大脑，内聚压缩与 Prompt Cache 布局 |
| **Sandbox** | `provision({resources})` / `execute(name, input) -> String` | 延迟创建移出首字关键路径（**p50 TTFT -~60% / p95 >90%**）；崩溃返回工具错误 |
| **Resources** | `[{source_ref, mount_path}]` | 存储引用（Filestore/GCS/S3/git remote），初始化挂载注入 |
| **Tools** | `{name, description, input_schema}` | 凭据外置 Vault + Session-scoped Proxy 代发 |

> **留白提醒**：`Anth-11` 未解决“外部写已发出、`emitEvent` 落盘前崩溃”的防重入/租约/fencing token 机制，`Anth-26` 仅在应用层以 `runs/<date>.md` 三态状态机局部补丁。

### 3.4 纵深安全、授权遏制与开发态五层防御（2025.06 → 2026.12）

- **机密推理草图（`Anth-16` · Pattern Labs 联合）**：区分 *warranted trust* 与 *cryptographically guaranteed*，将 Inference Server 拆出极小 TCB 的 `Trusted Loader VM`（暴露模型无关 `virtual accelerator`，仅加载安全 CI 签名且多人审查程序），TPM 证明 + Keyserver 放行。**未覆盖边界**：API Server 首处明文分词安全未纳入；CPU↔加速器加密内存共享未成熟，过渡期仍信任物理机房与 Hypervisor。
- **OS 双界沙盒与外置代理（`Anth-13`）**：文件与网络双隔离缺一不可。本地 `Seatbelt`/`bubblewrap`（开源 `sandbox-runtime`）经双 `Socat` + Unix socket 分流 **`HTTP proxy` 与 `SOCKS proxy`** + `Log listener` 回显拦截，内部弹窗 **-84%**；云端 `Claude Code on the web` 用 **`gVisor Sandbox` + `Git proxy` + scoped `JWT`**，代理验 JWT/分支/仓库后代签与注 token。
- **Auto mode 两阶段防污染分类器（`Anth-14`）**：输入层服务端注入探针 + 输出层两阶段 `Sonnet 4.6`。**防污染裁剪**剔除助手文本、工具输出与工具 `Description`（仅留用户消息 + 裸工具调用，代为来源追溯丢失）。Stage 1（`yes/no` 快筛，~8.5% 放行）与 Stage 2（CoT 复审）共享前缀近全量命中缓存，FPR **`8.5%→0.4%`**、真实 FNR **`6.6%→17%`**（主因“授权范围匹配错误”）、合成外泄 FNR **`1.8%→5.7%`**。Tier 1 自动尽力丢弃通配解释器/包运行 Allow；Tier 2 项目内编辑免分类器；`Deny-and-continue` 熔断 **3 连续 / 20 累计**（`claude -p` 终止）；子 Agent **出向可 Deny、回向仅 Warning**。固定模板为评估/意图/顺序，可定制槽位为 `environment`、`block rules`（默认 20+）与 `allow exceptions`。
- **跨产品三层遏制与两大真实漏洞（`Anth-15`）**：`Risk = P(harm) × blast radius`（披露 2026.04 **Mythos Preview** 暂缓发布）。三产品对应 `claude.ai`（`gVisor+seccomp`）、`Claude Code`（OS 沙盒+HITL）与 `Cowork`（独立 VM：Hypervisor 强制 `boundary`+无网络栈 `vsock`；Guest 强制 `seccomp`/`Mount ns`/`Egress proxy`/`Per-session user`；因故障连坐与本地 MCP 难审计演进为 **`Host-loop`**，含 `read-only`/`read-write`/`read-write-no-delete` 三档挂载、先解 symlink 与拉取式 OTLP）。两大铁律：① **信任弹窗前零执行**（3 起漏洞，含 `.claude/settings.json` hook）与**用户直接注入**（24/25 外泄 `~/.aws/credentials`、内部 Slack 放 canary string）；② **白名单 = 能力授权**（Cowork 恶意文件诱导用攻击者 Key 调白名单 `api.anthropic.com` Files API 外泄；在 **VM 内**装防御性 MITM 代理验会话 Token 并禁 server-side fetch 头修复）。
- **2026 年底 Claude Code 五层纵深与硬踩坑契约（`Anth-23`）**：
  1. **`CLAUDE.md` 瘦身**：`/doctor prompt-audit` 删 6 类冗余（目录树、`think hard` [改 `effort level`]、全大写、逐步微操、旧补丁、工具可代劳项），仅留代码不可见事实并写 *why*。
  2. **Deny 规则 4 大绕过面与 `.claude/settings.json` 加载范围**：① **仅从启动目录加载**（子目录启动时根目录规则全失效）；② **Bash 规则纯文本匹配**（`Bash(git checkout -- *)` 拦不住 `git checkout .` 或 `sh -c '...'`）；③ **Read 规则盲区**（拦不住 `grep -r`、`cat .env*`、`source .env`；`Read(/.env)` 不盖子目录与 `.env.production`）；④ **部分 mod 优先级压过 Deny**。另旧 Allow 如 `Bash(git push *)` 连带放行 `--force`（须清理或开 `classifyAllShell: true`）；个人 `autoMode` 四字段（`environment`/`allow`/`soft_deny`/`hard_deny`）**必须保留 `"$defaults"`**。
  3. **本地沙盒与云端边界**：原文坦言本地沙盒 **“isn't a security boundary”**（仅罩 Shell、无原生 Windows、仓内 settings **可关闭沙盒**、须配 `credentials.envVars` 剥导出 token）。云端独立 Ubuntu 配 `Network access`（`None` 模式下 GitHub/个人连接器/Anthropic API/secret 域名仍可达）、`Setup script`（`<5 分钟`缓存）、`Environment variables`（仅假值）与 `Network secrets`（离机代注）；私有仓关 `Allow package managers`；**Deny/Hooks 不覆内置 GitHub 工具**，不支持纯 API key/ZDR/CMEK。
  4. **跨入口继承分裂矩阵**：

| 仓库控制机制 | 本机会话 | 单仓库云会话 | 云端 Project Thread |
|---|---|---|---|
| 根目录 `CLAUDE.md` / PR 受保护 CI | 生效 | 生效 | 生效 |
| Auto mode | 默认开启 | 通常开启（须核下拉框） | 默认开启 |
| 仓库 `.claude/settings.json`（Deny 与 Hooks） | 生效 | 生效 | **不生效（No）** |
| 仓库内 Skills | 生效 | 生效 | 通常生效 |

  5. **Stop Hook（`on-stop.sh`）退出码陷阱与 CI/评审防空转**：

| 退出码 / 条件 | Claude Code 实际行为 | 必做工程防线 |
|---|---|---|
| `exit 0` | 检查通过，允许停止 | 超 3 次重试亦须打 `{"systemMessage": "..."}` 并 `exit 0` |
| `exit 2` | 检查失败，返还 `stderr` 续修 | **显式将测试框架默认 `exit 1` 映射为 `exit 2`** |
| `exit 1` / 其他非 0/2 | **误判为 Hook 脚本损坏，直接放行结束！** | 严禁裸透传 `npm test` / `pytest` 退出码 |
| stdout 空且 stderr 含 `"no such file"` | **误判脚本缺失而跳过** | 末尾必须保留 `echo "Checks failed"` |
| 超时（默认 **10 分钟**） | 取消 Hook，直接放行 | `scripts/check.sh` 控在 2 分钟内，慢测留 CI |
| 本机执行环境 | Hook 在沙盒外运行 | 加 `[ "$CLAUDE_CODE_REMOTE" = "true" ]`；`/tmp/check.tries` 限 3 次 + `tail -n 80 \| tail -c 8000` |

     CI Job **禁挂跳过条件**（skipped 算 passed），按名锁源 GitHub Actions，部署密钥迁 GitHub Environment，Admins 移出 bypass list；`REVIEW.md`（仅 Code Review 与 `/code-review` 读默认分支版）把 Style/Naming 列 Nit **封顶 5 条**以防自动修审互触发（曾一夜跑 **>50 轮**）；可信作者实行 **0 / 1 / 2 人分级审查**。

### 3.5 评测解剖学、基础设施噪声与生产差分神谕

- **评测体系（`Anth-12`）**：对象为“模型 + Harness + 终态”。**Outcome 优先 Transcript**；三类 Grader（代码/模型/人工，分维独立 LLM-as-Judge 留 `Unknown` 退路）；区分 Capability 与 Regression 套件；`pass@k` vs `pass^k` 映射产品承诺；Step 0–8（20–50 道真实失败题起步、`0% pass@100` 作坏题报警、隔离防跨 trial Git 污染）+ 瑞士奶酪六法矩阵 + 4 类模板 + 5 大框架索引（Harbor/Braintrust/LangSmith/Langfuse/Arize）。
- **容器资源噪声（`Anth-17`）**：GKE `floor=ceiling` 引发 ~6% 报错。Terminal-Bench 2.0 扫描显示 **`1x→3x` 为降噪区间**（报错 5.8%→2.1%，`p<0.001`，得分 `p=0.40`），**`3x→Uncapped` 为语义篡改区间**（报错仅再降 1.6 pp 但得分涨近 4 pp；如 `bn-fit-modify` 装全家桶 OOM 而标准库过关）；SWE-bench `5x` RAM 亦升 `+1.54 pp`。须解耦 `guaranteed allocation` 与 `hard limit`，**`<3 pp` 且未披露环境的分差均应质疑**。
- **生产差分神谕（`Anth-19`）**：将运行中 Python API 变为 Oracle：**单次推理回放流式响应**（避重复计费与非确定噪声）+ **脱敏 Checkpoint Fingerprint**（`step/piece/offset/length/hash` + 非文本特性标签，按 Build 拆防头部 Bug 遮蔽）+ **三环闭环**（Inner 本地合成输入盲猜复现 → Outer 影子终验 10–30 min 聚类 → Memory 60 评论入 `CLAUDE.md` + 扫 7 处同类猜测 + 双写 Merge Check + 每日扫描）。约 700 个集成测试审计出 **>100 条弱化断言**，暴露测试等权（98%）与线上请求加权（4 月输入匹配 24%→终 **99.6%**）的分母错位。

### 3.6 记忆与 Dreaming、Scion 版本控制、无人值守自动化六律

- **Agent Memory 与离线 Dreaming（`Anth-24`）**：排除权重、上下文内学习与 Compaction，确立三层拓扑：**不可变 Transcript（真值源）→ Memory Directory / Linked Wiki（派生视图）→ 限长 Injected Context（Claude Code `MEMORY.md` ≤200 行/25 KB）**。在线 CL-Bench 五代闭环阶梯：`Sonnet 4.6`（猜想）→ `Opus 4.7`（单文档+核实）→ `Sonnet 5`（反馈确认）→ `Opus 5`（**首次闭合“规则+依据+答案+陷阱”**）→ `Opus 5.5/Sonnet 5.5`；提示反转表明旧模型需引导读记忆（`<50%`→近翻倍），而给 `Opus 4.7/5` 硬加 `record only failures` 反而丢增益。离线 **Dreaming 五功能**：① 纠错自愈（Mt. Moon 复合掉崖）；② 构建互联 Wiki（Stainless 35 万文件/128 会话，Wiki+Search `54%→61%` 胜纯 Search `53%` 且省 ~20k/题；反例是单文档无收益及“博尔赫斯地图”膨胀）；③ 层级晋升；④ 目标聚焦与指令迭代（LAB 合同多 Agent 并发覆写 `41/57` → 单 Agent 一合同一页逐字引用 `57/57`）；⑤ 二次巡检补缺（修 9 断链 + 增 3 页）。
- **Scion 服务端版本控制（`Anth-20`）**：7 人 5 个月应对 `2,500 → >30,000 次/天` 合并与 ~2,500 万次/天 CI 检出。基于“客户端恒在线”六原则：**Spanner** 存 WAL 式增量 **Changeset** + **Cloud Storage** 存不可变 Blob + 单行 CAS 更新 **Ref**（克制分支）+ 递归框架计算 **Derived Data**（树/blame/跳表/搜索）。对象面走**无协商按哈希拉取**，三级同构 RPC（`scion-daemon` → `scion-cache` → `scion-server`，**禁跨层直连防雪崩**）。集群资源缩至 **`1/200`**、缓存命中 `>99%`、CI 释 `25% CPU`、Agent `new worktree` `7.1m→5.1s`；放弃全局锁转 post-merge/pre-deploy 测试 + Antique 意图审查/语义审批 + `Superfans` 组件值守 Agent。
- **无人值守自动化六律（`Anth-26`）**：基于 Managed Agents（beta）`daily-brief`（`claude-sonnet-5-5`）治 5 类静默故障：① **外置低权凭据双注入**（MCP 按 URL + Shell 占位符 `` `$SLACK_BOT_TOKEN` `` 按 `allowed_hosts` 换 header，关 `web_search/fetch`）；② **每源 `bookmarks.json`** 替固定 24h 窗；③ **读取失败不静音**（MCP 失联时**会话照跑只是缺工具** → 冻结失败源书签、其余源照常出、末尾注明缺口）；④ **`preferences` 只读现读**（失败即停机，防 `ant apply` 后漏跑 seed）与 `state` 读写分离（建议入 `proposals`）；⑤ **发前实时复核 `Verify`**（*“1 条过期 `still waiting` 比漏 10 条更伤信任”*，禁手拼链接）；⑥ **确认落盘再记账推进 + 预算封顶**（查重 + 只认 `"ok": true` + `ts` + `runs/<date>.md` 三态 `posting`/`posted`/`maybe posted`；`budget.max_list_cost` 美分字符串超限会**以 `budget_reached` 暂停而非报错**）。**残余风险**：无审批直发、Slack 读写同 Token、关键不变量仍在 Prompt、外部文本可投毒 `state` 记忆、发前查重有并发竞态。

---

## 4. 观念升级、自我修正与内部张力台账

| 演进主题 | 早期观点/做法（篇目与日期） | 触发变化的新前提/失败/实验 | 后期修正/校准观点（篇目与日期） | 今日适用边界 |
|---|---|---|---|---|
| **1. 系统提示词密度** | 详写步骤、全大写 `IMPORTANT`/`MUST`、验证仪式与 `think` 脚手架（`Anth-01`, `2024-12`; `Anth-05`, `2025-09`; `Anth-09`, `2025-11`） | Opus 5/Fable 5/Opus 5.5 thinking 常开；助推词 +11%、验证仪式 +23%、写推理拒答（`Anth-21`, `2026-12`） | Claude Code 删 **>80%** 提示词无损；`CLAUDE.md` 删 6 类冗余，改目标 + *why* + `effort`（`Anth-21`/`23`, `2026-12`） | 仅适用强模型；弱模型仍需过程引导；禁删安全边界与审批 |
| **2. 多 Agent 拓扑** | 广度研究 Orchestrator-Worker（`Anth-02`, `2025-06`）；P/G/E（`Anth-10`, `2026-03`）；动态 JS（`Anth-25`, `2026-06`） | 康威定律 5 类失效（Latency 单主循环约快 2×）；强制委派 +~55%（`Anth-21`/`22`, `2026-10/12`） | 部门制常驻子代理折回**单主循环 + Skills + Tool Search**；仅 3 条件保留（`Anth-22`, `2026-10`） | 临时并行扇出/独立核验 ≠ 部门级常驻子代理 |
| **3. 静态 vs 动态编排** | 严守预定义 Workflow vs Agent 二分，避重框架（`Anth-01`, `2024-12`） | 模型可现场写 JS 胶水；定制 Prove2Me 压制上限（`Anth-25`, `2026-06`; `Anth-21`, `2026-12`） | 引入“模型写 JS”混合层（`Anth-25`）；FLT 转 Git+SQL 5 表（`Anth-21`）；薄接口 Meta-Harness（`Anth-11`） | 不可逆合规/高频固定流仍用确定性程序 |
| **4. Reset vs Compaction** | Compaction 无法治本，须外部初始化 + 离散窗口接力（`Anth-09`, `2025-11`） | Sonnet 4.5 的 Context Anxiety 在 Opus 4.5 上消失（`Anth-10`/`11`, `2026-03/04`） | **Opus 4.5 起即放弃 Reset**、回连续会话 + Compaction；Session 外置切片（`Anth-11`） | 仍会早收尾的模型或跨天任务保留离散交接 |
| **5. Sprint 与评审频率** | 逐 Sprint 契约 + 硬阈值 QA（`Anth-10` V1, `2026-03`）；逐调用 LLM 审查 | Opus 4.6 连贯性增强；逐调用审查 **+~89%** 零收益（`Anth-21`, `2026-12`） | **V2 移除 Sprint**（留 Planner + 末尾多轮 QA）；用 `/goal`/Stop Hook/CI 终验（`Anth-10`/`21`/`23`） | 仅任务超单跑可靠边界时才启独立 Evaluator |
| **6. 窄工具 vs 通用原语** | 高层工作流窄工具 + 详尽示例（`Anth-05`, `2025-09`; `Anth-06`, `2025-11`） | 窄工具锁死强模型上限；>30–50 个常驻定义致退化（`Anth-21`/`22`） | 回归 **Shell/SQL/Git 通用原语优先**，窄工具仅守边界或实测收益（`Anth-21`/`22`） | 无代码环境、强幂等审计 SaaS 写操作仍留窄工具 |
| **7. RAG vs JIT vs Wiki** | 静态切块预处理 + cBM25 + Rerank（`Anth-04`, `2024-09`） | 代码库易过期；单文档 Wiki 无增益甚至膨胀（`Anth-03`/`24`） | 三层选型：`<200k` 直入模 / 动态库 JIT / 跨文档大库 **Wiki+Search**（`Anth-24`, `2026-11`） | 单文档直搜不用强建 Wiki；防地图反超原文 |
| **8. 记忆写入规则** | 正向展示自发笔记（Pokémon，`Anth-03`, `2025-09`） | `3.7` 建 413 文件零推进；Mt. Moon 掉崖 3 次；`record only failures` 损强模型增益（`Anth-24`） | **宽泛在线写入 + 离线 Dreaming**；顶层 `MEMORY.md` 限 200 行/25 KB（`Anth-24`, `2026-11`） | 合同等高精确页须“单写者一页 + 逐字引用” |
| **9. 权限与遏制** | 默认只读、写/网逐条弹窗，默认信任环境（`Anth-01`, `2024-12`） | **93%** 批准率；钓鱼粘贴 **24/25**；trust 前 3 漏洞（`Anth-13`/`14`/`15`） | 四层纵深：Deny → Auto mode（默认）→ OS 沙盒 → 云端整机/Network secrets（`Anth-23`, `2026-12`） | Auto mode 17% FNR、沙盒非安全边界、Thread 不读仓 settings |
| **10. 桌面 VM 拓扑** | Cowork 初版 `Full-VM`（`Anth-15`, `2026-05`） | VM 挂则整站不可用；本地 MCP 难审计难连本地库 | 迁为 **`Host-loop`**（循环与本地 MCP 回宿主，代码留 VM + `vsock`）（`Anth-15`） | 须坦承宿主面扩大并配 VM 内 MITM 代理 |
| **11. 版本控制与合并** | 分布式 Git + 全局锁 Merge Queue + 逐行读 Diff | 日合并 `2,500→>30,000`、CI 检出 ~2,500 万/天（`Anth-20`, `2026-10`） | **Scion** + 免锁 post-merge/pre-deploy 测试 + Antique 意图审查（`Anth-20`） | 极端内部算力前提；中小团队渐进演进 Git RPC |
| **12. 持续内部张力** | ① `Tool Result Clearing` vs 前缀缓存稳定；② 提示词减法 vs 5 层环境平面；③ 警惕自研代理 vs 自研 MITM/Scion | 分别触及成本×缓存、能力×安全、标准×定制权衡 | 实践折中：“提示词减、环境验证加”与“会话边界清理” | 任何删规则/清历史/加自研代理须双指标复测 |

---

## 5. 产品与人机协作（UX / 注意力 / 授权）方法论

Anthropic 的产品主轴围绕**保护人类稀缺注意力**展开，沉淀五条 UX 法则：
1. **审批疲劳是头号安全缺陷，按用户能力选遏制形态**：93% 弹窗批准率证明多弹窗只是制造橡胶图章（`Anth-14`/`15`）。在“自治 × 安全 × 维护摩擦”三维上，开发者用低摩擦 OS 沙盒（`-84%`）+ Auto mode，非技术工作者用常开 VM + 三档直观挂载（`read-only`/`read-write`/`read-write-no-delete`）；老手自动批准约新手 2 倍且更常中途打断（`Anth-15`）。配套**三态反馈**（放行/拒绝流式回显/未知域名询问，`Anth-13`）与 **`Deny-and-continue`**（将 0.4% 误报化为无感重试，`Anth-14`）。
2. **“透明性”演进为“先让它失败一次”的可核验信任**：从展示规划步骤（`Anth-01`）、`CitationAgent` 溯源（`Anth-02`）、触发 Skill 声明（`Anth-08`），走到 `Anth-23` 的**双受众可执行文档 + 亲眼验过阻断**（`touch ../hello.txt`、故意触发 `exit 2`、失败 PR 按钮变灰、Approvals `observe mode`）。同时严守诚实边界：头注不混充原文（`Anth-04`）、局部机密推理不冒充 E2EE（`Anth-16`）、PII 未进模型但仍流向目标端（`Anth-07`）、抽样前 5 行必标全量计数（`Anth-07`）、暴露原生 `alert` 盲区与 GCC 回退（`Anth-09`/`18`）、不把 `budget_reached` 静默伪装成无新消息（`Anth-26`）。
3. **用 `pass@k`/`pass^k` 与 `effort` 替代吓人文案**：产品承诺直接映射概率指标（`Anth-12`）；显式 `effort` 旋钮替代 `CRITICAL`/`IMPORTANT` 暗箱账单（+11%），且防止失准软配额倒计时诱发早停（`Anth-21`）。
4. **隐藏组织墙 + 共创与静默防泄密**：单入口统一品牌声音，权限下沉工具返可读拒绝（`Anth-22`）；先 `AskUserQuestion` 对齐 rubric 再扇出（`Anth-25`）；分离只读 `preferences` 与 Agent 建议 `proposals`（`Anth-26`）；无人值守内置“报错信箱”（`Anth-21`）；配置盘点 Prompt 禁读 `.env`/`~/.claude.json`，只用 `jq` 计数（`Anth-23`）。
5. **人类退向“意图审查”与高后果接缝**：逐行读 Diff 破产后，人力集中于需求/验收对齐、接缝裁决（`Anth-19`）、语义审批（`Antique` 区分注释与敏感逻辑，`Anth-20`）及可信作者 0/1/2 人分级审查（`Anth-23`）；创意产品保留中间版本防末轮退化（`Anth-10`）。

---

## 6. 核心实验、基准与量化证据总表

> **严禁跨分母混算**：`93%` 弹窗批准率、`-84%` 弹窗减少、`89%` vs `14%` 危险命令拦截、`17%` FNR 分母完全不同，绝不可直接相减或相除。

| 实验/案例 | 来源 ID 与定位 | 任务与分母口径 | 对照基线 | 实测结果 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| **Contextual Retrieval** | `Anth-04`（附录 I `04-06.webp`） | 5 子集均值（`Gemini Text 004`），`1 - recall@20`，Top-150→20 | 纯 `Emb` (**5.7%**)；`Emb+BM25` (**5.0%**)；`Reranked Emb+BM25` (**3.5%**) | `Ctx Emb` **3.7%**；`Ctx+cBM25` **2.9%**；**Reranked Ctx+cBM25 `1.9%`**（vs 5.7% `-67%`；vs 3.5% **`-1.6pp`**） | 非最终答对率；**ArXiv 上 4/6 模型相对重排混合零增益**；`\$1.02`/M token 仅含 Haiku 头注 |
| **广度研究与 BrowseComp** | `Anth-02`（L46–50, 原则 5/8） | 内部广度集；BrowseComp；线上 Token；工具重写；双层并行 | 单 `Opus 4`；聊天 `1×`；原描述；串行 | **`+90.2%`**；Token 解释 **80%/95%** 方差；单 `4×` / 多 **`15×`**；重写 **`-40%` 耗时**；双层并行最高 **`-90%`** | `15×` 为线上估计，不可与 `+90.2%` 相除；`-90%` 为上限 |
| **MCP 工具协同优化** | `Anth-05`（`05-01`/`02.webp`） | 内部留出集（未披露 `n`） | 人类写 MCP Server | Slack **`67.4%→80.1%`**；Asana **`79.6%→85.7%`** | **仅报准确率**，未报效率/工时；`concise` 206→72 为单条示例 |
| **Tool Search / PTC / Examples** | `Anth-06`（正文 & `06-02.webp`） | 200K 50+ 工具；大工具库；研究/检索/GAIA（原文 `GIA`）；参数集（无 `N`） | 全量 `77.2K`；传统调用；仅 JSON Schema | `77.2K→8.7K`（正文称省 **85%**，图明细实 **-88.7%**）；Opus 4 **`49%→74%`**、4.5 **`79.5%→88.1%`**；PTC **`-37%`**；GAIA `46.5%→51.2%`；Examples **`72%→90%`** | 全缺 `N`/CI；封面 `1.2M→146K` 为非受控对比；差旅前后 `50KB+` vs `200KB` 矛盾 |
| **MCP 按需读定义示例** | `Anth-07`（L153） | `./servers/*.ts` 按需加载 | 全量启动加载 | **`150,000→2,000` Token（-98.7%）** | 教学示例；**测定义加载而非逐字稿/万行表端到端** |
| **Skills 三层预算** | `Anth-08`（`08-03.webp`） | 单 Skill 上下文占位 | 无对照 | L1 **`~100`** / L2 **`<5k`** / L3+ `unlimited*` | 官方架构示意量级，非 SLA |
| **CORE-Bench & `pass^3`** | `Anth-12`（L233, L281） | CORE-Bench；`p=75%, k=3` 教学算例 | 修复前；单次 `75%` | CORE-Bench **`42%→95%`**；正文 `pass^3≈42%`（配图误标 `97%`/`39%`） | CORE-Bench 含修 Bug+放宽 scaffold 混合归因 |
| **容器资源噪声扫描** | `Anth-17`（`17-01.webp`） | TB2 6 档；SWE-bench 227×10 | `1x` `floor=ceiling` | TB2 全跨度 **`+6 pp` (`p<0.01`)**、报错 `5.8%→0.5%`；`1x→3x` 报错 `-3.7pp`（得分 `p=0.40`）；`3x→Uncapped` 得分 **`+~4pp`**；SWE-bench `5x` **`+1.54 pp`** | 非 Claude 未严测；**`<3 pp` 无环境分差应质疑** |
| **16 并行 C 编译器** | `Anth-18`（全文） | 16×`Opus 4.6`，两周断网，Rust stdlib | 无同成本对照 | ~2,000 会话、**20 亿输入 / 1.4 亿输出**、**`<\$20,000`**、~10 万行 Rust、**99%** 通过率 | 16-bit >60 KB 回退 GCC；缺完整汇编/链接器；全优化慢于 GCC 关优化 |
| **RetroForge vs DAW** | `Anth-10`（L103–253） | 游戏编辑器（`4.5` V1）vs DAW（`4.6` V2） | Solo 20m/`\$9` vs V1 6h/`\$200` | V2 3h50m / **`\$124.70`**（Build **91.3%** / QA **8.3%** / Planner **0.4%**，3 轮） | **三重混杂**（模型/任务/框架全变），禁单归因去 Sprint |
| **沙盒降弹窗 / 注入红队** | `Anth-13` / `Anth-15` | 内部沙盒；Gray Swan (`4.7`)；2026.02 钓鱼；遥测 | 无沙盒；单次注入 | 弹窗 **`-84%`**；Gray Swan **`~0.1%→5%–6%`**；钓鱼 **`24/25`**；手动批准率 **~93%** | 93%/-84% 缺样本分母；24/25 为单样本受控 |
| **Auto mode 分类器** | `Anth-14`（`Results`） | 正常 `n=10,000`；真实越界 `n=52`；合成外泄 `n=1,000` | Stage 1 单阶段 | FPR **`8.5%→0.4%`**；真实 FNR **`6.6%→17%`**；合成 FNR **`1.8%→5.7%`** | `n=52` 极小（1 条≈2pp）；不替代高危人工审查 |
| **1,053 人审批实验** | `Anth-23`（回引 2026.08） | `1,053` 付费测试者；中途换 1 次明显危险命令 | 人工审批 | 人工识破 **`~14%`** vs Auto mode **`89%`** | 人为植入命令，**禁外推线上事故率或混算 93%** |
| **Managed Agents TTFT** | `Anth-11`（L80–84） | 托管会话首字等待 | 单容器耦合 | **`p50 -~60%`**；**`p95 >90%`** | 未拆无沙盒占比与预热基线；等待可能后移 |
| **Scion VCS 迁移** | `Anth-20`（`20-01`/`05`/`06`） | `2,500→>30,000`/天（峰 30,401）；CI ~2,500 万/天 | 旧 Git 镜像集群 | 7 人 5 月；占用 **`1/200`**、命中 **`>99%`**、CI 释 **`25% CPU`**；`status` ×207、`worktree` ×84、Agent VCS `34m→3.7m` | 正文称 CI “两数量级”，图 `20-06` 中位实 **×8.0–×8.8** |
| **Messages API 迁 Rust** | `Anth-19`（图 6/15/16） | 流量 **~1,800×**；~700 集成测试；生产影子与切换 | Python；局部重写(-8%–10% CPU) | 弱化断言 **>100 条**；4 月测试 `98%` vs 输入匹配 `24%`（→**99.6%**）；**单区域 CPU -~70%、全生产内存 ->80%、短窗中位 TTFT -~20%** | TTFT 在仍几乎全 Python 时已先降；99.6% 仅限输入路径 |
| **记忆与 Dreaming** | `Anth-24`（Fig 4–15） | Pokémon 10k 步；Stainless 35 万文件/25 题；并购 24 题；LAB 57 条款 | 裸跑/纯 Search/共享表 | `3.7` 413 文件/1 徽章 vs `Fable 5` 9 文件/4 徽章；Stainless `53%` vs **Wiki+Search `54%→61%`**（省 ~20k/题）；并购 **`87% vs 73%`**；LAB **`41/57→57/57`**；修 9 断链/3 新页 | Pokémon 单次运行；未报 128 轮构库总成本 |
| **Unhobbling 减负税** | `Anth-21`（Fig 2–10） | 模拟客服 **44 单**；倒计时 **90 单**；Claude Code；FLT 1,000 Agent | 无反模式；40k；Prove2Me | 验证仪式 **`+~23%`**；逐调用审查 **`+~89%`**；强制委派 **`+~55%`**；助推词 **`+~11%`**；6k vs 40k **`37/90 vs 90/90`**；删 **>80%** 提示词无损；FLT 输出 Token **`1/3`**；8 合成反模式 **`-23%` 成本 / `+0.8 pt`** | 基准小；FIG 10 为“先种病再治病”（测 8/9）；**FLT 含双重混杂** |
| **折叠子代理 & 评审失控** | `Anth-22` / `Anth-23` | 某客户对比；示例客服；单内部 PR | 多 Agent；人工略 Nit | 单主循环**约快 `2×`**；折叠回归 **`1/2`** 漏物流；单 PR **`>50 轮`** | 匿名个案与极小样本，仅作方向性证伪 |

---

## 7. 视角盲区、成熟度边界与未决问题

### 7.1 产品与技术能力成熟度状态表

| 能力 / 产品 / 研究 | 来源 ID | 成熟度状态 | 关键约束与范围 |
|---|---|---|---|
| Contextual Retrieval / Prompt Caching | `Anth-04` | **GA** | API 成熟；本文未公开端到端答对率 |
| Auto mode / `claude-api` 审计工具链 | `Anth-14`/`21`/`22`/`23` | **GA** | Auto mode 2026-08 默认开启，仍约 17% FNR（03 口径）；审计后须跑 Evals |
| Agent Skills（`agentskills.io`） | `Anth-08`/`22`/`23` | **GA（开放标准）** | 缺机器可读权限声明与百级冲突治理规范 |
| Claude Code Cloud & Network secrets / Cowork | `Anth-13`/`15`/`23` | **GA** | Cloud 不支持纯 API key/ZDR/CMEK；Cowork EDR 仅拉取式 OTLP |
| Claude Code Dynamic Workflows（`ultracode`） | `Anth-25` | **GA / Preview** | 最佳实践演进中，强依赖强模型，JS 签名未全文公开 |
| Scion VCS / Antique / Rust Messages API | `Anth-19`/`20` | **GA（仅内部自用）** | 明确不对外产品化，仅输出架构与 RPC 思想 |
| Advanced Tool Use（Search / PTC / Examples） | `Anth-06` | **Beta** | `betas=["advanced-tool-use-2025-11-20"]`；并发写恢复须自建 |
| Claude Managed Agents（含自动化调度） | `Anth-11`/`21`/`26` | **Beta** | 缺跨外部副作用的分布式事务与幂等锁 |
| Claude Code Projects / PR Steward / Approvals | `Anth-23` | **Beta** | Project Thread **不读 `.claude/settings.json`**；并发上限仅软请求 |
| 本地 OS 沙盒（`/sandbox` & `sandbox-runtime`） | `Anth-13`/`15`/`23` | **Beta / Experimental** | 无原生 Windows；明确“isn't a security boundary” |
| Scheduled tasks（`/schedule`） | `Anth-23` | **Preview** | Research Preview 阶段，须配受保护 CI |
| 16 并行 C 编译器 / FLT 1,000-Agent / Dreaming | `Anth-18`/`21`/`24` | **Experimental / Prototype** | 高成本/静态快照验证，缺动态多租户生产验证 |
| Confidential Inference via Trusted VMs | `Anth-16` | **Research Paper / Prototype** | Pattern Labs 联合草图，API Server 未覆、零性能数据 |

### 7.2 五大系统性盲区与未决问题

1. **端到端总账本缺位**：几乎所有大案（`Anth-02`/`04`/`06`/`11`/`18`/`19`/`24`）均缺同口径总算力/人力/冲突重试与回本周期（需借 `MiniMax-01` 等独立标尺横评）。
2. **强绑定前沿模型与充裕预算**：做减法、自组织 SQL、免锁合并均暗含 `Opus 4.5→5.5 / Fable 5–5.2`，小模型与严控成本团队的分层拐点仍缺实证。
3. **跨入口配置分裂**：规则分散在 5+ 独立平面（个人/仓库/Cloud/GitHub/`REVIEW.md`），且 Project Thread 绕过仓库 settings，缺单一真相源。
4. **不可逆外部副作用事务层留白**：`Anth-11` 未解崩溃后外部防重，`Anth-26` 靠 Prompt+文本台账仍有竞态与 `state` 记忆投毒。
5. **非编码/主观/多租户领域稀疏**：最强证据集中在有外部 Oracle 的软件与数学工程；多角色权限共享记忆、实时 EDR 合规与无标准答案决策仍属早期。

---

## 8. 对照现行「一全两精」的厂商级纠偏与补强清单（A/B/C 分级）

> **分级**：`A-纠偏` = 事实/归因/口径/日期错误必须修；`B-重大补全` = 整块缺失核心机制或实证；`C-细节增强` = 陷阱/参数/边界补强。

| 分级 | 来源 ID | 目标书与章节 | 现行三书问题或缺失 | 具体修订建议 |
|---|---|---|---|---|
| **A-纠偏** | `Anth-01` | `01-全景全书` §1.1（L89–92）、§4.1（L429–437） | 混入非原文判据；把 ACI 全归 `Anth-05`；L437 误将 `Anth-01` 并入“通用原语 vs 窄工具” | 还原保守原始判据与单次调用起点；§4.1 增补“ACI 源头（`Anth-01` 附录 2）”，修正 L437 语境 |
| **A-纠偏** | `Anth-21` | `01-全景全书` §5.5（L595）、§2.3（L260） | **重大错误**：写 FLT 将 `Prove2Me` 替换为“Git + **简单队列**”（实为 **Git + 共享 SQL 5 类表供 1,000 Agent 读写**），漏输出 Token 降为 1/3 与双重混杂；§2.3 误归为“目录地图” | 修正为 Git + 共享 SQL 五表，标明 1/3 Token 与“复用前轮+升早期 Fable 5.2”混杂；§2.3 改为“删 >80% 提示词” |
| **A-纠偏** | `Anth-22` | `01-全景全书` §1.4（L126–156、L1091） | **计数与漏项错误**：正文与索引均写“四类/四大失效”，漏第 5 类 **Latency（客户单主循环约快 2×）**；保留判准第 3 条漏“**工具选择困难或提示词冲突**” | 改为 **5 类失效**并补 `~2×` 口径；按 L48 还原 3 条保留判准与工具内明文拒绝权限 |
| **A-纠偏** | `Anth-23` | `03-工程精要` §6.1/§6.4；`01-全景全书` §5.5/§7.3 | 未写 **Stop Hook `exit 1` 误判放行陷阱**，漏 **`.claude/settings.json` 仅从启动目录加载**与 Bash/Read Deny 绕过面 | 显式写明须把 `exit 1` 转 `exit 2`、保留 `echo "Checks failed"`、10 分钟超时与 4 大绕过面 |
| **A-纠偏** | `Anth-10` | `01-全景全书` §5.5（L593） | 3 处错误：① 写 `4.6` 才消 Context Anxiety（实 **`4.5`/V1**）；② 写“仅留 Evaluator”（实 **Planner+Evaluator**）；③ 写“\$124.70 一次性建成”（实 **3 轮 Build+QA** 且漏混杂） | 统一修正并回填成本构成（91.3%/8.3%/0.4%）与三重混杂提醒 |
| **A-纠偏** | `Anth-19`/`20` | `01-全景全书` §8.4（L932） | 将全司日合并 `2,500→30,000+` 与 `80%+ Claude 编写` 并署 `Anth-19、20`（前者仅出 `Anth-20`，后者出 `Anth-19`） | 拆分归属并标注 `Anth-19` 图 16 为 API Rust **双周**合并量 |
| **A-纠偏** | `Anth-07` | `01-全景全书` §4.2（L457）；`03` §3.2（L209） | 把 `150,000→2,000` Token 错归为逐字稿/万行表收益（实测**按需读 `./servers/*.ts` 定义**） | 严格区分三个原文数字对象并标“示例非基准” |
| **A-纠偏** | `Anth-05` | `01-全景全书` §4.1（L429–434） | 将 SWE-bench 错归 Agent 自动改工具；称“效率超人”（仅报准确率）；Asana 示例方向写反；挤掉第 5 原则 | 修正归属、字段与 Asana 示例，恢复五原则完整结构 |
| **A-纠偏** | `Anth-24` | `01-全景全书` §3.3（L360–370） | 把“四类记忆/相对时间词”误署 `Anth-24`；将 `Fable 5` 与 `Opus 5.5` 并写为 9 文件/4 徽章 | 拆分四分类出处；分开表述 `Fable 5`（9 文件/4 徽章）与 `Opus 5.5`（通关） |
| **A-纠偏** | `Anth-26` | `01-全景全书` §8.1（L900–906、L1095） | 把编者延伸 `Draft-first`/心跳告警署为原文铁律（原文实**无审批直发**）；写“冻结并中断告警”（实仅冻失败源继续出简报） | 严格区分原文六律与编者加固建议 |
| **A-纠偏** | `Anth-08`/`09`/`14`/`16` | `01-全景全书` §4.3/§5.1/§7.4/§7.5 | `Anth-08` 几十→`~100`；`Anth-09` 补脚注 `[^1]` 并去 Playwright；`Anth-14` 固定模板与三槽位写反；`Anth-16` 补过渡期 Hypervisor 前提 | 逐条回调至原文精确定义 |
| **A-纠偏** | `Anth-02`/`03`/`12`/`17`/`18` | `01-全景全书` 多节 | `Anth-02` 实测→估计；`Anth-03` 去“压倒性优势”；`Anth-12` 去饱和 `95%–100%` 硬值；`Anth-17` Prompt→Harness 且去磁盘；`Anth-18` `--fast` 互检→单确定跨随机 | 批量校准口径措辞 |
| **A-纠偏** | `Anth-14`/`15`/`16`/`19`/`20` | `docs/专题/Anthropic-工程导读.md` | **5 处元数据误差**：`16` 日期 `2026-09-25`→`2025-06-18`；`15` `2026-04-30`→`05-25`（补 `across products`）；`19` `10-13`→`11-25`（去 `with Claude`）；`20` `11-11`→`10-13`（`at Anthropic`）；`14` `03-24`→`03-25` | 同步 `raw/` frontmatter 真实日期与原题 |
| **B-重大补全** | `Anth-21` | `01` §0.2/§5.5/§10.1；`02`/`03` | 漏 +23%/+55%/37 vs 90/+11% 四组量化、`effort`、`claude-api` 审计命令与报错信箱 | 全量补入 9 大反模式税表、审计闭环与 Opus 5.5 迁移尖锐点 |
| **B-重大补全** | `Anth-23` | `01` §4.3/§7.3/§7.4/§8.4；`02`/`03` | 缺 `on-stop.sh` 契约、Deny 4 绕过、`autoMode` 四字段、Cloud 四配置、Ship 三件套、双受众盘点 Prompt | 补为可直接执行的加固清单与可见失败演练 UX |
| **B-重大补全** | `Anth-04`/`15`/`24` | `01`/`02`/`03` | `04` 漏 `3.5%` 强基线与 ArXiv 零增益；`15` 漏 Cowork `api.anthropic.com` MITM 修复与 6 分层；`24` 漏 LAB `41/57→57/57` 与 9 断链 | 补齐核心反例、安全拓扑与 Dreaming 第 4/5 项能力 |
| **B-重大补全** | `Anth-06`/`11`/`12`/`13`/`17`/`18`/`19`/`20`/`25`/`26` | `01`/`02`/`03` | 分别缺：`11` 六接口、`13` 双协议代理+`Git proxy`、`20` 三级隔离缓存+Superfans、`25` 6 模式/JS 三原语/`Quarantine`、`26` MCP 缺工具+`budget_reached`、`12` 瑞士奶酪与 CORE-Bench；`02-产品精要` 对 11 篇正文零引用 | 按 §3 对应模块补齐机制，并在 `02` 填补零引用空白 |
| **C-细节增强** | 全部 26 篇 | 「一全两精」 | 缺失多项关键工程参数、图示口径张力（`Anth-04` 未限定 RRF、`Anth-05` `05-05` 截断瑕疵、`Anth-07` Schema 不一致、`Anth-12` 2019 PDF 误链、`Anth-20` 图/文两数量级张力、`Anth-26` `seed-preferences.sh` 坑） | Phase 3 修订时逐条加注口径尾注与避坑提示 |

---

## 9. 篇目全覆盖映射与分角色阅读路线

### 9.1 全部 26 篇精确映射总表（按时间升序）

| 序号 | ID | 发布日期 | 代际 | 中文标题 | 架构域 | 精读与原文链接 |
|---:|---|---|---|---|---|---|
| 1 | `Anth-04` | 2024-09-19 | E1 | 上下文检索如何减少遗漏 | D3, D2, D9 | [精读](../articles/anthropic/Anth-04-contextual-retrieval.md) ｜ [原文](../../raw/anthropic/04-contextual-retrieval.md) |
| 2 | `Anth-01` | 2024-12-19 | E1 | 如何构建有效的 Agent | D1, D2, D4 | [精读](../articles/anthropic/Anth-01-building-effective-agents.md) ｜ [原文](../../raw/anthropic/01-building-effective-agents.md) |
| 3 | `Anth-02` | 2025-06-13 | E1 | 如何搭建多 Agent 研究系统 | D1, D2, D6, D9 | [精读](../articles/anthropic/Anth-02-multi-agent-research-system.md) ｜ [原文](../../raw/anthropic/02-multi-agent-research-system.md) |
| 4 | `Anth-16` | 2025-06-18 | E1 | 用可信虚拟机保护推理数据 | D7 | [精读](../articles/anthropic/Anth-16-confidential-inference-trusted-vms.md) ｜ [原文](../../raw/anthropic/16-confidential-inference-trusted-vms.md) |
| 5 | `Anth-05` | 2025-09-11 | E2 | 如何与 Agent 一起改进工具 | D4, D6, D2 | [精读](../articles/anthropic/Anth-05-writing-tools-for-agents.md) ｜ [原文](../../raw/anthropic/05-writing-tools-for-agents.md) |
| 6 | `Anth-03` | 2025-09-29 | E2 | 如何为 Agent 设计有效的上下文 | D2, D3, D5, D9 | [精读](../articles/anthropic/Anth-03-effective-context-engineering-for-ai-agents.md) ｜ [原文](../../raw/anthropic/03-effective-context-engineering-for-ai-agents.md) |
| 7 | `Anth-08` | 2025-10-16 | E2 | 用 Agent Skills 封装专业经验 | D4, D2, D7, D6 | [精读](../articles/anthropic/Anth-08-equipping-agents-for-the-real-world-with-agent-skills.md) ｜ [原文](../../raw/anthropic/08-equipping-agents-for-the-real-world-with-agent-skills.md) |
| 8 | `Anth-13` | 2025-10-20 | E2 | 用沙箱减少 Claude Code 的权限弹窗 | D7, D4, D5, D9 | [精读](../articles/anthropic/Anth-13-claude-code-sandboxing.md) ｜ [原文](../../raw/anthropic/13-claude-code-sandboxing.md) |
| 9 | `Anth-07` | 2025-11-04 | E2 | 用代码更高效地调用 MCP 工具 | D4, D2, D7, D9 | [精读](../articles/anthropic/Anth-07-code-execution-with-mcp.md) ｜ [原文](../../raw/anthropic/07-code-execution-with-mcp.md) |
| 10 | `Anth-06` | 2025-11-24 | E2 | Claude 的高级工具调用 | D4, D2, D9, D1 | [精读](../articles/anthropic/Anth-06-advanced-tool-use.md) ｜ [原文](../../raw/anthropic/06-advanced-tool-use.md) |
| 11 | `Anth-09` | 2025-11-26 | E2 | 如何让 Agent 跨会话接力工作 | D5, D2, D6 | [精读](../articles/anthropic/Anth-09-effective-harnesses-for-long-running-agents.md) ｜ [原文](../../raw/anthropic/09-effective-harnesses-for-long-running-agents.md) |
| 12 | `Anth-12` | 2026-01-09 | E2 | 如何评测 AI Agent | D6, D5 | [精读](../articles/anthropic/Anth-12-demystifying-evals-for-ai-agents.md) ｜ [原文](../../raw/anthropic/12-demystifying-evals-for-ai-agents.md) |
| 13 | `Anth-17` | 2026-02-05 | E3 | 运行环境对编程评测有多大影响 | D6, D5 | [精读](../articles/anthropic/Anth-17-infrastructure-noise.md) ｜ [原文](../../raw/anthropic/17-infrastructure-noise.md) |
| 14 | `Anth-18` | 2026-02-05 | E3 | 多个 Claude 如何并行开发 C 编译器 | D8, D5, D6, D1 | [精读](../articles/anthropic/Anth-18-building-c-compiler.md) ｜ [原文](../../raw/anthropic/18-building-c-compiler.md) |
| 15 | `Anth-10` | 2026-03-24 | E3 | 长周期应用开发的 Harness 设计 | D5, D1, D6, D2 | [精读](../articles/anthropic/Anth-10-harness-design-long-running-apps.md) ｜ [原文](../../raw/anthropic/10-harness-design-long-running-apps.md) |
| 16 | `Anth-14` | 2026-03-25 | E3 | Claude Code 自动审批如何判断风险 | D7, D1, D6, D9 | [精读](../articles/anthropic/Anth-14-claude-code-auto-mode.md) ｜ [原文](../../raw/anthropic/14-claude-code-auto-mode.md) |
| 17 | `Anth-11` | 2026-04-08 | E3 | 托管 Agent 如何扩展与恢复 | D5, D7, D2, D8 | [精读](../articles/anthropic/Anth-11-managed-agents.md) ｜ [原文](../../raw/anthropic/11-managed-agents.md) |
| 18 | `Anth-15` | 2026-05-25 | E3 | 不同产品如何限制 Claude 的操作范围 | D7, D4, D5 | [精读](../articles/anthropic/Anth-15-how-we-contain-claude.md) ｜ [原文](../../raw/anthropic/15-how-we-contain-claude.md) |
| 19 | `Anth-25` | 2026-06-02 | E3 | Claude Code 如何按任务生成工作流 | D1, D2, D7, D8 | [精读](../articles/anthropic/Anth-25-dynamic-workflows-claude-code.md) ｜ [原文](../../raw/anthropic/25-dynamic-workflows-claude-code.md) |
| 20 | `Anth-26` | 2026-10-08 | E4 | 如何让 Agent 自动化任务可靠运行 | D3, D5, D7, D8 | [精读](../articles/anthropic/Anth-26-building-effective-agent-automations.md) ｜ [原文](../../raw/anthropic/26-building-effective-agent-automations.md) |
| 21 | `Anth-20` | 2026-10-13 | E4 | 为高并发开发重新设计版本控制 | D8, D5, D7, D9 | [精读](../articles/anthropic/Anth-20-redesigning-source-control.md) ｜ [原文](../../raw/anthropic/20-redesigning-source-control.md) |
| 22 | `Anth-22` | 2026-10-22 | E4 | 什么时候该把子 Agent 并回主循环 | D1, D2, D4, D6 | [精读](../articles/anthropic/Anth-22-fold-subagents-into-main-loop.md) ｜ [原文](../../raw/anthropic/22-fold-subagents-into-main-loop.md) |
| 23 | `Anth-24` | 2026-11-06 | E4 | Agent 记忆由什么组成 | D3, D2, D6, D9 | [精读](../articles/anthropic/Anth-24-components-of-agent-memory.md) ｜ [原文](../../raw/anthropic/24-components-of-agent-memory.md) |
| 24 | `Anth-19` | 2026-11-25 | E4 | 将 Messages API 迁移到 Rust | D6, D8, D5, D7 | [精读](../articles/anthropic/Anth-19-migrating-api-to-rust.md) ｜ [原文](../../raw/anthropic/19-migrating-api-to-rust.md) |
| 25 | `Anth-21` | 2026-12-08 | E4 | 何时该给 Agent 的 Harness 做减法 | D1, D4, D5, D9 | [精读](../articles/anthropic/Anth-21-unhobbling-agent-harnesses.md) ｜ [原文](../../raw/anthropic/21-unhobbling-agent-harnesses.md) |
| 26 | `Anth-23` | 2026-12-16 | E4 | 重新审视 Claude Code 的最佳实践 | D2, D5, D7, D8 | [精读](../articles/anthropic/Anth-23-rethinking-claude-code-best-practices.md) ｜ [原文](../../raw/anthropic/23-rethinking-claude-code-best-practices.md) |

### 9.2 三条分角色阅读路线

1. **产品经理与 AI 负责人**：`Anth-01` → `Anth-21` → `Anth-22` → `Anth-12` → `Anth-14`/`15` → `Anth-26`（先判断是否需要 Agent、破除旧反模式、定 `pass@k`/`pass^k` 与审批/静默失败 UX）。
2. **Agent 系统与平台架构师**：`Anth-03` → `Anth-05`/`06`/`07`/`08` → `Anth-11` → `Anth-24` → `Anth-25` → `Anth-20`/`19`（打通工具/Skills 四件套、三元解耦、Dreaming 记忆、动态编排与研发底座）。
3. **安全、基建与研发效能工程师**：`Anth-13` → `Anth-14` → `Anth-15` → `Anth-23` → `Anth-26` → `Anth-17` → `Anth-16`（完整掌握沙盒/分类器/MITM 代理、Stop Hook `exit 2` 与 Deny 绕过面、自动化防静默故障与基建噪声校准）。
