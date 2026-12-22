"""Dynamic workflow: 5-way parallel Phase 2 vendor evolutionary monographs.

Args:
  vendors: optional list subset of ["anthropic", "openai", "google-cloud", "deepseek", "minimax"]
  force: bool (default False)
"""
import json
from pathlib import Path

ROOT = Path(WORKSPACES[0]) if WORKSPACES else Path("/Users/danielpan/Documents/AI_Workspace/Agent study")
STUDY = ROOT / "study"
DATA = STUDY / "data"
LEDGER = json.loads((DATA / "corpus-ledger.json").read_text(encoding="utf-8"))

VENDOR_SPECS = [
    {
        "key": "anthropic",
        "vendor": "Anthropic",
        "output_path": "study/vendors/01-Anthropic-体系纵深与代际演进.md",
        "packet_path": "study/extracts/vendor-packet-anthropic.md",
        "title": "Anthropic Agent 体系纵深与代际演进（2024.09–2026.12 · 26 篇全量梳理）",
        "date_span": "2024-09-19 至 2026-12-16",
        "existing_docs": ["docs/专题/Anthropic-工程导读.md"],
        "target_size": "45–75 KB",
        "is_minimax": False,
        "pivot_dossiers": [
            "Anth-01", "Anth-02", "Anth-09", "Anth-10", "Anth-11", "Anth-12",
            "Anth-14", "Anth-15", "Anth-18", "Anth-19", "Anth-20", "Anth-21",
            "Anth-22", "Anth-23", "Anth-24", "Anth-25", "Anth-26",
        ],
        "spine": """### Anthropic 专属分析主轴（必须贯穿全文）
沿 27 个月、E1→E4 四阶段完整展开，严禁平均铺陈：
- **E1 奠基期（2024.09–2025.06）**：`Anth-04` Contextual Retrieval（5.7%→1.9% 检索失败率）→ `Anth-01` 简朴可组合工作流（含"何时及如何使用框架"、透明度原则、信任环境）→ `Anth-02` 多 Agent 研究系统（15× token、90.2% 广度评测提升）→ `Anth-16` 机密推理 Trusted Loader。
- **E2 工业化期（2025.09–2026.01）**：`Anth-05` ACI 与让 Agent 改工具 → `Anth-03` 注意力预算与上下文腐烂 → `Anth-08` Agent Skills 三层渐进披露 → `Anth-13` 文件+网络双界 OS 沙箱 → `Anth-07` Code Execution with MCP → `Anth-06` 高级工具三板斧（Tool Search/PTC/Examples）→ `Anth-09` 跨窗口初始化+进度交接 Harness → `Anth-12` 评测解剖学（pass@k vs pass^k、三类 Grader）。
- **E3 规模化与托管解耦期（2026.02–2026.06）**：`Anth-17` 基础设施噪声（6 pt 资源差异）→ `Anth-18` 16 并行 Claude C 编译器（Ralph-loop + 文件锁）→ `Anth-10` Planner/Generator/Evaluator（及 Sprint 退场）→ `Anth-14` Auto Mode 两阶段防污染分类器（93% 弹窗批准率）→ `Anth-11` Meta-Harness（大脑/双手/会话三元解耦，首字延迟 p50 -60%/p95 >90%）→ `Anth-15` 跨产品三层遏制与云端零信任 → `Anth-25` 动态工作流（临时代码批量调度）。
- **E4 三大自我修正与终局校准期（2026.10–2026.12）**：
  1. **Anth-21 Unhobbling**：删减 >80% 系统提示词无损、FLT 将 Prove2Me 替换为 **Git + 共享 SQL（5 类表供 1,000 Agent 读写，输出 token 降为 1/3）**、验证仪式 +23%、强制委派 +55%、6k vs 40k 软倒计时 37/90 vs 90/90、助推词 +11%；
  2. **Anth-22 折叠子代理**：大型企业 **5 类失效模式（务必包含 Latency 与客户单主循环约快 2× 实测口径）** 与 3 条保留子 Agent 判准（含工具选择困难/提示词冲突）；
  3. **Anth-23 重思最佳实践**：从提示词技巧迁向环境脚手架/CI/独立评审，务必详述 **Stop Hook exit 1 vs exit 2 陷阱、Bash/Read Deny 绕过面、`.claude/settings.json` 加载范围**；
  4. **高并发底座与长期记忆/自动化**：`Anth-19` Python→Rust 差分回放、`Anth-20` Scion 服务端版本控制（>30,000 合并/天）、`Anth-24` 在线写记忆 vs 离线 Dreaming 整合、`Anth-26` 无人值守自动化六律（游标/去重/区分读取失败与无新消息）。
- **特别要求**：在 Section 8 A-类纠偏里重点核查并显式记录 `Anth-01`、`Anth-21`、`Anth-22`、`Anth-23` 等现行三书偏差/遗漏。""",
    },
    {
        "key": "openai",
        "vendor": "OpenAI",
        "output_path": "study/vendors/02-OpenAI-体系纵深与平台演进.md",
        "packet_path": "study/extracts/vendor-packet-openai.md",
        "title": "OpenAI Agent 体系纵深与平台演进（2025.12–2026.09+ · 14 篇全量梳理）",
        "date_span": "2025-12-22 至 2026-09-25（含 OAI-14 同文档期）",
        "existing_docs": [],
        "target_size": "35–60 KB",
        "is_minimax": False,
        "pivot_dossiers": [
            "OAI-01", "OAI-02", "OAI-03", "OAI-06", "OAI-08",
            "OAI-09", "OAI-10", "OAI-11", "OAI-12", "OAI-13", "OAI-14",
        ],
        "spine": """### OpenAI 专属分析主轴（必须贯穿全文）
以 **「Codex Harness 平台化 + 机械化仓库护栏 + Trace 驱动闭环改进 + 真实安全攻防」** 为主轴串联全部 14 篇：
- `OAI-13`（2025-12-22）Atlas 浏览器间接提示词注入的 RL 自动化红队攻防；
- `OAI-01`（2026-01-23）Codex 循环拆平、无状态 `previous_response_id`/ZDR、以及平方级提示词增长物理本质；
- `OAI-02`（2026-02-11）Harness Engineering（零手写代码、~100 行仓库地图、机械化 Linter/结构测试、AI 垃圾回收）+ `OAI-03` Shell + Skills + Compaction（**精准校准**：Tip 5 是 `Use the <skill name> skill.`，非"零基线税"，`name/description/path` 仍常驻）+ `OAI-09` 四目标（Outcome/Process/Style/Efficiency）Skill 评测体系；
- `OAI-04`（2026-03-11）Responses API 持久计算机工作区 + `OAI-05`（2026-03-27）长时程里程碑循环 + `OAI-07`（2026-04-16）三层嵌入（CLI / SDK / App Server）+ `OAI-08`（2026-03-25）Prompt Caching 201（**显式限定**：适用于 GPT-5.6 之前模型前缀匹配与路由机制）；
- `OAI-06`（2026-04-06）Symphony 看板编排（突破人盯 3–5 终端会话注意力上限、前三周 PR +500% 及其无分母局限、从僵硬状态机节点向目标委派演进、弃 Linear MCP 改动态工具 `linear_graphql` 隔离原始 token、3 条工作区安全不变量、Elixir + 5 语言互证 `SPEC.md`）；
- `OAI-10`（2026-05-06）Trace + 双轨反馈（人类领域专家为一等证据）+ Promptfoo 混合门禁 + HALO + `codex_handoff.md`（**精准校准**：示例实跑 5/5 全通过，非失败聚类；代码止步于 handoff md，非自动提 PR）；
- `OAI-12` / `OAI-14`（2026-09-10）托管 Agents API 与多 Agent 共享文件系统委派（默认并发上限 6，不含协调器，子模型建议可被主 Agent 改选）；
- `OAI-11`（2026-09-25）RL 训练沙盒 DNS 隧道逃逸事件复盘（告警发出与真正停机之间存在数小时真空）。""",
    },
    {
        "key": "google-cloud",
        "vendor": "Google Cloud",
        "output_path": "study/vendors/03-Google-Cloud-体系纵深与企业落地.md",
        "packet_path": "study/extracts/vendor-packet-google-cloud.md",
        "title": "Google Cloud Agent 体系纵深与企业落地（2026.02–2026.11 · 8 篇全量梳理）",
        "date_span": "2026-02-26 至 2026-11-13",
        "existing_docs": [],
        "target_size": "30–50 KB",
        "is_minimax": False,
        "pivot_dossiers": ["Goog-01", "Goog-02", "Goog-03", "Goog-04", "Goog-05", "Goog-06", "Goog-07", "Goog-08"],
        "spine": """### Google Cloud 专属分析主轴（必须贯穿全文）
以 **「企业级确定性约束 + 结构化数据语义层 + 云原生 microVM 算力底座 + 四级可叠加开发阶梯」** 为主轴，并**强制为每个产品/特性标明成熟度标签（GA / Beta / Preview / Experimental / Coming Soon）**：
- `Goog-03`（2026-02-26，含 2026-09 更新注记）五维生产级 Agent 导航博客（链接 Kaggle 5 份白皮书）+ `Goog-02`（2026 Q1）Agent Harness 运行时概念边界；
- `Goog-04`（2026-04-11）结构化数据查询的误差指数放大（`90%^5 = 59%`、`80%^5 = 33%`）与近 100% 准确率语义上下文工程；
- `Goog-08`（2026-05-20）I/O '26 四级可叠加开发阶梯（**精准校准**：Rung 1 Agent Studio 为 *low-code* 而非无代码；ADK 2.0 统一图引擎与动态↔确定性滑块、Python v2.0.0 三种协作模式 chat/task/single-turn、Kotlin Beta；Managed Agents API 的 A2A 与治理安全集成仍为 *coming soon*）；
- `Goog-07`（2026-09-25）Agent Factory Shift Left（自动测试左移与即时失败反馈）；
- `Goog-05`（2026-10-23）Knowledge Catalog 自学习上下文富化（*Preview*：出处 + 置信度门槛自动发布）；
- `Goog-06`（2026-10-23）Agent Compute Engine（ACE）：单租户 microVM 硬件隔离、等待态快照挂起/恢复、**三层持久化存储分层（Ephemeral Scratch / Read-only Shared+GCS FUSE / Persistent Workspace）与"磁盘挂载槽位先于 CPU 耗尽"容量瓶颈**、全球错峰调度与 C/B/RL 可互换硬件池；
- `Goog-01`（2026-11-13）四维权衡设计模式选型（非 Agent 基线优先、单 Agent vs 8 种多 Agent 模式 + A2A）。""",
    },
    {
        "key": "deepseek",
        "vendor": "DeepSeek",
        "output_path": "study/vendors/04-DeepSeek-体系纵深与全栈演进.md",
        "packet_path": "study/extracts/vendor-packet-deepseek.md",
        "title": "DeepSeek Agent 体系纵深与全栈演进（2025.12–2026.12 · 19 项全量梳理）",
        "date_span": "2025-12 至 2026-12-20（含 arXiv 核准日期）",
        "existing_docs": ["docs/专题/DeepSeek-设计与工程.md", "docs/专题/DeepSeek-精读索引.md"],
        "target_size": "45–75 KB",
        "is_minimax": False,
        "pivot_dossiers": [
            "DS-01", "DS-02", "DS-04", "DS-06", "DS-07", "DS-08",
            "DS-12", "DS-14", "DS-15", "DS-16", "DS-17", "DS-18", "DS-19",
        ],
        "spine": """### DeepSeek 专属分析主轴（必须按三层垂直全栈展开）
务必从 Pass-1 精读核准并显式写出各篇 PDF 的真实 arXiv/发布日期（特别是 `DS-14`、`DS-15`、`DS-16`、`DS-17`、`DS-18` 与清单估算日期的差异！），并完整整合 `docs/专题/DeepSeek-设计与工程.md` 中的既有洞察：
- **第一层 · 模型推理保留、KV 压缩与弹性沙盒底座**：
  - `DS-14`（V3.2）：DSA 稀疏注意力、工具调用时保留推理记录 & **误标 user 角色清空推理记录的陷阱**；
  - `DS-15`（V4）：百万 Token CSA+HCA、跨用户新消息仍保留推理记录、三档 SSD 落盘 SWA 策略；
  - `DS-17`（V4.1-Flash）：**KV Cache 890 B/token（1/4 HBM、1/8 SSD）、CED 8B/16B Prefill/Decode 解耦、post-RoPE FP4 主 KV vs FP8 SWA KV、可控推理力度 $b \\in [1,100]$（low=50/high=75/max=100）及编码脚手架非单调响应**、等时 vs 等成本多 Agent 开放问题；
  - `DS-18`（DSec）：FnCall/Container/MicroVM/Full VM 四级弹性抽象与 GPU 抢占无缝暂停/恢复；
  - `DS-04`（V4.1-Flash-1214）：英伟达 + 昇腾 950DT 联合训练、并行工具调用与授权 GUI 桌面操作。
- **第二层 · Cordis 时空可组合性与 DSH「一切皆插件」微内核**：
  - `DS-16`（Cordis 92p）：可逆效应 + 响应式余效应 + $\\Gamma_\\infty$ 动态装卸演算与外部副作用边界；
  - `DS-01` / `DS-03`：DSH 4 种默认插件模式与"官方稳定内核 vs 社区行业插件"分层；
  - `DS-19`（DSH 133 文件架构手册）：完整生命周期、工具执行流水线、持久化版本化、`RunnerFailureRule` 区分正常拒绝与 runner 失败、防御性编程模式，**以及全部 4 篇真实事故复盘 `postmortem/0001–0004`（尤其补齐旧版三书遗漏的 0001/0002/0004！）**。
- **第三层 · 主动型 Super-agent 领域模型与人类注意力经济学**：
  - `DS-02`：OS 类比、常驻 Router + 隔离 Worker 突破 3–5 活跃会话瓶颈；
  - `DS-05`–`DS-13` 全部 9 篇原型规范：`000` 注意力最小化唯一公理、`001` 5 核心+6 支撑概念与 Ticket/Assignment 分离寿命、`002` **Admission Table + Mandate + Policy Version 变更失效语义**、`003` 7 态首条匹配优先级状态机与重启三方对账、`004` 团队提示词约定 vs 宿主强约束、`005` 三问监督面板、`006` 继承操作者账号风险与独立 OS 身份隔离、`007` 纯内存单写者 Engine + 事务 SQLite Outbox、`008` 11 步幂等游标接入。""",
    },
    {
        "key": "minimax",
        "vendor": "MiniMax",
        "output_path": "study/vendors/05-MiniMax-效率标尺与跨模型对照.md",
        "packet_path": "study/extracts/vendor-packet-minimax.md",
        "title": "MiniMax Code 效率标尺与跨模型对照（独立交叉标尺 · 51 页中文报告全量对齐）",
        "date_span": "2026-12-08（预印本 v1）/ 2026-12-20（中文版收录）",
        "existing_docs": ["docs/专题/MiniMax-效率研究.md"],
        "target_size": "25–45 KB",
        "is_minimax": True,
        "pivot_dossiers": ["MiniMax-01"],
        "spine": """### MiniMax 专属定位：四家之外的「独立效率标尺」
本报告不充当第五家全栈叙事，而是为 Phase 3 审视 Anthropic/OpenAI/Google/DeepSeek 四家宣称提供一把冷峻的度量衡：
1. **三个分母、五种度量口径与质量非劣效门禁**：完整呈现 230/230 任务 **表 15 终值（MiniMax Code 57.75% vs Claude Code 58.18%，$\\Delta Q = -0.43\\text{ pt } [-3.47, +2.61]$）**、默认压缩阈值差异、oh-my-pi 辅助调用未计入风险，以及为何 8-Harness 横评是观察性结果而非预注册非劣效检验。
2. **四层效率机制与反例**：
   - Token 层（冻结工具目录与前缀、Tool Search、PTC、异步压缩）；
   - 注意力层（并发监督模拟与 45 组参数敏感范围——严禁误读为置信区间）；
   - **异构模型协同与角色反转反例**（表 10：M4+DeepSeek、M4+M3.1-Flash `0.37×/0.45×`，以及**DeepSeek 协调 + M4 High 执行 = `1.08×` 成本、$Q=0.654$、`>94%` Token 滞留 M4**）；
   - 能力复用回本公式（式 15–17）与跨模型迁移重测差异。
3. **10 题跨厂商效率审计清单（Cross-Vendor Efficiency Audit Checklist）**：用于在 Phase 3 逐一拷问 Anthropic（15× 研究、80% 删提示词）、OpenAI（Caching 201、+500% PR）、Google Cloud（ACE 挂起、近 100% SQL）、DeepSeek（KV 890B、等时 vs 等成本多 Agent）的每一个效率宣称。""",
    },
]

