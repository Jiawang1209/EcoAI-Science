# fix: retain schedule occurrence claims after history cleanup

独立分支 `codex/schedule-occurrence-retention`，参考 `1e966a34`。有效失败回归、最终通过结果和独立审查分别留存；测试只使用临时目录和数据库。

实际最终验证：

- `schedule-green`: {"files": 10, "passed": 193, "skipped": 0}
- `schedule-electron`: {"startTime": "2026-12-11T15:24:06.228Z", "duration": 5391.616999999999, "expected": 1, "skipped": 0, "unexpected": 0, "flaky": 0}

证据根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/dawn-catchup-20261211`。原始失败与设置错误不计为通过。先通过相应验证再本地main快进；不推送、不发布、不操作正式App数据。
