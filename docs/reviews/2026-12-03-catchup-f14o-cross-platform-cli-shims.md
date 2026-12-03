# F14o 跨平台 CLI PATH 与双入口（已合本地main）

基线main08e3e84a；固定参考DAWN f8f0caab。DesktopCliHost.environment由冒号改为node:path.delimiter；生产仅导入/表达式两行。保留既有EcoAI/dawn双POSIX入口与双Windows.cmd、原DAWN环境名/认证/协议/继承PATH顺序与fallback，不写系统PATH或profile。

基线CLI/登录Shell14文件175项53.70s通过。新增真实Host/私有socket的4例先2FAIL/2PASS，明确取得Windows分号期望与冒号实际的红灯。修复后15文件179项52.45s、类型/完整构建通过。原生macOS实际经/bin/sh的PATH解析两个别名，在含空格/单引号/Unicode的可执行文件及入口路径执行，空串/空格/两种引号/Unicode/--resume参数及Node模式/终端身份保真；Host.dispose删除私有shim目录/发现文件，测试根finally删除。

Windows分隔符用node:path mock，.cmd生成用platform与不绑定真实socket的net fixture；保留两文件等值、引号可执行路径、%*和named-pipe身份。不把模拟生成当cmd.exe或真实Windows验收。独立审查2文件21项通过，发现测试P2：原生Windows临时路径drive colon会让POSIX模拟case的split断言误红。真实Node字符串探针保存旧错/新对证据，改按已知前缀长度切除，最终4项1.69s通过且独立静态复核闭合。无生产P0/P1/P2。

最终6项真实桌面1.1m通过，覆盖两个原生终端场景、CLI恢复/历史选择、实际重启/切目录；desktop.log。5次分步提交后合本地main复验。证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14o/`，包含baseline/red/green/typecheck/build/fixture-portability-final/review-windows-root-probe.json。此两行修复使用相邻回归与真实桌面验收，本片未重复773文件完整Node/UI；上片完整结果不当成本片运行结果。正式App配置/凭据/数据未用，无全局安装/真实供应商请求，不推送发布。closed标准日志管道、预览项目归属、ACP/Jupyter与其余F14全池继续，goal active。

5次提交以44ec595e合本地main，树946ed2ba与分支2afb4804一致；main179项43.11s、类型/完整重建/index及2真实桌面9.7s通过。保留分支和外部证据，F14o关闭，其余全池/goal继续。
