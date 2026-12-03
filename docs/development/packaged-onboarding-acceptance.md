# 打包版引导隔离验收

在macOS为当前源码构建同架构ad-hoc测试包后，运行：

```sh
node scripts/test-installation-onboarding.mjs /absolute/test/EcoAI-Science.app/Contents/MacOS/EcoAI-Science /absolute/external/evidence-directory
```

输入包只读克隆，脚本只替换自己临时bundle的根目录；mock keychain、推理/发布源和配置/数据库/所有数据目录均隔离。初次用户走UI保存合成key，完成后实测同安装重启、模拟自动换包绑定、同版本人工重装、手动重开及独立新profile。安装身份与用户接受状态分别断言，避免把新身份误判为必须重新介绍。

证据保存四张截图和acceptance.json；临时包/profile/服务finally清理，每次App必须正常退出。只有所有场景、关闭/清理、输入包安装身份/关键文件摘要和深层签名校验都通过，回执passed才为true。失败不会改正式安装或重写历史；超时仅清理该脚本启动的进程树，仍判失败。输出目录必须显式位于checkout和输入bundle外，按真实路径核验并且为空，拒绝复用旧成功回执。每次运行有独立runId，签名预检前即记录passed:false。继承的开发URL清空，每次加载都核对克隆包内文件URL；两种诊断环境别名都指私有profile。

它验证当前macOS包、实际进程重启及测试克隆的根目录更换，不代表真实安装器、系统更新/钥匙串ACL换包、Windows/Linux或已安装App验收。不要以正式App配置/凭据/研究数据作为输入材料。
