# F14cj：当前引导与隔离交接演练

基线main84e134dcdff1d780dc4d99a05090bd493f23c0bc，固定DAWN参考仍f8f0caabc0ba138c389b3b1edf1cc618c55acb42。本片在codex/handoff-current-onboarding实现公开交接演练的当前UI兼容与完整隔离模式，未读取正式.env、使用正式App/profile/凭据/科研数据；无推送发布。

新入口：`npm run rehearse:handoff -- --isolated EXE EVIDENCE`，EXE为自有macOS签名测试包内的可执行文件绝对路径，EVIDENCE为仓库与输入包之外的全新证据目录绝对路径。它在.env读取前分流，验证签名后仅克隆输入包，在独立userData/config/db/model/工作区运行，保持HOME，启用mock-keychain及私有环境配置。原真key模式仍保留真实API要求，两模式共用当前四步引导、最终正文答复和下载入口；本片没有运行付费provider。

有效红灯：旧脚本--isolated参数缺失仍先读.env，入口回归0通过/1失败；实际自有打包欢迎页上执行旧第一步填key动作同样失败，正确四步页面上还没有该输入框。首次探针只认中文heading，而私有LANG产生英文UI，已保留该夹具失败并改双语后冻结有效红灯；父任务查看了截图。首轮新公开流程还发现原.app-shell选择器同时命中首页和隐藏工作台，已两模式定位可见shell。以上不冒充凭据算法或完整旧公开命令红灯。

实现7f21ec004bb314ed6548fe5b539bb16f1031a990：当前向导welcome→features→key→environment、保存并验证后进入；新聊天走真实UI。答复须出现仅在final时渲染的复制按钮，检查bubble实际正文，旧真key模式另要求完整OK。更新使用当前侧栏下载按钮，真实HTTP下载512KiB并经生产交接回调写handoff，既有假安装器写标记。F14ci有界关闭/见证实例逻辑抽为共享ownHandoffApp，关闭前刷新保留。

隔离模式的模型配置显式删除apiKey覆盖，向导上显示的URL必须与本次拥有的端点一致。本机授权代理只接受本次合成key，先用无凭据请求取得401对照，再转发项目共享mock-inference-server；不会打印key或记录Authorization原值。首次UI保存→真实最终回复→生产handoff写出→关闭→破坏自有密文→重启生产恢复/删除handoff/重新加密→再次最终回复均实际完成。恢复前后marker均出现在共享模型请求中，授权通过，因此不是models覆盖绕过凭据库。

负向第三次启动：再次破坏自有密文但不给handoff，元数据verified=true、configured=[]、broken=[deepseek]；查询真实存在的同一deepseek native agent，再实际调用createTask，返回invalid_request及“provider deepseek未配置凭据”的明确错误，模型请求增量0。该对照是实际IPC/runtime门禁，不声称UI点击错误提示已验收。早期误用已不存在的ds-chat，虽然也失败却是未知agent，正确地未通过检查；原始记录保留。授权代理阶段标记曾把首次keyCheck归入401控制，亦保留失败记录，已独立标记配置阶段。

只读审查另发现流容器过早判成功、rm/receipt错误覆盖原错；新增冻结回归旧3红/入口正常对照1通过。修复后最后分支36 tests/8files、typecheck/security:check/完整build全部通过，0失败/跳过，35.49秒。删除与回执错误均聚合保留并统一脱敏；模拟清理测试在非macOS显式跳过，不能将本机零跳过表述成跨平台验收。

最后公开命令branch-final为exit0/37.51秒：三次实际打包启动及正常exit0/无signal关闭、凭据加密非明文、生产handoff/假安装、重新加密与handoff消费、正反授权、缺失交接拒绝全部通过；外层/内层私有根清除。恢复后分类快照为chatAndAuxRequests=3、keyChecks=1、titleRequests=2，最终代理6次授权/1次故意401拒绝；不是只有两次全部推理。152个观察进程记录（包含ps等）最终无观察残留，不是完整进程普查。父任务查看了恢复后完整最终回复截图。

测试包在计划头2084af53以当前electron-builder配置实际构建/ad-hoc签名验证通过，45.88秒；其627个打包dist文件与分支最后重建逐字节相同，输入包五项指纹前后保持。源码/测试实际执行时HEAD仍为计划头、实现尚待提交，以外部frozen-inputs.json七份SHA关联7f21ec00，不混称执行头。后续main使用同一个自有包，需证明所有运行时src/packaging/依赖输入一致，明确不是新打main包；脚本本身直接在main公开命令执行。

最终独立只读代码/规格复核原P1/P2均闭合，无阻断。证据根/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14cj/保存原始失败、签名/构建/包清单、冻结检查、全部公开运行回执、截图、进程观察及源SHA。

边界仍保留：本地确定性模型、mock-keychain、真实下载及生产handoff、假安装器；不是系统钥匙串ACL实际换版、付费模型或两真实zip物理替换。旧真key默认模式的外部API未运行，不能用新增隔离模式替代原真实API判据。因此handoff来源仍待验25项之一，当前仅追加isolatedHandoffAcceptance，原F14ci失败清理及其他旧接受按各自源码头保留历史；新helper/回归及共享helper新字节另记矩阵外。固定901行与raw、其他900行、旧矩阵外接受、原两项开放边界均保持。下一独立切片继续真正两包置换，整体goal active。

main复验完成：三次分支提交以ef3e3bdac936fdd8faa371649ed7b48adcb7b394合入本地main。直接main的36 tests/8files、类型/凭据扫描/完整构建全部通过，35.81秒，0失败/跳过。直接main公开npm隔离命令exit0/37.82秒，同一三次打包启动/正常关闭、生产交接重新加密/消费、正反授权及实际缺失凭据runtime拒绝全部保持。158个观察记录最终无观察残留，外层及应用私有根移除；七份当前源/测试SHA同分支冻结输入。

本轮重用计划头2084af53构建的自有签名包；769项运行时/打包/依赖输入与main逐SHA一致，627项打包dist保持原字节，分支最终重建也与该包逐字节一致。不是main新打包或正式已安装App。原main额外evaluate-current-api.js SHA cfa3c49560be7d710149694d68caeb0760145909c711fae4aaeaa7e057fb4d74及inode468618666保持。

主线恢复后的模型分类快照同样3/1/2，但最终代理是7次授权/1次故意401拒绝；有1次授权请求不在该分类快照覆盖内，未采模型端末尾分类，不推断它的类别或把快照当最终总数。缺失交接阶段没有授权请求，实际createTask明确未配置凭据，模型增量仍0。完整代理轨迹保留，不用分支6次的稳定假设覆盖主线7次。

外部候选登记只更新handoff当前摘要/定位/新隔离模式部分接受；原failureCleanupAcceptance与其他900行、旧outside/原两开放边界和F14cg解析状态保持。来源数25不降，新增helper/回归及共享helper当前字节记矩阵外，原F14ci按其实际源码头保留历史。收尾只读复核后已原字节备份并原子接续canonical；源实际验收头固定ef3e3bda，最后只改文档。已清理拥有的测试包、恢复审计树并归档功能树，分支保留；最终实际状态见外部f14cj/final-state.json。整体goal active，无推送发布。
