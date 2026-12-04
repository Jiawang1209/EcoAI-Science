# F14af 产物刷新旧响应保护

基线main `a022e707`，分支`codex/artifact-refresh-fence`；固定参考DAWN `f8f0caab`，关联`db07895f`。五次分步提交以`94afbcf6`合本地main，树`6644298d`与分支`9736265e`一致，main验收通过。

## 实现与范围

同会话内，较早的成功响应原先会覆盖较新的产物列表；较早的失败响应会在较新列表上显示旧错误。`loadArtifacts`现在为每次调用递增generation，包括无会话的显式清空；成功、失败写产物状态前都检查generation和active owner。生产改动只有`src/ui/state/sync.ts`，保留当前请求的可见错误、后端归属/文件检查和科研交付状态区分。

与固定参考相同，`fail(e)`仍在失败围栏之前记录全局历史提示。本片保护的是产物列表及面板错误，不宣称取消所有历史提示、请求或每轮产物读取。

## 证据

外部证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14af/`。

- 六项UI合同旧实现5失败/1通过（1.49s），涵盖旧成功/失败、新错误、active owner与显式清空；修复后五文件41项通过（3.02s），扩展到模型观测和上下文仪表的八文件79项通过（3.43s）。
- 两项真实Electron反例旧版均失败（9.40s）：确定性localhost推理调用实际Pi write工具生成两个CSV，保存原始IPC handler的真实listArtifacts结果，仅延迟较早响应。第二个文件已显示后释放旧响应，成功例旧UI丢失第二项；明确模拟的迟到transport rejection例旧UI出现旧错误。两个CSV及独立input.txt均保持原内容，没有注入renderer状态或伪造产物列表。
- 第一轮含一个输入框placeholder变化导致的测试超时，完整保留`desktop-red-placeholder-assumption`；用main内textbox定位修正后才得到上述两项业务红例，生产代码当时未改。
- 修复后新增两桌面均通过（6.61s）；完整相关八桌面通过（30.90s），覆盖git/无git产物、只读轮、外部CLI未知产出、长列表滚动及路线引用。八次Electron正常退出，所有fixture和外层自有根删除；`regression-summary.json`对账真实旧/新路径、输入保持和截图，已人工查看旧版丢项及新版保留两项的截图。
- 类型检查、完整Electron/CLI/UI构建及全库凭据扫描通过，构建保留既有chunk体积提示。独立只读审查确认无P0/P1/P2，另独立运行41项UI通过；刷新按钮恢复可用是旧响应完成后的真实屏障，没有加入固定sleep。

只使用私有profile、配置、DB与工作区，未使用正式App配置、Keychain或科研数据。实际macOS arm64验收，不作跨平台或真实供应商可用性声明；不推送、发布或替换安装版。

## 后续

main最终复验：八文件79项通过（3.33s），类型/完整Electron、CLI、UI重建及凭据扫描通过；完整八真实桌面再次通过（25.69s）。源码指纹与分支一致，八次正常退出、输入保持和fixture/外层根清理核对。本片关闭、分支保留；完整F14z来源/功能矩阵及总goal仍active，不推送发布。
