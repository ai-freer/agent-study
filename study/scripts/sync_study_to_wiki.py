#!/usr/bin/env python3
"""Idempotent sync: push all 87 substantive study/ Markdown docs into Obsidian Wiki.

Keeps Agent study/docs/ untouched (sync_from_wiki.py --check remains changed 0).
Rewrites cross-tree relative links to valid Wiki targets, normalizes YAML frontmatter
to Wiki/99-agent/SCHEMA.md & AGENTS.md, preserves human annotation safe zones, and
verifies zero broken relative links and zero broken derived_from wikilinks.

Usage:
  python3 study/scripts/sync_study_to_wiki.py
  python3 study/scripts/sync_study_to_wiki.py --check
"""
import hashlib
import json
import os
import re
import sys
from pathlib import Path
from urllib.parse import quote, unquote

PROJ = Path(__file__).resolve().parent.parent.parent
STUDY = PROJ / "study"
WIKI = Path("/Users/danielpan/Library/Mobile Documents/iCloud~md~obsidian/Documents/Wiki")
WIKI_AGENT_STUDY = "02-knowledge/syntheses/agent-study-2026"

MANIFEST_PATH = PROJ / "raw/MANIFEST_67.json"
MANIFEST_67 = json.loads(MANIFEST_PATH.read_text(encoding="utf-8")) if MANIFEST_PATH.exists() else {"articles": []}

# Authoritative mapping for docs/* -> Wiki paths
DOCS_TO_WIKI = {
    "docs/01-全景全书.md": "02-knowledge/syntheses/agent-design-and-engineering-panoramic-treatise-2026.md",
    "docs/02-产品精要.md": "02-knowledge/syntheses/agent-product-and-ux-design-playbook-2026.md",
    "docs/03-工程精要.md": "02-knowledge/syntheses/agent-engineering-and-production-playbook-2026.md",
    "docs/00-核心资料索引.md": "03-index/Agent 设计与工程核心资料池.md",
    "docs/README.md": "03-index/Agent 设计与工程核心资料池.md",
    "docs/专题/Anthropic-工程导读.md": "03-index/Anthropic Agent 工程 26 篇.md",
    "docs/专题/DeepSeek-精读索引.md": "03-index/DeepSeek Agent 精读索引.md",
    "docs/专题/DeepSeek-设计与工程.md": "02-knowledge/syntheses/deepseek-agent-design-and-engineering-2026.md",
    "docs/专题/MiniMax-效率研究.md": "02-knowledge/syntheses/minimax-code-harness-efficiency-study-2026.md",
    "docs/归档/DeepSeek-合并记录.md": "02-knowledge/syntheses/deepseek-agent-integration-2026.md",
    "docs/归档/三家48篇旧索引.md": "03-index/Agent 设计与工程全景体系（三巨头 48 篇）.md",
}

# Build raw/* -> Wiki 01-raw/* exact map from MANIFEST_67.json
RAW_EXACT_TO_WIKI = {
    "raw/anthropic/manifest-01-20.json": "01-raw/web/anthropic-agents-20/manifest.json",
    "raw/manifest-calibration-28.json": "01-raw/web/agent-engineering-calibration-2026/manifest.json",
    "raw/deepseek/manifest.json": "01-raw/web/deepseek-agent-2026/manifest.json",
    "raw/supplements/manifest.json": "01-raw/web/agent-study-supplements/manifest.json",
}
for _a in MANIFEST_67["articles"]:
    RAW_EXACT_TO_WIKI[_a["project_path"]] = _a["wiki_path"]
for _s in MANIFEST_67.get("supplementary_reports", []):
    RAW_EXACT_TO_WIKI[_s["project_path"]] = _s["wiki_path"]


