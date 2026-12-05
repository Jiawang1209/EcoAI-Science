# F14cb — 完整打包引导与加密凭据原字节验收

固定参考f8f0caabc0ba138c389b3b1edf1cc618c55acb42的scripts/verify-packaged-onboarding.ts覆盖首次未完成重启、无模型跳过、旧安装版本标记、纯凭据历史用户、手动重开、版本变化及换包后的原字节保留。现有EcoAI公开入口已有10检查/8启动，本次扩充该入口，生产src、品牌、identity、配置和依赖保持；没有添加参考原文件名别名。

参考脚本从/Applications复制已安装DAWN并覆盖dist，本次不用此测试材料。分支codex/packaged-onboarding-retention从干净a1f6c984开始，06bcf305计划后构建全新私有arm64 ad-hoc包（40.00秒），严格codesign通过；627份包内dist与配置选取一致，2079输入及共享Electron源样本保持。源包只作受保护输入，所有实际启动均在私有克隆和profile，mock keychain及localhost合成模型/凭据/任务。

## 真实先红及补强

baseline-red旧入口实际10检查/8启动/8正常关闭通过，151.66秒，签名、源保护和清理均通过，但新增17场景门明确缺7项而失败；不能说旧场景失败。首次扩展branch-first达到17检查/15正常启动关闭，182.75秒，但只记录原字节还没有明确的encrypted字段证明，版本完成键又与普通旧完成键共享profile，会被后者短路。encrypted-evidence-red及legacy-version-isolation-red分别保留缺失证据，再加明确加密/不含明文fixture键断言和独立版本profile，未以旧绿色回执直接收口。

最终实现c99f0bca，helper SHA52d690057a09230de79278a7a74c8a1396b28959189240f3f583c8ff67ae15b0。branch-complete实际17检查/16包内启动/16正常退出/11返回用户快照全部通过，173.69秒。11份快照均核configured deepseek、verified=true且encrypted=true、同一taskId、配置原字节、storage sentinel及credentials.json原字节；种子文件明确encrypted=true且不含明文fixture密钥。六份无凭据快照configured为空且从未创建凭据文件。

| 固定参考行为 | 当前实际验收 |
| --- | --- |
| 首次未完成退出，重启仍须向导 | 独立无模型profile第一次只看欢迎并关闭，完整重启仍欢迎；fresh-unfinished-restart |
| 没有配置模型也能主动跳过并持久接受 | 真正走下一页/下一页/稍后配置/跳过后再全进程重启进入首页，配置原字节保留、configured=[]且无凭据文件；model-free-skip-restart |
| 旧完成/跳过版本状态保留 | legacy-version-flags-migration使用没有普通旧完成键的独立profile，核全局完成迁移及两个原版本键/原sentinel/配置保留；legacy-skipped-version-migration另用无任何完成键的独立profile核跳过迁移，原普通legacy-completion-migration也保留 |
| 只存有旧凭据，无任何引导状态 | 清除所有onboardingDone/setupSkipped前缀键并确认空集合，然后全进程重启进入首页，真实解密可用且凭据原字节保持；credential-only-restart |
| 手动重开、下一页退出不丢已接受状态 | 原manual-reopen-restart及再次带保留密钥完成向导两检查继续通过，原任务、配置和原字节保持 |
| App版本变化后仍保留 | 私有克隆package.json和Info.plist两版本字段0.0.7→0.0.8，保留entitlements/flags/runtime重新ad-hoc签名并严格校验；Electron原生app.getVersion真实为0.0.8且物理身份改变，返回用户仍进首页，原字节保持；signed-version-change |
| 换包保留原凭据和provider YAML | 新版本克隆手动再替换后版本仍0.0.8、签名有效、物理身份改变，11份快照含versioned-manual-reinstall；原生产mac-zip、模拟换包及原位覆盖检查均保留 |

版本变更是原生App元数据和重签名的私有测试变体：前端资源保持本次0.0.7构建，截图页脚仍为编译时v0.0.7，不能把截图称作显示0.0.8，也不能称为两个正式发布版本间完整升级。实际原生版本证据来自app.getVersion和两个plist字段断言。未修改checkout的产品版本，也没有读/改正式App或数据。

