# fix: keep desktop CLI sockets usable under long temporary paths

独立分支 `codex/cli-short-socket-path`，参考 `e199a75b`。有效失败回归、最终通过结果和独立审查分别留存；测试只使用临时目录和数据库。

实际最终验证：

- `socket-green`: {"files": 5, "passed": 41, "skipped": 0}

证据根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/dawn-catchup-20261211`。原始失败与设置错误不计为通过。先通过相应验证再本地main快进；不推送、不发布、不操作正式App数据。
