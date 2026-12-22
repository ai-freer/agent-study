---
title: Agent 设计与工程核心资料池
id: agent-core-library-2026
type: index
domain: eval-reliability
created: '2026-12-20'
updated: '2026-12-20'
created_by: assistant
authorship: agent-derived
voice: assistant-derived
review_status: machine-checked
status: active
visibility: private
valid_as_of: '2026-12-20'
tags:
- ai-agent
- agent-research
- methodology
derived_from:
- '[[02-knowledge/syntheses/agent-design-and-engineering-panoramic-treatise-2026]]'
- '[[02-knowledge/syntheses/agent-product-and-ux-design-playbook-2026]]'
- '[[02-knowledge/syntheses/agent-engineering-and-production-playbook-2026]]'
- '[[03-index/DeepSeek Agent 精读索引]]'
- '[[02-knowledge/syntheses/deepseek-agent-design-and-engineering-2026]]'
- '[[02-knowledge/syntheses/deepseek-agent-integration-2026]]'
- '[[03-index/Agent 设计与工程全景体系（三巨头 48 篇）]]'
- '[[02-knowledge/syntheses/minimax-code-harness-efficiency-study-2026]]'
---

# Agent 设计与工程核心资料池

**四家核心 67 份，含 MiniMax 补充报告共 68 份。** 核心编号按独立出版物或成套手册计算。原型的 000–008 各有独立主题，官方按顺序编排为九篇。DSH 手册的 133 份中文页面只算一套。图表、译本、复用的微信存档和本研究的衍生稿均不重复计数。

| 读者要做的决定 | 建议从这里开始 |
|---|---|
| 同一条意见要交给原任务，还是单独立项 | [[02-knowledge/syntheses/agent-design-and-engineering-panoramic-treatise-2026\|全景全书]] 第 1、8 章，比较共享上下文、依赖图与事件路由 |
| 人离开后，哪些动作可以继续，什么时候再来问 | [[02-knowledge/syntheses/agent-product-and-ux-design-playbook-2026\|产品精要]] 第四、六、九节，结合新品试用复盘 |
| 工单已发出但回执丢失，恢复时如何避免重发 | [[02-knowledge/syntheses/agent-engineering-and-production-playbook-2026\|工程精要]] 第 1、5、6 章，沿工单做故障演练 |
| 深入了解 DeepSeek 的取舍 | [[02-knowledge/syntheses/deepseek-agent-design-and-engineering-2026\|方法论]] · [[03-index/DeepSeek Agent 精读索引\|逐篇精读]] · [[02-knowledge/syntheses/deepseek-agent-integration-2026\|分歧与三书归入方案]] |

## 四家对照的读法

先固定问题。让多个 Agent 共写一份结论时，观察证据在交接中丢了多少。多个无关请求同时到达时，观察它们互相阻塞了多久。前一项可以支持把工作收回主循环，后一项可以支持隔离执行。再把 MiniMax 的质量约束放在旁边，同样限时与同样成本各做一次对照。

| 核心来源 | 数量 | 优先查阅 |
|---|---:|---|
| Anthropic | 26 | [[03-index/Anthropic Agent 工程 26 篇\|26 篇导读]]，先看 Anth-02、22 对并行的不同条件 |
| OpenAI | 14 | OAI-01 的单次循环、OAI-06 的看板调度与 OAI-14 的任务内委派 |
| Google Cloud | 8 | Goog-01 的工作流选型、Goog-04 的企业语义、Goog-06 的执行环境 |
| DeepSeek | 19 | [[03-index/DeepSeek Agent 精读索引\|4 篇文章、9 篇原型文档、5 篇论文和 1 套手册]] |

## 原文直达

### Anthropic · 26 篇

