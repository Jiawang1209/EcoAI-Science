# F14ct：发布、主包和说明当前消费者

本轮复用 `codex/remaining-source-audit`，主线起点6e9e95c8、审计运行头dd53afdd只新增计划；没有修改产品、测试、依赖或六份被审来源。上一goal轮有实际进展：F14cs长路径保护已实现、验收、合并和归档。固定参考仍为f8f0caabc0ba138c389b3b1edf1cc618c55acb42。

## 六份完整差异和消费者

| 来源 | 核对结果 |
|---|---|
| .github/workflows/release.yml | 完整核对tag/dispatch、secrets调用、四平台矩阵、npm构建/品牌/打包自测、产物上传和部分发布条件；F14cs前置Git步骤保持。EcoAI的源码/锁/品牌检查、Windows完整资源检查和库存helper保留。记录的发布门是实际tag/secrets/always表达式，不由文件头推断“手动tag触发也绝不发布”。未触发云Actions。 |
| package.json | 完整27处JSON路径变化，包括EcoAI身份/别名、三个CodeMirror patch版本、Streamdown范围、overrides、postinstall和显式E2E分组。76项直接依赖/开发依赖的声明、lock和已安装版本相符；bin、engines、名称、版本、license也与lock根一致。 |
| package-lock.json | 完整66处JSON路径变化：上述版本、覆盖后旧嵌套匹配器/undici的去重、其他point版本及根元数据。Streamdown实际锁定与参考同为2.7.1；参考manifest0.0.55而锁根元数据仍0.0.51，本仓均为0.0.7并执行更强一致性检查。没有把版本号差异直接当功能差距。 |
| CLAUDE.md | 路由表合并/改指的5个文档都存在；准入/实际运行/视觉规则除设计参考名单增加wisp-science的文字外整段相同。历史阶段描述不当作当前接受结论。 |
| README.md | 完整双语参考到生态学产品说明的改写按主题映射；保留DAWN来源、CLI/协议/数据路径兼容及网络、内核、权限、科学和平台边界。原参考“四支柱”的概念性WSL/GPU/数据库口号不作为已验证功能证明；能力验收仍查独立记录。 |
| README.en.md | 固定参考不存在该文件，原canonical也为local-only；当前英文说明完整审阅，未虚构对应参考或把缺席当相同。合计两README的53个本地链接/图片/锚点目标通过；英文v0.0.2下载指针按字面记录，未声称它是最新发布或所有外链已验。 |

所有六份原文/完整差异、JSON逐路径变化、版本及文档指向证明均保存在外部f14ct。`package-lock.json`的传递point差异和较强覆盖按当前消费者核对，不宣称任意版本行为等价或供应链安全。

## 实际检查和公开命令

审计树23项/6文件Vitest控制全部通过，1.46秒；类型/凭据扫描7.87秒。包括当前Windows步骤顺序/真实Git深路径、发布元数据/库存和Windows品牌，以及受控包启动边界/包内原生探针假模块。后两类有明确拦截或假socket，未当作实际安装App/Windows原生运行。

另运行31项真实Gitleaks/临时Git canary测试，45.47秒、0失败；Git全局配置指向自有文件。此组会在自有临时仓库创建测试tag，并向自有本机bare receiver做测试push；源项目未打tag、未作网络/外部推送。当前minimatch兼容脚本在复制模块上验证首次补丁/二次幂等、旧CommonJS/Glob hooks与现代ESM保持、未知版本拒绝，shared文件SHA保持；node-pty脚本在自有root和嵌套spike两个假helper上补执行位并幂等。全部私有根已清理，没有执行正式仓库postinstall、重装共享依赖或变更用户全局配置。

自有完整Git导出明确无.env，配置/cache/Git文件只在私有根，HOME未覆盖，复制主线631构建用于帮助命令：

- `npm ci --dry-run --ignore-scripts --offline --no-audit --no-fund --json` 成功生成914项计划，未创建node_modules。这是安装计划，不能当作洁净下载/安装或原生编译成功。
- 实际当前副本的发布核对：名称/版本/lock/tag正确时code0，错误tag和错误仓库均按预期code1；未创建tag或发布。
- 实际 `node bin/ecoai --help` / `node bin/dawn --help` 输出相同的EcoAI帮助；`npm run ecoai -- --help` / dawn别名也返回同样帮助。没有创建App配置或DB。

