---
id: "agent-study-directory-guide"
title: "Agent Study 研究母库目录与使用指南"
status: "active"
completed_at: "2026-12-21"
---

# `study/` · Agent Study 细粒度研究母库指南

[项目总 README](../README.md) · [全库终局导航与学习路线图](./00-全库终局导航与学习路线图.md) · [持续演进与维护 SOP](./00-持续演进与维护SOP.md) · [总计划与 PDCA 演进](./00-总计划与PDCA演进.md)

`study/` 是本项目存放**最详细研究资产、双遍精读底稿、厂商演进全史、跨厂综合、审计账本与自动化脚本**的母库（共 **87 份正式 Markdown 知识与规范文档**，全部经由 `study/scripts/sync_study_to_wiki.py` 单向幂等同步入 Obsidian `Wiki`）。

- **`raw/`** = 只读原件存证（英文原文 / PDF / 原始仓库 / 图片）
- **`study/`** = 完整研究与演化母库（本目录）
- **`docs/`** = 面向网站与便携阅读的精炼主产物（「一全两精」三书 + 核心资料索引）
- **`Obsidian Wiki`** = 长期唯一知识中枢（同时容纳三书权威源 + `study/` 全量 87 份）

---

## 一、按当前需求快速导航

| 你想做什么 | 直接点开 |
|---|---|
| 从全局俯瞰四层知识金字塔、找 Top 16 互动网站实验题型或按 D1–D9 查篇目 | [00-全库终局导航与学习路线图.md](./00-全库终局导航与学习路线图.md) |
| **新增第 69+ 篇文章精读 / 更新「一全两精」/ 做每 3–6 个月回望校准** | [00-持续演进与维护SOP.md](./00-持续演进与维护SOP.md) |
| 按发布时间轴查全部 68 项资料、校准后精确日期与完成状态 | [00-语料与演进总账.md](./00-语料与演进总账.md) |
| 回顾五阶段重建过程与 PDCA #0–#4 关键决策 | [00-总计划与PDCA演进.md](./00-总计划与PDCA演进.md) |
| 查看单篇双遍精读的 10 节固定模板与 9 大架构域标签定义 | [00-单篇精读规范.md](./00-单篇精读规范.md) |
| 按厂商纵深看思路延续、实验证据与自我修正 | [00-厂商纵深编写规范与索引.md](./vendors/00-厂商纵深编写规范与索引.md) |
| 看跨厂商架构共识/分歧、2024–2026 范式反转与三维落地速查 | [00-跨厂商综合索引.md](./synthesis/00-跨厂商综合索引.md) |
| 核查本轮对旧版三书的 51 条 A 类纠偏、46 条 B 类补全与升级审计 | [00-三书事实纠偏与补强分级总账.md](./synthesis/00-三书事实纠偏与补强分级总账.md) · [04-三书升级完成度审计报告.md](./synthesis/04-三书升级完成度审计报告.md) |

---

## 二、完整目录结构与规模台账（As-of 2026-12-21）

