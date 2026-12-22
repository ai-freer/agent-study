---
id: "DS-11"
vendor: "DeepSeek"
title_zh: "原型 006 · 部署与权限隔离"
title_en: "006 Deployment & isolation"
published_at: "2026-10-31"
era: "E4 (2026.08–2026.12)"
kind: "prototype-spec"
domains:
  - "D7-安全沙盒与授权遏制"
  - "D5-长程框架与运行时"
  - "D8-规模并发与无人值守"
  - "D4-工具与技能接口"
official_url: "https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/006-deployment.md"
raw_path: "raw/deepseek/prototype/docs/006-deployment.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# DS-11 · 原型 006 · 部署与权限隔离

## 来源与元信息卡

| 字段 | 内容 |
| --- | --- |
| 中文标题 | 原型 006 · 部署与权限隔离 |
| 英文原题 | 006 Deployment & isolation |
| 厂商 | DeepSeek |
| 发布日期与代际 | `2026-10-31` · `E4 (2026.08–2026.12)`（原型仓库快照 commit `8c32a9dc`，对应 DS-02 发布期） |
| 资料类型 | `prototype-spec`（部署、运维、身份与隔离规格文档） |
| 架构域 | `D7-安全沙盒与授权遏制`、`D5-长程框架与运行时`、`D8-规模并发与无人值守`、`D4-工具与技能接口` |
| 官方原文外链 | <https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/006-deployment.md> |
| 本地原文链接 | [原文](../../../raw/deepseek/prototype/docs/006-deployment.md)（274 行 / 23,244 B） |
| 本地附件 / 图表 | 无本地图片附件（`assets_count: 0`） |
| 现行三书映射 | `01-全景全书`：[7.5](../../../docs/01-全景全书.md#sec-7-5)（正文 L873、索引 L1141） · `02-产品精要`：[≈6.1](../../../docs/02-产品精要.md#sec-6-1)（正文未直接点名） · `03-工程精要`：[6.1](../../../docs/03-工程精要.md#sec-6-1)（正文 L425）、[7.2](../../../docs/03-工程精要.md#sec-7-2)（加验 16，L515） |

---

## 1. 30 秒导读与问题语境

《006 Deployment》是 DeepSeek `dsh-superagent` 原型文档序列（`001`–`005` 之后）的部署与运行手册，目标对象是需要在本机或单一主机上安装、配置、巡检、升级并排障 `dsh-superagent` 的操作者。原文用一种极其克制、不粉饰边界的工程口吻，先回答一个最常被误解的前提问题：**「用独立 CLI 包装器和专用 profile 跑起来的 Agent，到底有没有被真正隔离？」**

原文给出的答案非常直接：

- **默认不隔离**：`dsh-superagent` 定义的两个预设 `dsh-superagent-worker`（Executor 执行器）和 `dsh-superagent-router`（主会话）均以 **`danger-full-access`** 模式、**操作者本人的操作系统账号**身份运行。`gh-agent` / `lark-bot` 账号包装器（account wrapper）与 `worker-bin` 命令垫片（shim）只是在**默认情况下选中 Agent 凭据，并不隔离进程**——任何 Worker 仍可按绝对路径直接执行宿主机程序、读取操作者主目录。
- **真正隔离需要 OS 账号边界**：若要实现真正的进程与文件隔离，原文明确要求部署在**只包含 Agent 凭据的专用操作系统账号（dedicated OS account）**下。

围绕这一核心判断，原文系统性地拆解了六大工程契约：独立运行边界（`superagent` profile）、双通道最小可用账号模型（GitHub 用户账号 + 仅限 Bot 身份的飞书 CLI）、环境净化与防篡改自检（变量剥离、`worker-bin`、`worker-gitconfig`、`.git/config` 拒检）、四态退出码与分离式小时级巡检（`--respect-stop`）、本地管理 API 与主会话工具之间的权限不对称，以及无强杀优雅重启与数据库单向迁移的升级/回滚规程。

---

## 2. 原文核心架构与机制拆解

### 2.1 运行时拓扑与信任边界全景

下图严格还原原文描述的部署单元、账号包装、环境净化、管理 API 与巡检进程之间的拓扑及信任边界：

```mermaid
flowchart TB
    subgraph OpProfile["操作者日常 DSH Profile（独立进程）"]
        HC["Hourly Check 定时巡检"]
    end

    subgraph OSUser["宿主机 OS 账号（默认=操作者；推荐隔离=专用 Agent OS 账号）"]
        subgraph SuperProfile["专用 Profile: superagent (127.0.0.1)"]
            Router["主会话 (dsh-superagent-router / danger-full-access)"]
            Worker["Executor (dsh-superagent-worker / danger-full-access)"]
            API["Local Management API (/orchestrator/api/)"]
            Setup["Setup Checks（子进程服务）"]
            Store["stateDir: orchestrator.sqlite / lock"]
            Artifacts[".artifacts/: logs(最新20) + control/profiles/{profile}/"]
        end

        subgraph Shims["受控进程环境（Setup 写入并校验归属）"]
            WBin["worker-bin/ (PATH 首位: gh, lark-cli, blockedCommands)"]
            WGit["worker-gitconfig (替换 global/system git 配置)"]
        end

        Script["scripts/dsh-superagent (tmux: dsh-superagent / exit 0..3)"]
        WrapGH["gh-agent (GH_CONFIG_DIR)"]
        WrapLark["lark-bot (LARKSUITE_CLI_CONFIG_DIR + strict-mode bot)"]
        LocalClone["本地 Git 仓库克隆 (worktree prepare)"]
    end

    ExtGH["github.com (Agent 用户账号 / Notifications + Push)"]
    ExtFS["Feishu / Lark (Bot open_id / 自建应用)"]

    HC -->|"status / --respect-stop restart"| Script
    Script -->|"GET state / 启停 tmux"| API
    Script --> Artifacts
    API -->|"面板级权限（可改环境与账号）"| Setup
    Router -->|"工具保存（无环境与账号修改权）"| Store
    Setup -->|"剥离 KEY/PASSWORD/SECRET/TOKEN"| WBin
    Setup --> WGit
    Worker --> WBin
    Worker --> WGit
    Worker -->|"prepare 检出 worktree"| LocalClone
    WBin -->|"移除自身 PATH 后调用"| WrapGH
    WBin -->|"移除自身 PATH 后调用"| WrapLark
    WrapGH --> ExtGH
    WrapLark --> ExtFS
    Worker -.->|"无 OS 隔离时仍可按绝对路径读取操作者 $HOME"| OSUser
```

### 2.2 独立 Profile 与角色预设约束

1. **为什么必须单独建 `superagent` profile**
   - 从 DeepSeek Harness 的 Web 模板创建（`dsh superagent --from-default-profile web --dump-config > /dev/null`），通过 `dsh plugin --profile superagent add "link:$PWD"` 安装 bundle，面板仅监听 `127.0.0.1`。
   - 必须与日常工作的 profile 隔离，原因有二：插件会**修改进程级 `PATH` 与 git 设置**；且服务进程需要**独立重启与升级**。
   - 默认路径为 `~/.dsh/profiles/superagent`，可通过 `DSH_HOME` 重定向。
   - **高危警告**：对已存在 profile 重跑 `--from-default-profile web` 会直接覆盖并删除其 `cordis.patch.yml`（含机器级配置），禁止用于升级。
2. **两个内置预设（Preset）与恢复机制**
   - `dsh-superagent-worker`：供 Executor 使用；`dsh-superagent-router`：供主会话使用。
   - 两者都会出现在 DSH 的预设列表中，但禁止用于个人会话，也禁止删除/禁用其在 `cordis.patch.yml` 中的配置行，否则恢复会话会报 **`agent-preset/not-found`**。
   - 在 Web UI 中打开空白托管会话时可能临时选中 profile 的默认预设，`dsh-superagent` 会在**首轮执行前（before the first turn）**自动恢复为角色对应的预设。
   - 两个预设默认在 **5 秒**后将 Shell 命令转入后台运行。

### 2.3 双通道账号与身份硬约束

原文刻意拒绝了两种「看起来方便但破坏语义或边界」的账号接法：

| 通道 | 要求身份类型 | 关键拒绝条件 / 易踩陷阱 | 凭据隔离做法 |
| --- | --- | --- | --- |
| **GitHub（必选）** | 拥有仓库写权限的 **GitHub 普通用户账号**（仅限 `github.com`，不支持 GHES） | **不能使用 GitHub App**，因为 `dsh-superagent` 依赖读取该账号的 Notifications；在已有 Issue 正文中编辑补加 `@mention` 不会触发，必须发新评论 | 独立配置目录 `$HOME/.config/gh-agent`，包装脚本 `~/.local/bin/gh-agent` 注入 `GH_CONFIG_DIR`；宿主与人一样通过 `gh-agent api user --jq .login` 读取登录名 |
| **飞书 / Lark（可选）** | 开启 Bot 能力的自建应用（需收消息事件、读写群消息、读群成员权限并发布版本） | **宿主拒绝任何允许以用户身份（user identity）行动的 CLI**；且必须独立 `LARKSUITE_CLI_CONFIG_DIR`（`lark-cli` 每个 `app_id` 只允许一个 profile）。注意双配置**共享 keychain 中的 app secret**——仅删 Bot 配置时只能删目录，**严禁执行 `lark-cli config remove`**，否则会破坏共享密钥 | `$HOME/.lark-cli-dsh-superagent` 初始化后执行 `lark-cli config strict-mode bot --global`，包装脚本 `~/.local/bin/lark-bot` 注入目录环境变量；宿主从中读取 `app_id`、飞书/Lark 品牌及 Bot `open_id` |

### 2.4 机器配置与动态/静态边界

`~/.dsh/profiles/superagent/cordis.patch.yml`（模板 `examples/profile.cordis.patch.yml`）仅存放**机器级参数与插件挂载**，其余业务配置一律在面板中完成：

- `stateDir`（必填，绝对路径）：存放 `orchestrator.sqlite`、锁文件、`worker-bin/`、`worker-gitconfig` 及默认 Ticket 工作目录 `work/`。**无法在 UI 或插件管理器中修改**，升级前必须备份。
- `promptMaxChars`、`admissionContextMaxPages`、`admissionContextTimeoutMs`（选填）：控制提示词最大字符数及单次接单评估最多读取多少 Thread 页与超时。首次启动后可在 **Settings → Deployment** 或 Plugin Manager 中**免重启热更新**。
- 严格校验：任何非法值或未知配置键都会**直接阻止启动**（日志会指明具体键名）。
- `webserver` 控制面板端口；飞书通过启用 `dsh-superagent-feishu` 条目挂载。

### 2.5 Setup 自检、环境净化与防篡改机制

`Setup checks` 复用与 Worker Shell 相同的 DeepSeek Harness 子进程服务执行，确保自检环境与实际运行环境一致：

1. **环境变量净化**：移除名称中包含 `KEY`、`PASSWORD`、`SECRET`、`TOKEN` 的环境变量；在 git 侧额外移除 `GH_TOKEN` 与 `GITHUB_TOKEN`。
2. **故障半径隔离**：验证 GitHub 仓库与 Agent 推送权限、验证 git 对 `github.com` 仅使用 Agent 凭据；若飞书自检失败，**仅禁用飞书 Source**，不拖垮 GitHub 与主运行时。
3. **命令垫片（`<stateDir>/worker-bin`，置于 `PATH` 首位）**：
   - `gh` → 转向 Agent 的 CLI；
   - `lark-cli` → 转向 Bot 的 CLI；
   - `blockedCommands`（如操作者个人 CLI）→ 直接失败。
   - **防递归设计**：垫片在调用目标程序前，会先将自身所在目录从 `PATH` 中移除。
4. **隔离 Git 配置（`<stateDir>/worker-gitconfig`）**：
   - 完全替换操作者的 global 和 system git 配置（个人 HTTP 代理等设置不再生效）；
   - 指定 Agent CLI 作为 `github.com` credential helper；
   - 将 GitHub SSH 地址改写为 HTTPS，并定义 Git LFS 过滤器；
   - 不设置 commit identity（提交作者留在 Prompts 团队区块中说明）；
   - 禁止 git 交互式提示凭据。
5. **完整性与局部覆盖拦截**：
   - 如果 `worker-bin` 或 `worker-gitconfig` 中出现**非 `dsh-superagent` 写入的文件**，直接中止 Setup（防止外部篡改或目录污染）；
   - 如果某 Ticket 目录位于一个自带 `.git/config` 凭据或 `http.*.extraheader` 的 git 仓库内，**该 Ticket 直接失败**（防止本地仓库级配置偷渡宿主凭据）。

### 2.6 生命周期脚本、四态退出码与分离式巡检

`scripts/dsh-superagent` 在 tmux 会话 `dsh-superagent`（或 `dsh-<profile>`）中运行 `dsh --profile <profile>`，并把启动日志（保留最新 **20** 份）和控制文件（stop marker、lock、pid）存入 `.artifacts/`。

- `start`：最多等待 **1 分钟**直至就绪或报告 Setup 缺项；拒绝重复实例（包括在脚本外启动的实例）；清除 stop marker。
- `stop` / `restart`：发起优雅停机，最多等待 Executor **5 分钟**，**绝不强杀（never force-kill）**进程，也不触碰其他 tmux 会话。**只有 `stop` 会写入 stop marker（`manually_stopped: true`）**，`restart` 不写，因此若某次重启因停机超时未果，下一轮小时巡检仍能自动接手恢复。

| 退出码 | 语义 | 巡检动作（`--respect-stop`） |
| --- | --- | --- |
| `0` | 服务正常运行（包含仍在 `starting` 的 Source，以及 Setup 无法核验的飞书 Bot） | 静默，不打扰人 |
| `1` | 未运行、双开、无响应，或 `runtime` 报错（重启可能修复） | 若 `manually_stopped: true` 则保持停止；否则执行 `--respect-stop restart`，仍为 `1` 再读最新 `.artifacts/dsh-superagent-<profile>-*.log` 并报告 |
| `2` | 进程在跑，但非 `runtime` 模块报错（如 Source 或 `sync:<source id>`；重启无法修复） | **不重启**，按 `errors` 逐项报告（对相同错误去重，避免重复打扰） |
| `3` | 进程在跑，正在等待 Setup（重启无法修复） | **不重启**，按 `setup` 缺项报告 |

**巡检放置原则**：必须把 Hourly Check 建在**操作者日常使用的 DSH profile** 中，而不是 `superagent` 内部——因为当被监控服务宕机时，监控者必须依然活着。

### 2.7 本地管理 API 契约与权限不对称

面板和自动化脚本共用本地 HTTP API（`http://127.0.0.1:<port>/orchestrator/api/`），通过以下机制限制外部网页与会话内越权：

- **本地来源与 CSRF 防护**：请求头必须携带 `x-orchestrator-request: 1`；`Host` 必须是 `127.0.0.1:<port>` 或 `localhost:<port>`；缺失请求头或携带跨站 `Origin` 一律返回 **403**。
- **关键权限不对称**：通过 Management API 保存配置拥有**面板级权限（panel's permissions）**，可以修改执行环境与 Setup 账号字段；**通过主会话（main Session）的工具保存则不能修改这些字段**。这在面板管理员 API 与受对话驱动的主会话之间划出了硬权限边界。
- **并发与校验语义**：采用 `revision` / `baseRevision` 乐观锁（过期返回 **409**）；`PUT settings/<block>` 提交的是**整块配置**（缺省字段回退默认值）；改动仓库或 CLI 会先跑对应 Setup 检查，失败返回 **400** 及 `setup` 详情，账号变更成功或在等待 Setup 时保存会返回 `restarting: true`。其余状态码为 **404**（不存在）与 **500**（其他错误）。

| 路由 | 职责与核心字段 |
| --- | --- |
| `GET state` | 全局概览：`setup`（`problem` / `feishuProblem` / `accounts`）、`health`、`load`（`running` / `queued` / `maxWorkers`）、`paused`、`masterId` |
| `GET settings` | 读取 `blocks`（`policy`/`eval`/`executor` 及其 `revision`）、`sources`（含 form 与 Setup 问题）、`policyVersion`、`environment`（`root` 与 `variables`） |
| `GET sources` | 各 Source 状态（`missing`/`off`/`error`/`setup`/`starting`/`paused`/`ready`）、24h `stats`、`filtered` Triggers 与 `dropped` 消息（`channelGone` / `channelIgnored`） |
| `PUT settings/<block>` | 保存单个配置块（`source:github`、`source:feishu`、`policy`、`eval`、`executor`），返回新 `revision`、`policy_changed`、`restarting` |
| `POST executor/pause` | 切换处理暂停态（`paused: true/false`） |
| `POST setup/check` | 通过重启重新执行 Setup（无待修复项时拒绝） |
| `POST policy-sync/<source id>` | 立即同步该 Source 的允许名单 |
| `GET / PUT prompts` | 读写团队提示词配置、默认段、`skillName` 规则、`builtin` 保留名、`skillPrefix` |
| `POST tickets/<id>/retry` · `/stop` | 重试或停止指定 Ticket |

**健康检查项（`health`）覆盖 7 组 14 个命名键**：`runtime`、`models`（等待模型预算重试的会话）、`evals`（近 1 小时不可用且未被后续判断/忽略的评估）、`assessment`/`launch`/`delivery`/`relay`/`notice`/`reply`（持久化的内部工作项）、`worker`（Executor 会话事件处理，首次失败后才出现）、`github`/`feishu`/`history`（来源轮询、事件与历史恢复）、`sync:<source id>`（允许名单同步）。

### 2.8 Execution `prepare` 环境变量与升级/回滚契约

在 Settings → Execution 中为每个 Ticket 检出独立 git worktree 时，宿主向 `prepare` 命令注入 5 个环境变量：

- `DSH_SUPERAGENT_GITHUB_REPOSITORY`
- `DSH_SUPERAGENT_GITHUB_PR_HEAD`（空时回退 `HEAD`）
- `DSH_SUPERAGENT_TICKET`
- `DSH_SUPERAGENT_NAME`
- `DSH_SUPERAGENT_DIR`

升级四步规程：等待无 Executor 处于 turn 中途 → 备份 `<stateDir>/orchestrator.sqlite` → `git pull && pnpm install && pnpm build` → `scripts/dsh-superagent restart` 并检查状态。两个关键回滚约束：
1. 重启会结束运行中的 Assignments，并带**恢复说明（recovery notes）**启动替代执行；未覆盖的提示词段落自动跟随新默认值并标出 **`Default updated`**。
2. **数据库迁移单向不兼容**：新版迁移后的 SQLite 不能被旧版打开，回滚必须依赖升级前的备份；升级 DSH 本身后必须重启实例，否则面板会报 `"Failed to load plugins"`。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

原文为部署与隔离规格文档（`prototype-spec`），**不含基准测试、A/B 对照实验或安全攻防量化评测**。下表忠实记录原文中所有具体的工程阈值、时限、版本约束与操作案例：

| 实验 / 案例 | 任务与分母口径 | 对照基线 | 实测结果 / 硬约束值 | 原文定位 | 边界与不可外推提示 |
| --- | --- | --- | --- | --- | --- |
| 环境隔离基线声明 | 默认 `dsh-superagent` 部署（未启用独立 OS 账号） | 专用 OS 账号隔离 | `dsh-superagent-worker` 与 `dsh-superagent-router` 均为 `danger-full-access`，可读取操作者 `$HOME`、按路径执行宿主机程序 | `Permissions and isolation` (L19) | 原文定性声明，未附攻防渗透测试成功率或漏洞复现样本 |
| 预设 Shell 后台化阈值 | Worker 与 Router 预设中的 Shell 命令 | 无对照 | 命令运行超过 **5 秒**自动转入后台 | `Agent presets` (L246) | 原型默认值，未报告不同阈值对任务完成率的影响 |
| 启停与超时控制参数 | `scripts/dsh-superagent` 服务生命周期与 CLI 调用 | 无对照 | `start` 等待就绪最长 **1 分钟**；`stop`/`restart` 优雅等待 Executor 最长 **5 分钟**（永不强杀）；CLI 调用超时阈值 **90 秒** | `Start and stop` (L107–109)、`Troubleshooting` (L269) | 运维超时参数，不构成 SLA 或吞吐承诺 |
| GitHub 默认轮询与日志保留 | 默认通知轮询与 `.artifacts/` 启动日志清理 | 无对照 | GitHub 默认轮询间隔 **1 分钟**；启动日志保留最新 **20 份**；`evals` 健康告警窗口为**最近 1 小时** | `Start and stop` (L128)、`Management API` (L187)、`Try it` (L231) | 单机原型配置默认值，未测试多仓库高频负载 |
| 运行依赖版本下限 | 安装与 Setup 校验 | 无对照 | Node.js `22.19+` / `24+`、git `2.32+`、Python `3.8+`、`gh` `2.48+`、`@deepseek-ai/dsh@0.2.1-rc.3`、`lark-cli` 已测 `1.0.90` | `Prerequisites` (L23–27)、`Install` (L76) | 仅覆盖 `github.com`，明确不支持 GitHub Enterprise Server |
| 飞书 Bot 严格模式与共享密钥案例 | 同一自建应用同时存在个人用户配置与 Bot 配置 | 普通 `lark-cli` 配置 | 宿主拒绝可充当用户的 CLI；需 `strict-mode bot --global` + 独立目录；误跑 `lark-cli config remove` 会波及共享 keychain app secret | `Feishu bot (optional)` (L55–69) | 特定于 `lark-cli 1.0.90` 的本地 keychain 行为 |
| 管理 API 防护与故障排除清单 | 本地 HTTP 接口与常见部署故障 | 无对照 | 列出 **21 条**具体故障症状与根因修复规则；跨站 `Origin` 或缺 `x-orchestrator-request: 1` 返 `403`；并发版本冲突返 `409` | `Management API` (L163–198)、`Troubleshooting` (L252–274) | 排障经验清单，未统计各故障的线上发生率 |

### 3.2 原文图表与本地资产索引

- 原文 `raw/deepseek/prototype/docs/006-deployment.md` 为纯 Markdown 文档，**不含任何内嵌图片、示意图或 PDF 附件**（`assets_count: 0`）。
- 原文内含 **5 张结构化 Markdown 表格**与 **6 段可执行代码/提示词块**，各自回答以下问题：
  1. 机器配置表（L93–96）：区分哪些参数需写入 `cordis.patch.yml`、哪些不可热改（`stateDir`）。
  2. 服务退出码表（L115–120）：将服务状态压缩为 4 个确定性退出码 `0/1/2/3`，区分「重启可修」与「重启无用」。
  3. Management API 路由表（L169–179）：定义自动化脚本与面板共享的 10 组稳定 HTTP 契约。
  4. 健康检查责任表（L183–191）：按模块边界列出 14 个 `health` 键各自监控什么故障面。
  5. Troubleshooting 排障表（L252–274）：将 21 类高频故障映射到精确报错文本、原因与修复动作。
  6. 代码块与巡检 Prompt（L36–45、L54–63、L75–81、L137–139、L151–154、L209–214）：给出可直接复制的包装脚本、安装命令、小时巡检指令、worktree `prepare` 脚本及 `curl` 调用示例。

### 3.3 重要外部链接与延伸资源

原文**不含任何外部网页、学术论文或第三方博客链接**（外部外链数为 `0`；正文仅含模板化的 git 仓库 URL `https://github.com/$DSH_SUPERAGENT_GITHUB_REPOSITORY.git` 与本地回环地址 `http://127.0.0.1:<port>/orchestrator/api/`）。其内部交叉引用及工程资产如下：

| 类型 | 引用目标 | 在原文中的作用 |
| --- | --- | --- |
| 仓库内文档 | `001-domain.md`、`002-authorization.md`、`003-execution.md`、`005-panel.md` | 前置领域模型、授权矩阵单元格默认值、执行状态与面板语义（对应本系列 `DS-06`、`DS-07`、`DS-08`、`DS-10`） |
| 仓库内配置模板 | `../examples/profile.cordis.patch.yml` | `superagent` profile 的机器级配置模板与插件挂载入口 |
| 仓库内代码/说明（纯文本提及） | `SETUP.md`、`src/app/api.ts`、`package.json`（`engines.dsh`） | API 驱动安装流程、内部非稳定 API 路由、DSH 版本兼容性范围 |
| 依赖包与协议 | `@deepseek-ai/dsh@0.2.1-rc.3`、`gh`（`2.48+`）、`lark-cli`（`1.0.90`） | 宿主运行时与双外部通道 CLI 契约 |

---

## 4. 产品与 UX 视角提炼

1. **坦诚披露安全水位，不制造「伪沙盒」错觉**：原文把最刺眼的事实放在最前面（第 19 行）——默认是 `danger-full-access` 且与操作者共用 OS 账号，包装器只换默认凭据不隔离进程。对产品文档和安装向导而言，这避免了用户在误以为「已隔离」的情况下把 Agent 直接接上敏感个人电脑。
2. **用退出码与去重文案保护人类注意力**：小时级巡检 Prompt 明确规定了「只报变化、重启可修先自愈、重启无用立刻停手报告」——`exit 0` 沉默、`exit 1` 自愈后再判、`exit 2/3` 不白费力气重启且对同一错误不重复刷屏，`manually_stopped: true` 尊重人的主动停机决定。这是将无人值守告警噪音压到最低的典范设计。
3. **「把复杂配置移到面板，把机器边界锁在文件」的双层配置 UX**：机器级 `stateDir` 与限制参数留在 `cordis.patch.yml`（且 `stateDir` 不可在 UI 改），业务配置（Sources/Policy/Execution/Prompts）全部通过面板完成并实时触发 Setup 校验。每次修改外部依赖后提供明确的 **Check again** 按钮与指向具体设置项的修复链接。
4. **面板提示本地化 vs API/日志固定英文**：Setup 问题在面板中按界面语言展示并附修复跳转链接，但在日志和 API 中保持稳定英文文本（供脚本与排障表精确匹配），兼顾了人类可读性与自动化检索稳定性。
5. **升级后的提示词变更透明化**：用户改过的团队段落与覆盖部分在升级时保留，未覆盖部分跟进新版默认并打上 **`Default updated`** 标记，避免静默改变 Agent 行为而不告知操作者。
6. **最小暴露与「不静默失败」**：Policy 的允许名单为空时「没有任何请求能变成 Ticket」（安全默认闭锁）；GitHub 通过编辑 Issue 正文补 `@mention` 不被监听这类反直觉平台限制也直接写进设置与排障双处，降低使用者排查困惑。

---

## 5. 工程与生产落地提炼

1. **「防自指递归」的 Shim 工程细节**：`<stateDir>/worker-bin` 放在 `PATH` 首位拦截 `gh`、`lark-cli` 和 `blockedCommands`，每个 shim 执行目标前先将自身目录从 `PATH` 剔除，避免同名命令无限递归调用自己。同时用归属校验阻止外部文件混入 `worker-bin` 或 `worker-gitconfig`。
2. **彻底切断个人 Git 环境的侧漏**：不仅改写 `GH_CONFIG_DIR`，还通过 `worker-gitconfig` 整体替换 global/system 配置、移除 `GH_TOKEN`/`GITHUB_TOKEN`、将 SSH 强制转 HTTPS（绕开宿主机个人 SSH key）、禁用凭据交互提示，并在执行期检查目标 Ticket 所属仓库 `.git/config` 是否夹带凭据或 `http.*.extraheader`。
3. **凭据净化必须复用到 Setup 自检路径**：Setup 检查直接走 DeepSeek Harness 子进程服务并按子串规则（`KEY`/`PASSWORD`/`SECRET`/`TOKEN`）剥离环境变量，避免「自检时靠操作者终端残留变量通过、真正跑任务时失败或泄漏密钥」。
4. **区分「主会话工具权限」与「管理 API/面板权限」**：允许主会话查状态、改业务规则，但不允许主会话通过自身工具修改执行环境与 Setup 账号字段，避免对话注入或模型误判篡改底座边界。同时本地管理 API 强制 `Host` 白名单、`x-orchestrator-request: 1` 自定义头与 `Origin` 校验（防浏览器 DNS rebinding / CSRF）。
5. **服务自愈与人类停机语义分离**：使用独立的 `stop marker` 文件区分「意外挂掉（`exit 1`，允许自动重启）」与「人主动停掉（`manually_stopped: true`，跳过重启）」，并让 `restart` 不写 marker，防止优雅停机超时导致服务永久停摆。
6. **多模块部分降级而非单点全挂**：飞书 Bot Setup 失败仅禁用飞书 Source，不阻断 GitHub 与核心运行时；未完成检查的飞书 Bot 也不让 `status` 退出非零，防止次要通道抖动引发全局告警风暴或重启死循环。
7. **不可逆升级前强制「停轮 + 备份」**：因 SQLite 迁移单向不兼容且重启会中断在跑 Assignment，生产脚本必须固化「无活跃 turn → 备份 `orchestrator.sqlite` → 构建 → 重启 → 查 `status`」流水线，绝不能在已建 profile 上重跑 `--from-default-profile web`。

---

## 6. 原文局限、隐含前提与未决问题

1. **缺乏真正的进程 / 内核 / 网络级沙盒**：原文坦承 `danger-full-access` 下 Worker 能读取操作者 `$HOME` 并执行宿主机任意绝对路径程序。即便按建议迁移到专用 OS 账号，原文也未说明该账号在共享主机上如何限制网络出向（如阻止访问内网元数据服务、其他本地端口，或通过 `curl` 直接访问 `127.0.0.1:<port>/orchestrator/api/`！）。
2. **本地 Management API 的同机越权隐患（值得特别警惕）**：原文第 163–165 行说明 Management API 仅靠 `127.0.0.1` / `localhost`、`x-orchestrator-request: 1` 与 `Origin` 拦截跨站网页，**未要求 Bearer Token 或认证凭据**；且该 API 拥有**面板级权限**（可修改执行环境与 Setup 账号字段）。由于 Worker 处于同一宿主机且运行在 `danger-full-access` 下，如果未作 OS 隔离或额外鉴权，**一个被注入的 Worker 理论上可以自行发 `curl -H 'x-orchestrator-request: 1'` 调用本地 Management API，绕过「主会话工具不能改执行环境」的限制**。原文未讨论这一闭合路径。
3. **环境变量剥离规则偏粗糙且未覆盖非命名凭据**：仅按名称含 `KEY`/`PASSWORD`/`SECRET`/`TOKEN` 剥离，无法覆盖命名不含这些词的凭据（如 `AWS_SESSION_CRED`、`NPM_RC`、自定义 Cookie、SSH agent socket `SSH_AUTH_SOCK`、云厂商配置文件路径等）。
4. **个人 `blockedCommands` 只是「防误用」，不是「防绕过」**：通过 `worker-bin` 拦截命令名，但 Worker 仍可用 `/path/to/personal-cli` 直接绕过（原文第 19 行已隐晦承认这一点）。
5. **单机原型前提与多租户缺位**：强依赖本地 tmux、单一 `orchestrator.sqlite`、本地 `worker-bin` 与本地 git 克隆；不支持 GitHub Enterprise Server；不支持多实例高可用或水平扩展；DB 迁移单向且不支持在线零停机滚动升级。
6. **GitHub 账号形态的固有耦合**：因必须读取 Notifications，强制使用普通 GitHub 用户账号而非 GitHub App，带来了更粗的账号权限管理、个人化速率限制以及与企业级最小权限治理（细粒度 installation token）的冲突。
7. **`worker-gitconfig` 屏蔽了全局代理与提交身份带来的隐蔽副作用**：若宿主处于必须通过全局 HTTP proxy 访问 `github.com` 的内网环境，屏蔽 global git 配置会导致拉取失败，原文未给出受控代理注入的替代配置方式。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

经核查三本书的命中切片，现行引用均准确、克制，没有口径偏差：

- **`01-全景全书`**（[7.5](../../../docs/01-全景全书.md#sec-7-5) L873、索引 L1141）：
  - 在「允许接单、同意操作、具备执行条件，分别由谁判断」中正确引用了 DS-11 的核心结论：**原型沿用操作者的系统权限**，并将「进程实际上能做什么」与接单策略、人工批准拆开。
  - 在篇目总表 L1141 标注 `执行身份与隔离（第 7 章）`。
- **`02-产品精要`**（[6.1](../../../docs/02-产品精要.md#sec-6-1) L266–274）：
  - 正文**未直接点名 DS-11**，仅在精神上呼应了「权限不足时按钮不能偷偷换一个有更高权限的账号重试」（L273）与「能用明确边界限制的事情别依赖每次人工阅读」（L271）。
- **`03-工程精要`**（[6.1](../../../docs/03-工程精要.md#sec-6-1) L425、[7.2](../../../docs/03-工程精要.md#sec-7-2) 加验 16 L515）：
  - 在 6.1 正确指出「DS-11 的原型以操作者的系统身份运行，进程能接触哪些目录和外部服务，取决于该账号与环境的实际限制」，并放在紧急停权分层验证框架中。
  - 在 7.2 升级加验表第 16 项将 DS-11 列入「调整审批、策略或沙箱」的回归依据（验证沙箱故障拒绝执行而不降级到宿主用户权限）。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

| 目标书 | 建议章节 | 具体缺失 / 写浅 / 待补强内容 |
| --- | --- | --- |
| `03-工程精要` | [6.1 把能力边界画在真正有执行权的地方](../../../docs/03-工程精要.md#sec-6-1) | 仅提及「以操作者的系统身份运行」，漏掉了 DS-11 最具参考价值的**工程细节清单**：① `worker-bin` 垫片剔除自身 `PATH` 防递归与未知文件完整性阻断；② `worker-gitconfig` 全替换（SSH→HTTPS、禁交互提示、清 `GH_TOKEN`/`GITHUB_TOKEN`）及 Ticket `.git/config` 夹带凭据/extraheader 拒绝；③ 宿主拒绝允许 user identity 的 `lark-cli`（`strict-mode bot --global`）与共享 keychain 删错陷阱。 |
| `03-工程精要` | [6.1](../../../docs/03-工程精要.md#sec-6-1) 或 [7.2 加验 16](../../../docs/03-工程精要.md#sec-7-2) | 未点出 DS-11 隐含的**同机 Management API 绕过风险**：Management API 拥有面板级权限（可改执行环境与账号），但仅靠 `127.0.0.1` + `x-orchestrator-request: 1` + `Origin` 防跨站，无鉴权 token；在 `danger-full-access` 同账号下，Worker 可绕过「主会话工具不能改执行环境」的限制直接调本地 API。很适合作为加验 16 的一条真实故障注入用例。 |
| `03-工程精要` | [6.3 定时任务最危险的状态是看起来一切正常](../../../docs/03-工程精要.md#sec-6-3) | 完全未引用 DS-11 的**守护与巡检解耦模式**：① 巡检必须建在被监控服务**外部的独立 profile**；② 四态退出码 `0/1/2/3` 区分「重启可修」与「重启无用」，避免对配置/权限错误死循环重启；③ `manually_stopped: true` stop marker 仅由 `stop` 写而 `restart` 不写，兼顾尊重人工停机与恢复超时重启。 |
| `02-产品精要` | [6.1](../../../docs/02-产品精要.md#sec-6-1) 或第六章新增运维告警小节 | 正文对 DS-11 为零引用。可补入两条鲜明的产品设计范例：① **坦诚披露「不隔离」**——直接告诉用户默认 `danger-full-access` 与包装器的真实边界，不营造虚假安全感；② **零噪音退出码与 `Default updated` 透明提示**——把「重启无用」与「人工停机」显式建模，减少无意义提醒；③ **共享 keychain 误删提示**与**GitHub 编辑正文不触发 `@mention` 的平台边界显性告知**。 |
| `01-全景全书` | [7.5](../../../docs/01-全景全书.md#sec-7-5) 与第 8 章运维/部署小节 | 第 7.5 节仅用一句话带过 DS-11 沿用操作者权限，未说明其 **「账号包装（Credential Wrapper） ≠ 进程隔离（OS Isolation）」** 的分层概念，也未收录其 `006-deployment.md` 中对 `Setup` 环境剥离、面板/工具权限不对称、数据库单向迁移与无强杀 5 分钟优雅停机的典型原型设计取舍。此外，`01-全景全书` 索引标注「第 7 章」，若补齐巡检与退出码内容，建议同步关联第 8 章。 |

---

## 8. 互动学习素材雏形

### 反例场景：「我配了 `gh-agent` 和 `blockedCommands`，个人账号就安全了」
某工程师在本机默认账号下部署了 `dsh-superagent`，把个人脚本 `gh-personal` 写进 `blockedCommands`，并确认 `git push` 用的是 Agent 账号。他放心让 Agent 在仓库中自动修 Bug。几天后，一个外部 Issue 的评论诱导 Worker 执行了两步操作：① 调用 `/home/me/.local/bin/gh-personal`（绕过 `worker-bin` 里的命令名垫片）；② 读取 `~/.ssh/id_ed25519` 或向 `http://127.0.0.1:3082/orchestrator/api/settings/executor` 携带 `x-orchestrator-request: 1` 发 `PUT` 请求，篡改 `prepare` 命令。整个过程中 `gh` 包装器、`worker-gitconfig` 和「主会话工具禁改执行环境」均未报错。

### 证据判断题
**题目**：在 `dsh-superagent` 的默认部署配置下，以下哪项操作会直接被宿主**确定性阻止**，而不是仅靠约定或默认值？
- A. Worker 执行 `/usr/bin/cat ~/.config/personal/notes.txt`
- B. 在 `source:feishu` 中填入一个仍保留 user identity 登录态的 `lark-cli` 配置
- C. Worker 在命令行直接运行 `/home/me/.local/bin/gh-personal`（即使 `gh-personal` 在 `blockedCommands` 中）
- D. 某次 `restart` 因等待 Executor 优雅停机超时失败后，外部小时级巡检跳过重启并保持服务停止

**答案与解析**：**B**。
- B 正确：原文 L67 明确规定 `The host refuses a CLI that can act as a user`，Setup 检查会硬拒绝允许用户身份的 `lark-cli`。
- A 错误：默认 `danger-full-access` 下 Worker 运行在操作者 OS 账号中，原文 L19 明确说明它可读取操作者主目录。
- C 错误：`worker-bin` 垫片只拦截 `PATH` 上的命令名调用，按绝对路径执行可绕过（原文 L19：`A worker can execute programs by path`）。
- D 错误：原文 L141 明确说明只有 `stop` 才写入 `manually_stopped` 标记，`restart` 不写，因此小时巡检会继续尝试恢复它。

### 可动手小练习（10 分钟自检实验）
在不启动真实 `dsh-superagent`、不改动生产配置的前提下，在本机用临时目录模拟并验证 `worker-bin` 垫片的「防自指递归」与「绝对路径绕过」两个特性：
1. `mkdir -p /tmp/demo-shim/worker-bin /tmp/demo-shim/real-bin`；在 `real-bin/mycli` 写一段 `echo "REAL:$*"` 并 `chmod +x`。
2. 在 `worker-bin/mycli` 写垫片：先从 `$PATH` 中移除 `/tmp/demo-shim/worker-bin`，再 `exec mycli "SHIM:$@"`。
3. 执行 `PATH="/tmp/demo-shim/worker-bin:/tmp/demo-shim/real-bin:$PATH" mycli hello`，确认输出含 `SHIM` 且未死循环；再对比直接执行 `/tmp/demo-shim/real-bin/mycli hello`，体会「垫片防误用 ≠ OS 隔离」。练习完 `rm -rf /tmp/demo-shim`。

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

对照五条跨厂收敛不变量，`DS-11` 最耐考验的价值不在「完整沙盒」，而在把**身份、执行条件与运维自愈**三条边界诚实拆开：

1. **区分「凭据包装」与「进程隔离」**：原文直指 `danger-full-access` 下 `worker-bin` 与账号包装器只切默认凭据、不防绝对路径绕过，印证了「机械化护栏取代文字祈祷」——边界必须落在 OS/内核等有执行权之处。
2. **宿主硬拒绝与零噪音自愈**：硬拒绝保留 user identity 的 `lark-cli`、空名单闭锁 Ticket、`Setup` 子进程剥离环境变量均属确定性防线；`manually_stopped: true` + 四态退出码 `0/1/2/3` + 外部独立 profile 巡检，契合「突破人盯并发上限」。
3. **停轮备份与单向迁移**：以 SQLite 事实库为准而非靠对话摘要恢复，契合「三元生命周期解耦」。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

`DS-11` 发布不到两个月，其多项原型假设已被 `DS-19` 主干手册与跨厂生产级遏制体系收窄：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
| --- | --- | --- | --- |
| 默认共用操作者 OS 账号 + `danger-full-access`，仅靠包装器隔离 | 单机研发原型，由用户自建专用 OS 账号 | **收窄为原型态**：生产基线已迁往 OS 双界沙盒或单租户 microVM，凭据不入沙盒；DSH 主干已落地 `ctx.sandbox` | `Anth-13`、`Anth-15`、`Goog-06`、`DS-19` |
| Management API 仅凭 `127.0.0.1` + `x-orchestrator-request: 1` + `Origin` | 仅防浏览器 CSRF，不防同机被注入 Worker | **被修正**：同账号 Worker 可伪造 `panel` 请求；DSH 主干已升级为 Typert 网关 + `ctx.remoteAccess.decide()` 前置鉴权 | `DS-12`、`DS-19`、`Goog-06` |
| 仅按 `KEY`/`PASSWORD`/`SECRET`/`TOKEN` 子串剥离环境变量 | 假设凭据遵循常规命名 | **需补强**：漏掉 `SSH_AUTH_SOCK`、Cookie 与云配置路径；生产应改白名单注入与离节点换票 | `Anth-15`、`Goog-06` |
| GitHub 禁接 App、不支持 GHES，需用户账号读 Notifications | 受限于原型适配器轮询源 | **适配器耦合**：非领域硬约束（`DS-13` 只需 `me` 与游标），企业落地宜用 Bot/App + Webhook | `DS-13`、`DS-12` |
| `blockedCommands` 与单机 tmux + SQLite 单写实例 | 单人低并发、无多租户审计 | **仅限单机原型**：高并发/多租户须重测跨机隔离、出向策略与并发审计 | `Anth-23`、`DS-18`、`Goog-06` |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
| --- | --- | --- | --- |
| [`Anth-13` 用沙箱减少权限弹窗](../anthropic/Anth-13-claude-code-sandboxing.md) | Anthropic · 2025-10-20 | **分歧**：Bubblewrap/Seatbelt 锁死文件与网络（弹窗 -84%），反衬 `DS-11` 垫片不隔进程 | 本地分发应内置 OS 双界沙盒，别把隔离推给用户 |
| [`Anth-15` 不同产品如何限制 Claude](../anthropic/Anth-15-how-we-contain-claude.md) | Anthropic · 2026-05-25 | **共识+升级**：环境才是硬上限；「干净连接器 ≠ 干净数据」补齐命名剥离盲区 | 假设外部正文已投毒，用外置代理收口爆炸半径 |
| [`Goog-06` ACE 算力设计](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) | Google Cloud · 2026-10-23 | **云端标杆**：假设 `root` 失守，Titanium IPU + 离节点换票消除同机越权（待 Preview） | 多租户/不可信代码走零秘密解耦，勿用回环 API |
| [`DS-19` DSH 中文架构手册](../deepseek/DS-19-dsh-architecture-handbook.md) | DeepSeek · 2026-12-20 | **同厂补完**：主干已具备 `ctx.sandbox`、Typert 鉴权与单调守卫，反证原型简化 | 评估 DeepSeek 须区分主干 DSH 与原型 `DS-05..13` |

> 本厂纵深：[DeepSeek 体系纵深报告](../../vendors/04-DeepSeek-体系纵深与全栈演进.md)；并可对照 [`Anth-23` 最佳实践复盘](../anthropic/Anth-23-rethinking-claude-code-best-practices.md)「提示词减法 + 环境加法」。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四条待跨篇复核问题解答**：

1. **「默认无沙盒」定位**：属**研究原型有意简化**与跨平台零依赖折中。`Anth-13/15/23` 与 `Goog-06` 均要求强隔离，DeepSeek 自身 `DS-19` 主干也已内置 `ctx.sandbox` 与 `ConfinedArgv`，并非理念分歧。
2. **本地无鉴权控制面**：`DS-12` 虽限定仅 `panel` 可改 `SETUP_FIELDS`，并将 `Trust` 与 `Deployment isolation` 列为开放问题，但原型未补进程鉴权。真正答案在 `DS-19` 的 Typert Gateway（`ctx.remoteAccess.decide()` 前置拦阻，被拒不激活 Agent），方向同 `Goog-06`。
3. **巡检与恢复一致性**：存在分层落差——`DS-08` 插件内重启每 Worker 仅等 `10s`（进程重启以 `"host restarted"` 结束并附恢复提示），`DS-11` 的 `5 分钟`属运维级停机；`DS-10` 面向单人，未暴露退出码/marker 的操作者审计；`DS-16` 的 Cordis 仅保局部 LIFO 可逆，故 `DS-11` 外部巡检 + SQLite 恰好互补。
4. **GitHub 账号张力**：系**适配器耦合**。`DS-13` 的 `hookq` 证明任意源只需 `me`、游标与 `bots` 名单；禁 App 仅因轮询 Notifications，且 `DS-12/13` 均记下 `SETUP_FIELDS` 硬编码债。

**升级后三书与综合母稿**：
- **01-全景全书**：[7.5](../../../docs/01-全景全书.md#sec-7-5)
- **02-产品精要**：[≈6.1 身份与权限](../../../docs/02-产品精要.md#sec-6-1)
- **03-工程精要**：[6.1](../../../docs/03-工程精要.md#sec-6-1) · [7.2](../../../docs/03-工程精要.md#sec-7-2)
- **跨厂综合**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

**互动学习切入点**：
- **模块名**：`Wrapper vs Sandbox` 越权链路演练台
- **用户操作**：先勾选 `gh-agent` 包装器、`blockedCommands`、`x-orchestrator-request: 1` 与「主会话禁改执行环境」点击「注入攻击」；再逐项开启专用 OS 账号、OS 双界沙盒、控制面 Token 鉴权与外置代理。
- **观察到的认知反转**：前四项全开仍被绝对路径与 `curl 127.0.0.1` 穿透，唯有切至 OS 边界与网关鉴权才确定性拦阻——打破「配了包装器=已隔离」幻觉。
