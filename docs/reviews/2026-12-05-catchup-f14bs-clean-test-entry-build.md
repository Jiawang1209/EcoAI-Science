# F14bs — 干净检出的测试构建入口

接续本地 main 3c500a84及固定 DAWN f8f0caab，独立 codex/clean-test-entry-build 分支。已确认并修复公开测试入口缺少子进程构建的问题；功能文件仅 package.json 和 .github/workflows/ci.yml，没有修改运行时、测试判据、依赖/锁文件或发布策略。

## 根因与修复

新工作树复用本机已安装依赖，整个 dist 不存在。`npm test -- --project node --pool=forks --maxWorkers=2 tests/integration/science-pipeline.test.ts -t 'complete the'` 的 pass/revise/blocked 三项均在显式 missing-child guard 失败，直接 Vitest 对照同样三项失败。两次各另有三项因这个窄范围名称过滤而未选中；不把它们混称全六项红灯。其他集成测试部分会自行构建，不能由此推断全部 CI 每次都失败。

固定参考已有 pretest/build 和 npm test 的顺序。当前缺少 pretest，且 CI 直接 Vitest 会绕过 npm 生命周期。920ba74d恢复 `pretest: npm run build:electron`，CI改用 `npm test --`，保留node/ui与macOS/Linux矩阵、forks两worker、20分钟、pipefail、verbose/hanging-process及tee诊断。两个入口统一在worker之前构建；没有逐用例重复构建或放宽失败条件。

## 分支验收

同一公开命令从整个 dist 不存在启动，三项全部转绿，另三项仍明确未选中。随后将该工作树新生成的 dist 移至外部证据目录，重新从无 dist 启动CI回放：解析实际YAML，替换node矩阵占位，保留shell主体及原诊断参数，仅附加science-pipeline/subagent-child/child-resources三个原有suite和JSON输出。三个文件15项全通过，零失败/跳过；包含全部六项流水线及真实Pi、Electron-as-Node子进程/资源续问。日志证实完整build在Vitest启动前，4个Electron产物已生成。两个临时根已清理。

CI证据解析器初版误用build:electron作为日志标签，测试实际15项全绿但后处理报错。原日志、JSON与原receipt均保留；按实际build-electron标签补证同一次运行，没有修改产品/测试或重跑来掩盖问题。外部失败控制以同pretest和CI管道、故意退出29的构建命令验证：npm与pipefail均返回29，测试未启动。该控制是隔离夹具的生命周期验证，不是人为损坏产品构建。

类型、凭据扫描、完整Electron/CLI/UI构建均退出0。已有direct-eval和UI大chunk提示仍在，不将其描述为无警告构建。全选原e2e/science-pipeline.spec.ts的三项实际Electron用例通过（20.83s，零失败/跳过/重试转绿），4次正常退出，指定关闭超时/错误/回退事件为零。2034输入逐项匹配实现提交920ba74d Git blob，运行前后2034输入、587UI和5产物不变；其中新增的第2034输入是CI YAML。私有根和夹具清理。已查看交付完成的暗色窄窗截图。

模型使用localhost确定性服务、合成CSV和私有技能/记忆；不接触正式App配置/凭据/科研数据，不代表外部模型可用性、独立科学准确性、原生Linux/Windows、实际托管CI矩阵或全新npm ci安装通过。当前分支验收，不提前声称main完成。

## 清单范围与后续

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bs/`。只给package/CI附加本次bootstrap验收及更新SHA；两份文件的其他脚本/配置范围与托管矩阵仍待来源审阅，因此81来源待办保持，不能把修复两个入口冒称完成整个package或全平台CI。独立审查和本地main复验通过后再落地队列，整体goal继续active，无推送或发布。
