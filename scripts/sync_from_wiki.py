#!/usr/bin/env python3
"""Sync Agent study’s 67 core sources, supplementary reports, and derived documents from Wiki."""
import hashlib, json, os, re, sys
from datetime import datetime
from pathlib import Path
from urllib.parse import unquote

WIKI = Path('/Users/danielpan/Library/Mobile Documents/iCloud~md~obsidian/Documents/Wiki')
PROJ = Path(__file__).resolve().parent.parent

ANTH_20_DIR = WIKI / '01-raw/web/anthropic-agents-20'
CAL_28_DIR = WIKI / '01-raw/web/agent-engineering-calibration-2026'
DS_DIR = WIKI / '01-raw/web/deepseek-agent-2026'
DS_EXISTING = WIKI / '01-raw/wechat/deepseek-super-agent-architecture'
SUPPLEMENTS_DIR = WIKI / '01-raw/web/agent-study-supplements'

RAW_DIR = PROJ / 'raw'
ANTH_OUT = RAW_DIR / 'anthropic'
OAI_OUT = RAW_DIR / 'openai'
GOOG_OUT = RAW_DIR / 'google-cloud'
DOCS_OUT = PROJ / 'docs'

CATALOGUE = '00-核心资料索引.md'

# Reading copies have stable names. Wiki filenames and historical manifests stay intact.
DOC_MAP = {
    '02-knowledge/syntheses/agent-design-and-engineering-panoramic-treatise-2026': '01-全景全书.md',
    '02-knowledge/syntheses/agent-product-and-ux-design-playbook-2026': '02-产品精要.md',
    '02-knowledge/syntheses/agent-engineering-and-production-playbook-2026': '03-工程精要.md',
    '03-index/Agent 设计与工程核心资料池': CATALOGUE,
    '03-index/Anthropic Agent 工程 26 篇': '专题/Anthropic-工程导读.md',
    '03-index/DeepSeek Agent 精读索引': '专题/DeepSeek-精读索引.md',
    '02-knowledge/syntheses/deepseek-agent-design-and-engineering-2026': '专题/DeepSeek-设计与工程.md',
    '02-knowledge/syntheses/deepseek-agent-integration-2026': '归档/DeepSeek-合并记录.md',
    '03-index/Agent 设计与工程全景体系（三巨头 48 篇）': '归档/三家48篇旧索引.md',
}
MINIMAX = '02-knowledge/syntheses/minimax-code-harness-efficiency-study-2026'
SUPPLEMENT_DOCS = {MINIMAX: '专题/MiniMax-效率研究.md'}

def digest(data):
    return hashlib.sha256(data).hexdigest()


def require(ok, message):
    if not ok:
        raise ValueError(message)


def local_link(target, doc_map, current):
    path, separator, anchor = unquote(target).partition('#')
    path = path.removesuffix('.md')
    if path in doc_map:
        dest = 'docs/' + doc_map[path]
    elif path in raw_links:
        dest = raw_links[path]
    else:
        require(not (WIKI / path).is_relative_to(DS_DIR) and not (WIKI / path).is_relative_to(DS_EXISTING),
                f'DeepSeek 文内引用未登记 {target}')
        return None
    url = os.path.relpath(dest, Path(current).parent).replace(os.sep, '/')
    if not url.startswith('../'):
        url = './' + url
    return (url + separator + anchor).replace(' ', '%20')


def convert_doc_text(body, doc_map, current):
    def wikilink(match):
        raw = match.group(1).replace(r'\|', '|')
        target, _, label = raw.partition('|')
        target = target.strip()
        label = label.strip() or target.split('/')[-1]
        url = local_link(target, doc_map, current)
        return f'[{label}]({url})' if url else f'{label}（仅 Wiki）'

    def relative(match):
        url = local_link(match.group(1), doc_map, current)
        return '](' + url + ')' if url else match.group(0)

    body = re.sub(r'\[\[([^\]]+)\]\]', wikilink, body)
    body = re.sub(r'\]\((?:\.\./)*((?:01-raw|02-knowledge|03-index)/[^)]+)\)', relative, body)
    body = body.replace('01-raw/web/anthropic-agents-20/', 'raw/anthropic/')
    return body.replace('01-raw/web/agent-engineering-calibration-2026/', 'raw/anthropic/')


