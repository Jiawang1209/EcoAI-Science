# Case card history implementation plan

**Goal:** 同会话追问可恢复明确提及的历史真实案例卡片，本轮案例结果优先。

**Architecture:** case-cards.ts承接原views轮内选择并补受界限历史回退，views消费纯函数。保持既有协议/提取/ID与标题识别；不改缓存和输入组件。

**Tech Stack:** TypeScript, React, Vitest, Playwright/Electron, isolated localhost MCP/Pi.

- [x] 新7项实际组件合同旧2失败/5通过；当前结果/未来/歧义控制保留。
- [x] 实际Electron有效业务红例：两真实MCP ID保留、检索仍一次，追问0卡；原文件及全部失败/夹具证据保留。
- [x] 最小纯选择器与views入口修复；66相关测试、完整8实际桌面/11正常退出，类型/完整构建/凭据扫描通过；独立复核未发现P0/P1/P2。
- [x] 五次提交以f8796650合本地main，树c1babaa5与fd81124d一致；main66项、类型/完整重建/凭据扫描、8实际桌面（11正常退出、3次重开）及源码指纹/私有根清理均通过。继续全来源矩阵，总goal仍active。
