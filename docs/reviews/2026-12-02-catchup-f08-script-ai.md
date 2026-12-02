# F08 AI 差异审阅与连续脚本关联验收

仓库 EcoAI-Science，分支 `codex/script-ai`，基线 `f8e7ad1e`；参考 DAWN 冻结提交 `f8f0caab` 中的 `133933b6`、`771daa3e`、`e02d788a`、`5b6a600d`、`17bd9530`、`d86bd619`。本切片不包含 F09 图像历史与原图导出。

## 行为及边界

- 原生对话打开编辑器后自动跟随原脚本，关闭面板仍关联；顶栏返回、打开另一脚本更换目标、编辑器结束联动。状态按当前窗口和原会话/项目/SSH 工作区隔离，重启不承诺恢复草稿和审阅请求。
- 每次发送携带完整未保存草稿（128 KiB 上限）；选区请求携带完整草稿和选区。精确匹配实际前置用户消息中的请求上下文，处理 CRLF/textarea 归一化、附件路径变化、未知/歧义/过期标记和语言不匹配。
- 代码回复提供差异审阅窗口，列原目标、行号及真实增删；连续关联更新全文，显式选区请求可选择全文/仅选区。1 MiB 与 20000 行差异上限、计算预算限制阻止不可审阅的大改动。应用只写原草稿，保留原文件路径/保存版本，可单步撤销；保存、运行另行操作。草稿已改变、保存/运行中或错 scope 时拒绝覆盖。
- 引用、内核快捷指令、粘贴保护、附件令牌只处理用户要求，脚本包保留原始内容。队列取回、历史编辑、箭头召回仅还原要求，重发使用最新草稿；脚本请求发送失败不覆盖等待期间新输入。
- F07 的 CodeMirror historyField 窗口缓存、语言 Compartment、稳定 owner actions 全部保留。新增 `$editStatus` 显式订阅让缓存代码块更新 pending/applied/expired，普通 App render 不使 Context 失稳。
- 新增 UI 直接依赖 `diff ^8.0.4`，沿用已锁定的同版本包；没有新增协议操作或数据库迁移（协议 8.43、schema 20 不变）。保留 EcoAI 品牌和历史内部 dawn 上下文标记。

## 验证及修复证据

- F07 定向基线 3 文件、54 通过。首轮 F08 红灯 6 文件：16 失败、13 既有通过，缺少请求/关联/审阅能力；新增稳定 review actions 测试先失败。实现后 10 文件 132 通过，缓存入口状态/mentions 4 文件 31 通过。
- 首次核心回归缺少 `退回输入框` 导入导致两项失败，类型检查定位相同问题，补导入后恢复通过。完整首轮 613 文件中 612 通过；6392 项通过、2 项 i18n 失败、10 既有条件跳过。根因是缺 expired 翻译和两条旧选区文案孤儿，已修正。
- 独立只读审查按 superpowers:requesting-code-review 执行。审查复现参考实现的单次选区 prompt 没有外层 envelope：真实 U+2060 被清理、脚本中的附件令牌被替换，原请求匹配成功但处理后失效。补 composer 红灯，再对实际 pending one-shot 生成不可变包，保留原 request.prompt 和 ID；无连续关联时同样保护，多份或重复请求拒绝。参数化附件用例和 Unicode 用例转绿。
- 新增 selected 请求取回后按最新草稿重发；发送失败时保留新输入且仅回填要求的红绿证据。相关最终 5 文件 64 项通过。`npm run typecheck` 和完整构建通过；保留现有大 chunk、jsdom canvas 和 Electron 取消加载诊断，不声称零警告。
- 首批 8 个 Electron 场景通过（1.1 分钟）：本地原文件身份、审阅前磁盘/草稿不变、显式应用/undo/redo、保存后返回原脚本、重载后请求失效、CRLF、生成期间手改冲突、片段替换、真实 R 全文/选区绘图、连续修改/结束联动/切换目标及队列/历史恢复。
- 增补实机场景：显式 `/usr/bin/python3` 内核的审阅后全文输出 43、同一内核后续选区输出 44；`/usr/local/bin/R` + IRkernel/ggplot2 真实绘图；850×650 英文连续关联差异窗口、无选区模式和应用后撤销；真实回环 SSH 原路径及单连接，审阅/应用不写盘，外部修改后显式保存拒绝覆盖并保留草稿。

