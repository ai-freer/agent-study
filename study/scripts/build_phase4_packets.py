#!/usr/bin/env python3
"""Phase 4 Step 1: Build compact global calibration brief and per-item Pass-2 contexts for all 68 dossiers."""
import json
import re
from pathlib import Path

PROJ = Path(__file__).resolve().parent.parent.parent
STUDY = PROJ / "study"
DATA = STUDY / "data"
EXTRACTS = STUDY / "extracts"

LEDGER = json.loads((DATA / "corpus-ledger.json").read_text(encoding="utf-8"))
PASS1 = {r["id"]: r for r in json.loads((DATA / "pass1-findings.json").read_text(encoding="utf-8"))}
PHASE2 = json.loads((DATA / "phase2-findings.json").read_text(encoding="utf-8"))

T1_IDS = {
    *[f"Anth-{i:02d}" for i in range(1, 11)],
    "Anth-12", "Anth-13", "Anth-14",
    "OAI-01", "OAI-03", "OAI-05", "OAI-08", "OAI-13",
    "Goog-02", "Goog-03",
    "DS-01", "DS-14", "DS-15",
}
T3_IDS = {
    "Anth-19", "Anth-20", "Anth-21", "Anth-22", "Anth-23", "Anth-24", "Anth-26",
    "OAI-11", "OAI-12", "OAI-14",
    "Goog-01", "Goog-05", "Goog-06", "Goog-07",
    "DS-02", "DS-03", "DS-04", "DS-17", "DS-18", "DS-19",
    "MiniMax-01",
}

VENDOR_MONOGRAPH = {
    "Anthropic": "../../vendors/01-Anthropic-体系纵深与代际演进.md",
    "OpenAI": "../../vendors/02-OpenAI-体系纵深与平台演进.md",
    "Google Cloud": "../../vendors/03-Google-Cloud-体系纵深与企业落地.md",
    "DeepSeek": "../../vendors/04-DeepSeek-体系纵深与全栈演进.md",
    "MiniMax": "../../vendors/05-MiniMax-效率标尺与跨模型对照.md",
}


def get_tier(aid: str) -> str:
    if aid in T1_IDS:
        return "T1-高漂移/早期奠基或被显式修正"
    if aid in T3_IDS:
        return "T3-2026年底终局校准与前沿底座"
    return "T2-中期架构与跨厂分歧焦点"


def extract_book_anchors():
    """Extract all valid <a id='sec-...'> anchors and their following heading titles."""
    books = ["docs/01-全景全书.md", "docs/02-产品精要.md", "docs/03-工程精要.md"]
    result = {}
    for rel in books:
        lines = (PROJ / rel).read_text(encoding="utf-8").splitlines()
        amap = {}
        for i, ln in enumerate(lines):
            m = re.search(r'<a id="(sec-[^"]+)"', ln)
            if m:
                anc = m.group(1)
                title = lines[i + 1].lstrip("#").strip() if i + 1 < len(lines) else anc
                amap[anc] = title
        result[rel] = amap
    return result


def parse_source_sections(book_anchors: dict):
    """Map each ID -> list of verified markdown links from study/articles/<vendor>/ to docs/01..03#sec-..."""
    tsv = (PROJ / "scripts/source_sections.tsv").read_text(encoding="utf-8").splitlines()
    book_files = ["docs/01-全景全书.md", "docs/02-产品精要.md", "docs/03-工程精要.md"]
    book_labels = ["01-全景全书", "02-产品精要", "03-工程精要"]
    out = {}
    for line in tsv[1:]:
        cols = line.split("\t")
        key = "MiniMax-01" if cols[0] == "MiniMax" else cols[0]
        links_by_book = {}
        for bidx, col in enumerate(cols[1:]):
            bf = book_files[bidx]
            bl = book_labels[bidx]
            amap = book_anchors[bf]
            entries = []
            for tok in col.split():
                related = tok.startswith("≈")
                num, _, cap = tok.lstrip("≈").partition("/")
                anc = "sec-" + num.replace(".", "-")
                if anc in amap:
                    lbl = f"{'≈' if related else ''}{num}{(' ' + cap) if cap else ''}"
                    entries.append({
                        "anchor": anc,
                        "heading": amap[anc],
                        "label": lbl,
                        "rel_link": f"../../../{bf}#{anc}",
                    })
            links_by_book[bl] = entries
        out[key] = links_by_book
    return out


