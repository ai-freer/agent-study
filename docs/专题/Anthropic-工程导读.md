# Anthropic Agent 工程 26 篇

[阅读指南](../README.md)

本目录整合了 Anthropic 在 2024 年 9 月至 2026 年 12 月间发布的 **26 篇核心 Agent 工程全文**：前 20 篇沿用 [@mr_mofun 的奠基选文清单](https://x.com/mr_mofun/status/2133530353814192356) 分组与编号，第 21–26 篇为 2026 年 6–12 月的代际校准与演进文章（涵盖 Harness 松绑、折叠子代理、重思最佳实践、长期记忆与 Dreaming、动态工作流以及无人值守自动化）。点击中文问题即可直达本地全量英文原文。

## 从哪里开始

- **2026 必读校准线（先破除过期教条）**　[21](../../raw/anthropic/21-unhobbling-agent-harnesses.md) → [22](../../raw/anthropic/22-fold-subagents-into-main-loop.md) → [23](../../raw/anthropic/23-rethinking-claude-code-best-practices.md) → [24](../../raw/anthropic/24-components-of-agent-memory.md)　先看哪些 2024–2025 最佳实践已成反模式、何时把子代理折叠回单主循环，再学当代记忆系统与研发治理。
- **原帖推荐入门线**　[01](../../raw/anthropic/01-building-effective-agents.md) → [03](../../raw/anthropic/03-effective-context-engineering-for-ai-agents.md) → [07](../../raw/anthropic/07-code-execution-with-mcp.md)　先判断是否需要 Agent，再决定上下文里放什么，最后看 MCP 如何处理大批数据。
- **做一个能连续开发的原型**　[09](../../raw/anthropic/09-effective-harnesses-for-long-running-agents.md) → [10](../../raw/anthropic/10-harness-design-long-running-apps.md) → [12](../../raw/anthropic/12-demystifying-evals-for-ai-agents.md) → [25](../../raw/anthropic/25-dynamic-workflows-claude-code.md)　先让下一轮能接手，再约定验收条件与动态目标，最后检查多次运行是否可靠。
- **改进知识库检索与记忆**　[04](../../raw/anthropic/04-contextual-retrieval.md) → [05](../../raw/anthropic/05-writing-tools-for-agents.md) → [03](../../raw/anthropic/03-effective-context-engineering-for-ai-agents.md) → [24](../../raw/anthropic/24-components-of-agent-memory.md)　依次排查资料没召回、工具没选对、上下文没用好与跨会话记忆腐烂这四种情况。
- **评估多人并行与无人值守的代价**　[02](../../raw/anthropic/02-multi-agent-research-system.md) → [18](../../raw/anthropic/18-building-c-compiler.md) → [19](../../raw/anthropic/19-migrating-api-to-rust.md) → [20](../../raw/anthropic/20-redesigning-source-control.md) → [26](../../raw/anthropic/26-building-effective-agent-automations.md)　从分工、验证、代码合并一直读到后台无人值守自动化铁律。

## 模式（01–04）

**01　[什么时候值得把决策交给 Agent？](../../raw/anthropic/01-building-effective-agents.md)**

先画出能预先写死的步骤，再看哪些地方需要模型按反馈决定下一步。附录还讨论了工具接口如何减少误操作。

[Building effective agents](https://www.anthropic.com/research/building-effective-agents) · 2024-12-19

**02　[什么时候值得并行派出多个 Agent？](../../raw/anthropic/02-multi-agent-research-system.md)**

研究任务能沿多条独立线索展开。对照文中约为普通聊天 15 倍的 token 用量，判断广度是否值得这笔成本（并结合第 22 篇校准何时应折叠回单主循环）。

[How we built our multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system) · 2025-06-13

**03　[上下文越来越长，该留下什么？](../../raw/anthropic/03-effective-context-engineering-for-ai-agents.md)**

把长期任务拆成当下要用的信息、可按需读取的文件和跨轮次笔记。重点看压缩时怎样保留关键决策。

[Effective context engineering for AI agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) · 2025-09-29

**04　[文档切块后，怎么找回丢失的语境？](../../raw/anthropic/04-contextual-retrieval.md)**

先给片段补上它在全文中的位置与含义，再结合向量、BM25 和重排。文中 5.7% 降至 1.9% 衡量的是前 20 个片段的检索失败率。

[Introducing Contextual Retrieval](https://www.anthropic.com/research/contextual-retrieval) · 2024-09-19

## 工具（05–08）

**05　[怎样让 Agent 选对工具？](../../raw/anthropic/05-writing-tools-for-agents.md)**

从一项真实任务反推接口，检查工具名称、参数和返回值。让 Agent 试用，再从失败轨迹中找歧义。

[Writing effective tools for agents — with agents](https://www.anthropic.com/research/writing-tools-for-agents) · 2025-09-11

**06　[工具库扩大后，怎样控制调用开销？](../../raw/anthropic/06-advanced-tool-use.md)**

按需搜索工具、用程序编排多次调用、用示例说明参数搭配。三种办法各自解决不同的失败原因。

[Introducing advanced tool use on the Claude Developer Platform](https://www.anthropic.com/research/advanced-tool-use) · 2025-11-24

**07　[MCP 的中间结果需要全部交给模型吗？](../../raw/anthropic/07-code-execution-with-mcp.md)**

让代码在执行环境中筛选数据，再交回必要结果。15 万降至 2 千 token 是文中示例，实际收益取决于数据量和调用链。

[Code execution with MCP: Building more efficient agents](https://www.anthropic.com/research/code-execution-with-mcp) · 2025-11-04

**08　[Skill 的说明、脚本和参考资料各放哪里？](../../raw/anthropic/08-equipping-agents-for-the-real-world-with-agent-skills.md)**

启动时加载名称和描述，命中任务再读 SKILL.md，按需读取附属文件。文末讨论如何审查第三方 Skill。

[Equipping agents for the real world with Agent Skills](https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills) · 2025-10-16

## 运行框架（09–12）

**09　[换了上下文窗口，下一轮怎么接手？](../../raw/anthropic/09-effective-harnesses-for-long-running-agents.md)**

初始化时写好功能清单和启动脚本。后续每轮先检查现状，完成一项功能，用端到端测试和 Git 记录交接。

[Effective harnesses for long-running agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) · 2025-11-26

**10　[长时间开发如何定义「做完了」？](../../raw/anthropic/10-harness-design-long-running-apps.md)**

看规划、生成、评估三种角色如何约定验收条件，再看换模型后作者为什么移除了 sprint。可对照两组应用截图和成本表。

[Harness design for long-running application development](https://www.anthropic.com/research/harness-design-long-running-apps) · 2026-03-24

**11　[容器或运行框架崩溃后，怎样恢复任务？](../../raw/anthropic/11-managed-agents.md)**

把会话事件记录放在运行框架之外。再分别看执行环境、模型上下文和持久会话各自能恢复什么。

[Scaling Managed Agents: Decoupling the brain from the hands](https://www.anthropic.com/research/managed-agents) · 2026-04-08

**12　[一次成功和次次成功，怎么分别衡量？](../../raw/anthropic/12-demystifying-evals-for-ai-agents.md)**

pass@k 看多次尝试中至少成功一次，pass^k 看每次都成功。先确定产品承诺，再选代码、模型或人工评分。

[Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) · 2026-01-09

## 安全（13–16）

**13　[为什么文件和网络权限要一起管？](../../raw/anthropic/13-claude-code-sandboxing.md)**

用 Claude Code 的命令执行案例，对照文件读写范围、网络出口与用户批准这三道边界。

[Beyond permission prompts: making Claude Code more secure and autonomous](https://www.anthropic.com/research/claude-code-sandboxing) · 2025-10-20

**14　[哪些操作可以自动批准？](../../raw/anthropic/14-claude-code-auto-mode.md)**

先看为什么 93% 的权限提示都被直接放行，再看两阶段分类器怎样过滤上下文并截断风险动作。

[How we built Claude Code auto mode: a safer way to skip permissions](https://www.anthropic.com/research/claude-code-auto-mode) · 2026-03-25

**15　[怎样防范 Agent 越界操作？](../../raw/anthropic/15-how-we-contain-claude.md)**

对照三种产品的隔离方案，并看作者遇到的提示词注入、本地文件访问与代理边界问题。

[How we contain Claude across products](https://www.anthropic.com/research/how-we-contain-claude) · 2026-05-25

**16　[推理过程怎样同时防窥视和防篡改？](../../raw/anthropic/16-confidential-inference-trusted-vms.md)**

看受信任加载器怎样靠 TPM 证明与密钥释放保护提示词和权重，也注意文章说明的信任前提。

[Confidential Inference via Trusted Virtual Machines](https://www.anthropic.com/research/confidential-inference-trusted-vms) · 2025-06-18

## 规模化（17–20）

**17　[评测涨了几个点，会不会是机器配置造成的？](../../raw/anthropic/17-infrastructure-noise.md)**

作者用容器资源上限对比 Terminal-Bench 2.0，说明机器配置怎样拉开 6 个百分点的分差。

[Quantifying infrastructure noise in agentic coding evals](https://www.anthropic.com/research/infrastructure-noise) · 2026-02-05

**18　[16 个 Agent 并行写大项目，卡点在哪里？](../../raw/anthropic/18-building-c-compiler.md)**

重点看目录锁分工、给 Agent 读的测试输出，以及用 GCC 当对照把大问题拆小的办法。

[Building a C compiler with a team of parallel Claudes](https://www.anthropic.com/research/building-c-compiler) · 2026-02-05

**19　[怎样让 Agent 在高风险迁移中不改坏线上逻辑？](../../raw/anthropic/19-migrating-api-to-rust.md)**

以 Messages API 迁 Rust 为例，看影子流量、三层验证循环和脱敏差异指纹怎样定位边界行为。

[Migrating our Messages API to Rust](https://www.anthropic.com/research/migrating-api-to-rust) · 2026-11-25

**20　[当大量提交来自 Agent，版本控制哪里先吃紧？](../../raw/anthropic/20-redesigning-source-control.md)**

以日合并量十倍增长为背景，看为什么原 Git 流程撑不住，以及新系统 Scion 解决的瓶颈。

[Redesigning source control at Anthropic](https://www.anthropic.com/research/redesigning-source-control) · 2026-10-13

## 2026 年 6–12 月校准与演进（21–26）

**21　[模型变强后，哪些旧 Harness 做法正在反噬上限？](../../raw/anthropic/21-unhobbling-agent-harnesses.md)**

拆解九大过时 Harness 反模式，用「判断 vs 信息」二分测试与消融实验指导定期减负（Claude Code 迁至 Opus 5 / Fable 5 删掉 80%+ 系统提示词后编码评测未见损失）。

[Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/) · 2026-12-08

**22　[什么时候该把一堆子代理折叠回单主循环？](../../raw/anthropic/22-fold-subagents-into-main-loop.md)**

剖析大组织乱拆多 Agent 的传话失真与上下文税，给出四阶段折叠迁移路径，以及真正值得保留 Subagent 的三大硬条件。

[Building agents: When to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) · 2026-10-22

**23　[2026 年底，Claude Code 的最佳实践哪些已经过时？](../../raw/anthropic/23-rethinking-claude-code-best-practices.md)**

系统重审人退出执行循环后的责任迁移，涵盖 `CLAUDE.md` 瘦身、清理绕过分类器的旧 Allow 规则、沙盒与云端线程的约束边界、Stop Hook 与受保护 CI 验收链、自动评审循环治理，以及新会话审、原会话修、规则裁决合并的分级审查。

[Rethinking Claude Code best practices](https://claude.dev/blog/rethinking-claude-code-best-practices/) · 2026-12-16

**24　[跨会话长期记忆怎么建，才能越用越准而不胡编？](../../raw/anthropic/24-components-of-agent-memory.md)**

从 Pokémon 悬崖陷阱、CL-Bench 到 Stainless 35 万文件与 Harvey 法律评测，拆解 Markdown 记忆分层、显著性筛选、异步 Dreaming 纠错与防「博尔赫斯地图」膨胀。

[The components of agent memory](https://www.anthropic.com/research/components-of-agent-memory) · 2026-11-06

**25　[何时让模型编排工作流，何时保留固定步骤？](../../raw/anthropic/25-dynamic-workflows-claude-code.md)**

展示 `/goal` 范式如何让强模型按目标与验收标准动态拼装 Classify-and-Act、独立终验与受控并行门控，把编排权归还模型。

[A harness for every task: dynamic workflows in Claude Code](https://claude.dev/blog/a-harness-for-every-task-dynamic-workflows-in-claude-code/) · 2026-06-02

**26　[把 Agent 放到后台无人值守运行，要怎样防止漏报和重复写入？](../../raw/anthropic/26-building-effective-agent-automations.md)**

聚焦专属低权凭据、持久化水位线、读取失败不静音、外部写幂等去重、草稿先行与静默告警，附参考实现拆解。

[Building effective agent automations](https://claude.dev/blog/building-effective-agent-automations/) · 2026-10-08

---

26 篇均为 Anthropic 官方英文全量原文：第 01–20 篇存于 `raw/anthropic/`（含 102 个图像文件、2 段官方 MP4 与 [校验清单](../../raw/anthropic/manifest-01-20.json)），第 21–26 篇存于 `raw/anthropic/`（含 [校验清单](../../raw/manifest-calibration-28.json)）。
