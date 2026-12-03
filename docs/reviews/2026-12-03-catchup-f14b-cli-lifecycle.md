# F14b 外部 CLI 生命周期验收

起点 EcoAI `e8357257`，独立分支 `codex/cli-lifecycle`；固定 DAWN 参考 `f8f0caab`。10次分步提交以 `b3a8fc8f` 合入本地 main，合并树与分支一致；main类型/重建、163项定向及17项真实Electron复验通过。F14其余适用差异及总目标继续，不推送或发布。

## 行为与保留边界

CLI 真正按前轮完成排队调用 driver；stop/abort 先撤销队列，排空期间拒绝新输入和模型选择，等待实际拥有的进程树及继承管道关闭。并发 stop 等待同一收尾；清理失败保留资源句柄及关闭准入，可重试，不发布假成功。Codex 中断后允许新的显式输入，Claude 中断结束长驻会话，包括尚未发话的会话。

POSIX 根以独立进程组启动，运行根仍使用本仓较强的 `killOwnedProcessTree`，包含独立子进程组；已退出根只使用保留的负 PGID，避免正 PID 复用。tracker 最多等待 close 1000ms，失败后的新尝试仍等待实际 close。共享 `process-tree.ts` 未修改。

所有 driver 回调核对具体 child，Runtime 事件与 Codex thread ID 核对精确 Live 身份及 stopped 状态。Claude 模型在旧资源排空成功后提交，新输入等待整个模型切换，连续选择串行；失败不会使下一轮静默使用未确认的新模型。保留 Claude resume、Codex thread_id、空闲 Codex 中断期间已生效的模型选择。

生产改动仅 `src/runtime/cli/{process,claude,codex,runtime}.ts`。EcoAI 品牌、历史身份、Native/科研授权、SQLite20、协议8.50、包0.0.7及依赖不变。新增错误沿原文诊断通道，无孤立翻译键；未扩大全局错误传输改动。

## 红灯、审查与修复

- 干净原 CLI 基线6文件80项通过。13项真实进程反例全部先失败：连续发话遗漏/提前派发、停止后排队调用、继承管道、根先退出及独立进程组。红灯每次收尾有期限，finally 只杀夹具私有标记或确切拥有树的 PID。
- `cleanup-failure.test.ts`最终14项：tracker超时重试、两个driver清理失败重试、重复stop共享、失败停止保持关闭准入、迟到模型结果、结束/替换Live、空闲Claude中断、Codex中断与模型选择、排空期间准入、模型失败后重试及真实OS并发模型切换。罕见失败使用明确注入，其余进程/参数断言用真实 Node 子进程。
- 独立审查发现 Claude 在清理前提交模型会造成失败选择静默生效；先补2项红灯（另含既存旧thread ID回写），后修复。复审又以真实OS复现并发输入先恢复而使用旧模型，补1项红灯后增加完整模型提交锁；最终 CLI 9文件107项通过，复审无新增P0/P1/P2。
- 桌面夹具复核发现缺少同步派发证据、停止返回时状态断言及有界救援。已在隔离 Electron 内观察真实 `spawn`/stdin 调用并委托原调用，第二IPC确认时即断言没有第二次派发；stop/abort返回立即断言PID退出，150ms后再查最新日志。Claude假CLI后代跨result存活，换模型前验证仍活，换后确认退出。停止IPC有2000ms期限，坏尾日志不阻止已记录PID救援，观察器恢复亦有期限。

## 最终验证

| 检查 | 实际结果 |
|---|---|
| 相邻CLI、SessionManager、进程树、Native清理、fault/i18n | 13文件163项通过，3.52s |
| 完整 Node，构建后冻结实现 | 500文件5037项通过，10项既有条件跳过，188.70s |
| 类型检查 / 完整构建 | 通过；构建保留既有大chunk提示 |
| 新增真实 Electron 生命周期 | 两家族共6场景；补强后15.4s通过，构建变异恢复后15.0s再次通过 |
| 原有CLI/模型/账本/桌面桥/终端交互 | 7文件31场景全部通过，2.1min |
| 夹具变异检验 | 仅隔离生成bundle注入提前派发、延迟清理却提前返回，各两家族共4断言正确失败；finally恢复原字节，前后SHA256一致 |
| 故障救援探针 | 原cleanup函数执行永久挂起IPC+损坏晚到日志，kill为计数器；约2005ms后救援先前记录PID、恢复观察器并清空集合；无OS信号 |
| 独立复核 | 核心实现、模型修复及夹具增量均审查；最终无新增P0/P1/P2 |

完整Node首轮没有先构建，科研子进程测试因缺少 `dist/electron/subagent-child.js` 等入口失败，并采到了正在加入的红灯。补构建后的中间轮仅并发模型反例失败，最终冻结实现完整重跑全部通过。保留失败日志，不将中间失败批次计为通过。

桌面初版错误假定单会话仍有tab，后又遗漏 `listSessions` 必填projectId；依实际界面/协议改用 `listTemporarySessions` 后通过。产品没有为适配测试而改动。同步派发/立即PID断言的有效性额外用生成构建变异验证，实际原有31场景无失败。

实际平台为macOS，使用测试专用假CLI及真正Electron/Node进程，未登录或调用正式Claude/Codex服务。未声称验证真实供应商账号或Windows/Linux进程树。UI/CSS、Native流式性能和内核路径未改，本切片没有重跑全量UI/视觉/性能/真实内核；此前F14a/F11c记录保留各自边界。

## 证据与合并

外部根 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14b/`：`red-cli.log`、`red-cleanup-failure.log`、`red-exit-model.log`、`red-abort-admission.log`、`red-review-findings.log`、`red-model-concurrent.log`保留反例；`green-model-concurrent.log`、`node-full-final.log`、`types-desktop-strict-final.log`、`build-final.log`、`desktop-regression.log`及`desktop-lifecycle-restored/`保留最终证据、截图、PID和同步派发JSON。

`mutate-desktop-validation.py`为生成bundle变异及finally恢复脚本，`mutation-validation.json`记录同一SHA256和预期失败；`probe-cleanup-rescue.mjs`保留纯内存故障救援探针。所有测试根由夹具finally移除，正式App配置/凭据/数据未作材料。

分步提交：设计、真实红灯、初始实现、失败反例、收尾/准入、模型确认/thread绑定、并发模型锁、桌面夹具、严格故障救援及最终记录。10次提交以b3a8fc8f本地no-ff合并，树哈希5bba214582cf041da2597fef5a9c8a3dbfdd433b与分支一致；main类型/重建、13文件163项4.34s及17真实Electron通过。仅清理已合并且干净的本切片worktree，保留分支与外部证据。main日志均在外部f14b根，F14其余审计不关闭。