审计公开命令记录共8条：npm计划来自已成功命令的原始输出，后续7条在新导出中实际执行；最终包装阶段10.58秒。main将重新执行全8条并记录独立退出状态，不以审计包装结果代替。3624个tracked输入和复制的631构建在副本中保持，执行根删除。

盘点/探针修正单独保留：首次把不存在的参考README.en.md传给git show；归档stdout超过64MB缓冲，随后改Git直接写临时tar；npm12在JSON前打印add列表，原命令成功而包装解析失败，按真实格式完整验证并保留原始输出；规则文本等价探针的一处空格假设也已纠正。这些没有计作产品失败或通过替代。源码、测试和现有输入均未修改。

## 状态与边界

外部根 `/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ct/` 包含冻结输入、原失败记录、全部日志/原始JSON、文档/清单/库存证明和后续候选/审查。当前main631/audit629构建、受保护evaluate-current-api.js的SHA/inode保持，无新增产品构建或Electron声明。

- [x] 六来源完整差异、当前消费者与隔离公开命令核对。
- [x] 独立只读复核、main同组检查和全8命令新导出重验。
- [x] 原canonical备份/原子接续六行当前证据，最终源码/资源保持核对。

拟登记仅六行消费者状态，10→4，其他895行、所有901摘要、旧evidence/嵌套接受/13组outside/四resolved及两原边界保持；README.en.md的local-only事实不变，来源数量不是功能数。平台、包、生产公开入口验收与来源记录分别判断；原MCP两次晚释放原因仍未知。剩余四个安装/更新演练来源及整体goal继续active，无推送发布。

独立只读初审无阻断：仅六行候选/895其他/901摘要及旧嵌套证据保全；旧英文指针、dry-run和工作流实际tag谓词均明确限制。main全八条fresh及同组检查完成前不解除最终接受pending，不写canonical。


## main最终接受与资源关闭

实际main接受头为`bb01c6df47a7afe33e21c9bf1261eaab581287da`：23项/6文件全部通过，1.77秒、0失败/跳过；类型和凭据扫描均code0，7.26秒。main自有新导出全8条公开命令逐条重新执行，11.176秒；每条均有实际命令、预期及实际退出码、signal:null，没有复用审计npm记录。914项dry-run计划仍不等于实际洁净安装；错tag/错repo的预期code1、四别名相同帮助及未创建App状态分别有证据。

独立最终只读复核无阻断后，已备份原canonical字节至`f14z/current-consumer-queue-before-f14ct.json`，并原子登记六行，发布时SHA为`e697f129b66450b9b4214aa32226add66186a529634a36295abef3fe2d3a3c40`。其余895行和所有901来源摘要保持，原evidence/嵌套接受/13组outside/四resolved/两原边界保留。待补当前来源证据10→4；状态为585相同、307消费者、4待证据、5参考未使用，原始来源分类不变。README.en.md仍为local-only；这些数量不代表功能完成率。

main导出3625个tracked输入保持；2090运行/源码/测试/工作流输入在main/audit相同，主631和审计629构建字节、受保护bundle SHA/inode保持。实际资源观察仅原有audit托管附着，未新建功能树或发行包，所有自有探针/导出根已删除；两工作树清洁后才关闭资源项。依据见`source-continuity.json`、`review-final.json`、`canonical-transition.json`、`resource-closure.json`。最终提交只接续三份文档，canonical只更新外层runtimeMain，runtimeAcceptanceMain保留上述实际运行头，最终状态另记`final-state.json`。

本轮没有产品/测试/依赖修改，未新增产品build、Electron、实际洁净安装、云Actions或Windows/Linux原生验收。canary的tag和本机bare测试push仅发生在自有夹具，源项目未作网络/外部推送或发布。剩余四份rehearse入口、平台/包/生产公开入口及参考后续增量继续逐项核对，整体goal保持active。
