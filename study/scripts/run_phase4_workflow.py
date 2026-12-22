"""Phase 4: Resumable parallel Pass-2 2026-12 retrospective calibration of all 68 dossiers.

Args:
  vendors: list of vendor keys from ["google-cloud", "openai", "anthropic", "deepseek", "supplements"]
  batch_size: int (default 7)
  force: bool (default False)
"""
import json
from pathlib import Path

ROOT = Path(WORKSPACES[0]) if WORKSPACES else Path("/Users/danielpan/Documents/AI_Workspace/Agent study")
STUDY = ROOT / "study"
DATA = STUDY / "data"

LEDGER = json.loads((DATA / "corpus-ledger.json").read_text(encoding="utf-8"))
CONTEXTS = json.loads((DATA / "phase4-item-contexts.json").read_text(encoding="utf-8"))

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
        "tier": {"type": "string"},
        "still_holds_summary": {"type": "string"},
        "key_revision_or_boundary": {"type": "string"},
        "cross_vendor_peers": {"type": "array", "items": {"type": "string"}},
        "interactive_hook": {"type": "string"},
    },
    "required": [
        "id", "tier", "still_holds_summary", "key_revision_or_boundary",
        "cross_vendor_peers", "interactive_hook",
    ],
}

REQUIRED_P2 = [
    "## 9. 2026-12 终局回望校准",
    "### 9.1",
    "### 9.2",
    "### 9.3",
    "### 9.4",
]


def is_valid_pass2(item):
    p = ROOT / item["output_path"]
    if not p.exists():
        return False
    txt = p.read_text(encoding="utf-8", errors="ignore")
    if 'status: "pass2-complete"' not in txt and "status: pass2-complete" not in txt:
        return False
    if "Pass 2 预留" in txt or "待 Phase 4" in txt:
        return False
    return all(h in txt for h in REQUIRED_P2)


def build_prompt(item):
    aid = item["id"]
    ctx = CONTEXTS[aid]
    abs_out = str(ROOT / item["output_path"])
    brief_path = str(STUDY / "extracts/phase4-global-calibration-brief.md")

    # Pre-verified peer directory (same domains or vendor)
    my_doms = set(ctx["domains"])
    peers = []
    for other_id, octx in CONTEXTS.items():
        if other_id == aid:
            continue
        overlap = len(my_doms & set(octx["domains"]))
        if octx["vendor"] != ctx["vendor"] and overlap >= 2:
            rel = "../" + octx["output_path"].removeprefix("study/articles/")
            peers.append((overlap, other_id, octx["vendor"], octx["published_at"], octx["title_zh"], rel))
    peers.sort(key=lambda x: (-x[0], x[1]))
    # Also include 4 same-vendor closest chronological peers
    sv = [
        (0, oid, oc["vendor"], oc["published_at"], oc["title_zh"], "../" + oc["output_path"].removeprefix("study/articles/"))
        for oid, oc in CONTEXTS.items()
        if oid != aid and oc["vendor"] == ctx["vendor"]
    ][:6]
    peer_lines = "\n".join(
        f"- `{p[1]}` ({p[2]}, {p[3]}): {p[4]} → `{p[5]}`"
        for p in (peers[:10] + sv)
    )

    book_lines = []
    for bk, entries in ctx["book_anchor_links"].items():
        if entries:
            e_str = " · ".join(f"[{e['label']}]({e['rel_link']})" for e in entries[:8])
            book_lines.append(f"- **{bk}**：{e_str}")
    books_block = "\n".join(book_lines) or "- （核查 brief 第五节选用合法锚点）"

    shift_lines = "\n".join(
        f"- **{s['vendor']} · {s['topic']}**（`{s['from_id']}` → `{s['to_id']}`）：{s['summary']}"
        for s in ctx["related_shifts"]
    ) or "- （无直接命中的厂内跃迁，请结合跨厂 5 大不变量与 3 大分歧对照）"

    tier_len = "1,300–2,400 中文字" if ctx["tier"].startswith("T1") else "950–1,800 中文字"

    return f"""你是 Agent Study 终局校准主编。现在执行 **Phase 4（Pass 2：站在 2026 年 12 月底回读校准单篇）**。

## 目标文件
`{abs_out}`
- 编号：`{aid}` ｜ 厂商：`{ctx['vendor']}` ｜ 日期：`{ctx['published_at']}` ｜ 代际：`{ctx['era']}`
- 漂移分级：**`{ctx['tier']}`**（`## 9.` 目标篇幅：{tier_len}）
- 厂商全史相对链接：`[{ctx['vendor']} 体系纵深报告]({ctx['vendor_monograph']})`
- 跨厂综合相对链接：`[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md)` · `[2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md)` · `[三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)`

## 读取步骤（严格遵守 context-mode 8KB 限制）
1. 并行用 `read_file(StartLine, EndLine)` 读本篇：`1..80` 行（YAML + 导读），以及 `{max(1, ctx['sec9_start_line'] - 95)}..{ctx['total_lines']}` 行（`## 6.`–`## 9.`，特别是 Pass-1 遗留的「待跨篇复核问题」）。
2. 如需核对其他厂精确路径或全库 103 个锚点，可按切片查 `{brief_path}`。

## 已为你预筛好的本篇相关上下文（可直接准确引用！）
### 相关厂内演进跃迁
{shift_lines}

### 候选跨厂/同厂对读篇目（精确相对路径，零断链保证）
{peer_lines}

### 升级后「一全两精」精确合法锚点（直接复用这些 Markdown 链接！）
{books_block}

## 仅允许做两处精准 `edit_file` 修改（严禁改动 `## 1.`–`## 8.`！）
1. **YAML Frontmatter**：将
   - `pass2_calibrated_at: null` → `pass2_calibrated_at: "2026-12-21"`
   - `status: "pass1-complete"` → `status: "pass2-complete"`
2. **第 9 节全文替换**：把从 `## 9. 2026-12 终局回望校准（Pass 2 预留）` 到文件末尾全部替换为 **`## 9. 2026-12 终局回望校准`**，包含以下 4 个精确子节：
   - `### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）`
   - `### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）`
     - 若属 T1/T2：明确点出哪几篇 2026 年文献修正/收窄了哪些旧结论及触发前提；
     - 若属 T3：说明它推翻了哪条 2024–2025 教条、自身隐藏的成熟度/模型/场景前提（如前沿模型、绿地仓、Preview/Prototype/观察性基准），以及下代模型升级后应重测什么。
     - **必含 Markdown 表格**：`原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目`
   - `### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）`
     - **必含 Markdown 表格**：`对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示`（精选 3–5 篇，优先跨厂，**另附链接本厂 Phase-2 纵深报告**）
   - `### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点`
     - **逐条直接回答 Pass-1 原第 9 节留下的每一条「待跨篇复核问题」**；
     - 给出升级后三书精确锚点链接与综合母稿链接；
     - 设计 **1 个面向未来互动学习网站的具体交互模块点子**（模块名 + 用户操作 + 观察到的认知反转）。

## 硬性约束
- **严禁改动 `## 1.`–`## 8.` 的任何内容！**
- 禁止保留 `Pass 2 预留`、`待 Phase 4`、`TODO`、`TBD`、`待补全`。
- 正文美元金额写 `\\$100` 或放入反引号。
- 完成后直接调用 `finish` 返回 JSON（务必把 `interactive_hook` 写具体，用于汇总到终局导航的 Top 15 互动实验候选清单）。
"""


