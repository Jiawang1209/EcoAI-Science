# F14bx 默认委派预算演示

固定 DAWN f8f0caabc0ba138c389b3b1edf1cc618c55acb42 的 scripts/mock-run-budget.mjs 曾缺席，默认共享假模型没有“演示委派预算”。EcoAI 预算引擎/UI和原带注入的预算测试已存在，本次补演示入口，不把它称为新增预算引擎。

独立脚本要求末条为用户消息、明确暗号及可用 subagent 工具；字符串/文本块均支持。使用内置 data-auditor 替代参考的非内置 scout，不靠测试创建角色。工具/助手响应后不重复委派，新显式用户轮可再发起。显式 scenario 独占、toolCall 优先及此前 evidenceHandoffTool 优先顺序不变，其余更强 EcoAI mock 分支完整保留。

预算设置、准入、扣减、拒绝和持久化均由真实 UI/IPC/宿主执行。角色仍为 read/bash/glob/grep，任务的只读文字不等于沙箱；没有增加能力，也未改预算核心。

开发演示：默认 `npm run dev:mock` 的项目会话进入团队→查看额度→调整预算限制，将累计轮次设为1并生效；连续两轮发送“演示委派预算”，观察第一轮完成、第二轮显示预算已用完。未在假模型内伪造额度或计数。显式科研场景仍独占，本演示固定回复不代表真实模型质量或科研结果已通过验收。

## 红绿与断言诊断

新增默认 HTTP 8项先4失败/4通过，失败均为缺失预期subagent调用；既有证据交接/场景18项同跑通过。实现后七文件58项通过，包括8默认预算、14默认证据、4场景、7项原有子Agent以及预算核心/协议/UI25项。typecheck/security/full build退出0，构建既有大块提示保持。

首轮桌面4通过/1失败源于测试误把所有登记当作已准入：prepareSubagentTask先register，再由beginRun检查预算，因此拒绝项保留idle epoch0。第二轮4通过/1失败源于要求整个children数组重启不变：既有createSubagentOrchestration会从失败preflight元数据补成failed epoch0和拒绝原因，预算与已准入记录保持。两次失败的日志、截图、trace、checks和独立诊断JSON均保留在外部f14bx下，没有改产品代码以迎合断言。

正确验收同时要求：预算consumedRuns1/active空；一条completed epoch1；另一条未准入epoch0、没有执行转录及已结算代次；重启后预算与已准入记录完全相同，拒绝登记恢复failed epoch0、仍无转录/执行结算。没有将失败登记误计成第二次真实执行。最终五项桌面均通过：新增默认预算、原预算3项（race/未知用量/实际进程树排空）以及上一项默认交接。新默认用例无toolCall/本地角色注入，原README保持，7个Electron均exit0/signalnull、无关闭失败，运行28.6秒。后续只为截图滚动预算区域重复最终验收，单独保存此前通过证据。

证据目录 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bx/` 包括预算红日志、两次断言失败、branch-pre-scroll通过回执及最终branch回执/截图/退出记录。各阶段私有环境根finally清理；零正式App配置/Keychain/科研数据，不推送或发布。执行的是与dev:mock共用的默认服务器真实Electron夹具，未独立运行dev:mock launcher，也未新跑原生包或外部模型。

本轮只关闭整个小helper的使用索引；大server仍pending，补本分支部分回执，保留此前证据交接回执。其余参考独有脚本继续待核。合本地main并复验后才接续canonical；整体goal active。
