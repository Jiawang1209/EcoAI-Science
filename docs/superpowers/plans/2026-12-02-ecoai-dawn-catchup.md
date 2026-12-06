# EcoAI 逐项追平 DAWN 实施台账

用户于 2026-12-02 批准差距报告，并授权：每项功能开分支、验证后合入本地 main，多次提交。本台账配合持续目标推进，不要求重复批准已经确认的范围。

**Goal:** 按差距报告逐项追平 DAWN `f8f0caab` 的功能，保留 EcoAI 品牌、身份兼容和独有修复。

**Architecture:** 复用 Electron、协议、SQLite 和内核边界；每个切片带入必要后续修复，在隔离配置和工作区验证后合入本地 main。不推送、不发布、不读写正式 App 数据。

**Tech Stack:** TypeScript、Vitest、SQLite、React、Electron、Playwright。

执行方式：实现由当前会话按 executing-plans 执行，合并前可按 requesting-code-review 做独立只读审查。每项至少分为计划/复现、实现/回归、验收记录几个提交；合并前检查差异与测试，合并后确认相同内容并运行定向检查。每个后续切片先记录具体设计、文件和判据。

## 顺序

F14cm（2026-12-06）MCP演练兼容已合本地main94e20189：新六个真实协议回归旧4绿2红；局部恢复HTTP0/实际端口及大案例完整42条structuredContent，原多块正文保持。分支/main各Node103/UI14、类型/凭据扫描/完整构建及完整五桌面通过（29.10/28.63秒），各八正常父退出/三实际重开。独立收尾复核、canonical备份原子接续/18→17来源登记/旧候选解析、私有根清理及托管归档完成，分支保留；不改生产客户端/UI，旧MCP时延未知原因/两原边界保持，goal active，无推送发布。见F14cm及外部final-state。

F14cl（2026-12-06）共享模拟服务消费者审计已合本地main0bfec470：审计树155项/22文件、类型/凭据扫描及11实际桌面通过，17正常父退出/6实际重开；四个只读Pi等待退出且第五个未启动，技能/契约/Bot批次/ACP定时工具实际验证。main155项/类型/凭据扫描49.90秒复验通过，未重复构建/跑Electron。7来源当前消费者登记25→18，不是功能数；第8份MCP服务真实复现端口0误走stdio和大案例结构化返回缺失，须下一独立分支补齐并保留本仓多块场景。源码/测试未改，旧矩阵/历史/开放边界保持，独立收尾复核、canonical备份原子接续及私有根清理完成；goal active，无推送发布。见F14cl及外部final-state。

F14ck（2026-12-06）已合本地main a422fe31：两个独立源码导出的0.0.90/0.0.91完整构建ZIP，经公开隔离命令实际生产下载/版本核对/备份/rename/自动重启。main54项/类型/凭据扫描/完整构建、正向115.90秒/错包拒绝107.09秒、旧交接入口37.77秒与真实SIGKILL拒绝控制通过；1人工旧版启动/1自动新版重启，加密凭据/交接消费、引导/config/task IDs保持，观察残留为空、私有根清除。独立只读复核无阻断，canonical原字节备份/原子接续、两包导出清理、审计树恢复和功能树归档均完成，分支保留；固定25来源及付费API/真实钥匙串ACL/平台/原MCP原因未知边界保持，goal active，无推送发布。见F14ck验收及外部final-state。

F14cj（2026-12-06）已合本地main ef3e3bda：公开rehearse:handoff新增.env前分流的隔离入口，当前四步UI、最终正文、真实凭据保存/下载/生产交接与重启恢复；models无key覆盖、代理401对照及实际缺失凭据门禁均有证据。分支/main各36项/类型/凭据扫描/完整构建和公开三次打包启动/关闭通过，main37.82秒；769运行时输入/627包dist连续、158观察无残留/私有根移除，独立只读审查无阻断。代理授权分支6/main7，分类快照3/1/2不混称最终计数；假安装器/mock-keychain/本地模型及旧API/两真包未验收边界保留，25来源数不降，总goal active，无推送发布。见F14cj及外部final-state。

F14ci（2026-12-06）已合本地main fe1f7040：原四类入口资源泄漏、后代先退遗漏、瞬时ps失败和原生关闭后句柄缺失分别红灯复现。统一应用/feed清理、缓存句柄及50ms已见证实例校验，强制救援仍失败并保留双错误/诊断；分支/main各32项/类型/凭据扫描/完整构建及七原生失败夹具通过，独立只读代码/规格/文档复核无阻断。main 103观察记录无残留、私有根清理/受保护额外bundle及inode保持；完整旧API/UI/换包流程仍待验，来源数保持25，仅追加部分清理验收。见F14ci及外部final-state。goal active，无推送发布。

F14ch（2026-12-06）已合本地main4b4cdf94：冻结5场景旧4红1正常；真实Electron原生SIGINT会before-quit提前exit0，且JS取消返回报告也可能0。补自有before-quit/合并signal/排空后退出与摘要，分支/main各55相关/类型/凭据扫描/完整构建通过；3535输入同SHA的main-source export原生SIGINT/SIGTERM各1、正常0/14请求/一合格对，额度4为3请求2拒绝/0合格对；profile字节、原main cfa旧额外bundle及inode保持，实际数值/报告/清理独立复算。独立只读代码/文档复核无阻断，登记两来源27→25；见F14ch及外部final-state。goal active，无推送发布。

F14cg（2026-12-06）已合本地main 2a0b4fb7：实际迟到改写b.csv，旧真实回归红/公开CLI exit0继续后续；追加inputPreserved失败条件、MD列及B对照输入/A主动重排口径。分支/main各32相关/类型/凭据扫描/完整构建通过，主线公开正向0/135.68秒、故障1/76.88秒，两报告先保留且故障后续未启动；原始MD/JSON、CSV字节与清理再次复算，独立只读代码/文档复核无阻断。27来源待验数保持，F14cf必修候选已有主线修复证据并解析，旧快照保持历史；见F14cg及外部final-state。goal active，无推送发布。

F14cf（2026-12-06）当前消费者审计完成：离线完整公开命令审计树/main各通过（144.71/142.19秒），五离线选项和35/34项定向测试、类型/凭据检查通过，真实Pi/Python/文件/冻结验收/中断清理及数值/SHA/锁grant独立复算闭合，独立收尾复核无阻断。登记10来源37→27，源码未改，旧接受/两边界保持。必修下一切片：incremental inputPreserved 未纳入失败退出判据，须独立分支先负向复现，不算已修。输出保护和取消覆盖不扩大，详情见F14cf验收及外部final-state。goal active，无推送发布。

F14ce（2026-12-06）已合本地 main d09bd08f：公开 dev:mock 用户目录与资源/凭据继承隔离。旧入口2红，分支/main各24相关测试/类型/凭据扫描/完整构建通过；真实公开 npm→npx→Electron 均读取 README、bash 写演示工作区、正常退出和七假服务关闭，main 4.51秒。独立只读审查无阻断，仅关闭一条来源38→37，901固定矩阵、旧接受和既有 MCP 时延未明边界保持。其他公开场景/平台验收继续，整体 goal active，无推送发布。见F14ce验收及外部final-state。

- [x] F01 定时队列：大历史下不遗漏；同任务不重叠；清理历史保留未结束运行。
- [x] F02 定时运行定义快照与旧记录兼容。
- [x] F03 Notebook 导出：围栏、JSON 和 SVG。
- [x] F04 首页与会话/终端工作区导航。
- [x] F04b 远端共享终端及会话返回：核对 DAWN remote-terminals、协议和宿主接线，独立分支补齐。
- [x] F05 项目元数据、收藏、信息页、创建及目录别名复用。
- [x] F06a 自适应布局与顶栏导航。
- [x] F06b 可选本地工具发现/配置/执行及引导导航。
- [x] F07 脚本编辑、保存及内核运行。
- [x] F08 AI 差异审阅和连续脚本上下文。
- [x] F09 图像放大、历史和原图导出。
- [x] F10 子任务生命周期与取消/恢复。
- [x] F11 冻结交接、预算及可观察协作。
- [x] F11a 冻结正文交接与只读运行总览。
- [x] F11b 持久会话委派预算、阶段解释/用量与退出排空。
- [x] F11c 完整协作工作台、展开网络/成员导航、实时纠偏能力及证据交接；科研回执/流水线引用在F12/F13依赖齐备后验收，F11总项在此之前保持未完成。累计用量界面继续核对四项覆盖，与预算口径保持明确。
- [x] F12 科研任务契约、证据和宿主验收。
- [x] F13 流水线、版本、增量复用与恢复。
- [x] F13a 固定科研流水线、批量、内容版本、增量派生及审阅预算预留；独立`codex/science-pipelines`分支。
- [x] F13b 科研方案来源、批准派单与就绪入口；独立`codex/approved-science-plans`完成并合本地main，F13总项已验收。
- [ ] F14 审计回补池：逐项核对 DAWN 其余恢复、升级、导航及凭据保护变化，适用项独立分支回补。
- [x] F14a 草稿与附件失败恢复：含IME、owner重挂、实际附件重发及等待标记，已合本地main并复验。

## F01 实施计划

分支：`codex/schedule-backlog`；worktree：`/Users/liuyue/.codex/worktrees/ecoai-catchup/schedule-backlog`。

### 设计与文件

`scheduler.ts` 中历史查询的 limit 只服务展示，不能用于调度候选或重叠检查。调度从 `store.unfinished()` 取候选、按 scheduledFor 升序执行，保留当前并发上限和同任务串行。`store/schedules.ts` 的 prune 排除 queued/running，避免启动第一项后的历史清理删除尚未执行的积压项。无新增协议、依赖或 schema。

- 修改 `src/schedule/scheduler.ts`：用 `unfinished().some(r => r.scheduleId === d.id)` 检查重叠；用 `unfinished().filter(r => r.status === "queued")` 作为候选。
- 修改 `src/store/schedules.ts`：DELETE 条件增加 `status NOT IN ('queued','running')`，继续保留最近 keep 条历史的现有语义。
- 修改 `tests/schedule/scheduler.test.ts`：真实临时 SQLite 下验证 500 条终态历史之外的排队项、501 条排队完整有序执行、50 条跳过记录之后的重叠防护。
- 新增 `e2e/schedule-backlog.spec.ts`：隔离 Electron 注入积压，真实调度器执行旧项和手动新项，通过 UI 查看成功记录。

### 步骤

- [x] 现有 scheduler 8 条测试通过，作为定向基线。
- [x] 添加上述三条测试并记录旧实现红灯；每条失败必须对应实际丢队列、清理未结束记录或重叠误判。
- [x] 执行最小修复，运行全部 schedule/store 相关测试、类型检查与构建。
- [x] 真实隔离 Electron 验证积压、普通成功/失败/取消及记录菜单；如列表裁切阻碍操作，先确认根因再补必要 CSS。
- [x] 自查 diff，记录红绿结果与实际运行边界，提交并合入 main，再跑定向测试。

## F02 实施计划

分支 `codex/schedule-snapshots`；F01 已在 main 定向复验 43/43。

设计：每次到期/手动入队时 structuredClone 完整定义，SQLite 增加可空 JSON 列。执行前仍要求定义存在；有快照按快照执行，无快照但版本相同沿用旧 prompt，版本不同则失败并说明原因。公开摘要不暴露内部快照，不改变 IPC。EcoAI schema 从 18 升到 19（独立于 DAWN 当前版本号）。

- [x] 在 `tests/schedule/scheduler.test.ts` 复现入队后配置变化、无快照版本不符、旧 prompt 保留、两种构造器深拷贝。
- [x] 新增 `tests/store/schedule-snapshots.test.ts`，验证模拟 v18 升级、旧记录保留、重复迁移和 SQLite JSON 约束。
- [x] `src/schedule/domain.ts`：运行增加 `definitionSnapshot?: 定义`，两个构造器写入 `structuredClone(d)`。
- [x] `src/store/schema.ts`：版本 19，按 hasColumn 幂等增加 `definition_snapshot TEXT CHECK(definition_snapshot IS NULL OR json_valid(definition_snapshot))`；更新 `tests/store/runs.test.ts` 的确切版本断言。
- [x] `src/store/schedules.ts` 读写快照；`src/schedule/scheduler.ts` 执行选择 `r.definitionSnapshot ?? { ...current, prompt: r.prompt }`，缺快照且版本变化时记录 `definition_changed`。
- [x] 定向 schedule/store/protocol/workbench 检查、类型和构建；Electron 在入队后修改定义，再触发调度，验证旧任务说明与原目录、权限以及新任务说明各自生效。
- [x] 自查、保存证据、提交、合并 main、合并后定向复验。

## F03 实施计划

分支 `codex/notebook-export`；F02 main 复验 83/83 通过。

设计：只改变导出序列化，保留原内容、混排语言和截断说明，不改 Notebook cell 协议。ipynb 的 application/json 解析成 JSON 值，解析失败或已截断时作为 text/plain 保存；Markdown 外层围栏长于内容内任何反引号串；SVG 使用 URI 编码，PNG 保持 base64。

- [x] `tests/session/export-notebook.test.ts` 增加 JSON 六类值、无效/截断回退与 SVG 可还原测试；`tests/ui/notebook-export-markdown.test.tsx` 覆盖源码、stream/error/display 内嵌围栏与后续格隔离。先记录红灯。
- [x] `src/kernel/outputs.ts` 与 `tests/kernel/outputs.test.ts`：真实 Python 复现上游 JSON 数组被拼接为文本；先红灯验证，再仅对 application/json 用 JSON.stringify，保留文本数组原行为。
- [x] `src/session/export-notebook.ts`：JSON.parse 转换及异常回退；围栏用 matchAll 扫描最长反引号串；SVG 使用 `data:image/svg+xml;charset=utf-8,` 加 encodeURIComponent。
- [x] `e2e/notebook-rich-export.spec.ts` 通过真实 Python 运行 JSON/SVG 和含围栏的脚本，经现有 IPC 导出；检查 JSON 结构、图片 URI、文件预览标题及代码块数量，保存并查看截图。
- [x] 类型、构建、定向导出/UI/workbench 检查及最终 Node/UI 回归。真实 Python 使用显式 DAWN_TEST_PYTHON，所有配置、库和工作区沿用隔离夹具，缺少解释器不冒充通过。
- [x] 自查、保存证据、提交、合并 main，再定向复验。

## F04 实施计划：首页与工作区导航

分支 `codex/app-home`，基线 `7a9ca7f7`。F03 main 定向复验 131/131；本轮已有授权涵盖首页设计与逐项合并，无需再次确认。

设计：使用 EcoAI 标志及名称。新窗口完成引导后进入首页，同窗口重载保留页面；首页展示正式项目、全部最近非归档非终端会话、远端工作区地址、继续上次，以及会话/终端模式、新建对话、打开项目、进入工作台。项目收藏/元数据/新建表单留给 F05，本轮不显示尚未接线的动作。桌面双栏独立滚动，窄屏单栏。工作台隐藏时保持挂载，草稿/内核/终端不停；首次引导独立覆盖层，重开引导后回原页面。页面 revision 保护异步动作，后来的首页/引导意图优先。终端返回会话复用现有分离机制，失败时保留终端。

- [x] 默认 App 首屏、返回首页及模式入口先写失败断言，记录现有实现缺失首页。
- [x] 新建 `src/ui/state/app-page.ts`：EcoAI 窗口级 sessionStorage、页面状态、revision、引导导航失效标记。`state/view.ts` 视图选择进入工作台，测试 reset 显式指定测试页面。
- [x] 新建 `src/ui/app-home.tsx` 及组件测试：复用 DAWN 最新稳定的跨项目加载、去重排序、未归档过滤、远端组、失败重试与无截断列表，移除 F05 暂未实现的项目动作；补足双语文案。
- [x] `src/ui/App.tsx` 接线：引导覆盖层、隐藏但保留的工作台、打开项目与最近会话、终端/会话入口、返回首页。所有异步导航读取并比较页面 revision；不改变当前运行的数据事实。
- [x] `src/ui/views.tsx` 空态工作目录意图与终端入口的全项目选择；`src/ui/styles.css` 复用首页布局并适配 EcoAI primitive；已核对 TerminalConversationActions：与 DAWN 的行为一致，差异为品牌和引号，保留 EcoAI 实现。
- [x] `tests/ui/app-default-client.test.tsx`、`app-terminal-state.test.tsx`、新首页与导航竞态测试验证 App 实际接线和不空转；`tests/ui/setup.ts` 显式使既有工作台用例进入工作台，不能通过删除断言掩盖行为变化。
- [x] `e2e/fixtures.ts` 默认通过真实首页按钮进入工作台，新增 showHome 选项；首页/引导用例验证真实启动顺序、项目目录、终端输入和返回、草稿保留、旧会话、窄屏英文暗色与独立滚动。查看截图。
- [x] 类型、完整构建、相关组件/集成/Electron、全量 Node/UI 回归；审查差异，记录实际边界，分步提交，合入 main，再定向复验。

F04 依赖核实：EcoAI 当前 TerminalAgentState 没有 remote 信息，宿主也缺 DAWN 后续 remote-terminals 接线。因此 F04 先完成首页、远端会话入口和已有本地终端导航；远端共享终端作为 F04b 独立运行时功能紧接补齐，不能仅加 UI 字段就声称具备远端终端。

