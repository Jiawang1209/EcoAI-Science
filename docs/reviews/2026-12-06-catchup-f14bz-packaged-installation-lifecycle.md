# F14bz — 安装生命周期验收补齐

固定参考 f8f0caabc0ba138c389b3b1edf1cc618c55acb42 的 test-packaged-onboarding.mjs 验证生产mac-zip、原目录覆盖和完整用户保留。EcoAI既有 test-installation-onboarding.mjs 有私有克隆/profile、正常退出、输入包签名及五样本保护，但自动替换仍是模拟文件实例。本次扩充现有公开入口，不改产品更新、凭据或物理身份实现。

保留原六次启动，增加生产本机安装器mac-zip和原目录ditto覆盖，实际八启动、十项检查：首次欢迎、接受后重启、生产换包、模拟自动替换、手动重装、手动重开下一页退出后的重启、保留密钥下再次走完向导、原位覆盖、独立新用户、旧安装完成键迁移。每项仅在真实断言通过后记入scenarioChecks。返回用户共八份retentionSnapshots核同一taskId、合成deepseek配置、已解密状态、配置原字节和localStorage sentinel。

生产部分用私有esbuild模块导入原本机安装器，系统ditto生成本次自建包的ZIP，调用真实mac-zip换包及成功回调中的原preserveUpdatedOnboarding。文件物理ID确实改变、旧包备份存在，callback绑定新文件ID而窗口接受scope保留。原位覆盖不移动根目录，核前后根inode相同且文件身份改变；已接受用户仍进首页。产品版本保持0.0.7，验证同构建物理换包和保留语义，不等于跨版本发布/迁移或UI下载安装全链。

独立新profile先确认欢迎、无凭据、无旧sentinel；随后在同次启动设置旧安装完成键并reload，核全局接受迁移、旧键/sentinel/配置保留，不凭空生成凭据。手动重开再完成向导时，模型页明确显示已填deepseek，未重填密钥；计算环境可选，按真实条件完成最后一步。

公开命令仍为：`node scripts/test-installation-onboarding.mjs <私有测试包可执行文件> <绝对外部新证据目录>`。保留原路径/旧回执预检，拒绝把证据写入源包或checkout，不改参考中仅凭env运行的接口；没有新增原参考文件名别名。

## 先红与实际运行

本次从干净分支构建私有arm64 ad-hoc包（40.93秒，--dir/--publish never），codesign严格校验通过，627份包内dist匹配配置选取；原2079输入和共享Electron源样本保持。没有从/Applications复制或使用正式App。

旧脚本先6启动/6包内页/6正常退出、passed=true及源包保护通过，但新增验收门缺结构化场景、真实换包/原位及完整保留证据而失败；不能称旧六场景失败。补到八检查后继续逐项比参考，另两项保留密钥完整向导/旧完成键迁移先缺席，再补入，最终十检查仍八实际启动。baseline-red和additional-cases-red均保留。

首次扩展运行在第二次启动过早读到verified=false，configured中的合成密钥仍在；源码明确启动页面后5秒异步预热。沿用旧脚本已有20秒就绪poll，保持verified=true标准，没有移除或放宽解密检查。branch-first的失败回执/日志、两启动两正常关闭及根清理保留。

最终branch-complete八启动/八包内页/八正常退出，十检查、八保留快照全部通过，138.91秒。生产换包文件ID不同、回调绑定正确；原位覆盖根inode相同、文件ID不同。签名/五样本/源身份不变，克隆/profile/ZIP/生产helper及外层隔离根均finally清理。已实际查看生产换包首页、原位覆盖首页、保留密钥模型页、旧完成迁移首页截图。

13文件103相关单测、5项Node预检、类型/凭据/完整构建全通过，零失败/跳过。重建后baseline的全部dist保持；唯一变化输入为App payload外的外部测试脚本，因此原私有包可继续用于main复验，需逐项核输入连续性。

## 范围与接续

外部证据根 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bz/`。fake模型/发布源均loopback，mock keychain、合成任务/凭据/配置、私有workspace；未读正式配置/凭据/科研数据，未替换已安装App。此为本机macOS arm64包内页面及真实文件操作验收，不扩大到真实Keychain、Windows/Linux、其他架构或外部服务。

拟更新现有helper来源行的SHA/新部分回执，并单独审阅参考 test-packaged-onboarding.mjs 的缺席：原文件当前无字面程序使用，功能由现有不同公开入口替代。缺席不等于功能未使用，也不虚构原文件import；须独立确认完整场景映射/main实际复验后才接续来源索引。固定901口径、旧部分验收、其他来源和MCP原时延未明边界保留；整体goal active，不推送/发布。

## 本地 main 复验

实现07b21ea9、报告b7cc1a4d经独立只读审查无阻断后合入b2f3add9d19939f17f4aee1ad5d5466161ebc655。主线103项/13文件、5项Node预检、类型/凭据/完整构建全部退出0，零失败/跳过。main-complete再次8包内启动/8正常关闭/10检查/8保留快照通过，141.31秒；五项源/生产依赖SHA运行前后保持并匹配分支。

main的2079个旧构建输入仅外部helper改变，全部生产src保持。包内627份dist与主线对比，625原字节同，main/child仅既有依赖前缀精确替换956/379处后整字节相同；额外evaluate-current-api.js按前次接受SHA保持。因此使用本次新包复验main有明确输入/产物连续性，未重建第二个App包。自建包源627摘要再次核验、共享Electron两样本保持后已精确移除本次owned包根，私有克隆/用户/ZIP/helper/外层环境根也已清理，证据与截图保留。

独立预审支持参考 test-packaged-onboarding.mjs 的缺席以replaced-by-existing-public-entry说明，映射普通重启、旧完成状态、手动重开/完成、手动重装、生产mac-zip、原位覆盖和完整保留。候选仅两行更新，其他899行、旧Acceptance、三个accepted类别和MCP未明时延边界完整保全；raw586/272/35/8不变，源SHA只有helper一行变化。拟来源待办59→58；不是减少产品功能，也不承诺参考原文件名/env接口。canonical仍须备份后原子接续，实际验收头固定b2f3add9、文档提交头另记，整体goal active。

最终接续：独立收尾复核无阻断，旧59条canonical原字节备份为f14z/current-consumer-queue-before-f14bz.json后原子接续58条；主线/审计树901来源逐项匹配，旧验收/原MCP边界保全。功能工作区确认为archived_worktree、路径及Git工作树均移除，分支b7cc1a4d保留，审计树恢复活动；自建包根已删除。最后仅接续文档头元数据，实际验收头仍b2f3add9，整体goal active，未推送/发布。
