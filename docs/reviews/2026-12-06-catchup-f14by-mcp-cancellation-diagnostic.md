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
