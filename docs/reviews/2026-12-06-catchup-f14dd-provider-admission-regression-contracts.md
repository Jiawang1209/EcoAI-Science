# F14dd：模型路由与凭据准入的验收

独立 `codex/provider-admission-regression-contracts`，基线main `4e4651f6`，仅修改两份E2E。保留F14co更强准入保护：所选Groq缺凭据时返回invalid_request且错误指向Groq，不保留旧测试期望的exited空会话；实际完整目录、公开session/task ID集合不变，源Pi与输入字节保持。真实私有profile重开15915→16036后再次通过同样检查，只用返回的新page及公开列表，不订阅可能的幽灵会话。此证据证明拒绝后无持久残留，不称运行时零启动。

缺默认凭据但所选Groq有效的正例保留继承历史、真实Groq请求及源保护，新增请求切片与非旧ID精确final回复检查。中途新增端点保留noModelsBase、目录1模型、实际菜单选择；本轮完整marker聊天请求model为late-7b，同owner新user后新精确final回复及GUI ID可见，配置前后主PID16055相同。实际requestUserContent为text-parts数组，已按协议归一后仍精确匹配完整marker，不用目录探测请求证明聊天。

原两文件e94497f9实际3项1通过/2失败39.59秒。中间f45ca5bd实际7项6通过/1失败26.42秒：新聊天关联已通过，但我新增的model检查直接把content当字符串，chat未匹配；原始失败保留。修正后25adbeb8实际7桌面通过25.66秒、11正常退出，零失败/跳过/重试，包含新任务偏好及真实重启路由相关回归。同头类型/凭据扫描/完整隔离构建10.01秒，fresh完整UI272文件2586项138.80秒通过，零失败/跳过。独立只读分支实现审查通过，main同头audit复验及实际资源关闭待下文记录。

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14dd/`。已查看late路由截图，作为当前路由呈现，不作静止视觉基线验收。产品源码、配置、依赖、视觉基线及原门限均未改；各终态门输入冻结、main原631构建及保护SHA/inode保持、自有根移除。本机确定性模型与私有测试凭据，不使用正式App配置/数据，不称付费服务、系统钥匙串或跨平台验证，不替换安装App、不构建main、不推送发布。

- [x] 原红灯、中间失败保留、分支实际桌面/完整UI、只读审查。
- [x] 本地main同头audit实际复验及池外来源登记。
- [x] 恢复audit附着、实际托管归档观察及资源关闭。

原完整普通Electron仍为04bc946c的1071通过/32失败/3跳过。本项覆盖原378/401两项，累计13项、其余19项及最终完整门待办；不能拼接成新全量通过。固定901来源pending0不代表整体完成，goal继续active。

main实际运行头1dd6108517acd5d4e1f2a6f8b4fa62e2dc6f23fd：同头audit类型/凭据/完整构建10.27秒、7桌面25.03秒/11正常退出，0失败/跳过/重试，errors为空，3646输入保持。main负例重开20441→20566后无持久残留且源Pi/input保持；正例Groq新final与late主PID20593不变分别有新请求证据。与前述分支PID区分记录。fresh UI准确绑定25adbeb8，到此main头仅两份说明MD变化。来源候选独立复核通过，仅新增两份池外测试及outerruntimeMain，旧901/20组及全部原边界保留；8自有门根移除，main原631及保护身份保持。发布及实际托管归档见资源回执。

资源关闭已实际观察：audit恢复附着且main/audit同步fcd2d42d后托管归档，附件archived_worktree、特性路径/Git条目消失，分支保留fcd2d42d六次特性提交。来源已原子发布，旧canonical字节备份current-consumer-queue-before-f14dd.json；901行/20旧组/全部原边界保持，新增后21组。8自有门根移除、main631与保护身份保持，实际观察后才勾资源。原全量1071/32/3不改，累计覆盖13项、其余19项及最终完整门待办，goal active。
