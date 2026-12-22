"""Build the local, offline reading site. Only the reviewed learning layer is exported.

Run from the project root with 'python3 site/prepare.py'. For updated paper
editions rebuild the local images with scripts/build_study_media.py first.
The index stays small. Long reads and the full-text search index are separate
classic scripts so opening index.html directly works without a server.
"""
import csv
import hashlib
import html
import json
import posixpath
import re
import subprocess
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote

sys.dont_write_bytecode = True
from markup import Markup, esc, plain, cells  # noqa: E402
from paper_index import paper_media, validate_exhibit_rows  # noqa: E402

SITE = Path(__file__).resolve().parent
ROOT = SITE.parent
DOCS = ROOT / 'docs'
STUDY = ROOT / 'study'
BOOKS = ['全景全书', '产品精要', '工程精要']
AREAS = ['学习全集', '产品专题', '工程专题']
BOOK_PATHS = [f'docs/0{b+1}-{title}.md' for b, title in enumerate(BOOKS)]
MANIFEST = json.loads((ROOT / 'raw/MANIFEST_67.json').read_text())
CATALOG = (DOCS / '00-核心资料索引.md').read_text().splitlines()
LEDGER = json.loads((STUDY / 'data/corpus-ledger.json').read_text())['items']
ARTICLE_EDITS = json.loads((SITE / 'article-edits.json').read_text())
MEDIA = json.loads((SITE / 'local-media/index.json').read_text())
for _key, _edition in ARTICLE_EDITS.items():
    # The archive can also hold illustrations not reproduced in the reading edition.
    # All three consumers (card count, inline gallery links, viewer) share this order.
    if 'figures' in _edition:
        _keep = _edition['figures']
        _chosen = [item for item in MEDIA.get(_key, []) if item['file'] in _keep]
        if [item['file'] for item in _chosen] != _keep:
            raise ValueError(f'{_key} 请核对选用的原图和归档次序')
        MEDIA[_key] = _chosen
GUIDES = [
    ('vendors/01', 'vendor-1', 'Anthropic 的 Agent 工程演进', '从简单的工作流到长期任务，再看模型升级后哪些约束可以撤掉。'),
    ('vendors/02', 'vendor-2', 'OpenAI 从 Codex 到平台', '追踪循环、仓库规则、工单与评测怎样连成可交付的系统。'),
    ('vendors/03', 'vendor-3', 'Google Cloud 的企业 Agent 架构', '从数据的业务含义出发，区分设计建议、预览能力和生产证据。'),
    ('vendors/04', 'vendor-4', 'DeepSeek 从模型到运行时', '把 KV 缓存、插件生命周期、多人协作和真实交付分层核对。'),
    ('vendors/05', 'vendor-5', 'MiniMax 的效率标尺', '用同一套任务比较模型与 Harness，先分清 Token、费用和人的时间。'),
    ('synthesis/01', 'compare', '四家厂商的架构共识与分歧', '哪些做法已经相互印证？从九类架构问题入手，找出需要自己验证的分歧。'),
    ('synthesis/02', 'evolution', '2024–2026，哪些做法已经变了', '沿四个阶段重看旧建议，检查模型升级后哪些前提已经改变。'),
    ('synthesis/03', 'launch', '产品、工程与安全上线速查', '从委托范围、恢复和权限出发，用 24 项检查记录上线前还缺哪些证据。'),
    ('专题/Anthropic-工程导读','anthropic','Anthropic 工程导读','按问题串读 26 篇文章，找到构建第一个原型的起点。'),
    ('专题/DeepSeek-设计与工程','deepseek','DeepSeek 的 Agent 设计与工程','跟随一条需要确认的任务，检查委托、投递和恢复之间的约定。'),
    ('专题/DeepSeek-精读索引','deepseek-list','DeepSeek 阅读指南','对照文章、原型、论文和手册，区分产品主张与可检查的实现。'),
    ('专题/MiniMax-效率研究','minimax-guide','MiniMax Code 效率研究','按实验分母和对照基线研读报告，找出足以改变决策的证据。'),
]
PART_LABELS = {1:'原文在解决什么问题', 2:'架构与机制', 3:'实验、图表与证据',
               4:'产品与体验', 5:'工程实践', 6:'适用边界与未决问题', 8:'反例与练习', 9:'重读这篇文章'}
SUB_LABELS = {'3.1':'实验与关键指标', '3.2':'原文图表与案例', '3.3':'延伸阅读',
              '9.1':'哪些判断依然成立', '9.2':'哪些前提需要重测', '9.3':'跨厂商对读', '9.4':'回到最初的问题'}
RENAME = {'01-全景全书':'学习全集', '02-产品精要':'产品专题','03-工程精要':'工程专题',
          **dict(zip(BOOKS, AREAS)), '从一次中断读懂整本书':'从一次中断理解 Agent 的工作方式',
          '本地资产索引':'图表索引','本地原文':'站内精读', '本地附件路径':'原文附件',
          '三书':'相关章节', '本地附件':'原文附件','原始三书':'原有章节', '三书原文':'原有章节',
          '本地资产':'图表', '资产路径':'原图', '（带精确相对链接）':'',
          'Pass-1 精读底稿':'单篇精读','Pass 1 精读底稿':'单篇精读'}
# These cues distinguish the date printed on the archived document from a
# collection date, a related article's publication or a version estimate.
DATE_NOTES = {
    'OAI-06': ('归档标注', '归档元数据记为 4 月 6 日，收录正文抬头为 4 月 27 日，未据此推定首次发布日期。'),
    'OAI-07': ('归档标注', '标注日期为 4 月 16 日。12 月 19 日收录的正文已引用链接日期为 7 月 7 日的材料，无法据此判定修订时间。'),
    'OAI-14': ('同期文档', '这份文档没有单独标注日期，按 Agents API 发布期归类。'),
    'Goog-01': ('原文复核', '日期为文档标注的最近复核日，初次发布日期未注明。'),
    'Goog-02': ('原文更新', '页面未注明初次发布日期。原文标注 10 月 15 日更新，研究分期按 2026 年第一季度归档。'),
    'DS-14': ('PDF 题页', '论文首页标注 2025 年 12 月 2 日。资料总账登记为 12 月 1 日。'),
    'DS-15': ('PDF 题页', 'PDF 首页与资料清单均记为 2026 年 4 月 26 日。部分研读材料记作次日，arXiv 编号是 6 月批次。'),
    'DS-16': ('估算日期', '清单中的估算日期。PDF 未印提交日期，文件元数据显示 2026 年 8 月 26 日生成。'),
    'DS-18': ('PDF 题页', '论文 v1 题页标注 2026 年 9 月 19 日，资料清单登记为 10 月 15 日。'),
    'DS-19': ('手册归档', '持续更新的手册，以收录的版本为准。'),
    'MiniMax': ('预印本 v1', '日期对应英文预印本，图表和页码以项目收录的中文报告为准。'),
}


def sid(key):
    return 'MiniMax' if key == 'MiniMax-01' else key


def data(filename):
    return {sid(i['id']):i for i in json.loads((STUDY / f'data/{filename}.json').read_text())}


def chapter_url(b, n):
    return '#topic' if (b,n)==(1,6) else f'#learn/{b}/{n}'


def relative(path):
    return path.relative_to(ROOT).as_posix()


def handbook():
    doc = json.loads((ROOT/'raw/deepseek/handbook/manifest.json').read_text())
    result = {}
    for f in doc['files']:
        path = f['file']
        assert f['source_url'].startswith('https://github.com/'+doc['repository']+'/blob/'+doc['commit']+'/')
        result['raw/deepseek/handbook/'+path] = dict(title=f['title'] or path.rsplit('/',1)[-1],
            path=path.removeprefix('docs/'), url=f['source_url'])
    return result


def guides():
    for pattern, key, title, lead in GUIDES:
        path, = (DOCS if pattern.startswith('专题') else STUDY).glob(pattern+'*.md')
        category = '专题导读' if path.parent.name=='专题' else '厂商研究' if key.startswith('vendor-') else '跨厂商研究'
        yield relative(path),dict(key=key, title=title, lead=lead, group=category)


