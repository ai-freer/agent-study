"""Verify every published diagram offline. Run from any working directory."""
from collections import Counter
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / 'site'))
from diagrams import diagram_html


def check(raw, uid):
    result = diagram_html(raw, uid)
    # Empty boolean attributes and ordinary named entities aside, the figure
    # is also valid XML. Parsing it catches malformed nesting and escaping.
    figure = ET.fromstring(result.replace(' disabled>', ' disabled="">'))
    assert figure.tag == 'figure' and figure.get('id') == uid
    assert all(n.tag in ('figure', 'figcaption', 'strong', 'div', 'span', 'button')
               and not any(k.startswith('on') for k in n.attrib) for n in figure.iter())
    kind = figure.get('data-dg')
    labels = [el.get('data-no') for el in figure.iter('div') if 'data-no' in el.attrib]
    assert len(labels) == len(set(labels)) > 0, uid
    buttons = list(figure.iter('button'))
    assert sorted(int(b.get('data-seq')) for b in buttons) == list(range(len(buttons))), uid
    assert all(b.get('data-to') in labels for b in buttons), uid
    # Compare the compiled relationships with a separate count from source.
    if kind == 'sequence':
        expected = len(re.findall(r'^\s*(?:Note |\w+(?:--?>>|--x))', raw, re.M))
        assert all(b.get('data-no') in labels for b in buttons)
    elif kind == 'state':
        expected = len(re.findall(r'^\s*(?:\w+|\[\*\])\s*-->', raw, re.M))
    else:
        expected = 0
        for line in raw.splitlines():
            scrubbed = re.sub(r'"[^"]+"', '', line)
            parts = re.split(r'<?-->|-\.(?:\s*\.)?->|---', scrubbed)
            for u, v in zip(parts, parts[1:]):
                expected += (u.count('&') + 1) * (v.count('&') + 1)
    assert expected == len(buttons) > 0, (uid, expected, len(buttons))
    display = ''.join(figure.itertext())
    for literal in re.findall(r'"([^"\n]+)"', raw):
        label = re.sub(r'<br\s*/?>|\\n', '\n', literal, flags=re.I)
        assert label in display, (uid, label)
    return kind, Counter(b.get('data-line') for b in buttons)


def self_test():
    _, links = check('''flowchart LR
    subgraph G["分组"]
        A["<script>注入</script> & '"] & B["甲"] -->|条件| C{"乙"}
    end
    C -. "受限" .-> A
    C <--> G
    ''', 'test-safe')
    assert links == {'next': 2, 'dash': 1, 'both': 1}
    _, links = check('''sequenceDiagram
    participant S as 编排器
    participant M as Model
    loop "重试"
        S->>M: 发送
        M--xS: 中断
    end
    Note over S,M: 备注
    ''', 'test-sequence')
    assert links == {'next': 1, 'stop': 1, 'note': 1}
    for raw, uid in [('flowchart TD\nA --> B', 'undefined-node'),
                     ('flowchart LR\nA["人"] --> B["结果"]\nclick A "url"', 'directive'),
                     ('stateDiagram-v2\n[*] --> Start', 'unsafe" onclick="x')]:
        try:
            diagram_html(raw, uid)
        except ValueError:
            continue
        raise AssertionError('Invalid input accepted: ' + uid)


def main():
    self_test()
    kinds, edges = Counter(), Counter()
    files = [*ROOT.glob('study/articles/*/*.md'), *ROOT.glob('study/vendors/0[1-5]*.md'),
             *ROOT.glob('study/synthesis/0[1-3]*.md'), *ROOT.glob('docs/专题/*.md')]
    for i, path in enumerate(sorted(files)):
        data = path.read_text(encoding='utf-8')
        plots = re.findall(r'^```mermaid[ \t]*\n(.*?)^```[ \t]*$', data, re.M | re.S)
        assert len(plots) == data.count('```mermaid'), str(path)
        for k, raw in enumerate(plots):
            kind, lines = check(raw, f'dg-{i}-{k}')
            kinds[kind] += 1
            edges.update(lines)
    assert all(kinds[k] for k in ('flow', 'state', 'sequence'))
    print(f'{sum(kinds.values())} diagrams in {len(files)} files:', dict(kinds))
    print(f'{sum(edges.values())} connections, messages and notes:', dict(edges))


if __name__ == '__main__':
    main()
