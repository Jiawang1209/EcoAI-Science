# F14b 外部CLI轮次与进程生命周期

起点EcoAI `e8357257`，分支`codex/cli-lifecycle`；参考固定DAWN `f8f0caab` 中CLI恢复修复。延续已批准逐项追平流程，按brainstorming/writing-plans形成此切片，在当前会话executing-plans，不推送或发布。

## 行为

连续写入只在前轮完成后调用driver；waitForIdle覆盖全部已准入轮次。停止和中断先撤销未启动调用，再等待当前轮及实际资源排空。Codex中断后新的显式输入可继续；Claude中断如实结束其长驻会话，模型切换等待旧进程及管道清理，保留resume语义。

POSIX CLI根使用独立进程组，复用本仓`killOwnedProcessTree`，不改变更强的共享树清理实现。根已退出但继承输出管道仍开时只定位保留的负PGID；根PID不可重新用作正PID杀进程。停止等待close有界；超时/失败必须出声，重复停止不能把仍未清理的资源说成成功。Windows保留现有受控进程树路径，实际平台边界单独记录。

Claude保留长驻stream-json协议，Codex保留每轮新进程/thread_id。stdout、stderr、error、close回调只接纳对应child；换模型或停止后的迟到事件不覆盖新进程/新轮次。CliRuntime按会话代次撤销已排队调用，并在停止/中断排空期间拒绝新输入和换模型。模型结果及thread_id回写核对精确Live身份和stopped状态；不能用队列epoch否定仍有效的空闲Codex模型选择。Claude用独立changingModel等待完整排空及模型提交，失败不提交，新输入等待整个切换，连续模型选择串行。

## 实现选择

采用小的owned-process tracker与两个driver各自的资源收尾，CliRuntime负责调用队列/撤销。把两个driver改成同一种进程模型会扩大协议改动；只在UI阻止连发无法覆盖API、主进程或已经排队的调用。选择复用现有协议及本仓树清理，保留错误/退出/idle事件的真实意义。

修改范围限定`src/runtime/cli/{process,claude,codex,runtime}.ts`及相关测试/隔离桌面夹具；如果失败语义需要额外小补丁，先记录反例再修改。不更改Native、调度、科研授权、品牌、安装身份、协议、SQLite或依赖。

## 验收

干净CLI基线6文件80项通过。先以真实Node假CLI复现两种driver连续发送、停止/中断撤销、继承管道、根先退出、独立进程组和Claude换模型；所有红灯等待均有期限，finally只清理该夹具已记录PID并删除临时根，避免旧实现挂起导致遗留进程。

加入`cleanup-failure.test.ts`覆盖清理失败/重复停止、迟到模型/thread_id、结束后的准入、模型失败后重试及真实OS模型切换并发，确保失败不被下一次调用变成假成功。罕见失败注入与真实OS进程证据分开记录。实际Electron使用私有假CLI脚本和隔离配置，验证原IPC/会话管理/转录/停止及真实PID排空，不登录真实账号。新增错误沿用已有原文诊断通道；未改全局错误传输，也未加入无调用的孤立翻译键。

运行完整非内核Node、相邻生命周期和类型/构建，实际CLI桌面与原CLI交互回归。UI/CSS、Native流式性能及内核实现没有修改时，沿其明确边界记录已有验收，不重复无关套件。独立只读审查后分次提交、no-ff合本地main并定向复验；保留分支与外部证据，仅移除已合并干净worktree。F14其余审计与总goal保持active。

自查：一项CLI生命周期切片；准入、调用、停止、模型和证据边界明确，无待定项或正式数据测试。
