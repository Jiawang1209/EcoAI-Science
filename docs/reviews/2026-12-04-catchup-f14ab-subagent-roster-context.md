# F14ab 子Agent名册恢复和后台项目移除

状态：4次分步提交已以`a11e63e4`合本地main并复验；合并树`e29aa9ae5f6b81130eb574770b9b514574bef7f4`与分支`70342289`一致。基线`186771f3`，分支`codex/subagent-roster-context`，固定参考DAWN `f8f0caab`，关联来源e8047e6e四文件闭环已核对。

## 问题与实现

SubagentsView首次加载失败后，新load即使成功，旧错误仍优先渲染；切换作用域等待期间也残留上一个项目的行和目录。另一个窗口/后台移除项目时，当前窗口仍可能保留非空导航projectId；查询、名册快照、导入入口和计数继续使用失效id。当前窗口删除时清选择的路径不能覆盖这个场景。

新load开始清data/error，沿用原cleanup拦截旧Promise的成功/失败回包。App按最新projects派生仅供子Agent资源的有效项目id，统一load、快照owner隔离、导入projectId/hasProject和计数；角色资源因此回全局。保留导航选择、终端/会话及其他资源策略、本仓作者标签DOM和后端项目实体校验。项目移除的既有通知仍可显示，本项不宣称其他资源策略一并改成全局回退。

## 红绿与实际验收

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ab/`。

- 原3文件23项UI通过（`baseline.log`）。新增4项先2失败/2通过（`red-ui.log`）：旧错误遮住新成功、新作用域等待仍显示旧行；两类旧Promise迟到回包保护原本通过。
- 新增两条真实Electron先全部失败（`desktop-red.log`，58.0s）：后台删除后再打开显示“没有这个项目”；已开名册在项目删除后仍23项、旧project-helper和项目导入按钮。两张失败图已检查，原trace/错误上下文保留。
- 删除通过原公开listProjects/deleteProject IPC；以本测试workspace及其realpath两种物理拼写精确选自有项目，无匹配就拒绝删除。两例都在UI断言前确认原README/角色文件原字节保留，并附metadata删除记录和模型0请求。只模拟另一窗口删除自有测试项目metadata，不用正式项目。
- 修复后相关8文件71项通过（`regression-branch.log`，8.93s）；**完整UI253文件2427项通过、无跳过**（`full-ui-branch.log`，123.02s）。保留既有jsdom canvas未实现提示，未新增依赖或更新快照。
- 两真实Electron反例变为通过（`desktop-green.log`，17.6s）：全局22项/计数一致、旧项目角色和项目导入按钮消失，原文件保留。两张成功图已检查；`red-green-desktop-summary.json`核对四次正常退出、0新模型请求及所有fixture/外层根删除。
- 整个名册真实Electron4项通过（`desktop-regression.log`，22.7s）：包含原分组/搜索、全局与自带启停/计数、输入框菜单和真正将角色人设送入本地假模型的路径。`branch-summary.json`确认4次正常退出和私有根清理；这部分原调用用例不属于0模型请求声明。
- 类型、完整Electron/CLI/UI构建、全库/暂存区凭据扫描通过，保留原direct-eval/大chunk构建提示。独立只读复核未发现待修P0/P1/P2，确认一致作用域、回调依赖、旧回包保护、导入实体校验和测试归属。

main复验：8文件71项通过（`acceptance-main.log`，7.59s），类型/完整重建/全库及暂存区凭据扫描通过；完整名册4项真实Electron再次通过（`desktop-main.log`，18.8s）。`main-summary.json`核对源码指纹与已验收分支一致、4次正常退出、两自有metadata删除的原文件/0模型请求证明及全部fixture/外层根删除。main最终补记仅文档，未重复完整UI套件。

## 边界

实际桌面为macOS arm64，未宣称其他OS实测。目录、配置、数据库、角色文件、工作区及profile均为隔离fixture；正式App、Keychain和科研数据不作为材料。名册新两例不调用模型，原调用回归只用localhost确定性推理，不证明模型能力。外部`run-roster-desktop.py`可重放红/绿/全名册验收并保留JSON报告、源码指纹和清理记录。

不推送发布。Bot科研总览和完整剩余来源矩阵继续，总goal未完成。
