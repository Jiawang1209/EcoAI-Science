# F14r ACP 短私有 socket 与幂等关闭（已合本地main）

基线main ac792cff、固定DAWN f8f0caab。完整socket地址按UTF8字节判定，POSIX >103才mkdtemp /tmp/dawn-gw-独占0700短根，监听后socket0600；精确103与Windows命名管道保留。close只调用native close一次，待活跃连接排空后空rmdir；listen error尝试空目录清理，意外文件不递归删除。请求目录不是本片可删资产。身份、令牌、每会话工具/账本和活跃客户端不强杀契约保留。

原gateway6项通过。真实macOS Node OS探针78字符/126字节，两条地址均EADDRINUSE，没有同名端点；不能误诊成真实占用。新8项先7FAIL/1PASS，包含长ASCII/中文/默认TMPDIR、两个真正MCP端点不串线、边界/权限/重复close/持有连接/监听失败/意外内容保护。最终9文件115项ACP/runtime测试26.10s、类型/完整构建通过。独立2文件14项20.75s通过，无P0/P1/P2。监听错误使用局部Server.listen异步注入；成功/调用/持有连接均实际socket+MCP子进程。

首桌面4个ACP正常会话/权限取消拒绝/停止/真实工具父账通过，2旧队列夹具失败。根因来自基线已存在的UI双data-phase属性：row及状态span被宽定位重复计数，.run-activity类已移除；UI基线/当前blob同为5d506d7058ae5cb7583b67790692abc8ee51ca38，生产不改。只修定位到唯一data-run行及行内阶段文本，1queued/4running/3lockwait/1backend、四个真实Pi PID、consumedRuns4、第五项取消及全进程退出断言均不放松。2队列实际桌面9.9s通过；独立静态复核无问题，最终类型再次通过。共6个不同桌面场景，首次失败截图/trace/错误上下文保留；trace属性提取探针未得到属性数组，不作为DOM证明，依据基线源身份和实际错误快照定位。

5次分步提交后待本地main验收。证据目录`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14r/`。所有测试root/MCP子进程与App配置/凭据/DB/userData隔离，finally只收本轮所有权；主动退出前仍可完成已连接MCP调用，不把活连接强杀换成“清理成功”。正式App数据、系统TMPDIR与共享/tmp内容未改；未推送发布。本片未重跑完整Node/UI，实际OS为macOS arm64，Windows/Linux原生未实跑；Jupyter残帧/跨进程R并发及完整余池与goal仍active。

5次提交以b13b29f3合本地main，树0ba16785与分支074192d1一致；main115项26.42s、类型/完整重建/index及4真实桌面14.6s通过，包含真实ACP工具父账与两类队列退出/四Pi子进程。保留分支/外部证据，F14r关闭，Jupyter和全余池/goal继续。