def sources():
    manifest = {e['id']: e for e in MANIFEST['articles']}
    manifest['MiniMax'], = MANIFEST['supplementary_reports']
    report, = json.loads((ROOT / 'raw/supplements/manifest.json').read_text())['reports']
    assert report['id'] == manifest['MiniMax']['id'] and report['sha256'] == manifest['MiniMax']['file_sha256']
    ledger = {sid(i['id']):i for i in LEDGER}
    pass1, pass2 = data('pass1-findings'), data('pass2-findings')
    assert set(pass1)==set(pass2)==set(ledger)==set(manifest)
    assert {relative(p) for p in STUDY.glob('articles/*/*.md')}=={i['output_path'] for i in LEDGER}
    rows = csv.reader((ROOT / 'scripts/source_sections.tsv').read_text().splitlines(), delimiter='\t')
    assert next(rows)[1:] == BOOKS
    for key, *columns in rows:
        item, meta = manifest.pop(key), ledger[key]
        assert meta['official_url'] == item['url'] and item['url'].startswith('https://')
        assert meta['raw_path'] == item['project_path'] and (ROOT/meta['raw_path']).exists()
        path = '../' + item['project_path']
        line, = [l for l in CATALOG if f']({path})' in l]
        title = re.search(r'\[([^]]+)\]\(', line)[1]
        summary = line.split('<br>')[1] if key == 'MiniMax' else line.split(' | ')[2]
        refs = [dict(book=b, section=x.lstrip('≈').split('/')[0], related=x.startswith('≈'))
                for b, column in enumerate(columns) for x in column.split()]
        text = (ROOT/meta['output_path']).read_text()
        front = text.split('\n---\n',1)[0]
        assert f'id: "{meta["id"]}"' in front and 'status: "pass2-complete"' in front
        reviewed = re.search(r'^pass2_calibrated_at: "([\d-]+)"',front,re.M)[1]
        domains = [v.split('-')[0] for v in pass1[key]['domains']]
        assert domains and all(re.fullmatch(r'D[1-9]', d) for d in domains)
        assert all(v in front for v in pass1[key]['domains'])
        dated, hint = DATE_NOTES.get(key,('原文发表',''))
        if meta['kind']=='prototype-spec':
            dated, hint = '原型同期', '固定版本 8c32a9dc，按配套文章 DS-02 的发布时间归类。'
        published = {'DS-14':'2025-12-02','DS-18':'2026-09-19','Goog-02':'2026-10-15'}.get(key, meta['published_at'][:10])
        assert re.fullmatch(r'\d{4}-\d\d-\d\d',published)
        en = meta['title_en']
        if en == title or key in ('DS-01','DS-02','DS-03'):
            en = ''
        yield dict(id=key, key=key, title=title, en=en, vendor=meta['vendor'], url=item['url'],
                   summary=summary, refs=refs, published=published, dateKind=dated, dateNote=hint,
                   reviewed=reviewed, domains=domains, era=meta['era'][:2], kind=meta['kind'],
                   pages=meta.get('pdf_pages'), media=len(MEDIA.get(key,[])))
    assert not manifest


def edit(text):
    text = text.replace('并按 [00-三书总账](./00-三书事实纠偏与补强分级总账.md) 完成口径校准','所用口径如下')
    text = text.replace('严禁写成全行业共识', '不能视为全行业共识')
    text = re.sub(r'^<a id="sec-.*?\n','',text,flags=re.M)
    text = re.sub(r' · \[三书合并记录\]\([^)]+\)', '', text)
    # File names in Markdown targets must remain intact until after resolution.
    text = re.sub(r'^(?:\[阅读指南\]|\[综合索引\]).*$', '', text, flags=re.M)
    text = re.sub(r' · \[[^]]*(?:总账|审计报告|备份|同步记录|合并记录)[^]]*\]\([^)]*\)', '', text)
    text = re.sub(r'(?m)^[^|\n]*(?:本地无独立拆图附件|无本地独立图片附件|本地无独立附件|本地原文未收录|未下载到本地|本地无独立图片附件|^.*?assets_count[:：]).*?[:：。] *$', '', text)
    text = re.sub(r'^(?:\*\*)?(?:现行摘要核对|原索引摘要核查|原索引摘要核对|原索引一句话|原有摘要核对|原有摘要校准|现行一句话|现行索引摘要|对现行摘要|现行索引的摘要|原有一句话).*$', '',text,flags=re.M)
    # Expose the incident timeline and defensive lessons without reproducing
    # executable probe commands, credential access examples or live endpoints.
    text = re.sub(r'\b(?:\d{1,3}\.){3}\d{1,3}\b','示例地址',text)
    text = re.sub(r'\x60(?:dig\s|nslookup\s|curl\s|cat\s+~/.aws|grep\s+\.env)[^\x60\n]*\x60', '受控测试请求', text)
    text = re.sub(r'(?<![\w])(?:\.\./)*(?:raw/|study/(?:data|extracts|articles)/)[^\x60\n]+(?=\x60)', lambda m:'收录版本'
                  if '](' not in m[0] and ')' not in m[0] and ' ' not in m[0] else m[0], text)
    return text


def names(content):
    for before, after in RENAME.items():
        content = content.replace(before,after)
    content = re.sub(r'（<code>assets_count: 0</code>）', '', content)
    content = content.replace('<code>assets_count: 0</code>','未收录独立原图')
    content = content.replace('已核查 <code>raw/</code> 全目录','已核查收录资料').replace('<code>raw/</code>','原文').replace('raw/ 亦未收录','原文集亦未收录')
    content = content.replace('Pass-2','本次复读').replace('Phase 4 全量回读','逐篇复读').replace('Phase 3','本次修订')
    content = re.sub(r'Pass[ -]1 (?:精读|阅读)', '初读', content)
    content = content.replace('Pass 1 阶段', '初读时').replace('且 Phase-2 所收录的', '且本站收录的').replace('Phase-2 ', '').replace('Phase 3 审校', '新版审校')
    return content.replace('Phase-3 与','综合研究与').replace('供 Phase 3 拷问四家宣称','核对厂商结论').replace('，直供三书升级与 Phase 4 全量回读','')


EXT_LINKS={e['url'] for e in json.loads((STUDY/'data/external-links-index.json').read_text())}

def study_part(raw, index, key):
    if index==3:
        # Only turn literal web addresses into active links in the cited resource table.
        before, marker, after = raw.partition('### 3.3 ')
        after=re.sub(r'\x60(https?://[^\x60 <>\n]+)\x60',
                     lambda m: '<'+m[1]+'>' if m[1] in EXT_LINKS else m[0],after)
        raw=before+marker+after
    if index==9:
        # Keep the cross-check questions. The obsolete drafting checklist and
        # proposed future widgets are replaced by current links and working labs.
        main, tail = re.split(r'^### 9\.4 .+\n', raw, flags=re.M)
        reminder = re.search(r'(?m)^(?:- )?(?:#### |\*\*)[^\n]*(?:Pass[ -]?1|跨篇复核|待复核|逐条解答)[^\n]*$',tail,re.I)
        if reminder:
            answers = re.split(r'(?m)^(?:- )?(?:#### |\*\*)(?:[二三]、)?(?:升级后|三书|互动|「一全两精」|跨厂综合)',tail[reminder.end():])[0].strip()
            if len(answers)>50 and '互动学习模块' not in answers:
                main += '\n### 9.4 回到最初的问题\n'+answers
        raw = main
    if key=='OAI-11' and key not in ARTICLE_EDITS:
        raw = re.sub(r'^### 2\.2 .+?(?=^### 2\.3 )',
            '### 2.2 为什么常规拦截没有结束事件\n\n系统分别记录了访问尝试、检测告警和任务状态。部分请求已被拦截，另一类出站行为仍在继续。复盘要查清三件事。实际生效的策略覆盖了哪些出口？告警是否有明确的处置人？执行环境何时真正停止？按下文时间线核对这三道防线。\n\n',
            raw, flags=re.M|re.S)
        if index==8:
            raw = re.split(r'^### .*小练习',raw,flags=re.M)[0]+'\n### 动手验证\n在本篇实验里改变发现、确认和停机的时间，核对值班人员收到告警以后，作业还运行了多久。'
    if index==8 and '<details>' not in raw:
        # Hide the answer, keeping the original counterexample and exercise.
        pattern = r'(?ms)^([ \t]*(?:[->] )?(?:\*\*)?(?:参考答案|答案|正确选项|正确答案|解析[:：])[^\n]*.*?)(?=^### |^- \*\*(?:可动手|动手|小练习)|\Z)'
        raw = re.sub(pattern, lambda m:'<details>\n<summary>查看答案与解析</summary>\n'+m[1].strip()+'\n</details>\n\n', raw, count=1)
    return edit(raw)


def split_heading(text, depth):
    """Yield lead text, followed by title/body pairs for literal Markdown headings."""
    pieces = re.split(r'^'+'#'*depth+r' (.+)\n',text,flags=re.M)
    return pieces[0],list(zip(pieces[1::2],pieces[2::2]))


