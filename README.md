# Agent 设计与工程实践

本项目基于四家厂商 **67 份核心一手资料**（Anthropic 26 + OpenAI 14 + Google Cloud 8 + DeepSeek 19）与 **1 份独立效率补充报告**（MiniMax Code 51 页中文报告），共 **68 份语料**，采用 **「四区本地工作台 + Obsidian Wiki 长期知识中枢」** 双轨架构维护。

---

## 一、快速入口

### 1. 精炼主产物（`docs/` · 面向网站与便携阅读）
- [阅读指南](./docs/README.md) · [核心资料索引](./docs/00-核心资料索引.md)
- [01 全景全书](./docs/01-全景全书.md) · [02 产品精要](./docs/02-产品精要.md) · [03 工程精要](./docs/03-工程精要.md)
- 既有专题：[Anthropic 工程导读](./docs/专题/Anthropic-工程导读.md) · [DeepSeek 设计与工程](./docs/专题/DeepSeek-设计与工程.md) · [DeepSeek 精读索引](./docs/专题/DeepSeek-精读索引.md) · [MiniMax 效率研究](./docs/专题/MiniMax-效率研究.md)

### 2. 细粒度研究母库（`study/` · 68 篇双遍精读 + 厂商全史 + 跨厂综合）
- **[study/ 目录与使用指南](./study/README.md)** · **[全库终局导航与学习路线图](./study/00-全库终局导航与学习路线图.md)**
- **[持续演进与维护 SOP](./study/00-持续演进与维护SOP.md)**（新文章入库精读 · 更新「一全两精」· 每 3–6 个月回望校准）
- [语料与演进总账](./study/00-语料与演进总账.md) · [总计划与 PDCA 演进](./study/00-总计划与PDCA演进.md) · [单篇精读规范](./study/00-单篇精读规范.md)
- [4+1 份厂商体系纵深全史](./study/vendors/00-厂商纵深编写规范与索引.md) · [跨厂商综合母稿与审计总账](./study/synthesis/00-跨厂商综合索引.md)

