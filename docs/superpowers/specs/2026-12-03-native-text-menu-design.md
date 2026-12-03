# F14d 原生文字右键菜单

起点2bf0ff95，独立codex/native-text-menu，固定DAWN f8f0caab，延续已授权功能追平/本地合并流程。

选择Electron原生编辑角色并沿Chromium isEditable/selectionText/editFlags启用；编辑框提供撤销/重做/剪切/复制/粘贴/删除/全选，只读选区仅复制，空白区域无文字菜单。现有会话自定义右键菜单保持。自定义DOM菜单会重新实现IME/系统剪贴板语义，故采用参考原生角色方案。

修改仅独立纯模板函数和窗口webContents context-menu接线；无协议、数据、品牌或依赖变化。先3项模板红灯，再迁入最小实现；真实Electron验证context-menu事件、构造的Menu与草稿/正文/侧边对话。测试拦截私有App的Menu.popup避免干扰桌面，macOS将角色与相应Chromium编辑命令分别验证，不能宣称点过真实OS弹窗。剪贴板仅在内存保存并finally恢复，不输出原内容。类型/构建、相邻Electron与UI及相关桌面、独立复核后本地no-ff合main复验；不推送发布，不动正式App配置/凭据/数据。总F14/goal继续。
