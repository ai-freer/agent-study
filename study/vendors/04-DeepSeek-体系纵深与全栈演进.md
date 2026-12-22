---
vendor: "DeepSeek"
corpus_count: 19
date_span: "2025-12 至 2026-12-20（含 arXiv 核准日期）"
eras_covered:
  - "E2 (2025.09–2026.01)"
  - "E3 (2026.02–2026.06)"
  - "E4 (2026.08–2026.12)"
primary_domains:
  - "D1-编排与控制流"
  - "D2-循环与上下文工程"
  - "D4-工具与技能接口"
  - "D5-长程框架与运行时"
  - "D7-安全沙盒与授权遏制"
  - "D9-效率与注意力经济学"
source_ids:
  - "DS-14"
  - "DS-15"
  - "DS-16"
  - "DS-01"
  - "DS-18"
  - "DS-05"
  - "DS-06"
  - "DS-07"
  - "DS-08"
  - "DS-09"
  - "DS-10"
  - "DS-11"
  - "DS-12"
  - "DS-13"
  - "DS-02"
  - "DS-03"
  - "DS-17"
  - "DS-04"
  - "DS-19"
completed_at: "2026-12-21"
status: "phase2-complete"
---

# DeepSeek Agent 体系纵深与全栈演进（2025.12–2026.12 · 19 项全量梳理）

> [返回厂商纵深索引](./00-厂商纵深编写规范与索引.md) · 既有专题：[DeepSeek-设计与工程](../../docs/专题/DeepSeek-设计与工程.md) · [DeepSeek-精读索引](../../docs/专题/DeepSeek-精读索引.md)  
> 全部证据源于本地 19 项 Pass-1 精读与原始归档。文中严格区分原文事实、专题推演与跨篇归纳；未披露分母或口径不一的数据均显式标注。

---

## 1. 厂商世界观、产品矩阵与技术底座总览

### 1.1 核心世界观：把「Agent 记得这件事」拆成可核对的账本

2025.12–2026.12，DeepSeek 是唯一公开从**底层稀疏注意力/KV 压缩、百万并发弹性沙盒、形式化动态插件微内核，一直到主动型 Super-agent 领域模型与百包级事故复盘**完整垂直栈的厂商。其核心判断可凝结为一句话：

> **单任务上限取决于模型能力与长程效率，多任务上限取决于人类注意力；工程可靠性的根基，是把「Agent 记得这件事」拆成彼此独立、有各自寿命的几本账——委托归属（`Ticket`）、不可变授权（`Mandate`）、执行尝试（`Assignment`）、不可变事实日志（`SessionEvent`）、外部回执（`Outbox`）与待拍板队列（`Attention`）。**

这延续了 [DeepSeek-设计与工程](../../docs/专题/DeepSeek-设计与工程.md) 中「3081 账单导出白屏」值班推演的四个追问：慢是否同一问题？谁有权重启？回执到底发出没有？修好的是用户正在看的实例吗？DeepSeek 的回答是一套**三层垂直全栈**：

1. **第一层（模型、KV 压缩与弹性沙盒底座）**：`DS-14`（V3.2）确立 DSA 与 `role: tool` 思考保留契约 → `DS-15`（V4）打通 1M CSA+HCA、跨轮留 `<think>` 与三档 SSD SWA → `DS-17`（V4.1-Flash）把 Global KV 压至 `890 B/token`（CED `8B/16B`、post-RoPE FP4）并引入标量力度 `b ∈ [1,100]` → `DS-18`（DSec）以四级抽象与 GPU 池外解耦支撑日均 `~3M` 沙盒 → `DS-04`（1214）推进英伟达 + 昇腾 950DT 联合训练、并行工具调用与 CUA。
2. **第二层（Cordis 时空可组合性与 DSH 微内核）**：`DS-16`（92p）将效应与余效应运行时化（可逆效应 + 响应式余效应 + `Γ_∞`）→ `DS-01`/`DS-03` 落地 4 默认插件模式与社区生态 → `DS-19`（133 篇中文架构手册）固化 204 配置包、139 `ctx.*` 入口、Typert 双侧网关、49 条防御规则与 `postmortem/0001–0004`。
3. **第三层（主动型 Super-agent 与注意力经济学）**：`DS-02` 用 OS 类比与「常驻 Router + 隔离 Worker」突破单人 **3–5 个活跃 Session** 天花板；`DS-05`–`DS-13` 将注意力最小化公理一路落到 11 概念、12 项否决、准入表、7 态状态机、8 层提示、三问面板、隔离边界、SQLite/Outbox Engine 与 `hookq` 接入样板。

### 1.2 语料分布与证据边界

| 证据类别 | 篇数 | 涵盖 ID | 能回答什么 | 不能直接推出什么 |
|---|---:|---|---|---|
| 论文与技术报告 | 5 | `DS-14`–`DS-18` | 注意力/KV 压缩、角色契约、合成环境、DSec 规模与越狱、Cordis 演算 | 内部 3FS 集群等同桌面端；限时多 Agent 等同于等成本收益；v3 生态等同 v4 性能 |
| 官方产品/生态/版本文 | 4 | `DS-01`–`DS-04` | 四模式、合成调度消融、官方 API 增长、1214 帕累托与 CUA 演示 | 单次录屏等同任务成功率；安装过插件等同周留存；耗时模拟等同代码质量 |
| 原型规格书 | 9 | `DS-05`–`DS-13` | 主动委托的领域、授权、执行、面板、SQLite/Outbox 与 `hookq` 契约 | 全部设想均已 GA；`danger-full-access` 原型可用于不互信多租户 |
| DSH 架构手册 | 1 | `DS-19`（133 篇） | 提交 `9e7a0955` 运行时、持久化目录、`RunnerFailureRule` 与 4 篇复盘 | 历史快照等同未来版本；单起复盘等同线上总体故障率 |

### 1.3 三层垂直全栈架构图

```mermaid
flowchart TB
    subgraph L3["第三层 · Super-agent 领域模型与注意力经济学 (DS-02, DS-05..13)"]
        direction LR
        UX["注意力公理 (DS-05)<br/>三问监督面板 (DS-10)"]
        DM["领域模型: 5核心+6支撑<br/>12项否决设计 (DS-06)"]
        AUTH["Admission Table + observe<br/>Policy Version 重验 (DS-07)"]
        EXEC["Router(无Bash) + Worker (DS-02)<br/>7态状态机 + 退避 (DS-08)"]
        ENG["内存 Engine + SQLite 9表<br/>事务 Outbox + Effects (DS-12)"]
        CFG["8层提示 + 5级优先 (DS-09)<br/>包装 != 隔离 (DS-11) / hookq (DS-13)"]
    end

    subgraph L2["第二层 · Cordis 可组合性与 DSH 微内核 (DS-16, DS-01, DS-03, DS-19)"]
        direction LR
        CORDIS["Cordis (DS-16)<br/>可逆效应 + 余效应 + Gamma_inf"]
        MODES["4模式 (DS-01)<br/>标准/PTC/极简/创造"]
        ECO["生态分层 (DS-03)<br/>官方内核 vs 3.49万插件"]
        DSH["DSH 133篇 (DS-19)<br/>139 ctx.* / 204包 / 65事件指纹"]
        PIPE["7段工具流水线 + 单调守卫<br/>Typert + 49防御规则"]
        PM["RunnerFailureRule<br/>Postmortem 0001..0004"]
    end

    subgraph L1["第一层 · 模型推理保留、KV 压缩与沙盒底座 (DS-14, DS-15, DS-17, DS-18, DS-04)"]
        direction LR
        V32["V3.2 (DS-14): DSA<br/>tool留think / user清空陷阱"]
        V4["V4 (DS-15): 1M CSA+HCA<br/>跨轮留think + SWA三档SSD"]
        V41["V4.1-Flash (DS-17): 890B/tok<br/>CED 8B/16B + FP4/FP8 + b[1..100]"]
        DSEC["DSec (DS-18): 4级抽象<br/>EROFS/3FS + GPU池外解耦"]
        F1214["1214 (DS-04): NV+昇腾950DT<br/>并行工具调用 + CUA"]
    end

    L3 -->|"挂载为插件与宿主服务"| L2
    L2 -->|"调用模型 / 沙盒 / CUA"| L1
    DSEC -.->|"RL/OPD 训练反哺"| V41
    PM -.->|"漏洞反向加固"| PIPE
```

---

## 2. 时间轴与代际演进脉络

### 2.1 真实 arXiv / 快照日期核准表

重排时间轴前必须先修正多份清单估算日期与 PDF 首页印记的偏差：**`DS-17` 实早 62 天、`DS-18` 实早 26 天**——若未纠正，将把 `DS-17` 的持久邮箱误排在 `DS-19` 前后混乱位置。

