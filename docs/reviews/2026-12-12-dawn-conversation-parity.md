# 2026-12-12 DAWN 会话功能与回归复核

本轮继续以前次全项目审计为基线，逐项检查上游 `0154a712c..b79d4e5aa` 的三个新提交。收尾再次通过 `git ls-remote origin refs/heads/main` 确认远端仍为 `b79d4e5aa2012e889ef6161dd3684b9564eee879`，本地参考 checkout 同步且干净。本轮增量范围内没有遗留的功能缺口或未收口的已复现回归；这不等同于所有平台、真实云端服务和完整科学流程均已验收。

## 上游功能对照

| 上游提交 | 功能和处理结果 | EcoAI 功能提交 |
| --- | --- | --- |
| [e26ea08ca](https://github.com/Jiawang1209/DAWN-Science/commit/e26ea08ca6ffa33fb1fe202de21d39949d1b49e9) | 请求开始至主机 idle/exit 的整轮计时；工具前进展说明；紧凑执行条目；可见历史思考、输入文件和产物链接。旧历史没有时间证据时不编造总用时。 | `ad54401a9` |
| [b36d2633d](https://github.com/Jiawang1209/DAWN-Science/commit/b36d2633d76a7d8af65ec1a2575a5a9757dbf64e) | 阶段独立折叠；阶段间进展说明；命令用途优先、展开显示完整命令；原生 bash 工具可选 description；共享假推理夹具支持每次调用的思考。 | `7e5f412f1` |
| [b79d4e5aa](https://github.com/Jiawang1209/DAWN-Science/commit/b79d4e5aa2012e889ef6161dd3684b9564eee879) | DAWN 1.1.2 发布元数据，无新增功能。保留 EcoAI 自己的 App 版本 `1.0.0`，不搬运参考项目发布号。 | 无需功能移植 |

保留 EcoAI 已有的思考来源 `sourceTurnId`、手动展开记忆、附件与草稿、PDF/工作区和终端归属保护。自有工作台协议由 `8.57` 升至 `8.58`，承载可选计时与 progress 字段。

## 独立分支修复

| 分支与提交 | 复现与修复 |
| --- | --- |
| `codex/terminal-source-navigation-intent` · `f92c320da` | 来源跳转在读取终端控制信息前取得导航序号，取消迟到的自动终端创建或选择。确定性测试先失败，再通过。 |
| `codex/source-navigation-supersession` · `7f8cbe44b` | 同一工作台内较早的“新建会话”完成后会覆盖来源跳转，表现为另一个空 Shell；在来源导航前推进现有窗口导航版本，保留来源与用户后续操作的优先级。原始 Electron 场景连续三次通过。 |
| `codex/conversation-response-timing` · `ad54401a9` | 计时结束回执不能重新标为运行；后台阶段说明不能被当成最终答案提前退订。状态以主机的请求结束边界收口，同时兼容无计时字段的旧事件。 |
| `codex/conversation-process-phases` · `7e5f412f1` | 保留跨阶段、外层折叠和主机思考吸收后的展开选择；搜索或引用定位打开正确阶段，使用原始来源身份。 |

四个分支均已按顺序本地 fast-forward 合入 main。功能落点为 `7e5f412f1`，本报告另作独立文档提交；没有 push、发布或替换已安装 App。

## 验证结果

| 检查 | 结果与证据 |
| --- | --- |
| Node | 5,990 通过，22 个原有跳过。见外部 `phases-full-node-ui.log`；初次全量的 20 项失败全部属于两份 UI 测试，Node 无失败，随后未改 Node 生产代码。 |
| 完整 UI | 291 个文件、2,719 项全部通过。见 `phases-full-ui-final.json` 和对应 receipt。工具行测试补充展开阶段；组内错误保留可见失败数及手动明细，独立工具行的错误自动展开仍受验证。 |
| Electron | 覆盖 52 个不同用例，最终均通过。第二次整组为 50 通过、2 处方案模式旧定位失败；只将这两处选择器从折叠文本改为既有 data-tool-name 后，完整方案模式 10/10 通过。`electron-coverage-final.json` 按逐用例键合并检查，未遗留失败。 |
| 编译与类型 | 完整 build、typecheck 通过；合入后的相同代码树追加定向集成与类型检查。 |
| 来源导航 | 未修改基线的真实 Electron 失败证据、两项确定性 red/green、三次来源跳转复跑及最终引用用例均保留。没有移除原 Shell 标记、草稿保留和不得执行引用文字的断言。 |
| 图形与真实执行 | 实际 macOS Electron；本地确定性推理服务；真实工具和 PTY；使用 `/usr/local/bin/Rscript` 生成 PDF，核对输入、脚本、日志和产物链接。检查阶段/完成态及减弱动效截图，没有更新视觉基线或放宽像素阈值。 |

Node/UI 合计 8,709 项通过、22 个原有跳过。真实 Jupyter kernel 专用组、Windows/Linux、真实 SSH/云服务、安装包升级与生产部署不在本轮新增功能验收范围，不能由本地测试外推。

## 证据与保护范围

完整命令、退出码、当时 HEAD/差异、私有 HOME、red/green 日志、失败 trace、截图和逐用例索引保存在：

`/Users/liuyue/.codex/audit-reports/EcoAI-Science/conversation-parity-20261212-103159/`

`phases-tested-tree*.json` 将验证内容绑定到 Git tree；最后补验仅改变 `e2e/plan-mode.spec.ts` 两行定位方式，生产代码保持相同。临时网络故障后已重新确认上游 HEAD，最终状态见 `reference-final-check.json`。

测试仅在本轮两个临时 worktree 和私有 HOME/TMPDIR 中运行。main checkout 的 631 个既有 dist 文件经 SHA-256 比对完全一致；原审计 checkout 的 ignored 内容在同步前后另作比对。正式 App 配置、数据库与已安装程序保持不动。临时 worktree 在证据归档后清理，功能与修复分支保留。