F04 追加复核：真实键盘复现新建对话未聚焦，已通过工作目录意图在可见后聚焦修复；真实语言切换复现根节点 key 导致空态草稿丢失，改为稳定工作台并让缓存视图响应语言。输入卡仍使用原 memo，只将 language 作为比较条件，保持流式重画边界。技能标签属于作者内容，补 data-authored 标记，不翻译标签原文。

F04b 代码入口：DAWN `src/runtime/remote-terminal.ts`、`src/electron/wiring.ts`、`src/protocol/terminal.ts`，对应 `tests/runtime/remote-terminal.test.ts`、`tests/electron/remote-terminal.test.ts` 和 `e2e/remote-terminal.spec.ts`。仅迁移必要宿主接线，不能整文件覆盖 EcoAI wiring。

## F04b 实施计划：远端共享终端

分支 `codex/remote-terminal`，基线 `0aa2ae04`；沿用独立 worktree 与隔离夹具。

设计：从远端原生会话打开 PTY，复用现有 SSH transport 的独立 channel。远端 Shell 是执行权威；本地 CLI 只呈现同一会话，不新建/终止原会话。手工 cd/export 与 bash 工具共享环境，绑定明确的 owner/terminal 实例；断线、关闭、忙碌或草稿输入时拒绝错发，不回退到本地或其他终端。中文 UTF-8 初始化、短分块 ACK、提示符私有标记沿用 DAWN 最新实现；不写远端 rc 文件。既有 dawn 命令兼容保留，同时提供 EcoAI 命令及界面品牌。

- [x] 隔离基线终端/SSH/工具测试；移植 DAWN 回环真实 SSH 和运行时/宿主/CLI/协议断言，先看到缺失能力失败。
- [x] `remote/ssh.ts` 交互 channel、UTF-8 分片、关闭/断线；`runtime/remote-terminal.ts` 同 Shell 命令、独立归属、取消超时、有限输出、CLI 呈现和清理。保留 EcoAI 其余 SSH/内核修复。
- [x] 协议增加可选 connectionId/remote 与 selectTerminal；operations、mock 和契约测试同步。`session/manager.ts` 按 remote 选运行时，`remote/tools.ts` 使用选中的持久 Shell，`native.ts` 提供远端上下文。
- [x] backend/wiring 明确 owner 绑定、终端选择、输入/附件准备锁、CLI 共享上下文及退出 drain；不整文件覆盖宿主。CLI 退出只 detach 共享呈现。
- [x] App 从远端会话打开远端终端、选择调用 selectTerminal，dock 显示服务器/目录，返回会话解除呈现但继续任务；保留 F04 导航 revision 与工作台状态。
- [x] 真实回环 SSH + Electron 验证中文 cwd/export 与自然语言 bash 工具共享、原历史保留、只有一个 SSH transport、返回时长任务继续、旧本地终端回归；查看截图。
- [x] 类型/构建、相关 Node/UI 和全量 Node/UI；自查、验收记录、多次提交、合入本地 main 后定向复验。真实互联网 SSH/供应商、跨平台仍另记边界。

参考源：DAWN `4130db9a` 功能、`774e55cb` 延迟设备回复过滤、`1e4ab252` 原生终端退出 drain；按路径/必要补丁迁移，保留 EcoAI 独有变更。

F04b 最终验收：Node/UI 6106 通过、10 条件跳过；Electron 三组 22 + 7 + 10 条通过，独立证据目录复验远端两条通过。类型/完整构建通过。详见 [F04b 验收](../../reviews/2026-12-02-catchup-f04b-remote-terminal.md)。下一项 F05 项目管理。

## F05 实施计划：项目管理

分支 `codex/project-management`，基线 `dac8c9a8`。实现已批准的差距范围：创建项目、显示名称/说明、收藏、信息卡和目录别名复用；保留首页/工作台异步导航与终端目录边界。

设计：新建只独占创建父目录下的单个新文件夹，表单显示实际路径，科研目录按需选择并可预览/撤销，说明只用于显示，不注入 AI；冲突提示打开现有项目，不初始化既有目录。数据库失败只回收本轮创建且未被修改的内容，外来文件保留并报告残留。重新打开已创建目录的物理别名复用原项目，既有精确路径记录优先。项目说明/收藏存在 SQLite，EcoAI schema 19 → 20；协议 8.40 → 8.41，mock 同步。

- [x] 验证原 project/store/backend 基线，移植新建/信息卡/表单测试并确认能力缺失红灯。
- [x] `project/create.ts`、`project/manager.ts`、`protocol/project-name.ts`：受控建目录、回滚及别名复用；store/schema 与摘要持久化，补 v19 迁移与幂等验证。
- [x] 协议 createProject/updateProject 与可选元数据；backend 接线、readOnly 拒绝和 mock 行为；更新协议版本断言。
- [x] `project-dialog.tsx`、`project-info.tsx` 与项目菜单/列表接线，首页创建/设置/收藏分组；保留 EcoAI 品牌与现有导航竞态修复，最新信息卡随 live 更新稳定显示。
- [x] 中文/英文、明暗、窄窗、信息卡键盘/悬停、创建冲突、改名不重命名目录及刷新收藏；真实隔离 Electron 验证并查看截图。
- [x] 类型/完整构建、相关与完整 Node/UI；差异复核、验收文档、多次提交、本地 main 合并及合并后复验，不推送或发布。

参考 DAWN `4b781755`、`b0082a26`、`5f868e1a`、`06672918`、`8fb97438` 及首页后续收藏展示；不移入尚属 F06/F07 的布局/文件浏览功能。

F05 验收：Node/UI 6149 通过、10 条件跳过；42 个不同 Electron 场景通过，另单独核对说明不进入模型及改名不改目录。类型/构建通过，详见 [F05 验收](../../reviews/2026-12-02-catchup-f05-project-management.md)。

## F06a 实施计划：自适应列宽与顶栏导航

分支 `codex/responsive-navigation`，基线 `69a4dfc8`。F06b 的本地工具另开功能分支；F07 编辑器按钮提示随编辑器补入。

设计：复用 DAWN `774c0d0e` 的窗口比例模型，以 1440px 为旧像素偏好的参照，侧栏 300–420px，右面板按空间保留正文预算且大屏可扩展；只在明确拖动/键盘调整时保存比例，缩窗夹限不覆盖偏好。顶栏/网格/拖条/单双栏共享同一实际宽度，设置沿用右面板约束。旧 localStorage key 保留，新增比例 key 与其同属既有应用 global 布局作用域，不触碰正式配置。

顶栏参考 `b2cbd7d6`：独立返回首页图标、完整 EcoAI 品牌、侧栏/快捷键按钮贴齐边界；品牌回新任务，返回首页保留草稿。鼠标延迟/键盘即时提示经 portal 显示，保留已有 aria-describedby；滚动、Esc、切换或卸载清理，避免额外占位与原生 title 重叠。保留 F04 工作台稳定挂载和语言处理、F05 项目逻辑及 EcoAI 输入/对话边距修复。

- [x] 原宽度/设置/导航组件基线；新增默认导航空间/响应式/提示测试并确认旧行为缺失。
- [x] 迁移 `workbench-layout.ts`、顶栏和状态常量、必要 token/样式；App 统一布局结果与拖动保存，RightDock/SettingsColumn 接收实际界限，文件单双栏与加宽/收窄一致。
- [x] 补 Topbar/HomeButton、页签和坞按钮提示；首页/品牌各自意图明确，清理失效提示且保留现有导航 revision。
- [x] 单元、类型/完整构建；真实 Electron 在 900–3840px 缩放往返、拖动/键盘、重载/重启、折叠/设置、文件展开，验证实际像素和偏好不被夹限改写。
- [x] 亮暗/中英文/窄窗/草稿，检查实际视觉 diff 后才更新必要基线，按新布局复核既有断言，不降低正文或输入对齐门限。
- [x] 完整 Node/UI、相关 Electron、性能门；自查、保存证据、分次提交、合入本地 main 后定向复验。

F06a 核对追加：DAWN `e70dfb0d` 将关闭页签与归档分开。已补独立 Electron 复现旧关闭导致会话消失/归档；本轮随导航迁移窗口级页签关闭，显式归档入口继续保留。

F06a 验收：Node/UI 6170 通过、10 条件跳过；53 个不同交互场景和 14 项视觉通过，性能 3 项通过。视觉基线在核对 diff/actual 后更新，对比阈值不变。见 [F06a 验收](../../reviews/2026-12-02-catchup-f06a-responsive-navigation.md)。下一项 F06b 可选本地工具。

## F06b 实施计划：可选本地工具与引导导航

分支 `codex/optional-local-tools`，基线 `528f027f`；参考 DAWN `1bfa9f69` 及当前 `f8f0caab` 的探测清理修复。

设计：为 uv、pixi、Conda、Mamba、Node.js、npm、Git 提供有界发现、明确选择/清除和版本诊断；发现不写配置、不自动选择、不安装。设置存入既有 SettingsStore，无 schema 变化；协议 8.41 → 8.42，操作与测试夹具同步。执行使用应用私有临时别名目录，把选定的绝对路径用于新启动的本地 bash、子进程及终端；保持绝对命令、内置 Node 和远端执行边界。探测可取消、超时杀自有进程树，退出先等待再清理别名。

引导环境页自动检测并将解释器与可选工具列成表格，点击路径显式保存；设置页保持独立解释器与工具配置，状态栏提供重开导航入口。保留 EcoAI 品牌、按安装标识保存的现有引导状态，以及 F04 的草稿/工作台挂载和语言切换修复；不迁移 DAWN 后续安装标记变化。

- [x] 解释器/设置/宿主基线；新增 env、执行、协议与 UI 回归，先验证旧实现红灯。
- [x] 新增 protocol/local-tools、env/local-tools、env/local-tool-execution、runtime/process-tree；选择验证、设置持久化、取消和清理；普通发现测试允许 10s 冷启动，生产默认 3s 及专用超时断言不变。
- [x] backend、Electron wiring、NativeRuntime、PtyRuntime 接线，明确只作用本地和新进程；补真实假工具执行/切换、清除、缺失工具不回退和退出清理测试。
- [x] 新增 LocalToolsPanel、LocalEnvironmentOverview，设置/引导/状态栏、双语与样式接线；保留独立安装标记及缓存工作台，覆盖异步草稿和行间保存竞态。
- [x] 类型/完整构建、定向及全量 Node/UI；隔离 Electron 验证选择/重载/无效路径、工具实际执行和导航返回草稿/定时表单；查看截图和必要视觉差异。
- [x] 自查、保存验收证据、更新 README/开发历史，分多次提交后合入本地 main，合并后定向复验；不推送或发布。


F06b 验收：598 文件、6217 Node/UI 通过、10 条件跳过；31 个不同 Electron 交互及 14 项视觉复验通过。main 合并后重新构建并定向 384 通过、1 条件跳过，详见 [F06b 验收](../../reviews/2026-12-02-catchup-f06b-local-tools.md)。下一项 F07 脚本编辑与内核运行，继续单独功能分支。

## F07 实施计划：侧边脚本编辑、保存与内核运行

分支 `codex/script-editor`；基线 `8150af72`。已有用户授权覆盖第三批脚本完整切片；本轮用 writing-plans / executing-plans、隔离 worktree 和 TDD 推进，不重复要求批准。F08 AI 差异审阅和连续绑定、F09 图像历史另开分支。

设计：从完整对话代码块或脚本预览按需打开右侧 CodeMirror 6 编辑区，原对话不换屏；草稿、选区和撤销由编辑器拥有，窗口内按会话/项目/远端工作目录隔离，关闭或切换保留，重启不承诺保留。支持 Python/R 高亮、缩进/折叠/查找、离线补全和自动换行；全文/选区运行与快捷键复用当前原生会话内核，保存、运行互不隐式触发。选区可带回原输入框后明确发送，F07 不实现 AI 自动改脚本。

存储：新增 readCodeDocument/saveCodeDocument，单一 owner（projectId/sessionId/connectionId），协议 8.42 → 8.43，UI 专用，不加入 AI 工具注册。完整 UTF-8、1 MiB 上限，SHA256 乐观并发校验，临时文件独占创建及提交；新本地脚本必须是工作区相对路径、父目录已存在。显式现有路径可读写，拒绝静默覆盖已变更文件、链接替换、非法编码与截断内容；冲突保留草稿，只有明确放弃并重读才覆盖草稿。远端走既有 SSH/SFTP，保留原权限、有限读和超时收尾，已有文件替换要求 posix-rename 扩展，无删除旧文件回退。无 schema 变化。

依赖：在 UI 层新增 @codemirror/state/view/commands/language/lang-python/legacy-modes/search/autocomplete 和 @lezer/highlight，编辑区 lazy 加载；复用既有内核、协议、文件和 SSH 层，放弃引入 LSP、远程编辑服务或另一内核。依赖使用 DAWN 当前明确版本范围和 lock 解析结果，worktree 拥有独立 node_modules，不修改 main 的依赖目录直到本轮合并。

- [x] 基线 file/remote/preview/dock 检查，新增文件/远端/状态/UI 与协议失败测试，确认缺失能力红灯后再实现。
- [x] files/code-document、remote/code-document 和 SSH 受控读写，新增 protocol/code-document 并补 backend、测试替身、版本与只读限制。保留 EcoAI 既有 SSH/终端清理，避免搬入 F14 尚未迁移的浏览器整体结构。
- [x] code-editor、extensions、completion、state、editing-context：采用 DAWN F07 阶段状态和 UI，再带入独立后续修复；按需入口、scope、草稿/选区/保存并发/迟到读取、运行归属与错误处理。
- [x] App/Markdown/ScriptPreview/RightDock 接线及双语样式，保留首页/引导缓存挂载与已有导航、宽度和输入稳定性；不加入 F08 或 F09 的未接线入口。
- [x] 定向 Node/UI、类型/完整构建；真实隔离 Electron 验证本地新建/保存/冲突重读/重开草稿、窄窗明暗/英文、缩进/补全/换行、选区运行与内核共享、实际 R/Python 错误/中断；真实回环 SSH 验证完整远端读写、权限与超时边界。
- [x] 完整 Node/UI 与相关现有运行/视觉回归，查看 actual/diff 后才更新必要基线，门限不变；自查、记录实际平台/内核/替身边界，分次提交合入本地 main 后构建和定向复验，清理本轮 worktree，不推送或发布。

参考：`8877a6b1` 基础、`c7c18651` 语言缩进、`8071eae6` 补全、`f12fc2f4` 远端模式/超时、`f0767d04` 换行；`5928903c` 的输出标题简化可独立采用，F08 关联/差异模块不提前引入。

F07 验收：605 文件、6312 Node/UI 通过、10 条件跳过；26 项实机、14 项未更新基线的视觉和 3 项性能通过。真实 Python/R、回环 SFTP 已验证保存/运行/冲突/中断/恢复，独立审查问题均修复。main 合并后重新构建、403 项定向通过，详见 [F07 验收](../../reviews/2026-12-02-catchup-f07-script-editor.md)。下一项 F08 AI 差异审阅与连续脚本关联。

F08 迁移前注意：F07 已有 historyField 的窗口级撤销缓存、语言 Compartment、稳定且隔离 owner 的 useStableCodeEditing actions，以及明确订阅语言的缓存代码入口。不能整文件覆盖掉这些修复；新增 AI 状态与 actions 时显式接线/订阅，不能借反复重建 Context 来通知状态变化。F09 图片模块尚未移入。

## F08 实施计划：AI 差异审阅与连续脚本关联

分支 `codex/script-ai`，worktree `/Users/liuyue/.codex/worktrees/ecoai-catchup/script-ai`，基线 `f8e7ad1e`。执行方式沿既有台账由当前会话逐项执行（executing-plans）；设计见 `../specs/2026-12-02-ecoai-f08-script-ai-design.md`，已有批准覆盖本切片，不重复征询。

- [x] F07 定向基线通过；复制参考新增 AI/关联/恢复/mentions 测试，并新增稳定 actions 状态通知测试。`npx vitest run --project ui tests/ui/code-editor-ai.test.ts tests/ui/code-editor-state.test.ts tests/ui/code-editor-diff.test.tsx tests/ui/linked-script.test.tsx tests/ui/composer-linked-script.test.tsx tests/ui/linked-script-recovery.test.tsx` 先确认因缺能力失败，保存红灯日志。
- [x] 新增 `protocol/script-context.ts`、`ui/code-editor-ai.ts`、`ui/code-editor-diff.tsx`、`ui/linked-script.tsx`，依赖 `diff` 使用参考已锁版本。`state/code-editor.ts` 新增请求、关联、审阅和应用状态/校验，仅迁入 F08 变更，保留 reloadRevision。
- [x] `code-editor.tsx` 接入 `store.prepareEdit` 和 `store.applyEdit`，CodeMirror 使用 `isolateHistory.of('full')` 单步撤销；保留 F07 historyField 缓存及语言扩展。`code-editing-context.ts` 新增稳定转发和显式请求状态订阅，`markdown.tsx` 区分查看差异/返回/过期入口，保留 locale 订阅。
- [x] `App.tsx` 接入 `followEditorScript`/`openEditorFile`、prepareMessage 和顶栏/编辑区关联控件；`views.tsx` 在发送、附件替换、历史修改/召回/恢复边界保留不可变包。`state/view.ts` 取消排队仅回填要求；`files/mentions.ts` 只解析要求。双语文案和 CSS 从参考选择相关规则。
- [x] 上述测试转绿；更新 F07 选区带入旧断言，新增 App 接线的确定性证据。类型检查、完整构建、Node/UI 全量；保留既有跳过说明。
- [x] 新增 `e2e/code-editor-ai.spec.ts`、`e2e/linked-script.spec.ts`，沿隔离夹具验证真实应用及 Python/R，输出到本轮证据目录。回归 F07 编辑/运行、项目首页/引导、14 项视觉及 3 项性能预算；不更新视觉基线。
- [x] 独立只读审查，修复有依据的问题并复验；README、DEVELOPMENT_HISTORY、差距报告追加、F08 验收记录列出边界和实测证据。分次提交后 no-ff 合入本地 main，main 构建及定向检查，最终 docs 提交和工作区清理。F09 单独分支继续。

