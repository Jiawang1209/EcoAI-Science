# F14n PowerShell 终端控制

基线main2c2e16a7，固定DAWN f8f0caab，codex/powershell-terminal-control，5文件34项终端基线通过。统一basename路径分隔符、前导登录符、.exe及大小写；sh/bash/zsh与powershell/pwsh作为Shell。接管授权、detectMode、EcoAI CLI启动、当前目录和execute路由一致，保留租约/owner/instance/停止代/待输入/替代屏/批准后二次检查。EcoAI命令保留ecoai，OSC dawn/dawn-cwd是兼容协议不改名。

PowerShell就绪提示识别PS …>，拒绝未提交输入和续行>>；当前目录使用Get-Location.ProviderPath发私有token帧，执行以PowerShell try/catch、最后语句$?发0/1控制帧。不使用POSIX eval/printf，也不覆盖共享环境中的命名状态变量；保留用户代码行、多行/注释/引号。保持非Shell Python/R分支，补.exe识别回归。

参考实现漏改grant的sh/bash/zsh白名单，本仓一并补齐，否则只能识别/启动CLI却不能真正共享PS执行。替代方案只识别提示不改回执会向PS写POSIX语法；另起进程又会丢失人的cwd/变量，因此保留同一PTY执行。

本机无pwsh；GitHub CLI下载尝试SSL失败，不能把合成端口称作PowerShell引擎验收。先做真实TerminalControl/TerminalScreen与端口协议反例、真实本机bash/Python/R PTY相邻回归；如可取得私有PowerShell引擎再实际跑生成程序，未取得则清楚记录PS7/WinPS5.1边界。对照Microsoft官方about_Pwsh及about_Automatic_Variables，链接记录到验收报告。测试只用私有临时根，不读取profile、不改全局安装/正式App数据，不推送发布。其他PATH/pipe/web-preview/ACP/Jupyter全池另片。

实施细化：已取得并校验官方私有PS7.7 portable，实际return/parse/智能引号红例推动源码改用UTF8/Base64+Create/dot-source+内块末条失败throw，外层唯一帧。真实PTY发现长提示软换行，加入有界内部逻辑行而不改公开坐标。保留原授权读取画面契约。实际Windows5.1/ConPTY仍另列边界。