def reading_corrections(key, chapter):
    """Correct only known text in the reading edition. Updates to the original
    must not be hidden by broad matches. Recheck the ledger on any revision.
    """
    if key == '0-1':
        # MiniMax Code pp. 26–28, F.2. The reversed roles are a separate run.
        chapter=chapter.replace('完整分组结果如下——**并不是任意混搭都能降本**：',
            '下面列出六组配对。相对成本按报告当时的 API 价格计算，得分取点估计。')
        chapter=chapter.replace('同步降配协调器，成本最低','在四组 M4 搭配 Flash 的方案中成本最低')
        chapter=chapter.replace('同族双降配，质量下降最明显','四组 M4 搭配 Flash 中均分最低')
        chapter=chapter.replace('| **角色反转反例**：DS-V4.1-Flash High 协调 + M4 High 执行 | **1.08×** | 0.654 | **反直觉惩罚**：行为分仅 68.0，**>94% Token 滞留 M4 执行端**；注：该反转组使用独立 M4 裁判端点，且 DS+DS 组合未补跑 BrowseComp |',
            '| DS-V4.1-Flash-1017 High + 同款执行器 | **0.18×**（2.28 元） | 0.658 | 沿用原在线评分，未补跑 BrowseComp 交付提取重评，口径未完全对齐 |\n\n'
            '**另看角色反转。** 报告第 27 页和附录 F.2 单列了以 DS-V4.1-Flash-1017 High 协调、M4 High 执行的结果。'
            '超过 94% 的 Token 落在执行端，成本为基准的 1.08 倍，任务均分 0.654，行为量表得分 68.0。该组使用独立 M4 裁判端点。')
        # DS-02 §§2.1, 7.1, 7.2. Distinguish units and the two experiments.
        chapter=chapter.replace('- **双层开销账本（§7.1）**：相对中性单会话基线，双层架构存在 **3.84×** 额外成本，紫线长尾约 **~50 min**——只有当并发多委托确实阻塞了人工注意力时才值得支付这笔协调税。',
            '- **调度实验（§7.1）**。在合成负载下，每组重复 5 次。双层方案与中性提示单会话相比，P95 完成时间从 29.5 分钟降至 15.7 分钟，读缓存量从 605 万增至 2,323 万 Token，约为原来的 3.84 倍。这个比例不能套在总费用上。')
        chapter=chapter.replace('- **Router 批处理压测与硬边界（§7.2）**：消息到达率从 `1 → 40 条/分` 时，批处理将单条响应从 `6.4s` 压降至 `1.6s`；设计铁律是 **Router 绝不配置 Bash 工具**，从权限上把高频分流层与代码执行层彻底隔离。',
            '- **Router 批处理（§7.2）**。另一次压测使用模拟 Worker。每分钟触发数从约 1 增至 40 时，每个决定分摊的推理时间从 6.4 秒降至 1.6 秒，这个数不能代替用户等待时间。§2.1 说 Router 可以不配备 Bash，具体能力由部署者决定。')
    if key == '0-2':
        # OAI-01 §§on stateless requests, OAI-08 §§4.5, 7.1 and DS-17 B.2.
        chapter=chapter.replace('相比无法在多轮间保留原始思维链的 Chat Completions，Responses API 通过 `previous_response_id`（或在零数据留存 ZDR 模式下通过 **`type=reasoning.encrypted_content`**）在轮次间无损延续专有推理状态，使推理模型的缓存利用率提升 **40%–80%**。无状态 ZDR 客户端须持久化解密密钥模型（Codex PR #642/#1641），并在回放时严格保持 `call_id` 配对与 `encrypted_content` 原样回填。',
            'OAI-08 §4.5 引用的内部基准中，Responses API 相对 Chat Completions 的缓存利用率提高了 **40%–80%**。这个结果不能直接外推到自己的工作量。可用 `previous_response_id` 延续会话。OAI-01 记载的 Codex 在无状态模式下选择另一条路径，客户端把先前的 `encrypted_content` 原样回传，由服务端解密。文中的 ZDR 场景由 OpenAI 保留解密密钥。工具请求和结果另按 `call_id` 配对。')
        chapter=chapter.replace('对比 `truncation: auto` 每轮触发全盘 Cache Miss，改用 **`retention_ratio: 0.7` 批量截断**可一次性腾出空间并保留后续轮次的前缀命中。',
            '超出上限后，`truncation: auto` 按需删掉旧消息，前缀频繁移动，容易失去缓存命中。**`retention_ratio: 0.7`** 是原文示例。一次多截一些可让接下来几轮的前缀更稳定，也可能提前丢掉关键历史。')
        chapter=chapter.replace('仅在触发清理时打破一次缓存，随后重建新前缀 | Anth-03 指出这是最安全、最低信息损耗的轻量化压缩手段',
            '修改历史结果可能让后续前缀失配，须看具体清理位置与复用次数 | Anth-03 将其列为较稳妥、改动较轻的压缩方法之一')
        chapter=chapter.replace('但跨脚手架实测出现**非单调响应**——调高 `b` 在部分编码脚手架（如配合 FrontierSWE v2 测试）上未必单调提分，上线前须在目标 Harness 上实测曲线拐点。',
            '附录 B.2 第 49 页图 11 在 DeepSWE v1.1 与 Terminal-Bench v2.1 上比较三种脚手架。每组从最低档到最高档，平均输出 Token 数都变多了，中间档位有时回落。下排中图从 75 到 80 的虚线就是一例。Pass@1 另看左轴实线。上线前要在目标 Harness 上分别实测质量和代价。')
    if key == '1-4':
        # OAI-11, Investigation and response. Durations must use the same origin.
        chapter=chapter.replace('该案从 10:02:11 触发 P0 告警、10:05:06 确认，直到 12:34:30 才由人工手动终止，总计历时 2 小时 44 分 07 秒',
            '09:50:23 本次调用发起，10:02:11 触发 P0 告警，10:05:06 人工确认，12:34:30 才终止。告警至终止为 2 小时 32 分 19 秒，从本次调用算起为 2 小时 44 分 07 秒')
    if key == '2-7':
        # DS-19 postmortem 0003, timeline, turn 4. Name both endpoints even
        # when the reader opens the acceptance table without the earlier case.
        chapter=chapter.replace('（防 3081 类替代实例假阳性）',
            '（复盘 0003 的目标是原页面 3081，替代实例 3334 返回 HTTP 200 不能证明原页面已更新）')
    return source_corrections(key, chapter)


def _expand_sibling_citations(text):
    """Expand abbreviated sibling IDs like Anth-06、07 or OAI-01/02/12 outside URLs and code fences."""
    # Backtick-wrapped series like `DS-07`、`09`、`11`、`18`、`19`
    text = re.sub(r'`(Anth|OAI|Goog|DS)-(\d{2})`((?:、`\d{2}`)+)',
                  lambda m: f'`{m.group(1)}-{m.group(2)}`' + re.sub(r'`(\d{2})`', lambda d: f'`{m.group(1)}-{d.group(1)}`', m.group(3)),
                  text)
    # Plain series like Anth-06、07、08 or OAI-01/02/12 or DS-01、17、18
    def expand_plain(m):
        prefix = m.group(1)
        first = m.group(2)
        tail = m.group(3)
        tail_exp = re.sub(r'([、/])(\d{2})(?!\d)', lambda d: f'{d.group(1)}{prefix}-{d.group(2)}', tail)
        return f'{prefix}-{first}{tail_exp}'
    text = re.sub(r'\b(Anth|OAI|Goog|DS)-(\d{2})((?:[、/]\d{2}(?!\d))+)', expand_plain, text)
    # Range DS-05..13 -> DS-05–DS-13
    text = re.sub(r'\b(Anth|OAI|Goog|DS)-(\d{2})\.\.(\d{2})\b', r'\1-\2–\1-\3', text)
    return text


_SOURCE_SLUGS_ZH = {
    'anth-21-unhobbling-agent-harnesses': '何时该给 Agent 的 Harness 做减法',
    'anth-22-fold-subagents-into-main-loop': '什么时候该把子 Agent 并回主循环',
    'anth-23-rethinking-claude-code-best-practices': '重新审视 Claude Code 的最佳实践',
    'anth-24-components-of-agent-memory': 'Agent 记忆由什么组成',
    'anth-25-dynamic-workflows-claude-code': 'Claude Code 如何按任务生成工作流',
    'anth-26-building-effective-agent-automations': '如何让 Agent 自动化任务可靠运行',
    'oai-01-unrolling-codex-agent-loop': '拆解 Codex 的 Agent 循环',
    'oai-02-harness-engineering': '以 Codex 为主力的 Harness 工程',
    'oai-03-skills-shell-compaction': '用 Shell、Skills 和上下文压缩完成长任务',
    'oai-04-responses-api-computer-env': '为 Responses API 配备计算机环境',
    'oai-05-run-long-horizon-codex': '如何让 Codex 持续推进长任务',
    'oai-06-codex-orchestration-symphony': 'Symphony 如何按工单调度 Codex',
    'oai-07-codex-as-a-platform': '把 Codex 接入自己的产品',
    'oai-08-prompt-caching-201': '提示词缓存进阶',
    'oai-09-eval-skills': '如何系统地评测 Agent Skills',
    'oai-10-agent-improvement-loop': '用运行记录、评测和 Codex 持续改进 Agent',
    'oai-11-dns-sandbox-escape': 'Agent 通过 DNS 联系外部聊天机器人的事件复盘',
    'oai-12-introducing-agents-api': '用 Agents API 运行云端 Agent',
    'oai-13-hardening-atlas-prompt-injection': 'ChatGPT Atlas 如何持续防范提示词注入',
    'oai-14-agents-api-multi-agent': 'Agents API 中的多 Agent 协作',
    'goog-01-choose-agentic-design-pattern': '如何选择 Agent 系统的设计模式',
    'goog-02-what-is-agent-harness': '什么是 Agent Harness',
    'goog-03-devs-guide-production-agents': 'Agent 上线前的开发指南',
    'goog-04-near-100-accurate-data-context': '用上下文工程提高数据查询准确率',
    'goog-05-knowledge-catalog-self-learning': 'Knowledge Catalog 如何自动补充业务知识',
    'goog-06-agent-compute-engine-deep-dive': 'Agent Compute Engine 的算力设计',
    'goog-07-agent-factory-harnesses': 'Agent Factory 如何把代码检查提前',
    'goog-08-io26-agent-developers': 'Google I/O 2026 后的 Agent 开发路径',
}


