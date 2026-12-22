---
id: "DS-01"
vendor: "DeepSeek"
title_zh: "DeepSeek Harness 开发者预览版：一切皆插件"
title_en: "DeepSeek Harness 开发者预览版：一切皆插件"
published_at: "2026-08-13T12:57:51+00:00"
era: "E4 (2026.08–2026.12)"
kind: "article"
domains:
  - "D1-编排与控制流"
  - "D2-循环与上下文工程"
  - "D4-工具与技能接口"
  - "D5-长程框架与运行时"
official_url: "https://mp.weixin.qq.com/s/mANdGRI4fO_sEbC1ECEoZQ"
raw_path: "raw/deepseek/01-plugin/article.md"
assets_count: 6
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# DS-01 · DeepSeek Harness 开发者预览版：一切皆插件

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | DeepSeek Harness 开发者预览版：一切皆插件 |
| 英文原题 | DeepSeek Harness 开发者预览版：一切皆插件（原文为中文首发公众号文章） |
| 厂商 / 发布主体 | DeepSeek（公众号账号：`DeepSeek Harness 团队`） |
| 发布日期与代际 | `2026-08-13T12:57:51+00:00` · `E4 (2026.08–2026.12)` |
| 资料类型 | `article`（开发者预览版 v0.1 开源发布公告，MIT 协议） |
| 架构域 | `D1-编排与控制流`、`D2-循环与上下文工程`、`D4-工具与技能接口`、`D5-长程框架与运行时` |
| 官方原文外链 | <https://mp.weixin.qq.com/s/mANdGRI4fO_sEbC1ECEoZQ> |
| 本地原文链接 | [原文](../../../raw/deepseek/01-plugin/article.md)（74 行，3,397 B，采集于 `2026-12-20T08:02:20+00:00`） |
| 本地附件 / 图表 | 共 6 项：[动图演示](../../../raw/deepseek/01-plugin/assets/676c417be130502f44f6ed5b.gif)、[插件列表截图](../../../raw/deepseek/01-plugin/assets/810e92418e144064b11dc0f2.webp)、[模式选择截图](../../../raw/deepseek/01-plugin/assets/bc5267c1db76d5b38a420457.webp)、[Trajectory 轨迹视图截图](../../../raw/deepseek/01-plugin/assets/c432b8395bdf075697d317ba.webp)、[内测插件拼图](../../../raw/deepseek/01-plugin/assets/0517ae58526e838119cc0758.webp)、[招聘海报](../../../raw/deepseek/01-plugin/assets/a9c7acda6da509ca1e1339ba.jpg) |
| 现行三书映射 | [01-全景全书](../../../docs/01-全景全书.md) §0.3（L62）、§4.1（L437–L438）、§5.5（L622）、附录索引（L1131）；[02-产品精要](../../../docs/02-产品精要.md) 索引映射 `≈10.4`（正文无 `DS-01` 直接引用）；[03-工程精要](../../../docs/03-工程精要.md) §5.3（L386）、§7.2 第 13 项（L512） |

---

## 1. 30 秒导读与问题语境

**核心论点一句话**：DeepSeek Harness（DSH）v0.1 以 MIT 协议开源，主张把模型、工具、技能、会话、沙箱、存储、循环、调度与 UI 全部拆解为可独立替换的 **Cordis 插件**；只需切换默认加载的插件集合，同一套运行时即可提供**标准、PTC、极简、创造**四种运行模式，并用一份**仅追加（append-only）会话事件流**统一支撑 Trajectory 可观测、恢复、分叉、检索与回放。

**这篇文章解决什么问题**：
传统 Agent 框架往往把主循环、工具注册表、提示词拼接、会话存储和 UI 耦合在核心源码里，开发者一旦想做「极简基准测试」「程序化工具调用」或「自定义运行模式」，就必须改写框架源码或另起炉灶。DS-01 发布的 v0.1 开发者预览版正是针对这一可扩展性与可复用性痛点，把自身定位为**面向 Harness 开发者的开放基础设施**而非单一封闭应用：

- **发布定位**：明确标注为「开发者预览版（v0.1 版本）」，面向全球 Harness 开发者开放测试并同步以 MIT 协议开源（`https://github.com/deepseek-ai/deepseek-harness`），同时坦陈「当前仍有许多细节有待改进和打磨，核心插件与基础接口也将在后续快速迭代演进」。
- **正文篇幅与信息分布特点**：原文正文极短（仅约 700 余字），但嵌入的 1 张动图与 4 张产品实拍截图包含大量一手的界面契约、工具清单、默认插件数量、运行态字段与遥测口径。本精读稿将正文陈述与截图中的实证细节明确区分标注，确保每条事实均可回溯到原文或具体资产文件。

---

## 2. 原文核心架构与机制拆解

DS-01 围绕三大支柱展开架构阐述：**（1）基于 Cordis 的「一切皆插件」微内核；（2）由默认插件集合切换驱动的四种运行模式；（3）仅追加（append-only）事件流与 Trajectory 统一观测底座。**

```mermaid
flowchart TD
    subgraph L1["配置与模式层 (Agent Presets / 默认插件集合)"]
        M1["标准模式 (完整工具/技能/计划/目标/子代理/工作流)"]
        M2["PTC 模式 (标准能力 + Code Mode SDK / TS 组合调用)"]
        M3["极简模式 (持久 bash + str_replace_editor)"]
        M4["创造模式 (标准能力 + 运行时检查 + 插件实验)"]
    end

    subgraph L2["元框架内核 (Cordis 插件系统)"]
        C["Cordis (加载 / 卸载 / 依赖管理 / 服务与事件总线)"]
    end

    subgraph L3["具体组件层 (132 个已安装插件, 截图实证)"]
        P1["模型与重试 (llm / llm-pi-ai / llm-retry / agent-default-model)"]
        P2["循环与调度 (agent / timer / tasks-local / api-gateway)"]
        P3["会话与存储 (session / session-title / settings-local / credentials-local)"]
        P4["交互与扩展 (user-interaction / include / hmr[默认停用] / typert-*)"]
    end

    subgraph L4["单一事实源与观测层"]
        LOG["仅追加会话日志 (Append-only Event Stream)"]
        T["Trajectory 视图 (按来源查看 / 时间线 / 检查器)"]
        OPS["共享能力 (恢复 / 分叉 / 检索 / 回放 / Session log 导出)"]
    end

    M1 & M2 & M3 & M4 -->|"在配置层选择与重组"| C
    C -->|"服务 & 事件协作"| P1 & P2 & P3 & P4
    P1 & P2 & P3 & P4 -->|"记录模型所见的一切"| LOG
    LOG --> T
    LOG --> OPS
```

