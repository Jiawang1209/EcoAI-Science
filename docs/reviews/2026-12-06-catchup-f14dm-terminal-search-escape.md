# F14dm：搜索框拥有一次Escape

独立`codex/terminal-search-escape`，基线main6774c312。F14dl实际816b完整1104通过/1失败/1原有取舍跳过保持；本项针对964，不能拼成新完整通过。原用例单跑通过不是修复，故保留原中文查询、一次Escape及全部原断言，先加被动键盘/组词/焦点记录。

诊断先暴露观察器比原fill提前读取未挂载DOM的问题，失败记录保持；补原搜索框可见等待后原三案通过。随后原三案顺序重复8次，5e5beebd实际23通过/1失败；补工具栏数量、同一bar和节点连接观察后6cd4d765实际21通过/3失败。三次失败均真实可信Escape27、isComposing=false：捕获时1个选区工具栏，之后工具栏消失，同一搜索框仍在，事件未到搜索栏冒泡处理。另五次没有工具栏抢键且搜索handler收到事件。排除的是本次实测IME229分支，不声称旧完整失败trace中存在未记录的键码。

组件闭环9cf2d17b稳定复现同一所有权错误：真实SelectionActions与TerminalFindBar同时存在时一次Escape未关闭搜索框，13项中12通过/1失败；PTY textarea选区Escape仍被消费、不漏给Shell的控制项已通过。根因是选区工具栏document捕获监听抢走了当前搜索框的Escape；具体选区状态偶发延迟存活的完整时序未扩大解释。

最小产品修复16b9fa93仅在SelectionActions捕获监听中对target.closest('.terminal-find')让开，把Escape交给原搜索处理器。未泛化所有editable，不改TerminalFind/IME、自动搜索选区语义或PTY非搜索选区消费，不通过重复Escape、睡眠、英文查询或改点关闭替代原覆盖。

同头实际通过：

- 四文件13项UI回归全部通过，原6项IME判据及搜索作用域保持；类型/凭据/完整隔离构建8.90秒。
- 原三案顺序重复8次共24次桌面通过，0失败/跳过/重试、24正常退出、89.40秒。8次Normal第一Escape均到达搜索栏，其中3次按键时真实存在选区工具栏，原故障状态得到正样本验证；原hidden及全部后续断言通过，不以某个下一帧的新bar状态代替原断言。
- 原search3、selection4、context3共10项真实桌面47.74秒通过，0失败/跳过/重试、10正常退出。原control.revision不变、引用来源搜索关闭、草稿、侧聊、同owner及看似Shell命令选区不执行等断言保留，selection/context源未改。
- fresh全UI272文件2588项130.82秒通过，0失败/跳过。新增两项组件回归，未改门限、超时或快照。独立只读审查核raw、34退出和实际根清理，无阻塞，允许本地合main。

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14dm/`。各门输入冻结到真实终态；main原631及额外保护SHA/inode保持、私有根移除。正式App配置/凭据/数据不作材料，HOME不覆盖，不构建main、不替换安装App、不推送发布。未新增实机IME、其他OS、外部供应商或科学质量结论。

- [x] 原失败保持、被动真实事件与组件红绿闭环、原单次Escape覆盖保持。
- [x] 13组件、24原顺序桌面、10相关桌面、fresh全UI、构建及独立审查。
- [ ] 合本地main后同头audit实际复验，按精确四路径登记池外新版本，旧f14cq历史保持。
- [ ] 恢复audit附着并托管归档实际观察后关闭资源；新的完整普通门继续。
