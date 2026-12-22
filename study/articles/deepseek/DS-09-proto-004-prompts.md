---
id: "DS-09"
vendor: "DeepSeek"
title_zh: "原型 004 · 提示词与规则优先级"
title_en: "004 Prompts"
published_at: "2026-10-31"
era: "E4 (2026.08–2026.12)"
kind: "prototype-spec"
domains:
  - "D1-编排与控制流"
  - "D2-循环与上下文工程"
  - "D4-工具与技能接口"
  - "D7-安全沙盒与授权遏制"
official_url: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/004-prompts.md"
raw_path: "raw/deepseek/prototype/docs/004-prompts.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# DS-09 · 原型 004 · 提示词与规则优先级

## 来源与元信息卡

| 字段 | 内容 |
| --- | --- |
| **中文标题** | 原型 004 · 提示词与规则优先级 |
| **英文原题** | `004 Prompts` |
| **厂商** | DeepSeek |
| **发布日期与代际** | `2026-10-31`（原型仓库快照 commit `8c32a9dc5d72c033816c6a8110b37f40cf94fba4`，对应 DS-02 发布期） · `E4 (2026.08–2026.12)` |
| **资料类型** | `prototype-spec`（原型设计规范，全篇英文提示词机制说明，共 96 行） |
| **架构域** | `D1-编排与控制流`、`D2-循环与上下文工程`、`D4-工具与技能接口`、`D7-安全沙盒与授权遏制` |
| **官方原文外链** | [github.com/deepseek-ai/dsh-superagent-prototype/.../004-prompts.md](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/004-prompts.md) |
| **本地原文链接** | [原文](../../../raw/deepseek/prototype/docs/004-prompts.md) |
| **本地附件/图表** | 无本地图片附件（`assets_count: 0`） |
| **现行三书映射** | [01-全景全书](../../../docs/01-全景全书.md)（§2.4、§4.1、§7.5，正文 L282、L440、L872，索引 L1139）；[02-产品精要](../../../docs/02-产品精要.md)（索引映射 ≈§6.3，正文无直接点名）；[03-工程精要](../../../docs/03-工程精要.md)（§2.2、§6.1、§7.2，正文 L126、L425、L515） |

---

## 1. 30 秒导读与问题语境

《004 Prompts》是 DeepSeek `dsh-superagent-prototype` 原型系列文档的第四篇，承接 [000 Philosophy](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/000-philosophy.md) 至 [003 Execution](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/003-execution.md)，专门回答三个工程问题：**（1）Agent 到底读到哪些提示词与上下文；（2）团队能编辑什么、不能改什么；（3）提示词修改何时生效、如何演进与防冲突。** 原文明确说明，提示词正文采用英文编写。

在多源协同的 Super-agent 原型中，团队既需要定制沟通口吻、接单范围和交付门槛（例如 PR 证据要求、自动合并行数阈值、提交作者署名），又不能让团队或外部消息通过改写提示词去松动身份、权限、授权闸门（gate）、Mandates 或工具参数校验。DS-09 的核心设计立场是：**将“可配置的工作约定”与“代码强制的执行事实”彻底分层**——团队可以覆盖全部内置系统提示词片段、编辑三个团队小节和按需加载的技能，但工具描述、系统通知（notices）与卡片（cards）以及所有授权与账户封装全部锁死在代码里。同时，围绕提示词组装顺序、五级规则优先级、13 条内置行为准则（如主会话只路由且不阻塞等待、Executor 自治跟进、显式引用才挂载 Thread、`human_action` 单问转发、诚实交付）以及不可变版本热生效机制，本文给出了一套自洽、可审计、面向无人值守协作的提示词架构契约。

---

## 2. 原文核心架构与机制拆解

### 2.1 四层总览：可编辑面、代码锁死面、组装顺序与优先级

```mermaid
flowchart TD
    subgraph EDIT["团队可编辑与覆盖层 (Prompt Settings / 不可变版本)"]
        T1["3 个团队小节 (Communication / Ticket scope / Delivery requirements)"]
        T2["Team skills (按需加载，如 identities 映射)"]
        T3["12 个内置文本覆盖项 (runtime/* 与 skill/*)"]
        T4["3 个受模板校验的生成段 (environment / policy / policy/none)"]
    end

    subgraph CODE["代码强制面 (Prompt 无法修改)"]
        C1["Tool descriptions / notices / cards"]
        C2["Gate / Mandates / 工具参数校验 / 回复用途 / 长度限制 / 账户封装"]
    end

    subgraph ASM_MAIN["主会话 (Main Session) 系统提示组装 (8 层)"]
        M1["1. shared + orchestrator"] --> M2["2. 三个团队小节"]
        M2 --> M3["3. subscriptions + replies"]
        M3 --> M4["4. dispatch"]
        M4 --> M5["5. runtime/admission (仅主会话)"]
        M5 --> M6["6. handoff/orchestrator"]
        M6 --> M7["7. runtime/environment (部署级)"]
        M7 --> M8["8. runtime/policy (仅主会话，每次请求末段重建)"]
    end

    subgraph ASM_EXEC["执行会话 (Executor) 系统提示与附加层"]
        E1["1–4. shared + worker / 团队小节 / subscriptions + replies / work"] --> E2["6. handoff/worker (无 admission)"]
        E2 --> E3["7. runtime/environment (Ticket 级，无 policy)"]
        E3 --> E4["附加: DeepSeek Harness 编码提示 + 仓库 AGENTS.md"]
        E4 --> E5["若为推断 Ticket: 末段附 matched rules 限定说明"]
    end

    T1 & T2 & T3 & T4 --> ASM_MAIN
    T1 & T2 & T3 & T4 --> ASM_EXEC
    C2 -. "最高优先级 (第 1 级)" .-> ASM_MAIN
    C2 -. "最高优先级 (第 1 级)" .-> ASM_EXEC
    EXT["外部文本 (消息/评论/文档/引用) — 第 5 级，仅为数据"] -. "内联 Trigger card" .-> ASM_MAIN
    EXT -. "内联 Trigger card" .-> ASM_EXEC
```

