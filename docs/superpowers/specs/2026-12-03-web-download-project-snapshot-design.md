# F14q 网页下载项目归属冻结设计

main6e34be5b；固定参考DAWN f8f0caab。用户授权独立分支/分步提交/实际验收后本地main合并，不推送发布。

缺口：web-preview的will-download捕获来源URL，但done回调读可变上次项目；下载未完切换页面项目，会把A数据入口记成B，或把无项目下载硬挂到后来的项目。参考在will-download内快照项目ID。

方案：在已捕获来源旁保存const 下载项目=上次项目，done只读快照。生产两行，不改现有URL/保存路径/字节/成功失败/冲突改名、沙箱、会话账本选取和无项目不记契约。不捕获整个项目对象，也不在done时按URL反推项目。

验收：真实Electron和localhost延迟HTTP下载，在已观察will-download后切换项目，再完成下载；核对真实私有DB runs.project_id和文件内容。覆盖A→B成功、A→无项目成功、无项目→B成功（不得记账）、A→B取消失败（仍归A），并保留原预览URL门/下载/沙箱场景回归。case通过实际同一web IPC控制及真实WebContentsView/DownloadItem，不靠假emit。Server/活动response/socket finally收尾，fixture私有App数据/凭据，无正式App或外网请求。

独立审查/类型重建/相邻测试/桌面、本地main复验后关闭本片。跨Windows/Linux下载句柄未实跑，ACP/Jupyter和全差异池保持开放，goal active。
