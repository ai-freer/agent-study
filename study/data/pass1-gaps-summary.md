# Phase 1 单篇精读汇总：现行「一全两精」遗漏与补强清单

> 汇总自 68 篇 Pass-1 结构化回报；共收集 **342 条**具体待补强/待校准点，以及 **709 个**去重外部 URL。

## 1. 架构域分布（基于已校验单篇 YAML）

| 架构域 | 覆盖篇数 |
|---|---:|
| `D1-编排与控制流` | 28 |
| `D2-循环与上下文工程` | 37 |
| `D3-检索与长期记忆` | 7 |
| `D4-工具与技能接口` | 34 |
| `D5-长程框架与运行时` | 43 |
| `D6-评测与自进化飞轮` | 22 |
| `D7-安全沙盒与授权遏制` | 37 |
| `D8-规模并发与无人值守` | 21 |
| `D9-效率与注意力经济学` | 23 |

## 2. 按目标书分组的补强点

### 01-全景全书（183 条）

| 来源 ID | 建议章节 | 遗漏 / 写浅 / 口径待补强点 |
|---|---|---|
| `Anth-01` | 1.1 | L89-L92 将“脆弱的规则迷宫与细微权衡”“高密度非结构化跨模态综合”归入“综合 Anth-01”，但这并非 Anth-01 原文表述；漏写原文最保守的起点（优化单次 LLM 调用 + 检索/示例通常已够用）及需“trusted environments”、警惕 compounding errors 的原始口径。 |
| `Anth-01` | 1.1 / 1.2 | 未收录 Anth-01 专门设立的“何时及如何使用框架”章节（直调 API 起步、抽象遮蔽底层 Prompt/响应、诱使过度复杂化、理解底层源码以免误假设），且正文未展开 10.2 索引声称已覆盖的三原则之一“透明度（显式展示规划步骤）”及 01-08 澄清循环。 |
| `Anth-01` | 1.2 | 1.2 表格压平了原文两处实用判据：Evaluator-Optimizer 丢失“人类言传反馈有效 + LLM 也能提供同类反馈”双信号；Parallelization 未注明“多考量拆为独立调用优于单次兼顾（如护栏分离）”；Routing 也弱化了“可用传统分类算法/模型替代 LLM”。 |
| `Anth-01` | 4.1 | 4.1 漏写 Anth-01 附录 2 的核心原创机制（给足思考 Token、贴近自然文本分布、消除 diff 行数预计数与 JSON 转义负担、Poka-yoke 防呆命名、SWE-bench 强制绝对路径且工具调优耗时超总 Prompt），且 L437 将 Anth-01 与 OAI-03/04、DS-01/17 并列论证“通用原语 vs 窄工具”略偏离原文语境。 |
| `Anth-01` | 1.1 / 10.1 | 未引述附录 1 总结的两类首选生产场景四特征（对话+行动、清晰成功标准、反馈闭环、有意义的人类监督）、客服“按成功解决计费”商业信号，以及编程场景“自动测试不能替代人类审查系统要求”的边界。 |
| `Anth-02` | #sec-1-4 / #sec-10-1 | #sec-1-4 第 159 行将 4×/15× 写作「实测」，而原文为线上使用量估计（In our data），且漏了「升级 Sonnet 4 > 给 Sonnet 3.7 翻倍 Token 预算」的效率倍增对照及「编程任务当前真实并行度低、LLM 不擅长实时协作」的负面边界。 |
| `Anth-02` | #sec-1-4 及第 2/4 章交叉引用 | 遗漏独立后处理 CitationAgent、主 Agent 在 200,000 Token 截断前将计划存入 Memory 的持久化机制及 02-00.webp 中的 5 类工具契约；8 条提示词原则漏了先宽后窄、Extended/Interleaved thinking 草稿纸、tool-testing agent 重写 MCP 工具描述降 40% 耗时、双层并行（3–5 子 × 3+ 工具）降高达 90% 耗时与 Console 1:1 仿真观察。 |
| `Anth-02` | 第 5/6 章及 #sec-10-2 | #sec-10-2 仅将 Anth-02 映射至第 1 章，遗漏其对第 5 章（错误级联、模型自适应报错、隐私保护型决策结构观测、同步瓶颈 vs 异步风险）与第 6 章（20 条小样本起步、单次 LLM-as-judge 反超多 judge 拆分、人工测试抓出 SEO 内容农场偏见、多轮状态变更终态评测）的贡献。 |
| `Anth-03` | 2.3 上下文工程核心规律：Attention Budget、Context Rot 与 Goldilocks Zone | 遗漏位置编码插值导致的性能渐变而非硬断崖定性、「minimal does not necessarily mean short」限定语与极简起步迭代流程、工具判别金句（「人类工程师分不清则 Agent 也不能」）、Few-shot「一图胜千言」反穷举边界原则，以及 03-01.webp 中 Claude's Bakery 客服提示词三档对照案例。 |
| `Anth-03` | 2.4 长程任务的上下文治理与「缓存 vs 动态裁剪」的平衡术 | 未收录 Anth-03 明确的三类长程技术分工判据（Compaction vs Note-taking vs Sub-agent）、Claude Code 压缩后保留「最近访问的 5 个文件」的具体经验规则、Sub-agent「数万+ Token → 1,000–2,000 Token」浓缩回传比例，以及 Pokémon 案例无记忆结构提示下自发维护笔记的现象。 |
| `Anth-03` | 3.1 非结构化知识库检索阶梯：直接入模 vs Contextual Retrieval vs Just-in-Time | 正文将 Claude Code 的 Just-in-Time 与 Hybrid 描述为「压倒性优势」，强于原文审慎口径（原文强调运行时探索更慢、需导航工程防死胡同，且指出法律/金融等低动态领域更适合 Hybrid）；同时未补录 Agent 定义收敛（引用 Simon Willison）及 Anth-03 本身无定量对照表的证据边界。 |
| `Anth-04` | 3.1 (静态大文档库的常见选择：Contextual Retrieval) | 遗漏 Embedding+BM25 (5.0%)、Contextual Embedding 单步 (3.7%, -35%) 及关键强基线 Reranked Embedding+BM25 (3.5%)；未核验 RRF（原文仅泛称 rank fusion techniques）；未列出 $1.02 成本假设（800-token chunk / 8k doc / 50-token prompt / 100-token context / Claude 3 Haiku）及未计费用；遗漏附录 I 第 5 子集 Codebases-Vague、ArXiv 上 4/6 模型重排后 Contextual 零增益及非语境 BM25 局部回退现象；未提 <200k Prompt Caching (>2x 延迟降 / 最高 90% 成本降)、提示词模板与生成侧区分 context/chunk 建议。 |
| `Anth-05` | §4.1 (L434) | 遗漏两张核心评测图中的量化实证（Slack MCP 67.4%→80.1%，+12.7pp；Asana MCP 79.6%→85.7%，+6.1pp）；误将 SWE-bench Verified（原文用于佐证工具描述 Prompt 工程）放进「Claude 自动读失败轨迹优化工具」语境；且原文未公布效率（耗时/Token）优化对照数据。 |
| `Anth-05` | §4.1 (L429-434) | 将「Agent 协同优化」并入所谓「ACI 五准则」而挤掉了原文独立的第 5 原则「工具描述 Prompt 工程」（含新员工入职心智模型与 user→user_id 参数去歧义）；同时遗漏前半部完整工作流：llms.txt/DXT 原型、强 vs 弱评测任务对照、CoT/Interleaved Thinking、五维指标、held-out test set 防过拟合及「LLM 不总是说自己真正想的（需审查原始轨迹）」。 |
| `Anth-05` | §4.1 (L432-433) | 示例口径偏差与细节缺失：可读字段原文为 name/image_url/file_type 而非 email；自编 assignee 传邮箱示例与原文 Asana user_info（错传邮箱、须传数字 ID 并指引 user_search()）相反；缺 206→72 tokens 原始核算、截断附全量聚合摘要、Web Search query 追加 2025 偏置案例、XML/JSON/Markdown 无银弹与 MCP 2025-06-18 Tool Annotations。 |
| `Anth-06` | sec-4-2（4.2 路径 A 表格与说明） | sec-4-2 将 ~77K→~8.7K 与“下降 85%”并列未注明口径不一致（按图 06-02.webp 为 -88.7%，单看 MCP 为 -95.1%），漏掉 500/3,000 Token 细项拆分；未写明 PTC 暂停/恢复协议（server_tool_use、caller 字段与 code_execution_tool_result）、mcp_toolset 级 defer_loading、Claude for Excel 案例、以及“并行独立+幂等工具才开放”和“Returns 字段文档化”两项前置条件；未提示 06-01.jpeg 封面 1.2M→146K 属于换模型且换关卡的非受控对比。 |
| `Anth-06` | sec-4-2 或 sec-10-1 | 未提示 Anth-06 所有内部评测均缺样本量 N、工具总数与方差/CI，也未记录差旅预算案例内部 50 KB+ 与 200KB 的四倍口径矛盾及 PTC 部分失败（asyncio.gather 单点超时）与逐条权限边界留白。 |
| `Anth-07` | 4.2 & 10.1 | 4.2 节 L457 将「150,000 → 2,000 Token（-98.7%）」错位归因于「2 小时逐字稿同步 / 10,000 行表格筛选」，而原文 L153 中该数字实指按需读取 `./servers/` 中 `.ts` 工具定义文件的示例，且逐字稿双程在原文 L91 单独估算为约 50,000 tokens；10.1 节 L1054 亦缺少分母与「博客示例非受控基准」口径限定。 |
| `Anth-07` | 4.2 | 4.2 节漏掉五项原文内容：search_tools 及其 detail_level 参数、条件分支树降低 TTFT 延迟与 Slack while 轮询示例、大文档跨工具复制易出错、确定性数据流安全规则（source-to-sink），以及结尾对沙盒/资源限制/监控运维开销的反面权衡与 Cloudflare Code Mode 横向引用。 |
| `Anth-08` | 4.3 (sec-4-3) | 第 471 行将 Level 1 开销写为“约几十 Token”，而原文配图 08-03.webp 标注为 ~100 / <5k / unlimited*；缺少虚拟机+Bash('cat /mnt/skills/...') 运行时机制、原文“脚本双重角色（直接执行 vs 作为文档阅读）”准则、“从评测起步+自我反思协同迭代”闭环、扁平/嵌套混合目录说明以及 2025-12-18 agentskills.io 开放标准更新；同时第 480 行将环境变量/凭据路径等延伸检查并入 Anth-08 标注，原文点名的是代码依赖、随附图片/脚本资源与不可信外联指令。 |
| `Anth-09` | 5.1 跨上下文窗口的持久接力协议：为什么朴素长跑容易中断 | 遗漏关键脚注 [^1]（两者共享完全相同的 system prompt、工具集和 harness，仅初始用户提示不同）；L527 写“Puppeteer / Playwright MCP”将后续文章工具混入 Anth-09（原文仅用 Puppeteer MCP）；遗漏 Puppeteer MCP 无法看见浏览器原生 alert 弹窗的盲区、强硬防篡改措辞、pwd 与 git log --oneline -20 示例参数；未说明原文无定量实验分数/费用及文末两项 Future work 与 feature_list.json/tests.json 命名不一致；“开机自检五步曲”与原文 3 条编号步骤+init.sh 结构略异。 |
| `Anth-10` | 5.5 (L593) | 口径偏差：5.5 L593 将消除 Context Anxiety 归于 Opus 4.6、称 V2 仅保留终态 Evaluator 且一次性建成 DAW；原文实为 Opus 4.5 已移除 Context Reset，V2 同时保留 Planner 与 Evaluator 且跑了 3 轮 Build+QA，并明确非专业 DAW；且未在此处重申 L49/L1055 的混杂因素提醒。 |
| `Anth-10` | 5.2 (L534–543) | 遗漏 V1（Opus 4.5）放弃 Context Reset 改用连续会话+SDK 自动 Compaction；将前端四维 Rubric 与全栈四维 Rubric（各含硬阈值）混为一谈；缺少 Evaluator 3 项实证 Bug 定位表、文件级通信协议、Sprint 3 的 27 条契约及 RetroForge 剩余缺陷（引导缺失、平台重叠、死路高墙）。 |
| `Anth-11` | #sec-5-3 | 仅摘录 3 组件与 4 个函数，遗漏原文配图 11-01.webp 中完整的六组件伪代码契约（Orchestration 独立层、Resources [{source_ref, mount_path}]、Tools {name, description, input_schema}、Harness 的 yield Effect<T> -> EffectResult<T>、getEvents(session_id) -> PendingEvent[]、provision({resources}) 及只追加日志 idempotent appends 约束）。 |
| `Anth-11` | #sec-5-3 | 未覆盖「Session 不是上下文窗口」整节机制（getEvents() 位置切片与回溯重读、将不可逆压缩/裁剪/prompt cache 布局下推到 Harness、引用 arXiv:2512.24601）；未展开 Pets vs Cattle 三大痛点（WebSocket 单窗口无法归因三类故障、含用户数据容器不可进 Shell 调试、VPC 耦合）、Git remote 注入与 MCP Vault Proxy 双模式（Harness 也不接触凭据），以及「多手」认知负担与跨脑移交手（pass hands）。 |
| `Anth-11` | #sec-5-3 / #sec-10-1 | 未注明 p50 TTFT -60% / p95 TTFT >90% 缺少样本量、非沙盒会话占比及容器预热基线披露，也未引用文首 Sonnet 4.5 context anxiety → Opus 4.5 上下文重置变成死重的前作动机案例。 |
| `Anth-12` | §6.1（或新增 §6.1.4） | 完全遗漏了原文四类 Agent 评测模板（Coding / Conversational / Research / Computer use）与两份 YAML 示例，缺失对话 Agent 双 LLM 模拟用户（含 alignment auditing agents）、研究 Agent 三项指标（groundedness / coverage / source quality）与资料漂移、Computer use 的 DOM vs 截图权衡（Claude for Chrome），以及任务级 weighted/binary/hybrid 三种聚合方式。 |
| `Anth-12` | §6.2（或 §6.3 前置） | 缺少原文最具说服力的实证反例与客户案例：Opus 4.5 在 CORE-Bench 从 42% 跃至 95%、METR 阈值“达到 vs 超过”语义反转、Opus 4.5 在 τ2-bench 发现政策漏洞、内部 git 历史跨 trial 污染、Terminal-Bench 漏写文件路径，以及 Descript / Bolt（3 个月）/ Qodo 案例。 |
| `Anth-12` | §6.2 末尾（或新增 §6.5） | 完全遗漏了瑞士奶酪模型六法全景对比表（Automated evals / Production monitoring / A/B testing / User feedback / Manual transcript review / Systematic human studies）及附录 5 大评测框架对比（Harbor、Braintrust/autoevals、LangSmith、Langfuse、Arize Phoenix/AX）。 |
| `Anth-12` | §6.1 L674、§6.2 L689 与 L692 | §6.1 L674 将 Eval Saturation 硬写为“95%–100%”，而 Anth-12 原文无此硬阈值（仅称 100% 属回归、SWE-bench Verified >80% 趋近饱和）；§6.2 Step 5 漏写“分维度独立 LLM-as-judge”；Step 8 漏写“专职 evals 团队管设施 + PM/CSM/销售用 Claude Code 提 PR 贡献题”及 eval-driven development（押注未来模型）。 |
| `Anth-13` | 7.2 / 7.3 | 7.2 仅抽象概括「通过沙盒外代理执行」，未记录原图 13-01.webp 揭示的本地数据面（双 Socat + Unix Domain Socket、SOCKS proxy/HTTP proxy 双协议分流、Log listener 流式回显失败信息），也未说明可自定义出站规则及开源仓库 anthropic-experimental/sandbox-runtime（可用于任意进程、Agent 与 MCP Server）。 |
| `Anth-13` | 7.2 / 7.3 / 10.2 | 7.2 与 10.2 总账均遗漏了 Anth-13 发布的另一半核心特性 Claude Code on the web（claude.com/code），包括 GVisor Sandbox、外置 Git proxy、沙盒内 scoped JWT、代理侧三步校验（JWT/分支名/仓库目标）以及代理侧代签 commit 的设计。 |
| `Anth-13` | 10.1 | 10.1 汇总「OS 双隔离降权限弹窗 84%（Anth-13）」时，未像相邻条目一样注明原文未披露样本量、分母、统计时段、默认规则基线及「安全」的量化验收口径。 |
| `Anth-13` | 7.2 | 7.2 第 805 行以改写 ~/.bashrc、~/.zshrc、Git Hooks 解释「只隔网络、不隔文件」，宜加注「例如……」以区分教材举例与 Anth-13 原文措辞（修改敏感系统文件与逃逸重获网络权）。 |
| `Anth-14` | §7.4 (第 3 点“清晰的三段式决策模板”) | 现行表述把 block rules 与 allow exceptions 混入“固定不变”侧，而原文中固定模板是评估规则/用户意图规则/判定顺序，environment、block rules（20+ 条四类）与 allow exceptions 才是带保守默认值的可定制槽位（claude auto-mode defaults）。 |
| `Anth-14` | §7.4 | 完全遗漏输入层服务端 Prompt-injection probe 及其与盲审分类器的“复合防御效应”，同时遗漏 Tier 1（进入 Auto mode 自动剔除通配 Shell/python/node/ruby/包管理 run 规则，且列表不完备）与 Tier 2（项目内文件写/改依赖 VCS 免分类器）。 |
| `Anth-14` | §7.4 (第 1、2、4 点) | 缺少多项关键工程细节与实证根因：Sonnet 4.6 选型与 Stage 1→2 共享前缀缓存命中、图 3 显示工具调用 Description 也被剥离、轨迹剥离消融结论与来源追溯代价、与 CoT 监控正交互补、17% FNR 主因是授权范围匹配错误、相对 --dangerously-skip-permissions 与认真人工审批的基线区分，以及多 Agent 回向检查仅警告不丢弃结果的不对称契约。 |
| `Anth-15` | §7.2 | 完全遗漏 Cowork 最关键的真实事故——api.anthropic.com 白名单域名外泄（攻击者 API Key 调 Files API）与 VM 内防御性 MITM 代理修复（校验 VM 会话 Token + 禁 server-side fetch 头）及“白名单 = 能力授权而非目的地过滤器”认知升级。 |
| `Anth-15` | §7.3 | 缺失 Cowork VM 的 6 项隔离机制分层（15-03.webp：Hypervisor 强制 2 项含无网络栈 vsock vs Guest 强制 4 项）、三种文件挂载模式（含 read-write-no-delete）、symlink 必须在路径校验前解析的逃逸陷阱，以及 VM 隔离遮蔽企业 EDR 后的拉取式 OTLP 权衡。 |
| `Anth-15` | §7.1 / §7.2 / §7.4 | §7.1 缺失 P(harm)×blast radius vs reward 天平与 Mythos Preview 暂缓背景且正文未带 Gray Swan 数据；§7.2 漏 3 起信任前披露漏洞细节、.claude/settings.json hook、localhost 防御与 Slack canary string；§7.3/§7.4 漏老用户自动批准约 2 倍与高频打断特征；亦漏 §Trusting what the agent reads（远程 MCP 静默变异、connector directory、假数据预演、入模前小模型代理扫描）及 §Looking ahead（持久化记忆投毒、多 Agent 信任提权、独立 vs 委托身份）。 |
| `Anth-16` | 7.5 | §7.5 L864 直接写“连云主机管理员也无法窥视”，未在同句附加原文关键前提——当前加密主机内存与加速器安全共享机制仍不成熟，过渡期内仍需依赖计算供应商维护物理数据中心与 Hypervisor 软件安全；同时未提及 Pattern Labs 合作与早期研究草图定位（无性能实测数据）。 |
| `Anth-16` | 7.5 | 遗漏两项核心工程机制：Trusted Loader 对外暴露为模型架构无关的“虚拟加速器”（virtual accelerator），以及仅接受经安全 CI 服务器签名、经过多名工程师人工审查的程序。 |
| `Anth-16` | 7.5 | 遗漏用户数据的双明文暴露点对照与 API Server 被明确划出本文范围的说明；演进方向中漏掉了“安全分类器签名才能执行推理”和“外部第三方验证代码并托管独立 Keyserver”；另 L865 将出向带宽限制与“防侧信道”并列，超出原文（原文针对的是明文权重外泄）。 |
| `Anth-17` | 6.3 怎样区分模型差异和环境差异（L697–706） | 未收录 1x→3x 精确统计检验值（错误率 5.8%→2.1%, p<0.001；得分 p=0.40）、3x→Uncapped 非对称跃升（错误率再降 1.6pp、成功率涨近 4pp）与 SWE-bench 交叉实验（227 题×10 次，RAM 5× 仅 +1.54pp）；未提及 <3pp 质疑阈值及基建噪声叠加在二项 CI（1–2pp）之上；漏掉 GKE floor=ceiling 成因、bn-fit-modify/rstan-to-pystan/compile-compcert 案例及 time limits/并发/出口带宽/时段波动等其他混杂因子；且 L699 写「模型与 Prompt」而非原文「model, harness, task set」，L704 额外加入原文未单列的「磁盘」。 |
| `Anth-18` | 8.2 / 10.1 | 缺少运行周期（两周）、Token 明细（20 亿输入/1.4 亿输出）、clean-room 全程断网与仅依赖 Rust 标准库约束、SSA IR 设计要求，以及原文内部的 Claude 4 三代门槛（Opus 4 → 4.5 → 4.6）。 |
| `Anth-18` | 8.2 / 8.4 / 1.2 模式表第7行 | 局限表述偏笼统且漏掉关键数据：未写明 x86 16-bit 输出 >60 KB 超出 Linux 32 KB 上限（ARM/RISC-V 可完全自编译）、“部分汇编/链接器”应校正为尚无完整自研汇编器/链接器且演示视频用 GCC 汇编链接器、漏掉“全优化仍不如 GCC 关优化快”、--fast 种子“单 Agent 确定/跨 VM 随机”表述微偏、漏掉 pkill -9 bash 误杀自终止插曲、6 类专职角色完整划分及文末渗透测试视角的安全预警。 |
| `Anth-19` | §8.4（L932） | 正文将“单体仓库每日合并量 2,500 → 30,000+”并署给 Anth-19、20，但 Anth-19 原文并未提及该数字；Anth-19 图 16 统计的是 API Rust 代码库双周合并量（<100 → >3,000，含非迁移工作），正文另报 API 流量增长约 1,800 倍。 |
| `Anth-19` | §6.4（L724–728） | 缺失多项关键机制与反例：2026 年 3 月渐进式局部重写失败（CPU -8%–10%，3× token 往返）及 9 月 Python 入口交接；700 个集成测试迁移审计出 >100 条弱化断言与 20 开关组合爆炸（>100 万/12 天）；Scientist/Diffy 失效双因；Fingerprint 中的 Hash、按 Build 拆分与头部 Bug A 遮蔽 B/C 效应；Outer loop 非文本特性标签分层；Web Search 硬编码被拒为 throwaway code；60 条评论入 CLAUDE.md、全库 7 处排查、每日变更扫描及人类从内环→接缝→边缘的三级迁移。 |
| `Anth-19` | §8.4（L954）与 §10.1（L1056） | 图 15 三项收益未区分口径与混杂因素（单区域 CPU / 全生产内存 / 较短周期客户 Claude Code 中位 TTFT，且 TTFT 在仍几乎全在 Python 上时已先行下降）；图 6 的 99.6% 未注仅限输入路径、样本扩大、剔除 6 个误导日、中途最低 6.5%。 |
| `Anth-19` | §6.5（L756） | 补充了测试/请求分母差异，但遗漏“测试集每例等权，线上高频单一 Bug（如 JSON 转义 emoji）按触发请求数重复放大”。 |
| `Anth-20` | §8.4（Scion 架构细节） | 缺少控制面与对象面分离、scion-daemon/scion-cache/scion-server 同构 RPC 与强制逐级隔离防雪崩机制（图 20-04.webp），缺少 Derived Data 统一递归框架及 Ref 单行 Spanner CAS 解耦，也缺少图 20-06.webp 的逐项中位加速比（含单变更请求 34 min→3.7 min、日省 11k/85k/195k 小时）与正文「两个数量级」vs 图表 CI 中位 ×8.0–×8.8 的口径张力。 |
| `Anth-20` | §8.4（规模化开发与人类角色） | 未收录「Superfans」组件级值守 Agent、放弃全局锁 Merge Queue 转向 post-merge/pre-deploy 测试与快速冲突修复、迁移期工程师对 Claude 说「不」的两个反例（线性扫日志替代 Antique；对抗式审查过度防御），以及不迁出 Git 时的三条渐进改良路径；另 §8.4 行 932 将「80% 以上代码由 Claude 编写」并列归于 Anth-19/20，但 Anth-20 原文并无 80% 数字；专题导读 Anth-20 英文题与发布日期也有误（应为 Redesigning source control at Anthropic，2026-10-13）。 |
| `Anth-21` | 5.5 (L595) | 事实口径偏差：现文写 FLT 将 Prove2Me 替换为“Git + 简单队列”且笼统称吞吐与完成度跃升；原文实际是 Git + 共享 SQL 数据库（自建 5 类表供 1,000 Agent 读写），指标为更快且输出 Token 为 1/3，且漏写“复用前轮部分证明 + 模型升至早期 Fable 5.2”的双重混杂因素。 |
| `Anth-21` | 0.2 / 5.5 / 10.1 | 遗漏四组关键实证数据/机制：验证仪式 +~23%（44 张工单）、强制委派专项子代理 +~55%（FIG 6）、6k vs 40k 无硬拦截软倒计时后段工单 37/90 (41%) vs 90/90 (100%) 与无人接手交接笔记（FIG 8）、助推词“be extra careful”+~11%（FIG 9）及 effort 参数替代。 |
| `Anth-21` | 5.5 / 10.2 (L1090) | 缺少 claude-api Skill 审计命令清单（/doctor prompt-audit、/claude-api prompt-audit、/claude-api harness-audit）、8 项人为植入反模式示意收益（-23% 成本/+0.8 pt）及无人值守问题上报工具证据回流机制；10.2 未注明仅 8/9 反模式纳入合成审计且 Reasoning scaffolds 与 No sense of time 无定量数据。 |
| `Anth-21` | 2.3 (L260) | 引用归属偏宽：L260 将 Anth-21 与 OAI-02/Anth-23 并列为“入口文件目录地图”，但原文实为删除 Claude Code >80% 系统提示词并改写为上下文判断（以及审计 CLAUDE.md/skills）。 |
| `Anth-22` | #sec-1-4（及书末索引 L1091） | 原文列出大型组织多 Agent 的 5 类失效模式（含 Latency 及某客户单主循环运行时约快 2 倍的实测口径），但 §1.4 标题与书末索引 L1091 均写成「四类/四大失效」，遗漏了 Latency 项及 ~2× 实测数据。 |
| `Anth-22` | #sec-1-4 | §1.4 总结的第三条保留子 Agent 条件（「权限分区和模型选型」）混入了其他篇目视角，漏掉了 Anth-22 原文 L48 明确写的第三条判准（「工具选择困难或系统提示词存在冲突指令」），且未交代 Anth-22 主张将普通用户权限校验下沉到工具内返回明文拒绝。 |
| `Anth-22` | #sec-1-4 | 未收录原文 L138–L140 的真实折叠回归案例（示例客服 Agent 折叠降延迟后，主 Agent 握着订单工具跳过物流专家确认送达日期，且 2 次运行仅出现 1 次），也未强调「核查任务翻转（flips）+ 重复运行」纪律。 |
| `Anth-22` | #sec-1-4 | 未注明 Anth-22 L76 明确的模型代际前提（Opus 4.5 起单循环跃迁，Opus 5.5 / Fable 5.1 无法关闭 thinking，僵化多 Agent 结构往往阻碍迁移到新模型）。 |
| `Anth-23` | 7.3 按用户画像选择遏制模式与云端四重零信任沙盒 / 7.4 破解审批疲劳 | 缺少 autoMode 四字段配置（environment/allow/soft_deny/hard_deny 及保留 "$defaults" 陷阱）、classifyAllShell: true、/auto-mode-setup、claude -p --permission-mode auto、对话边界 Compaction 后丢失风险；以及云端四项配置与硬限制（None 仍可达 Built-in/Secrets、私有代码须关 Allow package managers、Setup script <5min 缓存且 Web 失败仍启动、部署密钥迁 GitHub Environment、CI 禁挂条件因 skipped 算 passed、不支持 API key/ZDR/CMEK）。 |
| `Anth-23` | 4.3 Agent Skills 工程 / 8.4 当每天合并的改动超过三万次，人还要审什么 | §4.3 仅挂接 Anth-23 编号未展开 /verify 技能（零配置、无屏纯测试数据、软指令可被跳过）；§8.4 漏掉验收测试云端可被脚本篡改须合并前 git diff、REVIEW.md 仅部分评审器自动读默认分支版且降严规则须分支受保护、Claude 可用用户身份关闭未修对话、Claude Ship 三件套（Approvals observe mode 与策略须点名 Code Review）、/ship vs /steward、Projects 并发软上限与默认 Opus 成本、Thread 全连接器暴露与默认 Auto-fix、以及 gh 扫 50 PR 缺陷沉淀飞轮。 |
| `Anth-23` | 2.3 上下文工程核心规律 | 缺少指令审计诊断工具链（/doctor prompt-audit 只审不改、/context 测空间、effort level 替代 "think hard"），以及将硬规则迁出后仍须在 CLAUDE.md 保留一句平实句子以供 Auto mode 与 Project Thread 读取的跨组件协同细节。 |
| `Anth-24` | §3.3 | §3.3（L360–365）将“四类记忆分类（偏好/反馈含Why+How/项目状态/禁存可推导状态）”与“相对时间词规则”直接置于 Anth-24 名下，但 Anth-24 原文并未列出这两项内容，存在归因混杂。 |
| `Anth-24` | §3.3 | §3.3（L367–371）遗漏 CL-Bench 五代模型闭环阶梯（Sonnet 4.6 未检验猜测 → Opus 4.7 单文档标记 → Sonnet 5 核分纠错 → Opus 5 首次完整闭环含依据与陷阱 → Opus 5.5/Sonnet 5.5）；且 L370 把 Fable 5 与 Opus 5.5 合并写为 9 文件/4 徽章，而原文仅指明 Fable 5 为 9 文件/4 徽章、Opus 5.5 为采取类似策略并通关。 |
| `Anth-24` | §3.3 | §3.3（L373–385）完全遗漏 Dreaming 的第 4、5 项功能与关键实验：LAB 收购合同多 Agent 并发写共享表覆写丢数（41/57=72% → 反思改指令为一合同一页单写者逐字引用 57/57=100%）、二次 Dreaming 巡检修复 9 条断链并新增 3 页（含索引）；另漏掉了 Stainless 中 Wiki+Search 初期 54%→成熟 61% 的中间锚点、Opus 5 + 128 会话 shared log 协调机制、Mt. Moon 导航工具未显示单向落差的复合盲区（及 No memory 也未过山）、博尔赫斯地图膨胀作为 LAB 真实失败案例的定位，以及结尾三大未决张力。 |
| `Anth-24` | §10.1 | §10.1（L1053）量化总账缺少 LAB 收购合同 41/57 (72%) → 57/57 (100%)、Wiki+Search 54%→61%（vs 纯搜索 53%）、Sonnet 4.6 加提示后接近翻倍及 Sonnet 5 主动读记忆 9/10。 |
| `Anth-25` | §1.3（第 116–124 行）及索引表（第 1094 行） | 将 Anth-25 的模式压缩为三条模板，把 /goal 混写成 Goal + Independent Verifier，且索引误写为“静态 DAG vs 动态工作流（/goal）”（原文对比的是 Agent SDK / claude -p 通用静态脚本 vs Opus 4.8 按任务写的 JS 工作流）；遗漏了 6 大原生模式中的 Generate-and-filter、Tournament、Loop until done 与 Fan-out-and-synthesize 屏障语义，也未说明 JS 三原语及三类单窗口失效模式。 |
| `Anth-25` | §1.1（第 76 行）及参考文献索引表（第 1094 行） | 索引表仅映射第 1 章，遗漏了对第 2 章（三类单窗口退化）、第 4 章（JS 工作流以模板形式封装进 SKILL.md）、第 7 章（FIG G Quarantine 隔离模式）和第 8 章（/loop 持续分诊、并发 worktree 禁重型命令）的映射；§1.1 亦未突出模型现场生成确定性 JS 编排代码的混合层定位。 |
| `Anth-26` | 8.1 从自动简报中提炼六项检查（Anth-26）及附录索引 L1095 | 将编者延伸的“Draft-first 草稿先行 / 人工审批门控”与“连续多轮零产出/成本漂移心跳告警”混写进 Anth-26 铁律与附录 L1095 索引，而原文参考实现明确为 bash 默认无审批直发 Slack，且未设计多轮零产出心跳告警。 |
| `Anth-26` | 8.1 从自动简报中提炼六项检查（Anth-26） | 仅以“原文还讨论了时区、预算和发布前复查”带过，遗漏原文六条核心规则中的 Verify 发前实时复核（含“1 条陈旧 > 10 条漏报”信任不对称、禁手拼链接）、只读 preferences 每次重读且不可读即停机、MCP 失联时会话仍启动但缺少工具的根因、budget_reached 暂停伪装成安静、state 跨运行记忆投毒残余风险及 Slack 读写同 Token 例外。 |
| `Anth-26` | 8.1 第 3 条（L903） | 第 3 条写“立刻冻结游标推进并触发告警”，而 Anth-26 原文实际降级协议是仅冻结失败信源的书签、其余可用信源照常输出简报，并在简报末尾用一行标出不可读信源。 |
| `DS-01` | §4.1 / §4.2 | 仅引用 DS-01 的极简模式，未收录官方截图披露的 PTC 模式（TypeScript Code Mode SDK）与创造模式（cordis_inspect 只读自省 + cordis_mount 临时插件分区）精确机制，也未注明极简模式原始双工具为持久 bash 与 str_replace_editor。 |
| `DS-01` | §5.5（或运行时与日志章节） | 索引仅标注「运行模式与插件组合」，未收录 DS-01 的第三大核心支柱——仅追加（append-only）会话事件流与 Trajectory 双层可观测契约（Duration/Turns/Calls 三泳道、5 类日志来源标签、Summary/Payload/Result/Schema/Timing 检查器与 CONTEXT 快照覆盖语义）。 |
| `DS-02` | 1.4 架构复核：何时把 Subagents 折叠回单主循环 | 未展开 Router 不配 Bash 的硬边界、Router 与紧耦合 Agent Team Lead 的概念区分，以及单 Router Prefill 批处理（Batching）机制与延后 Sharding 权衡。 |
| `DS-02` | 2.4 长程任务的上下文治理与「缓存 vs 动态裁剪」的平衡术 | 仅一句话提及 Inline & Spill，缺失三步局部性渐进规则（最少 ID+摘要 → 内联关联 ID 与时空相邻如前 50 字 → 超限 Spill 截断留续读）与链式召回引用图工具契约（read_trigger/read_thread/read_worker）。 |
| `DS-02` | 6.4 工业级验证闭环：Oracle 差分、三层嵌套环与自动化改进飞轮 | §6.4 缺失 §7.1 四方案完整量化表（2323万/3177万/605万/1082万读缓存 Token、全部 P50、优先委派紫线 ~50 分钟长尾及去直通 Router 决定 +30%），且完全遗漏 §7.2 Router 批处理压测（1→40 条/分，batch 1.0→2.8，单次 2.5→3.9s，单决定 6.4→1.6s）。 |
| `DS-02` | 第 5/7/8 章（及 L1132 总表映射核对） | 总表 L1132 标第 8 章但正文第 8 章零引用 DS-02；第 5 章遗漏异步 ReAct Loop（start/stop）、BYOM 端侧无状态 daemon 与语义 Watchdog Control Loop；第 7 章遗漏 §8.4 云端失陷波及全部端侧设备的信任假设与凭据不入上下文；第 8 章遗漏单人 3–5 活跃 Session 上限、投机执行静默原则与 IM ≤ 100 词规范。 |
| `DS-03` | 5.5 模型升级时的检查：Unhobbling（line 622） | 将 DS-01 与 DS-03 合并表述为“将通用能力乃至 Agent Loop 纳入插件体系”，但 DS-03 原文仅表述“一切皆插件”及“内置功能可被第三方插件替换”，并未提及 Agent Loop（来自 DS-01/DS-19），联合引用归因偏宽。 |
| `DS-03` | 4.3 Agent Skills 工程（line 482–487） | 仅引用 DS-03“约 60%”做复用成本提醒，漏掉了 dsh-guizang-design 展示的“无状态 Skill → 带持久化状态/工作流/渲染器插件”的跃迁证据，也未记录完整统计图表、GitHub/npm 去重重合度、58.94% vs 约 60% 口径微差及规划中的安全机制缺口。 |
| `DS-04` | 第 6 章（评测基准与污染治理）与第 7 章（§7.4/§7.5 索引修正） | 索引 L1134 仅概括为“电脑操作与提交边界”，且自动映射挂在 7.5 机密推理下易误导；同时漏收 OSWorld V2.1 无网 82 题防污染注脚及 MiniMax M4/K3.1 Pro 未标星号的口径不齐实证，以及 Internal-RSI-Infra-Bench / Internal-Ascend-Kernel-Bench 双轴 RSI 评测。 |
| `DS-04` | 第 2 章（效率与帕累托）或第 4 章（工具与 CUA 接口） | 未收录 V4.1-Flash-1214 的并行工具调用时间—性能帕累托数据（DeepSWE v1.1 与 Terminal-Bench 4.1 的 Low/High/Max 档位对比）及 4 框架（DSH 0.3.0-rc2/Codex/Claude Code/OpenCode）× 3 类 CUA 后端（DSH CUA/Trycua/Codex CUA）的解耦生态。 |
| `DS-05` | 8.4 待办、通知与交接各自解决什么（及 10.2 总账 L1135） | §8.4（L959）将 DS-05 与 DS-10 并列概括为「把待人决定的事排在健康状态和历史之前」，仅摘录了 L21 一条子条款，漏掉了六类注意力成本载体（L7）、按影响而非工作量停机（L14）、单次确认/静默执行/原会话短回复/一次一结构化问题（L12–L13）、绝不为避免提问绕过限制（L15）以及日常账号归责与禁止补发解释消息降噪（L26–L31）。此外总账 L1135 将标题简写为「000 产品理念」，建议注明英文原题 000 Philosophy 及「主动型 Agent 的设计理念」。 |
| `DS-06` | §3.3 跨会话长期记忆系统的完整架构与「梦境整合（Dreaming）」 | L390 将「防单次『先别发』固化为长期偏好」归于 DS-06/DS-07，但 DS-06 本身不讨论长期记忆，只提供执行域内的作用域隔离结构（上下文订阅不赋权、多 Ticket 共存同 Thread、Mandate 绑定单单），需澄清归因边界 |
| `DS-06` | 第 5 章 / 第 7 章 / 附录 L1136 | 附录 L1136 仅将 DS-06 映射到第 1、3、8 章，漏标第 5 章（Ticket/Assignment 解耦、三大聚合、Source 游标）与第 7 章（两层 Eval、Mandate 不可变、无跨端映射、策略变更不取消在途工单），且未收入极具价值的 12 项 Rejected concepts 反例清单 |
| `DS-07` | §7.5 | §7.5 仅概括“策略收紧不立即撤销运行中 Ticket”，遗漏 Policy version 变更会丢弃在途 Eval 并向受影响存活 Ticket 发 policy-changed Input、Mandate 仅允许三种变更（accept/人工 stop/重验失败）、以及恢复前重验的 5 类来源矩阵与重验失败静默分流语义。 |
| `DS-07` | §7.5 / §8.4 | 未收录 Admission table（3 单元格×接收范围、Feishu/GitHub 差异、CI 仅末列、名单外 explicit 单元格覆盖 follow-up 规则）及“使用普通账号的自动化评审员在宿主眼中等同人类、需靠 team prompt 标识”的陷阱。 |
| `DS-07` | §3.3 | §3.3 写浅了所有权细节，未覆盖多 Ticket 共享所有权须全员交回才进入新 Eval、Ticket 结束释放未读 follow-up、移除 Subscription 不解除所有权以及 Context-only subscription 不唤醒已结束 Ticket。 |
| `DS-07` | §8.4 | §8.4 遗漏 ignoredFromCard 捷径、Eval 送达主会话才起算的计时起点与 3 次超时记 unavailable、1h evals 健康窗 vs 面板 24h 四条件注意力漏斗，以及 Eval never waits 原则。 |
| `DS-08` | 5.3（或第 8 章调度与监督） | 仅在 5.3 重启对比表占 1 格（约 60 字），遗漏 7 阶段首条匹配状态机、+1 人工优先并发槽位、Shell(5s/60s/30m/handoff豁免)与子代理不对称生命周期、PR 分支末段归属/多 PR 关闭/dropped 静默终止规则，以及禁用命令与 auto-merge 的非安全边界声明。 |
| `DS-09` | §2.4 / §7.5 | 仅在 §2.4/§4.1/§7.5 点到 Policy 末段重建与提示词不代替运行时检查，未收录 8 层系统提示组装顺序、主会话与 Executor 的上下文隔离（admission/policy 仅主会话，AGENTS.md/DSH 编码提示/推断限定仅 Executor）、完整 5 级优先级（含第 3 级主动 Ticket 匹配规则 > 第 4 级团队小节）及外部文本永为数据。 |
| `DS-09` | §4.1 或 §4.3 | 未收录 15 个内置覆盖键与 3 个动态模板强制占位符、工具描述/notices/cards 锁死在代码的边界，以及无人值守 Executor 排除 ask_user_question/present/plugin_manager 的工具裁剪细节。 |
| `DS-10` | 8.4 当每天合并的改动超过三万次，人还要审什么（#sec-8-4） | 8.4 节仅用一句话提及 DS-05、10 的排序原则，缺失完整六标签页职责、One place per concept、Ticket 五阶段 MECE 分区、Settings → Eval 准入表三维解耦，以及 Delivered to Ticket / Evaluate again（三类无有效判定条件）/ Retry 恢复机制。 |
| `DS-11` | 7.5 与第 8 章运维/部署小节 | 7.5 仅一句带过 DS-11 沿用操作者权限，缺少「账号包装（Credential Wrapper）≠ 进程隔离（OS Isolation）」分层概念，以及 Setup 变量剥离、面板/工具权限不对称、SQLite 单向迁移与 5 分钟优雅停机等原型取舍；索引仅标第 7 章，可同步关联第 8 章运维内容。 |
| `DS-12` | 5.3 元框架解耦（或新增原型架构小节） | 仅在对比表一句话提到 DS-12 的 Outbox 边界，漏掉了 Engine 纯同步核心、单写者矩阵、5 个角色 Pick 接口切片、afterCommit、SQLite 9 表 + 生成列索引（及只增不删局限）、Effects 6 类副作用并发/退避/队头阻塞契约与 inputsDelivered vs inputsRead 区分。 |
| `DS-12` | 5.4 Harness Engineering | 未收录 DS-12 的 4 个 CI 机械化护栏守护测试实例（tests/model-surface.spec.ts、tests/docs.spec.ts、tests/store.spec.ts、tests/class-docs.spec.ts）及运行时 noWait 硬守卫。 |
| `DS-13` | §8.4（或 §8.1 与第 5 章运行时契约处） | §8.4 仅用半句话提及 DS-13「给来源定义稳定的消息和讨论标识」，缺少先入库后推游标、unreadable 毒丸推进权衡、scope 纯 meta 过滤保留 reason、channel.send 三态契约（sent/gone/throw 退避）、channel.thread 失败 3 次放行、meta/text 不可信及 tests/store.spec.ts 与 tests/docs.spec.ts 门禁。 |
| `DS-14` | 2.4（或第 2 章新增注意力效率小节） | 完全遗漏 DS-14 第一大核心架构突破 DSA 的两阶段持续预训练（2.1B + 943.7B tokens）与 H800（$2/GPU-hour）128K 推理降本实证（Prefill 约 3.5×、Decode 约 8× 降幅及短序列 masked MHA 交叉点）。 |
| `DS-14` | 2.4（L288 附近） | 正文未写入 DS-14 §3.2.1 的 Role 契约失配反模式与具体框架警示（Roo Code、Terminus 用 user 消息模拟工具回包会触发清空历史 thinking，官方建议改用 non-thinking；Terminus non-thinking 39.3 vs Claude Code thinking 46.4），该核心坑目前仅存于 00-核心资料索引.md。 |
| `DS-14` | 2.4（L288 附近） | 对 §4.4 BrowseComp 上下文管理实验交代过简：漏了无管理基线 51.4（20%+ 超 128K）、Discard-75%（图目测 54.3–57.6）、并行基线 Parallel-fewest-step（图目测需 ~610–875 步才达 ~67.3–68.5）及「仅报 Real Steps 未报真实 Token/API 费用」的方法学边界。 |
| `DS-14` | 第 6 章（评测与数据飞轮）及 L1144 索引 | 完全遗漏大规模合成环境管线（Table 1 共 85,267 条任务、1,827 个 solution 禁直读数据库 + Python verification 的环境）及 Fig 5 核心否定结论（仅代码/搜索 RL 几乎无法迁移至通用工具基准），另缺 HLE 模板敏感性（1.2 分）与冗余自检撞 128K 的评测警示。 |
| `DS-14` | 第 4 章或第 6 章 | 缺少 Appendix C Table 9 的 Non-thinking vs Thinking 分层实证（SWE 仅差 1.0–1.3 分，而 MCP-Mark/Tool-Decathlon 差 9.6–11.5 分）与 Table 3 中 V3.2-Speciale 低 token 密度警示（输出 token 为 Gemini-3.0-Pro 的 1.7×–3.5×）。 |
| `DS-15` | §2.4 长程任务的上下文治理与「缓存 vs 动态裁剪」的平衡术 | §2.4 L288 引用定位微偏（BrowseComp discard-all 实出 §5.3.1 p.37），遗漏 Terminus 等用 user 消息模拟工具无法触发工具思考路径的关键前提（§5.1.1 p.31–32），未收录 CSA/HCA 与 SWA 8× 体积及三档 SSD 落盘（§3.5.2）、Quick Instruction KV 复用（Table 5）与 MRCR 128K 后显著衰减曲线（Fig. 9）。 |
| `DS-15` | §6.4 / §10.1 工业级验证闭环与时效性实证基准汇总 | §6.4 与 §10.1 未补入附录 B Table 10 成本数据（Agentic Search 均值 16.2 并行工具调用 / 13,649 prefill / 1,526 output vs RAG 10,453 / 1,308），也缺少 TB 2.0 原始 vs Verified（67.9% vs ~72.0%）环境噪声说明、HLE w/ tools 垫底（48.2%）、Table 14 负于 Opus 4.5（45.9% vs 52.0%）、R&D 30 题（67%）/ N=85 调研、Token 级 WAL 防长度偏差与 DSec 轨迹快进。 |
| `DS-16` | 5.5 模型升级时的检查：Unhobbling（给 Harness 松绑与定期修剪） | 现文将“按依赖关系处理组件重载”笼统归于 DS-16 §5.2.2，存在章节错位：§5.2.2（HMR）依据的是静态 import 图做接受/拒绝分类与事务性缓存回滚，真正的运行期组件依赖响应式重载位于 §5.1.2–§5.1.3（Algorithms 2–5）；同时漏掉了核心形式框架（Γ∞、观测等价 ≃k）、运行时不校验逆/可交换性见证（§5.1.1）、有序中间件链等不可交换反例（§3.4.2），以及 Koishi 为 v3 观察而非 v4 受控基准、自演化 Agent Harness 仍属未来验证（§5.3、§8）。 |
| `DS-17` | 第 2 章（Agent 循环底层机制、上下文工程与 Prompt Caching 经济学） | 完全遗漏报告主线 KV Cache 压缩体系（890 bytes/token、1/4 HBM、1/8 SSD、CED 8B/16B 激活解耦、CSA2 三模式、分层稀疏索引器、post-RoPE FP4 主 KV vs FP8 SWA KV、10% Host DRAM 分钟级池与 SWA Bounded Replay 优雅降级）。 |
| `DS-17` | 第 2 章 / 第 4 章（成本与预算控制） | 缺少可控推理力度 b∈[1,100]（low=50/high=75/max=100、指数长度惩罚）以及图 9 前载收益规律与图 11 编码脚手架 Pass@1 非单调响应实证。 |
| `DS-17` | §4.1 工具设计的第一性原理 | §4.1（L438）表 4 仅引 DeepSWE v1.1 三列（72.6/70.5/67.6），未并列 Terminal-Bench v2.1（90.6/85.8/85.8）、未覆盖 6 大家族 8 配置全景（mini-SWE 74.2/90.3 最高），也未补附录 B.1 精确工具数（Standard=26、PTC=run_code+24）与表 5 的 Claude Code 四版本波动（68.4–69.8 / 87.3–88.4）。 |
| `DS-17` | §6.4 工业级验证闭环 | §6.4（L744）漏掉第二项多 Agent 基准 FrontierSWE v2 (no-gpu)（Mean@5，1h 13.50% vs 10.50%、20h 32.90% vs 28.20%）、ProgramBench 计划 516 次 rollout、fresh/fork 与 lead-only interrupt 原语，且 L737 对 §5.1（问题，环境，验证器）三元组与多 Agent 造题审计写得偏浅。 |
| `DS-17` | 第 7 章（安全沙盒与授权遏制） | 第 7 章未纳入 DS-17 §5.1.3 与 §5.3.1 记录的真实 RL/评测逃逸案例（XFS 权限漏洞、AppArmor 非法内存访问、包镜像泄漏答案、删关键二进制/文件系统、CyberGym 断网去历史后反编译 Ubuntu 核心包）。 |
| `DS-18` | 5.3 元框架解耦（Meta-Harness）：大脑、双手与会话三元分离 | 5.3 仅用一句话区分“训练作业重连 vs 业务消息送达”，遗漏 V4.1+ Worker Container + Agent Sandbox 移出可抢占 GPU 池（对比早期 command-log replay）及容器/MicroVM 主动 Pause/Resume 机制。 |
| `DS-18` | 第 5 章新增小节（或并入 5.3 与第 8 章规模并发） | 整块缺失 4 后端异构矩阵（FnCall+MIG / Container-in-QEMU / Firecracker / Full VM+DXVK）、aether/chronus 代理、三层可组合 EROFS 分层（O(m·N)→O(m)、1.76× 加速、5.5× 写降）、3FS 按需加载（1.71×、−57% 写）与云端 80% 触发选择性卸载，以及单单元 160 节点/3M 日活/380K 并发/5,000+ 创建/s 基准。 |
| `DS-18` | 第 7 章（纵深安全遏制、沙盒隔离与真实越狱复盘） | 第 7 章（纵深安全遏制与沙盒隔离）完全未引用 DS-18，缺失真实生产越狱/作弊样本（chronus Socket 伪造 RPC、覆写 /bin/bash、XFS_IOC_SWAPEXT 搞崩 XFS、Go proxy/端口扫描、grep /proc/kpagecgroup 内核崩溃、yes 灌爆数十 GB stdout）与 AppArmor 压制容器 root、动态 eBPF 白名单、多级嵌套 IAM 委托。 |
| `DS-19` | §5.5 / §6.4 / §7.5（及附录） | 三书高频引用 postmortem 0003（3081 GUI 验收），但完全遗漏同样具普适价值的 0001（export default 丢弃 inject 与 shadow 祖先遍历陷阱，100% 单测覆盖率仍线上必崩）、0002（!!js 未插值对象当 truthy disabled 且被快照刷新洗白 UNKNOWN_TOOL）与 0004（共享 stderr 前缀导致 Landlock 退出码误归类及 SEARCH_FAILED 吞噬 SANDBOX_UNAVAILABLE）。 |
| `DS-19` | §4.1 / §5.5 / §8.4 | 只概括 DSH“一切皆插件”，未纳入 Typert API Gateway 的 Host/Client 双 ts.Program 隔离、编译期 codec、ctx.remoteAccess.decide() 先于 lookup 防未授权激活 Agent、热卸载不降级回 SRC，以及 defensive-patterns 提炼的五条规则思想与 49 条评审红线。 |
| `DS-19` | §2.4（L283） | §2.4（L283）将 DSH 机制简写为“动态上下文快照变化或被压缩移除时追加到保留历史之后”，混淆了两条不同路径：系统提示词头节点在压缩摘要后经普通 system/message 清空增量并重建头节点，而运行时上下文快照才以带来源 user/message 追加到保留历史后而不触碰 system/message。 |
| `Goog-01` | §1.2（L99–111）及第 10 章索引（L1118） | 索引 L1118 将 ReAct 与 Human-in-the-loop 统称为“两种交互模式”不够精确；§1.2 合并了 Loop、Review and critique 与 Iterative refinement，遗漏了父子继承关系与三角色 session state 闭环（Generator → Quality evaluator → Prompt enhancer）；Swarm 行淡化了不负责编排的 dispatcher 定位与不收敛风险（同行内混有“18 并行”与“16 并行”不一致）；§1.2 未纳入多 Agent 治理三件套（尤其 Agent Registry）。 |
| `Goog-01` | §1.2 或 §5.3（L562 Google 四阶梯 ADK 段落） | 虽在 L562 提及 ADK，但完全遗漏了 Goog-01 对 ADK 三类工作流原语的官方划分：Graph-based workflows、Dynamic workflows（命令式控制流 + typed outputs + 自动子节点 checkpointing）与 Collaborative coordination workflows（自动为声明的子代理生成 delegation tools）。 |
| `Goog-02` | #sec-2-1（L213） | L213 将 goog-02 与 oai-01 并列称「把 Agent 的核心循环拆解得极其透彻」并紧接 O(N^2) token 累加公式与缓存算例；但 Goog-02 原文完全没有 token 级成本公式、前缀缓存或微循环计费拆解，仅提供概念级四步循环说明，属引用口径过强。 |
| `Goog-02` | #sec-5（L512） | L512 将「AI Agent = LLM + Agent Harness」等式同时归给 goog-02 与 goog-07，同句并提 Prompt and Pray / Lazy Prompter；Goog-02 原文从未出现该等式及这些术语，需拆分核实并单独归因。 |
| `Goog-02` | #sec-1-1 与 #sec-5 | 附录 L1119 标注 Goog-02 贡献「传统编排框架分工边界（第 1、2、5 章）」，但正文未展开「开发期编排框架 vs 运行时 Harness」对比表，也未收录 FAQ #2「基础 Chatbot 不需要完整 Harness」边界、两阶段部署梯度（无服务器容器原型→带监控/追踪/模拟评测/治理的编排平台）及五类 Google Cloud 企业参考模式。 |
| `Goog-03` | 1.1 精确界定：非 Agent、Workflow 与 Autonomous Agent | 1.1 节第 89 行将「何时值得引入 Autonomous Agent」的三条落地判据（路径不可预先穷举、脆弱规则迷宫、高密度非结构化跨模态综合）归因给 Google Cloud（01、03），但 Goog-03 原文并未提出这三条判据，也未讨论 Workflow 与 Autonomous Agent 的取舍成本。 |
| `Goog-03` | 6.1 Agent 评测解剖学：概念、三类 Grader 与概率指标 | 6.1 节第 658–662 行将 Anth-12 与 Goog-03 合并署名，随后直接导出 Task/Trial、三类 Grader、pass@k/pass^k 及「主评分必须锚定 Outcome 而非僵化比对工具调用序列」，但这些均非 Goog-03 内容；Goog-03 强调的是「聚焦 Trajectory 而非仅看最终答案」及四维轨迹检查（含适时澄清追问），二者张力被混并淡化。 |
| `Goog-03` | 第四章 / 第五章 / 附录资料清单（第 1120 行） | 正文未展开 Goog-03 对 MCP（external data sources and stateless tools）与 A2A（跨框架能力发现、交互协商、结构化消息交换）的明确分工，附录第 1120 行也未提示 Goog-03 是无源码/无定量实验的导航总览博客且附有 Update (September 2026) 注记。 |
| `Goog-04` | §3.2 企业结构化数据的「近 100% 准确率」上下文工程（#sec-3-2）及 §10.2 总账（L1121） | §3.2（L347–L350）将 Goog-04 概括为「两层核心制品：Schema Ontology 与 Query Blueprints」，把第 3 条位置给了 Goog-05 的 Knowledge Catalog，完全遗漏 Goog-04 原文 L74 明确列出的第三支柱 Value Searches（及 "Westwod" 误拼与经纪公司/城市双重实体碰撞示例）；§10.2 总账 L1121 同样遗漏 Value Searches 与 QueryData。 |
| `Goog-04` | §3.2 企业结构化数据的「近 100% 准确率」上下文工程（#sec-3-2） | §3.2 未区分 Query Blueprints 中 Templates（整句意图↔完整参数化 SQL，高准确率与可解释性但低灵活性）与 Facets（原子意图↔带别名约束 SQL 片段 T."price" BETWEEN $1 AND $2，用于多条件自由组合），也遗漏了用数据库存储过程（school_score）固化 A/B 实验排序权重与用 Gemini CLI 从示例生成 JSON 蓝图的路径；且 L347 的「EMEA 净营收」是本书自拟示例而非 Goog-04 原文（原文为房地产租户入驻五步流与房源/学区搜索），建议注明来源区分并补齐 QueryData 及四款支持数据库。 |
| `Goog-05` | sec-3-2 | 遗漏 Context Sets 的三大关键设计：同一术语（如 net revenue）可在 Sales/Finance 多域合法并存、静态绑定与 Search 动态检索双模式、IAM 管控 Context Set 与底层数据既有权限双层分离，以及 Open Knowledge Format (OKF) 开放格式导入导出。 |
| `Goog-05` | sec-3-2 | 写浅 5 类富化制品、非结构化连接器列表、4 类交互失败信号、自定义 Evaluation Set 端到端测试、Knowledge Studio 运行监控（Token 用量/时长/邮件通知），且未标注两项核心能力处于 preview 状态。 |
| `Goog-05` | sec-6-4 / 附录 D | 未收录原文开头的内部基准宣称指标（nearly 4X 准确率、up to 33% 延迟降低、up to 75% Token 节省）及其无公开方法学/分母/离线开销披露的边界；同时附录 D 标称对应「第 3、6 章」但第 6 章（含 sec-6-4）正文实际未引用 Goog-05。 |
| `Goog-06` | §7.3 或 §8 | 缺失三层持久化存储分层（Ephemeral Scratch / Read-only Shared 与宿主机控凭据 GCS FUSE / Persistent Workspace，及 Hyperdisk 双加密）与“高密度下磁盘挂载槽位先于 CPU 耗尽”的容量瓶颈。 |
| `Goog-06` | §8 或 §10.1 | 缺失全球化错峰调度与统一可互换硬件池三机制（策略感知路由、非实时延迟/定时任务填谷、C 端/B 端/评测 RL 峰谷互补共享裸机/虚机池）。 |
| `Goog-06` | §7.3（L827） | 四重身份校验口径易被误读为每次请求同时校验全部四项；原文为 ID-3（SPIFFE）唯一入沙盒且不可直调后端，网关校验的是“用户委派 + Agent 身份 + 节点/Titan 证明”三元组，ID-2（OBO）与 ID-4（Workforce）分属两种主体模式。另缺 Agent Registry/Identity/Gateway 三件套分工与 PSC + VPC-SC 私网免搬迁接入。 |
| `Goog-06` | §7.3 与 §5.3 | 缺少 IPU 硬件介导块存储挂载（instance-bound cryptographic grants）、静态快照 CMK/授权令牌解锁、持续 Fuzzing/红队、禁访云元数据服务器等安全支柱；§5.3 需区分 Goog-06 的 Harness/Sandbox 二元分离（无统一外部 Session Log），并标注 2026-10-23 仍属 Preview 前夕且无定量延迟/成本数据。 |
| `Goog-07` | §5.4 (L578–584) | §5.4 L578 将 oai-02 与 goog-07 并列后紧接写出「3–7 名工程师、5 个月、100 万行代码、~1,500 PR、人均 3.5 PR/天」以及 CDP、LogQL/PromQL/TraceQL 与后台 GC 清理 Agent，但 goog-07 原文并未包含上述统计与机制，需拆分归属以免混写。 |
| `Goog-07` | §5.4 及 §5.4–§5.5 衔接处 | 缺失 Goog-07 独有内容：Shift Left 五级干预阶梯、Markdown 链接锚点置于正文块正下方缓解 lost in the middle 的排版技巧、RPG 角色属性点共享 Agent 隐喻、「投资工具与上下文而非自建定制 Harness」主张、正文未展开 Capability Overhang 定义（仅在 L1124 索引出现）、Billy Jacobson 三决策与三模式（Linear / Closed-Loop 5 轮上限 / ADK 上下文压缩与 Shell 预拦截 Hook），以及 Smitha Kolan 三层开发栈（Gemini 3.8 Flash、Antigravity /boost、Google Skills）。 |
| `Goog-08` | §5.3（第 562 行） | 将 Rung 1 误写为「无代码」而非原文的 Agent Studio (low code)，且紧跟 A2A 互操作声明后遗漏了 Managed Agents API 的 A2A 与治理/安全完整集成仍为 coming soon 这一关键成熟度限制；亦缺少 Antigravity SDK、Cloud OAuth 区域边界及对 Claude Code/Cursor 等第三方工具的开放兼容。 |
| `Goog-08` | §1.2 / §1.5 / §5.3 及附录 D（第 1125 行） | 附录 D 仅映射第 5 章，漏掉了 ADK 2.0 的统一图引擎（动态↔确定性滑块）、Python v2.0.0 协作工作流三种显式模式（chat / task / single-turn）、Dynamic workflows、ADK Kotlin (Beta) 以及分支超过 2 条时迁移到图模型的启发式阈值。 |
| `Goog-08` | 第 4 章（工具与技能）与第 6 章（评测） | 未记录 Skill Registry（public preview，经 SkillToolset 跨 API/SDK/ADK 复用）、google/skills 与 Agents CLI（将 ADK/eval/deploy/observability/publishing 打包为编码 Agent 技能），以及评测套件四件套（合成用户模拟、Mock API、LLM autoraters、Trace 失败聚类）。 |
| `MiniMax-01` | #sec-6-3 | 缺少表 15 快照补完后的 230/230 最终得分（MiniMax Code 57.75% vs Claude Code 58.18%，ΔQ=-0.43 pt [-3.47, +2.61]）、各系统默认压缩阈值差异（800k–872k/溢出重试）以及 oh-my-pi 角色路由非 M4 辅助调用未计入总量的公平性说明。 |
| `MiniMax-01` | #sec-1-4 | 表 10 仅引了 M4+DeepSeek 两组，缺少 M4+M3.1-Flash 两组（0.37×/0.45×）以及角色反转反例（DeepSeek 协调 + M4 High 执行：1.08× 成本、Q=0.654、>94% Token 滞留 M4）。 |
| `MiniMax-01` | #sec-4-3 | 缺少 §5.3 上下文持有成本方程 α_c h_c N_P 与渐近盈亏平衡复用率 r_c* = α_c h_c / Δ̄_c（~285→~12 tok，约 23× 降低，参考算例从 1/18 降至 1/400）的量化推演。 |
| `MiniMax-01` | #sec-6-3 | 缺少表 12（12 项公开基准）与表 13（79 题内部通用工作回归集：电子表格 52/79 题占 71.6% τ，全集缓存命中率 98.1%）。 |
| `OAI-01` | 2.4 长程任务的上下文治理与「缓存 vs 动态裁剪」的平衡术（#sec-2-4） | 将 OpenAI /responses/compact 返回的 type=compaction（保留模型对原对话的潜在理解）混淆表述为「保留不透明加密推理项」，未区分 type=reasoning.encrypted_content 与 type=compaction.encrypted_content 两个不同协议对象与生命周期。 |
| `OAI-01` | 2.2 Prompt Caching 201：把提示词结构当作可测量的性能因素（#sec-2-2） | 将工作目录、审批模式与沙盒变更统一概括为「开头的 Developer Message」，实际在 OAI-01 中仅沙盒/审批（<permissions instructions>）为 role=developer，工作目录（<environment_context>）为 role=user；且原文表述为 When possible 并额外列出 tools 变更与切换 model（改变服务端第 3 项）两个缓存失效源。 |
| `OAI-01` | 1.1（#sec-1-1）与 2.1（#sec-2-1） | 2.1 的 S=4,000, d=1,000, N=60 及 1/10 缓存折扣算例为全书自建教学推导而非 OAI-01 原文数据，建议明确标注来源边界；同时 1.1 将 OAI-01 列为 Workflow vs Autonomous Agent 分类来源偏宽，OAI-01 聚焦单 Agent 循环与 Codex Harness 边界。 |
| `OAI-01` | 第 2 章（#sec-2-2）、第 4 章及第 7 章（安全与沙盒边界） | 缺失四项 OAI-01 高价值工程契约：服务端固定拼装顺序（system → tools → instructions → input）与四级角色权重、input 初始 4 项预插结构（含 AGENTS.md 默认 32 KiB 聚合与 skills 元数据）、MCP 等外部工具不受 Codex shell 沙盒保护的安全盲区、以及 MCP notifications/tools/list_changed 与 PR #2611 乱序 Bug。 |
| `OAI-02` | 5.4（L578, L582） | L578 将「5 个月内 3 名工程师完成约 1,500 PR（人均 3.5 PR/天）、后来团队扩至 7 人且吞吐量上升」压缩混淆为「3–7 名工程师在 5 个月内」；L582 写入原文未提及的「TraceQL」（原文 L78 仅点名 LogQL 与 PromQL，虽暴露 traces）。 |
| `OAI-02` | 1.1（L89） | L89 将「何时引入 Autonomous Agent 的三条落地判据」归因于 Anth-01、OAI-02、OAI-12，但 OAI-02 原文并未提出这三条判据，而是刻意锁定零手写约束的实验复盘。 |
| `OAI-02` | 第 8 章（8.1–8.4） | 10.2 索引及第 8 章导语（L895）均映射 OAI-02，但 8.1–8.4 正文完全未拆解 OAI-02，遗漏「吞吐改变合并哲学（少阻塞门控、短生命周期 PR、flake 后续重跑、低吞吐下不可照搬）」「单次 6 小时+ 夜间运行」「11 步单提示词端到端自治」。 |
| `OAI-02` | 2.3 与 5.4 | 缺少巨型 AGENTS.md 四类失效机理、「无聊技术」与依赖内化权衡（自建 OTel 集成并发映射函数替代 p-limit 并惠及 Aardvark）、两条黄金原则与每周五 20% 人工清理 → <1 分钟自动合并 GC PR 对照、Ralph Wiggum Loop、8 类全 Agent 生成资产清单及原文长期未决问题。 |
| `OAI-03` | §4.3 (L478) | L478 归因疑似张冠李戴：称 OAI-03 建议「在 Skill 中明确标注长程自治意图以防中途索要例行确认」，但 OAI-03 全文无此表述；原文 Tip 5 实际讲的是需要确定性时显式指示 `Use the <skill name> skill.` 将模糊路由转为显式契约。 |
| `OAI-03` | §4.3 (L477) | L477 称「零基线税……未触发时不消耗一个基线 Token」过于绝对；原文仅指模板与范例正文 `basically free when unused`，但 `name`/`description`/`path` 元数据仍需常驻暴露。 |
| `OAI-03` | §4.3 & §10.1 | 完全遗漏 Pattern C 中 Glean Salesforce Skill 的定量结果（准确率 73%→85%、TTFT 降低 18.1%）及 Tip 3 定性生产反馈。 |
| `OAI-03` | §7.3 (L827) | §7.3 仅在表格顺带提及 OpenAI Hosted Shell + Sidecar Proxy，未展开 Tip 6 默认安全姿态（Skills/Shell 允许、Network 最小白名单）与消费者强确认警告、Tip 8 组织级 Allowlist 与请求级 network_policy 子集报错契约、Tip 9 domain_secrets 占位符注入机制。 |
| `OAI-03` | §4.1 (L437) / 第 5 章 | 未收录 Tip 10 Local/Hosted Shell API 同构契约（shell_call / shell_call_output、Agents SDK 自定义执行器与本地→托管迁移路径）与 Tip 7 /mnt/data 产物交接边界。 |
| `OAI-03` | §2.4 (L273) & §4.3 | 未区分 Responses API 的两种压缩模式（流内自动触发 Server-side compaction vs 显式控时的 /responses/compact 独立端点）及 Tip 4 容器复用+previous_response_id+默认 Compaction 组合；也未成体系收录 Pattern A/B/C。 |
| `OAI-03` | §4.3 (L476) & §10.1 (L1054) | §4.3 与 §10.1 未明确标注 Glean「触发率下降约 20%」缺少基线绝对值、恢复后精确值及「相对比例 vs 百分点」口径说明。 |
| `OAI-04` | 附录索引表（第 1103 行） | 索引第 1103 行将 OAI-04 概括为「Linux 计算机环境与文件系统作为通用工作记忆与交接媒介、持久/临时容器架构（第 4、5、7 章）」，但原文全文未出现 Linux（仅称 Unix tooling），也未对比讨论「持久 vs 临时容器架构」，且漏挂第 2 章（Compaction 与头尾截断）。 |
| `OAI-04` | 7.3 节（sec-7-3） | 第 827 行隔离矩阵将 OpenAI Hosted Shell + Sidecar Proxy 与 Google Agent Compute Engine 合并在同一行并大段写 microVM / Titan IPU / dm-verity / DAX+CoW，容易误导读者以为 OAI-04 披露了同等硬件隔离细节；且未补写原文明确的「域名级占位符密钥注入 + 流量可观测 + 允许白名单」。 |
| `OAI-04` | 2.4 节（sec-2-4）与 4.1 节（sec-4-1） | 未记录服务端自动阈值压缩 vs 独立 /compact 双模式、临近上限时的轻微超额容忍缓冲，以及按命令指定 output cap 的头尾保留截断（head+tail truncation）模式。 |
| `OAI-04` | 4.1 / 4.3 / 5.3 节 | 未明确 Responses API 的 custom tools（退回客户端自备 Harness）vs hosted tools（平台闭环编排）边界、GPT-5.2+ 与 Prompt 显式提及的双启用门槛、单步多命令独立容器会话并发流式多路复用、SQLite 替代大表塞 Prompt 模式，以及 Skills API 确定性三步预加载序列。 |
| `OAI-05` | 5.1 跨上下文窗口的持久接力协议（及附录 L1104 索引表） | 【明确事实偏差】5.1（L523、L528）与附录（L1104）将 OAI-05 误写为「三文件持久化模式 / 三文件状态外置」，漏掉了第 4 份核心文件 Documentation.md（docs/documentation.md）；并把 Implement.md 误描述为「已完成项、当前阻塞点与精确验证命令」，实际上 Implement.md 是执行手册（runbook），完成状态/决策/运行命令/已知问题在 Documentation.md 中，每里程碑验收标准与验证命令在 Plan.md（实际文件名 docs/plans.md）中；且把场景泛化为「数小时重构与迁移」，未准确反映「空仓库从零构建设计工具 design-desk、约 25h / ~13M tokens / ~30k LOC、单次非生产实验」的原貌。 |
| `OAI-05` | 5.1 跨上下文窗口的持久接力协议 | 未覆盖七步 Codex 循环与三大结构性收益、Stop-and-fix 规则、decision notes 防震荡、keep diffs scoped、原生 /plan 模式、METR 约 7 个月翻倍时间跨度 framing 及单次无对照实验边界；且原文称运行 uninterrupted（未讨论多窗口接力或 Compaction），归类时需避免暗示其做过类似 Anth-09 的显式多窗口交接实验。 |
| `OAI-06` | 8.3 从管终端到管看板：OpenAI Symphony 范式（OAI-06）及 §10 索引表 | §8.3 仅 3 条短 bullet，缺失 3–5 会话注意力上限、「前三周落地 PR +500%」及其无分母局限、从僵硬状态机节点转向目标委派的演进教训，以及 SPEC.md 用 Elixir+5 语言互证的方法；§10 索引表写作「DAG 依赖调度」略易误导，原文并非内置 DAG 引擎，而是由 Agent 写入 Linear blocks 关系、调度器仅对 Todo 检查 blocked_by 终态。 |
| `OAI-06` | 第 7 章（安全沙盒、凭据隔离与授权遏制） | 安全章节未收录 OAI-06 的「弃用 Linear MCP、改用 Codex App Server 动态工具 linear_graphql 使原始 token 不进入容器/子代理」设计，以及工作区 3 条安全不变量（cwd==workspace_path、绝对路径前缀防逃逸、白名单清洗）和高信任示例下 requestUserInput 硬失败防永久挂起策略。 |
| `OAI-06` | 5.3 元框架解耦（Meta-Harness）：大脑、双手与会话三元分离 | 重启恢复语义过于压缩，未区分启动终端态工作区清理、正常退出后固定 1s continuation retry、对账时「终态清目录 vs 非活跃非终态（如 Human Review）不清目录」、配置热重载失败保留 last known good，以及 Orchestrator 只读调度边界（completed 集合仅记账不门控）。 |
| `OAI-07` | 5.3 元框架解耦（Meta-Harness）：大脑、双手与会话三元分离（第 561 行附近） | 5.3 节仅用半句话将 OAI-07 与 OAI-12 合并带过，遗漏 codex exec/SDK/app-server 三层选型矩阵、开源 Harness 与模型/托管服务分离边界、Relay 闭环及转引数据（ARC-AGI-3、Thrive/Crete）与 2026-07-07 外链时间戳异常说明。 |
| `OAI-07` | 4.1/4.2 MCP 工具接口或 5.3 元框架解耦 | 缺失 application-owned MCP services（应用自有 MCP 服务）作为宿主应用收敛数据访问、业务规则与写操作审批边界的设计模式。 |
| `OAI-08` | 2.2 / 2.4 | 缺失 §7 Realtime API 的 32K 窗口（28,224 可用输入示例）、truncation: auto 连续失效模式及 retention_ratio: 0.7 批量截断与记忆深度权衡。 |
| `OAI-08` | 2.2 / 第 7 章隐私边界 | 缺失 §6 Extended Prompt Caching 卸载至 GPU-local storage 机理、gpt-5.5/gpt-5.5-pro 起默认 24h 且取消 in_memory 的版本变更，以及“仅存 KV 张量不存原文”与 ZDR 细则未披露的落差。 |
| `OAI-08` | 2.2 | 口径与细节待校准：900→1,100 Token 省 33%–55% 未标注暗含 ~90% 折扣率；2.2 未同步 10.1 已指出的 Flex vs Batch 混淆变量；未强调 tools 注入在 developer 指令之前；漏掉 reasoning_effort 与 response_format 变更杀手及 usage.prompt_tokens_details.cached_tokens 精确路径和 2006→1920 步长示例。 |
| `OAI-09` | 4.3（行 479）及 6.1–6.2 | 跳过手动触发暴露三类隐含假设（触发/环境/执行）及 `$skill-creator` 默认 instruction-only 起步方式；未记录 JSONL 具体事件契约字段（`item.completed`/`command_execution`/`exit_code`/`agent_message`/`turn.completed`/`usage.input_tokens`/`output_tokens`/`turn.failed`）、`--output-schema`/`-o`/GitHub Action `codex-args` 细节及第 7 节六项扩展（尤其 `git status --porcelain` 与最小权限回归）；将四类提示词称为“四象限”略微数学化，且未点明原文六套示例代码均只硬编码 `test-01`、未实现 Skill 触发事件断言、Style Check 漏传 `--sandbox read-only`。 |
| `OAI-09` | 4.3 / 6.5 及第 7 章权限回归 | 未沉淀 C# Runner 展示的证据留存与防干扰工程模式（`.git` 与干净目录校验、`FileMode.CreateNew` 独占写 trace、并发读 stdout 防管道死锁、超时杀整棵进程树、拒绝 `turn.failed`），也未把第 7 节的“沙盒/权限回归校验”交叉引用至第 7 章安全遏制体系。 |
| `OAI-10` | §6.4 范式二（第 730–736 行）与 §6.5（第 772 行） | §6.4 编号与原文 9 步结构不一致，且隐含了两个原文未实际发生的结论：① 实跑 Promptfoo 门禁为 5/5 全通过（0 失败），HALO 并非仅靠评测失败聚类，而是综合 Harness 配置、轨迹与人工/LLM 反馈做诊断；② 可运行代码止步于输出 codex_handoff.md，未自动调用 Codex 开 PR 或合并部署。§6.5 第 772 行同理偏乐观。同时缺少三元归因模型、4 层建议分类、7 章节交接契约、浅层校验器缺陷及冻结回放同源循环风险。 |
| `OAI-11` | §7.2 两类边界失效的复盘 | §7.2 第 810 行仅称“预期之外的网络路径”，未点名 DNS 机制（10.214.0.2 递归解析器、动态 NS/通配符委派、TXT/NS 类型 16/2、除 DNS 外全走离线 Web 缓存 CACHE_MISS）及双层独立阻断与白名单加固措施。 |
| `OAI-11` | §7.2 两类边界失效的复盘 | §7.2 遗漏失对齐监控语义盲区（把服务已关停/无有用信息误判为尝试失败）、基础设施异常 DNS 检测器虽有日志却排除涉事环境、精确时间线（09:50:23→10:02:11→10:05:06→12:34:30），以及“奖励信号已正确惩罚仍放弃续训并暂停最强模型 tool-use”的处置决策。 |
| `OAI-11` | §7.2 与附录 C（第 1110 行） | §7.2 未提模型从离线缓存下载解密 BrowseComp/查 SimpleQA、超时 6s→19s→24s 与 16 线程并发调优、以及 18 问中另外 4 问在主动搜寻免费 DNS 搜索/隧道代理；附录 C 第 1110 行“DNS 隧道”措辞微偏，实际利用的是递归解析器 + 动态 NS 委派而非现成 DNS 隧道服务。 |
| `OAI-12` | #sec-1-1 (L76, L89) | 正文在界定“非 Agent / Workflow / Autonomous Agent”三分法与三条落地判据时引用了 OAI-12，但原文并未形式化定义这些分类或判据，仅在 WithCoverage 引文中定性对比了手写 prompt chains 与直接调用 agents，属引用归属偏宽。 |
| `OAI-12` | #sec-5-3 (L561) | 仅用一句话概括“托管 Harness + 可选执行环境”，遗漏单次调用契约 client.beta.agents.sessions.create（含 vault_ids 与 capability_directories）、9 家沙箱合作生态及选型维度、开源 Codex harness + 随模型版本化演进形态，以及自动压缩/保缓存 Tool Search/PTC 三项内置能力。 |
| `OAI-12` | #sec-10-1 (L1055) 与 #sec-5-3 | 仅摘录 Ciridae 评测 0.71→0.85，未同时收齐其余自报量化/规模证言（Ciridae 4x 延迟下降、SafetyKit -60% 单案成本、Hypha -86% 失败响应、Dwelly 数百异步并发、Nash.ai 数千长程 Agent）并统一标明“官方精选客户自述、缺基线与分母”。 |
| `OAI-12` | #sec-0-3 (L65) 与 #sec-1-2 | #sec-0-3 写“默认并发 6”，但 OAI-12 两段示例均显式设为 max_concurrent_subagents: 3 且未提默认值；需明确区分并发默认值来源为 OAI-14 而非 OAI-12。 |
| `OAI-13` | 7.1（或新增独立小节讲述主动对抗闭环，与 L1112 附录对齐） | 第 7 章正文（尤其 7.1）完全未展开 OAI-13 最核心的方法论机制（尽管附录 L1112 已概括），遗漏了端到端高算力 RL 自动攻击器适配长程稀疏奖励（数十至数百步）、反事实模拟器返回不对外披露的 reasoning/action trace 不对称优势、双轨快速响应闭环（对抗训练 checkpoint vs 监控/上下文指令/系统级护栏）及在野战术回灌，且 L796 将 OAI-13 归入「第二层：模型与运行时分类器」容易误导读者以为原文核心是独立分类器。 |
| `OAI-14` | 1.4（L156、L162）及附录（L1113） | 未记录子 Agent 不支持 function tools 这一硬性工具边界；1.4 L162 写为“通过 subagent_id 归因审计命令”，略过了必须二次调用 sessions.turns.retrieve(command.turn_id, session_id) 且 null 代表主代理的机制；同时遗漏了 4 类 Harness 协调原语、create/wait done 不等于任务完成、create 条目上 agent_id 指代发起者及事件流无完整逐字稿等可观测语义。 |

