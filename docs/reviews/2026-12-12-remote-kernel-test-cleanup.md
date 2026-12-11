# 假远端掉线验收的资源回收

生产验证基线 `9bda2ece`；独立分支 `codex/remote-kernel-test-cleanup`。本修订只改 E2E 与本文档，生产源码和协议不变。

最终资源扫描发现 PID 12746 的 ipykernel 留在本轮私有 HOME，连接文件、cwd 均属于隔离目录。它来自 remote-kernel.spec 的“掉线后停止普通会话，明确提示远端进程待清理”：该用例刻意断 SSH 后停止会话，并且已经正确验证清理未完成告警。因此不能改产品假装已清理，也不能恢复链路掩盖待清理事实。

计划与修订：完整保留原掉线、胶囊、stopSession 和告警断言；仅在 finally 通过已有测试专用 fakeSshControl 杀掉这台一次性假机器拥有的真实内核。附加附件记录回收数量，失败路径也回收。该开关不在真实服务器模式暴露，不改变产品远端存活语义。

有效失败证据是 `cleanup-process-cwd-scan.json` 中的隔离进程残留；旧 PID 在核对完整命令、连接文件和 cwd 后仅以 SIGTERM 回收，记录在 `intentional-fake-remote-orphan-cleanup.json`。修订后的整个远程内核文件须真实复测，并核对回收附件及最终进程扫描；不以类型检查替代实际验收。

证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/comprehensive-recheck-20261211/`。本地集成不包括 push、发布或正式 App 配置与数据。

实际整文件复测 `final-remote-cleanup-desktop`：9/9 通过、0 跳过/失败/重试；运行时为 9bda2ece 加未提交的本测试修订，patch 与 dirty receipt 保留。独立审查建议 finally 检查 count >= 0，防共享 helper 在 IPC 失败时返回 -1 被当成成功；已补，其他用例不变。提交后还将以 clean HEAD 复测该唯一改动用例并检查附件 count 和进程残留。所有生产 src、scripts、package、tests 树仍与 9bda2ece 相同，不重复无关全量测试。
