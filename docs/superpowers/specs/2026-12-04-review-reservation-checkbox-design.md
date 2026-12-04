# F14ai 审阅预留复选框

基线main bccd8000，固定参考DAWN f8f0caab，关联6906b622。预算面板已有真实审阅预留checkbox及保存逻辑，但通用.run-budget input width:100%也作用于checkbox，缺参考的紧凑尺寸和label并排规则。

采用仅作用于预算checkbox及其label的两条参考规则，不改普通数字输入、预算协议/并发版本/审阅准入和产品设置checkbox。标准紧凑checkbox应在窄/宽预算面板与中英文长标签旁可见、可点击、可键盘切换，保存后后台limits一致且真正重开后保持；没有执行请求时不产生模型或子任务。保留原文件与私有根清理。

先真实Electron旧版反例再移植CSS；不以CSS字符串测试或人工注入状态代替实际几何和保存/恢复。多次提交、独立复核及本地main复验后关闭；正式App/Keychain/科研数据不作材料，无推送发布，整体矩阵/goal仍active。
