---
id: "OAI-02"
vendor: "OpenAI"
title_zh: "以 Codex 为主力的 Harness 工程"
title_en: "Harness engineering: leveraging Codex in an agent-first world"
published_at: "2026-02-11"
era: "E3 (2026.02–2026.06)"
kind: "engineering"
domains:
  - "D2-循环与上下文工程"
  - "D5-长程框架与运行时"
  - "D8-规模并发与无人值守"
official_url: "https://openai.com/index/harness-engineering/"
raw_path: "raw/openai/oai-02-harness-engineering.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# OAI-02 · 以 Codex 为主力的 Harness 工程

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 以 Codex 为主力的 Harness 工程 |
| 英文原题 | Harness engineering: leveraging Codex in an agent-first world |
| 厂商与作者 | OpenAI · Ryan Lopopolo（Member of the Technical Staff）；致谢 Victor Zhu、Zach Brock 及产品团队 |
| 发布日期与代际 | 2026-02-11 · E3 (2026.02–2026.06)（实验周期自 2025 年 8 月底起，历时约 5 个月） |
| 资料类型 | `engineering`（一手工程实践复盘博客） |
| 架构域 | `D2-循环与上下文工程`、`D5-长程框架与运行时`、`D8-规模并发与无人值守` |
| 官方原文外链 | <https://openai.com/index/harness-engineering/> |
| 本地原文链接 | [原文](../../../raw/openai/oai-02-harness-engineering.md)（共 255 行，21,493 B，完整归档） |
| 本地附件/图表 | 无本地图片附件（`assets_count: 0`；原文含 1 段纯文本目录树代码块，并文字提及 1 张未随 Markdown 归档的分层架构示意图） |
| 现行三书映射 | [01-全景全书](../../../docs/01-全景全书.md)（0.2、1.1、2.3、5.4、第 8 章及 10.1/10.2）；[02-产品精要](../../../docs/02-产品精要.md)（索引标注 ≈11.1，正文无引用）；[03-工程精要](../../../docs/03-工程精要.md)（4.3） |

---

## 1. 30 秒导读与问题语境

这篇文章记录了 OpenAI 一个小团队从 **2025 年 8 月底的空 Git 仓库**起步，在约 **5 个月**内以**「零手写代码（0 lines of manually-written code）」**的极端约束，用 Codex 构建并上线一款真实内部 Beta 产品的工程复盘。该产品已有数百名内部用户（含日常重度用户）与外部 Alpha 测试者，代码库规模达到「百万行级（on the order of a million lines of code）」，期间约 **1,500 个 PR** 由 **3 名工程师**驱动 Codex 合并（人均约 **3.5 PR/天**），团队扩至 **7 名工程师**后吞吐量反而进一步上升；团队主观估算耗时约为手写的 **1/10**。

原文解决的核心问题不是「模型能不能写代码」，而是：**当软件工程团队的主要职责不再是写代码，团队该如何重新分配唯一真正稀缺的资源——人类的时间与注意力？** 作者把答案概括为一句总纲：**「人类掌舵，Agent 执行（Humans steer. Agents execute.）」**。为此团队人为锁死「不手写任何一行代码」的边界，迫使自己在每一次 Codex 卡壳时追问「缺了什么能力、工具、文档或机械约束，才能让 Agent 既看得懂又必须遵守」，而不是让工程师亲自下场改代码救火。

全文的核心论点可以收敛为一条递进链条：

1. **空仓原生、全栈生成**：连初始脚手架与第一份 `AGENTS.md` 都由 Codex CLI（GPT-5）生成，没有人类旧代码作锚点。
2. **瓶颈转移驱动环境投资**：代码吞吐上升后，瓶颈先后转移到 **QA 人工验收**、**上下文腐烂**、**架构漂移** 和 **「AI 垃圾（AI slop）」熵增**。
3. **三条工程支柱**：提高应用可读性（每 Worktree 独立实例 + CDP + 临时观测栈）、把仓库变成唯一事实来源（约 100 行地图式 `AGENTS.md` + 结构化 `docs/`）、用机械化护栏与后台垃圾回收替代人工盯防与大扫除。
4. **吞吐重塑合并哲学**：当 Agent 吞吐远超人类注意力时，「修正很便宜，等待很昂贵」，仓库转向极少阻塞门控、短生命周期 PR 与 Agent 间互审。

---

## 2. 原文核心架构与机制拆解

### 2.1 空仓冷启动与「工程师角色重构」

仓库第一笔提交落在 2025 年 8 月底。在少量既有模板引导下，Codex CLI 使用 **GPT-5** 生成了仓库目录、CI 配置、格式化规则、包管理器、应用框架以及最初的 `AGENTS.md`。原文明确指出早期进展比预期慢，**并非 Codex 能力不足，而是环境规范缺失（underspecified）**：缺乏可供推进高层目标的工具、抽象与内部结构。

团队采用**深度优先（depth-first）**的推进方式：把大目标拆成设计、编码、评审、测试等小积木，让 Agent 造出积木，再用这些积木解锁更复杂任务。核心失败归因规则是：遇到失败几乎从不「让它再试一次（try harder）」，而是由人类工程师问：**「缺了哪项能力，如何把它变得对 Agent 既可读（legible）又可强制执行（enforceable）？」**

原文还明确界定了「全由 Agent 生成（agent-generated）」的 **8 类仓库资产**，远超业务代码本身：

- 产品代码与测试
- CI 配置与发布工具
- 内部开发者工具
- 文档与设计历史
- 评测套件（evaluation harnesses）
- 评审意见与回复（review comments and responses）
- 管理仓库本身的脚本
- 生产监控仪表板定义文件