参考提交：`133933b6`、`771daa3e`、`e02d788a`、`5b6a600d`、`17bd9530`、`d86bd619`。新增状态不扩协议操作/数据库版本；保留 F07 已验收所有权和路径写入边界。

F08 审查修复：参考实现中单次选区 prompt 原样放行，会被粘贴标记清理/附件令牌替换改动。已用 composer 红绿验证 U+2060 和脚本内 @ 令牌保持原文；原 pending one-shot 在发送时也包入不可变 envelope，保留 request.prompt 原快照与 ID。取消/历史/失败恢复只回填要求；失败不覆盖等待期间新输入。64 条相关检查通过；最终完整 Node/UI 6398、实机 37、视觉 14、性能 3 项均通过。

F08 验收：613 文件、6398 Node/UI 通过、10 既有条件跳过；37 项 Electron（含真实 Python/R 和回环 SSH）、14 项视觉、3 项性能通过。main 合并 `57b622c0` 后重新构建、35 文件 489 项定向通过，详见 [F08 验收](../../reviews/2026-12-02-catchup-f08-script-ai.md)。F09 保持独立功能分支。

F09 迁移前注意：保留 F07 的撤销缓存/语言 Compartment，以及 F08 的稳定 actions + 显式 editStatus、protectScriptEditPrompt 和失败仅恢复要求的修复。绘图历史只能替代图像输出的呈现，普通 stream/error/文本输出仍需 KernelOutputRow；不得因移入 Gallery 再丢普通运行结果。不整文件覆盖当前编辑器或 composer。

## F09 实施计划：图像放大、历史及原图导出

分支 `codex/plot-gallery`，worktree `/Users/liuyue/.codex/worktrees/ecoai-catchup/plot-gallery`，基线 `90580aaa`；执行沿用 writing-plans / executing-plans、隔离 worktree 和 TDD。设计见 `../specs/2026-12-02-ecoai-f09-plot-gallery-design.md`；已授权本切片，不再要求批准同一范围。

- [x] 编辑器/AI/Notebook 定向基线。参考 `tests/ui/kernel-plot-model.test.ts`、`kernel-plot.test.tsx` 先迁入，文件名前缀按 EcoAI 预期，运行 `npx vitest run --project ui tests/ui/kernel-plot-model.test.ts tests/ui/kernel-plot.test.tsx` 记录缺模块/放大/导出/历史能力的红灯。
- [x] 新增 `src/ui/kernel-plot-model.ts`（合格图像判定、派生列表、原始 URL 和文件名）、`kernel-plot-image.tsx`（原生放大 dialog/焦点/原图导出）、`kernel-plot-gallery.tsx`（跟随/固定/切图/源码），采用参考已稳定行为。
- [x] `views.tsx` RichOutput 传入 imageId，仅支持的非空图像进入新组件；`code-editor.tsx` 加 `<KernelPlotGallery key={scopeKey} cells={cells}/>` 并仅过滤已展示图像，保留普通 KernelOutputRow 和 F07/F08 所有修复。`styles.css`、`i18n/en.ts` 添加相关规则和实际调用文案。
- [x] 补真实 stream/error、超限/不支持类型、未知语言、两种输出身份、切 scope/关闭重开、导出原文等组件断言；红灯转绿后类型检查、完整构建和 Node/UI 全量。
- [x] `e2e/plot-gallery.spec.ts` 用显式 `/usr/local/bin/R` 真实内核绘图，导出拦截到夹具临时根。验证多图、手改后选区运行、固定/恢复跟随、错误保留旧图、SVG/PNG/JPEG 原文导出、取消、键盘焦点、窄屏、会话切换与应用重载。增补真实 Python 和英文窗口；截图写 info.outputPath，查看实际图。
- [x] 回归 F07/F08 编辑器/AI/恢复、Notebook 导出、首页/布局/引导；完整 Node/UI、14 项现有视觉、3 项原性能预算。独立只读审查后修复并复验，不以更新截图基线掩盖差异。
- [x] README、唯一 DEVELOPMENT_HISTORY、差距报告追加及本切片验收记录；分次提交后 no-ff 合入本地 main，main 重建和定向复验，docs-only 完成记录并移除本轮 worktree。F10 生命周期独立继续；不推送/发布/替换正式 App。

F09 阶段验证：编辑器/AI 基线 2 文件 50 通过，main 上 Notebook 2 文件 35 通过；新增模型/图库红灯 2 文件，12 项能力断言失败、模型缺模块。基础接线后 6 文件 103 通过，locale 两项红绿后含 Notebook/导出组件 7 文件 109 通过。新增 Notebook 集成后图库相关 19 项通过。显式 R 的完整图形历史流程与 JPEG/Notebook、显式 Python 的 PNG/SVG 英文窄屏三条实机均通过（24.1 秒）。独立只读审查 19 项复验通过，未发现可操作缺陷。

F09 补充编辑可靠性：完整回归揭示旧 SFTP 测试把短5ms沿用给正常队列读取，已仅对故意停滞流保留短期限。真实实体按键另确认全选多行替换后多出空行；beforeinput 精确替换有红绿及 CRLF/IME/只读守卫，独立复核发现并修复连续输入拆开撤销组的问题（只隔离之前历史）。5 文件79项、实体连续print→一次撤销通过；独立5文件72项通过。最终全量616文件6428通过、10既有跳过；42实机、14视觉、3性能均通过。

F09 最终验收：616 文件、6428 Node/UI 通过、10 既有跳过；42 个实机场景、14 项视觉、3 项原门限性能均通过。main 合并 `402df928` 后重建、40 文件554项定向检查通过，详见 [F09 验收](../../reviews/2026-12-02-catchup-f09-plot-gallery.md)。

F10 迁移前注意：保留 F07/F08 的撤销缓存、locale Compartment、稳定 actions/editStatus 与单次不可变包；也要保留 F09 的 exactWholeDocumentInput + before 历史隔离、普通输出/图形分离和 locale 订阅。当前协议 8.43、schema 20，后续生命周期接线按本仓库增量迁移，不能整文件覆盖 UI 或身份实现。F10 独立分支继续，不推送/发布。

## F10 实施计划：统一子任务生命周期与持久恢复

分支 `codex/child-lifecycle`，worktree `/Users/liuyue/.codex/worktrees/ecoai-catchup/child-lifecycle`，基线 `b106906a`。执行沿用 writing-plans / executing-plans、隔离 worktree 和 TDD；设计见 `../specs/2026-12-03-ecoai-f10-child-lifecycle-design.md`。用户授权覆盖本切片及验收后本地 main 合并，不重复征询。

- [x] 当前 subagent/executor、team/scheduler/state、真实子进程集成基线4文件55通过。参考8dc48839的源码/测试只读归档至外部f10证据目录，定位当前版本后续生命周期修复。
- [x] 新增 orchestration 的 store/service/mailbox/delivery/tools/adapters、Native组装和恢复测试（先迁参考8dc，再加EcoAI现有修复/协议兼容断言），运行 `npx vitest run --project node tests/orchestration tests/runtime/orchestration.test.ts tests/integration/orchestration.test.ts tests/team/recovery.test.ts` 记录缺能力红灯。
- [x] 新增 `src/orchestration/{store,service,mailbox,delivery,tools}.ts`、`src/runtime/orchestration-receipt.ts`、`src/subagent/orchestration.ts`、`src/team/recovery.ts`；严格owner/version原子状态、串行/共同准入、取消/epoch、持久排队及只读磁盘回执。状态不使用科学契约等未来字段冒充已验收。
- [x] `src/subagent/{executor,tool}.ts`、`src/team/{runner,scheduler,state,types}.ts` 接入现有后端，保留Bot DAG/attempt与锁、等待队友释放容量；取消结果等真实close再结算。`protocol/events.ts`可选orchestrationId及协议8.44，`policy/plan-mode.ts`/`execution-boundary.ts` 只放行读取工具。
- [x] `src/runtime/native.ts` 精确接线：父级服务/控制器、legacy索引恢复、成员代数、五工具和outbox；start/stop/abort/rewind/保存失败/暂停与旧内核/终端清理都保留，关闭排空后才dispose，父分支和磁盘回执双确认，不覆盖当前同ID新生命周期。
- [x] 定向测试转绿，补当前DAWN适用修复（含legacy索引两次写入中断的恢复）、EcoAI独有清理/身份回归；类型检查、完整构建、全部Node/UI。保存首次失败证据并先定位再修，不删或放宽断言。
- [x] `e2e/orchestration.spec.ts` 与现有 subagent/team/bot/subagent-view 验证后台回执、续问、取消/暂停、重开恢复、结果落盘去重、旧坞和Team/Bot；使用真实Pi/受控子进程/隔离本地模型，额外取消后的后代close与并发生命周期要有运行证据。回归 F07—F09 输入/图形、首页/引导，14项视觉和3项性能门限。
- [x] 按requesting-code-review做独立只读审查并修复；README、唯一DEVELOPMENT_HISTORY、差距快照追加、F10验收记录。分次提交后no-ff合入本地main，main构建和定向复验，再docs-only完成记录/移除本轮worktree。F11—F14目标保持完整，不推送/发布/替换正式App。

F10 阶段验证：初始定向14文件98通过；legacy索引两次写入中断、旧失败原因保留有红绿。独立审查确认三项实际缺陷，已补 Native 工具级停止后新消息/重复重放、enqueue提交后崩溃和queued恢复期间stop的失败证据，修复后8文件48通过，独立11文件76通过。启动停止意图阻止恢复派出，停止等新建协调器排空；新消息与解除暂停单事务，重复旧request不解停。真实进程组含后代回收5项通过。类型、构建及完整626文件6476 Node/UI通过、10既有条件跳过。真实重开补验发现 start_subagent 未重建旧坞卡，新增 run-dir 红绿并补恢复入口，正在重新运行全量和58项实机。

F10 最终分支验收：后台卡恢复后全量626文件6477通过、10既有条件跳过；58项真实Electron、14项既有视觉、3项原门限性能全部通过，独立复核卡片与夹具9文件58通过。输入p95为31ms、IPC39438bytes、输入表面六组均重画3次；后台重开前后状态JSON完全一致。验收记录见 `../../reviews/2026-12-03-catchup-f10-child-lifecycle.md`，接着执行本地main合并和复验。

F10 已按授权 no-ff 合入 main（`af80a367`），代码/测试/包清单与已验收分支一致；main 重建和51文件595项定向检查通过。后续仅完成 docs 记录及清理本轮 worktree，保留分支/外部证据。下一项 F11 冻结交接、预算与可观察协作仍独立分支推进，保留 F10 原子消息、启动停止屏障及后台卡恢复修复。

F11依赖核对：DAWN当前完整协作视图已依赖F12任务回执、文件版本和F13流水线，不能整体复制后用空字段冒充能力。本轮按可用功能拆分F11a/b/c，总目标与剩余范围完整保留。F11a基线main `169090c2`，分支`codex/frozen-handoff`；设计与详细步骤见 [F11a计划](2026-12-03-ecoai-f11a-frozen-handoff.md)。正式App与DAWN只读保护、每项本地合并及分次提交要求继续适用。

执行依赖顺序：F11a→F11b→F12→F13→F11c→F14；F11总项直到F11c完成才勾选，不降低原差距报告的功能要求。

F11a完整分支验收：630文件6511 Node/UI通过、10既有条件跳过，60实机/14视觉/3性能全部通过；独立复核6文件42通过。真实Pi后台与续问保持相同快照、同一子JSONL及各次结果回执；实机验证重开、英文窄窗、快照丢失拒绝及取消后排空。接着按授权本地main合并和复验，见 [F11a验收](../../reviews/2026-12-03-catchup-f11a-frozen-handoff.md)。

F11b及后续迁移必须保留F11a的spawn前只读store/meta/capsule绑定核验、冻结不继承的null标记、安全空占位重试边界，以及F10的原子消息、启停屏障和后台卡恢复。不得整体覆盖当前store/service/tool/executor以导入后续预算或科学契约。

F11a已按授权no-ff合入本地main（`ed82b34c`），代码/测试/包清单与验收分支一致；main重建及49文件605项定向复验通过。本轮仅补docs完成记录、移除工作树，保留分支/外部证据；不推送或发布。F11b独立分支继续，F11总项和F11c/F12/F13/F14范围完整保留。

F11b分支`codex/run-budget`验收完成：持久原子准入/结算、四项token预算、真实阶段/资源锁、累计覆盖与最近256事件、同步退出准入屏障及完整进程树/MCP/内核清理。后台回执和独立工具进程组补验缺陷已修复，6596 Node/UI、累计74不同实机、14视觉/3性能通过；见 [F11b验收](../../reviews/2026-12-03-catchup-f11b-run-budget.md)。按授权本地main合并后复验，F11总项仍未完成；下一项F12。

F11b已以no-ff合入本地main（`8d8ccd22`）；main源码/测试/包清单与验收分支一致，重建、74文件854项定向（1既有条件跳过）及2项实际Electron复验通过。已移除本轮worktree，保留`codex/run-budget`及外部证据，未推送或发布。F12下一项，F11c实时纠偏/完整协作视图与四项覆盖核对、F13、F14范围继续保留。

F12在`codex/task-contracts`独立分支执行，基线`83c90cc8`，详细[计划](2026-12-03-task-contracts.md)、[设计](../specs/2026-12-03-task-contracts-design.md)与[验收记录](../../reviews/2026-12-03-catchup-f12-task-contracts.md)。冻结设置、正式提交、内容/宿主核验及所有本地适配器和公开回执已分步实现，最终完整验收进行中；旧续问兼容和独立审查两项授权/路径竞态均有失败证据及修复复验。未合main，F12总项暂不勾选。后续F13流水线与增量恢复、F11c完整协作/实时纠偏/证据交接、F14适用变化审计不缩减，包含科研方案来源/批准派单/就绪入口。

F14审计池追加观察：本轮跨验证进程同时启动真实内核时，R中断及R绘图曾各超时一次；串行原47项内核和原绘图均通过。需核对并发启动、端口和中断边界是否影响实际多会话，不能仅凭现象定性产品缺陷，也不能用串行结果代替并发保证。原证据保存在F12的`full-policy-first`与`electron-final`，本轮未改内核断言或实现。

F12分支验收完成：冻结范围/正式提交/真实证据/版本及科学宿主检查已接全本地适配器和公开双语回执。独立复核两项P1有红绿；最终Node/UI6755、串行真实内核47、累计80桌面场景、14视觉/3性能通过，具体失败与复验边界见F12记录。按授权接着no-ff合本地main并复验；F12总项在main完成后勾选。

F12已按授权完成本地main集成：25次分步提交以`408ee7eb`合并，源码/测试/e2e/scripts/包清单一致；main类型/完整重建、68文件484项定向及10项真实桌面（5契约、2退出、3预算）复验通过。worktree已移除，保留`codex/task-contracts`与外部证据。下一项F13继续独立分支；F11c、F14及总目标保持完整、未完成，不推送或发布。

F13a基线`c61fcd01`，独立分支`codex/science-pipelines`；[设计](../specs/2026-12-03-science-pipelines-design.md)与[详细计划](2026-12-03-science-pipelines.md)已保存，62文件467项基线通过。F13拆分仅调整实施依赖，不减少科研方案来源、批准派单及就绪入口；随后F11c及F14继续按完整范围执行。

F13a已以`2b8fe481` no-ff合入本地main（21次分步提交）；源码/测试/包清单与验收分支一致。688文件6920项Node/UI（10既有条件跳过）、串行47真实内核、累计88不同桌面场景、14视觉不改基线及3原性能通过；main类型/重建、73文件744项和15项真实桌面复验通过。保留功能分支/外部证据，移除本轮工作树。下一项F13b独立分支补科研方案来源/批准派单/就绪入口；F13总项、F11c、F14继续未完成，无推送或发布。

F13b在`codex/approved-science-plans`执行，基线main `26eb9447`，10文件168项旧方案基线通过。[设计](../specs/2026-12-03-approved-science-plans-design.md)与[详细计划](2026-12-03-approved-science-plans.md)已保存；本轮补科研方案来源/批准派单/就绪，F13总项尚不勾选。之后F11c和F14按完整目标继续。


F13b已以`bd4e229b` no-ff合本地main（18次分步提交），源码/测试/包清单与验收分支一致。最终712文件7100项Node/UI（10既有条件跳过）、47串行真实内核、累计111不同桌面场景、14视觉不改基线及3原性能通过；main类型/重建、88文件961项与28真实桌面通过、无跳过。保留分支/外部证据，已清理本轮worktree。[F13b最终记录](../../reviews/2026-12-03-catchup-f13b-approved-science-plans.md)。F13完成；下一项F11c完整协作/成员导航/实时纠偏/证据交接与四字段累计覆盖，随后F14全部适用变化审计；F11和总goal仍未完成，无推送/发布。

