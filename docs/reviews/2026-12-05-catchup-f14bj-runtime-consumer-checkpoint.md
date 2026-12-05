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

证据位于 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bj/`。最初清单现另存为`quoted-path-branch-fingerprints.json`，记录1985项输入、587个UI文件及5份构建产物；中文路径补全后的当前`branch-fingerprints.json`记录2033项输入，修正与身份校验见下文。其余来源及平台/打包/公开入口仍需对应验收，完整目标active，不推送发布或使用正式App数据。

## main 与完整路径清单复核

独立只读审查核对5来源固定Git对象、23hunk、SDK与消费者/测试/退出证据，未发现阻止合并的问题。`8ddd6ab0` 经 `ec283e3bd69a795eb983b451a39fe0bd4000249f` 合入本地main。main完整构建、类型与凭据扫描通过，20文件277项再次通过（20.89s，无跳过）；原14项实际桌面完整复验通过（54.06s，无跳过/重试转绿），17次正常启动/重开、无关闭失败/超时/回退，所有owned根清理。分支/main是重叠验收，不相加当作不同用例数量。

收尾发现批量指纹脚本使用Git默认quote-path输出，再按行当真实路径读取，漏纳48个中文路径（包括MCP客户端），原1985项是一个真实但不完整的子集；此前该MCP文件在来源分类/桌面cleanup中有单独SHA。已原样保留quoted-path-*旧清单/比较，并修正为git ls-files -z、NUL分隔及UTF-8原始路径。修正后完整2033项输入逐字节相同；全部2033项还分别与实际分支运行头237892be、main运行头ec283e的Git blob核对相同，记录在unquoted-input-manifest-proof.json，不把事后补采样冒称运行前全量指纹。产品和测试没有因这次清单修正而变动。

587个UI文件逐字节相同；CLI/preload/MCP服务入口3产物原字节相同，Electron主进程和子进程仅956/379处已观测共享依赖路径前缀不同，精确替换后整个字节相同。原1985项运行前后指纹无变化，额外48项的实际运行提交身份由上述Git blob证明；最终main/branch清单与5产物比较另存，不覆盖原证据。

仅5来源的消费者状态在此检查点更新，901来源所有当前/固定SHA均核对、产品来源无变更；队列为131当前消费者记录、68仅差异阅读、117待补索引、585字节相同，185仍未闭合。字面图不替代所有导出/评估脚本运行，源码消费者索引也不代表平台/包/所有公开入口验收。审计工作树继续保留接续main，不归档仍用于完整目标的工作树；总goal active，无推送发布或正式App数据变动。
