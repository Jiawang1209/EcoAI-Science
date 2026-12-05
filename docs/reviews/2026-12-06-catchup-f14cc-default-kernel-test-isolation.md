# F14cc — 默认测试入口隔离与配置消费者

固定参考f8f0caabc0ba138c389b3b1edf1cc618c55acb42默认排除kernel-session.spec.ts，显式kernel配置再清除排除、限定该文件。EcoAI此前仅normal包装/npm流程分开内核，裸playwright test却收进内核，和原测试注释的独立运行约定及参考默认行为不符。F14ca原缺席替代审阅只覆盖npm选集等价，没有验证裸默认入口；本次补齐该边界，修复的是默认选集契约，历史worker挂起原因没有新结论。

## 基线与最小实现

c6b41a65修复前先按现有CI shell body分进程运行Node/UI，只有增加JSON reporter和将tee日志改为外部路径，没有更换测试选择/worker/reporter正文。Node5733通过、22条件跳过、0失败，596文件，380.07秒；UI2532通过、零跳过失败，263文件，126.45秒。22跳过为11未设ECOAI_TEST_POWERSHELL、5未设DAWN_FAKE_SSH_PYTHON、5未设DAWN_FAKE_SSH_R、1未开启真实浏览器opt-in，不能称这些用例已通过。类型检查通过；3515个原跟踪文件运行前后保持、私有配置/DB/CLI/skills/agents/workspace/Jupyter/shell根已清理。真实子进程/本地服务替身与宿主校验属于集成证据，不是外部模型或真实科研质量认证。

独立codex/default-kernel-test-isolation分支先collection：default1104、normal1098、kernel6；默认与普通集合相同的门真实失败，多出的正是六条真实内核。随后实现b9fc778559be474694aa2b26e97121dd2713e30d：base恢复一行testIgnore，新增固定参考的kernel配置，package的test:e2e:kernel改用该配置，原normal入口保留。两个当前配置与固定参考原字节完全一致；产品src、测试源码、依赖、品牌和身份不改。

branch-selection：default=normal1098，专门kernel6，交集0，并集1104与修复前全部spec.id+projectName逐一相同，不合并同名参数化用例。branch-checks类型/凭据扫描/完整构建通过；TypeScript解析1919文件、26脚本和6配置，新增kernel配置在严格检查内。实际裸CLI同时指定kernel-settings及kernel-session，只运行普通设置1条；公开npm内核命令运行Python/R/ACP全部6条，零失败/跳过/flaky，共7正常应用退出，34.13秒包括相关检查。八项源指纹运行前后保持，测试使用私有userData/config/db/workspace和自有kernelspec，R固定/usr/local/bin/R，临时根清理。

Node/UI全量属于修复前基线，不说成修复后重新全量执行。source-continuity核src/tests/e2e/scripts/packaging/agents/skills、CI、Vitest和TypeScript配置完全不变；package JSON唯一字段变化是test:e2e:kernel，npm pretest/test命令和依赖全部保持。以此保留基线证据，并对真正变更的入口做新collection及七项实机验证，main仍需重复定向入口。分支运行head cb142dad是计划提交，实际受测文件SHA关联已提交b9fc7785，二者不能混称。

## 六配置及package消费者

| 来源 | 当前使用与证据 |
| --- | --- |
| .github/workflows/ci.yml | push main/PR/manual → 2OS×node/ui矩阵，forks/2workers、pipefail、pretest真实child构建、verbose/hanging及always日志；本机body全量重放如上，release仅依赖package/secrets而不依赖test。旧bootstrapAcceptance原值保留，旧“仍pending”句按旧运行时历史范围解释。 |
| vitest.config.ts | npm test项目选择/node与UI隔离、kernel文件串行及groupOrder1保留；已安装Vitest API声明默认组0、按组顺序执行，当前实际node/ui两组通过，不把它称作组合kernel调度实测。 |
| tsconfig.json | 保持所有严格选项，rootDir与scripts/所有根配置纳入；新typecheck及showConfig实际1919文件/26脚本/6配置。 |
| playwright.config.ts | 与固定参考原字节同，默认排除专门内核；collection1098及裸CLI双文件仅普通1。 |
| playwright.normal.config.ts | 保留已有公开normal命令，导入base并限定同一排除；collection与default逐ID相同。 |
| playwright.kernel.config.ts | 参考原文件现在实际存在且原字节同，package专门命令消费，collection6及实机6；F14ca原缺席替代记录完整保留为历史，当前消费者另记。 |
| package.json | 本次只改专门内核命令，记录新入口部分验收；其他发布/评估/演练命令仍须逐项核对，整行继续pending。 |

证据根/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14cc/包括修复前完整日志/JSON及22跳过分类、原始差异/参考字节、三入口红绿、实机7退出、类型展开/工作流解析及源码连续性。拟七行来源记录更新，其中5配置从pending关闭、kernel旧缺席转当前存在；pending54→49。base由changed、kernel由reference-only转exact，901口径下raw应按实际重算为588exact/271changed/35local-only/7reference-only。其他894行及旧Acceptance/outsideFixedSource/原MCP未明时延边界全部保留，不以原固定raw数掩盖文件新增。

此为本机macOS26.3.1 arm64、本地CI body及开发态Electron验收；未执行hosted Actions/upload、fresh npm ci、Ubuntu/Windows、全1098普通Electron或组合kernel project。独立只读审查后才合本地main复验、再核候选并备份原子接续；整体goal active，不推送/发布或使用正式App数据。

## main复验及候选接续

独立只读预审dce5a8fed68f42324988206b561a161bf41f7206无阻断，确认两个配置与固定对象原字节同、红绿选集逐身份完整以及历史F14ca限定；随后合入main3c602e6c43dc06482d87ac72b1e54a76a848dd18。main-selection再次默认=normal1098、kernel6、交集0、并集逐ID同原1104；main-checks重新类型/凭据扫描/完整构建通过，实际默认双文件只跑普通1、专门内核6全部通过，零跳过失败flaky，7正常退出，32.04秒。实际运行头保持3c602e6c，后续只增加文档。

八项源指纹运行前后匹配分支，TypeScript新配置实际纳入1919文件检查；main原额外evaluate-current-api.js在构建及运行前后SHA cfa3c49560be7d710149694d68caeb0760145909c711fae4aaeaa7e057fb4d74保持，私有配置/内核/环境及应用fixture根清理。没有把c6b前置8265项通过/22跳过说成修复后重新全量执行，相关源/命令和依赖连续性已独立核对。

候选已按主线实际文件生成：7行更新、其他894对象完全相同，旧Acceptance、旧kernel缺席review、outsideFixedSourceAcceptance及两个原边界原值保全；旧CI bootstrap范围与kernel缺席review另加历史标记，当前kernel实际consumer明确。base/kernel现与固定参考字节同，raw588/271/35/7；当前accepted状态588byte-equal/259consumer/5reference-absence，pending49。package仅test-entry部分，整行仍pending；canonical须再经独立收尾审查后备份/原子接续，整体goal active。

最终接续：独立收尾审查无阻断，canonical旧54条版本原字节备份为f14z/current-consumer-queue-before-f14cc.json后原子接续49条。main和审计树各901来源当前摘要匹配，所有旧接受/缺席历史/outsideFixedSource和原MCP边界保全。功能工作区确认为archived_worktree、路径及Git工作树记录均移除，分支codex/default-kernel-test-isolation在65a563bdd0fa64059f199a10875c6c88b59365a7保留，审计树恢复活动。最后仅接续收尾文档头，实际main运行头仍3c602e6c，前置全量基线仍c6b41a65，整体goal active，未推送发布。