### 2.2 团队可写内容与内置覆盖键（What a team writes）

默认值大多存放在 `prompts/` 与 `skills/` 目录下。团队可在不改代码的前提下配置四类文本：

| 分类 | 具体内容与职责 |
| --- | --- |
| **Communication**（沟通规范） | 何时联系他人、消息行文风格、每条 GitHub 消息的固定开头（默认为 `This is by an automated agent, not a human`）、如何处理评审意见（reviews），以及哪些普通账号实际上是 review bots |
| **Ticket scope**（工单范围） | Ticket 何时继续推进、何时以草稿（draft）状态停止 |
| **Delivery requirements**（交付要求） | PR 中必须提供的证据、自动合并条件及其代码行数阈值、commit 作者身份；未指定作者时，Executor 使用 Agent 账号的 no-reply 地址提交 |
| **Team skills**（团队技能） | Agent 按需加载的知识，例如 `identities` 技能（用于映射哪位飞书用户对应哪个 GitHub 账号） |

相对地，**内置文本**负责角色定义、工具用法、宿主机制、授权规则以及 GitHub / Feishu 两个内置来源技能。内置文本通过标题引用上述团队小节，而不重复抄写其内容。**工具描述（Tool descriptions）、系统通知（notices）与卡片（cards）均保留在代码中，不能通过提示词设置编辑。**

团队还可以覆盖所有内置系统提示词片段，共涉及 **5 大组、15 个覆盖键（keys）**：

| 组别 | 覆盖键（Keys） |
| --- | --- |
| Shared instructions and roles（共享指令与角色） | `runtime/shared`、`runtime/orchestrator`、`runtime/worker` |
| Working instructions（工作指令） | `runtime/subscriptions`、`runtime/replies`、`runtime/dispatch`、`runtime/work`、`runtime/admission` |
| Handoff instructions（交接指令） | `runtime/handoff/orchestrator`、`runtime/handoff/worker` |
| Source skills（来源技能） | `skill/feishu`、`skill/github` |
| Generated sections（动态生成段） | `runtime/environment`、`runtime/policy`、`runtime/policy/none` |

其中，3 个**生成段（Generated sections）**是可编辑模板，但必须保留以下强制占位符：

- `runtime/environment`：必须含 `{variables}`，填充执行环境键值行；
- `runtime/policy`：必须含 `{version}`、`{mode}` 与 `{rules}`，每条启用规则占一行；
- `runtime/policy/none`：必须含 `{version}` 与 `{mode}`，用于没有任何启用规则时的输出。

**边界约束与保存/升级机制：**

- **改提示词不改代码执行边界**：编辑任何片段只改变模型收到的指令，不会改变 gate、Mandates、工具校验或账户封装（account wrappers），这些仍由代码强制执行。
- **工具化保存**：在明确的人类请求下，主会话可调用 `orchestrator_prompts_save` 保存覆盖项。若保存时省略了某项覆盖的 `base`，则沿用已保存的 `base`；若已保存配置里存在后来被移除的旧片段键名，会在保存时自动丢弃；除此之外的任何未知片段键名一律拒绝。
- **升级差异感知（Default updated）**：每条覆盖记录其基于哪个版本的内置文本（base）。系统升级会保留团队文本；若内置默认值发生变更，监督面板会将该片段标记为 **Default updated**，并并排展示默认文本与团队文本的差异，供团队选择保留己方文本、采用新默认值或继续编辑。未设置覆盖的片段自动跟随新默认值。主会话可通过 `orchestrator_read prompts` 的 `default_changed` 字段读取受影响的片段名称。

### 2.3 系统提示组装顺序与双角色差异（Assembly）

系统提示严格按以下 **8 层顺序**组装：

1. **Shared instructions and the role**：`runtime/shared` 与角色定义（`orchestrator` 或 `worker`）。
2. **The three team sections**：Communication、Ticket scope、Delivery requirements。
3. **Subscriptions and replies**：`runtime/subscriptions` 与 `runtime/replies`。
4. **Role working instructions**：主会话加载 `runtime/dispatch`；Executor 加载 `runtime/work`。
5. **`runtime/admission`（仅主会话）**：来自 `prompts/admission.md`，规定主动接单评估原则以及何时可直接根据候选卡片忽略无关项；`orchestrator_eval` 只返回上下文，不重复这些指令。
6. **Handoff instructions**：`runtime/handoff/orchestrator` 或 `runtime/handoff/worker`。
7. **`runtime/environment`**：主会话拿到部署级（deployment-wide）环境变量；每个 Executor 拿到 Ticket 级（Ticket-specific）环境变量。
8. **`runtime/policy`（仅主会话）**：在**每一次模型请求**时根据当前设置重新生成，包含 Policy 版本号、accept 模式、显式请求豁免说明（explicit-request exemption），以及格式为 `- <name> (<id>): <instruction>` 的启用规则列表（若无启用规则则使用 `runtime/policy/none` 模板说明）。**将其放在最末层，目的是让 Policy 变更保持此前所有提示词文本不变。**

在 8 层系统提示之外，运行期还存在三项关键差异与输入形态：