### 2.2 端到端闭环、Agent 互审与单提示词自治阈值

在 PR 流转上，人类主要通过提示词描述任务、启动 Agent、让其提交 PR。原文描述的 PR 收敛循环被称为 **Ralph Wiggum Loop**：Codex 先在本地自审改动，再请求本地与云端的特定 Agent 评审，针对人类或 Agent 反馈迭代修改，直到所有 Agent 评审员满意。Codex 直接调用团队标准开发工具（`gh`、本地脚本与仓库内嵌 Skill）收集上下文，无需人类往 CLI 里复制粘贴；**人类评审变为可选而非强制**，绝大多数评审工作已转移为 Agent-to-Agent。

当测试、验证、评审、反馈处理与恢复都编码进仓库后，该仓库跨越了一个阈值——**单个提示词（single prompt）**可触发 Codex 完成 **11 步端到端特性/修复流程**：

1. 校验代码库当前状态
2. 复现报告的 Bug
3. 录制展示故障的视频
4. 实现修复
5. 驱动应用验证修复
6. 录制展示修复结果的第二段视频
7. 打开 PR
8. 响应 Agent 与人类反馈
9. 检测并修复构建失败
10. 仅在需要人类判断时升级（escalate）
11. 合并改动

原文强调：单次 Codex 会话经常在单个任务上持续运行**超过 6 小时**（常见于人类睡觉期间），且上述自治表现高度依赖该仓库的特定结构与工具链，不应假定无需同等投入即可普遍复现。

```mermaid
flowchart LR
    H["人类工程师 (意图/验收/升级裁决)"] -->|"Prompt 任务描述"| WT["独立 Git Worktree (应用实例隔离)"]
    subgraph LEG["应用可读性底座 (Per-Worktree Ephemeral)"]
        WT --> CDP["Chrome DevTools Protocol (DOM/截图/导航/录屏)"]
        WT --> OBS["临时观测栈 (LogQL/PromQL/Traces)"]
    end
    WT --> LOOP["Ralph Wiggum Loop (本地自审 + 本地/云端 Agent 评审)"]
    LOOP -->|"遇结构/品味违例"| LINT["定制 Linter 与结构测试 (报错注入修复指令)"]
    LINT -->|"Agent 局部自修"| LOOP
    LOOP -->|"构建失败/反馈"| LOOP
    LOOP -->|"需人类判断"| H
    LOOP -->|"评审满意/少阻塞门控"| MERGE["PR Squash & Merge"]
    MERGE --> GC["后台周期任务 (doc-gardening + GC Agents)"]
    GC -->|"小型重构/文档修复 PR (<1 分钟审完自动合并)"| MERGE
```

### 2.3 应用可读性（Application Legibility）与临时隔离观测栈

代码吞吐上升后，第一道新瓶颈是**人类 QA 容量**。团队的解法是把运行态本身暴露给 Codex：

- **Per-Worktree 启动**：应用可按 Git Worktree 单独启动，每次改动拥有独立运行实例。
- **UI 可读性**：将 **Chrome DevTools Protocol（CDP）** 接入 Agent 运行时，并编写专门 Skill 操作 DOM 快照、截图与页面导航，使 Codex 能自行复现 Bug、验证修复并推理 UI 行为（并支撑故障前/修复后视频录制）。
- **观测栈临时化与隔离**：针对每个 Worktree 拉起用完即毁的本地可观测性栈（logs、metrics、traces 随任务结束一同销毁）。Agent 可用 **LogQL** 查日志、用 **PromQL** 查指标。原文举出的可操作提示词示例包括：「确保服务启动在 **800ms** 内完成」「这 **4 条关键用户旅程**中没有任何 Span 超过 **2 秒**」。

### 2.4 仓库即唯一事实来源：`AGENTS.md` 目录化与渐进式披露

原文把上下文管理列为大任务最难问题之一，并总结为：**「给 Codex 一张地图，而不是一本 1,000 页的操作手册。」** 团队最初尝试过「单一巨型 `AGENTS.md`」方案，结果出现 **4 类可预见的失效**：

1. **上下文是稀缺资源**：巨型指令文件挤占任务、代码和相关文档空间，导致 Agent 要么漏掉关键约束，要么为错误约束优化。
2. **过多指导等于没有指导（non-guidance）**：当所有事都标为「重要」，就没有任何事真正重要，Agent 退化为局部模式匹配而非有意识导航。
3. **瞬间腐烂（rots instantly）**：单体手册很快变成过期规则的坟场，Agent 无法分辨哪条仍有效，人类也不再维护，文件反而沦为误导源。
4. **难以校验（hard to verify）**：单一巨块无法做覆盖率、新鲜度、归属权与交叉链接的机械化检查，漂移不可避免。

因此团队将 `AGENTS.md` 缩减至**约 100 行**，定位为**目录（table of contents）**，按**渐进式披露（progressive disclosure）**指向结构化的 `docs/` 知识库：

- `ARCHITECTURE.md`：领域与包分层的顶层地图（参考 matklad 的模式）。
- `docs/design-docs/`：`index.md`（带验证状态索引）、`core-beliefs.md`（Agent 优先运行原则）。
- `docs/exec-plans/`：`active/`、`completed/`、`tech-debt-tracker.md`——把计划当作一等版本化工件（小改动用轻量临时计划，复杂工作用含进度与决策日志的执行计划）。
- `docs/generated/db-schema.md`：自动生成的库表结构文档。
- `docs/product-specs/`：产品规范索引与具体文档（如 `new-user-onboarding.md`）。
- `docs/references/`：外部技术参考文本（如 `design-system-reference-llms.txt`、`nixpacks-llms.txt`、`uv-llms.txt`）。
- 根目录其余专责文档：`DESIGN.md`、`FRONTEND.md`、`PLANS.md`、`PRODUCT_SENSE.md`、`QUALITY_SCORE.md`（为各产品域与架构层打分并追踪缺口）、`RELIABILITY.md`、`SECURITY.md`。

