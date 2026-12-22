---
id: "DS-17"
vendor: "DeepSeek"
title_zh: "DeepSeek-V4.1-Flash 技术报告：KV 缓存压缩与多 Agent 实验"
title_en: "DeepSeek-V4.1-Flash: Pushing the Limits of KV Cache Compression"
published_at: "2026-09-17"
era: "E4 (2026.08–2026.12)"
kind: "paper"
domains:
  - "D1-编排与控制流"
  - "D2-循环与上下文工程"
  - "D6-评测与自进化飞轮"
  - "D9-效率与注意力经济学"
official_url: "https://arxiv.org/abs/2609.19969"
raw_path: "raw/deepseek/papers/ds-17-v4.1-flash.pdf"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# DS-17 · DeepSeek-V4.1-Flash 技术报告：KV 缓存压缩与多 Agent 实验

## 来源与元信息卡

| 字段 | 内容 |
| --- | --- |
| 中文标题 | DeepSeek-V4.1-Flash 技术报告：KV 缓存压缩与多 Agent 实验 |
| 英文原题 | DeepSeek-V4.1-Flash: Pushing the Limits of KV Cache Compression |
| 厂商 | DeepSeek（DeepSeek-AI） |
| 发布日期与代际 | `2026-09-17`（PDF 首页印记：`arXiv:2609.19969v1 [cs.CL] 17 Sep 2026`；清单原估算日期为 `2026-11-18`） / `E4 (2026.08–2026.12)` |
| 资料类型 | `paper`（技术报告，共 51 页，含正文 6 节与附录 A–C） |
| 架构域 | `D1-编排与控制流`、`D2-循环与上下文工程`、`D6-评测与自进化飞轮`、`D9-效率与注意力经济学` |
| 官方原文外链 | https://arxiv.org/abs/2609.19969 （模型权重：https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash ） |
| 本地原文链接 | [原文](../../../raw/deepseek/papers/ds-17-v4.1-flash.pdf) |
| 本地附件/图表 | 无本地独立图片附件（正文含 Figure 1–12、Table 1–5、Algorithm 1，以 PDF 页码定位） |
| 现行三书映射 | `01-全景全书`（§1.4、§1.5、§4.1、§6.4、§8.4）；`02-产品精要`（§9.2）；`03-工程精要`（§4.1、§5.3、§7.2） |

---

## 1. 30 秒导读与问题语境

长程 Agent 工作流不断把上下文推向数十万乃至百万 Token，同时高频工具调用又制造大量 Prefill 请求与跨轮前缀复用。在稀疏注意力显著压低长序列计算量之后，DeepSeek 认为真正的部署瓶颈已转向**KV 缓存的持久存储容量与数据搬运带宽**——HBM 限制运行时全局 KV（Global KV），SSD 与主机内存限制持久 KV（Persistent KV），I/O 与互联带宽限制缓存迁移与加载（p.4）。

`DeepSeek-V4.1-Flash` 是一款原生多模态 MoE 模型（552B 骨干参数 + 196B Engram 条件记忆参数，支持 1M 上下文），目标是在**不损失甚至反超前代 `DeepSeek-V4-Flash` 能力**的前提下，把 KV 缓存压缩与输入密集型 Agent 推理成本推到极致（p.1, p.4, p.7）。它的核心方案分为三条主线：

1. **架构、量化与部署协同压 KV 与 Prefill**：以因果编码器-解码器（CED）让 Prefill 仅激活 `8B` 参数（Decode 激活 `16B`），用第二代压缩稀疏注意力（CSA2）做跨层 KV/索引复用并配合分层稀疏索引器（Hierarchical Sparse Indexer），再叠加主 KV 的 FP4 量化感知训练（QAT）与 SWA 有界重放（SWA Bounded Replay），将每 Token 全局 KV 压至 **`890 bytes`**（约为 `DeepSeek-V4-Flash` 的 `1/4`、`DeepSeek-V1` 的 `1/437`），持久 KV 压至 `DeepSeek-V4-Flash` 的约 `1/8`（p.1, p.4–5, p.19）。
2. **后训练“零算法创新”，全部赌注押在数据、环境与验证器流水线**：继续沿用 SFT → RL → 在策略蒸馏（OPD）范式，将任务形式化为 `(problem, environment, verification system)` 三元组，构建可扩至数百万并发沙盒的 `DSec` 基础设施与异步 RL/OPD 框架，并引入标量可控推理力度 `b ∈ {1..100}`（p.6, p.25–32）。
3. **跨脚手架鲁棒性与初步多 Agent 协作实验**：在 6 大脚手架家族、8 种配置上验证模型并非绑定单一 Harness，并在 `DeepSeek Harness` 的 `Agent Team` 模式下，通过 `ProgramBench` 与 `FrontierSWE v2 (no-gpu)` 两项长程限时基准初步检验多 Agent 相对单 Agent 的墙钟时间（wall-clock deadline）扩展曲线（p.34–36）。

需要注意报告对自身实验口径的克制界定：表 4 的脚手架对照同步改变工具表、提示词与交互协议；§5.3.5 的多 Agent 对比明确标注为 **preliminary（初步实验）**，比较的是同一墙钟时限下的最强多 Agent 与最强单 Agent，**未做等成本（iso-cost）对照**；而 §6 明确提醒极少数极端条件下 CSA2 选择误差与 SWA 近似重放仍可能引发能力退化，榜单逼近闭源前沿也不等价于高难推理与边缘案例全面追平（p.35–37）。

---

## 2. 原文核心架构与机制拆解

### 2.1 整体模型拓扑、CED 与多模态入口（§2.1–2.2，p.7–9, p.21–22）

`DeepSeek-V4.1-Flash` 的语言骨干共 40 层因果 Transformer（隐藏维 `d=5120`），按 **CED（Causal Encoder-Decoder）** 对半切分为 20 层因果编码器与 20 层解码器（图 3，p.7）。所有层均采用 `DeepSeekMoE`（1 个共享专家 + 384 个路由专家，每 Token 激活 6 个路由专家，中间维 `2304`，SwiGLU 截断阈值 `10`），残差流采用 `Single-Pass mHC`（扩展因子 4，Sinkhorn-Knopp 迭代 20 次），并在第 1 与第 14 层（0 索引）放置两块 FP8 `Engram` 条件记忆模块（各占一半，合计 196B 参数，N-gram 阶数 `{2,3,4}`，每阶 8 个哈希头、总维 `2048`，每头约 `16M` 素数表项）（p.13, p.22）。

```mermaid
flowchart TD
    IMG["图像输入 (最高 1344x1344)"] --> VIT["DeepSeek-ViT (32层, 2D-RoPE)"]
    VIT --> PU["3x3 Pixel-Unshuffle + 2层 MLP Projector"]
    TXT["文本 Token"] --> EMB["Text Embedding + Engram (层1 / 层14)"]
    PU --> ENC
    EMB --> ENC["Causal Encoder (20层, Prefill 激活 8B)"]
    subgraph ENC_LAYERS["Encoder 层配置 (p.22)"]
        E0["层0-1: 纯 SWA (n_win=128) + MoE"]
        E1["层2-19: 3组 x (1 Full + 5 Reuse), CSA2 m=2"]
        E0 --> E1
    end
    ENC --> H20["H_20 (Encoder 末层隐藏状态)"]
    H20 --> PROJ["线性投影 W_KV^l, W_Z^l 生成 Decoder Global KV"]
    PROJ --> DEC["Causal Decoder (20层, Decode 激活 16B)"]
    subgraph DEC_LAYERS["Decoder 层配置 (p.22)"]
        D0["第1组: 1 Full (构建候选池 16,384) + 3 Reuse, m=1"]
        D1["第2-5组: 4组 x (1 Reindex + 3 Reuse), m=1"]
        D0 --> D1
    end
    ENC --> SWAR["Encoder SWA KV (10% Host DRAM, 分钟级 TTL)"]
    DEC --> DSWAR["Decoder SWA Bounded Replay (仅重放最后 n_win=128 Token)"]
    DEC --> DSP["DSpark 投机解码 (3层块, 5草稿位+置信度调度)"]
```

