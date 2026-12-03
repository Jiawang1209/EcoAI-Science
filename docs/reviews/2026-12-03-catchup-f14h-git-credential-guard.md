# F14h Git凭据保护验收（已合本地main）

起点main73951761，codex/git-credential-guard；固定参考DAWN f8f0caab。Gitleaks8.30.1由官方发布地址下载并匹配固定平台SHA，安装到EcoAI独立.cache工具目录；不增加依赖、不随App打包。

## 能力及保留

检查完整index/强加忽略文件、文件名、runtime凭据文件名、指定历史及添加后删除/merge、作者/提交信息、嵌套tag、实际prepush ref输入和CI新ref/手动运行。仅opaque文件标识/行/规则id，raw扫描报告、匹配值、路径和stderr不回显；缺工具/坏报告/无法读Git失败封闭。ECOAI_SCAN环境优先并兼容旧DAWN_SCAN。

保留原commit-msg trailer处理后追加扫描，提供可显式安装的precommit/prepush；当前仓库仅setup --no-hooks，core.hooksPath摘要前后相同。只在临时仓库启用hooks，实际commit被阻止、实际向本机临时bare receiver推送被阻止且接收ref不变；未推送真实远程、改写历史或读写正式App凭据/数据。

CI可复用secrets工作流使用contents:read；package显式needs secrets，release needs package和secrets且always条件仍显式要求secrets成功。保留本仓品牌/版本/锁检查、Windows品牌、打包CLI与应用自测、附件核验及原发行行为。YAML结构/门/权限及保留项静态断言通过，但未触发GitHub Actions或发布。

## 红绿与独立审查

最初21项19失败2通过；核心扫描后19通过2真实hook失败；接线后22全部通过，含index/历史/merge/tag/ref/metadata与本机bare push。独立原22项通过后发现三个P2：本地tracking可能过期造成新ref漏扫；checkout-index+dir跳过symlink的target blob；blob/tree tag当空历史成功。新增5反例旧实现5失败，新实现5通过：新ref扫全部reachable，index mode120000直接从对象库扫描字面blob且不checkout/跟随目标，tag链最终非commit固定错误拒绝。再补私有untracked目标含canary但clean link通过，独立六项复验通过，P2关闭。

首次源码index唯一命中为旧打包隔离测试的已知合成占位符，当前改短fixture，未删真密钥。为防全历史新ref误报这一已确认历史fixture，补精确路径+完整secret字面值+单条provider规则的AND允许项；旧实现1失败2通过，补后3通过，其他路径/同文件其他key/commit metadata仍拒绝，独立复核通过。不放行整个文件或目录，其他规则照常运行；审计SHA/AES向量原精确规则保留。

最终31项全部通过44.49s；最终当前index扫描通过，类型/完整构建及EcoAI发布静态核验通过。独立多轮审查无未关闭P0/P1/P2。此为真实Git/扫描器/临时本机bare运行，不声称Windows/Linux或远端CI已实测；App执行代码未改，不把前轮Node/UI/Electron/视觉/内核成绩冒充本轮新跑。

外部证据/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14h/保留各red/green、index、setup-no-hooks、types/build/release-static、workflow-static及hooks前后摘要。旧scripts/test-installation-onboarding.mjs仅改测试占位符，尚未重放，其F14f之前引导预期需后续独立对账；不作为本轮产品验收成绩。其余F14全池与goal仍active，接着本地main合并与复验，不推送发布。

## 本地main验收

F14h最终补记：8次分步提交以174d14e0合本地main，树794e0fbd与验收分支一致；main31项真实Git/扫描器、当前index、类型/完整重建、品牌发布及workflow静态核验通过，core.hooksPath摘要不变。保留分支和外部证据，原生归档干净已合worktree；后续旧打包引导脚本与其余F14全池继续，总goal active，不推送真实远程或发布。
