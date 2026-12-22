---
vendor: "Google Cloud"
corpus_count: 8
date_span: "2026-02-26 至 2026-11-13"
eras_covered:
  - "E3 (2026.02–2026.06)"
  - "E4 (2026.08–2026.12)"
primary_domains:
  - "D1-编排与控制流"
  - "D2-循环与上下文工程"
  - "D3-检索与长期记忆"
  - "D4-工具与技能接口"
  - "D5-长程框架与运行时"
  - "D7-安全沙盒与授权遏制"
source_ids:
  - "Goog-03"
  - "Goog-02"
  - "Goog-04"
  - "Goog-08"
  - "Goog-07"
  - "Goog-05"
  - "Goog-06"
  - "Goog-01"
completed_at: "2026-12-21"
status: "phase2-complete"
---

# Google Cloud Agent 体系纵深与企业落地（2026.02–2026.11 · 8 篇全量梳理）

> **贯穿主轴**：**企业级确定性约束 + 结构化数据语义层 + 云原生 microVM 算力底座 + 四级可叠加开发阶梯**。全文强制区分 **GA / Beta / Preview / Public Preview / Coming Soon / Research Paper**；且先立证据底线——**全部 8 篇语料均无公开可复现的受控定量基准**，核心价值在于架构边界、治理模型与基础设施第一性原理。

---

## 1. 厂商世界观、产品矩阵与技术底座总览

### 1.1 第一性原理：把概率模型关进确定性云底座

区别于 Anthropic「随模型变强松绑脚手架」与 OpenAI「Codex 仓库护栏 + 托管 API」，Google Cloud 2026 年的核心世界观是**「基础设施决定信任上限」**，由三条公理互锁：

1. **错误是必然前提，确定性必须外置**：结构化查询五步串联在单步 `90%` 下端到端仅剩 `59%`（`80%` 跌至 `33%`，`Goog-04`），须把口径与排序固化为语义本体、蓝图与存储过程；间接注入无法全靠模型拦住（`Goog-06`），沙盒假设 guest `root` 已失守仍须零凭据、无直连网口；自主编码将约束从 Prompt 左移至仓库文档、Linter、测试与上游评测（`Goog-07`）。
2. **数据不搬迁，上下文是一等代码**：私有语义分散且漂移，故将数据库上下文视作可版本化代码（`Goog-04`），并用 `Knowledge Catalog`（Preview，`Goog-05`）构建带引用与置信度闸门的自学习闭环；网络侧经 `PSC + VPC-SC` 坚持**不搬迁数据、不开防火墙端口**（`Goog-06`）。
3. **入口低门槛、底层不锁定、算力按等待态重构**：开发入口从低代码到纯代码铺成四级可叠加阶梯（`Goog-08`），靠 `MCP`、`A2A`、`OKF`、`google/skills`、`SPIFFE` 降低锁定；算力层针对「大多数 Agent 大部分时间都在等待」重构出单租户 microVM 底座 `ACE`（内部运行，待外部 Preview，`Goog-06`）。

### 1.2 全栈体系架构图（含成熟度标签）

```mermaid
flowchart TB
    subgraph L1["层 1：四级可叠加开发阶梯 (Goog-08 / Goog-07 / Goog-01)"]
        R1["Rung 1: Agent Studio (low-code 低代码 · GA)"]
        R2["Rung 2: Managed Agents + Interactions API (新发布 · A2A/治理 Coming Soon)"]
        R3["Rung 3: Antigravity 2.0 / CLI / SDK + /boost (GA · 兼容 Claude Code/Cursor)"]
        R4["Rung 4: ADK 2.0 图/动态/协作工作流 (GA · Kotlin Beta)"]
    end

    subgraph L2["层 2：协议、技能与结构化语义层 (Goog-03 / Goog-04 / Goog-05)"]
        P1["MCP (数据源/无状态工具) + A2A (跨框架协作)"]
        P2["google/skills (19k+ stars) + Skill Registry (Public Preview)"]
        P3["QueryData 三支柱 (Ontology / Blueprints / Value Searches · GA)"]
        P4["Knowledge Catalog + Studio (Preview · OKF 开放格式)"]
    end

    subgraph L3["层 3：统一治理与评测控制面 (Goog-03 / Goog-06 / Goog-08 / Goog-01)"]
        G1["Agent Registry (目录)"]
        G2["Agent Identity (四重身份)"]
        G3["Agent Gateway (飞行换票 + PSC/VPC-SC)"]
        G4["Eval Suite (轨迹四维 / 合成用户 / Mock API / Autoraters)"]
    end

    subgraph L4["层 4：Harness 与 ACE microVM 底座 (Goog-02 / Goog-06)"]
        C1["Agent Harness (沙盒外物理分离)"]
        C2["ACE 单租户 microVM (内部运行 · 待 Preview)"]
        C3["空闲挂起 Checkpoint + DAX/CoW 内存去重"]
        C4["三层存储 (Ephemeral / Read-only+FUSE / Persistent Hyperdisk)"]
        C5["Titan / Titanium IPU + dm-verity + virtio-vsock 无网卡"]
    end

    subgraph L5["层 5：企业数据与云服务 (Goog-02 / Goog-04 / Goog-05)"]
        D1["AlloyDB / Cloud SQL (PG/MySQL) / Spanner / BigQuery"]
        D2["Cloud Run / Pub/Sub / GCS / Agent Search / Logging / Workspace"]
    end

    R1 --> P1
    R2 --> P1
    R3 --> P2
    R4 --> P1
    R4 --> P2
    P3 --> D1
    P4 --> P3
    P4 --> D2
    L1 --> C1
    L2 --> G1
    C1 --> C2
    C1 --> G3
    G1 --> G2
    G2 --> G3
    C2 --> C3
    C2 --> C4
    C2 --> C5
    G3 --> L5
    C4 --> D2
    G4 -.-> L1
    G4 -.-> P4
```

### 1.3 语料体裁分布（先看证据硬度）

- **概念导航与指南（3 篇）**：`Goog-03`（Kaggle 5 份白皮书导读，含 2026-09 注记）、`Goog-02`（滚动更新的 `Discover` 页，页首标 `Last updated: 10/15/2026`）、`Goog-01`（定性设计模式选型指南）。
- **产品发布与方法论（3 篇）**：`Goog-04`（QueryData 上下文三支柱）、`Goog-08`（I/O '26 平台路线）、`Goog-05`（Knowledge Catalog 自学习 Preview 发布）。
- **工程对谈与架构深潜（2 篇）**：`Goog-07`（*Agent Factory* 对谈 + ADK 演示 + 三层栈）、`Goog-06`（两位 Distinguished Engineer 联署的 ACE 底层长文）。

