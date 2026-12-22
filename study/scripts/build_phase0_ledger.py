#!/usr/bin/env python3
"""Phase 0: Build master corpus ledger (68 items), PDF page-marked extracts, and DSH handbook TOC."""
import json
import os
import re
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import unquote

import fitz  # PyMuPDF

PROJ = Path(__file__).resolve().parent.parent.parent
STUDY = PROJ / "study"
DATA_DIR = STUDY / "data"
EXTRACTS_DIR = STUDY / "extracts"
ARTICLES_DIR = STUDY / "articles"

for d in [
    DATA_DIR,
    EXTRACTS_DIR,
    ARTICLES_DIR / "anthropic",
    ARTICLES_DIR / "openai",
    ARTICLES_DIR / "google-cloud",
    ARTICLES_DIR / "deepseek",
    ARTICLES_DIR / "supplements",
    STUDY / "vendors",
    STUDY / "synthesis",
]:
    d.mkdir(parents=True, exist_ok=True)

VENDOR_DIR_MAP = {
    "Anthropic": "anthropic",
    "OpenAI": "openai",
    "Google Cloud": "google-cloud",
    "DeepSeek": "deepseek",
    "MiniMax": "supplements",
}

PDF_EXTRACTS = {
    "DS-14": ("raw/deepseek/papers/ds-14-v3.2.pdf", "study/extracts/ds-14-v3.2.txt"),
    "DS-15": ("raw/deepseek/papers/ds-15-v4.pdf", "study/extracts/ds-15-v4.txt"),
    "DS-16": ("raw/deepseek/papers/ds-16-cordis.pdf", "study/extracts/ds-16-cordis.txt"),
    "DS-17": ("raw/deepseek/papers/ds-17-v4.1-flash.pdf", "study/extracts/ds-17-v4.1-flash.txt"),
    "DS-18": ("raw/deepseek/papers/ds-18-dsec.pdf", "study/extracts/ds-18-dsec.txt"),
    "MiniMax-01": (
        "raw/supplements/minimax-code-technical-report-2026/MiniMax_Code_Technical_Report_ZH.pdf",
        "study/extracts/minimax-code-zh.txt",
    ),
}

# Fallback slugs & dates for DeepSeek items whose markdown lacks YAML dates
DS_META_OVERRIDE = {
    "DS-01": ("dsh-everything-is-plugin", "article", "2026-08-13", "DeepSeek Harness developer preview: Everything is a plugin"),
    "DS-02": ("super-agent-architecture", "article", "2026-10-31", "Super-agent design exploration"),
    "DS-03": ("dsh-plugin-community", "article", "2026-11-05", "Growing DSH with the plugin community"),
    "DS-04": ("deepseek-v4.1-flash-1214", "release", "2026-12-14", "DeepSeek V4.1 Flash update (2026-12-14)"),
    "DS-05": ("proto-000-philosophy", "prototype-spec", "2026-10-31", "000 Philosophy"),
    "DS-06": ("proto-001-domain", "prototype-spec", "2026-10-31", "001 Domain model"),
    "DS-07": ("proto-002-authorization", "prototype-spec", "2026-10-31", "002 Authorization"),
    "DS-08": ("proto-003-execution", "prototype-spec", "2026-10-31", "003 Execution"),
    "DS-09": ("proto-004-prompts", "prototype-spec", "2026-10-31", "004 Prompts"),
    "DS-10": ("proto-005-panel", "prototype-spec", "2026-10-31", "005 Supervision panel"),
    "DS-11": ("proto-006-deployment", "prototype-spec", "2026-10-31", "006 Deployment & isolation"),
    "DS-12": ("proto-007-architecture", "prototype-spec", "2026-10-31", "007 Architecture & delivery"),
    "DS-13": ("proto-008-cookbook", "prototype-spec", "2026-10-31", "008 Source integration cookbook"),
    "DS-14": ("paper-deepseek-v3.2", "paper", "2025-12-01", "DeepSeek-V3.2: Pushing the Frontier of Open Large Language Models"),
    "DS-15": ("paper-deepseek-v4", "paper", "2026-04-27", "DeepSeek-V4: Towards Highly Efficient Million-Token Context Intelligence"),
    "DS-16": ("paper-cordis", "paper", "2026-08-13", "Cordis: A Programming Paradigm for Spatiotemporal Composability"),
    "DS-17": ("paper-deepseek-v4.1-flash", "paper", "2026-11-18", "DeepSeek-V4.1-Flash: Pushing the Limits of KV Cache Compression"),
    "DS-18": ("paper-dsec", "paper", "2026-10-15", "DeepSeek Elastic Compute (DSec)"),
    "DS-19": ("dsh-architecture-handbook", "handbook", "2026-12-20", "DeepSeek Harness (DSH) Chinese Architecture Handbook"),
}


