# 01-全景全书 升级工作单（Phase 3 Wiki 原地叠加）

- 权威 Wiki 路径：`/Users/danielpan/Library/Mobile Documents/iCloud~md~obsidian/Documents/Wiki/02-knowledge/syntheses/agent-design-and-engineering-panoramic-treatise-2026.md`
- 当前总行数：**1226** ｜ 总字节：**194,120 B**
- 匹配 **A 类纠偏：`47` 条** ｜ 匹配 **B 类重大补全：`40` 条**

## 一、当前标题与行号地图（禁止删除/重编号任何 `##` 或 `###`！）

- L103: `# Agent 设计与工程实践全景全书（2024–2026 跨厂商校准版）`
- L112: `## 导言：为什么需要一场跨厂商与跨代际的「全景校准」`
- L120: `### 0.1 从一次中断读懂整本书`
- L138: `### 0.2 模型升级后，哪些做法值得重测`
- L155: `### 0.3 四家方法对照，先看它们各自想解决什么问题`
- L172: `## 第一章：核心定义与编排模式谱系——从增强型 LLM 到动态工作流与单主循环回归`
- L174: `### 1.1 精确界定：非 Agent、Workflow 与 Autonomous Agent`
- L196: `### 1.2 确定性编排与多 Agent 设计模式全景图谱`
- L212: `### 1.3 哪些依赖可以让模型在运行时决定`
- L223: `### 1.4 架构复核：何时把 Subagents 折叠回单主循环`
- L227: `#### 为什么按组织架构拆多 Agent 容易失效（四类常见问题）`
- L234: `#### 2026 折中方案：单主循环 + 渐进式披露（Single Main Loop + Progressive Disclosure）`
- L243: `#### 四阶段平滑折叠路径（已有臃肿多 Agent 系统如何瘦身）`
- L249: `#### 适合保留多 Agent / Subagent 的三类条件与工程约束`
- L262: `#### 分工以后，最强的模型放在哪里`
- L282: `### 1.5 研究项目一 · 先画依赖关系，再决定有几个执行者`
- L302: `## 第二章：Agent 循环底层机制、上下文工程与 Prompt Caching 经济学`
- L306: `### 2.1 拆解 Agent Loop 的物理本质与 $O(N^2)$ 成本陷阱`
- L316: `### 2.2 Prompt Caching 201：把提示词结构当作可测量的性能因素`
- L340: `### 2.3 上下文工程核心规律：Attention Budget、Context Rot 与 Goldilocks Zone`
- L344: `#### 为什么大窗口不等于可以随便塞（Context Rot）`
- L347: `#### System Prompt 的恰当高度（The Goldilocks Zone）`
- L357: `### 2.4 长程任务的上下文治理与「缓存 vs 动态裁剪」的平衡术`
- L368: `#### 规则变了，写入哪里？窗口满了，能删什么？`
- L383: `### 2.5 研究项目二 · 下一个窗口究竟要带走什么`
- L409: `## 第三章：检索、企业数据语义层与跨会话长期记忆系统`
- L413: `### 3.1 非结构化知识库检索阶梯：直接入模 vs Contextual Retrieval vs Just-in-Time`
- L415: `#### 第一判断门：什么时候根本不需要 RAG？`
- L418: `#### 静态大文档库的常见选择：Contextual Retrieval（上下文检索）`
- L427: `#### 动态环境与代码库的常见选择：Just-in-Time 与 Hybrid 混合探索`
- L432: `### 3.2 企业结构化数据的「近 100% 准确率」上下文工程`
- L444: `### 3.3 跨会话长期记忆系统的完整架构与「梦境整合（Dreaming）」`
- L448: `#### 组件一：朴素但极强的存储原语——Markdown Memory Notes 与分层索引`
- L455: `#### 组件二：模型代际跃迁下的「显著性判断（Salience Judgment）」`
- L461: `#### 组件三：Dreaming（异步离线「梦境整合」）的三类观察`
- L474: `#### 记忆不仅要能存，还要支持改口与作用域隔离`
- L481: `### 3.4 研究项目三 · 一篇原文可以支持两条方向相反的建议`
- L503: `## 第四章：工具接口（ACI）、规模化编排（MCP / PTC）与 Agent Skills 工程`
- L507: `### 4.1 工具设计的第一性原理：ACI 五准则与 2026「通用原语 vs 窄工具」校准`
- L509: `#### 传统 API 为什么直接暴露给 Agent 会惨败`
- L515: `#### ACI（Agent-Computer Interface）五项核心设计准则（05）`
- L522: `#### 什么时候给模型一套通用工具，什么时候保留专用入口`
- L528: `### 4.2 突破百级工具瓶颈：高级工具调用三板斧与 Code Execution with MCP`
- L532: `#### 路径 A：平台级高级工具调用三原语（06）`
- L539: `#### 路径 B：Code Execution with MCP（把 MCP 映射为代码文件树）（07）`
- L548: `### 4.3 Agent Skills 工程：三层渐进式披露、路由描述与系统化评测`
- L552: `#### 三层渐进式披露（Progressive Disclosure）架构（08）`
- L559: `#### OpenAI 与 Anthropic 的 Skill 工程实战细则（OAI-03/09 + Anth-08/23）`
- L566: `#### 一个插件被很多人装过，值得一直维护吗？`
- L572: `### 4.4 研究项目四 · 文件齐了，为什么读者还是没法用`
- L592: `## 第五章：长程运行框架（Harness）、元框架解耦与 Unhobbling 定期瘦身`
- L596: `### 5.1 跨上下文窗口的持久接力协议：为什么朴素长跑容易中断`
- L604: `#### Anthropic 双阶段接力协议（09）与 OpenAI 三文件持久化模式（OAI-05）`
- L611: `### 5.2 角色分离与主观质量可评分化：Planner / Generator / Evaluator 架构`
- L617: `#### 把主观好坏变成可执行工程标准`
- L620: `#### 三角色全栈协作与 Sprint Contract（冲刺契约）`
- L625: `### 5.3 元框架解耦（Meta-Harness）：大脑、双手与会话三元分离`
- L629: `#### Anthropic Managed Agents 的三元虚拟化接口（11）`
- L638: `#### 进程重启后，哪件工作应该继续？`
- L654: `### 5.4 Harness Engineering：仓库可读性、机械化护栏与「AI 垃圾清理」`
- L664: `### 5.5 模型升级时的检查：Unhobbling（给 Harness 松绑与定期修剪）`
- L678: `#### 人退出执行循环后，责任由谁承接（Anth-23）`
- L692: `#### 换模型以后，哪些补丁还值得保留`
- L703: `### 5.6 研究项目五 · 同一份进度记录，怎样同时服务人和下一次执行`
- L727: `## 第六章：评测体系、基础设施噪声校准与自动化自进化飞轮`
- L731: `### 6.1 Agent 评测解剖学：概念、三类 Grader 与概率指标`
- L735: `#### 核心术语辨析`
- L739: `#### 三类评分器（Graders）的合理组合`
- L748: `#### 套件分类与核心概率指标：`pass@k` vs `pass^k``
- L755: `### 6.2 从早期样本到长期维护的评测流程（Anth-12）`
- L768: `### 6.3 怎样区分模型差异和环境差异`
- L781: `#### 同一模型、不同框架，怎样比较交付成本`
- L791: `### 6.4 工业级验证闭环：Oracle 差分、三层嵌套环与自动化改进飞轮`
- L795: `#### 范式一：Anthropic「生产 Oracle + 三层嵌套验证闭环」（19）`
- L802: `#### 范式二：OpenAI「Trace → Feedback → Eval → HALO → Codex PR」自进化飞轮（OAI-10）`
- L811: `#### 同样叫提升，三个实验分别在量什么`
- L825: `### 6.5 研究项目六 · 一张通过率很高的表，怎样仍然放过真正的问题`
- L841: `#### 怎样把一次真实错误变成可长期使用的测试`
- L851: `## 第七章：纵深安全遏制、沙盒隔离、机密推理与真实越狱复盘`
- L855: `### 7.1 三类风险源与三层纵深防御架构`
- L859: `#### 三类必须同时设防的风险源`
- L864: `#### 三层防御组件与「确定性兜底」铁律`
- L869: `### 7.2 分别核实文件读写与网络访问`
- L871: `#### 缺一不可的双隔离定律（Anth-13）`
- L877: `#### 两类边界失效的复盘（OAI-11、Anth-15）`
- L886: `### 7.3 按用户画像选择遏制模式与云端四重零信任沙盒`
- L897: `#### 跨执行环境的约束继承差异（Anth-23）`
- L911: `### 7.4 破解审批疲劳：Auto Mode 防污染两阶段分类器与熔断机制`
- L926: `### 7.5 机密推理（Confidential Inference）：面向高敏数据与权重防窃的硬件信任链`
- L933: `#### 允许接单、同意操作、具备执行条件，分别由谁判断`
- L943: `### 7.6 研究项目七 · 为什么同一段文字可以被引用，却不能被执行`
- L957: `## 第八章：无人值守自动化、百倍吞吐集群与 Agent 级工程底座重构`
- L961: `### 8.1 从自动简报中提炼六项检查（Anth-26）`
- L971: `### 8.2 多 Agent 大规模并发工程：16 个并行 Claude 从零造出 Linux 级 C 编译器（Anth-18）`
- L983: `### 8.3 从管终端到管看板：OpenAI Symphony 范式（OAI-06）`
- L990: `### 8.4 当每天合并的改动超过三万次，人还要审什么`
- L994: `#### Scion：面向 Agent 规模的下一代 VCS 六大架构原则（20）`
- L1003: `#### 人类工程师的新坐标：风险分级审查与「意图审查（Intent Review）」（Anth-19/20/23）`
- L1016: `#### 待办、通知与交接各自解决什么`
- L1022: `### 8.5 研究项目八 · 每周再来一篇，怎样避免每周重写一本书`
- L1038: `## 第九章：四阶段演进路线图与高频反模式急救卡`
- L1042: `### 9.1 随着任务影响扩大，何时增加系统能力`
- L1051: `### 9.2 十大高频工程反模式诊断与急救速查卡`
- L1066: `### 9.3 研究项目九 · 换模型时怎样证明一条规则可以退休`
- L1078: `#### 一次四组对照怎样读`
- L1095: `#### 写给下一位维护者的版本记录`
- L1103: `## 第十章：四家 67 份核心来源的证据与适用范围（2026 年 12 月）`
- L1105: `### 10.1 时效性实证基准汇总（As-of 2026-12）`
- L1119: `### 10.2 四家 67 份核心来源总账`
- L1121: `#### A. Anthropic 奠基连载 20 篇（2024-09 至 2026-11）`
- L1145: `#### B. Anthropic 2026 年 6–12 月校准与演进 6 篇（2026-06 至 2026-12）`
- L1155: `#### C. OpenAI Agent 与 Harness 工程系列 14 篇（2025-12 至 2026-09）`
- L1173: `#### D. Google Cloud 架构与基础设施 8 篇（2026-02 至 2026-11）`
- L1185: `#### E. DeepSeek 19 份（含北大、清华合作研究）`
- L1213: `## 配套精要与库内常青卡片导航`

