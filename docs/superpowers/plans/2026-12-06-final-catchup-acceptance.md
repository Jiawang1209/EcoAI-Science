# F14cw：整体追平目标验收

来源消费者队列已经清零；整体 F14 与 goal 仍 active。本表从原差距报告及关闭判据导出，历史报告只作证据定位，不把旧通过数量当作本轮通过。使用已有 audit 工作区、执行计划、证据优先与独立只读审查流程。

| 要求 | 原目标范围 | 历史证据入口 |
|---|---|---|
| R01 | 定时队列大历史下 FIFO、并发上限、不重叠、不清未结束项 | docs/reviews/2026-12-02-catchup-f01-schedule-backlog.md |
| R02 | 定义快照、revision 拒绝、旧 SQLite 迁移及兼容 | docs/reviews/2026-12-02-catchup-f02-schedule-snapshots.md |
| R03 | Notebook 围栏、JSON 值、无效/截断回退、SVG、真实 Python 导出内容 | docs/reviews/2026-12-02-catchup-f03-notebook-export.md |
| R04 | 首页最近会话/项目/收藏/远端地址，返回、草稿、运行任务保持 | docs/reviews/2026-12-02-catchup-f04-home-navigation.md |
| R05 | 远端共享终端、cwd/项目归属、会话返回、本地运行时保持 | docs/reviews/2026-12-02-catchup-f04b-remote-terminal.md |
| R06 | 项目信息、目录创建预览/冲突、目录别名复用与最近会话 | docs/reviews/2026-12-02-catchup-f05-project-management.md |
| R07 | 自适应列宽、顶栏、旧偏好、窄窗、双语及明暗主题 | docs/reviews/2026-12-02-catchup-f06a-responsive-navigation.md |
| R08 | 七种可选本地工具发现/配置/执行，向导和导航入口 | docs/reviews/2026-12-02-catchup-f06b-local-tools.md |
| R09 | 本地/远端编辑保存，全文/选区内核归属，草稿/冲突/缩进/补全/换行/撤销 | docs/reviews/2026-12-02-catchup-f07-script-editor.md |
| R10 | AI 差异审阅、应用原草稿、每请求快照、连续关联及路径/版本/附件/Unicode 保护 | docs/reviews/2026-12-02-catchup-f08-script-ai.md |
| R11 | 图像放大、当前会话历史、原图导出、SVG/栅格及 Notebook | docs/reviews/2026-12-02-catchup-f09-plot-gallery.md |
| R12 | 普通子任务/Team/Bot 生命周期、持久队列、准入/停止排空/取消恢复 | docs/reviews/2026-12-03-catchup-f10-child-lifecycle.md |
| R13 | 冻结交接来源/指纹/排队复核，只读总览及转录导航 | docs/reviews/2026-12-03-catchup-f11a-frozen-handoff.md |
| R14 | 持久预算、四项 token 核验、真实阶段资源、历史下界与退出排空 | docs/reviews/2026-12-03-catchup-f11b-run-budget.md |
| R15 | 完整协作工作台、成员导航、实时纠偏、证据交接及累计四字段覆盖 | docs/reviews/2026-12-03-catchup-f11c-collaboration-workbench.md |
| R16 | 冻结任务契约/执行范围、正式提交、真实文件及宿主内容验收 | docs/reviews/2026-12-03-catchup-f12-task-contracts.md |
| R17 | 科研流水线、批量、内容版本、增量派生复用、恢复与审阅预算 | docs/reviews/2026-12-03-catchup-f13-science-pipelines.md |
| R18 | 科研方案来源/CAS/就绪/冻结批准派单、停止恢复及 owner 草稿 | docs/reviews/2026-12-03-catchup-f13b-approved-science-plans.md |
| R19 | F14 全部适用恢复/CLI/路径/凭据/升级/原生会话/科研变化，固定池外增量与当前参考头 | docs/reviews/2026-12-03-catchup-f14-remaining-audit.md |
| R20 | 六个 EcoAI 独有源语义、品牌/加密身份、DAWN env 与协议兼容 | 原始 EcoAI 928e3f51 与 DAWN f8f0caab Git 对象及当前 tests |
| R21 | 各功能独立 codex 分支、多次提交、红绿/实机、只读审查及本地 main 验收 | 追平台账、Git 历史与分片外部回执 |
| R22 | 当前类型/凭据扫描/实际构建、完整 Node/UI、串行真实 kernel、普通及专门内核 Electron、视觉/性能原门限 | 当前 package.json、Vitest、Playwright/CI 配置与新运行结果 |
| R23 | 资源/生产公开入口/跨平台/供应商/科学质量边界、原 MCP 两次晚释放原因未知、无正式 App 数据夹具及无推送发布 | canonical 两条原边界及各实际范围，不从来源数量推导完成 |

