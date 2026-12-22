"""Compile Agent Study's Mermaid subset to accessible, offline figures.

The data remains usable without diagrams.js. Every label and connection is
plain HTML text. Reject new syntax at build time instead of dropping edges
or executing directives supplied by a document.
"""
from dataclasses import dataclass
from html import escape
import re


_NAME = r'[A-Za-z0-9_]+'
_NODE = re.compile(rf'({_NAME})\s*(?:\["([^"]+)"\]|\{{"([^"]+)"\}}|\[\("([^"]+)"\)\])?\s*')
_LINK = re.compile(
    r'(?:(<-->|-->|---|-\.->)\s*(?:\|(?:"([^"]+)"|([^|]+))\|)?'
    r'|--\s*(?:"([^"]+)"|(是|否))\s*-->|-\.\s*"([^"]+)"\s*\.->)\s*'
)
_STYLES = {'-->': 'next', '---': 'join', '<-->': 'both', '-.->': 'dash',
           '->>': 'next', '-->>': 'dash', '--x': 'stop'}
_SIGNS = {'next': '→', 'join': '—', 'both': '↔', 'dash': '⇢', 'stop': '⇥', 'note': '·'}
_TYPES = {'flow': '流程图', 'state': '状态图', 'sequence': '时序图'}
_BLOCKS = {'loop': '循环', 'alt': '分支', 'else': '其他分支', 'opt': '可选', 'par': '并行'}
_ROLES = {'human': '人', 'model': '模型', 'tool': '工具', 'context': '上下文', 'env': '外部环境'}
# Colour only explicitly named roles. A sentence mentioning a model, a user,
# or a tool does not by itself identify a participant of that type.
_MATCH = (
    ('human', r'User|Human|用户|人工审批者|运维人员|维护者|工程师|开发者'),
    ('model', r'LLM|Model|AI Model|Claude|模型|推理模型'),
    ('tool', r'Tool|Tools|工具|工具集|MCP Server|Bash|工具调用|后台耗时工具|外部工具'),
    ('context', r'Memory|Context|记忆|上下文|受限上下文窗口|System Prompt|Message history'),
    ('env', r'Environment|Sandbox|沙盒|执行环境|外部环境|外部 API|外部数据源|Hosted Container'),
)


def _role(label):
    for role, key in _MATCH:
        if re.match(rf'^(?:{key})(?:$|\s*(?:[（(]|/))', label, re.I):
            return role
    return ''


def _text(s):
    """The only inline formatting accepted in diagram labels is a line break."""
    s = s.strip()
    if len(s) > 1 and s[0] == s[-1] == '"':
        s = s[1:-1]
    clean = re.sub(r'<br\s*/?>|\\n', '\n', s, flags=re.I)
    return escape(clean)


@dataclass
class _Node:
    key: str
    label: str
    kind: str
    group: str


@dataclass
class _Edge:
    start: str
    end: str
    style: str
    label: str


