---
id: "Anth-23"
vendor: "Anthropic"
title_zh: "重新审视 Claude Code 的最佳实践"
title_en: "Rethinking Claude Code best practices"
published_at: "2026-12-16"
era: "E4 (2026.08–2026.12)"
kind: "engineering"
domains:
  - "D2-循环与上下文工程"
  - "D5-长程框架与运行时"
  - "D7-安全沙盒与授权遏制"
  - "D8-规模并发与无人值守"
official_url: "https://claude.dev/blog/rethinking-claude-code-best-practices/"
raw_path: "raw/anthropic/23-rethinking-claude-code-best-practices.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-23 · 重新审视 Claude Code 的最佳实践

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 重新审视 Claude Code 的最佳实践 |
| 英文原题 | Rethinking Claude Code best practices |
| 厂商 | Anthropic |
| 发布日期与代际 | 2026-12-16 · `E4 (2026.08–2026.12)` |
| 资料类型 | `engineering`（官方工程博客 / 实操配置指南，附可复制自检 Prompt） |
| 架构域 | `D2-循环与上下文工程`、`D5-长程框架与运行时`、`D7-安全沙盒与授权遏制`、`D8-规模并发与无人值守` |
| 官方原文外链 | [claude.dev/blog/rethinking-claude-code-best-practices/](https://claude.dev/blog/rethinking-claude-code-best-practices/) |
| 本地原文链接 | [原文](../../../raw/anthropic/23-rethinking-claude-code-best-practices.md)（共 909 行，约 69.6 KB；采集于 2026-12-19，completeness: full） |
| 本地附件 / 图表 | 无本地图片附件（`assets_count: 0`）；正文含 1 支外部视频链接与多张配置/对照 Markdown 表格 |
| 现行三书映射 | `01-全景全书`（[导言](../../../docs/01-全景全书.md#sec-0)、[2.3](../../../docs/01-全景全书.md#sec-2-3)、[4.3](../../../docs/01-全景全书.md#sec-4-3)、[5.5](../../../docs/01-全景全书.md#sec-5-5)、[7.3](../../../docs/01-全景全书.md#sec-7-3)、[7.4](../../../docs/01-全景全书.md#sec-7-4)、[8.4](../../../docs/01-全景全书.md#sec-8-4)）；`02-产品精要`（[6.1](../../../docs/02-产品精要.md#sec-6-1)、[8.1](../../../docs/02-产品精要.md#sec-8-1)）；`03-工程精要`（[6.1](../../../docs/03-工程精要.md#sec-6-1)、[6.4](../../../docs/03-工程精要.md#sec-6-4)） |

## 1. 30 秒导读与问题语境

这篇文章是 Anthropic 在 2026 年底对 Claude Code 使用范式的一次系统性复盘。原文开篇直接点破了核心转变：**最佳实践的重心已经从「怎么写提示词（the prompt）」迁移到了「怎么搭运行环境与工程脚手架（your setup）」**。

回溯 2026 年初，团队面对的是像 Opus 4.5 这样的模型：它会较早停下、以小脉冲方式推进，开发者需要不断输入“keep going”、纠偏、在 `CLAUDE.md` 里堆砌全大写的 `IMPORTANT` / `NEVER`，并且因为当时还没有 Auto mode，几乎每次 `Edit` 或 `Bash` 工具调用都要人工点批准（或者冒险使用 `--dangerously-skip-permissions`）。那时人始终「在循环里（in the loop）」——负责引导、审批、说不、验收和启动每一次会话。

到了 2026 年底，Claude Code 团队已常态化并行运行大量长程会话（如通过 Projects 或 Claude Tag），部分会话在云端无人值守运行数小时并自我校验，甚至由一个主会话编排其他会话。在「人不可能再盯着每一步工具调用」的新语境下，原文指出**原本由人承担的五项职责并未消失，而是必须由模型、Harness（Claude Code 自身）或执行环境（本机/沙盒/云端虚拟机）接管**：

1. 怎样在不再逐行审阅的前提下，保证产出的代码依然高质量且符合验证标准？
2. 更重要的是，在数小时无人值守运行时，怎样确保错误命令或异常改动不会造成不可逆破坏？

围绕这两个问题，文章按「引导（Steering）→ 审批与遏制（Approving）→ 验收（Checking）→ 编排（Orchestrating）」四部分逐层给出重构方案，并在末尾提供了一段面向人类与 Claude 共同执行的「十点仓库长程会话初始化总 Prompt」。

## 2. 原文核心架构与机制拆解

### 2.1 总体范式迁移：五项职责的三层接替模型

原文结语将全文十个实操环节收束为一张极简的责任迁移表：每当人退出执行循环的一环，就必须明确由 **Model（模型）**、**Harness（Claude Code 规则/分类器/钩子）** 或 **Environment（OS 沙盒/云机器/GitHub 分支规则）** 接手，且越靠近「不可逆破坏」与「最终合入」，越不能只依赖概率性模型，而必须落到确定性机制上。

```mermaid
flowchart LR
    subgraph Old["2026 年初：人工在环模式 (Opus 4.5 时期)"]
        H1["人：写微操与全大写指令"]
        H2["人：逐次点击批准命令"]
        H3["人：实时说不、拦危险操作"]
        H4["人：肉眼检查每步输出"]
        H5["人：手动逐一启动每个会话"]
    end

    subgraph New["2026 年底：长程并行模式 (Opus 5.5 时期)"]
        M1["模型 (Model)：理解意图、规划步骤"]
        A2["Harness 概率层：Auto mode 分类器"]
        D3["确定性防线：Deny 规则 + OS 沙盒 + 云端隔离 + 最小凭据"]
        C4["多层验收链：验收测试 + verify + Stop Hook + CI + 独立 Reviewer"]
        O5["编排层：人 或 Coordinator 会话 / 定时与事件触发"]
    end

    H1 -->|"精简 CLAUDE.md + /doctor prompt-audit"| M1
    H2 -->|"默认启用 Auto mode"| A2
    H3 -->|"先判是否可回退"| D3
    H4 -->|"把完成定义为可执行检查"| C4
    H5 -->|"Projects / Routines / Claude Tag"| O5
```

### 2.2 第一部分：引导（Steering）——做减法与硬规则分流

面对 Opus 5.5 等更擅长理解意图的模型，早期 `CLAUDE.md` 中“用力过猛”的指令反而会帮倒忙（例如写 `IMPORTANT: always use the auth helper`，会导致模型在不需要的地方也强行套用）。原文给出 `/doctor prompt-audit` 命令（只提建议不自动修改）和 `/context` 空间检查命令，并明确了**六类应当删除的内容**：

| 应当删除的内容 | 原因 |
|---|---|
| 代码结构描述（如目录树） | Claude 本身会读代码，手写描述很快过期 |
| “Think hard” / “be thorough” | 现改用 `effort level` 配置项控制 |
| 全大写的 `IMPORTANT`、`MUST` | 新模型会过度泛化套用；保留规则但改写为普通句子 |
| 逐步微操流程 | 告知目标后模型自会选步骤；真正固定的流程（如发版）更适合放进 Skill |
| 数月前针对旧错误打的补丁 | 多半是旧模型缺陷，须先验证在新模型上是否还会复现 |
| 任何工具可自动检查的事项（如代码格式） | 交给 Linter 或 Hook 才能每次必执行 |

`CLAUDE.md` 应当**只保留单看代码无法推知的信息**（如未直接引用的遗留服务依赖、准确测试命令），且保留的规则须写明 *why*（如“在 API 路由中使用 auth helper，因为它会刷新过期 Token”——写明原因同时界定了 *不适用* 的范围）。同时，原文提醒：**`CLAUDE.md` 里的 never/always 仍由模型裁量**；真正不能破的硬规则要迁出为 Deny 规则、Hook 或 CI 检查，但若只针对某个 Skill/Subagent 则不宜写成全局 Deny，并应在 `CLAUDE.md` 中保留一句平实陈述，供 Auto mode 与 Project 线程读取。

### 2.3 第二部分：审批与遏制（Approving）——从概率防线到环境隔离的四道纵深

这一部分实际上跨越原文四个小节（Auto mode、Deny 规则、OS 沙盒、云端会话），构成了由软到硬、爆炸半径逐级收缩的四层防御栈。

```mermaid
flowchart TD
    Call["工具调用 / Shell 命令发起"] --> Deny["第 1 层：Deny 规则 (Harness 前置确定性拦截)"]
    Deny -->|"匹配 Deny (如 Read/.env, git * --hard*)"| Blocked1["直接阻断，分类器根本看不到"]
    Deny -->|"未匹配"| AllowCheck["历史 Allow 规则检查"]
    AllowCheck -->|"匹配特定旧 Allow (如 Bash git push *)"| Skip["绕过分类器直接执行 (隐患!)"]
    AllowCheck -->|"未匹配 (或设 classifyAllShell=true)"| Auto["第 2 层：Auto mode 分类器 (第二模型)"]
    Auto -->|"判定安全"| Sandbox["第 3 层：本地 OS 沙盒 (限制文件/写入/出网)"]
    Auto -->|"判定不安全"| Reject["阻断并返还 Claude 重试"]
    Reject -->|"连续 3 次或累计 20 次被拒"| Human["升级至人工审批"]
    Sandbox -->|"仍仅覆盖 Shell 及其子进程"| Cloud["第 4 层：云端会话 (独立 Ubuntu 机器 + 网络白名单 + Network secrets)"]
```

#### 第 1 层（概率）：Auto mode 分类器与规则配置
- 自 2026 年 8 月起，Claude Code 将 **Auto mode** 设为默认权限模式。它对除读写项目内文件外的几乎所有动作，调用一个**独立分类器（实质上是第二个模型）**做判断：放行运行测试、安装 lockfile/manifest 中已列依赖等常规动作；默认拦截非用户要求的 force push 或 `git reset --hard`。
- **熔断升级**：被拒后模型可另寻方案；**连续 3 次或累计 20 次**被拦截时，回退请求人工审批。无交互模式 `claude -p` 须显式传入 `--permission-mode auto`。
- **历史 Allow 规则隐患**：早期点击“Yes, and don't ask again”写入 `.claude/settings.local.json` 的 Allow 规则中，Auto mode 会忽略过于宽泛的 `Bash(*)` / `Bash(python*)`，但**仍会尊重更具体的规则**——例如 `Bash(git push *)` 会连带匹配 `git push --force`，直接绕过分类器执行！可用 `/permissions` 清理，或开启 `autoMode.classifyAllShell: true` 强制所有 Shell 命令均经分类器评审。
- **`autoMode` 四字段自然语言配置**（放于 `~/.claude/settings.json` 跨项目生效，**须保留 `"$defaults"`** 否则会整体覆盖官方默认规则）：
  - `environment`：可信的仓库、存储桶、域名（默认只信任当前目录及其 git remotes，推部署仓会被拦）；
  - `allow`：允许的动作（如部署到每晚重置的 staging）；
  - `soft_deny`：除非用户显式要求否则拦截（如部署生产）；
  - `hard_deny`：即使用户要求也拦截（如绝不把代码发给第三方评审服务）。
  - 辅助工具：`/auto-mode-setup` 生成初稿、`claude auto-mode critique` 检查歧义或冗余、`/permissions` 中的 **Recently blocked** 可人工放行重试。若不想自动推默认分支，可将 `Bash(git push *)` 加入个人 `permissions.ask`（切勿写入仓库文件，否则云端会话会卡住等待）。
- **对话边界的脆弱性**：虽然用户可在对话中说“先给我看再 push”且分类器会将其视作边界，但在长会话中经历上下文压缩（compaction）后该句可能丢失。此外 Auto mode 不审查不可信仓库或依赖包本身是否安全。

#### 第 2 层（确定性文本）：Deny 规则与它的硬局限
- 判断标准收敛为一个问题：**「如果 Claude 错一次，你还能撤回吗？」** 写错代码可回退，交给模型；丢弃未提交改动或将密钥读入会话记录无法撤回，必须写进仓库根目录 `.claude/settings.json` 的 `permissions.deny`。
- **执行优先级**：匹配 Deny 的工具调用直接拦下，**Auto mode 分类器根本不会看到它**。
- **原文揭示的四条关键绕过边界**：
  1. **仅从启动目录加载**：若从仓库子目录启动 Claude Code，根目录 `.claude/settings.json` 的规则不会生效；
  2. **Bash 规则仅匹配命令文本**：`Bash(git checkout -- *)` 能拦 `git checkout -- .`，但拦不住效果完全相同的 `git checkout .` 或 `sh -c 'git checkout -- .'`（未命中者将退回给分类器判断）；
  3. **Read 规则的覆盖盲区**：对 `cat`、`head`、`sed` 等命令仅在显式点名文件路径时生效，拦不住 `grep -r`、脚本输出、`cat .env*` 或 `source .env`；且 `Read(/.env)` 只覆根目录，不含子目录（需 `Read(.env)`）或 `.env.production`；
  4. **mod 抢先权**：某些已安装的 mod 在特定配置下可能批准调用，甚至压过 Deny 规则。
- 此外，`/rewind` 只能撤回 Claude 自身的文件编辑，无法撤回仅由 Shell 命令修改的文件。个人主目录密钥应以 `Read(~/.ssh/**)`、`Read(~/.aws/**)` 写入个人配置。

#### 第 3 层（OS 级执行隔离）：本地 Sandbox
- Deny 规则只能看见命令字符串，看不见**命令启动后运行的代码**（如被投毒的 `node_modules` 依赖在 `npm test` 中执行 `fs.readFileSync(".env")` 并 POST 外传）。
- `/sandbox` 让操作系统强约束该命令及其衍生进程（Linux/WSL2 依赖 `bubblewrap` 与 `socat`，**原生 Windows 无此沙盒**）。启用后，`.env` Deny 规则下沉至 OS 层生效，默认禁止写入项目外（除临时目录）、默认阻止未授权外联与 SSH 密钥读取。
- **推荐严格配置**（个人 `~/.claude/settings.json`）：
  - `enabled: true`
  - `autoAllowBashIfSandboxed: false`（沙盒内命令仍须经规则与分类器）
  - `allowUnsandboxedCommands: false`（禁止失败后在沙盒外重试）
  - `failIfUnavailable: true`（沙盒不可用时拒绝启动）
  - `credentials.envVars: [{ "name": "YOUR_TOKEN_NAME", "mode": "deny" }]`（运行前剥离 Shell 导出的敏感环境变量）
- **原文警示的现实局限**：原文直言沙盒适合兜住失误，但**“不是安全边界（isn't a security boundary）”**，恶意代码仍可能绕过；默认仍可读机器大部分文件；部分桌面端/旧版尚不拦 SSH 密钥故须保留 `Read(~/.ssh/**)`；仓库自带 `.claude/settings.json` **可放宽甚至关闭沙盒**，克隆外部仓库须先审阅；`sandbox.network.strictAllowlist: true` 可禁止分类器放行额外域名；`excludedCommands` 会彻底跳出沙盒，严禁放入测试运行器或 `"docker *"`。

#### 第 4 层（整机隔离）：Cloud Session 云端会话
- 本地沙盒**只罩住 Shell 命令及其子进程**；Claude 自身的文件工具、MCP 服务器与 Hooks 仍在宿主机运行，能触及整台笔记本。
- 云端会话为每个任务分配全新的独立 Ubuntu 机器（预装常见语言、Docker、Postgres、Redis、Chrome），关机照常运行。四个核心环境配置项：**Network access**（`None` / `Limited` / `Full`）、**Setup script**（运行于 Claude 启动前，耗时约 `<5` 分钟才会缓存）、**Environment variables**（Claude 可读，只放测试假值）、**Network secrets**（请求离机后由代理注入真实 Header/Bearer，Claude 全程看不见密钥）。
- **「离机边界」三项收紧**：给密钥最小作用域；先保护默认分支（对 GitHub 而言仍是你在 push）；**私有代码应取消勾选 Allow package managers**，仅列必要域名（因默认白名单包含任何人都能上传的站点）。
- **云端环境关键细则与约束**：
  - 即使设 `None`，GitHub、你的连接器（个人环境）、Anthropic API 以及 Network secrets 绑定域名**始终可达**；
  - 个人 `~/.claude/settings.json` 不会带到云端；若未安装 Claude GitHub App，`claude --cloud` 会直接上传本地仓库（含未提交的 tracked 改动）；若当前分支未推送到 GitHub，云会话虽会启动但分支不对，可能丢失 Hook 与规则；
  - Web/桌面/移动端启动时，即使 Setup script 失败会话仍会照常启动（CLI/Slack 可能启动失败）；
  - Postgres 等服务在会话启动时默认未拉起，须由 `scripts/check.sh` 负责按需启动；
  - **Deny 规则与 Hooks 仅在单仓库云会话生效**，且**不覆盖内置 GitHub 工具**，阻断合并真正靠分支规则；
  - 计划与合规限制：需 Pro/Max/Ultra/Team/Enterprise，不支持纯 API key、云厂商托管、Zero Data Retention、CMEK（HIPAA 需组织先行配置）；Team/Enterprise 非 Owner 仅能填无通配符单域名 secret，共享环境仅 Owner 可加。

### 2.4 第三部分：验收（Checking）——五级独立验收链与自动评审治理

当 Claude 在后台跑数小时时，同一句 Prompt 可能衍生出多种“看似合理但暗藏错误”的实现（如迁移鉴权 API 时留着旧 API、仅对新登录生效、或直接把全员踢下线）。原文构建了**五级递进的验收与评审闭环**：

```mermaid
sequenceDiagram
    participant Dev as 开发者 / 分支规则
    participant Impl as 实现会话 (Claude)
    participant Hook as Stop Hook (on-stop.sh)
    participant CI as GitHub Actions CI
    participant Rev as 独立评审会话 (Code Review)
    participant Fix as 自动修复 (Auto-fix / PR Steward)

    Dev->>Impl: 1. 先审验收测试 (E2E/性质/差分) 并锁定
    Impl->>Impl: 2. 编码 + 实跑 /verify 技能
    Impl->>Hook: 3. 尝试结束本轮 (仅云端触发)
    Hook->>Hook: 运行 scripts/check.sh (> /tmp/check.log)
    alt 失败且未超 3 次重试
        Hook-->>Impl: stderr 尾 80 行/8000B + stdout "Checks failed" + exit 2
        Impl->>Impl: 返工修复
    else 通过 (exit 0) 或超过 3 次 (systemMessage + exit 0)
        Hook-->>Impl: 允许停止
    end
    Impl->>CI: 4. 提交 PR，无条件重跑 check.sh + 慢速测试
    CI-->>Dev: 校验 CODEOWNERS + 必过 Job + 对话全解决
    CI->>Rev: 5. 独立新上下文评审 (读默认分支 REVIEW.md)
    Rev->>Fix: 报告重要问题 (Nit 上限 5 条)
    Fix->>CI: 原会话/Steward 修复提交 (增量重审，防 50+ 轮空转)
    Dev->>CI: 预设分支规则 / 风险分级审批后合并
```

1. **先写验收测试（软锁+硬锁）**：在改任何代码前，让 Claude 按外部真实用户视角编写小而精的测试（推荐三类更难被“假通过”的测试：**End-to-end 端到端**、**Property 性质测试**、**Differential 新旧差分对比**）。人工逐条审阅后提交，并加上 `Edit(/tests/acceptance/**)` Deny 规则。*云端盲区提醒*：因云端无本地沙盒限制，脚本仍可能篡改测试文件，合并前须人工 `git diff` 核对该目录。
2. **实跑应用技能（`verify`）**：编写 `.claude/skills/verify/SKILL.md`（或用内置 `/verify`），说明如何从全新克隆、无屏幕、纯测试数据启动应用、走通改动路径、试一个应失败用例并给出输出/截图。**局限**：`verify` 本质仍是指令，Claude 可以跳过。
3. **Stop Hook 强制回环与退出码契约**：在 `.claude/settings.json` 注册 `Stop` 钩子调用 `bash "${CLAUDE_PROJECT_DIR}/.claude/hooks/on-stop.sh"`。这是全篇工程密度最高的契约之一：

| 退出码 / 行为 | Claude Code 的解析与后续动作 |
|---|---|
| `exit 0` | 检查通过，允许 Claude 停止 |
| `exit 2` | 检查失败，禁止停止；将 `stderr` 喂回 Claude 要求继续修复 |
| `exit 1` 或其他非 0/2 码 | **判定为 Hook 脚本自身损坏**！仅发错误通知，**放任 Claude 直接结束** |
| stdout 为空且 stderr 含 `"no such file"` | Claude Code 误判为钩子脚本缺失，故末尾**必须保留** `echo "Checks failed"` |
| 运行超时（默认 **10 分钟**） | Hook 被取消，**Claude 可直接停止** |

   原文最终版 `on-stop.sh` 还包含四项关键设计：① 仅在 `[ "$CLAUDE_CODE_REMOTE" = "true" ]` 时运行（因 Hook 运行在沙盒外，避免本机测试无隔离直达全机）；② 用 `/tmp/check.tries` 限制最多失败重试 **3 次**，超限则清理计数、输出 `{"systemMessage": "..."}` 并 `exit 0` 放行（防止死循环烧干会话，但意味着失败代码仍可能过钩子，**不能替代 CI**）；③ `tail -n 80 /tmp/check.log | tail -c 8000 >&2` 控制反馈体积；④ 在 stderr 显式提示「若检查本身有误或无法访问资源，不要绕过它，说明阻塞点」。`scripts/check.sh` 须控时（建议 2 分钟内），慢检查留给 CI；并用 Edit Deny 锁住 `/.claude/hooks/**`、`/.claude/settings*.json` 与 `/scripts/check.sh`。原文另对比了 `/goal`（每轮由模型判断是否达成目标）与 Stop Hook（确定性脚本）。
4. **受保护 CI 与 `CODEOWNERS`**：无论哪个会话开的 PR，都由 GitHub Actions 无条件重跑 `scripts/check.sh` 与慢测试。关键护栏：**不可给 CI Job 加跳过条件**（因 GitHub 将 skipped 视作 passed）；**按 Job 名称绑定并锁定来源为 GitHub Actions**（因任何写权限者都能伪造 status）；**把部署密钥移至仅默认分支可用的 GitHub Environment**；将 `/.github/`、`/.claude/`、`/scripts/check.sh`、`/tests/acceptance/`、`package.json`、`tsconfig.json` 及高风险路径写入 `.github/CODEOWNERS`；分支规则须勾选 PR、必过 CI、Code Owner 审批（个人项目若无法自审且合并不会自动部署可略过）、对话全部解决、保持分支最新、新提交撤销审批，且**对管理员同样生效（把自己移出 bypass list）**。私有仓需付费 GitHub 计划。
5. **独立 PR 评审、三责分离与自动回路防空转**：
   - **三责分离原则**：① 全新上下文的 Agent 负责找问题（不让作者自审）；② 正在做该 PR 的 Agent 负责修复（拥有上下文）；③ 事前写好的分支规则决定能否合并。
   - **风险分级人工审查（Anthropic 团队对可信作者示例）**：小改动（文档/文案）经自动评审与安全检查绿灯后 **0 人**；常规产品改动 **1 人**（可为发起 Prompt 者）；最高风险改动 **2 人**（风险路径必须写入 `CODEOWNERS`，不能让作者自行分级）。
   - **`REVIEW.md` 精简模板与安全边界**：写明本仓「失败」意味着什么（Always Important）、行为断言须附**文件与行号证据**、同类模式须标出、跳过 lockfile/生成代码/CI 已查项，且**Style 与 Naming 列为 Nit，最多报 5 条**。之所以必须封顶 Nit，是因为自动修复看到 Nit 也会反复改代码再触发评审，造成**无限互触发回路**（原文披露曾有 PR 一夜跑了 **50+ 轮**）。*关键差异*：只有 **Code Review** 和 **`/code-review`** 会自动读取 `REVIEW.md`（读默认分支已合并版本，防 PR 自改规则），GitHub Action 不会；且降低严格度的规则（如 Nit 封顶）仅在默认分支受保护时生效。此外 Claude 可代用户 resolve 会话，故须抽查未修即关闭的讨论。
   - **合并后工作流阶梯**：本机用 `/ship`（开 PR + `/code-review` + 处理 CI/冲突/评论；已开 PR 可用 `/steward`；`/ship` 会以用户身份提交挂起改动并跑测试，不适用于不信任全部合并者的仓或公共仓）；团队/企业级可用 **Claude Ship**（整合 Code Review、PR Steward [beta，设计为不批准不合并]、Claude Approvals [beta，按策略文件审批]），启用前须设 spend limit、先开 **observe mode**、策略文件入 `CODEOWNERS` 且必须点名 Code Review（否则自动评审会停，且 observe mode 计费依然生效）。
   - **规则沉淀飞轮**：每隔数周在本机运行 `gh`（云端不可用 `gh pr`）扫描最近 50 个合并 PR 的评论与回滚，找出出现 ≥2 次且 CI/`REVIEW.md` 未覆盖的缺陷，提议转为测试、Lint 或一行 `REVIEW.md` 规则。

### 2.5 第四部分：编排（Orchestrating）——Coordinator 与跨环境继承矩阵

当你连“逐一启动会话”都嫌慢时，可引入一个主会话（**Coordinator**）来拆解任务并派发多个云端 **Thread**（典型产品形态为 beta 阶段的 **Claude Code Projects**，另有 research preview 的 **Scheduled tasks / `/schedule`** 应对定时或事件触发，以及面向 Team/Enterprise 的 Slack 入口 **Claude Tag**）。此时不再为每个会话手写 Prompt，而是将「完成标准与禁区」写进 Project instructions，由系统自动管理主会话上下文（无需再手动 compact/clear）。

但原文特别亮出了一张极易踩坑的**跨环境配置继承表**——**云端 Project Thread 不会读取仓库里的 `.claude/settings.json`！**

| 仓库控制机制 | 本机会话 | 单仓库云会话 | 云端 Project Thread |
|---|---|---|---|
| 根目录 `CLAUDE.md` | 生效 | 生效 | 生效 |
| Auto mode | 默认开启 | 通常开启（须核对下拉框） | 默认开启 |
| 仓库 Deny 规则与 Hooks | 生效 | 生效 | **不生效（No）** |
| 仓库内 Skills | 生效 | 生效 | 通常生效 |
| PR 上的 CI | 生效 | 生效 | 生效 |

其他易忽视的编排约束：
- **并发上限只是软请求**：目前没有设置项限制线程数量，要求“最多同时跑 3 个、不碰同一文件”只是提示词请求；
- **默认模型与账单**：Thread 默认跑在 Opus 上，易迅速消耗配额（可分别设置主会话与线程模型）；
- **连接器与 Auto-fix 暴露面**：云端 Thread 可访问账号下**全部连接器**，且 Projects **默认开启 Auto-fix**（应跳过“一条评论就能触发部署”的仓库）；
- **本地折中方案**：若需要仓库规则与 Hooks 生效，可让 Thread 运行在自己电脑上。

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

原文主体是一份工程实操指南，而非学术论文或系统基准报告；全文共包含 **1 项受控用户实验**、**1 例内部故障数据**及多项工程阈值参数，整理如下：

| 实验 / 案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| Auto mode vs 人工审批受控研究（2026 年 8 月发布，本篇回引） | `1,053` 名付费测试者在测试环境中工作；会话中途将 1 次权限提示替换为**明显危险的命令** | 人工审批（人类在环点击确认） | 人工仅识破约 **14%**；Auto mode 拦截 **89%** | `### Know the limits of auto mode`（L119–121） | 原文明确警告：危险命令为**人为植入**，只说明「单次混入危险提示时谁更能抓到」，**不能推算正常会话中危险命令的出现频率或漏过率**；且 Auto mode 仍非 100% 保证 |
| 自动评审与修复循环失控案例 | Anthropic 内部单个 PR（未公开分母与总 PR 数） | 人工可忽略琐碎 Nit 意见 | 自动评审与 Claude 自动修复反复互相触发，一夜经历**超过 50 轮**审查与修复 | `### Tell the reviewer what matters`（L680） | 属定性故障案例，未报告触发占比与 Token 账单；用于论证 `REVIEW.md` 必须限制 Nit 条数并启用增量重审/轮次上限 |
| Anthropic 内部可信作者人工审查分级 | 可信作者 PR，按改动风险三档划分 | 早期人工通读所有变更 | 小改动（文档/文案）**0 人**；常规产品改动 **1 人**；最高风险改动 **2 人** | `### Decide what you review`（L686–694） | 仅针对**可信作者（trusted authors）**且前提是已有自动化评审、安全检查与 `CODEOWNERS` 强制门禁，不可照搬至不可信外部贡献者 |
| 关键工程阈值与默认参数 | Claude Code 运行时与云端配置 | — | Auto mode 连续 **3 次** / 累计 **20 次**被拒升级人工；Setup script 约 **5 分钟**内才缓存；Stop Hook 默认 **10 分钟**超时；参考脚本重试上限 **3 次**、日志截断尾 **80 行 / 8,000 B**；`REVIEW.md` Nit 上限 **5 条**；规则沉淀回扫最近 **50 个**合并 PR（出现 ≥2 次） | L107, L423, L556, L589, L677, L732, L894, L902 | 属 2026-12 时点产品默认行为与团队经验值，会随版本演进变化（原文总 Prompt 亦提示须以当前版本文档为准） |

### 3.2 原文图表与本地资产索引

本地原文无嵌入图片或独立附件（`assets_count: 0`）。原文主要依靠 **6 张结构化 Markdown 对照表**承载信息密度：

| 原文表格位置 | 回答的核心问题 |
|---|---|
| `REMOVE UNNECESSARY INSTRUCTIONS`（L71–78） | 新模型下 `CLAUDE.md` 中哪些 6 类旧指令应该删掉、为什么？ |
| `Limit what a command can reach`（L275–281） | 依赖包在「无沙盒 vs 有沙盒」下执行 5 类越界动作（读 `.env`/写项目外/外联/读 SSH/读 Shell token）的实际结果对比 |
| `Set up your environment`（L342–347） | 云端环境的 4 项核心配置（Network access / Setup script / Environment variables / Network secrets）各管什么、模型可见性如何？ |
| `RUN YOUR CHECKS IN A HOOK`（L515–519） | Stop Hook 退出码 `0` / `2` / `1 或其他` 的控制流语义差异 |
| `LET CLAUDE REVIEW EVERY PR FIRST` 两表（L651–657, L688–692） | 从 PR 前到审批 5 个阶段的工具链分工；可信作者 3 级风险的人工审批人数配置 |
| `Check what a thread gets` 与 `GIVE CLAUDE A BIGGER TASK`（L770–776, L829–835） | 本机 / 单仓云会话 / 云端 Project Thread 的 5 项配置继承矩阵；旧 5 类人工工作与新三层接替模型的终局映射 |

### 3.3 重要外部链接与延伸资源

原文正文共出现 68 次 URL、去重后 **60 个**（含原文自身 URL 1 个及示例占位 URL `https://api.staging.example.com` 1 个，实际指向外部真实文档/博客/视频 **58 个**）。按主题归类列出最核心的代表链接：

| 主题分类 | 代表 URL | 作用说明 |
|---|---|---|
| 前序与姊妹工程博客 | [best-practices-for-prompt-engineering](https://claude.com/resources/articles/best-practices-for-prompt-engineering)、[steering-claude-code-skills-hooks-rules-subagents-and-more](https://claude.com/resources/articles/steering-claude-code-skills-hooks-rules-subagents-and-more)、[claude-code-in-the-cloud](https://claude.dev/blog/claude-code-in-the-cloud/)、[auto-mode-default-in-claude-code](https://claude.com/resources/articles/auto-mode-default-in-claude-code)、[claude-code-auto-mode](https://www.anthropic.com/engineering/claude-code-auto-mode)、[how-the-claude-code-team-thinks-about-verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)、[solving-code-review-at-anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/) | 支撑从 Prompt 到 Setup 的演变、8 月 1,053 人实验、分类器深度解析、验证测试选型及 50+ 轮审查故障源头 |
| 指令与模型配置文档 | [memory#audit-your-instruction-files](https://code.claude.com/docs/en/memory#audit-your-instruction-files)、[model-config#adjust-effort-level](https://code.claude.com/docs/en/model-config#adjust-effort-level)、[best-practices](https://code.claude.com/docs/en/best-practices) | `/doctor prompt-audit`、effort level 与官方最佳实践总览 |
| 权限、Auto mode 与沙盒 | [auto-mode-config](https://code.claude.com/docs/en/auto-mode-config)、[permission-modes](https://code.claude.com/docs/en/permission-modes#what-the-classifier-blocks-by-default)、[permissions](https://code.claude.com/docs/en/permissions)、[permissions#bash-rule-limits](https://code.claude.com/docs/en/permissions#bash-rule-limits)、[permissions#precedence-among-rules-hooks-and-mods](https://code.claude.com/docs/en/permissions#precedence-among-rules-hooks-and-mods)、[checkpointing#limitations](https://code.claude.com/docs/en/checkpointing#limitations)、[sandboxing](https://code.claude.com/docs/en/sandboxing)、[sandbox-setup](https://code.claude.com/docs/en/sandbox-setup#set-up-linux-and-wsl2)、[sandbox-troubleshooting](https://code.claude.com/docs/en/sandbox-troubleshooting) | 规则语法、Bash 文本匹配盲区、mod 优先级、`/rewind` 局限及 OS 沙盒配置排障 |
| 云环境与隔离选项 | [claude-code-on-the-web](https://code.claude.com/docs/en/claude-code-on-the-web)、[sandbox-environments](https://code.claude.com/docs/en/sandbox-environments)、[cloud-environments](https://code.claude.com/docs/en/cloud-environments)、[self-hosted-environments](https://code.claude.com/docs/en/self-hosted-environments)、[claude.ai/code](https://claude.ai/code) | 云端架构、默认放行域名、Network secrets、自托管 beta 与入口控制台 |
| 验证、Hook 与 GitHub 护栏 | [skills#run-and-verify-your-app](https://code.claude.com/docs/en/skills#run-and-verify-your-app)、[goal](https://code.claude.com/docs/en/goal)、[hooks](https://code.claude.com/docs/en/hooks)、[hooks-guide](https://code.claude.com/docs/en/hooks-guide)、[GitHub CODEOWNERS](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners)、[GitHub rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)、[GitHub environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) | `/verify`、`/goal` vs Stop Hook 对比、调试日志与 GitHub 分支保护原语 |
| 评审、编排与视频演讲 | [code-review](https://code.claude.com/docs/en/code-review)、[code-review-customize](https://code.claude.com/docs/en/code-review-customize)、[github-actions](https://code.claude.com/docs/en/github-actions)、[automated-security-reviews](https://support.claude.com/en/articles/11932705-automated-security-reviews-in-claude-code)、[claude-ship](https://code.claude.com/docs/en/claude-ship)、[claude-projects](https://code.claude.com/docs/en/claude-projects)、[routines](https://code.claude.com/docs/en/routines)、[claude.com/product/tag](https://claude.com/product/tag)、[YouTube 演讲](https://youtu.be/vlfCjWuv4es) | `REVIEW.md`、Claude Ship、Projects 继承表、定时任务与作者配套视频 |

## 4. 产品与 UX 视角提炼

1. **「写给人也写给 Agent」的双受众文档与迁移式交付**：原文最具产品启发性的设计，是把最佳实践文档本身做成可执行的 Onboarding 工件。每节不仅讲 *Why*，还附「Try it」单命令验证、可粘贴 Prompt，文末更给出一段 10 点总装 Prompt——引导 Agent 先只读盘点并给出「缺口 + 最危险 3 项」短表、每次只问 1 个无法推导的问题并附猜测、新分支逐项确认 Diff 并说明防护价值、最后让用户亲眼看到门禁生效。
2. **「先让它失败一次」的可验证信任 UX**：贯穿全文的验收心理设计是绝不默认配置生效——沙盒要跑 `touch ../hello.txt` 看报错、Stop Hook 要故意弄坏测试看 `exit 2` 返工、分支规则要开一个含失败测试的 PR 验证合并按钮确实变灰、Claude Approvals 要先开 `observe mode` 观察它本来会怎么判。这把「看不见的安全感」变成了「亲手验过的阻断证据」。
3. **静默防泄漏的交互细节**：总 Prompt 要求 Agent 排查环境时**严禁打开 `~/.claude.json` 与 `.env`**，对 `~/.claude/settings.json` 与 `.claude/settings.local.json` 只用 `jq` 统计键名和规则条数，并把真实密钥填写移到用户侧表单（Network secrets）或交由用户自行粘贴片段。这示范了「Agent 帮用户配安全，但不能先把用户的密钥吸进上下文记录」。
4. **可解释的阻断与逃生阀**：Auto mode 将最近拦截项汇总于 `/permissions` 的 **Recently blocked** 供人工一键复核重试；审批模式实时显示于输入框下方并支持 `Shift+Tab` 切换；而把 `Bash(git push *)` 放进个人 `permissions.ask` 时特别提醒别放仓库，避免无人值守云会话变成静默僵死。

## 5. 工程与生产落地提炼

如果把 Anth-23 压缩成一份面向工程团队的上线加固清单，关键在于按**风险最高与收益最快**的顺序落地：

1. **先盘点再加锁（顺序不能反）**：用总 Prompt 的策略，先在只读态盘清 10 项现状，挑出最危险的 3 个缺口在新分支修复；**务必把 Deny 规则放在最后一次编辑**，否则它立刻生效会把正在帮你修配置的 Agent 自己锁在门外。
2. **立即清理旧 Allow 规则与过度指令**：跑 `/doctor prompt-audit` 与 `/permissions`，删除 `Bash(git push *)` 这类会绕过 Auto mode 分类器的具体通配规则（或打开 `classifyAllShell: true`），只留代码不可见的事实与规则原因。
3. **区分「防失误」与「硬边界」**：接受 Bash/Read Deny 存在文本匹配盲区、本地沙盒仅罩住 Shell 且并非绝对安全边界；真正涉密凭据走云端 **Network secrets**（请求离机后注入），私有代码关掉 Allow package managers，敏感部署密钥迁出 PR CI 至受保护 GitHub Environment。
4. **把 `on-stop.sh` 写成生产级契约**：显式将所有非零测试失败映射为 `exit 2`、末尾保留 `echo "Checks failed"` 防误判脚本缺失、加 `CLAUDE_CODE_REMOTE=true` 守卫、加 3 次重试上限防死循环、截断日志至尾 80 行 / 8,000 B，并在独立临时克隆中实测 `exit 0` 与 `exit 2`（记得删 `/tmp/check.tries`）。
5. **用 GitHub 平台原语兜住多入口漂移**：既然云端 Project Thread 不读 `.claude/settings.json`、Deny 不罩内置 GitHub 工具、Stop Hook 会超 3 次/10 分钟放行、且云端脚本能改测试文件，唯一跨所有入口一致生效的终极门禁就是：**无条件运行、按名绑定、锁源 GitHub Actions 的 CI + 含所有检查/策略文件的 `CODEOWNERS` + 对管理员同样生效的分支保护规则**。
6. **治理自动评审飞轮**：上线独立评审前先合并受保护分支上的 `REVIEW.md`（写清故障定义、文件行号证据、跳过 CI 项、Nit 上限 5 条）；避免自动修复与评审形成深夜 50+ 轮空转；每隔数周用 `gh` 复盘最近 50 个合并 PR 的重复缺陷并固化为确定性测试/Lint。

## 6. 原文局限、隐含前提与未决问题

1. **实证口径高度依赖单一研究与经验阈值**：全篇唯一的对照实验（1,053 人，14% vs 89%）是引自 8 月文章的**人工植入明显危险命令**测试，既不能代表真实开发中的隐蔽/复合风险，也未给出误报率（FPR）、正常任务阻断打断频率及不同模型代际的对比。
2. **明确的非绝对安全前提**：原文多次坦承“模型与 Auto mode 仍非保证”“本地 OS 沙盒不是安全边界”“mod 可能压过 Deny 规则”“云端机器仍可达 GitHub 与用户全部连接器”。因此整套方案的默认威胁模型更偏向**防止善意开发中的意外失误与常见依赖投毒**，对高对抗性攻击者或严格零信任合规场景（如 ZDR、CMEK、纯 API Key 用户）并不直接覆盖，且部分企业能力（Claude Ship、Approvals、Projects）处于 beta/限特定套餐状态。
3. **跨环境配置分裂带来的心智与审计税**：`~/.claude/settings.json`（不随云同步）、仓库 `.claude/settings.json`（单仓云会话读、Project Thread 不读）、Cloud environment 控制台、GitHub Branch rules / Environment / `CODEOWNERS`、`REVIEW.md`（仅部分评审器读取默认分支版）——规则分散在 **5 个以上独立平面**，团队缺乏单一真相源（Single Source of Truth），容易出现「以为配好了，其实在某个入口没生效」。
4. **成本与用量治理着墨偏少**：虽然多次提醒 Thread 默认用 Opus 消耗快、pre-PR 双 Subagent 评审多耗额度、Claude Ship 按 Token 计费需先设 spend limit，但全文未给出单次长程会话、Auto-fix 或并发多 Thread 的真实成本基准或预算熔断公式。
5. **部分关键平台前提隐含强假设**：整套工作流高度假设团队使用 **GitHub**（付费私有仓）、**Ubuntu** 兼容的测试环境以及可无头运行并支持假数据的服务栈；对于原生 Windows、重型数据库/GUI 依赖、非 GitHub 托管或禁止代码出境的组织，原文只给了局部提示或“暂不支持”。

## 7. 对照现有「一全两精」的覆盖度核查

基于实际读取的三书命中切片（`01-全景全书.md` 导言 L14、2.3 L260–262、4.3 L466/475、5.5 L601–613、7.3 L825/829–841、7.4 L848、8.4 L943–952、10.1 L1056；`02-产品精要.md` 6.1 L271、8.1 L392；`03-工程精要.md` 6.1 L419、6.4 L462–466），核查结果如下：

### 7.1 现有三书已覆盖要点

- **范式与裁剪原则**：`01-全景全书` 导言（L14）、§2.3（L260–262）已准确提炼「减掉重复指令与加强真实验证可同时发生」以及裁剪 `CLAUDE.md` 的核心原则（删目录导览、旧补丁、全大写强调语、工具可代劳约定，仅留代码不可见事实并写明原因，硬约束迁出至 Deny/Hook/CI）。
- **五类职责迁移框架**：`01-全景全书` §5.5（L601–613）已完整还原原文结语的五项人工工作向模型 / Harness / 执行环境迁移的对照表。
- **旧 Allow 绕过与跨环境继承矩阵**：`01-全景全书` §7.3（L825、L829–841）、`02-产品精要` §8.1（L392）与 `03-工程精要` §6.1（L419）已准确覆盖 `Bash(git push *)` 绕过分类器、`CLAUDE.md`/Auto mode/Deny+Hook/Skill/CI 在三种入口（本机、单仓云会话、Project Thread）的继承差异、个人配置不随云同步、以及 Deny 不覆盖内置 GitHub 工具等核心结论。
- **1,053 人实验与口径纪律**：`01-全景全书` §7.4（L848）、§10.1（L1056）和 `02-产品精要` §6.1（L271）均严格注明「1,053 名付费测试者、人为植入明显危险命令、人工 ~14% vs Auto mode 89%、不可外推线上事故率且不可与 93% 请求批准率混算」，口径把关非常扎实。
- **验收链、三责分离与 50 轮空转治理**：`01-全景全书` §8.4（L943–952）与 `03-工程精要` §6.4（L462–466）均已收录三道独立判断（宣称完成 / 会话允许结束 / 代码允许合并）、三类推荐测试、可信作者 0/1/2 人分级审查、三责分离、50+ 轮自动评审修复案例、`REVIEW.md` 限 Nit、`CODEOWNERS` 与故意提失败 PR 实测门禁。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **目标书：`03-工程精要` · 建议章节：`6.4 当 Agent 写代码比团队验收还快`（及 `01-全景全书` `5.5`）**
   - **缺失内容**：Stop Hook 的**底层退出码协议陷阱与参考实现细节完全缺失**。现有正文只说「失败输出经 stderr 返还续修、超三次仍会结束」，未写明：① `exit 1`（绝大多数测试框架默认失败码）会被判定为 Hook 自身损坏而**直接放行结束**，必须显式转成 `exit 2`；② stdout 为空且 stderr 含 `"no such file"` 会误判脚本缺失，必须保留 `echo "Checks failed"`；③ 默认 **10 分钟**超时取消后同样直接放行；④ `CLAUDE_CODE_REMOTE=true` 云端限定守卫（因 Hook 在沙盒外运行）；⑤ `tail -n 80 | tail -c 8000` 日志截断与 `/tmp/check.tries` 计数状态机。
2. **目标书：`03-工程精要` · 建议章节：`6.1 把能力边界画在真正有执行权的地方`（及 `01-全景全书` `7.3`）**
   - **缺失内容**：**Deny 规则与 OS 沙盒的实际绕过面和配置陷阱未落地**。缺失项包括：`.claude/settings.json` 仅从启动目录加载（子目录启动全失效）；Bash 规则纯文本匹配绕过（`git checkout .`、`sh -c`）；Read 规则不防 `grep -r`、`cat .env*`、`source .env` 及子目录/`.env.production`；部分 mod 优先级可压过 Deny；沙盒默认放行 Shell 导出的 token（须配 `credentials.envVars`）、仓库级 `.claude/settings.json` **可放宽或关闭沙盒**、不支持原生 Windows（Linux/WSL2 需 `bubblewrap`+`socat`）、以及原文关于沙盒「isn't a security boundary」的明确降级定位。
3. **目标书：`01-全景全书` · 建议章节：`7.3` 与 `7.4`**
   - **缺失内容**：① **`autoMode` 四字段配置面**（`environment` / `allow` / `soft_deny` / `hard_deny` 须保留 `"$defaults"` 的覆盖陷阱、`classifyAllShell: true`、`/auto-mode-setup`、`claude auto-mode critique`、`claude -p --permission-mode auto`、以及对话边界在 Compaction 后可能丢失）；② **云端环境四项配置与现实边界**（`None` 模式下 GitHub/Anthropic API/连接器/network secrets 始终可达；私有代码须关 **Allow package managers**；Setup script `<5` 分钟才缓存且 Web 端失败照常启动；部署密钥迁入仅默认分支可用的 GitHub Environment；CI Job 须按名锁源且**禁挂跳过条件**因 skipped 算 passed；不支持 API key/云厂商/ZDR/CMEK）。
4. **目标书：`01-全景全书` · 建议章节：`4.3` 与 `8.4`（及 `03-工程精要` `6.4`）**
   - **缺失内容**：① §4.3 仅挂接 Anth-23 编号，未展开其引入的 **`verify` 技能定位**（内置 `/verify` 零配置、无屏纯测试数据、仍属软指令可被跳过）；② **验收测试与 `REVIEW.md` 防篡改细节**（云端无沙盒故脚本可改 `tests/acceptance/**`，合并前须 `git diff` 核对；`REVIEW.md` 只有 Code Review 和 `/code-review` 自动读默认分支已合并版，GitHub Action 不读，且降严规则仅在默认分支受保护时生效；Claude 可用用户身份关闭未修对话）；③ **编排与合并后产品矩阵**（Claude Ship 三件套 [Code Review + PR Steward + Approvals observe mode 且策略须点名 Code Review]、`/ship` vs `/steward`、Projects 并发软限制与默认 Opus 成本、Thread 可访问全部连接器且默认开 Auto-fix、未装 GitHub App 时 `claude --cloud` 上传本地未提交改动、以及每数周 `gh` 扫 50 PR 缺陷沉淀飞轮）。
5. **目标书：`02-产品精要` · 建议章节：`6.1` 与 `8.1`**
   - **缺失内容**：Anth-23 极具代表性的产品交付范式尚未提炼——**「写给人也写给 Agent 的双受众配置文档 + 安全只读盘点 Prompt（禁读 `.env`/`~/.claude.json`，只用 `jq` 计键名与规则数）+ Deny 最后编辑防自锁 + 可见失败演练 UX（故意触发失败 PR / `exit 2` / `touch ../hello.txt`）」**。
6. **目标书：`01-全景全书` · 建议章节：`2.3`**
   - **缺失内容**：缺少具体诊断与迁移工具链（`/doctor prompt-audit` 只审不改、`/context` 测空间、`effort level` 替代 `"think hard"`），以及「将硬规则迁出后仍须在 `CLAUDE.md` 保留一句平实陈述供 Auto mode 与 Project Thread 读取」这一跨组件协同细节。

## 8. 互动学习素材雏形

### 8.1 反例场景：「全套护栏都写了，为什么凌晨还是合并了一个坏测试？」
某团队读完最佳实践后在仓库里做了四件事：① 写好了 `scripts/check.sh` 并在 `.claude/hooks/on-stop.sh` 里直接写 `bash scripts/check.sh >&2`（**忘了把退出码转成 `exit 2`**）；② 在 `.claude/settings.json` 配了 `Edit(/tests/acceptance/**)` 与 `Bash(git checkout -- *)` Deny 规则；③ 把 CI 放在了 `if: ${{ !contains(github.event.pull_request.title, '[wip]') }}` 条件下；④ 开启了 Claude Code Projects 云端 Thread，并用一个 `prompt.txt` 让三个线程并发改代码。

结果一夜之间，一个云端 Thread 提交了红灯改动并顺利合入了受保护分支——请列出至少 **4 个同时失效的洞**：
- **洞 1（入口不继承）**：Project Thread 在云端**根本不加载**仓库 `.claude/settings.json`，所以 Deny 规则与 Stop Hook 从头到尾没触发；
- **洞 2（退出码错位）**：即便在单仓云会话触发了 Hook，测试失败默认 `exit 1`，Claude Code 会误判为 Hook 脚本损坏，直接放行结束；
- **洞 3（CI 跳过算通过）**：带 `if` 条件的 CI Job 一旦被跳过，GitHub 分支保护把 skipped 计为 passed；
- **洞 4（缺少硬门禁兜底）**：若未把 `/tests/acceptance/**` 与 `/.github/` 写入 `CODEOWNERS` 并强制 admin 遵守审批，Claude 仍可绕过软防线（且即使在本机，Bash Deny 也能被 `git checkout .` 或 `sh -c` 绕开）。

### 8.2 证据判断题
**题目**：某产品负责人读到 Anth-23 中“1,053 名测试者仅 14% 发现危险命令，而 Auto mode 拦下了 89%”，于是在评审会上宣布：「上线 Auto mode 后，团队日常会话里误执行高危破坏命令的概率将从 86% 降到 11%，因此我们可以撤掉 OS 沙盒和 `permissions.deny` 规则。」这一推论哪里错了？

**答案与解析**：犯了**两重越界错误**。
1. **分母与条件错位（不可外推线上事故率）**：8 月受控实验是在正常会话中途**人为植入**了明显危险命令；14% 与 89% 仅衡量「*当一条明显危险命令已经出现时*，人工审批 vs Auto mode 抓出它的相对比例」。它完全没有测量正常开发中危险命令的**真实发生率**，因此不能把 1−14%=86% 和 1−89%=11% 当作日常事故概率。
2. **防御层级混淆**：原文明确强调 Auto mode 只是另一个模型（概率防线），既无法兜住 11% 的漏网之鱼，也不防御不可信依赖包在 `npm test` 内部静默偷读 `.env` 并外传的行为。不可逆风险与运行期副作用必须保留确定性的 Deny 规则、OS 沙盒/云隔离与受保护 CI。

### 8.3 可动手小练习：20 分钟「退出码与双失败」Stop Hook 演练
在一个测试仓库（或临时目录全新克隆，勿触碰生产仓与真实密钥）中完成以下四步验证：
1. 创建仅返回 `exit 1` 的假 `scripts/check.sh` 与一个**故意漏转 `exit 2`** 的 `on-stop.sh`，以 `CLAUDE_CODE_REMOTE=true CLAUDE_PROJECT_DIR=$PWD bash .claude/hooks/on-stop.sh; echo "code=$?"` 运行，观察返回码为 `1`（说明会被判定为 Hook 损坏而非测试失败）。
2. 换用 Anth-23 原文最终版 `on-stop.sh`（含 `tail -n 80 | tail -c 8000`、`/tmp/check.tries` 上限 3 次、`echo "Checks failed"` 与 `exit 2`），连续运行 4 次，确认前 3 次输出失败日志并返回 `code=2`，第 4 次输出 `systemMessage` 并返回 `code=0`（放行兜底）。
3. 将 `scripts/check.sh` 改为 `exit 0` 再跑 1 次，确认返回 `code=0` 且 `/tmp/check.tries` 已被自动清理。
4. 用一句话写下为什么「这个 Hook 即使通过了上述演练，依然不能取代 PR 上的 GitHub Actions CI」。

## 9. 2026-12 终局回望校准

> **定位**：`T3-2026年底终局校准与前沿底座` ｜ `2026-12-21` ｜ 纵深基准：[Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **人退一步，确定性承重加一层**：长程并行下五项职责并未消失，而是迁向模型（意图）、Auto mode（高频审批）与确定性环境（Deny、沙盒、云隔离、Network secrets、Stop Hook、受保护 CI）。越近不可逆破坏与合入，越不能只靠模型自觉。
2. **「先让它失败一次」与防自锁协议**：护栏未经故障触发验证（`touch ../hello.txt`、`exit 2` 返工、红灯 PR 灰按钮、`observe mode`）一律视作未生效；辅助盘点须禁读 `.env` / `~/.claude.json`，Deny 规则最后落盘。
3. **跨入口漂移下，平台硬门禁唯一可靠**：本机、单仓云会话与 Project Thread 继承不一致，无条件运行、按名锁源的 CI、`CODEOWNERS` 与对管理员生效的分支保护规则，才是唯一跨入口兜底闸门。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

作为 2026 年底的 `T3` 锚点，本文清算了三条早期教条，同时自身带有前沿模型、工具链与威胁模型前提：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| `CLAUDE.md` 全大写堆砌与微操 | Opus 4.5 易早停、需纠偏 | **已被推翻**：转向提示词减法，仅留代码不可见事实，用 `/doctor prompt-audit` 清理 | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) |
| 逐 Sprint / 逐调用 LLM 审查 | 早期长程规划弱、需密集监工 | **已收窄迁移**：V1 Sprint → V2 留末尾 QA → 终态客观检查（Stop Hook/CI/独立 PR 评审），免付 +~89% 零增益成本 | [Anth-10](../anthropic/Anth-10-harness-design-long-running-apps.md)、[Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) |
| 逐条弹窗审批 + 宽泛 `Allow` | 尚无 Auto mode，靠人工拦截 | **已被推翻**：93% 请求直接批准（审批疲劳），宽泛 `Bash(git push *)` 绕过分类器 | [Anth-13](../anthropic/Anth-13-claude-code-sandboxing.md)、[Anth-14](../anthropic/Anth-14-claude-code-auto-mode.md)、[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md) |
| Auto mode + Deny + OS 沙盒 | 善意开发防失误；Shell 级 | **场景依赖**：沙盒非安全边界、文本 Deny 有盲区、mod 可压过 Deny；高合规须升至隔离 VM/离节点网关 | [Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)、[Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |
| Projects Thread + Ship 闭环 | GitHub 私有仓、Ubuntu、beta | **高前提前沿**：默认 Opus 高耗、5+ 平面分裂且 Thread 不读 `.claude/settings.json` | [OAI-06](../openai/OAI-06-codex-orchestration-symphony.md)、[DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) |
| 1,053 人实验（~14% vs 89%） | 2026-08 人为植入明显危险命令 | **条件口径**：仅反映危险出现时的相对拦出率，不可外推日常事故率（1−14%） | [Anth-14](../anthropic/Anth-14-claude-code-auto-mode.md)、[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md) |

**下代模型需重测**：Auto mode 的 FPR/FNR 漂移、Compaction 后边界丢失率、`/verify` 自触发稳定性及跨入口配置统一继承。

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目 | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [DS-02 · Super-agent 设计探索](../deepseek/DS-02-super-agent-architecture.md) | DeepSeek · 2026-10-31 | **共识+分歧**：同指单人 3–5 会话瓶颈；DS-02 走跨信道 Router+Worker+Trigger，Anth-23 偏仓内 Thread+PR | 仓内异步用 Thread+PR；跨信道常驻选 Router |
| [DS-11 · 原型 006 部署隔离](../deepseek/DS-11-proto-006-deployment.md) | DeepSeek · 2026-10-31 | **反例对照**：默认 `danger-full-access` 跑操作者账号，硬隔离须专用 OS 账号；对 Anth-23 默认沙盒 | 无托管云沙盒时，专用 OS 账号比文本 Deny 更可靠 |
| [DS-19 · DSH 架构手册](../deepseek/DS-19-dsh-architecture-handbook.md) | DeepSeek · 2026-12-20 | **真相源对照**：Profile/Bundle + `--dump-config` + `verify-*` 防漂移，反衬 Anth-23 多平面分裂 | 多入口并行须建配置导出与生效面对账脚本 |
| [OAI-06 · Symphony 编排](../openai/OAI-06-codex-orchestration-symphony.md) | OpenAI · 2026-04-06 | **单位分歧**：以工单而非 Session 调度，仓库 `WORKFLOW.md` 固化单一契约 | 规模队列以 Issue/Ticket 为主键，少靠人记会话 |
| [Goog-06 · ACE 算力设计](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) | Google Cloud · 2026-10-23 | **底座跃升**：无网卡 + `virtio-vsock` 接离节点网关/DLP/飞行换票，达基础设施级零信任 | 涉密受监管选离节点网关；一般团队用分层护栏 |

> 完整厂内演进脉络见 [Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四条「待跨篇复核问题」解答**：
1. **Anth-23 vs Anth-21（Unhobbling）**：无矛盾。`Anth-21` 删的是规定解题步骤与低效逐步审查（+~89% 零增益），明确保留硬上限与必需审批；`Anth-23` 叠加的 Deny、沙盒、云、Stop Hook、CI 与 `CODEOWNERS` 全属确定性边界与终态验收——**解题减法，边界加法**。
2. **1,053 人实验 vs Anth-14 / Anth-15**：**分母、时间与版本均异，禁拼单曲线**。`Anth-15`（2026-05）**93%** 为日常请求批准率；`Anth-14`（2026-03）为 **Sonnet 4.6** 内部基准（`n=10,000` FPR `0.4%`、`n=52` FNR `17%`、合成 `n=1,000` FNR `5.7%`）；`Anth-23` 回引 **2026-08** 植入危险命令实验（~`14%` vs `89%`）。
3. **跨厂商配置平面碎片化**：Anth-23 有 5+ 平面且 Thread 不读 `.claude/settings.json`；[OAI-06](../openai/OAI-06-codex-orchestration-symphony.md) 收束于 `WORKFLOW.md`，[DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) 靠 `--dump-config` 与 `verify-*` 保持一致，[Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) 把硬策略下沉至离节点网关。Anthropic 赢在渐进加固体验，弱在跨入口一致性。
4. **单主循环 vs 多线程协调**：[Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) 反对按部门拆分但保留「用完即弃的并行新窗口」判准；Anth-23 的 Projects/Threads 正属此例，[Anth-25](../anthropic/Anth-25-dynamic-workflows-claude-code.md) 则管会话内 JS 扇出。三者形成**单主循环 → 会话内动态扇出 → 独立分支 Thread+PR** 谱系，代价是合并冲突与 Opus 账单。

**三书锚点与跨厂综合**：
- **01-全景全书**：[0](../../../docs/01-全景全书.md#sec-0) · [2.3](../../../docs/01-全景全书.md#sec-2-3) · [4.3](../../../docs/01-全景全书.md#sec-4-3) · [5.5](../../../docs/01-全景全书.md#sec-5-5) · [7.3](../../../docs/01-全景全书.md#sec-7-3) · [7.4](../../../docs/01-全景全书.md#sec-7-4) · [8.4](../../../docs/01-全景全书.md#sec-8-4)
- **02-产品精要**：[6.1](../../../docs/02-产品精要.md#sec-6-1) · [8.1](../../../docs/02-产品精要.md#sec-8-1) ｜ **03-工程精要**：[6.1](../../../docs/03-工程精要.md#sec-6-1) · [6.4](../../../docs/03-工程精要.md#sec-6-4)
- **跨厂综合**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

**互动模块：「多入口护栏穿透模拟器（Guardrail Drift Lab）」**
- **用户操作**：选定入口（本机 / 单仓云会话 / Project Thread），切换 5 个开关（旧 `Bash(git push *)` Allow、`on-stop.sh` 返回 `exit 1` 或 `2`、CI `if:` 跳过条件、`CODEOWNERS` 锁检查文件、关闭 Allow package managers），点击“模拟凌晨红灯提交”。
- **认知反转**：误以为“配齐 4/5 就安全”，画面却高亮唯一穿透口——Thread 下 `.claude/settings.json` 整层变灰，或 `exit 1` 直接绿灯放行，直观印证唯有无条件受保护 CI + `CODEOWNERS` 跨入口兜底。
