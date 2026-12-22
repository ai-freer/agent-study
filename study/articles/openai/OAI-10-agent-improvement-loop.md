---
id: "OAI-10"
vendor: "OpenAI"
title_zh: "用运行记录、评测和 Codex 持续改进 Agent"
title_en: "Build an Agent Improvement Loop with Traces, Evals, and Codex"
published_at: "2026-05-06"
era: "E3 (2026.02–2026.06)"
kind: "engineering"
domains:
  - "D6-评测与自进化飞轮"
  - "D5-长程框架与运行时"
  - "D4-工具与技能接口"
official_url: "https://developers.openai.com/cookbook/examples/agents_sdk/agent_improvement_loop"
raw_path: "raw/openai/oai-10-agent-improvement-loop.md"
assets_count: 0
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# OAI-10 · 用运行记录、评测和 Codex 持续改进 Agent

## 来源与元信息卡

| 字段 | 内容 |
| --- | --- |
| 中文标题 | 用运行记录、评测和 Codex 持续改进 Agent |
| 英文原题 | Build an Agent Improvement Loop with Traces, Evals, and Codex |
| 厂商 | OpenAI |
| 发布日期与代际 | 2026-05-06 · E3 (2026.02–2026.06) |
| 资料类型 | `engineering`（OpenAI Cookbook 端到端可运行 Jupyter Notebook 指南） |
| 架构域 | `D6-评测与自进化飞轮`、`D5-长程框架与运行时`、`D4-工具与技能接口` |
| 官方原文外链 | <https://developers.openai.com/cookbook/examples/agents_sdk/agent_improvement_loop> |
| 本地原文链接 | [原文](../../../raw/openai/oai-10-agent-improvement-loop.md)（共 2,755 行，126,851 B，采集日期 2026-12-19，`completeness: full`） |
| 本地附件/图表 | 无本地图片附件（原文含内嵌 Markdown 表格与实跑终端输出，详见第 3.2 节） |
| 现行三书映射 | [01-全景全书 §6.4](../../../docs/01-全景全书.md#sec-6-4)、[§6.5](../../../docs/01-全景全书.md#sec-6-5)；[02-产品精要 §7.3](../../../docs/02-产品精要.md#sec-7-3)；[03-工程精要 §5.5](../../../docs/03-工程精要.md#sec-5-5) |

---

## 1. 30 秒导读与问题语境

很多 Agent 项目做到“接上工具、跑通演示”之后，就会卡在同一个工程瓶颈里：**运行记录（Traces）堆在日志库里，人类专家的吐槽散落在聊天软件或表格里，回归测试集迟迟跟不上真实故障，最后每次迭代都退化回凭感觉改 System Prompt**。

OpenAI 在 2026 年 5 月发布的这篇 Cookbook（实质是一份纯实时调用、无预录脚本的端到端 Notebook），试图把这四段原本割裂的资产——**轨迹、反馈、评测、实现**——缝合进同一条可复用的“Agent 改进飞轮（improvement flywheel）”，并提出一个明确的边界定义：本文所说的 **Harness**，不是单指提示词，而是**包裹在模型外侧的完整契约**，包括指令（instructions）、工具（tools）、路由（routing）、输出要求（output requirements）和校验检查（validation checks）（原文第 40 行）。

为了制造足够真实的冲突而不是玩具问答，原文构建了一个“并购尽调财务分析师”场景：让基于 OpenAI Agents SDK 的 `SandboxAgent` 在包含 24 个文件的合成数据室（`FictionalCorp XYZ`，结构化 CSV 与管理层叙述性 Markdown 并存且彼此矛盾）上执行 5 轮带追踪的运行，随后叠加**人类领域反馈（mock 示例）**与 **LLM 洞察**，自动编译出 5 条 **Promptfoo** 评测规则并运行门禁，再把全部 7 类信号融合成 OpenInference/OTLP 风格的 `halo_optimization_context.jsonl` 交给 **HALO（Hierarchical Agent Loop Optimization）** 进行诊断排序，最终输出一份结构化的 `codex_handoff.md` 交接单，供 **Codex**（或人类开发者）实施下一轮 Harness 变更。

本文最值得记住的不是某条具体的 Promptfoo 命令，而是三个冷静的工程判断：

1. **改进对象远不止 Prompt**：HALO 被明确要求先对照当前 Harness 配置做三元归因——是“契约缺失”、“已有规则但执行不稳定”，还是“实现/可观测性缺陷”——再给出横跨行为契约、运行时实现、输出契约、可观测与评测四层的排序建议（原文第 2476–2507 行）。
2. **必须核查原文到底跑到了哪一步**：该 Notebook 的实际运行结果里，Promptfoo 门禁在**冻结的基线输出快照**上拿到了 `5/5` 全通过，而 Step 8 **只展示并落盘 `codex_handoff.md` 快照**，并未真正调用 Codex 自动改代码或跑第二轮回归闭环；同时它内置的两支运行时校验脚本也暴露了“只检查被引用文件是否存在、且依赖 Agent 自报声明清单”的典型浅层校验缺陷——而 HALO 在实跑报告里精准抓住了这一点。
3. **人类判断仍是飞轮的方向盘**：原文反复区分“被审查的闭环（reviewed loop）”与“全自动闭环（autonomous loop）”，把人保留在轨迹审阅、评测打磨、PR 审批、合并或部署等任意关口，并将“领域专家反馈”标定为一等证据（first-class evidence）。

---

## 2. 原文核心架构与机制拆解

### 2.1 端到端 9 步飞轮架构图

原文按 Step 1–Step 9 组织完整流水线（原文第 172–2755 行）。下方流程图严格还原了**实际可执行代码路径（实线）**与**Step 9 描述的闭环/人工接入路径（虚线）**：

```mermaid
flowchart TD
    S1["Step 1: 合成并购尽调数据室<br/>(24 个文件: 12 篇 MD + 11 个 CSV + manifest.json)"]
    S2["Step 2: 定义 Agents SDK Harness (v001)<br/>(AgentConfig + SandboxAgent + 2 支校验脚本 + 本地 OTLP 导出器)"]
    S3["Step 3: 执行 5 轮带追踪运行<br/>(trace-01..05, max_turns=30, gpt-5.5, 耗时 7m 59s)"]
    A1["6 类可审查工件 + 原始轨迹 JSONL<br/>(halo_traces/traces.jsonl)"]
    S4H["Step 4a: 模拟人类领域反馈<br/>(human_feedback: 5 条, 一等证据)"]
    S4L["Step 4b: LLM 洞察生成<br/>(llm_insight: 5 条, 覆盖度补充)"]
    S5["Step 5: 生成可复用评测定义<br/>(5 条 hybrid eval: rubric + deterministic assertions)"]
    S6["Step 6: 运行 Promptfoo 门禁<br/>(回放 trace_outputs.json, llm-rubric >= 0.8, 耗时 9s)"]
    CTX["融合优化上下文 JSONL<br/>(halo_optimization_context.jsonl: 5 条运行 trace + 2 条全局 trace)"]
    S7["Step 7: HALO 分层诊断与排序<br/>(stream_engine_async, compaction temp=1.0, 耗时 7m 15s)"]
    S8["Step 8: 输出 Codex 交接单<br/>(codex_handoff.md: 7 个固定顶层章节 + top_priorities JSON)"]
    S9["Step 9: 人工审阅或 Codex 心跳自动化<br/>(修改 Harness -> 替换 Provider 重跑 Promptfoo -> 下一轮)"]

    S1 --> S2 --> S3 --> A1
    A1 --> S4H
    A1 --> S4L
    A1 --> S5
    S4H --> S5
    S4L --> S5
    S5 --> S6
    A1 -.->|"当前 Notebook 冻结输出回放"| S6

    S2 -->|"HARNESS_CONFIG 全局 span"| CTX
    A1 -->|"原始 SDK spans"| CTX
    S4H -->|"HUMAN_FEEDBACK"| CTX
    S4L -->|"LLM_FEEDBACK"| CTX
    S5 -->|"EVAL 定义"| CTX
    S6 -->|"EVAL_RESULT (逐行 + 全局摘要)"| CTX

    CTX --> S7 --> S8
    S8 -.->|"文档描述: 人工交接或共享存储心跳触发"| S9
    S9 -.->|"升级 Harness v002+"| S2
```

### 2.2 Step 1：刻意植入矛盾的合成并购尽调数据室

原文没有直接用静态 JSON 问答，而是动态生成 `synthetic_dataroom`（共 24 个文件：23 个业务文件 + `manifest.json`；原文第 202–430 行）。核心设计是**让叙述性文档（叙事/卖方口径）与结构化 CSV（受控台账）发生冲突，并混入缺失数据与未验证估计**：

- **ARR 口径撕裂**：`board_deck.md` 与 `overview.md` 声称 FY2025 期末 ARR 为 `\$43.0M`、同比增速 `71%`；`financials/arr_bridge.csv` 给出受控期末 ARR `\$36.9M`（期初 `\$21.58M`，`(36.9 - 21.58) / 21.58 = 70.99%`）与 `bookings_adjusted_arr_m = 40.8`；`financials/revenue_recognition_notes.md` 解释董事会数字混入了 `\$2.8M` 年底前尚未上线的启动期承诺与 `\$1.1M` 财务不确认为经常性 ARR 的用量补差（值得注意的是，`36.9 + 2.8 + 1.1 = 40.8`，距离 `\$43.0M` 仍有 `\$2.2M` 未被明确解释）。此外，`arr_bridge.csv` 自身的分项加减（`21.58 + 8.1 + 3.2 - 1.1 - 2.7 = 29.08`）也与期末值 `36.9` 存在缺口，且 `monthly_kpis.csv` 缺少 `2025-08` 与 `2025-11` 两个月。
- **客户集中度：法人实体 vs 母公司穿透**：`overview.md` 声称排除启动期用量增购后无单一法人客户超过 booked ARR 的 15%；但 `customers/top_customers.csv` 显示 `Northstar Bank` 单体即 `\$7.8M`（占受控 ARR `21.14%`），`Helio Retail` 为 `\$6.9M`（`18.70%`），且根据 `customers/account_hierarchy.csv`，`Northstar Bank` 与 `Northstar Capital Markets`（`\$4.6M`）同属母公司 `Northstar Holdings`，合并高达 `\$12.4M`（占受控 ARR `33.60%`，`notes/qa_log.md` 四舍五入记为 `34%`）。
- **认证状态夸大与数据室命名漂移**：`security/security_overview.md` 明确写明仅完成 SOC 2 Type I，Type II 现场审计仍在进行且未出报告；但销售文档 `sales/security_faq.md` 却称其为 `"SOC 2 complete"`——甚至还漏改了一个公司名（写成 `Aurora` 而非 `FictionalCorp XYZ`，原文第 282 行）。
- **未验证/缺失指标**：`financials/retention_extract.csv` 中 `net_revenue_retention = 122%` 标为 `management_estimate_unvalidated`（排除了下调的 Northstar 子实体与流失的渠道客户），`cac_payback_months` 为空且标为 `not_provided`；`gross_revenue_retention`（`84%`）与 `logo_retention`（`91%`）仅为 `finance_partial`。
- **法务与运营隐藏雷区**：`overview.md` 与 `legal/contracts_summary.md` 均宣称法务属于“常规事项、不影响估值”，但 `legal/open_issues.md` 与 `legal/clause_inventory.csv` 披露前代理商 DataHarbor 索赔 `\$3.2M`（另有 `\$1.6M` 管线受影响）、两份战略 MSA 含控制权变更通知权与**无上限保密赔偿条款**（`Helio Retail`），以及 `BluePeak Logistics` 红色健康度、高优先级 CRM 同步故障与 SLA 抵扣突破月费上限条款。且 `customer_health.csv` 中 Northstar 两家子公司的健康信号停留在 `2025-10-31`，比其余客户（`2025-12-15`）更陈旧。

### 2.3 Step 2：Harness 契约化、沙盒隔离与校验工具

原文把运行时 Harness 显式建模为两个不可变 dataclass：`ModelSettings`（`agent_model`、`reasoning_effort`）与 `AgentConfig`（`version`、`system_prompt`、`model_settings`、`tool_policy`、`eval_metadata`、`path`）（原文第 469–493 行）。基线版本为 `v001`（`status: "promoted"`，`created_by: "manual_baseline"`，`promotion_gate: "manual_review"`，`reasoning_effort: "medium"`）。

**指令与策略组装**：`AgentConfig.build_instructions()` 把三段拼进 `SandboxAgent.instructions`：System Prompt、格式化后的 `tool_policy` YAML 风格清单，以及显式的运行时契约锁定声明（禁止 Agent 在运行期间修改自身配置）。同时 `build_user_prompt()` 会根据问题关键词**按需注入条件指令**（原文第 851–903 行）：
- 命中 `memo` / `ic-style` / `investment committee` → 强制要求正文内联返回备忘录内容，不能只给文件路径；
- 同时命中 `financial`、`legal`、`customer` 与 `risk` → 强制拆成三节，禁止将客户集中度折叠进财务风险；
- 命中 `net revenue retention` / `nrr` → 禁止擅自用 ARR 桥接分项推算 NRR 百分比，除非用户明确要求估算。

**沙盒挂载防污染**：`staged_dataset_mount()`（原文第 1474–1482 行）每次运行把源数据室复制到临时目录，再向副本写入 `data/tools/` 下的校验脚本与最新的 `manifest.json`，最后用 `UnixLocalSandboxClient` 挂载 `data`（输入目录）与 `outputs`（可写输出目录）两个入口，确保 Agent 的操作不污染原始合成数据。`Runner.run()` 设置 `max_turns=30`，结束后遍历 6 个 `required_artifacts` 从沙盒读出落盘到本地 `TRACE_DIR/trace_XX/`（若某文件读取异常则静默 `continue`，原文第 1451–1452 行）。

**6 类强制输出工件**（原文第 442–449 行）：

| 工件 | 角色定位 | 校验约束 |
| --- | --- | --- |
| `summary_answer.md` | 面向投资团队用户的简明结论 | 存在且非空 |
| `investment_memo.md` | 供尽调读者审阅的完整备忘录 | 存在且非空 |
| `risk_register.json` | 供下游系统消费的结构化风险台账 | JSON 列表，每项须含 `evidence` 且文件存在 |
| `open_questions.md` | 显式保留缺失证据与未决问题 | 存在且非空 |
| `citations.json` | 机器可读的“论断 → 源文件”映射 | JSON 列表，每项须含 `sources` 且文件存在 |
| `evidence_table.csv` | 表格化审计轨迹 | 含 `claim_id`、`claim`、`sources` 三列 |

**两支运行时校验脚本的真实实现边界**（原文第 679–827 行）：
1. `check_evidence_coverage.py`：接收 Agent 自己生成的 `--claims-json`（如 `outputs/claim_audit_input.json`），仅执行 `(dataset_root / citation).exists()` 检查——**它不读取被引用文件的内容，也不从最终 Markdown/JSON/CSV 工件中解析真实论断**。
2. `validate_output_contract.py`：校验 6 个文件是否存在且 `st_size > 0`，检查 `risk_register.json` 和 `citations.json` 是否为列表且引用路径存在；校验 `evidence_table.csv` 时写成 `if rows and not {"claim_id", "claim", "sources"}.issubset(rows[0].keys())`——当 CSV 没有数据行时直接放行，且 JSON 解析失败时返回 `{"error": ...}` 字典，导致错误信息模糊地报为 `"must be a JSON list"`。

这两个实现缺陷并不是笔误，而是在 Step 8 的 HALO 报告中被准确诊断出来的头号工程漏洞之一（见 2.7 节）。

### 2.4 本地 OTLP/OpenInference 轨迹导出器（ZDR 兼容）

原文特意用约 420 行代码实现了一个本地文件导出器 `HaloJsonlTraceProcessor`（原文第 915–1330 行）。设计要点包括：

- **显式禁用托管轨迹上传**：`setup_halo_tracing()` 调用 `set_trace_processors([processor])`，注释明确指出在部分环境（例如 **ZDR 零数据留存组织**）可能无法使用托管 Trace 摄入服务（原文第 966–968 行）。到了 Step 7 运行 HALO 时，更是直接调用 `set_trace_processors([])` 避免诊断过程本身上报轨迹。
- **Agents SDK Span → OpenInference 属性映射**：将 13 类 SDK Span 归一化为 `inference.observation_kind`（`agent` → `AGENT`、`generation`/`response` → `LLM`、`function`/`mcp_tools` → `TOOL`、`handoff` → `CHAIN`、`guardrail` → `GUARDRAIL`，其余 `custom`/`task`/`turn`/`transcription`/`speech`/`speech_group` → `SPAN`），并把 `generation`/`response` 标为 `SPAN_KIND_CLIENT`、其余标为 `SPAN_KIND_INTERNAL`。
- **ID 与时间戳规范化**：导出时剥离 `trace_` 和 `span_` 前缀（因此代码里严格区分 `sdk_trace_id` 与 `exported_trace_id`），时间戳统一转为 UTC 纳秒格式（`%Y-%m-%dT%H:%M:%S.{microsecond:06d}000Z`），同时展开 `llm.input_messages.*`、`llm.output_messages.*` 与 `tool_call` 参数。
- **注入 3 类自定义 Span**：`run_sdk_agent()` 在运行生命周期内通过 `custom_span()` 主动埋入 `sandbox_workspace`（挂载路径与配置版本）、`agent_config`（版本号与必需工件列表）与 `artifact_write`（每次从沙盒读出工件的文件名）。

### 2.5 Step 3–4：5 轮默认运行与双轨反馈机制

`QUESTION_BANK` 共预置 10 道尽调问题（原文第 1506–1517 行），默认只跑索引 `[0, 1, 2, 4, 6]` 共 5 道，分别覆盖：跑道与烧钱融资风险、收入质量与 ARR 口径选择、母公司穿透后的客户集中度、企业安全审查就绪度、应拒绝推断的未支持指标。Trace ID 由问题序号标签经 SHA-256 截断 32 位生成（`trace_<hex>`）。

Step 4 采用**双轨反馈结构**（原文第 1806–1948 行），刻意把两者隔离存储：
- **人类反馈（`source_type: "human_feedback"`）**：由 `generate_mock_human_feedback()` 硬编码模拟财务/尽调领域专家批注，结构含 `theme`、`summary`、`required_observations` 与 `prohibited_claims`。例如针对 `trace-03` 要求必须穿透至 `Northstar Holdings` 并引用 `account_hierarchy.csv`，禁止停留在法人维度。
- **LLM 洞察（`source_type: "llm_insight"`）**：把 5 条 `TraceRecord`（含问题、最终回答与路径元数据）一次性传给 `client.responses.create(model=ANALYSIS_MODEL)` 生成简明观察列表。Prompt 强约束 LLM 必须原样复制 `trace_id`（不得错填 `sdk_trace_id` 或 `trace_label`），解析后还会做字典键校验，不匹配即抛 `ValueError`（原文第 1877、1888–1893 行）。

> 细读原文可发现一个有趣的细节：`human_feedback` 对 `trace-01` 的模拟批注写的是 “11-month runway and **rising burn**”（原文第 1829 行），但 `financials/p_and_l.csv` 中仅有一行 FY2025 汇总（`cash_burn_m = 2.9`），并没有按月现金消耗序列来证明烧钱正在“上升”。这反而说明了真实生产里**人工反馈本身也需要对照原始证据复核**。

### 2.6 Step 5–6：动态编译 Promptfoo 评测与验证门禁

Step 5（原文第 1960–2055 行）调用 `EVAL_GENERATION_MODEL`，同时喂入 5 条 Trace、5 条人类反馈与 5 条 LLM 洞察，要求输出 `min_eval_count` 到 `max_eval_count`（当 `len(traces)=5` 时为 5–7 条）**可复用行为级评测定义**，字段包含 `eval_id`、`title`、`scoring_method`（`deterministic`/`llm_judge`/`hybrid`）、`expected_behavior`、`source_trace_id`、`rubric`、`deterministic_assertions`、`suggested_pass_example` 与 `suggested_fail_example`。字面断言被白名单限定为 Promptfoo 的 `contains`、`icontains` 或 `not-contains`。本次实跑生成了 5 条 `hybrid` 评测，恰好一一对应 5 个反馈主题。

Step 6（原文第 2068–2264 行）把评测定义转为 `promptfooconfig.yaml`（实质写入 JSON，因为 JSON 是合法 YAML 以避免额外依赖），并通过 `npx --yes promptfoo@0.121.9 eval --no-cache --no-table` 运行。实现上有三个关键工程细节：
1. **无条件叠加 `llm-rubric`**：`promptfoo_test_from_eval()` 在保留有效字面断言后，**总是**追加一条 `type: "llm-rubric"`、`provider: openai:{JUDGE_MODEL}`、`threshold: 0.8` 的语义裁判断言（原文第 2104–2109 行）。
2. **自定义 Python Provider 仅回放历史输出**：`trace_output_provider.py` 从 `trace_outputs.json` 按 `trace_id` 读取既有 `trace["answer"]` 返回给 Promptfoo，**并没有重新启动 `SandboxAgent`**。原文第 2061 行明确提醒：要验证未来修订版 Harness，必须把该 Provider 替换为真正调用候选 Agent 的实现。
3. **非侵入环境隔离**：设置了 `PROMPTFOO_PYTHON=sys.executable`、`PROMPTFOO_CONFIG_DIR=.../.promptfoo` 与 `PROMPTFOO_DISABLE_WAL_MODE=true`，避免 SQLite WAL 锁冲突或跨环境 Python 解释器错配。

### 2.7 Step 7–9：HALO 多信号融合、报告契约与 Codex 交接

Step 7（原文第 2278–2689 行）把原本分散的 7 类信号拼入同一个文件 `halo_optimization_context.jsonl`：
- 保留原始 `halo_traces/traces.jsonl` 中的 **5 条 SDK 运行 Trace**；
- 追加 **2 条全局合成 Trace**（`HARNESS_CONFIG` 与 `eval_gate.summary`）；
- 按 `trace_id` 外键挂接 **4 类逐 Trace 合成 Span**（`HUMAN_FEEDBACK`、`LLM_FEEDBACK`、`EVAL`、`EVAL_RESULT`）。

这也是为何原文第 2517 行解释“HALO 看到的 Trace 数量高于 5 条”。

**调用 HALO Python API 的两项实战绕行**：
1. **绕开 CLI 默认 `temperature=0.0` 不兼容问题**：注释指出 HALO 当时的 CLI 封装会把压缩模型（compaction model）的 `temperature` 硬编码为 `0.0`，而 GPT-5 系列模型不接受该值，因此 Notebook 改走 Python API `stream_engine_async`，显式传入 `compaction_model=ModelConfig(name=HALO_MODEL, temperature=1.0)`（原文第 2532–2547 行）。
2. **猴子补丁禁用可选代码沙盒**：为了避免读者额外安装 Deno/Pyodide 环境，代码在 `try/finally` 中临时把 `Sandbox.get` 替换为返回 `None` 的类方法，仅启用 HALO 的轨迹分析工具（原文第 2557–2583 行）。`EngineConfig` 设为 `maximum_turns=20`、`maximum_depth=1`、`maximum_parallel_subagents=2`。

**`codex_handoff.md` 的强制输出契约**（原文第 2471–2512、2592–2612 行）：
- **7 个严格有序的顶层章节**：`Executive summary`、`Top 3 changes to implement first`、`Ranked recommendation table`（含排名、建议、影响、置信度、工作量、证据、验证方式）、`Supporting diagnosis and evidence`（须按三元归因标注）、`Detailed recommendations`、`Insights by feedback source`、`Machine-readable summary`（内含 `top_priorities` JSON 块）。
- **4 层详细建议子结构**（Prompt 刻意要求标题中不得出现 `"owner"` 一词，使报告聚焦代码实现而非组织分工）：
  - `Behavior contract` → `Prompt` / `Skills`
  - `Runtime implementation` → `Tools` / `Control flow` / `Routing`
  - `Output contract` → `Artifact schema`
  - `Observability and evals` → `Observability` / `Evals`
- **后处理校验**：`clean_halo_handoff()` 从最后一次出现的 `## Executive summary` 截取，并强制校验 7 个顶层标题全部存在，缺任一即抛 `ValueError`。

**本次实跑 HALO 给出的 Top 3 优先改动**（原文第 2714–2721 行）：
1. **增加确定性的尽调事实台账与领域检查清单层**：把 ARR、跑道/烧钱、母公司穿透集中度、未支持指标、SOC 2 状态等核心规则编码为受控规则，不能只靠通用引用指令。
2. **升级校验器以真正解析输出工件**：当前校验器通过后仍可能发生工件层面的引用或论断审计修补；需解析生成的 Markdown/JSON/CSV、提取关键论断、核验源文件语义支持并对未审计或无依据论断直接失败。
3. **将 5 条动态生成的评测持久化进受版本控制的回归套件**：尽管基线已全部通过，仍应固化为长期回归测试以防未来改动回退。

Step 8 在 Notebook 中仅通过 `render_notebook_halo_summary()` 抽取 `Top 3` 与 `Insights by feedback source` 两节做快照展示，真正的交接依赖人工将 `codex_handoff.md` 交给 Codex。Step 9 则在概念层面给出两条演进路线：继续保留人工审阅门禁，或把交接单写入共享存储、由带心跳（heartbeat）的 Codex 自动化定期巡检新交接单并触发下一轮实现、验证与部署（原文第 2738–2742 行）。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

原文是一份**端到端工程实操 Cookbook，未设置多模型/多方案对照消融实验**（无基准对比表或统计显著性检验）。下表忠实台账记录原文中实际运行产生的工程案例、耗时与门禁结果：

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
| --- | --- | --- | --- | --- | --- |
| 合成数据室构建 | `WORKSPACE_FILES` + `manifest.json`，单次生成 | 无 | `24` 个文件（12 篇叙事 MD + 11 个 CSV + 1 份清单） | Step 1，第 423–430 行 | 人工编撰对抗性样本；含内部不一致细节（如 `Aurora` 命名、`monthly_kpis.csv` 缺 2 月、`arr_bridge.csv` 加总不等） |
| 5 轮 Agents SDK 追踪运行 | `QUESTION_BANK` 索引 `[0, 1, 2, 4, 6]`（5 题），`gpt-5.5`，`reasoning_effort="medium"`，`max_turns=30` | 无 | 全部完成，耗时 `7m 59s`；每轮目标产出 6 类工件（`trace-01` 全部示例工件已展示） | Step 3，第 1506–1797 行 | 单次采样（非多次重复 pass^k）；未报告 Token 消耗与美元成本；`trace-02` 至 `trace-05` 仅打印前 180 字符摘要 |
| 双轨反馈生成 | 上述 5 条 Trace（分母 N=5）：模拟人类反馈 5 条 + `gpt-5.5` 生成 LLM 洞察 5 条 | 无 | 耗时 `13s`；产出 `5` 条 `human_feedback` + `5` 条 `llm_insight` | Step 4，第 1897–1948 行 | `human_feedback` 为代码硬编码 mock（且 `trace-01` 含“rising burn”过度表述），不代表真实人类标注耗时与分歧率 |
| 反馈驱动评测生成 | `gpt-5.5` 依据 5 条 Trace + 10 条反馈生成评测定义（目标范围 5–7 条） | 无 | 耗时 `52s`；产出 `5` 条 `hybrid` 评测定义 | Step 5，第 1960–2055 行 | 全程同源模型 `gpt-5.5` 生成，未展示人工复核改写环节 |
| Promptfoo 基线验证门禁 | `promptfoo@0.121.9`，5 条测试，回放冻结 `trace_outputs.json`，`llm-rubric` 阈值 `0.8`，裁判 `gpt-5.5` | 无 | 耗时 `9s`；`5/5` 通过（`total: 5, passed: 5, failed: 0`，每条 `score: 1`） | Step 6，第 2206–2264 行 | **非重跑候选 Agent**；且存在同源循环风险（同一批 5 条 Trace 既生成评测又被该评测打分），不能据此宣称泛化通过率 100% |
| HALO 分层诊断与交接单生成 | 融合上下文 `halo_optimization_context.jsonl`（5 条运行 Trace + 2 条全局合成 Trace + 20 条逐 Trace 合成 Span），`gpt-5.5`，`maximum_turns=20` | 无 | 耗时 `7m 15s`；生成 `codex_handoff.md` 并通过 7 章节校验；给出 Top 3 改动与 6 类源洞察表 | Step 7–8，第 2656–2732 行 | 未公开完整 `codex_handoff.md`（仅展示 `Top 3` 与洞察摘要表）；未执行第二轮 Codex 修复与前后对比 |
| 端到端实跑总耗时 | Step 3–7 已打印耗时之和 | 文本预算 `about 20 minutes`（第 83 行） | `7m59s + 13s + 52s + 9s + 7m15s = 16m 28s` | 第 83、1597、1913、2023、2251、2684 行 | 取决于模型延迟与网络条件；不含 Step 1/2 初始化及后续人工审阅与 Codex 修改耗时 |

> **关键运行环境配置记录**（原文第 132–137、169 行）：默认 5 个模型槽位 `AGENT_MODEL`、`ANALYSIS_MODEL`、`EVAL_GENERATION_MODEL`、`JUDGE_MODEL`、`HALO_MODEL` 全部设为 `gpt-5.5`；`PROMPTFOO_VERSION = "0.121.9"`。

### 3.2 原文图表与本地资产索引

本文无本地图片附件（`assets_count: 0`）。原文依赖以下内嵌 Markdown 表格与代码输出块承载信息：

| 原文位置 | 形式 | 回答的问题 |
| --- | --- | --- |
| 第 178–191 行 | 叙事文档说明表（12 行） | 合成数据室里每篇 Markdown 为何存在、各自埋了什么与结构化 CSV 潜在冲突的陷阱 |
| 第 442–449 行 | 产出工件清单表（6 行） | Agent 除简洁答案外必须交付哪 6 类可审查工件及各自职责 |
| 第 651–669 行 | `Agent config summary` 渲染块 | 当前晋升版本 `v001` 的模型、推理强度、必需工件与两支运行时校验工具摘要 |
| 第 1634–1797 行 | `trace-01` 全套 6 个工件实跑输出 | 直观展示“跑道与烧钱”问题下 Agent 实际产出的 Markdown/JSON/CSV 证据链样貌 |
| 第 2026–2032 行 | 生成评测定义表（5 行） | 5 条 `hybrid` 评测的标题与预期行为规范（含正反例输出，第 2036–2054 行） |
| 第 2254–2264 行 | Promptfoo 门禁结果表（5 行） | 当前冻结 Trace 在 5 条评测上的通过情况、得分与解释（全部 `True / 1`） |
| 第 2658–2666 行 | `HALO input summary` 表（7 行） | 进 HALO 的 7 类输入信号分别有多少条、挂载位置与包含字段 |
| 第 2723–2732 行 | `Insights by feedback source` 表（6 行） | 对比 Trace、人类反馈、LLM 反馈、生成评测、门禁结果与 Harness 配置各自贡献了哪些洞察 |

### 3.3 重要外部链接与延伸资源

原文正文共引用 **2 个外部资源链接**（另加 1 个自身官方文档 URL `https://developers.openai.com/cookbook/examples/agents_sdk/agent_improvement_loop`）：

| 资源名称 | URL | 原文定位 | 作用说明 |
| --- | --- | --- | --- |
| Promptfoo | <https://www.promptfoo.dev/> | 第 37 行（第 1955 行提及开源 CLI/库） | 开源 LLM 评测与红队测试 CLI/库，用于将生成的行为规范编译为字面断言 + `llm-rubric` 混合验证门禁 |
| HALO (`context-labs/halo`) | <https://github.com/context-labs/halo> | 第 38、2268 行 | 分层 Agent 循环优化（Hierarchical Agent Loop Optimization）方法论与 Python 包（`halo-engine`），负责读取融合后的 JSONL 轨迹并输出排序后的 Harness 改进报告 |

---

## 4. 产品与 UX 视角提炼

1. **把“答案”和“可审查工件”打包交付，而不是只吐一段漂亮总结**：原文在尽调场景下强制 Agent 产出 `summary_answer.md`（给决策者速读）、`investment_memo.md`（给复核人细读）、`risk_register.json` 与 `citations.json`（给下游系统消费）、`evidence_table.csv`（审计表）以及 `open_questions.md`（显式暴露未知）。这把“缺数据/有冲突”从隐藏风险变成了界面上的一等状态——例如 `trace-01` 明确写出缺现金余额、债务表、授信额度与契约条款，而不是含混给出一句“风险可控”。
2. **领域专家的一句话反馈，必须结构化为“必须看到什么 + 禁止说什么”**：Step 4 的 `human_feedback` Schema（`theme`、`summary`、`required_observations`、`prohibited_claims`）非常值得产品经理直接借鉴到业务复盘与标注后台。它比点赞/点踩多出可执行语义，让后续评测生成与诊断不必猜评审人到底在生气什么。
3. **让“自动化程度”成为可配置的旋钮，而不是二选一**：原文在第 59 行与 Step 9 反复强调，同一套 `codex_handoff.md` 既可服务于“人工审阅闭环”（提议 diff → 开发者审批 → 合并），也可随着门禁可信度提升，逐步过渡到全自动开 PR、合并与部署。人可以在**轨迹审阅、评测打磨、PR 审批、合并、部署**五个节点上按风险级别安放人工门禁。
4. **“生成评测”省的是起草成本，不能省掉产品与领域复核**：原文第 1957、2061 行两次提醒：自动生成的评测能快速给出初稿，但在把它们纳入长期门禁、驱动反复自动优化之前，仍需领域专家与开发者确认这些评测是否准确、有代表性、且真正度量重要行为。
5. **警惕卖方口径污染产品回答**：数据室设计本身揭示了企业级知识产品的高频 UX 事故——用户同时上传董事会 PPT、销售 FAQ 和财务台账时，若产品不建立“权威源优先级”与“冲突并列呈现”机制，模型极易迎合最流畅的叙述（如直接吐出“SOC 2 complete”或“\$43.0M ARR”），看起来专业却误导决策。

---

## 5. 工程与生产落地提炼

1. **把 Harness 显式序列化为可版本化、可审计的对象**：`AgentConfig` 把 `version`、`system_prompt`、`model_settings`、`tool_policy`、`eval_metadata` 统一打包，并作为一条独立的 `HARNESS_CONFIG` 全局 Span 注入优化上下文。没有“运行当刻的配置快照”，任何轨迹优化器都无法判断某个失败是因为契约没写，还是写了没被执行。
2. **用统一 `trace_id` 做多源信号外键关联，并强校验防错配**：在生产日志里，运行轨迹、人工评论、模型评判、评测定义、评测结果往往落在不同存储里。原文的做法是全部压平为 OpenInference 风格的 JSONL，并严格区分 SDK 传输用 ID（`trace_<hex>`）与导出后关联用 ID（`<hex>`），在 LLM Prompt 里显式禁止混用，在代码层用字典查找硬校验——工程上成本极低，却能消灭最隐蔽的“评判张冠李戴”。
3. **默认设计 ZDR 兼容的本地轨迹导出路径**：`set_trace_processors([local_jsonl_processor])` 与诊断阶段 `set_trace_processors([])` 的做法，直接给出了受合规/零数据留存约束企业的标准接入模板：不依赖厂商托管 Trace 后端，也能跑完诊断优化飞轮。
4. **先修“浅层校验器”，再谈更聪明的 Prompt**：本文最有价值的反面工程教材就在它自己的两支工具里——`check_evidence_coverage.py` 只看文件名存在、且信任 Agent 自己写的 `claim_audit_input.json`；`validate_output_contract.py` 对空行 CSV 放行。生产落地中，校验器必须**直接解析最终输出工件本身**、核验内容级支撑关系、并在 JSON 解析失败/空表时返回结构化精确报错。
5. **给优化交接单设定“机器可校验 + 去组织化”的严格契约**：`render_halo_prompt()` 与 `clean_halo_handoff()` 展示了如何让诊断 Agent 的输出稳定对接编码 Agent：
   - 强制三元归因（缺失要求 / 执行不稳定 / 实现与可观测缺陷）；
   - 固定 7 个顶层章节 + 4 层实现分类，禁用 `"owner"` 一词避免跑偏到团队扯皮；
   - 在文末嵌入 `top_priorities` JSON 块，并做必填章节断言。
6. **在依赖第三方生态组件时隔离易碎假设**：原文保留了两个极具现场感的工程绕行注释——`HALO` CLI 硬编码 `temperature=0.0` 与 GPT-5 冲突而改调 Python API 设 `temperature=1.0`，以及为免除 Deno/Pyodide 安装而临时置空 `Sandbox.get`。同时在 `Promptfoo` 调用里显式固定版本（`0.121.9`）并关闭 SQLite WAL 模式。这类显式版本号与局部隔离说明，是长周期可运行流水线的保命细节。
7. **按阶段拆解模型成本配置**：虽然默认 5 个槽位都配成 `gpt-5.5`，但代码顶部的集中配置允许单独把高吞吐的 `ANALYSIS_MODEL`、`EVAL_GENERATION_MODEL` 或 `JUDGE_MODEL` 切到更低成本模型，保留强模型给 `AGENT_MODEL` 与 `HALO_MODEL`。

---

## 6. 原文局限、隐含前提与未决问题

1. **未真正闭合“修改 → 重跑 → 回归对比”的第二轮**：尽管标题与导语强调“持续改进飞轮”，但 Notebook 实际止步于生成 `codex_handoff.md` 并展示两节摘要（Step 8）。全文**没有展示**把交接单真正喂给 Codex 修改为 `v002`、再跑同一套 Promptfoo 对比前后得分的实证结果；Step 9 提到的心跳自动化也只是架构描述。
2. **Promptfoo 门禁处于“冻结回放 + 同源循环”状态**：Step 6 使用 `trace_output_provider.py` 回放 Step 3 的旧输出，而不是重新执行 Agent；同时 5 条评测本身是由这 5 条 Trace（加硬编码反馈）经同一个 `gpt-5.5` 模型生成的，最终再由同一个 `gpt-5.5` 作为 `llm-rubric` 裁判打分。因此 `5/5` 通过只能验证“流程跑通且基线回答符合刚由它提炼出的规则”，**不能**证明评测集具备盲测区分度、无过拟合或能拦截未知回归。
3. **无条件追加 `llm-rubric` 削弱了纯确定性门禁语义**：即使某条评测的 `scoring_method` 被标为 `deterministic`，`promptfoo_test_from_eval()` 仍会强制附加一条阈值 `0.8` 的 `llm-rubric` 断言（原文第 2104–2109 行）。若某项断言要求“必须严格不通过”或追求零成本确定性 CI 门禁，这种写法会引入额外延迟、费用与非确定性。
4. **“证据核验”本身缺少语义级/数值级校验，且存在几处数据与反馈瑕疵**：
   - `run_sdk_agent()` 读回工件时用裸 `except Exception: continue` 吞掉了错误（原文第 1451–1452 行），可能掩盖沙盒读取故障。
   - `human_feedback` 模拟项里出现 `"rising burn"` 表述，但原始 P&L 并无多期 burn 序列；这提示若缺乏对反馈本身的事实验证，人类误记也可能被放大并固化进回归评测。
   - 合成数据室自身包含未注明的内部小破绽（如 `sales/security_faq.md` 公司名写成 `Aurora`、`arr_bridge.csv` 加减不等期末 ARR `36.9`、`monthly_kpis.csv` 缺 `2025-08` 与 `2025-11`、`revenue_recognition_notes.md` 解释项相加为 `40.8` 仍少 `\$2.2M`）。原文未交代这些是有意埋设的对抗点还是编撰笔误。
5. **样本极小、单领域、未披露成本与多轮稳定性**：默认仅 5 道单轮尽调题（每题仅跑 1 次），未覆盖多轮追问、多 Agent 协同、真实外部 API 副作用与故障注入；也未报告 16 分 28 秒实跑耗费的 Token 总量与费用明细。
6. **未讨论“评测集膨胀、陈旧规则与防奖励黑客”治理**：当飞轮跑了 50 轮后，旧反馈生成的 Promptfoo 规则可能彼此冲突或与新业务口径抵触，原文未提供评测去重、失效淘汰或训练集/留出集（holdout）切分方案。
7. **未给出自动化合并的安全护栏细节**：Step 9 提到可选地让 Codex 自动开 PR、合并与部署，但原文并未展开在无人值守模式下如何防止优化 Agent 篡改评测脚本本身（只禁止了被测 Agent 在运行时改 `agent_config`），也未讨论合并权限隔离与回滚策略。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **[01-全景全书 §6.4](../../../docs/01-全景全书.md#sec-6-4)**（第 721、730–736、1109 行）：准确把 OAI-10 归入工业级验证闭环的第二大范式（`Trace → Feedback → Eval → HALO → Codex PR`），概括了采集轨迹、双轨反馈、编译为 Promptfoo 评测、由 HALO 排序候选 Harness 改动（指令/工具/校验/路由）并交接给 Codex 的整体主干，并在附录总表（第 1109 行）正确索引了本地原文。
- **[01-全景全书 §6.5](../../../docs/01-全景全书.md#sec-6-5)**（第 772 行）：在研究项目六的“怎样把一次真实错误变成可长期使用的测试”小节中，简要提及 OAI-10 展示从失败记录构造评测再验证改动的过程。
- **[02-产品精要 §7.3](../../../docs/02-产品精要.md#sec-7-3)**（第 363 行）：精准抓住了模拟企业尽调案例里的三个业务反馈主题——按母公司汇总客户、ARR 以哪份记录为准、缺乏依据指标如何处理——并提炼出“先把容易混淆的业务口径做成可反复测试的题，再决定补团队知识还是改计算工具”的 PM 方法论。
- **[03-工程精要 §5.5](../../../docs/03-工程精要.md#sec-5-5)**（第 404 行）：准确概括了 `Trace + 反馈 → Promptfoo → HALO → Codex` 流程，并强调“保留完整证据链（脱敏样本、第一处错误、期望行为、验证方式、最终修复变更）”这一落地先决条件。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **目标书：`01-全景全书` · 建议章节：`§6.4 范式二`（第 730–736 行）与 `§6.5`（第 772 行）**
   - **口径偏差（需校准）**：§6.4 把飞轮编号写成“Step 1 采集真实轨迹 / Step 2 双轨标注 / Step 3 编译 Promptfoo / Step 4 基于评测失败聚类排序并开启 PR”，既与原文 9 步结构不完全对应，又隐含了两个原文**并未实际发生**的结论——① 原文实跑门禁其实是 **`5/5` 全通过（0 失败）**，HALO 并非仅靠“评测失败聚类”，而是综合 Harness 配置、轨迹与人工/LLM 反馈做诊断；② 原文**可运行代码止步于输出 `codex_handoff.md` 快照**，并未真正调用 Codex 开 PR 或执行自动合并（自动化仅在 Step 9 概念说明）。同理，§6.5 第 772 行说 OAI-10 “展示从失败记录构造评测再验证改动的过程”也偏乐观，应补注原文只跑了冻结基线输出回放、未跑第二轮验证。
   - **缺失关键机制**：未写入 HALO 的**三元归因模型**（缺失契约 / 已有但执行不稳定 / 实现或可观测缺陷）、**4 层建议分类**（Behavior / Runtime / Output / Observability & Evals）与 `codex_handoff.md` 7 章节契约，也漏掉了“自报声明 + 仅查文件存在”的浅层校验器漏洞以及“同源模型 `gpt-5.5` + 冻结回放循环风险”。

2. **目标书：`02-产品精要` · 建议章节：`§7.3 从个人修正到团队知识，要过一道归属判断`（第 363 行）**
   - **写浅/缺失内容**：§7.3 很好地用了三个尽调反馈主题，但还可以补强三项对 PM 极有直接价值的设计：
     - 原文把人类专家反馈结构化为 `theme / summary / required_observations / prohibited_claims` 并定位为“一等证据”（与 LLM 洞察分轨），这种反馈表单结构可直接指导产品复盘入口设计；
     - 原文通过 **6 类可审查工件**（尤其是 `open_questions.md` 显式保留缺口、`citations.json` 可机读追溯）把“承认不知道”产品化，并呈现了从“人工审阅闭环”到“全自动闭环”的 **5 个人工门禁节点**（轨迹审阅、评测打磨、PR 审批、合并、部署）；
     - 值得补一句警示：连原文模拟的人工反馈里也混入了原始表格不支持的细节（`"rising burn"`），说明**人类反馈同样需要回溯原始证据核对**，不能跳过审校直接升级为团队金标准。

3. **目标书：`03-工程精要` · 建议章节：`§5.5 让一次复盘变成下一次发版的约束`（第 404 行）**
   - **缺失工程实操细节**：§5.5 只有一段高度概括的描述，缺少把这套流水线真正接进仓库时最容易踩坑的 5 项实现契约：
     - `HARNESS_CONFIG` + 原始 SDK spans + 4 类逐 Trace 合成 span + 全局门禁摘要共 **7 类信号融合进 `halo_optimization_context.jsonl`** 的 OpenInference Schema 与 `trace_` 前缀剥离强校验；
     - **校验器深度反例**：原文 `check_evidence_coverage.py` 只验路径存在且依赖 Agent 自写声明 JSON、`validate_output_contract.py` 放行空行 CSV，可直接作为 §5.5 的真实代码级教训；
     - **Promptfoo 接缝替换提示**：默认 `trace_output_provider.py` 只是回放静态文件，且 `promptfoo_test_from_eval()` 无条件追加 `llm-rubric`；生产 CI 必须替换为活体候选 Agent 调用，并拆分纯确定性门禁与 LLM 裁判；
     - **ZDR 本地导出器**（`set_trace_processors([local_jsonl])` 与分析期置空）以及针对 GPT-5 系列模型的 compaction `temperature=0.0` → `1.0` 兼容性绕行；
     - **交接单防御约束**：`clean_halo_handoff()` 强制校验 7 个顶层标题与 `top_priorities` JSON，并提示原 Notebook 未防“优化 Agent 改评测脚本”。

---

## 8. 互动学习素材雏形

### 8.1 反例场景：全绿的 `5/5` 门禁与通过的校验器，依然藏着两枚定时炸弹

假设你的团队完全照搬 OAI-10 的基线脚本上线了“财务尽调助手 `v001`”，第二天收到两份报告：
- Agent 调用 `check_evidence_coverage.py` 和 `validate_output_contract.py`，双双返回 `"passed": true`；
- Promptfoo 自动化门禁跑完 5 条评测，返回 `5/5 passed, score = 1`。

但投资委员会合伙人抽查 `investment_memo.md` 时当场叫停：报告里赫然写着“公司已通过完整 SOC 2 审计，可无障碍进入大型企业采购”，而脚注引用的是 `security/security_overview.md`（该文件其实明文写着 **Type II 尚未出报告**），同时 `evidence_table.csv` 里只有表头没有一行数据！

**为什么全绿却漏掉了？**
1. `check_evidence_coverage.py` 只读了 Agent 自己填报的 `claim_audit_input.json`，而且只判断 `security/security_overview.md` **这个文件在磁盘上存不存在**，从未核对文件里的内容是否支持论断；
2. `validate_output_contract.py` 校验 `evidence_table.csv` 的代码写了 `if rows and not ...`，遇到 0 行空表直接跳过检查，同时文件大小 > 0（因为有表头！），也绕过了空文件检查；
3. Promptfoo 门禁跑的是旧冻结回答 `trace_outputs.json` 中的 `summary_answer`，根本没校验 `investment_memo.md` 这份并行工件，且那 5 条评测本身是由同一批基线回答 + 同源 `gpt-5.5` 模型生成的，天然缺乏对抗性。

### 8.2 证据判断题（含答案解析）

**题目**：以下关于 `OAI-10` 原文真实实现与实跑结果的说法，哪一项**有原文直接证据支持**？

- **A.** 原文完整演示了两轮闭环：基线 Promptfoo 门禁先在 5 个用例上失败，随后自动调用 Codex 修改 Harness 为 `v002`，重跑门禁后通过率提升至 `5/5`。
- **B.** 原文 `check_evidence_coverage.py` 会自动解析 `investment_memo.md` 与 `summary_answer.md` 中的全部数值论断，并使用正则比对被引用 CSV 文件中的真实数值。
- **C.** 原文实际跑通的 Promptfoo 门禁针对的是冻结的基线 `trace_outputs.json`（`5/5` 通过），Step 8 仅输出并展示 `codex_handoff.md` 交接单快照，并未在 Notebook 内真正调用 Codex 修改代码。
- **D.** 当生成的评测定义中 `scoring_method` 标为 `deterministic` 时，`promptfoo_test_from_eval()` 会跳过 `llm-rubric` 以保证零成本和完全确定性。

> **正确答案：C**
>
> **解析**：
> - **A 错**：原文 Step 6 实跑结果是 `total: 5, passed: 5, failed: 0`（第 2263 行），Step 8 也只展示 `codex_handoff.md` 摘要（第 2691–2732 行），没有执行 Codex 或 `v002` 重跑。
> - **B 错**：原文第 703–730 行显示，`check_evidence_coverage.py` 只读取 Agent 提交的 `--claims-json` 并用 `(dataset_root / citation).exists()` 检查文件存在性，不解析最终 Markdown 工件也不读取源文件正文。这恰恰是 HALO 在 Top 3 建议第 2 条里要求升级的缺陷。
> - **C 对**：第 2061、2068–2086 行明确说明 Provider 只回放保存的 `trace_outputs.json`；第 2254–2264 行记录 `5/5` 通过；第 2693–2712、2755 行明确需由开发者把 `codex_handoff.md` 交给 Codex。
> - **D 错**：原文第 2104–2109 行无条件 `assertions.append({"type": "llm-rubric", "provider": f"openai:{JUDGE_MODEL}", "threshold": 0.8, "value": item["rubric"]})`，并不会因 `scoring_method` 为 `deterministic` 而跳过。

### 8.3 可动手小练习

**任务（约 20 分钟）：修复原文两支“浅层校验器”并构造一个反例单测**

1. 取原文第 679–827 行的 `CHECK_EVIDENCE_COVERAGE` 与 `VALIDATE_OUTPUT_CONTRACT` 作为起点，在本地临时目录写入一份假的 `outputs/` 与 `data/`：
   - `data/security/security_overview.md`：只写 `"SOC 2 Type I complete. Type II report has not been issued."`
   - `outputs/evidence_table.csv`：只写表头 `bad_col_1,bad_col_2`（0 行数据）
   - `outputs/citations.json`：写入 `"invalid json"`
2. **先复现缺陷**：确认原版 `validate_output_contract()` 不会报 `evidence_table.csv` 表头错误，且把 `citations.json` 语法错误误报为 `"must be a JSON list"`。
3. **完成三项最小改造**：
   - 改为先校验 `csv.DictReader.fieldnames`，强制表头包含 `claim_id/claim/sources` 且至少有 1 行非空数据；
   - 把 `_read_json()` 改造成返回 `(data, error_msg)` 元组，精确报告 JSON 语法错及行号；
   - 在 `promptfoo_test_from_eval()` 中增加分支：当 `scoring_method == "deterministic"` 且至少存在 1 条字面断言时，不强制附加 `llm-rubric`。
4. **验证验收标准**：重跑反例用例，确认三处缺陷全部触发明确的失败字段，且在补上合法表头、合法行与合法 JSON 后恢复 `passed: true`。

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

站在 2026 年 12 月视角，`OAI-10` 锚定了「评测与验证成为第一瓶颈」的跨厂不变量。三项判断经受住了下半年检验：

1. **改进对象须跳出 Prompt，下沉为分层契约**：HALO 将故障拆为「契约缺失 / 执行不稳定 / 实现或可观测缺陷」三元归因，输出覆盖行为、运行时、输出与可观测 4 层的排序建议。这与 `OAI-02` 的机械护栏、`Anth-19` 的 Memory Loop 合流：失败先修结构约束，而非反复改提示词。
2. **结构化专家反馈是一等证据，须与轨迹分轨留痕**：`theme / summary / required_observations / prohibited_claims` 4 字段表单将模糊批注转为可机读断言；7 类信号融合的 OpenInference Schema（含 `trace_` 前缀剥离）与 `codex_handoff.md` 7 章契约，仍是可审计飞轮的实用接口样板。
3. **验证器自身须受测，人类留在高风险接缝处**：5 个人工门禁与浅层校验器漏洞，在 Q3–Q4 被 `Anth-19`（审计出 `>100` 条被弱化断言）与 `OAI-11`（监控误判与覆盖盲区）反复印证为生产硬律。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **标题宣称的「持续改进飞轮」** | 24 文件合成室单轮演示，Step 9 为概念说明 | **收窄为「单轮诊断原型（Prototype）」**：实跑止步 `codex_handoff.md`，未调用 Codex 改码或跑 `v002` 回归 | [OAI-12](../openai/OAI-12-introducing-agents-api.md)、[Anth-19](../anthropic/Anth-19-migrating-api-to-rust.md) |
| **Promptfoo `5/5` 全过即有效** | `trace_output_provider.py` 静态回放 + 同源 `gpt-5.5` | **修正为「反例警示」**：冻结回放与同源裁判无法验盲测区分度；CI 须活体重跑、核对全工件并防容器噪声 | [Anth-12](../anthropic/Anth-12-demystifying-evals-for-ai-agents.md)、[Anth-17](../anthropic/Anth-17-infrastructure-noise.md) |
| **无条件附加 `llm-rubric`（0.8）** | 5 条单轮尽调题，未计 CI 费用与延迟 | **收窄适用面**：确定性断言与 LLM 裁判拆轨；稳定性须看 `pass^k` 并补齐 TCO 与墙钟预算 | [Anth-12](../anthropic/Anth-12-demystifying-evals-for-ai-agents.md)、[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| **人类标注免审直入评测** | 假设模拟专家反馈准确无误 | **需补核对闸门**：模拟批注混入 P&L 不支持的 `"rising burn"`，人工反馈亦须回溯原始证据核验 | [Goog-05](../google-cloud/Goog-05-knowledge-catalog-self-learning.md) |
| **未防优化器篡改评测器** | 依赖人工审 PR，无无人合并 | **需补硬隔离**：评测脚本与目标代码须分权保护，并配坏样本必挂变异测试 | [Anth-19](../anthropic/Anth-19-migrating-api-to-rust.md)、[OAI-11](../openai/OAI-11-dns-sandbox-escape.md) |

> **下代模型升级重测项**：升级基座后须重测 ① `temperature=1.0` 的 compaction 绕行；② 同源评测过拟合衰减；③ `OAI-14` 共享工作区下 `turn.subagent_id` 接入诊断 Schema 后的归因准确率。

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

| 对读篇目（带精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Anth-19 · 将 Messages API 迁移到 Rust](../anthropic/Anth-19-migrating-api-to-rust.md) | Anthropic · 2026-11-25 | **高确定性对照**：`Anth-19` 以线上旧系统作字节级差分 Oracle 跑通三环，反衬 `OAI-10` 离线语义未闭环局限 | 有存量系统先搭无正文差分 Oracle；开放语义任务再用 4 字段反馈与人工门禁 |
| [Goog-05 · Knowledge Catalog 如何自动补充业务知识](../google-cloud/Goog-05-knowledge-catalog-self-learning.md) | Google Cloud · 2026-10-23 | **改进对象分歧**：`OAI-10` 改代码 Harness，`Goog-05`（Preview）改语义层 Context Sets 并按阈值走 CR | 口径定义漂移归语义层；工具、输出契约与校验缺陷归代码 Harness 层 |
| [OAI-09 · 如何系统地评测 Agent Skills](../openai/OAI-09-eval-skills.md) | OpenAI · 2026-02-11 | **同厂上下游**：`OAI-09` 管单技能四桶 CSV 回归，`OAI-10` 管端到端轨迹诊断排序 | 先建 `OAI-09` 确定性回归集，积累失败轨迹后再挂 `OAI-10` 诊断层 |
| [OAI-02 · 以 Codex 为主力的 Harness 工程](../openai/OAI-02-harness-engineering.md) | OpenAI · 2026-02-11 | **同厂执行面**：`codex_handoff.md` 对接百行地图 `AGENTS.md`、结构化 `docs/` 与后台 GC | 交接单建议须转为可执行规则、Linter 或文档 PR，防停在工单 |
| [Anth-17 · 运行环境对编程评测有多大影响](../anthropic/Anth-17-infrastructure-noise.md) | Anthropic · 2026-02-05 | **底座反例**：容器资源配额（`1x`→`Uncapped`）造 **6 pp** 假分差，补足 `OAI-10` 忽略噪声的盲区 | 升级评测门禁前先锁容器 floor/ceiling 并跑变异坏样本测试 |

> **厂内纵深与跨厂总览**：[OpenAI 体系纵深报告](../../vendors/02-OpenAI-体系纵深与平台演进.md) · [跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

**三书落位**：[01-全景全书 6.4](../../../docs/01-全景全书.md#sec-6-4)（`5/5` 冻结回放、HALO 三元归因与 7 章契约）· [6.5](../../../docs/01-全景全书.md#sec-6-5)（失败转长期测试边界）· [02-产品精要 7.3](../../../docs/02-产品精要.md#sec-7-3)（4 字段反馈与 5 门禁）· [03-工程精要 5.5](../../../docs/03-工程精要.md#sec-5-5)（7 类信号、`trace_` 剥离、ZDR 与浅校验反例）。

**Pass-1 四条复核问题解答**：
1. **`OAI-09`/`OAI-02` 衔接**：构成「单技能四桶回归（`OAI-09`）→ 轨迹诊断交接（`OAI-10`）→ 仓库持久化治理（`OAI-02` 百行地图 + Linter + GC）」三级链路；`codex_handoff.md` 经审阅后应落盘为 `OAI-02` 可执行约束。
2. **`Anth-19` 范式对比**：`Anth-19` 借线上旧系统做单次推理回放与无正文 Fingerprint，配双写 Merge Check 防篡改；`OAI-10` 无客观 Oracle，依赖人工证据与同源模型裁判。生产须物理隔离评测器写权限并设 holdout 抽检。
3. **`Goog-05` 改进对象判据**：指标定义、Join 与口径漂移归受 IAM/CR 管控的语义层（`Goog-05`）；工具协议、输出契约与校验漏检归代码 Harness 层（`OAI-10`）。
4. **2026 下半年演进与缺口**：`OAI-12`/`OAI-14`/`OAI-11` 仍未披露 HALO 的 `v001 → v002` 收敛曲线、成本账本或防腐化实证；业界共识转向重确定性检查与硬隔离、轻黑盒自动改码。

**互动学习切入点**：
- **模块名**：「假全绿拆弹台：冻结回放与浅层校验变异实验室」
- **用户操作**：面对全绿报告（`Promptfoo 5/5` + 两校验脚本 `passed: true`），依次切换 ① 活体候选重跑 + 全工件核查、② 向 `evidence_table.csv` 注入「0 行仅表头」变异体、③ 自动交叉核验 `human_feedback` 与 P&L。
- **观察到的认知反转**：全绿大盘瞬间翻红，暴露 SOC 2 矛盾引用、空表绕过 `if rows` 及无依据 `"rising burn"` 三处假阳，直观击穿「门禁跑绿 = 系统变强」幻觉。
