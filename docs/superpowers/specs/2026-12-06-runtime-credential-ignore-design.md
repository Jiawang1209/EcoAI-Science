# 运行时凭据文件的默认 Git 排除

固定参考 f8f0caabc0ba138c389b3b1edf1cc618c55acb42 会忽略 credentials.json、handoff.json、.handoff-salt、models.generated.json，EcoAI 当前遗漏这四条。现有 secret-guard 能阻止强制暂存/提交，但普通 git add . 仍应默认排除运行时数据。只恢复四条原规则，保留 EcoAI 对 node_modules 普通文件及符号链接都生效的既有规则、品牌和其他修复。替代方案是只依赖钩子或扩大通配符；前者未对齐参考，后者可能隐藏正常源码，精确 basename 最小且与参考一致。

在全新临时 Git 仓库复制当前 .gitignore，实际 check-ignore 与 git add . 检查根目录及嵌套四类文件共8个目标；.env/.env.example、node_modules 符号链接和普通源码是控制。旧规则应红，修复后8目标默认不入索引；强制添加的合成凭据仍被真实 Gitleaks 拦截。

同时审阅11个相关来源的完整差异/消费者，保留更严格的历史扫描、symlink blob、不可信远端历史、非commit标签和定点历史fixture allowlist修复。实际运行现有安全套件、setup缓存命中及临时仓库钩子配置/自定义钩子保留、CI两命名空间；发布预检/清单和release-tag仅复制到临时仓库执行，合成附件和本地fixture标签/接收端不触及项目真实标签/远端。缓存扫描器只读，记录版本与二进制摘要；下载/校验安装分支和其他平台不扩大验收。

只有 .gitignore 和文档修改，不改产品、扫描器或发布逻辑。测试根 finally 清理，正式 App 配置/凭据/科研数据不用作测试材料。独立只读审查后本地 main 定向复验，11来源是否可闭合由实际证据决定，旧接受和MCP时延未明边界保留；不推送或发布实际仓库。
