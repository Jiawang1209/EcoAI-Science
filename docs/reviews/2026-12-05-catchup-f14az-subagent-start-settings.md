# F14az 子任务开始时保留冻结设置

基线main `e756749f`，固定DAWN `f8f0caabc0ba138c389b3b1edf1cc618c55acb42`，分支 `codex/subagent-start-settings`。外部证据根 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14az/`；初始探针另在f14z/frozen-settings-probe.mts/json。

## 范围与实现

原始createSubagentTool的started回调重写meta.json时漏previous.settings。仅有旧meta的原始适配器随后按当前allow-all重建，原deny-risky/read-only变workspace-exec，并丢契约与输入版本；有索引可从store修复。冲突契约虽拒绝执行，也会清掉旧meta.settings。

Native常规启动的createSubagentOrchestration扫描已恢复设置，本片的有效反例是原始适配器，不称Native UI冷启动原本也失去保护。按参考在started写元数据时复制完整previous.settings，继续使用现有严格解析、冻结契约/索引和handoff校验。只改一行生产代码；历史用量及工具说明仍独立核对。

## 有效反例

真实工具/Node子进程5项中3失败2对照通过：metadata-only放宽并把宽设置交子进程；冲突拒绝仍丢meta设置；无效对象被擦掉并重建宽设置。已有索引保留、新任务宽策略对照通过。

构建的真实Electron/Pi child、私有models.json和localhost模型决策5场景，同样3失败2通过，4.43s：旧metadata-only/无效对象实际写出frozen-write.txt，既有索引只读及续问保持无产物，全新allow-all能写；冲突0子进程/0请求但meta设置仍缺。不是模拟文件效果，原输入保持。

## 分支验收

- 8组90相关测试2.93s通过：新设置/普通工具/恢复/契约执行与工具门、冻结handoff、前台回执、用量降级。类型、完整ElectronCLIUI构建和凭据扫描通过。
- 新真实Pi 5场景3.77s通过，共5个实际子进程（metadata-only、indexed各含一次真实续问，fresh一次；冲突和无效对象均0启动/0请求）。contract/scope/input versions原样保留，冻结两例均不向API宣告write，模型实际请求write后未生成文件，续问receipt=blocked。fresh仍宣告write并真实写出精确内容，输入SHA保持。私有顶层TMPDIR及实际fixture根清理已检查。
- 真实Electron生产控制7项40.38s通过，无skip/flaky；16正常code0退出/9真正重启，覆盖契约5种模式和真实旧meta迁移/历史2例。旧索引backup、meta、输入产物SHA/legacyHistory、UI/API历史状态与再次重启不重复保持；迁移两例执行4→4/raw5→6/精确无工具辅助建议1独立复算。默认建议功能保持，未声称0全部请求。所有私有根清理。

Pi反例和桌面生产控制的范围分开记录。模型决策来自localhost夹具，工具/文件效果、宿主校验、实际Pi进程及生产控制的Electron窗口是真实链路，不宣称外部模型遵从或跨平台验收。正式App配置/凭据/数据未作测试材料，不推送发布。

独立只读审查无Critical/Important/Minor待改项，核对唯一源变更、调用顺序、5场景与红绿JSON/日志，未亲跑测试、构建或桌面；main收据待追加，完整目标继续active。


## 本地main复验

4次分步提交6c04f89d/8c1d906b/33ec315a/77210eef，以2b3e1092合main，合并树c335198e与分支一致。main90项2.84s、类型/完整重建/凭据扫描、新Pi5项3.78s和7桌面生产控制38.80s通过，无skip/flaky；实际Pi5个子进程含两次续问，桌面16正常code0退出/9真重启。冻结两场景无write能力/无产物、冲突与无效对象0启动/0请求，fresh精确写入；完整设置/输入版本/输入SHA保持。迁移UI/API/原索引backup/meta/产物与历史保持不重复，执行4→4/raw5→6/辅助1独立复算，全部私有根清理。

运行前产品源和UI入口指纹一致；主进程/子进程bundle原始SHA分别不同，仅共享依赖相对前缀956/379处，精确归一后两文件均与main字节一致；main-build-comparison.json明确保留原始差异。独立复核无待改项，本片关闭；完整来源/功能/构建资源矩阵和总goal继续active，不推送发布。
