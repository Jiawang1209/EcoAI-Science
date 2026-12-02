# F09 图像放大、会话历史与原图导出验收

实施/验收跨 2026-12-02 至 12-03。EcoAI-Science 分支 `codex/plot-gallery`，基线 `90580aaa`；参考 DAWN `7d2d45a2`，冻结比较点仍为 `f8f0caab`。本切片不改变内核/数据库/协议，不增加依赖。

## 功能及保留边界

- 从现有会话 Cell 派生 PNG/JPEG/SVG 图形列表，保留稳定 cell/output ID、执行号、实际已记录语言和绘图源码，不增加图片缓存。默认跟随最新，手选旧图固定其身份，选回最新恢复跟随；当前图不会在控制台重复出现。
- 内联对话、Notebook、侧编辑器复用原生放大窗口。支持适应窗口/实际尺寸、Tab 焦点约束、Escape/关闭/背景退出并返回触发点、上一/下一和历史列表。切换会话清除旧窗口/选择；重开编辑区、应用重载从持久转录重新派生图形历史。
- PNG/JPEG 直接使用原 base64，SVG 显示时 URI 编码并保留 XML 原文；手动导出使用原始载荷，不重绘/截图。文件名前缀为 `ecoai-plot-`，扩展名正确、路径字符受限。提示为“已发起图片导出”，不把取消当保存成功。
- 普通 stream、文本、错误、未知图像类型、空图和超限提示沿原有 KernelOutputRow。保留 F07 撤销缓存和 locale Compartment、F08 稳定 actions/editStatus、单次不可变上下文和失败恢复；相关原文件及产品身份代码没有被整体覆盖。两个新图片组件显式订阅语言，切换语言不重置窗口尺寸或固定图片。
- 没有 package/lock、协议版本 8.43、schema 20、正式安装身份/引导配置或截图基线变化。

## 已执行验证

- 编辑器/AI 基线 2 文件 50 通过，独立 main 的 Notebook 基线 2 文件 35 通过。新增 2 文件红灯：12 条缺少放大/导出/历史的失败断言，模型模块尚不存在。基础实现后 6 文件 103 通过。
- 两条语言测试先复现打开的窗口/独立图库仍保留中文标签，再加显式 locale 订阅，7 文件 109 项通过；Notebook 共享组件集成后模型/图库 2 文件 19 项通过。类型检查和完整构建通过。
- 显式 `/usr/local/bin/R` + IRkernel/ggplot2：真实多图、全文和后续选区绘图、旧图固定、新图跟随、错误后保留图形/错误输出、PNG/SVG 导出逐字节相同、取消导出、原尺寸/适应、键盘焦点、明暗/窄屏、切换会话和应用重载；首条场景通过（14.7 秒）。
- 增补 3 条实机场景全部通过（24.1 秒）：上述完整 R 流程；R 原生 JPEG 400px 原始导出并在 Notebook 放大；显式 `/usr/bin/python3` 通过标准库构造有效 PNG、IPython 显示 PNG/SVG，保留普通文本，在 850×650 英文窗口切图/导出/关闭。PNG/JPEG/SVG 文件与内核原始载荷逐字节比较，取消场景不会报告“已保存”。
- 按 superpowers:requesting-code-review 做独立只读审查，复验相关 2 文件 19 项通过。审查确认会话隔离、删除/清空选择回退、原文导出、焦点边界和 F07/F08 修复均保留，没有发现可操作缺陷。

