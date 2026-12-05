# 运行时凭据默认排除 Implementation Plan

> For agentic workers: use superpowers:executing-plans sequentially; fresh read-only review before local merge.

**Goal:** 对齐四类运行时凭据的 Git 默认排除，并验相关公开保护入口。

**Architecture:** 四条精确 ignore 规则；真实临时 Git/Gitleaks 和复制的原发布脚本，所有变更限于 owned fixture。

**Tech Stack:** Git、Node test/Vitest、Gitleaks、临时 filesystem fixture。

- [x] 核 main ea3328cc 干净，固定参考11来源与完整差异已保存；创建独立 codex/runtime-credential-ignore。
- [x] 真实 Git 根/嵌套8目标旧默认排除门红，正常源码/.env.example/node_modules符号链接控制。
- [x] 最小恢复4规则，不改其他 source；复验默认添加及强制添加仍受扫描保护。
- [x] 真实安全套件、setup缓存/临时hooks及CI别名、发布预检/清单/tag私有fixture通过；输入/缓存/真实标签与配置保护及临时根清理。
- [x] 类型/凭据检查，独立只读审查，分次提交合入本地main并完整定向复验。
- [ ] 逐项来源消费者闭合和部分边界，独立收尾复核，备份后接续canonical；归档功能树保留分支，main/audit同步，goal active。