def _graph(lines, state=False):
    nodes, edges, groups = {}, [], []

    def register(key, label='', kind='node', assign=False):
        group = groups[-1] if groups else ''
        if key not in nodes:
            nodes[key] = _Node(key, label, kind, group)
        else:
            old = nodes[key]
            if label:
                if old.label and old.label != label:
                    raise ValueError(f'conflicting definitions for {key}')
                old.label, old.kind = label, kind
            if assign:
                old.group = group
        return key

    def endpoints(s, first=False):
        ids = []
        while True:
            m = _NODE.match(s)
            if not m:
                raise ValueError(f'expected node near {s[:80]}')
            s = s[m.end():]
            key, node, decision, store = m.groups()
            kind = 'decision' if decision else 'store' if store else 'node'
            label = node or decision or store or ''
            ids.append(register(key, label, kind, bool(label) or (first and not s and not ids)))
            if not s.startswith('&'):
                return ids, s
            s = s[1:].lstrip()

    def transition(key, beginning):
        if key == '[*]':
            marker = 'start' if beginning else 'end'
            return register('/'.join(groups + [marker, '*']), '开始' if beginning else '结束', marker)
        # Compound states are defined after or before their first transition.
        return register(key)

    for line in lines:
        if re.fullmatch(r'direction\s+(?:LR|TD|TB)', line):
            continue
        if line == ('}' if state else 'end'):
            if not groups:
                raise ValueError('unexpected end of group')
            groups.pop()
            continue
        if state:
            block = re.fullmatch(rf'state\s+(?:"([^"]+)"\s+as\s+)?({_NAME})\s*\{{', line)
            if block:
                groups.append(register(block[2], block[1] or block[2], 'group', True))
                continue
            match = re.fullmatch(r'([\w]+|\[\*\])\s*-->\s*([\w]+|\[\*\])\s*(?::\s*(.*))?', line)
            if not match:
                raise ValueError(f'unsupported state transition {line[:80]}')
            start, end = transition(match[1], True), transition(match[2], False)
            edges.append(_Edge(start, end, 'next', match[3] or ''))
            continue
        group = re.fullmatch(rf'subgraph\s+({_NAME})\s*\["([^"]+)"\]', line)
        if group:
            groups.append(register(group[1], group[2], 'group', True))
            continue
        sources, rest = endpoints(line, first=True)
        while rest:
            m = _LINK.match(rest)
            if not m:
                raise ValueError(f'unsupported connection {rest[:80]}')
            style = _STYLES[m[1]] if m[1] else 'dash' if m[6] else 'next'
            label = next((x for x in m.groups()[1:] if x), '')
            targets, rest = endpoints(rest[m.end():])
            edges.extend(_Edge(src, dst, style, label) for src in sources for dst in targets)
            sources = targets

    if groups:
        raise ValueError('unclosed group')
    for node in nodes.values():
        if not node.label:
            if not state:
                raise ValueError('unknown node ' + node.key)
            node.label = node.key
    if not nodes or not edges:
        raise ValueError('empty graph')
    return nodes, edges


def _sequence(lines):
    actors, events, blocks = {}, [], []
    for line in lines:
        if line == 'autonumber':
            continue
        actor = re.fullmatch(rf'(actor|participant)\s+({_NAME})\s+as\s+(.+)', line)
        if actor:
            if actor[2] in actors:
                raise ValueError('duplicate participant')
            label = actor[3].strip('"')
            actors[actor[2]] = (label, 'human' if actor[1] == 'actor' else _role(label))
            continue
        cmd, _, desc = line.partition(' ')
        if cmd in _BLOCKS or cmd == 'rect':
            if cmd == 'else':
                if not blocks or blocks.pop() not in ('alt', 'else'):
                    raise ValueError('unexpected alternative')
                events.append('</div>')
            blocks.append(cmd)
            if cmd == 'rect':
                # Use the theme's neutral boundary, not arbitrary source colours.
                events.append('<div class="dg-block">')
            else:
                events.append(f'<div class="dg-block"><div class="dg-branch">'
                              f'<span>{_BLOCKS[cmd]}</span> {_text(desc)}</div>')
            continue
        if line == 'end':
            if not blocks:
                raise ValueError('unexpected end of sequence group')
            blocks.pop()
            events.append('</div>')
            continue
        note = re.fullmatch(rf'Note (?:over|right of|left of) ({_NAME})(?:,\s*({_NAME}))?:\s*(.+)', line)
        msg = re.fullmatch(rf'({_NAME})(-->>|->>|--x)({_NAME}):\s*(.+)', line)
        if note:
            events.append(_Edge(note[1], note[2] or note[1], 'note', note[3]))
        elif msg:
            events.append(_Edge(msg[1], msg[3], _STYLES[msg[2]], msg[4]))
        else:
            raise ValueError(f'unsupported sequence line {line[:80]}')
    if blocks or not actors:
        raise ValueError('unclosed group or empty sequence')
    for event in events:
        if isinstance(event, _Edge) and (event.start not in actors or event.end not in actors):
            raise ValueError('unknown participant')
    return actors, events


def _key(role):
    return f' data-role="{role}"' if role else ''


def _legend(roles):
    roles = set(roles)
    keys = ''.join(f'<span{_key(k)}>{v}</span>' for k, v in _ROLES.items() if k in roles)
    return f'<div class="dg-legend">{keys}</div>' if keys else ''