## F11c 分支验收（2026-12-03）

`codex/collaboration-workbench`完成完整工作台/成员导航、当前SDK观测、四项累计覆盖、按代次实时调整及v2证据交接。最终742文件7379 Node/UI通过（10既有条件跳过）、串行内核47、原视觉14及性能3通过；累计70不同桌面场景有通过证据，失败批次/定位修正与独立复核详见[F11c验收](../../reviews/2026-12-03-catchup-f11c-collaboration-workbench.md)。保留EcoAI身份、F12/F13全部较强边界，无新依赖。准备本地main合并复验，F11/F11c暂不勾选，F14全部适用差异审计继续。

F11c最终补记：15次分步提交以`2a1ae21c`合本地main，合并树一致；main类型/重建、117文件1196项及5项真实桌面复验通过。工作树清理、分支与外部证据保留。F11/F11c完成，下一项F14逐项核对其余全部适用功能和可靠性差异；不将原审计池缩减为仅4个具名提交，固定参考仍为`f8f0caab`。

## F14 继续实施（2026-12-03）

完整适用变化盘点见[剩余审计台账](../../reviews/2026-12-03-catchup-f14-remaining-audit.md)，尚未关闭，不能以初始四个提交代表全部范围。F14a先完成发送失败/owner附件/IME与乐观等待恢复，最终完整UI2385、27不同桌面、14视觉已有通过证据，性能及main集成待完成。随后独立外部CLI生命周期，再逐项恢复/文件导航/升级/凭据/模型/案例卡/运行时边界和其余实际差异。

F14a分支验收补记：完整UI2385、27不同桌面、14原视觉、3原性能及独立三轮只读复核均有通过证据。性能输入p95 16.5ms、IPC36378字节、重画均3，保留慢机边界。准备本地main集成，F14a暂不勾选，F14总项及其余范围继续。

F14a最终补记：7次分步提交以c88f3121合本地main，main类型/重建、173项定向及6真实Electron通过，工作树清理、分支和外部证据保留。F14总项继续，下一独立切片外部CLI生命周期；其余候选与未审项见剩余审计台账。


## F14b CLI生命周期分支验收（2026-12-03）

独立codex/cli-lifecycle分次补齐真实串行队列、停止/中断撤销和资源排空、失败重试、模型提交及旧thread回写绑定。最终Node500文件5037项通过（10既有条件跳过）、相邻163、类型/构建和37不同桌面场景通过，独立增量审查及夹具变异检验通过；[F14b记录](../../reviews/2026-12-03-catchup-f14b-cli-lifecycle.md)保留失败批次和平台边界。准备本地main集成复验，F14总项及其余全部适用差异继续。


F14b最终补记：10次分步提交以`b3a8fc8f`合本地main，合并树与分支一致；main类型/重建、13文件163项4.34s及17真实Electron38.6s通过。保留分支与外部证据，仅清理已合并干净worktree。F14b完成；下一独立功能为人工文件目录导航，F14其余全部适用变化与总goal保持active。


F14c分支里程碑：独立codex/file-browser-navigation完成人工文件目录导航/项目外预览与原工具守卫隔离，完整Node/UI7446、累计38不同桌面已有通过证据。canonical/待写/短窗/异步结果问题均保留反例及独立复核，视觉/性能和本地main验收继续。参考仍f8f0caab，原差距快照不改，总F14/goal保持active。


F14c最终补记：13次分步提交以78ad9e92合本地main，合并树一致，main类型/重建、27文件413项6.86s及9真实桌面34.2s通过。完整分支7446、累计38桌面、14视觉/3性能及独立复核证据见F14c记录，保留慢机限制和分批复验说明。分支/外部证据保留，仅清理已合并干净worktree。下一独立功能原生文字菜单，F14及总goal继续。


F14d最终补记：原生文字菜单6次分步提交经d054504c/3c7a5796合本地main，树一致；main类型/重建、201项及3真实桌面通过，修改前可恢复性验证后4项/类型/2桌面再次通过。多item/任意格式剪贴板夹具P2先修后独立复核；macOS原生角色与Chromium命令验证，不声称点击OS弹窗。保留分支证据，清理已合并干净worktree；下一切片MCP案例卡多文本/structuredContent，F14及总goal继续。

F14e：按每个MCP文本块独立提取案例卡，识别现有structuredContent可见投影，保留坏块后续结果与原字段白名单，并清除历史同call替换后的旧卡。完整Node5055、定向Node/UI36、12真实桌面/类型/构建及独立审查通过，待本地main复验；见[F14e验收](../../reviews/2026-12-03-catchup-f14e-mcp-case-results.md)。F14其余全部适用范围继续。

F14e最终补记：7次分步提交以c74c8642合本地main，合并树与验收分支5e69066a一致；main类型/重建、36项Node/UI及4真实案例卡桌面19.5s通过。保留codex/mcp-case-results及外部日志/截图，清理已合并干净worktree。下一项安装/引导保留与凭据交接；F14全池和总goal继续。

F14f分支验收：引导长期接受与旧键迁移、元数据启动只判一次、手动重开不撤接受；逐条凭据交接覆盖扩展且保留新值/空串/删除。原身份与换包绑定不改。完整756文件7467 Node/UI通过、10既有条件跳过，16真实桌面、类型/构建及独立审查通过；首次构建顺序和桌面夹具错误及修正证据保留，待本地main复验。见[F14f验收](../../reviews/2026-12-03-catchup-f14f-onboarding-credential-retention.md)，其余F14/goal继续。

F14f最终补记：8次分步提交以5046f541合本地main，树0b2382e7与验收分支一致；main类型/完整重建、16文件163定向Node/UI及5真实桌面36.9s通过。保留分支/外部证据，归档已合并干净隔离工作树；下一项更新失败与换包保护。F14全池和总goal仍active，不推送发布。

F14g分支通过：取消下载后等待owned清理再实际重试、当前失败如实显示、AppImage同目录暂存rename及冒号文件名守卫；12模块分类保留本仓ready/偏好/独占目录/成功引导回调。242相邻、类型/构建、2真实桌面及独立42项复核通过，待本地main复验；见[F14g验收](../../reviews/2026-12-03-catchup-f14g-update-recovery.md)。F14全池/goal继续。

F14g最终补记：5次分步提交以bd7ded99合本地main，树a5540b7a与验收分支一致；main类型/完整重建、242相邻测试和2真实更新桌面24.0s通过。保留分支与外部证据，原生归档干净已合工作树；下一项Git凭据保护，F14全池与总goal保持active，不推送发布。

F14h分支通过：暂存全文/历史/ref/tag/metadata与脱敏、可显式安装hooks及CI/release前置门；保留本仓打包品牌自测。31真实Git/扫描器测试、当前index/类型/构建/发布静态检查通过，独立三P2均补反例修复并复核，主仓hooks配置未改，待本地main复验。见[F14h验收](../../reviews/2026-12-03-catchup-f14h-git-credential-guard.md)。旧手动打包引导脚本预期对账与其余F14全池继续，goal active。

F14h最终补记：8次分步提交以174d14e0合本地main，树794e0fbd与验收分支一致；main31项真实Git/扫描器、当前index、类型/完整重建、品牌发布及workflow静态核验通过，core.hooksPath摘要不变。保留分支和外部证据，原生归档干净已合worktree；后续旧打包引导脚本与其余F14全池继续，总goal active，不推送真实远程或发布。

F14i分支通过：旧手动打包引导脚本已按F14f用户接受/物理身份独立语义重放。fresh macOS arm64 ad-hoc私有测试包旧脚本红灯，新入口6实际包内启动/6正常退出通过，5预检先红后绿及独立复核通过，外部dev/诊断污染被隔离，源包签名/摘要不变、临时克隆/profile删除；待main复验。见[F14i验收](../../reviews/2026-12-03-catchup-f14i-packaged-onboarding-acceptance.md)。其他全池与goal active，不安装/推送/发布。

F14i最终补记：4次分步提交以007021ea合本地main，树51ba75f4与验收分支一致；main类型/完整重建、49相关项和5预检通过，main驱动再次6实包启动/6包内页面/6正常退出通过，故意注入的外部诊断路径未创建，源包签名/摘要不变。main回执completed/passed true，克隆/profile已清理，独立生成的owned测试包根也已删除，日志/截图/分支保留。下一项Native会话/模型可靠性，全池和goal继续，不安装/推送/发布。

F14j分支通过：Native完整公共启动结果与原始初始化分离，并发取消/失败重试一致；stop先登记门、等待完整收尾且身份核对清理，停止期间拒绝新轮。39项/类型/构建、完整762文件7487 Node/UI（10既有跳过）、8真实桌面及独立33项通过，待本地main复验。见[F14j](../../reviews/2026-12-03-catchup-f14j-native-startup-lifecycle.md)；模型persist/恢复路由/搬目录等明确下一切片，全池/goal继续。

F14j最终补记：5次分步提交经ee962d2a/b5aab323合本地main，最终树410e6ca8与验收分支一致；main类型/完整重建、7文件42项、8真实桌面43.4s和当前index凭据扫描通过。旧epoch桌面夹具默认写入源码验证目录的3个本轮新文件曾误入文档提交，已原样保存外部证据后精确删除，默认改TestInfo输出、1桌面20.8s及独立复核通过，main复验后工作树干净；历史不改写，旧基线未触及。保留分支证据，原生归档已合干净worktree，模型持久化/恢复路由等下一独立切片，全F14与goal继续。

F14k分支通过：每会话模型持久化/磁盘读回、恢复真实provider凭据、lookup代次/SDK提交屏障和冷会话UI订阅水合；765文件7507项Node/UI、8真实桌面及类型/重建通过，独立P2修复复核。待本地main复验，见[F14k](../../reviews/2026-12-03-catchup-f14k-native-model-routing.md)。搬目录串行/新任务偏好及全部F14余项继续，总goal active。

F14k最终补记：6次分步提交以70b95d77合本地main，树095305d1与验收分支一致；main类型/完整重建、106项、8真实桌面19.9s及index凭据扫描通过。保留分支证据，模型持久化/恢复/冷会话显示切片关闭，搬目录串行与新任务偏好和其余F14全池继续，goal active。

F14l分支通过：每会话目录移动FIFO/重读record/前驱失败继续/关闭准入检查，13行生产增量；116项/7UI/10不同桌面、类型重建及独立审查通过，待main复验。见[F14l](../../reviews/2026-12-03-catchup-f14l-session-rehome-serialization.md)，新任务provider偏好及其余全池继续。

F14l最终补记：5次提交以56b87581合本地main，树365bcd45与验收分支一致；main类型/完整重建、123项、10真实桌面22.6s及index扫描通过。保留分支/外部证据，原生归档已合干净worktree；下一项新任务provider偏好，其余F14全池与goal active。

F14m分支通过：新任务provider非秘密偏好、意图/凭据/目录请求代次、可用性/手写声明与自动agent所有权保护、普通native与ACP接线。768文件7530项Node/UI（10既有跳过）/9真实桌面/81相关项/类型构建及独立61项通过，四项审查问题修复复核，待main复验。见[F14m](../../reviews/2026-12-03-catchup-f14m-new-task-provider-preference.md)，终端/ACP/Jupyter及其余全池/goal继续。

F14m最终补记：6次提交以da8d1918合本地main，树7e0bddb4与验收分支一致；main类型/完整重建、81相关项、9真实桌面25.2s及index凭据扫描通过。保留分支与外部证据，原生归档已合干净worktree；下一项PowerShell终端接管/执行回执，PATH/日志管道/预览下载/ACP/Jupyter与其余F14全池继续，goal active。

F14n分支通过：PowerShell接管/作用域/唯一回执、长提示与严格自动回复租约保护；官方校验PS7.7实际engine/PTY/Workbench80项、完整773文件7575项Node/UI（10既有跳过）/14桌面2.5m/类型重建/独立64项通过，反例及审查问题修复复核。7次分步提交，待main合并复验；见[F14n](../../reviews/2026-12-03-catchup-f14n-powershell-terminal-control.md)。ConPTY/WinPS5.1未实跑，其余F14全池及goal继续。

F14n最终补记：7次提交以2f160699合本地main，树f1eed483一致；main真实80项17.34s、7关键桌面1.1m、类型/完整构建/index均通过。manifest指定便携工具根已删除，保留分支/外部证据，下一项跨平台PATH与双CLI shim。WinPS5.1/ConPTY未实跑，全池和总goal active。

F14o分支通过：两行平台PATH修复保留EcoAI/dawn双入口，Windows分号红例后179相邻项/6真实桌面1.1m/类型重建/独立21项通过，盘符测试P2修复复核。5次分步提交待main合并复验；Windows.cmd生成模拟不等于实跑；见[F14o](../../reviews/2026-12-03-catchup-f14o-cross-platform-cli-shims.md)，全goal继续。

F14o最终补记：5次提交以44ec595e合本地main，树946ed2ba与分支2afb4804一致；main179项43.11s、类型/完整重建/index及2真实桌面9.7s通过。保留分支和外部证据，F14o关闭，其余全池/goal继续。下一独立切片为标准日志管道关闭保护。

F14p分支通过：仅标准输出/错误EPIPE文件通知、非EPIPE原策略与精确监听清理。真实Electron raw双EPIPE缺日志先红后绿，Node有/无guard OS管道对照、31项/5桌面32.1s/类型重建/独立7项通过；旧Electron并未观察到崩溃。5次提交待main合并复验；见[F14p](../../reviews/2026-12-03-catchup-f14p-standard-pipe-guard.md)。全goal继续。

F14p最终补记：5次提交以e8342b7e合本地main，树376368df与分支220565af一致；main31项、类型/完整重建/index及3真实桌面24.3s通过（含真实双管道关闭/继续对话/重启和两类双终端退出）。保留分支/外部证据，F14p关闭，全池和goal active。下一片为web-preview下载开始时的项目归属冻结。

F14q分支通过：下载开始项目ID快照，两行修复；A→B/A→none/none→B/取消A→B四真实延迟下载全部红绿，真实DB/内容核对，共10不同桌面、地址11项/类型重建和独立审查通过。4次提交待main合并复验；见[F14q](../../reviews/2026-12-03-catchup-f14q-web-download-project-snapshot.md)，ACP/Jupyter及全差异池和goal继续。

F14q最终补记：4次提交以b50c6705合本地main，树d0cb8b8c与分支4832e9a1一致；main地址11项、类型/完整重建/index及5真实桌面12.0s（四延迟归属+旧无项目不记）通过。保留分支和外部证据，F14q关闭，ACP/Jupyter与其余全池/goal保持active。下一切片ACP长UTF8 Unix socket路径与幂等收尾。

F14r分支通过：完整UTF8地址>103独占短根，幂等close/连接排空/空目录清理，真实OS误报EADDRINUSE反例和7红1绿闭环；115项ACP/runtime、类型重建、独立14项及6不同桌面通过，旧队列选择器仅修重复计数并保留全部强断言。5次提交待main复验；见[F14r](../../reviews/2026-12-03-catchup-f14r-acp-short-private-socket.md)。Jupyter/余池及goal active。

F14r最终补记：5次提交以b13b29f3合本地main，树0ba16785与分支074192d1一致；main115项26.42s、类型/完整重建/index及4真实桌面14.6s通过，包含真实ACP工具父账与两类队列退出/四Pi子进程。保留分支/外部证据，F14r关闭，Jupyter和全余池/goal继续。下一独立切片Jupyter ZMQ关闭残帧与跨进程R启动验证。

F14s分支通过：新ZMQ linger0、真实旧key帧不再送入替换端；并发R活端口交叉签名错误促成OS端口整组分配/私有文件，既有close及有界启动重试保留。66项、8真实内核（两波3host）/5不同桌面/类型重建及独立38项通过；worker收尾P2修复闭合。完整2worker776文件7589项通过、21条件跳过，首轮旧SFTP100ms失败/15项单测复验单列；8次提交待main验收。手动cell冷恢复共同基线边界明确，不新增该能力声明；见[F14s](../../reviews/2026-12-04-catchup-f14s-jupyter-zmq-linger.md)。剩余全部差异池及goal active。

F14s最终补记：8次提交以7face382合本地main，合并树c7466666与分支72088d07一致；main66相邻项、类型/完整重建/index、3项真实用例（8内核、两波3R）15.18s及5真实桌面21.1s全部通过。main4波cleanup均无强杀/超时且私有根删除，外层环境根也删除。保留分支/外部证据，F14s关闭；其余全部差异池和总goal active，不推送发布。刷新字节清单仅是候选盘点（未做语义闭合）：507相同/234差异/40参考独有/23本仓独有；下一项先核对参考公开evaluate:science命令与科研评测入口。

F14t分支补齐公开科学评测CLI全依赖：7条实际命令、基线10组/增量10行/两对并行及干预/预算/交接/纠偏通过；科研fixture5合格/1待确认配对、72/300本地请求且完全排空。122文件932相关项、类型/完整构建/凭据扫描及独立复核通过；真实Electron退出空目录残留修为父进程在宿主关闭后清理，额外科研报告4表复验及最终源码/构建指纹对账通过。分步提交待本地main验收；[F14t](../../reviews/2026-12-04-catchup-f14t-science-evaluation-cli.md)。跟踪路径字节候选刷新525相同/247差异/9参考独有/24本仓独有，不能代替语义闭合；其余差异池及总goal active，不推送发布。

