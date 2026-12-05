# F14bp — 恢复可读凭据的更新交接

从ada2b9f4的119来源队列继续，在38项src只读预检中确认credentials的真实遗漏；其余37项继续deferred。独立codex/credential-recovered-handoff，设计e45e3cc2，实现7de624d3。产品只改src/electron/credentials.ts一条遍历及相邻注释，不改UI、OS适配器、安装身份、交接箱或接收端，不推送发布或替换安装App。

## 复现与修复

安全存储暂不可用时保存一条新凭据，旧密文会留在undecrypted。恢复后get已经能读这些值，但导出仍只遍历entries；换包前交接遗漏恢复可读的模型、视觉、MCP、SSH及通道密钥。新版二进制换用另一钥匙后，这些密文无法直接读，原接收端也没有其明文交接来源。

原8文件70项通过。加入三项行为覆盖后，71控制通过、2真实失败：恢复后导出缺项，以及sender→真实AES-GCM交接箱→另一模拟二进制钥匙的receiver无法恢复扩展密钥。仍不可读/已删除/当前新值/空串及导出不写文件的控制保留。Electron Node隔离进程同样复现：15个检查中只有exportIncludesRecovered、receiverRecovered失败，子进程code1，其他控制通过。所有失败报告和owned根清理记录保留，没有用“新增测试原来就过”冒充红灯。

最小修复对entries和undecrypted键名取Set并集，仍逐项调用原get，保留正常表优先、可读空串、跳过仍不可读值和已删除项，导出不迁移/重写文件、不额外warm。修复后8文件73项通过，零跳过/失败；类型、完整构建和凭据扫描通过。当前来源与固定f8f0caab的功能差异在本方法上已补齐，其余品牌/既有注释差异保留。

## 实际运行及边界

外部可重放electron-workflow.mjs由esbuild从当前3个产品helper源码编译，在真实Electron Node进程执行；safeStorage端口和机器ID全为合成替身，文件、AES-GCM加密交接、读取/删除/重新加密接续为真实私有文件操作。模拟临时锁定→另存新值→恢复可读→导出→用户删除/替换→新二进制钥匙接收，全部15检查通过，code0、根清理。没有加载系统safeStorage或访问Keychain，stdout只记录布尔结果/ID/长度/SHA，不记录凭据值。

这验证改动helper的Electron运行时，不宣称实际安装App升级、原生Keychain ACL迁移、跨平台安装包或真实密钥验收；没有运行完整App UI或另造产品测试钩子。UI未变，587UI产物仍逐字节保持已接受内容，Electron/CLI生产入口完整重建。

744入口解析包含38个预检target，但本轮只对credentials的2条emit字面消费者入边索引：electron/main和scripts/evaluate-current-api.ts（该外部API评测只解析、未执行）。其余174边仅定位、不提升37项来源状态；type-only/计算路径和每个导出不据此接受。sender实际在main更新交接回调使用导出值，receiver留有hasStored/当前可读值保护，分别由完整交接测试验证。

分支unit/runtime/checks运行头e45e3cc2，当时工作区有3个源/测试文件改动；runtime编译器在启动前记录三个helper实际SHA。运行后7de624d3提交，全部2033实际输入与其Git blob核对；全量快照在运行/构建后采样，不冒称unit启动前已采样。构建文件另记录，等待独立只读审查、本地main合并及原73项/同一Electron流程/完整构建复验，才更新credentials这一行及新SHA。canonical目前119，其他900来源及37项deferred不提前提升。完整goal active。

证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bp/`，包括baseline/red/branch-unit-report、red-evidence、red/branch-electron-workflow、credential-feature-classification、committed-input-identity和branch-checks。preflight工具最初误把reference-only路径当本地文件，诊断及nullable修正保留，未影响产品或后续真实失败分类。

分支阶段新独立只读审查无阻断：核固定参考功能等价、正常优先/空值/删除/不可读守卫、三项测试和真实红灯、实际Electron Node helper/真实AES-GCM箱及合成端口边界、清理、完整构建检查与事后提交身份。认为此纯helper修复验收范围适当，无需增加真实Keychain或安装App操作。main仍需原73项及同一helper流程/完整构建复验，source尚未提升。