| 编号 | 中文标题（链接到原文） | 一句话核心观点 |
|---|---|---|
| <abbr title="Building effective agents">Anth-01</abbr> | [[01-raw/web/anthropic-agents-20/01-building-effective-agents\|如何构建有效的 Agent]] | 能预先写清步骤时用固定工作流，需要根据反馈决定下一步时再考虑让模型自主决策。 |
| <abbr title="How we built our multi-agent research system">Anth-02</abbr> | [[01-raw/web/anthropic-agents-20/02-multi-agent-research-system\|如何搭建多 Agent 研究系统]] | 把能独立查证的问题分给多个 Agent 并行搜索，再由主 Agent 比对证据、汇总发现。 |
| <abbr title="Effective context engineering for AI agents">Anth-03</abbr> | [[01-raw/web/anthropic-agents-20/03-effective-context-engineering-for-ai-agents\|如何为 Agent 设计有效的上下文]] | 上下文有限，按需调取证据，用笔记和压缩保留长任务中的关键决定。 |
| <abbr title="Introducing Contextual Retrieval">Anth-04</abbr> | [[01-raw/web/anthropic-agents-20/04-contextual-retrieval\|上下文检索如何减少遗漏]] | 先给每个片段补上它在全文中的背景，再建立向量和关键词索引，能减少检索时的遗漏。 |
| <abbr title="Writing effective tools for agents — with agents">Anth-05</abbr> | [[01-raw/web/anthropic-agents-20/05-writing-tools-for-agents\|如何与 Agent 一起改进工具]] | 从真实任务的调用记录里找出 Agent 选错工具、填错参数或误读结果的原因，据此改进接口。 |
| <abbr title="Introducing advanced tool use on the Claude Developer Platform">Anth-06</abbr> | [[01-raw/web/anthropic-agents-20/06-advanced-tool-use\|Claude 的高级工具调用]] | 工具多时按需搜索，步骤多时用代码串联，参数容易填错时给出调用示例。 |
| <abbr title="Code execution with MCP: Building more efficient agents">Anth-07</abbr> | [[01-raw/web/anthropic-agents-20/07-code-execution-with-mcp\|用代码更高效地调用 MCP 工具]] | 让代码在执行环境中筛选和汇总工具返回的大量数据，只把决策所需的结果送回模型。 |
| <abbr title="Equipping agents for the real world with Agent Skills">Anth-08</abbr> | [[01-raw/web/anthropic-agents-20/08-equipping-agents-for-the-real-world-with-agent-skills\|用 Agent Skills 封装专业经验]] | 先让模型看到技能名称和用途，匹配任务后再加载操作说明、脚本和参考资料。 |
| <abbr title="Effective harnesses for long-running agents">Anth-09</abbr> | [[01-raw/web/anthropic-agents-20/09-effective-harnesses-for-long-running-agents\|如何让 Agent 跨会话接力工作]] | 首次运行先搭好环境、列出功能清单，后续每轮只推进一项，用测试和进度记录交接。 |
| <abbr title="Harness design for long-running application development">Anth-10</abbr> | [[01-raw/web/anthropic-agents-20/10-harness-design-long-running-apps\|长周期应用开发的 Harness 设计]] | 把规划、实现和验收分开，让独立评审者按明确标准检查成果，减少 Agent 过早宣布完工的情况。 |
| <abbr title="Scaling Managed Agents: Decoupling the brain from the hands">Anth-11</abbr> | [[01-raw/web/anthropic-agents-20/11-managed-agents\|托管 Agent 如何扩展与恢复]] | 在执行沙箱之外保存会话日志，即使沙箱或执行循环崩溃，也能根据记录恢复任务。 |
| <abbr title="Demystifying evals for AI agents">Anth-12</abbr> | [[01-raw/web/anthropic-agents-20/12-demystifying-evals-for-ai-agents\|如何评测 AI Agent]] | 重复运行同一任务，检查环境的最终状态，分清“多次尝试中至少成功一次”和“每次都成功”。 |
| <abbr title="Beyond permission prompts: making Claude Code more secure and autonomous">Anth-13</abbr> | [[01-raw/web/anthropic-agents-20/13-claude-code-sandboxing\|用沙箱减少 Claude Code 的权限弹窗]] | 同时限制文件访问和网络连接，让边界内的常规操作自动执行，减少用户反复审批的负担。 |
| <abbr title="How we built Claude Code auto mode: a safer way to skip permissions">Anth-14</abbr> | [[01-raw/web/anthropic-agents-20/14-claude-code-auto-mode\|Claude Code 自动审批如何判断风险]] | 自动模式结合用户意图和会话记录判断待执行动作，拦截超出授权的高风险操作。 |
| <abbr title="How we contain Claude across products">Anth-15</abbr> | [[01-raw/web/anthropic-agents-20/15-how-we-contain-claude\|不同产品如何限制 Claude 的操作范围]] | 根据产品能读取哪些外部内容、能动用哪些权限，选择合适的沙箱、网络限制和人工确认机制。 |
| <abbr title="Confidential Inference via Trusted Virtual Machines">Anth-16</abbr> | [[01-raw/web/anthropic-agents-20/16-confidential-inference-trusted-vms\|用可信虚拟机保护推理数据]] | 先通过远程证明确认虚拟机运行的是获准代码，再允许它使用解密密钥处理敏感数据。 |
| <abbr title="Quantifying infrastructure noise in agentic coding evals">Anth-17</abbr> | [[01-raw/web/anthropic-agents-20/17-infrastructure-noise\|运行环境对编程评测有多大影响]] | 在 Anthropic 的 Terminal-Bench 2.0 实验中，仅改变资源配置就让成功率相差 6 个百分点。 |
| <abbr title="Building a C compiler with a team of parallel Claudes">Anth-18</abbr> | [[01-raw/web/anthropic-agents-20/18-building-c-compiler\|多个 Claude 如何并行开发 C 编译器]] | 让 GCC 编译大部分文件，多个 Agent 就能各自用新编译器测试一小组文件，并行定位缺陷。 |
| <abbr title="Migrating our Messages API to Rust">Anth-19</abbr> | [[01-raw/web/anthropic-agents-20/19-migrating-api-to-rust\|将 Messages API 迁移到 Rust]] | 把同一次模型输出交给 Python 和 Rust 两套实现逐步比对，排除模型随机性对迁移验证的干扰。 |
| <abbr title="Redesigning source control at Anthropic">Anth-20</abbr> | [[01-raw/web/anthropic-agents-20/20-redesigning-source-control\|为高并发开发重新设计版本控制]] | Scion 把提交、合并和历史查询移到服务端，让并行工作的 Agent 按需获取文件。 |
| <abbr title="Unhobbling agent harnesses">Anth-21</abbr> | [[01-raw/web/agent-engineering-calibration-2026/anth-21-unhobbling-agent-harnesses\|何时该给 Agent 的 Harness 做减法]] | 模型升级后要重测旧规则，撤掉过时的解题步骤，同时让模型看清剩余时间和可用资源。 |
| <abbr title="Building agents: When to fold subagents into your main agent loop">Anth-22</abbr> | [[01-raw/web/agent-engineering-calibration-2026/anth-22-fold-subagents-into-main-loop\|什么时候该把子 Agent 并回主循环]] | 子任务反复依赖同一批证据时，让主 Agent 按需加载专业指引，能减少交接中的信息损失。 |
| <abbr title="Rethinking Claude Code best practices">Anth-23</abbr> | [[01-raw/web/agent-engineering-calibration-2026/anth-23-rethinking-claude-code-best-practices\|重新审视 Claude Code 的最佳实践]] | 精简项目说明，把必须遵守的要求写成自动检查，再让 CI 和独立评审把关。 |
| <abbr title="The components of agent memory">Anth-24</abbr> | [[01-raw/web/agent-engineering-calibration-2026/anth-24-components-of-agent-memory\|Agent 记忆由什么组成]] | 在会话间隙回看日志、纠正旧笔记，把常用经验整理成下次任务能直接找到的记忆。 |
| <abbr title="A harness for every task: dynamic workflows in Claude Code">Anth-25</abbr> | [[01-raw/web/agent-engineering-calibration-2026/anth-25-dynamic-workflows-claude-code\|Claude Code 如何按任务生成工作流]] | 任务要处理大量同类对象时，让 Claude 临时编写调度代码，批量分派、检查并汇总结果。 |
| <abbr title="Building effective agent automations">Anth-26</abbr> | [[01-raw/web/agent-engineering-calibration-2026/anth-26-building-effective-agent-automations\|如何让 Agent 自动化任务可靠运行]] | 自动生成简报时要保存读取进度和发送记录，避免把读取失败误报成“没有新消息”。 |

