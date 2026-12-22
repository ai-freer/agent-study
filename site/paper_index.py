"""Join the five papers' physical PDF pages to their §3.2 reading tables.

The same table row can cover several numbered exhibits. Conversely, a page
can carry multiple exhibits or the remainder of an algorithm. Use the PDF
index for page placement and the Markdown for the row order and descriptions.
"""
import re


KIND = {'Figure': '图', 'Table': '表', 'Algorithm': '算法', 'Listing': '代码'}
REFERENCE = re.compile(r'\b(Figure|Table|Algorithm|Listing)s?\s+(\d+(?:\s*[/–—-]\s*\d+)*)')

# Separate shared rows and replace ambiguous shorthand with the distinction
# visible on that particular PDF page. Other captions follow the study copy.
NOTES = {
    'DS-14': {
        '图 1': '8 项推理与 Agent 基准对照。Codeforces 使用独立的评分轴，并非所有模型都参加了全部项目',
        '图 3': '在 H800 集群上，对照 V3.1-Terminus 与 V3.2 在不同位置的预填充和解码成本，单位为每百万 Token',
        '图 4': '跟随两次工具调用读到下一条用户消息，观察思考记录何时清空，工具调用和结果如何保留',
        '图 5': '九张训练曲线对照合成通用任务、代码任务与搜索任务的迁移效果，观察 τ²-Bench、MCP-Mark 和 MCP-Universe',
        '图 6': '横轴为实际执行步数，纵轴为 BrowseComp 准确率。摘要、两种丢弃策略和并行采样的点落在不同步数上，比较时分开看实测点和连线',
        '表 2': '19 行评测结果。HLE 在知识推理和搜索任务中各出现一次，比较前先核对能否使用工具',
        '表 3': '推理模型的准确率与输出量，括号里是输出 Token 数，单位为千',
        '表 4': 'V3.2-Speciale 的四项竞赛成绩。ICPC 栏记录每道通过题的提交次数',
        '表 5': '50 道随机抽取的合成任务，比较一次、两次和四次机会下的通过率',
        '表 6': '纯推理任务的系统提示与输出格式',
        '表 7': '非思考模式如何声明工具和调用格式',
        '表 8': '在多轮推理过程中插入工具调用的模板',
        '表 9': '7 项基准的思考与非思考模式得分。Terminal Bench 2.0 行用 Claude Code 框架，题注另列 Terminus 的非思考得分',
    },
    'DS-15': {
        '图 1': '左侧比较 7 项基准。右侧对照输入长度增加时，V4-Pro、Flash 和 V3.2 的单 Token 计算量与累计 KV 缓存',
        '图 3': 'CSA 先压缩 KV，再用索引器选出 Top-k，与滑动窗口中的局部信息合并',
        '图 4': 'HCA 将更多 Token 合并为一条 KV，保留局部滑动窗口。可对照第 9 页的 CSA',
        '算法 1': '补录自论文第 14 页。原精读的图表清单漏列了 Muon 优化器，参见精读 2.1 节。按动量累积、正交化、缩放和权重更新的顺序阅读',
        '图 5': 'MoE 层通信与计算怎样重叠。图中 Comet 的 1.42 倍和 Wave 的 1.92 倍是理论加速比',
        '图 7': '工具调用与普通对话在新一轮用户输入到达时，如何分别保留和清理历史思考记录',
        '图 8': 'Putnam-200 的 Pass@8 与 Putnam-2025 高计算预算下的 120/120 分采用不同评测条件',
        '图 9': 'MRCR 八线索子集的平均 MMR 随长度变化，128K 后明显回落。与图 8 的数学成绩分开看',
        '图 11': '30 项中文办公任务中，V4-Pro-Max 与 Opus-4.6-Max 的胜、平、负比例',
        '图 12': '逐项对照完成度、指令遵循、内容质量与排版美观',
        '图 13': '茶饮品牌和北京地铁联合营销方案的部分输出',
        '图 14': '两种纳斯达克定投方案对比的部分输出',
        '图 15': '分析 2020–2025 年诺贝尔科学奖的 PDF 报告节选',
        '表 2': '三档推理模式的特征、用途与响应方式',
        '表 3': 'Think Max 档注入的系统提示',
        '表 4': 'V4 的 DSML 工具调用格式，包括参数和示例',
        '表 5': '六组 Quick Instruction 辅助任务的专用 Token 与格式',
        '表 6': 'V4-Pro-Max 与其他五种模型的基准成绩，注意各自推理档位',
        '表 7': '同系列 Flash 和 Pro 两种尺寸、三种推理模式的内部对照',
        '表 9': '869 道题中 Agent 搜索与 RAG 的胜负和平局',
        '表 10': '两种搜索方式的平均预填充和输出 Token。Agent 平均调用工具 16.2 次，多数并行，RAG 一栏未列调用次数',
        '表 11': '另一组 956 道检索问答中 V4-Pro 与 V3.2 的对照',
        '表 12': '3,170 道中文实用写作任务，按类别核对 V4-Pro 和 Gemini-3.1-Pro 的胜负',
        '表 13': '比较 V4-Pro 和 Gemini-3.1-Pro 的指令遵循与写作质量。总计及两组胜负平各为 2,837，分行题数相加为 2,846，相差 9 题，原因未说明',
        '表 14': '196 道复杂指令与多轮写作任务，比较 V4-Pro 和 Claude Opus 4.5',
    },
    'DS-16': {
        '图 1': 'Fiber 的四种生命周期状态以及未注册的空节点。区分编排操作和自动触发的状态变化',
        '表 1': '各条操作与生命周期规则会改写哪些 Fiber 字段，哪些字段保持不变',
        '表 2': '从理论概念对照 Cordis 的上下文、效应、存储和组件生命周期实现',
        '算法 1': '用 execute 与 effect 跟踪逆操作。第 6 行的复合次序与第 40 页表 1 的写法有出入，对照第 62 页的后进先出说明和两步演练',
        '算法 2': '按域查找、设置和删除绑定。页末引出算法 3 的通知机制，伪代码在第 61 页',
        '算法 3': '第 60 页末是机制说明。第 61 页给出完整伪代码，逐项检查依赖和作用域后才触发刷新',
        '算法 4': '把子组件的生命周期登记为父上下文中的效应',
        '算法 5': '第 1–16 行，刷新目标并启动重载或卸载。接第 63 页',
        '算法 6': '沿父链读取已提交的视图，区分尚未激活和未声明的依赖',
        '算法 7': '第 1–10 行，记录域变更并重新加载。接第 67 页',
        '算法 8': '第 1–5 行，初始化热替换的模块分类。接第 68 页',
        '算法 9': '遍历依赖树，识别需要重新加载的条目',
        '算法 10': '备份模块缓存、重载失效项，并在出错后恢复旧模块',
    },
    'DS-17': {
        '图 1': '左侧比较 Agent 基准。右侧是每 Token 的全局 KV 字节数，V4.1-Flash 约为 V4-Flash 的四分之一、V1 的 1/437',
        '图 3': '编码器与解码器各 20 层。沿图追踪 CSA2、DeepSeek-ViT、Engram、Single-Pass mHC 和 DSpark 的位置',
        '图 9': '实线看 Pass@1，虚线看平均输出 Token。对照推理任务均值与两个编码基准',
        '表 4': '固定 Max 档，比较 6 类框架的 8 种工具配置。配置还改变了提示词和交互协议',
        '图 10': '比较单 Agent 和团队在不同限时下的表现。左右两图分别采用 Almost@1 和 Mean@5，未固定总费用',
        '图 11': '同一检查点在三种脚手架和两项编码基准上的输出长度与 Pass@1，观察加大推理力度后两者是否同步上升',
        '图 12': '八项推理基准分别对照推理力度、Pass@1 与平均输出 Token。逐条读曲线，不能假定每一档都严格上升',
    },
    'DS-18': {
        '代码 1': 'libdsec 如何建立容器会话、设置资源与网络规则，再执行操作并释放会话',
        '图 3': '准备、工具调用与测试三个阶段的 CPU 和内存变化',
        '表 2': '一周活跃镜像、工作区与快照。82.8 TB 与 50.9 TB 表示总容量',
        '图 4': '升级同一个工具包时，整镜像和分层方案分别要重建哪些部分',
        '图 5': '按申请资源归一化的平均与峰值使用率，区分 CPU 和内存',
        '图 6': '单台生产节点一天内的并发曲线，峰值为 1,048 个容器和 524 个 microVM',
        '图 7': '一周抽样的生命周期分布，两类沙箱的第 99 百分位都超过 3 小时',
        '图 8': '同一任务内复用一份镜像的沙箱数量分布',
        '表 3': '五种编程语言的镜像，运行时实际访问的数据比例为 4.2%–13.3%',
        '图 10': '8,192 个容器突发创建时，比较 EROFS、Docker 冷拉和全缓存的完成时间与磁盘写入量',
        '图 11': '改变工具包分发方式，观察分层挂载和逐个解压的 CPU 使用率与磁盘写吞吐',
    }
}

