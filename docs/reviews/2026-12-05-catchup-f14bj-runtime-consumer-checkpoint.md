# F14bj — 远端终端、子任务与MCP来源验收

基线本地main de4cf0f1；在独立codex/remaining-source-audit工作树接续完整矩阵，固定参考仍f8f0caab。新增测试和证据，本次没有修改产品实现，不把已存在能力称作新开发功能，也没有伪造业务红灯。

## 五份来源与消费者

完整阅读5来源23hunk，5份完整当前文件均与已接受7bb06cb0逐字节相同。remote-terminal的6hunk是EcoAI文案/命令及ecoai→dawn参数转发兼容，保留原SSH连接、目录/环境和本地呈现器退出逻辑。run-overview schema的1hunk含导入/字段顺序与既有兼容：contract/inputVersions/outputVersions可选、updatedAt明确finite；不能只按排版忽略schema语义。当前投影器仍计算契约与版本事实，冷读/当前epoch/旧团队及UI回归提供相应证据。

task-tools的6hunk保留本地强化：物理路径、raw-data大小写保留、冻结解析设置/参数、异步授权后再次检查路径、受控科研实际调度前再查范围。child的4hunk包含同一TaskSettings经已有re-export、字段/导入排版和finally关闭steering，实际子进程继续采集上下文、用量和证据。MCP客户端6hunk保留跨源拒绝及有界、可跟踪的关闭排空；没有用较弱参考覆盖既有保护。

本地MCP SDK1.32.2的SSE _commonHeaders会将requestInit请求头并入EventSource fetch，所以包装处少一段手工合并不是丢鉴权的证明。新增需认证HTTP/SSE真实回环服务器，各自验证初始化、工具调用及所有收到请求（含SSE GET）的Authorization和自定义头；缺认证的两项负对照确实被服务器拒绝、工具未执行。4项全部通过，结果说明当前能力可用。

`runtime-consumer-classification.json`保存当前/固定来源SHA、全部差异、具体消费者与SDK文件指纹。esbuild对743个src/scripts入口进行bundle:false/write:false解析，零warnings，记录22条实际emit的字面import/re-export边；不覆盖type-only或计算路径，也不证明每个导出/科研评估脚本均执行。child没有普通import入边，通过build-electron的明确入口/输出和真实Electron-as-Node运行单独索引。生成工具最初猜错消费者路径、本地TS7包没有旧编译器API、首次误取无import的input metadata，诊断另存；最终改用实际output imports及验证过的build入口，没有将工具失败称为业务红灯或把空图当完成。

## 分支验证与边界

20文件277项相关测试通过（22.19s，无跳过/名称排除），覆盖SSH/PTy、任务范围/真实Pi工具、实际子进程与资源RPC、MCP三类传输/取消/恢复/重定向/配置/操作/工具包壳、运行总览及UI。类型、完整构建、凭据扫描通过。

14项实际Electron通过（56.72s，零失败/跳过/重试转绿），共17次正常启动/重开，无关闭错误/超时/回退。回环SSH中普通Shell和EcoAI共用一条连接、中文目录/环境真实写出物证、历史原会话继续、退出本地呈现不取消原服务器任务；MCP真实stdio工具执行及文件账本、资源子进程/续问/重开和排队退出清理均有实际结果。已人工查看远端窄窗口及子任务退出前截图。配置、DB、模型/SSH/MCP服务和工作区均为owned夹具，finally清理私有根；推理受控，不代表真实供应商、外部服务器、科学结论或跨平台验收。

证据位于 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bj/`。`branch-fingerprints.json`记录1985项输入、587个UI文件，以及main/CLI/子进程/preload/MCP入口5份构建产物。其余来源及平台/打包/公开入口仍需对应验收，完整目标active，不推送发布或使用正式App数据。