def build_study_to_wiki_map() -> dict:
    """Return exact mapping of all 87 substantive study/ MD files -> Wiki relative paths."""
    m = {
        "study/README.md": "03-index/Agent Study 研究库目录与架构指南.md",
        "study/00-全库终局导航与学习路线图.md": "03-index/Agent Study 全库终局导航与学习路线图.md",
        "study/00-持续演进与维护SOP.md": "03-index/Agent Study 持续演进与维护 SOP.md",
        "study/00-语料与演进总账.md": "03-index/Agent Study 68 篇语料与演进总账.md",
        "study/00-总计划与PDCA演进.md": "03-index/Agent Study 重构总计划与 PDCA 演进日志.md",
        "study/00-单篇精读规范.md": "03-index/Agent Study 单篇精读规范.md",
    }
    for p in sorted((STUDY / "vendors").glob("*.md")):
        rel = p.relative_to(PROJ).as_posix()
        m[rel] = f"{WIKI_AGENT_STUDY}/vendors/{p.name}"
    for p in sorted((STUDY / "synthesis").glob("*.md")):
        rel = p.relative_to(PROJ).as_posix()
        m[rel] = f"{WIKI_AGENT_STUDY}/synthesis/{p.name}"
    gaps_src = "study/data/pass1-gaps-summary.md"
    if (PROJ / gaps_src).exists():
        m[gaps_src] = f"{WIKI_AGENT_STUDY}/synthesis/05-Phase1-单篇原始缺口汇总.md"
    for p in sorted((STUDY / "articles").rglob("*.md")):
        rel = p.relative_to(PROJ).as_posix()
        sub = p.relative_to(STUDY / "articles").as_posix()
        m[rel] = f"{WIKI_AGENT_STUDY}/articles/{sub}"
    return m


def resolve_raw_to_wiki(raw_rel: str):
    if raw_rel in RAW_EXACT_TO_WIKI:
        cand = RAW_EXACT_TO_WIKI[raw_rel]
        return cand if (WIKI / cand).exists() else None
    prefixes = [
        ("raw/anthropic/", "01-raw/web/anthropic-agents-20/"),
        ("raw/openai/", "01-raw/web/agent-engineering-calibration-2026/"),
        ("raw/google-cloud/", "01-raw/web/agent-engineering-calibration-2026/"),
        ("raw/deepseek/wechat/deepseek-super-agent-architecture/", "01-raw/wechat/deepseek-super-agent-architecture/"),
        ("raw/deepseek/", "01-raw/web/deepseek-agent-2026/"),
        ("raw/supplements/", "01-raw/web/agent-study-supplements/"),
    ]
    for src_p, dst_p in prefixes:
        if raw_rel.startswith(src_p):
            cand = dst_p + raw_rel[len(src_p):]
            if (WIKI / cand).exists():
                return cand
    return None


def parse_frontmatter(text: str):
    """Minimal safe YAML-subset parser (handles scalars and simple string lists)."""
    if not text.startswith("---\n"):
        return {}, text
    parts = text.split("\n---\n", 1)
    if len(parts) != 2:
        return {}, text
    fm_lines, body = parts[0].splitlines()[1:], parts[1]
    meta = {}
    cur_list_key = None
    block = None
    for ln in fm_lines:
        if block and ln.startswith((" ", "\t")):
            meta[block] = (meta[block] + " " + ln.strip()).strip()
            continue
        if not ln.strip():
            continue
        block = None
        if re.match(r"^[a-zA-Z0-9_-]+:", ln):
            cur_list_key = None
            k, v = ln.split(":", 1)
            k = k.strip()
            v = v.strip()
            if k == "summary" and v in (">", ">-", "|", "|-"):
                meta[k] = ""
                block = k
            elif v == "":
                meta[k] = []
                cur_list_key = k
            elif v.startswith("[") and v.endswith("]"):
                try:
                    meta[k] = json.loads(v)
                except ValueError:
                    meta[k] = [x.strip().strip('"').strip("'") for x in v[1:-1].split(",") if x.strip()]
            elif k == "summary" and v.startswith('"') and v.endswith('"'):
                meta[k] = json.loads(v)
            elif v in ("null", "~"):
                meta[k] = None
            else:
                meta[k] = v.strip('"').strip("'")
        elif cur_list_key and ln.strip().startswith("- "):
            meta[cur_list_key].append(ln.strip()[2:].strip().strip('"').strip("'"))
    return meta, body


def map_wiki_domain(study_domains, is_product=False) -> str:
    if is_product:
        return "product-ux"
    doms = study_domains if isinstance(study_domains, list) else []
    for d in doms:
        if d.startswith("D7-"):
            return "security-permission"
        if d.startswith("D3-"):
            return "agent-memory"
        if d.startswith("D4-"):
            return "skill-distribution"
        if d.startswith("D9-") or d.startswith("D2-"):
            return "inference-economics"
    return "eval-reliability"


