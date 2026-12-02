# F03 Notebook 导出验收

2026-12-02。基线 `2ae92614`；分支 `codex/notebook-export`。

- 导出与 Markdown 组件测试旧实现 13 条失败，覆盖六类 JSON 值、无效/截断回退、SVG 及源码/stream/error/display 内的围栏。
- 第一次真实 Python + Electron 两条失败：JSON 数组在更早的内核 MIME 转换已被拼成字符串；另一个在所有内容断言通过后，截图滚动遇到高亮重渲染替换 DOM。失败日志和截图保留，已查看。
- 内核转换补充七类 JSON 用例，其中旧实现三条失败；修复仅对 application/json 使用 JSON.stringify，文本多行数组保持原行为。导出 JSON 解析为 nbformat 的 JSON 值，损坏/截断数据如实按文本保留；围栏使用长于内容最长反引号串的长度，SVG 用 URI 编码。
- 最终定向 4 文件、48 条通过；类型与完整构建通过，内核转换补丁后重新构建 Electron。真实 Python + Electron 两条全部通过（5.5 秒），未跳过。导出原件与预览截图已保存并查看。
- 最终 Node/UI 全量 578 文件通过，5990 条通过、10 条既有条件跳过（123.74 秒）。没有将历史或另一个项目的测试当作本轮验收。
- 自查：无新增协议、依赖、schema 或品牌变更；保留大小上限、截断说明和混排语言元数据。真实 Python 使用 DAWN 仓库现有 venv 的解释器，仅执行，没有安装/修改其依赖；应用配置、数据库与工作区全部隔离。
- 边界：假模型，真实 macOS Electron/Python；未运行 R/真实 SSH/跨平台/正式安装升级。nbformat 校验库未安装，未声称通过该独立库验证；JSON 值、SVG URI 和代码块结构由真实输出断言核对。保留既有大 chunk、direct-eval 和 jsdom canvas 提醒。

证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-02-catchup/f03/`。F02 已合入 main 后定向 83/83 通过。