def main():
    book_anchors = extract_book_anchors()
    sec_links = parse_source_sections(book_anchors)

    # Collect all 30 evolution shifts from Phase 2
    all_shifts = []
    for rec in PHASE2:
        v = rec["vendor"]
        for s in rec.get("evolution_shifts", []):
            all_shifts.append({
                "vendor": v,
                "topic": s["topic"],
                "from_id": s["from_id"],
                "to_id": s["to_id"],
                "summary": s["summary"],
            })

    # Build item contexts
    contexts = {}
    tier_counts = {}
    for it in LEDGER["items"]:
        aid = it["id"]
        dpath = PROJ / it["output_path"]
        lines = dpath.read_text(encoding="utf-8").splitlines()
        sec9_idx = None
        for i, ln in enumerate(lines):
            if ln.startswith("## 9."):
                sec9_idx = i
                break
        sec9_start_line = (sec9_idx + 1) if sec9_idx is not None else len(lines)
        sec9_text = "\n".join(lines[sec9_idx:]) if sec9_idx is not None else ""
        tier = get_tier(aid)
        tier_counts[tier] = tier_counts.get(tier, 0) + 1
        rel_shifts = [
            s for s in all_shifts
            if aid in s["from_id"] or aid in s["to_id"] or aid in s["summary"]
        ]
        # Build relative dossier path from study/articles/<vendor>/ to any peer
        contexts[aid] = {
            "id": aid,
            "vendor": it["vendor"],
            "vendor_monograph": VENDOR_MONOGRAPH[it["vendor"]],
            "title_zh": it["title_zh"],
            "published_at": it["published_at"],
            "era": it["era"],
            "tier": tier,
            "output_path": it["output_path"],
            "domains": PASS1.get(aid, {}).get("domains", []),
            "sec9_start_line": sec9_start_line,
            "total_lines": len(lines),
            "sec9_current_text": sec9_text,
            "book_anchor_links": sec_links.get(aid, {}),
            "related_shifts": rel_shifts,
        }

    (DATA / "phase4-item-contexts.json").write_text(
        json.dumps(contexts, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # Render phase4-global-calibration-brief.md
    brief = [
        "# Phase 4 全局终局校准简报（As-of 2026-12）",
        "",
        "> 供全部 68 篇 Pass-2 回读校准统一对照。包含：5 大跨厂收敛不变量、3 大结构分歧、30 条厂内演进跃迁、全部 68 篇精确相对路径与 103 个合法 `#sec-x-y` 书内锚点。",
        "",
        "## 一、五大跨厂收敛不变量（Still Holds 标尺）",
        "1. **控制流分层**：确定性骨架管不可逆转换、授权与硬终止；模型在允许范围内自主选择路径（`Anth-01/21`、`OAI-02/06`、`Goog-01/08`、`DS-06/09`）。",
        "2. **三元生命周期解耦**：会话事实/业务状态、控制循环、执行沙箱分离，崩溃恢复不能靠对话摘要猜状态（`Anth-11`、`OAI-04/12`、`Goog-06`、`DS-08/12/18`）。",
        "3. **机械化护栏取代文字祈祷**：约 100 行仓库地图、自动测试左移、Stop Hook `exit 2` 与宿主强制 Allow/Deny 优于巨型 System Prompt（`Anth-23`、`OAI-02`、`Goog-07`、`DS-07/09`）。",
        "4. **突破人盯 3–5 并发会话注意力上限**：从终端标签迁往看板/常驻 Router/三问监督面板（`OAI-06`、`DS-02/05/10`、`Anth-20/26`、`MiniMax-01`）。",
        "5. **评测与验证成为第一瓶颈**：终态优先、剥离基础设施噪声、真实失败轨迹回流（`Anth-12/17/19`、`OAI-09/10`、`Goog-03/05`、`DS-17/18`、`MiniMax-01`）。",
        "",
        "## 二、三大真实结构分歧与成熟度提示",
        "1. **多 Agent 拓扑**：Anthropic 折回单主循环（`Anth-22`）vs OpenAI 并发 6 共享文件系统（`OAI-14`）vs Google 8 模式滑块图（`Goog-01/08`）vs DeepSeek 区分「多件事并行」与「一件事多人」（`DS-02` vs `DS-17`）。",
        "2. **压缩可审计性**：OpenAI 加密 `/responses/compact`（`OAI-01/12`）vs Anthropic 明文 Markdown + Dreaming（`Anth-24`）vs DeepSeek 跨轮推理保留 + KV 890B 压缩（`DS-14/15/17`）。",
        "3. **成本透明与成熟度边界**：四家前沿厂商均缺公开端到端 TCO 账本（仅 `MiniMax-01` 给出三类稀缺资源与非劣效门禁框架）；Google 8 篇无公开定量基准且 `Goog-05`=Preview、`Goog-08` A2A/治理=*coming soon*；`DS-05..13` 为研究原型规范；`D3` 检索与记忆仅 7 篇低密度。",
        "",
        "## 三、30 条厂内演进跃迁速查表",
        "",
        "| 厂商 | 主题 | 早期 → 后期 | 摘要 |",
        "|---|---|---|---|",
    ]
    for s in all_shifts:
        clean_sum = s["summary"].replace("\n", " ").replace("|", "\\|")
        brief.append(f"| {s['vendor']} | {s['topic']} | `{s['from_id']}` → `{s['to_id']}` | {clean_sum} |")

    brief.extend([
        "",
        "## 四、68 篇精确相对路径表（从 `study/articles/<vendor>/` 出发写 `../<vendor_dir>/<file>.md`）",
        "",
        "| ID | 厂商 | 日期 | 漂移层 | 标题 | 从 `study/articles/<v>/` 相对路径 |",
        "|---|---|---|---|---|---|",
    ])
    for it in sorted(LEDGER["items"], key=lambda x: x["id"]):
        rel_from_art = "../" + it["output_path"].removeprefix("study/articles/")
        brief.append(
            f"| `{it['id']}` | {it['vendor']} | {it['published_at']} | {get_tier(it['id'])[:2]} | {it['title_zh']} | `{rel_from_art}` |"
        )

    brief.extend([
        "",
        "## 五、升级后「一全两精」全部合法 `#sec-x-y` 锚点（共 103 个）",
        "",
    ])
    for rel, amap in book_anchors.items():
        brief.append(f"### `{rel}`（{len(amap)} 个）")
        brief.append(", ".join(f"`#{a}`" for a in amap.keys()))
        brief.append("")

    (EXTRACTS / "phase4-global-calibration-brief.md").write_text("\n".join(brief) + "\n", encoding="utf-8")
    print(f"PHASE 4 PACKETS READY: {len(contexts)} items | tiers={tier_counts} | shifts={len(all_shifts)} | anchors={sum(len(v) for v in book_anchors.values())}")


if __name__ == "__main__":
    main()
