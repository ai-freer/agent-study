---
id: "DS-15"
vendor: "DeepSeek"
title_zh: "DeepSeek-V4 技术报告：高效处理百万 Token 上下文"
title_en: "DeepSeek-V4: Towards Highly Efficient Million-Token Context Intelligence"
published_at: "2026-04-27"
era: "E3 (2026.02–2026.06)"
kind: "paper"
domains:
  - "D2-循环与上下文工程"
  - "D4-工具与技能接口"
  - "D5-长程框架与运行时"
  - "D9-效率与注意力经济学"
official_url: "https://arxiv.org/abs/2606.19348"
raw_path: "raw/deepseek/papers/ds-15-v4.pdf"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# DS-15 · DeepSeek-V4 技术报告：高效处理百万 Token 上下文

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | DeepSeek-V4 技术报告：高效处理百万 Token 上下文 |
| 英文原题 | DeepSeek-V4: Towards Highly Efficient Million-Token Context Intelligence |
| 厂商 / 作者 | DeepSeek（DeepSeek-AI，`research@deepseek.com`） |
| 发布日期与代际 | 档案日期：`2026-04-27`（PDF 第 1 页 arXiv 印记为 `arXiv:2606.19348v1 [cs.CL] 26 Apr 2026`）；代际：`E3 (2026.02–2026.06)` |
| 资料类型 | `paper`（技术报告预览版，共 58 页，含附录 A–B） |
| 架构域 | `D2-循环与上下文工程`、`D4-工具与技能接口`、`D5-长程框架与运行时`、`D9-效率与注意力经济学` |
| 官方原文外链 | <https://arxiv.org/abs/2606.19348> |
| 本地原文 | [ds-15-v4.pdf](../../../raw/deepseek/papers/ds-15-v4.pdf)（抽取文本位于 `study/extracts/ds-15-v4.txt`，共 4,491 行） |
| 本地附件 / 图表 | 无独立本地图片附件（`assets_count: 0`）；原文含 15 张图（Figure 1–15）与 14 张表（Table 1–14） |
| 现行三书映射 | `01-全景全书`：[§2.4](../../../docs/01-全景全书.md#sec-2-4)、[§6.4](../../../docs/01-全景全书.md#sec-6-4)、§10.1–10.2；`02-产品精要`：索引标 `≈4.4`（正文尚未直接引用 DS-15）；`03-工程精要`：[§2.4](../../../docs/03-工程精要.md#sec-2-4) |

---

## 1. 30 秒导读与问题语境

随着推理模型把测试时缩放（test-time scaling）推向常态，再加上复杂 Agent 工作流与跨文档分析的兴起，原生注意力机制的二次复杂度和 KV Cache 膨胀成了制约长推理链与长程任务的硬瓶颈（§1, p. 4）。DeepSeek-V4 预览版报告发布了两款支持 **100 万 Token 上下文** 的 MoE 语言模型：**DeepSeek-V4-Pro**（总参 1.6T / 激活 49B，预训练 33T Token）与 **DeepSeek-V4-Flash**（总参 284B / 激活 13B，预训练 32T Token）。

报告的核心命题不只是「把窗口拉到 1M」，而是把 1M 上下文打到**可常规部署的效率水平**：在 1M 上下文下，相比 DeepSeek-V3.2，V4-Pro 仅需 **27% 的单 Token 推理 FLOPs**（等效 FP8 口径，降 3.7×）与 **10% 的累积 KV Cache**（降 9.5×）；V4-Flash 更进一步降至 **10% FLOPs**（降 9.8×）与 **7% KV Cache**（降 13.7×）（摘要 p. 1；Figure 1 p. 1；§1 p. 5）。

面向 Agent 与上下文工程视角，这份 58 页报告真正改变了游戏规则的，是四条彼此咬合的工程主线：

1. **注意力与存储层的百万上下文经济学**：通过 CSA（压缩稀疏注意力）与 HCA（重度压缩注意力）交替混合，外加异构 KV 布局（Classical KV Cache + State Cache）与三档 SSD 落盘 SWA 策略（Full / Periodic Checkpointing / Zero），让「长前缀复用」不再被未压缩滑窗 KV 撑爆（§2.3, §3.5）。
2. **思考流与工具协议的重新定义**：把思考模式划分为 `Non-think` / `Think High` / `Think Max` 三档；引入基于特殊 Token `|DSML|` 的 XML 工具调用协议以降低 JSON 转义故障；并利用 1M 窗口升级交错思考（Interleaved Thinking）——**工具调用场景下跨用户轮永久保留完整推理轨迹**，普通对话场景仍按新用户消息清空（§5.1.1, p. 29–32）。
3. **零额外预填充的辅助任务路由（Quick Instruction）**：在输入序列末尾追加 `<|action|>`、`<|query|>`、`<|title|>` 等特殊 Token，直接复用已算好的 KV Cache 并行执行搜索判定、查询改写等辅助任务，取消独立小模型（§5.1.1, Table 5, p. 32）。
4. **面向长程 RL 与 Agent 评测的确定性底座**：全链路批不变（Batch-Invariant）与确定性算子消除训练/后训练/推理间的比特级漂移；多教师全词表 On-Policy Distillation（OPD）替代混合 RL；Token 级 WAL 预抢占续算避免长度偏差；自研 **DSec** 沙盒以单接口抽象四种执行底座并记录全局有序轨迹用于故障快进防重放（§3.3, §5.1.2, §5.2.1–5.2.5）。

> **Pass 1 阅读提示**：本文只忠实梳理 `DS-15`（2026-04 预览版）报告中的机制、证据与自述局限。报告中明确标注自身是「预览版（preview version）」，部分架构技巧是为了降低风险而保留的组合设计；同时它也坦承了 128K 以上检索衰减、工具调用复杂指令落后闭源旗舰、以及对内部研发用户的常见小错与过度思考反馈。

---

## 2. 原文核心架构与机制拆解

### 2.1 模型与注意力整体架构：从 V3.2 继承与三大升级

V4 保留了 Transformer 框架、DeepSeekMoE 与深度为 1 的 Multi-Token Prediction（MTP），但在三处做了关键升级（§2, p. 6–7；§4.2.1, p. 24–25）：

- **MoE 微调（§2.1, p. 7）**：亲和度激活由 `Sigmoid(·)` 改为 `Sqrt(Softplus(·))`；延续无辅助损失负载均衡（bias update speed = 0.001），叠加权重 `0.0001` 的轻量级序列内均衡损失防止单序列极端偏斜；移除路由目标节点数上限；将前 3 层原先的稠密 FFN 改为采用 **Hash routing**（按输入 Token ID 哈希定路由）的 MoE 层。
- **mHC（Manifold-Constrained Hyper-Connections，§2.2, p. 7–8）**：传统 Hyper-Connections（HC）把残差流宽度扩为 `n_hc × d`（本文 `n_hc = 4`），用输入/残差/输出三映射 `A_l, B_l, C_l` 更新状态，但多层堆叠易数值失稳。mHC 用 **Sinkhorn-Knopp 算法**（迭代 `t_max = 20` 次）把残差映射 `B_l` 投影到**双随机矩阵流形（Birkhoff polytope）**，确保谱范数 `||B_l||_2 ≤ 1` 且乘法封闭；`A_l = σ(Ã_l)`、`C_l = 2σ(C̃_l)` 约束非负有界以避免信号抵消。
- **Muon 优化器（§2.4, p. 14；§4.2.2, p. 25–26）**：主体权重用 Muon（动量 0.95、weight decay 0.1、更新 RMS 重缩放到 0.18 以复用 AdamW 学习率），Embedding / Prediction Head / RMSNorm 仍用 AdamW。正交化采用 **10 步混合 Newton-Schulz**：前 8 步系数 `(3.4445, -4.7750, 2.0315)` 快速收敛，后 2 步 `(2, -1.5, 0.5)` 精确稳在 1。因注意力端已对 Q 与 KV 做 RMSNorm，**不再需要 QK-Clip**。
- **训练稳定性双保险（§4.2.3, p. 26）**：
  1. **Anticipatory Routing（前瞻路由）**：在步 `t` 使用当前参数 `θ_t` 算特征，但用历史参数 `θ_{t-Δt}` 预先算好并缓存路由索引，切断骨干与路由同步更新引发的恶性循环；激活时额外壁钟开销约 **20%**，生产中做成「检测 loss spike → 短回滚 → 动态开启一段时间 → 切回常规训练」。
  2. **SwiGLU Clamping**：全程将 SwiGLU 线性支路钳位在 `[-10, 10]`，门控支路上限封顶为 `10`。

```mermaid
flowchart LR
    subgraph Arch["DeepSeek-V4 核心架构与长上下文栈"]
        T["输入序列 (最大 1M Token)"] --> SWA_Init["前 2 层: Flash 用纯 SWA / Pro 用 HCA"]
        SWA_Init --> Interleave["后续层交替: CSA (m=4) 与 HCA (m'=128)"]
        Interleave --> CSA_Box["CSA: 重叠压缩 (2m→1) + FP4 Lightning Indexer (top-k) + 共享 KV MQA"]
        Interleave --> HCA_Box["HCA: 非重叠重度压缩 (m'→1) + 稠密共享 KV MQA"]
        CSA_Box --> Local["局部补充分支: SWA (n_win=128) + Attention Sink + 部分 RoPE (末 64 维)"]
        HCA_Box --> Local
        Local --> GrpOut["分组输出投影 (g 组 × d_g=1024 → d)"]
        GrpOut --> mHC["mHC 残差流 (n_hc=4, Sinkhorn-Knopp t_max=20)"]
        mHC --> MoE["DeepSeekMoE (前 3 层 Hash 路由, MXFP4 专家权重)"]
    end
```

### 2.2 混合注意力机制：CSA 与 HCA 的核心细节

| 维度 | CSA（Compressed Sparse Attention, §2.3.1, p. 9–11） | HCA（Heavily Compressed Attention, §2.3.2, p. 11–12） |
|---|---|---|
| 压缩方式与比率 | 两组 KV/权重 `(C_a, Z_a)` 与 `(C_b, Z_b)`，带可学习位置偏置 `B_a, B_b`，每 `2m` 个邻近条目经行 Softmax 加权压成 1 条，相邻块重叠，**净压缩率 `1/m`（`m=4`）** | 单组 `(C, Z)`，**非重叠**重度压缩，**净压缩率 `1/m'`（`m'=128`）** |
| 稀疏选择 | 低秩查询 `c_t^Q` 共享给 Lightning Indexer，以 ReLU 点积加权打分（**FP4 计算**），经 top-k 选择器取前 `k` 条（Flash `k=512`，Pro `k=1024`） | **不使用稀疏选择**，直接对全部重压缩条目做稠密注意 |
| Core Attention | 共享 KV 的 MQA（每条压缩条目兼作 Key 和 Value） | 共享 KV 的 MQA（每条压缩条目兼作 Key 和 Value） |
| 公共增强（§2.3.3, p. 12–13） | Q 与压缩 KV 头前均加 RMSNorm；**部分 RoPE**（末 64 维施加 RoPE，并在 `o_{t,i}` 末 64 维补施 `-i` 位置旋转以恢复相对位置）；**SWA 局部支路**（`n_win=128`）保证因果块内可达；**Attention Sink**（可学习分母偏置 `exp(z'_h)`） | 完全相同 |
| 精度布局（§2.3.4, p. 13） | KV 混合存储：RoPE 维用 BF16，其余维用 FP8；Indexer QK 用 FP4，索引分数 `I_{:,:}` 在 QAT 中从 FP32 量化到 BF16 | KV 混合存储同上（BF16 RoPE + FP8 其余维） |

两款模型的完整结构参数对照（§4.2.1, p. 24–25）：

| 参数 | DeepSeek-V4-Flash | DeepSeek-V4-Pro |
|---|---|---|
| 总参数 / 激活参数 | 284B / 13B | 1.6T / 49B |
| Transformer 层数 / 隐藏维 `d` | 43 / 4096 | 61 / 7168 |
| 前 2 层注意力 | 纯 SWA | HCA |
| 查询头数 `n_h` / 头维 `c` / 查询压缩维 `d_c` | 64 / 512 / 1024 | 128 / 512 / 1536 |
| 输出分组 `g` / 中间维 `d_g` | 8 / 1024 | 16 / 1024 |
| CSA `m` / `top-k` / Indexer `n_h^I, c_I` | 4 / 512 / 64, 128 | 4 / 1024 / 64, 128 |
| HCA `m'` / SWA `n_win` | 128 / 128 | 128 / 128 |
| MoE 专家（每层） / 激活 / 专家中间维 | 1 共享 + 256 路由 / 6 / 2048 | 1 共享 + 384 路由 / 6 / 3072 |
| 预训练 Token / 峰值 Batch / LR | 32T / 75.5M / `2.7e-4 → 2.7e-5` | 33T / 94.4M / `2.0e-4 → 2.0e-5` |
| 序列长度课程 | 4K → 16K → 64K → 1M（前 1T 稠密预热，64K 起开稀疏） | 4K → 16K → 64K → 1M（稠密预热更长，64K 起开稀疏） |

### 2.3 异构 KV Cache 与三档 SSD 落盘复用（§3.5, p. 21–24）

混合注意力打破了标准 PagedAttention 的两个前提：**缓存驱逐策略不同**（SWA 是定长滑窗，CSA/HCA 是按前缀增长的压缩块）以及**内核块对齐要求不同**。V4 将运行时 KV 拆成两套结构（Figure 6, p. 22）：

- **State Cache（定长池，按请求动态分配）**：把 SWA 的最近 `n_win` 条 KV 以及 CSA/HCA 尾部**尚未凑满一个压缩块**的未压缩状态视为「类 SSM 状态」，每请求一块固定大小。
- **Classical KV Cache（多块/请求，与稀疏内核协同对齐）**：每块覆盖 `lcm(m, m') = 128` 个原始 Token，对应 `k1 = 32` 个 CSA 压缩条目（含 Indexer KV 与 Main KV）及 `k2 = 1` 个 HCA 压缩条目。

面对跨请求共享前缀的 **On-Disk KV Cache（§3.5.2, p. 23–24）**：CSA/HCA 的压缩条目体积小，全部落盘，命中前缀时直读到最后一个完整压缩块，只重算尾部不足一块的 Token。难点在 **SWA 未压缩 KV——体积约为 CSA+HCA 压缩 KV 总量的 8 倍**，为此报告实现三档折中策略：

1. **Full SWA Caching**：全 Token 落盘，零重算；但在 SSD 上呈重度写放大、读命中稀疏的低效模式。
2. **Periodic Checkpointing**：每隔可调步长 `p` 个 Token 存一次末尾 `n_win` 条 SWA 快照；命中后加载最近快照并重算剩余尾巴，按 `p` 权衡盘容与算力。
3. **Zero SWA Caching**：不落任何 SWA KV；依靠已缓存的 CSA/HCA 条目，对一个 `L` 层模型重算最后 `n_win · L` 个 Token 即可完整恢复末尾 `n_win` 条 SWA KV（Pro `L=61, n_win=128` 即 7,808 Token；Flash `L=43` 即 5,504 Token）。

### 2.4 后训练、思考管理、工具协议与 Quick Instruction

V4 后训练采用**「两阶段范式」**（§1 p. 5；§5.1 p. 28–33）：先各自用 `SFT + GRPO RL` 培养数学、代码、Agent、指令遵循等 10+ 领域专家（难验证任务用**生成式奖励模型 GRM**——直接让 Actor 网络兼任裁判并接受 RL 优化，替代传统标量 RM）；再用**多教师全词表 On-Policy Distillation（OPD）**把混合 RL 彻底替换掉，在学生自身采样轨迹上对齐完整词表分布的反向 KL：

$$L_{\mathrm{OPD}}(\theta) = \sum_{i=1}^{N} w_i \cdot D_{\mathrm{KL}}\!\left(\pi_\theta \parallel \pi_{E_i}\right)$$

为了不炸盘和显存，工程上**不落盘全词表 Logits**（`|V| > 100k`），而是只缓存各教师的**最后一层隐藏状态**，训练时按教师索引排序 mini-batch，保证单卡同一时刻至多驻留一个教师头，用专用 TileLang 内核在线重构 Logits 并算精确 KL（§5.2.2, p. 34）。

面向 Agent 与交互的核心协议设计（§5.1.1, p. 29–32）：

- **三档推理强度（Table 2 & 3, p. 29）**：
  - `Non-think`：输出 `</think> summary`，低风险/日常快速响应（评测窗 8K）。
  - `Think High`：输出 `<think>...</think> summary`，平衡逻辑分析与延迟（评测窗 128K）。
  - `Think Max`：在系统提示词首部注入强制深思指令（要求穷举路径、边界与对抗场景、记录所有备选与被拒假设），再输出 `<think>...</think> summary`（评测窗 384K）。
- **`<|DSML|>` XML 工具调用协议（Table 4, p. 30）**：弃用纯 JSON 参数块，改为 XML 风格：
  - 外层 `<|DSML|tool_calls>` → `<|DSML|invoke name="$TOOL_NAME">` → `<|DSML|parameter name="$PARAMETER_NAME" string="true|false">$PARAMETER_VALUE</|DSML|parameter>`。
  - 字符串原样填并标 `string="true"`；数字/布尔/数组/对象传 JSON 并标 `string="false"`。作者实验称 XML 显著降低转义失败与工具调用错误（但未单列定量消融表）。
- **交错思考（Interleaved Thinking, Figure 7, p. 31–32）**：相比 V3.2「工具回包留思考、新用户消息清思考」，V4 拆为两条路径：
  - **工具调用场景**：**整个会话全程保留所有 `<think>` 内容，包括跨新用户消息边界**，维持长程累积思维链。
  - **普通对话场景**：保持旧策略，新用户消息到达时丢弃前轮思考，维持精简上下文。
  - **明确警告**：像 **Terminus** 这类用「用户消息」模拟工具回包的 Agent 框架，**可能无法触发工具调用上下文路径**，因此拿不到跨轮思考保留收益——报告仍建议这类框架使用 Non-think 模型。
- **Quick Instruction 特殊 Token（Table 5, p. 32）**：在输入序列末尾直接追加控制 Token 复用现有 KV Cache，取代独立小模型：`<|action|>`（是否需联网搜索）、`<|title|>`（首轮后生成标题）、`<|query|>`（生成搜索查询）、`<|authority|>`（判断权威度需求）、`<|domain|>`（领域识别）、`<|extracted_url|><|read_url|>`（判断每个 URL 是否需抓取阅读）。多个辅助任务可并行跑，消除冗余 prefill 与维护额外小模型的工程债。

```mermaid
sequenceDiagram
    participant U as "用户 / Agent 宿主机"
    participant Q as "Quick Instruction (KV 复用)"
    participant M as "DeepSeek-V4 (工具模式)"
    participant S as "DSec 沙盒 (libdsec)"
    U->>Q: "新消息追加 <|action|> / <|query|>"
    Q-->>U: "复用前缀 KV 并行判别是否搜索/领域/URL"
    U->>M: "用户消息 (工具模式: 保留前轮 <think>)"
    M-->>U: "<think> 累积推理 </think> + <|DSML|tool_calls>"
    U->>S: "调用 Bash/文件/MicroVM (写入有序轨迹日志)"
    S-->>U: "工具结果 (抢占恢复时可从日志快进防重放)"
    U->>M: "下一轮用户指令 + 工具回包"
    Note over U,M: "对比: 若用用户消息模拟工具 (如 Terminus), 将退化为普通对话路径并丢弃思考"
```

### 2.5 通用与后训练基础设施精要（§3.1–3.4, §5.2）

- **细粒度 MoE EP 流水线（§3.1, Figure 5, p. 15–16）**：把专家切成多个 Wave，将 `Dispatch All-to-All`、`Linear 1`、`SwiGLU + FP8 Cast`、`Linear 2`、`Combine All-to-All` 融成单一内核隐藏通信延迟；在 V4-Flash 配置下理论加速 **1.92×**（对比 Comet 方案 1.42×）。
- **TileLang DSL + Host Codegen（§3.2, p. 16–17）**：替代数百个细碎 PyTorch ATen 算子，并借助 TVM-FFI 生成轻量级宿主启动器，把 CPU 端校验开销从几十到上百微秒压至 **<1 微秒/次**。
- **批不变与确定性算子库（§3.3, p. 18–19）**：确保 Token 输出与其在 batch 内位置无关且跨训练/后训练/推理比特级一致：
  - 注意力解码弃用 split-KV，改用**双内核策略**（满波单 SM + 尾波多 SM 经分布式共享内存维持相同累加顺序）。
  - 弃用 cuBLAS，全面换 **DeepGEMM** 并放弃常规 split-k。
  - 反向传播消除 `atomicAdd`：稀疏注意力每 SM 独立累加缓冲后再全局确定性归约；MoE 反向先做 rank 内 Token 顺序预处理并跨 rank 隔离缓冲；mHC 极小输出维（24）分片独立写再确定性归约。
- **混合 ZeRO Muon & 两阶段 CP & 张量级检查点（§3.4, p. 19–21）**：稠密参数用背包算法分配（每 rank ≤5 矩阵时填充开销 <10%），MoE 梯度先随机舍入量化到 BF16 走 all-to-all 再本地 FP32 求和（通信量减半）；压缩注意力跨 CP 边界采用「先传末尾 `m` 个未压缩 KV 到下一 rank → 局部压缩 → all-gather + select-and-pad」；扩展 TorchFX 实现张量级自动重计算与共享存储去重。
- **FP4（MXFP4）QAT（§5.2.1, p. 33–34）**：同时覆盖 **MoE 专家权重** 与 **CSA Indexer QK 路径**。利用 FP8（E4M3）比 FP4（E2M1）多 2 个指数位的动态范围优势，在子块缩放因子比值满足条件下实现**无损 FP4→FP8 反量化**，直接复用原有 FP8 训练栈；RL rollout 与在线推理直接使用原生 FP4。同时将 Indexer 得分 `I_{:,:}` 从 FP32 量化至 BF16，**top-k 选择器提速 2×，KV 召回率保持 99.7%**。
- **可抢占容错 Rollout 服务：Token 级 WAL（§5.2.3, p. 34–35）**：集群可随时抢占 GPU。报告明确指出：**从头重跑未完成请求在数学上是错误的——会引入长度偏差（length bias）**（因为短回复更可能在抢占前存活）。V4 为每个请求维护 Token 级预写日志（WAL），抢占时保存 KV 恢复续算；硬件致命损坏时按 WAL 持久化 Token 重跑 prefill 重建 KV。
- **DSec 沙盒底座（§5.2.5, p. 35–36）**：Rust 三组件（Apiserver / Edge / Watcher）架在 **3FS** 分布式文件系统上，单集群承载**数十万并发沙盒**。统一 Python SDK `libdsec` 抽象四类底座：`Function Call`（预热无状态池）、`Container`（Docker 兼容 + EROFS 按需加载）、`microVM`（Firecracker + overlaybd 可链式 CoW 快照，毫秒级恢复）、`fullVM`（QEMU 任意 Guest OS）。维护全局有序**轨迹日志**，实现：① 客户端快进（抢占恢复时直接回放已完成命令结果，**避免非幂等操作重复执行出错**）；② 细粒度溯源；③ 确定性回放。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

| 实验 / 案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 1M 推理 FLOPs 效率 | 1024K 上下文单 Token 推理等效 FP8 FLOPs | DeepSeek-V3.2（100%） | V4-Pro：**27%**（降 3.7×）；V4-Flash：**10%**（降 9.8×） | Fig. 1 (p. 1), §1 (p. 5) | 为架构估算值，非特定商用 GPU 集群实测吞吐；FP4×FP8 在现有硬件上峰值仍同 FP8×FP8，1/3 理论增益待未来硬件 |
| 1M 累积 KV Cache | 1024K 上下文累积 KV Cache（GB） | DeepSeek-V3.2（100%）；BF16 GQA8 `d_head=128`（100%） | 相对 V3.2：V4-Pro **10%**（小 9.5×），V4-Flash **7%**（小 13.7×）；相对 BF16 GQA8：约 **2%** | Fig. 1 (p. 1), §1 (p. 5), §2.3.4 (p. 13) | 依赖混合 BF16(RoPE)+FP8(主维)存储及 `m=4, m'=128` 配置，不含 State Cache 与落盘写放大 |
| 工程微观加速 | EP Wave 重叠理论加速；TileLang Host Codegen；Indexer 得分 BF16 量化；Anticipatory Routing 开销 | Comet EP（1.42×）；Python 运行时检查；FP32 Indexer top-k；常规训练 | EP 理论 **1.92×**；CPU 校验从几十–百微秒降至 **<1 μs**；top-k **2× 提速 / 99.7% 召回**；AR 开启时壁钟 **+~20%** | Fig. 5 (p. 15), §3.2 (p. 17), §5.2.1 (p. 33), §4.2.3 (p. 26) | EP 为 V4-Flash 理论建模；AR 仅在 loss spike 触发回滚后临时开启 |
| 预训练 Base 评测 | 内部统一框架；世界知识/语言推理/代码数学/长上下文（0–25 shot） | DeepSeek-V3.2-Base（671B/37B） | V4-Pro-Base（1.6T/49B）：SimpleQA **55.2**（vs 28.3）、FACTS **62.6**（vs 27.1）、LongBench-V2 **51.5**（vs 40.2）、HumanEval **76.8**（vs 62.8）；V4-Flash-Base（284B/13B）：LongBench-V2 **44.7**、MMLU-Pro **68.3**（vs 65.5） | Table 1 (p. 28) | **反例**：BigCodeBench 3-shot 上 V3.2-Base（**63.9**）高于 V4-Pro-Base（59.2）与 V4-Flash-Base（56.8）；CMath 上 V4-Pro-Base（90.9）低于 V3.2（92.6）与 Flash（93.6） |
| 通用知识与竞赛推理（Max 模式） | MMLU-Pro / SimpleQA-Verified / Chinese-SimpleQA / GPQA / HLE / LiveCodeBench / Codeforces（14 场 Div1 114 题）/ Apex Shortlist | Opus-4.6-Max / GPT-5.4-xHigh / Gemini-3.1-Pro-High / K2.6 / GLM-5.1 | V4-Pro-Max：SimpleQA **57.9%**（开源大幅领先但逊于 Gemini 75.6%）、Chinese-SimpleQA **84.4%**、LiveCodeBench **93.5%**、Codeforces **3206**（人类榜第 23）、Apex Shortlist **90.2%**、HLE **37.7%**（逊于 Gemini 44.4%、Opus 40.0%、GPT-5.4 39.8%） | Table 6 (p. 38), §5.3.1 (p. 36) | 评测上限 Max=384K；K2.6 与 GLM-5.1 因 API 繁忙存在空缺格；Codeforces 为 32 采样抽 10 期望 Rating |
| 形式化数学（Lean） | Putnam-200 Pass@8（LeanExplore 轻量工具）；Putnam-2025（混合非形式+形式高算力） | Seed-1.5-Prover / Seed-2.0-Pro / Gemini-3-Pro / Aristotle / Axiom | Putnam-200：V4-Flash-Max **81.00%**（vs Seed-2.0-Pro 35.50%）；Putnam-2025：**120/120**（与 Axiom 并列，高于 Seed-1.5 110/120、Aristotle 100/120） | Fig. 8 (p. 40), §5.3.1 (p. 37) | 需最多 500 次工具调用与严格验证器 Comparator；Putnam-2025 使用大量计算与候选自验证管线 |
| 1M 长上下文检索 | MRCR 1M（MMR）与 CorpusQA 1M（ACC）；8-needle 分长度曲线（8k→1024k） | Claude Opus-4.6-Max / Gemini-3.1-Pro-High | MRCR 1M：V4-Pro-Max **83.5%**（Opus 92.9%，Gemini 76.3%）、Flash-Max **78.7%**；CorpusQA 1M：Pro-Max **62.0%**（Opus 71.7%，Gemini 53.8%）。8-needle：Pro-Max 在 8k–128k 稳在 **0.85–0.94**，此后跌至 256k **0.82**、512k **0.66**、1024k **0.59**（Flash：0.87→0.76→0.60→**0.49**） | Table 6–7 (p. 38–39), Fig. 9 (p. 40) | GPT-5.4 因大量 API 失败未测；MRCR 为合成检索题，仍显示 >128K 显著衰减 |
| 标准化 Agent 基准 | 内部代码框架（Bash+file-edit, ≤500 步, 512K 窗）；搜索框架（websearch+Python, BrowseComp 用 discard-all） | Opus-4.6 / GPT-5.4 / Gemini-3.1-Pro / K2.6 / GLM-5.1 | V4-Pro-Max：Terminal Bench 2.0 **67.9%**（Verified 子集约 **72.0%**，vs GPT-5.4 75.1%）、SWE Verified **80.6%**、SWE Pro **55.4%**（逊 K2.6 58.6%）、SWE Multilingual **76.2%**、BrowseComp **83.4%**、**HLE w/ tools 48.2%（表内 6 模型最低）**、MCPAtlas **73.6%**、Toolathlon **51.8%**、GDPval-AA **1554 Elo** | Table 6–7 (p. 38–39), §5.3.1 (p. 37) | 原生 Terminal-Bench 2.0 存在环境问题（作者致谢 GLM-5.1 指出）；外部模型在 SWE/TB 上的框架口径未完全等同内部 Bash+edit 极简架 |
| 推理强度消融（Flash vs Pro） | Non-Think（8K） vs High（128K） vs Max（384K） | 同模型低档位 | V4-Pro 升档：HLE `7.7→34.5→37.7`，TB 2.0 `59.1→63.3→67.9`，BrowseComp（High→Max）`80.4→83.4`，SimpleQA `45.0→46.2→57.9`；**例外**：MCPAtlas Pro `High 74.2 > Max 73.6` | Table 7 (p. 39), Fig. 10 (p. 41) | 提升伴随总 Token 大幅拉升（Fig. 10 中 HLE 从 ~20k 升至 ~60–80k），简单任务开 Max 易过度思考 |
| 中文实用 / 创意写作 | 人工成对评测：实用写作 N=3,170；创意写作 N=2,837（双维度）；高难多轮约束 N=196 | 实用/创意对 Gemini-3.1-Pro；高难对 Claude Opus 4.5 | 实用写作：DS **62.65%**（1986）vs Gem **34.10%**（1081），平 3.25%；创意指令遵循：**60.03%** vs 39.44%；创意文笔：**77.48%** vs 22.35%。**高难/多轮反例**：DS **45.9%**（90）vs Opus 4.5 **52.0%**（102），平 2.0%（复杂指令 46.9% vs 53.1%；多轮 45.6% vs 51.7%） | §5.4.1 (p. 41), Table 12–14 (p. 57–58) | 内部评测集，盲评协议未公开全部打分细则与裁判一致性 Kappa |
| Agentic Search vs RAG（同模型） | V4-Pro 成对盲评，N=869（4 类难度×主客观）；成本取均值 | V4-Pro Retrieval Augmented Search（单次检索） | 胜负平 **536 / 159 / 174**（胜率 **61.7% / 18.3% / 20.0%**）；最难「Hard 主观问答」(N=184) **68.5% vs 14.7%**。成本均值：Agentic **16.2 次并行工具调用 / 13,649 prefill / 1,526 output** vs RAG `— / 10,453 / 1,308`（prefill +30.6%，output +16.7%） | §5.4.2 (p. 42), Table 9–10 (p. 55) | **仅测偏好胜率，非绝对事实准确率**；并行工具调用带来第三方搜索/抓取 API 费用与尾延迟未计入 Token 均值 |
| RAG 搜索代际对比 | V4-Pro vs V3.2，N=956（客观 289 + 主观 667） | DeepSeek-V3.2 | 总计 V4 胜 **269（28.1%）** / V3.2 胜 **99（10.4%）** / 平 **588（61.5%）**。强项：单值查找 `37.9% vs 10.5%`、攻略计划 `34.8% vs 12.0%`；胶着项：对比 `29.2% vs 20.8%`、推荐 `27.4% vs 20.0%` | §5.4.2 (p. 42), Table 11 (p. 55) | 仅覆盖 Non-think RAG 路径，未测 V4 vs V3.2 的 Agentic Search 代际差 |
| 中文白领办公任务 | 30 个高难任务，横跨 13 行业（Bash + web search），人工盲评四维 | Claude Opus-4.6-Max | 总胜/平/负 **53.0% / 10.0% / 37.0%**（不败率 63%）；分维均分（V4 vs Opus）：完成度 **98.32 vs 96.68**、内容质量 **83.32 vs 78.00**、排版美观 **76.68 vs 72.68**、**指令遵循 87.76 vs 88.88**、总分 86.52 vs 84.06 | §5.4.3 (p. 42–43), Fig. 11–12 (p. 43) | 样本仅 N=30；原文明确承认其在**精确格式约束、长文精简摘要、PPT 视觉美观度**仍有短板 |
| 内部研发 Coding 基准 & 调研 | 从 50+ 工程师 ~200 题中严选 **30 题**（PyTorch/CUDA/Rust/C++）；工程师主观调研 **N=85** | Haiku 4.5 / Sonnet 4.5 / Opus 4.5 / Opus 4.6 Thinking | 通过率：Haiku **13%**、Sonnet 4.5 **47%**、**V4-Pro-Max 67%**、Opus 4.5 **70%**、Opus 4.5 Thinking **73%**、Opus 4.6 Thinking **80%**。调研：52% 可作默认主力、39% 倾向可以、**<9% 否定** | §5.4.4 (p. 44), Table 8 (p. 44) | 内部代码库与自有员工评测，存在熟手偏差；且 V4-Pro-Max 仍低于 Opus 4.6 Thinking 13 个百分点；受访者反馈「小错误、误解模糊提示、偶发过度思考」 |

### 3.2 原文图表与本地资产索引

本地无独立拆图附件（`assets_count: 0`），全部图表内嵌于 [ds-15-v4.pdf](../../../raw/deepseek/papers/ds-15-v4.pdf)：

| 图 / 表号 | PDF 页码 | 回答的核心问题 |
|---|---|---|
| Figure 1 | p. 1 | 总览图：左为 V4-Pro-Max 与闭源旗舰 7 项核心指标对比，右为 0→1024K 下 V4-Pro/Flash 相对 V3.2 的 FLOPs 与 KV Cache 下降曲线 |
| Figure 2 | p. 6 | DeepSeek-V4 全局模块图（mHC、CSA/HCA 交替、DeepSeekMoE、MTP） |
| Figure 3 / 4 | p. 9 / p. 11 | CSA（重叠压缩 + Indexer top-k + SWA）与 HCA（重度非重叠压缩 + SWA）核心数据流 |
| Figure 5 | p. 15 | MoE EP 重叠演进对比（Naive / Comet 1.42× / 本文 Wave 融合 1.92×） |
| Figure 6 | p. 22 | 异构 KV Cache 内存布局（State Cache + 按 `lcm(m,m')` 对齐的 Classical KV Cache） |
| Figure 7 | p. 31 | 交错思考管理图：(a) 工具场景跨用户轮保留 `<think>`，(b) 普通对话新用户轮丢弃 `<think>` |
| Figure 8 | p. 40 | 形式化数学推理：Putnam-200 Pass@8 与 Putnam-2025（120/120） |
| Figure 9 | p. 40 | MRCR 8-needle 从 8k 到 1024k 的衰减曲线（揭示 128K 之后的拐点） |
| Figure 10 | p. 41 | HLE 与 Terminal Bench 2.0 上按推理档位（None/High/Max）的「总 Token – 得分」帕累托图 |
| Figure 11 / 12 | p. 43 | 30 个中文白领任务上 V4-Pro-Max 对 Opus-4.6-Max 的胜负平与四维得分 |
| Figure 13–15 | p. 43, p. 56 | 联合营销方案、纳斯达克定投策略对比、2020–2025 诺贝尔科学奖分析 PDF 输出案例 |
| Table 1 | p. 28 | Base 模型跨 24 项基准对比（V3.2-Base vs V4-Flash-Base vs V4-Pro-Base） |
| Table 2 / 3 | p. 29 | 三档推理模式定义表与 Think Max 系统提示词原文 |
| Table 4 / 5 | p. 30 / p. 32 | `<|DSML|>` XML 工具调用 Schema 全文与 6 组 Quick Instruction 特殊 Token 格式 |
| Table 6 / 7 | p. 38 / p. 39 | 主评测大表（6 模型）与 V4 内部尺寸×思考档位消融表（Flash/Pro × 3 档） |
| Table 8 | p. 44 | 内部 R&D 30 题代码 Agent 基准对比（Haiku/Sonnet/V4-Pro/Opus 4.5/4.6） |
| Table 9 / 10 / 11 | p. 55 | 附录 B：Agentic vs RAG 胜率（N=869）、Token 成本均值、V4 vs V3.2 RAG 搜索（N=956） |
| Table 12 / 13 / 14 | p. 57–58 | 附录 B：中文实用写作（N=3,170）、创意写作（N=2,837）、高难复杂指令与多轮写作（N=196） |

### 3.3 重要外部链接与延伸资源

原文正文与脚注（及关键参考文献）直接引用的代表性外部资源（不含重复泛用 DOI）：

| 资源 / 类别 | URL | 在原文中的作用 |
|---|---|---|
| 模型权重集合 | <https://huggingface.co/collections/deepseek-ai/deepseek-v4> | 摘要（p. 1）披露的 V4 开源权重入口 |
| 混合注意力参考实现 | <https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro/tree/main/inference> | §2.3 脚注 1（p. 9）：消除 CSA/HCA 公式细节歧义的开源推理代码 |
| DeepGEMM 与相关 PR | <https://github.com/deepseek-ai/DeepGEMM> / <https://github.com/deepseek-ai/DeepGEMM/pull/304> | §3.2 脚注 2（p. 16）与 §3.3（p. 18）：替代 cuBLAS 实现批不变 GEMM |
| 3FS 分布式文件系统 | <https://github.com/deepseek-ai/3FS> | §5.2.5（p. 35）：支撑 DSec EROFS / overlaybd 分层按需镜像加载 |
| On-Policy Distillation 博客 | <https://thinkingmachines.ai/blog/on-policy-distillation> | §1, §5.1.2 引用的 OPD 方法论参考（Lu & Lab, 2025） |
| NVIDIA Wave Quant / DSM 文档 | <https://docs.nvidia.com/deeplearning/performance/dl-performance-matrix-multiplication/index.html#wave-quant> 等 | §3.3 脚注 3–4（p. 18）：说明批不变解码双内核优化背景 |
| 外部基准数据与榜单 | <https://huggingface.co/datasets/openai/mrcr> / <https://artificialanalysis.ai/methodology/intelligence-benchmarking#gdpval-aa> / <https://huggingface.co/datasets/openai/MMMLU> | §5.3.1 长上下文与职业任务评测口径来源 |
| 竞品参考 | <https://github.com/MiniMax-AI/MiniMax-M2> | §1 引言对比的同期开源长程模型 |

---

## 4. 产品与 UX 视角提炼

1. **思考档位成为一等公民的交互控件**：V4 不再只有「思考/不思考」二元开关，而是把 `Non-think` / `Think High` / `Think Max` 固化为面向不同风险与延迟预算的三档模式（Table 2, p. 29）。产品端可以把「日常快答（Non-think + RAG）」「复杂规划（High + Agentic Search）」「极限攻坚（Max + 专用系统指令）」映射为显式选择器——同时必须警示用户：**高档位并非处处更优**（如 MCPAtlas 上 Pro-High `74.2% > Max 73.6%`，内部工程师也吐槽「偶发过度思考」与「对模糊提示误解」）。
2. **「看不见的感知速度」靠 KV 复用路由压下去**：Quick Instruction（Table 5, p. 32）提示了一条极佳的产品体验路径——搜索触发判定、查询词改写、权威度与领域识别、URL 抓取决策、首轮标题生成都不必先串行等一个小分类模型重新 prefill；直接在用户前缀末尾并行挂特殊 Token，既降 TTFT，又减少多套小模型与主模型判断口径打架的割裂感。
3. **搜索体验的默认分层策略**：DeepSeek Web/App 在 `Non-think` 走单次 RAG，在 `Thinking` 走多步并行 `Agentic Search`（§5.4.2, p. 42）。Table 9–10 用真实产品数据说明：最值得付出额外 30% prefill 与 16.7% output 成本的不是简单单值查询，而是**主观、开放、困难的综合问题**（Hard Subjective Q&A 胜率 `68.5% vs 14.7%`）。反过来，对**对比/推荐**类问题，V4 对 V3.2 的领先幅度最小（Table 11），产品上更应辅以结构化对比维度或引用核验。
4. **工具型会话与聊天型会话需要不同的「记忆承诺」**：报告将 Interleaved Thinking 一分为二——工具会话跨用户轮保留全部推理，普通聊天新用户轮丢弃推理（Figure 7, p. 31）。这对产品设计师的启发是：**用户追问「再补一个检查」时，如果界面底层把工具结果塞在用户消息里发送，用户以为系统记得上次为什么排除某个方案，实际上模型已被清空推理从头猜**。
5. **从真实办公反馈看「最后 1 公里」短板**：中文白领盲评（N=30, p. 42–43）中 V4 完成度（98.32）和内容深度（83.32）领先 Opus-4.6，但**指令遵循（87.76 vs 88.88）略逊，长文精炼摘要与 PPT 视觉美观度仍弱**；Table 14（N=196）高难多轮约束写作同样 `45.9% vs 52.0%` 落后 Opus 4.5。产品上若主打报告/PPT 交付，需要外置模板约束、字数/格式后校验与可编辑视图，而不是把全部期望压在单轮生成里。

---

## 5. 工程与生产落地提炼

1. **工具调用协议：把「转义错误」扼杀在格式层**：`<|DSML|tool_calls>` 用 XML 标签包裹参数并显式标 `string="true|false"`（Table 4, p. 30），把多行代码、引号、反斜杠等高频 JSON 转义灾难隔离在结构外。工程接入 V4 或设计自有协议时，要确保解析器与模型训练态严格一致，且在 `thinking_mode` 开启时强约束先闭合 `</think>` 再输出工具块。
2. **宿主框架必须区分「真工具通道」与「模拟工具消息」**：§5.1.1（p. 31–32）明确点名了类似 **Terminus** 这样把工具输出伪装成 `user` 消息的框架会错过工具上下文路径、丧失跨用户轮思考持久化。自研 Agent Harness 时，应优先走原生工具角色/Schema，否则应显式评测 Non-think 还是 Think 模式更划算。
3. **百万上下文服务端的 KV 账本怎么算**：
   - 不要只看压缩率，要按 **State Cache（定长池）+ Classical KV Cache（`lcm(m,m')` 块对齐）** 分治（§3.5.1, p. 22–23）。
   - SWA 未压缩 KV 是 CSA+HCA 压缩 KV 的约 **8 倍**（§3.5.2, p. 23），SSD 存储成本与写放大是隐形杀手。建议在 **Periodic Checkpointing（按步长 `p` 落盘快照）** 与 **Zero SWA Caching（重算末尾 `n_win · L` Token）** 之间做在线压测选型，而不是默认 Full Caching。
   - **长上下文并非无损**：MRCR 8-needle 曲线在 128K 后明显下滑（Pro-Max `0.92 → 0.59`，Flash `0.87 → 0.49`），且搜索代理 BrowseComp **依然沿用清空旧工具历史的 `discard-all` 策略**（§5.3.1, p. 37）！工程上拥有 1M 窗口 ≠ 应该把所有噪声无脑塞满 1M。
4. **可抢占训练/执行的两条防污染铁律**：
   - **防长度偏差**：RL/长生成遇抢占严禁从头重采样，必须用 **Token 级 WAL + KV 快照**（§5.2.3, p. 34–35）。
   - **防非幂等重执行**：Agent 沙盒遇抢占或断连恢复时，靠 **DSec 全局有序轨迹日志快进回放已完成命令**（§5.2.5, p. 36），既加速又杜绝重复写文件/重复发请求。
5. **用确定性与分层沙盒降低排障成本**：批不变 + 确定性算子（§3.3, p. 18–19）让「训练看到的数值」与「线上服务看到的数值」比特级对齐，把排查偶发退化/loss spike 从玄学变成可复现调试；`libdsec` 将无状态函数、容器（EROFS）、microVM（Firecracker+overlaybd）、fullVM（QEMU）收束到同一接口，按任务风险与启动延迟动态切底座，无需为不同沙盒重写两套工具链。
6. **Agent 评测要警惕「环境噪声」与「成本漏记」**：报告坦承原始 Terminal-Bench 2.0 存在环境问题（Verified 子集使 V4-Pro 从 67.9% 升至约 72.0%，§5.3.1 p. 37）；而 Table 10 仅列 Mean Token，实际生产需同时把并行工具调用的第三方 API 账单、尾延迟和失败重试摊进单次成功交付成本。

---

## 6. 原文局限、隐含前提与未决问题

1. **预览版架构复杂度高、尚未做极简蒸馏（作者自述，§6, p. 44）**：为降风险保留了大量初步验证有效的组件与技巧（Hash 路由 + 序列均衡损失 + mHC + CSA/HCA 双压缩 + 部分 RoPE + SWA + Sink 等），整体设计偏复杂，未来需做更 principled 的精简消融。
2. **训练稳定性机制缺乏理论解释（作者自述，§4.2.3 p. 26；§6 p. 44）**：Anticipatory Routing 与 SwiGLU Clamping 经验有效，但深层机理仍属开放问题；报告亦未披露具体出现过多少次 loss spike 或回滚耗时占比。
3. **1M 窗口下的「可用检索」衰减显著**：MRCR 8-needle 超过 128K 后显著掉点（1024K 时 Pro-Max 0.59、Flash 0.49，Figure 9 p. 40），且代码/搜索 Agent 评测上限实际设为 **512K**（而非 1M），知识/推理 Max 模式设为 **384K**——报告尚未给出真正打满 1M 上下文的端到端 Agent 长任务量化基准。
4. **核心能力与闭源旗舰仍有明确落差**：
   - `HLE w/ tools` 上 V4-Pro-Max 仅 **48.2%**，在 Table 6 全部 6 个模型中垫底（K2.6 54.0%、Opus-4.6 53.1%、GPT-5.4 52.0%、Gemini-3.1-Pro 51.6%、GLM-5.1 50.4%）；
   - `SWE Pro`（55.4%）略逊 K2.6（58.6%）、GLM-5.1（58.4%）、GPT-5.4（57.7%）、Opus-4.6（57.3%）；
   - 内部 R&D 代码 30 题（67%）落后 Opus 4.6 Thinking（80%）达 13 个百分点；
   - 高难复杂指令与多轮写作（Table 14）负于 Opus 4.5（45.9% vs 52.0%）。
5. **关键工程主张缺少公开独立消融表**：如 `<|DSML|>` XML 协议究竟把工具调用错误率压低了多少个百分点、Interleaved Thinking 跨用户轮保留在长任务上具体省了多少 Token/涨了多少分、Quick Instruction 实际降了多少 ms 的 TTFT、以及 SWA 三档落盘策略在不同命中率下的实测 SSD 吞吐与重算延迟，报告均只给机制描述或定性结论，未单列对照表。
6. **模态与评测口径限制**：V4 预览版尚为**纯文本模型**（多模态仍在研发中，§6 p. 45）；部分竞品（K2.6、GLM-5.1、GPT-5.4）因 API 繁忙或失败留空；白领与 R&D 内部集样本量均仅 **N=30**，且内部工程师调研（N=85）存在组织归属偏差；硬件方面 FP4×FP8 的 1/3 理论提速依赖未来硬件兑现。

---

## 7. 对照现有「一全两精」的覆盖度核查

> 核查依据：实际读取 [01-全景全书.md](../../../docs/01-全景全书.md) 第 265–315、725–770、1035–1085、1120–1151 行，[02-产品精要.md](../../../docs/02-产品精要.md) 第 190–250 行（`#sec-4-4`），[03-工程精要.md](../../../docs/03-工程精要.md) 第 135–185 行（`#sec-2-4`）。

### 7.1 现有三书已覆盖要点

- **`01-全景全书`**：
  - [§2.4（L288）](../../../docs/01-全景全书.md#sec-2-4)：准确对比了 V3.2（工具回包留推理、新用户消息清推理）与 V4（工具模式允许跨用户轮保留推理，标注 `DS-15 §5.1.1`），并点出 V4 在 BrowseComp 仍沿用清空旧工具历史策略。
  - [§6.4（L745）](../../../docs/01-全景全书.md#sec-6-4) 与 [§10.1（L1058）](../../../docs/01-全景全书.md#sec-10-1)：准确录入 Table 9 的 Agentic Search vs RAG 配对实验（869 组、胜 536 / 负 159 / 平 174、61.7% 配对胜率），并正确给出「不能回答绝对准确率和每次有效交付成本」的方法论警示。
  - §10.2（L1145）正确将 `DS-15` 归档为「跨轮推理、搜索胜率与内部评测（第 2、6 章）」。
- **`03-工程精要`**：
  - [§2.4（L157）](../../../docs/03-工程精要.md#sec-2-4)：用一句准确提及「DS-15 §5.1.1 则记录了 V4 在工具模式下跨用户轮保留推理的做法」。
- **`02-产品精要`**：索引映射标注为 `≈4.4`，但正文 [§4.4（L211–224）](../../../docs/02-产品精要.md#sec-4-4) 中**实际未引用 DS-15**。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · 建议章节：`§2.4`（及 `§2.3`/效率段）**：
   - **引用定位微偏与关键前提缺失**：L288 紧跟 `DS-15 §5.1.1` 写 BrowseComp 策略，但 BrowseComp `discard-all` 实际出自 **`§5.3.1`（p. 37）**；更重要的是遗漏了 **§5.1.1（p. 31–32）关于「以用户消息模拟工具的框架（如 Terminus）无法触发工具路径、建议退回 Non-think」** 的关键工程前提。
   - **缺失百万上下文基础设施视角**：未收录 **CSA+HCA（1M 下 27% FLOPs / 10% KV）、异构 KV（State Cache + `lcm(m,m')` 块）、SWA 占压缩 KV 约 8 倍及三档 SSD 落盘策略（§3.5.2）**，以及 **Quick Instruction 零额外 prefill 的 KV 复用机制（Table 5, §5.1.1）**。
   - **缺失 128K 衰减证据**：§2.4 谈长窗口治理时未引用 **Figure 9（MRCR 8-needle 128K→1024K 掉点曲线）** 作为「窗口大 ≠ 噪声无害」的量化锚点。
2. **`01-全景全书` · 建议章节：`§6.4` 与 `§10.1`**：
   - **补强成本口径**：L745 指出「不知道每次有效交付成本」，但其实原文 **附录 B Table 10（p. 55）给出了 Agentic Search vs RAG 的平均 Token 与工具调用开销**（16.2 并行工具调用 / 13,649 prefill / 1,526 output vs 10,453 / 1,308），值得补入表注（同时注明第三方搜索 API 费用与尾延迟仍未知）。
   - **补强评测噪声、负例与可复现底座**：未收录 **Terminal-Bench 2.0 原始（67.9%）vs Verified（~72.0%）环境问题（§5.3.1）**、**HLE w/ tools 垫底（48.2%）与 Table 14 高难多轮负于 Opus 4.5（45.9% vs 52.0%）**、**R&D 内部 30 题（67%）与 N=85 调研**、**Token 级 WAL 防长度偏差（§5.2.3）**、**DSec 轨迹快进防非幂等重执行（§5.2.5）** 及 **批不变确定性算子（§3.3）**。
3. **`02-产品精要` · 建议章节：`§4.4`（及第二/五章交互与证据章节）**：
   - **零正文落地，整块缺失**：完全未写入 V4 的三档推理强度体验设计（`Non-think / Think High / Think Max`）、Quick Instruction 无感路由对 perceived TTFT 的价值、Web/App 端「非思考=RAG / 思考=Agentic Search」的产品分流与 Table 11 弱项（对比/推荐）、以及中文白领（N=30）与研发调研（N=85）揭示的典型 UX 摩擦（小错误、误解模糊提示、偶发过度思考、长文压缩偏弱、格式约束漏遵循）。
4. **`03-工程精要` · 建议章节：`§2.4`（及 `§3.1` ACI、`§2.3` 缓存排查、`§5.x` 沙盒/恢复）**：
   - **`§2.4` 仅半句提及**：遗漏了 **Terminus 模拟工具消息踩坑警示（§5.1.1）**、**Quick Instruction 特殊 Token 复用 KV（Table 5）**、**SWA 三档 SSD 落盘权衡与 8× 体积比（§3.5.2）**、**`<|DSML|>` XML 工具协议（Table 4）降低转义失败的实操模式**、**Token 级 WAL 杜绝抢占长度偏差（§5.2.3）**、**DSec 轨迹日志快进防非幂等重放（§5.2.5）**，以及 **MXFP4 QAT + Indexer BF16（2× top-k / 99.7% 召回）**。

---

## 8. 互动学习素材雏形

### 反例场景：「把 1M 窗口当万能桶，顺手用 User 消息模拟工具结果」

某团队把内部代码诊断 Agent 迁到 DeepSeek-V4-Pro，想吃满两项红利：一是把 500K 历史日志与旧工具回包全部塞进上下文「一字不删」，二是为了复用老框架适配器，把每步 Bash 执行结果拼接成 `[TOOL OUTPUT]: ...` 以 `user` 角色发回模型。上线一周后发现三个怪象：① 长任务越到后面越容易漏掉早期关键异常行；② 每次用户追问「再看下刚才另一个进程」，模型都重新推演一遍排查方案；③ 偶发因为多行日志含引号触发 JSON 参数解析错误。

**诊断**：① MRCR 8-needle（Figure 9, p. 40）表明即便在 V4-Pro 上，超过 128K 后检索准确率也从 ~0.92 跌至 0.66（512K）/ 0.59（1M），原报告自己在 BrowseComp 上仍保留 `discard-all`；② 伪装成 `user` 角色的工具回包无法命中 §5.1.1 的原生工具路径，退化为普通对话模式，每来新用户消息就清空历史 `<think>`；③ 未采用 Table 4 的 `<|DSML|>` XML + `string="true|false"` 协议而硬用 JSON 传多行文本，放大转义故障。

### 证据判断题

> **题干**：根据 DS-15（Table 9–10 与 §5.4.2），可以得出结论：「DeepSeek-V4-Pro 的 Agentic Search 在客观事实准确率上比普通 RAG 提高 43.4 个百分点（61.7% vs 18.3%），且总体在线服务成本仅比 RAG 高约 30%。」这句话是否正确？为什么？

**参考答案：错误（混淆了三层统计口径）。**
1. **指标混淆**：61.7%（536/869）与 18.3%（159/869）是成对盲评的**相对胜率（另有 20.0% 平局）**，不是绝对事实准确率，更不能把「胜率差 43.4 个百分点」读作「准确率提升 43.4 个百分点」。
2. **成本漏项**：Table 10 的均值 prefill（13,649 vs 10,453，+30.6%）与 output（1,526 vs 1,308，+16.7%）**仅是 Token 账单均值**；Agentic Search 平均执行 **16.2 次并行工具调用**，第三方搜索/网页抓取 API 费用、沙盒/网络开销、尾延迟与失败重试成本均未计入「总体在线服务成本」。
3. **适用范围**：Table 9 的分母 N=869 是 DeepSeek 内部构造的主客观问答集，其中收益最大的是 Hard 主观问答（68.5% vs 14.7%），不能无条件外推到全部线上流量或需要精确单值校验的企业 RAG 场景。

### 可动手小练习（15 分钟）

在任意现有 Agent 项目里，执行一次 **「DS-15 三项协议体检」**：
1. **查角色通道**：打开实际发往 LLM API 的序列化请求 JSON，确认工具回包使用的是原生 `tool` 角色（而非拼接进 `user` 消息）；同时记录新用户消息到达后，上一轮 `<think>` / 推理块是否仍被完整保留。
2. **查转义脆弱点**：抽取近 50 条真实工具调用日志，统计含多行文本、引号或 Shell 变量的调用失败率；选出 1 个最易转义报错的工具，对照 Table 4 改写一版 XML Schema 原型比较解析稳定性。
3. **查重算与重放风险**：标出长链路中 2 个**非幂等**工具（如发通知、写生产表）与 1 段最耗 prefill 的重复系统前缀，写出「若推理在中途被抢占重启，如何借助轨迹日志跳过已完成命令而不重复执行」的伪代码检查点。

---

## 9. 2026-12 终局回望校准

> 校准基准：`2026-12-21` ｜ 漂移分级：`T1-高漂移/早期奠基或被显式修正` ｜ 档案日期 `2026-04-27`（PDF 首页印记 `arXiv:2606.19348v1 [cs.CL] 26 Apr 2026`，编号前缀与印记月份错位，引用须并标）。

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

把 2026 年 4 月的 DeepSeek-V4 预览版报告放回年底全库（`E4` 晚期收口）审视，它作为 **DeepSeek 百万上下文与 Agent 工程化的奠基文献**，有四条核心判断经受住了 `DS-17`、`DS-18`、`DS-04`、`DS-19` 与跨厂演进的反复验证：

1. **「长窗口≠全量无损」**：MRCR 8-needle 曲线（128K→1024K 掉点至 `0.59/0.49`）与 BrowseComp 沿用 `discard-all` 证明 1M 只是容量而非免清理金牌；按可重查性主动剪枝、摘要或卸载仍更稳更省。
2. **原生 `tool` 角色决定思考保留**：相比 `DS-14`（遇新 `user` 清空 `<think>`），`DS-15` 在工具会话下跨用户轮永久保留完整推理轨迹，并点明伪装 `user` 传工具结果（如 Terminus）会静默摧毁推理连续性，该契约已延续至 `DS-19`。
3. **长前缀 KV 复用与按寿命分层**：报告揭示未压缩 SWA KV 约占压缩 KV 的 `8×`，并用 State Cache + 块对齐 Classical KV 拆治存储池；`DS-17` 虽改换介质，但长尾/短命分层与 `Quick Instruction` KV 复用思路不变。
4. **结构化协议与评测口径透明化**：`<|DSML|>` XML 显式类型减少多行转义错；坦承 `Terminal-Bench 2.0` 环境问题（`67.9%` vs Verified `~72.0%`）与内部盲评短板，奠定了后续锁脚手架版本与无网子集注记文化。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

`DS-15` 属于典型的 **T1 高漂移奠基文献**：其多条“预览版妥协设计”与性能短板在 2026 年下半年被同厂三篇后续工作（`DS-17` / `DS-18` / `DS-04`）显式推翻、替代或修正：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **SWA 三档 SSD 落盘策略（Full / Periodic / Zero）** | 依赖 V4 双压缩（CSA+HCA）异构 KV，认为靠周期落盘或 `Zero SWA` 重算 `L·n_win` Token 可折中 SSD 容量 | **已替代**：`V4.1-Flash` 改用 **CED（`8B/16B`）+ CSA2 跨层复用 + FP4 主 KV**（Global KV 降至 `890 B/tok`），把分钟级复用的 SWA 彻底迁出 SSD 放入**每机 `10%` Host DRAM 池**，未命中时用 `n_win=128` **Bounded Replay** 近似恢复——以轻微命中位置非确定性换取持久 KV 压至约 `1/8` | [DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) |
| **RL 训练抢占靠 Pod 内共居 Loop + `command-log replay`** | 假设训练 Loop 与模型服务共居可抢占 GPU Pod，抢占后必须靠重放命令日志避免非幂等副作用 | **已废除**：`V4.1` 起 DSec 将 **`Worker Container + Agent Sandbox` 整体移出 GPU 池**作为单一事实源，配主动 `Pause/Resume`（容器 swap 回收 / MicroVM 快照后杀进程），彻底免除 RL 侧脆弱的 `command-log replay` | [DS-18](../deepseek/DS-18-paper-dsec.md) |
| **三档固定思考模式（`Non-think / High / Max`）与“档位越高越强”直觉** | 报告虽见 MCPAtlas 局部倒挂（Pro-High `74.2% > Max 73.6%`），仍主要按离散模式切换呈现 | **已修正与细化**：引入标量可控力度 `b∈[1,100]`（`low=50 / high=75 / max=100`），证实 `60–80` 档收益高度前载、冲 `100` 轨迹暴增 `1.6–1.8×`；且编码脚手架 Pass@1 对 effort **显著非单调**（`1214` 的 DeepSWE v1.1 上 `High ~83.2% > Max ~82.9%`） | [DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md)、[DS-04](../deepseek/DS-04-deepseek-v4.1-flash-1214.md) |
| **预览版纯文本模态 + 复杂组合架构** | 2026-04 预览版尚为纯文本，为降风险堆叠 Hash 路由、双压缩、多 kernel mHC 等组合技巧 | **已迭代（待持续精简）**：`V4.1-Flash` 升级原生多模态（DeepSeek-ViT + 模态解耦均衡）、`Single-Pass mHC` 与纯 CSA2；但新增 Engram 与 DSpark，系统总复杂度仍高，需按代际重测稳定性 | [DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) |
| **HLE w/ tools 垫底（`48.2%`）与串行工具长尾耗时** | 单纯拉长 1M 窗口与 `Max` 推理预算，未充分引入并行工具调用与异构联合训练 | **部分修正**：`1214` 通过并行工具调用显著前推时间—解决率帕累托（`DeepSWE v1.1` 上 `Low ~0.24h` 追平 `1017 Max ~0.79h`），并在终端/GUI 跃升；但**高难科研（TB Science 0.1 `46.5` vs GPT 6.2 Sol `67.1`）与研究级数学仍落后闭源顶尖模型** | [DS-04](../deepseek/DS-04-deepseek-v4.1-flash-1214.md) |
| **批不变与确定性算子保证比特级对齐** | `DS-15` 主张推理与训练严格比特级可复现以利排障 | **边界收窄**：在生产 KV 分层引入 `SWA Bounded Replay` 后，未缓存后缀 KV 数值随**缓存命中位置**轻微漂移（数学不等价），严格确定性调试需显式关闭近似重放 | [DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目 | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [OAI-01 拆解 Codex 的 Agent 循环](../openai/OAI-01-unrolling-codex-agent-loop.md) | OpenAI · `2026-01-23` | **分歧（推理跨轮续接）**：OpenAI 为无状态与 ZDR 坚持客户端全量重传 `input`，用不透明 `encrypted_content` 续接推理与压缩；DeepSeek `DS-15` 选择明文 `<think>` 跨用户轮持久化（但仅限原生 `tool` 通道） | 合规要求 ZDR/闭源托管时走不透明压缩契约；自托管开源权重且需要可审计推理链时用原生 `tool` 角色留明文思考 |
| [OAI-08 提示词缓存进阶](../openai/OAI-08-prompt-caching-201.md) | OpenAI · `2026-03-25` | **互补（缓存分层视角）**：`OAI-08` 从 API 开发者视角剖析精确前缀匹配、1,024 门槛与路由亲和性；`DS-15` 下探到模型与推理栈内部（State Cache + Classical KV + Quick Instruction KV 复用） | 应用层先严守工具顺序与稳定前缀；仅在自建推理集群时才需权衡 SWA DRAM/SSD 落盘与重算比 |
| [Anth-06 Claude 的高级工具调用](../anthropic/Anth-06-advanced-tool-use.md) | Anthropic · `2025-11-24` | **共识+分歧（工具接口减错）**：双方均致力于解决工具膨胀与中间噪声——`DS-15` 靠 `<|DSML|>` XML 协议压格式转义错；Anthropic 靠 Tool Search 按需加载与 PTC 代码编排过滤中间结果 | 多行代码/引号密集参数优先约束结构化/XML 转义；工具数超几十或中间数据庞大时优先叠 PTC 或按需检索 |
| [Anth-11 托管 Agent 如何扩展与恢复](../anthropic/Anth-11-managed-agents.md) | Anthropic · `2026-04-08` | **强共识（状态与执行解耦）**：与 `DS-15` 同月发表，`Anth-11` 将 Session / Harness / Sandbox 三元解耦以告别“宠物容器”；印证了 `DS-15` 旧版 GPU 内共居 Loop 必遭 `DS-18` 重构 | 无论训练 RL 还是线上托管，都应把会话真相源与可崩溃沙盒移出易抢占算力池，杜绝手工日志重放债 |
| [Goog-06 Agent Compute Engine 的算力设计](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) | Google Cloud · `2026-10-23` | **共识+补位（沙盒高密度休眠）**：`DS-15` 仅概览 `libdsec` 四底座与轨迹快进；`Goog-06` 与 `DS-18` 同属下半年工业级收敛——零凭据 microVM + 空闲检测挂起恢复 + DAX/CoW 内存去重 | 低 CPU 占用的长程等待型 Agent 不要常驻独占 VM，应把“空闲快照休眠 + 透明唤醒”作为基础设施默认项 |

> 完整厂内演进脉络见 [DeepSeek 体系纵深报告](../../vendors/04-DeepSeek-体系纵深与全栈演进.md)；跨厂横向对比见 [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**升级后三书精确落位**：
- `01-全景全书`：[§2.4 长窗口与跨轮思考](../../../docs/01-全景全书.md#sec-2-4) · [§6.4 搜索胜率与评测对照](../../../docs/01-全景全书.md#sec-6-4)
- `02-产品精要`：[≈4.4 跨轮保留](../../../docs/02-产品精要.md#sec-4-4)
- `03-工程精要`：[§2.4 跨轮推理与协议陷阱](../../../docs/03-工程精要.md#sec-2-4)

**逐条解答 Pass-1 遗留的 4 个待跨篇复核问题**：

1. **V4 → V4.1 Flash（`DS-15` vs `DS-17`/`DS-04`）哪些已修正、哪些仍是遗留债？**
   - *已修正*：纯文本限制被原生多模态打破；三档 SSD SWA 落盘被 `10%` DRAM 池 + `n_win=128` Bounded Replay 替代；双压缩与多 kernel mHC 升级为 `CED 8B/16B + CSA2 + Single-Pass mHC`（Global KV `890 B/tok`）；并行工具调用大幅压低了墙钟等待耗时。
   - *遗留债*：高难科研与专家级推理仍落后闭源前沿（如 `DS-17` TB 4.0 `31.2` vs Opus-5 `51.8`，`DS-04` TB Science 0.1 `46.5` vs GPT 6.2 Sol `67.1`）；`<|DSML|>` 降错率与 Quick Instruction TTFT 独立消融仍未补齐；且 `V4.1` 新叠加了 Engram/DSpark，极简消融仍是长期课题。
2. **DSec 工程细节（`DS-15 §5.2.5` vs `DS-18`）是否存在口径差异？**
   - *核心差异在恢复架构反转*：`DS-15` 的轨迹日志快进实为 `V4.1` 前过渡方案；`DS-18` 起将 `Worker Container + Agent Sandbox` 移出 GPU 池并废除 `command-log replay`。另补齐了生产规模（日均 `~3M`、并发 `~380K`、`>5,000/s` 创建、单机 `≥3,200` 容器/`≥800` microVM）、QEMU 嵌套隔离与 `XFS_IOC_SWAPEXT` 越狱案例。
3. **跨轮保留 `<think>` 与 Harness 上下文压缩如何协同（`DS-15` vs `DS-14` vs `DS-19`）？**
   - `DS-14`（遇 `user` 清空）→ `DS-15`（原生 `tool` 跨 `user` 全留）→ `DS-19`（append-only `SessionEvent` 与 `deriveMessages()` 重建，压缩前先可选剪枝再摘要，以 `shadowedSeqs` 与替换代数前进门控）。手册未列“旧 `<think>` 复活过期指令”的量化负例，但 `DS-17` 证实 `max` 档会拉长编码轨迹 `1.6–1.8×` 且 Pass@1 非单调，仍需与剪枝/摘要配合。
4. **跨厂商对照下，哪些属厂商闭环独有、哪些可沉淀为通用标准？**
   - *厂商独有*：CSA+HCA/CSA2、FP4 主 KV、`Quick Instruction` 复用、`Single-Pass mHC`、DSpark。
   - *通用 Harness 标准*：原生 `tool` 角色、防转义工具协议、热/冷分层缓存与近似重放回归、沙盒与抢占算力池解耦、以及将 Token 账单与外部 API/尾延迟拆算。

**互动学习网站切入模块设计**：
- **模块名**：「`1M` 上下文与 SWA 缓存账本模拟器（Role & Cache Replayer）」
- **用户操作**：用户可在画布中自由切换三组开关：① 工具回包角色（原生 `tool` vs 模拟 `user`）、② 上下文治理（全塞 512K vs 128K 后 `discard-all` / 摘要）、③ 缓存策略（`DS-15` 三档 SSD SWA vs `DS-17` `10%` DRAM + `n_win=128` Bounded Replay），同时拖动推理力度滑块（`b = 50 / 75 / 100`）模拟一次 12 轮代码诊断会话。
- **观察到的认知反转**：① 切到模拟 `user` 瞬间，前轮 `<think>` 整块清零、重算 Token 飙升；② 拖满 512K 时，早期异常行 MRCR 指示灯从 `0.92` 跌向 `0.66`；③ 将 `b` 从 `75` 拉到 `100` 时，费用与延迟柱跳涨而编码通过率微微回落；④ 开启 `Bounded Replay` 后 SSD 骤降至约 `1/8`，右侧弹出「命中位置漂移 → 末尾 KV 非等价」警示灯，直观展现效率与确定性的物理权衡。