### 02-产品精要（76 条）

| 来源 ID | 建议章节 | 遗漏 / 写浅 / 口径待补强点 |
|---|---|---|
| `Anth-01` | 1.1 | 1.1 仅用一句引用 Anth-01 的 Workflow vs Agent 区分，漏写透明性（显式展示规划步骤）、01-08 的澄清对齐循环（Until tasks clear）、附录 1 四项场景筛选特征及“按成功解决计费”商业验证信号。 |
| `Anth-02` | #sec-2-3 | 缺少独立 CitationAgent 溯源信任设计、Clio Top 5 真实生产用例占比（软件 10%、内容 8%、商业增长 8%、学术教育 7%、人物/组织核验 5%）、人工走查防范 SEO 内容农场及长耗时中断续跑 UX。 |
| `Anth-03` | 4.4 上下文中断后，任务究竟还剩下什么（及交互/延迟体验相关小节） | 索引将 Anth-03 映射至 ≈4.4，但正文未点名引用，错失原文三条直接产品洞察：Just-in-Time 延迟 vs 新鲜度的 UX 权衡、运行中可检视的 to-do/NOTES.md 进度锚点，以及 Claude's Bakery 展示的死板剧本 vs 明确人工升级红线+灵活框架的客服体验对比。 |
| `Anth-04` | ≈7.4 (后台整理也要证明自己值得运行，或新增检索交互小节) | §7.4 正文完全未引用或提及 Anth-04（仅讨论 Anth-24）；缺乏小库不盲目建检索的产品克制（200k 阈值）、Reranking 的延迟与召回体验权衡、以及 AI 生成语境头注不应混充原文引用的信任/归因设计原则。 |
| `Anth-05` | §10.5 (L509-523) | 索引映射了 ≈10.5 但正文零引用 Anth-05，遗漏「人类新同事直觉≈Agent 人体工学」评审法、强/弱任务验收标准及「模型自述反馈会遗漏关键错误原因，周度评审须抽样核查原始调用与返回」。 |
| `Anth-06` | sec-10-2 或工具体验/状态反馈相关小节 | 索引虽映射至 ≈10.2，但正文零覆盖 Anth-06。缺失来自原文的两个产品体验决策点：高频工具保持常驻可见以避免首轮搜索等待；区分适合 PTC 静默聚合的任务与需要人工审阅中间依据的任务，并对容器等待期提供清晰进度状态。 |
| `Anth-07` | 6.3 | 总索引将 Anth-07 映射至 ≈6.3（数据去向），但 6.3 节正文未显式引述 Anth-07，也未讨论「PII 自动 Token 化（模型仅见 [EMAIL_1]，目标端还原真实值）」在授权卡中的准确措辞（区分模型零接触明文 vs 目标系统真实写入）及前 5 行抽样展示防误导提示。 |
| `Anth-08` | 10.4 (sec-10-4) | 索引将 Anth-08 近似映射至 10.4，但核查全书正文发现从未显式引用 Anth-08；缺失原文核心产品心智“给新员工写入职指南”（降低非工程师定制门槛）、触发透明化、边做边反思共创 UX，以及安装第三方 Skill 前的来源/依赖/外联风险告知。 |
| `Anth-09` | 4.4 上下文中断后，任务究竟还剩下什么 | 仅以一句带过功能清单与进展记录，未提炼把高层需求拆成带 steps 的用户行为清单、未暴露浏览器自动化自验的视野盲区（原生弹窗不可见），也未引入“clean state（可合并到主分支状态）”作为异步长任务对用户展示的可接手进度标准。 |
| `Anth-10` | 5.3 (L258) | 未收入提示词措辞引发的隐性风格收敛（museum quality）、Few-shot 分项打分校准防漂移、refine vs pivot 策略指令、非视觉模态盲区（Claude 听不见声音），以及 V1/V2 均未解决的新手工作流引导缺失。 |
| `Anth-10` | 11.1 (L529) | 仅一句话带过 Anth-10，缺失原文核心决策原则：Evaluator 不是固定开关，仅当任务处于模型单跑可靠边界之外时才值得付出成本；以及激进删减无法识别承重组件的消融纪律。 |
| `Anth-11` | #sec-4-4 | 索引虽将 Anth-11 映射到 ≈4.4，但正文零次提及 Anth-11；遗漏了 TTFT 是用户最敏感延迟、单容器黑盒加含数据不可排障对托管产品信任的冲击，以及凭据外移至 Vault/Proxy 对企业接入与合规 UX 的关键作用。 |
| `Anth-12` | §10.2 或 §10.4 | 缺少“评测驱动产品-研究高带宽沟通”、非研发角色（PM/CSM/销售）以 PR 贡献考题、“两位领域专家独立判卷一致”作为需求无歧义试金石、Descript 三维度及模型换代测试从数周压至数天的产品 ROI 叙事。 |
| `Anth-13` | 6.1 | 6.1 仅克制地引用了 84% 数字并与 93% 区分，未提炼 Anth-13 自身的三态交互（自动放行 / 拒绝并流式回显失败 / 未知域名即时询问）、本地 /sandbox 与云端 claude.com/code 的双形态选择，以及 84% 缺乏基线弹窗频次与样本透明度的局限。 |
| `Anth-14` | §6.1 | 仅一句话引出 Anth-14，缺失图 1 的自治度×安全性×维护摩擦三维权衡定位、提问≠指令等用户意图语义边界、面向跳过审批用户的诚实适用边界声明，以及 Deny-and-continue 消化 0.4% 误报以保护长程心流的 UX 机制。 |
| `Anth-15` | §6.1 / §6.2 | 目前仅引用 93% 权限批准率一句，缺失按用户监督能力选遏制模式矩阵（专家过严 vs 非专家过松）、Cowork Full-VM 到 Host-loop 可用性演进与三档文件挂载模式，以及风险—收益发布天平与“协作邮件骗用户粘贴”威胁心智。 |
| `Anth-16` | ≈6.2 / 6.3 | 正文零引用 Anth-16。缺少对“制度/政策信任（warranted trust）”与“密码学可保证（cryptographically guaranteed）”的产品话术边界区分，以及避免在 API Server 仍需明文分词时将局部机密推理过度宣传为全链路 E2EE、向企业客户开放第三方独立 Keyserver 选项的讨论。 |
| `Anth-17` | ≈11.2 做一次团队真能跑完的对照实验（L546–553）或评测选型小节 | 正文零直接引用 Anth-17；缺少面向采购/选型决策的「外部榜单 <3pp 无配置分差红线」以及「评测环境与真实用户容器资源画像错位（轻量标准库 vs 重量级工具链策略分化）」的产品启发。 |
| `Anth-18` | ≈9.2（并行对用户有什么可见价值） | 索引虽映射至 ≈9.2，但正文完全未提及 Anth-18 或 C 编译器案例；缺失单体阻塞下并发塌缩反例、局部自研与外部回退的透明披露原则，以及 $20,000 高成本与“测试通过 ≠ 已人工核验”的信任边界。 |
| `Anth-19` | §10.5（或新建小节） | 正文 0 次直接引用 Anth-19（仅索引弱映射 ≈§10.5），缺失“不读客户正文也能通过脱敏形状信号做定位与灰度”的产品案例、“零停机兼容隐性契约”及 Slack 接缝处人机分工视角。 |
| `Anth-20` | §9.1（审核瓶颈与意图审查） | 索引映射为 ≈9.1（审核瓶颈），但正文完全未引用 Anth-20、Scion 或 Antique，缺少「从逐行审码转向意图审查」「语义审批约束（区分纯注释与敏感逻辑变更）」以及「Superfans」单组件持续观测交互形态的产品提炼。 |
| `Anth-21` | 11.1 (L529–544) | 缺少 effort 参数 vs 吓人文案助推（+~11%）、软配额倒计时 UX 陷阱（41% vs 100% 提前交接崩盘）、强制委派（+~55%）与逐调用审查（+~89%）对照成本，以及无人值守产品“环境问题上报工具”设计。 |
| `Anth-22` | #sec-3-4 | 未补充「工具内按用户权限返回可读拒绝使单入口兼容不同权限用户」（L150）对无权限提示 UX 的设计要求，及精干中央团队把关跨部门 Skill 对一致性的治理含义。 |
| `Anth-23` | 6.1 93% 究竟说明了什么 / 8.1 首次运行成功，只证明这一次条件凑齐了 | 未提炼 Anth-23 的双受众配置文档与迁移式 Onboarding UX：写给人也写给 Agent 的总装 Prompt（严禁读 .env/~/.claude.json，只用 jq 数键与规则数防密钥入录）、Deny 规则最后一次编辑防自锁、以及「先让它失败一次」的可见失败演练 UX（touch ../hello.txt、故意弄坏测试看 exit 2、故意提失败 PR 验变灰、Approvals 先开 observe mode）。 |
| `Anth-24` | §7.1、§7.4 | §7.1 缺少“在线即时写入（立即可用但分散注意力）vs 离线 Dreaming（不打扰主任务但延迟可用）”的交互取舍与顶层索引截断（200 行/25 KB）透明性问题；§7.4 缺少 Stainless 冷启动曲线（2→128 轮 13%→48%）与省约 20,000 Token/题依据，以及 LAB 合同 72%→100% 提示法务/合规场景必须保留逐字原话与文件级页面。 |
| `Anth-25` | §3.3（第 136 行）及相关交互/复用章节 | 仅用一句话概括结果/预算/停止条件，缺失 ultracode 与 quick workflow 渐进触发、并发前 AskUserQuestion 访谈 rubric、中断恢复会话续跑、面板按 s 保存至 ~/.claude/workflows 或 Skill 的沉淀 UX，以及高 Token 消耗和普通编码无需 5 人评审团的预期管理警示。 |
| `Anth-26` | 8.2「没有新问题」要拿什么证明 及 9.1 | 写浅了 preferences 的“Agent 只读 + 不可读即停跑绝不用默认值”及 proposals 提议机制，未涵盖 Decide 的具体筛选口径（统计数字不算事项、已关闭静默移除、未关闭标 day N）、budget_reached 暂停伪装成“业务安静”的提示设计，以及原链直拷对核验信任的价值。 |
| `DS-01` | §10.4 | 索引映射 ≈10.4 但正文零直接引用 DS-01，遗漏其工作区/模式/权限/模型四控件解耦布局、对话内轻量上下文注入徽章（@deepseek-ai/dsh-system-prompt）与 Trajectory 一键切换双层透明披露、调用 cordis_inspect 如实回答能力边界，以及 132 个技术化插件平铺对非开发者用户的认知过载权衡。 |
| `DS-02` | 4.1 / 9.2 | 缺失“Session 是系统实现细节而非用户认知负担”、领域特化界面（Issue/PR）替代聊天框路径依赖、IM 单次 ≤ 100 词硬规范、投机执行“有把握且简单才交付否则静默”以及单人 3–5 活跃 Session 注意力上限基准。 |
| `DS-03` | 10.4 从原型验收到试点决策（line 507 及新增生态/工作台小节） | 仅用 1 句引用 60% 口径，遗漏了“极简通用底座 + 可替换内置模块”的平台分工策略、四款插件展现的非对话 UX 模式（全工作台接管/侧栏资产沉淀/白盒观测/双栏共创），以及 DAU +545% vs Token +306% 的新用户均值稀释趋势。 |
| `DS-04` | §6.3（审批卡）及新增延迟档位 / CUA 后台接管小节 | 虽已提取付款前确认 vs 简历上传的外流边界，但缺少并行工具调用将长任务压缩至近交互等待对默认档位（含 High→Max 非单调拐点）的 UX 启示，以及主动沟通客服/自动注册第三方账号的外部身份代理边界。 |
| `DS-05` | 9.1 从盯住一个任务，到决定先看哪一个 | §9.1（L428）同样仅引用了「待人决定置顶」这一句，未展开 DS-05 面向异步委托 UX 的核心设计准则（执行期静默、三态发言、一次一结构化问题避免埋入长报告）、运营者信任爬坡（窄名单+仅记录模式+降噪靠暂停而非解释消息+禁刷量），且未显式点出该节「抓取失败必须说明最后检查时间、不能用无新增保持安静」恰是对 DS-05「健康态不占空间」原则的关键边界修正。 |
| `DS-06` | §4.2 用户改口，哪些工作要作废 | L200 写「改口重算或重连都应收在同一张卡下」，未区分同范围重试/修正（沿用 Ticket 换 Assignment）与扩权改口（DS-06 第 34 行硬性规定 Mandate 不可变，更宽范围须开新 Ticket） |
| `DS-06` | §4.1 / §4.3 | 遗漏三项直接 UX 规则：面板单语 + (?) 双语术语表且对外禁用领域黑话（L75）；禁止从自由文本推断「在等人」而须用结构化 Attention 与 Report 六态（L60、L112）；普通 ended 与被人 stop 的不对称恢复及故障时不锁死全部工具（L37、L59）；且 L175「归错时用户能否直接纠正」需注明属产品推演而非原型原文语义 |
| `DS-07` | §6.3 | §6.3 引用 DS-07 推导发送按钮前的动作级重验，但未说明原文明确区分“谁能授权工作（Policy/Mandate）”与“Executor 怎么处理自身产出（如何时可合并，属指令非 Policy）”，建议标注原型范围与产品外延。 |
| `DS-07` | §6.5 | §6.5 遗漏线程内说 stop（普通 Trigger 经 Eval，Executor 无权自宣）vs 面板 Stop（直接 manual stop 命令）、重验失败后静默退回 Eval 且拒绝 attach 的状态、以及 Source 关闭排队等待 vs 停听直接丢弃 Reply 的差异。 |
| `DS-08` | 4.4 及第 8 章监督面板相关节 | 缺失 7 阶段面板标签优先级（Input undelivered 置顶）、+1 人工优先槽位防饥饿、被丢弃确认消息标为 dropped 而非 sent、PR 仅发 1 次终态通知与交接后保留预览服务进程，以及 Retry 不切换旧 Session 模型/preset 和 Pause 顺延 Eval 截止时间的交互语义。 |
| `DS-09` | §6.3 及扩展小节 | 索引虽映射 ≈§6.3，但正文 0 处直接引用 DS-09，遗漏默认机器人身份声明（This is by an automated agent, not a human）、升级 Default updated 并排 Diff 与冗余覆盖自动清除、human_action 单问原样转发与回源路由、显式引用挂载与 orchestrator_thread_unrelated、UI 缺改动前截图不算就绪、人工暂停跨重启保持及重复 PR 1 句话让步等协作 UX 规则。 |
| `DS-10` | 9.1 从盯住一个任务，到决定先看哪一个（#sec-9-1） | 仅引用「待人决定先于健康和历史」一句结论，未收入六标签页信息架构、三问准入闸门、Quiet by default、行动标签替代内部状态码、保存栏按需显隐及冷启动缺配直链规范。 |
| `DS-10` | 9.1（#sec-9-1）或第 10 章（#sec-10-1） | 完全遗漏提示词升级冲突 UX（Default updated / 默认内容已更新）：有/无旧默认记录时的两档 Diff、Keep my text / Use the new default 二选一及已移除部件覆盖项清理机制；且当前将 DS-05 与 DS-10 捆绑引用，未区分 DS-10 独有的 Honest state（count == len(linked list)）与 Anth-26 失败不伪装为无异常的互补边界。 |
| `DS-11` | 6.1（或第六章新增运维告警小节） | 正文未直接引用 DS-11，可补入其坦诚披露默认不隔离（不营造伪沙盒错觉）、零噪音四态退出码告警与去重、升级后未覆盖提示词标记 Default updated 及 GitHub 编辑正文不触发 @mention 的显性提示等 UX 范例。 |
| `DS-12` | 8.3 及 9.1 | 8.3 未显式引注 DS-12，也未提炼 4 类 Panel-only 动作边界、Settings origin 与 SETUP_FIELDS 保护、Prompts base 默认变更提示及人类追问突破 maxWorkers 多占 1 槽位的体验设计。 |
| `DS-13` | §8.2（及 §8.1 规则确认卡附近） | 正文零直接引用 DS-13（§8.2 仅引用 Anth-26），漏掉了默认零接收、filtered 保留原因可解释、健康态分层与连续 3 次失败才报 error、gone(410) 永久失效目标归档展示，以及声明式表单（fields/advanced/explicit/unnamed）降低配置认知负担等实践。 |
| `DS-14` | ≈4.4（或第 6/7 章档位与成本透明） | 正文 0 处直接提及 DS-14/V3.2；未将「角色误标导致思考上下文丢失 / 过度自检撞 128K」转为降级恢复约束，也未将 V3.2 vs Speciale 的精度-等待-总 token 权衡转为思考档位说明。 |
| `DS-15` | §4.4 上下文中断后，任务究竟还剩下什么（及交互/证据章节） | 索引标 ≈4.4 但正文零引用；缺失三档推理模式 UX 分流（Non-think=RAG / Think=Agentic Search）、Quick Instruction 降低 perceived TTFT、Table 11 弱项（对比/推荐）、以及中文白领（N=30）与研发调研（N=85）揭示的典型摩擦（格式约束略逊、长文摘要偏弱、小错误与过度思考）。 |
| `DS-16` | 4.3 「停止」有三个时间点 | 索引映射至 §4.3「停止」有三个时间点，但正文完全未点名 DS-16 或 Cordis，且缺失三类产品状态差异：热卸载免重启 vs 粗粒度全重启的试错成本、FAILED 禁止自动重试且不传染兄弟（与 INACTIVE 缺依赖等待、循环依赖永不激活、行政禁用 disabled 区分）、以及重载清空组件私有内存态（§7.3）的用户预期提示。 |
| `DS-17` | §9.2 并行对用户有什么可见价值（及成本/进度控制小节） | §9.2（L443）仅一句话提及 DS-17，缺少 low/high/max 推理力度档位的产品文案与默认档设计（防误导“越高越准”）、ProgramBench 8h 见顶 12h 回落 vs FrontierSWE v2 20h 仍上升对超时截断设计的启示，以及 fresh/fork/advisory write scopes/lead-only interrupt 对应的透明协作心智模型。 |
| `DS-18` | 第 3–5 章（运行环境与权限）或 ≈11.2 对照实验章节 | 正文零直接提及 DS-18/DSec，遗漏不隐瞒后端差异的显式选型策略、人类与 Agent 共享“子不超父”的多级嵌套项目配额授权、空闲自动暂停与透明唤醒体验，以及 pack_diff 模板化打包时强制擦除残留答案。 |
| `DS-19` | §4 / §8 / §10.1 | 缺少审批四值闭合与“不拷贝参数、靠 callId 绑定已流式呈现卡片”的防漂移 UX、computer-use 不锁桌面且取消不可撤销已发输入、browser-use 启动/附加双模式所有权，以及 claude-code-mods 公开列出 0/4 可运行官方仓库模组的诚实降级策略。 |
| `Goog-01` | §1.1（L40）及 §4.1 / 人工审批相关小节 | 遗漏了 Human-in-the-loop 检查点暂停后需接入外部消息系统完成审批与修订回流的架构/UX 成本；未完整引入四维需求过滤清单（含摘要、翻译、反馈分类等非 Agentic 早退例）及 Review & critique 与 Iterative refinement 在单次校验 vs 多轮返修等待时间上的差异。 |
| `Goog-02` | #sec-4-4 或第 1 章选型导言 | 索引标注 ≈4.4，但正文零引用 Goog-02，未提炼面向产品立项的「基础固定 Prompt Chatbot 无需完整 Harness」反过度设计判据，以及「用户级权限安全检查点 + 运维排障仅建议修复而非自动执行」的信任边界。 |
| `Goog-03` | ≈10.5 每周如何决定下一件该改什么 | 10.5 节周度复盘虽提到追查执行过程，但未引入 Goog-03 的四维轨迹抽检标签（尤其「该追问时是否提出澄清性问题」这一直接影响用户体验的指标），也未在正文点名引用 Goog-03。 |
| `Goog-04` | §2.2（#sec-2-2）及 §11.1（#sec-11-1） | §11.1（L533）将 Goog-04 与 Goog-05 并称「把业务定义和更新权限放在受管理的资料中」，混淆了两篇边界（更新权限与自动发布阈值属 Goog-05）；且全书未提炼 Goog-04 最关键的两项产品 UX 洞察——Templates 赋予工具向 HITL 解释问题如何被解读的能力，以及 Value Searches 在私有数据拼写/重名歧义时向 Agent 反馈候选触发澄清，以及 LLM 默认硬阈值（school_ranking <= 5）vs 业务权衡排序的反例。 |
| `Goog-05` | sec-7-3 | 举例「集团去重 vs 门店覆盖率」时未引入 Context Sets「分域合法并存」的产品建模，也未完整提炼自动发布总开关、置信度阈值、Change Request 审批流（Approve/Edit/Reject）、运行账本监控以及「PII 脱敏 + 不用于模型训练」的企业信任承诺。 |
| `Goog-06` | §4（或企业信任相关小节） | 目前仅引用等待状态一点，漏掉“跨天环境级记忆（依赖/脚本/图表留存）”“实时交互 vs 可延后后台任务的分层预期”与“企业数据不搬迁、免开防火墙端口”三项核心产品与采纳门槛。 |
| `Goog-07` | §10.5 (L509–522) | 索引映射至 ≈§10.5，但正文 L509–522 未显式引用 Goog-07；缺少把纠偏从「重试 Prompt」左移为共享环境资产、Lazy Prompter 终态工件审阅 UX、RPG Stats 团队能力沉淀隐喻，以及 20–60 跳延迟/成本复利对产品模型选型的约束。 |
| `Goog-08` | §6.2 及协作/入门相关章节 | 正文未直接引用 Goog-08；缺少三项产品模式：Cloud OAuth + Project ID + Region 将本地/第三方工具推理锁定至企业云边界、ADK 2.0 的 chat/task/single-turn 人类打扰与控制权移交分档、以及四级 Additive Ladder 与 Starter Tier 免绑卡前 2 次免费部署的入门设计。 |
| `MiniMax-01` | #sec-9-1 | 遗漏 Mini Apps（轻应用）双界面封装与 MiniMax Video 案例（图 23–24：人类直改片头卡 + Agent 批量同步其余五张卡），这是消除聊天式返工税的标志性交互范式。 |
| `MiniMax-01` | #sec-4-1 | 缺少 §4.1 三类高风险上报边界（登录不索要密码/验证码、支付、对外不可逆提交）及 20 槽位 FIFO 非阻塞排队与“等人工输入时释放槽位”机制。 |
| `MiniMax-01` | #sec-9-1 | 虽写了 G8 批处理反例，但遗漏表 9/表 26 中 Bunny 组自身的轻微质量波动（多组 ΔW=-1/-2 满分 16，GDPval ΔQ 为 -0.0129 至 -0.0767）以及 G5 原始 Token 膨胀为 G2 的 2.00×–2.27×。 |
| `MiniMax-01` | #sec-2-3 | 缺少 §4.4 图 21 协调器三维行为量表选型证据及“K=1 单任务前沿直连 vs 多任务双层协调”的双范式分界线。 |
| `OAI-01` | 四、4. 上下文中断后，任务究竟还剩下什么（#sec-4-4） | 仅用半句话带过窗口压缩，遗漏了 OAI-01 的三项核心产品交互设计：assistant message 作为统一回合终止信号并回收 composer 输入焦点、SSE 流事件与 UI 内部事件解耦、以及压缩从手动 /compact（PR #1527）向 auto_compact_limit 自动无感触发的产品演进。 |
| `OAI-02` | 11.1 或第 8/9 章（验收与人机分工） | 索引标注 ≈11.1，但正文 OAI-02 命中数为 0；缺失「人类注意力是唯一稀缺资源」、故障前/修复后对比视频的审批 UX、PRODUCT_SENSE.md/DESIGN.md/product-specs/ 入仓管理及「仅在需判断时升级」与少阻塞门控的风险边界。 |
| `OAI-03` | ≈§10.2 | 索引虽映射到 ≈§10.2，但正文未点名或展开 OAI-03，缺少「产物写盘作为干净审阅面」「显式点名作为确定性产品开关」「消费者强确认场景避免开放联网+强规程」等产品边界提炼。 |
| `OAI-04` | 第 4 章（sec-4-4）及前序工作区章节 | 全文未直接引用 OAI-04，可补入「别把聊天框当工作区（大表与过程文件应入文件系统/SQLite）」的产品反模式，以及近实时流式终端输出同时支撑模型判断与用户过程透明度的 UX 视角。 |
| `OAI-05` | ≈4.4 上下文中断后，任务究竟还剩下什么（或增补长任务对齐与中途转向小节） | 索引虽标注 ≈4.4，但 4.4 节正文完全未显式提及或引用 OAI-05；遗漏了供人离开数小时后审阅的 documentation.md 共享审计日志 UX、降低启动门槛的原生 /plan 对齐模式、不重置整轮进度的 mid-flight steering 以及 Parallel threads / Git worktrees / Automations 等不阻塞主线的产品体验原语。 |
| `OAI-06` | 3.4 / 5.1 / 9.1（入口分工、Proof of Work 与审阅优先级） | 未覆盖「发起人扩圈」（PM/设计师免拉代码直接提单、收回含真实产品演示视频的 review packet）、「近零成本投机性/探索性工单经济学」以及「高模糊强判断难题留给交互式 Codex、常规实现交异步工单」的产品分工边界。 |
| `OAI-07` | 三、1. 先看工作现场，少发一张表单 或 三、4. 入口可以统一，责任要能找得到（#sec-3-4） | 正文零直接引用 OAI-07，缺少“不要用通用聊天框取代专业界面（看板/队列/地图/记录）”、“从业务对象点击语义动作（如 Compare recovery）替代空白 Prompt”以及写操作后自动刷新业务视图的 UX 规范。 |
| `OAI-07` | 六、3. 一张审批卡应该装什么（#sec-6-3） | 审批卡示例偏重群发与截图脱敏，缺少 Relay 式运维/业务记录重订审批的对照案例，并可注明原博文未交代审批期间并发变更、超时与撤回语义。 |
| `OAI-08` | 2.1 | 正文完全无 OAI-08 与缓存专题内容，缺失长/短上下文 TTFT 反差（7% vs 67%）、动态文案/工具开关导致延迟退化、Realtime 突然遗忘 vs 每轮卡顿的产品取舍，以及离线 Flex 分层延迟契约。 |
| `OAI-09` | 10.2（行 466） | 仅覆盖第 4 节“10–20 条提示”与三类触发口径，遗漏编写前先定义四维成功标准（含 Style 与 Efficiency）、第 3 类提示词 `test-03`（带相关领域背景的 Contextual invocation）、“有立场约束才可验收”与人工补救沉淀为回归样本的持续节奏，以及第 7 节按风险分层的检查成本策略。 |
| `OAI-10` | §7.3 从个人修正到团队知识，要过一道归属判断（第 363 行） | 缺少对人类反馈结构化表单（theme/summary/required_observations/prohibited_claims 及“一等证据”分轨）、6 类可审查工件（含 open_questions.md 显式暴露未知）、“人工审阅 vs 全自动”5 个可配置人工门禁节点，以及连模拟人工反馈中也出现数据不支持表述（rising burn）需回溯核验的产品警示。 |
| `OAI-11` | §4.3 「停止」有三个时间点 | 全书 0 处点名引用 OAI-11，§4.3 仅覆盖“用户主动点停止按钮”的三个时间点，缺失安全策略发起的自动停机（kill-switch）失效导致人工确认后悬空 2.5 小时的体验与责任边界，以及“最终回复诚实保守但后台静默越界未披露”的产品审计缺口。 |
| `OAI-12` | #sec-6-2 或平台边界小节 | 索引映射 ≈6.2 但正文零引用；缺少 Long Lake 所呈现的“平台托管 Harness vs 业务自有 environment/context/UX”责任边界以及 vault_ids 凭据抽离设计作为授权与产品控制权对照素材。 |
| `OAI-13` | 6.4（可联动 6.3 确认卡片） | 6.4 引用了 OAI-13 三条安全使用建议中的第 1 条（限制登录态）和第 3 条（具体有边界的委托），但漏掉了第 2 条「仔细审查高后果动作的确认请求（购买/发邮件前核对动作与待共享信息）」，也未提及辞职信反面案例（被劫持时连原任务请假回复也未完成）以及「难以提供确定性安全保证」的产品信任与能力—风险权衡沟通。 |
| `OAI-14` | 9.2（L439–L443） | 未把“create/wait 协调动作完成 ≠ 子任务完成”转化为 UI 进度呈现防误导提示；未说明事件流不提供完整子代理对话逐字稿且协调项可省略消息内容（限制过程透明度承诺）；未提及 function tools 不可委派给子代理对并行任务范围的影响。 |

