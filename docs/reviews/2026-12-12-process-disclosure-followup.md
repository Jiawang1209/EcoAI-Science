# 默认折叠过程 E2E 补审

基线为 main `d81b12866c73e5d794cc3209c225d4990d4bb88e`，独立分支 `codex/process-disclosure-followup`。全目录检索 329 个 E2E spec，直接命中 105 个候选，另交叉检查 15 个默认 mock/直接内核/子面板相关文件。`fixtures.ts` 的 toolCallHook、sciencePipeline、scienceBatch、pdfReadingSources 均纳入检索；全部 `.turns` 文本断言另行交叉核对，不只检索 tool-head。原始匹配与结构化清单保存在审计目录的 `process-followup-static-matches.txt`、`process-followup-static-inventory.json`，可用 `process_followup_static_review.py` 重新生成。

13 个 spec 只补显式 `展开过程(mainOwner, processIndex)`。预算每轮发送前记录新过程位置；排队循环使用相同 index。既有断言保留，工具计数范围收窄到 main。无生产代码、全局模式、自动观察器、阈值、超时或快照改动。

当前 d81 / 8.57 产物完整构建 `process-followup-build-20261212` 和最终类型检查 `process-followup-final-typecheck-20261212` 均 exit 0，`git diff --check` 通过。13 个修改文件的 313 行原断言经空白及 main 工具范围正规化后全部保留（`process-followup-assertion-retention.json`）。该静态快照阶段未启动 Electron；完整 normal 门仍是最终验收要求，不能用这张静态清单或局部重跑代替。

