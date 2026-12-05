# F14bl — 科研协作执行链消费者验收

在独立codex/remaining-source-audit工作树接续本地main ccf82df8，固定参考f8f0caab。完整阅读20来源32hunk；20完整文件均与已接受7bb06cb0逐字节相同，当前未发现需要新实现的功能缺口。本轮产品源码不变，只在17aa42a5加强两个现有桌面用例：真实展开团队状态区，断言可见并滚动到位，保留原业务/文件断言。不把该验证改进称作产品功能开发或伪造业务红灯。

## 来源与行为

来源SHA、全部差异、99条具体运行时字面import/re-export边及验证输入指纹保存在current-consumer-classification.json。esbuild分CJS/ESM对744入口bundle:false/write:false解析，零警告，不写构建；不覆盖type-only、计算路径或每个导出的执行。

artifacts/task-paths与task-versions保留更严格的物理路径绑定、硬链接/非普通产物拒绝及异步前后重新检查，内容版本仍在验收前后核对，不宣称任意Shell沙箱。TaskScope仅新增有界、可选host-only pathBindings，不增加工具或文件权限。science-environment schema从science-reuse原样拆出并re-export；science-acceptance与环境模块改读直接定义，类型路径整理不减弱known状态指纹/解释器约束。

agent-usage-totals的coverageVersion:2、TaskObservation、budget和science-pipeline均保留cacheWrite第四项计量和partial/unknown语义。固定宿主汇总没有模型执行，因此四项用量明确为0；汇总只复制已验收事实，不产生新科学结论。mailbox将新消息入队和解除暂停在同一持久事务提交，重复requestId不解除暂停；tools保留与当前subagent/orchestration实际适配器一致的handoff在前、contract在后参数位置，不只根据签名差异推断功能丢失。

task-delivery-notice只在当前binding缺失时允许恰好一个同child/epoch的started历史事件，并匹配team/task/attempt/attemptId；存在不匹配binding不允许回退。原live owner、drained/current result、失败、无receipt及零提交守卫保留。

recovery先恢复Bot再决定批准方案暂停，旧团队未知效果不自动重放。runner在中止后拒绝RPC，强制结果结算前先解析最后无换行NDJSON以保留安全诊断；对旧Team有意丢弃无效的可选observation而保留原成功/失败，提交标记、证据和版本仍独立校验。4项真实NDJSON/落盘控制证明已知用量0/13/17和unknown-run，缺用量在启用token限制时阻断下一次准入，不能把这一兼容取舍笼统说成参考较弱。

scheduler保留结束/中止守卫、流水线与批准方案审阅预留、严格任务无冻结scope则拒绝派发，以及中止时有界childDiagnostics。science-execution在解释器元数据等待后、真正spawn前再检查取消并执行beforeDispatch路径复查。R普通执行仍可用，但没有未经证明的可复用依赖闭包。team/types为同一protocol类型来源及诊断字段顺序/注释整理，实际值导出的消费者另行索引。

## 分支证据与边界

43文件315项通过（71.09s，无跳过），含真实Pi/Node子进程、NDJSON、版本/物理路径、冻结方案/预算/恢复、流水线/派生重跑及公共协议。补充严格探针经产品task tools无条件执行Python和指定/usr/local/bin/Rscript，核对实际报告、结果JSON和脚本SHA；Python有匹配的dependencyBound证明，R明确无该证明。两项均成功；R CLI实际解析至本机4.6 framework。全部为私有合成工作区，非科学有效性、真实供应商或外部服务验收。

最初315项已通过，但外部严格探针.ts被当CommonJS而在top-level await转换时失败，产品探针尚未执行；旧wrapper/错误日志及已清理根保留。只将同一探针内容复制为.mts并单独重跑，2项真实执行通过，没有重复315项或修改产品来消除工具错误。最终main仍会完整复验。

18项选定实际Electron通过（149.13s，零失败/跳过/重试转绿），27次正常启动/重开，无指定关闭错误/超时/回退，owned根和夹具清理。覆盖顺序/并行批量、有效历史项复用且只重跑失败项、流水线pass/revise/blocked、五种工具契约、三种预算/进程树中止、实时纠偏/epoch约束和批准方案恢复。人工查看顺序/并行状态实际展开截图及只读契约写入被宿主阻断截图；非git合成夹具的产出探针仍明确未知，不将该总览当已核验Git产物。类型与凭据扫描通过。

分支18项运行头ccf82df8，运行时工作区含两项尚未提交的e2e改进；before-desktop/branch-fingerprints记录2033完整NUL安全输入前后相同。随后提交17aa42a5，committed-input-identity.json将全部2033实际输入与该提交Git blob逐项核对相同，这是事后提交身份补证，不冒称测试修改在分支运行前已提交。相较本轮初始清单仅两e2e文件变化，2031其余输入、587UI及5产物未变；产品构建输入未变，本轮复用F14bj已接受产物，未宣称重新构建。

两个本地新增来源在固定参考中不存在，referenceSha256明确为null；初始按空diff基底计算的哈希表另存review-inputs-empty-reference-hash.json，最终20来源身份与原901行队列逐项核对一致，不把不存在的参考当成空文件。

证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bl/`。此时仅测试提交与分支验收完成，main复验及20来源索引提升待独立复核和本地合并；总goal active，剩余平台/包/脚本/公开入口边界保留，无推送发布或正式App数据/配置/凭据变动。

## 独立复核

独立只读审查重算20来源固定/当前/7bb身份、99入边及验证指纹、2033输入的事后Git blob身份，核对核心调用语义与原始27份退出记录，未发现阻断问题。仅测试与验收记录进入本地合并；该复核不代表main已通过，20来源状态待main复验后提升。

## main 复验与来源状态

测试17aa42a5与审查记录9e9ed6a5经b42644f2c8848760b4c8ef9b06bf682612e4624f合入本地main。该main上43文件315项再次通过（75.23s，无跳过），两项严格Python/R实际执行再次成功，已知环境指纹与分支完全相同；原18项桌面通过（154.38s，零失败/跳过/重试转绿），27次正常启动/重开、无指定关闭错误/超时/回退，所有owned根清理。两侧是相同案例复验，不累计为630项或36个独立案例。类型与凭据扫描通过。

main运行前后2033完整输入、587UI、5产物未变，2033输入和587UI与分支完全相同。CLI/preload/MCP服务3产物原字节相同；主进程和子进程仅956/379处共享依赖路径前缀不同，精确替换已观测前缀后整个字节相同；继续复用已有构建，没有新构建或正式App换包。main实际验收头b42644f2已包含测试提交；分支早先的工作树运行及事后17aa身份补证保持原记录，不混淆时间。

901行当前/固定参考SHA仍逐项一致，产品源码候选原始分类仍585 exact、270 changed、35 local-only、11 reference-only。仅20来源的消费者状态提升，生成的本检查点队列为585字节相同、165当前消费者记录、48仅差异阅读、103待补索引，剩余151（171减20）。最终落地会保存旧canonical并替换本检查点队列；runtimeAcceptanceMain固定b42644f2，最终只改变这两份文档的提交不冒称新一轮运行。来源数不是功能数或完成百分比，平台/包/脚本/公开入口未自动接受，总goal继续active，审计工作树保留接续，无推送发布或正式App数据变动。

独立收尾只读复核重新核对901行固定/当前身份、20行范围与151计数、全部2033实际main输入的Git blob及原始27份退出记录，确认无阻断。最终文档和canonical在本检查点一并落地，实际验收头与最后文档头分别记录，不以源码索引替代余下运行/平台验收。