F14t最终补记：7次提交以822b2812合本地main，树76b29243与1b4b2f80一致；main34文件207项145.76s及全部7条实际命令、14张报告表、类型/完整重建和凭据扫描通过。科研5合格/1待确认配对、72/300请求、比较完整性及排空成立，owned根删除、无强杀或进程残留。本片关闭，保留分支/外部证据；下一项独立分支修远端条目删除跟随链接及尾斜杠/点路径，先用临时SSH/SFTP复现，正式配置/凭据/科研数据不作为材料。其余差异池及总goal active，不推送发布。

F14u分支从5ab56c19补远端条目删除/统计：23单测和7真实loopback SSH/SFTP用例通过，先6红1绿反例明确3个受控目标文件被旧实现删除；LSTAT、尾斜杠/点路径和递归核型后目标SHA保留，所有私有服务根清理。相关85文件985项通过、8可选解释器用例跳过，类型/完整构建/凭据扫描及独立复核通过。待本地main复验；见[F14u](../../reviews/2026-12-04-catchup-f14u-remote-symlink-deletion.md)。正式远端/App/科研数据未作材料，SFTP非原子竞态和Windows边界明确，其余差异池/总goal active。

F14u最终补记：4次提交以74f82e43合本地main，树bc131467与5e6d8730一致；main6文件117项11.23s通过，包含7实际SFTP/原文件传输/双语错误及Workbench回归，类型/完整重建/凭据扫描通过。每实际例一个SSH连接，全部自有根删除，非选定目标/兄弟文件SHA保留；分支和外部证据保留。本片关闭，下一独立分支补Bot团队宿主回执/accepted交付引用的回传；其余全差异池及总goal active，无推送发布。

F14v分支补Bot宿主回执/accepted交付及保存后的幂等恢复。18定向项含6实际Native/Pi/SQLite用例和主会话转录接收通过，错误均值999仍blocked，取消和用量保护保留，普通结果兼容；125文件1126相关项、类型/完整构建/凭据扫描/独立复核通过，测试根清理。JSON键顺序误报单列并改完整结构比较，未改生产逻辑凑字段序。待本地main复验；见[F14v](../../reviews/2026-12-04-catchup-f14v-bot-contract-delivery.md)。正式配置/凭据/外部聊天未用，其余来源矩阵及总goal active，不推送发布。

F14v最终补记：4次提交以552245d7合本地main，树d20688ae与280dedb2一致；main12文件42项7.70s通过，含6实际Native/Pi/SQLite场景、宿主回执/验收产物、主会话接收和全部临时根删除；类型/完整重建/凭据扫描通过。本片关闭，保留分支/外部证据。下一项以私有替换探针核对技能目录发现前后校验位置，保留本仓legacy/全组件管理保护，不凭缺循环直接覆盖；其余全来源矩阵及总goal active，无推送发布。

F14w分支复现真实SDK扫描后root/ancestor替换：旧公开读取/列表4红4绿，补同一ownedSkillManifest重验后29定向/216相关项、类型/完整构建/凭据扫描及独立复核通过；所有fixture原始/目标SHA保留和自有根清理。保留扫描前全组件检查、同名发现和legacy兼容，明确非原子竞态边界；待本地main复验，见[F14w](../../reviews/2026-12-04-catchup-f14w-skill-manifest-revalidation.md)。其余完整来源矩阵及总goal active，不推送发布。

F14w最终补记：4次提交以8e93a0ae合本地main，树fb515601与2d4bd59f一致；main29项4.52s、类型/完整重建/凭据扫描通过，8份实际文件记录均原始/目标SHA保留、自有根删除。本片关闭，保留分支/外部证据；下一项继续核对checkpoint、delivery及剩余全部路径，已有较强/等价实现须有完整语义依据。总goal active，无推送发布。

F14x分支补Bot科研流水线pending阶段重启保留：两恢复入口/三阶段实际Team JSON和新调度器6红2绿闭合，34定向/277相关Node项、类型/完整构建/凭据扫描及独立复核通过；8例一次显式调度、前阶段回执不变、SHA保留和根清理。仍interrupted须显式resume，claimed/in_progress和普通队列保护不变。待本地main复验；见[F14x](../../reviews/2026-12-04-catchup-f14x-bot-pipeline-recovery.md)。其余完整来源矩阵及总goal active，不推送发布。

F14x最终补记：4次提交以e3091c5c合本地main，树8b8c1fcc与3a9b6312一致；main7文件41项5.87s、类型/完整重建/凭据扫描通过。8例实际持久恢复/调度均SHA保留、一次显式派发和自有根删除；本片关闭，分支/外部证据保留。下一项核对Markdown共享路径相对资源解析，仍先探针验证再修改；其余全部来源矩阵和总goal active，无推送发布。

F14y分支补Markdown共享文档双斜杠身份：3红15绿闭合，254相关项、类型/完整构建/凭据扫描/独立复核通过；真实Electron1例本机相对PNG解码1000px及Python/R脚本只读预览通过，截图核对且私有根删除。UNC解析/清洗/回调与真实Windows/SMB连接边界分列；待本地main复验，见[F14y](../../reviews/2026-12-04-catchup-f14y-markdown-share-paths.md)。其余全来源矩阵及总goal active，无推送发布。

F14y最终补记：4次提交以6c4bec16合本地main，树cbe10584与297e62e9一致；main22项4.48s、类型/完整重建/凭据扫描和1真实Electron3.6s通过，正常退出且fixture/外层自有根删除。本片关闭，保留分支/外部证据。下一步完成剩余小差异的语义分类及checkpoint/delivery整段核对；不能把已有用量未知降级规则误改成执行失败。其余全来源矩阵及总goal active，无推送发布。

F14aa分支补路线view/search回合的pipeline/batch状态只读查询：6红24绿闭合，44定向/296相关项、类型/完整构建/凭据扫描/独立复核通过。两真实Native工具环境各34调用，允许status而变更/类型/owner拒绝保持，5文件前后及stop后SHA一致、模型0请求/无子执行且私有根清理；夹具初始化问题单列不计业务验收。待本地main复验，见[F14aa](../../reviews/2026-12-04-catchup-f14aa-route-science-status.md)。其余完整来源矩阵及总goal active，无推送发布。

F14aa最终补记：4次提交以988a5dd1合本地main，树5acfa9cd与827d0bcd一致；main44项3.88s、类型/完整重建/凭据扫描通过。两实际Native环境68调用、status成功/变更及owner-type拒绝、SHA/0模型/无子执行/根清理再次成立。本片关闭，保留分支/外部证据；下一独立功能分支修子Agent名册失败恢复和后台移除项目后的资源作用域，保留导航选择/作者标签。Bot科研总览及全部来源矩阵/总goal仍active，不推送发布。

F14ab分支补子Agent名册加载恢复及后台移除项目后的资源作用域：RTL2红2绿/两真实桌面皆失败闭环，71相关项及完整UI253文件2427项无跳过通过，类型/完整构建/凭据扫描/独立复核通过；两新增桌面17.6s及完整名册4桌面22.7s通过。公开IPC严格自有workspace删除metadata，原文件保留、0新模型请求、截图/正常退出/根清理核对；导航和其他资源策略保留，既有项目移除通知边界明确。待本地main复验；见[F14ab](../../reviews/2026-12-04-catchup-f14ab-subagent-roster-context.md)。Bot科学总览/全部来源矩阵及总goal active，无推送发布。

F14ab最终补记：4次提交以a11e63e4合本地main，树e29aa9ae与70342289一致；main71项7.59s、类型/完整重建/凭据扫描和完整名册4真实桌面18.8s通过。源码指纹匹配，原文件保留、新两例0模型请求，4次正常退出及fixture/外层根清理核对。本片关闭，保留分支/外部证据；下一项Bot科学总览接入既有流程/复用/宿主验收状态，并用真正botId模板批次/增量复用验收。其余全来源矩阵和总goal active，无推送发布。

F14ac分支补Bot科研总览三卡：旧UI8红/5绿，实际Bot批次及派生复用后台正确但三卡缺失的桌面红例已闭合。相关67项、类型/完整构建/凭据扫描和独立复核通过；实际Bot/Pi/Python、999宿主拦截、同Bot配置A复用/B重跑、原文件/源team保持及280px明暗主题验收通过。待本地main复验；详见F14ac验收记录。F14z全部来源矩阵及总goal仍active，不推送发布。

F14ac最终补记：6次提交以0cbd446e合本地main，树7562976d与2be00d3b一致；main67项10.27s、类型/完整重建/凭据扫描及完整7真实桌面59.3s通过。源码指纹一致，实际同Bot A复用/B重跑、历史证明/原文件保持、7次正常退出及fixture/外层根清理核对。本片关闭，保留分支；继续F14z其余全部来源矩阵，总goal active，无推送发布。

F14ad分支补侧编辑时输入栏同行和窄宽标签：两真实桌面红例闭合，147相关项、29真实桌面、类型/完整构建/凭据扫描/独立复核通过；实际280px完整ARIA/菜单/草稿及原ACP多配置保护保留。旧480px拖动期望在main同样失败，按公开上限及真实网格动画修正，所有8组宽度/fit/菜单保留；待本地main复验。见F14ad记录；其余完整来源矩阵及总goal active，无推送发布。

F14ad最终补记：5次提交以e8f3823a合本地main，树20d52c0e与f0186cf7一致；main147项4.96s、类型/完整重建/凭据扫描及完整29真实桌面再次通过。源码指纹一致，三个窗口六控制同排、280px完整ARIA/菜单/草稿和原多配置保持，29次正常退出、fixture/外层根清理核对。本片关闭、分支保留；返回F14z全部来源矩阵，总goal active，无推送发布。

F14ae模型观测保护：UI3红/4绿及Bot2红/9绿闭合，实际旧IPC响应造成显示/HTTP路由不一致的两桌面反例已变绿；69相关项、10真实桌面（含Bot/默认偏好/重启）、类型/完整重建/凭据扫描通过，输入保持及11次正常退出/私有根清理核对。待main复验；F14af产物刷新及完整矩阵/总goal仍active。

F14ae最终补记：5次提交以08d1da1f合本地main，树f5cbc498与18ffdc62一致；main69项2.57s、类型/完整重建/凭据扫描、10真实桌面31.6s通过。5源码指纹一致，11次正常退出及私有根清理核对。本片关闭，分支保留；F14af产物刷新旧响应和完整来源矩阵/总goal继续active，无推送发布。

F14af产物刷新旧响应保护：六项UI旧5红1绿及两真实Electron业务红例闭合；八文件79项、完整八桌面30.90s、类型/完整重建/凭据扫描和独立复核通过。实际Pi写两个CSV、延迟原始IPC清单，旧列表及模拟旧失败不再覆盖新列表/面板错误；原文件保持、八次正常退出和私有根清理核对。全局历史提示保留既有行为；待本地main复验，见F14af记录。其余完整来源矩阵及总goal仍active，无推送发布。

F14af最终补记：五次分步提交以94afbcf6合本地main，树6644298d与9736265e一致；main79项3.33s、类型/完整重建/凭据扫描和完整八真实桌面25.69s通过。源码指纹、真实旧/新路径和文件保持一致，八次正常退出及私有根清理核对。本片关闭、分支保留；继续F14z全部来源/功能矩阵，总goal active，无推送发布。

F14ag案例历史恢复：实际ConversationView旧2红5绿和真实HTTP MCP追问0卡反例闭合；当前轮优先/未来排除/歧义不猜保留。66相关项、完整8桌面59.20s（含3次真实重开）、类型/完整重建/凭据扫描通过；11正常退出、真实来源仅一次检索/两ID及输入保持、私有根清理核对。独立复核无P0/P1/P2，待本地main复验，见F14ag记录。F14z原生滚轮失败及全部剩余来源矩阵/总goal仍active，无推送发布。

F14ag最终补记：五次提交以f8796650合本地main，树c1babaa5与fd81124d一致；main66项3.99s、类型/完整重建/凭据扫描及完整8真实桌面58.31s通过。2源码指纹一致，11正常退出（3真实重开）、检索一次/两ID与输入保持、所有私有根清理核对。本片关闭、分支保留；继续F14z原生滚轮命中与其余完整来源/功能矩阵，总goal active，无推送发布。

F14ah滚轮失败已定位为验收旧坐标：网格动画后旧落点命中外层turns/右坞按钮，真实当前gutter可正常上滚。同步动画与实时命中后原全部断言保留，15真实桌面34.29s、类型/重建/凭据扫描及独立复核通过；5生产指纹未变、全部正常退出和私有根清理核对。待本地main复验，见F14ah记录；非生产滚动库修复，其余完整矩阵/总goal仍active，无推送发布。

F14ah最终补记：三次提交以6f22d85e合本地main，树37a35798与513369f4一致；main类型/完整重建/凭据扫描和15真实桌面35.34s通过。5生产指纹与旧红例/诊断/分支绿例一致；两个宽度真实gutter滚轮、15正常退出和私有根清理核对。F14z滚轮待查关闭，未修改生产滚动实现；其余styles/views及完整来源矩阵/总goal仍active，无推送发布。

F14ai审阅预留checkbox修复：真实380/280坞旧宽328.5/228.5px、标签掉行反例闭合；两条局部CSS后三状态16x16并排。63相关项、4实际桌面25.36s（实际Pi准入/超额拒绝/未知用量/超时取消）、类型/完整重建/凭据扫描及独立复核通过；新增尺寸下限/垂直相交断言后新例再次7.72s通过。保存/真正重开limits一致、0新模型/输入保持、6正常退出/私有根清理核对，待本地main复验。其余完整矩阵/总goal仍active，无推送发布。

F14ai最终补记：五次提交以8c26fa43合本地main，树18c7e447与49b92aee一致；main63项4.19s、类型/完整重建/凭据扫描和最终完整4真实桌面24.92s通过。2生产指纹一致，6正常退出/私有根清理、三状态16x16及标签横纵相邻、保存/真正重开limits保持、0新模型/输入保持核对。本片关闭、分支保留；其余完整样式/来源矩阵与总goal仍active，无推送发布。

F14aj继承会话凭据：历史路由与默认服务的双向管理器/实际桌面反例已闭合；单次route解析同时用于凭据门与启动。46相关项、7实际桌面17.70s（两次真实重开）、类型/完整重建/凭据扫描及独立只读复核通过；9正常退出、源历史/输入保持与私有根清理核对。夹具前置错误另存不计业务红例，待本地main复验；见F14aj记录。完整来源/功能矩阵和总goal仍active，无推送发布。

F14aj最终补记：4次分步提交以40b6ed59合本地main，树ac62fd6f与8aa3430c一致；main46项1.30s、类型/完整重建/凭据扫描和完整7真实桌面18.74s通过。两个指纹一致，9正常退出（两真实重开）、源历史/输入保持、实际Groq继承/缺凭据启动前拒绝与全部私有根清理核对。本片关闭、分支保留；继续Bot复用历史恢复和完整来源矩阵，总goal active，无推送发布。

F14ak历史科研复用恢复：旧backend三终态3红及真实重启8→11回执/2额外推理反例闭合，恢复入口跳过reusedFrom。43相关项20.61s、完整3桌面38.47s、最终测试简化后新例12.96s、类型/完整构建/凭据扫描及两次独立只读复核通过；普通回执正向补回、0历史新回执/0额外请求、源/输入/产物保持与私有根清理核对。待本地main复验，见F14ak记录；其余完整来源矩阵/总goal active，无推送发布。

F14ak最终补记：5次分步提交以f2a2772d合本地main，树1e918b9d与91ccbdfe一致；main43项20.45s、类型/完整重建/凭据扫描和完整3真实桌面38.06s通过。生产指纹一致，4正常退出/一次真实重开、普通回执正向补回且历史新增0/额外推理0、来源行/源team/输入/产物SHA保持与私有根清理核对。本片关闭、分支保留；其余完整来源/功能矩阵与总goal active，无推送发布。

F14al实际日期合同补齐：撤回此前严格日期已在F01完成的判断。旧57/102日期失败及真实公开7非法创建/非法更新被接受、MCP说明缺失反例闭合；日期层与固定参考SHA一致，保留DST/调度保护。166相关项20.00s、11真实桌面43.62s、类型/完整构建/凭据扫描及独立复核通过；新两例0 Native请求、来源保持、11正常退出和私有根清理核对。待本地main复验，见F14al记录；完整来源/功能矩阵与总goal active，无推送发布。

F14al最终补记：4次分步提交以071b1a50合本地main，树e4a46102与5f7697de相同；main166项20.12s、类型/完整重建/凭据扫描和11真实桌面40.67s通过。4指纹及参考日期层/四组合同一致；公开7拒绝/替换拒绝不改revision、实际MCP说明及精确UTC、11正常退出/私有根清理、输入保持/新增两例0 Native请求核对。本片关闭、分支保留；此前严格日期已完成判断已撤回并由本片真实闭合，完整矩阵/总goal active，无推送发布。

F14am固定科研Bot补充：复用现有外部冻结门，旧运行/暂停2红及真实完成批次ok+持久化新增消息反例闭合；批准方案原有底层保护保持。51相关项4.93s、完整6桌面41.87s、类型/完整构建/凭据扫描及独立只读复核通过；冻结文件/输入/已验收产物保持，普通实际HTTP补充及轮次1→2/原任务不重派、6正常退出/私有根清理核对。待本地main复验；完整来源矩阵及总goal active，无推送发布。

