# F14by — 独立 MCP 取消并发诊断

固定参考 f8f0caabc0ba138c389b3b1edf1cc618c55acb42 的 scripts/diagnose-mcp-cancellation.ts 曾缺席。已有取消/恢复测试覆盖客户端行为，缺的是开发者能独立执行并输出逐轮释放观察的诊断入口。本次补齐完整CLI，不改生产MCP客户端。

保留参考的100轮/8并发默认、1..1000整数参数、未发header/流式响应交替、共享会话echo、GC/重定向开关、1000ms判定及额外5000ms观察、非零失败退出和逐轮报告。相对固定脚本仅三处适配：默认报告目录移除旧20261105日期；夹具redirect选项放第四参数，保留EcoAI第三参数requiredHeaders认证语义；快照冻结后再记录forced-cleanup。现有received、认证及各恢复控制完整保留。

共享夹具增加同源307及timeline/note/snapshot；按127.0.0.1随机端口监听。池明确不取凭据，未加载正式配置或.env；所有实际验证报告写外部目录。示例（先准备本地依赖）：

```
node --import tsx scripts/diagnose-mcp-cancellation.ts 100 8 /absolute/evidence/probe.json
DAWN_MCP_DIAG_GC=1 DAWN_MCP_DIAG_REDIRECT=1 node --expose-gc --import tsx scripts/diagnose-mcp-cancellation.ts 100 8 /absolute/evidence/probe-gc-redirect.json
```

计时边界沿用固定参考：先等待被取消调用settled，再开始1000ms释放观察；releaseMs则从abort前开始计时。因此不能把判定称为从abort起严格1000ms的硬截止。当前400轮releaseMs全部低于53ms，不受此边界影响。

两个DAWN_开关作为兼容标识保留。默认输出为docs/validation/mcp-cancel-drain/baseline-probe.json，本次所有运行都显式指定独立外部路径，没有生成默认文件。

## 分支红绿与实际诊断

独立命令最初因入口缺失非零退出；先保存原启动失败，再用子进程退出码断言复现预期0/实际1的红灯。实现后基础直连两轮通过。最终11文件142项通过（新增CLI11项、认证重定向兼容1项、原MCP130项），零失败/跳过；typecheck/security/full build退出0。构建既有大块提示保留。

Node22.23.0/Undici6.27.0的四种独立命令各100轮、8并发，共400轮全部自然释放、exit0；每轮pending空、closedWaits1、hold/echo真实到达、caller-abort/response-close时间线齐全，冻结快照不含后续forced-cleanup。最慢释放：普通直连17.05ms、普通重定向10.78ms、GC直连52.91ms、GC重定向42.19ms，均低于1000ms判定线。每份报告按iteration排序、参数/模式和100条结果均复核，未把pool全关造成的释放计入成功。

负面对照在私有副本中只人为丢弃服务端close观察的closedWaits/pending记账，原CLI字节与客户端不变。独立运行exit1，报告failures1及受控陈旧pending1，快照在强制清理前冻结；真实socket destroyed=true，因此这是失败报告/退出码的受控观察故障验证，不能称客户端真实泄漏。该副本和环境根在finally移除，保留negative-observer报告及回执。

