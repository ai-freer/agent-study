"""Small, offline Markdown reader for the formats present in docs/ and study/.

No Markdown HTML passes through. Internal links go through the site's route
resolver. Source IDs, formulas, comparisons and reference tables stay readable
without the experimental components.
"""
import html
import re
from urllib.parse import urlsplit
from diagrams import diagram_html

esc = html.escape
ID = r'(?<![\w-])(?:Anth-\d\d|OAI-\d\d|Goog-\d\d|DS-\d\d|MiniMax(?:-01)?)(?![a-zA-Z0-9-])'
# A Chinese character next to an ID is common and is not an identifier boundary.
ID = ID.replace(r'\w-', 'A-Za-z0-9_-')
ITEM = re.compile(r'^( *)(-|\d+\.) +(.+)')
CELL = re.compile(r'\x60[^\x60]+\x60|(?<!\\)\$[^$\n]+(?<!\\)\$|\\\||\|')
TOKEN = re.compile(
    r'(?P<code>\x60[^\x60\n]+\x60)|(?P<break><br\s*/?>)|'
    r'(?P<link>\[(?P<label>[^\]\n]+)\]\((?P<href>(?:[^\s()\n]|\([^()\n]*\))+)(?:\s+"[^"]*")?\))|'
    r'(?P<bolditalic>\*\*\*(?!\s)(?:[^*\n]|\*(?!\*\*))+?\*\*\*)|'
    r'(?P<bold>\*\*(?!\s)(?:[^*\n]|\*(?!\*))+?\*\*)|'
    r'(?P<plainurl><?https?://[a-zA-Z0-9][a-zA-Z\d./:%&+?=@_#~!*,$;\-]*(?:\([\w._-]+\))?>?)|'
    r'(?P<math>(?<!\\)\$\$?[^$\n\u4e00-\u9fff\x60]+(?<!\\)\$\$?)|'
    r'(?P<id>'+ID+r')|(?P<italic>(?<![*\w])\*(?!\s)[^*\n]+\*(?!\*))|(?P<escaped>\\[$|*])')
MATH = dict(zip(
    'alpha beta gamma Gamma delta Delta theta Lambda tau pi infty varepsilon Sigma sigma omega Xi rho eta kappa mu varphi '
    'circ in times cdot sum to rightharpoonup top forall Rightarrow models langle rangle bot cup mid ll parallel '
    'coloneqq partial varnothing prec dots vdash simeq ge le ell'.split(),
    'αβγΓδΔθΛτπ∞εΣσωΞρηκμφ∘∈×·∑→⇀⊤∀⇒⊨⟨⟩⊥∪∣≪∥≔∂∅≺…⊢≃≥≤ℓ'))
MATH.update(log='log', max='max', left='', right='', **{'%': '%', '!': '', ' ': ' ', ',': ' '})


def math_html(tex):
    """Emit MathML rather than loading a font/runtime over the network."""
    tokens = re.findall(r'\\(?:[a-zA-Z]+|.)|\d+(?:\.\d+)?|\S', tex.strip('$'))
    def group():
        out = []
        while tokens and tokens[0] != '}':
            base = term()
            mods = {}
            while len(tokens) >= 2 and tokens[0] in '_^':
                marker = tokens.pop(0)
                mods[marker] = term()
            if mods:
                tag = 'msubsup' if len(mods) == 2 else 'msub' if '_' in mods else 'msup'
                base = '<'+tag+'>'+base+mods.get('_','')+mods.get('^','')+'</'+tag+'>'
            out.append(base)
        if tokens:
            tokens.pop(0)
        return '<mrow>'+''.join(out)+'</mrow>'
    def term():
        if not tokens:
            return '<mrow/>'
        t = tokens.pop(0)
        if t == '{':
            return group()
        if t == r'\frac':
            return '<mfrac>'+term()+term()+'</mfrac>'
        if t in (r'\bar', r'\hat'):
            return '<mover>'+term()+'<mo>'+('¯' if t == r'\bar' else '^')+'</mo></mover>'
        if t == r'\xrightarrow':
            return '<mover><mo>→</mo>'+term()+'</mover>'
        if t in (r'\mathrm',r'\mathcal',r'\mathfrak',r'\mathsf',r'\mathbb',r'\text',r'\mathbf'):
            variant = {'mathfrak':'fraktur', 'mathbb':'double-struck', 'mathcal':'script',
                       'mathbf':'bold', 'mathsf':'sans-serif'}.get(t[1:], 'normal')
            return f'<mstyle mathvariant="{variant}">'+term()+'</mstyle>'
        value = MATH.get(t[1:], t) if t.startswith('\\') else t
        tag = 'mn' if value[:1].isdigit() else 'mi' if value.isalpha() else 'mo'
        return f'<{tag}>{esc(value)}</{tag}>' if value else ''
    result = '<math xmlns="http://www.w3.org/1998/Math/MathML">'+group()+'</math>'
    return '<span class="formula'+(' display' if tex.startswith('$$') else '')+'">'+result+'</span>'