### 2.1 第一支柱：Cordis 元框架与「一切皆插件」

1. **元框架的极窄职责**
   原文明确界定：DeepSeek Harness 基于「具有时空可组合性的 Cordis 插件系统」构建。**Cordis 元框架只负责插件的加载、卸载以及依赖关系**；Agent Harness 的所有具体能力——包括**模型、工具、技能、会话、沙箱、存储、循环、调度、UI**——都不是写死在核心中的特权模块，而是平权的 Cordis 插件。
2. **协作与扩展契约**
   - 插件之间通过 **Cordis 服务（services）**与**事件（events）**彼此协作；
   - 组合方式位于**配置层**，开发者无需修改 DeepSeek Harness 源码，即可独立选择、替换或扩展任意能力。
3. **默认部署的插件切面（截图 `810e92418e144064b11dc0f2.webp` 实证）**
   在设置页 `插件 -> 插件列表` 中，可见总数为 **`132`** 个已安装插件（顶部提供「插件配置 / 插件列表」双标签、搜索框与「打开配置文件」入口）。首屏可见的 18 个插件及其默认启停状态清晰勾勒出分层结构：
   - **内核加载与生命周期**：`include`（已启用）、`timer`（已启用）、`hmr`（**已停用**，即热模块替换默认未开启）、`typert-registry`（已启用）、`typert-loader`（已启用）。
   - **模型接入与弹性层**：`llm`（已启用）、`llm-pi-ai`（已启用）、`llm-retry`（已启用）、`agent-default-model`（已启用）。
   - **会话与本地状态层**：`session`（已启用）、`session-title`（已启用）、`session-title-first-m...`（名称截断，已启用）、`settings-local`（已启用）、`credentials-local`（已启用）、`tasks-local`（已启用）。
   - **核心代理与网关交互**：`agent`（已启用）、`api-gateway`（已启用）、`user-interaction`（已启用）。
   - **左侧设置导航结构**：`通用设置`、`模型`、`插件`、`Agent 预设` 四项并列，印证原文所说「在配置层自由组合」的产品落点。

### 2.2 第二支柱：四种运行模式（Presets）与接口差异

原文正文概括了四种模式，而模式切换下拉菜单截图（`bc5267c1db76d5b38a420457.webp`）与动图演示（`676c417be130502f44f6ed5b.gif`）给出了更精确的文字定义与工具边界：

| 模式 | 原文正文描述 | 截图 `bc5267c1db76d5b38a420457.webp` 精确定义 | 典型适用场景 |
|---|---|---|---|
| **标准模式** | 提供完整的工具组合 | 功能完整的编码 Agent，支持文件编辑、Shell、文件与网页检索、Skills、计划、目标、子代理和工作流 | 日常完整软件开发、多步调研与代码修改 |
| **PTC 模式** | 程序化工具调用（Programmatic Tool Calling），由模型生成的一段代码来组合多轮工具调用 | 具备标准模式的全部能力，并通过 **Code Mode SDK** 呈现工具，让模型用一个 **TypeScript 程序**组合多步操作 | 需要多轮工具编排、减少往返的复合操作任务 |
| **极简模式** | 仅保留一个 shell 工具与一个文件编辑工具，用于最小环境下的模型基准测试 | 仅提供**持久 `bash`** 与 **`str_replace_editor`** 的双工具编码 Agent | 最小环境下的模型基准测试（排除复杂工具包装干扰） |
| **创造模式** | 可以检查当前运行时、在内存中试验 Cordis 插件，并据此组合和创作新的模式 | 用于创建自定义 Agent preset：具备标准模式的全部能力，并提供运行时检查、插件实验和 preset 创作指导 | 开发新插件、在线调试运行时、组合新 preset |

**动图（`676c417be130502f44f6ed5b.gif`）补充的标准模式能力清单**：当用户询问「请问你有哪些能力」时，运行于标准模式（模型 `DeepSeek-V4-Flash High`，权限 `Workspace Write`）的 DSH 列出以下模块：
- **文件操作**：含精准局部替换的批量修改。
- **命令执行**：在沙箱环境中运行 `bash` 命令（编译、测试、安装依赖、git 操作等）；支持后台运行长任务并随时查看进度或终止；访问受限时可按需申请更高级别的文件/系统权限。
- **多代理协作**：包含**子代理**（委托调研、模块开发、分析至后台并行执行，不占用主上下文）与**工作流**（编写 JavaScript 脚本，把批量审计、多角度研究等大规模任务扇出）。
- **其他扩展能力**：网络搜索（含来源引用）、查看图片（PNG/JPEG 含截图）、技能加载（按需加载操作指南）、计划模式（先定完整方案供审阅，批准后再执行）、提问确认（信息不足或需选择时向用户提问）。

**创造模式的运行时自省原语（截图 `c432b8395bdf075697d317ba.webp` 实证）**：
在 `创造模式` 的 Trajectory 检查器中，直接披露了 `cordis_inspect` 工具的完整只读契约：
- **作用**：只读检查当前 DSH 进程中的在线 Cordis 运行时（`Inspect the live Cordis runtime in the current DSH process. Read-only.`）。
- **可查分区（`what` 参数）**：
  - `services`：每个已提供的 `ctx` 服务及其所属 plugin fiber；
  - `plugins`：所有活跃 plugin fibers 及其生命周期状态；
  - `tools`：当前已注册、面向模型的工具列表（即模型此刻实际可调用的工具）；
  - `temporary`：仅限由 `cordis_mount` 创建的临时插件（含 `id`、`name`、`state` 等字段——截图中右侧说明至此截断）。
- **实测调用样例**：模型在被问及「你现在有哪些做不了的事情」时，主动调用 `cordis_inspect({"what": "tools"})`（耗时 `11 ms`），返回当前注册工具清单（`bash`、`read`、`write`、`edit`、`glob`、`grep`、`task_output`、`task_list`、`task_kill`、`get_goal`、`create_goal`……），再据此结合权限策略（`workspace-write`）如实回答自己不能做什么，而不是「凭印象回答」。

### 2.3 第三支柱：仅追加（Append-only）会话事件流与 Trajectory 视图

