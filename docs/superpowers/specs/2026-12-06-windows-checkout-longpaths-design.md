# F14cs：Windows checkout 前的长路径设置

基线EcoAI main fd072a6f；固定DAWN f8f0caab的release.yml已有checkout前Windows longpaths步骤，本仓缺少。当前tracked相对路径最长103 UTF-16单位，未证明此头在标准Windows runner会失败；本项证明的是参考保护缺失，并以合成深路径验证相应命令，不冒称Mac测试复现Windows限制。

方案为在package job第一次checkout之前恢复Windows条件的 `git config --global core.longpaths true`。配置需要在工作区存在之前生效，不能放到npm安装/构建之后或仓库local config内；缩短单一路径也不能保留这条通用保护。现有mac/Linux矩阵、EcoAI品牌/锁/标签检查、Windows资源校验、打包自测、secrets门和部分产物发布条件保持。

[Git for Windows FAQ](https://github.com/git-for-windows/git-for-windows.github.io/blob/main/content/faq.md)说明core.longpaths选项；[Microsoft路径限制说明](https://learn.microsoft.com/en-us/windows/win32/fileio/maximum-file-path-limitation)解释传统MAX_PATH与不同API边界。该Git选项不表示所有应用/脚本都支持任意长路径。

先写工作流回归，确认缺前置步骤；再恢复最小差量。实际运行从YAML提取命令，通过每进程 `GIT_CONFIG_GLOBAL` 指向自有文件、禁系统配置，用临时Git仓库实际fetch/checkout超过260字符的文件，检查内容和原配置项保持，finally清根。不运行正式GitHub Actions、不tag/push/publish，不读写用户Git全局配置或正式App材料。Mac的实际Git链与Windows原生结果分开报告；后者仍待对应runner。

执行沿用既有逐功能分支/多次提交/本地合main授权。范围为release.yml、一个回归测试和本项文档；其余九来源及release整份来源审计尚未因此关闭。独立只读审查后，本地main重跑相关回归/类型/凭据扫描；工作流变化不新增UI/打包构建声明。恢复audit附着后托管归档并实证资源状态，整体goal active。
