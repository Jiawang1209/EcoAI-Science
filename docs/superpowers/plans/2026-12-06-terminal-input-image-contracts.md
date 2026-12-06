# F14dg：终端图片与中文输入的验收

独立 `codex/terminal-input-image-contracts`，基线main `386af407`。原完整普通1071通过/32失败/3跳过保持；累计定向覆盖17项，其余15项及最终整轮待办，本项处理原936–939与973五项。

图片用例把Shell就绪固定为屏幕末尾美元号，当前合法zsh提示符为百分号。中文用例在按End后错误地把重定向写入引号，中文本身此前仍完整；End实际IPC数据与私有Shell绑定尚需诊断，不能预称产品UTF8缺陷或夹具原因。

- [x] 提交计划，真实隔离构建后以未改两文件全部6项复现旧红灯，保留输入冻结、终态及保护/清理回执。
- [x] 图片入口使用已有terminal-ready生产同源判据，限定实际PTY及cols/rows/raw snapshot；保留25秒原就绪等待和模式aria，不能只看alive。保留真实剪贴板2px图、预览解码、发送前无user、GUI同owner继续、拖入/移除/隐藏草稿/Normal不附图及能力拒绝；输出图补自然宽度验证，不伪造数据或改产品。
- [x] 中文先做观察诊断：原Locale/中文路径/物理End保持，原私有Shell中输出bindkey列表到自有文件，测试App内仅短暂观察目标PTY的writeToSession IPC，完整转发且finally还原，不记录其他请求/凭据；捕获End实发数据及绑定后再判修复。若缺私有绑定，单独在用例自有ZDOTDIR明确实测序列，不读写个人rc、不改HOME，不把无End键的替代操作冒称验证End。
- [x] 保留原中文ArrowLeft/Backspace/End编辑与proof精确字节、无乱码、右提示、EcoAI实际中文请求/新final及同owner转录、900px可用性与Normal返回；包括相关终端导航/上下文桌面实际复验，类型/凭据/完整隔离构建、最终fresh全UI及独立只读审查。多次提交合本地main，同头audit复验。
- [x] 池外来源单列，固定901及23旧组保持；恢复audit附着，托管归档实际观察路径/Git消失及分支保留再关闭资源。

正式App配置/凭据/数据不作夹具，私有终端与文件可追责；不改产品/依赖/门限/视觉基线，不构建main原631与保护文件、不替换安装App、不推送发布。剪贴板用原用例合成2px图片，不把真实用户内容作为材料；本机macOS/zsh证据不称其他OS/Shell验证。整体goal继续active。

资源关闭已实际观察：恢复audit附着后托管归档，附件archived_worktree、特性路径及Git条目消失，codex/terminal-input-image-contracts保留14f33726六次特性提交。8自有门根均已移除，4个自有zsh profile作为明确外部case证据保留；main631及保护SHA/inode不变。固定901/23旧组及全部原边界保持，新增后24组。原普通1071/32/3不变，本项覆盖5、累计22、其余10视觉与最终完整门继续；goal active。
