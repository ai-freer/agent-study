---
id: "agent-study-maintenance-sop"
title: "Agent Study 持续演进与维护 SOP（入库精读 · 三书升级 · 定期回读）"
status: "active"
completed_at: "2026-12-21"
---

# Agent Study 持续演进与维护 SOP

[研究库目录指南](./README.md) · [全库终局导航与学习路线图](./00-全库终局导航与学习路线图.md) · [总计划与 PDCA 演进](./00-总计划与PDCA演进.md) · [语料与演进总账](./00-语料与演进总账.md) · [单篇精读规范](./00-单篇精读规范.md)

> **本 SOP 解决三个长期运维问题**：
> 1. 未来各家厂商发出第 69、70……篇新文章或新论文时，**怎么规范地进入 `study/` 完成双遍精读与入库**？
> 2. 积累了新的事实纠偏或技术突破后，**怎么安全、克制、零断链地更新「一全两精」核心产物**？
> 3. **每 3–6 个月或跨代基模升级时**，**怎么对已有原始文档的精读 Takeaway 做滚动回望校准，防止旧经验污染新判断**？

---

## 1. 双轨四区总架构与职责边界

本项目采用 **「四区本地工作台 + Obsidian Wiki 唯一知识中枢」** 双轨架构。每个目录只承担单一职责，严禁跨区手改生成副本：

| 区域 | 路径 | 职责边界 | 是否直接手改 | 权威源 / 同步方向 |
|---|---|---|---|---|
| **Raw 原件存证区** | `raw/` | 四家 67 份核心资料 + 1 份 MiniMax 报告的原字节快照、PDF、手册与 104+ 配图（SHA-256 锁定） | ❌ 严禁改写 | `Wiki/01-raw/` → `raw/`（`scripts/sync_from_wiki.py`） |
| **Study 研究母库** | `study/` | **细节与过程主阵地**：68+ 篇双遍精读（Pass 1 + Pass 2）、4+1 份厂商纵深全史、跨厂综合、A/B/C 纠偏账本、SOP、PDCA 与校验脚本 | ✅ 研究主编辑区 | `study/` → `Wiki/02-knowledge/syntheses/agent-study-2026/` 与 `Wiki/03-index/`（`study/scripts/sync_study_to_wiki.py`） |
| **Docs 核心读本区** | `docs/` | **面向网站与便携阅读的精炼产物**：「一全两精」三书、核心资料索引、厂商简明专题与归档（含稳定 `#sec-x-y` 锚点） | ❌ 严禁直接改（会被覆盖保护拦截） | `Wiki/02-knowledge/syntheses/` → `docs/`（`scripts/sync_from_wiki.py`） |
| **Site 互动网站区** | `site/`、`design-lab/` | 本地互动学习 POC、视觉规范与样张（后续按需消费 `docs/` 与 `study/articles/`） | ✅ 独立前端迭代 | 读取 `docs/` 与 `study/` 资产，不反向写内容 |
| **Obsidian Wiki** | `Wiki/`（独立 Git 仓） | **唯一长期知识中枢**：既保存三书权威源，也完整收纳 `study/` 全部 87 份 Markdown 供跨项目按需检索（`journey-knowledge-lookup`） | ✅ 三书权威编辑区 | 详见下方双轨同步图 |

```mermaid
flowchart LR
  subgraph WIKI["Obsidian Wiki (长期知识中枢)"]
    WRAW["01-raw/ (一手原文与 PDF)"]
    WBOOKS["02-knowledge/syntheses/ (一全两精三书权威源)"]
    WSTUDY["02-knowledge/syntheses/agent-study-2026/<br/>+ 03-index/Agent Study * (87 份精读/厂商/综合)"]
    WHUB["03-index/Knowledge-Hub.md"]
  end

  subgraph LOCAL["Agent study 本地工作区"]
    RAW["raw/ (只读存证)"]
    DOCS["docs/ (网站与便携阅读产物)"]
    STUDY["study/ (精读研究母库 + 脚本 + 备份)"]
    SITE["site/ (互动学习网站 POC)"]
  end

  WRAW -->|"scripts/sync_from_wiki.py"| RAW
  WBOOKS -->|"scripts/sync_from_wiki.py<br/>(生成 #sec-x-y 锚点与索引)"| DOCS
  STUDY -->|"study/scripts/sync_study_to_wiki.py<br/>(重写链接 + 归一化 SCHEMA.md)"| WSTUDY
  WSTUDY --> WHUB
  DOCS -.-> SITE
  STUDY -.-> SITE
```