---

## 2. 时间轴与代际演进脉络

语料覆盖 **2026-02-26 至 2026-11-13**，横跨 **`E3`**（概念定界与四级阶梯，4 篇）与 **`E4`**（左移护栏、自学习语义、硬件底座与模式收敛，4 篇）。

```mermaid
flowchart LR
    subgraph E3["E3 (2026.02–2026.06)：定界 · 语义 · 阶梯"]
        direction LR
        G03["Goog-03 (02-26)\n五维蓝图 / MCP+A2A\n轨迹四维 (09 更新注记)"]
        G02["Goog-02 (03-01)\nHarness vs 编排框架\n五模式 (10-15 更新)"]
        G04["Goog-04 (04-11)\nQueryData 三支柱\n90%^5=59% 算例"]
        G08["Goog-08 (05-20)\nI/O '26 四级阶梯\nADK 2.0 / Coming Soon"]
        G03 --> G02 --> G04 --> G08
    end

    subgraph E4["E4 (2026.08–2026.12)：左移 · 自愈 · 底座 · 收敛"]
        direction LR
        G07["Goog-07 (09-25)\nShift Left 五级阶梯\n三层栈 / ADK Hook"]
        G05["Goog-05 (10-23)\nKnowledge Catalog\n自学习 (Preview) / OKF"]
        G06["Goog-06 (10-23)\nACE microVM 深潜\n三层存储 / 错峰池"]
        G01["Goog-01 (11-13)\n四维模式选型指南\n单+8多 / ADK 三工作流"]
        G07 --> G05 --> G06 --> G01
    end

    E3 --> E4
```

- **`E3` 主线**：`Goog-03` 搭五维上线框架 → `Goog-02` 收束运行时 Harness 边界 → `Goog-04` 切入结构化数据语义精度 → `Goog-08` 在 I/O '26 将 Vertex AI 演进为 **Gemini Enterprise Agent Platform** 并发布四级阶梯，但坦承多项集成仍在 `Public Preview` / `Beta` / `Coming Soon`。
- **`E4` 主线**：`Goog-07` 把工程杠杆压向 Shift Left 与快模型多跳栈 → 同日发布的 `Goog-05` 与 `Goog-06` 构成「**上层自学习语义 + 底层 microVM 算力**」双翼，分别补齐 `Goog-04` 静态维护难题与 `Goog-08` 临时沙盒黑盒 → `Goog-01` 收束为架构师模式选型总表。

---

## 3. 核心技术架构与工程实践纵深

### 3.1 运行时边界、双协议栈与 Shift Left 护栏

- **`Agent Harness` vs 编排框架（`Goog-02`）**：编排框架关注**编码期开发体验**（串 Prompt 与数据源）；Harness 关注**运行时控制环境**（持续运行、进度监控、权限检查点、状态/记忆与错误恢复）。FAQ #2 设反过度设计门槛：仅靠固定提示词/训练数据问答的基础 Chatbot **无需**完整 Harness。五类云上参考模式：`BigQuery/Spanner`（SQL 校验 + 用户身份边界）、`Cloud Run`（无服务器微服务）、`Cloud Storage/Agent Search + IAM`（检索前细粒度过滤）、`Logging/Monitoring`（分诊并**仅建议修复**）、`Pub/Sub`（多 Agent 状态交接）。
- **三要素与三种渐进 Harness（`Goog-07`）**：`AI Agent = LLM + Agent Harness` 出自 **`Goog-07`**（非 `Goog-02`）。Billy Jacobson 归纳三个核心决策——`Looping`（轮数与退出条件）、`Tools`（访问边界与时机）、`Memory`（检索与压缩），并演示：**Linear**（单次确定性）、**Closed-Loop**（单测堆栈回填工作记忆，硬设 **5 轮上限**）、**ADK Guardrail**（复用 ADK + 原生上下文压缩 + **Shell 预执行拦截 Hook** 拦删库/递归删/未授权 `git push`）。
- **双协议边界（`Goog-03` / `Goog-02` / `Goog-08`）**：**`MCP`** 界定为外部数据源与**无状态工具**（解决传统 API 缺动态上下文）；**`A2A`** 界定为跨框架能力发现、交互协商与结构化消息。但面对 `Goog-06` 中的浏览器/终端持久工作区，2026 年底实务须用「MCP 传无状态/幂等契约 + 外挂持久工作区托管状态」。
- **`Shift Left` 五级阶梯与三层开发栈（`Goog-07`）**：`临时改 Prompt < 仓库文档 (AGENTS.md) < 自动化 Linter < 自动化测试 < 上游评测 (Upstream Evals)`。附两项可落地细节：① **Markdown 链接锚点下置**（正文块正下方而非行内）缓解 *lost in the middle*；② 优先标准 CLI 卸下模型脑力负担。Smitha Kolan 推荐三层栈：`Gemini 3.8 Flash`（应对每任务 **20–60 跳**的延迟成本复利）+ `Antigravity + /boost`（并行子代理 + **改前独立审计 pass**）+ `google/skills`（`19,000+` stars / `100+` 领域包）。

### 3.2 结构化数据语义层：`QueryData` 三支柱与 `Knowledge Catalog` 自愈

#### `Goog-04`：Context-as-Code 三支柱（`QueryData` · 覆 AlloyDB / Cloud SQL PG·MySQL / Spanner）
面对 `"Riverside houses close to good schools"`，Gemini 默认 SQL（`school_ranking <= 5 ORDER BY proximity_miles ASC`）语法合法却偷懒拍了硬阈值与纯距离排序。`QueryData` 用三支柱收紧确定性：
1. **`Schema Ontology`（语义本体）**：库级（覆盖域与风险）、表级（仅当前在售）、列级（`proximity_miles` 单位英里、参照学区学校）三级线索，支持自动生成描述与样本值。
2. **`Query Blueprints`（查询蓝图）**：
   - **`Templates`**：整句意图 ↔ 参数化 SQL；将 A/B 实验打磨的复杂排序下沉为**数据库存储过程**（如 `school_score("school_ranking", "proximity_miles")`），把意图理解（概率）与业务计算（确定性）干净解耦，并向 HITL 解释查询解读口径。
   - **`Facets`**：原子意图（如 `"Property price between $1 and $2"`）↔ 带表别名约束的 SQL 片段（`T."price" BETWEEN $1 AND $2`），缓解模板组合爆炸。支持 JSON 手写或 **Gemini CLI** 从例句+目标 SQL 生成。