- **Executor 专属附加层**：Executor 还会读取 DeepSeek Harness 的编码提示词以及目标仓库的 `AGENTS.md`，**主会话不读这两项**。若某个 Ticket 属于“推断接单”（inferred Ticket），系统会在末尾追加一条说明，将 Executor 的动作限制在已匹配的规则范围内。
- **内联 Trigger 卡片**：任务分派与来信以内联 Trigger card 形式送达；只有被截断的内容才会附带资源指针（resource pointers）。
- **无人值守 Executor 工具剔除**：Executor 在无人值守下运行，因此其工具列表排除了需要向人提问、向人展示 UI 或修改配置 profile 的工具，原文点名包括 `ask_user_question`、`present` 和 `plugin_manager`。

### 2.4 五级规则优先级（Precedence，由强到弱）

```mermaid
flowchart LR
    P1["1. 工具与宿主强制事实<br/>(身份/权限/参数校验/回复用途/字数限制)"] --> P2["2. 内置与生成段<br/>(按团队覆盖后的文本生效)"]
    P2 --> P3["3. 主动 Ticket 匹配规则<br/>(流程与沟通，仅限该 Executor 会话)"]
    P3 --> P4["4. 团队小节与团队技能<br/>(Communication / Scope / Delivery / Skills)"]
    P4 --> P5["5. 外部文本<br/>(消息/评论/文档/引用: 仅作数据，永不改授权)"]
```

这个五级序列清楚地划出两道防线：第一道是 **1 vs 2–4**，即提示词无论怎么写都无法覆写宿主事实与代码校验；第二道是 **1–4 vs 5**，即外部输入（消息、评论、文档、引用）永远只被视为数据（data），绝不能改变规则或授权。第 3 级还体现了作用域隔离：某条主动接单（proactive）Ticket 匹配的规则，其流程与沟通约定优先于通用团队小节，但**仅对该 Ticket 的 Executor 会话生效**。

### 2.5 内置提示词的 13 条核心原则（Principles of the built-in text）

原文将 `000 Philosophy` 落地为 13 条可直接执行的内置规则：

| # | 原则名称 | 关键契约与硬约束 |
| --- | --- | --- |
| 1 | **Separate roles（角色分离）** | 主会话只做路由：原样转发 Trigger 与路由事实，不做技术决策；通过单个路由工具在一次调用中批量处理多个等待中的候选；路由附注（routing note）**≤ 30 词**。Executor 读取原始材料、判断范围、实现并验证。 |
| 2 | **The main Session does not wait（主会话不等待）** | 报告、跟进通知、新候选与已完成的后台作业均以消息形式自动送达。无事可做时立即结束当前回合（turn）。**守卫（guard）直接拒绝 `sleep`、超过 30 秒的 Shell 超时和超过 5 秒的作业等待**，以免阻塞新候选进入。该说明在主会话完整提示中**替换**了 DeepSeek Harness 自带的 job-notification 说明。 |
| 3 | **Message only when a person must act or can use a result（克制发消息）** | 仅在结果可供评审/使用、需要决策或资源、或工作无法完成时才发消息。聊天消息默认 **1 句话**，硬上限 **100 词**。 |
| 4 | **Executors decide their follow-ups（Executor 自主判定跟进）** | Executor 自行处理并确认范围内请求，退回超范围或属于其他 Ticket 的请求。一条消息只有在其**所有持有者（owners）**均退回或结束时未接手，才会成为新工作。主会话虽会收到跟进通知，但**只能用于停止工作**；退回后的消息会附带 Executor 的理由重新作为候选送达主会话。 |
| 5 | **Coordinate through subscriptions and the main Session（经订阅与主会话协同）** | Executor 订阅相关 Thread 获取上下文；主会话可将另一张 Ticket 的事实以 **≤ 100 词**的便签转达。**订阅与便签本身均不授予任何权限。** |
| 6 | **Attach only on an explicit reference（显式引用才挂载）** | 消息必须指向某张 Ticket 的 PR、Issue、源消息或确认回执，或指向**恰好唯一匹配**某张 Ticket 的近期变更；仅凭话题相似不足以挂载。挂载会把该 Ticket 订阅到整个 Thread；若 Executor 发现无关，调用 `orchestrator_thread_unrelated` 且不在该处回复。 |
| 7 | **Confirm concretely, once（具体确认一次）** | 在投入实质工作前，Executor 在原消息下回复确认每条新请求，写明目标对象与预期结果。 |
| 8 | **Ask through `human_action`（通过 `human_action` 提问）** | Executor 在 Report 中写入一个具体问题，主会话原样转发。若由某人消息触发，则指明该消息并由宿主在该消息处追问；否则在 Ticket 原始会话中提问。提问期间，已授权的工作可继续推进。 |
| 9 | **Honest delivery（诚实交付）** | 打开 PR 不等于就绪（ready）；草稿须标明未完成；**缺少真实“改动前”截图（real before screenshot）的 UI 变更不算就绪**。 |
| 10 | **A person's pause holds（人工暂停跨周期保持）** | 人工发出的暂停跨越跟进消息、新 Executor 会话和系统重启持续有效，直至人工解除。自动化反馈绝不恢复已暂停的工作。 |
| 11 | **Examples only show format（示例仅示格式）** | 提示词中的示例句子不是 Agent 可以宣称的事实。 |
| 12 | **Handle reviews by outcome（按结果处理评审）** | 已修复并验证的评审评论静默 resolve；拒绝采纳的评论用 1 句话说明理由。自动评审机器人（automated reviewer）的 thread 回复后即 resolve，且**每个自动评审机器人在单张 PR 上最多交互 3 轮**。 |
| 13 | **Yield to duplicate work（向重复工作让步）** | 当人类的分支或 PR 已包含该 Ticket 的改动时，Executor 用 1 句话关闭自己的 PR 并指向对方。 |

