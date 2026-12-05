# Vision response timeout implementation plan

> 使用 superpowers:executing-plans 顺序执行，test-driven-development 先红后绿；按既有授权独立审查及本地main合并。

**Goal:** 视觉端点一次请求60秒截止覆盖响应正文读取，而非仅连接/响应头。

**Architecture:** 保持描述图片现有接口、AbortController和错误约定，整个fetch/HTTP错误正文/JSON正文放入同一try/catch/finally。

**Tech stack:** TypeScript、Node fetch/ReadableStream、Vitest虚拟时钟和localhost HTTP、Electron。

- [x] tests/runtime/vision-timeout.test.ts：200和503悬停正文、响应头悬停、成功/错误清理以及真实HTTP头后未清计时器和取消读取；先对原实现保存红灯/控制。
- [x] src/runtime/vision.ts 最小修复，与固定参考完整请求范围对齐；回归转绿并提交。
- [x] 相关vision/look-at-image/配置/宿主/协议测试、类型/完整构建/凭据扫描和已有视觉Electron场景；私有配置/DB/临时根清理。
- [ ] 独立只读审查并修复，合本地main，复验实际HTTP与Electron、输入/构建连续性，更新当前来源/待办证据，托管归档功能工作树，总goal继续。
