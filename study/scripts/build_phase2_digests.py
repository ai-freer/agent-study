#!/usr/bin/env python3
"""Phase 2 Step 1: Build chronological vendor evidence packets from all 68 Pass-1 dossiers."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
STUDY = ROOT / "study"
DATA = STUDY / "data"
EXTRACTS = STUDY / "extracts"
EXTRACTS.mkdir(parents=True, exist_ok=True)

LEDGER = json.loads((DATA / "corpus-ledger.json").read_text(encoding="utf-8"))
FINDINGS = {r["id"]: r for r in json.loads((DATA / "pass1-findings.json").read_text(encoding="utf-8"))}

VENDOR_KEYS = [
    ("anthropic", "Anthropic"),
    ("openai", "OpenAI"),
    ("google-cloud", "Google Cloud"),
    ("deepseek", "DeepSeek"),
    ("minimax", "MiniMax"),
]


def split_sections(text: str):
    """Split markdown into YAML frontmatter and top-level ## / ### section dict."""
    fm = ""
    body = text
    if text.startswith("---\n"):
        parts = text.split("\n---\n", 1)
        if len(parts) == 2:
            fm, body = parts[0], parts[1]
    sections = {}
    current = "_preamble"
    buf = []
    for line in body.splitlines():
        m = re.match(r"^(#{2,3})\s+(.+)$", line)
        if m:
            sections[current] = "\n".join(buf).strip()
            current = f"{m.group(1)} {m.group(2).strip()}"
            buf = []
        else:
            buf.append(line)
    sections[current] = "\n".join(buf).strip()
    return fm, sections


def find_section(sections: dict, prefix: str) -> str:
    for k, v in sections.items():
        if k.startswith(prefix):
            return v
    return ""


def summarize_sec2(sec2_text: str, max_chars: int = 1600) -> str:
    """Keep subsection headings and non-mermaid summary paragraphs up to max_chars."""
    lines = []
    in_mermaid = False
    for line in sec2_text.splitlines():
        if line.strip().startswith("```mermaid"):
            in_mermaid = True
            lines.append("_[Mermaid diagram omitted in packet — see full dossier]_")
            continue
        if in_mermaid:
            if line.strip().startswith("```"):
                in_mermaid = False
            continue
        if line.strip():
            lines.append(line)
    out = "\n".join(lines)
    if len(out) > max_chars:
        # Keep lines prioritized: headings + table/bullet start + truncation note
        kept = []
        total = 0
        for ln in lines:
            if total + len(ln) + 1 > max_chars:
                kept.append("..._[truncated — read full Pass-1 dossier for complete details]_")
                break
            kept.append(ln)
            total += len(ln) + 1
        return "\n".join(kept)
    return out


def extract_bullets_or_trim(txt: str, max_chars: int = 900) -> str:
    txt = txt.strip()
    if len(txt) <= max_chars:
        return txt
    lines = txt.splitlines()
    kept = []
    total = 0
    for ln in lines:
        if total + len(ln) + 1 > max_chars:
            kept.append("..._[trimmed — see full dossier]_")
            break
        kept.append(ln)
        total += len(ln) + 1
    return "\n".join(kept)


def check_corrected_date(fm: str, meta_card: str, fallback: str) -> str:
    """Check if Pass-1 dossier recorded a corrected/arXiv date in its metadata card."""
    m = re.search(r"arXiv[:\s]*(\d{4}\.\d+[^\s\|）\)]*)", meta_card)
    note = f" (arXiv: {m.group(1)})" if m else ""
    m2 = re.search(r"(202[4-6]-\d{2}-\d{2})", meta_card)
    fm_dt = ""
    m_fm = re.search(r'published_at:\s*"?([^"\n]+)"?', fm)
    if m_fm:
        fm_dt = m_fm.group(1).strip()
    return f"{fm_dt or fallback}{note}"