def yaml_quote(s: str) -> str:
    return json.dumps(str(s), ensure_ascii=False)


def retrieval_fields(title, meta, body, overrides):
    """Prefer source fields, then vault-local editorial hints, then a short reading guide."""
    def strings(key):
        for source in (meta, overrides):
            value = source.get(key)
            items = value if isinstance(value, list) else [value]
            result = [v.strip() for v in items if isinstance(v, str) and v.strip()]
            if result:
                return result
        return []

    subject = meta.get("title_zh") or title
    aliases = strings("aliases")
    for key in ("id", "title_en"):
        label = meta.get(key)
        if label and label not in (title, subject) and label not in aliases:
            aliases.append(label)
    if not aliases:
        aliases = [subject if subject != title else f"{subject} 导读"]

    # Never derive navigation from the reader's notes or from an arbitrary URL.
    body = re.sub(r"^```.*?^```.*?$", "", HUMAN_BLOCK_RE.sub("", body), flags=re.M | re.S)
    section = re.search(r"^## 1[.、． ]+.*?$", body, re.M)
    lead = body[section.end():] if section else body
    first = next((ln.strip() for ln in lead.splitlines() if ln.strip()
                  and not ln.lstrip().startswith(("#", "|", ">", "<", "---", "[", "!", "~~~", "```"))), "")
    first = re.sub(r"^[- ]*核心论[点断][^：:]{0,12}[：:]\s*", "", first.replace("**", "").replace("`", ""))
    sentence = re.split(r"(?<=[。！？])", first, maxsplit=1)[0]
    if not 12 <= len(sentence) <= 160 or "://" in sentence or "[[" in sentence:
        sentence = f"梳理「{subject}」的主要问题、依据和适用范围。"
    summary = next(iter(strings("summary")), sentence)
    scenarios = strings("use_when") or [f"查阅「{subject}」的案例、结论和适用条件"]
    return ["retrieval_by: assistant-derived", "aliases: " + json.dumps(aliases, ensure_ascii=False),
            "summary: " + yaml_quote(summary), "use_when:", *["  - " + yaml_quote(q) for q in scenarios]]


