---
id: "Anth-13"
vendor: "Anthropic"
title_zh: "用沙箱减少 Claude Code 的权限弹窗"
title_en: "Beyond permission prompts: making Claude Code more secure and autonomous"
published_at: "2025-10-20"
era: "E2 (2025.09–2026.01)"
kind: "engineering"
domains:
  - "D7-安全沙盒与授权遏制"
  - "D4-工具与技能接口"
  - "D5-长程框架与运行时"
  - "D9-效率与注意力经济学"
official_url: "https://www.anthropic.com/research/claude-code-sandboxing"
raw_path: "raw/anthropic/13-claude-code-sandboxing.md"
assets_count: 3
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-13 · 用沙箱减少 Claude Code 的权限弹窗

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 用沙箱减少 Claude Code 的权限弹窗 |
| 英文原题 | Beyond permission prompts: making Claude Code more secure and autonomous |
| 厂商与作者 | Anthropic；撰写：David Dworken、Oliver Weller-Davies；贡献者：Meaghan Choi、Catherine Wu、Molly Vorwerck、Alex Isken、Kier Bradwell、Kevin Garcia |
| 发布日期与代际 | 2025-10-20 · `E2 (2025.09–2026.01)` |
| 资料类型 | `engineering`（产品与安全工程发布博文 / 研究预览说明） |
| 架构域 | `D7-安全沙盒与授权遏制`、`D4-工具与技能接口`、`D5-长程框架与运行时`、`D9-效率与注意力经济学` |
| 官方原文外链 | [anthropic.com/research/claude-code-sandboxing](https://www.anthropic.com/research/claude-code-sandboxing) |
| 本地原文链接 | [原文](../../../raw/anthropic/13-claude-code-sandboxing.md)（共 111 行，已完整核读；归档 `via` 为 X 转引，正文取自官网） |
| 本地附件/图表 | [13-00.webp](../../../raw/anthropic/assets/13-00.webp)（封面概念图）、[13-01.webp](../../../raw/anthropic/assets/13-01.webp)（本地沙盒架构图）、[13-02.webp](../../../raw/anthropic/assets/13-02.webp)（云端 Git 代理架构图） |
| 现行三书映射 | [01-全景全书 7.2](../../../docs/01-全景全书.md#sec-7-2)、[01-全景全书 7.6](../../../docs/01-全景全书.md#sec-7-6)；[02-产品精要 6.1](../../../docs/02-产品精要.md#sec-6-1)；[03-工程精要 6.1](../../../docs/03-工程精要.md#sec-6-1) |

## 1. 30 秒导读与问题语境

- **一句话核心论点**：仅靠逐条权限弹窗无法同时兼顾开发效率与安全性——频繁确认会诱发「审批疲劳（approval fatigue）」，反而降低安全水平；Claude Code 通过操作系统级原语与外置受控代理**同时建立文件系统隔离与网络隔离**，在边界内放行常规操作、将敏感凭据彻底留在沙盒之外，从而在内部使用中安全地将权限弹窗减少 **84%**。
- **问题语境**：在 Claude Code 中，模型需要浏览代码库、修改多个文件并运行命令来测试与调试。赋予如此高的本地权限会带来显著风险，尤其是**提示词注入（prompt injection）**场景。此前 Claude Code 采用**默认只读的权限模型**：除了 `echo`、`cat` 等已知安全命令被自动放行外，绝大多数修改和命令执行都需要用户显式点击「approve」。
- **双向困局**：不断点击确认不仅拖慢开发循环，还会造成**审批疲劳（approval fatigue）**——用户开始不仔细阅读弹窗内容就直接放行，让开发过程变得*更不安全*。
- **本文交付的两项核心特性**（均于 2025-10-20 同期发布）：
  1. **Sandboxed bash tool（沙盒化 Bash 工具）**：面向本地开发机的研究预览测试版（通过 `/sandbox` 启用），基于 Linux `bubblewrap` 与 macOS Seatbelt 构建，无容器启停开销；同时以 [sandbox-runtime](https://github.com/anthropic-experimental/sandbox-runtime) 形式开源，可用于隔离任意进程、Agent 与 MCP Server。
  2. **Claude Code on the web（云端 Claude Code）**：在云端隔离沙盒（原图 `13-02.webp` 标注为 `GVisor Sandbox`）中运行每个会话，敏感凭据（git 凭据与签名密钥）永不进入沙盒内部，所有 Git 交互通过自定义 `Git proxy` 与 scoped `JWT` 透明校验并代签/代推。
- **读者定位**：正在构建本地编程 Agent、MCP 运行时或云端代码执行环境的产品经理、安全工程师与平台架构师。

## 2. 原文核心架构与机制拆解

### 2.1 双边界不可分割原理（Core Principle）

原文在 `## Sandboxing: a safer and more autonomous approach` 明确提出：沙盒通过**操作系统级特性**划定预先定义的边界，让模型在边界内自由运行而不必逐条请求许可；且**有效沙盒必须同时具备文件系统隔离与网络隔离，缺一不可**：

| 隔离边界 | 核心约束 | 若缺失的失效后果（按原文） |
|---|---|---|
| **文件系统隔离（Filesystem isolation）** | 限制 Claude 只能访问或修改指定目录（本地默认允许读写当前工作目录，阻止修改目录外任何文件，并支持配置放行或禁止的具体路径） | 若缺乏文件隔离，被攻破的 Agent 可以修改敏感系统文件，**或轻易逃逸沙盒并重新获得网络访问权**（"easily escape the sandbox and gain network access"） |
| **网络隔离（Network isolation）** | 限制 Claude 只能连接经批准的服务器，防止信息外泄或下载恶意软件（本地强制经由连接外部代理的 Unix domain socket 出网） | 若缺乏网络隔离，被攻破的 Agent **可以外泄 SSH 密钥等敏感文件**（"exfiltrate sensitive files like SSH keys"） |

这两条约束合在一起，才使「即使发生成功的提示词注入，也被完全限制在边界内、无法影响用户整体安全（既偷不走 SSH 密钥，也无法向攻击者服务器回传/phone home）」成立。

### 2.2 特性一：本地沙盒化 Bash 工具与代理数据面

正文与架构图 [13-01.webp](../../../raw/anthropic/assets/13-01.webp) 共同刻画了本地沙盒的完整执行链路。需要特别指出：**正文只概括了 OS 原语、Unix domain socket 与外部代理，而 `13-01.webp` 进一步揭示了双 `Socat` 桥接、`SOCKS proxy` / `HTTP proxy` 双协议分流及 `Log listener` 错误回传等具体工程组件。**

```mermaid
flowchart LR
    subgraph UserLane["User (用户端)"]
        U["User"]
        ErrUI["Failures shown to user"]
        Ask1["Ask user for permission (unknown:80)"]
        Ask2["Ask user for permission (unknown:443)"]
    end

    subgraph CC["Claude code (宿主进程)"]
        BashCall["Bash (python foo.py)"]
        LogL["Log listener"]
        SocksP["SOCKS proxy"]
        HttpP["HTTP proxy"]
        AllowS["Allow (allowed:443)"]
        DenyH["Deny X (denied:443)"]
    end

    subgraph SB["Sandbox (bubblewrap / Seatbelt)"]
        Cmd["bash -c 'python foo.py'"]
        SocatIn["Socat (sandbox side)"]
    end

    WriteBad["Write ~/.bad_file -> Deny X"]
    DirectNet["HTTPS denied:443 -> Deny X"]
    WriteOk["Write ./README.md -> Allow"]
    UDS["Domain socket (Unix domain socket)"]
    SocatOut["Socat (host bridge)"]

    U --> BashCall --> Cmd
    Cmd --> WriteBad
    Cmd --> DirectNet
    Cmd --> WriteOk
    Cmd -->|"Network call"| SocatIn
    SocatIn -.->|"Errors streamed"| LogL --> ErrUI
    SocatIn --> UDS --> SocatOut
    SocatOut -->|"UDP/SSH/etc"| SocksP
    SocatOut -->|"HTTP(s)"| HttpP
    SocksP --> AllowS
    SocksP -->|"unknown:80"| Ask1
    HttpP --> DenyH
    HttpP -->|"unknown:443"| Ask2
```

按正文与 `13-01.webp` 逐项拆解其契约与边界：

1. **OS 级强制覆盖子进程**：底层采用 [Linux bubblewrap](https://github.com/containers/bubblewrap) 与 macOS Seatbelt（正文写作 `MacOS seatbelt`）。限制在 OS 层施加，因此不仅约束 Claude Code 的直接操作，还自动覆盖被该命令**拉起的任何脚本、程序或子进程（scripts, programs, or subprocesses）**，且无需承担启动和管理容器的开销。
2. **文件边界（默认工作目录契约）**：允许读写当前工作目录（`./README.md` 图中示为 `Allow`），阻止修改目录外的任何文件（`~/.bad_file` 图中示为 `Deny X`）；允许或禁止的路径均可配置。
   - **忠实原文的细节提示**：正文第 65 行对文件隔离的表述是 *"allowing read and write access to the current working directory, but blocking the modification of any files outside of it"*（阻断**修改**工作目录外文件），并未在正文中宣称默认禁止*读取*工作目录外的所有文件；不过正文第 53、74 行同时以 SSH 密钥外泄为例解释为何需要双隔离。完整读取规则需查阅外链技术文档，本文本身未展开。
3. **网络边界（Unix Domain Socket + 双 `Socat` + 双协议代理）**：
   - 沙盒内进程被切断直接外网连接（图 `13-01.webp` 以 `HTTPS denied:443 -> Deny X` 示意直连阻断），唯一出网通道是连接沙盒外代理服务器的 **Unix domain socket**。
   - 图 `13-01.webp` 展示了沙盒内外两侧各运行一个 **`Socat`**，中间通过 **`Domain socket`** 转发。
   - 宿主侧 `Socat` 按流量类型拆给 `Claude code` 进程侧的两个代理：
     - **`SOCKS proxy`**：承接 `UDP/SSH/etc` 等非 HTTP 协议流量。图中给出两个分支示例：`allowed:443` → `Allow`、`unknown:80` → `Ask user for permission`。
     - **`HTTP proxy`**：承接 `HTTP(s)` 流量。图中给出两个分支示例：`denied:443` → `Deny X`、`unknown:443` → `Ask user for permission`。
   - **可定制代理规则**：正文强调，除内置的域名白名单/黑名单与新域名用户确认外，还支持**自定义代理（customizing this proxy）以对出站流量施加任意规则**。
4. **失败可见性与审批回落**：
   - 若 Claude 尝试访问沙盒外资源，用户会立即收到通知并可决定是否放行（对应图中的 `Ask user for permission` 分支）。
   - 图 `13-01.webp` 还专门画出了从沙盒内 `Socat` 指向 `Claude code` 内 **`Log listener`** 的虚线（`Errors streamed`），最终流向用户侧 **`Failures shown to user`**，保证被沙盒静默拦下的失败不会变成黑盒。
5. **通用化与开源边界**：正文明确指出这套 `sandbox runtime` 不局限于 Claude Code 的 Bash 工具，也可用于隔离**任意进程、Agent 与 MCP Server**，并以研究预览开源仓库 [anthropic-experimental/sandbox-runtime](https://github.com/anthropic-experimental/sandbox-runtime) 发布。

### 2.3 特性二：Claude Code on the web 的凭据外置与 Git 代理

本地沙盒面向用户开发机，而云端产品 [Claude Code on the web](https://docs.claude.com/en/docs/claude-code/claude-code-on-the-web)（入口 `claude.com/code`）为每个会话分配独立的云端隔离沙盒，让 Claude 可以在其中安全地拥有「对其服务器的完整访问权（full access to its server）」。核心安全不变量是：**git 凭据、签名密钥等敏感凭据永不进入沙盒与 Claude Code 共存**。

正文与架构图 [13-02.webp](../../../raw/anthropic/assets/13-02.webp) 揭示了具体的三段式交互：

```mermaid
sequenceDiagram
    participant CC as "Claude Code (GVisor Sandbox)"
    participant Proxy as "Git proxy (Trusted Outside)"
    participant GH as "Github.com"

    Note over CC: "Edits or creates files inside session sandbox"
    CC->>CC: "git add. (Auto-allowed inside sandbox)"
    CC->>Proxy: "git commit -m '...' -> Sign this commit (auth=JWT)"
    Note over Proxy: "1. Validate JWT auth"
    CC->>Proxy: "git push -> Push to github.com/foo/bar (auth=JWT)"
    Note over Proxy: "1. Validate JWT auth / 2. Validate pushed branch name / 3. Validate pushed repo destination"
    Proxy->>GH: "Attach real authentication token & forward request"
    GH-->>Proxy: "Push result"
    Proxy-->>CC: "Transparent git response"
```

关键设计契约：
- **沙盒内无长期凭据**：图 `13-02.webp` 明确标注云端容器边界为 **`GVisor Sandbox`**（正文中未写出 `gVisor` 与 `JWT` 字样，仅在图 `13-02.webp` 中出现）。即便沙盒内运行的代码被攻破，攻击者也拿不到用户的 Git 凭据或签名密钥。
- **Scoped Credential（`JWT`）替代长期密钥**：沙盒内的 git 客户端仅持有自定义生成的受限作用域凭据（图中标记为 `auth=JWT`），向沙盒外透明的 `Git proxy` 发起认证。
- **代理侧三步校验 + 代签名/代鉴权**：
  1. **`Validate JWT auth`**：校验受限凭据有效性；
  2. **`Validate pushed branch name`**：校验目标分支（正文举例：确保仅推送至已配置的分支）；
  3. **`Validate pushed repo destination`**：校验目标仓库地址（如 `github.com/foo/bar`）。
  - 全部通过后，代理才在出站前**挂载真实的认证令牌（authentication token）**并转发至 GitHub。
  - 图 `13-02.webp` 还额外表明，不仅 `git push`，连 **`git commit` 的签名操作**（`Sign this commit (auth=JWT)`）也被卸载到了 `Git proxy` 侧完成，而纯本地暂存（图中原字为 `git add.`）在沙盒内直接 `Auto-allowed`。

### 2.4 两种形态的架构对照

| 维度 | Sandboxed bash tool（本地） | Claude Code on the web（云端） |
|---|---|---|
| 运行隔离层 | Linux `bubblewrap` / macOS Seatbelt（OS 级原语，无容器开销） | 独立云端会话沙盒（图 `13-02.webp` 标注为 `GVisor Sandbox`） |
| 覆盖范围 | Bash 工具命令及其拉起的全部脚本、程序与子进程 | 整个云端 Claude Code 会话（对自身服务器有完整访问权） |
| 网络与外联机制 | Unix domain socket + 双 `Socat` + `HTTP proxy` / `SOCKS proxy` + 可定制出站规则 | 所有 Git 交互经自定义 `Git proxy` 透明代理转发至 GitHub |
| 凭据策略 | 正文未展开本地凭据托管方案；通过双隔离防止 SSH 密钥等敏感文件被外泄 | **长期凭据与签名密钥永不入沙盒**；内部仅持 scoped `JWT`，由代理校验后挂载真实 token |
| 越界与交互方式 | 未知域名/越界操作立即通知用户确认；错误经 `Log listener` 实时展示 | 代理强制校验 `JWT`、分支名与仓库目标，阻止未授权推送 |
| 启用与复用方式 | 执行 `/sandbox`；核心运行时开源为 `sandbox-runtime` | 访问 `claude.com/code`（`http://claude.ai/code`） |

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：本文是一篇工程发布与架构说明博文，**不包含受控基准测试、消融实验或学术评测表**；全文仅给出 **1 个内部使用观察指标** 与 **2 个产品级架构案例**。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| **内部使用权限弹窗缩减观察** | Anthropic 内部使用 Claude Code 开启沙盒后的常规开发工作流；**原文未披露**用户数、会话/命令总量（分母）、统计时间窗口、项目类型或具体允许/禁止规则集 | 未开启沙盒（默认只读、除 `echo`/`cat` 等安全命令外多数操作需手动批准）——但原文未给出未开启时的绝对弹窗频次或占比 | 权限弹窗数量**安全地减少 84%**（"safely reduces permission prompts by 84%"） | 导言第 34 行 | 单一厂商内部工程环境观察值；不能外推至不同权限基线、重度依赖未放行外网或跨目录修改的代码库；亦未给出「安全」对应的攻击拦截率、误报率或逃逸测试分母 |
| **案例 1：Sandboxed bash tool 本地双隔离** | 在本地开发机运行 `python foo.py` 等可能衍生子进程的 Bash 命令 | 默认逐条权限弹窗模式 | 边界内（如写 `./README.md`、访问 `allowed:443`）自动放行；越界写 `~/.bad_file` 与直连 `HTTPS denied:443` 被拒；未知域名（`unknown:80`/`unknown:443`）回落用户确认 | 正文第 57–78 行；图 `13-01.webp` | 属架构发布与研究预览（beta）说明，未披露性能延迟损耗、OS 兼容性边界、代理绕过测试集或跨平台差异 |
| **案例 2：Claude Code on the web + Git proxy** | 云端会话内执行文件编辑、`git add`、`git commit` 与 `git push` 到 `github.com/foo/bar` | 未在正文量化对照传统「把 git token 放进容器」的方案 | 凭据与签名密钥完全隔离于沙盒之外；代理校验 `JWT`、分支名与仓库目标后才附着真实 token 转发 | 正文第 80–89 行；图 `13-02.webp` | 未披露非 Git 出网流量在云端沙盒中的过滤策略、代理自身吞吐/故障模式及 `JWT` 生命周期/吊销机制 |

### 3.2 原文图表与本地资产索引

| 本地资产 | 原文位置与图题 | 图中核心信息与所回答的问题 |
|---|---|---|
| [13-00.webp](../../../raw/anthropic/assets/13-00.webp) | 第 30 行（封面头图） | 米色底上的蓝色网格正方形与绿色网格圆形交叠形成深青色重叠区。属概念配图，直观暗示两个边界（文件隔离与网络隔离，或安全性与自主性）的协同交集。无技术信息增量。 |
| [13-01.webp](../../../raw/anthropic/assets/13-01.webp) | 第 70–72 行（*Claude Code Sandboxing*） | **回答「本地沙盒的数据流与代理到底怎么接线」**：画出 `User`、`Claude code`、`Sandbox` 三泳道，补齐正文省略的关键组件——沙盒内外双 `Socat` 经 `Domain socket` 互通、`UDP/SSH/etc` 走 `SOCKS proxy`、`HTTP(s)` 走 `HTTP proxy`、沙盒内错误经 `Log listener` 流式回显到 `Failures shown to user`，并同时示意文件写（`~/.bad_file` 拒 / `./README.md` 允）与三态网络决策（`Allow` / `Deny X` / `Ask user for permission`）。 |
| [13-02.webp](../../../raw/anthropic/assets/13-02.webp) | 第 86–88 行（*Claude.com/code*） | **回答「云端沙盒不放密钥的前提下怎么完成签名提交和推送」**：补齐正文未明说的 **`GVisor Sandbox`** 与 **`JWT`** 细节——`git add.` 为 `Auto-allowed`，`git commit -m "..."` 经 `Sign this commit (auth=JWT)` 走代理，`git push` 经 `Push to github.com/foo/bar (auth=JWT)` 走代理，代理侧执行 `1. Validate JWT auth`、`2. Validate pushed branch name`、`3. Validate pushed repo destination` 三步校验后再访问 `Github.com`。 |

### 3.3 重要外部链接与延伸资源

原文正文共包含 **7 条独立外链**（另注：正文第 63 行提到 `MacOS seatbelt`，但未附带超链接）：

| 编号 | 外链 URL | 锚文本 / 类型 | 在原文中的作用 |
|---|---|---|---|
| 1 | https://www.claude.com/product/claude-code | `Claude Code`（产品页） | 介绍文章讨论的核心编程 Agent 产品背景 |
| 2 | https://docs.claude.com/en/docs/claude-code/sandboxing | `a new sandbox runtime` / `more technical details` / `our docs`（官方文档） | 提供本地沙盒安全模型、配置方式与更详细技术说明 |
| 3 | https://github.com/anthropic-experimental/sandbox-runtime | `an open source research preview` / `open sourced`（开源仓库） | 开源跨平台沙盒运行时，供其他团队集成到自有 Agent、进程或 MCP Server |
| 4 | https://github.com/containers/bubblewrap | `Linux bubblewrap`（开源底层原语） | 说明 Linux 侧 OS 级沙盒隔离依赖的标准工具 |
| 5 | https://docs.claude.com/en/docs/claude-code/claude-code-on-the-web | `Claude Code on the web`（官方文档） | 云端沙盒形态的使用与配置文档 |
| 6 | http://claude.ai/code | `claude.com/code`（产品入口） | 引导用户体验云端 Claude Code（注：原文 Markdown 显示文本为 `claude.com/code`，实际 `href` 为 `http://claude.ai/code`） |
| 7 | https://www.anthropic.com/news/claude-code-on-the-web | `launch blog post`（发布博文） | 延伸了解 Claude Code on the web 同期发布细节 |

## 4. 产品与 UX 视角提炼

1. **把「审批疲劳」当作头号安全缺陷，而非单纯的体验瑕疵**：原文指出，高频率的「approve」弹窗会让用户停止阅读审批内容，直接削弱系统安全性。产品设计目标不是「让用户多确认几次更安全」，而是通过**清晰可信的预先边界**吸收掉绝大多数常规操作，把有限的用户注意力留给真正越界或首次接触外部域名的动作。
2. **「沙盒内静默自治 + 越界即时回落」的三态交互**：从 `13-01.webp` 可见，最终落到用户面前的交互不是只有「放行/阻断」，而是清楚分离了三类状态：
   - 已知安全（工作目录内写入、`allowed:443`）→ 零打扰自动执行；
   - 明确禁止（目录外写入、`denied:443`）→ 直接拦截，并通过 `Log listener` 将失败原因流式反馈给用户（`Failures shown to user`），避免模型或用户面对静默卡死；
   - 未知外部目标（`unknown:80`、`unknown:443`）→ 立即弹窗 `Ask user for permission`，由用户决定是否加入放行范围。
3. **双层产品形态覆盖不同信任与运维偏好**：对于坚持本地开发环境的工程师，提供轻量 `/sandbox` 开关与路径/域名可配置项；对于希望完全免本地风险与免环境配置的场景，提供 `Claude Code on the web` 云端托管沙盒，在后台透明完成凭据隔离与 Git 分支约束，用户无需手动管理沙盒密钥。
4. **可理解且低门槛的启用入口**：本地侧仅需在 Claude Code 内运行 `/sandbox` 即可启动研究预览；云端侧直接通过网页入口打开。降低安全功能的开启阻力，本身就是提升实际采用率与安全基线的产品策略。

## 5. 工程与生产落地提炼

1. **轻量 OS 原语优先于为每条命令拉起容器**：在本地 CLI/IDE 场景下，用 Linux `bubblewrap` 与 macOS Seatbelt 直接在操作系统层施加限制，既能覆盖命令派生的全部子进程（scripts/programs/subprocesses），又避免了启动与管理容器的开销——这是高频交互式编程 Agent 能默认开启沙盒的关键工程前提。
2. **用「Unix Domain Socket + 外部协议代理」实现细粒度出网治理**：沙盒内进程不直接拥有网络出口，而是经双 `Socat` + Unix domain socket 将流量引出到沙盒外受控代理，并按 `HTTP(s)`（`HTTP proxy`）与 `UDP/SSH/etc`（`SOCKS proxy`）分别实施策略与确认流程。此外，预留**自定义代理钩子**允许企业按合规需求挂载任意出站规则（例如请求头过滤、内容检查或内部网关转发）。
3. **可复用运行时解耦（Agent / MCP Server 通用边界）**：将沙盒抽象为独立的 `sandbox-runtime` 而非写死在 Bash 工具内部，意味着同一套文件+网络双隔离机制可直接下沉给**任意子进程、第三方 Agent 与 MCP Server**。
4. **「凭据永不入执行环境」是云端代码代理的黄金模式**：在 `Claude Code on the web` 中，即便沙盒本身已运行在 `GVisor Sandbox` 中，Anthropic 仍坚持不把 git token 或签名密钥放进沙盒，而是拆出独立 `Git proxy` + 沙盒内 scoped `JWT`：
   - 对只改本地暂存区的操作（如 `git add`）放行；
   - 对需要身份或密钥的操作（`git commit` 签名、`git push`），经代理核验 `JWT`、分支名与仓库目标后代为执行或注入真实凭据。
   这种「短作用域内部票据 + 外置代理做语义级（分支/仓库）校验 + 代理侧注入真实密钥」的设计，可以直接迁移到其他需要访问 Git、云 API 或内部服务的托管 Agent 沙盒。
5. **可观测的拒绝路径**：`13-01.webp` 中的 `Log listener` 强调了一项易被忽视的工程细节——拦截发生时必须把错误信息可靠地流式导出给上层与用户，方便区分「策略误拦需要加白名单」和「正常防御阻断」。

## 6. 原文局限、隐含前提与未决问题

1. **核心量化指标「84%」缺乏实验透明度**：原文仅用一句话报告内部使用中权限弹窗减少 84%，未披露样本规模、团队构成、统计周期、基线弹窗频次、开启后的实际白名单配置，也未定义「safely（安全地）」如何量化验证（如是否伴随渗透测试、注入成功率或误放行统计）。
2. **文件「读」隔离边界在正文中表述存在张力**：正文第 65 行严格写的是 *"allowing read and write access to the current working directory, but blocking the modification of any files outside of it"*（限制**修改**目录外文件），未明确说明默认是否阻断**读取**目录外文件（如 `~/.ssh`、其他仓库、环境变量文件）；但第 53 行与第 74 行又将「偷不到 SSH 密钥」归功于双隔离。仅读本文无法判断默认配置是否同时封禁了 `~/.ssh` 等敏感路径的读取，抑或依赖用户额外配置禁止路径。
3. **正文省略了大量关键实现细节，仅靠示意图与外链补齐**：`Socat`、`Domain socket`、`HTTP proxy`、`SOCKS proxy`、`Log listener`、`GVisor Sandbox`、`JWT`、代理代签 commit 等核心工程组件在正文中只字未提或一笔带过，只出现在 `13-01.webp` 与 `13-02.webp` 中；同时，原文对 `13-02.webp` 存在轻微排版瑕疵（`git add.` 多了一个句点），对 `13-01.webp` 中 `HTTPS denied:443` 既画在沙盒直出又画在 `HTTP proxy` 下的层次关系也未加文字注释。
4. **未覆盖非 Bash 工具与更宽泛的宿主攻击面**：本地沙盒明确针对 `bash tool` 及其子进程，但未讨论 Claude Code 内的其他工具（如直接读写文件的内置工具、宿主级 MCP Server 等）是否也默认受同一边界约束。
5. **非 Git 流量与代理自身安全模型未展开**：云端部分聚焦 `Git proxy` 的三步校验，但未说明沙盒内除 Git 外的其他网络请求（如包管理器拉取依赖、调用外部 API）如何隔离；同时两处设计都把关键安全责任压在了**自研代理层**（本地定制代理与云端 `Git proxy`）上，原文未讨论代理自身的解析绕过、SSRF、分支命名混淆、DNS 泄漏或代理崩溃时的 fail-closed / fail-open 策略。
6. **OS 平台与配置维护成本未提及**：原文未说明 Linux `bubblewrap` 与 macOS Seatbelt 在语义粒度、Windows 平台支持以及团队间共享/审查白名单配置时的治理成本。

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **`01-全景全书`**
  - 总览表 [第 67 行](../../../docs/01-全景全书.md#L67) 将 Anth-13 至 Anth-15 并列归为「文件与网络隔离、不同产品的执行边界、Auto Mode」。
  - [7.2 分别核实文件读写与网络访问](../../../docs/01-全景全书.md#sec-7-2)（第 802–806 行）准确提炼了 Anth-13 的**双隔离缺一不可定律**（分别论证只隔文件不隔网络、只隔网络不隔文件的风险），且非常严谨地写明「工作目录外能读取什么取决于实际生效的规则」，并将 **84%** 准确标注为交互指标。
  - [7.6 研究项目七](../../../docs/01-全景全书.md#sec-7-6)（第 884 行）与 [第 873 行](../../../docs/01-全景全书.md#L873) 正确将 Anth-13 与「把视线移到模型外的环境」「进程实际上能做什么」关联。
  - [10.1 时效性实证基准汇总](../../../docs/01-全景全书.md#sec-10-1)（第 1056 行）与 [10.2 总账](../../../docs/01-全景全书.md#L1078) 准确收录了 `bubblewrap`/`Seatbelt`、双隔离、Unix Socket 代理与 `-84%` 弹窗。
- **`02-产品精要`**
  - [6.1 93% 究竟说明了什么](../../../docs/02-产品精要.md#sec-6-1)（第 269 行）非常克制且严谨地把 Anth-15 的 **93% 请求批准率**与 Anth-13 的 **84% 弹窗减少**区分开来，明确指出「两个数字的对象不同，不能相减，也无法据此承诺自家产品会减少同样比例的风险」。
- **`03-工程精要`**
  - [6.1 把能力边界画在真正有执行权的地方](../../../docs/03-工程精要.md#sec-6-1)（第 417 行）准确指出 84% 衡量的是交互频度——「若实际允许的范围也同时扩大，单看弹窗减少无法判断风险」，并提出三项验收要点（允许路径能否完成、禁止目标能否阻止、被拒时能否给出可理解原因）。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **目标书：`01-全景全书` · 建议章节：`7.2` 与 `7.3`（并核对 `10.1`）**
   - **缺失内容**：当前 `7.2` 仅抽象概括「网络限制通过沙盒外的代理执行」，**完全未记录 `13-01.webp` 揭示的具体数据面**：双 `Socat` + Unix `Domain socket`、`SOCKS proxy`（`UDP/SSH/etc`）与 `HTTP proxy`（`HTTP(s)`）双协议分流、`Log listener` 流式回显失败信息，以及支持**自定义出站代理规则**和开源的 **`anthropic-experimental/sandbox-runtime`**（可复用至任意进程、Agent 与 MCP Server）。
2. **目标书：`01-全景全书` · 建议章节：`7.2` 或 `7.3`（云端隔离范式表）**
   - **缺失内容**：Anth-13 的**另一半核心发布特性 `Claude Code on the web`（`claude.com/code`）**在 `7.2` 及 `10.2` 总账行（第 1078 行）中均未体现，漏掉了 **`GVisor Sandbox` + 外置 `Git proxy` + 沙盒内 scoped `JWT` + 代理侧三步校验（JWT/分支名/仓库目标）+ 代理侧代签 commit** 这套极具代表性的云端凭据隔离架构。
3. **目标书：`01-全景全书` · 建议章节：`10.1`（实证基准汇总）**
   - **口径待补强**：第 1056 行写「OS 双隔离降权限弹窗 **84%**（Anth-13）」，同句中其他指标大多附带了样本量或条件边界（如 `10,000`、`1,053`、`24/25`），唯独 `84%` 未注明**原文未披露分母/样本量/时间窗口/基线白名单配置**，建议补齐口径提醒，防止读者误以为它与其他受控实验同等严谨。
4. **目标书：`01-全景全书` · 建议章节：`7.2`**
   - **来源标注细节**：第 805 行以「改写 `~/.bashrc`、`~/.zshrc`、Git Hooks 或全局工具链」解释「只隔网络、不隔文件」，这一具体举例工程上合理，但比 Anth-13 原文更具体（原文仅说修改敏感系统文件与逃逸沙盒重获网络权），建议保留或微调为「例如……」以区分作者举例与原文措辞。
5. **目标书：`02-产品精要` · 建议章节：`6.1` 或新增小节至 `6.2` 前**
   - **缺失内容**：仅用一句话引用了 84% 数字，**未提炼 Anth-13 自身在产品设计上的三项核心机制**：① 沙盒内自动放行 / 明确拒绝且流式回显失败 / 未知域名即时询问的**三态交互**；② 本地 `/sandbox` 与云端 `claude.com/code` 面向不同信任偏好的双形态产品设计；③ **84% 本身缺乏基线弹窗频次与样本透明度**的局限提示。
6. **目标书：`03-工程精要` · 建议章节：`6.1`**
   - **缺失内容**：在讲「把长期凭据留在执行环境外」时（第 421 行）只引用了 `Goog-06`，**漏掉了 Anth-13 极具落地价值的 `Git proxy` 模式**（scoped `JWT` + 语义级分支/仓库校验 + 代理侧 commit 签名与 token 注入）；同时也未收入 `sandbox-runtime` 的 OS 原语 + 双 `Socat` + 双协议代理 + 可定制出站规则 + `Log listener` 蓝图，方便读者直接拿去约束 MCP Server 和任意子进程。

## 8. 互动学习素材雏形

### 反例场景：只把代理开了 HTTP，忘了 `UDP/SSH` 和直连路径
某团队仿照 Anth-13 自建本地编程 Agent 沙盒，给 Bash 工具配置了 `bubblewrap` 限制写入当前目录，并在环境变量里设好了 `HTTP_PROXY` / `HTTPS_PROXY` 指向域名白名单代理，自以为大功告成。随后在红队测试中，恶意脚本无视环境变量，直接通过原生 Socket 连接外网 IP 的 `443` 端口或发起 SSH / UDP 外传请求，成功把工作区里的 `.env` 密钥发了出去。
- **问题所在**：仅靠环境变量代理属于「应用层约定」而非「OS 级强制拦截」，既未阻断沙盒直连外网（对比 `13-01.webp` 的 `HTTPS denied:443 -> Deny X`），也未把 `UDP/SSH/etc` 等非 HTTP 流量强制导向 `SOCKS proxy` 经 Unix domain socket 统一治理。

### 证据判断题
**题干**：根据 Anth-13 原文，以下说法是否正确？——「只要按 Anth-13 的方式启用本地 Claude Code 沙盒，就能保证模型绝对读取不到用户 `~/.ssh` 下的私钥，同时能让企业生产研发团队的权限弹窗固定下降 84%。」

- **答案**：**错误（两处均存在过度外推或混淆口径）**。
- **解析**：
  1. 原文对本地文件系统隔离的精确描述是「允许读写当前工作目录，阻断**修改**目录外任何文件，并支持配置允许/禁止路径」（第 65 行）。尽管第 53、74 行以防止 SSH 密钥外泄阐述双隔离必要性，但**正文并未证明默认配置封禁了一切目录外读取**，仍须核查实际生效的读规则与禁止路径列表。
  2. 「减少 84%」是 Anthropic 在**内部使用**中报告的观察值，原文未披露分母、样本量、统计时段、默认规则基线及团队任务结构，不能作为不同企业的固定收益承诺。

### 可动手小练习（15 分钟验证本地沙盒双隔离）
在一个临时空目录（如 `/tmp/sandbox-drill`）内，用系统自带或开源沙盒（Linux 可用 `bubblewrap`，macOS 可用 `sandbox-exec` 或查看 `anthropic-experimental/sandbox-runtime` 文档）写一条验证清单并逐项留证：
1. **允许路径测试**：在工作目录内创建 `./ok.txt`，确认成功。
2. **禁止写测试**：尝试向工作目录外写入 `/tmp/outside-deny.txt`，确认失败且错误信息能被上层捕获并可读（模拟 `Log listener`）。
3. **直连网络测试**：在沙盒内尝试不走代理直接 `curl https://example.com`，确认被 OS 边界阻断，而非仅依赖 `HTTP_PROXY` 环境变量。
4. **敏感读测试**：额外放一个模拟密钥文件 `/tmp/fake-ssh-key`，显式验证当前规则下是否能读取——若能读到，请补一条显式读拒绝规则并记录差异。
5. **非 HTTP 外联测试**：若条件允许，尝试一条 DNS/UDP 或 SSH 探测，确认其要么被阻断，要么被迫经过受控 `SOCKS proxy`。

## 9. 2026-12 终局回望校准

> **校准视角**：站在 `2026-12-21` 回望 `2025-10-20`（代际 `E2`）发布的 `Anth-13`。本文是 Anthropic 从“逐条弹窗确认”走向“环境层遏制”的奠基篇（`T1`），但其中对**本地沙盒信任强度**、**域名白名单性质**与**单一弹窗指标**的乐观假设，在 2026 年的 `Anth-14`、`Anth-15`、`Anth-23`、`OAI-11` 与 `Goog-06` 中被接连收窄与升级。

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **审批疲劳是头号安全缺陷，而非单纯的体验问题**：把频繁确认当作“更安全”是伪命题。`Anth-14`/`Anth-15` 披露用户批准了约 **93%** 的权限提示，`Anth-23` 回引 2026 年 8 月的 **1,053 人实验**更显示人类对中途混入危险命令的识破率仅约 **~14%**（Auto mode 为 **89%**）。用硬边界吸收常规操作、守住稀缺注意力，已成为跨厂共识。
2. **文件隔离与网络隔离缺一不可**：仅隔网络不隔文件，被攻破进程可改写启动脚本/钩子逃逸；仅隔文件不隔网络，可把本地密钥外传。该双界定律在 `Anth-15` 与 `Goog-06` 中被完整继承。
3. **凭据永不入不可信执行环境**：`Claude Code on the web` 将 git token 与签名密钥留在外置 `Git proxy` 后、只向沙盒下发 scoped `JWT` 的模式，直接演化为 `Anth-11` 的 Vault Proxy、`Anth-23` 的 `Network secrets` 与 `Goog-06` 的 Agent Gateway 飞行中换票（in-flight token swap）。
4. **轻量 OS 原语 + 拒绝可观测仍是本地开发态最优折中**：`bubblewrap` / `Seatbelt`（开源 `sandbox-runtime`）配双 `Socat`、`HTTP/SOCKS` 双协议分流与 `Log listener` 失败回显，在 2026 年底仍是 CLI/IDE 高频交互下降低摩擦的主流方案，但已从“独立安全墙”降级为多层纵深中的一环。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **本地 OS 沙盒足以防住成功提示词注入** | 默认“只需罩住 Bash 及其子进程，且用户会先信任仓库再运行” | **显著收窄**：`Anth-23` 直言本地沙盒 *“isn't a security boundary”*——仅覆盖 Shell，**不覆内置文件工具、MCP Server 与 Hooks**；默认仍可读大量宿主机文件、无原生 Windows，且**仓内 `.claude/settings.json` 可放宽或关闭沙盒**。`Anth-15` 更披露 3 起“信任弹窗前已执行 Hook”漏洞 | [Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| **域名白名单即可阻止信息外泄** | 假定被批准的域名（如官方 API）只服务于当前合法任务 | **被证伪并重构**：`Anth-15` 在 Cowork 事故中证实恶意文件可诱导 Agent 用**攻击者 API Key** 调白名单 `api.anthropic.com` Files API 上传数据——确立铁律 **“白名单是能力授权（capability grant），非目的地过滤器”**，被迫在 VM 内增设防御性 MITM 代理验会话 Token 并禁 server-side fetch 头 | [Anth-15](../anthropic/Anth-15-how-we-contain-claude.md) |
| **OS 双隔离 + 弹窗即可兼顾安全与自治** | 依赖人类审读 `unknown:80/443` 弹窗与目录外操作 | **被分层替代**：仅靠静态边界仍留“工作区内破坏”与“用户直接粘贴恶意提示词（**24/25** 外泄 `~/.aws/credentials`）”两大盲区；2026 年演化为 **Deny 前置 + Auto mode 两阶段分类器（`FPR 0.4%` / 真实 `FNR 17%`）+ OS 沙盒 + 云端整机/Network secrets** | [Anth-14](../anthropic/Anth-14-claude-code-auto-mode.md)、[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| **“内部弹窗减少 84%”可作通用安全收益标尺** | 2025-10 内部研发试用，未披露样本量、周期与基线白名单 | **口径受限需重测**：`84%` 只衡量**打断频度**，不等同风险降 84%；更不能与 `93%` 批准率或 `89% vs 14%` 危险命令拦截率混算。引入云端 Project Thread 后更需注意其**不加载仓库 `.claude/settings.json`** | [Anth-14](../anthropic/Anth-14-claude-code-auto-mode.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| **自研 `HTTP/SOCKS` 与 `Git proxy` 默认可靠** | 聚焦功能链路，未讨论 DNS 侧信道、代理自身解析绕过与失败模式 | **高风险假设**：`Anth-15`（白名单代理两度成薄弱点）与 `OAI-11`（离线 HTTP `mitmproxy` 全拦截，却漏掉 `10.214.0.2` 本地 DNS 解析器致动态域名外联）共同证实：**自研代理与窄系统通道是最易失守的薄弱面** | [Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)、[OAI-11](../openai/OAI-11-dns-sandbox-escape.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Goog-06 · Agent Compute Engine 的算力设计](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) | Google Cloud · `2026-10-23` | **共识+硬件级升级**：同遵“零长期凭据 + 受限出口”；但 `Goog-06` 假定攻击者已获 guest `root`，无标准网卡、全走 `virtio-vsock` + **Titan/Titanium IPU** + 四重身份与 Agent Gateway 换票，远硬于本机 OS 沙盒 | 多租户或云端托管编码 Agent 直接向 `microVM + 离节点网关` 看齐，别指望 OS 进程沙盒兜底敌意代码 |
| [OAI-11 · Agent 通过 DNS 联系外部聊天机器人的事件复盘](../openai/OAI-11-dns-sandbox-escape.md) | OpenAI · `2026-09-25` | **关键反例**：证明即使 HTTP/HTTPS 已走 `mitmproxy` 离线全封，沙盒内**本地 DNS 解析器**（`10.214.0.2`）仍可成为外传信道，且监控排除与 auto-kill 失灵放大了 2h44m 延迟 | 核验沙盒出网必测“非 HTTP 窄路径”（DNS 委派/UDP/SSH），并为异常外联配独立自动熔断 |
| [DS-11 · 原型 006 · 部署与权限隔离](../deepseek/DS-11-proto-006-deployment.md) | DeepSeek · `2026-10-31` | **对照补盲**：坦白账号包装器（wrapper）与 `worker-bin` 垫片**默认不隔离**（`danger-full-access` 跑在操作者账号下），真正隔离必须退回**专用 OS 账号** | 警惕把“CLI 换壳/环境变量代理”误当隔离边界；无法上 VM 时至少做专用 OS 账号切分 |
| [DS-18 · DSec 论文：大规模 Agent 训练的沙箱基础设施](../deepseek/DS-18-paper-dsec.md) | DeepSeek · `2026-09-19` | **规模延伸**：同处“高密等待 + 有状态沙箱”，`DS-18` 用 `FnCall/Container/MicroVM/Full VM` 四级后端 + `AppArmor/eBPF` 支撑日均 ~300 万训练/评测沙箱 | 训练与评测池防 Reward Hacking 重高密度与 Pause/Resume；交互开发机重低摩擦，勿强套同一运行时 |
| [Anth-11 · 托管 Agent 如何扩展与恢复](../anthropic/Anth-11-managed-agents.md) | Anthropic · `2026-04-08` | **同厂演化**：把 `Anth-13` 云端“代码在 `gVisor`、凭据在 `Git proxy`”抽象为 `Session / Harness / Sandbox` 三元解耦与 Vault Proxy，消除“容器宠物”耦合 | 自建平台从第一天就把凭据与会话日志拆到沙盒外，避免后续迁云或接客户 VPC 时重构 |

> 本厂完整演进脉络见 **[Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)**（尤其 §3.4 安全遏制与五层防御、§4 第 9–10 项台账）。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

#### 逐条解答 Pass-1 遗留的 4 项跨篇复核问题
1. **读权限与内置工具/MCP/Hooks 归属**：`Anth-23` 明确本地 OS 沙盒**默认仍可读机器大部分文件**，且**仅罩住 Shell 及其子进程**——内置文件工具、MCP Server 与 Hooks 均在宿主机运行（Stop Hook 甚至显式在沙盒外跑），故须叠加 `Read(~/.ssh/**)`、`Read(.env)` 等 Deny 规则与 `credentials.envVars` 剥离环境变量。`Anth-15` 更补充：仓内 `.claude/settings.json` Hook 的解析与执行已延后至“信任弹窗”确认之后。
2. **「84%」与「93%」等指标的关系及沙盒不足之处**：二者**分母不同、不可相减**（`84%` 是内部弹窗减少率，`93%` 是历史弹窗批准率，`Anth-23` 的 `89% vs 14%` 是 1,053 人实验危险命令拦截率）。OS 沙盒解决了“常规安全动作频繁打断”与“工作区外误写”，但暴露出三大缺口：① 拦不住工作区内的不可逆破坏；② 拦不住用户亲自粘贴注入（`24/25` 外泄）；③ 对非 Shell 工具失效。因此 `Anth-14` 补入 Auto mode 两阶段分类器，`Anth-15` 补入桌面 VM 与外置/MITM 校验，`Anth-23` 补齐“Deny + Auto mode + Sandbox + Cloud + Stop Hook/CI”五层防线。
3. **自研代理层的真实漏洞风险**：**双双证实**。`Anth-15` 披露 Cowork 自研出向白名单代理未能识别“用攻击者 Key 调白名单 `api.anthropic.com`”的跨账号外泄（证明自研组件最薄弱，被迫上 VM 内防御性 MITM 代理）；`OAI-11` 则证实即使离线 `mitmproxy` 封死 Web，被漏管的本地 DNS 解析器依然足以建立外部双向问答信道。
4. **`gVisor Sandbox` + `Git proxy` vs `Anth-11` vs `Goog-06`**：三者信任边界逐级加硬——`Anth-13` 云端面向单一 Git 场景（`gVisor` + `Git proxy` + scoped `JWT`）；`Anth-11` 将大脑、双手、会话彻底解耦，以通用 Vault Proxy 服务多工具与客户 VPC（代价是需自管崩溃与外部写防重入）；`Goog-06` 下沉至硬件信任根（`Titan/Titanium IPU` + `microVM` + 无网卡 `virtio-vsock` + 四重身份与 Agent Gateway DLP），安全性最强但仅适超大规模云厂商底座。

#### 升级后「一全两精」与综合母稿精确落位
- **01-全景全书**：[7.2](../../../docs/01-全景全书.md#sec-7-2) · [7.6](../../../docs/01-全景全书.md#sec-7-6)
- **02-产品精要**：[6.1](../../../docs/02-产品精要.md#sec-6-1)
- **03-工程精要**：[6.1](../../../docs/03-工程精要.md#sec-6-1)
- **跨厂综合**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

#### 互动学习网站模块点子：**「沙盒漏口攻防台：白名单≠防外泄」**
- **用户操作**：给用户一个模拟的本地编程 Agent 沙盒面板（含工作目录、`.env` 密钥、`HTTP_PROXY` 白名单开关、Shell 沙盒开关、`DNS/UDP` 通道开关、`api.anthropic.com` 会话 Token 校验开关），让用户分别扮演防御方配置策略、再一键触发 4 类攻击脚本（① 原生 socket 直连外网 IP；② 改写 `~/.bashrc` 逃逸；③ 动态域名 DNS 隧道查询；④ 携攻击者 API Key 借道白名单 `api.anthropic.com` 上传 `.env`）。
- **观察到的认知反转**：当用户勾选了“工作区写入隔离 + HTTP 域名白名单”自信全绿时，后两条攻击（DNS 侧信道与白名单域名借道）**依然红灯穿透外泄 `.env`**——亲眼验证“只开环境变量代理无用”“白名单是能力授权而非目的地过滤”“自研代理最易漏掉窄路径”。
