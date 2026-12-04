# Case card history implementation plan

**Goal:** 同会话追问可恢复明确提及的历史真实案例卡片，本轮案例结果优先。

**Architecture:** case-cards.ts承接原views轮内选择并补受界限历史回退，views消费纯函数。保持既有协议/提取/ID与标题识别；不改缓存和输入组件。

**Tech Stack:** TypeScript, React, Vitest, Playwright/Electron, isolated localhost MCP/Pi.

- [ ] 新会话案例选择合同和实际组件反例；保留旧失败证据，当前结果/未来/歧义控制不可弱化。
- [ ] 实际Electron先红：真实HTTP多块MCP结果，下一轮不再检索；明确案例仍缺卡。保留文件及请求/工具证明。
- [ ] 最小纯选择器与views入口修复；定向/相关测试、真实桌面追问与重启/选卡验收；类型/完整构建/凭据扫描和独立复核。
- [ ] 多次提交合本地main，树/源码指纹及main复验；继续全来源矩阵，总goal仍active。
