# PDF 与展开传输共存的实际高度差额

## 真实诊断

在作者私有 worktree / HOME / TMPDIR、生产基线 `dcd8c594c35706b73744a810665a083bf4622d0a` 上，`pdf-budget-debug-01` 重现组合 red（28.1s）。仅增加测试几何采样，未改变生产代码。自然尺寸证明不是漏算网格间距，而是物理空间不足：

| 项目 | 实际 CSS px |
|---|---:|
| FilesView 总高 | 402.453 |
| 文件工具区最低高 | 43 |
| 完整目录行及盒模型 | 73 |
| 传输区滚动最低高 | 32 |
| PDF preview padding | 24 |
| PDF 标题高 + 底部 margin | 48 + 8 |
| 阅读工具栏 / 状态栏 | 43.148 / 32 |
| 目标 PDF viewport（含 24 padding） | 120 |
| 上述最低需求合计 | 423.148 |
| 实际缺额 | 20.695 |

失败时 grid 为 `43px 0px 73px 254.453px 32px`，PDF viewport=99px、页面=75px、inside=true。完整采样包含根网格、每个直接子项、PDF viewport 祖先、自然 chrome 及传输实际矩形、margin/padding/边框/overflow；失败也在 finally 保存。

## 最小修复

`src/ui/styles.css` 增加一条限定 FilesView 普通 PDF 的规则：标题 `padding-block:0; margin-bottom:0`，与已存在的 route PDF 紧凑标题方式一致。保留 32px 操作，节省 16px 上下 padding + 8px margin，共 24px，足以补 20.695px 差额。排除 `.pdf-reading-expanded`，不影响图片和文本。不改变 fit 算法、动态预算或 80px/120px 验收阈值。

## 实际 red → green

证据根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/comprehensive-recheck-20261211/`。

- `pdf-budget-debug-01`：真实组合 red，HEAD=dcd8c594，dirty 只有测试诊断采样。
- `pdf-budget-debug-02`：真实 panel 两项 + PDF/展开传输组合，共 3/3 pass（9.5s）；receipt 明确 HEAD=dcd8c594 与 CSS/诊断/CLAUDE 的 dirty 状态。
- green 组合实际 header=32px、padding/margin=0，viewport=121px、页面=97px、treeContent=31px=row31px；首任务进度线 height=5px / visible=5px。刷新和传输 summary 的滚动后 trial click 均通过，原树高偏好 600 保留。
- 目检 `pdf-budget-debug-02-artifacts/.../pdf-transfer-short-budget.png`：12% 整页可见，首任务进度线完整；普通/缩窗/暗色 panel 原几何合同也通过。
- `pdf-budget-debug-02-vitest`：3 定向文件、133 项通过；`...-typecheck` 与 `...-build` exit 0。保留已有 chunk 体积与 PDF.js 混合导入构建警告。

提交后的同三项 clean 候选复测单独保存于 `pdf-budget-final-receipt.json`、`pdf-budget-final.json` / `.log` 和 artifacts；以 receipt 的 actual HEAD/status 为准。runner 状态文件 `pdf-budget-author-worktree.json` 的 root/path 均指作者私有树，清除 PYTHONPATH/API keys；没有改 main/final worktree/正式数据，没有运行 kernel/全 Node，没有 push。

完整 24 文件 Electron 与全 Node/UI 验收仍由根任务执行，本次仅验证上述三个实际场景。