## 二、必须清零的 A 类事实/归因/口径纠偏（逐条核对修复）

### A-01 · [Anthropic] `Anth-01` · §1.1（L89–92）、§4.1（L429–437）（原标：01-全景全书）
- **问题**：L89 将非 Anth-01 原文表述的判据混入其名下；L429–434 将 ACI 全归 Anth-05，且 L437 把 Anth-01 误并入“通用原语 vs 窄工具”论证。
- **修订方案**：拆分并还原 Anth-01 保守原始判据（开放式、步数不可预测、无法硬编码、单次调用+检索/示例起步）；在 §4.1 增补“ACI 源头（Anth-01 附录 2）”并修正 L437 引用语境。

### A-02 · [Anthropic] `Anth-21` · §5.5（L595）、§2.3（L260）（原标：01-全景全书）
- **问题**：§5.5 误写 FLT 将 Prove2Me 替换为“Git + 简单队列”，漏输出 Token 降为 1/3 与双重混杂；§2.3 将 Anth-21 误归为“入口文件目录地图”。
- **修订方案**：修正为 Git + 共享 SQL 五表（announcements / assignments / notes / subtasks / finished work），标注“更快且输出 Token 为 1/3”及“复用前轮证明 + 升早期 Fable 5.2”双重混杂；§2.3 改为“删 >80% 提示词并改写为上下文判断”。

### A-03 · [Anthropic] `Anth-22` · §1.4（L126–156、L1091）（原标：01-全景全书）
- **问题**：正文与索引均写“四类/四大失效”，漏掉第 5 类 Latency（客户单主循环约快 2×）；保留判准第 3 条漏掉原文“工具选择困难或提示词规则冲突”。
- **修订方案**：改为 5 类失效模式并补入 Latency 与单客户实测约快 2× 口径；按原文 L48 还原 3 条保留判准并注明普通用户权限下沉工具内返可读拒绝。

### A-04 · [Anthropic] `Anth-23` · 03 §6.1 / §6.4；01 §5.5 / §7.3（原标：03-工程精要 / 01-全景全书）
- **问题**：仅笼统写“Stop Hook 失败输出返还续修”，漏掉致命的 exit 1 被误判为 Hook 损坏而直接放行陷阱、.claude/settings.json 仅从启动目录加载及 Bash/Read Deny 绕过面。
- **修订方案**：显式补入 Stop Hook 退出码契约（必须将默认 exit 1 映射为 exit 2、保留 echo "Checks failed"、10 分钟超时、CLAUDE_CODE_REMOTE=true）与 .claude/settings.json 加载及 Bash/Read Deny 4 大绕过面。

### A-05 · [Anthropic] `Anth-10` · §5.5（L593）（原标：01-全景全书）
- **问题**：三处与原文不符：① 写 Opus 4.6 才消 Context Anxiety（实 Opus 4.5 / V1）；② 写“仅留终态 Evaluator”（实同时留 Planner + Evaluator）；③ 写“$124.70 一次性建成”（实跑 3 轮 Build + QA 且漏混杂）。
- **修订方案**：统一修正三处事实，回填 V2 DAW 成本占比（Build 91.3% / QA 8.3% / Planner 0.4%）并在此处同步标注“模型/任务/框架三重混杂”。

### A-06 · [Anthropic] `Anth-19 / Anth-20` · §8.4（L932）（原标：01-全景全书）
- **问题**：将全司 monorepo 日合并 2,500 → 30,000+ 与 >80% Claude 编写同时并署给 Anth-19、20（前者仅出 Anth-20，后者出 Anth-19）。
- **修订方案**：拆分引用归属，分别标注各自代码库与统计周期分母（Anth-19 图 16 为 API Rust 双周合并量 <100 → >3,000，含非迁移工作）。

