#!/usr/bin/env python3
"""Phase 4 Final Audit: Validate 68/68 Pass-2 completion, full-tree zero broken links, and exact #sec anchor validity."""
import json
import re
import sys
from pathlib import Path
from urllib.parse import unquote

PROJ = Path(__file__).resolve().parent.parent.parent
STUDY = PROJ / "study"
DATA = STUDY / "data"

LEDGER = json.loads((DATA / "corpus-ledger.json").read_text(encoding="utf-8"))

REQUIRED_P1 = ["## 来源与元信息卡", "## 1.", "## 2.", "## 3.", "### 3.1", "### 3.2", "### 3.3", "## 4.", "## 5.", "## 6.", "## 7.", "### 7.1", "### 7.2", "## 8."]
REQUIRED_P2 = ["## 9. 2026-12 终局回望校准", "### 9.1", "### 9.2", "### 9.3", "### 9.4"]


def get_book_anchors():
    out = {}
    for rel in ["docs/01-全景全书.md", "docs/02-产品精要.md", "docs/03-工程精要.md"]:
        p = (PROJ / rel).resolve()
        out[p] = set(re.findall(r'<a id="(sec-[^"]+)"', p.read_text(encoding="utf-8")))
    return out


def check_links_and_anchors(doc_path: Path, text: str, book_anchors: dict):
    broken = []
    bad_anchors = []
    for m in re.finditer(r"\]\(([^)#]+)(#[^)]*)?\)", text):
        href = m.group(1).strip()
        frag = (m.group(2) or "").lstrip("#").split()[0].strip() if m.group(2) else ""
        if href.startswith(("http://", "https://", "mailto:", "file://")):
            continue
        if href.startswith("<") and href.endswith(">"):
            href = href[1:-1]
        if not href:
            continue
        target = (doc_path.parent / unquote(href)).resolve()
        if not target.exists():
            broken.append(href)
        elif frag.startswith("sec-") and target in book_anchors:
            if frag not in book_anchors[target]:
                bad_anchors.append(f"{href}#{frag}")
    return broken, bad_anchors


def main():
    book_anchors = get_book_anchors()
    errors = []
    warnings = []
    p2_complete = 0
    total_bytes = 0

    # Merge pass2 findings
    merged = {}
    for p in sorted(DATA.glob("pass2-findings-*.json")):
        for r in json.loads(p.read_text(encoding="utf-8")):
            merged[r["id"]] = r
    merged_list = sorted(merged.values(), key=lambda x: x["id"])
    (DATA / "pass2-findings.json").write_text(
        json.dumps(merged_list, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # Check all 68 dossiers
    for it in LEDGER["items"]:
        aid = it["id"]
        p = PROJ / it["output_path"]
        raw = p.read_bytes()
        txt = raw.decode("utf-8", errors="replace")
        total_bytes += len(raw)

        item_errs = []
        fm = txt.split("\n---\n", 1)[0] if txt.startswith("---\n") else ""
        if 'status: "pass2-complete"' not in fm and "status: pass2-complete" not in fm:
            item_errs.append("STATUS_NOT_PASS2_COMPLETE")
        if 'pass2_calibrated_at: "2026-12-21"' not in fm and "pass2_calibrated_at: 2026-12-21" not in fm:
            item_errs.append("MISSING_PASS2_DATE")
        miss1 = [h for h in REQUIRED_P1 if h not in txt]
        miss2 = [h for h in REQUIRED_P2 if h not in txt]
        if miss1:
            item_errs.append(f"MISSING_P1:{miss1}")
        if miss2:
            item_errs.append(f"MISSING_P2:{miss2}")
        for tok in ["Pass 2 预留", "待 Phase 4", "TODO", "TBD", "待补全"]:
            if (re.search(rf"\b{tok}\b", txt) if tok.isascii() else tok in txt):
                item_errs.append(f"FORBIDDEN_TOKEN:{tok}")
        broken, bad_anc = check_links_and_anchors(p, txt, book_anchors)
        if broken:
            item_errs.append(f"BROKEN_LINKS:{broken[:8]}")
        if bad_anc:
            item_errs.append(f"BAD_ANCHORS:{bad_anc[:8]}")

        if not item_errs:
            p2_complete += 1
        else:
            errors.append((aid, item_errs))

    # Full-tree link check across all other study/*.md (excluding backups & extracts)
    extra_checked = 0
    for md in sorted(STUDY.rglob("*.md")):
        if any(part in ("backups", "extracts", "articles") for part in md.parts):
            continue
        extra_checked += 1
        txt = md.read_text(encoding="utf-8", errors="replace")
        broken, bad_anc = check_links_and_anchors(md, txt, book_anchors)
        if broken:
            errors.append((str(md.relative_to(PROJ)), f"BROKEN_LINKS:{broken[:8]}"))
        if bad_anc:
            errors.append((str(md.relative_to(PROJ)), f"BAD_ANCHORS:{bad_anc[:8]}"))

    print(f"PHASE 4 AUDIT: {p2_complete}/68 PASS2 COMPLETE | extra_docs_checked={extra_checked} | findings={len(merged_list)}/68 | errors={len(errors)} | warnings={len(warnings)}")
    print(f"ALL_68_DOSSIERS_BYTES: {total_bytes:,} B")
    if errors:
        print("\nERRORS:")
        for e in errors[:40]:
            print(" ", e)
        if len(errors) > 40:
            print(f"  ... +{len(errors)-40} more")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
