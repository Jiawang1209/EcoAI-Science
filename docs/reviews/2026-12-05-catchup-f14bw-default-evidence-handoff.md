# F14bw 默认演示证据交接

固定参考 f8f0caabc0ba138c389b3b1edf1cc618c55acb42 的 scripts/mock-evidence-handoff.mjs 曾缺席。当前默认假模型没有这条演示，已有 e2e/evidence-handoff.spec.ts 用工具注入验收真实交接，不能替代默认入口。

新增独立脚本接入 dev:mock/Electron 共用服务器。仅最新用户轮含“演示证据交接”且可用两个根工具时先查真实目录；成功响应中优先选择“早期约束”，否则首个有效正文，并按可用目录附路线首步。错误/无效目录不委派；同轮不重复委派。显式场景独占及 toolCall 优先级、其他更强 EcoAI 演示分支保留。

参考中的 scout 非当前内置角色，改用内置 data-auditor，不靠测试创建替身。它保留 read/bash/glob/grep 原范围；“只读”是本任务要求，不能宣称只读沙箱。普通交接不与科研契约混用，也不新增能力。

开发演示：在默认 `npm run dev:mock` 会话先发送“早期约束：保留原始样本；方法为只读核对，单位 synthetic。”，等回复后发送“演示证据交接”，在团队运行总览查看 data-auditor 的交接正文。显式科研场景仍独占选择。此流程使用确定性假模型，不能证明真实模型会选择相同证据或正确推理。

## 分支验证

基线场景/子 Agent 两文件11项通过。新增默认 HTTP 集成14项先出现5失败/9通过，失败均为缺失预期目录或委派调用；红日志为外部 f14bw/evidence-demo-red.log。实现后共四文件30项通过；类型检查、凭据扫描、完整构建退出0。构建仍有既有大块提示。

真实 Electron 两项通过：新默认入口不注入 toolCall、不创建本地 scout/receiver；冻结精确早期消息、真实来源 ID、v2 胶囊 SHA 和原角色范围，Pi 子进程完成、合成 README 不变，并实际查看团队交接 UI 截图。原路线/历史回执强用例通过，其 receiver 仍严格 read 范围。两进程均 exitCode0/signalnull，无关闭失败；10.7秒。新流程子模型只给固定回复，不算科学结果验收通过；截图也明确显示0项验收通过。

外部证据根 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bw/`：branch-checks.json、branch-unit.json、branch-desktop/ 内 actual.json、PNG、退出日志。运行前后四份源/测试 SHA 不变，临时环境根在 finally 清理。页面 reload 取消导致的 -3 日志及 NO_COLOR 提示保留，无测试失败。未运行独立 dev:mock 启动命令；实际运行的是同一默认共享服务器的真实 Electron 夹具。未使用正式 App 数据、Keychain 或外部模型。

预算演示仍为单独待补功能，其余参考独有脚本本次只读，不据此关闭来源行。大服务器源行只接受本次小分支的部分回执，不能宣称整个脚本审计完成。合本地main后需复验再接续来源队列。

## 本地 main 复验

实现提交47c36399、报告e614c767，经独立只读审查无问题后合入 a79815350cf3ffc756e81862b0ab103b68c94cb6。完整构建退出0；主线四文件30项零失败/跳过，typecheck/security退出0，默认及原历史交接两项Electron再次通过（9.8秒），两进程exit0/signalnull。主线四源/测试SHA与分支实际验收完全一致，前后未变；两个阶段私有根均清理，既有 dist/electron/evaluate-current-api.js 的SHA保持。

候选清单固定901行，仅helper/server两行SHA改变，其余899行完整保持。新增helper从reference-only变为changed并接受小脚本消费者索引；大server保持pending并追加本分支部分回执。候选计数586字节相同、253当前消费者索引、1参考缺席已审、61待审；raw586/270/35/10。已有所有其他验收字段保留，未把测试/文档新增数量混入既定901来源口径。canonical须备份后原子替换，最后提交仅文档/状态元数据，不扩大实际验收头a7981535的范围。

收尾复核：独立审查核对main实际记录与候选无阻断，62条旧canonical将原字节备份后接续61条。功能worktree已确认archived_worktree、目录不存在且不在Git工作树列表，分支e614c767保留；审计树恢复活动。后续仅更新canonical的文档头元数据，实际验收头仍a7981535。整体goal active，未推送/发布。