表中每项当前状态均为“历史定位已有，当前逐项语义与最终门待核”，尚未据此宣布完成。外部 f14cw/requirements-initial.json 将保存历史报告摘要、当前具体源/测试入口及后续逐项状态。

- [x] 从原差距报告和 F14 关闭判据列要求；六个原独有文件从初始 Git 对象重新定位。
- [ ] 逐行查当前实现、测试/实机具体断言、历史 main 及保留修复；弱/缺证据保持未完成，发现功能缺口另开 codex 分支。
- [ ] 按 CI 原 body 分进程运行完整 Node/UI（forks、2 workers、verbose/hanging/JSON），类型及凭据扫描；使用独立临时 config/db/CLI/skills/Jupyter/shell，HOME 不覆盖。
- [ ] 完整构建后核对普通/专门内核逐 ID 选集，执行普通 Electron、专门内核与串行真实 R/Python kernel；用明确解释器和自有 kernelspec，不借正式 App 数据。
- [ ] 原 14 视觉/3 性能门、实际适用脚本/包/资源/公开入口逐项确认；失败先看 actual/diff，不擅自更新快照，不把其他 OS/云 Actions/付费 API/科学质量写成已验。
- [ ] 独立只读完成审计：逐要求给当前直接证据、反例、未完成或明确边界；满足全范围才考虑 goal complete。
- [ ] 核对所有自有运行根/包/进程清理、main 受保护文件及两树状态，保留失败日志/报告/分支，不推送发布。

首个运行门是完整 Node/UI 的本机 CI body。npm pretest 会重建 audit 的忽略 electron 缓存，属于本阶段有意验证输出；main 的原 631 文件及额外 evaluate-current-api.js SHA/inode 必须保持。后续门依赖真实终态，不因观察超时重启进程；验证期间不编辑相关源/测试。

首轮current-ci在4d788982真实结束：Node5830通过/1失败/22条件跳过，624文件；因该门失败UI未执行。失败为旧子转录精确期望漏掉已有模型身份，F14cx独立分支已按最新参考补齐单行、main24e249e6定向48Node/12UI及类型/凭据扫描通过并归档；原完整失败保留，完整门仍需新目录重跑。只读语义审查未发现其他产品缺口，但R01跨定义并发峰值、R04任务在首页期间完成仍需直接补证；不得以源码实现或旧通过数代替。

F14db增量已关闭：最终b56c5cee 13桌面/2586全UI，main实际ebca9221同头audit构建与13桌面通过；五份同owner新请求/新final回复及真实280px静止布局证据保存。六次特性提交保留4ff12b52，托管归档与10根清理实际观察，固定901/18旧组保持、新增后19组。原完整1071/32/3仍为实际失败终态，累计覆盖9项、其他23项及最终普通/视觉门继续待办，整体goal active。

F14dc增量已关闭：dd06f95a 22桌面/2586全UI及main实际d53dbb5c同头audit构建/22桌面通过，42→84共享内核、两格式导出、精确wire/GUI分离与同PID中断续跑证据留存。9d2d33ea六次特性提交保留、托管归档及8根清理实际观察，固定901/19旧组不变、新增后20组。原1071/32/3保持，累计覆盖11项、其余21项及最终普通/视觉门继续，goal active。

F14dd增量已关闭：25adbeb8 7桌面/2586全UI，main实际1dd61085同头audit构建与7桌面通过、11正常退出；真实重开后无持久幽灵记录、源字节保持与Groq/late本轮路由证据保存。fcd2d42d保留六次特性提交，托管归档及8根清理实际观察。固定901/20旧组不变、新增后21组；原1071/32/3保持，累计覆盖13项、其余19项及最终普通/视觉门继续，goal active。

