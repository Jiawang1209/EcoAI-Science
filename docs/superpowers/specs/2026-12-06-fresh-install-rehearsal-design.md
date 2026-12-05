# 当前首次安装演练

F14cn从main14faa6d0继续；用户已授权逐功能独立分支/分次提交/适当真实运行后合本地main。固定参考f8f0caab中的fresh脚本仍使用旧单页向导、旧终端/设置选择器、固定45秒等待和文本包含42判据。目标是当前四步引导到真实Python、终端、设置的完整公开演练，不将首次安装缩减成仅保存key。

新公开隔离入口：npm run rehearse:fresh -- --isolated EXE EVIDENCE [--python PYTHON]，参数在读取.env前验证。输入仅自有签名macOS包，克隆到临时根再运行。真实key默认模式复用同一UI流程，仍读取真实key并要求完整OK回复；本轮只执行隔离模式，不以本地模型代替该模式的真实API/系统钥匙串判据。

采用现有rehearsal-native-app真实原生控制器、rehearsalEnvironment、授权代理和共享mock-inference-server。向导助手只增加可选beforeSave/setupEnvironment回调，其他消费者不传时行为保持；授权代理允许传共享模型原有options，fresh以确定性模型决策调用实际run_code，不伪造工具效果。比较方案为局部复用、复制一套独立模拟器、沿用旧脚本增补固定等待；选择局部复用，以同一服务和当前UI验证完整效果。

向导key输入保持10秒后保存；环境页实际检测，指定Python时从UI手动选择，否则选探测到的ipykernel候选，核对后端已保存。完成后真实聊天获授权，草稿使Polish按钮可用；第二轮模型调用真实Python run_code，验证成功tool、真实kernelOutput、runId/instance、JSON答案42和sys.executable。不能把用户/模型文字里的42算执行。终端从实际面板输入命令，在拥有的工作区写出精确文件；设置的Python路径必须回显实际保存值。保留截图、最后排空的完整请求计数和结构化错误。

HOME始终保留，profile/config/db/Jupyter/XDG/历史/工作区均属于临时根，mock-keychain仅隔离模式使用，模型无apiKey覆盖。旧临时HOME模拟不再作为该流程实现；全新OS/真实keychain/付费API仍是独立未验边界，不声称已证明首次物理安装或所有旧演练变体。正常关闭必须真实quit0，救援仍算失败；输入包签名/样本SHA保持，错误和清理错误均脱敏保留，拥有根清理。

验收：旧入口隔离用法真实红灯；在自有真实包欢迎页复现旧第一步key选择器失败。新事实验证器拒绝仅文字42、错误结果/解释器/错误输出；新模型只作决策。实际公开隔离命令完成上述全链，并复验现有公开handoff隔离入口，证明可选共享回调未破坏既有路径。独立只读复核、main复验、历史证据保持/部分模式接受、归档后收尾，goal继续active，不推送发布。