def main():
    for vkey, vname in VENDOR_KEYS:
        items = [x for x in LEDGER["items"] if x["vendor"] == vname]
        items.sort(key=lambda r: (r.get("published_at") or "9999", r["id"]))

        lines = [
            f"# Phase 2 厂商证据包：{vname}（共 {len(items)} 项，按时间升序）",
            "",
            "> 本文件由 `build_phase2_digests.py` 从全部 Pass-1 单篇精读自动汇聚，供 Phase 2 厂商纵深报告编写时按时间轴完整通读。",
            "> 深度机制、完整状态机、代码契约与 Mermaid 原图请回查对应 `study/articles/...` 单篇精读。",
            "",
            "## 目录（时间轴顺序）",
            "",
        ]
        for x in items:
            frec = FINDINGS.get(x["id"], {})
            doms = ", ".join(frec.get("domains", []))
            lines.append(
                f"- `{x['id']}` · **{x['published_at']}** · {x['era'][:2]} · {x['title_zh']}（{x['kind']}）· 域: {doms or '—'}"
            )
        lines.append("")

        for x in items:
            aid = x["id"]
            dpath = ROOT / x["output_path"]
            text = dpath.read_text(encoding="utf-8")
            fm, secs = split_sections(text)
            frec = FINDINGS.get(aid, {})

            meta_card = find_section(secs, "## 来源与元信息卡")
            dt_display = check_corrected_date(fm, meta_card, x["published_at"])
            sec1 = find_section(secs, "## 1.")
            sec2 = find_section(secs, "## 2.")
            sec31 = find_section(secs, "### 3.1")
            sec4 = find_section(secs, "## 4.")
            sec5 = find_section(secs, "## 5.")
            sec6 = find_section(secs, "## 6.")
            sec71 = find_section(secs, "### 7.1")
            sec72 = find_section(secs, "### 7.2")
            sec9 = find_section(secs, "## 9.")

            lines.extend([
                "---",
                "",
                f"## {aid} · {x['title_zh']}",
                "",
                f"- **英文原题**：{x['title_en']}",
                f"- **日期与代际**：{dt_display} ｜ `{x['era']}` ｜ 类型：`{x['kind']}`",
                f"- **架构域**：{', '.join(frec.get('domains', []))}",
                f"- **官方外链**：{x['official_url']}",
                f"- **原文路径**：`{x['raw_path']}` ｜ **Pass-1 精读**：`{x['output_path']}`（{dpath.stat().st_size:,} B）",
                "",
                "### 核心摘要（## 1）",
                extract_bullets_or_trim(sec1, 1400),
                "",
                "### 架构与机制概要（## 2 摘要）",
                summarize_sec2(sec2, 1600),
                "",
                "### 实验与量化指标表（### 3.1 原文保留）",
                sec31 or "_（无）_",
                "",
                "### 产品与 UX 提炼（## 4 摘要）",
                extract_bullets_or_trim(sec4, 700),
                "",
                "### 工程与生产提炼（## 5 摘要）",
                extract_bullets_or_trim(sec5, 800),
                "",
                "### 局限与未决问题（## 6 摘要）",
                extract_bullets_or_trim(sec6, 700),
                "",
                "### 现行三书覆盖核查（### 7.1 原文保留）",
                extract_bullets_or_trim(sec71, 1200),
                "",
                "### 现行三书遗漏 / 写浅 / 偏差（### 7.2 原文保留）",
                sec72 or "_（无）_",
                "",
                "### Pass-2 待跨篇复核问题（## 9 原文保留）",
                sec9 or "_（无）_",
                "",
            ])

        out = EXTRACTS / f"vendor-packet-{vkey}.md"
        content = "\n".join(lines) + "\n"
        out.write_text(content, encoding="utf-8")
        print(f"WROTE {out.relative_to(ROOT)}: {len(items)} items, {len(content.encode('utf-8')):,} B, {content.count(chr(10))+1} lines")


if __name__ == "__main__":
    main()
