---
id: "OAI-01"
vendor: "OpenAI"
title_zh: "拆解 Codex 的 Agent 循环"
title_en: "Unrolling the Codex agent loop"
published_at: "2026-01-23"
era: "E2 (2025.09–2026.01)"
kind: "engineering"
domains:
  - "D2-循环与上下文工程"
  - "D4-工具与技能接口"
  - "D7-安全沙盒与授权遏制"
  - "D9-效率与注意力经济学"
official_url: "https://openai.com/index/unrolling-the-codex-agent-loop/"
raw_path: "raw/openai/oai-01-unrolling-codex-agent-loop.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# OAI-01 · 拆解 Codex 的 Agent 循环

## 来源与元信息卡

| 字段 | 内容 |
| --- | --- |
| 中文标题 | 拆解 Codex 的 Agent 循环 |
| 英文原题 | Unrolling the Codex agent loop |
| 厂商 / 作者 | OpenAI · Michael Bolin（Member of Technical Staff） |
| 发布日期与代际 | `2026-01-23` · `E2 (2025.09–2026.01)` |
| 资料类型 | `engineering`（官方工程博客系列首篇，含开源源码与 PR 锚点） |
| 架构域 | `D2-循环与上下文工程`、`D4-工具与技能接口`、`D7-安全沙盒与授权遏制`、`D9-效率与注意力经济学` |
| 官方原文外链 | <https://openai.com/index/unrolling-the-codex-agent-loop/> |
| 本地原文链接 | [原文](../../../raw/openai/oai-01-unrolling-codex-agent-loop.md)（采集于 2026-12-19，353 行 / 28,053 B） |
| 本地附件 / 图表 | 0 个本地图片附件（原网页含 5 处配图位置，本地抓取稿未留存图片，详见 3.2） |
| 现行三书映射 | [01-全景全书 1.1](../../../docs/01-全景全书.md#sec-1-1) · [2.1](../../../docs/01-全景全书.md#sec-2-1) · [2.2](../../../docs/01-全景全书.md#sec-2-2) · [2.4](../../../docs/01-全景全书.md#sec-2-4) · [2.5](../../../docs/01-全景全书.md#sec-2-5)｜[02-产品精要 4.4](../../../docs/02-产品精要.md#sec-4-4)｜[03-工程精要 2.1](../../../docs/03-工程精要.md#sec-2-1) |

## 1. 30 秒导读与问题语境

**核心命题**：这篇文章把 OpenAI 开源本地软件代理 Codex CLI 的核心「Agent 循环（Agent Loop）」彻底摊平——从用户键入需求、构造 Responses API 的 JSON 载荷、消费 SSE 流、把推理项与工具结果回填进 `input`，到处理无状态约束下的二次方载荷膨胀、前缀缓存失效陷阱与上下文窗口压缩。它不是抽象概念科普，而是一份带着精确 `codex-rs` 源码行号和 GitHub PR 链接的工程解剖图。

**写作语境与系列定位**：Codex CLI 于 2025 年 4 月随 o3/o4-mini 发布。2026 年 1 月，OpenAI 工程师 Michael Bolin 以本文开启 Codex 内部机制拆解系列（后续预告覆盖 CLI 架构、工具实现与沙盒模型）。文章先澄清了一个容易混淆的术语边界：在 OpenAI 内部，「Codex」涵盖 Codex CLI、Codex Cloud 与 VS Code 扩展等一组软件代理体验，本文解剖的是支撑这些体验的底层 **Codex Harness**，即通过 Codex CLI 暴露出来的核心循环与执行逻辑。

**阅读本文要抓住的四个工程事实**：
1. **循环本身极简，复杂性藏在状态拼接与契约边界里**：单次对话回合（Turn）可能包含成百上千次「推理—工具调用」微循环，但终止信号统一为模型发出 `assistant message`（即使真正的核心产出是本地代码改动）。
2. **Codex 刻意放弃有状态接口，换取无状态与 ZDR 兼容**：虽然 Responses API 提供 `previous_response_id` 避免客户端每轮重传历史，但 Codex 坚持每轮全量发送 `input`，以支持零数据留存（Zero Data Retention, ZDR）；私有推理状态改靠 `type=reasoning` 中的 `encrypted_content` 延续。
3. **前缀精确一致是成本与性能的命脉**：在缓存命中前提下，模型采样的计算量从二次方降为线性。一次无意的工具乱序、动态刷新 MCP 工具列表或原地改写旧配置消息，都会打断前缀匹配。
4. **窗口耗尽的解法从「手工摘要」演进到「不透明加密压缩」**：早期 `/compact` 让模型生成文本摘要替换 `input`；如今当 token 数超过 `auto_compact_limit` 时，Codex 自动调用 `/responses/compact`，换回含 `type=compaction`（携带不透明 `encrypted_content`）的新 `input` 列表。

## 2. 原文核心架构与机制拆解

### 2.1 术语、边界与一次 Turn 的控制流

原文严格区分了三个层级：
- **推理（Inference）**：文本 prompt 经 tokenizer 转为整数 token 序列，模型采样输出新 token 并增量解码为文本（流式输出的基础）。API 层对调用方屏蔽了 tokenization 细节。
- **回合（Turn）与线程（Thread）**：从用户输入到 Agent 返回最终 `assistant message` 的全过程是一次 Turn；持续多轮对话的上下文容器在 Codex 中称为 Thread。一个 Turn 内部可以反复迭代「模型推理 ↔ 工具调用」。
- **终止状态（Termination State）**：每次推理的结果非此即彼——要么请求工具调用（`function_call`），要么发出一条面向用户的 `assistant message`（直接回答，或反向追问）。对于软件代理而言，核心成果往往是修改后的本地代码文件，但循环控制权仍以 `assistant message` 作为交回用户的唯一终止信号。

```mermaid
flowchart TD
    U["用户输入 (User Input)"] --> P["构建 Responses API 载荷\n(instructions + tools + input)"]
    P --> C{"Token 数超过\nauto_compact_limit?"}
    C -- "是" --> CMP["调用 POST /responses/compact\n返回含 type=compaction 的新 input"]
    CMP --> INF["发起 HTTP POST 推理请求\n(返回 SSE 事件流)"]
    C -- "否" --> INF
    INF --> SSE["解析 SSE 流并转发内部事件\n(delta 驱动 UI 流式渲染)"]
    SSE --> O{"response.output_item.done\n产出类型判断"}
    O -- "type=reasoning" --> R["暂存推理项\n(含 summary 与 encrypted_content)"]
    R --> O
    O -- "type=function_call" --> EXEC["本地执行工具 (仅 shell 受沙盒约束)\nMCP 等外部工具自管护栏"]
    EXEC --> APP["将 reasoning + function_call\n+ function_call_output 追加到 input 末尾\n(旧 prompt 保持精确前缀)"]
    APP --> C
    O -- "assistant message\n(response.output_text.done)" --> END["展示答复并聚焦输入框\n将 assistant message 保留待下轮追加"]
    END --> NEXT["用户发送新消息 (新 Turn)"]
    NEXT --> APP2["追加新 user message 到 input 末尾"]
    APP2 --> C
```

### 2.2 可插拔推理端点（Responses API 兼容层）

Codex CLI 通过 `~/.codex/config.toml` 配置推理端点，原则上可对接任何实现 Open Responses 规范的服务端：

| 认证 / 运行模式 | 默认端点 URL | 备注与源码依据 |
| --- | --- | --- |
| ChatGPT 登录态 | `https://chatgpt.com/backend-api/codex/responses` | 见 `model_provider_info.rs#L141` |
| OpenAI API Key 认证 | `https://api.openai.com/v1/responses` | 见 `model_provider_info.rs#L143` |
| `--oss` 本地开源模型（`gpt-oss`） | `http://localhost:11434/v1/responses` | 支持 Ollama 0.13.4+（PR #8798）或 LM Studio 0.3.39+ |
| 云托管提供商 | 自定义配置 | 如 Azure 托管的 Responses API 端点 |

### 2.3 初始 Prompt 的构建与服务端拼装顺序

使用 Responses API 时，客户端并不直接发送扁平文本 prompt，而是提交结构化 JSON 载荷（本文聚焦 `instructions`、`tools`、`input` 三个核心字段），由服务端将其转换为「有序 item 列表」。

**角色权重（由高到低）**：`system` > `developer` > `user` > `assistant`。

**三个客户端字段的精确来源**：
1. **`instructions`**：若 `~/.codex/config.toml` 配置了 `model_instructions_file` 则读取该文件（`config/mod.rs#L1474-L1483`）；否则使用模型内置的 `base_instructions`（`codex.rs#L279-L288`），例如随 CLI 打包的 `gpt-5.2-codex_prompt.md`。
2. **`tools`**：JSON Schema 工具定义数组，聚合三类来源：
   - **Codex CLI 内置工具**：如本地启动子进程的 `shell`（参数 `command`、`workdir`、`timeout_ms` 等）、任务计划工具 `update_plan`（参数 `plan`、`explanation`）。
   - **Responses API 服务端工具**：如 `{"type": "web_search", "external_web_access": false}`。
   - **用户配置的 MCP Server 工具**：例如在 `config.toml` 中接入的天气服务，命名形如 `mcp__weather__get-forecast`。
3. **`input`**：在追加用户本轮消息前，Codex 会按严格顺序预插最多 4 项上下文（`codex.rs#L1387-L1415`）：
   - **第 1 项（必填，`role=developer`）**：`<permissions instructions>`。由随 CLI 打包的 Markdown 片段模板拼装（如 `sandbox_mode/workspace_write.md` 和 `approval_policy/on_request.md`），说明文件/网络权限、何时请求用户批准执行 shell 命令及可写目录列表。**关键安全边界**：该沙盒说明**仅适用于 Codex 提供的 `shell` 工具**；MCP 等外部工具不受 Codex 沙盒限制，须自行落实护栏。
   - **第 2 项（可选，`role=developer`）**：读取自 `config.toml` 的 `developer_instructions`。
   - **第 3 项（可选，`role=user`）**：聚合多源「用户指令」，越具体越靠后（`project_doc.rs#L37-L42`）：
     1. `$CODEX_HOME` 下的 `AGENTS.override.md` 与 `AGENTS.md`；
     2. 默认上限 **32 KiB** 内，从 `cwd` 所属 Git/项目根目录逐层向下至 `cwd` 本身，收集各级 `AGENTS.override.md`、`AGENTS.md` 或 `project_doc_fallback_filenames` 指定的文件；
     3. 若配置了 skills：追加简短前置说明（preamble）、各 skill 的元数据（`skills/model.rs#L6-L13`）及如何使用 skills 的说明（`skills/render.rs#L20`）。
   - **第 4 项（必填，`role=user`）**：`<environment_context>`，声明当前工作目录 `<cwd>` 与用户 shell 类型 `<shell>`（如 `zsh`；见 `environment_context.rs#L51-L71`）。
   - **第 5 项（本轮启动）**：用户真实消息（`type=message`, `role=user`, `content=[{"type": "input_text", "text": "..."}]`）。

**服务端实际拼装顺序（关键契约）**：原文特别指出，OpenAI Responses API 服务端在收到请求后，会**由服务端决定前三项的顺序**：服务端控制的 `system` message 排在最前，其后是客户端传入的 `tools` 与 `instructions`，最后才是客户端的 `input` 数组。也就是说，客户端无法控制前三项的相对位置，且 `system` message 的内容完全由服务端掌握（自定义 Open Responses 实现可另有选择）。

```mermaid
flowchart LR
    subgraph CLIENT["客户端 JSON 载荷 (Codex CLI)"]
        direction TB
        INST["instructions\n(model_instructions_file\n或内置 base_instructions)"]
        TOOLS["tools 数组\n(shell / update_plan /\nweb_search / mcp__*)"]
        subgraph INP["input 初始列表 (按顺序追加)"]
            I1["1. role=developer\npermissions instructions\n(仅约束 shell 沙盒)"]
            I2["2. role=developer (可选)\ndeveloper_instructions"]
            I3["3. role=user (可选)\nAGENTS(.override).md <=32KiB\n+ skills 元数据与用法"]
            I4["4. role=user\nenvironment_context\n(cwd + shell)"]
            I5["5. role=user\n用户本轮消息"]
            I1 --> I2 --> I3 --> I4 --> I5
        end
    end

    subgraph SERVER["服务端最终 Prompt 序列 (服务端定序)"]
        direction LR
        S0["[1] system message\n(服务端掌控内容与顺序)"] --> S1["[2] tools\n(客户端定义)"] --> S2["[3] instructions\n(客户端定义)"] --> S3["[4] input 历史\n(只追加, 保持精确前缀)"]
    end

    TOOLS --> S1
    INST --> S2
    INP --> S3
```

### 2.4 SSE 流式协议与跨轮项回填

发起 HTTP POST 后，服务端以 Server-Sent Events（SSE）流式返回 JSON 事件，每条事件的 `"type"` 均以 `"response"` 开头，例如：
- `response.reasoning_summary_text.delta` / `response.reasoning_summary_text.done`
- `response.output_item.added` / `response.output_item.done`
- `response.output_text.delta` / `response.output_text.done`
- `response.completed`

Codex 在 `codex-rs/codex-api/src/sse/responses.rs#L334-L342` 消费这些事件，并将其重新发布为内部事件对象供客户端（如 CLI UI）解耦使用：`delta` 类事件驱动流式文本渲染，而 `output_item.added/done` 等对象被转换后追加进后续请求的 `input`。

当首次推理产出 `type=reasoning` 和 `type=function_call` 两个完成项时，下一次请求必须在原 `input` 5 项之后精确追加三项（通过 `call_id` 配对工具调用与结果）：
1. `{"type": "reasoning", "summary": [{"type": "summary_text", "text": "..."}], "encrypted_content": "..."}`（注：原文示例 JSON 片段中 `summary` 数组省略了内层花括号，属博客排版笔误，结构语义为摘要文本对象数组）
2. `{"type": "function_call", "name": "shell", "arguments": "...", "call_id": "call_8675309..."}`
3. `{"type": "function_call_output", "call_id": "call_8675309...", "output": "..."}`

如此构造保证了**上一轮的完整 prompt 是新一轮 prompt 的精确前缀（exact prefix）**。当 Turn 结束、用户再发新消息时，Codex 同时把上一轮的 `assistant message`（`type=output_text`）和本轮新的 `user message`（`type=input_text`）追加到 `input` 末尾。

### 2.5 性能考量：二次方载荷、无状态 ZDR、前缀缓存与上下文压缩

**1. 二次方网络载荷 vs 无状态/ZDR 取舍**：
原文坦率确认：随着对话推进，每次发送给 Responses API 的 JSON 载荷总量呈**二次方（quadratic）增长**。Responses API 虽提供 `previous_response_id` 避免客户端重传历史，但 Codex 当时**刻意不使用它**，核心原因有二：
- 保持每次请求**完全无状态（stateless）**，简化服务端实现；
- 直接支持**零数据留存（Zero Data Retention, ZDR）**客户——服务端若为 `previous_response_id` 存储历史，将与 ZDR 冲突。

但 ZDR 客户并不会丧失跨轮利用专有推理状态的能力：推理项里的 `encrypted_content` 仍可由服务端解密继续使用——**OpenAI 持久化 ZDR 客户的解密密钥，但不持久化客户的数据**（详见 PR #642 与 PR #1641）。

**2. 前缀缓存（Prompt Caching）与线性采样**：
在工程权衡上，模型采样计算成本远高于网络传输成本，因此优化主靶心是采样而非 JSON 流量。命中 Prompt Caching 时，**采样计算从二次方降为线性**。由于缓存仅对**精确前缀匹配**生效（包括文本、图片与 `tools` 定义），原文列出了 Codex 中**三类典型缓存失效源（Cache Miss）**：
- 对话中途变更可用 `tools` 列表；
- 对话中途切换目标 `model`（实际上会改变服务端最终 prompt 中包含模型专属指令的项）；
- 原地修改沙盒配置、审批模式或当前工作目录（`cwd`）。

原文给出了两个极具教学价值的真实踩坑记录：
- **MCP 工具枚举乱序 Bug（PR #2611）**：早期支持 MCP 时未按确定顺序枚举工具，导致前缀变化、触发缓存失效。
- **MCP 动态通知陷阱**：根据 MCP 规范 `2025-11-25`，Server 可通过 `notifications/tools/list_changed` 在会话中途动态变更工具列表；长对话中若立即响应并重写 `tools`，将引发昂贵的缓存失效。

**3. 「追加而非原地修改」的变更策略**：
在可能的情况下，Codex 把中途配置变更转化为向 `input` 队尾追加新消息，以保全旧前缀：
- **沙盒或审批模式变更**：追加一条与初始 `<permissions instructions>` 格式一致的**新 `role=developer` 消息**（`codex.rs#L1037-L1057`）。
- **工作目录（`cwd`）变更**：追加一条与初始 `<environment_context>` 格式一致的**新 `role=user` 消息**（`codex.rs#L1017-L1035`）。

**4. 上下文压缩的两代演进**：
为防止单次 Turn 的数百次工具调用耗尽上下文窗口（注意窗口上限同时包含输入与输出 token），Codex 采取**压缩（Compaction）**策略——用更小的等价 item 列表替换原 `input`：
- **第一代（手工 `/compact`，PR #1527）**：用户手动触发 `/compact`，Codex 将当前对话连同摘要指令（`SUMMARY.md`）发给 Responses API，再用返回的 `assistant message` 文本摘要作为后续对话的新 `input`（`codex.rs#L1424`）。
- **第二代（自动 `/responses/compact`）**：Responses API 新增专用压缩端点 `/responses/compact`，返回可替代旧 `input` 的新 item 列表，其中包含一个特殊的 `type=compaction` 项，内含**不透明的 `encrypted_content`**，用于保留模型对原始对话的潜在理解（latent understanding）。如今当 token 数超过 `auto_compact_limit`（`codex.rs#L2558-L2560`）时，Codex 自动调用该端点完成压缩。

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：`OAI-01` 是一篇**工程架构与协议解剖文章**，全文**不包含**定量基准测试、吞吐/延迟压测或成本对比实验表。下表忠实记录原文中可核验的具体工程参数、真实缺陷案例与源码/PR 演进证据。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
| --- | --- | --- | --- | --- | --- |
| 二次方载荷与缓存线性化分析（定性结论） | 单次对话多轮请求至 Responses API | 无缓存 vs 命中精确前缀 Prompt Cache | 载荷 JSON 总量呈二次方增长；网络流量成本通常低于模型采样成本；缓存命中时采样降为线性 | `Performance considerations`（第 311–317 行） | 原文未给出具体请求数、token 数、缓存命中率、折扣比例或延迟测量数字，不可将其直接换算为固定账单降幅 |
| `AGENTS.md` 目录级聚合上限 | 从项目/Git 根目录逐层向下至 `cwd` 收集 `AGENTS.override.md`、`AGENTS.md` 等 | 默认配置 | 默认聚合字节上限为 `32 KiB` | `Building the initial prompt`（第 171 行） | 为默认工程配置值，可通过配置调整；不等同于最优指令长度实验结论 |
| MCP 工具枚举乱序 Bug（PR #2611） | Codex CLI 早期 MCP 工具接入 | 未固定顺序枚举 vs 修复后稳定顺序 | 乱序枚举会导致前缀不匹配并引发 Cache Miss（文中未披露修复前后命中率百分比） | `Performance considerations`（第 325 行） | 具体 PR 案例，仅证明「工具序列稳定性」是缓存前置条件；未量化线上影响面 |
| 无状态 ZDR 支持（PR #642、PR #1641） | 企业零数据留存配置下保留多轮推理能力 | 使用 `previous_response_id` 的有状态模式 | 放弃 `previous_response_id`，改靠服务端持久化客户解密密钥解密 `type=reasoning.encrypted_content` | `Performance considerations`（第 311–313 行） | 属架构契约与合规取舍说明，未报告性能或密钥管理延迟开销 |
| 压缩机制演进（PR #1527 → `/responses/compact`） | 长对话防止超过模型上下文窗口（输入+输出总和） | 手工 `/compact` + `SUMMARY.md` 文本摘要 | 演进为超 `auto_compact_limit` 时自动调用 `/responses/compact`，返回含 `type=compaction.encrypted_content` 的新 `input` | `Performance considerations`（第 334–336 行） | 原文未报告压缩后任务成功率、信息保留率、延迟或成本对比数据，也未公开 `auto_compact_limit` 具体阈值数值 |
| 本地 `--oss` 兼容端点支持（PR #8798） | 使用 `gpt-oss` 本地跑 Codex CLI | 云端 OpenAI Responses API | 兼容 Ollama `0.13.4+` 与 LM Studio `0.3.39+`，默认 `http://localhost:11434/v1/responses` | `Model inference`（第 72 行） | 仅验证协议兼容性，未给出本地模型代码修改质量或速度评测 |

### 3.2 原文图表与本地资产索引

- **本地附件总数**：`0`（`raw/openai/oai-01-unrolling-codex-agent-loop.md` 采集时未抓取原网页内嵌图片/SVG）。
- **原文正文中被文字引用的 5 处原网页插图位置**（本地缺图，精读时已据上下文在 2.1 与 2.3 中用 Mermaid 重绘等价结构）：

| 原文出现位置（行号） | 原文引导语 | 该图原本回答的问题 | 本地缺失状态 |
| --- | --- | --- | --- |
| 第 46 行 | `A simplified illustration of the agent loop looks like this:` | 展示用户输入 → 推理 → 工具调用 → 再次推理 → 最终回复的最小闭环 | 本地未存图（已重绘为 2.1 Mermaid） |
| 第 60 行 | `includes the messages and tool calls from previous turns:` | 展示同一对话多 Turn 累积时，历史消息与工具调用如何持续并入下一轮 prompt | 本地未存图 |
| 第 209 行 | `uses the JSON to derive the prompt for the model as follows` | 展示服务端将 `instructions`/`tools`/`input` 与服务端 `system` message 拼装的顺序 | 本地未存图（已重绘为 2.3 Mermaid） |
| 第 262 行 | `The resulting prompt used to sample the model as part of the subsequent query would look like this:` | 直观凸显「上一轮 prompt 是新一轮 prompt 的精确前缀」 | 本地未存图 |
| 第 305 行 | `the length of the input we send to the Responses API keeps increasing:` | 视觉化呈现跨 Turn 持续追加后 `input` 长度的阶梯/不断膨胀形态 | 本地未存图 |

### 3.3 重要外部链接与延伸资源

下表完整收录原文正文引用的 **46 个唯一外部参考链接**（不含文章自链、栏目/标签导航及行内示例端点代码串）。

| 类别 | 资源 / 标题 | URL | 在原文中的作用 |
| --- | --- | --- | --- |
| 官方产品 | Codex CLI 文档 | <https://developers.openai.com/codex/cli> | Codex CLI 产品入口 |
| 官方产品 | Introducing o3 and o4-mini | <https://openai.com/index/introducing-o3-and-o4-mini/> | Codex CLI 2025 年 4 月首次发布公告 |
| 官方产品 | Introducing gpt-oss | <https://openai.com/index/introducing-gpt-oss/> | `--oss` 本地运行开源模型说明 |
| 官方产品 | Codex Skills 文档 | <https://developers.openai.com/codex/skills/> | skills 概念与配置入口 |
| 官方产品 | Codex Custom Model Providers | <https://developers.openai.com/codex/config-advanced#custom-model-providers> | 自定义 Responses API 端点配置说明 |
| 开源仓库 | openai/codex 主仓 | <https://github.com/openai/codex> | 设计决策 Issues/PRs 归档入口 |
| API 文档 | Concepts: Tokens | <https://platform.openai.com/docs/concepts#tokens> | Token 概念解释 |
| API 文档 | Responses API 总览 | <https://platform.openai.com/docs/api-reference/responses> | 核心推理接口参考 |
| API 文档 | Responses Create | <https://platform.openai.com/docs/api-reference/responses/create> | `POST /v1/responses` 参数总表 |
| API 文档 | `instructions` 参数 | <https://platform.openai.com/docs/api-reference/responses/create#responses_create-instructions> | 系统/开发者指令字段说明 |
| API 文档 | `tools` 参数 | <https://platform.openai.com/docs/api-reference/responses/create#responses_create-tools> | 工具定义数组字段说明 |
| API 文档 | `input` 参数 | <https://platform.openai.com/docs/api-reference/responses/create#responses_create-input> | 输入 item 列表字段说明 |
| API 文档 | `previous_response_id` 参数 | <https://platform.openai.com/docs/api-reference/responses/create#responses_create-previous_response_id> | 有状态续接参数（Codex 未启用） |
| API 文档 | Responses Streaming (SSE) | <https://platform.openai.com/docs/api-reference/responses-streaming> | 全量 SSE 流事件清单 |
| API 文档 | Migrate to Responses (Statefulness) | <https://platform.openai.com/docs/guides/migrate-to-responses#4-decide-when-to-use-statefulness> | 有状态与 ZDR 取舍指南 |
| API 文档 | Prompt Caching Guide | <https://platform.openai.com/docs/guides/prompt-caching#structuring-prompts> | 精确前缀结构化建议 |
| API 文档 | Conversation State: Compaction | <https://platform.openai.com/docs/guides/conversation-state#compaction-advanced> | `/responses/compact` 使用指南 |
| API 文档 | Compacted Object Schema | <https://platform.openai.com/docs/api-reference/responses/compacted-object> | 压缩端点返回结构参考 |
| 开放规范 | Open Responses | <https://www.openresponses.org> | 跨厂商 Responses API 实现规范 |
| 开放规范 | LM Studio Open Responses | <https://lmstudio.ai/blog/openresponses> | LM Studio 0.3.39+ 兼容支持说明 |
| 开放规范 | MCP `list_changed` (2025-11-25) | <https://modelcontextprotocol.io/specification/2025-11-25/server/tools#list-changed-notification> | MCP 工具列表动态变更通知规范 |
| 背景资料 | Reddit: developer role 作用 | <https://www.reddit.com/r/OpenAI/comments/1hgxcgi/what_is_the_purpose_of_the_new_developer_role_in/> | 补充说明 `developer` 角色定位 |
| 背景资料 | Wikipedia: Server-sent events | <https://en.wikipedia.org/wiki/Server-sent_events> | SSE 协议基础说明 |
| 源码锚点 | `model_provider_info.rs#L141` | <https://github.com/openai/codex/blob/d886a8646cb8d3671c3029d08ae8f13fa6536899/codex-rs/core/src/model_provider_info.rs#L141> | ChatGPT 登录默认端点 |
| 源码锚点 | `model_provider_info.rs#L143` | <https://github.com/openai/codex/blob/d886a8646cb8d3671c3029d08ae8f13fa6536899/codex-rs/core/src/model_provider_info.rs#L143> | API Key 认证默认端点 |
| 源码锚点 | `config/mod.rs#L1474-L1483` | <https://github.com/openai/codex/blob/338f2d634b2360ef3c899cac7e61a22c6b49c94f/codex-rs/core/src/config/mod.rs#L1474-L1483> | 读取 `model_instructions_file` |
| 源码锚点 | `codex.rs#L279-L288` | <https://github.com/openai/codex/blob/338f2d634b2360ef3c899cac7e61a22c6b49c94f/codex-rs/core/src/codex.rs#L279-L288> | 回退使用模型内置 `base_instructions` |
| 源码锚点 | `gpt-5.2-codex_prompt.md` | <https://github.com/openai/codex/blob/e958d0337e98f6398771917867d7de689dab3b7a/codex-rs/core/gpt-5.2-codex_prompt.md> | 模型专属指令示例文件 |
| 源码锚点 | `codex.rs#L1387-L1415` | <https://github.com/openai/codex/blob/99f47d6e9a3546c14c43af99c7a58fa6bd130548/codex-rs/core/src/codex.rs#L1387-L1415> | 初始化 `input` 的 4 项预插逻辑 |
| 源码锚点 | `sandbox_mode/workspace_write.md` | <https://github.com/openai/codex/blob/1fc72c647fd52e3e73d4309c3b568d4d5fe012b5/codex-rs/protocol/src/prompts/permissions/sandbox_mode/workspace_write.md> | 沙盒模式提示词模板片段 |
| 源码锚点 | `approval_policy/on_request.md` | <https://github.com/openai/codex/blob/1fc72c647fd52e3e73d4309c3b568d4d5fe012b5/codex-rs/protocol/src/prompts/permissions/approval_policy/on_request.md> | 审批策略提示词模板片段 |
| 源码锚点 | `project_doc.rs#L37-L42` | <https://github.com/openai/codex/blob/99f47d6e9a3546c14c43af99c7a58fa6bd130548/codex-rs/core/src/project_doc.rs#L37-L42> | 多级 `AGENTS.md` 聚合逻辑 |
| 源码锚点 | `skills/model.rs#L6-L13` | <https://github.com/openai/codex/blob/99f47d6e9a3546c14c43af99c7a58fa6bd130548/codex-rs/core/src/skills/model.rs#L6-L13> | Skill 元数据结构 |
| 源码锚点 | `skills/render.rs#L20` | <https://github.com/openai/codex/blob/99f47d6e9a3546c14c43af99c7a58fa6bd130548/codex-rs/core/src/skills/render.rs#L20> | Skill 使用说明渲染 |
| 源码锚点 | `environment_context.rs#L51-L71` | <https://github.com/openai/codex/blob/99f47d6e9a3546c14c43af99c7a58fa6bd130548/codex-rs/core/src/environment_context.rs#L51-L71> | 拼装 `<environment_context>` |
| 源码锚点 | `sse/responses.rs#L334-L342` | <https://github.com/openai/codex/blob/2a68b74b9bf16b64e285495c1b149d7d6ac8bdf4/codex-rs/codex-api/src/sse/responses.rs#L334-L342> | 消费 SSE 并转译内部事件 |
| 源码锚点 | `codex.rs#L1037-L1057` | <https://github.com/openai/codex/blob/99f47d6e9a3546c14c43af99c7a58fa6bd130548/codex-rs/core/src/codex.rs#L1037-L1057> | 沙盒/审批变更追加 developer 消息 |
| 源码锚点 | `codex.rs#L1017-L1035` | <https://github.com/openai/codex/blob/99f47d6e9a3546c14c43af99c7a58fa6bd130548/codex-rs/core/src/codex.rs#L1017-L1035> | `cwd` 变更追加 user 消息 |
| 源码锚点 | `SUMMARY.md`（旧版） | <https://github.com/openai/codex/blob/e2c994e32a31415e87070bef28ed698968d2e549/SUMMARY.md> | 早期手工 `/compact` 摘要指令 |
| 源码锚点 | `codex.rs#L1424`（旧版） | <https://github.com/openai/codex/blob/e2c994e32a31415e87070bef28ed698968d2e549/codex-rs/core/src/codex.rs#L1424> | 用摘要消息替换 `input` |
| 源码锚点 | `codex.rs#L2558-L2560` | <https://github.com/openai/codex/blob/99f47d6e9a3546c14c43af99c7a58fa6bd130548/codex-rs/core/src/codex.rs#L2558-L2560> | `auto_compact_limit` 自动触发点 |
| GitHub PR | PR #8798 | <https://github.com/openai/codex/pull/8798> | 支持 Ollama 0.13.4+ 本地 `--oss` |
| GitHub PR | PR #642 | <https://github.com/openai/codex/pull/642> | ZDR 支持改动之一 |
| GitHub PR | PR #1641 | <https://github.com/openai/codex/pull/1641> | ZDR 支持改动之二 |
| GitHub PR | PR #2611 | <https://github.com/openai/codex/pull/2611> | 修复 MCP 工具枚举乱序导致的缓存失效 |
| GitHub PR | PR #1527 | <https://github.com/openai/codex/pull/1527> | 引入早期手工 `/compact` 命令 |

## 4. 产品与 UX 视角提炼

1. **清晰的回合控制权交接信号**：软件代理的「结果」往往散落在本地文件系统的修改里，用户很容易不知道它是否还在后台工作。Codex 约定每个 Turn 严格以一条 `assistant message` 结束，并在界面上**把输入焦点交回 composer**——用一致的视觉信号告知「控制权回到你手上」。同样值得注意的是，这条结束消息可能是答案，也可能是 Agent 发起的追问。
2. **协议事件与 UI 渲染层解耦**：服务端吐出的 SSE 原始事件不直接耦合终端界面，而是由底层转换为内部事件对象（例如 `output_text.delta` 推给流式展示，`output_item.added/done` 沉淀为状态历史）。这使得同一套 Codex Harness 得以同时支撑 CLI、VS Code 扩展与云端形态。
3. **上下文管理从「用户运维负担」下沉为「后台自动能力」**：要求用户在窗口将满时记住输入 `/compact`，本质上是把底层的 token 容量约束转嫁给了用户心智。Codex 从 PR #1527 的手工 `/compact` 演进到超过 `auto_compact_limit` 自动调用 `/responses/compact`，体现了将资源管理无感化的产品演进。
4. **指令分层符合直觉但需有体量刹车**：通过 `$CODEX_HOME` 全局覆盖 → 仓库根 → 子目录逐级叠加 `AGENTS.override.md` 与 `AGENTS.md`（越近越具体），非常契合 monorepo 多团队协作习惯；同时用默认 `32 KiB` 的上限防止项目规范文件无限制吞噬工作窗口。
5. **权限边界必须诚实告知用户**：虽然 Codex CLI 默认对内置 `shell` 工具套用了沙盒与审批策略，但 MCP 工具并不在同一个沙盒边界内。在产品心智上，如果用户误以为「开了沙盒 = 所有接进来的工具都安全」，就会出现严重的安全预期错位。

## 5. 工程与生产落地提炼

1. **把「前缀不变性（Append-Only）」写成代码审查红线**：
   - 将所有工具定义（含动态接入的 MCP 工具）按**确定性顺序**序列化，并在 CI 中加回归测试（防重演 PR #2611）。
   - 对 MCP `notifications/tools/list_changed` 等运行时热更新通知，切忌在长会话中途盲目改写 `tools` 数组；需要权衡「即时可见新工具」与「长前缀缓存失效成本」。
   - 会话中途环境变化（工作目录、沙盒权限、审批模式）一律**向 `input` 末尾追加新消息**声明覆盖，而不是原地回改开头第 1、4 条消息。
2. **严守 `function_call` / `function_call_output` 与 `reasoning` 的原样回填契约**：
   - 必须通过 `call_id` 精确配对工具调用与结果，并把 `type=reasoning`（含 `summary` 与 `encrypted_content`）按原结构带回，否则模型在下一微循环里会丢失内部推理连续性。
3. **在「无状态」与「带宽」之间按合规边界选型**：
   - 若面向 ZDR 或需要多副本无状态负载均衡，不要依赖服务端会话状态（如 `previous_response_id`），改为客户端持有历史 + 服务端托管加密密钥的 `encrypted_content` 模式。
   - 不要过早为了省 JSON 上传带宽而破坏无状态架构——按原文工程判断，通常模型采样计算远贵于网络传输。
4. **把 `instructions` / `tools` / `input` 视为分层契约，勿误以为客户端掌控全部前缀**：
   - 服务端会注入受其掌控的 `system` message 并固定排在 `tools` 与 `instructions` 之前。切换 `model` 会连带替换模型专属指令项，天然导致缓存失配，因此**会话中途切换模型应被视为一次昂贵的缓存重置事件**。
5. **用开放协议抽象推理网关**：
   - 围绕 Responses API（Open Responses）规范抽象 Provider，可以零改动循环逻辑地切换官方云端、企业 Azure、ChatGPT 登录态乃至本地 Ollama / LM Studio，大幅降低模型迁移与私有化部署成本。
6. **区分「内置工具沙盒」与「外部工具信任边界」**：
   - 在代码与安全评审中显式标注：Codex 的 `<permissions instructions>` 与沙盒仅包裹 `shell` 工具。生产系统接入任何第三方 MCP Server 时，必须为其单独设计权限隔离、审批与出站审计。

## 6. 原文局限、隐含前提与未决问题

1. **缺乏任何量化数据支撑**：原文断言「采样成本通常主导网络成本」「命中缓存后采样从二次方降为线性」「MCP 乱序导致缓存失效」，但未提供任何实际延迟、缓存命中率、token 账单或网络传输占比数据。读者无法判断在什么上下文长度或工具调用轮数下，二次方网络上传（尤其带大文件输出或截图时）会开始变成瓶颈。
2. **「追加覆盖旧指令」的语义冲突风险未展开**：当沙盒/审批模式或 `cwd` 变化时，Codex 在 `input` 末尾追加新的 `<permissions instructions>` 或 `<environment_context>`。原文未说明：**如果旧消息仍在窗口里，模型是否偶尔会遵循旧的权限或旧路径？** 以及压缩（Compaction）后，哪一份状态会被保留？
3. **不透明压缩（`type=compaction`）的可观测性与可验证性黑盒**：`/responses/compact` 返回的 `encrypted_content` 是不透明加密块，这意味着工程师无法直接审查「压缩后究竟保留了哪些约束、丢弃了哪些文件修改记录或失败假设」。原文也未公布 `auto_compact_limit` 的默认值、触发策略或压缩失败时的降级路径（是否回退到手工摘要 prompt）。
4. **单次 Turn 终止与异常控制缺失**：原文只展示了理想路径（模型最终发 `assistant message` 结束 Turn）。对于**工具执行超时/失败重试、死循环防护（连续 N 次重复调用）、用户中途打断、进程崩溃恢复**，本文均未涉及。
5. **MCP 动态工具变更只有「警告」没有「解法」**：原文指出响应 `notifications/tools/list_changed` 会造成昂贵缓存失效，但未交代 Codex CLI 当时最终是忽略该通知、延迟到下次压缩再刷新，还是采用其他折中方案。
6. **加密推理密钥托管的信任边界**：文中轻描淡写提到「OpenAI 持久化 ZDR 客户的解密密钥，但不持久化数据」。对高度敏感企业客户而言，这一设计的密钥轮换周期、跨会话/跨租户隔离以及密钥吊销后历史 Thread 的可读性均未说明。
7. **采集稿缺图与示例代码微小笔误**：本地采集未保留 5 张原图；且原文第 242–245 行 JSON 示例的 `summary` 数组缺少 `{}` 包裹对象键值对，若开发者直接照抄解析会报语法错误。

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **[01-全景全书](../../../docs/01-全景全书.md)**：
  - 导言对照表（第 63 行）准确标注了 `OAI-01`（Codex 与 Responses API 循环）与 `OAI-12`（托管 Harness）的分工。
  - [2.1](../../../docs/01-全景全书.md#sec-2-1)（第 213–219 行）借 `OAI-01` 引入 Agent Loop 概念，并区分了「逻辑历史」「客户端传输数据」「服务端重算前缀」三个量（同时用全书自建的 $S=4,000, d=1,000, N=60$ 算例说明二次方累计输入与缓存折算）。
  - [2.2](../../../docs/01-全景全书.md#sec-2-2)（第 224、235 行）引用 `OAI-01` 辅助说明工具顺序/历史改写会破坏复用，以及 Codex CLI 通过队尾追加新消息而非回改旧消息来声明环境变更。
  - [2.4](../../../docs/01-全景全书.md#sec-2-4)（第 267、273 行）提及 `responses.compact` 与低频重建前缀的治理分层。
  - [2.5](../../../docs/01-全景全书.md#sec-2-5)（第 294 行）简要引用 `OAI-01` 说明历史如何进入下一轮请求。
  - 索引表（第 1100 行）正确登记了 `OAI-01` 的归档链接与核心关键词。
- **[02-产品精要](../../../docs/02-产品精要.md)**：
  - [4.4](../../../docs/02-产品精要.md#sec-4-4)（第 214 行）用半句话提到 `OAI-01` 介绍在有限窗口内压缩历史对话，并准确划出边界——上下文压缩不能证明文件已落盘或消息已送达。
- **[03-工程精要](../../../docs/03-工程精要.md)**：
  - [2.1](../../../docs/03-工程精要.md#sec-2-1)（第 106 行）用一句话引用 `OAI-01` 说明一次对话会被拆成多次推理与工具调用，引出「先减无用输入、再做稳定前缀」的双路径。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · [2.4](../../../docs/01-全景全书.md#sec-2-4)（第 273 行）——概念混淆待修正**：正文写「OpenAI `responses.compact` 保留不透明加密推理项」。**核查原文发现**：`OAI-01` 明确区分了两种带 `encrypted_content` 的 item——其一是推理步骤产出的 `type=reasoning`（供 ZDR 下跨轮延续专有推理状态），其二是 `/responses/compact` 返回的 `type=compaction`（保留模型对原始对话的潜在理解）。把后者统称为「加密推理项」会混淆生命周期与协议对象。
2. **`01-全景全书` · [2.2](../../../docs/01-全景全书.md#sec-2-2)（第 235 行）——角色口径与前提微偏**：正文写「中途修改工作目录、审批模式或沙盒标志时直接改写开头的 Developer Message（Codex CLI 的做法是严禁回改旧消息，而是以新消息追加在队尾声明环境变更）」。**核查原文发现**：只有沙盒与审批模式（`<permissions instructions>`）是 `role=developer`；**工作目录（`<environment_context>`）实际上是 `role=user`**。且原文措辞是 `When possible`，并非绝对禁令，同时补充了另外两个缓存杀手：`tools` 变更与切换 `model`（改变服务端第 3 项）。
3. **`01-全景全书` · [2.1](../../../docs/01-全景全书.md#sec-2-1)（第 217–219 行）——建议标明算例出处边界**：该处 $S=4,000, d=1,000, N=60$ 及「缓存单价 1/10」的算例是全书自行推导的教学示例，`OAI-01` 原文并未给出这些具体数值，建议加注以免读者误引为 OpenAI 实测数据。
4. **`01-全景全书` · [1.1](../../../docs/01-全景全书.md#sec-1-1)（第 76 行）——映射引用偏宽**：该句将 `OpenAI（01、12）` 并列为「非 Agent / Workflow / Autonomous Agent」分类来源，但 `OAI-01` 实际聚焦于单 Agent 循环与 Codex Harness 边界，并未讨论 Workflow 与 Autonomous Agent 的对比谱系，建议仅引用 `OAI-12` 或补充说明。
5. **`01-全景全书` · 第 2/4/7 章 & `03-工程精要` · [2.1](../../../docs/03-工程精要.md#sec-2-1)——缺失 4 项高价值工程契约**：
   - **服务端 Prompt 拼装顺序**（`system` → `tools` → `instructions` → `input`）与四级角色权重（`system > developer > user > assistant`）；
   - **`input` 初始 4 项预插结构**（含 `AGENTS.override.md`/`AGENTS.md` 默认 `32 KiB` 上限与 skills 元数据注入）；
   - **MCP 沙盒安全盲区**：Codex 沙盒仅约束内置 `shell` 工具，**MCP 等外部工具不受其沙盒保护**（`01-全景全书` 第 7 章和 `03-工程精要` 授权/沙盒章节均值得显式收录）；
   - **MCP `notifications/tools/list_changed` 与 PR #2611 乱序 Bug**，以及 **ZDR 解密密钥持久化模型**（PR #642/#1641）与开放端点矩阵（ChatGPT / API Key / `--oss` Ollama & LM Studio / Azure）。
6. **`02-产品精要` · [4.4](../../../docs/02-产品精要.md#sec-4-4)（第 214 行）——产品细节写得过浅**：仅用半句带过压缩，未吸收 `OAI-01` 中的三项具体产品交互设计：回合终止信号与输入焦点回收、SSE 流事件与 UI 内部事件解耦、以及压缩从手动 `/compact` 到 `auto_compact_limit` 自动触发的演进。
7. **`03-工程精要` · [2.1](../../../docs/03-工程精要.md#sec-2-1)（第 106 行）——缺乏协议层落点**：对 `OAI-01` 仅一句话带过，未给出 `previous_response_id` vs 无状态 ZDR 取舍、`call_id` 配对与 `encrypted_content` 原样回填契约、以及 `/responses/compact` 替代 `SUMMARY.md` 摘要的落地细节。

## 8. 互动学习素材雏形

### 反例场景：一次「好心」的工具热更新让账单翻倍
某团队把 Codex 式 Agent 接到内部 MCP 平台。为了「实时反映工具能力」，服务端每 30 秒推送一次 `notifications/tools/list_changed`，客户端立刻按 Python `set` 遍历后的无序列表重建 `tools` 字段，同时在 `input` 第 1 条 `<permissions instructions>` 里顺手原地更新当前 `cwd` 与审批状态。上线后功能完全正常，但长会话首字延迟飙升、输入计费翻倍。
**定位原因**：同时踩中了 `OAI-01` 警示的三个前缀缓存杀手——中途改写 `tools`、工具序列化无序（类似 PR #2611）、原地修改队首历史消息。正确做法是：固定工具序列化顺序、评估是否延迟应用 `list_changed`、并将环境/权限变更改为队尾追加新消息。

### 证据判断题
**题目**：以下说法中，哪一项**可以被 `OAI-01` 原文直接证实**？
- A. 开启 Codex CLI 的 `workspace_write` 沙盒后，所有通过 `config.toml` 接入的 MCP 工具都会被同一沙盒隔离文件与网络访问。
- B. 启用 Zero Data Retention（ZDR）的客户必须放弃使用 `previous_response_id`，且因此完全无法在多轮工具调用间延续模型专有推理状态。
- C. OpenAI 的 `/responses/compact` 接口返回一个包含不透明 `encrypted_content` 的 `type=compaction` 项，用来替代原 `input` 并保留模型对原对话的潜在理解。
- D. 原文实测显示，命中 Prompt Caching 后长对话的输入费用固定下降 90%。

**答案与解析**：**C 正确**。
- A 错：原文明确警告 `<permissions instructions>` 沙盒**仅适用于 Codex 内置 `shell` 工具**，MCP 工具不受其沙盒限制。
- B 错：ZDR 确实与 `previous_response_id` 冲突，但客户可通过 `type=reasoning` 中的 `encrypted_content` 保留推理状态（服务端仅持久化解密密钥，不持久化客户数据）。
- C 对：与原文第 336 行表述完全一致。
- D 错：`OAI-01` 全文无任何折扣百分比或账单实测数字（90% 等数字出自后续其他文章，不能张冠李戴到 `OAI-01`）。

### 可动手小练习（15 分钟）
用任意支持 Responses API 或兼容接口的客户端跑一段 3 次微循环的模拟脚本（固定 1 轮 `shell` 调用 + 1 轮 `assistant` 收尾），记录每次请求 JSON 的字节数组成：
1. 在第 2 次请求时，检查第 1 次请求的 `system/tools/instructions/input` 是否构成第 2 次的**逐字节精确前缀**；
2. 故意打乱 `tools` 数组顺序或修改第 1 条 `developer` 消息里的时间戳，观察接口返回的缓存命中字段（若有）如何变化；
3. 再改为「不在队首改 `cwd`，而是在队尾追加 `<environment_context>` 新 `user` 消息」，比较前后两次的字节前缀共享长度。

## 9. 2026-12 终局回望校准

> **校准评级**：`T1-高漂移/早期奠基或被显式修正` ｜ 站在 `2026-12` 回看，`OAI-01` 是 OpenAI 2026 年工程叙事的**循环解剖原点**：它首次把无状态循环、前缀缓存不变量与双类加密项摊在台面，但其早期围绕本地 CLI 的默认边界（`32 KiB` 单体 `AGENTS.md`、手工/独立压缩、直连 MCP 无沙盒、工程师盯终端）已在 `2026-02` 至 `2026-09` 被自家 `OAI-02/03/04/06/08/09/12` 系统修正或收敛。

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **极简循环内核与严格状态契约**：单次 Turn 内可嵌套成百上千次「推理 ↔ 工具调用」微循环，但控制权交接信号统一收敛为 `assistant message`；`reasoning`（含 `encrypted_content`）与 `call_id` 配对的工具结果必须原样回填，不可随意裁剪或改写角色。
2. **Append-Only 前缀不变性与定序序列化**：只要服务端仍依赖前缀 KV 缓存，计算与计费成本便由「逐字节精确前缀」主宰。工具定义乱序（`PR #2611`）、会话中途热更新 `tools`、原地回改队首 `<permissions instructions>`/`<environment_context>` 或中途切换 `model`，在年底依然是跨厂商共通的高杠杆缓存杀手。
3. **合规无状态优先于省上传带宽**：面向 ZDR 或无状态多副本扩缩容时，客户端持有 `input` + 服务端托管解密密钥的 `encrypted_content` 仍比强绑定服务端会话（`previous_response_id`）更易审计与迁移。
4. **开放推理协议与事件解耦**：以 Responses API 抽象底层端点、将 SSE 流事件翻译为内部事件再驱动 CLI/IDE/云端 UI，是后续 `OAI-07` 嵌入式平台化与 `OAI-12` 托管运行时的共同前提。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

`OAI-01` 的多条早期工程默认项并未「写错」，而是停留在 `2026-01` 本地单机 CLI 的阶段边界，随后被 2026 年 5 条厂内跃迁显式修正或收窄；同时 `OAI-08` 补充的量化缓存规则已带有模型代际失效提示（仅限 GPT-5.6 之前），跨代升级后须重新实测。

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
| --- | --- | --- | --- |
| 仓库指令靠分层 `AGENTS.md`（默认聚合上限 `32 KiB`） | 单体仓初期、人工维护规范文件 | **已修正**：易膨胀腐烂并侵蚀窗口；演进为约 `100` 行地图式 `AGENTS.md` 渐进披露指向结构化 `docs/`，配 CI Linter 与 `doc-gardening` Agent 自动维护 | [OAI-02](../openai/OAI-02-harness-engineering.md) · [OAI-09](../openai/OAI-09-eval-skills.md) |
| 上下文压缩靠手工 `/compact`（`PR #1527`）或仅靠独立 `/responses/compact` | 早期客户端自拼循环、需显式控制压缩点 | **已收敛为双模式**：升级为流内自动 Server-side compaction + 独立 `/responses/compact` 并行，作为长程任务默认原语；需严分 `type=reasoning` 与 `type=compaction` | [OAI-03](../openai/OAI-03-skills-shell-compaction.md) · [OAI-04](../openai/OAI-04-responses-api-computer-env.md) · [OAI-12](../openai/OAI-12-introducing-agents-api.md) |
| 仅提示「别破坏前缀」，未给路由键、步长与保留期契约 | 早期无量化缓存治理指南 | **已补强但需按代际重测**：`OAI-08` 补齐 `1,024/128` 门槛、`prompt_cache_key`（案例命中 `60%→87%`）、`allowed_tools` 局部裁剪与 `24h` 扩展缓存，但**明确仅限 GPT-5.6 之前**，新模型必须重测门槛与默认值 | [OAI-08](../openai/OAI-08-prompt-caching-201.md) |
| 内置 `shell` 受沙盒约束，外部 MCP 工具直连自管护栏 | 本地 CLI 信任边界、`2026-01` 尚未托管代理 | **已收窄并外移凭据**：裸直连 MCP 的 token 暴露与无沙盒盲区，已被宿主页动态工具 `linear_graphql`（隔离原始 `LINEAR_API_KEY`）、Sidecar `domain_secrets` 与 Agents API `vault_ids` + 合作沙箱/VPC 体系替代 | [OAI-03](../openai/OAI-03-skills-shell-compaction.md) · [OAI-04](../openai/OAI-04-responses-api-computer-env.md) · [OAI-06](../openai/OAI-06-codex-orchestration-symphony.md) · [OAI-12](../openai/OAI-12-introducing-agents-api.md) |
| 开发者自拼循环/容器，工程师肉眼盯 `3–5` 个并发终端 Turn | 单机交互式编码阶段 | **控制面与交付形态均已上移**：编排层上移到 Linear 交付物看板与无数据库守护进程 Symphony；运行时上移到随模型版本化演进的托管 Agents API（Public Beta），同时保留开源 Codex 可审计 | [OAI-06](../openai/OAI-06-codex-orchestration-symphony.md) · [OAI-12](../openai/OAI-12-introducing-agents-api.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
| --- | --- | --- | --- |
| [Anth-03 · 如何为 Agent 设计有效的上下文](../anthropic/Anth-03-effective-context-engineering-for-ai-agents.md) | Anthropic · `2025-09-29` | **分歧**：同认 Context Rot 渐进退化与按需取证，但 Anthropic 推崇最轻安全的 Tool Result Clearing + 显式摘要（含最近访问 5 文件），与 OpenAI 不透明加密 `type=compaction` 路线相反 | 重审计、需人工审阅压缩丢了什么时选显式摘要；重 ZDR 合规与无状态高密度延续时选加密压缩 |
| [Anth-13 · 用沙箱减少 Claude Code 的权限弹窗](../anthropic/Anth-13-claude-code-sandboxing.md) | Anthropic · `2025-10-20` | **共识**：均承认单靠审批弹窗不可持续；Anthropic 用 OS 级 `bubblewrap`/Seatbelt + 外置代理把凭据留在沙盒外，直接补齐了 `OAI-01` 中 MCP 脱离沙盒的隐患 | 本地工具链优先上 OS 级双隔离 + 代理换票，不要把「开了 Bash 沙盒」误判为「所有 MCP 都安全」 |
| [Anth-11 · 托管 Agent 如何扩展与恢复](../anthropic/Anth-11-managed-agents.md) | Anthropic · `2026-04-08` | **同构收敛**：两者均走向「无状态 Harness + 外部化恢复」；`Anth-11` 以可查询外部事件日志（Session Log）配专属 MCP Proxy 隔离会话凭据，早半年印证了 `OAI-12` 的托管演进方向 | 需要崩溃精确续跑与外部审计事件流时，优先把会话日志从 Harness 进程内存彻底外移 |
| [DS-15 · DeepSeek-V4 技术报告：高效处理百万 Token 上下文](../deepseek/DS-15-paper-deepseek-v4.md) | DeepSeek · `2026-04-27` | **路线分歧**：OpenAI 靠 API 层不透明压缩对抗窗口限制；DeepSeek 在模型与存储层压缩 KV（CSA/HCA + SWA 分档），并在工具调用场景跨用户轮全程保留 `<think>`，尽量避免摘要失真 | 自托管/开源栈或重度长程推理任务可保留完整思考链+硬件压缩；闭源 API 栈则重点调优压缩阈值与前缀缓存 |
| [DS-19 · DeepSeek Harness（DSH）中文架构手册](../deepseek/DS-19-dsh-architecture-handbook.md) | DeepSeek · `2026-12-20` | **反例对比**：`OAI-01` 是单循环硬编码契约，而 DSH 通过插件化 Seam（如 `ctx.compaction`、`ctx.sandbox`）解耦一切核心能力，压缩生命周期事件（`compaction/start|summary|end`）设为 `log-only` | 单一编码产品快迭代可抄 Codex 极简循环；需同时扩展多端、多后端与热重载的开放平台更适合 DSH 插件边界 |

> **厂内完整演进脉络**：详见 [OpenAI 体系纵深报告](../../vendors/02-OpenAI-体系纵深与平台演进.md)（重点追踪 `OAI-01 → 02/03/04/06/08/09/12` 的平台化与安全收敛链条）。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

#### Pass-1「待跨篇复核问题」逐条解答

1. **解答问题 1（与 `OAI-03` / `OAI-08` 对照）**：后续 OpenAI 并没有推翻 `OAI-01` 的无状态循环，而是在其上叠加三层增强：`OAI-03` 新增流内自动 Server-side compaction 与托管容器；`OAI-08` 补充非前缀元数据路由（`prompt_cache_key` 使案例命中率 `60%→87%`、`allowed_tools` 局部裁剪不击穿缓存）、`1,024/128` 匹配粒度与 `24h` GPU 本地 KV 扩展缓存（原文强调仅存 KV 投影不落盘原文，且**自 `gpt-5.5` 起默认 `24h`**）。需要注意：`OAI-08` 的门槛与路由细则明确标注仅适用于 GPT-5.6 之前，升代后必须重测。
2. **解答问题 2（与 `OAI-04` / `OAI-12` 对照）**：`OAI-01` 中「`shell` 有沙盒、MCP 无沙盒」的割裂，随后在两条路径被收敛：一是**凭据外移代理**（`OAI-03/04` 的 Sidecar `domain_secrets` 占位符注入、`OAI-06` 的宿主 `linear_graphql` 隔离 `LINEAR_API_KEY`、`OAI-12` 的 `vault_ids`）；二是**统一容器/环境边界**（`OAI-04` 托管容器工作区 + `OAI-12` 可选托管沙箱、VPC/自托管或 9 家合作沙箱），同时用保缓存 Tool Search 解决大规模工具列表带来的前缀膨胀。
3. **解答问题 3（与 `Anth-03` / `Anth-11` / `DS-14`/`DS-15`/`DS-19` 对照）**：三家形成了清晰的三角权衡——OpenAI（`OAI-01/03/04/12`）选择**高密度不透明加密 `compaction`**，利好 ZDR 与模型对齐恢复，但可观测性与人工纠偏最弱；Anthropic（`Anth-03/11`）选择**轻量 Tool Result Clearing + 显式可读摘要 + 外部事件日志**，牺牲部分压缩密度换取可审计与崩溃可重放；DeepSeek（`DS-14/15/19`）从 `DS-14`「仅工具回包保留思考」演进到 `DS-15`「工具场景跨用户轮全程保留 `<think>` + 底层 KV 压缩」，并用 `DS-19` 插件 Seam 把压缩事件沉淀为 `log-only` 可观测记录。
4. **解答问题 4（与 `OAI-02` / `OAI-09` 对照）**：`OAI-02` 把 `OAI-01` 易膨胀的 `32 KiB` 单体 `AGENTS.md` 压成约 `100` 行「目录地图」，把具体规范下沉到结构化 `docs/` 并配 CI 新鲜度校验与后台 `doc-gardening` Agent；`OAI-09` 则把 `SKILL.md` 的触发与执行拆成 `Outcome / Process / Style / Efficiency` 四类目标，配 `10–20` 条含负向对照的提示词 CSV、`codex exec --json` 确定性检查与 Rubric 评分，直接修补了早期指令堆砌与隐式误触发风险。

#### 升级后「一全两精」与跨厂综合落位

- **一全两精锚点**：`01-全景全书` [1.1](../../../docs/01-全景全书.md#sec-1-1) · [2.1](../../../docs/01-全景全书.md#sec-2-1) · [2.2](../../../docs/01-全景全书.md#sec-2-2) · [2.4](../../../docs/01-全景全书.md#sec-2-4) ｜ `02-产品精要` [4.4](../../../docs/02-产品精要.md#sec-4-4) ｜ `03-工程精要` [2.1](../../../docs/03-工程精要.md#sec-2-1)
- **跨厂综合锚点**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

#### 互动学习模块提案

- **模块名**：**「前缀缓存杀手实验室（Prefix Diff & Cost Simulator）」**
- **用户操作**：用户在一个模拟 30 轮工具调用的 Codex/Responses 请求构造器上自由拨动 4 个开关——① `tools` 数组顺序（确定性排序 vs 随机集合遍历）、② MCP `list_changed` 应用策略（立即热改 vs 延迟到压缩后）、③ 环境变化写法（原地回改队首 `<environment_context>` vs 队尾追加新 `user` 消息）、④ 压缩方式（显式文本摘要 vs `type=compaction` 模拟块）——并点击「单步推进 / 一键跑完 30 轮」。
- **观察到的认知反转**：右侧实时高亮「逐字节共享前缀」与「被击穿的 KV 区段」，用户会直观看到——**同样多传了 500 Token、同样完成 30 轮任务，一次「看起来无害」的队首时间戳改动或工具乱序，会让账单与首字延迟从线性陡升为近似二次方**；而「队尾追加」虽然历史变长，反而比「原地保持整洁」省钱且更快。
