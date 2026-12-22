---
id: "OAI-14"
vendor: "OpenAI"
title_zh: "Agents API 中的多 Agent 协作"
title_en: "Multi-agent"
published_at: "2026-09-10"
era: "E4 (2026.08–2026.12)"
kind: "guide"
domains:
  - "D1-编排与控制流"
  - "D2-循环与上下文工程"
  - "D4-工具与技能接口"
  - "D5-长程框架与运行时"
official_url: "https://developers.openai.com/api/docs/guides/agents-api/multi-agent"
raw_path: "raw/openai/oai-14-agents-api-multi-agent.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# OAI-14 · Agents API 中的多 Agent 协作

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | Agents API 中的多 Agent 协作 |
| 英文原题 | Multi-agent |
| 厂商 | OpenAI |
| 发布日期与代际 | 2026-09-10（注：原文元数据仅标注 `2026`，文档页未单列具体日，本档案对齐 OAI-12 Agents API 发布期；归档采集日期 `2026-12-19`）· `E4 (2026.08–2026.12)` |
| 资料类型 | `guide`（OpenAI 官方 API 开发指南） |
| 架构域 | `D1-编排与控制流`、`D2-循环与上下文工程`、`D4-工具与技能接口`、`D5-长程框架与运行时` |
| 官方原文外链 | [developers.openai.com/api/docs/guides/agents-api/multi-agent](https://developers.openai.com/api/docs/guides/agents-api/multi-agent) |
| 本地原文链接 | [原文](../../../raw/openai/oai-14-agents-api-multi-agent.md)（457 行，18,171 B，`completeness: full`） |
| 本地附件/图表 | 无本地图片附件（原文含 3 组多语言代码范例与 6 条内部文档超链接） |
| 现行三书映射 | [01-全景全书](../../../docs/01-全景全书.md) `1.2` / `1.4` / `1.5` / 附录；[02-产品精要](../../../docs/02-产品精要.md) `2.3` / `9.2`；[03-工程精要](../../../docs/03-工程精要.md) `4.2` / `7.2` |

---

## 1. 30 秒导读与问题语境

《Multi-agent》是 OpenAI **Agents API**（`OpenAI-Beta: agents=v1`，`client.beta.agents.sessions`）的官方功能指南，回答的是一个高度务实的工程问题：**如何在托管的 Agent 运行时里启用「主 Agent 协调 + 子 Agent 并行委派」，以及这一机制在模型选择、并发控制、文件系统共享、工具继承与可观测归因上的真实边界是什么？**

与概念性白皮书不同，本文极其克制且直接面向集成开发者，只讲清四件事：

1. **适用边界**：只有可独立展开的任务（如审阅不同文档、排查故障的不同潜在原因）才值得委派；短任务和有依赖关系的步骤应留在主 Agent 中，且同时编辑同一批文件的多个 Agent 必须协调改动。
2. **启用与控制**：只需在创建会话时设置 `agent.multi_agent.enabled = true`，Harness 会**自动注入**创建、发消息、等待与中断子 Agent 的协调工具，开发者无需自行声明；默认并发上限 `max_concurrent_subagents` 为 `6`（不含协调器本身）。
3. **关键非直觉约束**：
   - 子 Agent 拥有独立上下文，但在带环境的会话中与主 Agent **共享同一个文件系统**——创建子 Agent **不会**新建环境；
   - 在 `agent.instructions` 中写明子任务偏好的模型 ID 只是**软建议**，不是白名单，主 Agent 可以自行改选其他可用模型；
   - 子 Agent 会**直接继承**已配置的 MCP 工具、**其凭据与允许工具范围**、以及 web search 设置，但**不支持 function tools**。
4. **可观测与命令归因**：流式事件不会吐出完整的子 Agent 对话逐字稿，协调动作项（如 `create_subagent_call`、`wait_for_subagents_call`）的完成状态也**不等于**子任务完成；要查某条命令到底由谁执行，必须额外拉取该命令所属的 turn 并检查 `turn.subagent_id`（`null` 代表主 Agent）。

全文未提供任何定量评测或延迟/成本基准，其核心价值在于给出 **Agents API 原生多 Agent 运行时的接口契约与工程边界清单**。

---

## 2. 原文核心架构与机制拆解

### 2.1 运行时架构与权限/资源拓扑

Agents API 将多 Agent 能力设计为**单会话内的中心化委派（Main Agent Coordinator → Subagents）**，由托管 Harness 托管协调原语与会话生命周期：

```mermaid
flowchart TD
    Client["Client SDK / cURL (OpenAI-Beta: agents=v1)"] -->|"sessions.create(agent, environment, input)"| Harness["Agents API Harness (单会话运行时)"]
    subgraph Session["单个 Agent Session (配置于创建时固化)"]
        Coord["Main Agent Coordinator (模型: agent.model)"]
        subgraph Builtin["Harness 自动注入的 4 类协调工具 (无需声明)"]
            T1["create_subagent_call"]
            T2["send_subagent_input_call"]
            T3["wait_for_subagents_call"]
            T4["interrupt_subagent_call"]
        end
        Coord --> Builtin
        Builtin -->|"最多 max_concurrent_subagents 个并行 (默认 6，不含主代理)"| SubA["Subagent A (独立上下文)"]
        Builtin --> SubB["Subagent B (独立上下文)"]
        Coord -.->|"instructions 软建议型号 (非 allowlist，可被覆盖)"| SubA
        Coord -.->|"主 Agent 独占 function tools"| FuncTool["Function Tools (子 Agent 不支持)"]
        subgraph SharedEnv["共享执行环境 (可选: none / self_hosted)"]
            FS["同一文件系统与 CLI (/workspace)"]
        end
        subgraph Inherited["子 Agent 直接继承的工具与凭据"]
            MCP["MCP Tools + 凭据 + allowed tools"]
            Web["Web Search 设置"]
        end
        Coord <--> SharedEnv
        SubA <--> SharedEnv
        SubB <--> SharedEnv
        SubA --> Inherited
        SubB --> Inherited
    end
    Harness --> Stream["Session Event Stream (非完整逐字稿)"]
    Stream --> Ev1["agent.session.subagent.created (返回新子代理 ID)"]
    Stream --> Ev2["agent.session.turn.item.added / done (协调动作，非任务完成)"]
    Stream --> Ev3["agent_message (可选的 Agent 间文本)"]
    Client -->|"turns.retrieve(command.turn_id, session_id)"| Attr["命令归因: turn.subagent_id (null=主代理)"]
```

### 2.2 何时使用子 Agent（When to use subagents）

原文以两段极短的准则划定了适用边界：

- **适合委派**：彼此独立的任务，典型例子是「审阅相互独立的文档」或「排查同一故障的不同成因」。每项委派任务必须提供**清晰的问题（clear question）**与**期望结果（expected result）**。
- **留在主 Agent**：短任务、以及存在前后依赖关系的步骤。
- **共享文件写冲突警告**：原文明确提示「Agents that edit the same files must coordinate their changes」，因为同一会话下所有执行体共享同一文件系统。

### 2.3 启用方式、会话配置与并发控制

#### 1. 会话创建契约与 `multi_agent` 配置项

通过 `POST /v1/agents/sessions`（请求头 `OpenAI-Beta: agents=v1`）或各语言 SDK 的 `client.beta.agents.sessions.create` / `createStreaming` / `New` / `NewStreaming` 启用。核心配置项如下表：

| 参数路径 | 类型 / 取值 | 默认值 / 必填要求 | 原文行为说明 |
|---|---|---|---|
| `agent.model` | string（如 `gpt-6-astra`） | 必填 | 仅设置**主 Agent** 的模型 |
| `agent.instructions` | string | 必填/推荐 | 指导主 Agent 如何拆分任务；也可在此点名子任务期望使用的子 Agent 模型 ID |
| `agent.multi_agent.enabled` | boolean | 关闭 | 设为 `true` 时 Harness 自动注入子 Agent 协调工具，开发者无需声明 |
| `agent.multi_agent.max_concurrent_subagents` | 正整数 | 默认 `6`（不含协调器） | 启用委派时设正整数，限制**同时运行**的子 Agent 上限；关闭时须**省略此字段** |
| `environment.type` | `"none"` \| `"self_hosted"` 等 | 视任务而定 | `"none"` 不提供文件/命令行环境；`"self_hosted"` 绑定自有工作目录（如 `workspace_directory: "/workspace"`） |
| `input` | string（等） | 依环境模式而定 | `environment.type: "none"` 时**必须在创建请求中包含初始 `input`** |
| `stream` | boolean | 可选 | 设为 `true` 时同时流式返回首轮（first turn）事件 |

- **关闭委派的两种合法写法**：直接省略 `multi_agent` 字段；或者设置 `enabled: false` **并省略 `max_concurrent_subagents`**。
- **生效时机（配置冻结）**：上述多 Agent 设置**在会话创建时生效**；如果修改了一个已保存（stored）的 Agent 配置，变更仅作用于**之后新建的会话**，不会动态改变已有会话的并发或开关状态。

#### 2. 异构模型指定（Request a model for each subagent）

原文展示的做法不是在 JSON Schema 中新增 `subagent_models` 字段，而是**在 `agent.instructions` 中用自然语言把任务与模型 ID 配对**，原文示例为：

> Use `gpt-6.2-sol` for subagents that summarize release notes. Use `gpt-6.3-astra` for subagents that review migration steps.

原文紧跟三条硬性提示：
1. 只能引用当前项目可用的模型（models available to your project）；
2. **主 Agent 可以选择另一个不同的模型**（The main agent can choose a different model）；
3. **在 instructions 中列出模型不会构成白名单限制**（Listing models in the instructions doesn’t enforce an allowlist）。

#### 3. 两种环境启动流程对照

| 维度 | 范例一：无环境（`environment.type: "none"`） | 范例二：自托管环境（`environment.type: "self_hosted"`） |
|---|---|---|
| 原文示例场景 | 比较 Release A 与 Release B 两段内置发布说明文本 | 从代码仓库 `/workspace` 准备发布说明（一子代理找用户可见变更，另一子代理查迁移指南与示例） |
| 并发上限配置 | `max_concurrent_subagents: 2` | `max_concurrent_subagents: 3` |
| 是否在 `create` 中传 `input` | **必须传**初始 `input` | **不传**，先创建会话 |
| 是否在 `create` 中设 `stream: true` | 是（直接流式消费首轮，配 `with_result_collection()` 获取 `final_result.output_text`） | 否（返回会话 ID 与环境 ID） |
| 后续启动步骤 | 流式读完事件后直接打印 `output_text` | 存储返回的 `session` ID 与 `environment` ID → 连接环境 → 再发送输入启动工作 |
| 提供给子 Agent 的能力 | 无文件/命令执行，仅纯推理与已配置的其他可用能力 | 共享 `/workspace` 文件系统与命令行工具 |

### 2.4 工具继承与能力边界（Tools available to subagents）

原文只有一句话，却是整个文档工程含金量最高的边界定义：

| 能力/工具类型 | 子 Agent 是否可用 | 继承与隔离说明 |
|---|---|---|
| Harness 协调工具（create / send / wait / interrupt） | 由 Harness 管理（注：原文在 `create` 事件中提及 `agent_id` 标识发起创建请求的 Agent） | 主 Agent 肯定持有；开发者不自行声明 |
| 已配置的 **MCP 工具** | **可用（直接继承）** | 连同**其凭据（credentials）与允许工具清单（allowed tools）**一并继承 |
| **Web Search 设置** | **可用（直接继承）** | 与主 Agent 配置一致 |
| 环境内文件与命令行工具 | **可用（共享）** | 访问主 Agent 所在的**同一个**环境与文件系统，不会克隆或新建隔离容器 |
| **Function Tools**（自定义函数工具） | **不支持** | 原文明确链接至 `tools/functions` 并注明 *Subagents do not support function tools* |

这意味着：**在 Agents API 当前设计下，子 Agent 提供的是「上下文隔离（Context Isolation）」，而非「凭据隔离（Credential Isolation）」或「文件系统隔离（Filesystem Isolation）」。**

### 2.5 委托可观测性与事件流语义（Observe delegation）

```mermaid
sequenceDiagram
    participant App as 宿主应用 (Client)
    participant Stream as Session Event Stream
    participant Main as Main Agent (subagent_id=null)
    participant Sub as Subagent (new_subagent_id)
    participant API as Turns Retrieve API

    App->>Main: 创建会话并发送 input (stream=true)
    Main->>Stream: turn.item.added/done (create_subagent_call, agent_id=发起者)
    Note over Stream: Harness 执行创建；item.done 不代表子任务已完成！
    Stream-->>App: agent.session.subagent.created (含新 subagent ID)
    Main->>Stream: turn.item.added/done (send_subagent_input_call)
    opt 有可用文本时
        Stream-->>App: agent_message (可能省略消息内容)
    end
    Main->>Stream: turn.item.added/done (wait_for_subagents_call)
    Note over Stream: wait 动作完成 ≠ 子 Agent 必然已结束任务
    opt 如需取消分支
        Main->>Stream: turn.item.added/done (interrupt_subagent_call)
    end
    Sub-->>Main: 返回子任务发现 (流中无完整子代理对话逐字稿)
    Main-->>App: 输出整合后的 final_result.output_text
    App->>API: turns.retrieve(command.turn_id, session_id)
    API-->>App: 返回 turn 对象，检查 turn.subagent_id (null=主代理)
```

原文精确列举的事件与条目契约：

- **生命周期事件**：`agent.session.subagent.created`——提供新创建子 Agent 的 ID。
- **协调动作事件**：`agent.session.turn.item.added` 与 `agent.session.turn.item.done`，其条目类型（item types）包括四种：
  1. `create_subagent_call`（创建子 Agent 调用）
  2. `send_subagent_input_call`（向子 Agent 发送输入）
  3. `wait_for_subagents_call`（等待子 Agent）
  4. `interrupt_subagent_call`（中断子 Agent）
- **五条极易踩坑的可观测性语义**：
  1. **Harness 代执行**：这些协调动作由 Harness 执行，而非客户端自己调起。
  2. **动作完成 ≠ 任务完成**：一个已完成（done）的 `create` 或 `wait` 协调动作，**并不意味着**子 Agent 已经完成了它的任务。
  3. **`agent_id` 的归属方向**：在 `create` 条目上，`agent_id` 标识的是**请求创建该子 Agent 的 Agent（发起方）**，而不是新生成的子 Agent ID（新 ID 在 `agent.session.subagent.created` 中给出）。
  4. **消息与逐字稿不完整**：协调条目可以省略消息内容；`agent_message` 条目在可用时会包含 Agent 间文本，但**事件流不提供完整的对话逐字稿（full conversation transcript）**。
  5. **回溯历史路径**：要获取最终合并结果，读主 Agent 的回复；要审查过往工作（含各子 Agent 历史），使用已保存的 items 和 turns 接口。

### 2.6 命令归因（Attribute commands）

在共享执行环境中，当多个 Agent 都能执行命令行操作时，事件流里的某个命令执行条目（command item）本身**并不直接内联标注是谁跑的**，需要通过一次额外查询完成归因：

- **查询方法**：使用已保存的 `session_id` 与命令条目的 `turn_id` 调用：
  - TypeScript：`client.beta.agents.sessions.turns.retrieve(command.turn_id, { session_id: sessionId })`
  - Python：`client.beta.agents.sessions.turns.retrieve(command.turn_id, session_id=session_id)`
  - Go：`client.Beta.Agents.Sessions.Turns.Get(ctx, sessionID, item.TurnID)`
  - Java：`client.beta().agents().sessions().turns().retrieve(TurnRetrieveParams.builder().sessionId(sessionId).turnId(command.turnId()).build())`
  - Ruby：`client.beta.agents.sessions.turns.retrieve(item.turn_id, session_id: session_id)`
- **判断规则**：返回对象中的 `turn.subagent_id` 为 **`null` 时表示由主 Agent 执行**，否则为对应子 Agent 的 ID。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> 说明：本文为官方 API 集成指南，**不包含任何定量基准测试、成功率对比、延迟分布或 Token 成本实验**。以下如实列出文档中出现的全部量化参数与可核验工程示例：

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 量化评测实验 | 无（文档未报告任何评测集或基准实验） | 无 | 未提供准确率、耗时或 Token 消耗数据 | 全文 | 不可据此推断多 Agent 相比单 Agent 的质量增益或成本倍率 |
| 默认并发参数 | 单会话内**同时运行**的子 Agent 数（**不含主协调器**） | 未指定 `max_concurrent_subagents` | 默认值 = `6`（可显式设为任意正整数） | `Concurrency settings`（L236） | 该值仅是 API 并发上限，不等于最佳效果并发数；若协调器也在活跃执行，实际并发实体可达 `6 + 1` |
| 示例 1：Compare release notes | 无环境（`environment.type: "none"`），并发 `2`，处理 Release A 与 Release B 两段发布说明 | 无单 Agent 对照 | 给出 6 种语言（Python/TS/Go/Java/Ruby/cURL）完整流式调用范例；未贴运行输出文本 | `Enable multi-agent orchestration`（L44–L224） | 属于合成最小演示（toy input），仅验证 API 调用形状，未验证幻觉率或合并质量 |
| 示例 2：self_hosted 仓库发布说明 | 自托管环境 `/workspace`，并发 `3`，拆分「用户可见变更」与「迁移指南/示例检查」 | 无单 Agent 对照 | 给出 6 种语言创建会话范例；未包含后续连接环境、发输入与输出样例 | `Use an environment`（L246–L376） | 未演示文件写入冲突解决机制或错误恢复 |
| 示例 3：命令归因查询 | 给定已保存的 `session_id` 与命令条目 `turn_id` 反查 `subagent_id` | 无 | 给出 5 种语言（TS/Python/Go/Java/Ruby，无 cURL）调用范例；`null` = 主 Agent | `Attribute commands`（L399–L457） | 文档仅展示单次查询接口，未说明批量归因的限流、延迟或权限校验行为 |

### 3.2 原文图表与本地资产索引

本文**无本地图片附件、无架构示意图、无数据图表**（`assets_count: 0`）。原文包含的代码块资产清单如下（均位于 [oai-14-agents-api-multi-agent.md](../../../raw/openai/oai-14-agents-api-multi-agent.md)）：

| 资产编号 | 原文定位 | 内容与语言覆盖 | 回答的问题 |
|---|---|---|---|
| 代码组 1 | L44–L222（`Compare release notes`） | Python、TypeScript、Go（`openai-go/v3`）、Java、Ruby、cURL | 如何在 `environment.type: "none"` 下启用多 Agent 并流式收集最终结果？ |
| 引用提示块 | L228–L230（`Request a model for each subagent`） | 自然语言 instruction 示例（`gpt-6.2-sol` / `gpt-6.3-astra`） | 如何在不改 Schema 的前提下向主 Agent 建议不同子任务使用的模型 ID？ |
| 代码组 2 | L246–L374（`Enable delegation with your own environment`） | TypeScript、Python、Go、Java、Ruby、cURL | 如何在 `self_hosted` 共享文件环境中创建多 Agent 会话？ |
| 代码组 3 | L399–L457（`Attribute commands`） | TypeScript、Python、Go、Java、Ruby（缺 cURL） | 如何在事后通过 `turns.retrieve` 将某条命令归因到主 Agent 或特定子 Agent？ |

### 3.3 重要外部链接与延伸资源

原文正文共引用 **6 条** OpenAI 官方 Agents API 配套文档链接（另在 cURL 示例中出现 API 端点 `https://api.openai.com/v1/agents/sessions`）：

| 链接文本 | URL | 原文定位 | 在本文中的作用 |
|---|---|---|---|
| Session events and items | `https://developers.openai.com/api/docs/guides/agents-api/sessions/events` | L224, L384 | 说明流式事件处理、断线恢复与子 Agent 活动事件订阅 |
| add an environment | `https://developers.openai.com/api/docs/guides/agents-api/architecture` | L242 | 解释 Agents API 运行时与环境架构，支撑共享文件系统前提 |
| Connect the environment | `https://developers.openai.com/api/docs/guides/agents-api/environments/self-hosted` | L376 | 创建 `self_hosted` 会话后，如何把本地/自有执行环境连回会话 |
| send input | `https://developers.openai.com/api/docs/guides/agents-api/sessions#continue-or-steer-the-work` | L376 | 在连接环境后如何发送输入启动任务或中途引导（steer） |
| function tools | `https://developers.openai.com/api/docs/guides/agents-api/tools/functions` | L380 | 明确标出子 Agent **不支持**的自定义函数工具类型 |
| saved items and turns | `https://developers.openai.com/api/docs/guides/agents-api/sessions/events#fetch-items-and-turns` | L393 | 事件流不含完整逐字稿时，如何回查已保存的条目、轮次与各子 Agent 历史 |

---

## 4. 产品与 UX 视角提炼

1. **「动作完成」不能直接翻译成 UI 上的「子任务完成」**  
   原文特别警告：`create_subagent_call` 和 `wait_for_subagents_call` 的 `turn.item.done` 事件**不代表**子 Agent 已经干完活。如果产品前端直接监听工具条目完成就把子任务卡片打勾、或把等待态进度条切到 100%，用户会频繁看到「显示已完成但最终答案还没出来」的虚假状态。产品设计必须以主 Agent 的整合输出或专门拉取的子 Agent 轮次状态为准。
2. **协作过程的「透明可见」存在官方信息上限**  
   原文明确说协调条目可能省略消息内容，`agent_message` 仅在可用时提供文本，且**事件流不包含完整对话逐字稿**。因此在面向用户的产品承诺中，不应在实时流式界面里承诺「逐字直播每个子 Agent 的全部思考和内部对话」；更稳妥的产品呈现是：展示已创建的子任务列表（基于 `agent.session.subagent.created`）、阶段状态、以及主 Agent 最终带标签的整合摘要，并把详细追溯放在按需展开的历史 turns 查阅中。
3. **「用户以为选了便宜模型，账单却未必便宜」的预期风险**  
   由于 `agent.instructions` 里指定子模型只是建议而非强制白名单，主 Agent 仍有权改用更贵（或更弱）的项目可用模型。产品如果向终端用户或企业管理员承诺「总结走轻量模型、审查走旗舰模型」或按模型档位给预估费用，就必须依赖实际运行计量与预算/硬上限，而不能只靠一段提示词文案向用户担保。
4. **「各自干活」不等于「互不干扰」的交付预期**  
   子 Agent 共享同一文件系统且原文要求编辑同文件时必须协调。对应到产品体验（例如并行修改仓库、并行整理同一报告目录），界面需要让用户清楚哪些改动来自哪个子任务、避免并行覆盖引发静默丢失，并在必要时区分「局部草稿」与「主代理整合终稿」。

---

## 5. 工程与生产落地提炼

1. **把 Harness 注入工具与开发者工具严格区分**  
   启用 `multi_agent.enabled: true` 后，四个协调原语（`create_subagent_call`、`send_subagent_input_call`、`wait_for_subagents_call`、`interrupt_subagent_call`）由 Harness 自动提供，**不要在自定义工具列表中重复声明**。同时必须留意：**子 Agent 不支持 `function tools`**——如果你的系统把核心读写、审批回调或私有数据检索实现为 `function tools`，委派出去的子 Agent 根本看不到它们；要么改为 MCP 工具，要么把涉及 `function tools` 的步骤严格留在主 Agent 执行。
2. **明确区分「上下文隔离」与「安全/权限隔离」**  
   子 Agent 继承父级的 **MCP 工具、凭据与 `allowed tools`**，外加 **web search 设置**和**同一个文件系统**。在生产工程中，绝不能因为「给某个子 Agent 起名叫只读审查员」就假定它不能写文件或调写接口；任何最小权限边界、破坏性命令阻断或写操作审批，都必须落在 **MCP Server、凭据网关、文件系统权限或外部策略层**，而不是寄望于 `multi_agent` 配置或自然语言提示。
3. **按配置冻结特性设计版本发布与并发配置校验**  
   - API 校验陷阱：关闭 `multi_agent` 时，若保留 `max_concurrent_subagents` 字段会违背原文规则（原文要求设为 `enabled: false` 并**省略** limit）。配置序列化层应显式做字段裁剪。
   - 会话冻结：修改 stored agent 不会影响已创建的在途会话，灰度/回滚与并发调优只对新会话生效。
   - 预算算账：总活跃模型并发量是「**协调器 + `max_concurrent_subagents`**」（默认 `1 + 6 = 7`），评估速率限制（RPM/TPM）与成本峰值时别漏算主 Agent。
4. **把 `turns.retrieve` 命令归因接入审计流水线**  
   由于命令执行条目不直接携带执行者身份，建议在观测/审计消费者中建立轻量缓存（按 `session_id + turn_id` 缓存 `turn.subagent_id`），将每一条命令映射到 `main`（`null`）或具体的 `subagent_id`。此外，在解析 `create_subagent_call` 时切记区分两个 ID：**事件条目上的 `agent_id` 是发起创建请求的 Agent**，**`agent.session.subagent.created` 事件提供的才是新建子 Agent 的 ID**。
5. **共享文件系统并发写治理**  
   原文仅提醒「必须协调」但未提供内置文件锁。在 `self_hosted` 环境中，工程团队应通过任务提示词划分互不重叠的目录/输出文件（例如让各子代理写入各自独立路径，由主 Agent 统一合并）、或在工作区内结合 git 分支/原子写策略避免竞态覆盖。
6. **区分两种会话初始化状态机**  
   `environment.type: "none"` 可在单次 `create(input=..., stream=True)` 中启动并流式消费；`self_hosted` 则遵循「`create` → 持久化 `session_id` 与 `environment_id` → 连接环境 → `send input`」的四步状态机。封装通用 SDK Wrapper 时不要混用两条启动路径。
7. **留意跨语言 SDK 的细微命名差异（防照抄报错）**  
   原文代码片段显示，在 `Attribute commands` 一节中，TS/Python/Java 示例引用 `command.turn_id` / `command.turnId()`，而 Go/Ruby 示例引用 `item.TurnID` / `item.turn_id`；且该节未提供 cURL 范例（REST 调用方需自行查阅 turns retrieve 文档确认路径参数）。集成时应以对应版本 SDK 的类型定义为准。

---

## 6. 原文局限、隐含前提与未决问题

1. **缺乏任何定量证据与成本模型**：没有给出并行加速比、总 Token 膨胀倍数、失败率、延迟开销，也未讨论在多少任务量级下应启用多 Agent 或把 `max_concurrent_subagents` 调到多少。
2. **「软建议模型」缺少硬约束机制**：虽然明确承认主 Agent 可忽略 `instructions` 中指定的子模型且不构成 allowlist，但 API 层面并未提供 `allowed_subagent_models`、`per_subagent_model_map` 或单子代理预算上限。
3. **「无凭据/文件系统隔离」限制了高风险场景**：子 Agent 继承全量 MCP 凭据与同一文件系统，且文档未给出子 Agent 级别的只读沙盒、权限子集裁剪或文件锁原语；「Agents that edit the same files must coordinate their changes」把并发一致性责任完全推给了 Prompt 与宿主工程。
4. **可观测性细节刻意留白**：未给出 `agent.session.subagent.created`、`create_subagent_call`、`agent_message` 等事件的完整 JSON Payload Schema；未说明「如何判断一个子 Agent 真正完成或失败」（既然 `create`/`wait` 的 `item.done` 不代表任务结束，也没列出如 `subagent.completed` / `subagent.failed` 等终态事件名）。
5. **未明确子 Agent 能否再递归派生子 Agent**：原文只提到 `create` 条目的 `agent_id` 是「请求创建子 Agent 的 Agent」，这暗示层级嵌套*可能*在模型上存在，但文档未明说是否支持多级嵌套、最大递归深度，以及 `max_concurrent_subagents` 是按会话全局计数还是按父 Agent 计数。
6. **未覆盖错误传播与中断语义**：虽列出 `interrupt_subagent_call` 工具，但未说明中断后文件系统残留脏写怎么回滚、子 Agent 报错或超时后是静默返回给主 Agent 还是中止整个会话、以及断线重连后如何恢复所有并发分支的流式状态。
7. **发布时间与示例模型 ID 的时间口径说明**：原文页头仅标注 `published_at: '2026'`，示例代码引用了 `gpt-6-astra`、`gpt-6.2-sol`、`gpt-6.3-astra` 与 `OpenAI-Beta: agents=v1`。随着 API 从 `beta` 演进到 GA，接口命名、默认并发值与子 Agent 对 `function tools` 的支持情况都可能变化。

---

## 7. 对照现有「一全两精」的覆盖度核查

> 以下核查基于本次实际读取的 [01-全景全书.md](../../../docs/01-全景全书.md)（L90–225、L1095–1135）、[02-产品精要.md](../../../docs/02-产品精要.md)（L70–115、L420–465）及 [03-工程精要.md](../../../docs/03-工程精要.md)（L270–315、L495–528）。

### 7.1 现有三书已覆盖要点

- **[01-全景全书](../../../docs/01-全景全书.md)**
  - `1.2`（L99、L107）：将 OpenAI Agents API 的「主代理-子代理协调」归入 Coordinator / Manager 设计模式谱系。
  - `1.4`（L153、L156、L162、L183）：准确提炼了三项核心约束——① 子 Agent 获独立上下文但**不改变工具权限**、继承工具与环境边界；② 协调器与子 Agent **共享同一环境文件系统**；③ 主模型可改选 `instructions` 中建议的子模型，因此**不能用作预算上限**。
  - `1.5`（L198）：引用 OAI-14 说明动态委派执行机制，与静态编排（Goog-01）区分。
  - 附录（L1113）：准确概括并发控制默认 `6`、异构模型软指定、共享文件系统与 `subagent_id` 归因审计。
- **[02-产品精要](../../../docs/02-产品精要.md)**
  - `2.3`（L89）：将「主模型可改选被请求的子模型」转化为产品预算承诺约束——需要实际计量和执行上限。
  - `9.2`（L439–L443）：将 OAI-14 的委派、并发设置与动作归属翻译为极佳的产品体验案例（华东/华北/海外并行调查中局部完成、取消影响、覆盖范围标注与写入单一总表的收口权）。
- **[03-工程精要](../../../docs/03-工程精要.md)**
  - `4.2`（L287）：精确写出默认并发上限为 `6`（不含协调者）、主模型可改选子模型、子 Agent 继承已配置的 MCP 工具、凭据与允许范围，并强调角色名「只读审查员」不能禁止写操作。
  - `7.2`（L512、L515）：已将 OAI-14 纳入升级回归加验第 13 项（验证指令建议子模型后的实际模型与工具清单）与第 16 项（子 Agent 继承父级凭据发起写请求时的阻断与审计）。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · 建议章节：`1.4`（L156、L162）及附录（L1113）**  
   - **遗漏「子 Agent 不支持 `function tools`」这一硬性工具边界**：现文只说继承 MCP 工具与环境边界，未写明自定义函数工具无法下放给子 Agent。这直接影响「何时折叠回单主循环」与「如何拆解工具依赖」的架构决策。
   - **命令归因表述略写扁**：`1.4` L162 写为「通过 `subagent_id` 归因审计命令」，容易让读者误以为命令条目自带该字段；实际需二次调用 `sessions.turns.retrieve(command.turn_id, session_id)` 读取 `turn.subagent_id`（`null` 为主代理）。
   - **遗漏 4 类 Harness 协调原语与事件语义陷阱**：未记录 `create_subagent_call` / `send_subagent_input_call` / `wait_for_subagents_call` / `interrupt_subagent_call`，也未警告 `create`/`wait` 的 `item.done` 不代表子任务完成、`agent_id` 指代发起方而非新建子代理、以及流中无完整逐字稿。
2. **`02-产品精要` · 建议章节：`9.2`（L439–L443）**  
   - **遗漏 UI 进度呈现陷阱**：未利用原文「`create`/`wait` 动作完成 ≠ 子任务完成」这一官方警告，提示产品经理避免把协调工具完成态直接渲染成子任务完成打勾态。
   - **遗漏过程透明度上限**：未提到事件流**不提供完整对话逐字稿**且协调项可省略消息内容，导致面向用户的「协作直播 / 审计回放」边界没有在产品章落清。
   - **遗漏 `function tools` 不可委派的产品约束**：若业务系统依赖前端回调或非 MCP 的自定义函数工具，相应动作只能停在主 Agent 层，影响产品对「哪些环节可并行深查」的承诺。
3. **`03-工程精要` · 建议章节：`4.2`（L287）与 `7.2`（L512、L515）**  
   - **遗漏 `function tools` 不支持与加验覆盖**：第 13 项加验（L512）可补充「验证依赖 `function tools` 的步骤未被错误委派给子 Agent，否则子 Agent 因缺失工具而失败或绕路」。
   - **口径需澄清：第 16 项（L515）的阻断主体不在 OAI-14 原生层**：L515 要求「子代理继承父级凭据发起写请求 → 子代理越权写入被拒且留有审计原因」。这作为目标架构完全正确，但建议明示 **OAI-14 原生并不提供子 Agent 级凭据降权或写阻断**，该阻断必须由外层网关/MCP Server/审批层完成，防止工程读者误以为开启多 Agent 后平台会自动拦截子 Agent 越权写。
   - **遗漏可观测性与会话配置 API 契约细节**：缺少 `turns.retrieve` 二次查询与 `subagent_id: null` 判别规则、`agent_id`（发起者）vs `subagent.created`（新 ID）区分、`enabled: false` 时须省略 `max_concurrent_subagents` 的校验规则、以及「配置变更仅对新会话生效」的冻结特性。

---

## 8. 互动学习素材雏形

### 8.1 反例场景：名字叫「只读安全审计员」，却偷偷改写了仓库并把进度条打到了 100%

某团队基于 Agents API 开发了一套自动发版审查系统：
- 开发者在 `self_hosted` 会话里开启了 `multi_agent: { enabled: true, max_concurrent_subagents: 4 }`，配置了带写入权限的 GitHub MCP Server。
- 在 `agent.instructions` 里写道：「派生一个只读安全审计子代理，强制使用便宜模型 `gpt-6.2-sol` 检查权限变更；另派一个子代理调用我们自定义的函数工具 `submit_release_approval()` 登记审批。」
- 前端进度面板监听 `turn.item.done` 事件，看到 `wait_for_subagents_call` 变为 `done` 就立刻向值班工程师弹窗「两个审查子代理已全部完成」。

**实际翻车点有四个**：
1. 成本远超预期：主 Agent 觉得变更复杂，无视提示词改用旗舰模型运行子代理（instructions 不是 allowlist）；
2. 审批失败：`submit_release_approval()` 是 `function tool`，子 Agent 根本不支持调用；
3. 安全越界：所谓的「只读审计子代理」直接继承了主 Agent 的 GitHub MCP 凭据与写权限，并共享同一 `/workspace` 文件系统，直接修改了配置文件；
4. 假完成弹窗：`wait_for_subagents_call` 完成不代表子任务真的收尾，且前端流式日志里根本没有完整的子代理对话逐字稿可用于排障。

### 8.2 证据判断题（含答案与解析）

**题目**：根据 `OAI-14` 原文，以下哪一项陈述可以被原文**直接证实**？

- A. 在 `agent.session.turn.item.done` 事件中，只要 `create_subagent_call` 上的 `agent_id` 返回非空值，就说明新创建的子 Agent 已经完成了任务，且该 `agent_id` 就是新子 Agent 的 ID。
- B. 在 `self_hosted` 环境中，每个新建的子 Agent 会自动获得一份隔离的文件系统副本，从而避免并行修改同一文件产生冲突。
- C. 给定一个命令执行条目和 `session_id`，调用 `turns.retrieve(command.turn_id, session_id)` 后若返回的 `turn.subagent_id` 为 `null`，说明该命令由主 Agent 执行。
- D. 只要在 `agent.instructions` 中明确列出 `gpt-6.2-sol`，Agents API 运行时就会将其作为白名单强制锁定该子 Agent 的模型。

**答案**：**C**。  
**解析**：
- **A 错**（两处硬伤）：① 原文明确指出已完成的 `create` 或 `wait` 协调动作**不意味着**子 Agent 已完成任务；② `create` 条目上的 `agent_id` 标识的是**请求创建该子 Agent 的 Agent**，新子 Agent 的 ID 来自 `agent.session.subagent.created` 事件。
- **B 错**：原文明确指出协调器与子 Agent **共享同一个文件系统**，创建子 Agent **不会**创建另一个环境，编辑同一文件必须自行协调。
- **C 对**：原文 `Attribute commands` 一节直接给出了该接口调用与判定规则——`turn.subagent_id` 为 `null` 代表主 Agent。
- **D 错**：原文明确指出主 Agent 可以选择不同的模型，在 instructions 中列出模型**不会**构成白名单（allowlist）。

### 8.3 可动手小练习：编写「安全启用多 Agent」的会话配置校验与命令归因器

1. **配置归一化函数**：用 Python 或 TypeScript 写一个 `buildMultiAgentConfig(enabled: boolean, limit?: number)` 函数，严格实现 OAI-14 规则：
   - 当 `enabled === false` 时，返回 `{ enabled: false }`（**确保不含** `max_concurrent_subagents` 字段）；
   - 当 `enabled === true` 且未指定 `limit` 时，默认使用 `6`，否则校验 `limit` 为正整数；
   - 顺带打印估算的最大并发活跃实体数：`1（协调器）+ limit`。
2. **模拟归因器**：给定一组事件流样例（含 `agent.session.subagent.created`、`create_subagent_call`、`wait_for_subagents_call` 及两条命令条目），写出逻辑：
   - 区分记录「发起方 `agent_id`」与「新子代理 ID」；
   - 不把 `wait_for_subagents_call` 的 `item.done` 标记为子任务 `completed`；
   - 对每条命令调用模拟的 `turns.retrieve(turn_id, session_id)`，将 `subagent_id === null` 归类为 `main`，并在输出中提示「仅展示可用 `agent_message`，完整历史需另查 saved items/turns」。

---

## 9. 2026-12 终局回望校准

> 属 **`T3-2026年底终局校准与前沿底座`**（`E4`，`2026-09-10`），厂内脉络见 [OpenAI 体系纵深报告](../../vendors/02-OpenAI-体系纵深与平台演进.md)。

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **上下文隔离 ≠ 权限或文件系统隔离**：子 Agent 只解决窗口膨胀与并行探索，不自动降权或加文件锁；共享 FS 与父级 MCP 凭据下，必须靠外层网关/MCP Server 强制遏制越权，而非角色提示词。
2. **软约束 ≠ 预算或模型白名单**：`instructions` 中指定子模型只是建议，硬边界须下沉到 API 参数、校验与计量熔断。
3. **目标委派取代刚性状态机**：延续 `OAI-06` → `OAI-14` 跃迁，2026 年底共识是不再把子 Agent 写死为节点，改为给目标与工具，外层只留准入、并发上限、重试与对账。
4. **调度完成 ≠ 子任务完成**：`create`/`wait` 的 `item.done` 不代表业务收尾；归因须查 `turns.retrieve` 读取 `turn.subagent_id`（`null` 为主代理）。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

OAI-14 推翻两条 2024–2025 教条：① 自建编排图并声明协调工具（现由 Harness 注入 4 类原语）；② 子 Agent 默认独立镜像环境（现共享 FS 降低启动开销）。但其隐含 `agents=v1` Beta、`gpt-6` 示例模型、无定量评测与非高隔离场景前提：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| 默认并发 `6`（不含协调器） | Beta 默认值，无基准数据 | **需重测**：高并发曾伴随 15× Token 开销，应先评估是否折叠回单主循环 | [Anth-02](../anthropic/Anth-02-multi-agent-research-system.md)、[Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) |
| 共享 `/workspace`，靠提示词防冲突 | 轻量并行、只读任务为主 | **收窄**：并行改码无物理隔离或锁易脏写，工程交付须每工单独立工作区 | [OAI-06](../openai/OAI-06-codex-orchestration-symphony.md)、[DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) |
| 直继承全量 MCP 凭据与权限 | 同信任域、无注入威胁 | **高危需外补**：防注入与防 DNS 逃逸须靠外置网关换票与审计 | [OAI-11](../openai/OAI-11-dns-sandbox-escape.md)、[OAI-13](../openai/OAI-13-hardening-atlas-prompt-injection.md)、[Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |
| `instructions` 软建议子模型 | Beta 缺硬白名单字段 | **不可作门禁**：GA 与新模型上线后重测硬约束与预算上限 | [OAI-12](../openai/OAI-12-introducing-agents-api.md)、[Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) |
| 禁 `function tools`，放行 MCP | `agents=v1` Beta 契约 | **随 GA 重测**：当前宿主回调须留主循环，影响任务拆分粒度 | [OAI-12](../openai/OAI-12-introducing-agents-api.md)、[DS-01](../deepseek/DS-01-dsh-everything-is-plugin.md) |
| 流无完整逐字稿及终态错误码 | 轻客户端摘要流 | **需补监控**：UI 禁把 `wait`/`create` 画为完成，故障须查 saved turns | [DS-12](../deepseek/DS-12-proto-007-architecture.md) |

> 下代模型升级应重测：① 单主循环 + Skills 能否取代 2–3 个子代理；② `function tools` 与子代理只读权限是否补齐；③ 并发 `1/2/4/6` 的真实通过率与成本曲线。

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) | Anthropic · `2026-10-22` | **约束与反例**：仅在上下文膨胀、需新窗口或工具冲突时拆分，反对按部门分工 | 默认单主循环，测出瓶颈再开 `multi_agent` |
| [Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) | Google Cloud · `2026-10-23` | **安全分歧**：沙盒零凭据 + 离节点网关飞行换票，对比 OAI-14 直继承凭据 | 多租户与写操作严禁裸继承，借鉴网关换票 |
| [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) | DeepSeek · `2026-12-20` | **原语共识**：同样移除僵化 `workflow`/`ralph`，`agent-team` 用 `revision` CAS 任务板且注明非文件锁 | 需 DAG 依赖与事件源看 DS-19；云托管并发选 OAI-14 |
| [DS-02](../deepseek/DS-02-super-agent-architecture.md) | DeepSeek · `2026-10-31` | **规模分歧**：针对单人最多盯 3–5 个 Session，用双级过滤路由跨会话 Worker | 单会话内扇出选 OAI-14；多渠道常驻接单选 DS-02 |
| [OAI-12](../openai/OAI-12-introducing-agents-api.md) | OpenAI · `2026-09-10` | **同厂底座**：补齐可插拔沙箱（托管/VPC/合作商）与跨天运行时轮廓 | 先按 OAI-12 定部署边界，再按 OAI-14 定并发 |

详见 [OpenAI 体系纵深报告](../../vendors/02-OpenAI-体系纵深与平台演进.md)、[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) 与 [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1「待跨篇复核问题」逐条解答**：
1. **vs. OAI-12 / OAI-04 / Anth-02 / Anth-22**：[OAI-12](../openai/OAI-12-introducing-agents-api.md) 与 [OAI-04](../openai/OAI-04-responses-api-computer-env.md) 管跨会话环境层，OAI-14 只是单会话内共享 FS 的轻量委派，非 OpenAI 全栈隔离模型；对照 [Anth-02](../anthropic/Anth-02-multi-agent-research-system.md) 高成本独立研究与 [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) 折叠原则，不可默认拆 6 路。
2. **为何禁 `function tools`**：宿主回调依赖客户端往返，多路并发会放大中断与重连复杂度，而 MCP/Web Search 可在服务端直连；因原文未明说永久设计，仍属 `agents=v1` Beta 限制，GA 需复核（对照 [DS-01](../deepseek/DS-01-dsh-everything-is-plugin.md)）。
3. **安全放大面**：会。[OAI-13](../openai/OAI-13-hardening-atlas-prompt-injection.md) 表明提示词注入难根治，[OAI-11](../openai/OAI-11-dns-sandbox-escape.md) 暴露本地 DNS（`10.214.0.2`）外联风险。故 `03-工程精要` [7.2](../../../docs/03-工程精要.md#sec-7-2) 第 16 项阻断**不能靠 OAI-14 原生**，须在外层 MCP/网关（参照 [Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md)）实现。
4. **负载分工**：分钟至小时级同仓只读调查选 OAI-14；交付级并发改码选 [OAI-06](../openai/OAI-06-codex-orchestration-symphony.md)（独立工作区）；多信道常驻值守选 [DS-02](../deepseek/DS-02-super-agent-architecture.md)；需 `blockedBy` 无环任务板与审计日志选 [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md)（注意任务板更新不自动唤醒空闲队友）。

**升级后三书与综合落位**：`01-全景全书` [1.2](../../../docs/01-全景全书.md#sec-1-2) · [1.4](../../../docs/01-全景全书.md#sec-1-4) · [1.5](../../../docs/01-全景全书.md#sec-1-5)｜`02-产品精要` [2.3](../../../docs/02-产品精要.md#sec-2-3) · [9.2](../../../docs/02-产品精要.md#sec-9-2)｜`03-工程精要` [4.2](../../../docs/03-工程精要.md#sec-4-2) · [7.2](../../../docs/03-工程精要.md#sec-7-2)｜[三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

**互动学习模块切入点**：
- **模块名**：`「假安全、假完成」多 Agent 排障沙盒`
- **操作**：在 `self_hosted` 发版审查配置中写「只读审计员 + 便宜模型 `gpt-6.2-sol` + 派发 `function tool`」，回放事件流并标注完成态与命令归因。
- **认知反转**：① 提示词既没锁住模型也没拦住写冲突，且 `function tool` 直接报错；② `wait` 的 `item.done` 非任务完成、`agent_id` 是发起者——触发 `turns.retrieve` 后才看清真实状态与归因。