def classify_era(date_str: str) -> str:
    if not date_str:
        return "E4 (2026.08–2026.12)"
    m = re.search(r"(202[4-6])[-/](\d{2})", date_str)
    if not m:
        return "E3 (2026.02–2026.06)" if date_str.startswith("2026") else "E1 (2024.09–2025.06)"
    ym = f"{m.group(1)}-{m.group(2)}"
    if ym <= "2025-07":
        return "E1 (2024.09–2025.06)"
    if ym <= "2026-01":
        return "E2 (2025.09–2026.01)"
    if ym <= "2026-07":
        return "E3 (2026.02–2026.06)"
    return "E4 (2026.08–2026.12)"


def make_slug(raw_path: str, item_id: str) -> str:
    if item_id in DS_META_OVERRIDE:
        return DS_META_OVERRIDE[item_id][0]
    if item_id == "MiniMax-01":
        return "minimax-code-harness-efficiency"
    stem = Path(raw_path).stem
    stem = re.sub(r"^(?:anth|oai|goog)-?\d+-", "", stem, flags=re.I)
    stem = re.sub(r"^\d+-", "", stem)
    stem = re.sub(r"[^a-zA-Z0-9._-]+", "-", stem).strip("-").lower()
    return stem or item_id.lower()


def parse_frontmatter(text: str) -> dict:
    meta = {}
    if text.startswith("---\n"):
        parts = text.split("\n---\n", 1)
        if len(parts) == 2:
            for line in parts[0].splitlines()[1:]:
                if ":" in line:
                    k, v = line.split(":", 1)
                    meta[k.strip()] = v.strip().strip('"').strip("'")
    return meta


def parse_core_index() -> dict:
    """Parse docs/00-核心资料索引.md for title_zh, title_en, one-liner, and book section refs."""
    idx_path = PROJ / "docs/00-核心资料索引.md"
    info = {}
    for line in idx_path.read_text(encoding="utf-8").splitlines():
        if not line.startswith("|"):
            continue
        cols = [c.strip() for c in line.strip("|").split("|")]
        if len(cols) < 6:
            continue
        col0 = cols[0]
        m_id = re.search(r"(Anth-\d{2}|OAI-\d{2}|Goog-\d{2}|DS-\d{2})", col0)
        if not m_id:
            continue
        aid = m_id.group(1)
        m_en = re.search(r'<abbr title="([^"]+)">', col0)
        title_en = m_en.group(1).replace("&#x27;", "'") if m_en else ""
        m_zh = re.search(r"\[([^\]]+)\]\(", cols[1])
        title_zh = m_zh.group(1) if m_zh else cols[1]
        info[aid] = {
            "title_zh": title_zh,
            "title_en": title_en,
            "one_liner": cols[2],
            "book_links": {
                "01-全景全书": re.findall(r"\[([^\]]+)\]\(([^)]+)\)", cols[3]),
                "02-产品精要": re.findall(r"\[([^\]]+)\]\(([^)]+)\)", cols[4]),
                "03-工程精要": re.findall(r"\[([^\]]+)\]\(([^)]+)\)", cols[5]),
            },
        }
    return info