3. **`Value Searches`（值检索实体消歧）**：依托数据库内置**向量 + 文本混合检索**。`"Westwod''s sold properties..."` 示例同时识别**拼写错误**（`Westwod` → `westwood`）与**跨实体碰撞**（`westwood` 既是经纪公司又是城市），把静默查错转为结构化消歧反馈。

#### `Goog-05`：自学习上下文富化与 `Context Sets`（`Preview`）
为解决千/百万级 Agent 下静态语义漂移，`Knowledge Catalog`（**Preview**）构建自愈闭环：
- **输入与 5 类制品**：按需/定时扫第一·第三方表 Schema + **GCS / Workspace / GitHub / Confluence / SharePoint** 非结构化源，产出业务定义、表列描述、Join 关系、黄金查询、任务级 Agent 指令；每次运行检测源漂移、退役过时定义并标出冲突。
- **PII 脱敏轨迹 4 类失败信号**：从 Gemini agents、BigQuery Conversational Analytics 与自定义 Agent 的脱敏轨迹（承诺**绝不用于训练 Google 模型**）捕捉 `ambiguous column lookups`、`ungrounded metrics`、`missing definitions`、`users rephrasing the same question`。
- **双闸门发布与回滚**：提案强制附**来源引用 + 置信度分数**；管理员设开关与阈值（**示例 `85%`**），凡低于阈值 OR 属**删除等敏感操作**均转 **Change Request** 队列（`Approve / Edit / Reject`）。上线前可跑自定义 **Evaluation Set** 回归，上线后保留软件式版本控制与一键回滚。
- **`Context Sets` 与 `Knowledge Studio`（Preview）**：允许同一指标（如 `net revenue`）在 **Sales 与 Finance Set 合法并存**；Agent 支持静态绑定或动态 Search；**IAM 控语义层 ≠ 底层数据权限**；基于 **OKF（Open Knowledge Format）** 导入导出防锁定。Studio 面板提供覆盖率地图、对话探索、Diff 审校与任务监控（**Token 用量、时长、调度与邮件通知**）。

### 3.3 四级可叠加开发阶梯与 `ADK 2.0` 原语（`Goog-08` / `Goog-01`）

| 阶梯 | 定位与哲学 | 核心组件 / 接口 | 控制流与安全特征 | 成熟度（以原文为准） |
|---|---|---|---|---|
| **Rung 1** | **Agent Studio**（**low-code 低代码**，非无代码） | 可视化工作台 + `Model Garden` + 连线 | 与下层共享**同一运行时**，降毕业成本 | 已集成（GA） |
| **Rung 2** | **Managed Agents API**（「管任务，不管机器」） | 配置面 `Managed Agents API`（`POST` 指令/Skills/工具）与调用面 `Interactions API` 分离 | 独享**临时 Google Cloud Sandbox**，注入 Skills / MCP / 服务端工具 | 新发布；**A2A 与治理安全集成 `Coming Soon`** |
| **Rung 3** | **Antigravity and friends**（多端同构 Harness） | 桌面端 2.0 + CLI + SDK（共享认证/上下文/技能/配置）；兼容 `Claude Code`/`Gemini CLI`/`Cursor` | 单提示派生并行子代理；三步锁企业云边界：**`Cloud OAuth` + `Project ID` + `Region`** | 扩展发布（GA） |
| **Rung 4** | **ADK 2.0**（代码优先、「低门槛、高上限」） | 统一图引擎（动态↔确定性滑块）+ Python `v2.0.0` 协作 + Dynamic + Kotlin + `Agents CLI` | **超过 2 条分支**迁图引擎；Dynamic 传强类型输出 + **自动子节点 checkpointing** | 图引擎 **GA**；**Kotlin `Beta`** |

- **ADK 三类工作流（`Goog-01`）**：`Graph-based`（声明式节点/边）、`Dynamic`（命令式 `if/while/for`/装饰器 + typed outputs + 自动子节点检查点）、`Collaborative`（自动为子代理生成 `delegation tools`）。
- **Python `v2.0.0` 协作三模式（`Goog-08`）**：`chat`（完整用户交互 + 手动返回父级）、`task`（**仅澄清时交互 + 自动返回父级**，原文评「最佳折中」）、`single-turn`（无交互 + 并行 + 自动返回）。
- **技能复用与 `Agents CLI`（`Goog-08`）**：`Skill Registry`（**Public Preview**，拟并入 `Agent Registry`）经 `SkillToolset` 跨层复用；`Agents CLI` 把 ADK/评测/部署/可观测/发布封装成编码 Agent 技能支持持续 `hillclimbing`。

### 3.4 `Agent Compute Engine`（ACE）：microVM 底座、存储与错峰调度（`Goog-06`）

`ACE`（内部行星级运行，**外部 Preview 规划中**）同时支撑 Gemini 个人版、Gemini for business、Antigravity 与评测/RL，破解传统 VM 启停慢（数秒至数分钟）与容器共享内核隔离弱的两难。与 Anthropic 三元分离不同，ACE 采用 **Harness/Sandbox 物理二元分离**（原文无统一外部 Session Log）。

- **九大安全支柱**（假设恶意注入已获 guest `root`）：① **Titan/Titanium IPU 硬件信任根**（私钥不入箱；IPU 介导实例绑定加密块挂载）② **`dm-verity` 只读不可变宿主机** ③ **单租户内存安全 microVM + 侧信道缓解** ④ **零秘密架构**（无持久密钥/Refresh Token，**禁访云元数据服务器**，仅本地下发短期公开 `SPIFFE`）⑤ **无标准网卡 + `virtio-vsock` IPC** ⑥ **IPU 线速加密 + `mTLS`** ⑦ **快照与块卷静态加密**（专用或 CMK 令牌）⑧ **持续 Fuzzing/红队/快补丁** ⑨ **Harness/Sandbox 物理分离**。
- **四重身份与离节点飞行换票**：传统人/服务二元扩为四重——**1. User**（仅平台认证）、**2. Delegated OBO**（仅存中心授权服务，绝不落节点）、**3. Workload `SPIFFE`**（**唯一入箱身份，严禁直调后端 API**）、**4. Workforce**（独立数字员工身份）。

