# Schedule calendar validation implementation plan

**Goal:** 按固定参考补齐真实日历、时区输入与全日期范围计算，同时让Agent收到准确工具参数说明。

**Architecture:** recurrence集中实现日期/周期准入和安全计算；backend沿用校验入口，协议及ACP独立schema各补描述，调度器及身份不改。

**Tech Stack:** TypeScript/BigInt/Intl, Vitest, SQLite, Electron/Playwright, existing fake ACP and real MCP bridge.

- [x] 基线：运行现有recurrence/scheduler、ACP schedule-tools及backend schedule-ops。
- [x] 从固定参考迁入tests/schedule/{invalid-calendar,calendar-years,date-range,timestamp-contract}.test.ts，完整运行保存旧失败；覆盖宿主TZ、日历日、旧坏日期、DST相邻、0–99/BCE/最大日期/跨跨度毫秒，单独提交。
- [x] 新增e2e/schedule-calendar-validation.spec.ts：实际Electron公开create/update拒绝非法日期/无偏移/非ISO/超大周期，合法偏移与UTC日期落库及更新失败不改revision，源输入保持；实际ACP调用MCP lists和once创建，检查真实schema说明、六种kind及paused记录/显式时刻。fake-acp-agent增加可选报告schema/once.at开关。旧构建两业务反例必须到达目标断言；保存正常退出/隔离清理，单独提交。
- [x] src/schedule/recurrence.ts移入已完整审阅参考日期层（原DST逻辑保持），src/protocol/operations.ts补at/anchor.describe，src/acp/tools.ts补once.at说明和六种计划文案。跑全部schedule/相关backend/ACP测试、类型/完整构建/凭据扫描及新增/现有schedule真实桌面，独立只读复核，分步提交。
- [x] 干净main no-ff合并，树相同；main重建及相关测试/真实桌面，指纹/正常退出/私有根清理/源输入对账。更新矩阵并明确撤回此前严格日期已完成判断，归档功能worktree、保留分支；总goal active。
