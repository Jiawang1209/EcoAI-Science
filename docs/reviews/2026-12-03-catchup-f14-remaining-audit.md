# F14 剩余适用变化审计台账（进行中）

参考固定为DAWN `f8f0caab`。F11c已在本地main验收，F14从`80bd08f3`继续。用户已授权逐项独立codex分支、多次提交、验证后本地main合并；不推送、发布或使用正式App配置/凭据/数据。

本台账尚未完成，下面是差异盘点和候选顺序，不是已验收清单。F14覆盖参考其余全部适用变化，不能缩减成最初具名的四个提交，也不要求把品牌、结构或本仓较强保护改成逐字一致。

## 已取得的盘点证据

外部`2026-12-03-catchup/f14/reference-inventory-initial.json`保留固定参考与F11c分支`eb8c9856`时点的原始逐路径字节差异；`source-diff-sizing.json`仅辅助按差异大小排序。品牌规范化、少量行数和缺文件均不等于功能缺失结论。F11c后续通知修复已合main，最终审计须重新生成并逐项关闭实际余项。

`small-source-diffs.txt`为预读辅助，部分过长行未展示，不能作为完整逐行审计的替代。引用闭包、后续实际补丁、较强本仓实现和未验证平台需要在各切片及最终矩阵明确登记。

## 候选功能切片与尚待核对项

