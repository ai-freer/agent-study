# DS-19 · DeepSeek Harness (DSH) 中文手册全量目录索引

> 总计 **133 个 Markdown 文件**，总字节数 **3,090,014 B**。
> 原始根目录：`raw/deepseek/handbook/docs/`

## (root)（11 篇，988,059 B）

| 相对路径 | 大小 | 主要标题 (H1/H2) |
|---|---:|---|
| `agent-lifecycle.zh.md` | 6,061 B | Agent 轮次与步骤生命周期 |
| `api-gateway.zh.md` | 19,165 B | API Gateway · 编程模型 · 组件职责 · 严格生成流水线 |
| `architecture.zh.md` | 18,446 B | DeepSeek Harness 架构 · Cordis · Profile 与组合包 · 应用启动 |
| `capability-seams.zh.md` | 89,458 B | 能力 Seams 与核心服务 |
| `config-catalog.zh.md` | 326,814 B | 插件配置目录 · `@deepseek-ai/dsh-acp` · `@deepseek-ai/dsh-action-cards` · `@deepseek-ai/dsh-agent-default-model` |
| `cordis-primer.zh.md` | 4,064 B | Cordis 入门 · 五个核心概念 · 分发模式 · Cordis Waterfall 语义 |
| `experimental-persistence-catalog.zh.md` | 6,972 B | 实验性插件记录目录 |
| `glossary.zh.md` | 6,072 B | 术语表 · capability-seam · agent-scope · 目标 |
| `persistence-catalog.zh.md` | 390,606 B | 会话持久化事件目录 · 持久化类型指纹 · 事件信封 · 事件 |
| `tool-catalog.zh.md` | 115,454 B | 工具 Schema 目录 · 工具包映射 · `@deepseek-ai/dsh-im` · `@deepseek-ai/dsh-tool-session-control` |
| `tool-execution-pipeline.zh.md` | 4,947 B | 工具执行流水线 |

## cookbook（14 篇，136,262 B）

| 相对路径 | 大小 | 主要标题 (H1/H2) |
|---|---:|---|
| `cookbook/adding-a-package.zh.md` | 17,278 B | 实操手册：添加 workspace 包 · 1. 创建包 · 2. 在根配置中注册 · 3. 确定包拓扑 |
| `cookbook/adding-a-plugin-preview.zh.md` | 3,703 B | Cookbook: 添加插件功能配图 · 1. 判断是否需要配图 · 2. 绘制一张固定尺寸 SVG · 3. 用它作为详细介绍文档 |
| `cookbook/adding-a-remote-api.zh.md` | 9,351 B | 实操手册：新增一个 Remote API · 1. 声明 API · 2. 声明失败 · 3. 在包上注册 |
| `cookbook/adding-a-session-format-version.zh.md` | 19,324 B | 实操手册：添加 Session 日志格式版本 · 概述 · 目录 · 1. 选择版本与发布基线 |
| `cookbook/adding-a-settings-card.zh.md` | 4,589 B | 实践指南：即时配置表单 · 1. 声明即时字段 · 2. 组合插件 · 3. 验证编辑 |
| `cookbook/adding-a-tool.zh.md` | 14,567 B | 工具编写参考 · 最小形态 · execute() 约定的规则 · 长时间运行的工作 |
| `cookbook/adding-a-vendored-package.zh.md` | 4,708 B | 实操手册：添加一个 vendored 包 · 1. 复制源码 · 2. 在根配置中注册 · 3. 注意 manifest 守卫 |
| `cookbook/adding-an-llm-adapter.zh.md` | 4,131 B | 实操手册：添加 LLM（大语言模型）适配器 · 基本形态 · 协议义务（两个实现共同验证的约定） · 实现结构 |
| `cookbook/contributing-system-messages.zh.md` | 8,952 B | 实践指南：贡献系统消息 · 概要 · 目录 · 1. 注册指令 |
| `cookbook/extension-cookbook.zh.md` | 13,024 B | 实操手册：扩展插件形态 · 工具插件 · 钩子插件（以权限门禁为例） · UI 插件 |
| `cookbook/maintaining-dsh-code-review.zh.md` | 7,104 B | 维护 dsh-code-review skill · 维护者会收到什么 · 操作员如何处理候选 diff · 运行未产出候选版本时 |
| `cookbook/responding-to-pr-review-on-a-stack.zh.md` | 4,233 B | 在堆叠 PR 链中回应评审意见 · 基本规则 · 沿堆叠解决评审意见 · 验证 |
| `cookbook/reviewing-persistence-type-changes.zh.md` | 8,067 B | 实操手册：审阅持久化类型变更 · 概述 · 目录 · 可选：检查变更 |
| `cookbook/reviewing-ui-design.zh.md` | 17,231 B | Cookbook：审查 UI 设计 · 概览 · 目录 · 1. 确定受审页面或弹窗 |

