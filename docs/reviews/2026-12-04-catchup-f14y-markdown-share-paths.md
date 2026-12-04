# F14y Markdown共享文档的相对图片与链接

状态：4次分步提交已以`6c4bec16`合入本地main并完成复验；合并树`cbe1058411e36af14ef64ea8dd9166a4d980b424`与分支`297e62e9`一致。基线`9fe2ba89`，分支`codex/markdown-share-paths`，固定参考DAWN `f8f0caab`。

## 问题与实现

Markdown文档位于`//server/share/...`时，旧`resolveMarkdownFile`保留单根却折叠了共享路径的双斜杠，导致图片读取和脚本预览回调收到`/server/share/...`，路径身份已变。

仅恢复参考的一行前缀判定，分别保留双根、单根和相对/盘符路径。引用自身的URL/绝对路径/编码拒绝、相对段规范化、内部不可导航marker及读取/打开的宿主权限门均不变。保留已有文档的共享身份，不额外授予共享盘访问或发送网络请求。

## 验收

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14y/`。

- 原5项Markdown测试通过（`baseline-original.log`，按原测试名过滤，新增13项未运行）。最初异步baseline尚未结束就加入测试，故`baseline.log`实际已包含新增例，不能当原5项基线，保留原日志。
- 新旧共18项先3失败/15通过（`red.log`）：两个共享前缀解析和实际FilePreview图片读取回调丢双斜杠。新增渲染测试还确认链接经过Markdown清洗后点击进入共享脚本预览回调，未直接导航；单根/盘符/相对路径及7类不安全引用控制保留。
- 修复后相关Node/UI回归23文件254项通过（`regression-branch.log`，7.57s），含全部18项、文件浏览/访问和交付检查。类型、完整Electron/CLI/UI构建、全库/暂存区凭据扫描通过；构建保留原direct-eval与大chunk提示。
- 项目现有真实Electron用例`Markdown 相对图片实际解码，分步脚本链接进入只读预览`通过（`desktop-branch.log`，4.2s）：私有目录生成PNG实际`naturalWidth=1000`，点击Python和R脚本进入只读预览，Notebook未执行。截图`desktop-branch/.../markdown-relative-files.png`已检查，灰色图为fixture生成的真实单色PNG。退出诊断正常，全部fixture根删除，外层仅有自有编译缓存并已清理（`desktop-branch-cleanup.json`）。
- 首次桌面筛选以`^`锚定完整测试标题导致未选中测试（`invocation-desktop-branch.log`）；改成原测试名子串后实际执行通过，未修改用例或降低断言。
- 独立只读复核未发现待修P0/P1/P2，确认最小改动、清洗/回调与既有守卫，未替代实际运行验收。

main复验：2文件22项通过（`acceptance-main.log`，4.48s），类型/完整重建/全库与暂存区凭据扫描通过。真实Electron同一用例再次通过（`desktop-main.log`，3.6s），原图片解码/脚本不执行断言保留；`main-summary.json`确认分支/main正常退出、fixture根及外层自有根清理。外部`run-markdown-desktop.py`可重放。main最终补记仅文档。

## 边界

实际桌面为macOS arm64；UNC形式在解析和组件回调中专项验证，真实Electron验收为本机相对资源回归，不构成Windows/SMB真实连接验收。jsdom图片fixture只验证data URL与回调，真实解码证据单列。

配置、数据库、会话、工作区及桌面profile均为隔离夹具，不使用正式App/Keychain/科研数据，不推送发布。完整来源/功能差异矩阵继续，总goal未完成。
