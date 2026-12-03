# F14d 原生文字菜单验收（进行中）

起点2bf0ff95，分支codex/native-text-menu，HEAD实现6f902e02。生产仅text-context-menu.ts及main.ts窗口接线24行，无协议/包/schema/品牌/依赖变化。固定参考f8f0caab。

纯模板按Chromium的isEditable/selectionText/editFlags组原生角色，编辑框撤销/重做/剪切/复制/粘贴/删除/全选，只读选区仅复制，空白无菜单。自定义会话菜单保持。首次红灯为模块缺失，3测试未执行，不声称3个行为红灯。

当前类型/构建通过，Electron及i18n21文件200项通过、2既有条件跳过；真实Electron2菜单接线＋6CLI生命周期共8场景22.2s通过。macOS测试拦截私有app Menu.popup，只验证构造的role及对应Chromium编辑命令，未点击真实OS弹窗。

## 合并前必须解决的夹具P2

独立审查确认两处finally逐格式clipboard.writeBuffer会因每次独立写事务清空之前内容，不能完整恢复用户多格式剪贴板；还会丢多item结构。因此尚未合main。不可简单改成clipboard.write后宣称保留任意格式。

后续在macOS采用NSPasteboard全item/types/raw bytes内存快照和单次writeObjects恢复。用隔离命名pasteboard先验证多item/任意自定义格式的往返，绝不把原始用户剪贴板存盘、传argv或输出工具日志。恢复JSON只走stdin；在首次写一般剪贴板前确认所有格式可读取/构建，全部item就绪后再clearContents＋一次writeObjects，比较结果仅输出布尔/计数。非mac如无同等完整能力，应在改剪贴板前拒绝/跳过该平台fixture，不用不完整恢复冒充支持。

证据外部/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14d/：red-menu.log、green-menu.log、types.log、build.log、desktop.log及desktop/。独立审查生产无P0/P1/P2，夹具问题先修后再次验收；随后多次提交、本地main复验，不推送/发布，不动正式App数据。F14余项/总goal保持active。
