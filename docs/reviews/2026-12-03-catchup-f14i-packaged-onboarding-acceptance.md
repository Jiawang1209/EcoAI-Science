# F14i 打包版引导验收入口（已合本地main）

起点main1c57501c，codex/packaged-onboarding-acceptance；只改开发验收入口/文档，不改src、依赖、身份或协议。F14f后旧脚本仍要求全局完成标记无效/同版本重装重引导，按钮/首页名也过时。

## 真实红绿

49项相关Node/UI基线通过。当前源码完整build、独立macOS arm64 ad-hoc目录包生成到owned临时根，未安装或发布。旧脚本在真实app.isPackaged应用上失败：完成标记有效且首页已显示，脚本却等欢迎页；原日志/启动证据保留，已清理其明确owned克隆/profile，输入包关键字节不变。

修复后通过UI第三步保存合成key，当前向导不自动关闭，明确完成后同安装重启保留；仅在私有测试克隆根模拟自动换包绑定和同版本人工重装，前者bridge身份接续、后者物理安装身份改变而用户接受状态保持；手动重开不清长期状态，再重启无重复；独立全新profile仍四步欢迎、无模型凭据。每轮6启动/6正常退出，四张截图和receipt保存到外部目录，私有克隆/profile全部finally删除。

## 验收脚本审查与修复

已知输出路径判断与alias问题补三反例，旧2失败1通过；独立审查发现旧成功receipt可能复用及继承devURL/诊断输出破坏隔离，两问题一并修正。扩展5个fakeapp预检旧4失败1通过、修复后5通过，并由独立审查再次5通过：canonical输入/输出、按sep识别父目录，包内/..前缀子目录/别名路径不写；非空证据目录拒绝且不覆盖旧文件；全新目录签名失败前已记录runId/preflight/passed:false。

每次启动明确清DAWN_DEV_SERVER，双诊断别名指私有profile，reload后核对file协议和克隆dist/ui的realpath，packagedPageLoads必须等于launches。所有场景/正常退出/服务清理/源包安装身份、5关键摘要及前后deep strict codesign验证都成功才passed。超时仅强制清理当前owned Electron树且本轮仍失败，未掩盖异常退出。

最终故意注入不可达开发URL和两个外部诊断路径，6实际打包启动、6包内页面核验、6正常退出通过；外部路径完全未创建，输入源包签名/字节/安装身份一致，私有根删除。类型、语法及当前index凭据扫描通过。最终独立复核无未关闭P0/P1/P2。已查看重装保留首页与独立新用户欢迎截图，品牌/四步呈现正确。

## 证据与边界

外部/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14i/保留package/build/baseline、red-packaged/red-startup/red-cleanup、red-output-boundaries/red-preflight/green-preflight、各green实包日志和verified-packaged-evidence四截图/acceptance.json、inherited-environment及源包关键摘要/签名回执。最终回执runId独立，stage completed/passed true，6/6/6、sourceUnchanged/sourceSignatureValid/privateRootRemoved均true。

这是fresh当前源码本机macOS arm64的测试包，模拟的是克隆根替换及真实post-update绑定helper，不等于真实安装器/发布/ACL换二进制/Windows/Linux或正式已安装App验收；模型/发布源和所有凭据/路径均合成隔离，source原包只读。本地main复验后删除该明确owned测试包根，保留日志/截图和分支，原生归档worktree。F14 Native/终端/ACP/Jupyter及所有其余适用差异继续，goal active，不推送发布。

## 本地main验收

F14i最终补记：4次分步提交以007021ea合本地main，树51ba75f4与验收分支一致；main类型/完整重建、49相关项和5预检通过，main驱动再次6实包启动/6包内页面/6正常退出通过，故意注入的外部诊断路径未创建，源包签名/摘要不变。main回执completed/passed true，克隆/profile已清理，独立生成的owned测试包根也已删除，日志/截图/分支保留。下一项Native会话/模型可靠性，全池和goal继续，不安装/推送/发布。