| 范围 | 已定位入口/差异 | 状态 |
|---|---|---|
| F14a 失败恢复 | `state/view.ts`与`views.tsx`的普通/附件/plan/compact/首句失败；IME、owner与新输入合并 | 已以`c88f3121`合本地main并复验；补齐owner窗口附件草稿/等待标记，完整记录见[F14a](2026-12-03-catchup-f14a-composer-failure-recovery.md) |
| F14b 外部CLI生命周期 | 进程组/管道真实排空、连续写队列、停止/中断准入、清理重试、模型确认/并发及旧thread绑定 | 已以b3a8fc8f合本地main；完整Node5037、相邻163及37不同桌面通过，main类型/重建、163及17桌面复验通过，独立复核/夹具变异通过；见[F14b](2026-12-03-catchup-f14b-cli-lifecycle.md)，保留较强进程树 |
| F14c 人工文件目录导航 | 本机/已连接远端canonical目录、历史/地址/路径复制、项目外预览与原工具守卫隔离 | 已以78ad9e92合本地main；完整Node/UI7446、累计38不同桌面及原视觉14/性能3通过，main类型/重建、413项/9桌面复验通过；见[F14c](2026-12-03-catchup-f14c-file-browser-navigation.md) |
| F14d 原生文字菜单 | Chromium编辑权限与原生角色，空白/只读/自定义菜单兼容 | 已6次分步提交合本地main；夹具P2与修改前可恢复性验证修复且复核通过，main类型/重建、201项及3桌面通过，增量2桌面复验通过 |
| F14f 安装/引导保留及凭据交接 | 用户长期接受状态/旧键迁移、首次元数据判定、逐条恢复不可读扩展凭据 | 分支完整Node/UI7467、16真实桌面、类型/构建及独立审查通过；保留EcoAI身份与自动换包绑定，8次提交以5046f541合本地main，main类型/重建、163项及5桌面复验通过，见[F14f](2026-12-03-catchup-f14f-onboarding-credential-retention.md) |
| F14g 更新失败保护 | 12模块语义核对、取消串行收尾/失败显示、AppImage暂存rename与文件名 | 分支242项/类型/构建、2真实桌面及独立42项复核通过；现有偏好/ready锁/独占下载/已安装回调保留，5次提交以bd7ded99合本地main，main类型/重建、242项及2桌面复验通过，见[F14g](2026-12-03-catchup-f14g-update-recovery.md) |
| F14h Git凭据保护 | index/完整历史/ref/tag/metadata、hooks/CI前置门与脱敏 | 分支31真实Git/扫描器测试及index/type/build/静态发布检查通过；三P2修复复核，主仓hooksPath未改，8次提交以174d14e0合本地main，main31项/index/类型/重建/静态检查通过，见[F14h](2026-12-03-catchup-f14h-git-credential-guard.md) |
| F14j Native启动/停止 | 完整公共启动结果、取消/失败重试、重入stop门及捕获身份清理 | 分支完整7487/8桌面/类型构建及独立33项通过，5次提交经ee962d2a/b5aab323合本地main，main42项/8桌面/类型重建及index通过，旧夹具输出迁外且复核；保留本仓强协调/内核说明，见[F14j](2026-12-03-catchup-f14j-native-startup-lifecycle.md) |
| F14k Native模型选择与恢复 | setModel代次/持久化/提交排空、真实provider凭据、冷会话按钮与订阅水合 | 6次分步提交以70b95d77合本地main，完整7507/8桌面/类型构建及独立复核通过；main106项/8桌面/类型重建/index通过，见[F14k](2026-12-03-catchup-f14k-native-model-routing.md) |
| F14l Native搬目录 | 同会话FIFO、重读最新目录、失败继续及关闭准入保护 | 5次提交以56b87581合本地main，分支116项/7UI/10桌面与独立12项/并发实验通过；main123项/10桌面/类型重建/index通过；见[F14l](2026-12-03-catchup-f14l-session-rehome-serialization.md) |
| F14m 新任务provider偏好 | 意图/凭据代次、可用偏好/旧配置回退、目录所有权与UI刷新 | 6次提交以da8d1918合本地main，完整7530/9桌面/81相关项/独立61项及审查4项修复复核通过；main81项/9桌面/类型重建/index通过；见[F14m](2026-12-03-catchup-f14m-new-task-provider-preference.md) |
| F14e MCP案例卡 | 每块独立提取、structuredContent可见投影、历史替换清旧卡及重启恢复 | 分支完整Node5055、定向Node/UI36、12桌面/类型/构建通过，独立审查通过；已7次分步提交以c74c8642合本地main，main类型/重建、36项/4真实桌面复验通过，见[F14e](2026-12-03-catchup-f14e-mcp-case-results.md) |
| F14n PowerShell终端 | 程序/提示/grant/CLI/cwd/回执、解析/return/Unicode、长提示及自动回应租约 | 分支真实PS7.7官方校验引擎/PTY/Workbench租约80项、完整7575项（10既有跳过）/14桌面/类型构建/独立64项通过，审查P2均补反例修复；7次提交以2f160699合本地main且树一致，main80项/7桌面/类型重建/index通过，owned便携根清理；WinPS5.1/ConPTY另列边界，见[F14n](2026-12-03-catchup-f14n-powershell-terminal-control.md) |
| F14o 跨平台CLI入口 | 平台PATH分隔符、EcoAI/dawn双入口与.cmd保留 | 两行生产修复，179相邻/6真实桌面/类型重建通过，独立21项及测试P2闭合；5次提交以44ec595e合本地main且树一致，main179项/2桌面/类型重建/index通过；Windows仅模拟非cmd.exe实跑，见[F14o](2026-12-03-catchup-f14o-cross-platform-cli-shims.md) |
| F14p 标准日志管道 | stdout/stderr EPIPE仅一次文件报告，其他异常保留 | 31相邻/真实Node OS反例/5桌面32.1s/类型重建及独立7项通过，5次提交以e8342b7e合本地main且树一致，main31项/3桌面/类型重建/index通过；未观察到原Electron崩溃，见[F14p](2026-12-03-catchup-f14p-standard-pipe-guard.md) |
| F14q 网页下载归属 | 下载开始时冻结项目，完成/取消不读新上下文 | 真实延迟HTTP四反例先红后绿、共10不同桌面/地址11项/类型重建/独立审查通过；4次提交以b50c6705合本地main且树一致，main11项/5桌面/类型重建/index通过，见[F14q](2026-12-03-catchup-f14q-web-download-project-snapshot.md) |
| F14r ACP网关路径/收尾 | 长UTF8 socket短私有根、幂等关闭、连接排空及空目录清理 | 真实OS反例/新7红1绿后115项、6不同桌面/类型重建/独立14项及旧队列定位复核通过；5次提交以b13b29f3合本地main且树一致，main115项/4桌面/类型重建/index通过，见[F14r](2026-12-03-catchup-f14r-acp-short-private-socket.md) |
| F14s Jupyter可靠性 | ZMQ关闭残帧、独立host端口集与跨进程R启动 | 真实旧HMAC帧先红后绿；追加OS分配解决真实并发R签名错误，66项/实际8内核（含两波3host）/5不同桌面/类型重建及独立38项通过；完整2worker7589项通过、21条件跳过（含未提供PS工具），首轮旧SFTP100ms失败及复验单列，8次提交以7face382合本地main且树一致，main66项/8实际内核/5桌面/类型重建/index通过，见[F14s](2026-12-04-catchup-f14s-jupyter-zmq-linger.md) |
| 共同基线边界：手动cell重启 | 手动Notebook cell存于内存，导出文件可保留 | 额外实际探针冷恢复0cell；对应events核心与固定参考仅空白差异，本片不新增或宣称内存cell持久恢复，最终矩阵须保留边界 |
| F14i 打包引导验收入口 | 对账F14f长期接受与物理身份、私有克隆/profile和真实打包页面 | 分支旧实包红灯后修复、5预检/类型/index和独立复核通过；最终故意错误环境仍6真实包内启动/正常退出通过，4次提交以007021ea合本地main，main49项/5预检/类型/重建和6实包复验通过，owned测试包已清理，见[F14i](2026-12-03-catchup-f14i-packaged-onboarding-acceptance.md) |
| 其余差异池 | checkpoint、递归远端软链接、交付模块、协议/调度说明、只读工具门、UI和打包脚本等所有剩余差异 | 待完整矩阵；部分当前已是本仓更强修复或等价重构，不能整文件覆盖 |
| F14t 科学评测CLI | `evaluate:science`默认链、全部6个选项、31个缺失引用依赖及独立资源管理 | 7次提交以822b2812合本地main且树一致；分支7实际命令/122文件932项/类型重建/凭据扫描及独立复核通过，真实Electron退出目录及4表排版反例闭合；main207项/7命令/14表格/类型重建和凭据扫描通过，私有根清理且无强杀/进程残留，见[F14t](2026-12-04-catchup-f14t-science-evaluation-cli.md) |
| F14u 远端条目统计/删除 | LSTAT、目录链接目标保留、尾斜杠/点路径、递归核型和部分计数 | 4次提交以74f82e43合本地main且树一致；实际目标被删反例闭合，分支23单测/7真实SFTP和985相关项通过、8可选内核用例跳过，类型重建/凭据扫描/独立复核通过；main117项含7实际SFTP、类型重建/凭据扫描及私有根清理通过，见[F14u](2026-12-04-catchup-f14u-remote-symlink-deletion.md) |
| F14v Bot契约结果回传 | 桥接完整成员结果、accepted结构化交付、宿主receipt与幂等恢复 | 4次提交以552245d7合本地main且树一致；分支18定向项/125文件1126相关项/类型重建/凭据扫描/独立复核通过；main42项含6实际Native/Pi/SQLite、主会话接收、类型重建/凭据扫描/自有根清理通过，数值/取消保护保留，见[F14v](2026-12-04-catchup-f14v-bot-contract-delivery.md) |
| F14w 技能目录归属重验 | 真实SDK目录发现后root/ancestor替换、公开读取/列表 | 4次提交以8e93a0ae合本地main且树一致；4红4绿反例闭合，29定向/216相关项、类型重建/凭据扫描/独立复核通过；main29项/类型重建/凭据扫描及8私有根清理通过，保留全组件预检及legacy兼容，见[F14w](2026-12-04-catchup-f14w-skill-manifest-revalidation.md) |
| F14x Bot流水线重启 | pending阶段保留、显式原任务恢复、未知副作用确认 | 4次提交以e3091c5c合本地main且树一致；真实持久化/调度6红2绿闭合，34定向/277相关Node和7UI项、类型重建/凭据扫描/独立复核通过；main41项/类型重建/凭据扫描和8例SHA/单次调度/私有根清理通过，见[F14x](2026-12-04-catchup-f14x-bot-pipeline-recovery.md) |
| F14y Markdown共享路径 | 双斜杠文档相对图片/脚本清洗及回调身份 | 4次提交以6c4bec16合本地main且树一致；3红15绿闭合，254相关项/类型重建/凭据扫描/独立复核及1真实Electron本机图片/脚本通过；main22项/类型重建/凭据扫描和1真实桌面复验、私有根清理通过，Windows/SMB未实测，见[F14y](2026-12-04-catchup-f14y-markdown-share-paths.md) |
| F14aa 路线只读科研状态 | view/search放行两status，保留变更/所有权/类型守卫 | 4次提交以988a5dd1合本地main且树一致；6红24绿闭合，44定向/296相关项、类型重建/凭据扫描/独立复核通过；main44项/类型重建/凭据扫描及两实际Native环境68调用、0模型/子执行、SHA/清理通过，见[F14aa](2026-12-04-catchup-f14aa-route-science-status.md) |
| F14ab 子Agent名册作用域 | 新load错误/数据恢复、后台删除项目后全局名册/导入/计数 | 4次提交以a11e63e4合本地main且树一致；RTL2红2绿/两真实桌面闭合，71相关/完整UI2427无跳过、类型重建/凭据扫描/独立复核通过；main71项/4真实名册桌面/类型重建/凭据扫描及文件保留/私有根清理通过，见[F14ab](2026-12-04-catchup-f14ab-subagent-roster-context.md) |

