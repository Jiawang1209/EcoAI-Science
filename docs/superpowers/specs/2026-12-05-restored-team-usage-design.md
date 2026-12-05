# 旧团队恢复的历史用量覆盖

目标：固定参考f8f0caab的Native恢复链中，已经执行过但无宿主epoch账本的成员，公开累计用量必须说明旧历史未覆盖。

采用已有store.markUsageHistoryLegacy：仅当前团队恢复的idle成员、turns>0且child.epoch===0时调用。保留coverageVersion2、cacheWrite、现有数值与后续epoch累计。普通新成员和已有epoch账本不改变。复用已有公开RunOverview/UI投影，不新增协议或追溯计费。

替代方案：在register中统一标记会污染全新成员；从转录重算会虚构覆盖及增加读取范围。两者均不采用。

验收：实际Native/Pi装配旧team.json/current（team与bot两种）、公开live/disk投影、实际停止重开、后续真实Node NDJSON Team执行；新成员和已有epoch阳性控制。真实Electron公开subscribe/getRunOverview及重开，零额外模型请求、源team/输入保持。历史标记不修改budget，预算是独立账本，本项不宣称恢复旧token计费。测试仅私有临时根/本地推理，不使用正式配置凭据。每步提交后本地合main，不推送发布。
