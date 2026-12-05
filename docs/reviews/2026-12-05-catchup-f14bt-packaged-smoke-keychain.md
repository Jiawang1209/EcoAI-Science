# F14bt — 公开包自测的模拟钥匙串与首页导航

接续d66ee304及固定DAWN f8f0caab，独立codex/packaged-smoke-keychain-isolation分支。产品运行时和品牌不变；只修改scripts/test-packaged.mjs及新增入口回归测试。外围81来源/19打包文件预检仍未作为整批验收。

## 两处真实红灯与修复

固定参考的macOS包自测支持DAWN_PACKAGED_MOCK_KEYCHAIN=1，EcoAI入口未响应。通过动态导入真实模块、拦截启动请求，并替代子探针与模型服务的入口测试，三项中显式1失败、unset/0两个控制通过；未启动App或系统钥匙串。b679464d恢复只在darwin且值为1时传--use-mock-keychain，保留默认行为与全部EcoAI加强判据。

第一次真实私有包运行已确认live模拟开关、包内CLI/原生模块及正常退出，但七项检查中四项失败。截图显示正确停在当前产品首页：home和hidden workbench各有app-shell，旧未限定定位器歧义；创建任务后reload仍在首页，侧栏、聊天和终端未进入。c71dea04限定可见shell，reload后通过真实“进入工作台”按钮导航并确认首页消失，再选项目会话。七项检查全部保留，没有改UI实现或降低失败判据。第二次同包运行7/7通过（5.08s），原红灯日志/截图保留。

## 验证范围

初始相关Vitest10项及Node打包预检5项通过。独立只读审查指出新测试仅stub TMPDIR会漏掉Windows的TEMP/TMP分支；核对本机Node os.tmpdir源码和既有smoke-native测试后，5c2b6a6d同步隔离三个变量。最终三个Vitest文件12项通过，零失败/跳过，含两个已有真实NativeRuntime本地模型/拒绝请求及清理检查；未宣称原生Windows运行验收。类型和凭据扫描通过，完整构建退出0。

临时arm64包由electron-builder --dir --mac --arm64 --publish never输出到专属/tmp根，复用开发Electron43.8.4分发、明确不使用硬链、只ad-hoc签名；codesign --verify --deep --strict通过。628份dist仅按现有配置排除cli/main.js.map，包内627份逐字节等于接受构建；2069跟踪输入和开发Electron二文件样本未被打包修改。导航及测试隔离修改仅影响外部自测脚本/测试，该脚本未被打进包，运行时及dist字节不变，因此复用同一私有包。

外部观察器在实际launch前核模拟开关和专属配置路径，再核live isPackaged、commandLine开关和private userData；不替代App、模型协议或UI判断。仅接管脚本最后process.exit以关闭自有假发布源，保留实际失败码。实际七项覆盖窗口/SQLite、名称版本/隔离配置、包内技能子agent、localhost Pi回复、PTY真实写文件、解释器探测和内核清单；system Node CLI及包内Electron的ZeroMQ Request/v5 dealer/enchannel亦实际运行。进程正常退出1次，临时profile/夹具已清理，已查看工作台终端截图。父夹具用私有bash wrapper禁读用户启动脚本，未重设HOME。

另运行现有安装引导脚本于私有克隆：6次包内页面加载/启动及6次正常关闭，初次引导、重启保留、调用既有保留函数的模拟更新、目录替换模拟重装/手动重开、独立新用户均通过（34.21s）。合成凭据且明确mock keychain，不涉及正式App/系统凭据。源包五个指定文件身份和deep strict签名保持，额外核627份dist不变，克隆及父私有根清理；已查看独立新用户欢迎页。这不是原生安装器执行或完整真实升级，也不代表外部模型/科研准确性。

## 外部证据与接续

证据目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bt/`。辅助校验器两次错误均保留：第一次假设未签名开发Electron分发有根CodeResources，未启动builder/App即失败并清理自有根；首个成功构建/签名的后处理误算被配置排除的map为缺失，源包已清理，按真实筛选规则重建后通过。不把这些辅助校验错误当成产品缺陷。

当前仅完成分支阶段，须修正审查意见后复核、合本地main并重新执行入口测试和公开包自测。main复验前保留该专属包；之后在finally清理。只给scripts/test-packaged.mjs附加本次部分验收及新SHA，其他900行和81来源待办保持，既有accepted statuses及特殊验收字段完整保留。不推送、不发布、不替换正式App，整体goal保持active。
