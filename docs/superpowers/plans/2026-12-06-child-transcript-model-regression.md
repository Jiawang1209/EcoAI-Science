# F14cx：子任务转录模型身份回归断言

沿用执行计划、红绿验证、只读审查和本地 main 合并流程。此为既有 F14cp 模型身份功能的漏迁测试契约，产品实现不变。

完整 Node 首轮在4d788982得到5830通过/1失败/22条件跳过；失败是run-dir测试的旧toEqual期望漏了fixture中已有、当前读取器正确保留的provider/model。DAWN最新0d23d417同一断言已经包含这两个字段；不得为旧测试删除产品元数据。

- [x] 单独运行tests/subagent/run-dir.test.ts，确认同一模型身份差异红灯；保留原完整失败。
- [x] 仅在assistant text期望补provider="deepseek"、model="m"，精确匹配原fixture与当前DAWN断言；保留toEqual、原用户/工具/时间戳及全部其他检查。
- [x] run-dir、response-identity-history、workbench子转录及UI状态相关检查、类型/凭据扫描通过。产品/协议/依赖/源转录fixture不改；不重复无关App构建或实机流程，真实SessionManager落盘/只读翻译由现有定向例实际执行。
- [x] 独立只读审查后多次提交合本地main，再定向复验；既有完整CI失败不覆盖，后续F14cw完整门另跑。
- [ ] 固定901来源与所有旧接受/边界保持，新包外测试接受单列；恢复audit附着后托管归档，观察路径/Git消失和分支保留才关闭资源。

F14cw完整UI/内核/桌面及两项直接补证仍待验，整体goal active。测试仅用私有配置/临时文件，不使用正式App数据、不推送发布。
