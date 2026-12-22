#!/usr/bin/env python3
"""Validate Phase 3 outputs: synthesis suite, backups, anchor preservation, A-errata/B-addition regression checks, and audit report."""
import json
import re
import sys
from pathlib import Path
from urllib.parse import unquote

PROJ = Path(__file__).resolve().parent.parent.parent
STUDY = PROJ / "study"
SYNTH = STUDY / "synthesis"
BACKUP_DIR = STUDY / "backups/pre-phase3-20261221"
BACKUP_MANIFEST = json.loads((BACKUP_DIR / "BACKUP_MANIFEST.json").read_text(encoding="utf-8"))

SYNTH_DOCS = [
    ("00-跨厂商综合索引.md", 1000, 0),
    ("00-三书事实纠偏与补强分级总账.md", 5000, 0),
    ("01-跨厂商架构共识分歧与选型矩阵.md", 20000, 2),
    ("02-2024至2026代际演进与范式反转总表.md", 20000, 2),
    ("03-产品工程安全三维落地速查手册.md", 20000, 2),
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


def main():
    errors = []
    warnings = []

    # 1. Synthesis docs validation
    synth_stats = []
    for fname, min_b, min_m in SYNTH_DOCS:
        p = SYNTH / fname
        if not p.exists():
            errors.append(("SYNTH", f"MISSING:{fname}"))
            continue
        raw = p.read_bytes()
        txt = raw.decode("utf-8", errors="replace")
        mc = len(re.findall(r"```mermaid", txt))
        if len(raw) < min_b:
            errors.append((fname, f"THIN_BYTES:{len(raw)}<{min_b}"))
        if mc < min_m:
            errors.append((fname, f"FEW_MERMAID:{mc}<{min_m}"))
        broken = check_links(p, txt)
        if broken:
            errors.append((fname, f"BROKEN_LINKS:{broken[:10]}"))
        for tok in ["TODO", "TBD", "待补全"]:
            if re.search(rf"\b{tok}\b" if tok.isascii() else tok, txt):
                warnings.append((fname, f"PLACEHOLDER:{tok}"))
        synth_stats.append((fname, len(raw), mc))

    # 2. Anchor preservation check on docs/01..03
    anchor_report = []
    for rel, old_anchors in BACKUP_MANIFEST["anchors"].items():
        p = PROJ / rel
        txt = p.read_text(encoding="utf-8")
        new_anchors = set(re.findall(r'<a id="(sec-[^"]+)"', txt))
        missing = [a for a in old_anchors if a not in new_anchors]
        if missing:
            errors.append((rel, f"MISSING_ANCHORS:{missing}"))
        old_b = BACKUP_MANIFEST["project_files"][rel]["bytes"]
        old_l = BACKUP_MANIFEST["project_files"][rel]["lines"]
        new_b = p.stat().st_size
        new_l = len(txt.splitlines())
        anchor_report.append((rel, old_b, new_b, old_l, new_l, len(old_anchors), len(old_anchors) - len(missing)))

    # 3. Regression checks for key A-class errata fixes & B-class additions
    b1 = (PROJ / "docs/01-全景全书.md").read_text(encoding="utf-8")
    b2 = (PROJ / "docs/02-产品精要.md").read_text(encoding="utf-8")
    b3 = (PROJ / "docs/03-工程精要.md").read_text(encoding="utf-8")
    ag = (PROJ / "docs/专题/Anthropic-工程导读.md").read_text(encoding="utf-8")

    # Phrases that should be corrected/gone
    gone_checks = [
        ("Anth-16 2026-09-25 in guide", ag, "2026-09-25"),
        ("Anth-22 四类失效 in b1", b1, "四类失效"),
        ("OAI-03 零基线税 in b1", b1, "零基线税"),
        ("OAI-02 TraceQL in b1", b1, "TraceQL"),
        ("Goog-08 无代码可视化工作台 in b1", b1, "无代码可视化工作台"),
        ("Anth-21 Git + 简单队列 in b1", b1, "Git + 简单队列"),
    ]
    for label, txt, bad in gone_checks:
        if bad in txt:
            warnings.append(("REGRESSION_OLD_PHRASE", f"{label}: still contains '{bad}'"))

    # Phrases that should be present after upgrades
    present_checks = [
        ("b1 MiniMax 57.75%", b1, "57.75%"),
        ("b1 OAI-05 Documentation.md", b1, "Documentation.md"),
        ("b1 Goog-04 Value Searches", b1, "Value Searches"),
        ("b1 Anth-23 exit 2", b1, "exit 2"),
        ("b1 DS-17 890", b1, "890"),
        ("b1 DS-17 2026-09-17", b1, "2026-09-17"),
        ("b1 DS-18 2026-09-19", b1, "2026-09-19"),
        ("b1 DS-19 0001", b1, "0001"),
        ("b1 DS-19 RunnerFailureRule", b1, "RunnerFailureRule"),
        ("b1 Anth-22 Latency", b1, "Latency"),
        ("b1 OAI-10 codex_handoff.md", b1, "codex_handoff.md"),
        ("b2 MiniMax Mini Apps", b2, "Mini Apps"),
        ("b2 OAI-10 codex_handoff or 人工门禁", b2, "人工门禁"),
        ("b2 Goog-05 Context Sets", b2, "Context Sets"),
        ("b3 Anth-23 exit 2", b3, "exit 2"),
        ("b3 DS-19 0001", b3, "0001"),
        ("b3 DS-19 RunnerFailureRule", b3, "RunnerFailureRule"),
        ("b3 MiniMax 19.5", b3, "19.5"),
        ("b3 DS-04 OSWorld", b3, "OSWorld"),
        ("b3 DS-17 890", b3, "890"),
        ("ag Anth-16 2025-06-18", ag, "2025-06-18"),
        ("ag Anth-19 2026-11-25", ag, "2026-11-25"),
        ("ag Anth-20 2026-10-13", ag, "2026-10-13"),
    ]
    missing_present = []
    for label, txt, good in present_checks:
        if good not in txt:
            missing_present.append(f"{label} (missing '{good}')")
            warnings.append(("REGRESSION_MISSING_ADDITION", f"{label}: missing '{good}'"))

    # 4. Write audit report
    audit_lines = [
        "# Phase 3 · 三书升级完成度审计报告",
        "",
        "[总计划与 PDCA 演进](../00-总计划与PDCA演进.md) · [跨厂商综合索引](./00-跨厂商综合索引.md) · [A/B/C 分级总账](./00-三书事实纠偏与补强分级总账.md)",
        "",
        f"> 审计日期：2026-12-21 ｜ 升级前完整快照：`study/backups/pre-phase3-20261221/`（Wiki HEAD `{BACKUP_MANIFEST['wiki_git_head'][:8]}`）。",
        "",
        "## 一、跨厂商综合母稿产出",
        "",
        "| 文件 | 字节数 | Mermaid 图数 |",
        "|---|---:|---:|",
    ]
    for fn, sz, mc in synth_stats:
        audit_lines.append(f"| [{fn}](./{fn}) | {sz:,} B | {mc} |")

    audit_lines.extend([
        "",
        "## 二、同步后「一全两精」体量与锚点保留核验",
        "",
        "| 文档 | 升级前字节 | 升级后字节 | 升级前行 | 升级后行 | 锚点保留 |",
        "|---|---:|---:|---:|---:|---|",
    ])
    for rel, ob, nb, ol, nl, oa, kept in anchor_report:
        delta = nb - ob
        sign = "+" if delta >= 0 else ""
        audit_lines.append(f"| [{rel}](../../{rel}) | {ob:,} B | {nb:,} B ({sign}{delta:,} B) | {ol} | {nl} | {kept}/{oa} (100% if equal) |")

    audit_lines.extend([
        "",
        "## 三、关键回归检查结果",
        "",
        f"- 错误数（errors）：**{len(errors)}**",
        f"- 告警数（warnings）：**{len(warnings)}**",
        f"- 关键 A/B 必现特征通过：**{len(present_checks) - len(missing_present)}/{len(present_checks)}**",
        "",
    ])
    if warnings:
        audit_lines.append("### 告警明细")
        audit_lines.append("")
        for k, v in warnings:
            audit_lines.append(f"- `{k}`: {v}")
        audit_lines.append("")

    (SYNTH / "04-三书升级完成度审计报告.md").write_text("\n".join(audit_lines) + "\n", encoding="utf-8")

    print(f"PHASE 3 VALIDATION: errors={len(errors)}, warnings={len(warnings)}, key_checks={len(present_checks)-len(missing_present)}/{len(present_checks)}")
    for rel, ob, nb, ol, nl, oa, kept in anchor_report:
        print(f"  {rel}: {ob:,} -> {nb:,} B ({nb-ob:+,} B) | lines {ol}->{nl} | anchors {kept}/{oa}")
    if errors:
        print("ERRORS:")
        for e in errors:
            print(" ", e)
    if warnings:
        print("WARNINGS:")
        for w in warnings:
            print(" ", w)
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
