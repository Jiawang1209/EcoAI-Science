# F14bo — 执行边界、历史与远端消费者验收

接续2247b576，固定参考仍f8f0caab。在codex/remaining-source-audit逐项读16来源21hunk并核整文件SHA，16文件均与7bb06cb0逐字节相同；沿差异读当前关键实现和消费者，未声称重读/执行每个未变行或导出。本轮没有确认新的产品缺口，产品实现0改动；71acf7dc补两项现有历史恢复逻辑的行为测试，不冒称已有实现现存红灯或新开发功能。

## 差异与消费者

744入口经esbuild bundle:false/write:false按CJS/ESM解析，28条emit字面运行时入边，零警告。type-only、计算路径和所有导出不在范围；runtime/types的零条运行时入边符合其类型API性质，native/backend/history中的type消费者另列，类型检查与实际调用另证，不伪造运行时import。字符串IPC也不只靠字面图证明。

bot/context接收结构化receipt产物路径，不再重解Markdown；lexical scope/存在性/去重保留，物理路径真实性由backend传入的realpath/stat或远端回调核对。bot/delivery先判native能力，不合资格的owner保留结果；仍以持久历史回执确认送达，失败挂起、显式恢复。cli/context只有EcoAI文案及空格差别，保留dawn协议/环境变量兼容、独立DB、初始化失败close及原会话恢复。

execution-boundary/plan-mode/route-evidence补只读science_batch_status，路线只读还补subagent_context_sources，不能借此放行写入/运行；讨论限制只取实际当前用户分支，方案保护与指纹存档/恢复不变。file-browser将editor操作移到独立code-document schema，operations仍注册，恰一owner及human-only路径保留。subagent-control中止必须带正expectedEpoch，旧running/queued代次请求在mailbox前拒绝；handoff-sources要求resultEpoch等于当前epoch，receipt仅历史来源，不代表当前文件真实或授权。

remote/ssh exclusive writer增加settleOnAbort，在CLOSE不回时仍有界失败/释放队列，并使用捕获的SFTP连接清理；真实ssh2回环含迟到OPEN/CLOSE、已有目标保护与安全原子覆盖控制。runtime/history后到相同toolCallId结果先撤旧caseResults再收新字段，两项新测先证明初始卡存在，再检查plain/空results替代后仅一条历史且旧卡消失，其他历史顺序/skill信任/孤立结果不变。session-usage/research-usage补cacheWrite及逐字段partial/unknown/overflow，visibleTokens仍input+output，不估算价格。runtime/types、store/settings只排序/格式；subagent/protocol的TaskSettings指向canonical协议类型，运行时常量/事件schema不变。

## 分支验收

28文件351项通过，33.59s，零失败/跳过；含真实CLI/PTY与私有DB、实际回环SSH、冻结交接、epoch正/负控制、用量、文件schema和历史/UI恢复。类型和凭据扫描通过。

7文件28项全选实际Electron通过（133.11s，零跳过/失败/重试转绿），包含讨论→执行、批准方案真实存档/人为更改保护与agent更改恢复、路线只读/原步骤、同子任务跨epoch、CLI原始图片/原会话/重启、远端文件浏览错误保留原origin及Bot派发/丢响应重试。30次正常进程退出（部分案例重启），指定关闭超时/失败/回退为零，owned根和夹具清理。查看真实远端错误保留内容及旧epoch草稿失效截图。回环SSH/受控模型/程序夹具不当外部供应商或独立科学验证，不使用正式App配置/凭据/数据。

分支运行头29bef30a，工作区只有history测试改动；桌面运行前后2033 NUL安全输入、587UI和5产物全同，随后71acf7dc提交的全部2033 Git blob已核对，这是事后身份补证。相对F14bn已接受构建仅tests/runtime/history.test.ts输入变化，产品输入和587UI/5bundle原字节均未变，本轮复用已接受构建，不宣称新构建。

证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bo/`。当前只完成分支验收，需独立审查、本地合main及原351/28复验后才提升16来源；canonical仍135。预期候选119为来源证据数，不是剩余功能数。平台/安装包/脚本/公开入口及真实外部服务边界保留，完整goal active，无推送/发布或正式App变更。

分支阶段独立只读审查无阻断：核16来源固定Git对象/21hunk及消费者/测试指纹、2033实际输入Gitblob、28/351及28桌面/30正常退出/清理和截图；认可两项测试行为语义及type-only/桌面前后采样/事后身份补证/复用构建边界。main尚须原组复验，canonical未提前升级。
