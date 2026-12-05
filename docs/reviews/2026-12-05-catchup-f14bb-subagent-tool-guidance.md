# F14bb 模型可见的子任务契约与交接说明

基线main `516961a2`，固定DAWN `f8f0caabc0ba138c389b3b1edf1cc618c55acb42`；分支codex/subagent-tool-guidance。证据 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bb/`。

## 缺口与实际消费者

createSubagentTool生产description缺契约默认只读、宿主按证据/文件验收、chain阻塞说明，handoff只提recentMessages，遗漏来源查询、指定ID和历史引用边界。schema及执行能力此前已经存在，本片只补模型可见说明。Native注册实际tool，经Pi进入真实HTTP function.description；不以源码字符串出现代替实际消费者证据。

只改两段生产文本：添加固定参考contract一句；替换为完整handoff说明并保留本地已有“续问复用原快照”。source-continuity.json断言正是参考说明加这一保留句的精确变换，所有其余运行/构建/资源路径不变，schema/权限/冻结/宿主验收逻辑不改。

## 实际红绿与分支验收

新真实Electron/API用例旧1失败3.85s：11项说明覆盖中10项缺失、快照复用阳性保持；实际contract/handoff schema全字段、1..8限制、subagent_context_sources注册和私有reader名册对照均通过。10项为两段说明的检查条款，不当作10个缺失能力。API原始工具定义与coverage保存在model-registration.json，Electron父进程正常code0退出，私有根清理。

- 6组71相关Node测试3.77s，类型、完整ElectronCLIUI构建、凭据扫描通过。
- 新模型注册用例及evidence-handoff、task-contract五模式共7实际桌面45.16s通过，无skip/flaky；12正常code0父退出/5真正重启。实际HTTP中全部11条说明存在，原schema/名册/source工具保持。
- 真正查询来源后指定父正文ID、路线analysis和已验收产物版本，冻结v2胶囊含准确正文和两项历史引用；真实Pi转录包含胶囊SHA/品牌，接收工具只有read，已被用户改写的产物内容保持。历史版本未再次核验、路线记录非批准的状态保持，不把引用等同当前科学验收。
- 契约五模式分别验证真实写文件、实际bash执行及文件、只读阻断、缺输入阻断、独立review真实读取/receipt；每例重启后序列化结果一致。此组未独立量化重启请求总数，不声称0全部推理。

source/tool、Native与运行产物的运行前指纹和运行后逐个一致，branch-source-build-continuity.json记录。新增指导对外部模型的遵从效果未验证，localhost仅验证实际传输及已有执行链。

独立只读审查无Critical/Important/Minor待改项，核对精确差异、实际API/执行证据、指纹和不同PID的真正重启；未亲跑测试、构建或检查截图。main复验待补，不用正式App配置/凭据/数据、不推送发布，完整矩阵与goal active。

## 本地main复验

4次分步提交d3f66977/8182f696/1ec90ea5/fbf97074，以27a28d42合main，合并树7fdd3409与分支一致。main71相关测试2.91s、类型/完整重建/凭据扫描、相同7实际Electron桌面34.37s通过，无skip/flaky；12正常code0父退出/5真正重启。真实API全部11条说明、schema/来源工具/私有reader名册保持；真实来源选择、历史v2胶囊/指纹/只读Pi/用户改写产物保持；五契约实际工具/文件/receipt和重启序列化结果一致，私有根全清。未量化该组重启请求总数，不声称0推理。

运行前tool/Native源和UI入口与分支相同；原始主/子bundle仅共享依赖相对前缀956/379处差异，精确归一后字节一致，main-build-comparison.json保留各自原始SHA；main运行后再匹配运行前指纹。独立复核无问题，本片关闭，继续剩余执行链消费者和完整UI/资源/构建公开入口矩阵，goal active，无推送发布。
