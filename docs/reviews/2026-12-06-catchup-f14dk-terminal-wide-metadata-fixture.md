# F14dk：终端完整元信息的宽态验收

独立 `codex/terminal-wide-metadata-fixture`，基线 main ea182981。F14di 完整普通门实际1098通过/7失败/1跳过保持；F14dj定向关闭几何四项，本项处理935、954、955。原两文件筛选三案在隔离构建后全部失败，92.75秒；完整字段会在96列桌面触发既有compact策略，不能把隐藏的轮次或权限文字称为后端状态丢失。

新增E2E共用前提使用真实 BrowserWindow 内容1280×900，等待native和viewport均1280、同一PID；读取实际选中PTY的control，至少110列后才检查完整元信息。主进程IPC观察器原样转发全部参数及原response，只观察成功selectTerminal序号和resize目标，finally精确恢复原handler。新开前mark，等新选择；GUI路径先等自动PTY就绪，再显式新开，允许合法存在两个活跃PTY。同一实际PTY身份贯穿control和模式查询。未在CLI resume前增加owner订阅或点击GUI重连，未改产品compact逻辑、门限、超时或快照。

原历史五案未改；末案保留轮次1/2/3、输入输出及未知字段、原图显示与请求payload、同owner、任务数、两次重开及Normal往返。两权限案保留全部文字、GUI/CLI同步、继承与显式隔离、关闭和恢复断言。它们没有执行App重启；原末尾证明零user turns及无包含`/permissions`的请求，不能扩称零辅助请求。

调试失败证据均留存：ec767736错误要求唯一活跃PTY；791f856b的renderer观察器在项目reload后消失且清理错误掩盖原始异常；3dc3fc79保留reload后安装但bridge包装未观察到实际IPC。84285553改为原样透传主进程观察后历史单案通过，e9b1cfb5权限两案及11桌面通过；只读审查再指出旧first-alive查询及旧resize可能错配，5aa37b4f用成功选择序号和同ID彻底绑定。

最终实际5aa37b4f：11相关真实桌面76.13秒，0失败/跳过/重试、errors为空、12正常App退出；三受影响案共9个阶段均实测123列、native1280，全部handler恢复。CLI usage/tui 62项全过，含原窄态检查；类型/凭据扫描/完整隔离构建8.58秒。fresh全UI272文件2586项131.29秒通过、0跳过。相关context-return三案不改。上述证据并非新的完整普通门通过，下一完整1106项仍必需。

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14dk/`。各门运行期间输入冻结；main原631构建文件及额外保护SHA/inode保持，私有运行根移除。正式App配置、凭据和数据不作夹具，HOME不覆盖，不构建main，不替换安装App、不推送发布。本机模拟供应商的软件验收不等于其他OS、真实供应商或科学质量。

- [x] 原三案红灯、调试失败保留、成功选择身份关联及全部原断言。
- [x] 最终11桌面、62 CLI、类型/凭据/完整构建、fresh全UI。
- [x] 独立最终审查、合本地main后同头audit实机复验与来源登记。
- [x] 恢复audit附着、托管归档实际观察后关闭资源。

main实际运行头e9f1636adf724e76f629cb3d70e7a6abf520d701：同头audit类型/凭据/完整构建8.54秒、同11桌面76.32秒/12正常退出通过，0失败/跳过/重试、errors为空，3660输入保持。三案9阶段仍为同selection/resize/control身份、123列/native1280、全部精确handler恢复；fresh UI准确绑定5aa37b4f，到main仅两份说明MD变化。独立main/来源复核通过，候选先备份旧原字节后原子发布，仅outer runtimeMain及新增两E2E和helper池外组，固定901/26旧组和全部边界保持，新增后27组。15自有门根实际移除，分支无须另存的非构建忽略产物，audit其他忽略产物不清理，原三份截图及main原631/保护SHA/inode保持。资源归档仍待实际观察；旧完整1098/7/1不改写，下一完整普通门必需。

F14dk增量关闭：5aa37b4f 11桌面、62 CLI及2586全UI，main实际e9f1636a同头audit构建/11桌面通过、12正常退出；三案9阶段实际123列/native1280，成功UI选择序号、resize/control和mode查询绑定同PTY，全部handler精确恢复。保留原红灯及调试失败，不改compact产品规则或任何原断言。资源关闭已实际观察：恢复audit附着后托管归档，附件archived_worktree、特性路径/Git条目消失，codex/terminal-wide-metadata-fixture保留e00b8fc2九次特性提交。15自有门根移除，分支无非构建忽略产物，audit其他忽略产物不清理，原三份截图及main原631/保护SHA/inode保持。固定901/26旧组和全部边界保持，新增后27组。F14di1098/7/1原终态保持；其中七项均已有定向闭合，但下一完整普通门仍必需，goal active。
