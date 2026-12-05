# F14ce：公开 mock 演示入口隔离

固定参考仍为 f8f0caabc0ba138c389b3b1edf1cc618c55acb42，未滚动参考。基线 main aa9b7505d30f08aaf16b8db63bbc5446a6b7c718。此项修复双方共有的演示入口隔离缺口，不把一条来源记录算成新增产品功能。

旧入口虽设置临时配置/数据库，却未传 Electron userData，默认项目、全局技能/agents/CLI/scratch/下载亦未隔离，且继承父进程全部凭据与应用路径。先增加两个真实入口契约回归：运行原脚本和七个实际 localhost 假服务，只截获 native 启动以保护正式资料。旧脚本两项均失败：私有 profile 参数缺失、任意 DAWN 开关继承。该红灯没有启动真实 App。

仅修改 scripts/dev-mock.mjs：加入私有 userData 和 macOS mock keychain，将上述资源目录及退出诊断指向同一临时根；过滤继承的 DAWN/ECOAI 配置和 API key/token/secret/password/credential 变量，再显式加入已有公开 mock 控制。保持假 SSH、通知、压缩、更新源空值及 Python/R 路径覆盖；隐藏窗口按需开启。提示改用当前「工作目录 → 另选文件夹」及实际共享读取暗号。交互目录继续保留供开发者查阅，不自动删演示成果。

最终定向检查为 24 tests / 7 files、typecheck、security:check 与完整 build 全通过，9.74 秒，零失败/跳过。测试先经历一处新增断言自身的 TS 可空类型错误，补非空注解后重跑通过。受测源码摘要为 2b57fb00e38019e19fbc41a051e8df4fe17321ce2e0653d4ec42fe8e790a37ea；部分运行头仍为 73218c1c，后续提交通过该摘要关联，不能混称受测提交头。

公开 npm run dev:mock → Node → npx → Electron 已实际运行。观察器只增加调试端口、读取主进程事实，未替换 npx/Electron，也未修正被测参数或环境。真实主进程确认临时 userData（macOS /var 与 /private/var 按 realpath 比较）、mock keychain、私有默认工作区，且凭据来源/开发 URL/合成父密钥均未继承。UI 真正跳过首启引导；原生文件选择器仅回传本次临时目录，后续 UI/IPC/Pi 工具全部真实执行。

README 读取结果持久化到真实 session JSONL，内容包含本次演示夹具原文；第二轮 bash 真正写出 out/图.txt 并追加 README，均落在演示工作区。最后调用正常 app.quit，实际 process-exit=0、无 fallback，七个假服务全部拒绝连接，外层临时根清理。第一次完整通过 3.40 秒；观察器此前依次遇到 Inspector 连接过早、路径规范化、旧文件夹选择器名称及漏算 inference 端口四类问题，各保留原失败证据，均不得列成产品失败或通过。首次进入仍显示「没有 API key」提示，但 mock gate 下实际对话与工具可用；本项未修改该状态提示。

证据根：/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ce/。baseline-contract、branch-final-unit/checks、各 public receipt/acceptance/log/截图及观察器源码保留。测试解释器探测显式设空，未执行本机/远端内核；科研 pipeline/batch 公开模式、其他平台和发布流程不在本项验收范围。既有 MCP 两次晚释放未明边界保持。

待独立只读审查与本地 main 重跑后，拟仅更新 dev-mock 一条来源及新测试的矩阵外证据：pending 38→37，901 行和 raw 588/271/35/7 保持，其余旧接受和缺席历史全部保留。整体 goal active，不推送发布。

独立只读审查已核对完整 f4aa8d4b4766e08fe4aa63fca8a6517a0a8b4355 及证据，无阻断。该提交的公开入口再次通过，4.54 秒；最终两轮完成回复、真实 bash 与产物均已截图目视检查。原目录、凭据/开发 URL 隔离及持久化 read 结果再次确认。待 main 复验。

main 复验完成：四次分支提交合为 d09bd08f494dd67d1bc4cf68ac398c20b7260709。主线重跑 24 tests/7 files、类型/凭据扫描/完整构建均通过（9.44 秒）；真实公开入口重跑通过（4.51 秒），持久化 read 结果、两轮完成回复、实际 bash 产物、process-exit=0、无 fallback 和七个假服务关闭再次确认，临时根清理。主线额外受保护的 evaluate-current-api.js 摘要 cfa3…b4d74 保持。后续仅文档，实际运行头固定 d09bd08f。

候选仅改变 dev-mock 一行来源摘要与接受状态，并给新测试增加矩阵外记录；其余 900 行对象、旧 Acceptance/缺席历史、原矩阵外记录及两项既有边界保持。901 行 raw 588/271/35/7 不变，接受状态为 588 byte-equal / 271 consumer / 5 reference-absence / 37 pending。收尾复核后备份并原子接续 canonical、恢复审计树和归档功能树；最终实际接续与清理状态见外部 f14ce/final-state.json，整体 goal active，无推送发布。