def reading_guide():
    return f"""# Agent 设计与工程 · 阅读指南

[核心资料索引](./{CATALOGUE})

| 书 | 适合解决的问题 | 贯穿案例 |
|---|---|---|
| [01　全景全书](./01-全景全书.md) | 如何分工、管理上下文、判断哪些步骤值得保留 | 一次中断的技术研究 |
| [02　产品精要](./02-产品精要.md) | 用户改口后哪些结果作废，什么时候需要再次确认 | 新品试用复盘 |
| [03　工程精要](./03-工程精要.md) | 服务恢复后如何避免重发，怎样验证上线条件 | 一张发了两次通知的售后工单 |

## 专题阅读

- **Anthropic**　[工程导读](./专题/Anthropic-工程导读.md)按问题串起 26 篇文章。
- **DeepSeek**　从[设计与工程](./专题/DeepSeek-设计与工程.md)理解设计取舍，按[精读索引](./专题/DeepSeek-精读索引.md)回查论文、实验和原型。
- **MiniMax**　[效率研究](./专题/MiniMax-效率研究.md)讨论能否在保证质量的前提下节省算力和人的时间。

## 归档

[三家 48 篇旧索引](./归档/三家48篇旧索引.md) · [DeepSeek 合并记录](./归档/DeepSeek-合并记录.md)
"""


def source_index(body):
    """Keep the four Wiki source groups intact and separate the final supplement."""
    _, heading, catalogue = body.partition('## 原文直达')
    core, divider, tail = catalogue.partition('## 补充报告与口径沿革')
    require(heading and divider, '未找到资料池的原文或补充标题，请核对 Wiki')
    reports = '\n'.join(line for line in tail.splitlines()
                        if line.startswith('- ') and '../raw/supplements/' in line)
    checksums = next((line for line in tail.splitlines() if 'manifest.json)' in line), '')
    core = re.sub(r'^### (Anthropic|OpenAI|Google Cloud|DeepSeek) · .+$',
                  r'## \1', core, flags=re.M)
    return f"""# 核心资料索引

[阅读指南](./README.md) · [全景全书](./01-全景全书.md) · [产品精要](./02-产品精要.md) · [工程精要](./03-工程精要.md)

四家共 **67 份核心资料**，另列 [MiniMax 补充报告](#补充资料)。DeepSeek 的 9 篇原型文档分别计数，DSH 手册按 1 套计。

点中文标题读原文，点数字跳到相应读本的小节。**4.2** 表示第 4 章第 2 节。**≈** 表示主题相关，精要未直接标注这份资料的编号。

[Anthropic · 26](#anthropic)　[OpenAI · 14](#openai)　[Google Cloud · 8](#google-cloud)　[DeepSeek · 19](#deepseek)

{checksums}

{core.strip()}

## 补充资料

{reports.strip()}
"""


def reading_copy(body, current):
    """Only adapt navigation for the portable edition. Keep the books' chapters intact."""
    if current == 'docs/' + CATALOGUE:
        return source_index(body)
    title, _, rest = body.strip().partition('\n')
    home = '../README.md' if current.count('/') == 2 else './README.md'
    if current == 'docs/01-全景全书.md':
        rest = re.sub(r'^> - (偏向产品|偏向工程|原文入口).*\n', '', rest, flags=re.M)
        # The trailing Wiki-only list contains vault IDs, not portable reading links.
        marker = '## 配套精要与库内常青卡片导航'
        if marker in rest:
            main, extra = rest.split(marker, 1)
            if all(not line or line.startswith(('- ', '  - ')) for line in extra.splitlines()):
                rest = main.rstrip().removesuffix('---').rstrip()
        rest = rest.replace('三书归入方案与差异对照','三书合并记录')
    elif current == 'docs/专题/Anthropic-工程导读.md':
        rest = re.sub(r'^> \*\*跨厂商校准[^\n]+\n(?:> - [^\n]+\n)+\n?', '', rest, flags=re.M)
    elif current == 'docs/专题/DeepSeek-精读索引.md':
        rest = rest.replace('跨厂商对照与三书归入方案','合并记录').replace('解释哪些判断需要改','记录了当时的编辑取舍')
    elif current == 'docs/归档/三家48篇旧索引.md':
        rest = re.sub(r'^> \*\*双轨维护说明.*\n', '', rest, flags=re.M)
        rest = re.sub(r'\n{3,}', '\n\n', rest)
    elif current == 'docs/归档/DeepSeek-合并记录.md':
        title = '# DeepSeek 材料合并记录'
    rest = rest.strip().replace('三书合并与对照', '三书合并记录')
    rest = rest.replace('[四家核心资料池](', '[核心资料索引](')
    nav = f'[阅读指南]({home})'
    if current.startswith('docs/归档/'):
        nav += '　·　历史材料，当前版本以阅读指南为准。'
    if current == 'docs/01-全景全书.md':
        nav += f'　·　[核心资料索引](./{CATALOGUE})　·　[产品精要](./02-产品精要.md)　·　[工程精要](./03-工程精要.md)'
    return f'{title}\n\n{nav}\n\n{rest.strip()}\n'


