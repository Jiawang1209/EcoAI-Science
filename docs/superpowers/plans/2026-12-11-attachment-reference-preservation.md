# 附件保存与引用保护

参考e199a75b附件部分。共享纯前端/宿主文件名契约，保证@令牌可识别；大小写冲突让位、独占复制，避免覆盖；空态模板替换使用函数，避免$特殊替换串扩张。保留EcoAI附件草稿和既有会话发送保护。

- [x] 真实附件文件系统回归有效红，保留原所有权与清理测试。
- [x] 新增attachment-names，局部移植attachments/mentions/App/views，保留独有代码。
- [x] Node/UI附件与引用定向、typecheck、隔离build和真实Electron通过。
- [x] 独立审查后本地main合并，不改正式附件数据。
