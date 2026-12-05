# F14ax 前台子任务宿主回执

基线main b564adb2，参考DAWN f8f0caabc0ba138c389b3b1edf1cc618c55acb42。

前台subagent工具会经过宿主文件/契约验收并持久化receipt，但render仅给模型成功输出或失败原因。后台start_subagent的异步回传已由F14an补齐，不能替代这一独立消费者。目标是让前台主模型与持久化Pi工具结果收到同一完整宿主决定，并明确格式/文件检查不等于科学验收。

按参考在render每个结果的成功/失败分支之前处理r.receipt，输出固定提示与JSON.stringify(r.receipt)。保持无契约输出、截断提示、并发各项、chain停止规则。可选在原始模型文本后附回执会保留冲突的自报结果；只补UI卡不能解决主模型消费者；因此采用参考独占回执分支。此次不并入工具描述扩展、历史用量标记、迟到消息门或观测格式守卫，各缺口另行验证开发。

测试真实工具调用与私有Node子进程覆盖accepted/blocked/invalid、普通无契约、parallel和chain；真实隔离Electron/Native/Pi覆盖写入成功、只读阻断、缺输入预检，检查HTTP父请求实际tool文本、持久化Pi toolResult、宿主账本receipt逐字段一致，真正重启不重跑任务/不改输入和产物。分步提交、独立复核、本地main合并复验；不推送发布，不接触正式配置/数据。
