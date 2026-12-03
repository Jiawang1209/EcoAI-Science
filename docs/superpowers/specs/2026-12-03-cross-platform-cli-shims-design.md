# F14o 跨平台 CLI PATH 与双入口设计

基线main 08e3e84a；固定参考DAWN f8f0caab。授权来自总goal：逐项独立分支、测试/实际验收后合本地main，不推送发布。使用 brainstorming / writing-plans / TDD / worktrees 流程，沿用既定范围与自动本地合并授权。

差距：DesktopCliHost.environment仍硬编码冒号；Windows继承PATH用分号，CLI临时目录无法成为独立查找段。参考已改node:path.delimiter。本仓已比参考多保留ecoai/dawn双入口及两个Windows .cmd，必须保留。

方案选择：采用node:path原生delimiter直接拼接，生产只改导入与一个表达式。另建平台工具类会增加无用抽象；按process.platform硬编码分支会重复Node已有规则。保留既有PATH顺序、空PATH fallback和DAWN兼容环境名，不改系统PATH或用户profile，不调整CLI认证/协议。

验证：真实Host与私有socket/文件分别注入平台delimiter ':' / ';'，覆盖Windows驱动器路径与POSIX继承内容不被拆改；先取得Windows格式红灯。原生平台实际通过shell按PATH查找两个命令，执行含空格/单引号/Unicode路径下的入口和可执行文件，验证空串/空格/引号/Unicode参数及环境保真。Host.dispose删除CLI临时目录与发现文件，测试根finally删除；另用受控无socket服务器模拟Windows分支生成双.cmd并检查参数转发。Windows cmd.exe真实执行仍是当前macOS不能证明的边界。

验收：CLI及登录Shell相邻测试、类型/完整构建，真实桌面终端进入/退出和恢复，独立审查后合本地main并复验。日志保存在仓外f14o目录。closed pipe/web-preview/ACP/Jupyter单独切片，总goal保持active。
