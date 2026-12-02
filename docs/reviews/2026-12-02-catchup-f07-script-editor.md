# F07 脚本编辑与内核运行验收

目标仓库 EcoAI-Science，分支 `codex/script-editor`，基线 `8150af72`；参考 DAWN `8877a6b1`、`c7c18651`、`8071eae6`、`f12fc2f4`、`f0767d04`，冻结参考仍为 `f8f0caab`。F08 AI 差异/连续关联及 F09 图像浏览分别实施。

## 实现与边界

- 完整代码块和脚本预览可按需打开侧边编辑区，对话与输入框保留原位，历史消息不改写。窗口内以会话/项目/服务器/工作目录为 scope 保留草稿和选区；关闭、回首页、切换会话可再打开，其他会话不显示原编辑区。
- CodeMirror 在 UI 层 lazy 加载：state/view/commands/language/lang-python/legacy-modes/search/autocomplete 和 lezer/highlight 共九个直接依赖，本轮 lock 增加 17 个包。提供 Python/R 高亮、空格缩进、折叠、括号、查找、撤销、离线补全、自动换行。补全只用本地语法和当前文档，不运行内核或引入 LSP。
- `readCodeDocument` / `saveCodeDocument` 严格单 owner，协议 8.42 → 8.43；测试服务端替身同步，dev:mock 使用真实 WorkbenchBackend。没有注册为 AI 工具。既有文件浏览协议和本地路径守卫保持原有行为，没有整体搬入 DAWN 后续浏览器结构。
- 完整读写有效 UTF-8，1 MiB 上限，不把截断预览/二进制/非法编码保存为脚本。新本地文件只接受工作区内相对路径、父目录须存在；显式打开的已有绝对路径保持身份。SHA256 版本与文件身份检查、独占临时文件及受控提交，冲突保留草稿，用户明确放弃并重读才替换。
- SSH/SFTP 完整读写沿用现有连接。保留权限，超时/迟到 OPEN/CLOSE 有清理和队列释放；已有文件替换要求服务器声明 `posix-rename@openssh.com`，不回退到删除原文件后覆盖。测试夹具仅在显式选项下声明并真实处理该扩展，既有拒绝扩展场景保持不支持。
- 全文、选区和快捷键使用当前原生会话 Python/R 内核；运行不隐式保存，其他语言/会话明确显示运行边界。实际 cell ID 对应输出、失败、中断和旧结果提示；选区可带回原输入框，补充要求后由用户发送。
- 语言和换行通过 CodeMirror Compartment 重配置，保留 EditorView、草稿、选区与撤销。EcoAI 品牌、安装/加密身份、引导状态和 F04/F06 输入/布局修复保留。SQLite schema 仍为 20。

## 验证

