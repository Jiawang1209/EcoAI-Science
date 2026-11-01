# EcoAI-Science 全面审查记录（2026-11-01）

审查基线：本地 `main`，`56d80867cdbceec34f981f9bab0adbaa33846d3b`，版本 `0.0.7`。开始时工作区干净。环境为 macOS ARM64、Node `22.23.0`、npm `12.0.1`。日期按 Asia/Shanghai。

远端只读核实：最新发布为 [v0.0.7](https://github.com/Jiawang1209/EcoAI-Science/releases/tag/v0.0.7)，列出 10 个附件；其成功打包作业基于 `d8d4c035`。本地基线在其后还有 4 个 Skills 整合/修复/记录提交，版本号尚未变化，不能把线上包的验收结果直接当作当前源码的结果。[发布清单](evidence/latest-release.json)、[CI 查询](evidence/ci-runs.jsonl)。

## 总体判断

项目已经形成覆盖对话、代码执行、Notebook、SSH、文件、科研检索、结果留存、分析交付及扩展管理的科研工作台，具有较完整的协议、持久化和测试基础。当前锁定依赖没有发现必选 peer 或 engines 冲突，类型检查和构建通过。

目前仍应视为需要继续收口的早期产品。发现了回退归属、掉线内核清理、技能管理和浏览器并发四项实际问题，另有一项窄窗聊天列对齐问题；跨平台验收、自动测试覆盖和能力台账也存在缺口。测试通过不能包办真实服务可用性、科学正确性或所有能力组合的完好性。本审查覆盖主要模块、关键边界及下列运行检查，不表示对全部源码、第三方实现和所有组合完成形式化证明。

## 本次验证

| 检查 | 结果与边界 | 证据 |
|---|---|---|
| 类型检查 | `npm run typecheck` 通过 | [日志](evidence/typecheck.log) |
| 完整构建 | 桌面主进程、CLI、UI 通过；UI 主 chunk 约 2.13 MB，gzip 约 662 KB，有大 chunk 警告 | [日志](evidence/build.log) |
| 默认 Vitest 首轮 | 5970 通过、2 用例失败、11 跳过，另有一个 afterAll 超时；共 3 文件失败 | [日志](evidence/vitest-first.log) |
| 失败文件复核 | MCP 取消、真浏览器及 R/Python 中断 3 文件、20 用例，单 worker 全部通过 | [日志](evidence/unstable-tests-recheck.log) |
| 完整 Vitest 限制并发 | `npm test -- --maxWorkers=4`：579 文件通过，5972 用例通过、11 条件跳过，无失败，正常结束 | [日志](evidence/vitest-workers4.log) |
| 来源留存的真 Python/R | 指定已有解释器补跑默认路径缺失的 2 用例，均通过：真实文件/PNG、声明输入、留存副本及变量继续使用 | [日志](evidence/real-python-r-artifacts.log) |
| 原生 Agent 链路 | `smoke:native -- --mock` 通过，模型服务为本地替身 | [日志](evidence/native-smoke.log) |
| CLI 与发布静态核对 | 构建后的 `./bin/ecoai --help`、`verify-release.mjs` 通过 | [CLI](evidence/cli-help.log)、[发布检查](evidence/release-preflight.log) |
| npm 依赖树与公告 | `npm ls --all` 退出 0；全量及生产依赖 audit 均 0 已知漏洞 | [摘要](evidence/deps.json) |
| Electron 全量回归 | normal 配置 909 项：901 通过、2 条件跳过、6 失败，完整结束，49.4 分钟；包含亮暗视觉基线通过 | [完整日志](evidence/e2e-full.log)、[失败现场](evidence/e2e-failures/) |
| Electron 失败项定向重跑 | 5 项中 2 通过、3 失败：accent 退出、内核设置通过；聊天列 10px 及两个终端前置判据重复失败。没有改断言或实现 | [日志](evidence/e2e-recheck.log) |
| 独立真实内核 Electron | kernel-session 的 6 项全部通过：Python/R 执行与报错、变量、Run 状态、配置解释器、ACP 借用内核 | [日志](evidence/kernel-e2e.log) |
| 失败项交互诊断 | 确认聊天列偏移；稳定最窄内核设置无溢出；独立 UI 进入 EcoAI 终端模式、返回会话通过 | [诊断日志](evidence/layout-probe.log)、[数据](evidence/layout/probe-result.json)、[清单](evidence/layout-qa-inventory.md) |
| 当前源码的 macOS ARM64 包 | 临时目录构建成功；包内 CLI 及 7 项应用自测通过，深度严格签名校验通过；未安装或替换现有应用 | [构建](evidence/package-local.log)、[自测](evidence/packaged-smoke.log)、[签名](evidence/codesign.log) |
| 包内 ZeroMQ 独立补验 | 使用该包的 Electron/Node，从包内解析依赖；普通及 v5 兼容 socket 创建/关闭成功，enchannel 导出加载成功 | [探针](evidence/packaged-native-probe.cjs)、[输出](evidence/packaged-zmq.log) |
| 公开科研接口真实只读查询 | OpenAlex/Crossref/GEO/SRA/UniProt 共 10 次适配器调用通过，分别覆盖检索及 DOI/编号核对；GEO 还读取 SOFT brief。没有提供密钥或私有数据 | [首批](evidence/public-services.json)、[互补查询](evidence/public-lookups.json) |

首轮测试期间同机存在另一套 DAWN 测试。有限并发复核通过只能说明首轮失败未稳定复现，不能据此断言资源竞争是唯一原因。保留首轮失败，不将复跑结果覆盖为“默认入口一次全绿”。

默认打包的 Electron 下载阶段在本机代理连接处长时间等待，本轮中止该次尝试，转用仓库已安装的同版本 Electron `43.8.4` 完成打包。该补验验证当前源码与包内依赖，不能代替全新机器联网下载的演练。产物位于 `/tmp/ecoai-audit-20261101-package-local/`，没有覆盖仓库已有 release 产物。

真实模型服务商付费请求、真实 SSH 服务器、微信/飞书生产通道、当前 HEAD 的 Windows/Linux 原生运行，以及跨机器更新与完整科研正确性均未在本轮实测。科研检索的 UI E2E 和多数 Agent E2E 采用本地服务替身；五个公开科研源另做了上表的实际网络查询。真实查询只证明此次请求成功、格式和身份核对通过，不等于所有筛选条件、全文或数据下载均验收。

## 优先问题

### A1 · P1：回退收尾依赖 ctime 精度，可能错误回退用户修改

- 位置：`src/project/checkpoints.ts:853`，相关恢复计划 `:705`，现有回归 `tests/project/checkpoints.test.ts:57`。
- 场景：Agent 一轮结束时异步扫描多个文件；用户在后面的文件被读取前改写内容，同时保留 inode、大小、mtime。当两次写入的 ctime 落在同一精度内，收尾会把用户内容误记为 Agent 的结束版本；随后回退会把原路径恢复成旧内容。
- 线上证据：[最近一次 main CI](https://github.com/Jiawang1209/EcoAI-Science/actions/runs/41210727654) 的 Ubuntu node 作业失败，现有用例期望 `USER`，实际为 `BASE`。该次 SHA 为 `d8d4c035`，与本地基线之间此实现和该测试均未改变。[失败摘录](evidence/ci-linux-failure.txt)、[作业摘要](evidence/ci-summary.json)。
- 隔离复核：本机原生 APFS 10 次均保留用户修改；显式将 ctime 量化到 1 ms、其余使用真实临时文件及生产实现时，20 次有 16 次错误恢复旧内容。这是文件系统精度模拟，不是本机原生失败；线上精确 ctime 尚未采样，不能宣称已完全确定线上根因。
- 用户内容会先移入 `.dawn/trash/rewind-*`，可找回；风险是错误归属及原路径被回退，不能描述为永久丢失。
- 建议：优先建立可复查的归属/收尾判据，无法确定时保留用户内容；在 Linux 上采集收尾前后时间与哈希，并覆盖低精度文件系统。不要仅放宽测试或反复重跑追绿。
- [探针](evidence/checkpoint-race-probe.mts)、[原生输出](evidence/checkpoint-native.log)、[显式精度模拟](evidence/checkpoint-coarse-clock.log)。

### A2 · P1：掉线期间停止或删除会话，远端内核仍会被接回

- 位置：`src/runtime/kernel.ts:495`。`stop()` 只查询活动 `sessions`，遗漏 `分离的` 记录。
- 调用链：删除/停止普通会话 → SessionManager → NativeRuntime.stop → 对话内核.收 → KernelRuntime.stop。上层挂载和监听被移除，但底层分离记录仍存在。
- 影响：该文件继续被排除在扫残留之外；服务器重连时重新建立隧道和内核通道，成为无人认领的内核。接回路径没有所属会话存在性检查；这些内核按“对话＋语言”独立拥有，并非共享租约。
- 隔离复核：通过公开 `拿 → start → 连接断了 → 收 → 接回远端` 生命周期、注入假远端传输。清理回报“收了 python、失败 []”，挂载列表为空，接回后的 attach 次数仍由 1 增至 2。没有访问真实 SSH 或启动真实远端内核。
- 建议：按会话终止 detached/接回中的资源及保护记录，并测试删除与重连的交错；离线无法确认远端停机时应如实记录待清理状态。
- [探针](evidence/remote-detached-probe.ts)、[输出](evidence/remote-detached.log)。

### A3 · P2：技能被列为可管理，但合法嵌套/旧式技能的操作失败

- 位置：`src/workbench/backend.ts:1880` 的单层目录限制；`:630` 的 `SKILL.md` 文件名限制。
- 场景：已被目录发现的 `skills/group/nested/SKILL.md` 和根目录 `legacy.md` 均显示 `mutable:true`。嵌套技能可看详情，但改档位、删除、批量修改失败；旧式技能还不能看详情和编辑标签。
- 原因：发现/运行时支持的目录形状与管理守卫不一致，UI 没有相应限制说明。
- 隔离复核使用真实临时目录、内存 SQLite 和实际工作台后端；两项批量 off 的结果为 `updated:[]`，各有失败原因。
- 建议：统一发现与管理的受支持格式和路径守卫；如保留某些格式只读，列表和按钮应显示实际能力。保持符号链接及根目录边界保护。
- [探针](evidence/skill-management-probe.mts)、[输出](evidence/skill-management.log)。

### A4 · P2：首次并发使用浏览器会留下失去管理的实例

- 位置：`src/tools/browser/session.ts:43` 的懒启动及 `:164` 的关闭。
- 场景：两段会话首次同时调用浏览器工具。两者均在全局实例尚未赋值时通过检查并执行 launch；后完成者覆盖全局引用。关闭时只关闭最后一个实例，却清空全部标签记录。
- 后端队列和租约按 sessionId 生效，调用链没有跨会话的浏览器启动锁。现有双会话浏览器测试使用顺序 await，没有覆盖首次并发启动。
- 隔离复核：以假 launch 注入的公共工具流程启动 2 实例，关闭后实例状态为 `[未关闭, 已关闭]`，登记标签为 0。未启动额外真实浏览器。
- 建议：共享一次初始化 Promise，并处理初始化期间关闭、失败重试和实例清理。
- [探针](evidence/browser-race-probe.mts)、[输出](evidence/browser-race.log)。

### A5 · P3：默认和更小窗口下，聊天列与输入卡左右缘不齐

- 位置：`src/ui/styles.css:897` 的正文宽度、`:959` 的输入区宽度，与 `use-stick-to-bottom` 的双侧滚动条占位相互作用。
- 在真实构建应用里发送并收到回复后测量：1080px 和 900px 窗口下，助手列相对 `.composer-box` 左缘为 +10px、右缘为 −10px；1400px 宽窗为 −1px/+1px。正文滚动容器的 `offsetWidth-clientWidth` 为 22px。
- 原因与样式匹配：正文额外预留双边 gutter，较窄窗口中的可用内容宽度与输入卡不同；宽窗达到最大列宽后不再产生同样偏移。不是单纯把 `.composer-box` 换成外卡选择器就能解释的 1px 边框差异。
- 建议统一正文和输入卡的列宽/滚动条预算；改动后保留默认宽度、小窗和大窗三组几何断言，不直接放宽容差。
- [尺寸数据](evidence/layout/chat-measurements.json)、[默认窗口截图](evidence/layout/chat-1080.png)、[900px 截图](evidence/layout/chat-900.png)。

## 依赖与架构评估

1. **锁文件与已安装树一致。** dependencies/devDependencies 逐键匹配；975 个依赖条目，未发现必选 peer 或当前 Node engines 冲突。`undici` 锁定 8.12.3，要求 Node ≥22.19.0，与项目最低 22.22.2 相容。其对 node-gyp 的跨主版本 override 仍需升级时回归，目前没有失效证据。
2. **原生模块有明确边界。** SQLite、PTY、ZeroMQ 等保持 external，包使用 `asar:false` 和 `npmRebuild:false` 有现有代码及分发依据。React/xterm 等 UI 库被构建进前端，列为 devDependency 本身不能直接判为包缺失。不要根据 builder 的重复依赖引用提示直接判定版本冲突。
3. **兼容补丁是维护成本。** minimatch 11 的全局覆盖依赖 postinstall 兼容补丁；当前锁定版本、补丁和测试相符。升级时需要同时审查旧 CommonJS 消费者，不能只看 audit 数字。npm audit 的零结果仅表示当前登记公告未命中。
4. **模块方向总体可辨认。** UI 经版本化协议与 IPC 访问后端，运行时、会话、持久化和内核分层，并有 UI 依赖边界扫描测试。按 esbuild 元数据检查桌面、CLI、UI 入口：495 个 TS/TSX 源文件，入口可达 483 个文件，1233 条静态值导入边。
5. **有一组静态循环。** `delivery/service.ts ↔ delivery/verify.ts` 相互导入。当前跨边界调用均在函数/方法体，未发现顶层未初始化绑定问题；作为维护建议，可将公共路径及写文件帮助函数抽出，不能据此宣称运行时已经坏掉。
6. **改动集中度偏高。** `views.tsx` 7907 行、`App.tsx` 6398 行、`backend.ts` 5748 行、`native.ts` 4541 行。技能发现和管理规则漂移已经说明这种集中度的维护代价。建议随具体修复提取服务和共享判据，保留协议边界，避免同时大规模重写。

[依赖摘要](evidence/deps.json) · [模块统计与循环](evidence/module-graph.json)。

## 功能完整度与支持边界

| 功能组 | 当前判断 | 尚需收口 |
|---|---|---|
| 首启、模型设置、普通 API 会话、流式输出 | 有实际实现及组件/集成/Electron 验证入口 | 真实供应商鉴权、模型能力和端点差异需独立验收 |
| CLI、ACP、外部 Agent | 有配置、执行、取消、部分恢复及 UI 能力区分 | API/CLI/ACP 工具与恢复能力不等同；外部真实适配器本轮未接入 |
| 本地 R/Python、Notebook、变量、产物 | 已跑真实内核、文件、图片和来源留存检查 | 退出/重启后不承诺恢复内存变量；默认路径会跳过部分机器相关用例 |
| SSH、传输、远端内核 | 实现与假服务器/隧道回归较广 | A2；真实服务器断线和长任务验收仍需要独立环境 |
| 方案、权限、取消、回退 | 有协议门、状态和广泛测试 | A1；权限门是工具层控制，不能当成操作系统沙箱 |
| 结果来源、固定副本、分析交付与重跑 | 已实现局部证据链和真实字节留存/独立进程验证 | 输入声明不证明实际读取；已有变量、网络、数据库依赖可能缺失；远端/CLI/ACP/Bot/子任务没有同等自动来源保证 |
| 文献、公开数据、Office、浏览器 | 有真实工具实现和往返测试，五个公开源的 10 次实际检索/核对调用通过 | Office 复杂模板、公式及渲染需文件级验收；未验全文/原始数据下载的全流程；A4 |
| 技能、MCP、记忆、Bot/团队 | 管理、检索、读取凭据和协作有实现 | A3；第三方技能实际执行、多 Agent 科学收益不在本次证据内 |
| 定时与恢复 | 应用运行期间调度、状态和去重已有实现 | 宿主中断仍记录 `host_interrupted`；不是可无条件继续的持久工作流 |
| 平台、安装、更新 | 三平台打包入口及更新/失败处理已存在 | 当前 HEAD 跨平台真机、安装升级、凭证交接及用户验收需按版本登记 |

来源留存的边界已写在 `docs/产物来源与留存-怎么用.md`，README 对内核重启、Windows 真机和权限范围也有明确说明；不能把这些已声明边界写成新发现的实现故障。

## 验收与维护缺口

### Electron 全量中失败的 6 项

| 场景 | 首轮失败位置 | 当前判定 |
|---|---|---|
| accent 预置色持久化 | 功能断言完成后，退出 fixture 超时 | 定向重跑 2.1 秒通过，当前未稳定复现；首轮仍保留 |
| 默认聊天列对齐 | 助手左缘与输入框相差 10px，容差 2px | 定向重跑及独立尺寸采样均确认，见 A5 |
| 最窄内核设置 | group `scrollWidth <= clientWidth` 不成立 | 保存、清空和后端回写均已通过，定向完整重跑通过；独立稳定状态两组 overflow 均为 0、文字 Range 无越界，截图控件完整可见 |
| 两个 terminal-context-return 场景 | 进入 EcoAI 模式前等待原始输出以 `$` 结尾，超时 | 重跑仍在此前置失败；独立同主路径采样输出可识别 `$`，UI 实际进入 EcoAI 模式和返回会话成功。原失败现场未能采到字节，具体原因仍未确定 |
| 上传确认/布局 | 已完成上传、下载和字节核对，随后找不到“加宽”按钮 | `App.tsx:3827` 仅在尚有窗口空间时提供按钮；用例恢复默认窄窗口后未保证该前提，后半段布局检查未跑完 |

终端提示符内存探针证明，BEL、右侧提示符或 `%` 等合法终端状态会令用例原始字节判据产生假阴性；独立 UI 采样的末尾实际为 `$`，该次进入/返回均成功。不能把某一种控制码直接说成首轮超时的根因，也不能用独立成功取消两个用例仍然失败的记录。[内存探针](evidence/terminal-ready.mts)、[输出](evidence/terminal-ready.log)、[UI 采样及结果](evidence/layout/probe-result.json)。

最窄内核设置的 [亮色](evidence/layout/settings-narrow-light.png) 与 [暗色](evidence/layout/settings-narrow-dark.png) 已目视复核，检测、输入、保存及安装提示均在面板内；[尺寸与文字范围](evidence/layout/kernel-settings-measurements.json) 显示两个 group 都没有稳定溢出。对首轮瞬时失败保留不稳定性判断，不自行认定精确时序原因。持久交互连接超时后，采用独立 Playwright 进程完成这批诊断，并显式关闭本次应用和替身服务。

这些失败不能整体压成“产品完全不可用”，也不能整体归为“都是测试问题”。本轮保持所有断言和视觉基线原样，分别核对场景及未执行范围。

### 自动化与交付入口

- **P2：发布库存按扩展名检查，遗漏架构。** `.github/workflows/release.yml:94` 只看有没有 dmg/exe/AppImage/deb。一套 Linux 架构缺包时，另一套仍可满足全部条件并宣称“四个平台的包都在”。保留已确定的部分平台也发布策略，按矩阵补架构库存判据。
- **P2：打包冒烟对 ZeroMQ 的覆盖不足。** `scripts/test-packaged.mjs:167` 调用 `listKernels`，而 `backend.ts:4407` 只是扫描 kernelspec JSON。真正动态加载 enchannel 的位置为 `kernel/channel.ts:662`。CI 仅跑 node/ui projects，所以当前检查无法独立证明包内 ZMQ socket 能初始化。这是覆盖缺口，不是已证实的 ZMQ 故障。
- 本轮已用独立探针补验当前 macOS ARM64 包的 ZeroMQ 和 enchannel 加载，但该探针尚未接入项目 CI，也未验证当前 HEAD 的 Windows/Linux 包。
- **能力台账过时。** 长期路线图第 8 节仍将 P0–P6 全部记为未开始，`docs/quality/` 尚无该计划要求的完整台账。实际开发历史有较多验收记录，但缺少统一的“能力－平台－版本－真实/mock－证据”视图；不能从旧勾选或功能数量推算完成百分比。
- **发布文档需对齐。** README 顶部仍链接 v0.0.2；`docs/打包与发布.md` 有 DAWN 安装名和旧版本示例。历史来源应保留，当前下载和安装说明应单独明确当前 EcoAI 版本。
- **性能尚未得出结论。** 构建有大 chunk 警告；已有 streaming 性能预算入口，但本轮同机并发测试环境不适合给出可信性能基线。警告本身不能证明卡顿。建议在固定条件下单独运行该预算，并保留长历史场景结果。

## 推荐推进顺序

1. 收口 A1 的 Linux 回退归属与用户修改保护，保留失败及精度差异证据。
2. 修复 A2 的 detached 会话停止/删除/重连交错，明确远端待清理状态。
3. 统一 A3 技能发现与管理能力；修复 A4 浏览器共享初始化。
4. 补包内 ZeroMQ 初始化探针和按架构的发布库存检查，继续保留测试与发布分离的既有策略。
5. 建立当前能力台账，围绕表格分析、R 绘图、SSH 长任务、Office 修改和并行任务形成固定验收切片。
6. 随这些改动拆分大文件中的责任和公共判据，再建立可信性能基线。

本次只作审查和隔离验证，未修复业务实现，未提交、推送、发布、替换已安装应用或修改正式用户配置。测试生成的已跟踪截图另存后恢复原基线，不更新视觉基线掩盖失败。审计探针使用本机仓库绝对路径；在其他机器复现时需先调整 import 路径及已有解释器路径。