def plain(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]*>', ' ', s))).strip()


def remote(url):
    """Only allow explicit, public web references. No loading embeds or remote code."""
    parsed = urlsplit(url)
    if (parsed.scheme not in ('http','https') or not parsed.hostname or
            parsed.username or parsed.password or re.search(r'[\\\x00-\x20<>"\x60]',url) or
            '.' not in parsed.hostname or re.fullmatch(r'[\d.:]+',parsed.hostname) or
            parsed.hostname.endswith(('.local','.internal','.example','.test','.invalid'))):
        return ''
    return url


def cells(line):
    s = line.strip()[1:-1]
    start, result = 0, []
    for m in CELL.finditer(s):
        if m[0] == '|':
            result.append(s[start:m.start()].strip())
            start = m.end()
    return [re.sub(r'\x60[^\x60]+\x60', lambda m: m[0].replace(r'\|', '|'), c) for c in result+[s[start:].strip()]]


class Markup:
    def __init__(self, key, resolve, ids):
        self.key = key
        self.resolve = resolve
        self.ids = ids
        self.figures = 0
        self.tables = 0

    def inline(self, text, links=True):
        out, pos = [], 0
        for m in TOKEN.finditer(text):
            out.append(esc(text[pos:m.start()]))
            pos = m.end()
            s, kind = m[0], m.lastgroup
            if kind == 'break':
                out.append('<br>')
            elif kind == 'escaped':
                out.append(esc(s[1:]))
            elif kind == 'bolditalic':
                out.append('<strong><em>'+self.inline(s[3:-3],links)+'</em></strong>')
            elif kind in ('bold','italic'):
                tag, n = ('strong',2) if kind=='bold' else ('em',1)
                out.append(f'<{tag}>'+self.inline(s[n:-n],links)+f'</{tag}>')
            elif kind == 'math':
                out.append(math_html(s))
            elif kind in ('code','id'):
                value = s.strip(chr(96))
                sid = 'MiniMax' if value == 'MiniMax-01' else value
                if links and sid in self.ids and sid != self.key:
                    out.append(f'<a class="source-id" href="#source/{sid}">{esc(value)}</a>')
                elif kind == 'code':
                    out.append('<code>'+esc(value)+'</code>')
                else:
                    out.append(esc(value))
            else:
                if kind == 'link':
                    label, href = m['label'], m['href']
                else:
                    href = s.strip('<>').rstrip('.,;:')
                    pos -= len(s.strip('<>'))-len(href)
                    label = href
                url = remote(href) if href.startswith(('https://','http://')) else ''
                if kind == 'plainurl':
                    # Keep long resource URLs available on the link itself.
                    caption = esc(urlsplit(url).netloc.removeprefix('www.')) if url and links else esc(label)
                else:
                    caption = self.inline(label,False)
                if not links:
                    out.append(caption)
                elif url:
                    out.append(f'<a class="outbound" target="_blank" rel="noopener noreferrer" href="{esc(url)}" title="{esc(url)}">{caption}<span aria-hidden="true"> ↗</span></a>')
                elif href.startswith(('https://','http://')):
                    out.append(esc(label))
                else:
                    out.append(self.resolve(href,caption))
        out.append(esc(text[pos:]))
        return ''.join(out)

    def table(self, lines):
        self.tables += 1
        def row(tag, line, width=0):
            items = cells(line)
            if width and len(items) != width:
                raise ValueError(f'{self.key}: {self.tables} table width {width} vs {len(items)} {line[:90]}')
            content = ''.join('<'+tag+(' scope="col"' if tag=='th' else '')+'>'+self.inline(value)+'</'+tag+'>' for value in items)
            return '<tr>'+content+'</tr>'
        columns = cells(lines[0])
        head = row('th',lines[0])
        body = ''.join(row('td',v,len(columns)) for v in lines[2:])
        return (f'<div class="data-table" id="table-{self.tables}"><div class="tablewrap" tabindex="0" role="region" aria-label="数据表">'
                f'<table><thead>{head}</thead><tbody>{body}</tbody></table></div></div>')

    def render(self, text):
        lines = [s.rstrip() for s in text.strip('\n').splitlines()]
        return '\n'.join(self.blocks(lines))

    def fenced_block(self, opening, lines):
        indent = opening[:len(opening) - len(opening.lstrip())]
        code = []
        while lines and lines[0].strip() != '```':
            code.append(lines.pop(0).removeprefix(indent))
        if not lines:
            raise ValueError(self.key+' unclosed code')
        lines.pop(0)
        body = '\n'.join(code)
        if opening.strip()[3:] == 'mermaid':
            self.figures += 1
            return diagram_html(body, f'dg-{self.key}-{self.figures}')
        return '<pre tabindex="0"><code>'+esc(body)+'</code></pre>'

    def listing(self, lines):
        indent, marker, _ = ITEM.match(lines[0]).groups()
        tag = 'ul' if marker == '-' else 'ol'
        attr = f' start="{int(marker[:-1])}"' if tag == 'ol' and marker != '1.' else ''
        out = []
        while lines:
            m = ITEM.match(lines[0])
            if m and len(m[1]) > len(indent):
                out.append(self.listing(lines))
            elif m and m[1] == indent and (m[2]=='-') == (tag=='ul'):
                lines.pop(0)
                if out:
                    out.append('</li>')
                out.append('<li>'+self.inline(m[3]))
            elif not m and lines[0].startswith(indent+'  ') and lines[0].strip():
                continuation = lines.pop(0)
                if continuation.lstrip().startswith('```'):
                    out.append(self.fenced_block(continuation, lines))
                else:
                    out.append('<br>'+self.inline(continuation.lstrip()))
            elif not lines[0] and len(lines)>1 and ITEM.match(lines[1]):
                lines.pop(0)
            else:
                break
        return f'<{tag}{attr}>'+''.join(out)+f'</li></{tag}>'

    def blocks(self, lines):
        while lines:
            line = lines[0]
            s = line.strip()
            if s.startswith('|') and len(lines)>1 and re.fullmatch(r'[\s:|\-]+',lines[1]) and '|' in lines[1]:
                table = []
                while lines and lines[0].lstrip().startswith('|'):
                    table.append(lines.pop(0).strip())
                yield self.table(table)
            elif ITEM.match(line):
                yield self.listing(lines)
            elif s.startswith('>'):
                quote = []
                while lines and lines[0].lstrip().startswith('>'):
                    quote.append(lines.pop(0).lstrip()[1:].lstrip(' '))
                yield '<blockquote>'+''.join(self.blocks(quote))+'</blockquote>'
            else:
                lines.pop(0)
                if not s or s in ('---','***'):
                    continue
                if s.startswith('```'):
                    yield self.fenced_block(line, lines)
                elif s in ('<details>', '</details>'):
                    yield s
                elif s.startswith('<summary>') and s.endswith('</summary>'):
                    yield '<summary>'+self.inline(s[9:-10])+'</summary>'
                elif s.startswith('#'):
                    yield '<h4>'+self.inline(s.lstrip('# '))+'</h4>'
                else:
                    yield '<p>'+self.inline(s)+'</p>'
