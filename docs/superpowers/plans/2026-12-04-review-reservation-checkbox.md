# Review reservation checkbox plan

**Goal:** 审阅预留checkbox保持紧凑并与标签同排，保留预算保存、版本和重开状态。

**Architecture:** 仅给.run-budget checkbox及其label补局部CSS；真实Electron通过公有UI/IPC验证几何、点击/键盘、limits和恢复。不改运行逻辑。

**Tech Stack:** CSS, React, Playwright/Electron, existing RunBudgetPanel/Workbench.

- [x] 旧版实际几何红例7.38s：328.5/228.5px；保存/重开/0模型及原文件保持，63项合同基线通过。
- [x] 两条局部CSS后实际三状态16×16；63相关项、4实际桌面/6正常退出通过；补强尺寸下限/垂直相交后新例7.72s再次通过。
- [x] 类型/完整构建/凭据扫描和独立复核通过；实际macOS arm64，不宣称真实供应商/跨平台；分步提交。
- [x] 五次提交以8c26fa43合本地main，树18c7e447与49b92aee一致；main63项、类型/完整重建/凭据扫描、最终完整4实际桌面（6正常退出）及生产指纹/私有清理对账通过。更新完整矩阵；总goal active。
