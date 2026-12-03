# F14f 引导保留与凭据交接验收（分支通过，待main复验）

起点main 5bd34a80，分支codex/onboarding-credential-retention，固定DAWN f8f0caab。使用原生工具创建隔离工作树，正式配置/凭据/数据库不作材料，不推送发布。

## 行为

引导完成/跳过改用当前用户配置长期非敏感键，迁移旧安装后缀但保留旧键，显式0不被旧true复活。迁移写失败仍尊重读到的旧接受状态；完成与跳过分开。首次等待非敏感凭证元数据，只判一次；已有配置或暂不可读的模型凭证表示已配置，不强迫重走介绍；首次无配置进四步后保留当前步骤到明确结束，后台凭证刷新不自动关闭。手动重开不清长期状态，原invalidate导航与草稿/工作台挂载保护保持。

从main提取原交接函数，在原首帧后5秒预热位置执行。原broken()只模型且全量导入会漏扩展/覆盖新值；现用hasStored和get===undefined逐条恢复所有域，保留可读新值与空串，删除不复活；不在UI存储密钥。原加密交接箱、finally清理和失败诊断保持，不修改安装身份、历史产品身份、换包绑定、协议8.51/schema20/包0.0.7及依赖。

## 证据与边界

- 基线15文件150项通过；交接7项5失败2通过，修复后11文件114项通过；引导41项13失败28通过，修复后3文件41项通过。独立审查4文件48项通过，无新增P0/P1/P2，夹具增量复审同结论。
- 首次类型检查发现测试ByRoleOptions误用exact，已改；随后完整构建通过。夹具getter类型的undefined已用显式guard处理，最终类型通过。
- 首次16桌面14通过2失败：重启后fixture固定app成员还指旧已关进程；直接IPC保存未刷新界面。已将app成员改为当前闭包getter，并由第三步实际UI保存key验证向导保持。修复后5桌面39.5s通过；最终同批16桌面全部通过（1.1m）。
- 首次完整Node/UI756文件中755通过，7465项通过、2失败、10既有条件跳过。错误为新工作树构建产物尚不存在，science-batch两个子进程MODULE_NOT_FOUND；是验证启动先于构建完成的顺序错误。构建后完整756文件7467项通过，10项既有条件跳过，269.92s；原日志保留，不当作产品缺陷已修。
- 真实Electron交接测试只写自身私有profile，合成旧坏密文及真实safeStorage加密的新用户值，通过真实机器交接派生与AES箱写入、重启/预热/收取/清理，读取实际落盘并解密核对模型/视觉/MCP/SSH/飞书及删除项；再重启核对配置。不会访问正式App数据。这不等于验证生产签名、钥匙串ACL跨二进制换包、Windows DPAPI或Linux keyring。

外部证据：/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14f/，保留baseline、red/green-handoff、red/green-onboarding、初次及修正类型、build-first、desktop/desktop-fixed/desktop-final、full-node-ui/full-node-ui-built的日志及桌面截图/失败trace。不以先前视觉/性能/内核或已安装App证据冒充新跑结果。分支完整回归已通过，接着合本地main并复验，F14其余全部适用差异及goal继续。