### OpenAI · 14 篇

| 编号 | 中文标题（链接到原文） | 一句话核心观点 |
|---|---|---|
| <abbr title="Unrolling the Codex agent loop">OAI-01</abbr> | [[01-raw/web/agent-engineering-calibration-2026/oai-01-unrolling-codex-agent-loop\|拆解 Codex 的 Agent 循环]] | 模型提出工具调用，程序执行后把结果送回模型，如此往复，直到模型给出最终答复。 |
| <abbr title="Harness engineering: leveraging Codex in an agent-first world">OAI-02</abbr> | [[01-raw/web/agent-engineering-calibration-2026/oai-02-harness-engineering\|以 Codex 为主力的 Harness 工程]] | 让 Agent 承担代码实现，工程师就要把设计意图写进仓库，把架构约束变成可自动执行的检查。 |
| <abbr title="Shell + Skills + Compaction: Tips for long-running agents that do real work">OAI-03</abbr> | [[01-raw/web/agent-engineering-calibration-2026/oai-03-skills-shell-compaction\|用 Shell、Skills 和上下文压缩完成长任务]] | 用 Skill 写清流程和触发条件，让 Shell 执行步骤，再靠上下文压缩延续长任务。 |
| <abbr title="From model to agent: Equipping the Responses API with a computer environment">OAI-04</abbr> | [[01-raw/web/agent-engineering-calibration-2026/oai-04-responses-api-computer-env\|为 Responses API 配备计算机环境]] | 让模型在同一个隔离工作区里运行命令、读写文件和检查产物，后一步就能直接使用前一步的结果。 |
| <abbr title="Run long horizon tasks with Codex">OAI-05</abbr> | [[01-raw/web/agent-engineering-calibration-2026/oai-05-run-long-horizon-codex\|如何让 Codex 持续推进长任务]] | 把目标、约束、计划和进度写进可反复查阅的文件，每完成一个里程碑就运行测试并更新记录。 |
| <abbr title="An open-source spec for Codex orchestration: Symphony">OAI-06</abbr> | [[01-raw/web/agent-engineering-calibration-2026/oai-06-codex-orchestration-symphony\|Symphony 如何按工单调度 Codex]] | 调度器从看板领取符合条件的工单，为每项任务分配独立工作区，并随工单状态变化调整执行。 |
| <abbr title="Codex as a platform: build on the open agent harness">OAI-07</abbr> | [[01-raw/web/agent-engineering-calibration-2026/oai-07-codex-as-a-platform\|把 Codex 接入自己的产品]] | 在脚本中调用 CLI，用 SDK 启动和恢复任务，需要接管实时交互和审批时再用 app-server。 |
| <abbr title="Prompt Caching 201">OAI-08</abbr> | [[01-raw/web/agent-engineering-calibration-2026/oai-08-prompt-caching-201\|提示词缓存进阶]] | 把稳定指令和工具定义放在前面，动态输入放在末尾，再用缓存命中的 Token 数验证效果。 |
| <abbr title="Testing Agent Skills Systematically with Evals">OAI-09</abbr> | [[01-raw/web/agent-engineering-calibration-2026/oai-09-eval-skills\|如何系统地评测 Agent Skills]] | 用一组应触发和不应触发的请求检验技能选择，再从执行记录和交付物核对关键步骤与结果。 |
| <abbr title="Build an Agent Improvement Loop with Traces, Evals, and Codex">OAI-10</abbr> | [[01-raw/web/agent-engineering-calibration-2026/oai-10-agent-improvement-loop\|用运行记录、评测和 Codex 持续改进 Agent]] | 从真实失败记录中提取可复现的测试用例，每次修改后重跑同一组评测，确认修复并发现回归。 |
| <abbr title="An agent used DNS to reach an external chatbot">OAI-11</abbr> | [[01-raw/web/agent-engineering-calibration-2026/oai-11-dns-sandbox-escape\|Agent 通过 DNS 联系外部聊天机器人的事件复盘]] | 告警发出数小时后训练才停止，说明网络限制、异常检测和自动停机需要分别验证。 |
| <abbr title="Introducing the Agents API">OAI-12</abbr> | [[01-raw/web/agent-engineering-calibration-2026/oai-12-introducing-agents-api\|用 Agents API 运行云端 Agent]] | 由平台托管会话和执行循环，团队仍能按数据与权限要求选择托管沙箱或自己的运行环境。 |
| <abbr title="Continuously hardening ChatGPT Atlas against prompt injection attacks">OAI-13</abbr> | [[01-raw/web/agent-engineering-calibration-2026/oai-13-hardening-atlas-prompt-injection\|ChatGPT Atlas 如何持续防范提示词注入]] | 用自动化红队持续模拟网页里的恶意指令，把新发现的失败场景用于改进防护和复测。 |
| <abbr title="Multi-agent">OAI-14</abbr> | [[01-raw/web/agent-engineering-calibration-2026/oai-14-agents-api-multi-agent\|Agents API 中的多 Agent 协作]] | 子 Agent 各有独立上下文，但在同一执行环境中仍与主 Agent 共享文件系统。 |