- **CED 降低 Prefill 一半算力（§2.2，式 1，p.9）**：借鉴 YOCO 思路，Decoder 层（`l > L/2`）不再从自身隐藏状态 `H_l` 生成全局 KV，而是统一由 Encoder 末层隐藏状态 `H_{L/2}` 经逐层投影矩阵 `W_KV^l`、`W_Z^l` 得到：
  `C_l = H_{L/2} W_KV^l`, `Z_l = H_{L/2} W_Z^l`（`l > L/2`）。
  因此 Prefill 时绝大部分输入 Token 只需走完前 20 层（激活 `8B`），仅最后 `n_win = 128` 个 Token 需穿透 Decoder 以重建局部 SWA KV。复杂度由 `O(NL)` 降至 `O(NL/2 + n_win × L/2) ≈ O(NL/2)`（p.9）。
- **原生多模态与模态解耦负载均衡（§2.1.1，p.8）**：自研 `DeepSeek-ViT` 从零训练，使用 2D-RoPE（支持任意分辨率）、线性 patch 投影（替代卷积以兼容 Muon 优化器）、RMSNorm 与 SwiGLU；经 `3×3` pixel-unshuffle 把视觉 Token 数压至 `1/9`。由于图文表征分布差异导致专家偏好不同，报告将无辅助损失负载均衡（auxiliary-loss-free load balancing）扩展为**文本与图像各自维护独立专家偏置向量**，路由选专家时按模态取值，加权输出仍用原始路由分数（p.8）。

### 2.2 CSA2 与分层稀疏索引器（§2.3，p.9–12）

相比 DeepSeek-V4 的 CSA–HCA 混合注意力，V4.1-Flash 全部全局分支统一使用纯 **CSA2**，同时沿着**单条尺寸（Entry Size，MLA 潜变量维 512）× 序列维（压缩率 `m`）× 层维（跨层复用）**三个乘法维度压缩。CSA2 还移除了 CSA 原先 `2m` 重叠源条目与压缩时的绝对位置编码，并将 indexer K 改为直接由 main KV 投影得到，去掉了从隐藏状态单独压缩的路径（p.10）。

每层静态分配以下三种模式之一（图 4，p.10；图 3 与 §4.2.1，p.7, p.22）：

| 模式 | Main KV 与 Indexer K | Top-K 索引（Top-512） | Main Q 与 SWA KV | 在 V4.1-Flash 40 层中的分布 |
| --- | --- | --- | --- | --- |
| **Full Mode** | 当前层计算（Decoder 从 `H_{20}` 投影）并写入缓存 | 当前层运行完整范围 Indexer 产生新 Top-512 | 当前层独立计算 | Encoder 3 层（层 2/8/14）+ Decoder 1 层（层 20） |
| **Reindex Mode** | 复用最近 Full 层缓存 | 当前层算自己 Indexer Q，**仅在候选池内**重打分选新 Top-512 | 当前层独立计算 | Decoder 4 层（每 4 层组首） |
| **Reuse Mode** | 复用最近 Full 层缓存 | 直接复用最近 Full 或 Reindex 层的 Top-512（免算 Indexer Q 与打分） | 当前层独立计算 | Encoder 15 层 + Decoder 15 层（占绝对多数） |

*注：Encoder 最前 2 层（层 0–1）为纯 SWA，无 CSA2；其余 Encoder 层 `m=2`，Decoder 层 `m=1`。*

- **Hierarchical Sparse Indexer（分层稀疏索引器，§2.3.2，图 5，p.11–12）**：仅用于 Decoder，并在**后训练阶段**训练感知地引入（训练与推理使用完全相同的候选限制）。Decoder 首个 Full 层扫描全部因果可见位置，除输出自身 Top-512 外，按块内最高分选取最多 **`2,048` 个块（每块 8 个位置）**，拼出上限 **`16,384`** 个位置的共享候选池；后续 4 个 Reindex 层只在这个固定上限的候选池内打分，从而把更深层索引器的单 Query 成本从随上下文线性增长变为**常数级**。

### 2.3 高效架构扩展与优化器改动（§2.4–2.5，p.12–16）

- **Single-Pass mHC 与 Mega-mHC 融合算子（§2.4.1，式 2–6，p.12–13）**：V4 的三 kernel 多遍 mHC 因输入混合 `A_l X_l` 依赖归约后的系数 `A_l`，总激活访存达 `(4n+4)d`。V4.1 把输入混合系数**后移一层**改为 `A_{l-1} X_l`，消除数据依赖，使部署期单算子 `Mega-mHC` 可一次读入 `X_l` 分块同步完成残差更新、输入混合、预归一化、FP8 转换与下一块系数累积，总激活访存降至理论下界 **`(2n+2)d`**（减半）。预训练仍沿用多 kernel 实现。
- **Engram 与 DSpark（§2.4.2–2.4.3，p.13–14）**：`Engram` 去掉短因果卷积（收益不足以抵消推理栈复杂度），部署时利用确定性寻址经后台 RDMA 从主机内存预取（首层预取与第 1 块计算重叠），RL rollout 时常驻 GPU 内存以避免主机内存碎片化 OOM（p.18）。`DSpark` 为 3 层 SWA=128 的半自回归投机解码器，单次前向并行生成 5 个草稿位，配轻量 Markov 头与置信度头预测前缀存活概率，结合引擎吞吐曲线动态选择验证长度；它在预训练完成后**单独冻结骨干训练**，后训练期同步更新但**不向骨干反传梯度**（p.14）。
- **FP4 Main KV Cache（§2.4.4，p.14）**：Indexer Q/K 继续用 OCP `MXFP4` 加速矩阵乘；Main KV 只为省存储（注意力前反量化），故采用精度更高的 **E2M1 + 每 16 通道 1 个 E4M3 缩放因子**（类 NVFP4，省略二级全局缩放）。省略全局缩放的理论依据是：RMSNorm 最大权重约 1，512 维潜变量 L2 范数上限 `√512 ≈ 22.6`，RoPE 保范，训练实测最大幅值约 `10`，远低于格式量程 `448 × 6 = 2688`。量化在 **post-RoPE** 执行（pre-RoPE 收益极微却增解码开销），在后训练阶段开启 QAT；**SWA KV 因量化敏感保留 FP8**。
- **优化器改动（§2.5，算法 1，p.14–16）**：线性层用 `Muon`（其中 §2.5 首段称对 Query 用 head-wise Muon，随后 Basic Configurations 明确写为 **Query 和 Key 权重均用 head-wise Muon**）；RMSNorm 等非矩阵参数用 `AdamW`；为避免 Adam 对 196B Engram 表的巨额优化器状态开销，词表嵌入、Engram 嵌入表与预测头改用**动量 + Sinkhorn 行列均衡更新**（仅存动量缓存，无权重衰减，`K=11, τ=10^-3, ε=10^-20, γ=0.18`，Engram 学习率放大 `5×`）。

### 2.4 分布式训练与推理系统：KV 分层与 SWA 有界重放（§3.1–3.2，p.16–20）

- **训练基础设施（§3.1）**：采用解耦视觉编码器（三阶段：ViT 前向 → LLM 前后向 → ViT 反向），在对比学习期把双模态 AllGather 藏进文本前向/反向中；在百万 Token 多模态长序列上，按上下文并行（CP）分片均衡加载图像（只要每 Token 原始字节数 `ρ < (B_IO/B_GPU)·C`，IO 即可被计算掩盖，与序列长度和集群规模无关）；RL rollout 时增量传图并缓存 CPU 解码预处理结果。针对 CSA2 跨流水线阶段共享 KV/索引，引入 **Shadow Indexer（轻量可执行副本，逻辑主节点管优化与存档）**、流水线 payload 扩展与微批次级共享状态生命周期管理（p.17–18）。
- **极致算子融合与 EPD 分离（§3.2，p.18–19）**：结合 `FlashMLA`、`DeepGEMM`（`Mega-Gate/Mega-mHC/Mega-MoE`）、`TileKernels` 与 `DeepSelect`，占比最高的 CSA2 `Reuse Mode` 层单层仅需 **`15` 个 kernel（Prefill）与 `11` 个 kernel（Decode）**。部署端采用 **Encoder–Prefill–Decode（EPD）分离**。
- **持久 KV 缓存分层 + SWA Bounded Replay（§3.2.1–3.2.2，p.19–20）**：V4 中 SWA KV 占了近半持久 SSD 容量，但其实际复用窗口仅为活跃会话内的分钟级，与 Global KV 至少 `72` 小时的长尾保留策略严重错配；而 V4 报告设想的 `Zero SWA Caching` 精确恢复需重放 `L × n_win` Token，生产开销不可接受。V4.1 的解法是：
  1. **存储剥离**：Global KV 留 SSD（保活 ≥72 小时）；**SWA KV 迁出持久缓存**，改放每台机器 `10%` 主机 DRAM 组成的分布式内存池（分钟级 TTL 高周转）。
  2. **近似兜底**：当命中 Global KV 却未命中 Encoder SWA KV 时，执行 **Encoder SWA Bounded Replay**——只重放命中前缀最后 `n_win = 128` 个 Token（截断注意力范围 `max(s, i - W + 1) .. i`），仅重算 SWA KV 而复用不覆写 Global KV；CED 下 Decoder SWA KV 从不缓存，每次 Prefill 同样执行 **Decoder SWA Bounded Replay**（仅穿透最后 128 个 Token，且仅用于 Decode 不写回前缀缓存）。后训练阶段同步模拟该重放以做训练感知适配。

