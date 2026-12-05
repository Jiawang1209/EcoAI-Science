# F14ci：交接演练失败资源清理

基线main f60d09a1a9cee8121857957dd9f119669ec8360f，固定DAWN参考仍为f8f0caabc0ba138c389b3b1edf1cc618c55acb42。独立codex/handoff-rehearsal-failure-cleanup分支，只修复旧rehearse:handoff的资源所有权。未读取正式.env、启动正式App、使用正式凭据或科研数据，不推送发布。

旧脚本在发布源就绪之后，launch、firstWindow或首屏等待失败会直接抛错；已启动的应用缺少外层所有者，feed也没有finally。四类冻结回归使用实际HTTP feed与所属Node子进程，旧代码0通过/4失败，测试自身finally随后救援。真实dev Electron窗口首屏失败同样显示feed关闭0次、应用关闭0次、子进程仍活且端点仍响应。该证据是被控制器导入的实际入口；不据此声称所有独立CLI非捕获错误都会永久留下资源，因为框架退出清理还可能介入。

实现e15ee570：启动后立即缓存应用与ChildProcess，顶层统一finally，无论应用清理是否失败都尝试关闭feed；两次正常阶段关闭也经过同一所有者。优雅关闭限定10秒，关闭失败/超时则尝试清理拥有的树，强制救援仍抛错；原始错误与清理错误聚合，保留诊断目录并打印路径。

独立只读审查发现并补齐的边界均有记录：

- 主进程先退出而独立组或继承管道的后代仍活，第一版修复的新增回归5通过/2失败。增加运行期50ms父子关系见证与已见证PID/lstart校验；只对活根使用既有即时树清理，对已退出根不通过其编号重新推定亲子关系，也不向历史PGID发信号。
- 单次ps失败之后立即恢复，原两次刷新判定可能漏过存活后代。新增ps-flap实际入口红灯，改为每轮同一状态先检查unknown再检查live。身份变化/进程表不可用明确失败，不向未知实例发信号。
- 真实原生late-orphan补采发现，Playwright应用已退出后process()句柄不可再取，导致原始失败之外又出现TypeError且job未清理。启动时缓存ChildProcess后同一原生路径通过；有效红灯及控制器救援均保留。

最后冻结分支32 tests/5files、typecheck、security:check与完整build全部通过，0失败/跳过，34.24秒。包含9类实际入口失败资源回归、4项受控进程身份/状态安全回归及原有CLI/打包启动/凭据交接控制。最后一轮测试运行头仍为计划提交0a8642d3、源码尚待提交；以rehearse SHA c0eee88d6fbc876d5042d3cf4ae8859d30107e6d2b058f8e5ff2f1eac0e4625c和冻结测试SHA042a7e2dd2047cdb574c3b269e56a53156ea9a87ede61f1a041975d59d72b6e6关联实现，不混称测试运行头。

| 最终分支原生失败夹具 | 秒数 | 核对结果 |
|---|---:|---|
| launch | 0.32 | 未启动应用，feed关闭，原始错误保留。 |
| firstWindow | 0.84 | 应用正常退出0，feed关闭。 |
| ready | 0.85 | 应用正常退出0，feed关闭。 |
| close拒绝 | 0.84 | 本次应用SIGKILL，原始错误与关闭错误均保留。 |
| orphan | 2.84 | 根正常退出，已见证独立job被收回，救援仍是失败。 |
| late-orphan | 3.13 | 运行途中新增job，根先退出；缓存句柄与见证实例仍能清理。 |
| close挂起 | 11.00 | 10秒关闭上限触发，本次应用SIGKILL，超时及原始错误均保留。 |

七例测试控制器均exit0表示预期失败及清理断言通过，被测演练本身仍抛失败。六例实际启动了dev Electron fixture窗口；launch例在启动边界拒绝。所有例都使用实际共享HTTP feed、合成.env/包路径适配及拥有的私有目录，原生窗口仅显示Owned rehearsal cleanup fixture，不是EcoAI打包UI。端点全部拒绝、应用/fixture job检查均在控制器救援之前，诊断目录当时仍存在，随后测试自己移除拥有的外层根。外部50ms观察共124个进程记录（包含观察到的ps等），最终无观察残留；不是完整进程普查。父任务已实际查看基线窗口截图。

最终独立只读代码/规格复核未发现合入阻塞项。证据根/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ci/保留原四红、后代两红、ps-flap红、原生句柄红、冻结绿、全部控制器/历史夹具、截图、进程记录及frozen-inputs.json。

边界：见证间隔50ms，不能保证在两次观察之间出生、脱离已见证亲子关系的独立后代能被发现；ps lstart具有系统时间精度，不是原子进程句柄或对恶意PID复用的证明。PID复用安全用受控状态模拟，未强迫真实系统复用PID。旧.env/API/引导选择器、真实凭据换包、完整npm公开交接流程和其他平台未验收。因此本来源仍保留needs-current-indexed-consumer-evidence，仅追加failureCleanupAcceptance；固定901行、raw及25待验不因本片减少，新helper与两项回归另记矩阵外。旧接受、其他900行及原两项开放边界保持，整体goal active。

下一步在本地main合并相同源码后复验32项及原生七例，核对源码连续性与受保护额外bundle，再更新当前来源证据、恢复审计树并归档功能树。

main复验完成：三次分支提交经独立只读代码/规格/文档审查后，以fe1f7040f62cdad9be4b4524904eebe150b8f7f6合入本地main。直接main运行32 tests/5files、类型/凭据扫描/完整构建全部通过（34.58秒，0失败/跳过），四份源/测试SHA逐字节同分支冻结输入；不需要source export，也没有运行完整旧公开npm交接流程。

直接main原生七例也通过：launch0.30秒、firstWindow0.85秒、ready0.83秒、close拒绝0.86秒、orphan2.93秒、late-orphan3.03秒、close超时10.80秒。相同错误/退出信号、救援前应用/job终态、端点关闭与诊断保留断言全部保持；103个观察记录最终无观察残留，外层私有根全部移除。main原有额外evaluate-current-api.js的SHA cfa3c49560be7d710149694d68caeb0760145909c711fae4aaeaa7e057fb4d74与inode468618666保持。

外部source-continuity.json和候选登记再次断言：仅更新handoff来源当前SHA/差异定位与部分failureCleanupAcceptance；原状态仍待验，其他900行/旧接受字段/既有矩阵外记录/原两项开放边界/已解析F14cg候选原样保留，901行raw及25待验不变。新增helper和两回归记矩阵外。最后仅文档收尾，实际验收源码头固定fe1f7040；收尾复核后原字节备份、原子接续canonical，恢复审计树并归档功能树，最终状态见外部f14ci/final-state.json。整体goal active，无推送发布。
