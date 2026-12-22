#!/usr/bin/env python3
"""Build self-hosted Noto Serif SC display subset(s) from the official variable TTF.

Usage:
  python3 scripts/build_fonts.py --source /path/to/NotoSerifSC[wght].ttf

Scans site HTML/JS content for used characters, adds printable ASCII and common
Chinese punctuation, restricts `wght` to 600..900 (covers all --font-display
weights), and writes WOFF2 subset(s) into site/fonts/.
"""
from __future__ import annotations

import argparse
import pathlib
import tempfile
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
OUT_DIR = SITE / "fonts"

BASE_ASCII = "".join(chr(c) for c in range(0x20, 0x7F))
COMMON_PUNCT = "「」『』《》〈〉（）【】、。，；：？！—…·～％“”‘’±×÷→←↗↘·•"
CORE_FILES = {
    "index.html",
    "content.js",
    "chapters.js",
    "editions.js",
    "study.js",
    "library.js",
    "selection.js",
    "source.js",
    "reader.js",
}


def collect_chars(paths: list[pathlib.Path]) -> set[str]:
    chars: set[str] = set(BASE_ASCII + COMMON_PUNCT)
    for p in paths:
        text = p.read_text(encoding="utf-8", errors="ignore")
        for ch in text:
            cp = ord(ch)
            if cp >= 0x20 and ch not in ("\r", "\n", "\t"):
                chars.add(ch)
    return chars


def filter_supported(font_path: pathlib.Path, chars: set[str]) -> set[str]:
    with TTFont(font_path) as tt:
        cmap = tt.getBestCmap() or {}
    return {ch for ch in chars if ord(ch) in cmap}


def build_woff2(source_ttf: pathlib.Path, chars: set[str], out_path: pathlib.Path, flavor: str = "woff2") -> int:
    options = subset.Options()
    options.flavor = flavor
    options.layout_features = ["kern", "liga", "clig", "calt", "locl", "palt", "halt", "ccmp", "mark", "mkmk"]
    options.hinting = False
    options.desubroutinize = True
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6]
    options.unicodes = sorted(ord(ch) for ch in chars)
    options.ignore_missing_unicodes = True

    with TTFont(source_ttf) as tt:
        sub = subset.Subsetter(options=options)
        sub.populate(unicodes=options.unicodes)
        sub.subset(tt)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        tt.save(out_path)
    return out_path.stat().st_size


