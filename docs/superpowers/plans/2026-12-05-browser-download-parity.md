# Browser download parity implementation plan

> 使用 superpowers:executing-plans 顺序执行及 test-driven-development；独立审查后按已有授权本地合并。

**Goal:** 补齐浏览器下载对最终软链、越界父目录副作用和跨平台绝对路径的拒绝，保留真实 Cookie 下载及普通文件覆盖。

**Architecture:** 保留 browser工具定义 与 工作区内写入目标；目录逐级 canonical 验证，文件通过 no-follow/nonblocking FD 检查普通文件后截断写入，finally 关闭。

**Tech stack:** TypeScript、Node fs、Vitest、Playwright 本机浏览器/isolated Electron。

- [x] 新增 tests/tools/browser-download.test.ts：普通文件控制、越界父目录无副作用、现存/悬空软链、Windows/UNC/驱动器相对路径、晚到软链及非普通目标；先运行旧实现保存失败。
- [x] 仅修改 src/tools/browser/tools.ts 的目标解析和下载落盘，保留现有工具族/API及其他操作；回归转绿后提交。
- [x] 新增真实本机浏览器下载场景，使用 localhost Cookie 响应，确认实际下载字节、覆盖及拒绝软链；私有根/服务器/浏览器在 finally 清理。默认单元/CI不依赖安装浏览器；实际验收显式设置 ECOAI_BROWSER_DOWNLOAD_LIVE=1，启用后启动失败必须失败，不能假绿跳过。
- [x] 相关测试、完整构建、类型与凭据检查及现有 browser-plugin/agent-browser 桌面控制；独立审查，修复问题并再验证。
- [x] 合本地 main，运行重点单元/真实浏览器下载及输入/构建连续性比较；记录原始差异、失败及实际边界，归档独立工作树。视觉超时响应体缺口及其余消费者矩阵保留待办，总 goal active。
