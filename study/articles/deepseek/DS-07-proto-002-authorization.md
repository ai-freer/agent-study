---
id: "DS-07"
vendor: "DeepSeek"
title_zh: "原型 002 · 订阅与授权"
title_en: "002 Authorization"
published_at: "2026-10-31"
era: "E4 (2026.08–2026.12)"
kind: "prototype-spec"
domains:
  - "D1-编排与控制流"
  - "D5-长程框架与运行时"
  - "D7-安全沙盒与授权遏制"
  - "D8-规模并发与无人值守"
official_url: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/002-authorization.md"
raw_path: "raw/deepseek/prototype/docs/002-authorization.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# DS-07 · 原型 002 · 订阅与授权

## 来源与元信息卡

| 字段 | 内容 |
| --- | --- |
| **中文标题** | 原型 002 · 订阅与授权 |
| **英文原题** | `002 Authorization` |
| **厂商** | DeepSeek |
| **发布日期与代际** | `2026-10-31`（原型仓库快照 commit `8c32a9dc`，对应 DS-02 发布期） · `E4 (2026.08–2026.12)` |
| **资料类型** | `prototype-spec`（原型设计规格文档） |
| **架构域** | `D1-编排与控制流`、`D5-长程框架与运行时`、`D7-安全沙盒与授权遏制`、`D8-规模并发与无人值守` |
| **官方原文外链** | [docs/002-authorization.md (GitHub)](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/002-authorization.md) |
| **本地原文链接** | [原文](../../../raw/deepseek/prototype/docs/002-authorization.md)（共 155 行 / 13,372 B） |
| **本地附件/图表** | 无本地图片附件；原文含 3 张 Markdown 规格表、0 个外部 URL、1 条仓库内文档链接 |
| **现行三书映射** | [01-全景全书](../../../docs/01-全景全书.md#sec-3-3)（§0.3、§3.3、§7.5、§8.4、附录 DS-07）；[02-产品精要](../../../docs/02-产品精要.md#sec-4-2)（§4.2、§4.4、§6.3、§6.5）；[03-工程精要](../../../docs/03-工程精要.md#sec-6-1)（§6.1、§7.2、§7.3） |

---

## 1. 30 秒导读与问题语境

在持续监听群聊、Issue、PR 与 CI 的主动式 Agent 原型中，**「能看到某条消息」与「被授权基于这条消息开工」是两件完全不同的事**。如果把订阅流、上下文引用和执行授权混在一起，系统就会出现两类失控：要么被无关讨论、机器人日志或引用文档挟持而越权开工，要么在已有工单处理期间被主会话重复派单或强行抢权。

《002 Authorization》作为 [001 Domain model](../../../raw/deepseek/prototype/docs/001-domain.md) 的直接延续，定义了一套**由宿主（Host）强制执行的授权与路由契约**。其核心立场只有一句话（原文 L5）：

> 允许名单（allowed lists）、规则（rules）与委托授权（Mandates）全部由宿主强制执行；消息、评论与引用文档只是决策的输入，不能改变这些权限。

围绕这一原则，全文用 8 个紧耦合的小节回答了五个工程问题：
1. **双路径分流**：新 Trigger 如何走评估路径（`Eval`），而已有任务的讨论如何走订阅路径（`Subscriptions`），以及仅用于了解背景的订阅（Context-only subscriptions）为何不扩大任何权限。
2. **所有权与交回**：人类在已有 Ticket 线程上的跟进归属哪个 Executor，为什么主会话此时几乎不能插手，以及超出范围的消息如何等所有持有者都交回后才重新评估。
3. **强度与准入矩阵**：`explicit` / `inferred` / `not admitted` 三档强度如何由允许名单、是否直接找 Agent、接收范围准入表（Admission table）和机器人名单共同决定。
4. **策略版本与恢复重验**：`off` / `observe` / `auto` 三种接单模式与规则变更如何形成 Policy version，为什么策略收紧**不立即撤销**在办 Ticket 的 Mandate，而是只在**恢复前重验（Revalidation before resume）**时决定去留。
5. **失败与注意力的克制**：当 Eval 超时、失败或遇上策略变更时，何时重试、何时记为 `unavailable`，以及何时才真正打扰人工面板。

---

## 2. 原文核心架构与机制拆解

### 2.1 双路径与消息所有权流转图

```mermaid
flowchart TD
    T["新消息 Trigger (Feishu / GitHub / CI)"] --> S{"是否为订阅线程消息?"}
    S -- "是: 仅背景订阅 (Context-only)" --> CTX["投递为上下文 (不赋予权限/不唤醒已结束 Ticket)"]
    CTX --> CTX2["按普通消息走准入表评估"]
    S -- "是: Ticket 自有线程或被主会话挂载" --> SUB["绕过 Gate 投递上下文 (受原 Mandate 约束)"]
    SUB --> TYPE{"发送者类型?"}
    TYPE -- "Bot 或 CI" --> BOT["Bot 独立再走 Eval; CI 仅走准入表末列"]
    TYPE -- "人类 follow-up" --> OWN["归属该 Ticket 的 Executor 决定 (主会话仅可按 follow-up 强度 stop)"]
    OWN --> ACT{"Executor 处置"}
    ACT -- "范围内处理" --> DONE["当前 Ticket 内消化"]
    ACT -- "超范围或属其他 Ticket" --> HB["交回一次 (保留 Subscription)"]
    HB --> FREE{"是否仍有其他 Ticket 持有?"}
    FREE -- "是" --> WAIT["等待其余持有者交回或释放"]
    FREE -- "否" --> EVAL["附带各 Executor 理由进入全新 Eval"]
    S -- "否: 无关联 Ticket 或已人工停止" --> EVAL
    BOT --> EVAL
    CTX2 --> EVAL
    EVAL --> GATE{"Gate 判定强度 (Strength)"}
    GATE -- "not admitted" --> DROP["丢弃 / 不准入"]
    GATE -- "explicit" --> ROUTE["主会话调用 orchestrator_route (accept/attach/stop/ignore)"]
    GATE -- "inferred" --> MODE{"Accept mode?"}
    MODE -- "off" --> DROP
    MODE -- "observe (默认)" --> OBS["逐条评估启用规则; 命中记为 ignore (would accept)"]
    MODE -- "auto" --> AUTO["卡片明显无关可 ignoredFromCard; 否则逐条评估后才可 accept"]
```

### 2.2 两条核心路径：Eval 与 Subscriptions（原文 L7–45）

#### A. Eval：决定是否启动新工作
Source 会记录每条消息是否直接面向 Agent：`mention`（提及机器人或 Agent 账号）与 `direct`（私聊）。Gate 结合发送者与 Source 的 Policy 执行四条分支检查（L11–16）：
- 允许名单内的人直接找 Agent → `explicit` 请求。
- 人类在已有 Ticket 的 Thread 上跟进 → 适用下述订阅与所有权规则。
- 其他人类消息 → 查对应接收范围的准入表（Admission table）。
- Source 机器人名单内的 Bot → **最多产生 `inferred` 候选，绝不能构成 `explicit` 请求**；名单外 Bot 一律不准入。

#### B. Subscriptions：延续已有工作与消息所有权
订阅线程上的**每条消息**（含 Bot 与 CI）绕过 Gate 投递为上下文，但**不赋予新权限**，Ticket 仍受自身 Mandate 约束（L20）。核心是人类跟进消息的**所有权（Ownership）**（L22–26）：
- 人类发在 Ticket 自有线程上的消息，或主会话挂载（attach）到 Ticket 的消息，归该 Executor 决定；**持有期间无 Eval、无 Decision**，只能范围内处理或交回。
- **所有权强于订阅开关**：Ticket 存活时，**即使人工移除 Subscription，所有权仍延续**；已结束但**非人工停止**、且消息正等待唤醒它时同样覆盖（L24）。
- **主会话限权**：主会话仅收 follow-up notice；持有期间只能执行 `stop`（且仍须按 follow-up 强度过 Gate），`accept`/`attach`/`ignore`/`requeue` 一律被拒（L26）。

#### C. 交回、结束释放与人工逃生口（L28–38）
- **单次交回**：超范围或属他单时，Executor 交回一次并**保留 Subscription**；若挂载线程无关，交回其持有消息（L30）。
- **全员松手才重评**：仅当**无任何 Ticket 持有**时，消息附带各 Executor 理由进入新 Eval，主会话可 `accept`/`attach`/`ignore`。交回非持有消息（如 Bot 消息或人工已送审 Eval 的消息）不入队（L32）。
- **结束释放未读跟进**：Ticket 结束时释放未读/未接手跟进（未投递，或末次 Report/轮次结束后投递且未确认、回复或交回）；无其他持有者时进 Eval。`stop` 仅终止目标 Ticket（L34）。
- **stop 消息防回环**：被停 Ticket 不再把其 stop 消息送 Eval（除非他单交回）；执行停止的主会话可将消息剩余部分作新工作 accept（L36）。
- **面板干预**：人可将持有中的 follow-up 强送 Eval（若再被 attach 回存活 Ticket，Executor 重新接收）；无有效判定覆盖的消息可触发重评（L38）。

#### D. Context-only subscriptions：只看背景不扩权（L40–44）
Executor 关注关联线程（如另一 Issue/PR）仅作背景：① 不赋予权限或 follow-up 强度；② 不唤醒已结束 Ticket（除非主会话显式 attach）；③ 主会话关于他单的备注亦仅作上下文；④ 该类线程走 Eval 时适用普通**准入表**而非 follow-up 强度（L54）。此外，**Bot 消息独立于订阅单独走 Eval**；未达任何 Ticket 的人类消息（含已人工停止的线程）直接走 Eval。

### 2.3 授权强度（Strength）与准入表（Admission）（原文 L46–81）

原文将触发消息归为三档强度：

| 强度 | 成立条件（忠实原文 L48–54） |
| --- | --- |
| `explicit` | ① 允许名单内的人直接找 Agent；② 允许名单内的人在已有 Ticket 的线程上跟进；③ 准入表对应单元格设为 `explicit` |
| `inferred` | ① 名单外的人在已有 Ticket 的线程上跟进（除非其准入单元格为 `explicit`）；② 准入表对应单元格设为 `inferred`；③ Source 机器人名单内的 Bot 直接找 Agent 或发在全量接收范围内 |
| `not admitted` | ① 任何不在名单内的 Bot；② 准入表设为 `ignore` 的一切情况；③ `accept mode` 为 `off` 时的一切 `inferred` 情况 |

**一条极易写错的优先级规则（L54）**：对于**名单外的人**，若其接收范围的 `explicit` 准入单元格被打开，该 `explicit` 优先级高于普通的跟进规则——即使在已有 Ticket 的线程上也按 `explicit` 生效，且在**所有** accept mode 下均可工作；否则其跟进仅为 `inferred`（在 `off` 模式下直接不准入）。

**准入表结构（Admission table，L56–75）**：每条 Source 的 Policy 包含一张准入表，行是接收范围（Feishu：各配置群、仅在 Feishu 卡片把「其他群」设为「仅 @」时才接收的其余群、私聊；GitHub：新 Issue、新 PR、评论、默认分支 CI），每行最多 3 个单元格：

| 单元格 | 可选值 | 默认值 | 前置条件 / 特例 |
| --- | --- | --- | --- |
| 名单内，未直接找 Agent | `inferred`、`ignore` | `inferred` | 仅在 Source 接收全部消息时可用（如 Feishu 群设「全部消息」、GitHub 开 receive-all） |
| 名单外，直接找 Agent | `explicit`、`inferred`、`ignore` | `ignore` | 设为 `explicit` 可让任何人在该范围 `@` 提单（如专用支持群） |
| 名单外，未直接找 Agent | `inferred`、`ignore` | `ignore` | 仅全量接收范围可用；**CI 结果无发送者，仅提供此列** |

**Bot 与伪装成人类账号的自动化评审员（L77–81）**：
- 宿主按特征识别 Bot：GitHub Apps、登录名以 `[bot]` 结尾、Feishu bots。名单内 Bot（如 `dependabot[bot]`）仅能产生 `inferred` 候选，**绝不能发起 `explicit` 请求或停止 Ticket**。
- **重要陷阱**：使用**普通账号**运行的自动化评审工具（automated reviewer）在宿主眼中**等同于人类**，它的评论会进入订阅 Ticket 并生成 follow-up notice；必须靠团队提示词（team prompt text）显式标注这类账号是自动化评审员。

### 2.4 候选路由、接单模式与规则评估（原文 L83–105）

- **主会话路由工具 `orchestrator_route`（L85）**：单次调用可批量包含多条 `accept`、`attach`、`stop` 或 `ignore` 决策，**逐条独立处理**——单条被拒绝或缺少字段，不会阻断同批次的其他条目执行。
- **`ignoredFromCard` 捷径与强制评估（L87–89）**：`inferred` 候选通常需要完整规则评估；唯一捷径是当候选卡片明显不涉及任何启用规则（如闲聊、无关讨论）时，主会话可直接忽略并记录 `ignoredFromCard` 以区别于正式评估。主会话从 Policy 提示词段落读取启用规则。**接受任何 `inferred` 候选必须经过评估**；直接 accept 会拒绝 Gate 未判定为 `explicit` 的 Trigger。
- **三种 Accept mode（L91–101）**：
  - `off`：任何 `inferred` 情况均不成为候选（含未 @ 消息、Bot 消息、名单外人员跟进）。
  - `observe`（**默认**）：`inferred` 候选照常评估，正向结果记为标记 `"would accept"` 的 `ignore`，**不实际接单**。
  - `auto`：正向评估直接接单。
  - `explicit` 请求在三种模式下全部可用。原文建议从 `observe` 起步，人工复核决策记录后再切 `auto`。
- **逐规则评估与覆盖优先级（L101–105）**：每次评估对**每条启用规则恰好判断一次**（不论命中与否），主动接单至少须命中一条规则。Ticket 的 Mandate 会记录命中规则，Executor 会收到它们的名称和指令。**针对该 Ticket，规则自带的流程与沟通要求覆盖默认行为**（例如静默规则抑制确认回复；评审规则指定合并前必审人与批准）；适用于所有 Ticket 的通用要求则应放在团队提示词段落中。

### 2.5 策略版本与 Source 配置解耦（原文 L107–123）

- **Policy version 组成**：`rules + accept mode + 各 Source 的 Policy`，每份 Mandate 记录获批时版本（L109）。变更后**丢弃在途 Eval 并重排**，仅向**受影响的存活 Ticket** 发 `policy-changed` Input（说明规则变化/失效、请求者失效、或主动模式退出 `auto`），不影响其他 Ticket，且**不立即撤销**存活 Mandate（L111–117）。
- **Source 配置与 Policy 解耦**：Source 配置控制读哪些群与是否全收。Mandate 记录 Source 与范围；恢复只要求仍监听该 Thread，不要求仍全收。Source 关闭期间 Reply 排队等待；停听目标则**丢弃（dropped）**（L119–121）。
- **权限与输出指令边界**：限制 Executor 如何处理产出的条件（如何时允许合并）属指令，非 Policy（L123）。

### 2.6 Mandate 生命周期、恢复前重验与 Eval 失败处理（原文 L125–155）

```mermaid
stateDiagram-v2
    [*] --> Active: accept 创建 Mandate（记录版本与范围）
    Active --> Active: 策略变更仅投递 policy-changed Input
    Active --> EndedKeepMandate: 本轮结束保留 Mandate
    EndedKeepMandate --> Revalidate: 人类在自有 Thread 发消息
    Revalidate --> Active: 重验通过直接恢复
    Revalidate --> Revoked: 重验失败消息退回 Eval
    Active --> Withdrawn: 人类 stop
    EndedKeepMandate --> Withdrawn: 面板 manual stop
    Revoked --> [*]: 拒绝 attach 须新 accept
    Withdrawn --> [*]: stop 消息不回送 Eval
```

**Mandate 的唯一三种变更操作（L129）**：① `accept` 创建；② 人工 `stop` 撤回（withdraw）；③ 恢复前重验失败撤销（revoke）。

**恢复前重验五分类矩阵（Revalidation before resume，L131–141）**：前提都是 Source 必须仍监听原 Thread，其余依 Mandate 来源判定：
1. `explicit` 跟进类 Mandate → 通过。
2. `inferred` Mandate → 须当前为 `auto` 模式 **且** 命中规则仍启用。
3. 准入表单元格准入的 Mandate → 在今日准入表与发送者成员身份下，**仍须获得不低于原强度的等级**（把某人移出允许名单，可能撤销其通过「名单内」单元格获批的 Mandate）。
4. Bot Mandate → 该 Bot 须仍在 Source 的 bot 名单中；若是 inferred 表格或 Bot 类 Mandate，同样须 `auto` 模式且命中规则启用。
5. 其他 Mandate → 发送者须仍在 Source 允许名单中。

**重验失败的静默分流语义（L141）**：Ticket 保持 `ended`，不接走任何等待中的消息；每条消息被视作未到达任何 Ticket，若无其他 Ticket 持有则送入 Eval。**不会通知主会话「它曾到达过 worker」**。处理暂停（processing pause）后同样适用。此时禁止 `attach` 到该 Ticket，后续工作必须重新 `accept`。

**三条关键操作区分（L143–145）**：
- 人在线程里说「stop」是**普通 Trigger**，由 Eval 决定是否 stop；**Executor 无权宣称某人要求它停止**。
- 面板里的 Stop 是**命令（command）**，直接作用于 Ticket 并记录为 `manual stop`。
- **Eval 永不等待（Eval never waits）**：「N 小时无人认领」这类等待条件属于 Source，由 Source 自行等待并复查。

**Eval 未完成时的超时、健康与注意力漏斗（L147–155）**：
- **计时起点**：仅从候选**到达主会话**开始计时；排队等待投递的时间不计入，未投递的候选永不超时。
- **重试与 `unavailable`**：超时后重新入队；连续重试 **2 次**后，**第 3 次超时**记为 `unavailable`。评估失败直接记为 `unavailable`（后续 Trigger 可触发新 Eval）。策略变更或基于旧版本做出的决策也会记为 `unavailable`，并**立即**以当前版本重新入队该批次。
- **双窗口监控**：`evals` 健康项报告**最近 1 小时**内未解决的 `unavailable` Decision，`scripts/dsh-superagent status` 会包含该错误。
- **面板打扰四条件（全部满足才要求人工关注）**：该 `unavailable` Decision ① 年龄 `< 24 小时`；② 仍是其所在 Thread 的最新 Decision；③ 未被忽略/解除（not dismissed）；④ 该 Thread 既不在排队也不在评估中。人工可选择重新评估或 dismiss。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：`DS-07` 属于**原型设计规格（`prototype-spec`）**，原文**不包含任何定量 benchmark、对照实验或线上统计数据**。下表忠实列出原文明确给出的工程阈值、默认配置与典型机制案例，作为可验证契约台账。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
| --- | --- | --- | --- | --- | --- |
| **Eval 超时重试阈值** | 单次已送达主会话的 Eval 候选批次（未送达不计入） | 直接失败 vs 无限重试 | 连续重试 **2 次**，**第 3 次超时**记录 `unavailable` | 原文 L149–151 | 规格未披露具体单次超时秒数，属原型控制参数，非吞吐或可靠性实验结果 |
| **健康检查时间窗** | `evals` 健康项与 `scripts/dsh-superagent status` | 全部历史错误 | 仅报告最近 **1 小时**内未解决的 `unavailable` Decision | 原文 L153 | 仅针对状态巡检窗口，不能替代长期审计日志 |
| **面板注意力过滤窗** | 触发人工关注的 `unavailable` Decision | 任何 `unavailable` 即告警 | 须 `< 24 小时` 且同时满足「最新 Decision / 未 dismissed / 非排队或评估中」 | 原文 L155 | 属于注意力降噪规则，未报告真实团队误报率或漏检率 |
| **默认 Accept mode 与准入表** | 新接入 Feishu / GitHub Source 的初始策略 | 直接全开 `auto` 或全允许 | 默认 `observe`；准入表默认仅「名单内未 @」为 `inferred`，其余两列为 `ignore` | 原文 L65–69、L98–101 | 保守默认配置，未给出 `observe` 转 `auto` 所需的样本量或观察周期 |
| **支持群 `explicit` 单元格案例** | 专用支持群（dedicated support chat）中名单外人员 `@` Agent | 默认 `ignore` | 设为 `explicit` 后任何人在该群 `@` 即可发起显式请求 | 原文 L73 | 概念示例，仅说明准入表支持按范围放宽 |
| **`dependabot[bot]` 与普通账号评审员案例** | Bot 与自动化评审工具接入 | 全部按人类处理或全部丢弃 | `dependabot[bot]` 列入 bot list 仅产 `inferred`；普通账号评审员被宿主视作人类，需靠 team prompt 标识 | 原文 L79–81 | 机制边界示例，无具体误触发次数统计 |
| **规则覆写默认行为案例** | 静默规则（silence rule）与评审规则（review rule） | 全局统一默认流程 | 规则可覆盖单 Ticket 的确认回复或指定合并前必审人与批准 | 原文 L105 | 仅为规格示例，未展示实际规则配置 YAML/代码 |

### 3.2 原文图表与本地资产索引

- **本地图片附件**：`0` 份（无 PNG/SVG/PDF 资产）。
- **原文内嵌结构化规格表（共 3 张）**：

| 表序 | 原文行号 | 表格主题 | 该表回答什么核心问题 |
| --- | --- | --- | --- |
| 表 1 | [L48–52](../../../raw/deepseek/prototype/docs/002-authorization.md#L48-L52) | `Strength`（授权强度三档对照表） | 什么发送者与位置组合构成 `explicit`、`inferred` 或 `not admitted`？ |
| 表 2 | [L65–69](../../../raw/deepseek/prototype/docs/002-authorization.md#L65-L69) | `Admission`（准入表三单元格选项与默认值） | 针对「名单内/外 × 是否直接找 Agent」，哪些范围可配置何种默认值？ |
| 表 3 | [L95–99](../../../raw/deepseek/prototype/docs/002-authorization.md#L95-L99) | `Accept mode`（`off` / `observe` / `auto`） | 在不同接单模式下，`inferred` 候选分别会被丢弃、记为 `"would accept"` 还是直接接单？ |

### 3.3 重要外部链接与延伸资源

- **原文外部 HTTP/HTTPS 链接数量**：`0`（本篇未引用任何外部论文、博客或第三方仓库 URL）。
- **原文内链与内部接口/命令标识符**：

| 资源 / 标识符 | 定位 / 类型 | 原文作用 |
| --- | --- | --- |
| [001 Domain model](../../../raw/deepseek/prototype/docs/001-domain.md) | 仓库内相对链接（L3） | 定义本文所依赖的基础领域对象（Source、Thread、Trigger、Ticket、Executor、Mandate 等） |
| `orchestrator_route` | 主会话工具名（L85） | 批量提交 `accept` / `attach` / `stop` / `ignore` 路由决策，单项独立生效 |
| `ignoredFromCard` | Decision 状态标记（L87） | 区分「凭卡片明显无关直接忽略」与「完成正式规则评估后忽略」 |
| `policy-changed` | Input 类型（L111） | Policy version 变更后向受影响存活 Ticket 投递的变更通知 |
| `scripts/dsh-superagent status` | 本地 CLI 命令（L153） | 汇总展示最近 1 小时内 `evals` 健康项的未解决 `unavailable` 错误 |

---

## 4. 产品与 UX 视角提炼

1. **「仅观察（`observe`）」是主动式产品的信任爬坡机制，而不是「总开关」**：默认从 `observe` 起步（记录 `"would accept"` 的 `ignore`），同时保持 `explicit` 请求照常可用（L98–101）。用户在信任系统自动接单前，能先看到它「本来打算接哪些活」。设计开关文案时必须准确表达仅停用了推断接单，而不是让用户误以为系统完全停摆。
2. **明确区分「在群里喊停」和「在面板点停」**：线程里说「stop」只是待评估的普通 Trigger（Executor 无法自称被人叫停），而面板上的 Stop 是直接生效的 `manual stop` 命令（L143–144）。这给了用户一条绕开 LLM 理解偏差的确定性刹车。
3. **不打扰的失败处理：用「4 条件漏斗」替代报错弹窗风暴**：Eval 出现 `unavailable` 时，面板不因为历史遗留失败或正在重试而亮红灯，只有 `< 24 小时`、是该线程最新判定、未 dismissed 且未排队/评估中，才请求人工介入（L155）。
4. **交回理由与「从卡片忽略」的审计透明度**：Executor 交回超范围消息时保留上下文理由，随候选一并呈给后续 Eval（L32）；主会话直接跳过闲聊记 `ignoredFromCard`，避免混入正式规则命中统计（L87）。两者都降低了人工复核决策记录时的猜谜成本。
5. **用准入表支持「局部开放」场景**：通过把专用支持群的「名单外 + 直接找 Agent」单元格设为 `explicit`（L73），产品既不必开放全局白名单，也能让任意用户在该群 `@` 提单。

---

## 5. 工程与生产落地提炼

1. **将「身份/名单/Mandate」沉入宿主确定性代码**：绝不让提示词承担权限裁决。原文把 Bot 与人、名单内外、接收范围、策略版本号和 Mandate 生命周期全部放在宿主强制层（L5、L77–81、L109、L129）。
2. **区分「消息所有权」与「订阅关系」**：移除订阅不等于转让跟进消息的处置权；多 Ticket 共享同一线程时，必须维护引用计数式的持有集合，直到最后一个持有者交回或释放，才把消息送入新鲜 Eval（L24、L32、L34）。
3. **批处理接口的故障隔离（Partial Success）**：`orchestrator_route` 逐条处理且单条失败或字段缺失不影响其余条目（L85），避免单条陈旧决策拖垮整个主会话轮次的路由。
4. **两套解耦的生命周期：Policy version vs Source config**：
   - Policy 变了 → 废弃在途 Eval 并重排、给受影响存活 Ticket 发 `policy-changed`、不立即强杀在办 Mandate、留待恢复前重验；
   - Source 关了 → 回复暂存等待；Source 不再监听目标 → 回复直接丢弃（L119–121）。
   - 同时严防「把输出条件写进 Policy」（L123）——何时能合并 PR 属于 Executor 指令，不属于授权准入。
5. **防止时间耦合污染 Eval 状态机**：① 超时时钟仅在候选**到达主会话后**起算（防止队列拥塞被误判成模型超时，L149）；② 「等待 N 小时无人认领」这类定时语义必须下沉到 Source 侧，`Eval never waits`（L145）。
6. **严防「披着人类账号外衣的自动化评审员」**：在 GitHub/Feishu 接入层，普通账号的自动评审会被当作人类 follow-up 触发通知（L81）。工程落地时除了在 team prompt 中标注，还需在测试中专门覆盖此类账号带来的跟进风暴。
7. **规则评估的完备性约束**：每次对 `inferred` 候选评估时，要求**每条启用规则恰好评估一次**（不论是否命中），防止 LLM 漏看或跳规则（L101）。

---

## 6. 原文局限、隐含前提与未决问题

1. **只有契约，没有定量验证与边界参数**：原文未给出单次 Eval 超时的具体时长、回复等待队列的容量/TTL、单线程并发 Ticket 上限，也没有在真实团队中跑 `observe → auto` 切换的误接/漏接实证数据。
2. **「不立即撤销在办 Mandate」的暴露窗口**：Policy 收紧（如移出允许名单、切回 `off` 或停用规则）后，存活中的 Ticket 只收到一条 `policy-changed` Input 而不会被宿主立刻撤权或中断（L111–117）。这隐含一个前提：存活 Ticket 的 Executor 会得体地理解并响应变更输入，或者系统在关键副作用入口另有一道执行守卫。原文未说明如果存活 Ticket 忽略了 `policy-changed` 输入怎么办。
3. **普通账号自动化评审员依赖软提示词兜底**：原文承认宿主无法区分普通账号背后的自动化评审员，只能写进 team prompt（L81）。这意味着一旦提示词遗漏该账号或模型忽视提示，它就会像真人一样触发 follow-up notice 甚至唤醒已结束的 Ticket（L127）。
4. **重验失败的静默语义可能带来排障黑盒**：重验失败时，主会话**不会被告知**这些消息原本对应一个旧 Ticket（L141）。虽然避免了无效上下文干扰，但也可能在人工排查「为什么老线程突然重新开新单」时增加追溯成本。
5. **跨作用域依赖缺失（需结合其他文档理解）**：本文只管「谁能发起什么范围的工作以及何时重验」，不涉及执行器实际持有的操作系统/API 凭据边界、沙盒隔离、副作用幂等以及 `001-domain.md` 中各类对象的持久化字段。
6. **没有覆盖群内消息身份伪造或引用注入的具体测试方法**：虽然 L5 声明消息和引用文档不能改变权限，但并未给出对抗测试例或明确 `policy-changed` Input 的结构化字段 schema。

---

## 7. 对照现有「一全两精」的覆盖度核查

> 已逐片核读 `01-全景全书.md`（L50–90、370–410、855–890、940–978、1120–1151）、`02-产品精要.md`（L180–240、295–340）、`03-工程精要.md`（L405–445、495–528）。

### 7.1 现有三书已覆盖要点

- **`01-全景全书`**：
  - [§0.3 四家对照表（L67）](../../../docs/01-全景全书.md#L67) 与 [附录 DS-07（L1137）](../../../docs/01-全景全书.md#L1137)：准确概括了「消息来源 / 任务授权 / 执行权限」分离、观察模式、订阅与授权分离、在办授权不自动撤销。
  - [§3.3（L390）](../../../docs/01-全景全书.md#sec-3-3)：借 DS-06/DS-07 说明单次任务处置与全局偏好不可混同，必须记录消息归属与拥有处置权的 Ticket。
  - [§7.5（L871）](../../../docs/01-全景全书.md#sec-7-5)：准确引用 `observe` 模式（记录本来会接受的推断请求但不自动开工、显式请求仍可执行）及「只收紧接单策略，运行中的 Ticket 不会立刻失去原有授权」。
  - [§8.4（L958）](../../../docs/01-全景全书.md#sec-8-4)：指出用 `observe` 试跑时须同时抽查本来会接的工作和被略过的消息。
- **`02-产品精要`**：
  - [§4.2（L193）](../../../docs/02-产品精要.md#sec-4-2) 与 [§4.4（L222）](../../../docs/02-产品精要.md#sec-4-4)：准确提醒「收紧策略不会自动撤销在办授权」，要求改口或中断恢复前重验权限。
  - [§6.3（L311）](../../../docs/02-产品精要.md#sec-6-3)：要求在点击发送到真正发出之间重验版本、成员和当前外发策略。
  - [§6.5（L323–325）](../../../docs/02-产品精要.md#sec-6-5)：非常贴切地把 `observe` 模式产品化为「仅观察潜在任务」开关（明确不可写成「全部暂停」），并保留显式委托照常响应。
- **`03-工程精要`**：
  - [§6.1（L425）](../../../docs/03-工程精要.md#sec-6-1)：准确指出紧急停权时须分开测试接单、授权与执行，DS-07 观察模式只影响推断接单，不自动撤销在办授权。
  - [§7.3（L520）](../../../docs/03-工程精要.md#sec-7-3)：在重复通知止血步骤中引用 DS-07，将日常进展合并汇报、只推送需决定事项。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

| 目标书 | 建议章节 | 具体缺失、写浅或口径偏差 |
| --- | --- | --- |
| **`01-全景全书`** | `§7.5`（L871 附近） | **遗漏核心机制**：只写了「运行中 Ticket 不会立刻失去原有授权」，未补全 DS-07 的 **① Policy version 变更会丢弃在途 Eval 并向受影响存活 Ticket 发 `policy-changed` Input**；**② Mandate 仅允许三种变更（accept / 人工 stop / 重验失败）**；**③ 恢复前重验的 5 类来源矩阵**及重验失败静默分流（不通知主会话曾到达过 worker、拒绝 attach）。 |
| **`01-全景全书`** | `§7.5` 或 `§8.4` | **遗漏准入表与伪装账号坑**：未收录 **Admission table**（3 单元格 × 接收范围、Feishu/GitHub 差异、CI 仅末列、名单外 `explicit` 单元格高优先级覆盖跟进规则），也未警示 **普通账号自动化评审员在宿主眼中等同人类**（只能靠提示词标注）的风险。 |
| **`01-全景全书`** | `§3.3`（L390） | **写浅**：仅强调「先别发」不固化为全局偏好，未收录 DS-07 的 **多 Ticket 共享所有权 + 全员交回才重评**、**Ticket 结束释放未读 follow-up**，以及 **Context-only subscription 不唤醒已结束 Ticket** 的边界。 |
| **`01-全景全书`** | `§8.4`（L958） | **遗漏降噪契约**：未收录 `ignoredFromCard` 捷径、`Eval` 计时起点（送达主会话才计时）+ 3 次超时记 `unavailable`、`evals` 1h 健康窗 vs 面板 24h **4 条件注意力漏斗**，以及 `Eval never waits` 原则。 |
| **`02-产品精要`** | `§6.3`（L311） | **口径轻微外延未说明**：引用 DS-07 推导发送按钮前的「动作级重验」，但原文 L123 明确区分了 **「谁能授权工作（Policy/Mandate）」与「Executor 怎么处理自身产出（如何时可合并，属指令非 Policy）」**。建议加一句区分原型范围与产品外延。 |
| **`02-产品精要`** | `§6.5`（L323–325） | **遗漏 UX 关键区分**：未写 **线程内说「stop」（普通 Trigger 经 Eval）vs 面板 Stop（直接 `manual stop` 命令）**、**重验失败后静默退回 Eval 且禁止 attach 的恢复状态**，以及 **Source 关闭时回复等待 vs 不再监听时回复丢弃** 的用户可见口径。 |
| **`03-工程精要`** | `§7.2` 第 16 项（L515） | **⚠️ 口径易引发误读**：该项将 DS-07 与 DS-09/11/19、OAI-14 并列，要求「动作获批后立即更新策略撤权……在办旧授权被网关当场阻断」。但 **DS-07 原文明确不立即撤销在办 Mandate**（只发 `policy-changed` Input 并在恢复前重验）。建议明确标注「第 16 项为高于 DS-07 原型语义的生产网关加严要求」，避免工程师核对原文时困惑。 |
| **`03-工程精要`** | `§7.2` 第 14 项（L513） | **引用偏松散**：该项测试「更换轮询插件或退役工具、工具目录冻结窗口」，与 DS-07 的主题（Trigger 准入、Mandate 与 Eval）关联极弱，建议核查是否应移除 DS-07 引用或换成 `DS-07` 的恢复重验/策略变更故障注入用例。 |
| **`03-工程精要`** | `§7.3`（L520） | **归属略混**：L520 引用 DS-07 支持「日常进展合并汇报，只推送需决定事项」，这更贴合 DS-05/DS-10 的面板理念；DS-07 真正支撑工程排障的是 `ignoredFromCard` 区分统计、`evals` 1h 健康窗（`scripts/dsh-superagent status`）与面板 24h 4 条件漏斗。 |
| **`03-工程精要`** | `§6.1`（L425） | **缺少可测契约**：可补充 `orchestrator_route` 批处理单项独立失败语义、Eval 计时起点（排除排队耗时）、`Eval never waits`、取消订阅后所有权仍延续、以及 Source 停听导致 Reply 丢弃的验收项。 |

---

## 8. 互动学习素材雏形

### 8.1 反例场景：「取消订阅且切回 `observe` 了，为何老任务还在接话？」
值班团队在某 GitHub PR 发现旧 Ticket 仍在回复，遂移除其 Subscription 并把 accept mode 从 `auto` 切回 `observe`。随后新评论进来，旧 Executor 仍拿到消息，主会话想 `attach` 他单被拒，且使用普通账号的 `code-linter-bot` 持续触发跟进通知。**根因**：① Ticket 存活期间移除订阅**不解除所有权**（L24），主会话 `attach` 必被拒（L26），须交回、面板送 Eval 或 `manual stop`（L38）；② 切回 `observe` **不立即撤销存活 Mandate**（L117），仅发 `policy-changed` Input，须等结束后恢复前重验失败（L136）或人工 stop 才撤权；③ 普通账号自动化评审员被宿主视为人类（L81）。

### 8.2 证据判断题
**题目**：存活 Ticket A 由 `inferred` 候选（命中 R1）创建，管理员后将 accept mode 改为 `off`。另一边，Feishu 支持群将「名单外 + 直接找 Agent」设为 `explicit`，一名**名单外**访客在 Ticket B 的线程上 `@` Agent 提新需求。哪项完全符合 `DS-07`？
- A. Ticket A 的 Mandate 立即撤销；访客 `@` 因名单外且在 `off` 模式被丢弃。
- B. Ticket A 收到 `policy-changed` Input，Mandate 不立即撤销（结束重验会失败）；访客 `@` 获 `explicit` 强度在 `off` 模式仍生效（若 Ticket B 持有该跟进则仍须遵循所有权）。
- C. 线程里发「stop」后，Executor 可自宣用户要求停止并撤回 Mandate。
- D. 为避免 R1 变更丢上下文，Eval 启动 2 小时定时器等无人认领后再重评。

**答案：B。** A 错（变更不立即撤销存活 Mandate，L117；`explicit` 单元格高优先级覆盖跟进且全模式有效，L54/73/101）；C 错（线程 stop 是普通 Trigger，Executor 无权自宣，L143）；D 错（`Eval never waits`，L145）。

### 8.3 可动手小练习（30 分钟）
假设团队群聊助手接入 1 个内部群、1 个外部支持群与 1 个 GitHub 仓库，填写 DS-07 策略卡：① 画出上述范围（含 GitHub 新 Issue/PR/评论/默认分支 CI）的准入表 3 单元格默认值与全量接收前提；② 各列出 1 个进 `bot list` 的 Bot 与 1 个写进 team prompt 的普通账号评审员；③ 模拟 `auto → observe` 且 Source 停听该群时，在途 Eval、存活 `inferred` Ticket、已结束收新评论的 `inferred` Ticket、待发 Reply 四者分别如何处置。

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

至 2026 年底，`DS-07`（`002 Authorization`）的**入站接单契约**与[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md)中的三元解耦及确定性边界高度一致：

1. **宿主硬执行，输入不扩权**：名单、Admission 表、`Mandate` 与 `Policy version` 由宿主强制执行，消息与提示词仅作输入；[DS-09](../deepseek/DS-09-proto-004-prompts.md) 与 [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) 审批后的单调守卫（Monotonic Guards）均延续此铁律。
2. **订阅 ≠ 所有权 ≠ 权限**：`Context-only` 不扩权不唤醒已结束 Ticket；退订不解除所有权；多单共享线程须全员交回才重评。
3. **渐进放权与克制告警**：默认 `observe` 仅停推断接单、`explicit` 仍放行；面板 `manual stop` 区别于群内 `"stop"`，配合 `Eval never waits`、送达计时与 1h/24h 漏斗，是主动型 Agent 的可复用模板。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

`DS-07` 属无定量跑分的 `prototype-spec`（且 `DS-11` 默认以 `danger-full-access` 运行），不等同生产网关。以下前提在 2026-12 已收窄或须重测：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
| --- | --- | --- | --- |
| Policy 收紧**不立即撤销**在办 `Mandate`（仅发 `policy-changed` + 重验） | 单租户可信原型，假设 Executor 响应变更 | **生产安全收窄**：高危外发/写入须在网关/执行层实时撤权与 fail-closed 拦截 | [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md)、[Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |
| 仅凭入站 Admission 表防越权 | 假设合法 `Mandate` 下执行器不越界 | **须叠加出站隔离**：`DS-07` 不管 OS 凭据与网口；须加独立账号、零凭据箱与出站代理 | [DS-11](../deepseek/DS-11-proto-006-deployment.md)、[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)、[OAI-11](../openai/OAI-11-dns-sandbox-escape.md) |
| 普通账号自动评审员靠 `team prompt` 标注 | 协议无法区分真人与评审账号 | **未闭环，必重测**：`DS-09/10/11/19` 均无结构化字段；应迁入 Source 元数据 | [DS-09](../deepseek/DS-09-proto-004-prompts.md)、[DS-10](../deepseek/DS-10-proto-005-panel.md)、[DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) |
| 定性 `observe → auto` 切换，缺参数 | 仅定义机制，无压测与团队数据 | **换模型须重测**：用 `observe` 样本回放量化误接/漏接率并实测 TTL | [DS-12](../deepseek/DS-12-proto-007-architecture.md)、[DS-13](../deepseek/DS-13-proto-008-cookbook.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

> 厂内全栈演进见 [DeepSeek 体系纵深报告](../../vendors/04-DeepSeek-体系纵深与全栈演进.md)。

| 对读篇目 | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
| --- | --- | --- | --- |
| [Anth-14 · 自动审批风险判断](../anthropic/Anth-14-claude-code-auto-mode.md) | Anthropic · 2026-03-25 | **分歧**：`DS-07` 用硬规则管接单；`Anth-14` 用分类器缓解 93% 弹窗疲劳（FNR 17%） | 接单走 `observe` + 准入表；高危执行勿单押分类器 |
| [Anth-15 · Claude 操作范围限制](../anthropic/Anth-15-how-we-contain-claude.md) | Anthropic · 2026-05-25 | **互补**：按 `P(harm) × blast radius` 配 OS 沙盒/VM+MITM，补齐执行端边界 | 入站授权与出站隔离须分层独立验收 |
| [Anth-26 · Agent 自动化可靠性](../anthropic/Anth-26-building-effective-agent-automations.md) | Anthropic · 2026-10-08 | **共识**：只读偏好与可写状态分仓，显式暴露 `budget_reached` | 锁死策略只读，配独立健康窗证伪“真无事” |
| [Goog-06 · ACE 算力与安全](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) | Google Cloud · 2026-10-23 | **升维**：零长期凭据、无直连网卡、离节点网关换票，水位高于原型 | 公网/多租户用网关截断；受控内网可沿用原型语义 |
| [OAI-11 · DNS 逃逸事件复盘](../openai/OAI-11-dns-sandbox-escape.md) | OpenAI · 2026-09-25 | **反例**：合法训练任务仍经 DNS 委派隧道越界外联 | 自主 Agent 必须配出站白名单与检测自测 |

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四问解答**：
1. **`DS-06`/`DS-08` 闭环**：已闭环。[DS-12](../deepseek/DS-12-proto-007-architecture.md) 在 SQLite `SCHEMA_VERSION = 11` 落地 `ticket`/`thread`/`disposition` 与 4 类 `MandateBasis`，以无状态 `revalidate()` 纯函数重验（[DS-13](../deepseek/DS-13-proto-008-cookbook.md) 仅依赖 `meta`/`config`）。[DS-08](../deepseek/DS-08-proto-003-execution.md) 定明未读追问退回 Eval；重启先同步 Policy 再 `resume`，重验失败则静默分流并拒 `attach`。
2. **`DS-09`–`DS-11` 与 `DS-19` 演进**：原型层仍不立即撤销在办 `Mandate`；[DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) 补上**审批后单调守卫**、fail-closed `ApprovalOutcome`（仅按 `callId` 关联）与 `SANDBOX_UNAVAILABLE` 硬拒执行（[DS-11](../deepseek/DS-11-proto-006-deployment.md) 须独立 OS 账号）；**普通账号评审员在 `DS-09/10/11/19` 均无结构化字段**。
3. **跨厂授权边界**：**入站接单授权**（`DS-07`：所有权、Admission 表、重验）与**出站执行授权**（`Anth-14/15`、`OAI-11/13`、`Goog-06`、`DS-18/19`：沙盒、换票、单调守卫、出站代理）须拆为两道闸门。
4. **`03-工程精要` §7.2 #14/#16 修订**：**已完成**。[§7.2](../../../docs/03-工程精要.md#sec-7-2) #14 注“重验按 `DS-07` 专测”；#16 保留“当场阻断旧授权”并明标“高于 `DS-07` 原型的生产网关加严要求”。

**三书与综合落位**：`01-全景全书` [3.3](../../../docs/01-全景全书.md#sec-3-3)·[7.5](../../../docs/01-全景全书.md#sec-7-5)·[8.4](../../../docs/01-全景全书.md#sec-8-4)；`02-产品精要` [4.2](../../../docs/02-产品精要.md#sec-4-2)·[4.4](../../../docs/02-产品精要.md#sec-4-4)·[6.3](../../../docs/02-产品精要.md#sec-6-3)·[6.5](../../../docs/02-产品精要.md#sec-6-5)；`03-工程精要` [6.1](../../../docs/03-工程精要.md#sec-6-1)·[7.2](../../../docs/03-工程精要.md#sec-7-2)·[7.3](../../../docs/03-工程精要.md#sec-7-3)；综合：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md)·[2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md)·[三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

**互动模块 · 「策略刹车沙盘：取消订阅 ≠ 立刻停权」**：用户切换 `auto → observe → off`、移除订阅、发群内 `"stop"` 或点面板 Stop，并投递名单外 `@` 访客与普通账号评审员消息；双栏实时对比 `DS-07` 状态机与 `DS-19`/`Goog-06` 生产网关，亲见三步关停后旧单仍收信、`explicit` 在 `off` 下照常放行，打破“单一总开关管住入站、授权与执行”的误区。