原文指出：**「模型看到的一切，都会写入仅追加（append-only）设计的会话日志」**，并明确列举五类记录对象：
1. 系统提示词（System Prompt）；
2. 思维链（Chain of Thought）；
3. 工具调用与结果（Tool Calls & Results）；
4. 子 Agent 调度（Sub-agent Dispatch）；
5. 每一次上下文注入（Context Injection）。

基于同一份仅追加事件流，DSH 在架构上统一支撑五项能力：**Trajectory 视图按来源审查、会话恢复、分叉、检索与回放**。

```mermaid
sequenceDiagram
    participant U as "用户 (Web UI)"
    participant P as "Plugins (上下文/工具/策略)"
    participant L as "Append-only Session Log"
    participant M as "LLM (V4-Flash / V4-Pro)"
    participant T as "Trajectory 视图 & 导出"

    U->>L: 写入 USER 事件 (含权限与模型选择)
    P->>L: 写入 SYSTEM 与 CONTEXT 快照 (如文件策略 / available_skills)
    L->>M: 组装「模型所见的一切」发起推理
    M-->>L: 流式回写 ASSISTANT 与思维链
    M->>P: 发起 TOOL 调用 (如 cordis_inspect / bash / ask_user_question)
    P-->>L: 记录 Payload, Result, Schema, Timing
    L-->>T: 按来源标签实时渲染 (Duration / Turns / Calls)
    U->>T: 恢复 / 分叉 / 搜索 / 回放 / Session log 导出
```

**Trajectory 界面实证结构（`c432b8395bdf075697d317ba.webp`）**：
- **条目来源标签**：实际可见 `SYSTEM`（`Initial System Prompt`）、`USER`、`CONTEXT`（两类：运行时策略快照 `Current runtime context. This snapshot supersedes earlier runtime-context snapshots. Current DSH file policy: workspace-write...`，以及技能提醒 `<system-reminder> ... <available_skills> ...`）、`ASSISTANT`、`TOOL`（含 `cordis_inspect`、`bash`、`glob`、`ask_user_question`）。
- **顶部时间线泳道**：支持 `Duration` / `Turns` / `Calls` 三种视图切换，横向分为 `Input`、`Model`、`Tools` 三条泳道，用于直观定位耗时与调用密度。
- **右侧单步检查器**：选中 `TOOL · Turn 4 · Step 1` 后，提供 `Summary`、`Payload`、`Result`、`Schema`、`Timing` 五个子页签，展示层级归属（`Hierarchy: Assistant Message >`）、状态（`Completed`）、精确时间戳（`2026-08-12 23:25:12.103`）、耗时（`11 ms`）与计时来源（`Session timestamps`）。
- **导出入口**：右上角常驻 `Session log ↓` 导出按钮。
- **对话视图内的轻量化透出**：动图 `676c417be130502f44f6ed5b.gif` 显示，即使不在 Trajectory 页签，对话流中也会直接呈现 `上下文注入 · @deepseek-ai/dsh-system-prompt` 与 `Think · The` 的折叠徽章，以及消息下方的分叉图标。
- **底部实时遥测条**：两段演示分别显示：
  - 动图（标准模式，`DeepSeek-V4-Flash High`）：`1 轮 · 1 步 | LLM 5.1s | 首 token 平均 0.3s · 120 tok/s | 缓存命中 100% | 输入 7.7K tok · 输出 570 tok`
  - 轨迹截图（创造模式，`DeepSeek-V4-Pro Max`）：`5 轮 · 10 步 | LLM 2m1s · 工具调用 4.9s | 首 token 平均 0.7s · 70 tok/s | 缓存命中 86% | 输入 241K tok · 输出 8...`

> **忠实度核注**：原文正文声明日志记录「思维链」，但在 `c432b8395bdf075697d317ba.webp` 截图中可见的标签仅为 `SYSTEM`、`USER`、`CONTEXT`、`ASSISTANT`、`TOOL` 五类，未展开单独的思维链条目行；动图 `676c417be130502f44f6ed5b.gif` 的对话视图中则可见 `Think · The` 提示。思维链在 Trajectory 中的具体折叠/标签形态无法仅凭本篇截图确认。

### 2.4 快速启动与开源获取方式

原文给出两种开箱路径：
1. **快速体验**（需已安装 Node.js 开发工具链）：
   ```bash
   npx @deepseek-ai/dsh web
   ```
2. **源码安装**：
   ```bash
   git clone https://github.com/deepseek-ai/deepseek-harness
   ```

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

原文为 **v0.1 架构发布公告，不含任何对照实验、消融数据或基准评测跑分表**。下表如实记录原文与内嵌实拍截图中出现的可核验工程证据与遥测读数，避免把演示界面读数误读为基准测试结果。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 量化对照 / 基准评测 | 无（本文未发布任何 benchmark 分数） | 无 | 未报告 | 全文 | 极简模式声明「用于最小环境下的模型基准测试」，但本文未附任何评测得分 |
| 默认部署插件规模（工程案例） | Web UI 设置页显示的已安装插件计数 | 无对照 | 插件列表总数 **`132`**；首屏 18 项中 `hmr` 为「已停用」，其余 17 项为「已启用」 | 图 2 `810e92418e144064b11dc0f2.webp` | 仅代表 v0.1 预览版某次截图部署中的已安装插件总数，不代表默认启用数或运行时开销 |
| 标准模式能力问答演示（UI 案例） | 单轮问答「请问你有哪些能力」（`DeepSeek-V4-Flash High`，`Workspace Write`） | 无对照 | `1 轮 · 1 步`，`LLM 5.1s`，首 token 平均 `0.3s`，`120 tok/s`，缓存命中 `100%`，输入 `7.7K tok`，输出 `570 tok` | 图 1 `676c417be130502f44f6ed5b.gif` | 单次宣传 GIF 演示读数，仅反映界面遥测字段设计，不可外推为模型吞吐或缓存命中率基准 |
| 创造模式运行时自省与读库演示（UI 案例） | 多轮会话「你好，我是智能编程助手」（`DeepSeek-V4-Pro Max`，`Workspace Write`），含 `cordis_inspect`、`bash`、`glob`、`ask_user_question` | 无对照 | `5 轮 · 10 步`，`LLM 2m1s`，工具调用 `4.9s`，首 token 平均 `0.7s`，`70 tok/s`，缓存命中 `86%`，输入 `241K tok`（输出位数截断为 `8...`）；单次 `cordis_inspect({"what":"tools"})` 耗时 `11 ms` | 图 4 `c432b8395bdf075697d317ba.webp` | 单次本地演示会话（截图显示日期 `2026-08-12 23:25:12.103`），输出 token 被省略号截断，不可用于跨模式性能比较 |