---

## 2. 流程一：各家新文章 / 论文进入 `study/` 精读标准流程（SOP 1）

**适用触发**：Anthropic / OpenAI / Google Cloud / DeepSeek 发布新工程博客、API 文档、技术报告或原型更新，或新增外部独立效率标尺报告（如 MiniMax / 其他前沿团队）。

```mermaid
flowchart TD
  S1["1. 原件归档与编号登记<br/>(Wiki/01-raw + raw/ + MANIFEST)"] --> S2["2. 更新语料总账与 PDF 抽取<br/>(corpus-ledger.json + fitz)"]
  S2 --> S3["3. Pass 1 忠实单篇精读<br/>(写 ## 1–8，零事后诸葛亮)"]
  S3 --> S4["4. Pass 2 当期全局对位<br/>(写 ## 9.1–9.4 + 跨厂链接)"]
  S4 --> S5["5. 更新厂商全史 + 反向标记旧篇<br/>(vendors/0X + 旧篇 ### 9.2)"]
  S5 --> S6["6. A/B/C 分流与校验同步<br/>(达标触发 SOP 2 · 同步入 Wiki)"]
```

### 2.1 分步操作清单

1. **原件归档与校验（先存证，后解读）**
   - 遵循 `Wiki/99-agent/AGENTS.md`：写入 `Wiki/01-raw/` 对应目录（**绝不覆盖旧原文**），记录 `published_at`（严格核对网页/PDF 首页真实日期与 arXiv 编号，严禁凭抓取日估算）、`captured_at`、官方 URL 与 SHA-256。
   - 若纳入核心资料池，同步更新对应 `manifest.json`（或补充清单 `raw/supplements/manifest.json`）及 `scripts/source_sections.tsv`（如需进网站 `docs/` 核心表），再运行 `python3 scripts/sync_from_wiki.py --check`。
2. **分配编号、代际与抽取文本**
   - 顺延厂商编号：`Anth-27+`、`OAI-15+`、`Goog-09+`、`DS-20+`；外部独立报告用 `<Vendor>-01+`。
   - 标注代际（`2027` 起延续 `E5 (2027.01–2027.06)` 等半年度分段，并在 `study/00-语料与演进总账.md` 登记）与成熟度标签（`GA / Beta / Preview / Experimental / Research Prototype / Paper / Coming Soon`）。
   - 若为 PDF，用 PyMuPDF（`fitz`）按 `=== PAGE N / TOTAL ===` 抽取到 `study/extracts/<id>.txt` 并检查无空页/扫描页。
3. **Pass 1：忠实单篇精读（严格套用 `study/00-单篇精读规范.md`）**
   - 文件路径：`study/articles/<vendor>/<ID>-<ascii-slug>.md`。
   - 依次完整撰写 `## 来源与元信息卡` 及 `## 1.`–`## 8.`：
     - 第 1–5 节**只忠实还原原文内容**，每条定量指标必须写清「任务 / 分母口径 / 基线 / 实测值 / 页码或图表号 / 不可外推边界」；
     - 第 2 节至少包含 1 张 Mermaid 图（特殊字符节点加双引号）；
     - 第 7 节必须核查现行 `docs/01..03` 真实行号，逐条标出 **A（事实纠偏）/ B（重大补全）/ C（细节增强）**；
     - 第 8 节沉淀 1 个反例 + 1 道证据判断题 + 1 个小练习。
4. **Pass 2：当期全局对位（撰写 `## 9. 2026-12 终局回望校准` 或当前年月标题）**
   - 将 YAML 设为 `pass2_calibrated_at: "YYYY-MM-DD"`、`status: "pass2-complete"`。
   - 填写 `### 9.1`（不变量）、`### 9.2`（推翻了哪条旧教条及自身隐藏前提）、`### 9.3`（3–5 篇跨厂商/同厂对读精确相对链接）、`### 9.4`（三书精确 `#sec-x-y` 锚点 + 未来互动网站实验钩子）。
