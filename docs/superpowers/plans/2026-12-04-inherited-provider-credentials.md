# Inherited provider credentials plan

**Goal:** 继承转录时按最终实际provider校验凭据并以同一路由启动，不受原默认服务误拦。

**Architecture:** SessionManager.create在现有native分支先算route、校验route.provider后赋spec.native；保留现有记录收尾及其他作用域检查。公开createTask和实际Pi历史/HTTP验证，不伪造renderer或历史模型。

**Tech Stack:** TypeScript, existing Pi SDK transcript helper, Vitest/SQLite, Playwright/Electron and isolated inference server.

- [x] 双向管理器反例及无历史默认控制；用SDK记录真实分支，不手写JSONL；保存红证据。
- [x] 实际Electron旧版双向反例：公有模型选择/凭据操作、真实转录继承和实际请求；私有输入/源历史保持。
- [x] 最小route复用修复；相关单元/实际桌面、类型/完整构建/凭据扫描和独立复核，分步提交。
- [x] 本地main合并/树/源码与验收对账；更新全矩阵，总goal active。
