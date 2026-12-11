# 合并后验收夹具适配

全量实际发现旧工具行helper只展开内层、项目元数据迁移固定20；产品已按新设计默认折叠和schema21。helper显式展开外层后保留原全部正文断言，迁移仍验证原metadata/constraints/idempotence。PDF导航原始鼠标绝对坐标绕过稳定/命中检查，改在文字层ready且两帧布局稳定后对原文范围用Playwright真实点击，不调用组件回调、不重试整个测试、不延长超时。独立验证工作树放在canonical自有HOME下，避免人工HOME在/tmp而源码cwd仍在/Users引发旧硬拒规则的环境冲突；不调整产品权限判据。

- [x] 保留原全量30失败/桌面1失败及探针原因证据。
- [x] 仅上述三份测试改变，独立只读审查。
- [x] 同HEAD独立私有HOME/worktree定向验证后合并main。
- [x] 最终全量和主要Electron在同一输入重新运行，保留条件跳过与平台边界。