配套维护是双重的：**定制 Linter 与 CI** 校验知识库是否最新、交叉链接正确、结构合规；**周期性「文档园艺（doc-gardening）」Agent** 扫描与真实代码脱节的过期文档并提交修复 PR。

### 2.5 「Agent 可读性」取舍与「无聊技术」偏好

文章提出一个关键认知边界：**对运行中的 Agent 而言，上下文中无法访问的一切都等同于不存在。** 留在 Google Docs、Slack 聊天记录或人脑里的架构约定，对 Agent 的不可见程度与「三个月后入职的新员工」相同。因此团队持续把上下文往仓库内迁移——包括产品原则、工程规范乃至团队文化（甚至包含 emoji 偏好）。

这直接改写了技术选型与依赖权衡：

- **偏爱「无聊（boring）」技术**：可组合性强、API 稳定、在训练集中代表性高的技术更容易被 Agent 建模。
- **宁可内部实现小工具，也不忍受不透明上游依赖**：原文举例称，团队没有引入通用的 `p-limit` 类包，而是自建了一个并发映射（map-with-concurrency）辅助函数——它与 OpenTelemetry 链路深度集成、拥有 **100% 测试覆盖率**，且行为完全符合运行时预期。
- **多 Agent 共享杠杆**：将系统拉回可检查、可验证、可修改的仓库形态后，收益不仅限于 Codex，也惠及同一仓库上的其他 Agent（原文点名 OpenAI 的 [Aardvark](https://openai.com/index/introducing-aardvark/)）。

### 2.6 机械化架构边界、品味不变量与「报错即修复指令」

纯靠文档无法维持全 Agent 生成代码库的一致性。团队的原则是：**「强制守住不变量，但不微操实现（enforcing invariants, not micromanaging implementations）。」** 例如团队要求在边界处解析数据结构（引用 *Parse, don't validate*），但不指定具体库（模型似乎偏爱 Zod，但团队未硬性规定）。

为防止架构漂移，团队采用通常在数百人规模才搭建的**严格分层模型**——在 Agent 时代它变成了早期前提：每个业务域（如 App Settings）只允许按固定层单向「向前」依赖，横切关注点只能经由单一显式接口 `Providers` 进入。

```mermaid
flowchart TD
    subgraph DOMAIN["单个业务域 (例如 App Settings · 严禁逆向或跳层依赖)"]
        direction LR
        L1["Types"] --> L2["Config"] --> L3["Repo"] --> L4["Service"] --> L5["Runtime"] --> L6["UI"]
    end
    PROV["Providers 单一显式接口 (auth / connectors / telemetry / feature flags)"]
    PROV --> L2
    PROV --> L3
    PROV --> L4
    PROV --> L5
    LINT["定制 Linter + 结构测试 (Codex 编写)"] -.->|"强制拦截越界边 & 报错注入修复指南"| DOMAIN
    LINT -.->|"静态校验品味不变量 (日志/命名/文件大小/可靠性)"| PROV
```

除了分层依赖，团队还用定制 Linter（同样由 Codex 生成）和结构测试强制执行少量**「品味不变量（taste invariants）」**：结构化日志、Schema 与类型命名规范、文件大小限制、特定平台的可靠性要求。一个极高杠杆的细节是：**因为 Linter 是自研定制的，团队把报错信息直接写成面向 Agent 的修复指令（remediation instructions），在检查失败的瞬间把修正方法注入 Agent 上下文。**

在治理风格上，团队类比大型平台工程组织：**中央严控边界，局部允许自治**。产物代码未必符合人类审美偏好，但只要正确、可维护且对未来 Agent 运行保持可读，即算达标；同时人类品味通过评审评论、重构 PR 与用户 Bug 持续回流——文档不够用时，就将规则「晋升」为代码。

### 2.7 吞吐改变合并哲学与后台「垃圾回收（GC）」

随着吞吐飙升，传统工程规范开始起反作用。该仓库采用**极少阻塞合并门控（minimal blocking merge gates）**、短生命周期 PR；遇到测试抖动（test flakes）常通过后续运行处理，而非无限期阻塞主干。原文明确给出其前提：**「在 Agent 吞吐远超人类注意力的系统中，修正很便宜，等待很昂贵；在低吞吐环境下这样做是不负责任的。」**

与此同时，全自治引入了新问题——**熵增（entropy）**。Codex 会复制仓库里已有的一切模式，**包括不均衡或次优的模式**。早期团队每周五要花掉整整一天（**每周 20% 时间**）人工清理「AI slop」，显然不可扩展。随后团队转而把**「黄金原则（golden principles）」**编码进仓库并运行周期性后台 Codex 任务：

- **原文列举的两条黄金原则**：① 优先使用共享工具包而非手搓辅助函数，以集中维护不变量；② 禁止「YOLO 式」数据探测——必须在边界校验或依赖带类型的 SDK，避免 Agent 在猜测的数据形状上继续搭积木。
- **GC 机制运作**：后台任务定期扫描偏离项、更新 `QUALITY_SCORE.md` 等质量评分，并提交聚焦的重构 PR。其中**大多数 PR 可在 1 分钟内审完并自动合并（automerged）**。作者把这比作「持续偿还高息技术债贷款」——人类品味只需捕捉一次，即可持续施加到每一行代码上。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **口径提示**：`OAI-02` 是一篇**单一内部产品的工程实践复盘**，**没有设置对照组或受控 A/B 实验**，下表如实记录原文披露的全部工程规模数据、观察阈值与团队主观估算，避免误读为可外推基准。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 零手写代码构建内部 Beta 产品 | 单一新产品，2025 年 8 月底空仓库起约 5 个月，覆盖代码/测试/CI/文档/观测/工具等全部 8 类资产 | 团队主观估算「手写所需时间」 | **0 行**手写代码；代码量「百万行级」；主观估算耗时约为手写的 **1/10** | 引言；"We started with an empty git repository"（L38–58） | 无受控基线与人力工时核算，1/10 为作者团队估计；「百万行级」未区分生成代码、测试、文档与锁定文件占比 |
| 小团队 PR 吞吐量 | 同一 5 个月周期内由 **3 名工程师**驱动 Codex 开立并合并 PR；后团队扩至 **7 名** | 仅团队自身前后变化（未给数值） | 约 **1,500 个 PR**；人均约 **3.5 PR/天**；扩至 7 人后吞吐量「上升」 | L56 | 未说明 3.5 PR/天按工作日还是自然日折算（按 150 自然日算约 3.33，按 100 工作日算约 5.0）；PR 粒度极短且少阻塞门控，不可与传统重审大 PR 直接对比 |
| 产品真实使用规模 | 上线至内部 Beta 与外部 Alpha | 无 | **数百名**内部用户（含日常重度用户） | L40, L56 | 未披露可用性/线上事故率/缺陷逃逸率/推理 API 账单成本 |
| 单任务连续运行时长 | 常规单次 Codex 任务 | 无 | 经常**超过 6 小时**（常见于夜间） | L80 | 未披露成功率、超时率、人工返工率或单任务 Token 消耗 |
| `AGENTS.md` 地图化 | 仓库入口指令文件 | 早期「单一巨型 `AGENTS.md`」（未给具体行数） | 压缩至**约 100 行**作为目录入口 | L84–95 | 定性观察到 4 类失效，未提供改写前后的定量评测对比 |
| 临时观测栈 SLO 提示示例 | 服务启动与关键用户旅程 | 无 | 示例目标：启动 **<800ms**；**4 条**关键旅程任意 Span **<2s** | L78 | 属于提示词可达性示例，原文未披露实际达成延迟与达标率 |
| 自建并发工具替代 `p-limit` | 仓库内部并发映射辅助函数 | 引入通用 `p-limit` 类包 | 与 OTel 集成、**100% 测试覆盖率** | L153 | 仅单点示例，未披露长期维护成本与安全补丁负担 |
| 人工清理「AI slop」→ 后台 GC Agent | 仓库模式漂移治理 | 每周五全天人工清理 | 人工成本从**每周 20%** 转向后台 PR；多数 GC PR **<1 分钟**审完并自动合并 | L228–230 | 未披露自动合并后的回滚率、误改率或 GC Agent 自身运行成本 |

### 3.2 原文图表与本地资产索引

本地归档目录无图片文件（`assets_count: 0`）。原文包含以下结构性视觉/代码表达：

| 原文位置/编号 | 形式与本地状态 | 回答什么问题 |
|---|---|---|
| L97–131（`In-repository knowledge store layout`） | 纯文本代码块，**已完整保留**于 [原文 L99–129](../../../raw/openai/oai-02-harness-engineering.md#L99-L129) | 回答「如何组织 `AGENTS.md`、`ARCHITECTURE.md` 与 `docs/` 实现渐进式披露」，明确列出 `design-docs/`、`exec-plans/`、`generated/`、`product-specs/`、`references/` 等目录 |
| L163（`The diagram below shows the rule...`） | 原网页配图，**本地 Markdown 未归档图片** | 回答「单业务域（如 App Settings）的固定分层单向依赖与 `Providers` 横切边界规则」；已依据 L163 精确文字在本稿第 2.6 节以 Mermaid 图还原 |

### 3.3 重要外部链接与延伸资源

下表列出原文正文中引用的 **9 个**实质性技术/产品外链（不含文末分类与标签页 `news/engineering/`、`news/?tags=codex`、`news/?tags=2026`）：

| 编号 | 链接 | 原文引用作用 |
|---|---|---|
| 1 | <https://ghuntley.com/loop/> | 定义 PR 自动评审收敛所采用的 **Ralph Wiggum Loop** 概念 |
| 2 | <https://agents.md/> | 指向 `AGENTS.md` 规范，用于对比「单一巨型 `AGENTS.md`」反模式 |
| 3 | <https://matklad.github.io/2021/02/06/ARCHITECTURE.md.html> | `ARCHITECTURE.md` 顶层领域与包分层地图的设计参考 |
| 4 | <https://cookbook.openai.com/articles/codex_exec_plans> | OpenAI Cookbook 关于复杂任务版本化执行计划（exec plans）的写法参考 |
| 5 | <https://openai.com/index/introducing-aardvark/> | 说明仓库可读性优化同样惠及 Codex 之外的其他 Agent（如 Aardvark） |
| 6 | <https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/> | 说明「边界解析数据形状（但不强制指定 Zod）」的不变量原则 |
| 7 | <https://bits.logic.inc/p/ai-is-forcing-us-to-write-good-code> | 佐证「严格边界与可预测结构让编码 Agent 更高效」的外部观点 |
| 8 | <https://openai.com/codex/> | 结语指向 OpenAI Codex 产品主页 |
| 9 | <https://openai.com/index/harness-engineering/> | 本文官方原文地址（元信息页头） |

---

## 4. 产品与 UX 视角提炼

1. **人类注意力是整个系统的唯一硬约束**：文章通篇反复把「human time and attention」定性为唯一稀缺资源。从产品视角看，AI 研发工作流的设计指标不是「生成了多少行代码」，而是**每项交付消耗了多少人工搬运上下文、QA 复现和例行评审时间**。
2. **用「可直观验收的制品」降低人类把关成本**：11 步端到端自治流程中特别加入「录制故障视频」与「录制修复后视频」。当人类不再逐行看代码或手工复现 Bug 时，**前后对比视频 + 仅在需判断时升级**，才是真正面向人类心智负荷的审批 UX。
3. **产品直觉与设计规范也必须「可检索、可版本化」**：仓库中显式包含 `DESIGN.md`、`FRONTEND.md`、`PRODUCT_SENSE.md`、`docs/product-specs/new-user-onboarding.md` 与 `design-system-reference-llms.txt`。这揭示了一个产品协同转向：若产品原则与设计取舍只留在 Figma 评论或会议纪要里，Agent 在产品实现中必然走偏。
4. **「等待昂贵」的交互权衡边界**：少阻塞门控与 `<1 分钟` 审完的 GC PR 极大提升了迭代速度，但对于直接面向高风险用户承诺或外部合规的产品功能，仍需明确哪些改变属于「需要人类判断的升级点」，不能一味追求合并速度而把缺陷暴露成本转嫁给终端用户。

---

## 5. 工程与生产落地提炼

1. **可复制的仓库最小底座（从第 1 天建起）**：
   - 保持 `AGENTS.md` 在 **~100 行**，只做目录映射和导航指针；把真实知识拆进 `ARCHITECTURE.md`、`docs/design-docs/`、`docs/exec-plans/{active,completed}`、`docs/generated/`、`docs/product-specs/`、`docs/references/`。
   - 在 CI 中加入**文档结构/新鲜度/交叉链接 Linter**，并配置低频后台 `doc-gardening` 任务修正过期文档。
2. **先打通「运行态可读性」，再追求更长自治**：
   - 实现 Per-Worktree 可启动实例，杜绝并行 Agent 争抢端口与状态。
   - 接入浏览器协议（如 CDP）和结构化观测栈（LogQL / PromQL / Traces），让 Agent 能自己用 SLO 口径（如 `<800ms` 启动、`<2s` Span）验收性能与故障。
3. **把架构约束与品味左移为「带修复指南的定制 Linter」**：
   - 明确固定业务域依赖方向（如 `Types → Config → Repo → Service → Runtime → UI`）和唯一横切入口（`Providers`）。
   - 自研 Linter 报错不要只写「违反规则 X」，而要写明**为何错、允许入口在哪、如何修改**——每次报错就是一次精准的上下文注入。
   - 守住边界校验（parse, don't validate），但把边界内部实现自由留给 Agent。
4. **为 Agent 可读性重新评估依赖策略**：优先稳定、常见、可组合的「无聊技术」。遇到黑盒行为难以调试的小工具（如 `p-limit`），在需要深度集成可观测性与 100% 单测覆盖时，自研可控辅助函数可能比绕过上游怪癖更便宜。
5. **把「去熵增」做成常驻 GC，而不是周期性救火**：先提炼 2–5 条高度具体、可机械扫描的「黄金原则」（如禁止手搓已有共享工具、禁止无类型猜测数据结构），再调度后台 Agent 持续开小粒度、可秒审的清理 PR，防止每周 20% 时间陷入人工清理「AI slop」。

---

## 6. 原文局限、隐含前提与未决问题

1. **缺乏可核验基线、成本与质量指标**：文章没有披露模型推理账单、单 PR 重试次数、回滚率、线上缺陷逃逸率、安全漏洞数或测试覆盖率分布；「耗时约为手写的 1/10」纯属团队主观估计，「百万行级」亦未拆解代码与生成物构成。
2. **隐含前提高度苛刻**：
   - **从零新建绿地仓库**：原文自己承认没有既有遗留代码牵制，全由 Agent 塑形；**存量棕地大仓库（legacy brownfield）**难以直接照搬「固定 6 层 + 唯一 `Providers` + 零手写代码」。
   - **内部 Beta 容错率**：面对数百内部用户和 Alpha 测试者时，「少阻塞门控、flake 后续重跑、自动合并」的风险可接受；但在金融、医疗、核心基础设施等高后果场景未必成立。
   - **无界内部算力与顶尖工程团队**：作者处于 OpenAI 内部，可密集调用 GPT-5/Codex 与云端 Agent 评审，外部团队需自行衡量 6 小时单次运行与高频后台 GC 的成本回报。
3. **自洽性盲区（Agent 自写测试、自审、自合并）**：当产品代码、测试、Linter、评测套件、评审意见和仓库脚本**全部**由 Codex 编写时，系统面临潜在的「共同盲区 / 规则退化」风险——原文强调「人类定义验收标准并保留在环内」，但未详细说明如何独立防止 Agent 为了通过验证而放宽检查或弱化 Linter。
4. **原文主动承认的长期未决问题**：
   - 完全由 Agent 生成的系统在**数年尺度**上的架构一致性如何演进，目前未知。
   - 人类判断究竟在哪些环节杠杆最高、以及如何编码才能复利增长，仍在摸索。
   - 随着底层模型持续变强，这套重型脚手架与机械护栏将如何演化，尚无答案。
   - 其他团队在未做同等仓库结构与工具投资前，不应假定能复现 11 步单提示词端到端自治。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **[01-全景全书](../../../docs/01-全景全书.md)**：
  - `0.2`（L43）与 `2.3`（L260–261）：准确引用了「巨型 `AGENTS.md` 挤占窗口并迅速过期 → 压成约 100 行目录入口指向 `docs/` + 定制 Linter 与后台文档维护 Agent」。
  - `5.4`（L576–584）：专门立节总结 Harness Engineering 五条心法——失败修环境不修输出、仓库外不存在、应用可读性（每 Worktree 实例 + CDP + 临时观测栈）、机械化分层护栏（含报错即修复指南）与后台 GC 清理。
  - `10.1`（L1056）与 `10.2`（L1101）：收进了百万行 / ~1,500 PR 数据与总账映射。
- **[03-工程精要](../../../docs/03-工程精要.md)**：
  - `4.3`（L294–304）：以「重复通知」修复为例，转译了 `AGENTS.md` 短入口、可复现测试、独立 Worktree 隔离 + 浏览器检查、静态约束统一发送入口且报错指出修复方向四步做法。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **【口径偏差】`01-全景全书` · `5.4`（L578、L582）**：
   - L578 将人数与周期压缩成「由 3–7 名工程师在 5 个月内交付……~1,500 个 PR（人均约 3.5 PR/天）」，而原文明确是 **5 个月内 3 名工程师**完成约 1,500 PR / 人均 3.5 PR/天，**当前**团队扩至 7 人且吞吐量进一步上升（不可混算分母）。
   - L582 括号中写了 `LogQL 日志 / PromQL 指标 / TraceQL 链路追踪`，但核查 `OAI-02` 原文（L78），原文只点名了 `LogQL` 和 `PromQL`（虽暴露 traces，**未提及 `TraceQL`**），需修正为忠实口径或注明系外部补注。
2. **【归因过宽】`01-全景全书` · `1.1`（L89）**：
   - 该处将「何时引入 Autonomous Agent 的三条落地判据」同时归因于 Anth-01、OAI-02 与 OAI-12。核查原文，`OAI-02` 并未提出这三条选型判据，它是刻意锁死「零手写代码」约束的极端实验复盘；建议将 `OAI-02` 移出该判据归因或单独注明其实验性质。
3. **【索引空挂与核心机制遗漏】`01-全景全书` · 第 8 章（L895 及 `8.1–8.4`）**：
   - `10.2` 索引将 `OAI-02` 映射至第 8 章，导语 L895 也点名 `OpenAI（02、06）`，但 **`8.1`–`8.4` 正文完全没有拆解 `OAI-02`**。遗漏了原文最锋利的规模化工程论断之一：**「吞吐改变合并哲学（minimal blocking merge gates、短生命周期 PR、flake 后续重跑、修正便宜等待昂贵，以及低吞吐下不可照搬的前提）」**，以及「单次 6 小时以上夜间无人运行」和「11 步单提示词端到端自治」。
4. **【关键机制遗漏】`01-全景全书` · `2.3` 与 `5.4`**：
   - 缺失巨型 `AGENTS.md` 失效的 **4 条具体机理**（稀缺资源、指导变非指导、瞬间腐烂、难以机械校验）。
   - 缺失 **「无聊技术」偏好与依赖内化权衡**（如自建 OTel 集成、100% 覆盖率的并发映射函数替代 `p-limit`，并利好 Aardvark 等其他 Agent）。
   - 缺失 **「黄金原则」具体示例**（共享工具包优于手搓、禁止 YOLO 式数据探测）与人工每周五 **20% 时间**清理 AI slop → **<1 分钟**自动合并 GC PR 的量化对照，以及 **Ralph Wiggum Loop** 与 Agent-to-Agent 评审。
   - 缺失**「8 类全 Agent 生成资产」**清单及原文明确声明的**长期未决问题**（数年架构一致性未知、绿地空仓前提）。
5. **【完全未覆盖】`02-产品精要` · 建议补入 `11.1` 或第 8/9 章（验收与人机分工）**：
   - 现行索引标注 `≈11.1`，但正文 **`OAI-02` 命中数为 0**。建议补入：`OAI-02`「人类注意力是唯一稀缺资源」、用故障前/修复后**对比视频**替代人工逐行审码的验收 UX、`PRODUCT_SENSE.md` / `DESIGN.md` / `product-specs/` 入仓管理、以及「仅在需要人类判断时升级」与少阻塞门控之间的产品风险边界。
6. **【写浅与缺失】`03-工程精要` · `4.3`（L294–308）**：
   - 当前仅借用 `OAI-02` 写了一段四步通知修复示例，漏掉了最具实操价值的工程拼图：完整 `docs/` 目录结构（`exec-plans/`、`tech-debt-tracker.md`、`QUALITY_SCORE.md`、`generated/`、`references/*-llms.txt`）、临时观测栈与 **SLO 式提示词**（`<800ms` / `<2s`）、固定分层依赖（`Types→...→UI` + `Providers`）、**自研并发函数替代黑盒包**、`doc-gardening` 与 **GC Agent 双周期维护**、以及「少阻塞合并哲学」的适用前提。

---

## 8. 互动学习素材雏形

### 反例场景：把「大厂规范」全塞进一份 1,200 行 `AGENTS.md`

某团队效仿 Agent-first 开发，将架构规范、API 约定、CI 排障记录和历次复盘全部追加进根目录 `AGENTS.md`，半年后膨胀至 1,200 行。结果编码 Agent 开始频繁跳过第 800 行的分层禁忌，在 `UI` 层直接调用 `Repo` 查询数据库，还在评审时把早已废弃的旧日志库配置当成「现行规范」改了回去。团队的直觉反应是再往文件顶部加一段全大写「CRITICAL RULES」。

- **按 `OAI-02` 的诊断**：这是典型的巨型手册四连失效（挤占上下文、指导变非指导、瞬间腐烂、不可校验）。正确解法是**瘦身至 ~100 行目录地图**，将规则拆入结构化 `docs/` 并配新鲜度 Linter 与 `doc-gardening` Agent；同时把「禁止 UI 直接依赖 Repo」晋升为**定制 Linter + 结构测试**，并在报错信息里直接写清允许经由 `Service` / `Runtime` 转发的修改指引。

### 证据判断题

> **题目**：阅读 `OAI-02` 后，某架构师断言：「OpenAI 已经用受控实验证明，只要把 `AGENTS.md` 压到 100 行并启用少阻塞合并门控，任何团队（包括遗留金融核心系统）都能以 1/10 时间零手写代码交付百万行软件。」该断言有哪 **3 处**不符合原文证据？

**答案与解析**：
1. **无受控实验**：「1/10 时间」是作者团队对单一产品的主观估算，没有对照基线或精确工时核算；代码量「百万行级」亦未拆解构成。
2. **绿地空仓前提**：该产品从 2025 年 8 月底的**空仓库**起步，没有历史人类代码牵制，原文也明确提示端到端自治高度依赖特定仓库结构与工具链，不应假定无需同等投入即可泛化。
3. **高吞吐低风险适用边界**：原文明确指出「少阻塞合并门控、flake 后续重跑」是因为 Agent 吞吐远超人类注意力且处于内部 Beta 场景，并直言**「在低吞吐环境下这样做是不负责任的」**；对金融核心系统等高后果场景更不能直接套用。

### 可动手小练习（30 分钟）

选一个你手头活跃的小型代码仓库，按 `OAI-02` 做一次「最小 Harness 体检」：
1. 统计当前根指令文件（`AGENTS.md` / `CLAUDE.md`）行数；若超过 120 行，将其拆成一份 **≤100 行的目录入口** + 至少 3 个子文档（如 `ARCHITECTURE.md`、`docs/exec-plans/active/`、`docs/references/`）。
2. 写 **1 条定制静态检查规则**（例如禁止 `ui/` 直接导入 `repo/` 或禁止裸用未类型化 JSON 探测），要求它的报错信息包含「违规原因 + 允许的替代入口 + 修复示例」。
3. 刻意让编码 Agent 触发一次该报错，观察它能否在不增加人工提示的情况下一次完成自修。

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

2026 年底回看，这篇 2 月绿地实验复盘中真正跨代成立的不是 6 层目录名，而是四条被全年验证的工程不变量：

1. **修环境不修输出**：卡壳时把缺失能力左移为工具、结构化文档、定制检查与上游评测；9 月 [`Goog-07`](../google-cloud/Goog-07-agent-factory-harnesses.md) 的五级阶梯（`Prompts → Repo Docs → Linters → Tests → Upstream Evals`）与 [`OAI-10`](../openai/OAI-10-agent-improvement-loop.md) 的三元归因延续了同一原则。
2. **百行地图 + 渐进披露**：从 [`OAI-01`](../openai/OAI-01-unrolling-codex-agent-loop.md) 32 KiB 巨型 `AGENTS.md` 收敛为约 100 行入口指向 `docs/` + 新鲜度校验；至 12 月 [`Anth-23`](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) 仍主张精简根指令、把硬约束下沉到环境。
3. **运行态可读与报错即指南**：Per-Worktree 隔离实例、CDP/观测栈与带修复路径的 Linter 报错，将验收迁向客观终态检查。
4. **「修正便宜、等待昂贵」有边界**：仅在高吞吐、低后果且可自动回退验证时，才宜压低阻塞门控。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **重型脚手架 + 多轮互审循环** | GPT-5 易漂移，需逐层补丁 | **分层收窄**：`Stop Hook`/CI/Deny 等**环境护栏保留**；逐阶段验证仪式（+~23%）与逐调用审查（+~89%）在强模型上反成负资产 | [`Anth-21`](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[`Anth-23`](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| **自研定制 Harness** | 内部无界算力 + 绿地空仓 | **路线反转**：同作者半年后反对从零自建定制 Harness，转投工具与上下文；OpenAI 亦收敛为托管 Agents API | [`Goog-07`](../google-cloud/Goog-07-agent-factory-harnesses.md)、[`OAI-12`](../openai/OAI-12-introducing-agents-api.md) |
| **全 Agent 自产自审、人审可选** | 内部 Beta 容错率高 | **安全缺口**：仓内 `SECURITY.md` 与自测不足以防越界或规则退化，生产须加 OS/VM 双层硬隔离与自动停机 | [`OAI-11`](../openai/OAI-11-dns-sandbox-escape.md)、[`Anth-15`](../anthropic/Anth-15-how-we-contain-claude.md) |
| **单仓 + 人工触发短 PR** | 3–7 人、约 3.5 PR/人/天 | **量级拐点**：并发破 3–5 会话须迁向看板或 Router；日合并 3 万+ 时 Git 假设失效，需服务端 VCS | [`OAI-06`](../openai/OAI-06-codex-orchestration-symphony.md)、[`DS-02`](../deepseek/DS-02-super-agent-architecture.md)、[`Anth-20`](../anthropic/Anth-20-redesigning-source-control.md) |
| **百万行级与 1/10 耗时估算** | 单产品 5 个月主观复盘 | **待重测**：仍缺账单、回滚率与棕地对照；新模型下需重测「自研并发工具 vs 成熟包」与固定 6 层收益 | [`Goog-07`](../google-cloud/Goog-07-agent-factory-harnesses.md)、[`OAI-10`](../openai/OAI-10-agent-improvement-loop.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

厂内全史见 [OpenAI 体系纵深报告](../../vendors/02-OpenAI-体系纵深与平台演进.md)。

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [`Goog-07` Agent Factory 如何把代码检查提前](../google-cloud/Goog-07-agent-factory-harnesses.md) | Google Cloud · 2026-09-25 | **同作者演进**：延续 Shift Left，但反对自建定制 Harness | 新团队复用标准运行时，集中投资工具与上下文 |
| [`Anth-23` 重新审视 Claude Code 最佳实践](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) | Anthropic · 2026-12-16 | **收敛 + 补安全**：精简根指令与终态验收，并补齐 Auto mode/Deny/沙盒 | 无人值守前按可逆性把不可逆防线落到硬隔离 |
| [`Anth-21` 何时给 Harness 做减法](../anthropic/Anth-21-unhobbling-agent-harnesses.md) | Anthropic · 2026-12-08 | **关键修正**：定量证明冗余审查与助推词会反噬强模型成本 | 每次模型大升级后「环境硬护栏留、文字微操删」 |
| [`Anth-20` 重新设计版本控制](../anthropic/Anth-20-redesigning-source-control.md) | Anthropic · 2026-10-13 | **量级外推**：日合并 3 万+ 时 Git 本身崩溃需自研 Scion | 数十 PR/天规模沿用 Worktree，勿过早造轮子 |
| [`DS-02` Super-agent 设计探索](../deepseek/DS-02-super-agent-architecture.md) | DeepSeek · 2026-10-31 | **控制面分歧**：主动型常驻 Router + 监督面板（原型），非看板驱动 | 研发闭环选工单看板；跨渠道响应参考主动型原型 |

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四条「待跨篇复核问题」逐条解答**：
1. **重型 Harness vs Unhobbling**：对照 [`Anth-21`](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[`Anth-23`](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) 及 [`OAI-06`](../openai/OAI-06-codex-orchestration-symphony.md) / [`OAI-10`](../openai/OAI-10-agent-improvement-loop.md) / [`OAI-12`](../openai/OAI-12-introducing-agents-api.md)，**恒定保留** Linter、类型校验、沙盒、终态测试与 `doc-gardening`；**可拆脚手架**为固定步骤微操、全大写助推词、逐调用互审与手写目录树。
2. **同作者跨厂复盘核对**：[`Goog-07`](../google-cloud/Goog-07-agent-factory-harnesses.md) 证实其自 2025 年 5 月起延续无编辑器工作流，但**未更新 OpenAI 百万行仓的缺陷率或长期架构数据**；新增口径为反对自建定制 Harness、五级左移与 Markdown 锚点下置。
3. **自产自审安全盲区**：结合 [`OAI-03`](../openai/OAI-03-skills-shell-compaction.md)、[`OAI-11`](../openai/OAI-11-dns-sandbox-escape.md)（`10.214.0.2` DNS 逃逸、2h44m 停机真空）、[`OAI-13`](../openai/OAI-13-hardening-atlas-prompt-injection.md) 与 [`Anth-15`](../anthropic/Anth-15-how-we-contain-claude.md)，须补齐双层网络/沙盒硬隔离、凭据外移、受保护 CI 与自动 fail-closed 停机，禁止 Agent 自改验收规则。
4. **单仓绿地 vs 并发拐点**：1–5 会话沿用 `OAI-02` Worktree；十级并发迁往 [`OAI-06`](../openai/OAI-06-codex-orchestration-symphony.md) 看板守护进程或 [`Anth-18`](../anthropic/Anth-18-building-c-compiler.md) 文件锁循环（依赖强 Oracle）；日合并 3 万+ 触发 [`Anth-20`](../anthropic/Anth-20-redesigning-source-control.md) 服务端 VCS 重构。

**三书锚点与综合母稿**：
- **01-全景全书**：[0.2](../../../docs/01-全景全书.md#sec-0-2) · [1.1](../../../docs/01-全景全书.md#sec-1-1) · [2.3](../../../docs/01-全景全书.md#sec-2-3) · [5.4](../../../docs/01-全景全书.md#sec-5-4) · [8](../../../docs/01-全景全书.md#sec-8)
- **02-产品精要**：[≈11.1 规则取舍](../../../docs/02-产品精要.md#sec-11-1) · **03-工程精要**：[4.3](../../../docs/03-工程精要.md#sec-4-3)
- **跨厂综合**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

**互动学习切入点 ·「护栏减法实验室」**：
- **用户操作**：在预置 14 条混合规则（巨型 `AGENTS.md`、全大写 `MUST`、逐调用评审、带修复指南 Linter、Worktree 隔离、受保护 CI、OS 网络 Deny 等）的虚拟仓中，拖动「模型代际滑块（GPT-5 → 2026 年底强模型）」并切换「风险档位（内部 Beta → 金融生产）」，逐条选择「放环境 / 留文本 / 删除」。
- **观察到的认知反转**：模型升级后文字微操与逐调用互审瞬间变成纯成本负担（+23%~+89%），而百行地图、带指南 Linter 与沙盒/CI 硬隔离在所有模型代际和风险档位下均保持正收益。