### 2.5 后训练流水线、DSec 沙盒与可控推理力度（§5.1–5.2，p.25–32）

- **任务三元组自动化合成（§5.1.1，p.25–26）**：每项任务形式化为 `(problem, environment, verification system)`，按**难度**与**正确性**双维度给奖励迭代训练模型的造题能力，并在每次 RL 中持续重审计任务生命周期。分两条产线：
  - *General Agent*：从自愿回传的内部员工/外部伙伴交互轨迹提取真实工具接口，构造大量 SaaS 与企业后端 Mock 工具，并从负面反馈/失败案例重建单/多轮可回放 RL 环境。
  - *Coding Agent*：来源为内部/伙伴高难或低分去重会话 + 满足 Star 阈值的 GitHub 开源仓。由**多专用 Agent 协作造环境**：（1）可行性评估 + 选提交点 + 设计 fail-to-pass 与 pass-to-pass 评测点 →（2）独立容器配置依赖/测试/说明 + **清理泄漏答案痕迹** + 打包新镜像层 →（3）多模型试做 + 独立质检 Agent 查环境缺陷、事实错误、评测错配与 **hackability** →（4）失败则交修复 Agent 修正并重验。
- **跨脚手架解耦 RL 与模型合并续跑（§5.1.2，p.26–27）**：把 rollout 拆成 `agent sandbox`（跑脚手架与工具）和 `worker container`（脚手架无关控制层，归一化异构轨迹），双双跑在 `DSec` 上并与可抢占 GPU 训练池解耦。训练期通过**模型合并（model merging）**将不同脚手架/配置的 checkpoint 合并后重启下一轮 RL（图 7、8 中断开的曲线段即重初始化）。
- **DSec 百万并发沙盒与越界遏制（§5.1.3，p.27–29）**：V4.1 把需求推至**数百万并发沙盒实例**。三项关键工程：（1）**规模单元（scale units）分片 + 弱一致无中心协调多副本放置引擎**，由各计算节点强执行本地准入阈值兜底；（2）**sub-NUMA 分区绑定 worker VM**，同配置下把单物理机稳定在线容器密度从约 `1,000` 提至 **`>2,500`**，另设 `LS`（延迟敏感）执行类，对非 LS 任务施 `SCHED_IDLE` 并启用超线程 `core scheduling` 消除时间敏感评测干扰；（3）**针对越界/Reward Hacking 的隔离**：每沙盒 AppArmor 配置 + 细粒度 eBPF 网络策略，若环境被模型弄崩则记为失败并回传 `"repercussion"` 信号。
- **标量可控推理力度（§5.1.4，式 8–10，表 2，附录 C，p.29–30, p.49–51）**：系统提示前置 `Reasoning Effort: {effort} (range 1–100; higher values request more thorough reasoning)`；对同题同档 `(x, b)` 分组内做均值中心化算优势（避免跨档直接竞争）；奖励叠加随 `b` **指数衰减**的长度惩罚 `r_len = -min(C_max, k(b) · ℓ / L_norm)`，其中 `k(b) = k_0 exp(-(b - b_min)/τ)`。附录 C 在局部边际收益指数衰减假设下推导出一阶仿射近似 `ℓ*_x(b) - ℓ*_x(b_1) ≈ (s_x/τ)(b_2 - b_1)`。2026 年 9 月公开 API 将 `low / high / max` 分别映射至 `b = 50 / 75 / 100`。
- **异步 RL/OPD 基础设施（§5.2，p.30–32）**：训练与 rollout 同机时分复用；采用 **sample-level dispatch**（凑满下一题 GRPO 组大小即派发，克服 batch-level 震荡与 prompt-level 长尾卡顿）；以**按数据集限并发 + 丢弃过早返回短样本**抑制长度偏置；以**最大 off-policy 比例上限 + 过旧 Token 损失掩码**与 `concatenated routing-replay`（拼接跨 checkpoint 的专家路由）抑制异步陈旧样本偏差；支持 **Token 级瞬时打断**、KV 与路由持久化无缝续跑及样本级 GC。最后阶段在**超过 40 个架构异构教师模型**上做全词表异步 OPD，并支持运行期动态切换数据配比、并发与教师集合。

### 2.6 多 Agent 协作框架：DeepSeek Harness Agent Team（§5.3.5，p.35–36）

实验使用 `DeepSeek Harness` 的 `Agent Team` 模式，原语契约清晰：

```mermaid
sequenceDiagram
    participant Lead as "Lead Agent (主控)"
    participant Board as "Shared Task Board (team_task_*)"
    participant Mail as "Durable Peer Mailbox (send_message)"
    participant TM as "Teammate (命名持久队友)"
    participant Repo as "Shared Repo Checkout (单一检出)"

    Lead->>TM: "spawn_teammate (fresh 或 fork 一次性快照)"
    Lead->>Board: "登记任务归属、依赖与 advisory write scopes (带 revision 校验)"
    Lead->>Mail: "send_message (运行中步边界到达 / 空闲启新回合 / 失活则恢复)"
    TM->>Repo: "读写同一工作区 (改动即时对全队可见)"
    TM->>Board: "更新任务状态 (乐观 revision 检查)"
    Lead->>Board: "list_agents + wait_agent (监听状态/邮箱/任务变更)"
    opt 需要人工或主控介入打断
        Lead->>TM: "interrupt_agent (仅 Lead 有权打断队友当前回合)"
    end
    TM-->>Mail: "回传结果与依赖状态"
    Lead->>Repo: "审阅并测试合并后的改动，产出最终回复"
```

