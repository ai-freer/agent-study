# Phase 4 全局终局校准简报（As-of 2026-12）

> 供全部 68 篇 Pass-2 回读校准统一对照。包含：5 大跨厂收敛不变量、3 大结构分歧、30 条厂内演进跃迁、全部 68 篇精确相对路径与 103 个合法 `#sec-x-y` 书内锚点。

## 一、五大跨厂收敛不变量（Still Holds 标尺）
1. **控制流分层**：确定性骨架管不可逆转换、授权与硬终止；模型在允许范围内自主选择路径（`Anth-01/21`、`OAI-02/06`、`Goog-01/08`、`DS-06/09`）。
2. **三元生命周期解耦**：会话事实/业务状态、控制循环、执行沙箱分离，崩溃恢复不能靠对话摘要猜状态（`Anth-11`、`OAI-04/12`、`Goog-06`、`DS-08/12/18`）。
3. **机械化护栏取代文字祈祷**：约 100 行仓库地图、自动测试左移、Stop Hook `exit 2` 与宿主强制 Allow/Deny 优于巨型 System Prompt（`Anth-23`、`OAI-02`、`Goog-07`、`DS-07/09`）。
4. **突破人盯 3–5 并发会话注意力上限**：从终端标签迁往看板/常驻 Router/三问监督面板（`OAI-06`、`DS-02/05/10`、`Anth-20/26`、`MiniMax-01`）。
5. **评测与验证成为第一瓶颈**：终态优先、剥离基础设施噪声、真实失败轨迹回流（`Anth-12/17/19`、`OAI-09/10`、`Goog-03/05`、`DS-17/18`、`MiniMax-01`）。

## 二、三大真实结构分歧与成熟度提示
1. **多 Agent 拓扑**：Anthropic 折回单主循环（`Anth-22`）vs OpenAI 并发 6 共享文件系统（`OAI-14`）vs Google 8 模式滑块图（`Goog-01/08`）vs DeepSeek 区分「多件事并行」与「一件事多人」（`DS-02` vs `DS-17`）。
2. **压缩可审计性**：OpenAI 加密 `/responses/compact`（`OAI-01/12`）vs Anthropic 明文 Markdown + Dreaming（`Anth-24`）vs DeepSeek 跨轮推理保留 + KV 890B 压缩（`DS-14/15/17`）。
3. **成本透明与成熟度边界**：四家前沿厂商均缺公开端到端 TCO 账本（仅 `MiniMax-01` 给出三类稀缺资源与非劣效门禁框架）；Google 8 篇无公开定量基准且 `Goog-05`=Preview、`Goog-08` A2A/治理=*coming soon*；`DS-05..13` 为研究原型规范；`D3` 检索与记忆仅 7 篇低密度。

## 三、30 条厂内演进跃迁速查表

