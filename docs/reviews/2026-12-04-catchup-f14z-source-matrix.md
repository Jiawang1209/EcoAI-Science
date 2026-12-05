# F14z 剩余源码语义矩阵（进行中）

2026-12-06 F14cm接续已合main94e20189：补齐共享MCP服务HTTP0/实际就绪端口及大案例42条结构化结果，保留本仓多块场景；旧两红/四控制后，分支/main各Node103/UI14及完整五实际桌面通过。MCP唯一来源登记后为588相同/291消费者/5参考无用替代已读/17待证据，固定901/raw不变；F14cl具体候选已解析，其他900行/历史接受/矩阵外旧记录/原两开放边界保持。独立复核后已原字节备份/原子接续、清理及托管归档，goal active；详见F14cm和外部final-state。

2026-12-06 F14cl接续已以0bfec470合本地main：七份共享模拟服务/兼容脚本当前消费者登记完成，审计树155项/11实际桌面、main155项/类型/凭据检查通过；当前计数588字节相同/290消费者/5参考无用替代已读/18待证据，固定901及raw不变，非功能完成率。MCP服务端口0及大结果structuredContent两项实际对照缺口未修复，须独立功能分支；历史接受/矩阵外记录及原两开放边界保持。独立只读复核后已备份原字节并原子接续canonical，详见F14cl及外部final-state。

初始基线main `0d69940d`，当前检查点已合并刷新至main `82de3922`（含F14bd交付副本非阻塞、F14be长纠偏回执滚动及F14bf团队管理验收路径），固定参考DAWN `f8f0caab`。本记录只关闭已读差异的分类，完整来源/功能与导入闭环仍进行中；不能将字节/编译输出相同或下表视为总goal完成。

## 范围与证据

