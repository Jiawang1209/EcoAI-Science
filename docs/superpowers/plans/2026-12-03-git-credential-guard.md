# F14h 实施与验收

- [x] 差异/本仓commit-msg和release较强检查盘点；保存现有hooksPath摘要；私有Git canary测试先红。
- [x] 固定官方扫描器与配置、仅脱敏index/历史/ref/tag/message检查；分次提交与独立测试。
- [x] hooks/CI/release前置门及使用说明，保留品牌和现有打包自测；当前仓库仅no-hooks setup，配置摘要前后相同。
- [x] 真实临时仓库commit和本机bare remote push拦截、定向/类型/构建/发布静态验证、独立复核；文档台账、本地main合并复验和原生归档；goal仍active，不推送真实远程或改写历史。

分支最终31项通过，当前index/type/build/发布静态和CI YAML门检查通过，独立三项P2先红后修复及复核关闭，main31项/index/类型/重建/发布与workflow静态核验通过。见[F14h](../../reviews/2026-12-03-catchup-f14h-git-credential-guard.md)。

F14h最终补记：8次分步提交以174d14e0合本地main，树794e0fbd与验收分支一致；main31项真实Git/扫描器、当前index、类型/完整重建、品牌发布及workflow静态核验通过，core.hooksPath摘要不变。保留分支和外部证据，原生归档干净已合worktree；后续旧打包引导脚本与其余F14全池继续，总goal active，不推送真实远程或发布。
