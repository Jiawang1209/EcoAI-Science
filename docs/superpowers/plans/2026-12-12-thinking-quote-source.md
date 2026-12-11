# Thinking Quote Source Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking. 本任务已由主任务指定当前 agent 独立执行，不再委派。

**Goal:** 吸收思考 turn 后引用仍定位原片段，且不跨会话或响应猜测文字。

**Architecture:** 协议分段保存有界 sourceTurnId；hub 保留来源；过程 DOM 保留来源，引用跳转先解析当前持有 turn，再定位具体片段。旧历史缺省兼容。

**Tech Stack:** TypeScript / React / Zod / Vitest / jsdom。

---

### Task 1: 有效红与协议契约

**Files:** tests/ui/thinking-progress.test.tsx、tests/workbench/events.test.ts、tests/protocol/events.test.ts。

- [x] 添加实际 hub 吸收、真实 DOM 选区及 requestSelectionQuoteSource 回归；使用相同文字的后片段和其他会话作为控制。
- [x] 运行 `node_modules/.bin/vitest run --project ui tests/ui/thinking-progress.test.tsx`，预期来源高亮断言失败，其余现有测试通过。
- [x] 添加 sourceTurnId 可省略/1..256/未知字段拒绝、旧历史/多次吸收/跨 user owner 的 Node 契约；定向运行并保存预期红日志。
- [x] 提交测试与规格计划。

### Task 2: 最小保留身份

**Files:** src/protocol/events.ts、src/workbench/events.ts、src/ui/response-process.ts、src/ui/response-process-view.tsx、src/ui/views.tsx。

- [x] 协议字段使用 `sourceTurnId: z.string().min(1).max(256).optional()`。
- [x] hub 新片段记录 `sourceTurnId: id`；吸收保留已有来源并为旧片段回填 `sourceTurnId: segment.sourceTurnId ?? 旧.id`；只在最后 user turn 或已说出正文的 agent turn 之后寻找候选；超过 256 字符的旧来源保留原位而不截断。
- [x] UI 过程 entry 透传来源；DOM 使用 `entry.sourceTurnId ?? entry.turnId`。引用按来源解析唯一当前持有 turn，使用真实 ID 放预算、开过程；只有唯一来源片段文本命中才滚动高亮。
- [x] 定向复跑 Task 1 的 Node/UI 测试直到绿，提交实现。

### Task 3: 边界与交接

**Files:** tests/ui/thinking-progress.test.tsx、docs/reviews/2026-12-12-thinking-quote-source-verification.md。

- [x] 增加恢复、截断、同文字歧义、缺失旧来源不得误跳控制；检查现有搜索、思考展开、追加保持通过。
- [x] 运行定向 UI/Node 与 `node_modules/.bin/tsc --noEmit`；完整输出保存至指定证据目录。
- [x] 自审 diff 与 git 状态，记录限制、测试数量、提交 HEAD 和完整改动路径；独立提交交接，不合 main、不 push。

### Task 4: 独立复查发现的多段正文回归

**Files:** src/ui/views.tsx、tests/ui/selection-conversation.test.tsx、e2e/selection-chat-actions.spec.ts。

- [x] 使用实际 Markdown DOM 和 Range，仅模拟 Chromium Selection.toString() 的布局换行；运行三个段落/列表/换行用例，预期红为段落来源高亮失败，另外两个控制通过。
- [x] 将直接唯一原 ID 路径的 `direct` 条件改为 `id === sourceId`，仍由滚到并高亮确认该条目 DOM 存在；吸收片段精确定位与歧义拒绝保持。
- [x] 写真实 Electron 跨段落、列表和 br 的 Selection/Range 用例，断言选区和 textContent 确实不同后，通过真实来源按钮回到原条目。遵循主任务约定，本 agent 不运行 Electron。
- [x] 运行六个相关 UI 文件及 tsc，保存红绿证据并交主任务运行新增 Electron case。
