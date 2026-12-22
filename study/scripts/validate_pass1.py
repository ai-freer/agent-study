#!/usr/bin/env python3
"""Validate all 68 Pass-1 dossiers and aggregate findings, external links, and book gaps."""
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent.parent.parent
STUDY = ROOT / "study"
DATA = STUDY / "data"

LEDGER = json.loads((DATA / "corpus-ledger.json").read_text(encoding="utf-8"))

REQUIRED_FM_KEYS = [
    "id",
    "vendor",
    "title_zh",
    "title_en",
    "published_at",
    "era",
    "kind",
    "domains",
    "official_url",
    "raw_path",
    "status",
]

VALID_DOMAINS = {
    "D1-编排与控制流",
    "D2-循环与上下文工程",
    "D3-检索与长期记忆",
    "D4-工具与技能接口",
    "D5-长程框架与运行时",
    "D6-评测与自进化飞轮",
    "D7-安全沙盒与授权遏制",
    "D8-规模并发与无人值守",
    "D9-效率与注意力经济学",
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

MIN_BYTES = 3500
MIN_LINES = 90


def parse_fm_basic(text: str):
    if not text.startswith("---\n"):
        return None, text
    parts = text.split("\n---\n", 1)
    if len(parts) != 2:
        return None, text
    fm_text, body = parts[0], parts[1]
    keys = set()
    domains = []
    status = ""
    in_domains = False
    for line in fm_text.splitlines()[1:]:
        if re.match(r"^[a-zA-Z0-9_]+:", line):
            in_domains = False
            k, v = line.split(":", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            keys.add(k)
            if k == "domains":
                in_domains = True
                if v.startswith("["):
                    domains = [x.strip().strip('"').strip("'") for x in v.strip("[]").split(",") if x.strip()]
                    in_domains = False
            elif k == "status":
                status = v
        elif in_domains and line.strip().startswith("- "):
            domains.append(line.strip()[2:].strip().strip('"').strip("'"))
    return {"keys": keys, "domains": domains, "status": status}, body


def check_links(doc_path: Path, body: str):
    broken = []
    for m in re.finditer(r"\]\(([^)#]+)(?:#[^)]*)?\)", body):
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


def extract_urls(body: str):
    return sorted(
        {
            u.rstrip(".,;:!?*_")
            for u in re.findall(r"https?://[^\s\)\]>\"'`]+", body)
            if not any(s in u for s in ["assets.claude.com", "mmbiz.qpic.cn", "images.openai.com"])
        }
    )


def main():
    only_existing = "--partial" in sys.argv
    errors = []
    warnings = []
    stats = []
    domain_counts = Counter()
    ext_url_index = defaultdict(list)

    for item in LEDGER["items"]:
        aid = item["id"]
        out_path = ROOT / item["output_path"]
        if not out_path.exists():
            if not only_existing:
                errors.append((aid, "MISSING_FILE", item["output_path"]))
            continue

        raw_bytes = out_path.read_bytes()
        text = raw_bytes.decode("utf-8", errors="replace")
        lines = text.splitlines()
        fm, body = parse_fm_basic(text)

        item_errs = []
        if fm is None:
            item_errs.append("INVALID_YAML_FRONTMATTER")
        else:
            missing_keys = [k for k in REQUIRED_FM_KEYS if k not in fm["keys"]]
            if missing_keys:
                item_errs.append(f"MISSING_FM_KEYS:{missing_keys}")
            if fm["status"] not in ("pass1-complete", "pass2-complete"):
                item_errs.append(f"BAD_STATUS:{fm['status']}")
            bad_doms = [d for d in fm["domains"] if d not in VALID_DOMAINS]
            if bad_doms or not fm["domains"]:
                item_errs.append(f"BAD_OR_EMPTY_DOMAINS:{fm['domains']}")
            for d in fm["domains"]:
                if d in VALID_DOMAINS:
                    domain_counts[d] += 1

        missing_h = [h for h in REQUIRED_HEADINGS if h not in body]
        if missing_h:
            item_errs.append(f"MISSING_HEADINGS:{missing_h}")

        if len(raw_bytes) < MIN_BYTES:
            item_errs.append(f"THIN_BYTES:{len(raw_bytes)}")
        if len(lines) < MIN_LINES:
            item_errs.append(f"THIN_LINES:{len(lines)}")

        mermaid_count = len(re.findall(r"```mermaid", body))
        if mermaid_count == 0:
            warnings.append((aid, "NO_MERMAID", ""))

        # Check placeholder tokens before section 9
        sec9_pos = body.find("## 9.")
        pre9 = body[:sec9_pos] if sec9_pos != -1 else body
        for tok in ["TODO", "TBD", "待补全", "待补充"]:
            if re.search(rf"\b{tok}\b" if tok.isascii() else tok, pre9):
                # Allow if quoting original article or discussing placeholder behavior? Flag as warning for manual inspection
                warnings.append((aid, f"PLACEHOLDER_TOKEN:{tok}", ""))

        broken = check_links(out_path, body)
        if broken:
            item_errs.append(f"BROKEN_LINKS:{broken[:8]}")

        for u in extract_urls(body):
            ext_url_index[u].append(aid)

        stats.append(
            {
                "id": aid,
                "vendor": item["vendor"],
                "bytes": len(raw_bytes),
                "lines": len(lines),
                "mermaid": mermaid_count,
                "domains": fm["domains"] if fm else [],
                "status": "PASS" if not item_errs else "FAIL",
            }
        )
        for e in item_errs:
            errors.append((aid, e, item["output_path"]))

    # Aggregate structured findings files
    all_findings = {}
    for p in sorted(DATA.glob("pass1-findings-*.json")):
        try:
            recs = json.loads(p.read_text(encoding="utf-8"))
            for r in recs:
                all_findings[r["id"]] = r
        except Exception as exc:
            warnings.append((p.name, "FINDINGS_READ_ERROR", str(exc)))

    merged_findings = sorted(all_findings.values(), key=lambda r: r["id"])
    (DATA / "pass1-findings.json").write_text(
        json.dumps(merged_findings, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    ext_links_out = [
        {"url": u, "count": len(sorted(set(ids))), "cited_by": sorted(set(ids))}
        for u, ids in sorted(ext_url_index.items(), key=lambda kv: (-len(set(kv[1])), kv[0]))
    ]
    (DATA / "external-links-index.json").write_text(
        json.dumps(ext_links_out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # Render pass1-gaps-summary.md grouped by target book
    gaps_by_book = defaultdict(list)
    for r in merged_findings:
        for g in r.get("gaps_in_existing_books", []):
            bk = g.get("book", "未归类")
            gaps_by_book[bk].append((r["id"], g.get("suggested_section", ""), g.get("gap", "")))

    gmd = [
        "# Phase 1 单篇精读汇总：现行「一全两精」遗漏与补强清单",
        "",
        f"> 汇总自 {len(merged_findings)} 篇 Pass-1 结构化回报；共收集 **{sum(len(v) for v in gaps_by_book.values())} 条**具体待补强/待校准点，以及 **{len(ext_links_out)} 个**去重外部 URL。",
        "",
        "## 1. 架构域分布（基于已校验单篇 YAML）",
        "",
        "| 架构域 | 覆盖篇数 |",
        "|---|---:|",
    ]
    for d, c in sorted(domain_counts.items()):
        gmd.append(f"| `{d}` | {c} |")
    gmd.append("")

    gmd.append("## 2. 按目标书分组的补强点")
    gmd.append("")
    for bk in sorted(gaps_by_book.keys()):
        rows = gaps_by_book[bk]
        gmd.append(f"### {bk}（{len(rows)} 条）")
        gmd.append("")
        gmd.append("| 来源 ID | 建议章节 | 遗漏 / 写浅 / 口径待补强点 |")
        gmd.append("|---|---|---|")
        for aid, sec, gap in rows:
            clean_gap = str(gap).replace("\n", " ").replace("|", "\\|")
            clean_sec = str(sec).replace("\n", " ").replace("|", "\\|")
            gmd.append(f"| `{aid}` | {clean_sec} | {clean_gap} |")
        gmd.append("")

    gmd.append("## 3. 高频跨篇外部引用 Top 25")
    gmd.append("")
    gmd.append("| 被引用次数 | URL | 引用篇目 |")
    gmd.append("|---:|---|---|")
    for row in ext_links_out[:25]:
        gmd.append(f"| {row['count']} | {row['url']} | {', '.join(row['cited_by'][:12])} |")
    gmd.append("")
    (DATA / "pass1-gaps-summary.md").write_text("\n".join(gmd), encoding="utf-8")

    # Report summary
    passed = sum(1 for s in stats if s["status"] == "PASS")
    total_bytes = sum(s["bytes"] for s in stats)
    total_mermaid = sum(s["mermaid"] for s in stats)
    print(f"VALIDATION: {passed}/{len(LEDGER['items'])} PASS (checked={len(stats)}), errors={len(errors)}, warnings={len(warnings)}")
    print(f"TOTAL_BYTES: {total_bytes:,} B | TOTAL_MERMAID: {total_mermaid} | EXTERNAL_URLS: {len(ext_links_out)} | GAPS: {sum(len(v) for v in gaps_by_book.values())}")
    if errors:
        print("\nERRORS:")
        for e in errors[:50]:
            print(" ", e)
        if len(errors) > 50:
            print(f"  ... +{len(errors) - 50} more")
    if warnings:
        print("\nWARNINGS:")
        for w in warnings[:30]:
            print(" ", w)
        if len(warnings) > 30:
            print(f"  ... +{len(warnings) - 30} more")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
