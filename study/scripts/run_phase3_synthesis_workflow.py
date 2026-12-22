"""Phase 3 Step 2: 3-way parallel cross-vendor synthesis master documents."""
import json
from pathlib import Path

ROOT = Path(WORKSPACES[0]) if WORKSPACES else Path("/Users/danielpan/Documents/AI_Workspace/Agent study")
STUDY = ROOT / "study"

SPECS = [
    {
        "id": "synth-01",
        "output_path": "study/synthesis/01-跨厂商架构共识分歧与选型矩阵.md",
        "title": "跨厂商架构共识、分歧与选型矩阵（2026-12 校准版）",
        "target_size": "35–55 KB",
        "instructions": """聚焦 **横向对比与选型决策**，必须包含：
1. **YAML frontmatter**：`id: "synth-01"`, `completed_at: "2026-12-21"`, `status: "phase3-complete"`, `sources_covered: 68`。
2. **`## 1. 跨四厂独立收敛的五大架构不变量`**（附 1 张总体分层 Mermaid 架构图，说明为何四家各自演化到了相同边界）。
3. **`## 2. 四家真正的核心架构分歧与根因对照`**（至少涵盖：① 多 Agent 拓扑与折回单主循环 vs 共享文件系统并发 6 vs 8 模式滑块 vs 多件事/一件事二分；② 上下文压缩可审计性——不透明加密 `/responses/compact` vs 明文 Markdown+Dreaming vs 跨轮推理保留+KV 压缩；③ 成本透明与 TCO 账本缺位 vs MiniMax 效率度量衡；④ 仓库治理与安全执行边界）。
4. **`## 3. 九大架构域（D1–D9）跨厂商矩阵`**：完整覆盖 `D1`–`D9`，**每行必须显式标注证据密度标签**（如 `D5` 43 篇高密度 vs `D3` 7 篇低密度/仅 Anth+Goog+OAI）以及各家产品**成熟度标签**（GA / Beta / Preview / Research Prototype / Paper / Coming Soon）。
5. **`## 4. MiniMax 10 题效率审计 applied to 四大厂商核心量化宣称`**：逐条拷问 `Anth-02`（+90.2% vs 15×）、`Anth-10`（$124.70 三重混杂）、`Anth-21`（删 >80% 提示词、FLT 1/3 输出 token 双重混杂）、`OAI-02`（3→7 人 ~1,500 PR）、`OAI-06`（PR +500% 无分母）、`OAI-08`（900→1,100 隐含 90% 折扣 & Flex 混淆）、`Goog-04/05`（无公开受控基准）、`DS-02`（15.7 vs 29.5 min 合成场景）、`DS-17`（等时 vs 等成本开放问题），列明分母口径、基线、隐性成本与迁移条件。
6. **`## 5. 可落地的架构选型决策树与组合方案`**（附 1–2 张 `flowchart TD` Mermaid 决策树：从确定性代码/单次增强 LLM → 单主循环+Skills → 动态工作流/多 Agent → 托管 Meta-Harness/microVM/看板调度）。
7. **`## 6. 全量交叉链接索引`**（精确链接 `../vendors/01..05` 与代表性 `../articles/...`）。""",
    },
    {
        "id": "synth-02",
        "output_path": "study/synthesis/02-2024至2026代际演进与范式反转总表.md",
        "title": "2024–2026 Agent 设计与工程代际演进及范式反转总表",
        "target_size": "30–50 KB",
        "instructions": """聚焦 **纵向时间演进、观念反转与模型升级重测**，务必使用**已校准的真实日期**：`Anth-16` **2025-06-18**、`DS-15` 首页 **2026-04-26**（附 `arXiv:2606.19348` 编号错位注记）、`DS-17` **2026-09-17**（`arXiv:2609.19969v1`）、`DS-18` **2026-09-19**（`arXiv:2609.22978v1`）、`Anth-14` **2026-03-25**、`Anth-15` **2026-05-25**、`Anth-19` **2026-11-25**、`Anth-20` **2026-10-13**。必须包含：
1. **YAML frontmatter**：`id: "synth-02"`, `completed_at: "2026-12-21"`, `status: "phase3-complete"`, `sources_covered: 68`。
2. **`## 1. 四代际演进全景（E1 → E4）`**（附 1 张跨四厂时间轴 Mermaid 图，精确对齐 `E1` 2024.09–2025.06 → `E2` 2025.09–2026.01 → `E3` 2026.02–2026.06 → `E4` 2026.08–2026.12，解释每代际的核心瓶颈转移）。
3. **`## 2. 跨厂商 30+ 项范式反转与自我修正总表`**：整合全部 5 份厂商报告中的 `30` 条演进跃迁，统一列为：`主题域 | 早期观点/实践（篇目与日期） | 触发反转的新模型/规模/事故前提 | 2026 校准后实践（篇目与日期） | 跨代不变的第一性原理 | 现行三书对应小节`（覆盖系统提示词/Unhobbling、多 Agent 折叠、Context Reset→Compaction→三元解耦、Sprint 拆除、仓库指令 32KiB→百行地图、加密压缩、控制面终端→看板、刚性状态机→目标委派、跨用户轮推理保留、SWA KV 缓存分层、RL 沙盒解耦、内置 workflow/ralph 退役、纠错垫片被吸收、权限弹窗→两阶段分类器/机械护栏等）。
4. **`## 3. “2024 年底 vs 2026 年底”关键判断重读对照`**（挑出 10–12 篇最容易被误读的早期文章，示范今天拿什么新视角重读它们，附 1 张范式迁移 Mermaid 图；本节直接服务 Phase 4 全部 68 篇 Pass-2 回读！）。
5. **`## 4. 模型升级 Unhobbling 与重新验收 Runbook`**：融汇 `Anth-21`（删除+重测、判断 vs 信息二分）、`Anth-17`（基础设施噪声 floor/ceiling）、`OAI-10`（冻结轨迹回放+HALO）、`MiniMax-01`（预注册非劣效门禁 & 表 14 纠错垫片退场实证）。
6. **`## 5. 全量参考与厂商纵深链接`**（链接 `../vendors/01..05` 与核心 `../articles/...`）。""",
    },
    {
        "id": "synth-03",
        "output_path": "study/synthesis/03-产品工程安全三维落地速查手册.md",
        "title": "产品 × 工程 × 安全：Agent 三维生产落地速查手册（2026-12）",
        "target_size": "30–50 KB",
        "instructions": """聚焦 **可落地的实操清单、接口契约与故障防线**，必须包含：
1. **YAML frontmatter**：`id: "synth-03"`, `completed_at: "2026-12-21"`, `status: "phase3-complete"`, `sources_covered: 68`。
2. **`## 1. 维度一：产品设计、委托边界与人类注意力 UX`**（含 Mermaid 图：4 种委托关系与 3–5 并发会话瓶颈迁移；`DS-05/10` 注意力最小化公理与三问监督面板；`OAI-06` 看板控制面与 Proof-of-Work 视频验收；`OAI-07` 反万能聊天框与 `MiniMax-01` Mini Apps 双界面共享状态；`Goog-01` 外部 HITL 异步审批；`DS-06/07` 不可变 Mandate 与范围变更开新 Ticket；`OAI-10` 4 字段专家反馈与 5 个人工门禁）。
3. **`## 2. 维度二：运行时持久化、上下文/KV 经济学与硬契约`**（含 Mermaid 图：Session/Harness/Sandbox 三元解耦 + Ticket/Assignment + `action_id`/`attempt_id`/SQLite Outbox 三方对账；`OAI-01/08` 精确前缀匹配与两大缓存杀手 + `OAI-08` Realtime 批量截断与 Extended 24h；`DS-14/15/17` 推理记录保留契约与 890 B/token KV 压缩及可控推理力度 $b \\in [1,100]$；`MiniMax-01` Tool Search 阈值 `>64` 工具 / 跨语言 Recall@5=0.111 / PTC 挂钟反例 `17.6→19.5 min` / 异步压缩强依赖检索；`Anth-23` **Stop Hook `exit 1` vs `exit 2` 致命陷阱与 10 分钟超时契约**；`DS-19` `RunnerFailureRule` 与 **4 篇真实 postmortem `0001–0004` 速查表**）。
4. **`## 3. 维度三：纵深安全遏制、凭据隔离与评测门禁`**（文件+网络双界 OS 沙盒；`Anth-15` 白名单域名 `api.anthropic.com` 外泄与防御性 MITM 代理；`Anth-13` 云端 Git proxy & `OAI-06` 动态工具 `linear_graphql` & `OAI-03` Sidecar `domain_secrets` & `Goog-06` SPIFFE ID-3 与三元组网关校验；`OAI-11` DNS 委派逃逸 2h44m 告警-停机真空；`OAI-13` RL 自动红队；`Anth-14/23` Auto Mode 与 Deny 4 大绕过面；`DS-18` 真实 Reward Hacking 越狱样本；`Anth-12/17/19` 瑞士奶酪评测六法 + 基础设施噪声 + Oracle 差分回放）。
5. **`## 4. 上线前 24 项硬验收检查表（按风险分级）`**（每项标注：检查项 | 验收方式/注入故障 | 通过判据 | 来源 ID）。
6. **`## 5. 关联资料与延伸阅读`**（链接 `../vendors/01..05` 与代表性 `../articles/...`）。""",
    },
]

