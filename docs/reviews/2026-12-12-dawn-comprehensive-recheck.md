# DAWN 功能与回归全面复查

参考 DAWN `0154a712`（1.1.1），最终远端观测：2026-12-12T03:23:42.268236+08:00。EcoAI 基线 `c9280d6d`，前四项产品修复头 `d81b1286`，PDF 整页修复后的最终冻结候选 `9bda2ece9145fad68add6b30c52614233a46c2b9`。产品版本仍为 1.0.0、数据库 schema 仍为 21；来源字段和调用方任务 UUID 将协议依次增至 8.56、8.57。

本轮确认并修复五项问题，均有独立分支、有效失败复现、针对性测试和独立代码审查，逐项合入本地 main。

| 问题 | 分支 | 修复 |
| --- | --- | --- |
| 截图提问成功后清掉区域，手工图库入口不可达 | codex/pdf-gallery-crop | 独立图库框选、显式保存，保留截图提问自动暂存；补齐会话/client/document 代际、关闭和 Escape 取消 |
| 关闭文献管理没有取消实际打开任务 | codex/library-open-cancellation | UUID 贯通复制/阅读写入/游标；同文档串行，排队取消不占活动槽；按文件与父目录身份保护清理 |
| 思考片段合并后，运行中选择的引用失去来源 | codex/thinking-quote-source | 有界原始身份、同响应边界、唯一持有者和片段定位，保留旧记录及多段正文引用 |
| 普通 PDF 文件预览固定宽度适配，A4 页底被裁掉 | codex/pdf-preview-fit | 默认整页、展开默认宽度；显式 fit/zoom 优先；动态测量 PDF chrome 并统一预览/树高/拖动预算，普通 PDF 头节省 24px；保留阅读记录、portal 和树高偏好 |
| 路线 PDF 阅读区域只有约 118.83px | codex/route-pdf-reading-height | 紧凑排列步骤、返回、路径和 PDF header；地图保持原高度，阅读区约 183.88px，新增面板内边界断言 |

测试维护分别位于 `codex/process-disclosure-regression`、`codex/thinking-source-contract`、`codex/process-disclosure-followup`、`codex/electron-clipboard-context`、`codex/electron-fixture-bindings`、`codex/pdf-canvas-contract`、`codex/skill-process-fixture`、`codex/process-summary-copy`、`codex/remote-kernel-test-cleanup`。过程测试显式展开当前 owner 的过程，保留内层折叠/详情、请求证据、指纹及重载恢复；费用测试删除未使用的 Chromium page 绑定；PDF 测试明确定位基页，避免合法高清 patch 造成严格匹配失败。原有资源、CSP、像素和几何断言均保留，没有全局自动展开、放宽超时/阈值或更新快照。

协议实际导出两边各 265 个操作，名称缺失和多出均为 0。基线 261 份 schema 相同、4 项为既有本地扩展；本轮可选字段后最终 260 份相同、5 项差异均有说明。基线源码路径比较为 612 相同、250 本地差异、6 个参考独有路径；已核对等价实现、未用模块和分发脚本，未按文件名直接判为功能缺失。静态接线不替代运行验收。

| 验证 | 结果 | 实际运行头/证据名 |
| --- | --- | --- |
| 完整构建、类型、凭据扫描 | 均 exit 0 | 9bda2ece，final-postfit-* |
| 完整 Node/UI | 8,666 通过、0 失败、22 条既有条件跳过；946 文件 | 9bda2ece，final-postfit-node-ui |
| 真实 Python/R 内核集成 | 50/50，0 失败/跳过 | 9bda2ece，final-postfit-kernel-unit |
| 真实内核桌面 | 6/6，0 跳过/失败/重试 | 9bda2ece，final-postfit-kernel-desktop |
| 流式性能预算 | 3/3；输入 P95 17.1ms <150ms，事件 JSON 40,785B <1,000,000B | 9bda2ece，final-postfit-streaming-perf |
| 完整普通桌面初跑 | 1,139 通过、7 失败、3 既有跳过、0 flaky；共 1,149 | 4ebf7117，final-normal-verified |
| 最终候选受影响文件完整复测 | 24 文件、72 条：70 通过、2 原条件跳过、0 失败/重试/全局错误 | 9bda2ece，final-postfit-affected-desktop-v3 |

