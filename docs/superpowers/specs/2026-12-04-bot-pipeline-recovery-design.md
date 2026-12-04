# F14x Bot科研流水线重启恢复

基线main `748eb989`，固定参考DAWN `f8f0caab`。参考`recoverBotTeam`跳过流水线的pending任务；本仓缺此行，导致尚未开始的阶段被记成未知副作用失败，显式恢复时无端需要acknowledgeInterrupted，并新增重试任务。

仅恢复这条语义：有pipeline且任务pending时保留原任务；pipeline本身仍由现有恢复逻辑暂停，必须显式继续，不自动调度。claimed/in_progress仍失败、清除旧attempt，核对后显式确认才可新增尝试；已验收阶段/回执、原Bot普通排队任务的中断规则、旧成员兼容、路线/文件版本/CAS守卫和调度预算不变。

以私有目录真实团队JSON持久化、重新读取、恢复和新调度器验证check/analyze/review各阶段；经公开resume工具显式继续时只执行原pending任务一次，不重跑已验收阶段。增加claimed/in_progress反例保留未知副作用保护。确定性memberRunner记录真实调度调用并返回受控失败以停止下游，不调用模型、外部服务或正式数据；它不证明Native/Pi模型执行或科研验收能力。

先保存旧实现反例，再加最小一行、相关回归、类型/构建/凭据扫描及独立只读复核。独立分步提交后按已授权流程本地main合并复验，不推送发布。