def _graph_markup(lines, state):
    nodes, edges = _graph(lines, state)
    ordered = []

    def visit(group='', depth=0):
        for n in nodes.values():
            if n.group == group:
                ordered.append((n, depth))
                if n.kind == 'group':
                    visit(n.key, depth + 1)
    visit()
    if len(ordered) != len(nodes):
        raise ValueError('unreachable group')
    code = {node.key: f'{index:02d}' for index, (node, _) in enumerate(ordered, 1)}
    roles = {key: _role(n.label) if n.kind == 'node' else '' for key, n in nodes.items()}
    out = [_legend(roles.values()), '<div class="dg-window"><div class="dg-body"><div class="dg-rows">']
    for node, depth in ordered:
        n = code[node.key]
        badge = {'group': '分组', 'decision': '判断', 'store': '存储'}.get(node.kind)
        badge = f'<span class="dg-tag">{badge}</span>' if badge else ''
        out.append(f'<div class="dg-row dg-{node.kind}" data-no="{n}" data-level="{depth}"{_key(roles[node.key])}>'
                   f'<span class="dg-no">{n}</span><div class="dg-copy">{badge}'
                   f'<span class="dg-name">{_text(node.label)}</span>')
        for i, edge in enumerate(edges):
            if edge.start != node.key:
                continue
            target = code[edge.end]
            via = f'<span class="dg-via">{_text(edge.label)}</span>' if edge.label else ''
            out.append(f'<button type="button" class="dg-edge" data-seq="{i}" data-to="{target}" '
                       f'data-line="{edge.style}" disabled>{via}<span class="dg-tip">{_SIGNS[edge.style]} {target}</span></button>')
        out.append('</div></div>')
    out.append('</div></div></div>')
    return f'{len(nodes)} 项 · {len(edges)} 条连线', ''.join(out)


def _sequence_markup(lines):
    actors, events = _sequence(lines)
    code = {key: chr(65 + i) for i, key in enumerate(actors)}
    if len(actors) > 26:
        raise ValueError('too many participants')
    out = [_legend(role for _, role in actors.values()), '<div class="dg-actors">']
    for key, (name, role) in actors.items():
        out.append(f'<div data-no="{code[key]}"{_key(role)}><span class="dg-no">{code[key]}</span>'
                   f'<span class="dg-name">{_text(name)}</span></div>')
    out.append('</div><div class="dg-window"><div class="dg-body"><div class="dg-rows">')
    count = 0
    for event in events:
        if isinstance(event, str):
            out.append(event)
            continue
        start, end = code[event.start], code[event.end]
        if event.style == 'note':
            pair = '注 · ' + (start if start == end else f'{start}–{end}')
        else:
            pair = f'{start} {_SIGNS[event.style]} {end}' + (' (中断)' if event.style == 'stop' else '')
        out.append(f'<button type="button" class="dg-msg" data-no="{start}" data-to="{end}" data-line="{event.style}" '
                   f'data-seq="{count}" disabled><span class="dg-tip">{pair}</span>'
                   f'<span class="dg-via">{_text(event.label)}</span></button>')
        count += 1
    if not count:
        raise ValueError('empty sequence')
    out.append('</div></div></div>')
    return f'{len(actors)} 个参与方 · {count} 条记录', ''.join(out)


def diagram_html(raw, unique_id):
    """Return one self-contained figure. unique_id must be unique on its page."""
    if not re.fullmatch(r'[a-zA-Z0-9-]+', unique_id):
        raise ValueError(f'invalid figure id {unique_id!r}')
    header, *lines = [line.strip() for line in raw.splitlines() if line.strip()]
    try:
        if header == 'sequenceDiagram':
            kind = 'sequence'
            count, markup = _sequence_markup(lines)
        elif header == 'stateDiagram-v2' or re.fullmatch(r'flowchart\s+(?:LR|TD|TB)', header):
            kind = 'state' if header == 'stateDiagram-v2' else 'flow'
            count, markup = _graph_markup(lines, kind == 'state')
        else:
            raise ValueError(f'unsupported diagram type {header}')
    except ValueError as e:
        raise ValueError(f'{unique_id}: {e}') from e
    return (f'<figure id="{unique_id}" class="dg" data-dg="{kind}">'
            f'<figcaption><strong>{_TYPES[kind]}</strong><span>本站整理 · {count}</span></figcaption>'
            f'{markup}</figure>')
