# F14c 人工文件导航验收

起点EcoAI `8f3065ad`，分支`codex/file-browser-navigation`，固定参考DAWN `f8f0caab`。13次分步提交以78ad9e92合入本地main；合并树与d866b993分支一致，main类型/重建、27文件413项6.86s及9真实桌面34.2s通过。总F14和总goal继续。

## 行为与边界

文件面板支持上一级、前进/后退、面包屑、输入目录、复制已验证绝对路径、回项目、定位预览文件父目录；本机及已连接远端可人工浏览项目外位置，按所选位置预览/搜索和加载Markdown媒体。错误保留原位置/预览，迟到响应不覆盖其他owner或新导航，宽窄及房客切换保留位置。POSIX反斜杠保留原义，盘符/UNC仅在明确Windows根时规范化。

新增四项human-browser IPC使协议8.50递增到8.51；原`readFile/listDirectory/searchFiles`继续使用工作区守卫，不新增到Agent工具注册表，不改变会话cwd。系统打开限本机绝对普通文件，协议/后端均阻止只读宿主副作用；远端断连明确失败，不暗中连接或回退本地。已有code-document协议/CAS/只读、稳定CodeEditing、方案/科研授权、EcoAI品牌及兼容身份保留；SQLite20、包0.0.7和依赖不变。

本地项目外动作不显示删除/插入引用，目录子项按返回的canonical位置构造。位置记忆按原owner工作区区分，只在显式兼容时读旧项目记忆；同Storage待写值优先，已存在当前记录优先于旧fallback。

## 反例与实际修复

1. 基线8文件92项通过。新增导航/协议/根预览及4项后端用例先失败；缺入口与真正行为失败分别保留。根级文件预览用受控fs模拟，无根目录写入；后端权限反例使用真实私有文件和最小权威owner夹具。
2. 独立审查发现外部symlink仍用链接别名拼子项，恢复会走旧readFile并被拒，同时UI误判可修改；真实FilesView渲染反例先红后绿，改按listing.path拼目录和文件子项，旧守卫不变。
3. 快速切owner可在200ms防抖落盘前丢当前位置，补待写读取；再补旧pending不覆盖当前已存记录的反例。原状态、记录优先级和Storage隔离均验证。
4. 实际1000×620截图显示新地址栏换行挤压目录/预览；目录曾仅18px，已补工具栏滚动、完整行和96px预览预算。传输旧用例另暴露工具栏被压到不足一行，补真实按钮/内边距/边框下界，并保留天然chromeHeight与transferTight外层滚动，以实际首条详情高度判断降级。
5. 复审发现先短窗再异步搜索时，空态无file-tree导致观察器漏装。外部提取原effect、同一几何输入重放旧24→24（实际需73）；改观察稳定file-tree-box后24→73并接到一次childList，实际桌面顺序改为先短窗再搜索，不以resize补测掩盖问题。
6. 原真实SSH夹具只有文件读写，OPENDIR/READDIR返回unsupported；明确复现后只补测试服务器的128项目录批次及句柄清理，保留私有根/父目录/链接守卫。实际SFTP15项通过，再验证真实Electron远端目录/预览/失败留位。

## 已确认检查及待完成项

| 检查 | 当前证据 |
|---|---|
| 文件/协议/后端及原编辑定向 | 15文件184项通过 |
| 服务端/IPC定向 | 3文件30项通过 |
| 新导航/记忆/alias/设计/i18n及相邻契约 | 最新7文件185项通过；包括协议操作清单、新fault翻译及无CSS fallback约束 |
| 类型 / 完整构建 | 最新修复及最终桌面用例类型均通过，保留原大chunk提示 |
| 实际新增导航 | 4场景已通过；真实SFTP、owner/canonical/外部动作、短窗/异步顺序继续在最终35场景批次复验 |
| 实际失败复验 | 最新9场景34.6s全通过，含原上传降级/地址、复制路径、同帧分隔条及4项导航 |
| 完整Node/UI | 753文件7446项通过，10既有条件跳过，274.40s |
| 原文件/传输/脚本桌面 | 最终35批34通过；剩余上传改为实际滚动/裁剪验收后单项通过11.4s，累计35不同场景有通过证据 |
| 真实R/Python/SSH编辑 | 3项全部通过17.7s，显式/usr/bin/python3及/usr/local/bin/R |
| 原视觉 / 性能 | 14视觉31.5s通过，无基线更新；3性能1.5min通过，输入p95 16.7ms、IPC36225字节，六组输入卡均3次重画；4xCPU/31历史最长任务547ms、帧p95 200ms限制保留 |
| 独立只读审查 | 核心、canonical/待写、短窗/异步/传输增量已复审；最新无新增P0/P1/P2 |

