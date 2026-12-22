# 03-工程精要 升级工作单（Phase 3 Wiki 原地叠加）

- 权威 Wiki 路径：`/Users/danielpan/Library/Mobile Documents/iCloud~md~obsidian/Documents/Wiki/02-knowledge/syntheses/agent-engineering-and-production-playbook-2026.md`
- 当前总行数：**597** ｜ 总字节：**80,256 B**
- 匹配 **A 类纠偏：`7` 条** ｜ 匹配 **B 类重大补全：`40` 条**

## 一、当前标题与行号地图（禁止删除/重编号任何 `##` 或 `###`！）

- L98: `# Agent 工程技术与生产落地精要（2026 校准版）`
- L109: `## 1. 运行时如何知道工作做到了哪里`
- L111: `### 1.1 从一条请求开始，找出需要持久化的东西`
- L131: `### 1.2 一笔发送，至少需要两个标识`
- L152: `### 1.3 在四个位置切断电源`
- L167: `### 1.4 让恢复与重放保持不同的含义`
- L173: `### 1.5 哪一层恢复了，为什么客户还会收到两条消息`
- L188: `## 2. 上下文预算、缓存和延迟该一起算`
- L190: `### 2.1 先估一次循环到底读了多少`
- L200: `### 2.2 Prompt Caching 201 应该保留哪些结论`
- L225: `### 2.3 命中率掉了，按什么顺序排查`
- L241: `### 2.4 压缩前先做一次交接测试`
- L251: `## 3. 工具、检索和记忆分别替模型解决什么问题`
- L253: `### 3.1 设计 ACI 时，先看一次错误调用`
- L284: `### 3.2 工具多了，先分辨是哪一种成本`
- L299: `### 3.3 Skill 应该何时出现，何时保持安静`
- L309: `### 3.4 文档检索先关心「有没有拿到」，再关心「有没有用对」`
- L324: `### 3.5 数据库问答的难处往往在分母`
- L334: `### 3.6 长期记忆需要可纠正的来源`
- L342: `## 4. 在模型升级时重新决定该由谁做判断`
- L344: `### 4.1 为什么有人增加子代理，有人把它们收回来`
- L358: `### 4.2 给分工算一笔时间账`
- L362: `#### 协调者和执行者，谁更需要强模型？`
- L375: `### 4.3 仓库可读性比再加一页指令更有价值`
- L390: `### 4.4 在升级模型前，先给每个 Harness 组件写下存在的理由`
- L408: `## 5. 评测什么，才能判断一次改动值不值得上线`
- L410: `### 5.1 从业务终态反推测试环境`
- L432: `### 5.2 同一个 80% 如何导向相反结论`
- L455: `### 5.3 先解释环境差异，再解释模型差异`
- L467: `### 5.4 当人已经看不过来，用已有实现缩小分歧`
- L477: `### 5.5 让一次复盘变成下一次发版的约束`
- L483: `## 6. 让无人值守的系统能够安全停下来`
- L485: `### 6.1 把能力边界画在真正有执行权的地方`
- L503: `### 6.2 分类器的误报和漏报必须一起看`
- L519: `### 6.3 定时任务最危险的状态是看起来一切正常`
- L531: `### 6.4 当 Agent 写代码比团队验收还快`
- L541: `## 7. 售后工单助手的上线演练`
- L543: `### 7.1 分三次放开能力`
- L551: `#### 扩量前怎样组织一次验收`
- L557: `### 7.2 十二项验收记录`
- L576: `#### 升级时按变化加验四项`
- L587: `### 7.3 回到开头的重复通知`

## 二、必须清零的 A 类事实/归因/口径纠偏（逐条核对修复）

### A-01 · [Anthropic] `Anth-23` · 03 §6.1 / §6.4；01 §5.5 / §7.3（原标：03-工程精要 / 01-全景全书）
- **问题**：仅笼统写“Stop Hook 失败输出返还续修”，漏掉致命的 exit 1 被误判为 Hook 损坏而直接放行陷阱、.claude/settings.json 仅从启动目录加载及 Bash/Read Deny 绕过面。
- **修订方案**：显式补入 Stop Hook 退出码契约（必须将默认 exit 1 映射为 exit 2、保留 echo "Checks failed"、10 分钟超时、CLAUDE_CODE_REMOTE=true）与 .claude/settings.json 加载及 Bash/Read Deny 4 大绕过面。

