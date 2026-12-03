# F14g 更新取消、失败与原子换包验收（已合本地main）

起点main f889b5f6，分支codex/update-recovery，参考固定DAWN f8f0caab；原生隔离工作树。仅合成资源/私有临时文件，不替换正式App、不推送发布。

## 行为与保留

取消立即撤销当前闸并接受下一次请求，实际下载等待前一次promise及finally清理结束；排队取消不启动过期请求，旧进度/成功/异常仍按闸身份过滤。当前异常文字含取消仍报failed，安装器同步throw也结束downloading。AppImage唯一.ecoai-update同目录暂存复制、chmod后rename提交，copy/chmod/rename失败保持旧文件字节和模式，finally只清理ownedstage。资源名补拒绝冒号以覆盖盘符/ADS，保留原路径/NUL/空名守卫。

保留本仓独占.download临时目录/成功rename、ready状态检查锁、并发检查合并、联网期间读最新偏好，以及真实换包成功才执行已安装/引导保留回调；未全文件照搬参考较弱共享路径或移除回调。包/协议/schema/依赖/品牌/身份不变。

## 逐模块语义分类

- 检查.ts：本仓已有并发请求合并/偏好保留，且ready也锁住版本，较强保留，不迁移只守downloading的参考。
- 服务.ts：迁移实际请求串行收尾与失败判定，保留已有cancel身份保护及ready安装锁。
- 换包.ts：补AppImage暂存提交；mac/NSIS原实现保留。
- 本机安装器.ts：原成功回调用于本仓较强引导身份交接，保留。
- 下载.ts：保留独占目录/归属/取消末尾检查，补冒号；发布源.ts差异为EcoAI品牌/发布URL/UA保留。
- 状态.ts、状态存储.ts、版本.ts、资源.ts、交接.ts、机器id.ts与固定参考字节相同。外部preflight.json及12逐模块diff保留；仅此更新模块范围，不代表F14全池已关闭。

## 证据

基线9文件84项通过；服务初次5FAIL5PASS，补同步异常/原子文件及文件名后12FAIL20PASS；修复后首次绿灯剩2旧AppImage断言/不完整FS夹具失败，按新暂存顺序与所有依赖边界修正，未放宽旧字节保护。真实HTTP回归对旧服务1FAIL，finally恢复新实现后通过；新临时文件4项覆盖copy/chmod/rename失败和真实rename成功，未启动任何候选包。

最终12文件114项Node/UI、类型/完整构建通过，21文件242相邻测试通过（含协议/IPC/server/引导/导航）；2真实Electron更新24.4s通过，实际localhost下载/落盘/大小校验/偏好重启保持，换包和重启动作模拟。独立只读审查5文件42通过，无新增P0/P1/P2。原F14f完整7467回归不冒充本切片新跑结果；本切片无UI/CSS/内核变化，未重跑全量/视觉/性能/内核。

文件系统AppImage探针在macOS私有临时目录执行，不声称Linux桌面安装器、跨文件系统或生产签名验证。HTTP取消探针实际关闭旧流，故意阻挡old finally，确认未启动新请求后放行，再核对新包所有40000字节和唯一落点。所有新增临时根finally清理，下载旧测试新生成的根也改为owned清单收尾，不扫描清理其他目录。

外部证据：/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14g/，含preflight/各模块diff、baseline/red-service/red-all/red-http/green-first/green-update/green-http-ui/adjacent/types/build/desktop日志和失败原证据。下一步main合并树核对与复验；Git凭据/Native/终端/ACP/Jupyter及其余全部差异继续，goal active。

## 本地main验收

F14g最终补记：5次分步提交以bd7ded99合本地main，树a5540b7a与验收分支一致；main类型/完整重建、242相邻测试和2真实更新桌面24.0s通过。保留分支与外部证据，原生归档干净已合工作树；下一项Git凭据保护，F14全池与总goal保持active，不推送发布。
