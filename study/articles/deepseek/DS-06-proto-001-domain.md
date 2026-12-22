---
id: "DS-06"
vendor: "DeepSeek"
title_zh: "原型 001 · 消息、任务与执行的领域模型"
title_en: "001 Domain model"
published_at: "2026-10-31"
era: "E4 (2026.08–2026.12)"
kind: "prototype-spec"
domains:
  - "D1-编排与控制流"
  - "D5-长程框架与运行时"
  - "D7-安全沙盒与授权遏制"
  - "D8-规模并发与无人值守"
official_url: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/001-domain.md"
raw_path: "raw/deepseek/prototype/docs/001-domain.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# DS-06 · 原型 001 · 消息、任务与执行的领域模型

## 来源与元信息卡

| 字段 | 内容 |
| --- | --- |
| 中文标题 | 原型 001 · 消息、任务与执行的领域模型 |
| 英文原题 | `001 Domain model` |
| 厂商 | DeepSeek |
| 发布日期与代际 | 2026-10-31（原型仓库快照 commit `8c32a9dc`，对应 DS-02 发布期） · `E4 (2026.08–2026.12)` |
| 资料类型 | `prototype-spec`（领域模型规格书，共 112 行 / 12,442 B） |
| 架构域 | `D1-编排与控制流`、`D5-长程框架与运行时`、`D7-安全沙盒与授权遏制`、`D8-规模并发与无人值守` |
| 官方原文外链 | [deepseek-ai/dsh-superagent-prototype · docs/001-domain.md](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/001-domain.md) |
| 本地原文链接 | [原文](../../../raw/deepseek/prototype/docs/001-domain.md) |
| 本地附件/图表 | 无本地图片附件（原文内含 1 张 Mermaid 流程图、4 张结构化规范表与 1 张枚举值表） |
| 现行三书映射 | `01-全景全书`（[§1.4](../../../docs/01-全景全书.md#sec-1-4)、[§3.3](../../../docs/01-全景全书.md#sec-3-3)、[§8.4](../../../docs/01-全景全书.md#sec-8-4)）；`02-产品精要`（[§4.1](../../../docs/02-产品精要.md#sec-4-1)、[§4.2](../../../docs/02-产品精要.md#sec-4-2)）；`03-工程精要`（[≈§1.5](../../../docs/03-工程精要.md#sec-1-5)，正文未直接标注 `DS-06`） |

---

## 1. 30 秒导读与问题语境

《001 Domain model》是 `dsh-superagent-prototype` 的**统一领域词表与不变量契约**。原文规定：代码、工具、面板与其余文档必须**且仅能**使用本文命名的概念（第 3 行）。遵循《000 Philosophy》，模型只保留工作所需概念，业务需求一律降格为既有概念的属性。

它要解决的不是「写一个会调工具的机器人」，而是**自动化成员同时接入群聊（Feishu）、代码仓库（GitHub）与 CI 等多条连续事件流时，如何防止五类错乱**：

1. **消息与任务混淆**：把每条事件或会话都当独立任务，导致重复接单、重启重放或跟进丢失原负责人。
2. **上下文与授权混淆**：为查证而订阅讨论串，却把其中发言当新授权，或硬加准入导致讨论中断。
3. **跨平台身份硬建模**：强建 `Principal` / `Membership` 实体并映射跨端账号，把不同来源的准入边界搅在一起。
4. **工单被执行会话绑架**：执行器交接、重试或崩溃时，工单状态跟着 DSH Session 失真。
5. **策略改动强杀在途任务**：规则一改就取消运行中工单，留下半成品。

DS-06 用 **5 个核心概念**（`Source`、`Thread`、`Eval`、`Mandate`、`Subscription`）与 **6 个支撑概念**（`Trigger`、`Correlation`、`Channel`、`Policy`、`Ticket`、`Assignment`）切开正交边界：**`Ticket` 管获准任务，`Assignment` 管单次执行，`Mandate` 管不可变授权，`Subscription` 管免评估直通，「人」与「执行器内部会话/目录」均排除在领域核心之外。**

---

## 2. 原文核心架构与机制拆解

### 2.1 端到端数据流与边界全景

原文 `Flow` 一节（第 5–19 行）描述了从外部事件到写回的完整路径。下面忠实重构原文 `flowchart LR` 并补注关键分流条件与领域边界：

```mermaid
flowchart LR
  S["Source (来源: 游标/机器人身份)"] -->|"Trigger (不可变事件)"| T["Thread (线程: 串行评估队列与订阅表)"]
  T -->|"未由订阅消化的人类消息及非人类事件 (batch)"| E["Eval (无状态评估: Gate + Assessment)"]
  T -->|"Subscription fan-out (免准入扇出为 Input)"| K["Ticket (工单: 持有 Mandate/Channels/Inputs)"]
  E -->|"accept (附 Mandate) / stop"| K
  E -->|"ignore / unavailable"| X["recorded (记录为 Decision)"]
  P["Policy change (策略变更)"] -->|"notice (不撤销在途 Mandate)"| K
  K -->|"Assignment (派工绑定: 1对多时序)"| W["Executor (外部执行器: Session + 目录)"]
  K -->|"Channel (写端回写)"| S
  T -.->|"Correlation (仅补充上下文, 不路由)"| E
```

这一数据流中有三条极易被忽视的**硬性分流规则**（第 7、27、37 行）：

1. **领域入口前预过滤**：`Source` 在事件进入领域之前，就会先丢弃机器人自身发出的消息以及超出监听范围的 `Trigger`。
2. **「订阅扇出」与「进入 Eval」的精准切分**：`Trigger` 会先按 `Subscription` 扇出给订阅了其所在 `Thread` 的相关 `Ticket`。**如果是人的消息，并且已经通过这种方式送达了某张 `Ticket`，它就留在这张 `Ticket` 内，不再进入 `Eval`**；除此之外的每一条 `Trigger`（例如无人订阅的新线程消息、非人类事件等）才进入 `Eval`，由 `Eval` 判断是否请求新工作。
3. **写端与执行端解耦**：执行器在领域之外，只通过 `Assignment` 接入；对外发回复、确认收到、提 PR、解决评审意见，统一视为通过 `Channel` 对 `Source` 执行写操作。

### 2.2 十一大领域概念：核心 vs 支撑与各自不变量

原文明确指出：`Source`、`Thread`、`Eval`、`Mandate`、`Subscription` 构成**核心领域**，其余六项起到支撑作用（第 23 行）。

| 层级 | 概念（中文） | 精确定义 | 必须守住的硬规则（不变量） | 存在理由 |
| --- | --- | --- | --- | --- |
| 核心 | `Source`（来源） | 事件流。区分可复用的 `Source kind`（实现）与单个 `Source instance`（配置：是否运行、监听范围） | 持有自身**读位置**（read position）与机器人身份；定义什么算事件（**含仅随时间成立的条件**）；在入域前丢弃自身消息与超范围事件；将每条 `Trigger` 映射为所属 `Thread` 与可回复的 `Channel` 地址 | 重启时绝不重放旧事件 |
| 核心 | `Thread`（线程） | 按时间排序的 `Trigger` 序列，归组口径由 `Source` 定义 | 同一 `Thread` **同时最多运行 1 个 `Eval`**；可挂接多张 `Ticket`；持有 `Subscription`、运行中的 `Eval` 及 `Decision` 历史 | 为 `Eval` 提供一致视图与上下文 |
| 核心 | `Eval`（评估） | 对一批 `Trigger` 的判定，分两层：**`Gate`（准入，确定性）**与 **`Assessment`（研判，模型）** | 输入：`Trigger` 批次、`Thread` 快照、该 `Thread` 上**全部 `Ticket`（含已结束的）**、当前 `Policy`；输出：`Decision`；**自身无状态** | 决定新工作是否启动、继续或停止 |
| 核心 | `Mandate`（授权） | 一次 `accept` 授予的权限凭证：策略版本、`scope`（范围）、`strength`（强度）、命中规则、发件人在该来源的身份、来源接收方式 | **不可变**；需要更宽范围必须开新 `Ticket`；`Ticket` 结束不会终结它——**只有人的 `stop` 会撤回它，不再支持它的 `Policy` 会吊销它**；已结束 `Ticket` 恢复前需按当前 `Policy` 重新校验 | 说明为何可做这件事，以及最多能做到哪一步 |
| 核心 | `Subscription`（订阅） | `Ticket` 与 `Thread` 之间的多对多关系，由 `Thread` 持有 | 见 2.4 节完整矩阵（含免准入扇出、上下文线程不授权限、已结束与已停止工单差异、删除权限不对称） | 后续讨论无需再次 `@` 智能体即可直达执行器 |
| 支撑 | `Trigger`（触发） | 一条带 `Source` 原生元数据（如 actor 标识）的不可变事件 | 属于 1 个或多个 `Thread`；**将同一 `Trigger` 接单两次只产生 1 张 `Ticket`** | 审计与幂等的基本单位 |
| 支撑 | `Correlation`（关联） | 共享同一 `Trigger` 的多个 `Thread` 之间的关系 | **只补充上下文，绝不参与路由** | 让 `Eval` 能顺藤摸瓜查相关证据 |
| 支撑 | `Channel`（渠道） | `Thread` 的写端，地址格式由 `Source` 定义 | 一个 `Thread` 可有多个 `Channel`；一张 `Ticket` 持有一组 `Channel`；确认、回复、提 PR、解决评审都算写操作 | 统一抽象一切外部写回动作 |
| 支撑 | `Policy`（策略） | 带版本号的研判规则 + 各 `Source` 的专属配置（谁可通过该来源发起工作、名单如何同步、哪些机器人可生成候选） | **版本号覆盖**：研判规则、accept 模式、各 `Source` 分配置；涉及在途 `Ticket` 的变更（如原接单规则变动）会通知到其 `Assignment`，**不撤销 `Mandate`**；**绝不做跨来源身份映射** | 规则变更时必须丢弃正在运行的 `Eval` |
| 支撑 | `Ticket`（工单） | 一项获准工作的单元 | **只有 `Eval` 能创建**；引用其 `Mandate`，持有 `Channel` 与 `Input`；状态 `open → ended`，经人在其 `Thread` 发消息可恢复为 `open`（**被人 `stop` 的除外**）；**自定状态，不跟随执行器状态** | 拥有执行权与报告归属 |
| 支撑 | `Assignment`（派工） | 一张 `Ticket` 与一个 `Executor` 实例的绑定 | 一张 `Ticket` 随时间可有多个 `Assignment`；状态 `pending → running → ended`，**独立于 `Ticket` 演化**；在执行器这一侧，**只有 `Assignment` 的最终报告才能结束 `Ticket`** | 执行器在域外，但「谁在执行」必须在域内 |

### 2.3 三大聚合根与两条刻意的领域外边界

原文第 39–43 行用极短的篇幅划出了聚合边界（Aggregates）与**刻意不纳管的对象**：

- **三个聚合根**：
  1. **`Source` 聚合**：持有读位置（read position）。
  2. **`Thread` 聚合**：持有 `Subscription` 集合、正在串行运行的 `Eval`（运行期间新到达的 `Trigger` 会被**合并进下一批**），以及 `Decision` 历史。
  3. **`Ticket` 聚合**：持有 `Assignment` 列表、`Channel` 集合和 `Input` 列表，并以 ID 引用 `Decision`。
- **刻意排除的实体 #1：「人（Person）」不是领域概念**（第 39 行）。`Trigger` 只携带来源给出的原始 actor 标识；白名单属于该 `Source` 自己的 `Policy` 分配置，使用该来源自身的身份体系；至于「某个人在飞书和 GitHub 上各有什么账号」，只是**提示词文本（prompt text）**，智能体在需要时自行读取。
- **刻意排除的实体 #2：`Executor` 及其 Session/目录在领域之外**（第 41 行）。它只通过 `Assignment` 与领域耦合。

### 2.4 状态解耦与 `Subscription` 路由规则矩阵

DS-06 最精妙的设计，在于把 **`Ticket` 生命周期**、**`Assignment` 生命周期**与 **`Mandate` 效力**完全拆开。三者既不同步生灭，也禁止互相越权修改状态：

```mermaid
stateDiagram-v2
  state "Ticket (工单所有权)" as TicketState {
    [*] --> Open: "Eval accept 创建 (绑定 Mandate)"
    Open --> Ended: "Assignment 最终报告结束"
    Open --> Stopped: "Eval stop (人要求停止, 撤回 Mandate)"
    Ended --> Open: "关联线程收到人消息 (校验 Mandate 有效, 免 Eval)"
    Stopped --> [*]
  }

  state "Assignment (单次执行绑定)" as AssignState {
    [*] --> Pending: "为 Ticket 派发新实例"
    Pending --> Running: "Executor 启动执行"
    Running --> AEnded: "本轮执行结束 / 交接 / 失败"
    AEnded --> Pending: "同 Ticket 另开新 Assignment"
  }
```

> 注：原文中 `Ticket` 表述的状态字面值为 `open → ended`（并区隔「普通结束」与「被人 `stop`」两种终局后果），上图以 `Stopped` 单独标示被人 `stop` 后的不可恢复分支，以便清晰呈现 `Mandate` 撤回语义；`Assignment` 的三态字面值精确为 `pending → running → ended`。

同时，原文第 37 行把 `Subscription` 的全部行为压缩在一个极高密度的单元格里，拆解成矩阵如下：

| 场景 / 主体动作 | 是否扇出到 `Ticket` | 是否触发 `Eval` / 生成 `Decision` | 是否赋予权限 / 恢复 `Ticket` | 关键约束与例外 |
| --- | --- | --- | --- | --- |
| 活跃 `Ticket` 订阅的 `Thread` 收到匹配 `Trigger` | **是**（扇出给全部活跃订阅 `Ticket`） | 若为**人类消息**：**否**；其余事件：仍进入 `Eval`（第 7 行） | **不检查发件人**（免准入） | 授权与上下文由 `Mandate` 分离 |
| 执行器为查上下文而主动关注的 `Thread` | **是**（同路径送达 `Ticket`） | 取决于是否还有其他规则 | **不赋予任何权限，也不得恢复已结束 `Ticket`** | 典型如参考资料/关联讨论 |
| 已结束 `Ticket`（含已关闭或已合并的 PR）收到**人类消息** | **是** | **否**（无 `Eval` 或 `Decision`） | 沿用**同一 `Mandate`** 恢复为 `open`（第 34 行要求恢复前按当前 `Policy` 重新校验） | 保留原订阅 |
| 已结束 `Ticket` 收到**机器人 / CI** 消息 | **否** | 视其他规则而定 | **否** | 理由：执行器恢复时会自行重读 `Thread` |
| **被人 `stop`** 的 `Ticket` 收到任何消息 | **否** | — | **否**（接收任何消息都为空操作） | 人的 `stop` 已撤回 `Mandate` |
| 主 Session（`orchestrator`）想把 `Thread` 挂到既有 `Ticket` | 仅在挂接成功后生效 | — | — | **前提：该消息明确指向该 `Ticket`** |
| **人**删除某 `Thread` 上的 `Subscription` | — | — | — | 可删除该 `Thread` 上的**全部**订阅 |
| **执行器**删除 `Subscription` | — | — | — | **仅可删除本 `Ticket` 觉得无关的线程**；**不得删除**：工单起始线程、以及由 `Source` 强制跟随的线程（如其 PR 线程） |

### 2.5 十二项被否决的设计（Rejected Concepts）

原文 `Rejected concepts` 表（第 45–60 行）是整份规格书含金量最高的反向约束清单——每一条都写明了「我们为什么故意不做」：

| # | 被否决的方案 | 原文给出的否决理由 |
| --- | --- | --- |
| 1 | 建立 `Principal` 或 `Membership` 实体，或跨来源映射身份 | 人只是 `Trigger` 元数据；白名单是各 `Source` 的 `Policy` 分配置；跨来源映射只是提示词文本 |
| 2 | 让 `Eval` 自己调度延迟 `Trigger` | 需要等待的条件应做成普通 `Source`，确保 `Eval` **绝不反向依赖 `Source`** |
| 3 | 为 `Eval` 增加 `waiting` 或 `revoked` 状态 | 等待属于 `Source`；超时的 `Eval` 重新入队其 `Trigger`，或以 `unavailable` 结束 |
| 4 | 强制每个 `Thread` 最多只能有 1 张活跃 `Ticket` | 同一个 `Thread` 可能承载多项独立工作；靠评估时读取 `Ticket` 列表去重 |
| 5 | 增加一种名为 `"append to Ticket"` 的 `Decision` | 追加信息就是 `Subscription` 扇出，**根本不需要 `Eval`** |
| 6 | 在 `Subscription` 上加准入检查 | `Subscription` 覆盖整条 `Thread`；靠 `Mandate` 把授权和上下文分开 |
| 7 | 让 `Correlation` 参与路由 | `Subscription` 负责路由，`Correlation` 只负责补上下文 |
| 8 | 让 `Ticket` 状态直接跟随 DSH Session 状态 | `Ticket` 可以被交接、恢复、或由多个执行器接力，必须自己定义状态 |
| 9 | 允许执行器自己声明「有人让我停下来」 | **只有 `Eval` 才能决定结束的强度（strength）** |
| 10 | `Policy` 变更时直接取消正在运行的 `Ticket` | 强制取消会留下半成品；改为记录变更并投递给对应 `Assignment` |
| 11 | 执行器失败或受阻时锁死其 Session 的全部工具 | 这会把直接在 Session 里介入排查的人以及恢复后的报告也一起拒之门外；**只暂停自动输入即可** |
| 12 | 从报告的自由文本里推断「正在等待人」 | 状态分类需要结构化事实；执行器必须通过**结构化字段**向人提问（即 `Attention`） |

### 2.6 可复用内核 vs 部署态实现

原文第 62–71 行划分了「领域层」与「仓库具体部署层」：概念和规则可跨场景复用；`Source` 实现、`Policy` 内容、`Executor` 实现、`Channel` 实现属于具体部署。每个 `Source` 内部保留自身业务词汇（如消息、会话、通知），入域时翻译成 `Trigger`。

| 组成部分 | 本仓库（`dsh-superagent-prototype`）中的具体实现 |
| --- | --- |
| `Source` | **Feishu（飞书）**：实时事件、历史回补、轮询已订阅话题；**GitHub**：通知、已订阅 Issue/PR、CI 变更、PR 合并或关闭，以及（按开关启用的）仓库内所有新 Issue/PR/评论与默认分支 CI |
| `Policy` | 研判规则，以及每个 `Source` 自己的白名单、同步方式、机器人清单与准入表（admission table） |
| `Executor` | 每张 `Ticket` 独占一个 **DSH Executor Session** 与一个**工作目录**，运行在由 `Executor` 和各 `Source` 共同注册变量（key、value、description）的「执行环境」中 |
| `Channel` | 飞书话题回复、GitHub 评论、GitHub 评审线程回复 |

### 2.7 统一术语表与四大枚举值组

原文第 73–112 行给出 27 条中英双语术语和 4 组枚举，其中几个工程映射尤其关键：
- **`Main Session`（主 Session）**：负责评估 `Trigger`、接单派发 `Ticket` 与对外回复；代码与提示词中命名为 `orchestrator`。
- **`Executor Session`（执行器 Session）**：执行器为单张 `Ticket` 运行的 DSH Session；代码与提示词中命名为 `worker`。
- **关键支撑术语**：`Execution environment`（执行环境，含 `Executor` 与 `Source` 注册的 KV 变量及描述）、`Report`（报告）、`Attention`（待人工决定，等待人回答的结构化问题）、`Disposition`（去向，记录某 `Trigger` 被过滤、评估或扇出的去向）、`Input`（输入，投递给 `Ticket` 的上下文：扇出触发、策略变更、恢复通知及文本）、`Scope`（范围）、`Strength`（强度）。

**四大枚举值组（精确字面值，第 107–112 行）：**

| 枚举组 | 枚举值（英文 · 中文） |
| --- | --- |
| `Decision`（决定） | `accept` 接单 · `stop` 停止 · `ignore` 忽略 · `unavailable` 未完成 |
| `Strength`（强度） | `explicit` 明确 · `inferred` 推断 |
| `Assignment`（派工） | `pending` 待启动 · `running` 执行中 · `ended` 已结束 |
| `Report`（报告） | `progress` 进展 · `waiting` 等待 · `ready` 就绪 · `blocked` 受阻 · `failed` 失败 · `dropped` 无需处理 |

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **性质说明**：DS-06 为**领域模型规格书（`prototype-spec`）**，无基准测试、消融实验或性能指标。下表列出文内工程案例与边界契约：

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
| --- | --- | --- | --- | --- | --- |
| 无定量实验 | — | — | 未报告延迟、召回、准确率、成本或错误率等数值 | 第 1–112 行 | 仅定义设计不变量，不可推断真实流量漏报率或吞吐上限 |
| Feishu / GitHub 双来源映射 | 仓库可部署组件清单 | 领域层抽象 | Feishu：实时/回补/轮询；GitHub：通知/Issue/PR/CI/合并关闭及可选全仓监听 | 第 66–71 行 | 原型仓库部署选择，不等同其他平台已验证同类语义 |
| 已关闭/合并 PR 订阅保留 | 已结束 `Ticket` 唤醒 | 销毁订阅或重走 `Eval` | 保留订阅；人类消息免 `Eval` 沿同 `Mandate` 恢复；Bot/CI 不投递 | 第 37 行 | 依赖执行器恢复时重读 `Thread` 补齐状态变化 |
| 受阻/失败时工具策略 | `Executor Session` 故障 | 锁死全部工具 | 仅暂停自动输入，保留人工直接介入排查与恢复上报 | 第 59 行 | 未定义暂停期 `Input` 积压上限或丢弃策略 |

### 3.2 原文图表与本地资产索引

本文无本地图片附件（`assets_count: 0`）。原文内置 1 张 Mermaid 文本图与 5 张 Markdown 表格：

| 原文定位 | 图表类型与标题/主题 | 它回答的核心问题 |
| --- | --- | --- |
| 第 9–19 行 | Mermaid `flowchart LR`（`Flow`） | `Source`、`Thread`、`Eval`、`Ticket`、`Policy change`、`Executor`、`Channel` 之间的数据流与控制流如何分工 |
| 第 25–37 行 | 表：`Concepts`（11 行） | 每个领域概念的定义、必须维持的硬规则与存在理由分别是什么 |
| 第 47–60 行 | 表：`Rejected concepts`（12 行） | 哪些看起来合理的建模做法被刻意拒绝，以及拒绝它们避免了什么耦合 |
| 第 66–71 行 | 表：`What is reusable`（4 行） | 哪些属于可复用领域内核，哪些属于本仓库的 Feishu/GitHub/DSH 部署实现 |
| 第 77–105 行 | 表：`Glossary`（27 行） | 内部代码、面板、提示词与中英文文档的唯一对照词表 |
| 第 107–112 行 | 表：枚举值组（4 行） | `Decision`、`Strength`、`Assignment`、`Report` 的封闭枚举集与中文名 |

### 3.3 重要外部链接与延伸资源

| 链接 / 引用 | 位置 | 作用与性质 |
| --- | --- | --- |
| [000 Philosophy](../../../raw/deepseek/prototype/docs/000-philosophy.md)（原文相对链接：`000-philosophy.md`） | 第 3 行 | DS-06 极简领域建模原则的上位理念来源（仅保留工作所需概念，业务需求转化为属性） |
| [DS-06 GitHub 原文快照](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/001-domain.md) | 档案外链 | 固定到 commit `8c32a9dc` 的官方规格书版本 |

> 原文正文除相对链接 `000-philosophy.md` 外，**未引用任何外部论文、基准测试或第三方仓库 URL**。

---

## 4. 产品与 UX 视角提炼

DS-06 内嵌了 **5 条克制的产品与人机交互准则**：

1. **三层语言隔离**：面板一次只显示一种语言，点 `(?)` 才展开双语术语表；发到 GitHub/Feishu 给真人看的消息**必须用白话，禁用 `Mandate`/`Assignment`/`Disposition` 等领域词**（第 75 行）。
2. **「普通结束」与「被人叫停」心智分开**：PR 关闭或任务自然 `ended` 后，人再发消息可保留订阅、免重复审批恢复；但人明确 `stop` 即撤回授权，后续对任何消息保持沉默。
3. **「待人决定」必须结构化**：禁止从报告自由文本里猜是否在等人（否决 #12）；必须用结构化 `Attention` 字段配合 `Report` 六态枚举，让面板可靠区分「执行中」与「等你拍板」。
4. **策略改动不炸在途工作，故障不关人于门外**：改规则通知 `Assignment` 而非取消（否决 #10）；失败/受阻只停自动输入、不锁 Session 全部工具（否决 #11），确保人随时介入排查与恢复上报。
5. **免 `@` 自然跟进与非对称退订**：`Subscription` 让协作者无需重复 `@`；**人可删某 `Thread` 的全部订阅**，执行器只能删自己误盯的无关旁支，不得删起源线程与 PR 主线程。

---

## 5. 工程与生产落地提炼

DS-06 可直接迁移为 6 条工程契约：

1. **三大聚合与串行 `Eval`**：按 `Source`（游标）、`Thread`（订阅/串行 `Eval`/决策史）、`Ticket`（`Assignment`/`Channel`/`Input`）划分边界。同 `Thread` 串行跑 `Eval` 并合并运行期新 `Trigger` 为下一批，天然吸收连发 burst 并避免重复建单。
2. **幂等锚在 `Trigger`，防重放锚在 `Source`**：入域前丢弃自身 bot 消息与越界事件并持久化游标；同 `Trigger` 接单两次只生 1 张 `Ticket`。等待型条件做成普通 `Source`，守住 **`Eval` 不反向依赖 `Source`**。
3. **无状态两层 `Eval`**：确定性 `Gate` 判准入与强度，模型 `Assessment` 判需求与去重。`Policy` 变更即丢弃运行中 `Eval`，杜绝旧规则产出新决定。
4. **分离 `Ticket`/`Assignment`/`Mandate` 状态机**：工单主键绝不绑死 Session ID。崩溃或交接时另开 `Assignment`；执行侧**仅 `Assignment` 最终报告可结束 `Ticket`**，且执行器无权自称「人要求停止」（`Strength` 独占归 `Eval`）。
5. **`Subscription` 路由与 `Correlation` 仅补上下文**：严禁把关联关系做成双向转发引发风暴；持续接收必须显式建立 `Subscription`。
6. **把领域外对象留在外面**：白名单拆回各 `Source` 分配置，每张 `Ticket` 独占 Session 与目录，用 KV 描述符注册执行环境。未来替换平台或执行器时，核心领域规则不动。

---

## 6. 原文局限、隐含前提与未决问题

1. **恢复校验失败的去向未闭环**：第 34 行要求已结束 `Ticket` 恢复前按当前 `Policy` 重验 `Mandate`，但第 37 行称人发消息沿同 `Mandate` 恢复且无 `Eval`/`Decision`。校验**失败**时是丢弃、转送 `Eval` 还是发 `Attention`，原文未交代。
2. **订阅线程人类消息绕过 `Eval` 的漏判风险**：第 7 行规定已扇出的人类消息不再进 `Eval`。若用户在已订阅线程中顺带提出**更宽 `scope` 的无关新任务**，原文未提供退回 `Eval` 的机制。
3. **「上下文订阅」缺少显式字段名**：第 37 行区分了起源/来源挂载线程与执行器仅查上下文的线程，但表格与术语表未为 `Subscription` 命名对应类型属性（如 `kind`/`origin`）。
4. **跨来源身份映射放进 Prompt text 的确定性代价**：第 39 行保持极简，却把跨端身份归因与审计一致性从确定性代码移交给模型推理。
5. **Bot/CI 在活跃 `Ticket` 上的双路行为偏简略**：按第 7 行字面语义，此类事件既扇出给活跃 `Ticket` 又进入 `Eval`，原文未细说 `Eval` 与「bot 候选清单」的去噪配合。
6. **`Policy` 变更不取消在途任务的安全窗口**：第 32、58 行改为投递通知而非取消，未说明若新规收紧高危动作时，在途执行器收到通知前如何拦截不可逆副作用。
7. **多项实现细节延后至后续文档**：`Scope` 偏序比较、`accept mode` 取值、`Attention`/`Disposition` 状态机、`Eval` 超时重入队上限、`Report` 六态转换及 `Trigger` 幂等锁/唯一键，均留待后续文档说明（第 75 行）。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

经逐行核对本地三书原文：

| 书籍 | 命中位置 | 实际写到的 DS-06 内容 | 准确度评价 |
| --- | --- | --- | --- |
| `01-全景全书` | [§0.3 L63](../../../docs/01-全景全书.md#sec-0)（总表「循环与运行时」） | 概括为「区分持续委托与执行尝试，已知跟进直达负责人（DS-06、08）」 | 准确但为单句高度概括 |
| `01-全景全书` | [§1.4 L171](../../../docs/01-全景全书.md#sec-1-4)（「分工以后，最强的模型放在哪里」） | 对比 Symphony（看板已立项工单）与 DS-02 §2–3 / DS-06（从连续消息里认出新委托，把已有讨论跟进直接送到对应 Worker） | 准确，抓住了输入形态差异 |
| `01-全景全书` | [§3.3 L390](../../../docs/01-全景全书.md#sec-3-3)（「记忆不仅要能存，还要支持改口与作用域隔离」） | 以「先别发」在总项目与分报告订阅流中的归属为例，说明「区分单次任务处置与全局偏好（DS-06、DS-07）」 | **部分外推**（见 7.2） |
| `01-全景全书` | [§8.4 L958](../../../docs/01-全景全书.md#sec-8-4)（「待办、通知与交接各自解决什么」） | 写「DS-13 给来源定义稳定的消息和讨论标识，DS-06 让跟进回到既有委托」 | 准确但仅单句带过 |
| `01-全景全书` | [附录 L1136](../../../docs/01-全景全书.md#L1136) | 索引写「消息、任务与执行尝试、订阅直通与作用域归属（第 1、3、8 章）」 | 仅索引 1、3、8 章，漏标第 5、7 章 |
| `02-产品精要` | [§4.1 L175](../../../docs/02-产品精要.md#sec-4-1)（「1. 每次更新都应改变用户接下来的选择」） | 表格一行「识别消息归属（DS-02 §3–4、DS-06）｜将『先别发』送回复盘任务，日程另开一项｜归错时用户能否直接纠正」 | 方向对，但有轻微口径偏差（见 7.2） |
| `02-产品精要` | [§4.2 L200](../../../docs/02-产品精要.md#sec-4-2)（「2. 用户改口，哪些工作要作废」） | 「参照 DS-06 区分工作项与单次执行尝试的做法，改口重算或重连都应收在同一张『华东试用复盘』卡下」 | **存在实质口径偏移风险**（见 7.2） |
| `03-工程精要` | [≈§1.5 L88–91](../../../docs/03-工程精要.md#sec-1-5) | 全书正文 **0 次直接引用 `DS-06`**；§1.5 实际使用了 `Ticket` 与 `Assignment` 术语，但全部挂在 `DS-08、12、19` 名下 | 缺源头归因与模型契约 |

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`02-产品精要` · `§4.2`（口径偏移）**：L200 写「改口重算或重连都应收在同一张卡下」。但 DS-06 规定 `Mandate` **不可变，更宽范围须开新 `Ticket`**（第 34 行）——重试/同范围修正沿用原 `Ticket`，**扩权改口则须另开新单**。
2. **`02-产品精要` · `§4.1 / §4.3`（遗漏与轻偏）**：漏收三项 UX 规则：① 面板单语 + `(?)` 双语术语表、对外白话禁黑话（第 75 行）；② 结构化 `Attention` 与 `Report` 六态，禁从自由文本猜「在等人」（第 60、112 行）；③ 普通 `ended` 与被人 `stop` 的不对称恢复，及故障时不锁全部工具（第 37、59 行）。另 L175「归错时用户能否直接纠正」属产品推演，原文仅支持人删整条 `Thread` 订阅与主 Session 在明确指向时挂接。
3. **`01-全景全书` · `§3.3`（归因澄清）**：L390 将「防单次『先别发』固化为长期偏好」归于 `DS-06、DS-07`。需注明 DS-06 本身**不讨论长期记忆**，它提供的是执行域作用域隔离结构（上下文订阅不赋权、多 `Ticket` 共存同 `Thread`、`Mandate` 绑定单单）。
4. **`01-全景全书` · `第 5 / 7 章` 及 `附录 L1136`（漏章与反例库缺失）**：附录仅挂第 1、3、8 章，漏掉第 5 章（`Ticket`/`Assignment` 解耦、三大聚合、`Source` 游标）与第 7 章（两层 `Eval`、`Mandate` 不可变、无跨端映射、策略变更不强杀），亦缺 **12 项 `Rejected concepts`** 反例清单。
5. **`03-工程精要` · `§1.1 / §1.2 / §1.5 / §4 / §6`（零直引）**：正文 **0 次标注 `DS-06`**，却在 §1.5 直接使用 `Ticket`/`Assignment`。建议补上源头引用，并收入 `Trigger` 幂等、`Thread` 串行 `Eval` 批合并、`Policy` 变动丢弃运行中 `Eval`、等待条件做成 `Source`、以及仅 `Eval` 可判 `stop` 强度等契约。

---

## 8. 互动学习素材雏形

### 8.1 反例场景：混用「上下文关注」与「授权路由」

Ticket `#42`（修登录超时 Bug）排查时顺手订阅了「值班群」以参考告警日志。PR 合并后 `#42` 进入 `ended`，值班同事在群里说：「顺便把网关超时从 5s 改成 30s。」若未守住 DS-06 边界：① 该消息会误唤醒 `#42` 并沿用旧 `Mandate` 越权改配置；② 若把 `Correlation` 也当路由，还会扇出到共用某告警的另外三张工单。正确做法：**上下文线程不赋权不恢复、`Correlation` 不路由、扩范围须走 `Eval` 另开新 `Ticket`。**

### 8.2 证据判断题

**题干**：依据 `DS-06`（`001-domain.md`），哪项做法**符合**不变量？

- A. `Policy` 规则收紧时，立即取消所有旧版本 `Ticket` 并撤销 `Mandate`。
- B. PR 合并使 `Ticket` 进入 `ended` 后，CI 通知直接扇出并将其恢复为 `open`。
- C. 同一 `Trigger` 被接单两次只生 **1 张** `Ticket`；同一 `Ticket` 重试或交接可先后绑定多个 `Assignment`。
- D. 执行器读到「先停一下」，自行把 `Ticket` 标为「人要求停止」并撤回 `Mandate`。

**答案与解析**：**C 正确**。A 错（第 32、58 行：只通知 `Assignment`、不撤销 `Mandate`）；B 错（第 37 行：Bot/CI 不投递给已结束 `Ticket`）；C 对（第 28、36 行）；D 错（第 57 行：仅 `Eval` 可决定 `stop` 的 `Strength`）。

### 8.3 可动手小练习（15 分钟）

为你常用的多渠道协作场景画一张 **DS-06 映射卡**：
1. 列出 2 个 `Source`，写清其读位置、入域前丢弃规则和 `Channel`。
2. 判定 3 条事件去向（丢弃 / 扇出免 `Eval` / 进 `Eval`）：① 追踪中线程里人补了复现步骤；② 已合并 PR 对应 `ended` 工单收到 CI 通知；③ 执行器自己发出的状态回执。
3. 对照 `Rejected concepts` 自检是否误加了跨端账号实体、`"append to Ticket"` 决策或将工单绑死在会话 ID 上。

---

## 9. 2026-12 终局回望校准

> 漂移分级：**`T2-中期架构与跨厂分歧焦点`** ｜ 校准基准：2026 年 12 月底四家厂商全史与升级后「一全两精」。本篇以「五核心 + 六支撑」词表与 12 项否决锚定多信道协作边界，主干切分跨厂坚挺，但部分极简假设在企业合规语境下需收窄。

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **`Ticket` / `Assignment` / `Mandate` 寿命解耦（I1）**：获准委托、单次执行尝试（绑定 Session/目录）与不可变授权必须分离，与 `Anth-11` 窗口外 `Session` 日志、`OAI-06` 看板态 vs 内存认领态、`DS-12` SQLite 聚合根一致。
2. **入域前过滤 + 订阅直通 + `Correlation` 不路由**：确定性准入前置、跟进直达负责线程，`DS-02` §7.1 消融证实去掉直通后 Router 决定增约 30%，读缓存从 `2,323 万` 升至 `3,177 万`（+36.8%）。
3. **保护人类注意力与结构化待决（I5）**：禁从自由文本猜「在等人」、区分自然 `ended` 与人工 `stop`、对外白话禁黑话、仅 `Eval` 判 `stop` 强度，均与 `Anth-26`、`Goog-08` 及 `DS-10` 三问面板同向。
4. **`Eval` 永不等待与 `Trigger` 幂等**：等待条件退回 `Source`、游标防重放、`Trigger` 去重接单，避免超时重放生出幽灵工单。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

本篇诞生于单操作者可信仓库原型语境；对照 `DS-07`/`08`/`11`/`12`、`DS-19` 与跨厂方案，以下 4 条前提需收窄或重测：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
| --- | --- | --- | --- |
| **拒建跨端 `Principal`，身份放 Prompt text** | 单团队可信协作，低建模成本 | **收窄**：`DS-07` 暴露普通账号评审员被视作人类、名单外 `explicit` 覆盖跟进；企业审计须在宿主层补回确定性身份绑定 | [DS-07](../deepseek/DS-07-proto-002-authorization.md) · [DS-11](../deepseek/DS-11-proto-006-deployment.md) · [Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |
| **`Policy` 变更只通知，不撤销在办 `Mandate`** | 任务短、合作方善意、无需即时熔断 | **收窄**：`DS-07` 仅在恢复重验时拦旧授权；在途执行器收通知前仍可能越界，须下沉换票/单调守卫/`fail-closed` | [DS-07](../deepseek/DS-07-proto-002-authorization.md) · [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) · [Anth-11](../anthropic/Anth-11-managed-agents.md) |
| **单机 `Engine` 与隐式 `Subscription` 类型** | 单进程本地运行，SQLite 加目录锁 | **实现补齐但限单机**：`DS-12` 分字段与 `followForContext` 落实上下文订阅，但存 8 处硬编码、表只增不删、无分布式扩容 | [DS-12](../deepseek/DS-12-proto-007-architecture.md) · [DS-08](../deepseek/DS-08-proto-003-execution.md) · [OAI-06](../openai/OAI-06-codex-orchestration-symphony.md) |
| **双层路由压制长尾，忽略总 Token 放大** | `DS-02` 耗时模拟编码，优先保延迟 | **需重测**：总读缓存 `2,323 万` 约为单 Session 中性提示（`605 万`）的 `3.84×`；下代强模型下须重测直通与单主循环扇出拐点 | [DS-02](../deepseek/DS-02-super-agent-architecture.md) · [Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

> 本厂演进全史：[DeepSeek 体系纵深报告](../../vendors/04-DeepSeek-体系纵深与全栈演进.md)（重点对照 `DS-05`–`DS-13` 原型与 `DS-19` 主干）。

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
| --- | --- | --- | --- |
| [Anth-11 · Managed Agents](../anthropic/Anth-11-managed-agents.md) | Anthropic · `2026-04-08` | **互补**：均解耦执行与状态；`Anth-11` 做云端三元解耦与凭据外置，`DS-06` 做群聊/PR 授权归属 | SaaS 用 `Anth-11` 底座，上层叠 `DS-06` 委托契约 |
| [OAI-06 · Symphony](../openai/OAI-06-codex-orchestration-symphony.md) | OpenAI · `2026-04-06` | **分歧**：均工单驱动并发；Symphony 状态外置 Linear、调度纯内存，无 `Eval` 与 IM 跟进 | 看板流选 Symphony；IM/CI 混流主动接单选 `DS-06` |
| [Anth-26 · Agent Automations](../anthropic/Anth-26-building-effective-agent-automations.md) | Anthropic · `2026-10-08` | **共识**：均每源持久化书签、失败显式标出；`Anth-26` 重发前 `Verify`，但缺并发幂等键 | 定时简报选 `Anth-26`；多路并发须补 `Trigger` 去重 |
| [Goog-01 · Design Pattern](../google-cloud/Goog-01-choose-agentic-design-pattern.md) | Google Cloud · `2026-11-13` | **分歧**：`Goog-01` 偏静态编排与多 Agent 拓扑；`DS-06` 只固化授权与路由边界 | 合规强流程选 `Goog-01`；高噪协作选 `DS-06` |
| [DS-12 · 原型 007 架构](../deepseek/DS-12-proto-007-architecture.md) | DeepSeek · `2026-10-31` | **同厂落地**：落为纯同步 `Engine`、5 个 `Pick` 视图、SQLite 9 表与事务 `Outbox` | 实现必读，但警惕单机上限与 `DS-11` API 无鉴权 |

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

- **Pass-1 四问逐条解答**：
  1. **`DS-07`/`08`/`12` 闭合**：① 重验失败已闭合（`DS-07` 五分类矩阵，失败保持 `ended`、消息静默回 `Eval`、禁 `attach` 须新 `accept`）；② 上下文订阅仅实现层拆分（`DS-12` `followForContext`、`follows`、`thread` 分列，`DS-08` 明确不赋权不恢复，领域表仍无 `kind`）；③ `Policy` 变更无飞行中硬拦截（`DS-07` 只丢弃在途 `Eval` 并通知存活单，硬兜底须下沉沙盒/换票层）。
  2. **`DS-02` 口径对照**：两层 `Eval` 对应「两级过滤 + 无 Bash `Router`」；订阅直通对应 Fast Path（§7.1 省约 27% 读缓存）；`Ticket`/`Assignment` 简化为 `Worker Session` + Watchdog，省略 `Mandate` 不可变与 12 项否决。
  3. **横向状态归属与去重**：`DS-06` 在本地 SQLite 按 `Trigger` 去重；`OAI-06` 在 Linear + 内存 `claimed`；`Anth-11` 在窗口外幂等 `Session` 日志，三者可分层组合。
  4. **「反过度建模」校验**：`Eval` 不等待与结构化 `Attention` 依然成立；但 Prompt 身份映射与无鉴权控制面（`DS-11`）难以支撑多租户审计，需补确定性绑定与硬隔离（参看 `DS-19` 单调守卫）。
- **三书与综合链接**：`01-全景全书` [1.4](../../../docs/01-全景全书.md#sec-1-4) · [3.3](../../../docs/01-全景全书.md#sec-3-3)（非长期记忆） · [8.4](../../../docs/01-全景全书.md#sec-8-4) ｜ `02-产品精要` [4.1](../../../docs/02-产品精要.md#sec-4-1) · [4.2](../../../docs/02-产品精要.md#sec-4-2)（扩权须开新单） ｜ `03-工程精要` [≈1.5 工单与重试](../../../docs/03-工程精要.md#sec-1-5)（待补直引） ｜ 综合：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。
- **互动学习实验**：**`DS-06 领域路由与越权沙盘`** —— 在值班群/PR/CI 模拟画布中为工单 `#42` 勾选「背景订阅」与 `Correlation`，依次注入同线程跟进、合并后 CI、策略收紧、执行器伪造 `stop` 及扩权改超时 5 类事件，切换「严守不变量 / 允许混用路由」开关。**认知反转**：混用时一条告警关联即唤醒旧单并越权改配置，切回后可见极简领域词表与 12 项否决实为最低成本的失控防火墙。
