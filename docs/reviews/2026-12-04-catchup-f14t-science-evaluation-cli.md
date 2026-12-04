# F14t 科学评测 CLI

状态：7次分步提交已以 `822b2812` 合入本地main并完成复验。合并树 `76b29243e964a7c2072951b665384df2b0447cdb` 与分支最终提交 `1b4b2f80` 一致。固定参考 DAWN `f8f0caabc0ba138c389b3b1edf1cc618c55acb42`，本项从 EcoAI `6cdd34a5` 开始；保留分支 `codex/science-evaluation-cli`。

## 范围与实现

缺失证明：原 `package.json` 无 `evaluate:science`，入口和传递模块不存在；新增入口测试先失败，记录在外部 `f14t/red-entry.log`。引用闭包逐路径保存在 `f14t/cli-closure.json`，新增 31 个参考依赖及一个本仓资源管理模块，没有整目录替换现有生产实现。

公开命令为 `npm run evaluate:science -- [OUTPUT | FLAG OUTPUT]`，先重建 Pi 子进程，不隐式加载 `.env`。保留参考的各条分支、报告文件和默认输出目录；开发验收全部显式指定仓库外目录。

| 入口 | 能力 | 本地实际验收 |
|---|---|---|
| 默认 | 单/多 agent 五类基线、增量复用、有界并行、预算、交接、实时纠偏 | 基线10组全部成功、零误验收；增量10行，预期复用/拒绝及来源保留全部成立 |
| `--approved-plan` | Native 提案、批准、冻结执行及重复启动保护 | 3项全部宿主验收，重复启动新增请求0，输入保留 |
| `--auto-arrangement` | 确定性安排规则校验 | 4类安排通过，不调用模型 |
| `--arrangement-scenarios` | 真实 Native `propose_plan` | 6类场景通过，不批准、不执行任务 |
| `--mode-advice` | 纯规划建议 | 12类检查通过，模型请求0，不授予执行权限 |
| `--research-fixture` | 同预算自动方案与单执行者配对、独立真值与阶段用量 | 5个合格配对；缺单位为待确认的不完整配对；72/300个本地请求，终态inFlight为0 |
| `--research-current-api` | 显式选择配置/模型/额度的真实API宿主 | 实际Electron只验证无效provider预检：退出1，模型请求0；无真实联网评测 |

默认并行评测重复两对并交替顺序，单/多的实际数值和请求数相同，backend最大并发分别为1/2。原工作区锁没有放宽；另验收停止恢复、终态取消和全部复用的零新增模型请求。预算减少一轮启动也少完成一项工作，不能据此声称科研质量或效率收益。交接检查权限相同、输出相同；纠偏使用真实Pi及慢工具，取消后工具无后续写入。

新增 `src/evaluation/` 负责独立真值、配对、任务清单、请求分组、阶段用量和转录诊断；纯mode adviser仅供评测公开入口调用，不替换既有App界面的规划逻辑。SDK的内置模型类型按本仓接口适配，缓存写入与缓存读取都独立保留；未知/部分用量继续标记下界。

## 可靠性修正及反例

- 未知选项原本作为目录启动全套评测；现在拒绝未知/多余参数。旧结果和失败尝试均有独占声明，最终报告独占写入，不覆盖旧证据。
- SIGINT/SIGTERM通过已有取消信号进入真实执行链，并等待资源排空；实际Pi取消测试检查退出码、旧PID消失及私有根删除。
- 原初始化在`try`之前启动服务；新作用域保证后续文件/运行时构造失败仍关闭监听器、清理自有根并恢复并行锁观察器。一个清理失败不跳过其余清理。
- 停止/恢复的探针失败也必须abort并等待已启动的单执行者；调度器取消保存失败仍关闭协调器。真实保存失败回归先红为`close`未被调用，修正后通过。
- 首次7命令验收的六个离线分支正常，但真实Electron预检退出后留下空临时目录。保留`branch-cli-driver.log`、`host-residual-probe.json`和实际回归红灯。改由Node父进程创建私有目录、传递随机所有权标记，在Electron完全关闭后清理；宿主只验证标记和使用目录。实际回归确认无残留、只读配置字节不变。
- 宿主初始化/启动取消单测按回调身份检查自身SIGINT处理器已移除；首次SDK导入会添加signal-exit的共享处理器，不能用全局监听器总数冒充自身泄漏。诊断保存在`host-listener-diagnostic.log`。

