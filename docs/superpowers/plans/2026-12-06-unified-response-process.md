# Unified response process implementation plan

> 使用 superpowers:executing-plans 按顺序执行；已有用户授权按项本地合并。审查者仅只读审查。

**Goal:** 对齐本地 DAWN 950bab6b 的回复模型快照与统一可折叠过程。

**Architecture:** 协议/历史记录身份和按工具锚定的思考片段；纯分组函数与共享 UI 组件呈现对话；CLI 身份节点与有界 OSC 装饰呈现两个终端。

**Tech Stack:** TypeScript、React、Vitest、xterm、Playwright/Electron。

## 1. 基线与行为红测
- [x] 从参考 `950bab6b` 提取新增 `tests/{workbench/response-process-events,runtime/response-identity-history,cli/response-process}.test.ts`，逐项阅读后使用共享隔离环境运行。缺失 API 错误单独记录，不计行为红测。
- [x] 对已有入口增加协议字段、历史恢复、CLI 折叠/长记录断言，观察实际行为失败；记录旧行为及既有控制。
- [x] 新 UI 分组测试在模块尚不存在时只记录加载错误，接入后检查各行为。

## 2. 协议、事件、历史
- [x] 精确应用参考差量 `src/{protocol/events,runtime/types,runtime/history,workbench/restored-items,workbench/backend,workbench/events,ui/state/transcript-slot}.ts`，保留 EcoAI 更强修复。
- [x] `src/protocol/version.ts` 添加 8.53 说明并更新相关协议断言；运行 node 事件/历史/协议与 UI slot 相关测试，通过后提交。

## 3. 对话与终端
- [x] 新增 `src/ui/{response-process.ts,response-process-view.tsx,terminal-model-decoration.ts}`；应用 `views.tsx`、`terminal.tsx`、`styles.css` 与 `i18n/en.ts` 对应差量。
- [x] 保留有证据的累计时长；测试思考片段顺序、缺失锚点、失败折叠、正文搜索、纯回答与手动展开。
- [x] 应用 `src/cli/{agent,context,desktop-client,desktop-host,tui,tui-transcript}.ts` 对应差量，含 950 长记录身份保留；OSC 验证坐标/数量/字符串边界及 resize/normal/dispose 清理。
- [x] 运行 CLI/UI 回归、typecheck、security、build；失败先调查原因再改，检查与编辑严格串行。

## 4. 实际运行
- [x] 只为过程时序给共享 `scripts/mock-inference-server.mjs` 与 `e2e/fixtures.ts` 增加 thinkingBeforeTools；参考 `e2e/unified-response-process.spec.ts` 使用 EcoAI 品牌与外部截图目录。
- [x] 适配已有思考/身份/搜索/工具组用例的新呈现，保留原行为断言；不得删除测试来掩盖回归。
- [x] 隔离 Electron 实际验收聊天、dock/home 终端、动画/暗色窄屏、工具双层开关、答案搜索和保留草稿；检查截图。

## 5. 集成与资源关闭
- [x] 独立只读审查实际差异和证据，处理发现并重验，提交实现和验收报告。
- [x] 本地 main fast-forward 合并，再跑相关检查和实际 Electron；固定旧来源池重新计算实际改动行，单独记录参考增量。
- [x] 提交本地验收与 ledger；不推送/发布。
- [x] 还原 audit 附着、归档特性树，确认路径与 Git worktree 消失而分支保留；关闭自有临时资源。
