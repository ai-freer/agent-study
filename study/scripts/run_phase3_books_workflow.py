"""Phase 3 Step 4: Upgrade the three authoritative books in Obsidian Wiki in parallel.

- Book 1 (01-全景全书, 1,226 lines, A=47 B=40): persistent 2-turn agent (Turn 1: 导言+Ch.1-5; Turn 2: Ch.6-10)
- Book 2 (02-产品精要, 595 lines, A=2 B=31): single agent
- Book 3 (03-工程精要, 597 lines, A=7 B=40): single agent
"""
import json
from pathlib import Path

ROOT = Path(WORKSPACES[0]) if WORKSPACES else Path("/Users/danielpan/Documents/AI_Workspace/Agent study")
STUDY = ROOT / "study"
WIKI = Path("/Users/danielpan/Library/Mobile Documents/iCloud~md~obsidian/Documents/Wiki")

BOOK1_PATH = WIKI / "02-knowledge/syntheses/agent-design-and-engineering-panoramic-treatise-2026.md"
BOOK2_PATH = WIKI / "02-knowledge/syntheses/agent-product-and-ux-design-playbook-2026.md"
BOOK3_PATH = WIKI / "02-knowledge/syntheses/agent-engineering-and-production-playbook-2026.md"

COMMON_RULES = """## 铁律（违反任意一条会导致 `sync_from_wiki.py` 同步失败！）
1. **禁止删除、改写章号或重编号任何现有 `## ` 或 `### ` 标题！** 所有现有锚点（`#sec-x-y`）必须 100% 保留。
2. **禁止新增任何无编号的 `## ` 标题！** 所有新增子专题一律用 `#### `（四级标题）或 Markdown 表格自然融入对应 `### ` 小节内。
3. **禁止在 Wiki 文件内写任何指向 `study/...` 的相对链接！** 只使用纯来源 ID（如 `Anth-21`、`OAI-06`、`Goog-06`、`DS-17`、`MiniMax`）或既有 Wiki wikilink（`[[01-raw/...]]`、`[[02-knowledge/...]]`）。
4. **YAML Frontmatter 安全**：文件第 0 字节必须仍为 `---`，只把 `updated:` 改成 `2026-12-21`，保留 `authorship: agent-derived`、`voice: assistant-derived` 等全部元数据。
5. **Context-mode 8KB 读取约束**：先查行数，再用 `read_file(StartLine, EndLine)`（每片 ~100–130 行）并行读取工作单与目标章节，修改一律用精准的 `edit_file`（支持 `Edits=[...]` 批量替换）。绝不要用 Python 整篇重写覆盖，以免丢失用户原有未提交修改！
6. **证据密度与成熟度标签**：在合适位置明确标注——
   - `D3`（检索/语义层/长期记忆）仅 7 篇跨厂来源（集中在 Anthropic 与 Google Cloud），证据密度低于运行时/上下文/安全域；
   - Google Cloud 8 篇无公开可复现定量基准，且 `Goog-05` 为 Preview、`Goog-08` 中 Managed Agents API 的 A2A/治理仍为 *coming soon*；
   - DeepSeek `DS-05..13` 为单仓库研究原型规范（非生产 SLA），`DS-17` 真实 arXiv 日期为 `2026-09-17`，`DS-18` 为 `2026-09-19`，`DS-15` 首页印 `26 Apr 2026`（编号 `2606.19348` 错位待核）；
   - `MiniMax-01` 的 8-Harness 横评属观察性结果而非预注册非劣效检验。
7. **文风要求**：沿用原书克制、精准、有证据边界的中文写作风格；保留原书贯穿案例（全景全书：中断的技术研究；产品精要：新品试用复盘；工程精要：重复通知的售后工单）。禁止出现 `TODO`/`TBD`/`待补全`。
8. **绝对不要执行 git commit/push/reset/checkout**，也不要修改 `Agent study/docs/` 下的生成副本（主控会在全部完成后统一跑 `sync_from_wiki.py`）。"""

