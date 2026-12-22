#!/usr/bin/env python3
"""Phase 4 Step 4: Build study/00-全库终局导航与学习路线图.md with live stats, Mermaid pyramid, 5 routes, Top 15 interactive hooks, and D1-D9 x 68 matrix."""
import json
from collections import defaultdict
from pathlib import Path

PROJ = Path(__file__).resolve().parent.parent.parent
STUDY = PROJ / "study"
DATA = STUDY / "data"

LEDGER = json.loads((DATA / "corpus-ledger.json").read_text(encoding="utf-8"))
PASS1 = {r["id"]: r for r in json.loads((DATA / "pass1-findings.json").read_text(encoding="utf-8"))}
CTXS = json.loads((DATA / "phase4-item-contexts.json").read_text(encoding="utf-8"))

# Merge pass2 findings now
p2_map = {}
for p in sorted(DATA.glob("pass2-findings-*.json")):
    for r in json.loads(p.read_text(encoding="utf-8")):
        p2_map[r["id"]] = r

TOP_INTERACTIVE_IDS = [
    "Anth-01", "Anth-21", "Anth-22", "Anth-23", "Anth-24", "Anth-26",
    "OAI-01", "OAI-06", "OAI-08", "OAI-10", "OAI-11",
    "Goog-04", "DS-12", "DS-17", "DS-19", "MiniMax-01",
]

DOMAIN_NAMES = [
    ("D1-编排与控制流", "Workflow / 动态工作流 / 多 Agent 拓扑 / 折叠子代理"),
    ("D2-循环与上下文工程", "Agent Loop / Prompt Caching / Compaction / KV 压缩"),
    ("D3-检索与长期记忆", "Contextual Retrieval / 企业语义层 / Dreaming（低密度仅 7 篇）"),
    ("D4-工具与技能接口", "ACI / Tool Search / PTC / MCP / Skills / 插件架构"),
    ("D5-长程框架与运行时", "长程 Harness / Meta-Harness 解耦 / Unhobbling / 恢复"),
    ("D6-评测与自进化飞轮", "pass@k vs pass^k / 基础设施噪声 / Oracle 差分 / 轨迹改进环"),
    ("D7-安全沙盒与授权遏制", "文件+网络双隔离 / Auto Mode / MITM / DNS 逃逸 / 授权模型"),
    ("D8-规模并发与无人值守", "并行集群 / Scion VCS / Symphony 看板 / 定时自动化 / 监督面板"),
    ("D9-效率与注意力经济学", "三类稀缺资源 / 质量非劣效门禁 / 注意力成本 / 异构模型协同"),
]


def fmt_size(path: Path) -> str:
    return f"{path.stat().st_size:,} B" if path.exists() else "—"