BOOKS = ('01-全景全书.md', '02-产品精要.md', '03-工程精要.md')


def link_sections(files, entries):
    """Add cross-book navigation to the portable edition without rewriting Wiki headings."""
    # Cells list numbered sections. / adds a short caption and ≈ marks a thematic link.
    rows = Path(__file__).with_name('source_sections.tsv').read_text(encoding='utf-8').splitlines()
    labels = [name[3:-3] for name in BOOKS]
    require(rows[0].split('\t') == ['编号', *labels], '章节对照表的列与读本不符')
    routes = {}
    for row in rows[1:]:
        key, *columns = row.split('\t')
        require(key not in routes and len(columns) == len(BOOKS), f'章节对照表有重复或缺列 {key}')
        routes[key] = columns
    require(routes.keys() == {e['id'] for e in entries} | {'MiniMax'}, '章节对照表有缺项或未知编号')

    for book, name in enumerate(BOOKS):
        path = 'docs/' + name
        targets = {}
        needed = set()
        for key, columns in routes.items():
            targets[key] = {}
            for item in columns[book].split():
                number, _, caption = item.lstrip('≈').partition('/')
                related = item.startswith('≈')
                require(number not in targets[key] and (not related or caption),
                        f'{name} 章节对照格式不符 {key} {item}')
                targets[key][number] = (related, caption)
                needed.add(number)
            require(targets[key], f'{name} 缺少章节 {key}')

        # Use short anchors so punctuation and math in headings have no effect.
        headings = {}
        chapter = None
        output = []
        for line in files[path].decode().splitlines(keepends=True):
            if line.startswith('## '):
                heading = re.match(r'^## 第?(导言|[一二三四五六七八九十]+|[0-9]+)', line)
                require(heading, f'{name} 缺少章号 {line}')
                part = heading.group(1)
                chinese = '导言 一 二 三 四 五 六 七 八 九 十 十一'.split()
                chapter = int(part) if part.isdigit() else chinese.index(part)
                number = str(chapter)
            elif line.startswith('### '):
                section = re.match(r'^### (\d+)\.(\d*) ', line)
                require(section and chapter is not None, f'{name} 找不到小节序号 {line}')
                major, minor = section.groups()
                # 产品精要 uses 一、二、… with section numbers starting at 1 in each chapter.
                number = f'{chapter}.{major}' if book == 1 else f'{major}.{minor}'
                require((not minor if book == 1 else minor and int(major) == chapter),
                        f'{name} 章号与小节号不符 {line}')
            else:
                output.append(line)
                continue
            if number in needed:
                require(number not in headings, f'{name} 重复小节 {number}')
                anchor = 'sec-' + number.replace('.', '-')
                title = line.split(' ', 1)[1].strip().replace('"', '”')
                headings[number] = anchor, title
                output.append(f'<a id="{anchor}" name="{anchor}"></a>\n')
            output.append(line)
        require(needed == headings.keys(), f'{name} 章节不存在 {needed - headings.keys()}')
        files[path] = ''.join(output).encode()

        for key, sections in targets.items():
            links = []
            for number, (related, caption) in sections.items():
                anchor, title = headings[number]
                label = number
                if '.' not in number:
                    label = '导言' if number == '0' else f'第{number}章'
                if related:
                    label = '≈' + label
                elif caption:
                    label += ' ' + caption
                link = f'[{label}](./{name}#{anchor} "{title}")'
                links.append(link + (f'<br>{caption}' if related else ''))
            routes[key][book] = (' · ' if key == 'MiniMax' else ' ').join(links)

    index = 'docs/' + CATALOGUE
    core, divider, supplement = files[index].decode().partition('## 补充资料')
    require(divider and 'MiniMax' in supplement, '未找到 MiniMax 补充报告')
    output = []
    seen = set()
    for line in core.splitlines():
        if line.startswith('| 编号 |'):
            line = '| 编号 | 中文标题 | 一句话核心观点 | ' + ' | '.join(labels) + ' |'
        elif line.startswith('|---'):
            line = '|---|---|---|---|---|---|'
        elif line.startswith('| ') and '](../raw/' in line:
            fields = line[2:-2].split(' | ')
            key = re.sub('<[^>]+>', '', fields[0])
            require(key in routes and key not in seen and len(fields) in (3, 4), f'索引行不符 {key}')
            if len(fields) == 4:
                old_chapters = set(re.findall(r'\d+', fields[3]))
                chapters = set(re.findall(r'#sec-(\d+)', routes[key][0]))
                require(old_chapters <= chapters, f'{key} 遗漏 Wiki 已列出的全书章节')
            seen.add(key)
            line = '| ' + ' | '.join(fields[:3] + routes[key]) + ' |'
        output.append(line)
    require(seen == routes.keys() - {'MiniMax'}, '索引有资料未匹配三书章节')
    output.extend([divider, '', supplement.strip(), '', '| 读本 | 对应小节 |', '|---|---|'])
    for label, links in zip(labels, routes['MiniMax']):
        output.append(f'| {label} | {links} |')
    files[index] = ('\n'.join(output) + '\n').encode()


