# mock 演示入口隔离计划

1. 在独立 `codex/mock-demo-isolation` 分支添加入口契约回归，用受控子进程代替 Electron，实际运行假服务；保留旧行为失败证据。
2. 只修改 `scripts/dev-mock.mjs` 的子进程参数、环境及使用提示；保留明确公开的覆盖旋钮。
3. 运行契约回归、类型和安全检查及构建，真实运行公开 `npm run dev:mock` 入口，验证实际 userData、演示工作区 README 读取任务和正常关闭。
4. 按 requesting-code-review skill 做独立只读审查；分次提交后合入本地 main，重新验证，再更新来源队列与验收记录并归档工作树。
