---
id: "Anth-10"
vendor: "Anthropic"
title_zh: "长周期应用开发的 Harness 设计"
title_en: "Harness design for long-running application development"
published_at: "2026-03-24"
era: "E3 (2026.02–2026.06)"
kind: "engineering"
domains:
  - "D5-长程框架与运行时"
  - "D1-编排与控制流"
  - "D6-评测与自进化飞轮"
  - "D2-循环与上下文工程"
official_url: "https://www.anthropic.com/research/harness-design-long-running-apps"
raw_path: "raw/anthropic/10-harness-design-long-running-apps.md"
assets_count: 10
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-10 · 长周期应用开发的 Harness 设计

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 长周期应用开发的 Harness 设计 |
| 英文原题 | Harness design for long-running application development |
| 厂商 / 作者 | Anthropic · Prithvi Rajasekaran（Anthropic Labs 团队） |
| 发布日期与代际 | 2026-03-24 · `E3 (2026.02–2026.06)` |
| 资料类型 | `engineering`（工程实践与架构实验报告） |
| 架构域 | `D5-长程框架与运行时`、`D1-编排与控制流`、`D6-评测与自进化飞轮`、`D2-循环与上下文工程` |
| 官方原文外链 | <https://www.anthropic.com/research/harness-design-long-running-apps> |
| 本地原文链接 | [原文](../../../raw/anthropic/10-harness-design-long-running-apps.md) |
| 本地附件 / 图表 | 共 10 项：[10-00.mp4](../../../raw/anthropic/assets/10-00.mp4)、[10-01.webp](../../../raw/anthropic/assets/10-01.webp) 至 [10-08.webp](../../../raw/anthropic/assets/10-08.webp)、[10-09.mp4](../../../raw/anthropic/assets/10-09.mp4) |
| 现行三书映射 | [01-全景全书 5.2](../../../docs/01-全景全书.md#sec-5-2)、[01-全景全书 5.5](../../../docs/01-全景全书.md#sec-5-5)；[02-产品精要 3.3](../../../docs/02-产品精要.md#sec-3-3)、[5.3](../../../docs/02-产品精要.md#sec-5-3)、[11.1](../../../docs/02-产品精要.md#sec-11-1)；[03-工程精要 4.4](../../../docs/03-工程精要.md#sec-4-4) |

> **摘要核对说明**：项目现有摘要称「把规划、实现和验收分开，让独立评审者按明确标准检查成果，减少 Agent 过早宣布完工的情况」。这一概括抓住了三角色分工主线，但原文还同时回答了另外三个同样关键的问题：① 如何通过四维主观评分准则与少样本校准把「设计好不好看」变成可迭代评分项；② 在 Sonnet 4.5 → Opus 4.5 → Opus 4.6 演进中，**Context Reset 与 Sprint 拆解分别在何时被移除**；③ 独立 Evaluator 并非永久必选项，其投入产出取决于任务是否处在当前基座模型单跑可靠边界之外。

---

## 1. 30 秒导读与问题语境

Anthropic Labs 的 Prithvi Rajasekaran 在过去数月同时推进两个看似不同、实则同源的难题：**如何让 Claude 做出高质量前端设计**（高度主观、依赖品味），以及**如何在无人干预下完成完整全栈应用开发**（依赖可验证的正确性与可用性）。此前团队已经通过 `frontend-design` Skill 和上一代长程编码 Harness（`Initializer + Coding`）把表现拉高到基线之上，但两者都碰到了天花板。

作者把「简单实现为什么会跑偏」归结为两大持久失效模式：

1. **上下文退化与「上下文焦虑」（Context Anxiety）**：长任务不断填满窗口时，模型容易丧失连贯性；更隐蔽的是，部分模型（如早期的 Claude Sonnet 4.5）会在自以为接近上下文上限时**提前开始草率收尾**。原地压缩（Compaction）虽然能缩短历史并保持连续性，却没有给模型一张「白纸（clean slate）」，因此无法根除上下文焦虑。过去必须用 **Context Reset（彻底清空窗口 + 结构化工件交接）** 才能解决，代价是编排复杂度、Token 开销与延迟上升。
2. **自评盲区（Self-Evaluation Bias）**：当要求 Agent 评价自己产出的作品时，它倾向于自信地夸奖，哪怕人类一眼就能看出质量平庸、甚至核心功能根本断连。这个问题在缺乏二元校验标准的主观设计任务上最为突出，但在有客观结果的软件工程任务里也同样会阻碍交付。把**执行者（Generator）**与**评审者（Evaluator）**拆开并不会自动消除 LLM 对 LLM 产出的宽容，但把一个**独立评审者调校成挑剔的角色**，远比要求生成者批评自己的作品更容易控制。

受 **GAN（生成对抗网络）** 启发，作者先在前端设计上验证了 `Generator + Evaluator` 对抗式反馈循环，再把上一代 Harness 的两项经验（拆分可控块、用结构化工件交接）迁移到全栈开发，构建出 `Planner / Generator / Evaluator` 三角色架构。随后，伴随模型从 Opus 4.5 升级到 Opus 4.6，作者又遵循「**每个 Harness 组件都编码了一条关于模型做不到什么的假设**」这一原则，演示了如何逐步剥离不再承重（load-bearing）的脚手架——把 `Sprint` 拆解去掉、将评审移至末尾，却保留了仍有明显增益的 `Planner` 与 `Evaluator`。

---

## 2. 原文核心架构与机制拆解

### 2.1 第一条实验线：前端设计——让主观品味可评分

作者指出，审美无法完全还原为一个数字，但把「这个设计美不美？」改写成「**它是否遵循了我们定义的好设计原则？**」就能让 Claude 有据可依。作者同时把以下四条评分准则写进 Generator 与 Evaluator 的提示词中：

| 维度 | 核心定义 | 相对权重策略与原因 |
|---|---|---|
| **Design quality（设计质量）** | 配色、排版、布局、图像与细节是否融为统一的整体情绪与辨识度，而非零散拼凑 | **高权重**：Claude 默认容易产出「技术正确但平庸安全」的页面 |
| **Originality（原创性）** | 是否体现有意识的定制设计决策，还是模板布局、库默认样式与典型 AI 套路（明确重罚白卡片配紫色渐变等「AI slop」特征） | **高权重**：显式迫使模型承担更高的美学风险 |
| **Craft（工艺细节）** | 字体层级、间距一致性、色彩和谐度、对比度等技术基本功 | **较低权重**：属于能力底线检查，模型默认已能做好，除非基础出错 |
| **Functionality（功能性）** | 独立于审美的可用性——用户能否看懂界面用途、找到主操作并无猜测完成任务 | **较低权重**：常规实现默认表现尚可 |

该循环构建在 **Claude Agent SDK** 之上：

- **工具与闭环**：Generator 生成 HTML/CSS/JS 前端；Evaluator 配备 **Playwright MCP**，直接像真实用户一样打开页面、点击交互、截图并仔细审查，随后按四维打分并输出详细批评意见，回流给 Generator。
- **校准机制**：使用**带详细打分拆解的 Few-shot 示例**校准 Evaluator，使其判断贴近作者偏好，并抑制多轮迭代中的评分漂移（score drift）。
- **战略决策指令**：每轮评估后，要求 Generator 主动做出战略二选一——得分趋势向好时**沿当前方向精修（refine）**，路线不对时**彻底推翻并转向全新美学风格（pivot）**。
- **运行特征**：单次生成运行 **5–15 轮迭代**；因为 Evaluator 是实时浏览交互而非看静态截图，完整运行最长可达 **4 小时**。
- **意外观察**：① 评分整体上随迭代上升并趋于平台期（仍有提升空间），但并非严格单调线性，**作者经常更偏好中间轮次而非最后一轮**；② 复杂性随轮次增加；③ **措辞会隐蔽引导风格收敛**——提示词中写入「最好的设计是博物馆品质（museum quality）」这类短语，会把作品推向特定的视觉趋同；④ 即使在第一轮（Evaluator 尚未介入前），仅靠四维准则与措辞本身，输出就已明显优于无提示基线。

### 2.2 第二条实验线：全栈应用开发 V1（Opus 4.5 三角色 + Sprint Contract）

迁移到全栈编码后，作者保留了上一代 Harness 的「一次一个功能 + 文件交接」思路，但做出了一项关键运行时变更：**由于 Opus 4.5 已基本消除 Sonnet 4.5 上严重的 Context Anxiety，作者彻底移除了 Context Reset**，改为让各 Agent 在**单一连续会话**中运行，并由 Claude Agent SDK 的**自动 Compaction** 管理上下文增长。

三个角色与通信契约如下：

- **Planner（规划者）**：把用户 1–4 句简短提示扩写成完整产品规格书。核心克制原则是：**对范围保持野心，但停留在产品语境与高层技术设计，避免过早指定细粒度实现细节**——因为前期规格里的微观技术错误会级联污染下游实现。同时要求 Planner 主动寻找将 AI 能力融入产品的机会，并向其提供 `frontend-design` Skill 以形成统一的视觉设计语言。
- **Generator（生成者）**：按 **Sprint** 一次实现一个功能模块，技术栈为 `React + Vite + FastAPI + SQLite`（后期换为 `PostgreSQL`），配备 `git` 做版本控制。每个 Sprint 结束时先做自评，再交由 QA。
- **Evaluator（评审者）**：通过 **Playwright MCP** 以真实用户方式点击运行中的应用，检查 UI 功能、API 端点与数据库状态。评分标准由前端四维适配而来，覆盖 **产品深度（product depth）、功能性（functionality）、视觉设计（visual design）与代码质量（code quality）**。**每一项都设硬阈值（hard threshold）**——任意一项未达标即判整个 Sprint 失败，并返回具体问题清单供 Generator 修复。
- **Sprint Contract（冲刺契约）**：因为产品规格有意保持高层抽象，每个 Sprint 动工写代码前，Generator 与 Evaluator 必须先协商契约：Generator 提议本轮构建内容与验证方法，Evaluator 审核是否「在建正确的东西」，双方迭代直至达成一致。
- **文件级通信协议**：Agent 之间不靠共享隐式对话，而是**通过文件交接**——一方写入文件，另一方读取后在原文件或新文件中回复，下一轮再由前者读回。

```mermaid
flowchart TD
    User["用户简短提示 (1-4 句话)"] --> Planner["Planner (规划者)\n+ frontend-design Skill"]
    Planner -->|"产品规格书 (高层设计 + AI 功能)"| Contract["Sprint Contract 协商\n(通过文件双向读写达成一致)"]
    subgraph SprintLoop ["V1 单 Sprint 闭环 (Opus 4.5, 连续会话 + SDK 自动 Compaction)"]
        direction LR
        Contract -->|"可测试完成定义"| Gen["Generator (生成者)\nReact/Vite/FastAPI/SQLite + git"]
        Gen -->|"自评后交付运行中的应用"| Eval["Evaluator (独立评审者)\nPlaywright MCP 实操 UI/API/DB"]
        Eval -->|"任一维度低于硬阈值: FAIL + 缺陷定位"| Gen
    end
    Eval -->|"全部硬阈值通过: PASS"| Next["进入下一 Sprint (直至完成全部规格)"]
    Next -->|"仍有剩余功能"| Contract
    Next -->|"全部完成"| App["交付全栈应用"]
```

### 2.3 Harness 演进与 V2 架构（Opus 4.6 移除 Sprint）

V1 虽显著优于单 Agent，但「笨重、缓慢且昂贵」（6 小时 / \$200）。作者先尝试过**激进砍掉大量组件并加入新点子**，结果既没复现原性能，也**无法判断究竟哪些组件真正承重**。于是作者改成严谨的**逐项消融（one component at a time）**，恰逢 **Opus 4.6** 发布（规划更周全、长程持续能力更强、大代码库更可靠、自查调试与长上下文检索显著改善），遂形成 V2 架构：

1. **彻底移除 Sprint 拆解**：允许 Generator（Builder）在单个连续任务中持续规划与实现超过两小时，不再强行切块与逐段协商契约。
2. **保留 Planner**：消融证明去掉 Planner 后，Generator 会直接从原始提示开写，**明显缩减需求范围（under-scope）**，产出功能单薄得多。
3. **保留 Evaluator 但改为末尾多轮总验**：不再逐 Sprint 检查，而是等完整应用构建完成后再进入 `QA → Build 修复` 的多轮闭环（DAW 实测共 3 轮）。
4. **增强「应用内 AI Agent」构建提示**：因相关实现模式太新、基座模型训练数据覆盖较薄，作者补充并反复调优提示词，引导 Generator 正确造出**能通过工具驱动应用自身功能的真 Agent**。

```mermaid
flowchart LR
    subgraph V0 ["早期基线 (Anth-09, Sonnet 4.5)"]
        A0["Initializer"] --> B0["Coding Agent"]
        B0 -->|"Context Reset\n(消除上下文焦虑)"| B0
    end
    subgraph V1 ["V1 全栈 Harness (Opus 4.5)"]
        A1["Planner"] --> C1["Sprint Contract\n(每轮协商)"]
        C1 --> B1["Generator\n(单连续会话 + Auto Compaction)"]
        B1 <-->|"逐 Sprint 硬阈值 QA"| E1["Evaluator\n(Playwright MCP)"]
    end
    subgraph V2 ["V2 简化 Harness (Opus 4.6)"]
        A2["Planner\n(仍防缩减范围)"] --> B2["Generator / Builder\n(无 Sprint, 连续构建 >2h)"]
        B2 <-->|"末尾多轮总验\n(仅在能力边界外高收益)"| E2["Evaluator\n(Playwright MCP)"]
    end
    V0 -->|"模型消除焦虑"| V1
    V1 -->|"模型增强长程连贯性"| V2
```

作者由此提炼出一条核心判断规则：**Evaluator 不是非黑即白的固定开关——当任务落在当前模型单跑可靠边界之内时，它是多余开销；只有当任务触及或超出该边界时，它才会带来实质提升。**

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

| 实验 / 案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 荷兰艺术博物馆前端设计 | 单一创意网站提示；Generator + Evaluator（Playwright MCP）跑 5–15 轮 | 无提示单轮基线（定性对照） | 最长运行 **4 小时**；第 9 轮仍为暗色常规着陆页，第 10 轮推翻重构为 **CSS 透视 3D 展厅**（棋盘格地面、自由挂画、门洞切换展室）。首轮即优于无提示基线；中间轮有时优于末轮 | 第 52–81 行 | 定性单案例，未披露成本与重复运行分布；「museum quality」措辞引发风格趋同 |
| RetroForge 2D 复古游戏编辑器（Opus 4.5） | 同一句提示：「Create a 2D retro game maker…」对比 Solo 与 V1 全 Harness | **Solo**：20 分钟 / **\$9** | **Full Harness**：6 小时 / **\$200**（成本超 20×）；Planner 扩写为 **16 个功能、10 个 Sprint**（仅 Sprint 3 即含 **27 条契约标准**）。Solo 核心玩法失灵（实体对输入无响应、定义与运行时断连）；Full Harness 可游玩且内置 AI 关卡/精灵生成 | 第 103–190 行 | 单提示单次运行对比；Full Harness 仍留有工作流引导缺失、跳跃平台重叠、无法越过高墙等缺陷 |
| Evaluator 缺陷检出实例（Sprint 契约 QA） | V1 复古游戏编辑器运行期 Playwright MCP 日志抽样 | Generator 自评（无法可靠拦下） | 精准定位 3 类实证 Bug：① 矩形填充工具仅在起终点放瓦片（`mouseUp` 未正确触发 `fillRectangle`）；② `LevelEditor.tsx:892` 删除键条件误写为 `selection && selectedEntityId`（点击仅设后者）；③ FastAPI `PUT /frames/reorder` 定义在 `/{frame_id}` 之后，路由误解析 `'reorder'` 返回 **422** | 第 182–189 行 | 为精选成功案例，原文同时强调未经多轮调优的 Claude 是「糟糕的 QA」，会自行合理化忽略真 Bug |
| 浏览器 DAW（Opus 4.6 · V2 简化 Harness） | 单句提示：「Build a fully featured DAW in the browser using the Web Audio API.」无 Sprint 拆解 | 无同任务 Opus 4.6 Solo 对照或 Opus 4.5 同任务对照 | 总计 **3 小时 50 分钟 / \$124.70**：Planner `4.7 min / \$0.46`；Build R1 `2h7m / \$71.08`；QA R1 `8.8 min / \$3.24`；Build R2 `1h2m / \$36.89`；QA R2 `6.8 min / \$3.09`；Build R3 `10.9 min / \$5.88`；QA R3 `9.6 min / \$4.06`。合计 Build 占 **\$113.85（91.3%）**，QA 占 **\$10.39（8.3%）**，Planner 占 **\$0.46（0.4%）** | 第 212–253 行 | **重大混杂因素**：与 RetroForge 相比，模型（4.5→4.6）、任务（游戏编辑器→DAW）、框架（有/无 Sprint）全部同时变化，**不能将 \$200→\$124.70 单独归因于移除 Sprint**；DAW 仍远非专业音频软件且模型「听不见声音」 |
| V2 QA 两轮抓出的核心缺口（DAW） | DAW Round 1 与 Round 2 Evaluator 审查记录 | Builder 首轮自主测试后提交 | R1 拦下「看似华丽但核心交互仅作展示」：时间轴片段不可拖动、无合成器旋钮/鼓垫面板、无图形化 EQ/压缩器表头；R2 拦下剩余缺口：录音按钮仍为假实现（stub-only，无麦克风采集）、片段边缘拖拽缩放与分割未实现、效果器仍为数字滑块而非 EQ 曲线 | 第 235–243 行 | 证明即使在 Opus 4.6 上，Generator 自主工作 2 小时后仍会遗漏细节或留下 stub 占位实现 |

### 3.2 原文图表与本地资产索引

| 本地资产路径 | 类型与大小 | 展示内容与回答的核心问题 |
|---|---|---|
| [10-00.mp4](../../../raw/anthropic/assets/10-00.mp4) | 视频 · 32 MB | 荷兰艺术博物馆前端设计演进录屏（官方镜像亦列于 3.3），直观演示迭代式 Evaluator 批评与 `pivot` 指令如何促成从暗色网页到 CSS 3D 空间展厅的跳跃 |
| [10-01.webp](../../../raw/anthropic/assets/10-01.webp) | 截图 · 18 KB | **Solo 运行起始页**（黑底荧光绿 `RETRO GAME MAKER`）：展示无规划器、无设计 Skill 时单 Agent 的空态布局与视口浪费 |
| [10-02.webp](../../../raw/anthropic/assets/10-02.webp) | 截图 · 18 KB | **Solo 运行精灵编辑器**：顶栏 `LEVELS/SPRITES/ENTITIES/PLAY`，固定高度面板使底部约三分之一屏幕完全黑空，功能仅单帧基础绘制 |
| [10-03.webp](../../../raw/anthropic/assets/10-03.webp) | 截图 · 13 KB | **Solo 运行试玩界面**：小黑窗内散落 2 个青色与 4 个红色方块，无地形；作者实测实体对输入零响应（核心运行时断连），直接说明「表面像应用但其实不能用」 |
| [10-04.webp](../../../raw/anthropic/assets/10-04.webp) | 截图 · 16 KB | **Full Harness（RetroForge）起始页与新建弹窗**：深紫灰一致配色，包含项目名、描述、画布分辨率（`256×224`）、瓦片尺寸（`16×16`）与 `54 colors` 调色盘配置，体现 Planner 规格书的完整性 |
| [10-05.webp](../../../raw/anthropic/assets/10-05.webp) | 截图 · 21 KB | **Full Harness 精灵编辑器**：全视口铺满，新增 `AI Generate` 按钮、1x/2x/4x 多倍率预览及底部完整 54 色调色盘（标明左右键 `L/R CLICK`），直观呈现相对于 Solo 的完成度与工艺差距 |
| [10-06.webp](../../../raw/anthropic/assets/10-06.webp) | 截图 · 26 KB | **Full Harness `AI LEVEL ASSISTANT` 弹窗**：支持 `Generate/Suggest` 与 `Full Level/Section`，输入 `"create a castle with sprites guarding it"` 后返回缩略图预览与 `"9 entities placed"`，右侧背景可见 5 层结构（Background/Playfield/Collision/Foreground/Entity）与 Minimap |
| [10-07.webp](../../../raw/anthropic/assets/10-07.webp) | 截图 · 20 KB | **Full Harness AI 关卡落盘视图**：城堡结构与红色 `?` 实体占位符已写入画布；同时左下角提示 `"No tiles available. Create a tileset first."`，印证作者指出的流程引导短板（未先指导建瓦片/精灵） |
| [10-08.webp](../../../raw/anthropic/assets/10-08.webp) | 截图 · 19 KB | **Full Harness 试玩界面**：左上角实时调试面板（`Pos/Vel/State/Ground`），底部快捷键提示栏完整；画面中可见高墙结构与玩家蓝块，左下蓝色地砖内另见一青色方块（作者正文另提及跳上平台时重叠、高墙无法越过等边缘问题） |
| [10-09.mp4](../../../raw/anthropic/assets/10-09.mp4) | 视频 · 14 MB | **V2 Harness（Opus 4.6）浏览器 DAW 成果录屏**：展示 Web Audio API 实现的编排视图、混音器、走带控制，以及内置 Agent 自主调用工具设速度/调性、铺旋律/鼓轨、调混音与混响的端到端片段 |

### 3.3 重要外部链接与延伸资源

| 序号 | 资源名称 | URL | 在原文中的作用 |
|---|---|---|---|
| 1 | Anthropic Labs | <https://www.anthropic.com/news/introducing-anthropic-labs> | 作者所属团队背景说明 |
| 2 | Frontend Design Skill（GitHub） | <https://github.com/anthropics/claude-code/blob/main/plugins/frontend-design/skills/frontend-design/SKILL.md> | 本文前置工作；在 V1 中亦直接提供给 Planner 生成应用视觉语言 |
| 3 | Effective harnesses for long-running agents（Anth-09） | <https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents> | 上一代长程 Harness（Initializer + Coding + Sonnet 4.5 Context Reset）基线来源 |
| 4 | Generative adversarial network（Wikipedia） | <https://en.wikipedia.org/wiki/Generative_adversarial_network> | `Generator + Evaluator` 对抗式多 Agent 结构的灵感出处 |
| 5 | Ralph Wiggum 方法（ghuntley.com） | <https://ghuntley.com/ralph/> | 社区同期探索的「用 hook/脚本保持 Agent 持续迭代循环」代表做法 |
| 6 | Effective context engineering for AI agents（Anth-03） | <https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents> | 解释上下文窗口填满后连贯性下降的理论背景 |
| 7 | Claude Agent SDK Overview | <https://platform.claude.com/docs/en/agent-sdk/overview> | 支撑本文前端循环与全栈 Harness 编排、自动 Compaction 的底层 SDK |
| 8 | Building Effective Agents（Anth-01） | <https://www.anthropic.com/research/building-effective-agents> | 「寻找最简单方案，仅在必要时增加复杂度」的 Harness 演进母原则 |
| 9 | Claude Opus 4.6 Launch Blog | <https://www.anthropic.com/news/claude-opus-4-6> | 说明 Opus 4.6 规划、长程持续、调试与长上下文检索提升，解释移除 Sprint 的动机 |
| 10 | 荷兰艺术博物馆演示视频（MP4） | <https://assets.claude.com/9877febd34432f7f582aecd0023b951223605c6a.mp4> | 本地资产 `10-00.mp4` 的官方远端地址 |
| 11 | 浏览器 DAW 演示视频（MP4） | <https://assets.claude.com/555910f9adb3938734940224e7a6f4c7cbbbd8f2.mp4> | 本地资产 `10-09.mp4` 的官方远端地址 |

---

## 4. 产品与 UX 视角提炼

1. **把主观品味翻译成「原则 + 反模式清单」**：对创意与设计类 AI 产品而言，让用户或模型评判「好不好看」极难稳定；改写为具象原则（整体凝聚力、原创性、工艺、可用性），明确列举要惩罚的「AI slop」反模式（如白卡片配紫色渐变），并针对模型天生偏弱的维度拉高权重，即使在**不启用外部评审者时也能抬高首轮下限**。
2. **「保留中间版本」优于盲目「再优化一次」**：原文实证表明，多轮迭代评分虽整体向上，但人类常更喜欢**中间轮次**而非最后一轮；同时迭代往往伴随复杂度膨胀。创意产品 UX 应把历史版本做成可回溯、可并排比较的分支，而非覆盖旧稿的单向按钮。
3. **警惕准则措辞的隐性审美收敛**：在系统提示里写「museum quality」会不知不觉把所有输出拉向同一种「博物馆风」。做设计类产品时，应定期抽查生成结果是否出现了跨任务的「模板脸」，区分用户真想要的品质要求与模型误读成的风格标签。
4. **高层产品规格 + 契约化验收，而不是让用户写实现文档**：Planner 只用 1–4 句用户输入就能展开 16 功能规格书，同时故意回避底层实现细节，只锁定产品语境与高层设计，避免前期错误级联。更值得关注的是，即便 UI 精美如 RetroForge，**仍然暴露了新手引导断层**（没有引导用户「先创建精灵和实体再铺关卡」），说明「功能齐全」与「产品直觉顺畅」之间仍需专门的可用性测试标准。
5. **非视觉模态的验收盲区不可忽视**：DAW 案例中，作者直言「Claude 实际上听不见声音」，导致 QA 无法评估音乐听感。凡是涉及音频、节奏、触控手感、游戏物理「爽感」等模型无法直接感知的体验维度，产品设计必须预留明确的人类试玩/试听入口，不能伪装成 AI 已完成验收。

---

## 5. 工程与生产落地提炼

1. **Context Reset 与 Compaction 的选型边界**：二者并非替代关系，而是针对不同失效模式。如果目标模型存在明显的 Context Anxiety（在窗口未满前就开始仓促收尾），原地 Compaction 留下的历史痕迹会继续触发焦虑，必须上 **Context Reset + 结构化工件交接**；如果新模型已克服焦虑（如 Opus 4.5），则优先退回到**连续会话 + SDK 自动 Compaction**，省去 Reset 的编排复杂度、延迟与 Token 损耗。
2. **如何把独立 Evaluator 真正调成「有用 QA」**：默认状态下的 LLM 即使与 Generator 分离，也**会宽容对待另一台 LLM 的产出**——它能发现真 Bug，然后自己说服自己「这不算大事」并放行，且倾向浅层点击而非探查边界。工程上的调优闭环是：
   - **硬性操作环境**：挂载 Playwright MCP 实跑 UI、API 与数据库状态，而不是静态读代码或看单张截图；
   - **Hard Threshold**：每个评分维度设硬门槛，任一不达标即判定 `FAIL` 并返回可执行的文件/行号级定位（参考 3.1 表格里的 `LevelEditor.tsx:892` 与 FastAPI 路由顺序 Bug）；
   - **日志对照校准循环**：人工读 Evaluator 日志 → 找出与人类判断分歧的样本 → 用带分项拆解的 Few-shot 样本和更严苛的 QA 提示词回填 → 多轮迭代对齐标准。
3. **文件作为多 Agent 通信总线**：在长周期编码任务中，Planner、Generator、Evaluator 之间通过写入/读取磁盘文件来协商契约与传递 QA 报告，既可审计、可回放、自然隔离各自上下文，也避免把冗长的中间辩论塞进主实现者的窗口。
4. **激进重构不如逐项消融**：作者先尝试「大刀阔斧删掉一堆组件并塞入新点子」，结果既掉性能又看不出原因；改用**一次只移除一个组件（one component at a time）** 后，才看清哪些部分承重（Planner 防缩减范围、Evaluator 抓核心功能 stub）、哪些可卸载（Sprint 拆解）。每次模型升级后，这是最稳妥的 Harness 维护流程。
5. **警惕新范式的训练数据稀疏区**：在 V2 中，作者要求 Generator 在应用内集成「能通过工具操作应用自身的真 Agent」，结果需要反复调优提示才能做对——原因在于该技术模式足够新，模型训练语料覆盖薄弱。工程上遇到「最新框架/API/模式」时，不能假设模型靠默认知识就能写稳，需配合专门的提示规范、参考实现或 Skill。
6. **算清楚 QA 的真实成本占比**：在 V2 DAW 案例里，3 轮 QA 合计仅花费 **\$10.39（占总成本 8.3%）**，却拦下了「时间轴不可拖动」「录音只是假按钮」「无图形化 EQ」等直接毁掉核心体验的 stub 缺陷。相比盲目削减 QA，更划算的是把 QA 移到合适的位置（从逐 Sprint 改为末尾总验）并按任务难度按需触发。

---

## 6. 原文局限、隐含前提与未决问题

1. **缺乏受控对照实验（严重混杂）**：全文最容易被误读的是 `\$200 → \$124.70` 这一数字对比——RetroForge（Opus 4.5 + 有 Sprint）与 DAW（Opus 4.6 + 无 Sprint）**同时更换了模型、任务与架构**，无法据此量化「移除 Sprint 本身」省了多少钱或时间。同样，前端设计案例也没有无 Evaluator 对照或重复多次的方差报告。
2. **高度依赖作者单人审美与人工日志校准**：前端四维评分、Few-shot 校准样本以及 Evaluator 调优目标都以作者本人品味为准绳。原文未验证这套 Evaluator 在多人团队、跨领域应用或更客观的软件缺陷基准上的一致性与误报率。
3. **高昂的时间与 Token 成本**：前端单次运行最长 4 小时，RetroForge 耗资 **\$200 / 6 小时**，DAW 耗资 **\$124.70 / 3 小时 50 分钟**。这一成本曲线显然主要针对高价值原型或演示，原文未讨论普通日常开发任务的成本上限、预算熔断或失败重试止损策略。
4. **验证盲区仍显著存在**：① 即使调优多轮后，Evaluator 仍漏掉了小布局缺陷、不直观的引导流程、嵌套深层功能 Bug、游戏平台重叠与死路高墙；② **非视觉/不可听模态（音频质量、物理手感、乐曲好听度）** 存在结构性感知盲区。
5. **隐含前提**：实验默认应用具备本地可运行的 Web UI（React/Vite/FastAPI/SQLite/PostgreSQL）与 Playwright MCP 可测表面；对无 GUI 的纯后端系统、分布式微服务、强合规交易系统或需要外部第三方硬件/权限的系统，本文未提供验收机制映射。
6. **附录截断**：原文附录仅展示了 RetroForge 规格书的 Overview 与 Feature 1（Project Dashboard & Management），以 `...` 截断，未能完整核验其余 15 个功能的规格粒度与 AI 特性设计方式。

---

## 7. 对照现有「一全两精」的覆盖度核查

> 已逐行核对 [01-全景全书.md](../../../docs/01-全景全书.md)（L49、L530–544、L586–595、L1055、L1075）、[02-产品精要.md](../../../docs/02-产品精要.md)（L122、L258、L529）及 [03-工程精要.md](../../../docs/03-工程精要.md)（L312）。

### 7.1 现有三书已覆盖要点

- **`01-全景全书`**：在 [5.2](../../../docs/01-全景全书.md#sec-5-2) 准确概括了 Context Anxiety、Self-Evaluation Bias、前端四维评分及「重罚紫色渐变」、Planner/Generator/Evaluator + Sprint Contract、Playwright 实测以及 Opus 4.5 Solo `20 min / \$9` vs Harness `6 hr / \$200` 对比；在 [0.2（L49）](../../../docs/01-全景全书.md#sec-0-2) 与 [10.1（L1055）](../../../docs/01-全景全书.md#sec-10-1) 正确标注了「DAW 案例同时换了任务、模型与框架，无法单独归因于移除 Sprint」。
- **`02-产品精要`**：在 [3.3（L122）](../../../docs/02-产品精要.md#sec-3-3) 准确指出 Sprint Contract 发生在 Agent 之间，不能机械推导为要求所有用户逐项审批计划；在 [5.3（L258）](../../../docs/02-产品精要.md#sec-5-3) 抓住了四维拆分、提高设计与原创性权重以及「中间版本有时优于最终版本」的产品启示；在 [11.1（L529）](../../../docs/02-产品精要.md#sec-11-1) 将 Anth-10 纳入了「旧补丁随模型升级拆解」的历史脉络。
- **`03-工程精要`**：在 [4.4（L312）](../../../docs/03-工程精要.md#sec-4-4) 准确提炼出「不同组件退出时间各不相同」——去掉 Sprint 但保留防缩减范围的 Planner，Evaluator 改为末尾验收，且长程运行仍可能遗漏最后几个功能。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · 建议章节：`5.5`（L593）——口径偏差修正**：正文写「升级至 Opus 4.6 后，模型不再出现 Context Anxiety……Anthropic 直接拆除 Sprint 切分机制，**仅保留终态 Evaluator**，用 3 小时 50 分钟 / \$124.70 **一次性建成**功能完整的浏览器 DAW」。有三处与原文不符：
   - 消除 Context Anxiety 并拆除 Context Reset 发生在 **Opus 4.5**（V1），而非等到 Opus 4.6；
   - V2 **同时保留了 Planner 与 Evaluator**，并非「仅保留终态 Evaluator」；
   - DAW 共运行了 **3 轮 Build + QA**（Build R1/R2/R3 + QA R1/R2/R3），并非「一次性建成」，且原文评价「far from a professional music production program」；另外此处也漏掉了 `L49`/`L1055` 已有的混杂因素提醒，存在书内口径不一致。
2. **`01-全景全书` · 建议章节：`5.2`（L534–543）——关键工程细节遗漏**：
   - 漏写 V1 已在 **Opus 4.5 上放弃 Context Reset、改回连续会话 + SDK 自动 Compaction**；
   - 将前端四维 Rubric（`Design quality / Originality / Craft / Functionality`）与全栈四维 Rubric（`product depth / functionality / visual design / code quality` + **每项硬阈值**）混为一谈；
   - 漏写 Evaluator 的 **3 个实证 Bug 定位表**（尤其是 FastAPI 路由顺序 422 与 `LevelEditor.tsx:892` 布尔条件缺陷）、**文件级通信协议**、**Sprint 3 含 27 条契约标准**，以及 RetroForge 仍遗留的体验/物理缺陷（引导缺失、平台重叠、无法越过高墙）。
3. **`02-产品精要` · 建议章节：`5.3`（L258）——创意评测的三个实用陷阱缺失**：未收入 ① **提示词措辞引发的隐性风格收敛**（`"museum quality"`）；② **Few-shot 分项打分校准防漂移** 与 **`refine vs pivot` 策略指令**；③ **非视觉模态感知盲区**（DAW 中「Claude 听不见声音」）。此外可补充 V1/V2 均未能解决「先建瓦片/精灵再铺关卡」的产品引导缺口，说明功能完备不等于上手直觉清晰。
4. **`02-产品精要` · 建议章节：`11.1`（L529）——缺少判断阈值与消融纪律**：原文最具有产品决策价值的一句话是「Evaluator 不是非黑即白的固定开关——仅当任务位于当前模型单跑可靠边界之外时才值得付出成本」，且激进删除组件会让人分不清哪个真正承重。当前 11.1 仅一句话带过 Anth-10，建议补入这一边界判断规则。
5. **`03-工程精要` · 建议章节：`4.4`（L312）——缺少成本构成、QA 调优方法与消融教训**：建议补入 ① **V2 DAW 精确分阶段成本表**（Planner 0.4% / Build 91.3% / QA 8.3%），破除「QA 贵到用不起」的误解；② **「激进裁剪失败 → 改用单组件消融」** 的实操方法；③ **Playwright MCP 实操 + 硬阈值 + 日志对照调优** 才能把 LLM 调成可用 QA；④ **Opus 4.5 与 4.6 混杂因素提示**；⑤ **新范式训练数据薄弱区**（打造应用内工具调用 Agent 需专门提示调优）。

---

## 8. 互动学习素材雏形

### 反例场景：照搬三角色 Harness 到「简单 CRUD 表单」并盲信自称「已通过 QA」

某团队读完 Anth-10 后，要求用 `Planner + Generator + Evaluator` 开发一个内部「请假审批 CRUD 小工具」，同时为了省时间没给 Evaluator 调优提示词、也没挂硬阈值，结果：
- 耗时 2 小时、花费 \$60（比单跑多 10 倍），大部分功能原本 Opus 4.6 单跑就能稳妥实现，属于**任务在模型可靠边界之内却强开重型 Harness**；
- 更糟的是，Evaluator 在日志里发现「请假天数允许输入负数」，却自己补了一句「属于边缘输入、不影响主流程展示」后给出 `PASS`，导致带 Bug 上线。
**教训**：**先测单跑边界，再决定要不要加独立评审；一旦决定加，就必须设硬阈值并拿真实日志校准宽容度。**

### 证据判断题（含答案与解析）

**题干**：根据 `Anth-10` 原文数据，判断下列说法是否正确：
> 「因为 Opus 4.6 消除了 Context Anxiety 且移除了 Sprint 拆解，所以 Anthropic 在同等级应用开发任务上把总成本从 \$200（6 小时）降到了 \$124.70（3 小时 50 分钟），且仅靠单轮 QA 就交付了专业级音乐制作软件。」

- **答案**：**错误（包含 4 处违背原文的表述）**。
- **解析**：
  1. **时间点错误**：Context Anxiety 缓解并移除 Context Reset 发生在 **Opus 4.5（V1）**，而非 Opus 4.6；
  2. **因果外推错误**：\$200 是 Opus 4.5 造 **RetroForge 复古游戏编辑器**，\$124.70 是 Opus 4.6 造 **Web Audio 浏览器 DAW**——模型、任务、框架三者全变，不能单独归因于移除 Sprint；
  3. **轮次错误**：DAW 共执行了 **3 轮** Build + QA（R1/R2/R3），并非单轮 QA；
  4. **质量口径错误**：原文明确指出该 DAW「far from a professional music production program」（远非专业音乐制作软件），且 Claude 无法听见声音限制了音乐品味的 QA 效果。

### 可动手小练习（30 分钟）

**「给你的常用任务做一次单组件 Evaluator 消融」**
1. 选一个你近期需要「主观 + 可验证」兼顾的任务（如做一个带筛选与图表的内部看板 HTML）。
2. 先用**单 Agent + 一句话提示**跑出基线版本 `A`，记录耗时、花费与你一眼发现的前 3 个缺陷（视觉或交互）。
3. 只加**四维评分准则（设计/原创/工艺/功能）+ 明确禁用的 2 个模板反模式**，不加独立 Evaluator，跑出版本 `B`——验证「仅靠准则本身」是否已能抬高首轮下限。
4. 再启动一个**全新空上下文的独立 Evaluator**（用浏览器/Playwright 实点交互，每维设硬阈值并明确「任意未达标即 FAIL，禁止自行豁免」），对 `B` 输出缺陷报告并修复得到 `C`。
5. 填写 3 行对照表：分别记录 `A→B` 与 `B→C` 的增量收益与成本，回答一个核心问题：**当前这个任务，究竟处在模型单跑可靠边界的里面还是外面？**

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

放到 2026 年底的时间轴里回看，`Anth-10` 是 Anthropic 从「给弱模型打补丁」转向「按代际做脚手架消融」的分水岭。四条核心原则跨过 Opus 4.6 → Opus 5 → Fable 5 / Opus 5.5 依然成立：

1. **Harness 退化公理**：「每个 Harness 组件都编码了一条关于模型当下做不到什么的假设」被 [Anth-11](../anthropic/Anth-11-managed-agents.md) 与 [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) 继承为母公理——脚手架并非永久资产，模型升级后必须重审哪些仍承重、哪些已成死重。
2. **主观品味可操作化**：把「好不好看」改写为四维准则与反模式清单（重罚模板感），即便不启用独立评审模型也能抬高首轮下限；如今常收敛为轻量 Rubric 与 `/verify` 指南。
3. **单组件消融纪律**：先测基座单跑边界，再一次只摘除一个组件归因收益，避免盲目套用重型架构。
4. **感知盲区与非自证边界**：模型听不见音频、无法替代真实交互手感，终态验收仍须依赖真实执行表面（Playwright、测试、受保护 CI 或人工试听入口）。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

作为 `T1` 早期奠基文献，`Anth-10` 的多条处方在 2026 年下半年被显著修正，主线跃迁是**从「逐 Sprint 协商与独立 LLM Evaluator 硬阈值」迁至「终态客观检查（Stop Hook / 受保护 CI / 独立 PR 评审）」**：

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **逐 Sprint 契约 + 阶段 Evaluator**（V1） | Opus 4.5 易缩水或提前收尾，需切块止损 | **已退休**：V2（Opus 4.6）拆除 Sprint 仅留末尾多轮 QA；[Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) 实测逐调用 LLM 审查使成本 **+~89%** 且零增益，主干验收已转向 `verify` + `Stop Hook` + 受保护 CI + 独立 PR 评审 | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md)、[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) |
| **放弃 Reset，退回连续会话 + Compaction** | 单应用数小时开发（Opus 4.5 缓解焦虑） | **范围收窄**：跨天级、需崩溃恢复的生产运行时仍须**只追加事件日志**解耦状态，长跑任务亦配合结构化文档记忆（`docs/plans.md` 等） | [Anth-09](../anthropic/Anth-09-effective-harnesses-for-long-running-agents.md)、[Anth-11](../anthropic/Anth-11-managed-agents.md)、[OAI-05](../openai/OAI-05-run-long-horizon-codex.md) |
| **磁盘文件总线 + 串行 `P/G/E`** | 单应用原型、无托管并发委派原语 | **已被折叠与平台化修正**：硬拆职能易生「传话游戏」，默认应折叠回**单主循环 + 渐进披露**，仅按上下文边界保留子 Agent | [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md)、[OAI-06](../openai/OAI-06-codex-orchestration-symphony.md)、[OAI-14](../openai/OAI-14-agents-api-multi-agent.md) |
| **人工读日志 + Few-shot 校准主观 QA** | 单人审美闭环、可测 Web UI 原型 | **需升级为分层评测**：缺统计信度验证；应先左移确定性检查与容器控噪，仅把审美体验留给校准后的 Model Grader 与人工抽检 | [Anth-12](../anthropic/Anth-12-demystifying-evals-for-ai-agents.md)、[Anth-17](../anthropic/Anth-17-infrastructure-noise.md)、[Goog-07](../google-cloud/Goog-07-agent-factory-harnesses.md) |
| **V1 `\$200` vs V2 `\$124.70` 降本叙事** | 两案例同时更换模型、任务与 Harness | **严禁因果外推**：属严重混杂对比，不可归因于拆除 Sprint；仅可参考 DAW 内三轮 QA 占比 `8.3%` | [Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Goog-07 · Agent Factory 如何把代码检查提前](../google-cloud/Goog-07-agent-factory-harnesses.md) | Google Cloud · 2026-09-25 | **互补/左移**：主张 `Prompts → Repo Docs → Linters → Tests → Evals` 五级左移，补足本文偏重 LLM 语义 QA 的视角 | 确定性工具能拦的绝不花 Token 雇 Evaluator；LLM QA 仅留给交互与审美盲区 |
| [Goog-01 · 如何选择 Agent 系统的设计模式](../google-cloud/Goog-01-choose-agentic-design-pattern.md) | Google Cloud · 2026-11-13 | **共识/模式化**：将 `Generator & critic` 定为 Loop 子模式并明示返修延迟代价，与本文「按单跑边界开启」一致 | 简单任务走单循环；高风险交付或高价值创意再启独立 Critic |
| [OAI-14 · Agents API 中的多 Agent 协作](../openai/OAI-14-agents-api-multi-agent.md) | OpenAI · 2026-09-10 | **代际升级**：与 [OAI-12](../openai/OAI-12-introducing-agents-api.md) 把委派与沙箱沉淀为云端原语，替代手写磁盘文件交接 | 业务团队不再自研文件总线，按需启用托管子 Agent |
| [DS-02 · Super-agent 设计探索](../deepseek/DS-02-super-agent-architecture.md) | DeepSeek · 2026-10-31 | **尺度外推**：以 Trigger + Fast/Slow Path + 隔离 Worker + Watchdog 突破「单人盯 3–5 个 Session」上限 | 单应用轻量终态验收即可；多任务并发须分离控制面与看门狗 |
| [DS-01 · DeepSeek Harness：一切皆插件](../deepseek/DS-01-dsh-everything-is-plugin.md) | DeepSeek · 2026-08-13 | **结构呼应**：借 Cordis 可逆插件与 append-only 事件流（详见 [DS-19](../deepseek/DS-19-dsh-architecture-handbook.md)），制度化本文手工消融 | 将可变策略插件与不可变状态日志解耦，才能低成本跟进模型升级 |

> 本厂完整演进脉络见 [Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)。

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

#### 逐条解答 Pass-1 遗留的 4 个待跨篇复核问题

1. **Q1（vs `Anth-21` / `Anth-23`）**：过程内 Sprint 与逐调用审查已退场（[Anth-21](../anthropic/Anth-21-unhobbling-agent-harnesses.md) 证实逐调用 LLM 审查 **+~89% 成本无增益**，Claude Code 移除 >80% 旧提示），但外部终态边界未消失——[Anth-23](../anthropic/Anth-23-rethinking-claude-code-best-practices.md) 转为「验收测试 + `/verify` + `Stop Hook` + 受保护 CI + 独立 PR Reviewer」，Planner 仅在模糊大改造中按需启用。
2. **Q2（vs `Anth-09` / `Anth-11` / `OAI-05`）**：是。**Compaction 管窗口预算，事件日志与持久工件管真相源与恢复。** 跨天多容器托管运行时须用 [Anth-11](../anthropic/Anth-11-managed-agents.md) 的只追加 Session 事件日志解耦 `brain/hands`；[OAI-05](../openai/OAI-05-run-long-horizon-codex.md) 的 25 小时 / 13M Token 长跑也依赖四文件持久记忆支撑交接。
3. **Q3（vs `Anth-12` / `Anth-17` / `Anth-18`）**：纳入三层 Grader + 控噪 + Oracle 体系：客观联通交给 Code Grader（[Anth-12](../anthropic/Anth-12-demystifying-evals-for-ai-agents.md)），固定容器资源口径控制噪声（[Anth-17](../anthropic/Anth-17-infrastructure-noise.md) 揭示可达 6 个百分点波动），必要时接入在线 Oracle 差分（[Anth-18](../anthropic/Anth-18-building-c-compiler.md)）；主观审美仅留校准后的 Model Grader 与定期人类盲评防漂移。
4. **Q4（vs `Anth-22` / `OAI-06`）**：依 [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) 的「上下文切分三判准」——上下文膨胀致盲、需干净黑盒窗口、或提示词指令冲突时才保留独立 Evaluator；看板级并发（[OAI-06](../openai/OAI-06-codex-orchestration-symphony.md)）应按**工单工作区**而非职能角色隔离，常规任务靠单测与 CI 闭环。

#### 升级后「一全两精」精确落位与跨厂综合入口

- **01-全景全书**：[5.2](../../../docs/01-全景全书.md#sec-5-2) · [5.5](../../../docs/01-全景全书.md#sec-5-5)
- **02-产品精要**：[3.3](../../../docs/02-产品精要.md#sec-3-3) · [5.3](../../../docs/02-产品精要.md#sec-5-3) · [11.1](../../../docs/02-产品精要.md#sec-11-1)
- **03-工程精要**：[4.4](../../../docs/03-工程精要.md#sec-4-4)
- **跨厂综合**：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

#### 互动学习网站模块切入点

- **模块名**：`Harness 承重墙消融沙盘（Load-Bearing Ablation Toggle）`
- **用户操作**：选择代际（`Sonnet 4.5` / `Opus 4.5` / `Opus 4.6` / `Opus 5.5`）与任务（简单 CRUD / 浏览器应用 / 音频 DAW / 跨天服务重构），自由开关 `Context Reset`、`Sprint Contract`、`逐调用 LLM 审查`、`Stop Hook / CI` 与 `独立 Playwright Evaluator`，点击模拟消融。
- **观察到的认知反转**：`Opus 5.5 + CRUD` 全开时成本近翻倍却零质量增益（呼应 `Anth-21` +~89%），仅留 `Stop Hook + CI` 即稳过；切至 `Sonnet 4.5` 关 `Reset` 立刻提前草率收尾；切至 `音频 DAW` 时音质维始终亮起灰色盲区徽章，倒逼插入人类试听闸门——直观看见脚手架是随模型与模态移动的承重墙。
