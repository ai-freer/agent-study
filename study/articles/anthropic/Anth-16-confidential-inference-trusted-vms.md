---
id: "Anth-16"
vendor: "Anthropic"
title_zh: "用可信虚拟机保护推理数据"
title_en: "Confidential Inference via Trusted Virtual Machines"
published_at: "2025-06-18"
era: "E1 (2024.09–2025.06)"
kind: "engineering"
domains:
  - "D7-安全沙盒与授权遏制"
official_url: "https://www.anthropic.com/research/confidential-inference-trusted-vms"
raw_path: "raw/anthropic/16-confidential-inference-trusted-vms.md"
assets_count: 1
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-16 · 用可信虚拟机保护推理数据

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 用可信虚拟机保护推理数据 |
| 英文原题 | Confidential Inference via Trusted Virtual Machines |
| 厂商 / 合作方 | Anthropic（配套技术报告与 Pattern Labs 合作发布） |
| 发布日期与代际 | `2025-06-18` · `E1 (2024.09–2025.06)` |
| 资料类型 | `engineering`（早期研究预览与架构草图，附完整 PDF 报告） |
| 架构域 | `D7-安全沙盒与授权遏制` |
| 官方原文外链 | [https://www.anthropic.com/research/confidential-inference-trusted-vms](https://www.anthropic.com/research/confidential-inference-trusted-vms) |
| 本地原文链接 | [原文](../../../raw/anthropic/16-confidential-inference-trusted-vms.md) |
| 本地附件 / 图表 | [16-00.webp](../../../raw/anthropic/assets/16-00.webp)（1 张概念封面拼贴图，无内嵌技术架构图） |
| 现行三书映射 | `01-全景全书`：[§7.5](../../../docs/01-全景全书.md#sec-7-5 "7.5 机密推理（Confidential Inference）：面向高敏数据与权重防窃的硬件信任链")（另见总表与章引） · `02-产品精要`：[≈§6.2](../../../docs/02-产品精要.md#sec-6-2 "2. 四级渐进授权，按后果划分")（正文无显式引用） · `03-工程精要`：[§6.1](../../../docs/03-工程精要.md#sec-6-1 "6.1 把能力边界画在真正有执行权的地方") |

---

## 1. 30 秒导读与问题语境

每天有数百万用户将专有代码、商业机密等敏感数据交给 Claude 处理。过去，这类隐私与安全承诺主要依赖制度和运营层面的「值得信任」（warranted trust）。Anthropic 与 **Pattern Labs** 联合发布的这份研究报告及其导读文章，试图把这种信任推进到**「密码学可保证」（cryptographically guaranteed）**的层面：让敏感数据在除真正参与计算的瞬间之外全程保持加密，并且即便在必须解密的那一刻，也只允许运行在**高度受限、可密码学验证**的环境内部。

原文把引入**机密推理（Confidential Inference）**的动因明确拆成两条线：

1. **模型权重安全（Model Weight Security）**：应对能力不断增强的威胁行为体（引用 RAND 报告《Securing AI Model Weights》），把机密推理作为前沿模型权重防窃体系中的一个组件。
2. **用户安全（User Security）**：向用户证明其敏感输入数据受到机密保护，仅在可证明可信的服务器内可读。

同时，作者在开篇就给出了非常克制的定性说明：**这只是一份旨在发起讨论的早期研究草图**（*"just a sketch of our research to start a conversation"*），目前尚处于早期阶段，无法预测未来会演进为哪些具体产品设计或正式功能。文章聚焦的是 **Inference Server（推理服务）** 的可信虚拟机拆分方案；对于同样重要的 **API Server（接口服务）** 安全，原文明确标注为「超出本文讨论范围」。

---

## 2. 原文核心架构与机制拆解

### 2.1 敏感明文的暴露点盘点

原文首先用一条清晰的数据面准则界定问题边界：**敏感数据除处理点外一律保持加密（encrypted everywhere except at the point where it's processed）**。围绕这一准则，两类敏感资产的明文（cleartext）暴露面并不相同：

| 敏感资产 | API Server（处理 Prompt、分词、API 主逻辑） | Inference Server（在硬件加速器上生成补全 Token） |
|---|---|---|
| **用户数据（User Data）** | **需要明文**（本文仅点明同样重要，未展开安全方案） | **需要明文**（本文核心聚焦点，限制在 Trusted Loader 内） |
| **模型权重（Model Weights）** | **不需要接触** | **唯一明文暴露点**（加密存储，仅在 Trusted Loader 解密且永不离开） |

这张对照表直接解释了为何原文选择从 Inference Server 下手：它既是用户数据流向模型内部的必经节点，又是前沿模型权重唯一必须以明文参与计算的节点；而且与业务逻辑高频变更的 API Server 相比，其安全核心具备被极度压缩的可能。

### 2.2 「非可信推理服务 + 极简可信加载器」的拆分架构

为什么不直接把整套 Inference Server 放进硬件机密计算环境？原文给出了两个现实工程制约：

1. **加速器硬件生态尚未全面就绪**：并非所有 AI 硬件加速器（accelerators）目前都完整支持机密计算。
2. **服务端代码体积大、变更频繁**：Inference Server 的大部分逻辑迭代迅速，若将其整体纳入可信边界，每次更新都会扩大审计面与出错面。

因此，Anthropic 探索的折中架构是在 Hypervisor（虚拟机监视器）隔离下，把 Inference Server 一分为二：

- **非可信侧（Untrusted Side）**：承载绝大部分常规 Inference Server 代码，可以频繁迭代、承担调度与编排职责；它可以向可信侧发起调用，但**无法接触解密后的数据，其自身改动也不应影响整体系统的保密性**。
- **可信侧（Trusted Side）**：一个极简、独立于 Hypervisor 隔离虚拟机中的安全 **「模型加载与调用器」（model loader and invoker，即 Trusted Loader）**。它对外向 Inference Server 伪装成一个**与模型架构细节解耦的「虚拟加速器」（virtual accelerator）**。

Trusted Loader 只做两件极其简单的事：

1. 接收加密数据，在自身边界内解密并送往硬件加速器；
2. 触发加速器执行计算，将结果重新加密后返回给调用方。

为了锁死能在「虚拟加速器」上运行的程序集合，原文引入了供应链签名门控：**该虚拟加速器只接受经由安全持续集成（Secure CI）服务器签名的程序**，从而确保任何实际被执行的程序代码都经过了**多名工程师的人工审查（reviewed by multiple engineers）**。

据此，原文给出了一条清晰的安全不变量：**只要 Trusted Loader 本身被正确运行，无论系统其余部分（非可信侧）发生什么行为，保密性要求都能得到满足。** 于是，整个安全论证的重心就从「证明整套推理栈无漏洞」收缩为「密码学证明这个极小的 Trusted Loader 确实按预期运行」。

```mermaid
flowchart LR
    Client["客户端 / 调用方"] -->|"1. 传输前已加密的请求"| API["API Server\n(明文点 1: 解密、分词、重加密)\n[安全性超出本文范围]"]
    API -->|"2. 加密请求"| InfSrv["Inference Server 主体\n(非可信侧 · 高频迭代)"]

    subgraph Host["物理宿主机 / 计算节点"]
        subgraph UnVM["非可信环境"]
            InfSrv
        end
        subgraph TVM["独立可信虚拟机 (Hypervisor 隔离)"]
            Loader["Trusted Loader\n(对外接口: 虚拟加速器)\n(明文点 2: 解密并调用)"]
            TPM["TPM\n(硬件信任根 · 度量启动)"]
        end
        Accel["硬件加速器\n(当前共享加密内存仍不成熟)"]
    end

    CI["安全 CI 服务器\n(多工程师审查后签名)"] -.->|"仅允许签名程序运行"| Loader
    Weights["加密模型权重存储"] -->|"加密加载 · 解密后永不释放"| Loader
    KeySrv["Keyserver\n(最终信任裁决者)"] <-->|"远程证明校验 & 密钥释放"| TPM
    InfSrv -->|"仅传递密文与调用"| Loader
    Loader <-->|"明文数据与计算调用"| Accel
    Loader -->|"3. 加密补全结果"| InfSrv
    InfSrv -->|"4. 回传加密结果"| API
    API -->|"回传调用方"| Client
```

### 2.3 可信环境的三项必备特性与 TPM 证明链

要让「Trusted Loader 正确运行」从口头假设变成可验证事实，技术报告要求该机密计算环境具备三项特性：

| 编号 | 环境特性 | 安全目的 | 原文交代的当前实现成熟度 |
|---|---|---|---|
| 1 | **硬件隔离的加密内存（Encrypted memory）** | 抵御部分物理攻击与恶意 Hypervisor | **存在现实缺口**：将加密主机内存安全共享给硬件加速器的特性目前仍未成熟。过渡期内需依赖计算供应商维护物理数据中心与 Hypervisor 软件安全。 |
| 2 | **禁用调试功能（Disabled debugging features）** | 防止运维、攻击者通过调试接口直接读出内存明文 | 可通过成熟机密计算实践实现，并纳入启动度量证明。 |
| 3 | **运行正确代码的密码学证明（Cryptographic proof）** | 证明隔离配置正确、调试已关闭、代码已签名审查 | 以 **TPM（可信平台模块）** 为硬件信任根，通过度量启动与远程证明实现。 |

具体的信任链条由 **TPM → Attestation Hash → Keyserver** 串起：

1. **度量启动（Measured Boot）**：在启动过程的每一个阶段，TPM 都会度量当前加载的组件状态，最终汇聚输出一个代表启动结果的哈希值（hash）。
2. **构成证明（Attestation）**：该哈希值充当密码学证明，向外部证实三件事同时成立——Loader 服务器按预期方式处于隔离状态、正在运行经签名与审查的代码、已按配置禁用相关调试功能。
3. **条件控钥（Key Release）**：**Keyserver（密钥服务器）** 校验这份证明，**仅当接收方证明自身满足安全要求时才释放解密密钥**。

原文点明了一个常被忽视的治理事实：**「某个环境是否可信」的最终裁决权落在 Keyserver 手中。** 为进一步提升单条数据的保密保证，Anthropic 也在探索让**外部第三方验证可信代码并托管独立 Keyserver** 的模型。

```mermaid
sequenceDiagram
    participant Loader as "Trusted Loader VM"
    participant TPM as "TPM (硬件信任根)"
    participant KS as "Keyserver"
    participant CI as "安全 CI 服务器"
    participant Client as "调用方"
    participant API as "API Server"
    participant Inf as "Inference Server (非可信侧)"
    participant Acc as "硬件加速器"

    Note over Loader,KS: 阶段 A：启动度量与条件控钥
    Loader->>TPM: 逐阶段启动度量 (隔离配置 / 禁用调试 / 已审查代码)
    TPM-->>Loader: 生成最终度量哈希 (Attestation)
    Loader->>KS: 提交远程证明 (Attestation)
    KS->>KS: 校验哈希是否匹配预期可信状态
    KS-->>Loader: 验证通过，释放解密密钥 (解密权重与请求用)

    Note over CI,Loader: 阶段 B：程序加载约束
    CI-->>Loader: 仅接受经多工程师审查并由安全 CI 签名的程序

    Note over Client,Acc: 阶段 C：单次用户请求端到端流转
    Client->>API: 发送加密请求 (到达 Anthropic 服务器前已加密)
    API->>API: 解密、处理 (如分词)、再加密
    API->>Inf: 传递加密请求
    Inf->>Loader: 通过“虚拟加速器”接口转发密文
    Loader->>Loader: 解密请求 (明文仅在 Loader 内短暂出现)
    Loader->>Acc: 调用硬件加速器生成补全
    Acc-->>Loader: 返回补全结果
    Loader->>Loader: 重新加密补全结果
    Loader-->>Inf: 返回加密补全
    Inf-->>API: 透传/回传加密结果
    API-->>Client: 经 API Server 返回调用方
```

### 2.4 面向未来前沿模型的安全扩展与硬件诉求

在「Future directions」与「Conclusions」两节中，原文进一步提出了三项演进方向：

- **明文权重节点的出向带宽限制（Egress bandwidth limitations）**：在持有明文模型权重的服务器上叠加额外的出口带宽约束（链接到 Anthropic 的 ASL-3 防护启示录），压低大规模权重在极短时间内被窃取外传的风险。
- **推理前安全分类器签名门控（Safety classifier signature gating）**：未来可要求必须持有安全分类器出具的签名，Trusted Loader 才允许执行对应推理调用。
- **芯片级硬件信任根（Hardware root of trust attached to the accelerator）**：呼吁尚未支持机密计算的加速器厂商（以 NVIDIA H100 GPU 机密计算方案为已先行例）把机密计算能力直接集成进芯片内部，从而大幅缩小整个系统的信任边界（trust boundary）。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：`Anth-16` 是一篇**概念与架构研究预览博客**（配合与 Pattern Labs 合著的技术报告），**原文正文不包含任何定量基准测试、吞吐/延迟损耗数据、安全攻防成功率或实测对照实验**。下表如实记录原文提供的工程事实、流程步骤与结构性案例，避免伪造量化指标。

| 实验 / 案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| **无定量性能/安全实验** | 原文为研究草图，未报告 TPS、TTFT、内存加密开销、虚拟机切换延迟或红队拦截率 | 无 | 原文未提供任何实测数值 | 全文 | 不可据此推断 Trusted VM / 虚拟加速器带来的线上延迟或成本增幅，也不可断言已上线生产 |
| **Inference Server 信任拆分设计** | 架构案例：将推理服务分为非可信主体与 Hypervisor 隔离的 Trusted Loader VM | 传统将整套推理服务置于同一信任域的做法 | 定义了「虚拟加速器」接口与「安全 CI 签名 + 多工程师审查」门控；强调只要 Loader 正确运行即可维持保密不变量 | `## Inference service` | 为「正在基于该设计构建」（*"working on a system based on this design"*）的探索方案，非 GA 承诺 |
| **用户请求 4 步加密流转模型** | 端到端数据生命周期说明（非实测轨迹） | 传统全链路明文处理 | 明确 4 步：到达前加密 → API Server 解密/处理/再加密 → Inference Server 全程持密文、仅 Loader 解密 → 补全结果在 Loader 加密后经 API Server 返回 | `## Conclusions` | 第 4 步未明说 API Server 是否对补全结果再次解密（如用于流式计费/后处理/审查），仅表述为 *"passed back through the API server to the caller"* |
| **模型权重保护路径** | 静态与推理态权重生命周期说明 | 与用户请求双明文点对照 | 权重仅在 Inference Server 的 Trusted Loader 内解密，**永不从 Loader 释放**；API Server 不接触权重 | `## Inference service`、`## Conclusions` | 当前仍受限于主机加密内存与加速器共享机制未成熟，过渡期需信任数据中心与 Hypervisor 安全 |

### 3.2 原文图表与本地资产索引

| 本地资产路径 | 类型与体量 | 图面内容与在原文中的作用 | 信息局限 |
|---|---|---|---|
| [16-00.webp](../../../raw/anthropic/assets/16-00.webp) | WebP 封面拼贴图（约 119 KB） | 三格编辑视觉插画：左上角为浅蓝底黄铜钥匙（象征解密密钥与 Keyserver 控制）、左下角为黑白交错编织格纹（象征加密数据/矩阵计算）、右侧为青色建筑结构蓝图（象征可信系统与架构设计）。 | **纯概念性封面配图**，不包含任何组件拓扑、协议字段、数据流或性能曲线；正文中无其他图表（技术细节托管在外部 PDF 报告中）。 |

### 3.3 重要外部链接与延伸资源

原文正文共引用 **7 个独立外部 URL**（不含站内目录导航），完整台账如下：

| 外部链接 | 标题 / 归属 | 原文引用语境与作用 |
|---|---|---|
| [Confidential_Inference_Paper.pdf](https://assets.anthropic.com/m/c52125297b85a42/original/Confidential_Inference_Paper.pdf) | Anthropic & Pattern Labs 联合技术报告（PDF） | 文内引用 3 次的核心一手文献，承载博客正文省略的机密推理完整技术细节。 |
| [https://www.patternlabs.co/](https://www.patternlabs.co/) | Pattern Labs 官网 | 联合发布本报告的合作研究机构。 |
| [https://trust.anthropic.com/](https://trust.anthropic.com/) | Anthropic Trust Center | 支撑开篇「数百万用户将敏感信息托付给 Claude」的现有信任与合规背书入口。 |
| [Securing AI Model Weights (RRA2849-1)](https://www.rand.org/pubs/research_reports/RRA2849-1.html) | RAND 研究报告 | 解释「模型权重安全」面临的高能力威胁行为体背景。 |
| [activating-asl3-protections](https://www.anthropic.com/news/activating-asl3-protections) | Anthropic ASL-3 防护启用公告 | 在 `Future directions` 中佐证「对持有明文权重的服务器施加以出向带宽限制」的思路。 |
| [Confidential Computing on H100 GPUs](https://developer.nvidia.com/blog/confidential-computing-on-h100-gpus-for-secure-and-trustworthy-ai/) | NVIDIA 开发者博客 | 在 `Conclusions` 中作为「部分芯片设计商已经开始将机密计算集成至硬件加速器」的正面参照案例。 |
| [https://www.anthropic.com/jobs](https://www.anthropic.com/jobs) | Anthropic 招聘页 | 文末 `Work with us` 招募 Security 与 AI Research and Engineering 方向人才。 |

---

## 4. 产品与 UX 视角提炼

尽管 `Anth-16` 是一篇偏底层安全的工程研究稿，它对面向企业与高敏场景的 AI 产品设计仍有三条很直接的启示：

1. **把「信任承诺」从法务口吻拆分为可核验的技术承诺**：原文有意区分 *warranted trust*（基于制度与声誉的信任）与 *cryptographically guaranteed*（基于密码学证明的保证）。在面向代码、金融、法务或商业战略客户时，产品文案不应笼统宣称「我们绝对加密、绝对不看」，而应明确说明哪些环节是政策约束、哪些环节有硬件证明背书。
2. **诚实呈现「加密流转」中的中转明文点，切忌把局部机密推理包装成端到端加密（E2EE）**：原文明确承认用户 Prompt 在 **API Server** 仍会经历「解密 → 分词处理 → 再加密」，而且 API Server 的安全并未在本方案范围内闭环。产品面向客户绘制数据流说明页时，如果隐去分词/API 层的明文处理或云厂商 Hypervisor 过渡期假设，一旦遭遇安全审计就会透支信誉。
3. **预留「第三方校验与独立密钥托管」的企业信任选项**：原文提出 *"other parties validate the trusted code and manage independent keyservers"*。这意味着在超高敏行业的产品演进中，密钥裁决权本身可以成为差异化的产品边界——谁掌控 Keyserver、谁签署被允许加载的程序，直接决定了客户是否「必须无条件信任模型厂商」。

---

## 5. 工程与生产落地提炼

把原文的设计理念抽离出来，可以得到 5 条可复用的推理基础设施与高敏系统安全设计准则：

1. **极小化 TCB（可信计算基），把高频迭代逻辑留在非可信侧**：不要试图把整套推理框架、调度器、插件与业务路由都塞进机密计算边界。像原文那样把不可变的数据加解密、调用与权重管理下沉为极小的 **Trusted Loader**，才能既维持工程迭代速度，又让安全审计保持在可控规模。
2. **用「模型架构无关」的抽象接口稳住安全边界**：Trusted Loader 以 **virtual accelerator** 形态暴露给 Inference Server，刻意对模型架构细节保持无感（agnostic）。这样一来，更换模型架构或升级推理优化策略时，不必频繁重写并重新审计最底层的可信加载器。
3. **把供应链审查绑定到运行时加载门控**：安全 CI 服务器 + 多工程师审查 + 程序签名验证，把「组织研发流程」直接变成了「运行时硬约束」——未经多人审查签名的程序根本进不了可信加载器。
4. **把「证明」与「密钥」解耦，并把最终信任收口在 Keyserver**：TPM 负责度量启动并产生不可伪造的状态哈希，但真正决定「放不放行」的是外部 Keyserver。把准入逻辑集中在 Keyserver，可以自然支持密钥轮换、版本吊销以及未来的第三方独立托管。
5. **在 Loader 层预留策略扩展点，但承认过渡期的物理/Hypervisor 依赖**：设计上可为未来的出向带宽限流、安全分类器签名门控预留钩子；但部署文档必须写明——只要「加密主机内存 ↔ 硬件加速器」共享通道尚未实现硬件级保护，数据中心物理安全与 Hypervisor 加固就仍是不能撤掉的承重墙。

---

## 6. 原文局限、隐含前提与未决问题

逐段核读原文后，以下局限与隐含前提在 Pass 1 阶段必须原样标出：

1. **API Server 安全与明文暴露完全未覆盖**：对用户数据而言，API Server 是**第一个**解密点（负责把 Prompt 转成 Token 及大部分 API 请求逻辑）。即使 Inference Server 做到完美机密推理，只要 API Server 被攻破或被滥用，用户 Prompt 依然会以明文泄露。
2. **加密主机内存与加速器的安全共享尚未成熟**：原文坦承第 (1) 项硬件特性（encrypted memory）在跨 CPU 主机与加速器共享时 *aren't well established as of yet*，因此当前方案仍必须**信任计算供应商的物理数据中心与 Hypervisor 软件安全**，并未完全消除对云主机底层管理员的信任依赖。
3. **未涵盖性能、成本、容错与运维影响**：没有提供任何吞吐、延迟、跨 VM 拷贝、密文加解密、TPM 启动时延、Keyserver 高可用与故障恢复（Fail-closed vs Fail-open）的实测数据或架构细节。
4. **Keyserver 与安全 CI 的自身安全成为新的单点前提**：
   - 若 Keyserver 被入侵或配置了错误的预期哈希，远程证明防线瞬间瓦解；
   - 若安全 CI 服务器被攻破，或「多工程师审查」被合谋/绕过，恶意代码就能拿到合法签名并进入 Trusted Loader。
5. **输出回传路径的语义留白**：`Conclusions` 第 4 步写补全结果加密离开 Loader 后 *"passed back through the API server to the caller"*，但没有明确说明 API Server 在回传路径上是原样透传密文给客户端，还是需要再次解密用于安全审核、计费统计、格式化或流式转发。
6. **未讨论侧信道、推理时序与模型蒸馏/输出窃取**：方案保护的是静态与内存中的权重及请求密文，并未声称能阻断基于输出分布的提示攻击或微秒级硬件侧信道。此外，出向带宽限制与安全分类器签名门控仍停留在 `Future directions` 构想阶段。
7. **关键实现细节外置于外部 PDF**：本文为导读博客，许多底层设计细节（如远程证明协议格式、密钥生命周期、Threat Model 精确定义）需查阅文中链接的 Pattern Labs 联合 PDF 报告才能核实。

---

## 7. 对照现有「一全两精」的覆盖度核查

基于对三书命中位置的直接核验（`01-全景全书.md` [L782](../../../docs/01-全景全书.md#L782)、[L859–L866](../../../docs/01-全景全书.md#L859-L866)、[L1081](../../../docs/01-全景全书.md#L1081)；`02-产品精要.md` [L275–L287](../../../docs/02-产品精要.md#L275-L287)；`03-工程精要.md` [L423](../../../docs/03-工程精要.md#L423)），核查结果如下：

### 7.1 现有三书已覆盖要点

- **`01-全景全书`（[§7.5](../../../docs/01-全景全书.md#sec-7-5)）**：
  - 准确提炼了「极简可信边界（Trusted Loader vs 非可信推理服务）」的核心思路。
  - 完整涵盖了 TPM 度量启动（Measured Boot）、远程证明（Remote Attestation）以及外部 Keyserver 校验代码哈希后才释放密钥的主干链条。
  - 指出了保护对象同时包含用户提示词、模型输出与模型权重。
  - 点出了 Keyserver 与硬件供应链仍需假设可信，以及向 GPU 硬件信任根演进和叠加出向带宽限制的方向。
- **`03-工程精要`（[§6.1](../../../docs/03-工程精要.md#sec-6-1)）**：
  - 给出了极其精准的**职责边界定性**：明确指出 `Anth-16` 回答的是「什么环境有资格拿到敏感材料」，而不是「这位客户是否批准发送」，强调采购更强的计算隔离不能弥补业务层缺失的动作权限。
- **`02-产品精要`**：
  - 索引中将其映射为 `≈6.2`（四级渐进授权），但正文未显式提及 `Anth-16`；§6.2–§6.3 中关于「如实反映附件真实数据路径、避免用按钮文案掩盖原图外传」的产品原则在精神上与原文的诚实边界相呼应。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · 建议位置：§7.5（口径修正 — 存在轻微过度承诺）**
   - **现状问题**：L864 写道 *"确保用户提示词、模型输出与模型权重仅在受保护内存边界内解密，**连云主机管理员也无法窥视**"*。
   - **核查发现**：原文明确提醒，由于**加密主机内存与加速器的安全共享机制目前仍不成熟**，过渡期内**仍需依赖计算供应商维护物理数据中心与 Hypervisor 软件安全**（L73）。直接写「连云主机管理员也无法窥视」而不在同句附带该过渡期前提，容易把研究目标误读为当前架构已达成的保证。
2. **`01-全景全书` · 建议位置：§7.5（机制遗漏）**
   - 遗漏了 Trusted Loader 对外暴露为**与模型架构无关的「虚拟加速器」（virtual accelerator）**这一关键接口设计，也遗漏了其**仅接受经安全 CI 服务器签名、经过多名工程师审查的程序**这一供应链门控。
3. **`01-全景全书` · 建议位置：§7.5（边界与演进细节遗漏）**
   - 未点明用户数据的**两个明文暴露点**（API Server vs Inference Server），也未标注 **API Server 安全被原文明确划出范围**；
   - 未提及本稿系 Anthropic 与 **Pattern Labs** 联合发布的**早期研究草图**（且无实测性能数据）；
   - `演进方向`漏掉了**「要求安全分类器签名才能执行推理」**与**「外部第三方校验代码并托管独立 Keyserver」**两项重要设想；
   - L865 提及的「防侧信道」在 `Anth-16` 原文中并未直接作为出向带宽限制的理由展开（原文出向带宽限制针对的是明文权重外泄）。
4. **`02-产品精要` · 建议位置：§6.2 或 §6.3 数据流说明旁（完全缺口）**
   - 正文零引用 `Anth-16`。建议补充两项产品化议题：(a) **「政策信任」与「密码学可保证」的话术区分**，避免把局部机密推理宣传为全链路 E2EE（因为 API Server 仍需明文处理 Prompt）；(b) 面向高敏企业客户时，是否提供**第三方校验与独立密钥托管**的透明度/控制面板选项。
5. **`03-工程精要` · 建议位置：§6.1（写浅，可补实操检查清单）**
   - 目前只有 L423 四句话的原则性定性，未展开 `Anth-16` 中可迁移的工程模式：如何用「虚拟加速器」类抽象隔离高频变更服务与极简 TCB、如何用安全 CI 多人审查签名卡住加载入口、以及评估机密计算方案时必须核查的**硬件交接缺口（CPU ↔ Accelerator 内存共享）**与**上游明文层（API Server 分词）**。

---

## 8. 互动学习素材雏形

### 反例场景：把「机密推理」当成「全链路零泄密与业务免审」

某金融科技团队采购了采用类似 `Anth-16` 架构的推理节点（有 Trusted Loader VM、TPM 远程证明与 Keyserver 控钥），随后在对外白皮书里宣布：*「客户提交的尽调材料连云厂商、模型厂商内部人员都绝对看不到，因此业务网关无需再做敏感字段脱敏和外发审批。」*

**哪里出了错？** 至少踩中三个原文明确点出的断点：
1. **API Server 明文断点**：用户的原始 Prompt 在到达 Inference Server 之前，已在 API Server 被解密、分词并执行 API 逻辑，而 API Server 安全并不在 Trusted Loader 的保护范围内；
2. **CPU ↔ 加速器过渡期断点**：只要加密主机内存与加速器的安全共享尚未成熟，方案仍依赖计算供应商维护物理数据中心与 Hypervisor 安全，不能无条件宣称「连云厂商都绝无可能窥视」；
3. **机密性 ≠ 授权控制**：即便推理环境密码学可信，也无法阻止业务层误发数据或越权调用——机密推理保护的是「不被未授权环境读到」，不替代业务层的脱敏与动作审批。

### 证据判断题

**题目**：阅读 `Anth-16` 后，下面哪项说法能被原文证据直接支持？

- **A.** 基于 Trusted Loader 的架构已经把大模型推理的端到端延迟损耗控制在可接受的个位数百分比范围内。
- **B.** 如果推理服务器上的非可信主体代码被替换或出现缺陷，只要 Trusted Loader 按预期正确运行，模型的机密性要求依然得到满足。
- **C.** 目前所有主流 AI 硬件加速器都已经完善支持与主机共享加密内存，因此不再需要依赖数据中心物理安全和 Hypervisor 软件安全。
- **D.** 引入机密推理后，API Server 不再需要接触任何用户的明文 Prompt。

<details>
<summary>查看答案与解析</summary>

**正确答案：B。**

- **B 正确**：原文 `## Inference service` 明确表述：*"should the loader be run correctly, our confidentiality requirements are met no matter what the rest of the system does."*（前提是 Trusted Loader 本身经过签名审查且由 TPM/Keyserver 证明正确运行）。
- **A 错误**：原文是早期研究预览草图，**未提供任何延迟、吞吐或开销实测数据**。
- **C 错误**：原文 `## Trusted environment` 明确指出，加密主机内存与加速器共享的特性**目前仍未成熟**，过渡期内仍需依赖计算供应商维护物理数据中心与 Hypervisor 安全。
- **D 错误**：原文明确列出用户数据的**两个**明文处理点，其中第一个就是 **API Server**（处理 Prompt、分词与 API 主逻辑）。
</details>

### 可动手小练习：画出你自家 AI 服务的「明文暴露图」

拿出你目前负责或熟悉的一个 LLM / Agent 应用（任意场景：客服、代码助手、文档总结等），在白纸或 Mermaid 里按以下 4 步做一次 **10 分钟信任边界审计**：
1. 标出**所有会接触明文用户数据**的组件（客户端、网关、API Server、分词/预处理、记忆库/向量库、推理节点、日志/监控、第三方工具）；
2. 标出**所有会接触敏感业务资产**（如私有模型权重、系统提示词、企业密钥）的组件；
3. 为每个组件打标签：**`高频变更`** 还是 **`稳定极简`**？并圈出最适合下沉成「Trusted Loader 式极简 TCB」的 1 个边界；
4. 写下 2 条当前无法消除的「过渡期信任假设」（例如：仍信任某云厂商 Hypervisor、仍依赖内部 CI 不被攻破、某审计日志管道仍记录明文），明确它们需要哪些补偿控制。

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

作为 `E1` 时期 Anthropic 唯一聚焦硬件信任根的早期研究草图，`Anth-16`（`T2`）沉淀的四条原则经受住了 2026 年跨厂检验：

1. **极简可信计算基（TCB）拆分**：将高频迭代的非可信推理主体与极简、可独立审计的 `Trusted Loader` 分离（对外暴露为模型无关 `virtual accelerator`），以最小审计面承接核心解密职责；这与跨厂「控制面与执行面解耦」原则高度同构。
2. **「环境证明」取代「口头信任」**：把安全承诺从制度上的 *warranted trust* 推向 TPM 度量启动、远程证明与 Keyserver 条件放行的密码学链条；对应到执行沙盒层，即 [Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) 的 Titan/IPU 硬件根与实例绑定授权。
3. **机密性 ≠ 授权控制**：原文仅回答「什么环境有资格解密数据与权重」，不回答「本次动作是否获批」，也不替代运行态隔离。这一职责分层在 [Anth-15](../anthropic/Anth-15-how-we-contain-claude.md) 与 [03-工程精要 6.1](../../../docs/03-工程精要.md#sec-6-1) 中成为铁律。
4. **诚实划界**：原文主动标出 API Server 首处明文分词与主机↔加速器共享加密内存两处未解前提，避免把局部防线包装为全链路 E2EE。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

2025–2026 年全库演进并未推翻 `Anth-16` 的硬件证明方向，而是将其**严格收窄为「最底层高敏数据/权重防线」**：日常 Agent 防越界与防注入主力已下沉至 OS/microVM 沙盒、外置凭据代理与双层分类器；而 `Anth-16` 自身的过渡期与工程空缺截至 2026-12 仍未在归档内闭合。

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **机密推理防云管理员窥视** | 2025-06 草图；主机↔加速器加密内存共享尚不成熟 | **过渡期收窄**：未打通加速器加密内存前，仍须信任物理机房与 Hypervisor，禁作无条件 E2EE 承诺 | [01-全景全书 7.5](../../../docs/01-全景全书.md#sec-7-5)、[Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |
| **聚焦 Inference Server 即可保护用户数据** | 将 API Server（首处明文分词）明确划出范围 | **链路盲区保留**：未覆上游明文层，亦不防输出侧/白名单域外泄（如 Cowork Files API 借道） | [Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)、[OAI-01](../openai/OAI-01-unrolling-codex-agent-loop.md) |
| **纯靠硬件 VM 隔离即可保系统安全** | 仅防模型权重与请求密文被未授权环境读取 | **分层补齐**：不防提示词注入、越权动作与内核逃逸（`XFS_IOC_SWAPEXT` / DNS 隧道），须叠沙盒与网关 | [Anth-13](../anthropic/Anth-13-claude-code-sandboxing.md)、[OAI-11](../openai/OAI-11-dns-sandbox-escape.md)、[DS-18](../deepseek/DS-18-paper-dsec.md) |
| **Keyserver 与安全 CI 作为信任锚** | 单一或自建内部 Keyserver、多人审查签名流程 | **前提未消**：被攻破即整体失守；归档内未见第三方独立 Keyserver 落地或性能实测 | [Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目 | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [OAI-01 · 拆解 Codex 的 Agent 循环](../openai/OAI-01-unrolling-codex-agent-loop.md) | OpenAI · 2026-01-23 | **路径分歧**：服务端控钥的 `encrypted_content` + 无状态 ZDR vs 硬件 `Trusted Loader` + TPM 证明 | 合规降留存用 ZDR 加密项，防权重窃取/防运行态窥视须上硬件信任链 |
| [Goog-06 · Agent Compute Engine 的算力设计](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) | Google Cloud · 2026-10-23 | **纵深互补**：Titan/IPU 硬件根 + 零持久凭据 `microVM` + 离节点换票 vs 推理侧权重与请求解密保护 | 前者保「箱内失守无可窃」，后者保「推理节点可验证解密」；高敏场景可叠加 |
| [Anth-15 · 不同产品如何限制 Claude 的操作范围](../anthropic/Anth-15-how-we-contain-claude.md) | Anthropic · 2026-05-25 | **层次对齐**：三产品软件/VM 遏制 + `MITM` 防白名单外泄 vs 底层机密推理草图 | 按用户与爆炸半径选层，别把机密 VM 当成业务授权替代品 |
| [OAI-11 · Agent 通过 DNS 联系外部聊天机器人的事件复盘](../openai/OAI-11-dns-sandbox-escape.md) | OpenAI · 2026-09-25 | **反例警示**：封 HTTP 漏 DNS `10.214.0.2` 逃逸；证「出向通路」漏口会架空上层防线 | 机密推理不能省掉出向限流、禁直连网卡与告警联动硬停机 |
| [DS-18 · DSec 论文](../deepseek/DS-18-paper-dsec.md) | DeepSeek · 2026-09-19 | **反例与对照**：4 级弹性沙盒隔离不可信代码与 GPU 池；曝 `XFS_IOC_SWAPEXT` 与 Socket 伪造 | 大规模训练/评测优先物理拆池与 AppArmor/eBPF，而非盲上昂贵全量机密 VM |

> 本厂纵深演进见：[Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)（`Anth-16` → `Anth-13` / `14` / `15` / `23` 四层防御展开）。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 遗留 4 问逐条解答**：
1. **与 `Anth-13`/`14`/`15`/`23` 的隔离层次对齐**：四层职责互补且无重叠——`Anth-16`（硬件机密层：验环境资格、护权重与密文）→ [Anth-13](../anthropic/Anth-13-claude-code-sandboxing.md)/[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)（OS/容器/VM 隔离层：限文件与出向；[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) 警示本地沙盒非安全边界）→ [Anth-14](../anthropic/Anth-14-claude-code-auto-mode.md)（模型分类器层：概率拦截 83% 过度积极动作、0.4% 误报）→ Deny/审批与业务网关（组织授权层）。截至 2026-12 归档，`Confidential Inference` 无后续工程落地或性能数据披露。
2. **与 `OAI-01` / `Goog-06` 横向对比**：[OAI-01](../openai/OAI-01-unrolling-codex-agent-loop.md) 走**协议级无状态加密**（`type=reasoning`/`compaction` 的 `encrypted_content`，服务端留密钥不留客户数据，仍须信任服务端）；[Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) 走**硬件根 + 离节点代理**（`virtio-vsock` + `SPIFFE` + 网关飞行换票，不存长期密钥，仍处内部 GA/外部待 Preview）；`Anth-16` 走**推理侧 Trusted VM + 远程证明**，独有目标是兼护模型权重，但缺 API Server 与共享加密内存闭合。
3. **API Server 明文盲区与行业演进**：截至 2026-12，本项目 68 篇归档内**尚无**公开工程实践把分词、提示词预处理或全栈推理完整纳入 NVIDIA H100/Blackwell GPU 机密计算；`Anth-16` 的加速器信任根呼吁仍停留在方向层面。
4. **配套 PDF 收录核对**：已核查 `raw/` 全目录，未收录 `Confidential_Inference_Paper.pdf`（仅存博客正文与封面图），故 Keyserver 协议细节与攻击面边界仍以外链 PDF 为准，不得在教材内自行补造参数。

**三书与综合落位**：`01-全景全书` [7.5](../../../docs/01-全景全书.md#sec-7-5) · `02-产品精要` [≈6.2 数据处理边界](../../../docs/02-产品精要.md#sec-6-2) · `03-工程精要` [6.1](../../../docs/03-工程精要.md#sec-6-1)｜[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

**互动模块点子**：
- **模块名**：「明文暴露点 X 光：打破『机密推理 = 全链路 E2EE』幻觉」
- **用户操作**：拖动一条含企业源码与 API Key 的 Prompt 沿「客户端 → API Server 分词 → 非可信推理服务 → Trusted Loader VM → 硬件加速器 → Keyserver → 外部工具」流转；逐一勾选「开启 Trusted Loader」「把 Keyserver 哈希改错 1 位」「在 API Server 注入日志窃听」「用合法白名单域外发补全」，实时点亮明文暴露节点与密钥放行灯。
- **观察到的认知反转**：① 即使 Trusted Loader 全绿灯，**API Server 分词节点仍亮红灯**（击破「局部机密推理 = 全链路零信任」宣传）；② **改错 1 位哈希即断钥停机**，直观理解 Keyserver 才是最终裁决点；③ **白名单外发不受机密 VM 阻止**，建立「硬件机密 × 沙盒隔离 × 业务授权」缺一不可的立体边界感。