## cordis-api（5 篇，44,910 B）

| 相对路径 | 大小 | 主要标题 (H1/H2) |
|---|---:|---|
| `cordis-api/context.zh.md` | 13,110 B | 上下文 · 静态成员 · 服务存储与混入 |
| `cordis-api/events.zh.md` | 8,400 B | 事件 · EventOptions · DispatchMode |
| `cordis-api/fiber.zh.md` | 14,776 B | Fiber · Fiber 类 · Effect · Disposable |
| `cordis-api/registry.zh.md` | 5,524 B | 注册表 · Plugin · Inject |
| `cordis-api/service.zh.md` | 3,100 B | Service · 静态成员 |

## cordis-tutorial（8 篇，37,035 B）

| 相对路径 | 大小 | 主要标题 (H1/H2) |
|---|---:|---|
| `cordis-tutorial/01-first-plugin.zh.md` | 3,412 B | 1. 编写第一个插件 · 编写插件 · 组合应用 · 运行 |
| `cordis-tutorial/02-lifecycle-and-effects.zh.md` | 4,221 B | 2. 生命周期与 effect · Effect · Fiber 状态机 · 已经属于 effect 的操作 |
| `cordis-tutorial/03-services.zh.md` | 4,201 B | 3. 服务 · 提供服务 · 使用 `inject` 消费服务 · 加载后仍会跟踪依赖关系 |
| `cordis-tutorial/04-events.zh.md` | 5,559 B | 4. 事件 · 声明、发出与监听 · 分发模式 · waterfall：转换或短路 |
| `cordis-tutorial/05-config.zh.md` | 5,311 B | 5. 配置 · 可配置插件 · 明确报错 · Volatile 字段 |
| `cordis-tutorial/06-composition-and-hmr.zh.md` | 5,106 B | 6. 组合与 HMR（热模块替换） · Cordis 配置项不只有名称 · 热模块替换 · 诊断始终无法加载的插件 |
| `cordis-tutorial/07-into-the-harness.zh.md` | 4,900 B | 7. 进入 harness · 工具插件 · 观察插件 · 组合并运行 |
| `cordis-tutorial/index.zh.md` | 4,325 B | Cordis 教程 · 准备工作 · 章节 · TypeScript 说明 |

## defensive-patterns（6 篇，105,103 B）

| 相对路径 | 大小 | 主要标题 (H1/H2) |
|---|---:|---|
| `defensive-patterns/README.zh.md` | 2,339 B | 防御性模式 · 这些规则背后的思想 |
| `defensive-patterns/client-components.zh.md` | 33,779 B | 客户端组件规则 · 状态经 Injection 到达 · props 承载数据与回调，不承载 React 节点 · slot 注册物是稳定的 function component |
| `defensive-patterns/conversation-and-session.zh.md` | 21,358 B | 会话与 Session 规则 · Projection 是唯一的读取与计算路径 · 冷读是最后手段 · 持有与回收遵循同一条生命周期判据 |
| `defensive-patterns/general.zh.md` | 19,965 B | 防御性模式 · 正交结果独立上报 · 公共约定两侧都要遵守 · 异步状态不是同步状态 |
| `defensive-patterns/package-surface.zh.md` | 16,970 B | 包面规则 · 插件包导出 Loader 所需的东西 · 包只有两类，且两类都是动态插件包 · `package.json` `exports` 使用标准键集合 |
| `defensive-patterns/remote-and-api.zh.md` | 10,692 B | 远程与 API 规则 · 新的远程能力要有自己的 service · `@Remote` 标在能力方法上 · `packages/api` 只承载通用编排 |

## postmortem（5 篇，30,587 B）

| 相对路径 | 大小 | 主要标题 (H1/H2) |
|---|---:|---|
| `postmortem/0001-acp-default-export-drops-inject.zh.md` | 11,492 B | 事故复盘（postmortem）0001：ACP（Agent Client Protocol）服务器在连接时崩溃——`export default` 丢弃了插件的 `inject` · 摘要 · 概述 · 影响 |
| `postmortem/0002-js-expression-disabled-filesystem-tools.zh.md` | 4,319 B | 事故复盘（postmortem） 0002：文件系统快照工具被永久禁用 · 摘要 · 概述 · 影响 |
| `postmortem/0003-web-agent-gui-feedback-loop.zh.md` | 5,765 B | 事故复盘（postmortem） 0003：Web agent（智能体）验收了替代服务器，而非其当前 GUI · 摘要 · 概述 · 影响 |
| `postmortem/0004-landlock-partial-notice-misclassified-child-failures.zh.md` | 6,941 B | 事故复盘（postmortem） 0004：Landlock 部分强制执行通知导致子进程失败被误归类 · 摘要 · 概述 · 影响 |
| `postmortem/README.zh.md` | 2,070 B | 事故复盘（postmortem） |