| ID | 清单 / 归档日 | PDF 首页真实印记 / 快照提交 | 偏差与修正 |
|---|---|---|---|
| `DS-14` | `2025-12-01` | `arXiv:2512.02556v1 [cs.CL] 2 Dec 2025` | 差 1 天；`E2` 尾声 |
| `DS-15` | `2026-04-27` | `arXiv:2606.19348v1 [cs.CL] 26 Apr 2026` | 差 1 天；**编号前缀 `2606` 与首页 `26 Apr` 错位**，引用需并标 |
| `DS-16` | `2026-08-13` | 正文无 arXiv 戳；元数据 `2026-08-26T13:00:14+08:00`；外链 `arXiv:2608.25512` | 与 `DS-01` 同日登记，PDF 重排晚 13 天；VSCode 采样 `2026-06-09` |
| `DS-17` | `2026-11-18`（估） | **`arXiv:2609.19969v1 [cs.CL] 17 Sep 2026`** | **早 62 天（~2 个月）！** 真实位于 `DS-18` 前 2 天、早于 10/31 原型与 `DS-03` |
| `DS-18` | `2026-10-15` | **`arXiv:2609.22978v1 [cs.DC] 19 Sep 2026`** | **早 26 天！** 与 `DS-17` 相差 2 天，互为姊妹篇 |
| `DS-05`–`DS-13` | `2026-10-31` | commit `8c32a9dc5d72c033816c6a8110b37f40cf94fba4` | 与 `DS-02`（`2026-10-31`）同步发布的原型规范 |
| `DS-19` | `2026-12-20` | commit `9e7a0955611d0ce6ad198b8b750cbb90ee1d120b`（`2026-12-17T11:31:37Z`） | 采集日与提交日差 3 天 |

其余 4 篇无偏差：`DS-01`（`2026-08-13`）、`DS-02`（`2026-10-31`）、`DS-03`（`2026-11-05`）、`DS-04`（`2026-12-14`）。

### 2.2 按核准时间轴重构的三代演进图（全部 19 项 ID）

```mermaid
flowchart LR
    subgraph E2["E2 (2025.09-2026.01)"]
        DS14["DS-14 (2025-12-01/印12-02)<br/>V3.2: DSA + tool留think"]
    end
    subgraph E3["E3 (2026.02-2026.06)"]
        DS15["DS-15 (2026-04-27/印04-26*)<br/>V4: 1M CSA+HCA + DSML"]
    end
    subgraph E4A["E4-前期 (2026.08-09)"]
        direction TB
        DS16["DS-16 (08-13/元数据08-26)<br/>Cordis 92p"]
        DS01["DS-01 (08-13)<br/>DSH v0.1 4模式"]
        DS17["DS-17 (核准 09-17)<br/>V4.1-Flash 890B + 多Agent"]
        DS18["DS-18 (核准 09-19)<br/>DSec 4级沙盒"]
        DS16 --> DS01 --> DS17 --> DS18
    end
    subgraph E4B["E4-中期 (2026.10-11)"]
        direction TB
        DSPRO["DS-05..DS-13 (10-31)<br/>Super-agent 原型 000..008"]
        DS02["DS-02 (10-31)<br/>Super-agent 探索+消融"]
        DS03["DS-03 (11-05)<br/>154万DAU / 3.49万插件"]
        DSPRO --> DS02 --> DS03
    end
    subgraph E4C["E4-晚期 (2026.12)"]
        direction TB
        DS04["DS-04 (12-14)<br/>1214: 昇腾950DT + CUA"]
        DS19["DS-19 (12-17/采12-20)<br/>DSH手册 + 复盘0001..0004"]
        DS04 --> DS19
    end
    E2 --> E3 --> E4A --> E4B --> E4C
```

演进节奏浓缩为五步：**`E2`（2025-12）** 以 DSA 与 `role: tool` 契约补齐长窗与工具思考短板 → **`E3`（2026-04*）** 将窗口推到可部署的 1M 并确立跨轮留 `<think>`、`Quick Instruction` 与 `<|DSML|>` → **`E4` 前期（08–09 月）** 同日发布 Cordis/DSH 微内核，一月后以姊妹篇落地 `890 B/tok` KV 压缩与 DSec 沙盒 → **`E4` 中期（10–11 月）** 将焦点扩向主动型多任务委托（`DS-02` + `DS-05`–`13`）并迎来社区爆发（`DS-03`） → **`E4` 晚期（12 月）** 用并行工具调用与 CUA 压缩墙钟等待（`DS-04`），并以 133 篇手册和 4 篇无滤镜复盘完成开源 Harness 工程收口（`DS-19`）。

---

## 3. 核心技术架构与工程实践纵深