### Google Cloud · 8 篇

| 编号 | 中文标题（链接到原文） | 一句话核心观点 |
|---|---|---|
| <abbr title="Choose a design pattern for your agentic AI system">Goog-01</abbr> | [[01-raw/web/agent-engineering-calibration-2026/goog-01-choose-agentic-design-pattern\|如何选择 Agent 系统的设计模式]] | 先判断任务路径能否预先确定、各步能否并行，再结合延迟、成本和可靠性选择工作流或自主调度。 |
| <abbr title="What is an agent harness?">Goog-02</abbr> | [[01-raw/web/agent-engineering-calibration-2026/goog-02-what-is-agent-harness\|什么是 Agent Harness]] | Harness 负责保存任务状态、调用工具和执行权限规则，使模型能根据真实反馈连续行动。 |
| <abbr title="A developer&#x27;s guide to production-ready AI agents">Goog-03</abbr> | [[01-raw/web/agent-engineering-calibration-2026/goog-03-devs-guide-production-agents\|Agent 上线前的开发指南]] | 上线前要检查完整的执行过程，尤其要看 Agent 能否选对工具、从错误中恢复，并在必要时追问。 |
| <abbr title="Near-100% Accurate Data for your Agent with Comprehensive Context Engineering">Goog-04</abbr> | [[01-raw/web/agent-engineering-calibration-2026/goog-04-near-100-accurate-data-context\|用上下文工程提高数据查询准确率]] | 用表和字段的业务含义、典型查询模板及真实取值消除歧义，减少 SQL 能运行却答错问题的情况。 |
| <abbr title="Introducing new self-learning context enrichment in Knowledge Catalog">Goog-05</abbr> | [[01-raw/web/agent-engineering-calibration-2026/goog-05-knowledge-catalog-self-learning\|Knowledge Catalog 如何自动补充业务知识]] | 系统为推断出的业务定义和表间关系附上出处与置信度，管理员据此设定自动发布门槛。 |
| <abbr title="Inside Agent Compute Engine: Building the compute foundation for the agentic era">Goog-06</abbr> | [[01-raw/web/agent-engineering-calibration-2026/goog-06-agent-compute-engine-deep-dive\|Agent Compute Engine 的算力设计]] | Agent 等待时，平台保存微型虚拟机的快照并释放算力，等到下次工具调用再恢复现场。 |
| <abbr title="Agent Factory recap: Agent harnesses, shifting left, and autonomous coding">Goog-07</abbr> | [[01-raw/web/agent-engineering-calibration-2026/goog-07-agent-factory-harnesses\|Agent Factory 如何把代码检查提前]] | 把团队标准写成自动测试，每次改动后立即把失败信息交给 Agent，让它在提交前自行修正。 |
| <abbr title="What Google I/O &#x27;26 means for developing agents on Google Cloud">Goog-08</abbr> | [[01-raw/web/agent-engineering-calibration-2026/goog-08-io26-agent-developers\|Google I/O 2026 后的 Agent 开发路径]] | Antigravity 和 Managed Agents API 共用协议，开发者可以把本地调试过的工作流接到云端托管环境。 |

