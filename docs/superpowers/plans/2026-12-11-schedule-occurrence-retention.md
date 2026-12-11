# 定时到期去重保护

参考1e966a34，独立功能分支。历史展示清理不得撤销到期去重；schema21用独立键表，去重凭据与receipt同事务写入，从仍保留历史幂等回填。不声称恢复旧版已清理的键，不改调度算法。

- [ ] 新 occurrence-retention 测试在旧实现有效失败。
- [ ] 移植 src/store/schema.ts 和 schedules.ts，更新本地schema版本断言，保留冻结定义/持久快照测试。
- [ ] 定向真实SQLite、调度器、快照及后端测试和typecheck通过。
- [ ] 独立审查；本地main快进，保留证据和分支，无正式DB升级或发布。
