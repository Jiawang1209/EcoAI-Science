# Review reservation checkbox plan

**Goal:** 审阅预留checkbox保持紧凑并与标签同排，保留预算保存、版本和重开状态。

**Architecture:** 仅给.run-budget checkbox及其label补局部CSS；真实Electron通过公有UI/IPC验证几何、点击/键盘、limits和恢复。不改运行逻辑。

**Tech Stack:** CSS, React, Playwright/Electron, existing RunBudgetPanel/Workbench.

- [ ] 构建旧版并保存真实窄/宽几何红例；确认保存/重开/0模型和输入保持；原预算相关合同基线。
- [ ] 两条局部CSS修复；新增桌面绿、既有预算/审阅预留相关检查及实际准入/取消回归。
- [ ] 类型/完整构建/凭据扫描与独立复核，保留实际平台边界；分步提交。
- [ ] 合本地main、树/生产指纹及main复验，更新完整矩阵；总goal active。