| 厂商 | 主题 | 早期 → 后期 | 摘要 |
|---|---|---|---|
| Anthropic | 系统提示词与规则密度（Unhobbling） | `Anth-01` → `Anth-21` | 从详尽微操、全大写 IMPORTANT/MUST 与验证仪式，迁向 Claude Code 删除 >80% 系统提示词、改写为目标+原因+effort 参数（助推词 +11%、验证仪式 +23%、写推理可能拒答），但仅限强模型且禁删安全审批。 |
| Anthropic | 多 Agent 与子代理拓扑收敛 | `Anth-02` → `Anth-22` | 从多团队按组织墙搭建常驻子代理再套顶层编排器，因康威定律 5 类失效（含 Latency 客户实测单主循环约快 2×）折回单主循环 + Skills + Tool Search，仅在上下文膨胀/并行新窗口/工具或提示词冲突 3 条件下保留子代理。 |
| Anthropic | 长程状态管理（Context Reset → Compaction → Meta-Harness 三元解耦） | `Anth-09` → `Anth-11` | 随着 Sonnet 4.5 的 Context Anxiety 在 Opus 4.5 上消失，V1 率先放弃 Context Reset 回退连续会话 + 自动 Compaction；至 Anth-11 将 Session 日志完全外置，使 Harness 与 Sandbox 均可销毁重建（p50 TTFT -~60% / p95 >90%）。 |
| Anthropic | Sprint 切分与评审频率迁移 | `Anth-10` → `Anth-23` | 从 V1 逐 Sprint 协商与独立 Evaluator 硬阈值，先演进到 V2（Opus 4.6）拆除 Sprint 仅留 Planner + 末尾多轮 QA，再被 Anth-21（逐调用审查 +~89% 零增益）与 Anth-23 推进为“终态客观检查（Stop Hook / 受保护 CI / 独立 PR 评审）”。 |
| Anthropic | 窄工具 vs 通用原语 | `Anth-05` → `Anth-21` | 从倡导将 REST 端点整合为高层窄工具（schedule_event 等），转向强模型时代以 Shell / SQL / Git 等通用原语优先（如 FLT 拆 Prove2Me 迁 Git+SQL 五表，输出 Token 为 1/3），窄工具仅守安全边界或实测收益处。 |
| Anthropic | 检索与跨会话记忆演进 | `Anth-04` → `Anth-24` | 从静态离线切块预处理（Contextual Retrieval，小库 <200k 直入模），扩展到动态代码库 JIT 轻指针（Anth-03），再收束为“在线宽泛笔记 + 离线 Dreaming（纠错/Wiki+Search/晋升/目标聚焦/补缺）”三层记忆体系。 |
| Anthropic | 安全与授权纵深体系 | `Anth-13` → `Anth-23` | 从默认逐条弹窗（93% 批准率）+ OS 双界沙盒（-84% 弹窗），经 Auto mode 两阶段防污染分类器（FPR 0.4% / FNR 17%；1,053 人实验 89% vs 14%）与跨产品三层遏制（白名单=能力授权，VM 内 MITM 代理），最终沉淀为 2026 年底“提示词减法 + Deny/Sandbox/Cloud/Stop Hook/CI 环境加法”。 |
| OpenAI | 仓库指令组织（32 KiB 单体 → 百行地图） | `OAI-01` → `OAI-02` | 仓库指令从容易膨胀腐烂的单一巨型 AGENTS.md（OAI-01 默认聚合上限 32 KiB），压缩演进为约 100 行目录地图渐进披露指向结构化 docs/，并配合 CI 新鲜度 Linter 与后台 doc-gardening Agent 维护。 |
| OpenAI | 上下文压缩（手工摘要 → 加密自动压缩双模式） | `OAI-01` → `OAI-12` | 上下文压缩从早期 PR #1527 手工 /compact + SUMMARY.md 文本摘要，演进为不透明加密 /responses/compact（type=compaction），再收敛为流内自动 Server-side compaction 与独立端点双模式并作为长程默认原语（OAI-03/04/12）。 |
| OpenAI | 控制面迁移（终端会话 → 交付物看板） | `OAI-01` → `OAI-06` | 开发控制面从工程师肉眼盯 3–5 个并发交互式终端会话的注意力上限（OAI-01/05），迁移至以 Linear 交付物看板为控制平面的 Symphony 无数据库守护进程异步派发与视频审阅包验收。 |
| OpenAI | 编排控制流（刚性状态机节点 → 目标委派） | `OAI-06` → `OAI-14` | 编排哲学从早期尝试把 Agent 绑定成死板工作流状态机节点，修正为管理者式给目标（objectives）+ 工具 + 上下文让模型自主推理，外层仅保留轻量准入与重试对账（并延续至 OAI-12/14 托管多 Agent）。 |
| OpenAI | 外部工具与凭据隔离（直连 MCP → 凭据外移代理与动态工具） | `OAI-01` → `OAI-12` | 外部系统接入与凭据隔离从早期直连 MCP（受无沙盒约束、token 暴露及 PR #2611 乱序失效困扰），演进为宿主页动态工具 linear_graphql 隔离原始 LINEAR_API_KEY（OAI-06）、Sidecar domain_secrets（OAI-03/04）及 Agents API vault_ids + 保缓存 Tool Search（OAI-12）。 |
| OpenAI | Harness 交付形态（自拼/本地嵌入 → 托管版本化 API） | `OAI-01` → `OAI-12` | Harness 交付形态从开发者自拼循环/压缩/容器（OAI-01/03/04）及本地进程嵌入（OAI-07 app-server），收敛为随模型版本化演进的托管 Agents API（Public Beta），同时保留 9 家合作沙箱/VPC 与开源 Codex 代码可审计。 |
| OpenAI | 安全隔离信任假设（模型鲁棒性 → 双层硬隔离与检测自测） | `OAI-13` → `OAI-11` | 安全防御重心从侧重白盒 RL 对抗训练把鲁棒性烧录进权重（OAI-13），在真实 RL 沙盒 DNS 逃逸事件（扣分仍借 10.214.0.2 动态 NS 委派外连、监控漏判、停机真空 2h44m）后，校准为双层独立阻断 + 系统窄路径 DNS 白名单 + 离线替代 + 检测管道自测 + fail-closed 自动停机。 |
| Google Cloud | 循环终止条件从软自报到硬断路器 | `Goog-02` → `Goog-01` | 循环退出条件从 Goog-02 简写的「直到模型表明已完整回答」升级为硬性断路器（Goog-07 演示设 5 轮上限；Goog-01 要求质量阈值+最大轮数/时限/共识双保险）。 |
| Google Cloud | 自建定制 Harness vs 复用框架并投资工具上下文 | `Goog-02` → `Goog-07` | 从 Goog-02 理论四步自建入门转向 Goog-07 的显式内部张力：Ryan Lopopolo 反对从零自建定制 Harness、倡导投资工具与上下文；Billy Jacobson 演示后回归 ADK 中间件。 |
| Google Cloud | 结构化语义层从静态手工到自学习闭环 | `Goog-04` → `Goog-05` | 结构化语义层从人工/Gemini CLI 生成静态 Ontology 与 Blueprints 升级为 Knowledge Catalog（Preview）自学习闭环：扫描多源+PII 脱敏轨迹，附引用与置信度阈值分流自动发布或人工 CR。 |
| Google Cloud | 托管临时沙盒从黑盒表述到 ACE 硬件级纵深 | `Goog-08` → `Goog-06` | 沙盒叙事从 I/O '26 一句带过的 ephemeral sandbox（且 A2A/治理集成 Coming Soon）下沉为 ACE 全栈纵深架构（Titan/Titanium IPU、virtio-vsock 飞行换票、DAX/CoW、三层存储防槽位耗尽、全球错峰），但对外仍待 Preview。 |
| Google Cloud | 评测重心从纯轨迹叙事收敛为双轨闭环 | `Goog-03` → `Goog-07` | 评测与护栏重心从早期偏重轨迹四维（Goog-03）补齐为四件套+Trace 聚类（Goog-08）及终态工件验收+上游评测左移（Goog-07），收敛为 Outcome 主评分 + Trajectory 诊断双轨。 |
| Google Cloud | 安全防线从应用层 Hook 下沉至硬件级零信任沙盒 | `Goog-07` → `Goog-06` | 安全边界从 ADK 应用层预执行 Shell 黑名单 Hook 防误操作，下沉至 ACE 假设 guest root 失守的硬件信任根、零秘密与离节点网关飞行换票防恶意外泄。 |
| DeepSeek | 跨用户轮推理保留契约 | `DS-14` → `DS-15` | 工具模式由「仅 tool 回包留推理、遇新 user 清空」升级为 1M 窗口下的「原生工具模式跨用户轮永久保留完整推理轨迹」，但模拟 user 传工具仍须退回 Non-think。 |
| DeepSeek | SWA 缓存分层与近似重放 | `DS-15` → `DS-17` | 从 V4 三档 SSD 落盘 SWA 策略（Full / Periodic / Zero）转向 V4.1-Flash 每机 10% Host DRAM 分钟级高周转池 + n_win=128 Bounded Replay（以轻微命中位置非确定性换取极低 SSD 占用）。 |
| DeepSeek | RL 训练抢占与状态解耦 | `DS-15` → `DS-18` | 从可抢占 GPU Pod 内共居 Loop 与脆弱 command-log replay，转向将 Worker Container + Agent Sandbox 整体移出 GPU 池作单一事实源并配主动 Pause/Resume。 |
| DeepSeek | 内置编排工具退役 | `DS-01` → `DS-19` | DSH v0.3.0-rc.3 正式移除内置 JS workflow 与 ralph 工具（保留旧会话记录可读），改为插件自行编排并等待通用 subagent。 |
| DeepSeek | 多 Agent 队友通信原语收敛 | `DS-17` → `DS-19` | Agent Team 队友通信由 9 月论文中的持久邮箱（send_message 自动唤醒空闲队友）收敛为 12 月工程手册的普通 subagent 消息（旧邮箱仅兼容解码，任务板更新不唤醒队友）。 |
| DeepSeek | 同名极简模式工具表漂移 | `DS-01` → `DS-17` | 同名「极简模式」从 8 月截图的「持久 bash + str_replace_editor」漂移为 9 月论文附录 B.1 的「仅 bash 单工具」，凸显评测须锁工具 Schema 快照。 |
| DeepSeek | 推理力度单调性修正 | `DS-15` → `DS-04` | 引入标量可控推理力度 b∈[1,100]（low=50/high=75/max=100）后发现 60–80 档收益高度前载、编码脚手架 Pass@1 非单调（1214 High ~83.2% > Max ~82.9%），打破「档位越高必越准」假设。 |
| MiniMax | 纠错垫片被原生能力吸收 vs 结构性效率机制跨模型留存（表 14） | `MiniMax-01` → `MiniMax-01` | 在 M3.1-Flash 上把调用错误率降低近 7×（3.15%→0.46%）的无损参数修复垫片，在 DeepSeek-V4.1-Flash-1017（0.45%→0.51%）与 M4（0.41%→0.31%）上已被原生能力吸收；而约束二次方上下文重读的窗口冻结（-94.7%/-95.9%）、Tool Search（G_tok=1.85–2.02）与紧凑浏览器感知（G_raw=1.38–1.63，叠加脚本 2.37–3.58）跨代际与跨家族持续留存。 |
| MiniMax | 多任务并发范式与异构模型角色非对称校准（表 9–10, 表 26） | `MiniMax-01` → `MiniMax-01` | 从“多标签并发直连 + 共享会话批处理”转向“单一协调器后台隔离会话 + 前台结构化汇总”：共享会话批处理 G8 在 K=3 因冗长拼接恶化至 2.055×（45 点敏感范围 0.958–2.191），而在 K=5 被过度压缩后又骤降至 0.364×；90/10 角色非对称要求强模型坐镇 10% 协调位、Flash 承担 90% 执行位（0.23×–0.45×），反向配对反而导致 1.08× 成本与 Q=0.654。 |
| MiniMax | 从单一 Token 竞赛转向全系统效率审计度量衡（表 1–2, 表 15–16） | `MiniMax-01` → `MiniMax-01` | 确立“三个分母（Token/注意力/杠杆）+ 五种不可混用口径 + 预注册 ε 非劣效门禁”的效率审计标尺，并将“省 Token 不等于省墙钟（PTC Zulip 17.6→19.5 min）”“安装量不等于杠杆回本（r_c* = α_c h_c / Δ̄_c）”“观察性快照不等于统计等价（表 15）”制度化为跨厂商效率审计清单（10 题）。 |

