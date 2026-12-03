# F14c 人工文件导航实施计划

> 延续用户已授权逐功能独立分支/多次提交/本地main合并流程；在当前会话按executing-plans顺序执行，保留较强本仓实现。

目标：以独立human-browser协议提供已验证绝对位置、历史、项目外人工预览/搜索，不改变会话cwd或Agent路径守卫。

## 1. 基线与红灯

- [x] 分支codex/file-browser-navigation从8f3065ad创建，外部worktree，不安装依赖；8文件92项基线通过，baseline.log保留。
- [x] 迁入路径工具/导航hook/控件/根预览及协议反例；协议8.51，原code-document不重复。red-browser.log保留缺入口及行为红灯，7a1090c8独立提交。
- [x] 用新增workbench/file-browser.test.ts最小权威owner夹具及真实物理文件检查项目外读/搜索/系统打开/只读、远端canonical/非普通文件和旧守卫，finally清理私有根；4项入口红灯red-backend-entry.log保留。

## 2. 人工浏览后端

- [x] 四项人工协议注册8.51及events/operationNames契约同步，原code-document位置/CAS/只读保持。
- [x] 本机/已连接远端沿权威owner和分类/搜索界限；本机普通文件系统打开有协议/后端双层readonly限制。
- [x] 文件/协议/后端184项及服务/IPC30项通过，类型检查通过，3b74f61e独立提交；后续完整契约补正另记。

## 3. 导航状态与界面

- [x] 路径工具、导航hook/控件及目录记忆完成；Windows记忆..清洗、快速owner待写与旧fallback优先级均有红绿。
- [x] App/FilesView按owner接通，原稳定CodeEditing、脚本改稿与权限保持；独立复审canonical子项缺口先红后绿补齐。
- [x] 最小CSS/i18n及预览定位完成，原相邻40项/i18n6通过；完整首轮暴露CSS fallback/新增fault翻译/操作列表遗漏，修正后设计/协议/i18n等7文件185项通过。短窗真实裁剪与异步结果观察器反例已修，完整重新验证继续。

## 4. 实际验收与审查

- [x] 4项导航/owner/远端/短窗实际桌面通过；原回归最新35批34通过，上传按真实滚动/裁剪门槛单项通过，累计35不同场景有通过证据；实际R/Python/SSH编辑3项17.7s通过，所有失败批次保留。
- [x] 类型/构建已通过，完整Node/UI753文件7446项通过（10既有条件跳过）274.40s，原视觉14项31.5s通过、无基线更新；串行真实编辑通过，原性能3项通过（输入p95 16.7ms、IPC36225字节、六组重画3；慢机547ms限制保留），平台边界单列。
- [ ] 按requesting-code-review做独立只读审查；发现问题先红后绿并复核。报告/台账/主计划/历史同步，多次提交后本地no-ff合main，树核对、定向和真实桌面复验，清理仅本轮已合并干净worktree。

外部证据：/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14c/。总F14及goal未完成，不推送/发布，不使用正式App配置/凭据/数据，不更新memory。