raw_links = {}


def collect_supplements(files, doc_map):
    source_manifest = (SUPPLEMENTS_DIR / 'manifest.json').read_bytes()
    catalog = json.loads(source_manifest)
    require(catalog['scope'] in ('supplemental-research-outside-core-48', 'supplemental-research-outside-core-67'), '补充资料范围不匹配')
    files['raw/supplements/manifest.json'] = source_manifest
    records = []
    seen_ids = set()
    for entry in catalog['reports']:
        relative = Path(entry['file'])
        require(not relative.is_absolute() and '..' not in relative.parts and relative.suffix == '.pdf', relative)
        source = SUPPLEMENTS_DIR / relative
        require(source.resolve().is_relative_to(SUPPLEMENTS_DIR), source)
        pdf = source.read_bytes()
        require(pdf.startswith(b'%PDF-') and len(pdf) == entry['bytes'] and digest(pdf) == entry['sha256'],
                f'补充报告正文校验失败 {source}')
        target = 'raw/supplements/' + relative.as_posix()
        require(target not in files and entry['id'] not in seen_ids, f'重复补充来源 {entry["id"]}')
        seen_ids.add(entry['id'])
        files[target] = pdf
        raw_links[str(source.relative_to(WIKI))] = target

        analysis = Path(entry['analysis_wiki_path'])
        project_doc = Path(entry['analysis_project_name'])
        require(analysis.parts[:2] == ('02-knowledge', 'syntheses') and '..' not in analysis.parts
                and analysis.suffix == '.md', analysis)
        require(len(project_doc.parts) == 1 and project_doc.suffix == '.md', project_doc)
        wiki_doc = analysis.with_suffix('').as_posix()
        # Supplement source manifests may contain the older flat filename.
        output = SUPPLEMENT_DOCS.get(wiki_doc, '专题/' + project_doc.name)
        require(wiki_doc not in doc_map and output not in doc_map.values(),
                f'重复研究稿 {project_doc}')
        doc_map[wiki_doc] = output
        records.append({
            'id': entry['id'],
            'wiki_path': str(source.relative_to(WIKI)),
            'project_path': target,
            'url': entry['source_url'],
            'pages': entry['pages'],
            'bytes': len(pdf),
            'file_sha256': digest(pdf),
            'analysis_project_path': 'docs/' + output,
        })
    return records


