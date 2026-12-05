# 默认演示证据交接 Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline, then a fresh read-only reviewer before local integration.

**Goal:** 接通默认假模型的证据交接演示，保留 EcoAI 现有入口和安全边界。

**Architecture:** 独立选择脚本串联真实证据目录及子 Agent，服务器保留显式场景/回调优先级。

**Tech Stack:** Node HTTP、Vitest、Playwright Electron、现有 Pi 子进程。

- [x] 在 tests/integration/mock-evidence-handoff.test.ts 增加真实默认服务器测试：暗号、目录选择、错误目录、同轮防重复、最新轮隔离、优先级；先运行 `node_modules/.bin/vitest run tests/integration/mock-evidence-handoff.test.ts`，保存缺失调用的真实失败。
- [x] 新建 scripts/mock-evidence-handoff.mjs，仅从当前轮成功目录选择有效消息；在 scripts/mock-inference-server.mjs 的现有显式场景及回调之后接入。运行新测试与 mock-inference-scenario/mock-subagent、subagent/evidence-handoff 回归。
- [x] 新建 e2e/default-evidence-handoff.spec.ts，不设置 toolCall 或本地替身角色。先发送早期约束，再发暗号，验证真实目录、内置 data-auditor 完成、冻结消息正文/SHA 与既有角色工具范围（审计员仍含 bash，非只读沙箱）、合成输入未变。运行 typecheck/security/build 后执行新用例与既有 evidence-handoff.spec.ts。
- [x] 保存红绿与实际运行证据、提交功能，独立只读审查。修正审查发现后合入本地 main；重复相关单元与桌面验收，记录执行提交和最终提交。
- [x] 更新外部来源队列，只改真实变动源的 SHA/分类及证据；保留历史验收字段。重新附着审计工作区并归档本次功能工作区，保留分支。
