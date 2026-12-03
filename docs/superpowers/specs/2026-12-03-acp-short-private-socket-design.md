# F14r ACP 长路径 socket 与幂等关闭

基线main ac792cff，固定参考DAWN f8f0caab；用户已授权逐项独立codex分支、分步提交、实际验收后本地main合并，不推送发布。上轮有四项实际合并/复验，属于progress；本轮只完成此片后再推进Jupyter与全差异池。

旧网关直接用runtimeDir/TMPDIR。实际macOS Node探针：78字符/126 UTF8字节的两个路径都返回EADDRINUSE，目录私有且没有同名socket；不能把这种长度问题当真正端口占用。基线6项真实MCP通过，不能证明长路径可用。

选用参考方案：完整socket地址UTF8字节>103时仅POSIX创建/tmp/dawn-gw-独占0700短目录，普通路径/Windows命名管道保持；103为本机macOS可用边界并保守覆盖Linux。监听成功chmod socket0600。关闭加一次性标记，server.close回调等活跃连接排空后rmdir自己的空目录；错误时尝试同样清理，不递归删除意外文件。令牌认证、dawn兼容身份、每会话工具和执行账本不改。

不改全局TMPDIR、不截断路径、不删共享/tmp，也不把关掉改成杀客户端。增加路径工具模块会扩大很小的改动，保持gateway局部变量即可。现有请求目录是调用方资产，不能随关闭删目录。

验证：字节与字符不等的中文路径、长ASCII/默认TMPDIR、多网关真实MCP工具调用不串线、精确103边界不回退、mode、双close只一次、活跃客户端关闭后目录延迟收尾、模拟listen错误和意外文件保留。每个真实socket/MCP子进程与owned临时根finally清理，测试不会指到正式App数据。实际Electron ACP/队列退出邻接回归及独立审查、main重复验收；Windows/Linux原生句柄未实跑边界明确保留。总goal继续。
