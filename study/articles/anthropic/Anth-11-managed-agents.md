---
id: "Anth-11"
vendor: "Anthropic"
title_zh: "托管 Agent 如何扩展与恢复"
title_en: "Scaling Managed Agents: Decoupling the brain from the hands"
published_at: "2026-04-08"
era: "E3 (2026.02–2026.06)"
kind: "engineering"
domains:
  - "D5-长程框架与运行时"
  - "D7-安全沙盒与授权遏制"
  - "D2-循环与上下文工程"
  - "D8-规模并发与无人值守"
official_url: "https://www.anthropic.com/research/managed-agents"
raw_path: "raw/anthropic/11-managed-agents.md"
assets_count: 4
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-11 · 托管 Agent 如何扩展与恢复

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 托管 Agent 如何扩展与恢复 |
| 英文原题 | Scaling Managed Agents: Decoupling the brain from the hands |
| 厂商 | Anthropic（作者：Lance Martin、Gabe Cemaj、Michael Cohen；致谢 N.T.A.、Jeremy Fox、Agents API team、Jake Eaton） |
| 发布日期与代际 | 2026-04-08 · E3 (2026.02–2026.06) |
| 资料类型 | `engineering`（工程架构复盘与托管运行时设计） |
| 架构域 | `D5-长程框架与运行时`、`D7-安全沙盒与授权遏制`、`D2-循环与上下文工程`、`D8-规模并发与无人值守` |
| 官方原文外链 | <https://www.anthropic.com/research/managed-agents> |
| 本地原文链接 | [原文](../../../raw/anthropic/11-managed-agents.md)（102 行，14,459 B，全文完整归档） |
| 本地附件/图表 | [11-00.webp](../../../raw/anthropic/assets/11-00.webp)（架构关系图）、[11-01.webp](../../../raw/anthropic/assets/11-01.webp)（六组件伪代码接口表）、[11-02.webp](../../../raw/anthropic/assets/11-02.webp)（Session-Harness 上下文切片图）、[11-03.webp](../../../raw/anthropic/assets/11-03.webp)（多脑多手拓扑图） |
| 现行三书映射 | `01-全景全书`：[5.3](../../../docs/01-全景全书.md#sec-5-3)、[5.6](../../../docs/01-全景全书.md#sec-5-6)；`02-产品精要`：[≈4.4](../../../docs/02-产品精要.md#sec-4-4)（正文未显式引用）；`03-工程精要`：[1.1](../../../docs/03-工程精要.md#sec-1-1)、[1.5](../../../docs/03-工程精要.md#sec-1-5) |

---

## 1. 30 秒导读与问题语境

这篇文章要解决一个典型的长程 Agent 托管基础设施难题：**如何设计一套接口，使它能够比今天的任何一种 Harness（控制循环）和底层实现活得更久？** Anthropic 在构建 Claude Managed Agents（Claude Platform 中的托管长程 Agent 服务）时指出，每一代 Harness 本质上都编码了「模型当下做不到什么」的假设，而这些假设会随着模型升级迅速过期（文首以《The Bitter Lesson》为参照）。文中给出一个具体前车之鉴：在早先的长程应用实践中，Claude Sonnet 4.5 在感知接近上下文上限时会过早收尾任务（「context anxiety，上下文焦虑」），团队为此在 Harness 中加入了上下文重置（context resets）；但当同一套 Harness 迁到 Claude Opus 4.5 后，这种行为消失了，上下文重置反而沦为死重（dead weight）。

受操作系统虚拟化硬件（如 `process`、`file` 与与介质无关的 `read()` 接口）以服务「尚未被构想出来的程序（programs as yet unthought of）」的启发，Managed Agents 选择对**接口形状有主见（opinionated about the shape of these interfaces），但对接口背后运行什么保持中立**。文章记录了从「单容器耦合（pet）」转向**大脑（Claude + Harness）、双手（Sandbox + Tools）与会话（Session）解耦（cattle）**的完整架构演进：不仅让容器与 Harness 各自可崩溃、可替换、可按需扩缩，还把凭据彻底移出沙盒与 Harness、把 Session 定义为位于模型上下文窗口之外的可切片耐久对象，最终报告托管环境下 **p50 TTFT 下降约 60%、p95 TTFT 下降超过 90%**。

---

## 2. 原文核心架构与机制拆解

### 2.1 演进起点：单容器耦合为何沦为「宠物（Pet）」

早期实现把 Session、Harness 与 Sandbox 全部塞进同一个容器。这么做的直接好处是：文件编辑就是本地系统调用（direct syscalls），且不需要设计任何服务边界。但这种耦合很快撞上了经典基础设施里的 **pets-vs-cattle（宠物与牛群）** 陷阱——容器变成了必须细心照料的「宠物」，一旦失联或损坏，整个会话就会丢失。原文具体拆解了三个故障与约束：

1. **故障不可归因、排障无门**：当会话卡死无响应时，外部唯一的观测窗口是 WebSocket 事件流。但 Harness Bug、事件流丢包、容器离线这三类故障在 WebSocket 上呈现完全相同的表象。要定位根因，工程师只能进入容器开 Shell；然而该容器往往同时存放着用户数据，实际上意味着团队**失去了调试能力**。
2. **资源位置假设写死（VPC 耦合）**：Harness 默认 Claude 要操作的一切资源都和自己住在同一个容器里。当企业客户希望 Claude 连接其自有 VPC（Virtual Private Cloud）时，只有两条笨重路径——要么把客户网络与 Anthropic 网络做对等互联（peering），要么把 Anthropic 的 Harness 搬进客户环境里跑。
3. **安全边界同室操戈**：模型生成的不受信任代码与敏感凭据共处同一容器。一旦遭遇提示词注入（prompt injection），攻击者只需说服 Claude 读取自身环境变量就能窃取 Token，进而拉起全新的无限制会话并委派任务。原文专门反驳了「最小权限收窄（narrow scoping）」作为根本解法的思路：它同样编码了「Claude 拿有限 Token 做不了某件事」的静态假设，而随着模型越来越聪明，这类假设会不断失效。

### 2.2 核心方案：三元解耦与六组件虚拟化接口（Meta-Harness）

Managed Agents 将核心概念虚拟化为**大脑（Claude + Harness）**、**双手（Sandbox + Tools）**与**会话（Session）**三大彼此弱假设的独立面，并在原文配图 [11-01.webp](../../../raw/anthropic/assets/11-01.webp) 中给出了更完整的**六组件伪代码接口契约**（正文纯文本仅提到其中部分函数，完整表见下图及第 2.3 节）：

```mermaid
flowchart LR
    subgraph Control["编排与耐久状态平面"]
        O["Orchestration (wake)"]
        S["Session (append-only log / getSession / getEvents / emitEvent)"]
    end

    subgraph Brain["无状态大脑平面 (Many Brains)"]
        H1["Harness 实例 1 (Claude + Loop)"]
        H2["Harness 实例 2 (Claude + Loop)"]
    end

    subgraph Hands["按需双手平面 (Many Hands)"]
        SB["Sandbox (provision / execute -> string)"]
        R["Resources (source_ref + mount_path)"]
        T["Tools (MCP / Custom Tool)"]
    end

    subgraph Sec["凭据隔离边界"]
        V["Secure Vault (OAuth Tokens)"]
        P["Dedicated MCP Proxy (session token)"]
    end

    O -->|"wake(session_id)"| H1
    H1 -->|"emitEvent / getEvents / getSession"| S
    H1 -->|"execute(name, input)"| SB
    H1 -->|"execute(name, input)"| T
    H1 -.->|"按需延迟拉起"| H2
    SB -->|"初始化拉取"| R
    T -->|"携带 session token"| P
    P -->|"取凭据并代发"| V
```

#### 六组件接口契约表（还原自 `11-01.webp` 与正文）

| 组件 | 伪代码接口（原文 `11-01.webp`） | 实现约束与可替换后端 | 正文补充职责 |
|---|---|---|---|
| **Session** | `getSession(session_id) -> (Session, Event[])`<br>`getEvents(session_id) -> PendingEvent[] // not yet processed`<br>`emitEvent(id, event)` | 任何支持从任意事件点顺序消费、并接受**幂等追加（idempotent appends）**的只追加日志（Postgres、SQLite、内存数组等） | 作为模型窗口外的耐久上下文对象，支持按位置切片、回溯与重读 |
| **Orchestration** | `wake(session_id) -> void` | 任何能携带 ID 调用函数并在失败时重试的调度器（cron job、队列消费者、while-loop 等） | 拉起或重启无状态 Harness 实例；失败后可重试唤醒 |
| **Harness** | `yield Effect<T> -> EffectResult<T>` | 任何产出副作用效果（Effect）并将进度追加到 Session 的循环 | 离开容器；调用 Claude、路由工具调用、将事件变换后送入上下文窗口 |
| **Sandbox** | `provision({resources})`<br>`execute(name, input) -> String` | 任何可一次配置、并作为工具多次调用的执行器（本地进程、远端容器、手机、模拟器等） | 容器沦为「牛（cattle）」；仅在模型需要执行时按需创建；崩溃返回工具错误 |
| **Resources** | `[{source_ref, mount_path}]` | 任何容器可按引用拉取的持久存储（Filestore、GCS、git remote、S3） | 支持在初始化时挂载代码仓等资源并绑定访问凭据（如 git remote） |
| **Tools** | `{name, description, input_schema}` | 任何可描述为名称与输入结构的外部能力（MCP server、自定义工具等） | 与 Sandbox 共用统一工具调用抽象，支持自定义工具与托管 MCP |

### 2.3 失败恢复：让容器与 Harness 双双变成「牛（Cattle）」

解耦后，两个曾经致命的故障点都变成了常规控制流或无状态重启：

```mermaid
sequenceDiagram
    participant O as "Orchestration"
    participant H1 as "Harness 实例 A"
    participant S as "Session (Append-Only Log)"
    participant SB as "Sandbox (Container)"
    participant H2 as "Harness 实例 B"

    O->>H1: "wake(sessionId)"
    H1->>S: "getSession(id) / getEvents(id)"
    S-->>H1: "返回历史/待处理事件"
    H1->>S: "emitEvent(id, event)"
    H1->>SB: "execute(name, input)"
    SB--xH1: "容器崩溃 / 连接中断"
    H1-->>H1: "捕获为 Tool-Call Error 传回 Claude"
    Note over H1,SB: "若 Claude 决定重试：provision({resources}) 重建新容器"
    Note over H1,O: "若 Harness A 自身崩溃"
    O->>H2: "wake(sessionId) 重启新实例"
    H2->>S: "getSession(id) 恢复至最后事件"
    S-->>H2: "完整耐久事件流"
    H2->>S: "继续 emitEvent(id, event)"
```

- **Sandbox 崩溃处理**：Harness 不再住在容器内，而是像调用普通工具一样调用 `execute(name, input) → string`。容器挂掉时，Harness 捕获异常并作为工具调用错误回传给 Claude；若 Claude 决定重试，系统通过标准配方 `provision({resources})` 重新初始化一个全新容器。工程师不必再「抢救」失联容器。
- **Harness 崩溃处理**：因为事件日志完全位于 Harness 外部，Harness 内部**没有任何状态需要跨崩溃存活**。旧 Harness 崩溃后，新实例经 `wake(sessionId)` 唤醒，调用 `getSession(id)` 找回事件日志并从最后一条事件继续执行；运行期间通过 `emitEvent(id, event)` 保持耐久记录。

### 2.4 安全边界：将凭据彻底移出 Sandbox 与 Harness

文章明确给出两种使模型生成代码**永远触碰不到原始凭据**的模式：

1. **资源初始化绑定（Git 仓库模式）**：Auth 随资源绑定或置于沙盒之外。针对 Git，系统在 Sandbox 初始化期间使用对应仓库的 access token 克隆代码，并将其写入本地 git remote 配置。此后沙盒内的 `git push` 与 `git pull` 可直接工作，而 Agent 从未接触或处理过该 Token 本身。
2. **外部保险库 + 专用代理（MCP / 自定义工具模式）**：将 OAuth Token 存放在安全保险库（secure vault）中。Claude 调用 MCP 工具时经过一个专用代理（dedicated proxy），代理仅接收与当前 Session 关联的临时代理令牌，再去 Vault 拉取对应真实凭据并发起外部服务调用。**不仅是 Sandbox，连 Harness 自身都对任何原始凭据一无所知（never made aware of any credentials）。**

### 2.5 「Session 不是 Claude 的上下文窗口」

在讨论长程任务上下文管理时，文章指出传统手段——压缩（compaction）、记忆工具（memory tool）、上下文裁剪（context trimming，选择性移除旧工具结果或 thinking blocks）——都会做**不可逆的保留/丢弃决策**。问题是开发者与当前模型很难预知未来轮次需要哪些 Token；一旦信息在压缩中被移除，除非另有存储，否则永久丢失。

借鉴外部论文（`arXiv:2512.24601`，将上下文作为对象存放在上下文窗口之外，例如 REPL 中由 LLM 写代码过滤和切片）的思路，Managed Agents 把 **Session 日志变成位于 Claude 窗口之外、且不依赖 Sandbox 或 REPL 的耐久上下文对象**（对应 [11-02.webp](../../../raw/anthropic/assets/11-02.webp)）：

- **灵活的位置切片查询**：`getEvents()` 接口允许大脑按位置选择事件流切片——从上次读取位置继续、在某个关键时刻前回退几条查看前因后果，或在执行某动作前重读特定上下文。
- **关注点分离（存储 vs 变换）**：从 Session 拉取的任何事件在送入 Claude 上下文窗口前，都可以由 Harness 做任意变换（包括为了提高 **prompt cache 命中率** 而做的上下文组织，以及各类上下文工程策略）。因为团队无法预测未来模型需要什么样的上下文工程，因此把**可恢复存储**固定在 Session 接口，而把**易变的上下文管理**全部推入可替换的 Harness。

### 2.6 「多脑多手（Many brains, many hands）」的扩展机制

解耦直接解锁了水平扩展与异构连接（对应 [11-03.webp](../../../raw/anthropic/assets/11-03.webp)）：

- **Many brains（多脑）**：
  - 解决 VPC 接入痛点：Harness 不再假设所有资源都在本机容器旁，更容易对接客户自有 VPC。
  - **延迟按需创建沙盒带来 TTFT 跃升**：耦合架构中，「多少个大脑就得起多少个容器」，每个会话在开始第一次推理前都要支付完整容器准备成本（克隆仓库、启动进程、拉取待处理事件），哪怕这个会话根本不会碰沙盒。解耦后，只要编排层拉到待处理事件就可以立即开始推理；仅在 Claude 真正调用工具 `execute(name, input) → string` 时才拉起容器。扩展成「多脑」只需启动大量无状态 Harness，并在需要时才连接双手。
- **Many hands（多手）**：
  - 原文坦承：让一个大脑面对多个执行环境并决定把工作发往何处，比在单一 Shell 里操作是**更难的认知任务**。早期之所以把大脑塞进单容器，正是因为早期模型还缺乏这种能力。
  - 随着模型智能提升，单容器反而成为瓶颈：一旦容器崩溃，大脑伸向所有「手」的状态一并丢失。把每只「手」都抽象为 `execute(name, input) → string` 后，Harness 无需关心后端是容器、手机还是 Pokémon 模拟器，甚至**因为没有任何一只手绑死在某个脑上，不同的脑之间可以相互移交同一只手（brains can pass hands to one another）**。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：`Anth-11` 是一篇以架构演进与接口抽象为核心的工程文章，**未包含对照基准跑分（benchmark evals）、消融实验表或样本量披露**。以下完整列出文中给出的量化观测值与具体工程案例证据，并标注口径边界。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 托管环境首字延迟（TTFT）优化 | Managed Agents 线上/托管会话从接受任务到吐出首个响应 Token 的等待时间（未披露样本量、统计时间窗、任务分布及容器是否预热） | 单容器耦合架构（每次会话推理前必须完成克隆仓库、启动进程、拉取待处理事件） | **p50 TTFT 下降约 60%**；**p95 TTFT 下降超过 90%** | 第 4 节 `Many brains`（行 80–84） | 收益主要来自**将容器创建移出首次推理关键路径**。原文未拆分「完全不用沙盒的会话」与「第一步即调用沙盒的会话」各自的占比与端到端总耗时变化；若某工作流首步必然运行命令，等待可能只是后移到工具调用阶段。 |
| 上下文焦虑（Context Anxiety）案例 | Claude Sonnet 4.5 vs Opus 4.5 在同一套长程应用 Harness 下的收尾行为（引自前作工程博客，无本文新实验数据） | Sonnet 4.5 + 含上下文重置（context resets）的 Harness | Opus 4.5 上「接近上下文上限过早收尾」现象消失，重置机制变成死重（dead weight） | 引言（行 32） | 用于论证 Harness 假设会随模型代际失效，而非证明上下文重置在所有模型或超长任务上都无用。 |
| 单容器耦合排障与网络案例 | 生产托管中遇到的会话卡死/无响应、客户 VPC 接入请求（定性工程故障复盘） | 单容器内混驻 Session + Harness + Sandbox | 仅 WebSocket 事件流无法区分三类故障；含用户数据容器难以进 Shell 调试；VPC 必须对等互联或把 Harness 部署至客户侧 | 第 1 节 `Don't adopt a pet`（行 42–50） | 属于 Anthropic 多租户托管 SaaS 场景的特定痛点；对于单机本地工具或无多租户隔离压力的简单进程，耦合方案仍具备直接系统调用、零服务边界的工程优势。 |
| 异构「多手」实例 | 概念与接口验证例举（无延迟/成功率指标） | 单一容器 Shell 环境 | 同一 `execute(name, input) → string` 接口可承载容器、手机、Pokémon 模拟器、自定义工具与 MCP Server，并支持跨脑移交 | 第 4 节 `Many hands`（行 86–88） | 原文明确提示多执行环境路由是「更难的认知任务」，并未给出多手并行或交接时的成功率与错误恢复指标。 |

### 3.2 原文图表与本地资产索引

| 本地资产路径 | 类型 | 内容与核心信息 | 回答的关键问题 |
|---|---|---|---|
| [11-00.webp](../../../raw/anthropic/assets/11-00.webp) | 架构关系图（12 KB） | 五组件拓扑：居中为 `Harness`，左侧 `Session`，右侧 `Sandbox`，上方 `Tools + Resources / MCP`，下方 `Orchestration`，均以双向实/虚箭头连接。 | 解耦后的托管 Agent 系统由哪些独立模块构成？控制/调用流围绕谁组织？ |
| [11-01.webp](../../../raw/anthropic/assets/11-01.webp) | 接口契约表图（84 KB） | **正文文本未完整展开的关键图片**：列出 `Session`、`Orchestration`、`Harness`、`Sandbox`、`Resources`、`Tools` 六组件的伪代码接口及 `Satisfied by` 实现示例（包含 `idempotent appends`、`yield Effect<T> -> EffectResult<T>`、`provision({resources})`、`[{source_ref, mount_path}]` 等）。 | 各组件的最小接口形状是什么？哪些具体后端（Postgres/SQLite/cron/queue/GCS/S3/MCP）能满足这些契约？ |
| [11-02.webp](../../../raw/anthropic/assets/11-02.webp) | 数据流示意图（5.1 KB） | 左侧 `Session` 与右侧 `Harness` 之间仅通过 `Events`（右向）与 `getEvents`（左向）交互，事件再经虚线传入 Claude 图标。 | 为什么说「Session 不是 Claude 的上下文窗口」？窗口外存储与窗口内变换如何划界？ |
| [11-03.webp](../../../raw/anthropic/assets/11-03.webp) | 拓扑扩展图（4.4 KB） | 左侧叠放的多个 `Harness` 与右侧叠放的多个 `Sandbox` 以双向箭头解耦相连（M:N）。 | 解耦后如何从 1:1 单容器扩展为「多脑多手」？ |

### 3.3 重要外部链接与延伸资源

原文正文共引用 **9 个外部 URL**（不含页首文章自身地址及采集来源 `via` 链接）：

| # | URL | 标题/来源类型 | 在原文中的作用 |
|---|---|---|---|
| 1 | <https://platform.claude.com/docs/en/managed-agents/overview> | Claude Managed Agents 官方文档 | 文首引导开发者快速上手托管服务 |
| 2 | <https://www.anthropic.com/engineering/building-effective-agents> | Anthropic 工程博客：Building effective agents | 回顾前期构建高效 Agent 的系列研究脉络 |
| 3 | <https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents> | Anthropic 工程博客：Effective harnesses for long-running agents | 支撑「长程任务需要专门 Harness 设计」的背景脉络 |
| 4 | <https://www.anthropic.com/engineering/harness-design-long-running-apps> | Anthropic 工程博客：Harness design for long-running apps | 提供 Sonnet 4.5 上下文焦虑及 Opus 4.5 后上下文重置失效的前作案例来源 |
| 5 | <http://www.incompleteideas.net/IncIdeas/BitterLesson.html> | Rich Sutton：《The Bitter Lesson》 | 论证写死在 Harness 里的模型能力假设会「过时（go stale）」 |
| 6 | <http://www.catb.org/esr/writings/taoup/html/ch03s01.html> | Eric S. Raymond：《The Art of Unix Programming》第 3.1 节 | 引出「为尚未构想出的程序（programs as yet unthought of）设计系统」的操作系统类比 |
| 7 | <https://cloudscaling.com/blog/cloud-computing/the-history-of-pets-vs-cattle/> | Cloudscaling：The History of Pets vs Cattle | 解释为何单容器耦合架构会退化成不可替换、难以照料的「宠物」 |
| 8 | <https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents> | Anthropic 工程博客：Effective context engineering for AI agents | 回顾 compaction、memory tool、context trimming 等既有上下文工程手段 |
| 9 | <https://arxiv.org/pdf/2512.24601> | arXiv 预印本：`2512.24601` | 支撑「把上下文作为对象存储在 LLM 上下文窗口之外（如 REPL 切片读取）」的先验工作 |

---

## 4. 产品与 UX 视角提炼

1. **TTFT 是用户最直接感知的延迟，不必为了「可能用到的工具」让用户干等**：文章直指 TTFT（Accept work 到首个 Response Token）是用户 *most acutely feels* 的延迟。将环境初始化（克隆仓库、启动容器）延迟到模型真正决定执行代码的那一刻，意味着纯沟通、规划、澄清或只需检索的任务能立刻响应，避免每个对话都承受「冷启动转圈」。
2. **「看不见的故障」会直接摧毁托管产品信任**：早期单容器架构把 Harness Bug、事件流丢包与容器离线都折叠成同一种 WebSocket 卡死，并且出于用户数据保护工程师无法直接 SSH 进容器排障。面向产品与运维设计，这意味着**用户数据所在执行环境与控制平面故障诊断必须物理分离**，否则一旦任务卡住，客服和工程只能面对黑盒。
3. **企业接入与隐私边界决定了产品能否进入真实工作流**：要求客户为托管 Agent 做 VPC 网络对等互联，或把闭源 Harness 搬进客户集群，都是极高的落地摩擦；同样，让模型直接触碰长期有效或广作用域的 OAuth Token 会令企业安全评审一票否决。通过外部 Vault + Session 级 Proxy 隔离凭据，是在「能帮用户干活」与「过得去企业合规」之间的关键 UX/架构平衡点。
4. **「多手」的交互心智复杂度随能力上升而转移**：让模型在多个环境之间路由和切换，本身是更难的认知任务；但在产品上，这也预示着会话不再等价于「一个终端窗口」——一个任务可以同时挂接代码容器、外部业务 MCP、甚至其他设备或模拟器，且可在不同代理会话间移交执行环境。

---

## 5. 工程与生产落地提炼

1. **接口先行、实现可换（Meta-Harness 原则）**：把稳定抽象收敛在六张薄契约上——`Session`（幂等追加与任意位置消费的只追加日志）、`Orchestration`（`wake(session_id)` 与失败重试）、`Harness`（`yield Effect<T> -> EffectResult<T>`）、`Sandbox`（`provision` + `execute -> string`）、`Resources`（`source_ref` + `mount_path`）与 `Tools`（`name`, `description`, `input_schema`）。业务团队哪怕暂不建分布式托管平台，也可以在 Postgres/SQLite + 队列消费者的轻量组合下保留同样边界。
2. **Pets → Cattle 的两条关键工程守则**：
   - **容器侧**：视作随时可销毁重建的临时工具调用目标；崩溃返回错误字符串给模型，重建依赖幂等配方 `provision({resources})` 而非人工修容器。
   - **Harness 侧**：绝对无状态化，所有进度通过 `emitEvent(id, event)` 外置；**底层日志必须支持幂等追加（idempotent appends）**，否则重试唤醒（`wake`）会产生重复事件污染。
3. **不可信代码与凭据零共处**：
   - 对 Git 等在容器内原生运行命令的资源，在**初始化阶段**注入认证到远端配置（避免模型主动读环境变量拿 Token）；
   - 对 MCP 与外部 API，采用 **Session Token → 专用 Proxy → Secure Vault → 外部服务** 的间接调用链路，确保 Sandbox 与 Harness 均不持有原始凭据。
4. **把「耐久上下文存储」和「有损上下文策略」解耦**：
   - 不要让 compaction 或 trimming 原地销毁唯一历史记录；保留完整只追加事件流，用 `getEvents()` 支持按偏移量读取、回溯与重读。
   - 把 prompt cache 排布、摘要压缩、thinking block 裁剪等强依赖当前模型特性的策略全部放在 Harness 变换层，未来换模型时只需换变换逻辑而不动存储协议。
5. **按需冷启动的真实收益核验**：将 Sandbox 从启动关键路径移出能大幅压低 TTFT（原文 p50 -60%、p95 >90%），但在工程度量上需同时关注**「开始推理」**与**「首个工具执行返回」**两段延迟，并明确哪些业务类型真正享受到了跳过初始化的红利。

---

## 6. 原文局限、隐含前提与未决问题

1. **缺乏可复现的基准口径与代价披露**：原文报告了 `p50 TTFT ~60%` 与 `p95 TTFT >90%` 的显著改善，但完全未提供样本规模、任务构成（多少比例会话未调用沙盒）、容器冷启动耗时、对照基线是否采用镜像预热或池化，也未给出解耦引入的**网络往返开销（IPC/RPC 替代 direct syscalls）与整体基础设施成本变化**。
2. **「恢复」止步于事件日志与容器层，未正面讨论外部副作用幂等**：虽然 `11-01.webp` 强调了 Session 日志本身的 `idempotent appends`，但全文未说明：当 Harness 在向外部世界发起不可逆写操作（例如发消息、调生产 API、改第三方数据库）之后、向 Session 写入 `emitEvent` 之前崩溃时，新唤醒的 `wake(sessionId)` 如何防止**重复执行外部副作用**。它也没有给出事件锁、租约（lease）、fencing token 或分布式事务机制。
3. **「Git remote 绑定凭据」的安全边界仍有细枝末节未展开**：文中说将仓库 access token 写入沙盒内本地 git remote 配置即可让 Agent「从不处理 Token」，但如果模型或受注入代码在容器内具备执行任意 Shell 命令的能力，它能否读取 `.git/config`、git credential helper 或直接借由受限 git 命令做未授权 push/泄露？原文未讨论文件系统权限隔离、凭证代理转发或作用域撤销细节。
4. **单容器耦合的收益被略过未做定量权衡**：文中提及耦合方案「文件编辑是直接系统调用、无服务边界设计」，但在解耦后高频小文件操作/密集编译的延迟损耗、以及 `execute(name, input) → string` 强行把所有富交互与二进制/流式结果压扁成字符串（String）的局限性（如大输出截断、流式日志回传、双向交互终端），文中均未涉及。
5. **跨脑移交手（pass hands）与多手协作缺乏并发控制契约**：原文宣称「不同的脑可以相互移交同一只手」，但未定义并发访问互斥、状态脏读、文件系统所有权转移、权限降级或审计归属等协议。
6. **未讨论 `getEvents()` 由谁驱动切片**：正文交替使用「allows the brain to interrogate context」与「transformed in the harness」，但并未细化究竟是 Harness 按固定规则拉取切片，还是 Claude 主动调用工具去分页检索历史事件，以及在百万级事件流下的检索成本与索引机制。

---

## 7. 对照现有「一全两精」的覆盖度核查

> 核查范围：`01-全景全书.md`（行 40–80、535–590、615–655、1040–1095）、`02-产品精要.md`（`#sec-4-4` 行 211–224 及全书 `grep Anth-11`）、`03-工程精要.md`（行 1–120 含 `#sec-1-1` 与 `#sec-1-5`）。

### 7.1 现有三书已覆盖要点

- **`01-全景全书.md`**：
  - 在导言重测表（行 52）与总览对照表（行 63）中准确点出 Anth-11 分离 Session Log、Harness 与按需 Sandbox。
  - 在 [`#sec-5-3`](../../../docs/01-全景全书.md#sec-5-3)（行 546–574）中建立了 `Session`、`Harness`、`Sandbox / Hands` 三元表，列出 `getSession(id)`、`emitEvent(id, event)`、`wake(sessionId)`、`execute(name, input) → string`，记录了 p50 TTFT 降约 60% / p95 降超 90%，点出凭据外移至 Vault/代理，并克制地指出「日志与环境恢复不能证明外部动作已生效/客户收到报告」。
  - 在 [`#sec-5-6`](../../../docs/01-全景全书.md#sec-5-6)（行 633）与 [`#sec-10-1`/`#sec-10-2`](../../../docs/01-全景全书.md#sec-10-1)（行 1055、1076）准确收束 Anth-11 定位与 TTFT 指标。
- **`03-工程精要.md`**：
  - 在 [`#sec-1-1`](../../../docs/03-工程精要.md#sec-1-1)（行 27–35）清晰区分三类对象「应拥有的状态」和「被替换时要能回答的问题」，准确写出 TTFT 改善的本质是「移除启动关键路径上的等待」，并敏锐提示「如果第一步就需要运行测试，容器启动时间可能只是转移到了第二步」。
  - 在 [`#sec-1-5`](../../../docs/03-工程精要.md#sec-1-5)（行 86）将 Anth-11 与业务对账层拉开，指出其恢复的是执行上下文而非订单版本、业务凭据和外发回执。
- **`02-产品精要.md`**：
  - 索引将 Anth-11 映射到 `≈4.4`，[`#sec-4-4`](../../../docs/02-产品精要.md#sec-4-4) 确实讨论了「中断后恢复页该如何向用户诚实展示剩余工作、已验证据与禁令」，在产品主题上与 Anth-11 存在间接呼应。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · 建议章节：`#sec-5-3`（元框架解耦）**
   - **遗漏六组件完整伪代码契约（来自原文 `11-01.webp`）**：现有表格只保留了 3 组件和 4 个函数，漏掉了 `Orchestration` 独立层、`Resources: [{source_ref, mount_path}]`、`Tools: {name, description, input_schema}`、`Harness` 的 `yield Effect<T> -> EffectResult<T>`、`getEvents(session_id) -> PendingEvent[]`、`provision({resources})` 以及对只追加日志**「幂等追加（idempotent appends）」**的要求。
   - **遗漏「Session 不是上下文窗口」整节机制**：未提及 `getEvents()` 位置切片与回溯重读、将不可逆压缩/裁剪/prompt cache 布局下推至 Harness 的关注点分离设计，以及其对 `arXiv:2512.24601` 窗口外上下文对象的借鉴。
   - **遗漏「Pets vs Cattle」故障排障教训与 VPC 动因**：未写单容器 WebSocket 观测窗失明（Harness Bug / 丢包 / 容器离线不可区分）、含用户数据导致无法开 Shell 调试，以及企业 VPC 接入痛点。
   - **遗漏「多手（Many hands）」与跨脑移交**：未记录模型路由多环境是更难的认知任务、为何早期单容器受限于模型能力、以及 `brains can pass hands to one another`；同时凭据外移只写了一句概述，未区分 **Git 初始化注入 remote** 与 **MCP OAuth Vault + Session-scoped Proxy（连 Harness 也不知情）** 两种模式。
   - **遗漏 TTFT 口径前提与 Meta-Harness 动机案例**：未说明原文缺少任务占比与预热基线披露，也未引用文首 `Sonnet 4.5 context anxiety → Opus 4.5 上下文重置变成死重` 来解释为何需要「对接口有主见、对实现中立」。
2. **`02-产品精要` · 建议章节：`#sec-4-4`（上下文中断后，任务究竟还剩下什么）及第 4 章等待/体验相关节**
   - **正文零引用 `Anth-11`**：`#sec-4-4` 实际仅引用 `OAI-01`、`Anth-09`、`DS-08`、`OAI-06`、`DS-07` 与 `MiniMax §4.1`，索引中的 `≈4.4` 映射缺乏正文支撑。
   - **漏掉三个产品/UX 核心命题**：① TTFT 是用户最敏感延迟，延迟创建容器能消除纯推理/查证会话的「启动等待感」；② 单容器黑盒 + 含用户数据无法排障，直接损害托管产品的故障透明度与客服响应能力；③ 凭据隔离在 Vault/代理之后（连 Harness 都不可见），让企业客户更敢将 Agent 接入真实工具与 VPC。
3. **`03-工程精要` · 建议章节：`#sec-1-1`（持久化对象拆分）、`#sec-2-2`（缓存）、第 7 章/安全边界**
   - **接口与契约深度不足**：`#sec-1-1` 未补充 `11-01.webp` 中的 `idempotent appends`、`getEvents()`、`provision({resources})`、`yield Effect<T> -> EffectResult<T>`、`Resources` 与 `Tools` 抽象，导致工程师读完知道「要拆三层」，却看不到 Anthropic 给出的最小接口签名。
   - **缺少可观测性与凭据代理两段关键工程模式**：未吸收「WebSocket 单观测窗无法归因三类故障 + 含数据容器不可 SSH」的排障教训，也未给出 Git remote 注入与 MCP Vault Proxy（session token 换取 vault credentials）的双模式实现参考。
   - **缺少上下文切片与缓存解耦联动**：`#sec-1-1` 与 `#sec-2-2` 均未提及 Anth-11 将 `Session` 耐久存储与 `Harness` 内 prompt cache 组织/压缩变换分离的接口边界。
   - **TTFT 数据缺复现边界说明**：虽指出「容器启动可能后移到第二步」，但未明确标注原文未披露样本量、基线预热状态与非沙盒任务占比。

---

## 8. 互动学习素材雏形

### 反例场景：把「容器没报错、会话可恢复」当成「可以安全上线」

> 某团队参照 Anth-11 将自己的客服 Agent 拆成了无状态 `Harness`、外部 Postgres `Session` 日志和按需 Docker `Sandbox`。上线后，主管在一次工单处理中发现异常：Harness 实例 A 刚通过某外部 SaaS API 发出了一封补偿邮件，但在把回执写入 `Session` 的前一毫秒容器 OOM 崩溃。调度器 `Orchestration` 按 `wake(sessionId)` 立刻拉起无状态实例 B；实例 B 通过 `getSession(id)` 读到的最后一条事件停留在「准备发信」，于是忠实地再次执行了发信工具。与此同时，为了排查卡死问题，团队把所有外部调用日志都塞回了沙盒容器 stdout，结果含客户隐私的数据导致值班工程师依然无法登录容器排障。

**思考题**：这个团队照抄了 Anth-11 的三元解耦，却同时踩中了哪两个坑？其中哪一个 Anth-11 明确教过怎么避开，哪一个恰恰是 Anth-11 原文未解决的边界？

### 证据判断题（含答案与解析）

**题目**：阅读 Anth-11 后，以下哪项陈述**有原文直接证据支撑**？

- A. Managed Agents 在使用相同容器预热基线和 10,000 条真实编码任务对照下，证明端到端任务总耗时下降 60%。
- B. 在 Managed Agents 的 MCP 凭据代理设计中，Harness 进程会短暂持有解码后的 OAuth Token，但保证绝不将其写入 Sandbox 环境变量。
- C. 原文认为用「窄作用域 Token（narrow scoping）」缓解提示词注入的思路存在局限，因为它编码了「模型拿有限 Token 做不了什么」的假设，而模型正在变强。
- D. Anth-11 的 `execute(name, input) → string` 接口已通过内置分布式锁，解决了多大脑同时操作同一只手（Sandbox）的竞态冲突。

**答案**：**C**。

**解析**：
- **A 错**：原文报告的是 **p50 TTFT 约降 60%、p95 TTFT 降超 90%**（首字延迟），并未披露 10,000 条任务、容器预热基线或端到端总耗时下降。
- **B 错**：原文第 2 节明确写出 *"The harness is never made aware of any credentials"*——不仅是 Sandbox，Harness 本身也拿不到任何原始凭据，而是由专用 proxy 用 session token 去 vault 换取凭据后代发。
- **C 对**：原文第 2 节 `The security boundary` 原话指出 *"Narrow scoping is an obvious mitigation, but this encodes an assumption about what Claude can't do with a limited token—and Claude is getting increasingly smart."*
- **D 错**：原文虽提到不同大脑可以相互移交同一只手，但**完全未定义**内置分布式锁或并发互斥机制。

### 可动手小练习：用 60 行代码验证「无状态 Harness + 幂等追加 Session」

**任务**：在本地用 SQLite（或内存数组 + JSONL 文件）实现 Anth-11 图片 `11-01.webp` 中的最小六接口骨架：
1. `Session` 表强制 `(session_id, event_id)` 唯一约束以验证 **idempotent appends**，并实现 `getSession(id)`、`getEvents(id, afterSeq)`（支持按位置切片回溯）和 `emitEvent(id, event_id, payload)`。
2. 编写一个模拟 `Harness` 循环：执行到第 2 步时故意抛出 `RuntimeError` 模拟进程崩溃。
3. 编写 `Orchestration` 的 `wake(session_id)`：捕获崩溃后启动全新 Harness 实例，从最后已提交事件恢复，并刻意模拟一次**沙盒工具崩溃**（返回错误字符串而非抛死整个循环），观察模型决策如何用 `provision({resources})` 重建并完成第 3 步。
4. **进阶追问**：如果在 `emitEvent` 之前插入一次「不可逆外部 POST 写入」模拟，你的重试恢复会发生什么？记录下需要补充哪一个业务层字段（如 `action_id`）才能补齐 Anth-11 没写的那一层。

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

2026 年底回看，`Anth-11` 是托管 Agent 运行时的分水岭，四条原则跨代成立：

1. **三元解耦拒单容器 `Pet`**：分离无状态大脑（`Harness`）、按需双手（`Sandbox + Tools`）与外置状态（`Session`），已获 OpenAI（`OAI-12`）、Google（`Goog-06`）与 DeepSeek（`DS-02`/`DS-18`）印证。`DS-18` 补足经济动机——约 **90%** 沙箱平均 CPU `≤5%`，不解耦便无法挂起省钱或扛抢占。
2. **Session 是窗口外只追加日志**：耐久存储与压缩/缓存解耦，同构于 `DS-19` 的 `SessionEvent` 唯一真相源，支撑换模型后回溯重读。
3. **不可信代码与原始凭据零共处**：Vault 与代理代发已汇流为 `in-flight token swap` / `domain_secrets` / `Git proxy`，否定了窄作用域 Token 与高频弹窗。
4. **薄接口 Meta-Harness 观**：Harness 逻辑随模型进化过期，将稳定契约收敛于六张薄接口，生命周期远长于单代循环。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

`Anth-11` 的主体方向未推翻，但其**工程完备性边界与收益口径**在 2026 年下半年被多篇文献显著收窄：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| `Session` 幂等追加即可撑起可靠恢复 | 仅覆盖容器崩溃与日志重放，未涉不可逆外部写 | **边界收窄**：不能防「外部写已发出、`emitEvent` 落盘前崩溃」的双发；需业务层补 `action_id`、Outbox 事务回执或三态账本 | [Anth-26](../anthropic/Anth-26-building-effective-agent-automations.md) · [DS-08](../deepseek/DS-08-proto-003-execution.md) · [DS-12](../deepseek/DS-12-proto-007-architecture.md) |
| 延迟创建沙盒带来 `p50 -~60%` / `p95 >90%` TTFT 下降 | 未披露无沙盒会话占比、对照基线是否预热镜像及 RPC 成本 | **口径待重测**：移出关键路径主要消除启动等待；若第一步即需跑测试，延迟可能后移到首个工具返回 | [DS-18](../deepseek/DS-18-paper-dsec.md) · [Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |
| 初始化写入 Git remote 配置即实现「Agent 不碰 Token」 | 假设仅通过受限 git 命令使用，未细化防 `.git/config` 读取 | **安全收紧**：在任意 Shell 环境仍存凭据读取风险，生产云端更宜采用独立 `Git proxy` + scoped JWT 或无网卡 `vsock` 离节点换票 | [Anth-13](../anthropic/Anth-13-claude-code-sandboxing.md) · [Anth-15](../anthropic/Anth-15-how-we-contain-claude.md) · [Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |
| 仅凭 `Sonnet 4.5 → Opus 4.5` 放弃 `context reset` | 依赖不再出现「上下文焦虑」的前沿模型 | **模型依赖**：迁往较弱或仍会早停的模型、或超长跨天任务时，仍须保留外部交接文档与离散恢复 | [Anth-09](../anthropic/Anth-09-effective-harnesses-for-long-running-agents.md) · [Anth-10](../anthropic/Anth-10-harness-design-long-running-apps.md) · [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) |
| `execute → string` 支撑「多脑移交同一只手」 | 概念层抽象，无并发互斥、租约与状态归属协议 | **需补契约**：真并发工程仍需独立工作区/沙盒隔离、文件锁或新型 VCS 底座；`string` 返回值也限制了流式与二进制交互 | [Anth-18](../anthropic/Anth-18-building-c-compiler.md) · [Anth-20](../anthropic/Anth-20-redesigning-source-control.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

以下精选 5 篇跨厂/同厂关键文献对照阅读，完整厂内演进脉络另见 [Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)：

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [OAI-12 · 用 Agents API 运行云端 Agent](../openai/OAI-12-introducing-agents-api.md) | OpenAI · 2026-09-10 | **共识+生态分歧**：同为托管 Harness 与沙箱解耦（`Beta`），但 OpenAI 直接开放自有/9 家合作沙箱与 `vault_ids` 可选后端，未披露内部恢复状态机 | 需多云或定制 GPU/VPC 沙箱且愿绑 Codex Harness 时可优先评估 |
| [Goog-06 · Agent Compute Engine 的算力设计](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) | Google Cloud · 2026-10-23 | **底层补完（硬隔离极致）**：在 `Anth-11` 上层契约之下给出硬件信任根（Titan/IPU）、无网卡 `vsock` 离节点飞行换票与 Checkpoint-and-Restore 空闲归零 | 面向高合规多租户、假设 Guest `root` 失守的平台底座参考 |
| [DS-06 · 领域模型](../deepseek/DS-06-proto-001-domain.md) / [DS-08 · 执行与恢复](../deepseek/DS-08-proto-003-execution.md) | DeepSeek · 2026-10-31 | **层次互补**：把 `Ticket`（工单所有权）与 `Assignment`（执行绑定）拆离于 Executor Session 之外，先落库 `Stored work` 并以写历史先于模型调用去重 | 自建多渠道异步自动化成员时，须在 `Session` 之上补这一业务域层 |
| [DS-12 · 系统架构与消息投递](../deepseek/DS-12-proto-007-architecture.md) | DeepSeek · 2026-10-31 | **反例/补丁**：用 SQLite 单事务 `Outbox` 同写回执与 `reply` 副作用队列，提交后再发外部请求，补齐 `Anth-11` 缺失的外部动作一致性 | 只要涉及不可逆外发（通知/工单/写库），必加事务型 Outbox 与对账 |
| [DS-19 · DSH 中文架构手册](../deepseek/DS-19-dsh-architecture-handbook.md) | DeepSeek · 2026-12-20 | **同构深化**：同样以仅追加 `SessionEvent` 为唯一真相源，并用 Cordis 插件微内核 + `waterfall` 管线进一步把 Loop 本身做成可热换能力 | 适合构建需长期演化的开源/内部多工具宿主框架 |

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四条待跨篇复核问题逐一解答**：

1. **四家切层与外部幂等**：`Anth-11` 切在 `Session`/`Harness`/`Sandbox` 接口（`Beta`，缺外部防重）；`OAI-12` 切在托管 Harness + 合作沙箱（`Beta`，未公开事务契约）；`Goog-06` 切在硬件 microVM 与挂起恢复（外部 `Preview`）；仅 DeepSeek `DS-06`/`DS-08`/`DS-12` 在**业务层**拆分 `Ticket` vs `Assignment`，并用 `Stored work` 与事务 `Outbox` 正面处理发前落账与重启去重（`Anth-26` 仅靠 `runs/<date>.md` 三态补丁，仍有并发竞态）。
2. **`Anth-09`→`10`→`11`→`21`/`22` 闭环**：完全闭合。`Anth-09` 应对焦虑设 Reset → `Anth-10` V1 在 Opus 4.5 取消 Reset → `Anth-11` 外置状态留六张薄接口 → `Anth-21` 删 >80% 提示词、`Anth-22` 折回常驻子代理，验证「薄接口 + 随模型做减法」。
3. **Git remote 凭据安全**：风险真实存在。`Anth-13`/`15` 明确本地 `bubblewrap`/`Seatbelt` 非硬边界（`"isn't a security boundary"`），云端实为 `gVisor` + `Git proxy` + scoped `JWT`；无人值守 `Anth-26` 中白名单亦可外泄（参 `Anth-15` 钓鱼 `24/25`），生产应走离节点换票而非沙盒落盘。
4. **「多脑多手」实态**：并非实时共享同一沙盒。`Anth-18`（16 并行）配独立容器，借裸 Git 与 `current_tasks/*.txt` 锁同步；`Anth-20` 因合并队坍塌转建 `Scion` 与免锁测试，证实真并发靠**隔离工作区 + 版本底座**。

**升级后三书与综合母稿落位**：
- `01-全景全书`：[5.3](../../../docs/01-全景全书.md#sec-5-3) · [5.6](../../../docs/01-全景全书.md#sec-5-6)
- `02-产品精要`：[≈4.4 状态恢复](../../../docs/02-产品精要.md#sec-4-4)
- `03-工程精要`：[1.1](../../../docs/03-工程精要.md#sec-1-1) · [1.5](../../../docs/03-工程精要.md#sec-1-5)
- 跨厂综合：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

**互动学习网站模块切入点**：
- **模块名**：**「故障注入实验室：三元解耦 ≠ 零双发」**
- **用户操作**：用户在画布上自由拖拽「强杀断点」（① 调沙盒前 / ② 外部发信完成但 `emitEvent` 落盘前 / ③ `Session` 落盘后），并开关「业务层 `action_id` + Outbox 三态账本」与「`Git proxy` 外置换票」，点击 `wake(sessionId)` 触发恢复与注入测试。
- **观察到的认知反转**：在断点 ② 上，即使严格照抄 `Anth-11` 的幂等日志追加，补偿邮件仍会被无状态 Harness 实例 B **重复发出第二次**；唯有打开业务层 Outbox 并将未知结果冻结为 `maybe posted` / `unknown outcome`，用户才真正看清「运行时会话恢复」与「外部副作用对账」是两层不同问题。
