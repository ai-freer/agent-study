---
id: "Anth-08"
vendor: "Anthropic"
title_zh: "用 Agent Skills 封装专业经验"
title_en: "Equipping agents for the real world with Agent Skills"
published_at: "2025-10-16"
era: "E2 (2025.09–2026.01)"
kind: "engineering"
domains:
  - "D4-工具与技能接口"
  - "D2-循环与上下文工程"
  - "D7-安全沙盒与授权遏制"
  - "D6-评测与自进化飞轮"
official_url: "https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills"
raw_path: "raw/anthropic/08-equipping-agents-for-the-real-world-with-agent-skills.md"
assets_count: 6
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-08 · 用 Agent Skills 封装专业经验

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 用 Agent Skills 封装专业经验 |
| 英文原题 | Equipping agents for the real world with Agent Skills |
| 厂商 / 作者 | Anthropic（Barry Zhang、Keith Lazuka、Mahesh Murag） |
| 发布日期与代际 | 2025-10-16（文首含 2025-12-18 开放标准更新）· E2 (2025.09–2026.01) |
| 资料类型 | `engineering`（工程架构介绍与最佳实践博文） |
| 架构域 | `D4-工具与技能接口`、`D2-循环与上下文工程`、`D7-安全沙盒与授权遏制`、`D6-评测与自进化飞轮` |
| 官方原文外链 | <https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills> |
| 本地原文链接 | [原文](../../../raw/anthropic/08-equipping-agents-for-the-real-world-with-agent-skills.md)（采集来源备注见原文 frontmatter `via`） |
| 本地附件/图表 | 6 张架构与示例图：[08-00.webp](../../../raw/anthropic/assets/08-00.webp)、[08-01.webp](../../../raw/anthropic/assets/08-01.webp)、[08-02.webp](../../../raw/anthropic/assets/08-02.webp)、[08-03.webp](../../../raw/anthropic/assets/08-03.webp)、[08-04.webp](../../../raw/anthropic/assets/08-04.webp)、[08-05.webp](../../../raw/anthropic/assets/08-05.webp) |
| 现行三书映射 | `01-全景全书` [§4.3](../../../docs/01-全景全书.md#sec-4-3) · `02-产品精要` 索引近似 [§10.4](../../../docs/02-产品精要.md#sec-10-4)（正文未显式引用 `Anth-08`）· `03-工程精要` [§3.3](../../../docs/03-工程精要.md#sec-3-3) |

## 1. 30 秒导读与问题语境

随着基础模型能力提升，工程团队已经能构建运行在完整计算环境中的通用 Agent（原文以具备本地代码执行与文件系统能力的 Claude Code 为例）。但通用能力变强后，随即出现一个新的瓶颈：**如何以可组合（composable）、可扩展（scalable）、可移植（portable）的方式，为通用 Agent 注入特定领域的程序性经验（procedural knowledge）？**

Anthropic 给出的回答是 **Agent Skills**——结构极其朴素：**就是一个包含 `SKILL.md` 文件、并可按需附带脚本与参考资料的文件夹**。作者在致谢中甚至调侃自己三人都“非常喜欢文件夹”（really like folders）。在 2025 年 12 月 18 日的文首更新中，Anthropic 进一步宣布已将 Agent Skills 发布为跨平台开放标准（[agentskills.io](https://agentskills.io/)）。

理解这篇文章最关键的两个隐喻是原文亲口给出的：

1. **新员工入职指南（onboarding guide for a new hire）**：与其为每个垂直场景拼装彼此割裂的定制 Agent，不如把领域流程、判断规则和工具脚本写进可共享的 Skill 目录，把同一个通用 Agent 转化为贴合需求的专业 Agent。
2. **结构清晰的手册（目录 → 章节 → 附录）**：通过**渐进式披露（progressive disclosure）**，启动时只把每个 Skill 的名称与描述放进系统提示词（约 100 Token/个，见图 `08-03.webp`）；只有当任务相关时，模型才通过文件系统读取完整 `SKILL.md`（`<5k` Token）；进入特定子分支时，才继续读取或直接执行附带文件与脚本（体积实质上不受上下文窗口限制）。

## 2. 原文核心架构与机制拆解

原文主体分为三大部分：**Skill 的解剖结构（含上下文窗口变化与代码执行）**、**开发评测与安全考量**、**生态与未来演进**。下面按原文逻辑完整拆解其核心组件、加载层级、运行契约与生命周期。

### 2.1 运行底座：Agent + Skills + Virtual Machine

从配图 [08-00.webp](../../../raw/anthropic/assets/08-00.webp) 可见，Agent Skills 并不是纯提示词模板，而是**绑定了文件系统与代码执行环境的运行时机制**：

- **左侧 · Agent 配置（Agent configuration）**：包含核心系统提示词（Core system prompt）、已挂载技能的元数据摘要（图中示例有 `bigquery`、`docx`、`nda-review`、`pdf`、`pptx`、`xlsx` 等）、以及已连接的 MCP 服务器（指向公网远端 MCP Server 1/2/3）。
- **中间 · 计算接口（`use computer`）**：Agent 通过执行环境工具访问虚拟机。
- **右侧 · Agent 虚拟机（Agent virtual machine）**：内置 `Bash`、`Python`、`Nodejs` 运行时与本地文件系统，Skill 目录实际存放在虚拟机文件系统中（图中示例路径如 `skills/bigquery/`、`skills/docx/ooxml/`、`skills/nda-review/`、`skills/pdf/`）。

```mermaid
flowchart LR
    subgraph CFG["Agent 配置 (Context 启动态)"]
        SP["核心系统提示词 (Core System Prompt)"]
        META["已安装 Skill 元数据 (Level 1: ~100 Tokens/个)<br/>bigquery / docx / nda-review / pdf / pptx / xlsx"]
        MCP["已连接 MCP 服务器<br/>(MCP server 1 / 2 / 3)"]
    end

    subgraph VM["Agent 虚拟机 (Filesystem + Runtime)"]
        RT["运行时: Bash / Python / Nodejs"]
        DIR["skills/pdf/"]
        S2["SKILL.md 正文<br/>(Level 2: &lt;5k Tokens)"]
        S3A["forms.md / reference.md<br/>(Level 3+: 按需读取)"]
        S3B["extract_fields.py<br/>(Level 3+: 直接执行, 仅输出入上下文)"]
        DIR --> S2
        DIR --> S3A
        DIR --> S3B
    end

    EXT["远端 MCP 服务 (外部工具与软件)"]

    SP -->|"use computer"| RT
    META -->|"判定相关时 Bash 读取"| S2
    S2 -->|"子分支按需导航"| S3A
    S3A -->|"调用确定性脚本"| S3B
    MCP --> EXT
```

### 2.2 `SKILL.md` 的格式契约与三层渐进式披露

原文以支撑 Claude 文档编辑能力的官方 **PDF skill**（[github.com/anthropics/skills/tree/main/document-skills/pdf](https://github.com/anthropics/skills/tree/main/document-skills/pdf)）作为贯穿全文的实例。Claude 本身已经擅长理解 PDF，但在直接操纵 PDF（例如填写表单）方面能力有限；PDF skill 正是用来补齐这类可操作能力。

最小可用的 Skill 是一个包含 `SKILL.md` 的目录。`SKILL.md` **必须以 YAML frontmatter 开头**，其中包含两个必填元数据字段：

- `name`：技能名称（如图 [08-01.webp](../../../raw/anthropic/assets/08-01.webp) 中 `name: pdf`）；
- `description`：简短用途描述（如图中 `Comprehensive PDF toolkit for extracting text and tables, merging/splitting documents, and filling-out forms.`）。

结合正文与图 [08-01.webp](../../../raw/anthropic/assets/08-01.webp)、[08-02.webp](../../../raw/anthropic/assets/08-02.webp)、[08-03.webp](../../../raw/anthropic/assets/08-03.webp)，渐进式披露明确划分为三个（及以上）层级：

| 层级 | 文件载体 | 进入上下文的时机 | 图 `08-03.webp` 标注 Token 量级 | 在 PDF Skill 中的实例 |
|---|---|---|---|---|
| **Level 1** | `SKILL.md` 顶部 YAML frontmatter（`name`、`description`） | **始终加载**（启动时预载入系统提示词） | `~100` | `pdf` 名称与提取文本/表格、合并拆分、填表简介 |
| **Level 2** | `SKILL.md` 的 Markdown 正文 | **Skill 触发时加载**（模型判定当前任务相关后读取全文） | `<5k` | `## Overview`（指向 `./reference.md` 与 `./forms.md`）与 `## Quick Start`（`pypdf` 示例） |
| **Level 3+** | 目录内打包的附加文件（文本、脚本、数据） | **由 Claude 按需导航加载**（或直接执行） | `unlimited*`（原文强调实质无界） | `reference.md`（高级 `pypdfium2` 用法）、`forms.md`（填表步骤）、`extract_fields.py`（表单字段提取脚本） |

原文特别解释了 `unlimited*` 的含义：因为 Agent 具备文件系统与代码执行工具，在完成某个具体任务时**不需要把整个 Skill 的全部内容读进上下文窗口**，所以一个 Skill 目录里可以打包的上下文规模实质上是无界的（effectively unbounded）。

> **目录组织细节（据配图核实）**：原文正文未强制规定固定子目录名（如 `references/` vs 平铺）。图 `08-00.webp` 中既有扁平结构（`skills/pdf/forms.md`、`skills/pdf/extract_fields.py`），也有嵌套结构（`skills/docx/ooxml/spec.md`、`editing.md`）；图 `08-02.webp` 的 `forms.md` 演示路径引用 `scripts/check_fillable_fields` 与 `scripts/extract_form_field_info.py`。这表明 Skill 内部目录结构由作者按领域逻辑自由组织，关键在于从 `SKILL.md` 出发建立清晰的按名引用路径。

### 2.3 上下文窗口动态演进（Context Window Trace）

图 [08-04.webp](../../../raw/anthropic/assets/08-04.webp) 与正文 `Skills and the context window` 给出了用户请求「根据你对我的了解填写这份 PDF（附件 `/mnt/uploads/order_form.pdf`）」时，上下文窗口的四步变化序列：

```mermaid
sequenceDiagram
    autonumber
    participant Sys as System Prompt (预载 Level 1)
    participant User as 用户消息
    participant Claude as Claude (主循环)
    participant Bash as Bash / 文件系统 (/mnt/skills)

    Sys-->>Claude: 核心提示词 + 已安装 Skill 元数据列表<br/>(bigquery, docx, nda-review, pdf, pptx, xlsx)
    User->>Claude: "Fill out this PDF..." + /mnt/uploads/order_form.pdf
    Note over Claude: Step 1-2: 匹配元数据，决定触发 pdf Skill
    Claude->>Bash: Bash("cat /mnt/skills/pdf/SKILL.md")
    Bash-->>Claude: stdout: SKILL.md 完整内容 (Level 2)
    Note over Claude: Step 3: 见正文指向 forms.md，按需深钻填表分支
    Claude->>Bash: Bash("cat /mnt/skills/pdf/forms.md")
    Bash-->>Claude: stdout: forms.md 内容 (Level 3)
    Note over Claude: Step 4: 基于已加载指令继续执行填表任务<br/>(可进一步直接运行 extract_fields.py，不读脚本原文)
```

一个值得注意的机制特征是：Skill 的“触发”在运行时并没有专用神秘 RPC，而是**模型自主决定调用 `Bash` 工具去读取对应目录的 `SKILL.md`（以及随后按需读取 `forms.md`）**，文件内容通过 `Tool result` 的 `stdout` 进入上下文。

### 2.4 Skills 与代码执行（确定性计算外包）

`Skills and code execution` 一节解释了为何 Skill 要打包可执行脚本而不只写 Markdown 指南，提出两大理由：

1. **成本与效率**：大模型擅长很多任务，但用 Token 生成去完成排序（sorting a list）等操作，远比直接运行排序算法昂贵。
2. **确定性可靠性（deterministic reliability）**：许多应用要求只有传统代码才能提供的一致性与可重复性。

在 PDF 示例（图 [08-05.webp](../../../raw/anthropic/assets/08-05.webp)）中，`forms.md` 指示 Claude 先检查是否有可填写表单字段，再运行预写的 `extract_fields.py`（底层使用 `pypdf.PdfReader` 与 `get_fields` 将表单字段导出为 JSON）。**最关键的收益在于：Claude 可以直接执行这个脚本，而既不需要把脚本代码本身读入上下文，也不需要把整份 PDF 读入上下文。**

### 2.5 开发、评测与安全原则

原文 `Developing and evaluating skills` 给出四条实操准则：

1. **从评测起步（Start with evaluation）**：先在代表性任务上跑 Agent，观察它在哪里卡壳或缺少上下文，再增量式构建 Skill 补足具体缺口。
2. **面向扩展做拆分（Structure for scale）**：当 `SKILL.md` 变得臃肿时拆分到独立文件并引用；把**互斥或很少同时用到的上下文**放在分离路径上以节省 Token。**同时明确脚本的双重角色**：代码既可以是可执行工具，也可以是参考文档，必须清楚告知 Claude 应当**直接运行脚本**还是**把脚本读进上下文作参考**。
3. **站在 Claude 的视角观察（Think from Claude's perspective）**：监控真实场景中 Skill 的调用轨迹，留意意外路径或对某些上下文的过度依赖。尤其关注 `name` 和 `description`，因为它们是 Claude 决定是否触发该 Skill 的直接依据。
4. **与 Claude 协同迭代（Iterate with Claude）**：在协作完成任务时，让 Claude 把成功做法与常见错误沉淀进 Skill 的上下文和代码；若它在某次使用 Skill 时偏离轨道，让它**自我反思（self-reflect）**出了什么问题。与其事前凭空猜测模型需要什么，不如靠这个过程发现模型真正需要的上下文。

`Security considerations when using Skills` 则直指核心风险：由于 Skill 同时通过**指令**和**代码**赋予 Claude 新能力，恶意 Skill 可能导致环境漏洞、数据外泄（exfiltrate data）或非预期操作。原文建议：

- 优先只安装**可信来源**的 Skill；
- 对来源可信度较低的 Skill，使用前必须**彻底审计（thoroughly audit）**目录内打包的所有文件内容；
- 重点核查两类内容：**代码依赖与随附资源（如图片或脚本）**，以及**任何指示 Claude 连接潜在不可信外部网络源的指令或代码**。

### 2.6 产品覆盖与未来演进方向

截至 2025-10-16，Agent Skills 已在四个产品界面落地：`Claude.ai`、`Claude Code`、`Claude Agent SDK`、`Claude Developer Platform`。原文勾勒了三个后续方向：

1. 完善创建、编辑、发现、共享与使用 Skill 的全生命周期能力，支持组织与个人共享上下文与工作流；
2. 探索 Skill 与 **MCP（Model Context Protocol）** 的互补关系——由 Skill 教导 Agent 如何用外部工具与软件完成更复杂的工作流；
3. 更远期的愿景：让 Agent 能够**自行创建、编辑和评测 Skills**，把自身行为模式固化为可复用能力。

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：`Anth-08` 是一篇**概念发布与工程实践指南**，原文正文**不包含任何定量对比实验、基准得分或 A/B 指标表**。下面如实列出原文提供的唯一量化级参考（来自配图 `08-03.webp`）及定性工程案例，供台账查验，切勿误引为实测基准数据。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 渐进式披露三层 Token 预算（图示估算） | 单个 Skill 在上下文窗口的占位规模（Level 1 / 2 / 3+） | 未设对照实验 | 图示量级：Level 1 `~100` Tokens；Level 2 `<5k` Tokens；Level 3+ `unlimited*` | 图 [08-03.webp](../../../raw/anthropic/assets/08-03.webp) | **属架构示意量级，非实测均值/上限 SLA**；若安装几十上百个 Skill，Level 1 总开销仍线性增长 |
| PDF Skill 表单填写示例 | 填充附件 `/mnt/uploads/order_form.pdf` | 正文定性指出：裸 Claude 理解 PDF 较强但直接操纵（填表）受限 | 无定量成功率；展示通过 `Bash("cat ...")` 依次读取 `SKILL.md`、`forms.md` 并执行 `extract_fields.py` 提取表单字段 JSON | `The anatomy of a skill` 及图 `08-00`–`08-05` | 仅作单案例流程走查，未报告填表准确率、耗时、Token 消耗或失败率 |
| 排序任务效率定性对照 | 列表中元素排序（说明性反例） | 通过 LLM Token 生成排序 vs 调用传统排序算法脚本 | 无量化倍差；定性断言 Token 生成排序“远更昂贵”，且缺乏代码提供的确定性可靠性 | `Skills and code execution` | 属第一性原理说明，未附具体列表长度、成本对比或测试脚本 |

### 3.2 原文图表与本地资产索引

全部 6 张本地资产均为原文内嵌的 `.webp` 示意架构图，且多处关键信息（如 Token 量级、示例路径与 `pypdfium2` 等库名）**仅出现在图片内、未写入 Markdown 正文**：

| 本地资产 | 图题 / 核心内容 | 回答的核心问题 | 关键独有信息 / 核查备注 |
|---|---|---|---|
| [08-00.webp](../../../raw/anthropic/assets/08-00.webp) | `Agent + Skills + Virtual Machine` | Skill 在整个 Agent 运行时里放在哪、和 MCP/VM 是什么关系？ | 展示左侧 `Core system prompt` + 6 个 Skill 图标 + 3 个远端 MCP Server，经 `use computer` 连接右侧含 `Bash/Python/Nodejs` 的 VM 文件系统；展示 `bigquery`、`docx/ooxml`、`nda-review`、`pdf` 四种目录示例 |
| [08-01.webp](../../../raw/anthropic/assets/08-01.webp) | `A simple SKILL.md file` | 一个最小 `SKILL.md` 长什么样？ | 展示 `pdf/SKILL.md` 的 YAML frontmatter（`name: pdf`、`description: ...`）及 Markdown 正文（`## Overview` 引用 `./reference.md` 与 `./forms.md`，`## Quick Start` 用 `pypdf` 读页数） |
| [08-02.webp](../../../raw/anthropic/assets/08-02.webp) | `Bundling additional content` | 复杂 Skill 如何拆出附加文件而不撑爆主入口？ | 展示 `SKILL.md` 指向 `pdf/reference.md`（提到 `pypdfium2` 库、Apache/BSD 许可）与 `pdf/forms.md`（先跑 `scripts/check_fillable_fields` 分支再跑 `scripts/extract_form_field_info.py`） |
| [08-03.webp](../../../raw/anthropic/assets/08-03.webp) | Progressive Disclosure 三层表格 | 每一层在什么时候进上下文、占多少 Token？ | **正文唯一缺失的量化量级**：Level 1 `~100`（Always loaded）、Level 2 `<5k`（Loaded when Skill triggers）、Level 3+ `unlimited*`（Loaded as-needed） |
| [08-04.webp](../../../raw/anthropic/assets/08-04.webp) | `Skills and the Context Window` | 运行时上下文窗口具体经历了哪几步变化？ | 以 `/mnt/uploads/order_form.pdf` 为例，给出完整伪轨迹：两轮 `Bash("cat /mnt/skills/pdf/...")` 与 `Tool result: {stdout: ...}` |
| [08-05.webp](../../../raw/anthropic/assets/08-05.webp) | `Bundling executable scripts` | 可执行脚本如何从指导文档中被引用并执行？ | 展示 `pdf/forms.md` 调用 `python ./extract_fields.py <input.pdf> <fields.json>` 及其 `pypdf` 代码骨架；**细读勘误**：图内脚本示意存在两处排版笔误（`if __name__ = "__main__":` 少一个 `=`、`len(sys.argv) ≠ 3` 用了 Unicode 符号 `≠`），且脚本路径与 `08-02.webp` 的 `scripts/extract_form_field_info.py` 不一致，落地时勿直接照抄图片代码 |

### 3.3 重要外部链接与延伸资源

下表收录 `Anth-08` 正文与文首更新块直接引用的 9 个外部链接（不含本文自身官方 URL；采集溯源链接 `https://x.com/mr_mofun/status/2133530353814192356` 仅位于本地归档 frontmatter `via`）：

| 编号 | 链接名称 | URL | 原文中的作用 |
|---|---|---|---|
| 1 | Agent Skills 开放标准（2025-12-18 更新） | <https://agentskills.io/> | 跨平台可移植开放标准主站 |
| 2 | Claude Code | <https://claude.com/product/claude-code> | 具备本地代码执行与文件系统的通用 Agent 例证 |
| 3 | Agent Skills 发布公告 | <https://www.anthropic.com/news/skills> | 介绍 Agent Skills 及其跨产品支持范围 |
| 4 | Claude 文档编辑能力公告 | <https://www.anthropic.com/news/create-files> | 引出 PDF skill 所支撑的真实文档创建/编辑场景 |
| 5 | PDF skill 开源实现 | <https://github.com/anthropics/skills/tree/main/document-skills/pdf> | 全文解剖示例的真实代码与文档目录 |
| 6 | Claude.ai | <http://claude.ai> | 原文所列支持 Agent Skills 的产品端之一（原文使用 `http://`） |
| 7 | Model Context Protocol (MCP) | <https://modelcontextprotocol.io/> | 原文提出后续与 Skills 互补的外部工具协议 |
| 8 | Agent Skills 官方文档 | <https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview> | 入门规范与开发文档入口 |
| 9 | Claude Cookbooks — Skills | <https://github.com/anthropics/claude-cookbooks/tree/main/skills> | 官方 Skills 实践示例仓库 |

## 4. 产品与 UX 视角提炼

从产品设计视角看，`Anth-08` 最具穿透力的变化在于**把“定制垂直 Agent”改造成“分发可组合的入职手册”**：

1. **降低定制门槛，改变创作人群**：过去想让 Agent 干好一项专业活，往往需要工程师搭建独立 Agent、编排提示词与工具链。Skill 把载体降维成**普通目录 + Markdown**，组织内的领域专家与普通用户也能把自己熟悉的业务 SOP 沉淀并分享出去，并在 `Claude.ai`、`Claude Code`、SDK 与 API 间保持同一套心智。
2. **让能力“可按需出现”而非堆砌在设置面板里**：用户不需要每次在数十个专用机器人之间切换，也不必手动勾选本次任务要开启哪个工作流插件——只要提前安装好 Skill，主 Agent 会结合用户上传的文件与自然语言需求自动匹配并加载。但这也带来隐含的产品责任：需要让用户看得见**当前触发了哪个 Skill**（如图 `08-04.webp` 中 Claude 先说 `"Certainly! I'll use the PDF Skill to help"`），否则出现错误行为时用户无从定位来源。
3. **协同共创的激活路径（Co-authoring UX）**：原文建议“一边与 Claude 干活，一边让它把成功做法和踩坑总结进 Skill；走偏时让它自我反思”。这实际上指明了一条极低摩擦的 Skill 生产流——**用户不必从空白编辑器开始写规范，而是先跑真实任务，再把轨迹沉淀为可复用资产**。
4. **信任与供应链提示必须前置到安装体验**：由于 Skill 同时包含“自然语言指令”与“可执行代码”，产品层面不能把它包装成无害的“提示词皮肤”。引入第三方/低信任来源 Skill 时，应提供清晰的文件清单预览、外部联网与代码依赖提示，帮助用户在启用前做知情审查。

## 5. 工程与生产落地提炼

基于原文机制与 6 张配图，可以直接提炼出一套可执行的 Skill 工程落地清单：

1. **把 `name` 和 `description` 当作一级路由接口设计**：启动期唯一常驻上下文的就是 YAML frontmatter。描述太泛会导致误触发或与其他 Skill 混淆，太窄会导致漏触发；把详细操作步骤塞进 `description` 则会白白稀释每个会话的基线预算。
2. **严守三层结构，把互斥路径拆开**：主 `SKILL.md` 只保留概览、高频快速开始和导航指针（目标控制在图 `08-03.webp` 给出的 `<5k` Token 量级内）。罕见或互斥分支（例如 PDF 的“高级渲染库参考”与“表单填写流程”）必须拆进独立文件，避免每次触发都为用不到的分支付 Token 税。
3. **能用确定性代码完成的步骤，绝不交给 Token 生成**：排序、解析 PDF 字段、格式校验等任务统一封装为目录内脚本，只让脚本返回精炼结果（如字段 JSON 或文件路径），避免把脚本源码或原始二进制/大文件读进上下文。
4. **显式标注脚本的“双重角色”**：原文特别提醒，目录里的代码既可能是**直接运行的工具**，也可能是**供参考阅读的文档**。在 `SKILL.md` 或子文档里必须用明确动词区分（例如“运行 `python ./extract_fields.py ...`” vs “如需了解字段结构请阅读 ...”），防止模型浪费 Token 通读可执行脚本，或误执行示例代码。
5. **用真实失败轨迹驱动迭代，而不是靠猜**：先建立代表性测试任务集跑裸 Agent，只针对暴露出的能力缺口增量补 Skill；遇到偏航时回看调用轨迹（有没有加载对文件、有没有跳过关键脚本、是不是过度依赖某段参考），并利用模型自我反思协助定位缺失上下文。
6. **像审计代码依赖一样审计外部 Skill**：将 Skill 视为**包含 Prompt 注入面与代码执行面的复合依赖包**。入库前逐文件检查：代码依赖、随附脚本与非文本资源（如图片）、任何要求访问外部网络源的指令或代码。

## 6. 原文局限、隐含前提与未决问题

以审慎的研究眼光读 `Anth-08`，原文刻意保持轻量、入门友好，因此也留下了若干未讨论的边界与隐含前提：

1. **零定量评测与路由失败样本**：原文没有给出任何触发准确率/误触发率、端到端完成率、延迟增加量（多轮 `Bash("cat ...")` 显然会增加推理往返），也没有展示当已安装 Skill 增长到几十甚至上百个时，Level 1 的 `~100` Token/个累计开销和 `description` 冲突该如何处理。
2. **高度依赖“文件系统 + 代码执行 VM”底座**：`Anth-08` 默认 Agent 拥有受控本地/容器 VM 与 `Bash`、`Python`、`Nodejs` 运行时。对于没有沙盒执行环境、只有纯 API Tool Calling 的应用形态，如何实现等价的 Level 2/3 懒加载与确定性脚本调用，原文并未给出方案。
3. **未提供机器可读的权限声明或沙箱策略**：安全章节仅停留在“只装可信来源、人工通读审计文件与外联代码”的建议层面，没有规定 Skill 清单里是否应声明最小权限（例如网络白名单、可读写路径、允许调用的 MCP 工具范围），也没有讨论恶意内容藏在非文本资源（原文点名了 `images`）或动态生成代码中时如何做自动化静态/动态防线。
4. **未说明版本管理、冲突消解与依赖漂移**：当两个 Skill 的 `name` 或适用范围重叠、当业务规则改版导致旧版 Skill 失效、或当随附脚本依赖的第三方库（如 `pypdf`、`pypdfium2`）版本变化时，如何做隔离、回滚和兼容性校验，原文留白。
5. **“Skill vs MCP”边界尚停留在愿景层**：原文写到“将探索 Skills 如何补充 MCP”，但尚未给出清晰的决策树——什么能力该做成 MCP Tool、什么该写成 Skill 文档、什么该做成 Skill 里的本地脚本？
6. **图文内部微小的细节不一致**：图 `08-02.webp` 的脚本路径为 `scripts/extract_form_field_info.py`，图 `08-00.webp` 与 `08-05.webp` 为 `./extract_fields.py`，且 `08-05.webp` 存在 `=` 与 `≠` 的示意图笔误；若读者直接把图内片段当生产规范复制，容易产生路径与语法困惑。

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **[`01-全景全书` §4.3](../../../docs/01-全景全书.md#sec-4-3)（第 464–480 行；总账第 1073 行）**：已准确覆盖三层渐进式披露表（YAML frontmatter / `SKILL.md` 正文 / 附属参考与脚本）、“脚本仅将执行输出送入上下文”的核心机制、以及第三方 Skill 安全审计要点。总账第 1073 行对 `Anth-08` 的一行概括准确。
- **[`03-工程精要` §3.3](../../../docs/03-工程精要.md#sec-3-3)（第 212–220 行）**：第 214 行显式引用 `Anth-08`，用售后“按缺货原因准备补发说明”的场景生动阐释了渐进式披露，并延伸出适用范围与近邻反例、确定性计算外包、规则版本与在途草稿作废等实用工程问题。
- **[`02-产品精要` §10.4](../../../docs/02-产品精要.md#sec-10-4)（第 507 行）**：索引将该篇近似映射到 `§10.4`，但核查正文后确认**全书正文未出现 `Anth-08` 引用**；第 507 行仅结合 `DS-03` 与 `MiniMax §5.2–5.3` 讨论了共享 Skill/插件的复用与维护回本成本，第 466 行仅引用 `OAI-09` 讨论 Skill 评测。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **目标书：`01-全景全书` · 建议章节：`§4.3`**
   - **Token 量级口径偏离**：正文第 471 行写“每个 Skill 约几十 Token”，而 `Anth-08` 配图 [08-03.webp](../../../raw/anthropic/assets/08-03.webp) 原口径为 Level 1 **`~100` Tokens**、Level 2 **`<5k` Tokens**、Level 3+ **`unlimited*`**。建议回填原图数值并注明“系官方示意量级，非实测基准”。
   - **缺失运行时底座与轨迹机制**：未说明 Skill 目录挂载在具备 `Bash/Python/Nodejs` 的 Agent 虚拟机中，且触发本质是模型调用 `Bash("cat /mnt/skills/...")`（图 `08-00`、`08-04`）。
   - **缺失“脚本双重角色”与作者迭代法**：原文 `Structure for scale` 强调必须明确指示模型是**运行脚本**还是**作为文档阅读**，且 `Developing and evaluating skills` 提出“从评测起步 + 让 Claude 自我反思协同迭代”，目前 `§4.3` 缺失这两条。
   - **目录结构表述过窄**：第 473 行固定列了 `references/`、`templates/`、`scripts/`，建议注明 `Anth-08` 原示例既支持扁平文件也支持嵌套子目录，无刚性子目录规定。
   - **安全审计来源归属需区分**：第 480 行将“环境变量读取、凭据路径访问、诱导绕过确认的 Prompt 注入”一并标注在 `(Anth-08)` 名下；核查原文，原文点名的是**代码依赖、随附资源（如图片或脚本）、连接不可信外部网络源的指令或代码**，其余具体检查项宜标注为工程延伸。
   - **漏标开放标准更新**：未提及文首 2025-12-18 更新的跨平台开放标准 [agentskills.io](https://agentskills.io/)。
2. **目标书：`02-产品精要` · 建议章节：`§10.4`（或工具/能力封装相关小节）**
   - **索引与正文脱节**：索引映射 `Anth-08` 到 `≈10.4`，但正文零引用。建议补充 `Anth-08` 的核心产品心智——**“给新员工写入职指南”**（让非工程师可共享沉淀流程，替代碎片化定制 Agent）、**触发过程透明化**（让用户看见用了哪个 Skill），以及**“边做边让 Agent 反思沉淀”的共创 UX** 与**安装第三方 Skill 前的来源/联网/代码风险告知**。
3. **目标书：`03-工程精要` · 建议章节：`§3.3`**
   - **缺少原文 Token 预算与上下文加载机制**：未呈现 `~100` / `<5k` / `unlimited*` 示意预算，也未指出“脚本直接执行不占用代码阅读 Token”与“多步 `Bash` 读取带来的额外往返”的工程权衡。
   - **缺少脚本双角色契约**：建议补入一句硬约束——在 Skill 文档里明确区分某脚本是“直接执行”还是“按需读入作参考”。
   - **缺少第三方 Skill 入库审计清单**：第 220 行覆盖了权限与规则版本，但漏掉了 `Anth-08` 原文强调的代码依赖、附带图片/脚本资源与不可信外联检查。
   - **缺少评测起步与轨迹反思流程**：建议在跨厂商回归测试前，补上 `Anth-08` 原生的“先跑代表性任务暴露缺口 → 观察轨迹 → 让模型自我反思”轻量起步闭环。

## 8. 互动学习素材雏形

### 反例场景：把 400 行运维手册塞进 `description` 的“超级 Skill”

某团队为内部客服写了一个 `order-ops` Skill。为了让模型“绝对不会漏触发”，工程师把退货条件、7 个地区时区规则、3 套赔偿话术和一段 80 行的 Python 校验脚本全塞进了 `SKILL.md` 顶部的 YAML `description` 字段，且没有拆分子文件。上线后出现三个后果：

1. 即便用户只是问“你好，怎么修改密码”，每次会话启动都要背负上千 Token 的无关运维规则；
2. 模型的注意力被大量低相关细则稀释，其他 Skill 的触发判断随之变差；
3. 当团队想复用同一套退款计算逻辑时，模型每次不是直接运行脚本，而是照着 `description` 里的代码“手算”结果，金额与日期频繁出错。

**对照原文诊断**：这同时违反了 Level 1 轻量化原则（只放路由元数据）、Level 2/3 按需拆分原则（互斥细则拆入子文件），以及“确定性计算交由脚本直接执行、不要读入或靠 Token 生成”原则。

### 证据判断题

**题目**：根据 `Anth-08` 的原文与配图，以下哪一项说法**最符合原文事实**？

- A. Anthropic 在基准测试中证明：使用 Agent Skills 相比传统系统提示词可将 PDF 填表准确率提升到 90% 以上。
- B. 在 PDF Skill 示例中，模型把 `extract_fields.py` 完整代码先读入上下文，再把代码逐行转写为 Bash 命令执行。
- C. 原文指出 Skill 可打包的附加内容实质上是无界的（图 `08-03.webp` 标注为 `unlimited*`），因为具备文件系统与代码执行工具的 Agent 无需把整个 Skill 一次读进上下文窗口。
- D. 原文规定所有 Skill 目录必须严格命名为 `references/`、`templates/`、`scripts/` 三个固定子目录，否则系统提示词无法识别。

<details>
<summary>点击查看答案与解析</summary>

**正确答案：C**。

- **A 错误**：`Anth-08` 全文没有任何定量基准测试或“90% 以上”的准确率结果；PDF skill 仅作结构解剖示例。
- **B 错误**：恰恰相反，原文 `Skills and code execution` 强调 Claude 可以**直接运行**该 Python 脚本，**无需把脚本或 PDF 读入上下文**。
- **C 正确**：见原文第 74 行及图 `08-03.webp`（Level 3+ 标注为 `unlimited*`）。
- **D 错误**：原文仅要求目录内包含以 YAML frontmatter（含 `name` 和 `description`）开头的 `SKILL.md`；图 `08-00.webp`、`08-02.webp` 同时展示了扁平文件与 `ooxml/`、`scripts/` 等自定义子目录。

</details>

### 可动手小练习：把你的一个高频重复动作拆成 3 层 Skill 草案

选一个你每周都要重复做的小任务（例如“把会议纪要整理成带待办和风险的周报”或“检查 Markdown 文档里的死链与格式问题”），在本地新建一个草稿目录，只写最小骨架并完成自检：

1. **Level 1**：编写 `SKILL.md` 的 YAML frontmatter（只写 `name` 与 ≤2 句的 `description`，写明“何时用”，不写操作步骤）。
2. **Level 2**：在 `SKILL.md` 正文写一份 1 页以内的 `## Overview` 与快速开始，并留出至少 1 个指向互斥子分支的链接（例如 `./edge-cases.md`）。
3. **Level 3**：挑出一个**最适合确定性代码**的步骤（如抽取全部 URL、核对日期格式或统计字数），拟写一个独立脚本，并在 `SKILL.md` 中明确写清楚：“**直接运行**该脚本，不要将脚本全文读入上下文”。
4. **安全自检**：假设这个目录是你从陌生仓库下载的，列出你在启用前必须逐项人工核查的 3 个点（代码依赖、随附非文本/脚本资源、外联请求指令）。

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

到 2026 年底，`Anth-08` 的 **Agent Skills** 已被证实是跨厂商收敛最稳的轻量工程原语之一，并在 `SKILL.md` 开放标准（agentskills.io）下跨平台流通。对照五大跨厂不变量，有四项设计长期成立：

1. **三层渐进式披露**：启动仅常驻极短元数据（`name` / `description` / `path`），命中后读 `SKILL.md`，分支细则留待按需读取。这既控住基线上下文膨胀，又为 Anthropic 后期“单主循环折叠”（[Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md)）与提示词减法（[Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)）提供了规程容器。
2. **控制流与数据流分离**：把校验、解析等确定性步骤封装为脚本直接执行，只回传精炼输出，与 [Anth-07](../anthropic/Anth-07-code-execution-with-mcp.md) 的代码化 MCP、[OAI-03](../openai/OAI-03-skills-shell-compaction.md) 的 `/mnt/data` 磁盘交接和 [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) 的沙箱 PTC 同源。
3. **目录 + Markdown 的跨环境可移植性**：“新员工入职指南”跨越桌面、CLI 与容器，支撑 [OAI-03](../openai/OAI-03-skills-shell-compaction.md) 的 `Start local → Move to hosted containers → Keep skills the same` 迁移闭环。
4. **脚本“双重角色”契约**：显式区分直接执行工具与参考文档，避免浪费 Token 通读代码或误跑示例。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

作为 E2（2025-10）的奠基博文，`Anth-08` 在**规模化路由、评测透明度、安全边界与复用经济学**上的简化假设，均已在 2026 年被后续文献修正或收窄：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **Level 1 仅 `~100` Token/个且可自主可靠触发** | 少量示例（如 6 个互不重叠技能），无百级规模与触发率数据 | **已收窄**：未调用轮次仍持续征收持有税，近邻 Skill 会抢占触发。[OAI-03](../openai/OAI-03-skills-shell-compaction.md) 披露 Glean 接入后触发率一度**降约 20%**（补负例后恢复）；[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) 给出盈亏平衡复用率 $r_c^* = \alpha_c h_c / \bar{\Delta}_c$，要求严控未调用常驻成本。 | [OAI-03](../openai/OAI-03-skills-shell-compaction.md)、[OAI-09](../openai/OAI-09-eval-skills.md)、[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| **安全防御靠人工审计依赖、脚本与外联代码** | 仅装可信来源，人工通读静态目录 | **已被运行环境硬隔离取代为主防线**：[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md) 指出“审计过连接器 ≠ 审计过读入数据”，VM 与出向控制才是硬天花板；[OAI-03](../openai/OAI-03-skills-shell-compaction.md) 将「Skills + 联网」列为高风险，强制双层域名白名单与 `domain_secrets` 凭据外移。 | [Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)、[OAI-03](../openai/OAI-03-skills-shell-compaction.md)、[DS-09](../deepseek/DS-09-proto-004-prompts.md) |
| **“边做边反思 + 少量试跑”即够迭代** | 概念普及期，零定量基准 | **已升级为双轨自动评测**：[OAI-09](../openai/OAI-09-eval-skills.md) 给出 10–20 条四象限提示词（显式/隐式/领域/负例）+ JSONL 过程检查 + Rubric 评分；[Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) 要求至少 10 条黄金样本起步。 | [OAI-09](../openai/OAI-09-eval-skills.md)、[Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) |
| **Skill 统一承载分步微操规则** | 面向 2025 年模型，需细则补短板 | **需随模型升级减法重测**：[Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) 证实强模型下过密助推词与验证仪式反增成本（`+~11%` / `+~23%`）。应长期保留组织口径与确定性脚本，定期剥离旧防呆补丁。 | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[DS-09](../deepseek/DS-09-proto-004-prompts.md) |
| **“Agent 自主创建维护 Skills”远期愿景** | 文末展望，无闭环治理 | **仅在“引证 + 阈值审批”下有限兑现**：[Goog-05](../google-cloud/Goog-05-knowledge-catalog-self-learning.md)（Preview）扫描脱敏轨迹自动补缺，但须附来源引用与置信度并经人工 CR 分流。 | [Goog-05](../google-cloud/Goog-05-knowledge-catalog-self-learning.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [OAI-03 · 用 Shell、Skills 和上下文压缩完成长任务](../openai/OAI-03-skills-shell-compaction.md) | OpenAI · 2026-02-11 | **共识 + 生产加固**：对齐 `SKILL.md` 标准，补上双层白名单、`domain_secrets`、负例写法及 Glean 触发跌 20% 反例。 | 涉外网或 API 鉴权的 Skill 直接照搬双层白名单与 Sidecar 凭据注入。 |
| [OAI-09 · 如何系统地评测 Agent Skills](../openai/OAI-09-eval-skills.md) | OpenAI · 2026-02-11 | **互补补完**：把轻量起步拆成 10–20 条四象限触发集、`codex exec --json` 确定性检查与二趟 Rubric 评分。 | Skill 超 5 个或跨模型升级前，先补含负例的触发回归集。 |
| [MiniMax-01 · MiniMax Code：面向 Agent 效率的 Harness 工程](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) | MiniMax · 2026-12-08 | **经济学反例**：指出“安装量 ≠ 复用价值”，用持有成本与 `r_c*` 量化未调用轮次的常驻税。 | 按真实调用频次清理僵尸 Skill，低频能力改按需搜索发现。 |
| [Goog-05 · Knowledge Catalog 如何自动补充业务知识](../google-cloud/Goog-05-knowledge-catalog-self-learning.md) | Google Cloud · 2026-10-23 | **演进参照（Preview）**：将自造技能推进为脱敏轨迹自学习闭环，但强制置信度门限与人工 CR。 | 漂移口径优先建“轨迹提案 → 人工审批”管道，勿放开静默覆写。 |
| [DS-09 · 原型 004 · 提示词与规则优先级](../deepseek/DS-09-proto-004-prompts.md) | DeepSeek · 2026-10-31 | **边界分歧（规范原型）**：支持 Team Skills 按需加载，但以五级优先级将可编辑技能与代码锁死授权面硬隔离。 | 严禁把权限、审批闸门或账户封装写进可编辑 `SKILL.md`。 |

> 厂内纵深脉络见：[Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)（对照 E2 工具技能组合 → E4 单主循环折叠与 Harness 减法）。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四条「待跨篇复核问题」逐条解答**：

1. **`Anth-06`、`Anth-07` 与 `Anth-08` 的架构边界**：三者正交——`Tool Search`（[Anth-06](../anthropic/Anth-06-advanced-tool-use.md)）管**发现层**定义瘦身；PTC / 代码化 MCP（[Anth-07](../anthropic/Anth-07-code-execution-with-mcp.md)）管**执行与数据流层**载荷隔离；`SKILL.md` 管**程序性经验层**流程与本地脚本。至 [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md)，三者合一取代部门式多子代理。
2. **大规模 Skill 库触发退化与评测演进**：仅靠百条 Level 1 描述直接路由确会退化。实证解法是用 `Use when / Don't use when` 负例与四象限回归集守住触发率（[OAI-03](../openai/OAI-03-skills-shell-compaction.md)、[OAI-09](../openai/OAI-09-eval-skills.md)），并用 `r_c*` 约束低频常驻总量（[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md)）。
3. **安全模型从人工审计到运行时强隔离**：2026 年仍无替代沙盒的完美静态权限清单，主力防线是 VM/OS 隔离、双层出向白名单、Sidecar 凭据外移与代码强制授权闸门（[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)、[OAI-03](../openai/OAI-03-skills-shell-compaction.md)、[DS-09](../deepseek/DS-09-proto-004-prompts.md)）；人工审计退守入库前检查。
4. **跨代 Skill 粒度与“Agent 自造 Skill”兑现度**：长期保留的是**私有业务契约、模板与确定性脚本**，旧模型防呆微操须定期删减（[Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)）。自造 Skill 截至 2026 年底仍处“人工把关共创”或“轨迹提案 + 人工 CR”预览态（[Goog-05](../google-cloud/Goog-05-knowledge-catalog-self-learning.md)）。

**升级后「一全两精」与综合母稿精确落位**：
- 三书：`01-全景全书` [4.3](../../../docs/01-全景全书.md#sec-4-3) · `02-产品精要` [≈10.4 技能复用](../../../docs/02-产品精要.md#sec-10-4) · `03-工程精要` [3.3](../../../docs/03-工程精要.md#sec-3-3)
- 综合：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

**互动学习网站模块点子：「Skill 常驻税与路由拥堵模拟器」**
- **模块名**：`Skill Portfolio Lab（技能包常驻税与触发拥堵模拟器）`
- **用户操作**：自由拖拽挂载 5–80 个 Skill（可切换“臃肿 `description`”vs“精炼 `Use when / Don't use when` 负例版”），调节各技能的复用权重系数与调用频次，并切换“无隔离直连”vs“双层白名单 + 脚本直接执行”。
- **观察到的认知反转**：① 实时仪表盘暴露**未调用轮次常驻账单**如何线性吞噬前缀预算，令低频 Skill 跌破盈亏线 `r_c*`；② 新增 3 个近邻 Skill 且不写负例时，路由混淆矩阵立刻报警主流程触发率下跌 ~20%，打破“多装总没坏处”直觉；③ 切到脚本直接执行后，上下文火焰图中代码文本占比骤降。
