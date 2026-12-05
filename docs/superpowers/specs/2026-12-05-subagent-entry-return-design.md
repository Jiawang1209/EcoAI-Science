# F14av 普通子agent入口清理旧协作返回状态

协作台专用查看过程记录owner/target/selection/tab/expanded，返回应恢复原协作视图；从主对话chip重新进入属于新的普通入口，不应沿用上次协作返回。当前普通打开子agent回调缺clearCollaborationReturn，pinned DAWN f8f0caab已有。仅在该普通入口路由前清理，兼顾普通及team: chip；不改协作台专用onView路径。

验收实际App/createClient主区chip清掉相同target旧来源、team:入口清理、协作台专用来源与返回保留。真实Electron/Native/Pi生成只读子任务，通过真正协作台进入/返回作为阳性对照，再关闭面板后点同一主区chip，回退应回清单而非旧协作台；真实重启确认过程可读、0查看额外推理和输入保持。保存旧失败截图、源码/运行/重启/清理证据。独立审查、多次提交、本地main合并复验，不推送发布，不使用正式配置/凭据/数据。
