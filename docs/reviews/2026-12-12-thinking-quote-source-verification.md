# 思考引用来源修复验证

日期：2026-12-12。基线：c9280d6d。分支：codex/thinking-quote-source。
工作树：`/Users/liuyue/.codex/worktrees/thinking-quote-source/EcoAI-Science`。

## 结果

修复 hub 吸收旧思考后引用丢失身份的问题。每个 thinkingSegments 片段保存一个 sourceTurnId（1..256 字符）；新片段赋值、旧片段吸收时补齐，已有来源不覆盖。UI 用当前真实持有 turn ID 扩大渲染预算及展开过程，用原来源 ID 定位具体片段并执行原有描边高亮和 scrollIntoView。跨 user/已发言响应不吸收，来源不存在或不唯一时明确失败；不同来源即使文字相同也不会误跳。

超过上界的旧 turn ID 保留原条目、不吸收，不截断成另一个身份。同一来源下多个同文片段无法区分时明确拒绝定位。这是安全边界，不声称可还原没有身份的历史来源。

## 红与控制证据

证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/comprehensive-recheck-20261211/thinking-quote-source/`。

- `quote-red-ui.log`：修复前真实 DOM 选区→添加引用→hub 吸收→请求来源，1 失败 / 6 通过；失败发生在原片段高亮断言。
- `quote-red-node.log`：修复前 4 失败 / 123 通过，覆盖来源、旧历史、owner 及协议。
- `quote-baseline-control.log`：将 5 个生产文件临时还原到 c9280d6d 并运行新增边界，9 失败 / 130 通过；随后完整恢复生产修改。
- `quote-bound-red.log`：上界保护实施前，超长旧 ID 保留断言失败（1 失败 / 85 跳过）。

## 最终定向验证

隔离环境为 HOME=`/Users/liuyue/.codex/worktrees/thinking-quote-source`、TMPDIR=`$HOME/tmp`、JUPYTER_CONFIG_DIR=`$HOME/jupyter`；这里的 HOME 仅为命令环境说明，未改变系统账户目录。

`quote-final-targeted.log`：10 文件、193 测试通过，覆盖 workbench/events、protocol/events、thinking-progress、selection-conversation、selection-actions、response-process、search-jump、conversation-search、transcript-slot 和 thinking-summary。原有展开、时间、搜索测试仍通过；追加测试保留 sourceTurnId。快照 JSON 解析恢复、缺失工具锚点、预算外来源、截断失效、重复来源歧义均覆盖。

`quote-final-typecheck.log`：`node_modules/.bin/tsc --noEmit` 无输出，退出 0。

## 自审及集成边界

未修改 protocol/version.ts，由主任务统一集成；没有新增协议操作。代码未改变分段展开选择键、时长计算或全文搜索定位实现。`git diff --check` 通过。

runtime/history.ts 既有设计明确不还原 thinking；本次恢复测试仅为已有分段的协议快照/hub.restore，不代表 App 重启后 pi 历史可恢复思考。未运行 build、Electron、浏览器或全量测试；真实布局、滚动及桌面验收由主任务继续。未合并 main、未 push、未触碰正式 App 数据和 main/dist。

## 独立质量复查跟进：多段正文引用

新增回归确认为直接原条目路径的 textContent 全文包含判断所致：Chromium Selection.toString() 会产生布局换行，合法多段引用与原 Markdown DOM textContent 不必相等。已将直接路径恢复为唯一原 ID 定位及原滚到并高亮行为；没有按文本寻找其它条目。吸收后思考仍要求精确片段，来源和同文歧义控制继续通过。

- `quote-multiblock-red.log`：修复前真实 Markdown DOM + Range，模拟布局选区字符串；段落用例在原条目高亮处失败，列表和 br 两项控制通过（1 失败 / 2 通过 / 6 跳过）。
- `quote-multiblock-green.log`：修正后 6 个相关 UI 文件、48 测试通过，包含 3 个多段/列表/br 新用例、吸收思考、相同文字归属、歧义拒绝及搜索保护。
- `quote-multiblock-typecheck.log`：最终 tsc 无输出，退出 0；`git diff --check` 通过。

新增真实 Electron 回归位于 `e2e/selection-chat-actions.spec.ts`，标题为 `locates the original reply after a real Chromium selection crosses paragraphs, list items and a line break`。该 case 使用模型固定 Markdown 回复、真实 Selection/Range 和来源按钮；先断言选区字符串与 textContent 确实不同，再断言原条目高亮且在视口内。此 agent 未运行 Electron，交主任务构建后执行。

未扩大 runtime/history 或协议范围；本次生产修改仅涉及 views.tsx 的直接来源分支。

## Root integration acceptance

Clean runtime HEAD 498bb8cecc6af2792da2d43cd012593c092a40a4: private complete build and TypeScript passed; protocol/workbench 3 Node files 133 tests passed. The optional fragment source metadata advances the protocol to 8.56.

Real Electron `thinking-source-desktop` passed 15/15 with zero skips, retries, failures or global errors. This includes capturing a quote while the original thought is still running, then locating it after the later tool/model turn absorbs it; the draft remains unchanged and no quote-source action submits a request. It also includes real Chromium selection across paragraphs/list items/br, plus existing conversation/terminal selection, thought expansion and compact process lifecycle/failure/interruption cases. Complete integrated regression is reported separately.
