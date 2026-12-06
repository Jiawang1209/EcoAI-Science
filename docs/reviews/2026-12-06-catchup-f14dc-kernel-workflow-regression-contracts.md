# F14dc：Notebook导出与停止真实内核的验收

独立 `codex/kernel-workflow-regression-contracts`，基线main `99e73af8`。只修改两份原E2E及共用单向观察helper：明确Python组的exact保存入口；显式DAWN_TEST_PYTHON优先、无显式变量保留旧回退；Notebook输入按main textarea定位、模型wire与可见用户文字分别核对；原sleep30停止后补同PID/命名空间继续执行。产品、配置、依赖、视觉基线及原门限未改。

红灯准确头d7e1b138：解释器选择夹具已准备、旧Save.first保留，7项5通过/2失败77.18秒；不是两文件完全未改，也不能据保存前失败称真实Python已运行。仅修Save的ddac8c42实际7通过19.21秒，0跳过，原下游全部执行。

最终dd06f95a实际22桌面通过59.83秒、22正常退出，0失败/跳过/重试，包含原7、rich export2及前项F14db13全部默认调用者回归。真实agent定义x=42、人手x*2=84；下一轮精确wire包含Python代码、84输出和“继续”，同owner新“继续”user后有新精确final回复，GUI用户turn仅“继续”。原两cell来源、代码、ipynb84输出与Markdown均保留并执行，导出副本留在外部证据目录。

停止用例仍是先输出“开始了”再sleep30，保留原10秒内idle、cell/tool中断和Send可用。分支实际103ms回到空闲，之后GUI在相同PID4940及已有os命名空间输出STOP_CONTINUE 4940 42；没有以新空内核替代。截图已查看，可见Notebook42/84和中断状态；续跑输出在当前截图滚动区下方，由实际DOM断言与JSON证明，不称截图显示全部输出。证据中executable字段仅所配置解释器路径，未单独实测sys.executable。

同头类型/凭据扫描/完整隔离构建9.94秒通过；最终fresh完整UI272文件2586项通过139.81秒，零失败/跳过。独立只读分支实现审查通过；main同头audit复验、来源登记及实际归档见后续记录。所有已终态门输入保持、main原631及额外保护文件SHA/inode保持，自有根移除。

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14dc/`。本机真实Python配确定性模型和自有数据，只作软件流程验收，不称科研准确性、付费服务或跨平台验证；不使用正式App数据、不替换安装App、不构建main、不推送发布。helper默认wire仍等于marker，本项可显式精确wire与GUI文字分开；旧F14db历史验收保留，本次已重新回归13调用者。

- [x] 旧保存红灯、仅修入口真实下游、最终22桌面及fresh完整UI、独立只读审查。
- [x] 合本地main后同头audit构建/桌面、池外来源登记。
- [x] 恢复audit附着、托管归档并实际观察资源关闭。

原完整普通Electron保持04bc946c的1071通过/32失败/3跳过。本项定向覆盖471/580两项，累计11项，其余21项及最终完整普通/视觉门仍待处理。固定901来源pending0不代表整体完成，goal继续active。

main实际运行头d53dbb5c0f11d604f4729e23c96737f877099673：同头audit类型/凭据/完整构建9.46秒、22桌面59.02秒/22正常退出通过，0失败/跳过/重试，errors为空，3644输入保持。六份新回复证明与导出副本保持；Stop实际100ms，原PID9463续算42。到fresh UI头dd06f95a仅两份说明MD变化。独立main及来源审查通过；候选仅新增三份池外测试与outerruntimeMain，旧901/19组/所有原边界不变，旧helper SHA保留历史。本项8个自有门根均删除，main原631及保护身份保持；发布和托管归档的实际观察见资源关闭回执。

资源关闭已实际观察：audit恢复附着、main/audit同步9d2d33ea后托管归档，附件archived_worktree、特性路径及Git条目消失，分支保留9d2d33ea的六次特性提交。来源已原子发布，旧canonical字节备份current-consumer-queue-before-f14dc.json；901行/19旧组及全部原边界保持，新增后20组。8门自有根删除、main631及保护身份保持，实际观察后才勾资源。整体goal active，其他21项及最终完整门继续。
