#!/usr/bin/env python3
"""Validate Phase 2 vendor monographs (68/68 ID coverage, links, Mermaid) and compile A/B/C errata ledger."""
import json
import re
import sys
from collections import defaultdict
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent.parent.parent
STUDY = ROOT / "study"
DATA = STUDY / "data"
VENDORS = STUDY / "vendors"
SYNTH = STUDY / "synthesis"
SYNTH.mkdir(parents=True, exist_ok=True)

LEDGER = json.loads((DATA / "corpus-ledger.json").read_text(encoding="utf-8"))
FINDINGS_PATH = DATA / "phase2-findings.json"
PHASE2_FINDINGS = json.loads(FINDINGS_PATH.read_text(encoding="utf-8")) if FINDINGS_PATH.exists() else []

MONOGRAPHS = [
    ("Anthropic", VENDORS / "01-Anthropic-体系纵深与代际演进.md", 25000, 9),
    ("OpenAI", VENDORS / "02-OpenAI-体系纵深与平台演进.md", 25000, 9),
    ("Google Cloud", VENDORS / "03-Google-Cloud-体系纵深与企业落地.md", 25000, 9),
    ("DeepSeek", VENDORS / "04-DeepSeek-体系纵深与全栈演进.md", 25000, 9),
    ("MiniMax", VENDORS / "05-MiniMax-效率标尺与跨模型对照.md", 18000, 8),
]


def check_links(doc_path: Path, text: str):
    broken = []
    for m in re.finditer(r"\]\(([^)#]+)(?:#[^)]*)?\)", text):
        href = m.group(1).strip()
        if href.startswith(("http://", "https://", "mailto:", "file://")):
            continue
        if href.startswith("<") and href.endswith(">"):
            href = href[1:-1]
        if not href:
            continue
        target = (doc_path.parent / unquote(href)).resolve()
        if not target.exists():
            broken.append(href)
    return broken


def compile_errata_ledger():
    """Generate study/synthesis/00-三书事实纠偏与补强分级总账.md from Phase 2 structured findings."""
    errata_by_book = defaultdict(list)
    additions_by_book = defaultdict(list)
    c_totals = {}
    vendor_doc_map = {
        "Anthropic": "../vendors/01-Anthropic-体系纵深与代际演进.md",
        "OpenAI": "../vendors/02-OpenAI-体系纵深与平台演进.md",
        "Google Cloud": "../vendors/03-Google-Cloud-体系纵深与企业落地.md",
        "DeepSeek": "../vendors/04-DeepSeek-体系纵深与全栈演进.md",
        "MiniMax": "../vendors/05-MiniMax-效率标尺与跨模型对照.md",
    }
    for rec in PHASE2_FINDINGS:
        v = rec["vendor"]
        c_totals[v] = rec.get("enhancements_C_count", 0)
        for e in rec.get("errata_A", []):
            errata_by_book[e.get("book", "未归类")].append((v, e))
        for b in rec.get("additions_B", []):
            additions_by_book[b.get("book", "未归类")].append((v, b))

    total_a = sum(len(v) for v in errata_by_book.values())
    total_b = sum(len(v) for v in additions_by_book.values())
    total_c = sum(c_totals.values())

    lines = [
        "# 三书事实纠偏与补强分级总账（A / B / C 驱动 Phase 3 升级）",
        "",
        "[总计划与 PDCA 演进](../00-总计划与PDCA演进.md) · [厂商纵深索引](../vendors/00-厂商纵深编写规范与索引.md) · [Phase 1 原始缺口汇总](../data/pass1-gaps-summary.md)",
        "",
        f"> 由 Phase 2 全部 5 份厂商体系报告自动汇总：**A 类（事实/归因/口径纠偏，必改）`{total_a}` 条** ｜ **B 类（重大缺失技术块与跨代演进补全）`{total_b}` 条** ｜ **C 类（细节/案例/边界增强，详见各厂商报告 §8 与 Phase 1 汇总）`{total_c}` 条**。",
        "",
        "## 一、分厂商统计",
        "",
        "| 厂商报告 | A-纠偏（必改） | B-重大补全 | C-细节增强 |",
        "|---|---:|---:|---:|",
    ]
    for rec in PHASE2_FINDINGS:
        v = rec["vendor"]
        lines.append(
            f"| [{v}]({vendor_doc_map.get(v, '#')}) | {len(rec.get('errata_A', []))} | {len(rec.get('additions_B', []))} | {rec.get('enhancements_C_count', 0)} |"
        )
    lines.append(f"| **合计** | **{total_a}** | **{total_b}** | **{total_c}** |")
    lines.append("")

    def clean(s):
        return str(s).replace("\n", " ").replace("|", "\\|").strip()

    lines.append("## 二、A 类 · 事实、归因与数据口径纠偏表（Phase 3 最高优先级）")
    lines.append("")
    if not errata_by_book:
        lines.append("_（无 A 类记录）_")
    for bk in sorted(errata_by_book.keys()):
        rows = sorted(errata_by_book[bk], key=lambda x: (x[1].get("section", ""), x[1].get("source_id", "")))
        lines.append(f"### {bk}（{len(rows)} 条）")
        lines.append("")
        lines.append("| 厂商 | 来源 ID | 章节定位 | 现行问题/偏差 | 修订方案 |")
        lines.append("|---|---|---|---|---|")
        for v, e in rows:
            lines.append(
                f"| {v} | `{clean(e.get('source_id', ''))}` | {clean(e.get('section', ''))} | {clean(e.get('issue', ''))} | {clean(e.get('fix', ''))} |"
            )
        lines.append("")

    lines.append("## 三、B 类 · 重大缺失技术块与跨代演进补全表")
    lines.append("")
    for bk in sorted(additions_by_book.keys()):
        rows = sorted(additions_by_book[bk], key=lambda x: (x[1].get("section", ""), x[1].get("source_id", "")))
        lines.append(f"### {bk}（{len(rows)} 条）")
        lines.append("")
        lines.append("| 厂商 | 来源 ID | 目标章节 | 缺失主题 | 补全要点 |")
        lines.append("|---|---|---|---|---|")
        for v, b in rows:
            lines.append(
                f"| {v} | `{clean(b.get('source_id', ''))}` | {clean(b.get('section', ''))} | {clean(b.get('topic', ''))} | {clean(b.get('detail', ''))} |"
            )
        lines.append("")

    lines.extend([
        "## 四、C 类 · 细节、案例与边界条件增强索引",
        "",
        f"共 **{total_c} 条** C 类增强点已分散落盘于以下两处，Phase 3 扩写时按章检索回补：",
        "- 各厂商报告 §8：[Anthropic](../vendors/01-Anthropic-体系纵深与代际演进.md) · [OpenAI](../vendors/02-OpenAI-体系纵深与平台演进.md) · [Google Cloud](../vendors/03-Google-Cloud-体系纵深与企业落地.md) · [DeepSeek](../vendors/04-DeepSeek-体系纵深与全栈演进.md) · [MiniMax](../vendors/05-MiniMax-效率标尺与跨模型对照.md)",
        "- 全量 Pass-1 原始缺口汇总：[pass1-gaps-summary.md](../data/pass1-gaps-summary.md)",
        "",
    ])

    out = SYNTH / "00-三书事实纠偏与补强分级总账.md"
    out.write_text("\n".join(lines), encoding="utf-8")
    return out, total_a, total_b, total_c


