# Packaged Installation Lifecycle Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline, with fresh read-only review before local integration.

**Goal:** 让现有macOS安装验收覆盖参考的真实换包、原目录覆盖和完整用户保留。

**Architecture:** 扩充scripts/test-installation-onboarding.mjs，在私有root生成生产安装器模块和ZIP；沿用既有私有克隆、mock keychain、源签名检查及正常退出守卫。

**Tech Stack:** Electron Playwright、esbuild、Node原生文件操作、系统ditto/codesign、现有更新/身份实现。

- [x] 完整构建后，以electron-builder --dir --publish never生成独立ad-hoc测试包，记录输入/包内dist摘要，保护共享Electron源；不使用已安装App。
- [x] 外部run-lifecycle验收门要求10项场景检查/8次实际启动、生产mac-zip和同目录覆盖物理证据、任务/凭据/配置/存储保留。运行旧脚本保存6启动通过与新门缺席红灯。
- [x] 修改现有脚本，保留旧6场景，增加生产安装器/成功绑定、原位覆盖、合成任务与完整retained检查，以及保留密钥下走完整向导/旧完成键迁移，逐步写scenarioChecks/retentionSnapshots。新包真实执行8启动，检查截图和source unchanged/正常退出/清理。
- [x] 跑5项Node预检及相关更新/引导/身份测试、类型/凭据/构建，独立只读审查，分次提交并合本地main，按同源/包字节连续性在main重复8启动验收。
- [ ] 据真实覆盖更新外部来源记录，保留旧部分验收/原MCP时延边界，保护固定901口径；清理自建测试包和私有根，附回审计树、归档功能树并保留分支。整体goal继续，不推送/发布。
