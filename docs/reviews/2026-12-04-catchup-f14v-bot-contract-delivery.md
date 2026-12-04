# F14v Bot宿主回执与验收产物回传

状态：4次分步提交已以 `552245d7` 合入本地main并完成复验；合并树 `d20688aed49c48c973564f57ba5abe5220941a70` 与分支最终提交 `280dedb2` 一致。基线 `014a46ee`，保留分支 `codex/bot-contract-delivery`，参考仍为DAWN `f8f0caab`。

## 问题与实现

团队已经生成正式receipt，但结果桥接类型只保留ok/output/error；回传收件箱取自由文本，不包含宿主回执，也不能识别正式JSON提交中的文件引用。尚未入队的已结算任务恢复时也未带上保存的receipt。

现在结果事件直接复用`成员轮结果`，实时和恢复都传receipt。有回执的结果回传宿主结构化内容，无回执继续沿用成功正文/失败原因。仅accepted回执的deliverables补充为结构化产物候选；保留原文本候选、支持文件类型、目录归属/实际文件检查和去重。缺失文件仍标为未核验；blocked/invalid回执的路径不自动升格为验收产物。

结构化路径直接进入共享校验，不拼成Markdown再解析，合法反引号/括号文件名因此不会丢失。原本本地realpath/isFile和远端校验不变。恢复仍按结果ID去重，不重跑已结算任务或改写既有结果；未改数据库schema、冻结范围、审批或权限。

## 反例与验收

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14v/`。

- 原3文件7例通过（`baseline.log`）。新增单测/产物检查12例先9失败/3通过，覆盖全部receipt状态、旧结果兼容、特殊/越界/缺失文件、远端POSIX路径、缺失成员上下文和保存后重复恢复。
- 实际SQLite+Native/Pi+本机假推理6例先5失败/1通过：普通JSON/正式tool/版本化提交及科学验收的回传均漏receipt/产物；取消用例原本保持无receipt和无产物。`red-native/`保留原始收件箱和任务状态。
- 首次实现后3条测试误将JSON字段顺序当作内容差异。`receipt-key-order-diagnostic.json`确认完整字段内容相同；改用解析后深比较，未降低宿主状态、版本、数据或产物断言，也未修改生产代码来凑顺序。
- 定向4文件18项通过（`green-receipts-final.log`，10.31s）；`verified-native/`及`regression-native/`各6个实际环境均清理。正常均值3的脚本/JSON/报告进入回传，错误均值999仍blocked、无验收产物；取消保留失败结果和原有用量断言。
- 版本化实际用例进一步查看主会话转录，确认对应`bot-result`标记和宿主回执已被接收（`contract-versioned-parent.json`），不仅是内存中有一条结果。
- 相关Node/UI回归125文件1126项全部通过（`related-regression.log`，73.70s），覆盖Bot、Workbench、Team、orchestration、Bot界面及共享假推理服务。类型检查、完整构建、凭据扫描通过；构建保留原browser direct-eval和UI大chunk提示。
- 独立只读复核对最终代码及测试无待修P0/P1/P2；未运行子进程、构建或读取正式配置/凭据。

main复验：`typecheck-main.log`、`build-main.log`和`secret-main.log`通过；`main-acceptance.log`为12文件42项通过（7.70s）。`main-native/`再次记录6个实际Native/Pi/SQLite场景的回执/产物和全部自有根删除，版本化主会话转录接收标记成立。main最后补记仅改文档。

## 边界

测试模型回复固定，验证执行/验收/持久收件箱/实际主会话接收链，不证明模型一般能力或科研准确率。实际环境为macOS arm64；远端路径规则做单测，现有远端文件校验保持原实现，未使用生产服务器。

所有SQLite、会话、文件、凭据和推理服务均自建；测试投递只进入自有主会话或内存收件箱，不向真实外部用户、聊天服务或付费API发送消息。正式App/Keychain/科研数据未作测试材料，不推送、发布或替换安装App。整体剩余来源/功能矩阵继续，不能把本项关闭当成全部追平。

下一项核对技能文件浏览：本仓已有`ownedSkillManifest`全组件校验，强于参考原来的入口检查；参考还在目录发现之后重查链接。需用私有目录替换探针判断目录扫描期间的归属变化能否影响读取，不能只看少了一段循环就认定缺功能，也不能直接覆盖既有legacy技能兼容。
