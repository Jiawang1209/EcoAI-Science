# Session scrollbar hit implementation plan

**Goal:** 根据真实事件/几何定位滚轮失败，保留主侧对齐/留白/输入自动高度及完整会话操作合同。

**Architecture:** 先保持生产实现，旧用例复现与只读命中/事件探针区分根因；仅修对应最小层。使用实际鼠标、滚轮和DOM读取，禁止替换原生滚动/注入布局。

**Tech Stack:** Electron, Playwright, TypeScript, existing use-stick-to-bottom/ThreadGutter.

- [ ] 当前main源码重建，原始用例复现与私有清理；采集旧/现坐标、命中和事件，判断根因。
- [ ] 根据证据补相应合同/修复，旧反例或旧验收错误保留；完整断言不弱化。
- [ ] 相关真实桌面及必要类型/构建/凭据扫描、独立复核；记录实际边界。
- [ ] 分步提交合本地main、树/源码/验收对账；继续完整矩阵，总goal active。