F14am最终补记：4次分步提交以cb6986db合本地main，树68073056与b8ddf0d0相同；main51项4.36s、类型/完整重建/凭据扫描和6真实桌面41.02s通过，生产指纹一致。冻结拒绝/0消息/文件SHA保持，普通实际HTTP补充/轮次1→2/原task保持，6正常退出及私有根清理核对。批准方案已有底层拒绝不作旧缺陷。本片关闭、分支保留；继续Native完整消费者矩阵，总goal active，无推送发布。

F14an普通子任务宿主回执：旧3边界红例及真实accepted/blocked两父HTTP/Pi缺回执反例闭合，沿用既有送达链条件加入宿主完整JSON；legacy控制保持。40相关项3.05s、完整7桌面35.12s、类型/完整构建/凭据扫描及独立只读复核通过；7真实重开/14正常退出、精确child/message ID与host/outbox一致、输入/结果保持和私有根清理核对。待本地main复验；完整来源矩阵/总goal active，无推送发布。

F14an最终补记：4次分步提交以d07c22d0合本地main，树7a1ecc86与1d6e9526相同；main40项2.61s、类型/完整重建/凭据扫描和7真实桌面33.18s通过。生产指纹一致，父HTTP/Pi的宿主回执逐字段匹配实际host/outbox，7真正重开/14正常退出、单次消息/无重跑/输入与产物SHA保持及全部私有根清理核对。本片关闭、分支保留；继续历史用量恢复与完整Native消费者图，总goal active，无推送发布。


F14ao旧团队历史用量覆盖：旧Team/Bot epoch0缺legacy/partial的2 Native红例及2真实桌面红例闭合，恢复入口沿用已有markUsageHistoryLegacy，保留四字段/v2/预算/新成员与既有epoch。69相关项3.00s、类型/完整重建/凭据扫描、完整3桌面34.67s及独立只读复核通过；8正常退出/5真正重开，后续真实Team子进程17已观测tokens仍保留历史下界、0恢复额外请求/源文件输入保持及私有根清理核对。待本地main复验，见F14ao记录；完整来源矩阵和总goal active，无推送发布。


F14ao最终补记：4次分步提交以381368d3合本地main，合并树36bcd618与4e1f22f8一致；main69项3.83s、类型/完整重建/凭据扫描及完整3真实桌面34.66s通过。生产指纹相同，8正常退出/5真实重开，旧历史未知/新成员保持/预算持久一致，源team和输入哈希保持/0恢复额外请求及私有根清理核对。本片关闭，继续Native方案交易并发保护及完整来源矩阵，总goal active，无推送发布。


F14ap方案确认期间准入：Native自然await的旧6失败1通过及真实公开两红例闭合；旧文字并发制造版本2/额外推理/Pi消息使原批准conflict，旧配置提前关方案期。两条参考入口守卫恢复，保留停止/回退/模型提交。方案72项4.18s+停止1项1.85s、类型/完整构建/凭据扫描及完整4桌面27.26s通过，8正常退出/4真实重开、释放后实际请求/配置照常、输入/方案指纹/Pi保持及私有根清理；独立只读复核无actionable。待本地main复验，详见F14ap记录；完整来源矩阵/总goal active，无推送发布。


F14ap最终补记：4次分步提交以672bfe11合本地main，树a03af29d与e3a0b317一致；main73项3.94s、类型/完整重建/凭据扫描及完整4桌面26.00s通过。8正常退出/4真正重开，公开并发拒绝/0额外请求/Pi保持、释放后真实批准/配置/消息成功，输入/方案指纹/重开持久化和全部私有根清理核对；既有DAG与中断恢复不重放保持。本片关闭，完整Native消费者及来源矩阵与总goal仍active，无推送发布。


F14aq团队产物来源刷新：App活动Team更新沿用loadArtifacts围栏补刷新。旧UI3失败1通过及真实14.81s红例闭合方向：DAG完成并真正重开后，public新Team无taskArtifacts而UI仍显示旧验收区域1。初始文件本已可见，不将计数诊断冒称丢文件。相关38项3.89s、类型/完整构建/凭据扫描与完整3桌面16.09s通过，4正常退出/1真实重开；新Team区域0、公共同步、源输入/输出/旧receipt完整字段保持及私有根清理，截图人工确认，独立复核无待改项。待本地main复验，见F14aq记录；完整App/来源矩阵和总goal active，无推送发布。


F14aq最终补记：4次分步提交以462c0229合本地main，合并树44a63d6b与99b2802f一致；main38项3.89s、类型/完整重建/凭据扫描及完整3桌面15.63s通过。4正常退出/1真正重开，2源码指纹一致；真实新Team的public零任务验收来源与UI区域0同步，输入/CSV SHA和旧receipt每字段保持、重开0新增请求和原乱序围栏回归保持，私有根清理核对。本片关闭；完整App/来源/资源/最终验收矩阵及总goal继续active，无推送发布。


F14ar手动向导目录：已有凭据冷启动手动重开时旧UI服务商为空，App两红例与真实41个公共服务商对UI[]红例复现；effect改为设置或向导可见。相关65项7.07s、类型/完整构建/凭据扫描及完整16桌面63.50s通过；25正常退出/9真实重开，目录/模型逐项一致、私有配置与凭据SHA/引导标记保持及新用例0推理请求。独立审查唯一测试核验时序意见已修正并复核，待本地main复验；完整来源矩阵和总goal active，无推送发布。


F14ar最终补记：4次提交以80c69c2d合本地main，树0545f15f与807eac83一致；main65项7.73s、类型/完整重建/凭据扫描及16真实桌面64.61s通过。25正常退出/9真实重开，2生产源码指纹一致，手动向导目录41服务商/3模型与宿主一致、私有配置/凭据SHA/引导标记保持及新用例0推理请求、私有根清理核对。此片关闭，继续App预览/文件路径/协作等消费者及完整来源矩阵，总goal active，无推送发布。


F14at预览标题布局：F14as扩展验收发现的旧main同样5.5px中心偏差，独立基线与新实机诊断证实11px内部滚动条所致；两个标题内部轨道隐藏，全文/overflow/原生键盘不变。5真实桌面18.7s、类型/完整构建/凭据扫描通过，中心差0、横向键盘滚动及Enter展开/还原/关闭返回、5正常退出及私有根清理，独立审查无阻断；极窄标签部分裁切边界已记。待本地main复验后恢复F14as原8项验收，总goal active，无推送发布。


F14at最终补记：4次提交以9d4f0723合main，树175aef96与6baa7cd0一致；main类型/完整构建/凭据扫描及5真实桌面17.26s通过，5正常退出，两个生产指纹一致、中心差0和键盘激活/收起返回保持及私有根全清。本片关闭，恢复F14as迟到错误原8项验收；总goal active，无推送发布。


F14as预览迟到错误：实际App旧2失败2对照通过、真实宿主原失败信封延迟后新预览仍提示旧错误1的红例闭合，catch沿用同一递增票。先独立关闭旧main也失败的F14at标题布局，再保留完整原8项复验；相关63项7.27s、类型/完整构建/凭据扫描及8真实桌面31.09s通过，10正常退出/2真实重开，旧提示0/当前1、输入及两文件SHA保持、重开0新增推理及私有根全清，独立审查及复核无待改项。待本地main复验，完整来源矩阵/总goal active，无推送发布。


F14as最终补记：4功能提交另集成F14at基线，以64150f11合main，树bf3b6149与d7021670一致；main63项7.38s、类型/完整重建/凭据扫描及完整8真实桌面32.11s通过，10正常退出/2真实重开、3生产指纹一致，旧错误0/当前1、真实预览及输入/两文件SHA保持、重开0新增推理和全部私有根清理。原标题几何/收起/产物乱序门保留。本片关闭，继续绝对路径删除与协作等完整来源矩阵，总goal active，无推送发布。


F14au删除预览：合法恢复绝对selected与删除项目相对参数错位，旧App2失败5对照通过、真实UI/宿主守卫/实际私有移动4例2失败2通过复现。两回调按参考归一化和补根依赖，相关49项7.28s、类型/完整构建/凭据扫描与完整10桌面43.61s通过，16正常退出/6真实重开，绝对/后代预览清空、out2/失败保留、内容SHA/输入保持、0推理及私有根全清。仅OS废纸篓出口适配于私有rename，不称系统废纸篓验收；独立审查无待改项，待本地main复验。完整来源矩阵/总goal active，无推送发布。


F14au最终补记：4次提交以03645c5a合本地main，树96e661a2与698143c0一致；main49项7.34s、类型/完整构建/凭据扫描及10真实桌面42.81s通过，16正常退出/6真实重开，3生产指纹一致，绝对选择/后代清理、相邻/失败保持、私有内容SHA及重启输入保持/0推理与私有根全清。宿主守卫/磁盘移动真实，OS出口仅私有适配；此片关闭，继续协作返回与完整来源矩阵，总goal active，无推送发布。


F14av普通子agent重入：旧App2失败1专用返回阳性、实际Native/Pi普通/展开两红例清单0而返回旧协作台/模态。普通回调补参考clear，专用onView不改；51项3.96s、类型/完整构建/凭据扫描与9真实桌面66.00s通过，13正常退出/4真实重开，普通返回清单、专用视图恢复、输入/执行身份/重启0新增执行和私有根全清。默认空草稿建议完整保留，原始4→5→6请求中辅助1/2独立分列，不称0全部推理；独立静态复核无问题，待本地main复验。完整来源矩阵/总goal active，无推送发布。


F14av最终补记：4次提交以36a6fe02合本地main，树64e80523与27bb1b3f一致；main51项3.99s、类型/完整重建/凭据扫描及9真实桌面67.10s通过，13正常退出/4真实重开，3生产指纹一致。普通返回清单/专用视图恢复、输入SHA/执行身份/恢复0新增执行保持，原始4→5→6中自动建议1/2逐条独立核对，完整原组及私有根清理通过。本片关闭，继续完整App及来源矩阵，总goal active，无推送发布。


F14aw编辑器展开比例：旧App和真实Electron各1红1较宽偏好阳性，1080受限336px被错误永久存成0.311111，1920仅597px。展开改用参考resetWorkbenchDock保存1/3；75相关UI、最终类型/完整构建/凭据扫描及6真实桌面25.27s通过，8正常退出/2真重启，默认640px/较宽960px、脚本SHA保持/新两例0推理/私有根清理。初次无效mock和测试类型选项已单列修正，独立只读审查无待改项；待本地main复验，完整来源矩阵/总goal active，无推送发布。


F14aw最终补记：4次分步提交以ff6f71fe合本地main，树49a29c9a一致；main75项5.74s、类型/完整构建/凭据扫描及6真实桌面23.38s通过，8正常退出/2真重启、默认640px/较宽960px、脚本SHA/0推理和私有根全清。App/UI指纹一致；Electron原始SHA不同，仅956处共享node_modules相对路径前缀，精确归一后字节一致并单列保留，不称3原始指纹一致。独立审查无问题，本片关闭，继续完整来源矩阵，总goal active，无推送发布。


F14ax前台子任务宿主回执：render补参考receipt优先分支，旧真实工具5红1普通对照、实际Electron前台写/只读/缺输入3红13.39s闭合。93相关测试2.73s、最终类型/完整构建/凭据扫描及完整10桌面50.27s通过，20正常退出/10真重启，HTTP父tool/Pi工具历史/宿主receipt逐字段一致、输入产物SHA与历史保持。旧后台raw0门在独立旧main同样6→7，精确无工具下一句建议已保留原始JSON并限至多1，其余执行5→5；不称0全部请求。新前台3例重启0请求、私有根全清，独立只读复核无问题；待本地main复验。其他执行链候选及完整来源矩阵/总goal active，无推送发布。


F14ax最终补记：4次提交以ab94c3b5合main，树ea1836c1与b6b73e5e一致；main93项2.65s、类型/完整重建/凭据扫描及10真实桌面50.05s通过，20正常退出/10真重启，新前台三例HTTP/Pi/宿主receipt一致、历史唯一/输入产物SHA/0新增请求保持。后台两例执行5→5、raw6→7、精确无工具辅助1，独立源码system重算及私有根清理。四执行源码/UI入口相同，原始bundle仅956依赖路径前缀差异并精确归一证明。本片关闭，继续其他执行链与完整矩阵，总goal active，无推送发布。


F14ay历史验收状态：store.update补本次receipt状态、RunHistory恢复三状态显示及3英文词条。Node/UI旧9失败2不倒推对照通过，真实桌面两有效红12.22s（live字段有但UI0、真实旧meta迁移字段缺/UI0）；首次隐藏详情夹具失败单列。85项3.34s、类型/完整构建/凭据扫描及9真实桌面49.42s通过，20正常退出/11真重启，新两例live/恢复UI1、API状态准确、原索引backup/meta/输入产物SHA/legacyHistory保持，两次重启历史不重复，执行4→4/raw5→6/辅助1独立复算及私有根全清。独立只读复核无问题，待main复验；其余来源/功能矩阵和总goal active，无推送发布。


F14ay最终补记：4次提交以7c4b221b合main，树a0181c9f与482f41f4一致；main85项3.39s、类型/完整重建/凭据扫描及9真实桌面50.58s通过，20正常退出/11真重启。新两例live/恢复UI1、API状态、原索引backup/meta/输入产物SHA和legacyHistory保持；两次重启历史不重复，执行4→4/raw5→6/辅助1及私有根全清。三源/UI入口预录指纹一致，bundle仅956依赖前缀差异精确归一。此片关闭，其他执行链候选与完整矩阵/总goal active，无推送发布。


F14az开始元数据冻结设置：原始适配器started漏previous.settings，无索引旧meta/非法对象按allow-all放宽，冲突拒绝仍丢meta设置；Native常规启动已由扫描保护，单独标明边界。旧Node3红2对照、真实构建Pi3红2对照4.43s（受限文件实际被写出）闭合；一行复制完整设置对齐参考。90项2.93s、类型/完整构建/凭据扫描、新Pi5项3.77s/5真实子进程及7桌面生产控制40.38s通过，16正常退出/9真重启，冻结/续问无写、fresh能写、冲突/非法0启动，输入/设置版本/旧索引与历史保持/私有根全清。迁移执行4→4/raw5→6/辅助1分列，独立只读审查无问题；待main复验，总goal active，无推送发布。


F14az最终补记：4次提交以2b3e1092合main，树c335198e与77210eef一致；main90项2.84s、类型/完整重建/凭据扫描、新Pi5项3.78s/5实际子进程及7桌面控制38.80s通过，16正常退出/9真重启。冻结/续问无write/无产物，冲突/无效对象0启动，fresh能写，完整设置/版本/输入SHA保持；Native迁移历史/原索引backup/meta/文件保持，执行4→4/raw5→6/辅助1和私有根清理。源/UI入口一致，主/子bundle仅956/379依赖前缀差异，精确归一相同。本片关闭，原始适配器用量与工具说明等完整矩阵继续，goal active，无推送发布。


F14ba原始子任务历史用量：真实Pi先生成会话再建空索引，raw续问/direct executor/同call重试旧3失败，tracked/fresh2对照通过；Native启动扫描原本已保护，明确分开。按参考补prepare/显式resume两处历史覆盖标记及会话文件导入，保留旧token未知和新轮实际数值/预算。109相关3.33s、类型/完整构建/凭据扫描、新真实Pi5项5.64s/9子进程与7桌面生产控制41.51s通过，16正常退出/9真重启。三恢复只计新轮12/8/20tokens/1run，tracked24/16/40/2，fresh不误标；会话/输入SHA与编排state只读恢复保持、私有根全清。桌面迁移执行4→4/raw5→6/辅助1独立复算、历史与原文件保持；独立只读审查无问题。待main复验，完整来源/功能矩阵与goal active，无推送发布。


F14ba最终补记：4次提交以00324e10合main，树79d1a225与2b533c20一致；main109项3.09s、类型/完整重建/凭据扫描、新Pi5项6.26s/9真实子进程及7桌面41.59s通过，16正常退出/9真重启。三旧路径正确标历史但仅计新轮，tracked/fresh不误标，真实会话与输入/持久化读盘SHA保持；迁移原索引backup/meta/文件/历史保持，执行4→4/raw5→6/辅助1独立复算，私有根全清。源/UI入口一致，主/子bundle仅956/379依赖前缀差异，精确归一相同。本片关闭，工具说明与完整矩阵继续，goal active，无推送发布。


F14bb模型可见子任务说明：补固定参考contract宿主验收/默认只读/chain阻塞句，handoff完整来源选择/历史引用边界，保留“续问复用原快照”。实际Electron→Native→Pi→HTTP旧1红3.85s（10说明条款缺失，schema/来源工具/名册/复用控制通过），不是10项能力缺失。71相关3.77s、类型/完整构建/凭据扫描与7桌面45.16s通过，12正常父退出/5真重启；11条实际API说明全有，指定正文/路线/历史版本v2胶囊、只读真实Pi与五契约工具/文件/宿主receipt/重启结果保持，私有根全清。不宣称外部模型遵从或0重启推理。独立只读审查无问题，待main复验，完整矩阵与goal active，无推送发布。


F14bb最终补记：4次提交以27a28d42合main，树7fdd3409与fbf97074一致；main71项2.91s、类型/完整重建/凭据扫描及7真实桌面34.37s通过，12正常父退出/5真重启。实际API说明11条/原schema/来源工具/名册、选定正文/路线/历史版本只读交接、五契约工具/文件/receipt及重启结果保持，私有根全清。不声称外部模型遵从或0全部重启请求。tool/Native源/UI入口一致，主/子bundle仅956/379依赖前缀差异精确归一相同。本片关闭，剩余执行链消费者/完整矩阵继续，goal active，无推送发布。