5. **联动更新厂商全史与旧篇反向标记（防止新旧打架）**
   - 更新对应 `study/vendors/0X-*.md` 的 `§2`（时间线）、`§4`（自我修正表，若推翻了该厂旧做法）、`§6`（实验总表）、`§7`（成熟度）、`§8`（A/B/C 清单）与 `§9`（篇目全映射）。
   - **关键动作**：如果新文章直接修正、收窄或证伪了某篇旧文章的具体建议（例如新发布的 Unhobbling 文章否定了旧的逐步约束），**必须立即打开那篇旧文章的 `### 9.2`** 追加一行对照说明（**仍严禁改动旧文章的 `## 1–6`**！）。
6. **校验与双轨同步**
   - 将 A/B 条目追加进 `study/synthesis/00-三书事实纠偏与补强分级总账.md`；如达到 SOP 2 触发门槛，执行三书升级。
   - 运行 `validate_pass1.py`、`validate_phase2.py`、`validate_phase4.py`，最后运行 `python3 study/scripts/sync_study_to_wiki.py` 将新增/修订内容同步入 Obsidian `Wiki/`，并在 `Wiki/04-logs/assistant-runs/YYYY-MM-DD.md` 留痕。

> **完成判据**：原件有 SHA-256 → 单篇 `pass2-complete` → 厂商全史已收录 → 受影响旧篇 `### 9.2` 已反向标出 → 全校验 `errors=0` → `sync_study_to_wiki.py --check` 通过。

---

## 3. 流程二：更新「一全两精」核心产物标准流程（SOP 2）

**核心原则**：核心三书是读者高频精读与未来网站骨架，**既不能漏改硬错误，也不能来一篇新文就盲目重写全书**。

### 3.1 A / B / C 分级触发门控

| 问题级别 | 判定标准 | 触发节奏 | 更新去向 |
|---|---|---|---|
| **A 类 · 事实 / 归因 / 口径纠偏** | 三书出现错引、分母错误、日期偏差、或新证据直接证伪现有结论 | **立即触发**（单条即修，不积压） | 必入 `Wiki` 三书 + 同步 `docs/` |
| **B 类 · 重大新技术块 / 硬契约 / 事故复盘** | 出现新架构原语、改变选型结论的反例、高危安全事故或关键工程契约 | **攒批触发**（每积累 3–5 条 B 类，或每月一次集中合并） | 优先合入对应章节 `#### ` 小节或对比表 |
| **C 类 · 细节 / 补充案例 / 边界微调** | 不改变主结论的额外实验切片、边角参数或延伸例子 | **默认不改三书**（避免正文膨胀失焦） | 保留在 `study/articles/` 与 `study/vendors/` |

```mermaid
flowchart LR
  IN["新发现 / 定期回读产出"] --> G{"A / B / C 分级"}
  G -->|"A 类: 事实/归因纠偏"| BAK["立即备份 Wiki 与 docs<br/>study/backups/pre-upgrade-YYYYMMDD/"]
  G -->|"B 类: 攒满 3–5 条或月度"| BAK
  G -->|"C 类: 细节案例"| STAY["留在 study/ 细库<br/>不膨胀三书"]
  BAK --> EDIT["仅在 Obsidian Wiki 三书原地修改<br/>严守 sync_from_wiki.py 语法红线"]
  EDIT --> SYNC["python3 scripts/sync_from_wiki.py<br/>&& --check"]
  SYNC --> AUD["锚点 100% 保留 + 回归检查<br/>+ 追加 Wiki 留痕日志"]
```

### 3.2 修改 Obsidian `Wiki` 三书的 6 条硬红线

执行原地修改前，必须遵守 `scripts/sync_from_wiki.py` 的校验语法，否则同步会直接中断：

1. **先备份再动刀**：每次升级前将三书权威源、核心资料池、`source_sections.tsv`、`docs/01..03` 及 `git -C <Wiki> diff` 备份到 `study/backups/pre-upgrade-YYYYMMDD/`。
2. **禁止删除、改章号或重编号任何现有 `## ` / `### ` 标题**：确保全部 103 个 `#sec-x-y` 锚点 100% 不断链。
3. **禁止新增无编号 `## ` 标题**：新专题一律用 `#### `（四级标题）或 Markdown 表格融入既有 `### ` 内；`01-全景全书` 末尾 `## 配套精要与库内常青卡片导航` 下只能保留 `- ` / `  - ` 列表行。
4. **`02-产品精要` 的 `### ` 必须保持 `### <整数>. <标题>` 格式**（不加小数点子号）；`01-全景全书` 与 `03-工程精要` 为 `### <章>.<节> <标题>`。
5. **禁止在 `Wiki` 三书内写指向 `study/...` 的相对路径链接**（会触发 `sync_from_wiki.py` 断链检查失败）；一律只用纯来源 ID（如 `Anth-21`、`DS-17`）或既有 `[[01-raw/...]]` / `[[02-knowledge/...]]` wikilink。
6. **维持文件第 0 字节为 `---\n` 的 YAML Frontmatter**，同步更新 `updated:` 字段，并保持 `source_sections.tsv` 与 `核心资料池.md` 的章号覆盖一致（`old_chapters <= chapters`）。