```mermaid
sequenceDiagram
    participant Box as "ACE microVM (零凭据 · 仅持 SPIFFE)"
    participant Proxy as "宿主机本地无特权代理"
    participant GW as "离节点 Agent Gateway (PSC / VPC-SC)"
    participant API as "企业 API / Workspace / 私有库"

    Box->>Proxy: "1. 经 virtio-vsock 发出出向请求 (无标准网卡)"
    Proxy->>GW: "2. 绑定节点身份 + Titanium 证明，经 mTLS 转发"
    GW->>GW: "3. 校验三元组 (OBO/Workforce + Agent + 节点/Titan) 及出向/DLP 策略"
    GW->>API: "4. 飞行中换票 (in-flight token swap) 注入真实凭据"
    API-->>Box: "5. 经网关/代理回传结果 (下游获干净审计归因)"
```

- **应用感知空闲挂起 + 内存去重**：沙盒命令执行器在无在途/后台任务时**主动上报空闲信号**，经快速 Checkpoint-and-Restore 降至**零活跃资源**（支持 `cloning` / `forking` / `rewind` / `rollback`，密度高几个数量级）；预热快照经 **DAX + CoW** 共享基线页并持续压缩回收。
- **三层持久化存储分层与容量瓶颈**：Gemini 规模下每 Agent 一盘会在 CPU 耗尽前先耗尽 **`disk attachment slots`（磁盘挂载槽位）**。故全加密 Hyperdisk 按写入特性三分治：① **`Ephemeral scratch`**（日志/构建抖动 → 可丢弃 overlay）；② **`Read-only & shared`**（基础镜像只读挂载；跨 Agent 共享走**宿主机控凭据的 GCS FUSE**）；③ **`Persistent user workspaces`**（仅留存用户状态与产物，跨天、跨 OS 延续）。
- **全球错峰调度与统一硬件池**：利用 C 端（早晚峰）、B 端（各时区办公峰）与评测/RL（无峰）天然错开的三曲线，配合**策略感知路由**（兼顾数据驻留）、**非实时任务填谷**与**统一可互换裸机/虚机池**（高峰批处理优雅让渡，低谷吸干闲置周期）。

### 3.5 设计模式选型目录与治理三件套（`Goog-01`）

选型先过**四维过滤门**（任务特征、延迟与性能、成本、人工介入），**非 Agentic 优先**（摘要/翻译/分类直接单次调用或 RAG）。随后从 **`Single-agent`** 起步，退化时先加 **`ReAct`**（正交推理循环，可看 `Model thinking` 排障，警惕错误向后传播），仍难胜任再拆为 **8 种多 Agent 模式**：
- **确定性硬编排（零额外协调模型调用）**：`Sequential`（不可跳过慢步致累积延迟）｜ `Parallel/concurrent`（`gather` 冲突逻辑复杂）｜ `Loop` → **`Review & critique`**（Generator/Critic）与 **`Iterative refinement`**（围绕 `session state`：`Generator → Quality evaluator → Prompt enhancer`）。
- **模型动态编排与协作**：`Coordinator` → **`Hierarchical task decomposition`**（多层树，成本与调试极高）｜ **`Swarm`**（非编排 `dispatcher` 入口 + 全互联辩论 handoff，最贵且无中心监督易不收敛）。
- **正交审批模式 `Human-in-the-loop`**：在检查点（如医疗 PHI 脱敏放行）暂停，**经外部消息系统**转发审批与回收意见。多 Agent 配合**上下文三策略**（隔离/持久化/压缩）与**治理三件套**（`Agent Gateway` + `Agent Identity` + `Agent Registry`）。

---

## 4. 观念升级、自我修正与内部张力台账

| 演进主题 | 早期观点/做法（篇目与日期） | 触发变化的新前提/失败/实验 | 后期修正/校准观点（篇目与日期） | 今日适用边界 |
|---|---|---|---|---|
| **1. 循环终止条件** | `Goog-02`（03-01）：Step 1 简写为「直到**模型表明已完整回答**」 | 长程中模型易死循环、重复调失败工具或过早幻觉终止 | `Goog-07`（09-25）：演示设 **5 轮硬上限**；`Goog-01`（11-13）：须配「质量阈值 + **最大轮数/时限/共识**」 | 模型自报仅作软信号，生产必须配硬断路器 |
| **2. 自建 Harness vs 复用框架** | `Goog-02`（03-01）：给出从零四步理论搭建流程（Loop + MCP + History） | 强模型迭代快，自建僵化脚手架沦为技术债与沉没成本 | `Goog-07`（09-25）内部张力：Ryan 反对从零自建、主张投资工具与上下文；Billy 演示后仍回归 **ADK 中间件** | 原型学习可手写三要素；生产优先复用框架，预算投工具与上下文 |
| **3. 语义层维护方式** | `Goog-04`（04-11）：依赖人工/Gemini CLI 生成静态 Ontology 与 Blueprints | 千/百万级 Agent 下多源知识分散、业务规则漂移，静态目录必失步 | `Goog-05`（10-23，Preview）：升级为**自学习闭环**（PII 脱敏轨迹 + 引用/置信度门槛 + CR 审批） | 核心强监管指标留静态蓝图/存储过程；边缘缺口走自学习提议 |
| **4. 沙盒与治理粒度** | `Goog-08`（05-20）：仅一句带过临时沙盒；Rung 2 **A2A/治理集成 `Coming Soon`** | 亿级规模下注入外泄、等待浪费、槽位耗尽三重硬约束爆发 | `Goog-06`（10-23）：公开 ACE 全栈（Titan/IPU、无网卡换票、三层存储、错峰），**对外仍待 Preview** | 切忌把 I/O 愿景误读为 Q2 已 GA 的全套托管安全 |
| **5. 评测重心演进** | `Goog-03`（02-26）：主张聚焦**完整轨迹（四维）**而不仅是最终答案 | 缺自动评分闭环，僵化断言固定序列易误杀合法新路径 | `Goog-08`（05-20）：补齐四件套 + **Trace 聚类**；`Goog-07`（09-25）：强调**终态工件验收**与上游评测左移 | 收敛为双轨制：**Outcome 主评分，Trajectory 作诊断与红线审计** |
| **6. 应用 Hook vs 硬件隔离** | `Goog-07`（09-25）：ADK 预执行 Shell 黑名单 Hook 拦高危命令 | 脚本间接调用、变量拼接及恶意邮件注入可绕过黑名单与模型 | `Goog-06`（10-23）：假设 guest `root` 失守，下沉至硬件信任根 + 零秘密 + 网关飞行换票 | Hook 防误操作，硬件沙盒防恶意外泄，不可互替 |
| **7. 拆多 Agent 惯性（跨厂张力）** | `Goog-01`（11-13）/ `Goog-03`（02-26）：仍把「工具多致退化」作拆多 Agent 主触发 | 强模型 + 按需工具/Skill 挂载显著延缓单 Agent 退化拐点 | `Goog-01` 仍未量化退化阈值，与 2026 下半年「折叠子代理」潮流存在滞后 | 拆前先做**工具动态裁剪 + Skill 按需加载**；强隔离/高并发才拆分 |