## subsystems（73 篇，1,702,057 B）

| 相对路径 | 大小 | 主要标题 (H1/H2) |
|---|---:|---|
| `subsystems/README.zh.md` | 11,567 B | 子系统 |
| `subsystems/account.zh.md` | 17,579 B | DeepSeek 账号 · 请求凭据 · 内嵌 Platform 凭证 · Cordis API |
| `subsystems/agent-team.zh.md` | 9,322 B | Agent Teams · 身份与历史名册 · 消息与历史 mailbox · 共享任务 DAG |
| `subsystems/approval.zh.md` | 9,456 B | 用户审批 · 标识与结果 · 按会话策略 · 审批请求 |
| `subsystems/attachment.zh.md` | 19,950 B | 持久附件 · 标识与经过校验的元数据 · 提交与经校验读取的数据 · Cordis API |
| `subsystems/boot.zh.md` | 49,120 B | Profile 管理 · 管理记录 · 市场记录 · Profile 重新组合 |
| `subsystems/browser-use.zh.md` | 4,953 B | 浏览器操作 · 选择提供方 · Session 所有权 · MCP 初始化 |
| `subsystems/claude-code-mods.zh.md` | 16,994 B | Claude Code 模组：兼容性 · 打包与加载 · 事件 · 链 |
| `subsystems/client-modules.zh.md` | 17,433 B | Client 模块 · wire · 扫描 · bundle 路由与 index 注入 |
| `subsystems/client-resources.zh.md` | 7,369 B | 客户端资源 · 地址 · 注册提供方 · 读取资源 |
| `subsystems/commands.zh.md` | 10,163 B | 用户命令 · 输入元数据 · 定义 · 调用与结果 |
| `subsystems/compaction.zh.md` | 19,775 B | 压缩（compaction） · `compaction/*` 会话事件 · 图片省略 · `CompactionResult` |
| `subsystems/computer-use.zh.md` | 18,849 B | 计算机操作 · 向其他 harness 提供 Computer Use · 选择提供方 · 生命周期和桌面共享 |
| `subsystems/conversation.zh.md` | 24,508 B | Conversation 组装 · 数据模型与所有权 · Target 激活 · Group Definition |
| `subsystems/core.zh.md` | 57,747 B | 核心 · 主干逐包速览 · 创建与所有权 · Agent 句柄 |
| `subsystems/credentials.zh.md` | 16,093 B | 用户凭据 · 标识 · 解析 · 描述 |
| `subsystems/deliverables.zh.md` | 9,567 B | 产出物 · `PresentedFile`：一条声明的交付 · `WorkspaceChangedFile`：一个改动的文件 · `WorkspaceChangesSummary`：一轮的改动摘要 |
| `subsystems/exec-host.zh.md` | 13,764 B | 执行宿主 · 注册表 · 定义与运行 · 文件复制 |
| `subsystems/extensions.zh.md` | 17,320 B | 扩展 · Cordis API |
| `subsystems/feedback.zh.md` | 21,367 B | 消息反馈 · 公开类型 · Session 反馈类型 · 数据与并发 |
| `subsystems/filesystem.zh.md` | 43,559 B | 文件系统 · 目标标识与元数据（提供方约定） · 补丁语法记录 · 写入与编辑守卫（提供方约定） |
| `subsystems/forge.zh.md` | 192,706 B | Forges · 提供方与变更请求 · 状态轮询 · 变更请求操作 |
| `subsystems/goal.zh.md` | 11,663 B | 同会话目标 · 标识与生命周期 · 持久变更 · 请求与通知 |
| `subsystems/im.zh.md` | 34,820 B | IM 自动化 · 引用与结果 · 发布所用的资源 · 会话来源与持久化状态 |
| `subsystems/jobs.zh.md` | 29,082 B | 后台任务运行时 · ID 与状态 · Session 生命周期记录 · 生产方约定 |
| `subsystems/liveshare.zh.md` | 20,208 B | LiveShare · 启用与可见性 · 分享模式 · fork 与其上限 |
| `subsystems/llm-streaming.zh.md` | 76,905 B | LLM（大语言模型）流式输出 · 内容块与消息 · `StreamChunk`：原始协议 · 紧凑 Assistant stream |
| `subsystems/lsp.zh.md` | 13,616 B | LSP 导航 · 操作与坐标 · 请求 · 结果 |
| `subsystems/mcp.zh.md` | 19,531 B | MCP · 摘要 · 目录 · 配置 |
| `subsystems/office-kit.zh.md` | 12,727 B | Office Kit · 所有权 · 请求和结果 · 预览读取 |
| `subsystems/otel.zh.md` | 5,373 B | OTel 上报 · 执行环境快照 · Cordis API |
| `subsystems/permission-presets.zh.md` | 12,070 B | 权限预设 · 预设表 · 固定的当前会话 Auto 注册 · 当前预设与派生的 `custom` |
| `subsystems/persistence.zh.md` | 29,443 B | 会话持久化 · `SessionHandle`——通向已存储会话的一条打开通道 · flush 检查点 · 崩溃恢复保留被中断的轮次 |
| `subsystems/plan.zh.md` | 8,574 B | 计划模式 · 已记录状态与恢复 · 待生效选择与 pre-step 追加 · 配置 |
| `subsystems/product-telemetry.zh.md` | 4,013 B | 产品埋点 · 记录类型 · Cordis API |
| `subsystems/ptc-runtime.zh.md` | 19,944 B | PTC 运行时 · 运行：请求进，结果出 · 绑定：宿主函数作为程序全局变量 · 捕获的输出与失败分类体系 |
| `subsystems/read-aloud.zh.md` | 9,836 B | 朗读 · 合成 Provider · 控速 · 音色 |
| `subsystems/sandbox.zh.md` | 16,228 B | 进程沙箱 · 模式与强制执行 · 逐调用策略 · 包装后的 argv 与分类方言 |
| `subsystems/schedule.zh.md` | 25,612 B | 宿主级 Schedule · Source 实例 · 持久任务 · 存储版本 |
| `subsystems/scope.zh.md` | 3,763 B | 作用域注册 · 身份标识与分发载体 · 拥有所有权的注册上下文 · 带作用域的注册表层 |
| `subsystems/session-projection.zh.md` | 28,187 B | 会话投影 · 投影单元 · 快照与变更流 · 摘要读取 |
| `subsystems/session-query.zh.md` | 22,030 B | 会话查询 · 逻辑记录 · 与提供方无关的过滤器和文档 · 全文搜索结果页 |
| `subsystems/session-reference.zh.md` | 10,837 B | 会话引用 · 文件候选项 · 输入与候选项 · 准备后的消息 |
| `subsystems/session-telemetry.zh.md` | 12,685 B | 遥测（telemetry） · 逻辑记录 · 共享披露 · 捕获策略 |
| `subsystems/session-title.zh.md` | 9,320 B | 会话标题 · 持久标题状态 · 辅助请求记录 · 提供方输入与输出 |
| `subsystems/session.zh.md` | 108,311 B | 会话 · `SessionEventMap`：事件词汇 · `SessionEvent<T>`：一条日志条目 · Surface 类型 |
| `subsystems/settings.zh.md` | 8,874 B | 插件配置表单 · 标识与值 · 编辑 · 模型目录 |
| `subsystems/shared-texture.zh.md` | 3,528 B | 共享纹理 · Host 与 Client 入口 · Cordis API |
| `subsystems/shell.zh.md` | 19,016 B | Shell 执行器 · 受管 shell 环境命名空间 · 请求与规格：`resolve()` 拆分 · 前台运行：`ShellRunResult` |
| `subsystems/sidebar-right.zh.md` | 29,274 B | 右侧 Sidebar · 定位与归属 · 地址 · Tab 类型注册 |
| `subsystems/skills.zh.md` | 28,579 B | Skills · 提供方注册表 · 本地发现优先级 · skill 身份 |
| `subsystems/slots.zh.md` | 27,057 B | Web Client Slots · 声明与生命周期 · Cardinality 与 scope · 组件输入 |
| `subsystems/spill.zh.md` | 7,069 B | spill 存储 · 保存请求 · 结果 · 服务 |
| `subsystems/ssh.zh.md` | 8,329 B | SSH · 执行坐标 · 传输与信任 · 进程生命周期与取消 |
| `subsystems/storage.zh.md` | 21,477 B | 存储 · 枢纽：`ctx.storage` · 后端约定 · 声明领域 |
| `subsystems/subagent.zh.md` | 39,413 B | 子代理 · 能力与 activation 请求 · 本地子代理与 activation · Agent 名称 |
| `subsystems/subprocess.zh.md` | 18,783 B | 子进程 · 可执行文件查找 · 受管环境命名空间与捕获的输出 · Node 风格的 stdio 处置方式（disposition） |
| `subsystems/system-prompt.zh.md` | 14,628 B | 系统提示词组装 · 组装上下文 · 工具提供方结果 · 提示词段落 |
| `subsystems/terminal.zh.md` | 8,571 B | 持久 PTY 会话 · 标识与就绪 · 后端与活跃会话 · 发送与保留输出 |
| `subsystems/todo.zh.md` | 2,378 B | Todo · `TodoItem`：一条列表项 · 持久事件 · 建议性更新提醒 |
| `subsystems/token-meter.zh.md` | 7,927 B | Token 计量 · `TokenMeasurement` · `TokenSurfaceNode` · `ContextPressureProjection` |
| `subsystems/tools.zh.md` | 75,810 B | 工具 · `ToolDefinition` — 一个已注册的工具 · 统一的 JSON 值 schema DSL · `ToolRestriction` — 单个作用域对其继承内容的实时过滤器 |
| `subsystems/translation.zh.md` | 9,435 B | 文本翻译 · 请求与结果 · 失败与数据处理 · 持久化翻译 |
| `subsystems/typert.zh.md` | 33,900 B | Typert 远程调用 · Lookup 与上下文声明 · 调用 descriptor · Remote 访问资源 |
| `subsystems/user-questions.zh.md` | 20,510 B | 用户交互 · 问题选项 · 呈现意图 · 问题条目 |
| `subsystems/voice-input.zh.md` | 10,106 B | 语音输入 · Provider 选择 · 浏览器与 Host 所有权 · 准备与设置 |
| `subsystems/web-client.zh.md` | 18,267 B | Web Client 架构 · 分层与所有权 · 浏览器启动 · Remote 通信 |
| `subsystems/web-server.zh.md` | 34,992 B | HTTP 服务器 · 路由 · 配置 · 服务 |
| `subsystems/web.zh.md` | 18,431 B | Web 访问 · 为什么一项能力包含两项操作 · 搜索请求与结果 · 抓取请求与结果 |
| `subsystems/webhook.zh.md` | 5,298 B | Webhook runtime · 共享值 · Fire-and-forget 分发 · Session 创建 |
| `subsystems/working-directory.zh.md` | 11,642 B | 工作目录 · 目录选择 · 模型上下文 · Cordis API |
| `subsystems/workspace.zh.md` | 48,906 B | 工作区 · 标识 · 工作区实体 · 注册表：`ctx.workspaceRegistry` |
| `subsystems/worktrees.zh.md` | 15,918 B | Git 工作树 · 创建与保留 · 请求与结果 · Cordis API |