def collect_deepseek(files):
    """Record source units separately from their local media and handbook chapters."""
    manifest = DS_DIR / 'manifest.json'
    data = manifest.read_bytes()
    catalog = json.loads(data)
    dest = 'raw/deepseek/manifest.json'
    files[dest] = data
    raw_links[manifest.relative_to(WIKI).as_posix()] = dest
    paths = {}
    for item in catalog['files']:
        path = item['wiki_path']
        source = WIKI / path
        require(source.relative_to(WIKI).as_posix() == path and '..' not in source.parts, path)
        if source.is_relative_to(DS_DIR):
            root, prefix = DS_DIR, 'raw/deepseek/'
        else:
            root, prefix = DS_EXISTING, 'raw/deepseek/wechat/' + DS_EXISTING.name + '/'
        require(source.resolve().is_relative_to(root), f'DeepSeek 来源路径越界 {source}')
        target = prefix + source.relative_to(root).as_posix()
        require(target not in files and path not in paths, f'DeepSeek 重复文件 {path}')
        data = source.read_bytes()
        require(len(data) == item['bytes'] and digest(data) == item['sha256'],
                f'DeepSeek 原件校验失败 {path}')
        if source.suffix == '.pdf':
            require(data.startswith(b'%PDF-'), f'PDF 文件头错误 {path}')
        files[target] = data
        paths[path] = target
        raw_links[path.removesuffix('.md')] = target

    records = []
    for entry in catalog['sources']:
        path = entry['wiki_path']
        require(path in paths and digest(files[paths[path]]) == entry['sha256'],
                f'DeepSeek 索引与文件不符 {path}')
        records.append(dict(vendor='DeepSeek', id=entry['id'], title=entry['title'],
                            project_path=paths[path], wiki_path=path, url=entry['url'],
                            bytes=len(files[paths[path]]), file_sha256=entry['sha256']))
    require({r['id'] for r in records} == {f'DS-{i:02d}' for i in range(1, 20)}
            and len(records) == len({r['wiki_path'] for r in records}) == 19,
            'DeepSeek 文献编号缺失或重复')
    return records


def build():
    raw_links.clear()
    files, records, assets = {}, [], {}
    for folder, target in [(ANTH_20_DIR, 'raw/anthropic/manifest-01-20.json'),
                           (CAL_28_DIR, 'raw/manifest-calibration-28.json')]:
        data = (folder / 'manifest.json').read_bytes()
        entries = json.loads(data)['articles']
        raw_links[(folder / 'manifest.json').relative_to(WIKI).as_posix()] = target
        # Preserve the source manifest, including the original Wiki filenames.
        files[target] = data
        for entry in entries:
            name = entry['file']
            src = folder / name
            if name.startswith('oai-'):
                vendor, prefix, sub, num = 'OpenAI', 'OAI', 'openai', name[4:6]
            elif name.startswith('goog-'):
                vendor, prefix, sub, num = 'Google Cloud', 'Goog', 'google-cloud', name[5:7]
            else:
                name = re.sub('^anth-', '', name)
                vendor, prefix, sub, num = 'Anthropic', 'Anth', 'anthropic', name[:2]
            dest = f'raw/{sub}/{name}'
            source = str(src.relative_to(WIKI))
            raw_links[source[:-3]] = dest
            data = src.read_bytes()
            header, article = data.decode().split('---\n\n', 1)
            body = article.split('\n\n', 2)[2]
            h = digest(body.encode())
            require(h == entry['content_hash'] and f'content_hash: {h}' in header, f'正文校验失败 {src}')
            require(entry['url'] in header and 'completeness: full' in header, source)
            files[dest] = data
            records.append(dict(vendor=vendor, id=f'{prefix}-{num}', project_path=dest,
                                wiki_path=source, url=entry['url'], bytes=len(data),
                                words=len(article.split()), body_words=len(body.split()),
                                content_hash=h, file_sha256=digest(data)))
            for asset in entry.get('assets', []):
                key = 'raw/anthropic/' + asset['path']
                binary = (folder / asset['path']).read_bytes()
                require(digest(binary) == asset['sha256'], key)
                files[key] = binary
                assets[key] = asset['sha256']
    expected = {f'{k}-{i:02d}' for k,n in [('Anth',26),('OAI',14),('Goog',8)] for i in range(1,n+1)}
    require({r['id'] for r in records} == expected and len(records)==48, '篇目编号缺失或重复')
    require(len({r['url'] for r in records}) == 48 and len(assets)==104, '来源重复或附件缺失')
    deepseek = collect_deepseek(files)
    require(len({r['url'] for r in records + deepseek}) == 67, '四家资料来源重复')
    doc_map = DOC_MAP.copy()
    supplementary_reports = collect_supplements(files, doc_map)
    files['docs/README.md'] = reading_guide().encode()
    documents = {'docs/README.md': {'generated_by': 'scripts/sync_from_wiki.py'}}
    for key, name in doc_map.items():
        text = (WIKI / (key+'.md')).read_text(encoding='utf-8')
        dest = 'docs/' + name
        header, meta, body = text.split('---\n', 2)
        require(not header and dest not in files, f'文稿元数据或目标路径错误 {dest}')
        documents[dest] = {'wiki_path': key + '.md', 'wiki_frontmatter': meta}
        files[dest] = reading_copy(convert_doc_text(body, doc_map, dest), dest).encode()
    link_sections(files, records + deepseek)
    for rel, data in files.items():
        if rel.endswith('.md'):
            for link in re.findall(r'\]\(((?:\./|\.\./|assets/)[^#)]+)', data.decode()):
                # Upstream manuals retain links to repository code outside the archived selection.
                if rel.startswith(('raw/deepseek/handbook/', 'raw/deepseek/prototype/')) and link.startswith('../'):
                    continue
                path = (PROJ / rel).parent / unquote(link)
                require(str(path.resolve().relative_to(PROJ)) in files, f'断链 {rel} → {link}')
    def linked_files(body):
        return [(PROJ / 'docs' / unquote(href)).resolve().relative_to(PROJ).as_posix()
                for href in re.findall(r'\]\(((?:\./|\.\./)[^#)]+)', body)]

    guide = linked_files(files['docs/README.md'].decode())
    require(set(guide) == set(documents) - {'docs/README.md'} and guide.count('docs/' + CATALOGUE) == 1,
            '阅读指南应链接全部文稿，核心资料索引只保留一个入口')
    core, _, supplements = files['docs/' + CATALOGUE].decode().partition('## 补充资料')
    for section, entries in [(core, records + deepseek), (supplements, supplementary_reports)]:
        paths = [p for p in linked_files(section) if p.startswith('raw/') and not p.endswith('.json')]
        require(sorted(paths) == sorted(r['project_path'] for r in entries),
                '核心资料索引有重复、缺项或补充报告位置错误')
    manifest = dict(project='Agent study', wiki_root=str(WIKI),
                    counts=dict(total=len(records) + len(deepseek), anthropic=26, openai=14, google_cloud=8,
                                deepseek=len(deepseek), anthropic_assets=len(assets),
                                including_supplements=len(records) + len(deepseek) + len(supplementary_reports)),
                    word_count_method='Original 48 articles only. Whitespace split, including Markdown. words excludes YAML, body_words also excludes title and navigation.',
                    total_words=sum(r['words'] for r in records), body_words=sum(r['body_words'] for r in records),
                    articles=records + deepseek, assets=assets, supplementary_reports=supplementary_reports,
                    documents=documents,
                    file_hashes={k:digest(v) for k,v in files.items()})
    return files, manifest


