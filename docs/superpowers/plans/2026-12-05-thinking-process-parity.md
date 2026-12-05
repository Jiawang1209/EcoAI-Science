# Thinking/process parity implementation plan

> 执行方式：沿用 superpowers:executing-plans 与 test-driven-development，顺序执行、分次提交、独立合并前审查。用户持续授权本地分支/合并，正式 App 数据边界不变。

**Goal:** 将固定参考758a09f0的统一思考过程与可折叠执行步骤接入EcoAI三个界面，保留既有增强。

**Architecture:** 现有turn协议/SessionTranscripts承载显式思考活动与时长；共享BrainCircuitIcon用于React会话与有界OSC坐标驱动的终端portal；CLI自身处理步骤折叠、点击、布局和草稿。迁移参考增量并手工解决本地上下文，不整体覆盖差异文件。

**Tech stack:** TypeScript、React、Zod、Pi TUI、xterm、Vitest、Playwright Electron。

- [ ] 迁移宿主时长/思考活动与会话组件回归，先运行旧实现并保存红灯及正对照。
- [ ] 增加协议8.52、宿主活动状态/时长累积和共享SVG，迁移会话/子任务/样式/i18n增量。
- [ ] 接入CLI分组点击/思考装饰坐标、终端portal及紧凑footer；保留中文/英文现有品牌和兼容OSC。
- [ ] 迁移/适配其余相关测试与三个界面的实际场景；先解决选择器/夹具原因，保留真正失败证据，不放宽断言或快照掩盖差异。
- [ ] 类型、完整构建、相关协议/宿主/CLI/UI和既有保护回归，实际Electron/PTY及截图检查。
- [ ] 独立只读审查、合本地main、复验与输入/构建连续性记录，归档独立工作树；总追平目标继续。

每个阶段完成后再启动下一阶段写入；运行相关测试/构建期间不改源/测试文件。测试输出和owned配置/DB/workspace/cache统一放外部审计目录或私有临时根并finally清理，不读取正式App数据。
