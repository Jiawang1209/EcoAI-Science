# 自建包引导与版本变化保留验收

固定参考f8f0caabc0ba138c389b3b1edf1cc618c55acb42的verify-packaged-onboarding.ts还要求：首次不完成就退出仍有向导、无模型配置时主动跳过后重启进入首页、旧版本完成/跳过键迁移保留、纯凭据历史用户无任何引导键仍进首页、手动重开不丢持久接受、版本变更/包替换不改凭据原字节及provider YAML。现有入口已有10检查8启动，但尚缺若干实际包场景和凭据字节证据。

沿用scripts/test-installation-onboarding.mjs现有公开CLI、私有克隆/profile、mock keychain、真实包内页、正常退出及源包保护，不运行参考从/Applications复制已安装App的脚本。替代方案为新增重复验证器（重复生命周期/隔离维护）或复用开发态UI测试（不能证明包内版本/签名行为），因此扩充现有入口最直接。

保留全部原检查与八份返回用户快照，所有返回用户快照新增credentials.json原字节SHA并严格比较。新增纯凭据用户：清除全部onboardingDone/setupSkipped前缀键，明确确认清空，再全进程重启、原始加密凭据/配置/任务/sentinel保留且真实解密可用。版本变更只在已关闭的私有克隆上修改package.json及Info.plist两个版本字段，保留签名entitlements/flags重新ad-hoc签名并严格验证；重新启动核实际app.getVersion和包内页、物理身份变化、接受状态及凭据字节不变。再手动替换这个新版本包复验保留，源输入包严格保护。

独立无凭据profile先启动欢迎、不完成退出、重启仍欢迎，走真实稍后配置/跳过流程后再全进程重启进首页，始终configured=[]、无凭据文件或新增密钥。旧完成版本键与跳过键各在私有profile实际迁移且保留原键、配置/sentinel；不以二者同时存在掩盖单独跳过迁移。预期17检查/15正常启动关闭/11返回用户快照，每次核isPackaged、真实file:URL、私有userData/mock keychain；无任何假version属性/预置引导通过。

只改外部验收脚本和文档，不改产品src、依赖、品牌/identity。旧脚本真实通过后新增证据门必须先红，再最小实现、单测/Node预检/类型/凭据扫描/完整构建及包内运行。独立只读审查后本地main复验与来源接续，原901分母/旧接受/未明MCP时延保留。只接受本机macOS arm64 ad-hoc和mock keychain，不证明正式发布跨版本、真实Keychain、Windows/Linux或UI下载安装全链。不推送、发布、替换安装App或测试正式数据。