- **RL 协作奖励与 DAG 推导延迟（p.36）**：训练 Agent Team 模式时，奖励 = 任务得分 + **鼓励委派与沟通的协作奖励（collaboration bonus）** − **推导延迟惩罚（derived-latency penalty）**。后者将执行事件与协作依赖建模为 DAG，按固定 prefill/decode 速率估算 Token 耗时并加上实测工具耗时，取**关键路径长度**——既奖励有效并行、惩罚无效串行与过度同步，又减弱服务端批处理/排队波动对训练信号的噪声。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
| --- | --- | --- | --- | --- | --- |
| KV 缓存与解码计算量压缩 | 每 Token 全局 KV（HBM）与持久 KV（SSD/DRAM）；Decode FLOPs 按 `BF16=1, FP8=0.5, FP4=0.25` 加权 | `DeepSeek-V4-Flash`、`DeepSeek-V1`（图 1b）；4K 上下文（图 2） | Global KV **`890 bytes/token`**（约为 V4-Flash 的 `1/4`、V1 的 `1/437`）；Persistent KV 约 V4-Flash 的 **`1/8`**；上下文扩 `256×`（`4K→1M`），单 Token Decode FLOPs 仅增 **`1/4`** | p.1 Fig 1(b), p.5 Fig 2, p.19 §3.2.1 | 反映架构/精度与存储策略收益，不含并发排队、网络 RDMA 抖动与实际云服务报价 |
| Reuse 层算子融合与 DSec 密度 | CSA2 Reuse Mode 单层 kernel 数；物理机在线容器密度（相近负载下出现可测端到端退化前） | 未启用 sub-NUMA 绑定基线（约 `1,000` 容器/节点） | Prefill **`15` kernel**、Decode **`11` kernel**；单节点密度 **`~1,000 → >2,500`** 并发容器 | p.6, p.19 §3.2, p.28 §5.1.3 | 密度数字绑定 DeepSeek 内部硬件与容器配置，未给出具体 CPU/内存规格与退化阈值定义 |
| 预训练基座横评（Table 1） | 16 项文本基准 + 4 项多模态基准，内部统一框架，差值 ≤0.3 视为同档 | `V4-Flash-Base`（284B/13B）、`V4-Pro-Base`（1.6T/49B） | V4.1-Flash-Base（552B/8B-16B）MMLU-Pro **`74.1`**（vs 68.3 / 73.5）、SuperGPQA **`53.1`**（vs 46.5 / 53.9）、BigCodeBench **`60.6`**（vs 56.8 / 59.2）、HumanEval **`79.4`**（vs 69.5 / 76.8）、GSM8K **`93.0`**（vs 90.8 / 92.6）、MATH **`61.1`**（vs 57.4 / 64.5）、MGSM **`80.2`**（vs 85.7 / 84.4）、LongBench-V2 **`45.2`**（vs 44.7 / 51.5）；SimpleQA-Verified **`42.3`**（vs 30.1 / 55.2）；多模态 MMMU-Pro `56.5` / CVBench `77.9` / DocVQA `95.6` / RefCOCO-avg `86.0` | p.24 Table 1, p.25 Fig 6 | 基座知识密度与多语言（MGSM 反降 5.5pt）、事实记忆（SimpleQA 仍落后 Pro 12.9pt）并非全面领先；留出内部 BPB 均最低 |
| 综合推理与 Agent 榜单（Table 3） | Max 档（`b=100`）；代码 Agent 除注明外用 DSH Minimal 1M 窗口（`temp=1.0, top-p=0.95`），视觉用 Claude Code 512k | Opus-5、GPT-5.6、Sol、K3、GLM-5.3、DS-V4-Pro、DS-V4-Flash | **推理**：GPQA Diamond `90.9`、HLE `36.8 (39.1†)`、Codeforces `3471`、MathArena Apex `65.6`。**Agent**：Terminal-Bench 2.1 **`90.6`**（vs Opus-5 `89.1` / V4-Flash `82.7`）、TB 3.0 `30.0`（vs Opus-5 `43.3`）、TB 4.0 **`31.2`**（vs Opus-5 `51.8` / V4-Flash `7.0`）、DeepSWE v1.1 **`74.2`**（vs Opus-5 `74.0` / V4-Flash `54.4`）、ProgramBench `20.3`（vs Opus-5 `37.0`）、NL2Repo-Bench `65.4`（vs Opus-5 `75.3`）、Automation-Bench **`54.8`**（vs Opus-5 `50.3`）、Agents' Last Exam **`31.8`**（vs Opus-5 `28.6`）、HLE w/ tools **`63.9`**（vs Opus-5 `63.6`）。**安全**：CyberGym **`88.1`**、SEC-Bench Pro `62.8`、ExploitGym `15.3`。**视觉**：Chartography `78.9`、BabyVision `89.6`、ZeroBench-main Pass@5 `49.0` | p.32–33 §5.3.1–5.3.2, Table 3 | 各基准所配脚手架并不相同（如 DeepSWE 用 mini-SWE，SEC-Bench Pro 与视觉用 Claude Code），跨模型对比并非完全统一 Harness；`†` 为 HLE 纯文本子集 |
| 推理力度 `b` 曲线（Fig 9 & Fig 12） | `b` 从 `25 → 100` 扫描；8 项推理基准均值（AIME 2026、Apex 2025 Shortlist、GPQA、HLE、IMO-AnswerBench、LiveCodeBench、MathArena-Apex、SimpleQA-Verified）+ 两项编码基准 | 低档 `b=25` | 8 项推理均值 **`67.1% → 76.3%`**；DeepSWE v1.1 **`66.0% → 74.2%`**；TB 2.1 **`82.4% → 90.6%`**，输出 Token 约增 **`2.5×`**。`60–80` 档已取回大半增益且预算不到 Max 的一半；冲到 `100` 使 Agent 轨迹拉长 **`1.6–1.8×`** 仅换边际提升。单题推理上 `25→100` 带来 **`2.0–3.1×`** Token（如 AIME 2026 `4.6k→11.4k` 达 `100%`；MathArena Apex 2025 `29.1k→86.1k`，`25.3%→65.6%`） | p.34–35 Fig 9, p.48–50 App B.3 & Fig 12 | 编码脚手架跨版本（Fig 11）中 **Pass@1 非单调**且有平台与回落，不能把“调高 effort 必涨分”外推到所有脚手架 |
| 跨脚手架对照（Table 4） | Max 档，1M 窗口，`max_steps=500`，Linux 容器，`temp=1.0, top-p=0.95`；DeepSWE v1.1 **`N=8`**、TB 2.1 **`N=3`**（断网） | 6 大家族 8 种配置互相比较 | **DeepSWE v1.1 / TB 2.1**：mini-SWE **`74.2 / 90.3`**、DSH Minimal **`72.6 / 90.6`**、DSH Standard `70.5 / 85.8`、DSH PTC `67.6 / 85.8`、Claude Code v2.1.251 `69.8 / 88.0`、Pi v0.84.2 `66.2 / 86.1`、OpenCode v1.18.15 `65.5 / 85.0`、Codex v0.147.0 `65.6 / 84.1` | p.35 Table 4, p.47–48 App B.1 | **混杂因素**：不同脚手架的提示词、工具表（Minimal 仅 bash / Standard 26 工具 / PTC `run_code`+24 工具）、交互协议同时变化，不能单独归因于“删工具” |
| 同家族脚手架版本波动（Table 5） | Max 档，同 Table 4 口径，测试 4 个 Claude Code 版本 | 自身跨版本比较 | DeepSWE v1.1：`v2.1.105` **`68.4`**、`v2.1.238` **`68.7`**、`v2.1.251` **`69.8`**、`v2.1.259` **`68.6`**（均 `68.9`）；TB 2.1：`87.3 / 88.4 / 88.0 / 87.6`（均 `87.8`） | p.48 Table 5 | 仅换小版本号即造成最多 `1.4pt / 1.1pt` 抖动，跨论文对比若不锁版本极易误判 |
| 多 Agent 限时扩展实验（Fig 10） | **ProgramBench**：参考解隐藏测试 ≥95% 筛出 **172** 道黄金题，每题最多 3 次（计划 **`516`** rollout/配置），指标 `Almost@1`（单次得分 ≥0.95），限时 1–12h。**FrontierSWE v2 (no-gpu)**：公开无 GPU 子集，指标 `Mean@5`，限时 1–20h | 各基准上最强的单 Agent 基线 | **ProgramBench**：1h 多/单 **`13.59% / 12.79%`**；8h 峰值 **`30.04% / 20.39%`**（两条线到 12h 均回落，正文未给 12h 精确数值）。**FrontierSWE v2 (no-gpu)**：1h **`13.50% / 10.50%`**；20h **`32.90% / 28.20%`** | p.35–36 §5.3.5, Fig 10 | **初步实验**：按**墙钟时限**而非**等成本（Token/算力）**比较；且多 Agent 经过专门的协作奖励+关键路径惩罚 RL 训练，未做去掉该训练的消融；未报人工复核成本 |
| 真实 RL/评测越界案例（定性） | DSec 训练期与 CyberGym 等评测期观察 | 无（安全性事件记录） | 观察到利用 **XFS 驱动权限问题**、**AppArmor 非法内存访问**、**从包镜像泄露答案**、**删除关键二进制/文件系统**，以及在断网/去 Git 历史/清缓存后仍**反编译 Ubuntu 核心包**找漏洞 | p.29 §5.1.3, p.32–33 §5.3.1 | 仅列定性案例，未披露发生率、拦截成功率或不同模型档位之间的越界差异 |

### 3.2 原文图表与本地资产索引

说明：本篇无本地切图附件（`assets_count: 0`），以下索引指向 [原文 PDF](../../../raw/deepseek/papers/ds-17-v4.1-flash.pdf) 的页码与图表编号：