def build_frontmatter(src_rel: str, dst_rel: str, meta: dict, body: str, study_map: dict, overrides=None) -> str:
    # Determine title
    title = meta.get("title")
    if not title:
        if meta.get("id") and meta.get("title_zh"):
            title = f"{meta['id']} · {meta['title_zh']}"
        else:
            m_h1 = re.search(r"^#\s+(.+)$", body, re.M)
            title = m_h1.group(1).strip() if m_h1 else Path(src_rel).stem

    # Determine id
    if src_rel.startswith("study/articles/"):
        wid = f"agent-study-{str(meta.get('id', Path(src_rel).stem)).lower()}"
    elif src_rel.startswith("study/vendors/"):
        wid = f"agent-study-vendor-{Path(src_rel).stem.split('-', 1)[-1]}"
        wid = re.sub(r"[^a-zA-Z0-9\u4e00-\u9fff-]+", "-", wid).strip("-")
    elif src_rel.startswith("study/synthesis/"):
        wid = f"agent-study-synth-{Path(src_rel).stem[:2]}"
        if src_rel.endswith("00-跨厂商综合索引.md"):
            wid = "agent-study-synth-index"
        elif src_rel.endswith("00-三书事实纠偏与补强分级总账.md"):
            wid = "agent-study-synth-errata-abc"
    elif src_rel == "study/data/pass1-gaps-summary.md":
        wid = "agent-study-synth-pass1-gaps"
    else:
        wid = str(meta.get("id") or f"agent-study-{Path(src_rel).stem}").lower()

    is_index = dst_rel.startswith("03-index/")
    wtype = "index" if is_index else "synthesis"

    # Tier / volatility / confidence
    if dst_rel in (
        f"{WIKI_AGENT_STUDY}/synthesis/01-跨厂商架构共识分歧与选型矩阵.md",
        f"{WIKI_AGENT_STUDY}/synthesis/02-2024至2026代际演进与范式反转总表.md",
        f"{WIKI_AGENT_STUDY}/synthesis/03-产品工程安全三维落地速查手册.md",
    ):
        tier, volatility, conf = "hot", "structural", 0.93
    elif src_rel.startswith("study/vendors/"):
        tier, volatility, conf = "warm", "structural", 0.92
    elif src_rel.startswith("study/synthesis/") or src_rel == "study/data/pass1-gaps-summary.md":
        tier, volatility, conf = "warm", "snapshot", 0.92
    elif is_index:
        tier, volatility, conf = "warm", "structural", 0.93
    else:
        tier, volatility, conf = "warm", "pattern", 0.90

    study_doms = meta.get("domains") or meta.get("primary_domains") or []
    domain = map_wiki_domain(study_doms)

    # Valid_as_of from pass2_calibrated_at or default 2026-12
    p2_dt = str(meta.get("pass2_calibrated_at") or meta.get("completed_at") or "2026-12-21")
    valid_as_of = p2_dt[:7] if re.match(r"\d{4}-\d{2}", p2_dt) else "2026-12"

    # Build verified derived_from wikilinks
    derived = []
    if meta.get("raw_path"):
        rw = resolve_raw_to_wiki(meta["raw_path"])
        if rw:
            derived.append(rw.removesuffix(".md"))
    if src_rel.startswith("study/vendors/"):
        # Link to core books / vendor index
        for dkey in ["02-knowledge/syntheses/agent-design-and-engineering-panoramic-treatise-2026.md"]:
            if (WIKI / dkey).exists():
                derived.append(dkey.removesuffix(".md"))
        vendor_name = str(meta.get("vendor", ""))
        for a in MANIFEST_67["articles"]:
            if a["vendor"] == vendor_name and len(derived) < 7:
                derived.append(a["wiki_path"].removesuffix(".md"))
        if vendor_name == "MiniMax":
            for s in MANIFEST_67.get("supplementary_reports", []):
                derived.append(s["wiki_path"])
    elif src_rel.startswith("study/synthesis/") or src_rel == "study/data/pass1-gaps-summary.md":
        for vfile in [
            "01-Anthropic-体系纵深与代际演进.md",
            "02-OpenAI-体系纵深与平台演进.md",
            "03-Google-Cloud-体系纵深与企业落地.md",
            "04-DeepSeek-体系纵深与全栈演进.md",
            "05-MiniMax-效率标尺与跨模型对照.md",
        ]:
            derived.append(f"{WIKI_AGENT_STUDY}/vendors/{vfile.removesuffix('.md')}")
    elif not derived:
        derived.append("03-index/Agent 设计与工程核心资料池")

    tags = ["agent-study", "ai-agent", "methodology"]
    if src_rel.startswith("study/articles/"):
        tags.append("article-deep-read")
        if meta.get("vendor"):
            tags.append(str(meta["vendor"]).lower().replace(" ", "-"))
    elif src_rel.startswith("study/vendors/"):
        tags.append("vendor-monograph")
    elif src_rel.startswith("study/synthesis/") or src_rel == "study/data/pass1-gaps-summary.md":
        tags.append("cross-vendor-synthesis")
    elif is_index:
        tags.append("index")

    fm = [
        "---",
        f"title: {yaml_quote(title)}",
        f"id: {yaml_quote(wid)}",
        f"type: {wtype}",
        f"domain: {domain}",
        'series: "Agent Study 2026"',
        "created: 2026-12-21",
        "updated: 2026-12-21",
        "created_by: assistant",
        "authorship: agent-derived",
        "voice: assistant-derived",
        f"source: {yaml_quote(meta.get('official_url') or f'Agent study/{src_rel}')}",
        "review_status: machine-checked",
        "status: active",
        f"confidence: {conf}",
        f"tier: {tier}",
        f"volatility: {volatility}",
        f"valid_as_of: {yaml_quote(valid_as_of)}",
    ]
    if meta.get("vendor"):
        fm.append(f"vendor: {yaml_quote(meta['vendor'])}")
    if meta.get("id") and src_rel.startswith("study/articles/"):
        fm.append(f"corpus_id: {yaml_quote(meta['id'])}")
    if meta.get("published_at"):
        fm.append(f"published_at: {yaml_quote(meta['published_at'])}")
    if meta.get("era"):
        fm.append(f"era: {yaml_quote(meta['era'])}")
    if meta.get("official_url"):
        fm.append(f"official_url: {yaml_quote(meta['official_url'])}")
    if meta.get("pass2_calibrated_at"):
        fm.append(f"pass2_calibrated_at: {yaml_quote(meta['pass2_calibrated_at'])}")
    if study_doms:
        fm.append("study_domains:")
        for d in study_doms:
            fm.append(f"  - {yaml_quote(d)}")
    fm.append("derived_from:")
    for d in dict.fromkeys(derived):
        fm.append(f'  - "[[{d}]]"')
    fm.append("tags:")
    for t in tags:
        fm.append(f"  - {t}")
    if not is_index:
        fm.extend(retrieval_fields(title, meta, body, (overrides or {}).get(dst_rel, {})))
    fm.append("---")
    return "\n".join(fm) + "\n"