外部证据根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14z/`。

`tracked-runtime-inventory.json`扩大到src/scripts/agents/skills/packaging/bin/.github/.githooks/examples/spikes及根配置/元数据，共898路径：588逐字节相同、267差异、32本仓独有、11参考独有。它是原始候选清单，不是功能验收计数；全部SHA和完整diff已保存。自带agents22份全部相同，skills13份中12份相同。

spikes不能整体排除：package.json公开spike与smoke命令实际引用这些文件，已纳入。打包files为dist、skills、agents和package.json等，资源来自packaging；artifacts/output为历史诊断/输出目录，不直接打包。仍需随每个动态资源/公开脚本的引用闭包复核，不凭目录名称排除实际依赖。文档/测试基线不要求镜像参考，相关功能与验收仍分别对账。

`emitted-js-comparison.json`对241个改动TS/JS入口用本仓esbuild转换，28份JS输出相同、无转换错误。该结果仅辅助定位；下表另读完整hunk、类型和必要重导出，绝不据此忽略协议/schema、资源或依赖变化。

## 首批28个差异本身的分类

| 路径 | 分类 | 已核对依据 |
|---|---|---|
| `spikes/d-jupyter-kernel.ts` | comment-or-format | 仅Q2设计来源注释，实际内核/中断代码未变。 |
| `spikes/types/spawnteract.d.ts` | local-type-addition | 本仓新增launchSpecFromConnectionInfo声明，未删既有launchSpec签名；支持F14s已实测的私有连接配置启动。 |
| `src/acp/gateway.ts` | comment-or-format | 注释/解释变化，短Unix地址判定/清理逻辑相同；F14r实际验收保留。 |
| `src/artifacts/capture.ts` | comment-or-format | 仅少一行recordTaskVersions说明注释。 |
| `src/bot/output-locks.ts` | comment-or-format | 函数之间空行。 |
| `src/electron/credential-handoff.ts` | comment-or-format | 仅注释措辞，逐条恢复/finally清交接逻辑相同；F14f保留。 |
| `src/electron/standard-pipes.ts` | comment-or-format | 仅文件头说明Other/Network措辞；F14p逻辑相同。 |
| `src/kernel/outputs.ts` | comment-or-format | 仅JSON数组/scalar说明注释，JSON.stringify与文本行数组逻辑相同。 |
| `src/orchestration/tool-record.ts` | comment-or-format | 函数之间空行。 |
| `src/protocol/collaboration-outcome.ts` | comment-or-format | 条件分支之间空行。 |
| `src/protocol/tool-record.ts` | comment-or-format | schema之间空行。 |
| `src/remote/transfer-io.ts` | comment-or-format | 仅两行OPEN/CLOSE注释；不改旧100ms测试时限或IO行为。 |
| `src/runtime/acp/launch.ts` | comment-or-format | 仅历史来源注释，Windows npx和内置Node启动逻辑相同。 |
| `src/runtime/pi-tool-status.ts` | comment-or-format | 仅说明中的产品名。 |
| `src/runtime/provenance.ts` | comment-or-format | 仅来源说明注释。 |
| `src/runtime/stuck-guard.ts` | comment-or-format | 仅补窗口式守卫来源说明；实际窗口/正确性边界逻辑相同。 |
| `src/runtime/tool-output.ts` | comment-or-format | 仅来源说明注释。 |
| `src/runtime/types.ts` | type-equivalent | runOverview与configureRunBudget声明顺序/空格变化，无签名删除。 |
| `src/store/schema.ts` | comment-or-format | 仅v19/v20注释文字；迁移语句/字段和schema检查相同。 |
| `src/store/settings.ts` | type-equivalent | 导入引号和model.newTaskProvider联合成员顺序变化，成员集合不变。 |
| `src/subagent/protocol.ts` | type-equivalent | 可选字段顺序变化；TaskSettings直接指向protocol，orchestration模块原样export星号同一协议类型。 |
| `src/team/science-environment.ts` | type-equivalent | ScienceEnvironment类型移至protocol/science-environment；schema正文与参考science-reuse定义一致，旧模块保留重导出。 |
| `src/team/types.ts` | type-equivalent | contract/settings/receipt直接指向protocol类型，orchestration/task-contract原样重导出；字段仅顺序/空格及注释变化。 |
| `src/ui/footer-rows.ts` | comment-or-format | 仅文件头旧布局说明；函数代码相同。 |
| `src/ui/ime.ts` | comment-or-format | Pick泛型逗号空格，实际IME逻辑相同。 |
| `src/ui/primitives.tsx` | type-equivalent | ButtonSize联合中action/default顺序变化，无可用值增减。 |
| `src/ui/session-tabs.tsx` | comment-or-format | 仅会话保留说明措辞。 |
| `src/workbench/events.ts` | comment-or-format | 两处空行；事件投影/工具收尾逻辑相同。 |

## 待单独复现及保留项

- `src/ui/bot-team-overview.tsx`：参考Bot总览显示科研流程、批量复用和宿主验收，本仓仅旧TeamPanel显示。先用公开Bot视图复现缺失，再独立功能分支补齐。
- `src/ui/skills.tsx`：SubagentsView新load/刷新未清错误和旧数据，先验证失败后的恢复与新上下文等待，不以删除两行直接判定完整缺口。
- `src/team/runner.ts`：参考会将无效observation直接判执行失败；本仓F11b从47b4a7c9起明确将无效观测降为未知，不丢任务正文。普通子任务已有实际NDJSON/预算未知测试；保留该设计，补同类Team路径证据，不直接覆盖。取消后拒绝call及末行先收口也属已有保护。
- checkpoint/delivery的完整差异与本次回归依据见下节；其余大/小差异和完整引用闭环继续，不据两模块通过关闭总矩阵。

## 检查点及交付闭环补充

已完整读取`src/project/checkpoints.ts`的624行diff。它是本仓内容身份/并发用户修改保护：同描述符有界SHA读取，起点小文件同步哈希/大文件强制COW快照，未知身份保留；归档对象以SHA命名并复核，最终挪动前再验内容；不为回退删除空目录，不挪走换下后新出现的用户文件；回退窗口并发编辑以`userChanged`持久保存，重开仍归用户。保留原始数据/方案目录、预算/路径及错误边界。不能替换成参考stat归属/空目录移除/新文件挪走逻辑。COW不支持、预算超限或读中变化时会保守保留，不宣称任意平台/竞态均可恢复。

交付完整闭环：`src/delivery/files.ts`参考独有的两个export辅助函数与本仓`service.ts`对应源码正文逐字节相同（`delivery-helper-closure.json`）。`verify.ts`仅helper导入来源和type导入格式差异；辅助函数为可提升的函数声明，验证调用发生在模块初始化后，保留本仓布局。`service.ts`除helper内联/所需import外，另有有意义的更强保护：availableCopies以O_NOFOLLOW同一fd读取，核对字节数、size/mtime/ctime和SHA，参考只stat文件类型。此保护保留，不因模块拆分覆盖掉。

本次实际运行2份checkpoint（含粗粒度ctime/COW失败）及全部delivery回归：11文件152项通过（`checkpoint-delivery.log`，3.31s）。涵盖同stat不同内容、用户文件/目录/新文件保留、重开归属、对象篡改、交付副本变化等私有文件系统案例。未作生产改动；这是本次实际Node/FS验收，不是本轮Electron或跨平台验收。

## 三项独立只读复核结果（实现仍待独立功能分支）

- Bot科研总览缺口已确认：App的Bot坞→BotPane→BotCollaboration→BotTeamOverview独立于TeamPanel，旧面板折叠卡和单任务详情不能替代Bot总览的流程/复用/宿主验收。最小补3导入/3调用；真实Bot端到端须以botId执行者运行，既有agent pipeline Electron不能冒称Bot总览验收。
- 子Agent清单缺口已确认：新load未清错误，成功仍被旧error优先分支遮住；切作用域等待期间残留旧名册。参考来源e8047e6e的关联App修复也未覆盖：后台/另一窗口移除选中项目后，raw projectId仍非空，项目轮询仅更新列表，原子Agent查询/快照owner/导入/计数继续用失效id。应派生仅供子Agent资源的有效项目id，保留全局导航策略及本仓作者标签形式，不能只补两行就关闭整个切片。
- 路线状态只读门缺口已确认：`routeTurnDenial`在Native外门先于讨论/方案门拒绝`science_pipeline_status`与本仓`science_batch_status`，仅影响带view/search路线标记的当前回合。补当前reads并集这两个名称，保留`subagent_context_sources`；start/resume/cancel等仍拒绝，状态handler原所有权和pipeline/batch类型守卫不变。先做纯门反例和真实Native注册工具链验收，不自动启动子任务。

上述复核均只读，没有编辑、构建、模型/网络请求或正式App访问，不视为已运行红例或功能已完成。

正式App配置、数据、Keychain和个人技能未用于审计；不推送发布。

## F14aa/ab/ac闭环及第二批64个差异

三项已分别完成独立分支、有效反例、实际运行、独立复核、本地合并和main复验：路线只读状态F14aa、子Agent名册恢复/失效项目作用域F14ab、Bot科研三卡F14ac。详见各验收记录；本节前文“待实现”是旧检查点，并非当前状态。F14ac main67项/7实际桌面通过，Bot组件剩余仅导入位置/引号差异，保留本仓引用顺序。

`inventory-after-f14ac.json`刷新完整898路径：587逐字节相同、268差异、32本仓独有、11参考独有。数量变化是测试mock批次脚本新增可选真实Bot模式，仍只是候选，不是功能覆盖。刷新脚本使用git ls-files -z，以免默认引用中文路径漏16份；初次错误解析快照单独留存，纠正后与原898路径集合一致。参考仍固定且clean，无远端拉取。

下表逐个读取了小差异的全部hunk，物理路径/已验收结构化Bot产物、enqueue同事务、handoff/contract形参及schema迁移又读相应消费者；机器记录见`small-classification-64.json`。这是差异本身分类，仍不代表整个运行时引用图关闭。pending三项明确保留待核对，不能用注释、转译或已有普通任务测试替代Team及组合状态证明。

| 路径 | 差异分类 | 依据 |
|---|---|---|
| `src/acp/kernel.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/channels/feishu/channel.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/channels/weixin/channel.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/channels/weixin/ilink.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/cli/desktop-images.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/cli/history-picker.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/config/loader.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/config/mcp-writer.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/config/writer.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/env/local-tool-execution.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/literature/request.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/policy/science-layout.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/runtime/acp/hands.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/runtime/acp/runtime.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/schedule/scheduler.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/science/ncbi.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/science/request.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/subagent/context-handoff.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/terminal/request.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/tools/terminal.ts` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/ui/ErrorBoundary.tsx` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/ui/Settings.tsx` | identity | 仅品牌、人类命令名/说明或观测性服务标识；保留DAWN配置/协议/OSC兼容，scheduler另少一行说明注释。 |
| `src/cli/context.ts` | identity-and-type-format | 仅EcoAI提示/命令名与executionTeamId类型空格，连接与审批调用未变。 |
| `src/cli/desktop-client.ts` | identity-and-type-format | 仅EcoAI提示/命令名与executionTeamId类型空格，连接与审批调用未变。 |
| `src/cli/tui.ts` | identity-and-width | EcoAI标题/输入前缀；gutter由同长ASCII常量的visibleWidth算出，与原7列相等且保留窄宽限制。 |
| `src/artifacts/task-versions.ts` | local-path-protection | 新增可选宿主pathBindings；versionInputReceipt/finalize在异步核验前后重新检查物理路径和硬链接；taskPathIssue完整读取，非新增访问授权。 |
| `src/protocol/task-contract.ts` | local-path-protection | 新增可选宿主pathBindings；versionInputReceipt/finalize在异步核验前后重新检查物理路径和硬链接；taskPathIssue完整读取，非新增访问授权。 |
| `src/bot/context.ts` | accepted-structured-paths | 结构化receipt路径按字面处理，不重解释反引号/括号；backend仅accepted receipt传入且仍physical/stat及远端realpath/read核验，F14v实际Bot验收已覆盖。 |
| `src/bot/delivery.ts` | native-delivery-guard | eligible可选门拒绝不支持dispatchBotTask的owner，backend以实际Native能力供给；后续未改回传内容与幂等。 |
| `src/cases/results.ts` | equivalent-expression | 同样逐text块在拼接/预算截断前解析；仅局部变量命名、排版/注释变化。 |
| `src/electron/preload.ts` | installation-identity-equivalent | 同步安装身份改由ecoai-installation-id参数提供installationId；与本仓main/client/onboarding闭环及F14f/F14i实包验收对应，不等待凭证/IPC。 |
| `src/electron/tray-icon.ts` | brand-asset | 自有品牌生成托盘位图；不复制参考图标。 |
| `src/evaluation/research-usage.ts` | cache-write-coverage | 本仓四字段含cacheWrite并保留partial/未知；初始coverageVersion2，固定宿主汇总明确四字段零；保留已完成用量闭环，不降回三字段。 |
| `src/orchestration/agent-usage-totals.ts` | cache-write-coverage | 本仓四字段含cacheWrite并保留partial/未知；初始coverageVersion2，固定宿主汇总明确四字段零；保留已完成用量闭环，不降回三字段。 |
| `src/orchestration/budget.ts` | cache-write-coverage | 本仓四字段含cacheWrite并保留partial/未知；初始coverageVersion2，固定宿主汇总明确四字段零；保留已完成用量闭环，不降回三字段。 |
| `src/protocol/task-observation.ts` | cache-write-coverage | 本仓四字段含cacheWrite并保留partial/未知；初始coverageVersion2，固定宿主汇总明确四字段零；保留已完成用量闭环，不降回三字段。 |
| `src/runtime/session-usage.ts` | cache-write-coverage | 本仓四字段含cacheWrite并保留partial/未知；初始coverageVersion2，固定宿主汇总明确四字段零；保留已完成用量闭环，不降回三字段。 |
| `src/team/science-pipeline.ts` | cache-write-coverage | 本仓四字段含cacheWrite并保留partial/未知；初始coverageVersion2，固定宿主汇总明确四字段零；保留已完成用量闭环，不降回三字段。 |
| `src/team/science-summary.ts` | cache-write-coverage | 本仓四字段含cacheWrite并保留partial/未知；初始coverageVersion2，固定宿主汇总明确四字段零；保留已完成用量闭环，不降回三字段。 |
| `src/ui/agent-observation-view.tsx` | cache-write-coverage | 本仓四字段含cacheWrite并保留partial/未知；初始coverageVersion2，固定宿主汇总明确四字段零；保留已完成用量闭环，不降回三字段。 |
| `src/ui/agent-observation.ts` | cache-write-coverage | 本仓四字段含cacheWrite并保留partial/未知；初始coverageVersion2，固定宿主汇总明确四字段零；保留已完成用量闭环，不降回三字段。 |
| `src/orchestration/mailbox.ts` | atomic-resume | enqueue新增resumeChild=true与新消息入队同一次store.change清paused；重放existing分支提前返回，不解除新stop。store消费者已核对。 |
| `src/orchestration/tools.ts` | equivalent-argument-order | 内部start的handoff/contract参数排列与src/subagent/orchestration.ts定义和Native装配一致；两字段公开schema仍命名传递，非功能删除。 |
| `src/policy/execution-boundary.ts` | additive-read-only-status | 保留science_batch_status和subagent_context_sources只读入口；pipeline状态门F14aa已以真实Native全链验收；其余仅导入/类型排版。 |
| `src/policy/plan-mode.ts` | additive-read-only-status | 保留science_batch_status和subagent_context_sources只读入口；pipeline状态门F14aa已以真实Native全链验收；其余仅导入/类型排版。 |
| `src/runtime/analysis-route-evidence.ts` | additive-read-only-status | 保留science_batch_status和subagent_context_sources只读入口；pipeline状态门F14aa已以真实Native全链验收；其余仅导入/类型排版。 |
| `src/protocol/file-browser.ts` | equivalent-module-relocation | readCodeDocument/saveCodeDocument移至code-document.ts，owner oneOf/严格schema/response/mutating相同，operations同时展开两个模块，backend实现保留。 |
| `src/protocol/science-acceptance.ts` | equivalent-module-relocation | ScienceEnvironmentSchema从专用science-environment模块导入并旧路径重导出；正文严格schema/known约束相同。 |
| `src/protocol/science-reuse.ts` | equivalent-module-relocation | ScienceEnvironmentSchema从专用science-environment模块导入并旧路径重导出；正文严格schema/known约束相同。 |
| `src/protocol/subagent-control.ts` | epoch-guard | interrupt强制expectedEpoch，Native控制器核对safeinteger/current/running后才interrupt；保护旧界面迟到操作不停止新任务。 |
| `src/protocol/task-delivery-notice.ts` | historical-attempt-binding | 当前taskAttempt缺失时仅允许同child+epoch唯一started事件且四元attempt绑定一致；有当前绑定不回退，不凭标题推断。 |
| `src/remote/ssh.ts` | abort-cleanup | 临时写流settleOnAbort释放等待，失败用底层io unlink自有路径避免已abort外门妨碍清理；不扩大路径授权。 |
| `src/runtime/cli/process.ts` | retryable-drain | stopping Promise仅当前attempt finally清空；失败排空允许下一次stop重试，现有已closed快速返回保持，F14b较强清理保留。 |
| `src/runtime/history.ts` | fresh-result-metadata | 同toolCall新结果覆盖时先清caseResults，再赋本次metadata，避免已失效卡片残留；不删除新回包字段。 |
| `src/runtime/kernel.ts` | detached-kernel-abandon | 掉线内核stop同步撤销分离/隧道claim并发exited，关闭待隧道，明确远端进程未确认停止；防迟到await重装，非声称远端已杀。 |
| `src/subagent/handoff-sources.ts` | handoff-result-epoch | accepted历史来源要求resultEpoch===epoch，拒绝已重启新轮仍残留旧receipt。 |
| `src/team/recovery.ts` | pending-recovery-order-review | recoverBotTeam与approvedPlan暂停判断顺序不同；需核对组合状态后再关闭，不凭行数判等。 |
| `src/team/runner.ts` | pending-team-observation-proof | 无效observation降未知保留正文是F11b既有兼容；取消后拒绝call、最后NDJSON先收口保留。普通executor已有实际证据，Team反例仍需补。 |
| `src/team/scheduler.ts` | pending-scheduler-order-review | 保留strict契约缺frozen scope拒绝和childDiagnostics，pipeline/approvedPlan预算准备顺序另需组合状态核对。 |
| `src/team/science-execution.ts` | pre-dispatch-path-check | spawn前新增signal检查及beforeDispatch钩子，最终物理路径检查在受控科学执行前运行；不新增命令或放松规则。 |
| `src/terminal/commands.ts` | powershell-receipt-protection | ScriptBlock在try内解析并同scope dot-source，内层return不能跳过外层回执，最后状态失败抛错；保留原OSC身份。实际Windows边界仍以既有验收记录为准。 |
| `src/terminal/replies.ts` | bounded-terminal-replies | 新增完整且<=4096的xterm回复白名单，拒绝换行/任意OSC；不是任意终端输入授权。 |
| `src/terminal/screen.ts` | wrapped-prompt-support | bounded24000逻辑promptLine/promptPrefix拼接wrapped行；公共physical cursor坐标与text仍保持。 |
| `src/ui/app-home.tsx` | async-home-actions | 自有图标/标题；新建对话和打开项目经act等待并报告失败，Props允许Promise；保留原导航数据。 |

新增待独立实际复现候选：参考6c4253ee输入栏工具与模型/发送在正常宽度同排，窄宽隐藏权限/上下文数字的视觉文本并保留ARIA和必要换行。本仓context-meter无span、permission-pill与CSS关联缺失，不能只补一行DOM；需在侧边编辑器打开的真实布局中验证，并保留280px多配置面板控制和菜单。先开独立分支、真实红例再修改。其余group09以后及大差异完整矩阵仍active。

第二批相应现有回归本次实际运行15文件107项通过（`small-closure-regression.log`，2.86s），包括真实私有进程/文件清理、Bot交付路径、原子续发、参数传递、历史attempt通知、四字段用量、终端解析/回复和interrupt epoch。没有改生产源码或用静态推导冒称本轮桌面验收。下一独立候选F14ad只处理输入栏正常宽度同排及窄宽完整关联链。

## F14ad闭环及小差异末批43项

F14ad已以独立分支/两真实红例/最小三文件修改闭环，同排与窄宽标签在main147项及29真实桌面再次通过；原跟随主区行数和280px多配置保护保留，参见F14ad记录。现main`8fcc2b81`。`inventory-after-f14ad.json`898候选为588相同/267差异/32本仓独有/11参考独有；permission-pill现相同，数量不能用作剩余功能数。

已经读完初始小差异全部135路径的完整diff：原集合中命中该清单的25项、后64+43队列，以及单独闭环的delivery/skills/Bot三处。末批机器记录`small-classification-last-43.json`如下；pending两项与上批Team/调度待核对项均明确保留。较大差异、额外路径/资源及完整消费者图仍未关闭。

| 路径 | 差异分类 | 依据 |
|---|---|---|
| `src/ui/commands.ts` | identity | 仅产品名、说明或提示，不改工具名、权限/协议字段和调用。 |
| `src/ui/desktop-notify-panel.tsx` | identity | 仅产品名、说明或提示，不改工具名、权限/协议字段和调用。 |
| `src/ui/dock.tsx` | identity | 仅产品名、说明或提示，不改工具名、权限/协议字段和调用。 |
| `src/ui/index.html` | identity | 仅产品名、说明或提示，不改工具名、权限/协议字段和调用。 |
| `src/ui/orchestration-advisor.tsx` | identity | 仅产品名、说明或提示，不改工具名、权限/协议字段和调用。 |
| `src/ui/remote-assistant.tsx` | identity | 仅产品名、说明或提示，不改工具名、权限/协议字段和调用。 |
| `src/ui/review.tsx` | identity | 仅产品名、说明或提示，不改工具名、权限/协议字段和调用。 |
| `src/ui/schedule.tsx` | identity | 仅产品名、说明或提示，不改工具名、权限/协议字段和调用。 |
| `src/ui/skill-discovery.tsx` | identity | 仅产品名、说明或提示，不改工具名、权限/协议字段和调用。 |
| `src/ui/state/rewind.ts` | identity | 仅产品名、说明或提示，不改工具名、权限/协议字段和调用。 |
| `src/ui/update-panel.tsx` | identity | 仅产品名、说明或提示，不改工具名、权限/协议字段和调用。 |
| `src/workbench/credential-store.ts` | identity | 仅产品名、说明或提示，不改工具名、权限/协议字段和调用。 |
| `src/workbench/desktop-notify.ts` | identity | 仅产品名、说明或提示，不改工具名、权限/协议字段和调用。 |
| `src/ui/bot-avatar.tsx` | identity-asset | captain头像改自有品牌PNG；其余稳定bot ID哈希与成员头像不变。 |
| `src/ui/approved-plan-progress.tsx` | finish-settled-plan | 除了暂停计划，所有任务已completed/failed/cancelled也显示结束安排；仍同onFinish(planId)，非批准/重跑或伪造完成。 |
| `src/ui/client.ts` | installation-client-identity | Window只读installationId与本仓preload同步参数闭环；其余brand提示、空行和同义runOverviewChanged过滤，F14f/F14i安装验收保留。 |
| `src/ui/collaboration-member-panel.tsx` | explicit-missing-versions | 当前结算的输入/产物计数缺失显示未记录，保留epoch守卫，不把undefined或未知当零。 |
| `src/ui/context-meter.tsx` | closed-f14ad | 与关联CSS在F14ad独立分支闭环，main147项及29实际桌面复验；permission现逐字节相同，context剩余仅品牌文案。 |
| `src/ui/permission-pill.tsx` | closed-f14ad | 与关联CSS在F14ad独立分支闭环，main147项及29实际桌面复验；permission现逐字节相同，context剩余仅品牌文案。 |
| `src/ui/installed-skill-detail.tsx` | legacy-manifest-name | 按实际filePath的末段初始及切换详情选文件，兼容legacy根.md；skills父视图按filePath作key，保留后端owned边界。 |
| `src/ui/kernel-plot-gallery.tsx` | live-language-subscription | memoized子组件显式订阅$lang以即时更新现有翻译；不改图像/脚本输出处理。 |
| `src/ui/kernel-plot-image.tsx` | live-language-subscription | memoized子组件显式订阅$lang以即时更新现有翻译；不改图像/脚本输出处理。 |
| `src/ui/script-preview.tsx` | live-language-subscription | memoized子组件显式订阅$lang以即时更新现有翻译；不改图像/脚本输出处理。 |
| `src/ui/kernel-plot-model.ts` | identity-download-name | 只改下载文件前缀ecoai-plot，扩展名及safe ID规则不变。 |
| `src/ui/local-environment-overview.tsx` | selected-environment-retention | 异步探针早于保存时把当前工具选择补入候选列表，仅settings来源，无虚构版本；不让旧探针替代当前选择。 |
| `src/ui/local-tools.tsx` | identity-and-browse-copy | 品牌说明及浏览工具按钮文案，原pick处理不变；与新建计算环境/选择文件按钮区分。 |
| `src/ui/markdown.tsx` | live-editor-status | 订阅$lang与editing.editStatus/noScriptEdits以更新代码块状态；fallback atom与provider持有的实际编辑状态已核对；Streamdown高度0属性不变，仅说明改写。 |
| `src/ui/plan-card.tsx` | explicit-unknown-acceptance | taskArtifactsIssue存在时计划已验收数显示未知，不用空清单误报0；现有完整结果路径计数不变。 |
| `src/ui/plan-clarification.tsx` | independent-planning-drafts | 方案约束/澄清移至owner隔离的planning-constraints-view独立store，与协作阅读LRU/restore拆开；两个实际表单消费者已核对，防返回阅读偏好覆盖草稿。 |
| `src/ui/planning-contract-source-form.tsx` | independent-planning-drafts | 方案约束/澄清移至owner隔离的planning-constraints-view独立store，与协作阅读LRU/restore拆开；两个实际表单消费者已核对，防返回阅读偏好覆盖草稿。 |
| `src/ui/state/collaboration-view.ts` | independent-planning-drafts | 方案约束/澄清移至owner隔离的planning-constraints-view独立store，与协作阅读LRU/restore拆开；两个实际表单消费者已核对，防返回阅读偏好覆盖草稿。 |
| `src/ui/run-budget.tsx` | cache-write-disclosure | 额外说明token含四字段且缺失回执保持未知，与本仓预算四字段结算一致。 |
| `src/ui/setup-wizard.tsx` | identity-onboarding-copy | 步骤/标题/品牌和跳过按钮文案；完成函数及环境门不改，继续使用适配已有工作台恢复。 |
| `src/ui/state/app-page.ts` | identity-window-page | window sessionStorage使用ecoai品牌key并导出常量；reload保留/新窗口home及实际showHome/showWorkbench消费者仍在。 |
| `src/ui/state/index.ts` | pending-model-snapshot-index-closure | resetAllState在src无调用；本仓增加失败草稿/附件清理。sessionModelSnapshotWriter重导出移除需与catalog完整差异共同核对，未据静态类型通过宣告闭环。 |
| `src/ui/state/transcript-slot.ts` | reset-presentation-order | 队列与停止展示标记均清空；setQueued(undefined)设队列后立即return，不读写停止标记，最终状态相同，通知次序不同不当作执行状态。 |
| `src/ui/subagent-pane.tsx` | epoch-bound-interrupt | 只有当前epoch存在才中止并传expectedEpoch，与协议/Native当前轮守卫闭环，防旧界面停止新轮。 |
| `src/ui/team-panel.tsx` | legacy-task-receipts | 旧任务展开追加TaskReceiptView，活动状态不传旧receipt，原trace显示；强化错误/结构化回执可见性，非执行授权。 |
| `src/ui/tokens.css` | pending-conversation-layout-closure | 本仓84cqi留白/左右inset与参考动态scroll-gutter及三行高度不同；需结合styles/views/滚动测量全部消费者与既有布局选择核对，不当作品牌或直接覆盖。 |
| `src/ui/use-run-overview.ts` | replace-observer-clears-facts | 不同live observer已替换旧服务时立即清旧事实并通知，再拉新读数；disk事件原语义保持，防新请求悬挂时把旧状态当当前。 |
| `src/update/发布源.ts` | identity-update-source | 更新端点与UA指向EcoAI仓库；只静态核对，不访问更新接口/下载或发布。 |
| `src/update/换包.ts` | identity-staging-name | 同目录AppImage暂存前缀ecoai-update与注释；原copy/chmod/rename/failure保留相同。 |
| `src/workbench/key-validate.ts` | identity-key-check-contract | 验证提示EcoAI key check与mock整句常量相同；现有实际localhost请求用例核对整句匹配，不触碰正式key。 |

末批对应现有回归本次实际运行11文件151项通过（`ui-small-closure-regression.log`，4.42s），含独立方案表单、旧技能文件名、环境当前选择、图片/脚本即时语言及代次观察替换和localhost key-check合同。未新增生产改动；static/Node/UI与前述实际桌面证据分开记录。接下来补Team无效观测的实际进程证明，并读余下大差异；总goal继续active。

## Team观测兼容实际进程闭环

`src/team/runner.ts`的pending观测反例现已补齐，经过完整Team调度器：真实spawn Node、stdin规格、stdout NDJSON（含无末尾换行）、持久team.json、编排epoch结算和磁盘预算重开。新增`tests/team/usage-observation-compat.test.ts`四例：异常usage保留成功正文，异常观测保留原失败原因；两者无observation且预算0已知/1未知；缺cacheWrite保留13已知/1未知，完整四字段17已知/0未知，均只派发、结算一次。输入SHA前后不变，四个自有根均删除。

`team-observation-fixtures/`和`team-observation-summary.json`保存实际账本、任务与子进程白名单信息。设置token限额后的blocked状态前三例为unknown-usage，完整例无阻塞；新增四例没有再次提交work，实际准入拒绝及排空另由既有budget测试覆盖。此为受控软件子进程，不是Pi模型或科学认证。初稿的phase字段位置、内部active与public budget投影两类夹具错误日志单列保留，不算业务红例。

本次3文件14项通过（1.67s），相关Team、Bot、调度、普通子任务与预算6文件37项通过（4.44s），类型检查及独立只读review通过。没有生产源码更改，与main8fcc2b81的运行时代码树一致；不是本轮新Electron验收。保留取消后拒绝新call和最后NDJSON先收口的较强处理；只关闭Team runner此差异，不关闭调度顺序或其余整个矩阵。

## 引用、顺序与新快照缺口

完整读取参考独有`orchestration-advice-copy.ts`：只有旧人工任务块建议文案/草稿生成导出，参考当前src/scripts无消费该模块；自动安排现使用task-arrangement/PlanningContractSourceForm。其依赖mode-advice核心与评测在本仓已存在且逐字节相同，公开`evaluate:science --mode-advice`由F14t实际命令闭环；不能因这个未接入的旧UI辅助文件缺失判定用户功能缺口。自带writing-skills唯一差异仅DAWN/EcoAI网关产品名。

恢复顺序已读到消费者：recoverBotTeam只把未完成Bot任务改为failed，完成/失败/取消不改；因此`存在非completed/cancelled任务`的暂停谓词在操作前后不变。publishBotInterruptions只加会话事件，不增加/删除任务；approvedPlan暂停分支不读Bot成员/消息状态，顺序差异不是缺失功能。调度预算准备顺序在公开合法团队中互不影响：批准方案从新团队物化且至少1项任务；startPipeline拒绝覆盖已有任务，startScienceBatch拒绝已有pipeline/batch/tasks；无科学状态时scienceBudgetPipelines为空，preparePipelineReviewReservations只读后无操作，批准预算函数也仅对approvedPlan生效。保留本仓严格契约缺冻结scope拒绝，以及childDiagnostics仅留验证后的trace/observation、绝不携带accepted输出/版本/receipt的取消处理。此结论针对公开创建的合法状态，不声称手改混合状态任意等价。

catalog/sync完整diff确认下一独立候选：F14ae为模型显式选择代次和被动观测区分，含同模型重选、晚响应不得改全局用量、缺provider时保留当前服务、主/侧上下文读取同步模型；关联参考8ffba22a，保留本仓resync后的用量刷新。F14af为同会话产物刷新generation围栏，关联db07895f，旧成功/失败响应均不得覆盖新清单或清空状态。二者先做独立反例及实际运行，不混入本审计的兼容保留提交。

恢复/审阅预留/严格契约的现有回归本次6文件45项通过（`recovery-reservation-closure.log`，3.61s），包含F14x真实持久恢复与显式单次派发。关闭这两处顺序差异本身；不把它们扩成对所有手改混合历史的保证。F14ae/F14af与其余128个大段/非src差异候选及额外资源引用继续active。

F14ae已在独立分支闭环模型显式选择/被动观测完整调用链（含Bot入口）：main合并08d1da1f、最终a022e707，69相关项及10真实桌面复验通过，5源码指纹一致、11正常退出和私有根清理。catalog/index/sync关于模型snapshot writer的pending已关闭；sync的产物刷新generation仍作为F14af待独立红绿和main验收，不能合并为模型项已完成。其余大段/资源图仍active。

## F14af合并后：布局与views完整差异检查点

F14af已以94afbcf6合本地main，最终4adb3efa；79相关项、类型/完整重建/凭据扫描及8真实桌面复验通过，源码指纹一致、8正常退出和私有根删除。产物generation pending关闭；全局历史提示仍保留既有行为，非所有错误通知取消。

完整读取当前views.tsx的494行diff、tokens全部diff，以及相关styles/ThreadGutter/输入组件/消费者后确认：本仓ThreadGutter已测量真实scroll宽差并加到turns左右padding（扣除border），同时覆盖窄侧边并在卸载清理；参考内联effect仅主区。保留本仓84cqi留白和原生content autosizing，不回退固定三行。前者对应既有chat-column对齐/留白合同，后者对应composer-sizing增高/上限滚动/清空恢复合同。回调独立useLatestCallback与参考内联useComposerCallback都使用layout effect和稳定函数，保留本仓独立复用及语言memo键；附件按会话内存保存、失败发送wait标识与仅恢复脚本指令均为既有增强，不覆盖。

当前main额外实际Electron组12项中11通过/1失败（50.96s）：chat-column全部7项和composer-sizing全部3项通过；panel标签1项通过，另一项按钮/tooltip避让均通过，但900px短窗把滚轮放到原生滚动条处后scrollTop未减小，在panel-session-controls.spec.ts:95失败（181.5保持）。这不是产物刷新用例，且不能当作布局全通过；证据desktop-layout、report、cleanup完整保留。12次正常退出，所有fixture/外层自有根删除。2文件8项输入框/gutter UI通过（1.68s），仅模拟gutter尺寸，不宣称真实切换OS滚动条模式。原生滚轮命中/镜像长行滚动仍待完整核对，不能关闭整个styles/views矩阵。

另确认独立功能缺口：参考58bb7154的会话历史案例恢复仍缺失。本仓views只收本轮工具结果，追问仅再次提及历史案例时无卡片；应保留真实MCP来源、当前轮结果优先、无明确提及/歧义不猜以及无未来数据的边界，独立分支补真实MCP/追问/重开验收。侧栏无agent提示差异还需核对既有onboarding意图。其余styles完整大段、资源和大文件消费者图仍active。

F14ag已在独立分支完成上述历史案例缺口：五次提交以f8796650合main，最终99b0007f；main66相关项及8真实桌面58.31s、类型/完整重建/凭据扫描通过，2源码指纹一致，11正常退出（含3次真正重开）和私有根删除。真实MCP检索一次/两ID保留，追问0卡旧反例现恢复两卡、重开封面及选卡完整ID通过；独立复核无P0/P1/P2。case-cards与views的会话案例pending关闭，其余views/样式/原生滚轮及全部来源矩阵仍active。字节候选刷新仅供定位，不等于语义闭环。

## F14ah与styles声明定位

F14ah以6f22d85e合main，最终bccd8000；main15真实桌面35.34s、类型/完整重建/凭据扫描通过，15正常退出与私有根删除。五个生产指纹与旧红/诊断/分支绿完全相同。旧横坐标在布局变化后分别落外层turns和右坞按钮；当前原生gutter实际wheel可滚。修正测试布局同步与命中前提，保留原全部断言，无生产修改。滚轮失败pending关闭；不能据此宣称真实OS滚动条模式切换或整个样式矩阵完成。

用本地PostCSS读取双方全部styles规则（保留scope/selector、每次声明顺序及源码位置），得到3631本仓/3614参考key，3554 key声明列表相同、93不同。此为定位工具，**不证明跨selector层叠/消费者等价**；完整记录style-rule-comparison.json、逐项实际属性差异style-rule-deltas.txt与可重放inspect-style-rules.cjs外存。已经逐项读取93条属性差异以及相关源码hunk。以下仍需关联实际组件、既有设计和必要运行验收，不能把AST相同数量当功能完成数量。

- gutter/inset对应既有ThreadGutter，窄栏多配置/同行规则对应F14ad，84cqi/原生输入高度保留既有合同；本轮15实际桌面覆盖相关主流布局与镜像滚动，但长无断词及所有样式消费者图仍不可一并关闭。
- 新确认有实际消费者的候选：script-preview-actions与preview document/script名称缺参考scrollbar-width:none（需实测嵌套滚动条是否抬高工具）；run-budget.tsx真实checkbox受本仓width:100%通用input规则影响，缺参考checkbox尺寸/label flex；subagent-pane.tsx真实实时控制section缺参考40vh/overflow边界（现有subagent-ask基本样式仍需共同核对）。分别独立切片验证，不按“仅样式”排除。
- 本仓额外scientific/task receipt/approved plan/arrangement规则、紧凑设置checkbox、文件预览/传输留白、代码编辑分组和窄屏规则不是参考缺失能力；其中移动声明及同selector分组合并须核对全局层叠顺序。首页按钮active filter和消息编辑按钮opacity作用域属于视觉差异，仍按实际消费者/既有产品选择核对，不整段覆盖。

完整styles大段及其余大文件/资源图仍active；下一独立项先验预算审阅预留checkbox的真实几何、可点击与后端保存一致性。

F14ai预算checkbox候选现已关闭：五次提交以8c26fa43合main，最终21892392；main63相关项及最终4实际桌面24.92s、类型/完整重建/凭据扫描通过，独立复核无P0/P1/P2，2生产指纹一致、6正常退出/私有根清理。真实380/280坞旧宽328.5/228.5且标签掉行，补参考两规则后三阶段16×16并相邻；label点击/键盘、保存和真正重开limits保持，0新模型/原输入保持。未改预算协议或执行逻辑。本节93条声明差异是修复前定位快照，budget checkbox/label两条pending由本补记关闭；其余样式/大文件/公开入口完整图仍active，下一轮继续执行链及入口的大段实质审阅，不能只追样式或声明等同计数。

## 当前大段队列第1组：协议/CLI/MCP/技能

将旧大段队列重新按**当前**完整hunk检查，本批8路径全部读完，并追相应消费者与既有合同；不是根据emit相等或差异行数关闭。外部large-current-group01.diff、large-current-group01-classification.json保留双方SHA及当前main一致性；本仓整个src/scripts/agents/skills/packaging/bin及包定义与当前main无差异，审阅分支额外只有文档/独立Team验收。

| 路径 | 当前差异与结论 |
|---|---|
| src/protocol/index.ts | 参考额外重导出观测/用量/产物schema，本仓直接从定义模块使用；package私有、main为Electron、无types/exports SDK入口，打包清单不交付src。属于内部barrel便利差异，现有运行协议和操作未缺失，不宣称其源码导出表与参考逐项相同。 |
| src/cli/presentation.ts | EcoAI帮助与默认ecoai命令；DAWN_CONFIG/DAWN_CLI_HOME/API兼容保留，与双入口宿主对应。 |
| src/cli/agent.ts | 冻结team执行先处理，不制造父会话执行消息/忙碌等待；保留本仓unsent清理及明确失败诊断。当前agent-state合同验证冻结执行无假父消息/无父模型等待，品牌差异保留。 |
| src/protocol/agent-usage-totals.ts | 保留cacheWrite第四字段、coverageVersion=2与旧三字段向未知覆盖转换；不能回退参考三字段并把旧缺回执变零。严格partial/epoch一致性保留。 |
| src/mcp/request-fetch.ts | 使用本仓共享redirect-fetch，HTTP协调器/SSE均接入；原caller signal、JSON body及同源转换保留。当前锁定/安装SDK=1.32.2，FetchLike输入为string或URL、Streamable HTTP实际JSON.stringify消息，不凭参考new Request形态误判缺失。保留本仓最多5跳（参考20）及拒绝重放已消费流的既有边界，非宣称两实现完全等价。 |
| src/runtime/cli/codex.ts | stopChild保留到真正排空，失败close可重试、下轮先排旧owner、成功后补idle；保留本仓退出清理修复。 |
| src/cli/desktop-host.ts | 同时创建ecoai/dawn shims及Windows cmd；保留平台PATH分隔符和旧DAWN握手字段，错误文案EcoAI。未据模拟声明真cmd.exe实测。 |
| src/skills/installed.ts | 保留根目录旧md与嵌套SKILL管理，旧md只暴露自身；backend使用可见根/发现目录成员并在发现后再次验归属，自带只读。保留路径归属修复，不宣称任意目录或所有文件系统竞态等价。 |

本批9文件115项42.02s通过：CLI会话/冻结执行/双入口、用量覆盖、真实loopback MCP同源跳转/原signal取消/未知结果不重放、Codex退出清理和技能安装/发现合同。该证据仅覆盖本批差异，未新增生产变更、未将这些测试当作全部执行链或跨平台实测。其余大段/资源/入口及两项界面候选仍active。

## 核心大段检查点：backend / operations / session manager

当前完整diff已读：backend 542行/35hunk、operations 119行/8hunk、session manager 152行/12hunk；外部core-*.diff保留，仍不能把三大文件一并关闭。已定位公共createTask(contextFromSessionId) → 起一个会话 → SessionManager.create的实际继承路径，App待发“另开会话/到坞里问”使用它。

确认候选：manager继承转录时spec.native沿用历史最后服务，但hasCredential仍查默认def.provider；参考8ffba22a先冻结route再查route.provider。跨服务历史会误拦默认服务已移除的有效继承，或未先拒绝缺少实际服务凭据的继承。下一独立分支先双向管理器反例和真实Electron/Native/历史/HTTP验收；已有resume凭据校验正确，F14ae模型缓存保护不替代本入口。

另留待查：backend botBridge.recover缺参考reusedFrom跳过，recoverBotHistory确会读team.json并回传终态；须验证历史采用项是否产生伪新Bot回执，不能凭删除一行就判等或判故障。operations缺once/interval日期的describe元数据，需追工具参数生成消费者，不能直接当纯注释。其余已见本仓技能归属重验、远端lstat/partial、凭据generation、handoff绑定、readOnly及终端自动回复保护，仍按完整消费者逐项核对；不覆盖既有修复。

## F14aj 继承实际服务凭据闭合与恢复链后续

F14aj以 `40b6ed59` 合本地main，最终 `036df758`；分支4次提交，合并树 `ac62fd6f` 与 `8aa3430c` 一致。main46项1.30s、类型/完整重建/凭据扫描、完整7实际桌面18.74s通过，9正常退出（两真实重开）、两个指纹与分支一致，源历史/独立输入及私有根清理核对。历史实际Groq与默认DeepSeek双向管理器和真实Electron红例均闭合；公开继承会话使用同一次route解析做凭据检查与运行时启动，无历史默认与普通resume保持。夹具前置错误单独保存，不计缺陷红例；详见F14aj记录。此项pending关闭，不等于整个manager/backend/operations关闭。

继续追踪Bot恢复：`science-pipeline-tools`重验历史项后把原任务复制为`reusedFrom`，`activateDerivedBatch`保留这些历史任务；`recoverBotTeam`不修改已终结任务；`subscribeSession`真正恢复时异步运行`recoverBotHistory`，它读取owner所有teams并调用`botBridge.recover`。当前recover按新team.id合成结果ID，现有outbox去重只识别同一个结果ID；`result`本身不检查reusedFrom，`BotDelivery`也只按结果ID/历史marker去重。参考明确跳过reusedFrom。已有F14ac实际Bot增量用例验证复用A/重跑B及原历史保持，但未做该派生批次真实重启，现有bot-result-receipts只验证普通恢复恰好一次。因此将该候选保留为下一独立切片，必须用恢复反例和实际Native/持久化/送达证据确认，不能把已有UI/增量验收当作重启闭环。

刷新 `inventory-after-f14aj.json` / `remaining-after-f14aj.diff` 仅定位当前字节候选；固定参考仍为干净f8f0caab。本审阅分支相对main额外仅矩阵文档/计划及已有Team用量兼容验收；全部运行源码、构建和资源保持main。其余日期schema描述、完整styles/大文件/资源/入口矩阵和总goal仍active，无推送发布。

## F14ak 复用历史恢复闭合与定时说明后续

F14ak以 `f2a2772d` 合main，最终 `7e6b061d`；5次分步提交，合并树 `1e918b9d` 与 `91ccbdfe` 一致。main43项20.45s、类型/完整重建/凭据扫描及完整3真实桌面38.06s通过，4正常退出（一次真正重开）、生产指纹一致及私有根清理核对。真实源批次A通过/B999阻断、派生A复用/B重跑之后重启，旧8→11回执/2额外推理反例已闭合；普通Bot回执正向补回，历史新增0/额外推理0，源行/源team/输入/采用产物保持，public RunOverview历史三任务仍在。恢复只跳过reusedFrom，不改固定宿主汇总或普通终态/幂等能力。复核移除旧红例也为空的不敏感public转录marker断言，以持久化/实际HTTP为主要证据；两次夹具前置错误另列不作红证据。详见F14ak记录。此pending关闭，不等于backend全部消费者已关闭。

日期说明追踪取得新证据：ScheduleSpecSchema直接用于协议解析/类型/UI请求，workbench/server握手只公开操作名、未向模型输出该Zod schema；协议at/anchor的describe当前不是模型运行参数来源。UI schedule.tsx使用toISOString构建once/interval，既有F01严格日历/偏移/时区行为保持。但模型可见 `dawn_schedule_create` 由acp/tools.工具清单产生，经electron/wiring装配到真实MCP gateway；它有独立schema，当前once.at仅“ISO时刻”，参考b9cdd10d明确UTC日期或带Z/offset的日期时间，且计划枚举说明当前仍错写“四选一”而实际有六种。这是直接影响模型输入指导的候选，不应把整个acp/tools差异按品牌/注释排除。此前小文件分类由本补记重新打开此两处说明，其他EcoAI身份/历史注释保留；下一独立切片同时补模型可见说明与协议字段元数据，验证真实gateway工具清单及既有严格时刻行为，不靠原始文案匹配宣称模型一定遵从。

完整acp-schedule-guidance.diff及operations-after-f14ak.diff已外存，当前inventory-after-f14ak.json仅字节定位。审阅分支除矩阵/计划与既有Team用量兼容验收外，全部运行/构建/资源与main一致。其余完整backend/operations/manager、native/资源/样式及公开入口矩阵和总goal仍active，未推送发布。

## F14al 实际日期层闭合及前述判断更正

本节明确撤回上节“既有F01严格日历/偏移/时区行为保持”的严格日期部分：F01保留的是DST和调度保护，原recurrence实际仍用Date.parse接受新时刻、只按正则检查everyDays起点，日期/周期/早期年份及日期范围差异尚未实现。F14al因此扩展为完整日期层和实际参数说明，不仅补describe。旧102项中57失败/45通过以及真实公开7非法创建/非法替换被接受、实际MCP说明缺失两业务红例闭合；一个JSON尾部夹具失败单列不计MCP红例。

F14al四次分步提交以 `071b1a50` 合main，最终 `cd0a5824`；树 `e4a46102` 与 `5f7697de` 一致。main166项20.12s、类型/完整重建/凭据扫描和11真实桌面40.67s通过，无跳过/flaky；4生产/夹具指纹与分支一致，11正常退出及全部私有根清理。实际公开拒绝7非法创建/非法替换不改revision，合法offset/UTC日期控制准确；Agent经真正ACP→stdioMCP→socket收到明确偏移说明、六种kind，paused创建和恢复后精确UTC时刻保持，新两例0 Native请求/源输入保持。recurrence及四组日期测试与固定参考SHA一致，覆盖UTC/洛杉矶/上海宿主TZ、真实日历日、存量坏ISO、0–99/BCE、周期范围与跨跨度毫秒；现有DST/排队/整轮多次模型迭代/后续失败/取消回归保留。协议at/anchor元数据与ACP工具说明两个pending关闭，日期模块本身闭合；不宣称外部模型一定遵从说明。详见F14al记录，其余完整矩阵/总goal仍active。

## Native大段审阅检查点

当前native完整diff已保存native-current-full.diff，共1116行/65hunk；本轮完整读取diff 1–474（36hunk，先前被输出截断的138–174已补读），其余475–1116尚待阅读，消费者图尚未关闭。native-current-checkpoint.json保存双方SHA、各hunk读过范围及main身份；不能把已读数量当功能完成。

已见主要类型：import排序/移动、taskFinalText与方案簿方法移动、已知用量/关闭结果保护、本仓taskScope在异步采集后重新检查及controlled science派发、projection只读当前owner/scheduler且验证活动实例等较强本地保护。后续仍须逐项关联消费者/测试，不用参考覆盖这些保护。

新待验证候选：(1) public backend.messageBotTask经范围检查后直达Native.messageBotTask，当前缺参考scheduler.assertExternalMutation；scheduler.改本身只负责归约/落盘、不做外部冻结门，而assertExternalMutation明确拒绝approvedPlan/pipeline，原sendMember入口已用它。因此优先验证固定科研团队公开补充任务入口是否绕过冻结门，同时保留普通Bot补充能力。(2) OrchestrationDelivery给父会话的sendCustomMessage缺参考宿主契约回执，需验证普通子任务真实结果是否仅回传模型output；不能拿已完成Bot宿主回执F14v替代此普通子agent消费者。(3) 恢复团队成员缺参考epoch0时markUsageHistoryLegacy，需先追当前store默认coverage/既有F11b保护再判缺口，不能仅看缺一行。均保持pending，未经运行反例不作已确认修复。

当前inventory-after-f14al.json为588 exact/267 changed/32 local-only/11 reference-only，仅字节定位；全部运行/构建/资源与main一致，审阅分支额外仅矩阵/计划和既有Team用量兼容验收。其余大段/资源/样式/公开入口矩阵与总goal active，未推送发布。

## F14am 科研Bot补充冻结门闭合及Native全hunk读取

F14am四次分步提交以 `cb6986db` 合main，最终 `64aa0ffb`，树 `68073056` 与 `b8ddf0d0` 一致。main51项4.36s、类型/完整重建/凭据扫描、完整6实际桌面41.02s通过，无跳过/flaky；生产指纹一致，6正常退出/私有根清理核对。Native入口复用现有外部冻结门；旧运行/暂停两个边界反例及真实完成科研批次公开补充ok+新增持久消息反例闭合，固定状态文件/输入/已验收产物保持。普通公开派单完成后补充仍真实HTTP转发、成员轮次1→2、原task不重派。已批准绑定已有state.发消息底层冻结保护，作为旧版已正确拒绝的控制，不宣称旧缺陷；初次fixture ID/类型错误单列不计反例。前节候选(1)由本片关闭，详见F14am记录。

现已完整读取旧Native1116行/65hunk（之前截断片段均补读），保留native-before-f14am-full.diff与checkpoint。修复后当前64hunk：逐段body与已读基线完全相同，仅消除参考-719处外部冻结门缺失hunk；native-current-full.diff和checkpoint记录当前main/SHA及匹配证明。**全部代码差异读完不代表全部消费者/行为已关闭。** import/方法移动、根Pi错误状态hook的inline形态、初始Skill诊断与附着重放、模型切换提交/落盘/代次屏障、文件存档先于最终idle、停止时捕获晚建协调器/projection/内核失败提示、任务参数复制及异步后重验范围等，需继续按已验收本地保护/真实调用方分类，不能整体覆盖参考。

仍优先待验证普通子agent回父会话的宿主契约：OrchestrationDelivery的持久送达/去重存在，但Native.sendCustomMessage仅输出child output/error，缺参考结构化宿主回执；这是不同于Bot后端result的消费者，需真实普通契约子任务/父上下文验收。另保留epoch0恢复团队usage未知覆盖的store链检查；方案answer交易期间write/setConfigOption缺参考前置冻结检查也需实际竞态验证，不能凭少一行判故障。setModel虽然没有参考首行，但本仓checkIdle在resolve前后都检查方案答中，且有更强提交代次/落盘检查，不当成缺口。根Native的工具错误状态inline hook与参考helper调用形态不同；参考child.ts也调用该helper，当前child无afterToolCall，须独立追其工具错误传递再判，不把根hook当child入口证明。

本审阅分支的运行/构建/资源与main一致，额外仅矩阵/计划及既有Team用量兼容验收；inventory-after-f14am.json仍为588 exact/267 changed/32 local-only/11 reference-only，仅定位而非功能计数。其余backend/operations/manager、Native消费者、构建资源、样式和公开入口完整矩阵/总goal继续active，无推送发布。


## F14an 父会话宿主回执闭合及 child hook 判断更正

F14an以d07c22d0合本地main，最终22e331ae；分支四次提交，合并树7a1ecc86与1d6e9526一致。main相关7文件40项2.61s、类型/完整重建/凭据扫描通过；完整7真实桌面33.18s、7次真实重启/14正常退出通过，实际子任务accepted/blocked宿主回执在父HTTP上下文与Pi持久消息逐字段一致，重开后无重复回执或推理，原始输入保持、私有根清理。legacy无receipt的output/error保持。旧3失败2通过的Native反例及两真实桌面红例均闭合，详情见F14an记录。当前Native差异64→63hunk，其余hunk内容均与已完整阅读基线一致；不是按差异数量关闭所有消费者。

更正上节child错误hook候选：child.ts实际import并在taskTools存在时调用preservePiToolStatus(session.agent)，只是没有inline afterToolCall。完整69行/4hunk已读：import移动、直接协议schema重导出路径（实际Node验证同一对象）、方法位置移动及本仓finally关闭liveSteering。共享helper与参考仅品牌注释差异，现有hook单元1项通过，但使用模拟agent，不声称真实Pi端到端错误验收。此处无缺失实现，不另造生产修复。证据见外部child-current-full.diff、child-schema-alias-proof.json、child-error-status-source-proof.json。

inventory-after-f14an.json与native-current-checkpoint.json已刷新；运行/构建/资源仍与main一致，审阅分支仅矩阵/计划及已有Team兼容验收。epoch0恢复团队usage覆盖、方案answer交易write/config屏障及其余完整消费者/资源/入口矩阵仍active；总goal未完成，无推送或发布。


## F14ao epoch0 旧团队用量覆盖闭合

F14ao四次分步提交以381368d3合本地main，最终94480e43；合并树36bcd618与4e1f22f8一致。main69项3.83s、类型/完整重建/凭据扫描、完整3真实桌面34.66s通过，无skip/flaky；8正常退出/5真实重启、生产指纹一致、源team/输入哈希保持、恢复0额外HTTP及私有根清理核对。实际Native旧Team/旧Bot缺legacy/partial的2失败2通过与两真实桌面业务红例闭合，新成员和既有epoch控制保持；旧Team后续真实Node NDJSON结算17已观测tokens，四字段旧历史下界仍保留，停止再恢复不丢。只调用已有markUsageHistoryLegacy，不改预算/回算历史用量。独立只读review无actionable；Bot后续执行及新桌面旧标签DOM未作本片覆盖，详见F14ao记录。

恢复入口与固定参考相同条件和行为，剩余一行差异仅空白格式。用同一git diff算法复核：当前63hunk中62个body与已读基线完全一致、恢复hunk剩余格式行已完整阅读；换用difflib曾使匹配算法变化，未用于最终hunk证明。native-current-checkpoint.json保存双方SHA和当前main。inventory-after-f14ao.json仍588 exact/267 changed/32 local-only/11 reference-only，仅定位字节差异，不作功能完成比例。

恢复历史用量pending关闭；接下来方案answer交易write/setConfigOption冻结门需要真实并发反例。setModel已有checkIdle双重保护不误判。其余Native本地增强的消费者分类，以及backend/operations/manager、资源/样式/构建/公开入口完整矩阵仍active，总goal未完成，无推送发布。


## F14ap 方案事务发送/配置门闭合

四次分步提交以672bfe11合本地main，最终a090b553，树a03af29d与e3a0b317一致。main5文件73项3.94s、类型/完整重建/凭据扫描及完整4真实桌面26.00s通过，无skip/flaky，生产指纹相同；8正常退出/4真正重开及私有根清理。Native自然await旧6失败1通过、两个真实public旧ok反例闭合：旧write制造新版本/1额外推理/Pi消息并令原批准conflict，旧config提前关闭方案期。两条参考门恢复；事务中明确拒绝/0额外HTTP/Pi保持，释放后实际批准/配置/发送正常，其他session保持，真实文件系统失败后可修复并重试，既有DAG验收及中断不重放回归通过。独立只读复核无actionable，详见F14ap记录。

桌面只在本例plans归档readFile原函数前设置可释放等待以稳定时序，真正answerPlan状态/持久化/IPC/Pi未替换；finally恢复原函数及ESM导出。无跨平台/外部模型服务结论。两处guard与固定参考逐字一致，原停止/回退/modelSelection检查仍在；setModel已有checkIdle保护保持。

native-current-full.diff当前1094行/63hunk；61个body与已读基线完全一致，另2个更新body已完整读取：配置门剩本地modelSelection防护，发送门剩本地停止保护及validateRouteMessage顺序。通过94480e43→当前main源码diff确认只新增2条方案门，未改其他逻辑。全部Native代码差异已读，尚余本地增强消费者分类，不能据此关闭完整Native或总goal。inventory-after-f14ap.json仍588 exact/267 changed/32 local-only/11 reference-only仅作字节定位。其余backend/operations/manager、完整样式/资源/构建/公开入口矩阵继续active，无推送发布。


## Native 当前63处差异的消费者分类完成

当前main a090b553的Native 1094行/63hunk已逐处读完，并按16组记录真实调用方和验证范围；外部native-current-consumer-classification.json逐hunk保存header/body SHA、分类、消费者/证据，不再只记“已读”。三段移动方法（taskFinalText、方案簿、runWithUsageObservation）正文完全相同，hasActiveChildren仅空白不同、hasPendingWork正文相同；源码比对只是辅助证据，未用压缩/输出一致代替完整阅读。三项task schema/function重导出实际Node验证同一binding。根Pi错误hook与共享helper在捕获变量改名后正文相同，child已有helper调用，保留现有布局。

| hunk | 保留或分类结论 | 当前消费者与验收 |
|---|---|---|
| 1–9、12–19、23、27–28、30、33–34、47–48、60 | import/方法/字段位置、类型、注释和格式；retire(undefined)本来无操作，启动失败仍按捕获owner回收 | 实际schema alias与移动正文证明；启动/观察者及用量合同 |
| 10、40、42、49–51、53、57、62 | 本地模型切换提交代次、SDK鉴权/flush/drainErrors/实际设置读回、终端/配置/方案/abort/stop屏障 | model-routing-lifecycle实际Native/SDK/NDJSON、晚lookup和auth/flush受控等待；不回退为参考旧路由实现 |
| 11、35–36、38、41 | 统一guarded Skill启动诊断；新观察者单独重放、同sink不重复；刷新不reset模型/消息/工具 | skill-retrieval-integration、skill-refresh、run-overview-observers |
| 20–22、58–59 | 参数复制、异步后重验scope/路径/取消；controlled science实际派发留在普通策略和来源采集门内 | task-scope、approved-plan；保留权限顺序与观测标签，不以元数据冒充执行 |
| 24–26 | 同样拒绝非allow与远端严格契约；存在诊断措辞差异 | Native→executor task_authorize→createTaskTools拒绝路径已追；未宣称错误文案逐字相同或多出子任务批准能力 |
| 29、32、39、61、63 | 当前scheduler/team/协调器身份、fresh消息解停/duplicate不撤销新stop、启动晚建协调器回收、内核清理原因；taskScope由自身finally释放 | science-team-progress/projection、orchestration、native-start-cancellation/cleanup、native-kernel-cleanup |
| 31、43 | F14ao恢复旧历史只剩空白；F14ap方案发送门现已存在，保留本地stop前置门 | 两片已合main并完成真实Electron/重开验收；native-stop-admission保持 |
| 37 | 根Pi工具错误钩子inline形态等价 | helper/inline正文与调用相同；不把mock hook单测说成新真实Pi错误端到端 |
| 44–46 | 文件存档先完成，再放inFlight并发cost/idle最终事件 | 额外两独立真实Native/Pi/bash/checkpoint/rewind案例通过；cost/idle后同inode/size/mtime的USER编辑被changed_after保留，恢复0文件，原输入保持 |
| 52 | 方法移动；live owner明确无当前team时不回读旧pointer；中止必须精确正数活动epoch | UI传state.epoch→backend→manager→Native已追；真实service的running/queued epoch测试，未冒称新Electron全链中止验收 |
| 54–56 | 批准与执行前校验冻结模型及physical path，异步版本核验后再查 | approved-plan的不可用冻结模型、模型目录变化、path别名/执行快照合同 |

本轮实际16文件88项5.08s通过，覆盖上述本地增强与调用方。另独立native-checkpoint-boundaries.mts两案例均通过，使用明确私有credentials/Skill根和localhost推理，真实Bash与Pi，没有运行会隐式取默认凭据的旧integration夹具；两个根finally删除，输入保持。这里没有新的Electron运行、生产代码或依赖变更，源码与main逐字相同。此前主功能切片已有各自Electron验收；本次只关闭当前Native差异分类，不将测试文件数量推为全产品覆盖。其余backend/manager/operations、App/样式/翻译及完整构建资源/公开命令矩阵与最终整体验收继续active，未推送发布。


## App 大段审阅检查点

当前App.tsx完整705行/43hunk（外部app-current-full.diff）已逐段读完1–705，不能把完整阅读当消费者分类结束。明确需验证：team更新仅setTeam而参考还为活动owner刷新listArtifacts。ArtifactCapture.recordTaskVersions会在版本记录后发artifactsChanged，但任务result/receipt和Team终态可能随后才结算；listArtifacts的projectAcceptedArtifacts读实际settled overview，因此前一较早刷新不必然替代后续team刷新。接下来独立分支验证实际团队宿主验收及UI产物列表自动更新、owner隔离和既有刷新generation围栏。

其他待追：resync后上下文读取、预览旧read失败未检查ticket、删除文件/目录时绝对预览路径归一、协作返回重置及provider/setup/editor/layout其余差异。部分只是品牌/位置/本地更强guard（如stable编辑上下文、首启等待、local tools active），需依消费者与真实验收分类，不能整体覆盖参考。app-current-checkpoint.json记录双方SHA、main身份及全量阅读范围；总goal仍active。


## F14aq 团队变更产物来源闭合与 App 剩余消费者

四次分步提交以462c0229合本地main，最终dad8fb73，树44a63d6b与99b2802f一致。main5文件38项3.89s、类型/完整重建/凭据扫描及完整3真实桌面15.63s通过，无skip/flaky；4正常退出/1真正重开、App与sync两个源码指纹一致及全部私有根清理。只将team分支补到固定参考的活动owner loadArtifacts，保留原请求代次/owner围栏。

决定性真实旧红例14.81s：批准DAG确有宿主版本产物，初始文件及最终成果本来可见，真正重开0新增请求；结束旧安排并通过public createBot/dispatchBotTask换新当前Team后，public listArtifacts已无taskArtifacts，旧UI仍有1个验收来源区域。修复后该区域0，文件预览仍在、输入/输出SHA及旧receipt完整字段保持。旁路记录原样Team/IPC结果，无事件/数据注入或传输故障。13条Team/旧3个查询仅作辅助诊断，不冒称其本身证明丢文件。普通Team无版本夹具及首次绿色JSON键顺序断言问题均独立保存，未算生产缺陷或弱化原UI门；对象深比较仍逐字段保持，独立只读复核及后续测试修正复核无问题，已查看旧/新截图。详见F14aq记录。

app-current-full.diff现在696行/42hunk，43→42只移除该Team刷新缺失hunk，其余body与已完整读过的基线完全相同；current checkpoint保存双方SHA与当前main。Native源码未变，63hunk/16组消费者分类继续成立，metadata刷新到当前main。

另两处“少调用/少catch”已追至真实helper：resyncSession成功恢复快照后本就return loadContextUsage，App少外层重复调用不是未刷新；loadProviders自身已有带generation的catch与fail，App少外层catch不是缺失错误处理。保留F14ae已验收的模型观测/恢复/Provider围栏，不新增重复请求。仍需独立验证预览旧失败ticket、绝对预览路径在文件/目录删除后的清空、协作返回重置、已有凭据时手动向导的服务目录，以及其余editor/setup/layout消费者。完整backend/manager/operations、样式/翻译/资源/构建/公开命令与最终整体矩阵保持active，总goal未完成，无推送发布。


## F14ar 手动重开向导目录闭合

已有凭据且完成/跳过引导的冷启动用户，手动打开向导时旧条件未触发目录读取。两项App红例与真实Electron红例（公共目录41个服务商，UI[]）确认；effect改为设置或可见向导，保留EcoAI四步/长期标记/凭据边界。4次提交以80c69c2d合本地main，最终收据65c1f4b6。main65项7.73s、类型/完整构建/凭据扫描、16真实桌面64.61s通过；25正常退出/9真正重开，目录与模型逐项匹配、私有配置和凭据SHA/标记保持、新用例0推理请求及全部私有根清理。独立复核唯一测试核验时序意见已修正，无剩余项。详见F14ar主记录及外部证据。

刷新898路径仍为588exact/267changed/32local-only/11reference-only；计数不是功能完成率。当前App688行42处差异：41个hunk正文继承此前完整阅读，一处新说明注释已完整读；旧目录effect行为差异已关闭。剩余预览迟到错误、绝对选择路径删除清理、协作返回复位及其他配置/编辑/布局消费者继续逐项核对，完整来源/功能/构建资源矩阵和总goal仍active，无推送发布。


## F14as 预览迟到错误与 F14at 验收布局修复闭合

F14as将openFile错误分支补同一读取票，匹配pinned参考。旧App两种选择均迟到提示的2红例、当前错误/旧成功2对照；实际Native/Pi生成文件、保全移动旧文件后的原宿主错误信封延迟交付，旧UI新预览仍提示1，当前错误仍提示1。最终旧红例1失败1对照通过。初期delivery夹具及重启落地/截断标题假设分列保存，不算业务缺陷；最终通过真实UI恢复原owner并重开文件，不称自动恢复选择。

完整回归发现旧main同样存在标题5.5px错位，独立重建实机控制及11px滚动条矩形测量确认。先以独立F14at分支补两个内部轨道样式，原1px门/全文/原生overflow/键盘均保留；main以9d4f0723合、a388dc4d收据，5真实桌面17.26s/5正常退出、中心0、实际键盘滚动与Enter展开/还原/关闭返回、类型/完整构建/凭据扫描和私有根清理通过。极窄标签可部分裁切边界记录，未冒称全按钮完整显示。此项是验收发现的既有布局修复，不伪称新增参考专属功能。

更新F14at基线后F14as原8项全部保留，外部计数从7纠正为8；4功能提交另有基线集成，以64150f11合main，最终0414fbbd。main相关63项7.38s、类型/完整构建/凭据扫描及8真实桌面32.11s通过，无skip/flaky；10正常退出/2真实重开，3生产指纹一致，旧错误0/当前1、真实预览、输入/保全旧文件/新文件SHA保持、恢复0新增推理及私有根全清。独立审查及基线更新复核无待改项，旧/新截图确认。见两个功能记录及外部f14as/f14at实际收据。

当前898来源候选仍588exact/267changed/32local-only/11reference-only，不是完成率。App679行41处剩余hunk正文均继承已完整阅读基线，迟到错误hunk移除；剩余绝对路径选择删除清理、协作返回及配置/编辑/布局消费者继续核对，Native源码保持。两个功能工作树归档，分支保留；完整来源/功能/构建资源矩阵与goal仍active，无推送发布。


## F14au 删除绝对路径预览清理闭合

合法files-memory.selected绝对路径由真实恢复readBrowserFile使用，删除路径是项目相对字符串；旧文件/目录成功后比较错位。App7项2失败5对照通过、真实Electron4项2失败2对照通过，磁盘已经实际移走且SHA保持但旧预览仍1。两个成功回调按参考归一化并补两根依赖，远端/失败/目录斜杠边界保持；合法持久化状态通过UI先生成、切owner后修改私有记录再真实恢复，未注入DOM。

4次提交以03645c5a合本地main，最终c2cc7010；main49项7.34s、类型/完整重建/凭据扫描及完整10真实桌面42.81s通过，无skip/flaky，16正常退出/6真实重开、3生产指纹一致。绝对文件/后代与相对选择清空、out2前缀/其他文件/失败保留；实际宿主守卫和私有rename内容SHA、重启后输入/目标缺失/keep可读/0推理及全部私有根清理。仅shell.trashItem出口适配为精确canonical拥有路径，系统废纸篓未用；不称Finder或跨平台验收。独立只读审查无待改项，旧/新截图确认。详见F14au记录与外部f14au收据。

当前App641行37处剩余hunk正文均继承完整阅读基线，4个删除比较/依赖差异已消除；继续协作返回和其他配置/编辑/布局消费者。898来源候选仍588exact/267changed/32local-only/11reference-only，不是完成率；完整来源/功能/构建资源矩阵和总goal active，无推送发布。


## F14av 普通子agent重入旧协作返回来源闭合

普通打开子agent回调缺参考的clear；专用RunOverview.openMember→TeamPanel.onView独立保留来源。旧App2失败1专用返回阳性通过，真实Native/Pi普通/展开两红例9.40s：专用返回已恢复原selected/记录tab/展开，再关坞从同target主chip重入后返回，清单0/旧协作台1，展开还旧dialog1。无origin/DOM人工注入。入口补一次clear，同步覆盖normal/team路由，不改专用回调。

4次提交以36a6fe02合本地main，最终cfbf6d19；main51项3.99s、类型/完整重建/凭据扫描及完整9真实桌面67.10s通过，无skip/flaky，13正常退出/4真实重开，3生产指纹相同。普通清单1/旧总览与模态0，专用恢复保留、盘上结果/README SHA/执行身份保持；完整原续问/焦点/长chip/锁等待/owner隔离与恢复组通过，协作截图外导出、私有根全清，独立静态审查无待改项，父任务查看红绿实机图。

最初“0全部推理”测量被正常空草稿400ms下一句建议打断，原始诊断和源码确认后保留默认场景与该功能，精确源system身份只分列此辅助请求，其余全部仍要求0新增；没有填草稿或关功能绕开。最终原始4→5→6，建议1/2、执行始终4，全部原始JSON与分类独立核对，不声称0全部推理。类型unknown包装修正已通过。见F14av完整记录、分列初期测量和最终main实际收据。

当前App633行36个剩余hunk正文均继承已完整阅读基线；已列出的普通重入差异消除，其他配置/编辑/布局消费者仍须完整归类与验证。898来源候选588exact/267changed/32local-only/11reference-only不作完成率；完整来源/功能/构建资源矩阵及总goal active，无推送发布。


## App 剩余36处消费者归类（F14aw实施前检查点）

固定main cfbf6d19的633行36个剩余hunk已逐个追消费者，外部app-current-consumer-classification.json记录每个hunk正文SHA与分类依据。停止输入和外部输入两个字段仍处于同一个对话回调对象，仅属性位置变化。参考向导起点仅初始化/重设welcome，无key调用入口，不能将未传initialStep误记为缺少补Key快捷入口。useStableCodeEditing提供同scope当前回调和跨scope旧回调拒绝，editStatus局部订阅保留。FilesView传入navigation时根来自directory；项目路径标签使用其projectPath，旧初始根仅为无navigation兼容入口。provider reload自身捕获且有generation；resyncSession自身返回context刷新。上述均不是缺少功能。

剩余确认缺口是showCodeEditor把受限默认像素宽保存为比例。1080视口默认显示受限336px，旧永久比例0.311111而非1/3；实际Electron拉宽1920后597px而非640px。较宽0.5偏好控制保留960px。独立F14aw分支实施中，真实App与Electron各1红1阳性通过，初次UI夹具version不满足64hex单独留存，不计业务红例。尚不记完成；完整运行时/资源/构建矩阵及总goal继续active。


## F14aw 默认展开比例与 App 剩余消费者闭合

4次分步提交以ff6f71fe合本地main，最终b564adb2；合并树49a29c9a一致。main75项5.74s、类型/完整构建/凭据扫描及6真实桌面23.38s通过，8正常退出/2真正重启，新两例默认640px/较宽960px、输入SHA保持/0模型请求和私有根全清。独立只读复核无待改项，父任务看红绿实机图；详见F14aw记录。App/UI指纹一致，Electron原始SHA不同，仅956处共享node_modules软链接相对前缀，精确归一后完全相同；原始差异/证明分列保存，未称三个原始指纹一致。工作树已归档且目录不存在，分支保留。

当前App629行36个剩余hunk已逐处消费者归类；F14aw单行源码替换与旧完整源码精确比较，其余字节不变，无未知新hunk。向导、停止/外部输入、编辑上下文、文件根、provider/resync、工具激活和启动壳的差异分类明确，并通过本轮75项相关测试及既有实机记录交叉核验。它关闭当前App差异本身的分类，不冒称整套UI和所有引用资源已全部验收。898路径仍588exact/267changed/32local-only/11reference-only，不是完成率。

## manager / operations / backend 当前差异消费者归类

固定main b564adb2，对比固定参考重新完整读取manager141行12hunk、operations106行7hunk、backend538行34hunk，逐hunk正文SHA/消费者和依据保存在三个current-consumer-classification.json。此前F14aj/ak等已关闭的业务缺口仍保持；本轮剩余差异中未确认新的缺失功能。

manager冷会话仅补保存模型元信息，不伪造usedTokens/contextWindow；rehome三个关闭门覆盖入队/出队/stop等待后并保留串行；其余路由变量、格式/品牌等价。operations的脚本协议从参考file-browser模块拆出，spread无交集；实际加载两仓协议235个操作名与全部mutating标记一致，逐项有效/无owner/多owner/未知字段及读写响应正负解析相同。参考Zod整数本就拒绝unsafe revision，显式MAX_SAFE不是新增能力；0/MAX_SAFE/溢出/负数/小数两仓实际结果相同。解析脚本与JSON留存，只证明列明字段，未冒称全部schema自动等价。

backend技能所有权/符号链接重验和旧格式、远端lstat部分计数、服务商异步代次/可用性选择、Bot发送能力与结构化receipt路径、输出锁身份、恢复team订阅快照/交接绑定、终端纯响应及readOnly脚本/打开/工具配置门均是既有本地保护，保留；源码只改格式的、诊断品牌和重排单列。通过现有24文件283测试（159+99+25；2.94s/5.34s/0.61s），包括实际私有FS/DB和xterm响应，不称本轮新增真实SFTP、外部模型、系统废纸篓或跨平台验收。完整构建/资源/剩余执行链与其他UI来源图继续审阅，总goal active，无推送发布。


## 科研执行链完整hunk阅读与待验证消费者

固定main b564adb2重新读取orchestration/store360行14hunk、service154行12hunk、subagent/executor257行18hunk、tool246行15hunk，共59处正文。execution-chain-checkpoint.json保存当前源码SHA、读区间和六类候选，尚不把完整阅读当成完整消费者/功能闭合。

前台subagent.render缺少宿主receipt分支，独立F14ax处理中：实际工具/Node子进程5红1无契约阳性；真实Electron/Native/Pi写入、只读和缺输入三红例13.39s，宿主accepted/blocked已落盘但父模型HTTP和Pi工具结果只有子模型原文/简短原因。初次单元夹具错将只读contract声明outputs，及isError可选false假设错误，单列修正后才计有效反例。未改其他执行链候选。

其他待分别追证：(1) prepareSubagentTask和executor.resume的epoch0历史用量标记缺参考调用，不能用已完成Team恢复F14ao替代普通子任务；(2) forced之后call/event缺两个防线，需真实缓冲子协议反例；(3) 非法observation当前被丢弃而参考明确失败，需真实子进程与合法/缺省对照；(4) contract说明、handoff具体来源引用说明短于参考，参数schema存在不等于实际模型说明完整；(5) store.update事件缺receipt，但settleRun保留，先查恢复读元消费者再判是否业务缺口。service本地close持久化错误和store严格恢复/原子入队等增强保留待分类；不因参考缺少它们而回退。

完整目标仍active；逐功能分支、本地合并与实机验收策略不变，无推送发布。


## F14ax 前台宿主回执闭合与当前执行链检查点

4次分步提交以ab94c3b5合本地main，最终b0454937，树ea1836c1与b6b73e5e一致。main93项2.65s、类型/完整重建/凭据扫描及10实际Electron/Native/Pi桌面50.05s通过，无skip/flaky，20正常code0退出/10真正重启。前台写入/只读阻断/缺输入三例实际HTTP父tool/Pi工具结果/宿主receipt逐字段一致，输入/产物SHA与唯一原工具历史、宿主结果重启保持，新三例重启0请求。红绿实机图已看，独立只读复核无待改项，功能工作树归档且目录不存在，分支保留。

首次整组旧后台两例raw0门失败，独立旧main b564源码/真实main产物一致控制仍两失败；完整请求均6→7，新增为精确且无tools的默认下一句建议。保留功能与空草稿，测试仅单列至多一次此辅助请求，其他新增请求仍0；最终后台执行5→5/raw6→7/辅助1，独立脚本从实际源码取system再复算。原始JSON、控制指纹和失败trace保存；未声称后台0全部请求。详见F14ax验收记录。

四执行源码与分支提交树相同、UI入口相同；runner预存App/主进程/UI入口指纹，执行源另外在不变树补核并如实标注范围。Electron原始SHA仅956处共享依赖相对前缀差异，精确归一后完全相同，不称原始hash一致。

execution-chain-checkpoint当前58hunk，前台render缺口已关闭；和旧源码精确比较只多已验收receipt行，其他三源SHA逐个确认不变。898来源候选仍588exact/267changed/32local-only/11reference-only，不作完成率。进一步追调用发现Native构造createSubagentOrchestration已在扫描旧meta时标记legacyHistory；因此不能仅凭prepareTask/executor两处缺调用就称普通Native启动恢复错误，须分别验证原始适配器/续问消费者。其余forced迟到协议、非法观测、工具说明和恢复事件回执消费者继续独立核对，完整矩阵和总goal active，无推送发布。


## 失败协议/未知用量候选的消费者更正

executor两处局部!forced虽比参考少，但其前的统一if(forced)解析门与参考相同。实际私有Node子进程把坏纠偏回执、授权call和进度event写入同一缓冲批：正常授权1/前后两条进度、失败授权0/仅失败前进度，两个自有进程均回收；forced-gate-closure.mts/json保存。首个脚本错用thinking.text而非schema要求delta，阳性被正确拒绝，修正后才计证明，未修改产品。既有steering/usage两组12项1.60s通过。

usage-observation明确测试非法usage仍保留有效任务结果，预算knownTokens0/unknownRuns1；本计划第4条要求保留既有未知用量降级。故缺参考的整体observation失败分支不当作待补功能，保留此本地可用性/诚实降级策略，不凭一行差异回退。原始适配器历史标记和工具说明仍待核对。

恢复事件receipt的调用已确认：subagent/orchestration旧meta恢复→store.update生成settled事件丢字段；进一步读取RunHistory又发现UI缺对应receipt展示行，正常settleRun已有状态也看不见。独立F14ay将事件与展示一并对齐，保留本地未记录耗时/RunUsage；Node/UI11项中9个有效失败2个无回执/不倒推对照，真实桌面正按任务记录tab验证当前与迁移历史。完整矩阵仍active。


## F14ay 当前与恢复历史验收状态闭合

4次提交以7c4b221b合main，最终e756749f；树a0181c9f与482f41f4一致。main85项3.39s、类型/完整重建/凭据扫描及9真实Electron/Native/Pi桌面50.58s通过，20正常code0退出/11真正重启，无skip/flaky。新两例当前/旧meta恢复UI各1，API事件accepted/blocked准确、原索引backup/meta/输入产物SHA和legacyHistory保持，各两次重启history/epoch/结果不重复。执行4→4/raw5→6/精确无工具辅助1，独立源码system重算与私有根全清；中英/三状态及无回执不倒推Node/UI控制通过。父任务看红绿图，独立只读复核无问题。

三个源/UI入口运行前指纹一致，原始bundle仅956共享依赖路径前缀差异，精确归一后字节一致。源连续性脚本确认相对b045仅store一属性、RunHistory一行及3英文词条这三个预期变换，其余运行/构建资源路径不变；工作树已归档且目录不存在，分支保留。首次未打开任务记录tab的隐藏详情夹具失败单列，实际业务红两例12.22s/9NodeUI红2对照另存，未用夹具失败充当反例。详见F14ay记录。

当前执行链仍58个已读hunk，恢复事件receipt已关闭；RunHistory缺显示消费者和英文词条也已一并覆盖。run-explanation剩余3hunk逐处归类：preflight通用措辞、未知耗时保留，以及无src调用的额外RunUsage导出。当前task-timeline只以compact调用RunActivity，不能把保留非compact耗时分支/未使用RunUsage说成已在实机渲染验证；可见旧用量降级由其他观测组件提供，F14ay实际legacyHistory与历史未覆盖提示保持。机器分类记录消费者/边界明确，未删除本地辅助导出。

898来源候选仍588exact/267changed/32local-only/11reference-only，不作完成率。原始子任务适配器历史边界、契约/handoff工具说明及其余执行链/UI/翻译/打包资源/公开入口完整图继续核对，总goal active，无推送发布。


## F14az 原始子任务启动冻结设置闭合

4次分步提交6c04f89d/8c1d906b/33ec315a/77210eef，以2b3e1092合本地main，最终4f42ed1e；合并树c335198e与分支一致。started重写meta时只补保留previous.settings一行，完整contract/scope/input versions保持，严格冲突/无效设置拒绝保持。真实原始工具Node与Pi各5场景均旧3失败2对照通过，新5通过；main90相关测试2.84s、真实Pi5项3.78s、类型/完整重建/凭据扫描及7真实桌面生产控制38.80s通过，无skip/flaky。Pi实际5个子进程含两次续问，冻结两例不宣告write且强制请求后无产物，fresh确实写入精确内容；冲突与无效对象0启动/0请求。桌面16正常code0退出/9真重启，旧索引backup/meta/输入产物SHA/legacyHistory与历史保持；迁移执行4→4/raw5→6/精确无工具辅助1独立复算，全部私有根清理。独立只读复核无待改项，功能工作树已归档且目录不存在，分支保留。

反例仅针对原始适配器；Native标准启动的扫描原本已恢复冻结设置，不冒称其冷启动存在同一缺陷。真实Pi工具与文件效果和Electron生产控制分别记录，未以模拟文件效果冒充Pi执行，也未声称F14az桌面红或外部模型遵从。运行前源/UI入口指纹一致；主进程/子进程原始bundle仅共享依赖相对前缀956/379处差异，精确归一后字节一致。详见F14az验收记录与外部f14az证据目录。

f14az-source-continuity.json确认相对e756只有这一行生产变换，其余运行/构建/资源路径不变。刷新898来源仍588exact/267changed/32local-only/11reference-only，不作完成率；执行链58hunk检查点与当前main同步。原始适配器历史用量下一步须用真实既有Pi transcript及新建/缺失索引协调器追证，不以手造meta或Native已保护路径下结论。契约/handoff实际模型工具说明、其余执行链消费者/UI/资源/构建公开入口完整矩阵继续，总goal active，无推送发布。


## F14ba 原始子任务历史用量闭合

4次分步提交7af2e39e/627c5b07/50aac31e/2b533c20，以00324e10合本地main，最终516961a2；合并树79d1a225与分支一致。按固定参考补prepareTask与executor显式resume两处legacyHistory标记及会话文件导入。Node旧2失败3对照；真实Pi先生成6行会话再建立空索引，raw续问/direct executor/同call重试旧3失败2tracked/fresh对照，均是缺标记而非执行失败。初始探针误指未构建audit dist的夹具错误已单列；业务红使用真实构建子进程，不冒充Native标准启动故障，后者原本已有扫描保护。

main109相关测试3.09s、类型/完整重建/凭据扫描、新真实Pi5项6.26s/9子进程和7实际Electron生产控制41.59s通过，无skip/flaky；16正常code0父退出/9真重启。三个旧路径标legacyHistory/4字段partial，但只计实际新轮12/8/knownTokens20/consumedRuns1，tracked24/16/40/2及fresh不误标，未补造旧token/计费。真实会话/原输入SHA保持，续问复用并带API旧输入、重试保留旧记录SHA；重新读取state不改文件且数值保持，私有根全清。桌面历史/receipt/原索引backup/meta/输入产物SHA保持，两迁移案例执行4→4/raw5→6/精确无工具辅助1独立复算，不称全部请求0。独立只读复核无待改项，未亲跑测试或检查截图；工作树已归档且目录不存在，分支保留。详见F14ba验收记录与外部证据目录。

源/UI入口与分支相同；原始主/子bundle仅956/379依赖相对前缀差异，精确归一后字节一致并保留原SHA。f14ba/source-continuity.json证明仅两处调用和导入精确变换，其余运行/构建/资源路径不变；store/service源SHA保持。当前执行链剩余57个已读hunk（store14/service12/executor17/tool14），更新完整diff与来源检查点；消费分类仍需完成，不把已读等同已闭合。

来源898候选仍588exact/267changed/32local-only/11reference-only，不作完成率。下一项核对实际注册给模型的contract/handoff工具说明，随后继续其余执行链/UI/翻译/资源/打包与公开命令全矩阵；保留本地未知usage降级和严格恢复等增强，总goal active，无推送发布。


## F14bb 实际模型工具说明闭合

4次提交d3f66977/8182f696/1ec90ea5/fbf97074，以27a28d42合本地main，最终2bdc271e；树7fdd3409与分支一致。只补固定参考contract默认只读/宿主验收/chain阻塞句，扩展完整handoff来源ID/历史引用边界，并保留“续问复用原快照”。实际Native→Pi→HTTP旧1红3.85s，10条新说明缺失，已有schema/来源工具/名册/复用控制通过；这不是10项能力缺失。main71相关测试2.91s、类型/完整重建/凭据扫描及同组7真实桌面34.37s通过，无skip/flaky，12正常code0父退出/5真重启。实际API全部11条说明存在；指定正文/路线/历史产物v2胶囊与真实只读Pi、已改写产物保持；五契约真实工具/文件/宿主receipt及重启序列化结果保持。未量化此组全部重启请求，不称0推理；localhost传输验收也不证明外部模型遵从。

独立只读复核无待改项，核对源码/实际API/运行证据与不同PID重启，未亲跑测试或检查截图。运行前后源/Native/UI入口保持；主/子bundle原始SHA不同仅956/379共享依赖相对前缀，精确归一后字节一致。source-continuity证明只有两段说明精确变换，其余运行/构建/资源路径不变；工作树已归档且目录不存在，分支保留，私有根全清。详见F14bb验收和外部证据。

898来源计数仍588exact/267changed/32local-only/11reference-only，不作完成率。执行链当前56个已读hunk（store14/service12/executor17/tool13），固定参考说明差距已关闭，后续继续完整消费者分类和其余UI/资源/构建公开入口。


## orchestration/store 当前14个差异的消费者分类

完整360行diff按1–100/101–200/201–290/291–360重新读取；源码SHA与516961a2/27a28d42/2bdc271e逐个一致。`orchestration-store-consumer-classification.json`保存14段header/行范围/hunk SHA/理由/消费者。只关闭这些当前差异，不将14段等同整个编排子系统或总目标完成。

| hunk | 分类与实际消费者 |
|---|---|
| 1 | 导入/类型/字段顺序。host task-contract重导出与protocol的TaskSettingsSchema/TaskReceiptSchema实际对象相同；Outcome/Child字段集保持。 |
| 2 | StateSchema别名移除及显式max-safe界。相同Zod ^4.6.7的int原已拒绝不安全整数，实际解析控制确认；构造/冷读/变更共用parser。 |
| 3 | messageIdentity同一哈希函数提到模块级；纠偏身份检查由构造移至共有校验，冷读和变更也受保护。 |
| 4 | 保留本地纯严格parser：owner/消息/事件/活动预算身份及计量检查，现有review/usage约束保持；重复检查无写入副作用。 |
| 5 | 构造委托parser后才恢复，OR条件/局部名重排；活动预算未知结算、纠偏/消息/审阅恢复保持。 |
| 6 | 清活动与recovered事件写入顺序调整，同一私有事务内，事件state显式interrupted，无中途发布。 |
| 7 | 空行。 |
| 8 | settleRun中预算charge和克隆的子用量汇总对同一observation分别运算，状态对象独立，同一change全成或不发布；结果/epoch/receipt保持。 |
| 9 | 空行。 |
| 10 | register中child.id与输入id相同；legacy/task/handoff方法在此删行与hunk12搬入配对，不是方法丢失。 |
| 11 | update事件类型的局部变量改内联条件，值相同；F14ay当前patch receipt仍在，不回填旧历史。 |
| 12 | legacy用量和bindTask原样搬移。bindHandoff新绑定经完整ChildSchema校验，已有不同绑定拒绝；本地额外更新时间/返回克隆，唯一生产调用prepareSubagentTask不使用返回值。 |
| 13 | 保留本地原子入队/解除暂停：Mailbox.send给resumeChild=true，新消息与pause复位一次提交；重复请求在变更前返回，不唤醒停止队列。真实“持久入队后崩溃”Node控制恢复仅执行一次。 |
| 14 | 私有messageIdentity委托同一函数；全部change在0600临时文件/rename和内存发布前做完整严格解析，磁盘失败不发布，保留增强。 |

当前main跑10组110既有隔离Node控制2.87s通过，涵盖store/冷读/消息/预算/用量/纠偏/观测/事件/冻结绑定/历史receipt；额外实际schema对象身份与Zod安全整数控制均真。冷读错误消息身份拒绝且文件字节不变、构造恢复、磁盘提交失败不发布、暂停/重复/原子崩溃恢复等代表案例源码已核对。不声称新穷举模糊测试、所有文件系统故障或跨平台验收；本轮无产品修改。store14当前差异消费者分类闭合，service12/executor17/tool13共42段及其他完整来源矩阵继续，goal active，无推送发布。


## service / executor / tool 当前42段消费者分类闭合

三份完整当前diff已逐段重读：service154行12段、executor249行17段、tool222行13段。与检查点/当前main2bdc271e源SHA逐个相同；外部同名`*-consumer-classification.json`记录每段header/行范围/hunk SHA、具体区别和调用方，`execution-chain-current-consumer-classification.json`汇总四源56段。此处关闭当前执行链差异，不等于其他运行、UI、资源或公开入口已完成。

| 文件与hunk | 分类及实际消费者 |
|---|---|
| service 1/3/4/6/7 | 导入、预算timer字段位置、空行及取消分支内联；相同字段和排队移除/活动取消观察门保持。 |
| service 5/8 | controlPhase方法搬移，不是缺失；实际liveRunOverview/纠偏观察仍区分queued/running/stopping/drained。 |
| service 2/9/10/12 | 保留本地统一持久化错误报告：纠偏与外层begin/settle/enforce失败在run拒绝后，close等待排空再聚合报告。work自身异常仍由内部catch转为失败outcome，不混同文件持久化异常。 |
| service 11 | 每次派单后重新核对逐项预算，enforceBudget对各自reviewAdmission判定；不能回退成普通run耗尽时一并取消受保护review。已有审阅预留/降低limits控制保持。 |
| executor 1/3/5/6/7/10/16/17 | 导入/注释/合法回调类型及字段、对象空格顺序；supportsSteering与远端禁用等门保持。 |
| executor 2 | 本地导出包装仍调用同一killOwnedProcessTree；实际executor中止/超时/协议失败与team runner只调用函数，不依赖函数对象身份。 |
| executor 4/8/9 | 保留taskSettingsOf、准备后克隆及排队后只读复核；store/meta/scope或handoff变更在spawn前失败，不维修变动记录、不扩大权限。 |
| executor 11/12 | 与参考相同的前置forced早门已先返回，后续call/event缺重复!forced不构成缺口。此前真实缓冲Node证据正常授权1/前后进度、失败授权0/仅前进度且自有进程回收，门未改变。 |
| executor 13 | 按原计划第4条保留非法usage降级：有效任务结果不因坏观测整体失败，但当前用量记未知；既有预算测试确认不捏造已知数值。 |
| executor 14 | taskTrace证据投影从tool移入executor，并保留合法诊断；生产child-task成功只有真实evidence、独立trace只在失败给出，因此生产meta仍有同一有界投影。可选替代child诊断不是验收依据；宿主契约检查仍使用evidence/真实文件。 |
| executor 15 | 两个生产构造点每轮复制opts.context，provider/model成为数据值；route取值到spec写入之间无异步切换，独立model覆盖优先级相同。handoffPrompt只是空格变化，不丢快照。 |
| tool 1/2/3/4/5/6/13 | 导入/类型搬移、schema对象键顺序或空格；全部字段仍在，F14bb真实HTTP schema/名册对照通过。 |
| tool 7/8/9/11/12 | 保留准备前元数据落盘、只读绑定复核、请求克隆与全批契约预解析。合法单项/并行/链参数不变；顶层批任务契约不再被忽略，排队期间外部变更和别名修改不能放宽冻结范围。foreground/follow-up控制门相同。 |
| tool 10 | 实际Pi成功诊断已由executor证据投影到r.trace，metadata消费位置迁移；失败诊断只用于解释，不生成accepted outputs/receipt。 |

本轮18组187既有隔离Node控制3.11s通过，包括service/预算/纠偏/总览、普通执行、契约/恢复/工具门、冻结交接/版本、用量降级/前台回执及F14az/ba边界。没有新增产品或测试源码，也未把旧实机验收冒称本轮重跑；F14az/ba具体真实Pi、F14bb实际API及七桌面证据按各自范围引用。只判这些当前差异与实际生产调用方，不宣称任意外部factory副作用或所有平台都等价。

补做私有真实文件系统反例：工作执行完毕前把自有orchestration目录备份，并以文件阻挡mkdir，实际settleRun报EEXIST。run拒绝、service已排空、close聚合同一个错误，原索引备份SHA不变；内存最后提交状态仍running，未伪报completed。正常对照完成且close成功。`service-close-persistence-probe.mts/json/log`保留命令及效果，两个自有根finally清理；这是实际宿主service/FS控制，不是Pi场景。由此保留更完整的关闭错误报告，而非为了字节靠齐删除。

四源当前56段消费者已分类闭合，既有F14ax/ay/az/ba/bb真实差距保持已验收；完整来源矩阵仍active。下一步依据来源SHA和既有分类证据刷新剩余消费者队列，再核对未关闭的UI/编辑器/内核与资源、打包公开入口；不以行数或模块数作总目标完成率。


## 当前消费者证据队列与旧模型快照pending更正

`refresh-consumer-queue.py`按固定参考与当前main2bdc271e重新验证898路径的双方SHA，并将已保存记录关联到当前源码。小文件早期审阅按各自runtimeBase取Git原文复算SHA，仅保留其“差异已读”依据，不自动当作全消费者闭合。首次索引发现state/index一项旧记录后源码变过；进一步追实际来源后已更正，详见下段。

当前索引：588路径逐字节相同（仍非整体运行/打包验收），20路径有当前SHA匹配的明确差异消费者记录，133路径的完整差异审阅仍需独立判消费者闭包，157路径需补当前索引或继续审阅。数字是证据记录状态，不是功能数或完成率；157内也包含本文件已经叙述过、尚未转为当前机器记录的checkpoint/delivery等，不能因此重复开发已验收功能。`current-consumer-queue.json/log`列出逐路径来源、旧审阅base、当前hash和剩余定位队列。

state/index当前5段完整差异已核对：导入重排；本地额外failedDrafts导出与附件清理；resetAllState少showHome只影响当前测试辅助函数，src/scripts/e2e没有其调用，不能冒称已在实际App执行此分支，也不把未调用辅助差异当首页缺失。真正App首页导航沿用App/app-page，App完整消费者审阅已闭合。现有sessionModelSnapshotWriter已重新导出，由App、sync与bots实际调用；旧8fcc2b81的pending不是当前事实。

catalog当前仅1段：TaskArtifact[]比参考readonly TaskArtifact[]类型更宽，不能称类型完全相同；当前artifact-list/artifacts/plan-card仅遍历、filter/some/map，不在原数组原地写入，运行字段未变。两份完整源码与已验收F14ae main a022e707逐字节相同，源SHA已保存；因此先前模型snapshot闭合证据可按明确范围引用，不声称本轮重跑其10桌面。当前另跑7组52既有UI控制3.69s通过，覆盖状态、模型观测围栏、侧栏重同步、路由恢复、产物刷新/任务/团队清单；无产品源码修改。`state-index-current-consumer-classification.json`与`catalog-current-consumer-classification.json`逐段保存SHA/分类/消费者。完整矩阵继续active，无推送发布。


## F14bc 终端英文界面实际缺口闭合

实际导入EN对象先比较3180/3122词条：3069公共键中3061值相同，缺53参考键不等同53功能缺口。继续追当前调用确认terminal-conversation-actions/find共14唯一词条/15单引号调用确实缺译；旧扫描只认双引号。首次用正则读取字典漏掉本仓单引号定义，21假阳性经实际对象剔除另存，不当作缺失；词条和参考品牌/旧建议文案的其余差异仍需消费者分类。

7次分步提交06a3902d/81135f54/82dd6724/c1025433/56961fe7/16210fe9/f9ec5800，以539c91c9合本地main，最终7bb06cb0；合并树1d1b26e7与分支一致。生产仅补14条EN，原3180键和值全部保持；测试扫描补静态单双引号及安全转义，未改终端搜索/导出/IPC/数据逻辑。有效组件/扫描旧3红12对照1.50s、真实两业务旧2红8.24s：搜索/草稿/绑定导出已完成，英文chrome仍中文。初始样例语法、English首页未进入工作台和RTL选项类型错误分别单列，不充当业务红。

main15相关UI2.51s、类型/完整重建/凭据扫描及5实际Electron/PTY/Native/CLI桌面19.38s通过，无skip/flaky，5正常code0父退出、无App重启验收声明。Normal英文查找/无结果/导航/关闭、0API与未执行草稿文件缺失保持；Agent仅1用户轮次/1模型请求，实际导出当前绑定会话含用户正文和最后回复、不含草稿，物理路径自有且副本SHA核对。中文三场景/切模式/关闭重开终端保持。原Normal Ctrl+R首次绿色失败在旧main相同隔离profile重现28.13s；显式私有Emacs profile后旧main原断言3.27s通过，完整组保留同一强断言，不改产品键盘逻辑。静态Ctrl+R绑定探针前后相同，未误称已证明单独绑定改变。私有HISTFILE/ZDOTDIR及根全清，旧对照和失败trace保存。

父任务看过有效红/绿No matches与导出提示截图，无裁剪；用户/模型正文、Shell/CLI内部中文按原边界不翻，不声称整个CLI英文。独立只读复核无待改项；EN/两组件/UI入口与分支一致，387 UI资产逐字节同，原主/子bundle仅956/379共享依赖前缀差异精确归一后同，运行前后指纹保持。工作树已归档且目录不存在，分支保留。详见F14bc验收及外部证据。

刷新898来源计数仍588exact/267changed/32local-only/11reference-only，不作完成率；执行链四源SHA保持、56段消费者检查点主版本同步7bb06cb0。当前词典3194键/参考3122、3074公共键中3066同值、48参考缺键/120本地额外/8公共译文差异，`translation-after-f14bc-*`另存；原3180基线字典未覆盖。current-consumer-queue按新inventory刷新，20/133/157等证据索引状态保持，不自动将EN完整文件或其它UI/内核/资源/打包公开入口标完成。总goal active，无推送发布。


## 英文词典与编辑器当前消费者闭合（2026-12-05）

本轮无产品或测试源码修改。当前 EN `84a04608…` 的完整正文经严格字符串记录语法消费：3194 个唯一键；固定参考 3122 键，共同3074/相同3066，8项译文措辞等价，双方全部数字占位符集合保持。48个参考独有键、120个本仓独有键逐项阅读并索引当前生产位置；不是用行数或正则扫描结果代替运行验收。

| 参考独有键 | 当前消费者结论 |
|---|---|
| 20项品牌文字 | 对应 EcoAI 键和实际调用点全部存在；欢迎页与通知的产品拼写保持本仓身份。 |
| 19项旧建议文案 | 只来自参考旧 `orchestration-advice-copy.ts`；固定提交 src/scripts 没有该模块的调用方。现用 `orchestration-advisor.tsx` 只有品牌一段差异，结构化安排/来源确认接线保留；核心 mode-advice 与 F14t公开评测证据仍适用。 |
| 跳过/首页两句/执行前核验/工具浏览，共5项 | 分别为已验收的保持当前页面跳过、打开配置向导、通用执行前核验与区分工具选择的现用文案，并非缺失入口。 |
| 4项旧技能守卫 | 保留本仓嵌套包与根目录旧 `.md` 支持、普通路径/符号链接拒绝、发现后再次核验和附原因的错误；不恢复参考较窄的 SKILL.md-only 限制。 |

技能错误边界特别核实：`packageFile` 的“技能文件浏览不读取符号链接”在双方都仍是辅助函数原始错误，经 `skillAction` 包成“技能操作失败：{0}”。当前 `tf` 只翻外层模板、不递归翻参数；参考词典有这一键，也不会改变同一辅助函数路径的结果。私有真实 backend→WorkbenchServer→WorkbenchClientError 探针证明正常定义可读、包内链接被拒、英文结果仍含中文原因、中文保持、定义/外部哨兵SHA不变、根 finally 删除。不能称所有技能错误已完全英文；该共有边界不作为新增追平缺口，也不凭空增加孤儿词条。参考 manifest 守卫在外层再次包装，当前由更强 ownedSkillManifest 取代。

`translation-current-consumer-classification.json` 保存全部48/120/8的分类、定位、当前/固定参考SHA、静态字面量与占位符证明；`translation-skill-error-probe.mts/json/log` 保存实际宿主证明。当前6组70项UI（7.45s）和4组39项Node（7.73s）通过，覆盖词典/故障载荷/已装技能/发现/引导/工具/自动安排/发现后所有权再验证。没有新增 Electron 或外部模型验收声明。

编辑器完整7段差异全部闭合：导入与窗口store级history数据缓存、精确多行输入、语言Compartment与panel订阅、同文本且同reloadRevision才恢复history、effect顺序、稳定输出header；App lazy挂载继续传当前scope/store/cells/linked-script与内核中断，不隐式运行或保存。当前完整 `code-editor.tsx` 与 F09 已验收 main `402df928` 逐字节相同；F07/F08/F09真实键盘/撤销、Python/R、图库证据按原范围引用，本轮不冒称重跑。当前11组151项UI（4.17s）通过，覆盖编辑器/状态/输入历史/语言扩展/补全/AI差异/图库。`editor-current-consumer-classification.json` 保存7段与SHA；advisor1段、local-tools2段另有完整消费者记录。这四份文件仅关闭自身差异与调用点，完整来源矩阵仍 active。

### 固定参考的读取方式

本轮发现 DAWN 工作区已推进至 `6c487f01`，比既定 `f8f0caab` 多4个提交。最初词典静态证明的参考源断言因此失败，完整错误日志保存在 `translation-current-classification-reference-drift-error.log`，不算业务失败。改为从固定 Git 对象读取，未切换、回退或写入参考工作区；另外8个当轮检查来源与固定提交字节相同，词典已重新核验。`reference-head-change-20261205.json` 保存逐文件SHA。

外部 inventory/consumer-queue 脚本现通过固定提交的 `ls-tree`/`cat-file --batch` 读取完整来源，避免参考工作区后续开发污染审计。刷新后的898行（双方SHA/存在性/分类）与上一份固定基线清单逐行相同；仍为588字节相同、267差异、32本仓独有、11参考独有。队列当前24份路径有明确消费者记录、131份仅当前完整差异阅读、155份尚需补当前索引/消费者证据；这些不是功能数、缺口数或完成百分比。新增4个参考提交另记为后续增量，当前全矩阵先对既定基线收口，不静默混入其UI变化。

证据：`inventory-after-translation-closure.json`、`current-consumer-queue.json`、`fixed_reference.py`、刷新脚本及其原版备份。外部文件不写入正式App配置/凭据/研究数据；没有推送或发布。下一组继续内核/文件视图/其余UI与资源、打包公开入口。


本轮检查点已由 `bf81b371` 经 `4348460a` 合本地main，独立只读复核无Critical/Important/Minor。main22文件264项（8.93s）、类型与凭据扫描通过；实际宿主探针再次证明可读/链接拒绝/共有诊断参数边界、文件SHA保持和私有根清理。合并只带入上述审计文档与此前已独立复核的4例Team NDJSON兼容测试；产品/构建/资源Git树与合并前完全相同，所以未重建或新增Electron验收声明。`audit-checkpoint-main-integration.json` 保存精确tree证明与复验范围。审计分支继续保留；完整矩阵与goal active，无推送发布。


## 内核、文件视图与外部终端当前消费者闭合（2026-12-05）

本轮产品和测试源码均未改动。15份来源的完整51段差异已逐段分类，完整源码分别与已验收的F14s `7face382`、F14c `78ad9e92`、F14n `2f160699`、F14b `b3a8fc8f` 一致；每份当前/固定参考SHA、完整diff、对应历史提交和实际生产消费模块保存于 `kernel-files-cli-terminal-consumer-classification.json`。

| 来源 | 当前差异与消费者 |
|---|---|
| kernel/channel、local-connection | 9段启动差异及35行本仓辅助模块：五个OS分配端口一起临时保留、私有连接文件、退出/启动失败清理；串行启动和最多3次显式bind冲突重试保持。kernel_info重问只改新msg_id，不重发分析。runtime/kernel本地启动和远端attach分别核对，远端不走本地分配器。 |
| kernel/outputs、runtime/kernel | JSON数组/scalar转换仅注释差异；掉线stop的本仓分支同步撤销claim/隧道并发abandoned，明确远端未确认停止。挂载层收集失败而非假报远端已杀；迟到接回不装回。 |
| spike:d、spawnteract声明 | 公共spike入口仍指向原源码，仅Q2说明变化；同步launchSpecFromConnectionInfo声明是增量，与已装库真实export/实现及channel调用一致，旧launchSpec签名保留。本轮未执行整个spike:d，不把此差异闭合当全部公开命令验收。 |
| ui/files（8段） | 子项使用返回的canonical listing.path；短窗按自然chrome/实际目录行/工具栏及预览占位测量，必要时传输外层滚动；观察稳定file-tree-box覆盖异步搜索空→结果。App继续传owner范围的读/搜/修改，data-tight由现有CSS消费。 |
| terminal/control、commands、replies、request、screen（14段） | PS/路径标准化、内部24k逻辑提示符、审批后前台程序再查、严格完整且4096以内回复直通，混合/未知输入仍归人接回；公开snapshot剔除内部prompt字段。PS Base64/内层return/parse/final $?唯一回执和原变量范围保护、EcoAI命令及dawn兼容标记保持。 |
| runtime/cli/runtime、claude、process（15段） | Live/epoch/child身份围栏、停止/中断排空期间准入关闭、重叠收尾共享、失败保留资源可重试、真实close后唯一退出；Claude换模型串行且排空成功才提交，失败保留原模型，新输入等待完整提交。实际wiring的家族选择/thread落库和driver工厂均核对。 |

当前8文件128项Node（2.10s）覆盖内核channel/输出/端口/失败清理及模拟远端接回/挂载；10文件87项UI（3.24s）覆盖canonical路径、导航/记忆、预览及传输；15文件165项Node（3.28s）覆盖CLI真实私有Node子进程/故障注入与终端headless控制。总33文件380项通过，无新增测试。日志分别为 `kernel-family-current-controls.log`、`files-family-current-controls.log`、`cli-terminal-family-current-controls.log`。这些当前控制不是新增真实Jupyter、SSH服务器、PowerShell引擎、Electron或已登录Claude/Codex验收；相应F14b/c/n/s实测按原范围引用，Windows ConPTY/WinPS5.1未实跑的限制保持。

## 19份仅注释/格式差异的当前引用闭合

完整重新阅读gateway、capture、output-locks、credential-handoff、standard-pipes、orchestration/protocol tool-record、collaboration-outcome、transfer-io、ACP launch、pi-tool-status、provenance、stuck-guard、tool-output、schema、footer-rows、ime、session-tabs、workbench/events的全部当前差异，只有注释/空行/类型空白；当前字节与此前完整阅读的各自基线也一致，未更改协议字段、迁移SQL或运行语句。

另外用esbuild解析当前src/scripts/spikes共745个入口的非bundle输出imports（write:false、未落生成文件），取得2061条字面路径引用定位；19份均有当前直接消费者。例：gateway/capture来自wiring、credential-handoff/standard-pipes来自main、tool-record来自child/宿主记录、transfer-io来自远端读写/传输、运行时守卫来自Native、schema来自CLI/wiring、footer来自views、tabs来自App，IME实际15个界面调用模块也保留。类型专用导入会被擦除、任意计算动态导入不包含，因此这份图只证明所列解析后字面引用，不是整个包/运行调用图。

在完整diff阅读基础上，19份双方移除注释/空白后的编译JS相同，作为辅助证据；不以编译相同替代类型/消费者审阅。首轮普通transform保留class内JSDoc导致capture比较失败，原日志单列 `comment-consumer-emission-retained-jsdoc-error.log`，随后明确使用minifyWhitespace、legalComments:none归一化，未启用minifySyntax或改产品。`comment-current-consumer-classification.json`保存逐文件SHA、旧阅读基线/理由、相同JS SHA和入/出引用；`current-emitted-literal-import-graph.json`记录解析范围，warnings为空。

以上34份当前来源差异及消费者已索引；完整898行仍是588字节相同、267差异、32本仓独有、11参考独有。当前证据队列58份明确消费者记录、103份仅完整差异阅读、149份待补当前消费者/索引，均不是功能数或完成率。checkpoint/delivery等已有叙述证据仍需补当前索引，不因索引空白重写功能；其余UI/资源/打包公开入口和新增参考4提交的后续增量继续，完整goal active。无推送发布，正式App配置/凭据/数据未作测试材料。


本轮34来源消费者检查点由 `c0ba32d7` 经 `396562a1` 合本地main，独立只读复核无Critical/Important/Minor。类型与凭据扫描通过；合并前后只有三份文档变化，全部产品/测试/构建/资源/配置文件与运行33文件380项时完全相同，故没有重复测试、构建或新增Electron运行声明。精确提交/变更路径/边界见 `kernel-files-cli-audit-main-integration.json`；审计分支继续保留，完整goal active，无推送发布。


## F14bd 交付副本变化的非阻塞修复闭合

复读checkpoint624段落diff及delivery完整差异时，确认本仓copy校验在模型返回后遭FIFO替换会卡在fstat前的同步open。已独立codex/delivery-copy-nonblocking分支完成实际子进程1红1正、唯一copy open加NONBLOCK、115相关/6真实Electron与main复验、独立只读复核并合main aa46d3ea，验收及源/构建/输入SHA/退出/清理证据见F14bd。保留原更强SHA/mtime/ctime/大小/链接守卫，不回退到参考stat-only；其他读取调用未扩大改动。工作树已归档。checkpoint28hunk仍与旧0d69940d完整源码相同，当前消费者逐项索引继续；delivery/service当前相对旧源仅再多这一非阻塞标志，参考helper内联布局保持。完整矩阵和goal active，无推送发布。


## checkpoint / delivery 当前消费者闭合与长回执功能修复

`checkpoint-delivery-current-consumer-classification.json` 将四份当前来源与消费者补入索引：checkpoint 全 28 hunk 保留 SHA/模式一致性、异步同 fd 散列、首个 await 前的哈希与 reflink 锚点、同步 4MiB/25ms 预算、单文件 50MiB/总计 2GiB、raw/已批准计划排除、COW 失败不普通复制、归档 SHA 校验、rename 前最终同步散列、并发新增/删除及跨重开 userChanged。当前完整源码仍与已读 `0d69940d` 相同；未将最终校验称为操作系统原子 CAS。实际入链包含 Native 构造/preview/rewind、SessionManager 分派与 backend 错误映射。

交付 service 完整 4 hunk 除已验收 F14bd 的唯一 NONBLOCK open 外与原已读来源相同；verify 的 1 hunk 只有 helper/type 导入来源与排版。参考独有 files.ts 的两个完整 helper 函数在本仓 service 中逐字相同，公共 service 导出名保留，延后调用不提前访问 ESM 循环初始化。该参考独有文件本仓 SHA 为 null，未伪造为存在文件。前置 checkpoint/delivery 11 文件 152 项 2.57s 与 F14bd main 后置 12 文件 115 项 5.10s/6 次实际桌面验证分别记账，不相加当一轮测试。

`views-styles-current-consumer-classification.json` 登记 views 全 38 hunk、styles 全 23 hunk 的当前阅读与实际消费者。views 整个文件与已接受 main `7bb06cb0` 逐字相同；此前 styles 也整文件相同，之后仅增加 F14be 两条样式规则及一行注释，已用精确移除还原证明。对照保留 EcoAI 品牌、项目/任务选择、latest committed callback、按会话附件与失败恢复、linked-script 恢复、真实 scrollbar gutter、输入 locale/文本指纹、首页工作区意图和本地布局增强。原 PostCSS 与最终属性投影只保留为修复前定位记录，不升级成当前 cascade/视觉等价证据。

这轮审阅发现长纠偏回执实际挤压转录并裁剪续问，已独立分支完成 F14be：旧源码两种窗口 2 红、参考 cap 1 红 1 绿，适应矮窗口修复后 201 相关 UI 与真实纠偏/轮次/布局验收、独立只读审查和 main 复验通过。main 合并 `8308a346`、验收文档 `946ad96c`；具体像素、输入/构建 SHA、退出与清理边界见 F14be。工作树已由工具归档且路径不存在，分支保留。

源码阅读阶段另运行 18 文件 241 项 UI（7.75s）及 15 例真实 Electron（33.77s）：首页/项目进入、composer sizing/single-row/send-recovery，保存的旧输入 SHA 与当前已接受前置来源逐个吻合；新增的子任务样式由 F14be 的当前实际用例覆盖，未将 15 例称为本次 main 重跑。该运行的私有根已清除。

最新固定参考 inventory 仍为 898 路径：588 字节相同、267 差异、32 本仓独有、11 参考独有。当前生成的证据队列为 64 份明确当前消费者记录、103 份仅完整差异阅读、143 份待补消费者索引。数字只是来源证据分层，不是功能数量或完成率。剩余优先项为 electron/main、浏览器会话、wiring 等公开入口/运行链，以及固定基线之外另记的四个新参考提交；完整 goal active。无推送、发布或正式 App 数据变动。


## 启动、安装身份与浏览器生命周期的当前消费者检查点

`electron-browser-current-consumer-classification.json` 关闭七份来源的当前差异/消费者索引：main 14 hunk、wiring 10 hunk、browser/session 4 hunk，及本仓 installation-id、onboarding-installation-state、product-identity 三份完整实现与参考独有 onboarding-installation 完整 helper。六份本仓完整源码均与已接受 main `7bb06cb0` 相同；参考独有 helper 本仓 SHA 为 null。未把源码位置不同当作缺功能，也未新增闲置参考模块。

实际调用链核对：main 早期保留旧加密身份/显式 user-data-dir、ready 后显示 EcoAI；安装标识经 additionalArguments/preload 暴露，界面仍按用户长期保留引导接受状态。物理安装身份和成功换包后的 scope 接续由本仓两 helper 承担；wiring 将回调交给本机安装器，只有 await 换包成功后才调用，失败不预设接续标记。NSIS 资源标记位置、便携文件与 mac translocation 来源在 fixture 层检查，本轮未执行原生 Windows/Linux 安装器或替换正式 App。

browserTools 经 NativeRuntime 按会话装配，open/read/act/artifact/tabs/close 均调用同一 session 层；后台 browserObserve/browserFrame 连接 App/web/AgentBrowserPane，旁观不隐式启动。保留单次共享启动、关闭去重、generation 拒绝晚到 launch/newPage/navigation、关后重开及按会话的活跃页/切换/关闭隔离。main/wiring 的 graceful gate 仍实际包括 pending starts、native work、MCP、PTY、内核及传输，不因旧注释缩写而漏读实际表达式。

当前 14 文件 158 项通过、1 项条件跳过（12.78s）；其中真实本机浏览器 open/snapshot/elements/type/click/eval/screenshot/frame 与双会话隔离 5 项全部运行通过。首轮缺 DAWN_FAKE_SSH_PYTHON，远端探测/执行用例跳过；随后显式 `/usr/bin/python3` 并隔离 Jupyter/IPython/runtime/cache 补跑 wiring：51 项通过（12.49s），真实探测与 ipykernel 执行通过，仅反向的“没设 PY”提示用例跳过。这是重叠补跑，不相加为不同测试。外部运行器最初过严拒绝全部条件跳过，及报告读取器误按 pending 而非 skipped 字段检查的两次校验错误已单列；不是产品失败，也没有改测试来隐藏跳过。

当前 9 例真实 Electron 通过（53.37s）：浏览器插件开关持久/工具实际装配/旁观空态、四类引导启动/重开/跨安装接受迁移、更新下载与忽略持久；实际共 16 次正常 App 启动（含重开），exit code 0/signal null，无 shutdown 超时/失败/回退。更新发布源为 localhost、换包为私有标记，下载/校验/落盘真实；凭据仅私有 profile、mock keychain 和合成内容。已抽看未配置启动截图，所有私有根最终移除。

测试前确认 F14be 已验收 main 的 Electron/CLI bundle 与完整 587 个 UI 文件 SHA 未变，因此直接验证当前构建，不新增重建声明。启动/导航 generation 竞态由受控测试覆盖，5 项真实浏览器测试不冒充延迟真实启动竞态；开发构建桌面不冒充已安装 App 或跨平台验收。生成队列现为 71 当前消费者、103 仅差异阅读、136 待补消费者、588 字节相同，共 898 来源；不解释为功能完成率。继续 subagent orchestration、ACP 工具与下载等运行/公开入口，完整 goal active，无推送发布。


## 子任务适配、ACP 工具与下载的当前消费者检查点

`subagent-acp-download-current-consumer-classification.json` 补三来源共 13 hunk：subagent/orchestration 3、acp/tools 8、update/下载 2。三份整体源码均与已接受 main `7bb06cb0` 相同。

子任务适配只修复从未接收消息的空 epoch0 identity，不替换已有执行/结果/消息、meta 或转录；捕获失败重试同样要求没有 handoff/messages/运行目录。已逐项核对本仓 start 的 handoff→contract 参数顺序、orchestration/tools 类型与真实调用保持一致；TaskSettings/Receipt/Trace/Observation 的导入/重导出和结果验证保留。续问的 evidence→trace 转换已在 SubagentExecutor 返回时完成，适配层直接转发 result.trace，不因删去重复转换而丢失轨迹。

ACP 全差异是说明注释和品牌文案，兼容 dawn_* 标识/schema 保留；wiring 的工具清单/建调用连接真实 gateway/MCP，成功/失败均落 acp_tool 账，技能读取附内容 SHA。下载保留本仓更强的每次独占目录、wx 暂存、精确字节数、rename 前后取消检查及仅清理自己的目录；真实/假安装器都返回实际下载路径，service 将该路径送进 ready/换包，不重建路径，旧失败/取消不会删除另一次同名成功包。

当前 12 文件 114 项通过（21.37s，无跳过），包括子任务恢复/契约/handoff、ACP gateway/内核等待/技能/定时工具、真实 localhost HTTP 下载/大小/中断与同名重试守卫。另选取 6 项真实 Electron 通过（42.45s，无跳过/重试转绿），共 11 次正常 App 启动/重开：1 项受控 ACP 子进程经真实 socket/MCP 调 host 工具且账挂父轮，3 项前台 write/read-only/missing-input 宿主回执，2 项后台 write/read-only 宿主决定送进真实父 Pi 历史并在重开后保留。输入/输出与持久回执断言来自现有实际用例；模型为 localhost 确定性夹具，格式/文件检查不代表科研验收。

正常 exit code 0/signal null、无 shutdown 超时/失败/回退，私有根已移除。此前启动/浏览器 9 例中的真实更新下载不再并入这 6 例计数。未新改产品、构建或运行正式供应商/安装器，保留 Windows/Linux 与资源/公开入口待验边界。生成队列为 74 当前消费者、103 仅差异阅读、133 待补消费者、588 字节相同，共 898 来源，仍非功能完成率；完整 goal active，无推送发布。


## 运行概览、团队、PTY 与双 CLI 公开入口当前闭合

`run-team-pty-cli-current-consumer-classification.json` 登记六来源18hunk：run-overview 1、team/state 7、runtime/pty 2、cli 6、bin/dawn 1、bin/ecoai 1。六份当前完整源码均与已接受 `7bb06cb0` 一致；bin/ecoai 为本仓新增公开入口，参考 SHA 为 null。核对的是完整当前差异与实际消费者，不靠整文件相同直接宣布功能通过。

运行概览从 NativeRuntime/live、backend 的 public view 和内部产物检查分别追踪：只把本轮已结算的回执/产物/观测当作当前结果，public trace 去掉私有转录引用，磁盘读取只兼容解析，不实例化会进行恢复写入的 store。团队恢复核验契约/settings/receipt/trace/observation，已批准方案与成员邮箱的冻结守卫保留，outputs 用数组副本。当前15文件158项通过（2.97s，无跳过），含纯磁盘检查、旧轮次/owner/消息身份、冻结团队、真实PTY后代清理及迟到 native onExit。

PTY 内联的 processTable 与整个 collectTree/BFS 正文和共享 helper 除 export 外逐字相同（`run-team-pty-cli-collector-proof.json`）；当前 stop 仍先快照自己的进程树，再 TERM/KILL，并等待有界 native 回调，未据此推断 Windows PTY 进程树支持。CLI 从 package.bin 双别名、build-cli 入口到构建/source fallback 闭合：私有配置/DB/cwd 下18个进程命令检查通过，含两个已构建别名、直接 built/source 入口、无 dist 的 EcoAI launcher 回退、列表/落库 FakeRuntime demo/参数失败。dawn launcher 与 ecoai 整文件相同，但无 dist 回退仅对 EcoAI 实际运行，不扩大为真实供应商模型或两个回退均已实跑。

## F14bf 团队管理真实入口的旧用例修正

首轮上述桌面14例为13通过、1失败（83.74s），旧team用例直接等待默认折叠的`.team-panel`。截图显示两项实际子任务已完成；当前与固定参考都将旧管理面放入“团队管理与原始记录”details。独立 codex/team-management-acceptance 分支先保留默认协作可见/旧管理隐藏，再真实点击 summary，检查 open 后执行所有原依赖/结果/模型/chip/落盘断言；没有增超时、强改DOM或修改产品源码。

分支5例（完整team与恢复用量）20.46s、9正常启动及45项相关UI3.79s、类型/完整构建/凭据扫描通过。独立只读审查无问题，`36e45aff` 经 `57f3a7f7` 合main；main原14例完整通过（89.73s，无跳过/重试转绿），25正常启动/重开、无shutdown失败/超时/回退，类型/扫描通过。分支5例是main14的子集，不累加成19个不同用例。输入SHA一致，587个UI文件字节相同、CLI bundle原始相同、Electron仅956处共享依赖路径前缀不同且精确替换后字节相同；main未新增重建声明。验收`82de3922`，外部证据F14bf；工作树已归档且路径不存在。旧红/13个对照与新绿均保留，不把测试操作路径修正称为产品逻辑修复。

## 33份品牌差异的完整当前消费者

`identity-current-consumer-classification.json` 补33来源46hunk。已读所有当前差异，逐变更行限定映射核实仅EcoAI显示文案/联系人或客户端名称、user-agent/NCBI tool等服务观测元数据，以及scheduler少一行说明注释；33份完整源码均与已接受7bb相同。映射只用于已变化的行，未把仍须兼容的DAWN环境、tool/channel/mode/协议名一并改掉；也未称常量改名是完整运行等价证明。

当前esbuild非bundle/write:false解析745个src/scripts/spikes入口，无warnings，记录逐文件真实字面import/export消费者；index.html由实际Vite root显式核对，非esbuild解析HTML。`identity-current-full-differences.json`、`identity-current-copy-delta-proof.json`、`identity-current-literal-consumers.json`保存来源SHA、全部差异/映射与入出边。字面边不覆盖任意计算import，也不证明所有export均运行。

当前29文件523项通过（16.72s，无跳过），覆盖受控通道/ACP、配置、CLI附件/历史、本地工具、注入fetch的文献/科研客户端、scheduler、相关UI与凭据/通知接口。测试使用owned临时根、fake channel服务器/回调和注入网络，不绑定真实账号、不对真实联系人发送消息；不当真实远端服务或科研结论验收。

当前898来源仍588字节相同、267差异、32本仓独有、11参考独有；生成证据队列更新为113当前消费者、70仅完整差异阅读、127待补消费者、588字节相同。新增39份来源消费者不是39项功能或完成率。其余运行/资源/公开入口及固定基线外6新增提交继续（本次复查本地参考HEAD758a09f0，新见b4415c28思考时长保留及一份文档提交；提交数非功能数，固定f8f0caab不移动），总goal active，无推送、发布或正式App数据变动。


## F14bg/F14bh — 思考过程与浏览器下载后的当前来源刷新

F14bg 经 cac488c8 合 main，验收 eb509287：统一会话/停靠终端/首页终端的思考电路、显式活动和累计时长、嵌套步骤折叠及紧凑统计，并修复跨工具续想的展开状态；300文件2982项、43桌面及main343重点回归/15桌面均通过，私有根清理。工具组专用标记被外部运行器误作夹具的断言保留并单独复验分类，未掩盖产品失败。独立审查及归档结果见对应F14bg验收。

继续完整差异阅读发现 browser/tools.ts 的实际下载缺口。F14bh 经9b5848a6合main：逐级物理父目录验证后建目录，最终链接拒绝，no-follow/nonblocking FD验证普通文件后截断写入。旧实现8红/14控制，最终5文件32项（含显式真实Chrome/Cookie/下载字节）及3桌面通过，main32项和3桌面7.77s再次通过，类型/构建/凭据扫描通过。独立审查修复默认CI强制浏览器依赖P2，显式启用时必须实际运行，无启动失败假绿；默认1项条件跳过与显式32全跑分别记账。1982输入/587UI全同、CLI原字节同、Electron仅956处共享依赖路径前缀不同且精确替换后整字节相同。工作树托管归档、路径不存在；不推送发布或动正式App。

外部f14bh/current-consumer-queue.json与post-feature-source-refresh.json刷新当前来源；固定参考仍f8f0caab，保留旧4794队列。901来源585exact/270changed/35local-only/11reference-only；18项变更/新增来源精确绑定已验收F14bg/F14bh输入，其他来源仅在当前/固定参考SHA均未变时沿用旧状态。新队列125当前消费者、68仅差异阅读、123待索引、585字节相同，191未闭合；不是功能完成率。独立审查核对全部当前SHA/唯一行/18绑定与计数，无证据误述。远端终端、运行总览、task-tools、vision、child、MCP等本次已读差异未据此自动升级消费者验收；vision响应体超时另列待复现。完整追平目标active。


## F14bi — 视觉正文截止与诊断入口

继续F14bh的真实缺口复现：原实现响应头到达即清除60秒表，200/503正文可悬停。4红/9控制证实虚拟60000ms边界和真实HTTP读取时表已清；修复将成功/错误正文及解析放回完整try/catch/finally，完整文件与固定f8仅差一空行。6文件32项、类型/完整构建/凭据扫描通过，独立审查无问题。单元真实HTTP手动触发原截止回调，与实际Electron等待60秒分别记账，不混称实等。

95adc60f经30b018fa合main。分支2桌面66.10s（端点至提示59970ms）、main2桌面64.88s（60170ms）通过，均正文连接取消、超时原因可见、原问题继续发出并收到假模型答复，发送入口恢复；均正常退出/私有根清理。另补ready testVision实际IPC诊断成功，c90ac1d4经8b1ab044合main，增强原成功场景分支1项2.85s/main1项2.83s通过，不累加为新独立桌面用例；没有改生产或重跑未变化的60秒路径。最终1984输入/587UI相同，CLI原字节同、Electron仅956处精确共享依赖前缀替换后整字节同，最终类型/凭据扫描通过。托管归档已确认类型与路径不存在。

外部f14bi/base-consumer-queue.json保留前置8697，f14bi/current-consumer-queue.json刷新vision唯一变更来源；901行唯一且全部SHA核对，其他900来源两边SHA保持不变。Native/look_at_image/backend诊断三处实际调用绑定明列，ready诊断在后续实际IPC补测后才更新证明。126当前消费者、68差异阅读、122待索引、585字节相同，190仍待核验；不等同完整功能/平台/打包/公开入口验收。完整目标active，继续其他来源与资源入口，无推送发布或正式App变更。


## F14bj — 远端终端、子进程与认证MCP消费者检查点

5来源23hunk完整核对：remote-terminal品牌/别名、run-overview既有可选字段兼容、task-tools物理路径/冻结设置/授权后重查、child同schema重导出/steering finally关闭、MCP跨源拒绝和有界关闭排空。5份完整源码均与7bb06cb0逐字节相同，未新增产品逻辑。SDK1.32.2会合并requestInit头；新增真实HTTP/SSE认证正/负对照4项，确认SSE GET及初始化/工具请求带认证，缺认证确被401拒绝。不是业务修复红灯。

8ddd6ab0经ec283e3b合本地main。分支20文件277项22.19s、14桌面56.72s/17正常启动，main完整同组277项20.89s、14桌面54.06s/17正常启动全部通过，无跳过/重试转绿/关闭失败或超时，私有根清理；类型/完整构建/凭据扫描通过。真实回环SSH保留中文目录和环境、原会话/单连接/继续任务，stdioMCP调用和文件账本、子资源/重启及排队退出均实际验证。受控localhost/假模型不当作外部服务器或科学结论验收。

生成器发现并修正git默认quote-path造成48中文路径漏纳：旧1985项批量指纹作为真实子集保存quoted-path-*，当前-z/NUL清单2033项逐字节相同；另逐项匹配实际运行提交237892be/ec283e的Gitblob。后者是事后连续性补证，不冒充运行前2033项全量采样。此前批量清单按各自实际记录的子集理解；固定参考原始来源矩阵一直用-z读取，901来源的独立SHA核对不受此批量清单问题影响。587UI相同；CLI/preload/MCP入口原字节相同，main/child仅956/379处精确共享依赖前缀替换后整字节相同。

743个src/scripts无输出构建解析得到22条emit字面边，type-only/计算路径和所有导出未覆盖；child明确build入口和实际构建子进程另证。原猜错路径、TS7旧API不可用和初取空input元数据已保留诊断并纠正，未用空图当完成。独立审查补核固定Git对象、全部清单、运行头身份和退出/清理结果，无阻断问题。外部f14bj/current-consumer-queue.json仅5行状态提升，所有901来源SHA未变；131消费者记录/68仅差异/117待索引/585相同，185仍未闭合，不是功能完成率。审计工作树保留接续，完整goal active，无推送发布或正式App变更。