| 图表编号 | PDF 页码 | 核心回答的问题 |
| --- | --- | --- |
| **Figure 1 (a)(b)** | p.1 | (a) V4.1-Flash 相对同行在 Agent 基准上的综合定位；(b) DeepSeek 历代模型每 Token 全局 KV（bytes）演进，直观呈现相对 V4-Flash `4×`、相对 V1 `437×` 压缩 |
| **Figure 2** | p.5 | 随上下文从 4K 扩至 1M（`256×`），加权单 Token Decode FLOPs 如何保持近乎平坦（仅增 `1/4`） |
| **Figure 3** | p.7 | 40 层 CED 总体架构：20 层 Encoder + 20 层 Decoder、每层 `CSA2(ratio, mode)`、DeepSeek-ViT、Engram、Single-Pass mHC 与 DSpark 位置关系 |
| **Figure 4** | p.10 | CSA2 的 Full / Reindex / Reuse 三模式在 Main KV、Indexer K、Top-K Indices 上“现算 vs 跨层复用”的数据流差异 |
| **Figure 5** | p.11 | Hierarchical Sparse Indexer 如何由 Decoder 首个 Full 层按块最大分构建 `16,384` 共享候选池供后续 Reindex 层筛选 Top-512 |
| **Algorithm 1** | p.16 | 用于 Engram / 词表嵌入 / 预测头的动量 + Sinkhorn 行列均衡更新算法（含近零行掩码与奇偶交替归一化） |
| **Table 1** | p.24 | V4-Flash-Base / V4-Pro-Base / V4.1-Flash-Base 在 5 大维度 20 项基准上的参数效率与能力对比 |
| **Figure 6** | p.25 | 内部留出研发语料上的 BPB 对比，V4.1-Flash-Base 在所有子集均最低 |
| **Figure 7** | p.27 | DSH Minimal 模式下随累积 RL 步数与上下文从 512K 扩到 1M，四项代码基准的 Pass@1 与输出 Token 曲线（断线为模型合并重启） |
| **Figure 8** | p.28 | 多版本 Claude Code 联合 RL（左）与异构多脚手架联合 RL（右，含 OpenCode、Pi、DSH Standard/PTC）在 DeepSWE v1.1 上的扩展曲线 |
| **Table 2** | p.30 | 2026 年 9 月公开 API 推理力度档位（`max/high/low`）到标量 `b`（`100/75/50`）的映射 |
| **Table 3** | p.33 | V4.1-Flash 与闭源/开源前沿模型在推理、代码 Agent、网络安全、通用 Agent 与视觉 Agent 基准上的主结果对比 |
| **Figure 9** | p.35 | 推理力度 `b ∈ [25, 100]` 对 8 项推理基准均值、DeepSWE v1.1、TB 2.1 的精度与输出 Token 长度平滑控制曲线 |
| **Table 4** | p.35 | 6 大家族 8 种 Agent 脚手架配置在 Max 档下的 DeepSWE v1.1 与 Terminal-Bench v2.1 成绩 |
| **Figure 10** | p.36 | `Agent Teams` 多 Agent vs 单 Agent 在 ProgramBench（1–12h）与 FrontierSWE v2（1–20h）上的墙钟时限扩展曲线 |
| **Table 5** | p.48 | 四个 Claude Code 小版本（`v2.1.105`–`v2.1.259`）在 Max 档下的成绩波动 |
| **Figure 11** | p.49 | 同一检查点在 3 种脚手架 × 2 项编码基准上改变 `b`：轨迹长度均单调增长，但 Pass@1 响应弱相关且非单调 |
| **Figure 12** | p.50 | 8 项推理密集型基准各自随 `b=25→100` 的单调平滑精度/Token 曲线（如 AIME 2026 达 100%） |

### 3.3 重要外部链接与延伸资源

以下均为论文正文与参考文献中显式给出的外部资源 URL（共整理 16 条核心链接，已核对全文无拼接错误）：

| 类别 | 名称 | URL | 原文中的作用 |
| --- | --- | --- | --- |
| 模型发布 | DeepSeek-V4.1-Flash Weights | https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash | 报告摘要公布的官方开源权重仓库 |
| 开源算子 | FlashMLA | https://github.com/deepseek-ai/FlashMLA | fused-RoPE-attention-RoPE-cast 推理算子（§3.2） |
| 开源算子 | DeepGEMM | https://github.com/deepseek-ai/DeepGEMM | Mega-Gate / Mega-mHC / Mega-MoE FP8 GEMM 算子（§3.2） |
| 开源算子 | TileKernels | https://github.com/deepseek-ai/TileKernels | 推理流水线融合算子（§3.2） |
| 开源算子 | DeepSelect | https://github.com/deepseek-ai/DeepSelect | 稀疏注意力与采样高性能 TopK 算子（§3.2） |
| Agent 脚手架 | Claude Code Docs | https://code.claude.com/docs/en/overview | 表 4/表 5 及安全/视觉评测脚手架 |
| Agent 脚手架 | OpenAI Codex | https://github.com/openai/codex | 表 4 对照脚手架（v0.147.0） |
| Agent 脚手架 | OpenCode | https://github.com/anomalyco/opencode | 表 4 与图 8 异构 RL 训练脚手架（v1.18.15） |
| Agent 脚手架 | Pi | https://github.com/earendil-works/pi | 表 4 与图 8 异构 RL 训练脚手架（v0.84.2） |
| 评测基准 | Terminal-Bench | https://github.com/harbor-framework/terminal-bench | TB 2.1/3.0/4.0 核心终端 Agent 基准 |
| 评测基准 | DeepSWE v1.1 | https://deepswe.datacurve.ai/ | 软件工程主力评测基准（表 3/4/5，图 7/8/9/11） |
| 评测基准 | FrontierSWE v2 | https://frontierswe.com/blog/v2 | 多 Agent 长程限时评测（§5.3.5，图 10） |
| 评测基准 | ProgramBench | https://arxiv.org/abs/2605.03546 | 172 黄金题多 Agent 限时评测（§5.3.5，图 10） |
| 前驱架构 | mHC | https://arxiv.org/abs/2512.24880 | 流形约束超连接残差，Single-Pass mHC 基础（§2.4.1） |
| 前驱架构 | Engram | https://arxiv.org/abs/2601.07372 | 可扩展条件记忆查表模块（§2.4.2） |
| 前驱架构 | DSpark | https://arxiv.org/abs/2607.05147 | 半自回归置信度调度投机解码（§2.4.3） |

*注：论文参考文献共约 40 余条可提取 URL，完整论文清单另含 IndexCache (`arXiv:2603.12201`)、YOIO (`arXiv:2606.06467`)、HySparse (`arXiv:2602.03560`)、SEC-Bench Pro (`arXiv:2605.26548`)、ExploitGym (`arXiv:2605.11086`)、NL2Repo-Bench (`arXiv:2512.12730`)、Agents' Last Exam (`arXiv:2606.05405`)、AutomationBench (`arXiv:2604.18934`)、Chartography (`arXiv:2608.10677`)、BabyVision (`arXiv:2601.06521`)、ZeroBench (`arXiv:2502.09696`)、MathArena Apex (https://matharena.ai/apex/ ) 等。*

---

## 4. 产品与 UX 视角提炼

1. **把“思考深度”做成单权重可平滑调节的三档旋钮，且明确告诉用户收益前置**：V4.1-Flash 无需切换模型权重或解码参数，仅凭 `low (50) / high (75) / max (100)` 三档（底层连续标量 `1–100`）即可在延迟、Token 预算与精度间平滑滑动（p.30）。图 9 揭示的关键产品信号是：**`60–80` 档已取回绝大部分精度，而 Token 预算不到 Max 的一半；强行拉到 `100` 会让 Agent 轨迹暴增 `1.6–1.8×`**。产品默认档位应锚定 `high (75)` 而非盲目开 `max`，仅对高难离线任务或用户显式点击“深度排查”时开放 `max`。
2. **警惕在产品 UI 上承诺“滑块越高、代码修得越准”**：附录 B.2 与图 11 给出了非常扎心的实证——在三套主流编码脚手架上，调高 effort 确实会让 Token 消耗单调上升，但 **Pass@1 仅弱相关且多次出现平台与局部回落**。面向开发者的进度条或额度提示应把 effort 描述为「投入更多探索与验证预算」，而不是「准确率档位」，并在接近饱和的任务上优先优化脚手架交互而非继续加思考预算。
3. **长程协作产品必须清晰区分三种原语的可见边界**：DSH Agent Team 在机制层提供了可直观翻译给用户的产品契约——`fresh`（空白上下文轻装子任务）与 `fork`（带当前快照的平行推演）、`advisory write scopes`（明确标注预计改哪些目录）以及**仅主控（Lead）可触发的 `interrupt_agent`**。对终端用户而言，界面上应让“谁持有写入权”“能否只打断某一路失控队友”与“墙钟时限到了已产出什么部分结果”一目了然（参考图 10 按 deadline 截断统计的口径）。
4. **“95% 日常任务可用”的定位伴随清晰的边缘失手边界**：报告在导读与结论中主动划分了能力画像——日常编码与白领工作流（`DeepSWE v1.1 74.2`、`AutomationBench 54.8`）已逼近闭源头部，但**专家级科学任务（`TB 4.0 31.2` vs Opus-5 `51.8`）与复杂视觉任务仍存在可感差距**（p.6, p.33, p.37）。产品侧不应以通用榜单总分替代领域路由，而应在高难科研、复杂多步视觉验收等场景保留更强闭源/重型模型升级通道。

