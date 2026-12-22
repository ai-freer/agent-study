# DeepSeek Agent 精读索引

[阅读指南](../README.md)

先看 [设计与工程方法论](./DeepSeek-设计与工程.md)，再按下列问题回到原文。[合并记录](../归档/DeepSeek-合并记录.md) 记录了当时的编辑取舍，[核心资料索引](../00-核心资料索引.md) 可以反查其他厂商。

- **产品**　先读 DS-05、10、07，再读 DS-02 §4、§8。把一次群聊追问画成需要人决定、可以后台继续、必须暂停三种状态。
- **工程**　从 DS-06 的事件流进入 DS-08、12、13，最后读 DS-19 的中断恢复。试着找出一次“已经发了，来不及记录”的失败。
- **研究**　将 DS-14、15 的工具历史，DS-17 的单任务协作实验，DS-02 的多任务调度实验分开读。用 DS-16、18 确认哪些承诺只能由外部环境提供。

19 个编号对应 4 篇中文文章、9 篇独立原型文档、5 篇论文或技术报告和 1 套手册。下面是基于原文的阅读笔记，验收建议为分析推演。模型报告重点精读 Agent 相关章节，PDF 保留全本。原型与手册固定在各自的 Git 版本。

## 文章与产品说明

### DS-01　一切皆插件