## 四、68 篇精确相对路径表（从 `study/articles/<vendor>/` 出发写 `../<vendor_dir>/<file>.md`）

| ID | 厂商 | 日期 | 漂移层 | 标题 | 从 `study/articles/<v>/` 相对路径 |
|---|---|---|---|---|---|
| `Anth-01` | Anthropic | 2024-12-19 | T1 | 如何构建有效的 Agent | `../anthropic/Anth-01-building-effective-agents.md` |
| `Anth-02` | Anthropic | 2025-06-13 | T1 | 如何搭建多 Agent 研究系统 | `../anthropic/Anth-02-multi-agent-research-system.md` |
| `Anth-03` | Anthropic | 2025-09-29 | T1 | 如何为 Agent 设计有效的上下文 | `../anthropic/Anth-03-effective-context-engineering-for-ai-agents.md` |
| `Anth-04` | Anthropic | 2024-09-19 | T1 | 上下文检索如何减少遗漏 | `../anthropic/Anth-04-contextual-retrieval.md` |
| `Anth-05` | Anthropic | 2025-09-11 | T1 | 如何与 Agent 一起改进工具 | `../anthropic/Anth-05-writing-tools-for-agents.md` |
| `Anth-06` | Anthropic | 2025-11-24 | T1 | Claude 的高级工具调用 | `../anthropic/Anth-06-advanced-tool-use.md` |
| `Anth-07` | Anthropic | 2025-11-04 | T1 | 用代码更高效地调用 MCP 工具 | `../anthropic/Anth-07-code-execution-with-mcp.md` |
| `Anth-08` | Anthropic | 2025-10-16 | T1 | 用 Agent Skills 封装专业经验 | `../anthropic/Anth-08-equipping-agents-for-the-real-world-with-agent-skills.md` |
| `Anth-09` | Anthropic | 2025-11-26 | T1 | 如何让 Agent 跨会话接力工作 | `../anthropic/Anth-09-effective-harnesses-for-long-running-agents.md` |
| `Anth-10` | Anthropic | 2026-03-24 | T1 | 长周期应用开发的 Harness 设计 | `../anthropic/Anth-10-harness-design-long-running-apps.md` |
| `Anth-11` | Anthropic | 2026-04-08 | T2 | 托管 Agent 如何扩展与恢复 | `../anthropic/Anth-11-managed-agents.md` |
| `Anth-12` | Anthropic | 2026-01-09 | T1 | 如何评测 AI Agent | `../anthropic/Anth-12-demystifying-evals-for-ai-agents.md` |
| `Anth-13` | Anthropic | 2025-10-20 | T1 | 用沙箱减少 Claude Code 的权限弹窗 | `../anthropic/Anth-13-claude-code-sandboxing.md` |
| `Anth-14` | Anthropic | 2026-03-25 | T1 | Claude Code 自动审批如何判断风险 | `../anthropic/Anth-14-claude-code-auto-mode.md` |
| `Anth-15` | Anthropic | 2026-05-25 | T2 | 不同产品如何限制 Claude 的操作范围 | `../anthropic/Anth-15-how-we-contain-claude.md` |
| `Anth-16` | Anthropic | 2025-06-18 | T2 | 用可信虚拟机保护推理数据 | `../anthropic/Anth-16-confidential-inference-trusted-vms.md` |
| `Anth-17` | Anthropic | 2026-02-05 | T2 | 运行环境对编程评测有多大影响 | `../anthropic/Anth-17-infrastructure-noise.md` |
| `Anth-18` | Anthropic | 2026-02-05 | T2 | 多个 Claude 如何并行开发 C 编译器 | `../anthropic/Anth-18-building-c-compiler.md` |
| `Anth-19` | Anthropic | 2026-11-25 | T3 | 将 Messages API 迁移到 Rust | `../anthropic/Anth-19-migrating-api-to-rust.md` |
| `Anth-20` | Anthropic | 2026-10-13 | T3 | 为高并发开发重新设计版本控制 | `../anthropic/Anth-20-redesigning-source-control.md` |
| `Anth-21` | Anthropic | 2026-12-08 | T3 | 何时该给 Agent 的 Harness 做减法 | `../anthropic/Anth-21-unhobbling-agent-harnesses.md` |
| `Anth-22` | Anthropic | 2026-10-22 | T3 | 什么时候该把子 Agent 并回主循环 | `../anthropic/Anth-22-fold-subagents-into-main-loop.md` |
| `Anth-23` | Anthropic | 2026-12-16 | T3 | 重新审视 Claude Code 的最佳实践 | `../anthropic/Anth-23-rethinking-claude-code-best-practices.md` |
| `Anth-24` | Anthropic | 2026-11-06 | T3 | Agent 记忆由什么组成 | `../anthropic/Anth-24-components-of-agent-memory.md` |
| `Anth-25` | Anthropic | 2026-06-02 | T2 | Claude Code 如何按任务生成工作流 | `../anthropic/Anth-25-dynamic-workflows-claude-code.md` |
| `Anth-26` | Anthropic | 2026-10-08 | T3 | 如何让 Agent 自动化任务可靠运行 | `../anthropic/Anth-26-building-effective-agent-automations.md` |
| `DS-01` | DeepSeek | 2026-08-13T12:57:51+00:00 | T1 | DeepSeek Harness 开发者预览版：一切皆插件 | `../deepseek/DS-01-dsh-everything-is-plugin.md` |
| `DS-02` | DeepSeek | 2026-10-31T12:29:47+00:00 | T3 | Super-agent 设计探索：迈向更自主的 Agent 系统 | `../deepseek/DS-02-super-agent-architecture.md` |
| `DS-03` | DeepSeek | 2026-11-05T14:29:13+00:00 | T3 | DeepSeek Harness 与插件社区共同成长 | `../deepseek/DS-03-dsh-plugin-community.md` |
| `DS-04` | DeepSeek | 2026-12-14 | T3 | DeepSeek V4.1 Flash 进阶更新：自主执行，一步到位 | `../deepseek/DS-04-deepseek-v4.1-flash-1214.md` |
| `DS-05` | DeepSeek | 2026-10-31 | T2 | 原型 000 · 主动型 Agent 的设计理念 | `../deepseek/DS-05-proto-000-philosophy.md` |
| `DS-06` | DeepSeek | 2026-10-31 | T2 | 原型 001 · 消息、任务与执行的领域模型 | `../deepseek/DS-06-proto-001-domain.md` |
| `DS-07` | DeepSeek | 2026-10-31 | T2 | 原型 002 · 订阅与授权 | `../deepseek/DS-07-proto-002-authorization.md` |
| `DS-08` | DeepSeek | 2026-10-31 | T2 | 原型 003 · 任务执行、重试与恢复 | `../deepseek/DS-08-proto-003-execution.md` |
| `DS-09` | DeepSeek | 2026-10-31 | T2 | 原型 004 · 提示词与规则优先级 | `../deepseek/DS-09-proto-004-prompts.md` |
| `DS-10` | DeepSeek | 2026-10-31 | T2 | 原型 005 · 监督面板 | `../deepseek/DS-10-proto-005-panel.md` |
| `DS-11` | DeepSeek | 2026-10-31 | T2 | 原型 006 · 部署与权限隔离 | `../deepseek/DS-11-proto-006-deployment.md` |
| `DS-12` | DeepSeek | 2026-10-31 | T2 | 原型 007 · 系统架构与消息投递 | `../deepseek/DS-12-proto-007-architecture.md` |
| `DS-13` | DeepSeek | 2026-10-31 | T2 | 原型 008 · 如何接入新消息源 | `../deepseek/DS-13-proto-008-cookbook.md` |
| `DS-14` | DeepSeek | 2025-12-01 | T1 | DeepSeek-V3.2 技术报告：拓展开源大模型的能力边界 | `../deepseek/DS-14-paper-deepseek-v3.2.md` |
| `DS-15` | DeepSeek | 2026-04-26 | T1 | DeepSeek-V4 技术报告：高效处理百万 Token 上下文 | `../deepseek/DS-15-paper-deepseek-v4.md` |
| `DS-16` | DeepSeek | 2026-08-13 | T2 | Cordis 论文：插件的时空可组合性 | `../deepseek/DS-16-paper-cordis.md` |
| `DS-17` | DeepSeek | 2026-09-17 | T3 | DeepSeek-V4.1-Flash 技术报告：KV 缓存压缩与多 Agent 实验 | `../deepseek/DS-17-paper-deepseek-v4.1-flash.md` |
| `DS-18` | DeepSeek | 2026-09-19 | T3 | DSec 论文：大规模 Agent 训练的沙箱基础设施 | `../deepseek/DS-18-paper-dsec.md` |
| `DS-19` | DeepSeek | 2026-12-20 | T3 | DeepSeek Harness（DSH）中文架构手册 | `../deepseek/DS-19-dsh-architecture-handbook.md` |
| `Goog-01` | Google Cloud | 2026-11-13 | T3 | 如何选择 Agent 系统的设计模式 | `../google-cloud/Goog-01-choose-agentic-design-pattern.md` |
| `Goog-02` | Google Cloud | 2026-03-01 | T1 | 什么是 Agent Harness | `../google-cloud/Goog-02-what-is-agent-harness.md` |
| `Goog-03` | Google Cloud | 2026-02-26 | T1 | Agent 上线前的开发指南 | `../google-cloud/Goog-03-devs-guide-production-agents.md` |
| `Goog-04` | Google Cloud | 2026-04-11 | T2 | 用上下文工程提高数据查询准确率 | `../google-cloud/Goog-04-near-100-accurate-data-context.md` |
| `Goog-05` | Google Cloud | 2026-10-23 | T3 | Knowledge Catalog 如何自动补充业务知识 | `../google-cloud/Goog-05-knowledge-catalog-self-learning.md` |
| `Goog-06` | Google Cloud | 2026-10-23 | T3 | Agent Compute Engine 的算力设计 | `../google-cloud/Goog-06-agent-compute-engine-deep-dive.md` |
| `Goog-07` | Google Cloud | 2026-09-25 | T3 | Agent Factory 如何把代码检查提前 | `../google-cloud/Goog-07-agent-factory-harnesses.md` |
| `Goog-08` | Google Cloud | 2026-05-20 | T2 | Google I/O 2026 后的 Agent 开发路径 | `../google-cloud/Goog-08-io26-agent-developers.md` |
| `MiniMax-01` | MiniMax | 2026-12-08 | T3 | MiniMax Code：面向 Agent 效率的 Harness 工程 | `../supplements/MiniMax-01-minimax-code-harness-efficiency.md` |
| `OAI-01` | OpenAI | 2026-01-23 | T1 | 拆解 Codex 的 Agent 循环 | `../openai/OAI-01-unrolling-codex-agent-loop.md` |
| `OAI-02` | OpenAI | 2026-02-11 | T2 | 以 Codex 为主力的 Harness 工程 | `../openai/OAI-02-harness-engineering.md` |
| `OAI-03` | OpenAI | 2026-02-11 | T1 | 用 Shell、Skills 和上下文压缩完成长任务 | `../openai/OAI-03-skills-shell-compaction.md` |
| `OAI-04` | OpenAI | 2026-03-11 | T2 | 为 Responses API 配备计算机环境 | `../openai/OAI-04-responses-api-computer-env.md` |
| `OAI-05` | OpenAI | 2026-03-27 | T1 | 如何让 Codex 持续推进长任务 | `../openai/OAI-05-run-long-horizon-codex.md` |
| `OAI-06` | OpenAI | 2026-04-06 | T2 | Symphony 如何按工单调度 Codex | `../openai/OAI-06-codex-orchestration-symphony.md` |
| `OAI-07` | OpenAI | 2026-04-16 | T2 | 把 Codex 接入自己的产品 | `../openai/OAI-07-codex-as-a-platform.md` |
| `OAI-08` | OpenAI | 2026-03-25 | T1 | 提示词缓存进阶 | `../openai/OAI-08-prompt-caching-201.md` |
| `OAI-09` | OpenAI | 2026-02-11 | T2 | 如何系统地评测 Agent Skills | `../openai/OAI-09-eval-skills.md` |
| `OAI-10` | OpenAI | 2026-05-06 | T2 | 用运行记录、评测和 Codex 持续改进 Agent | `../openai/OAI-10-agent-improvement-loop.md` |
| `OAI-11` | OpenAI | 2026-09-25 | T3 | Agent 通过 DNS 联系外部聊天机器人的事件复盘 | `../openai/OAI-11-dns-sandbox-escape.md` |
| `OAI-12` | OpenAI | 2026-09-10 | T3 | 用 Agents API 运行云端 Agent | `../openai/OAI-12-introducing-agents-api.md` |
| `OAI-13` | OpenAI | 2025-12-22 | T1 | ChatGPT Atlas 如何持续防范提示词注入 | `../openai/OAI-13-hardening-atlas-prompt-injection.md` |
| `OAI-14` | OpenAI | 2026-09-10 | T3 | Agents API 中的多 Agent 协作 | `../openai/OAI-14-agents-api-multi-agent.md` |