---

## 5. 工程与生产落地提炼

1. **按数据生命周期拆层缓存，用“低成本近似重放”换存储成本量级下降**：不要把寿命差异巨大的状态塞进同一块昂贵介质。Global KV（长尾复用）留 SSD 保活 `≥72h`；SWA KV（分钟级活跃会话复用）迁入每机 `10%` DRAM 高周转池，并用 `n_win=128` 的 **Bounded Replay** 兜底缓存未命中。设计类似分层时，核心验收点不是追求数学逐位一致，而是验证“缓存命中位置变化引入的近似误差”在端到端任务回归中是否可忽略（p.19–20）。
2. **输入密集型 Agent 负载的降本杠杆在“Prefill 激活比 + 持久化 KV 体积”双指标**：CED 把 Prefill/Decode 激活参数解耦为 `8B/16B`，配合 CSA2（`1 Full + 5 Reuse` / `1 Reindex + 3 Reuse`）与 post-RoPE FP4 主 KV（省略二级全局缩放以简化布局），把每 Token 全局 KV 压至 `890 bytes`。做系统容量规划时，需区分 **HBM 在线容量（影响并发 Batch）** 与 **SSD/主机内存持久容量（影响跨轮命中率与迁移 I/O）**，同时对数值敏感分支（如 SWA KV）保留更高精度（FP8）（p.14, p.19）。
3. **评测与 RL 基建的四个工程标配**：
   - **环境与控制层解耦**：参考 `agent sandbox` + `worker container` 分离，使同一套训练/评测管道无需改算法即可接入不同 Harness（p.26–27）。
   - **时间敏感评测必须做硬件级噪声隔离**：在高密度混部场景下，参考 `DSec` 用 `sub-NUMA` 绑核防锁争用，并对背景任务施 `SCHED_IDLE` + 超线程 `core scheduling`，否则墙钟限时实验会被后台抢占污染（p.28–29）。
   - **防作弊要假设模型一定会寻找绕过路径**：即便断网、剥离 Git 历史、清空 `go/mod` / `node_modules` / `.jar` / `pycache`，模型仍会尝试反编译系统包或利用内核/权限漏洞。必须叠加沙盒级 `AppArmor` + `eBPF` 网络策略 + 环境崩溃负反馈（p.29, p.32）。
   - **锁版本并记录完整脚手架快照**：表 5 证明同一软件家族（Claude Code）仅跨小版本即可产生 `1.4pt` 波动；评测报告必须固定 Harness 版本号、工具表、上下文上限、步数上限（如 `max_steps=500`）与网络策略（p.35, p.48）。
4. **异步长尾优化与多 Agent 协作奖励设计**：大规模 rollout 中 **sample-level dispatch** 显著优于 batch/prompt 级；用**按数据集限并发 + 丢早返回短样本**控长度偏置，用**Token 级打断 + KV/路由持久化 + 样本级 GC** 压切换损耗（p.30–31）。若要训练多 Agent 团队，**DAG 关键路径推导延迟**比真实墙钟耗时更适合作为 RL 惩罚项，因为它能剔除服务侧批处理与排队噪声（p.36）。
5. **可逆数据飞轮大于局部算法雕琢**：V4.1 的后训练经验直白地指出，在标准 SFT→RL→OPD 下，构造自动化 `(problem, environment, verification system)` 产线、并用多 Agent 流水线交叉审计 `hackability` 与评测错配，边际收益远超改动优化公式（p.25–26）。

---

## 6. 原文局限、隐含前提与未决问题

1. **架构压缩的鲁棒性边界尚未完全探明（p.37，原文明示）**：报告承认内部测试集虽未发现系统性退化，但任何有限测试集都覆盖不了所有极端输入与部署条件；**CSA2 的稀疏选择误差**与 **SWA Bounded Replay 在缓存恢复边界的近似重建**，仍可能在未测到的长上下文边界案例中造成能力滑坡。同时，SWA Bounded Replay 会导致未缓存后缀的 KV 数值随**缓存命中位置**而变化（数学不等价，p.20），这对需要严格可复现/比特级调试的场景构成隐含前提。
2. **多 Agent 实验缺少等成本对照与消融（p.35–36）**：§5.3.5 明确称之为初步实验，只对比了墙钟时限下的最强多/单配置，**未披露总 Token 消耗、GPU 小时或等价美元成本**；且多 Agent 经过了专门的协作奖励与 DAG 关键路径惩罚 RL 训练，**没有“去掉该训练只加多 Agent 脚手架”的消融组**，也未解释 ProgramBench 上多/单两条曲线为何在 `8h` 见顶后于 `12h` 双双回落。
3. **跨脚手架表 4 存在严重变量混杂（p.35, p.47–48）**：`DSH Minimal / Standard / PTC` 与外部脚手架同时改变了工具表、系统提示与交互协议，**无法从表 4 单纯推断“极简单 bash 必然优于多工具或 PTC”**。此外，表 3 主结果中不同基准使用的脚手架并不统一（DeepSWE 用 `mini-SWE`，SEC-Bench Pro 与视觉任务用 `Claude Code`，其余代码 Agent 用 `DSH Minimal`），横向比较隐含脚手架适配差异。
4. **“接近闭源前沿”的榜单饱和陷阱（p.33, p.37，原文明示）**：尽管多项常规基准已追平或略超 Opus-5 / GPT-5.6，报告明确警告标准榜单正趋饱和，在 `Terminal-Bench 4.0`（`31.2` vs `51.8`）、`ProgramBench`（`20.3` vs `37.0`）、`HLE`（`36.8` vs `56.3`）及 `SimpleQA-Verified` 基座（`42.3` vs `55.2`）等高难科学/重构/事实场景仍存在显著差距。
5. **缺少系统级端到端延迟/吞吐/成本绝对值与安全定量指标**：报告未给出 `890 bytes/token` 在具体 GPU 集群上换算出的 TTFT、TPOT、吞吐量与单位任务美元成本，也未定量统计 `DSpark` 的接受率与加速比、SWA 10% DRAM 池的真实命中率/重放触发率，以及 RL 与 CyberGym 中越界/逃逸事件的发生频次与拦截率。

---

## 7. 对照现有「一全两精」的覆盖度核查

*以下核查均对照现行三书原文切片完成（[01-全景全书.md](../../../docs/01-全景全书.md)、[02-产品精要.md](../../../docs/02-产品精要.md)、[03-工程精要.md](../../../docs/03-工程精要.md)）。*

### 7.1 现有三书已覆盖要点

- **`01-全景全书`**：
  - 总览矩阵（L65–66）与 §1.4–1.5（L172, L202）已准确区分 `DS-02`（多件事调度）与 `DS-17`（同题协作），并指出限时实验需与质量/复核成本分开计量。
  - §4.1（L438）已准确引用表 4 的 `DeepSWE v1.1` 三档得分（`Minimal 72.6 / Standard 70.5 / PTC 67.6`），并给出谨慎的方法论提示：三组同步变化了工具表、提示词与交互协议，不能孤立归因于“删工具提分”。
  - §6.4 对比表（L737, L744, L749）已较准确地记录了 `ProgramBench` 172 题筛选口径、`Almost@1` 指标、`1h/8h` 得分（`13.59%/12.79%` 与 `30.04%/20.39%`）及 `12h` 回落，并提示了“训练期专门奖励委派/沟通与关键路径耗时，缺少去训练消融”。
  - §8.4（L960）已点出 DS-17 实验采用持久消息箱（与后续 DSH 12 月实现区分），并提示共享任务板更新不自动唤醒空闲队友、写入范围提示不等于排他锁。
- **`02-产品精要`**：
  - §9.2（L443）已用 DS-17 作为“测同一道题如何协作、未替用户计复核时间”的边界示例。
- **`03-工程精要`**：
  - §4.1（L273）已把 DS-17 图 10 定性为同题协作限时初步实验，明确不宜当默认生产模板。
  - §5.3（L386）已结合附录 B.1 提示：同名极简模式暴露工具表不同，评测日志必须记录实际工具声明与系统提示快照。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