### 3.3 执行与收尾步骤

1. 编辑完成后立即运行：
   ```bash
   python3 "scripts/sync_from_wiki.py" && python3 "scripts/sync_from_wiki.py" --check
   ```
2. 运行 `python3 "study/scripts/validate_phase3.py"` 与 `python3 "study/scripts/validate_phase4.py"`，确认锚点零丢失、跨库链接零断链。
3. 在 `Wiki/04-logs/assistant-runs/YYYY-MM-DD.md` 记录变更摘要、备份路径与结果，并在 `CHANGELOG.md` 追加简短条目。

---

## 4. 流程三：定期（每 3–6 个月 / 跨代基模发布）原始文档精读 Takeaway 回望更新流程（SOP 3）

**为什么必须做定期回读**：同一篇 2024 年底或 2025 年初的文章，随着基模推理能力跃升、原语原生吸收、上下文与缓存价格变化，**当年被当作「最佳实践」的技巧可能已退化为反模式，而当年不起眼的底层原则反而愈发珍贵**。

### 4.1 触发周期与生命周期对齐（对齐 `Wiki/99-agent/SCHEMA.md`）

| 资产层级 | `Wiki` 半衰期字段 | 建议回望周期 | 额外事件触发器 |
|---|---|---|---|
| **68+ 篇单篇精读（`articles/`）** | `volatility: pattern` | **每 3 个月（季度）** | 主力基模跨代升级、重大安全逃逸事件、新成本基准公布 |
| **4+1 份厂商纵深全史（`vendors/`）** | `volatility: structural` | **每 6 个月（半年）** | 某厂商发布平台级重大换代（如新 Harness / 新托管 API / 新开源论文） |
| **3 份跨厂综合母稿（`synthesis/01..03`）** | `volatility: structural` | **每 6 个月（半年）** | 完成一次季度单篇回读且出现 ≥3 条范式反转 |
| **三书升级审计 / 缺口台账（`synthesis/00, 04, 05`）** | `volatility: snapshot` | 随 SOP 2 刷新 | 仅记录当前批状态 |

> **黄金冻结铁律（Freeze Pass 1, Roll Pass 2）**：
> - **`## 1.`–`## 6.`（Pass 1 忠实原文拆解）永久冻结**：它们记录的是历史原貌，除非发现对原文的抄录/翻译错误，否则绝不用后世视角篡改。
> - **只滚动刷新 `## 9.`（Pass 2 当期回望校准）、YAML 的 `pass2_calibrated_at`、`valid_as_of` 与 `status`**。
> - **人工批注永久保留**：`sync_study_to_wiki.py` 会自动保留 `Wiki` 文件中 `<!-- openclaw:human:start -->` 与 `<!-- openclaw:human:end -->` 之间的个人批注，绝不覆盖。

```mermaid
flowchart TD
  T["季度(3m) / 半年(6m) / 跨代新模型触发"] --> TRI["第一步: 按漂移风险三梯队分诊"]
  TRI --> H["高漂移队列 (模型垫片/缓存价格/Preview/安全绕过)<br/>回读原文对照新实践, 重写 ### 9.1–9.2"]
  TRI --> M["横向增补队列 (新出现跨厂同题或反例)<br/>增补 ### 9.3 对读链接与取舍提示"]
  TRI --> L["常青稳定队列 (纯第一性原理/架构公理)<br/>快速复核无变化, 仅刷新时间戳"]
  H --> STAMP["更新 pass2_calibrated_at & valid_as_of"]
  M --> STAMP
  L --> STAMP
  STAMP --> FEED["汇总本季新发现的『过时教条/新不变量』<br/>→ 反向触发 SOP 2 更新一全两精 & 02-范式反转总表"]
  FEED --> SYNC["跑 validate_phase4.py + sync_study_to_wiki.py<br/>+ 追加 PDCA #N 复盘记录"]
```