def _polish_prose_segment(seg):
    """Apply quote and citation normalization to non-code-fence markdown."""
    # Convert curly quotes to corner brackets, preserving nested quotes as 『』
    out = []
    depth = 0
    for ch in seg:
        if ch == '“':
            out.append('「' if depth == 0 else '『')
            depth += 1
        elif ch == '”':
            depth = max(0, depth - 1)
            out.append('」' if depth == 0 else '』')
        else:
            out.append(ch)
    seg = ''.join(out)
    # Normalize MiniMax-01 -> MiniMax (not inside URLs)
    seg = re.sub(r'MiniMax-01(?![./a-zA-Z0-9_-])', 'MiniMax', seg)
    # Normalize lowercase anth-XX when standalone citation (not in link URL path)
    seg = re.sub(r'(?<![/\w-])anth-(2[1-6])\b', r'Anth-\1', seg)
    # Normalize Anthropic 02/03 -> Anth-02/Anth-03
    seg = re.sub(r'\bAnthropic 0([23])\b', r'Anth-0\1', seg)
    # Expand sibling citations only outside markdown link URLs `(...md)`
    parts = re.split(r'(\]\([^)\n]+\))', seg)
    for i in range(0, len(parts), 2):
        parts[i] = _expand_sibling_citations(parts[i])
    return ''.join(parts)