| 文件 | 处理 | 原因/保留的判据 |
| --- | --- | --- |
| `e2e/agent-observation.spec.ts` | 流水线独立证据 | 检查协作/流水线独立卡片及磁盘team/receipt/输入输出/请求，不依赖父ToolRow挂载。 |
| `e2e/analysis-route-map.spec.ts` | 外层正文或其他界面 | update_analysis_route和ask_user_question产出独立路线/问答卡，预览及动作状态不在过程体。 |
| `e2e/artifact-preview-close.spec.ts` | 产物或文件界面 | 工具仅生成输入或产物；实际检查是独立产物栏/文件树/文件预览/PDF来源/最终assistant/文件字节，无隐藏工具体读取。 |
| `e2e/artifact-refresh-fence.spec.ts` | 产物或文件界面 | 工具仅生成输入或产物；实际检查是独立产物栏/文件树/文件预览/PDF来源/最终assistant/文件字节，无隐藏工具体读取。 |
| `e2e/artifact-retention.spec.ts` | 产物或文件界面 | 工具仅生成输入或产物；实际检查是独立产物栏/文件树/文件预览/PDF来源/最终assistant/文件字节，无隐藏工具体读取。 |
| `e2e/artifacts.spec.ts` | 已有显式展开 | 只读case已经展开；其余只检查独立generated栏、产物预览与文件系统。 |
| `e2e/bot-science-overview.spec.ts` | 流水线独立证据 | 检查协作/流水线独立卡片及磁盘team/receipt/输入输出/请求，不依赖父ToolRow挂载。 |
| `e2e/bot-team.spec.ts` | 已有显式展开 | main过程已展开后再断言bot_list与team_create；Bot团队外层摘要不在折叠体内。 |
| `e2e/browser-plugin.spec.ts` | 补适配 | main 第0过程；保留 .turns 中 browser_status 与成功断言。 |
| `e2e/busy-gap.spec.ts` | 外层正文或其他界面 | 实际检查为独立协作总览/交接/回执/任务卡/设置/最终正文或文件/请求证据，无隐藏工具体读取。 |
| `e2e/case-cards.spec.ts` | 已有显式展开 | 溢出工具详情前已有过程点击；案例卡本身在转录外层独立显示。 |
| `e2e/chat-column.spec.ts` | 已有显式展开 | 测宽之前已显式点击外层过程；保留真实工具宽度与缩进断言。 |
| `e2e/child-queue-shutdown.spec.ts` | 补适配 | 两个循环按 index 展开 main 对应轮次；保留5条回执、4活跃、第五条未spawn及退出排空检查。 |
| `e2e/child-resources.spec.ts` | 独立子面板 | SubagentPane直接渲染ToolRow，没有ResponseProcessView；工具结果/失败/实时控制原断言无需外层helper。 |
| `e2e/cli-agent.spec.ts` | 补适配 | main 第0过程；外部CLI也经 ConversationView 的 responseProcesses 分组，保留 Read 工具可见断言。 |
| `e2e/codex-agent.spec.ts` | 账本 | 工具调用判据读SQLite Run账本，不读隐藏工具卡。 |
| `e2e/codex-polish-2.spec.ts` | 补适配 | main 第0过程；保留工具error、网络拒绝理由与全局权限未改断言。 |
| `e2e/collaboration-network.spec.ts` | 外层正文或其他界面 | 实际检查为独立协作总览/交接/回执/任务卡/设置/最终正文或文件/请求证据，无隐藏工具体读取。 |
| `e2e/collaboration-outcome.spec.ts` | 流水线独立证据 | 检查协作/流水线独立卡片及磁盘team/receipt/输入输出/请求，不依赖父ToolRow挂载。 |
| `e2e/collaboration-stopping.spec.ts` | 外层正文或其他界面 | 实际检查为独立协作总览/交接/回执/任务卡/设置/最终正文或文件/请求证据，无隐藏工具体读取。 |
| `e2e/collaboration-workbench.spec.ts` | 外层正文或其他界面 | 实际检查为独立协作总览/交接/回执/任务卡/设置/最终正文或文件/请求证据，无隐藏工具体读取。 |
| `e2e/conversation-search.spec.ts` | 专门验证折叠交互 | 显式保持过程折叠，再由真实搜索跳转展开；提前helper会掩盖所测行为。 |
| `e2e/default-evidence-handoff.spec.ts` | 外层正文或其他界面 | 实际检查为独立协作总览/交接/回执/任务卡/设置/最终正文或文件/请求证据，无隐藏工具体读取。 |
| `e2e/default-run-budget.spec.ts` | 补适配 | 每次发送前记 main 的过程数，展开新过程；保留工具计数/状态及准入、恢复账目。 |
| `e2e/evidence-handoff.spec.ts` | 外层正文或其他界面 | 实际检查为独立协作总览/交接/回执/任务卡/设置/最终正文或文件/请求证据，无隐藏工具体读取。 |
| `e2e/execution-boundary.spec.ts` | 外层正文或其他界面 | 最终assistant、模型请求和实际文件存在性/内容；无需挂载ToolRow。 |
| `e2e/exit-lifecycle.spec.ts` | 补适配 | main 第0过程；保留 running、真实sleep后代、单次/重入退出及恢复检查。 |
| `e2e/external-link.spec.ts` | 外层正文或其他界面 | 链接来自toolCall.say的assistant正文，外链窗口计数独立于工具体。 |
| `e2e/foreground-subagent-receipt.spec.ts` | 外层正文或其他界面 | 实际检查为独立协作总览/交接/回执/任务卡/设置/最终正文或文件/请求证据，无隐藏工具体读取。 |
| `e2e/frozen-bot-task-message.spec.ts` | 流水线独立证据 | 检查协作/流水线独立卡片及磁盘team/receipt/输入输出/请求，不依赖父ToolRow挂载。 |
| `e2e/kernel-output-isolation.spec.ts` | 直接内核输出 | runInKernel写kernelOutput条目，不是tool条目；R/Python流和stale提示在外层。 |
| `e2e/kernel-private-connections.spec.ts` | 直接内核输出 | runInKernel与连接文件权限/真实文件检查，无隐藏工具DOM断言。 |
| `e2e/kernel-shortcuts.spec.ts` | 补适配 | main 第0过程；语言拒绝文本来自 run-code.ts 工具错误回执，保留全文与请求双断言。 |
| `e2e/kernel-startup-cleanup.spec.ts` | 直接内核输出 | runInKernel启动清理及所有权检查，无隐藏工具DOM断言。 |
| `e2e/literature-review.spec.ts` | 外层正文或其他界面 | 最终assistant、请求工具结果附件、实际xlsx/md/源文件哈希及独立generated栏。 |
| `e2e/local-tools.spec.ts` | 外层正文或其他界面 | 本地解释器设置、磁盘selected-ai.txt及请求/终端环境；不检查工具卡。 |
| `e2e/markdown-math.spec.ts` | 产物或文件界面 | 工具仅生成输入或产物；实际检查是独立产物栏/文件树/文件预览/PDF来源/最终assistant/文件字节，无隐藏工具体读取。 |
| `e2e/mcp.spec.ts` | 外层正文或其他界面 | 工具调用判据是实际磁盘日志/变更pane；其他case是MCP设置页面，不检查隐藏工具卡。 |
| `e2e/memory.spec.ts` | 补适配 | main 第0过程；保留 memory_propose、待确认角标、采纳与新会话注入断言。 |
| `e2e/no-stale-model-env.spec.ts` | 已有显式展开 | 原测试在main/side对应owner的工具断言前已有外层过程展开，当前无需重复修改。 |
| `e2e/notebook.spec.ts` | 外层正文或其他界面 | 工具执行后断言独立笔记本cell/kout输出、最终答复与导出。 |
| `e2e/notebook-rich-export.spec.ts` | 直接内核输出 | 直接runInKernel后验证笔记本富输出/导出，无工具DOM前置条件。 |
| `e2e/observable-handoff.spec.ts` | 补适配 | main 第0过程；保留父subagent成功状态、交接快照与真实子转录。 |
| `e2e/office-plugin.spec.ts` | 外层正文或其他界面 | 插件设置与实际xlsx落盘，不检查隐藏工具卡。 |
| `e2e/orchestration.spec.ts` | 已有显式展开 | 原测试在main/side对应owner的工具断言前已有外层过程展开，当前无需重复修改。 |
| `e2e/pdf-pipeline-quality.spec.ts` | 产物或文件界面 | 工具仅生成输入或产物；实际检查是独立产物栏/文件树/文件预览/PDF来源/最终assistant/文件字节，无隐藏工具体读取。 |
| `e2e/pdf-research-upgrade.spec.ts` | 产物或文件界面 | 工具仅生成输入或产物；实际检查是独立产物栏/文件树/文件预览/PDF来源/最终assistant/文件字节，无隐藏工具体读取。 |
| `e2e/pdf-tool-sources.spec.ts` | 产物或文件界面 | 工具仅生成输入或产物；实际检查是独立产物栏/文件树/文件预览/PDF来源/最终assistant/文件字节，无隐藏工具体读取。 |
| `e2e/permission.spec.ts` | 已有显式展开 | 原测试在main/side对应owner的工具断言前已有外层过程展开，当前无需重复修改。 |
| `e2e/plan-mode.spec.ts` | 已有显式展开 | 原适配覆盖write失败与后续bash新轮次；propose_plan转换为独立plan条目，不存在被折叠的同名ToolRow。 |
| `e2e/preview-collapse.spec.ts` | 产物或文件界面 | 工具仅生成输入或产物；实际检查是独立产物栏/文件树/文件预览/PDF来源/最终assistant/文件字节，无隐藏工具体读取。 |
| `e2e/preview-read-failure.spec.ts` | 产物或文件界面 | 工具仅生成输入或产物；实际检查是独立产物栏/文件树/文件预览/PDF来源/最终assistant/文件字节，无隐藏工具体读取。 |
| `e2e/question-card-layout.spec.ts` | 外层正文或其他界面 | ask_user_question转为外层问答卡，保留待答问题布局和操作。 |
| `e2e/redirect.spec.ts` | 已有显式展开 | 原测试在main/side对应owner的工具断言前已有外层过程展开，当前无需重复修改。 |
| `e2e/remote-connections.spec.ts` | 已有显式展开 | 原测试在main/side对应owner的工具断言前已有外层过程展开，当前无需重复修改。 |
| `e2e/remote-kernel.spec.ts` | 已有显式展开 | 原测试在main/side对应owner的工具断言前已有外层过程展开，当前无需重复修改。 |
| `e2e/remote-terminal.spec.ts` | 终端界面 | 检查PTY/xterm文本或terminal snapshot；ConversationView外层过程不会包住终端行。 |
| `e2e/restored-receipt-event.spec.ts` | 外层正文或其他界面 | 实际检查为独立协作总览/交接/回执/任务卡/设置/最终正文或文件/请求证据，无隐藏工具体读取。 |
| `e2e/reused-bot-recovery.spec.ts` | 流水线独立证据 | 检查协作/流水线独立卡片及磁盘team/receipt/输入输出/请求，不依赖父ToolRow挂载。 |
| `e2e/rewind.spec.ts` | 补适配 | main 第0过程；保留工具running与回退按钮禁用、停止后可用断言。 |
| `e2e/route-artifacts.spec.ts` | 产物或文件界面 | 工具仅生成输入或产物；实际检查是独立产物栏/文件树/文件预览/PDF来源/最终assistant/文件字节，无隐藏工具体读取。 |
| `e2e/run-budget.spec.ts` | 补适配 | 两组多轮 send 均展开新过程；保留轮数/token/未知缓存限制与真实排空断言。 |
| `e2e/schedule.spec.ts` | 外层正文或其他界面 | 实际检查为独立协作总览/交接/回执/任务卡/设置/最终正文或文件/请求证据，无隐藏工具体读取。 |
| `e2e/science-acceptance.spec.ts` | 流水线独立证据 | 检查协作/流水线独立卡片及磁盘team/receipt/输入输出/请求，不依赖父ToolRow挂载。 |
| `e2e/science-batch.spec.ts` | 流水线独立证据 | 检查协作/流水线独立卡片及磁盘team/receipt/输入输出/请求，不依赖父ToolRow挂载。 |
| `e2e/science-incremental.spec.ts` | 流水线独立证据 | 检查协作/流水线独立卡片及磁盘team/receipt/输入输出/请求，不依赖父ToolRow挂载。 |
| `e2e/science-parallel.spec.ts` | 流水线独立证据 | 检查协作/流水线独立卡片及磁盘team/receipt/输入输出/请求，不依赖父ToolRow挂载。 |
| `e2e/science-pipeline.spec.ts` | 流水线独立证据 | 检查协作/流水线独立卡片及磁盘team/receipt/输入输出/请求，不依赖父ToolRow挂载。 |
| `e2e/script-preview.spec.ts` | 产物或文件界面 | 工具仅生成输入或产物；实际检查是独立产物栏/文件树/文件预览/PDF来源/最终assistant/文件字节，无隐藏工具体读取。 |
| `e2e/script-reading.spec.ts` | 产物或文件界面 | 工具仅生成输入或产物；实际检查是独立产物栏/文件树/文件预览/PDF来源/最终assistant/文件字节，无隐藏工具体读取。 |
| `e2e/selection-chat-actions.spec.ts` | 专门验证折叠交互 | 在同一owner内手动展开、收起并选择工具/思考原文；搜索/选择跳转的自动展开是原测试目标。 |
| `e2e/session-search.spec.ts` | 补适配 | 两个Cox用例先展开 main 第0过程后保留工具计数；跳转后的展开/命中/视野/高亮断言不改。 |
| `e2e/session-when.spec.ts` | 外层正文或其他界面 | 只检查侧栏运行时间/状态与最终答复，无工具卡读取。 |
| `e2e/side-session.spec.ts` | 已有显式展开 | 原测试在main/side对应owner的工具断言前已有外层过程展开，当前无需重复修改。 |
| `e2e/skill-retrieval.spec.ts` | 已有显式展开 | 读取use_skill详情前已有外层展开；技能读取摘要是独立转录条目。 |
| `e2e/stick-to-bottom.spec.ts` | 合成DOM或遮罩 | 手工插入的合成.tool只测试滚动，不由ConversationView折叠管理。 |
| `e2e/subagent.spec.ts` | 已有显式展开 | 原测试在main/side对应owner的工具断言前已有外层过程展开，当前无需重复修改。 |
| `e2e/subagent-guidance.spec.ts` | 外层正文或其他界面 | 直接检查收到的模型工具注册描述/参数，无工具DOM读取。 |
| `e2e/subagent-host-receipt.spec.ts` | 外层正文或其他界面 | 实际检查为独立协作总览/交接/回执/任务卡/设置/最终正文或文件/请求证据，无隐藏工具体读取。 |
| `e2e/subagent-polish.spec.ts` | 独立子面板 | SubagentPane直接渲染ToolRow，没有ResponseProcessView；工具结果/失败/实时控制原断言无需外层helper。 |
| `e2e/subagent-steering.spec.ts` | 独立子面板 | SubagentPane直接渲染ToolRow，没有ResponseProcessView；工具结果/失败/实时控制原断言无需外层helper。 |
| `e2e/subagent-view.spec.ts` | 已有显式展开 | 父区隔离负断言之前已有显式展开与父工具正断言；其他工具检查均在SubagentPane。 |
| `e2e/task-arrangement-layout.spec.ts` | 外层正文或其他界面 | 实际检查为独立协作总览/交接/回执/任务卡/设置/最终正文或文件/请求证据，无隐藏工具体读取。 |
| `e2e/task-contract.spec.ts` | 外层正文或其他界面 | 实际检查为独立协作总览/交接/回执/任务卡/设置/最终正文或文件/请求证据，无隐藏工具体读取。 |
| `e2e/task-workspace.spec.ts` | 外层正文或其他界面 | 实际检查为独立协作总览/交接/回执/任务卡/设置/最终正文或文件/请求证据，无隐藏工具体读取。 |
| `e2e/team.spec.ts` | 已有显式展开 | 原测试在main/side对应owner的工具断言前已有外层过程展开，当前无需重复修改。 |
| `e2e/terminal-assistance.spec.ts` | 终端界面 | 检查PTY/xterm文本或terminal snapshot；ConversationView外层过程不会包住终端行。 |
| `e2e/terminal-cli-interaction.spec.ts` | 终端界面 | 检查PTY/xterm文本或terminal snapshot；ConversationView外层过程不会包住终端行。 |
| `e2e/terminal-context-return.spec.ts` | 终端界面 | 检查PTY/xterm文本或terminal snapshot；ConversationView外层过程不会包住终端行。 |
| `e2e/thinking.spec.ts` | 专门验证折叠交互 | 原用例明确检查过程头/折叠及真实点击展开；提前强制展开会改变原检查的场景。 |
| `e2e/thinking-process-ui.spec.ts` | 专门验证折叠交互 | 原用例明确检查过程头/折叠及真实点击展开；提前强制展开会改变原检查的场景。 |
| `e2e/thinking-progress.spec.ts` | 专门验证折叠交互 | 原用例明确检查过程头/折叠及真实点击展开；提前强制展开会改变原检查的场景。 |
| `e2e/tool-changes.spec.ts` | 产物或文件界面 | 工具仅生成输入或产物；实际检查是独立产物栏/文件树/文件预览/PDF来源/最终assistant/文件字节，无隐藏工具体读取。 |
| `e2e/tool-collapse.spec.ts` | 已有显式展开 | 原测试在main/side对应owner的工具断言前已有外层过程展开，当前无需重复修改。 |
| `e2e/tool-elapsed.spec.ts` | 已有显式展开 | 原测试在main/side对应owner的工具断言前已有外层过程展开，当前无需重复修改。 |
| `e2e/tool-group.spec.ts` | 专门验证折叠交互 | 明确验证关闭时0条工具、点击后3条及2失败；不得预先强行展开。 |
| `e2e/tool-selection.spec.ts` | 外层正文或其他界面 | mock-tool-selection.mjs 将工具结果复制进最终assistant正文；.turns文本断言不依赖隐藏ToolRow。 |
| `e2e/ui-refresh-preview.spec.ts` | 产物或文件界面 | 工具仅生成输入或产物；实际检查是独立产物栏/文件树/文件预览/PDF来源/最终assistant/文件字节，无隐藏工具体读取。 |
| `e2e/unified-response-process.spec.ts` | 专门验证折叠交互 | 过程头状态、折叠、键盘/点击展开、停止与终端Tab详情均已有明确交互。 |
| `e2e/visual.spec.ts` | 合成DOM或遮罩 | tool-elapsed只作为截图动态遮罩，无对其存在/状态的前置断言。 |
| `e2e/visual-file-preview.spec.ts` | 产物或文件界面 | 工具仅生成输入或产物；实际检查是独立产物栏/文件树/文件预览/PDF来源/最终assistant/文件字节，无隐藏工具体读取。 |
| `e2e/waiting.spec.ts` | 外层正文或其他界面 | waiting、过程头brain图标、最终assistant正文和队列；没有工具体读取。 |
| `e2e/web-link.spec.ts` | 外层正文或其他界面 | 链接与weblink卡来自assistant正文，验证WebContentsView标题。 |
| `e2e/workspace-menu.spec.ts` | 外层正文或其他界面 | 实际检查为独立协作总览/交接/回执/任务卡/设置/最终正文或文件/请求证据，无隐藏工具体读取。 |
| `e2e/workspace-ui-polish.spec.ts` | 补适配 | 中/英各自 main 第0过程；保留running与待发条布局/四项操作检查。 |

