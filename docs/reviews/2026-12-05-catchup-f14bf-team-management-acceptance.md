# F14bf — 通过真实入口验收团队管理

基线 main `f37fac33`。用户已授权独立分支、适当测试、分次提交及合入本地 main；不推送、发布或使用正式 App 数据。

## 已复现及原因

当前运行链桌面验收 14 例中 13 通过、1 失败（83.74s）：`e2e/team.spec.ts` 在 `.team-panel.toBeVisible()` 等待 25s 后失败。截图显示两个成员任务完成，默认协作视图可见。当前及固定参考 `f8f0caab` 都把 LegacyTeamPanel 放入默认关闭的 `<details className="collaboration-legacy">`，用户入口是“团队管理与原始记录”。旧测试未点击这个入口；失败不是任务执行故障或需要延长超时的证据。

外部旧证据保留在 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14z/run-team-pty-cli-current-desktop*`，包含失败截图、trace、13 个正对照及私有根清理回执。

## 方案和验收

1. 测试先确认默认协作面可见、旧管理面折叠，然后真实点击 summary，再检查展开状态和原管理面。
2. 保留原有所有断言：成员/任务依赖、两项完成、结果文字、模型归属、对话 chip、team.json 与成员目录。
3. 运行完整 team spec 及相邻真实桌面/相关 UI 测试、类型/凭据检查；独立审查后合本地 main 并复验。

不调整产品布局、超时或强行改 DOM 的 open/hidden；修改的是过期的测试操作路径。所有运行只使用私有配置/DB/工作区、localhost 模型和实际子进程。完整追平目标继续。


## 分支结果

测试保留默认协作面可见、管理区默认隐藏的断言，经 summary 真实点击展开，再运行原有全部依赖/完成/结果/模型归属/chip/磁盘断言；新增截图已人工查看。完整 team spec 3 例与 restored-team-usage 2 例共 5 例实际 Electron 通过（20.46s），含重开共 9 次正常启动，exit 0/signal null，无 shutdown 超时/失败/回退，私有根清理。4 文件 45 项相关 UI（3.79s）、类型检查、完整构建、secret guard 通过。

当前 e2e 文件 SHA 与实际运行快照一致；源码/产品配置均未变。完整 587 个 UI 构建文件与已验收 main 字节相同，CLI bundle 原始字节相同；Electron bundle 仅共享依赖路径前缀不同（956处），精确替换后字节相同。分支运行器最初存在 Python 三元表达式缺少空格的 SyntaxError，未进入运行或创建 fixture；错误脚本单独保存，修正后才得到上述实际结果，不算业务红。

证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bf/`。首轮14例失败保留在 f14z，未覆盖或删除。独立只读审查 `review_team_management_acceptance` 未发现 Critical/Important/Minor，确认原断言全部保留及真实入口与固定参考一致。分支 `36e45aff` 由 `57f3a7f7a88574aa24321275eba907f5e6fb690a` 合入本地 main。

main 原14例已完整通过（89.73s，无跳过/重试转绿），包含25次正常启动/重开；无 shutdown 超时/失败/回退，私有根删除。类型与凭据扫描通过。实际输入与分支相同，完整587个 UI 文件逐字节相同、CLI原始bundle相同、Electron仅956处共享依赖路径前缀不同且归一化字节相同；产品源码/资源/配置未变，因此 main 使用已验收构建复验，没有新增 main 重建声明。原红与新绿均保留，没有将测试操作修正称为产品逻辑修复；总goal active，无推送发布或正式 App 数据变动。
