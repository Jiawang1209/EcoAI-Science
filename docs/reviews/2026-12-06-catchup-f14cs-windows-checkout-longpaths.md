# F14cs：Windows package checkout 长路径保护

固定DAWN f8f0caab的release.yml在checkout前设置Git长路径；EcoAI main fd072a6f缺少此步骤。使用独立托管分支 `codex/windows-checkout-longpaths` 恢复一个Windows条件的前置步骤，生产差量仅4行；其余工作流字节完全保持，包括现有EcoAI品牌/锁/标签、Windows资源、自测、secrets和部分发布门。

[Git for Windows FAQ](https://github.com/git-for-windows/git-for-windows.github.io/blob/main/content/faq.md)说明core.longpaths支持。当前tracked相对路径最长103个UTF-16单位，未声称当前默认runner已触发路径错误；这是参考前置保护缺失。Git选项也不代表所有Windows应用/API都支持长路径。

## 复现与验证

新回归先从真实YAML检查Windows条件和checkout顺序，再提取原命令执行自有Git配置/深路径仓库，另检查既有四份平台矩阵与发布保护。旧状态2项因缺前置步骤失败，15控制通过，1.45秒；未把它们称为Windows原生路径故障。恢复后17项/4文件全部通过1.20秒，0失败/跳过；类型和凭据扫描8.49秒通过。

独立实际Git探针从该YAML读取 `git config --global core.longpaths true`，每进程GIT_CONFIG_GLOBAL只指向自有临时文件、禁系统配置、未覆盖HOME或使用正式App材料。9条真实Git命令在macOS完成自有393 UTF-16单位路径的提交/fetch/checkout，文件内容和原probe配置项保持，0.268秒，正常退出且自有根删除。原始逐命令stdout/stderr及参数保存在外部branch-git-probe.json。

工作流不涉及产品主路径/UI，无新增Electron、产品构建、安装包或正式Actions运行声明；未启动云工作流、打标签、推送或发布。Windows原生Git/runner和其他平台的实际结果仍未由此证明。

外部证据根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14cs/`。保留固定输入、两项语义红灯、分支测试/检查、Git探针、精确四行差量与后续审查/主线记录。主受保护evaluate-current-api.js的SHA/inode与631构建文件保持；分支无需复制或重建dist。

- [x] 独立分支、计划、缺步骤红灯、最小恢复及实际Git验证。
- [x] 独立只读复核、main同组重验和来源摘要接续。
- [x] 恢复audit附着、托管归档及资源状态实证后关闭。

本片只给workflow行追加局部验收与新摘要，release整份来源及其余项仍待后续完整核对，pending10不因本片减少；旧全部历史、四已解决候选和两原边界保留。整体goal继续active，无推送发布。

独立只读审查已通过：前置Windows条件、配置隔离和实际Git回归无阻断，旧发布保护字节保持。待main同组复验及来源摘要接续，Windows真机边界保留。

## Main最终验收与来源摘要

实际运行头 `9f44497d8b64965e2fe272a34dd340b41daacb24`：17项/4文件1.44秒、类型/凭据扫描7.56秒全通过，0失败/跳过；实际Git探针9命令0.289秒完成393 UTF-16单位路径的fetch/checkout，内容/配置保持和自有根清理。2090项源/测试/工作流输入main/feature相同，主631构建保持且feature无dist创建，受保护额外bundle SHA/inode保持。

独立最终只读复核后登记候选 `edafb608891244aaea9f06ec83c463372e2f2446e5bcdeccd59eeae662d80fe3`，原canonical原字节备份为 `f14z/current-consumer-queue-before-f14cs.json`。固定901池只更新release.yml实际摘要/差异定位并追加局部接受，pending副本同步、状态仍待完整核对，10→10。其他900行、旧evidence和嵌套接受、12组outside、四已解决候选及两原边界保持，仅新测试作为第13组池外单列。原raw和状态计数不变，不是功能数。

`runtimeAcceptanceMain` 保留上述实际运行头，最后只改文档的关闭头仅推进外层runtimeMain。整体goal active，无新产品构建/正式Actions/Windows原生/发布证明。托管资源归档待实际观察，未提前关闭。

## 资源关闭

main/audit同步到 `8dfffcf27e6806feb0aa7bcc9138687efd2c159e`，恢复audit附着后才managed归档。已观察archived_worktree，原特性路径和Git worktree条目消失，`codex/windows-checkout-longpaths`保留于该头。2090输入、主631构建与私有根清理核对完成，feature未创建dist或分发包。实际观察后才关闭资源项，原始记录为外部 `f14cs/resource-closure.json`。

本片五次特性分支提交，另以文档补记关闭资源；整体goal继续active，pending10和两原边界保持。未推送、未发布。