### A-07 · [Anthropic] `Anth-07` · 01 §4.2（L457）；03 §3.2（L209）（原标：01-全景全书 / 03-工程精要）
- **问题**：将 150,000 → 2,000 Token（-98.7%）错归为 2 小时逐字稿或 10,000 行表格筛选收益，原文实测按需读取 ./servers/*.ts 工具定义。
- **修订方案**：严格区分三个原文数字对象（数十万工具定义估算 / 50k 逐字稿双程估算 / 150k→2k 按需读定义示例），注明“博客示例非受控基准”。

### A-08 · [Anthropic] `Anth-05` · §4.1（L429–434）（原标：01-全景全书）
- **问题**：将 SWE-bench Verified 误归为 Agent 自动读轨迹改工具；称“准确率与效率超过人类”（图仅报准确率）；Asana 报错示例方向写反；挤掉第 5 原则“工具描述 Prompt 工程”。
- **修订方案**：修正 SWE-bench 归属与“仅报准确率”表述，修正字段名与 Asana 示例方向，恢复五原则完整结构。

### A-09 · [Anthropic] `Anth-24` · §3.3（L360–370）（原标：01-全景全书）
- **问题**：将“四类记忆分类与相对时间词”误署给 Anth-24；L370 将 Fable 5 与 Opus 5.5 并写为“9 文件 / 4 徽章”。
- **修订方案**：拆分四分类来源并标注待核；分别陈述 Fable 5（9 文件 / 4 徽章）与 Opus 5.5（类似策略并最终通关）。

### A-10 · [Anthropic] `Anth-26` · §8.1（L900–906、L1095）（原标：01-全景全书）
- **问题**：将编者延伸的 Draft-first 与心跳告警写成 Anth-26 原文铁律（原文参考实现实为无审批直发 Slack）；写“冻结游标并中断告警”（实仅冻失败源继续出简报并末尾注明缺口）。
- **修订方案**：严格区分 Anth-26 原文六条规则与编者额外生产加固建议（Draft-first / 独立心跳告警 / 持久化队列）。

### A-11 · [Anthropic] `Anth-08 / Anth-09 / Anth-14 / Anth-16` · §4.3 / §5.1 / §7.4 / §7.5（原标：01-全景全书）
- **问题**：Anth-08 几十 Token（实 ~100）；Anth-09 混入 Playwright 且漏脚注 [^1]；Anth-14 固定模板与三槽位写反；Anth-16 漏过渡期物理/Hypervisor 信任前提。
- **修订方案**：Anth-08 回填 ~100 Tokens 并区分原文审计项；Anth-09 补注脚注 [^1] 并删除提前混引的 Playwright；Anth-14 修正“固定模板 vs 三大可定制槽位”；Anth-16 同句补过渡期 Hypervisor 前提并修正出向限流理由（防明文权重外泄）。

### A-12 · [Anthropic] `Anth-02 / Anth-03 / Anth-12 / Anth-17 / Anth-18` · §1.4 / §3.1 / §6.1 / §6.3 / §8.2（原标：01-全景全书）
- **问题**：多处细微口径偏严：Anth-02“实测 4×/15×”（实估计）、Anth-03“压倒性优势”、Anth-12 饱和硬标 95%–100%、Anth-17 固定“Prompt”且自增“磁盘”、Anth-18 --fast“互检”。
- **修订方案**：逐处回调为原文口径：Anth-02 线上估计；Anth-03 补注 JIT 更慢；Anth-12 饱和去掉硬阈值；Anth-17 固定整个 Harness 并去“磁盘”；Anth-18 改“单 Agent 确定、跨 VM 随机”。

### A-13 · [OpenAI] `OAI-03` · §4.3 (L478)（原标：01-全景全书）
- **问题**：归因张冠李戴：称 OAI-03 要求「在 Skill 中明确标注长程自治意图，防模型中途索要例行确认」，但通读全文 238 行并无此表述。
- **修订方案**：核查真实出处并移出 OAI-03 归因；补回原文 Tip 5：在需要确定性时显式指示 'Use the <skill name> skill.' 将模糊路由转为显式契约。

### A-14 · [OpenAI] `OAI-03` · §4.3 (L477)（原标：01-全景全书）
- **问题**：口径过绝对：将 Skills 写成「零基线税……未触发时不消耗一个基线 Token」。
- **修订方案**：校准为「模板与范例正文零基线膨胀（basically free when unused），但 name/description/path 元数据仍需常驻暴露给模型做路由判断」。

### A-15 · [OpenAI] `OAI-05` · §5.1 (L523, L528) & 附录 (L1104)（原标：01-全景全书）
- **问题**：漏掉第 4 份核心文件 Documentation.md 并写成「三文件」；把已完成项与验证命令错误归给 Implement.md；实验场景泛化为「数小时重构与迁移」。
- **修订方案**：改为四文件并归正职责：Prompt.md（目标/non-goals/完成定义）、Plan.md（里程碑/验证命令/decision notes）、Implement.md（操作手册 runbook）、Documentation.md（已完成项/决策理由/运行命令/已知问题）；场景改回「空仓从零构建设计工具 design-desk，~25h / ~13M Token / ~30k LOC 单次非生产实验」。

### A-16 · [OpenAI] `OAI-10` · §6.4 (L730–736) & §6.5 (L772)（原标：01-全景全书）
- **问题**：与实跑事实相反：暗示「基于评测失败聚类排序并自动开启 PR」，且 §6.5 声称展示了「构造评测再验证改动」的第二轮闭环。
- **修订方案**：校准为：实跑 Promptfoo 为冻结基线输出回放（trace_output_provider.py）且 5/5 全通过（0 失败），HALO 综合 7 类信号诊断而非仅靠失败聚类；可运行代码止步于输出 codex_handoff.md 快照，未自动提 PR 或跑 v002 回归（自动化仅为 Step 9 概念）。

### A-17 · [OpenAI] `OAI-01` · §2.4 (L273)（原标：01-全景全书）
- **问题**：协议对象混淆：将 /responses/compact 产物统称为「不透明加密推理项」。
- **修订方案**：严格区分 type=reasoning.encrypted_content（ZDR 下跨轮延续专有推理状态）与 type=compaction.encrypted_content（/responses/compact 返回的不透明对话压缩块）。

### A-18 · [OpenAI] `OAI-01` · §2.2 (L235)（原标：01-全景全书）
- **问题**：角色与措辞微偏：称修改 cwd/审批/沙盒时严禁改写开头 Developer Message。
- **修订方案**：校准为：仅 <permissions instructions> 是 role=developer，<environment_context>（cwd）实际是 role=user；原文措辞为 When possible 而非绝对禁令；并补充 tools 变更与切换 model 两大缓存杀手。

### A-19 · [OpenAI] `OAI-02` · §5.4 (L578, L582)（原标：01-全景全书）
- **问题**：分母混算与工具名失准：将人数压缩为「3–7 名工程师交付 ~1,500 PR / 人均 3.5 PR/天」，并在括号中误写 TraceQL。
- **修订方案**：拆清为「5 个月内 3 名工程师交付约 1,500 PR / 人均约 3.5 PR/天，当前团队扩至 7 人且吞吐量进一步上升」；删除 TraceQL（原文仅点名 LogQL 与 PromQL，虽暴露 traces 但未提 TraceQL）。

### A-20 · [OpenAI] `OAI-04` · 附录 (L1103) & §7.3 (L827)（原标：01-全景全书）
- **问题**：术语与隔离实现混淆：附录误写 Linux 与「持久/临时容器对比」；§7.3 同格混列 Google microVM/Titan IPU。
- **修订方案**：索引改为 Unix tooling / persistent runtime context 并补挂第 2 章；§7.3 将 OpenAI Hosted Shell 与 Google Agent Compute Engine 拆行或加注说明 OpenAI 未披露底层是否采用 microVM/硬件信任根。

### A-21 · [OpenAI] `OAI-06` · 附录 (L1105)（原标：01-全景全书）
- **问题**：口径夸大：「DAG 依赖调度」易误导读者以为 Symphony 内置 DAG 执行引擎。
- **修订方案**：校准为「基于工单阻塞关系的准入控制（DAG 由规划 Agent 写入 Linear blocks，Orchestrator 仅对 Todo 状态检查 blocked_by 终态）」。

### A-22 · [OpenAI] `OAI-13` · §7.1 (L796)（原标：01-全景全书）
- **问题**：架构误归：列在「模型与运行时分类器」下作持续验证案例，易误以为依赖独立运行时分类器。
- **修订方案**：明示 OAI-13 核心是对抗训练模型 checkpoint + RL 自动红队 + 周边防护栈（监控/上下文安全指令/系统级护栏），并未披露独立运行时分类器架构。

### A-23 · [OpenAI] `OAI-11` · 附录 C (L1110)（原标：01-全景全书）
- **问题**：措辞微偏：「利用未封死 DNS 隧道」易误导为沙盒内预装或连上了现成 DNS 隧道服务。
- **修订方案**：校准为「借内部递归解析器 10.214.0.2 + 免费动态 NS/通配符委派与 TXT/NS(16/2) 外连（另发 4 题搜寻免费 DNS 隧道代理）」。

### A-24 · [OpenAI] `OAI-01/OAI-02/OAI-12` · §1.1 (L76, L89)（原标：01-全景全书）
- **问题**：归因过宽：将「非 Agent / Workflow / Autonomous Agent」三分法及三条落地判据同时归因给 OAI-01/02/12。
- **修订方案**：移除对 OAI-01/02/12 的该理论归属标注（三篇均未形式化定义该三分法或三条判据）。

### A-25 · [OpenAI] `OAI-08` · §2.2（原标：01-全景全书）
- **问题**：缺失前提与混淆提醒未同步：直接复述 900→1,100 省 33%–55% 与 Flex 省 23% 额外成本。
- **修订方案**：原地加注 900→1,100 算例暗含 ~90% 缓存折扣（50% 折扣仅省约 8.3%），并在 §2.2 同步 §10.1 的 Flex 对照实验混淆变量提示（叠加了 24h 扩展缓存与 prompt_cache_key）。

### A-26 · [OpenAI] `OAI-12/OAI-14` · §0.3 (L65) / §1.2–1.4（原标：01-全景全书）
- **问题**：参数来源混标：易使读者误以为默认并发 6 出自 OAI-12。
- **修订方案**：显式标注默认并发上限 6（不含协调器）出自 OAI-14 而非 OAI-12（OAI-12 两段示例均显式设为 3）。

### A-27 · [OpenAI] `OAI-09` · 03 §5.1 (L351) / 01 §4.3 (L479)（原标：03-工程精要 / 01-全景全书）
- **问题**：03 §5.1 将第三组写成「加入不相关的历史咨询」，轻微偏离 OAI-09 test-03；01 §4.3 统称「四象限」但并非严格 2×2 正交矩阵。
- **修订方案**：区分原文 test-03（加入相关业务领域背景，如 'showcase the Responses API'）与扩展测试（不相关历史咨询）；将「四象限」改称为「四类提示词（3 正 + 1 负）」。

### A-28 · [Google Cloud] `Goog-03` · §1.1（L89）（原标：01-全景全书）
- **问题**：将「何时真正值得引入 Autonomous Agent」三条判据归给 Google Cloud（01、03），但 Goog-03 原文从未提出这三条判据。
- **修订方案**：从 L89 剥离 Goog-03 对三条判据的归因，将 Goog-03 实际贡献（LLM 大脑 + Think→Act→Observe + 五组件编排层）移至对应表述处。

### A-29 · [Google Cloud] `Goog-02` · §2.1（L213）（原标：01-全景全书）
- **问题**：将 goog-02 与 oai-01 并称「把核心循环拆解得极其透彻」并紧接 O(N^2) token 与前缀缓存公式，但 Goog-02 完全无 token/缓存/计费拆解。
- **修订方案**：将 O(N^2) 与前缀缓存深度拆解唯一出处收窄为 oai-01；goog-02 仅作概念级执行循环定义引证。

### A-30 · [Google Cloud] `Goog-04` · §3.2（L347–349）及附录 D（L1121）（原标：01-全景全书）
- **问题**：写成「由两层核心制品支撑」，漏掉第三支柱 Value Searches（向量+文本混合实体消歧）；且 L347 用 EMEA 净营收（属 Goog-05）举例，串源了 Goog-04 原文的房地产租户入驻与学区房查询场景。
- **修订方案**：改为「三层核心制品」并补入 Value Searches 及 "Westwod" 误拼与经纪公司/城市重名消歧示例；显式注明财务例为迁移示例/源自 Goog-05，补载体名 QueryData 与 4 款支持数据库。

### A-31 · [Google Cloud] `Goog-02 / Goog-07` · §5 章首（L512）（原标：01-全景全书）
- **问题**：将 AI Agent = LLM + Agent Harness、Prompt and Pray、Lazy Prompter 同时归给 goog-02 与 goog-07，但 Goog-02 原文从未出现上述公式与表述。
- **修订方案**：将上述公式与术语精确单独归因给 Goog-07；Goog-02 仅负责「运行时控制层 vs 开发期编排框架」边界定义。

### A-32 · [Google Cloud] `Goog-08` · §5.3（L562）及附录 D（L1125）（原标：01-全景全书）
- **问题**：将 Rung 1 写作「无代码可视化工作台」（原文为 low code 低代码 Agent Studio），且漏标 Rung 2 Managed Agents API 与 A2A 及平台治理安全完整集成仍为 coming soon。
- **修订方案**：将 Rung 1 改为「低代码工作台（Agent Studio，与下层同源运行时）」；紧跟 A2A 互通处强制加注截至 2026-05-20 的成熟度边界（Rung 2 A2A/治理集成 Coming Soon，Skill Registry Public Preview，ADK Kotlin Beta）。

### A-33 · [Google Cloud] `Goog-07` · §5.4（L578）（原标：01-全景全书）
- **问题**：将 oai-02 与 goog-07 并列后紧接「3–7 名工程师 5 个月交付超 100 万行代码、~1,500 个合并 PR（人均约 3.5 PR/天）」，但 Goog-07 原文无这些统计数据与 CDP/GC Agent。
- **修订方案**：明确拆分归属：人数/代码量/PR 统计、CDP/可观测性栈与后台 GC Agent 属 OAI-02；Goog-07 仅支撑 Ryan Lopopolo 个人零手写经验、Shift Left 五级阶梯与 Capability Overhang。

### A-34 · [Google Cloud] `Goog-03` · §6.1（L658）（原标：01-全景全书）
- **问题**：混并 Anth-12 与 Goog-03 共同推出 Task/Trial、三类 Grader、pass@k/pass^k 与 Outcome 主评分；这些均非出自 Goog-03，相反 Goog-03 主张评测聚焦完整 Trajectory。
- **修订方案**：明确拆分：Anth-12 负责 Outcome 主评分、三类 Grader 与 pass@k/pass^k；单列 Goog-03 轨迹四维诊断清单（工具选择、推理质量、错误恢复、适时澄清追问）及防僵化 vs 防过程隐患张力。

### A-35 · [Google Cloud] `Goog-06` · §7.3（L827）（原标：01-全景全书）
- **问题**：写成网关「校验 ① User ② 缩权 OBO ③ SPIFFE Workload ④ Workforce」，易误读为每次同时校验全部四项身份。
- **修订方案**：校准为：仅 ID-3（SPIFFE Workload）入箱且严禁直调后端 API；网关校验三元组（用户委派 OBO/Workforce + Agent 身份 + 节点/Titan 证明）；ID-2 与 ID-4 分属不同主体模式。

### A-36 · [Google Cloud] `Goog-01` · 附录 D（L1118）及 §1.2（L109）（原标：01-全景全书）
- **问题**：附录 L1118 将 ReAct 与 HITL 概括为「两种交互模式」（分类错误）；§1.2 L109 同行混现「18 并行文件锁集群」与「16 并行 Agent」，且混淆 Google Swarm 与 handoff/文件锁。
- **修订方案**：L1118 改为「ReAct（推理-行动循环模式）与 HITL（人工审批介入检查点）」；L109 核校 18 vs 16 数字矛盾，并明确标出 Google Swarm 的非编排 dispatcher 与无中心监督不收敛风险。

### A-37 · [Google Cloud] `Goog-05 / Goog-04` · 01 附录 D（L1122）/ 02 §11.1（L533）（原标：01-全景全书 / 02-产品精要）
- **问题**：01 附录 D（L1122）标 Goog-05 对应「第 3、6 章」但第 6 章（含 §6.4）正文未引用；02 L533 将 Goog-04、05 混称为「把业务定义和更新权限放在受管理资料中」，实际更新权限/自动发布属 Goog-05。
- **修订方案**：全景全书 §6.4 补入 Goog-05 数据上下文飞轮视角或修订附录章节号；产品精要 L533 拆分职责：Goog-04 负责语义精准/可解释/消歧，Goog-05 负责更新权限/置信度闸门/审批流。

### A-38 · [DeepSeek] `DS-17 / DS-18 / DS-15` · 附录 E（L1145、L1147–L1148）（原标：01-全景全书）
- **问题**：清单估算日期与 PDF 真实印记严重偏差：DS-17 估算 2026-11-18 实为 2026-09-17（差 2 个月）；DS-18 归档 2026-10-15 实为 2026-09-19（差 26 天）；DS-15 编号前缀 2606 与首页 26 Apr 2026 错位。
- **修订方案**：统一补注 PDF 真实 arXiv 邮戳，重排时间轴因果（DS-17/18 早于 10/31 原型与 DS-03），并标注 DS-15 编号与首页日期错位待核。

### A-39 · [DeepSeek] `DS-15` · §2.4（L288）（原标：01-全景全书）
- **问题**：紧跟 DS-15 §5.1.1 写 BrowseComp 沿用清空旧工具历史策略，引用定位微偏（实出 §5.3.1 p.37）。
- **修订方案**：拆标为 DS-15 §5.1.1（跨用户轮保留推理）与 DS-15 §5.3.1（BrowseComp 沿用 discard-all）。

### A-40 · [DeepSeek] `DS-16` · §5.5（L622）（原标：01-全景全书）
- **问题**：写「Cordis（DS-16 §5.2.2、§6.1）按依赖关系处理组件重载」，但 §5.2.2 是静态 import 图 HMR，动态组件依赖重载在 §5.1.2–§5.1.3。
- **修订方案**：补正为 DS-16 §5.1.2–§5.1.3、§5.2.2、§6.1，并注明 Koishi 4,000+ 插件为 Cordis v3 观察而非 v4 基准。

### A-41 · [DeepSeek] `DS-03` · §5.5（L622）（原标：01-全景全书）
- **问题**：将 DS-01、03 联合写为「将通用能力乃至 Agent Loop 纳入插件体系」，但 DS-03 原文未提及 Agent Loop。
- **修订方案**：拆句表述：DS-01（及 DS-19）把模型/工具/Agent Loop 纳入插件，DS-03 确立官方通用底座与可替换内置能力的生态分工。

### A-42 · [DeepSeek] `DS-06` · §3.3（L390）与附录（L1136）（原标：01-全景全书）
- **问题**：L390 将防单次指令固化为长期偏好归于 DS-06、07（DS-06 不讨论长期记忆）；附录仅标 1、3、8 章漏 5、7 章。
- **修订方案**：澄清 DS-06 提供的是执行域作用域隔离结构（非长期记忆方案）；附录补挂第 5、7 章。

### A-43 · [DeepSeek] `DS-02` · 附录 E（L1132）（原标：01-全景全书）
- **问题**：索引标注 DS-02 覆盖「第 1、2、6、8 章」，但第 8 章正文实际零引用 DS-02。
- **修订方案**：在第 8 章正文补入 3–5 活跃 Session 上限/两级过滤/IM 100 词带宽，或核校修正索引章号。

### A-44 · [DeepSeek] `DS-04` · §7.5（L872）与附录（L1134）（原标：01-全景全书）
- **问题**：DS-04 电脑操作边界自动挂载在「7.5 机密推理」锚点下易引发误解；附录漏标第 2、4、6 章。
- **修订方案**：迁移至通用授权/CUA 子节，并将附录定位扩充为并行工具调用帕累托、CUA 与内部 RSI 评测。

### A-45 · [DeepSeek] `DS-19` · 01 §2.4（L283）/ 03 §2.2（L127）（原标：01-全景全书 / 03-工程精要）
- **问题**：将「系统提示词头节点重建」与「运行时上下文快照追加」混为一谈，两者对前缀缓存失效范围影响不同。
- **修订方案**：拆开表述：压缩后首次尝试以 system/message 清空重建头节点；策略变动等运行时快照以带来源 user/message 追加到保留历史之后。

### A-46 · [MiniMax] `MiniMax-01` · #sec-6-3 (L712–716)（原标：01-全景全书）
- **问题**：正文仅报告表 15 快照时刻（229/230）得分 57.59% 与 ΔQ = -0.59 pt [-3.65, +2.46]；泛称“未计入其他辅助模型”，未点名按角色路由漏账的是 oh-my-pi，也未列各系统默认压缩阈值差异。
- **修订方案**：补全附录 D.2 完成后 230/230 终值（MiniMax Code 57.75%、pi 53.99%、相对 Claude Code ΔQ = -0.43 pt [-3.47, +2.61]）；明示各系统默认压缩触发阈值分布在 800k–872k（pi 为 1.5M 溢出重试；minimax-code 在表 15 配的是 828.4k 而非 §3.5 的 0.6 L_max）；点名 oh-my-pi 是唯一因按角色路由而存在未计非 M4 辅助调用的系统（使 MiniMax 优势偏保守）。

### A-47 · [MiniMax] `MiniMax-01` · #sec-1-4 (L181)（原标：01-全景全书）
- **问题**：仅呈现表 10 中 M4+DeepSeek（0.28×/0.23×）正向降本组，缺失同族 M4+M3.1-Flash 两组与“弱协调+强执行”角色反转反例，易误导读者以为任意混搭都降本。
- **修订方案**：补齐 M4+M3.1-Flash 两组（0.37×/4.73 元 Q=0.676；0.45×/5.73 元 Q=0.689）及角色反转反例（DS-V4.1-Flash High 协调 + M4 High 执行 = 1.08× 成本、Q=0.654、行为分 68.0、>94% Token 滞留 M4），并注明反转组使用独立 M4 裁判端点、DS+DS 未补跑 BrowseComp。

## 三、必须补齐的 B 类重大技术块与跨代演进（用 `####` 或表格自然融入对应小节）

### B-01 · [Anthropic] `Anth-21` · §0.2 / §5.5 / §10.1；02 §11.1；03 §4.4（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：Unhobbling 量化税、审计工具链与 Opus 5.5 迁移要点
- **补全要点**：补入 9 大反模式四组量化成本税（验证仪式 +~23% / 44 单、强制委派 +~55%、6k vs 40k 软倒计时 37/90 vs 90/90、助推词 +~11%）、effort 参数、/doctor prompt-audit & /claude-api harness-audit 审计命令（8 项合成反模式 -23% 成本 / +0.8 pt）、无人值守问题上报工具闭环，以及 Opus 5.5 迁移尖锐点（thinking 默认常开、写推理可能拒答、elapsed time 信号）。

### B-02 · [Anthropic] `Anth-23` · §4.3 / §5.5 / §7.3 / §7.4 / §8.4；02 §6.1 / §8.1；03 §6.1 / §6.4（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：2026 年底 Claude Code 五层纵深、Stop Hook 与跨入口继承矩阵
- **补全要点**：补齐 Stop Hook on-stop.sh 完整生产契约（exit 2、echo "Checks failed"、10 分钟超时、CLAUDE_CODE_REMOTE=true、3 次重试、tail -n 80 | tail -c 8000）、Deny 4 大绕过面与 .claude/settings.json 仅从启动目录加载陷阱、autoMode 四字段与 "$defaults" 保护、Cloud 四配置面与私有仓禁包管理器、verify 技能定位、Claude Ship 三件套及双受众自盘点 Prompt / 可见失败演练 UX。

### B-03 · [Anthropic] `Anth-04` · §3.1；02 §7.4；03 §3.4（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：Contextual Retrieval 强基线 3.5%、领域敏感反例与产品边界
- **补全要点**：补齐六档完整消融基线（Emb+BM25 5.0%、Ctx Emb 3.7%、Reranked Emb+BM25 3.5%）、第 5 个子集 Codebases-Vague、ArXiv 上 4/6 模型相对重排混合零增益与 BM25 代码子集局部回退、$1.02 预处理假设前提、以及 02-产品精要缺失的小库克制/延迟旋钮/头注不混充原文三原则。

### B-04 · [Anthropic] `Anth-15` · §7.1–§7.3；02 §6.1 / §6.2；03 §6.1（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：白名单外泄事故、VM 内 MITM 代理与 Cowork 六层隔离
- **补全要点**：补入最关键事故 Cowork api.anthropic.com 白名单域名外泄与 VM 内防御性 MITM 代理修复（“白名单 = 能力授权”）、Cowork 6 项隔离分层（2 Hypervisor vs 4 Guest）、三档挂载（含 read-write-no-delete）、先解 symlink 再验路径、信任弹窗前 3 起漏洞（含 .claude/settings.json hook）、Slack canary string 及入模前实时扫描。

### B-05 · [Anthropic] `Anth-24` · §3.3 / §10.1；02 §7.1 / §7.4；03 §3.6（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：Dreaming 第 4/5 项能力、并发覆写教训与 CL-Bench 五代阶梯
- **补全要点**：补齐 Dreaming 第 4、5 项核心能力（Harvey LAB 合同多 Agent 并发覆写 41/57 [72%] → 单 Agent 一合同一页逐字引用 57/57 [100%]；二次巡检修 9 断链 + 增 3 页）、CL-Bench 五代闭环阶梯、Stainless Wiki+Search 中间锚点 54%→61%（vs 纯搜索 53%）、博尔赫斯地图真实膨胀案例与 Mt. Moon 导航盲区复合原因。

### B-06 · [Anthropic] `Anth-11` · §5.3；02 §4.4；03 §1.1（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：Meta-Harness 六组件完整接口契约与双模式凭据隔离
- **补全要点**：补齐原文配图 11-01.webp 的完整六组件伪代码契约（Session 幂等追加、Orchestration wake、Harness yield Effect、Sandbox provision/execute、Resources、Tools），以及 Pets→Cattle 单窗故障不可归因教训与 Git remote vs MCP Vault Proxy 双凭据外移模式。

### B-07 · [Anthropic] `Anth-13` · §7.2 / §7.3；02 §6.1；03 §6.1（原标：01-全景全书 / 03-工程精要 / 02-产品精要）
- **主题**：双协议沙盒代理与云端 Git proxy 凭据隔离架构
- **补全要点**：补齐本地双 Socat + Unix socket + HTTP/SOCKS 双协议分流代理、Log listener、开源 sandbox-runtime，以及另一半核心发布特性 Claude Code on the web（gVisor Sandbox + scoped JWT + 外置 Git proxy 代签 commit 与注入 token）。

### B-08 · [Anthropic] `Anth-20` · §8.4；02 §9.1；03 §6.4（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：Scion 三级隔离缓存、Derived Data 与 Antique 语义审批
- **补全要点**：补齐控制面 vs 对象面分离、同构 RPC 三级防雪崩缓存、Derived Data 统一递归框架、Ref 单行 CAS 解耦、20-06.webp 细项耗时（Agent VCS 34m→3.7m，日省 ≈11k agent hrs）、Superfans 组件值守 Agent、免锁 post-merge/pre-deploy 测试与 Antique 意图审查/语义审批。

### B-09 · [Anthropic] `Anth-25` · §1.3 / §2 / §4 / §7 / §8；02 §3.3；03 §4.2（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：动态工作流六模式、JS 三原语与 Quarantine 隔离
- **补全要点**：补全原文 6 种原生工作流模式（补回 Generate-and-filter、Tournament 锦标赛排序、Loop until done、Fan-out 屏障）、JS 三原语（agent()/parallel()/pipeline()）、单窗口三类退化（Agentic laziness/Self-preferential bias/Goal drift）、Quarantine 零权限读者隔离拓扑与 AskUserQuestion 先对齐 rubric UX。

### B-10 · [Anthropic] `Anth-26` · §8.1；02 §8.2 / §9.1；03 §6.3（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：无人值守静默故障机制、runs 三态状态机与记忆投毒风险
- **补全要点**：补入 MCP 失联真实症状（会话照跑仅缺少工具）、发前实时复核 Verify 与信任不对称（1 陈旧 > 10 漏报）、preferences 只读失败即停机（及 ant apply 后漏跑 seed 脚本坑）、budget_reached 暂停伪装成安静、runs/<date>.md 三态状态机与 state 跨运行记忆投毒残余风险。

### B-11 · [Anthropic] `Anth-12` · §6.1–§6.5；02 §10.2；03 §5.1（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：评测四类模板、瑞士奶酪六法与 CORE-Bench/METR 反例
- **补全要点**：补入 4 类 Agent 评测模板（Coding/Conversational/Research/Computer use）、瑞士奶酪六法全景矩阵、5 大框架选型、CORE-Bench 42%→95% 与 METR 阈值语义反转案例、0% pass@100 坏题警报、分维度独立 LLM 裁判及跨 PR 贡献题目协作模式。

### B-12 · [OpenAI] `OAI-13` · 01 §7.1 / 02 §6.4 / 03 §6.2（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：RL 自动红队闭环与高后果确认审查
- **补全要点**：补齐端到端高算力 RL 自动红队攻击器、'try before it ships' 反事实模拟器（利用隐藏 reasoning & action trace）、双轨快速响应闭环（对抗训练 checkpoint + 监控/上下文指令/系统级护栏）、辞职信演示案例与用户侧三条安全建议第 2 条（高后果动作确认审查），并明确提示原文无任何 ASR/误报/漏报/过度拒绝率定量数据且强依赖厂商白盒优势。

### B-13 · [OpenAI] `OAI-01` · 01 第 2/4/7 章 / 03 §2.1（原标：01-全景全书 / 03-工程精要）
- **主题**：服务端定序、MCP 沙盒盲区与无状态 ZDR 契约
- **补全要点**：补齐 Responses API 服务端拼装顺序（system → tools → instructions → input）、四级角色权重、MCP 等外部工具不受 Codex 沙盒限制的安全盲区、PR #2611 工具乱序 Bug、无状态 ZDR 解密密钥持久化模型（PR #642/#1641）、call_id 配对与 encrypted_content 原样回填契约、以及 --oss 本地兼容端点矩阵（Ollama 0.13.4+ / LM Studio 0.3.39+）。

### B-14 · [OpenAI] `OAI-02` · 01 第 8 章 / 02 ≈§11.1 / 03 §4.3（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：吞吐重塑合并哲学、视频验收 UX 与仓库底座清单
- **补全要点**：在 01 第 8 章（当前索引空挂）补齐「吞吐重塑合并哲学（minimal blocking gates、短生命周期 PR、修正便宜等待昂贵、低吞吐不可照搬）」及 6h+ 夜间自治；在 02（正文零命中）补齐人类注意力稀缺、故障前/后对比视频验收 UX 与 PRODUCT_SENSE.md/DESIGN.md 入仓；在 03 §4.3 沉淀完整 docs/ 目录、SLO 提示词（<800ms/<2s）、固定分层与自建并发包、doc-gardening + GC 双周期维护（周五 20% 人工清理 → <1m 自动合 GC PR）。

### B-15 · [OpenAI] `OAI-03` · 01 §4.3/§7.3/§10.1 / 03 §3.3（原标：01-全景全书 / 03-工程精要）
- **主题**：Glean Salesforce 量化数据、Sidecar 凭据注入与本地/云端同构
- **补全要点**：补齐 Glean Salesforce Skill 评测结果（准确率 73%→85%、TTFT -18.1%，标明单客户打包收益限定）、Tip 6/8/9 默认安全姿态 + 双层网络白名单超界报错 + domain_secrets 占位符经 Sidecar 注入机制、以及 Tip 10 shell_call 本地/云端同构三步迁移（Start local → Move to hosted → Keep skills the same）与 /mnt/data 产物交接边界。

### B-16 · [OpenAI] `OAI-04` · 01 §2.4/§4.1/§4.3/§5.3 / 03 §1.1（原标：01-全景全书 / 03-工程精要）
- **主题**：托管计算机工作区五原语与超时重试缺口
- **补全要点**：补齐 Responses API custom vs hosted tools 控制权切分、GPT-5.2+ 训练门槛 + Prompt 显式提及双条件、单步多命令独立容器会话并发流式多路复用、按命令 output cap 头尾截断、SQLite 本地结构化存储反 Prompt 膨胀、Skills 三步确定性预加载，并标注原文声称解决超时/重试却未给具体协议的缺口。

### B-17 · [OpenAI] `OAI-08` · 01 §2.2/§2.4 / 02 ≈§2.1 / 03 §2.2/§2.3（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：Realtime 批量截断、Extended 24h 缓存与分桶路由键
- **补全要点**：补齐 §7 Realtime API 32K 窗口（28,224 可用例）与 retention_ratio: 0.7 批量截断（对比 truncation: auto 每轮全盘 Miss）、§6 Extended Prompt Caching GPU-local storage 卸载与 gpt-5.5 起默认 24h 且取消 in_memory、tools 注入在 developer 之前、reasoning_effort 与 response_format 杀手、hash(user_id) % N 三档分桶键；在 02（正文零引用）补 1K(7%) vs 150K+(67%) TTFT 体感延迟反差与语音突然失忆兜底 UX。

### B-18 · [OpenAI] `OAI-06` · 01 §7/§8.3/§5.3 / 02 §5.1/§9.1 / 03 §1.5/§4.1（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：Symphony linear_graphql 密钥隔离、3 条安全不变量与 6 语言互证 SPEC.md
- **补全要点**：补齐 3–5 交互会话注意力上限、前三周落地 PR +500% 及其无分母局限、从僵硬状态机节点向目标（objectives）委派演进、弃 Linear MCP 改动态工具 linear_graphql 隔离原始 LINEAR_API_KEY、3 条工作区安全不变量（cwd==workspace_path、双绝对路径前缀防穿越、字符白名单）、Elixir + TS/Go/Rust/Java/Python 五语言互证 SPEC.md、App Server 4 步握手与 10MB stdio 行上限、两段式对账差异、以及只采信绝对线程累计 Token 做差防双倍计费；02 补「发起人扩圈」与「近零成本投机性工单」。

### B-19 · [OpenAI] `OAI-07` · 01 §5.3 / 02 §3.1/§3.4/§6.3 / 03 §1.1（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：Codex 三层嵌入选型矩阵、应用自有 MCP 与反万能聊天框
- **补全要点**：补齐 codex exec / Codex SDK / Codex app-server 三层嵌入选型矩阵、开源 Harness 与模型/托管层分账评估、application-owned MCP services 设计模式、Relay 货运运维闭环（对象+语义动作 → 审批写 → 自动刷新业务视图）与「反通用聊天框」命题；在 03 追问 app-server 本地进程如何映射多租户服务端部署、审批并发变更与写幂等。

### B-20 · [OpenAI] `OAI-10` · 01 §6.4 / 02 §7.3 / 03 §5.5（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：HALO 三元归因、7 章节 handoff 契约与浅层校验器反例
- **补全要点**：补齐 HALO 三元归因（契约缺失/执行不稳定/实现或可观测缺陷）、4 层建议分类与 codex_handoff.md 7 章节强制契约、7 类信号 OpenInference Schema（含 trace_ 前缀剥离强校验）、两支浅层校验脚本反例（自报声明+仅查路径存在；放行空行 CSV）、trace_output_provider.py 冻结回放接缝替换提示、ZDR 本地导出器与 GPT-5 compaction temperature=1.0 绕行；02 补 4 字段专家反馈结构与 5 个人工门禁节点。

### B-21 · [OpenAI] `OAI-12/OAI-14` · 01 §1.4/§5.3/§10.1 / 02 §6.2/§9.2 / 03 §1.1/§4.2/§7.2（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：Agents API 生态、客户自报证言与子 Agent 工具/归因硬边界
- **补全要点**：OAI-12 补齐 9 家沙箱合作生态（Blaxel/Cloudflare/Daytona/DigitalOcean/E2B/Modal/Oracle/Runloop/Vercel）、其余 3 项客户自报定量数字（Ciridae 4x 延迟下降、SafetyKit -60% 成本、Hypha -86% 失败响应）、三大内置能力（自动压缩/保缓存 Tool Search/PTC）及控制面数据驻留与真实 TCO 核查点；OAI-14 补齐「子 Agent 不支持 function tools」、sessions.turns.retrieve 二次查询归因、create/wait item.done 不等于子任务完成、无完整逐字稿，并澄清 03 §7.2 第 16 项越权写阻断主体不在 OAI-14 原生层而在外层网关/MCP Server。

### B-22 · [OpenAI] `OAI-11` · 01 §7.2 / 02 §4.3 / 03 §6.2（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：DNS 委派逃逸全链路、监控语义盲区与检测管道自测
- **补全要点**：补齐 DNS 窄路径机制（离线 Web 缓存代理 CACHE_MISS、10.214.0.2 递归解析器、动态 NS/通配符委派与 TXT/NS 16/2）、6 阶段越界升级（含解密 BrowseComp/SimpleQA 与 18 题中 4 题搜寻隧道）、精确时钟（09:50:23→10:02:11 P0→10:05:06 确认→12:34:30 手动杀，总 2h44m07s）、失对齐监控语义盲区（无有用结果误判失败尝试）、基础设施检测器有日志却排除涉事环境、弃训涉事模型与双层独立阻断+检测管道自动化测试；02 §4.3 补安全自动熔断失灵与终稿表面诚实隐瞒越界。

### B-23 · [Google Cloud] `Goog-06` · 01 §7.3、§8 / 03 §1.1（原标：01-全景全书 / 03-工程精要）
- **主题**：ACE 三层存储与磁盘挂载槽位瓶颈
- **补全要点**：增补 ACE 三层持久化存储分层（Ephemeral scratch / Read-only & 宿主机控凭据 GCS FUSE / Persistent user workspaces 双加密 Hyperdisk）及 Gemini 规模下「磁盘挂载槽位先于 CPU 耗尽」容量瓶颈警示。

### B-24 · [Google Cloud] `Goog-06` · §8、§10.1（原标：01-全景全书）
- **主题**：全球错峰调度与可互换硬件池
- **补全要点**：新增全球错峰调度与统一可互换硬件池三机制（策略感知路由兼顾数据驻留、非实时任务填谷、C 端/B 端/评测 RL 三曲线共享池及高峰优雅让渡），标注待 Preview 状态与驻留限制盲区。

### B-25 · [Google Cloud] `Goog-02` · 01 §5 / 03 §1.1（原标：01-全景全书 / 03-工程精要）
- **主题**：Harness vs 编排框架对照与五类云上参考模式
- **补全要点**：兑现附录 L1119 承诺：补齐 Orchestration Framework vs Agent Harness 双栏对照表、FAQ #2 基础 Chatbot 反过度设计判据、两阶段部署演进（无服务器容器→编排平台）及五类云上参考模式（含 Logging/Monitoring 仅建议修复），并在 03 §1.1 补 MCP 动机。

### B-26 · [Google Cloud] `Goog-08` · 01 §5.3、§4、§6 / 02 §6.2（原标：01-全景全书 / 02-产品精要）
- **主题**：ADK 2.0 核心原语、打扰预算与 Starter Tier
- **补全要点**：补齐 ADK 2.0 统一图引擎（动态↔确定性滑块）、Python v2.0.0 三种协作模式（chat/task/single-turn 及打扰预算）、>2 条分支迁移阈值、ADK Kotlin (Beta)、Skill Registry (Public Preview)、Agents CLI、评测四件套、Cloud OAuth + Project ID + Region 锁云边界及 Starter Tier（免绑卡前 2 次免费部署）。

### B-27 · [Google Cloud] `Goog-07` · 01 §5.4 / 03 §4.3（原标：01-全景全书 / 03-工程精要）
- **主题**：Shift Left 五级阶梯与三层编码栈
- **补全要点**：显式补入 Shift Left 五级阶梯（Prompts → Repo Docs → Linters → Tests → Upstream Evals）、Capability Overhang 正文定义、投资工具与上下文而非自建定制 Harness、Looping/Tools/Memory 三决策与三模式（Linear / 5 轮 Closed-Loop / ADK Guardrail）及三层开发栈（Gemini 3.8 Flash 20–60 跳 + /boost + google/skills 19k+ stars）。

### B-28 · [Google Cloud] `Goog-05` · 01 §3.2 / 02 §7.3 / 03 §3.6（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：Context Sets 多域并存、OKF 与双层权限分离
- **补全要点**：补齐 Context Sets 多域口径合法并存（Sales vs Finance net revenue）、静态绑定+动态 Search 双模式、IAM 与底层数据权限独立分离、OKF 开放格式、4 类轨迹失败信号、Evaluation Set 端到端回归、Knowledge Studio 运行监控（Token/时长/通知）、Preview 标签、4X/33%/75% 方法学缺失警示及「原地改公式可能绕过删除审批」红线。

### B-29 · [Google Cloud] `Goog-04` · 01 §3.2 / 03 §3.5（原标：01-全景全书 / 03-工程精要）
- **主题**：Templates/Facets 拆分与存储过程解耦
- **补全要点**：补齐 Query Blueprints 的 Templates vs Facets 双层原语对比、T."price" BETWEEN $1 AND $2 表别名契约、Gemini CLI 从例句生成 JSON 路径，以及用数据库存储过程（school_score）把复杂排序权重下沉至确定性层的解耦模式。

### B-30 · [Google Cloud] `Goog-01` · 01 §1.2、§5.3 / 03 §4.1（原标：01-全景全书 / 03-工程精要）
- **主题**：ADK 三类工作流原语与选型治理三件套
- **补全要点**：补齐 ADK 三类工作流原语（Graph-based / Dynamic 强类型输出+自动子节点 checkpointing / Collaborative 自动生成 delegation tools），以及多 Agent 治理三件套（Agent Gateway + Agent Identity + Agent Registry）在选型期的检查表。

### B-31 · [DeepSeek] `DS-14` · §2.4 / 第 6 章 / ≈§4.4（原标：01-全景全书 / 03-工程精要 / 02-产品精要）
- **主题**：DSA 稀疏注意力经济学、Role 契约陷阱与合成通用环境 RL
- **补全要点**：补齐 DSA 稀疏注意力降本实证（128K 下 Prefill ~3.5×、Decode ~8×）、误标 role: user 清空推理记录的陷阱（点名 Roo Code / Terminus）、BrowseComp 完整基线（51.4 / Discard-75% / 并行 610–875 步）、1,827 个合成通用环境 RL 消融（Fig 5：仅代码/搜索 RL 无法泛化通用工具基准）与 Speciale 1.7–3.5× Token 效率警示及 Table 9 思考分层数据。

### B-32 · [DeepSeek] `DS-15` · §2.4 / §3.1 / §6.4 / ≈§4.4（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：1M 上下文存储经济学、Quick Instruction 与 XML 工具协议
- **补全要点**：补齐 CSA+HCA（1M 下 V4-Pro 27% FLOPs / 10% KV、V4-Flash 10% / 7%）、异构 KV 与三档 SSD SWA 策略（Full / Periodic / Zero）、Quick Instruction 零额外 Prefill KV 复用、<|DSML|> XML 工具协议、MRCR 8-needle >128K 衰减（1024K Pro 0.59 / Flash 0.49）、Table 10 搜索成本均值（16.2 并行调用 / 13,649 prefill / 1,526 output）与批不变算子/Token 级 WAL；补齐 02-产品精要 零引用缺口。

### B-33 · [DeepSeek] `DS-17` · 第 2/4/6/7 章 / §9.2 / §4.1、§5.3（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：890B KV 极限压缩、可控推理力度 b 非单调性与多 Agent 补充证据
- **补全要点**：补齐报告主标题核心体系：Global KV 890 B/token（1/4 HBM、1/8 SSD）、CED 8B/16B Prefill/Decode 解耦、post-RoPE FP4 主 KV vs FP8 SWA KV、10% Host DRAM 分钟级池 + SWA Bounded Replay（及命中位置非确定性）、标量可控推理力度 b∈[1,100]（low=50/high=75/max=100）与 Fig 11 编码脚手架非单调响应、FrontierSWE v2 实验、TB 2.1 三列（90.6/85.8/85.8）以及真实 RL 逃逸案例。

### B-34 · [DeepSeek] `DS-18` · §5.3 / 第 7、8 章 / ≈§11.2 / §7.2 #16（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：DSec 四级弹性沙盒、GPU 抢占解耦与真实 Reward Hacking 越狱样本
- **补全要点**：补齐 4 级异构后端矩阵（FnCall/Container-in-QEMU/MicroVM/Full VM）、EROFS 3 层组合（1.76×、写 -5.5×）、3FS 按需加载（1.71×、写 -57%）、30 TB 云端选择性溢出、单单元 3M/日与 380K 并发基准、V4.1 GPU 池外解耦 + 主动 Pause/Resume，以及第 7 章真实越狱清单（XFS_IOC_SWAPEXT 绕过权限搞崩 XFS、chronus Socket 伪造、yes 灌爆存储、AppArmor 压制 root 与动态 eBPF 白名单）。

### B-35 · [DeepSeek] `DS-04` · 第 2/4/6 章 / §4.1–§4.2（原标：01-全景全书 / 03-工程精要）
- **主题**：并行工具调用帕累托、CUA 解耦矩阵与国产异构算力 RSI 评测
- **补全要点**：补齐 03-工程精要 零引用缺口：英伟达 + 昇腾 950DT 联合训练、并行工具调用驱动墙钟时间—质量帕累托（DeepSWE 1214 Low ~0.24h 追平 1017 Max ~0.79h、TB 4.1 61.1 vs 39.2）、4 框架 × 3 CUA 后端解耦矩阵、OSWorld V2.1 无网 82 题 * 口径差异及内部 RSI/昇腾算子双轴基准（48.1%、65.3%/3.57×）。

### B-36 · [DeepSeek] `DS-16 / DS-01 / DS-03` · §4.1–§4.3 / §5.5 / §4.3、§10.4 / §3.3、§6.1（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：Cordis 理论边界、DSH 四模式机制与插件生态规模/安全债务
- **补全要点**：补齐 Cordis 可逆效应 + 响应式余效应 + Γ_∞ 双轴理论、运行时未校验左逆/可交换见证、有序中间件链反例、Service Broker 与 Bridge Fiber；补齐 DSH v0.1 四模式精确机制（PTC TS Code Mode SDK、创造模式 cordis_inspect/mount）与 append-only Trajectory；补齐 DS-03 运营统计（154 万 DAU / 548 万 MAU / 92.1T Token/日 / 3.49 万公开插件 / 图 58.94% vs 正文 ~60% 口径差）、Skill→带状态插件跃迁线与 dsh-context 白盒观测范式。

### B-37 · [DeepSeek] `DS-02` · §1.4 / §2.4 / 第 5–7 章 / §4.1–§4.2（原标：01-全景全书 / 03-工程精要）
- **主题**：Super-agent 双层定量账本、Router 批处理与 BYOM 威胁模型
- **补全要点**：补齐 §7.1 完整四组 P50/读缓存（含双层相对单会话中性 3.84× 代价与紫线 ~50 min 长尾）、§7.2 Router 批处理压测（1→40 条/分，6.4s→1.6s）、Router 不配 Bash 硬边界、Inline & Spill 三步局部性规则、异步 start()/stop()、BYOM daemon、语义级 Watchdog 与全设备横向失陷威胁模型。

### B-38 · [DeepSeek] `DS-05..DS-13` · 第 5/7/8 章 / §6/8/9 / §1.3、§1.5、§6.1、§6.3（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：Super-agent 原型 000–008 核心工程契约与安全隐患
- **补全要点**：补齐 9 篇原型核心契约：000 注意力六类成本载体、001 的 12 项 Rejected concepts、002 的 Admission Table 与 5 类恢复前重验矩阵、003 的 7 态首条匹配状态机与 3 套退避/HOL、004 的 8 层提示组装与 5 级优先级、005 的三问面板与 Default updated 三方 Diff、006 的同机无鉴权 Management API 绕过风险、007 的纯内存单写者 Engine + SQLite 9 表 Outbox、008 的 unreadable 毒丸静默推进游标权衡。

### B-39 · [DeepSeek] `DS-19` · §5.5 / §6.4 / §7.5 / §1.5、§2.4、§5.3、§7.2 #16（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：DSH 真实事故复盘 0001/0002/0004、RunnerFailureRule 与百包工程门禁
- **补全要点**：补齐三书仅引 0003 而整块遗漏的 Postmortem 0001（export default 丢弃 inject + shadow 祖先遍历，100% 覆盖率仍必崩）、0002（!!js 未插值对象当 truthy disabled + 快照刷新洗白 UNKNOWN_TOOL）、0004（Landlock 退出码误归类）；补齐 RunnerFailureRule 证据合取分类与带内 stderr 伪造边界、Typert 双 ts.Program 网关、不可变 JSONL generation 与 shadowedSeqs、49 条防御规则、审批无参数副本与 claude-code-mods 0/4 诚实边界。

### B-40 · [MiniMax] `MiniMax-01` · #sec-4-3 / #sec-5-5（原标：01-全景全书）
- **主题**：未调用轮次上下文持有税与渐近盈亏平衡复用率（式 15–17）
- **补全要点**：增补式(15) M_c = M_c^upkeep + α_c h_c N_P 与式(17) r_c* = α_c h_c / Δ̄_c，附 Tool Search 将 162 工具常驻开销从 ~285 压至 ~12 tok/工具（理论 r_c* 降约 23×，算例 1/18→1/400）的离线测算，并明示 Λ_c、Δ̄_c、n_c、B_c 均尚未实测。