146项/16文件相关单测、5项Node预检、类型、凭据扫描及完整构建全部退出0，零失败/跳过。branch-package-continuity证实627份dist原字节全部保持，旧2079输入仅外部helper变化；该脚本不在App payload内，因此待main精确核输入/产物连续性后，可用同一新包复验主线。五项相关源SHA运行前后匹配，私有克隆/profile/ZIP/helper/服务和外层环境根均finally清理。已实际查看签名版本首页、未完成重启欢迎、无模型跳过后首页及两个独立版本迁移首页截图。

## 来源接续及范围

证据根/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14cb/保存固定参考原字节、原基线及两项补强红证据、branch-first和branch-complete、完整相关检查与截图。拟仅更新helper来源SHA/新packagedRetentionAcceptance，完整保留其旧installationLifecycleAcceptance；参考verify-packaged-onboarding.ts当前缺席且程序字面消费者为空，功能由现有不同公开CLI覆盖，应以reference-only-unused-source-reviewed并replaced-by-existing-public-entry说明。此表示原源文件本身缺席，不表示功能unused，不虚构import/旧名env接口，也不声称动态使用检索绝对完备。

901固定来源raw586/272/35/8保持；拟待办55→54，其他899行、旧Acceptance、outsideFixedSourceAcceptance及原MCP晚关闭原因未明边界均保全。须独立只读审查后本地main复验、再次审查、备份及原子接续。仅本机macOS arm64 ad-hoc及mock keychain，不能证明真实Keychain、Windows/Linux、其他架构、已发布跨版本App或生产UI下载安装全链。整体goal active，不推送/发布或替换安装App。

## 本地main复验及候选来源

独立只读预审b3d32841f1106453a317365d6793227bf74263bc无阻断，确认固定参考原对象SHA和七类场景映射，随后合入本地main359e29f1e4f8ea4a8811fc74b19360946856645b。实现为c99f0bca7737904efcea5855b81839f86d30b586；分支运行回执head为计划提交06bcf305，branch-source-continuity以实际helper SHA52d690…e15b0关联已提交实现，不能把计划头称作实现提交头。

main重新146项/16文件单测、5Node预检、类型/凭据/完整构建均退出0；main-complete再次17检查/16包内启动/16正常退出/11加密原字节快照/6无凭据快照通过，171.23秒。原生0.0.7→0.0.8变体和重新签名后重装均通过，纯凭据用户重启、独立完成/跳过迁移及未完成/无密钥跳过均通过；“无模型”指未配置模型凭据，测试仍预置隔离用provider/catalog。两个空首页截图可能逐像素相同，独立profile由selectProfile和每次实际app.userData断言/回执证明，不凭图像区分身份。

旧2079输入只有外部helper变化，全部生产输入保持；627包内dist对主线625原字节同，main/child仅已有依赖路径前缀精确替换956/379处后整字节同。额外evaluate-current-api.js在主线构建及运行前后SHA cfa3c49560be7d710149694d68caeb0760145909c711fae4aaeaa7e057fb4d74保持。五项运行源SHA与分支一致、签名及源五样本保持，运行克隆/profile/ZIP/helper/服务与环境根均清理。精确核源包627摘要和共享Electron两样本保持后，已删除owned包根/tmp/ecoai-package-f14cb-52q04u5f；没有删除其他包/数据。

候选仅helper SHA/新packagedRetentionAcceptance与参考verify-packaged-onboarding.ts缺席完整替代映射两行变化；其他899对象、旧Acceptance、outsideFixedSourceAcceptance、两个原边界均保持，raw901分类不变，拟待办55→54。先前test-packaged-onboarding.mjs的替代映射仍为旧运行的历史记录，当前helper全部旧10检查继续通过且新增17场景证明覆盖延续；不重写旧回执SHA。candidate与main实际运行头已可供独立收尾核对，canonical仍待备份后原子接续。整体goal保持active。

最终接续：独立收尾复核无阻断，canonical旧55条版本原字节备份为f14z/current-consumer-queue-before-f14cb.json后原子接续54条。main和审计树各901来源当前摘要匹配，旧Acceptance/历史替代映射/两个原边界保持。功能工作区已确认为archived_worktree，路径及Git工作树记录均移除，分支codex/packaged-onboarding-retention在0999a92ecac8f3a4beac2f93fd1336f3ab978306保留，审计工作区恢复活动；自建包及运行材料根已精确清除。最后仅更新文档收尾头，实际运行验收仍359e29f1，整体goal active，未推送或发布。
