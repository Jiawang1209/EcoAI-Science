# EcoAI 逐项追平 DAWN 实施台账

用户于 2026-12-02 批准差距报告，并授权：每项功能开分支、验证后合入本地 main，多次提交。本台账配合持续目标推进，不要求重复批准已经确认的范围。

**Goal:** 按差距报告逐项追平 DAWN `f8f0caab` 的功能，保留 EcoAI 品牌、身份兼容和独有修复。

**Architecture:** 复用 Electron、协议、SQLite 和内核边界；每个切片带入必要后续修复，在隔离配置和工作区验证后合入本地 main。不推送、不发布、不读写正式 App 数据。

**Tech Stack:** TypeScript、Vitest、SQLite、React、Electron、Playwright。

执行方式：当前会话按 executing-plans 执行和复核，不委派。每项至少分为计划/复现、实现/回归、验收记录几个提交；合并前检查差异与测试，合并后确认相同内容并运行定向检查。每个后续切片先记录具体设计、文件和判据。

## 顺序

- [x] F01 定时队列：大历史下不遗漏；同任务不重叠；清理历史保留未结束运行。
- [x] F02 定时运行定义快照与旧记录兼容。
- [ ] F03 Notebook 导出：围栏、JSON 和 SVG。
- [ ] F04 首页与会话/终端工作区导航。
- [ ] F05 项目元数据、收藏、信息页、创建及目录别名复用。
- [ ] F06 自适应布局、导航及可选工具入口。
- [ ] F07 脚本编辑、保存及内核运行。
- [ ] F08 AI 差异审阅和连续脚本上下文。
- [ ] F09 图像放大、历史和原图导出。
- [ ] F10 子任务生命周期与取消/恢复。
- [ ] F11 冻结交接、预算及可观察协作。
- [ ] F12 科研任务契约、证据和宿主验收。
- [ ] F13 流水线、版本、增量复用与恢复。
- [ ] F14 审计回补池：逐项核对 DAWN 其余恢复、升级、导航及凭据保护变化，适用项独立分支回补。

## F01 实施计划

分支：`codex/schedule-backlog`；worktree：`/Users/liuyue/.codex/worktrees/ecoai-catchup/schedule-backlog`。

### 设计与文件

`scheduler.ts` 中历史查询的 limit 只服务展示，不能用于调度候选或重叠检查。调度从 `store.unfinished()` 取候选、按 scheduledFor 升序执行，保留当前并发上限和同任务串行。`store/schedules.ts` 的 prune 排除 queued/running，避免启动第一项后的历史清理删除尚未执行的积压项。无新增协议、依赖或 schema。

- 修改 `src/schedule/scheduler.ts`：用 `unfinished().some(r => r.scheduleId === d.id)` 检查重叠；用 `unfinished().filter(r => r.status === "queued")` 作为候选。
- 修改 `src/store/schedules.ts`：DELETE 条件增加 `status NOT IN ('queued','running')`，继续保留最近 keep 条历史的现有语义。
- 修改 `tests/schedule/scheduler.test.ts`：真实临时 SQLite 下验证 500 条终态历史之外的排队项、501 条排队完整有序执行、50 条跳过记录之后的重叠防护。
- 新增 `e2e/schedule-backlog.spec.ts`：隔离 Electron 注入积压，真实调度器执行旧项和手动新项，通过 UI 查看成功记录。

### 步骤

- [x] 现有 scheduler 8 条测试通过，作为定向基线。
- [x] 添加上述三条测试并记录旧实现红灯；每条失败必须对应实际丢队列、清理未结束记录或重叠误判。
- [x] 执行最小修复，运行全部 schedule/store 相关测试、类型检查与构建。
- [x] 真实隔离 Electron 验证积压、普通成功/失败/取消及记录菜单；如列表裁切阻碍操作，先确认根因再补必要 CSS。
- [x] 自查 diff，记录红绿结果与实际运行边界，提交并合入 main，再跑定向测试。

## F02 实施计划

分支 `codex/schedule-snapshots`；F01 已在 main 定向复验 43/43。

设计：每次到期/手动入队时 structuredClone 完整定义，SQLite 增加可空 JSON 列。执行前仍要求定义存在；有快照按快照执行，无快照但版本相同沿用旧 prompt，版本不同则失败并说明原因。公开摘要不暴露内部快照，不改变 IPC。EcoAI schema 从 18 升到 19（独立于 DAWN 当前版本号）。

- [x] 在 `tests/schedule/scheduler.test.ts` 复现入队后配置变化、无快照版本不符、旧 prompt 保留、两种构造器深拷贝。
- [x] 新增 `tests/store/schedule-snapshots.test.ts`，验证模拟 v18 升级、旧记录保留、重复迁移和 SQLite JSON 约束。
- [x] `src/schedule/domain.ts`：运行增加 `definitionSnapshot?: 定义`，两个构造器写入 `structuredClone(d)`。
- [x] `src/store/schema.ts`：版本 19，按 hasColumn 幂等增加 `definition_snapshot TEXT CHECK(definition_snapshot IS NULL OR json_valid(definition_snapshot))`；更新 `tests/store/runs.test.ts` 的确切版本断言。
- [x] `src/store/schedules.ts` 读写快照；`src/schedule/scheduler.ts` 执行选择 `r.definitionSnapshot ?? { ...current, prompt: r.prompt }`，缺快照且版本变化时记录 `definition_changed`。
- [x] 定向 schedule/store/protocol/workbench 检查、类型和构建；Electron 在入队后修改定义，再触发调度，验证旧任务说明与原目录、权限以及新任务说明各自生效。
- [x] 自查、保存证据、提交、合并 main、合并后定向复验。

## F03 实施计划

分支 `codex/notebook-export`；F02 main 复验 83/83 通过。

设计：只改变导出序列化，保留原内容、混排语言和截断说明，不改 Notebook cell 协议。ipynb 的 application/json 解析成 JSON 值，解析失败或已截断时作为 text/plain 保存；Markdown 外层围栏长于内容内任何反引号串；SVG 使用 URI 编码，PNG 保持 base64。

- [ ] `tests/session/export-notebook.test.ts` 增加 JSON 六类值、无效/截断回退与 SVG 可还原测试；`tests/ui/notebook-export-markdown.test.tsx` 覆盖源码、stream/error/display 内嵌围栏与后续格隔离。先记录红灯。
- [ ] `src/kernel/outputs.ts` 与 `tests/kernel/outputs.test.ts`：真实 Python 复现上游 JSON 数组被拼接为文本；先红灯验证，再仅对 application/json 用 JSON.stringify，保留文本数组原行为。
- [ ] `src/session/export-notebook.ts`：JSON.parse 转换及异常回退；围栏用 matchAll 扫描最长反引号串；SVG 使用 `data:image/svg+xml;charset=utf-8,` 加 encodeURIComponent。
- [ ] `e2e/notebook-rich-export.spec.ts` 通过真实 Python 运行 JSON/SVG 和含围栏的脚本，经现有 IPC 导出；检查 JSON 结构、图片 URI、文件预览标题及代码块数量，保存并查看截图。
- [ ] 类型、构建、定向导出/UI/workbench 检查及最终 Node/UI 回归。真实 Python 使用显式 DAWN_TEST_PYTHON，所有配置、库和工作区沿用隔离夹具，缺少解释器不冒充通过。
- [ ] 自查、保存证据、提交、合并 main，再定向复验。
