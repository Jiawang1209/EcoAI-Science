# F14j Native启动与停止收尾（已合本地main）

起点main3c3266ea，codex/native-startup-lifecycle；工作树沿准备阶段名native-model-lifecycle，不能据此误认模型persist/resume/rehome已做。固定DAWN f8f0caab，仅最小Native生命周期逻辑，不整份替换参考。

## 行为

原始初始化promise与完整公共启动结果分开，所有并发start共享包含取消/失败清理的结果；stop等待原始初始化后回收，完整start收尾不反等stop，避免循环等待。finally清旧停止意图，失败后不毒化下一代重试。stop在调用任何可重入清理依赖之前登记gate，直到完整启动/停止收尾结束才允许同id重开。公共送一轮门拒绝停中，含普通/图像共用路径，私有kernel回调也不能在stop中提交新轮。

startup失败一开始捕获projection/control/coordinator，异步等待后按对象身份删除；stop记录实际关闭的control集合并核对当前身份，不能清掉替换者。保留本仓更强的晚创建coordinator/projection重复捕获、Notebook按owner回收与失败说明、冻结授权/取消、问题拒绝、检查点存档、10秒pending收尾和caseResults等原路径。协议8.51/schema20/包0.0.7/依赖/品牌/身份不变。

## 证据

先完整build再基线2文件30项通过。并发取消/缺模型失败重试4项中2失败2通过；清理身份/重入4项中3失败1通过；真实localhost模型配置＋SDK会话在同步kernel收回调送新轮1项失败。清理测试首轮TS括号错误先修复，原transform-error日志保留，不把无测试执行当功能红灯。

最小实现后6文件39项通过、类型/完整build通过；独立另一组6文件33项（含Native kernel cleanup）复核通过，无新增P0/P1/P2。完整Node/UI762文件7487项通过、10项既有条件跳过，276.44s。8真实Electron桌面45.4s通过：任务创建/首页往返、App重启续接、后台子任务和转向、协作停止、标签关闭等。未改变视觉/CSS/内核算法，不冒称本轮重跑视觉/性能或真Jupyter内核。

新增SDK/localhost、回调和私有状态替换反例验证公共方法与实际组装，控制依赖只用于可重复定位清理竞态；合成凭据、私有临时根，不触碰正式App数据或调用真实供应商。Native handle.pid是合成标识，未作OS进程kill。模型持久化、实际恢复路由凭据、newTask偏好和rehome串行仍列后续，不在此片声称完成。

外部/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14j/保留native-reference-preflight.diff、build-baseline/baseline、red-start/red-cleanup/red-stop-admission及fixture-transform-error、green-first/types-first/build-green/full-node-ui/desktop日志和截图。main合并树核对/定向/真实桌面复验后保留分支证据、原生归档干净已合worktree；全F14/goal active，不推送发布。

## 本地main验收与夹具输出修正

F14j最终补记：5次分步提交经ee962d2a/b5aab323合本地main，最终树410e6ca8与验收分支一致；main类型/完整重建、7文件42项、8真实桌面43.4s和当前index凭据扫描通过。旧epoch桌面夹具默认写入源码验证目录的3个本轮新文件曾误入文档提交，已原样保存外部证据后精确删除，默认改TestInfo输出、1桌面20.8s及独立复核通过，main复验后工作树干净；历史不改写，旧基线未触及。保留分支证据，原生归档已合干净worktree，模型持久化/恢复路由等下一独立切片，全F14与goal继续。
