# Current handoff rehearsal implementation plan

> For agentic workers: use superpowers:executing-plans in this session with a fresh readonly review before local merge.

**Goal:** 让公开交接演练走当前向导并提供可复现的完整隔离模式。

**Architecture:** scripts/rehearse-handoff.mjs先分流--isolated，再执行原模式；scripts/rehearsal-ui.mjs共用当前四步引导和对话；scripts/rehearse-isolated-handoff.mjs拥有包副本/profile/共享服务与证据。既有运行时/更新/凭据代码通过真实打包UI消费，不为测试替换这些边界。

**Tech Stack:** Node22、Playwright/Electron、共享HTTP模型与fake-release-feed、真实safeStorage mock-keychain。

- [ ] 计划/回归提交：tests/scripts/handoff-isolated-entry.test.ts在不含.env的功能树运行node scripts/rehearse-handoff.mjs --isolated，断言错误含参数用法且不读.env；旧代码先红。准备自有签名包，以旧填key动作在欢迎页实际失败留图。
- [ ] 实现分流：参数不足或不安全证据路径在启动任何服务/应用前失败；旧模式仍需真实.env，隔离模式不读.env。新增UI helper按welcome→features→key→environment前进，保存后核对已填/进入，主页进入对话后向唯一composer发送并等agent回复；两模式复用。
- [ ] 完整隔离演练：只复制输入包；本地授权代理转发共享mock，models.json删除apiKey覆盖，私有env清理DAWN/ECOAI/API_KEY/TOKEN/SECRET等继承并显式配置资源根。UI更新到9.9.9，断言handoff与标记、加密文件非明文；破坏自有密文再启动，断言verified/configured/broken、handoff删除、重新加密、恢复对话授权。无交接损坏控制不得得到授权推理响应。
- [ ] 回归与实机：入口保护回归、F14ci清理和进程身份、credential-handoff/update相关测试，npm run typecheck/security:check/build；公开npm run rehearse:handoff -- --isolated EXE EVIDENCE真实跑通并看图。输入包和运行时源SHA保持，保存准确模拟/真实边界。
- [ ] 独立只读审查、分次提交合本地main，main复验与证据连续性，更新来源部分/完整消费的实际口径；恢复审计树、归档功能树保留分支，不推送发布。完整两包置换仍待后续实际验收。