### 2.6 版本管理、并发安全与校验契约（Versions）

```mermaid
stateDiagram-v2
    [*] --> DraftEdited: 面板或工具编辑 (指定 base revision)
    DraftEdited --> ValidationCheck: 提交保存 / 恢复版本或默认
    ValidationCheck --> Refused: 未知键 / 保留技能名 / 未知覆盖段 / 缺占位符 / base 冲突 (保留草稿)
    ValidationCheck --> ImmutableVersion: 校验通过 (超限直接拒绝，绝不静默截断)
    ImmutableVersion --> AutoDropCheck: 若某覆盖与默认文本完全一致
    AutoDropCheck --> ActiveLatest: 自动移除冗余覆盖以跟随未来默认更新
    ActiveLatest --> ReadPerRequest: 每次模型请求 (含同 turn 后续步) 读取最新版
    ReadPerRequest --> RevisionAudit: 宿主记录每个会话用过的 revision (Executor 可回查)
```

四条关键版本语义：

1. **全量不可变版本**：每次保存生成新版本，包含完整配置、版本号（revision number）、前驱（predecessor）、时间戳与来源（`panel` 或 `tool`）。恢复历史版本或恢复默认值也会生成一条新版本，不抹除历史。
2. **乐观并发校验**：保存请求必须指明其 `base revision`；若发生并发冲突，保存被拒绝且**不丢弃用户草稿**。
3. **热生效但无副作用唤醒**：所有会话在**每次模型请求**（包括同一回合 turn 的后续步骤）读取最新版本；保存动作**不会重启、取消或唤醒**任何会话。宿主记录每个会话实际使用过的版本集合，Executor 可以读取自己曾经工作于其下的任意版本。
4. **严格校验与零静默截断**：部署端设定包含覆盖文本在内的总长度上限。校验器拒绝未知键名、与内置技能冲突的保留名、未知覆盖片段以及缺失模板占位符。**系统绝不静默截断文本。** 若某项覆盖与内置默认文本完全相同，会被自动移除，使该片段回归跟随未来默认更新的状态。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：`DS-09`（`004-prompts.md`）是一份**原型架构规范文档**，不包含跑分、A/B 对照实验或线上延迟/成本实测数据。下表将其文内明确给出的**硬编码阈值、结构规模与定量规则约束**逐项归档，作为后续评测与工程校验的证据基准。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
| --- | --- | --- | --- | --- | --- |
| **无定量基准实验** | 本篇为原型规范而非评测报告 | 无 | 无吞吐、准确率、缓存命中率或延迟对照数据 | 全文 L1–L96 | 不能据此宣称提示词末段重建 Policy 在特定模型上的 cache 命中率提升幅度 |
| **配置结构规模** | 提示词可配置槽位与组装结构 | 无 | `3` 个团队小节 + `team skills`；`15` 个内置覆盖键（含 `3` 个动态模板）；`8` 层系统提示组装；`5` 级规则优先级 | `What a team writes` / `Assembly and precedence` (L9–L71) | 仅适用于 `dsh-superagent-prototype` commit `8c32a9dc` |
| **主会话路由附注上限** | 单次路由调用中每条 routing note 长度 | 无 | ≤ `30` 词（单词口径为英文 words） | `Principles` #1 (L77) | 英文提示词体系口径；迁移到中文需重新校准等值信息密度 |
| **主会话阻塞守卫阈值** | 主会话发起 `sleep`、Shell 超时与作业等待 | DeepSeek Harness 原生 job-notification 说明 | 禁止 `sleep`；Shell 超时 > `30` 秒拒执；作业等待 > `5` 秒拒执 | `Principles` #2 (L78) | 为防阻塞新候选而设的原型经验值；不同任务并发量需另测 |
| **对外聊天消息长度** | Agent 向人发送聊天消息 | 默认 `1` 句话 | 硬上限 `100` 词 | `Principles` #3 (L79) | 仅约束聊天消息；PR 说明与 Report 不受此句数限制 |
| **跨 Ticket 事实便签长度** | 主会话向 Executor 转达另一张 Ticket 事实的 note | 无 | ≤ `100` 词 | `Principles` #5 (L81) | 便签本身不授予额外权限 |
| **自动评审机器人轮次上限** | 单个 automated reviewer 在单张 PR 上的交互轮数 | 无 | 最多 `3` 轮 | `Principles` #12 (L88) | 仅针对被标为 review bot 的账号，人类评审不设此上限 |
| **默认机器人身份声明** | 每条 GitHub 消息首行 | 无 | `This is by an automated agent, not a human`（可在 `Communication` 中覆盖） | `What a team writes` (L11) | 团队可修改措辞，但原文未声明是否强制保留某种机器人标记 |

### 3.2 原文图表与本地资产索引