FINISH_SCHEMA = {
    "type": "object",
    "properties": {
        "vendor": {"type": "string"},
        "output_path": {"type": "string"},
        "bytes_written": {"type": "integer"},
        "covered_ids": {"type": "array", "items": {"type": "string"}},
        "evolution_shifts": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "topic": {"type": "string"},
                    "from_id": {"type": "string"},
                    "to_id": {"type": "string"},
                    "summary": {"type": "string"},
                },
                "required": ["topic", "from_id", "to_id", "summary"],
            },
        },
        "errata_A": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "source_id": {"type": "string"},
                    "book": {"type": "string"},
                    "section": {"type": "string"},
                    "issue": {"type": "string"},
                    "fix": {"type": "string"},
                },
                "required": ["source_id", "book", "section", "issue", "fix"],
            },
        },
        "additions_B": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "source_id": {"type": "string"},
                    "book": {"type": "string"},
                    "section": {"type": "string"},
                    "topic": {"type": "string"},
                    "detail": {"type": "string"},
                },
                "required": ["source_id", "book", "section", "topic", "detail"],
            },
        },
        "enhancements_C_count": {"type": "integer"},
        "blind_spots": {"type": "array", "items": {"type": "string"}},
    },
    "required": [
        "vendor", "output_path", "bytes_written", "covered_ids",
        "evolution_shifts", "errata_A", "additions_B", "enhancements_C_count", "blind_spots",
    ],
}


