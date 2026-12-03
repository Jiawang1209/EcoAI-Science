# F14h Git凭据保护

起点main 73951761，固定参考DAWN f8f0caab。移植参考Gitleaks 8.30.1及官方固定下载SHA，EcoAI独立工具缓存，不增加npm依赖、不打包扫描二进制。失败封闭，缺扫描器/报告无效/无法读Git时拒绝通过，只输出opaque文件id/行号/规则，不回显匹配内容、路径、raw stderr或作者。

检查暂存完整index（含强加忽略文件）、已跟踪index、指定range/history、commit message、pre-push输入与CI。阻止runtime凭据文件，不仅查文本；历史覆盖添加后删除/merge-only/提交元数据/嵌套tag/新ref，所有新ref不信任可能过期的本地remote-tracking ref，扫描全部reachable。保留原commit-msg trailer逻辑，追加扫描；提供pre-commit/pre-push和CI复用workflow，release仅接前置secrets门，保留本仓更强打包/品牌自测与发行行为。

实现和实机验收只在私有临时Git仓库注入合成canary，不读取正式App凭据。可检查目标仓库当前跟踪源码的index，输出严格脱敏，不改写历史或自动删文件。setup在当前仓库仅--no-hooks，安装只到EcoAI工具缓存；自动化测试仅临时仓库启用hooks，并用本机bare remote验实际push前拦截。主仓core.hooksPath保持原值，不执行任何真实远程push/release。CI保存接线但不声称远端已运行。

分步提交、相关Node test/类型/构建/现有发布验证与独立只读审查，再本地main合并复验；其他F14差异与goal继续。

审查增量：index symlink直接扫描字面blob、不checkout或跟随目标；非commit tag链拒绝。仅对既有手动打包脚本的精确历史合成占位符作路径+完整secret+单规则AND兼容，负例证明其他key/路径/metadata仍阻止；不重写历史。
