# Selection quotation implementation plan

> 使用 superpowers:executing-plans 顺序执行。已有授权：每功能独立分支，多次提交后本地合入 main。审查者只读。

**Goal:** 补齐聊天与两个桌面终端的划选引用及独立侧边提问。

**Architecture:** 协议纯文本引用；连接级 DesktopQuotes 与会话级草稿状态；浮层/卡片/导航独立模块；现有 App、ConversationView、xterm 和宿主真实发送链接入。

**Tech Stack:** TypeScript、Zod、React/nanostores、xterm、Vitest、Playwright/Electron。

## 1. 隔离基线与红灯
- [x] 新树从 e8228dd7 建立 codex/selection-quotes，复用 node_modules 链接。保留主/审计 clean 状态及受保护bundle身份。
- [x] 阅读参考 `e2e/selection-chat-actions.spec.ts`，使用 EcoAI 文案、[$#%]真实shell提示符、外部证据目录。复制已构建main dist到自有特性树，不写main；跑旧 Electron 的 conversation 例，观察缺浮层的行为红灯与正常关闭。
- [x] 新测试文件从参考8b00460f提取，加载新模块失败不计行为红灯。使用已有宿主/会话入口的实际拒绝/缺引用行为与原控制单独记录。

## 2. 协议与宿主待发
- [x] 新增 `src/protocol/selection-quotes.ts`、`src/cli/desktop-quotes.ts`；差量接入 `protocol/{index,operations,version}.ts`、`cli/desktop-host.ts`、`workbench/backend.ts`、`electron/wiring.ts`。
- [x] EcoAI协议改8.54，更新当前协议断言。只保存纯文本及来源，max5/20000，绑定认证连接/session/terminal，发送成功仅消费原批对象，失败保留并发新添加；退出关闭。
- [x] 运行 `tests/protocol/selection-quotes.test.ts`、`tests/cli/{desktop-quotes,desktop-host}.test.ts`、`tests/electron/selection-quotes.test.ts`；测试仅使用共享假服务/自有对象，不向真实模型发请求。

## 3. 会话与侧边引用
- [x] 新增 `ui/{selection-actions.tsx,selection-quote-cards.tsx,selection-quote-prompt.ts,selection-navigation.ts,state/selection-quotes.ts}`；精确差量接入 App/views/state/index/i18n/styles。
- [x] 在现有 F14cp ResponseThought 上仅补来源属性，保留会话级展开choices与时长；sourcejump打开原文时遵循其toggle生命周期。
- [x] 测试选择/Escape/输入区排除、会话隔离、去重/限额、发送期间新引用及失败恢复、草稿/附件/IME、Bot指令与异步导航取消。共享mock根据引用后的真实手动问题选择回应，补协议分支/扫描。

## 4. 两个终端
- [x] 新增 `ui/{terminal-text-selection.ts,terminal-quote-source.ts}`，差量接入 terminal/terminal-images/dock：正常buffer用原生选区，备用buffer拖选与点击重放，宽字符完整；来源优先实际坐标再文本搜索。
- [x] 轮询/更新引用忽略过期session和模式；卡片删除、来源定位、Normal绑定导航与侧边提问。引用/图片发送保持原输入、失败恢复，任何quote操作不写PTY。
- [x] 运行终端选区/图片/卡片/路由/主机测试和原F14cp展开/模型/中断回归；类型/安全/构建通过后多次提交。

## 5. 实际运行、审查与 main
- [x] 真实隔离Electron/PTY覆盖reference3例及补充缺口：两按钮、手动发送与真实请求/转录、Normal无Shell注入、来源定位和旧会话切换、暗色窄屏。确认退出code0及自有根清理，查看截图，不盲更新视觉快照。
- [x] 独立只读审查，处理缺陷并补红绿回归；必要的完整UI与相关Node、类型/安全/构建通过。提交验收报告和ledger。
- [x] 本地main fast-forward后重验当前输入，比较构建及2018基线输入到新增实际集合；固定901池逐行核对更新、池外新增单独接受，保留原历史和边界。
- [x] 独立核对来源候选后登记；提交main验收文档，不推送发布。
- [ ] 恢复audit附着后managed归档，确认attachment归档、路径/Git条目消失、分支保留，最后勾选资源并保持整体goal active。