额外交叉检查：

| 文件 | 未改原因 |
| --- | --- |
| `e2e/analysis-delivery.spec.ts` | 默认交付mock；最终assistant、交付表和磁盘输出。 |
| `e2e/delivery-copy-replacement.spec.ts` | 默认交付mock；最终assistant与交付复制/替换。 |
| `e2e/delivery-table-parser.spec.ts` | 默认交付mock；最终assistant与交付表。 |
| `e2e/delivery-log-encoding.spec.ts` | 默认交付mock；最终assistant和磁盘编码。 |
| `e2e/code-editor.spec.ts` | 默认脚本生成mock；独立产物与代码编辑器。 |
| `e2e/code-editor-ai.spec.ts` | 编辑器AI请求/审阅/保存；直接kernelOutput图片不属于tool折叠体。 |
| `e2e/code-editor-runtime.spec.ts` | 编辑器执行和外层kernelOutput；不是父tool条目。 |
| `e2e/desktop-notify.spec.ts` | 默认慢跑/子agentmock；通知记录、标题、独立chip与最终正文。 |
| `e2e/subagent-control-scroll.spec.ts` | 子任务chip和SubagentPane的纠偏/续问/布局。 |
| `e2e/subagent-entry-return.spec.ts` | 子任务chip、SubagentPane结果、返回清单和原正文。 |
| `e2e/subagent-steering-epoch.spec.ts` | 子任务chip和SubagentPane纠偏代次，没有父工具体读取。 |
| `e2e/bot-collaboration.spec.ts` | 默认Bot协作mock；Bot团队对话、成员总览和文件物证。 |
| `e2e/kernel-session.spec.ts` | 直接笔记本运行，外层kernelOutput不被responseProcesses收集为工具。 |
| `e2e/agent-browser.spec.ts` | agent旁观独立空态及网页标签，没有执行模型工具。 |
| `e2e/skill-discovery.spec.ts` | 技能设置/导入详情，不是模型工具执行。 |

## Electron 验证

`process-followup-electron-20261212` 在重建的 d81 / 8.57 产物上完整运行 13 文件的 59 个用例：59 passed、0 failed、0 skipped、0 flaky，命令 exit 0，用时 173.89 秒。源头为 d81 加本次 test-only 差异；无运行中修改。私有 HOME/配置/数据库/Jupyter 路径保持隔离，命令仅通过 `PYTHONPATH=/Users/liuyue/Library/Python/3.9/lib/python/site-packages` 只读加载现有依赖，并设置 `PYTHONDONTWRITEBYTECODE=1` 与 CLT `DAWN_TEST_PYTHON`。

日志、Playwright JSON 和命令收据为审计目录下 `process-followup-electron-20261212.*`；运行结束后桌面锁已释放。此结果覆盖本次修改的全部 spec，完整普通门仍由后续合并后的干净版本执行。
