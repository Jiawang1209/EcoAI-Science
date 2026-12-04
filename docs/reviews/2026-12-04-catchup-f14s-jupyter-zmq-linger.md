# F14s Jupyter 残帧与跨进程 R 启动（已合本地main）

基线main67699a87；固定DAWN f8f0caab，独立codex/jupyter-zmq-linger。初始参考实质增量为attach创建新socket前设置zeromq.context.blocky=false；保留既有关停顺序/显式close/native drain、握手唯一msg_id与只重问kernel_info、启动期端口碰撞最多3次重试，不重发分析代码。

真实native TCP探针先证明默认linger-1在socket.close后仍把旧队列帧送给同端口新Router，而false/0不送。真实attachKernelChannel/enchannel反例进一步取得关闭后的kernel_info_request，旧key HMAC有效、新key无效；先1FAIL/30PASS后通过。该测试仅进程句柄为已退出假对象，enchannel/ZeroMQ/TCP/签名验证全为真实；不拿它冒充内核进程回收。旧Dealer linger-1不变、新Dealer0及退出码0/无signal均有断言。

真实Python/R及并发反例：首Python fixture的额外NOUSERSITE开关隐藏了明确所选/usr/bin/python3已安装的ipykernel，撤去该测试开关，IPython/Jupyter配置仍隔离；读安装包代码不是读取正式App设置。单R/usr/local/bin/R通过。三个独立Node host同时起R仍出现IRkernel wire_to_msg HMAC错误：spawnteract每个进程都从9000顺序探测，当前活跃内核之间的端口重叠不是linger能解决。首未捕获输出deadline的夹具缺陷修正后保留具体失败/事件/退出证据，未删掉或放宽三host用例。

因此追加local-connection（Node core，无新依赖）：同时持有5个listen(0)临时socket选出OS独立端口，写专属0700目录/0600连接文件和随机32字节key，释放后交给已有spawnteract.launchSpecFromConnectionInfo；第三方接口仍只在channel适配器，声明补齐。exit/error/启动抛错清理自己的文件/空目录，意外内容保留。仍存在释放到内核bind之间的外部竞争窗口，原显式bind错误有界重试保留，绝不宣称数学上的无竞态。

最终8文件66项Node/接口边界/启动/分配/清理通过（green-final.log），类型/完整构建通过。真实3项验收15.05s：Python1、R1及两轮各3R，共8个实际内核，独立host PID/内核PID、全部退出0/no signal、每并发波15个不同端口、时间区间实际重叠、输出42均核对；cleanup4份回执均rootExists=false/forced空/timedOut=false。明确解释器、各worker私有runtime/cache/profile/cwd，R用户profile与环境文件指向自己的空文件，未替换HOME。首失败和成功分目录保留。

独立审查最初31项、后续分配36项通过；发现测试P2：ps失败时收尾可能漏停worker并无限等待。改为已持有的ChildProcess句柄直接停止、Windows owned tree有界尝试及2秒退出等待，失败如实记录；真实无限Node进程在ps抛错时被回收、模拟不退出句柄有界返回。最终独立5文件38项通过，P2闭合，无待修生产问题。

桌面：现有2项Python JSON/SVG/围栏导出通过；新Python/R各2状态cell、Notebook界面42、旧PID重启回收与已导出文件JSON保留通过（desktop-artifact-final.log，2项10.9s）。最初扩展检查冷cell恢复失败：首次未打开旧会话被后端明确拒绝，打开后手动cell仍为0；相应events存储核心与固定参考仅两行空白不同，手动cell当前为内存状态。未新增或宣称冷cell持久恢复；最终标题/result字段仅声明已导出Notebook文件保留。两次失败日志/截图/trace保存，此边界在最终矩阵仍须如实列明。

完整Node/UI首轮默认并发1项SFTP旧100ms无进展deadline失败（775文件/7588项通过、21跳过，137.12s）；该remote生产/测试与基线未改，transfer-io blob1539eb4c一致。单文件15项1.47s通过后，2worker完整重跑776文件7589项通过、3文件/21项条件跳过，407.58s。21项包含11个未提供真实PowerShell工具的显式条件跳过及10既有跳过，不宣称这些运行过。高并发100ms测试边界与首失败记录保留，未改remote测试或期限。

额外启动中停止桌面1项7.0s通过；显式/usr/bin/python3优先于个人kernelspec，包装器只为ipykernel_launcher记录PID/延迟，避免--version探测冒充实际启动。旧代码marker未生成、实际PID消失，独立静态复核无问题，最终类型通过。共5不同真实桌面；8次分步提交后待main复验。所有App配置/凭据/DB/userData、内核连接文件与缓存均为owned隔离根，测试结束finally清理；无真实供应商请求、正式App数据、全局环境改动/安装/推送发布。当前实际OS macOS arm64，Windows/Linux及慢机未实跑。证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14s/`。F14其余全部差异池和总goal active。

8次提交以7face382合本地main，合并树c7466666与分支72088d07一致；main66相邻项、类型/完整重建/index、3项真实用例（8内核、两波3R）15.18s及5真实桌面21.1s全部通过。main4波cleanup均无强杀/超时且私有根删除，外层环境根也删除。保留分支/外部证据，F14s关闭；其余全部差异池和总goal active，不推送发布。
