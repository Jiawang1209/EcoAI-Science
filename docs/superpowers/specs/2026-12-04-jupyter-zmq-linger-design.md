# F14s Jupyter ZMQ 残帧与多进程启动

基线main67699a87；DAWN固定f8f0caab。上轮F14r5次提交合main并完成115项/4桌面复验，属于progress；此前中断前只建本分支，无未结束测试进程。本片仍按独立分支/分步提交/实际验收/本地main合并，不推送发布或使用正式App配置/凭据/数据。

缺口：attachKernelChannel未设置新ZMQ socket的默认linger；依赖现有类型文档确认context.blocky=false使新socket linger0，旧socket不变，仍须显式close。实际native TCP探针已复现：旧端断连后队列帧在socket.close后送到同地址新Router（默认-1），false/0不送。参考只有这项实质增量；握手新msg_id/只重问kernel_info和显式端口冲突启动重试已有，保留较强关停顺序/停止代/溯源，不抄格式和评论变化。

实现：attach的Promise.all增加zeromq context导入，在createMainChannel前设context.blocky=false；作用于新socket，显式进程退出/退订/complete/native drain逻辑不动。全局环境和已有活通道不改。逐socket改私有依赖内部会增加耦合，覆盖close丢弃逻辑会破坏既有关停顺序，因此不用。

验收：真实attach超时关闭后，在晚到复用端口Router检查旧HMAC kernel_info帧（故障前须可见，修后须无），验证进程close路径实际调用/新socket linger0/已有socket原值保持，child正常exit且无native signal。此协议模拟只假内核进程句柄，真实enchannel和ZMQ；另用私有环境及明确解释器起真实Python/R验证执行和退出。多Node进程同时起用户指定/usr/local/bin/R，保留每个PID/输出/退出码，不能把单进程启动队列当跨进程安全。

所有连接信息/内核runtime/cache/config/报告只在owned临时根，finally清理，R --vanilla避免用户profile。分阶段串行跑native套件和Electron（并发R探针内部按用例显式并发），不与其他真实内核测试重叠。独立审查及main复验后关闭本片；Windows/Linux实际平台未跑和慢机限制如实保留，其余全差异池及goal继续。
