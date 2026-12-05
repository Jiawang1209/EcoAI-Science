# F14ax 前台子任务宿主回执

基线main `b564adb2`，固定参考DAWN `f8f0caabc0ba138c389b3b1edf1cc618c55acb42`，分支 `codex/foreground-subagent-receipt`。外部证据根 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ax/`。

## 行为与实现

前台subagent在宿主已完成契约/文件验收后，render仍只返回子模型原文或失败原因，父模型和持久化Pi工具结果缺完整receipt。F14an修复的是后台start_subagent的异步回传，未覆盖此处。按固定参考，在render成功/失败分支前处理r.receipt，返回固定提醒和JSON序列化宿主回执；无契约输出、截断、parallel顺序和chain停止提示保持。

只有一行产品源码变化。此次不合并历史用量、forced迟到消息、非法观测、工具说明或恢复事件receipt等其他执行链候选，它们继续独立追证。

## 反例

- 实际createSubagentTool、私有FS/OrchestrationStore和Node子进程测试：5失败1无契约阳性通过，accepted/blocked/invalid/parallel/chain的receipt均已在宿主，但工具正文缺失。初次夹具错将read-only与outputs组合，以及将可选isError的undefined当成错误；保存tool-initial-invalid-contract.log，修正有效设置和可选布尔语义后才取得上述红例。
- 实际隔离Electron/Native/Pi三红例13.39s、3正常退出。真实工具名subagent，写入通过/只读阻止写入/缺输入预检；源输入SHA保持，账本accepted/blocked及UI卡已存在，但父模型HTTP与Pi toolResult仍只有子输出或简短错误。失败位置均在缺少完整回执标记，不是前置加载或文件检查。

## 分支验证

8组93相关测试2.73s通过；类型、完整Electron/CLI/UI构建及凭据扫描通过。实际完整10桌面50.27s，无skip/flaky，20次正常code0退出、10次真正重启，全部私有根清理。包括新增前台3例、后台宿主回执2例及既有契约5例（写/只读/真实shell执行/缺输入/独立审阅）。新增3例逐字段比较HTTP工具文本、Pi工具消息和宿主receipt；重启后仅有一条原工具结果，输入/产物SHA和宿主结果保持，新增3例重启0模型请求。红绿实机图已查看，wire/Pi验证脚本另独立重算。

模型决策由localhost夹具提供，文件读写、权限拒绝、Pi子进程、宿主验收与持久化是真实链路。未宣称外部模型一定遵从回执或这是科学准确性验证。提示明确区分文件/格式检查与科学验收。

## 后台回归计数校正

首次完整组8通过2失败50.83s，失败都是原F14an后台回执用例的“重启新增全部请求0”计数。没有改产品建议功能：在独立旧main b564源码/真实main产物完全一致的控制工作树，仅加入完整raw请求保存，原断言仍在，同样两失败12.19s/4正常退出。两例均6→7，新增请求首system精确等于src/suggestions/next-prompt.ts且无tools；这是默认空草稿400ms下一句建议。完整原始JSON、控制源/产物SHA、独立分类和失败trace全部保存，控制工作树已归档。

e2e/subagent-host-receipt.spec.ts保留完整请求，改为仅识别该精确且无工具的辅助请求，至多一次；其他新增请求全部必须0，原始delta必须恰等于辅助delta。最终两例原始6→7、执行5→5、辅助1，独立脚本从实际源码取system再复算。没有填草稿、禁用建议或放行任意额外推理，不声称这两例0全部模型请求。

独立只读复核无Critical/Important/Minor待改项；审查源码/测试及原始请求/控制/回执JSON，未亲跑测试或构建。main收据待追加；正式配置/凭据/数据未作测试材料，不推送发布。完整追平目标继续active。


## 本地main复验

4次分步提交224c9f9c/37ddb593/5fe272fc/b6b73e5e，以ab94c3b5合本地main，合并树ea1836c1与分支一致。main93项2.65s、类型/完整重建/凭据扫描及完整10真实桌面50.05s通过，无skip/flaky；20次正常code0退出/10真正重启。新增三例HTTP/Pi/宿主回执逐字段一致，源输入/产物SHA、唯一原工具历史及宿主结果重启保持，新三例0新增模型请求。后台两例独立复算执行5→5、raw6→7、精确无工具辅助1；未放宽任务重跑门，全部私有根清理。

执行相关tool/executor/store/Native四源文件与分支提交树一致；UI入口一致。runner预存的是App/主进程/UI入口指纹，相关执行源码另在未变提交树中补核，main-build-comparison.json明确区分时间/范围。Electron原始bundle SHA不同，仅956处共享node_modules相对前缀；精确替换此前缀后与main字节完全相同。没有冒称原始bundle相同。独立复核无待改项；本片关闭，其余完整来源/功能/资源矩阵和总goal active，不推送发布。