CONTINUATION = {
    ('DS-16', 63, '算法 5'): '续第 62 页，第 17–34 行。重载后核对目标，卸载前等待下游退出，再释放资源',
    ('DS-16', 67, '算法 7'): '续第 66 页，第 11–18 行。迁移本域持有的绑定，通知受影响的依赖',
    ('DS-16', 68, '算法 8'): '续第 67 页，第 6–22 行。反复传播分类结果，直到不再变化',
}


def labels(cell):
    """Resolve e.g. Figure 3 / 4, Algorithms 8–10, or Figure 8 & Table 3."""
    for kind, numbers in REFERENCE.findall(cell):
        for group in numbers.split('/'):
            bounds = [int(n) for n in re.split('[-–—]', group)]
            for n in range(bounds[0], bounds[-1] + 1):
                yield f'{KIND[kind]} {n}'


def validate_exhibit_rows(key, rendered, media):
    """Every figure link must land in the intended, actually rendered table row."""
    index = rendered.partition('id="s3-2"')[2].partition('id="s3-3"')[0]
    if index.count('<table') != 1:
        raise ValueError(f'{key}: expected one figure index in §3.2')
    cells = re.findall(r'<tr><td[^>]*>(.*?)</td>', index, re.S)
    actual = [set(labels(re.sub('<[^>]+>', '', cell))) for cell in cells]
    expected = [set() for _ in cells]
    for page in media:
        refs = set(page['title'].split('、'))
        covered = set()
        for n in page['rows']:
            if not 0 <= n < len(actual) or not refs.intersection(actual[n]):
                raise ValueError(f'{key}: §3.2 p.{page["page"]} has no matching rendered row {n + 1}')
            expected[n].update(refs.intersection(actual[n]))
            covered.update(refs.intersection(actual[n]))
        if page['rows'] and refs != covered:
            raise ValueError(f'{key}: §3.2 incomplete labels for p.{page["page"]}')
    if not actual or any(not row for row in actual) or actual != expected:
        raise ValueError(f'{key}: §3.2 row without a matching original exhibit')