### 3.2 原文图表与本地资产索引

| 序号 | 本地资产链接 | 类型与规格 | 在原文中的位置 | 这张图回答什么问题 |
|---|---|---|---|---|
| 图 1 | [676c417be130502f44f6ed5b.gif](../../../raw/deepseek/01-plugin/assets/676c417be130502f44f6ed5b.gif) | GIF，1080×653，99 帧（80 ms/帧） | 引言「一切皆插件」段落之后 | 展示 Web UI 首发交互全流程：工作区/模式/权限/模型四控件布局、对话内 `@deepseek-ai/dsh-system-prompt` 注入徽章、标准模式能力清单（含子代理、JS 工作流、计划模式、技能加载等）、消息分叉图标及底部遥测条 |
| 图 2 | [810e92418e144064b11dc0f2.webp](../../../raw/deepseek/01-plugin/assets/810e92418e144064b11dc0f2.webp) | WebP，40,230 B | 「设计思路 · 一切皆插件」之后 | 回答「插件化如何落到配置界面」：展示设置页四栏导航（含 `Agent 预设`）、`插件列表 132`、双页签（插件配置/列表）、配置文件直达按钮与各组件默认启停状态（如 `hmr` 已停用） |
| 图 3 | [bc5267c1db76d5b38a420457.webp](../../../raw/deepseek/01-plugin/assets/bc5267c1db76d5b38a420457.webp) | WebP，64,340 B | 「多种运行模式」列表之后 | 回答「四种模式到底差在哪里」：给出产品 UI 中的精确文案定义，补充了正文未写明的 `Code Mode SDK`、`TypeScript 程序`、`持久 bash`、`str_replace_editor` 与 `Agent preset` 等关键术语 |
| 图 4 | [c432b8395bdf075697d317ba.webp](../../../raw/deepseek/01-plugin/assets/c432b8395bdf075697d317ba.webp) | WebP，91,080 B | 「每一次运行都有迹可循」之后 | 回答「Trajectory 视图和创造模式自省长什么样」：展示 `Duration/Turns/Calls` 三泳道（Input/Model/Tools）、5 类日志来源标签、`cordis_inspect` 只读 Schema 与 `cordis_mount` 说明、5 个单步检查页签、`Session log ↓` 导出与运行统计 |
| 图 5 | [0517ae58526e838119cc0758.webp](../../../raw/deepseek/01-plugin/assets/0517ae58526e838119cc0758.webp) | WebP，279,934 B | 「写在最后」之后、加粗小标题「DeepSeek Harness 内测用户制作的部分插件」**之前** | 展示内测社区基于 DSH 打造的插件生态切面（包括不同侧边栏插件 `dsh-better-sidebar`、学术场景界面 `dsh-scholar`、终端/CLI 界面、插件卡片列表、桌面浮窗小鲸鱼、Cordis 说明页等；图中部分文字分辨率有限，仅记录清晰可辨标识） |
| 图 6 | [a9c7acda6da509ca1e1339ba.jpg](../../../raw/deepseek/01-plugin/assets/a9c7acda6da509ca1e1339ba.jpg) | JPEG，1080×636，70,255 B | 原文末尾（紧跟加粗小标题「DeepSeek Harness 内测用户制作的部分插件」**之后**） | **注意排版核误**：该图实际内容是 DeepSeek 招聘海报（「技术改变世界 Diving into the Unknown — 欢迎各路大牛加入 DeepSeek」及招聘官网二维码），真正的内测插件拼图是其上方的图 5 |

### 3.3 重要外部链接与延伸资源

| 资源名称 | URL | 出现方式 | 作用说明 |
|---|---|---|---|
| DeepSeek Harness 开源仓库 | <https://github.com/deepseek-ai/deepseek-harness> | 原文正文代码块（`git clone`） | 获取 v0.1 MIT 协议完整项目源码与仓库说明 |
| `@deepseek-ai/dsh` npm 包 | 原文未给完整 URL，仅给出命令 `npx @deepseek-ai/dsh web` | 原文正文代码块 | 在 Node.js 环境中免克隆快速启动 Web UI |
| 公众号官方原文 | <https://mp.weixin.qq.com/s/mANdGRI4fO_sEbC1ECEoZQ> | 元数据 `source_url` | 原始发布页面 |

> **说明**：原文正文未附带 Cordis 官方文档链接、论文链接、Code Mode SDK 文档链接或基准评测链接；文末图 6 含招聘官网二维码（未在正文给出文字 URL）。

---

## 4. 产品与 UX 视角提炼

1. **把「运行模式」做成一等公民下拉菜单，而不是隐藏的 CLI 参数**：
   主输入框上方将「工作区」「运行模式」与底部「权限级别（`Workspace Write`）」「模型与推理档位（`DeepSeek-V4-Flash High` / `DeepSeek-V4-Pro Max`）」分开摆放，用户无需编辑配置文件即可直观理解：*我在哪个目录工作、用哪套插件能力、允许写到什么范围、用哪个模型*。
2. **「透明可查」从后台日志前移到对话现场**：
   传统 Agent 往往把系统提示词、技能清单和上下文注入当作黑箱。DS-01 的产品设计把同一份 append-only 日志做成了**双层披露**：
   - 在普通「对话」视图里，只透出轻量的内联徽章（如 `上下文注入 · @deepseek-ai/dsh-system-prompt`、`Think · The`）和消息分叉图标，不打断阅读；
   - 点击「轨迹」页签，立即切换为面向开发者与排障者的三泳道时间线 + `Summary/Payload/Result/Schema/Timing` 检查器，并支持一键 `Session log ↓` 导出。
3. **让 Agent 具备「向用户坦诚能力边界」的体验入口**：
   图 4 展示了一个颇具启发性的交互：当用户问「你现在有哪些做不了的事情」，模型没有靠训练记忆背诵通用话术，而是调用只读 `cordis_inspect({"what": "tools"})` 查验当前进程**实际注册**的工具，再对照 `workspace-write` 文件策略作答。这能明显减少插件增删后「模型以为自己能做 / 不能做」的认知错位。
