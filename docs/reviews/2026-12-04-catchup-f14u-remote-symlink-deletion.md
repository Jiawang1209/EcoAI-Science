# F14u 远端条目统计与删除

状态：4次分步提交已以 `74f82e43` 合入本地main并完成复验。合并树 `bc1314670aa277acdb1df510fcfb4a455c328593` 与分支最终提交 `5e6d8730` 一致。基线 `5ab56c19`；保留分支 `codex/remote-symlink-deletion`；参考固定DAWN `f8f0caab`。

## 实际问题和实现

Workbench的远端`pathInfo`和`deletePath`原先使用跟随链接的`stat`，递归删除按目录列表的旧类型决定遍历。目录链接的目标内容会被删除，随后`rmdir(link)`报错；用户看到删除失败，目标文件却已丢失。断链也因`stat`找不到目标而无法作为条目删除。

现在复用既有`RemoteExecutor.lstat`：顶层和递归子项按当前条目类型决定进入目录或`unlink`；去掉尾斜杠、拒绝终止的`.`/`..`及空条目，保留根路径和内部路径文本。普通目录保持递归删除、本地保持废纸篓，远端错误与不可撤销语义不变；新增错误有英文翻译。

目录统计额外核对每个排队目录，目录链接计为一个条目，避免跟随目标/目录循环。无法查询排队条目或读取列表时标记`partial`并保留已知数量，原5000条上限保留；界面原有“至少……还没数完”文案适用。此项比参考的顶层修复完整，但没有声称每个文件属性都是原子快照。

生产改动仅backend及一条英文错误，未替换整个文件、改动生产SFTP协议或引入依赖。

## 红绿与实际验收

证据根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14u/`。

- 原文件浏览/本地删除基线2文件62项通过（`baseline-workbench.log`）。
- 新增22项初轮20失败/2通过；新增不完整统计反例单独先红。覆盖链接/断链、目录标记变化、尾斜杠/点路径、内部路径、普通目录、只读/断连/业务错误、部分计数和5000条上限。
- 自建随机loopback SSH/SFTP，真实`ssh2.Client`、认证、SFTP报文及临时文件：7例先6失败/1通过。目录链接（含尾斜杠）及递归内链接共3例，目标文件从原SHA变成missing；普通目录删除原先就通过。反例见`red-entries-sftp.log`和`red-sftp/`。
- 修正后23单测+7实际SFTP共30项通过（`green-entries.log`，3.06s）；`green-sftp/`记录目标SHA保留、链接消失/选定目录移除、非选定兄弟文件保留。全部7个自有根在finally删除，每例只用一个SSH连接。
- 2worker相关回归85文件985项通过，8项可选fake-SSH真实Python/R内核用例因未设置对应解释器环境跳过；不是本项真实SFTP用例跳过（`related-regression.log`，41.39s）。覆盖Workbench、remote、files及文件UI/i18n。
- 类型检查、完整构建、凭据扫描通过；构建仍有原browser工具direct-eval和UI大chunk提示。独立只读复核对`50f304a9`代码及测试夹具没有待修P0/P1/P2；该复核未运行子进程或接触正式配置。

测试服务端只在显式`allowInternalSymlinks`模式允许自有workspace内部链接，默认仍拒绝所有链接组件；STAT与LSTAT有实际区别，RMDIR仅删除空目录。可选跟随列表属性用于复现“不应信任目录标记”的路径。服务端、认证/host key、数据及删除目标全部自建，不连接正式服务器。

## main复验

`typecheck-main.log`、`build-main.log`、`secret-main.log`通过；`main-acceptance.log`为6文件117项通过（11.23s），覆盖新条目用例、原Workbench/文件浏览/双语错误和原真实SFTP文件传输。`main-sftp/`与`main-summary.json`再次确认7个真实场景、每例一个连接、全部自有根删除，链接目标及兄弟文件SHA保留；普通选定目录正常删除。最终main补记只修改文档。

## 边界及后续

实际在macOS arm64验收；POSIX真实链接测试在Windows条件跳过，未声称Windows或生产主机验收。SFTP的`lstat`与后续操作并非原子操作，仍存在远端并发替换窗口。本项没有更改全局`stat`行为或放宽工具/文件访问权限。

检查点内容哈希/并发编辑保护、交付模块等其他差异池继续逐来源核对；本项不代表整体追平。不推送、发布、替换安装App，正式App/Keychain/远端配置和科研文件未作为测试材料。

下一项只读确认：Bot团队结果回传当前仅从自由文本提取文件引用，未纳入已accepted宿主回执中的deliverables，也未回传宿主回执内容；参考已接入。将新开分支，使用自有任务/假推理和内存Bot收件箱验收，不向真实外部聊天或用户发送消息。