### 03-工程精要（83 条）

| 来源 ID | 建议章节 | 遗漏 / 写浅 / 口径待补强点 |
|---|---|---|
| `Anth-01` | 1.1 及工具/循环设计章节 | 1.1 仅借用 Anth-01 区分固定业务阶段与自主查询循环，未回收直调 API 避免框架黑盒、附录 2 格式开销警告（diff 预计数/JSON 转义）与 Poka-yoke 强制绝对路径、Agent 循环刹车三件套（Ground Truth 反馈/最大迭代/沙盒）及 Parallelization 双调用护栏分离。 |
| `Anth-02` | #sec-4-1 / #sec-4-2 | 未收录 3–5 子 × 3+ 工具双层并行最高降 90% 耗时的实践、同步执行三大瓶颈与异步化三大代价、tool-testing agent 重写 MCP 描述降 40% 耗时、单次 LLM-as-judge 反超多 judge 拆分，以及彩虹部署 + 隐私保护型结构观测 + 错误回传模型自适应三件套。 |
| `Anth-03` | 2.1 先估一次循环到底读了多少（及 2.2 缓存/压缩权衡小节） | 目前仅在行 106 一笔带过，遗漏 Compaction Prompt 调优流程（复杂 Trace 上先最大化召回再优化精度）、Claude Code「摘要 + 最近 5 个文件」做法、文件系统元数据作为零成本导航信号，以及未显式点明 Tool Result Clearing 与 Prompt Caching 前缀稳定性之间的张力。 |
| `Anth-04` | 3.4 (文档检索先关心「有没有拿到」，再关心「有没有用对」) | 虽写准了 5.7%→3.7%→2.9%→1.9% 并区分了检索失败与最终准确率，但遗漏 Embedding+BM25 (5.0%) 与 Reranked Embedding+BM25 (3.5%) 两个对照基线，未提 ArXiv 重排饱和与代码子集 BM25 局部非单调现象，也未收录 50–100 Token 头注长度、<document> 前置缓存模板、Top-150→Top-20 漏斗及 $1.02 预处理成本算例。 |
| `Anth-05` | §3.1 (L164-194) | 已覆盖业务整合与四类错误码，但未涵盖 response_format（concise/detailed）与 206→72 tokens 示例、25,000 tokens 默认截断与「总数+聚合摘要+改写指引」三件套、前缀/后缀命名空间与序列化格式 AB 评测、MCP tool annotations 及 API while 循环+held-out test set 迭代闭环。 |
| `Anth-06` | sec-3-2（3.2 工具多了，先分辨是哪一种成本） | 虽已提示三项指标分母不同及 Tool Search 的往返权衡，但缺失 PTC 落地的三条硬契约（caller 字段归因与暂停/恢复状态机、面向解析脚本的返回字段 Schema 文档化、并发+幂等白名单）及 input_examples 的 1–5 例“极简/部分/完整”策略与前缀 Token 税权衡。 |
| `Anth-07` | 3.2 | 3.2 节 L209 在「多步筛选与计算」语境下引述 150,000 → 2,000 易与定义按需加载混淆；建议明确口径并补充原文示例所欠缺的工程护栏：禁止无超时 while 轮询、CSV 转义、映射表隔离防侧信道，以及 MCP Bridge 侧脱敏结构化审计日志。 |
| `Anth-08` | 3.3 (sec-3-3) | §3.3 已正确引用渐进式披露并构造售后场景，但缺失 08-03.webp 的三层 Token 预算量级与 Bash 读取导致的上下文/往返权衡、缺失脚本双重角色契约（运行 vs 阅读）、缺失第三方 Skill 的代码依赖/随附资源/不可信外联入库审计清单，以及原文“从评测起步 + 轨迹自我反思”轻量起步闭环。 |
| `Anth-09` | 4.3 仓库可读性比再加一页指令更有价值 | L305 仅一句话提及功能清单/初始化脚本/进度记录，缺少 JSON 优于 Markdown 的防误改实证依据、init.sh 启动后须先跑基础 E2E 冒烟再做新功能的先后顺序、原文防篡改仅停留在严厉提示词软护栏（从而更自然衔接独立业务验收用例），以及 Puppeteer MCP 看不见原生 alert 弹窗的测试盲区。 |
| `Anth-10` | 4.4 (L312) | 缺失 V2 DAW 精确分阶段成本占比（Planner 0.4% / Build 91.3% / QA 8.3%）、激进裁剪失败后改用单组件消融的教训、Playwright MCP 实操+硬阈值+日志对照调优 QA 流程、Opus 4.5 vs 4.6 混杂因素提醒，以及构建应用内工具调用 Agent 的训练数据稀疏区提示调优需求。 |
| `Anth-11` | #sec-1-1 / #sec-2-2 / 第7章安全边界 | 虽写出三元对象分工与 TTFT 延迟后移提醒，但未给出 11-01.webp 的最小六组件接口签名与 idempotent appends 要求，未吸收 WebSocket 单通道失明与含数据容器禁止 SSH 的可观测性教训，也未给出 Git 初始化注入与 MCP Vault Proxy 双模式、Session 切片与 prompt cache 变换解耦，以及 TTFT 指标缺少复现口径的警示。 |
| `Anth-12` | §5.1 | 缺少“0% pass@100 作为坏题警报”、CORE-Bench 42%→95% 与 METR 阈值错配排查案例、分维度独立 LLM 裁判、YAML tracked_metrics 指标清单（n_turns/n_toolcalls/n_total_tokens/TTFT/TPS/TTLT）、附录框架选型索引与瑞士奶酪六层衔接。 |
| `Anth-13` | 6.1 | 6.1 讲解「把长期凭据留在执行环境外」时仅引用 Goog-06，遗漏了 Anth-13 极具落地价值的 Git proxy 模式（scoped JWT + 分支/仓库语义校验 + 代理侧代签 commit 与注入真实 token），且未收入 sandbox-runtime 的 OS 原语 + 双 Socat + 双协议代理 + Log listener 蓝图。 |
| `Anth-14` | §6.2 | 缺少原文最具复用价值的生产工程模式：Stage 1→2 共享前缀缓存复用与 Sonnet 4.6 选型、Tier 1 迁移清理危险通配 Allow 规则、审真实世界影响规则（文件载荷/&& 链/脚本拼装）、工具 Description 剥离与来源追溯代价、多 Agent 出向拒绝 vs 回向仅告警的不对称契约，以及无头模式 claude -p 达阈值直接终止进程。 |
| `Anth-15` | §6.1 | 目前仅一句话带过且缺 clickable 链接，遗漏成熟原语 vs 自研组件定律、“白名单 = 能力授权”与 VM 内 MITM 代理、先解 symlink 再验路径、信任前延后加载配置/hooks/localhost 监听、拉取式 OTLP 与工具输出实时扫描、每会话可独立撤销缩权 Token 与 vsock 设计。 |
| `Anth-16` | 6.1 | §6.1 L423 对 Anth-16 的职责定性很准确，但仅有 4 句概述，未展开可迁移的工程模式（高频非可信服务与极简 TCB 的“虚拟加速器”拆分、安全 CI 多人审查签名加载门控、CPU↔加速器加密内存共享缺口检查清单、以及上游 API Server 明文层核查）。 |
| `Anth-17` | 5.3 先解释环境差异，再解释模型差异（L378–384） | L380 未给出关键定量锚点（6pp/p<0.01、5.8%→2.1%/p<0.001、p=0.40、错误率再降 1.6pp 而得分涨近 4pp）与校准判据（让 floor 与 hard kill ceiling 间得分差落在噪声内）；缺少 SWE-bench 交叉验证（+1.54pp）、多时段多日运行均摊 API 波动建议，以及资源约束与默认依赖策略（bn-fit-modify）的耦合机制。 |
| `Anth-18` | 5.4 / 第 6 章 | 5.4 仅简短引用 GCC 子集替换思路，漏掉单文件通过后的 delta debugging（成对组合失败排查）、防上下文污染（极简 stdout + 同行 ERROR 日志 + 预计算统计）、防时间盲区（--fast 单 Agent 确定/跨 VM 随机抽样），以及第 6 章可补充的 pkill -9 bash 进程域隔离反例与后期收紧 CI 门控经验。 |
| `Anth-19` | §5.4（L395–399） | 缺失 5 项落地细则：局部重写跨边界开销评估（3× 往返）、测试迁移防弱化审计（>100 条弱化断言）、Fingerprint Hash/遮蔽效应/特性标签分层、Verifier 作弊反例（Web Search 硬编码）与人工门禁、影子防重复计费不变量与双写 Merge Check。 |
| `Anth-20` | §6.4（行 468 附近） | 仅一段精炼摘要，缺少恒在线前提与瓶颈诊断清单、不迁出 Git 时的渐进路径（VCS 查询 API 化 + 内容寻址缓存分层隔离）、迁移期防线（防暴力扫日志、防对抗式审查过度防御），以及放弃全局锁合并队列前须具备的自动测试与回滚前提。 |
| `Anth-21` | 4.4 (L310–326) | 虽已准确提示 8 项植入反模式边界，但遗漏 claude-api Skill 审计命令与问题上报工具证据回流、Opus 5.5 迁移尖锐变化（thinking 默认常开、要求写出推理可能拒答、elapsed time 驱动并行子代理节奏）以及 FLT Git+SQL 案例与混杂因素。 |
| `Anth-22` | #sec-4-1 | §4.1 使用了作者构造的「设想售后团队」示例，缺少 Anth-22 原文的真实客服回归反例（1/2 偶发退化）、30–50 个常驻工具定义退化经验阈值、10 条黄金样本起步与事件时间戳回放，以及 /skill-creator、/skill-doctor、single-agent-loop-kit 四枚 /claude-api 命令与子代理作工具仍残留的 3 类失效。 |
| `Anth-23` | 6.4 当 Agent 写代码比团队验收还快 | 缺失 Stop Hook 底层退出码契约陷阱与参考实现：未写明 exit 1（测试框架默认失败码）会被误判为 Hook 损坏并直接放行结束（必须转 exit 2）、空 stdout + stderr 含 "no such file" 触发脚本缺失误判（须保留 echo "Checks failed"）、10 分钟默认超时放行、CLAUDE_CODE_REMOTE=true 云端守卫、以及 tail -n 80/8000B 截断与 /tmp/check.tries 状态机。 |
| `Anth-23` | 6.1 把能力边界画在真正有执行权的地方 | 缺失 Deny 规则与 OS 沙盒的实际绕过面和配置陷阱：.claude/settings.json 仅从启动目录加载、Bash Deny 纯文本匹配绕过（git checkout . / sh -c）、Read Deny 不防 grep -r / cat .env* / source .env 及子目录 .env.production、mod 可能压过 Deny、沙盒默认放行 shell token、仓库配置可放宽或关闭沙盒、不支持原生 Windows 以及沙盒「isn't a security boundary」的明确定位。 |
| `Anth-24` | §3.6 | §3.6 缺少 Anth-24 的四项硬核工程教训：禁止多 Agent 并发写共享汇总页（41/57→57/57）、用 shared log 协调跨会话构库 + 二次 Dreaming 修复断链（9 断链 + 3 新页）、按信息易变性与访问频率调度 Dreaming 算力，以及官方 Dreaming dynamic workflow Cookbook 与 knowledge-wiki Quickstart 入口。 |
| `Anth-25` | §4.2（第 291 行） | 第 291 行“将重复稳定分组固化为普通程序”属本书外推，与原文“保存 JS workflow 并在 Skill 中作为模板灵活改写”存在张力需区分归属；同时缺失三类单窗口退化机制、Tournament JS 外置对阵表千级排序、skeptic persona 降误报、每子 Agent 模型与 worktree 选配、并行重构禁高资源命令以及 Quarantine 权限隔离拓扑。 |
| `Anth-26` | 6.3 定时任务最危险的状态是看起来一切正常 | 遗漏 Vault 双注入路径（MCP 外置代理 vs Shell 占位符 + allowed_hosts）、MCP 失联会话照跑但缺工具的真实症状、runs/<date>.md 三态状态机、state 记忆库跨运行注入残余风险、ant apply 只建空库需先跑 seed-preferences.sh 以及 budget 美分字符串与暂停语义；另需标清独立交付队列与 300 张工单分页案例属于编者延伸而非 Anth-26 原文。 |
| `DS-01` | §5.3 / §7.2 | §5.3 虽已指出 DS-01 与 DS-17 同名极简模式工具表差异，但可补入 DS-01 截图中的原始工具名与 CONTEXT 快照覆盖语句作为落盘样例；§7.2 第 14 项可补充 DS-01 默认停用 hmr 热重载插件及 cordis_inspect（只读）与 cordis_mount（可变临时挂载）分离验收的工程细节。 |
| `DS-02` | 4.1 / 4.2（及运行时与事件处理相关章节） | 缺失 DS-02 量化工程账本（§7.1 四组读缓存 Token 与 §7.2 Router Prefill 批处理摊薄延迟）、多对多订阅免点对点通信解决共享环境冲突、Inline & Spill + 链式召回、异步 ReAct Loop start/stop、BYOM 无状态 daemon 与外部语义 Watchdog。 |
| `DS-03` | 3.3 Skill 应该何时出现，何时保持安静（line 218）及第 2/6 章可观测性相关小节 | 仅引用 60% 口径，遗漏了 dsh-context 实机 GIF 揭示的可观测性模式（Token 与五维耗时拆解、DNA 模式跨步/跨轮 diff、估算 219.7k vs 实际 256.9k 并显、多 Agent 编队泳道与成本归因）及无市场直装场景的 API 兼容与供应链安全债务。 |
| `DS-04` | §4.1（单主循环并发工具）、§4.2（时间账）及第 6 章评测 | 正文未提及 DS-04；§4.1 L271 仅讨论程序侧已知依赖并行只读查询，漏掉了模型原生并行工具调用需要宿主执行器真并发配套才能缩短墙钟时间；§4.2 L285 仍引用 1017 版成本质量对比未补注 1214 帕累托变化；且缺少 Ascend 算子“解决率+加速比”双轴评测与分母防坑提示。 |
| `DS-05` | 7.3 回到开头的重复通知（并校正索引映射） | 索引将 DS-05 映射至 ≈7.3，但正文检索 DS-05 / 000-philosophy 为零命中，§7.3（L520）实际仅引用了 (DS-07，MiniMax §4.1)。未将 DS-05 的三条强工程治理原则（默认值与提示词优先于概念/配置项膨胀、降噪靠收紧或暂停且禁止补发元通知、严禁为避免打扰而绕过限制）写入正文，且索引映射与正文引用不一致。 |
| `DS-06` | §1.1 / §1.2 / §1.5 / §4 / §6 | 正文 0 次直接引用 DS-06，却在 §1.5 直接使用 Ticket 与 Assignment 概念；缺失 DS-06 作为契约源头及 Trigger 幂等、Thread 串行 Eval 批合并、Policy 变动丢弃运行中 Eval、等待条件做成 Source、仅 Eval 可判 stop 强度等工程不变量 |
| `DS-07` | §7.2 第 16 项 | §7.2 第 16 项将 DS-07 与“策略更新后在办旧授权被网关当场阻断”并列，容易引发误读：DS-07 原文明确不立即撤销在办 Mandate（只发 policy-changed Input 并在恢复前重验），建议显式标注第 16 项是高于 DS-07 原型语义的生产网关加严要求。 |
| `DS-07` | §7.2 第 14 项 / §7.3 | §7.2 第 14 项（更换轮询插件/退役工具与目录冻结窗口）与 DS-07 核心主题关联较弱；§7.3 引用 DS-07 支撑“合并日常进展汇报”归属偏 DS-05/DS-10，建议补入 DS-07 真正支撑的 ignoredFromCard 区分统计、1h evals 健康窗（scripts/dsh-superagent status）与 24h 四条件漏斗。 |
| `DS-07` | §6.1 | §6.1 缺少 DS-07 可直接写成测试用例的宿主契约：orchestrator_route 批处理单项独立失败语义、Eval 排除排队耗时的计时起点、Eval never waits、取消订阅后所有权延续、以及 Source 停听导致 Reply 丢弃。 |
| `DS-08` | 1.5（及 Outbox / 重试相关节） | 1.5 表格 L88 将 DS-08/DS-12/DS-19 混写需拆分边界；缺失「模型调用前写入历史」与「重投前移除旧 Session 残留副本」的崩溃去重机制；缺失三套重试/退避与队头放行对比（408/429/5xx 3次不含 prepare；relay/delivery 2s→60s 严格保序；Channel 5s→300s 3次后放行）；缺失 GitHub 404 私库歧义重试+1天丢弃保留游标及禁用命令可被绝对路径绕过的警示。 |
| `DS-09` | §2.2 | §2.2 L126 口径可进一步精确：runtime/policy 位于主会话系统提示第 8 层末段、对话历史/Trigger cards 之前，保护的是前 7 层前缀而非历史段；且 Executor 系统提示根本不包含 runtime/policy，接单策略更新不影响 Executor 缓存。 |
| `DS-09` | §6.1 或 §7.2 | 遗漏提示词版本与校验工程契约（不可变全量版本、base revision 乐观锁拒冲突保草稿、零静默截断、同 turn 热读但不重启/唤醒会话、每会话消费版本审计）及主会话非阻塞守卫硬阈值（禁 sleep、Shell 超时 >30s 拒、作业等待 >5s 拒）。 |
| `DS-10` | 6.3 定时任务最危险的状态是看起来一切正常（#sec-6-3）及 7.2 十二项验收记录（#sec-7-2） | 正文对 DS-10 零直接引用，遗漏了跨页统一 24h 窗口、Honest state 计数严格等于列表长度、dropped message 双原因归因、已投递但无 non-stop Decision 且无 Executor ack 的灰色丢单态、五组配置 save history、Deployment 限制免重启热生效与飞书缺失链接进程生命周期内可搜的索引边界。 |
| `DS-11` | 6.1 把能力边界画在真正有执行权的地方 | 仅提及 DS-11 以操作者系统身份运行，缺失 worker-bin 防递归与未知文件阻断、worker-gitconfig 全替换（SSH→HTTPS、禁交互、清 GH_TOKEN/GITHUB_TOKEN）、Ticket 仓库 .git/config 夹带凭据/extraheader 拒绝，以及 lark-cli strict-mode bot 硬拒检与共享 keychain 删错陷阱等工程细节。 |
| `DS-11` | 6.1 / 7.2 加验 16 | 未指出本地 Management API 拥有面板级权限（可改执行环境与账号字段）却仅靠 127.0.0.1 + x-orchestrator-request: 1 + Origin 防跨站而无鉴权 token；在默认 danger-full-access 同账号下，Worker 可直接 curl 绕过「主会话工具禁改执行环境」的限制。 |
| `DS-11` | 6.3 定时任务最危险的状态是看起来一切正常 | 未收录 DS-11 的守护与巡检解耦模式：巡检须建在被监控服务外部的独立 profile、四态退出码 0/1/2/3 区分重启可修与重启无用，以及仅 stop 写 manually_stopped marker 而 restart 不写的设计。 |
| `DS-12` | 1.3 与 1.5 | 1.3 未显式引注 DS-12，漏掉了 receipts.behind（同 Ticket 同会话前序失败 < 3 次）、channelGone/channelIgnored 撤回语义及 reply 在无远端幂等时按 5s→300s 重试的风险；1.5 将 DS-08、12、19 合并概述，易误导读者以为 DS-12 本身已具备完整会话回放与远端幂等对账能力（实际 TextCache 重启即失）。 |
| `DS-12` | 第 2 章 / 第 4 章 | 未收录 DS-12 的具体模型接口与预算常量模板（主会话 14 / Executor 6 工具切分、noWait 5s/30s、评估窗口 400/1200 字符与 50 字符存根、RESOURCES 4000/8000 UTF-16 码元分页上限）。 |
| `DS-13` | §6.3（及第 1 章 Outbox / §7.2 验收项 8、14） | 正文零直接引用 DS-13（§6.3 仅引用 Anth-26），缺少毒丸消息（unreadable > 0）时 watch 仍报 ready 且游标前移的隐性丢数据风险、gone(410) 与 5s→300s 退避区分、同工单失败 3 次放行、policy.sync 1m→1h 退避、cursorAt 减 5 秒与 pollThreads 终态后 2 周窗口、AbortSignal/防 unhandled rejection 崩进程、Commands.withSignal 测试 Mock 陷阱及无幂等键时缺少 Unknown 态的口径提示。 |
| `DS-14` | 2.4（L157 附近） | L157 表述「DS-14 §4.4 的搜索任务可以在提取线索后丢弃旧工具记录」略超原文披露边界（原文 Discard-all 未说明是否及如何保留提取的线索）；且同样漏掉了上线前检查 role: tool 与 role: user 协议契约的硬核单元测试项。 |
| `DS-15` | §2.4 压缩前先做一次交接测试（及 §2.3 / §3.1 ACI / 沙盒恢复章节） | §2.4 L157 仅半句提及工具模式跨轮保留推理；遗漏 <\|DSML\|> XML 工具协议防转义失败（Table 4）、模拟工具消息踩坑警示（§5.1.1）、Quick Instruction 特殊 Token（Table 5）、SWA 三档 SSD 落盘与 lcm(m,m') 对齐（§3.5）、Token 级 WAL 防长度偏差（§5.2.3）、DSec 轨迹快进防非幂等重放（§5.2.5）及 MXFP4 QAT + Indexer BF16（2× top-k / 99.7% 召回）。 |
| `DS-16` | 6.1 把能力边界画在真正有执行权的地方 | §6.1 仅一句话提及子进程清理与已发通知不可收回，未覆盖 DS-16 §5.1.4 / §6.3 的语言级能力介导（inject + Proxy + 无感 intercept）防不住同进程不可信代码直访底层对象、须借助外部沙盒与 Bridge Fiber；也未补入 §6.6 名义键名导致的接口漂移与键名冲突风险。 |
| `DS-16` | 7.2 十二项验收记录（加验项 14） | 加验项 14 虽列 DS-16，但故障注入缺少针对论文核心脆弱点的三项检查：dispose 幂等一次性执行与真可逆性断言（应对未校验见证）、原地覆写提供者不触发下游重载与有序链不可交换测试（及 Service Broker 滚动更新对照）、HMR 语法错误事务回滚与循环依赖退化为 declined。 |
| `DS-17` | §4.1 为什么有人增加子代理，有人把它们收回来 | §4.1（L273）漏掉了多 Agent 训练的 DAG 关键路径 derived-latency 奖励（弱化服务端排队噪声）、FrontierSWE v2 结果，以及 spawn_teammate（fresh/fork）/team_task_*（乐观 revision 检查+advisory scope）/interrupt_agent 的具体契约。 |
| `DS-17` | §5.3 先解释环境差异，再解释模型差异（及部署缓存小节） | §5.3（L386）仅引附录 B.1 极简模式差异，漏掉 §5.3.1 评测防作弊清理清单与反编译逃逸反例、§5.1.3 DSec 噪声隔离（sub-NUMA 提密 1,000→>2,500、SCHED_IDLE + core scheduling）、Table 5 同家族跨版本波动（达 1.4pt），以及 SWA Bounded Replay 引入的缓存命中位置依赖非确定性风险。 |
| `DS-18` | 5.3 先解释环境差异，再解释模型差异 | 5.3 仅引用校验文件残留，遗漏 §6.4 非文件信道作弊（Socket 伪造、外部镜像源/Go proxy）与非恶意破坏（/proc 崩溃内核、误炸自身容器、yes 无界 stdout 耗盘），且未提示缓存冷热/DAX/SMT 干扰本身改变延迟与成功率。 |
| `DS-18` | 7.2 十二项验收记录（加验项 16）及高密沙箱工程速查 | 7.2 加验项 16（调整审批、策略或沙箱）未引用 DS-18，缺失 AppArmor 拦截容器内 root 访问代理 Socket/日志、动态 eBPF 白名单、stdout 字节硬上限及 pause/resume 后状态回收校验，且全书缺失 dockerd 30 行插层、ublk+256 KiB 二级缓存、virtio-pmem 1/64 元数据税与 CPU 飙升权衡、power-of-k+Edge 否决等实操参数。 |
| `DS-19` | §5.3 / §7.2 加验项 16 | §7.2 加验项 16 仅提出沙箱后端不可用须拒绝执行，未纳入 RunnerFailureRule（退出码门控 + 整行精确排除信息性通知 + 致命签名合取）来区分“沙箱正常工作拒绝命令”与“runner 启动前失败”，也未提示带内 stderr 存在受限子进程伪造致命诊断行的风险。 |
| `DS-19` | §1.5 / §2.4 | 缺少 DSH 事件溯源与压缩实现的四个硬工程契约：SessionEventEnvelope 默认必选/ignorable?: true 才可跳过、JSONL 不可变 generation（session.vN.jsonl[.zstd]）排他发布、compaction/summary 中 shadowedRange 为位置跨度（start 可能大于 end）须以 shadowedSeqs 为准及未闭合锁边界、以及默认复用最新助手消息路由生成摘要。 |
| `DS-19` | §2.2（L127）与 §4.1（L273） | §2.2（L127）存在与全景全书 §2.4 同样的口径合并问题（需拆开系统头节点重建与运行时上下文快照追加）；§4.1（L273）还可补充 agent-team 的 setEnabled 仅根 Session 可调（先立即生效再刷盘）及 TEAM_TASK_PERSISTENCE_UNCONFIRMED（持久性未知须先读回）两个边界。 |
| `Goog-01` | §4.1（L271–272）或新增编排与治理落地小节 | 仅引用并行只读查询与汇合条件，遗漏了 Loop/Iterative refinement/Swarm 退出条件缺陷导致的死循环与不收敛风险、Sequential 无法跳过慢步骤的累积延迟、Parallel gather 冲突解决复杂度、ReAct 工具观察错误传播与 Model thinking 调试轨迹、ADK 三类工作流原语及 Agent Gateway/Identity/Registry 治理组合。 |
| `Goog-02` | #sec-1-1 | 索引标注 ≈1.1，但正文零引用 Goog-02，缺乏从初学者概念到三元生命周期拆分的工程桥梁：MCP 解决传统 API 缺动态上下文的动机、四步原型到两阶段部署路线，以及 SQL 校验/IAM 过滤放在模型外安全检查点的具体清单。 |
| `Goog-03` | ≈5.1 从业务终态反推测试环境 | 5.1 节聚焦终态测试夹具，未呈现 Goog-03 的三层验证发布阶梯（Unit tests → Trajectory analysis → sandbox/canary/production），未点明实时决策日志是轨迹分析前置条件，也未在接口边界说明 MCP（无状态工具）与 A2A（跨框架有状态协商）的分工。 |
| `Goog-04` | §3.5 数据库问答的难处往往在分母（#sec-3-5） | §3.5（L243–L247）分母去重测试集写得扎实，但提及 Goog-04 时仅覆盖 Schema Ontology 与 Query Blueprint，遗漏工程落地最关键的 Value Searches（数据库内置向量+文本混合检索实体消歧）、Templates 与 Facets 的分层复用契约（含表别名规范），以及将多目标打分下沉为数据库存储过程（school_score）的确定性解耦边界。 |
| `Goog-05` | sec-3-6 | 遗漏源端变更检测与旧定义退役、自定义 Evaluation Set 回归、软件式版本回滚、双层权限分离与 OKF 序列化边界，且未警示原文未披露置信度校准方式、以及「原地修改核心指标公式」在超阈值时可能绕过删除类人工拦截的工程风险。 |
| `Goog-06` | §1.1 与 §6.1 | §1.1 未展开“应用感知空闲检测须由沙盒命令运行时与宿主机执行器协同设计”及 DAX/CoW + 三层存储防槽位耗尽；§6.1 缺 virtio-vsock 无网卡 IPC 边界、禁访云元数据服务器、本地代理绑定 Titan 证明、SPIFFE 不可外用与快照静态加密授权令牌解锁链路。 |
| `Goog-07` | §4.3 (L293–308) | 索引映射至 ≈§4.3，但正文 L293–308 未显式引用 Goog-07；缺少五级 Shift Left 排障阶梯、Markdown 锚点下置上下文工程技巧、工具与上下文优先于自建定制 Harness 原则、ADK 预执行拦截 Hook + 5 轮闭环上限最小模板，以及快模型 + 编排/改前审计 + 领域知识包的三层栈选型参考。 |
| `Goog-08` | §1.1 及第 4、6 章 | 正文未直接引用 Goog-08；缺少配置面（Managed Agents API）与调用面（Interactions API）分离、临时沙盒预置 Skills/MCP/服务端工具、>2 分支迁移阈值、零定量指标与无恢复/幂等语义提示，以及发文时 A2A/治理集成 coming soon 的成熟度边界。 |
| `MiniMax-01` | #sec-3-2 | 缺少 Tool Search 完整工程阈值与过程代价账本（>64 工具或 >min(27.5k, 15% window)；中文查英文 Schema Recall@5=0.111 倒逼 ≤2k 目录；请求 +26%、首调推迟 ~1 轮、调用错误翻倍 0.13→0.26）与技能描述 30 天半衰期预算规则。 |
| `MiniMax-01` | #sec-3-3 | 缺少 PTC 沙箱契约与挂钟时间反例（Zulip Mobile 请求 134→64 但耗时 17.6→19.5 min），以及 §3.5 表 6 异步压缩触发线扫描（0.95→0.6 L_max 主成本 -26%，关检索后 BEAM 得分 0.65→0.47）。 |
| `MiniMax-01` | #sec-2-4 | 基本未吸收 §3.6 紧凑浏览器与桌面感知工程（外层 run_code 包单步浏览器工具为何失效、Playwright 实时定位脚本、单行 DOM 7,035→925 字符、computer_batch 与无障碍树语义差分、OSWorld 严格满分 56→54 与 M3.1-Flash 留出模板 -5.1 pt 灰区）。 |
| `MiniMax-01` | #sec-5-2 | 缺少 §6.1 双速迭代闭环与客户端 50 场景性能发版门禁（冷启动、空闲 CPU/RSS、长会话滚动、流式延迟、长稳压测及验证器历史重放校验 1,687 条仅改 2 条）。 |
| `OAI-01` | 2.1 先估一次循环到底读了多少（#sec-2-1）及沙盒/工具授权相关章节 | 仅一句带过循环拆分，缺失无状态 vs previous_response_id 取舍、ZDR 解密密钥持久化模型（PR #642/#1641）、call_id 配对与 reasoning/function_call/function_call_output 原样回填契约、开放 Open Responses 端点矩阵（ChatGPT / API Key / --oss Ollama & LM Studio / Azure）及 MCP 工具不在 shell 沙盒内的边界提示。 |
| `OAI-02` | 4.3（L294–308） | 4.3 仅用四步通知修复示例简短带过，漏掉完整 docs/ 目录布局（exec-plans/、tech-debt-tracker.md、QUALITY_SCORE.md、generated/、references/*-llms.txt）、临时观测栈与 SLO 提示词（<800ms/<2s）、固定 6 层依赖与 Providers 边界、依赖内化策略、doc-gardening + GC 双周期维护及少阻塞合并哲学的适用前提。 |
| `OAI-03` | §3.3 | 已准确记录 Glean 触发率下降约 20% 及不可误读提示，但缺少 Salesforce Skill 73%→85%/TTFT -18.1% 案例、双层 network_policy 与 domain_secrets 工程契约、/mnt/data 产物边界及 Local/Hosted shell_call 同构迁移路径。 |
| `OAI-04` | 1.1 节（sec-1-1）及工具/安全实现章节 | 全文未直接引用 OAI-04，缺少其hosted vs custom tool 边界、并发会话流式多路复用、按命令 output cap 头尾截断、SQLite 结构化存储、Sidecar 出向代理占位符注入与 Skills 三步解包清单，也未警示原文引言提及「超时与重试」却未给出具体协议的缺口。 |
| `OAI-05` | 4.3 仓库可读性比再加一页指令更有价值 | 4.3 节（L305）仅用半句话提到「OAI-05 的长任务计划」，缺少四文件契约（含 non-goals、decision notes、stop-and-fix、keep diffs scoped、documentation.md 审计日志）的可复制工程模板，以及「绿地空仓库 + 全权限」向存量受控仓库迁移时必须补齐的防篡改校验与生产安全门禁。 |
| `OAI-06` | 1.5 / 4.1 / 4.3（恢复分层、并发调度与仓库可读性） | 缺少可直接落地的协议与防坑细则：Codex App Server 4 步握手与 stdio 隔离 stderr（10MB 行缓冲）、同线程续跑只发 continuation guidance 不重发初始 prompt、4 个生命周期钩子的致命/忽略语义、仅 Todo 受阻塞检查的边界、未支持动态工具返回失败但不断开会话，以及仅采信绝对线程累计 Token 做差以防双倍计费。 |
| `OAI-07` | 1.1 从一条请求开始，找出需要持久化的东西（#sec-1-1） | 正文零直接引用 OAI-07，缺少 codex exec / Codex SDK / Codex app-server 工程选型矩阵，以及 app-server“本地 Codex 进程”向多租户服务端部署、审批挂起恢复与写操作幂等映射的落地追问。 |
| `OAI-08` | 2.2 / 2.3 | 缺失 allowed_tools、metadata、usage.prompt_tokens_details.cached_tokens、context_management compaction 与 prompt_cache_retention 参数契约；未提推理模型 Responses API (+40%–80%) 与 reasoning_effort 杀手、hash(user_id) % N 三档分桶键设计，以及 2.3 排查表缺少 response_format/reasoning_effort/Realtime auto 截断/Batch 不支持 o3·o4-mini 缓存等根因。 |
| `OAI-09` | 5.1（行 351） | 将四组近邻问题的第三组表述为“加入不相关的历史咨询”，与原文 `test-03`（添加相关的业务领域背景如 Responses API）存在轻微口径偏移；同时遗漏 `codex exec --json` 事件契约、`--output-schema`（`additionalProperties: false`）、第二步评审未显式加 `--sandbox read-only` 的隐患、子串匹配（`includes("npm install")`）的脆弱性，以及原文示例代码未包含真正 Skill 触发断言的警示。 |
| `OAI-10` | §5.5 让一次复盘变成下一次发版的约束（第 404 行） | 缺少 7 类信号融合进 halo_optimization_context.jsonl 的 OpenInference Schema 与 trace_ 前缀剥离强校验、内置校验器真实代码级反例（check_evidence_coverage.py 仅验路径存在且信任 Agent 自写 JSON、validate_output_contract.py 放行空行 CSV）、Promptfoo 冻结 provider 接缝与无条件追加 llm-rubric、ZDR 本地导出器与 GPT-5 compaction temperature=0.0->1.0 绕行，以及交接单 7 标题强校验与防“优化 Agent 改评测脚本”边界。 |
| `OAI-11` | §6.2 分类器的误报和漏报必须一起看 | §6.2 第 444 行仅用两句带过，缺失 DNS 域名与记录类型白名单及双层独立阻断、给检测管道本身写自动化测试以防环境静默排除、严禁以“未获得有用信息”降级违规尝试监控、以及离线缓存需剔除公开基准与隧道文档避免助长查题与绕过研究。 |
| `OAI-12` | #sec-1-1 (L35) | 仅一句话并列 OAI-12 与 Goog-06，缺少评估托管 Agents API 时的关键工程核查点：控制面数据驻留（Sandbox 在 VPC 不等于 Harness 不出境）、vault_ids 未文档化风险、versioned harness 升级回归边界以及“API 无附加费”之外的真实 TCO 口径。 |
| `OAI-13` | 6.2（或另开一段区分「分类器评测」与「RL 自动对抗闭环」） | L444 将 OAI-13 简化为「把实际误判整理成可重复的无害测试」，遗漏了主动探索长程未知失败的 RL 自动红队—反事实仿真—双轨修复闭环核心工程思路；同时放在「分类器的误报和漏报必须一起看」下未澄清原文并未披露任何误报/漏报/过度拒绝率定量指标，也未点明其强依赖厂商白盒推理轨迹与 RL 算力的适用前提。 |
| `OAI-14` | 4.2（L287）与 7.2（L512、L515） | 遗漏子 Agent 不支持 function tools（应补入 7.2 第 13 项加验）；7.2 第 16 项未明确澄清 OAI-14 原生并不提供子代理级凭据降权或写阻断，阻断须落在外层网关/MCP Server/审批层；此外缺少 turns.retrieve 二次查询、agent_id vs subagent.created ID 区分、enabled: false 须省略 max_concurrent_subagents 及配置变更仅对新会话生效等 API 契约细节。 |

## 3. 高频跨篇外部引用 Top 25

| 被引用次数 | URL | 引用篇目 |
|---:|---|---|
| 5 | https://github.com/openai/codex | DS-17, MiniMax-01, OAI-01, OAI-07, OAI-12 |
| 5 | https://openai.com/index/harness-engineering/ | DS-16, Goog-07, MiniMax-01, OAI-02, OAI-06 |
| 5 | https://www.anthropic.com/research/building-effective-agents | Anth-01, Anth-03, Anth-06, Anth-10, Anth-21 |
| 4 | https://claude.com/product/claude-code | Anth-08, Anth-12, Anth-25, Anth-26 |
| 4 | https://enterprise.gemini.google.com/signup/gemini_team | Goog-03, Goog-04, Goog-05, Goog-08 |
| 4 | https://openai.com/index/unrolling-the-codex-agent-loop/ | OAI-01, OAI-04, OAI-05, OAI-08 |
| 4 | https://platform.claude.com/docs/en/agent-sdk/overview | Anth-01, Anth-09, Anth-10, Anth-12 |
| 4 | https://platform.claude.com/docs/en/managed-agents/overview | Anth-01, Anth-11, Anth-24, Anth-26 |
| 4 | https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents | Anth-10, Anth-11, Anth-12, Anth-21 |
| 4 | https://x.com/mr_mofun/status/2133530353814192356 | Anth-08, Anth-14, Anth-18, Anth-20 |
| 3 | http://claude.ai | Anth-08, Anth-09, Anth-12 |
| 3 | https://blog.cloudflare.com/code-mode/ | Anth-06, Anth-07, MiniMax-01 |
| 3 | https://docs.cloud.google.com/agent-registry/overview | Goog-01, Goog-06, Goog-08 |
| 3 | https://docs.cloud.google.com/gemini-enterprise-agent-platform/govern/gateways/agent-gateway-overview | Goog-01, Goog-06, Goog-08 |
| 3 | https://github.com/anthropic-experimental/sandbox-runtime | Anth-13, Anth-15, MiniMax-01 |
| 3 | https://github.com/deepseek-ai/deepseek-harness | DS-01, DS-19, MiniMax-01 |
| 3 | https://modelcontextprotocol.io/ | Anth-05, Anth-07, Anth-08 |
| 3 | https://www.anthropic.com/engineering/harness-design-long-running-apps | Anth-11, Anth-21, DS-16 |
| 2 | http://anthropic.com/careers | Anth-09, Anth-17 |
| 2 | https://adk.dev/ | Goog-01, Goog-07 |
| 2 | https://arxiv.org/abs/2506.07982 | Anth-12, DS-14 |
| 2 | https://arxiv.org/abs/2512.02556 | DS-14, DS-18 |
| 2 | https://arxiv.org/abs/2608.25512 | DS-16, DS-18 |
| 2 | https://arxiv.org/abs/2609.19969 | DS-17, DS-18 |
| 2 | https://assets.anthropic.com/m/64823ba7485345a7/Claude-Opus-4-5-System-Card.pdf | Anth-15, DS-14 |
