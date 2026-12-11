# fix: preserve existing files across concurrent conversation exports

独立分支 `codex/export-file-collisions`，参考 `f1d1bd05`。有效失败回归、最终通过结果和独立审查分别留存；测试只使用临时目录和数据库。

实际最终验证：

- `export-green`: {"files": 2, "passed": 6, "skipped": 0}
- `export-electron`: {"startTime": "2026-12-11T15:30:05.166Z", "duration": 2956.185, "expected": 1, "skipped": 0, "unexpected": 0, "flaky": 0}

证据根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/dawn-catchup-20261211`。原始失败与设置错误不计为通过。先通过相应验证再本地main快进；不推送、不发布、不操作正式App数据。
