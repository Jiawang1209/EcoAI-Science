# F14cr：七份公开消费者来源核对

本项为F14来源审计，复用 `codex/remaining-source-audit`；未修改产品、测试或依赖。固定参考仍为 `f8f0caabc0ba138c389b3b1edf1cc618c55acb42`，起点main `1e397be5`，审计运行头 `2c496659` 仅增加本项计划。本地DAWN仍为 `0d23d417`，未fetch或声明远端最新。上一goal轮为实际进展：F14cq已实现、验收、合并、来源登记和归档。

## 完整差异与当前消费者

| 来源 | 当前核对和范围 |
|---|---|
| scripts/smoke-native.ts | 完整130行差异：内存凭据/显式模型、自有临时工作区和会话、mock选项、finally逐级关闭。真实npm公开命令在自有源码导出中运行；不恢复参考的固定/tmp路径和隐式凭据行为。真实供应商模式保留但未运行。 |
| scripts/evaluate-research.ts | 完整差异的六段仅插入cacheWrite类型/取值/Markdown列和evaluation-scope指纹来源。真实fixture CLI使用当前Pi/Team和宿主验收；48个阶段缓存写入单元格逐项与JSON对照。 |
| skills/writing-skills/SKILL.md | 两个DAWN→EcoAI品牌替换后全文字节相同；自带技能内容扫描和真实SDK刷新/忙碌拒绝有当前测试。保留项目/全局/自带顺序、权限及ACP不支持刷新边界。 |
| spikes/c-electron-term/package{,-lock}.json | 完整JSON差异为Node engines、undici覆盖和C的postinstall/lock标记。根依赖与lock及semver核对；从实际spike工作目录运行同一postinstall，两次只改变自有假helper执行位，父目录假helper不变。未运行历史终端压力实验。 |
| spikes/d-electron-zmq/package{,-lock}.json | 完整JSON差异为engines、分父级uuid覆盖、undici 7.30.1→8.12.3，以及spawnteract 5.1.0→5.0.1；后者没有冒称行为等价。声明和lock匹配，其版本在声明范围内。这是历史独立spike，不是当前产品导入或分发输入，未启动历史内核、安装依赖或改变共享node_modules。 |

只读内存构建图覆盖Electron main/preload、子进程、CLI和UI的708个静态输入，无spike输入；打包正向文件清单为dist/skills/agents/package.json。此图不封闭external包或计算式运行期资源加载，也不是产品重建/打包验收。浏览器 `browser_eval` 的既有direct-eval警告完整保留，未宣称修复或无警告。

## 当前运行证据

143项/22文件Node消费者测试全部通过，78.78秒，0失败/跳过；覆盖smoke正向/本机401、research运行/取消/指纹漂移/配额/报告/真实CLI、技能目录及实际SDK刷新。类型和凭据扫描24.09秒通过。本轮未改源码和测试，未新增Electron或完整产品构建声明。

公开命令运行于自有Git源码导出，包含3618个tracked输入，明确无`.env`，仅链接现有依赖、复制main的631个已验构建文件：

- `npm run smoke:native -- --mock`：3.38秒，真实started→output→idle→exited、正文非空、code0。
- 同公开命令无凭据：1.64秒，明确缺DEEPSEEK_API_KEY，预期code1，未留下临时会话。
- `node --import tsx scripts/evaluate-research-fixture.ts OUTPUT`：35.80秒，真实12组、五完整合格配对、一待信息配对；缺单位两组均未执行、无产物版本，所有输入保持，报告缓存写入列/清单指纹/evaluation-scope来源准确，request gate inFlight=0。

总44.72秒，自有源码副本/执行根删除，报告/原始日志保留；自有postinstall假根也删除，测试和检查私有根均清理。结束后自有程序/试验路径匹配进程为0；这是退出后路径扫描，不冒称完整原子后代观察。正式App配置、凭据、科研数据和付费API未用作夹具。

本轮使用NUL分隔Git路径冻结3618个tracked文件和2086个src/scripts/tests/e2e输入，包含以前2038集合之外48个中文资产/测试路径；旧2038项逐字节保持。首个盘点探针因普通Git文本输出转义中文路径而报找不到文件，改成`-z`后完成，未计作产品失败。审计测试使用的子bundle与main只差379处精确依赖前缀、归一后整字节同；审计树旧Electron main未被执行或接受。main完整dist、受保护evaluate-current-api.js的SHA与inode均保持。

## 登记和集成状态

外部证据根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14cr/`。包含完整逐行/逐字符/JSON路径差异、冻结输入、现有测试、三个公开命令日志和实际报告、48格复算、静态图与postinstall、候选及保留不变量。

- [x] 完整差异、当前143项/类型扫描和自有公开运行完成。
- [x] 独立只读审查分类及来源候选。
- [x] 本地main合入后适当重验；原canonical备份、原子接续七行当前证据。
- [x] 最终main/audit清洁和源码/测试/构建/资源保持核对。

当前拟将七行补为限定范围消费者记录，17→10；其他894行、所有901摘要、raw585/274/35/7、旧evidence/嵌套接受/12组outside及四个已解决候选保留。登记数量不是功能数或完成率。原两边界保持：尚未证明全部平台/包/公开入口；MCP初始两次晚释放原因仍未知，后续通过不代表根因修复。整体追平goal继续active，无推送、无发布。

## Main最终验收与登记

main/audit实际运行头 `ad87b8a85307e6df8c3e4d3f6a303b7cf74916c6`：143项/22文件71.94秒、类型和凭据扫描8.13秒通过，0失败/跳过。相对起点仅三份docs变化；2086项源/测试/资产、其余冻结tracked输入、main631和audit629构建文件全部保持。独立只读复核再次现场核对2086摘要和受保护bundle SHA/inode，未发现阻断。

最终候选 `8497c149db3dc01b7d1265b3af7c3c13e3de6a12c1b9b04f497be31627a17897` 已登记，原canonical原字节备份为 `f14z/current-consumer-queue-before-f14cr.json`。只更新七行证据/状态，其他894行完全不变、901来源摘要全保持；pending17→10，状态585 equal/301 consumer/10 pending/5 unused，raw585/274/35/7不变。旧evidence/嵌套接受、12组池外、四个已解决候选、原两边界全部保留。

原有audit是唯一活动托管附件，Git仅main和audit两树；本项未创建功能worktree或分发包根。测试/检查/源码导出及postinstall自有根均已清理，外部报告和日志保留。资源事实观察后才关闭checkbox，见 `f14cr/resource-closure.json`。`runtimeAcceptanceMain` 固定上述实际运行头，最后文档头只推进外层runtimeMain。无新增产品构建/Electron/真实API/跨平台声明，无推送发布，整体goal继续active。
