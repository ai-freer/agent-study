"""Render and verify the editorial ledger. Scores are assigned only by reviewers."""
import argparse
from datetime import date
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TABLE = ROOT / "Agent-Study-质量总表.md"
LEDGER = ROOT / "quality/ledger.json"
WEB = ROOT / "quality/index.html"
STATES = {"待审", "首轮立项", "分镜", "制作中", "待交叉评审", "待试读", "待浏览器", "待盲审", "待复评", "待复核", "内部通过"}
DIMENSIONS = ("内容消化", "二次研究", "教学设计", "互动价值", "拆解粒度", "视觉表达", "学习迁移")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, f"重复键 {key}")
        result[key] = value
    return result


def revision(paths):
    digest = hashlib.sha256()
    for path in paths:
        digest.update(path.encode() + b'\0')
        digest.update((ROOT / path).read_bytes())
    return digest.hexdigest()[:12]


def fmt(s):
    return s.replace('|', r'\|').replace('\n', ' ')


def marks(numbers):
    return '·'.join(map(str, numbers))


def build():
    data = json.loads(LEDGER.read_text(), object_pairs_hook=unique)
    lib, _ = json.JSONDecoder().raw_decode((ROOT / "site/content.js").read_text().split("window.LIB=")[1])
    catalog = []
    for i, book in enumerate(lib["books"]):
        for c in book["chapters"]:
            href = "#topic" if c['key'] == "1-6" else f"#learn/{i}/{c['number']}"
            catalog.append((c['key'], c['title'], ['学习全集','产品专题','工程专题'][i], href))
    require(len(catalog) == 29 and len(lib["sources"]) == 68, "第一阶段应有 29 章和 68 篇资料")
    catalog.extend((s['key'], s['title'], s['vendor'], '#source/'+s['key']) for s in lib['sources'])
    keys = {item[0] for item in catalog}
    require(len(keys) == 97 and keys == set(data), f"与站点目录不一致 {keys ^ set(data)}")
    batches=json.loads((ROOT/'quality/batches.json').read_text())
    planned=[k for b in batches for k in b['ids']]
    require(len(planned)==len(set(planned))==91 and set(planned)=={k for k in keys if data[k].get("batch")!=1}, "扩站批次与余下 91 页不一致")
    labels={1:'六篇试点',**{item['batch']:item['title'] for item in batches}}
    for item in batches:
        require(all(data[k].get('batch')==item['batch'] for k in item['ids']),item['title']+' 批次不符')
    passed = sum(r["state"] == '内部通过' for r in data.values())
    lines = ["# Agent Study · 97 页质量总表", "",
             "[创作与验收规范](Agent-Study-互动精读创作与验收规范.md)　·　[逐页数据和两轮评语](quality/ledger.json)　·　[学习地图](site/index.html#map)", "",
             f"**内部通过 {passed} / 97**　｜　学习全集 11 章、产品 11 章、工程 7 章、资料 68 篇。下一次复核为计划日期，原文或机制有变化可提前。", "",
             "旧分按内容、互动、粒度排列，左侧为 AGY 原生分审，右侧为独立复核。2026-12-21 的两轮各 97 条，含四个早期样板。AGY 主审遇到配额限制，按十份已交回的分组报告逐行汇总。旧分只描述改版前快照。", "",
             "新分依次为" + "、".join(DIMENSIONS) + "，每项 2 分。— 表示尚未验收。点编号看页面，点版本看研究材料。当前学习问题可随分镜调整。", "",
             "## 首轮六篇", "",
             "七项分数记录首轮整页 AI 内审。后续 AGY 仅复审改动，另列结论，不重算整页得分。初评、异议、返工和复评依据见单篇记录。真人试读与用户意见单独登记。", "",
             "| 页面 | 主创与分镜 | 交叉评审与返工 | 初评 | 整页内审复评 | AGY 改动复审 | 状态 | 真人试读 | 用户审阅 |", "|---|---|---|---|---|---|---|---|---|"]
    details, html_rows = [], []
    expansion=['','## 扩站批次','',
        '按学习问题组织批次。独立盲审只记录实际回执。待审、待复核与待盲审均不计入通过数。','',
        '| 批次 | 页面 | 交叉审查 | AGY 盲审 | 状态 |','|---|---|---|---|---|']
    batch_rows=[]
    group = None
    for key, title, area, href in catalog:
        row = data[key]
        require(row['state'] in STATES and row['objective'].strip(), key+" 状态或目标无效")
        require((ROOT / row["material"]).is_file(), key+" 缺研究稿")
        date.fromisoformat(row['next'])
        if row["state"] != "待复核":
            require(row["version"] == lib["versions"][key], key+" 精读材料有变化，请复核")
        old = row['baseline']
        require(len(old)==2 and all(len(x)==3 and len(x[0])==3 and all(n in [0,1,2] for n in x[0]) and x[2] for x in old), key+" 旧评语不完整")
        scores = row["scores"]
        if scores is not None:
            require(len(scores)==7 and all(type(n) is int and n in [0,1,2] for n in scores), key+" 七项评分无效")
        brief, review = (f"quality/{name}/{key}.md" for name in ('briefs','reviews'))
        tone = {'产品专题':'product','工程专题':'engineering'}.get(area,'map')
        html_rows.append(dict(row, id=key, area=area, title=title, href=href, tone=tone,batchLabel=labels[row['batch']],
                              brief=(ROOT/brief).is_file(), review=(ROOT/review).is_file()))
        passed_now = row["state"] == '内部通过'
        delta = row.get("changeReview")
        if delta:
            require(delta["decision"] in {"通过","需改","待证"} and delta["scope"].strip(), key+" 缺改动复审意见")
            require(date.fromisoformat(delta["date"]) >= date.fromisoformat(row["verified"]), key+" 改动复审日期早于整页内审")
            require(len(delta["from"]) == 12 and delta["from"] != row["revision"], key+" 缺改前版本")
            require((ROOT / "quality" / delta["report"]).is_file(), key+" 找不到改动复审记录")
            require(not passed_now or delta["decision"] != "需改", key+" 改动仍需修订")
        first = row.get('firstReview')
        integration=row.get('integration')
        if integration:
            require(row['batch']==1 and (ROOT/'quality'/integration['report']).is_file(),key+' 需共享接入复检记录')
            require(integration['from']==row['revision'],key+' 接入复检基线已过期')
            date.fromisoformat(integration['date'])
        independent=row.get('blindReview')
        if independent:
            require(independent.get('decision') in ('通过','需改','待证') and independent.get('note','').strip(),key+' 缺 AGY 意见')
            require((ROOT/'quality'/independent['report']).is_file(),key+' 缺 AGY 回执')
            require(len(independent.get('revision',''))==12,key+' 缺盲审版本')
            date.fromisoformat(independent['date'])
        if first:
            require(first['by'] and first['by'] != row.get('author') and len(first['revision']) == 12, key+' 首次审稿记录无效')
            require(len(first['scores'])==7 and all(type(n) is int and n in [0,1,2] for n in first['scores']), key+" 初评七项无效")
            require(len(first['veto'])==3 and all(type(n) is bool for n in first['veto']), key+" 初评缺否决检查")
        if passed_now:
            require(scores == [2]*7 and row.get('veto') == [False]*3 and all(n is False for n in row['veto']), key+" 分数或否决项未通过")
            require((ROOT / brief).is_file() and (ROOT / review).is_file(), key+" 缺创作或验收证据")
            require(first and first['by'] in row['reviewers'] and row.get('blindReader') in row['reviewers']
                    and row['blindReader'] != first['by'] and row['author'] not in row['reviewers'], key+" 缺独立审稿人或独立读者")
            verified=integration['revision'] if integration else row['revision']
            require(row.get('files') and verified==revision(row['files']), key+" 已验收文件有变化，请复核")
            if row['batch']>1:
                require(independent and independent['decision']=='通过' and independent['revision']==verified,key+' 缺当前版本的独立盲审')
                require(row.get('browserCheck')==verified and row.get('crossCheck')==verified,key+' 缺当前版本的浏览器或交叉验收')
            date.fromisoformat(row['verified'])
        url = f"[{key}](site/index.html{href})"
        if row.get('batch') == 1:
            author = row.get('author','待分配')
            plan = f"[{author}]({brief})" if (ROOT/brief).is_file() else author
            decision = f"[记录]({review})" if (ROOT/review).is_file() else '待评'
            initial = str(sum(first['scores']))+'/14'+(' · 否决' if any(first['veto']) else '') if first else '—'
            final = str(sum(scores))+'/14' if scores is not None else '—'
            change = f"[{delta['decision']}](quality/{delta['report']})<br>{delta['date']}" if delta else '—'
            lines.append(f"| {url} | {plan} | {decision} | {initial} | {final} | {change} | {row['state']} | {row['reader']} | {row['ownerReview']} |")
        else:
            first_link=f"[{first['by']}]({review})" if first and (ROOT/review).is_file() else '—'
            outside='—'
            if independent:
                when = '' if independent['revision']==row['revision'] else '上一版 · '
                outside=f"[{when}{independent['decision']}](quality/{independent['report']})"
            batch_rows.append((row['batch'],f"| {row['batch']} · {labels[row['batch']]} | {url} | {first_link} | {outside} | {row['state']} |"))
        if group != area:
            group = area
            details.extend(["", "## "+area, "", "| ID | 标题 · 学习问题 | 材料版本 | 旧分审 / 复核 | 整页内审七项 | 状态 | 计划复读 |", "|---|---|---|---|---|---|---|"])
        baseline = " / ".join(marks(x[0]) for x in old)
        grade = marks(scores)+f"（{sum(scores)}/14）" if scores is not None else '—'
        version = f"[{row['version']}]({row['material']})"
        note = '<br>下次复核　'+fmt(row['followup']) if row.get('followup') else ''
        details.append(f"| {url} | {fmt(title)}<br>{fmt(row['objective'])}{note} | {version} | {baseline} | {grade} | {row['state']} | {row['next']} |")
    source = (ROOT/'scripts/quality-layout.html').read_text()
    records = json.dumps(html_rows,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    lines.insert(2,'[筛选、逐篇展开与试读](quality/index.html)　·　[本期六篇](site/index.html#selection)　·　[AGY 改动复审](quality/reviews/AGY-改动复审.md)　·　[整页内审与实测范围](quality/reviews/README.md)\n')
    expansion.extend(s for _,s in sorted(batch_rows,key=lambda x:x[0]))
    return "\n".join(lines+expansion+details)+"\n", source.replace('__LEDGER__',records)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="同步 Markdown 与可筛选的 HTML 总表")
    args = parser.parse_args()
    text, html = build()
    if args.write:
        TABLE.write_text(text)
        WEB.write_text(html)
    require(TABLE.exists() and TABLE.read_text()==text, "总表尚未同步，请运行 python3 scripts/quality.py --write")
    require(WEB.exists() and WEB.read_text()==html, "可筛选总表不同步，请运行 python3 scripts/quality.py --write")
    print("质量总表校验通过 · 29 章 + 68 篇，原生分审与复核各 97 条。")
