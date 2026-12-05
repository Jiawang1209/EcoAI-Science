# F14at 预览标题滚动与对齐

F14as扩展回归发现既有预览按钮中心偏移5.5px。修改前main65c1f4b6完整重建后的独立实机控制同样失败；新诊断实机亦失败5.5px。操作区offsetHeight40/clientHeight29，11px原生横向滚动条使内部按钮与外侧关闭入口错位。该控制不走F14as迟到读取分支。

仅给标题内部文件名和操作滚动区加scrollbar-width:none，保留overflow:auto、全文和原生键盘滚动/焦点；正文、目录、组件源码不变。旧1px门未调整，未改快照。

最终5项真实Electron18.7s通过，无skip/flaky：新增280px长文件名/操作横向溢出诊断中心差0、文件名ArrowRight滚动40px、操作Tab滚动64px；Enter真实展开/还原并保留焦点、Tab关闭返回原文件行，源文件保持、0推理请求。原3项预览收起/窄坞/产物返回和长Markdown预览均通过。5正常退出、所有私有fixture与外层TMP清理；类型、完整Electron/CLI/UI构建、凭据扫描通过。旧/新截图人工确认。

独立只读审查及新增激活门复核无阻断项。边界明确保留：极窄长文件名时操作视口46px，68px按钮标签可部分裁切，焦点可达与键盘激活已实测，不称所有按钮完整显示或跨平台验收。此为既有布局边界，不扩展为新的按钮优先级改造。

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14at/`；旧main控制见相邻f14as/layout-base*。无正式App配置/凭据/研究数据夹具，不推送发布。待本地main复验，再将F14as更新到此基线完成原8项整组；整体来源矩阵和goal仍active。
