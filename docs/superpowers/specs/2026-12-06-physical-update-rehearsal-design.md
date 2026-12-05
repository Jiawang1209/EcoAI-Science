# 两真实包物理更新演练

F14ck按既定逐功能分支推进公开rehearse:real-update。新增--isolated OLD_ZIP NEW_ZIP EVIDENCE，在读取.env之前分流；旧默认两包命令继续要求真实DeepSeek key和完整OK答复，不以本地夹具替代其真实API标准。

测试用0.0.90/0.0.91必须从两个私有源码导出分别修改版本、完整npm build、electron-builder zip并验证签名；不能将同一包改plist/package.json冒充两个构建。只在自有临时Applications目录解包旧版；输入zip只读校验SHA。新版由共享fake-release-feed吐实际zip，UI点下载及安装，生产更新服务完成版本检查、备份、rename替换和app.relaunch。

使用直接spawn的真实Electron与本机Node inspector/CDP观察器，观察自动拉起的不同PID、同一自有路径/profile与实际新版运行时。退出前释放Node调试连接；不让观察器阻止app.exit，不把人工再次launch当自动重启。只对已验证属于本次bundle/profile的进程关闭或救援，禁止pkill模式匹配；救援不算成功。未签名权限隔离沿用mock-keychain，本机模型沿用共享mock及只接受本次合成key的代理，模型配置不含key覆盖，HOME保持。

正向必须同时证明：真实下载zip SHA等于输入；旧app inode转到.old-旧版本，当前inode改变；旧/新包内容版本、签名、UI实际版本和新运行PID一致；生产handoff被写出并消费；凭据仍加密且新对话使用相同key；引导binding的物理安装ID更新而onboardingId保持，已有任务/config保留。最终记录完整代理/模型请求计数和原始分类，避免恢复后中途快照混称总数。

负向使用实际旧zip作为响应、却声明新版，验证生产版本拒绝发生于备份之前，旧包/原进程仍在且UI有明确失败，不将无关入口错误当成功。所有路径保留原错与清理错、移除拥有的应用/服务/测试包及私有根、保存外部截图/回执。原真实key模式、系统钥匙串ACL/跨平台/正式发布不因本机演练宣称通过；整体追平goal保持原范围。