- 最终 Node/UI：613 文件、6398 项通过、10 项既有条件跳过（156.45 秒）。独立审查修复后 4 文件 56 项复验通过，未发现第二项有证据缺陷。
- 首轮最终 Electron 37 项中 36 通过，F07 文件预览用例出现保存多一个末尾换行。独立记录 CM state/DOM 的两次复跑都未复现，保留原 trace；未定位到产品写入层缺陷。该用例改走 CodeMirror 的真实全选键盘命令，并增加保存前完整源码断言，磁盘内容仍要求逐字节相同；完整交互回归重新执行，不放宽断言或增加重试。

- 修改测试输入路径后，完整 Electron 最终复验 37 项全部通过（2.6 分钟），未跳过；14 项既有视觉检查通过（29.3 秒），没有更新视觉基线。生产代码仍是已通过 6398 项的同一版本。

- 性能最终 3 项通过（1.5 分钟）：六组输入表面重画 3/3/4/4/4/4 次，typing p95 16.7ms、事件 IPC 40203 bytes；保留原 7 次 / 150ms / 1MB 门限。帧时间属于诊断值，不能据此承诺任意慢机器表现。JSON 记录已复制到证据根 performance-results。

本地 main 通过 no-ff 合并 `57b622c0`，合并树与已验收分支的 src/tests/e2e/package/lock 完全一致。main 上 `npm ls diff --depth=0` 确认 8.0.4，完整构建通过；35 文件、489 项定向检查全部通过（10.19 秒）。随后验收提交仅更新 docs，不改变已验证实现。最终工作区清理只移除本轮隔离 worktree 和两份 /tmp 参考补丁，保留分支及外部证据。

## 回放及验证范围

证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-02-catchup/f08/`，包含基线、红绿、首轮失败日志/trace、最终 Electron 截图及审查复验。已查看中文暗色窄屏差异、真实 R 图形、英文窄屏和 SSH 冲突截图。

运行：`npm run typecheck`、`npm run build`；`npx vitest run --project node --project ui --maxWorkers=4`；`DAWN_TEST_PYTHON=/usr/bin/python3 npx playwright test e2e/code-editor-ai.spec.ts e2e/linked-script.spec.ts e2e/code-editor.spec.ts e2e/code-editor-wrap.spec.ts e2e/code-editor-runtime.spec.ts e2e/script-preview.spec.ts e2e/app-home.spec.ts e2e/responsive-workbench.spec.ts e2e/onboarding-startup.spec.ts`；`npx playwright test e2e/visual.spec.ts`；`npx playwright test -c playwright.perf.config.ts`。输出目录用 `--output` 指向隔离证据根。

模型往返采用隔离本地协议服务，证明请求/响应链路，不代表真实供应商的代码生成质量。内核和回环 SSH/SFTP 是真实进程/协议；尚未验证 Windows/Linux 实机、任意公网 SSH/供应商和慢机器保证。所有 App user-data、配置、数据库和工作区使用测试夹具自己的临时根并清理，正式 App 数据/凭据未作为测试材料。只本地合并，不推送、发布或替换安装版。

后续证据更新（2026-12-03）：F09 用真实实体按键复现了本报告所记“末尾换行”现象；已确认原生跨行全选替换的浏览器 DOM 读回边界。产品修复、撤销语义与红绿证据见 [F09 验收](2026-12-02-catchup-f09-plot-gallery.md)，原 F08 时点记录保留。
