# F14cx：子任务转录模型身份回归断言

整体F14cw完整Node门在4d788982真实结束：624文件中1失败/619通过/4条件跳过，5830测试通过、1失败、22条件跳过；UI尚未执行。唯一失败是run-dir的旧精确期望没包含fixture原本就写出的provider/model。原完整日志、JSON及临时根清理、3631输入保持和main构建保护证据保存在f14cw/current-ci，失败没有被后续定向绿灯替换。

独立codex/child-transcript-model-regression先单独复现同一失败，12通过/1失败。核对既有F14cp功能：history从assistant原消息保留模型身份，读子转录沿只读Pi记录链返回；DAWN最新0d23d417同一精确断言已包含provider="deepseek"、model="m"。因此仅补齐本仓期望，保留整个数组toEqual、原用户文本、工具ID/参数/结果和时间戳。字节比较确认除这一行外测试全文不变；未改fixture、产品、协议、依赖、e2e或任何迁移。

分支定向检查：5文件48Node、1文件12UI全部通过，0失败/跳过；类型及凭据扫描exit0，总13.31秒。受测源在计划提交3342ec2d上尚未提交该测试行，后以24e249e6提交，代码及测试SHA逐项相同，计划勾选变更不作受测代码，不能混称3342ec2d本身已有新期望。独立只读审查无阻断后合本地main；main实际24e249e61a8c7a168a77232bee10ab0e336598a7同组48Node/12UI、类型/凭据扫描再次全绿，12.99秒，0失败/跳过。

现有定向例通过真实SessionManager向私有临时transcript写入并只读翻译记录，相关后端/UI例有明确替身；本次没有App行为变化，不重复无关产品构建或Electron实机，也不以此代替完整Node/UI、真实内核、普通/专门Electron、视觉/性能门。main原631构建文件和额外evaluate-current-api.js的SHA/inode保持，feature无dist，自有检查根已清理。正式App配置/凭据/数据未作材料，无推送发布。

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14cx/`，包括原红灯、参考精确行、分支/main检查完整JSON/log及源SHA。

- [x] 原完整失败及定向红灯保留，测试仅补精确的既有模型身份期望。
- [x] 独立代码审查、分支/main定向绿灯与输入/受保护main构建保持。
- [x] 最终只读候选复核、限定单个池外测试路径登记，固定901来源/旧14outside/四resolved/两原边界保持。
- [x] 恢复audit附着后托管归档，观察路径/Git条目消失及分支保留才关闭资源。

来源队列仍0，整体goal active；F14cw下一步重跑完整门，并补R01并发峰值/R04任务在首页持续执行的直接证据。

最终只读复核后，已将原canonical字节备份为f14z/current-consumer-queue-before-f14cx.json，仅追加一个池外测试路径接受组。全部901行和旧14组逐对象保持，四resolved及两原边界不变；runtimeAcceptanceMain保留既有实际App接受头7878994e，本次mainCheckHead24e249e6仅指Node/UI定向检查。资源项须在恢复audit并实际归档后关闭；旧完整门失败仍然保留，尚未重跑为全绿。

资源最终实证：恢复audit后已观察feature为archived_worktree，原路径与Git worktree条目均消失，792ad9c3功能分支保留；两自有检查根已删除，main631构建及额外bundle SHA/inode保持，两树清洁，才关闭资源项。三次功能分支提交后仅接续本段文档；没有新增App运行声明，完整F14cw门仍待新一轮实际执行。