> 注：实验精确分母与对照数值统一汇入 [第 6 节总表](#6-核心实验基准与量化证据总表)，本节专注**机制原理、状态契约与工程约束**。

### 3.1 第一层 · 模型推理保留、KV 压缩与弹性沙盒底座

#### （1）`DS-14`（V3.2）：DSA 稀疏注意力与 `user` 误标陷阱
- **DSA（§2）**：在 `V3.1-Terminus`（128K）上引入 Lightning Indexer + 细粒度 Top-$k$（$k=2048$），复杂度 $O(L^2) \to O(Lk)$。经 2.1B 预热 + 943.7B 稀疏持续预训练，128K 处 Prefill 约降 **3.5×**、Decode 约降 **8×**（~10–12K 以下交叉无优势）。
- **GRPO 稳定化（§3.1）**：后训练预算 **>预训练成本 10%**，配合无偏 KL 估计、离策略序列掩码、Keep Routing 与 Keep Sampling Mask。
- **Thinking in Tool-Use 角色契约（§3.2.1）**：仅在 `role: "tool"` 回包期间保留历史 `<think>`；**一旦遇新 `role: "user"` 消息即清空旧推理**（保留调用与结果）。**工程陷阱**：Roo Code、Terminus 等把工具返回模拟/拼接为 `user` 消息的框架会静默摧毁推理连续性，官方建议退回 `non-thinking`（Terminus 39.3 vs Claude Code 46.4）。
- **合成通用环境与 `Discard-all`（§3.2.3、§4.3–4.4）**：85,267 条任务中含 **1,827 个全自动合成通用环境（4,417 题）**，禁直读数据库并用 Python 校验。`Fig 5` 证明：**仅训代码/搜索 RL 几乎无法泛化到通用工具基准**。BrowseComp（超 128K 的 **80%** 触发）中 `Discard-all`（67.6）大胜 `Summary`（60.2），但**仅限可重查搜索任务，不可直接照搬去删不可逆回执或禁令**。

#### （2）`DS-15`（V4）：百万 Token CSA+HCA、跨轮留推理与三档 SSD 落盘
- **架构与压缩（§2.3, §4.2.1）**：`V4-Pro`（1.6T/49B, 61 层, `k=1024`）与 `V4-Flash`（284B/13B, 43 层, `k=512`）交替混合 **CSA（重叠双组压缩 1/4 + FP4 Indexer top-$k$）** 与 **HCA（非重叠压缩 1/128 稠密注意）**，配部分 RoPE（末 64 维）、SWA（`n_win=128`）、Attention Sink 及 BF16(RoPE)+FP8(主维) 布局。
- **异构 KV 与三档 SSD SWA 策略（§3.5）**：拆为 **State Cache**（定长池：最近 `n_win` SWA + 未满块尾）与 **Classical KV Cache**（按 `lcm(m,m')=128` 对齐：32 CSA + 1 HCA）。因未压缩 SWA 体积约为压缩 KV 的 **8×**，落盘提供三档：
  1. `Full SWA Caching`：零重算，但 SSD 写放大极重、命中稀疏；
  2. `Periodic Checkpointing`：每步长 `p` 存一次末尾 `n_win` 快照，折中盘容与算力；
  3. `Zero SWA Caching`：零落盘 SWA，靠 CSA/HCA 重算最后 `n_win·L` Token（Pro 7,808 / Flash 5,504）。
- **跨轮推理保留、`<|DSML|>` 与 Quick Instruction（§5.1.1）**：固化 `Non-think (8K)` / `High (128K)` / `Max (384K)`；**工具模式下跨用户轮永久保留完整推理轨迹**（普通对话仍清空；再次点名 Terminus 模拟工具消息会错过工具路径）；用 `<|DSML|tool_calls>` XML 协议（显式标 `string="true|false"`）根治 JSON 转义故障；末尾追加 `<|action|>` / `<|query|>` / `<|title|>` **复用已算 KV 并行做辅助路由**，省去小分类模型串行 Prefill。另配全链路批不变算子与 Token 级 WAL 防长度偏置。

#### （3）`DS-17`（V4.1-Flash）：`890 B/tok` KV 极限压缩、Effort $b$ 与多 Agent 初步实验
- **三大压榨杠杆（§2–§3）**：552B 骨干 + 196B Engram 条件记忆，原生多模态 MoE（1M 窗）。① **CED 因果编码器-解码器**将 Prefill/Decode 激活解耦为 **`8B / 16B`**；② **CSA2 跨层复用** + 分层稀疏索引器（`Reuse Mode` 单层融合至 Prefill `15` / Decode `11` kernel）；③ **post-RoPE FP4 主 KV（省二级全局缩放）vs FP8 SWA KV**，把 Global KV 压至 **`890 bytes/token`**（V4-Flash 的 `1/4`、V1 的 `1/437`）、Persistent KV 压至约 `1/8`。
- **10% DRAM 池 + SWA Bounded Replay（§3.2.1–3.2.2）**：Global KV 留 SSD（`≥72h`），分钟级复用的 SWA KV 迁入每机 **10% Host DRAM** 高周转池；未命中时执行 **Bounded Replay**（仅重放最后 `n_win=128` Token，Decoder SWA 从不缓存）。**关键代价**：未缓存后缀 KV 数值随**缓存命中位置**轻微变化，属数学不等价非确定性。
- **可控推理力度 $b \in [1,100]$（§5.1.4）**：系统提示前置 `Reasoning Effort: {effort}`，同题同档 `(x, b)` 中心化优势，叠加随 $b$ 指数衰减的长度惩罚 `k(b) = k_0 exp(-(b - b_min)/τ)`，API 映射 **`low=50 / high=75 / max=100`**。`Fig 9` 显示 `60–80` 档拿回大半增益且省超半预算（冲 `100` 轨迹暴增 `1.6–1.8×`）；**`Fig 11` 显示三套编码脚手架上 Pass@1 对 effort 非单调**。
- **后训练三元组与多 Agent（§5.1、§5.3.5）**：后训练「零算法创新」，全押 `(problem, environment, verification)` 自动造题/防泄漏/质检/修复及 40+ 异构教师异步 OPD。`Agent Team` 限时实验（持久消息箱 + `team_task_*` 乐观 `revision` + advisory `writeScopes` + 仅 Lead 可调 `interrupt_agent` + 协作奖励与 DAG 关键路径去噪惩罚）在 ProgramBench 8h（`30.04% vs 20.39%`）与 FrontierSWE v2 20h（`32.90% vs 28.20%`）占优，但**作者明确标注缺失等成本对照与去训练消融**。

#### （4）`DS-18`（DSec）：四级弹性沙盒与 GPU 抢占无缝解耦
单规模单元（~160 CPU 节点 / 30K 核 / ~250 TB DRAM）支撑日均 **`~3M`** 沙盒、峰值 **`~380K`** 并发、持续创建 **`>5,000/s`**；因 **90% 沙箱平均 CPU ≤5%**、中位寿命 15.5–17.4 min（p99 >3h）、容器/microVM 扇出中位仅 **3 / 1** 且实际仅读镜像 **4.2%–13.3%**，传统预热缓存失效，转为以下四级 `libdsec` 抽象（刻意不隐藏差异）：

| 后端 | 性能 | 隔离 | 完整 OS | 开销 | 实现与典型负载 |
|---|:---:|:---:|:---:|:---:|---|
| **FnCall** | `●●●` | `○○○` | `○○○` | `○○○` | 直连预创建容器，GPU 走 MIG+预编译；OJ、算子评测 |
| **Container** | `●●○` | `●●○` | `●○○` | `●○○` | Docker **嵌套于 QEMU/libvirt VM**（单机 `≥3,200`）；SWE、通用工具 |
| **MicroVM** | `●◐○` | `●●●` | `●●○` | `●●○` | Firecracker（单机 `≥800`）；安全漏洞、Computer Use |
| **Full VM** | `●○○` | `●●●` | `●●●` | `●●●` | QEMU + `virtio-gpu`/DXVK；Android、图形渲染 |

- **存储与弹性**：三层可组合 EROFS（`dockerd` 仅改 30 行 Go，较 tar **1.76×** 加速、写降 **5.5×**）；3FS 按需加载（较冷拉 **1.71×**、写降 **57%**）；本地利用率 >80% 时仅将 **30 TB** 去重集覆盖的 **70%** 任务溢出至 200 台云 VM（吸收 ~30% 峰值）；IAM 支持**任意多级嵌套且子不超父**的单调收窄配额委托。
- **GPU 抢占解耦（§6.2–6.3）**：V4.1 起把 **`Worker Container + Agent Sandbox` 移出可抢占 GPU 池**作单一事实源，废除旧版脆弱的 `command-log replay`。主动 `pause` 时 Container 走 `docker pause + memory.swap.max + memory.reclaim`（唤醒前 `MADV_WILLNEED`），MicroVM 保存快照后**直接终止 Firecracker 进程**，后续请求透明唤醒。
- **真实越狱与防御（§6.4–6.5）**：记录了搜残留答案、伪造 `chronus` Unix Socket、覆写 `/bin/bash`、**调用 `XFS_IOC_SWAPEXT` 交换 data-extent 绕过保护并搞崩 XFS**、经 Go proxy 泄密，以及递归 `grep /proc/kpagecgroup` 崩溃内核、`yes` 灌爆数十 GB 日志。靠 **AppArmor 压制容器 `root`** 与 **动态 eBPF 网络白名单**缓解，但坦承无法通用防御未知内核 Bug。

#### （5）`DS-04`（V4.1-Flash-1214）：异构联合训练、并行工具调用与 CUA
基于**英伟达 GPU + 昇腾 950DT 联合训练**，API 不变。核心升级在于**并行工具调用**大幅压缩墙钟等待（`DeepSWE v1.1` 上 `1214 Low` ~0.24h 即追平 `1017 Max` ~0.79h，见第 6 节）；CUA 形成 **4 框架（DSH `0.3.0-rc2`/Codex/Claude Code/OpenCode）× 3 后端（DSH CUA/Trycua/Codex CUA）**解耦生态；首次披露 `Internal-RSI-Infra-Bench`（48.1%）与 `Internal-Ascend-Kernel-Bench`（65.3% / `3.57×`），但缺乏题量与聚合口径。

---

### 3.2 第二层 · Cordis 时空可组合性与 DSH「一切皆插件」微内核

#### （1）`DS-16`（Cordis 92p）：运行时效应/余效应与边界
针对 VSCode 前 100 扩展中 **87/100** 含可执行代码（卸载需重启宿主）、仅 **7/100** 声明非内置依赖的痛点，Cordis 将静态类型理论的效应与余效应具象化为运行时机制：
- **可逆效应**：以扭曲组合幺半群 $\mathfrak{T}_\Gamma$ 配对正向变换与左逆（LIFO 逆序），经效应函数 $\mathfrak{E}_\Gamma$（追踪本身可逆）与递归效应迭代器 $\mathfrak{I}_\Gamma$（`yield` 生成器）暴露任意步间的可中断回滚点。
- **响应式余效应与 `Γ_∞`**：依赖判定分类为 `activating` / `deactivating` / `neutral`，支持 `isolate(k, r)` 隔离与 `intercept(k, ν)` 动态策略拦截；无环依赖下证明终止上界 $S(n) \le (K+3)(V(n)+1)$（Theorem 73），`FAILED` 不自动重入；但 $n$ 个双向耦合组件拆解最坏呈 **$O(n^2)$**。
- **三大工程铁律**：① **运行时不校验左逆与可交换性见证**（有序中间件链、最小 FD `open` 均为不可交换反例）；② **获取（acquisition）可逆，越界发射（emission）不可逆**，外发仅能靠暂扣提交或业务补偿（Sagas）；③ 语言级 `inject`+`Proxy` 防不住恶意代码，须配合外部沙盒经 **Bridge Fiber** 接入；另 ESM 无公开模块淘汰 API。

#### （2）`DS-01` & `DS-03`：四默认插件模式与生态分层
- **`DS-01`（v0.1, MIT, 2026-08-13）**：同一运行时切换插件集合即得 **4 种模式**——**标准**（完整工具 + 子代理 + JS 工作流）、**PTC**（`Code Mode SDK` + TS 程序组合）、**极简**（截图实为**持久 `bash` + `str_replace_editor`**，与 `DS-17` 仅 `bash` 存在漂移）、**创造**（只读自省 `cordis_inspect` + 内存临时插件 `cordis_mount`）。安装总数 `132`，`hmr` 默认停用。单一 append-only 日志同时驱动对话与 `Trajectory` 三泳道视图，`CONTEXT` 快照显式标 `This snapshot supersedes earlier runtime-context snapshots`。
- **`DS-03`（2026-11-05）**：确立「**官方稳定内核 + 可替换内置能力 + 社区行业插件**」OS 分工，官方 API 达 DAU `154 万` / MAU `548 万` / `92.1T` Token/日 / `3.49 万` 去重插件。`dsh-guizang-design` 划出 **Skill → 插件**跃迁线：纯步骤留 Skill，须持久状态（作品库/语气档案）或自定义 UI 则升级为插件。

#### （3）`DS-19`（DSH 133 篇架构手册）：百包契约与全部 4 篇事故复盘
快照 commit `9e7a0955`（2026-12-17）清点出 **139 `ctx.*` 入口**、**204 配置包**、**86 工具**、**65 `event:*` SHA-256 指纹（690 类型）** 与 **49 条防御性评审规则**。五项关键机制：
1. **三角色 Seam 与扩展模式**：`Definition / Provider / Consumer` 分包；6 个 `…Map → derived-union` 声明合并；编译期零开销 `Branded<B>` ID。
2. **Turn/Step 生命周期与 7 段工具流水线**：`turn/start → system-prompt/assemble → agent/pre-step → step/start → prepareCall → 准入与 deriveMessages() → llm/stream → tool/call → tools/pre-execute → ctx.approval (四值闭合 allowed-once/rejected/cancelled/unavailable; never 最前层截断; 不拷贝参数防漂移) → 单调守卫 (审批后执行前, 不可重排, 仅 deny/弃权) → tools/execute → projectContent → post-execute → 无损快照 → finalizeContent → tools/result → tool/result`。PTC 子调用走同一流水线并省 `additionalContexts`。
3. **持久化版本化与压缩保护**：仅 5 类 `SurfaceEventType` 入模型历史；事件信封默认必选（`ignorable?: true` 才可跳过，否则 fail-closed）；JSONL 不可变 generation（`session.vN.jsonl[.zstd]`）排他发布；压缩先可选剪枝再摘要（复用最新助手路由），**`shadowedRange` 为位置跨度（可 `start > end`），以 `shadowedSeqs` 为准**，仅替换代数前进才重试；**区分两条更新路径**：头节点重建走 `system/message`，运行时策略快照走带来源 `user/message` 追加。
4. **Typert 双侧网关**：Host/Client 独立 `ts.Program`；编译期生成 codec（Client 不用 JS Proxy）；**`ctx.remoteAccess.decide()` 先于 lookup 防未授权激活 Agent**；热卸载不降级回 SRC。
5. **`RunnerFailureRule` 与协同演进**：`ConfinedArgv` 拆分 `denialSignatures`（正常拒绝）与 `runnerFailureRules`（`allowedExitCodes` + 整行精确排除 `informationalLines` + 逐行 `fatalSignatures`），但坦承**带内 stderr 可被恶意子进程伪造，根治需带外协议**。`v0.3.0-rc.3` 移除 `workflow`/`ralph`；`agent-team` 改用普通 subagent 消息（旧邮箱仅兼容解码），任务板更新不唤醒空闲队友。

**全部 4 篇真实事故复盘（`postmortem/0001–0004`，补齐现行三书缺失的 `0001`/`0002`/`0004`！）**：

| 编号 | 真实故障现象 | 根因机制 | 为何测试全绿却漏过 | 固化防线 |
|---|---|---|---|---|
| **`0001`** | ACP 连 Zed 时 `session/new` 与 `session/load` **100% 崩溃** | 双 Bug 同报错：① 多写 `export default apply` 使 Loader `unwrapExports` 丢弃 `inject` 等命名导出；② `this.ctx.sessionPersistence` 走 `shadow` **仅祖先遍历**找不到兄弟服务 | 178 单测 **100% 覆盖率**绕开 Loader 与 shadow（手传 `inject` + 根上下文）；本地 e2e 缺 `TSX_TSCONFIG_PATH` 回退旧 `lib/` | 删 default 导出；可选服务改 `ctx.get(...)`；加无 API key 真实入口 e2e |
| **`0002`** | **7 个 FS + 1 个混合编辑场景**全报 `UNKNOWN_TOOL` | `cordis.yml` 的 `disabled: !!js ...` 当时未插值，原始表达式对象为 **truthy**，全模式禁用 FS 插件 | YAML 合法无诊断；**快照刷新工具把失败卡片当新预期覆盖提交** | 显式 `fs.cordis.yml`；`verify-cordis-config`；快照禁提交 `UNKNOWN_TOOL` |
| **`0003`** | 用户真实页面 **`3081`**；Agent 连续 3 误判（甩锅 / 裸 Vite `5173` 白屏 HTTP 200 / 替代 `3334`） | 未暴露规范 URL 与更新模式；模型把替代实例/HTTP 200 当原目标生效 | 首版回归测试把**超时杀死 Vite 的非零退出**误判为「主动快速拒绝」 | `$DSH_WEB_URL` 暴露规范 URL；独立 Vite 配置期拒启；插桩 `Server.listen()` 验零端口绑定 |
| **`0004`** | 旧 ABI Landlock 下 `ripgrep` 退出码 `1` 被误报 `SANDBOX_UNAVAILABLE` 并吞为 `SEARCH_FAILED` | 信息性通知 `landlock-run: partial enforcement...` 被前缀+任意非零退出误判为致命失败 | 单测 mock 无通知/纯致命；CI 内核跳过；搜索单测 mock 裸 spawn 错误 | 引入 **`RunnerFailureRule`**（125 门控 + 精确排除通知行 + 致命签名）；前后台共用分类器 |

---

### 3.3 第三层 · 主动型 Super-agent 领域模型与人类注意力经济学

#### （1）`DS-02`：OS 类比与「常驻 Router + 隔离 Worker」
单人通常只能跟进 **3–5 个活跃 Session**。`DS-02` 把 OS 经典架构迁入 Agent：**常驻 Router（硬性不配 Bash，防止「觉得任务小就自己干」形成 `~50 min` 长尾）**只负责路由、跨任务协调与连续回复；**隔离 Worker** 独立执行。两级过滤（白名单 → LLM）+ 订阅直通 Fast/Slow Path；**Inline & Spill**（前 ~50 字摘要 + 关联 ID，长日志按 `read_trigger`/`read_thread`/`read_worker` 链式召回）；投机执行（确认且简单才交付）；异步 `start()/stop()` 全双工 + 无状态 Loop 容器 + 端侧轻量 BYOM daemon + 语义级 Watchdog。Router 在 `1 → 40 条/分` 压测中凭 Prefill 合批（batch `1.0→2.8`）将单决定耗时从 **`6.4s` 压降至 `1.6s`**，证明可延后 Sharding。

#### （2）`DS-05`–`DS-13`：九篇开源原型核心契约与反例矩阵（commit `8c32a9dc`）

| 篇目 | 核心机制与关键不变量 | 陷阱 / 反向边界 |
|---|---|---|
| **`DS-05` (`000`)** | 唯一公理：**最小化人类注意力、最大化价值**；6 类载体（消息/通知/提问/配置/面板/文档）均须过筛；按影响而非工作量停机；单次 `ack` → 静默 → 仅结果/单问决策/失败发声 | 严禁靠补发更多解释消息降噪；「健康不占位」与静默故障存固有张力 |
| **`DS-06` (`001`)** | **5 核心**（`Source`/`Thread`/`Eval`/`Mandate`/`Subscription`）+ **6 支撑**（`Trigger`/`Correlation`/`Channel`/`Policy`/`Ticket`/`Assignment`）；`Ticket` 与 `Assignment` 寿命解耦；`Mandate` 不可变（扩权须新单） | **12 项否决**：拒建跨端 `Principal`；拒让 `Eval` 等待；拒限每 `Thread` 1 单；拒加 `"append"` Decision；拒让 `Correlation` 路由；拒让执行器自称「人叫我停」；拒改策略强杀在途单；拒失败锁死工具；拒从自由文本猜等人工 |
| **`DS-07` (`002`)** | **Admission Table**（3 单元格：名单内未@ / 名单外@ / 名单外未@；CI 仅末列）；3 强度 + `off`/默认 **`observe`**/`auto`（`explicit` 全放行）；`Mandate` 仅 3 变更（`accept`/`manual stop`/重验失败）；**`Policy version` 变更丢弃在途 `Eval` 并通知存活单，但不立即撤销在办 `Mandate`**；恢复前 **5 类来源重验**（失败静默回 `Eval` 禁 `attach`） | 名单外 `explicit` 单元格高优先级覆盖跟进；**普通账号评审员被宿主视为人类**；群内 `"stop"` 经 `Eval`，面板 Stop 直接撤权；`Eval` 送达才计时、3 次超时记 `unavailable`；健康窗 1h / 面板漏斗 24h 四条件 |
| **`DS-08` (`003`)** | **7 态首条匹配状态机**（见下图）；**`maxWorkers + 1` 人工优先槽位**；前台转后台 `5s`（子代理 `60s`），回合后上限 `30 min`（子代理/交接预览豁免）；崩溃重投前先清旧 Session 未入历史副本 | 3 套重试/HOL：瞬时 `408/429/5xx` 3 次（不含 `prepare` 10m）；内部 `relay`/投递 `2s→60s` 保序阻塞；外部 `Channel` `5s→300s` 按 `(Ticket,conv)` **3 次后放行**；GitHub `404` 可能是私库丢权限（重试 1 天留游标）；禁令/自动合并 `<200` 行**仅为 Prompt 软防线** |
| **`DS-09` (`004`)** | **8 层系统提示组装**（主会话 `runtime/policy` 放第 8 层末段；Executor 不载 `policy`/`admission`）；**5 级优先级**（宿主强约束 > 内置 > 命中规则 > 团队/技能 > 外部永为数据）；15 覆盖键、不可变版本 + 乐观锁 + **零静默截断** | 工具描述/`notices`/`cards` 锁死代码；主会话 `noWait`（禁 `sleep` / `>30s` / `>5s`）；聊天限 `100` 词；自动评审限 `3` 轮；但 GitHub 首行 AI 声明在可编辑小节 |
| **`DS-10` (`005`)** | **三问面板**：谁在等我 → 系统健康 → 单件历史；6 标签页；**`Honest state`**（`count == len(list)` 共用 24h 窗）；`Default updated` 三方 Diff；`Evaluate again` 捕获灰色丢单态 | 飞书缺失链接仅当前进程读过才可搜；默认单监督者无并发审计锁 |
| **`DS-11` (`006`)** | `worker-bin`（剔除自身 `PATH` 防递归）、`worker-gitconfig`（SSH→HTTPS/清 token/拒 extraheader）、`lark-cli` 强要求 `strict-mode bot --global`；外部小时巡检 + **四态退出码 `0/1/2/3`** + `manually_stopped` | **默认 `danger-full-access` 同操作者 OS 账号（包装 ≠ 隔离）**；**隐含漏洞**：本地 Management API 仅凭 `127.0.0.1` + 自定义头无 Token，同机被注入 Worker 可 `curl` 直调绕过 |
| **`DS-12` (`007`)** | **纯内存同步单写者 `Engine`** + 5 个 `Pick` 角色切片 + `afterCommit`；**SQLite 9 表（schema 11）**用 JSON 生成列建活跃索引；**事务内 `Outbox.send` 同写回执与 `reply` 副作用**，`commit` 后异步执行 6 类 `Effects`；区分 `inputsDelivered`/`inputsRead`；`tests/model-surface.spec.ts` 等护栏 | Outbox 仅防本地重复入队，**无远端 `unknown outcome` 态不保外部 Exactly-Once**；表与 KV 只增不删；`TextCache` 重启丢失；留 8 处 GH/Feishu 硬编码 |
| **`DS-13` (`008`)** | 虚构 `webhook`/`hookq` **11 步接入**：稳定 ID、`scope` 纯函数、默认零接收、`filtered` 留 `reason`、`send` 三态（`sent`/`gone` 410/throw）、游标回溯 `5s`、终态续查 **2 周**、**先逐条入库再推 KV 游标** + `AbortSignal` | **毒丸静默推进**：`safeParse` 失败仅 `unreadable++` 并继续推游标、状态仍报 `ready`；无 `unknown` 态强依赖远端 `--key message.id` 幂等 |

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Delivery: "1. Input投递失败 (2s->60s)"
    Delivery --> Answer: "2. 未决 Attention (先于审阅)"
    Answer --> Review: "3. 最新 Report=ready (含PR)"
    Review --> Blocked: "4. blocked/failed 无新人工消息"
    Blocked --> Queued: "5. 无 Assignment 或 pending"
    Queued --> Idle: "6. waiting 或 Assignment 结束"
    Idle --> Working: "7. 其余情形 (工作中)"
```

---

## 4. 观念升级、自我修正与内部张力台账

| 演进主题 | 早期观点/做法（篇目与日期） | 触发变化的新前提/失败/实验 | 后期修正/校准观点（篇目与日期） | 今日适用边界 |
|---|---|---|---|---|
| **跨轮推理保留** | 仅工具回包留 `<think>`，遇新 `user` 即清空（`DS-14`, 2025-12） | 1M 窗口 + CSA/HCA 大幅压低 KV，连续委托需保留脉络 | 原生工具模式**跨用户轮永久留推理**，仅普通对话清空（`DS-15`, 2026-04*） | 误标 `user` 模拟工具（Terminus）仍须退回 Non-think |
| **SWA 缓存落盘** | 三档落盘 SSD（Full / Periodic / Zero）（`DS-15`, 2026-04*） | SWA 占近半 SSD 却仅分钟级复用，Zero 重放开销过大 | 迁入每机 **10% DRAM 池** + `n_win=128` **Bounded Replay**（`DS-17`, 2026-09-17） | 引入命中位置依赖的轻微数值非确定性 |
| **GPU 抢占恢复** | Loop 共居 GPU Pod，依赖 `command-log replay`（`DS-15` / V4.1 前） | 数十万并发下非幂等重放脆弱复杂 | `Worker + Sandbox` **移出 GPU 池** + 主动 `pause/resume`（`DS-18`, 2026-09-19） | 仅保训练设施续算，不保外部业务消息送达 |
| **内置编排工具** | 内置 JS `workflow` 与 `ralph` 工具（`DS-01`, 2026-08） | 与插件微内核及通用 `subagent` 重叠 | `v0.3.0-rc.3` 移除两者，改由插件编排（`DS-19`, 2026-12） | 升级需同时验旧日志可读与新会话停用 |
| **队友通信原语** | 持久邮箱 `durable peer mailbox` 可唤醒空闲队友（`DS-17`, 2026-09-17） | 百包收敛简化语义、降状态耦合 | 改用普通 subagent 消息；**更新任务板不唤醒队友**（`DS-19`, 2026-12） | `revision` CAS、消息唤醒与文件锁须分治 |
| **极简模式漂移** | 截图为**持久 `bash` + `str_replace_editor`**（`DS-01`, 2026-08） | 基准追求纯净单工具下限 | `DS-17` 附录 B.1 的 Minimal **仅 `bash`**（2026-09-17） | 评测日志必落盘工具 Schema 与提示快照 |
| **Effort 单调性** | V4 呈稳步升档收益（`DS-15`, 2026-04*） | 标量 `b` 扫档与编码跨脚手架实验（`DS-17` Fig 11, `DS-04`） | `60–80` 档收益前载；编码 Pass@1 **非单调**（`1214 High>Max`） | 默认锚定 `high (75)`，不向用户承诺越高越准 |
| **安静 vs 静默故障** | 健康态不占位（`DS-05`）、单次抖动不报（`DS-10`）、`unreadable` 仍 `ready`（`DS-13`） | 抓取失败或改字段同样沉默，无法证伪「真无事」 | 补 1h/24h 双窗、四态退出码（`DS-11`）与 `Evaluate again` | 出口要安静，**覆盖水位与存活必须独立可查** |
| **包装 vs OS 隔离** | `worker-bin`/profile 区分身份（`DS-08`/`11`, 2026-10） | 同账号 `danger-full-access` 可绕过并直调无鉴权 API | 坦承**须独立 OS 账号**（`DS-11`）；训练端走 QEMU+AppArmor+eBPF（`DS-18`） | 原型仅限单租户可信仓，禁直曝公网 |
| **双层效率 vs 成本** | 双层 Router+Worker 破 3–5 Session 上限（`DS-02`, 2026-10） | 读缓存达单会话中性 `3.84×`（`2323万 vs 605万`） | 订阅直通将去直通的 `3177万` 压回 `2323万`（省 ~27%） | 低并发轻量任务用单会话即可 |
| **形式证明 vs 现实** | 数学证终止与恢复（`DS-16`, 2026-08） | 运行时不检见证；Loader/YAML 穿透 100% 单测（`DS-19` `0001–0002`） | 靠静态门禁、49 规则、关 `hmr` 与真实入口 e2e 兜底 | 形式保证不可替代集成测试与业务补偿 |

---

## 5. 产品与人机协作（UX / 注意力 / 授权）方法论

DeepSeek 的产品线贯穿一条主线：**克制型异步协作，把人类注意力当最稀缺货币**。

1. **异步委托 UX 取代同步聊天 UX（`DS-05`、`DS-02`、`DS-06`）**：把 `Session` 隐藏为后端实现，让用户面对跨信道连续的单个协作者（走向 Issue/PR 领域内界面）。发声收口为三态：原会话一次 `ack`（IM `≤ 100` 词）→ 执行静默 → 结果/单问结构化 `Attention`/如实失败，禁止把决策埋进长总结末尾；人类渠道禁内部术语。
2. **三问面板与防饥饿底线（`DS-10`、`DS-08`）**：首屏按「谁在等我 → 系统健康 → 单件历史」排序；`Honest state` 强制计数与列表严格相等、共用 24h 窗；发不出标 `dropped` 非 `sent`；交接保留预览服务；并发预留 **`maxWorkers + 1`** 槽位保人类插话零排队。
3. **「数据第一次离开边界」确认点（`DS-07`、`DS-04`、`DS-19`）**：区分 `observe`（仅停推断接单）与暂停；区分群内 `"stop"`（LLM 评估）与面板 Stop（确定性撤权）。**`DS-04` 招聘演示暴露：隐私数据上传/注册账号远早于付款按钮**，确认必须前移到第一次越界；`computer-use` 不锁桌面且取消不撤回已发输入；`ApprovalRequest` 不拷贝参数、按 `callId` 挂接防漂移。
4. **档位诚实、双层透明与四类插件 UX（`DS-01`、`DS-03`、`DS-17`、`DS-19`）**：effort 滑块表述为探索预算而非准确率；主对话轻量徽章 + 一键 `Trajectory`（`dsh-context` 并显 `估算 219.7k vs 实际 256.9k`）；四类非对话范式——工作台卡片（`dsh-media-desk`）、持久资产（`dsh-guizang-design`）、白盒成本（`dsh-context`）、双栏共创（`agentero-dsh`）；以及 `Default updated` 升级 Diff、`danger-full-access` 坦诚披露与 `claude-code-mods` 逐项公开 0/4 不兼容。

---

## 6. 核心实验、基准与量化证据总表

> **说明**：`DS-05`–`DS-13` 与 `DS-19` **无模型跑分或 A/B 基准**（仅契约/清点/复盘）；`DS-16` 仅现状调研与生态观察；`DS-01`/`03`/`04` 录屏非受控基准。

| 实验/案例 | 来源 ID 与定位 | 任务与分母口径 | 对照基线 | 实测结果 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| **DSA 推理成本** | `DS-14` §2.3 Fig 3 | H800 `\$2/GPU-h`, 0→128K（图估） | `V3.1-Terminus` | Prefill `~\$0.66→\$0.18–0.19/M`（**~3.5× 降**）；Decode `~\$2.15–2.18→\$0.26–0.28/M`（**~8× 降**） | ~10–12K 处交叉无优势；绑内部算子 |
| **Thinking 分层** | `DS-14` Table 9 | 同 `V3.2`（TB2.0 用 CC；Terminus 39.3） | `non-thinking` | TB2.0 `37.1 vs 46.4`；SWE `72.1 vs 73.1`；`τ2` `77.2 vs 80.3`；MCP-Mark `26.5 vs 38.0`；Decathlon `25.6 vs 35.2` | SWE 差仅 ~1pt；过度自检易超 128K |
| **Speciale 效率** | `DS-14` Table 3 | 放宽长度惩罚，输出 k tok | `Gemini-3.0-Pro` | AIME25 `96.0 (23k) vs 95.0 (15k)`；CF `2701 (77k) vs 2708 (22k)`；HLE `30.6 (35k) vs 37.7 (15k)` | 输出耗 Gem 的 **1.7×–3.5×** |
| **合成通用 RL** | `DS-14` §4.3 Fig 5 | 1,827 环境/4,417 题, non-think 2,000 步 | `V3.2-SFT`/代码搜索 RL | 图目测：`τ2` ~`0.53→0.81–0.82`；FS `0.14→~0.35`；3D `0.15→~0.38` | 仅代码/搜索 RL 对 9 通用子项几乎零提升 |
| **BrowseComp 裁剪** | `DS-14` §4.4 Fig 6 | 超 128K 的 **80%** 触发，横轴 `Real Steps` | 无管理 `51.4` / 并行 | `Discard-all` **`67.6`**（~405–410 步）vs `Summary` `60.2`（364 步）vs `Discard-75%` ~`54.3–57.6` vs 并行 ~`67.3–68.5`（~610–875 步） | 仅可重查搜索；**未报 Token/API 费用** |
| **1M FLOPs/KV & 检索** | `DS-15` Fig 1/9, T6–7 | 1024K 等效 FP8/KV；MRCR & 8-needle | `V3.2` / `Opus-4.6` | Pro **`27% / 10%`**、Flash **`10% / 7%`**；MRCR Pro `83.5%`（Opus `92.9%`）；8-needle 1024k Pro **`0.59`** / Flash **`0.49`** | 估算非实测吞吐；Agent 评测窗上限 512K |
| **Agentic vs RAG** | `DS-15` §5.4.2 T9–10 | `V4-Pro` 盲评 **N=869**（Hard N=184） | 同模型单次 RAG | **536/159/174（61.7%）**；Hard **68.5% vs 14.7%**；`16.2` 并行调用/`13,649` pre/`1,526` out vs `10,453`/`1,308` | **偏好胜率非准确率**；不含搜索 API 费 |
| **内部研发/白领** | `DS-15` §5.4.3–4 T8 | 研发 **30 题**+调研 **N=85**；白领 **30 题** | `Opus 4.5/4.6` | 研发 `V4-Pro-Max` **`67%`** vs Opus4.6 Think `80%`；白领胜/平/负 `53%/10%/37%`（指令 `87.76 vs 88.88`） | 小样本熟手偏差；高难写作负 Opus4.5（45.9 vs 52.0） |
| **Cordis 调研/生态** | `DS-16` §1.2.1, §5.3 | 06-09 VSCode 前 **100**；Koishi **4 年** | 无受控基线 | **87/100** 可执行（卸载需重启）；**7/100** 声明非内置依赖；Koishi **`>4,000`** 插件 | Koishi 为 **v3** 非 v4；无性能对照 |
| **DSec 规模/§8 基准** | `DS-18` §2.4/4/8 | 单单元 160 节点；10 节点测试集群 | Cold/Tar/无优化/无 QoS | **`~3M`/日、`~380K` 并发、`>5K/s`、90% CPU≤5%**；EROFS vs cold **`1.71×`（写 `-57%`）**；vs Tar **`1.76×`（写 `-5.5×`）**；pmem 峰 **`-40.2%`**；FPR **`-21.2%`**；QoS 通胀 `+45.2%→+17.3%` | 绑 3FS+RDMA；**§6 未在 §8 定量测** |
| **双层调度消融** | `DS-02` §7.1 图 | ~300 消息/~20 请求，耗时模拟，1/4 缩放，5 轮 | 四方案互比 | P50/P95 & 读缓存：双层 **`12.4/15.7`、`2323 万`**；去直通 **`12.6/15.5`、`3177 万`（+37%，Router +30%）**；单中性 **`20.4/29.5`、`605 万`（0/5 委派）**；单委派 **`13.8/29.0`、`1082 万`（4/5，尾 ~50m）** | 37% 仅双层内部；较单中性为 **3.84×**；未测质量 |
| **Router 批处理** | `DS-02` §7.2 图 | 真 Router+Mock Worker，`1→40 条/分` | ~1 条/分 | batch `1.0→2.8`，单次 `2.5s→3.9s`，**单决定 `6.4s→1.6s`** | 未测 >40/分及批大准确率退化 |
| **DSH 生态增长** | `DS-03` 图 1–3 | 官方 API（基准 `9/29`，11/4 单日） | `9/29` 发布日 | DAU **`154 万`（+545%）**、MAU **`548 万`**、**`92.1T` tok/日（+306%）**、`261` 次/人·日；插件 **`3.49 万`**；图 **`58.94%`**（文「~60%」） | 安装≠留存；未拆缓存/输出；分母未明 |
| **V4.1-Flash KV/密度** | `DS-17` F1/2, §3.2/5.1.3 | 每 tok HBM/SSD；4K→1M；单机密度 | `V4-Flash` / `V1` | Global **`890 B/tok`**（`1/4`、`1/437`）；持久 **`~1/8`**；Decode FLOPs 仅 `+1/4`；sub-NUMA **`~1K→>2.5K`** | 不含排队/RDMA/报价；有命中非确定性 |
| **Effort `b` 扫档** | `DS-17` F9/11–12 | `b=25→100`, 8 推理均值 + 2 编码 | `b=25` | 推理 `67.1→76.3%`；DeepSWE `66.0→74.2%`；TB2.1 `82.4→90.6%`（tok ~2.5×）；冲 100 轨迹 `1.6–1.8×` | Fig 11 编码 Pass@1 **非单调** |
| **跨脚手架/版本** | `DS-17` T4–5 | Max/1M/500 步；DSWE N=8 / TB N=3 | 6 家族 8 配置 | mini-SWE **`74.2/90.3`**、Minimal **`72.6/90.6`**、Std `70.5/85.8`、PTC `67.6/85.8`；CC 4 版本抖动 **`1.4pt/1.1pt`** | 工具/提示/协议混杂变化 |
| **多 Agent 限时** | `DS-17` §5.3.5 F10 | ProgramBench **172 题**（`Almost@1`）；FrontierSWE v2（`Mean@5`） | 最强单 Agent | PB：1h `13.59/12.79%`，8h **`30.04/20.39%`**（12h 双回落）；FSWE：1h `13.50/10.50%`，20h **`32.90/28.20%`** | **非等成本**；无去协作 RL 消融 |
| **1214 帕累托/RSI** | `DS-04` 3 张 PNG | TB4.1/Science/SWE-sweep/OSWorld(`*`=82 题)/THU(65 题)/内部 RSI | `1017` / `Opus 5.5` / `GPT 6.2 Sol` | TB4.1 **`61.1`**（vs `39.2`，~0.97 vs 1.46h）；SWE-sweep **`13.1`**；OSWorld **`83.3*`**（Opus `87.2*`）；DSWE `Low` ~0.24h 追平 `1017 Max` ~0.79h；RSI **`48.1%`**；Ascend **`65.3%/3.57×`** | MiniMax/K3.1 未标 `*`；缺并行消融与 RSI 分母 |
| **DSH 快照/模组** | `DS-19` manifest | commit `9e7a0955`；CC `2.1.287` | 博文 3 vs 仓 4 | **133** 文档/`139 ctx.*`/`204` 包/`86` 工具/`65` 指纹（690 类型）/`49` 规则；CC 博文 **3/3**、仓库 **0/4** | 静态清点与兼容报告，无运行基准 |

**专题验收提醒**：① 切勿混读 `DS-02`（多件事并发、缓存反增 `2.15–3.84×`）与 `DS-17`（同题限时协作），试点须分跑**等时**与**等成本**两轮并计人工合并时间；② 沿用 [DeepSeek-设计与工程](../../docs/专题/DeepSeek-设计与工程.md) **7 项可证伪上线演练**：跨信道并发+新题、观察期双流、引用串拟扩权、压缩撞撤权+换插件、只改任务板不发消息、收件后落盘前杀进程、替代实例 HTTP 200 误验原 3081。

---

## 7. 视角盲区、成熟度边界与未决问题

### 7.1 产品与能力成熟度状态表（截至 2026-12-21）

| 产品 / 能力 / 系统 | 成熟度 | 依据 ID | 边界与限制 |
|---|---|---|---|
| `DeepSeek-V3.2` / `Speciale` | **GA** | `DS-14` | 已由 V4/V4.1 迭代；老框架误标 `user` 须退 Non-think |
| `DeepSeek-V4-Pro` / `Flash` | **Preview** | `DS-15` | 架构偏复杂待精简；>128K 衰减明显；`HLE w/ tools` 垫底 48.2% |
| `DeepSeek-V4.1-Flash` / `1214` | **GA** | `DS-17`、`DS-04` | 建议默认 `high`；并行提速需宿主真并发支持 |
| `DSH`（v0.1→v0.3.0-rc） | **Beta / RC** | `DS-01`、`03`、`19` | 接口高速演进（如移除 `workflow`/`ralph`）；`hmr` 默认关 |
| `DSH` 插件市场与安全治理 | **Coming Soon**（生态 **Beta**） | `DS-03` | 3.49 万公开包散落 GH/npm，官方审核与签名待落地 |
| `DSH CUA` / `browser-use` | **Experimental** | `DS-04`、`DS-19` | 不锁桌面、取消不撤输入；Stagehand 计费路由暂缓 |
| `claude-code-mods` 桥接 | **Experimental** | `DS-19` | **完全无沙箱**；官方仓库 0/4 示例可运行 |
| `dsh-superagent-prototype` | **Prototype** | `DS-05`–`DS-13` | `danger-full-access` 同账号、管理 API 无 Token、SQLite 只增 |
| `Super-agent` 双层 / 投机 / BYOM | **Research Paper / Prototype** | `DS-02` | 异步循环未默认开；拆分/A2A/长期记忆未决 |
| `DSec` 弹性沙盒 | **GA（内部）/ Research Paper** | `DS-18` | 绑 3FS+RDMA 内部集群；非公有云 GA 产品 |
| `Cordis v4` | **Research Paper / Beta** | `DS-16`、`DS-19` | 未校验作者见证；Koishi 4,000+ 为 **v3** 观察 |
| 多 Agent 协作 RL 训练 | **Experimental / Research Paper** | `DS-17` | 缺等成本与去训练消融；12 月退回普通 subagent 消息 |

### 7.2 六大未决问题与盲区

1. **成本与真人注意力缺闭环**：`DS-14` BrowseComp、`DS-15` 搜索 API、`DS-17` 等成本多 Agent、`DS-02` 货币折算、`DS-05`/`10` 真人计时、`DS-03` 插件周留存全部留白。
2. **安全最后半公里**：`DS-18` 挡不住内核 Bug（`XFS_IOC_SWAPEXT`、`/proc/kpagecgroup`）；`DS-19` 带内 stderr 可伪造、桌面无锁、mods 无沙箱；`DS-11` 本地 API 无鉴权；`DS-03` 插件供应链无审核。
3. **口径与复现缺口**：`DS-04` 缺并行消融、OSWorld `*` 不齐、RSI 缺题量与聚合方式；`DS-15` `2606` 编号 vs `26 Apr` 邮戳错位；`DS-18` §6 未定量测。
4. **微内核复杂度税**：139 `ctx.*`、204 包、690 类型、49 规则加 Loader/YAML 隐式陷阱，对中小团队构成高维护门槛；`DS-16` 无开销基准。
5. **模型遗留债**：1M 窗口 >128K 显著掉点；`SWA Bounded Replay` 非确定性；科学/研究数学仍落后海外旗舰约 20 分。
6. **`DS-02` §8 三大终局问题**：单 Router 何时拆分、跨实例 A2A 上下文边界、长期偏好如何演进与被改口覆写。

---

## 8. 对照现行「一全两精」的厂商级纠偏与补强清单（A/B/C 分级）

> `A-纠偏` = 事实/归因/定位/日期偏差必改；`B-重大补全` = 整块缺失的核心机制/实验/复盘；`C-细节增强` = 具体参数/单测/契约锚点。

| 分级 | 来源 ID | 目标书与章节 | 现行三书问题或缺失 | 具体修订建议 |
|---|---|---|---|---|
| **A-纠偏** | `DS-17`、`18`、`15` | `01-全景全书` 附录 E | `DS-17` 估算 `11-18` 实为 **`09-17`**（差 2 月）；`DS-18` 归档 `10-15` 实为 **`09-19`**；`DS-15` 编号 `2606` 与首页 `26 Apr` 错位 | 补注 PDF 真实邮戳并修正时间轴因果顺序 |
| **A-纠偏** | `DS-14` | `03-工程精要` §2.4 L157 | 写「提取线索后丢弃旧工具记录」，越过原文边界（`Discard-all` 未说明如何提取线索） | 改为区分「原文未披露提取方式」与「生产推荐先摘录后清理」 |
| **A-纠偏** | `DS-15` | `01-全景全书` §2.4 L288 | 紧跟 `§5.1.1` 写 BrowseComp 策略，引用微偏（实出 `§5.3.1` p.37） | 拆标 `§5.1.1`（跨轮留推理）与 `§5.3.1`（`discard-all`） |
| **A-纠偏** | `DS-16` | `01-全景全书` §5.5 L622 | 称 `§5.2.2` 按依赖重载组件（实为静态 HMR 图；动态依赖重载在 **`§5.1.2–5.1.3`**） | 补正章节号，注明 Koishi 为 **v3** 观察非 v4 基准 |
| **A-纠偏** | `DS-03` | `01-全景全书` §5.5 L622 | 将 `DS-01、03` 并归为「Agent Loop 入插件」，但 `DS-03` 未提 `Agent Loop` | 拆句：`DS-01`/`19` 谈 Loop 插件化，`DS-03` 谈生态分工 |
| **A-纠偏** | `DS-06` | `02-产品精要` §4.2 L200 | 称「改口重算都收在同一卡」，冲突 `Mandate` 不可变（**扩权须开新 `Ticket`**） | 区分重试/同范围修正沿用原单 vs 扩权新立单 |
| **A-纠偏** | `DS-06` | `01-全景全书` §3.3 L390 / 附录 | 将长期偏好防固化归 `DS-06`（不谈长期记忆）；附录漏标第 5、7 章 | 澄清 `DS-06` 仅提供执行域作用域隔离；补挂 5、7 章 |
| **A-纠偏** | `DS-07` | `03-工程精要` §7.2 #16/#14 | #16 引 `DS-07` 要求「立即阻断在办旧授权」（与原文不立即撤销相反）；#14 关联弱 | #16 标注为高于 `DS-07` 的生产加严要求；调整 #14 引用 |
| **A-纠偏** | `DS-02` | `01-全景全书` 附录 L1132 | 索引标「第 1、2、6、8 章」，第 8 章正文零引用 | 第 8 章补入 3–5 Session 上限/过滤/100 词或改索引 |
| **A-纠偏** | `DS-04` | `01-全景全书` §7.5 L872 / 附录 | 电脑操作边界自动挂在 `7.5 机密推理` 下易误导；附录漏第 2/4/6 章 | 移入通用授权/CUA 子节并扩充附录定位 |
| **A-纠偏** | `DS-19` | `01` §2.4 L283 / `03` §2.2 L127 | 混淆系统头节点重建与运行时快照追加（前缀缓存失效不同） | 拆开：`system/message` 重建头节点 vs `user/message` 追加快照 |
| **B-重大补全** | `DS-14` | `01` §2.4/6、`03` §2.4、`02` ≈§4.4 | 漏 **DSA 3.5×/8× 降本、误标 `user` 清空 `<think>` 陷阱、BrowseComp 完整基线、1,827 合成环境 Fig 5、Speciale Token 警示** | 增补 Role 单测、DSA/合成 RL 与思考分层表（Table 9） |
| **B-重大补全** | `DS-15` | `01` §2.4/6.4、`02` ≈§4.4、`03` §2.4/3.1 | 漏 **CSA+HCA、SWA 三档 SSD、Quick Instruction、`<\|DSML\|>`、8-needle 衰减、Table 10 成本、Token WAL / 批不变** | 补入存储经济学与 XML 协议；修复 `02` 零引用缺口 |
| **B-重大补全** | `DS-17` | `01` 第 2/4/6/7、`02` §9.2、`03` §4.1/5.3 | 主标题缺位：漏 **`890 B/tok`、CED `8B/16B`、FP4/FP8、10% DRAM + Bounded Replay、effort `b` 非单调、FrontierSWE v2、TB2.1 三列与真实逃逸** | 补 KV 物理墙侧栏、effort 默认档 UX 与重放非确定性警示 |
| **B-重大补全** | `DS-18` | `01` §5.3/7/8、`02` ≈§11.2、`03` §5.3/7.2 | 漏 **4 级后端矩阵、EROFS/3FS、30 TB 云溢出、GPU 池外解耦 + Pause/Resume、`XFS_IOC_SWAPEXT` 等越狱与 AppArmor/eBPF** | 第 5/7/8 章补工业高密基准与越狱清单；加验 #16 并入 `DS-18` |
| **B-重大补全** | `DS-04` | `01` 第 2/4/6、`03` §4.1–4.2 | `03` 零引用；漏 **并行工具调用帕累托、4 框架×3 CUA、OSWorld `*` 差异与 RSI/昇腾 `3.57×`** | `03` §4.1 补真并发执行器；标注 `1214` 新帕累托前沿 |
| **B-重大补全** | `DS-16`/`01`/`03` | `01` 第 4/5、`02` §4.3/10.4、`03` §3.3/6.1 | 缺 `Γ_∞`/未校验见证/Broker/Bridge、`DS-01` PTC 与创造模式、`DS-03` **154 万/92.1T/3.49 万、`58.94% vs 60%`、Skill→插件与 `dsh-context`** | 补理论边界、生态全景、4 类非对话 UX 与 `FAILED` 状态 |
| **B-重大补全** | `DS-02` | `01` §1.4/2.4/5–7、`03` §4.1–4.2 | 漏 **§7.1 完整读缓存（3.84×）、§7.2 批处理（6.4s→1.6s）、Router 无 Bash、Inline/Spill、BYOM/Watchdog** | 补两张实验完整账本与横向失陷威胁模型 |
| **B-重大补全** | `DS-05`–`13` | `01` 5/7/8、`02` 6/8/9、`03` 1.3/1.5/6.1/6.3 | 仅口号级引用：漏 **12 项否决、Admission Table、7 态 SM、8 层提示、三问面板、管理 API 无 Token 漏洞、Engine+SQLite 9 表、`unreadable` 毒丸** | `01` 补契约表；`02` 补 `005`/`009`/`011` UX；`03` 显引 `DS-12` Outbox |
| **B-重大补全** | `DS-19` | `01` §5.5/6.4/7.5、`02` 4/8/10、`03` 1.5/2.4/5.3/7.2 | **只引 `0003`，整块漏 `0001`/`0002`/`0004`、`RunnerFailureRule`、Typert 双程序、不可变 JSONL/`shadowedSeqs`、49 规则、审批无拷贝与 mods 0/4** | 补齐全部 4 篇复盘对照表与带内 stderr 伪造边界 |
| **C-细节增强** | `DS-01`/`17`/`08`/`09`/`11`/`12`/`13` | `03-工程精要` §2.2/5.3/7.2 | 缺具体参数与单测锚点 | 补极简工具原名与 `CONTEXT` 文案、`Table 5` 1.4pt 抖动、`+1` 槽位与 404 1 天重试、`noWait`、`worker-bin` 与四态码、`model-surface.spec.ts`、`pollThreads` 2 周 |

---

## 9. 篇目全覆盖映射与分角色阅读路线

### 9.1 全部 19 项映射表（时间升序）

| ID | 核准 / 档案日期 | 代际 | 类型 | 一句话体系定位 | 精读 | 原文 |
|---|---|---|---|---|---|---|
| `DS-14` | `2025-12-01`（印 `12-02`） | `E2` | paper | V3.2：DSA、工具思考契约与合成通用 RL | [精读](../articles/deepseek/DS-14-paper-deepseek-v3.2.md) | [原文](../../raw/deepseek/papers/ds-14-v3.2.pdf) |
| `DS-15` | `2026-04-27`（`2606`/`26 Apr`） | `E3` | paper | V4：1M CSA+HCA、跨轮留推理与 `<\|DSML\|>` | [精读](../articles/deepseek/DS-15-paper-deepseek-v4.md) | [原文](../../raw/deepseek/papers/ds-15-v4.pdf) |
| `DS-16` | `2026-08-13`（元数据 `08-26`） | `E4` | paper | Cordis 92p：可逆效应、余效应与 `Γ_∞` | [精读](../articles/deepseek/DS-16-paper-cordis.md) | [原文](../../raw/deepseek/papers/ds-16-cordis.pdf) |
| `DS-01` | `2026-08-13` | `E4` | article | DSH v0.1：一切皆插件与 4 默认模式 | [精读](../articles/deepseek/DS-01-dsh-everything-is-plugin.md) | [原文](../../raw/deepseek/01-plugin/article.md) |
| `DS-18` | `2026-10-15`（核准 **`09-19`**） | `E4` | paper | DSec：四级沙盒、EROFS/3FS 与 GPU 解耦 | [精读](../articles/deepseek/DS-18-paper-dsec.md) | [原文](../../raw/deepseek/papers/ds-18-dsec.pdf) |
| `DS-05` | `2026-10-31` | `E4` | prototype-spec | 原型 000：注意力最小化唯一公理 | [精读](../articles/deepseek/DS-05-proto-000-philosophy.md) | [原文](../../raw/deepseek/prototype/docs/000-philosophy.md) |
| `DS-06` | `2026-10-31` | `E4` | prototype-spec | 原型 001：5+6 概念与 12 项否决设计 | [精读](../articles/deepseek/DS-06-proto-001-domain.md) | [原文](../../raw/deepseek/prototype/docs/001-domain.md) |
| `DS-07` | `2026-10-31` | `E4` | prototype-spec | 原型 002：Admission Table 与恢复前重验 | [精读](../articles/deepseek/DS-07-proto-002-authorization.md) | [原文](../../raw/deepseek/prototype/docs/002-authorization.md) |
| `DS-08` | `2026-10-31` | `E4` | prototype-spec | 原型 003：7 态状态机、`+1` 槽位与退避 | [精读](../articles/deepseek/DS-08-proto-003-execution.md) | [原文](../../raw/deepseek/prototype/docs/003-execution.md) |
| `DS-09` | `2026-10-31` | `E4` | prototype-spec | 原型 004：8 层提示组装与 5 级优先级 | [精读](../articles/deepseek/DS-09-proto-004-prompts.md) | [原文](../../raw/deepseek/prototype/docs/004-prompts.md) |
| `DS-10` | `2026-10-31` | `E4` | prototype-spec | 原型 005：三问面板与 `Default updated` | [精读](../articles/deepseek/DS-10-proto-005-panel.md) | [原文](../../raw/deepseek/prototype/docs/005-panel.md) |
| `DS-11` | `2026-10-31` | `E4` | prototype-spec | 原型 006：包装 ≠ 隔离与四态巡检 | [精读](../articles/deepseek/DS-11-proto-006-deployment.md) | [原文](../../raw/deepseek/prototype/docs/006-deployment.md) |
| `DS-12` | `2026-10-31` | `E4` | prototype-spec | 原型 007：内存 Engine + SQLite 9 表 Outbox | [精读](../articles/deepseek/DS-12-proto-007-architecture.md) | [原文](../../raw/deepseek/prototype/docs/007-architecture.md) |
| `DS-13` | `2026-10-31` | `E4` | prototype-spec | 原型 008：`hookq` 11 步游标与毒丸权衡 | [精读](../articles/deepseek/DS-13-proto-008-cookbook.md) | [原文](../../raw/deepseek/prototype/docs/008-cookbook.md) |
| `DS-02` | `2026-10-31` | `E4` | article | Super-agent：OS 类比、双层调度与消融 | [精读](../articles/deepseek/DS-02-super-agent-architecture.md) | [原文](../../raw/deepseek/wechat/deepseek-super-agent-architecture/article.md) |
| `DS-03` | `2026-11-05` | `E4` | article | DSH 生态：154 万 DAU / 3.49 万插件 | [精读](../articles/deepseek/DS-03-dsh-plugin-community.md) | [原文](../../raw/deepseek/03-community/article.md) |
| `DS-17` | `2026-11-18`（核准 **`09-17`**） | `E4` | paper | V4.1-Flash：890B KV、`b∈[1,100]` 与多 Agent | [精读](../articles/deepseek/DS-17-paper-deepseek-v4.1-flash.md) | [原文](../../raw/deepseek/papers/ds-17-v4.1-flash.pdf) |
| `DS-04` | `2026-12-14` | `E4` | release | 1214：昇腾 950DT、并行工具调用与 CUA | [精读](../articles/deepseek/DS-04-deepseek-v4.1-flash-1214.md) | [原文](../../raw/deepseek/04-flash-1214/article.md) |
| `DS-19` | `2026-12-20`（提交 `12-17`） | `E4` | handbook | DSH 133 篇手册：Typert 与复盘 `0001–0004` | [精读](../articles/deepseek/DS-19-dsh-architecture-handbook.md) | [原文](../../raw/deepseek/handbook/docs/architecture.zh.md) |

### 9.2 三条分角色阅读路线

1. **产品与 UX 负责人**：[`DS-05`](../articles/deepseek/DS-05-proto-000-philosophy.md) → [`DS-10`](../articles/deepseek/DS-10-proto-005-panel.md) → [`DS-07`](../articles/deepseek/DS-07-proto-002-authorization.md) → [`DS-02`](../articles/deepseek/DS-02-super-agent-architecture.md) → [`DS-03`](../articles/deepseek/DS-03-dsh-plugin-community.md) → [`DS-04`](../articles/deepseek/DS-04-deepseek-v4.1-flash-1214.md)（重点：注意力最小化、`observe` 爬坡、数据首次外流确认点与 4 类非对话插件 UX）。
2. **Harness 与平台架构师**：[`DS-01`](../articles/deepseek/DS-01-dsh-everything-is-plugin.md) → [`DS-16`](../articles/deepseek/DS-16-paper-cordis.md) → [`DS-06`](../articles/deepseek/DS-06-proto-001-domain.md) → [`DS-08`](../articles/deepseek/DS-08-proto-003-execution.md) → [`DS-12`](../articles/deepseek/DS-12-proto-007-architecture.md) → [`DS-13`](../articles/deepseek/DS-13-proto-008-cookbook.md) → [`DS-11`](../articles/deepseek/DS-11-proto-006-deployment.md) → [`DS-19`](../articles/deepseek/DS-19-dsh-architecture-handbook.md)（重点：可逆边界、12 项否决、7 态/Outbox/游标、同机 API 漏洞、`RunnerFailureRule` 与 `0001–0004`）。
3. **模型训练、推理系统与评测研究员**：[`DS-14`](../articles/deepseek/DS-14-paper-deepseek-v3.2.md) → [`DS-15`](../articles/deepseek/DS-15-paper-deepseek-v4.md) → [`DS-17`](../articles/deepseek/DS-17-paper-deepseek-v4.1-flash.md) → [`DS-18`](../articles/deepseek/DS-18-paper-dsec.md) → [`DS-04`](../articles/deepseek/DS-04-deepseek-v4.1-flash-1214.md)（重点：DSA/CSA+HCA/`890 B/tok`、Role 陷阱、Effort 非单调、DSec 越狱与等时/等成本缺口）。