### 4.2 季度 / 半年回读实操 5 步法

1. **导出待复核清单（三梯队分诊）**：
   - 重点优先扫以下 4 类高漂移篇目：① 标注 `Preview / Beta / Coming Soon` 的能力（检查是否已 GA 或废弃，如 `Goog-05`、`Goog-08`）；② 绑定特定模型版本/折扣参数的文章（如 `OAI-08`、`Anth-21`、`MiniMax-01` 表 14）；③ 单仓库原型规范（`DS-05..13`，核对是否演化出新版本）；④ `E1`/`E2` 早期 `T1` 奠基篇目（重测哪些假设彻底失效）。
2. **执行「Pass 2 滚动回望」**：
   - 对比当期新增的厂商文章与自身实战反馈，只更新 `## 9.` 中的四块内容（不变量是否仍稳？哪些旧前提失效了？有哪些新的跨厂反例？交互实验是否需换新场景？）。
   - 对已完全被新版本或新原语取代的历史单篇，保留在 `study/articles/` 中，但在 `Wiki` 侧可按 `SCHEMA.md` 评估是否将其从 `warm` 调至 `cold` 并填写 `obsolescence_reason` 与 `superseded_by`。
3. **更新时效锚点（刷新检索新鲜度）**：
   - 在单篇 YAML 中更新 `pass2_calibrated_at: "YYYY-MM-DD"`；重跑 `sync_study_to_wiki.py` 时，整卡 `valid_as_of` 会保持最新复核年月，防止 `journey-knowledge-lookup` 频繁提示 `evidence_review_due`。
4. **反哺上层综合与三书（Unhobbling 减法循环）**：
   - 将本轮新识别出的「2026 旧结论 → 2027 新结论」追加到 `study/synthesis/02-2024至2026代际演进与范式反转总表.md`；
   - 若涉及 A 类纠偏或 B 类重大演进，立即转入 **SOP 2** 对 `Wiki` 中的「一全两精」做减法与校准（删除不再需要的临时 workaround，而不是只做加法！）。
5. **落盘 PDCA #N 复盘并全库校验**：
   - 在 `study/00-总计划与PDCA演进.md` 追加 `PDCA 记录 #N`（Plan / Do / Check / Act：本季复核几篇、改写几条、淘汰几条旧建议）；
   - 跑完校验与双轨同步脚本，留痕至 `Wiki/04-logs/assistant-runs/YYYY-MM-DD.md`。

---

## 5. 常用运维与校验命令速查表

在项目根目录 `/Users/danielpan/Documents/AI_Workspace/Agent study` 下运行：

| 操作目的 | 命令 | 期望输出 |
|---|---|---|
| **Wiki → `docs/` 与 `raw/` 同步** | `python3 scripts/sync_from_wiki.py` | `SYNC OK ...` |
| **检查 `docs/` 与 `raw/` 是否漂移** | `python3 scripts/sync_from_wiki.py --check` | `CHECK OK ... changed 0` |
| **Study → Obsidian `Wiki` 全量同步（87 份）** | `python3 study/scripts/sync_study_to_wiki.py` | `WIKI SYNC OK: 87/87 files, 0 broken links` |
| **只读检查 `study/` 与 `Wiki` 是否一致** | `python3 study/scripts/sync_study_to_wiki.py --check` | `WIKI SYNC CHECK OK: 87/87 files, 0 broken links` |
| **校验全部 Pass-1 底稿（68 篇）** | `python3 study/scripts/validate_pass1.py` | `68/68 PASS, errors=0, warnings=0` |
| **校验全部厂商纵深全史（5 份）** | `python3 study/scripts/validate_phase2.py` | `5/5 VENDOR MONOGRAPHS PASS, 68/68 CORPUS IDS LINKED` |
| **校验三书锚点与关键 A/B 回归** | `python3 study/scripts/validate_phase3.py` | `errors=0, key_checks=23/23` |
| **校验 Pass-2 与全树零断链终审** | `python3 study/scripts/validate_phase4.py` | `68/68 PASS2 COMPLETE, errors=0, warnings=0` |
| **验证跨项目知识检索可召回新卡** | `python3 ../projects/journey-knowledge-lookup/scripts/query_journey.py "Unhobbling Stop Hook" --limit 5` | 返回 `agent-study-2026` 命中卡片 |