def format_unicode_range(chars: set[str]) -> str:
    cps = sorted(ord(ch) for ch in chars)
    if not cps:
        return ""
    ranges = []
    start = end = cps[0]
    for cp in cps[1:]:
        if cp == end + 1:
            end = cp
        else:
            ranges.append(f"U+{start:X}" if start == end else f"U+{start:X}-{end:X}")
            start = end = cp
    ranges.append(f"U+{start:X}" if start == end else f"U+{start:X}-{end:X}")
    return ", ".join(ranges)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", required=True, type=pathlib.Path, help="Path to NotoSerifSC[wght].ttf")
    parser.add_argument("--split-threshold", type=int, default=950 * 1024, help="Bytes threshold for splitting into core/ext")
    parser.add_argument("--mode", choices=["auto", "single", "static"], default="auto")
    args = parser.parse_args()

    source = args.source.resolve()
    if not source.exists():
        raise SystemExit(f"Source font not found: {source}")

    all_files = sorted(
        list(SITE.glob("index.html"))
        + list(SITE.glob("*.js"))
        + list((SITE / "library").glob("*.js"))
        + list((SITE / "features").glob("*.js"))
        + list((SITE / "classics").glob("*.js"))
    )
    core_files = [p for p in all_files if p.name in CORE_FILES and p.parent == SITE]

    all_chars = filter_supported(source, collect_chars(all_files))
    core_chars = filter_supported(source, collect_chars(core_files))
    ext_chars = all_chars - core_chars

    cjk_all = sum(1 for c in all_chars if 0x4E00 <= ord(c) <= 0x9FFF)
    cjk_core = sum(1 for c in core_chars if 0x4E00 <= ord(c) <= 0x9FFF)
    print(f"Supported chars: all={len(all_chars)} (CJK={cjk_all}), core={len(core_chars)} (CJK={cjk_core}), ext={len(ext_chars)}")

    with tempfile.TemporaryDirectory() as td:
        tmp = pathlib.Path(td)
        # Instance variable wght to 600..900
        inst_path = tmp / "NotoSerifSC-600-900.ttf"
        with TTFont(source) as tt:
            inst = instancer.instantiateVariableFont(tt, {"wght": (600, 900)})
            inst.save(inst_path)

        single_out = tmp / "noto-serif-sc-display.woff2"
        single_size = build_woff2(inst_path, all_chars, single_out)
        print(f"Variable wght=600..900 single WOFF2: {single_size:,} bytes ({single_size/1024:.1f} KB)")

        # Also measure static 700 + 900 for comparison
        s700_ttf = tmp / "NotoSerifSC-700.ttf"
        s900_ttf = tmp / "NotoSerifSC-900.ttf"
        with TTFont(source) as tt:
            instancer.instantiateVariableFont(tt, {"wght": 700}).save(s700_ttf)
        with TTFont(source) as tt:
            instancer.instantiateVariableFont(tt, {"wght": 900}).save(s900_ttf)
        s700_size = build_woff2(s700_ttf, all_chars, tmp / "noto-700.woff2")
        s900_size = build_woff2(s900_ttf, all_chars, tmp / "noto-900.woff2")
        print(f"Static WOFF2 comparison: 700={s700_size/1024:.1f} KB, 900={s900_size/1024:.1f} KB, sum={(s700_size+s900_size)/1024:.1f} KB")

        # Measure core + ext split of variable font
        core_tmp = tmp / "noto-serif-sc-core.woff2"
        ext_tmp = tmp / "noto-serif-sc-ext.woff2"
        core_size = build_woff2(inst_path, core_chars, core_tmp)
        ext_size = build_woff2(inst_path, ext_chars, ext_tmp) if ext_chars else 0
        print(f"Split variable WOFF2: core={core_size/1024:.1f} KB, ext={ext_size/1024:.1f} KB, sum={(core_size+ext_size)/1024:.1f} KB")

        # Clean previous generated woff2 files in OUT_DIR
        for old in OUT_DIR.glob("noto-serif-sc-*.woff2"):
            old.unlink()

        if args.mode == "single" or (args.mode == "auto" and single_size <= args.split_threshold):
            dest = OUT_DIR / "noto-serif-sc-display.woff2"
            dest.write_bytes(single_out.read_bytes())
            print(f"CHOSEN: single variable -> {dest.relative_to(ROOT)} ({single_size/1024:.1f} KB)")
        elif args.mode == "static":
            (OUT_DIR / "noto-serif-sc-700.woff2").write_bytes((tmp / "noto-700.woff2").read_bytes())
            (OUT_DIR / "noto-serif-sc-900.woff2").write_bytes((tmp / "noto-900.woff2").read_bytes())
            print(f"CHOSEN: static 700+900 ({(s700_size+s900_size)/1024:.1f} KB)")
        else:
            if core_size <= (s700_size + s900_size):
                (OUT_DIR / "noto-serif-sc-core.woff2").write_bytes(core_tmp.read_bytes())
                if ext_chars:
                    (OUT_DIR / "noto-serif-sc-ext.woff2").write_bytes(ext_tmp.read_bytes())
                print(f"CHOSEN: split variable -> core={core_size/1024:.1f} KB, ext={ext_size/1024:.1f} KB")
                print("CORE_UNICODE_RANGE_LEN:", len(format_unicode_range(core_chars)))
                print("EXT_UNICODE_RANGE_LEN:", len(format_unicode_range(ext_chars)))
                (OUT_DIR / "unicode-ranges.txt").write_text(
                    f"/* core ({len(core_chars)} chars) */\n{format_unicode_range(core_chars)}\n\n"
                    f"/* ext ({len(ext_chars)} chars) */\n{format_unicode_range(ext_chars)}\n",
                    encoding="utf-8",
                )
            else:
                (OUT_DIR / "noto-serif-sc-700.woff2").write_bytes((tmp / "noto-700.woff2").read_bytes())
                (OUT_DIR / "noto-serif-sc-900.woff2").write_bytes((tmp / "noto-900.woff2").read_bytes())
                print(f"CHOSEN: static 700+900 ({(s700_size+s900_size)/1024:.1f} KB)")


if __name__ == "__main__":
    main()