```text
study/
├── README.md                                  # 本指南（目录与使用入口）
├── 00-全库终局导航与学习路线图.md               # 四层金字塔总入口 · 4 条路线 · Top 16 交互题 · D1–D9×68 矩阵
├── 00-持续演进与维护SOP.md                     # 三大长期运维流程：新文入库精读 · 三书升级 · 3–6月回读校准
├── 00-语料与演进总账.md                        # 68 项统一时间线与状态总账（含校准后 PDF 精确日期）
├── 00-总计划与PDCA演进.md                      # 五阶段总计划与 PDCA #0–#4 全周期复盘日志
├── 00-单篇精读规范.md                          # Pass 1 / Pass 2 统一 10 节 Schema 与双轴词表
│
├── articles/                                  # 【68 篇 Pass-2 双遍精读，约 3.17 MB，125 Mermaid，709 外链】
│   ├── anthropic/                             #   Anth-01..26（26 篇，2024.09–2026.12）
│   ├── openai/                                #   OAI-01..14 （14 篇，2025.12–2026.09+）
│   ├── google-cloud/                          #   Goog-01..08（8 篇，2026.02–2026.11）
│   ├── deepseek/                              #   DS-01..19  （19 项：4 文章 + 9 原型 + 5 PDF 论文 + DSH 手册）
│   └── supplements/                           #   MiniMax-01 （1 份 51 页独立效率标尺报告）
│
├── vendors/                                   # 【4+1 份厂商体系纵深全史 + 规范索引，约 250 KB】
│   ├── 00-厂商纵深编写规范与索引.md
│   ├── 01-Anthropic-体系纵深与代际演进.md
│   ├── 02-OpenAI-体系纵深与平台演进.md
│   ├── 03-Google-Cloud-体系纵深与企业落地.md
│   ├── 04-DeepSeek-体系纵深与全栈演进.md
│   └── 05-MiniMax-效率标尺与跨模型对照.md
│
├── synthesis/                                 # 【跨厂商综合母稿 + 分级纠偏与审计报告，约 160 KB】
│   ├── 00-跨厂商综合索引.md
│   ├── 00-三书事实纠偏与补强分级总账.md        # A=51（纠偏）/ B=46（重大补全）/ C=47（细节增强）
│   ├── 01-跨厂商架构共识分歧与选型矩阵.md       # 五大不变量 · 三大分歧 · D1–D9 矩阵 · MiniMax 10 题审计
│   ├── 02-2024至2026代际演进与范式反转总表.md   # E1→E4 时间轴 · 30+ 范式反转 · Unhobbling 重测 Runbook
│   ├── 03-产品工程安全三维落地速查手册.md       # 产品/工程/安全硬契约 + 上线前 24 项硬验收表
│   └── 04-三书升级完成度审计报告.md            # 升级前后字节/行数变化与 103 锚点回归审计
│
├── data/                                      # 结构化 JSON/MD 中间与聚合数据（供脚本与网站复用）
│   ├── corpus-ledger.json                     # 68 项元数据与日期/命中行总账
│   ├── pass1-findings.json / pass2-findings.json
│   ├── phase2-findings.json
│   ├── external-links-index.json              # 709 个去重外链反向引用索引
│   └── pass1-gaps-summary.md                  # 342 条原始三书缺口汇总（同步入 Wiki 为 synthesis/05）
│
├── extracts/                                  # 本地工程抽取产物（不入 Wiki）
│   ├── ds-14..18-*.txt, minimax-code-zh.txt   # 6 份 PDF 分页抽取纯文本
│   ├── ds-19-handbook-toc.md                  # DSH 手册 133 个子文档全目录
│   └── vendor-packet-*.md, book*-upgrade-packet.md, phase4-global-calibration-brief.md
│
├── scripts/                                   # 自动化构建、并行工作流、校验与同步脚本（不入 Wiki）
│   ├── sync_study_to_wiki.py                  # 【核心】将 87 份正式 MD 幂等同步入 Obsidian Wiki
│   ├── validate_pass1.py / validate_phase2.py / validate_phase3.py / validate_phase4.py
│   ├── build_phase0_ledger.py / build_phase2_digests.py / build_book_edit_packets.py
│   ├── build_phase4_packets.py / build_master_hub.py / backup_pre_phase3.py
│   └── run_pass1_workflow.py / run_phase2_workflow.py / run_phase3_* / run_phase4_workflow.py
│
└── backups/                                   # 升级前完整快照（不入 Wiki）
    └── pre-phase3-20261221/                   # Phase 3 升级前 5 份 Wiki 原稿 + 7 份本地文件 + git diff 补丁
```

---

## 三、与 Obsidian `Wiki` 的映射关系（87 份正式文档）

| `study/` 路径 | Obsidian `Wiki` 目标路径 | 温度层 (`tier`) |
|---|---|---|
| `study/README.md` 与 `study/00-*.md`（6 份） | `Wiki/03-index/Agent Study *.md` | `index` |
| `study/synthesis/01..03`（3 份主综合） | `Wiki/02-knowledge/syntheses/agent-study-2026/synthesis/` | `hot`（主战常青） |
| `study/synthesis/00, 04` + `data/pass1-gaps-summary.md`（4 份） | `Wiki/02-knowledge/syntheses/agent-study-2026/synthesis/` | `warm`（审计参考） |
| `study/vendors/00..05`（6 份） | `Wiki/02-knowledge/syntheses/agent-study-2026/vendors/` | `warm`（`structural`） |
| `study/articles/**`（68 份） | `Wiki/02-knowledge/syntheses/agent-study-2026/articles/` | `warm`（`pattern`） |
| `extracts/`、`scripts/`、`backups/`、`*.json` | 仅保留本地工程目录（不入 Wiki，避免噪音污染） | — |

日常同步命令（在项目根目录运行）：

```bash
python3 study/scripts/sync_study_to_wiki.py
python3 study/scripts/sync_study_to_wiki.py --check
```
