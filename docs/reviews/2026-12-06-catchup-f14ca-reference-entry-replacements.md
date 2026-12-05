# F14ca — 真实内核保存定位及参考独有入口替代覆盖

固定参考f8f0caabc0ba138c389b3b1edf1cc618c55acb42。原main41b1be6b的三处参考独有文件（playwright.kernel.config.ts、scripts/verify-windows-icon.mjs、packaging/onboarding.nsh）由现有不同入口覆盖，本次验证时先发现真实内核测试的定位失效，故独立codex/kernel-interpreter-save-target分支先修再审。生产src、依赖、配置和已安装App不修改。

## 先红后绿

基线公开npm run test:e2e:kernel在新构建及私有环境中4通过、2失败，零跳过，6启动/6正常退出。两个失败都在填好Python路径后用页面级保存first点中了排在前面的R解释器禁用保存；已实际查看截图和error-context，Python组内保存为启用。不是Python/R无法启动，也不能把失败归为模型设置；早先进度中的模型表单判断已由现场纠正。

修复只在e2e/kernel-session.spec.ts两个用例中按精确Python解释器group定位文本框及保存，附真实getInterpreters路径回写断言；原实际执行路径输出、结构化错误、R、变量面板、成功/失败账本及ACP借内核断言保留。不调产品行为、跳过条件或超时，不通过IPC替代界面保存，也不加镜像单测。

feature-checks完整公开入口6通过、零失败/跳过/flaky，6正常退出，19.54秒命令耗时。13项/2文件安装身份和PE图标单测、完整构建、类型及凭据扫描退出0。五个相关源SHA前后保持，私有配置/DB/userData/workspace/下载/Jupyter/shell根清理。二进制用既有Python和/usr/local/bin/R，kernelspec均本次私有合成；不取正式App配置/凭据/科研数据。

## 三处替代映射

| 参考独有源文件 | 当前消费者及差异 | 本次证据与边界 |
| --- | --- | --- |
| playwright.kernel.config.ts | package.json的test:e2e:kernel显式选择e2e/kernel-session.spec.ts；normal配置按同一basename排除；test:e2e先build再普通再内核 | 以spec.id+projectName收集1104=1098普通+6内核，交集0、并集完整、与固定参考basename完全一致；实际六内核通过。收集列表中的skipped仅表示--list，不是运行跳过；最初title集合合并了重复参数名而得1085，已保留并修正证据脚本，正式按唯一身份。未运行全部1098条普通用例。 |
| scripts/verify-windows-icon.mjs | release.yml调用verify-windows-branding.mjs，默认app/setup/portable和显式多参数均检查同一批准ICO主组七帧；首app另要求完整ProductName/FileDescription | 7项既有单测及额外三文件实际CLI正向；分别损坏第二/第三文件，退出1且错误确切命中各自文件。PE为合成资源，未执行Windows二进制。初次外部控制脚本Buffer.from(ArrayBuffer)共享缓冲区，第三控制仍败在第二文件，无效控制已保留；改为复制Uint8Array并断言文件名后重跑通过，不是产品修复。 |
| packaging/onboarding.nsh | builder nsis.include接installer.nsh，安装生成GUID；isUpdated从独立Software\EcoAI-Science\Onboarding读取；写resources/ecoai-installation-id及注册表，installation-id.ts读取；保留EcoAI品牌和science.dawn.app | 6项身份单测含Windows新GUID/稳定/便携/损坏回退，静态检查builder宏注入及默认卸载删除Software\${APP_GUID}，与onboarding独立键分开；没有执行NSIS/Windows注册表或跨平台安装验收。与参考customInit提前保存包根标记方式不同，不加原文件名兼容别名。 |

原三个文件当前不存在、程序字面消费者为空（检索src/scripts/package.json/.github/builder）。应按reference-only-unused-source-reviewed并明确replaced-by-existing-public-entry记录，表示原文件本身缺席；不表示功能未使用，不虚构import，也不声称动态检索绝对完备或旧文件名接口兼容。

外部证据根：/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ca/，含完整原失败、trace/截图、feature-checks、multi-pe、absence-source、replacement-consumers、固定参考原字节。901固定来源口径不含本次e2e测试文件，需在报告及独立部分验收元数据记录测试SHA，不扩张901。三处absence候选待办58→55，其他898来源行/旧Acceptance/原MCP时延未明边界全部保全，raw586/272/35/8不变。

scripts/verify-packaged-onboarding.ts仍待自建包内首次未完成重启、无模型跳过、纯凭据历史用户及真实签名版本变化后的凭据字节保留，不能拿上一轮同构建八启动代替。整体goal active；本机验收不等于native Windows/Linux、真实Keychain或跨版本发布。独立只读审查后才合入本地main并复验，不推送/发布。

## 独立审查及main复验

独立只读预审dc19de0bb2af60b012405720f4f32d0767dbe09b（相对41b1be6b）无阻断，认可最小定位修复和三处替代映射。已合入本地main51d9c61d08c4d575d1bb852dd9540fc7bef0eb31。实现提交dc19de0b的e2e SHA为4c4ff95cbb1ff9e15c276a486300f5ad3767e47d92d4e840cd063584e4cc90f0；分支运行回执head为测试前计划提交2a80f63b，branch-source-continuity以实际内容SHA补足到实现提交，不能把计划head说成实现已提交。

main-checks再次完整构建、类型/凭据扫描、13项单测全部退出0；公开内核6通过/6正常退出/零跳过失败flaky，命令19.24秒；按唯一身份仍1104=1098+6，互斥并集完整。main-multi-pe再次正向和两个精确文件负向通过。五项相关源SHA在运行前后保持并匹配分支，主线额外evaluate-current-api.js原SHA cfa3c49560be7d710149694d68caeb0760145909c711fae4aaeaa7e057fb4d74保持，私有根finally移除。

候选来源索引仅三absence状态变更58→55，其余898行逐对象相同、901来源当前SHA全部匹配，raw586/272/35/8、旧Acceptance和两个原边界保全。e2e不在固定901，故通过outsideFixedSourceAcceptance.f14ca记录实现/实际main头及新SHA，不增加来源分母、不改变旧行SHA。canonical须经独立收尾核对并备份后原子接续。整体goal保持active。

最终接续：独立收尾复核无阻断，canonical原58条版本已原字节备份f14z/current-consumer-queue-before-f14ca.json并原子接续55条；main及审计树各901来源摘要全部匹配。功能工作区确认为archived_worktree、路径及Git工作树记录均移除，分支codex/kernel-interpreter-save-target在73634db105e5e78204498ed9f6f5ac900df5756d保留，审计工作区恢复活动。最后仅记录收尾文档头，实际运行验收仍51d9c61d，不扩大通过范围。
