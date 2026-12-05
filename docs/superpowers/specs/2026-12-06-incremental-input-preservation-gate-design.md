# 增量评估输入保留判定

F14cf 审查发现：增量评估 JSON 已记录 inputPreserved，但汇总退出仅检查 expectedBehavior 和 sourcePreserved。执行后输入改变时，命令可能报告输入变化而仍成功结束；Markdown 也没有对应列。

沿用现有字段，在写出 JSON/Markdown 后将 inputPreserved 纳入失败判据，并增加 Markdown「输入保留」列和明确错误信息。先写报告再拒绝，保留本次故障证据。按原本的授权逐项独立分支实施，不新增对正式配置或数据的访问。

字段沿用现有口径：检查未被场景主动改动的 b.csv；a.csv 在 input-changed 场景中的主动重排仍由版本验证和场景预期单独记录。报告同时解释该范围。

采用真实评估链的迟到输入变更测试：最后一行计算/宿主校验完成后，在记录 inputPreserved 前更改所属临时 b.csv。应观察到实际文件字节改变、JSON 对应字段 false、其他数值/来源判定仍通过，最终拒绝且临时运行根已清理。正向公开完整命令仍完成十行增量及后续阶段。