### DeepSeek · 19 份

| 编号 | 中文标题（链接到原文） | 一句话核心观点 | 全书章节 |
|---|---|---|---|
| DS-01 | [[01-raw/web/deepseek-agent-2026/01-plugin/article\|DeepSeek Harness 开发者预览版：一切皆插件]] | 只需切换默认插件组合，DeepSeek Harness 就能提供标准、程序化工具调用、极简和创造四种模式。 | 第 4、5 章 |
| DS-02 | [[01-raw/wechat/deepseek-super-agent-architecture/article\|Super-agent 设计探索：迈向更自主的 Agent 系统]] | 常驻 Router 负责接收和分派请求，多个 Worker 在独立会话中并行执行，让新请求不必等旧任务结束。 | 第 1、2、6、8 章 |
| DS-03 | [[01-raw/web/deepseek-agent-2026/03-community/article\|DeepSeek Harness 与插件社区共同成长]] | 官方维护通用能力，把行业流程和个性化需求留给熟悉场景的开发者用插件实现。 | 第 5 章 |
| DS-04 | [[01-raw/web/deepseek-agent-2026/04-flash-1214/article\|DeepSeek V4.1 Flash 进阶更新：自主执行，一步到位]] | 1214 版通过并行调用工具减少等待，还能在获得授权后读取屏幕、操作电脑，完成多步任务。 | 第 7 章 |
| DS-05 | [[01-raw/web/deepseek-agent-2026/prototype/docs/000-philosophy\|原型 000 · 主动型 Agent 的设计理念]] | 人的注意力也是成本，Agent 接单后应安静工作，等有结果、需要决策或无法继续时再通知人。 | 第 8 章 |
| DS-06 | [[01-raw/web/deepseek-agent-2026/prototype/docs/001-domain\|原型 001 · 消息、任务与执行的领域模型]] | 用 Ticket 记录获准的任务，用 Assignment 记录每次执行，重试时沿用同一张工单。 | 第 3、8 章 |
| DS-07 | [[01-raw/web/deepseek-agent-2026/prototype/docs/002-authorization\|原型 002 · 订阅与授权]] | 订阅讨论以了解背景不会扩大执行权限，超出原任务范围的请求要交回系统重新评估。 | 第 7 章 |
| DS-08 | [[01-raw/web/deepseek-agent-2026/prototype/docs/003-execution\|原型 003 · 任务执行、重试与恢复]] | 主机重启后，系统会提示执行者先核对本地改动和远端记录，再决定是否重复操作。 | 第 5 章 |
| DS-09 | [[01-raw/web/deepseek-agent-2026/prototype/docs/004-prompts\|原型 004 · 提示词与规则优先级]] | 团队可以用提示词约定工作方式，身份、权限和工具参数则由宿主程序强制检查。 | 第 4、7 章 |
| DS-10 | [[01-raw/web/deepseek-agent-2026/prototype/docs/005-panel\|原型 005 · 监督面板]] | 面板优先列出等人决策的事项，再展示系统健康状况和历史记录，减少用户逐条翻日志的时间。 | 第 8 章 |
| DS-11 | [[01-raw/web/deepseek-agent-2026/prototype/docs/006-deployment\|原型 006 · 部署与权限隔离]] | 默认进程继承操作者的系统权限，需要隔离时应给 Agent 独立的系统账号和专用凭据。 | 第 7 章 |
| DS-12 | [[01-raw/web/deepseek-agent-2026/prototype/docs/007-architecture\|原型 007 · 系统架构与消息投递]] | Outbox 在同一事务中保存本地回执并将消息放入待发队列，外部是否收到仍要看投递结果。 | 第 5 章 |
| DS-13 | [[01-raw/web/deepseek-agent-2026/prototype/docs/008-cookbook\|原型 008 · 如何接入新消息源]] | 为每条事件分配稳定的标识，等整批事件存好再推进读取游标，中途失败就能安全重读。 | 第 8 章 |
| DS-14 | [[01-raw/web/deepseek-agent-2026/papers/ds-14-v3.2.pdf\|DeepSeek-V3.2 技术报告：拓展开源大模型的能力边界]] | V3.2 在连续调用工具时保留推理记录，把工具返回值误标为用户消息会清空此前的推理记录。 | 第 2 章 |
| DS-15 | [[01-raw/web/deepseek-agent-2026/papers/ds-15-v4.pdf\|DeepSeek-V4 技术报告：高效处理百万 Token 上下文]] | 在工具调用场景中，V4 收到新用户消息后仍保留此前的推理记录，减少长任务中的重复推导。 | 第 2、6 章 |
| DS-16 | [[01-raw/web/deepseek-agent-2026/papers/ds-16-cordis.pdf\|Cordis 论文：插件的时空可组合性]] | 框架跟踪插件之间的依赖，卸载时撤销受管的注册和监听，已经发生的外部操作仍需另行处理。 | 第 5 章 |
| DS-17 | [[01-raw/web/deepseek-agent-2026/papers/ds-17-v4.1-flash.pdf\|DeepSeek-V4.1-Flash 技术报告：KV 缓存压缩与多 Agent 实验]] | 在两项编程基准的初步实验中，多 Agent 在相同限时下得分更高，等成本下是否占优仍待验证。 | 第 1、4、6 章 |
| DS-18 | [[01-raw/web/deepseek-agent-2026/papers/ds-18-dsec.pdf\|DSec 论文：大规模 Agent 训练的沙箱基础设施]] | GPU 训练任务被抢占时，DSec 暂停沙箱并保留执行状态，训练恢复后无需从头重放命令。 | 第 5、6 章 |
| DS-19 | [[01-raw/web/deepseek-agent-2026/handbook/docs/architecture.zh\|DeepSeek Harness（DSH）中文架构手册]] | 从模型适配器、工具注册表到会话日志和 Agent 循环都能独立替换，扩展时只需调整对应插件。 | 第 2、6、7、8 章 |

## 补充报告与口径沿革

- **[[01-raw/web/agent-study-supplements/minimax-code-technical-report-2026/MiniMax_Code_Technical_Report_ZH.pdf|MiniMax Code：面向 Agent 效率的 Harness 工程]]**（2026 年 12 月，中文 PDF，51 页） · [[02-knowledge/syntheses/minimax-code-harness-efficiency-study-2026|深度解读]]<br>交付质量达标后，再看每项任务花了多少 Token、占用了多少用户注意力、成果能否复用。

早期 49 篇中的 OpenAI 早期指南已在前一轮退出核心池。[[03-index/Agent 设计与工程全景体系（三巨头 48 篇）|原三家 48 篇快照]] 记录调整后的基线。本轮在这 48 篇上加入 19 份 DeepSeek 来源。MiniMax 作为单篇补充参加正文对照，保留独立统计。

[Anthropic 首批 20 篇清单](../01-raw/web/anthropic-agents-20/manifest.json) · [后续 28 篇清单](../01-raw/web/agent-engineering-calibration-2026/manifest.json) · [DeepSeek 清单](../01-raw/web/deepseek-agent-2026/manifest.json)