外部证据根 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14by/`：两个red日志、142项日志、branch-acceptance.json、四模式JSON/日志、negative-observer/、与固定参考的三处diff及branch-source-continuity.json。四份源/测试运行前后SHA相同，私有根已清理。3499个原tracked文件保持；原tracked仅共享测试夹具改变，新增脚本/测试另记。固定901来源中只有诊断脚本一行由缺席变现存，其余900行相同，不能把测试夹具说成901来源清单内的实现文件。

实际范围是本机Node独立CLI与真实loopback HTTP/MCP；没有新Electron、原生包、Windows/Linux或外部MCP服务验收，也没有凭此修改生产取消实现。整体追平目标继续；合本地main复验后才更新来源清单，不推送/发布或替换正式App。

## 主线初次复验与追踪增强

初版功能经独立审查后合入7c4a2a4f。主线142项/类型/凭据/构建退出0；普通直连、普通重定向各100轮通过，但GC直连100轮中第95/96轮超出caller-settled后1秒观察，命令exit1。releaseMs分别1293.61/2685.12ms，两条最终observedClosed=true、pending空，stillOpenBeforeCleanup=0；它们是迟释放，不是持续泄漏。原main-acceptance.json保留passed=false，不能以分支通过覆盖。

取消前也有长停顿：第98/99轮hold→abort约4.74秒，abort→close却约14.50/5.24ms；第93轮close较早、轮询报告更迟。因此事件循环/调度停顿是候选解释，缺少原现场性能采样，根因未证实。外部preload观测补跑未完成的GC重定向和3次GC直连，每次100/8共400轮均未复现，事件循环最大约43ms、GC最大约14ms；这些是带观测调查运行，不能替代原始无观测失败或证明根因已消失。

随后在同一功能分支补诊断证据，不改MCP客户端和任何判定/轮数/并发：每个时间线事件增加共同performance.now时间戳，显式GC记录开始/结束；报告追加CPU、事件循环延迟/利用率及真实GC事件起止/耗时。GC事件保留最近512条并明确eventsDropped，旧字段和本地ms保持。新增真实CLI测试先红（缺timing）再绿，143项全通过。增强用于下次异常直接定位，不称释放延迟已修复。

调查证据：main-gc-direct.json、profiled-diagnostics-summary.json及各telemetry JSON、timing-red.log、branch-timing-unit.log。原失败及未证实根因保留为后续验收边界，后续主线复验必须单独记录增强版本的结果。

增强分支复验：11文件143项、类型/凭据/完整构建退出0；默认四模式仍各100轮/8并发，400条自然关闭，maxReleaseMs分别10.77/8.05/49.59/53.03ms。GC模式各记录202次GC，GC最大约7.45ms，事件循环最大约42.76ms；每条事件共同时间戳均落在报告时段内，快照仍不含forced-cleanup。四份源/测试SHA前后一致，私有根移除。此结果证明增强报告可用，不解释初次main的两次迟释放，也不将它们改为通过。

## 增强版主线验收与来源接续

调度追踪提交20169216经第二次独立只读审查无阻断，合入1745576d0e13d6da44fbdce3b65672668f4e4f27。main-timing-acceptance.json记录11文件143项零失败/跳过、类型/凭据/完整构建0、四模式各100/8共400全自然关闭、4命令正常exit0；maxReleaseMs为11.69/10.89/49.63/50.07ms。四源/测试SHA与增强分支一致且前后不变，私有根finally移除，既有evaluate-current-api.js哈希保持。

增强分支另外独立GC直连1000轮/8并发exit0、无迟释放、maxReleaseMs160.19ms；GC2002次、最大31.61ms，事件循环最大108.13ms，实际验证保留512及eventsDropped1490。它验证参数上限和追踪留存语义，不能逆推首次失败原因。

候选固定901来源仅diagnose-mcp-cancellation.ts一行变化，其余900行原样；小CLI完整消费者索引接受，计数586字节相同、255当前索引、1参考缺席已审、59待办，raw586/272/35/8。共享测试夹具/新测试不混入901口径，单独SHA约束。顶层openAcceptanceBoundaries追加首次7c4a2a4f两次GC迟关且原因未知，旧main-acceptance.json保留passed=false；当前通过不是修复旧时延的结论。canonical尚待备份后原子接续；实际增强版验收头1745576d与后续纯文档提交分别记录，整体goal active。

收尾复核无阻断：原60条canonical已原字节备份为f14z/current-consumer-queue-before-f14by.json，原子接续59条；只有本CLI来源行及统计/边界元数据改变，其他900行和原accepted集合保持。功能工作区已确认为archived_worktree、路径和Git工作树列表均移除，分支20169216保留，审计树恢复活动。最后仅更新文档头元数据，实际当前验收头仍1745576d，原7c4时延失败及根因未知边界不关闭；整体goal active，未推送/发布。