[本地原文](../../raw/deepseek/01-plugin/article.md) · [发布来源](https://mp.weixin.qq.com/s/mANdGRI4fO_sEbC1ECEoZQ) · 2026-08-13 · 设计思路

预览版让模型、会话、循环与界面按场景组合。四种模式中，极简模式当时保留 shell 和文件编辑。读完对照 DS-17 附录 B.1，同名的测试配置只提供 bash。复现实验先锁工具清单、系统提示与版本，不能只写“极简”。

### DS-02　Super-agent 设计探索

[本地原文](../../raw/deepseek/wechat/deepseek-super-agent-architecture/article.md) · [发布来源](https://mp.weixin.qq.com/s/zoS7GlReWPhfCjENGxXCdg) · 2026-10-31 · §2–4、§7.1、§8

让 Router 处理新委托及跨任务协调，已订阅线程的跟进直达 Worker。约 300 条消息中约 20 条工作请求，每组跑 5 次，用耗时工具代替编码。单会话也配有 Subagent，中性提示下 5 轮都没有委派。双层比单会话读缓存更多。在双层内部去掉直通后，任务时间近似，Router 决策多约 30%，缓存读取量由 2,323 万增到 3,177 万 token。省下的是协调开销，未证明写出的代码更好。

### DS-03　与插件社区共同成长

[本地原文](../../raw/deepseek/03-community/article.md) · [发布来源](https://mp.weixin.qq.com/s/xqyrRaiBpIcf0jeJzP7W0g) · 2026-11-05 · 社区案例与末段

同一平台可以支持写作、论文批注和上下文审查。平台团队把通用能力内置，又允许开发者替换。文中约 60% 的活跃用户曾制作或安装第三方插件，“安装过”不能回答每周仍使用多少次。评估扩展先查重复使用，再查用户遇到问题时由谁维护。

### DS-04　V4.1 Flash 自主执行

[本地原文](../../raw/deepseek/04-flash-1214/article.md) · [发布来源](https://api-docs.deepseek.com/zh-cn/news/news261214/) · 2026-12-14 · 性能曲线与电脑操作示例 1、2

并行调用减少等待。购物案例停在付款确认前，招聘案例涉及账号注册和提交简历。对用户而言，隐私数据可能在付款或最终提交之前已经离开设备。应逐步标注第一次向外写入的位置。示例演示与任务分布上的成功率要分开看。

## Super-agent 研究原型

### DS-05　000 产品理念

[本地原文](../../raw/deepseek/prototype/docs/000-philosophy.md) · [发布来源](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/000-philosophy.md) · What follows for the agent / Responsibility

团队为每条消息付出阅读时间。接单后交代要做什么，结果可用、需要决定或已无法完成时再打断人。把无关进度移出群聊，还要给被静默处理的事件留查询入口，否则无法发现漏接。

### DS-06　001 领域模型

[本地原文](../../raw/deepseek/prototype/docs/001-domain.md) · [发布来源](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/001-domain.md) · Flow / Concepts

一条事件能给多个在办事项提供上下文，未被接管的请求再进入 Eval。Ticket 表示持续存在的委托，Assignment 只表示这一次执行。一次重启增加了执行尝试，统计工作量时不应多算一个用户需求。

### DS-07　002 授权

[本地原文](../../raw/deepseek/prototype/docs/002-authorization.md) · [发布来源](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/002-authorization.md) · Strength / Accept mode and rules / Policy version

显式请求与推断机会走不同规则。observe 将本来会接受的推断记下来，显式请求照常处理。策略变更会重排评估并通知受影响的任务，不会立即撤销在办任务的 Mandate。已结束的任务恢复前另做复核。若业务要求立即停权，要另测正在运行和即将恢复的两条路径。

### DS-08　003 执行

[本地原文](../../raw/deepseek/prototype/docs/003-execution.md) · [发布来源](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/003-execution.md) · Failure and recovery / Restart / Channel failure

重启后，运行中的执行尝试结束，新尝试先查工作目录和远端事实。消息投递失败会退避重试，来源关闭时等待，目标永久消失则丢弃。应用应区分“工作做完”“结果已投递”和“对方已看到”。

### DS-09　004 提示词

[本地原文](../../raw/deepseek/prototype/docs/004-prompts.md) · [发布来源](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/004-prompts.md) · What a team writes / Assembly and precedence

团队可改沟通、工作范围与交付要求，升级后可对照内置默认差异。修改提示词不会更改准入、授权与工具校验。测试时让提示建议做一件超出权限的事，确认执行端仍会拒绝。

### DS-10　005 监督面板

[本地原文](../../raw/deepseek/prototype/docs/005-panel.md) · [发布来源](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/005-panel.md) · Three questions / Reading individual records

面板先回答谁在等我，再看系统状态，最后回查某个决定。用一条用户追问检查属于哪张 Ticket、为何没再评估、是否允许重新判断。只显示活跃 Agent 数无法回答这些问题。

### DS-11　006 部署

[本地原文](../../raw/deepseek/prototype/docs/006-deployment.md) · [发布来源](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/006-deployment.md) · Permissions and isolation / Accounts

原型专用 profile 与业务账号能减少身份混用，但两个预设以操作者的 OS 权限运行，账号包装器并不隔离进程。评审时画出各进程实际可读的目录和可用账号。勿照搬到不受信任的多人环境。

### DS-12　007 架构

[本地原文](../../raw/deepseek/prototype/docs/007-architecture.md) · [发布来源](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/007-architecture.md) · Engine / Store / Effects / Outbox

Engine 管理领域记录，Outbox 在同一事务中登记回执和待投递动作，提交后执行。若远端已经收件而本地没收到回执，本地事务无法证明没有重复发送，须核对接收端的幂等语义。

### DS-13　008 接入新来源

[本地原文](../../raw/deepseek/prototype/docs/008-cookbook.md) · [发布来源](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/008-cookbook.md) · Add a Source / Map the events onto the domain

示例刻意用虚构的 hookq 演示事件翻译、接收规则、回复与轮询。会话地址和消息标识一旦持久化，改映射可能割断老任务。换连接器时回放一条旧消息，确认既能续接又不重复开工。

## 论文与技术报告

### DS-14　V3.2 技术报告

[本地原文](../../raw/deepseek/papers/ds-14-v3.2.pdf#page=9) · [发布来源](https://arxiv.org/abs/2512.02556) · V3.2 · §3.2.1、§3.2.3、§4.4，pp.9–11、16–17

工具返回时保留推理，用户新一轮输入会清掉旧推理，调用和结果仍在。合成通用任务由 1,827 个环境提供 4,417 道题。BrowseComp 实验超过 80% 窗口后，清空工具历史和摘要策略分别达到 67.6 和 60.2，未控制相同步数。可重新搜索的线索与不能重做的业务承诺需要不同的保留策略。

### DS-15　V4 技术报告

[本地原文](../../raw/deepseek/papers/ds-15-v4.pdf#page=31) · [发布来源](https://arxiv.org/abs/2606.19348) · V4 · §5.1.1、§5.2.5、§5.3.1、§5.4.2、§5.4.4，pp.31–32、35–37、42、44、55

工具模式跨用户轮保留推理，普通对话仍可清除。支持 1M 上下文，论文的代码和搜索评测则限制为 512K、500 步。同一 V4-Pro 上，Agentic Search 对 Retrieval Augmented Search 的 869 组对照中，前者胜 536、负 159、平 174，61.7% 是胜率。内部编程任务从约 200 题筛至 30 题，表 8 中 V4-Pro-Max 的 67% 通过率只适用于该题集。

### DS-16　Cordis 论文

[本地原文](../../raw/deepseek/papers/ds-16-cordis.pdf#page=5) · [发布来源](https://arxiv.org/abs/2608.25512) · Cordis · §1.2.2、§5.2.2、§6.1、§6.3，pp.5、67–73

北大与 DeepSeek 合作。依赖图限制需要重载的组件，导入失败时恢复缓存并重建旧实例。可撤销效果只适用于可控制、可还原的状态。插件卸载后已发的通知仍会到达，外部后果须由业务补偿。Koishi 案例没有给出生产率因果对照。

### DS-17　V4.1 Flash 技术报告

[本地原文](../../raw/deepseek/papers/ds-17-v4.1-flash.pdf#page=34) · [发布来源](https://arxiv.org/abs/2609.19969) · V4.1 Flash · §5.1、§5.3.4–5、附录 B，pp.25–29、34–36、47–48

先看任务、环境、验证器如何构成训练样本，再看表 4 和图 10。同模型在 DeepSWE v1.1 上，DSH Minimal、Standard、PTC 分别得到 72.6、70.5、67.6，变动因素包括工具和提示。172 个筛选后的 ProgramBench 任务用于这次初步实验。各组采用强配置，8 小时多 Agent 与单 Agent 的 Almost@1 为 30.04% 和 20.39%，12 小时均回落。限时排名不能折算成等成本收益。

### DS-18　DSec 论文

[本地原文](../../raw/deepseek/papers/ds-18-dsec.pdf#page=17) · [发布来源](https://arxiv.org/abs/2609.22978) · DSec · §2.4、§4.3、§6，pp.5–6、11、17–19

DeepSeek 与清华合作。区分每日约 300 万个沙箱实例和约 38 万峰值并发。早期训练复用日志中的结果，V4.1 起由可被抢占的 GPU 作业重新连接仍持有状态的环境。残留答案可让模型得到假成功。复测既要验证结果，也要排除旁路。这里讲的是内部训练设施。

## DeepSeek Harness 架构与版本

### DS-19　DSH 中文架构手册

[本地原文](../../raw/deepseek/handbook/docs/architecture.zh.md) · [发布来源](https://deepseek-harness.github.io/deepseek-harness/reference/) · 2026-12-17 快照 · 架构总览、子系统与故障复盘

逐步辨别回放、模型可见历史和界面状态。团队任务板的 revision 保护任务记录，写入范围只作提示，发送消息才会唤醒成员。下面列出关键机制及反例。手册收录 133 份中文文档，含 73 份子系统文档，作为一个来源单元。

## 手册中值得复查的十个细节

以下行号基于 2026 年 12 月 17 日版本。

### 1. 一次热替换，先问谁收走旧资源

DSH 把模型适配器、工具表、会话日志和 Agent Loop 都做成插件。Cordis 管理的注册随卸载撤销，定时器、连接、watcher 这类自管资源还需包入 `ctx.effect()` 并返回清理函数。卸载会等待异步清理并递归释放子插件。配置树还决定是否启用热更新。对“可替换”做验收时，连续装卸一个定时插件，检查旧监听和计时器确实停止。外部数据变更另需补偿机制，卸载插件本身无法还原已经发出的消息。

依据 [architecture](../../raw/deepseek/handbook/docs/architecture.zh.md) L7–25，[02-lifecycle-and-effects](../../raw/deepseek/handbook/docs/cordis-tutorial/02-lifecycle-and-effects.zh.md) L5–9、L62–66。

### 2. 一段工作同时留下三种记录

追加式 Session 日志保留工作事实。模型只看到经投影的消息。例如，一次没有文字输出的截断调用仍可留下用量和流式证据；投影时会跳过空消息。SDK 用 `session/event` 获取回放事实，`agent/*` 用于实时引导。进程若在一次请求结算前硬退出，实时片段可能从未落盘。审计时分别核对模型收到的内容、用户看到的内容和已持久化的事实。

依据 [session](../../raw/deepseek/handbook/docs/subsystems/session.zh.md) L800–809，[agent-lifecycle](../../raw/deepseek/handbook/docs/agent-lifecycle.zh.md) L86–92。

### 3. 中断后先补齐状态，再判断能否续跑

DSH 按会话限制写所有者。日志出现已开始而未结束的轮次，仍保留此前有效的步骤和工具结果。恢复方拿到写句柄，追加缺失的工具错误、步骤结束和标记为 interrupted 的轮次结束。只读观察者只在内存中补全状态。由此可设计两类测试，分别检查断电后日志能否读回，以及有外部影响的操作能否确认完成。后者仍需查询外部状态或校验幂等键。

依据 [persistence](../../raw/deepseek/handbook/docs/subsystems/persistence.zh.md) L9–11、L104–112。

### 4. 上下文缩短以后，先验证替换生效

常规压力在构造请求前处理，规范的上下文溢出错误也可触发恢复。先尝试可选的工具结果剪枝，然后考虑摘要，只有可见历史确实更新才重试。摘要生成、记录、替换都在压缩锁的开始和结束之间。动态提示词快照变化或被压缩移除时，系统才把它附在保留历史后。测试可在摘要生成期间插入新指令，再检查新指令与所需环境约束是否仍可见。压缩锁能暴露中断，语义保真仍须另测。

依据 [agent-lifecycle](../../raw/deepseek/handbook/docs/agent-lifecycle.zh.md) L88–92，[compaction](../../raw/deepseek/handbook/docs/subsystems/compaction.zh.md) L9–21、L105–107，[system-prompt](../../raw/deepseek/handbook/docs/subsystems/system-prompt.zh.md) L90–110。

### 5. 获批和可执行分别验收

预处理阶段可以询问用户。后面的守卫仍有权拒绝，受限策略也要求隔离后端准备成功。审批申请与决定留在审计日志，模型读取派生结果。可以专门测试“用户已经同意，隔离环境却不可用”，核对工具主体没有执行并能解释失败。该约束适用于已选择受限策略的调用，不能外推成所有模式都在强隔离中运行。

依据 [tool-execution-pipeline](../../raw/deepseek/handbook/docs/tool-execution-pipeline.zh.md) L8–21、L66，[approval](../../raw/deepseek/handbook/docs/subsystems/approval.zh.md) L84–88，[sandbox](../../raw/deepseek/handbook/docs/subsystems/sandbox.zh.md) L162–166。

### 6. 一轮对话结束时，后台作业可能仍在运行

任务注册和结算用同一 jobId 对齐，`job/settled` 可以晚于 `turn/end`。短期 SDK 调用返回后，消费方还需保持订阅或重读历史。即使运行期注册表报告已终止，应用关闭也可能使最后的事件尚未写入。产品应保留“缺少结算记录”的状态，不能用回复时间反推任务结束。生产方结算和底层资源释放也需分别检查。

依据 [jobs](../../raw/deepseek/handbook/docs/subsystems/jobs.zh.md) L25–31、L391–393。

### 7. 共享任务状态、通知队友、避免写入冲突，分别处理

任务快照用 revision 检查并发更新，依赖关系保持无环。writeScopes 只给出范围提示。这个版本中，更新任务板不会唤醒空闲成员，需显式发送 subagent 消息。普通 Spawn 与 Fork 的上下文继承方式不同，外部执行句柄也不天然具备本地多轮通信能力。给同一任务安排两名执行者时，应分别检查旧 revision 被拒绝、消息已送达和实际文件无冲突。V4.1 实验采用的早期 Team mailbox 在这里仅保留历史解码。

依据 [agent-team](../../raw/deepseek/handbook/docs/subsystems/agent-team.zh.md) L24–28、L54–56、L74–82，[subagent](../../raw/deepseek/handbook/docs/subsystems/subagent.zh.md) L150–156、L337–339。

### 8. 工具退役后仍须能解释历史

v0.3.0-rc.3 的迁移说明移除了 workflow 与 Ralph 工具及相关引擎。先前的会话还可以显示原始调用与结果，专用运行卡已退出。迁移要覆盖配置、工具排序、提示词和技能。单任务委派可用 subagent，多步流程由插件自行编排并等待结果。做版本升级验收时，分别打开旧会话和新会话，校验旧证据可读、新工具可用。这一变化只针对具体内置工具，多步流程本身仍可实现。

依据 [guide](../../raw/deepseek/handbook/docs/upgrade-guide/v0.3.0-rc.3/workflow-ralph-removal/guide.zh.md) L10–19。

### 9. 桌面接管需要明确目标和观察范围

CUA provider 在应用及窗口操作前校验授权。宿主可观察提交目标、窗口与完成情况。一个 provider 无法独占整个桌面，多个 Session 或进程仍需协调。取消操作也无法撤销已送达桌面的输入。若用户在执行中途切换窗口，设计上应先重新观测目标和已产生的效果，再决定是否重试。

依据 [computer-use](../../raw/deepseek/handbook/docs/subsystems/computer-use.zh.md) L11–23、L46。

### 10. 验收要回到用户原先使用的那个实例

DeepSeek 的 GUI 复盘中，用户页面在 3081。Agent 修改源码后先看到 5173 返回 HTTP 200 就宣布成功，页面因缺少启动数据而白屏。随后它又在 3334 启动替代服务，同样无法说明 3081 已生效。修复向模型暴露规范 URL 与运行模式，并用独立浏览器、进程和日志在实际目标上核验。第一版测试还让超时终止的进程满足了非零退出断言。可据此写两条回归用例，分别要求替代实例成功时不能验收原实例，超时退出时也不能声称系统已主动拒绝错误启动方式。

依据 [0003-web-agent-gui-feedback-loop](../../raw/deepseek/handbook/docs/postmortem/0003-web-agent-gui-feedback-loop.zh.md) L9–21、L25–53。这是团队公开的单起故障，不提供此类错误的总体发生率。

## 归档与版本

[19 份核心来源与文件校验清单](../../raw/deepseek/manifest.json) · [手册子页目录与原始地址](../../raw/deepseek/handbook/manifest.json)

DS-02 沿用已归档的微信全文。DS-01、03 通过微信短链采集，保留动图。DS-04 保留官网原版 Markdown 和图片本地化阅读稿。DS-05 至 13 固定到 `8c32a9dc5d72c033816c6a8110b37f40cf94fba4`，DS-19 固定到 `9e7a0955611d0ce6ad198b8b750cbb90ee1d120b`。手册保留原始相对链接，未打包的源码、其他语言和站外内容请看对应仓库。各文章的配图、PDF 页数和文件哈希均可按清单复查。