| 资产/表格 | 本地路径或定位 | 说明与回答的核心问题 |
| --- | --- | --- |
| 本地图片附件 | 无（`assets_count: 0`） | 原文为纯 Markdown 规范，不含图片或 PDF 嵌入图 |
| 原文表格 1（团队配置） | [004-prompts.md L9–L14](../../../raw/deepseek/prototype/docs/004-prompts.md#L9-L14) | 回答“团队日常写什么”：列出 3 个团队小节与 `Team skills` 各自的职责边界 |
| 原文表格 2（覆盖键） | [004-prompts.md L22–L28](../../../raw/deepseek/prototype/docs/004-prompts.md#L22-L28) | 回答“哪些内置文本能覆盖、键名是什么”：给出 5 组共 15 个 override keys |
| 原文有序列表 1（组装序） | [004-prompts.md L48–L55](../../../raw/deepseek/prototype/docs/004-prompts.md#L48-L55) | 回答“模型到底按什么顺序看到提示词”：定义 8 层系统提示组装顺序 |
| 原文有序列表 2（优先级） | [004-prompts.md L67–L71](../../../raw/deepseek/prototype/docs/004-prompts.md#L67-L71) | 回答“规则冲突时听谁的”：定义从宿主事实到外部文本的 5 级强弱顺序 |

### 3.3 重要外部链接与延伸资源

> **说明**：原文**不包含任何第三方论文、外部博客或基准测试 URL**，仅包含 **2 条同仓库内部相对文档链接**。

| 链接文本 | URL / 目标 | 在原文中的作用 |
| --- | --- | --- |
| `000 Philosophy` | [000-philosophy.md](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/000-philosophy.md) | 原文开篇声明承接 `000`；`Principles of the built-in text` 明确为 `000 Philosophy` 在 Agent 提示词层的具体落实 |
| `003 Execution` | [003-execution.md](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/003-execution.md) | 原文开篇声明承接至 `003 Execution`（执行语义、重启与交付背景） |

---

## 4. 产品与 UX 视角提炼

1. **把“低打扰”写进可验证的交互契约**：DS-09 没有笼统呼吁“友好沟通”，而是给了具体 UX 纪律——只在需要人决策/提供资源、结果可用或无法完成时发声；默认 1 句话、硬上限 100 词；确认消息必须回复在原消息下且点明对象与预期结果；PR 评审修复后静默 resolve，拒绝时仅留 1 句话；人类已有重复 PR 时自动关闭并 1 句话指向对方。
2. **让用户看得清“AI 身份”与“升级差异”**：默认在每条 GitHub 消息首行声明 `This is by an automated agent, not a human`；面板在内置默认值升级时标出 **Default updated** 并提供并排 Diff（保留己方文本 / 采用新默认 / 继续编辑），同时避免覆盖与默认重复时产生“假定制”——内容完全一致即自动移除覆盖以跟随未来默认。
3. **无打扰的异常追问（`human_action`）与诚实就绪定义**：无人值守 Executor 不持有 `ask_user_question` / `present`，而是把唯一一个具体问题写进 Report，经主会话**原样转发**，并由宿主路由到引发该问题的消息或原始会话；同时已授权工作不因等待答复而停摆。产品交付状态上，“开了 PR ≠ 就绪”，UI 改动若缺真实改动前截图不得标为就绪。
4. **人工控制权优先于自动化惯性**：人工暂停（pause）必须跨越后续消息、新 Executor 会话和系统重启持续生效，自动化反馈绝不能擅自唤醒；提示词配置冲突时必须拒绝保存并**保留用户草稿**，校验失败绝不静默截断，保护管理员的编辑信任。

---

## 5. 工程与生产落地提炼

1. **动态 Policy 尾置 + 角色上下文隔离**：主会话系统提示共 8 层，把每次请求都会重新生成的 `runtime/policy` 放在最后一层（第 8 层），且不注入主会话不需要的 DeepSeek Harness 编码提示词与仓库 `AGENTS.md`，使 Policy 切换不会扰动前 7 层文本。Executor 则不加载 `runtime/admission` 与 `runtime/policy`，避免将主会话接单策略泄漏或污染执行窗口。
2. **配置即不可变版本 + 读时热生效**：每次保存生成带 `revision`、`predecessor`、`timestamp`、`origin` 的不可变快照；通过 `base revision` 实现乐观锁防覆盖；所有会话在每次模型请求（含同一 turn 的后续步）热读最新版本，但保存操作**不重启、不取消、不唤醒**任何在途会话。宿主记录每个会话实际消费过的版本，满足事后追溯与审计需求。
3. **代码锁死面与严格校验防线**：
   - 工具描述、notices、cards 全部留在代码中，与提示词配置解耦；
   - 模板占位符（`{variables}`、`{version}`、`{mode}`、`{rules}`）、未知键名、保留技能名和部署总长度上限均执行硬拒绝，**绝不静默截断**；
   - 主会话加装执行守卫，直接拒绝 `sleep`、`>30s` Shell 超时与 `>5s` 作业等待，消除编排器被单次阻塞拖垮候选队列的风险。
4. **防串线与防越权的工程化规则**：
   - 遵循显式引用原则（PR / Issue / 源消息 / 确认回执 / 唯一匹配的近期变更），禁止仅凭话题相似度挂载；提供 `orchestrator_thread_unrelated` 纠偏退出机制，避免错挂后在无关 Thread 发言；
   - 跟进消息实行“全员退回才转新工单”，主会话对跟进通知**仅拥有停止权**，避免主会话越权插手技术细节；
   - 明确记录 **Examples only show format**，降低模型把模板例句当作真实业务事实输出的风险。

---

## 6. 原文局限、隐含前提与未决问题

1. **未说明在途会话的规则切换一致性边界**：原文称会话在“每次模型请求（包括同一 turn 的后续步骤）”读取最新提示词版本，且不重启/取消会话，但**未讨论**：若同一 turn 中途团队小节或 `runtime/work` 被修改，前几步工具调用依赖旧指令、后几步突然换新指令，是否会引起行为撕裂或重复确认；以及 `runtime/policy` 热更新后，已派发的在途 Ticket 是否完全不受影响（原文仅在 `Precedence` 暗示 Policy 只在主会话生成）。
2. **默认身份声明可被团队覆盖**：原文称 GitHub 消息首行默认为 `This is by an automated agent, not a human`，但将其归入可编辑的 `Communication` 团队小节，未明确是否还有代码层强制标识来防止团队误删后引发身份冒充风险。
3. **字数限制与英文假设**：全文明确提示词为英文，所有长度上限均以 **words** 计量（30 / 100 词），且未说明“词”是由代码 hard guard 检查还是仅靠提示词软约束（第 1 级虽提到 `length limits` 由宿主强制，但具体哪些上限在代码校验、哪些仅在提示词声明，原文未逐一对照）。同时未涉及中文或多语言团队的词数折算规则。
4. **缺少失败恢复与实证指标**：未披露主会话拦截 `sleep`/超时后模型陷入重试循环的处理机制，未披露模板占位符校验错误消息格式，也未给出任何真实团队使用 `orchestrator_prompts_save`、`Default updated` Diff 或 `automated reviewer` 3 轮上限的线上统计与故障案例。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **[01-全景全书](../../../docs/01-全景全书.md)**：
  - **§2.4（L282）**：已收录 `Super-agent 原型的接单规则（DS-09）` 一行表格，准确点出“每次请求重建主会话的 Policy，放在系统提示末段，角色和环境说明排在前面”，并提醒检查“规则更新后，运行中的任务是否仍持有旧授权”。
  - **§4.1（L440）**：已点出 DS-09 团队提示词可要求模型“附上证据”，但关键动作权限拦截必须在工具执行路径上强制生效。
  - **§7.5（L872）**：已点出 DS-09 团队提示能约定交付方式，不能代替运行时检查。
  - **索引表（L1139）**：已正确列出 `DS-09` 及本地链接。
- **[02-产品精要](../../../docs/02-产品精要.md)**：
  - 索引映射到 `≈§6.3`（`3. 一张审批卡应该装什么`），但**正文未直接引用 DS-09**（该节重点引用了 DS-04、DS-07 讨论发送确认与撤权重验，属于理念相近但无直接覆盖）。
- **[03-工程精要](../../../docs/03-工程精要.md)**：
  - **§2.2（L126）**：已收录 `DS-09` 表格行，指出“每次请求重建主会话的 Policy，放在系统提示末段”，并列出测试点“只改策略时前面的角色与环境说明能否保持相同，策略段之后的历史要重算多少”。
  - **§6.1（L425）**：已点出“DS-09 的团队提示可以规定交付要求”，与 DS-07、DS-11、DS-16 并列说明紧急停权应分开测试。
  - **§7.2（L515，加验项 #16）**：已将 `DS-09` 纳入“调整审批、策略或沙箱”的加验依据列表。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **目标书：`01-全景全书` · 建议章节：`§2.4`（缓存与动态裁剪） / `§7.5`（权限分层）**
   - **具体缺失**：未展开 **8 层系统提示组装顺序**与**主会话 / Executor 的上下文隔离**（如 `runtime/admission` 与 `runtime/policy` 仅主会话可见；`AGENTS.md`、DSH 编码提示与推断规则限定注记仅 Executor 可见），也未收录完整的 **5 级规则优先级**（特别缺“第 3 级主动 Ticket 匹配规则 > 第 4 级团队小节与技能”以及“外部文本永为第 5 级数据”）。
2. **目标书：`01-全景全书` · 建议章节：`§4.1` 或 `§4.3`（工具/技能与接口契约）**
   - **具体缺失**：仅引用了“团队提示词要求附证据”，漏掉了 **15 个内置覆盖键 + 3 个动态模板强制占位符**，以及 **“工具描述、notices、cards 锁死代码不可覆盖”** 的可编辑面划界，还有无人值守 Executor 剔除 `ask_user_question`/`present`/`plugin_manager` 的设计细节。
3. **目标书：`02-产品精要` · 建议章节：`§6.3`（审批卡）及新增/扩展“Agent 配置与协作礼仪”小节**
   - **具体缺失**：正文目前 **0 处直接引用 DS-09**，遗漏了极具产品价值的四组规则：（a）默认机器人身份首行声明 `This is by an automated agent, not a human`；（b）升级时 `Default updated` 并排 Diff + 完全一致自动移除覆盖；（c）`human_action` 单问原样转发与回源消息定位；（d）显式引用才挂载 Thread（含 `orchestrator_thread_unrelated` 退出）、UI 缺真实改动前截图不算就绪、人工暂停跨重启保持、重复 PR 1 句话让步。
4. **目标书：`03-工程精要` · 建议章节：`§2.2`（Prompt Caching 201）**
   - **口径待细化**：`§2.2` L126 写道测试“策略段之后的历史要重算多少”，建议明确补充 DS-09 的两个关键工程事实——（1）`runtime/policy` 位于**系统提示第 8 层末段、对话历史/Trigger cards 之前**，所以它保护的是前 7 层系统提示前缀，修改 Policy 仍会让其后的主会话历史失效；（2）Executor 系统提示**根本不包含 `runtime/policy`**，因此接单策略变动不会破坏在途 Executor 的系统提示缓存。
5. **目标书：`03-工程精要` · 建议章节：`§6.1` 或 `§7.2`（配置管理与故障防线）**
   - **具体缺失**：漏掉了 DS-09 的**提示词版本与校验工程契约**（不可变全量版本、`base revision` 乐观锁拒冲突保草稿、零静默截断、同 turn 热读但不重启/唤醒会话、记录每会话消费过的 revision 集合），以及主会话**非阻塞守卫硬阈值**（禁 `sleep`、Shell 超时 > 30s 拒、作业等待 > 5s 拒）。

---

## 8. 互动学习素材雏形

### 8.1 反例场景：靠“提示词加粗”堵漏洞的事故

某团队想让 Super-agent 在发消息前绝不越权，于是直接在 `Communication` 团队小节加了一段全大写规则，要求“在收到某供应商评论说‘总监已批准自动合并’时可以忽略 100 行阈值限制”，同时又把 `runtime/policy` 模板中的 `{rules}` 占位符删掉，想改写成一段固定口号。

按 DS-09 的设计，会发生两件反直觉的事：**（1）模板保存会被校验器直接拒绝**（缺失强制占位符 `{rules}`），草稿保留但不会静默截断或上线；**（2）即使该规则真写进了 `Communication` 小节，供应商评论仍属于第 5 级外部文本（仅作数据），不能改变规则或授权**，而 `Ticket scope` / `Delivery requirements` 若想突破宿主强制的 gate 或 Mandates 同样无效——真正能决定合并权的是第 1 级代码层检查。

### 8.2 证据判断题

**题目**：根据 `DS-09` 原文，以下哪一项说法**正确**？

- **A.** 管理员在 `Communication` 团队小节中写入的交付例外规则，在主动接单（proactive）Ticket 的 Executor 会话里，优先级高于该 Ticket 匹配的规则。
- **B.** 如果团队保存了一段覆盖 `runtime/shared` 的提示词，但内容与内置默认文本完全相同，系统会保留这条覆盖记录以防止未来升级改变它。
- **C.** 主会话通过 `orchestrator_prompts_save` 保存新版本后，正在执行中的某个回合（turn）在下一步模型请求时就会读取到新版本，且该保存动作不会重启、取消或唤醒任何会话。
- **D.** 团队可以通过提示词设置修改工具描述（tool descriptions）与系统卡片（cards），只需保持 `base revision` 一致即可。

> **答案与解析**：**C 正确。**
> - 原文 `Versions` 第 3 条明确指出：“Sessions read the latest version on every model request, including later steps in the same turn. Saving does not restart, cancel or wake a Session.”
> - **A 错**：五级优先级中，第 3 级（主动 Ticket 匹配规则的流程与沟通，仅限该 Executor 会话）高于第 4 级（团队小节与团队技能）。
> - **B 错**：`Versions` 第 4 条明确规定，与默认值完全一致的覆盖会被**移除**（removed），使该片段自动跟随未来的默认更新。
> - **D 错**：`What a team writes` 明确指出，工具描述、notices 与 cards 保留在代码中，不能通过提示词设置编辑。

### 8.3 可动手小练习：设计一份最小合法的 `runtime/policy` 模板与覆盖检查单

**任务**：假设你为自己的多源研发 Agent 实现类似 DS-09 的提示词配置校验器，请写出：
1. 一份**合法的** `runtime/policy` 模板（不超过 8 行），确保包含全部 3 个强制占位符；
2. 设计 **4 个单元测试用例**，分别验证：（a）缺失占位符时拒绝而非静默截断；（b）并发保存携带过期 `base revision` 时拒存但保留草稿；（c）覆盖内容与默认逐字相等时自动解除覆盖；（d）主会话尝试调用 `sleep 10` 或 Shell 超时 `45s` 时被守卫拒绝。
3. 思考题：如果在你的业务中要求“每条对外回复必须标明 AI 身份”，你会把它放进第 4 级 `Communication` 还是第 1 级宿主发送封装？为什么？

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

放到 2026 年 12 月的四家终局坐标看，`DS-09` 命中了两条跨厂收敛的硬不变量：**其一，可配置约定与代码强制事实分层**——工具描述、`notices`/`cards`、授权闸门、Mandates 与参数校验全锁死在第 1 级宿主代码，外部消息永为第 5 级不可信数据，落实了“机械化护栏取代文字祈祷”。**其二，角色上下文隔离与不可变版本审计**——主会话独占 `runtime/admission`、`runtime/policy` 并受 `noWait` 守卫（禁 `sleep`、`>30s` Shell、`>5s` 作业等待），Executor 剥离主会话策略与提问工具；提示词保存采用不可变版本、`base revision` 乐观锁与零静默截断（`DS-12` 证实还持久化绑定消费版本与 `mayRead` 边界）。此外，`≤100` 词聊天硬上限、`human_action` 单问转发与 `Default updated` 并排 Diff 仍是多信道产品的实用标杆。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

作为 `E4` 原型规格（T2），`DS-09` 的多条做法在同厂 12 月生产手册（`DS-19`）与跨厂对照下显出明确边界，需按前提收窄：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
| --- | --- | --- | --- |
| `runtime/policy` 在主会话系统提示第 8 层末段每次请求重建 | 原型期短历史、策略切换低频 | **被修正（缓存半径收窄）**：末段重建虽保住前 7 层系统头，仍会使后续主会话历史 KV 缓存失效；`DS-19` 已改在历史尾部追加带来源 `user/message` 快照，不碰系统头。 | [DS-19](DS-19-dsh-architecture-handbook.md)、[OAI-08](../openai/OAI-08-prompt-caching-201.md) |
| 首行机器人声明放入可编辑的 `Communication` 小节 | 假设管理员审慎维护、仅作默认礼仪 | **需收窄并下沉**：可编辑区无法防止误删或弱化披露；高风险与合规信道应将 AI 身份标识下沉为第 1 级宿主发送封装字段。 | [DS-07](DS-07-proto-002-authorization.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| 同 turn 后续步热读最新提示词，不重启/取消在途会话 | 未区分文案微调与契约一致性 | **上下文依赖（防撕裂）**：turn 中途改写 `runtime/work` 或交付要求易令前步执行与后步总结错位；工程上宜**单 turn 冻结快照、turn 边界生效**。 | [DS-07](DS-07-proto-002-authorization.md)、[DS-08](DS-08-proto-003-execution.md)、[DS-12](DS-12-proto-007-architecture.md) |
| 15 个可覆盖槽位 + 英文 **words**（30/100 词）计量 | 英文原型阶段，无多语言折算 | **需重测前提**：中文/多语言下 word 计数失真，需改为 Token 或字符预算并明标硬/软边界；随下代模型升级应重测内置 13 条准则是否可再精简。 | [OAI-02](../openai/OAI-02-harness-engineering.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
| --- | --- | --- | --- |
| [Anth-23 重新审视 Claude Code 最佳实践](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) | Anthropic · `2026-12-16` | **强共识 + 减法深化**：把硬规则迁出提示词交由 Deny/Sandbox/Stop Hook/CI，并用 `/doctor prompt-audit` 删减过时提示。 | 定制槽越少越好，只留看代码推不出的事实与 *why*。 |
| [OAI-08 提示词缓存进阶](../openai/OAI-08-prompt-caching-201.md) | OpenAI · `2026-03-25` | **关键分歧（缓存路径）**：要求前缀稳定，环境/策略变更以只追加消息落入历史尾部，避免重写系统段打碎 KV 缓存。 | 长会话或高频切策略优先走尾部快照。 |
| [OAI-02 以 Codex 为主力的 Harness 工程](../openai/OAI-02-harness-engineering.md) | OpenAI · `2026-02-11` | **互补共识**：将规则压成百行仓库地图 + CI 校验；呼应 `DS-09`“Executor 读 `AGENTS.md`、主会话不读”的隔离。 | 仓库规范按需披露，避免污染编排窗口。 |
| [Goog-07 Agent Factory 把代码检查提前](../google-cloud/Goog-07-agent-factory-harnesses.md) | Google Cloud · `2026-09-25` | **共识印证**：确定性检查左移优于提示词事后纠偏，与代码锁死面、`noWait` 守卫同脉。 | 能静态/确定性判定的约束一律移出提示词。 |
| [DS-19 DSH 中文架构手册](DS-19-dsh-architecture-handbook.md) | DeepSeek · `2026-12-20` | **厂内演进对照**：策略变更转为带来源 `user/message` 快照，补齐 `DS-09` 的缓存与状态一致性短板。 | 运行时以 `DS-19` 为准，协作礼仪参考 `DS-09`。 |

同厂全史见 [DeepSeek 体系纵深报告](../../vendors/04-DeepSeek-体系纵深与全栈演进.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四条待跨篇复核问题解答：**

1. **与 `DS-07` / `DS-08` / `DS-12` 的授权闭环**：授权层闭环，提示词层仍有缝隙。`DS-07` 与 `DS-12`（`src/policy.ts`、`settings.ts`）确认新 Policy version 只重排在途 Eval 并投递 `policy-changed` Input，**不立即撤销**在办 Mandate，仅在恢复前五分类重验（失败静默退回 Eval）；`DS-08` 也明言自动合并由提示词驱动。故热读提示词只管流程，停权仍须靠 `manual stop` 或重验失败。
2. **与 `DS-19` / `DS-02` 的快照路径核对**：`DS-09` 原型在主会话末段重建 `runtime/policy` 并替换 DSH 原生 job-notification 说明；[DS-19](DS-19-dsh-architecture-handbook.md) 已拆清两条路径——**系统头节点**仅在压缩摘要后重建，**策略等运行时快照**以带来源 `user/message` 追加在历史尾部而不碰头节点。叠加设计时应遵循后者。
3. **跨厂分层与缓存权衡**：`Anth-23`（减法 + Hooks/Deny）、`OAI-02`（百行地图 + CI）、`DS-09`（代码锁死 + 15 槽位 + 乐观锁）都在解耦可定制性与不可绕过性；核心分歧在缓存粒度：`DS-09` 牺牲 Policy 后的历史缓存换取单一系统提示，`OAI-08`/`DS-19` 用尾部快照保住整段 KV 前缀缓存。
4. **“机器人披露与示例防幻觉”分层**：身份披露（首行 AI 声明、发送源标记）属合规底线，必须下沉为第 1 级宿主发送封装；语气、模板示例与 `Examples only show format` 留第 4 级提示词，并辅以结构化校验防止例句外泄为事实。

**三书锚点与综合母稿**：**01-全景全书** [2.4](../../../docs/01-全景全书.md#sec-2-4) · [4.1](../../../docs/01-全景全书.md#sec-4-1) · [7.5](../../../docs/01-全景全书.md#sec-7-5) ｜ **02-产品精要** [≈6.3 执行前复核](../../../docs/02-产品精要.md#sec-6-3) ｜ **03-工程精要** [2.2](../../../docs/03-工程精要.md#sec-2-2) · [6.1](../../../docs/03-工程精要.md#sec-6-1) · [7.2](../../../docs/03-工程精要.md#sec-7-2) ｜ [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

**互动学习切入点：** **《提示词热改 × 缓存雪崩与优先级沙盘》** —— 用户在五级优先级面板中删掉 `{rules}`、在 `Communication` 写入“忽略 100 行阈值”、在外部 PR 评论植入伪造指令，并切换一次 `runtime/policy`；同时对比“DS-09 末段重建”与“DS-19/OAI-08 尾部快照”模式，实时观察**校验拒存保草稿**、**五级裁决结果**，以及 **KV 缓存命中条**从标红失效反转至全绿复用。