4. **把「二创与定制」做成第四种内置模式（创造模式）**：
   大多数工具要求开发者离开产品、打开 IDE 去写扩展；DSH 把运行时检查、内存插件实验和 preset 创作指导直接包装为与标准模式并列的「创造模式」，把「使用者 → 创作者」的转化路径留在同一个会话界面里。
5. **成本与延迟的实时反馈**：
   底部常驻单行遥测（轮数/步数、LLM 与工具各自耗时、首 token 延迟、吞吐 `tok/s`、缓存命中率、输入/输出 token），让用户和开发者在单次会话内就能直接感知「耗时花在推理还是工具」「缓存是否生效」。
6. **对非开发者用户可能存在的门槛**：
   设置页直接平铺 `132` 个技术化命名的插件（如 `typert-registry`、`typert-loader`、`llm-pi-ai`、`hmr`），对 Harness 开发者极度透明，但对普通终端用户则信息过载——这也与原文明确把自己定位于「开发者预览版、面向 Harness 开发者」保持一致。

---

## 5. 工程与生产落地提炼

1. **「一切皆插件」的真正边界是元框架保持极窄**：
   原文强调 Cordis 只负责「加载、卸载与依赖关系」，不掺杂 Agent 业务语义。工程上这意味着必须把**核心协议层（服务契约与事件总线）**与**策略实现层（循环、重试、存储、沙箱、UI）**严格解耦，并通过配置层而非源码分支来维护多套产品形态（标准 / PTC / 极简 / 创造）。
2. **用同一份 Append-only 事件流消灭「观测与状态两套账本」**：
   恢复、分叉、检索、回放与 Trajectory 视图全部读同一份仅追加日志，天然避免了「UI 展示的对话」与「真正发给模型的上下文」不一致的经典 Bug。特别值得抄作业的是图 4 中的 `CONTEXT` 快照机制——每次注入的权限策略与 `<available_skills>` 都以独立事件入账，且明确写出 `This snapshot supersedes earlier runtime-context snapshots`，便于回放时精确重建任意时刻模型所见状态。
3. **默认关闭热重载（`hmr`），保持生产态可控**：
   图 2 显示 `hmr` 插件在已安装列表中处于「已停用」状态。对于长生命周期 Agent 进程，热重载若清理不全极易导致重复定时器、悬挂监听器或状态撕裂；将其作为显式开关而非默认开启是稳妥的默认策略。
4. **只读自省（`cordis_inspect`）与动态挂载（`cordis_mount`）职责分离**：
   图 4 披露的接口把查看运行时状态（只读 `cordis_inspect`）和挂载临时实验插件（`cordis_mount`，其产物被单独归入 `temporary` 分区）清晰分开。工程落地时，这种「只读诊断」与「可变挂载」分离的设计，能避免调试能力误改长期运行时状态；生产环境通常只需开放前者甚至仅限管理员。
5. **四种模式对工程测试矩阵的价值**：
   - 评测基础模型能力时，切到**极简模式**（持久 `bash` + `str_replace_editor`），剥离复杂工具包装与工作流提示词；
   - 测试多步编排与上下文压缩效率时，切到**PTC 模式**（TypeScript `Code Mode SDK`）；
   - 验证真实产品体验时，切到**标准模式**；
   - 调试插件依赖和快速验证原型 preset 时，切到**创造模式**。
   但要注意：**同一会话或同一份评测日志必须连同实际插件列表与 `tools` 注册表一并存档**，因为不同模式下模型实际能调用的接口完全不同。

---

## 6. 原文局限、隐含前提与未决问题

1. **只有架构宣言与 UI 演示，缺乏定量证据**：
   作为 v0.1 开发者预览版公告，原文没有提供任何性能开销（132 个插件的启动时间、内存占用、事件总线分发延迟）、PTC 模式相比标准模式的 Token/耗时收益、极简模式的基准跑分，也没有给出故障恢复成功率。
2. **「一切皆插件」的依赖冲突与卸载副作用未展开**：
   原文只说了 Cordis 负责「加载、卸载与依赖关系」，但没有讨论：插件卸载时外部副作用（后台子进程、文件锁、定时器、网络连接）如何确保回收？两个社区插件同时劫持同一事件或替换 `llm`/`session` 服务时如何仲裁优先级与冲突？
3. **「创造模式」内存实验插件的安全边界未交代**：
   截图披露存在 `cordis_mount` 可在内存中创建临时插件，且 Web UI 中有 `Workspace Write` 权限选择器；但原文未说明临时插件是否与宿主 DSH 进程隔离、能否越过文件权限或读取 `credentials-local` 中的凭据、实验失败是否会污染整个进程状态。
4. **仅追加日志的体量、隐私脱敏与跨版本兼容未说明**：
   「模型看到的一切」都写入 append-only 日志（含系统提示词、思维链、工具结果和上下文注入），单会话图 4 已达 `241K tok` 输入。原文未提及日志落盘压缩/轮转策略、敏感信息（如 API Key、环境变量）落盘前是否脱敏，以及当插件升级或移除后，旧日志如何保证继续可回放与可分叉。
5. **跨端/图文细节的轻微不一致与未说明项**：
   - 正文将极简模式泛称为「一个 shell 工具与一个文件编辑工具」，而截图才具体化为 `持久 bash` 与 `str_replace_editor`；
   - 正文声明记录「思维链」，但在 `c432b8395bdf075697d317ba.webp` 截图中未展示独立的思维链标签行；
   - 原文末小标题「DeepSeek Harness 内测用户制作的部分插件」下紧跟的图 6 实为招聘海报，插件拼图实际在该标题上方；
   - 隐含前提：面向具备 Node.js 工具链、理解插件依赖和配置层的开发者；对于无沙箱或强合规企业环境下的多租户部署、鉴权与审计留存，v0.1 公告未作承诺。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **[01-全景全书](../../../docs/01-全景全书.md)**：
  - `§0.3`（L62）：将 DeepSeek 核心哲学概括为「可替换的运行组件，按人需要作出的决定组织交互（DS-01、05、10）」，准确定位了 DS-01 的组件可替换思路。
  - `§4.1`（L437–L438）：准确引用 DS-01 以 shell 与文件编辑定义极简模式，并结合 DS-17 表 4 提醒不要仅靠对比数据下「删工具必提分」的结论。
  - `§5.5`（L622）：提到 DS-01、03 将通用能力乃至 Agent Loop 纳入插件体系，并接续 DS-16（Cordis 论文）讨论依赖重载与资源清理、DS-19 讨论工具退役迁移。
  - 附录索引（L1131）：正确指向 `../raw/deepseek/01-plugin/article.md`，标明「运行模式与插件组合（第 4、5 章）」。
