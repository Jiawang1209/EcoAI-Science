# F14e MCP多块案例结果验收（已合本地main）

起点408f534b，分支codex/mcp-case-results，固定参考DAWN f8f0caab。本仓原已有caseResults通道和共享提取器；缺口为实时/历史先拼接文本，再对拼接结果作一次JSON解析，以及不能识别structuredContent的模型投影标签。

## 行为及保留

按每个text块独立解析，坏块不阻断后续块，兼容服务器前缀和MCP structuredContent标签。沿原工具名单与case_id去重/非空字段合并，只输出最小卡片字段。实时在正文预算之前从content提取；历史同样在取文本之前收集。原MCP投影器已支持结构化结果，保持其assistant可见性/App-only过滤，不直接绕过投影读取raw元数据。

Native仅把提取参数从full改成content一行；原正文拼接、预算/全文落盘、上游truncation/fullOutputPath、错误、技能回执和中止保护保持。本次发现历史同call替换结果可能留下先前卡片，另补反例并在应用新metadata前清除旧caseResults。

## 证据

- 基线3文件23项通过；live/history多块红灯2失败5通过，修复后25项通过。
- 补实际projectMcpResult→提取器的结构化/字段合并、user-only和App-only过滤、非案例工具不提取；历史替换反例1失败8通过，修复后4文件36项通过。
- 类型与完整构建通过。完整Node最终回归505文件5055项通过，10项既有条件跳过，188.07s。
- 真实Electron＋HTTP MCP/SDK场景：坏的超长诊断块＋正常JSON块＋原始structuredContent对象，输出预算确实截断而两卡片/封面/选择有效；真正重启App后两卡恢复，并选择回传完整case_id。新场景8.9s通过，原案例/科研路线/MCP设置/实际工具写盘记账等共12桌面38.6s通过。
- 独立只读审查及相同36项复核通过，无新增P0/P1/P2；保留本仓较强Native逻辑，不整份覆盖参考。

测试MCP服务和模型内容均为合成，真实的是应用、HTTP协议、SDK、转录、重启与UI动作；不证明真实模型的案例推荐/科研规划质量，不连接正式MLAI服务或使用真实凭据/研究数据。旧截图路径迁到testInfo外部输出，所属MCP子进程结束有SIGTERM/SIGKILL收尾，不全局kill。

外部证据根/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14e/；baseline、red-multiple-blocks、red-replacement、green-projection-replacement、types-projection/types-final、build-first、desktop-multi-block和desktop-regression日志及截图。包/依赖/协议8.51/schema20/品牌/身份无变化，UI/CSS和内核未改；本切片不把前轮视觉/性能或跨平台证据冒充新跑结果。完整回归后本地main树核对/定向和真实MCP复验，再清理已合并干净worktree；F14其余全部适用差异及总goal继续，不推送发布。

## 本地main验收

F14e最终补记：7次分步提交以c74c8642合本地main，合并树与验收分支5e69066a一致；main类型/重建、36项Node/UI及4真实案例卡桌面19.5s通过。保留codex/mcp-case-results及外部日志/截图，清理已合并干净worktree。下一项安装/引导保留与凭据交接；F14全池和总goal继续。
