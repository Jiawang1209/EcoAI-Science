# fix: preserve attachment files and their reference-safe names

独立分支 `codex/attachment-reference-preservation`，参考 `e199a75b`。有效失败回归、最终通过结果和独立审查分别留存；测试只使用临时目录和数据库。

实际最终验证：

- `attachments-green`: {"files": 4, "passed": 144, "skipped": 0}
- `attachments-electron`: {"startTime": "2026-12-11T15:27:10.277Z", "duration": 6589.907999999999, "expected": 3, "skipped": 0, "unexpected": 0, "flaky": 0}

证据根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/dawn-catchup-20261211`。原始失败与设置错误不计为通过。先通过相应验证再本地main快进；不推送、不发布、不操作正式App数据。