- **[02-产品精要](../../../docs/02-产品精要.md)**：
  - 正文未直接出现 `DS-01` 引用（`≈10.4` L492–L508 中引用的为 `DS-03` 的约 60% 插件活跃比例与 `MiniMax §5.2–5.3` 的复用回本率）。
- **[03-工程精要](../../../docs/03-工程精要.md)**：
  - `§5.3`（L386）：非常精准地指出「DS-01 与 DS-17 附录 B.1 对同名极简模式暴露了不同工具表，评测日志不能只记模式代号，必须记录实际发给模型的工具声明与系统提示快照」。
  - `§7.2` 第 13 项（L512）：把「同名配置载入两版工具表」纳入升级加验项，正确关联 DS-01、17、18。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **目标书：`01-全景全书` · 建议章节：`§4.1` / `§4.2`（L438–L459）**
   - **具体缺失**：现文只引用了 DS-01 的「极简模式」，**完全未记录 DS-01 截图披露的其余三种模式精确机制**——尤其是 **PTC 模式使用 `Code Mode SDK` + TypeScript 程序组合多步调用**（与 Anthropic 的 Python PTC / `servers/*.ts` 范式高度呼应，且是 2026-08 的一线开源实现）以及**创造模式通过只读 `cordis_inspect` 与临时挂载 `cordis_mount` 支撑运行时自省与新 preset 创作**。
2. **目标书：`01-全景全书` · 建议章节：`§5.5` 或 `§5.1`/`§5.2`（运行时与日志章节）**
   - **具体缺失**：DS-01 的三大支柱之一是**「仅追加（append-only）会话日志 + 统一支撑恢复/分叉/检索/回放/Trajectory」**，以及对话/轨迹双层透明设计（`SYSTEM`/`CONTEXT`/`USER`/`ASSISTANT`/`TOOL`、`Input/Model/Tools` 三泳道、`Duration/Turns/Calls`、`Payload/Result/Schema/Timing`）。目前全书索引仅把 DS-01 标在第 4、5 章的「运行模式与插件组合」，未收录其事件流架构与 Trajectory 可观测契约，也没提到 DS-01 的极简模式精确工具名是 `持久 bash` + `str_replace_editor`（来自官方模式截图 `bc5267c1db76d5b38a420457.webp`）。
3. **目标书：`02-产品精要` · 建议章节：`§10.4`（L492–L508）及可观测/权限/调试相关章节**
   - **具体缺失**：索引虽然映射到 `≈10.4`，但 `02-产品精要` 正文对 DS-01 **零引用**。从产品 UX 角度，DS-01 提供了三个极有价值的真实范例：（a）将运行模式、工作区、权限级别（`Workspace Write`）与模型档位拆解到主输入框四周，降低心智混杂；（b）双层透明披露（对话内轻量注入徽章 `@deepseek-ai/dsh-system-prompt` + 一键切换 Trajectory 视图与导出 `Session log ↓`）；（c）模型在被问「做不了什么」时调用 `cordis_inspect` 实时自省实际工具列表而非背诵过时话术。此外，可补充其 `132` 个插件列表对非开发者用户的认知过载权衡。
4. **目标书：`03-工程精要` · 建议章节：`§5.3`（L386）与 `§7.2`（L512–L514）**
   - **具体缺失**：`§5.3` 对同名模式工具表漂移的警示非常到位，但建议补明 DS-01 官方截图中极简模式的原始工具名（`持久 bash` + `str_replace_editor`）与 `CONTEXT` 快照字段（`This snapshot supersedes earlier runtime-context snapshots`），作为「必须记录实际工具声明与上下文快照」的具体落盘样例；另外，`§7.2` 第 14 项讨论插件装卸时，可顺带点出 DS-01 默认将 `hmr` 设为「已停用」的工程保守策略，并提示 `cordis_mount` 类内存实验插件与 `cordis_inspect` 只读自省的权限分离验收。

---

## 8. 互动学习素材雏形

### 反例场景：只看模式名字不做快照，把插件漂移当成模型退步

某团队在周度回归中固定使用「极简模式」测试新旧两个模型版本。周二旧版跑在 DSH v0.1 上，实际可用工具是 `持久 bash` + `str_replace_editor`；周五团队拉取了新插件配置，把默认 preset 改成了只保留单一 `bash` 工具但名字仍叫「极简模式」。结果新模型在多处精细文本编辑任务上耗时暴涨、误改率上升。由于评测脚本只在报表里记录了 `mode: minimal`，团队在复盘时误判为「新模型的代码编辑能力退化了」，白白花了一周调提示词，却没发现 `cordis_inspect({"what":"tools"})` 和会话日志里的工具声明早已不同。

### 证据判断题

**题干**：根据 DS-01 的正文与官方配图，以下哪一项陈述**严格符合原文证据**？
- **A.** DSH v0.1 的 `PTC 模式` 通过 Python 沙盒调用后端 REST API，且原文报告该模式比标准模式节省了 37% 的 Token。
- **B.** DSH v0.1 默认启用 `hmr`（热模块替换）插件，以保证生产环境修改插件无需重启。
- **C.** DSH v0.1 的创造模式提供只读自省工具 `cordis_inspect`，可查看当前运行时 `services`、`plugins`、`tools` 以及由 `cordis_mount` 创建的 `temporary` 插件分区。
- **D.** 原文实测了 132 个插件同时启用时的启动延迟，证明其对首 token 延迟（0.3s）无额外影响。

**答案**：**C**
**解析**：
- **C 正确**：图 4（`c432b8395bdf075697d317ba.webp`）右侧检查器完整展示了 `cordis_inspect` 的 Schema，明确说明其为只读工具，包含 `services`、`plugins`、`tools`、`temporary`（由 `cordis_mount` 创建）等分区。
- **A 错误**：图 3（`bc5267c1db76d5b38a420457.webp`）明确写明 PTC 模式通过 **Code Mode SDK** 让模型用 **TypeScript** 程序组合多步操作，且 DS-01 全文未报告任何 Token 节省比例（37% 并非本文数据）。
- **B 错误**：图 2（`810e92418e144064b11dc0f2.webp`）明确显示 `hmr` 的状态为「**已停用**」。
- **D 错误**：`132` 是设置页插件列表展示的已安装总数，原文既未测试 132 个插件全部启用的启动延迟，也未证明与动图中单次 `0.3s` 首 token 延迟的因果关系。