> **活文档时间锚点提示**：`Goog-02`（标 `Last updated: 10/15/2026`）与 `Goog-03`（标 `Update (September 2026)` 链向更新版白皮书）均属滚动页，不可将秋季回填生态倒推回年初快照。

---

## 5. 产品与人机协作（UX / 注意力 / 授权）方法论

1. **「人类打扰预算」显式三档化（`Goog-08`）**：`ADK 2.0` 的 `chat`（移交全对话权，高打扰）、`task`（**仅澄清时打扰，完事自动回父任务**）、`single-turn`（静默并行工具）把多 Agent 对话接管权转化为可配置 UX 契约。
2. **「该追问时是否追问」是一等质量指标（`Goog-03` / `Goog-04`）**：`Goog-04` `"Westwod"` 案例将拼写纠错与「经纪公司 vs 城市」重名碰撞渲染为**显式消歧候选**，绝不静默猜错返回空表或错表。
3. **可解释性是高风险场景信任门票（`Goog-04`）**：`Templates` 让工具能向 HITL 说清「好学校附近」被翻译成哪些阈值与 `school_score` 公式，把隐式权衡摊开在审核卡片上。
4. **专家角色重塑：从撰写者到带证据审校者（`Goog-05`）**：Change Request 附引用/置信度/Diff（`Approve/Edit/Reject`），配自动发布总开关、阈值滑杆、敏感操作硬拦截及运行账本（Token/时长/通知）。
5. **承认多口径并存，严守「建议先于执行」（`Goog-05` / `Goog-02`）**：`Context Sets` 允许 Sales/Finance 维护各自的 `net revenue`；运维排障参考模式克制在 `suggest remediation steps`。
6. **`Lazy Prompter` + RPG 属性点（`Goog-07`）**：交互围绕 PR/文档/表格等终态工件验收；单次纠偏左移成团队共享规则/测试/Skill，拒绝靠重复刷 Prompt 救场。
7. **HITL 是异步跨系统审批流（`Goog-01`）**：暂停后须接入**外部消息系统**走合规官复核与回传（而非仅弹会话框），产品须设计好暂停态与超时机制。
8. **消除等待焦虑、主权顾虑与试用门槛（`Goog-06` / `Goog-08`）**：默认保留跨天持久工作区并区分实时对话与异步后台任务；兑现「数据不搬迁免开墙」（`Goog-06`）、「PII 脱敏不训模型」（`Goog-05`）、「保留本地 IDE + Cloud OAuth 锁云边界」（`Goog-08`）；配合 `Starter Tier` **免绑卡前 2 次免费部署**。

---

## 6. 核心实验、基准与量化证据总表

> **证据声明**：本组 **8 篇语料零公开可复现受控定量基准**（无数据集名、样本量、p50/p95 或显著性检验）。下表严格区分数学推演、未披露方法学的内部宣称、经验参数、个人自述与定性观察，**禁止外推为实测基准**。

| 实验/案例 | 来源 ID 与定位 | 任务与分母口径 | 对照基线 | 实测结果 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| **无公开受控基准** | `Goog-01`–`08` 全文 | 导览/指南/发布/回顾 | 无统一基准 | **零可复现公开基准分** | 跨厂选型须挂接 Anth / OAI / DS / MiniMax 实测约束 |
| **多步复利误差算例** | `Goog-04` L46–L54 | 1/2/5 步独立串联，单步 `90%`/`80%` | 单步 `90%`/`80%` | `90%`→2 步 `81%`/5 步 `59%`；`80%`→5 步 `33%` | **纯数学乘积（`0.9^5`/`0.8^5`），非实测**；忽略相关性与纠错 |
| **「近 100% 准确率」** | `Goog-04` 标题/L46–74 | `QueryData` NL-to-Query | 未指定基线 | 定性目标（`near-100%`），无实测分 | 产品设计目标，非普遍实测值 |
| **内部基准宣称** | `Goog-05` 正文 L48 | 未披露（仅称 `internal benchmarks`） | 未披露 | 准确率近 **`4X`**、延迟降最高 **`33%`**、Token 省最高 **`75%`** | **缺方法学**：`up to` 为上限且**未计离线富化任务 Token** |
| **自动发布阈值示例** | `Goog-05` 正文 L60 | Knowledge Catalog 规则 | 全人工编写 | 配置示例 **`85%`**（低分或删除转 CR） | 示例值非最优标定；未公开置信度校准方式 |
| **图引擎迁移阈值** | `Goog-08` L112 | Managed API → ADK 2.0 | 主观经验 | 分支路径 **`> 2` 条** | 启发式建议，非最优切换点实测 |
| **Starter Tier 额度** | `Goog-08` L117 | Build→Eval→Govern 体验 | 绑卡标准账号 | 免绑账单，**前 `2` 次部署免费** | 未披露算力/并发/调用配额与期限 |
| **零手写代码自述** | `Goog-07` L56–60 | 单人工作流（无人数/LOC/PR） | 传统编辑器 | 约 `2025-05` 起未开编辑器（**100 万行/1,500 PR 属 `OAI-02`**） | 个人自述，无故障率/返工率统计 |
| **Closed-Loop 上限** | `Goog-07` L154–160 | 单测自动修复演示 | 无上限循环 | **`5` 轮硬上限** | 演示默认值，无轮数-修复率曲线 |
| **多跳循环经验区间** | `Goog-07` L180 | 典型编码任务 | 单轮问答 | 声称每任务 **`20–60` 跳** | 无数据集、分位数或模型说明 |
| **`google/skills` 规模** | `Goog-07` L184 | GitHub 开源统计（09-25） | 无 | **`>19,000` stars**、**`100+` 领域包** | 社区热度，不直接证明准确率增益 |
| **传统 VM 启停开销** | `Goog-06` | 高频启停循环 | 常规 VM | **数秒至数分钟** | 通用经验范围，**未披露 ACE 毫秒级实测值** |
| **ACE 挂起与去重** | `Goog-06` | 亿级会话；单机数百同镜像 | 常驻独占 VM | 等待期零活跃资源、密度高**几个数量级**；DAX/CoW | 无等待占比、内存节省率与拉取延迟 |
| **挂载槽位瓶颈** | `Goog-06` *Persistence* | 每用户持久盘场景 | 一代理一标准盘 | CPU 耗尽前先耗尽 **`disk attachment slots`** | 内部容量观察，无每机最大槽位数 |
| **全球错峰观测** | `Goog-06` *everywhere* | C 端 / B 端 / 评测 RL | 静态独立池 | 三峰错开，统一池压低峰值硬件 | 无数据驻留折损比例与削峰百分比 |
| **定性案例合集** | `Goog-03`/`02`/`04`/`01` | 轨迹对比、租户入驻、消歧、11 模式例 | 无定量基线 | 纯定性逻辑与权衡说明 | 禁作加速比、检出率或收敛率实证 |

