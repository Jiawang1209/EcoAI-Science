# F14bd 交付副本非阻塞检查

基线main `c9eee4a2`，独立分支 `codex/delivery-copy-nonblocking`。本轮来源审计发现本仓加强的同fd副本校验有一个真实阻塞边界，按独立功能切片修复；其余完整来源矩阵与goal继续active。

整理在模型返回后重新读取交付副本；若副本此时变成无写入者FIFO，原 `openSync(O_RDONLY|O_NOFOLLOW)` 在fstat之前阻塞，整理超时/取消计时器也无法响应。原普通副本对照正常完成，FIFO真实Node子进程到达替换边界后5秒不返回。永久回归旧1红/1正常对照（5.45s）闭合；父进程定向回收自己的child，finally清理私有根，未在Vitest/Electron主进程中故意执行会永久卡住的旧open。

唯一生产变化是在 `src/delivery/service.ts` 的交付副本检查open加入 `O_NONBLOCK ?? 0`。随后现有fstat拒绝非普通文件，现有catch记录不可用并继续partial报告；fd finally关闭、O_NOFOLLOW、大小/mtime/ctime/SHA校验及其他打开调用保持。没有改协议、权限、模型请求、分析执行、原始数据或报告承诺。

## 验证

| 检查 | 实际证据 |
|---|---|
| 实际正常/FIFO子进程回归 | 先1红1正，后2通过；最终扩大fixture try/finally覆盖所有初始化，断言行与worker字节保持，正/FIFO均code0退出。FIFO原位保留、有效结果链接/原脚本和结果SHA保持，失效脚本不变成可运行链接。 |
| 相关Node/UI | 12文件115项通过（4.83s），含全部delivery、新FIFO、真实宿主后端与分析交付UI。此前审计11文件152项是修复前检查点/交付组合，不混作本片修复后结果。 |
| 类型 / 完整构建 / 凭据扫描 | 通过；完整构建保留原有大chunk提示。 |
| 实际Electron原交付组+FIFO | 6不同场景全部通过（23.94s），原独立Python重跑、三类id/category比较失败、缺项partial保持；另同一FIFO场景加强可见警告后单项通过（4.22s），不计第7个不同场景。 |
| 实际FIFO/UI | 主进程在唯一私有副本open前替换成FIFO，观察flags260含NONBLOCK、fstat前FIFO真、未走fixture救援；RPC记录partial、具体不可用原因、输入SHA保持。报告能打开/滚到可见警告/收起，父任务查看两张实际截图。 |
| 退出 / 清理 / 源连续性 | 分支两批共7正常Electron父退出code0，无App重启声明；模型/数据/配置/TMPDIR全为私有夹具，根finally删除，无shutdown失败/超时。源与实际main bundle/UI入口在两批前后SHA一致。 |

Node回归直接用真实FIFO，不注入替代open。桌面观察器只限本次private物理工作区下的精确脚本副本；为防回归挂死夹具，缺NONBLOCK时会在进入旧open前明确抛fixture救援错误，而测试要求observed.nonblocking=true且rescued=false，不能靠救援算通过。同步更新ESM fs导出，finally在有界等待内还原。当前通过路径确实进入原生产open/fstat并拒绝FIFO。

初始独立探针遗漏requestId导致schema夹具错误，已单列后重跑有效业务对照；桌面runner从另一组沿用5例计数，实际6例全通过且根已清，修正为6并核验保存报告，没有重跑已通过组来掩盖失败。外部validator一次Python空白语法错误、源证明首次宽泛匹配了另一open调用均单独记录并修正为精确目标。这些不是业务红例，所有有效失败/通过原始日志保留。永久测试的初始化清理加强未削弱原断言，连续性记录已保存。

证据根 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bd/`：`fifo-initial-probe.json`、`unit-red.log`、`unit-green-final-fixture.log`、`related-green.log`、typecheck/build/security日志、`desktop-green*`、`verification-green*.json`、`source-build-continuity.json`、`tdd-fixture-continuity.json`。此为macOS实际POSIX FIFO/Electron和合成Python/localhost模型工程验收，不证明真实模型科研解释质量，不冒称Windows FIFO/ConPTY实测。未推送、发布或替换正式App。

独立只读复核无Critical/Important/Minor；已完成本地main合并和复验，本片不关闭完整来源/资源/打包公开入口矩阵。


本地main最终补记：5次分步提交以 `aa46d3ea` 合main，合并树 `a22c1e70` 与验收分支 `46589faa` 相同。main12文件115项5.10s、类型/完整重建/凭据扫描及6真实桌面22.98s通过，6正常父退出、不称App重启。实际FIFO/flags260/无fixture救援、partial报告可见不可用原因、原输入SHA/全部私有根清理保持；运行前后源/入口指纹一致。全dist/ui的587文件逐字节同分支；原主/子bundle分别仅956/379处共享node_modules相对前缀差异，精确替换后字节相同，原始SHA差异明确保留。`main-integration.json`与`main-build-comparison.json`保存证明。工作树已由管理工具归档、目录不存在，分支和外部证据保留；不推送发布，完整goal继续active。
