# F14aj 继承会话的实际服务凭据

基线main 21892392，固定DAWN f8f0caab，关联8ffba22a。公开createTask(contextFromSessionId)与App待发条新增会话/到坞里问沿用同一native agent的转录；历史最后显式服务/模型可能已不同于agent默认定义。

创建时先解析最终route，并用相同route.provider做凭据检查和spec.native。实际服务有凭据时允许继承，即使默认服务凭据已删除；实际服务无凭据时在启动运行时前拒绝并将新记录退出、点名实际服务，即使默认服务仍有凭据。无可读历史时保留默认route；普通resume、同agent/本地远端校验、输入/源转录与既有关闭/迁移保护保持。

采用固定参考的单次route解析，避免凭据检查与实际启动各读一遍或把默认服务当继承服务；不扩大凭据来源、不修改密钥存储/模型缓存/协议。先管理器SDK转录反例及实际Electron→公开继承入口→Native/Pi→localhost HTTP红例，再最小修复。真实验收区分管理器门与实际请求；保留源文件及输入，所有数据私有。多次提交、独立复核和本地main复验后关闭；不推送发布/替换App，整体goal仍active。