---

## 7. 视角盲区、成熟度边界与未决问题

### 7.1 产品与能力成熟度状态表

| 产品 / 特性 | 所属层级 | 来源与核验日期 | 成熟度标签 | 关键限制 / 未兑现承诺 |
|---|---|---|---|---|
| **ADK 2.0 图引擎（Py/Go/Java）** | Rung 4 开发框架 | `Goog-08` (05-20) | **GA** | Cloud Next 增强已 GA；`Goog-01` (11-13) 沿用 |
| **ADK Kotlin（Android）** | Rung 4 开发框架 | `Goog-08` (05-20) | **Beta** | 端侧协同场景，后续 GA 状态未确认 |
| **Agent Studio（low-code）** | Rung 1 低代码入口 | `Goog-08` (05-20) | **GA** | 原文定位 **low-code 低代码**，非无代码 |
| **Managed Agents + Interactions API** | Rung 2 托管 API | `Goog-08` (05-20) | **Beta / 新发布** | 无 SLA、定价、幂等语义披露 |
| **Managed Agents 的 A2A/治理集成** | Rung 2 互操作/治理 | `Goog-08` (05-20) | **Coming Soon** | 原文第 66 行明标 `coming soon`；至 11-13 未确认兑现 |
| **Antigravity 2.0 / CLI / SDK / `/boost`** | Rung 3 编码 Harness | `Goog-08`/`07` | **GA** | Cloud OAuth 锁云边界；`/boost` 审计无检出率数据 |
| **Skill Registry** | 技能治理 | `Goog-08` (05-20) | **Public Preview** | 拟并入 `Agent Registry` |
| **google/skills + Agents CLI** | 跨工具技能生态 | `Goog-08`/`07` | **GA**（开源） | 缺跨工具实测兼容性矩阵 |
| **CodeMender** | CI/CD 主动加固 | `Goog-08` (05-20) | **Coming Soon** | 原文称 `Once CodeMender releases`（未发布） |
| **QueryData / Context Sets（4 DB）** | 数据语义层 | `Goog-04` (04-11) | **GA**（文档可用） | 缺跨库差异、RLS、防 fan-out 说明 |
| **Knowledge Catalog 自学习富化** | 动态语义自愈 | `Goog-05` (10-23) | **Preview** | 未公开校准算法、冲突仲裁与离线成本 |
| **Knowledge Studio / OKF 格式** | 控制台 / 交换格式 | `Goog-05` (10-23) | **Preview** | 跨厂生态采纳度未知 |
| **Agent Compute Engine（ACE）** | 云原生算力底座 | `Goog-06` (10-23) | **Preview 规划中**（内部运行） | 计划未来数月外部 Preview，**非 GA**，无定价/SLA |
| **Agent Registry / Identity / Gateway** | 统一治理三件套 | `Goog-08`/`06`/`01` | **GA**（文档上线） | 与 Rung 2 完整集成 05-20 仍 Coming Soon |
| **Gemini 3.8 Flash** | 快模型（高频多跳） | `Goog-07` (09-25) | **GA** | 20–60 跳成本/速度优势无对照基准 |
| **Kaggle 5 份白皮书（09 更新）** | 外部参考文档 | `Goog-03` (02-26) | **Research Paper / 白皮书** | `Goog-03` 仅导读，更新增量未本地归档 |

### 7.2 视角盲区与未决工程问题

1. **实证透明度赤字**：零公开基准、零消融、零失败事故复盘；`Goog-05` 未计离线富化 Token，`Goog-06` 未计快照存储/拉取成本。
2. **专有硬件强耦合**：ACE 强绑定 Titan/Titanium IPU、Hyperdisk、GCS FUSE、PSC 与 VPC-SC，未讨论开源栈（Firecracker/Kata/Envoy）等价替代差距。
3. **`Goog-05` 两处治理漏洞未解**：**置信度未校准**（LLM 自报 `85%` ≠ 真实 `85%`）；**原地改写公式可能绕过「仅拦截删除」审批**静默污染报表；多源权威冲突仲裁规则缺失。
4. **`Goog-06` 副作用与驻留盲区**：`fork/rewind/rollback` 不处理非幂等外部写入对账；脱离执行器追踪的守护进程/长连接/浏览器挂起一致性未披露；强数据驻留削弱全球错峰比例未量化。
5. **护栏腐化与 Hook 绕过**：`Goog-07` 缺「模型升级后回收过时左移护栏」机制；ADK Shell 黑名单 Hook 防不住脚本间接调用与变量拼接。
6. **`Goog-01` 留白**：本地缺全部 11 张原图；`Swarm` 表述有内部张力（实为缺**中心化**协调者）；缺单 Agent 退化阈值、`HITL` 审批超时与 `Parallel` 冲突仲裁协议。
7. **滚动物料锚点漂移与产品映射留白**：`Goog-02`/`03` 滚动更新模糊了 Q1 原版与秋季回填；四阶梯与 `ACE` 的精确映射、租户计费粒度与 SLA 均未披露。

---

## 8. 对照现行「一全两精」的厂商级纠偏与补强清单（A/B/C 分级）

经逐行核对本地三书，共识别 **`10` 条 `A-纠偏`**、**`9` 条 `B-重大补全`** 与 **`6` 条 `C-细节增强`**：

