---
id: "Anth-26"
vendor: "Anthropic"
title_zh: "如何让 Agent 自动化任务可靠运行"
title_en: "Building effective agent automations"
published_at: "2026-10-08"
era: "E4 (2026.08–2026.12)"
kind: "engineering"
domains:
  - "D3-检索与长期记忆"
  - "D5-长程框架与运行时"
  - "D7-安全沙盒与授权遏制"
  - "D8-规模并发与无人值守"
official_url: "https://claude.dev/blog/building-effective-agent-automations/"
raw_path: "raw/anthropic/26-building-effective-agent-automations.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-26 · 如何让 Agent 自动化任务可靠运行

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 如何让 Agent 自动化任务可靠运行 |
| 英文原题 | Building effective agent automations（副标题：*A reference implementation walkthrough with common failure modes*） |
| 厂商 | Anthropic |
| 发布日期与代际 | 2026-10-08 · `E4 (2026.08–2026.12)`（本地采集日期：2026-12-19） |
| 资料类型 | `engineering`（官方工程博客 / 参考实现演练） |
| 架构域 | `D3-检索与长期记忆`、`D5-长程框架与运行时`、`D7-安全沙盒与授权遏制`、`D8-规模并发与无人值守` |
| 官方原文外链 | https://claude.dev/blog/building-effective-agent-automations/ |
| 本地原文链接 | [原文](../../../raw/anthropic/26-building-effective-agent-automations.md)（335 行，19,303 B） |
| 本地附件 / 图表 | 无本地图片附件（`assets_count: 0`；正文含目录树、配置文件片段、提示词节选与命令示例） |
| 现行三书映射 | [01-全景全书](../../../docs/01-全景全书.md#sec-8-1)（§8.1、§8.5；索引 L1095）；[02-产品精要](../../../docs/02-产品精要.md#sec-8-2)（§8.2、§9.1）；[03-工程精要](../../../docs/03-工程精要.md#sec-6-3)（§6.3） |

---

## 1. 30 秒导读与问题语境

**核心论点**：构建“能跑起来”的定时 Agent 自动化并不难，难的是让它在**无人盯防**时依然可靠——不把信源故障误报成“风平浪静”，不在投递不确定时丢件或重发，也不让过期偏好或外部植入指令破坏边界。Anthropic 基于 **Claude Managed Agents（beta）** 给出一套可部署的「每日简报（`daily-brief`）」参考实现，用六个组件与六条规则，把静默失效模式拆解到配置文件、权限边界、双记忆库与发前复核中。

**问题语境**：Anthropic 内部高频使用定时在后台采集上下文、主动推送要点的小型自动化。真实运行中暴露五类隐蔽故障：
- **静默失联**：MCP 宕机或 Token 过期后，会话仍启动，只是缺少工具，Agent 看到空结果便报“无新消息”。
- **固定窗口错漏**：写死“过去 24 小时”，跑晚漏消息，跑早重复。
- **发布与记账失配**：未确认 Slack 落盘就推进游标会丢件；不确定是否发出就重试会发双份。
- **记忆与状态陈旧**：无记忆导致反馈失效；偏好固化在提示词里忽略改动；已解决事项仍报“等你处理”，透支信任。
- **时区漂移与预算静音**：按服务器时区算日期会错位；预算上限过低会以 `budget_reached` 暂停而非报错，同样像“简报变安静”。

这篇文档胜在**克制而具体**：通过工作日 7:32（`America/New_York`）读 Slack 与 GitHub PR、发往单一 Slack 频道的最小闭环，示范如何用 **Vault 外置凭据、每源书签、失败显式标出、发前实时复核、确认后落账、读写分离记忆库、最小权限与预算封顶** 搭建可靠定时自动化。

---

## 2. 原文核心架构与机制拆解

### 2.1 参考实现六大组件与文件布局

原文在 **OVERVIEW** 中将自动化 Agent 拆为六个依次演进的组件：**Sources**（具名只读信源列表）、**Destination**（单一可写目标）、**Agent**（`agent.md` 中的模型、工具与运行步骤）、**Schedule**（cron 调度）、**Memory**（用户偏好 + Agent 运行状态）与 **Guardrails**（最小只读权限 + 单次运行预算上限）。

对应的 `daily-brief/` 仓库目录契约（通过 `ant apply` 读取并写入 Claude API 工作区，资源 ID 锁定在 `claude-lock.json`）：

| 文件 | 职责与核心字段 |
|---|---|
| `agent.md` | 版本化 Agent 配置：frontmatter 定义 `name`、`model`（`claude-sonnet-5-5`）、`mcp_servers`、`tools`；正文为 8 步运行指令（原文仅节选第 4、5 步全文） |
| `deployment.md` | 部署与调度配置：绑定 `./agent.md`、`./environment.yaml`、`schedule`（cron + `timezone`）、`vault_ids`、`resources`（双记忆库挂载与 `access`）、`budget`；正文为每次运行的首条输入消息（含时区与标题格式） |
| `environment.yaml` | 沙盒运行环境与网络出口白名单（例如允许访问 `slack.com`） |
| `memory_store_preferences.yaml` | 用户偏好存储声明，在 `deployment.md` 中挂载为 `read_only`（部署只建空库，首次运行前需用 `scripts/seed-preferences.sh` 写入 `preferences.md`） |
| `memory_store_state.yaml` | Agent 状态存储声明，挂载为 `read_write`（存放 `bookmarks.json`、`ledger.md`、`runs/<date>.md`、`proposals` 与信源行为备注） |
| `vault.yaml` | 托管真实凭据的 Vault 声明，实际密钥通过 TypeScript SDK 写入 Vault |
| `claude-lock.json` | 由 `ant apply` 自动回写的资源 ID 锁定文件（如 `VAULT_ID`、deployment ID） |
| `slack/manifest.yaml` | 单一 Slack Bot 应用清单（仅声明 `channels:history` 与 `chat:write` 两个 Bot scope） |

> 注：原文正文明示 `agent.md` 包含 “Eight numbered run steps”，但博客中只逐字贴出了第 4 步 `Decide` 和第 5 步 `Verify`，第 1–3 与第 6–8 步需跳转至外部 `claude-quickstarts` 仓库查看，其职责在正文各小节中有分散说明。

### 2.2 整体架构与信任边界（Mermaid）

```mermaid
flowchart TD
    subgraph Control["调度与配置平面 (Anthropic 托管基础设施)"]
        Cron["cron 调度: 32 7 * * 1-5 (America/New_York)"]
        Dep["deployment.md (agent + env + vault_ids + budget)"]
        AgentCfg["agent.md (claude-sonnet-5-5 + 8 步指令)"]
        Cron --> Dep
        Dep --> AgentCfg
    end

    subgraph Sandbox["单次运行全新沙盒 (每次触发新建 Session)"]
        Loop["Agent 主循环 (禁用 web_search / web_fetch)"]
        Bash["bash 工具 + curl (仅见占位符 $SLACK_BOT_TOKEN)"]
        MCPClient["GitHub MCP Toolset (always_allow)"]
        Loop --> Bash
        Loop --> MCPClient
    end

    subgraph Memory["/mnt/memory/ 双记忆库 (跨运行持久化)"]
        Pref["preferences (read_only): 频道/仓库/排除项/长度上限/目标/停机条件"]
        State["state (read_write): bookmarks.json, ledger.md, runs/date.md, proposals, 信源备注"]
    end

    subgraph Boundary["沙盒外凭据与网络代理 (Vault + Allowlist)"]
        Vault["Vault (托管真实密钥, 沙盒不可见)"]
        MCPProxy["外部 MCP 代理 (按 URL 匹配注入只读 GitHub Token)"]
        EgressProxy["出口代理 (allowed_hosts: slack.com, header 注入)"]
        Vault --> MCPProxy
        Vault --> EgressProxy
    end

    subgraph External["外部系统"]
        GH["GitHub MCP (api.githubcopilot.com/mcp/, 只读)"]
        Slack["Slack API (channels:history + chat:write)"]
    end

    Dep -.->|"budget: max_list_cost=500 美分 ($5.00)"| Sandbox
    AgentCfg --> Loop
    Pref -->|"每次开跑重读; 不可读则停机"| Loop
    State <-->|"读/写书签、台账、运行记录"| Loop
    MCPClient --> MCPProxy --> GH
    Bash --> EgressProxy --> Slack
```

### 2.3 六大核心机制逐节拆解

#### (1) Sources：外置凭据、双注入路径与只读隔离
Claude Managed Agents 把真实凭据存放在沙盒之外的 **Vault** 中，Agent 只能引用而无法读取明文密钥。原文明确区分两条注入路径：
- **MCP 服务（GitHub）**：Agent 通过沙盒外的代理调用 `https://api.githubcopilot.com/mcp/`，代理按服务器 URL 自动匹配并注入 Vault 中对应的密钥。因为无人值守场景没人点审批，而 MCP 工具默认请求审批，所以在 `agent.md` 中将 `github` toolset 设为 `permission_policy: { type: always_allow }`，但用**只读 GitHub Token**兜底。
- **Shell 调用（Slack）**：Agent 在沙盒内用 `bash` 工具执行 `curl` 调用 Slack API，沙盒内只存在不透明占位符 `` `$SLACK_BOT_TOKEN` ``。请求离开沙盒时，平台仅对 `allowed_hosts: ["slack.com"]` 的目标在请求头（`injection_location: { header: true }`）替换为真实 Token。

> **唯一权限例外（Slack）**：Slack 读取历史与发消息共用同一个 Bot Token（`channels:history` + `chat:write`），因此原文要求“只把 Bot 邀请进它需要读取或发送的频道”。在 `agent_toolset_20260401` 中，同时显式关闭 `web_search` 与 `web_fetch` 以收窄攻击面。

#### (2) 读取进度：每源独立书签（Bookmarks），取代固定时间窗
原文反对“读过去 24 小时”这类固定窗口——任务延迟会产生缺口，提前跑则会重复。做法是在 `state` 记忆库的 `bookmarks.json` 中为**每个信源单独记录最新已读条目的时间戳**（如 `"slack": "2026-09-14T13:02:11Z"`）。下次运行时自动从书签位置接续，窗口自然随运行间隔伸缩。

#### (3) 读取失败不静音：三步降级协议
原文揭示了一个具体的平台级失效现象：**如果 MCP 服务宕机或 Token 过期，会话依然会正常启动，只是少了该服务的工具**。虽然会话日志会记录错误，但 Agent 看不到该信源的任何返回，很容易输出“nothing new”。为此 `agent.md` 定下三条规则：
1. **保持失败信源的书签不动**（不推进时间戳）；
2. **用其余可用信源正常写出简报**；
3. **在简报末尾用一行显式注明无法读取的信源**（例如 `"pull requests unavailable this run"`），让读者一眼知道覆盖不全。

#### (4) Agent 决策与发布前实时复核（`Decide` & `Verify`）
原文逐字展示了 `agent.md` 中两条最关键的步骤提示词：
- **第 4 步 `Decide`（克制与增量口径）**：
  - 只有“读者今天需要采取行动，或会改变其即将做出的决定”的事项才配占一行；拿不准就删掉，大多数日子只有几条，有时为零。
  - **统计数字不算事项**：`"12 open reviews"` 不是有效条目，应直接给出被阻塞 PR 的链接。
  - **台账接续**：已在 `ledger.md` 中且仍未关闭的事项，只带一行带天数标记的提醒（如 `"still waiting, day 3"`），不重新展开报道；已关闭的事项直接静默剔除，不予赘述；偏好中已退役的话题不得重提。
- **第 5 步 `Verify`（发前实时复核与原链直拷）**：
  - 在读取信源到真正发送之间，外部状态可能已变。发前必须对每条拟报事项重新查询实时来源：**已解决就删掉；仍未关闭但状态变了就改写；无法确认就删掉并记入运行记录的 `cuts`**。
  - **信任不对称原则**：*“一条过期的‘仍在等你处理’损失的信任，大于漏掉十条消息”*（*One stale "still waiting on you" costs more trust than ten missing items*），因此绝不对状态含糊其辞，要么断言要么删掉。
  - **严禁手拼链接**：每条链接必须从来源原始字段直接复制（如 PR 的 `html_url`、Slack permalink）。

#### (5) Destination：无审批直发与“先确认落盘，再记账推进”
参考实现中，Slack 发帖**不需要人工审批**——内置 `bash` 工具默认无弹窗执行，且 `slack.com` 在环境白名单中，直接通过 `curl` 调 `https://slack.com/api/chat.postMessage` 发送。正因直接产生外部副作用，必须防止“记了账但没发出去（永久丢件）”与“发了但不确定又重发（双份简报）”两类失配。`agent.md` 规定三条防线与 `runs/<date>.md` 状态记录：
1. **发送前查重**：检查目标频道最近消息中是否已存在当日标题（`"Daily brief, <weekday> <month> <day>"`），已存在则不发。
2. **明确确认判定**：仅当 Slack 返回 `"ok": true` 且包含消息时间戳 `ts` 时，才视为发送成功。
3. **确认后才更新账本与书签**：发送前在 `runs/<date>.md` 写入 `"posting"`；确认成功后改为 `"posted"`（附消息 ID）并更新 `ledger.md` 与 `bookmarks.json`；若结果不明则标记 `"maybe posted"`，**不改动任何其他记录**，避免丢失。

```mermaid
sequenceDiagram
    participant S as Session (新沙盒)
    participant M as /mnt/memory/ (state)
    participant P as Vault 代理
    participant Src as GitHub MCP / Slack Read
    participant Dest as Slack chat.postMessage

    S->>M: 读取 preferences.md (read_only)
    alt preferences.md 不可读
        S-->>S: 立即中止运行并报告 (绝不使用默认值)
    end
    S->>M: 读取 bookmarks.json + ledger.md + source notes
    S->>P: 并行读取各信源 (自书签起)
    P->>Src: 注入真实密钥
    alt 某信源失败/工具缺失
        Src-->>S: 无数据 / 错误
        Note over S: 冻结该源书签; 其余源照常写简报; 末尾注明不可读
    end
    S->>S: Step 4 Decide (筛选行动项/去计数/接续台账)
    S->>Src: Step 5 Verify (逐条实时复核 + 原链直拷; 无法确认记入 cuts)
    S->>Dest: 查频道最近消息是否已有当日标题
    alt 今日标题已存在
        S-->>S: 跳过发送
    else 未发现当日标题
        S->>M: 写入 runs/<date>.md 状态 = "posting"
        S->>Dest: POST chat.postMessage
        alt 返回 "ok": true 且含 message ts
            S->>M: 更新 runs/<date>.md = "posted" (含 ID)
            S->>M: 更新 ledger.md + 可用信源的 bookmarks.json
        else 响应超时或结果不确定
            S->>M: 更新 runs/<date>.md = "maybe posted"
            Note over S,M: 不更新 ledger.md 与 bookmarks.json
        end
    end
```

#### (6) Schedule、双记忆库与 Guardrails
- **双重时区声明**：`deployment.md` 的 `schedule.timezone`（`America/New_York`）只决定**何时触发**；还必须在部署正文首条输入消息里显式写明读者时区（`Work out every date in that zone.`），防止 Agent 按服务器时区把“今早”算成“昨天”。
- **双记忆库职责隔离**：
  - `preferences`（`read_only`）：存放频道、仓库、排除项、长度上限、发布目标与停机条件。每次开跑**必须重新读取**（防提示词里固化的旧副本失效）；若不可读则**停机报错，绝不使用默认值继续跑**。
  - `state`（`read_write`）：存放 `bookmarks.json`、`ledger.md`（每行记录：`日期 来源 稳定不可变ID 最后已知状态`，如 `2026-09-11 github 481 review blocked, day 2 (still waiting)`）、`runs/<date>.md`、`proposals`（Agent 对用户偏好的**修改建议**，而非直接篡改）、以及信源特性备注（如 `"returns only the newest 50 items"`）。
- **Guardrails（权限 + 预算）**：
  - 预算字段写在 `deployment.md` 的 `budget` 中（`type: limit`，`max_list_cost.amount` 为**以美分为单位的字符串**，如 `"500"` 代表 `\$5.00` USD）。
  - 建议起步值为**正常单次运行成本的 3–5 倍**，拿到真实数据后再逐步收紧。
  - **关键陷阱**：触达预算上限后，运行会**暂停（`budget_reached`）而不是报错失败**——上限设太低，表现同样像“简报突然不响了”。

### 2.4 原文总结的“六条规则”对照

原文 **GETTING STARTED** 收束为六条核心原则：
1. 每个信源从书签接续读取，不用固定时间窗；
2. 把读取失败报为“不可读”，绝不报成“风平浪静”；
3. 发前逐条实时复核所有拟报事项；
4. 仅在 Slack 确认送达后，才更新书签与台账；
5. 每次运行从 Agent 无法修改的只读存储重读用户偏好；
6. 凡只需读取处一律给只读权限，并限制单次运行成本上限。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：`Anth-26` 是一篇**工程参考实现演练（walkthrough）**，**不包含定量对照实验、消融表或基准跑分**。下表忠实收录原文给出的具体配置参数、启发式阈值与典型工程反例作为可核验依据。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| `daily-brief` 端到端参考实现 | 读取 Slack 频道与 GitHub PR，工作日 `32 7 * * 1-5`（`America/New_York`）发 1 篇短简报至单一 Slack 频道 | 无量化基线；对比对象为“固定 24h 窗口 / 提示词硬编码偏好 / 未确认先记账 / 失败静音”等常见反模式 | 提供 8 文件配置包、`claude-sonnet-5-5` + 8 步指令、双记忆库与 Vault 外置凭据架构（原文未公布运行成功率或延迟指标） | `GET THE CODE`–`GUARDRAILS`（L36–307） | 仅验证“2 个信源 → 1 个输出频道”的单租户小规模场景；未测并发写入或多频道分发 |
| 预算上限配置启发式 | 单次运行成本封顶（`deployment.md` 的 `budget.max_list_cost`） | 无限额运行 / 过紧上限 | 起始设为正常单次运行成本的 **3–5 倍**，按实测数据收紧；示例值 `"500"` 美分（`\$5.00` USD）；触达后以 `budget_reached` 暂停而非报错 | `GUARDRAILS / Set the spending cap from real runs`（L294–306） | `"500"` 是配置示例而非官方推荐值；“3–5×”为经验建议，未附成本分布数据 |
| 信任不对称定性判断 | 第 5 步 `Verify` 中陈旧误报 vs 漏报的权衡 | 未发前复核直接发送 | 明确陈述定性准则：“1 条过期的 ‘still waiting on you’ 比漏掉 10 条更伤信任”（修辞性工程判断，非实测用户调研比例） | `AGENT / Re-check anything still open right before posting`（L199–207） | 不可外推为所有业务（如合规审计、故障值班告警）的精确容错比；高危告警场景未必适用“漏 10 条”优先于“误报 1 条” |
| 记忆备注中的信源行为示例 | `state` 记忆库记录单个 API 返回上限 | 无备注导致盲区 | 示例备注：`"returns only the newest 50 items"` | `MEMORY`（L264） | 属于示例文本，未提供具体 API 名称或分页漏读率实测 |
| `ledger.md` 与 `bookmarks.json` 格式示例 | 跨运行去重与增量读取 | 无台账 / 固定窗口 | `bookmarks.json` 示例：`"slack": "2026-09-14T13:02:11Z"`；`ledger.md` 展示 3 条记录（含 `day 2 (still waiting)` 与 `owner named, in progress`） | `SOURCES`（L119）、`MEMORY`（L276–282） | 时间戳精度至秒，未验证同一秒内多条消息或服务端时钟回拨边界 |
| MCP 失联静默故障案例 | MCP 服务宕机或 Token 过期 | 期望报错中断 | 实际平台行为：会话仍会启动，仅缺失该 MCP 工具；会话日志记错，但 Agent 因看不到来源而汇报 `"nothing new"` | `SOURCES / Don't mistake a failed read for a quiet day`（L123–128） | 该行为绑定 Claude Managed Agents 当前（beta）工具装配语义，其他框架需单独核验 |
| 提示词注入残余风险案例 | 读取他人编写的 Slack 消息与 GitHub Issue | 只读 GitHub Token + 只读 `preferences` + 网络白名单 | 仍无法阻止被植入指令篡改简报正文，**且可污染 `state` 中跨运行保留的笔记**；无法写 GitHub 或改规则 | `GUARDRAILS / Limits on what it can do`（L288–293） | 说明“外置凭据 + 只读隔离”仅限制爆炸半径，不等于防注入；Slack 同 Token 具有发帖面 |

### 3.2 原文图表与本地资产索引

原文为纯文字 + 代码块工程博客，**无图片或 PDF 附件**（`assets_count: 0`）。下文列出正文内的 8 处结构化文本/代码清单，方便回查：

| 序号 | 位置与类型 | 内容摘要 | 回答什么问题 |
|---|---|---|---|
| C1 | L40–44 `PROMPT` | `/claude-api managed-agents-onboard <url>` | 如何用 Claude Code 交互式按本文生成整套资源文件 |
| C2 | L48–60 `CODEText` | `daily-brief/` 8 文件目录树 | 一套完整的托管自动化项目需要哪些配置与状态文件 |
| C3 | L90–94 `CODEShell` & L98–113 `CODETypeScript` | `ant apply vault.yaml` + `client.beta.vaults.credentials.create` | 如何创建 Vault 并以 `allowed_hosts` + header 注入方式存入 `$SLACK_BOT_TOKEN` |
| C4 | L137–144 `CODEShell` | `curl` 调用 `slack.com/api/chat.postMessage` | 无审批情况下沙盒内如何借占位符向单一目标频道发帖 |
| C5 | L160–185 `CODEMarkdown` | `agent.md` frontmatter（模型、MCP、工具集权限） | 如何在无人值守下配置只读 MCP `always_allow` 并禁用搜索/抓取工具 |
| C6 | L193–197 & L203–207 `CODEText` | `agent.md` 第 4 步 `Decide` 与第 5 步 `Verify` 逐字提示词 | 如何用指令约束简报克制性、台账接续、实时复核与原链直拷 |
| C7 | L215–241 `CODEMarkdown` & L245–249 `CODEShell` | `deployment.md` 完整示例（cron、时区、Vault、双记忆库、首条消息） | 如何把静态 Agent 配置绑定成带调度和双时区语义的云端部署 |
| C8 | L276–282 `CODEText` & L298–306 `CODEYAML` | `ledger.md` 3 行样本 + `budget` YAML 片段 | 台账行稳定 ID 格式与 `max_list_cost` 美分字符串语法 |

### 3.3 重要外部链接与延伸资源

原文正文共出现 **24 处 Markdown 外链，去重后为 22 个唯一 URL**，完整台账如下：

| # | 资源类别 | URL | 在原文中的作用 |
|---|---|---|---|
| 1 | 案例故事 | https://claude.com/resources/articles/how-an-anthropic-japan-business-development-representative-runs-his-day | 佐证 Anthropic 内部使用简单 Agent 自动化辅助日常工作 |
| 2 | 产品动态 | https://claude.com/resources/articles/whats-new-in-claude-managed-agents | 说明 Managed Agents 支持定时运行的新能力 |
| 3 | 官方文档 | https://platform.claude.com/docs/en/managed-agents/overview | Claude Managed Agents（beta）总览（正文引用 2 次） |
| 4 | 产品页 | https://claude.com/product/claude-code | Claude Code 入口，配合 `claude-api` skill 引导部署 |
| 5 | **参考仓库** | https://github.com/anthropics/claude-quickstarts/tree/main/managed-agents/daily-brief | 本文配套完整源码仓库（含 `agent.md` 全部 8 步与 `scripts/seed-preferences.sh`） |
| 6 | Slack 配置 | https://api.slack.com/apps?new_app=1&manifest_yaml=... （含 `Daily brief` 清单与 `channels:history` / `chat:write` scope） | 一键从 Manifest 创建最小权限 Slack Bot 应用 |
| 7 | GitHub 配置 | https://github.com/settings/personal-access-tokens/new | 创建只读 GitHub Personal Access Token |
| 8 | 官方文档 | https://platform.claude.com/docs/en/cli-sdks-libraries/cli/apply | `ant apply` CLI 命令说明（创建云端资源并写 `claude-lock.json`） |
| 9 | 工程博客 | https://claude.dev/blog/claude-code-in-the-cloud/ | 说明托管云端运行无需保持本机在线 |
| 10 | 官方文档 | https://platform.claude.com/docs/en/managed-agents/vaults | Vault 凭据托管机制文档 |
| 11 | 安全文章 | https://claude.com/resources/articles/giving-companies-more-control-over-their-ai-agents-with-nvidia | 佐证密钥放在沙盒之外的企业控制方案 |
| 12 | 工程博客 | https://www.anthropic.com/engineering/managed-agents | Managed Agents 工程架构深度介绍 |
| 13 | 社交讨论 | https://x.com/katelyn_lesse/status/2099315903884415400 | 补充引用沙盒外 Vault 凭据隔离讨论 |
| 14 | 官方文档 | https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/typescript | TypeScript SDK 文档（用于向 Vault 写入真实凭据） |
| 15 | 官方文档 | https://platform.claude.com/docs/en/managed-agents/memory | 持久化 `memory store` 机制（挂载于 `/mnt/memory/`，引用 2 次） |
| 16 | 可观测性文章 | https://claude.com/resources/articles/agent-observability-on-the-claude-platform | 说明 MCP 故障或 Token 过期时会话日志记录错误 |
| 17 | 官方文档 | https://platform.claude.com/docs/en/managed-agents/environments | 运行环境（沙盒）与网络 allowlist 文档 |
| 18 | 官方文档 | https://platform.claude.com/docs/en/managed-agents/agent-setup | Agent 版本化配置文档 |
| 19 | 产品页 | https://claude.com/platform/claude-managed-agents | Claude Managed Agents 平台产品页 |
| 20 | 官方文档 | https://platform.claude.com/docs/en/managed-agents/scheduled-deployments | 定时部署（Scheduled Deployments）文档 |
| 21 | 官方文档 | https://platform.claude.com/docs/en/managed-agents/sessions | 每次触发创建新 Session 的运行时概念文档 |
| 22 | 官方文档 | https://platform.claude.com/docs/en/managed-agents/budgets | `budget` 单次运行消费上限文档（含 `budget_reached` 语义） |

---

## 4. 产品与 UX 视角提炼

1. **“无新增”须可证明，缺口须可见**：信源不可读时把覆盖范围写在简报末尾（`"pull requests unavailable this run"`），产品上彻底区分“完整核查无新增”与“部分信源缺失”。
2. **宁短勿滥，不用计数或陈旧项凑数**：用户关心今天该做什么、什么改变了决定。`"12 open reviews"` 只制造焦虑；已解决的 `"still waiting on you"` 会重创信任。已关闭静默移除，未关闭标天数（`"still waiting, day 3"`），原链直拷。
3. **偏好归用户，建议归 Agent（`preferences` vs `proposals`）**：偏好设为 Agent 只读，调整建议写入 `state/proposals`，既沉淀反馈又守住用户边界。
4. **预算静音须显式可见**：暴露 `budget_reached` 暂停状态，防用户将其误判为“业务安静”。
5. **时区对齐读者**：调度时区与正文“今/昨天”计算均绑定读者时区。
6. **低摩擦冷启动即可靠性**：附一键 Slack Manifest 与 `/claude-api managed-agents-onboard`，减少权限错配。

---

## 5. 工程与生产落地提炼

1. **沙盒内零明文凭据双通道注入**：MCP 走外部代理按 URL 注入；Shell 调用仅放占位符 `` `$SLACK_BOT_TOKEN` ``，出口代理按 `allowed_hosts` 注入 header。同步关闭 `web_search`/`web_fetch`。
2. **查重 + 明确回执 + 后置落账**：发前查当日标题；只认 `"ok": true` 与 `ts`；确认后更新 `bookmarks.json` 与 `ledger.md`。用 `runs/<date>.md` 三态（`"posting"` → `"posted"` / `"maybe posted"`）防止失配。
3. **把“缺工具”当一等故障**：MCP 挂掉时会话照跑，必须结合会话错误日志、冻结失败源书签与显式降级文本。
4. **易变配置剥离 Prompt**：`preferences.md` 每次现读，缺失即 fail-closed 停机（防 `ant apply` 后漏跑 `scripts/seed-preferences.sh`）。
5. **预算限额按美分字符串配置**：以 3–5× 正常单次成本起步再收紧，持续监控 `budget_reached`。
6. **沉淀“信源脾气笔记”**：在 `state` 记录接口限制（如“只返回最新 50 条”），跨运行保留工具边界认知。
7. **标注读写同 Token 例外**：Slack 读写复用同一 Token 时，仅能靠最小频道邀请范围做补偿控制。

---

## 6. 原文局限、隐含前提与未决问题

1. **关键不变量仅靠 Prompt 约束**：停机、冻结书签、查重、后置落账、禁手拼链接均写在 `agent.md`，非确定性代码强制；长上下文或注入干扰下仍可能静默违约。
2. **`state` 记忆库存在跨运行注入（Memory Poisoning）**：原文承认外部文本虽无法写 GitHub 或改 `preferences`，但可篡改当期简报并污染 `state` 笔记影响后续运行，且未提供写回校验机制。
3. **无审批直发且 Slack 读写同 Token**：`bash` 默认免批发帖，被诱导时可向已邀请频道发送误导信息或外泄内容。
4. **发送前查重存在竞态**：并发触发（如 cron 与手动 `ant beta:deployments run` 重叠）可能同时查到无当日标题而重发，未使用服务端幂等键或分布式锁。
5. **纯时间戳书签的边界盲区**：只存秒级时间戳，未处理同秒多事件、分页截断（如仅返最新 50 条）、历史回填及 `runs`/`ledger` 半途写失败的恢复协议。
6. **缺乏量化评测与带外告警**：未公布误报/漏报/成本分布与故障注入数据；未交代 `slack.com` 宕机或连续 `budget_reached` 时的独立告警通道。
7. **核心步骤全文外置**：`agent.md` 第 1–3、6–8 步未贴在正文，单靠博客无法核对完整指令。
8. **绑定 beta 平台原语**：`ant apply`、`/mnt/memory/`、Vault 代理与 `budget_reached` 均为 Claude Managed Agents beta 能力，自建需等价实现。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **[01-全景全书](../../../docs/01-全景全书.md#sec-8-1)**（§8.1 L898–906、§8.5 L967、附录索引 L1095）：
  - 准确覆盖了**独立最小权限机器人凭据 + Vault + `allowed_hosts` 代理头注入**、**每源持久化游标 / 水位线**、**读取失败不等于风平浪静**、**发送前查重 + 确认存在后再更新记录**（并在 §8.1 第 4 点正确补充了服务端幂等键与对账提示）。
  - §8.5（L967）巧妙地将 `Anth-26` 的“读取位置 / 已报告记录 / 目标端确认”三分法迁移到了研究项目的多厂商文献维护流程中。
- **[02-产品精要](../../../docs/02-产品精要.md#sec-8-2)**（§8.2 L397、§9.1 L428）：
  - §8.2 准确覆盖了分源记录覆盖进度、读取失败显式报告、发前复查未关闭事项、确认后更新记录、分离用户偏好与 Agent 状态，并衍生出非常清晰的四态心智模型（已核无新增 / 部分核对 / 有变化无新增 / 未运行）。
  - §9.1 准确引用了 `Anth-26` “筛选今天会改变行动的信息”以及读取失败不得安静隐藏的原则。
- **[03-工程精要](../../../docs/03-工程精要.md#sec-6-3)**（§6.3 L447–457）：
  - 以售后补发日报为例，完整落地了“来源完整/缺口/失败三分”、“时区核对”、“发前复查”、“结果未知暂停重试”等思路，并补充了稳定分页游标与独立采集/交付队列等生产级强化。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · §8.1（L900–906）及附录索引（L1095） · 【口径偏差：将编者延伸写成 Anth-26 原文铁律】**
   - 现有 §8.1 第 5 条（“默认采用 Draft-first 先建草稿 / 人工审批门控”）与 L1095 索引摘要（“草稿先行、静默监控”）**并非 `Anth-26` 原文做法**。原文明确表示参考实现**无人工审批直发 Slack**（`bash` 默认免批），也未在文中设计“连续多轮零产出/成本突增心跳告警”。建议在 §8.1 与 L1095 严格区分“`Anth-26` 原文六条规则”与“编者额外建议的生产加固（如 Draft-first 与漂移监控）”。
2. **`01-全景全书` · §8.1（L900–906） · 【遗漏原文三条实际核心规则与平台故障机制】**
   - §8.1 仅用“原文还讨论了时区、预算和发布前复查”一笔带过，漏掉了原文六条规则里很关键的：**① 发前逐条实时复核 `Verify`（及信任不对称“1 条陈旧 > 10 条漏报”、严禁手拼链接）；② 每次从 `read_only` 存储重读 `preferences.md`，不可读即停机绝不用默认值；③ MCP 挂掉或过期时会话仍启动只是缺少工具（这才是静默误报的根因）；④ `budget_reached` 暂停而非报错，也会伪装成“简报变安静”；⑤ `state` 记忆库跨运行注入（Memory Poisoning）残余风险与 Slack 读写同 Token 例外。**
3. **`01-全景全书` · §8.1 第 3 条（L903） · 【细节口径轻微外推】**
   - 现有文本写“立刻冻结游标推进并触发告警”，而 `Anth-26` 原文的实际降级协议是**仅冻结失败信源的书签，其余可用信源照常推进并出简报，且在简报末尾加一行标注不可读信源**（如 `"pull requests unavailable this run"`），并非整轮中断告警。建议写清两种策略（部分降级继续 vs 全停告警）的适用场景。
4. **`02-产品精要` · §8.2（L397–411）与 §9.1（L428） · 【写浅/遗漏关键 UX 规则】**
   - 建议补入：`preferences` 不仅要与 `state` 分开，还应是 **Agent 只读**（Agent 只能向 `proposals` 提建议），且读取失败必须停跑不能用默认值；`Decide` 的极简判断口径（“计数不算事项”、已关闭静默移除、未关闭标 `still waiting, day N`）；**`budget_reached` 暂停伪装成安静**的提示设计；以及“原链直拷”对读者核验信任的作用。
5. **`03-工程精要` · §6.3（L447–458） · 【遗漏安全与实现关键细节 + 标注编者延伸边界】**
   - 建议补入：
     - **Vault 双注入路径**（MCP 外置代理按 URL 匹配 vs Shell 占位符 `$SLACK_BOT_TOKEN` 经 `allowed_hosts` 出口代理替换 header）；
     - **MCP 失联的真实症状**（工具缺失但会话正常启动）与 **`runs/<date>.md` 三态状态机**（`posting` / `posted` / `maybe posted`）；
     - **持续记忆投毒残余风险**（只读 GitHub / 只读 `preferences` 挡不住外部文本污染 `state` 里的跨运行笔记）；
     - **`deployment.md` 隐蔽坑**：`ant apply` 只建空库不建 `preferences.md`（需先跑 `scripts/seed-preferences.sh`），以及 `budget.max_list_cost.amount` 必须写美分字符串且超限是**暂停而非失败**；
     - 顺便标清“独立采集/交付队列”（L453）与“300 张工单分页案例”（L455）属于编者在 `Anth-26` 之上的生产级强化，避免读者误以为参考实现内置了持久化队列。

---

## 8. 互动学习素材雏形

### 8.1 反例场景：一切绿灯，却漏了一半业务

某团队照着“自动化简报”思路搭了一个每日晨报任务：
- 提示词写：“每天早上 9 点汇总过去 24 小时的 Slack 急单与 GitHub 阻塞 PR，如果没有新情况就发‘今日无事’。”
- 某周三凌晨，团队轮换了 GitHub Token 但忘了更新定时任务配置；同一天，某工程师把 Slack 过滤频道从 `#ops` 改成了 `#ops-v2`，只更新了个人文档却没改提示词。
- 早上 9:00，调度器显示 `Succeeded`，会话正常结束，Slack 频道按时收到一条清爽的「今日无事」，花费仅 `\$0.12`。
- 直到周四下午客户投诉升级，团队才发现 6 个阻塞 PR 和 3 起急单全被吞掉了。

**复盘对照**：它同时踩中了 `Anth-26` 的三颗地雷——① MCP 缺工具时会话照跑，导致读取失败被伪装成“无新事”；② 偏好固化在提示词里未从只读外部文件现读；③ 固定 24 小时窗口，周四修复时无法自然从周二最后成功位置补读。

### 8.2 证据判断题

**题目**：根据 `Anth-26` 原文，以下哪项关于其 `daily-brief` 参考实现的说法是**准确**的？
- **A.** 为防止误发，参考实现强制采用 Draft-first 模式，所有 Slack 简报必须先由人工审批后才会发送。
- **B.** 只要把 GitHub Token 与 `preferences` 设为只读、并限制出口白名单，外部 Slack 消息或 Issue 中的提示词注入就无法影响后续任何一次运行。
- **C.** 当单次运行触达 `deployment.md` 中配置的 `budget` 上限时，任务会以 `budget_reached` 原因暂停而非报错失败，因此上限过低也可能看起来像“简报变安静”。
- **D.** 如果某个 MCP 信源连接失败，平台会直接中止本次会话启动，因此绝不会发生“把读取失败当成无新事”的情况。

**答案：C。**
**解析**：
- A 错：原文明确指出发送 Slack 时无需人工审批（*Nothing has to approve the post*），内置 `bash` 工具默认无弹窗直发。
- B 错：原文 `GUARDRAILS` 明确提醒，被植入的指令仍可篡改当期简报内容，并**通过 `state` 记忆库中跨运行保留的笔记污染后续运行**。
- C 对：原文 L296 明确写出预算触顶会暂停（`budget_reached`）而非失败，导致过低上限看起来像简报静音。
- D 错：原文 L125 恰恰说明 MCP 宕机或 Token 过期时，会话**仍会启动**，只是没有该服务的工具，这正是需要专门写三条降级规则的根因。

### 8.3 可动手小练习：为你的定时任务补一份「最小失效演练清单」

选一个你正在做或计划做的定时总结/巡检 Agent，在不接入真实群发渠道的前提下，构造以下 4 个故障注入用例并逐一验证系统输出：
1. **断掉一个信源的只读凭据**：确认输出中未出现“今日无事 / 0 条新增”，而是明确写出哪一个信源不可读，且检查状态文件中该信源的 `bookmark` **没有前进**。
2. **制造一条“发送中超时”的模拟响应**：确认运行记录进入 `maybe posted` 状态，并且 `ledger` 与 `bookmarks` **均未改动**；再次触发时先查目标端是否已有当日标题。
3. **把预算上限临时调低到正常开销的 30%**：确认你能区分出 `budget_reached` 暂停状态，而不是把它归入“正常安静日”。
4. **移除或重命名 `preferences.md`**：确认任务立刻失败退出并明确提示缺少偏好文件，而不是带着旧提示词或默认规则继续发报。

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

放在 2026 年底四家厂商的收敛坐标中，`Anth-26` 用最小闭环锚定了**后台无人值守 Agent 的可靠性底线**：

1. **故障显性化与注意力保真（不变量 4）**：MCP 失联以「缺工具但照跑」伪装“无新事”，`budget_reached` 以暂停而非报错伪装“简报安静”。无论模型多强，「读取失败 ≠ 风平浪静」与「宁漏十条不报一条陈旧结论」都是突破 3–5 并发会话注意力上限的前提。
2. **凭据外置与状态分离（不变量 2）**：密钥锁在沙盒外 Vault、代理按 URL 或 `allowed_hosts` 注入，只读 `preferences`、读写 `state` 与一次性沙盒分离，契合 `Anth-11` 与 `DS-08/18` 的三元解耦。
3. **写端“三段式确认”**：每源书签替代固定 24h 窗，发前查重并实时 `Verify`，拿到回执（`"ok": true` + `ts`）后才推进账本，并用 `posting / posted / maybe posted` 三态承接超时模糊期。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

作为 **T3** 文献，`Anth-26` 推翻了 2024–2025 年“写好 Prompt + 固定 cron 即可无人值守”的教条；但它本身建立在 **beta 原语、单频道小规模、Prompt 软约束**之上，生产场景须收窄加固：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| 停机、冻结书签、查重、后置落账写在 `agent.md` | 依赖 `claude-sonnet-5-5` 短流程自律；无代码钩子 | **收窄为软防线**：不可逆边界与记账须下沉宿主代码/Hook，Prompt 只管语义筛选 | [Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md)、[OAI-06](../openai/OAI-06-codex-orchestration-symphony.md)、[DS-07](../deepseek/DS-07-proto-002-authorization.md) |
| 单频道免批直发，且 Slack 读写共用同一 Token | 仅读两只读源、单一内部频道、低爆炸半径 | **按风险分级**：外发客户、多频道或敏感数据须切草稿/审批并拆分读写凭据 | [Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)、[DS-11](../deepseek/DS-11-proto-006-deployment.md) |
| 外部文本可写 `state` 跨运行笔记，无清洗校验 | 只读 GitHub 与 `preferences` 兜底 | **存记忆投毒缺口**：须分离事实台账与模型笔记，写回前做来源隔离或离线核验 | [Anth-24](../anthropic/Anth-24-components-of-agent-memory.md)、[Anth-14](../anthropic/Anth-14-claude-code-auto-mode.md)、[OAI-13](../openai/OAI-13-hardening-atlas-prompt-injection.md) |
| `bookmarks.json` + `ledger.md` 与标题查重 | 2 源 1 频道低频 cron，无并发抢跑 | **有规模上限**：并发或分页截断场景须迁往持久化队列与服务端幂等键 | [OAI-06](../openai/OAI-06-codex-orchestration-symphony.md)、[DS-08](../deepseek/DS-08-proto-003-execution.md) |
| 依赖 `ant apply`、`/mnt/memory/`、`budget_reached` | 绑定 Managed Agents **beta**；正文缺 1–3/6–8 步 | **平台耦合**：自建需补代理与带外告警；换代后重测指令遵守率与预算倍率 | [Anth-11](../anthropic/Anth-11-managed-agents.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

精选 4 篇跨厂对读（另见 [Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)）：

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [DS-07 · 订阅与授权](../deepseek/DS-07-proto-002-authorization.md) | DeepSeek · 2026-10-31（原型） | **修正**：宿主强制执行允许名单与 Mandate，消息不改权限；`Anth-26` 靠 Prompt | 多人/外部消息源优先宿主 Gate 与渐进接单，不靠指令自觉 |
| [DS-08 · 执行重试恢复](../deepseek/DS-08-proto-003-execution.md) | DeepSeek · 2026-10-31（原型） | **互补**：把三态文件扩展为 7 态 Ticket、先落库队列与分故障域退避 | 小规模用文件态；多工单长程执行升级为分层队列 |
| [DS-10 · 监督面板](../deepseek/DS-10-proto-005-panel.md) | DeepSeek · 2026-10-31（原型） | **共识延伸**：晨报推结果 vs Web 面板承接异常与配置干预 | 超过单份晨报可读量或频发暂停/模糊态时，补独立面板 |
| [OAI-06 · Symphony 调度](../openai/OAI-06-codex-orchestration-symphony.md) | OpenAI · 2026-04-06 | **分工差异**：轻量定时推送 vs Linear 看板并发编码编排 | 信息汇总用 `Anth-26`；多分支研发吞吐迁向看板调度 |

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

- **Pass-1 悬念逐条解答**：
  1. **Prompt vs Runtime 兜底**：对照 [Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md)、[OAI-06](../openai/OAI-06-codex-orchestration-symphony.md)、[DS-07](../deepseek/DS-07-proto-002-authorization.md)，凭据、权限、幂等锁、游标提交与缺失必停须下沉代码/宿主层；动态行动项筛选保留指令层最划算。
  2. **`state` 记忆投毒防御**：结合 [Anth-24](../anthropic/Anth-24-components-of-agent-memory.md)（离线 Dreaming 纠错）、[Anth-14](../anthropic/Anth-14-claude-code-auto-mode.md)（输入裁剪）与 [OAI-13](../openai/OAI-13-hardening-atlas-prompt-injection.md)，业界仍无银弹；成熟做法是结构化事实与自由笔记分仓，经独立核验或离线对照 Transcript 后再晋升。
  3. **直发 vs 分级审批**：按 [Anth-15](../anthropic/Anth-15-how-we-contain-claude.md) 风险公式与 [DS-11](../deepseek/DS-11-proto-006-deployment.md) OS 隔离边界，内部只读单频道可直发；跨组织外发、不可逆写或 Token 扩面须切草稿/审批。
  4. **文本账本上限**：遇并发触发、分页截断/同秒多事件或数十源对账时，须迁往 [OAI-06](../openai/OAI-06-codex-orchestration-symphony.md) / [DS-08](../deepseek/DS-08-proto-003-execution.md) 队列与服务端幂等键。

- **三书锚点与综合母稿**：[01-全景全书 8.1](../../../docs/01-全景全书.md#sec-8-1) · [8.5](../../../docs/01-全景全书.md#sec-8-5)｜[02-产品精要 8.2](../../../docs/02-产品精要.md#sec-8-2) · [9.1](../../../docs/02-产品精要.md#sec-9-1)｜[03-工程精要 6.3](../../../docs/03-工程精要.md#sec-6-3)；横向参考 [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

- **互动模块 ·「绿灯沉默模拟器（Silent-Failure Chaos Lab）」**：面向一条显示 `Succeeded` 并发送「今日无事」的定时晨报，用户可切换 4 个故障开关（断 GitHub MCP Token 致工具缺失、预算压至 30% 触发 `budget_reached`、注入 Slack 发送超时、删除 `preferences.md`），并排对比「朴素 24h Prompt」「Anth-26 书签+三态+fail-closed」「宿主强校验」三版输出与状态快照——直观看见“绿灯安静”下隐藏的漏报与重发风险。
