# MCP 取消并发诊断入口

固定参考 dawn-science f8f0caabc0ba138c389b3b1edf1cc618c55acb42 有独立 diagnose-mcp-cancellation.ts，而 EcoAI 缺席。已有 MCP HTTP/SSE 取消、恢复、重定向和认证测试不能替代可独立运行、输出逐轮观察报告的诊断命令。

采用完整小CLI + 现有共享回环夹具：相比整份覆盖参考夹具，保留 EcoAI 的 requiredHeaders/received 及认证/恢复能力；相比复制新诊断服务，减少漂移。夹具第四参数增加 redirect 选项，追加 timeline/note/snapshot，第三参数认证语义保持。生产 MCP 客户端不变，不读正式配置或凭据，不联系外网。

命令参数 rounds/concurrency/output，默认100/8，前两项须整数1..1000；每轮独立真实HTTP服务和MCP池，交替未发header及SSE流式响应，等待hold到达后用echo验证共享会话可用，再取消调用。保留 DAWN_MCP_DIAG_GC/DAWN_MCP_DIAG_REDIRECT 兼容开关；GC要求--expose-gc，重定向为同源307。每轮在调用settled后观察1000ms释放，未释放再观察5000ms；releaseMs从abort前计时，继承参考的观察语义，不作为abort起严格硬截止，报告在pool全关/服务close前冻结。逐轮包含时间线、pending及连接状态；异常释放诊断退出非零，不得把强制清理算自然释放成功。

验收先运行真实独立命令的失败测试，再最小实现。真实子进程覆盖直连、重定向、GC及组合模式、非法参数；故障对照通过私有副本中的受控观察故障检验失败报告/退出码，不称真实客户端泄漏。回归全部tests/mcp认证/取消/重定向/恢复。无UI改动，以真实Node HTTP/MCP运行验收；独立只读审查后合本地main并复验。所有报告放外部新目录，测试根finally清理，不推送/发布/替换正式App。

初次主线GC直连捕获2次迟释放（均在强制清理前关闭），原因未证实。新增共同performance.now时间线、CPU、事件循环指标和GC原始事件（最近512条及丢弃数），不改判定和生产客户端。它用于定位而非宣称修复延迟；旧失败保留。