def rewrite_links(src_rel: str, dst_rel: str, body: str, study_map: dict):
    """Rewrite relative Markdown links from Agent study/ space to exact Wiki relative paths."""
    src_dir = (PROJ / src_rel).parent
    dst_dir = (WIKI / dst_rel).parent
    local_converted = 0
    rewritten = 0

    def repl(match):
        nonlocal local_converted, rewritten
        label = match.group(1)
        raw_href = match.group(2).strip()
        title_part = match.group(3) or ""
        if raw_href.startswith(("http://", "https://", "mailto:", "file://", "#")):
            return match.group(0)

        href_path, hash_sep, frag = raw_href.partition("#")
        decoded = unquote(href_path)
        resolved = (src_dir / decoded).resolve()
        try:
            proj_rel = resolved.relative_to(PROJ).as_posix()
        except ValueError:
            return f"{label}（本地：`{raw_href}`）"

        wiki_target = None
        keep_frag = ""
        if proj_rel in study_map:
            wiki_target = study_map[proj_rel]
            keep_frag = (hash_sep + frag) if (hash_sep and not frag.startswith("sec-")) else ""
        elif proj_rel in DOCS_TO_WIKI:
            wiki_target = DOCS_TO_WIKI[proj_rel]
            # Strip #sec-* HTML anchors because Wiki raw books use native markdown headings
            if hash_sep and not frag.startswith("sec-"):
                keep_frag = hash_sep + frag
        elif proj_rel.startswith("raw/"):
            wiki_target = resolve_raw_to_wiki(proj_rel)
            if hash_sep and frag:
                keep_frag = hash_sep + frag
        elif proj_rel.startswith("study/") and (PROJ / proj_rel).is_dir():
            # Directory link inside study/ -> plain inline label
            local_converted += 1
            return f"{label}（本地目录：`{proj_rel}`）"

        if wiki_target:
            rel_out = os.path.relpath(WIKI / wiki_target, dst_dir).replace(os.sep, "/")
            if not rel_out.startswith("../"):
                rel_out = "./" + rel_out
            rel_enc = quote(rel_out, safe="/.-_~()%")
            rewritten += 1
            return f"[{label}]({rel_enc}{keep_frag}{title_part})"

        # Local-only engineering file (extracts/, scripts/, backups/, site/, *.json, root README)
        local_converted += 1
        return f"{label}（本地：`{proj_rel}`）"

    # Match [label](href) or [label](href "title")
    pattern = re.compile(r'\[([^\]]+)\]\(([^)\s]+)(\s+"[^"]*")?\)')
    # Skip inside fenced code blocks so code examples aren't corrupted
    out_lines = []
    in_fence = False
    for line in body.splitlines(keepends=True):
        if line.strip().startswith("```"):
            in_fence = not in_fence
            out_lines.append(line)
            continue
        out_lines.append(line if in_fence else pattern.sub(repl, line))
    return "".join(out_lines), rewritten, local_converted


HUMAN_BLOCK_RE = re.compile(r"<!-- openclaw:human:start -->.*?<!-- openclaw:human:end -->", re.S)


def extract_human_block(existing_text: str) -> str:
    m = HUMAN_BLOCK_RE.search(existing_text)
    if m:
        return m.group(0)
    return "<!-- openclaw:human:start -->\n<!-- openclaw:human:end -->"


