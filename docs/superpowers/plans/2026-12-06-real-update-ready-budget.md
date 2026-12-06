# F14cv：真实 ZIP 更新演练等待预算

> 使用executing-plans、TDD和独立只读审查；用户已授权逐项分支开发/本地main合并，不推送发布。基于既有audit计划83f60b9b，新增产品功能不得在audit/main直接实现。

**Goal:** 恢复固定参考对真实ZIP下载ready的180秒等待，同时保留小型假包60秒默认上限。

**Architecture:** downloadRehearsalUpdate增加可选readyTimeoutMs（默认60000），真实换包helper显式传180000；仍等待真实UI ready按钮，不用固定sleep或把downloading当成功。生产下载、进程观察和实际包/凭据策略保持。本轮只修演练入口，慢下载性能成因未证，不称性能修复。

**Tech Stack:** JavaScript、Vitest fake timers、真实Electron/macOS自有两ZIP。

证据：F14cu原公开60秒入口138.79秒exit1且正常退出/输入保持；只读诊断导出记录162297ms首次ready并完成生产自动重启269.06秒，诊断helper不当作原入口通过。main187Node/11UI/type/security基线通过且2090源码与本分支相同。

- [x] tests/scripts/rehearsal-update-download.test.ts：假时钟模拟90000ms才ready，在显式180000预算下应成功；无ready须到180000才拒绝。默认60000拒绝与小包提前ready作为控制。先跑原helper，预期2红/2控制通过，保存完整结果。
- [x] scripts/rehearsal-ui.mjs：签名改为`downloadRehearsalUpdate(page, { readyTimeoutMs = 60_000 } = {})`，最后waitFor用`timeout: readyTimeoutMs`。scripts/rehearse-isolated-real-update.mjs调用传`{ readyTimeoutMs: 180_000 }`。仅恢复参考真实ZIP预算。
- [x] 运行全部相关Node/UI、类型/凭据扫描。现有自有两包776运行输入与分支相同，helper在包外，不重复build；核对包/dist/ZIP/签名、共享Electron和main额外bundle身份。
- [x] 本分支原公开npm real-update正向、错包拒绝和handoff兼容实际运行；保留原始退出/正常关机/自动重启/实际版本/备份inode/输入与根清理证据。
- [x] 独立只读复核，分次提交合本地main，同组测试及上述三公开命令main复验。canonical固定901摘要/旧嵌套接受/两边界和4pending保持，包外变更单独登记，四来源F14cu完整登记继续。
- [x] 全部执行终态后清理自有两包，恢复audit托管附着，再归档feature；观察路径/Git条目消失且分支保留后关闭资源项。goal保持active，无网络推送发布。

最终实证：main7878994e已通过191Node/11UI及三个原公开入口；managed归档/path/Git条目消失和de9727e3分支保留、两包与运行根清理均先于资源勾选观察。最后仅文档接续，F14cu四来源仍4pending、整体goal active。