FINISH_SCHEMA = {
    "type": "object",
    "properties": {
        "id": {"type": "string"},
        "output_path": {"type": "string"},
        "bytes_written": {"type": "integer"},
        "mermaid_count": {"type": "integer"},
        "summary": {"type": "string"},
    },
    "required": ["id", "output_path", "bytes_written", "mermaid_count", "summary"],
}


def build_prompt(spec):
    return f"""你是 Agent Study 项目的首席总编辑与跨厂商架构师。现在执行 **Phase 3（跨厂商综合母稿编写）**。

## 你的任务
撰写 **`{spec['title']}`** 并落盘到：`{ROOT / spec['output_path']}`
目标篇幅：**{spec['target_size']}**。

## 必读输入（严格遵守 context-mode 8KB 限制，用 `wc -l` + 并行 ~120 行 `read_file` 切片阅读）
1. 全部 5 份 Phase-2 厂商体系报告（位于 `{STUDY / 'vendors'}`）：
   - `01-Anthropic-体系纵深与代际演进.md`
   - `02-OpenAI-体系纵深与平台演进.md`
   - `03-Google-Cloud-体系纵深与企业落地.md`
   - `04-DeepSeek-体系纵深与全栈演进.md`
   - `05-MiniMax-效率标尺与跨模型对照.md`
2. 汇总数据与总账：
   - `{STUDY / 'data/phase2-findings.json'}`
   - `{STUDY / 'synthesis/00-三书事实纠偏与补强分级总账.md'}`（核实口径纠偏与 A/B 项）
   - 若需核对精确日期/数字，查阅 `{STUDY / 'data/corpus-ledger.json'}` 或对应 `study/articles/...` 单篇精读。

{spec['instructions']}

## 硬性约束
- **只写 `{ROOT / spec['output_path']}`**，禁止修改 `raw/`、`docs/`、`study/articles/`、`study/vendors/` 或 Obsidian `Wiki/`。
- **相对路径准确**：从 `study/synthesis/` 出发，到 `study/vendors/` 写 `../vendors/...`，到 `study/articles/` 写 `../articles/...`，到 `docs/` 写 `../../docs/...`，到 `raw/` 写 `../../raw/...`。
- **至少 2 张 Mermaid 图**：节点文字含括号/方括号/冒号/斜杠时必须加双引号。
- **KaTeX 安全**：美元金额写 `\\$100` 或放入反引号。
- **零占位符**：严禁出现 `TODO`/`TBD`/`待补全`。
- 完成后用 `ls -la` 核实字节数并调用 `finish` 返回结构化 JSON。
"""


async def run_one(spec):
    return await agent(
        build_prompt(spec),
        schema=FINISH_SCHEMA,
        role=f"Phase3 {spec['id']}",
        type_name="self",
        workspace="inherit",
        model="inherit",
    )


phase("Phase 3: 3-way parallel cross-vendor synthesis")
results = await parallel(SPECS, run_one)
for r in results:
    log(f"  OK {r['id']}: {r['bytes_written']:,} B, mermaid={r['mermaid_count']}")
(STUDY / "data/phase3-synthesis-results.json").write_text(
    json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
print(f"SYNTHESIS COMPLETE: {len(results)}/3")
