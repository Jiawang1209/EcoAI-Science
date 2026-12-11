# PDF Short Window Budget Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans task by task. 本授权子任务直接执行，不再分派。

**Goal:** 短窗与展开传输共存时保留有效 PDF 页面，保护导航、目录、用户树高偏好与传输可达性。

**Architecture:** 在现有 FilesView 测量 effect 中测自然 PDF chrome，统一动态预览预算，沿用现有 toolbar/transfer 滚动机制。

**Tech Stack:** React, TypeScript, ResizeObserver/MutationObserver, Vitest/jsdom, 主任务独占的 Electron。

- [x] 单独提交 `e2e/panel-preview-layout.spec.ts` 四处 actual basecanvas >=80、viewport >=120 回归（df464987）；根任务真实 red 已收到 page=1。
- [x] 单独提交 `e2e/upload-experience.spec.ts` PDF + 展开传输 + 短窗组合（fd476368），交根任务独占真实 red。
- [x] 新增 `tests/ui/files-preview-budget.test.tsx`，用真实 FilesView 与测量环境验证有效 viewport、偏好保持、动态 chrome、gap、wide/transfer；运行定向 red 并保存证据。
- [x] `src/ui/files.tsx` 测量 previewMinimumHeight，加入 container padding/grid gaps；同一预算用于 bodyMinimum、clampFileTree、短窗 fallback 与 SideSash max。
- [x] 监听 PDF 加载/搜索栏/chrome 尺寸，保持已有 toolbar 自滚动及 transferTight 机制。
- [x] 定向 Vitest、typecheck、私有 build；更新 CLAUDE/设计扫描，写 review 说明真实 Electron 待根任务验收及受影响 7 specs。
- [x] 提交独立 fix commit，报告 HEAD，不运行 Electron/kernel/全 Node、不写 main/final worktree。

根任务后续将 Electron 锁明确授予作者，只授权私有树的 panel+combo 实际 debug：

- [x] 增加 root/grid/direct children/PDF ancestors/chrome/transfer 几何，真实复现组合 red（`pdf-budget-debug-01`）。
- [x] 根据 423.148px >402.453px 的真实差额，以限定普通文件 PDF 标题的紧凑留白节省 24px，保留 32px 操作，阈值不变。
- [x] 私有实际 panel+combo 3/3 green、定向 133 tests/typecheck/build，提交候选后复跑同三项 clean gate，把 Electron 锁明确交回根任务。
