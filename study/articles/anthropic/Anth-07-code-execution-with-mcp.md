---
id: "Anth-07"
vendor: "Anthropic"
title_zh: "用代码更高效地调用 MCP 工具"
title_en: "Code execution with MCP: Building more efficient agents"
published_at: "2025-11-04"
era: "E2 (2025.09–2026.01)"
kind: "engineering"
domains:
  - "D4-工具与技能接口"
  - "D2-循环与上下文工程"
  - "D7-安全沙盒与授权遏制"
  - "D9-效率与注意力经济学"
official_url: "https://www.anthropic.com/research/code-execution-with-mcp"
raw_path: "raw/anthropic/07-code-execution-with-mcp.md"
assets_count: 2
pass1_completed_at: "2026-12-21"
pass2_calibrated_at: "2026-12-21"
status: "pass2-complete"
---

# Anth-07 · 用代码更高效地调用 MCP 工具

## 来源与元信息卡

| 字段 | 内容 |
|---|---|
| 中文标题 | 用代码更高效地调用 MCP 工具 |
| 英文原题 | Code execution with MCP: Building more efficient agents |
| 厂商 / 作者 | Anthropic（作者：Adam Jones、Conor Kelly；审稿致谢：Jeremy Fox、Jerome Swannack、Stuart Ritchie、Molly Vorwerck、Matt Samuels、Maggie Vo） |
| 发布日期与代际 | 2025-11-04 · `E2 (2025.09–2026.01)` |
| 资料类型 | `engineering`（工程博客） |
| 架构域 | `D4-工具与技能接口`、`D2-循环与上下文工程`、`D7-安全沙盒与授权遏制`、`D9-效率与注意力经济学` |
| 官方原文外链 | https://www.anthropic.com/research/code-execution-with-mcp |
| 本地原文 | [原文](../../../raw/anthropic/07-code-execution-with-mcp.md)（284 行，15,427 B，来源元数据标 `completeness: full`） |
| 本地附件 / 图表 | [07-00.webp](../../../raw/anthropic/assets/07-00.webp)（头图）、[07-01.webp](../../../raw/anthropic/assets/07-01.webp)（MCP 传统直调架构图） |
| 现行三书映射 | `01-全景全书` [4.2](../../../docs/01-全景全书.md#sec-4-2)、[4.4](../../../docs/01-全景全书.md#sec-4-4)、[10.1/10.2](../../../docs/01-全景全书.md#sec-10-1) · `02-产品精要` [≈6.3](../../../docs/02-产品精要.md#sec-6-3)（数据去向） · `03-工程精要` [3.2](../../../docs/03-工程精要.md#sec-3-2) |

---

## 1. 30 秒导读与问题语境

自 Anthropic 在 2024 年 11 月发布 Model Context Protocol（MCP）以来，社区已构建数千个 MCP server，主流编程语言均已具备 SDK，MCP 迅速成为连接 Agent 与外部系统、数据的事实标准。然而，当开发者给单个 Agent 接入**数十个 MCP server、数百甚至数千个工具**时，传统的「直接工具调用（direct tool-calling）」模式暴露出两类结构性 Token 浪费：

1. **工具定义挤爆上下文窗口**：大多数 MCP client 在任务开始前把所有工具定义一股脑加载进模型上下文。接入数千个工具时，模型甚至还没读到用户请求，就可能先吞下**数十万 Token**，拖慢响应并推高成本。
2. **中间工具结果反复穿过模型**：每一步工具返回的结果都必须经由模型上下文传递到下一步。例如「从 Google Drive 下载 2 小时销售会议逐字稿并写入 Salesforce 线索备注」，完整逐字稿会在上下文里**流动两次**——仅这一份文本就可能额外消耗 **50,000 Token**，更大文档还会直接击穿上下文上限，并增加模型在跨调用复制数据时出错的概率。

本文的核心主张非常克制且软件工程化：**既然代码执行环境对 Agent 已越来越常见，就不必把 MCP server 直接暴露为模型直调工具，而是把它们呈现为可被代码调用的 API（例如 TypeScript 文件树）。** 模型不再靠逐轮 JSON 工具调用搬运数据，而是按需浏览目录、读取所需接口文件、写一段代码在执行环境里完成读取、筛选、循环与写回，只把真正需要模型判断的精炼结果输出回上下文。文章同时指出，这条路线除省 Token 与降延迟外，还带来隐私保护（中间结果默认不进模型、敏感字段可由 MCP client 自动 Token 化）与状态持久化/能力沉淀（写文件断点续作、把跑通的函数配上 `SKILL.md` 固化为 Skill），但也明确警示：它引入了安全沙盒、资源限制与监控等额外运维和风险成本。

---

## 2. 原文核心架构与机制拆解

### 2.1 架构范式对比：传统 MCP 直调 vs MCP 代码执行

原文用配图 `07-01.webp` 展示了传统 MCP client 的消息循环：MCP client 向 MCP server 发起 `tools/list`，把 `Tool 1 def`、`Tool 2 def` 全部塞进 `Context window`；模型发起 `Call tool 1`，client 调用 `tools/call (tool 1)`，把 `Call tool 1 result` 原样追加回 `Context window` 再发给模型。所有工具定义和中间载荷都以模型上下文为唯一总线。

改为代码执行架构后，控制流与数据流被拆开：模型面对的是文件系统与代码运行时，MCP server 被抽象成带类型声明的代码模块（如 `./servers/<server>/<tool>.ts`），真实载荷留在执行环境与 MCP client 之间。

```mermaid
flowchart LR
    subgraph Traditional["传统 MCP 直调模式 (07-01.webp)"]
        direction LR
        M1["Model (模型)"] <-->|"全量 Tool defs + 完整中间结果往返"| C1["MCP Client (Context Window 为总线)"]
        C1 <-->|"tools/list 与 tools/call"| S1["MCP Servers (数十个服务/百千工具)"]
    end

    subgraph CodeExec["Code Execution with MCP 模式"]
        direction LR
        M2["Model (模型)"] -->|"1. 列目录 / 按需读 .ts<br/>2. 生成编排代码"| E["Code Execution Sandbox (代码执行环境)"]
        E -->|"仅回传 console.log / 摘要结果"| M2
        E -->|"import ./servers/...<br/>callMCPTool()"| C2["MCP Client Bridge (鉴权 + 可选 PII Token 化)"]
        C2 <-->|"真实数据直通 (可不经模型上下文)"| S2["MCP Servers (Google Drive / Salesforce / Slack)"]
        E <-->|"读写中间产物与复用函数"| FS["Workspace & Skills 文件系统"]
    end
```

### 2.2 原文五项核心机制逐节拆解

#### 机制 1：将 MCP 映射为代码 API 文件树（Code APIs as File Tree）
原文给出的参考实现采用 TypeScript，按 server 组织目录结构：

```text
servers/
├── google-drive/
│   ├── getDocument.ts
│   ├── ... (other tools)
│   └── index.ts
├── salesforce/
│   ├── updateRecord.ts
│   ├── ... (other tools)
│   └── index.ts
└── ... (other servers)
```

每个工具对应一个强类型封装文件，内部统一调用宿主提供的 `callMCPTool`：

```ts
// ./servers/google-drive/getDocument.ts
import { callMCPTool } from "../../../client.js";

interface GetDocumentInput {
  documentId: string;
}

interface GetDocumentResponse {
  content: string;
}

/* Read a document from Google Drive */
export async function getDocument(input: GetDocumentInput): Promise<GetDocumentResponse> {
  return callMCPTool<GetDocumentResponse>('google_drive__get_document', input);
}
```

对于「把 Google Drive 会议逐字稿同步到 Salesforce」任务，模型只需编写数行脚本：调用 `gdrive.getDocument({ documentId: 'abc123' })` 把 `content` 存进局部变量 `transcript`，再直接传入 `salesforce.updateRecord({ objectType: 'SalesMeeting', recordId: '00Q5f000001abcXYZ', data: { Notes: transcript } })`。**原文关键数据点**：通过先列出 `./servers/` 目录、仅读取 `getDocument.ts` 和 `updateRecord.ts` 这类当前任务必需的工具定义文件，示例中的 Token 消耗从 **150,000 tokens 降至 2,000 tokens，节省 98.7%**。

原文同时引用了 Cloudflare 的同类研究 [Code Mode](https://blog.cloudflare.com/code-mode/)，指出双方核心洞察一致：LLM 擅长写代码，应利用这一优势让 Agent 更高效地与 MCP server 交互。

#### 机制 2：渐进式披露（Progressive Disclosure）——两条发现路径
原文给出两种按需加载工具定义的方式：
- **文件系统导航**：利用模型天然擅长浏览目录与读取代码文件的能力，先 `ls ./servers/` 看到服务名，再按需读取具体 `.ts` 文件理解接口与类型签名。
- **`search_tools` 工具 + 详细度参数**：也可在服务端增加 `search_tools` 工具，按关键词（如 `"salesforce"`）检索相关工具；并在参数中提供 **detail level（详细程度）** 选项（例如：仅名称、名称+描述、或含完整 Schema 的定义），进一步按需控制上下文开销。

#### 机制 3：上下文高效的工具结果与控制流（Filtering & Control Flow）
- **环境内数据过滤、聚合与联表**：面对 10,000 行电子表格（`gdrive.getSheet({ sheetId: 'abc123' })`），传统直调会把全部 10,000 行塞进上下文让模型人肉过滤；代码执行模式下，模型在环境内执行 `.filter(row => row["Status"] === 'pending')`，仅用 `console.log` 打印匹配总数（`pendingOrders.length`）和前 5 行样本（`pendingOrders.slice(0, 5)`）。同一模式适用于聚合、跨源 join 与字段提取。
- **循环、条件与错误处理留在运行时**：以等待 Slack 部署通知为例，代码可直接写 `while (!found)` 轮询 `slack.getChannelHistory({ channel: 'C123456' })` 检查 `'deployment complete'`，未命中则 `await new Promise(r => setTimeout(r, 5000))`，避免在 Agent 循环里反复交替发起工具调用与 `sleep` 命令。
- **节省 TTFT（Time to First Token）延迟**：把条件分支树写成代码由执行环境直接求值，不必让模型为每个 `if` 分支多等一次推理的首字响应。

#### 机制 4：隐私保护型操作（Privacy-Preserving Operations）与 PII Token 化
这是原文除效率之外的重要安全收益，分两层递进：
1. **默认数据不入上下文**：中间结果默认停留在代码执行环境中，模型只看到代码显式 `console.log` 或返回的内容；不需要让模型看到的数据可以顺着工作流流转而不触及上下文。
2. **MCP Client 自动 PII Token 化与还原（Tokenization / Untokenization）**：面向更敏感场景（如把电子表格中的客户联系方式导入 Salesforce `Lead`），数据经由 MCP client 拦截并在进入模型/日志前自动替换为占位符：
   - 真实数据：`{ email: '...', phone: '...', name: '...' }`
   - 模型可见日志：`{ salesforceId: '00Q...', email: '[EMAIL_1]', phone: '[PHONE_1]', name: '[NAME_1]' }`
   - 当代码随后将 `row.email`、`row.phone`、`row.name` 传入 `salesforce.updateRecord` 时，**MCP client 通过内部映射表（lookup）自动反 Token 化（untokenize）还原真实值**。
   - **安全延伸**：真实邮箱、电话、姓名从 Google Sheets 流向 Salesforce，但全程从未穿过模型上下文，防止模型意外打印或处理敏感数据；同时可在此拦截层实施**确定性安全规则（deterministic security rules）**，严格控制某类数据允许从哪里流向哪里。

```mermaid
sequenceDiagram
    participant M as Model (模型)
    participant E as Sandbox (执行环境)
    participant C as MCP Client (Token 化代理)
    participant G as Google Sheets MCP
    participant SF as Salesforce MCP

    M->>E: 提交批量导入脚本 (循环 updateRecord)
    E->>C: gdrive.getSheet({ sheetId: "abc123" })
    C->>G: 读取真实表格行
    G-->>C: 真实邮箱 / 电话 / 姓名
    Note over C: 写入本地映射表并替换为<br/>[EMAIL_1], [PHONE_1], [NAME_1]
    C-->>E: 返回已 Token 化的 sheet.rows
    Note over E: 若执行 console.log(sheet.rows)<br/>模型也仅能看到占位符
    loop 对每行 Lead
        E->>C: salesforce.updateRecord(data: {Email: "[EMAIL_1]", ...})
        Note over C: 校验数据流规则并 lookup<br/>还原真实 PII
        C->>SF: 写入真实客户联系方式
        SF-->>C: 更新回执
        C-->>E: 返回成功状态
    end
    E-->>M: console.log("Updated N leads")
```

#### 机制 5：状态持久化、函数复用与 Skills 衔接
具备文件系统访问权后，代码执行还支撑两类长期状态机制：
- **跨操作断点续作**：将查询结果写入 `./workspace/leads.csv`（如 `SELECT Id, Email FROM Lead LIMIT 1000`），后续执行步骤通过 `fs.readFile('./workspace/leads.csv', 'utf-8')` 接续进度。
- **自沉淀可复用函数与 Skills**：Agent 可把已经验证跑通的工作代码保存为模块，例如 `./skills/save-sheet-as-csv.ts` 中的 `export async function saveSheetAsCsv(sheetId: string)`，后续任何执行直接 `import { saveSheetAsCsv } from './skills/save-sheet-as-csv'` 调用。原文明确将此与 [Agent Skills](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview) 概念衔接：给这些保存下来的函数补上 `SKILL.md`，就构成结构化的「指令 + 脚本 + 资源」文件夹，让 Agent 随时间逐步累积更高层的工具箱（scaffolding）。

#### 成本与边界警示（原文倒数第二段）
原文刻意在结尾前给出平衡提示：代码执行**并非免费午餐**。运行 Agent 生成的代码需要安全执行环境、合适的 [沙盒隔离](https://www.anthropic.com/engineering/claude-code-sandboxing)、资源限制与监控；这些基础设施要求带来了直接工具调用所没有的运维开销与安全考量，必须在「省 Token / 降延迟 / 更好组合」与「实现与运维成本」之间权衡。

---

## 3. 实验、数据、图表与外部资源台账

### 3.1 关键实验与量化指标表

> **说明**：`Anth-07` 是一篇**架构模式说明与工程示意博客**，原文**没有**报告标准化基准测试、对照组消融实验、模型版本号或样本量统计，表中所有数字均为原文给出的典型场景估算或示例对比。

| 实验/案例 | 任务与分母口径 | 对照基线 | 实测结果 | 原文定位 | 边界与不可外推提示 |
|---|---|---|---|---|---|
| 大规模工具定义开销（场景估算） | 连接数千个 MCP 工具（未指定精确工具数、平均 Schema 长度及 Tokenizer） | 全部工具定义启动期直载入上下文 | 在读取用户请求前需处理「数百甚至数千工具 → 数十万 Token（hundreds of thousands of tokens）」 | `## Excessive token consumption...` §1 | 定性量级描述，无实测表或特定 server 组合清单 |
| 2 小时销售会议逐字稿同步（场景估算） | `gdrive.getDocument` 读取逐字稿后传给 `salesforce.updateRecord`，全文穿过模型两次 | 传统 MCP 直调 | 仅逐字稿双程即额外消耗约 **50,000 tokens**；更大文档可能超窗失败 | `### 2. Intermediate tool results...` | 估算示例，取决于会议时长、语速与语言分词率 |
| 文件树按需加载工具定义（核心示例） | Agent 列出 `./servers/` 并仅读取当前任务需要的工具 `.ts` 文件（未披露总 server/工具数、是否含 `ls` 开销及具体模型） | 启动期全量加载所有工具定义 | **150,000 tokens → 2,000 tokens（节省 98.7% 时间与成本）** | `## Code execution with MCP improves context efficiency` | **关键口径辨析**：原文紧接在描述 `./servers/` 按需加载 `.ts` 定义之后给出该数字，并未说明它包含 50,000 token 逐字稿或 10,000 行表格的运行结果；**不可**直接等同于端到端总账单节省 98.7%，也不可直接外推为跨任务平均值 |
| 10,000 行表格筛选（说明性案例） | 从 10,000 行 Google Sheet 筛出 `Status === 'pending'` 订单 | `gdrive.getSheet` 全量 10,000 行进上下文 | 环境内 `.filter` 后仅 `console.log` 数量 + **前 5 行**（`slice(0, 5)`） | `### Context efficient tool results` | 演示「上下文可见行数」对比（10,000 行 vs 5 行），未换算 Token 或核验当匹配行超过 5 行时是否遗漏业务决策信息 |
| Slack 部署通知轮询（说明性案例） | 每 5 秒轮询 `C123456` 频道直到出现 `'deployment complete'` | Agent 循环交替调 MCP 工具与 `sleep` | 单段 `while (!found)` 脚本在环境内完成轮询 | `#### More powerful and context-efficient control flow` | 无延迟或 Token 实测数据；示例代码缺少超时/最大重试次数 |
| 客户联系方式批量导入 Salesforce（说明性案例） | 从 Google Sheet 循环写入 `Lead` 记录的 `Email`、`Phone`、`Name` | 明文数据经模型流转 | MCP client 自动替换为 `[EMAIL_1]` / `[PHONE_1]` / `[NAME_1]` 并在出站时还原，模型可见明文 PII 为 **0 条** | `### Privacy-preserving operations` | 属架构设计示例，未实测正则/字段识别的漏标率或误标率 |

### 3.2 原文图表与本地资产索引

| 资产文件 | 原文位置与 Alt/图注 | 内容描述与回答的问题 |
|---|---|---|
| [07-00.webp](../../../raw/anthropic/assets/07-00.webp) | 文首头图（`Code execution with MCP: Building more efficient agents`） | 橄榄绿背景上五条横向错落、长度不一且带网格线的彩色长条（粉、红、蓝、橙、深绿），属抽象装饰性主视觉（隐喻不同规模的 Token 块或工具调用序列），**不承载**具体实测数据 |
| [07-01.webp](../../../raw/anthropic/assets/07-01.webp) | `### 2. Intermediate tool results...` 末尾（图注：MCP client 将工具定义加载进上下文，并编排每步工具调用与结果穿过模型的消息循环） | 三栏结构框图：`Model`（左）↔ `MCP client`（中，内含 `Context window`：`System prompt`、`Tool 1 def`、`Tool 2 def`、`User msg 1`、`Assistant msg 1`、`Call tool 1`、`Call tool 1 result`、`Assistant msg 2`、`User msg 2`）↔ `MCP server`（右，展示 `tools/list`、`tools/list result`、`tools/call (tool 1)`、`tools/call result`）。**回答的问题**：直观解释为什么传统 MCP 模式下「工具定义」和「每次调用结果」会不断累积并重复往返于模型与客户端之间 |

> 注：原文未为新的「Code Execution with MCP」目标架构单独配图（仅在文字和代码块中描述），第 2.1 节的 Mermaid 流程图与第 2.2 节的时序图依据原文文字与代码补绘。

### 3.3 重要外部链接与延伸资源

| 资源名称 | URL | 原文出现位置与作用 |
|---|---|---|
| Model Context Protocol 官网 | https://modelcontextprotocol.io/ | 开篇定义 MCP 为连接 Agent 与外部系统的开放标准 |
| MCP Servers 社区仓库 | https://github.com/modelcontextprotocol/servers | 佐证社区已构建数千个 MCP server |
| MCP SDK 文档 | https://modelcontextprotocol.io/docs/sdk | 佐证主流编程语言均已提供 MCP SDK |
| Cloudflare《Code Mode》 | https://blog.cloudflare.com/code-mode/ | 交叉印证将 MCP 暴露为代码 API（Code Mode）的同类发现 |
| Agent Skills 概览文档 | https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview | 说明保存的可复用函数加上 `SKILL.md` 如何衔接结构化 Skills |
| Claude Code Sandboxing 工程文 | https://www.anthropic.com/engineering/claude-code-sandboxing | 在风险权衡段指向安全代码执行的沙盒方案参考 |
| MCP 社区交流入口 | https://modelcontextprotocol.io/community/communication | 结尾号召实践者分享反馈 |

---

## 4. 产品与 UX 视角提炼

1. **让用户看见「数据去哪了」，而不是只看见「模型回答了什么」**：当工具数据在沙盒内直通（如 Google Sheet → Salesforce）且不进模型上下文时，传统对话气泡里不再有每一步工具调用的展开详情。产品界面需要把「本次哪些字段被脱敏/Token 化、哪些系统之间直传了真实值、共写入多少条记录」呈现为可核查的摘要回执，而不是只吐出一句 `Updated 500 leads`。
2. **明确区分「零明文接触」与「确定性流转边界」**：原文的 PII Token 化模式给企业级 Agent 提供了一个很有说服力的信任承诺——敏感字段（邮箱、电话、姓名）不穿过模型。但在 UX 上，不能把「模型没看到」夸大为「数据没有外发」：数据依然真实写入了目标系统（如 Salesforce），因此授权确认界面仍需讲清源系统、目标系统与写入范围。
3. **「只看前 5 行」的截断体验需要防误导**：模型打印 `pendingOrders.slice(0, 5)` 很省 Token，但面向业务人员展示结论时，产品需要标出**全量计数 vs 抽样展示**的差异（例如「共筛选出 142 笔待处理订单，以下仅展示前 5 笔样本」），避免用户把抽样视图误认为全集。
4. **把沉淀的函数变成用户可审计的团队资产**：当 Agent 把脚本存进 `./skills/` 并配上 `SKILL.md` 时，产品侧应提供可见的「已保存能力」列表、来源任务、维护者与版本状态，而不是让 Agent 悄悄在隐藏目录里堆满无人知晓的脚本。
5. **沙盒执行带来的等待感变化**：原文指出循环与条件判断留在执行环境能减少多次 LLM 往返与 TTFT 延迟。对应到 UX 上，轮询（如等待部署通知）期间前端应显示「执行中（正在等待外部事件）」与可取消按钮，而不是反复闪烁多个模型「思考中」步骤。

---

## 5. 工程与生产落地提炼

1. **Code API 生成层必须保持契约一致**：虽然原文示例本身在多段伪代码里混用了三种 `getSheet` / `getDocument` 返回形态（见第 6 节），生产实现中应直接从 MCP `tools/list` 的 JSON Schema 自动生成强类型客户端文件（TypeScript/Python stub），并明确 `index.ts` 导出规则、工具命名映射（如 `google_drive__get_document` → `./servers/google-drive/getDocument.ts`）与单文件注释密度。
2. **渐进发现可组合使用**：目录规模不大时，模型 `ls` + 读文件足够直观；工具数量上千或目录嵌套深时，可叠加原文提到的 `search_tools` 工具并实现 `detail_level`（仅名称 / 名称+描述 / 完整 Schema）分级返回，同时避免一次性把几千个工具目录全 `ls` 进上下文。
3. **为所有沙盒脚本注入防御性运行时护栏**：
   - **禁止裸无限轮询**：原文 `while (!found)` 的 Slack 轮询示例没有超时上限、最大重试次数或退避策略，生产沙盒必须加挂执行超时、调用配额（rate limit / max MCP calls）与可取消信号。
   - **转义与序列化健壮性**：原文将 `leads` 拼接为 CSV 时直接使用了 `` `${l.Id},${l.Email}` `` 和 `row.join(',')`，遇到含逗号、引号或换行的单元格即会错列。生成的标准库辅助或 Skills 应使用成熟 CSV 库而非手写字符串拼接。
   - **局部容错与状态区分**：批处理循环写入外部系统（如逐条 `salesforce.updateRecord`）若中途失败，必须输出成功/失败明细、失败记录 ID 与幂等恢复游标，不能只靠最后一行 `console.log("Updated ...")`。
4. **PII Token 化不能只靠「打印日志前正则替换」**：要真正实现原文所说的「MCP client 自动 Token 化 + 反 Token 化 + 确定性数据流规则」，需要明确三件事：
   - **识别边界**：哪些字段走结构化 Schema 标注（如 `email`、`phone`、`name`），哪些自由文本字段（如会议逐字稿正文、备注）可能内嵌敏感信息而漏标；
   - **映射表生命周期与作用域**：Token 映射（如 `[EMAIL_1]` → 真实邮箱）必须按会话/任务隔离、加密驻留于 client 侧而非模型可见文件系统，并支持失效清理；
   - **防止侧信道泄露**：如果模型生成的代码对字符串做切片、逐字符打印、哈希或条件判断（如 `if (row.email.endsWith('@competitor.com')) console.log(...)`），未受控的代码仍可能通过输出推断敏感信息——必须依赖确定性数据流规则（taint/allowlist）限制「源→汇」路径，而不是假设 Token 化就万无一失。
5. **观测与可审计性改造**：传统直调模式下，每条 MCP 请求都有清晰的 Trace 节点和模型理由。切到代码执行后，一次工具调用可能变成内部循环 1,000 次 `callMCPTool`。生产端必须在 `MCP Client Bridge` 侧保留独立的结构化审计日志（脚本源码哈希、实际触发的每次底层工具名、目标资源、调用次数、耗时与截断/拒绝原因），并且**确保审计日志本身同样脱敏**，不把真实 PII 写回开发者控制台或模型错误堆栈。
6. **把运维成本纳入架构选型**：对只有少量高频工具、单轮载荷很小、无需批量循环的轻任务，直接工具调用反而更简单、安全面更小、易调试。只有当「工具定义膨胀」或「海量中间载荷/多步循环」成为瓶颈时，才值得承担沙盒隔离、资源限额与执行监控的复杂度。

---

## 6. 原文局限、隐含前提与未决问题

1. **核心量化指标缺乏基准口径与消融实验**：全文唯一的具体百分比指标「`150,000 tokens → 2,000 tokens`（节省 98.7%）」未公布测试用了多少个 MCP server、多少个工具、哪款模型与 Tokenizer、是否计入了模型探索文件系统（`ls` / 读目录 / 读 `.ts` 文件）和生成代码本身的输出 Token，也未区分「单轮首调定义省下的 Token」与「含数据读写后的端到端总 Token」。
2. **示例代码存在内部 Schema 不一致与生产简化**：
   - `gdrive.getDocument` 在 §1 工具定义里含可选 `fields` 参数并返回 `title, body content, metadata, permissions, etc.`，但在 §2 TypeScript 接口里仅保留 `documentId: string` 和 `content: string`；
   - `gdrive.getSheet` 在三处示例里先后被当作数组（`allRows.filter(...)`）、带 `.rows` 的对象（`sheet.rows`）和二维数组（`row.join(',')`）使用；
   - Slack 轮询 `while (!found)` 缺少超时与退避；CSV 写入缺少字段转义。
3. **隐含假设：所有模型都可靠地擅长导航文件系统与一次写对异步编排代码**：原文默认模型能稳定地 `ls`、选对文件、写对 `async/await` 与 `Promise` 并控制 `console.log` 输出量。对较小模型、不熟悉 TypeScript 的模型，或者工具目录本身命名混乱的场景，代码语法错误、重试成本与调试轮数可能会吃掉一部分节省。
4. **未讨论 Token 化在自由文本与代码侧信道下的失效边界**：结构化列（`Email`、`Phone`、`Name`）容易拦截，但面对 2 小时会议逐字稿里的口述手机号/姓名、或代码主动对已 Token 化字段做字符串操作与报错回显时，自动 Token 化如何保持「既不泄露也不破坏语义」并未展开。
5. **未讨论自沉淀函数的测试、权限与漂移治理**：让 Agent 把跑通的代码存进 `./skills/` 供后续执行直接 `import`，但没有说明：如何防止带硬编码 ID/临时假设或未审漏洞的脚本被复用？上游 MCP 工具 Schema 变更后如何检测 `./skills/` 里旧代码失效？执行被沉淀脚本时使用谁的权限？
6. **未量化沙盒冷启动与跨调用延迟**：原文强调减少模型往返和 TTFT，但没有对比拉起容器/沙盒的启动耗时、以及在「只需调用 1–2 个工具」的简单任务上代码生成本身的额外耗时与 Token 成本。
7. **未涉及与 Prompt Caching 的关系**：当模型每轮都在上下文里按需读取不同 `.ts` 文件或向执行环境注入代码输出时，前缀缓存命中率如何变化，原文没有讨论。

---

## 7. 对照现有「一全两精」的覆盖度核查

### 7.1 现有三书已覆盖要点

- **`01-全景全书`**（[4.2 节](../../../docs/01-全景全书.md#sec-4-2)、[4.4 节](../../../docs/01-全景全书.md#sec-4-4)、[10.1/10.2](../../../docs/01-全景全书.md#sec-10-1)）：
  - 准确概括了「不直连 JSON Schema、改为生成强类型 SDK 文件树（`./servers/google-drive/getDocument.ts` 等）」以及「文件系统即渐进发现目录」；
  - 覆盖了控制流与海量数据留在沙盒内、隐私保护型 PII Token 化（`[EMAIL_1]` 与目标系统还原）、文件系统状态持久与 `SKILL.md` 沉淀四项核心价值；
  - 在 4.4 节结合 Anth-05/06/07 提出研究项目采集中「三层结果裁剪」思路。
- **`03-工程精要`**（[3.2 节](../../../docs/03-工程精要.md#sec-3-2)）：
  - 将 Anth-07 放进「多步筛选与计算」成本诊断象限，并给出了很有工程价值的售后迁移示例（沙盒内算物流扫描缺口、保持逐条鉴权/读取上限/局部容错、防敏感明细进 stdout/异常日志，以及四类语义一致性边界样本测试）。
- **`02-产品精要`**（[≈6.3 节](../../../docs/02-产品精要.md#sec-6-3)）：
  - 虽在总索引中标为 `≈6.3 数据去向`，正文 6.3 节讲到了「附件去向：原图本机处理、脱敏附件发给所选群」以及数据可能早于最终发送按钮离开设备的产品判断原则。

### 7.2 遗漏、写浅或口径待补强点（供 Phase 3 审计）

1. **`01-全景全书` · `4.2`（[L457](../../../docs/01-全景全书.md#L457)）——关键数字口径错位（高优先级勘误）**
   - **现状**：「当需要从 Google Drive 拉取 2 小时会议逐字稿并同步到 Salesforce，或从 10,000 行表格筛选 5 条待处理订单时，代码直接在沙盒内存完成读写、过滤与循环，不把中间文本反复吐给 LLM。Anthropic 示例显示，同一任务的上下文消耗从 **150,000 Token 暴降至 2,000 Token（降幅 98.7%）**。」
   - **原文核实**：`150,000 → 2,000 tokens (-98.7%)` 出自原文第 153 行，紧接在「通过浏览 `./servers/` 并只读取当前任务所需的 `.ts` 定义文件」之后，测的是**工具定义按需加载**，而非「2 小时会议逐字稿」或「10,000 行表格筛选」本身（逐字稿在原文第 91 行单独估算为双程额外 50,000 tokens）。同时 `10.1`（L1054）仅简写为「MCP 代码执行示例 Token 150,000 → 2,000（-98.7%）」，缺乏口径说明。
   - **建议**：明确区分三个原文数字各自的对象——数千工具定义（数十万 Token，估算）、2 小时逐字稿双程（约 50,000 Token，估算）、按需读 `.ts` 定义示例（150,000 → 2,000，-98.7%，未披露工具总数与实验细节），并加注「属博客示例，非受控基准」。

2. **`01-全景全书` · `4.2`（[L454–L461](../../../docs/01-全景全书.md#L454-L461)）——漏掉五项原文明确阐述的机制与权衡**
   - 漏掉 **`search_tools` + `detail_level`（仅名称 / 名称+描述 / 完整 Schema）** 作为文件树之外的替代渐进发现方案；
   - 漏掉 **条件分支树降低 TTFT 延迟**（环境直接求值 `if`，不必等模型首字）与轮询循环例子（Slack `while`）；
   - 漏掉原文对**「跨工具复制大文档易出错」**这一非成本痛点的说明；
   - 漏掉 PII Token 化之外的**「确定性安全规则（限制数据从哪里流向哪里）」**；
   - 漏掉原文结尾明确提示的**反面权衡**（沙盒、资源限制、监控等基础设施与运维开销 vs 直接工具调用）以及 Cloudflare《Code Mode》横向互证。

3. **`02-产品精要` · `6.3`（[L289–L312](../../../docs/02-产品精要.md#L289-L312)）——完全未显式引述 Anth-07 机制**
   - **现状**：索引把 `Anth-07` 映射到 `≈6.3`，但 6.3 节正文并未提及「MCP 执行桥接 / 沙盒」或「PII Token 化（模型只见 `[EMAIL_1]`、目标端还原真实值）」。
   - **建议**：在 6.3 节「附件去向」或新增一小段「让模型看不见敏感字段的产品契约」中，补上 Anth-07 的两层隐私表达——既要向用户说清「模型上下文未接触明文邮箱/手机号」，又要说清「真实值仍经确定性规则流向目标系统」，并提醒「只展示前 5 行抽样」时必须在 UI 显式标注全量计数以免误读。

4. **`03-工程精要` · `3.2`（[L209](../../../docs/03-工程精要.md#L209)）——数字口径略混，且可补充 Token 化侧信道与轮询防失控清单**
   - **现状**：L209 在讲「对于多步筛选与计算」时写「Anth-07 展示了将 MCP 工具映射为按需读取的代码接口，在示例中把 150,000 Token 压到 2,000」，容易让读者把 150,000 → 2,000 误读为「批处理过滤」的实测收益。
   - **建议**：明确标注该数字在原文中对应「按需读取工具定义文件」，并将「禁止无超时 `while` 轮询」「结构化映射表隔离与防侧信道」「审计日志保留底层 `callMCPTool` 明细且脱敏」纳入 3.2 节的沙盒落地检查项。

---

## 8. 互动学习素材雏形

### 反例场景：省了 98% Token，却把客户邮件静默写错还漏掉失败行
某 SaaS 团队照搬 Anth-07 把 200 个 MCP 工具转成 `./servers/` 文件树，并让 Agent 写脚本「从 Google Sheet 读取 500 位客户联系方式批量更新 Salesforce `Lead`」。上线第一周就踩中三个坑：
1. 模型为了方便排查，写了一段 `while (!done)` 轮询外部导出状态且未加最大重试次数，导出任务挂起后沙盒死循环烧光配额；
2. 某一行 `Name` 含英文逗号，脚本用手写 `row.join(',')` 落盘断点 CSV 后列错位，把电话号码写进了 `Email` 字段；
3. 第 312 行触发限流报错，脚本未做局部容错，直接抛出异常退出，却由于先前打印过 `sheet.rows` 的调试片段，把部分未被正则覆盖的自由文本备注原样泄进了错误堆栈日志。

这个反例说明：**把逻辑放进代码沙盒只是把风险从「上下文窗口膨胀」转移到了「运行时工程与数据流治理」**；没有超时配额、Schema 校验、幂等断点与严格脱敏的桥接层，省下来的 Token 反而会换来更隐蔽的批量事故。

### 证据判断题
**题目**：以下关于 `Anth-07` 中「150,000 tokens → 2,000 tokens（节省 98.7%）」的说法，哪一项最忠实于原文？

- A. 这是 Anthropic 在 500 条企业真实工单上的端到端基准均值，同时包含了工具定义与中间数据过滤的综合节省。
- B. 该数字出现在原文描述「通过探索 `./servers/` 文件树并仅读取任务所需 `.ts` 工具定义文件」的段落末尾，原文并未披露总工具数、模型版本、是否计入探索/生成开销或端到端平均表现。
- C. 这是将 2 小时销售会议逐字稿从 Google Drive 同步到 Salesforce 的实测结果（此前该任务消耗 150,000 tokens）。
- D. 该数字同时证明，采用 Code Execution with MCP 后，沙盒基础设施和运维成本总低于直接工具调用。

**答案与解析**：**B**。
- A 错：原文没有端到端企业工单基准，也不存在「500 条工单」样本。
- C 错：原文估算 2 小时销售会议逐字稿双程经过模型额外消耗约 **50,000 tokens**，而非 150,000 tokens。
- D 错：原文倒数第二段明确提醒，代码执行引入沙盒、资源限制和监控开销，必须权衡利弊。

### 可动手小练习（约 15 分钟）
把你手头一个至少有 10 个只读工具的 MCP 服务（或本地 Mock 工具集）做一次对照实验：
1. 生成两套入口：A 为传统 JSON Schema 全量直连；B 为 `./servers/<name>/<tool>.ts` 文件树 + 一个模拟的 `callMCPTool` 桩函数（记录每次调用的工具名、参数大小与返回大小）。
2. 设计同一条任务：「找出 1,000 条记录中 `status === 'pending'` 的数量及最近 3 条摘要」。
3. 分别记录并对比：首轮输入 Token、探索工具产生的额外轮次、中间载荷进入模型上下文的字节数、总往返次数与总耗时。
4. 在 `callMCPTool` 桩函数里加上「最大调用次数 = 20、超时 = 10s、敏感字段 `email` 自动替换为 `[EMAIL_i]` 并记录审计日志」，验证模型输出里是否出现任何真实邮箱。

---

## 9. 2026-12 终局回望校准

### 9.1 站在 2026 年底：跨代依然成立的不变量（Still Holds）

站在 2026 年底回看，发布于 `E2` 工业化初期的 `Anth-07` 是「**把工具发现与中间数据从模型上下文剥离**」的奠基文献，以下三条判断跨四代、跨四厂持续成立：

1. **按需发现优于全量注入（对应跨厂不变量 I2）**：把数百上千个 MCP 工具定义一次性塞进首轮上下文会触发二次方历史计费与 `Context Rot`。[MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) 在 2026 年 12 月用配对实验确认：延迟加载使输入 Token `-46.4%`、加权成本 `τ` `-43.8%`（`G_tok = 1.87`，通过预设 `ε = -5 pt` 非劣效门禁），工具目录占窗与 `Anth-07` 的 `./servers/*.ts` / `search_tools` 路线在机制上完全同构。
2. **控制流与海量中间载荷必须留在执行环境**：让大文件、万行表和轮询循环不穿过模型窗口，同时降低复制错误与上下文膨胀。这一原则已被 Anthropic 平台原语 [Anth-06](../anthropic/Anth-06-advanced-tool-use.md)（PTC）、OpenAI `OAI-03`/`04`（Shell + 容器）和 `MiniMax-01`（`run_code` + Playwright `run_script`）共同继承，成为长程数据任务的标准形态。
3. **「模型不可见明文、真实值走确定性桥接」的隐私分层契约**：`Anth-07` 提出的 PII Token 化（如 `[EMAIL_1]`）与源→汇确定性数据流规则，提前一年勾勒出 2026 年全行业 `Vault + Session-scoped Proxy`（[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)、`OAI-12`）的核心思路——只靠 Prompt 要求模型「别泄露敏感字段」不可靠，必须由宿主桥接层强制隔离。

### 9.2 已被修正、收窄或需重测的前提假设（Revised / Context-Dependent）

`Anth-07` 属于典型的 `T1` 早期奠基稿：方向完全正确，但多处结论、口径与默认前提已被 2025.11–2026.12 的实证和生产复盘显著收窄。

| 原文命题或做法 | 当年/特定成立前提 | 2026-12 校准判断 | 关键对照篇目 |
|---|---|---|---|
| **「`150,000 → 2,000` Token（-98.7%）」代表整体收益** | 博客教学示例，未披露工具总数、模型、探索开销及端到端总账单 | **口径收窄（严禁混用）**：该数字仅测 `./servers/*.ts` **定义按需加载**，不是逐字稿（估算 ~50K）或万行表批处理的端到端降幅。实测延迟加载同时伴随请求 `+26%`、首调推迟 `+1` 轮、工具错误翻倍（`0.13→0.26`）。 | [Anth-06](../anthropic/Anth-06-advanced-tool-use.md) · [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| **代码执行（PTC/Code Mode）普遍更快更省** | 默认强模型一次写对异步 TS、任务确有多步批量过滤且容器已热启动 | **边界反转**：**省 Token 不等于省墙钟或更稳**。`MiniMax-01`（M4）在 GDPval 上 Token `-44%` 但得分 `81.9→80.2`、超时零分从 2 翻倍到 4；Zulip Mobile 请求减半但耗时反升 `17.6→19.5 min`。[DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) 中 `DSH PTC`（`67.6 / 85.8`）亦低于同检查点 `DSH Minimal`（`72.6 / 90.6`），不过多变量混杂不可单归因于工具表。 | [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) · [DS-17](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) |
| **让 Agent 自建 `./skills/*.ts` 即可无痛复用** | 假设跑通脚本安全、上游 Schema 不漂移且少量 Skill 不挤占前缀 | **治理收紧**：未调用轮次仍收持有税 `α_c h_c N_P`，需越过渐近盈亏线 `r_c^* = α_c h_c / Δ̄_c`；必须配路由正负例测试、脚本供应链审计及 `/skill-doctor` 清死重。 | [Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) · [OAI-09](../openai/OAI-09-eval-skills.md) · [MiniMax-01](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) |
| **文末简提「需要沙盒、资源限制与监控」** | 以单机可信 MCP、无恶意自由文本和静态白名单为背景 | **严重低估**：2026 年生产漏洞证明「白名单即能力授权」、信任弹窗前零执行、OS 双界隔离与资源 `floor/ceiling` 噪声隔离均是硬前置。 | [Anth-13](../anthropic/Anth-13-claude-code-sandboxing.md) · [Anth-15](../anthropic/Anth-15-how-we-contain-claude.md) · [Anth-17](../anthropic/Anth-17-infrastructure-noise.md) |

### 9.3 跨厂商同题对读矩阵（Cross-Vendor Counterparts）

完整厂内脉络参见 [Anthropic 体系纵深报告](../../vendors/01-Anthropic-体系纵深与代际演进.md)（§3.2 已专门设立 `Anth-06` vs `Anth-07` 双路径对照表）。跨厂同题对读如下：

| 对读篇目（精确相对链接） | 厂商与日期 | 共识 / 分歧 / 反例关系 | 实战取舍提示 |
|---|---|---|---|
| [Anth-06 高级工具调用](../anthropic/Anth-06-advanced-tool-use.md) | Anthropic · 2025-11-24 | **同厂互补与边界分化**：同解 MCP 膨胀；`Anth-06` 走平台 API 原语（`defer_loading` / PTC / `input_examples`，明确保护顶部前缀缓存），`Anth-07` 走执行环境文件树与 PII Token 化。 | 托管 API 且重缓存命中优先 `Anth-06`；需自定义桥接审计、脱敏拦截和本地断点文件优先 `Anth-07` 思路。 |
| [MiniMax-01 Harness 效率](../supplements/MiniMax-01-minimax-code-harness-efficiency.md) | MiniMax · 2026-12-08 | **最硬量化校准 + 反例**：以配对实验与预设 `ε` 验证 Tool Search 跨代留存（`G_tok=1.87`），同时给出 PTC 墙钟上升（`17.6→19.5 min`）与超时零分翻倍反例，并发现「单步浏览器工具套壳 `run_code` 无效」。 | 扩展工具 `>64` 或 Schema `>min(27.5k, 15% window)` 再开延迟加载；PTC 须预设超时/质量双门禁，切勿仅盯 Token 绿字。 |
| [DS-17 DeepSeek-V4.1-Flash](../deepseek/DS-17-paper-deepseek-v4.1-flash.md) | DeepSeek · 2026-09-17 | **极简反题与混杂提醒**：附录 B.1 中单 `bash` 的 `DSH Minimal` 得分高于 `DSH Standard` 与 `DSH PTC`（`run_code`+24 TS 工具），但同时变动了提示词与协议。 | 若目标模型强于原生 Shell 且任务为仓库编码，别盲目叠一层 TS 工具包装；跨脚手架对比须锁 Schema 快照。 |
| [OAI-03 Shell/Skills/压缩](../openai/OAI-03-skills-shell-compaction.md) | OpenAI · 2026-02-11 | **跨厂共识（执行环境同构）**：不强迫工具全走自定义桥接，而是统一落进 `Shell + Skills` 容器目录，叠加网络域白名单与凭据 sidecar 隔离。 | 与 `Anth-07` 同样靠文件系统按需发现；选型时把 `domain_secrets` 式凭据外置当作标配，而非可选加分项。 |
| [DS-03 DSH 插件社区](../deepseek/DS-03-dsh-plugin-community.md) | DeepSeek · 2026-11-05 | **扩展形态分化**：从「模型自沉淀 `.ts` 脚本」走向带状态/可卸载的 Cordis 插件生态，把工具、UI 与权限生命周期交回宿主框架统一管理。 | 个人原型可用 `SKILL.md` + 脚本快速沉淀；团队/市场分发必须升级为带版本、权限与卸载语义的插件契约。 |

### 9.4 升级后「一全两精」落位、Pass-1 悬念解答与互动学习切入点

- **Pass-1 四条「待跨篇复核问题」逐条解答**：
  1. **`Anth-06` 与 `Anth-07` 的边界与合流**：二者并非新旧替代，而是「**API 原语层** vs **沙盒环境层**」互补。`Anth-06` 的 `defer_loading` 严禁回改顶部静态 `tools` 以保前缀缓存，适合只读/幂等并行的托管调用；`Anth-07` 的文件树更贴近自建运行时，天然易挂载本地脚本和桥接层 PII Token 化，但必须在读写前额外评估探索轮次、冷启动与前缀缓存抖动。
  2. **与 `Anth-08` / `Anth-22` / `OAI-03` / `OAI-09` 的 Skills 演进衔接**：2026 年各家普遍收紧了「跑通即存 `./skills/`」的乐观做法——[Anth-08](../anthropic/Anth-08-equipping-agents-for-the-real-world-with-agent-skills.md) 明确脚本需标「直接运行 vs 作文档阅读」；[OAI-09](../openai/OAI-09-eval-skills.md) 要求为每个 Skill 配 10–20 条含 `should_trigger: false` **负向对照**的 CSV 与 JSONL 轨迹回归；[Anth-22](../anthropic/Anth-22-fold-subagents-into-main-loop.md) 配套 `/skill-creator` 与 `/skill-doctor` 清理死重；`MiniMax-01` 则补上持有税公式 `r_c^*`，防止长尾自沉淀 Skill 反噬上下文。
  3. **与 `Anth-13/14/15/17` 的沙盒安全与噪声对齐**：`Anth-07` 的「沙盒+限额+监控」已在 2026 年细化为四道硬防线：① 文件与网络 OS 双界隔离 + `Git proxy`（[Anth-13](../anthropic/Anth-13-claude-code-sandboxing.md)）；② 防污染两阶段分类器与 `Deny-and-continue`（[Anth-14](../anthropic/Anth-14-claude-code-auto-mode.md)）；③ 信任弹窗前零执行 + 防白名单 Files API 外泄的 VM 内防御性 MITM（[Anth-15](../anthropic/Anth-15-how-we-contain-claude.md)）；④ `guaranteed allocation` 与 `hard limit` 解耦以免 `3×` 资源噪声篡改语义（[Anth-17](../anthropic/Anth-17-infrastructure-noise.md)）。
  4. **与 2026 下半年跨厂实证对照**：`MiniMax-01` 证实**Tool Search（延迟加载）收益稳健**，而 **PTC（代码执行）存在明显任务与模型依赖**——在批量过滤/跨页抓取上省 Token 显著，在强编码仓或超时敏感办公任务上可能拉长挂钟或抬高超时零分；`DS-17` 进一步提醒，单 `bash` 极简模式在强模型上可持平甚至超过厚重 `run_code` 工具层。
- **升级后三书与综合母稿精确落位**：
  - `01-全景全书`：[4.2](../../../docs/01-全景全书.md#sec-4-2)（区分三组原文数字口径，补 `search_tools` 与运维反面权衡）· [4.4](../../../docs/01-全景全书.md#sec-4-4)（三层结果裁剪）
  - `02-产品精要`：[≈6.3 数据去向](../../../docs/02-产品精要.md#sec-6-3)（显式化「模型不见明文但数据仍流向目标端」产品契约与抽样计数标注）
  - `03-工程精要`：[3.2](../../../docs/03-工程精要.md#sec-3-2)（成本诊断象限、轮询超时与桥接审计防侧信道清单）
  - 跨厂综合：[跨厂商选型矩阵](../../synthesis/01-跨厂商架构共识分歧与选型矩阵.md) · [2024–2026 范式反转总表](../../synthesis/02-2024至2026代际演进与范式反转总表.md) · [三维落地速查手册](../../synthesis/03-产品工程安全三维落地速查手册.md)
- **互动学习网站实验模块设计 —「MCP 三路线账本与事故模拟器」**：
  - **用户操作**：用户拖动滑块调节 `工具数量（10→500）`、`单次载荷大小（2KB→200KB）`、`单任务调用频率` 与 `是否开启轮询/PII 脱敏开关`，并在三种模式（全量直连 / `Tool Search` / `Code Exec w/ MCP`）间实时切换运行同一条「筛选 500 条线索并更新 CRM」的仿真任务，同时可勾选注入「含逗号姓名」或「导出挂起」故障。
  - **观察到的认知反转**：在 `工具=15, 载荷=4KB` 的轻任务下，直连反而比 Code Mode 更快更省且零重试；只有跨过阈值区间后按需发现才回本。而当用户打开「Token 下降 98%」的绿字看板却未开启桥接超时与转义校验时，界面会实时弹红显示「死循环耗尽配额 + CSV 错列静默污染 + 自由文本备注泄露」，亲眼反转「省了 Token 就等于更好上线」的直觉误区。
