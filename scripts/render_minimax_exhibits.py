"""Render 54 exhibits and the method excerpts used to interpret them, including captions.

Run with Python 3.9+ and PyMuPDF. Coordinates apply only to this exact 51-page
edition. These local review assets are not cleared for public distribution.
"""
import hashlib
import re
import struct
import zlib
from pathlib import Path

import fitz

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'raw/supplements/minimax-code-technical-report-2026/MiniMax_Code_Technical_Report_ZH.pdf'
SHA256 = 'ca12ab89f77a2e14c7a8ca53cb284c2fe50680e7fd6919fab6a184ede9e65a4e'
OUTPUT = ROOT / 'site/local-figures'
DPI = 252

# One-based PDF page, top and bottom in points from top left. Both lists use
# printed exhibit order. Keep legends, source notes and all subpanels together.
TABLES = [
    (4, 74, 259), (10, 74, 286), (13, 171, 391), (14, 465, 580),
    (15, 569, 723), (16, 464, 639), (20, 171, 391), (23, 219, 482),
    (26, 74, 381), (28, 74, 233), (30, 143, 371), (33, 254, 545),
    (34, 74, 246), (34, 338, 590), (35, 295, 508), (37, 555, 749),
    (44, 346, 579), (46, 130, 229), (46, 283, 597), (47, 74, 281),
    (48, 74, 198), (48, 198, 344), (48, 344, 514), (49, 74, 187),
    (49, 187, 490), (50, 131, 330), (50, 330, 476), (50, 476, 628),
]
FIGURES = [
    (1, 289, 684), (4, 259, 501), (5, 74, 579), (7, 372, 630),
    (8, 376, 614), (9, 278, 476), (10, 286, 537), (12, 74, 359),
    (12, 359, 662), (13, 391, 762), (15, 74, 500), (17, 74, 584),
    (18, 74, 376), (18, 376, 699), (19, 119, 307), (19, 427, 705),
    (21, 74, 397), (24, 74, 387), (25, 74, 384), (25, 384, 625),
    (27, 74, 312), (27, 379, 699), (31, 74, 307), (31, 364, 629),
    (32, 468, 757), (36, 81, 456),
]

# Sections used next to computed results. Keep both parts of split paragraphs.
METHODS = [
    ('29', 29, 293, 765, '约束上下文持有成本'),
    ('30', 30, 75, 143, '降至'),
    ('38', 38, 75, 458, '8.2.'),
    ('b2', 45, 75, 257, 'B.2.'),
    ('b3', 45, 257, 513, 'B.3.'),
    ('b4', 45, 513, 647, 'B.4.'),
    ('47', 47, 530, 733, 'D.2.'),
    ('50', 50, 636, 768, 'F.2.'),
    ('51', 51, 75, 175, '组保留原始运行'),
]


def with_provenance(png, page, caption):
    """Attach UTF-8 provenance in a PNG iTXt chunk without modifying any pixels."""
    text = f'MiniMax Code 中文技术报告 · {caption} · 第 {page} 页 / 共 51 页 · {SOURCE.name} · SHA-256 {SHA256}'
    data = b'Description\x00\x00\x00\x00\x00' + text.encode('utf-8')
    chunk = b'iTXt' + data
    # The first 33 bytes are the PNG signature and the complete IHDR chunk.
    return png[:33] + struct.pack('>I', len(data)) + chunk + struct.pack('>I', zlib.crc32(chunk)) + png[33:]


def main():
    if hashlib.sha256(SOURCE.read_bytes()).hexdigest() != SHA256:
        raise ValueError('PDF version changed. Check every crop before updating SHA256.')
    OUTPUT.mkdir(exist_ok=True)
    with fitz.open(SOURCE) as doc:
        for key, label, crops in [('t', '表', TABLES), ('f', '图', FIGURES)]:
            for number, (page_number, y0, y1) in enumerate(crops, 1):
                page = doc[page_number - 1]
                bounds = fitz.Rect(49, y0, 546, y1)
                caption = f'{label}{number}'
                matches = re.findall(r'^([表图]\d+)\s*\|', page.get_text(clip=bounds), re.M)
                if matches != [caption]:
                    raise ValueError(f'{caption} on page {page_number}: found {matches}')
                pixels = page.get_pixmap(dpi=DPI, clip=bounds, alpha=False, annots=False)
                image = with_provenance(pixels.tobytes('png'), page_number, caption)
                (OUTPUT / f'mm-{key}{number:02d}.png').write_bytes(image)
        for key, page_number, y0, y1, prefix in METHODS:
            page = doc[page_number - 1]
            bounds = fitz.Rect(49, y0, 546, y1)
            if not page.get_text(clip=bounds).strip().startswith(prefix):
                raise ValueError(f'Unexpected start of method excerpt {key} on page {page_number}')
            pixels = page.get_pixmap(dpi=DPI, clip=bounds, alpha=False, annots=False)
            image = with_provenance(pixels.tobytes('png'), page_number, prefix)
            (OUTPUT / f'mm-m{key}.png').write_bytes(image)
    print(f'{len(TABLES)} tables, {len(FIGURES)} figures, {len(METHODS)} excerpts from {SOURCE.name} at {DPI} dpi.')


if __name__ == '__main__':
    main()