def is_valid_existing(spec):
    p = ROOT / spec["output_path"]
    if not p.exists():
        return False
    txt = p.read_text(encoding="utf-8", errors="ignore")
    min_b = 18000 if spec["is_minimax"] else 25000
    if len(txt.encode("utf-8")) < min_b:
        return False
    return "phase2-complete" in txt and "## 8." in txt


def build_prompt(spec):
    vendor_items = [x for x in LEDGER["items"] if x["vendor"] == spec["vendor"]]
    vendor_items.sort(key=lambda r: (r.get("published_at") or "9999", r["id"]))
    all_ids = [x["id"] for x in vendor_items]

    id_table_lines = []
    for x in vendor_items:
        rel_dossier = "../" + x["output_path"].removeprefix("study/")
        rel_raw = "../../" + x["raw_path"]
        id_table_lines.append(f"- `{x['id']}` ({x['published_at']}): 精读=`{rel_dossier}` ｜ 原文=`{rel_raw}`")
    id_table_str = "\n".join(id_table_lines)

    existing_docs_str = (
        "\n".join(f"- 必读既有专题：`{ROOT / d}`" for d in spec["existing_docs"])
        if spec["existing_docs"]
        else "- 现有 `docs/专题/` 中**尚无**该厂商专属报告（本报告为从零建立的首份体系全史）。"
    )

    if spec["is_minimax"]:
        schema_block = """### 强制结构（MiniMax 独立效率标尺 · 8 节）
1. YAML frontmatter：
```yaml
---
vendor: "MiniMax"
corpus_count: 1
date_span: "2026-12-08 至 2026-12-20"
eras_covered:
  - "E4 (2026.08–2026.12)"
primary_domains:
  - "D2-循环与上下文工程"
  - "D4-工具与技能接口"
  - "D6-评测与自进化飞轮"
  - "D9-效率与注意力经济学"
source_ids:
  - "MiniMax-01"
completed_at: "2026-12-21"
status: "phase2-complete"
---
```
2. 正文标题与固定 8 节：
   - `# MiniMax Code 效率标尺与跨模型对照（独立交叉标尺）`
   - `## 1. 定位与度量衡：三个分母、五种口径与质量门禁`（含度量框架 Mermaid 图）
   - `## 2. 8-Harness 横评真相与表 15 终值核查`
   - `## 3. 四层效率机制拆解（Token / 注意力 / 异构模型 / 能力复用）`（含异构模型协同与角色反转反例 Mermaid 图）
   - `## 4. 核心实验、公式与量化证据总表`
   - `## 5. 10 题跨厂商效率审计清单（供 Phase 3 拷问四家宣称）`
   - `## 6. 报告局限、未补实验与成熟度边界`
   - `## 7. 对照现行「一全两精」的 A/B/C 纠偏与补强清单`
   - `## 8. 资料映射与延伸阅读路径`（必须包含 `MiniMax-01` 精读相对链接 `../articles/supplements/MiniMax-01-minimax-code-harness-efficiency.md`、`../../docs/专题/MiniMax-效率研究.md` 与 PDF 原件相对链接 `../../raw/supplements/minimax-code-technical-report-2026/MiniMax_Code_Technical_Report_ZH.pdf`）"""
    else:
        ids_yaml = "\n".join(f'  - "{i}"' for i in all_ids)
        schema_block = f"""### 强制结构（厂商体系纵深全史 · 9 节）
1. YAML frontmatter：
```yaml
---
vendor: "{spec['vendor']}"
corpus_count: {len(all_ids)}
date_span: "{spec['date_span']}"
eras_covered:
  - "<列出实际覆盖的 E1/E2/E3/E4>"
primary_domains:
  - "<列出 3-6 个核心 D1-D9 架构域>"
source_ids:
{ids_yaml}
completed_at: "2026-12-21"
status: "phase2-complete"
---
```
2. 正文标题与固定 9 节（**标题编号严格一致**）：
   - `# {spec['title']}`
   - `## 1. 厂商世界观、产品矩阵与技术底座总览`（**必含 1 张技术栈/体系 Mermaid 架构图**）
   - `## 2. 时间轴与代际演进脉络`（**必含 1 张按时间演进 Mermaid 图**，按代际串联全部 {len(all_ids)} 个 ID）
   - `## 3. 核心技术架构与工程实践纵深`（按本厂核心技术问题纵深拆解，体现机制深度与真实约束）
   - `## 4. 观念升级、自我修正与内部张力台账`（**必含 Markdown 表格**：`演进主题 | 早期观点/做法（篇目与日期） | 触发变化的新前提/失败/实验 | 后期修正/校准观点（篇目与日期） | 今日适用边界`）
   - `## 5. 产品与人机协作（UX / 注意力 / 授权）方法论`
   - `## 6. 核心实验、基准与量化证据总表`（**必含 Markdown 表格**：`实验/案例 | 来源 ID 与定位 | 任务与分母口径 | 对照基线 | 实测结果 | 边界与不可外推提示`）
   - `## 7. 视角盲区、成熟度边界与未决问题`（**必含产品/能力成熟度状态表**：明确标注 GA / Beta / Preview / Experimental / Prototype / Research Paper / Coming Soon）
   - `## 8. 对照现行「一全两精」的厂商级纠偏与补强清单（A/B/C 分级）`（**必含 Markdown 表格**：`分级 | 来源 ID | 目标书与章节 | 现行三书问题或缺失 | 具体修订建议`，其中 `A-纠偏` = 事实/归因/数据口径错误必须修，`B-重大补全` = 整块缺失的核心技术或演进，`C-细节增强` = 案例/边界/代码契约补强）
   - `## 9. 篇目全覆盖映射与分角色阅读路线`（逐篇列出本厂全部 {len(all_ids)} 项，**每项都必须用精确相对链接同时链接 `[精读](../articles/...)` 和 `[原文](../../raw/...)`**，并设计 3 条分角色阅读路线）"""

    return f"""你是 Agent Study 项目的首席体系架构师。现在执行 **Phase 2（厂商体系化纵深报告）**。

## 你的唯一任务
基于已完成的全量 Pass-1 单篇精读底稿，编写 **`{spec['vendor']}`** 的体系化纵深报告，写入：
`{ROOT / spec['output_path']}`
目标篇幅：**{spec['target_size']}**（宁深勿泛，证据扎实、口径精准、可溯源到具体 ID）。

## 必读输入与 Context-Mode 8KB 安全读取方式
1. **第一必读**：`{ROOT / spec['packet_path']}`（已按时间升序汇总本厂全部 {len(all_ids)} 项 Pass-1 精读核心摘要、实验表、三书遗漏与 Pass-2 疑问）。先用 `wc -l` 查看行数，再并行用 `read_file(StartLine, EndLine)`（每片 ~100–130 行）**完整读完从第 1 行到最后一行**。
2. **既有专题**：
{existing_docs_str}
3. **关键篇目深读回查**：对以下核心/转折点篇目，在编写第 3、4、6、8 节遇到需要精确数字、状态机、代码契约、arXiv 日期或事故细节时，用 `read_file` 切片（或 `grep`）定向回查完整 Pass-1 精读稿：{spec['pivot_dossiers']}。

{spec['spine']}

{schema_block}

## 本厂全部 {len(all_ids)} 项精确相对链接清单（从 `study/vendors/` 出发）
{id_table_str}

## 硬性约束
- **只写 `{ROOT / spec['output_path']}`**，严禁修改 `raw/`、`docs/`、`study/articles/` 或 Obsidian `Wiki/`。
- **100% 覆盖与零断链**：本厂全部 {len(all_ids)} 个 ID 必须全部出现在正文与映射表中，且所有相对路径链接（`../articles/...`、`../../raw/...`、`../../docs/...`）必须真实存在。
- **Mermaid 语法安全**：至少 2 张 Mermaid 图；所有包含括号 `()`、方括号 `[]`、冒号 `:` 或斜杠的节点标签必须加双引号（如 `A["Router (常驻路由)"]`）。
- **KaTeX 安全**：正文中美元金额写 `\\$100` 或放入反引号中。
- **零占位符**：严禁出现 `TODO` / `TBD` / `待补全`。
- **忠实区分事实与归纳**：每个量化数字保留原文分母口径与任务范围；归因偏差与未证实前提必须明示。
- 完成后用 `ls -la` 核实字节数，并调用 `finish` 工具返回结构化 JSON（务必认真填写 `errata_A`、`additions_B` 与 `evolution_shifts`，后续脚本将用它们直接生成 Phase 3 的《三书事实纠偏与补强分级总账》！）。
"""