### 可动手小练习（15 分钟）

在本地安装 Node.js 的环境中（或对照本文图 2–4 的界面字段），完成一次**最小插件与轨迹审计**：
1. 若本机可运行 `npx @deepseek-ai/dsh web`，启动后依次在主输入框切换到「标准模式 / PTC 模式 / 极简模式 / 创造模式」；若仅做离线推演，则直接基于本篇图 2、图 3、图 4 的字段。
2. 编写一份 10 行 JSON/YAML「评测运行元数据清单」，确保它能回答三个排障问题：
   - 这次运行的实际 `tools` 清单是什么（而不是只写模式代号）？
   - 哪些上下文注入快照（权限策略、可用技能列表）被真正送给了模型？
   - 若要复现或分叉第 4 轮第 1 步，需要导出哪份 append-only 日志标识与单步时间戳？
3. 对照本文图 4 检查你的清单是否遗漏了 `Timing source`（计时来源）或「已停用插件（如 `hmr`）」状态。

---

## 9. 2026-12 终局回望校准

> 校准基线：`2026-12-21`，回看 `2026-08-13` 发布的 DSH v0.1 开发者预览版公告，对照 DeepSeek 后续 4 个月迭代（[DS-03](../deepseek/DS-03-dsh-plugin-community.md)、[DS-16](../deepseek/DS-16-paper-cordis.md)、[DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md)、[DS-19](../deepseek/DS-19-dsh-architecture-handbook.md)）及跨厂商终局格局。本篇定级为 **`T1-高漂移/早期奠基或被显式修正`**：它确立的微内核与单一事件流底座穿越了全年周期，但早期暴露的内置编排工具、同名极简模式工具表与无治理扩展边界已在后续版本被显式修正或收窄。

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **「协议微内核 + 可替换策略层」的解耦原则**：把模型、工具、循环、会话、沙箱与 UI 全部退为可替换组件，仅保留加载/卸载/依赖总线，经受住了从 v0.1 的 `132` 个已安装插件到年底 [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) 的 `204` 个可配置包、`139` 个 `ctx.*` 入口与 `3.49 万`去重公开插件（[DS-03](../deepseek/DS-03-dsh-plugin-community.md)）的规模考验。
2. **单一仅追加（Append-only）事件流消灭双账本**：对话展示、Trajectory 轨迹、恢复、分叉与回放同源读取一份事件流，尤其是显式标记 `This snapshot supersedes earlier runtime-context snapshots` 的 `CONTEXT` 快照机制，与年底带 SHA-256 类型指纹的 65 种持久化事件（[DS-19](../deepseek/DS-19-dsh-architecture-handbook.md)）及 Anthropic 会话日志解耦思路（[Anth-11](../anthropic/Anth-11-managed-agents.md)）同构，已成为长程 Agent 可观测的工业共识。
3. **默认关闭热重载（`hmr`）与「只读自省 vs 可变挂载」分离**：在长生命周期进程中把 `hmr` 默认设为停用，并将 `cordis_inspect`（只读查验当前真实工具/服务）与 `cordis_mount`（临时实验挂载）切开，避免「调试能力改写生产状态」与「模型凭印象背诵能力边界」。年底多起 Loader/HMR 真实事故（`postmortem/0001–0002`）反而印证了早期这一保守默认值的必要。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

DS-01 是典型的「先立微内核宣言、后被四个月工程与基准实践局部重写」的奠基篇。站在 2026 年底，至少有四项 v0.1 口径与隐含假设已被显式修正或收窄：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **标准模式内置 JS `workflow` 与 `ralph` 编排工具** | v0.1 试图在标准预设里开箱提供循环/工作流脚本能力，缩短开发者上手路径 | **已退役**：`v0.3.0-rc.3` 正式移除内置 `workflow` 与 `ralph` 工具及执行引擎（旧会话记录保留可读），改为插件自行组织步骤并等待通用 `subagent`（`delivery: 'caller'`） | [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md)（`upgrade-guide`） |
| **同名「极简模式」= 持久 `bash` + `str_replace_editor`** | 2026-08 官方截图定义的双工具极简组合，默认读者把模式名当稳定契约 | **已漂移/收窄**：仅隔 5 周，9 月论文附录 B.1 中同名 `Minimal` 漂移为**仅 `bash` 单工具**（同期 `Standard=26 工具`、`PTC=run_code+24 工具`）；且该表同时改了提示词与协议，**禁止仅凭模式名做横向评测对比或下「删工具必提分」结论** | [DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md)（表 4, B.1）；[Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) |
| **PTC 模式（`Code Mode SDK` + TS 程序组合）独立成预设** | v0.1 将 PTC 作为与标准模式并列的实验性运行形态演示 | **已收束进统一流水线**：年底 `run_code` 及其序列化子调用被强制纳入同一条 `ctx.tools.execute()` 七段守卫流水线，并省略 `additionalContexts`；同时在 [DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) 基准中（DeepSWE `67.6` / TB 2.1 `85.8`）落后于单工具 Minimal（`72.6 / 90.6`），提示 PTC 的优势依赖特定多步编排与上下文压缩场景，须按任务重测 | [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md)；[DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) |
| **「一切皆插件」+ 自由挂载即可靠热装卸与高覆盖单测** | 预览版假定依赖与卸载由 Cordis 自动保障，社区插件生态尚未放量 | **边界大幅收紧**：[DS-16](../deepseek/DS-16-paper-cordis.md) 明确运行时**不自动验证**逆操作可逆性与同键可交换性，且越界外发（emission）无法自动回滚；[DS-03](../deepseek/DS-03-dsh-plugin-community.md) 在 3.49 万插件后被迫补课 API 稳定性与安全治理；[DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) 事故 `0001–0002` 显示 100% 单测仍穿透至真实入口崩溃与静默禁用。下代版本需重测插件卸载副作用与真实入口 e2e | [DS-16](../deepseek/DS-16-paper-cordis.md)；[DS-03](../deepseek/DS-03-dsh-plugin-community.md)；[DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Anth-11 · 托管 Agent 如何扩展与恢复](../anthropic/Anth-11-managed-agents.md) | Anthropic, 2026-04-08 | **共识 + 架构分歧**：双方都用 append-only 日志把状态与执行面解耦；分歧在于 Anth-11 在云端托管层拆开「大脑 / 双手 / 会话」，DS-01 则在单机/开源微内核里拆开插件服务 | 需要零运维托管沙盒与多租户隔离时偏向 Anth-11 思路；需要深度定制循环、UI 与私有插件生态时采用 DS-01 的微内核 |
| [OAI-12 · 用 Agents API 运行云端 Agent](../openai/OAI-12-introducing-agents-api.md) | OpenAI, 2026-09-10 | **分层反例**：OAI-12 选择「托管成熟 Harness + 可插拔外部沙盒」的窄口开放，避免暴露 132+ 个内部组件；DS-01 则连 Agent Loop 本身都允许第三方替换 | 团队若无专职运行时维护者，切勿盲目复刻「一切皆插件」，优先锁稳主循环仅开放工具与沙盒接口 |
| [Anth-21 · 何时该给 Agent 的 Harness 做减法](../anthropic/Anth-21-unhobbling-agent-harnesses.md) | Anthropic, 2026-12-08 | **同向收敛**：DS-01 从极简模式试水到 [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) 移除 `workflow`/`ralph`，与 Anth-21「模型变强后定期修剪脚手架冗余」形成跨厂呼应 | 每逢大模型大版本升级，用同一套工具 Schema 快照复跑「极简 vs 全量插件」，优先删除与通用能力重叠的内置编排器 |
| [Goog-07 · Agent Factory 如何把代码检查提前](../google-cloud/Goog-07-agent-factory-harnesses.md) | Google Cloud, 2026-09-25 | **互补关系**：DS-01 重在插件运行时与轨迹可观测，Goog-07 重在把静态检查与门禁「左移」进 Harness；两者合力恰对应 [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) 用 49 条防御规则与编译期 codec 补齐 Cordis 边界 | 上线插件化 Agent 前，将「静态 Schema/依赖门禁 + 仅追加轨迹审计」同时配齐，不能只靠其中一端 |
| [DS-03 · DSH 与插件社区共同成长](../deepseek/DS-03-dsh-plugin-community.md) | DeepSeek, 2026-11-05 | **同厂演化与现实检验**：补上 DS-01 缺失的规模与治理视角（154 万 DAU、3.49 万公开插件、约 60% 渗透口径微差），同时暴露早期安全与 API 稳定债务 | 开放第三方插件市场前，先冻结兼容契约、权限分级与签名审计；勿把「安装数」等同于留存或生产力 |

