# F14n PowerShell 终端接管与回执（已合本地main）

基线main2c2e16a7、固定DAWN f8f0caab，独立codex/powershell-terminal-control。规范化Windows/Unix路径、登录符、.exe与大小写，PowerShell/pwsh纳入Shell授权、识别、ecoai CLI启动、私有cwd查询与执行。保留EcoAI命令名及dawn/dawn-cwd兼容OSC、owner/lease/instance/input/停止代/审批后二次检查；新增发送前前台程序身份复核。参考遗漏的grant白名单也补齐。

生成程序以UTF8/Base64承载原文，在外层try内ScriptBlock.Create延迟解析并dot-source原作用域；代码末尾在调用重置$?前把最后失败转为throw，外层发唯一0/1帧。return只退出内块，不绕过回执；语法错误被外层catch接住。不覆盖dawnExit或新建持久命名变量，中文/ASCII及四类智能引号/emoji实际验证。TerminalScreen按isWrapped构造24k有界内部promptLine/promptPrefix，解决长PS路径跨物理行；control只内部读它们，对外snapshot明确剔除，物理cursorLine/Prefix/坐标/协议不改。

基线5文件34项通过；新增16例先13FAIL/3PASS，前台Shell变化反例再1FAIL后修复。初次green2个真实Python/R因grant改查前台程序破坏旧授权读取契约，已保留启动程序标准化判断修正；R PTY fixture改用用户指定/usr/local/bin/R。独立审查先发现return/parse缺口，再发现智能引号转义不完整，两项均在实际引擎补红绿闭环并复核，最终独立非PTY5文件48项通过，无新增P0/P1/P2。

实际引擎最初不在本机；现有代理路径GitHub SSL失败，单次curl直连请求成功，无系统网络配置改动。在owned临时根下载[官方PowerShell v7.7.0](https://github.com/PowerShell/PowerShell/releases/tag/v7.7.0) osx-arm64，官方hashes.sha256（UTF16）验证SHA256为76449f078f30193fce9cdf6610b77fda14f4224cafcbdf230245ec0dab9ef10d。CLI版本实报7.7.0；仅私有执行，无全局安装、PATH修改或profile加载。根manifest在外部owned-powershell-runtime.json，验收结束清理。

真实engine首夹具使用-Command stdin缺少交互空行而4例空输出，改EncodedCommand后取得真实return/parse红2FAIL/4PASS；dot-source边界探针证明调用会重置$?，因此在内块末尾检查后转throw；智能引号3FAIL/6PASS后改Base64。9个真实engine例均通过（正常、终止/非终止/原生命令失败、return/parse、引号Unicode、唯一帧、原变量保持）。真实PTY首缺DSR响应，记录原始ESC[6n后补headless renderer真实答复；随后捕获长路径软换行缺口与单元红例，修复后在cwd帧与新prompt之间按实际状态等待，最终8文件62项串行通过，覆盖真实Bash/Python/指定R、PowerShell9engine+1PTY及控制协议。PS PTY中人的cwd、变量和PID保持，return/parse之后人可继续使用。所有失败/探针原始日志保留，未当成功证据。

首轮完整Node/UI显式接入真实引擎，771文件7558项通过、10既有条件跳过，212.81s；14桌面2.3m通过。随后全接线复核发现自动CPR回应仍会走humanInput撤销控制权，真实Workbench租约和unit先2FAIL/18PASS后补有界4096、完整白名单回复直通。只允许as:user且无images/behavior/terminalId、登记存活PTY；不更改owner/generation/lease，不产生人回合。未知或混合输入仍按人工接回。

实际PS+WorkbenchServer/SessionManager/Lease+xterm回复器联动通过：受控执行期间自动响应经真实后端回PTY，engine租约和revision/PID保持，人输入才转user且变量42保留。独立审查发现遗漏三种真实xterm DECRQSS格式，补红例后精确加入；自查畸形OSC空剥除可能保持控制的红例后，改成只有完整合法帧可保持控制。最终11文件80项含真实引擎/PTY/后端租约通过，类型/重建通过；独立非PTY6文件64项复核，无新增P0/P1/P2。最新完整Node/UI显式接入真实引擎，773文件7575项通过、10既有条件跳过，222.24s。最终桌面14项2.5m通过，不用首轮结果替代最终验收。

最终桌面14项全部通过，2.5m，日志desktop-replies-final.log；完整Node/UI与桌面均为73966cf2生产代码。7次分步提交后合本地main并复验；此处不以首轮结果替代最终结果。

正式App配置/凭据/数据不作测试材料；每个引擎/PTY测试根finally清理，NoProfile/私有XDG/禁历史，结束清理工具根。不宣称Windows ConPTY或Windows PowerShell5.1实际运行通过，当前真实引擎为macOS arm64 PS7.7。其余PATH/pipe/web-preview/ACP/Jupyter/F14全池继续，goal active，不推送发布。

语义核对来源：[Microsoft about_Pwsh](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_pwsh?view=powershell-7.6)、[自动变量](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_automatic_variables?view=powershell-7.6)、[return](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_return)、[引号规则](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_quoting_rules)。最终判断以本仓真实引擎/PTY证据为准。证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14n/`。

本地main：7次提交以2f160699合并，树f1eed483与分支e91407c8一致；main类型/完整重建、11文件80项真实引擎/PTY/Workbench（17.34s）及当前index凭据扫描均通过。确认owned PowerShell子进程为0后仅删除manifest指定便携根，rootExists=false，保留owned-powershell-cleanup.json及小型证据。main最终7项关键桌面1.1m通过（main-desktop.log），覆盖原生终端/重启/目录/权限/冻结DAG；全部所需本片验收完成。