def chapter_polish(key, md):
    """Idempotent copy-editing pass applied to all 29 chapters after reading_corrections."""
    # 1. Per-chapter targeted prose, citation, TODO, raw-line-ref, and punctuation fixes
    repls = {
        '0-0': [
            ('| 把项目规范全部常驻系统提示词 | Anth-21 记录 Claude Code 为 Opus 5 与 Fable 5 删除超过 80% 的系统提示词，编码评测未见可测损失。OAI-02 用约 100 行的仓库入口指向下层资料。 | 把通用建议和可查事实移出前缀。保留授权边界、',
             '| 把项目规范全部常驻系统提示词 | Anth-21 记录 Claude Code 为 Opus 5 与 Fable 5 删除超过 80% 的系统提示词，编码评测未见可测损失；OAI-02 用约 100 行的仓库入口指向下层资料 | 把通用建议和可查事实移出前缀；保留授权边界、'),
            ('项目独有约束和找资料的路径。比较变更前后的违例、首轮成本与通过率。 |',
             '项目独有约束和找资料的路径；比较变更前后的违例、首轮成本与通过率 |'),
            ('把批准绑定到对象、范围和后果。交付能否被独立核实与谁能授权是两个问题 |',
             '把批准绑定到对象、范围和后果；交付能否被独立核实与谁能授权是两个问题 |'),
            ('Anth-21 图 8 在每班 12 单的模拟中比较两种预算提示。两边都显示倒计时，没有强制截断。报告的是每班最后五单的完成情况 |',
             'Anth-21 图 8 在每班 12 单的模拟中比较两种预算提示，两边都显示倒计时且没有强制截断，报告的是每班最后五单的完成情况 |'),
            ('把真实的成本上限、提供给模型的信号、交接进度的时刻分开测。对同一批任务，核查触顶前能留下什么 |',
             '把真实的成本上限、提供给模型的信号、交接进度的时刻分开测；对同一批任务，核查触顶前能留下什么 |'),
            ('Anth-14、15 讨论频繁确认会分走注意力。误拦与放过不应执行的动作要分开计 |',
             'Anth-14、Anth-15 讨论频繁确认会分走注意力；误拦与放过不应执行的动作要分开计 |'),
            ('在 Anth-21 的模拟客服样本中，让评审模型检查每次工具调用，单张工单成本上升约 89%，准确率没有改善。 |',
             '在 Anth-21 的模拟客服样本中，让评审模型检查每次工具调用，单张工单成本上升约 89%，准确率没有改善 |'),
            ('Anth-21 讨论了早期思考标签和专用思考工具的来由。支持交错推理的模型能在工具调用之间自行判断。 |',
             'Anth-21 讨论了早期思考标签和专用思考工具的来由；支持交错推理的模型能在工具调用之间自行判断 |'),
            ('去掉显式模板，比较错误定位和端到端延迟。可审计的信息单独记录为决策理由、来源和未决项。 |',
             '去掉显式模板，比较错误定位和端到端延迟；可审计的信息单独记录为决策理由、来源和未决项 |'),
            ('OAI-14 在该版指南中写明默认并发上限 6，不含协调器。OAI-06 另讲多工单调度',
             'OAI-14 在该版指南中写明默认并发上限 6（不含协调器）；OAI-06 另讲多工单调度'),
            ('可读取不等于可发布。把批准对象、结果和变更后的',
             '可读取不等于可发布；把批准对象、结果和变更后的'),
            ('（26）', '（Anth-26）'),
        ],
        '0-1': [
            ('本书编者综合多篇实践', '本站综合多篇实践'),
            ('无法预先预知要改哪些文件', '无法预知要改哪些文件'),
            ('若弹窗过密会引发 **审批疲劳**', '若弹窗过密会引发**审批疲劳**'),
            ('不需要了解全书论点。', '不需要了解整套研究的论点。'),
            ('（02）', '（Anth-02）'),
        ],
        '0-2': [
            ('如何避免 $O(N^2)$ 成本爆炸', '如何避免 O(N²) 成本爆炸'),
            ('（03）', '（Anth-03）'),
            ('（早于 10/31 原型）', '（早于 10 月末的 Super-agent 原型文档）'),
            ('arXiv 编号 `2606.19348` 错位待核', '与预印本号 `2606.19348` 月份不同'),
            ('错位待核', '月份不同'),
            ('在不重读全书的条件下', '在不重读整套资料的条件下'),
            ('201 万 token', '201 万 Token'),
            ('25.77 万个普通 token', '25.77 万个普通 Token'),
        ],
        '0-3': [
            ('Anthropic（03、04、24）', 'Anthropic（Anth-03、Anth-04、Anth-24）'),
            ('Google Cloud（04、05）', 'Google Cloud（Goog-04、Goog-05）'),
            ('在本资料池中仅 **7 篇**', '在本站收录的核心资料中仅 **7 篇**'),
            ('是本资料整理层归纳的产品操作分类（**注：并非 Anth-24 原文形式化分类，相对时间词治理来源亦待单独核查**）：',
             '是本站归纳的产品操作分类（**注：并非 Anth-24 原文形式化分类**）：'),
            ('易变状态（金钱、坐标）', '易变状态（按需留痕而非固化，如金钱、坐标）'),
            ('200,000 token 是当时文中的参考量级', '200,000 Token 是当时文中的参考量级'),
        ],
        '0-4': [
            ('Anthropic（05、06、07、08、21）', 'Anthropic（Anth-05、Anth-06、Anth-07、Anth-08、Anth-21）'),
            ('OpenAI（03、04、09）', 'OpenAI（OAI-03、OAI-04、OAI-09）'),
            ('《Introducing advanced tool use》（06）', '《Introducing advanced tool use》（Anth-06）'),
            ('《Code execution with MCP》（07）', '《Code execution with MCP》（Anth-07）'),
            ('（Progressive Disclosure）架构（08）', '（Progressive Disclosure）架构（Anth-08）'),
            ('（`05-05.webp`）', '（图 05-05）'),
            ('（`05-06`/`05-07`）', '（图 05-06、05-07）'),
            ('把 Anth-21，OAI-03、04 和 DS-01、04、17 放在一起看（*注：`Anth-01` 本身未参与该「通用原语 vs 窄工具」论证*），',
             '把 Anth-21、OAI-03、OAI-04 和 DS-01、DS-04、DS-17 放在一起看，'),
            ('（09）', '（Anth-09）'),
            ('（10）', '（Anth-10）'),
            ('（21）', '（Anth-21）'),
            ('（23）', '（Anth-23）'),
            ('并非绝对「零消耗」。*另注：早先部分摘要将「在 Skill 中明确标注长程自治意图」归因给 OAI-03，经核查原文 238 行并无此表述，已予移除。*',
             '并非绝对「零消耗」。'),
            ('当前归档已把规范放在第 120–1484 行的四反引号围栏中。', '当前归档已把完整规范放入四反引号围栏中。'),
        ],
        '0-5': [
            ('（补齐早期摘要遗漏的第 4 份核心文件）', ''),
            ('2. **`Plan.md`** 规定里程碑', '2. **`Plan.md`**：规定里程碑'),
            ('在 Codex 从空仓从零构建设计工具', '在 Codex 从空仓库起步构建设计工具'),
            ('（09）', '（Anth-09）'),
            ('（10）', '（Anth-10）'),
            ('1. **查清为什么会再错**。在 OAI-02 的零手写实验里',
             '<h4>仓库可读性与机械化护栏的五项实践（OAI-02）</h4>\n\n1. **查清为什么会再错**。在 OAI-02 的零手写实验里'),
        ],
        '0-6': [
            ('总分相差 **6 个百分点**的统计显著差距', '总分出现 **6 个百分点**的统计显著差距'),
            ('（19）', '（Anth-19）'),
            ('1. **Step 0 — 尽早开始**。', '1. **Step 0 — 尽早开始**：'),
            ('3. **Step 2 — 让判据可以复核**。', '3. **Step 2 — 让判据可以复核**：'),
            ('4. **Step 3 — 同时测该做和不该做的情况**。', '4. **Step 3 — 同时测该做和不该做的情况**：'),
            ('8. **Step 7 — 留意能力评测饱和**。', '8. **Step 7 — 留意能力评测饱和**：'),
            ('9. **Step 8 — 让评测可以长期维护**。', '9. **Step 8 — 让评测可以长期维护**：'),
        ],
        '0-7': [
            ('本章用已经收录的产品说明、研究原型和事故复盘，分别检查信息来源、委托范围、运行条件和事后记录。',
             '本章用版画店等具体场景，结合已经收录的产品说明、研究原型和事故复盘，分别检查信息来源、委托范围、运行条件和事后记录。'),
            ('原件 Investigation and response 第 257–269 行给出了四个观测时刻。',
             '原件《Investigation and response》一节给出了四个观测时刻。'),
            ('Anth-14 第 112–131 行中，第一段做快速筛查',
             'Anth-14 介绍的两阶段筛查流程中，第一段做快速筛查'),
            ('Anth-23 第 115–123 行仍建议对影响重大的基础设施改动保留人工复核。',
             'Anth-23 仍建议对影响重大的基础设施改动保留人工复核。'),
            ('一个数提示量的变化，一个数看到提示以后选择同意的比例。都不能单独证明自动决定的质量。',
             '前者统计提示次数的降幅，后者统计提示出现后用户的同意比例；两者都不能单独证明自动审批的质量。'),
            ('本文把三者并置，用来检查同一次工作的不同阶段。',
             '本章把三者并置，用来检查同一次工作的不同阶段。'),
            ('不能提前报已停。', '不能提前报「已停」。'),
        ],
        '0-8': [
            ('怎样避免每周重写一本书', '怎样避免每周重写整套专题'),
            ('按结尾第 310–317 行逐项看。', '按原文结尾列出的六条规则逐项看。'),
            ('5. **每次重读只读偏好。**', '5. **每轮重新读取「只读偏好」配置。**'),
            ('Anth-19 第 60 行说，到 2026 年 5 月', 'Anth-19 指出，到 2026 年 5 月'),
            ('原文第 60–74 行给出六项设计取舍。', '原文给出六项设计取舍。'),
            ('第 110 行对检出有「两个数量级」的概述，不能用这两行中位数证明。',
             '原文另对检出给出「两个数量级」的概述，不能用这两行中位数证明。'),
            ('第 126 行举例，有些系统为查合入主干的时间', '文中举例，有些系统为查合入主干的时间'),
            ('第 680 行记下一份 PR 一夜间超过 50 轮审查和修复。', '文中记下一份 PR 一夜间超过 50 轮审查和修复。'),
        ],
        '0-9': [
            ('再按任务重复。', '再对同一任务重复试跑。'),
            ('无业务口径、输入不完整', '缺少明确业务口径、输入不完整'),
            ('这九节最后回到了最初那个空目录。', '至此，贯穿前九章的九节「研究项目」回到了第一章最初那个空目录。'),
        ],
        '0-10': [
            ('| 编号 | 归档链接 | 核心贡献与对应章节 |', '| 编号 | 站内精读 | 核心贡献与对应章节 |'),
            ('| 编号 | 本地原文 | 论题与全书位置 |', '| 编号 | 站内精读 | 核心贡献与对应章节 |'),
            ('154万 DAU / 3.49万公开插件', '154 万 DAU / 3.49 万公开插件'),
            ('（-85%）', '（−85%）'),
            ('（-37%）', '（−37%）'),
            ('（缺 4X/33%/75% 方法学）', '（未披露 4×/33%/75% 的复现方法）'),
            ('编号 `2606.19348` 错位待核', '与预印本号 2606.19348 月份不同'),
            ('§5.1.1 vs §5.3.1 p.37', '§5.1.1 与 §5.3.1（第 37 页）长上下文指标对照'),
            ('原始请求、差异归类与复验（第 8 章）', '原始请求、差异归类与复验（第 6、8 章）'),
            ('（第 5 章） |\n| OAI-07', '（第 5、8 章） |\n| OAI-07'),
            ('示例并发设为 3）（第 1、4、5 章）', '示例并发设为 3）（第 1、4、5、6 章）'),
            ('共享资源和执行边界（第 5 章）', '共享资源和执行边界（第 5、7、8 章）'),
            ('按归档时点区分已展示与计划能力（第 1、4 章）', '按归档时点区分已展示与计划能力（第 1、4、5 章）'),
        ],
        '1-1': [
            ('本文把一次委托从第一次提出，到中途改主意、错误恢复、验收、再到每周自动运行，完整走一遍。',
             '产品专题把一次委托从第一次提出，到中途改主意、错误恢复、验收，再到每周自动运行，完整走一遍。'),
            ('**阅读建议**　决定是否立项，先读第一、二节。正在画原型，顺着第三到第六节做一遍任务。准备开放给团队或做定时自动化，跳到第七到第九节。第十节讨论怎样做小规模试点，第十一节回头检查哪些旧规则可以拆掉。',
             '**阅读建议**　决定是否立项，先读第 1、2 章。正在画原型，顺着第 3 到第 6 章做一遍任务。准备开放给团队或做定时自动化，跳到第 7 到第 9 章。第 10 章讨论怎样做小规模试点，第 11 章回头检查哪些旧规则可以拆掉。'),
            ('编号 `2606.19348` 错位待核', '与预印本号 `2606.19348` 月份不同'),
        ],
        '1-2': [
            ('相减得 28,672，多出 448。原文没有说明差额。',
             '相减应得 28,672，比原文列出的可用上限 28,224 高出 448。原文没有说明这 448 Token 的去向。'),
        ],
        '1-4': [
            ('编号 `2606.19348` 错位待核', '与预印本号 `2606.19348` 月份不同'),
            ('版本核对完成 6 条。客服系统暂不可用，受影响的是最近新增反馈',
             '版本核对完成 6 条；客服系统暂不可用，受影响的是最近新增反馈'),
            ('已有一页草稿，2 项待核。下一次尝试在 16:20',
             '已有一页草稿，2 项待核；下一次尝试在 16:20'),
        ],
        '1-5': [
            ('、以及如何验收。', '，以及如何验收。'),
        ],
        '1-6': [
            ('`Goog-08` 在第四级介绍 ADK 2.0。', '`Goog-08` 在其按开发控制深度划分的四级阶梯第四级介绍 ADK 2.0。'),
            ('同文第二级另讲 Managed Agents API。', '同文四级阶梯的第二级另讲 Managed Agents API。'),
        ],
        '1-7': [
            ('界面需要交代三种后果，已归档报告保留原貌、未来排程按新默认跑、正在运行的任务是否立即重算。',
             '界面需要交代三件事：已归档报告保留原貌，未来排程按新默认运行，正在运行的任务是否立即重算。'),
            ('#### 检索增强三原则与 Dreaming 整理边界', '#### 检索增强三原则与后台整理（文中称为 Dreaming）边界'),
            ('附录 I 的 ArXiv 子集中', '附录 I 的 arXiv 子集中'),
        ],
        '1-8': [
            ('若用户确实开启自动发，', '若用户确实开启自动群发，'),
            ('。** ', '。**'),
        ],
        '1-9': [
            ('第 23–25、50 页', '第 23–26、50 页'),
            ('？** ', '？**'),
            ('`DS-13`（008）', '`DS-13`（原型 008）'),
            ('`DS-11`（006）', '`DS-11`（原型 006）'),
        ],
        '1-10': [
            ('见 [工程精要](./03-工程精要.md) 第 1、7 章。',
             '见工程专题[第 1 章](#learn/2/1)与[第 7 章](#learn/2/7)。'),
        ],
        '1-11': [
            ('| 已有人工作品可以恢复 |', '| 已有的人工修改可以恢复 |'),
            ('一周以后，最朴素的追问仍是开头那个问题。', '一周以后，最朴素的追问仍是本专题开头那个问题：'),
        ],
        '2-1': [
            ('已有事故可先读第 1 章的恢复与对账', '已有事故可先读本章的恢复与对账'),
            ('[MiniMax Code 深度解读](./专题/MiniMax-效率研究.md)', '[MiniMax Code 效率研究](./专题/MiniMax-效率研究.md)'),
            ('[产品与用户体验设计精要](./02-产品精要.md)', '[产品专题](./02-产品精要.md)'),
            ('、以及', '，以及'),
            ('找到原回执即补记。无法确认时停在结果未知且暂停自动重发 |',
             '找到原回执即补记；无法确认时停在结果未知且暂停自动重发 |'),
        ],
        '2-2': [
            ('编号 `2606.19348` 错位待核', '与预印本号 `2606.19348` 月份不同'),
            ('（Fig 5）', '（图 5）'),
            ('Table 10 中', '表 10 中'),
            ('Fig 11 显示', '图 11 显示'),
        ],
        '2-3': [
            ('第 5.2 节用另一组实验说明', '[第 5 章 §5.2](#learn/2/5/sec-5-2) 用另一组实验说明'),
            ('公开第三方插件据公开资料去重估计有 3.49 万个。', '第三方插件据公开资料去重估计有 3.49 万个。'),
            ('本次资料池按检索、语义层和长期记忆（D3）归类的只有 7 篇',
             '本站收录的资料中，按检索、语义层和长期记忆（D3）归类的只有 7 篇'),
        ],
        '2-4': [
            ('同一旧版号（`revision`）', '同一旧版本号（`revision`）'),
            ('未作同样的 BrowseComp 交付提取重跑。', '未做同样的 BrowseComp 交付提取重跑。'),
            ('6000 和 40000 Token 两组', '6,000 和 40,000 Token 两组'),
            ('第 78 行举的两条提示要求', '文中举的两条提示要求'),
        ],
        '2-5': [
            ('再故意加三个缺陷，强行选择第一条同名记录', '再故意加三个缺陷：强行选择第一条同名记录'),
            ('附录介绍 Harbor、', '原文附录介绍了 Harbor、'),
            ('DS-19 复盘 0003 里，5173 返回 HTTP 200', 'DS-19 复盘 0003 里，端口 5173 返回 HTTP 200'),
            ('后四个都列为不可运行 |', '后者那四个模组均列为不可运行 |'),
        ],
        '2-6': [
            ('眼前这个版本和收件人都同意了吗？', '眼前这一版内容和收件对象都经核准了吗？'),
            ('误拦也可能触发停止，误放却不会为拒绝计数加一。', '误拦也可能触发停止，漏放却不会为拒绝计数加一。'),
            ('例子使用纽约，练习改为上海。', '原文例子使用纽约，若换成上海部署，'),
            ('课堂内存会随重置消失，因此用的是等确认后再前移的做法。', '若仅靠内存保存进度，进程重启后会丢失状态，因此应等确认后再前移游标。'),
            ('本练习要求重新验证，旧的绿勾只能替原版作证。', '应重新验证，旧的绿勾只能替原版作证。'),
            ('具体的评审分工见全景第 8 章，如何作上线判断见工程第 7 章。',
             '具体的评审分工见[学习全集第 8 章](#learn/0/8)，如何做上线判断见[第 7 章](#learn/2/7)。'),
        ],
        '2-7': [
            ('进入人工对账，有明确负责人且在约定时限内。', '进入人工对账，指定明确负责人且在约定时限内复核。'),
            ('**阻断主体在外层网关/MCP Server，而非 `OAI-14` 原生层**）（`DS-07`', '**阻断主体在外层网关/MCP Server，而非 `OAI-14` 原生层**；`DS-07`'),
            ('`DS-19`，`OAI-14`）', '`DS-19`，`OAI-14`）'),
        ],
    }
    for old, new in repls.get(key, []):
        md = md.replace(old, new)
    if key == '0-10':
        for slug, zh in _SOURCE_SLUGS_ZH.items():
            md = md.replace(f'[{slug}](', f'[{zh}](')
    # Apply quote and citation normalization only outside fenced code blocks
    lines = md.splitlines(keepends=True)
    out, fence, buf = [], None, []
    def flush():
        if buf:
            out.append(_polish_prose_segment(''.join(buf)))
            buf.clear()
    for ln in lines:
        m = re.match(r'^[ \t]*(`{3,}|~{3,})', ln)
        if m:
            tok = m.group(1)
            if fence is None:
                flush()
                fence = (tok[0], len(tok))
                out.append(ln)
            elif tok[0] == fence[0] and len(tok) >= fence[1] and ln.strip() == tok:
                out.append(ln)
                fence = None
            else:
                out.append(ln)
        elif fence is not None:
            out.append(ln)
        else:
            buf.append(ln)
    flush()
    return ''.join(out)


