# PDF Preview Fit Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task by task. 本分支由已获授权的修复子任务直接执行，不再分派 agent。

**Goal:** 恢复普通文件 PDF 默认整页预览，同时保留展开阅读的宽度默认、用户选择和阅读记录。

**Architecture:** 在现有 PdfReader 内区分可选显式 fit 与上下文默认，不增加组件或协议。整页使用真实 viewport 内容区；既有 PdfFilePreview portal 保持挂载。

**Tech Stack:** React, TypeScript, Vitest/jsdom, Playwright/Electron（由主任务独占）。

---

### Task 1: 组件回归测试与 red

**Create:** `tests/ui/pdf-reader-fit.test.tsx`

- [x] 用真实阅读器和菜单验证 collapsed 默认页高 `clientHeight - 24`、展开页宽 `clientWidth - 24`、非 fitContainer 默认宽度。
- [x] 覆盖显式 fit、zoom 点击后的展开还原、已保存 page=2/zoom=1.5、短窗和窄区 ResizeObserver。
- [x] 运行 `HOME=/Users/liuyue/.codex/worktrees/pdf-preview-fit node node_modules/vitest/vitest.mjs run --project ui tests/ui/pdf-reader-fit.test.tsx`，保存 red 日志并确认失败是当前默认宽度和尺寸下限所致。

### Task 2: 最小实现与 green

**Modify:** `src/ui/pdf-reader.tsx`

- [x] 将 `[fit,setFit]=useState<'width'|'page'>('width')` 改为可选 explicitFit，实际 `fit=explicitFit??(fitContainer&&!expanded?'page':'width')`。
- [x] 整页比例为 `Math.min(Math.max(1,box.width-24)/w,Math.max(1,box.height-24)/h)*zoom`；宽度模式保留原最小值。
- [x] 缩放菜单在更新倍率前调用 `setFit(fit)` 固定当前基准；fit 菜单仍重置倍率至 1。
- [x] 重跑定向组件测试，连同现有 PDF page、gallery 和设计契约测试验证。

### Task 3: Electron 合同与文档

**Modify:** `e2e/panel-preview-layout.spec.ts`, `tests/ui/design-contract.test.ts`, `CLAUDE.md`

- [x] 仅把旧工具栏 selector 改为 `.pdf-reader-toolbar`，保留全部几何合同并补翻页/缩窗后边界。canvas selector 独立修复由主任务集成。
- [x] 为工具栏选择器与几何合同加扫描，写入 CLAUDE 设计纪律。
- [x] 运行 `node node_modules/typescript/bin/tsc --noEmit` 和私有 `npm run build`，不写主仓 dist，不启动 Electron/kernel/全 Node 测试。
- [x] 写 `docs/reviews/2026-12-12-pdf-preview-fit-review.md` 记录 red/green、证据、限制；提交修复，将 HEAD 和待真实 Electron 验证范围交回主任务。
