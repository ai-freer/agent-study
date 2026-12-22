---
id: "OAI-05"
vendor: "OpenAI"
title_zh: "如何让 Codex 持续推进长任务"
title_en: "Run long horizon tasks with Codex"
published_at: "2026-03-27"
era: "E3 (2026.02–2026.06)"
kind: "engineering"
domains:
  - "D2-循环与上下文工程"
  - "D3-检索与长期记忆"
  - "D5-长程框架与运行时"
  - "D8-规模并发与无人值守"
official_url: "https://developers.openai.com/blog/run-long-horizon-tasks-with-codex"
raw_path: "raw/openai/oai-05-run-long-horizon-codex.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# OAI-05 · 如何让 Codex 持续推进长任务

## 来源与元信息卡

| 字段 | 内容 |
| --- | --- |
| 中文标题 | 如何让 Codex 持续推进长任务 |
| 英文原题 | Run long horizon tasks with Codex |
| 厂商 | OpenAI |
| 发布日期与代际 | `2026-03-27` · `E3 (2026.02–2026.06)`（本地采集：`2026-12-19`） |
| 资料类型 | `engineering`（官方工程博客 / 单次长跑实验复盘） |
| 架构域 | `D2-循环与上下文工程`、`D3-检索与长期记忆`、`D5-长程框架与运行时`、`D8-规模并发与无人值守` |
| 官方原文外链 | https://developers.openai.com/blog/run-long-horizon-tasks-with-codex |
| 本地原文链接 | [原文](../../../raw/openai/oai-05-run-long-horizon-codex.md)（203 行，11,377 B，SHA-256 归档见原文 frontmatter） |
| 本地附件/图表 | 无本地图片附件（`assets_count: 0`；原文 HTML 抓取时有 4 处截图/命令示例提示语未保留对应图片或代码块，详见 3.2 节） |
| 现行三书映射 | [01-全景全书 5.1](../../../docs/01-全景全书.md#sec-5-1)、[5.6](../../../docs/01-全景全书.md#sec-5-6)；[02-产品精要 ≈4.4](../../../docs/02-产品精要.md#sec-4-4)；[03-工程精要 4.3](../../../docs/03-工程精要.md#sec-4-3) |

## 1. 30 秒导读与问题语境

这篇文章是 OpenAI 开发者博客在 2026 年 3 月底发布的一份**单次长程压力测试复盘**：作者想检验自主编码 Agent 究竟能连续可靠推进多长时间，于是给 `GPT-5.3-Codex`（开启 “Extra High” 推理档位）一个空仓库、完整访问权限与单一任务——**从零构建一个设计工具**（公开示例仓库 `design-desk`）。最终 Codex **不间断运行约 25 小时、消耗约 1,300 万（13M）Token、产出约 3 万行代码（30k LOC）**，交付了一个虽非生产就绪但真实可测、涵盖画布编辑、实时协作、历史快照、时间线回放、原型模式、批注与 CLI 导出的原型应用。

文章的核心判断是：**Agentic coding 的关键迁移不只是「模型单次更聪明了」，而是「时间跨度（time horizon）」**——模型能在更长时间内保持指令遵循、连贯推进大块端到端工作并在出错后不丢线索地自我修复。为了把「单次提示碰运气」变成「可检查的长跑」，作者依赖的不是一句巧妙的长 Prompt，而是一套**四文件持久项目记忆（durable project memory）+ 七步 Codex 循环 + 每里程碑验证与即时修复**的工程组合：

- `Prompt.md`（实际链接文件 `docs/prompt.md`）：冻结目标、非目标、硬约束与“完成定义”。
- `Plan.md`（实际链接文件 `docs/plans.md`）：把开放式任务拆成单循环可完成的里程碑，并绑定验收标准、验证命令与停机修复规则。
- `Implement.md`（实际链接文件 `docs/implement.md`）：操作手册（runbook），规定按计划推进、收敛 diff 范围、每里程碑必跑验证、持续更新文档。
- `Documentation.md`（实际链接文件 `docs/documentation.md`）：共享记忆与审计日志，记录已完成/待办里程碑、架构决策及原因、运行与演示命令、已知问题，供人离开数小时后回来查看。

从演进脉络看，作者明确将本实验放在三个节点之后：2025 年 9 月 `GPT-5-Codex` 首次针对 Agentic coding 优化；2025 年 12 月 `GPT-5.2` 让业界开始相信自主编码 Agent 具有可靠性，指令遵循持续时长大幅跃升；2026 年初 `GPT-5.3-Codex` 进一步强化了多步执行（`plan → implement → validate → repair`）以及**中途纠偏而不重置整轮运行（mid-flight steering）**。同时作者主动声明边界：**这是一场实验，而非生产发布（not a production rollout）**，产出也并非完美或生产级（not perfect or production-ready），其验收线不是「能编译」，而是「是否遵守指令并真正能工作」。

## 2. 原文核心架构与机制拆解

### 2.1 宏观趋势锚点与模型能力前提

原文在进入 Codex 运行细节前，先给出两项支撑「时间跨度是核心变量」的外部参照：

1. **METR 时间跨度基准框架**：前沿 Agent 以约 50% 与 80% 可靠率完成的软件任务时长正快速攀升，**大致每约 7 个月翻倍**（rough ~7 month doubling time）。
2. **GPT-5.3-Codex 的两项实用改进**：
   - 更强的多步执行闭环：`plan → implement → validate → repair`。
   - 更易在中途引导纠偏（steer mid-flight）：调整方向不会清空已有进度或迫使整轮重跑。
3. **Cursor 浏览器构建实验的交叉印证**：引用 Cursor 团队《Scaling agents》中的评价，认为 OpenAI 模型在延长自主工作时更擅长遵循指令、保持专注、避免漂移，并更精确完整地实现目标。

### 2.2 七步 Codex 循环与三大结构性收益

原文强调，长程工作较少取决于「一条巨型 Prompt」，而更多取决于模型所处的 **Agent Loop**。Codex 的循环抽象为七个固定步骤，并围绕它们形成真实反馈、外部状态与持续可控性：

```mermaid
flowchart TD
    subgraph MEM["四文件持久项目记忆 (design-desk/docs/)"]
        P["prompt.md: 目标/非目标/硬约束/Done when"]
        PL["plans.md: 里程碑/验收标准/验证命令/Stop-and-fix"]
        IM["implement.md: 执行手册/收敛 diff/持续更新文档"]
        DO["documentation.md: 进度状态/决策原因/运行命令/已知问题"]
    end

    subgraph LOOP["Codex 七步闭环 (每里程碑迭代)"]
        S1["1. Plan (规划)"] --> S2["2. Edit code (改代码)"]
        S2 --> S3["3. Run tools (tests/build/lint/typecheck)"]
        S3 --> S4["4. Observe results (观察报错/diff/日志)"]
        S4 --> V{"验证通过?"}
        V -- "否: Stop-and-fix" --> S5["5. Repair failures (修复失败)"]
        S5 --> S3
        V -- "是" --> S6["6. Update docs/status (更新 documentation.md)"]
        S6 --> S7["7. Repeat (下一里程碑)"]
        S7 --> S1
    end

    P -. "冻结目标与完成定义" .-> PL
    PL -. "作为唯一计划源" .-> S1
    IM -. "约束执行纪律与 diff 范围" .-> S2
    S6 -. "写入审计日志与决策" .-> DO
    DO -. "供下次循环与人类中断后重读" .-> S1
    H["人类 (按里程碑介入 / mid-flight steering)"] -. "无需重跑整轮" .-> S1
    H -. "离开数小时后审阅状态" .-> DO
```

这个循环在工程上比普通聊天窗口多提供三项核心支撑：

| 支撑维度 | 对应载体 | 解决什么长程退化 |
| --- | --- | --- |
| **真实反馈（Real feedback）** | 编译/测试/Lint/类型检查报错、diff、命令日志 | 防止模型停留在纸面推理或误判「已写完」 |
| **外部化状态（Externalized state）** | 仓库代码、Markdown 文件、文档、Git worktree、命令输出 | 避免长对话导致目标、架构决策与进度随上下文漂移 |
| **跨时间可控性（Steerability over time）** | 基于阶段结果做中途纠偏 | 允许人类在里程碑节点修正方向而不丢弃前序成果 |

作者由此解释了**为何同一模型在 Codex 产品形态下比在通用聊天框中表现更好**：Harness 主动提供结构化上下文（仓库元数据、文件树、diff、命令输出），并强制推行一套有纪律的 `"done when"` 例行流程。

### 2.3 四文件持久项目记忆（Durable Project Memory）契约

这是原文最核心、最可复用的设计。作者在空仓库 `design-desk` 的 `docs/` 目录下维护了**四份分工明确的 Markdown 文件**，让 Codex 在 25 小时内可以反复回读，防止「越做越偏」或忘记最初的完成标准：

| 文件（正文标题 / 实际路径） | 定位 | 核心职责与必须包含的小节 | 对应生命周期动作 |
| --- | --- | --- | --- |
| **`Prompt.md`**<br>(`docs/prompt.md`) | Spec + Deliverables（需求与交付物） | **冻结目标**，防止 Agent「做出令人印象深刻但完全做错的东西」。小节：① Goals + non-goals（目标与非目标）；② Hard constraints（性能、确定性、UX、平台硬约束）；③ Deliverables（完成时必须存在什么）；④ `"Done when"`（检查项 + 演示流程） | 开局一次性给定，初始 Prompt 指示 Codex 把该文件视为完整项目规格并据此生成里程碑计划 |
| **`Plan.md`**<br>(`docs/plans.md`) | Milestones + Validations（里程碑与验证） | **把开放式任务拆成可完成且可验证的检查点序列**。小节：① 足够小、可在单次循环完成的里程碑；② 每个里程碑的验收标准与验证命令；③ **Stop-and-fix rule**：若验证失败，必须先修复再前进；④ Decision notes（决策备注，防止架构来回摇摆 / oscillation）；⑤ 目标代码库架构（intended architecture） | 开局生成、按里程碑推进时作为计划真相源（source of truth） |
| **`Implement.md`**<br>(`docs/implement.md`) | Execution runbook（执行手册） | **规定 Codex 必须如何干活**。小节：① 以 `plans.md` 为唯一真相源，逐里程碑推进；② 每完成一个里程碑就运行验证（失败立即修复）；③ **Keep diffs scoped**（收敛改动范围，禁止擅自扩大范围）；④ 持续更新 `documentation.md` | 每次循环内约束 Agent 的执行行为与工程纪律 |
| **`Documentation.md`**<br>(`docs/documentation.md`) | Shared memory & Audit log（共享记忆与审计日志） | **让人离开数小时后仍能看懂发生了什么**，同时充当跨循环共享记忆。小节：① 当前里程碑状态（已完成什么、下一步是什么）；② 已做决策及理由（decisions made and why）；③ 如何运行与演示（commands + quick smoke tests）；④ 已知问题与后续事项（known issues / follow-ups） | 每个里程碑结束后持续追加与刷新 |

> **关键细节核对**：原文小节标题写的是 `Prompt.md` / `Plan.md` / `Implement.md` / `Documentation.md`，但四个超链接指向的文件名均为小写，且计划文件实际为复数 **`docs/plans.md`**（文末 Takeaways 段落也改写了小写 `plans.md`、`implement.md`、`documentation.md`）。

另外，原文插入了一条关于产品原生能力的补充说明：Codex app、CLI 和 IDE 扩展已新增原生 **plan mode**（通过斜杠命令 **`/plan`** 切换），可在动手改代码前将大任务拆成清晰、可审阅的步骤序列以便提前对齐；如需额外澄清，Codex 会主动提出追问。这与手工撰写 `docs/plans.md` 形成了「手工文件模板」与「产品原生模式」的衔接。

### 2.4 里程碑级验证与即时修复纪律（Verification at Every Milestone）

原文强调 Codex 在此次实验里不是「写完代码祈祷能跑」（did not just write code and hope it worked），而是在**每个里程碑完成后**执行验证命令（文中点名了 `tests`、`lint`、`typecheck`、`build` 四类质量命令），遇到失败先修复再进入下一阶段。原文在 157 行和 159 行原本配有「被指令使用的质量命令示例」与「Lint 失败后 Codex 修复问题的示例」两张截图（本地归档 Markdown 未保留图片，详见 3.2 节）。

### 2.5 Codex App 的四项日常化配套原语

为了把上述循环从单次终端实验变成日常可用的工作流，原文列出了同期 Codex app 提供的四项能力链接：

1. **Parallel threads across projects**：跨项目并行线程，长任务不阻塞日常工作。
2. **Skills**：将 `plan / implement / test / report` 等流程标准化为可复用技能。
3. **Automations**：把例行工作放到后台运行。
4. **Git worktrees**：隔离并发运行，保持 diff 可审阅，减少代码库争用与反复折腾（reduce thrash）。

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

原文为**单一探索性长跑实验**（作者明确标注 *"This was an experiment, not a production rollout."*），**未设置对照组、未做多轮统计重复、也未报告通过率/缺陷率/人工干预次数**。以下如实列出所有定量与定性证据：

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
| --- | --- | --- | --- | --- | --- |
| **`design-desk` 25 小时从零建设计工具** | 单次实验：空仓库 + 完整访问权限 + 详尽规格书；模型 `GPT-5.3-Codex`，推理档位 `"Extra High"`；仅 1 个项目、1 次运行 | **无对照基线**（未对比无四文件、低推理档位或旧代际模型） | 连续无中断运行 **~25 小时**；消耗 **~13M tokens**；生成 **~30k 行代码**；实现 10 大类功能模块（画布编辑、实时协作、属性检查器、图层管理、参考线/对齐/吸附、历史快照与恢复、回放时间线与分支、原型模式、批注、保存/导入/导出及 CLI 导出 JSON / React + Tailwind） | 正文第 32、94、165–176 行 | ① 作者明确声明非生产上线，产出「并非完美或生产就绪」；② 仅代表单次 `"Extra High"` + 全权限 + 空仓库场景，不可外推至存量大型仓库或零人工故障率；③ 未披露失败重试次数、最终功能通过率、单次价格成本及是否发生过中途人为纠偏 |
| **METR 时间跨度趋势引用（二手）** | 转引 METR 2025-03 博客关于前沿 Agent 软件任务时间跨度基准的结论 | 跨代际前沿模型纵向对比（原口径见 METR 原文） | 以约 **50% 和 80%** 可靠率完成的任务时长呈快速上升，**粗略翻倍周期约 ~7 个月** | 正文第 48 行 | 为外部引用框架，本文未复现基准、未给出当前模型在 METR 上的具体分钟/小时读数 |
| **Cursor 浏览器构建实验引用（二手）** | 转引 Cursor《Scaling agents》定性评价 | 泛指对比其他模型（本文未列具体对比对象） | 定性引用：OpenAI 模型在延长自主工作中更能遵循指令、保持专注、避免漂移并精确完整实现 | 正文第 55–57 行 | 仅引用一句定性评价，未给出任务规模、成本或失败数据 |
| **模型时间线节点叙述（非量化基准）** | 2025-09 `GPT-5-Codex` → 2025-12 `GPT-5.2` → `GPT-5.3-Codex` | 历史版本定性比较 | `5.2` 出现指令遵循持续时长「巨大跃升（huge jump）」；`5.3-Codex` 提升多步执行与中途纠偏体验 | 正文第 30、50–53 行 | 无具体评测分数、样本量或消融数值支撑 |

### 3.2 原文图表与本地资产索引

本地 `raw/openai/oai-05-run-long-horizon-codex.md` 归档为纯 Markdown 文本，**无本地图片附件（`assets_count: 0`）**。逐行核查发现原文正文中存在 **4 处明显原本衔接截图或代码块、但在 Markdown 抓取时缺失视觉内容的锚点**：

| 序号 | 原文行号 | 原文引导句 | 原本试图回答的问题 | 本地归档状态 |
| --- | --- | --- | --- | --- |
| 1 | L38 | *"I asked Codex to generate a summary page for the session data:"* | 用 Codex 自生成的会话汇总页直观展示 25 小时运行时间线、里程碑与工作量分布 | **缺失**（无图片或附件链接；如需核验需访问官方原文 URL 或补采） |
| 2 | L40 | *"And here is a view of the CLI session stats and token usage:"* | 展示 CLI 侧的会话统计面板与 ~13M Token 消耗拆分 | **缺失**（无法得知输入/输出/缓存 Token 比例及推理 Token 占比） |
| 3 | L157 | *"Here are examples of the quality commands it was instructed to use:"* | 展示 `design-desk` 里实际配置给 Codex 的测试/Lint/类型检查/构建命令 | **缺失**（仅能结合正文得知涉及 tests/lint/typecheck/build） |
| 4 | L159 | *"And an example of Codex fixing issues after a lint failure:"* | 展示触发 stop-and-fix 规则后，Codex 根据 Lint 报错自动定位并修复的实况 | **缺失**（无法核验报错信息粒度与修复回合数） |

此外，文末虽然列出了 `design-desk` 的 10 项高阶功能清单（L165–176），但未附带可点击的运行演示视频或截图。

### 3.3 重要外部链接与延伸资源

原文正文共引用 **16 个**唯一外部 URL（不含 frontmatter 中文章自身地址）：

| 编号 | 标题 / 锚文本 | URL | 在原文中的作用 |
| --- | --- | --- | --- |
| 1 | Measuring AI Ability to Complete Long Tasks (METR) | https://metr.org/blog/2025-03-19-measuring-ai-ability-to-complete-long-tasks/ | 提供时间跨度基准与约 7 个月翻倍趋势 framing |
| 2 | GPT-5.3-Codex launch announcement | https://openai.com/index/introducing-gpt-5-3-codex/ | 说明 `GPT-5.3-Codex` 的多步执行与中途纠偏能力 |
| 3 | How Cursor built a web browser (Scaling agents) | https://cursor.com/blog/scaling-agents | 外部长程自主编码案例与对 OpenAI 模型的定性背书 |
| 4 | Unrolling the Codex agent loop | https://openai.com/index/unrolling-the-codex-agent-loop/ | Codex Agent 循环底层机制详解（前序姊妹篇） |
| 5 | Parallel threads across projects | https://developers.openai.com/codex/projects | Codex app 跨项目并行线程文档 |
| 6 | Skills | https://developers.openai.com/codex/build-skills | 标准化 plan/implement/test/report 流程的技能文档 |
| 7 | Automations | https://developers.openai.com/codex/automations/ | 后台例行自动化运行文档 |
| 8 | Git worktrees | https://developers.openai.com/codex/environments/git-worktrees/ | 隔离并发运行、保持 diff 可审阅的工作树文档 |
| 9 | `Prompt.md` (`docs/prompt.md`) | https://github.com/derrickchoi-openai/design-desk/blob/main/docs/prompt.md | 实验仓库的需求规格、非目标、硬约束与完成定义原件 |
| 10 | `Plan.md` (`docs/plans.md`) | https://github.com/derrickchoi-openai/design-desk/blob/main/docs/plans.md | 实验仓库的里程碑计划、验证命令与架构原件 |
| 11 | `Implement.md` (`docs/implement.md`) | https://github.com/derrickchoi-openai/design-desk/blob/main/docs/implement.md | 实验仓库的 Agent 执行手册与纪律约束原件 |
| 12 | `Documentation.md` (`docs/documentation.md`) | https://github.com/derrickchoi-openai/design-desk/blob/main/docs/documentation.md | 实验仓库的实时进度、决策理由与运行说明审计日志原件 |
| 13 | Codex overview | https://developers.openai.com/codex/ | 文末入门入口：Codex 总览 |
| 14 | Codex quickstart | https://developers.openai.com/codex/quickstart/ | 文末入门入口：快速上手 |
| 15 | Codex models | https://developers.openai.com/codex/models/ | 文末入门入口：可用模型清单 |
| 16 | Codex features | https://developers.openai.com/codex/features/ | 文末入门入口：功能概览 |

## 4. 产品与 UX 视角提炼

从产品形态与人机协作体验来看，原文隐含并验证了四条直接影响用户信任与交互设计的设计原则：

1. **交互范式从「紧贴结对 / 照看工具」转向「带护栏委派 + 里程碑转向」**
   原文反复对比 *"babysitting"*（像照看小孩一样盯每行代码）与 *"delegation with guardrails"*（带护栏委派）。产品不再假设用户全程盯着输出流逐句打断，而是允许用户离开数小时，只在里程碑节点核查方向并纠偏。
2. **「不重置进度的中途纠偏（Mid-flight steering）」是长任务产品体验分水岭**
   如果用户发现某项实现偏离意图，必须中止重来并丢失数小时进度，长任务就很难被真正信任。`GPT-5.3-Codex` 与外部文件状态共同支持「基于阶段产出修正航向而不清空已有工作」。
3. **把「对齐阶段」产品化为 `/plan` 模式**
   不是每个用户都愿意先手工撰写四份 Markdown 文档。原文提到 Codex app/CLI/IDE 已将 `plans.md` 的前置对齐动作抽象为 `/plan` 斜杠命令：在改代码之前先输出可审阅的步骤清单，遇模糊处主动追问。这降低了非重度用户的长程启动门槛。
4. **共享审计日志（`documentation.md`）是「人能放心走开」的前提**
   技术上模型靠 `plans.md` 与测试维持连贯，但**对人类用户而言，`documentation.md` 才是核心 UX 载体**——它回答四个离开回来后最关心的问题：做到哪一步了？做了哪些取舍以及为什么？怎么跑起来亲眼验证？还剩什么已知问题？同时原文展望：随着意图捕获与安全脚手架（plans、validations、previews、rollbacks）更成熟，非开发者也能在不驻留 IDE 的情况下构建与迭代。

## 5. 工程与生产落地提炼

如果把 `OAI-05` 的方法论直接翻译成团队可执行的工程规范，可以提炼为一份最小闭环清单：

1. **建立四文件职责分离，拒绝把一切塞进单份长 Prompt**
   - `prompt.md`：只放不可轻易漂移的**目标、非目标、硬约束、交付物与 `"Done when"` 演示流**。尤其要显式写清 `non-goals`（非目标），避免 Agent 在长跑中热心堆砌无关功能。
   - `plans.md`：每条里程碑必须**小到可在单个循环内完成**，并且自带验收标准、验证命令与架构意图；显式写下 **decision notes** 防止 Agent 在多个方案间反复横跳（oscillation）。
   - `implement.md`：保持简短的**操作纪律 Runbook**——按计划单步推进、验证失败立刻修、收敛 diff 范围、每步回写文档。
   - `documentation.md`：充当**唯一可读的状态与决策审计日志**，强制把「已完成 / 下一步 / 决策理由 / 复现命令 / 已知问题」持久化到磁盘，而不是留在瞬时对话历史里。
2. **用确定性检查门禁落实 Stop-and-fix 规则**
   把 `tests`、`lint`、`typecheck`、`build` 作为里程碑出口条件，规定验证失败**严禁带病推进下一个里程碑**。原文选取设计工具（UI + 数据模型 + 编辑操作 + 大量边界条件）的理由值得借鉴：**选一个「架构一错就立刻爆掉、无法靠表面糊弄」的验收面**，而非只测「能否编译」。
3. **利用产品层原语做并发隔离与流程固化**
   - 用 **Git worktrees** 隔离多条长任务，保持每路 diff 独立可审阅；
   - 用 **Parallel threads** 把长任务放到后台独立线程，避免阻塞主线工作；
   - 用 **Skills** 将 `plan → implement → test → report` 固化为可复用流程，减少每次手工复制 runbook；
   - 用 **Automations** 承接例行后台任务。
4. **明确验收口径的阶梯**：遵循原文底线，把交付标准从 *“it compiles”* 提升到 *“does it follow the instructions, and does it actually work?”*——但在真正用于生产发布前，团队仍需自补原文明确未覆盖的安全性、回归测试、人工 Code Review 与性能压测门禁。

## 6. 原文局限、隐含前提与未决问题

以严格的工程审稿视角看，`OAI-05` 是一篇启发很强但**证据强度偏轻量级**的博客文章，存在以下明显局限与隐含前提：

1. **单次非受控实验，无基线、无消融、无成本拆分**
   全文只有一个案例（`design-desk`，空仓库，1 次运行）。没有回答：如果去掉 `documentation.md` 或 `implement.md`，跑多少小时会漂移？如果用标准推理档位而非 `"Extra High"`，时间与成功率如何变化？13M Token 里输入、输出、缓存与推理 Token 各占多少，总费用是多少？
2. **「绿地空仓库」与「全权限」降低了工程现实难度**
   从零写新项目没有历史技术债、没有跨团队契约、没有脆弱的生产数据库迁移，也不存在权限受限或需要绕开敏感资产的约束。文中 `"full access"` 的前提在大多数企业内部生产仓库中不能直接照搬。
3. **验证侧重工程编译/静态检查，缺少真实端到端行为与安全断言证据**
   虽然原文宣称标准是 *"does it actually work?"* 且列举了实时协作、时间线回放等 10 项功能，但正文只提到了 `tests / lint / typecheck / build`，并未展示是否使用真实浏览器自动化测试、多标签页并发同步测试、视觉回归或安全审计，也承认产物 *"not perfect or production-ready"*。
4. **四份 Markdown 文件本身可能滞后或与代码事实脱节**
   原文假设 Agent 会忠实遵守 `implement.md` 并在每里程碑后持续更新 `documentation.md`，但没有讨论防篡改机制：如果 Agent 跳过测试却在 `documentation.md` 里写了已完成，或者为了通过检查而弱化了测试/修改了 `plans.md` 中的验收标准，这套纯 Markdown 协议如何察觉？
5. **归档文本缺失 4 处原始视觉证据与命令细节**
   如 3.2 节所述，CLI Token 统计、会话总览页、具体质量命令清单与 Lint 修复示例均在本地归档中缺失，影响了对真实执行轨迹与成本结构的独立核查。
6. **对 `mid-flight steering` 仅停留在定性声明**
   原文提到 `GPT-5.3-Codex` 更容易中途纠偏、且该实验是 *"uninterrupted"*（无中断）的 25 小时运行——这就留下一个未决问题：在这 25 小时内作者到底有没有中途纠偏？如果真的无人工介入，中途纠偏能力在这场实验里其实并未被实证演示。

## 7. 对照现有「一全两精」的覆盖度核查

基于对三本书相关章节与命中行号的实读核对（`01-全景全书.md` L523–529、L626–648、L1104；`02-产品精要.md` L211–225；`03-工程精要.md` L293–308），现状如下：

### 7.1 现有三书已覆盖要点

- **`01-全景全书`（[5.1](../../../docs/01-全景全书.md#sec-5-1)、[5.6](../../../docs/01-全景全书.md#sec-5-6)、[附录 L1104](../../../docs/01-全景全书.md#sec-5-1)）**：
  - 已正确抓住 `OAI-05` 的核心思想——通过仓库内版本受控的 Markdown 文件将持久状态外置，以支撑跨上下文窗口的长程连续性与人类接管。
  - 在 5.1 节把 `OAI-05` 与 Anthropic 的双阶段接力协议（Anth-09）并列，形成「跨实验室收敛」叙事。
  - 在 5.6 节以研究项目案例说明计划文件仅能维持任务连续性，不能替代磁盘读回与指纹核验等客观证据，这一延伸判断与原文的审计意识一致。
- **`02-产品精要`（[≈4.4](../../../docs/02-产品精要.md#sec-4-4)）**：
  - `00-核心资料索引.md` 将 `OAI-05` 标注为 `≈4.4`（任务进度），但 4.4 节正文**只引用了 `OAI-01`、`Anth-09`、`MiniMax §4.1`、`DS-08`、`OAI-06` 与 `DS-07`，完全未提及 `OAI-05`**；仅在产品责任层面泛化讨论了「聊天外保存目标、步骤、产物位置、禁令」。
- **`03-工程精要`（[4.3](../../../docs/03-工程精要.md#sec-4-3) L305）**：
  - 仅用半句话点名 *"OAI-05 的长任务计划"*，并将其与 Anth-09 一起归入「解决跨会话接手」；随后总结了「一次好交接应说明什么、并带上可重跑验证方式」的通用工程建议。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · 建议章节：`5.1`（L523、L528）及附录索引表（L1104）——【明确事实偏差，必须勘误】**：
   - 现有正文将 `OAI-05` 写成 **「三文件持久化模式 / 三文件状态外置」**，只列了 `Prompt.md`、`Plan.md`、`Implement.md`，**完全漏掉了第 4 份核心文件 `Documentation.md`（`docs/documentation.md`）**！
   - 更关键的是职责张冠李戴：L528 把 `Implement.md` 描述为「已完成项、当前阻塞点与精确验证命令」，但原文明确规定 **`Implement.md` 是执行手册（runbook）**（约束按计划推进、验证失败即修、keep diffs scoped、持续更新文档），而**「已完成项、下一步、决策理由、运行/演示命令、已知问题」其实在 `Documentation.md` 里**，「每里程碑验收标准与验证命令」则在 `Plan.md`（实际文件名 `docs/plans.md`）里。
   - 同时 L528 将实验场景泛化为「数小时重构与迁移」，与原文实际的「空仓库从零构建设计工具 `design-desk`，约 25 小时 / ~13M tokens / ~30k LOC」不符。
2. **`01-全景全书` · 建议章节：`5.1`（补充 `OAI-05` 独立小节或表格）**：
   - 缺少原文的关键机制与边界：七步 Codex 循环及三大收益（real feedback / externalized state / steerability over time）、`Stop-and-fix` 规则、`decision notes` 防架构震荡、`keep diffs scoped`、以及 `design-desk` 为「单次非生产实验 + 全权限 + 绿地空仓库 + 缺乏对照组」的证据边界；也未提及 `OAI-05` 引用的 METR ~7 个月时间跨度翻倍 framing 与原生 `/plan` 模式。
   - **另可留意 5.1 标题衔接**：`01-全景全书` 把 `OAI-05` 放到「跨上下文窗口接力协议」，但原文其实并未讨论窗口大小、Compaction 次数或硬性重启交接（它写的是 *"uninterrupted"* 25 小时跑），归入「外部持久记忆与验证纪律」会更精确，避免暗示原文做过类似 Anth-09 的多窗口接力实验。
3. **`02-产品精要` · 建议章节：`≈4.4`（或新增“长任务对齐与中途转向”小节）**：
   - 正文目前对 `OAI-05` 是零显式引用，应补入 `OAI-05` 最具产品价值的三个点：① **人类可离开数小时的共享审计日志**（`documentation.md` 的四要素如何直接翻译成产品进度页）；② **启动前对齐的 `/plan` 模式**（降低普通用户写四份 Markdown 的门槛）；③ **`mid-flight steering`（中途纠偏不重置整轮进度）** 以及 **Parallel threads / Git worktrees / Automations** 的「不阻塞主线」产品体验。
4. **`03-工程精要` · 建议章节：`4.3`（L305 周边）**：
   - 仅提到「长任务计划」过于单薄，建议把 `OAI-05` 的**四文件契约表**（含 `non-goals`、`decision notes`、`stop-and-fix`、`keep diffs scoped`、`documentation.md` 审计日志）沉淀成一张可复制的工程模板清单，并补注其适用边界（实验针对绿地仓库 + 全权限，迁移到存量受控仓库必须叠加强制验证门禁、差异审计与防篡改测试，避免模型自己改写 `plans.md` 或弱化校验）。

## 8. 互动学习素材雏形

### 反例场景：只写「好 Prompt + 一份 Plan.md」的 10 小时失控翻车

某研发团队想复刻 `OAI-05` 让编码 Agent 给内部 SaaS 后台「重写权限系统并补齐审计日志」。工程师只给了一段 800 字的初始需求，让 Agent 生成了一份 `Plan.md` 就离开去开会。8 小时后回来检查，发现：
1. Agent 在第 3 小时顺手重写了登录页样式和路由库（**没有 `prompt.md` 的 `non-goals` 和 `implement.md` 的 `keep diffs scoped`**）；
2. 第 5 小时某集成测试失败后，Agent 觉得「后续重构会一并解决」，跳过修复继续往后写，导致后面 3 小时的提交全部建立在损坏的状态上（**没有 `stop-and-fix` 规则**）；
3. 第 6 小时和第 7 小时，Agent 把权限缓存从内存改成 Redis 又改回内存（**没有 `decision notes` 记录已定取舍与理由**）；
4. 工程师回到电脑前只能翻几百条终端日志才能搞清「现在哪个模块能跑、还剩什么坑、怎么起服务测试」（**没有 `documentation.md` 共享审计日志**）。

**复盘**：哪怕模型完全相同，缺了「边界冻结（`prompt.md`）+ 执行纪律（`implement.md`）+ 决策与状态日志（`documentation.md`）」，单靠一份 `Plan.md` 仍会在长程运行中漂移。

### 证据判断题

> **题干**：根据 `OAI-05` 原文证据，以下哪一项结论**可以得到严格支持**？
> - A. 使用四文件持久记忆后，`GPT-5.3-Codex` 的长程代码质量比无四文件基线提升了数倍，已达到生产直接上线标准。
> - B. `OAI-05` 中 `Implement.md` 专门用于记录当前里程碑完成状态、已知问题及运行演示命令，而 `Documentation.md` 仅用于存档 API 文档。
> - C. 在这次单次探索性实验中，`GPT-5.3-Codex`（`"Extra High"`）从空仓库无中断运行约 25 小时、消耗约 13M tokens 并产出约 30k 行代码，作者明确强调这是实验而非生产上线，产物真实可测但并不完美或生产就绪。
> - D. `OAI-05` 通过多组对照实验实证了在 25 小时运行中执行 5 次中途纠偏（mid-flight steering）不会重置进度。

- **正确答案**：**C**。
- **解析**：
  - A 错：原文**无对照组/消融基线**，且明确声明 *"not a production rollout"*、*"not perfect or production-ready"*。
  - B 错：恰好写反且漏了职责——原文中 `Implement.md` 是**执行手册（runbook）**，`Documentation.md` 才是**共享记忆与审计日志**（记录当前状态、决策及理由、运行/演示命令、已知问题）。
  - C 对：与原文第 32、34、94、163 行逐字口径一致。
  - D 错：原文仅定性指出 `GPT-5.3-Codex` 在产品特性上更容易中途纠偏（L53），并未在 25 小时运行中报告任何纠偏次数或对照实证。

### 可动手小练习：15 分钟搭建四文件长跑脚手架

选一个你近期想做的小型独立工具（例如本地 Markdown 链接检查 CLI 或个人记账 Web 小工具），在一个新建空仓库里按 `OAI-05` 结构创建 `docs/` 下四个文件：
1. `docs/prompt.md`：必须写出至少 **3 条 `non-goals`（明确不做什么）**、2 条硬约束和 1 条可手工演示的 `"Done when"` 流程；
2. `docs/plans.md`：拆出 **3–5 个可在单次循环内完成的小里程碑**，给每个里程碑绑定一条可复制执行的验证命令（如 `pytest`、`tsc --noEmit`、`eslint`），并显式写上 `Stop-and-fix` 与空的 `Decision notes` 区；
3. `docs/implement.md`：用 10 行以内规定 `plans.md` 为唯一真相源、每步必跑验证、禁止修改里程碑范围外文件、每步更新 `documentation.md`；
4. `docs/documentation.md`：预置「当前里程碑 / 决策记录 / 运行与冒烟命令 / 已知问题」四个标题。

然后让任意编码 Agent（或 Codex `/plan` 模式）从 `docs/implement.md` 启动，只跑完前 2 个里程碑；途中故意在某文件里制造一个 Lint 或类型错误，观察 Agent 是否真的在**更新 `documentation.md` 之前**停下来先修复报错。

## 9. 2026-12 终局回望校准

> **校准坐标**：站在 2026 年 12 月底，本篇属 **`T1-高漂移/早期奠基`** 节点（`E3` 期单次 `Experimental` 实验）。其「时间跨度 + 状态外置 + 阶段验证 + 审计日志」思想已成为跨厂共识，但「手工四份 Markdown + 同 Agent 自审 + 单终端盯跑」已被后续机械化护栏、三元解耦与看板编排收窄修正。

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **状态外置优于对话记忆**：把目标、计划、约束与进度落盘为版本化仓库工件（而非滞留瞬时聊天窗口），是后续三元生命周期解耦（会话/控制循环/沙箱分离，`Anth-11`、`OAI-12`、`DS-08/18`）的轻量化原型。
2. **真实可执行反馈胜过纸面推理**：要求每个里程碑绑定 `tests / lint / typecheck / build` 且失败即停（`Stop-and-fix`），与年末五大跨厂不变量中的「机械化护栏取代文字祈祷」和「评测与验证成为第一瓶颈」完全同向。
3. **显式边界与决策防震荡**：`non-goals` 约束范围蔓延、`decision notes` 记录取舍理由以防架构反复横跳、`keep diffs scoped` 控制审阅半径，这些认知在 2026 年底依然有效，只是载体从手工散文升级为 Linter、规则文件与锁定测试。
4. **跨时间可控性与人类可读审计日志**：`documentation.md` 回答「做到哪、为何这样选、如何复现验证、还剩什么坑」，配合不丢进度的中途转向（`mid-flight steering`），仍是异步委派产品赢得人类信任的最小契约。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
| --- | --- | --- | --- |
| **手工维护四份 Markdown（`prompt/plans/implement/documentation`）** | `GPT-5.3-Codex` 期、单人单仓绿地项目，需靠详尽文档防中途漂移 | **部分淘汰并分化**：强模型下过度微操与冗长规则会挤占注意力并腐烂；高频纪律下沉为约 100 行地图 `AGENTS.md` + `WORKFLOW.md` + 运行时契约，仅保留轻量规格与决策记录 | [`OAI-02`](../openai/OAI-02-harness-engineering.md) · [`OAI-06`](../openai/OAI-06-codex-orchestration-symphony.md) · [`Anth-23`](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| **自由文本 Markdown 充当唯一计划与进度清单** | 假设模型会忠实回读并诚实更新，不擅自删减需求 | **已收窄**：自由文本易在整理排版或受阻时被顺手改写/删减，防篡改能力弱于结构化 JSON 清单或受保护的外部工单/验收表；仅宜作人类审计摘要 | [`Anth-09`](../anthropic/Anth-09-effective-harnesses-for-long-running-agents.md) · [`OAI-06`](../openai/OAI-06-codex-orchestration-symphony.md) |
| **同一 Agent 自跑静态检查并自写 `documentation.md` 判完成** | 演示性空仓原型，无高后果安全/生产发布要求 | **明确修正**：缺乏独立视角与硬门禁时会触发自评盲区与「假绿灯」（改弱测试、跳过检查仍写已完成）。生产仓须升级为独立评审、Stop Hook `exit 2`、`CODEOWNERS` 锁测试与无条件 CI | [`Anth-10`](../anthropic/Anth-10-harness-design-long-running-apps.md) · [`Anth-23`](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| **单机交互线程 25h 无中断跑（隐含人盯进度）** | 1 个 `design-desk` 实验、1 次运行、未披露成本与重试次数 | **已被规模范式超越**：人眼并发盯 3–5 个终端会话即见顶；且 25h/13M Token/30k LOC 无对照组与 TCO 拆分，不可当作生产 SLA。多任务须迁向看板守护进程或常驻 Router 异步派发 | [`OAI-06`](../openai/OAI-06-codex-orchestration-symphony.md) · [`DS-02`](../deepseek/DS-02-super-agent-architecture.md) · [`OAI-12`](../openai/OAI-12-introducing-agents-api.md) |
| **全权限 + 绿地空仓 + 未证实的 `mid-flight steering`** | 作者显式声明 *not a production rollout*、`full access` | **严禁直接外推**：存量生产仓含历史债务、敏感凭据与不可逆副作用，必须叠加双层网络白名单、凭据外移、沙箱隔离与 fail-closed 停机；下代模型升级后应重测「四文件消融增益」与真实端到端缺陷率 | [`OAI-04`](../openai/OAI-04-responses-api-computer-env.md) · [`OAI-12`](../openai/OAI-12-introducing-agents-api.md) · [`Anth-23`](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目 | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
| --- | --- | --- | --- |
| [`Anth-09` · 跨会话接力](../anthropic/Anth-09-effective-harnesses-for-long-running-agents.md) | Anthropic · `2025-11-26` | **共识+关键分歧**：同以仓库工件外置状态，但 `Anth-09` 强推 `feature_list.json` 防篡改并配离散 Context Reset 治 Sonnet 4.5 早收尾；`OAI-05` 采纯 Markdown 且依赖无中断连续跑 | 需求易被模型改写或用弱模型时选 JSON 锁定清单；需要人类异步速览决策脉络时保留 Markdown 审计摘要 |
| [`Anth-10` · 长周期 Harness 设计](../anthropic/Anth-10-harness-design-long-running-apps.md) | Anthropic · `2026-03-24` | **同期镜像+反例**：同周建应用实验，但 `Anth-10` 用独立 Evaluator + 浏览器实测抓 stub（V2 拆 Sprint 留 Planner + 末尾 3 轮 QA，耗 `$10.39` 占 8.3%），反证自验盲区 | UI/全栈原型务必补「非生成者浏览器 E2E 评审」，勿仅靠 `lint/typecheck/build` |
| [`Anth-23` · 重审 Claude Code 最佳实践](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) | Anthropic · `2026-12-16` | **跨代校准/修正**：揭示「减文字微操、加环境硬约束」终局，用 Stop Hook `exit 2`、无条件 CI、`CODEOWNERS` 与独立 `REVIEW.md` 接管 `OAI-05` 依赖自觉执行的 `implement.md` 纪律 | 把 `OAI-05` 里的「每步必跑测试、别碰范围外」翻译成分支保护与 Hook 脚本，而非写回提示词 |
| [`DS-02` · Super-agent 设计探索](../deepseek/DS-02-super-agent-architecture.md) | DeepSeek · `2026-10-31` | **控制面分歧/互补**：`OAI-05` 假定单人向单个长跑会话投喂规格并适时巡检；`DS-02` 面向多事件并行，以常驻 Router 统一收件并按需分发隔离执行器，突破单线程照看瓶颈 | 探索性单项目建原型用 `OAI-05` 轻脚手架；多线持续来单须升级到异步分发与监督面板 |
| [`OAI-06` · Symphony 工单编排](../openai/OAI-06-codex-orchestration-symphony.md) | OpenAI · `2026-04-06` | **厂内直接跃迁**：发布仅隔 10 天，把 `OAI-05` 的个人四文件手工流升级为 `WORKFLOW.md` 版本化契约、Linear 看板控制面与视频 Proof of Work | 单仓单次任务不值得搭 Symphony；进入团队持续吞吐阶段后立刻迁向看板契约 |

- **本厂纵深参照**：[OpenAI 体系纵深报告](../../vendors/02-OpenAI-体系纵深与平台演进.md)（其 §7.1 将 `design-desk` 明确标定为 `Experimental`，§8 将旧版「三文件漏 `Documentation.md`」列为 `A-纠偏`）。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

#### 逐条解答 Pass-1 遗留的 4 项跨篇复核问题

1. **与 `Anth-09` JSON / `Anth-10` 契约 / `OAI-04` 工作区如何对位？**
   自由文本 Markdown 易读、擅长记录权衡与命令，但防篡改与机读校验弱于 `Anth-09` 的 `feature_list.json`（只改 `passes`）与 `Anth-10` Sprint 契约；`OAI-04` 则把大表与产物下沉为容器 FS/SQLite。**2026-12 最优解是混合态**：验收真相源用锁定 JSON/测试/SQLite/工单，Markdown 退居轻索引与审计视图（`documentation.md`）。
2. **25h、~13M Token 是「单窗硬撑」还是「隐式压缩续跑」？**
   对照 [`OAI-01`](../openai/OAI-01-unrolling-codex-agent-loop.md) 与 [`OAI-03`](../openai/OAI-03-skills-shell-compaction.md)：Codex 逼近 `auto_compact_limit` 会触发加密 `/responses/compact`（`type=compaction`，区别于 `type=reasoning`），且 `OAI-03` 支持流内与独立端点双模式。13M Token 必经多轮**隐式自动压缩续跑**；正因密文不可审计，外置 Markdown 才承担可核查记忆锚点。
3. **从手工四文件到多 Agent 平台流，四文件各去了哪里？**
   - `prompt.md` → 工单规格、`SPEC`（[`OAI-06`](../openai/OAI-06-codex-orchestration-symphony.md)）及先锁定的验收测试（`Anth-23`）；
   - `plans.md` → 产品化为 `/plan` 或随强模型简化（`Anth-10` V2 拆 Sprint），验证命令迁入 CI/Stop Hook；
   - `implement.md` → 压缩为 ~100 行 [`OAI-02`](../openai/OAI-02-harness-engineering.md) `AGENTS.md`、[`OAI-06`](../openai/OAI-06-codex-orchestration-symphony.md) `WORKFLOW.md` 与 [`OAI-12`](../openai/OAI-12-introducing-agents-api.md) 托管 Harness 契约，机械纪律交 Linter/GC；
   - `documentation.md` → 在 [`OAI-07`](../openai/OAI-07-codex-as-a-platform.md) `app-server` 事件流与 `OAI-06` 视频 Proof of Work 中结构化，核心审计职责保留。
4. **单 Agent 自审 `Stop-and-fix` 会如何失真，如何加固？**
   `Anth-10` 实证未经调优的自评会忽略真 Bug，`Anth-23` 表明仓库文字规则挡不住改弱测试或入口漏载。须**三层分离**：验收测试与 `.github/` 进 `CODEOWNERS`；配转码 `exit 2` 且限次的 Stop Hook；PR 层叠无条件 CI 与独立 `REVIEW.md` 评审，剥夺实现者改判卷标准之权。

#### 升级后「一全两精」精确落位与跨厂母稿

- **`01-全景全书`**：[5.1](../../../docs/01-全景全书.md#sec-5-1) **已完成核心勘误**（由旧「三文件」正名为「四文件持久化模式」，补齐 `Documentation.md` 并归正职责，§10.2 总账同步为 `design-desk` ~25h/~13M/~30k LOC）；[5.6](../../../docs/01-全景全书.md#sec-5-6) 承接其「计划文件不等于真实落盘证据」的延伸判据。
- **`02-产品精要`**：[≈4.4 任务进度](../../../docs/02-产品精要.md#sec-4-4) 目前仍未显式点名 `OAI-05`——后续若修订，建议补入 `documentation.md` 审计四要素、`/plan` 启动对齐与 `mid-flight steering` 不丢进度体验。
- **`03-工程精要`**：[4.3](../../../docs/03-工程精要.md#sec-4-3) 仍仅半句带过「`OAI-05` 的长任务计划」；实战时应结合本篇 2.3 节四文件契约表与 [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md) 补齐防篡改 CI 与独立验收。

#### 互动学习模块切入点

- **模块名**：**「四文件缺损与防篡改沙盘（Four-File Drift & Tampering Lab）」**
- **用户操作**：用户围绕一个模拟长程任务（如 8 小时重写权限系统），在左侧开关面板依次移除 `prompt.md` 的 `non-goals`、`plans.md` 的 `decision notes`、`implement.md` 的 `stop-and-fix`、`documentation.md` 状态日志，并在底部把「验收清单载体」在**自由文本 Markdown（同 Agent 自改）**与**锁定 JSON / `CODEOWNERS` + Stop Hook `exit 2`**之间切换，点击推演时间轴回放第 1–8 小时轨迹与最终 diff。
- **观察到的认知反转**：模型参数完全不变，只拆掉一份文件就能精准诱发对应长程病症（扩范围、架构来回震荡、带病垒砖、回来一头雾水）；而切换「锁定验收 + 外部硬门禁」后，用户会亲眼看到「Agent 顺手弱化测试并在日志里报全绿」的假胜利瞬间被拦截，从而确立「文档管人读、硬门禁管真伪」的工程直觉。