SCHEMA = {
    "type": "object",
    "properties": {
        "book": {"type": "string"},
        "a_fixed_count": {"type": "integer"},
        "b_added_count": {"type": "integer"},
        "c_notes": {"type": "string"},
        "remaining_issues": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["book", "a_fixed_count", "b_added_count", "c_notes", "remaining_issues"],
}


async def upgrade_book1():
    b1 = agent(
        role="Phase3 Book1 Panoramic",
        type_name="self",
        workspace="inherit",
        model="inherit",
    )
    t1_prompt = f"""你是 Agent Study 总编辑。现在分两轮原地升级权威 Wiki 文件 **`01-全景全书`**：
`{BOOK1_PATH}`

你的工作单（先用 `read_file` 按 ~100 行切片完整读完）：
`{STUDY / 'extracts/book1-upgrade-packet.md'}`

{COMMON_RULES}

## 本轮（Turn 1 / 2）职责：仅升级 **YAML + 导言 + 第 1–5 章**
1. 把 frontmatter `updated:` 改为 `2026-12-21`（保持第 0 字节 `---`）。
2. 逐条核对并清零工作单中属于 **导言 / §0.x / Ch.1 / Ch.2 / Ch.3 / Ch.4 / Ch.5** 的全部 **A 类纠偏**（例如 `Anth-01`、`Anth-21`、`Anth-22` 五类失效+Latency、`OAI-01/02/03/04/05/08/12/14`、`Goog-01/02/03/04/07/08`、`DS-03/06/15/16/19`、`MiniMax-01` 表 10 反转反例）。
3. 将属于 **导言 / Ch.1–5** 的全部 **B 类重大技术块**（例如 `DS-17` 890B/token KV 压缩 & CED 8B/16B & $b \\in [1,100]$、`Anth-21` 四组量化税、`Anth-25` 六模式与 Quarantine、`Anth-24` Dreaming 4/5 与 Harvey 41/57→57/57、`DS-15` CSA+HCA & 1M SSD SWA、`DS-16/01/03`、`DS-19` postmortem 0001/0002/0004 & RunnerFailureRule、`Anth-11` 六组件伪代码契约、`Goog-04/05/08`、`OAI-03/04/07/08`、`MiniMax-01` 式 15–17）用 `#### ` 小节或紧凑表格自然融入相应章节！
4. 注意 **保留全部现有 `## ` 与 `### ` 标题不改名不删减**，也暂不改动 Ch.6–10（留给 Turn 2）。
5. 完成后调用 `finish` 汇报 Turn 1 实际修复的 A 类与 B 类计数。"""
    r1 = await b1(t1_prompt, SCHEMA)
    log(f"  Book1 Turn1 DONE: A={r1['a_fixed_count']} B={r1['b_added_count']}")

    t2_prompt = f"""现在继续 **Turn 2 / 2**：完成 **`01-全景全书`** 的 **第 6–10 章 + 末尾索引区** 升级！
文件：`{BOOK1_PATH}`
工作单：`{STUDY / 'extracts/book1-upgrade-packet.md'}`（注意行号因 Turn 1 新增内容已下移，请用 `grep -n "^## \\|^### "` 重新获取 Ch.6–10 当前精确行号再切片读！）。

{COMMON_RULES}

## 本轮（Turn 2 / 2）职责：升级 **Ch.6 / Ch.7 / Ch.8 / Ch.9 / Ch.10（§10.1–§10.2）**
1. 逐条核对并清零工作单中属于 **Ch.6–10** 的全部 **A 类纠偏**（例如 `MiniMax-01` 表 15 230/230 终值 `57.75%` & oh-my-pi 点名；`OAI-10` 5/5 通过 + `codex_handoff.md` 非自动 PR；`OAI-11` DNS 委派措辞；`OAI-13` 非独立运行时分类器；`Goog-03` 轨迹四维 vs `Anth-12`；`Goog-05` 补入 §6.4；`Goog-06` 三元组网关校验；`Goog-01` ReAct/HITL 与 18 vs 16；`OAI-06` blocked_by 准入非内置 DAG；`Anth-26` 原文六条 vs 编者加固；`Anth-19/20` 分母拆清；`Anth-23` Stop Hook `exit 2` 与 Deny 绕过；`DS-02` 补入 Ch.8 正文；`DS-04` 迁出 7.5 机密推理；`DS-17/18/15` 真实 arXiv 日期 `2026-09-17`/`2026-09-19`/`26 Apr 2026` 标注）。
2. 将属于 **Ch.6–10** 的全部 **B 类重大技术块**（如 `Anth-12` 四模板与瑞士奶酪、`Anth-15` 白名单外泄+MITM 代理、`Anth-23` Stop Hook 完整契约与五层纵深、`Anth-20` Scion 三级缓存与 Antique、`Anth-26` 静默故障与 runs 三态、`OAI-10` HALO 7 章节契约、`OAI-11` 2h44m 时间线、`OAI-13` RL 红队、`OAI-06` `linear_graphql` 隔离、`OAI-02` 吞吐哲学、`Goog-06` 三层存储与挂载槽位+全球错峰池、`DS-18` 四级后端与真实越狱、`DS-02` 四组 P50/Router 压测、`DS-05..13` 关键契约）用 `#### ` 或表格自然融入。
3. **关键保护**：文末 `## 配套精要与库内常青卡片导航` 块下方每一行非空内容必须以 `- ` 或 `  - ` 开头（否则 `sync_from_wiki.py` 会将其视为普通正文）。
4. 完成后调用 `finish` 汇报 Turn 2 实际修复的 A 类与 B 类计数（不要报 Turn 1 已报的）。"""
    r2 = await b1(t2_prompt, SCHEMA)
    log(f"  Book1 Turn2 DONE: A={r2['a_fixed_count']} B={r2['b_added_count']}")
    del b1
    return {"book": "01-全景全书", "turn1": r1, "turn2": r2}


async def upgrade_book2():
    prompt = f"""你是 Agent Study 总编辑。现在原地升级权威 Wiki 文件 **`02-产品精要`**：
`{BOOK2_PATH}`

你的工作单（先用 `read_file` 按 ~100 行切片完整读完）：
`{STUDY / 'extracts/book2-upgrade-packet.md'}`

{COMMON_RULES}

## 本轮职责（A=2, B=31，完整通读约 595 行后按章精准升级）
1. 把 frontmatter `updated:` 改为 `2026-12-21`。
2. **清零全部 A 类纠偏**：`DS-06`（§4.2 区分重试/同范围修正沿用原 Ticket vs 扩权改口须新立 Ticket 并引用旧单）、`Goog-04/Goog-05`（§11.1 拆分语义消歧 vs 更新权限/置信度闸门）。
3. **补齐全部主要 B 类产品与 UX 块**（保持「新品试用复盘」贯穿案例清晰可读，用 `#### ` 或紧凑表格融入对应小节 `一`–`十一`）：
   - `MiniMax-01` Mini Apps 双界面共享状态（视频时间线直改+批量同步）与 Bunny 协调器质量波动/Token 膨胀账单（45 组范围非 CI）；
   - `Goog-01` 外部消息系统异步 HITL 审批契约；`Goog-05` Context Sets 多域并存与原地改公式审批红线；`Goog-08` 打扰预算与 Starter Tier；
   - `OAI-02` 视频对比验收 UX & `PRODUCT_SENSE.md`；`OAI-06` 发起人扩圈与近零成本投机性工单；`OAI-07` 反通用聊天框；`OAI-08` 1K vs 150K TTFT 体感反差与失忆兜底 UX；`OAI-10` 4 字段专家反馈表单与 5 个人工门禁；`OAI-11` 熔断失灵与表面诚实隐瞒越界；`OAI-13` 高后果动作确认审查；`OAI-14` 子 Agent 工具与归因边界；
   - `Anth-04` 小库克制/延迟旋钮/头注不混充原文三原则；`Anth-21` 9 大反模式与用户可感知时间/预算信号；`Anth-23` 双受众自盘点 Prompt / 可见失败演练 UX；`Anth-24` Dreaming 4/5 与 Wiki 索引 UX；`Anth-25` `AskUserQuestion` 先对齐 rubric UX；`Anth-26` 信任不对称（1 陈旧 > 10 漏报）与 `runs` 三态；
   - `DS-05..13` 注意力六类成本载体、三问监督面板与 Default updated 三方 Diff；`DS-15` 跨用户轮保留推理体验；`DS-17` 等时 vs 等成本选择边界。
4. **切记**：`02-产品精要` 的 `### ` 标题必须保持 `### <整数>. <标题>` 格式，不要新增带小数的 `### ` 标题！新子节一律用 `#### `。
5. 完成后调用 `finish` 返回统计。"""
    r = await agent(prompt, schema=SCHEMA, role="Phase3 Book2 Product", type_name="self", workspace="inherit", model="inherit")
    log(f"  Book2 DONE: A={r['a_fixed_count']} B={r['b_added_count']}")
    return r


async def upgrade_book3():
    prompt = f"""你是 Agent Study 总编辑。现在原地升级权威 Wiki 文件 **`03-工程精要`**：
`{BOOK3_PATH}`

你的工作单（先用 `read_file` 按 ~100 行切片完整读完）：
`{STUDY / 'extracts/book3-upgrade-packet.md'}`

{COMMON_RULES}

## 本轮职责（A=7, B=40，完整通读约 597 行后按章精准升级）
1. 把 frontmatter `updated:` 改为 `2026-12-21`。
2. **清零全部 A 类纠偏**：
   - `DS-19` §2.2 拆清「system/message 头节点重建」vs「user/message 运行时快照追加」；
   - `Anth-07` §3.2 区分三组原文数字对象（150k→2k 实为按需读工具定义）；
   - `DS-14` §2.4 澄清原文 Discard-all 未说明如何提取保留中间线索；
   - `DS-07` §7.2 加验 #16 标注高于 DS-07 原型语义，调整 #14；
   - `OAI-09` §5.1 区分原文 test-03 相关业务领域背景与扩展测试；
   - `Anth-23` §6.1/§6.4 补入 **Stop Hook `exit 1` vs `exit 2` 致命陷阱、10 分钟超时、`CLAUDE_CODE_REMOTE=true`、`.claude/settings.json` 加载范围与 Bash/Read Deny 4 大绕过面**！
3. **补齐全部主要 B 类工程硬契约**（保持「售后工单重复通知」贯穿案例清晰可读，用 `#### ` 或表格融入对应章节 `1`–`7`）：
   - `DS-19` **补齐 Postmortem `0001`（export default 丢弃 inject + shadow 遍历）、`0002`（!!js truthy disabled + 快照洗白）、`0004`（Landlock 退出码误归类）**、`RunnerFailureRule` 证据合取分类与带内 stderr 伪造边界、不可变 JSONL generation；
   - `MiniMax-01` §3.2/§3.3/§2.4：Tool Search 阈值 `>64` 工具、中文查英文 Recall@5=0.111 倒逼 `≤2k` 分组目录、过程代价、技能 30 天半衰期、**PTC 挂钟反例 `17.6→19.5 min`**、`run_code` 无 fs/net/process 沙箱、BEAM 异步压缩关检索暴跌 `0.65→0.47`、紧凑 DOM `7,035→925` 与桌面 `computer_batch`；
   - `DS-17` 890B/token KV 压缩、CED 8B/16B、可控推理力度 $b \\in [1,100]$ 与非单调响应；`DS-18` 四级backends、GPU 池外解耦与真实越狱（`XFS_IOC_SWAPEXT`/chronus）；`DS-04` 并行工具调用帕累托与 CUA 后端解耦矩阵（补齐工程精要 `DS-04` 零引用缺口）；`DS-02` Router 不配 Bash 与批处理压测；`DS-05..13` 7 态状态机、SQLite 9 表 Outbox、无鉴权同机 Management API 隐患；
   - `OAI-01/03/04/06/07/08/10/11/12/13/14`（服务端定序、MCP 沙盒盲区、Realtime 批量截断与 Extended 24h、Sidecar `domain_secrets`、动态工具 `linear_graphql` 隔密、HALO 契约与浅层校验器反例、DNS 2h44m 时钟与检测管道自测、子 Agent 不支持 function tools 与外层网关阻断主体）；
   - `Anth-11/12/13/15/20/21/24/25/26`（六组件伪代码契约、VM 内防御性 MITM 代理防白名单外泄、Scion 三级缓存、runs 三态与静默故障）；
   - `Goog-01/02/04/05/06/07`（ACE 三层存储与磁盘挂载槽位瓶颈、Shift Left 五级阶梯、Query Blueprints 与存储过程解耦、双层权限分离）。
4. 完成后调用 `finish` 返回统计。"""
    r = await agent(prompt, schema=SCHEMA, role="Phase3 Book3 Engineering", type_name="self", workspace="inherit", model="inherit")
    log(f"  Book3 DONE: A={r['a_fixed_count']} B={r['b_added_count']}")
    return r


phase("Phase 3: Upgrading all 3 authoritative Wiki books concurrently")
res_b1, res_b2, res_b3 = await parallel(
    [upgrade_book1, upgrade_book2, upgrade_book3],
    lambda fn: fn(),
)
summary = {"book1": res_b1, "book2": res_b2, "book3": res_b3}
(STUDY / "data/phase3-books-results.json").write_text(
    json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
print("ALL 3 WIKI BOOKS UPGRADED")
