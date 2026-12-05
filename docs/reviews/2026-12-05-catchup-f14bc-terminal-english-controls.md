# F14bc 终端搜索与导出的英文界面

基线main `2bdc271e`，固定DAWN `f8f0caabc0ba138c389b3b1edf1cc618c55acb42`，分支codex/terminal-english-controls。证据 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bc/`；词条初查另在f14z/translation-*.json。

## 实际差距与最小变更

TerminalConversationActions/TerminalFindBar的14唯一词条、15调用点都用单引号；英文表缺失而旧扫描仅认双引号。已有中文搜索、草稿和绑定导出流程能运行，英文工具提示、无结果、导航/关闭按钮、数量和过期会话错误却回落中文。不是新增搜索/导出底层能力，也不把参考53个缺键全部当作当前缺功能。

生产源码仅添加14条EN：5条沿固定参考、2条保留EcoAI品牌、7条补本仓find栏。source-translation-proof.json实际导入对象确认原3180键和值全部保持，仅增加到3194；所有其他运行/构建/资源源码不变。测试扫描支持静态单双引号调用与EN键，以转义对规范化后JSON解析，不执行源文本；转义撇号/引号/反斜杠有阳性控制，不宣称通用JS/TS语法解析器。

## 有效红绿证据

基线4组12项1.47s通过。增强扫描及英文两组件旧3失败12对照通过1.50s；扫描准确列出14缺失，中文和A/B/A换绑、重复点击、错误重试/输入事件隔离仍通过。真实Electron两业务旧2红8.24s：实际Normal搜索/匹配/导航/无结果/草稿保护和绑定EcoAI会话搜索/导出全部完成，JSON与截图仍是中文chrome。Normal0API、未发送重定向文件未出现；Agent仅1用户轮次/1实际模型请求，导出包含真正用户正文和末尾回复、不含草稿，物理路径在自有TMPDIR内。不是启动超时充当红例。

分支15相关UI项1.94s、类型/完整ElectronCLIUI构建/凭据扫描通过。5实际桌面19.18s通过，无skip/flaky；包含新英文两例和原中文三例，5正常code0父退出，无App重启验收。Normal英文role/tooltip/find状态正确、0API/草稿未执行，Agent完整绑定导出/用户轮次/未发送草稿保持，导出副本SHA核对；中文历史搜索、输入找回、Normal Ctrl+R、切模式与关闭/重开终端控制保持。父进程正常退出不冒称每个PTY/CLI子进程的独立退出码。私有根全清。

父任务看过有效红/绿Normal无结果与Agent导出提示截图：英文替换到位，无裁剪；中文用户查询、用户正文、模型回复、Shell及CLI内部文字沿原边界保持，不宣称整个CLI均英文。新增英文过期会话错误由组件单测触发真实守卫分支，未把模拟backend响应称为实际错绑导出；实际桌面导出用当前绑定会话。

## 夹具/检查失败与修正

- 初始仅按双引号定义提取EN的诊断误列21项，改用实际导入字典后剔除并保存更正，不计业务缺失。
- 初次scanner样例字符串语法错误单列unit-red-fixture-error.log，修正后才得到正式3红12对照。初次English首页没有进入工作台，两个隐藏侧栏超时55.48s另存desktop-red-home-fixture-error；改走公开Open workbench再用原项目helper，正式业务红另存。没有以这两种夹具失败充当修复证据。
- 首次类型检查误用RTL不支持的exact选项；移除该多余选项，字符串name仍精确匹配，再跑全部相关测试和类型/构建/扫描。初始日志与status单列保存。
- 首次整组绿色4过1败42.8s，旧Normal Shell Ctrl+R期望不出现。相同最小私有profile下，独立旧main同样28.13s失败、原source/构建指纹保存；声明私有Emacs编辑模式及Ctrl+R后旧main保持原断言3.27s通过。最终runner沿该配置，未改产品键盘逻辑或降低期望。standalone zsh探针前后Ctrl+R静态绑定相同，因此不声称证明某条单独绑定变更；证明的是显式私有编辑模式配置足以稳定这组控制。原失败/旧main对照均保留。HISTFILE=/dev/null、自有ZDOTDIR，用户Shell配置未改。

运行前后EN/两组件/主进程/UI入口SHA相同，branch-source-build-continuity.json记录。独立只读复核无Critical/Important/Minor待改项，检查源码、scanner和红绿JSON/控制证据，未亲跑测试、构建或浏览器。main复验待补；不使用正式App配置/凭据/数据，不推送发布，完整功能/来源/翻译矩阵仍active。

## 本地main复验

7次分步提交06a3902d/81135f54/82dd6724/c1025433/56961fe7/16210fe9/f9ec5800，以539c91c9合main，合并树1d1b26e7与分支一致。main15项2.51s、类型/完整重建/凭据扫描和同组5实际桌面19.38s通过，无skip/flaky；5正常code0父退出，无App重启声明。英文Normal0API、搜索/无结果/导航/关闭与未执行草稿保持；实际绑定Agent仅1用户轮次/1模型请求，导出含用户正文/末尾回复、不含草稿、物理路径自有且副本SHA核对。中文三控制及私有Emacs环境下的原Ctrl+R期望保持，私有根全清。

EN/两组件/UI入口与分支相同，387份UI assets逐字节相同；原始主/子bundle仅956/379共享依赖相对前缀差异，精确归一后字节一致，main-build-comparison.json保留原始SHA与全部UI资产hash。main运行后再逐个匹配运行前指纹。独立复核无待改项，本片关闭；其余英文差异/消费者、UI/编辑器/内核/资源和打包公开入口矩阵仍active，无推送发布。
