#!/usr/bin/env python3
"""Build per-book deterministic upgrade packets (headings line map + A/B/C items) for Phase 3 Wiki edits."""
import json
import re
from pathlib import Path

PROJ = Path(__file__).resolve().parent.parent.parent
WIKI = Path("/Users/danielpan/Library/Mobile Documents/iCloud~md~obsidian/Documents/Wiki")
STUDY = PROJ / "study"
DATA = STUDY / "data"
EXTRACTS = STUDY / "extracts"

PHASE2 = json.loads((DATA / "phase2-findings.json").read_text(encoding="utf-8"))

BOOKS = [
    ("book1", "01-全景全书", WIKI / "02-knowledge/syntheses/agent-design-and-engineering-panoramic-treatise-2026.md"),
    ("book2", "02-产品精要", WIKI / "02-knowledge/syntheses/agent-product-and-ux-design-playbook-2026.md"),
    ("book3", "03-工程精要", WIKI / "02-knowledge/syntheses/agent-engineering-and-production-playbook-2026.md"),
]


def match_book(book_field: str, book_key: str) -> bool:
    if book_key == "01-全景全书":
        return "01" in book_field or "全景" in book_field or "全书" in book_field
    if book_key == "02-产品精要":
        return "02" in book_field or "产品" in book_field
    if book_key == "03-工程精要":
        return "03" in book_field or "工程" in book_field
    return False


def main():
    for fname, bname, wpath in BOOKS:
        lines = wpath.read_text(encoding="utf-8").splitlines()
        hmap = []
        for i, ln in enumerate(lines, 1):
            if re.match(r"^#{1,4}\s+", ln):
                hmap.append(f"- L{i}: `{ln.strip()}`")

        a_items = []
        b_items = []
        for rec in PHASE2:
            v = rec["vendor"]
            for e in rec.get("errata_A", []):
                if match_book(e.get("book", ""), bname):
                    a_items.append((v, e))
            for b in rec.get("additions_B", []):
                if match_book(b.get("book", ""), bname):
                    b_items.append((v, b))

        out_lines = [
            f"# {bname} 升级工作单（Phase 3 Wiki 原地叠加）",
            "",
            f"- 权威 Wiki 路径：`{wpath}`",
            f"- 当前总行数：**{len(lines)}** ｜ 总字节：**{wpath.stat().st_size:,} B**",
            f"- 匹配 **A 类纠偏：`{len(a_items)}` 条** ｜ 匹配 **B 类重大补全：`{len(b_items)}` 条**",
            "",
            "## 一、当前标题与行号地图（禁止删除/重编号任何 `##` 或 `###`！）",
            "",
            *hmap,
            "",
            "## 二、必须清零的 A 类事实/归因/口径纠偏（逐条核对修复）",
            "",
        ]
        for idx, (v, e) in enumerate(a_items, 1):
            out_lines.extend([
                f"### A-{idx:02d} · [{v}] `{e['source_id']}` · {e['section']}（原标：{e['book']}）",
                f"- **问题**：{e['issue']}",
                f"- **修订方案**：{e['fix']}",
                "",
            ])
        out_lines.append("## 三、必须补齐的 B 类重大技术块与跨代演进（用 `####` 或表格自然融入对应小节）")
        out_lines.append("")
        for idx, (v, b) in enumerate(b_items, 1):
            out_lines.extend([
                f"### B-{idx:02d} · [{v}] `{b['source_id']}` · {b['section']}（原标：{b['book']}）",
                f"- **主题**：{b['topic']}",
                f"- **补全要点**：{b['detail']}",
                "",
            ])

        out_path = EXTRACTS / f"{fname}-upgrade-packet.md"
        content = "\n".join(out_lines) + "\n"
        out_path.write_text(content, encoding="utf-8")
        print(f"WROTE {out_path.relative_to(PROJ)}: A={len(a_items)}, B={len(b_items)}, {len(content.encode('utf-8')):,} B")


if __name__ == "__main__":
    main()
