# F14cv：真实 ZIP 更新演练等待预算

F14cu四来源核对发现实际验收缺口：当前公开真实换包入口等待ready60秒，固定DAWN f8同场景原等待180秒。源项目下载流没有60秒期限，仍在传输时演练会提前失败。这是演练预算回退，本轮不称生产下载性能修复。

## 原失败、诊断与最小修复

原main cec2c8a6的公开`npm run rehearse:real-update -- --isolated ...`在等Restart按钮60秒超时，整条138.79秒exit1，未进入替换；正常关闭和自有根清理，原日志/失败回执保留于f14cu/main-physical-normal。它没有终态下载数据，不能凭按钮超时断言产品下载失败。

另行自有源码导出只给helper加状态观测与参考180秒等待：233MB ZIP持续增长，162297ms首次观察ready，随后真实生产替换/自动重启成功，总269.06秒。这是诊断导出通过，不能冒称原公开60秒入口通过。原生进程观察每50ms同步ps可能影响同进程feed吞吐，仅属未测假设，未改观察器。

独立`codex/real-update-ready-budget`只改两份包外helper三行：共享downloadRehearsalUpdate可接收readyTimeoutMs，默认60000；真实ZIP调用显式180000。仍等待真实ready按钮，默认fake handoff限时保持；无固定sleep、无把downloading计成功、无生产下载/安装/重启逻辑修改。

新增四项假时钟回归：90秒就绪、180秒上限、默认60秒拒绝、提前就绪立即返回。原实现2红/2控制通过，修改后4绿。分支191Node/24文件与11UI、类型/凭据扫描全部通过35.62秒；受测文件2091SHA与随后实现提交ab037aa4完全相同。

## 分支原公开入口实际接受

在ab037aa4运行原公开npm命令，使用当前main独立源码导出分别完整构建的0.0.90/0.0.91自有签名ZIP：

| 场景 | 实际结果 |
|---|---|
| 正向真实换包 | 303.12秒，1人工启动/1生产自动重启，新PID及0.0.91，旧包备份inode/指纹、配置SHA、onboardingId与旧task IDs保留，重启后授权答复；原进程exit0、新进程正常quit0。 |
| 广告新版但传旧ZIP | 252.88秒，实际版本核对在备份前拒绝，原PID/文件不变，无自动重启；handoff暂留至自有根清理。不是rename后回滚验收。 |
| 默认假安装交接兼容 | 37.74秒，3次实际启动/正常关闭，生产交接写入、坏密文恢复/重新加密、交接删除、缺交接不能授权；fake安装不称物理换包。 |

三入口均exit0，6个App实例正常结束，无强救援/残留，自有运行根已清。独立复算见branch-public-verification.json；2091源/测试输入、两包各776运行输入/627dist/ZIP/签名保持。源码及测试之外只更新计划/报告/台账；main631/audit629构建和evaluate-current-api.js的SHA/inode保持，feature无dist。helper不在包内且776运行输入相同，未重复构建同一产品代码。

外部证据根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14cv/`；两包及原失败/诊断保留在兄弟f14cu。macOS arm64合成版本、mock keychain和共享本地授权模型；未用正式App、付费API或系统钥匙串ACL，不称冷OS、其他平台、生产发布或性能优化。

- [x] 原失败保留、诊断分层、两红两控制与最小修复；分支相关检查和三原公开入口实际运行。
- [x] 独立实际证据复核、本地main合并及同组/三公开入口复验；限定登记包外三路径，901固定源/13旧outside/四resolved/两原边界与4pending保持。
- [x] 两自有测试包/运行根清理，恢复audit附着，观察feature托管归档、路径/Git消失和分支保留后关闭资源。

F14cu四来源未提前登记，整体F14与goal保持active，无网络推送/发布。


## main最终接受与限定登记

main实际受测头`7878994ef9585039683e15b210b3a2d7ef61c2ca`：191Node/24文件、11UI、类型及凭据扫描全部通过35.00秒、0失败/跳过。三个原公开命令全部新执行：正向258.96秒、错包267.52秒、handoff38.53秒，均exit0；独立复算原/新PID、自动重启、版本、备份inode、配置/引导/task保留、负向及6正常退出/私有根清理，见main-public-verification.json。源码/测试2091SHA与分支受测文件相同，main-source-continuity.json核对原构建及共享Electron保持。

最终只读复核无阻断后，原canonical字节备份至`f14z/current-consumer-queue-before-f14cv.json`，原子追加outside.f14cv三个路径，发布时SHA`b71d76b8c5d5bc140c95bcc0e39dcd4ef38220ee8affa7e82a5d3c290dc55de8`。全部901行/来源摘要、旧13outside、四resolved及两原边界保持；待补来源仍4→4，本轮没有提前关闭F14cu。

所有运行终态后，两自有测试包/源码导出已按f14cu/packages-ownership.json精确清理并确认路径不存在，见package-cleanup.json。feature托管归档仍待实际观察，资源项继续未勾选；最后文档接续不新增运行声明，runtimeAcceptanceMain保留上述实际受测头。


资源最终关闭：自有两包清理后恢复audit附着，实际观察feature为archived_worktree，原路径和Git worktree条目均不存在、功能分支de9727e3保留，才勾选资源项。main/audit的2091受测输入相同，631/629构建和受保护bundle SHA/inode保持，两树清洁，原失败及诊断证据保留；见resource-closure.json。四次功能分支提交后仅在audit接续本段文档，实际main接受仍是7878994e，未重跑相同代码的重型场景。F14cu四来源当前消费者登记及完整功能/资源矩阵继续，整体goal保持active，无推送发布。
