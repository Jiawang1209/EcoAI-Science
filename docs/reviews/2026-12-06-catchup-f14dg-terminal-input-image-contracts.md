# F14dg：终端图片与中文输入验收

独立 `codex/terminal-input-image-contracts`，基线main `386af407`。未改两份E2E，先隔离构建，再真实复现6项中1通过/5失败，146.16秒；旧图片入口把合法zsh百分号提示符排除，中文物理End后重定向留在引号内。完整旧普通1071/32/3保持，不把定向复验拼为新全量结果。

观察提交221ab12d保留原失败操作，仅记录目标PTY真实writeToSession：物理End实际发送ESC[F、UTF8十六进制1b5b46；同一个私有交互Shell的bindkey列表仅有ESC O F到end-of-line，没有ESC[F。该次观察仍真实失败，28.24秒，证据保留。IPC完整参数及返回值透传，finally精确恢复原handler，不修改或延迟输入。

33882e26仅维护两份E2E。图片入口先要求项目下唯一PTY，以其实际cols/rows及raw snapshot交已有terminalReady生产同源解析，保留25秒就绪与15秒模式aria。保留合成2px真实剪贴板、发送前零user、内联及预览、GUI同owner继续、拖入移除、隐藏草稿、Normal不附图及能力拒绝；输出图片新增内联与预览自然宽度2。中文用例自有testInfo输出ZDOTDIR明确绑定实测ESC[F，HISTFILE=/dev/null、SAVEHIST=0、不读个人rc或改变HOME；不是默认用户Shell或其他OS证明。保留物理ArrowLeft/Backspace/End、proof文件精确中文内容、无乱码、右提示符、实际中文请求及final、同owner转录、900px可用性和Normal返回。

四份文件18项真实桌面通过，65.96秒，0失败/跳过/重试，18正常Electron退出；相关上下文3项及导航9项未改。同头类型/凭据扫描/完整隔离构建9.09秒，fresh完整UI272文件2586项132.23秒通过，0失败/跳过；独立只读实现审查无阻塞。三张UTF8截图已查看，中文回复和窄窗可读；shell截图中cat尚未显示读回结果，proof内容由磁盘精确断言及通过终态证明。End JSON、同Shell绑定dump、用例自有profile及PNG明确保留在外部case证据。

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14dg/`。全部终态门输入冻结、main原631文件及额外保护SHA/inode保持、私有运行根移除。未改产品/依赖/配置/阈值/视觉基线；剪贴板沿用原用例合成图片，不读取真实用户内容作为材料。不使用正式App配置/凭据/数据，不替换安装App、不构建main、不推送发布。

- [x] 原6项红灯、物理End观察红灯、最终18桌面、fresh全UI及独立实现审查。
- [x] 合本地main后同头audit实际复验与池外来源登记。
- [x] 恢复audit附着、实际托管归档观察后关闭资源。

本项覆盖原936–939及973五项，累计22项，其余10项视觉及最终完整门仍待办，goal active。

main实际运行头6a9088b96deb0e6054fb31eecec1bb946b96b728：同头audit类型/凭据/完整构建8.66秒，四文件18桌面65.88秒通过，0失败/跳过/重试、18正常退出、errors为空；3652输入保持。物理End仍实传1b5b46、原IPC恢复、同私有Shell绑定准确；中文磁盘断言及图片功能保留。fresh UI准确绑定33882e26，到该main仅两说明MD变化。独立main/来源复核通过，来源已备份旧原字节并原子发布，仅outer runtimeMain及新增两测试池外组，固定901/23旧组与全部边界保持、新增后24组。8自有门根移除、main631及保护身份保持，4个自有profile明确保留为外部case证据；资源归档尚待实际观察。

资源关闭已实际观察：恢复audit附着后托管归档，附件archived_worktree、特性路径及Git条目消失，codex/terminal-input-image-contracts保留14f33726六次特性提交。8自有门根均已移除，4个自有zsh profile作为明确外部case证据保留；main631及保护SHA/inode不变。固定901/23旧组及全部原边界保持，新增后24组。原普通1071/32/3不变，本项覆盖5、累计22、其余10视觉与最终完整门继续；goal active。