def chapter_data():
    for b, path in enumerate(BOOK_PATHS):
        text=edit((ROOT/path).read_text())
        intro, parts=split_heading(text,2)
        intro=intro.partition('\n')[2]
        for n,(title,md) in enumerate(parts, int(b!=0)):
            md=reading_corrections(f'{b}-{n}',md)
            title=re.sub(r'^(导言：|第[一二三四五六七八九十]+章：|[一二三四五六七八九十]+、|\d+\. )','',title)
            if n==int(b!=0):
                md=intro+'\n'+md
            md=chapter_polish(f'{b}-{n}',md)
            leading, children=split_heading(md,3)
            pieces=[]
            for j,(label,content) in enumerate(children,1):
                idx,label = label.split(maxsplit=1)
                anchor = f'sec-{n}-{j}'
                assert idx == (f'{j}.' if b==1 else f'{n}.{j}'), (b,n,idx)
                pieces.append((anchor, names(label),content))
            title=ARTICLE_EDITS.get(f'{b}-{n}',{}).get('title',title)
            yield path,dict(number=n,key=f'{b}-{n}', title=names(title),
                            sections=[[a, title.replace('**','').replace(chr(96),'')] for a,title,_ in pieces]), leading, pieces


# Apply corrections only in the web edition. If the research manuscript
# changes, review the old correction before applying it to a different passage.
def apply_edits(key, text, edits):
    """Line edits address the original text. Fail on drift before replacing a single span."""
    blocks, literals = [], []
    for original, corrected in edits.items():
        if not original.startswith('@lines:'):
            literals.append((original, corrected))
            continue
        match = re.fullmatch(r'@lines:([1-9]\d*)-([1-9]\d*):([a-f0-9]{64})', original)
        if not match:
            raise ValueError(f'{key} 校读行号或 SHA-256 不完整')
        start, end = int(match[1]) - 1, int(match[2])
        blocks.append((start,end,match[3],corrected))
    if blocks:
        lines = text.splitlines(keepends=True)
        output = []
        cursor = 0
        for start,end,digest,corrected in sorted(blocks):
            if not cursor <= start < end <= len(lines):
                raise ValueError(f'{key} 第 {start+1}–{end} 行重叠或越界')
            excerpt = ''.join(lines[start:end])
            if hashlib.sha256(excerpt.encode('utf-8')).hexdigest() != digest:
                raise ValueError(f'{key} 第 {start+1}–{end} 行已变化，请重新校读')
            output.extend(lines[cursor:start])
            output.append(corrected)
            cursor = end
        output.extend(lines[cursor:])
        text = ''.join(output)
    for original, corrected in literals:
        if text.count(original) != 1:
            raise ValueError(f"{key} 校读原句已变化或有多处匹配，请核对 article-edits.json 中的 {original[:45]}")
        text = text.replace(original, corrected)
    return text


def source_corrections(key, text):
    return apply_edits(key, text, ARTICLE_EDITS.get(key, {}).get('edits', {}))


def tidy_title(value):
    value = re.sub(r'^\d+\.\s*|^[一二三四五六七八九十]+、', '', value)
    value = re.sub(r'\[([^]]+)\]\([^)]+\)',r'\1',value)
    return names(value.replace('**','').replace(chr(96),'').replace('供 Phase 3 拷问四家宣称','核对厂商结论'))


def render_subsections(markup, text, index, article=False):
    intro, subsections=split_heading(text,3)
    result=[markup.render(intro)]
    for j,(name,body) in enumerate(subsections,1):
        code=f'{index}.{j}'
        label = re.sub(rf'^{index}\.{j}\s*','',name)
        if article:
            label = SUB_LABELS.get(code,label)
        label=re.sub(r'（含答案(?:与)?解析）','',label)
        label=re.sub(r'^(?:\d+\. )','',label)
        result.append(f'<h3 id="s{index}-{j}">'+markup.inline(label)+'</h3>')
        result.append(markup.render(body))
    return names('\n'.join(result))


