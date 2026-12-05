# F14cd — 运行时凭据默认排除与保护入口

固定参考 f8f0caabc0ba138c389b3b1edf1cc618c55acb42 的 .gitignore 有四类运行时凭据规则，EcoAI 遗漏。独立分支 codex/runtime-credential-ignore 从 ea3328cc 开始，真实临时 Git 验证根/嵌套共8目标：旧规则下全部不忽略，实际 git add . 将8项全放入索引；源码、.env/.env.example 和 node_modules 符号链接控制符合原预期。红回执 baseline-ignore.json 保留。

实现90dbdb9d只恢复 credentials.json、handoff.json、.handoff-salt、models.generated.json 四行；保留 EcoAI 对 node_modules 文件及符号链接也生效的既有规则，其他产品/测试/扫描器/发布源码不改。branch-ignore全部8目标默认排除、普通添加不入索引，四项控制保持；强制暂存仍由现有真实扫描器拦截。

## 真实入口验收

branch-checks：31项原Node安全套件、7项发布预检/清单Vitest、18项独立CLI场景、类型及凭据检查全部通过，零失败/跳过，60.34秒。31项涵盖完整暂存内容、runtime文件、历史加入后删除、merge-only、提交/标签/引用元数据、新远端不信任其他/过时tracking refs、非commit标签、symlink blob且不跟随私有目标及历史fixture精确例外；实际pre-commit/commit-msg/pre-push钩子都由临时Git真实调用，bare接收端验证被拒更新后ref保持。

18项新增外部CLI场景直接复制当前脚本原字节到临时仓库运行：setup缓存命中/no-hooks、仅配置fixture hooks、幂等及保留自定义hooks；真实commit-msg移除Claude trailer而保留Human、拒绝message-only合成key；ECOAI/DAWN两类CI变量各自clean/历史删除key正反向，主变量覆盖无效fallback；release-tag新版本同步两个lock版本并提交/注释标签、同版本只标签、脏树/旧标签/无效版本/失配lock拒绝；GitHub输出缺包说明及错误仓库预检拒绝。标签和push只在临时Git及本地bare接收端，实际项目无新增标签/推送/发布。

Gitleaks使用既有本机8.30.1缓存，SHA ba52fb1bfabbcde42f032afad3d6e0b19dff8ed105229a16e7caa338bbc0e84f 前后保持；五个平台archive pin逐字与固定参考相同。没有执行新下载/校验安装分支或改变全局hooks/cache。临时测试环境清除调用者GIT/DAWN/ECOAI/GITHUB与凭据变量，Git global/system config指向禁用位置，不改HOME。11项来源摘要、实际项目tags/hooks在测试前后保持，所有fixture及scanner报告根finally清理；合成canary不用真实App凭据、配置或科研数据。

## 11来源当前消费者

| 来源 | 实际消费者与差异判断 |
| --- | --- |
| .gitignore | Git普通暂存的8运行时目标与4控制红绿；参考四规则恢复，node_modules既有增强保留。 |
| .githooks/commit-msg | Git最终提交消息 → 原trailer过滤 → secret-guard --message；相对参考仅注释不同，实际过滤/允许/拒绝均有fixture。 |
| .github/workflows/secrets.yml | push/PR/manual/reusable，checkout fetch-depth0，setup --no-hooks、Node安全suite、--all、--ci；ECOAI变量命名与DAWN fallback对应实际CLI控制。 |
| .gitleaks.toml | 真扫描器default detectors及EcoAI provider规则；SHA/AES例外保持，新增历史packaged fixture仅精确路径/值，其他路径/同文件其他key/提交元数据仍拦。 |
| scripts/secret-guard.mjs | 七扫描mode实际套件；保留全新ref全历史、不跟随index symlink、非commit对象拒绝及双命名空间。 |
| scripts/secret-guard.test.mjs | 原公开node --test实际31通过；新增回归覆盖EcoAI保留的更严格行为。 |
| scripts/security-tool.mjs | setup/guard共享版本、路径及manifest；仅cache品牌目录与参考不同，所有五pin一致，本机缓存版本和实际摘要核验。 |
| scripts/setup-secret-guard.mjs | package security:setup及secrets workflow消费；缓存命中/fixture hooks安装、幂等和自定义保留通过；参考差异仅临时目录品牌。 |
| scripts/release-tag.mjs | package release:tag消费；真实私有fixture版本/锁/commit/tag及拒绝分支，保留对历史DAWN标签的明确提醒；未对实际项目执行该命令。 |
| scripts/release-inventory.mjs | release workflow库存步骤及GITHUB_OUTPUT；完整/缺失/零/错误品牌版本测试和实际channel输出通过。用当前安装builder-util getArtifactArchName及app-builder-lib expandMacro、真实builder配置，10附件名逐项匹配库存预期，未构建这些原生附件。 |
| scripts/verify-release.mjs | release workflow package步骤、release-tag前置校验及真实fixture测试；拒绝旧品牌、锁失配、tag失配、错误仓库。 |

证据根 /Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14cd/ 保存固定参考、完整差异、红绿Git索引、真实scanner/CLI/Vitest日志、producer宏合同及源连续性。受测未提交内容的head是计划fa77baf2，source-continuity以SHA关联实现90dbdb9d；不可混称提交头。

候选拟关闭11来源，其他890对象/旧接受/outsideFixedSource/原MCP时延未明边界保持；901口径及raw588/271/35/7不变，pending49→38。.gitignore仍因保留node_modules增强及注释与参考不同，不标byte-equal。下载分支、hosted Actions与原生其他平台/签名发布未执行；此为本机真实工具及合成Git/附件验收。独立只读审查后才合本地main并重复定向验证、再审核候选/备份接续。整体goal active，不推送发布。

## main复验及候选

独立只读预审e0e2b0f4e7ba7d2d2f514df4e90cb1681c78a6be无阻断，随后合入main f0d76dcba0f0317b610c9bc4c6e38722a6b73b7d。main-ignore再次8目标默认排除、四控制保持；main-checks重新31 scanner tests、7 release tests、18复制源码CLI场景及类型/凭据检查全部通过，零失败/跳过，58.82秒。实际运行头固定f0d76dcb，后续只有文档；没有实际项目标签、push或release操作。

11来源运行前后SHA与分支一致，cached scanner ba52…e84f、项目tags及hooks配置逐项保持，私有fixture/scanner报告和环境根清理。主线再次运行实际安装builder宏，10个产物名与库存预期匹配，仍只证明命名合同，不扩大成原生构建验收。源码连续性明确受测计划头fa77baf2到实现90dbdb9d的内容SHA对应，生产及测试源码不变。

候选已按当前main生成：仅11行关闭、其他890对象完全一致；只有.gitignore的当前SHA改变，旧Acceptance/缺席历史/outsideFixedSource及两个原边界保全。raw901分类保持588/271/35/7，状态为588byte-equal、270consumer、5reference-absence、38pending；其他包/发布工作流剩余事项仍待审阅。独立收尾审查后才能备份/原子接续canonical，整体goal保持active。

最终接续：独立收尾复核无阻断，canonical旧49条版本原字节备份为f14z/current-consumer-queue-before-f14cd.json后原子接续38条。main和审计树各901来源摘要匹配，旧接受、缺席历史及原边界保全。功能工作区已确认为archived_worktree，路径及Git工作树记录移除，分支codex/runtime-credential-ignore在80b6bb4f64bd5e93be9cb311aeaacdde38ad826e保留，审计树恢复活动。最后仅接续收尾文档头，实际运行验收仍f0d76dcb；整体goal active，未推送发布。
