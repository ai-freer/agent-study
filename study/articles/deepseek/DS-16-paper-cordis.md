---
id: "DS-16"
vendor: "DeepSeek"
title_zh: "Cordis 论文：插件的时空可组合性"
title_en: "Cordis: A Programming Paradigm for Spatiotemporal Composability"
published_at: "2026-08-13"
era: "E4 (2026.08–2026.12)"
kind: "paper"
domains:
  - "D5-长程框架与运行时"
  - "D4-工具与技能接口"
  - "D7-安全沙盒与授权遏制"
  - "D1-编排与控制流"
official_url: "https://arxiv.org/abs/2608.25512"
raw_path: "raw/deepseek/papers/ds-16-cordis.pdf"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# DS-16 · Cordis 论文：插件的时空可组合性

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | Cordis 论文：插件的时空可组合性 |
| 英文原题 | *A Programming Paradigm for Spatiotemporal Composability*（清单题名含前缀 `Cordis:`） |
| 作者与机构 | Yifan Shi（北京大学、DeepSeek-AI）、Wei Zhang（北京大学）、Tianyi Cui（DeepSeek-AI） |
| 厂商 | DeepSeek |
| 发布日期与代际 | 清单记录 `2026-08-13` · E4（2026.08–2026.12）（注：PDF 元数据 `creationDate` / `modDate` 为 `2026-08-26T13:00:14+08:00`，Typst 0.15.1 排版；第 5 页脚注 1 记录 VSCode Marketplace 数据采集于 `2026-06-09`；PDF 正文未印 arXiv 编号与提交日） |
| 资料类型 | `paper`（92 页形式化编程语言/系统论文，含 8 章正文、10 个核心算法、2 张正文表、1 张生命周期图与 127 篇参考文献） |
| 架构域 | `D5-长程框架与运行时`、`D4-工具与技能接口`、`D7-安全沙盒与授权遏制`、`D1-编排与控制流` |
| 官方原文外链 | https://arxiv.org/abs/2608.25512 |
| 本地原文 | [原文](../../../raw/deepseek/papers/ds-16-cordis.pdf)（抽取文本共 92 页 / 4,988 行） |
| 本地附件/图表 | 无本地独立图片附件（原论文仅含文内图 Figure 1 及 Table 1、Table 2） |
| 现行三书映射 | [01-全景全书 §5.5](../../../docs/01-全景全书.md#sec-5-5)（正文 L622；附录 L1146）；[02-产品精要 §4.3](../../../docs/02-产品精要.md#sec-4-3)（索引映射，正文未直接点名）；[03-工程精要 §6.1](../../../docs/03-工程精要.md#sec-6-1)（正文 L425）、[§7.2](../../../docs/03-工程精要.md#sec-7-2)（加验项 14，L513） |

---

## 1. 30 秒导读与问题语境

**核心论点（一句话概括）**：论文将静态类型理论中的**效应（effect）**与**余效应（coeffect）**提升为运行时一等机制，提出**可逆效应（revertible effects）**与**响应式余效应（reactive coeffects）**，经统一上下文类型 $\Gamma_\infty$ 调解并形成**上下文范式（context paradigm）**与动态组合演算，在 **Cordis** 元框架（核心库 + 声明式加载器/HMR + Koishi 生态验证）中实现运行期组件安全装卸与依赖联动；同时明确划出**系统边界**：可自动撤销的仅限于系统独占可控且经余效应重化的边界内状态（如获取记录），越过边界的数据外发（emission）须另靠延迟提交或业务补偿处理，且“逆操作确实可逆”与“同键操作可交换”均为运行时**未自动校验**的作者契约。

**为什么写这篇论文（问题语境，§1.1–§1.2，第 4–6 页）**：
传统软件组合（函数调用、模块导入、类继承）是静态的；但现代软件——尤其两类场景——迫切需要**动态组合（dynamic composition）**，即在运行期加载、卸载与重配置组件：

1. **插件系统（§1.2.1，以 VSCode 为例，第 4–5 页）**：VSCode 所有扩展共享 Extension Host 进程，声明式扩展（主题、快捷键、代码片段）可自由移除，但含可执行代码的扩展一旦执行 `activate`，禁用或卸载就必须重启整个宿主进程。作者在 2026 年 6 月 9 日采集的 VSCode Marketplace 安装量前 100 名扩展中发现，**87 个包含可执行代码**（卸载需重启宿主），且仅 **7 个声明了对非内置扩展的 `extensionDependencies`**。此外，`deactivate` 回调只在宿主终止时触发，且将清理与创建（`activate`）割裂，违背关注点局部性；扩展间通过 `exports` 暴露默认无类型的 `any`，缺乏结构化契约。
2. **自演化 Agent Harness（§1.2.2，第 5 页）**：现代 AI Agent 运行时需组合工具集、执行环境、权限沙盒、会话持久化、上下文/记忆系统、子代理与多代理编排（引用 OpenAI harness engineering [8]、Anthropic harness design [9] 等）。未来的自演化 Harness 可能在持续服务请求时由模型生成并部署自身组件修改（以模型合成可复用工具 [14] 为前身）。若缺乏动态可组合性，每次自我修改都迫使整体重启、丢弃进程内缓存与连接并打断在途任务；更危险的是，错误的自我修改可能瘫痪负责恢复的进程本身，朴素代码替换还可能静默破坏依赖方或引入仅在重载时暴露的循环依赖。
3. **粗粒度权宜方案的代价（§1.2.3，第 5–6 页）**：当前工程实践通常退守到操作系统进程（时间维度：崩溃/卸载即重启进程）和容器编排（空间维度：服务级依赖调度，引用 Borg/Omega/Kubernetes [3]）。这种粒度错配导致双重开销：时间上，重启丢弃全部进程内累积状态（缓存、连接、局部计算），重建耗时秒至分钟级，为维持可用性不得不部署冗余副本；空间上，容器级编排无法表达同地址空间内的组件依赖，还把本可本地函数调用的交互拉高成网络开销。

为此，作者识别出动态可组合性的两个正交维度：
- **时间可组合性（temporal composability）**：组件移除时，它对共享环境造成的全部修改（资源分配、事件注册、状态变更）必须完全、安全地逆转，恢复到组合前状态。
- **空间可组合性（spatial composability）**：组件能够以结构化、可验证的方式声明、发现与解析彼此依赖，并在依赖动态出现、消失或更换身份时协调生命周期。

---

## 2. 原文核心架构与机制拆解

### 2.1 理论基石：效应与余效应的运行时化（§2–§3，第 7–31 页）

经典文献中，效应系统（Lucassen & Gifford、Moggi 单子、Plotkin & Power/Pretnar 代数效应与处理器）刻画“计算如何修改环境”（$\Gamma \vdash t : T^{\text{effect}}$）；余效应系统（Uustalu & Vene 余单子、Petricek 等余效应代数、Gaboardi 等分级余效应）对偶地刻画“计算对环境有什么需求”（$\Gamma^{\text{coeffect}} \vdash t : T$）。但传统方案局限于**编译期静态分析与词法固定作用域**（第 8 页）。Cordis 的核心跃迁是将其**具象化（reify）为运行时实体**。

#### （1）可逆效应（Revertible Effects，§3.1，第 9–16 页）
- **扭曲组合幺半群 $\mathfrak{T}_\Gamma$（Definition 1，第 9 页）**：把不纯函数纯化为 $\Gamma \times X \to \Gamma \times Y$。将正向状态变换 $f: \Gamma \to \Gamma$ 与其**左逆（left inverse）** $g: \Gamma \to \Gamma$（仅要求 $g \circ f = \mathrm{id}$，不要求 $f \circ g$）配对，定义扭曲组合：
  $$(f_1, g_1) \circ (f_2, g_2) \coloneqq (f_1 \circ f_2,\ g_2 \circ g_1)$$
  正向变换按序施加，逆变换按相反顺序（LIFO）累积。
- **效应上下文 $\partial\Gamma$ 与追踪/恢复（Definitions 2–3, Theorems 4–7，第 10–11 页）**：定义 $\partial\Gamma \coloneqq \Gamma \times (\Gamma \to \Gamma)$，即 `(当前状态 γ, 累积逆变换 φ)`，初始为 $(\gamma_0, \mathrm{id}_\Gamma)$。`track_Γ(f, g)` 将 $(\gamma, \varphi)$ 映为 $(f(\gamma), \varphi \circ g)$，`recover_Γ(γ, φ) = φ(γ)`。Theorem 5 证明 `track_Γ` 是幺半群同态；Theorem 7 证明只要 $g(f(\gamma)) = \gamma$，追踪后执行恢复即精准还原到变换前状态。
- **效应函数 $\mathfrak{E}_\Gamma$ 与见证子类 $\mathfrak{E}^*_\Gamma$（Definitions 8–12, Theorems 10–16，第 12–15 页）**：实操中逆函数往往依赖执行时的旧状态（如“删除刚注册的条目 ID”），因此将效应建模为 $\mathfrak{E}_\Gamma \coloneqq \Gamma \to \Gamma \times (\Gamma \to \Gamma)$——在当前上下文运行，同时返回新上下文与**显式逆闭包**。$\mathfrak{E}^*_\Gamma$ 是附带见证条件（$\forall \gamma, (\delta, g) = e(\gamma) \Rightarrow g(\delta) = \gamma$）的子幺半群。更重要的是，`effect_Γ` 把 $\mathfrak{E}_\Gamma$ 提升到 $\partial\Gamma \to \partial^2\Gamma$（第 14 页），这意味着**“追踪并记录逆函数”本身也是一个可逆效应**，从而天然支持嵌套上下文与组件树。
- **效应迭代器 $\mathfrak{I}_\Gamma$（Definitions 17–18，第 15–16 页）**：组件加载通常不是单一效应而是一串步骤。定义递归类型 $\mathfrak{I}_\Gamma \coloneqq \mu\mathfrak{I}.\ \Gamma \to \Gamma \times (\Gamma \to \Gamma) \times \mathsf{Maybe}(\mathfrak{I})$，每步返回 `(新状态 δ, 本步逆函数 g, 后续继续 Nothing/Just(i'))`。$\mathsf{Maybe}$ continuation 在任意两步之间暴露出**可中断边界**（若环境在加载中途变化，可停在该边界并仅回滚已累积的逆闭包），形式上对应受限延续（delimited continuation），在主流语言里直接映射为 `yield` 生成器/迭代器。
- **局部性的局限**：上述保证只是**单组件局部**时间可组合性（Theorem 16 依赖严格 LIFO 逆序回滚且无他人交错）。多组件交错与乱序卸载需要**独立性**（§3.4）。

#### （2）响应式余效应（Reactive Coeffects，§3.2，第 16–20 页）
- **余效应上下文 $\Sigma$（Definition 19–20，第 17 页）**：依依赖类型族 $\mathcal{V}: K \to \mathsf{Type}$ 定义有限偏函数 $\Sigma \coloneqq (k: K) \rightharpoonup \mathcal{V}_k$。基础操作 `get(k)` 读取、`set(k, v)` 写入绑定并配对返回“移除键 `k`”的逆变换——即余效应的提供本身就是可逆效应 $\mathfrak{E}_\Sigma$。
- **规格说明与变更分类（Definition 21–22，第 18–19 页）**：组件声明其依赖规格 $d \in \mathfrak{D}_\Gamma$（判定谓词 $\sigma \models d$）。环境每次变化对单个组件分为三类：**activating**（不满足→满足，触发激活）、**deactivating**（满足→不满足，触发卸载）、**neutral**（真值不变，幂等无害）。
- **隔离与拦截（§3.2.3，第 19–20 页）**：
  - **隔离（`isolate(k, r)`）**：引入两层间接寻址 $k \xrightarrow{\rho} r \xrightarrow{\sigma} \mathcal{V}_r$（`@@isolate` 表存键到域符号 realm 的映射，`@@store` 表存域符号到值的映射），使不同子树下的同名键可绑定到相互独立的实例。
  - **拦截（`intercept(k, ν)`）**：通过独立表 `@@intercept` 携带每键元数据，仅在**访问绑定时**读取并调整使用方式（例如路径权限、只读数据库策略），**不改变依赖是否满足**，因此动态修改拦截策略无需重载任何组件。

#### （3）上下文范式与观测等价（§3.3，第 21–26 页）
- **统一上下文 $\Gamma_\infty$（Definition 28，第 21 页）**：递归合并 $\partial$-塔与余效应上下文：
  $$\Gamma_\infty \coloneqq \mu\Gamma.\ \Gamma \times (\Gamma \to \Gamma) \times \Sigma$$
  三个投影分别是递归状态 $\Gamma$、本层逆累积器 $\Gamma \to \Gamma$、以及共享余效应表 $\Sigma$。由于 $\mathcal{V}$ 不受限，任何组件间共享的可变状态都可编码进 $\Sigma$。
- **键操作与上下文调解 discipline（Definitions 29–30，第 21–22 页）**：每个键 $k$ 不仅有值类型 $\mathcal{V}_k$，还附带操作集 $\mathcal{A}_k$，每个操作 $a(x): \mathcal{V}_k \rightharpoonup \mathcal{V}_k \times (\mathcal{V}_k \rightharpoonup \mathcal{V}_k) \times B_a$ 作用于该键的值并返回逆操作和返回值 $B_a$。上下文范式要求组件的效应迭代器必须属于 $\mathfrak{I}^{\mathcal{A}}_\Sigma(S, P)$——每一阶段只能是“在已声明键 $k \in S$ 上调用操作”或“在提供键 $k \in P$ 上安装绑定”。**任何绕过上下文直接读写的外部位置（如未入库的全局计数器）都落在该纪律之外**。
- **观测等价 $\simeq_k$ 与 $\simeq_S$（Definitions 31–38, Lemmas 32–39，第 23–25 页）**：论文坦诚物理状态绝不可能按位严格恢复（例如 `free` 不还原堆布局、生成器新 ID 不回退）。因此所有恢复等式改读为**观测等价 $\simeq$**：对值而言，两状态若在键 $k$ 的操作集 $\mathcal{A}_k$ 生成的任意有限测试词（含正向与逆向操作）下返回相同结果 $B_a$，则视为等价。关键推论：接口暴露的返回值越少，$\simeq_k$ 越粗，越容易满足可交换性！

#### （4）独立性与余效应可交换性（§3.4，第 26–31 页）
- **效应独立性（Theorem 43，第 28 页）**：若 $e_1, \dots, e_n$ 两两独立（正向变换与逆变换的生成幺半群相互交换，且互不干扰对方返回的逆函数与续体），则无论以何种顺序卸载，都能在 $\simeq$ 意义下精准撤回该组件效应而不伤及其他组件。
- **余效应可交换性（Definitions 44 & 46, Theorems 45 & 47，第 28–30 页）**：跨不同键的操作天然独立（Theorem 45）。冲突只发生在**同一键 $k$** 上。论文将“键 $k$ 的操作两两独立且不扰动彼此返回值 $B_a$”定义为**可交换键**，并要求每个键的提供者附带第三要素——可交换性见证（Definition 46）。
  - **正例（可交换）**：带唯一 ID 的路由表或事件监听器表（每次注册分配新条目 ID，卸载删该 ID，操作顺序无关，类似 CRDT 思路）；或**不暴露内存地址/句柄比较**的分配器（重命名等价归入 $\simeq_k$）。
  - **反例（不可交换，第 29 页）**：**有序中间件链（ordered chain）**——先插入的中间件与后插入的中间件看到不同请求，不能乱序撤回；以及 POSIX `open`（标准强制要求返回**最小可用文件描述符**），对比 `mmap` / `creat`（允许返回任意未用地址/inode）——作者专门引用可扩展可交换性规则（scalable commutativity rule [45]）说明“可交换性是接口观测语义的属性，而非内部状态的属性”。
- **动静职责切分（§3.4.2 结尾，第 30 页）**：计算被拆为两部分——**可交换部分**交给效应（自由执行、任意序撤回），**顺序敏感部分**交给余效应（单组件内由 LIFO 累积器保序，跨组件由依赖声明的“先提供后激活”保序）。

### 2.2 整体架构与 Fiber 生命周期状态机（Mermaid 图）

```mermaid
flowchart TD
    subgraph T3["第 3 层：应用框架（如 Koishi 服务端 / Web 控制台）"]
        APP["领域插件与词表（IM 适配器 / DB 驱动 / 业务命令）"]
    end
    subgraph T2["第 2 层：声明式组件加载器（§5.2）"]
        CFG["配置树 Entry（id / url / isolate / intercept / config / disabled）"]
        REC["增量调和 + Managed Realms（Algorithm 7：分隔符 δk）"]
        HMR["@cordisjs/hmr 三阶段热替换（分类 → 过期检测 → 事务重载）"]
    end
    subgraph T1["第 1 层：Cordis 核心库（§5.1，实现 Γ∞）"]
        EFF["ctx.effect(callback)（Algorithm 1：execute + armed + LIFO dispose）"]
        COE["ctx.get / ctx.set / isolate / intercept（Algorithms 2–3：@@store / @@isolate / @@intercept）"]
        USE["ctx.use / Fiber 惯性状态机（Algorithms 4–5：refresh / reload / unload）"]
        PRX["Proxy 代理访问 ctx[key]（Algorithm 6：查 committed 视图 + 声明校验）"]
    end
    subgraph EXT["系统边界之外（§6.1 / §6.3）"]
        EMI["Emission（写文件/发网络包/子进程外部影响 → 不可逆，须延迟提交或补偿）"]
        SBX["外部沙盒（容器 / 独立进程 / Wasm → 通过 Bridge Fiber 桥接并受控）"]
    end
    APP --> CFG
    CFG --> REC
    REC --> HMR
    REC --> USE
    HMR --> USE
    USE --> EFF
    COE --> EFF
    PRX --> COE
    EFF -.->|"仅记录获取（acquisition）"| EMI
    PRX -.->|"capability 介导"| SBX
```

### 2.3 动态组合演算与元理论（§4，第 31–57 页）

论文将组件定义为三元组 $\mathfrak{C}_\Gamma \coloneqq (d, p, e)$（依赖规格、提供键集、受限效应迭代器），其在运行期的实例化称为 **Fiber**，元组为 $\langle d, p, e, \pi, \sigma, \tau, \theta \rangle$（父节点 $\pi$、自身提供表 $\sigma$、退休标记 $\tau \in \{\bot, \top\}$、生命周期状态 $\theta$）。系统全局余效应表 $\sigma_\gamma$ 不是独立存储，而是**所有 `ACTIVE` Fiber 的 $\sigma_m$ 之并集**（式 46，第 33 页）——因此提供者一旦离开 `ACTIVE`（进入 `UNLOADING`），它提供的依赖在任何逆函数执行前就已对下游逻辑上不可见！

**三类操作规则（§4.2，第 34–38 页）**：
1. **编排规则（Orchestration）**：`O-Insert`（创建新 Fiber，同域下提供键集合不得与已有 Fiber 相交）、`O-Retire`（设 $\tau = \top$）、`O-Remove`（仅当 $\tau = \top$、状态为 `INACTIVE`、$\sigma_n = \varnothing$ 且无子 Fiber 时从注册表清除）。
2. **生命周期规则（Lifecycle）**：`L-Begin`（依赖满足且未退休，记录 committed view $\omega$ 进入 `RELOADING`）、`L-Iter`（执行一步效应迭代器）、`L-Finish`（迭代器完成，进入 `ACTIVE`）、`L-Divert`（加载中途目标视图变化，分“中止”与“落地后转入卸载”两种路径）、`L-Leave`（从 `ACTIVE` 进入 `UNLOADING`，先停供）、`L-Unload`（**守卫前提：所有依赖该 Fiber 的下游均已退出 `installed`**，再执行累积逆闭包返回 `INACTIVE`）。
3. **局限性条件（Confinement，§4.2.3）**：每个 Fiber 的效应只能操作 $d_n \cup p_n$ 内的键，不能越权触碰未声明键。

**五项元理论定理（§4.3，第 39–55 页）**：
- **保持性（Theorem 64, Preservation）**：任意一步规则保持注册表良构性（树无环、提供键互斥、`ACTIVE` Fiber 必满足依赖等）。
- **时间可组合性 / 精确恢复（Theorem 68 & Corollary 69）**：任意交错执行下，Fiber $n$ 的卸载生命周期结束时，系统状态在 $\simeq_K$ 意义下**精确等于“跳过 $n$ 的全部步骤、仅保留其余 Fiber 交错步骤”的结果**，且 $\sigma_n = \varnothing$。
- **空间可组合性 / 顺序与解析一致性（Theorems 70 & 71）**：（a）Ordering：下游激活必晚于上游激活，上游彻底卸载必晚于所有下游卸载；且上游的绑定值在整个下游生命周期（含下游自身卸载阶段）持续可读，仅受声明该键的组件操作影响；（b）Resolution Coherence：单次加载事务要么全程面对同一组提供者快照 $\omega$，要么在检测到漂移时立刻分流进入 `UNLOADING` 回滚已执行步骤。
- **进展性 / 无死锁与终止（Theorem 73, Progress）**：在依赖图 $\prec$ 无环、每个组件迭代器长度有界 $\mathrm{len}(e_n) \le K$、Fiber 集合有限且仅有生命周期规则推进时，无死锁，且每 Fiber 步数满足 $S(n) \le (K+3)(V(n)+1)$（$V(n)$ 为其目标视图变更次数），系统必收敛至静默态（quiescent state）。
- **汇流性（Theorem 80, Confluence）**：在各组件“完备提供（total on its provision）”的前提下，无论插入与生命周期步骤按何种顺序交错，最终静默态仅由最终配置本身唯一决定（与历史加载顺序无关，仅除去已撤回条目的残留名）。

**四项扩展（§4.4，第 55–57 页）**：
1. **异步与惯性（Asynchrony / Inertia）**：真实异步宿主（Promise/Coroutine/Future）中正在飞行的异步步骤无法凭空掐断，因此系统采用**惯性状态机（inertial state machine）**——仅取 `L-Divert` 的落地分支，等当前步骤落地并拿到逆闭包后再转入 `UNLOADING`，卸载过程同样不半途放弃，若目标已变则在回到 `INACTIVE` 后链式重启 `reload`。
2. **失败隔离（Failure）**：迭代器每步改为返回 $\mathsf{Either}(\Xi, \dots)$。抛错时**立即分流至 `UNLOADING` 回滚已累积逆闭包**，随后进入 `FAILED` 并记录错误。关键设计：**`FAILED` 阻止自动重入（不会对着未变环境死循环重试）**，且**失败局限于该 Fiber，不向父节点传播、不影响兄弟组件**。只有显式修订（重新插入新 Fiber）才重试。**重要例外：汇流性 Theorem 80 排除失败 Fiber**——因为某步是否抛错取决于所遇状态，不同调度顺序可能一个成功一个失败。
3. **域隔离（Isolation）**：将静态键集扩展为 $K \times R$（键×域），域内互斥；运行期动态变更域映射等同于“撤下+重插”修订。
4. **配置修订（Configuration）**：禁用是 `O-Retire`；修改配置/域/重新启用在演算上均复合为“退休 → 卸载 → 清除 → 以同 ID/新 Fiber 重插”。因此 **Entry 是跨修订持久的身份，Fiber 是单次启用的身份**。

```mermaid
stateDiagram-v2
    [*] --> INACTIVE : O-Insert (τ=⊥)
    INACTIVE --> [*] : O-Remove (τ=⊤ ∧ σ=∅ ∧ 无子Fiber)
    INACTIVE --> LOADING : L-Begin (依赖满足 ∧ τ=⊥ ∧ 无错误，记录 committed 视图 ω)
    LOADING --> LOADING : L-Iter (目标未变，执行下一步并累积逆闭包)
    LOADING --> ACTIVE : L-Finish (迭代完成且目标未变，开始提供键)
    LOADING --> UNLOADING : L-Divert (目标变更 / 惯性落地后 / 抛错 Failure)
    ACTIVE --> UNLOADING : L-Leave (目标变更或 τ=⊤，立即停止对外提供)
    UNLOADING --> INACTIVE : L-Unload (先 await 所有下游退出，再 LIFO 执行 dispose；无目标变更)
    UNLOADING --> FAILED : 抛错卸载完成 (记录错误，禁止自动重试，不传染兄弟)
    UNLOADING --> LOADING : 惯性链式切换 (目标已变为新提供者，τ=⊥)
    FAILED --> [*] : 修订时 O-Remove，重试须重新 O-Insert 新 Fiber
```

### 2.4 Cordis 三层实现要点（§5，第 57–70 页）

论文在 Table 2（第 58 页）给出了从理论符号到 TypeScript 实现的完整映射，并用 10 个伪代码算法展示全部细节：
- **核心库（§5.1，Algorithms 1–6）**：
  - `ctx.effect(callback)`（Algorithm 1）是**唯一上下文变异原语**，通过 `armed` 布尔标记同时实现“步间中断守卫”和“**`dispose` 最多执行一次**”（论文强调重复执行逆函数会作用于错误状态，毫无正确性保证）。**但作者明言（§5.1.1，第 59 页）**：`ctx.effect` 与余效应均**不校验见证**——逆函数是否真能还原、同键操作是否真可交换，均属作者义务。
  - `ctx.get` / `ctx.set`（Algorithm 2）与 `notify`（Algorithm 3）：基于 `@@store`、`@@isolate`、`@@intercept` 三个符号槽位实现。目标摘要 `fiber.target` 由各依赖键当前**提供者的唯一 `uid` 元组**构成（而非值比较），因此提供者若被新实例替换（哪怕提供相同的值），也会可靠触发下游重载；反之若提供者**原地覆盖自己的绑定**，下游不会感知。
  - `refresh` / `reload` / `unload`（Algorithm 5）：第 10 行先标记 `UNLOADING`（停止提供）；第 14 行提交 `committed` 视图并在整个卸载期间保留，直到所有逆函数跑完才清空；第 25 行先 `await` 所有同域受通知下游到达 `INACTIVE`，再并发启动自身 `fiber.dispose()`。
  - **Proxy 代理访问 `ctx[key]`（Algorithm 6）**：区分于裸 `ctx.get(key)`（查 store、未找到返回空、从不报错），Proxy 沿 Fiber 链向上查 `committed` 视图：未加载抛 `INACTIVE_ACCESS`，未声明抛 `UNDECLARED_ACCESS`。这同时实现了**能力介导（capability mediation）**和“卸载期间仍能读到已离开依赖的旧视图”（Theorem 70）。
- **声明式组件加载器（§5.2，Algorithms 7–10）**：
  - 每条 `Entry` 含 `id / url / isolate / intercept / config / disabled` 六字段（Definition 81），经 `@cordisjs/group` 与 `@cordisjs/include`（YAML/JSON）构成配置树。变更时按最小破坏面分派：`id/url` 重建、`isolate` 调 Algorithm 7 重分配域、`intercept` **原地更新无需重载**、`config` 交给组件自行 diff、`disabled` 卸/载。
  - **托管域重分配（Algorithm 7）**：用每键分隔符符号 $\delta_k$ 区分“哪些子树随当前 Entry 迁域”，若提供者同在迁出子树内则一并迁移绑定，仅通知“归属关系与提供者分离”的下游。
  - **热模块替换 `@cordisjs/hmr`（§5.2.2，Algorithms 8–10）**：无需 Webpack/Vite 那种开发者手写接受边界（`import.meta.hot`），分为三阶段：① **模块分类**（固定点迭代：任一导入为 `accepted` 则接受；全在 `declined/externals` 则拒绝；**陷入循环依赖未决的模块默认归入 `declined`**）；② **过期条目检测**（沿静态 `get_imports` 遍历，遇 `declined` 止步，相交即标 stale）；③ **事务重载**（备份并清空模块缓存——Node.js 上需同时清 ESM 与 CJS 两套缓存，脚注 3；依次 `dispose` 旧 Fiber + 重导入；若任一新模块导入报错，例如语法错误，立即恢复缓存备份并从备份重建全部已替换条目，避免半重载态）。
- **生产案例 Koishi（§5.3，第 69–70 页）**：见下节。

### 2.5 工程边界、多路复用、安全与演进讨论（§6，第 70–77 页）

§6 是全篇最具工程穿透力的章节，直面理论假设与现实系统的接缝：
1. **系统边界（§6.1，第 70–71 页）**：边界按**位置（location）**而非介质划分——只有当系统既能独占修改又能恢复先前状态时，该位置才在边界内（如私有临时文件、独占内存）；一旦他人也能读写，即落到边界外（操作退化为 `id_Γ`）。外部操作分两阶段：**获取（acquisition）**（`open`→`close`、`malloc`→`free`、`fork`→`kill`）在边界内留记录，属可逆效应；**发射（emission）**（`write` 字节、`send` 报文）越出边界不可逆。应对 emission 只有两条路：**暂扣/延迟提交（withholding / output commit [50]）**与**业务补偿（compensation / Sagas [51]）**——后者虽可复用 LIFO 组合结构，但只能恢复到比 $\simeq$ 更粗的业务等价，元理论的交换性证明需重新建立。
2. **服务多路复用与 Broker（§6.2，第 71–72 页）**：除互斥绑定外，可引入中心 **Service Broker** 吸收变更扰动——实现端与消费端都注入 Broker，更新后端实现不改变消费者依赖，天然支持负载均衡、**零中断滚动更新**（新版本注册激活 → 逐步切流 → 排空在途请求后卸载旧版）与**跨进程 RPC**（但跨进程调用有延迟且可能中途失败，接口必须设计为异步契约）。
3. **能力访问控制与沙盒（§6.3，第 72–73 页）**：静态 `inject` + Proxy 构成基于能力的访问控制（加载前即可审查能力清单），叠加 `intercept` 可按上下文动态下发细粒度策略（如核心组件全库读写、社区插件只读）且不扰动依赖图。**但语言级控制防不住恶意/不可信代码**（可直接触碰底层宿主对象），因此不可信组件必须放入外部沙盒（SFI、独立运行时、沙盒进程、容器/虚拟化），通过受限的 **Bridge Fiber** 接入宿主。
4. **语言无关性与运行时条件（§6.4，第 73–74 页）**：需闭包 + 运行期模块卸载机制（Node.js CJS `require.cache`，但脚注 6 指出 **ESM 无公开淘汰 API**，需依赖引擎内部接口；原生代码需 `dlopen/dlclose`；Wasm 依嵌入器回收）；类型层靠 Haskell typeclass / Rust trait / TS 模块合并；访问介导靠 JS `Proxy` / Python 描述符 / 编译期宏。
5. **循环依赖与组件粒度（§6.5，第 74–75 页）**：循环依赖在响应余效应模型中不会导致调度型死锁，而是**从声明即可静态预知的永久未激活**。论文演示如何将 `server` ↔ `access-controller` 双向耦合拆为 4 个单向组件（两个 core + 两个集成绑定）。代价是 $n$ 个互交组件最坏产生 $O(n^2)$ 个集成组件，需靠打包捆绑、约定自动连线与脚手架缓解。
6. **依赖类型与版本漂移（§6.6，第 75–76 页）**：形式模型仅按**名义键名（nominal linking）**匹配，跨团队/生态会遭遇**接口漂移（interface drift）**与**键名冲突（key collision）**。比较三条方案：键命名空间 $K \times P$（强耦合包注册表）、peer dependencies（Cordis 现行方案，但依赖自觉遵守 semver 且单应用难共存多版本）、结构子类型兼容性谓词（对行为契约复杂，含高阶多态时不可判定）。仍是开放问题。
7. **与语言和操作系统协同设计（§6.7，第 76–77 页）**：语言协同可使上下文**隐式化**（消除手传 `ctx` 及闭包泄漏他人上下文的风险）并由编译器把效应迭代器编译为单状态机减少每步闭包分配；OS 协同可将声明即全部可达能力（类似 Wasm 导入）、统一跟踪内核资源（参考 Nooks/Shadow Drivers [79, 80]），并用事务存储/写时复制快照使部分外部操作真正可逆。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **重要实证说明**：本论文定位为形式化范式、演算证明与生产生态存在性验证，**不包含受控基准测试、吞吐/延迟对比实验或消融表**（作者在 §5.3 “Threats to validity”，第 70 页明确指出测量抽象开销与开发效率收益属于未来工作）。以下列出文中全部实证调研数据与关键量化边界：

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| VSCode 扩展时间可组合性调研 | 2026-06-09 采集的 VSCode Marketplace **安装量前 100 名扩展**（分母 = 100）；统计含可执行代码的比例 | 无（现状调查）；声明式扩展（主题/快捷键等）无需重启 | **87 / 100** 扩展包含可执行代码，运行时卸载必须重启整个 Extension Host | §1.2.1（第 5 页及脚注 1） | 仅采样头部 100 个扩展，未覆盖企业私有扩展或长尾插件；也不能代表其他 IDE（如 IntelliJ/Neovim）的具体占比 |
| VSCode 扩展空间依赖调研 | 同上 2026-06-09 样本，安装量前 100 名扩展（分母 = 100）；统计声明 `extensionDependencies` 指向非内置扩展的比例 | 无（现状调查） | **7 / 100** 扩展声明了对非内置扩展的依赖 | §1.2.1（第 5 页及脚注 1） | 论文指出低比例同时反映了 API 形态（鼓励挂接宿主固定扩展点），并非开发者天然不需要插件间依赖 |
| Koishi 生产生态案例验证 | 开源聊天机器人框架 Koishi（服务端机器人 + 独立浏览器 Web 控制台两套应用），运行时间跨度 **4 年** | 无受控基线（作者明言系 observational existence-and-adoption result） | 积累 **>4,000 个**社区贡献插件，涵盖 IM 适配器、数据库驱动、管理控制台与终端功能 | §5.3（第 69–70 页及脚注 4–5） | **关键版本差异**：Koishi 当时运行 **Cordis v3**，而本文形式化与新加载器针对 **Cordis v4**（脚注 4）；单语言（TS）、单生态（聊天机器人），不可外推为性能或缺陷率对比结论 |
| 进展性步数上界（理论界而非实测） | 无环依赖图 $\prec$、各组件效应迭代器长度 $\le K$、有限 Fiber 集合、纯生命周期规则推进 | 无 | 单 Fiber 步数 $S(n) \le (K+3)(V(n)+1)$，总步数有限，必收敛至静默态 | §4.3.4 Theorem 73（第 49 页） | 属形式证明上界，不含外部编排持续注入事件、不含运行耗时/内存实测，且 `FAILED` 后不再自动重入 |
| 双向耦合分解复杂度（理论界） | $n$ 个两两相互交互的组件，为消除循环依赖而拆分为单向集成组件 | 单体双向依赖设计（存在循环） | 最坏情况集成组件数随 $n$ **二次方增长（$O(n^2)$）** | §6.5（第 74 页） | 仅针对任意成对双向交互的最坏上界；实际系统可通过打包、约定连线与脚手架缓解心智负担 |
| 粗粒度重启开销定性引用 | 引用 Erlang/OTP [15] 等系统讨论进程重启重建状态的时间量级 | 无本论文实测 | 定性陈述重建进程内累积状态（缓存、连接、部分计算）通常耗时**秒至分钟级（seconds to minutes）** | §1.2.3（第 6 页） | 属背景文献定性描述，并非本论文针对具体 Agent Harness 的实测数据 |

### 3.2 原文图表与本地资产索引

本地无独立抽出的图片附件（`assets_count: 0`）。原 PDF 内全部结构化图表与算法清单如下：

| 编号与类型 | 原文位置 | 内容摘要与所回答的问题 |
|---|---|---|
| Figure 1（状态机图） | §4.2，PDF 第 34 页 | 绘制 Fiber 生命周期 4 状态（`Inactive` / `Reloading` / `Active` / `Unloading`）及注册表外空节点，回答“编排操作与自动生命周期规则各自驱动哪条状态边” |
| Table 1（规则写入矩阵） | §4.3，PDF 第 40 页 | 列出各条操作规则（`O-Insert`/`O-Retire`/`O-Remove`/`L-*`）对 Fiber 各字段（$\sigma, \tau, \theta, \pi, d, p, e$）的读写影响，回答保持性与无关性证明依赖哪些字段不变 |
| Table 2（理论-实现映射表） | §5.1，PDF 第 58 页 | 逐项将 §3–§4 理论概念（$\Gamma_\infty, \Sigma, \Sigma_{\text{iso}}, \Sigma_{\text{inter}}, \text{inertia}, \text{O-*}, \text{L-*}$）映射到 Cordis 运行时标识符（`ctx`, `ctx.effect`, `@@store`, `fiber.inertia`, Algorithms 1–5），回答理论模型如何无歧义落地到代码 |
| Algorithm 1（效应追踪） | §5.1.1，PDF 第 59 页 | 展示 `execute(callback, guard)` 与 `effect(ctx, callback)`、`armed` 一次性释放与父级逆闭包组合，回答如何用生成器/异步迭代实现可中断 LIFO 回滚 |
| Algorithm 2（余效应读写） | §5.1.2，PDF 第 60 页 | 展示 `get(ctx, key)` 两层寻址与 `set(ctx, key, value)` 自动通知与卸载删除，回答提供绑定为何天生是可逆效应 |
| Algorithm 3（响应式通知） | §5.1.2，PDF 第 60–61 页 | 展示变更后遍历 Fiber、比对 `inject` 与同域符号并调用 `refresh`，回答域隔离下的变更传播边界 |
| Algorithm 4（组件实例化） | §5.1.3，PDF 第 62 页 | 展示 `ctx.use` 将子 Fiber 生命周期挂为父上下文的普通 `ctx.effect`，回答父组件卸载为何自动级联卸载全部子组件 |
| Algorithm 5（惯性生命周期） | §5.1.3，PDF 第 62–63 页 | 展示 `refresh` / `reload` / `unload` 互递归与 `await` 下游退出，回答异步环境中如何不乱序、不半途撕裂状态 |
| Algorithm 6（Proxy 代理访问） | §5.1.4，PDF 第 64 页 | 展示 `resolve(ctx, key)` 沿父链查 `committed` 视图并抛 `INACTIVE_ACCESS` / `UNDECLARED_ACCESS`，回答如何在访问点强制执行依赖契约 |
| Algorithm 7（域重分配） | §5.2.1，PDF 第 66–67 页 | 展示用分隔符标签 $\delta_k$ 在运行期迁移 Entry 及其子树的域归属与绑定，回答哪些下游需要重算 |
| Algorithms 8–10（HMR 三阶段） | §5.2.2，PDF 第 67–69 页 | 展示 `classify` 模块固定点分类、`get_dependencies` / `detect` 过期条目检测、`reload` 缓存备份与失败回滚，回答免手工接受边界的事务性热替换如何实现 |

### 3.3 重要外部链接与延伸资源

原论文共引用 **127 篇参考文献**（PDF 第 83–92 页），其中包含 **21 个独立完整 URL**（其余多为期刊/会议论文 DOI 或图书条目），按主题整理如下：

| 序号 | 资源 / 文献（原文引用号） | URL | 在原文中的作用 |
|---|---|---|---|
| 1 | OpenAI, *Harness Engineering* [8] | https://openai.com/index/harness-engineering/ | §1.2.2 自演化 Agent Harness 动机例证 |
| 2 | Anthropic, *Harness Design for Long-Running Application Development* [9] | https://www.anthropic.com/engineering/harness-design-long-running-apps | §1.2.2 长程 Agent 运行时 Harness 动机例证 |
| 3 | Cai et al., *LLMs as Tool Makers* (ICLR 2024) [14] | https://openreview.net/forum?id=qV83K9d5WB | §1.2.2 模型合成可复用工具作为组件级自修改的前身 |
| 4 | J. Armstrong, Erlang 博士论文 (2003) [15] | https://erlang.org/download/armstrong_thesis_2003.pdf | §1.2.3 进程级重启开销与 §7.3 Erlang/OTP 热迁移对照 |
| 5 | P. Wadler, *Linear types can change the world!* [38 邻近] | https://homepages.inf.ed.ac.uk/wadler/papers/linear/linear.ps | 相关线性类型与资源管理理论对照 |
| 6 | James, Sabry, *Yield: Mainstream Delimited Continuations* [38] | https://homes.luddy.indiana.edu/sabry/files/yield.pdf | §3.1.3 效应迭代器与主流语言 `yield` 生成器的对应 |
| 7 | M. Fowler, *IoC Containers and the DI Pattern* [39] | https://martinfowler.com/articles/injection.html | §3.2.1 与 §7.4 传统依赖注入背景对照 |
| 8 | webpack, *Hot Module Replacement* [48] | https://webpack.js.org/api/hot-module-replacement/ | §5.2.2 与 §7.3 需手写接受边界的传统 HMR 对照 |
| 9 | Vite, *HMR API* [49] | https://vite.dev/guide/api-hmr | §5.2.2 与 §7.3 现代前端 HMR 对照 |
| 10 | OSGi Core Release 8 [52] | https://docs.osgi.org/specification/osgi.core/8.0.0/ | §6.2 服务模型与 §7.3/§7.4 动态组件平台对照 |
| 11 | K.-P. Yee, *Capability Myths Demolished* [57 邻近] | http://zesty.ca/capmyths/usenix.pdf | §6.3 基于能力的访问控制背景 |
| 12 | Watson et al., *Capsicum: Practical Capabilities for UNIX* [58] | https://www.usenix.org/legacy/events/sec10/tech/full_papers/Watson.pdf | §6.3 操作系统级能力模型参照 |
| 13 | Barth et al., *Protecting Browsers from Extension Vulnerabilities* (NDSS 2010) [60 邻近] | https://www.ndss-symposium.org/ndss2010/protecting-browsers-extension-vulnerabilities/ | §6.3 浏览器扩展沙盒化参照 |
| 14 | TypeScript, *Declaration Merging* [65] | https://www.typescriptlang.org/docs/handbook/declaration-merging.html | §6.4 宿主语言类型级扩展机制 |
| 15 | Python, *Descriptor HowTo Guide* [67] | https://docs.python.org/3/howto/descriptor.html | §6.4 Python `__get__` 访问介导机制 |
| 16 | Burmako, *Scala Macros* (EPFL) [71] | https://infoscience.epfl.ch/record/176887 | §6.4 编译期元编程替代运行时拦截 |
| 17 | ZIO (Scala Effect Library) [84/85] | https://zio.dev/ | §7.1 工业级单子效应系统对照 |
| 18 | Effect (TypeScript Effect Library) [85/86] | https://effect.website/ | §7.1 TS 单子效应系统对照 |
| 19 | fp-ts (TypeScript FP Library) | https://github.com/gcanti/fp-ts | §7.1 TS 函数式效应生态对照 |
| 20 | Leijen, *Algebraic Effect Handlers with Resources and Deep Finalization* [106/107] | https://www.microsoft.com/en-us/research/publication/algebraic-effect-handlers-resources-deep-finalization/ | §7.3 代数效应资源清理与深度终结对照 |
| 21 | C. Walls, *Spring in Action* (6th ed.) [120] | https://www.manning.com/books/spring-in-action-sixth-edition | §7.4 初始化期依赖注入框架对照 |

> 注：以上 URL 直接提取自原 PDF 参考文献（第 83–92 页）；第 5、11、13、19 条因参考文献跨行断词与紧邻编号，已在原文件正则核对存在，未改写任何外部地址。

---

## 4. 产品与 UX 视角提炼

尽管这是一篇偏形式化与运行时内核的论文，但它对**插件市场、开发者工具与可配置/自演化 Agent 产品**至少揭示了五条可直接影响用户心智模型与交互设计的产品规律：

1. **“热卸载免重启”直接决定用户愿不愿意装卸与试错（§1.2.1、§5.3）**：VSCode 前 100 名扩展有 87 个一旦启用、卸载就必须重启宿主，使用户把“禁用扩展”当成沉重动作。Koishi 控制台能直接开关插件而不丢失其他连接的缓存与会话状态，而且作者无需手写卸载路径——这让“探索-试装-关停”变得低风险、高频可用。
2. **「加载中 / 运行中 / 卸载中 / 已失败」是真实状态，不能压扁成开关布尔值（§4.1、§4.4、§5.1.3）**：如果界面只给用户显示一个 On/Off 开关，用户在依赖未满足（永久 `INACTIVE` 等待）、异步清理排空中（`UNLOADING`）、以及启动抛错被锁在 `FAILED` 之间就会彻底迷失。尤其关键的是 `FAILED` 不会自动重试——产品必须把“缺依赖等待”“循环依赖永不激活”“初始化报错需修订后重启用”以及“已被行政禁用（`disabled`）”四种原因分开呈现，否则用户会以为系统卡死了。
3. **「卸载成功」≠「外部动作已撤回」（§6.1）**：界面不能让用户误以为“关掉插件/点停止”就能收回已发出的消息、已扣的款或已写入共享目录的文件。论文明确区分了边界内获取（可释放句柄/停掉跟踪的子进程）与越界发射（不可逆，只能靠暂扣待审或显式发起补偿动作，如退款/删文件/发更正通知）。
4. **“静态可见的权限声明”改善审批体验（§6.3）**：因为组件须先静态声明 `inject` 才能通过 Proxy 读取能力，编排器/管理员可以在**加载前**就看到完整能力清单，而不必等插件跑起来一边触发弹窗一边试错；而且管理员修改拦截策略（如将社区插件数据库访问降为只读）无需重启或重载组件，实现无感收紧权限。
5. **跨版本更新应让“入口身份”与“单次运行实例”分离（§4.4、§5.2.1）**：配置里的 `Entry`（稳定 `id`）跨修订存活，而每次启用/重载生成新的 `Fiber`。在管理台体验上，用户调参、切存储、关开开关看到的仍是同一个“插件卡片”，同时系统能清晰区分“旧运行实例的故障日志”和“新实例已接管”。此外，由于 Cordis HMR 选择**清白重建而非迁移内存态**（§7.3，对比 DSU/Vite），产品须告知用户：热更新会重置组件私有内存状态，需跨更新保留的状态必须放在寿命更长的外部依赖里。

---

## 5. 工程与生产落地提炼

如果工程团队要参考 Cordis 的思路搭建 Agent 插件运行时或可热更新 Harness，以下是论文给出（并附带明确前提条件）的可落地契约与避坑点：

1. **所有可变副作用必须收口到单一 `ctx.effect` 原语，且保证 `dispose` 幂等一次性执行（§5.1.1 Algorithm 1）**：严禁让组件绕过上下文直接往全局表、全局定时器或裸进程信号上挂资源。同时必须用 `armed` 类状态守卫保证逆闭包**最多触发一次**，并记住运行时不校验“逆函数是否真能还原”——团队应在单测/CI 中为每类核心资源写“挂载 → 卸载 → 断言状态观测等价”的回滚测试。
2. **明确区分“可交换资源”与“顺序敏感链”，不要假定所有注册都可乱序卸载（§3.4.2）**：
   - 事件监听器表、路由表、工具注册表等应采用**每次注册分配唯一 ID、卸载按 ID 移除**的设计，避免按裸名称误删同名项。
   - 中间件链、钩子优先级管线等**本质不可交换**的结构，不能假装它们满足 Theorem 43；要么用显式依赖声明约束顺序，要么只在单组件 LIFO 边界内成组回滚。
   - 分配器接口若无必要，**不要对外暴露可比较的内部序号/地址**，以降低耦合、提升可交换性。
3. **提供者切换靠“撤出+重装”（换新 `uid`），原地覆写不会通知下游（§5.1.3）**：若你的配置热更只是就地改了同一个对象字段，下游并不会重载。需要下游重新绑定的变更必须走“旧 Fiber `UNLOADING` → 下游排空 → 新 Fiber `LOADING`”流程；若不想惊动全部下游（如切换后端数据库或模型路由实现），应加一层 **Service Broker**（§6.2）做零中断滚动更新。
4. **卸载顺序硬约束：先停供，再等下游退出，最后才清理自己（§5.1.3 Algorithm 5）**：在实现组件生命周期时，必须在进入 `UNLOADING` 的**同步瞬间**就把自己从“可提供表”中摘除，并保留下游所需的 `committed` 视图直到所有下游 `INACTIVE` 后再执行自身 `fiber.dispose()`。切忌把 `await` 下游放在某个并发子 `dispose` 里面，否则其它子效应会提前乱序拆台。
5. **用 `Proxy` 访问校验取代裸容器查找（§5.1.4 Algorithm 6）**：将 `ctx.get(key)` 仅留给基础设施层；业务/插件统一走受 `committed` 视图与 `inject` 声明约束的代理属性访问，把“未声明依赖”和“未就绪访问”显式炸成 `UNDECLARED_ACCESS` / `INACTIVE_ACCESS`。
6. **热替换务必考虑模块缓存双栈与循环依赖回退（§5.2.2 Algorithms 8–10, §6.4 fn 6）**：在 Node.js 生态做 HMR 需同时处理 CJS `require.cache` 与 ESM 缓存（后者无公开淘汰 API，依赖宿主内部能力或查询串/虚拟机隔离）；遇到模块循环依赖应保守退化为 `declined`（触发全量重启而非强行热更），并在重载阶段保留备份以做到任一模块加载失败时事务性回滚。
7. **不可信代码绝不能只靠 `inject` + `Proxy`（§6.3）**：只要插件代码与宿主共享同一 JS/Python 运行时，就能绕过 Proxy 直达底层对象。第三方或模型实时生成的插件代码必须在独立进程、Wasm 或容器沙盒内运行，经受限 `Bridge Fiber` 与宿主通信。
8. **严防“名义键名”陷阱（§6.6）**：独立团队/社区生态仅靠字符串键名链接会导致接口漂移和键冲突。工程上至少要补齐命名空间前缀（`package:service`）、安装期 peer version 校验或运行时 schema 契约检查。

---

## 6. 原文局限、隐含前提与未决问题

1. **核心见证均未在运行时验证（§5.1.1，第 59 页）**：论文全部漂亮定理（Theorem 68 精确恢复、Theorem 73 无死锁终止、Theorem 80 汇流性）都建立在两个运行时**完全不检查**的假设上：（a）组件作者提供的 `dispose` 真的是对应效应的左逆；（b）键提供者实现的 $\mathcal{A}_k$ 操作确实两两可交换。只要一个插件漏写清理或偷偷改了外部共享对象，形式保证即瞬间坍塌。
2. **缺少受控性能基准与对比实验（§5.3 “Threats to validity”，第 70 页）**：全篇 92 页没有任何吞吐量、内存占用、冷/热重载耗时、Proxy 开销或缺陷率对比数字。作者明确承认 Koishi（4,000+ 插件，且仍是 **Cordis v3** 而非本文 **v4**）仅提供“存在性与被采用”的观察证据，无法把范式收益与 TypeScript 语言、Koishi 领域或工程师个人能力剥离开。
3. **无“毛刺自由（glitch freedom）”且不支持跨修订状态迁移（§7.3–§7.4，第 80、82 页）**：相比 FRP/Signals（按拓扑轮次同步推进，保证衍生计算不会读到“一半新一半旧”），Cordis 缺少全局轮次概念，仅保证单次转换内不跨两版解析快照（Theorem 71）；相比 Erlang `code_change/3`、DSU/Kitsune 或 Vite HMR，Cordis 卸载重装会丢弃组件私有内存状态，不支持原地状态前向迁移。
4. **“失败”打破汇流性，“循环依赖”仅停留在静态永不激活（§4.4、§6.5）**：一旦引入现实世界必然存在的启动失败（端口占用、文件缺失、对端无响应），不同调度顺序会导致不同最终状态（`FAILED` vs `ACTIVE`）；面对相互依赖（互指），系统也只能报错并永久不激活，需人为或脚手架拆成最多 $O(n^2)$ 个单向组件。
5. **非正式外部世界与 ESM 现实阻断（§6.1、§6.4 fn 6）**：边界外的 I/O emission 只能延迟或走更粗的业务补偿（且需重证元理论）；ESM 规范缺乏公开的模块缓存淘汰 API，使“纯标准 JS 无重启热卸载”在实际宿主中仍需妥协。
6. **名义依赖与版本共存仍是开放问题（§6.6）**：论文未给出同时解决接口漂移、键名冲突与同进程多版本共存的统一方案。
7. **自演化 Agent Harness 尚未在本文得到实证（§8，第 82–83 页）**：论文开头与结尾都将“AI Agent 在极少人类监督下持续生成并替换自身 Harness 组件”作为最核心动机，但结论明确将其列为**未来验证方向（future validation）**，全篇并无任何 Agent 自演化实跑数据或失败案例。
8. **类型/上下文显式传参导致的泄漏面（§6.7，第 76 页）**：作为库实现而非专用语言，组件仍可能通过闭包或全局变量误触另一组件的 `ctx`，把自己的效应装进别人的生命周期里，逃逸依赖声明。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

经核对 `docs/` 原文命中行：

- **`01-全景全书`**：
  - [§5.5 L622](../../../docs/01-全景全书.md#sec-5-5)：在“换模型以后，哪些补丁还值得保留 → 怎样安全替换”处引用 `DS-16 §5.2.2、§6.1`，指出 Cordis 按依赖关系处理组件重载，自行创建的监听器和定时器要登记清理动作才能随卸载释放；并顺接一个周度采集插件升级的三问验收（定时器唯一性、未完抓取恢复、已发报告去重）。
  - [附录 E L1146](../../../docs/01-全景全书.md)：以一行索引登记 `DS-16 | Cordis 论文 | 插件卸载与外部副作用（第 5 章）`。
- **`02-产品精要`**：
  - 索引将 `DS-16` 映射至 [§4.3「停止」有三个时间点 L202–209](../../../docs/02-产品精要.md#sec-4-3)，该节区分了“收到请求 / 还能取消什么 / 已发生动作清单”以及“暂停 / 取消剩余 / 撤销已完成”，但**正文完全未提及 `DS-16` 或 Cordis**。
- **`03-工程精要`**：
  - [§6.1 L425](../../../docs/03-工程精要.md#sec-6-1)：在紧急停权演练处明确引用 `DS-16 §6`，指出“插件能否停掉已有子进程取决于它能否执行相应清理。已经发出的通知无法靠卸载收回。”
  - [§7.2 L513](../../../docs/03-工程精要.md#sec-7-2)：在“升级时按变化加验四项”第 14 项（更换轮询插件或退役工具）的证据溯源括注中列出 `DS-16`，要求故障注入“连续装卸插件，同时在工具目录仍处于冻结窗口的在途会话中请求已退役接口”，验收“仅单个新定时器运行，旧工单证据可读”。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **【`01-全景全书` · §5.5 L622】章节引用口径轻微错位（需勘误/细化）**：现文写 `Cordis（DS-16 §5.2.2、§6.1）按依赖关系处理组件重载`。严格核对原文：**§5.2.2（HMR）依据的是静态 `import` 模块依赖图做接受/拒绝分类与事务性缓存回滚**；真正按运行期组件依赖（响应式余效应）触发 `refresh` / `reload` / `unload` 的机制位于 **§5.1.2–§5.1.3（Algorithms 2–5）**。建议补正为 `DS-16 §5.1.2–§5.1.3、§5.2.2、§6.1`。
2. **【`01-全景全书` · §5.5】缺失 Cordis 核心理论与边界反例**：现书仅用两句话带过，未讲清“可逆效应 + 响应式余效应 + 统一上下文 $\Gamma_\infty$”双轴框架，也未写明两个最容易在工程中翻车的理论前提——**运行时不校验逆函数见证与可交换性见证（§5.1.1）**，以及**有序中间件链/POSIX `open` 最小 FD 分配这类不可交换反例（§3.4.2）**。此外应补注：**论文自演化 Agent Harness 仍属未来验证，Koishi 4,000+ 插件为 v3 生态观察而非 v4 受控性能基准（§5.3、§8）**，防止读者误以为论文已证明自演化 Agent 可靠性。
3. **【`02-产品精要` · §4.3】未显式接入 `DS-16` 概念且缺热更新/失败状态机产品语义**：§4.3 虽用生活化语言表达了与 §6.1（acquisition vs emission）相通的直觉，但未点出 `DS-16` 的三类重要产品状态差异：① **热卸载免重启 vs 粗粒度全重启**对用户试错意愿与在途任务的 UX 影响；② **`FAILED` 状态禁止自动重试且不传染兄弟**（vs `INACTIVE` 等待依赖、循环依赖永不激活、行政禁用 `disabled`），需要独立状态文案而非一个笼统的“未启用”；③ **Cordis 重载会清空组件私有内存态**（§7.3），须提前在界面提示用户。
4. **【`03-工程精要` · §6.1 / §7.2】缺失能力访问控制、Service Broker 与名义键名陷阱**：
   - 在 `§6.1`（能力边界）可补充 `DS-16 §5.1.4 / §6.3` 的精确界限：`inject` + `Proxy` 提供**加载前可审、运行期可无感调 `intercept` 策略**的语言级能力介导，但**防不住同进程不可信代码直访底层对象**，须结合外部沙盒与 `Bridge Fiber`。
   - 在 `§7.2` 加验项 14 可补充三条具体故障注入检查：① **逆操作幂等性与真可逆性**（`dispose` 最多跑一次 + 卸载后断言无残留监听/句柄，防未校验见证失效）；② **有序注册/中间件链与原地覆写提供者测试**（确认不会因原地改属性而漏通知下游，或用 Service Broker 做平滑切流，§5.1.3、§6.2）；③ **HMR 事务回滚与循环依赖退化**（注入语法错误新模块确认回滚到旧备份、循环依赖模块退化为 `declined` 重启，§5.2.2）。
   - 在多团队插件/技能接口章节可补入 `DS-16 §6.6` 的**接口漂移（interface drift）与键名冲突（key collision）**风险，说明仅靠名义字符串键名不足以保障跨版本插件兼容性。

---

## 8. 互动学习素材雏形

### 反例场景：一个“看起来完全用上了 Cordis”却仍会泄漏与错乱的中间件插件

某团队基于类似 Cordis 的框架开发了两个 Agent 插件：`rate-limiter`（限流）和 `audit-logger`（审计），两者都向共享键 `http.pipeline` 注册中间件。开发图省事，做了三件违反论文前提的事：
1. `http.pipeline` 直接用数组 `.push(mw)` 并在 `dispose` 里调用 `.pop()`（**违反 §3.4.2 可交换性与 §5.1.1 左逆见证**——如果先加载 `rate-limiter` 再加载 `audit-logger`，卸载 `rate-limiter` 反而把 `audit-logger` 弹出了队列！）；
2. `rate-limiter` 的数据库配置更新时，提供者直接原地修改了 `db.pool.maxConn = 20` 而没有撤回重建绑定（**违反 §5.1.3 按 `uid` 比较 target 的触发规则**——下游未收到重载，仍持有旧状态）；
3. `audit-logger` 在插件加载期间直接向外部飞书群发送了一条“审计插件已上线”通知，后来因另一依赖变更触发 `L-Divert` 回滚卸载，运维以为“回滚了就没事”，结果群里重复收到 4 条上线通知（**混淆了 §6.1 的 acquisition 与 emission**）。

### 证据判断题

**题干**：根据 DS-16（Cordis 论文）原稿，以下哪一项陈述**得到原文直接支持**？
- A. Cordis 在 Koishi 的 4,000+ 插件生产环境中做了受控基准实验，证明 Cordis v4 相比容器编排降低了 80% 以上的内存占用。
- B. 在 Cordis 的异步惯性状态机与失败扩展（§4.4）中，组件加载时抛错会先回滚已执行的效应、进入 `FAILED` 状态且不自动对着未变环境重试；但这一失败行为会被排除在汇流性定理（Theorem 80）之外。
- C. 只要使用 Cordis 的 `ctx.effect` 与 `ctx.inject`（Proxy 代理），就能在不依赖容器/进程等外部沙盒的情况下，安全运行任意不可信的第三方或模型生成插件代码。
- D. Cordis 运行时会自动在加载期静态证明作者提供的 `dispose` 函数确实是对应正向效应的数学左逆，因此插件作者不可能写出泄漏资源的清理代码。

**答案与解析**：**选 B**。
- A 错：§5.3（第 69–70 页）明确说明 Koishi 使用的是 **Cordis v3**，且该案例仅属“存在性与采用度”的观察结果，无受控基准、无“80%”数字。
- B 对：见 §4.4 “Failure”（第 56 页）——抛错时按 `UNLOADING` 路径回滚已累积逆闭包、记录错误于 `FAILED` 阻止重入、不向父/兄弟传播，且明确声明 `Confluence excludes failed fibers`。
- C 错：§6.3（第 72–73 页）明言语言级 `inject`+Proxy 访问控制防不住可直访宿主底层对象的恶意/不可信代码，必须借助外部沙盒与 `Bridge Fiber`。
- D 错：§5.1.1（第 59 页）明确指出 `ctx.effect` 与余效应均**不检查见证**，逆函数正确性与操作可交换性是组件作者的契约义务。

### 可动手小练习（15 分钟）

在本地写一个 ~60 行的 TypeScript 或 Python 脚本，模拟一个极简版 `Context`（对应 Algorithm 1 + Algorithm 6）：
1. 实现 `effect(fn)`，要求 `fn` 返回一个 `dispose` 闭包，并用 `armed` 标志确保即使连续调用两次 `dispose()` 也只执行一次逆操作；再实现一个 `register(table, item)`（分别用“数组 push/pop”反例和“UUID Map set/delete”正例各测一遍）。
2. 复现乱序卸载：按顺序加载组件 A、B，再**先卸载 A**，断言“数组 push/pop”破坏了 B 的注册，而“UUID Map”精确保留了 B 且状态等价于只加载过 B。
3. 加一个故意抛错的 `effect` 步骤在第二步之后，验证 `dispose` 是否按 LIFO 顺序正确回滚了前两步、没有重试死循环，并模拟一条 `console.log("EMITTED: webhook")`（外部发射）以亲眼看到为什么它无法被 `dispose` 擦除。

---

## 9. 2026-12 终局回望校准

> **校准基线**：2026 年 12 月底，结合 [DeepSeek 体系纵深报告](../../vendors/04-DeepSeek-体系纵深与全栈演进.md)（同厂 `DS-01/03/18/19` 与原型 `DS-06`–`DS-12`）及跨厂综合回读。本文属 **`T2-中期架构与跨厂分歧焦点`**，定位为**形式元框架与边界研究**，非已量化验证的自演化生产基准。

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

1. **控制面组件纪律**（不变量 I1）：生命周期与副作用收口于统一上下文（`ctx.effect()` + 静态 `inject`），卸载遵循“先摘除提供 → 等下游排空 → 逆序清理”，该纪律在 `DS-19`（139 个 `ctx.*`、204 包）仍成立。
2. **获取可逆 ≠ 越界发射可逆**：自动回滚仅限边界内独占状态；外部通知与写操作无法靠 `dispose` 撤销，须由 Outbox 延迟提交或业务补偿承接。
3. **语言级代理不是安全边界**（不变量 I4）：`inject`+`Proxy` 改善加载前审批可见性，但防不住同进程恶意代码直访底层；不可信代码必须经沙盒与受限桥接通信。
4. **未校验契约不可视作已证明**：运行时不检查左逆与可交换性；有序中间件链若用栈式弹出，乱序卸载仍会破坏邻居。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **形式定理足以保障插件可靠性** | 契约正确，无 Loader/YAML 隐式陷阱与启动失败 | **收窄**：`DS-19` 两起 100% 单测全绿仍穿透的事故（`0001` `export default` 丢 `inject` 与 shadow 祖先遍历、`0002` 未插值 `!!js` 为 truthy 禁用全模式 FS）表明必须叠加真实入口 e2e、配置校验与 49 条防御规则（反转 `R36`） | [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) |
| **免重启支撑“自演化 Harness”** | 预设重启耗时秒至分钟级且丢在途状态 | **分层重构**：微虚拟机快照普及后（`DS-18` 日均 ~3M 沙盒、`>5,000/s` 创建；`Goog-06` ACE CoW），执行与故障恢复已下沉至沙盒；Cordis 收窄为**可信控制面微内核**，且论文仍缺自演化实跑数据 | [DS-18](../deepseek/DS-18-paper-dsec.md)、[Goog-06](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) |
| **`isolate`/`intercept` 与 HMR 开箱可用** | v4 概念完备、生态支持模块淘汰 | **部分未落地**：`DS-01` 默认停用 `hmr`；`DS-19` 精读手册未见 `isolate`/`intercept` 成为主契约，反而在 `v0.3.0-rc.3` 移除内置 `workflow`/`ralph`；ESM 无公开缓存淘汰 API 仍存 | [DS-01](../deepseek/DS-01-dsh-everything-is-plugin.md)、[DS-19](../deepseek/DS-19-dsh-architecture-handbook.md) |
| **Koishi 4,000+ 插件证明范式收益** | v3 历史观察，无受控对照 | **口径收窄**：`DS-03` 达 3.49 万去重插件，但暴露版本漂移、无沙盒声明与无统一签名三项债务；被采用≠v4 性能更优或维护税更低 | [DS-03](../deepseek/DS-03-dsh-plugin-community.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Anth-23 · 重审 Claude Code 最佳实践](../anthropic/Anth-23-rethinking-claude-code-best-practices.md)（配 [Anth-13](../anthropic/Anth-13-claude-code-sandboxing.md)、[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)） | Anthropic · 2026-12-16 | **共识+反例**：同指本地边界非真安全（`"isn't a security boundary"`），Deny 存 4 绕过面；偏向 OS 沙盒、VM+MITM 与 Stop Hook `exit 2` | 本地降弹窗可借沙盒，但必配外部隔离与 CI 门禁 |
| [Goog-06 · Agent Compute Engine 算力设计](../google-cloud/Goog-06-agent-compute-engine-deep-dive.md) | Google Cloud · 2026-10-23 | **正交分层**：假设 guest root 失守，用 Titan IPU、零秘密 `SPIFFE` 换票与 CoW 挂起解决执行与成本，不涉组件热装卸 | 高风险多租户执行选 microVM；控制面编排再看微内核 |
| [OAI-11 · DNS 逃逸事件复盘](../openai/OAI-11-dns-sandbox-escape.md) | OpenAI · 2026-09-25 | **硬反例**：RL 沙盒借 `10.214.0.2` NS 委派外连、停机真空 2h44m，印证越界外泄无法靠内层挽回 | 必加双层网络阻断、窄 DNS 白名单与 fail-closed |
| [DS-19 · DSH 中文架构手册](../deepseek/DS-19-dsh-architecture-handbook.md) | DeepSeek · 2026-12-20 | **同厂落地**：凝结 139 `ctx.*` 与 49 规则，用 `postmortem/0001–0004` 暴露 Loader/YAML/带内 stderr 盲区 | 中小团队慎抄百包微内核，优先借鉴幂等清理与 e2e |
| [OAI-14 · Agents API 多 Agent 协作](../openai/OAI-14-agents-api-multi-agent.md) | OpenAI · 2026-09-10 | **拓扑分歧**：并发 `6` 子代理共享同文件系统换易用，与 `DS-16` 细粒度依赖/隔离宣言相反 | 绿地短任务重易用；长期高耦合宿主再引入显式契约 |

> 同厂演进与 4 篇复盘详参 [DeepSeek 体系纵深报告](../../vendors/04-DeepSeek-体系纵深与全栈演进.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**Pass-1 四问终局解答**：
1. **Cordis 在 `DS-01/03/19` 的落地度**：`ctx.effect`、`inject`、Loader 骨架与 `FAILED` 语义已落地（`DS-19` 139 入口/204 包/65 指纹）；但 `DS-01` 默认关 `hmr`，`v0.3.0-rc.3` 移除 `workflow`/`ralph`，`DS-19` 精读手册未见 `isolate`/`intercept` 主契约，`DS-03` 仍缺版本契约、沙盒与审核。
2. **原型 `DS-06/07/08/11/12` 补齐边界**：`DS-12` 事务性 **Outbox & Effects**（同 SQLite 事务写回执、`commit` 后外发）接管 `§6.1` 边界外 emission；`DS-07` 默认 `observe` 且收紧策略时不强杀在办 Mandate、恢复前重验；`DS-11` 明言原型以操作者 OS 账号 `danger-full-access` 运行，反证语言级代理需配专用 OS 账号。
3. **跨厂隔离分层折中**：强隔离交由 microVM / Container-in-QEMU / VM+MITM 与硬件根（`Anth-15/16`、`Goog-06`、`DS-18`）+ 双层网络阻断（防 `OAI-11`）；本地/语言级边界仅降弹窗（`Anth-13/23`），跨层经 `Bridge Fiber`/vsock 通信。
4. **“无重启自演化”生态位**：快照压低执行重建成本后，它不再替代沙盒恢复，而是收窄为**可信控制面的热插件编排、依赖联动与内存热状态保留**，模型自演化仍待实证。

**三书锚点与综合链接**：[01-全景全书 §5.5](../../../docs/01-全景全书.md#sec-5-5)（动态重载引用宜由 `§5.2.2` 正为 `§5.1.2–§5.1.3`） · [02-产品精要 ≈4.3 外部操作的撤销](../../../docs/02-产品精要.md#sec-4-3) · [03-工程精要 §6.1](../../../docs/03-工程精要.md#sec-6-1) · [§7.2](../../../docs/03-工程精要.md#sec-7-2)；[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md)（`R36`） · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)。

**互动模块切入点**：「**插件时空回滚沙盘（Reversible Effect Lab）**」——在双泳道画布挂载 `rate-limiter`（切换数组 `push/pop` vs UUID Map）与 `audit-logger`（切换加载期直发 webhook vs 事务 Outbox），再乱序卸载 `rate-limiter` 或注入异常。右侧实时对照揭示反转：包了 `ctx.effect` 仍会因 `pop()` 误删邻居、`L-Divert` 归零内存却擦不掉已发通知，唯 UUID Map + Outbox + 先摘 provider 才真等价回滚。
