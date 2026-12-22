"""Dynamic workflow: Resumable parallel Pass-1 deep reading of all 68 Agent Study items.

Args:
  vendor: "google-cloud" | "openai" | "anthropic" | "deepseek" | "supplements" | "all"
  ids: optional list of specific IDs to run (overrides vendor filter)
  batch_size: int (default 5)
  force: bool (default False)
"""
import json
import os
import re
from pathlib import Path

ROOT = Path(WORKSPACES[0]) if WORKSPACES else Path("/Users/danielpan/Documents/AI_Workspace/Agent study")
STUDY = ROOT / "study"
DATA = STUDY / "data"
LEDGER = json.loads((DATA / "corpus-ledger.json").read_text(encoding="utf-8"))

VENDOR_KEY_MAP = {
    "google-cloud": "Google Cloud",
    "openai": "OpenAI",
    "anthropic": "Anthropic",
    "deepseek": "DeepSeek",
    "supplements": "MiniMax",
}

FINISH_SCHEMA = {
    "type": "object",
    "properties": {
        "id": {"type": "string"},
        "output_path": {"type": "string"},
        "domains": {"type": "array", "items": {"type": "string"}},
        "core_thesis": {"type": "string"},
        "key_metrics": {"type": "array", "items": {"type": "string"}},
        "gaps_in_existing_books": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "book": {"type": "string"},
                    "suggested_section": {"type": "string"},
                    "gap": {"type": "string"},
                },
                "required": ["book", "suggested_section", "gap"],
            },
        },
        "open_questions_for_pass2": {"type": "array", "items": {"type": "string"}},
        "external_links_count": {"type": "integer"},
        "bytes_written": {"type": "integer"},
    },
    "required": [
        "id",
        "output_path",
        "domains",
        "core_thesis",
        "key_metrics",
        "gaps_in_existing_books",
        "open_questions_for_pass2",
        "external_links_count",
        "bytes_written",
    ],
}

REQUIRED_HEADINGS = [
    "## 来源与元信息卡",
    "## 1.",
    "## 2.",
    "## 3.",
    "### 3.1",
    "### 3.2",
    "### 3.3",
    "## 4.",
    "## 5.",
    "## 6.",
    "## 7.",
    "### 7.1",
    "### 7.2",
    "## 8.",
    "## 9.",
]


def is_valid_existing(item):
    p = ROOT / item["output_path"]
    if not p.exists():
        return False
    txt = p.read_text(encoding="utf-8", errors="ignore")
    if len(txt.encode("utf-8")) < 4000:
        return False
    if "status: \"pass1-complete\"" not in txt and "status: pass1-complete" not in txt:
        return False
    return all(h in txt for h in REQUIRED_HEADINGS)