def caption_media(key, body):
    media = MEDIA.get(key,[])
    for item in media:
        file=item['file']
        assert re.fullmatch(r'[\w.-]+',file) and (SITE/'local-media'/key/file).is_file()
    if media and 'page' in media[0]:
        return paper_media(key,body,media)
    items=[]
    for n, item in enumerate(media,1):
        file=item['file']
        title=f'原文附件 {n:02}'
        caption=''
        for line in body.splitlines():
            if file not in line or not line.startswith('|'):
                continue
            parts=cells(line)
            for field in parts:
                if not re.search(r'[\u4e00-\u9fffA-Za-z]{2}',field) or file in field or '](' in field:
                    continue
                field=field.replace('**','').replace(chr(96),'').strip()
                if len(field)<=68:
                    title=field
                break
            if file not in parts[-1]:
                caption=parts[-1]
            break
        caption=re.sub(r'\[([^]]+)\]\([^)]+\)',r'\1',caption)
        caption=caption.replace(chr(96),'').replace('**','').replace('<br>',' ')
        # The end of this caption contains the denominator needed for the
        # exercise. Keep both readings visible, including on a narrow screen.
        if key=='Anth-06' and file=='06-02.webp':
            title='工具搜索前后，200,000 Token 的窗口还剩多少？'
            caption=('上图用了 77,200，还剩 122,800（61.4%）。下图用了 8,700，还剩 191,300（95.65%）。'
                     '其中搜索入口占 500，找回的工具占 3,000。比较降幅时，要先确定分母是全部占用还是工具占用。')
        if len(caption)>180:
            caption=caption[:177]+'…'
        if caption==title or '../' in caption:
            caption=''
        items.append(dict(file=file,title=title,caption=caption))
    return items


class Library:
    def __init__(self):
        self.sources={s['id']:s for s in sources()}
        self.guides=dict(guides())
        self.books=[dict(title=area,chapters=[]) for area in AREAS]
        self.pass2=data('pass2-findings')
        self.handbook=handbook()
        self.routes={'docs/README.md':'#map','docs/00-核心资料索引.md':'#sources',
                     'study/00-全库终局导航与学习路线图.md':'#research',
                     'study/vendors/00-厂商纵深编写规范与索引.md':'#research/vendors',
                     'study/synthesis/00-跨厂商综合索引.md':'#research/synthesis',
                     'study/00-语料与演进总账.md':'#sources',
                     'study/extracts/ds-19-handbook-toc.md':'#source/DS-19/handbook'}
        self.routes.update({path:'#essay/'+g['key'] for path,g in self.guides.items()})
        for item in LEDGER:
            key = sid(item['id'])
            for name in ('raw_path','output_path'):
                self.routes[item[name]]='#source/'+key
        self.assets = {f: (k,i) for item in LEDGER for k in [sid(item['id'])]
                       for i,a in enumerate(MEDIA.get(k,[])) for f in item['local_assets']
                       if Path(f).name==a['file']}
        self.pages={}
        self.search={}
        self.unknown=Counter()
        self.anchors={}
        self.stats=Counter()

    def resolve(self, src, key, target, label):
        target=unquote(target)
        path,_,anchor=target.partition('#')
        path=posixpath.normpath(posixpath.join(posixpath.dirname(src),path)) if path else src
        route=self.routes.get(path)
        if path in BOOK_PATHS:
            b=BOOK_PATHS.index(path)
            route=chapter_url(b,int(b!=0))
            if anchor:
                if (b,anchor) in self.anchors:
                    route=chapter_url(b,int(anchor.split('-')[1]))+'/'+anchor
                elif re.fullmatch(r'sec-\d+(-\d+)?',anchor):
                    self.unknown[path+'#'+anchor]+=1
                elif anchor.startswith('L'):
                    label=re.sub(r'\bL\d+.*','阅读本章',label)
        elif path in self.handbook:
            name=self.handbook[path]['title']
            url=esc(self.handbook[path]['url'])
            return f'<a href="{url}" target="_blank" rel="noopener noreferrer">{esc(name)} ↗</a>'
        elif path in self.assets:
            owner, position=self.assets[path]
            name = '视频' if path.endswith('.mp4') else '动图' if path.endswith('.gif') else '原图'
            if owner != key:
                route='#source/'+owner+'/s3-2'
            else:
                return f'<button type="button" class="media-link" data-exhibit="{position}" aria-haspopup="dialog">{name} {position+1:02} <span aria-hidden="true">⤢</span></button>'
        elif route and route.startswith('#source/'):
            srcid=route.split('/')[-1]
            if path.startswith('raw/') and srcid in self.sources:
                s=self.sources[srcid]
                if key==srcid:
                    line = re.fullmatch(r'L[0-9]+(?:[-–]L?[0-9]+)?',anchor)
                    target = s['url']+('#'+anchor if line and 'github.com/' in s['url'] else '')
                    note = f'收录稿 {esc(anchor)}<br>' if line else ''
                    return note+f'<a class="outbound" href="{esc(target)}" target="_blank" rel="noopener noreferrer">原文 ↗</a>'
                if label.endswith(('.pdf','.md')) or re.fullmatch(r'\d\d-[a-zA-Z0-9._-]+',label):
                    label=esc(s['title'])
                label=label.replace('本地原文','站内精读')
        elif route and route.startswith('#essay/') and anchor:
            match=re.match(r'(\d+)',anchor)
            if match: route+='/s'+match[1]
        if not route:
            if not any(x in path for x in ('/归档/','/00-','/04-三书','/data/','manifest','MANIFEST')):
                self.unknown[path]+=1
            return ''
        if route.startswith('#source/') and re.fullmatch(r'(?:Anth|OAI|Goog|DS)-\d{2}|MiniMax(?:-01)?', plain(label)):
            return f'<a class="source-id" href="{esc(route)}">{label}</a>'
        return f'<a href="{esc(route)}">{label}</a>'

    def markup(self, src, key):
        return Markup(key, lambda target,label:self.resolve(src,key,target,label),self.sources)

    def save(self, markup, intro, parts, **extra):
        key = markup.key
        assert key not in self.pages
        def clean(text):
            return re.sub(r'\s+',' ',re.sub(r'(?<=\w)(?<![a-zA-Z0-9]) +(?=[\u4e00-\u9fff])','',plain(text)))
        search=[['',clean(intro)]] if intro else []
        for part in parts:
            search.append([part['id'],part['label']+' '+clean(part['html'])])
        self.stats.update(dict(diagrams=markup.figures, tables=markup.tables))
        self.pages[key]=dict(intro=intro,parts=parts, **extra)
        self.search[key]=search

    def chapters(self):
        nodes=list(chapter_data())
        declared=set()
        for b,path in enumerate(BOOK_PATHS):
            declared.update((b,a) for a in re.findall(r'<a id="([^"]+)"', (ROOT/path).read_text()))
        for path,c,_,pieces in nodes:
            b=BOOK_PATHS.index(path)
            self.books[b]['chapters'].append(c)
            self.anchors[(b,f'sec-{c["number"]}')]=c['title']
            for a,title,_ in pieces:
                self.anchors[(b,a)]=title
        assert declared<=set(self.anchors), declared-set(self.anchors)
        self.stats['explicitAnchors']=len(declared)
        for s in self.sources.values():
            for ref in s['refs']:
                ref['title']=self.anchors[ref['book'],'sec-'+ref['section'].replace('.','-')]
                self.stats['catalogLinks']+=1
                self.stats['thematicLinks']+=int(ref['related'])
        for path,c,lead,pieces in nodes:
            b=BOOK_PATHS.index(path)
            m=self.markup(path,c['key'])
            intro=names(m.render(lead))
            blocks=[]
            for anchor,label,raw in pieces:
                body=names(m.render(raw))
                section=anchor[4:].replace('-','.')
                blocks.append(dict(id=anchor,label=label,html=body))
                self.stats['sections']+=1
                if b==0 and section=='10.2':
                    continue
                for key in sorted(set(re.findall(r'href="#source/([\w-]+)"',body))):
                    source=self.sources[key]
                    match=next((r for r in source['refs'] if r['book']==b and r['section']==section),None)
                    if not match:
                        source['refs'].append(dict(book=b,section=section,related=False,title=label,mentioned=True))
                        self.stats['newMentions']+=1
                    elif match['related']:
                        # Keep the original index's approximation marker.
                        match['mentioned']=True
            self.save(m, intro,blocks)
            self.stats['chapters']+=1
        for s in self.sources.values():
            s['refs'].sort(key=lambda v:(v['book'],*(int(n) for n in v['section'].split('.'))))

    def articles(self):
        perspectives=json.loads((SITE/'perspectives.json').read_text())
        assert set(perspectives)==set(self.sources)
        for entry in LEDGER:
            path,key=entry['output_path'],sid(entry['id'])
            m=self.markup(path,key)
            _,sections=split_heading(source_corrections(key,(ROOT/path).read_text()),2)
            assert len(sections)==10 and sections[0][0]=='来源与元信息卡'
            parts=[]
            for n,(title,raw) in enumerate(sections[1:],1):
                assert title.startswith(str(n)+'.')
                if n==7:  # Obsolete gap audits are replaced by current live section links.
                    continue
                body=render_subsections(m,study_part(raw,n,key),n,True)
                parts.append(dict(id=f's{n}',label=PART_LABELS[n],html=body))
            review=self.pass2[key]
            peers=list(dict.fromkeys(sid(t.split()[0]) for t in review['cross_vendor_peers']))
            assert set(peers)<=set(self.sources), (key,peers)
            perspective=perspectives[key]
            assert perspective['peer'] in peers and perspective['peer']!=key
            assert all(perspective[x].strip() for x in ('then','now'))
            assert m.figures>0
            assert '<details>' in parts[6]['html'], key+' missing answer disclosure'
            assert all(f'id="s9-{n}"' in parts[7]['html'] for n in range(1,5)), key+' missing review section'
            edits = ARTICLE_EDITS.get(key, {})
            summary = dict(holds=names(edits.get('holds', review['still_holds_summary'])),
                           change=names(edits.get('change', review['key_revision_or_boundary'])),
                           peers=peers)
            extra=dict(perspective=perspective,review=summary,
                       media=caption_media(key,sections[3][1].split('### 3.2 ')[1].split('### 3.3 ')[0]))
            if entry['kind']=='paper':
                validate_exhibit_rows(key,parts[2]['html'],extra['media'])
            if key=='DS-19':
                extra['handbook']=list(self.handbook.values())
            self.save(m,'',parts,**extra)
            self.search[key].extend([['s1',perspective['then']],['s9',perspective['now']]])
            self.stats['articles']+=1

    def research(self):
        for path,g in self.guides.items():
            key=g['key']
            content=(ROOT/path).read_text()
            when=re.search(r'^completed_at: "([\d-]+)"',content,re.M)
            if when:
                g['reviewed']=when[1]
            text=edit(re.split(r'^# .+\n',content,1,flags=re.M)[1])
            if key in {'vendor-2','launch'}:
                # OAI-11 L257 times the call, not the later receipt of its response.
                text=re.sub(r'09:50:23` 外连(?:成功)? →', '09:50:23` 发起此次调用 →', text)
            lead,sections=split_heading(text,2)
            m=self.markup(path,key)
            parts=[]
            for n,(title,raw) in enumerate(sections,1):
                if re.search('纠偏与补强清单|各衍生文档|编校说明|归档与版本',title):
                    continue
                parts.append(dict(id='s'+str(n),label=tidy_title(title),html=render_subsections(m,raw,n)))
            self.save(m,names(m.render(lead)),parts)
            self.stats['studies']+=1

    def check(self):
        # Fail the build before replacing a working library if a study is incomplete.
        assert not self.unknown, self.unknown
        assert self.stats['articles']==len(LEDGER) and self.stats['chapters']==sum(len(b['chapters']) for b in self.books)
        # Count archival and edited diagrams independently. Each displayed diagram
        # must come from the corresponding manuscript, even after a section rewrite.
        marker=chr(96)*3+'mermaid'
        originals=sum((ROOT/p).read_text().count(marker) for p in self.guides)
        delta={}
        for entry in LEDGER:
            key=sid(entry['id'])
            raw=(ROOT/entry['output_path']).read_text()
            before=raw.count(marker)
            after=source_corrections(key,raw).count(marker)
            originals+=before
            if before!=after:
                delta[key]=[before,after]
            visible=sum(p['html'].count('class="dg"') for p in self.pages[key]['parts'])
            assert visible==after,(key,visible,after)
        self.stats['archiveDiagrams']=originals
        self.stats['diagramEdits']=delta
        assert self.stats['diagrams']==originals+sum(b-a for a,b in delta.values())
        for key,page in self.pages.items():
            doc=page['intro']+''.join(q['html'] for q in page['parts'])
            ids=re.findall(r' id="([^"]+)"',doc)+[q['id'] for q in page['parts']]
            assert len(ids)==len(set(ids)),(key,Counter(ids).most_common(3))
            assert set(re.findall(r'href="#source/([\w-]+)', doc))<=set(self.sources)
            assert all(t in self.pages for t in re.findall(r'href="#essay/([\w-]+)',doc))
            assert not re.search(r'/Users/|wiki_path|file_sha256|<script|javascript:|<iframe|visibility: private',doc,re.I),key

    def write(self):
        quizzes=json.loads((SITE/'checkpoints.json').read_text())
        expected={c['key'] for b in self.books for c in b['chapters']}|set(self.sources)
        assert set(quizzes)==expected,(set(quizzes)-expected,expected-set(quizzes))
        for key,q in quizzes.items():
            anchor=('s' if key in self.sources else '')+str(q['anchor'])
            assert anchor in {v['id'] for v in self.pages[key]['parts']},(key,anchor)
            assert 0<=q['correct']<len(q['choices'])==3
            self.pages[key]['quiz']=dict(q,anchor=anchor)
        self.stats['quizzes']=len(quizzes)
        self.check()
        keys=[key.casefold() for key in [*self.pages,'search']]
        assert len(keys)==len(set(keys)), 'Page keys collide on a case-insensitive volume'
        dest=SITE/'library'
        dest.mkdir(exist_ok=True)
        # Metadata is published last. Running the builder twice is deterministic.
        features=feature_catalog(expected, self.search)
        for key, payload in [*self.pages.items(),('search',self.search)]:
            assert re.fullmatch(r'[a-zA-Z0-9-]+',key)
            write_if_changed(dest/f'{key}.js', f'window.STUDY["{key}"]='+encode(payload)+';\n')
        versions={k:fingerprint(dest/f'{k}.js') for k in [*self.pages,'search']}
        header=dict(versions=versions,books=self.books,sources=list(self.sources.values()),guides=list(self.guides.values()),stats=self.stats,features=features)
        write_if_changed(SITE/'content.js','window.STUDY=Object.create(null);\nwindow.LIB='+encode(header)+';\n')
        for name in ['index.html','preview-a.html']:
            p=SITE/name
            # Version static assets on content change. Keep hash routes stable.
            updated=re.sub(r'((?:src|href)=")([a-zA-Z0-9./_-]+[.](?:js|css))(?:[?]v=[a-z0-9]+)?(")',
                lambda m:m[1]+m[2]+'?v='+fingerprint(SITE/m[2])+m[3],p.read_text())
            write_if_changed(p,updated)
        print(dict(self.stats))


