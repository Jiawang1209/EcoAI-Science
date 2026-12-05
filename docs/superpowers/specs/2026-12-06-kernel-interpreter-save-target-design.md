# 真实内核验收的解释器保存定位

目标：恢复公开 npm run test:e2e:kernel 的六条真实 Python/R/ACP 内核验证，不修改产品行为。基线41b1be6b在独立私有环境真实运行4通过、2失败，原错误/trace/截图保留于外部f14ca/branch-checks。两个失败均为页面级保存first命中排在Python前的R解释器禁用按钮；Python组内草稿已改变且保存启用，实际截图和error-context均确认。

采用既有kernel-settings.spec.ts的可访问group定位：Python文本框与保存操作限定到name精确为Python解释器的组，再读取真实getInterpreters核路径已回写，后续真实执行输出和账本断言全部保留。候选方案中，固定nth索引仍依赖顺序；直接IPC写配置绕过界面；组内保存能继续检验真实用户路径。无需新helper或产品代码。

验收：原失败回执作红；新分支全六条真实内核公开命令通过，零跳过；13项Windows图标/安装身份单测，准确收集普通/内核测试选集的带项目唯一身份，完整构建及类型/凭据检查。最初选集比较用set会合并重复title，正式证据应使用spec.id+projectName并保留计数。合成PE app/setup/portable逐项检查与静态NSIS替代映射辅助来源审阅，不声称运行Windows安装器。

仅e2e/kernel-session.spec.ts及设计/计划/验收文档。独立只读审查后合入本地main并复验，之后接续三个参考独有源文件的替代覆盖。scripts/verify-packaged-onboarding.ts仍待更完整自建包场景。无推送/发布，正式配置/凭据/数据、安装App和共享Electron均不修改。
