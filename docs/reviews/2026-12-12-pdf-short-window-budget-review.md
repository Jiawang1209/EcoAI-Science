# 短窗 PDF 有效高度修复

## 根因与范围

基线 `d91ef3ee38757351b16839ea121282377f7ef258` 已恢复整页适配，但真实 `1280x650` 暗色截图仍出现 0%/1px 页面。FilesView 给整个预览只留 96px，忽略新 PDF 阅读器标题、工具栏、状态栏和 padding。inside(canvas) 在这种情况下仍为 true，不能作为可用性结论。

先提交两笔纯测试，生产代码保持基线不变：

- `df4649878328d9e1c19e3ffc715bc0cf498d4752`：普通/翻页/短窗/暗色四处增加 actual basecanvas >=80px、viewport >=120px。
- `fd4763685c32102bb17da2e47af87300d9049895`：真实 fake-SSH 上传 PDF，展开传输，1280x650 暗色，额外检查完整树行、滚动可达的刷新/传输操作、首任务进度线和原树高偏好。

根任务独占运行两次真实 Electron red，本子任务读取其日志和截图：

- `pdf-height-real-red.log`：1 pass / 1 fail；短窗 actual page 1px，持续未达到 80px。
- `pdf-transfer-height-real-red.log`：组合 geometry predicate 未满足；尚未走到 toolbar/progress 断言，不能声称这两项已通过。

## 实现

生产代码仅修改 `src/ui/files.tsx`。不恢复 PDF page/scale 下限。

- 96px 页面内容加上实际 viewport 到预览容器路径上的 padding/border/margin，以及直接正常流 PDF 标题、阅读工具栏、搜索栏、状态栏，得到 previewMinimumHeight。计量独立于已被压扁的 body/preview 矩形。absolute/fixed、HTML hidden/display:none 不参与；visibility:hidden 保留正常流占高，并有单独 red/green 回归。
- 相同预算用于 bodyMinimum、clampFileTree、短窗显示树高和 SideSash max；窄布局树与预览相加，宽布局取较大者。扣除容器 padding 和显式 grid row gaps。
- 现有 files-where 的 max-height/overflow:auto 为预览让出空间，至少保留完整树行及可触达拖动条；临时树高不写回 atom/localStorage。图片继续使用原 96px 预算。
- 保留现有首任务 progress 的 detailMinimum 与 transferTight 外层滚动机制，未隐藏操作或导航。
- ResizeObserver 监测实际 chrome、viewport、preview、父容器，MutationObserver 监测预览加载/搜索/状态变化；预览开关、readingExpanded 和 content.kind 改变会重建测量。组件测试确认多轮观察后稳定、浮动工具不改变预算。
- 组合 E2E 的 geometry 在 finally 中落 JSON，失败也保留具体数值。

## 本子任务实际验证

证据根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/comprehensive-recheck-20261211/`；新增证据子目录 `pdf-preview-fit/short-window/`。

| 检查 | 结果 | 证据 |
|---|---|---|
| 组件最终基线 red | 10 项中 7 项失败，3 项浮层稳定性原已满足；手调后有效 viewport 模型为 -2px | `red-final-allocation.log` |
| 分配组件 green | 最终 10 项通过；真实 FilesView/Sash，替代 jsdom 布局和预览绘制 | `green-targeted.log` |
| 扩展定向 UI green | 13 文件、223 项通过，无跳过 | `green-targeted.log` |
| TypeScript | exit 0 | `typecheck.log` |
| 私有完整构建 | exit 0；已有 chunk 体积与 PDF.js 混合导入警告保留 | `build.log` |

分配组件覆盖手调树高后缩窗和回大窗、图/PDF/加载切换、新增搜索栏、父宽/chrome 尺寸变化、观察收敛、absolute/fixed/hidden 浮层、宽布局及展开传输。正常组件/阅读器/图库/阅读记录、FilesView 导航/收起、上传/传输及右坞契约也包含在 223 项中。

所有命令在 `/Users/liuyue/.codex/worktrees/pdf-preview-fit/EcoAI-Science` 执行，HOME 为其父目录：

```sh
env HOME=/Users/liuyue/.codex/worktrees/pdf-preview-fit node node_modules/vitest/vitest.mjs run --project ui tests/ui/files-preview-budget.test.tsx tests/ui/pdf-reader-fit.test.tsx tests/ui/pdf-gallery-crop.test.tsx tests/ui/pdf-page-resources.test.tsx tests/ui/pdf-reading-record.test.tsx tests/ui/design-contract.test.ts tests/ui/preview-collapse.test.tsx tests/ui/files-root-context.test.tsx tests/ui/files-browser-paths.test.tsx tests/ui/upload-experience.test.tsx tests/ui/transfer-batches.test.tsx tests/ui/file-navigation-state.test.tsx tests/ui/right-dock.test.ts
env HOME=/Users/liuyue/.codex/worktrees/pdf-preview-fit node node_modules/typescript/bin/tsc --noEmit
env HOME=/Users/liuyue/.codex/worktrees/pdf-preview-fit npm run build
```

## 待根任务真实验收

本子任务未运行 Electron、真实 kernel 或全 Node，未修改 final worktree/main/dist 或正式 App 数据，未合 main/push/release。jsdom 预算测试不代表实际 CSS 几何已通过。根任务需独占复测 panel 与 PDF+transfer 组合的有效页高、完整树行、地址/操作滚动可达、首 progress 完整可见，并审查短窗/暗色截图。

由于共享 FilesView 工具栏与传输预算改变，最终真实 replay 在原 17 文件外补全以下 7 文件，共 24 文件：`upload-experience.spec.ts`、`file-navigation.spec.ts`、`preview-header-alignment.spec.ts`、`preview-collapse.spec.ts`、`script-reading.spec.ts`、`directory-transfer.spec.ts`、`single-file-download.spec.ts`。无需扩大到全部 remote-connections。
