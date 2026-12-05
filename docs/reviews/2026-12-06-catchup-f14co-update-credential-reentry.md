# F14co：旧凭据重填与拒绝创建后的幽灵任务

从main5adc5044405e8034aefe2a4dc7bebef26d45e270开codex/update-credential-reentry，继续固定DAWN参考f8f0caabc0ba138c389b3b1edf1cc618c55acb42的公开更新演练消费者。完整演练实际发现产品凭据准入留下会话记录、重启迁出幽灵任务，现修复该根因。正式App配置/凭据/科研数据未用，只有自有Git导出签名包、私有数据和合成key；不推送发布、不替换安装App。

公开rehearse:update新增--isolated EXE EVIDENCE，先验证参数再读.env；默认真实key/系统keychain模式复用完整流程并严格要求OK，但本轮不执行、不将本地模型当作真实ACL。新编排沿用唯一共享模型服务/精确授权代理、环境和正常原生进程owner，HOME不变，短/private/tmp自有根。种下encrypted:true的deepseek坏密文和独立ssh:old坏密文，没有handoff。生产首次IPC必须先于成功预热，目标无法解密必须在预热后，不能把缺日志当正常。3000ms是从CDP页面可用后等待app-shell的DOM预算，与旧脚本firstWindow后的3秒同类，不代表进程spawn/冷OS3秒。owner默认仍30000，额外保留PID/预算/实际等待。

当前升级用户已有凭据不会自动弹向导；实机25.80秒证实旧自动向导提示期望失败，导航栏进入四步引导后Key页能看见实际无法解密提示。生产元数据verified=true/configured=[]/broken=[deepseek]，无模型请求，正常quit0/观察余留[]/自有根清理。旧参数入口在.env上失败1红；共享afterSave2红/原hook2控制通过，新日志模块起初是加载错误，未冒称10个行为失败。新日志验证器10例核对正序、缺项、失败预热及目标/其他凭据提前解密等控制。

完整新流程用实际createTask核对坏凭据必须拒绝、无任务和无授权模型调用；从导航栏重开当前引导，Key页可见错误后重填，在翻页之前通过可选afterSave验证提示消失/metadata修复、encrypted:true/0600/无明文、独立SSH密文与工作区哨兵保持。完成实际聊天后正常关闭，再起同一profile，验证无需重填、凭据SHA保持、唯一原task ID和完整两次用户消息；最后再收到完整回复。错误、嵌套清理错误/原stack分别脱敏保留，救援仍失败；签名/输入样本/全部包内dist在外部核对，不碰正式存储。

该完整流程最初在旧自有包41.79秒红：实际凭据拒绝已返回、当时listTasks=[]，重启却多出无标题的task，其session ID/工作区对应负向createTask。两个原生进程均quit0/无余留，源包和根清理保持。根因为SessionManager.create先做工作区bootstrap和store.insert，才按实际native route验凭据；被拒绝记录以exited/-1留下，启动迁移会把没有task的session当旧会话迁入。不能删除或放宽重启只许原任务的断言。

生产改动仅src/session/manager.ts：沿用原forkTranscript及最后模型切换的实际route，凭据门移到UUID/工作区引导写入/落库前，错误内容和hasCredential调用次数不改。分叉不能退回默认provider；真正通过准入后runtime.start失败仍保留exited/-1诊断。既有fork测试只将“未通过准入也有新失败row”的实现假设改为“无新row”，其选定route、零启动和原历史字节门保留；没有清理已有数据或修改迁移算法。

新增实际SQLite文件关闭重开+migrate的plain/fork负向、工作区未写入，以及合法创建/真实启动失败控制：旧4红4对照，修复后保留原断言。最终20文件166Node、11UI、类型/凭据扫描/完整构建36.59秒通过。检查执行HEAD a2008622时manager未提交，随后实现e37b14867b614b5fcc9d174eca596e500f59b77e由检查前后SHA与Git blob逐份绑定；公开演练helper先在c5b1b64a提交。