def find_id_line_hits(book_rel: str, item_id: str) -> list:
    """Return exact line numbers (capped to 25) where item_id appears in a book."""
    text = (PROJ / book_rel).read_text(encoding="utf-8")
    lines = text.splitlines()
    patterns = [item_id]
    # Also match shorthand like Anth-01 / 01? Only exact IDs + common Chinese patterns for MiniMax
    if item_id == "MiniMax-01":
        patterns = ["MiniMax"]
    elif item_id.startswith("Anth-"):
        num = item_id.split("-")[1]
        patterns = [rf"\bAnth-{num}\b", rf"Anthropic（[^）]*\b{num}\b"]
    elif item_id.startswith("OAI-"):
        num = item_id.split("-")[1]
        patterns = [rf"\bOAI-{num}\b"]
    elif item_id.startswith("Goog-"):
        num = item_id.split("-")[1]
        patterns = [rf"\bGoog-{num}\b"]
    elif item_id.startswith("DS-"):
        num = item_id.split("-")[1]
        patterns = [rf"\bDS-{num}\b"]
    regex = re.compile("|".join(patterns))
    hits = []
    for i, line in enumerate(lines, 1):
        if regex.search(line):
            hits.append(i)
            if len(hits) >= 25:
                break
    return hits


def extract_urls(text: str) -> list:
    urls = re.findall(r"https?://[^\s\)\]>\"'`]+", text)
    cleaned = []
    seen = set()
    for u in urls:
        u = u.rstrip(".,;:!?*_")
        if any(skip in u for skip in ["assets.claude.com", "mmbiz.qpic.cn", "images.openai.com", "fonts.googleapis.com"]):
            continue
        if u not in seen:
            seen.add(u)
            cleaned.append(u)
    return cleaned


def extract_pdf(pdf_rel: str, out_rel: str) -> dict:
    pdf_path = PROJ / pdf_rel
    out_path = PROJ / out_rel
    doc = fitz.open(pdf_path)
    meta = doc.metadata or {}
    chunks = []
    total_chars = 0
    for i, page in enumerate(doc, 1):
        txt = page.get_text("text")
        total_chars += len(txt)
        chunks.append(f"\n=== PAGE {i} / {len(doc)} ===\n{txt.strip()}\n")
    full = f"# PDF Extract: {pdf_path.name}\n# Pages: {len(doc)}\n# Metadata: {json.dumps(meta, ensure_ascii=False)}\n" + "\n".join(chunks)
    out_path.write_text(full, encoding="utf-8")
    return {
        "extract_path": out_rel,
        "pages": len(doc),
        "chars": total_chars,
        "lines": full.count("\n") + 1,
        "pdf_creation_date": meta.get("creationDate", ""),
        "pdf_title": meta.get("title", ""),
    }


def resolve_pdf_date(extract_path: str, fallback: str) -> tuple:
    txt = (PROJ / extract_path).read_text(encoding="utf-8", errors="ignore")[:8000]
    m = re.search(r"arXiv:(\d{4}\.\d+)", txt)
    arxiv_note = f"arXiv:{m.group(1)}" if m else ""
    m_date = re.search(r"(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(202[4-6])", txt)
    if m_date:
        months = {
            "January": "01", "February": "02", "March": "03", "April": "04",
            "May": "05", "June": "06", "July": "07", "August": "08",
            "September": "09", "October": "10", "November": "11", "December": "12",
        }
        return f"{m_date.group(3)}-{months[m_date.group(1)]}-{int(m_date.group(2)):02d}", arxiv_note
    return fallback, arxiv_note


def build_dsh_toc() -> dict:
    hb_root = PROJ / "raw/deepseek/handbook/docs"
    files = sorted(hb_root.rglob("*.md"))
    by_dir = defaultdict(list)
    for f in files:
        rel = f.relative_to(hb_root).as_posix()
        top = rel.split("/")[0] if "/" in rel else "(root)"
        text = f.read_text(encoding="utf-8", errors="ignore")
        headings = [ln.strip() for ln in text.splitlines() if re.match(r"^#{1,2}\s+", ln)][:6]
        by_dir[top].append((rel, f.stat().st_size, headings))
    lines = [
        "# DS-19 · DeepSeek Harness (DSH) 中文手册全量目录索引",
        "",
        f"> 总计 **{len(files)} 个 Markdown 文件**，总字节数 **{sum(f.stat().st_size for f in files):,} B**。",
        "> 原始根目录：`raw/deepseek/handbook/docs/`",
        "",
    ]
    for group in sorted(by_dir.keys()):
        items = by_dir[group]
        lines.append(f"## {group}（{len(items)} 篇，{sum(x[1] for x in items):,} B）")
        lines.append("")
        lines.append("| 相对路径 | 大小 | 主要标题 (H1/H2) |")
        lines.append("|---|---:|---|")
        for rel, sz, hs in items:
            hstr = " · ".join(h.lstrip("#").strip().replace("|", "\\|") for h in hs[:4])
            lines.append(f"| `{rel}` | {sz:,} B | {hstr} |")
        lines.append("")
    out_path = EXTRACTS_DIR / "ds-19-handbook-toc.md"
    out_path.write_text("\n".join(lines), encoding="utf-8")
    return {"toc_path": "study/extracts/ds-19-handbook-toc.md", "file_count": len(files)}