F14de增量已关闭：5fd72752 24桌面/2586全UI及main实际c70c5d6a同头audit构建/24桌面通过；显式宽态单排、实际组几何、全部13键原行为及真实sash轮次尺阈值证据保存。额外775仅回归维护不加覆盖。2c30df0e保留七次特性提交，托管归档及10根清理实际观察，固定901/21旧组不变、新增后22组；原1071/32/3保持，累计覆盖15项、其余17项及最终普通/视觉门继续，goal active。

F14df增量已关闭：55a3bad4筛选5桌面/2586全UI，main实际0ebd3bc0同头audit构建及5桌面通过；项目初始化落盘/canary/约定与同connection两个实际目标下载28字节/SHA保持证据已存。非整份remote文件、非真SSH/OSchooser/overwrite确认；5d9ada67保留六次特性提交，托管归档及8根清理实际观察。固定901/22旧组不变、新增后23组；原1071/32/3保持，累计覆盖17项、其余15项及最终普通/视觉门继续，goal active。

F14dg增量已关闭：33882e26 18桌面/2586全UI、main实际6a9088b9同头audit构建/18桌面通过；物理End诊断、私有绑定、图片解码及GUI继续证据已存。资源关闭已实际观察：恢复audit附着后托管归档，附件archived_worktree、特性路径及Git条目消失，codex/terminal-input-image-contracts保留14f33726六次特性提交。8自有门根均已移除，4个自有zsh profile作为明确外部case证据保留；main631及保护SHA/inode不变。固定901/23旧组及全部原边界保持，新增后24组。原普通1071/32/3不变，本项覆盖5、累计22、其余10视觉与最终完整门继续；goal active。

F14dh增量已关闭：仅10已审PNG，四原通过基线及原参数保持，c10dd4f5两轮14项和2586全UI、main实际9cd887b5同头audit构建/14项通过。资源关闭已实际观察：恢复audit附着后托管归档，附件archived_worktree、特性路径及Git条目消失，codex/reviewed-visual-baselines保留804528da四次特性提交。7自有门根移除、main原631及保护SHA/inode保持，全部旧expected/actual/diff保留外部证据。固定901/24旧组及全部原边界保持，新增后25组。原普通1071/32/3不变，累计32项原失败均有定向验收；最终完整普通、明确私有Python/R及其余最终门待办，goal active。

F14di整轮实际终态c5852615：完整CI与前置门通过；普通1106为1098通过/7失败/1设计取舍跳过、0重试，14visual与私有Py/R2过、1193正常退出。R22旧live字段在新requirements-after-f14di.json历史层保留并以明确失败终态替代；不把原32转绿称全量通过。资源关闭已实际观察：audit恢复附着后托管归档，附件archived_worktree、final-runtime-acceptance路径及Git条目消失，分支保留c98b9b49（1次纯证据文档提交）。126份生成截图/结果已先逐字节保存外部，再随托管归档移除工作区；13门私有运行根均已移除，audit三份既有忽略截图、main原631与保护SHA/inode保持。当前普通整轮实际1098通过/7失败/1跳过，原32失败本轮已过但不能称全量成功；后续桌面几何与终端宽态两维护分支继续，goal active。

F14dj增量关闭：31f3c77a 11桌面及2586全UI，main实际cfc29ab3同头audit构建/11桌面通过；真实动画完成、React宽度提交与原生1280窗口证据保留，严格32/360/640/960、原380/280及重启预算断言不削弱。资源关闭已实际观察：恢复audit附着后托管归档，附件archived_worktree、特性路径/Git条目消失，codex/desktop-geometry-readiness保留ca4bf43b六次特性提交。10自有门根移除，分支与main同头audit各32份已知生成PNG外部保存，audit其他忽略产物不清理，原三份截图及main原631/保护SHA/inode保持。固定901/25旧组及全部边界保持，新增后26组。F14di1098/7/1原终态不变，本项仅定向关闭其中四项，余终端三项与下一完整门待办，goal active。

F14dk增量关闭：5aa37b4f 11桌面、62 CLI及2586全UI，main实际e9f1636a同头audit构建/11桌面通过、12正常退出；三案9阶段实际123列/native1280，成功UI选择序号、resize/control和mode查询绑定同PTY，全部handler精确恢复。保留原红灯及调试失败，不改compact产品规则或任何原断言。资源关闭已实际观察：恢复audit附着后托管归档，附件archived_worktree、特性路径/Git条目消失，codex/terminal-wide-metadata-fixture保留e00b8fc2九次特性提交。15自有门根移除，分支无非构建忽略产物，audit其他忽略产物不清理，原三份截图及main原631/保护SHA/inode保持。固定901/26旧组和全部边界保持，新增后27组。F14di1098/7/1原终态保持；其中七项均已有定向闭合，但下一完整普通门仍必需，goal active。

