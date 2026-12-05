# F14ar 手动重开向导加载服务商目录

已配置凭据、曾完成或跳过引导的用户冷启动后，手动重开配置向导，旧 App 不调用 listKnownProviders，服务商与模型候选为空。目录 effect 的条件及依赖由凭据数量改为当前向导显示状态，与 pinned DAWN f8f0caab 对齐；设置页面入口保持。

## 失败证据与修复验收

- 旧 App 新增两项回归均失败：手动打开后目录请求数0；其余10项通过。真实隔离 Electron 34.74s失败：公共目录41个服务商，向导下拉框[]。真实重启后已配置 deepseek，旧 UI 仍空，非空凭据的冷启动路径得到复现。
- 修复后4个相关 UI 文件65项7.07s通过，覆盖首次引导、已有凭据、坏密钥、完成/跳过、再次打开、真实 App 设置及默认 client 稳定性。类型、完整 Electron/CLI/UI 构建、凭据扫描通过，既有构建提示保留。
- 完整16项真实桌面63.50s通过，无skip/flaky；25个正常 Electron 退出、9次真正重开，私有fixture及外层TMP清理核对。
- 新桌面用例真实两次重开、手动两次打开；UI41个服务商与公共目录逐项相同，deepseek模型建议3项一致；密钥输入保持空，私有credentials.json/providers.yaml SHA、完成/跳过标记保持，0推理请求。旧/新实机截图已人工查看。
- 初次绿色验证保留单独证据：模型候选需等待provider选择effect，跳过按钮既有行为会记完成；修正这两条测试假设。preload原始响应补协议ResponseOf类型。完整桌面首次15通过1失败，仅末尾凭据核验尚未结束；依独立review改为与首次重开一致的poll，保留全部目录/标记/SHA断言。生产修复未因这些测试修正变化。
- 独立只读审查无生产待改项；唯一测试时序意见修复后复核确认无剩余问题。目录来自实际宿主/SDK与私有配置，本项未验证外部商业服务可用性或跨平台。

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ar/`，含旧红例、分列初次验证、最终16项收据、SHA/退出/清理、source-proof和review。仅用拥有的合成凭据及mock keychain，不读取正式App凭据或研究数据。待本地main复验；完整App/来源矩阵和总goal仍active，无推送发布。


## 本地 main 最终收据

4次分步提交c7bddc7e/937b17df/8708e09f/807eac83，以80c69c2d合入本地main；合并树0545f15f与分支一致。main相关65项7.73s、类型/完整Electron/CLI/UI重建/凭据扫描及完整16桌面64.61s通过，无skip/flaky；25正常退出/9真正重开。两个生产源码指纹与分支验收一致，手动两次重开向导41服务商及3模型建议与公共目录一致、私有配置/凭据SHA及引导标记保持、新用例两次真实重启且0推理请求，私有fixture和外层TMP清理核对。local-merge.json、desktop-main-summary.json保存实际收据。此功能片关闭，完整App/来源矩阵和总goal仍active，无推送发布。
