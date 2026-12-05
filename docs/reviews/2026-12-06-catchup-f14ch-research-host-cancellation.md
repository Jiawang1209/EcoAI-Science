# F14ch：科研 API 宿主取消及退出

基线 main 7688f7e4175088265e6d1eb268f75792d6568d18，固定参考仍f8f0caabc0ba138c389b3b1edf1cc618c55acb42。独立 codex/research-host-cancellation-exit 分支完善科研评估宿主取消，不推送发布，不使用正式 App/profile/凭据/科研数据。

两个实际缺口：Node信号已取消时，runResearchEvaluation 可保存未完成报告并返回，宿主仍打印完成摘要/exit0；原生 Electron 的OS SIGINT还会直接触发before-quit，绕过Node SIGINT回调，提前exit0。独立最小原生探针确有READY→BEFORE_QUIT→WILL_QUIT→EXIT0/QUIT0，没有NODE_SIGINT。本次公开入口旧版在拥有的HTTPS端点收到第一个请求后，只向所属Electron发送SIGINT，退出0且research.json尚未保存；这次已到达推理，不是无效preflight。

生命周期回归逐步补齐并冻结为5场景：SIGINT、SIGTERM、native-quit、清理期间取消、正常。冻结测试源码95efdc9c559564395b5aae6cbca86c31a81b6c2de9ce79bef328f2a70e53ed14在旧代码4红/1正常对照通过，四红均为应退出1却收到0。中间一次正常对照也检查了旧代码本不存在的监听器清理，已修正为仅在注册该监听时核对对应移除，再冻结有效对照。原始中间记录均保留。

实现只改evaluate-current-api.ts：拥有before-quit监听、preventDefault并合并原生/进程取消signal；等待现有执行和gate清理；评估返回后检查取消；成功摘要推迟到gate关闭后，清理期间新取消也退出1；finally移除本次原生监听，由原有唯一app.exit出口结束。research-cli.ts字节未变，真实公开命令验证它消费子宿主退出码并由Node父进程清理host lease。

分支55 tests/8files、typecheck、security:check和完整build全部通过，零失败/跳过，14.90秒。branch-checks头为计划89f66c61，包含当时待提交源码；以API SHA75c483346e81cb7e6c1fcaf8f7505e204ebc8fd4b1b8555b42d0d5e9cfa4560b及冻结测试SHA关联实现0c8e1c2c253c7a1e98a99a647e5be7ca97dfc21b，不混称测试运行头。

公开 `npm run evaluate:science -- --research-current-api OUTPUT PROFILE deepseek deepseek-flash automatic-plan LIMIT BATCH` 实际跑Node→Electron→Pi→自有TLS端点→共享确定性模型。测试仅追加mock-keychain参数和自有CA，不修改被测取消/报告/额度逻辑；profile内为合成明文凭据，不证明正式加密凭据解密或真实模型科研质量。所有实际出站模型请求只到本机TLS服务。

| 最终分支原生补采 | 退出与请求 | 证据 |
|---|---|---|
| SIGINT，4.46秒 | exit1，forwarded1/inFlight0 | single cancelled、multi not-run，原始研究报告和gate计数保留，不打印成功摘要。 |
| SIGTERM，4.66秒 | exit1，forwarded1/inFlight0 | 同样先取消/排空再退出，父宿主根移除。 |
| 正常，6.58秒 | exit0，forwarded14/limit30 | single/multi均accepted，qualifiedPairs1，完成摘要在清理后输出。 |
| 额度4，4.76秒 | exit0，forwarded3/denied2 | qualifiedPairs0，实验正常测到配额拒绝；不能把实验完成误称科研交付成功。 |

四例凭据/config/sentinel前后SHA相同，host lease根及外层私有根清理，TLS active归零。补采观察63个后代进程、6条Pi entry命令，均无观察残留；抽样不等于完整进程普查。此前未采PID的同四场景也通过，作为历史证据保留，不重复计算成新功能数。首次原生探针把mock-keychain放在entry之前导致argv偏移、preflight未到推理，已用独立argv探针确认并改到完整参数末尾；该次不算产品红灯。

独立只读审查未发现阻断，支持实现及两个当前消费者登记。证据根 /Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ch/ 包含固定差异、冻结红/绿、原生argv/signal探针、baseline-sigint-native和branch-observed四例、控制器/观察器源码及后续continuity/候选。

main复验边界：直接main跑55项/类型/安全/完整构建；公开原生四例使用全部tracked main输入逐SHA相同的自有source export。这样不覆盖main已有受保护额外evaluate-current-api.js（cfa3…b4d74），须验证其SHA/inode和main HEAD/status保持、export清理；不能表述为直接main cwd的原生命令。只测试automatic-plan的本地TLS夹具；其他模式、加密profile/真实付费provider、GUI/跨平台及原有MCP晚释放未明边界不扩大。

待main复验与收尾只读审查后，拟登记evaluate-current-api及未改字节的research-cli两处当前消费者，pending27→25。其余899行对象/旧Acceptance/缺席历史/outside/原两边界和已解析F14cg候选保持；只更新API一行当前摘要，测试另记矩阵外，901 raw588/271/35/7不变。整体goal active。

main复验完成：三次分支提交在独立只读代码/文档审查后合为4b4cdf94784296420df2d8b56f4d634986306592。直接main55 tests/8files、类型/凭据扫描/完整构建再次通过（14.21秒，0失败/跳过）。随后拥有的main-source export逐SHA匹配3535个tracked输入，真实公开原生四例通过：SIGINT4.60秒/exit1，SIGTERM4.57秒/exit1，正常6.73秒/exit0/14请求/1合格对，额度4场景4.82秒/exit0/3请求2拒绝/0合格对。其余gate/profile/报告清理条件同分支全部保持；63个后代、6条Pi entry观察均无残留。执行bundle SHA53e803…7490与分支原生验收相同。

独立verify-native.py还直接复算两模式温度数据14/18/22/26的n4/均值20°C、实际脚本/报告存在及原CSV字节保留，检查所有profile前后SHA、cancelled/not-run与计数排空、取消不打印成功摘要，以及console不含合成凭据。3535输入的export及每次TLS/host私有根移除；原main额外bundle cfa3…b4d74和inode468618666始终保持，main HEAD/status在验收期间保持。后续仅文档，实际验收源码头固定4b4cdf94；原生执行位置仍如实为main-source export。

候选登记两行、只改变API当前SHA，其余899对象及旧接受/缺席/outside/两边界/F14cg解析状态保持。新增生命周期回归和原startup mock接口兼容修改记矩阵外，901 raw及25待验不变口径；research core的其他事项继续待审计，不因一次API夹具对照整体关闭。收尾独立复核后原字节备份并原子接续canonical，恢复审计树、归档功能树；最终实际状态见外部f14ch/final-state.json。整体goal active，无推送发布。