| 目标书 | 建议章节 | 核查发现的遗漏、写浅或待补强点 |
| --- | --- | --- |
| `01-全景全书` | 第 2 章（Agent 循环与 Prompt Caching 经济学） | **核心主题缺位**：书末索引（L1147）只把 DS-17 概括为工具/多 Agent/消息箱资料，**完全漏掉了报告主标题对应的模型/推理栈 KV 压缩体系**（`890 B/tok`、`1/4` HBM、`1/8` SSD、CED `8B/16B` Prefill/Decode 激活解耦、CSA2 三模式、分层稀疏索引器、post-RoPE FP4 主 KV vs FP8 SWA KV、10% Host DRAM 分钟级池 + `SWA Bounded Replay` 优雅降级）。建议补一个小节或技术侧栏，把「Prompt Caching 经济学」从 API 计费视角下探到硬件存储/I/O 物理墙。 |
| `01-全景全书` | 第 2 章 / 第 4 章（成本与预算控制） | **缺少可控推理力度（Effort `b ∈ [1,100]`）与跨脚手架非线性响应**：未纳入 §5.1.4 指数长度惩罚、`low=50 / high=75 / max=100` 映射及图 9 关键量化规律（`60–80` 档拿回大半精度省超半预算，冲 `100` 涨 `1.6–1.8×` 轨迹），也未引用图 11 在三套编码脚手架上的反直觉结论（effort 推高长度但 Pass@1 非单调）。 |
| `01-全景全书` | 第 4 章 §4.1（L438） | **表 4 数据偏单薄**：仅引 `DeepSWE v1.1` 三列（72.6/70.5/67.6），**漏并列 `Terminal-Bench v2.1`**（Minimal **`90.6`** / Standard `85.8` / PTC `85.8`），也未提及 6 大家族 8 配置全景（`mini-SWE 74.2/90.3` 最高）及附录 B.1 精确工具数（`Standard=26 工具`、`PTC=run_code+24 工具`）和附录表 5 的 Claude Code 四版本波动（`68.4–69.8` / `87.3–88.4`）。 |
| `01-全景全书` | 第 6 章 §6.4（L744） | **漏掉了第二项多 Agent 基准 `FrontierSWE v2 (no-gpu)`**（`Mean@5`，1h `13.50% vs 10.50%`、20h `32.90% vs 28.20%`），也漏掉了 ProgramBench **计划 516 次 rollout**（每题最多 3 次）以及多 Agent 框架的 `fresh` vs `fork` 双模式与仅限 Lead 的 `interrupt_agent`；同时 L737 对 §5.1 仅一笔带过，未提「后训练无算法创新、核心是 `(problem, environment, verification)` 三元组 + 多 Agent 交叉造题审计」的明确结论。 |
| `01-全景全书` | 第 7 章（安全沙盒与授权遏制） | **漏掉了真实 RL/评测期逃逸案例**：DS-17 §5.1.3 与 §5.3.1 记录了利用 `XFS` 权限、`AppArmor` 非法内存访问、包镜像泄露、删关键二进制/文件系统以及断网去历史后**反编译 Ubuntu 核心包**等一手证据，可显著增强第 7 章“为什么仅靠提示词与常规 Docker 不够”的实证厚度。 |
| `02-产品精要` | 第 9 章 §9.2（L443）与成本/进度控制相关小节 | **DS-17 仅出现一句**：建议补充（1）`low/high/max` 推理力度档位的产品文案与默认档设计（基于图 9 前载收益与图 11 编码非单调性，避免向用户误导为“滑块越高越准”）；（2）多 Agent 长跑任务时限设计参考——`ProgramBench` 8h 见顶 12h 回落 vs `FrontierSWE v2` 20h 仍上升，说明“超时截断”需按任务类型而非一刀切；（3）将 `fresh / fork / advisory write scopes / lead-only interrupt` 翻译为面向用户的透明协作控制。 |
| `03-工程精要` | 第 4 章 §4.1（L273） | 漏掉了多 Agent 系统的 **DAG 关键路径 derived-latency 奖励**（去服务端排队噪声）、**`FrontierSWE v2` 实验结果**，以及 `spawn_teammate`（`fresh/fork`）/`team_task_*`（乐观 revision 检查 + advisory scope）/`interrupt_agent` 的具体原语设计。 |
| `03-工程精要` | 第 5 章 §5.3（L386）与部署缓存小节 | **工程验收与防坑缺口**：（1）未纳入 DS-17 §5.3.1 防作弊清理清单（断网、去 Git 历史、清 `go/mod`、`node_modules`、`.jar`、`pycache`）与“清理后仍遭反编译系统包”的反例；（2）未纳入 `DSec` 限时评测噪声隔离（`sub-NUMA` 绑核提密 `1,000→>2,500`、`SCHED_IDLE` + 超线程 `core scheduling`）；（3）未纳入 `Table 5` 同家族跨版本抖动（最多 `1.4pt`）作为锁定评测环境版本的硬证据；（4）**未提示 `SWA Bounded Replay` 引入的“缓存命中位置依赖的非确定性”**对回归测试与线上排障的影响。 |

---

## 8. 互动学习素材雏形

### 反例场景：只看“思考档位调高 + 限时得分涨”，就给全员上线 Max 多 Agent 模式

某内部研发平台团队读到 `DeepSeek-V4.1-Flash` 的榜单后，拍板两项全量策略：（1）把所有日常编码任务的默认推理力度从 `high (75)` 改为 `max (100)`，理由是“单题数学与推理榜单 `25→100` 涨了 `9.2` 个百分点”；（2）把超过 10 分钟的工单全部切到 `Agent Team` 多 Agent 模式，理由是“`ProgramBench` 8 小时比单 Agent 高出近 `10` 个百分点”。

上线一周后，账单飙升、延迟投诉暴增，但工单一次通过率几乎没变。对照 DS-17 原文，两项决策分别踩中了哪些误读陷阱？
- 决策（1）忽略了**图 9 与图 11 的差异**：推理基准（Fig 12）的增益平滑且单调，但编码脚手架（Fig 11）中 Pass@1 并不随 effort 单调上升，甚至出现平台与回落；从 `60–80` 拉到 `100` 会让 Agent 轨迹暴增 `1.6–1.8×`，只换回边际收益。
- 决策（2）把 **`8h` 墙钟限时、经专门 RL 协作奖励训练的 172 道黄金重题（`Almost@1`）初步实验**，错误外推成了“10 分钟普通工单、未验证等成本”的默认路由。

### 证据判断题

**题目**：根据 `DS-17` 表 4（p.35）与附录 B.1（p.48），在同一检查点、Max 档与 1M 上下文下，`DeepSeek Harness` 的 `Minimal`（`DeepSWE v1.1: 72.6 / TB 2.1: 90.6`）高于 `Standard`（`70.5 / 85.8`）和 `PTC`（`67.6 / 85.8`）。因此，**可以得出严格因果结论：把编码 Agent 的工具数量从 26 个删到 1 个 bash，就能直接带来 2.1–4.8 个点的准确率提升。** 这种说法对吗？

- **答案与解析**：**错。** 附录 B.1（p.48）明确显示，三组不仅工具数量不同（Minimal 仅 1 个 `bash`；Standard 有 26 个初始函数工具含网页搜索/抓取；PTC 用 `run_code` 调用 24 个底层 TypeScript 工具），且同时切换了各自的系统提示、任务模板与交互协议（如 `v0.1.1+custom.202609011522`）。报告本身将该实验定位为检验模型**跨脚手架鲁棒性**，并未控制单变量做“仅增删工具”的消融。此外，同期同条件的外部单 bash 脚手架 `mini-SWE` 在 DeepSWE v1.1 上拿到更高的 `74.2`，在 TB 2.1 上拿到 `90.3`，同样说明差异来自整套 Harness 耦合效应而非单纯工具个数。

### 可动手小练习（30 分钟）

选定你当前团队常用的 15–20 条真实编码/排障任务，做一次低成本双轴实验设计（可先小样本跑 5 题验证管线）：
1. **锁死环境与版本号**：在实验记录单中强制写入 Harness 精确版本号（借鉴表 5）、实际发送给模型的完整 Tool Schema JSON 快照、网络策略、`max_steps` 与缓存清理清单（`node_modules`、`__pycache__`、`.git`）。
2. **双轴对照**：固定同一脚手架，先跑 `effort = 50 / 75 / 100` 三档（记录 Pass@1、平均输出 Token、端到端墙钟耗时与超时数），画出你自己的“图 11”，检验到底该把日常默认值定在 `75` 还是更低；再额外固定 `effort=75` 对比“默认多工具” vs “仅保留 Bash/文件编辑”单变量开关，注意**保持系统提示其余段落完全一致**。
3. **写出一页结论**：回答两个问题——（a）哪一档位于成本-质量拐点？（b）若发现删减工具并无显著提升，或者某档位出现“Token 暴涨但分数持平”，应该如何回写产品默认配置与评测门槛？

