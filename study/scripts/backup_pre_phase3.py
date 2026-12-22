#!/usr/bin/env python3
"""Phase 3 Step 1: Create complete pre-upgrade snapshot backup of Wiki & docs files + record anchors."""
import hashlib
import json
import re
import shutil
import subprocess
from datetime import datetime
from pathlib import Path

PROJ = Path(__file__).resolve().parent.parent.parent
WIKI = Path("/Users/danielpan/Library/Mobile Documents/iCloud~md~obsidian/Documents/Wiki")
BACKUP_DIR = PROJ / "study/backups/pre-phase3-20261221"
BACKUP_DIR.mkdir(parents=True, exist_ok=True)

WIKI_TARGETS = [
    "02-knowledge/syntheses/agent-design-and-engineering-panoramic-treatise-2026.md",
    "02-knowledge/syntheses/agent-product-and-ux-design-playbook-2026.md",
    "02-knowledge/syntheses/agent-engineering-and-production-playbook-2026.md",
    "03-index/Agent 设计与工程核心资料池.md",
    "03-index/Anthropic Agent 工程 26 篇.md",
]

PROJ_TARGETS = [
    "docs/01-全景全书.md",
    "docs/02-产品精要.md",
    "docs/03-工程精要.md",
    "docs/00-核心资料索引.md",
    "docs/专题/Anthropic-工程导读.md",
    "scripts/source_sections.tsv",
    "raw/MANIFEST_67.json",
]


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    manifest = {
        "created_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        "wiki_root": str(WIKI),
        "project_root": str(PROJ),
        "wiki_files": {},
        "project_files": {},
        "anchors": {},
    }

    # Save Wiki git status and uncommitted diff patch (read-only git commands)
    git_head = subprocess.check_output(["git", "-C", str(WIKI), "rev-parse", "HEAD"], text=True).strip()
    git_status = subprocess.check_output(["git", "-C", str(WIKI), "status", "--short"], text=True)
    git_diff = subprocess.check_output(["git", "-C", str(WIKI), "diff"], text=True)
    manifest["wiki_git_head"] = git_head
    (BACKUP_DIR / "wiki-git-status.txt").write_text(f"HEAD: {git_head}\n{git_status}", encoding="utf-8")
    (BACKUP_DIR / "wiki-uncommitted-pre-phase3.patch").write_text(git_diff, encoding="utf-8")

    # Copy Wiki files
    for rel in WIKI_TARGETS:
        src = WIKI / rel
        dst = BACKUP_DIR / "wiki" / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
        manifest["wiki_files"][rel] = {
            "bytes": src.stat().st_size,
            "lines": len(src.read_text(encoding="utf-8").splitlines()),
            "sha256": sha256(src),
            "mtime": src.stat().st_mtime,
        }

    # Copy project files and extract anchors from docs/01..03
    for rel in PROJ_TARGETS:
        src = PROJ / rel
        dst = BACKUP_DIR / "project" / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
        manifest["project_files"][rel] = {
            "bytes": src.stat().st_size,
            "lines": len(src.read_text(encoding="utf-8").splitlines()),
            "sha256": sha256(src),
        }
        if rel in ("docs/01-全景全书.md", "docs/02-产品精要.md", "docs/03-工程精要.md"):
            anchors = re.findall(r'<a id="(sec-[^"]+)"', src.read_text(encoding="utf-8"))
            manifest["anchors"][rel] = anchors

    (BACKUP_DIR / "BACKUP_MANIFEST.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"BACKUP OK -> {BACKUP_DIR.relative_to(PROJ)}")
    print(f"  Wiki files backed up: {len(manifest['wiki_files'])} | HEAD={git_head[:8]}")
    print(f"  Project files backed up: {len(manifest['project_files'])}")
    print(f"  Anchors saved: " + ", ".join(f"{k}={len(v)}" for k, v in manifest["anchors"].items()))


if __name__ == "__main__":
    main()