def build_prompt(item):
    aid = item["id"]
    abs_root = str(ROOT)
    abs_out = str(ROOT / item["output_path"])
    abs_raw = str(ROOT / item["raw_path"])
    refs = item["existing_book_refs"]
    idx_links = refs.get("index_links", {})
    line_hits = refs.get("line_hits", {})

    refs_lines = []
    for book_name in ["01-全景全书", "02-产品精要", "03-工程精要"]:
        lks = ", ".join(f"{t} ({u})" for t, u in idx_links.get(book_name, [])[:10]) or "无"
        hits = line_hits.get(book_name, [])
        refs_lines.append(f"- `{book_name}`：索引映射 [{lks}]；正文命中行号 {hits}")
    refs_block = "\n".join(refs_lines)

    assets = item.get("local_assets", [])
    if assets:
        assets_str = ", ".join(f"`{a}`" for a in assets[:20])
        if len(assets) > 20:
            assets_str += f" ... 等共 {len(assets)} 项"
    else:
        assets_str = "无本地图片附件"

    # Tailored reading instructions by source type
    if aid == "DS-19":
        read_instructions = f"""### 读取策略（DS-19：133 文件架构手册）
1. 先用 `read_file` 分片读完目录索引 `{abs_root}/study/extracts/ds-19-handbook-toc.md`（按 StartLine/EndLine 120 行一片）。
2. 必读核心文档（位于 `{abs_root}/raw/deepseek/handbook/docs/`，注意 context-mode 8KB 单次读限制，用 100-140 行切片并行读）：
   - `architecture.zh.md`、`agent-lifecycle.zh.md`、`tool-execution-pipeline.zh.md`、`api-gateway.zh.md`、`cordis-primer.zh.md`、`subsystems/README.zh.md`、`defensive-patterns/README.zh.md`
   - 全部 4 篇 postmortem：`postmortem/0001-*.zh.md` 至 `0004-*.zh.md`
   - 关键子系统（至少读核心结构与关键机制）：`subsystems/core.zh.md`、`compaction.zh.md`、`approval.zh.md`、`agent-team.zh.md`、`conversation.zh.md`、`computer-use.zh.md`、`browser-use.zh.md`、`claude-code-mods.zh.md`、`persistence-catalog.zh.md`（前部总览）
3. 对大文件（如 `capability-seams.zh.md`、`config-catalog.zh.md`、`persistence-catalog.zh.md`），用 `run_command` 跑简短 Python 脚本提取 H1/H2 标题和关键统计（不要 raw cat 整文件），再读关键段落。
4. 目标篇幅：8,000–13,000 中文字，体现“总览 + 核心子系统 + 4 篇事故复盘 + 与 DS-01/16/02 的契约衔接”。"""
    elif item.get("pdf_pages"):
        ext_abs = str(ROOT / item["extract_paths"][0])
        extra_note = ""
        if aid == "MiniMax-01":
            extra_note = f"\n同时必读既有深度解读 `{abs_root}/docs/专题/MiniMax-效率研究.md`（分片读完），并将它与 PDF 抽取文本交叉核对，补全我们统一的 10 节模板与遗漏核查。"
        read_instructions = f"""### 读取策略（PDF 论文/技术报告，共 {item['pdf_pages']} 页）
1. 抽取文本位于 `{ext_abs}`（带 `=== PAGE N / M ===` 分页标记）。
2. 第一步：用 `run_command` 运行一个简短 Python 脚本，扫描该 `.txt` 的总行数、各页标题/章节（Abstract/1/2/.../Table/Figure/Appendix/Conclusion/Limitations），输出目录地图。
3. 第二步：用并行的 `read_file(StartLine, EndLine)`（每片 120-160 行，避免超出 8KB 截断）或 Python 精确提取，完整读完：**摘要、方法/架构核心、全部主要实验结果与消融表、局限性与结论、附录中的关键配置/反例**。务必确认 PDF 首页上的确切发布/arXiv 日期并写在元信息里。{extra_note}
4. 目标篇幅：7,000–12,000 中文字，每条量化指标必须附带任务、分母口径、基线和 PDF 页码/表号！"""
    else:
        sz = item["bytes"]
        if sz > 50000:
            read_instructions = f"""### 读取策略（长文：{sz:,} B）
1. 原文位于 `{abs_raw}`。因 context-mode 限制单次读 8KB，先用 `run_command` 执行 `wc -l "{abs_raw}" && grep -n "^#" "{abs_raw}" | head -n 80` 获取总行数与标题骨架。
2. 按每片 100–140 行并行调用 `read_file`，**必须把全文从第 1 行读到最后一行**，不遗漏任何章节、表格、代码块或反例。
3. 目标篇幅：6,500–11,000 中文字。"""
        else:
            read_instructions = f"""### 读取策略（{sz:,} B）
1. 原文位于 `{abs_raw}`。因 context-mode 限制单次读 8KB，先用 `wc -l` 确认行数（或直接并行按 100–130 行一片调用 `read_file`）。
2. **必须完整读完原文每一节**（含代码块、表格、脚注/附录、外部链接），禁止只读前半篇。
3. 目标篇幅：4,000–8,000 中文字。"""

    return f"""你是 Agent Study 项目的资深技术研究员。现在执行 **Phase 1（Pass 1 忠实单篇深度精读）**。

## 你的唯一任务
完整精读 **`{aid}`（{item['vendor']}）·《{item['title_zh']}》**，并把符合规范的 Markdown 精读稿写入：
`{abs_out}`

## 基本档案
- ID：`{aid}`
- 厂商：`{item['vendor']}`
- 中文标题：`{item['title_zh']}`
- 英文原题：`{item['title_en']}`
- 发布日期：`{item['published_at']}` {f"（注：{item['date_note']}）" if item.get('date_note') else ""}
- 代际：`{item['era']}`
- 资料类型：`{item['kind']}`
- 官方原文外链：`{item['official_url']}`
- 本地原文相对路径：`{item['raw_path']}`
- 本地附件/资产：{assets_str}
- 现有一句话摘要（供参考核对，勿照抄）：{item['one_liner_existing']}

{read_instructions}

### 核查现行「一全两精」覆盖度（供 第 7 节 使用，务必核实真实文本！）
以下为脚本在三本书中自动检出的映射与命中行号：
{refs_block}
请用 `read_file` 读取上述命中行号前后约 20–30 行的切片（从 `{abs_root}/docs/01-全景全书.md`、`02-产品精要.md`、`03-工程精要.md`；若命中行很多，至少抽查 3–5 处最关键的 `#sec-x-y`），核对三书**到底写到了什么程度、有没有漏掉关键机制/实验/条件/反例、有没有把口径写偏或简化过度**。

## 强制输出规范（Strict v1.0 Schema）
1. YAML frontmatter 必须严格包含：
```yaml
---
id: "{aid}"
vendor: "{item['vendor']}"
title_zh: "{item['title_zh']}"
title_en: "{item['title_en']}"
published_at: "{item['published_at']}"
era: "{item['era']}"
kind: "{item['kind']}"
domains:
  - "<从以下9个中选1-4个最核心的>"
official_url: "{item['official_url']}"
raw_path: "{item['raw_path']}"
assets_count: {len(assets)}
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: null
status: "pass1-complete"
---
```
9 个可选 `domains`（只能用这些精确字符串）：
- `D1-编排与控制流`
- `D2-循环与上下文工程`
- `D3-检索与长期记忆`
- `D4-工具与技能接口`
- `D5-长程框架与运行时`
- `D6-评测与自进化飞轮`
- `D7-安全沙盒与授权遏制`
- `D8-规模并发与无人值守`
- `D9-效率与注意力经济学`

2. 正文必须依次包含以下全部精确标题：
- `# {aid} · {item['title_zh']}`
- `## 来源与元信息卡`（Markdown 表格：中文标题、英文原题、厂商、发布日期与代际、资料类型、架构域、官方原文外链、本地原文链接 `[原文](../../../{item['raw_path']})`、本地附件/图表、现行三书映射）
- `## 1. 30 秒导读与问题语境`
- `## 2. 原文核心架构与机制拆解`（**必须至少含 1 个 Mermaid 图**——`flowchart TD/LR`、`sequenceDiagram` 或 `stateDiagram-v2`，凡含括号/方括号/冒号的节点标签必须用双引号包裹，如 `A["Planner (规划器)"]`——并完整覆盖原文章节/机制/状态/接口契约）
- `## 3. 实验、数据、图表与外部资源台账`
  - `### 3.1 关键实验与量化指标表`（列：`实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示`；若无定量实验则明确写明并列出具体工程案例/证据）
  - `### 3.2 原文图表与本地资产索引`（引用本地 `../../../raw/...` 附件或 PDF 页码/图号/表号，说明每张图回答什么问题）
  - `### 3.3 重要外部链接与延伸资源`（表列出原文中引用的论文/开源仓库/基准/文档 URL 及作用；若原文无外链则如实注明）
- `## 4. 产品与 UX 视角提炼`
- `## 5. 工程与生产落地提炼`
- `## 6. 原文局限、隐含前提与未决问题`
- `## 7. 对照现有「一全两精」的覆盖度核查`
  - `### 7.1 现有三书已覆盖要点`
  - `### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）`（每条注明目标书 `01-全景全书` / `02-产品精要` / `03-工程精要` + 建议章节 + 具体缺失内容）
- `## 8. 互动学习素材雏形`（1 个反例场景 + 1 道证据判断题含答案解析 + 1 个可动手小练习）
- `## 9. 2026-12 终局回望校准（Pass 2 预留）`（保留 `> 待 Phase 4 基于四家厂商纵深与升级后「一全两精」回填。` 并列出 2–4 条 Pass 1 注意到的「待跨篇复核问题」）

## 硬性约束
- **不要改动任何 `raw/`、`docs/` 或 Obsidian `Wiki/` 文件**，只写 `{abs_out}` 这一个文件。
- **忠实原文（Pass 1）**：第 1–5 节禁止混入后世文章观点（如把 2026 年的 Unhobbling 结论塞进 2024 年原文里）；跨篇/跨代疑问统一放进第 9 节。
- **相对路径准确**：从 `study/articles/<vendor>/` 到项目根是 `../../../`。引用 `raw/` 写 `../../../raw/...`，引用 `docs/` 写 `../../../docs/...`。写完文件后无需再读全文，用 `ls -la` 确认文件字节数即可。
- **KaTeX 安全**：正文金额写 `\\$100` 或放入反引号中。
- **零占位符**：除第 9 节按规范预留外，禁止出现 `TODO` / `TBD` / `待补全`。
- 最后调用 `finish` 工具返回要求的结构化 JSON（`bytes_written` 填实际文件字节数）。
"""


