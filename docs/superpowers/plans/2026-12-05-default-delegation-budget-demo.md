# 默认委派预算演示 Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline; fresh read-only reviewer before local main integration.

**Goal:** 接通真实预算引擎的默认假模型演示。

**Architecture:** 新建 scripts/mock-run-budget.mjs 接入共享服务器；预算设置与准入仍走真实UI/IPC/编排。

**Tech Stack:** Node HTTP、Vitest、Electron Playwright、Pi 子进程。

- [x] tests/integration/mock-run-budget.test.ts：默认暗号和文本块应调subagent、无工具不调、助手/工具响应不循环、旧轮隔离、新轮可重试、显式场景/回调优先，双暗号保留证据交接优先。先运行Vitest保存实际缺失调用失败。
- [x] 独立helper实现末条用户暗号与工具检查，返回内置data-auditor；共享server在evidenceHandoffTool后接入。运行默认mock及预算核心/协议/UI相关回归。
- [x] e2e/default-run-budget.spec.ts 不注入回调/角色，UI设maxRuns1，真实准入1轮、第二轮error且只有1已准入代次，拒绝项保留epoch0登记、没有result/转录；重启比对预算持久化，输入保持。build/type/security后跑新用例、原run-budget.spec.ts和default-evidence-handoff.spec.ts。
- [x] 提交红绿/桌面报告，独立只读审查，合本地main，重建并复验。保留实际执行头与文档提交头的区别。
- [ ] 仅helper/server来源行更新SHA/局部回执，保留其他899行及旧证据；备份/原子接续canonical。附回审计树、归档功能树并确认分支保留。