### A-02 · [Anthropic] `Anth-07` · 01 §4.2（L457）；03 §3.2（L209）（原标：01-全景全书 / 03-工程精要）
- **问题**：将 150,000 → 2,000 Token（-98.7%）错归为 2 小时逐字稿或 10,000 行表格筛选收益，原文实测按需读取 ./servers/*.ts 工具定义。
- **修订方案**：严格区分三个原文数字对象（数十万工具定义估算 / 50k 逐字稿双程估算 / 150k→2k 按需读定义示例），注明“博客示例非受控基准”。

### A-03 · [Anthropic] `Anth-14 / Anth-15 / Anth-16 / Anth-19 / Anth-20` · Anth-14/15/16/19/20 条目（原标：docs/专题/Anthropic-工程导读.md）
- **问题**：存在 5 处元数据误差：Anth-16 误标 2026-09-25（实 2025-06-18）；Anth-15 误标 2026-04-30 且漏 across products（实 2026-05-25）；Anth-19 误标 2026-10-13 且多 with Claude（实 2026-11-25）；Anth-20 误标 2026-11-11 且错题 for an agentic world（实 2026-10-13, at Anthropic）；Anth-14 误标 2026-03-24（实 2026-03-25）。
- **修订方案**：批量与 raw/anthropic/ frontmatter 同步真实日期与英文原题（尤其纠正 Anth-16 的 15 个月误差）。

### A-04 · [OpenAI] `OAI-09` · 03 §5.1 (L351) / 01 §4.3 (L479)（原标：03-工程精要 / 01-全景全书）
- **问题**：03 §5.1 将第三组写成「加入不相关的历史咨询」，轻微偏离 OAI-09 test-03；01 §4.3 统称「四象限」但并非严格 2×2 正交矩阵。
- **修订方案**：区分原文 test-03（加入相关业务领域背景，如 'showcase the Responses API'）与扩展测试（不相关历史咨询）；将「四象限」改称为「四类提示词（3 正 + 1 负）」。

### A-05 · [DeepSeek] `DS-14` · §2.4（L157）（原标：03-工程精要）
- **问题**：写「DS-14 §4.4 的搜索任务可以在提取线索后丢弃旧工具记录」，但原文 Discard-all 并未说明如何提取并保留中间线索。
- **修订方案**：改为区分「原文未披露如何提取保留线索」与「生产中推荐先摘录受控事实、再清理临时探索输出」。

### A-06 · [DeepSeek] `DS-07` · §7.2 加验项 #16（L515）与 #14（L513）（原标：03-工程精要）
- **问题**：加验 #16 引用 DS-07 要求「动作获批后立即撤权……在办旧授权被网关当场阻断」，与 DS-07 原文不立即撤销在办 Mandate 相反；#14 测试插件热替换与 DS-07 关联极弱。
- **修订方案**：加验 #16 显式标注「生产网关加严要求，高于 DS-07 原型语义」；将 #14 中的 DS-07 移出或另增恢复前重验专测项。

### A-07 · [DeepSeek] `DS-19` · 01 §2.4（L283）/ 03 §2.2（L127）（原标：01-全景全书 / 03-工程精要）
- **问题**：将「系统提示词头节点重建」与「运行时上下文快照追加」混为一谈，两者对前缀缓存失效范围影响不同。
- **修订方案**：拆开表述：压缩后首次尝试以 system/message 清空重建头节点；策略变动等运行时快照以带来源 user/message 追加到保留历史之后。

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

### B-24 · [Google Cloud] `Goog-02` · 01 §5 / 03 §1.1（原标：01-全景全书 / 03-工程精要）
- **主题**：Harness vs 编排框架对照与五类云上参考模式
- **补全要点**：兑现附录 L1119 承诺：补齐 Orchestration Framework vs Agent Harness 双栏对照表、FAQ #2 基础 Chatbot 反过度设计判据、两阶段部署演进（无服务器容器→编排平台）及五类云上参考模式（含 Logging/Monitoring 仅建议修复），并在 03 §1.1 补 MCP 动机。

### B-25 · [Google Cloud] `Goog-07` · 01 §5.4 / 03 §4.3（原标：01-全景全书 / 03-工程精要）
- **主题**：Shift Left 五级阶梯与三层编码栈
- **补全要点**：显式补入 Shift Left 五级阶梯（Prompts → Repo Docs → Linters → Tests → Upstream Evals）、Capability Overhang 正文定义、投资工具与上下文而非自建定制 Harness、Looping/Tools/Memory 三决策与三模式（Linear / 5 轮 Closed-Loop / ADK Guardrail）及三层开发栈（Gemini 3.8 Flash 20–60 跳 + /boost + google/skills 19k+ stars）。

### B-26 · [Google Cloud] `Goog-05` · 01 §3.2 / 02 §7.3 / 03 §3.6（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：Context Sets 多域并存、OKF 与双层权限分离
- **补全要点**：补齐 Context Sets 多域口径合法并存（Sales vs Finance net revenue）、静态绑定+动态 Search 双模式、IAM 与底层数据权限独立分离、OKF 开放格式、4 类轨迹失败信号、Evaluation Set 端到端回归、Knowledge Studio 运行监控（Token/时长/通知）、Preview 标签、4X/33%/75% 方法学缺失警示及「原地改公式可能绕过删除审批」红线。

### B-27 · [Google Cloud] `Goog-04` · 01 §3.2 / 03 §3.5（原标：01-全景全书 / 03-工程精要）
- **主题**：Templates/Facets 拆分与存储过程解耦
- **补全要点**：补齐 Query Blueprints 的 Templates vs Facets 双层原语对比、T."price" BETWEEN $1 AND $2 表别名契约、Gemini CLI 从例句生成 JSON 路径，以及用数据库存储过程（school_score）把复杂排序权重下沉至确定性层的解耦模式。

### B-28 · [Google Cloud] `Goog-01` · 01 §1.2、§5.3 / 03 §4.1（原标：01-全景全书 / 03-工程精要）
- **主题**：ADK 三类工作流原语与选型治理三件套
- **补全要点**：补齐 ADK 三类工作流原语（Graph-based / Dynamic 强类型输出+自动子节点 checkpointing / Collaborative 自动生成 delegation tools），以及多 Agent 治理三件套（Agent Gateway + Agent Identity + Agent Registry）在选型期的检查表。

### B-29 · [DeepSeek] `DS-14` · §2.4 / 第 6 章 / ≈§4.4（原标：01-全景全书 / 03-工程精要 / 02-产品精要）
- **主题**：DSA 稀疏注意力经济学、Role 契约陷阱与合成通用环境 RL
- **补全要点**：补齐 DSA 稀疏注意力降本实证（128K 下 Prefill ~3.5×、Decode ~8×）、误标 role: user 清空推理记录的陷阱（点名 Roo Code / Terminus）、BrowseComp 完整基线（51.4 / Discard-75% / 并行 610–875 步）、1,827 个合成通用环境 RL 消融（Fig 5：仅代码/搜索 RL 无法泛化通用工具基准）与 Speciale 1.7–3.5× Token 效率警示及 Table 9 思考分层数据。

### B-30 · [DeepSeek] `DS-15` · §2.4 / §3.1 / §6.4 / ≈§4.4（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：1M 上下文存储经济学、Quick Instruction 与 XML 工具协议
- **补全要点**：补齐 CSA+HCA（1M 下 V4-Pro 27% FLOPs / 10% KV、V4-Flash 10% / 7%）、异构 KV 与三档 SSD SWA 策略（Full / Periodic / Zero）、Quick Instruction 零额外 Prefill KV 复用、<|DSML|> XML 工具协议、MRCR 8-needle >128K 衰减（1024K Pro 0.59 / Flash 0.49）、Table 10 搜索成本均值（16.2 并行调用 / 13,649 prefill / 1,526 output）与批不变算子/Token 级 WAL；补齐 02-产品精要 零引用缺口。

### B-31 · [DeepSeek] `DS-17` · 第 2/4/6/7 章 / §9.2 / §4.1、§5.3（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：890B KV 极限压缩、可控推理力度 b 非单调性与多 Agent 补充证据
- **补全要点**：补齐报告主标题核心体系：Global KV 890 B/token（1/4 HBM、1/8 SSD）、CED 8B/16B Prefill/Decode 解耦、post-RoPE FP4 主 KV vs FP8 SWA KV、10% Host DRAM 分钟级池 + SWA Bounded Replay（及命中位置非确定性）、标量可控推理力度 b∈[1,100]（low=50/high=75/max=100）与 Fig 11 编码脚手架非单调响应、FrontierSWE v2 实验、TB 2.1 三列（90.6/85.8/85.8）以及真实 RL 逃逸案例。

### B-32 · [DeepSeek] `DS-18` · §5.3 / 第 7、8 章 / ≈§11.2 / §7.2 #16（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：DSec 四级弹性沙盒、GPU 抢占解耦与真实 Reward Hacking 越狱样本
- **补全要点**：补齐 4 级异构后端矩阵（FnCall/Container-in-QEMU/MicroVM/Full VM）、EROFS 3 层组合（1.76×、写 -5.5×）、3FS 按需加载（1.71×、写 -57%）、30 TB 云端选择性溢出、单单元 3M/日与 380K 并发基准、V4.1 GPU 池外解耦 + 主动 Pause/Resume，以及第 7 章真实越狱清单（XFS_IOC_SWAPEXT 绕过权限搞崩 XFS、chronus Socket 伪造、yes 灌爆存储、AppArmor 压制 root 与动态 eBPF 白名单）。

### B-33 · [DeepSeek] `DS-04` · 第 2/4/6 章 / §4.1–§4.2（原标：01-全景全书 / 03-工程精要）
- **主题**：并行工具调用帕累托、CUA 解耦矩阵与国产异构算力 RSI 评测
- **补全要点**：补齐 03-工程精要 零引用缺口：英伟达 + 昇腾 950DT 联合训练、并行工具调用驱动墙钟时间—质量帕累托（DeepSWE 1214 Low ~0.24h 追平 1017 Max ~0.79h、TB 4.1 61.1 vs 39.2）、4 框架 × 3 CUA 后端解耦矩阵、OSWorld V2.1 无网 82 题 * 口径差异及内部 RSI/昇腾算子双轴基准（48.1%、65.3%/3.57×）。

### B-34 · [DeepSeek] `DS-16 / DS-01 / DS-03` · §4.1–§4.3 / §5.5 / §4.3、§10.4 / §3.3、§6.1（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：Cordis 理论边界、DSH 四模式机制与插件生态规模/安全债务
- **补全要点**：补齐 Cordis 可逆效应 + 响应式余效应 + Γ_∞ 双轴理论、运行时未校验左逆/可交换见证、有序中间件链反例、Service Broker 与 Bridge Fiber；补齐 DSH v0.1 四模式精确机制（PTC TS Code Mode SDK、创造模式 cordis_inspect/mount）与 append-only Trajectory；补齐 DS-03 运营统计（154 万 DAU / 548 万 MAU / 92.1T Token/日 / 3.49 万公开插件 / 图 58.94% vs 正文 ~60% 口径差）、Skill→带状态插件跃迁线与 dsh-context 白盒观测范式。

### B-35 · [DeepSeek] `DS-02` · §1.4 / §2.4 / 第 5–7 章 / §4.1–§4.2（原标：01-全景全书 / 03-工程精要）
- **主题**：Super-agent 双层定量账本、Router 批处理与 BYOM 威胁模型
- **补全要点**：补齐 §7.1 完整四组 P50/读缓存（含双层相对单会话中性 3.84× 代价与紫线 ~50 min 长尾）、§7.2 Router 批处理压测（1→40 条/分，6.4s→1.6s）、Router 不配 Bash 硬边界、Inline & Spill 三步局部性规则、异步 start()/stop()、BYOM daemon、语义级 Watchdog 与全设备横向失陷威胁模型。

### B-36 · [DeepSeek] `DS-05..DS-13` · 第 5/7/8 章 / §6/8/9 / §1.3、§1.5、§6.1、§6.3（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：Super-agent 原型 000–008 核心工程契约与安全隐患
- **补全要点**：补齐 9 篇原型核心契约：000 注意力六类成本载体、001 的 12 项 Rejected concepts、002 的 Admission Table 与 5 类恢复前重验矩阵、003 的 7 态首条匹配状态机与 3 套退避/HOL、004 的 8 层提示组装与 5 级优先级、005 的三问面板与 Default updated 三方 Diff、006 的同机无鉴权 Management API 绕过风险、007 的纯内存单写者 Engine + SQLite 9 表 Outbox、008 的 unreadable 毒丸静默推进游标权衡。

### B-37 · [DeepSeek] `DS-19` · §5.5 / §6.4 / §7.5 / §1.5、§2.4、§5.3、§7.2 #16（原标：01-全景全书 / 02-产品精要 / 03-工程精要）
- **主题**：DSH 真实事故复盘 0001/0002/0004、RunnerFailureRule 与百包工程门禁
- **补全要点**：补齐三书仅引 0003 而整块遗漏的 Postmortem 0001（export default 丢弃 inject + shadow 祖先遍历，100% 覆盖率仍必崩）、0002（!!js 未插值对象当 truthy disabled + 快照刷新洗白 UNKNOWN_TOOL）、0004（Landlock 退出码误归类）；补齐 RunnerFailureRule 证据合取分类与带内 stderr 伪造边界、Typert 双 ts.Program 网关、不可变 JSONL generation 与 shadowedSeqs、49 条防御规则、审批无参数副本与 claude-code-mods 0/4 诚实边界。

### B-38 · [MiniMax] `MiniMax-01` · #sec-3-2 / #sec-3-3 (L373)（原标：03-工程精要）
- **主题**：PTC 挂钟时间反例、沙箱契约与异步压缩强依赖检索（§3.3, §3.5）
- **补全要点**：补入 Zulip Mobile 开启 PTC 后请求 134→64、Token 11.34M→7.18M 但挂钟耗时反升 17.6→19.5 min（图 11a），run_code 沙箱契约（无 fs/net/process 全局、TS 签名 13–17k、结构化错误不抛异常），以及 BEAM 异步压缩从 0.95→0.6 L_max（主成本 -26%、总成本 0.77×）但关检索后得分从 0.65 暴跌至 0.47（表 6）。

### B-39 · [MiniMax] `MiniMax-01` · #sec-2-4 / #sec-3-3（原标：03-工程精要）
- **主题**：紧凑浏览器与桌面感知工程及留出集灰区（§3.6 表 7, 附录 C.1/E）
- **补全要点**：增补外层 run_code 包装单步浏览器工具为何因引用失效失败、Playwright 风格实时定位 run_script、单行紧凑 DOM（内联 href，7,035→925 字符，inspect 40.5k→4.2k）、桌面 computer_batch（去批处理 Token 1.546× / app_state 3.154×）+ 无障碍树语义差分 + computer_zoom 反映射，并注明 OSWorld 严格满分 56→54 与 M3.1-Flash 浏览器留出 118 题 -5.1 pt [-11.0,+0.8]。

### B-40 · [MiniMax] `MiniMax-01` · #sec-3-2 (L207–218)（原标：03-工程精要）
- **主题**：Tool Search 工程阈值、跨语言盲区、过程代价账本与技能目录预算（§3.2, §3.4, 附录 D.1）
- **补全要点**：补全直接调用阈值 >64 扩展工具或 >min(27.5k, 15% window)（PTC 为 15% window）、中文查英文 Schema Recall@5=0.111 倒逼 ≤2k 按服务端分组目录、过程代价（请求 +26% 13.3→16.8、首调 2.9→3.9、错误翻倍 0.13→0.26），以及技能目录 30 天半衰期与 min(2% window, 5,000) 预算规则（25→2,000 技能在 128k 仅 3.1k→9.6k）。

