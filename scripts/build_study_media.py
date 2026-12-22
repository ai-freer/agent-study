"""Local reading aids for the reviewed corpus. No original Markdown or PDF is exported.

The web directory is for the owner's local use. Recheck reproduction rights
before sharing. PyMuPDF is needed only when regenerating the five paper sets.
"""
import hashlib
import json
import re
import shutil
from collections import defaultdict
from pathlib import Path

import fitz

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'site/local-media'
MEDIA = {'.webp', '.gif', '.png', '.jpg', '.jpeg', '.mp4', '.svg'}
CAPTION = re.compile(r'^(?:(Figure|Table|Listing)\s+(\d+)\s*\||(Algorithm) (\d+) )', re.M)
LABEL = {'Figure': '图', 'Table': '表', 'Algorithm': '算法', 'Listing': '代码'}
# Number of figures, tables, algorithms and listings in the pinned editions.
COUNTS = {'DS-14': (7, 9, 0, 0), 'DS-15': (15, 14, 1, 0),
          'DS-16': (1, 2, 10, 0), 'DS-17': (12, 5, 1, 0), 'DS-18': (13, 3, 0, 1)}
# Cordis omits the caption above continued code. The ranges are printed
# line numbers from the pinned PDF, before any new algorithm on that page.
CONTINUED = {('DS-16', 63): (5, 17, 34),
             ('DS-16', 67): (7, 11, 18),
             ('DS-16', 68): (8, 6, 22)}
# Fraction of the full page to scroll past in fit-width mode. Pinned to
# the editions checked below. Leave some room above the FIRST exhibit
# (captions can come after it). Top panels and continuations start at 0.
PAGE_FOCUS = {
    'DS-14': {1: .49, 9: .44, 10: .42, 13: .29, 20: .31},
    'DS-15': {1: .52, 15: .39, 29: .24, 30: .22, 43: .24, 44: .22, 55: .27},
    'DS-16': {34: .34, 40: .48, 59: .38, 60: .51, 64: .27, 66: .65},
    'DS-17': {1: .57, 30: .26, 33: .16},
    'DS-18': {4: .31, 6: .38, 9: .53, 13: .23}
}


def write_if_changed(path, data):
    if not path.exists() or path.read_bytes() != data:
        path.write_bytes(data)


def paper(item, dest, digest):
    src = ROOT / item['raw_path']
    if hashlib.sha256(src.read_bytes()).hexdigest() != digest:
        raise ValueError(f'New edition / recheck captions: {src.name}')
    seen, pages = defaultdict(list), []
    with fitz.open(src) as doc:
        if len(doc) != item['pdf_pages']:
            raise ValueError(src.name)
        for number, page in enumerate(doc, 1):
            labels = []
            text = page.get_text()
            continuation = CONTINUED.get((item['id'], number))
            if continuation:
                algo, first, last = continuation
                lines = text.strip().splitlines()
                label = f'算法 {algo}'
                if (not pages or pages[-1]['page'] != number-1 or label not in pages[-1]['labels']
                        or lines[:2*(last-first+1):2] != [str(k) for k in range(first, last+1)]):
                    raise ValueError(f'{src.name} p.{number}: check continuation of {label}')
                labels.append(label)
            for tag, n, other_tag, other_n in CAPTION.findall(text):
                kind = tag or other_tag
                seen[kind].append(int(n or other_n))
                labels.append(LABEL[kind] + ' ' + (n or other_n))
            if not labels:
                continue
            file = f'p{number:02}.png'
            # The whole page retains units, the caption, footnotes and adjacent panels.
            image = page.get_pixmap(dpi=202, alpha=False, annots=False)
            write_if_changed(dest / file, image.tobytes('png'))
            focus = PAGE_FOCUS[item['id']].get(number, 0.0)
            pages.append(dict(file=file, page=number, labels=labels, focus=focus))
    for typ, count in zip(LABEL, COUNTS[item['id']]):
        if sorted(seen[typ]) != list(range(1, count+1)):
            raise ValueError(f'{src.name}: check {typ} {seen[typ]}')
    return pages


def attachments(item, dest):
    assets = []
    if not item['local_assets']:
        return assets
    markdown = (ROOT / item['raw_path']).read_text(encoding='utf-8')
    for path in sorted(item['local_assets'], key=lambda name: markdown.index(Path(name).name)):
        file = (ROOT / path).resolve()
        if (file.suffix not in MEDIA or file.parent.name != 'assets' or
                not file.is_relative_to(ROOT / 'raw') or not re.fullmatch(r'[\w.-]+', file.name)):
            raise ValueError('Check media type and location: ' + file.name)
        if file.suffix == '.svg' and re.search(r'<script|on\w+=|href=|@import|<foreignObject|<image',
                                               file.read_text(), re.I):
            raise ValueError('Unexpected active SVG: ' + file.name)
        target = dest / file.name
        if not target.exists() or target.read_bytes() != file.read_bytes():
            shutil.copyfile(file, target)
        assets.append(dict(file=file.name))
    return assets


def main():
    manifest = json.loads((ROOT / 'raw/MANIFEST_67.json').read_text())
    hashes = {m['id']: m['file_sha256'] for m in manifest['articles']}
    ledger = json.loads((ROOT / 'study/data/corpus-ledger.json').read_text())
    index = {}
    for item in ledger['items']:
        key = item['id']
        if key not in COUNTS and not re.fullmatch(r'Anth-(?:0[1-9]|1\d|20)|DS-0[1-4]', key):
            continue
        dest = DEST / key
        dest.mkdir(exist_ok=True, parents=True)
        index[key] = paper(item, dest, hashes[key]) if key in COUNTS else attachments(item, dest)
    write_if_changed(DEST / 'index.json', (json.dumps(index, ensure_ascii=False, indent=1)+'\n').encode())
    print('Local files', sum(map(len, index.values())), 'including',
          sum(len(index[k]) for k in COUNTS), 'paper pages with',
          sum(sum(v) for v in COUNTS.values()), 'exhibits.')


if __name__ == '__main__':
    main()
