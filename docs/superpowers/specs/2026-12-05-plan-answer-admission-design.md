# 方案确认事务期间的消息与配置准入

固定参考f8f0caab在Native.setConfigOption和送一轮入口检查方案答中。本仓两处缺失，既有modelSelection/停止/回退/派生任务保护需保留。

采用最小修复：使用现有按session的方案答中集合，在配置副作用及真正送一轮之前拒绝。保持现有错误文案、成功/失败finally释放，不新增锁/队列/协议，不变更方案保存或执行逻辑。setModel已有checkIdle前后检查，不新增重复修复。使用同一门覆盖text及直接传图入口。

替代方案：将整个SessionManager操作排串会改变排队/停止语义；禁用所有会话会误拦其他session。均不采用。

Native验收从真实answerPlan调用自然await窗口立即发消息/改plan、thinking、permission，验证错误、未调用模型、Pi无新用户消息、配置不变；另证其他session与事务完成后照常、实际批准失败后释放。

真实Electron由public API从模型生成方案进入批准。仅对当前用例工作区analysis/plans下首次归档readFile插入可释放等待，继续调用原始fs函数；用于稳定覆盖实际事务await，既不替换方案结果也不手工设置运行时锁。必须finally恢复函数和释放等待。验证两个并发入口拒绝、原始Pi/输入保持，释放后真实批准和普通消息/配置仍可用，真正重开持久化。私有配置/本地推理/临时工作区；本地多提交合main，不推送发布。
