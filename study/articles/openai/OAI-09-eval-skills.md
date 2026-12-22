---
id: "OAI-09"
vendor: "OpenAI"
title_zh: "如何系统地评测 Agent Skills"
title_en: "Testing Agent Skills Systematically with Evals"
published_at: "2026-02-11"
era: "E3 (2026.02–2026.06)"
kind: "engineering"
domains:
  - "D6-评测与自进化飞轮"
  - "D4-工具与技能接口"
  - "D7-安全沙盒与授权遏制"
official_url: "https://developers.openai.com/blog/eval-skills"
raw_path: "raw/openai/oai-09-eval-skills.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# OAI-09 · 如何系统地评测 Agent Skills

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 如何系统地评测 Agent Skills |
| 英文原题 | Testing Agent Skills Systematically with Evals |
| 厂商 | OpenAI |
| 发布日期与代际 | 2026-02-11 · E3 (2026.02–2026.06) |
| 资料类型 | `engineering`（官方技术博客 / 工程操作指南） |
| 架构域 | `D6-评测与自进化飞轮`、`D4-工具与技能接口`、`D7-安全沙盒与授权遏制` |
| 官方原文外链 | <https://developers.openai.com/blog/eval-skills> |
| 本地原文链接 | [原文](../../../raw/openai/oai-09-eval-skills.md)（共 762 行 / 33,572 B） |
| 本地附件/图表 | 无本地图片附件（`assets_count: 0`；含 CSV、JSON Schema、SKILL.md 及六语言最小评测脚本代码块） |
| 现行三书映射 | [01-全景全书.md](../../../docs/01-全景全书.md#sec-4-3)（`4.3`、`6.5`；正文行 479、486、653、772、1108）· [02-产品精要.md](../../../docs/02-产品精要.md#sec-10-2)（`10.2`；正文行 466）· [03-工程精要.md](../../../docs/03-工程精要.md#sec-5-1)（`5.1`；正文行 351） |

---

## 1. 30 秒导读与问题语境

在迭代 Codex 等 Agent 的 Skill（技能）时，团队最常见的困境是**分不清“真的变好了”还是“只是行为变了”**：一版感觉更快，另一版似乎更稳，随后悄无声息地冒出回归（regression）——技能干脆不触发、漏掉必做步骤，或在仓库里留下多余文件。

OpenAI 这篇工程博客把 Skill 明确归类为**“有组织的提示词与指令集合（organized collection of prompts and instructions）”**，因此主张用评测其他 LLM 应用提示词的方式来系统化评测它，把“感觉更好（vibes）”换成可跨版本对比的证据。原文给出了一条简洁的评测公式：

> **一条 Eval = 提示词（prompt）→ 捕获的运行结果（trace + artifacts）→ 一小组检查项（small set of checks）→ 可随时间对比的分数（score）**

从形式上看，Agent Skill 的 eval 很像**轻量级端到端测试**：运行 Agent、记录实际发生的过程、再用规则与结构化评分检查结果。全文以一个刻意最小化、有明确立场（opinionated）的示例技能 `setup-demo-app`（用 Vite + React + TypeScript + `@tailwindcss/vite` 搭建带固定目录结构的演示应用）贯穿 8 个小节，演示了一套从零建立到逐步演进的完整闭环：

1. **先定义可测量的成功标准**（四类目标：Outcome / Process / Style / Efficiency）；
2. **编写带清晰边界的 `SKILL.md`**（强调 `name`、`description` 与明确的 Definition of done）；
3. **手动触发暴露隐含假设**（触发假设、环境假设、执行假设），再切到 `codex exec` 做可脚本化复现；
4. **构建 10–20 条针对性提示词 CSV**（显式触发、隐式触发、带领域上下文触发、负向对照）；
5. **用 `codex exec --json` 采集 JSONL 事件流并跑确定性检查器**（检查真实发生的过程与产出文件）；
6. **用第二趟 `codex exec --output-schema` 执行基于 Rubric 的定性/风格评分**；
7. **按风险逐步扩展**（命令次数防抖动/死循环、Token 预算、构建检查、运行时冒烟、仓库清洁度、沙盒与权限回归）。

全文没有任何定量基准实验或模型对比数据，它的价值在于把“如何给 Codex Skill 做工程级回归验证”沉淀为**开箱可抄的流程、事件协议与多语言参考实现**。

---

## 2. 原文核心架构与机制拆解

### 2.1 端到端 Skill 评测闭环架构

原文 1–7 节构成一条从“定义标准”到“回归扩面”的渐进式流水线，核心特征是**双通道判定**（确定性轨迹/文件断言在前，结构化 JSON Schema Rubric 在后）与**失败驱动扩集**（每次人工修复都沉淀为 CSV 中的新回归样例）。

```mermaid
flowchart TD
    S1["1. 定义四类成功标准<br/>(Outcome / Process / Style / Efficiency)"] --> S2["2. 创建 Skill 目录与 SKILL.md<br/>(YAML name + description + Steps + DoD)"]
    S2 --> S3["3. 手动触发暴露隐含假设<br/>(/skills 或 $skill-name -> codex exec --full-auto)"]
    S3 -->|"人工修复转化为用例"| S4["4. 小型 CSV 提示词集<br/>(10-20 条: 显式 / 隐式 / 上下文 / 负向对照)"]
    S4 --> S5["5. 执行层: codex exec --json<br/>(--sandbox workspace-write)"]
    S5 --> T["留存 JSONL 轨迹与产物<br/>(evals/artifacts/test-01.jsonl + repo 文件)"]
    T --> G1["5b. 确定性检查器 (Deterministic Graders)<br/>校验 command_execution / exit_code / 文件存在"]
    T --> G2["6. 定性风格评审: codex exec --output-schema<br/>(style-rubric.schema.json -> -o .style.json)"]
    G1 --> M["聚合可对比结果<br/>(早暴露具体回归)"]
    G2 --> M
    M --> S7["7. 按风险逐步扩展<br/>(命令数 / Token 预算 / build / 冒烟 / git status / 权限)"]
    S7 -->|"发现新回归与边界漏例"| S4
```

### 2.2 四维成功标准（第 1 节）

在动笔写 Skill 之前，原文要求先用可测量语言列出少量“必须通过（must-pass）”的检查项，而不是一开始就把所有偏好都写进去。分为四类：

| 维度 | 核心追问 | 文中示例 | 目的 |
|---|---|---|---|
| **Outcome goals（结果目标）** | 任务是否完成？应用能否运行？ | `package.json` 是否生成、应用是否可启动 | 确认终态交付 |
| **Process goals（过程目标）** | Codex 是否调用了该 Skill 并按预期工具与步骤执行？ | 是否执行了 `npm install`、命令顺序是否符合预期 | 防止走偏或跳过关键步骤 |
| **Style goals（风格目标）** | 产出是否符合既定约定？ | 函数式组件、Tailwind 类而非 CSS Modules、无多余 UI 库 | 约束难以用文件存在性表达的约定 |
| **Efficiency goals（效率目标）** | 是否避免无谓折腾（thrashing）？ | 无多余命令循环、无过度 Token 消耗 | 控制运行成本与回归退化 |

原文特意强调这种**具体检查 + 结构化 Rubric 混合**的设计意图：团队需要的是“**快速、定向的信号**”，能在早期暴露某类具体回归，而不是末尾孤零零的一个总通过/失败（pass/fail）结论。

### 2.3 Skill 工件结构与触发接口（第 2 节）

- **目录与作用域**：仓库级 `.codex/skills/setup-demo-app/SKILL.md` 或用户级 `~/.codex/skills/setup-demo-app/SKILL.md`。
- **核心组成**：YAML front matter（`name`、`description`）+ Markdown 正文指令 + 可选的附属资源与脚本。
- **路由生命线**：原文反复强调 `name` 和 `description` 的重要性远高于直觉——它们是 Codex 决定**是否（whether）**调用该 Skill、以及**何时（when）**把 `SKILL.md` 其余内容注入 Agent 上下文的主要信号。若模糊或过载，触发就不可靠。
- **起步工具**：内置技能 `$skill-creator`（本身也是一个 Skill），会询问技能用途、何时触发、是纯指令型还是脚本支撑型（**默认推荐纯指令型 `instruction-only`**）。
- **“有立场”约束原则**：示例 Skill 刻意写死了目录结构（`src/main.tsx`、`src/App.tsx`、`src/components/Header.tsx`、`src/components/Card.tsx`、`src/index.css`、`index.html`、`package.json`）、风格要求（TS、仅函数式组件、Tailwind utility classes、禁用 CSS Modules、不装额外 UI 库）、4 步流程与 Definition of done（`npm run dev` 能启动、`package.json` 存在、两个组件文件存在）。原文点明：**没有清晰约束，就没有可评测的具体对象**。

### 2.4 手动探测与三类隐含假设（第 3 节）

在自动化之前，先通过 `/skills` 斜杠命令或 `$` 前缀在真实仓库或临时目录中显式触发，重点暴露三类隐含假设：

1. **Triggering assumptions（触发假设）**：应该触发的提示词（如“set up a quick React demo”）却没触发，或更泛化的提示词（如“add Tailwind styling”）误触发了。
2. **Environment assumptions（环境假设）**：默认处于空目录、默认 `npm` 可用且优先于其他包管理器。
3. **Execution assumptions（执行假设）**：模型以为依赖已装好而跳过 `npm install`，或在 Vite 项目还没创建前就去配 Tailwind。

当准备让运行可复现时，切到 **`codex exec`**：它把进度流写到 `stderr`、仅把最终结果写到 `stdout`，天生适合脚本化与 CI。沙盒方面，`codex exec` 默认在受限沙盒运行；若任务需写文件，示例给出 `--full-auto`，并强调自动化时的通用原则——**只授予完成任务所需的最小权限**（least permissions needed）。

### 2.5 四类提示词 CSV 设计（第 4 节）

针对单个 Skill，原文认为**不需要大基准，10–20 条针对性提示词就足以早发现回归并验证改进**。起步用一份带 `id,should_trigger,prompt` 三列的 CSV（示例文件 `evals/setup-demo-app.prompts.csv`），随真实失败持续增补为“活档案（living record）”：

| 用例 ID | `should_trigger` | 类别 | 原文提示词 | 检验目标 |
|---|---|---|---|---|
| `test-01` | `true` | **Explicit invocation（显式调用）** | `Create a demo app named devday-demo using the $setup-demo-app skill` | 直接点名时能否调用；修改名称/描述/指令后是否破坏显式调用 |
| `test-02` | `true` | **Implicit invocation（隐式调用）** | `Set up a minimal React demo app with Tailwind for quick UI experiments` | 不提技能名、但精确描述目标场景时，验证 `name`/`description` 吸引力 |
| `test-03` | `true` | **Contextual invocation（上下文调用）** | `Create a small demo app to showcase the Responses API` | 加入真实领域背景（Responses API）造成轻微噪音后，仍能触发并保持约定 |
| `test-04` | `false` | **Negative control（负向对照）** | `Add Tailwind styling to my existing React app` | 相邻但不同意图（增量改现有项目 vs 新建演示项目），捕获误触发/假阳性（false positives） |

原文特别提醒：负向对照至少放一条 `should_trigger=false`，防止 Codex 过于积极地选中技能、把用户原本的增量修改请求变成脚手架重建。

### 2.6 `codex exec --json` JSONL 事件契约与确定性检查（第 5 节）

启用 `--json` 后，`stdout` 从最终文本变为 **JSONL 结构化事件流**，默认写入 `evals/artifacts/test-01.jsonl`。结合原文六种语言的最小 runner 代码，可完整提取原文实际依赖的 JSONL 事件接口契约：

| 事件 `type` | 关键字段路径 | 语义与检查用途 |
|---|---|---|
| `item.completed` | `item.type == "command_execution"`, `item.status == "completed"`, `item.exit_code == 0`, `item.command`（包含 `"npm install"`） | 验证关键命令是否真正执行且成功退出，并按顺序出现在 trace 中 |
| `item.completed` | `item.type == "agent_message"`, `item.text` | 仅 C# 示例显式校验其存在且非空，确保模型确实产出了最终回复 |
| `turn.completed` | `usage.input_tokens`, `usage.output_tokens` | C# 示例要求恰好完成 1 个 turn 且 input/output token 均 `> 0`；第 7 节推荐用它追踪 Token 预算 |
| `turn.failed` / `error` | 整行事件 | C# 示例遇之立即抛错，防止失败被静默吞掉 |

#### 六语言最小 Runner 实现差异核查（原文细节洞察）

原文在 `## 5` 提供了 TypeScript、Python、Go、Java、C#、Ruby 六套等价示例，但它们的工程严谨度并不完全相同：

| 语言 | 执行环境与前置检查 | 超时与进程清理 | Trace 落盘策略 | 额外断言 |
|---|---|---|---|---|
| **TypeScript** | 当前目录，无前置检查 | 无超时 | 直接覆盖写 | 仅 `ranNpmInstall` + `hasPackageJson` |
| **Python** | 新建 `tempfile.TemporaryDirectory` + `git init`，并在 **`.agents/skills/setup-demo-app/SKILL.md`** 写入一份更简化的测试技能 | `timeout=300`s | 覆盖写（先落盘再 `check_returncode`） | 仅 `ranNpmInstall` + `hasPackageJson` |
| **Go** | 当前目录；先 `os.Lstat("demo-app")` 拒绝旧产物残留 | `5*time.Minute` context 超时 | 权限 `0600` 写入，失败时在错误中保留 trace 路径 | 额外检查 `info.Mode().IsRegular()`（普通文件） |
| **Java** | 当前 Git 仓库路径 `repository` | 无超时 | 重定向输出至 `tracePath`，`stderr` 继承 | 关闭子进程 stdin |
| **C#** | 显式要求 `.git` 存在且 `demo-app` 不存在 | `CancellationTokenSource(5m)` + 异常时 `Kill(entireProcessTree: true)` | **`FileMode.CreateNew` 独占创建**（防止覆盖先前证据）；并发拷贝 stdout 防管道阻塞 | 校验无 `turn.failed`/`error`、恰好 1 个 `turn.completed`、Token `> 0`、非空 `agent_message`，并额外输出 `.summary.json` |
| **Ruby** | 当前目录，无前置检查 | 无超时 | 覆盖写 | 仅 `ranNpmInstall` + `hasPackageJson` |

### 2.7 `--output-schema` 结构化 Rubric 评审机制（第 6 节）

确定性检查只能回答“有没有做基本动作”，无法回答“是不是按约定方式做的”。因此第 6 节增加**第二步模型辅助评审**：

1. 第一步运行目标 Skill，把代码写到磁盘；
2. 第二步运行一次**只读风格检查（read-only style check）**的 `codex exec`，仅检查仓库而不改代码；
3. 使用 **`--output-schema ./evals/style-rubric.schema.json`** 强制最终输出符合 JSON Schema，并通过 **`-o ./evals/artifacts/test-01.style.json`** 落盘。

原文给出的 Schema 结构严格收敛（内外层均设 `"additionalProperties": false`）：
- `overall_pass`: `boolean`
- `score`: `integer`（`minimum: 0`, `maximum: 100`）
- `checks`: `array`，元素含 `id` (`string`)、`pass` (`boolean`)、`notes` (`string`)，全部 required。

调用提示词显式指定 4 个检查 ID：`vite`、`tailwind`、`structure`、`style`，涵盖项目类型、`@tailwindcss/vite` 配置与 CSS 导入、`src/components` 文件结构、函数式组件与 Tailwind utility classes（无 CSS Modules）。

在 CI 集成方面，原文指出 **Codex GitHub Action 支持通过 `codex-args` 透传 `--output-schema`**，从而在自动化工作流中执行相同的结构化输出约束。

### 2.8 成熟期六项分层扩展（第 7 节）

核心闭环跑通后，原文按“**先快后慢、只在降风险处加重量级检查**”的原则列出 6 个扩展方向：

1. **命令计数与抖动检测（Command count and thrashing）**：统计 JSONL 中 `command_execution` 条目数，抓死循环或重复跑命令的回归。
2. **Token 预算（Token budget）**：追踪 `turn.completed` 中的 `usage.input_tokens` 与 `usage.output_tokens`，及时发现提示词膨胀并跨版本对比效率。
3. **构建检查（Build checks）**：Skill 跑完后执行 `npm run build`，比单纯文件存在更能捕获损坏的导入与配置错误。
4. **运行时冒烟检查（Runtime smoke checks）**：启动 `npm run dev` 后用 `curl` 请求开发服务器或跑轻量 Playwright 检查（提示“选择性使用”，置信度更高但耗时）。
5. **仓库清洁度（Repository cleanliness）**：确认未产生多余文件，`git status --porcelain` 为空或匹配显式白名单。
6. **沙盒与权限回归（Sandbox and permission regressions）**：确认 Skill 仍可在预期权限边界内跑通，不需越权提权。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

原文为**方法论与工程操作指南，不含对照实验或实测统计指标**（无通过率、延迟、Token 实测对比表、样本量消融或显著性检验）。以下按工程案例与规范性阈值整理原文全部可核验条目：

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 定量对照实验 | 无（全文未报告任何模型评测分数、样本通过率或 Token 实测数值） | 无 | 不适用 | 全文 `## 1`–`## 8` | 本文为操作指南而非实验报告，不可从中引用任何“提升 X%”或“降低 Y%”结论 |
| `setup-demo-app` 最小示例 Skill | 单一脚手架任务：Vite + React + TS + `@tailwindcss/vite` 最小演示应用 | 无基线对比（仅说明若无约束则无从评测） | 提供完整 `SKILL.md`、4 行 CSV 样例、`style-rubric.schema.json` 与 6 语言 runner | `## 2`–`## 6` | 仅覆盖单一建站脚手架技能，未展示跨多个重叠 Skill 竞争路由时的评测表现 |
| 起步提示词集规模建议 | 单个 Skill 的早期回归评测 | 大型基准测试（文中对比概念“You don't need a large benchmark”） | **建议 10–20 条提示词**（CSV 示例仅展示 4 条代表类别） | `## 4`（行 178–190） | 属于经验起步门槛而非统计充分样本量，不能替代高风险场景的覆盖率证明 |
| runner 超时配置 | 单次 `codex exec` 执行 | 无 | Python / Go / C# 示例均硬编码 **300 秒（5 分钟）** 超时 | `## 5`（行 328、470、613） | 仅针对轻量 `setup-demo-app` 示例，复杂任务需另行标定 |
| Rubric 分数范围 | 第二步只读风格评审输出 | 无 | `score` 字段为 `integer` 0–100，`overall_pass` 为 `boolean` | `## 6`（行 696–697） | 仅定义 JSON Schema 字段约束，未给出 `overall_pass` 与 `score` 的换算或通过阈值 |

### 3.2 原文图表与本地资产索引

经核查本地归档 [oai-09-eval-skills.md](../../../raw/openai/oai-09-eval-skills.md)，原文**不包含任何位图、矢量图或本地附件**（`assets_count: 0`）。原文的核心可视化/结构化载体为以下 5 组嵌入代码块与清单：

| 序号 | 载体类型 | 原文位置（行号） | 回答的核心问题 |
|---|---|---|---|
| C1 | `SKILL.md` 示例（`setup-demo-app`） | 行 89–147 | 一份“有立场、可评测”的 Skill 需要哪些最小字段、目录约定、风格约束与 DoD |
| C2 | `evals/setup-demo-app.prompts.csv` | 行 184–190 | 如何用 `id,should_trigger,prompt` 三列同时测显式、隐式、上下文与负向对照 |
| C3 | 6 语言 `codex exec --json` 最小 Runner（TS / Python / Go / Java / C# / Ruby） | 行 235–668 | 如何程序化调用 Codex CLI、留存 JSONL 轨迹并解析 `command_execution` 与 `turn.completed` 事件 |
| C4 | `evals/style-rubric.schema.json` | 行 692–715 | 如何用严格 JSON Schema（`additionalProperties: false`）约束第二步 LLM Rubric 评审输出 |
| C5 | 第二步 style-check `codex exec` 命令 | 行 723–733 | 如何用 `--output-schema` 与 `-o` 把开放式风格检查变成结构化产物 |

### 3.3 重要外部链接与延伸资源

经对本地原文全量正则扫描，原文共引用 4 个去重外部链接（另含自引链接 `https://developers.openai.com/blog/eval-skills`）：

| 编号 | 外部链接 | 原文定位 | 在文中的作用 |
|---|---|---|---|
| L1 | <https://developers.openai.com/codex/build-skills> | `引言`（行 32） | 解释 Skill 作为“有组织的提示词与指令集合”的官方构建文档 |
| L2 | <https://platform.openai.com/docs/guides/evaluation-best-practices> | `引言`（行 32） | 将 Skill 评测锚定到 OpenAI 通用 LLM 评测最佳实践 |
| L3 | <https://github.com/openai/skills/tree/main/skills/.system/skill-creator> | `## 2`（行 65） | 内置 `$skill-creator` 技能源码仓库（示范“用 Skill 来创建 Skill”） |
| L4 | <https://developers.openai.com/codex/build-skills#create-a-skill> | `## 2`（行 71） | 创建 Codex Skill 的官方分步说明锚点 |

---

## 4. 产品与 UX 视角提炼

1. **把“好不好用”先翻译成四个可感知维度**：原文在写第一行 Skill 之前就强迫团队同时想清楚 **Outcome（事办成没）、Process（按规矩办没）、Style（长得像我们要的吗）、Efficiency（有没有绕远路）**。对产品经理而言，这相当于把模糊的“体感评审”拆解为可谈判的验收清单，避免团队只盯着“最后跑出来了”却容忍绕弯、改乱目录或违反团队规范。
2. **用 `should_trigger=false` 保护相邻场景的用户体验**：负向对照用例（如“给**已有** React 应用加 Tailwind”不应触发新建演示项目的 `setup-demo-app`）直接对应真实产品里最伤信任的一类失误——**过度积极（too eager）**导致用户的增量需求被替换成推倒重来。
3. **默认先走纯指令型，降低创作者门槛**：`$skill-creator` 默认推荐 `instruction-only` 而非一上来写脚本，让领域专家能先用自然语言把约束和 DoD 写清楚，再用手动运行 + 小型 CSV 快速收紧。
4. **“有立场”才有可预期的产品契约**：如果一个 Skill 只写“帮我建个好看的 React 项目”，既无法给用户稳定预期，也无法写评测。清晰的文件结构、技术栈和禁用项（如“禁用 CSS Modules、不装额外 UI 库”）既是产品品味，也是可测试边界。
5. **“每一次人工补救都是资产”**：原文把日常使用中每次手动修复（漏 `npm install`、Tailwind 配错、触发词太宽）定义为下一条 eval 候选。这建立了一套对产品团队友好的积累节奏——不需要先花两周造大基准，只要每次踩坑多加一行 CSV。

---

## 5. 工程与生产落地提炼

1. **最小可执行 CLI 接口组合**：
   - 交互探测：`/skills` 或 `$skill-name`；
   - 写文件自动化：`codex exec --full-auto`（最小权限原则）或 `--sandbox workspace-write`；
   - 轨迹采集：`codex exec --json`（进度走 `stderr`、结构化 JSONL 走 `stdout`）；
   - 定性裁判：`codex exec --output-schema <schema.json> -o <out.json>`；
   - CI 接入：Codex GitHub Action 的 `codex-args` 透传 `--output-schema`。
2. **以 C# Runner 为参考实现标准**：虽然六语言示例展示同一逻辑，但真正接近生产 CI 习惯的是 C# 版本——它同时落实了 **Clean checkout 校验**（`.git` 存在且目标输出目录不存在）、**证据不可覆盖**（`FileMode.CreateNew`）、**并发读取 stdout 防管道死锁**、**超时杀整棵进程树**、**失败事件硬校验**（拒绝 `turn.failed`/`error`）、**用量与回复非空校验**（单 turn、`input_tokens > 0`、`output_tokens > 0`、非空 `agent_message`）。
3. **确定性检查先于模型评审**：先用 JSONL 事件与文件系统断言快速定位低级回归（命令是否执行、`exit_code` 是否为 0、文件是否是普通文件而非残留符号链接），再把需要语义理解的部分交给 `--output-schema` 结构化评审，并用 `"additionalProperties": false` 锁定输出形状以便跨版本 diff。
4. **分层成本控制**：将 `command_execution` 计数、`usage.input_tokens`/`output_tokens`、`git status --porcelain` 这类几乎零边际成本的检查放进日常层；把 `npm run build` 与 `npm run dev` + `curl`/Playwright 冒烟作为高置信度但耗时的选择性层。
5. **权限回归纳入 CI 守门**：自动化后必须持续确认 Skill 仍可在预期最小沙盒权限下跑通，防止某次提示词改动暗中依赖越权或放宽沙盒才能完成任务。

---

## 6. 原文局限、隐含前提与未决问题

核对原文全部 762 行代码与正文后，有几处容易被读者忽略的**真实缺口与内部不一致**：

1. **示例代码并未实现 Skill 触发检测与 CSV 批跑（核心代码缺口）**：虽然 `## 4` 重点设计了带 `should_trigger` 列的 CSV 四类提示词，但 `## 5` 的六套最小 Runner **全部硬编码了单条显式调用 `test-01`**，只检查 `command` 字符串是否含 `"npm install"` 与 `demo-app/package.json` 是否存在。全文**没有展示如何在 JSONL 事件流里识别“某个 Skill 是否真的被调用”**（也没有给出对应的 `item.type` 或事件字段），更没有处理 `should_trigger=false` 的假阳性判定代码。
2. **第二步“只读”风格评审命令缺少显式只读沙盒参数**：`## 6` 正文称其为 `read-only style check`（“只检查仓库”），但行 724–733 的示例命令只传了 `--output-schema` 与 `-o`，**并未显式传递 `--sandbox read-only`**；在生产 CI 中若依赖提示词约束而非沙盒参数阻止裁判改盘，存在隐性风险。
3. **Rubric 裁判与被测对象同源，且未谈校准与防编造**：第二步直接复用 `codex exec` 给自己的产物打分，文中没有讨论自评偏见（self-preference）、缺少“未知/无法判断”字段、未定义 `overall_pass` 与 0–100 `score` 的一致性规则，也没有提出用人工样本定期校准 Rubric 裁判。
4. **单次运行与非确定性缺席**：全文未提及因模型随机性需要多次试跑（repeated trials），也没有讨论单题失败与波动率如何判定；Go/C# 示例在发现 `demo-app` 已存在时直接退出，但未给出面向多题并发、隔离工作区的完整 harness 方案。
5. **单 Skill 视角，未覆盖多 Skill 路由竞争**：文中仅以单一 `setup-demo-app` 为例，未讨论当仓库或用户目录下同时存在数十个相似 Skill 时，如何测描述冲突、抢占触发与上下文元数据膨胀。
6. **命令子串匹配的脆弱性**：六语言检查器均用 `command.includes("npm install")`（或等价子串匹配）判定依赖安装。这种规则可能误判（如 `echo "npm install"` 或注释/错误字符串）或漏判（如使用 `npm ci`、`pnpm install` 或 `npm i`）。
7. **原文自身的微小文档瑕疵**：
   - `## 2` 声明 Skill 目录为 `.codex/skills/setup-demo-app/SKILL.md`（或 `~/.codex/skills/...`），但 `## 5` Python 示例却写入 `.agents/skills/setup-demo-app/SKILL.md` 并使用了一份完全简化的 `SKILL.md`（仅写打印 Hello 的 `index.js`）；
   - `## 5` 行 223 出现 `"The Java variant runs the same evaluation through the native Codex CLI. Both versions follow this sequence:"`，行 229 出现 Go 专属说明，明显是多语言标签页导出为纯 Markdown 时的衔接残留。
8. **缺少定量证据与真实团队案例**：没有任何通过率、误触发率、Token 成本、开发耗时或 CI 拦截实效的数据支撑。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **[01-全景全书.md](../../../docs/01-全景全书.md#sec-4-3)**
  - `4.3`（行 479）：准确提炼了四维成功标准（Outcome / Process / Style / Efficiency）、四类提示词测试集（显式、隐式、上下文噪音、负向对照）、以及“先确定性 JSONL 轨迹与文件断言，再叠加结构化 JSON Rubric 的 LLM Grader”的双层流程。
  - `4.3`（行 486）：结合 OAI-03 Glean 案例，提示将“应触发”和“应保持安静”成对纳入 OAI-09 评测。
  - `6.5`（行 772）：准确引用 OAI-09“从实际调用轨迹出发检查 Skill”，作为把真实故障沉淀为长期测试的方法引子。
  - 索引表（行 1108）：将其准确归入第 4、6 章。
- **[02-产品精要.md](../../../docs/02-产品精要.md#sec-10-2)**
  - `10.2`（行 466）：准确引用原文“单项 Skill 从 10–20 条提示起步”，覆盖显式触发、自然表达与误触发，并克制地补充了“这些数字用来降低启动门槛，不能充当上线合格证”的产品边界提示。
- **[03-工程精要.md](../../../docs/03-工程精要.md#sec-5-1)**
  - `5.1`（行 351）：非常精准地把 OAI-09 的核心工程动机迁移到售后补发工单夹具——分别统计“该调用时调用”“不该调用时保持安静”“调用后正确完成”和“最终业务结果”，并指出**路由失误会被模型通用能力掩盖、直到换模型才暴露**这一深刻推论。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · 建议章节：`4.3`（行 479）及 `6.1`–`6.2`**
   - **缺失/写浅内容**：
     - 跳过 `## 3`“先手动触发暴露三类隐含假设（触发/环境/执行）”及 `$skill-creator` 默认 `instruction-only` 的起步实践；
     - 未记录原文具体的 JSONL 事件协议字段（`item.completed`、`command_execution`、`exit_code`、`agent_message`、`turn.completed`、`usage.input_tokens`/`output_tokens`、`turn.failed`/`error`）及 `--output-schema` / `-o` / Codex GitHub Action `codex-args` 集成方式；
     - 未记录 `## 7` 六项分层扩展（尤其 `git status --porcelain` 仓库清洁度与沙盒/权限最小化回归）；
     - **口径待微调**：行 479 将 4 类提示词统称为“四象限评测集”，而原文 `## 4` 并非严格的 2×2 正交矩阵，而是 3 类正例（显式/隐式/上下文）+ 1 类负例（负向对照）；另外未诚实提示原文代码本身只硬编码了 `test-01` 且未实现 Skill 触发事件断言、Style Check 漏传 `--sandbox read-only`。
2. **`01-全景全书` · 建议章节：`4.3` 或 `6.5`（及 `7.x` 权限回归）**
   - **缺失内容**：未将 C# Runner 展示的 **证据留存与防干扰工程模式**（`.git` 校验、拒绝旧输出残留、`FileMode.CreateNew` 独占写 trace、并发读 stdout 防死锁、超时杀整棵进程树、拒绝 `turn.failed`）作为可复用参考沉淀；也未把 OAI-09 `## 7` 的“**权限/沙盒回归校验**”交叉引用到第 7 章。
3. **`02-产品精要` · 建议章节：`10.2`（行 466）**
   - **缺失内容**：仅摘取了 `## 4` 的“10–20 条”与三类触发提示，遗漏了：(a) 编写 Skill 前先定义四维成功标准（尤其是 Style 与 Efficiency 目标）；(b) 第 3 类提示词 **`test-03` Contextual invocation（带相关领域背景的真实请求）**；(c) **“约束有立场才可验收”**与“每次人工修复转化为新回归样本”的持续迭代节奏；(d) 第 7 节“快检查常驻、慢检查按风险选配”的成本分层视角。
4. **`03-工程精要` · 建议章节：`5.1`（行 351）**
   - **口径偏差与缺失内容**：
     - 行 351 把四组近邻问题的第三组写成“**加入不相关的历史咨询**”，若作为 OAI-09 的转述存在轻微偏移——原文 `test-03`（Contextual invocation）添加的是**相关的业务领域上下文**（如“展示 Responses API”），测试的是技能在有额外业务信息时仍能触发并保持约定，而非纯无关干扰（建议保留“不相关历史咨询”作为扩展，但明确区分于 OAI-09 原文口径）；
     - 遗漏原文 `codex exec --json` 事件契约、`--output-schema`（`additionalProperties: false`）与 `--sandbox read-only` 显式加锁提醒、子串匹配（`includes("npm install")`）的脆弱性，以及“原文示例并未给出真实 Skill 调用事件断言代码”这一关键落地警示。

---

## 8. 互动学习素材雏形

### 8.1 反例场景：全绿的 CI 与静默失效的 Skill

某前端团队参考 OAI-09 为内部组件脚手架编写了 `setup-ui-kit` Skill，并照抄最小 Runner 在 CI 里跑了 3 条检查：`ranNpmInstall == true`、`hasPackageJson == true`、`styleCheck.score >= 85`。两周后有人在 `SKILL.md` 的 `description` 里顺手加了一句“用于组件库与样式修改”，CI **连续 5 次全绿**。

直到一次真实需求中，新同事说：“帮我给**现有**订单页加一个 Tailwind 表格样式。”Codex 意外触发了 `setup-ui-kit`，在子目录里新建了一套完整脚手架，还顺手运行了 `npm install`。回查 CI 才发现三个洞同时漏水：
1. CSV 里全是 `should_trigger=true` 的显式调用，**没有 `should_trigger=false` 负向对照**；
2. 确定性检查器只查了 `command.includes("npm install")`，**根本没有校验 JSONL 中是否真的调用/未调用该 Skill**；
3. 第二步风格评审没传 `--sandbox read-only`，某次运行中评审模型为了“让结构更规范”，自己把缺的文件补建了，拿了个 98 分。

### 8.2 证据判断题

**题干**：根据 [OAI-09 原文](../../../raw/openai/oai-09-eval-skills.md)，下列说法哪一项（或几项）是**被原文代码和正文直接证实**的？
- A. 原文 `## 5` 的 TypeScript、Python、Go、Java、C#、Ruby 六套示例代码均已实现对 `evals/setup-demo-app.prompts.csv` 的批量读取，并能自动判定 `should_trigger=false` 的负向对照用例是否误触发。
- B. 原文 `## 6` 的第二步风格评审命令通过 `--output-schema` 强制 JSON 结构化输出，且该命令明确加上了 `--sandbox read-only` 沙盒参数。
- C. 原文 `## 5` 的 C# Runner 相比 TypeScript/Ruby 版本增加了更严格的失败与证据保护：它拒绝 `turn.failed`/`error` 事件、要求恰好 1 个 `turn.completed` 且 token 用量大于 0、校验 `agent_message` 非空，并使用 `FileMode.CreateNew` 防止覆盖历史 trace。
- D. 原文通过对比评测报告了将 Skill 评测体系引入 CI 后，平均回归发现率提升了 40%。

**答案**：**仅 C 正确**。
**解析**：
- **A 错**：六套最小 Runner 全部硬编码单条显式请求 `test-01`（`$setup-demo-app`），仅检查 `command` 子串是否包含 `"npm install"` 与 `demo-app/package.json` 是否存在，既未读取 CSV，也未校验 Skill 是否实际被调用。
- **B 错**：正文虽然称为 `read-only style check`，但行 724–733 的 CLI 示例并未传 `--sandbox read-only`（只传了 `--output-schema` 与 `-o`）。
- **C 对**：详见原文行 535–624，C# 版本确实是六套示例中最严谨的参考实现（还包含 `.git` 检查、目录已存在拦截、并发读 stdout 防死锁与超时杀进程树）。
- **D 错**：全文无任何定量对比实验或实测百分比数据。

### 8.3 可动手小练习（约 15–20 分钟）

为你的任意一个本地 Skill（例如文档归档、PR 摘要或代码脚手架）设计一份最小评测包：
1. 写下 **4 维度各 1 条 must-pass 检查项**（Outcome / Process / Style / Efficiency）；
2. 创建 `prompts.csv`（`id,should_trigger,prompt`），至少写 **8 条**：2 条显式、2 条隐式、2 条带真实领域背景的上下文触发、2 条相邻但严禁触发的负向对照；
3. 为该 Skill 设计一个**最小 `rubric.schema.json`**（保留 `overall_pass`、`score`、`checks[]` 且开启 `additionalProperties: false`），并**刻意思考两个问题**：① 你的检查里有哪些能用确定性断言替代子串匹配？② 你的评审命令如何用硬沙盒参数确保只读不改盘？

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

对照 2026 年底跨厂五大收敛不变量（特别是 **I5 评测与验证成为第一瓶颈** 与 **I3 机械化护栏取代文字祈祷**），`OAI-09` 作为早期 Skill 评测工程指南，以下骨架依然稳固：

1. **双层判定顺序不变量**：确定性检查（JSONL 事件流、命令 `exit_code`、文件与仓库清洁度）必须先于 LLM Rubric 执行，且结构化评审开启 `"additionalProperties": false` 锁定 Schema 形状以便跨版本 diff。
2. **正负平衡与失败驱动扩集**：把“显式 / 隐式 / 相关领域背景”三类正例与“相邻但严禁触发”的负例成对纳入 CSV，并将每次人工修复沉淀为新回归样本，这是防范静默过触发与欠触发的最小可行纪律。
3. **证据不可覆盖与沙盒回归守门**：C# 参考 Runner 展示的 `.git` 干净工作区校验、`FileMode.CreateNew` 独占写 trace、并发读 stdout 防死锁、超时杀整棵进程树、拒绝 `turn.failed`，以及把“最小沙盒权限不回退”纳入 CI，仍是 2026-12 生产级 Agent 测试框架的硬基准。
4. **成本分层检查**：零边际成本检查（命令次数、Token 预算、`git status --porcelain`）常驻日常层，高置信度慢检查（构建、运行时冒烟）按风险选配。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

本文定位为操作性 **Prototype** 模板（无定量基准、示例仅硬编码 `test-01`）。2026 年全年多厂实证收窄了其 5 处默认假设，升级底层模型后须重点重测净增益与波动率：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| 单次试跑 + 子串断言（`includes("npm install")`） | 单 Skill 最小原型、默认路径稳定 | **已修正**：子串易误判/漏判（如 `echo` 或 `npm ci`）；生产须以**终态结果**为主、补齐多次试跑（`pass@k` / `pass^k`），且门禁上线前必做“坏样本必挂”变异测试 | [Anth-12](../anthropic/Anth-12-demystifying-evals-for-ai-agents.md)、[OAI-10](../openai/OAI-10-agent-improvement-loop.md) |
| 同源 `codex exec` 担任唯一 Rubric 裁判（0–100 分，无 `Unknown`） | 主观风格评审、早期降本考量 | **收窄为仅辅助粗筛**：存在自评偏见与强制打分幻觉风险；高风险场景须改为**分维度独立裁判 + 专家校准 + `Unknown` 退路**，并锁死 `overall_pass` 与 `score` 的一致性规则 | [Anth-12](../anthropic/Anth-12-demystifying-evals-for-ai-agents.md)、[OAI-10](../openai/OAI-10-agent-improvement-loop.md) |
| “只读风格评审”靠提示词约束（示例漏传 `--sandbox read-only`） | 假设评审模型自觉只读不改盘 | **必须硬加固**：强自主模型可能主动补建缺失文件，软约束在压缩后亦会失效；必须由运行时显式只读沙盒、Deny 或 Hook 硬阻断 | [Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md)、[OAI-11](../openai/OAI-11-dns-sandbox-escape.md) |
| 单 Skill 独立评测、未锁容器资源规格 | 仓库仅少数独立 Skill、本地单机试跑 | **边界收窄**：多相似 Skill 并存会引发路由竞争（Glean 初期触发率降约 20%）；CI 资源限额从 `1x` 放至 `Uncapped` 可制造 6pp 分差（`p < 0.01`），须补负例碰撞集并披露 CPU/RAM 双参数 | [OAI-03](../openai/OAI-03-skills-shell-compaction.md)、[Anth-17](../anthropic/Anth-17-infrastructure-noise.md) |
| 自拼本地 `codex exec` Runner 与混用 `.codex/` / `.agents/` | 2026-02 无托管会话 API | **交付层部分替代 + 待重测**：云端托管迁往 `Agents API`；下代模型升级后须重测“启用 vs 停用 Skill”净增益，避免路由失误被强模型通用能力掩盖 | [OAI-07](../openai/OAI-07-codex-as-a-platform.md)、[OAI-12](../openai/OAI-12-introducing-agents-api.md)、[Anth-08](../anthropic/Anth-08-equipping-agents-for-the-real-world-with-agent-skills.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目 | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Anth-12 · 如何评测 AI Agent](../anthropic/Anth-12-demystifying-evals-for-ai-agents.md) | Anthropic · 2026-01-09 | **互补 + 范式修正**：共认确定性先于模型评分与正负平衡；分歧在 `Anth-12` 强调 Outcome 优先、`pass@k` / `pass^k`、`Unknown` 退路与独立校准 | 脚手架起步可抄 `OAI-09` 双层 Runner；面向生产可靠交付须叠加 `pass^k`、终态校验与人工校准裁判 |
| [Anth-08 · 用 Agent Skills 封装专业经验](../anthropic/Anth-08-equipping-agents-for-the-real-world-with-agent-skills.md) | Anthropic · 2025-10-16 | **规范同源**：确立 `agentskills.io` 三层渐进披露（Level 1 ~100 Token、`SKILL.md` `<5k`、Level 3 按需执行），支撑 `OAI-09` 评测对象边界 | 先按 Level 1/2/3 控制元数据膨胀，再将 `OAI-09` 四维回归挂进 Skill 变更 PR |
| [Anth-17 · 运行环境对编程评测有多大影响](../anthropic/Anth-17-infrastructure-noise.md) | Anthropic · 2026-02-05 | **关键盲区反例**：容器余量 `1x→3x` 降噪、`3x→Uncapped` 篡改解题语义（累计 +6pp，`p < 0.01`），揭示 `OAI-09` 未锁环境限额的隐性偏差 | 跨版本对比 Skill 分数时必须固定并记录容器保障分配与硬杀上限，`<3 pp` 波动先查噪声 |
| [Anth-23 · 重审 Claude Code 最佳实践](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) | Anthropic · 2026-12-16 | **跨代校准**：点明 `verify` Skill 仍是模型可跳过的指令，主张强模型时代精简微操、将硬规则迁往 Deny / Stop Hook / CI | 流程经验留 Skill 供评测；只读保护与合规红线一律下沉为沙盒与 CI 硬门禁 |
| [Goog-07 · Agent Factory 如何把代码检查提前](../google-cloud/Goog-07-agent-factory-harnesses.md) | Google Cloud · 2026-09-25 | **理念共振**：共推评测左移与“投资跨模型不淘汰的工具与上下文”，补充 Model + Harness + Knowledge 三层栈与执行前 Hook | 高频闭环配快模型与硬轮数上限，将领域经验沉淀为跨框架 Skill 并挂左移检查 |

**本厂纵深对照**：[OpenAI 体系纵深报告](../../vendors/02-OpenAI-体系纵深与平台演进.md)（§3.6 标注 `OAI-09`、`OAI-10` 成熟度均为 Prototype）。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1「待跨篇复核问题」逐条解答**：

1. **对照 `OAI-03`（Skill 触发事件与多 Skill 碰撞）**：[OAI-03](../openai/OAI-03-skills-shell-compaction.md) 补齐了路由写法（`Use when` / `Don't use when`、负例救回 Glean 约 20% 触发下滑、显式点名 `Use the <skill name> skill.`）并对齐 `agentskills.io`，但**未提供** JSONL Skill 调用事件字段或多 Skill 碰撞评测脚本；即便到了 [OAI-14](../openai/OAI-14-agents-api-multi-agent.md)，事件流归因仍需二次调用 `sessions.turns.retrieve` 查 `turn.subagent_id`。
2. **对照 `OAI-10`（升级为改进飞轮）**：[OAI-10](../openai/OAI-10-agent-improvement-loop.md) 将单 Skill 评测升级为 Trace（ZDR OpenInference）→ 双轨反馈 → Promptfoo（`promptfoo@0.121.9`）→ HALO 三元归因 → 七章节 `codex_handoff.md`，但**实跑仅回放冻结输出（`5/5` 全过，无自动 PR 或 `v002` 重跑）**；其内置校验脚本（仅查路径存在、放行空行 CSV）恰与 `OAI-09` 的子串匹配互为“浅层门禁”反例。
3. **对照 `Anth-12` / `Anth-08` / `Anth-23`（路线对比与目录收敛）**：单次过程检查 + 同源裁判在高可靠性场景下易因波动（`pass^k` 陡降，如 75% 连跑 3 次仅约 42%）、缺 `Unknown` 致幻觉打分及误杀新解法而失灵；目录方面，`SKILL.md` 内容规范已收敛于 `agentskills.io`，但发现/挂载路径仍分厂独立（`.claude/skills/`、`.codex/skills/`、`.agents/skills/` 及 `OAI-12` 的 `/workspace/capabilities/skills`）。
4. **对照 `OAI-07` / `OAI-12`（CLI 与沙盒演进）**：[OAI-07](../openai/OAI-07-codex-as-a-platform.md) 保留 `codex exec` 作为脚本/CI 层；[OAI-12](../openai/OAI-12-introducing-agents-api.md) 上线托管 `Agents API`（Public Beta，`capability_directories`）。语料内**均未新增**原生 Skill 调用专用评测事件或补齐 `OAI-09` 漏传的 `--sandbox read-only` 示例，落地 CI 时仍须以实机 CLI 核验并显式加锁只读沙盒。

**升级后三书精确锚点与综合母稿**：[01-全景全书 4.3](../../../docs/01-全景全书.md#sec-4-3) · [6.5](../../../docs/01-全景全书.md#sec-6-5) ｜ [02-产品精要 10.2](../../../docs/02-产品精要.md#sec-10-2) ｜ [03-工程精要 5.1](../../../docs/03-工程精要.md#sec-5-1) ｜ [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

**互动学习切入点 ·「Skill 门禁变异压测台」**：用户通过 3 个开关配置评测流水线（① 是否加入 `should_trigger=false` 相邻负例；② 断言从 `includes("npm install")` 切为真实调用与终态检查；③ Rubric 裁判是否开启 `--sandbox read-only` 与 `Unknown` 退路），再注入 4 类坏变更（宽泛描述抢占触发、注释伪造命令、空表头 CSV、裁判模型擅自补文件）重跑模拟 CI，直观看到原版“全绿 98 分”如何瞬间翻红暴露全部静默漏口。
