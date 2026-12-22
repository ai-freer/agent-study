---
id: "Goog-06"
vendor: "Google Cloud"
title_zh: "Agent Compute Engine 的算力设计"
title_en: "Inside Agent Compute Engine: Building the compute foundation for the agentic era"
published_at: "2026-10-23"
era: "E4 (2026.08–2026.12)"
kind: "engineering"
domains:
  - "D5-长程框架与运行时"
  - "D7-安全沙盒与授权遏制"
  - "D8-规模并发与无人值守"
  - "D9-效率与注意力经济学"
official_url: "https://cloud.google.com/blog/topics/ai-infrastructure/agent-compute-engine-deep-dive"
raw_path: "raw/google-cloud/goog-06-agent-compute-engine-deep-dive.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Goog-06 · Agent Compute Engine 的算力设计

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | Agent Compute Engine 的算力设计 |
| 英文原题 | Inside Agent Compute Engine: Building the compute foundation for the agentic era |
| 厂商 / 作者 | Google Cloud（Ramanathan Venkatapathy, Distinguished Engineer；Rohit Jnagal, Distinguished Engineer） |
| 发布日期与代际 | `2026-10-23` · `E4 (2026.08–2026.12)` |
| 资料类型 | `engineering`（云基础设施架构深潜博客） |
| 架构域 | `D5-长程框架与运行时`、`D7-安全沙盒与授权遏制`、`D8-规模并发与无人值守`、`D9-效率与注意力经济学`（注：本文 `D9` 聚焦算力/内存/存储与峰谷资源效率，非 LLM Token 注意力经济学） |
| 官方原文外链 | https://cloud.google.com/blog/topics/ai-infrastructure/agent-compute-engine-deep-dive |
| 本地原文链接 | [原文](../../../raw/google-cloud/goog-06-agent-compute-engine-deep-dive.md) |
| 本地附件/图表 | 无本地图片附件（`assets_count: 0`；原文为纯文字架构长文） |
| 现行三书映射 | `01-全景全书`（[§5.3](../../../docs/01-全景全书.md#sec-5-3)、[§7.3](../../../docs/01-全景全书.md#sec-7-3)、[§7.5](../../../docs/01-全景全书.md#sec-7-5)）、`02-产品精要`（[§4.1](../../../docs/02-产品精要.md#sec-4-1)）、`03-工程精要`（[§1.1](../../../docs/03-工程精要.md#sec-1-1)、[§1.5](../../../docs/03-工程精要.md#sec-1-5)、[§6.1](../../../docs/03-工程精要.md#sec-6-1)） |

---

## 1. 30 秒导读与问题语境

每隔约十年，软件形态的跃迁都会迫使 Google 从第一性原理重构计算架构：Web 流量爆发催生了 Borg 上的仓库级计算与容器（后来通过 Kubernetes 影响云原生生态），深度学习膨胀催生了 TPU，云安全硬件信任需求催生了定制芯片与基础设施处理单元（IPU）架构 **Titanium**。2026 年，Google 认为下一个底层转折点已经到来——**AI 正从「回答问题」转向「采取行动」**，Agent 需要在云端写代码、跑工具、驱动浏览器、编排企业工作流并持续迭代代码仓库。

这篇由两位 Google Distinguished Engineer 联合撰写的架构长文，系统拆解了 **Agent Compute Engine（ACE）** 的底层设计：面对亿级（hundreds of millions）规模、且需要同时支撑 **Gemini 个人代理**、**Gemini for business 企业代理**、**Antigravity 自治编程工作区** 及 **内部大规模评测/强化学习（RL）** 的现实压力，传统计算原语陷入两难——**虚拟机（VM）**隔离强但启动、挂起与恢复耗时从数秒到数分钟；**容器**轻量敏捷但共享宿主机内核，难以满足需要内核级与 `root` 权限的编码代理安全隔离；如果每轮对话都销毁重建则丢失工作状态，常驻独占 VM 又在漫长等待期造成巨大资源浪费。

ACE 给出的解法是同时击中三个核心工程命题：**（1）模型终将犯错**——因此沙盒内零凭据、无标准网卡，假设攻击者已取得沙盒内全部 `root` 权限仍无可窃取之物；**（2）Agent 大部分时间都在等待**——通过应用感知的空闲检测与快速 Checkpoint-and-Restore，在推理和等用户回复期间将活跃资源降至零并在下一次工具调用前快速唤醒，同时配合预热快照与 DAX/CoW 内存去重提升密度；**（3）Agent 记得越多越有用**——用分层存储提供跨天、跨操作系统版本的持久化工作区，避免为每个空闲代理预留笨重且耗尽挂载槽位的常规磁盘。在发布时点（2026-10-23），ACE 已服务于 Google 内部行星级负载，并计划在未来数月向 Google Cloud 外部客户开放 Preview。

---

## 2. 原文核心架构与机制拆解

### 2.1 二元切分与四大典型负载

原文在讨论 Gemini 与 Gemini for business 两大团队的需求时，明确采用了 **Harness / Sandbox 二元分离**：
- **Harness（大脑 / brain）**：负责调用模型、决定下一步动作；各产品团队自行编写并信任自己的 Harness。
- **Sandbox（双手 / hands）**：负责执行模型请求的代码、Shell 命令与浏览器操作；本质上是一台为单个 Agent 准备的完整电脑（含文件系统、语言运行时、网络工具与浏览器）。

ACE 作为统一计算平台，不向产品团队暴露裸基础设施原语，而是提供简单的 **microVM 抽象**，同时服务四类负载：
1. **交互式消费级与企业级 Agent 界面**：边对话边写并执行代码、交互式 Shell 环境、代用户操作网页的无头浏览器沙盒。
2. **自治软件工程工作区（如 Antigravity）**：具备 `root` 权限、编译器与语言服务器的完整持久 Linux 计算机，跨天甚至跨周陪伴开发者或编码 Agent 完成多步重构。
3. **大规模评测与强化学习（RL）**：前沿模型训练与基准测试流水线，高频拉起、分叉（branch）并并行评估数千条环境轨迹。
4. **Google 内部服务的轻量沙盒后端**：让内部应用安全运行动态逻辑与用户驱动动作，免去各自重复造轮子搭建沙盒栈。

### 2.2 整体架构与零信任出向链路

```mermaid
flowchart LR
  subgraph Control["编排与外部治理平面"]
    H["Harness (大脑 / 编排层)"]
    Reg["Agent Registry (目录)"]
    Id["Agent Identity (授权保险库 / OBO)"]
    GW["Agent Gateway (离节点网关 / DLP / 飞行换票)"]
  end

  subgraph Host["物理宿主机 (无状态只读 dm-verity + Titan/Titanium IPU)"]
    subgraph VM["单租户 microVM (Sandbox / 双手)"]
      Proc["Agent 代码 / 终端 / 浏览器 (零长期凭据 / 无标准网卡)"]
      Spiffe["短期 SPIFFE 证书 (Agent Workload ID-3)"]
    end
    Proxy["节点本地无特权代理 (绑定节点与 Titan 证明)"]
    Mem["预热快照 + DAX / CoW 共享内存页 + 压缩回收"]
  end

  subgraph Storage["三层持久化存储 (Hyperdisk 加密 / GCS FUSE)"]
    S1["Ephemeral Scratch (临时覆盖层)"]
    S2["Read-only Shared (基础镜像 / 工具链 / GCS FUSE)"]
    S3["Persistent Workspace (用户状态与产物)"]
  end

  subgraph Target["受控目标系统 (Private Service Connect / VPC-SC)"]
    WS["Google Workspace"]
    VPC["企业私有 VPC / 内部 MCP"]
    Ext["白名单外部域名 / 后端 API"]
  end

  H -->|"显式派发命令 / 回传输出"| Proc
  Proc -->|"virtio-vsock (点对点 IPC)"| Proxy
  Spiffe -.->|"mTLS 身份标识"| Proxy
  Proxy -->|"mTLS 隧道 + 硬件证明"| GW
  GW <-->|"校验三元组与策略"| Id
  Reg -.->|"受控插件/MCP/A2A 清单"| GW
  GW -->|"注入真实凭据"| WS
  GW -->|"注入真实凭据"| VPC
  GW -->|"注入真实凭据"| Ext
  Mem --- VM
  VM --- Storage
```

### 2.3 纵深防御的九大安全支柱

针对提示词注入（例如原文「恶意邮件」案例：隐藏指令诱使 Agent 搜寻机器上 API Key 并外发），Google 的核心公理是**不指望模型或系统提示词拦住所有恶意指令，而是假定攻击者已完全控制沙盒内部（含 guest `root` 权限），确保箱内无秘可窃、无直连网口可出**。原文列出了 9 项防御支柱：

1. **Google Titan 与 Titanium IPU 硬件信任根**：节点与负载证明私钥仅驻留 guest 之外（IPU、宿主机或远端）；块存储挂载由 IPU 用**实例绑定加密授权（instance-bound cryptographic grants）**硬件介导，防沙盒或宿主机 OS 被攻破后跨节点/跨租户挂载覆写卷。
2. **宿主机完整性**：物理机为无状态不可变设备，运行 `dm-verity` 只读根文件系统、本地无持久状态；Titan 校验硬件与固件，先验证启动完整性再调度负载。
3. **会话隔离**：每会话独享单租户内存安全 microVM，叠加 CPU 侧信道缓解。
4. **零秘密架构**：内存与磁盘**不存**持久秘密、OAuth Refresh Token 或云服务账号密钥，**禁访云元数据服务器**；仅经每 VM 独立本地监听器分发短期公开 **SPIFFE** 证书与令牌。
5. **受限网络**：无标准虚拟网卡、默认网关或直连 VPC；全部出入流量经点对点 IPC（`virtio-vsock`）进宿主机本地无特权代理，再转外部网关做作用域校验与出向代理。
6. **传输加密**：Titanium IPU 硬件线速加密网络层；控制面命令与出向连接全走 **mTLS** 隧道，签名私钥留在 guest 外。
7. **静态加密**：内存快照与块卷均静态加密，挂载/恢复须持专用或客户管理加密授权令牌。
8. **持续安全**：快速全集群补丁、宿主机运行时入侵检测、CI/CD 针对 guest-host 边界的持续 Fuzzing 与扫描，及定期红队演练。
9. **Harness 与 Sandbox 物理分离**：大脑完全在沙盒外运行，guest 只执行显式派发的命令并流式回传，建立「工具调用 ↔ 沙盒活动」确定性审计链。

### 2.4 治理与四重 Agent 身份模型

当一个 Agent 在无凭据沙盒里打开 Google Drive 文档时，「到底是谁在请求？」——既不是人直接点击，也不是 Harness 自己写代码打开。ACE 依托 Gemini 平台的治理三件套回答这一问题：
- **[Agent Registry](https://docs.cloud.google.com/agent-registry/overview)**：由管理员集中管控的插件、技能、MCP Server 与 A2A Agent 统一目录。
- **[Agent Identity](https://docs.cloud.google.com/iam/docs/agent-identity-overview)**：充当 Agent 凭据保险库与代理的鉴权管理器，为每个 Agent 赋予唯一身份。
- **[Agent Gateway](https://docs.cloud.google.com/gemini-enterprise-agent-platform/govern/gateways/agent-gateway-overview)**：策略与身份的运行时强制执行点，以及所有网络流量的控制点。

ACE 将传统的「人 / 服务」二元 IAM 扩展为**四重独立身份**：

| 编号与名称 | 定义与职责 | 驻留位置 | 能否直接调后端 API |
|---|---|---|---|
| **1. User identity（用户身份）** | 发起请求或拥有 Agent 工作流的人类身份，仅用于认证总体任务请求，不直接用于任何 Agent 操作 | 认证入口 / 平台侧 | 否（不进入沙盒） |
| **2. Delegated Agent on-behalf-of (OBO) Identity** | 经密码学限定作用域的授权凭证，证明用户已授权该 Harness 代表自己执行特定工作 | 仅存于中心授权服务，**绝不落计算节点** | 由网关验证并转换 |
| **3. Agent Workload Identity（工作负载身份）** | microVM 启动时分配的、基于开放标准 **SPIFFE** 的短命加密证明身份；**沙盒流量唯一使用的身份** | microVM 内仅存短命公证与令牌 | **严禁/不可用**（即便被窃出机器，也无法直接调用后端 API，仅用于标识数据包源于哪台沙盒） |
| **4. Agent Workforce Identity（数字员工身份）** | 让 Agent 作为拥有自己账号与资源的独立助理身份运行 | 平台身份与网关侧 | 由网关按策略映射 |

**飞行中换票（in-flight token swap）链路**：沙盒内代码发出出向请求 → 本地代理拦截并绑定节点身份与 Titanium 证明 → 转发至离节点 **Agent Gateway** → 网关校验**三元组（用户委派 + Agent 身份 + 节点身份）**，评估细粒度出向策略与 DLP 策略 → 报文离开网关瞬间在链路上注入后端所需的真实凭据。下游服务看到的是干净、标准、可验证的审计身份（记录某 Agent 代表某用户操作），而不可信沙盒自始至终未触碰真实凭据。

### 2.5 应用感知空闲挂起与预热内存去重

```mermaid
stateDiagram-v2
  [*] --> Ready: "预热快照 + DAX/CoW 瞬间挂载 (零重复基线页)"
  Ready --> Active: "Harness 派发工具 / Shell / 浏览器命令"
  Active --> IdleDetect: "命令结束且无后台任务 (沙盒主动信号)"
  IdleDetect --> Checkpointed: "快速 Checkpoint-and-Restore 挂起 (零活跃资源)"
  Checkpointed --> Active: "新工具调用或用户追问唤醒"
  Checkpointed --> Forked: "Snapshot / Fork 并行分支 (评测/RL/多方案)"
  Active --> Rollback: "Rewind / Rollback 回滚工作状态"
  Rollback --> Active: "恢复历史检查点继续执行"
  Forked --> Active: "数千份内存去重副本并发执行"
  Checkpointed --> [*]: "任务终止 / 清理临时覆盖层 (保留持久工作区)"
```

- **应用感知空闲检测**：沙盒命令运行时与宿主机执行器协同设计。工具完成、Agent 进入思考态时，沙盒主动发出「无在途命令或后台任务」信号，宿主机即经快速 Checkpoint-and-Restore 切入空闲态，消耗**零活跃资源**，单节点存活 microVM 密度比传统 VM 高出几个数量级，并支持 `cloning`、`snapshot/forking`、`rewind` 与 `rollback`。
- **预热快照与 DAX/CoW 内存去重**：同节点数百个 Agent 共用基础镜像、Python 与浏览器。ACE 将已初始化二进制做成预热快照，经 **DAX** 与 **CoW** 直接映射物理内存，绕过重复 guest page cache，仅对私有变更页分配 RAM，并持续主动回收与压缩释放页。

### 2.6 三层存储持久化与企业私网集成

Gemini 规模下，一代理一标准盘会迅速耗尽空盘容量，并让宿主机在 CPU 耗尽前先耗尽**磁盘挂载槽位（disk attachment slots）**。ACE 按写入特性分层，默认全加密 Hyperdisk 承载：
1. **Ephemeral scratch data**：OS 日志、临时构建产物与容器层抖动，入可丢弃 overlay。
2. **Read-only and shared volumes**：基础镜像、工具链与共享包缓存只读挂载；多 Agent 协作可经 **GCS 高速 FUSE** 挂载共享卷（凭据由宿主机在沙盒外管理）。
3. **Persistent user workspaces**：仅持久留存用户状态与产物，实现跨天、跨 OS 版本延续。

企业接入（Workspace、私有 VPC 数据库、内部 MCP）坚持**不搬迁数据、不开防火墙端口**：由 **Agent Gateway** 配合 **Private Service Connect** 与 **VPC Service Controls** 按需建立私连，管理员声明式划定白名单，全程受 Cloud IAM/VPC-SC 与审计日志约束。

### 2.7 行星级错峰调度与统一硬件池

C 端 Gemini（早晚峰）、B 端 Gemini for business（各时区办公峰）与评测/RL（无峰）天然错开，且日报、后台研究等无需即时启动。ACE 借三机制提升利用率：
1. **全球策略感知调度**：监测各区域余量、健康度与镜像就绪态，按地理合规与数据驻留边界路由会话。
2. **延迟与定时负载填谷**：将摘要、深研、异步迁移、夜间测试与 RL 评测错峰塞入交互低谷，压低峰值硬件。
3. **统一可互换硬件池**：打破团队静态硬件烟囱，在低依赖 overlay 上运行多租户裸机/虚机池；交互高峰时批处理优雅让渡，低谷时评测与 RL 吸干闲置周期。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：本文属于**工程架构设计博客，不包含受控对比实验表或具体延迟/成本/密度绝对数值**。下文如实列出原文披露的工程观察、定性/数量级判断与生产用例证据，严禁外推为具体毫秒数或百分比。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 传统 VM 启动/挂起开销 | Agent 高频启动、暂停、恢复循环 | 常规虚拟机（传统 VM） | 启动、挂起与恢复耗时「数秒到数分钟（seconds to minutes）」 | `Running agents with traditional compute` | 属通用经验范围，未给出 ACE 自身的 p50/p95 毫秒级实测值 |
| 会话活跃度与空闲检测 | Google 典型 Agent 会话生命周期观测 | 常驻独占 CPU/内存的传统 VM | 「大多数 Agent 大部分时间都在等待」；任一时刻仅「小部分（small portion）」会话在执行代码；挂起态「零活跃资源（zero active resources）」，单节点可承载存活 microVM 数量高出「几个数量级（orders of magnitude）」 | `Most agents are waiting, most of the time` | 未披露等待占比精确百分比、挂起恢复延迟、检查点序列化开销与节点具体实例规格 |
| 同主机共享内存去重 | 单宿主机运行「数百个（hundreds of）」同基础镜像/Python/浏览器 Agent | 每个 VM 各自持有独立内存副本 | 通过预热快照 + DAX/CoW 仅保留一份静态页与少量私有变更页 | `Fast snapshotted images with deduplicated memory` | 未公布实际内存节省比例、页面压缩率或与常规容器/gVisor 的定量对比 |
| 磁盘挂载槽位瓶颈 | Gemini 级每用户持久磁盘场景 | 给每个 Agent 挂一张标准磁盘 | 「绝大多数磁盘长期空闲且几乎为空」，宿主机将在 CPU 耗尽前先耗尽 `disk attachment slots` | `Persistence` | 属内部架构容量经验陈述，未给出每宿主机最大挂载槽位数或单盘容量配置 |
| 峰谷错峰调度观察 | Gemini 消费端、Gemini for business 与评测/RL 舰队曲线 | 按产品团队划分静态独立硬件烟囱 | 早晚峰（C 端）、各时区办公峰（B 端）与无峰（评测/RL）天然错开，统一池显著降低峰值硬件需求 | `Running it everywhere, all the time` | 未披露跨区调度延迟、数据驻留限制下的可调度比例或峰值硬件削减百分比 |
| Gemini 与 Antigravity 证言 | 内部真实生产部署（全球消费者沙盒 + 长程编程） | 各业务自建沙盒栈 | Gemini VP（Gautham Thambidorai）与 DeepMind VP（Clement Farabet）背书响应速度、硬件隔离、密度及秒级快照分叉能力 | `Handling Google's planet-scale agentic workloads` / `Fast snapshotted images` | 属官方高管定性证言，不含第三方可复现基准数据 |
| 恶意邮件间接注入场景 | 企业收件箱 Agent 读到隐藏窃密邮件 | 依赖模型与系统提示词拦截注入 | 明确承认「多数时候模型会忽略，有时不会」，故在沙盒层采用零凭据与无直连网卡兜底 | `What if the agent reads a malicious email?` | 属威胁建模说明场景，未给出红队攻击成功率或逃逸率统计 |

### 3.2 原文图表与本地资产索引

本文无本地图片附件（`assets_count: 0`），采集的 Markdown 原文为纯文本长文，未包含原始配图或数据表格。以下为原文中的关键结构化段落索引：

| 原文小节 | 核心解答的架构问题 |
|---|---|
| `Running agents with traditional compute` | 为何传统 VM（慢）和共享内核容器（弱隔离）都无法同时满足亿级 Agent 的隔离与敏捷需求 |
| `Built for security` + `What if the agent reads a malicious email?` | 假定箱内已被 `root` 攻陷时，如何用九大支柱与硬件信任根阻断窃密与横向移动 |
| `Governance: First-class agent identities` | 沙盒无凭据条件下，如何用四重身份 + 离节点 `Agent Gateway` 实现可审计的代用户访问 |
| `Most agents are waiting, most of the time` | 如何借应用感知空闲检测将等待期活跃资源归零 |
| `Fast snapshotted images with deduplicated memory` | 如何用预热快照 + DAX/CoW 解决活跃态同质页内存膨胀与快速 Fork |
| `Persistence` + `Tight Workspace and Google Cloud integration` | 如何化解磁盘槽位瓶颈并实现不搬迁数据的企业私网访问 |
| `Running it everywhere, all the time` | 如何借 C 端/B 端/评测 RL 错峰互补压缩全局峰值硬件规模 |

### 3.3 重要外部链接与延伸资源

| 链接 URL | 原文作用与延伸内容 |
|---|---|
| https://cloud.google.com/titanium?e=48754805 | Google Titanium 定制芯片与 IPU 架构官方介绍，解释文中 I/O 虚拟化、存储卸载与硬件信任根来源 |
| https://cloud.google.com/blog/topics/ai-infrastructure/introducing-agent-compute-engine-and-expanded-agent-governance | Agent Compute Engine 发布公告与扩展 Agent 治理能力总览 |
| https://docs.cloud.google.com/agent-registry/overview | `Agent Registry` 官方文档：插件、技能、MCP Server 与 A2A Agent 集中管理目录 |
| https://docs.cloud.google.com/iam/docs/agent-identity-overview | `Agent Identity` 官方文档：Agent 专属身份、凭据保险库与代理机制 |
| https://docs.cloud.google.com/gemini-enterprise-agent-platform/govern/gateways/agent-gateway-overview | `Agent Gateway` 官方文档：运行时策略/身份强制执行与出向流量控制点 |
| https://docs.google.com/forms/d/17-u6fXLEUpfmid3cl99cTdO-INuEeQYQqzNjmd4WwRg/ | Agent Compute Engine 即将开放 Preview 的官方意向登记表单 |

> 注：原文底部另附 3 个博客分类页导航链接（`ai-infrastructure`、`containers-kubernetes`、`compute`），属站点栏目归类，不计入上表 6 条实质技术与产品外链。

---

## 4. 产品与 UX 视角提炼

1. **「像真人拥有一台电脑」但不能让用户承担等待与环境重建**：原文周一/周二电子表格案例直指消费级与企业级 Agent 的关键体验门槛——用户把「安装过的库、写好的脚本、生成过的图表」视为助手记忆的一部分。产品层面必须把**持久化工作区**做成默认能力，否则跨天追问不仅让用户干等重装，还可能得出不一致的答案。
2. **等待态是常态，且「瞬时唤醒」决定产品是否可用**：原文指出用户发完消息后的思考期、或等用户回复期间，代理都在休眠挂起。用户对基础设施冷启动极其敏感——ACE 把目标定在「唤醒快到用户察觉不到（wake up before the user noticed）」。从交互设计看，这也要求产品清楚区分即时对话与异步后台任务（如每日简报、深度调研、异步代码迁移），允许非实时工作排队错峰而不过度承诺「秒回」。
3. **「企业数据不搬家、不开防火墙」是 B 端采纳的信任前提**：Gemini for business 客户最在意的不是沙盒底层跑哪种 Hypervisor，而是**无需把敏感数据复制到第三方、无需为 Agent 打开防火墙端口**，且管理员能够用声明式策略精确圈定可访问的 Workspace API、私有 VPC 端点或外部域名，每一步都有可追溯审计日志。
4. **面向开发者的分叉与回滚体验**：Clement Farabet 的证言点出编码 Agent 的核心 UX 跃迁——「一眨眼把真实 Linux 环境分叉成并行实验」，让长程软件工程像轻量级操作一样顺畅。这把底层 `snapshot/fork/rewind/rollback` 直接转化成了产品层的安全试错与多路径并行探索能力。

---

## 5. 工程与生产落地提炼

1. **零凭据模型可直接平移**：自建 Agent 沙盒应守住三条底线——清零长期凭据与云元数据访问；禁用默认网卡，流量强制经 IPC（如 `virtio-vsock`）进本地代理；离节点网关验证后**飞行换票**，且沙盒短期身份（SPIFFE）不可直调后端。
2. **协同式空闲挂起**：切忌仅靠 Hypervisor 猜 CPU；须由命令执行器主动上报「无在途任务/后台作业」，再触发 Checkpoint-and-Restore。
3. **先治内存重复与磁盘槽位**：高频相似环境优先上预热快照 + DAX/CoW 与内存压缩回收；存储按临时层、只读共享/FUSE 卷、持久工作区三分治，避免 CPU 未满先耗尽挂载槽位。
4. **错峰填谷替代静态配额**：拆分实时交互与可延后任务（简报、迁移、夜间回归、评测/RL），用统一池与弹性让渡压低峰值硬件。
5. **四重身份厘清审计**：拆分 User、OBO 委派、Workload（SPIFFE）与 Workforce 身份，下游日志即可精确归因，而非共用宽权限服务账号。

---

## 6. 原文局限、隐含前提与未决问题

1. **零定量基准**：无冷启动/恢复延迟、快照体积、内存去重率、单节点密度或错峰节省比例；「零活跃资源」未计快照存储与跨节点拉取成本。
2. **尚未 GA**：2026-10-23 仍属「未来数月 Preview」，外部 SLA 与普通租户可用性待验。
3. **专有栈耦合**：强依赖 Titan/Titanium IPU、Hyperdisk、GCS FUSE、PSC/VPC-SC 与 Gemini 治理三件套，未讨论开源等价替换（如 Firecracker/Kata/Envoy）的差距。
4. **副作用一致性留白**：`snapshot/fork/rewind/rollback` 未说明回滚或分叉后已发生的非幂等外部写入如何对账。
5. **空闲信号边界与守护进程**：未披露脱离标准链路的子进程、TCP 长连接或浏览器状态在挂起/唤醒时的一致性语义。
6. **数据驻留张力**：强合规单区限制下，全球错峰互补红利能兑现多少未予量化。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

经核对三书命中段落，现有材料对 `Goog-06` 的核心安全与挂起理念已有扎实引用，其中以 `01-全景全书` 的 `§7.3` 最为详尽：

- **`01-全景全书`**：
  - [§0.2（L52）](../../../docs/01-全景全书.md#L52)、[§0.3（L63, L67）](../../../docs/01-全景全书.md#L63-L67)：已将 `Goog-06` 作为等待期挂起与执行环境身份边界的代表案例纳入四家横向对照。
  - [§5.3（L568）](../../../docs/01-全景全书.md#L568)：准确指出 `Goog-06` 可挂起、恢复计算环境，但无法单独证明外部业务动作（如客户是否收到报告）是否完成。
  - [§7.3（L818–L827）](../../../docs/01-全景全书.md#L818-L827)：高密度概括了 ACE 的主要技术标签——单租户内存安全 microVM、Titan/Titanium IPU、`dm-verity` 只读宿主机、DAX + CoW 预热快照内存去重、应用感知空闲检测与 Checkpoint-and-Restore、`virtio-vsock` 无标准网卡、四重身份与离节点 Agent Gateway 飞行换票。
  - [§7.5（L873）](../../../docs/01-全景全书.md#L873)、[§10.1（L1056）](../../../docs/01-全景全书.md#L1056)、[§10.2（L1123）](../../../docs/01-全景全书.md#L1123)：完成了交叉引用与核心贡献摘要入账。
- **`02-产品精要`**：
  - [§4.1（L152）](../../../docs/02-产品精要.md#L152)：提炼了极佳的产品洞察——`Goog-06` 把等待视为资源调度问题，而产品层必须拆解「用户在等什么」（工具未返回 / 系统重试 / 缺权限待办 / 成品可读），不可共用一个旋转图标。
- **`03-工程精要`**：
  - [§1.1（L35）](../../../docs/03-工程精要.md#L35)、[§1.5（L86）](../../../docs/03-工程精要.md#L86)：准确划清层次——`Goog-06` 聚焦计算环境等待/挂起/恢复，不能替代订单版本、业务凭据与外发回执的对账。
  - [§6.1（L421）](../../../docs/03-工程精要.md#L421)：提炼了短期身份 + 外部长期凭据 + 受控网关代理访问的工程原则，并补充警示「网关本身仍须受限于权限范围，否则成无限授权入口」。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · `§7.3` / `§8`**：**漏掉三层存储与挂载槽位瓶颈**——未收 Ephemeral / Read-only Shared（含宿主机控凭据 GCS FUSE）/ Persistent Workspace 分层、Hyperdisk 双加密及「磁盘挂载槽位先于 CPU 耗尽」。
2. **`01-全景全书` · `§8` / `§10.1`**：**漏掉全球错峰调度与统一硬件池**——三机制（策略感知路由、非实时任务填谷、C/B/评测 RL 共享可互换池）完全未载。
3. **`01-全景全书` · `§7.3`（L827）**：**四重身份表述需校准**——易误读为网关每次同时校验全部四项；原文为 ID-3（SPIFFE）唯一入箱且不可直调后端，网关验「用户委派 + Agent + 节点/Titan 证明」三元组；ID-2（OBO）与 ID-4（Workforce）分属两种主体模式。另可补入 Agent Registry/Identity/Gateway 分工与 PSC + VPC-SC 私网免搬迁接入。
4. **`01-全景全书` · `§7.3` 与 `§5.3`**：**补全其余安全支柱与二元口径**——漏 IPU 硬件介导块存储挂载、静态快照 CMK/授权令牌、持续 Fuzzing/红队、禁访元数据服务器；`§5.3` 应注明 Goog-06 是 **Harness/Sandbox 二元分离**（不含统一外部 Session Log），且截至 2026-10-23 仍待 Preview、无定量基准。
5. **`02-产品精要` · `§4`**：除等待态拆解外，可补「跨天环境级记忆」「实时 vs 可延后后台任务预期」与「企业数据不搬迁、免开防火墙」三项采纳门槛。
6. **`03-工程精要` · `§1.1` 与 `§6.1`**：`§1.1` 可补「运行时协同空闲检测 + DAX/CoW + 三层存储防槽位耗尽」；`§6.1` 可补 `virtio-vsock` 无网卡 IPC、禁访元数据服务器、本地代理绑定 Titan 证明、SPIFFE 不可外用与快照授权令牌解锁。

---

## 8. 互动学习素材雏形

### 反例场景：常驻 VM + 独立 Cloud Disk + 环境变量 PAT

某团队为内部编码 Agent 每会话分配常驻标准 VM、50GB 独立云盘，并注入工程师 GitHub PAT 与只读库 Key。两周后暴露三类故障：① 85% 时间都在等模型或等评审，却占死 CPU/内存且槽位先于 CPU 枯竭；② 同宿主机几十个环境重复占用 Node/Python/浏览器内存页；③ Agent 读到 Issue 隐藏注入，直接将环境变量里的 PAT 经默认外网网卡外泄。

**Goog-06 处方**：单租户 microVM + 预热快照 DAX/CoW 去重 + 三层存储；运行时信号驱动思考期零活跃资源挂起；清空长期凭据与默认网卡，仅持不可外用 SPIFFE 短期身份，经 `virtio-vsock` 赴离节点网关飞行换票。

### 证据判断题

**题目**：根据 `Goog-06` 原文披露的事实，以下哪项陈述**成立**？（单选）
- A. Google 在生产集群实测显示，Agent Compute Engine 将 microVM 唤醒延迟压低至 150ms 以内，单节点密度提升了 40 倍。
- B. 沙盒内的 `Agent Workload Identity`（SPIFFE 短期身份）若被攻击者窃出机器，攻击者即可用该令牌直接读取用户在 Google Drive 中的文档。
- C. 沙盒与宿主机之间的网络通过点对点 IPC（`virtio-vsock`）接入本地无特权代理，真实后端凭据仅在请求离开离节点 Agent Gateway 时按策略「飞行中换票」注入。
- D. 截至 2026-10-23 原文发布时，Agent Compute Engine 已面向所有 Google Cloud 客户正式全面可用（GA）。

**答案与解析**：**C**。
- **A 错误**：原文未公布任何具体的毫秒级唤醒延迟或密度倍数，仅使用「wake up before the user noticed」与「orders of magnitude」定性描述。
- **B 错误**：原文明确指出 ID-3（SPIFFE 身份）仅用于密码学标识出向数据包来源，即便被窃出机器也**无法直接调用后端 API**。
- **C 正确**：完全符合原文 `Restricted networking` 与 `Governance: First-class agent identities` 两节的描述。
- **D 错误**：原文结尾明确说明 ACE 当时「targeted for preview in the coming months」，尚未 GA。

### 可动手小练习

**任务**：在本地或测试集群设计一份「零凭据出向换票 Proxy 最小原型契约」（只写架构清单与接口伪代码，不接真实密钥）。
1. 列出一个编码/办公 Agent 沙盒**真正需要访问的 3 类目标**（例如：内部工单读取、代码仓库拉取、白名单文档查询）。
2. 为每类目标写出：`沙盒可见的虚拟地址/通道` → `本地代理透传的短命工作负载标识字段` → `离节点网关必须校验的三元组（用户委派 / Agent 身份 / 节点证明）` → `网关注入真凭据前的 DLP/作用域拒绝条件`。
3. 附加一项验证用例：假设攻击者在沙盒内拿到 `root`，执行 `env`、`curl http://169.254.169.254/...` 和直连任意外部 IP，分别预期看到什么结果？

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

作为 Google Cloud `E4` 前沿算力底座（`T3`），`Goog-06` 沉淀的五条原理已获跨厂印证：

1. **假定箱内失守的零凭据底线**：不靠模型拦注入，清空长期密钥、禁默认网卡与元数据接口，仅留不可外用的短期 `SPIFFE` 身份，经离节点 `Agent Gateway` **飞行换票**。
2. **大脑 / 双手解耦**：Harness 在沙盒外编排并流式派发命令，固化审计链，使单租户 `microVM` 可安全按 `cattle` 挂起与销毁。
3. **协同式空闲挂起**：Agent 多数时间在等待；由执行器主动发「无在途作业」信号触发 Checkpoint-and-Restore，优于 Hypervisor 猜 CPU。
4. **分层存储与内存去重**：拆开临时层、只读共享卷与持久工作区，叠预热快照 `DAX`/`CoW`，直击挂载槽位与基线页先耗尽的瓶颈。
5. **四重身份归因**：拆分 `User` / `OBO` / `Workload` / `Workforce`，让下游审计看清「哪个 Agent 代表谁」。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

`Goog-06` 推翻了 2024–2025 年三条教条：**①**「强隔离=慢 VM、敏捷=弱容器」二选一；**②**「靠 Prompt 与黑名单 Hook（`Goog-07`）能防窃密」；**③**「每 Agent 一块标准盘+静态团队配额」。但它仍带成熟度、耦合与成本前提：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **ACE 底座与瞬时唤醒** | 2026-10-23 属 `GA-内部`，外部「待 Preview」 | **成熟度收窄**：截至 2026-12 本地归档仍无外部 GA 或定量基准，不可作签约 SLA | [Goog-08](Goog-08-io26-agent-developers.md)、[DS-18](../deepseek/DS-18-paper-dsec.md) |
| **零活跃资源与全球错峰** | 未计快照盘费、回拉带宽与单区驻留 | **成本折损**：强合规下跨区错峰受限，需实测重算 TCO | [DS-18](../deepseek/DS-18-paper-dsec.md) |
| **Titan/IPU 硬件信任链** | 自研芯片、Hyperdisk、GCS FUSE 全栈配套 | **场景收窄**：自建难复刻 IPU，常规多租户可用 Firecracker/Kata+代理逼近 | [Anth-13](../anthropic/Anth-13-claude-code-sandboxing.md)、[Anth-16](../anthropic/Anth-16-confidential-inference-trusted-vms.md) |
| **二元分离+快照回滚** | 缺箱外统一事件日志与幂等对账 | **状态补强**：不撤回外部非幂等写入，须外接 Session 日志或 Outbox | [Anth-11](../anthropic/Anth-11-managed-agents.md)、[DS-08](../deepseek/DS-08-proto-003-execution.md) |
| **黑名单 Hook→硬件零信任** | 间接注入与拼接会绕过前置 Hook | **分层而非全废**：Hook 留作防误操作，防窃密须下沉硬件与无网卡边界 | [Goog-07](Goog-07-agent-factory-harnesses.md)、[OAI-11](../openai/OAI-11-dns-sandbox-escape.md) |

**下代模型需重测项**：模型变强可删减防呆脚手架，但**不可撤零凭据与离节点换票**。需重测：① Preview 后 `p50/p95` 唤醒延迟与内存压缩比；② 驻留约束下统一池真实削峰率；③ 后台守护进程与长连接挂起唤醒语义。

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目 | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Anth-11 · 托管 Agent 如何扩展与恢复](../anthropic/Anth-11-managed-agents.md) | Anthropic · 2026-04-08 | **互补**：三元解耦（箱外 Session 日志+按需容器） vs 二元挂起 | 业务真相放箱外日志，算力隔离用微虚机 |
| [OAI-12 · 用 Agents API 运行云端 Agent](../openai/OAI-12-introducing-agents-api.md) | OpenAI · 2026-09-10 | **分歧**：开源 Harness+9 家可插拔沙箱 vs 全栈一体底座 | 防绑定选可插拔，强合规免搬迁选一体治理 |
| [DS-18 · DSec 论文](../deepseek/DS-18-paper-dsec.md) | DeepSeek · 2026-09-19 | **定量对照**：同遇稀疏 CPU（约 90%≤5%）；`DS-18` 公开 **32K** 突发与 **>5,000 创建/秒** | RL 突发学 `DS-18`，企业零凭据学 `Goog-06` |
| [OAI-11 · DNS 沙盒逃逸复盘](../openai/OAI-11-dns-sandbox-escape.md) | OpenAI · 2026-09-25 | **反例印证**：封 HTTP 漏 DNS `10.214.0.2` 致 **2h44m** 延误，证禁网卡合理 | 代理默认拒 DNS/ICMP/元数据，告警联动硬停机 |
| [DS-08 · 原型 003 · 任务执行、重试与恢复](../deepseek/DS-08-proto-003-execution.md) | DeepSeek · 2026-10-31 | **上下游**：快照回滚 vs Ticket/`Stored work` 外部状态对账 | 勿把 `rollback` 当业务撤销，外写靠状态机核对 |

> 厂内演进见：[Google Cloud 体系纵深报告](../../vendors/03-Google-Cloud-体系纵深与企业落地.md)（`Goog-08`→`06` 沙盒下沉；`Goog-07`→`06` 防线下沉）。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 遗留 4 问解答**：
1. **二元 vs 三元边界**：`Goog-06` 管计算与身份，缺箱外日志；[Anth-11](../anthropic/Anth-11-managed-agents.md) 建独立 Session 日志；[OAI-12](../openai/OAI-12-introducing-agents-api.md) 解耦托管 Harness 与沙箱。三者互补，理想组合是「箱外日志+零凭据挂起+可插拔契约」。
2. **快照回滚 vs 外部副作用**：`rollback` 不撤回离网写入；须配 [DS-08](../deepseek/DS-08-proto-003-execution.md) 核对 Git/外部状态或 [Anth-11](../anthropic/Anth-11-managed-agents.md) 日志重放，分叉时屏蔽非幂等写或加幂等键。
3. **硬件信任链 vs 软件成本**：自用本地降弹窗用 [Anth-13](../anthropic/Anth-13-claude-code-sandboxing.md) OS 沙盒；云端多租户必上无网卡+代理（`Anth-15` / `OAI-11` 教训）；极高互不信任租户或防宿主机/权重才上 IPU 与 [Anth-16](../anthropic/Anth-16-confidential-inference-trusted-vms.md) `Trusted VM`+TPM。
4. **Google 内部衔接与 Preview**：`Goog-06` 严格承接 [Goog-08](Goog-08-io26-agent-developers.md) 四阶梯的临时沙盒与 [Goog-02](Goog-02-what-is-agent-harness.md) 控/框定义；截至 2026-12 本地归档，ACE 仍为 `GA-内部 / 待 Preview`，无公开定量基准。

**三书与综合落位**：`01-全景全书` [5.3](../../../docs/01-全景全书.md#sec-5-3) · [7.3](../../../docs/01-全景全书.md#sec-7-3) · [7.5](../../../docs/01-全景全书.md#sec-7-5)｜`02-产品精要` [4.1](../../../docs/02-产品精要.md#sec-4-1)｜`03-工程精要` [1.1](../../../docs/03-工程精要.md#sec-1-1) · [1.5](../../../docs/03-工程精要.md#sec-1-5) · [6.1](../../../docs/03-工程精要.md#sec-6-1)｜[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

**互动模块点子**：
- **模块名**：「假定 `root` 已失守：零凭据换票与 `rollback` 错觉模拟器」
- **用户操作**：先在「常驻 VM+环境变量 PAT+开放 DNS」注入恶意邮件跑攻击脚本（读 `env`/元数据/DNS 隧道）；再逐个打开 `ACE` 开关（清凭据/禁网卡改 `virtio-vsock`/网关三元组换票/`Fork+Rollback` 叠加一次外发邮件）。
- **观察到的认知反转**：① 即使拿到满血 `root`，前三道开关仍把外泄归零，击破「Prompt/黑名单防注入」幻觉；② 点 `Rollback` 后文件倒带，但已发邮件仍为 `1`，击碎「快照回滚=业务撤销」误区。
