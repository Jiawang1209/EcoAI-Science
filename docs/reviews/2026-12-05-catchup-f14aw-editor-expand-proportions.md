# F14aw 编辑器默认展开比例

固定参考DAWN `f8f0caabc0ba138c389b3b1edf1cc618c55acb42`，本地基线main `cfbf6d19`。分支 `codex/editor-expand-proportions`。外部证据根 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14aw/`。

## 问题与实现

App.showCodeEditor 在当前面板窄于默认显示宽时，旧调用把受窗口约束的像素宽重新除以视口保存。1080视口下正文预算将默认显示限制为336px，旧保存比例0.311111，之后1920视口仅597px。参考调用resetWorkbenchDock保存默认1/3，布局解析器仍在窄窗显示336px，拉宽后恢复640px。

仅替换这一行调用，复用已有resetWorkbenchDock；用户更宽0.5偏好保留，宽窗仍960px。未改变拖动、最大/最小宽、脚本读写或运行逻辑。

## 反例与分支验证

- 真实App挂载旧实现1失败1阳性通过：0.311111不等于1/3，较宽0.5保持。初次readCodeDocument夹具version用了v1而协议要求64hex，另存ui-initial-invalid-version.log，修正夹具后才取得上述有效红例。
- 真实隔离Electron旧实现1失败1阳性通过，10.69s，3正常退出/1真正重启。resize-observations.json记录窄窗336px、旧宽窗597px，源脚本SHA保持、0模型请求；较宽控制960px且重启保持。未人工注入DOM或编辑器状态。
- 改后10组75相关UI通过，5.95s；含新App行为、稳定编辑上下文、比例布局、编辑器状态/AI状态、文件根导航、启动、服务商目录和本地工具。新测试误带Playwright的exact选项导致初次类型检查失败，已删除不属于Testing Library的选项；类型重验通过，新App2项重验通过。初次类型失败单列，未称全部首轮绿。
- 类型最终通过、完整Electron/CLI/UI构建通过、凭据扫描通过。完整构建存在原有体积提示，未调阈值。
- 实际桌面完整6项25.27s通过，无skip/flaky；8正常code0退出、2真正重启。两新增用例真实宿主读取私有脚本→文件预览→编辑，1080→1920→重启再打开；新比例1/3/640px和较宽0.5/960px保持，脚本SHA不变、无横向页面溢出、新两例全程0模型请求。保留既有长行换行/语言切换撤销历史、面板按钮与键盘/窄窗控制。Electron退出JSON和私有根清理已检查。用page视口尺寸验证真实Electron渲染布局，未宣称原生屏幕/跨平台验证。

红例宽窗和修复后真正重启截图已人工查看，默认编辑区实际变宽、对话与编辑仍并列。外部run-desktop.py及JSON保留完整命令、生产指纹、统计和清理记录。未使用正式配置、凭据、研究数据，不推送发布。

独立只读复核未发现Critical/Important/Minor问题；审查源码/测试/JSON，未再次执行测试或构建。main收据待合入后追加；总功能矩阵仍进行中。


## 本地main复验

分支4次提交f16f4c92/e9317a31/cba65ce8/83f0cfb0，以ff6f71fe合本地main，合并树49a29c9a与分支一致。main10组75项5.74s、类型/完整重建/凭据扫描通过；同组6真实桌面23.38s，无skip/flaky，8正常code0退出/2真正重启。默认1/3、640px及较宽0.5、960px在重启后保持，新两例脚本SHA不变/0模型请求，私有根全清。

App源码和UI入口指纹与分支相同；Electron原始bundle SHA不同，未将其冒称一致。保存完整差异后逐字节确认：仅共享node_modules软链接导致的956处`../../../../Desktop/Github_repos/EcoAI-Science/node_modules/`相对前缀，精确替换该前缀后与main完全相同。electron-build-prefix-proof.json与main-verification-summary.json保留证据；比较工具初次difflib耗时已停止并改用系统diff，不是产品失败。

本片关闭；完整来源/功能/构建资源矩阵及总goal仍active，无推送或发布。
