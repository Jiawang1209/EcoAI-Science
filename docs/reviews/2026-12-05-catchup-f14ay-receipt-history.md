# F14ay 执行历史展示宿主验收状态

基线main `b0454937`，固定DAWN `f8f0caabc0ba138c389b3b1edf1cc618c55acb42`，独立分支 `codex/restored-receipt-event`。外部证据根 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ay/`。

## 实现范围

当前settleRun已有事件receipt，但RunHistory缺对应显示；旧meta恢复经过store.update时又少写事件receipt。分别补本次patch.result.receipt.state和参考历史展示行，增加参考3英文词条，完成当前与恢复历史的通过/阻塞/未通过展示。

只显示事件自身的宿主决定，后续当前任务回执不反写旧事件。保留本地未记录耗时/RunUsage/未知用量语义，既有epoch、序列、截断、暂停/预算不改。恢复显示的是既有宿主回执，并未重新执行任务或重新科学验收旧产物。

## 反例及分支验证

- 新Node/UI11项：9有效失败、2无回执/不倒推阳性通过。三个receipt状态的store事件/cold公共投影，以及中英两种语言的历史显示均缺；当前任务有accepted也不为旧事件补造决定的对照通过。
- 实际Electron两有效红例12.22s：当前live事件已有accepted/blocked而显示0；保存原索引后迁移真实meta，恢复事件receipt丢失且显示0。原索引备份/meta/输入SHA保持，legacyHistory=true。初次脚本选中关闭外层details里的历史，未先点击任务记录tab，导致可见性失败；desktop-initial-hidden-history另存，不作业务反例。最终有效用例通过真实writer→记录→关键执行历史展开。
- 8组85项3.34s通过，覆盖新Node/UI、store/公开投影、旧索引恢复、用量降级、运行总览和i18n全目录；类型/完整ElectronCLIUI构建/凭据扫描通过。
- 完整9真实桌面49.42s通过，无skip/flaky；20正常code0退出/11真正重启，包括新2例、原后台宿主回执2例与契约5例。新增两例先通过真实Native/Pi写入/只读阻断生成文件和receipt，第一次真正重启后公共getRunOverview确认disk、Native未绑定；保全rename私有索引到backup，通过公共subscribeSession恢复旧meta，UI当前/迁移后状态各1、receipt对应accepted/blocked、legacyHistory仍保留。再次真正重启，cold/live history完全相同、epoch仍0/结果不变、不重复结算事件。meta/原索引备份/输入/产物SHA保持，全部自有根清理。
- 原始请求完整保留；从真实next-prompt源码取system并要求无tools独立复算。新两例执行4→4、raw5→6、辅助建议1，界限最多2个精确无工具建议，其他新增请求必须0。保留默认空草稿/400ms功能，不称0全部请求；其余背景组原请求计数规则保留。

旧/新恢复记录实机图已查看：结算行增加“宿主验收通过”，当前成果未重验/旧用量未知的提示保持。模型API决策来自localhost夹具；NDJSON子协议、文件/工具门/宿主回执/真实Pi进程和Native旧索引恢复是真实链路，不宣称外部模型遵从或科学准确性验证。不使用正式App配置、凭据、研究数据，不推送发布。

独立只读复核未发现可操作缺陷，审查源码/调用/固定参考及现有日志JSON，未复跑测试/构建或检查截图；父任务检查红绿截图。main收据待追加；完整功能/来源/资源矩阵继续active。


## 本地main复验

4次分步提交5f9834ed/20f5862e/e46f72cb/482f41f4，以7c4b221b合main，合并树a0181c9f与分支一致。main85项3.39s、类型/完整重建/凭据扫描及完整9真实桌面50.58s通过，无skip/flaky，20正常code0退出/11真正重启。新增两例live/恢复UI均1、API事件accepted/blocked准确，原meta/原索引backup/输入产物SHA与legacyHistory保持；各两次重启history/epoch/结果不重复，执行4→4、raw5→6、精确无工具辅助1，独立读取实际源码system复算及私有根全清。

运行前记录的三个产品源文件和UI入口指纹与分支相同；Electron原始bundle SHA不同，仅956处共享node_modules相对路径前缀，精确归一后与main字节完全一致。main-build-comparison.json保留原始/归一范围，不称原始bundle一致。独立只读复核无待改项；此片关闭，其余来源/功能/构建资源矩阵及总goal active，无推送发布。
