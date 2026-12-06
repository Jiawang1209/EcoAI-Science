# F14cu：四个公开演练入口当前消费者

沿用F14计划与既有audit分支。固定f8参考，完整阅读四份来源差异，将旧内联步骤逐项映射到当前共享helper。若发现实际功能缺口，另开codex功能分支；本轮证据不预设通过。

- [x] 冻结main/audit cec2c8a6、canonical和四完整差异；保护2090运行输入、main631/audit629构建及额外bundle身份。
- [x] 映射fresh/update/handoff/real-update原有判据与当前helper、退出/清理/隔离边界；默认真实API与系统钥匙串保留但不使用正式数据验收。
- [x] 当前main运行相关Node/UI、类型和凭据扫描；两份独立源码导出仅修改测试版本元数据后完整构建/签名验证，所有正式源码与共享Electron保持。
- [ ] 从当前main公开npm入口实际执行首次使用Python/PTY/设置、坏密文重填/同task重启、交接恢复/缺交接负向、两ZIP换包自动重启与错包拒绝；原始日志/退出/输入不变与清理单独留证，不把本机合成验收当付费API/系统ACL/跨平台验收。
- [ ] 独立只读复核候选四行及其他897行/901来源摘要、旧接受/14outside/四resolved/两原边界；验收不足保留pending，不预先更新canonical。
- [ ] 分次文档提交并本地main接续；确认本次审计文档接续无新增源码/测试/依赖改动，F14cv独立修复另列、main/audit清洁、两自有测试包和全部运行根清理实证后才关闭资源项。四来源完成不等于整体功能追平，F14与goal保持active。

main运行输入在本轮无产品改动，直接在main复验公开链路；最后文档接续只更新runtimeMain，实际runtimeAcceptanceMain保留受测头，不因文档提交重复运行相同的重型场景。

F14cu核对途中：main187Node/11UI/类型扫描、两独立构建/签名及fresh182.22s/update76.07s/handoff41.4s通过；real-update原公开入口60秒ready超时exit1，原失败/根清理保留。诊断导出162297ms才ready且完成自动换包，另开F14cv独立功能分支修复预算；四来源/canonical仍4pending，不把诊断或计划当原入口通过。

F14cv最终接受后接续：当前7e2c8dc7与7878994e的2091受测输入相同；fresh/update实际仍为cec2c8a6，26/25导入源码及所用函数/完整可达代码静态连续性另证，不冒称新运行。真实换包/错包/handoff为7878994e实际结果。原60秒失败、162297ms导出诊断和独立F14cv修复均保留；待最终四行复核再登记，0pending仅是来源核对进度。
