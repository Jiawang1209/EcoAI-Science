# F14e MCP多块案例结果

从408f534b开独立codex/mcp-case-results，固定参考f8f0caab，延续用户逐项追平/多次提交/本地main合并授权。

本仓已有cases/results.ts及caseResults通道，但实时先拼接所有文字后解析，历史同样只解析拼接文本；两个有效JSON块拼成无效JSON，structuredContent投影标签也不能解析。选择共享提取器逐块解析并在正文预算截断前收集最小卡片字段；坏块不阻止其他块，按case_id合并不以空值覆盖已有字段，识别已有工具名单和服务器前缀。实时/历史/旧前端兼容共用，保持原正文结果、全量落盘及较强上游truncation/fullOutputPath保护，不整份覆盖Native/history。

先以多个文字块/坏块/结构化投影/历史缺调用/截断建立红灯，再最小实现；确认MCP structuredContent到模型和历史的实际投影入口，不能仅支持直接字符串而漏掉真实MCP链。适当服务及真实Electron卡片验收，独立复核后本地合main复验。不动正式配置/凭据/数据，不推送发布，F14和总goal继续。
