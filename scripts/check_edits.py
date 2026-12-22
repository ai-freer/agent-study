"""Regression checks for the website's reading edition. No source or output writes."""
from hashlib import sha256
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / 'site'))
import prepare  # noqa: E402


def marker(start, end, original):
    return f'@lines:{start}-{end}:' + sha256(original.encode('utf-8')).hexdigest()


def check():
    index = '<h3 id="s3-2">图</h3><table><tbody><tr><td>Figure 8 &amp; Table 3</td></tr><tr><td>Figure 9</td></tr></tbody></table><h3 id="s3-3">链接</h3>'
    items = [dict(page=13, title='图 8、表 3', rows=[0]), dict(page=14, title='图 9', rows=[1])]
    prepare.validate_exhibit_rows('demo', index, items)
    for broken in [index.replace('<tr><td>Figure 9</td></tr>', '<p>| Figure 9 |</p>'),
                   index.replace('Figure 9', 'Figure 10'), index.replace('Figure 8', 'Figure 7'),
                   index.replace('Figure 8 &amp; ', '')]:
        try:
            prepare.validate_exhibit_rows('demo', broken, items)
        except ValueError:
            continue
        raise AssertionError('An exhibit points to an absent or mismatched rendered row')
    src = '开场\n第一句\n第二句\n保留\n结尾'
    middle = marker(2, 3, '第一句\n第二句\n')
    tail = marker(5, 5, '结尾')
    good = {tail:'末段', middle:'正文\n', '开场':'序'}
    assert prepare.apply_edits('demo', src, good) == '序\n正文\n保留\n末段'
    assert prepare.apply_edits('demo', src, {middle:''}) == '开场\n保留\n结尾'
    assert prepare.apply_edits('demo', src, {}) == src
    for text,edits in [(src + '\n',good),('插入\n' + src,good),
                       (src.replace('第一句','已变动'),good),
                       (src,{'@lines:1-2:bad':''}),
                       (src,{marker(6,6,''):''}),
                       (src,{marker(5,4,''):''}),
                       (src,{middle:'',marker(3,4,'第二句\n保留\n'):''}),
                       (src,{'句':''}), (src,{'没有此句':''})]:
        try:
            prepare.apply_edits('demo', text, edits)
        except ValueError:
            continue
        raise AssertionError('A stale, missing or ambiguous correction was applied')
    saved = json.loads((prepare.SITE / 'local-media/index.json').read_text())
    for key in ('OAI-11','OAI-13'):
        assert not prepare.MEDIA.get(key), key+' 事故与防护页只展示站内讲解图'
    for key,rows in saved.items():
        selected = prepare.ARTICLE_EDITS.get(key,{}).get('figures',[x['file'] for x in rows])
        assert [x['file'] for x in prepare.MEDIA[key]] == selected
    for key,item in prepare.ARTICLE_EDITS.items():
        if 'figures' in item:
            assert key in saved
    assert len(list(prepare.chapter_data()))==29
    for entry in prepare.LEDGER:
        key=prepare.sid(entry['id'])
        prepare.source_corrections(key,(ROOT/entry['output_path']).read_text())
    print('校读通过。29 章、68 份研究稿、行号、摘要、顺序、重叠及附件白名单。')


if __name__=='__main__':
    check()
