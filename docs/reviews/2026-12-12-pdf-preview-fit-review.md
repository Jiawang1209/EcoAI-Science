# PDF 普通文件预览整页适配修复

## 根因与改动

基线：`4ebf7117f10d43b45d200fccb5b343a442022b23`，分支 `codex/pdf-preview-fit`。

`d637e76c` 用统一阅读器取代旧 PdfCanvas 时，容器宽高较小比例的预览语义丢失。`PdfReader` 默认 width，`fitContainer` 只出现在 ResizeObserver effect 依赖里。真实 Electron `panel-preview-layout.spec.ts:20` 的 canvas 整页边界断言失败，现有截图显示 A4 页底被裁掉。

修复限定在 `src/ui/pdf-reader.tsx`：

- 可选显式 fit 优先，否则 collapsed + fitContainer 默认 page，展开及其他阅读器默认 width。
- 手动放大/缩小固定点击时的 fit 基准，再改 zoom 倍率；展开/还原、重渲染、会话切换不覆盖显式选择。
- page 模式按 viewport clientWidth/clientHeight 减去 24px padding 后的可用空间计算，移除会导致溢出的 180px 高度及 0.1 最小比例。内容尺寸最低 1px 保持正比例。width 模式原最小值不变。
- 不修改 page/zoom 阅读记录、不新增协议、不重建 portal 或 reader。

Electron 测试只更新已移除的工具栏 selector 为 `.pdf-reader-toolbar`，并增加翻页和缩窗后的 PDF/工具栏边界；保留树高比 >1.8、图片、拖动、缩窗、暗色原断言。canvas selector 独立提交 `41bfeb9c54b73ee763c0ad7585554bf95441ab6e` 由主任务衔接，本分支不重复修改。

## Red → Green

证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/comprehensive-recheck-20261211/pdf-preview-fit/`。

| 检查 | 结果 | 证据 |
|---|---|---|
| 原有真实 Electron red | A4 页底裁切，inside(canvas) false；本子任务只读取日志与截图 | 上级 `final-normal-verified.log:4241` 及对应 artifacts |
| 首轮新组件 red | 12 项中 9 项失败；A4 页高 984.93，期望内容高 296；短区仍高 180 | `red-vitest.log` |
| 最终组件 red（暂恢复基线源文件，finally 恢复修复） | 13 项中 10 项失败，包括真实 portal 的展开/还原交互 | `red-final-fit-vitest.log` |
| 设计扫描 red | 当前工具栏边界 selector 缺失 | `red-contract-vitest.log` |
| 定向 PDF/阅读记录/设计扫描 green | 5 文件、149 tests 通过，无跳过 | `green-targeted-vitest.log` |
| TypeScript | exit 0 | `typecheck.log` |
| 私有 worktree 完整 build | exit 0；保留 chunk 体积及 pdfjs 混合导入警告 | `build.log` |

运行目录：`/Users/liuyue/.codex/worktrees/pdf-preview-fit/EcoAI-Science`，HOME 为其父目录，node_modules 链接主仓；未向主仓 dist 写入。

```sh
env HOME=/Users/liuyue/.codex/worktrees/pdf-preview-fit node node_modules/vitest/vitest.mjs run --project ui tests/ui/pdf-reader-fit.test.tsx tests/ui/pdf-gallery-crop.test.tsx tests/ui/pdf-page-resources.test.tsx tests/ui/pdf-reading-record.test.tsx tests/ui/design-contract.test.ts
env HOME=/Users/liuyue/.codex/worktrees/pdf-preview-fit node node_modules/typescript/bin/tsc --noEmit
env HOME=/Users/liuyue/.codex/worktrees/pdf-preview-fit npm run build
```

## 审阅与待验收范围

自行审阅确认：生产变更只有默认模式、实际整页可用尺寸和 zoom 点击基准；无 fit/zoom 重置 effect，无阅读记录写入结构变化。真实 PdfReader/PdfPage/Menu/reading-record hook 保留，仅替代 jsdom 缺少的 PDF 解码/绘制与 client 尺寸。组件测试覆盖 portal 同 reader/页节点保持、显式 fit、zoom、已保存 page=2/zoom=1.5、20–720px 宽/20–320px 高等可用区缩放。

jsdom 不能证明 CSS 或真实 Electron 几何。该子任务未启动 Electron、真实 kernel 或全 Node 套件，未合 main、push、release 或修改正式 App 数据。主任务需要将 canvas 测试选择器提交衔接到同一 production 候选后，独占复测全部相关 13 specs，并审查整页/工具栏、缩窗及暗色截图，再决定本地集成。