原31场景首轮27通过、4失败：地址框改成显式编辑后旧用例仍直接找输入框，绝对路径预期未canonical化，分隔条跨帧取框产生5.73px误差（门槛3不变）；另外上传是实际高度回归。前三项按真实交互/canonical/同帧测量修正，上传按上述实际布局修复；最新9项复验通过，不把失败批次算通过。

完整首轮发现新增操作清单、fault翻译、CSS var fallback契约遗漏，修正后185项通过；异步观察及高度继续修改时的完整运行已明确中断，最终固定源码重新跑，不拼接成一批全绿。旧构建缺导航的桌面反例还出现一次调试/收尾连接提前关闭、worker被强制结束，确切原因未确认；保留exit诊断，核对记录的4个所属PID均已退出，未执行全局kill。后续导航/SSH及相关批次正常退出，不能宣称这次连接异常已由功能补丁修复。

## 证据及验收边界

外部根`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14c/`：baseline/red-browser/red-backend-entry、red-directory-memory/red-owner-alias/red-legacy-pending、red-sftp-listing保留反例；desktop-before与desktop-regression保留失败截图/trace/退出诊断，desktop-layout-regressions为9场景复验。`probe-search-layout-observer.mjs`与red/green-search-layout-observer.json可重放24/73实序；desktop-navigation-short保存同帧geometry JSON和亮暗/owner/真实SFTP截图。

实际系统为macOS。Windows盘符/UNC是平台无关路径函数验证，不冒充Windows文件系统运行；所有文件、SSH账号/凭据、数据库、模型服务均为私有合成夹具，正式App配置/凭据/数据未作材料。未改内核或Native实现，真实编辑/原视觉性能结果后续单列。已完成本地main验收，不推送或发布，不关闭F14其他适用审计。

最终上传补记：新工具栏可滚动后，收起摘要能正常放下，固定窗口强制data-tight=true成为过时实现断言。独立审查看过失败截图确认摘要/总进度完整；改以实际按钮边界及trial点击、外层溢出必须tight/auto、内层溢出必须可滚或完全容纳验收。实际滚动后在同一帧计算bar与details/footer裁剪区域交集，记录height=5、visible=5，原面板底部/半高度/各模式及列对齐门槛保留。此后无生产代码变化，完整Node/UI证据仍对应最终生产实现。

最终分支验收补记：真实运行累计38不同场景有通过证据（35导航/文件/脚本/传输＋3实际内核/SSH编辑）；35批34通过，上传随后按更明确实际可视/滚动门槛单项通过，未声称一批35全绿。最终独立复核包含c287b9cf上传断言，无P0/P1/P2。原Native/process-tree/CodeEditingContext/code-document/依赖文件与起点无差异。perf-data保留三份原始性能JSON，正式数据未动；下一步main树核对、定向与9真实桌面复验。

本地main最终补记：merge78ad9e92，树6bc194e0d0050ce65c7d8ad2f31ce270b26a1c4a与验收分支一致，main-types/main-build/main-targeted/main-desktop日志保留全部复验证据。仅清理本轮已合并干净worktree，保留codex/file-browser-navigation及外部证据。下一独立功能为原生文字右键菜单，F14余项仍未关闭。
