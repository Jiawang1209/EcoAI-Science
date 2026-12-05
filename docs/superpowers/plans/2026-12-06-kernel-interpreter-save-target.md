# 真实内核验收保存定位 Implementation Plan

> For agentic workers: Use superpowers:executing-plans, sequential implementation; fresh read-only review before merge.

**Goal:** 公开真实内核入口恢复六条完整验收。

**Architecture:** 在现有两个用例中用Python解释器可访问组限定文本框/保存，核实实际后端回写，保持真实内核和账本断言。

**Tech Stack:** Playwright、Electron、Python ipykernel、R IRkernel。

- [x] 基线41b1be6b真实运行保存红回执，4通过/2失败/零跳过，查看截图和错误上下文定位R保存误选。
- [x] 独立codex/kernel-interpreter-save-target工作区；共享依赖只读链接，记录同一e2e文件SHA与基线一致。
- [x] 最小改两个组内保存定位，附真实getInterpreters回写断言；不增加镜像单测。
- [x] 私有配置/DB/userData/workspace/Jupyter/shell运行完整构建、13项关联单测、六项公开内核入口；解释器仅二进制，测试数据全部临时合成。
- [x] 普通/内核收集按spec.id和projectName核互斥完整；合成PE三参数正向与第二/第三参数负向命中确切文件；保留初次外部缓冲区控制错误而非产品失败。
- [x] 类型/凭据检查；保存报告，独立只读审查，提交和合入本地main。
- [x] main重新完整验证、再次只读核收尾；仅三处来源absence和本次e2e SHA/部分验收变动，其他旧记录/边界保全，精确归档功能工作区。
