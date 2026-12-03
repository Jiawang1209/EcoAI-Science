# F14i 打包版引导验收入口对账

起点main1c57501c，分支codex/packaged-onboarding-acceptance。本仓既有scripts/test-installation-onboarding.mjs仍断言全局完成状态无效/重装必须重引导，也使用旧按钮/首页名，且保留完整临时包/profile；不能作为F14f后可靠验收入口。本轮仅修验收脚本，不改产品逻辑或正式安装。

先用当前源码build生成macOS arm64隔离ad-hoc测试包，在旧脚本上留下真实失败证据，再改脚本：首次未配置欢迎→UI保存合成key后仍保持当前步骤→明确结束→同安装重启→模拟自动换包绑定→同版本人工重装身份改变但接受状态保留→手动重开不撤长期接受→独立全新profile仍欢迎。保留安装id/加密身份本仓语义；使用mock keychain/假推理服务/显式私有userData与所有DAWN目录，不读取正式App配置/凭据。

源测试包仅只读克隆，替换只针对脚本自己的克隆根。截图和摘要保存到显式外部证据目录，app/server/临时bundle/profile全部finally收尾；测试报告区分真实packaged app身份/文件根替换与未验证的真实安装器/发布/跨平台，原输入包关键字节/安装身份前后核对。

基线49项相关Node/UI通过。旧脚本真实红灯、修复后实包重放、类型和相关回归/独立复核后本地main合并与复验；多次提交，余下F14 Native/终端/ACP/Jupyter等全池继续，不发布、不推真实远程、不替换已安装App。