## 关闭判据

每项适用功能需独立分支、实际失败或缺失证明、最小实现与相邻回归、适当真实运行、独立只读审查、本地main验收和保留证据。当前较强保护需列明保留依据；纯品牌/格式/等价模块位置需给出可追溯判断。所有未审项关闭前，F14总项及总goal保持active。

F14ac分支补Bot科研总览三卡：旧UI8红/5绿，实际Bot批次及派生复用后台正确但三卡缺失的桌面红例已闭合。相关67项、类型/完整构建/凭据扫描和独立复核通过；实际Bot/Pi/Python、999宿主拦截、同Bot配置A复用/B重跑、原文件/源team保持及280px明暗主题验收通过。待本地main复验；详见F14ac验收记录。F14z全部来源矩阵及总goal仍active，不推送发布。

F14ac最终补记：6次提交以0cbd446e合本地main，树7562976d与2be00d3b一致；main67项10.27s、类型/完整重建/凭据扫描及完整7真实桌面59.3s通过。源码指纹一致，实际同Bot A复用/B重跑、历史证明/原文件保持、7次正常退出及fixture/外层根清理核对。本片关闭，保留分支；继续F14z其余全部来源矩阵，总goal active，无推送发布。

F14ad分支补侧编辑时输入栏同行和窄宽标签：两真实桌面红例闭合，147相关项、29真实桌面、类型/完整构建/凭据扫描/独立复核通过；实际280px完整ARIA/菜单/草稿及原ACP多配置保护保留。旧480px拖动期望在main同样失败，按公开上限及真实网格动画修正，所有8组宽度/fit/菜单保留；待本地main复验。见F14ad记录；其余完整来源矩阵及总goal active，无推送发布。

F14ad最终补记：5次提交以e8f3823a合本地main，树20d52c0e与f0186cf7一致；main147项4.96s、类型/完整重建/凭据扫描及完整29真实桌面再次通过。源码指纹一致，三个窗口六控制同排、280px完整ARIA/菜单/草稿和原多配置保持，29次正常退出、fixture/外层根清理核对。本片关闭、分支保留；返回F14z全部来源矩阵，总goal active，无推送发布。

F14ae模型观测保护：UI3红/4绿及Bot2红/9绿闭合，实际旧IPC响应造成显示/HTTP路由不一致的两桌面反例已变绿；69相关项、10真实桌面（含Bot/默认偏好/重启）、类型/完整重建/凭据扫描通过，输入保持及11次正常退出/私有根清理核对。待main复验；F14af产物刷新及完整矩阵/总goal仍active。

F14ae最终补记：5次提交以08d1da1f合本地main，树f5cbc498与18ffdc62一致；main69项2.57s、类型/完整重建/凭据扫描、10真实桌面31.6s通过。5源码指纹一致，11次正常退出及私有根清理核对。本片关闭，分支保留；F14af产物刷新旧响应和完整来源矩阵/总goal继续active，无推送发布。