更多厂内纵向脉络见 [DeepSeek 体系纵深报告](../../vendors/04-DeepSeek-体系纵深与全栈演进.md)；横向结论汇总见 [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md)、[2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) 与 [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 遗留的 4 条跨篇复核问题逐条解答**：
1. **同名「极简模式」的跨版本漂移**：已核实确有实质漂移——`DS-01`（2026-08）官方截图为「持久 `bash` + `str_replace_editor`」，到 `DS-17` 附录 B.1（2026-09）变为「仅 `bash` 单工具」，且伴随系统提示与协议变化；该发现已被固化为评测红线：报表不能只记模式代号，必须连同真实 `tools` 声明与上下文快照一起落盘。
2. **「工作流（JS 脚本）」与「PTC（TS Code Mode SDK）」的演化与退役**：内置 JS `workflow` 与 `ralph` 工具在 `DS-19` 的 `v0.3.0-rc.3` 升级指南中已正式移除（历史日志保持可读），新编排交由插件自行组合并等待通用 `subagent`；PTC 的 `run_code` 未退役，但被统一收口进 `ctx.tools.execute()` 七段守卫流水线并省略子调用的 `additionalContexts`。
3. **Cordis 插件系统的理论契约与卸载副作用**：`DS-16` 将 `ctx.effect()` 与 `inject` 建模为可逆效应与响应式余效应，但坦承运行时**不校验**逆操作可逆性及同键可交换性，且越界外部副作用不可自动回滚；`DS-19` 则通过 49 条防御规则与真实入口 e2e 弥补单测盲区。至于 v0.1 截图中的 `cordis_mount` 临时挂载接口，在 `DS-03` 与 `DS-19` 快照中均未作为核心生产契约延续，后续工程重心已转向 `ConfinedArgv`、审批四值闭合与单调守卫。
4. **跨厂商「一切皆插件 / 可组合 Harness」对照**：如 9.3 所示，DeepSeek 走「开源微内核全层可替换」路线（灵活性最高、兼容性与安全治理最重），Anthropic（[Anth-11](../anthropic/Anth-11-managed-agents.md)）与 OpenAI（[OAI-12](../openai/OAI-12-introducing-agents-api.md)）则在云端分别锁住控制面或主循环，仅把执行环境与外接工具做成可插拔边界，换取开箱隔离与低运维成本。

**升级后「一全两精」精确锚点落位**：
- **01-全景全书**：[4.1](../../../docs/01-全景全书.md#sec-4-1)（工具原语与同名极简模式漂移警示）· [5.5](../../../docs/01-全景全书.md#sec-5-5)（插件化运行组件、内置编排工具退役与 Harness 修剪）。
- **02-产品精要**：[≈10.4 插件取舍](../../../docs/02-产品精要.md#sec-10-4)（插件生态治理、渗透口径与「内置功能可替换」的产品边界）。
- **03-工程精要**：[5.3](../../../docs/03-工程精要.md#sec-5-3)（锁定实际工具声明与上下文快照）· [7.2](../../../docs/03-工程精要.md#sec-7-2)（同名配置双版工具表与升级回归加验）。

**互动学习网站模块点子（`Plugin Drift & Trajectory Diff Lab`）**：
- **模块名**：同名预设漂移与轨迹快照对比实验室
- **用户操作**：用户选择同一道代码编辑题，在左右两栏分别挂载 `DS-01 极简模式（bash + str_replace_editor）` 与 `DS-17 极简模式（仅 bash）`（另可切换 `PTC run_code` 或触发 `cordis_inspect`），点击「隐藏工具表仅看模式名」与「展开 Append-only CONTEXT/Tools 快照」两个开关并重放同一段失败轨迹。
- **观察到的认知反转**：隐藏快照时几乎所有学习者都会把退步归因于「新模型变笨了」；一旦展开 `TOOL` 声明与 `This snapshot supersedes...` 注入行，才会瞬间意识到**同一个 `mode: minimal` 标签背后早已换了工具表与策略契约**——「锁版本名不锁 Schema」才是 Agent 回归测试中最隐蔽的假阳性源头。
