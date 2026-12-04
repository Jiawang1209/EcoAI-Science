# F14w 技能发现后的目录归属重验

状态：4次分步提交已以`8e93a0ae`合本地main并复验；合并树`fb515601568eff4f96f0487ee3d7d2860c0e3dca`与分支`2d4bd59f`一致。基线`1e3aa599`，分支`codex/skill-manifest-revalidation`，参考固定DAWN `f8f0caab`。

## 问题与实现

本仓已有`ownedSkillManifest`，在扫描前检查配置root至manifest的全部组件、链接和文件类型，且兼容根级legacy.md。这些保护强于参考的入口检查，全部保留。实际差距是扫描后未重验：SDK目录发现返回原逻辑路径，若root或中间目录在扫描期间被替换为链接，后续包内检查以新位置为根，可以读到配置目录外的文件。

修复仅在目录发现和同名覆盖判断之后，再调用同一个`ownedSkillManifest`。既保留扫描前拒绝，也恢复参考的扫描后拒绝；未新增协议、权限、依赖或另一套路径规则。读取/列表共用入口，因此同时生效。

## 反例与验收

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14w/`。

- 基线原技能操作16项通过（`baseline.log`）。新8项先4失败/4通过：root/ancestor替换分别触发公开`readInstalledSkillFile`、`listInstalledSkillFiles`。旧返回`ok:true`，读取实际含`outside configured roots`，列表含`outside-only.md`（`red/`）；原本链接拒绝、叶链接拒绝和普通/legacy兼容原本通过。
- 测试部分包装SDK，先执行真实`loadSkills`，再在返回边界确定性地实际rename/symlink；不伪造目录结果。所有目标均在自建临时根内，只有“配置目录外fixture”，没有个人技能/真实外部文件。它验证实际文件边界，不声称已测得随机并发的发生概率。
- 修复后3文件29项通过（`green.log`）；8份`green/`证据均有原文件/目标文件前后SHA一致、临时根删除及公开响应。四替换请求均拒绝。
- 技能/Workbench/协议/runtime/tools/ACP/subagent/UI相关回归32文件216项通过（`regression-branch.log`，14.71s），包含真实SDK发现链及原技能管理/文件预览。
- 首次类型检查发现测试数组未声明tuple导致`string | undefined`；补`as const`后类型检查通过（`typecheck-branch-final.log`）。完整Electron/CLI/UI构建及全库/暂存区凭据扫描通过，保留原direct-eval/大chunk构建提示。一次扫描参数误写`--index`未执行检查，改用既有`--staged`后通过，原日志保留。
- 独立只读复核未发现待修P0/P1/P2，确认入口预检、发现过滤、legacy兼容与哈希/清理断言；未额外启动构建或访问正式配置。

main复验：3文件29项通过（`acceptance-main.log`，4.52s）；类型检查、完整构建、全库/暂存区凭据扫描通过。`main-summary.json`对账8份实际文件系统记录，均原始/目标SHA保留且自有根删除，四替换请求拒绝。main最后补记仅文档。

## 边界与剩余工作

macOS arm64实际文件系统验收；Windows未作实际运行声明。目录校验和后续打开仍非原子操作，本项关闭目录发现期间的替换窗口，不宣称解决任意跨进程竞态。已有包内路径、文件类型、大小、非阻塞/不跟随末级链接等读取保护未变。

正式App配置、凭据、科研数据、个人技能和插件安装不作为测试材料。不推送、发布或替换App。整体来源/功能差异矩阵继续，不能把本项关闭当成全部追平。