def main():
    errors = []
    warnings = []
    total_bytes = 0
    total_mermaid = 0
    linked_ids = set()

    # Build errata ledger first so link check on 00-厂商纵深编写规范与索引.md passes
    errata_out, total_a, total_b, total_c = compile_errata_ledger()

    passed_monographs = 0
    for vname, path, min_bytes, n_secs in MONOGRAPHS:
        if not path.exists():
            errors.append((vname, "MISSING_FILE", str(path.relative_to(ROOT))))
            continue
        raw = path.read_bytes()
        text = raw.decode("utf-8", errors="replace")
        total_bytes += len(raw)

        item_errs = []
        if not text.startswith("---\n") or "phase2-complete" not in text.split("\n---\n", 1)[0]:
            item_errs.append("BAD_OR_MISSING_YAML_PHASE2_COMPLETE")
        missing_h = [f"## {i}." for i in range(1, n_secs + 1) if f"## {i}." not in text]
        if missing_h:
            item_errs.append(f"MISSING_HEADINGS:{missing_h}")
        if len(raw) < min_bytes:
            item_errs.append(f"THIN_BYTES:{len(raw)}<{min_bytes}")
        mc = len(re.findall(r"```mermaid", text))
        total_mermaid += mc
        if mc < 2:
            item_errs.append(f"FEW_MERMAID:{mc}<2")
        for tok in ["TODO", "TBD", "待补全"]:
            if re.search(rf"\b{tok}\b" if tok.isascii() else tok, text):
                warnings.append((vname, f"PLACEHOLDER:{tok}", ""))
        broken = check_links(path, text)
        if broken:
            item_errs.append(f"BROKEN_LINKS:{broken[:10]}")

        # Verify 100% ID & dossier-link coverage for this vendor
        vitems = [x for x in LEDGER["items"] if x["vendor"] == vname]
        missing_ids = []
        missing_dossier_links = []
        for x in vitems:
            aid = x["id"]
            if aid not in text:
                missing_ids.append(aid)
            rel_dossier = "../" + x["output_path"].removeprefix("study/")
            if rel_dossier not in text:
                missing_dossier_links.append(f"{aid}({rel_dossier})")
            else:
                linked_ids.add(aid)
        if missing_ids:
            item_errs.append(f"MISSING_IDS:{missing_ids}")
        if missing_dossier_links:
            item_errs.append(f"MISSING_DOSSIER_LINKS:{missing_dossier_links[:10]}")

        if not item_errs:
            passed_monographs += 1
        for e in item_errs:
            errors.append((vname, e, str(path.relative_to(ROOT))))

    # Also check index and errata ledger for broken links
    for extra in [VENDORS / "00-厂商纵深编写规范与索引.md", errata_out]:
        if extra.exists():
            broken = check_links(extra, extra.read_text(encoding="utf-8"))
            if broken:
                errors.append((extra.name, f"BROKEN_LINKS:{broken[:10]}", str(extra.relative_to(ROOT))))

    print(f"VALIDATION: {passed_monographs}/5 VENDOR MONOGRAPHS PASS | {len(linked_ids)}/68 CORPUS IDS LINKED | errors={len(errors)}, warnings={len(warnings)}")
    print(f"TOTAL_BYTES: {total_bytes:,} B | TOTAL_MERMAID: {total_mermaid} | ERRATA_A: {total_a} | ADDITIONS_B: {total_b} | ENHANCEMENTS_C: {total_c}")
    if errors:
        print("\nERRORS:")
        for e in errors:
            print(" ", e)
    if warnings:
        print("\nWARNINGS:")
        for w in warnings:
            print(" ", w)
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