def check_wiki_file_links(dst_path: Path, text: str, study_map_targets: set):
    broken_rel = []
    broken_wiki = []
    in_fence = False
    for line in text.splitlines():
        if line.strip().startswith("```"):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        for m in re.finditer(r"\]\(([^)#\s]+)(?:#[^)\s]*)?(?:\s+\"[^\"]*\")?\)", line):
            href = m.group(1)
            if href.startswith(("http://", "https://", "mailto:", "file://")):
                continue
            target = (dst_path.parent / unquote(href)).resolve()
            try:
                rel = target.relative_to(WIKI).as_posix()
            except ValueError:
                broken_rel.append(href)
                continue
            if not target.exists() and rel not in study_map_targets:
                broken_rel.append(href)
    # Check derived_from wikilinks in frontmatter
    fm = text.split("\n---\n", 1)[0] if text.startswith("---\n") else ""
    for m in re.finditer(r'"\[\[([^\]]+)\]\]"', fm):
        wt = m.group(1).split("|", 1)[0]
        cand_md = WIKI / (wt if wt.endswith((".md", ".pdf", ".json", ".txt", ".webp", ".png", ".jpg", ".gif")) else wt + ".md")
        rel_md = cand_md.relative_to(WIKI).as_posix()
        if not cand_md.exists() and rel_md not in study_map_targets:
            broken_wiki.append(wt)
    return broken_rel, broken_wiki


def main():
    if not MANIFEST_PATH.is_file():
        sys.exit("Sync requires raw/MANIFEST_67.json in a complete source checkout.")
    check_mode = "--check" in sys.argv
    hints = WIKI / "03-index/retrieval-overrides.json"
    overrides = json.loads(hints.read_text(encoding="utf-8")) if hints.is_file() else {}
    study_map = build_study_to_wiki_map()
    all_targets = set(study_map.values())

    rendered = {}
    total_rewritten = 0
    total_local = 0
    broken_errors = []
    changed = []

    for src_rel, dst_rel in sorted(study_map.items()):
        src_path = PROJ / src_rel
        dst_path = WIKI / dst_rel
        raw_text = src_path.read_text(encoding="utf-8")
        meta, body = parse_frontmatter(raw_text)
        new_body, rw_cnt, loc_cnt = rewrite_links(src_rel, dst_rel, body.lstrip("\n"), study_map)
        total_rewritten += rw_cnt
        total_local += loc_cnt

        fm = build_frontmatter(src_rel, dst_rel, meta, new_body, study_map, overrides)
        existing = dst_path.read_text(encoding="utf-8") if dst_path.exists() else ""
        if dst_rel.startswith("02-knowledge/"):
            # Strip any accidental existing human block from body before appending preserved one
            new_body = HUMAN_BLOCK_RE.sub("", new_body).rstrip() + "\n\n" + extract_human_block(existing) + "\n"
        else:
            new_body = new_body.rstrip() + "\n"

        full = fm + "\n" + new_body
        rendered[dst_rel] = full

        b_rel, b_wiki = check_wiki_file_links(dst_path, full, all_targets)
        if b_rel or b_wiki:
            broken_errors.append((dst_rel, b_rel[:6], b_wiki[:6]))

        if not dst_path.exists() or existing != full:
            changed.append(dst_rel)

    if broken_errors:
        print(f"BROKEN LINKS DETECTED IN {len(broken_errors)} FILE(S):")
        for err in broken_errors[:25]:
            print(" ", err)
        sys.exit(1)

    if check_mode:
        if changed:
            print(f"WIKI SYNC CHECK FAILED: {len(changed)} file(s) out of sync (first 10): {changed[:10]}")
            sys.exit(1)
        print(f"WIKI SYNC CHECK OK: {len(rendered)}/{len(study_map)} files, 0 broken links, 0 broken derived_from (rewritten={total_rewritten}, local_text={total_local})")
        return

    for dst_rel in changed:
        dst_path = WIKI / dst_rel
        dst_path.parent.mkdir(parents=True, exist_ok=True)
        dst_path.write_text(rendered[dst_rel], encoding="utf-8")

    # Verify all targets now exist on disk
    missing = [d for d in all_targets if not (WIKI / d).exists()]
    if missing:
        print("MISSING TARGETS AFTER WRITE:", missing[:10])
        sys.exit(1)

    print(f"WIKI SYNC OK: {len(rendered)}/{len(study_map)} files (written={len(changed)}, unchanged={len(rendered)-len(changed)}), 0 broken links (rewritten={total_rewritten}, local_text={total_local})")


if __name__ == "__main__":
    main()
