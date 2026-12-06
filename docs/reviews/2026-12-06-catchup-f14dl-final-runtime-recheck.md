# F14dl：完整追平验收第二次复验

实际运行头816b21624d1d4198b2e59e5614058c06d80874cf，独立托管`codex/final-runtime-recheck`。main、audit、runtime三树3660份跟踪输入逐字节相同、运行期间冻结；相对c585仅E2E及说明文档变化，产品/脚本/依赖/门配置保持。本报告记录失败终态，不宣布整体追平验收完成。

完整普通门1106项实际结束：1104通过、1失败、1原有设计取舍跳过，0重试、errors为空，3863.37秒。原04bc的32个失败与c585的7个失败均按同一spec ID本轮expected；原14visual全部通过且未更新快照，明确私有Python/R两项也在本轮通过。1196份原始退出记录均child-close 0/signal null并close-call-returned。唯一新失败为第964项Normal终端搜索：中文无结果查询后一次Escape未关闭搜索框，原25秒hidden断言失败；此前匹配、Enter/ShiftEnter和无结果状态已过，之后Shell草稿恢复、MetaF和CtrlR未执行。

只读trace确认Escape操作正常返回而搜索框持续可见，但没有实际isComposing/keyCode/composition记录。terminal-find忽略isComposing或229，已有ime工具讨论compositionend后的229假阳性，这是有源码依据的候选原因，尚非本例实测根因。后续独立分支先补被动事件诊断，保持原中文fill、一次Escape及全部原断言，不用sleep、重复Escape、换英文或点击关闭替代。

同一实际头前置12门均通过：

- 完整本机CI body：Node5831通过/22条件跳过，UI2586通过/0跳过，577.95秒；六个EcoAI独有源与原928字节相同，本轮38项原始测试通过。22条件跳过仍保留，不扩称全部由内核补测覆盖。
- 类型/凭据扫描/完整构建8.95秒；default/normal1106、kernel6、perf3，逐ID选集与F14di完全相同、内核不混入普通门。
- 明确解释器私有Py/R桌面2通过/0跳过、4正常App退出；kernel-node47通过/3显式启用跳过，另行drain3通过/0跳过、4波8个独立worker；专门内核桌面6通过/0跳过。
- 原性能3项通过：六组输入卡表面重画均3次、输入p95 25.8ms、IPC39867B，原门限7/150ms/1000000B保持。4倍CPU长历史frame p95 349ms、最大485ms，不能扩称全帧延迟达标。
- Home实际任务在首页期间完成并保持owner/PTY/草稿/任务身份；真实临时SQLite三定义峰值2、第三条排队后启动且各完成一次。默认和显式证据输出各8项通过、各16PNG及8正常退出。

所有13门私有运行根均实际移除，main原631及额外保护SHA/inode保持，audit八个固定路径原始状态及三份既有截图保持。runtime生成130份PNG/JSON已逐字节外部保存：原126份加composer-layout原writer生成的4份新PNG，分别为暗色toolbar/accent-hover及亮暗workspace-roomy；前轮菜单失败未走到这些输出。分支原件留待托管归档移除，不清理audit其他忽略产物。

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14dl/`。正式App配置/凭据/数据不作材料，HOME不覆盖，不构建main、不替换安装App、不推送发布。公开入口实际头仍是cec2/787的历史证明，当前相对787唯一产品变化为已验F14cz FilesView key；没有新的打包公开运行。其他OS、云Actions、真实付费供应商、科学质量及原MCP未知晚释放边界保持。

- [x] 保存完整CI/12前置门与普通1104/1/1真实终态、失败现场、逐ID和退出记录。
- [x] 130份已知生成物外部逐字节保存，源/main/audit保护与私有根清理核对。
- [x] 独立失败终态审查、合本地main登记当前矩阵，保留所有旧失败事实。
- [x] 恢复audit附着后托管归档，实际观察资源关闭后再登记；Escape独立诊断及下一完整普通门继续。

F14dl完整失败轮已保存：actual816b2162，完整CI Node5831通过/22条件跳过及UI2586/0、前置12门通过；普通1106实际1104通过/1失败/1原有设计取舍跳过，0重试、3863.37秒、1196正常退出。原32及F14di七失败均按同spec ID本轮expected，14visual及私有Py/R两项通过；唯一新失败964为Normal终端搜索中文无结果查询后Escape未关闭，根因待实际键盘/组词事件诊断，下游Shell草稿/MetaF/CtrlR未验证，不能称全量成功。资源关闭已实际观察：audit恢复附着后托管归档，附件archived_worktree、final-runtime-recheck路径及Git条目消失，分支保留0e3dcd53一份纯证据文档提交。130份生成截图/JSON先逐字节外部保存后随归档移除（原126+既有composer writer新增四PNG），13门私有根均移除，audit八固定路径及main原631/保护SHA/inode保持。固定901/27池外组和全部边界保持，不新增来源组；R20当前38项准确绑定本轮816b，旧982证明保留历史。当前矩阵明确1104/1/1失败轮，Escape独立诊断与下一完整门继续，goal active。