### 3. Agent Study 互动学习网站（`site/` & `design-lab/`）
- [本地首页](./site/index.html) · [互动实验](./site/index.html#practice) · [研究与导读](./site/index.html#research) · [68 篇精读](./site/index.html#sources) · [架构规范 · 逻辑与交互](./Agent-Study-网站架构.md) · [视觉规范 v0.2 · 方案 B](./Agent-Study-视觉设计规范.md) · [视觉样张](./design-lab/视觉样张-v0.2.html) · [29 章线描总览](./design-lab/章节线描总览-v1.png)
- [MiniMax Code 互动精读](./site/index.html#source/MiniMax) · [跨模型对照](./site/index.html#source/MiniMax/transfer) · [原图表索引](./site/index.html#source/MiniMax/exhibits)
- [本期六篇互动精读](site/index.html#selection) · [AGY 改动复审](quality/reviews/AGY-改动复审.md) · [日夜模式回归](quality/reviews/日夜模式.md) · [创作与验收规范](Agent-Study-互动精读创作与验收规范.md) · [97 页质量总表（可筛选）](quality/index.html) · [Markdown 总表](Agent-Study-质量总表.md) · [整页内审与实测范围](quality/reviews/README.md)

> 三份规范可分别评审。网站架构管理跳转、状态和证据版本。视觉规范管理色彩、排版与图形。创作与验收规范管理逐篇教学设计、交叉审稿、试读和退回条件。
> 29 章和 68 篇单篇精读都可直接打开。每篇有自己的交互、判断依据和决策练习。另含 12 份厂商、综合与专题导读。`site/local-figures/` 和 `site/local-media/` 仅供本地对照，未授权公开分发。

---

## 二、四区目录与职责边界

| 目录 | 定位 | 是否直接手改 | 对应同步流 |
|---|---|---|---|
| `raw/` | 67 份核心原文 + 1 份 MiniMax 报告的原字节存证、PDF、DSH 133 页手册与 104+ 配图（[MANIFEST_67](./raw/MANIFEST_67.json) · [旧清单 48](./raw/MANIFEST_48.json)） | ❌ 只读存证 | `Wiki/01-raw/` → `raw/` |
| `study/` | **完整研究母库（87 份正式 MD）**：68 篇 Pass-1+Pass-2 双遍精读、4+1 厂商体系全史、3 份跨厂综合、A/B/C 纠偏审计、SOP、PDCA、数据与脚本 | ✅ 研究主编辑区 | `study/` → `Wiki/02-knowledge/syntheses/agent-study-2026/` 与 `Wiki/03-index/` |
| `docs/` | **面向网站与便携阅读的受控产物**：升级后的「一全两精」三书、核心资料索引、厂商简明专题与历史归档 | ❌ 严禁手改（触发覆盖保护） | `Wiki/02-knowledge/syntheses/` → `docs/` |
| `site/` / `design-lab/` | 第一阶段互动学习网站与视觉规范样张（浏览器打开 `site/index.html` 可本地阅读） | ✅ 前端开发 | 消费 `docs/` 与 `study/`，不反向改写内容 |
| `quality/` | 站外的创作分镜、独立审稿证据与进度 | ✅ 只手改分镜、审稿记录和 `ledger.json` | 在项目中维护，生成总表。不进入网站发布目录 |
| `scripts/` | `Wiki → raw/ + docs/` 同步、校验与 MiniMax 图表渲染脚本 | ✅ 工具维护 | 沿革见 [CHANGELOG](./CHANGELOG.md) |

---

## 三、双轨同步与日常维护流程

详细操作细则见 **[study/00-持续演进与维护SOP.md](./study/00-持续演进与维护SOP.md)**（涵盖 **① 新文章入库精读、②「一全两精」升级门控、③ 每 3–6 个月原始文档 Takeaway 回望校准** 三大流程）。

### 1. 在 Obsidian Wiki 编辑「一全两精」后，更新本地 `docs/` 与 `raw/`
直接修改 `docs/` 会触发覆盖保护，请一律在 Wiki 编辑后再同步：

```bash
python3 scripts/sync_from_wiki.py
python3 scripts/sync_from_wiki.py --check
```

### 2. 在 `study/` 新增或更新精读 / 厂商全史 / 综合母稿后，同步入 Obsidian Wiki
将 `study/` 全部 87 份正式 Markdown 幂等同步至 `Wiki`（自动归一化 `SCHEMA.md` 元数据、重写交叉链接、保留 `<!-- openclaw:human:start/end -->` 人工批注，不触碰 `docs/`）：

```bash
python3 study/scripts/sync_study_to_wiki.py
python3 study/scripts/sync_study_to_wiki.py --check
```

### 3. 全库校验速查

```bash
python3 study/scripts/validate_pass1.py
python3 study/scripts/validate_phase2.py
python3 study/scripts/validate_phase3.py
python3 study/scripts/validate_phase4.py
```

同步使用 Python 3.9 及以上版本的标准库。Wiki 路径配置在脚本顶部。本地阅读无需连接 Wiki；原文、附件及上游清单保持原字节，原文指向的外部网站与未打包仓库源码需另行访问。

## 四、第一阶段网站重建和检查

直接打开 [site/index.html](./site/index.html) 即可离线阅读，或在项目根目录运行 `python3 -m http.server 8417 --bind 127.0.0.1 --directory site`。站内搜索首次打开时载入本地全文索引。收藏、字号、外观和上线检查记录只保存在当前浏览器。顶栏收藏旁边可以指定日间、夜间或跟随系统。默认跟随系统，切换不重载在读内容。

更新 `docs/` 与 `study/` 后运行下列命令。生成脚本会校验章节、语料 ID、题目和交叉引用，并更新静态资源指纹。

```bash
python3 site/prepare.py
python3 scripts/check_diagrams.py
python3 scripts/check_checkpoints.py --built
node scripts/check_experiments.cjs
node scripts/check_all_labs.cjs --exhaustive
```

完整 DOM 测试另用 Node 能够加载的 jsdom 25 及以上版本，执行 `node scripts/check_site.cjs`。站点运行不需要 jsdom。换论文版本或更新原始附件时，先复核图号与页码，按需运行 `python3 scripts/build_study_media.py`、`python3 scripts/render_minimax_exhibits.py`，再生成站点。这两个媒体脚本使用 PyMuPDF。搜索、阅读和答题不会发出外部请求，只有点击外链时会打开外部站点。

维护单篇时，按 ID 更新 `site/perspectives.json`、`site/checkpoints.json` 和相应的实验。常规短实验在 `labs-*.js` 和 `experiments.js`。独立精读的交互讲解在 `site/features/<ID>.js` 和同名 CSS，配有独立测试。发布日期与研读日期分别来自资料记录和双遍精读稿。首页专题与焦点单独编排在 `site/editions.js`。请勿直接改动生成的 `site/content.js` 或 `site/library/`。

章节和单篇的新增校读集中在 [article-edits.json](site/article-edits.json)。`evidence` 记下对读出处，`edits` 按原句替换，仅影响网站阅读版。必要时用 `holds`、`change` 校正页尾的重读摘要。生成时逐项检查原句只出现一次。上游研究稿有更新时，先对照原文，移除已经吸收的校读或重新定位。

整段重写时，`edits` 也可用 `@lines:起行-止行:SHA256` 定位原稿，避免重复保存整段原文。先按 Python `splitlines(keepends=True)` 取从 1 开始、含首尾行的原段，再对其 UTF-8 文本求摘要。单篇使用整份研究稿，章节使用进入校读函数的章内正文。所有行号都相对于替换前的文本。行段必须互不重叠，替换值自己保留所需换行。生成器先核行段再核原句，来源变动会中止构建。`title` 可以调整章名，`figures` 可按归档顺序指定在网页图廊展示的文件。省略后保留全套，空数组仅保留原件索引。运行 `python3 -B scripts/check_edits.py` 校验定位与附件。

### 逐篇验收

从 [本期选读](site/index.html#selection) 进入章节或资料，页内可以切到完整章节或完整精读。同一标签页内查证后返回可保留实验现场，刷新页面重新开始。完整稿中的旧锚点及 `/experiment` 入口继续可用。维护方法见 [创作接入](quality/创作接入.md)。

本期在 `site/prepare.py` 的 `reading_corrections` 中保留了三处网站校读。全集 §1.4 按 MiniMax 表 10 和 DS-02 §7.1–7.2 还原对照和单位。产品 §4.3 按 OAI-11 的时间线区分首次响应、告警与停止。工程 §7.2 的第 15 项按 DS-19 复盘 0003 区分目标页面 3081 和替代服务 3334。`caption_media` 为 Anth-06 补全了原图 06-02 的图注。详情见 [0-1](quality/reviews/0-1.md)、[1-4](quality/reviews/1-4.md)、[2-7](quality/reviews/2-7.md) 和 [Anth-06](quality/reviews/Anth-06.md)。上游稿更新后应核对相应原句，撤下已经合入的勘误。

1. 在 `quality/briefs/` 写分镜与验收任务。核对 `quality/ledger.json` 中的旧评语。与正文不同的教学假设在页面明确交代。
2. 用能加载 jsdom 25+ 的 Node 运行 `node scripts/check_features.cjs`。也可以传一个或多个页面编号单独复验。例如 `node scripts/check_features.cjs 0-1 1-4 2-7`。再运行完整的 `node scripts/check_site.cjs` 和真实浏览器检查。
3. 审稿与复查保存在 `quality/reviews/`。编辑核实反馈和版本后更新 `quality/ledger.json`。执行 `python3 scripts/quality.py --write` 重建两种总表，再运行 `python3 scripts/quality.py` 校验。总表位于内部工作区，不进入网站发布目录。

有 `quality/paths/<ID>.json` 的页面可在本机重跑操作。先按上文启动 8417 预览，使用能加载 `playwright` 的 Node 和本机安装的 Chrome。在项目根目录运行 `node scripts/check_layout.cjs 0-4 Anth-05 --shots=16,47,91`。脚本启动无登录的临时 headless Chrome，只允许请求本机预览。它会核对页面版本，并在终端打印测量记录与截图所在的临时目录。复演路径只列动作，单篇断言另存于 `scripts/features/<ID>.cjs`。

默认依次测 320、375、1280 px，320 px 加 24 px 阅读字号和减少动效，同条件再加系统强制色，以及 375 px 夜间模式。`--dims=45` 可单查强制色和夜间两组。日间 375 宽测切换完整稿，1280 宽测进入证据再返回，320 宽测文内原图。`--shots` 的步骤从 1 起算，仅在第 0、2、4、5 组留图。加 `--figures` 会在这四组逐张截取复演结束时可见的 `figure`，便于核对条形图、线型与图注。另请查看操作途中出现的图和提示，记录读屏、实体手机和真人试读范围。脚本不自动给分。

用同一环境运行 `node scripts/check_appearance.cjs --all`，验收日夜切换、系统变化、记忆与清除偏好、键盘关闭、跨标签更新和阅读位置。按 97 个入口检查夜间初态、已开放的完整稿与顶栏。对比度检查读取文字和继承的实色背景，复杂背景与插图另看实际效果。

仅复查局部改动时，在 `changeReview` 登记复审日期 `date`、改前验证版本 `from`、范围 `scope`、结论 `decision` 与依据 `report`。`revision` 跟踪当前文件，`scores` 和 `verified` 保留整页内审分数和日期。更新总表后再运行 `node scripts/check_features.cjs`，确认两类结论展示正确。

## 五、许可证

本仓库的学习材料、教学设计与配套网站采用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)（署名-非商业性使用-相同方式共享 4.0 国际协议）许可。完整法律文本见 [LICENSE](./LICENSE)。
