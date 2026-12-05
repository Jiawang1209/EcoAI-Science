# F14aq 团队状态改变后的产物来源刷新

固定参考f8f0caab的App在team更新时setTeam并为活动owner调用loadArtifacts。本仓少了后半段，当前团队变化后，产物面板可能仍拿旧团队的宿主验收来源。生产只恢复这一行参考逻辑，复用既有generation/owner围栏和错误处理；不改Host receipt、文件、历史数据、产物协议或科学评价。

## 决定性证据

旧UI协议client/App4例为3失败1通过：活动Team不拉新验收来源、切新Team不清不存在的来源、早期刷新晚到缺少新列表；非活动owner控制保持。事件先经SessionUpdateSchema验证，检查App确实收到团队状态，不用非法消息制造红例。

真实旧Electron14.81s失败：批准的3任务DAG经实际Native/Pi/TaskExecutor完成，model.csv与宿主内容版本SHA一致；真实重启后0新增模型请求。通过public answerPlan结束旧安排，再createBot/dispatchBotTask进入同owner的新当前团队。真实public listArtifacts已无taskArtifacts，UI仍有1个“任务验收版本”区域；输入/输出保持。只旁路记录真实推送与IPC原样结果，没有延迟/修改/丢弃数据或注入界面状态。截图显示旧来源仍列在新Bot Team下，当前文件实际仍可读。

初始DAG中model.csv及最终成果原本已可见，13条Team更新/3次listArtifacts只是诊断，不称该控制丢文件。普通Team初版夹具accepted但无内容版本，导致测试TypeError，完整保留no-version-fixture，不计业务红例；中间request-count/final-scope-control均单列保留。

## 修复后验收

- 基线2文件8项通过；新增与相关5文件38项3.89s通过，含原刷新乱序/错误/owner/明确清空、宿主任务版本和产物历史。
- 类型、完整Electron/CLI/UI构建、凭据扫描通过；构建既有direct eval/大chunk提示保持。最后测试字段比较修正后类型再通过。
- 完整3真实桌面16.09s通过，无skip/flaky：新增实际DAG/重启/新Team0验收区域、public currentTeam与listArtifacts一致；既有两个真实产物旧成功/旧失败乱序保护通过。
- 4正常Electron退出/1真正重开，输入/输出SHA及旧宿主receipt每个字段/值保持，私有fixture与外层TMP清理。新Team清旧验收来源后原文件继续预览，未删除历史验收或文件。
- 初次绿色在最后用JSON.stringify比较回执，遇到正常schema读写的键顺序变化。替换为完整对象深比较后整组通过；旧红例UI1/新UI0及全部SHA断言未改变。独立复核解码两JSON内容完全相同，未隐藏字段差异。
- 独立只读review无待修改项；已人工查看真实旧/新截图，旧验收来源消失而CSV预览保留。不作外部模型服务或科研质量/跨平台实测结论。

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14aq/`，含source-proof、业务红/绿及分列夹具证据、截图、真实收据/版本/退出/清理、review与runner。正式App配置/Keychain/研究数据未作夹具。待本地main复验；整个来源/功能矩阵和goal仍active，未推送发布。


## 本地 main 最终收据

四次分步提交1d375366/1ec60167/346b7b64/99b2802f，以462c0229合本地main，树44a63d6b与分支一致。main5文件38项3.89s、类型/完整Electron/CLI/UI重建/凭据扫描及完整3真实桌面15.63s通过，无skip/flaky；4正常退出/1真正重开，两个生产源码指纹与分支一致。新Team public taskArtifacts为空与UI验收区域0一致，原模型CSV/输入SHA、历史receipt逐字段保持，初始DAG真实重开0新增模型请求、两个原产物刷新乱序回归保持，私有根全清理。local-merge.json/desktop-main-summary.json保存实际树、源码及退出/清理收据。此切片关闭，完整App/来源/构建资源矩阵和总goal仍active，无推送发布。