## upgrade-guide（1 篇，1,768 B）

| 相对路径 | 大小 | 主要标题 (H1/H2) |
|---|---:|---|
| `upgrade-guide/v0.3.0-rc.3/workflow-ralph-removal/guide.zh.md` | 1,768 B | 移除 workflow 和 Ralph 工具 · 变更 · 迁移 |

## user（10 篇，44,233 B）

| 相对路径 | 大小 | 主要标题 (H1/H2) |
|---|---:|---|
| `user/develop/basic/config.zh.md` | 3,126 B | 插件配置 · 定义 Config 类型 · Schema 校验 · 设计原则 |
| `user/develop/basic/index.zh.md` | 3,825 B | 第一个插件 · 创建本地项目 · 插件是什么 · 创建插件文件 |
| `user/develop/basic/publish.zh.md` | 10,967 B | 打包与安装插件 · 两个概念，两种 manifest · 安装进 profile · 加载顺序 |
| `user/develop/basic/tool.zh.md` | 1,788 B | 开发一个工具 · 创建工具插件 · 运行并调用工具 · 下一步 |
| `user/develop/framework/events.zh.md` | 4,004 B | 事件系统 · 基本用法 · 事件模式 · 类型安全的事件 |
| `user/develop/framework/index.zh.md` | 3,639 B | 插件与生命周期 · Fiber 状态机 · 依赖驱动的加载 · 自动清理机制 |
| `user/develop/framework/service.zh.md` | 3,658 B | 服务与依赖 · 什么是服务 · 使用服务 · 提供服务 |
| `user/develop/practice/dynamic-cordis.zh.md` | 1,358 B | 通过提示词配置持久化插件 · 连接 MCP 服务器 |
| `user/develop/practice/index.zh.md` | 5,079 B | 能力的三种角色设计 · 概念参考 · 以 Bash 为例 · 拆分的好处 |
| `user/develop/practice/llm-adapter.zh.md` | 6,789 B | LLM 适配器 · 概述 · 最小实现 · StreamChunk 协议 |
