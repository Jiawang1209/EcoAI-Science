# F14d 原生文字菜单验收

起点2bf0ff95，分支codex/native-text-menu，6次分步提交已以d054504c和3c7a5796合本地main。生产仅text-context-menu.ts及main.ts窗口接线24行，无协议/包/schema/品牌/依赖变化。固定参考f8f0caab。

纯模板按Chromium的isEditable/selectionText/editFlags组原生角色，编辑框撤销/重做/剪切/复制/粘贴/删除/全选，只读选区仅复制，空白无菜单。自定义会话菜单保持。首次红灯为模块缺失，3测试未执行，不声称3个行为红灯。

当前类型/构建通过，Electron及i18n21文件200项通过、2既有条件跳过；真实Electron2菜单接线＋6CLI生命周期共8场景22.2s通过。macOS测试拦截私有app Menu.popup，只验证构造的role及对应Chromium编辑命令，未点击真实OS弹窗。

## 已解决的夹具P2

独立审查确认两处finally逐格式clipboard.writeBuffer会因每次独立写事务清空之前内容，不能完整恢复用户多格式剪贴板；还会丢多item结构。因此当时暂缓合main；后续完整修复及复验见下。不可简单改成clipboard.write后宣称保留任意格式。

后续在macOS采用NSPasteboard全item/types/raw bytes内存快照和单次writeObjects恢复。用隔离命名pasteboard先验证多item/任意自定义格式的往返，绝不把原始用户剪贴板存盘、传argv或输出工具日志。恢复JSON只走stdin；在首次写一般剪贴板前确认所有格式可读取/构建，全部item就绪后再clearContents＋一次writeObjects，比较结果仅输出布尔/计数。非mac如无同等完整能力，应在改剪贴板前拒绝/跳过该平台fixture，不用不完整恢复冒充支持。

证据外部/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14d/：red-menu.log、green-menu.log、types.log、build.log、desktop.log及desktop/。独立审查生产无P0/P1/P2，夹具问题先修后再次验收；随后多次提交、本地main复验，不推送/发布，不动正式App数据。F14余项/总goal保持active。

## 修复与最终分支验证

新增测试专用clipboard-state.ts，macOS逐NSPasteboardItem/全部type/raw bytes快照。固定JXA代码在argv，敏感payload只走stdin/stdout管道和Node内存，无磁盘/诊断输出；10s/32MiB有界。全部item/格式校验构建后才clear并单次writeObjects，恢复后全量内存比较。无法完整快照时在首次修改前拒绝，非mac在修改前跳过该fixture，明确未验证其OS菜单。

随机命名pasteboard真实测试（非general）覆盖2items/4types、二进制、空值、非法base64拒绝且原内容不变、清空/释放。模板及原生快照4项通过；相邻Electron/i18n200项（2既有skip）、类型/构建通过。修复后2项真实窗口5.5s通过，finally恢复菜单拦截及全部剪贴板内容。独立再次重放4项通过，复审无P0/P1/P2。先前8场景含6CLI22.2s通过，菜单验收在夹具修复后单独重跑，不把旧夹具结果外推为完整恢复证明。

生产仅2文件24行，UI/CSS/Native/协议/依赖不变，沿F14c完整Node/UI7446、视觉14/性能3已有证据及边界，本切片未重复这些无关套件。已完成本地main合并、类型/重建及相邻/实际桌面复验，不推送发布，原审计池其余项目继续。

最终main验收：类型/完整重建、22文件201项通过（2既有条件跳过）16.15s、正文/文件自定义菜单兼容共3桌面8.9s通过。补充首次修改前validate全部item可构建后，4原生测试/类型和2桌面6.1s再次通过，增量独立审查无P0/P1/P2。3c7a5796合并树与ab2442a5分支一致。保留分支及f14d外部证据，仅清理已合并干净worktree；下一独立切片MCP案例卡多文本/structuredContent，其他F14差异仍待审。
