# F14am 冻结科研团队的Bot补充入口

基线main cd0a5824，固定DAWN f8f0caab（参考59eccd6e），独立分支codex/frozen-bot-task-message。证据目录：/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14am/。

## 缺口与最小改动

公开messageBotTask已有owner/Bot范围及finished检查，但Native随后直接发消息并用scheduler.改落盘，遗漏scheduler.assertExternalMutation。内部改函数负责归约，不是外部冻结门。已批准分工另有state.发消息底层冻结保护，旧版这项已正确拒绝，不作旧缺陷；科研pipeline缺这道保护，暂停/运行及完成后均可能接收补充指令。

在原发送之前复用一行现有冻结门，错误引导使用专用状态/取消/恢复入口。没有异步间隙，保留原owner/member/finished校验、普通Bot发消息和调度、专用恢复/停止及已批准分工底层保护；协议/UI/文件范围/品牌不变。

## 可判别的红绿与运行

原Bot操作/科研恢复2文件9项2.72s通过。新增Native入口+真实持久化Team/scheduler边界6项：旧科研运行/暂停2失败，批准绑定/普通/finished/foreign-owner4通过（2.22s）；单元没有启动Pi，仅断言拒绝时字节不变/不派发、普通成员邮箱单轮且原任务不重派。初次批准fixture的team ID格式错误及scienceBatch类型错误单列保存，不计产品反例；修正为真实plan_ID和夹具true模式后重跑。

实际Electron/Pi/Python通过真实父工具完成2项Bot科研批次，等路线投影落定及6条outbox已送达后，公开messageBotTask。旧版业务红例1失败/1普通控制通过（13.58s）：冻结请求返回ok并在持久化team新增一条消息；输入/已验收产物及原task未变。完成批次本就不再kick，因此旧版也是0额外推理，不能用0请求代替拒绝证明。另一个普通用例公开派单完成后补充，实际HTTP收到新指令，成员轮次1→2、原task不重派且输入保持。

修复后6文件51相关项4.93s、类型/完整Electron+CLI+UI构建/凭据扫描通过；完整6真实桌面41.87s通过（新增双向、普通Bot协作、科研总览/增量复用及Bot互相协作）。冻结入口拒绝且team/输入/已验收文件SHA不变，普通仍实际HTTP转发1次/成员轮次增长/原task保持；6正常退出及全部fixture/自有外层根清理核对。

独立只读复核无待修问题，确认同步检查在落盘/调度之前、已有验证保持，测试边界及旧真实业务反例有效；未运行测试/构建或修改文件。本地main验收：4次分步提交a5a2036c/f4b86440/bd961670/b8ddf0d0，以cb6986db合main，树68073056与分支相同。main6文件51项4.36s、类型/完整重建/凭据扫描及完整6实际桌面41.02s通过，无跳过/flaky。生产指纹一致，冻结拒绝/0新增消息及所有文件SHA保持，普通真实HTTP补充1次/轮次1→2/原task不重派，6次正常退出及所有私有根清理再次核对。

本片关闭，保留分支和外部证据；完整来源/功能矩阵和总goal仍active，不推送发布/替换正式App，不使用正式配置/凭据/研究数据。
