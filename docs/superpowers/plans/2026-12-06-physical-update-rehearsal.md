# Physical update rehearsal implementation plan

> For agentic workers: use superpowers:executing-plans with an independent readonly review before local merge.

**Goal:** 公开隔离命令真实换两个独立构建的包，观察自动重启与凭据/引导继承。

**Architecture:** scripts/rehearse-real-update.mjs只负责参数/真实key分流；新增scripts/rehearse-isolated-real-update.mjs编排两包预检/完整UI流程；scripts/rehearsal-native-app.mjs控制直接Electron与已验证自动重启进程；将F14cj共享模型授权代理/环境装配抽到scripts/rehearsal-fixture.mjs，继续复用rehearsal-ui.mjs。旧F14cj公开模式须复验。

**Tech Stack:** Node22、Electron/CDP/Node inspector、真实ditto/mac zip/签名、共享mock与HTTP发布源。

- [x] 计划及红灯：tests/scripts/physical-update-entry.test.ts运行node scripts/rehearse-real-update.mjs --isolated，断言新用法、非0退出和未读.env；旧入口先红。原始Electron观察探针已证明不同PID自动重启和同profile，记录调试连接持有退出的夹具失败及修正，不当作产品故障。
- [x] 在拥有的外部构建根git archive两份当前源码，改各自package/package-lock版本，分别npm run build及electron-builder --mac zip --arm64 --publish never。保存全部输入SHA、zip SHA、包版本/UI构建/签名，确认主仓库和共享Electron保持。
- [x] 实现共享fixture与native控制器：私有profile/资源根、无key覆盖代理；直接spawn旧版，RPC/页面核对自身归属；关闭调试socket后按UI安装，等待旧ChildProcess退出0及新PID出现，再验证新版版本/profile并接管；正常退出需quit事件/进程消失，强制救援只报告失败。
- [x] 完整正向及版本拒绝：公开npm run rehearse:real-update -- --isolated OLD NEW OUT，实际观察新/备份inode、签名、版本/引导binding/配置/任务/授权对话/交接消费；--mismatch-package让feed返回旧zip，实际UI失败且旧包完整。保存最终完整模型与代理计数、截图、输入保持与清理。
- [ ] 测试/验收：入口、native所有权/协议失败/最终计数、既有交接/更新测试及npm run typecheck/security:check/build；复验F14cj公开隔离命令，独立只读审查。分次提交合本地main并复验，候选接受按模式如实保留旧付费API/平台边界；来源矩阵/历史证据保持。
- [ ] 资源与收尾：只删除拥有的两包/源码导出/私有根，恢复审计树及归档功能树并确认attachment/path/Git列表，最后勾选与文档提交，不推送发布，goal active。
