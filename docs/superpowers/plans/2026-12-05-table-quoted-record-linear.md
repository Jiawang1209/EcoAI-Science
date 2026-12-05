# CSV Quoted Record Linear Scan Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans sequentially for this single coupled fix, with independent pre-merge review.

**Goal:** 追平固定DAWN参考的多行引号记录线性扫描性能，保持CSV结果和读取边界。

**Architecture:** src/files/table.ts逐行统计引号奇偶、累计原行、闭合时join一次。一个耦合的解析修复顺序执行；回归测试量化已复现的累计regex扫描工作而不绑定耗时阈值，语义及真实桌面分别验证。

**Tech Stack:** TypeScript、Vitest、Electron/Playwright、esbuild观测基准。

- [x] 保存旧代码/固定Git参考差异与合成基准；新建codex/table-quoted-record-linear隔离工作树，不修改main或审计工作树。
- [x] 先跑相关4文件基线；新增大引号记录工作量及语义控制，旧代码必须只有性能工作量控制失败。
- [x] 最小移植线性扫描实现，相关测试通过；再次执行同数据基准并核对输出哈希。
- [x] 增强CSV预览实际多行记录案例，类型/构建/凭据扫描与实际Electron、私有根/退出/截图验收通过；分次提交。
- [x] 独立只读审查、本地合main完整相关复验，更新这一来源身份/证据和151剩余队列；保留另外15个预查来源未完成边界。
- [x] 审计工作树接续main，归档已验收功能工作树并确认路径移除；goal继续active，不推送发布。
