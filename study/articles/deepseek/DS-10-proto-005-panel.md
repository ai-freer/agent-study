---
id: "DS-10"
vendor: "DeepSeek"
title_zh: "原型 005 · 监督面板"
title_en: "005 Supervision panel"
published_at: "2026-10-31"
era: "E4 (2026.08–2026.12)"
kind: "prototype-spec"
domains:
  - "D9-效率与注意力经济学"
  - "D8-规模并发与无人值守"
  - "D7-安全沙盒与授权遏制"
  - "D5-长程框架与运行时"
official_url: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/005-panel.md"
raw_path: "raw/deepseek/prototype/docs/005-panel.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# DS-10 · 原型 005 · 监督面板

## 来源与元信息卡

| 字段 | 内容 |
| --- | --- |
| 中文标题 | 原型 005 · 监督面板 |
| 英文原题 | 005 Supervision panel |
| 厂商 | DeepSeek |
| 发布日期与代际 | `2026-10-31`（原型仓库快照 commit `8c32a9dc`，对应 DS-02 发布期） / `E4 (2026.08–2026.12)` |
| 资料类型 | `prototype-spec`（原型设计规范文档） |
| 架构域 | `D9-效率与注意力经济学`、`D8-规模并发与无人值守`、`D7-安全沙盒与授权遏制`、`D5-长程框架与运行时` |
| 官方原文外链 | [github.com/deepseek-ai/dsh-superagent-prototype/.../docs/005-panel.md](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/005-panel.md) |
| 本地原文链接 | [原文](../../../raw/deepseek/prototype/docs/005-panel.md)（共 58 行，6,218 字节） |
| 本地附件 / 图表 | 无本地图片附件（原文纯 Markdown，含 1 张结构表、2 个有序列表及若干分项规范） |
| 现行三书映射 | `01-全景全书`：[8.4](../../../docs/01-全景全书.md#sec-8-4)（第 959 行、第 62 行对比表、第 1140 行索引）；`02-产品精要`：[9.1](../../../docs/02-产品精要.md#sec-9-1)（第 428 行）；`03-工程精要`：[≈6.3](../../../docs/03-工程精要.md#sec-6-3)（正文零直接引用，仅议题邻近） |

---

## 1. 30 秒导读与问题语境

《005 Panel（监督面板）》是 `dsh-superagent-prototype` 原型系列文档中的交互与监督层规范。其入口位于 **DeepSeek Harness Web** 侧边栏中的 **Superagent** 页面，承接前五篇基础文档（原文开篇明示基于 `000 Philosophy` 至 `004 Prompts` 构建），把后台持续运行的触发采集、评估裁决、任务执行与系统配置收敛到一个可供人类监督者快速巡检和干预的控制台。

这篇文档虽然只有 58 行、没有实验跑分，却非常锋利地回答了一个长期被 Agent 框架忽视的工程与产品问题：**当 Agent 不再是「人问一句、答一句」的对话框，而是持续接收外部消息（如 GitHub、飞书等）并自动决定是否接活的后台系统时，人类监督面板究竟应该怎样组织信息？**

原文给出的核心答案不是「把所有日志和内部状态堆成仪表盘」，而是用严格递进的**三个问题**锚定全部信息架构：

1. **Does anything need me now?**（现在有没有事需要我亲自处理？）
2. **Is the system healthy and doing the right things?**（系统是否健康，且在做正确的事？）
3. **What is the history of one piece of work, from Trigger through Eval to Ticket?**（某一件工作从 Trigger 经过 Eval 到 Ticket 的完整历史是什么？）

围绕这三个问题，面板设计了遵循工作流的六大标签页（**Overview / Source / Trigger / Eval / Execution / Settings**）、面向单条异常与恢复路径的细粒度操作（**Delivered to Ticket**、**Evaluate again**、**Retry**）、五组带保存历史的配置界面（含极具工程实用性的提示词升级差异比对 **Default updated / 默认内容已更新**）、跨实体头部搜索，以及七条可直接拿去做 UI 评审和代码验收的设计原则（特别是 **Honest state / 诚实状态**、**Quiet by default / 默认安静**、**One place per concept / 每个概念只有一个归属位置**）。

---

## 2. 原文核心架构与机制拆解

### 2.1 三问优先级与六标签页工作流

原文第 5–24 行确立了面板的信息层级：**Overview（总览）**是三问的第一入口，而 **Source → Trigger → Eval → Execution** 严格对应工作流链路，**Settings** 负责按概念分组管理所有运行参数与变更历史。同时，文档显式规定了冷启动缺配状态：**在仓库与账号配置成功之前，Overview 直接列出缺失项并链向对应的设置位置**，而不是展示空白报表或晦涩报错。

```mermaid
flowchart LR
  subgraph Entry["监督入口与三问层级"]
    Q1["1. 现在需要我吗？"]
    Q2["2. 系统健康且做对了吗？"]
    Q3["3. 单件工作历史如何？"]
  end

  OV["Overview 总览<br/>(待处理 Ticket / 系统问题 /<br/>24h 活动计数 / Executor 负载)"]
  SR["Source 来源<br/>(状态 / 配置问题 / 非零计数 /<br/>24h 过滤 Trigger 与丢弃消息)"]
  TR["Trigger 触发<br/>(Threads 视图 / Trigger 倒序 /<br/>Decisions / Subscriptions)"]
  EV["Eval 评估<br/>(Decision / 原因 / 命中规则)"]
  EX["Execution 执行<br/>(Executor 状态 / Pause processing /<br/>Tickets 五阶段详情)"]
  ST["Settings 设置<br/>(Sources / Eval / Execution /<br/>Prompts / Deployment + 保存历史)"]

  Q1 --> OV
  Q2 --> OV
  Q3 --> TR
  OV -->|"分块下钻"| SR
  OV -->|"分块下钻"| TR
  OV -->|"分块下钻"| EV
  OV -->|"分块下钻"| EX
  OV -->|"缺仓库/账号时直链"| ST
  SR -->|"丢弃消息链接"| EX
  SR -->|"无 Ticket 时链接"| TR
  TR -->|"评估判断"| EV
  EV -->|"派发工单"| EX
  ST -.->|"配置生效"| SR
  ST -.->|"Policy 与准入表"| EV
  ST -.->|"并发与目录"| EX
```

下表汇总六个标签页的精确职责与过滤器定义（完全忠实原文）：

| 标签页 | 展示内容与核心组件 | 过滤维度 / 统计口径约束 |
| --- | --- | --- |
| **Overview** | 需要人工处理的 Tickets、系统问题、最近 24 小时活动计数、Executor 负载 | 每一块均链向对应详情页；仓库与账号配置成功前改为显示缺失项并直链设置项 |
| **Source** | Source 状态、配置问题、非零计数 | 被过滤的 Triggers（Filtered Triggers）与丢弃消息（dropped messages）**与 Overview 共用同一 24 小时窗口** |
| **Trigger** | Threads 及其下的 Triggers（**最新在前**）、Decisions 与 Subscriptions | 四档筛选：`Subscribed`、`Evaluating`、`New Triggers in 24 h`、`All Threads` |
| **Eval** | Decisions 及其原因（reason）与命中的规则（matched rules） | 承接策略判定结果，不与 Ticket 详情页混为同一主归属 |
| **Execution** | Executor 状态、`Pause processing`（暂停处理）开关与 Tickets | 五档互斥且完备的筛选：`Open`、`Pending`、`Working`、`Waiting for a Trigger`、`Ended` |
| **Settings** | 五组配置：`Sources`、`Eval`、`Execution`、`Prompts`、`Deployment` | **每一组均包含保存历史（save history）** |

值得注意的是 `Source` 与 `Overview` 的时间窗一致性规定（第 20 行），以及 `Execution` 五阶段被原则 2 明确引用为「定义可核查、互斥且覆盖全部情况（mutually exclusive and cover every case）」的样板。原文没有展开 `Open / Pending / Working / Waiting for a Trigger / Ended` 各自的精确转换公式（属于 `001-domain.md` 或 `003-execution.md` 的领域定义），但在面板层明确了它们必须构成完整分区。

### 2.2 单条记录的阅读口径与人工干预入口

原文第 26–32 行（*Reading individual records*）非常具体地定义了监督者在追查异常时能看到什么、能点什么。这部分实际上把「事后排查」和「定向修复」设计成一条闭环：

1. **丢弃消息（dropped message）的定位与归因**：
   - 若该消息关联了 Ticket，直接链向对应 **Ticket**；若没有 Ticket，则链向所属 **Thread**。
   - **Source** 页面负责解释丢弃原因——究竟是「原会话已消失（conversation disappeared）」，还是「Source 停止监听该会话（Source stopped listening to it）」。
2. **已由 Executor 接管的后续人工消息（human follow-up）**：
   - 如果一条后续人工消息仍归属某个 Executor，它会被标记为 **Delivered to Ticket**，**不经过 Eval**（即不产生 Eval 记录）。
   - **Thread** 视图同时展示交回原因（hand-back reasons）以及仅作上下文用途的订阅（context-only Subscriptions）。
3. **Evaluate again（重新评估）的精确适用边界**：
   - 可将上述已被直投为 `Delivered to Ticket` 的人工跟进消息改送 Eval 重新判断；
   - 或用于重试**没有产生有效判定（no effective judgement）的 Trigger**，原文明确列出三种情形：
     - 被其 Source 过滤掉的 Trigger；
     - 评估时 Eval 不可用（unavailable Eval）；
     - 消息已投递（delivered message），但既没有产生非停止类判定（non-stop Decision），也没有收到 Executor 确认（Executor acknowledgement）。
4. **Ticket 详情页的信息折叠与操作**：
   - 核心溯源字段：发起 Trigger（originating Trigger）、Decision 及原因、作用域（scope）与 Policy 版本（Policy version）。
   - 首屏动作区域下方才折叠展示 Assignments 与次要细节（符合「立即可办动作优先，内部标识与次要信息折叠」原则）。
   - Ticket 详情页按 Tab 表还包含：actions、authorization、waiting Inputs、Subscriptions、Assignments。
5. **Retry（重试）的适用条件**：
   - 失败的 Input 投递（failed Input delivery）；
   - 因 Report 被阻塞或失败（blocked or failed Report）而处于等待人工处理状态的 Ticket。
6. **Ended Ticket 的终态语义**：
   - 必须展示具体结局（outcome），原文举例为 **Pull request merged**（PR 已合并）或 **Stopped by a person**（人工停止），而不是笼统的「Completed / Done」。

```mermaid
flowchart TD
  M["外部消息 / Trigger 到达"] --> SRC{"Source 接收检查"}
  SRC -->|"会话消失 / 停止监听"| DROP["Dropped message<br/>(链向 Ticket 或 Thread;<br/>Source 页说明原因)"]
  SRC -->|"被 Source 过滤"| NOJ["无有效判定 Trigger"]
  SRC -->|"属于 Executor 在办跟进"| DTT["Delivered to Ticket<br/>(无 Eval 记录)"]
  SRC -->|"正常进入评估"| EV{"Eval 裁决"}

  EV -->|"Eval 不可用"| NOJ
  EV -->|"投递后无 non-stop Decision<br/>且无 Executor ack"| NOJ
  EV -->|"命中规则并放行"| TK["Ticket<br/>(溯源 Trigger / Decision /<br/>scope / Policy 版本)"]

  DTT -.->|"Evaluate again"| EV
  NOJ -.->|"Evaluate again"| EV

  TK --> ACT{"执行 / 投递 / 汇报"}
  ACT -->|"Input 投递失败"| R1["Retry 入口"]
  ACT -->|"Report 阻塞或失败<br/>(等待人工处理)"| R1
  ACT -->|"终止"| END["Ended Ticket<br/>(如 Pull request merged /<br/>Stopped by a person)"]
```

### 2.3 五组 Settings 配置契约

原文第 34–42 行逐组规定了五类配置页面的结构与特殊交互：

| 配置组 | 核心配置项与状态展示 | 关键交互细节 |
| --- | --- | --- |
| **Sources** | 每个 Source 一张卡片，含开关、字段、**已验证的账号事实（verified account facts）** | GitHub 额外提供四类全量接收（receive-all）开关：新 Issues、PR、评论（comments）、默认分支 CI；轮询与读取限制收在 `Advanced` 下 |
| **Eval** | 顶部为 **Policy 版本与规则**，其后为 **On each Source** 与 Eval 设置 | 各 Source 子页含白名单（allowed list）、成员同步（启动及 **Sync now**）、准入表（admission table）与 bot 列表；**准入表区分接收范围（receiving scope）、发送者成员身份（sender membership）、消息是否面向 Agent（addresses the agent）三维度**；Eval 设置选 accept mode、timeout 与评估模型（assessment model） |
| **Execution** | Worker 模型、并发度（concurrency）、目录根目录（directory root）、prepare command、禁用命令（blocked commands） | **点击可用变量直接插入 prepare command**，减少拼写错误 |
| **Prompts** | 三子视图：**Edit**（团队段落、内置部件、技能）、**Full prompt**（拼装全文对比）、**History**（版本列表） | 已改内置部件标 `changed` 并可重置；模板列出必需占位符；升级后默认变更触发 **Default updated（默认内容已更新）** 比对（详下） |
| **Deployment** | 启动问题检查（带 **Check again**）、状态目录（state directory）、机器限制（machine limits） | **限制保存后免重启生效**；**DeepSeek Harness Plugin Manager** 复用同一页面 |

#### 提示词升级冲突机制：`Default updated`（默认内容已更新）

原文第 41 行单独详述了内置默认提示词升级时的合并流程：

```mermaid
flowchart TD
  U["系统升级，内置默认提示词变化"] --> CHK{"团队是否覆盖过该部件？"}
  CHK -->|"未覆盖"| AUTO["采用新默认值"]
  CHK -->|"部件已移除"| REM["在标签栏下方列出旧覆盖项<br/>下次保存时自动丢弃"]
  CHK -->|"已覆盖且默认已变"| MARK["标为 Default updated<br/>(默认内容已更新)"]

  MARK --> REC{"是否记录了旧版默认值？"}
  REC -->|"是"| DIFF1["团队文本上方对比：<br/>旧默认值 vs 新默认值"]
  REC -->|"否"| DIFF2["回退对比：<br/>团队文本 vs 新默认值"]

  DIFF1 --> DEC{"管理员二选一"}
  DIFF2 --> DEC
  DEC -->|"Keep my text"| KEEP["保留团队文本"]
  DEC -->|"Use the new default"| NEW["替换为新默认值"]
```

该机制防止升级静默覆盖定制文本，在旧默认未留档时仍提供可用 Diff，并清理已移除部件的僵尸覆盖项。

### 2.4 头部搜索（Search）与跨实体索引边界

原文第 44–48 行规定头部搜索覆盖三类领域实体，并诚实写明了一条易踩的运行时边界：

- **Trigger**：按正文文本、ID、飞书消息 ID（Feishu message id）或已存储的链接（如 GitHub 评论 URL）检索。
  - **显式运行时限制**：若某条飞书链接在原始消息中缺失，它**只有在当前进程生命周期内被宿主读取过之后**才会变得可搜索（`only after the host reads it during the current process lifetime`）。
- **Thread**：按引用标识（如 `#12`）或 GitHub URL 检索。
- **Ticket**：按标题（title）或匹配的 Thread 检索。

### 2.5 七条核心设计原则

原文第 50–58 行以 7 条高度凝练的原则收尾，几乎每一条都是可直接转化为前端 / 产品验收 Checklist 的硬约束：

1. **Focus on what matters（聚焦要事）**：每个元素必须回答「三个问题」之一，否则删除；**一个数字只有在会改变监督者行为时才应该出现**。
2. **Precise definitions（定义精确）**：分类必须有可核查的定义、彼此互斥且覆盖全部情况（如 Ticket 阶段）；标签要写明「这一行在等谁、需要什么」，而不是内部状态码。
3. **One place per concept（每个概念只放一处）**：Source 状态归 Source；Thread 与 Trigger 归 Trigger；Decision 归 Eval；Ticket 归 Execution。Settings 按所配置的概念分组。Overview 只做汇总与跳转，不演变成第二个详情页。
4. **Domain structure（贴合领域结构）**：面板使用领域术语；内部标识符只放进折叠详情；能解析成可读名称的地方一律用名称替代 ID。
5. **Honest state（状态诚实）**：**数字计数必须严格等于它所链接到的列表长度，且任何状态不得与另一事实自相矛盾。**
6. **Quiet by default（默认安静）**：健康状态不占额外空间；只有**可采取行动（actionable）**的问题才上报（一次偶发的网络错误不够格）；需要人工处理的行直接提供操作入口；页面说明控制在**一句话**，更多细节放进 `(?)` 悬浮提示；破坏性操作必须二次确认。
7. **Consistent controls（控件一致）**：沿用 DeepSeek Harness 的设计令牌（design tokens）与控件行为；相同信息在整个面板里长相一致；每个设置块只保留一个保存栏（save bar），且**仅在存在未保存修改、正在保存或保存失败时可见**。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

原文为**原型交互规范（`prototype-spec`）**，**不含任何定量基准实验、用户样本或消融数据**。以下列出文中可核查的口径约束与具体工程案例：

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
| --- | --- | --- | --- | --- | --- |
| **无定量实验声明** | 纯面板规范文档，未开展评测或真人耗时实验 | 不适用 | 不适用（未报告成功率、延迟或注意力节省） | 第 1–58 行 | 不可外推为「降低 X% 审查耗时」 |
| **24 小时统一窗口** | `Overview` 活动计数与 `Source` 过滤/丢弃统计 | 无对照 | 强制共用同一 24 小时窗口，避免口径打架 | 第 19–20 行 | 未明示滚动 24h 或自然日及所属时区 |
| **诚实计数不变量** | 面板任意统计数字与其链接列表 | 无对照 | 数字须严格等于链接列表长度，且状态互不矛盾 | 第 56 行 | 未给出分页/并发刷新下的快照一致性实现 |
| **飞书缺失链接边界** | 头部搜索以飞书链接查原始消息不含该链接的 Trigger | 无对照 | 仅在当前进程生命周期内宿主读取过才可搜 | 第 46 行 | 进程重启后若未持久化补全则失搜 |
| **提示词升级 Diff** | 升级变更了团队已覆盖的内置默认部件 | 有/无旧默认记录 | 有记录比对旧/新默认；无记录回退比对团队文本与新默认；已移除部件下次保存丢弃 | 第 41 行 | 未涉及多人并发编辑或版本回滚冲突 |
| **GitHub 接收开关** | 外部 Source 细粒度全量接收控制 | 无对照 | 单独提供 4 类 `receive-all`：新 Issues、PR、评论、默认分支 CI | 第 36 行 | 未列出飞书等其他 Source 的等价开关 |

### 3.2 原文图表与本地资产索引

- **本地图片附件**：无（`assets_count: 0`）。
- **原文内嵌结构表（1 张）**：

| 原文位置 | 标题 / 类型 | 内容与回答的问题 |
| --- | --- | --- |
| 第 17–24 行 | Markdown 表格（`Tab \| Shows`） | 定义 6 个标签页（Overview、Source、Trigger、Eval、Execution、Settings）各自展示的实体与状态，回答「每个概念在面板里归哪里看」 |

### 3.3 重要外部链接与延伸资源

原文**不含任何外部 HTTP(S) 网页 URL**（外链数量为 `0`），仅包含 **2 条仓库内相对文档链接**（并在文意中涵盖 `000`–`004`）：

| 链接文本 | 相对路径（本文 → 本地原文） | 在原文中的作用 |
| --- | --- | --- |
| `000 Philosophy` | [`../../../raw/deepseek/prototype/docs/000-philosophy.md`](../../../raw/deepseek/prototype/docs/000-philosophy.md) | 原文第 3 行声明的起点依赖文档（主动工作的理念与注意力前提） |
| `004 Prompts` | [`../../../raw/deepseek/prototype/docs/004-prompts.md`](../../../raw/deepseek/prototype/docs/004-prompts.md) | 原文第 3 行声明的终点依赖文档（`000`–`004` 区间终点，对应 `Settings → Prompts` 所编辑与升级的提示词结构） |

*(注：原文第 3 行以 `000 Philosophy through 004 Prompts` 方式提及 `001`–`003`，但并未在 Markdown 中为 `001`–`003` 添加显式超链接。)*

---

## 4. 产品与 UX 视角提炼

1. **三问锁定阅读顺序，答不上就删**：控制台按 **等人决策 → 系统健康 → 单件历史** 排列，不回答三问之一的元素一律删除。首屏不是「Agent 功劳墙」，而是「现在谁在等我拍板」。
2. **「行动标签」取代状态码**：标签直接说明「在等谁、需要什么」，可读名称替换内部 ID（ID 折叠至次要详情），终态明示 `Pull request merged` 或 `Stopped by a person`。
3. **静默默认与噪声门槛**：健康状态不占额外空间；偶发单次网络错误不足以报警，问题须可采取行动（actionable）；说明限一句话，细节放入 `(?)` 提示。
4. **就地操作与按需保存栏**：待人行直出 `Retry` / `Evaluate again`；设置块保存栏仅在有改动、保存中或失败时可见；破坏性操作需确认；`Execution` 点击变量插入 `prepare command`；冷启动时 `Overview` 直接列缺配项并跳向 `Settings`。
5. **单处真相与多入口复用**：`One place per concept` 消除多处矛盾视图；`Deployment` 页同时挂载到 Plugin Manager，兼顾便利与一致。

---

## 5. 工程与生产落地提炼

1. **跨视图统计一致性是硬契约**：`Overview` 与 `Source` 共用 24h 窗口；`Honest state`（`count == len(linked list)`）要求徽标计数与详情列表共享同一套过滤谓词、时间锚点与权限边界。
2. **MECE 状态分区**：`Execution` 五档 Ticket 筛选互斥且完备，工程上应由单一映射函数计算并配单测校验。
3. **显式建模「灰色失败态」**：`Evaluate again` 精准覆盖三类无有效判定情形（Source 过滤、Eval 不可用、**已投递但无 non-stop Decision 且无 Executor ack**）；`Delivered to Ticket` 明确标记跳过 Eval 的人工跟进并保留转回评估的逃生阀。
4. **准入表三维解耦**：`Settings → Eval` 拆开接收范围、成员身份与是否面向 Agent，配合白名单、bot 列表与成员同步（启动 + `Sync now`），防止「加白名单等于每条消息都触发」。
5. **配置可追溯、热生效与升级 Diff**：五组配置均留存 `save history`；`Deployment` 限制免重启生效；`Prompts` 需持久化「覆盖时的旧默认值快照」支撑 `Default updated` 三方比对与废弃覆盖清理。
6. **诚实暴露检索边界**：将飞书缺失链接「进程生命周期内读取后才可搜」写入规范，避免排障时把索引边界误判为漏收。

---

## 6. 原文局限、隐含前提与未决问题

1. **缺乏实证验证与量化门槛**：
   - 全篇没有真人监督实验、没有「打开面板到定位阻塞耗时」的基线数据，也没有定义「偶发网络错误」与「可行动系统问题」之间的量化判定阈值（例如连续失败几次、持续多久才算升级到 Overview 报警）。
2. **依赖前置领域概念但未自洽给出状态图**：
   - 文中直接使用 `Source`、`Thread`、`Trigger`、`Decision`、`Eval`、`Ticket`、`Input`、`Report`、`Subscription`、`Assignment`、`Executor`、`Policy`、`accept mode` 等十余个核心名词，但均未在本篇定义字段结构或合法状态转移（需要联读 `000`–`004` 与 `007` 才能闭环）。
3. **「Honest state」在并发与分页下的边界未说明**：
   - 当 24 小时活动量达到数千乃至上万条时，如何同时满足「数字严格等于链接列表长度」与前端性能？如果列表分页、异步刷新或只保留部分历史，数字与列表出现短暂偏差时界面如何提示？
4. **多监督者并发操作与权限边界缺失**：
   - 文档默认以单数 `a person` / `the supervisor` 视角书写，未讨论多人同时点 `Retry` / `Evaluate again` / `Pause processing` 时的幂等锁、操作者审计归属（谁停的、谁改的配置），以及不同角色是否能看到同样的 `Full prompt`、保存历史或执行 `Deployment` 修改。
5. **飞书链接「进程生命周期内可搜」的持久化缺口**：
   - 这意味着一次正常重启或容器漂移就会让部分历史 Trigger 丧失链接检索能力，但原文未说明是原型阶段暂未落库，还是受限于外部 API 配额而不做回填。
6. **国际化与命名细节的不一致**：
   - 原文整体为英文，唯独在第 41 行显式内嵌了中文术语 `默认内容已更新`（作为 `Default updated` 的对照），说明原型 UI 面向中英文场景，但其他状态标签（如 `Delivered to Ticket`、`Pause processing`、`Evaluate again`）并未给出对应中文标准译名表。
7. **24 小时窗口语义与「静音」带来的漏报风险**：
   - 文档规定 `Overview` 与 `Source` 共用 24 小时窗口，但未明确「跨时区 / 自然日 vs 滚动 24h」；更关键的是，`Quiet by default` 规定单次网络错误不报警，如果某 Source 恰好因为「间歇性但高频的单次错误」持续丢消息却总能偶尔成功一次，面板如何防止误显示为健康？

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

经核对 `docs/` 下三书源码行号（含精确检索 `DS-10` / `DS-05、10` / `005-panel`）：

- **`01-全景全书`**：
  - [第 62 行](../../../docs/01-全景全书.md#L62)（四家核心哲学对照表）：将 DeepSeek 概括为「可替换的运行组件，按人需要作出的决定组织交互（DS-01、05、10）」。
  - [8.4 节第 959 行](../../../docs/01-全景全书.md#sec-8-4)（「待办、通知与交接各自解决什么」）：指出「DS-05、10 把待人决定的事排在健康状态和历史之前」，并与 MiniMax §4.1 对比（「一个控制打开页面时先看什么，另一个控制什么时候需要打开页面」）。
  - [第 1140 行](../../../docs/01-全景全书.md#L1140)（DeepSeek 文献总表）：登记 `DS-10` 为「待人处理、健康与历史（第 8 章）」。
- **`02-产品精要`**：
  - [9.1 节第 428 行](../../../docs/02-产品精要.md#sec-9-1)（「1. 从盯住一个任务，到决定先看哪一个」）：与 `01-全景全书` 口径一致，仅用一句话引用「DS-05、10 把待人决定的事项放在系统健康和历史之前」，随后用「第八条产品线抓取失败时不能用『无新增』保持安静」引出健康诚实性。
- **`03-工程精要`**：
  - **零直接引用**。脚本映射的 [6.3 节](../../../docs/03-工程精要.md#sec-6-3)（「6.3 定时任务最危险的状态是看起来一切正常」，第 446–457 行）完全基于 `Anth-26` 探讨「完整 / 有缺口 / 失败」与「采集进度 / 交付进度分离」，并未引用 `DS-10` 的具体工程机制。

**总体评价**：现有三书对 `DS-10` 的吸收停留在**「一句口号级结论」**（把待人决定排在健康和历史之前），且总是与 `DS-05` 捆绑引用；`005-panel.md` 独有的信息架构、异常恢复动作、准入表设计、提示词升级 Diff 与七条验收原则**几乎全部未被写入三书**。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

| 目标书 | 建议章节 | 具体遗漏 / 写浅 / 待补强内容 |
| --- | --- | --- |
| `02-产品精要` | [9.1](../../../docs/02-产品精要.md#sec-9-1)「从盯住一个任务，到决定先看哪一个」 | **未写清六标签页结构与「三问准入闸门」**：仅写了「待人决定先于健康和历史」，缺少「每个数字只有会改变监督者行为才出现」「健康状态不占空间（Quiet by default）」「标签写明在等谁/需要什么而非状态码」「首屏动作直出、ID 与次要信息折叠」「保存栏仅在变更/保存中/失败时可见」等可落地的界面评审标准。 |
| `02-产品精要` | [9.1](../../../docs/02-产品精要.md#sec-9-1) 或新建配置/升级小节 | **完全遗漏提示词升级冲突 UX（`Default updated / 默认内容已更新`）**：团队覆盖内置提示词后遇系统升级时，如何对比旧/新默认（或无旧默认时回退对比）、提供 `Keep my text` / `Use the new default` 二选一、并清理已移除部件的覆盖项，极具产品参考价值。 |
| `02-产品精要` | [9.1](../../../docs/02-产品精要.md#sec-9-1) 或 [第 10 章](../../../docs/02-产品精要.md#sec-10-1) | **口径区分提示**：`DS-05` 讲理念，`DS-10` 讲面板规范。目前两书均写 `DS-05、10`，容易让人误以为 `DS-10` 只是重复观点；另 `02-产品精要` 第 428 行提到的「无新增 vs 抓取失败」实质来自 `Anth-26` 而非 `DS-10`，而 `DS-10` 真正贡献的是 **Honest state（`count == len(linked list)` 且不与他处事实矛盾）** 与 **24h 同窗口径**，两者值得拆开并列。 |
| `01-全景全书` | [8.4](../../../docs/01-全景全书.md#sec-8-4)「待办、通知与交接各自解决什么」 | **缺失监督面板完整工作流与七条原则**：只引了排序一句话，未收入 `Overview / Source / Trigger / Eval / Execution / Settings` 分层、`One place per concept` 归属原则、互斥完备的五阶段 Ticket 分区，以及 `Settings → Eval` 准入表三维解耦（接收范围 / 成员身份 / 是否面向 Agent）。 |
| `01-全景全书` | [8.4](../../../docs/01-全景全书.md#sec-8-4) 或第 5 章运行时相关节 | **缺失无有效判定与人工恢复路径**：未提及 `Delivered to Ticket`（跳过 Eval）、`Evaluate again` 的三种触发情形（Source 过滤 / Eval 不可用 / 已投递但无 non-stop Decision 且无 Executor ack）以及针对失败 Input / 阻塞或失败 Report 的 `Retry` 机制。 |
| `03-工程精要` | [6.3](../../../docs/03-工程精要.md#sec-6-3)「定时任务最危险的状态是看起来一切正常」 | **零直接引用，遗漏多项可验收工程不变量**：① `Honest state`（概览计数与链接列表长度严格一致、同页/跨页共用 24h 时间窗）；② 区分 `conversation disappeared` 与 `stopped listening` 的 dropped message 归因；③ 捕捉「已投递但无 non-stop Decision 且无 Executor ack」的灰色丢单态；④ `Quiet by default` 中「单次偶发网络错误不报警、仅上报可行动问题」的噪声治理边界（与 Anth-26 缺口不隐瞒形成互补张力）。 |
| `03-工程精要` | [6.3](../../../docs/03-工程精要.md#sec-6-3) 或上线验收表 [7.2](../../../docs/03-工程精要.md#sec-7-2) | **遗漏配置运维工程细节**：五组配置全部自带 `save history`、`Deployment` 限制免重启热生效且与 Plugin Manager 共享同一页面、`Prompts` 升级需持久化旧默认快照支持三方 Diff、以及头部搜索中「飞书缺失链接仅在当前进程生命周期内读取后可搜」这类运行时索引边界必须在文档/排查中显式暴露。 |

---

## 8. 互动学习素材雏形

### 反例场景：「一切绿灯，但客户消息蒸发了」

某团队仿做监督面板时走了四条捷径：① `Overview` 用自然日预聚合缓存算「24h 过滤数」（显示 `12`），`Source` 列表按滚动 24h 实查（显示 `9`）；② Eval 超时导致消息已投递却无 Decision 也无 ack，系统标为 `STATUS_CODE_04` 且不进任何 Ticket 桶、无重评估入口；③ 夜间一次偶发网络抖动就弹无操作按钮的红条；④ 升级直接用新默认提示词覆盖团队定制文本，无 Diff 也无 save history。对照 DS-10，四处依次违反 **Honest state / 统一 24h 窗**、**Precise definitions / Evaluate again**、**Quiet by default** 与 **Default updated / save history**。

### 证据判断题

**题干**：根据 `DS-10`（`005-panel.md`），以下哪项说法**完全准确**？

- A. 所有后续人工消息都必须先经过 `Eval` 生成 `Decision`，再投递给 `Executor`。
- B. 为减少跳转，`Overview` 应直接展开 `Source`、`Thread`、`Eval` 与 `Ticket` 的全部字段。
- C. 若飞书消息原始体不含链接，仅在当前进程生命周期内宿主读取过该链接后，头部搜索才能搜到对应 `Trigger`。
- D. 原文通过 A/B 实验证明「三问排序 + 默认安静」可缩短一半故障定位时间。

**答案与解析**：**C**。A 错（仍归属 `Executor` 的跟进标为 `Delivered to Ticket`，不经 `Eval`，见第 30 行）；B 错（违反 `One place per concept`，`Overview` 只汇总跳转，见第 54 行）；C 对（原文第 46 行明文约束）；D 错（纯规范文档，无实验数据）。

### 可动手小练习（15 分钟体检）

对照 `DS-10` 七原则检查你现有的 Agent 后台首页，写下 5 行结果：① **三问删减**（删去不服务三问的指标/图表）；② **计数核对**（确认一个首页数字与跳转列表条数及时间窗一致）；③ **灰色态验证**（模拟无 Decision 且无 ack 的投递，看归属与 `Evaluate again` / `Retry`）；④ **噪声降级**（将一条不可行动报警或占空间健康条改为默认安静）；⑤ **升级沙盘**（修改默认提示词后，核对定制用户的冲突提示方式）。

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

对照 2026 年底四厂收敛的五大不变量（见[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md)），`DS-10` 精准承接了 **I5「外部 Oracle 终态验收 + 保护人类注意力」** 与 **I1「控制 / 执行 / 状态解耦」**：

1. **三问排序仍是后台 Agent 控制台骨架**：按「现在需要我吗 → 系统健康吗 → 单件历史」组织首屏、答不上就删，与 [Anth-26](../anthropic/Anth-26-building-effective-agent-automations.md)「只报今日需行动项」及 [OAI-06](../openai/OAI-06-codex-orchestration-symphony.md)「按工单而非会话监督」同构。
2. **`Honest state` 与单处真相（`One place per concept`）跨代成立**：首页计数与列表共用过滤谓词及时间窗（`count == len(linked list)`），并显式建模「无 non-stop Decision 且无 ack」的灰色丢单态、直出 `Evaluate again` / `Retry`，根治统计打架与静默蒸发。
3. **人机控制面硬切分与升级 Diff**：将消错与环境重建锁死为 `Panel-only`（[DS-12](../deepseek/DS-12-proto-007-architecture.md)），配合 `save history` 与 `Default updated` 三方 Diff（[DS-09](../deepseek/DS-09-proto-004-prompts.md)），属不随模型升级贬值的长期治理基元。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

`DS-10` 属 `E4` 原型规范（`T2`），推翻了 2024–2025「日志曲线平铺大屏」旧范式，但自身隐含单监督者、原型缓存与无实证假设：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
| --- | --- | --- | --- |
| **`Quiet by default`：健康不占位、单次网络错不报警** | 假设错误零星瞬态，不掩盖信源缺失 | **须收窄**：高频间歇错或 MCP/Token 失联会伪装成「无新消息」；应叠「失败源冻结书签 + 其余源照出 + 末尾显式缺口」及连续失败阈值 | [Anth-26](../anthropic/Anth-26-building-effective-agent-automations.md)、[DS-11](../deepseek/DS-11-proto-006-deployment.md)、[DS-12](../deepseek/DS-12-proto-007-architecture.md) |
| **共用固定 `24h` 窗对账 `Overview` 与 `Source`** | 同步巡检的持续后台流 | **分场景收窄**：定时批处理或延后补跑用固定 24h 窗易漏读或重算；跨厂更优解为每源独立书签，24h 窗仅用于实时汇总 | [Anth-26](../anthropic/Anth-26-building-effective-agent-automations.md) |
| **单监督者模型（无并发锁与分级权限）** | 原型快照（`8c32a9dc`），单人值班视角 | **生产化必扩**：多人并发点 `Retry` / `Pause` 缺幂等锁与 RBAC；`DS-12` 补 `origin`（`panel`/`tool`/`sync`），仍非完整多角色审计 | [DS-12](../deepseek/DS-12-proto-007-architecture.md)、[Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |
| **飞书缺失链接仅进程生命周期内可搜** | `TextCache` 进程内有界 LRU | **原型局限**：重启或容器漂移即暂失检索；生产化须落库索引并区分「未建索引」与「无结果」 | [DS-12](../deepseek/DS-12-proto-007-architecture.md) |
| **「三问排序 + 行动标签」显著省时降噪** | 规范推导，无真人实验基线 | **待实证假设**：四厂均无面板排序耗时对照实验；单人托管工单突破双位数后须重测聚合粒度 | [DS-02](../deepseek/DS-02-super-agent-architecture.md)、[OAI-06](../openai/OAI-06-codex-orchestration-symphony.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目 | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
| --- | --- | --- | --- |
| [Anth-26：Agent 自动化可靠运行](../anthropic/Anth-26-building-effective-agent-automations.md) | Anthropic · 2026-10-08 | **互补张力**：均克制发声；分歧在沉默边界——`DS-10` 压单错配 24h 窗，`Anth-26` 用书签与三步降级防静默失联 | 实时流用 `DS-10` 三问与 `Honest state`；定时任务叠 `Anth-26` 书签与缺口声明 |
| [OAI-06：Symphony 按工单调度 Codex](../openai/OAI-06-codex-orchestration-symphony.md) | OpenAI · 2026-04-06 | **同题异构**：均放弃盯会话；`OAI-06` 复用 Linear 外部看板，`DS-10` 自建六标签页与 `Eval → Ticket` 链路 | 已有成熟 Issue 看板优先 `OAI-06`；需管 IM 准入与灰色丢单选 `DS-10` |
| [Anth-23：重审 Claude Code 最佳实践](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) | Anthropic · 2026-12-16 | **互补视角**：同护注意力；`Anth-23` 靠沙箱与 3/20 次熔断消 93% 弹窗疲劳，`DS-10` 管异步待办排序 | 同步态用 `Anth-23` 减弹窗，异步态用 `DS-10` 收口例外 |
| [Goog-06：ACE 算力设计](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) | Google Cloud · 2026-10-23 | **层位互补**：`DS-10` 定控制面监督语义，`Goog-06` 保亿级挂起恢复、mTLS 与无状态宿主机完整性 | 企业多租户以 `DS-10` 定交互，以下沉隔离参考 `Goog-06` |
| [DS-12：原型 007 · 系统架构](../deepseek/DS-12-proto-007-architecture.md) | DeepSeek · 2026-10-31 | **表里闭环**：补齐 4 项 `Panel-only` 硬限制、`inputsDelivered` vs `inputsRead` 与易失缓存细节 | 写验收单必联读两篇，防只抄 UI 漏底层契约 |

厂内演进全貌见[DeepSeek 体系纵深报告](../../vendors/04-DeepSeek-体系纵深与全栈演进.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**逐条解答 Pass-1 的 4 个待复核问题：**

1. **领域契约对齐**：对照 [DS-06](../deepseek/DS-06-proto-001-domain.md)–[DS-09](../deepseek/DS-09-proto-004-prompts.md) 与 [DS-12](../deepseek/DS-12-proto-007-architecture.md)，面板未篡改底层模型，但省略了三处细节：`Policy` 收紧仅在恢复前重验在途 `Mandate`；`Eval` 连续超时前 2 次重排、第 3 次才记 `unavailable`；Executor 凭 `inputsDelivered`/`inputsRead` 防重启吞追问。`DS-12` 并将消错、重跑 setup、刷新 Source 名与追问退回 Eval 收紧为 `Panel-only`。
2. **与 `DS-02` / `DS-19` 演进对比**：[DS-02](../deepseek/DS-02-super-agent-architecture.md) 沿用常驻 Router（禁 Bash）+ 隔离 Worker 分工；12 月的 [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) 聚焦 DSH `core`/`scope` 与扩展点，**未内置 `005-panel.md` 的六标签页与 `Default updated`**，证实面板属上层应用插件而非底座硬契约。
3. **「静默」与「缺口」分界线**：单次自愈抖动保持静默（`DS-10`）；连续失败耗尽（`DS-12` 第 3 次 `unavailable`）、异常退出码（`DS-11`）或 MCP/Token 失联（`Anth-26`）必须冻结书签并显式标缺口，禁伪装为 `0 待办`。
4. **真人注意力测量缺口**：核查 [DS-02](../deepseek/DS-02-super-agent-architecture.md)、[DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md)、[Anth-26](../anthropic/Anth-26-building-effective-agent-automations.md) 与 [OAI-06](../openai/OAI-06-codex-orchestration-symphony.md)，**四厂均无监督面板排序策略的真人耗时 A/B 实验**（`OAI-06` 仅给「3–5 并发会话见顶」经验值），`DS-10` 七原则仍属待实证设计共识。

**升级后落位**：`01-全景全书` [8.4](../../../docs/01-全景全书.md#sec-8-4) · `02-产品精要` [9.1](../../../docs/02-产品精要.md#sec-9-1) · `03-工程精要` [≈6.3 待办与监控](../../../docs/03-工程精要.md#sec-6-3) · [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

**互动学习模块点子：**

- **模块名**：「静默与诚实」故障注入模拟器（*Silent Failure vs. Honest State Lab*）
- **用户操作**：向默认全绿的六标签页监督台注入三类扰动——错开 `Overview`/`Source` 的 24h 窗口、制造无 Decision 且无 ack 的灰色丢单与 MCP 失联、升级内置提示词至 v2，并在「静默吞掉 / 弹窗轰炸 / 书签冻结 + `Evaluate again` + `Default updated` Diff」间选配。
- **观察到的认知反转**：看清「全绿灯 + 0 待办」比显式告警更危险；真正的低打扰是只静音偶发抖动，同时守住 `count == len(list)`、灰色丢单可重试与失败源显式缺口三条底线。
