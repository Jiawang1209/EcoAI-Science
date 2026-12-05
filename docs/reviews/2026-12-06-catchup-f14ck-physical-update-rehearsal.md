# F14ck：两个真实 ZIP 的物理更新演练

基线 main2d2fec2468df296d5d110d27124550cd8320dde7，固定 DAWN 参考 f8f0caabc0ba138c389b3b1edf1cc618c55acb42。本片在 codex/physical-update-rehearsal 完善公开命令 `npm run rehearse:real-update -- --isolated OLD_ZIP NEW_ZIP EXTERNAL_EVIDENCE [--mismatch-package]`，在读取.env前分流；原默认两包入口保留真实 DeepSeek key、系统钥匙串和最终完整 OK 答复要求，本轮不运行该付费模式。

实现19f13f89：入口复用当前四步向导/完成态回复及更新下载 UI。新 native 控制器直接启动自有旧包，以私有 Node inspector/CDP 核对实际 executable/profile/version；安装前断开调试连接，生产更新服务执行下载、ditto 解包、版本核对、旧包备份、rename 和 app.relaunch。只接管自动出现的新 PID，不人工再启动新版；无 pkill。所有配置、数据库、工作区和模型端点属于临时根，HOME保持，隔离模式启用 mock-keychain；共享模型配置无 apiKey 覆盖，授权代理只接受本次合成 key，并有无凭据401对照。正式 App、凭据、配置、科研数据均未使用，无推送发布。

两套测试版本0.0.90/0.0.91从不可变计划头714eefb0分别 Git archive 到不同源码目录，仅各自 package/package-lock 版本改变，分别完整 npm build/electron-builder mac zip arm64，无发布；总142.98秒，构建、打包、ad-hoc签名校验均成功。ZIP分别232877066/232877073字节，SHA256为6fcbd81862df47014802b2ddc8a69b89df83d0240fc15f266ea6c3f64ded8297、838e1604bf0f9a2e140d5ddb8979cb7b48f36eb13457c32d60a265b99152c6ca；不是给一个现成包改元数据冒充两次构建。运行时源码/打包输入与受测树连续性另逐SHA核对；main package本身仍原版本。

有效红灯为旧公开入口--isolated缺参仍无隔离用法，入口回归失败；原生控制器审查又发现根进程已消失时可误报正常关闭。实际拥有的打包进程 SIGKILL 对照，修复前 closeRejected=false，修复后明确拒绝并报告缺失正常 quit 事件；拥有的观察进程均清除。现在退出必须匹配 PID 的 quit0回执，原启动进程还要 ChildProcess code0且无signal。F14ck/F14cj分别保存 primaryError/cleanupErrors，递归 AggregateError/原始stack脱敏。共享fixture新增完整排空后的模型请求快照，不再把中途快照称最终总数。

探针/夹具失败独立保留：早期CDP端点未就绪、Node debugger持有退出（已验证所属进程救援且不算通过）、不适用inspect-brk探针、Python3.9不支持tarfile filter、共享SSE响应误当JSON。一次崩溃对照在早期 inspector 报 Promise was collected，未到SIGKILL，故不算该负向验收；后将同步 RPC awaitPromise=false、quit观察注册于实际窗口就绪后，最终真实SIGKILL对照通过。未证明V8故障根因，也不关联旧MCP晚释放原因。

最后分支冻结十份脚本/回归SHA，54 tests/11files、typecheck/security:check/完整build均通过，36.21秒，0失败/跳过；含旧F14ci身份/清理、F14cj入口/最终答复/错误、凭据交接与更新服务/换包测试。源码实际执行时HEAD为714eefb0，未提交字节通过frozen-start.json关联19f13f89，未混称测试执行头。

公开正向最终exit0/112.30秒：1次人工启动、1次自动重启，旧PID80003正常exit0，新PID不同且实际版本/UI为0.0.91，同一自有路径/profile；旧inode成为.old-0.0.90，新inode不同，新/备份文件指纹和签名准确。实际下载SHA匹配新ZIP，生产handoff0600、非明文、被消费删除；凭据继续加密，新对话获同一key授权，installationId改变但onboardingId/preload保持、向导不再阻拦、providers.yaml SHA及既有task ID保持。这里只证明这些配置/任务字段，不声称完整数据库或所有历史逐字节保留。