F14dl完整失败轮已保存：actual816b2162，完整CI Node5831通过/22条件跳过及UI2586/0、前置12门通过；普通1106实际1104通过/1失败/1原有设计取舍跳过，0重试、3863.37秒、1196正常退出。原32及F14di七失败均按同spec ID本轮expected，14visual及私有Py/R两项通过；唯一新失败964为Normal终端搜索中文无结果查询后Escape未关闭，根因待实际键盘/组词事件诊断，下游Shell草稿/MetaF/CtrlR未验证，不能称全量成功。资源关闭已实际观察：audit恢复附着后托管归档，附件archived_worktree、final-runtime-recheck路径及Git条目消失，分支保留0e3dcd53一份纯证据文档提交。130份生成截图/JSON先逐字节外部保存后随归档移除（原126+既有composer writer新增四PNG），13门私有根均移除，audit八固定路径及main原631/保护SHA/inode保持。固定901/27池外组和全部边界保持，不新增来源组；R20当前38项准确绑定本轮816b，旧982证明保留历史。当前矩阵明确1104/1/1失败轮，Escape独立诊断与下一完整门继续，goal active。

F14dm增量关闭：16b9fa93修复选区工具栏在document捕获阶段抢走终端搜索Escape，保留原中文查询和单次Escape；组件13、原顺序8次共24桌面、相关10桌面及2588全UI通过，main实际86824b54同头audit构建/10桌面通过。三次原被动失败均实测Escape27非组词、工具栏1→0而同搜索框仍在；修复后3个工具栏存在正样本首次Escape到搜索栏，原PTY revision/引用/草稿/侧聊/不执行断言保持。资源归档已实际观察：附件archived_worktree、特性路径/Git条目消失，codex/terminal-search-escape保留ca89c642九次提交，14自有门根移除，main631/保护身份及audit八固定路径保持。曾因对话100附着上限无法登记归档/新工作区；备份100条记录、暂时解除audit链接后归档成功，恢复两项已完成归档并保存完全相同快照引用codex/archive-link-backup-f14dk、codex/archive-link-backup-f14dl，再解除其对话链接和无force清理干净临时恢复目录，原分支及全部外部证据保留，audit已重附着，记录降98。固定901/27旧组和全部边界保持，新增后28组；DL1104/1/1原终态不改写，本项仅定向闭合964，新的完整普通验收仍必需，goal active。

F14dn最终接收：实际运行头85396e9abf862b88d59726b254e428fed885d19b，新完整普通1106项为1105通过/0失败/1原有设计取舍跳过、0重试、3837.22秒，1196正常App退出；原32、DI7、DL1均按同spec ID本轮expected。完整Node5831通过/22条件跳过、UI2588/0，类型/凭据/完整构建及其余12前置门均过；真实Py/R、内核排空、Home实际完成、SQLite并发峰值2、14visual和原3性能预算都有当前直接证据，未拼接历史通过数。最终官方GitHub REST已实读最新0d23d417，与本地只读参考一致；F14bg/cp/cq功能增量已接收，最后功能点后只有验收MD和版本号。23项要求经独立语义/完整原始结果审计接收，既有平台/条件跳过、非全帧性能、public787/cec2历史公开运行、其他OS/付费供应商/科学质量及原MCP未知边界均保留。资源关闭已实际观察：audit恢复附着后托管归档，附件archived_worktree、final-post-escape-acceptance路径/Git条目消失，分支保留afc6e28a一份纯证据提交；130生成PNG/JSON先逐字节外存后随归档移除，13门私有根实消，main原631/保护SHAinode及audit八固定路径保持，audit其他忽略产物不清理。固定901/28旧组和全部边界不变，仅新增最终功能验收元数据；原公开runtimeAcceptanceMain787不改。初始未勾选清单保留为立项历史，当前23项状态以最终矩阵和本段接收事实为准。最终报告已合本地main；最后依据纯说明提交连续性和保护核对关闭goal，不推送发布、不替换安装App、正式App数据不作材料。
