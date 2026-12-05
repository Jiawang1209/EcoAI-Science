# 执行边界、历史与远端消费者检查点

**Goal:** 接续2247b576，在codex/remaining-source-audit核对固定f8f0caab的16个来源差异与当前消费者，不覆盖EcoAI已有增强。产品若出现真实缺口再另开功能分支。

**Architecture:** 先核整文件身份/逐hunk语义及字面调用边，再在私有配置/数据库/SSH回环/假模型中验证。runtime/types只有type消费者，不伪造运行时import；字符串IPC另用schema与实际桌面验证。

**Tech Stack:** TypeScript、Vitest、SQLite、Electron、Playwright、ssh2。

按既有executing-plans执行、requesting-code-review独立只读审查后本地合并；不推送/发布，不读写正式App配置、凭据和数据。

- [x] 保存16来源的当前/固定SHA及全部21个hunk；完整文件均等于已接受7bb06cb0。744入口解析28条emit字面边，零警告，type-only与计算路径不在其范围。
- [x] 给tests/runtime/history.test.ts补同一调用后到结果撤销旧案例卡的可见恢复语义测试；这是已有逻辑覆盖补强，不冒称新产品修复或现存红灯。产品文件不改。
- [x] 运行外部unit-specs.json的28文件，含实际CLI/PTY、SSH回环OPEN/CLOSE停滞、正/负授权边界、epoch与冻结交接、cacheWrite和历史/文件schema；类型与凭据检查。
- [x] 复用已接受且输入未变的产品构建，desktop-specs.json全选7文件实际Electron，覆盖讨论→执行、方案存档/恢复、路线读取、跨epoch、CLI历史原图/重启、远端文件浏览与Bot派发；核退出/私有根清理及实际截图。
- [x] 保存2033输入/587UI/5产物连续性；独立审查、分次提交、本地合main后原组复验。仅在main门通过后提升16条证据，其他885来源保持，候选剩119，不把来源数说成功能数。
- [x] 候选119及最终文档已核验，实际运行提交61f9c7e1与文档提交分开；canonical备份及原子接续待最终提交后完成，goal保持active。平台/安装包/公开入口/真实外部服务/独立科学验证边界保留。