def paper_media(key, body, items):
    rows, descriptions = {}, {}
    for line in body.splitlines():
        if not line.startswith('|'):
            continue
        label, _, rest = line[1:].partition('|')
        refs = list(labels(label))
        if not refs:  # Header or separator.
            continue
        # DS-14 has an extra English title. In the other tables everything
        # after the page field is a description, which can itself contain |.
        summary = rest.strip().rstrip('|').split('|', 2 if key == 'DS-14' else 1)[-1]
        summary = summary.strip().replace(chr(96), '').replace('**', '').rstrip('。')
        index = len(descriptions)
        descriptions[index] = summary
        for ref in refs:
            if ref in rows:
                raise ValueError(f'{key}: duplicate §3.2 label {ref}')
            rows[ref] = index
    result, seen = [], set()
    for item in items:
        page, refs = item['page'], item['labels']
        focus = item.get('focus', 0.0)
        if item['file'] != f'p{page:02}.png' or not refs or not 0 <= focus < 1:
            raise ValueError(f'{key}: invalid page {item}')
        caption, linked = [], []
        for ref in refs:
            if ref in rows:
                linked.append(rows[ref])
            elif (key, page, ref) != ('DS-15', 14, '算法 1'):
                raise ValueError(f'{key} p.{page}: missing §3.2 row for {ref}')
            continuation = CONTINUATION.get((key, page, ref))
            if bool(continuation) != (ref in seen):
                raise ValueError(f'{key} p.{page}: unexpected repeat or missing start of {ref}')
            seen.add(ref)
            note = continuation or NOTES.get(key, {}).get(ref) or descriptions[rows[ref]]
            if not note or any(mark in note for mark in ('<', '>', '$', '../', 'http')):
                raise ValueError(f'{key}: invalid caption for {ref}')
            caption.append((ref + '　' if len(refs) > 1 else '') + note + '。')
        result.append(dict(file=item['file'], page=page, title='、'.join(refs), focus=focus,
                           caption=''.join(caption), rows=sorted(set(linked))))
    if set(rows) - seen:
        raise ValueError(f'{key}: §3.2 labels without a page {sorted(set(rows) - seen)}')
    return result
