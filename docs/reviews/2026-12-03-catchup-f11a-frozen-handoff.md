# F11a 冻结正文交接与只读运行总览验收

分支 `codex/frozen-handoff`，基线 `169090c2`；参考 DAWN `d47e5bca`，冻结比较点仍为 `f8f0caab`。完整分支验收后已按用户授权合入本地 main 并完成复验。

## 已实现功能与边界

- 宿主从当前父 Pi 分支选取最近1—8条用户或正常完成助手正文，提取 text，不带工具原始结果、thinking、图片、系统提示或凭证容器。累计正文最多16KiB UTF-8，超限拒绝，不截断。保留原文、条目身份/角色、父会话、选择数量、时间和SHA256；不根据正文里的路径假定文件版本有效。
- `handoff.json` 独占发布、权限0600，已存在不覆盖。store与meta的sha/null固定继承或不继承事实。重试、续问、后台排队不重新选择；错误归属、孤立/跨子级快照、丢失/改变/选择数量不符都拒绝。前台single/parallel/chain和后台start均支持，实际spawn前只读重验store/meta/capsule一致性。
- `getRunOverview` 只读IPC：live来自原协调器，区分queued/running/stopping/drained；cold解析同一持久schema和身份校验，不构造会恢复写入的Store，不执行任务、不改盘。未知后端状态明确unknown；不支持的运行时返回unsupported。只投影运行事实，不泄露任务原始输出。
- 团队坞增加总览；无Team的普通子任务也可查看状态、原因、代次及冻结正文来源/指纹，并进入原子转录。两秒轮询，卸载终止，跨会话迟到结果丢弃，失败清旧快照；新增组件显式订阅语言。正文为作者原文，不翻译其内容。
- 协议8.44→8.45，schema20不变，无新依赖。保留F10原子enqueue+解停、启动停止屏障、成员代数、结果磁盘双确认及后台卡恢复；F07—F09编辑器/撤销/联动/图像、产品身份与包清单均未改。
- 本切片不等于完整F11：F11b持久委派预算、阶段解释/用量与退出排空继续；F11c完整协作工作台及证据交接，在F12科学回执和F13流水线依赖齐备后验收。没有以空contract/receipt/version字段冒充后续能力；总追平目标保持active。

## 测试、审查和实际运行

- 旧流程基线9文件78通过。新增4个测试文件先因缺模块失败；独立交接模块接入后，模式/绑定/实际子进程等14项能力断言失败、3项正文冻结通过。接线后核心11文件65通过，cold后端2文件21通过。
- 新语言切换测试先1失败、3通过；加显式$lang订阅后，UI/i18n/设计/团队状态4文件137通过。首次相关Node444通过、2旧版本/操作清单断言失败；按新增操作更新mock及版本8.45、保留完整操作列表后，42文件446通过。类型检查通过。
- 独立只读审查复现两项P2：后台capture失败留下空占位，无法重试；排队后meta绑定变化，实际spawn前未再次核对。新增两条测试先失败（`review-red.log`），修复后27文件210通过；独立复核6文件42通过，没有新可操作缺陷。仅从未准入、无消息/结果/绑定且运行目录完全不存在的idle epoch0占位允许重试；任何旧目录材料继续拒绝覆盖。spawn前校验不重新capture或修复元数据。
- 真实Pi后台start及模型工具续发：同一冻结快照、同一子JSONL、两次结果各送一次，store绑定指纹与实际转录一致，快照文件逐字节不变（1项2.86秒）。推理为隔离本地确定性服务。
- 首次全量630文件6502通过、1个fault-i18n扫描失败、10既有条件跳过（154.70秒）。新fault调用的msgid用了单引号，现有扫描要求双引号；修正调用，没有放宽扫描。最终全量630文件6506通过、10既有条件跳过（157.70秒），类型和完整构建通过。
- 新增2项真实Electron全部通过（14.8秒）：实际Pi/子进程/转录与快照指纹；原总览进入子过程、用户坞内续问、同一JSONL、关应用再开、快照原文字节保持；英文850×650窄窗无横向溢出，切换语言不重选背景；删快照后明确拒绝且执行代次不增长。另真实bash sleep运行中总览显示running，停止后协调器drained、持久状态cancelled/epoch1，无新队列消息。已查看英文窄窗及取消排空截图。
- 初次专项Electron失败来自测试所选会话标题长于实际截断标题，改为目标唯一前缀；补英文时测试预期“completed”与既有译文“finished”不符，改按真实译文精确检查。首次截图/trace保留，不修改产品标题策略或翻译以迎合测试。
- 完整60项Electron全部通过（4.8分钟），无跳过；包括本轮2项和F10保留58项，覆盖真实Python/R、回环SSH/SFTP、编辑/联动/图库/原文导出、首页/引导/布局和普通/Team/Bot执行。14项既有视觉通过（33.1秒），未更新基线。
- 冷历史unknown说明、unsupported不伪称空历史、卸载后计时器不再轮询，以及后端跨父投影拒绝/不支持运行时不读Native状态，补充UI/后端2文件26项通过。既有测试夹具新建的scratchRoot也纳入本次afterEach拥有路径清理，不扫描或清理其他运行留下的同名前缀目录。
- mock对称：IPC和server的完整模拟后端显式增加getRunOverview响应并保持操作注册表精确枚举；`dev:mock`与Electron夹具均走实际Workbench backend，该只读IPC自动使用同一实现。推理选择沿共用mock服务的既有toolCall参数路径，专项用例传入handoff，未创建另一套产品后端或推理分支。
- 补充边界测试后的最终全量630文件6511通过、10既有条件跳过（162.03秒）；最新类型检查通过。3项性能全部通过（1.6分钟）：输入p95为30.8ms、事件IPC40662bytes、六组输入表面重画均3次；150ms/1MB/7次原门限不变，帧时间仅作诊断。原始JSON已存外部performance-results。

本地 main 通过no-ff合并`ed82b34c`。src/tests/e2e/package/lock与已验收分支比较一致；main完整重建通过，49文件605项Node/UI定向复验全部通过（5.49秒），包括实际Pi后台交接/续问、绑定/恢复/冷读、权限/协议/IPC、内核清理及总览/团队/i18n/设计约束。随后仅补docs完成记录；本轮worktree移除，分支和外部证据保留。F11总项及总追平目标保持未完成，下一项F11b。

## 证据与回放

外部根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f11a/`。参考源码/测试为`reference-d47/`；保留red-node/red-ui、handoff-assembly-red、locale-red、backend-red、review-red及各green、typecheck/build、full-first/full-final/full-accepted日志。专项实图在`electron-accepted/`，包含重开、英文窄窗、快照缺失拒绝、运行与取消排空；最终完整实机为electron-regression及同名日志，另有visual-final、performance-final及其日志。已查看实际截图，没有更新既有视觉基线。

回放：`npm run typecheck`、`npm run build`；`npx vitest run --project node --project ui --maxWorkers=4`；`npx playwright test e2e/observable-handoff.spec.ts`。完整实机集合为F10保留的58项加本轮2项，显式`DAWN_TEST_PYTHON=/usr/bin/python3`，R用例仍显式`/usr/local/bin/R`。后续既有14项视觉与3项性能不更改原门限。

所有配置、user-data、数据库、工作区和快照使用夹具独立临时根；不使用正式App配置/数据/凭据或系统Keychain。真实模型质量、上下文token收益、跨OS实机及任意慢机不在本轮结论内。不推送、发布或替换正式安装版。
