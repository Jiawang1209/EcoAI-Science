# Session scrollbar hit implementation plan

**Goal:** 根据真实事件/几何定位滚轮失败，保留主侧对齐/留白/输入自动高度及完整会话操作合同。

**Architecture:** 先保持生产实现，旧用例复现与只读命中/事件探针区分根因；仅修对应最小层。使用实际鼠标、滚轮和DOM读取，禁止替换原生滚动/注入布局。

**Tech Stack:** Electron, Playwright, TypeScript, existing use-stick-to-bottom/ThreadGutter.

- [x] 当前main原样重建后复现181.5保持；探针证明旧坐标命中外层turns/右坞，当前原生gutter真实滚动有效；所有私有根清理。
- [x] 同步既有网格动画、当前坐标与命中断言；保留原全部行为断言、容差和经典gutter点。无生产修改。
- [x] 15项真实桌面、类型/初始完整构建/凭据扫描通过，独立复核无P0/P1/P2；实际gutter=11，未声称真实OS模式切换。
- [x] 三次提交以6f22d85e合本地main，树37a35798与513369f4一致；main类型/完整重建/凭据扫描及15真实桌面通过，15正常退出、私有根删除，5生产指纹与旧红例一致。继续完整矩阵，总goal active。