版本拒绝最终exit0/82.22秒：发布源声称0.0.91却返回实际0.0.90 ZIP，生产安装失败原因/UI均明确版本对不上；拒绝发生于备份前，旧inode/文件/PID仍在，无自动重启。这是拒绝对照，不是部分rename之后的回滚。观察到失败后handoff文件仍在，按实记录，随后仅在自有根整体清理；不伪称该文件已被消费。

正向最终模型快照为4 chat/aux、1 key check、2 title，7次授权/1次故意401；负向为2/1/1，4授权/1故意401，授权数均与完整已解析请求相符。正向内外分别61/663、负向46/414个进程观察记录，均无观察残留/强制救援，应用及外层私有根移除，两输入ZIP SHA保持。数字是含观察子进程的50ms采样记录，不是完整进程普查；ps lstart精度、身份检查与kill非原子、瞬时未见证脱离进程等边界保留。父任务查看实际自动重启后的v0.0.91/完整最终回复及明确拒绝v0.0.90截图。

共享fixture重构另外复验旧F14cj公开隔离命令：exit0/40.26秒，3次真实打包启动/正常关闭、生产handoff、破坏自有密文后的恢复/重新加密、缺失交接的实际createTask凭据拒绝均通过。旧中途快照仍保留历史，新增最终排空快照按其原始分类逐条记录。旧F14ci/F14cj接受不倒推成当前字节验收，另追加本次共享入口接受。

独立只读复核确认十份冻结SHA相同，退出判据及错误保留问题闭合，无待改阻断。证据根为 /Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ck，保留构建清单、有效/无效失败、单元与公开命令回执、截图、进程观察和独立verify-public.py核对。下一步合本地main复验后接续来源矩阵与资源收尾。

边界：本机macOS arm64、两个独立测试版本包、真实生产换包/自动重启、本地确定性模型和mock-keychain。付费provider、系统钥匙串跨包ACL、其他平台、发布/正式安装仍未验收；固定901来源/25待证据数不因本片缩减。原两开放边界（包括旧MCP晚释放原因未明）及历史/矩阵外接受保持。整体追平goal active。

main复验完成：三次分支提交以a422fe3190d82d304841a3f8095ed2d4745c8bc2合入本地main；直接main的54 tests/11files、类型/凭据扫描/完整build全部通过，34.24秒，0失败/跳过。公开正向115.90秒、版本拒绝107.09秒、旧F14cj公开入口37.77秒、实际SIGKILL控制14.90秒均exit0（控制成功表示正确拒绝崩溃，非被杀App正常退出）。正向旧PID47507正常退出0、一次自动拉起新版，内外55/698观察记录无残留；拒绝例46/654无残留且handoffRemains=true，私有根均移除。父任务查看main实际新版最终答复与错包拒绝截图。

main完整排空模型计数正向4/1/2、7授权1拒绝，负向2/1/1、4授权1拒绝；兼容性控制3/1/2、6授权1拒绝，三组已解析模型请求均完整对应授权数。兼容性160观察记录最终无残留、三正常启动/关闭、实际缺失凭据门禁0模型增量保持。main实际使用相同两套自有包：各764运行时源码/资源输入与main一致，package及lock完整对象仅明确测试版本号不同，各627打包dist文件和ZIP字节保持，未声称从main当前头重新打包。main受保护额外evaluate-current-api.js原SHA及inode468618666保持，共享Electron executable/plist保持。

外部候选追加physicalUpdateAcceptance及当前共享fixture兼容接受，保留旧F14ci/F14cj每项原始接受，不覆盖历史字节；其他899来源行对象、旧矩阵外记录、固定901/raw/25待证据数、原两开放边界与F14cg已解析候选全部不变。旧真实key默认模式仍未运行，因此两演练入口来源继续pending；不是把本地模型阳性替代付费API验收。待候选只读复核及原子接续，再清理两包并归档工作树。

收尾已完成：独立只读复核直接比较旧canonical/candidate与main原始回执，无阻断；已原字节备份旧canonical并原子接续，实际源码验收头固定a422fe31，后续仅文档提交/运行头元数据变化。两输入ZIP在最终SHA核对后，连同本次独立源码导出/构建根一起移除，未动正式App或共享Electron。审计树已恢复，功能树通过managed archive归档，attachment类型为archived_worktree、物理路径和Git worktree列表均已不存在，codex/physical-update-rehearsal分支99b3dc66保留。最后两计划项在实际清理和归档后勾选；最终状态见外部f14ck/final-state.json。整体goal保持active，继续剩余消费者与真实功能差距，无推送发布。