def sync(check):
    files, m = build()
    path = RAW_DIR / 'MANIFEST_67.json'
    # On the first migration use the last 48-source snapshot to protect personal edits.
    previous = path if path.exists() else RAW_DIR / 'MANIFEST_48.json'
    require(previous.resolve().is_relative_to(PROJ) and path.resolve().is_relative_to(PROJ), '清单路径越界')
    old = json.loads(previous.read_bytes()) if previous.exists() else {}
    # During a path migration refuse to mask local edits at a former managed path.
    for rel in old.get('file_hashes', {}).keys() - files.keys():
        if rel.startswith('docs/'):
            old_doc = PROJ / rel
            require(old_doc.resolve().is_relative_to(DOCS_OUT), f'旧文稿路径越界 {rel}')
            if old_doc.exists():
                require(digest(old_doc.read_bytes()) == old['file_hashes'][rel],
                        f'旧文稿在本地改过，请先核对 {rel}')
    changed = []
    for rel, data in files.items():
        p = PROJ / rel
        require(p.resolve().is_relative_to(PROJ), f'路径越界 {p}')
        if p.exists():
            current = digest(p.read_bytes())
            if current == m['file_hashes'][rel]:
                continue
            require(current == old.get('file_hashes', {}).get(rel), f'本地文件已改动，请先核对 {p}')
        changed.append(rel)
    if check:
        require(not changed and dict(m, synced_at=old.get('synced_at')) == old, f'需同步 {changed} 或清单')
    elif changed or dict(m, synced_at=old.get('synced_at')) != old:
        for rel in changed:
            p = PROJ / rel
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(files[rel])
        m['synced_at'] = datetime.now().astimezone().isoformat(timespec='seconds')
        path.write_text(json.dumps(m, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    for rel,h in m['file_hashes'].items():
        require(digest((PROJ/rel).read_bytes()) == h, rel)
    print('CHECK OK' if check else 'SYNC OK', m['counts'], 'supplementary_reports', len(m['supplementary_reports']),
          'original_48_body_words', m['body_words'], 'changed', len(changed))


if __name__ == '__main__':
    if sys.argv[1:] not in ([], ['--check']):
        raise SystemExit('Usage: python3 scripts/sync_from_wiki.py [--check]')
    sync('--check' in sys.argv)