def find_local_assets(item_id: str, raw_path: str, anth_assets_map: dict) -> list:
    if item_id.startswith("Anth-"):
        return sorted(anth_assets_map.get(item_id, []))
    if item_id in ("DS-01", "DS-02", "DS-03", "DS-04"):
        asset_dir = (PROJ / raw_path).parent / "assets"
        if asset_dir.is_dir():
            return sorted(p.relative_to(PROJ).as_posix() for p in asset_dir.iterdir() if p.is_file())
    if item_id == "DS-19":
        return ["raw/deepseek/handbook/manifest.json"]
    return []


def infer_kind(item_id: str, url: str) -> str:
    if item_id in DS_META_OVERRIDE:
        return DS_META_OVERRIDE[item_id][1]
    if item_id == "MiniMax-01":
        return "technical-report"
    if "/guides/" in url or "/docs/" in url or "/architecture/" in url:
        return "guide"
    return "engineering"


def main():
    m67 = json.loads((PROJ / "raw/MANIFEST_67.json").read_text(encoding="utf-8"))
    anth20 = json.loads((PROJ / "raw/anthropic/manifest-01-20.json").read_text(encoding="utf-8"))
    cal28 = json.loads((PROJ / "raw/manifest-calibration-28.json").read_text(encoding="utf-8"))
    ds_manifest = json.loads((PROJ / "raw/deepseek/manifest.json").read_text(encoding="utf-8"))
    supp_manifest = json.loads((PROJ / "raw/supplements/manifest.json").read_text(encoding="utf-8"))

    anth_assets_map = {}
    for e in anth20["articles"]:
        num = e["file"][:2]
        aid = f"Anth-{num}"
        anth_assets_map[aid] = ["raw/anthropic/" + a["path"] for a in e.get("assets", [])]

    cal_map = {e["url"]: e for e in cal28["articles"]}
    ds_map = {e["id"]: e for e in ds_manifest["sources"]}
    index_info = parse_core_index()

    print("Extracting 6 PDFs...")
    extract_stats = {}
    for aid, (pdf_rel, out_rel) in PDF_EXTRACTS.items():
        st = extract_pdf(pdf_rel, out_rel)
        extract_stats[aid] = st
        print(f"  {aid}: {st['pages']} pages, {st['chars']:,} chars -> {out_rel}")

    dsh_toc = build_dsh_toc()
    print(f"Built DSH TOC: {dsh_toc['file_count']} files -> {dsh_toc['toc_path']}")

    items = []
    for a in m67["articles"]:
        aid = a["id"]
        vendor = a["vendor"]
        raw_path = a["project_path"]
        url = a["url"]
        idx = index_info.get(aid, {})
        slug = make_slug(raw_path, aid)
        out_path = f"study/articles/{VENDOR_DIR_MAP[vendor]}/{aid}-{slug}.md"

        fm = {}
        ext_urls = []
        raw_file = PROJ / raw_path
        if raw_file.suffix == ".md":
            txt = raw_file.read_text(encoding="utf-8", errors="ignore")
            fm = parse_frontmatter(txt)
            ext_urls = extract_urls(txt)

        # Resolve date
        pub_date = ""
        date_note = ""
        if url in cal_map and cal_map[url].get("published_at"):
            pub_date = cal_map[url]["published_at"]
        elif fm.get("published_at"):
            pub_date = fm["published_at"]
        elif fm.get("date"):
            pub_date = fm["date"]
        elif aid in ds_map and ds_map[aid].get("published_at"):
            pub_date = ds_map[aid]["published_at"][:10]
        elif aid in extract_stats:
            pub_date, arxiv_note = resolve_pdf_date(extract_stats[aid]["extract_path"], DS_META_OVERRIDE[aid][2])
            date_note = arxiv_note or "PDF 元数据/清单估算日期"
        elif aid in DS_META_OVERRIDE:
            pub_date = DS_META_OVERRIDE[aid][2]
            if aid.startswith("DS-05") or aid.startswith("DS-06") or aid.startswith("DS-07") or aid.startswith("DS-08") or aid.startswith("DS-09") or aid in ("DS-10", "DS-11", "DS-12", "DS-13"):
                date_note = f"原型仓库快照 commit 8c32a9dc，对应 DS-02 发布期"
            elif aid == "DS-19":
                date_note = "手册归档日期 2026-12-20（多版本持续演进）"
        if not pub_date and raw_file.suffix == ".md":
            m_dt = re.search(r"(202[4-6]-\d{2}-\d{2})", raw_file.read_text(encoding="utf-8", errors="ignore")[:2500])
            if m_dt:
                pub_date = m_dt.group(1)
        if pub_date == "2026":
            if aid == "OAI-14":
                pub_date = "2026-09-10"
                date_note = "随 Agents API 文档页发布（文档未单列日，对齐 OAI-12 发布期）"
            elif aid == "Goog-02":
                pub_date = "2026-03-01"
                date_note = "文档页未标精确日期（按 2026 Q1 概念指南归档）"

        title_en = idx.get("title_en") or (cal_map.get(url, {}).get("title")) or fm.get("title") or (DS_META_OVERRIDE.get(aid, (None, None, None, ""))[3])
        title_zh = idx.get("title_zh") or a.get("title") or title_en

        local_assets = find_local_assets(aid, raw_path, anth_assets_map)
        if aid == "DS-19":
            extra_read_paths = [dsh_toc["toc_path"]]
        elif aid in extract_stats:
            extra_read_paths = [extract_stats[aid]["extract_path"]]
        else:
            extra_read_paths = []

        # Book line hits
        book_hits = {
            "01-全景全书": find_id_line_hits("docs/01-全景全书.md", aid),
            "02-产品精要": find_id_line_hits("docs/02-产品精要.md", aid),
            "03-工程精要": find_id_line_hits("docs/03-工程精要.md", aid),
        }

        items.append({
            "id": aid,
            "vendor": vendor,
            "slug": slug,
            "output_path": out_path,
            "title_zh": title_zh,
            "title_en": title_en,
            "one_liner_existing": idx.get("one_liner", ""),
            "published_at": pub_date,
            "date_note": date_note,
            "era": classify_era(pub_date),
            "kind": infer_kind(aid, url),
            "official_url": url,
            "raw_path": raw_path,
            "extract_paths": extra_read_paths,
            "bytes": a.get("bytes", raw_file.stat().st_size),
            "words": a.get("words"),
            "pdf_pages": extract_stats[aid]["pages"] if aid in extract_stats else None,
            "local_assets": local_assets,
            "existing_book_refs": {
                "index_links": idx.get("book_links", {}),
                "line_hits": book_hits,
            },
            "external_urls_count": len(ext_urls),
            "external_urls_sample": ext_urls[:40],
        })

    # Add #68 MiniMax-01
    mm = supp_manifest["reports"][0]
    mm_raw = f"raw/supplements/{mm['file']}"
    mm_ext = extract_stats["MiniMax-01"]
    items.append({
        "id": "MiniMax-01",
        "vendor": "MiniMax",
        "slug": make_slug(mm_raw, "MiniMax-01"),
        "output_path": "study/articles/supplements/MiniMax-01-minimax-code-harness-efficiency.md",
        "title_zh": "MiniMax Code：面向 Agent 效率的 Harness 工程",
        "title_en": "MiniMax Code: Harness Engineering for Agent Efficiency",
        "one_liner_existing": "交付质量达标后，再看每项任务花了多少 Token、占用了多少用户注意力、成果能否复用。",
        "published_at": mm.get("preprint_v1_at", "2026-12-08"),
        "date_note": f"英文预印本 v1: {mm.get('preprint_v1_at')}；中文 PDF 收录: {mm.get('captured_at')}；既有深度解读: docs/专题/MiniMax-效率研究.md",
        "era": classify_era(mm.get("preprint_v1_at", "2026-12-08")),
        "kind": "technical-report",
        "official_url": mm["source_url"],
        "raw_path": mm_raw,
        "extract_paths": [mm_ext["extract_path"], "docs/专题/MiniMax-效率研究.md"],
        "bytes": mm["bytes"],
        "words": None,
        "pdf_pages": mm_ext["pages"],
        "local_assets": ["docs/专题/MiniMax-效率研究.md"],
        "existing_book_refs": {
            "index_links": {
                "01-全景全书": [["1.4", "#sec-1-4"], ["2.4", "#sec-2-4"], ["3.3", "#sec-3-3"], ["4.3", "#sec-4-3"], ["5.3", "#sec-5-3"], ["5.5", "#sec-5-5"], ["6.3", "#sec-6-3"], ["8.4", "#sec-8-4"], ["10.1", "#sec-10-1"]],
                "02-产品精要": [["2.3", "#sec-2-3"], ["3.4", "#sec-3-4"], ["4.1", "#sec-4-1"], ["4.2", "#sec-4-2"], ["4.4", "#sec-4-4"], ["7.2", "#sec-7-2"], ["9.1", "#sec-9-1"], ["10.4", "#sec-10-4"], ["11.1", "#sec-11-1"]],
                "03-工程精要": [["1.5", "#sec-1-5"], ["2.2", "#sec-2-2"], ["2.4", "#sec-2-4"], ["3.2", "#sec-3-2"], ["3.3", "#sec-3-3"], ["4.2", "#sec-4-2"], ["5.2", "#sec-5-2"], ["7.2", "#sec-7-2"], ["7.3", "#sec-7-3"]],
            },
            "line_hits": {
                "01-全景全书": find_id_line_hits("docs/01-全景全书.md", "MiniMax-01"),
                "02-产品精要": find_id_line_hits("docs/02-产品精要.md", "MiniMax-01"),
                "03-工程精要": find_id_line_hits("docs/03-工程精要.md", "MiniMax-01"),
            },
        },
        "external_urls_count": 2,
        "external_urls_sample": [mm["source_url"], mm["english_preprint"]],
    })

    # Write corpus-ledger.json
    ledger = {
        "schema_version": "1.0",
        "generated_at": "2026-12-21",
        "total_items": len(items),
        "by_vendor": dict(Counter(x["vendor"] for x in items)),
        "by_era": dict(sorted(Counter(x["era"] for x in items).items())),
        "by_kind": dict(Counter(x["kind"] for x in items)),
        "pdf_extracts": extract_stats,
        "dsh_handbook_toc": dsh_toc,
        "items": items,
    }
    (DATA_DIR / "corpus-ledger.json").write_text(
        json.dumps(ledger, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # Render study/00-语料与演进总账.md
    md = [
        "# Agent Study 语料与演进总账（68 篇统一基线）",
        "",
        "[总计划与 PDCA 演进](./00-总计划与PDCA演进.md) · [单篇精读规范](./00-单篇精读规范.md) · [现行核心索引](../docs/00-核心资料索引.md)",
        "",
        f"> 生成日期：2026-12-21 ｜ 总计 **{len(items)} 项**（四家核心 67 项 + MiniMax 补充报告 1 项）｜ 含 6 份 PDF 分页抽取文本 + DSH 133 文件手册目录索引。",
        "",
        "## 1. 语料分布总览",
        "",
        "### 1.1 按厂商分布",
        "",
        "| 厂商 | 篇数 | 主要资料形态 |",
        "|---|---:|---|",
    ]
    vendor_desc = {
        "Anthropic": "官方工程博客与研究长文（含 104 张本地配图）",
        "OpenAI": "Codex / Responses API / Agents API / Symphony / 安全复盘",
        "Google Cloud": "架构指南、数据语义层、Agent Compute Engine、I/O '26",
        "DeepSeek": "4 篇文章 + 9 篇原型规范 + 5 篇 PDF 论文 + 1 套 DSH 手册（133 子文档）",
        "MiniMax": "51 页中文效率研究技术报告 + 既有深度解读",
    }
    for v in ["Anthropic", "OpenAI", "Google Cloud", "DeepSeek", "MiniMax"]:
        md.append(f"| {v} | {ledger['by_vendor'].get(v, 0)} | {vendor_desc[v]} |")

    md += [
        "",
        "### 1.2 按时间代际分布",
        "",
        "| 代际 | 区间定位 | 篇数 |",
        "|---|---|---:|",
    ]
    era_desc = {
        "E1 (2024.09–2025.06)": "奠基与多 Agent 探索期",
        "E2 (2025.09–2026.01)": "上下文、工具、Skills 与评测工业化期",
        "E3 (2026.02–2026.06)": "Harness 工程、托管解耦与安全加固期",
        "E4 (2026.08–2026.12)": "Unhobbling 减法校准、单主循环回归、Super-agent 与效率经济学期",
    }
    for e, c in sorted(ledger["by_era"].items()):
        md.append(f"| `{e}` | {era_desc.get(e, '')} | {c} |")

    md += [
        "",
        "### 1.3 PDF 抽取与手册目录产物",
        "",
        "| 编号 | 页数/文件数 | 抽取文本 / 索引路径 |",
        "|---|---:|---|",
    ]
    for aid, st in extract_stats.items():
        md.append(f"| {aid} | {st['pages']} 页（{st['chars']:,} 字符） | [{Path(st['extract_path']).name}](../{st['extract_path']}) |")
    md.append(f"| DS-19 | {dsh_toc['file_count']} 个 md 文件 | [ds-19-handbook-toc.md](../{dsh_toc['toc_path']}) |")

    md += [
        "",
        "## 2. 跨厂商统一时间线（按发布日期排序，共 68 项）",
        "",
        "| 日期 | 代际 | 编号 | 厂商 | 中文标题 | 类型 | 原文/精读状态 |",
        "|---|---|---|---|---|---|---|",
    ]
    for x in sorted(items, key=lambda r: (r["published_at"] or "9999", r["id"])):
        dt = x["published_at"] + ("*" if x["date_note"] else "")
        md.append(
            f"| {dt} | {x['era'][:2]} | `{x['id']}` | {x['vendor']} | [{x['title_zh']}](../{x['raw_path']}) | {x['kind']} | [待精读](../{x['output_path']}) |"
        )
    md.append("")
    md.append("> 日期带 `*` 表示原始文件未在头部单列精确发布日，已依据仓库快照、PDF 元数据或关联发布日标注；详情见 `study/data/corpus-ledger.json`。")
    md.append("")

    md += ["## 3. 分厂商总索引", ""]
    for v in ["Anthropic", "OpenAI", "Google Cloud", "DeepSeek", "MiniMax"]:
        sub = [x for x in items if x["vendor"] == v]
        md += [
            f"### {v}（{len(sub)} 项）",
            "",
            "| 编号 | 日期 | 中文标题 | 规模 | 现行三书命中行 | 单篇精读路径 | 官方外链 |",
            "|---|---|---|---:|---|---|---|",
        ]
        for x in sub:
            sz_str = f"{x['pdf_pages']}p" if x["pdf_pages"] else f"{x['bytes']//1024}KB"
            hits = x["existing_book_refs"]["line_hits"]
            hit_str = f"全{len(hits['01-全景全书'])}/产{len(hits['02-产品精要'])}/工{len(hits['03-工程精要'])}"
            md.append(
                f"| `{x['id']}` | {x['published_at']} | [{x['title_zh']}](../{x['raw_path']}) | {sz_str} | {hit_str} | [精读](../{x['output_path']}) | [↗]({x['official_url']}) |"
            )
        md.append("")

    (STUDY / "00-语料与演进总账.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print(f"DONE: {len(items)} items -> study/data/corpus-ledger.json & study/00-语料与演进总账.md")
    print("By vendor:", ledger["by_vendor"])
    print("By era:", ledger["by_era"])


if __name__ == "__main__":
    main()
