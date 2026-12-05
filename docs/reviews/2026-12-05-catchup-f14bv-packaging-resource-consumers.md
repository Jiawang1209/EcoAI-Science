# F14bv — 打包与品牌资源的当前使用入口

接续main76f86eca及81待办来源，完成F14bt/F14bu修复后恢复19份现存打包/资源文件检查点。13份文本21hunk与6份二进制逐项对照固定f8f0caab；产品和测试实现0改动，不把19来源当作19个新功能。

## 来源与使用关系

外部current-consumer-classification为每份记录当前差异、用途、39处明确使用关系、调用/测试输入与限度。区分构建配置、脚本入口、运行时图片、文档图片、托盘伴随SVG和归档原图。完整Logo由中英文README使用，透明三叶由首页/头像/生成器使用，安装与向导图标由配置/UI/验证器使用；ecoai-original.png只按品牌说明的归档留存记录，没有伪造运行时import。

两份SVG整体结构解析，内嵌PNG分别逐字节等于当前三叶母图/托盘PNG。ICO七档16/24/32/48/64/128/256逐帧读取；托盘36×36、485可见像素、RGB全黑，生成TypeScript dataURL逐字节相同。透明母图与App/托盘图含alpha，原始归档图是1632×1312 RGB不透明；不把它描述为透明运行时素材。来源说明与历史提示词保留，不独立背书其作者/原附件出处。

electron-builder保持science.dawn.app身份、EcoAI命名、物理磁盘/native外置策略。NSIS include与当前marker reader明确对应；同时读固定onboarding.nsh及当前builder模板，核当前独立Onboarding注册表命名空间。这里只接受源/构建使用关系和注入Windows文件模型，不据此宣称原生注册表、卸载/更新或Windows/Linux安装成功。

## 本轮验证与既有实际运行的接续

五个Vitest文件20项通过（安装身份6、PE品牌7、公开包启动边界3、既有NativeRuntime冒烟2、真实Electron图标生成2），零失败/跳过；Node引导预检5项也全部通过，类型/凭据扫描退出0。检查根在finally清理，19来源运行前后身份不变。

精确生成器副本在私有Electron userData/sessionData及mock keychain下实际运行full/windows-only。完整生成177662绿色像素，托盘及windows-only ICO与批准素材相同，其他输出保持，根清理。F14bu已披露新full PNG与旧批准图的220878像素差异，本轮没有覆盖原素材，也没有把full ICO说成与旧批准ICO相同。Linux无DISPLAY的前置条件保持，本机两条均实跑、无跳过。

不重新生成原生App包：19来源中18份与F14bt实际包验收源一致；make-icon由F14bu单独修复并验收，且在App payload外。628份审计dist匹配既有接受构建；与main对应的包内627份中625份原字节相同，main/child只在固定共享依赖前缀956/379处不同，精确替换后整字节相同。故接续F14bt真实私有macOS包7项自测/1次正常关闭及私有克隆6启动/6关闭，不宣称本轮新跑这些App案例。

重装/更新引导为私有目录替换加既有保留函数的模拟；合成凭据、localhost模型和mock keychain，不涉及正式App配置、系统凭据或科研数据，不代表外部服务可用性、科学准确性、原生其他平台或真实已安装升级。

## 接受范围

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bv/`。当前分支阶段通过，须独立审查、合本地main并重复本轮新检查/夹具后才接续canonical。拟仅提升19个当前源/资源使用入口索引，其他882行完整保留；预计余62均为非src来源，不是62个缺失功能。

旧packagedSmokeAcceptance/generatorAcceptance等部分回执原字段保持，其“当时仍pending”文字为历史检查点范围；新增使用索引不会扩大这些原生功能验收。当前auditStatus才表示本轮来源索引状态，不能据清单计数宣称全平台或全目标完成。canonical此时仍81，最终文档提交后备份再原子替换；整体goal active，无推送/发布/正式App替换。

## main复验与候选接续

只读预合并审查无阻断，6f6251b2经a765b01a合本地main。原5文件20项和Node预检5项再次全部通过（零失败/跳过），类型/凭据检查退出0；源19项前后不变，私有根清理。原生两模式夹具也在main重新运行，完整生成177662绿色像素，每模式六输出与分支原字节相同，批准素材仍未写。

2070输入逐项匹配main Git blob，并与F14bu已接受输入及审计树相同；审计628份dist原字节保持，未新构建/重包。候选19行只提升来源使用索引并追加范围标记，旧部分验收字段原样保留，其他882行完整保持。计数586字节相同、252当前使用索引、1参考独有缺席审阅、62待办；raw586/269/35/11不变，62全非src。canonical此刻仍81，须最终复核和文档提交后备份/原子替换，实际验收头固定a765b01a，文档头另记。没有新功能分支或待清理新App包；持续使用审计树，整体goal active。

最终接续：main验收文档已ff接续，原81待办canonical原字节备份为f14z/current-consumer-queue-before-f14bv.json，再原子替换为62待办，落地版另存f14bv/canonical-after-consumer-acceptance.json。19行仅提升当前来源使用索引，其他882行及所有旧验收字段保全。最后本段提交仅更新runtimeMain元数据，实际验收头仍a765b01a。无新增功能worktree或App包，审计树继续作为后续62项入口，整体goal active。