def main():
    art_bytes = sum((PROJ / it["output_path"]).stat().st_size for it in LEDGER["items"])
    vend_bytes = sum(p.stat().st_size for p in (STUDY / "vendors").glob("*.md"))
    synth_bytes = sum(p.stat().st_size for p in (STUDY / "synthesis").glob("*.md"))
    book_paths = [PROJ / "docs/01-全景全书.md", PROJ / "docs/02-产品精要.md", PROJ / "docs/03-工程精要.md"]
    book_bytes = sum(p.stat().st_size for p in book_paths)

    lines = [
        "# Agent Study 全库终局导航与学习路线图（68 篇 · 双遍精读 · 2026-12 终版）",
        "",
        "[总计划与 PDCA 演进](./00-总计划与PDCA演进.md) · [语料与演进总账](./00-语料与演进总账.md) · [跨厂商综合索引](./synthesis/00-跨厂商综合索引.md) · [厂商纵深索引](./vendors/00-厂商纵深编写规范与索引.md)",
        "",
        f"> **体系完成度**：四家核心 **67 份** + MiniMax 补充报告 **1 份** = **68/68 篇 `pass2-complete`** ｜ 单篇双遍精读库 **{art_bytes / 1024 / 1024:.2f} MB** ｜ 4+1 份厂商体系纵深 **{vend_bytes / 1024:.0f} KB** ｜ 跨厂商综合与审计 **{synth_bytes / 1024:.0f} KB** ｜ 经 Wiki 同步升级的「一全两精」三书 **{book_bytes / 1024:.0f} KB**（103/103 锚点 100% 保留）。",
        "",
        "## 一、四层知识金字塔全景架构",
        "",
        "```mermaid",
        "flowchart TD",
        '  L1["L1 · 68 篇双遍精读底稿 (Pass 1 忠实原文 + Pass 2 2026-12 回望)<br/>Anthropic 26 + OpenAI 14 + Google Cloud 8 + DeepSeek 19 + MiniMax 1"]',
        '  L2["L2 · 4+1 份厂商体系纵深与代际全史<br/>30 条厂内演进跃迁 + 成熟度标签 + A/B/C 分级问题"]',
        '  L3["L3 · 跨厂商综合母稿与审计总账<br/>五大不变量 · 三大分歧 · D1-D9 选型矩阵 · 范式反转总表 · 三维落地速查"]',
        '  L4["L4 · 权威 Wiki 同步升级的『一全两精』三书<br/>01-全景全书 (229 KB) · 02-产品精要 (92 KB) · 03-工程精要 (112 KB)"]',
        '  L5["下游 · 互动学习网站 (基于 68 篇单篇 + Top 16 实验题型)"]',
        "  L1 --> L2 --> L3 --> L4",
        "  L1 -.-> L5",
        "  L3 -.-> L5",
        "```",
        "",
        "## 二、全套交付物总目录",
        "",
        "| 层级 | 文件 / 入口 | 规模 | 职责定位 |",
        "|---|---|---:|---|",
        f"| 总控 | [00-总计划与PDCA演进.md](./00-总计划与PDCA演进.md) | {fmt_size(STUDY / '00-总计划与PDCA演进.md')} | 五阶段路线图与 PDCA #0–#4 全周期复盘日志 |",
        f"| 总控 | [00-语料与演进总账.md](./00-语料与演进总账.md) | {fmt_size(STUDY / '00-语料与演进总账.md')} | 68 项统一时间线、校准后精确日期与全状态表 |",
        f"| 总控 | [00-单篇精读规范.md](./00-单篇精读规范.md) | {fmt_size(STUDY / '00-单篇精读规范.md')} | 10 节固定 Schema 与 9 大架构域词表 |",
        f"| L4 主书 | [01-全景全书.md](../docs/01-全景全书.md) | {fmt_size(book_paths[0])} | 跨厂商全景架构校准（45 锚点，贯穿：中断的技术研究） |",
        f"| L4 主书 | [02-产品精要.md](../docs/02-产品精要.md) | {fmt_size(book_paths[1])} | 委托边界、中断改口与注意力 UX（32 锚点，贯穿：新品试用复盘） |",
        f"| L4 主书 | [03-工程精要.md](../docs/03-工程精要.md) | {fmt_size(book_paths[2])} | 运行时、缓存、安全与验收演练（26 锚点，贯穿：重复通知工单） |",
        f"| L4 索引 | [00-核心资料索引.md](../docs/00-核心资料索引.md) | {fmt_size(PROJ / 'docs/00-核心资料索引.md')} | 68 项原文与三书小节双向跳转总索引 |",
        f"| L3 综合 | [01-跨厂商架构共识分歧与选型矩阵.md](./synthesis/01-跨厂商架构共识分歧与选型矩阵.md) | {fmt_size(STUDY / 'synthesis/01-跨厂商架构共识分歧与选型矩阵.md')} | 共识/分歧、D1–D9 矩阵、MiniMax 10 题效率审计、决策树 |",
        f"| L3 综合 | [02-2024至2026代际演进与范式反转总表.md](./synthesis/02-2024至2026代际演进与范式反转总表.md) | {fmt_size(STUDY / 'synthesis/02-2024至2026代际演进与范式反转总表.md')} | E1→E4 轴、30+ 范式反转与 Unhobbling 重测 Runbook |",
        f"| L3 综合 | [03-产品工程安全三维落地速查手册.md](./synthesis/03-产品工程安全三维落地速查手册.md) | {fmt_size(STUDY / 'synthesis/03-产品工程安全三维落地速查手册.md')} | 产品/工程/安全硬契约与上线前 24 项检查表 |",
        f"| L3 审计 | [00-三书事实纠偏与补强分级总账.md](./synthesis/00-三书事实纠偏与补强分级总账.md) | {fmt_size(STUDY / 'synthesis/00-三书事实纠偏与补强分级总账.md')} | Phase 2 汇出的 A=51 / B=46 / C=47 分级账本 |",
        f"| L3 审计 | [04-三书升级完成度审计报告.md](./synthesis/04-三书升级完成度审计报告.md) | {fmt_size(STUDY / 'synthesis/04-三书升级完成度审计报告.md')} | 升级前后体量、103 锚点与 23/23 回归测试报告 |",
        f"| L2 厂商 | [01-Anthropic 体系纵深与代际演进](./vendors/01-Anthropic-体系纵深与代际演进.md) | {fmt_size(STUDY / 'vendors/01-Anthropic-体系纵深与代际演进.md')} | 26 篇 / 2024.09–2026.12 / 三大自我修正 |",
        f"| L2 厂商 | [02-OpenAI 体系纵深与平台演进](./vendors/02-OpenAI-体系纵深与平台演进.md) | {fmt_size(STUDY / 'vendors/02-OpenAI-体系纵深与平台演进.md')} | 14 篇 / Codex 平台化、Symphony、HALO 与安全攻防 |",
        f"| L2 厂商 | [03-Google Cloud 体系纵深与企业落地](./vendors/03-Google-Cloud-体系纵深与企业落地.md) | {fmt_size(STUDY / 'vendors/03-Google-Cloud-体系纵深与企业落地.md')} | 8 篇 / 语义层、ACE microVM 与四阶梯（含成熟度标签） |",
        f"| L2 厂商 | [04-DeepSeek 体系纵深与全栈演进](./vendors/04-DeepSeek-体系纵深与全栈演进.md) | {fmt_size(STUDY / 'vendors/04-DeepSeek-体系纵深与全栈演进.md')} | 19 项 / 模型 KV → Cordis/DSH → Super-agent 三层栈 |",
        f"| L2 标尺 | [05-MiniMax 效率标尺与跨模型对照](./vendors/05-MiniMax-效率标尺与跨模型对照.md) | {fmt_size(STUDY / 'vendors/05-MiniMax-效率标尺与跨模型对照.md')} | 独立度量衡：三类稀缺资源、质量门禁、反转反例 |",
        f"| 备份 | [pre-phase3-20261221](./backups/pre-phase3-20261221) | 快照 | 升级前 Wiki 5 文件 + 本地 7 文件 + `git diff` 补丁 |",
        "",
        "## 三、四条分角色精读路线",
        "",
        "1. **产品经理 / 交互与注意力设计师**：[02-产品精要](../docs/02-产品精要.md) → [DS-05](./articles/deepseek/DS-05-proto-000-philosophy.md)（注意力公理） → [DS-10](./articles/deepseek/DS-10-proto-005-panel.md)（三问监督面板） → [OAI-06](./articles/openai/OAI-06-codex-orchestration-symphony.md)（看板控制面） → [OAI-07](./articles/openai/OAI-07-codex-as-a-platform.md)（反通用聊天框） → [MiniMax-01](./articles/supplements/MiniMax-01-minimax-code-harness-efficiency.md)（Mini Apps 双界面） → [Anth-26](./articles/anthropic/Anth-26-building-effective-agent-automations.md)（信任不对称）。",
        "2. **Agent 运行时 / Harness 工程师**：[03-工程精要](../docs/03-工程精要.md) → [Anth-11](./articles/anthropic/Anth-11-managed-agents.md)（三元解耦） → [DS-06](./articles/deepseek/DS-06-proto-001-domain.md)/[DS-08](./articles/deepseek/DS-08-proto-003-execution.md)/[DS-12](./articles/deepseek/DS-12-proto-007-architecture.md)（Ticket/Outbox/恢复） → [DS-16](./articles/deepseek/DS-16-paper-cordis.md)/[DS-19](./articles/deepseek/DS-19-dsh-architecture-handbook.md)（插件热替换与 0001–0004 事故） → [Anth-21](./articles/anthropic/Anth-21-unhobbling-agent-harnesses.md)（Unhobbling） → [Anth-23](./articles/anthropic/Anth-23-rethinking-claude-code-best-practices.md)（Stop Hook `exit 2`）。",
        "3. **上下文 / KV 缓存与工具/Skill 架构师**：[OAI-01](./articles/openai/OAI-01-unrolling-codex-agent-loop.md) → [OAI-08](./articles/openai/OAI-08-prompt-caching-201.md) → [DS-14](./articles/deepseek/DS-14-paper-deepseek-v3.2.md)/[DS-15](./articles/deepseek/DS-15-paper-deepseek-v4.md)/[DS-17](./articles/deepseek/DS-17-paper-deepseek-v4.1-flash.md)（推理保留与 890B/token KV） → [Anth-05](./articles/anthropic/Anth-05-writing-tools-for-agents.md)/[06](./articles/anthropic/Anth-06-advanced-tool-use.md)/[07](./articles/anthropic/Anth-07-code-execution-with-mcp.md)/[08](./articles/anthropic/Anth-08-equipping-agents-for-the-real-world-with-agent-skills.md) → [Anth-24](./articles/anthropic/Anth-24-components-of-agent-memory.md)（Dreaming） → [Goog-04](./articles/google-cloud/Goog-04-near-100-accurate-data-context.md)（语义层）。",
        "4. **安全沙盒、授权治理与评测负责人**：[Anth-13](./articles/anthropic/Anth-13-claude-code-sandboxing.md)/[14](./articles/anthropic/Anth-14-claude-code-auto-mode.md)/[15](./articles/anthropic/Anth-15-how-we-contain-claude.md)（MITM 与白名单穿透） → [OAI-11](./articles/openai/OAI-11-dns-sandbox-escape.md)（DNS 2h44m 真空） → [OAI-13](./articles/openai/OAI-13-hardening-atlas-prompt-injection.md)（RL 自动红队） → [Goog-06](./articles/google-cloud/Goog-06-agent-compute-engine-deep-dive.md)（microVM 与 SPIFFE） → [DS-18](./articles/deepseek/DS-18-paper-dsec.md)（弹性沙盒与越狱） → [Anth-12](./articles/anthropic/Anth-12-demystifying-evals-for-ai-agents.md)/[17](./articles/anthropic/Anth-17-infrastructure-noise.md)/[19](./articles/anthropic/Anth-19-migrating-api-to-rust.md) → [OAI-09](./articles/openai/OAI-09-eval-skills.md)/[10](./articles/openai/OAI-10-agent-improvement-loop.md)。",
        "",
        "## 四、未来互动学习网站：Top 16 高认知反转交互实验候选（提炼自 Pass-2 §9.4）",
        "",
        "| 编号 | 来源单篇 | 交互实验设计亮点 |",
        "|---|---|---|",
    ]
    for idx, aid in enumerate(TOP_INTERACTIVE_IDS, 1):
        ctx = CTXS[aid]
        hook = str(p2_map.get(aid, {}).get("interactive_hook", "")).replace("\n", " ").replace("|", "\\|").strip()
        rel = "./" + ctx["output_path"].removeprefix("study/")
        lines.append(f"| {idx:02d} | [`{aid}`]({rel}) | {hook} |")

    lines.extend([
        "",
        "## 五、九大架构域（`D1`–`D9`）× 68 篇速查矩阵",
        "",
    ])
    for dom, desc in DOMAIN_NAMES:
        matched = [
            it for it in LEDGER["items"]
            if dom in PASS1.get(it["id"], {}).get("domains", [])
        ]
        matched.sort(key=lambda r: (r["published_at"], r["id"]))
        lines.append(f"### `{dom}`（{len(matched)} 篇）— {desc}")
        lines.append("")
        lines.append("| 编号 | 厂商 | 日期 | 漂移层 | 标题（直达 Pass-2 精读） |")
        lines.append("|---|---|---|---|---|")
        for it in matched:
            aid = it["id"]
            rel = "./" + it["output_path"].removeprefix("study/")
            tier_short = CTXS[aid]["tier"][:2]
            lines.append(f"| `{aid}` | {it['vendor']} | {it['published_at']} | `{tier_short}` | [{it['title_zh']}]({rel}) |")
        lines.append("")

    out = STUDY / "00-全库终局导航与学习路线图.md"
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"WROTE {out.relative_to(PROJ)}: {out.stat().st_size:,} B")


if __name__ == "__main__":
    main()