- 首次 Node/UI 全量 615 文件中 6416 项通过、1 项失败、10 既有跳过；失败为旧 SFTP 停滞测试给后续正常传输也设 5ms。限定短期限仅用于故意停滞流后，14 条 SFTP 通过，完整 6417 通过（144.36 秒）。产品超时未改。
- 首次 42 条交互回归 41 通过，旧折叠/输入测试多一末尾空行。原生全选键盘 + insertText 同样失败；进一步真实首键记录确认 CM/原生选区覆盖全文 [0,39]，输入 p 后 CM 及 DOM 变成 p\n，纠正此前“只是测试 fill”的判断。这是原生整篇跨行替换边界，未放宽源码/可见行断言。
- 加 `exactWholeDocumentInput`，仅对可取消、非合成、可编辑且唯一完整多行选区的 insertText，在 beforeinput 用原事件数据提交替换，保留文档 LF/CRLF；IME/只读/非可取消/其他选区留给 CM。5 个新失败断言先红再绿，额外只读保护也有红绿。6 文件 103 条相关检查及 6 个真实编辑器/换行场景通过；修复后首次完整 6427 通过、42 个实机场景通过（162.04 秒/3.4 分钟）。
- 独立复核再发现首字符与后续连输被 full history isolation 拆组。新增实际 EditorView 历史红灯，改为只隔离之前的历史；补真实连续输入 print 后一次撤销回原文的判据，避免把普通连输拆成两个撤销步骤。

- 连续输入撤销修复后 5 文件 79 项通过；新增物理连续键入 print 后一次撤销回旧全文的实机检查通过（4.6 秒）。独立复核最新三个文件，5 文件 72 项通过，原 P2 已关闭，没有发现新缺陷。

- 最新撤销修复后的完整 Node/UI：616 文件，6428 项通过、10 项既有条件跳过（159.97 秒）。

- 最新撤销修复后的最终 Electron：42 项全部通过（3.4 分钟），没有跳过；包含本轮三条原图场景和现有编辑/AI/恢复、真实 Python/R、回环 SSH/SFTP、Notebook JSON/SVG/围栏导出、首页、布局、引导。实测全过程均未使用真实模型凭据。

- 最终视觉 14 项通过（32.3 秒），没有更新基线；性能 3 项通过（1.5 分钟）：输入 p95 27.7ms、事件 IPC 39438 bytes、六组输入表面重画 3/3/4/3/3/3 次，保留原 150ms/1MB/7 次门限。保存原 JSON 至 performance-results，帧时间仍只是诊断值。

本地 main 通过 no-ff 合并 `402df928`，src/tests/e2e/package/lock 与已验收分支一致。main 完整构建通过，40 文件、554 条定向检查全部通过（10.68 秒）。随后验收提交只改 docs；本轮 worktree 移除，分支及外部证据保留，正式 App 数据和安装版不动。

## 证据及范围

证据根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-02-catchup/f09/`。保留 baseline、red、locale-red-verified/green、Notebook、真实 Electron 日志和截图。已查看 R 大图、Notebook JPEG 以及英文窄屏 SVG 实图。

回放：`npm run typecheck`、`npm run build`；`npx vitest run --project node --project ui --maxWorkers=4`；`DAWN_TEST_PYTHON=/usr/bin/python3 npx playwright test e2e/plot-gallery.spec.ts e2e/code-editor-ai.spec.ts e2e/linked-script.spec.ts e2e/code-editor.spec.ts e2e/code-editor-wrap.spec.ts e2e/code-editor-runtime.spec.ts e2e/script-preview.spec.ts e2e/notebook-rich-export.spec.ts e2e/app-home.spec.ts e2e/responsive-workbench.spec.ts e2e/onboarding-startup.spec.ts`；`npx playwright test e2e/visual.spec.ts`；`npx playwright test -c playwright.perf.config.ts`。测试输出 `--output` 指向本轮证据根。

模型使用本地隔离协议服务；真实进程包括 Python/R 和回环 SSH/SFTP 回归，不代表真实供应商代码质量或科研准确性。尚未验证其他 OS 实机、任意公网 SSH 和任意慢机器；IME 仅有合成事件守卫回归，未作系统输入法实机验收。测试配置、数据库、user-data、工作区和导出均在夹具拥有的临时根，正式 App 数据、凭据和系统 Keychain 未作为材料；只本地合并，不推送/发布/替换安装版。