| 分级 | 来源 ID | 目标书与章节 | 现行三书问题或缺失 | 具体修订建议 |
|---|---|---|---|---|
| **A-纠偏** | `Goog-03` | `01-全景全书` · `§1.1`（L89） | 误将 Autonomous Agent 三条采用判据归给 `03`（原文未提） | 剥离 `03` 归因，移至 `Think→Act→Observe` 与五组件编排层 |
| **A-纠偏** | `Goog-02` | `01-全景全书` · `§2.1`（L213） | 将 `goog-02` 并入 `O(N^2)` token 与前缀缓存深度拆解出处（原文无） | `O(N^2)` 收窄为 `oai-01`；`goog-02` 仅作概念循环定义引用 |
| **A-纠偏** | `Goog-04` | `01-全景全书` · `§3.2`（L347–349）/ L1121 | 误写「两层制品」，漏第三支柱 **`Value Searches`**；且用 `Goog-05` 的 EMEA 财报例串源 | 改「三层制品」补 `"Westwod"` 消歧；标明财报例属迁移/`Goog-05`，补 `QueryData` 与 4 DB |
| **A-纠偏** | `Goog-02`/`07` | `01-全景全书` · `§5`（L512） | 将 `Agent = LLM + Harness`、`Prompt and Pray`、`Lazy Prompter` 共归 `goog-02` 与 `07` | 单独归因给 `Goog-07`；`Goog-02` 仅负责运行时 vs 编排框架定界 |
| **A-纠偏** | `Goog-08` | `01-全景全书` · `§5.3`（L562）/ L1125 | Rung 1 误写「**无代码**」（原文为 **low-code 低代码** `Agent Studio`）；漏标 Rung 2 **A2A/治理集成 `Coming Soon`** | 改「低代码工作台」；紧跟互通处加注 05-20 成熟度缺口（`Coming Soon` / `Public Preview` / `Beta`） |
| **A-纠偏** | `Goog-07` | `01-全景全书` · `§5.4`（L578） | 将 `oai-02`「3–7 人 5 月 100 万行代码/~1,500 PR」混归 `goog-07`（原文无） | 拆分归属：规模数据与 GC Agent 归 `OAI-02`；`Goog-07` 仅支撑 Shift Left 与个人经验 |
| **A-纠偏** | `Goog-03` | `01-全景全书` · `§6.1`（L658） | 混并 `Anth-12` 与 `Goog-03` 推 `Task/Trial`、三 Grader、`pass@k` 与 Outcome 优先（均非出自 `Goog-03`） | 拆分：`Anth-12` 负责 Outcome 主评分；单列 `Goog-03` 轨迹四维清单及防僵化张力 |
| **A-纠偏** | `Goog-06` | `01-全景全书` · `§7.3`（L827） | 易误读网关每次同验四重身份 | 校准：**仅 ID-3（SPIFFE）入箱禁直调**；网关验**三元组（OBO/Workforce + Agent + 节点/Titan）** |
| **A-纠偏** | `Goog-01` | `01-全景全书` · L1118 / `§1.2`（L109） | L1118 误称 `ReAct` 为「交互模式」；L109 同行混现 `18`/`16` 且糊化 Google `Swarm` | L1118 改 `ReAct`（推理-行动循环）与 `HITL`（审批检查点）；核校 `18/16` 并标 `dispatcher` 非编排 |
| **A-纠偏** | `Goog-05`/`04` | `01-全景全书` L1122 / `02-产品精要` L533 | L1122 标第 6 章但正文未引 `Goog-05`；`02` L533 混写 `Goog-04、05` 更新权限归属 | 全书 `§6.4` 补入或修索引；产品精要拆分 `Goog-04`（消歧/解释）与 `Goog-05`（权限/阈值审批） |
| **B-重大补全** | `Goog-06` | `01-全景全书` `§7.3`/`§8`；`03-工程精要` `§1.1` | 漏 ACE **三层存储**（含宿主机控凭据 GCS FUSE）与**「挂载槽位先于 CPU 耗尽」** | 增补三层存储矩阵及挂载槽位容量瓶颈警示 |
| **B-重大补全** | `Goog-06` | `01-全景全书` `§8`/`§10.1` | 漏**全球错峰调度与统一可互换硬件池**三机制 | 新增多负载错峰填谷范式，并标数据驻留盲区与待 Preview |
| **B-重大补全** | `Goog-02` | `01-全景全书` `§5`；`03-工程精要` `§1.1` | 缺 **`Harness` vs 编排框架**对照表、基础 Chatbot 反例、两阶段演进与云上五模式 | `§5` 补对照表与五模式（含 Logging 仅建议修复）；`§1.1` 补 MCP 动机与演进台阶 |
| **B-重大补全** | `Goog-08` | `01-全景全书` `§5.3`/`§4`/`§6`；`02-产品精要` `§6.2` | 缺 **ADK 2.0** 滑块/三模式/`>2` 分支/Kotlin Beta、`Skill Registry`、`Agents CLI`、评测四件套、OAuth 锁区与 `Starter Tier` | 全书补三模式与阈值；产品精要补打扰预算三档与本地 IDE + 云主权模式 |
| **B-重大补全** | `Goog-07` | `01-全景全书` `§5.4`；`03-工程精要` `§4.3` | 缺五级 `Shift Left` 阶梯、`Capability Overhang` 正文定义、不自建定制 Harness、三模式与三层栈 | 显式补入完整阶梯、最小护栏模板与 `20–60` 跳快模型栈，标注个人自述边界 |
| **B-重大补全** | `Goog-05` | `01` `§3.2`；`02` `§7.3`；`03` `§3.6` | 缺 `Context Sets` 多域并存、双模式、双层 IAM 分离、**OKF**、4 类信号、Eval Set、运行账本与方法学警示 | 全面补入三书并加「**原地改公式须强制人工审签**」红线与 Preview 标签 |
| **B-重大补全** | `Goog-04` | `01` `§3.2`；`03` `§3.5` | 写浅 **Templates vs Facets** 与 **`school_score` 存储过程**解耦 | 补双层原语表、`T."price" BETWEEN $1 AND $2`、Gemini CLI 入口与存储过程解耦 |
| **B-重大补全** | `Goog-01` | `01` `§1.2`/`§5.3`；`03` `§4.1` | 缺 **ADK 三工作流**（含 Dynamic 自动子节点检查点）与选型期治理三件套 | 增补三工作流与 `Gateway/Identity/Registry` 检查表 |
| **B-重大补全** | `Goog-01` | `02-产品精要` `§1.1`/`§4.1` | 缺 `HITL` **外部消息系统异步审批**、Review vs Iterative 等待差与非 Agent 早退门 | 补异步审批队列产品契约及早退立项清单 |
| **C-细节增强** | `Goog-03` | `01` L1120；`02` `§10.5`；`03` `§5.1` | 附录未标导读体裁/09 注记与 MCP `stateless`；`02` 缺澄清标签；`03` 缺三阶验证串联 | 附录加体裁警示；`02` 接四维抽检；`03` 串起 `Unit→Trajectory→sandbox/canary/prod` |
| **C-细节增强** | `Goog-06` | `01` `§7.3`/`§5.3`；`03` `§6.1` | 缺 IPU 挂载/CMK/Fuzzing/禁访元数据、`virtio-vsock`、**Harness/Sandbox 二元口径** | 补充九大支柱细节与二元分离注记 |
| **C-细节增强** | `Goog-06` | `02-产品精要` `§4` | 缺跨天环境记忆、实时 vs 延后预期与数据不搬迁门槛 | 在 `§4` 补三项信任契约 |
| **C-细节增强** | `Goog-07` | `01` `§5.4`；`03` `§4.3`；`02` `§10.5` | 缺 **Markdown 锚点下置**技巧与 **RPG 属性点**隐喻 | 分别补入工程精要排版规范与产品精要共享沉淀 |
| **C-细节增强** | `Goog-01` | `03-工程精要` `§4.1` | 缺 `Sequential` 累积延迟、`Parallel` `gather` 冲突、`ReAct` 错误传播与 `Loop/Swarm` 硬退出 | 增补四类隐藏成本防坑清单 |
| **C-细节增强** | `Goog-08` | `00-核心资料索引.md` L74 | 摘要「本地调试工作流接云端托管」略强 | 校准为「共享协议/Skills + Cloud OAuth 绑定衔接本地工具与托管平台」 |