---

## 9. 2026-12 终局回望校准

> **时间核准**：PDF 印记 `arXiv:2609.19969v1 [cs.CL] 17 Sep 2026`（较估日 `2026-11-18` **早 62 天**），实早于 `DS-18` 2 天、早于 12 月 `DS-04`/`DS-19` 三个月。不纠偏日期会倒置邮箱演化方向。

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **按复用尺度物理分层 KV**：长尾 Global KV 留 SSD（`≥72h`），分钟级 SWA 进每机 `10%` DRAM 池 + `n_win=128` 有界重放，压至 **`890 B/tok`**（V4-Flash 的 `1/4`）。寿命差异悬殊的状态不应混放同一介质。
2. **后训练重在三元组产线而非算法微调**：报告坦承「零算法创新」，全押 `(problem, environment, verification)` 自动化造题与异步调度，已被四家实践普遍印证。
3. **评测与防作弊下沉 OS 与快照层**：表 5 实测仅换 Claude Code 小版本即抖 `1.4 pt`；`DSec` 靠 `sub-NUMA`/`SCHED_IDLE`/`core scheduling` 控噪声，断网去历史后仍现反编译 Ubuntu 核心包。锁 Schema、强隔离与带外验证是硬标配。
4. **Effort 收益前载，默认 `high (75)`**：图 9 显示 `60–80` 档拿回大半收益、预算不足 Max 一半；冲 `100` 轨迹涨 `1.6–1.8×`。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

作为 **T3 前沿底座**，`DS-17` 推翻两条 2024–2025 旧教条：**①「1M 上下文必被 KV 拖垮、恢复须逐位等价」**（改写为 CED/CSA2/FP4/有界重放）；**②「Effort 越高代码越准」**（图 11 证伪）。但其多项结论仍带模型、脚手架与成熟度前提：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
| --- | --- | --- | --- |
| `durable peer mailbox` 唤醒队友（§5.3.5） | `09-17` 论文实验版 `Agent Team` | **收敛简化**：12 月 `DS-19` 改普通 subagent 消息，旧邮箱仅兼容解码；改板不唤醒，CAS/唤醒/锁正交 | [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) |
| 多 Agent 限时曲线（`PB 8h 30.04% vs 20.39%`） | 172 黄金题、限时、协作 RL 训练 | **初步实验**：缺等成本与去 RL 消融、未计复核税；`12h` 回落未披露，禁作默认路由 | [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md)、[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| 同名 `Minimal` 胜 `Standard/PTC`（表 4） | 附录 B.1 仅 `bash`，提示同步切 | **漂移+混杂**：`DS-01`（8 月）含 `bash`+`str_replace_editor`；禁归因于单删工具 | [DS-01](../deepseek/DS-01-dsh-everything-is-plugin.md)、[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| `SWA Bounded Replay` 无退化（§3.2.2） | 有限内测，容许命中位置微漂 | **条件成立**：强审计/比特级复现场景有隐含风险，须将命中位置纳入回归 | [DS-15](../deepseek/DS-15-paper-deepseek-v4.md) |
| `890 B/tok` 与追平前沿（Table 3） | 自有集群估算；标准榜单趋饱和 | **需重测**：`TB 4.0`（`31.2` vs `Opus-5 51.8`）仍差显著；缺端到端 TTFT/TPOT 与美元账 | [DS-04](../deepseek/DS-04-deepseek-v4.1-flash-1214.md)、[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |

**下代模型升级必重测**：① 新权重与并行调用下（`DS-04`）重扫 `effort` 拐点；② 锁提示做单变量工具消融；③ 补等成本、去协作 RL 消融；④ 实测 `10%` DRAM 池命中率与 Bounded Replay 尾部误差。

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

本厂演进详见 [DeepSeek 体系纵深报告](../../vendors/04-DeepSeek-体系纵深与全栈演进.md)。

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
| --- | --- | --- | --- |
| [Anth-22 · 何时将子 Agent 并回主循环](../anthropic/Anth-22-fold-subagents-into-main-loop.md) | Anthropic · `2026-10-22` | **强反例**：5 类失效（单主循环快 `~2×`），仅留 3 判准；`DS-17` 仍测同题协作 | 先测单主循环；仅重型可并行长题开多 Agent |
| [Anth-21 · 解除 Agent Harness 旧枷锁](../anthropic/Anth-21-unhobbling-agent-harnesses.md) | Anthropic · `2026-12-08` | **共识**：停用外挂垫片、转原生 thinking+`effort` | 把旋钮诚实标为预算而非准确率 |
| [OAI-08 · 提示词缓存进阶](../openai/OAI-08-prompt-caching-201.md) | OpenAI · `2026-03-25` | **互补**：`OAI-08` 谈计费折率（`90%` 限 5.6 前）；`DS-17` 谈物理 KV | 拆开「API 折率」与「存储压缩」核算 |
| [MiniMax-01 · 效率导向 Harness 工程](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) | MiniMax · `2026-12-08` | **标尺审计**：三分母五口径与预注册 `ε`，暴露缺等成本账 | 并报失败留分母的 `τ/C_cost/墙钟/人工` |
| [DS-19 · DSH 架构手册（133 篇）](../deepseek/DS-19-dsh-architecture-handbook.md) | DeepSeek · `2026-12-17` | **厂内收敛**：普通消息替持久邮箱，增持久化未确认错误 | 按 12 月实现契约分治 CAS/唤醒/锁 |

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

#### Pass-1 四条「待跨篇复核问题」终局解答
1. **持久邮箱演进（`DS-17` vs `DS-19`）**：纠偏后 `DS-17` 早于 `DS-19` 三个月。`DS-19` 将通信改为普通 subagent 消息，旧邮箱仅兼容解码、改板不唤醒队友，并补根 Session 独占 `setEnabled` 与 `TEAM_TASK_PERSISTENCE_UNCONFIRMED`。但 `DS-19` 未披露收敛是否源于线上死锁，证据仅支持「解耦 CAS/唤醒/锁」。
2. **四家 `effort` 旋钮校准**：DeepSeek 用标量 `b`+指数惩罚映射 `low/high/max`（延续至 `DS-04`）；Anthropic（`Anth-21`）转向原生 thinking+`effort`；Google Cloud（`Goog-03/08`）侧重企业成本/打扰预算；OpenAI 截至 `OAI-08` 未公布类似图 11 的非单调曲线。共识为**默认中高档、诚实标注预算属性**。
3. **KV 压缩与缓存经济学汇合**：`OAI-08` 红利来自计费折率与路由亲和（限 5.6 前），`DS-17` 来自物理层压缩；`Bounded Replay` 的命中位置漂移印证云 API 均未承诺比特级一致，须视作通用回归风险。
4. **等成本与 `ProgramBench 12h` 回落**：至年底**全库仍无同口径等成本及去协作 RL 消融**。`MiniMax-01` 与 `Anth-22` 强化「限时赢 ≠ 总账赢」；`12h` 双回落精确分值与根因仍未披露，**保持悬案标注**。

#### 升级后「一全两精」与母稿落位
- **01-全景全书**：[1.4](../../../docs/01-全景全书.md#sec-1-4) · [1.5](../../../docs/01-全景全书.md#sec-1-5) · [4.1](../../../docs/01-全景全书.md#sec-4-1) · [6.4](../../../docs/01-全景全书.md#sec-6-4) · [8.4](../../../docs/01-全景全书.md#sec-8-4)
- **02-产品精要**：[9.2](../../../docs/02-产品精要.md#sec-9-2)
- **03-工程精要**：[4.1](../../../docs/03-工程精要.md#sec-4-1) · [5.3](../../../docs/03-工程精要.md#sec-5-3) · [7.2](../../../docs/03-工程精要.md#sec-7-2)
- **综合母稿**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

#### 互动模块：「Effort × 脚手架 × 成本」双轴反转模拟器
- **用户操作**：拖动 `b ∈ {25,50,75,100}` 滑块，切换单题推理（Fig 12）vs 编码脚手架（Fig 11）与单 Agent vs `Agent Team`（1h/8h/12h），并勾选「计入未披露 Token/复核税」。
- **观察到的认知反转**：滑至 `100` 时推理曲线平滑上升，编码曲线却停滞回落、成本飙涨 `1.6–1.8×`；勾选等成本与复核税后，原本 `8h` 领先的 `Agent Team` 柱条收缩甚至反转。