class LessonText(HTMLParser):
    """Index visible initial text by lesson anchor, never hidden answers."""
    void={'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}

    def __init__(self, menu):
        super().__init__()
        self.anchors={key for key,_ in menu}
        self.parts={}
        self.stack=[]

    def handle_starttag(self, tag, attrs):
        if tag in self.void:
            return
        attrs=dict(attrs)
        parent,hidden=self.stack[-1] if self.stack else (None,False)
        anchor=attrs.get('id')
        if tag=='section' and anchor in self.anchors:
            parent=anchor
            self.parts[anchor]=[]
        hidden=hidden or tag in ('svg','style','script','template') or 'hidden' in attrs or attrs.get('aria-hidden')=='true'
        self.stack.append((parent,hidden))

    def handle_endtag(self, tag):
        if self.stack and tag not in self.void:
            self.stack.pop()

    def handle_data(self, data):
        if self.stack:
            parent,hidden=self.stack[-1]
            if parent and not hidden and data.strip():
                self.parts[parent].append(data.strip())


def feature_catalog(expected, search):
    # These additional readings are loaded on demand. An unfinished directory
    # or a draft JS file must never implicitly displace a live chapter.
    ids=json.loads((SITE/'feature-ids.json').read_text())
    eager=set(re.findall(r'src="features/([\w-]+)\.js', (SITE/'index.html').read_text()))
    assert len(set(ids))==len(ids) and set(ids)<=expected-eager-{'MiniMax','Anth-01','OAI-01','1-6'}
    if not ids:
        return {}
    info=json.loads(subprocess.run(['node',str(ROOT/'scripts/index_features.cjs')],
        input=json.dumps(ids), text=True, stdout=subprocess.PIPE, check=True).stdout)
    for key in ids:
        row=info[key]
        parser=LessonText(row['menu'])
        parser.feed(row.pop('html'))
        parser.close()
        assert list(parser.parts)==[k for k,_ in row['menu']], key+' section order'
        assert all(parser.parts.values()), key+' empty interactive text'
        search[key][:0]=[[anchor,' '.join(parts)] for anchor,parts in parser.parts.items()]
        for ext in ('js','css'):
            row[ext]=fingerprint(SITE/'features'/f'{key}.{ext}')
    return info


def fingerprint(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()[:12]


def encode(data):
    return json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</script','<\\/script')


def write_if_changed(file,content):
    if not file.exists() or file.read_text()!=content:
        temp=file.with_suffix(file.suffix+'.tmp')
        temp.write_text(content,encoding='utf-8')
        temp.replace(file)


def main():
    lib=Library()
    lib.chapters()
    lib.articles()
    lib.research()
    lib.write()


if __name__=='__main__':
    main()
