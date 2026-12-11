# PDF 普通文件预览整页适配

## 问题与证据

`d637e76c` 把旧 `PdfCanvas` 迁移到统一阅读器后，`fitContainer` 只保留在测量 effect 的依赖里，默认 fit 固定为 width。旧实现对宽高取较小比例。真实 Electron 回归 `panel-preview-layout.spec.ts:20` 在 canvas 边界断言失败，截图中 A4 页底被裁掉；不能通过放宽几何断言解决。

现有证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/comprehensive-recheck-20261211/final-normal-verified.log`，对应 artifacts 内的 panel-preview-layout 失败截图。

## 设计

- 没有用户选择时，`fitContainer && !expanded` 默认整页，展开阅读与非容器阅读器默认宽度。
- fit 状态保存可选的显式选择，实际模式为 `explicitFit ?? (fitContainer && !expanded ? 'page' : 'width')`。不通过 effect 在展开、重渲染或会话切换时覆盖它。
- 适应宽度/整页菜单仍将 zoom 设为 1；手动放大/缩小先固定当时的 fit 模式再改变倍率，避免随后展开时意外换基准。
- 整页比例使用 viewport 的 `clientWidth/clientHeight` 减去双侧 12px padding；clientWidth 已扣除 scrollbar。去掉 180px 页高及 0.1 倍比例下限对整页模式的强制溢出，剩余尺寸用 1px 防止非正比例。宽度阅读保持原有最小宽度和比例行为。
- 阅读记录里的 page、zoom 倍率和同一 reader 的挂载生命周期不变；不新增持久化字段、协议或依赖。

直接把所有默认模式设为 page 会改变展开阅读体验；在展开 effect 内强制 setFit 会覆盖用户选择，因此均不采用。

## 验证与边界

定向组件测试使用真实 PdfReader、PdfPage、阅读记录 hook 和菜单交互，只替代 jsdom 缺少的 PDF 解码/绘制与测量。覆盖普通预览、展开/还原、显式 fit、手动 zoom、已保存倍率/页码、短/窄 viewport 和 ResizeObserver。

Electron 原合同保留树高比 >1.8、PDF 页及工具栏边界、翻页、图片、拖动、缩窗和暗色；工具栏 selector 改为当前 `.pdf-reader-toolbar`，增加翻页和缩窗后的 PDF 边界断言。主任务独占 Electron，本分支只运行定向 Vitest、typecheck 和私有构建，真实几何验收交回主任务，不声称全套通过。
