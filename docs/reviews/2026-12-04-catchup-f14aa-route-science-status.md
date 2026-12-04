# F14aa 路线查看/检索中的科研状态查询

状态：4次分步提交已以`988a5dd1`合本地main并复验；合并树`5acfa9cd22834bd522293b225c537c2baa457b1e`与分支`827d0bcd`一致。基线`0d69940d`，分支`codex/route-science-status`，参考固定DAWN `f8f0caab`。

## 问题与修复

带view/search路线标记的用户回合中，`routeTurnDenial`漏了`science_pipeline_status`，也漏本仓已有`science_batch_status`。Native先执行路线门，再执行讨论/方案门；后两门虽然已允许状态查询，仍会在外层误拒。普通无标记回合并无此问题。

仅在当前reads集合加入这两个名称，保留`subagent_context_sources`和search受控元数据例外。handler仍校验teamId、session所有权和pipeline/batch对象类型；start/resume/cancel、写入和执行工具仍拒绝。未改协议、权限等级、调度或任务恢复逻辑。

## 反例与验收

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14aa/`。

- 原路线/交接源2文件14项通过（`baseline.log`）。新纯门和实际Native用例在有效夹具下先6失败/24通过（`red-native-valid.log`）：4个status门断言，以及view/search两套真实Native注册工具环境均被路线门错误拒绝。
- Native不是伪造工具返回：使用真实SDK/Pi会话注册、`getToolDefinition().execute()`外层门和科研handler，三个私有惰性Team JSON及真实冻结输入版本。ordinary/discussion/planning每环境34次调用，含初始化1次、允许status6次、变更拒绝18次、类型/owner拒绝9次；测试分别断言外层拒绝与进入handler后的拒绝原因。
- 修复后4文件44项通过（`green.log`，2.46s）。`branch-summary.json`对账view/search各自的`green/*.json`，5个科研/Team文件调用前、后、runtime.stop后SHA完全一致；localhost模型服务0请求，未启动自有child入口，根目录删除。会话本身的正常消息/工具记录增长不混作科研文件副作用。
- 相关policy/runtime/pipeline/batch回归16文件296项通过（`regression-branch.log`，7.30s）。类型检查、完整Electron/CLI/UI构建及全库/暂存区凭据扫描通过，保留既有direct-eval/大chunk构建提示。
- 独立只读复核未发现待修P0/P1/P2，确认实际外门/handler、保留边界、文件不变及嵌套finally清理；未额外运行代码、构建或正式配置。

夹具方法修正保留记录：首轮未JSON.stringify模型配置，且setup未在finally内，实际Native没有走到业务断言；两自建空根经本次新前缀、精确出生时间窗口、数量/空目录核对，仅rmdir这两根（`setup-failure-owned-cleanup.json`）。setup随后纳入嵌套finally；第二轮缺batch冻结输入，补真实文件版本后才形成上述有效红例。未修改生产校验来适配夹具；原`red.log`、`red-native.log`保留，不计业务验收。

main复验：4文件44项通过（`acceptance-main.log`，3.88s），类型/完整重建/全库及暂存区凭据扫描通过。`main-summary.json`再核两套真实Native工具环境共68调用、12次status成功、36次变更拒绝和18次owner/type拒绝；5文件SHA保留、模型0请求、无子执行且根删除。main最终补记仅改文档。

## 边界

实际环境为macOS arm64离线Native工具链；localhost服务只计数且无请求，不证明真实模型或科研执行能力。此项是查看既有状态，不启动子任务；无Electron界面行为变更，不冒称本轮桌面/跨平台验收。

技能/子Agent资源显式空配置，模型配置、session、工作区、Team文件及凭据均自建，正式App/Keychain/科研数据不作材料。不推送发布。剩余来源矩阵、子Agent作用域恢复与Bot科学总览缺口继续，总goal未完成。