普通桌面采用“完整初跑＋最终生产候选全部受影响文件复测”的闭环，**不是单次最终源码 1,149 全绿**。初跑实际执行至结束，原失败记录保留；费用、技能检索、思考界面、14 份 PDF 及文件导航/预览恢复/脚本/上传下载/传输共 24 份 spec 全文件在最终候选复测。固定预定文件及基线用例身份，拒绝整文件漏跑、原失败变 skip、改成 expected-fail、任何失败/重试 attempt、旧 HEAD 或脏源码回执；既有条件跳过单列。独立去重重算为 1,150 个唯一用例：1,147 通过、3 项既有跳过，其中新增 1 条 PDF＋传输组合；这不是一次全绿运行的统计。逐条闭环见 `ordinary-closure-summary.json`。全量初跑的亮暗 14 张视觉基线均通过，未修改快照。

首次 Node/UI 的一条旧源码断言已独立修订并完整复跑；早先三次被停止的普通桌面探索保留，未执行项不算条件跳过。旧生产源码完整 Node/UI 8,642 通过、22 条条件跳过；真实内核 50、桌面内核 6、流式预算 3 条也通过。上述证据不冒充最后整页修复后的结果，表中为最终候选的新验证。复制/历史 9 条、过程夹具 89 条及后续 59 条等针对性验收均保留。

第一轮 PDF 候选虽然 52 条通过、2 条条件跳过，截图仍显示短窗页高 1px / 缩放 0%，因此未合 main。增强有效高度断言后真实 Electron 稳定失败为 1px；加传输组合后进一步量出所需最低 423.148px > 实际容器 402.453px，不能凭空重新分配空间。最终仅对 FilesView 普通 PDF 文件头移去 24px 装饰留白，保留 32px 控件；真实 clean 验收的 viewport 121px、页面概览 97px、完整目录行 31px、进度线 5px 全可见，用户树高仍为 600。各阶段候选、失败 JSON、截图和 trace 均保留，未降 80px/120px 断言。最终复测还覆盖搜索过渡、宽窄布局、滚动/尺寸恢复、传输失败与操作可达。

内核首次全局 PYTHONPATH 干扰负向 Python 3.13 探测，最终清除全局 PYTHONPATH，使用任务专属 CLT 3.9 venv；另一次进程试验输出目录未预建导致的失败也保留。最终 50 条全组实际执行且通过。任务 venv 仅读取已有 3.9 依赖，R 明确为 `/usr/local/bin/R`，未修改系统或正式 App 配置。

最终 Node/UI 条件跳过来自 PowerShell/平台约束、部分假 SSH 及 live-browser 下载条件；具体清单见 JSON。普通桌面跳过为 2 条需提供隔离实论文输入的 PDF OCR/性能用例，以及 1 条既有取舍放弃的侧栏展开过渡断言；没有新增跳过。外部模型、Bot 和 SSH 多用确定性本地服务；真实内核、文件系统、Electron 和进程退出为实际执行。未声称真实外部账号/服务器、跨平台安装包、科研结论或所有慢机器已验证。

最终收尾另发现故障模拟用例刻意断链、正确显示待清理告警后，没有回收假远端的本机 ipykernel。已保留原告警及所有断言，仅在 finally 调用测试专用回收，并检查 IPC 结果。整文件 9/9 通过；`53f5cebd` 提交后 clean 首条 1/1 通过，附件确认回收 1 台假内核，最终 cwd 扫描无本轮所属进程；生产验证头仍为 9bda2ece，后续仅测试与文档变化，生产树相同。

文献管理器打开使用调用方 UUID 并可取消；图库卡片 `readLiteratureFigure` 内部打开仍与 DAWN 一样使用后台任务身份，关闭只抑制迟到导航，不宣称其已开始的 materialization 也可由图库取消。

思考恢复覆盖已有分段的快照和 hub.restore；既有 runtime/history 不恢复 thinking 的行为未扩展。本轮验证同构建 UI/主进程，不包括混合版本 strict decoder。路线 PDF 高度不对所有复杂历史提示、多行标题/路径和窗口组合保证 >180px；普通 PDF 的 1280×650 验证针对页面概览及控件可达，详细阅读由展开入口覆盖。已提交的原子元数据不会在取消时回滚，但取消后不推进游标或导航。

证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/comprehensive-recheck-20261211/`，索引为 `final-evidence-summary.json` 和 `integration-progress.json`。已回收本轮创建的 12 个临时 worktree 及私有 HOME；保留所有分支引用和完整外置证据，最终仅余 main 与原审计树。 Main 的 631 个既有 dist 文件 经 SHA-256 比对均一致，文件清单也相同；原审计树 4 个既有忽略项保持。没有 push、发布、替换已安装 App 或改动正式配置/数据。
