# 短窗 PDF 的有效预览预算

真实截图 `panel-layout-dark.png` 显示：整页适配后页面仍可只剩 1px，工具栏显示 0%。根因在 FilesView 只给整个预览 96px，而 PDF 现在还有标题、阅读工具栏、状态栏和 viewport padding。原 inside(canvas) 断言不能代表可读性。

## 方案与边界

保留当前 fit 算法。按自然固定控件尺寸与 CSS 盒模型求 PDF 最低预览高：96px 页面内容 + viewport 上下 padding/border + PDF 标题（含 margin）/阅读工具栏/搜索栏/状态栏 + 预览/中间容器 padding/border。不能由已被压扁的 preview/body 矩形反推 chrome。非 PDF 继续使用原 96px 预览预算。

同一 previewMinimumHeight 用在 bodyMinimum、树高 clamp 和 SideSash max。窄布局树与预览预算相加，宽布局取较大者；扣除实际 grid row-gap 与容器 padding。短窗先限制已有可滚动的 files-where 高度，再临时减小树高，树至少保留完整一行和盒模型；不向 atom/localStorage 写回临时 clamp。显式拖动仍保存用户选择，换图、还原大窗口、展开阅读保持原合同。

ResizeObserver 监听实际固定 chrome 与 viewport/preview，MutationObserver 监听预览加载、搜索栏和状态文字变化；effect 亦随预览开关和 content.kind 更新。HTML hidden/display:none、absolute/fixed 不计正常流；visibility:hidden 仍保留正常流预算。地址/动作区沿用 overflow:auto，导航不隐藏。传输保留首任务进度线自然最低需求与 tight 整体滚动机制；空间不足时进度及操作必须能通过真实滚动到达。

若恢复页高/scale 下限，仍会裁切页面；若仅提高固定 outer height，又会随搜索栏/主题/字号变化失效，因此均不采用。

## 验收

真实 Electron 先提交测试：初始/翻页/缩窗/暗色 actual basecanvas >=80px，viewport clientHeight >=120px；新增 PDF + 展开传输 + 1280x650dark 组合，检查完整目录行、滚动工具栏可操作、首任务进度完整可达、原树高偏好不改写。保留原全部 tree ratio/image/drag/toolbar 边界断言。

定向 FilesView allocation 组件测试补 raw tree 偏好、image/PDF/加载切换、动态搜索 chrome、gap、宽布局、传输预算。jsdom 只证明预算决策；根任务独占 Electron 实际 red/green。最终 replay 扩至 upload-experience、file-navigation、preview-header-alignment、preview-collapse、script-reading、directory-transfer、single-file-download 全文件。

后续真实组合诊断发现最低区总高 423.148px 大于实际 402.453px，差 20.695px。FilesView 普通 PDF 标题去掉上下 16px padding 和底部 8px margin，保留 32px 操作，节省 24px；expanded、图片和文本不受此规则影响。实际三场景 green 与完整几何见 `docs/reviews/2026-12-12-pdf-compact-head-review.md`。