两个自有包分别独立Git导出并完整构建/验签：旧plan-head81d037ed45.98秒，修复e37b148640.23秒，版本均0.0.7；770个运行源码输入仅manager一份不同，其他769保持，原旧包/失败/metadata独立保留。完全相同公开helper字节和任务计数断言下，新包完整update37.95秒通过：生产IPC/预热/失败日志、拒绝/重填/警告清除、加密文件与SSH/哨兵、重开同一task/两轮历史和2次正常关闭。当前共享helper下原fresh65.34秒（实际Python/PTY/设置，1正常关闭）及handoff44.28秒（3正常关闭）通过。全程无重试转绿、跳过断言或改成新任务规避历史；实际请求含辅助/验证/标题，最后排空逐run记录，不声称0全部推理。

初步独立只读审查未发现代码阻断，确认fork路由/启动失败语义及旧实机红；三入口完成后还须最终证据复核，再本地main同组检查/三公开入口复验、来源和构建连续性。源码登记范围将是manager与rehearse-update两行（其余899保持），manager已消费者记录保持、update仅隔离模式部分接受仍pending，17来源待证据不减；旧嵌套/矩阵外接受、原两边界、已解析候选保持，不把当前helper复验倒推成F14ck物理换包当前字节接受。真实API/系统ACL/冷OS/其他平台仍未验；原MCP未知晚释放原因没有被本片修复。

证据根 /Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14co 包含原始红绿JSON、两包构建/签名/源差异、旧UI探针、完整update原失败与通过、fresh/handoff兼容、startup原文、SQLite控制、源码绑定和截图。父任务已查看旧Key页警告、保存后警告清除和重启仅一会话的真实截图。整体追平goal active，main与资源归档完成后才关闭本片计划。

main复验完成：六次分支提交以9dd8dd9c7296ad248200c67c20a29a064fc2efc1合入本地main；同组166Node/20文件、11UI、类型/凭据扫描/完整构建37.38秒通过，0失败/跳过。三个公开入口update49.02秒、fresh62.76秒、handoff44.59秒全部通过，2/1/3正常关闭；update仍唯一原task和两用户消息，坏凭据调用0授权、预热/失败顺序、加密/SSH/哨兵和重启保持。fresh实际Python/PTY/settings、handoff生产恢复/缺失负向保持；最终请求全部排空并分别保留辅助/验证/标题计数，不把分支和main样本相加成独立功能数量。

main与branch628个构建文件626原字节相同，主/子仅956/379精确依赖前缀差异，限定替换后整字节相同；两自有包各770运行输入与627dist/签名、共享Electron原SHA保持，受保护main额外evaluate-current-api.js原SHA+inode保持。当前来源候选只追加manager与update两行，其他899行/旧嵌套和矩阵外接受/F14cn历史/原两边界/已解析候选保持，全部901当前SHA核对；manager仍consumer/update仍pending，17→17。待最终只读复核后原字节备份/原子登记和两个自有包清理、审计恢复/托管归档核对，尚未勾选最后两计划项。

收尾已完成：最终独立只读复核main原证据及完整候选无阻断，canonical原字节备份后原子登记，仅manager/update两来源更新、17→17。main最后排空请求update4+1+1=6授权/1故意拒绝、fresh5+1+1=7/1、handoff3+1+2=6/1，各自保留不倒推其他样本。两自有包/导出根仅在main三入口完成、各自770输入/627dist/签名及共享Electron复核后删除，正式App不动。审计工作树已恢复；功能树managed archive后确认archived_worktree类型、物理路径/Git条目均不存在，codex/update-credential-reentry分支b5644a17保留，最后两计划项才勾选。实际运行验收头仍9dd8dd9c，后续仅文档/runtimeMain元数据；外部f14co/final-state.json记录收尾。此片关闭，完整追平目标继续active，无推送发布。