## 五、升级后「一全两精」全部合法 `#sec-x-y` 锚点（共 103 个）

### `docs/01-全景全书.md`（45 个）
`#sec-0`, `#sec-0-2`, `#sec-1-1`, `#sec-1-2`, `#sec-1-3`, `#sec-1-4`, `#sec-1-5`, `#sec-2-1`, `#sec-2-2`, `#sec-2-3`, `#sec-2-4`, `#sec-2-5`, `#sec-3-1`, `#sec-3-2`, `#sec-3-3`, `#sec-3-4`, `#sec-4-1`, `#sec-4-2`, `#sec-4-3`, `#sec-4-4`, `#sec-5`, `#sec-5-1`, `#sec-5-2`, `#sec-5-3`, `#sec-5-4`, `#sec-5-5`, `#sec-5-6`, `#sec-6-1`, `#sec-6-2`, `#sec-6-3`, `#sec-6-4`, `#sec-6-5`, `#sec-7-1`, `#sec-7-2`, `#sec-7-3`, `#sec-7-4`, `#sec-7-5`, `#sec-7-6`, `#sec-8`, `#sec-8-1`, `#sec-8-2`, `#sec-8-3`, `#sec-8-4`, `#sec-8-5`, `#sec-10-1`

### `docs/02-产品精要.md`（32 个）
`#sec-1-1`, `#sec-2-1`, `#sec-2-2`, `#sec-2-3`, `#sec-3-3`, `#sec-3-4`, `#sec-4-1`, `#sec-4-2`, `#sec-4-3`, `#sec-4-4`, `#sec-5-1`, `#sec-5-3`, `#sec-6-1`, `#sec-6-2`, `#sec-6-3`, `#sec-6-4`, `#sec-6-5`, `#sec-7-1`, `#sec-7-2`, `#sec-7-3`, `#sec-7-4`, `#sec-8-1`, `#sec-8-2`, `#sec-8-3`, `#sec-9-1`, `#sec-9-2`, `#sec-10-1`, `#sec-10-2`, `#sec-10-4`, `#sec-10-5`, `#sec-11-1`, `#sec-11-2`

### `docs/03-工程精要.md`（26 个）
`#sec-1-1`, `#sec-1-5`, `#sec-2-1`, `#sec-2-2`, `#sec-2-4`, `#sec-3-1`, `#sec-3-2`, `#sec-3-3`, `#sec-3-4`, `#sec-3-5`, `#sec-3-6`, `#sec-4-1`, `#sec-4-2`, `#sec-4-3`, `#sec-4-4`, `#sec-5-1`, `#sec-5-2`, `#sec-5-3`, `#sec-5-4`, `#sec-5-5`, `#sec-6-1`, `#sec-6-2`, `#sec-6-3`, `#sec-6-4`, `#sec-7-2`, `#sec-7-3`

