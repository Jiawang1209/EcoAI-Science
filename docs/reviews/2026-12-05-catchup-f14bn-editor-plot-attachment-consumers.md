# F14bn — 脚本、图像与附件消费者验收

接续main 91074efa和F14bm中断后暂存的15个renderer来源，在独立codex/remaining-source-audit完成15来源22hunk阅读。固定参考f8f0caab，15完整文件仍与7bb06cb0逐字节相同，未确认新的产品功能缺口；只在83ab405b增强现有plot-gallery E2E原生导出名称验收，产品实现不变，不把已有能力称作新开发或伪造业务红灯。

## 来源与调用

current-consumer-classification.json记录当前/固定SHA（缺失参考为null）、具体消费者和验证输入。744入口以esbuild bundle:false/write:false分CJS/ESM读取31条已emit字面运行时import/re-export边，零警告，不写构建；不覆盖type-only、计算路径及每个导出。code-document通过operations注册表进入运行时，字符串派发的human IPC由协议、本地/回环SSH文件测试及实际桌面另行验证，不能仅以import图代替操作调用。

code-document为额外human editor IPC schema，严格限定project/session/connection恰好一个owner和版本响应形状，不注册为AI工具。code-editing-context以scope拥有的稳定facade避免逐token重建代码块，旧scope动作忽略，editStatus/noScriptEdits订阅使审阅状态仍更新。code-editor-ai保留一次性冻结快照，CRLF匹配归一、重复快照/标记注入拒绝及dawn标记兼容；extensions处理Chromium多行全选替换，保留IME/只读/不可取消/多选/部分选区原生路径和单步undo。

composer-input-surface将语言纳入memo fingerprint，回调抽到latest-callback，以layout effect更新最新已提交closure，保留当前undefined能力缺席、返回值、拒绝与同步异常。未声称可以调用已移除能力的旧函数引用。Markdown订阅语言/editStatus、保留0块高度上界的既有transcript布局；script-preview只加语言订阅，保留异步高亮、始终可读原文及拥有者编辑入口。context-meter仅外部agent解释改为EcoAI，外部kind用量等由单元模拟，不声称真实外部agent服务已验收。

kernel-plot-gallery/image只加语言刷新，历史跟随/固定旧图/跨scope隔离、modal/原始尺寸/Escape/focus及原始数据URL导出逻辑保留；model仅导出前缀dawn-plot→ecoai-plot，MIME编码/过大与不支持输出守卫/稳定ID未变。thread-gutter监听实际布局与窗口resize，清理CSS变量/observer/事件；原dawn CSS协议名保留，classic gutter有单元模拟，没有原生Windows声明。附件store/hook把File/图片引用保留在同window同owner内存中，空owner删除，不在这里引入持久化或IPC；异步更新closure仍绑定原owner。

## 分支与实际运行

29文件353项通过（13.75s，无跳过），覆盖协议/真实文件/回环SSH、CodeMirror输入与历史、快照/稳定closure、实际React组件状态、图像模型/查看器、Markdown/脚本预览、草稿/附件失败恢复和gutter。类型与凭据扫描通过。

33项全选实际Electron通过（136.97s，零失败/跳过/重试转绿，无名称排除），33次正常启动/退出，无指定关闭错误/超时/回退，owned根及夹具清理。包含真实R/Python编辑补全、共享值、错误、中断后继续，原稿AI审阅/差异/CRLF/选区/远端冲突、R/Python图形与历史隔离/重载、PNG/JPEG/SVG原图、Notebook共用查看器、英文窄窗口、语言/主题、输入粘贴/附件恢复及Markdown/脚本预览。R使用指定/usr/local/bin/R（4.6 framework）和内置iris示例，Python用/usr/bin/python3（CLT）及程序夹具；模型推理和SSH为受控回环，不使用正式研究数据，不代表独立科学验证或真实外部供应商/服务器验收。

原用例已逐字节比较下载文件与当前data URL原图；新增记录在Electron will-download中、setSavePath前捕获item.getFilename/getMimeType，避免用测试覆写的original-plot路径误证品牌。afterEach断言原生建议名ecoai-plot安全字符及匹配扩展名，记录文件长度/SHA。三项plot案例共5次实际导出，覆盖.png/.jpg/.svg，全部名称正确、原始字节校验通过；取消导出仍只显示发起请求，不宣称已保存。metadata为私有测试App主进程状态，不修改产品。已查看R历史/放大、原稿R绘图及Python英文窄窗口实际截图。

## 输入与复用边界

分支桌面实际头91074efa时工作区只有plot-gallery测试改动；before-desktop/branch-fingerprints的2033完整NUL安全输入运行前后相同。随后83ab405b提交，committed-input-identity.json将全部2033实际输入与其Git blob核对，这是事后提交身份补证，不冒称测试在分支运行前已提交。相比F14bm已接受审计输入仅这一e2e文件变化，587UI及5产物原字节相同，产品构建输入未变，本轮复用已接受构建，没有宣称新构建。

证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bn/`。分支阶段此时只完成分支测试/证据，15来源尚未升级，须独立审查、本地合main及原353/33复验后落地；source索引不是功能数或整产品完工，平台/包/脚本/公开入口边界仍保留。总goal active，无推送发布或正式App数据/凭据/配置变动。

分支阶段独立只读审查确认产品0改动、原生建议名确实先于setSavePath采集、hook在fixture teardown前且每例独立App，不跨例累积。完整核对15来源/固定对象/consumer与validation指纹、2033实际输入Git blob、353/33报告和5次原图导出，无阻断。字面图/崩溃时metadata诊断等边界保留；main仍须复验，不提前升级来源。

## main复验与接续

独立审查后以d862062a合入本地main，原29文件353项全部通过，类型与凭据检查通过；原33项实际Electron再次全部通过（136.57s，零跳过/失败/重试转绿），33次正常退出，指定关闭错误为零，隔离根及夹具清理。三个plot用例的5份原生PNG/JPEG/SVG名称、字节及SHA记录再次通过。main-committed-input-identity.json核全部2033实际输入与d862062a的Git blob一致。

branch/main的2033输入和587UI逐字节相同；CLI/preload/MCP三个bundle原字节相同，Electron main/child仅已观察到的依赖路径前缀差异（956/379次），只替换该固定前缀后全字节相同。产品输入未变，仍复用F14bm已验收构建，不宣称本轮重新构建。

候选队列仅提升本轮15条证据状态，901来源的当前/固定SHA均保持，586逐字节同源、180当前消费者记录、42仅差异审阅、93待当前索引，待补证据从150降到135。CSV表解析器既有140/6消费者验收字段保留。canonical将在最终文档提交并合main后备份再原子替换；实际运行提交固定d862062a，后续文档头单独记录。总goal仍active，来源数量不代表剩余功能数量或完整产品验收。