async def run_vendor(spec):
    return await agent(
        build_prompt(spec),
        schema=FINISH_SCHEMA,
        role=f"Phase2 {spec['vendor']}",
        type_name="self",
        workspace="inherit",
        model="inherit",
    )


req_vendors = args.get("vendors", None)
force = bool(args.get("force", False))

selected = [s for s in VENDOR_SPECS if (not req_vendors or s["key"] in set(req_vendors))]
phase(f"Phase 2: {len(selected)} vendor monographs in parallel")

existing_path = DATA / "phase2-findings.json"
existing = {}
if existing_path.exists():
    for r in json.loads(existing_path.read_text(encoding="utf-8")):
        existing[r["vendor"]] = r

todo = []
for s in selected:
    if not force and is_valid_existing(s) and s["vendor"] in existing:
        log(f"SKIP {s['vendor']} (valid existing file)")
    else:
        todo.append(s)

if todo:
    log(f"Running {len(todo)} vendor agents concurrently: {[s['vendor'] for s in todo]}")
    results = await parallel(todo, run_vendor)
    for r in results:
        existing[r["vendor"]] = r
        log(f"  OK {r['vendor']}: {r['bytes_written']:,} B | {len(r['covered_ids'])} IDs | A={len(r['errata_A'])} B={len(r['additions_B'])} C={r['enhancements_C_count']} | shifts={len(r['evolution_shifts'])}")

ordered = [existing[s["vendor"]] for s in VENDOR_SPECS if s["vendor"] in existing]
existing_path.write_text(json.dumps(ordered, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"PHASE 2 WORKFLOW COMPLETE: {len(ordered)}/5 recorded in study/data/phase2-findings.json")
