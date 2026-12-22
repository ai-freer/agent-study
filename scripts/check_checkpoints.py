"""Check the reading exercises against the source headings, optionally after build."""
import argparse
import json
import re
from collections import Counter
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'


def unique(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f'Duplicate JSON key: {key}')
        result[key] = value
    return result


def targets():
    for path in sorted((ROOT / 'study/articles').glob('*/*.md')):
        text = path.read_text(encoding='utf-8')
        source = re.search(r'^id: "([^"]+)"', text, re.M)[1]
        key = 'MiniMax' if source == 'MiniMax-01' else source
        # The source audit (§7) is not a reader-facing section.
        yield key, set(re.findall(r'^## ([1-68])\. ', text, re.M)), 's'
    for book in range(3):
        path, = (ROOT / 'docs').glob(f'0{book + 1}-*.md')
        chapters = re.split(r'^## ', path.read_text(encoding='utf-8'), flags=re.M)[1:]
        for n, chapter in enumerate(chapters, int(book != 0)):
            prefix = '' if book == 1 else rf'{n}\.'
            suffix = r'\.' if book == 1 else ''
            numbers = re.findall(rf'^### {prefix}(\d+){suffix} ', chapter, re.M)
            yield f'{book}-{n}', {f'sec-{n}-{j}' for j in numbers}, ''


def main(built):
    quiz = json.loads((SITE / 'checkpoints.json').read_text(encoding='utf-8'),
                      object_pairs_hook=unique)
    entries = list(targets())
    expected = {key for key, _, _ in entries}
    assert len(entries) == len(expected), 'Duplicate reading IDs'
    assert set(quiz) == expected, sorted(set(quiz) ^ expected)
    prompts = set()
    for key, anchors, prefix in entries:
        q = quiz[key]
        assert q['anchor'] in anchors, (key, q['anchor'])
        assert type(q['correct']) is int and 0 <= q['correct'] < 3, key
        assert q['question'].strip() and q['question'] not in prompts, key
        prompts.add(q['question'])
        assert len(q['choices']) == 3, key
        for choice in q['choices']:
            assert isinstance(choice, list) and len(choice) == 2, key
            assert all(isinstance(v, str) and v.strip() for v in choice), key
        assert all(len(set(column)) == 3 for column in zip(*q['choices'])), key
        if built:
            data = (SITE / 'library' / f'{key}.js').read_text(encoding='utf-8')
            # Check the actual assigned key, even on a case-insensitive volume.
            name, _, payload = data.partition('=')
            assert name == f'window.STUDY["{key}"]', f'{key}.js loaded {name}'
            page = json.loads(payload.strip().removesuffix(';'))
            target = prefix + q['anchor']
            assert page.get('quiz') == dict(q, anchor=target), f'{key} has a stale or missing quiz'
            assert sum(p['id'] == target and bool(p['html']) for p in page['parts']) == 1, key
    print(f'{len(prompts)} unique checkpoints, {3 * len(prompts)} options with feedback')
    print('Correct answer positions:', dict(sorted(Counter(q['correct'] for q in quiz.values()).items())))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--built', action='store_true', help='also verify site/library after prepare.py')
    main(parser.parse_args().built)