async def run_item(item, model_name="inherit"):
    return await agent(
        build_prompt(item),
        schema=FINISH_SCHEMA,
        role=f"Pass1 {item['id']}",
        type_name="self",
        workspace="inherit",
        model=model_name,
    )


def save_findings(vendor_key, records):
    out = DATA / f"pass1-findings-{vendor_key}.json"
    out.write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def load_findings(vendor_key):
    p = DATA / f"pass1-findings-{vendor_key}.json"
    if p.exists():
        return json.loads(p.read_text(encoding="utf-8"))
    return []


# --- Main ---
req_vendor = args.get("vendor", "google-cloud")
req_ids = args.get("ids", None)
batch_size = int(args.get("batch_size", 5))
force = bool(args.get("force", False))
heavy_model = args.get("heavy_model", "inherit")

if req_ids:
    selected = [x for x in LEDGER["items"] if x["id"] in set(req_ids)]
    vendor_key = req_vendor
elif req_vendor == "all":
    selected = list(LEDGER["items"])
    vendor_key = "all"
else:
    vname = VENDOR_KEY_MAP[req_vendor]
    selected = [x for x in LEDGER["items"] if x["vendor"] == vname]
    vendor_key = req_vendor

phase(f"Pass-1: {vendor_key} ({len(selected)} items, batch_size={batch_size})")

