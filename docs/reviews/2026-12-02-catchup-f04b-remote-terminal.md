# F04b 远端共享终端验收

2026-12-02；基线 `0aa2ae04`，分支 `codex/remote-terminal`，功能代码提交 `6d093dbd`。参考 DAWN `4130db9a`、`774e55cb` 与 `1e4ab252` 的相关路径；新增运行时使用 DAWN 当前稳定实现，其余文件按必要补丁移植，没有覆盖整个宿主或远端执行器。

## 最终行为

从服务器原生会话打开终端，复用已连接 SSH 的独立 PTY channel。Normal Shell 的中文目录、导出变量与后续 bash 工具共享；EcoAI 模式呈现同一会话的模型、历史及工具。`ecoai` 为品牌入口，兼容 `dawn`；私有 OSC、环境变量和历史身份保持兼容。CLI 的界面在本机隔离 sessionDir，工具执行仍在服务器。

终端明确绑定 owner 和实例，读取状态不会隐式切换。准备图片/引用期间及运行期间锁住选择，未提交输入、断线/已关闭或忙碌时明确拒绝，不回退到其他终端或本地。不同会话、不同服务器各自隔离。退出 CLI 或返回会话只解除共享呈现，不停止原任务；远端文件图片不按本机路径读取。

协议在 EcoAI 自身版本序列从 8.39 升至 8.40：新增 selectTerminal、可选连接身份和位置字段；操作表、确定性 mock、IPC/server 夹具和契约测试同改。无数据库 schema 或依赖变更。

## 复现与验证

- 基线 52 项通过；新增协议元信息断言先失败，交互 Shell 17 条与宿主 8 条明确暴露 openShell 缺失、远端 owner 被拒绝。初轮协议测试曾漏引用，修正为真实 response schema 后重新确认红灯；没有把引用错误当行为复现。
- 实现后的首轮 59 项通过、4 项失败：确定性操作名单未同步；测试期待 DAWN 提示而实际为 EcoAI；本机进程树在本仓库内嵌，原 DAWN 测试 mock 错模块；呈现器夹具只创建 dawn 而产品调用 ecoai。按实际边界改夹具与断言，保留原判据。后来完整回归只剩旧协议版本断言，改为 8.40 并单验 41 条通过。
- 最终 Node/UI 586 文件、6106 条通过，10 条既有条件跳过，141.24 秒。相关 14 文件 264 条通过；退出接线/控制 62 条通过、1 条条件跳过。类型检查与完整 Electron/CLI/UI 构建通过。
- Electron 22 条通过（1.7 分钟）：首页、远端共享、终端返回与导航恢复。真实回环 SSH + PTY 配合模拟模型，验证中文 cwd/export 由自然语言 bash 工具读取、原历史到达模型、SSH transport 只有一条、退出不增加科研任务，以及长任务返回图形界面后继续完成、延迟设备回复不污染 Shell。
- Electron 图片与国际化 7 条通过（32.9 秒）；本地协助/历史恢复/退出 10 条通过（1.8 分钟）。两个 Normal 或两个 EcoAI 终端退出均为 code 0、signal null，重开后 tasks/archive 保留。终端图片和原模型图像上下文仍可恢复。
- 查看了 1100×780 共享远端截图：服务器、目录、原会话历史、EcoAI 模式、返回会话按钮及单一 CLI 输入均可见。最后将远端两条用例的截图输出到独立证据目录，避免下一次 Playwright 清理默认 test-results。

## 自查与边界

保留 EcoAI 的 readOnly、凭据/产品身份、内核与原 SSH 行为；对产品身份、凭据库、schema、package.json/lock 的基线差异为空。没有修改正式 App、用户 Shell 配置或远端 rc 文件。所有模型口令为测试夹具，SSH 是随机端口的本机临时服务，私钥临时内存生成。保留既有 chunk/direct-eval/jsdom canvas 提醒。

本轮验证是 macOS ARM64、真实 Electron/PTY/SSH/SFTP、本机回环服务器和模拟模型；未代签真实互联网服务器、真实供应商、跨平台和科学结论。共享 Shell 是 bash 工具执行上下文，不宣称 Python/R 内核自动继承交互解释器内存。

证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-02-catchup/f04b/`。最终全量日志 `ecoai-f04b-all-unit-final.log`；三组桌面日志为 `ecoai-f04b-desktop.log`、`ecoai-f04b-desktop-regression.log`、`ecoai-f04b-local-lifecycle.log`，独立远端复验为 `ecoai-f04b-remote-final.log` 与 `remote-desktop/`。红灯和首轮差异全部保留。
