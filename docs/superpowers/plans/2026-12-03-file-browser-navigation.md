# F14c 人工文件导航实施计划

> 延续用户已授权逐功能独立分支/多次提交/本地main合并流程；在当前会话按executing-plans顺序执行，保留较强本仓实现。

目标：以独立human-browser协议提供已验证绝对位置、历史、项目外人工预览/搜索，不改变会话cwd或Agent路径守卫。

## 1. 基线与红灯

- [x] 分支codex/file-browser-navigation从8f3065ad创建，外部worktree，不安装依赖；8文件92项基线通过，baseline.log保留。
- [ ] 迁入参考路径工具/导航hook/控件/根预览及协议反例；协议版本期待8.51，既有code-document定义不重复。保存缺入口/行为失败，独立提交。
- [ ] 给现有backend.test.ts的私有SQLite/FakeRuntime夹具加入本机项目外读/搜索/系统打开/只读、远端canonical/非普通文件及旧工作区守卫反例，finally私有根清理。独立保存实际红灯。

## 2. 人工浏览后端

- [ ] 新增src/files/browser.ts和src/protocol/file-browser.ts四项浏览协议；operations注册，version递增8.51、events契约同步；不改现有readCodeDocument/saveCodeDocument位置或CAS/只读实现。
- [ ] backend最小插入本机/已连接远端处理，沿用权威browserWorkspace和共享分类/搜索界限；openBrowserFile限本机普通文件并保留readonly副作用拒绝。
- [ ] 定向文件/协议/后端及原编辑测试通过、类型检查；提交后端与边界证据。

## 3. 导航状态与界面

- [ ] 补file-navigation工具、state/file-navigation.ts、file-navigation-bar.tsx和files-memory目录字段；先验证失败留位/历史游标/迟到owner响应/剪贴板及IME。
- [ ] FilesView与App按owner接通绝对目录和预览/搜索、回项目/定位父目录、动作工作区映射；保留稳定CodeEditing、脚本编辑/失败恢复和现有传输降级，不整文件覆盖参考。
- [ ] 最小CSS/i18n与必要预览动作；定向UI、文件记忆、脚本编辑/Markdown/视觉预览及i18n通过，分次提交。

## 4. 实际验收与审查

- [ ] 新增e2e/file-navigation.spec.ts并扩展必要owner/远端/短窗场景，私有项目及兄弟目录，经原UI/IPC验证相应行为、亮暗截图和无权限扩张；保存实际失败证据再修。
- [ ] 类型/构建、完整Node/UI及相关已有文件/脚本/传输桌面回归；真实内核场景单独串行显式/usr/bin/python3和/usr/local/bin/R、Rscript。原视觉/性能门槛不降低，实际未测平台边界单列。
- [ ] 按requesting-code-review做独立只读审查；发现问题先红后绿并复核。报告/台账/主计划/历史同步，多次提交后本地no-ff合main，树核对、定向和真实桌面复验，清理仅本轮已合并干净worktree。

外部证据：/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14c/。总F14及goal未完成，不推送/发布，不使用正式App配置/凭据/数据，不更新memory。
