# F14cg：增量评估输入保留退出判定

基线 main 39de5111bec61779e9955a3093226949698bd9d6，固定参考仍 f8f0caabc0ba138c389b3b1edf1cc618c55acb42。F14cf 明确登记的必修判据遗漏在独立 codex/incremental-input-preservation-gate 分支实施。

旧 runScienceIncremental 已记录 inputPreserved，却仅因 expectedBehavior/sourcePreserved 失败而拒绝，Markdown 表也未显示输入保留。先提交真实 Pi/Python 回归：第十行计算与宿主校验完成后、读取保留状态之前，实际改写临时 b.csv 的最后一个数值 5→6。十行其他判据全真，仅最后一行 inputPreserved=false，运行根已清理，但函数成功返回，测试在 outcome.ok 的拒绝断言处失败（64.15秒）。不是模拟十个布尔值或替换 Native/worker。

公开 `npm run evaluate:science -- OUTPUT` 也完整复现：原脚本 142.15 秒，实际输入摘要由 f733…0224 变为 90bd…7bbe、JSON 一行 false，却 exit0 且继续并行/预算/交接/纠偏。外部断言因此为红；公开命令本身的退出码是 0。所有数据、shell 和资源目录均为本次拥有的私有夹具，不使用正式 profile/凭证/科研资料。

功能改动仅 evaluate-science-incremental.ts：既有失败条件追加 !inputPreserved；错误信息说明输入变化；Markdown 增加「输入保留」列；限制说明明确字段只检查未被场景主动改动的 b.csv，A 的显式重排仍由 input-changed 与版本验证另记。JSON/Markdown 两报告均先写出再拒绝，便于保留本次证据；已有 JSON 字段/报告版本不变。

分支验证：32 tests/9 files、typecheck、security:check 和完整 build 全通过，零失败/跳过，69.68秒。branch-checks 运行头仍为测试提交393e1c4d，源码来自其待提交工作树；SHA 72a99e67b3c0225c769094d61f15d4c0797282aaa92a3775d2e6026168b7117c 与实现提交9d5e0b22572c10ad9bf4ee4b9bca21f61909bab1一致。回归测试SHA b004e96457b9b4aeaad8d03ae37c155a7709a862f2b38b351c9842ab94cb7015 与旧有效红灯完全相同。

| 公开运行 | 结果 | 运行证据 |
|---|---|---|
| 正常输入 | exit0，138.52秒 | 增量十行保留/预期/来源均真，完整后续阶段完成，实际并行数值产物10份均 n=5/mean=3/unit=m；83条观察到的真实Pi entry，无观察worker或私有运行根残留。 |
| 迟到输入变化 | exit1，76.83秒 | 同样真实字节改写，一行 input=false、其他判据真，两个报告保留，错误包含输入变化，后续parallel目录未创建；54条观察Pi entry，无观察worker或私有根残留。 |

独立 verify-public.py 还直接读取 raw MD/JSON 验证11列、10数据行与输入保留逐值对应、失败错误信息、后续阶段是否启动、before/after输入摘要及原文件清理；没有只依赖runner.passed。首次只读审查无代码缺陷，已亲读正常/故障末尾证据，支持本地合并，待文档快查及main重跑。

证据根 /Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14cg/，保留 baseline-checks、baseline-public、branch-checks、branch-normal/fault-public、branch-public-verification、迟到字节注入器和所有复核/运行源码。注入器验证拥有的 TMPDIR 直辖运行根后才写入。此次只验证确定性 localhost 下真实软件执行与报告拒绝，不推断模型科研能力、生产环境、GUI或其他平台表现；F14cf 输出保护和信号覆盖边界及原MCP晚释放原因未明边界保持。

main复验后才解析该必修候选为resolved，旧F14cf接受快照和knownRequiredFollowup原样作为历史保留。本片只更新一条已登记来源的当前摘要与接受证据，新增测试另记矩阵外；901 raw588/271/35/7及27条待验来源保持，不把修复错误当成关闭新来源数量。整体goal active，无推送发布。

main复验完成：三次分支提交经独立只读代码及文档复核后合为2a0b4fb78795b916822780c01265626016e6fa6b。主线32 tests/9files、类型/凭据扫描/完整构建再次通过，0失败/跳过，69.12秒；公开正常退出0/135.68秒，故障退出1/76.88秒。正常十行全保留并完成后续，故障一行false/双报告保留/后续未启动；主线原始MD/JSON再次独立核对11列逐值对应、错误信息、真实字节变化与目录清理。86/53条观察到的真实Pi entry均无观察worker残留，所有所属运行根及外层私有根清理。源码72a99e67与测试b004e964前后/分支主线匹配，受保护额外构建文件cfa3…b4d74保持。后续仅文档，运行验收头固定2a0b4fb7。

来源候选只更新incremental一行摘要及本次接受；其他900对象/所有旧Acceptance和缺席/outside原记录/原两边界保持。F14cf完整接受快照原字节内容保留并显式标为历史，顶层该必修候选解析为resolved并链接新证据；新测试另记矩阵外，不新增901池行。raw和27待验数保持。收尾独立复核后备份/原子接续canonical，恢复审计树并归档功能树；最终实际接续和清理见外部f14cg/final-state.json。整体goal active，不推送发布。
