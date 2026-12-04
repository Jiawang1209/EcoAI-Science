# F14z 剩余源码语义矩阵（进行中）

基线main `0d69940d`，固定参考DAWN `f8f0caab`。本记录只关闭已读差异的分类，完整来源/功能与导入闭环仍进行中；不能将字节/编译输出相同或下表视为总goal完成。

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