独立只读审查逐项复核上述路径，最终对 `e78ee979` 未提出待修P0/P1/P2；该审查没有运行子进程、构建或读取正式凭据，实际运行结果另列。报告复核发现缓存写入列对应的Markdown分隔行少一列，`1bd94063`只修正分隔行和说明文字；重跑全部科研fixture的4张表均列数一致，5个合格配对和比较完整性保持成立。

## 验收记录

外部证据根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14t/`。

- `branch-cli-final/acceptance.json`：`e78ee979`的全部7条命令符合预期退出码；实际独立验收、输入/来源保留、配额与比较完整性成立。
- `branch-cli-final/cleanup.json`：外层测试根已删除，forcedCleanupPids和ownedSurvivors均为空。每条命令也检查自己的运行根、已记录进程身份；仅保留报告/产物，合成会话与临时配置随外层根删除。
- `red-guardrails.log`、`red-drain-failure.log`、`red-host-exit-cleanup.log`：保留修正前反例。`guardrails-actual.log`、`drain-failure-green.log`、`parent-owner-green.log`：对应局部通过记录。
- `related-regression.log`：2worker、122文件932项通过，涵盖新增评测以及现有team、orchestration、subagent、Native科学/冻结规划/用量/扩展禁用相关测试。未把这次定向回归称作全仓或跨平台验收。
- `research-table-final/`：排版修正后实际科研fixture重跑，4张表零结构问题、5合格/1待确认配对、72/300本地请求且完全排空；`final-source-binding.json`将最终源码与新报告/子进程构建指纹重新对账。
- 最终类型检查、完整构建和凭据扫描通过；构建仍有原有browser工具direct-eval和UI大chunk提示。
- `main-evaluation.log`：合并后34文件207项通过（145.76s）；`typecheck-main.log`、`build-main.log`和`secret-main.log`通过。
- `main-cli/acceptance.json`：合并后全部7条命令重跑符合预期；科研5合格/1待确认配对，72/300本地请求、比较完整性成立，`inFlight=0`。14张保留报告表格无结构问题（`markdown-tables-main.json`）；`main-cli/cleanup.json`证实外层根删除、无强杀和残留进程。

跟踪路径原始字节清单刷新为525相同、247差异、9参考独有、24本仓独有（`remaining-inventory-after-cli.json`，不包含未跟踪Finder元数据，未删除文件）。这是候选盘点，不是剩余语义矩阵的完成声明。

## 验证边界

真实Pi、Python、文件、Native调度、回执和Electron预检在macOS arm64实际运行；Windows/Linux及慢机未实跑。localhost推理决策固定，不证明真实模型能力、一般性科学正确性、价格或速度优势。真实API路径只校验参数/模型兼容、HTTPS、只读凭据适配和硬请求分组；本项未读取正式App/Keychain，也未发付费API请求。

本项不宣称整体功能追平。F14剩余逐来源语义矩阵、checkpoint、递归远端软链接、交付模块等差异池继续核对；保留本仓较强保护和EcoAI身份，不推送、发布或替换安装App。

下一项已只读定位到远端条目删除：当前`pathInfo`/删除及递归分支仍用跟随链接的`stat`或旧目录标记，参考使用`lstat`并处理尾斜杠、`.`/`..`。将在新分支用自有临时SSH/SFTP与合成文件验证，不能使用正式连接或真实科研文件。其他发现暂记外部`f14u/discovery.json`；交付函数体已逐字对齐而checkpoint保留较强SHA256/并发写入保护，仍需完成剩余引用/行为核对。
