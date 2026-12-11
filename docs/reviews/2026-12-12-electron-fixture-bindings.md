# Electron E2E 内置浏览器 fixture 绑定审计

基线 main `4ebf7117`，独立分支 `codex/electron-fixture-bindings`。本次用 TypeScript 7.0.2 的原生 compiler AST 和 checker 检查整个 e2e 目录，不依赖参数名正则。遍历所有 ArrowFunction、FunctionExpression、FunctionDeclaration 和 MethodDeclaration，检查第一个参数的 ObjectBindingPattern，识别 page/context/browser 的原名、别名、字符串属性名与嵌套绑定；记录其函数体内符号引用，并排除同名局部变量的遮蔽。test、beforeEach/afterEach/beforeAll/afterAll、fixture 回调以及其他辅助函数均在同一次遍历内。

目录实有 340 个 TypeScript 文件，compiler Program 扫描 340 个，遗漏 0 个。共遍历 5124 个函数类节点、1278 个首参对象解构；rest 首参绑定 0 个。完整的 1278 份首参绑定和所有命中项均保存在审计 JSON，不能把下表误读为仅搜索单行签名所得。

| 文件与行 | 内置 fixture | 本地绑定 | 函数体实际引用 | 修订 |
| --- | --- | --- | --- | --- |
| e2e/cost.spec.ts:54 | page | _p | 0；正文的 page 来自 const { page } = dawn，是另一个符号 | 仅删未使用的 page: _p，保留 dawn 与整个业务正文 |

修订前总计 page 绑定 1 个、context 0 个、browser 0 个；修订后 AST 复扫三者均为 0 个。没有发现必须依赖独立 Chromium 的纯浏览器用例，也没有需要改为 dawn.page.context() 的实用 context 绑定。无需安装浏览器缓存、改变配置或改动生产代码。原成本断言、交互步骤、超时、阈值和快照不变。

这项多余绑定会使 Playwright 在业务正文运行前装配内置 page/context/browser，额外尝试启动 Chromium。root 的完整 normal 运行在隔离 HOME 缺少 Chromium cache 时失败；正文尚未执行，因此这条失败不构成成本业务断言失败。必须保留该完整运行失败记录，修订后的局部复测另记，不能把未跑到的正文称为通过。

证据根目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/comprehensive-recheck-20261211/`。

- `audit_electron_fixture_bindings.mjs`：可复现的 AST+符号引用扫描脚本；compiler API 在 finally 关闭。
- `electron-fixture-bindings-ast-before.json` / `electron-fixture-bindings-ast-after.json`：全部首参对象绑定与前后命中清单。
- `electron-fixture-bindings-file-coverage.json`：目录文件与 compiler Program 的完整覆盖对照。
- `electron-fixture-bindings-typecheck-20261212`：类型检查记录。

静态修订阶段未运行 Electron 或应用服务；等待当前完整 normal 结束后，按 root 的统一桌面锁安排集中复测受影响用例。

## 实际验收与本地集成

完整普通桌面结束后，在本私有 worktree 完整构建，`final-cost-build` exit 0；随后实际 Electron 执行整个 `e2e/cost.spec.ts`：2/2 通过、无跳过/重试，`final-cost-fixture` exit 0。CLI 正文确实运行并检查假 CLI 报出的 `$0.001`。运行时 HEAD 是 4ebf7117 加上未提交的这一个测试绑定修订，receipt 中保留脏状态；原始 patch 与 AST 记录可对应，不冒充 clean HEAD 验证。最终冻结候选还将重跑本文件。独立静态审查已通过，无产品代码修改。
