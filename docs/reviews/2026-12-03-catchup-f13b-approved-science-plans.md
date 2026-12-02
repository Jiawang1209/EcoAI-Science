# F13b 科研方案来源、批准派单与就绪验收

状态：分支和本地main验收完成；工作树已清理，功能分支与外部证据保留。

- 目标：EcoAI-Science，main基线`26eb9447`，独立`codex/approved-science-plans`。
- 只读参考：DAWN `f8f0caab`，核对方案来源/批准派单与就绪能力；保留EcoAI品牌与兼容身份。
- [设计](../superpowers/specs/2026-12-03-approved-science-plans-design.md)、[计划](../superpowers/plans/2026-12-03-approved-science-plans.md)、[总台账](../superpowers/plans/2026-12-02-ecoai-dawn-catchup.md)。
- 外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f13b/`。

## 实现和边界

人确认的本地Python表格科研条件以owner/revision/fingerprint CAS保存在PlanBook，宿主只读目录提供contractRef；方法、单位、缺失值、数值核验和独立审阅要求不能被模型/改稿降低。确认元数据不启动模型或分析。真实缺失信息进入questions，未补齐不能批准；来源变更影响新方案，已批准版本保留冻结快照。

安排支持1—12只读任务块，实际可执行最多8成员，数量取决于任务和依赖。批准冻结确切正文/版本、角色定义、模型、工具权限、外部输入内容和全DAG物理路径，再使用既有Team/协调器/原子预算及回执。通用团队/Bot/邮箱入口不能改变批准分工。停止请求中止并排空，重开保持暂停；只有尚未执行且前置输出/文件/模型/当前团队核验通过的任务可显式继续；未知副作用不重放，专用结束保留记录。

旧五节方案与普通批准保留原路，远端严格执行明确不支持。公开方案和Team不暴露私有快照/TaskSettings/角色正文，Bot既有公开字段保留。当前科研条件表单和进度挂在原Team面板，完整协作网络/统一产物与成员导航留给后续F11c，不能冒充完成。

协议8.49、SQLite schema20、包0.0.7，无新增依赖。F12受控Python仍在原授权/来源链内部；四字段token预算、F13a排空及所有权CAS不降级。冻结物理路径与工具派发检查不等于任意shell的文件系统沙箱。

## 已验证事实与失败记录

| 层次 | 实际证据 |
|---|---|
| 核心 | `core-red.log`缺能力红灯；`core-sixteen-green.log`16文件109通过；模型可用性先红，运行时29通过 |
| 界面 | 来源/草稿/澄清/安排43通过，挂载相关74通过，双语/设计/边界128通过 |
| 原始桌面失败 | 首轮重复React key导致重复面板；第二轮backend遗漏executionTeamId导致旧执行路径，均有截图/trace和回归 |
| 已通过桌面 | `desktop-planning-third.log`7通过43.1秒；`desktop-approved-first.log`2通过20.2秒；真实Python为n3/mean2/unit m，输入字节保留，无重放请求 |
| 完整首轮 | 711文件7083通过，2旧名单/版本固定期望失败、10既有条件跳过，257.03秒；修复后完整复跑进行中 |

已查看`desktop/source/confirmed-narrow.png`和`desktop/readiness/new-confirmed-proposal-accepted.png`：EcoAI品牌、900px窄窗条件表单可滚动，实际两个阶段均显示宿主验收通过。确定性localhost模型只验证软件接线，不证明真实模型的科研推理质量。正式App配置/凭据/数据库/科研数据不作为材料，无推送/发布/安装版替换。

## 独立审查与修复

审查`26eb9447..3714954a`及后续修复，发现一项P1：硬链接未被realpath统一，批准后目录被换成symlink也可使一任务输出覆盖另一任务外部输入。审查者用隔离真实write复现，原始文件变成overwritten；根代理`physical-red.log`5项全部失败，再补解释器准备await后替换目录的`physical-preparation-red.log`失败。

`d7cb63dd`保存全DAG私有pathBindings，冻结/执行/版本预检/实际写门/验收前后复核，拒绝既存多硬链接产物。受控解释器probe和脚本采集之后、spawn紧前再核对当前scope/路径及取消；仍经原授权门。定向6文件60通过，类型通过。独立复核6文件65通过，并实际确认硬链接/symlink写入被拒、原文件不变、目录输出拒绝、普通不存在文件输出成功、私有scope经JSON→child→工具门保留；P1关闭，无新增确定P1/P2。审查未运行内核/Electron。

完整内核、主路径、14视觉、3原性能及本地main集成待完成；F13总项、F11c与F14和总goal保持未完成。


补充物理别名复核：本机实测realpath保留大小写拼写，即使两个名字指向同一nlink=1文件。新增跨任务大小写输入、保留raw目录大小写和未来输出大小写/Unicode四反例，`physical-case-red.log`原4项失败；`dc1cbbe3`沿用已有输出锁的NFD+lowercase口径，避免新安排共写及跨任务输入别名。额外真实`DATA/RAW/input.csv`写入拒绝。定向5文件60通过、类型通过，独立5文件66通过；原P1继续关闭。

物理路径首轮修复后的完整Node/UI为712文件7093通过、10既有条件跳过，269.91秒。含大小写/Unicode补充修复的最终完整复跑进行中。110项真实桌面主路径也在进行中，与后续串行内核/性能分别记录。


110项旧新桌面主路径单批全部通过、无跳过（9.6分钟，`electron-regression.log`），包括F12契约、F13a科研/批量/增量、旧方案/终端、脚本、Notebook、Team/Bot、预算和退出。最新大小写修复重建后，9项新增规划/执行场景再次全部通过（1.1分钟，`desktop-latest.log`）。规范化键已统一用`/`作前缀比较，避免Windows分隔符与归一化键混用，定向4文件39通过；没有Windows实机结论。最新完整构建通过；最终完整Node/UI、14视觉、串行内核与性能仍待结束。


最终完整Node/UI：712文件7098项通过、10既有条件跳过，270.52秒（`node-ui-final.log`）。类型检查与最新完整构建通过；包清单/锁文件相对基线无变化。便携前缀的Mac等价修改另有39项定向通过，Windows/Linux实机仍未验证。内核与性能继续串行，视觉尚未结束。


终端入口补验：`executeApprovedPlan`原把带绑定的批准方案转成旧`writeToSession`执行话。`terminal-bound-red.log`与`terminal-bound-state-red.log`各有真实回归失败；`a7181f16`对绑定版本走同一`answerPlan execute`，CLI保留binding返回类型、不伪造父用户话、不等待不存在的父模型轮。旧方案、附图和`$plan decision=approve/discard`边界不变。3文件50通过，独立3文件50复核通过；实际终端4项全部通过（33.2秒，`terminal-bound-desktop.log`），新增冻结DAG实际3个宿主回执、输入不变、无父重解释模型请求。累计111个不同桌面场景已有通过证据；不能称单批111。

真实内核以`/usr/bin/python3`和`/usr/local/bin/R`单独串行，10文件47通过、无跳过（36.59秒）；14视觉34.5秒通过、未改基线。CLI补丁不涉及内核/渲染代码，包含补丁的完整Node/UI复跑与3原性能待结束。


## 分支最终验收

- 含终端补丁的最终完整Node/UI：712文件7100项通过，10既有条件跳过，263.59秒（`node-ui-terminal-final.log`）。类型和完整构建通过，SQLite schema20/包0.0.7/依赖与锁文件保持原义。
- 10文件47项真实内核单独串行、无跳过（36.59秒）；14既有视觉34.5秒通过，无基线更改。
- 110项旧新桌面单批全部通过、无跳过（9.6分钟），最新版9项规划/执行再通过；随后实际终端4项（3旧+1新增）33.2秒通过。累计111不同场景，明确区分批次和后续复验。
- 3原性能检查1.5分钟通过，不放宽重画7次/输入p95150ms/IPC1,000,000字节门限。输入p9527.7ms、IPC40815字节，6组输入表面重画均3次。4xCPU长历史仍有最长558ms任务、帧间隔p95333ms；不能外推慢机完全无卡顿。原JSON复制到外部`performance-results/`。
- 独立物理路径P1已关闭（最终66项复核），终端补充独立50项通过。正式App数据未作材料，无推送/发布/安装版替换。F11c/F14和总goal未完成。

下一步按既有授权no-ff合本地main，核对源码/测试/包清单一致，重建及定向、真实桌面复验后清理本轮工作树并保留分支/外部证据。


## 本地main集成

18次分步提交以`bd4e229b` no-ff合本地main。源码/测试/e2e/scripts/包及锁文件与验收分支一致；main类型和完整重建通过，88文件961项定向通过（32.69秒），28项真实桌面全通过、无跳过（3.1分钟）：9规划/执行、4终端、5任务契约、3科研流水线、2显式Python Notebook导出、3预算、2退出排空。原应用配置/凭据/数据未作材料，无推送、发布或安装版替换。

本轮worktree已安全移除，`codex/approved-science-plans`保留在`f313aba9`，外部运行证据与性能JSON保留。F13b与F13总项完成；下一项F11c独立分支继续完整协作工作台/成员导航/实时纠偏/证据交接及累计四字段覆盖。F11总项、F14和总goal仍未完成。
