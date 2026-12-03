# Git 凭据保护

`npm run security:setup` 下载官方Gitleaks 8.30.1并核对平台SHA-256，然后将本仓core.hooksPath设为.githooks。已有其他hooksPath时保留并拒绝覆盖，需由仓库维护者显式集成。只准备扫描器、不改变hooks时运行`npm run security:setup -- --no-hooks`；当前追平验收仅用这一模式，既有hooksPath原值保持。

`npm run security:check` 检查已跟踪index的完整内容；`npm run security:test`在自动清理的临时Git仓库运行合成密钥反例。pre-commit扫描暂存全文/文件名，commit-msg在原trailer处理后扫描最终信息，pre-push检查实际ref更新及待发送历史，包含已删除密钥、merge、作者和嵌套tag。所有新ref检查全部可达历史，不信任可能过期的本地远端跟踪引用。index符号链接按字面blob检查，不创建或跟随外部链接；不支持指向blob/tree的tag，失败封闭拒绝。缺扫描器、无法读Git或报告异常均拒绝通过。

仅输出opaque文件标识、行号和规则id，不输出原路径、值或扫描器原始错误。不会修改源码、删除凭据或重写历史。扫描器独立缓存于用户.cache/ecoai-security，二进制不跟踪、不随App打包。项目配置/凭据仍由既有安全存储负责，正式数据不是扫描测试材料。

CI运行完整index与实际变更历史（新ref/手动调用无base时扫描全部可达历史），兼容ECOAI_SCAN_BASE/REF及旧DAWN_SCAN_BASE/REF，优先EcoAI。release通过可复用secrets job前置门，原品牌/包/CLI/应用自测保持。这里只提交CI定义，不代表GitHub Actions已执行，不推送发布。

历史兼容只允许已确认的旧打包测试占位符：限定scripts/test-installation-onboarding.mjs路径与精确合成字面值同时匹配该provider规则。当前源码已改用更短fixture；相同旧字面值在其他路径/提交元数据，以及同路径其他密钥仍阻止。其余既有允许规则只覆盖SHA审计条目和指定AES测试向量。不存在按目录或按整文件跳过扫描。