F14bc终端英文搜索/导出：14唯一词条/15单引号调用被旧双引号扫描漏掉；补14EN并让扫描识别静态单双引号与安全转义，原3180词条保持，运行源码仅词典变化。组件/扫描旧3红12对照，真实Electron/PTY/Native/CLI旧两业务红8.24s（功能已完成但chrome中文）闭合。15相关UI1.94s、类型/完整构建/凭据扫描及5真实桌面19.18s通过，5正常父退出/无App重启声明；英文Normal0API/草稿不执行，实际绑定Agent导出1用户轮次、含用户正文/末尾回复不含草稿、物理路径自有，原中文控制保持。初始Home/样例语法/RTL类型夹具错误单列；原Normal Ctrl+R失败在旧main复现，显式私有Emacs profile后原断言旧main和整组均通过，不改产品键路由或降低测试。父看红绿图、独立只读复核无问题，待main复验；完整矩阵/goal active，无推送发布。


F14bc最终补记：7次提交以539c91c9合main，树1d1b26e7与f9ec5800一致；main15项2.51s、类型/完整重建/凭据扫描及5真实桌面19.38s通过，5正常父退出、无App重启声明。Normal0API/未执行草稿，实际绑定Agent1用户轮次/1模型请求/导出正文完整且无草稿、物理路径自有，中文三控制和原Ctrl+R期望保持，私有根全清。EN/两组件/UI入口及387UI资产字节一致，主/子bundle仅956/379依赖前缀差异精确归一相同。本片关闭，其他完整来源/功能/英文消费者矩阵和goal继续active，无推送发布。


2026-12-05固定参考审计补记：英文词典剩余48/120/8差异逐项追到消费者，70UI/39Node与私有真实宿主错误探针通过；包内链接错误为双方共同的原始诊断参数边界，不称全英文。编辑器当前7段与F09 main402df928全文相同，151UI通过，撤销/语言/精确多行输入保护保留；advisor/local-tools完整差异仅身份/按钮区别。无产品或测试源码变化，审计证据见F14z矩阵。DAWN工作区已推进4提交，当前基线仍f8f0caab，刷新脚本改读固定Git对象且898行SHA逐行保持，未改变参考checkout；新增提交另记后续增量。审计检查点已合本地main `4348460a`，main264项/类型/凭据扫描及私有宿主探针通过；产品/构建/资源树保持、未重跑构建或Electron。完整来源/功能/资源/打包公开入口矩阵与goal继续active，无推送发布。


2026-12-05来源消费者继续：内核/文件视图/外部终端15源51段与F14b/c/n/s验收源码相同，当前33文件380项通过；另19份注释/格式差异完整重读，解析字面模块引用并保留类型/任意动态/运行边界，非bundle/write:false无新构建验收声明。无产品或测试源码变化，当前58份明确消费者/103仅完整差异阅读/149待补证据。完整来源/功能/资源/打包公开入口及新增参考后续增量仍active，继续逐项开发真实缺口，不推送发布。


本轮34来源检查点已合main `396562a1`，独立只读复核无待改项，类型/凭据扫描通过；三份文档外所有文件与380项受测树相同，未重复测建或新增实机声明。继续checkpoint/delivery当前消费者、其余UI/资源/打包公开入口与参考新增增量，总goal active。


F14bd交付副本非阻塞：审计确认原同fd内容校验在副本被替换为FIFO时阻塞，实际Node旧1红1对照5.45s；唯一生产改动给该copy open加NONBLOCK，保留SHA/大小/链接/partial报告与其他打开路径。115相关Node/UI、类型/完整构建/凭据扫描通过，实际Electron6不同交付场景23.94s及警告可见补强同例4.22s通过，7正常父退出/不称App重启，真实flags260/FIFO/无救援、输入SHA及私有根清理闭合。源连续性和夹具错误分开记录，待独立复核/main复验；完整矩阵/goal active，无推送发布。见F14bd验收。


F14bd最终补记：5次提交以aa46d3ea合main，树a22c1e70同分支46589faa；main115相关5.10s、类型/完整构建/凭据扫描及6真实桌面22.98s通过，6正常父退出/不称App重启，FIFOflags260/无救援/partial与可见原因、输入SHA和私有根清理保持。全UI587文件字节同；主/子bundle仅956/379依赖前缀差异精确归一相同。独立只读复核无问题，工作树已归档且路径不存在，分支保留。本片关闭，继续checkpoint/delivery当前消费者及其余完整来源/功能/资源/打包公开入口和新增参考增量，goal active，无推送发布。


F14ck两个真实ZIP更新：新增公开隔离入口及自动重启观察器，两个独立源码导出分别完整构建0.0.90/0.0.91，142.98秒。分支54项/11files、类型/凭据扫描/完整build及真实公开正向112.30秒、错包拒绝82.22秒、旧F14cj入口40.26秒通过；1人工启动/1自动重启，新PID/版本/UI、备份inode、加密凭据/生产交接消费、引导/config/task IDs保持。实际SIGKILL负向从误判正常修至明确拒绝；错误与清理错分别保留。独立只读复核无阻断，待本地main复验/资源归档；25待证据及付费API/系统ACL/平台/原MCP未知原因边界保持，goal active，无推送发布。见F14ck验收。

F14cn当前首次安装演练：公开隔离参数先于.env，完整四步UI/10秒输入保持/加密凭据/实际模型授权、Python宿主stdout42与解释器及实例/revision、PTY精确文件和设置回显；默认真实key模式保留但未执行。旧入口和共享hook/options红灯闭合，动态建议/Polish/终端入口按当前界面修正；runId可选假设纠正、长socket经同一Electron Node24正负控制后缩短自有临时根，生产终端不改。74Node+11UI/类型/凭据扫描/构建37.09秒、完整fresh45.39秒及既有handoff兼容36.19秒通过；1/3正常关闭和自有根清理，输入包627dist完整保持，独立只读复核无阻断。待main同组复验和资源归档，17来源待证据/原两边界及整体goal继续active，无推送发布。

F14cn最终补记：4次功能分支提交以90370dec合本地main，同组74Node+11UI/类型/凭据扫描/构建36.87秒、完整fresh62.84秒与handoff兼容35.43秒通过；1/3正常关闭、实际Python/PTY/设置、全部自有根清理，770包输入/627dist/签名/共享Electron和main受保护额外bundle+inode保持。628构建文件仅主/子956/379依赖前缀差异精确归一同。完整候选独立复核、900其他来源/旧接受/边界保持且17→17；自有包已清、审计恢复、托管归档类型/路径/Git及保留分支实证后才关闭计划。本片完成，其他公开门/资源/固定参考外新增增量和整体goal继续active，无推送发布。

F14co旧凭据重填演练发现真实幽灵任务：坏凭据createTask虽被拒绝，session已落库，重启迁成第二task。原自有包41.79秒实机红、真实SQLite plain/fork迁移/工作区写入4红4控制；凭据门按原fork实际route前移到UUID/bootstrap/insert之前，真实启动失败诊断保留。166Node/11UI/类型/凭据扫描/构建36.59秒及另行Git导出修复包公开update37.95秒/fresh65.34秒/handoff44.28秒通过，2/1/3正常关闭和根/输入保持；旧/新helper字节完全同、770运行源码仅manager不同，原唯一任务断言不变。独立只读复核无阻断，待main同组/来源两行更新与两包资源归档；17来源/原两边界及goal继续active，无推送发布。

F14co最终补记：六次功能分支提交以9dd8dd9c合本地main；166Node+11UI/类型/凭据扫描/构建37.38秒，公开update49.02秒/fresh62.76秒/handoff44.59秒通过。坏凭据拒绝后不落session/不bootstrap，原fork实际route/真实启动失败诊断保持，重启唯一原task及两消息、加密/SSH/哨兵保持，2/1/3正常退出和自有根清理；各770包输入/627dist/签名与共享Electron/main额外bundle+inode保持。899其他来源/旧接受/两边界保留、17→17独立复核后登记；两自有包已清，审计恢复，managed归档类型/路径/Git/保留分支实证后才关闭计划。其他公开入口/资源/参考新增增量与整体goal active，无推送发布。


F14cp统一回复模型与过程：参考本地758a09f0..950bab6b，固定f8基线不变；模型快照/历史/思考片段实序、对话与两终端共用折叠，本地图标/有界OSC及长记录身份。保留时长、草稿、单错误默认展开；审查修复原文展开状态和续接模型重复provider。分支556Node/2545全UI/45桌面通过后，追加主动中断不计失败的纯分组和真实sleep停止红灯；一行语义修正后38UI/5桌面/类型安全构建通过。待main最终556/2546/46复验、20来源更新与托管树归档；17来源与两原边界、总goal继续active，无推送发布。


F14cp main最终复验：90441e99实际输入556Node/2546全UI/46Electron全绿，50正常关闭/4真重启，2018源码两树同、631dist中629raw同及主/子956/379依赖前缀精确归一同。停止计数语义修正已全组重验；独立只读核对20固定行更新/881不变与30池外，保留原evidence/嵌套接受/10外部历史/两边界/两已解决候选，17→17后登记。固定f8锚点不动，本地参考增量单独接受；selection留下一独立功能。待audit附着恢复与managed归档实证后才关闭资源项；整体goal继续active，无推送发布。


F14cp最终关闭：特性分支六次提交、main实际90441e99已全组接受，audit恢复后观察managed archived_worktree、特性路径/Git条目消失且分支83d64abc保留，才关闭资源计划。631构建/2018源码/50正常退出及私有根、受保护额外bundle保持均有外部证据。源池仅20行更新/881不变、17待证据与旧两边界保持；下一独立分支补selection引用，整体goal active，无推送发布。


F14cq划选引用：参考本地103e615e..8b00460f，固定f8锚点不变；对话/思考/工具与两终端双按钮，卡片来源、手动发送、连接级待发与Normal不写PTY。审查修复侧会话创建归属和跨项目非首终端目标，五项红绿回归；旧团队详情/窄栏高度断言在同旧main复现后按当前规则保留原控制并加强按钮边界。分支552Node/2586全UI/类型安全构建及60真实Electron244.38秒全通过，64正常关闭/4真重开，2038输入/631构建保持及自有根全清，独立只读复核无阻断。待main最终同组复验、16固定来源与池外登记及managed归档；17待证据/原两边界与整体goal继续active，无推送发布。


F14cq main最终复验：1fb06f36实际输入552Node/2586全UI/60Electron全部通过，64正常关闭/4真重开，2038源码同、631构建629raw同及主956/子379依赖前缀精确归一同。独立只读核对固定16更新/885不变、新33池外、旧11外部历史/嵌套证据/两原边界/三已解决候选及17→17后登记selection已解决；固定f8锚点保持。托管资源待audit附着恢复和实际归档后才关闭，整体追平goal继续active，无推送发布。


F14cq最终关闭：特性分支六次分步提交，main实际1fb06f36已通过完整552Node/2586全UI/60Electron；接受补记444f6571后恢复audit并观察managed archived_worktree、特性路径/Git条目消失和分支保留，才关闭资源计划。2038源码/631构建/64正常退出与4重开、自有根及受保护额外bundle保持均有证据。16固定行更新/885不变、33池外、17待证据及两原边界保留，整体goal继续active，无推送发布。


F14cr当前公开消费者核对：七份来源完整逐字符/JSON差异已读，143项/22文件、类型扫描及自有源码导出原npm smoke正向/无key拒绝和真实科研fixtureCLI通过；48阶段缓存写入格与JSON逐项一致、五配对/缺单位两组不执行。历史spike只验清单锁/静态关系/自有postinstall，不称运行或spawnteract等价；708静态输入无spike，既有direct-eval警告保持。NUL盘点2086含旧2038外48中文路径，3618输入与主631构建保持，执行根已清。独立只读审查七行拟17→10及894其他/901摘要/12外部历史/四resolved/两原边界无阻断；接着main143及类型扫描，尚未登记canonical，goal active，无推送发布。


F14cr最终接续：main/ad87b8a8同143项/22文件71.94秒、类型扫描8.13秒通过；源码/测试/依赖零改动，2086输入（含48中文路径）、main631/audit629构建及主受保护bundle SHA/inode保持。独立最终只读复核无阻断后，canonical原字节备份并原子接续七行当前消费者，17→10；894其他行、901摘要、旧嵌套证据/12组outside/四resolved/两原边界保持。仅既有audit活动，无新功能树/包，全部自有执行根清理；最后仅文档接续，不新增实机/构建/付费API或跨平台声称。其余发布/包/约定文档与四公开演练入口来源继续核对，整体goal active，无推送发布。


F14cs Windows checkout前置长路径：剩余release来源审阅发现本仓缺固定参考已有core.longpaths步骤，独立codex/windows-checkout-longpaths恢复四行。旧工作流2语义红/15控制，新17项和类型/扫描通过；从实际YAML提取命令，在自有Git配置完成393字符路径的9条真实提交/fetch/checkout命令，内容/原配置保持、根清理。仅macOS实测，不称当前标准runner已有故障或Windows原生验证；原workflow其余字节和保护保持，独立只读审查无阻断。待main同组、单行摘要接续和managed归档；整份release来源仍pending10，两原边界和整体goal active，无推送发布。


F14cs main最终验收：9f44497d实际输入17项/4文件1.44秒、类型扫描7.56秒及9命令真实Git探针0.289秒全通过；393字符路径、内容/配置保持与根清理，2090输入/631主构建/受保护bundle保持，feature无dist。独立最终只读复核后，仅workflow来源更新摘要与局部接受，900其他行/旧证据/12outside/四resolved/两边界保持，新测试池外单列；整份release来源仍pending10。接着恢复audit和managed归档实证，整体goal active，无推送发布。


F14cs最终关闭：五次特性分支提交，经main实际9f44497d同组17项/类型扫描/9命令Git探针接受；恢复audit后观察managed archived_worktree、原路径/Git条目消失且8dfffcf2分支保留，才关闭资源计划。2090输入/631主构建和受保护bundle保持，自有根全清，无新feature dist/包。workflow仅四行Windows条件前置配置，darwin实测不当作Windows原生验收，整体release来源仍pending10；其余来源/两原边界及goal继续active，无推送发布。


F14ct发布/包/说明完整来源核对：六份原文和包27/锁66 JSON差异、76直接依赖/lock/installed、53本地目标/5变更约定入口和发布实际谓词已核对。审计23项/6文件、类型扫描、31真实scanner临时Git canary、两root/spike假helper及复制模块兼容/幂等通过；8公开命令记录覆盖离线dry-run914、元数据正确/错tag/错repo和四种CLI帮助，包装修正和原始失败另存。无源/测试/依赖更改，无App/正式tag/网络推送/发布；私有canary有own tag和本机bare receiver测试push，根已清。独立只读初审六行拟10→4及895其他/901摘要/旧13outside/四resolved/两边界无阻断；main将同组及全8fresh复验，canonical仍未接续，goal active。


F14ct最终关闭：main实际bb01c6df的23项/6文件1.77秒、类型扫描7.26秒及全8条fresh公开命令11.176秒通过，914离线dry-run只称计划，错误tag/repo预期拒绝及四帮助别名有实际退出记录。独立最终只读复核后，canonical原字节备份并原子接续六行，10→4；其余895行/901摘要、旧嵌套/13outside/四resolved/两边界和英文local-only保持。3625导出输入/2090运行输入、main631/audit629构建与受保护bundle SHA/inode不变；只原audit附着、自有根全清已实证，无新功能树/包。三次文档提交本地接续，不新增安装/Actions/跨平台或产品build/Electron声明；自有canary的tag/本机bare测试push与源项目网络推送/发布区分，后者未执行。剩余四rehearse来源及完整矩阵/参考增量、整体goal继续active。


F14cv真实ZIP演练预算：F14cu原公开60秒失败保留，诊断162297ms才ready后实际换包/自动重启通过，仅证实参考180秒预算丢失，不称生产性能根因。独立codex/real-update-ready-budget给真实调用显式180000、保留fake默认60000；2红2控制→4绿，分支191Node/11UI/类型扫描及原公开正向303.12秒/错包拒绝252.88秒/handoff37.74秒通过。6正常退出/1自动重启、2091输入/两包776运行输入与627dist/ZIP/签名保持及运行根清理核对；main同组/三公开复验与资源归档待做，四来源证据仍4pending，整体goal active，无推送发布。


F14cv main最终接受：7878994e的191Node/11UI/类型扫描35.00秒，原公开换包258.96秒/错包267.52秒/handoff38.53秒全部通过，6正常关闭/1自动重启；2091源测试/两包776运行输入与627dist/ZIP/签名、主631/审计629构建及额外bundle保持，独立最终只读复核无阻断。canonical原字节备份后仅新增三个包外路径组，901行及旧13组/四resolved/两边界不变、4pending保持。自有两包/导出已清理，待恢复audit和feature托管归档实证后关闭资源；原60秒失败和162297ms导出诊断保留，不称性能修复。整体goal active，无推送发布。


