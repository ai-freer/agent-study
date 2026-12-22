---
id: "Anth-09"
vendor: "Anthropic"
title_zh: "如何让 Agent 跨会话接力工作"
title_en: "Effective harnesses for long-running agents"
published_at: "2025-11-26"
era: "E2 (2025.09–2026.01)"
kind: "engineering"
domains:
  - "D5-长程框架与运行时"
  - "D2-循环与上下文工程"
  - "D6-评测与自进化飞轮"
official_url: "https://www.anthropic.com/research/effective-harnesses-for-long-running-agents"
raw_path: "raw/anthropic/09-effective-harnesses-for-long-running-agents.md"
assets_count: 1
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-09 · 如何让 Agent 跨会话接力工作

## 来源与元信息卡

| 字段 | 内容 |
| --- | --- |
| 中文标题 | 如何让 Agent 跨会话接力工作 |
| 英文原题 | Effective harnesses for long-running agents |
| 厂商 / 作者 | Anthropic（撰写：Justin Young；致谢 code RL、Claude Code 等团队及 13 位贡献者） |
| 发布日期与代际 | `2025-11-26` · `E2 (2025.09–2026.01)` |
| 资料类型 | `engineering`（工程研究博客，含示范提示流程、JSON 结构示例与配套开源 Quickstart） |
| 架构域 | `D5-长程框架与运行时`、`D2-循环与上下文工程`、`D6-评测与自进化飞轮` |
| 官方原文外链 | <https://www.anthropic.com/research/effective-harnesses-for-long-running-agents> |
| 本地原文链接 | [09-effective-harnesses-for-long-running-agents.md](../../../raw/anthropic/09-effective-harnesses-for-long-running-agents.md)（158 行，14,675 B） |
| 本地附件 / 图表 | 1 个动态 GIF 截图集：[09-00.gif](../../../raw/anthropic/assets/09-00.gif)（5 帧，1920×1080，544,502 B） |
| 现行三书映射 | [01-全景全书.md](../../../docs/01-全景全书.md#sec-5-1)（§0.2、§2.5、§5.1、§5.6）、[02-产品精要.md](../../../docs/02-产品精要.md#sec-4-4)（§4.4、§11.1）、[03-工程精要.md](../../../docs/03-工程精要.md#sec-4-3)（§4.3） |

---

## 1. 30 秒导读与问题语境

当开发者把持续数小时甚至数天的复杂任务交给 AI Agent 时，单次上下文窗口上限迫使 Agent 在**离散会话（discrete sessions）**中运行——每次新会话对上一班完全没有记忆，如同**轮班制工程团队中每名新成员上班时彻底失忆**。

即使 **Claude Agent SDK** 自带上下文压缩（compaction），在多窗口循环中运行前沿编码模型（**Opus 4.5**），仅给高层提示（如“做一个 `claude.ai` 的克隆应用”），仍无法交付生产级 Web 应用。压缩不能保证传递清晰无歧义的指令，也拦不住模型在行为上的结构性失误。

本文提出受人类优秀工程师习惯启发的 **two-fold solution**：

1. **Initializer agent（初始化代理）**：仅在**首轮会话**运行，用专属提示搭好地基——功能清单、启动与冒烟脚本 `init.sh`、进度日志 `claude-progress.txt` 及初始 git commit。
2. **Coding agent（编码代理）**：在**后续每轮会话**运行，先查目录、读日志、跑 `init.sh` 做冒烟，再**一次只推进一个功能**，经浏览器自动化端到端自验后，把代码留在“可合并到主分支的干净状态（clean state）”，通过 git commit 与进度文件交接。

开篇必须记住脚注 `[^1]`：**两者之所以被称为“两个代理”，只是初始用户提示（initial user prompts）不同；system prompt、工具集与整体 agent harness 完全相同。**

---

## 2. 原文核心架构与机制拆解

### 2.1 为什么仅靠 Compaction 不够：原文归纳的失效模式

原文在正文与总结表中拆解了裸跑长程编码 Agent 的失效模式。需要区分叙述层次：在 *The long-running agent problem* 一节中，作者先给出两个最初观察到的典型失败；在 *Testing* 一节补充了“最后一个主要失败模式”；最后在文末的总结表中把它们扩展整理为 **四类问题（Four common failure modes）**：

1. **企图一步登天（One-shotting）**：模型试图在单个窗口里写完整个应用，导致实现到一半时上下文耗尽。下一轮会话启动时面对的是半截实现、毫无文档的烂摊子，不得不花大量时间去猜上一班干了什么并把基础应用修回可运行状态。原文强调，**即便启用了 compaction，这一现象依然发生**，因为压缩未必能把清晰无歧义的指令交给下一轮。
2. **过早宣布项目完工（Premature victory）**：项目进行到中后期，已经有部分功能建成后，后来的 Agent 实例环顾四周看到“已经挺像回事了”，便直接宣称整个任务完成。
3. **未充分端到端测试就标记完成（Premature feature marking）**：在没有显式提示的情况下，Claude 改动代码后即使跑了单元测试或对开发服务器发了 `curl` 请求，也经常意识不到功能在端到端视角下其实跑不通，就急着将其标为完成。
4. **重复摸索环境与启动方式（Startup friction）**：文末表格单独列出第四类问题——每轮新会话都要重新花时间弄清楚怎么启动应用、怎么跑基础测试（对应 *Getting up to speed* 节提到的节省 token 收益）。

### 2.2 双阶段接力架构与跨会话状态流

下面这张流程图忠实还原了原文从首轮建场到后续循环接力、以及每一轮“先验旧、再做一、再验新、后提交”的完整控制流：

```mermaid
flowchart TD
    Prompt["用户高层提示 (如: build a clone of claude.ai)"] --> Init["首轮会话: Initializer Agent (同一 Harness + 专属初始用户提示)"]
    Init --> A1["feature_list.json (如 200+ 条功能项, 初始 passes=false)"]
    Init --> A2["init.sh (启动开发服务器 + 基础 E2E 冒烟测试)"]
    Init --> A3["claude-progress.txt (结构化进度日志)"]
    Init --> A4["初始 Git Commit (记录项目基线文件)"]

    A1 & A2 & A3 & A4 --> LoopStart["新会话启动: Coding Agent (空白上下文窗口)"]
    LoopStart --> S1["1. pwd 确认允许编辑的工作目录"]
    S1 --> S2["2. 读取 claude-progress.txt 与 git log --oneline -20"]
    S2 --> S3["3. 读取 feature_list.json, 挑选最高优先级未完成项"]
    S3 --> S4["4. 运行 init.sh 启动服务, 用 Puppeteer MCP 做基础 E2E 冒烟"]
    S4 --> Check{"前任是否留下破损状态?"}
    Check -- "是" --> FixFirst["先修复既有 Bug, 避免新功能雪上加霜"]
    FixFirst --> WorkOne["5. 仅针对单个未完成功能编写代码"]
    Check -- "否" --> WorkOne
    WorkOne --> E2E["6. 用 Puppeteer MCP 按人类用户路径端到端自验"]
    E2E --> Pass{"真实交互是否通过?"}
    Pass -- "否" --> Debug["定位并修复代码缺陷 (含视觉截图可见问题)"]
    Debug --> E2E
    Pass -- "是" --> Update["7. 仅将该项 passes 字段改为 true (严禁删改测试)"]
    Update --> Commit["8. 写描述性 Git Commit + 更新 claude-progress.txt (留出 Clean State)"]
    Commit --> DoneCheck{"清单是否全部 passes=true?"}
    DoneCheck -- "否" --> LoopStart
    DoneCheck -- "是" --> Finished["项目交付"]
```

### 2.3 环境管理三支柱（Environment Management）

原文在 *Environment management* 一节中明确引用了更新后的 *Claude 4 prompting guide* 中关于多上下文窗口工作流的建议（“为第一个上下文窗口使用不同的提示词”），并深入拆解了三个关键工程组件：

#### （1）结构化功能清单（Feature List）——为什么用 JSON 而不是 Markdown

为了同时遏制“一步登天”与“过早宣布完工”，Initializer Agent 被要求把用户的高层提示展开成一份详尽的功能需求清单。在 `claude.ai` 克隆案例中，这份清单包含 **超过 200 条功能（over 200 features）**，每条功能都用端到端用户行为描述（例如“用户可以打开新对话、输入查询、按回车并看到 AI 回复”），并在初始状态下**全部标记为 failing（`"passes": false`）**。

原文给出了一条功能项的完整 JSON schema 示例：

```json
{
  "category": "functional",
  "description": "New chat button creates a fresh conversation",
  "steps": [
    "Navigate to main interface",
    "Click the 'New Chat' button",
    "Verify a new conversation is created",
    "Check that chat area shows welcome state",
    "Verify conversation appears in sidebar"
  ],
  "passes": false
}
```

这里有两条极其具体的工程设计细节：

- **强约束修改权限**：提示词严格规定 Coding Agent **只能修改 `passes` 字段的状态**，并加入措辞强硬的禁令——*“It is unacceptable to remove or edit tests because this could lead to missing or buggy functionality.”*（删除或篡改测试是不可接受的，因为这会导致功能缺失或存在缺陷。）
- **格式选型经验（JSON > Markdown）**：作者经过实验后特意选择了 **JSON** 而非 Markdown，原因是相比自由文本格式的 Markdown 文件，**模型在编辑 JSON 文件时更不容易发生不当改动或整段覆盖（less likely to inappropriately change or overwrite）**。

#### （2）增量推进与“干净状态”（Incremental Progress & Clean State）

在初始脚手架就位后，每一轮 Coding Agent 被要求**一次只攻克一个功能（only one feature at a time）**。原文指出，这一约束对于遏制模型“一次想做太多”的倾向至关重要（critical）。

但只限制“一次做一项”还不够，结束会话前还必须让环境处于 **clean state**。原文对“clean state”给出了清晰的工程定义——**就是适合直接合并到主分支（main branch）的代码状态**：

- 没有重大 Bug；
- 代码有序且文档清晰；
- 其他开发者（或下一班 Agent）无需先替上一任收拾无关的烂摊子，就能直接开始做下一个功能。

实验中诱发这一行为最有效的方式是双轨留痕：**向 git 提交带描述性信息的 commit + 在进度文件中撰写工作摘要**。这不仅让下一班能迅速恢复上下文，还让模型在改坏代码时**可以用 git 回滚（revert）并恢复到上一个可工作的代码状态**。同时，这也直接提升了效率——下一班不用再把时间浪费在猜测前任改了什么和修复基础启动上。

#### （3）端到端测试（Testing）与真实工具边界

即使有了清单和单功能推进规则，模型仍会在测试环节抄近路：不给显式指令时，它往往只改代码，或者只跑单元测试和针对开发服务器的 `curl` 命令，却忽略端到端真实体验中的断点。

原文的解决方案是**为 Agent 接入浏览器自动化工具（本文具体使用 Puppeteer MCP server）**，并显式要求它**像人类用户一样执行所有端到端验证**。作者观察到，接入这类工具后性能大幅提升，因为模型能够发现并修复那些仅看源码难以察觉的 Bug。

但原文非常诚实地记录了当时存在的真实边界：**Claude 的视觉能力与浏览器自动化工具本身仍有局限，导致并非所有 Bug 都能被发现。** 原文给出的具体例子是——**通过 Puppeteer MCP，Claude 无法看到浏览器原生弹窗（browser-native alert modals），因此依赖这类弹窗的功能往往 Bug 更多。**

### 2.4 开机找北仪式（Getting up to speed）与会话起手轨迹

为了让每一轮全新会话用最少 token 快速进入状态，Prompt 要求 Coding Agent 按顺序执行以下基础检查：

1. **运行 `pwd`**，确认自己所处的工作目录（提示明确指出你只能编辑该目录下的文件）；
2. **读取 git log 与进度文件**（示范轨迹中使用 `claude-progress.txt` 与 `git log --oneline -20`），了解最近完成了什么；
3. **读取功能清单文件**，挑出优先级最高、尚未完成的功能作为本轮目标；
4. **运行 `init.sh`**：启动开发服务器，并执行一轮**基础端到端冒烟测试**，然后再开始实现新功能。在 `claude.ai` 克隆案例里，这个冒烟流程具体是：启动本地开发服务器 → 用 Puppeteer MCP 新建对话 → 发送一条消息 → 确认收到回复。

**这一步的关键设计意图在于“先修旧伤，再添新砖”**：如果上一轮意外把应用留在损坏状态，冒烟测试能立刻暴露问题并促使 Agent 先修好它；否则在坏地基上继续写新功能，只会把问题越放越大。同时，预先写好 `init.sh` 也省去了每轮会话重新摸索测试命令的 token 消耗。

原文给出的典型起手轨迹（lines 116–129）也完整印证了上述步骤：先说明意图 → `bash: pwd` → `read: claude-progress.txt` → `read: feature_list.json` → `bash: git log --oneline -20` → 运行 `init.sh` 启动服务 → 导航到应用并验证核心对话、主题切换、历史会话加载、错误处理等基础功能 → 再审阅清单并开工新功能。**（原文细节勘误：轨迹中第 120 行读取的文件名是 `feature_list.json`，而第 127 行回复文案里却写成了 `tests.json`，属于示范日志中的轻微命名不一致。）**

### 2.5 四类失效模式与双角色行为对照表

下表完整映射原文 *Agent failure modes and solutions* 一节的 4×2 矩阵：

| 观察到的问题（Problem） | Initializer Agent 行为 | Coding Agent 行为 |
| --- | --- | --- |
| 过早宣布整个项目胜利 | 根据输入规格创建结构化 JSON 功能清单，包含端到端功能描述 | 会话开始时读取功能清单，每次只挑选一个功能开始工作 |
| 把环境留在带 Bug 或进度未文档化的状态 | 初始化 git 仓库并创建进度记录文件（`claude-progress.txt`） | 开场先读进度文件与 git 提交日志，并在开发服务器上跑基础测试以发现未记录的 Bug；收尾时提交 git commit 并更新进度文件 |
| 过早把单个功能标为完成 | 创建功能清单文件（初始均为未通过状态） | 对所有功能做自我验证，只有在仔细测试后才把功能标为 `passing`（JSON 中 `passes: true`） |
| 反复花时间摸索如何运行应用 | 编写可启动开发服务器的 `init.sh` 脚本 | 会话开始时读取/运行 `init.sh` |

### 2.6 原文留下的两项开放问题（Future work）

文章结尾并未宣称问题已终结，而是明确提出两个未来研究方向：

1. **单通用代理 vs 多代理协作**：当前仍不清楚跨上下文始终使用同一个通用编码代理是否最优，还是引入多代理架构（例如专门的测试代理 testing agent、质量保障代理 QA agent、代码清理代理 code cleanup agent）能在软件开发生命周期的子任务上表现更好。
2. **领域泛化**：当前的示范与优化高度集中在**全栈 Web 应用开发**；这些经验能否、以及有多少可以迁移到其他需要长程代理能力的领域（原文举例：**科学研究 scientific research**、**金融建模 financial modeling**），仍有待验证。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

需要明确说明：**`Anth-09` 是一篇定性工程经验与参考架构文章，全文不包含对照实验分数、A/B 消融百分比、成本账单、耗时对比或统计显著性检验。** 下表忠实记录原文中出现的所有可核查工程案例事实、数量锚点与定性观察，不虚构任何指标。

| 实验 / 案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
| --- | --- | --- | --- | --- | --- |
| `claude.ai` 克隆应用长程开发示范 | 在 Claude Agent SDK 上用 Opus 4.5 跨多上下文窗口构建全栈 Web 应用（仅给高层提示 “build a clone of claude.ai”） | 未引入双阶段 Harness 的开箱即用多窗口循环（含 SDK 默认 compaction） | 裸跑基线频繁出现一步登天烂尾、过早宣布完工与未充分 E2E 测试即标完成；引入双阶段 Harness 后，Initializer 生成 **超过 200 条** JSON 功能项，Coding Agent 可按项增量实现并用 Puppeteer MCP 端到端验证 | 正文 §1–§4（L38–L129） | 未公布最终通过功能数（x/200+）、总耗时、总 Token / 美元费用、会话轮数及失败重跑次数 |
| 格式选型实验（JSON vs Markdown） | 功能清单文件的存储与增量编辑格式 |自由文本 Markdown 格式的功能清单 | 定性结论：模型在编辑 JSON 文件时“更不容易不当修改或覆盖” | *Feature list*（L78） | 未公布具体试验样本量、误改率或覆盖次数 |
| 浏览器自动化 E2E 验证（Puppeteer MCP） | Web 应用前端交互功能的功能自验 | 仅使用单元测试或 `curl` 请求开发服务器 | 定性结论：性能“大幅提升（dramatically improved）”，能捕获仅靠看代码不明显的 Bug；但**无法看见浏览器原生 alert 弹窗**，相关功能 Bug 更多 | *Testing*（L90–L100） | 仅针对 Web 应用与 Puppeteer MCP 截图链路；不能外推到其他 GUI、桌面原生弹窗或非视觉后端任务 |
| 起手上下文窗口取数规模 | 典型会话启动时读取的最近提交记录条数 | 无固定条数 | 示例指令为 `git log --oneline -20`（最近 20 条提交） | *Getting up to speed*（L122） | 属于示范轨迹参数，并非跨项目优化结论 |

### 3.2 原文图表与本地资产索引

| 资产 / 表格 | 本地路径 | 规格与内容构成 | 回答什么问题 |
| --- | --- | --- | --- |
| 图 1（动态 GIF 截图集） | [09-00.gif](../../../raw/anthropic/assets/09-00.gif) | GIF89a，1920×1080，544,502 B，共 **5 帧**。逐帧核查内容如下：① 帧 0：Welcome to Claude 欢迎页（左侧栏 `+ New Chat`、`Search conversations...`、`TODAY` 历史列表与 `Settings`，右侧 4 张示例卡片 Write Code / Create Content / Get Ideas / Analyze & Plan）；② 帧 1：点击新建对话后的空白聊天界面（顶部模型下拉框显示 `Claude 3.5 Sonnet`、暗色切换图标、底部输入框 `Message Claude...` 与 `0 characters`）；③ 帧 2：输入测试提问 `Write a simple Python function to calculate fibonacci numbers`（`61 characters`），发送按钮亮起；④ 帧 3：流式输出 Python 斐波那契代码（发送按钮变为停止按钮）；⑤ 帧 4：生成完毕并附带 `Notes:`、`Some additional considerations:` 与带输入校验的代码块，左侧栏会话标题自动更新为 `Fibonacci Number Calculation...` | 直观证明 Claude 确实可以通过 Puppeteer MCP 像真人用户一样操作其自行构建的 `claude.ai` 克隆应用并完成“新建对话 → 输入 → 发送 → 等待流式响应 → 核对标题更新”的端到端测试。**核查观察**：截图中可见克隆应用自带两处细微渲染瑕疵（代码块语法高亮在浅米底上对比度偏低，且帧 3 的分点标题均渲染为 `1.`），同时克隆应用 UI 内的模型下拉框标签写着 `Claude 3.5 Sonnet`（系被测克隆应用的界面占位文本，与实际驱动开发的 Opus 4.5 无关） |
| 文末对照表 | [原文 L131–L140](../../../raw/anthropic/09-effective-harnesses-for-long-running-agents.md#L131-L140) | 4 行 × 3 列（`Problem` / `Initializer Agent Behavior` / `Coding Agent Behavior`） | 将全文零散讨论的四类长程失效模式与双角色应对措施浓缩为一页工程检查表 |

### 3.3 重要外部链接与延伸资源

| 链接名称 | URL | 类型 | 在原文中的作用 |
| --- | --- | --- | --- |
| Claude Agent SDK Overview | <https://platform.claude.com/docs/en/agent-sdk/overview> | 官方文档 | 本文实验所依托的底层通用 Agent Harness，内置 compaction 等上下文管理能力 |
| `autonomous-coding` Quickstart | <https://github.com/anthropics/claude-quickstarts/tree/main/autonomous-coding> | 官方开源仓库 | 原文配套的可运行代码示例，展示 Initializer + Coding Agent 跨窗口实现思路 |
| Claude 4 Prompting Guide（multi-context window workflows） | <https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/claude-4-best-practices#multi-context-window-workflows> | 官方提示指南 | 原文引用的前置最佳实践来源，提出“首个上下文窗口使用不同提示词”等模式 |
| `claude.ai` | <http://claude.ai> | 目标示范应用 | 文中长程构建任务的目标原型（“build a clone of claude.ai”） |
| Anthropic Careers | <http://anthropic.com/careers> | 招聘页（非技术） | 文末致谢段招募链接 |

> 注：原文正文包含 **3 条** 实质性外部技术参考链接（另含目标应用 `claude.ai` 与致谢招聘页）；原始归档 frontmatter 的 `via:` 字段记录了一条 X 采集来源链接，不属于作者正文引用。

---

## 4. 产品与 UX 视角提炼

从产品与交互角度看，`Anth-09` 提炼出四条原则：

1. **显式建模“轮班失忆”**。底层是离散会话接力，若界面只显示“继续中”，用户既看不到完成了 200 项里的几项，也看不出上一轮是否把应用改坏。
2. **用用户行为验收项取代模糊目标**。把高层需求展开为 200+ 条带 `steps` 的路径清单（点哪里、看何种状态变化），使需求规格可枚举、可追踪。
3. **区分“代码写好了”与“用户能跑通”**。只跑单元测试或 `curl` 容易虚假报喜；进度单位应是经端到端路径验证通过的行为。
4. **诚实暴露自动化盲区**。Puppeteer MCP 看不到原生 `alert` 弹窗，产品不能把“已自测通过”包装成无死角保证，须标出视野外交互。

---

## 5. 工程与生产落地提炼

落地长程编码流水线可直接复用以下最小契约：

1. **最小状态四件套**：`feature_list.json`（含 `category`、`description`、`steps[]`、`passes`，全初始 `false`，禁删改仅改 `passes`）、`init.sh`（启动服务并跑最短核心冒烟）、`claude-progress.txt`（本轮摘要与遗留问题）以及语义清晰的 `git` commit（可随时 `revert` 回 clean state）。
2. **同 Harness 不同首轮提示**：按脚注 `[^1]`，无需先建复杂多代理框架，只需用同一系统提示和工具集按“是否已初始化”切换首轮与后续用户启动提示。
3. **开机顺序不可颠倒**：严格按 `pwd` → 读进度日志与 `git log --oneline -20` → 读清单 → 跑 `init.sh` 与冒烟 → **有回归先修旧伤** → 再做新功能。
4. **接真实操作面并规避盲区**：Web 应用接浏览器自动化 MCP（如 Puppeteer MCP）按用户步骤验证；原生 `alert` 等不可见控件应禁用或改用自定义组件，或另设人工抽检。
5. **给软护栏补硬隔离**：JSON + 严厉禁令只降低误改概率；生产环境宜叠加版本校验、diff 审计或只读 CI 验收路径。

---

## 6. 原文局限、隐含前提与未决问题

1. **无定量评测与成本披露**：未报告 200+ 功能最终通过数、轮数、耗时、token/费用，也无无-Harness 或去组件消融对照。
2. **防篡改仅靠软护栏**：只要 Coding Agent 对 `feature_list.json` 有写权限，JSON 与严厉措辞仍无法从机械上杜绝篡改测试或虚标 `passes: true`。
3. **自动化视觉盲区**：Puppeteer MCP 看不见浏览器原生 alert 弹窗；且 `09-00.gif` 帧 3 也显示轻度渲染瑕疵（代码块低对比度、序号全为 `1.`）未必会被功能自验拦截。
4. **粒度与领域窄**：Web CRUD 易拆 200+ 项，但强耦合重构、科研或金融建模如何定义单项与初始清单仍是开放问题（*Future work*）。
5. **未测多代理与命名瑕疵**：尚未验证测试/QA/清理专用代理是否更优；示范轨迹 L120 读 `feature_list.json` 而 L127 写 `tests.json`，照抄需统一。
6. **未覆盖并发、崩溃与外部副作用**：默认串行优雅收尾且仅限本地代码（可 git revert），未涉及并发锁、写入中途崩溃对账及邮件/生产库等不可逆操作。

---

## 7. 对照现有「一全两精」的覆盖度核查

> 本节基于对三本书对应命中行号切片的逐行核读（`01-全景全书.md` L35–75、L275–320、L500–545、L615–655、L1055–1095；`02-产品精要.md` L195–240、L510–550；`03-工程精要.md` L285–330）。

### 7.1 现有三书已覆盖要点

- **`01-全景全书.md`**（[§5.1](../../../docs/01-全景全书.md#sec-5-1) 为主覆盖，另在 §0.2、§2.5、§5.6 简短提及，§10.2 总账 L1074 建档）：
  - 完整提炼了四大长程失效模式（One-shotting、Premature Victory、Unverified Marking、重复摸索环境）。
  - 准确覆盖了 Initializer + Coding Agent 的核心分工、`feature_list.json`（200+ 条用户故事、初始 `passes: false`、**选用 JSON 而非 Markdown** 的原因）、`init.sh`、`claude-progress.txt`、初始 git commit、单次只攻克一个功能、clean state 与描述性 git commit。
  - 准确覆盖了“开机自检 → 先修破损状态再干新活 → 浏览器自动化验证 → 只改 `passes` 字段”的主干流程。
  - §0.2（L49）、§2.5（L294）与 §5.6（L633）将其放到“跨窗口交接与进度证据”视角下做了准确引用。
- **`02-产品精要.md`**（[§4.4](../../../docs/02-产品精要.md#sec-4-4)、[§11.1](../../../docs/02-产品精要.md#sec-11-1)）：
  - §4.4（L214）准确界定了 `Anth-09` 的边界：功能清单与进展记录能让下一班知道推进到哪一步，但本身**证明不了承诺的文件已落盘或外发消息对端已收到**。
  - §11.1（L529）正确把它放在“早期模型常犯做完一半就宣布成功 → 用初始化清单和跨会话记录托底”的历史演进位置上。
- **`03-工程精要.md`**（[§4.3](../../../docs/03-工程精要.md#sec-4-3)）：
  - L305 用精炼一句话概括了 `Anth-09` 的功能清单、初始化脚本与进度记录解决跨会话接手问题，并顺带点出了防模型篡改测试预期需要独立保留业务验收用例。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **目标书：`01-全景全书` · 建议章节：[§5.1](../../../docs/01-全景全书.md#sec-5-1)**
   - **缺失 / 口径偏差**：① 未写入原文极关键的脚注 `[^1]`——Initializer 与 Coding Agent 并非两套不同系统或工具集，而是**同一 harness、同一 system prompt、同一套工具，仅初始用户提示不同**，现行写法容易被误读为双 Agent 架构。② L527 写“启动浏览器自动化（**Puppeteer / Playwright MCP**）模拟真实点击与视觉检查验证通过”，把后续文章的工具（Playwright）提前混进了 `Anth-09` 的叙述中，原文仅使用了 **Puppeteer MCP**。③ 遗漏了原文 *Testing* 节记录的具体工具盲区——**Puppeteer MCP 看不到浏览器原生 alert 弹窗，导致相关功能 Bug 更多**。④ 遗漏了原文 `feature_list.json` 的强硬防篡改提示措辞与 *Getting up to speed* 中的 **`pwd` 工作目录确认**与 **`git log --oneline -20`** 示例参数；且 L527 称“开机自检五步曲”，与原文 3 条编号步骤 + `init.sh` 的结构略有出入。⑤ 未注明原文**没有定量实验分数/费用/通过率**，也没有提及文末 *Future work* 的两项开放问题（单 vs 多代理、向科研/金融建模迁移）以及 `feature_list.json` 与示范轨迹中 `tests.json` 的轻微不一致。
2. **目标书：`02-产品精要` · 建议章节：[§4.4](../../../docs/02-产品精要.md#sec-4-4)（及第 5 章验收证据处）**
   - **缺失 / 写浅**：① 仅用一句概述带过“功能清单与进展记录”，未提炼 `Anth-09` 对产品验收的两个重要启示——**必须把高层需求拆解成带 `steps` 的用户行为清单**，以及**自动化自验存在视野盲区**（原生弹窗看不见，不能把“Agent 自己测过了”直接呈现为无死角的可靠保证）。② 未提及 `Anth-09` 关于“clean state（随时可合并到主分支状态）”的定义，该概念非常适合用来约束异步长任务对用户展示的“可接手进度”。
3. **目标书：`03-工程精要` · 建议章节：[§4.3](../../../docs/03-工程精要.md#sec-4-3)**
   - **缺失 / 写浅**：L305 仅一句话提及功能清单、初始化脚本与进度记录，缺少几条最有实操价值的工程细节：① **为什么清单选 JSON 而不选 Markdown**（降低模型误改/覆盖概率）；② **`init.sh` 不仅要启动服务，还要跑基础 E2E 冒烟并在发现破损时“先修旧伤再做新功能”**；③ **原文防篡改只做到“严厉提示词 + JSON”，缺乏硬权限隔离**——这恰好能与 L305 末尾“独立保留业务验收用例”形成更严密的因果衔接；④ **Puppeteer MCP 无法识别浏览器原生 alert 弹窗**这一典型自动化测试盲区，值得作为 E2E 校验设计的避坑提醒补入。

---

## 8. 互动学习素材雏形

### 反例场景：半途接手的“看起来很绿”的新窗口

某团队照搬 `Anth-09` 搭建了一个自动化开发长任务流水线，用于重构一个内部工单后台。为了“省时间”，工程师把 `feature_list.json` 改成了人类更好读的 `features.md`，并且把 `init.sh` 精简为只负责 `npm run dev` 启动开发服务器，跳过了基础冒烟测试。某次 Coding Agent 跑完第 12 轮后在 `claude-progress.txt` 里写下“工单筛选与删除确认已全部实现并通过 `curl` 接口检查”，随即窗口耗尽。第 13 轮新会话开场只看了进度日志和 `git log -n 5` 就直接开始开发第 13 个新功能“批量导出”。两轮后上线验收，团队发现：① 删除工单按钮调用了浏览器原生 `confirm`/`alert` 弹窗，实际点击无响应；② `features.md` 中有 4 条早期未实现的高级筛选需求在第 10 轮被模型“顺手整理排版”时删掉了，导致最终清单提前全绿。

**请思考**：这个反例同时踩中了 `Anth-09` 原文哪几条明确警告过的坑？

> 参考复盘：踩中了四条——① 用自由文本 Markdown 替代 JSON，诱发模型不当修改/覆盖掉未完成测试项；② `init.sh` 缺少开机基础 E2E 冒烟测试，没有在动手写新功能前先抓出上一轮留下的破损状态；③ 仅凭 `curl` 接口测试就标为完成，缺少浏览器自动化端到端验证；④ 删除确认依赖浏览器原生弹窗，恰好落入 Puppeteer MCP 的视觉盲区（即便上了浏览器自动化也容易漏检）。

### 证据判断题

**题干**：根据 `Anth-09` 原文，以下哪项陈述**有原文直接证据支持**？

- A. Anthropic 的对比实验证明，将 Initializer 与 Coding Agent 拆成两个拥有不同系统提示和独立工具集的子代理后，`claude.ai` 克隆任务的功能通过率从 52% 提升到 94%。
- B. 在 `Anth-09` 中，Initializer Agent 与 Coding Agent 的系统提示、工具集与整体 Harness 完全相同，二者的区分仅在于初始用户提示不同。
- C. 接入 Puppeteer MCP 后，Claude 可以无遗漏地发现 Web 应用中的所有交互与视觉 Bug，包括浏览器原生 `alert` 弹窗。
- D. 只要为 Coding Agent 启用了上下文压缩（compaction），模型就不再会在长任务中出现“一步登天（one-shotting）”或中途中断的情况。

> **答案：B**
> **解析**：B 直接对应原文脚注 `[^1]`（L152）：“We refer to these as separate agents in this context only because they have different initial user prompts. The system prompt, set of tools, and overall agent harness was otherwise identical.” A 是捏造的定量数据且违背 `[^1]`；C 与原文 *Testing* 节 L100 正相反（明确指出无法看见浏览器原生 alert 弹窗）；D 与原文 L40–42 正相反（明确指出即使有 compaction，one-shotting 和中断依然会发生）。

### 可动手小练习（30 分钟）

选一个小型本地 Web 应用（如待办清单），搭最小版 `Anth-09` 四件套：

1. **Initializer**：生成含 10 条端到端行为的 `feature_list.json`（初始 `passes: false`）、可执行 `init.sh`（启动服务 + 核心冒烟）、空 `claude-progress.txt` 及初始 `git commit`。
2. **Coding**：开**全新空白会话**，按 `pwd` → 读进度与 `git log --oneline -20` → 读清单 → 跑 `init.sh` → 仅实现并验证 **1 条**功能 → 提交并更新进度。
3. **检验**：在第二轮前注入一行首页报错，观察 Agent 是否先经冒烟发现并修复旧 Bug；完成后用 `git diff` 确认 `feature_list.json` **仅修改了目标项的 `passes`**。

---

## 9. 2026-12 终局回望校准

> 基准：站在 **2026 年 12 月底**，对照 Anthropic 全年线与 OpenAI、Google Cloud、DeepSeek 同题文献回读本篇（`2025-11-26`）。漂移分级：**`T1-高漂移 / 早期奠基并被显式修正`**。

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **外部状态与代码仓作单一事实源**：无论窗口多大、Compaction 多成熟，跨小时/跨天任务仍须把清单、脚本、台账与 `git` 提交落在上下文外。此原则在 `Anth-11` 演进为窗口外只追加 `Session` 日志，在 `Anth-21` FLT 证明中收束为 `git + 共享 SQL`。
2. **局部绿灯不等于端到端跑通**：缺少真实操作面验收（浏览器、API/DB 或渲染检查），模型仍会误报完工。工具从 `Puppeteer MCP` 升级为 `Playwright MCP`、`/verify` 与 CI，但“锚定端到端行为”不变。
3. **以 `clean state` 为轮次交付单位**：每轮须留下可启动、可复现、可 `revert` 的基线，避免下轮浪费 Token 修地基。
4. **先识别当下短板、再上薄契约**：脚注 `[^1]`（同一 Harness、系统提示与工具集，仅换首轮提示）正是 `Anth-11` 薄接口解耦与 `Anth-22` 先单主循环的原点。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
| --- | --- | --- | --- |
| **Compaction 无法治本，须靠离散 Context Reset 接力** | Sonnet 4.5 存在 `Context Anxiety`，临近上限提前收尾 | **已显式修正**：`Anth-10` V1 在 **Opus 4.5** 上确认焦虑消失，率先放弃 Reset 回退连续会话 + 自动 Compaction；`Anth-11` 外置 `Session` 使 Harness/Sandbox 可销毁重建（`p50 TTFT -~60%` / `p95 >90%`）。仅弱模型或跨天冷启动保留离散交接。 | [Anth-10](../anthropic/Anth-10-harness-design-long-running-apps.md)、[Anth-11](../anthropic/Anth-11-managed-agents.md) |
| **单 Agent 自验 + JSON 与严厉提示防删改清单** | 单体本地仓、自评偏差未量化、缺 CI 硬门禁 | **已收窄并硬隔离**：软措辞拦不住写权限下的虚标通过。复杂任务升级独立 `Evaluator`（`Anth-10`），交付面迁至受保护 CI + `CODEOWNERS` + 独立验收测试（`Anth-23`），锚定环境终态与代码评分（`Anth-12`）。 | [Anth-10](../anthropic/Anth-10-harness-design-long-running-apps.md)、[Anth-12](../anthropic/Anth-12-demystifying-evals-for-ai-agents.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| **强约束“单轮一项 + 固定开机仪式 + 反复自查”** | 2025 年底易 one-shotting、跳过冒烟、不查即完工 | **部分退化为死重**：`Anth-21` 在 44 张工单上测得验证仪式成本 **+~23%**、逐调用审查 **+~89%** 且零收益；Claude Code 删 **>80%** 系统提示词无损。应保留测试/CI/git，删微操与全大写禁令（`Anth-23`）。 | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| **`claude-progress.txt` 承担跨会话记忆** | 单任务本地绿地仓，无跨任务知识复用 | **定位收窄**：平面日志仅适于单次断点续传。长期记忆已演进为分层检索、在线宽写 + 离线 `Dreaming`，`MEMORY.md` 设硬上限（`Anth-24`）。 | [Anth-24](../anthropic/Anth-24-components-of-agent-memory.md)、[Anth-03](../anthropic/Anth-03-effective-context-engineering-for-ai-agents.md) |
| **仅用 Puppeteer MCP 做 UI 冒烟（漏原生 `alert`）** | 2025 年底单机浏览器自动化原型 | **工具已迭代，盲区意识不变**：2026 年多改用 `Playwright MCP`、`/verify` 及 UI/API/DB 联检，但任何自动化皆有盲区，须诚实标注覆盖边界。 | [Anth-10](../anthropic/Anth-10-harness-design-long-running-apps.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
| --- | --- | --- | --- |
| [Anth-10 · 长周期应用开发的 Harness 设计](../anthropic/Anth-10-harness-design-long-running-apps.md) | Anthropic · `2026-03-24` | **同厂显式修正**：V1（Opus 4.5）弃 Reset 改连续会话 + 对抗式 P/G/E；V2（Opus 4.6）再消融移除 Sprint（DAW 3h50m / `\$124.70`）。 | 未超单跑可靠边界时用单循环 + 末尾验收；高复杂度交付才启独立 Evaluator。 |
| [OAI-05 · 如何让 Codex 持续推进长任务](../openai/OAI-05-run-long-horizon-codex.md) | OpenAI · `2026-03-27` | **跨厂同构 + 跃升**：同样用四文件持久记忆，但转为 `GPT-5.3-Codex` 连续 25 小时、~13M Token、~30k LOC 里程碑长跑，支持中途纠偏。 | 绿地原型直接用“目标 + 里程碑 + 决策日志”四件套，不必每项强行重启会话。 |
| [OAI-06 · Symphony 如何按工单调度 Codex](../openai/OAI-06-codex-orchestration-symphony.md) | OpenAI · `2026-04-06` | **跨厂升维**：指出单人并行管 3–5 个会话即达上限，组织单位从“会话”升至“工单/交付物”。 | 团队规模化时停止打磨人工接力脚本，迁向工单级后台调度。 |
| [Goog-02 · 什么是 Agent Harness](../google-cloud/Goog-02-what-is-agent-harness.md) | Google Cloud · `2026-03-01` | **概念抽象**：将单仓技巧抽象为模型外围的运行时控制层，补齐权限、恢复、审批与可观测性维度。 | 跨团队界定职责用 `Goog-02` 框架，具体流水线落回 `Anth-09`/`Anth-23` 契约。 |
| [DS-02 · Super-agent 设计探索：迈向更自主的 Agent 系统](../deepseek/DS-02-super-agent-architecture.md) | DeepSeek · `2026-10-31` | **跨厂共振**：同样锚定单人跟进 3–5 个活跃 Session 瓶颈，提出持续在线、事件驱动、并发隔离实体。 | 单任务原型用文件接力；跨 IM/PR 常驻助手须解耦 Session 生命周期。 |

> 本厂演进全史与纠偏总账见：[Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

#### Pass-1 四条「待跨篇复核问题」逐条解答

1. **单通用 Agent vs 多角色拆分**：呈现“先分后合”。`Anth-10` 证明超单跑边界时独立 `Planner` / `Evaluator` 有效；但 `Anth-22` 表明按部门常驻拆分致传话失真（强制委派 **+~55%**），仅在上下文膨胀、并行隔离窗口、工具/提示冲突这 **3 条件** 下保留子代理；`OAI-05`/`06` 亦以工单隔离而非角色头衔划分并发。
2. **软约束防篡改演进**：已从“JSON + 严厉禁令”升级为三阶硬防线——① `Anth-10` 独立 Evaluator 断自评闭环；② `Anth-12` 锚定环境终态与代码 Grader；③ `Anth-13`–`15` 与 `Anth-23` 落地 Deny、OS 沙盒、受保护 `CODEOWNERS` 与无条件 CI 必过 Job（平台层才是唯一跨入口硬边界）。
3. **Compaction 与 Context Reset 谱系**：`Anth-10` 剥离了当年混淆的两种成因——“压缩丢指令”与 Sonnet 4.5 的 `Context Anxiety`。Opus 4.5 起焦虑消失、Reset 退出默认路径；`Anth-11` 解耦 `Session`/`Harness`/`Sandbox`；`Anth-24` 将平面日志升级为分层记忆 + 离线 `Dreaming`。
4. **强模型时代的减负边界**：按 `Anth-21`/`23`，**长期保留**准确测试命令、git 基线、独立验收测试、`Stop Hook`/CI 硬门禁；**随代际重测精简**“单轮一项”硬限制、全大写禁令、重复自查与手写目录说明。每次模型升级应做减法审计而非叠补丁。

#### 升级后「一全两精」锚点与综合母稿

- **01-全景全书**：[2.5](../../../docs/01-全景全书.md#sec-2-5) · [5.1](../../../docs/01-全景全书.md#sec-5-1) · [5.6](../../../docs/01-全景全书.md#sec-5-6) ｜ **02-产品精要**：[4.4](../../../docs/02-产品精要.md#sec-4-4) · [11.1](../../../docs/02-产品精要.md#sec-11-1) ｜ **03-工程精要**：[4.3](../../../docs/03-工程精要.md#sec-4-3)
- **综合母稿**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

#### 互动学习网站模块点子

- **模块名**：「**代际切换器：接力四件套的“承重墙 vs 死重”拆解台**」
- **用户操作**：左侧摆出 `Anth-09` 四件套开关（`feature_list.json` 软禁令、`init.sh` 冒烟、平面进度日志、强制单轮一项、Puppeteer 盲区、Context Reset），右侧设「模型代际」滑块（`Sonnet 4.5` → `Opus 4.5` → `Opus 4.6` → `Opus 5.5`）与「受保护 CI / `CODEOWNERS`」硬门禁开关，点击模拟 12 轮交付。
- **认知反转**：滑到 `Opus 4.5` 后关闭 Reset 不再烂尾（`Sonnet 4.5` 仍早收尾）；升至 `Opus 5.5` 后保留微操仪式只抬高成本（对照 `Anth-21` 约 `+23%` 验算税）无提分；唯有撤掉硬 CI 门禁时，全代际皆会出现“测试被改或弹窗漏检的全绿假交付”。
