# F14aj 继承会话按实际模型服务校验凭据

基线本地main `21892392`；固定DAWN `f8f0caab`，关联参考提交 `8ffba22a`。独立分支 `codex/inherited-provider-credentials`。证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14aj/`。

## 问题与改动

公开 `createTask(contextFromSessionId)` 继承同一native agent的历史转录时，历史最后所选provider/model可能不同于agent默认值。原实现按默认provider检查凭据，却用历史provider启动，造成默认凭据删除后误拦、历史服务凭据删除后仍启动。

`SessionManager.create` 在原native分支先解析一次最终route，校验 `route.provider`，启动赋同一route；无历史时仍使用agent默认。未配置时沿用落库记录 exited/-1 收尾，错误点名实际provider。普通resume、身份/远端作用域、关闭和迁移逻辑均未修改。凭据来源/缓存、协议、品牌和正式App保持。

## 红绿与真实运行

- 管理器使用Pi SDK生成真实转录及模型切换：旧版2失败/1通过；修复后连同resume、manager及Pi恢复4文件46项全部通过（1.37s）。断言历史服务检查、runtime.start调用/禁止调用、默认控制、退出记录及源历史字节保持。
- 新增两实际Electron用例显式开启真实凭据准入门，公开接口设置/删除私有假凭据，明确创建ds-chat默认DeepSeek源会话，从真实界面切到Groq并完成真实localhost推理。旧版两业务红例5.53s：删除DeepSeek被误拦且点名DeepSeek；删除Groq却成功并得到alive子会话。
- 修复后两个新例与两次真实重开模型恢复、三个模型切换回归共7桌面17.70s通过，无跳过/重试成功。删除默认凭据仍可创建独立子会话，真实Pi继承源用户内容，下一次实际HTTP使用groq-mock且携带源内容，等待子轮自己的最终回复；删除历史服务凭据则在runtime启动前拒绝、点名Groq、退出记录且无子会话目录。
- 9次Electron正常退出（含两次重开）；源历史SHA及独立输入文件不变；fixture和自有外层临时根均清理。全部模型/凭据检查endpoint为隔离localhost。截图展示源会话，不宣称子窗口UI验收或真实外部提供商验证。
- 类型检查、完整Electron/CLI/UI构建、凭据扫描通过；独立只读复核无待修问题、可合并（未重复运行测试），本地main合并/复验待执行。

## 夹具修正与验收边界

原夹具默认跳过凭据门，增加可选 `enforceCredentialGate`，默认行为保持；新用例断言实际Electron环境值为0。三个前置夹具尝试已分别保留，不计业务红证据：公开设置Groq后未刷新renderer目录；硬编码ds-chat与通用创建器选的自动agent不同；改用当前agent后发现自动选择了Groq，默认/历史相同。最终公开createTask明确ds-chat，断言实际tab ID、初始deepseek-flash及源agent，再真实UI切Groq。没有伪造历史或renderer状态。

## 本地main复验

分支4次分步提交 `ff6cbed9` / `5f07158e` / `244c1ee3` / `8aa3430c`，以 `40b6ed59` 合本地main；合并树 `ac62fd6f` 与分支HEAD完全一致。main重新类型检查、完整构建、凭据扫描、4文件46项（1.30s）和完整7实际桌面（18.74s）全部通过，无跳过/flaky。源码与fixture两个SHA与分支验收一致；9正常退出、两真实重开、Groq实际请求/源上下文、缺Groq启动前拒绝、源历史/输入不变与全部私有根清理再次核对。

本片关闭，保留功能分支及外部证据；完整来源/功能矩阵及总goal仍active。未推送、发布或替换安装App。
