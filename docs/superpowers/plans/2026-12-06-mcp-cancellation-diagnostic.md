# MCP Cancellation Diagnostic Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline; a fresh read-only reviewer before local main integration.

**Goal:** 补齐固定参考的独立并发取消诊断，输出强制清理前的逐轮观察。

**Architecture:** scripts/diagnose-mcp-cancellation.ts 调现有真实MCP池与tests/mcp/http-fixture.ts；第四参数兼容新增重定向和观察，不覆盖第三参数认证头。

**Tech Stack:** Node/tsx、真实loopback HTTP、MCP SDK、Vitest subprocess。

- [x] tests/scripts/mcp-cancellation-diagnostic.test.ts：子进程调用 `node --import tsx scripts/diagnose-mcp-cancellation.ts 2 1 <external.json>`，应exit0且报告两轮/自然释放/无pending；先跑保存独立入口缺失的真实红灯。
- [x] 共享夹具追加note/snapshot/timeline及第四参数same-origin307选项，保留received/requiredHeaders。新增完整CLI，保留100/8默认、参数范围、GC/redirect开关、1000+5000ms观察及失败退出码。补测试四模式、非法参数及私有受控观察故障对照。
- [x] 跑全部tests/mcp和新CLI测试，类型/凭据/构建检查。外部隔离环境实际独立CLI四模式各100轮/8并发；检查每份报告在cleanup前冻结、服务端关闭观察和子进程正常退出，私有根清理。
- [x] 初次main捕获2迟释放，保留失败；诊断报告新增共同时间线/GC/事件循环指标（真实CLI先红后绿），不改判定或生产客户端。提交功能和实际回执，独立只读审查、合本地main并重复相关测试/四模式实际诊断。报告注明真实诊断与故障注入边界。
- [x] 固定901来源仅新增诊断入口一行SHA/分类/消费者索引，旧字段与其他900行保持；备份后原子接续canonical，附回审计树、归档功能树并保留分支。