F14cv最终关闭：四次功能分支提交，main实际7878994e已同组191Node/11UI/类型扫描及三个原公开入口复验；自有两包/运行根清理后恢复audit，实际观察feature archived_worktree、路径/Git条目消失和de9727e3分支保留后才关闭资源项。2091输入/main631/audit629构建及受保护额外bundle保持，原60秒失败和导出诊断仍分别留证。固定901行/原13outside/四resolved/两边界保持，仅增加三个包外接受路径组，四来源当前消费者仍4pending；继续F14cu完整登记与整体矩阵，goal active，无推送发布。


F14cu最终接续：四份完整来源与当前helper映射、旧fresh/update cec2c8a6运行及26/25依赖/可达代码静态连续性、F14cv main7878994e三公开真实运行分别留证，未冒称新执行。独立只读复核后备份原canonical并登记四行，4→0；其余897行/901摘要及全部旧接受/14outside/四resolved/两原边界保持。2091输入、main631/audit629构建/受保护bundle及原失败保持，上一feature归档/两包与运行根清理、仅audit活动和两树清洁已观察。本次仅文档接续，无产品/测试/依赖修改。来源队列完成不等于全部功能验收，F14与整体goal继续active，转原差距要求和当前完整验证门审计，无推送发布。


F14cx测试契约回补：完整Node初轮5830通过/1失败/22跳过，唯一旧run-dir期望漏provider/model；独立分支定向12绿1红后仅按fixture与DAWN0d23精确行补两字段，保留toEqual全部其他字节，产品不改。分支48Node/12UI、类型/凭据扫描13.31秒通过；main24e249e6同组12.99秒全绿，0失败/跳过。独立只读代码/main/单池外路径候选复核无阻断，901行/旧14组/四resolved/两边界及source0保持；旧完整CI失败留证、完整门仍待重跑，托管资源归档待实证，goal active，无推送发布。


F14cx最终关闭：三次功能分支提交，main24e249e6定向48Node/12UI及类型/凭据扫描均通过；源测试只改旧期望单行，产品不变。恢复audit后实际观察feature archived_worktree、路径/Git条目消失及792ad9c3分支保留，两检查根删除、main631及额外bundle身份保持后才关闭资源。仅单个池外测试接受，901来源/旧14组/四resolved/两边界及队列0保持。整体完整CI原1红不覆盖，继续F14cw重跑及R01/R04直接补证，goal active，无推送发布。

F14cy最终关闭：当前完整CI在9820f85b取得5831Node通过/22条件跳过、2586UI通过；R01真实调度+SQLite三定义受控执行器峰值2通过，整体门推进中。默认Electron收集暴露两测试顶层强制证据目录，独立分支复现后只改截图helper默认逐用例输出，原产品/操作/断言保持。分支与main1a6ced29各无变量8项及显式目录8项首次通过、各16截图/8正常退出，类型/凭据/完整隔离构建和1106普通/6内核/3性能逐ID选集通过；1106仅收集不称实跑通过。两轮独立只读核对后仅登记两个池外E2E路径，901/旧15组/四resolved/两边界/队列0与旧公开接受头保持。四次功能提交已本地合main，恢复audit后观察托管归档、path/Git消失/3fe37cfa分支保留及九根清理/main631保护才关闭资源。完整NodeUI依旧绑定原实际982运行并单列输入连续性，首页/内核/全量桌面/视觉/性能和整体goal仍active，无推送发布。


### F14cz：窗口缩放保持文件阅读状态

独立codex/file-reading-resize-state分支完成有效旧产品红灯与最小owner-key修复；原长脚本完整路径断言同步为自有canonical路径。分支15桌面/最终记录3桌面/2586全UI通过，main实际65430cb1同头audit构建及15桌面复验通过，16正常退出；已独立只读审查。原32失败中本项覆盖2项，另30及完整普通/视觉最终门继续待办，原1071/32/3统计不改。来源候选已原子发布，托管归档已观察附件、路径及Git条目关闭，原分支保留7次提交；不构建main、不使用正式App数据、不推送发布。详见2026-12-06-file-reading-resize-state计划和对应F14cz报告。


### F14da：统一回复界面的原有功能验收

独立codex/unified-response-regression-contracts分支，仅修订三份原E2E的过程展开、既定层级缩进与22px模型标识，原Bot执行/文件/成员导航和字号/重载断言均保留。旧9项6通过/3失败，修改后13桌面和2586全UI通过；main实际e6eba149同头audit构建及13桌面复验通过，13正常退出。独立审查通过，来源已原子登记，托管归档已观察附件/路径/Git关闭，分支4次提交保留。累计定向覆盖原32失败中的5项，另27及最终普通/视觉整轮继续待办；保留1071/32/3实际历史与科研未核验边界，不推送发布。

### F14db：压缩、租约和恢复后的持续输入验收

独立codex/stable-composer-regression-contracts完成三份旧E2E红灯13项9通过/4失败，保留压缩/ACP/TTL/切回/恢复原断言；只加测试单向观察helper，五次后续发送核对同owner新请求与新final回复，无主动后端续接。最终b56c5cee桌面13通过34.07秒、272文件2586全UI136.10秒通过；main实际ebca9221同头audit构建9.07秒及13桌面34.25秒通过，13正常退出。最窄dock280/container279.5及静止弹层原边界通过。两次只读采集有效性意见均已修复，最终分支/main/来源审查通过。六次特性提交保留4ff12b52，恢复audit后实际观察托管archived_worktree、路径/Git条目消失及10个自有根移除。固定901/18旧组/全部原边界保持，新增后19组。原全量1071/32/3不改，累计定向覆盖9项、其他23项及最终全量门待办，goal active。不构建main、不用正式App数据、不推送发布。

### F14dc：Notebook导出与停止真实内核的验收

独立codex/kernel-workflow-regression-contracts保留旧Save定位复现7项5通过/2失败（仅解释器夹具优先已改），仅修Save后7通过，最终dd06f95a 22桌面59.83秒/22正常退出、2586全UI139.81秒及构建通过。原42→84共享变量、内核前缀与GUI文字分离、两格式导出全部执行，新增精确新请求/新final关联；原sleep30与10秒idle不变，停止后同PID及命名空间继续算42。main实际d53dbb5c同头audit构建9.46秒、22桌面59.02秒通过，Stop100ms/PID9463。六次特性提交保留9d2d33ea，独立审查通过，来源发布和实际托管归档观察完成，8自有根清理，原main631及保护身份保持。固定901/19旧组/全部边界保持、新增后20组；原全量1071/32/3不改，累计定向覆盖11项、其余21项和最终整轮待办。goal active，不使用正式App数据、不替换安装App、不推送发布。

### F14dd：模型路由与凭据准入的验收

独立codex/provider-admission-regression-contracts原3项1通过/2失败；中间新增content字符串假设失败保留，改为协议text-parts归一后精确匹配。最终25adbeb8 7桌面25.66秒/11正常退出、272文件2586全UI138.80秒及构建通过；main实际1dd61085同头audit构建10.27秒、7桌面25.03秒通过。Groq拒绝无持久残留及真实重开后session/task/目录/源Pi/input保护，缺默认凭据的Groq继承正例与late同主进程精确聊天路由均有实际证据，不称runtime zero-start或静止视觉基线。六次特性提交保留fcd2d42d，独立审查通过，来源发布与托管归档实际观察完成，8自有根清理。固定901/20旧组/全部边界保持、新增后21组；原1071/32/3不变，累计定向覆盖13项，其余19项与最终整轮待办，goal active。main631及保护文件保持，未推送发布。

### F14de：快捷键与输入布局的真实验收

独立codex/composer-shortcut-layout-contracts原12项10通过/2失败23.73秒；保留完整13键/焦点/草稿/搜索/亮暗窗口，更新顶栏实际邻居及原1/2px边界对齐；首页和1920主/侧强单排，中窄按真实组几何。关联回归默认轮次尺visible失败后扩为三份E2E，仅观测诊断证实native1080、dock336、容器335.5低于344；真实扩窗/等待ARIA更新后用sash验证359.5显示32px留白、279.5隐藏12px，无DOM宽度注入。原775通过项不重复计覆盖。最终5fd72752 24桌面56.39秒/24正常退出、2586全UI132.88秒及构建通过；main实际c70c5d6a同头audit构建8.73秒、24桌面56.79秒通过。七次特性提交保留2c30df0e，独立审查、来源发布与实际托管归档观察完成，10门根删除。固定901/21旧组保持、新增后22组；原1071/32/3不改，累计15项、其余17项及最终整轮待办，goal active，未推送发布。

### F14df：项目科研目录与远端上传验收

独立codex/project-upload-regression-contracts先隔离picker输入再保留旧定位复现2失败，原中间新增group/预览类型假设失败保留。最终55a3bad4筛选5桌面26.24秒/5正常退出、2586全UI132.11秒及构建通过；main实际0ebd3bc0同头audit构建8.65秒、筛选5桌面26.12秒通过。项目canonical地址、primary初始化/反馈、真实目录及AGENTS约定/canary保持；上传原件和另存件使用同connection实际不同target，下载28字节均与保留输入及SHA一致，原冲突3选项/另存完成/两upload账本保留，不称未执行覆盖、真SSH/OSchooser或neverrewritten。六次特性提交保留5d9ada67，独立审查、来源发布及托管归档实际观察完成，8门根清理，main保护保持。固定901/22旧组保持、新增后23组；原1071/32/3不改，累计17项、其余15项及最终整轮待办，goal active，未推送发布。

### F14dg：终端图片与中文输入验收

33882e26四文件18桌面/2586全UI通过；main实际6a9088b9同头audit构建8.66秒及18桌面65.88秒/18正常退出通过。旧图片美元号判据迁移为唯一PTY实际raw/cols/rows生产同源就绪；End实传1b5b46与原私有zsh绑定缺失已观察，仅自有profile补明确绑定，保留物理中文编辑和图片全部行为。资源关闭已实际观察：恢复audit附着后托管归档，附件archived_worktree、特性路径及Git条目消失，codex/terminal-input-image-contracts保留14f33726六次特性提交。8自有门根均已移除，4个自有zsh profile作为明确外部case证据保留；main631及保护SHA/inode不变。固定901/23旧组及全部原边界保持，新增后24组。原普通1071/32/3不变，本项覆盖5、累计22、其余10视觉与最终完整门继续；goal active。

### F14dh：已接受界面的逐图视觉基线

46ee4f16原14项4通过/10差异及30图审查证据保留；c10dd4f5仅复制十张已审actual、保留四原图，原脚本/阈值/遮罩不变，连续两轮14项及2586全UI通过。main实际9cd887b5同头audit构建9.19秒与14项34.01秒/14正常退出通过。资源关闭已实际观察：恢复audit附着后托管归档，附件archived_worktree、特性路径及Git条目消失，codex/reviewed-visual-baselines保留804528da四次特性提交。7自有门根移除、main原631及保护SHA/inode保持，全部旧expected/actual/diff保留外部证据。固定901/24旧组及全部原边界保持，新增后25组。原普通1071/32/3不变，累计32项原失败均有定向验收；最终完整普通、明确私有Python/R及其余最终门待办，goal active。

### F14di：完整运行复验与七项剩余前提

实际c5852615完整CI Node5831/22条件跳过、UI2586/0跳过，类型/凭据/构建、真实内核、Home/调度/性能及证据路径通过。普通1106实际终态1098/7/1、0重试，原32失败逐specId均本轮通过，14visual及私有Py/R2过，1193正常App退出。新失败geometry4与terminal宽态3只读证据及未执行下游范围均保留。资源关闭已实际观察：audit恢复附着后托管归档，附件archived_worktree、final-runtime-acceptance路径及Git条目消失，分支保留c98b9b49（1次纯证据文档提交）。126份生成截图/结果已先逐字节保存外部，再随托管归档移除工作区；13门私有运行根均已移除，audit三份既有忽略截图、main原631与保护SHA/inode保持。当前普通整轮实际1098通过/7失败/1跳过，原32失败本轮已过但不能称全量成功；后续桌面几何与终端宽态两维护分支继续，goal active。

### F14dj：桌面几何就绪与原生窗口前提

原三文件7项3通过/4失败保留；31f3c77a分案动画/宽度/窗口直接证据、11桌面/2586全UI通过。main实际cfc29ab3同头audit构建8.46秒、11桌面60.55秒/15正常退出通过；所有原尺寸/颜色/交互/源文件/重启断言保留，无产品/阈值/视觉变更。资源关闭已实际观察：恢复audit附着后托管归档，附件archived_worktree、特性路径/Git条目消失，codex/desktop-geometry-readiness保留ca4bf43b六次特性提交。10自有门根移除，分支与main同头audit各32份已知生成PNG外部保存，audit其他忽略产物不清理，原三份截图及main原631/保护SHA/inode保持。固定901/25旧组及全部边界保持，新增后26组。F14di1098/7/1原终态不变，本项仅定向关闭其中四项，余终端三项与下一完整门待办，goal active。

F14dk增量关闭：5aa37b4f 11桌面、62 CLI及2586全UI，main实际e9f1636a同头audit构建/11桌面通过、12正常退出；三案9阶段实际123列/native1280，成功UI选择序号、resize/control和mode查询绑定同PTY，全部handler精确恢复。保留原红灯及调试失败，不改compact产品规则或任何原断言。资源关闭已实际观察：恢复audit附着后托管归档，附件archived_worktree、特性路径/Git条目消失，codex/terminal-wide-metadata-fixture保留e00b8fc2九次特性提交。15自有门根移除，分支无非构建忽略产物，audit其他忽略产物不清理，原三份截图及main原631/保护SHA/inode保持。固定901/26旧组和全部边界保持，新增后27组。F14di1098/7/1原终态保持；其中七项均已有定向闭合，但下一完整普通门仍必需，goal active。

F14dl完整失败轮已保存：actual816b2162，完整CI Node5831通过/22条件跳过及UI2586/0、前置12门通过；普通1106实际1104通过/1失败/1原有设计取舍跳过，0重试、3863.37秒、1196正常退出。原32及F14di七失败均按同spec ID本轮expected，14visual及私有Py/R两项通过；唯一新失败964为Normal终端搜索中文无结果查询后Escape未关闭，根因待实际键盘/组词事件诊断，下游Shell草稿/MetaF/CtrlR未验证，不能称全量成功。资源关闭已实际观察：audit恢复附着后托管归档，附件archived_worktree、final-runtime-recheck路径及Git条目消失，分支保留0e3dcd53一份纯证据文档提交。130份生成截图/JSON先逐字节外部保存后随归档移除（原126+既有composer writer新增四PNG），13门私有根均移除，audit八固定路径及main原631/保护SHA/inode保持。固定901/27池外组和全部边界保持，不新增来源组；R20当前38项准确绑定本轮816b，旧982证明保留历史。当前矩阵明确1104/1/1失败轮，Escape独立诊断与下一完整门继续，goal active。

F14dm增量关闭：16b9fa93修复选区工具栏在document捕获阶段抢走终端搜索Escape，保留原中文查询和单次Escape；组件13、原顺序8次共24桌面、相关10桌面及2588全UI通过，main实际86824b54同头audit构建/10桌面通过。三次原被动失败均实测Escape27非组词、工具栏1→0而同搜索框仍在；修复后3个工具栏存在正样本首次Escape到搜索栏，原PTY revision/引用/草稿/侧聊/不执行断言保持。资源归档已实际观察：附件archived_worktree、特性路径/Git条目消失，codex/terminal-search-escape保留ca89c642九次提交，14自有门根移除，main631/保护身份及audit八固定路径保持。曾因对话100附着上限无法登记归档/新工作区；备份100条记录、暂时解除audit链接后归档成功，恢复两项已完成归档并保存完全相同快照引用codex/archive-link-backup-f14dk、codex/archive-link-backup-f14dl，再解除其对话链接和无force清理干净临时恢复目录，原分支及全部外部证据保留，audit已重附着，记录降98。固定901/27旧组和全部边界保持，新增后28组；DL1104/1/1原终态不改写，本项仅定向闭合964，新的完整普通验收仍必需，goal active。

F14dn最终接收：实际运行头85396e9abf862b88d59726b254e428fed885d19b，新完整普通1106项为1105通过/0失败/1原有设计取舍跳过、0重试、3837.22秒，1196正常App退出；原32、DI7、DL1均按同spec ID本轮expected。完整Node5831通过/22条件跳过、UI2588/0，类型/凭据/完整构建及其余12前置门均过；真实Py/R、内核排空、Home实际完成、SQLite并发峰值2、14visual和原3性能预算都有当前直接证据，未拼接历史通过数。最终官方GitHub REST已实读最新0d23d417，与本地只读参考一致；F14bg/cp/cq功能增量已接收，最后功能点后只有验收MD和版本号。23项要求经独立语义/完整原始结果审计接收，既有平台/条件跳过、非全帧性能、public787/cec2历史公开运行、其他OS/付费供应商/科学质量及原MCP未知边界均保留。资源关闭已实际观察：audit恢复附着后托管归档，附件archived_worktree、final-post-escape-acceptance路径/Git条目消失，分支保留afc6e28a一份纯证据提交；130生成PNG/JSON先逐字节外存后随归档移除，13门私有根实消，main原631/保护SHAinode及audit八固定路径保持，audit其他忽略产物不清理。固定901/28旧组和全部边界不变，仅新增最终功能验收元数据；原公开runtimeAcceptanceMain787不改。初始未勾选清单保留为立项历史，当前23项状态以最终矩阵和本段接收事实为准。最终报告已合本地main；最后依据纯说明提交连续性和保护核对关闭goal，不推送发布、不替换安装App、正式App数据不作材料。