existing_findings = {r["id"]: r for r in load_findings(vendor_key)}
todo = []
skipped = 0
for item in selected:
    if not force and is_valid_existing(item):
        skipped += 1
        if item["id"] not in existing_findings:
            existing_findings[item["id"]] = {
                "id": item["id"],
                "output_path": item["output_path"],
                "domains": [],
                "core_thesis": "(reused existing valid pass1 file)",
                "key_metrics": [],
                "gaps_in_existing_books": [],
                "open_questions_for_pass2": [],
                "external_links_count": 0,
                "bytes_written": (ROOT / item["output_path"]).stat().st_size,
            }
    else:
        todo.append(item)

log(f"Skipping {skipped} already-valid files; running {len(todo)} items in batches of {batch_size}")

# Split heavy vs standard items so heavy PDFs/long docs run in smaller batches
HEAVY_IDS = {"OAI-10", "OAI-06", "Anth-23", "Anth-12", "DS-12", "DS-14", "DS-15", "DS-16", "DS-17", "DS-18", "DS-19", "MiniMax-01"}
std_todo = [x for x in todo if x["id"] not in HEAVY_IDS]
heavy_todo = [x for x in todo if x["id"] in HEAVY_IDS]

completed = 0
for i in range(0, len(std_todo), batch_size):
    chunk = std_todo[i : i + batch_size]
    log(f"[Std Batch {i // batch_size + 1}] Running {[x['id'] for x in chunk]}")
    results = await parallel(chunk, lambda it: run_item(it, "inherit"))
    for r in results:
        existing_findings[r["id"]] = r
        completed += 1
        log(f"  OK {r['id']}: {r['bytes_written']} B, {len(r['gaps_in_existing_books'])} gaps")
    save_findings(vendor_key, sorted(existing_findings.values(), key=lambda x: x["id"]))

heavy_bs = min(3, batch_size)
for i in range(0, len(heavy_todo), heavy_bs):
    chunk = heavy_todo[i : i + heavy_bs]
    log(f"[Heavy Batch {i // heavy_bs + 1}] Running {[x['id'] for x in chunk]}")
    results = await parallel(chunk, lambda it: run_item(it, heavy_model))
    for r in results:
        existing_findings[r["id"]] = r
        completed += 1
        log(f"  OK {r['id']}: {r['bytes_written']} B, {len(r['gaps_in_existing_books'])} gaps")
    save_findings(vendor_key, sorted(existing_findings.values(), key=lambda x: x["id"]))

save_findings(vendor_key, sorted(existing_findings.values(), key=lambda x: x["id"]))
print(f"FINISHED {vendor_key}: newly_completed={completed}, skipped={skipped}, total_recorded={len(existing_findings)}")
