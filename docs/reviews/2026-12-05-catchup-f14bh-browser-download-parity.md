# F14bh — 浏览器下载目标保护

独立分支 `codex/browser-download-parity`，基线本地 main `eb509287`。继续固定参考 `f8f0caab` 的完整消费者核查时，已读远端终端/运行总览/browser tools/task-tools/vision/child/MCP/events/version 的 9 份差异（外部 f14bh 中原始 diff 和 SHA 固定）。其中 browser tools 存在实质缺口：先递归建目录再验证父目录，会在工作区外留下子目录；最终路径 writeFileSync 会跟随现存或悬空软链。其余来源没有据这次阅读自动升级为完整消费者验收；vision 响应体超时范围另列待复现，不混入本分支。

## 修复与证据

补齐逐层物理父目录验证后建下一层、拒绝最终软链、Windows/UNC/驱动器相对路径；下载通过 O_NOFOLLOW|O_NONBLOCK 打开 FD，确认普通文件后才截断写入，finally 关闭。保持原工具族、默认文件名、普通文件新建/覆盖、Cookie 下载和 EcoAI 既有保护。没有修改人工文件入口或协议。

`download-red.log` 在旧实现得到 8 失败/14 正对照。真实临时文件复现最终软链及悬空链接写入、工作区外新目录副作用和三个漏拒绝路径；另以受控 open/fstat 证明晚到链接和截断前类型检查。首轮绿色检查的晚到注入没触发：macOS `/var`/`/private/var` 别名导致夹具字符串不等。修正为物理路径匹配并显式断言 injected=true，保留旧日志。真实浏览器首轮下载断言计数多了 favicon 请求；夹具将响应路由限定 `/file.csv`，仍断言四次下载均带 Cookie，未放宽到不定请求数。

本机真实 Chrome/浏览器 session → localhost HTTP Cookie → 实际工具包壳 → 文件系统场景验证新建、覆盖的精确 UTF-8 字节，最终软链拒绝及外部子目录未创建。非普通 FD 用受控 fstat，不能冒称真实 FIFO 验证；Windows 样式路径拒绝不能冒称 Windows 文件系统旗标验收。父目录并发替换不是 Node 路径检查的 OS 原子沙箱保证，最终组件 O_NOFOLLOW 保护仅对支持它的平台成立。

分支完整相关单元/真实浏览器验收 5 文件 32 项通过，无跳过/名称排除。最终显式运行 `ECOAI_BROWSER_DOWNLOAD_LIVE=1` 再次 32 全通过；默认未启用时仅新集成用例 1 项条件跳过。独立只读审查发现并修复 P2：避免普通 CI/无浏览器环境被新增集成测试强制依赖；显式启用后的启动失败必须失败。类型、完整构建、凭据扫描通过；3 项实际 Electron 入口/插件装配场景通过（9.45s），3 次正常退出，无关闭错误/超时/回退，夹具及私有根清理。

最终单元运行器通过 owned TMPDIR 包住旧 browser 测试遗留的普通临时目录，并在 finally 删除；新增用例自身 finally 关闭浏览器/服务器并清理临时根。只使用合成文件、临时浏览器 profile 和 localhost，不使用正式 App 配置/凭据/数据。外部证据 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bh/`，`branch-fingerprints.json` 固定 1982 项输入、587 个 UI 文件和 bundle。未推送/发布/替换正式 App，总追平 goal active。