---

## 9. 篇目全覆盖映射与分角色阅读路线

### 9.1 全部 8 篇全覆盖映射表（按时间升序）

| # | ID | 日期（更新注记） | 代际 | 英文原题与核心主题 | 体裁与证据硬度 | 精确链接 |
|---:|---|---|---|---|---|---|
| 1 | `Goog-03` | 2026-02-26（09 白皮书更新） | E3 | *A developer's guide to production-ready AI agents*（五维蓝图/MCP+A2A/轨迹四维） | `engineering` · 导览（零定量） | [精读](../articles/google-cloud/Goog-03-devs-guide-production-agents.md) ｜ [原文](../../raw/google-cloud/goog-03-devs-guide-production-agents.md) |
| 2 | `Goog-02` | 2026-03-01（`10/15` 更新） | E3 | *What is an agent harness?*（运行时定界/云上五模式） | `engineering` · 指南（零定量） | [精读](../articles/google-cloud/Goog-02-what-is-agent-harness.md) ｜ [原文](../../raw/google-cloud/goog-02-what-is-agent-harness.md) |
| 3 | `Goog-04` | 2026-04-11 | E3 | *Near-100% Accurate Data*（`90%^5=59%`/QueryData 三支柱） | `engineering` · 博客（仅算例） | [精读](../articles/google-cloud/Goog-04-near-100-accurate-data-context.md) ｜ [原文](../../raw/google-cloud/goog-04-near-100-accurate-data-context.md) |
| 4 | `Goog-08` | 2026-05-20 | E3 | *What Google I/O '26 means*（四级阶梯/ADK 2.0/Starter Tier） | `engineering` · 路线（含待发） | [精读](../articles/google-cloud/Goog-08-io26-agent-developers.md) ｜ [原文](../../raw/google-cloud/goog-08-io26-agent-developers.md) |
| 5 | `Goog-07` | 2026-09-25 | E4 | *Agent Factory recap*（Shift Left 五阶/ADK 护栏/三层栈） | `engineering` · 回顾（无对照） | [精读](../articles/google-cloud/Goog-07-agent-factory-harnesses.md) ｜ [原文](../../raw/google-cloud/goog-07-agent-factory-harnesses.md) |
| 6 | `Goog-05` | 2026-10-23 | E4 | *Self-learning context enrichment*（Preview/85% 示例/OKF） | `engineering` · 发布（缺方法学） | [精读](../articles/google-cloud/Goog-05-knowledge-catalog-self-learning.md) ｜ [原文](../../raw/google-cloud/goog-05-knowledge-catalog-self-learning.md) |
| 7 | `Goog-06` | 2026-10-23 | E4 | *Inside Agent Compute Engine*（microVM/四身份/三层存储/错峰） | `engineering` · 深潜（待 Preview） | [精读](../articles/google-cloud/Goog-06-agent-compute-engine-deep-dive.md) ｜ [原文](../../raw/google-cloud/goog-06-agent-compute-engine-deep-dive.md) |
| 8 | `Goog-01` | 2026-11-13 | E4 | *Choose a design pattern*（四维选型/单+8 多/ADK 三工作流） | `guide` · 指南（零定量） | [精读](../articles/google-cloud/Goog-01-choose-agentic-design-pattern.md) ｜ [原文](../../raw/google-cloud/goog-01-choose-agentic-design-pattern.md) |

### 9.2 三条分角色阅读路线

1. **企业架构与平台负责人**：`Goog-01` → `Goog-08` → `Goog-03` → `Goog-02`。先立「非 Agent / 单 Agent / 多 Agent」边界，再对照成熟度表区分可即用 GA（如 ADK 2.0 图引擎）与须过渡项（Rung 2 A2A/治理 `Coming Soon`）。
2. **AI 产品经理与 UX 负责人**：`Goog-04` → `Goog-05` → `Goog-08` → `Goog-07`。重点提炼「适时澄清消歧卡片」「Change Request 与改公式强制人审」「`chat`/`task`/`single-turn` 打扰预算」与「纠偏左移 / RPG 属性点」。
3. **基础设施、数据与安全工程师**：`Goog-06` → `Goog-07` → `Goog-04` → `Goog-05`。落地零凭据 `virtio-vsock` + 离节点网关换票、三层存储防挂载槽位耗尽、Markdown 锚点下置与 5 轮护栏、以及 Context-as-Code / 存储过程 / 双层 IAM 分离。