- 原文件/SSH/预览/坞基线 5 文件、77 项通过。新增测试先因六个模块缺失及操作未注册失败，旧协议中的 50 项仍通过；没有把“缺模块”当作运行能力验证。
- 定向文件、远端、状态、UI、协议、后端/IPC/server 共 26 文件、488 项通过。真实 SFTP 场景先 13 项通过，覆盖原子覆盖成功、版本冲突、0751/0666 权限、完整大文本/有界读取、非原子拒绝和卡住的 OPEN/READ/CLOSE；二进制、非法编码和超过 1 MiB 另由文档单元测试覆盖。审查后加入 writer CLOSE 场景，最终真实 SFTP 14 项通过。
- 初次真实 Electron 5 项中 3 通过、2 失败：一处夹具仍找 DAWN 标题及 F08 关联入口，已改为 EcoAI 和本轮代码块入口；另一处执行已在主对话得到 `42`，但移除 F09 依赖时误删普通输出行，补组件红灯后恢复 KernelOutputRow，相同 Python 场景通过。
- 补充 R/Python 实机用 `/usr/local/bin/R` 和 `/usr/bin/python3`：两种语言均验证本地补全键盘接受、共享变量输出 `42`、真实错误、开始标记后中断 30 秒执行，再输出 `44` 证明同内核继续使用。原 Python 选区场景输出 `42/43`，不会执行未选中的异常行。
- 远端实机使用本机回环 SSH 和临时 SFTP：编辑区创建文件、原子替换、保留 0751、外部修改冲突保留人工草稿、明确重读、连接数保持 1。没有使用真实生产服务器。
- 运行补充夹具曾把后台自动标题请求计为“补全请求”，去掉不稳定的总请求数判断；离线补全由实际键盘结果及纯本地补全模块/单元测试证明，不以总模型请求数替代。无对应产品改动。
- 语言切换的可访问名称不刷新先经组件复现；Compartment 修复后 55 条相关检查通过，并由真实引导切英文验证编辑框、保存入口、草稿和撤销不丢失。
- 审查前 Node/UI 604 文件、6306 项通过、10 项既有条件跳过（151.47 秒），Electron 回归 26 项通过（1.6 分钟）。审查修复后 605 文件、6311 项通过、10 跳过（159.23 秒）。缓存入口语言修复后的最后完整 Node/UI：605 文件、6312 通过、10 条件跳过（164.06 秒）；最终 26 个实机场景均通过（1.7 分钟），14 项视觉通过（33.7 秒），视觉基线不变。
- 稳定 actions 后的实机复验首轮 25 通过、1 失败，定位到缓存代码块新增入口未订阅语言；给 LazyCodeRenderer 和 ScriptPreview 明确订阅 $lang，保持上下文稳定而不依赖 App 重画刷新语言。补了红绿检查，72 条相关检查、类型及原英文关闭/重开撤销两项实机通过；独立复核确认没有破坏稳定 actions。夹具的英文入口名称同时改为字典实际值。
- 类型检查和完整 Electron/CLI/UI 构建通过。既有 14 项视觉全通过（34.7 秒），没有更新任何视觉基线。查看浅/暗色、窄窗、英文、Python/R 输出与远端保存截图。
- 性能首轮 2 项通过、输入门 1 项失败（p95 170.6ms >150ms，IPC 39438 bytes <1MB）。审查确认每次 App render 都重建的编辑上下文会绕过代码块祖先 memo；改为同 owner 稳定、旧 owner 调用失效的 actions façade，两条确定性检查验证消费者不随回调更新重画且执行最新合法回调。修复后独占输入门 p95 13.2ms、IPC 39591 bytes 通过，完整性能复验：3 项全部通过（1.5 分钟）：六组输入表面重画 3/3/3/3/3/3 次、输入 p95 16.3ms、IPC 36225 bytes；没有改变原 7 次/150ms/1MB 门限。原预算未改变。
- 合并前按 superpowers:requesting-code-review 做独立只读审查，提出并修复 3 项：远端 writer CLOSE 不返回导致保存/队列卡死，关闭/切换编辑区丢撤销，以及不稳定上下文触发代码块重画。均有红绿检查；7 文件 99 项相关检查及独立 3 文件 54 项复验通过，审查确认原 3 项已解决且无其他可操作问题。撤销仅保留 historyField 数据，重新挂载时使用当前回调，文本/显式重读版本不匹配则丢弃旧历史；没有把旧视图或回调跨会话复用。远端 writer 只在已独占获得 OPEN 后提前结束超时，并通过捕获的原连接清理临时文件；测试证明第二次保存能在迟到 CLOSE 之前完成，后续迟到清理不改变目标。合并后构建/定向检查：本地 main 合并 `c945412c` 后，按 lock 补齐 17 个依赖包，完整构建通过；27 文件、403 条定向检查全部通过（10.33 秒）。最终验收提交只包含 README/docs，不改变已验证实现。

## 证据与实际范围

证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-02-catchup/f07/`。保留 baseline/red/targeted、output-red/green、atomic-sftp-red/green、locale-red/green、首轮失败 trace、最终实机、全量、视觉和性能日志。截图写在外部证据目录，本轮曾产生的单张 worktree/output 图片已移至证据目录，测试也改为 info.outputPath。

所有配置、数据库、工作区、模型密钥和 SSH 账号/目录均为隔离夹具；R/Python 是本机真实解释器，模型服务为本地模拟。正式 App 配置/凭据/数据、系统钥匙串和正式安装未作为测试材料。初次 npm 安装仅因下载重试延迟后成功，没有更改网络或认证配置；认证项不写入代码和证据。

乐观版本比较与最终 rename 之间仍存在任意外部写入者的竞争窗口；不宣称全局文件锁。未保存草稿属于当前窗口，不承诺跨应用重启。Windows/Linux 真应用、真实互联网 SSH、真实云模型、正式安装升级与科学结果准确性未代验。保留既有 chunk、jsdom canvas、Node 提醒及夹具重载取消日志，不宣称控制台零警告。仅本地合并，无推送、发布或正式安装替换。

回放：`npm run typecheck`、`npm run build`；`npx vitest run --project=node --project=ui --maxWorkers=4`；`DAWN_TEST_PYTHON=/usr/bin/python3 npx playwright test e2e/code-editor.spec.ts e2e/code-editor-wrap.spec.ts e2e/code-editor-runtime.spec.ts e2e/script-preview.spec.ts e2e/app-home.spec.ts e2e/responsive-workbench.spec.ts e2e/onboarding-startup.spec.ts`；`npx playwright test e2e/visual.spec.ts`；`npx playwright test -c playwright.perf.config.ts`。
