# F14ap 方案确认事务期间的消息与配置准入

固定参考f8f0caab在setConfigOption和真正送一轮前已有方案答中门，本仓缺两行。保留原有停止、回退、模型提交及setModel checkIdle保护，仅恢复两项按session的前置拒绝。

## 业务反例

Native实际answerPlan在自然await期间同步尝试文字、直接图片、plan/thinking/permission。旧6失败1通过：5类入口都接受，真实批准文件系统错误期间配置也接受；其他session控制原本可用。文字/图片增加一次模型请求并改变真实Pi，原批准失败；thinking改Pi、plan提前关闭方案期、permission写入覆盖。夹具初版未声明支持推理却断言配置项存在，已明确加reasoning支持后取得6业务红例。静态类型修正（SDK extension execute形态与RawResponse.data unknown）不作业务红证据。

真实旧Electron两例6.99s失败：private plans归档readFile等待窗口中，public writeToSession返回ok并生成版本2，增加1次HTTP/Pi用户消息，原批准变conflict；public setSessionConfigOption返回ok并在方案仍proposed时将planning关掉。门由真实answerPlan建立，未手工设锁。只延迟本用例analysis/plans/*.md读取，继续调用原fs.readFile，finally恢复原函数及ESM导出，不改变文件结果。

## 修复与验证

- 两条守卫与固定参考逐字一致，未新增协议、队列或锁。
- 基线2文件54项通过。分支方案相关4文件72项4.18s、原停止入口1项1.85s通过。Native完成后配置/真实HTTP消息放行；其他session不受影响；实际ENOTDIR/EEXIST失败后可修改配置、修复路径并重新批准。
- 类型、完整Electron/CLI/UI构建、凭据扫描通过，原direct eval/大chunk提示保留。
- 完整4真实桌面27.26s通过，无skip/flaky：新增两例拒绝且planning/Pi/输入保持、0额外请求，解除等待后真实批准/配置和消息均成功，后续仅1次HTTP；真实重开方案文件指纹/输入/Pi保持、0新增请求。另有既有批准DAG单次执行/实际任务与验收/恢复和中断后拒绝重放回归。
- 8正常Electron退出/4次真实重开，全部私有夹具与外层TMP清理。独立只读复核无actionable findings，未扩展为跨平台或真实外部模型服务验收。

外部证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ap/`。source-proof保存两守卫/Native SHA；红/绿日志、公开收据/HTTP计数/Pi保持、截图/真实退出/清理、review与可重放runner均保留。正式配置/凭据/研究数据未作夹具。待本地main复验；完整catchup goal active，无推送发布。


## 本地 main 最终收据

四次分步提交14843bd4/9f88d22e/de5bb547/e3a0b317，以672bfe11合本地main；合并树a03af29d与分支一致。main5文件73项3.94s、类型/完整重建/凭据扫描及完整4真实桌面26.00s通过，无skip/flaky。8正常退出/4真正重开；两个public并发入口明确拒绝、planning/Pi/输入保持/0额外HTTP，释放后真实批准/配置/消息正常，方案文件和Pi重开持久不重跑；既有实际批准DAG/中断保护保持。Native指纹与分支一致，local-merge.json保存树/源指纹，全部私有根清理核对。本片关闭；完整来源、消费者、构建资源/界面入口矩阵与总goal继续active，无推送发布。