async def run_one(item):
    return await agent(
        build_prompt(item),
        schema=FINISH_SCHEMA,
        role=f"Pass2 {item['id']}",
        type_name="self",
        workspace="inherit",
        model="inherit",
    )


def load_vendor(vkey):
    p = DATA / f"pass2-findings-{vkey}.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else []


def save_vendor(vkey, recs):
    (DATA / f"pass2-findings-{vkey}.json").write_text(
        json.dumps(recs, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


req_vendors = args.get("vendors", ["google-cloud"])
batch_size = int(args.get("batch_size", 7))
force = bool(args.get("force", False))

for vkey in req_vendors:
    vname = VENDOR_KEY_MAP[vkey]
    items = [x for x in LEDGER["items"] if x["vendor"] == vname]
    phase(f"Pass-2 Calibration: {vname} ({len(items)} items)")
    existing = {r["id"]: r for r in load_vendor(vkey)}
    todo = []
    skipped = 0
    for it in items:
        if not force and is_valid_pass2(it):
            skipped += 1
            if it["id"] not in existing:
                existing[it["id"]] = {
                    "id": it["id"],
                    "tier": CONTEXTS[it["id"]]["tier"],
                    "still_holds_summary": "(reused existing pass2)",
                    "key_revision_or_boundary": "",
                    "cross_vendor_peers": [],
                    "interactive_hook": "",
                }
        else:
            todo.append(it)
    log(f"  {vname}: skip={skipped}, todo={len(todo)}, batch_size={batch_size}")
    for i in range(0, len(todo), batch_size):
        chunk = todo[i : i + batch_size]
        log(f"  Batch {i // batch_size + 1}: {[x['id'] for x in chunk]}")
        results = await parallel(chunk, run_one)
        for r in results:
            existing[r["id"]] = r
        save_vendor(vkey, sorted(existing.values(), key=lambda x: x["id"]))
        log(f"  Batch {i // batch_size + 1} OK ({len(existing)}/{len(items)} recorded)")

print(f"PASS-2 DONE FOR {req_vendors}")
