<div align="center">

<img src="packaging/brand/ecoai-logo.png" width="280" alt="EcoAI 三叶 Logo" />

# EcoAI-Science

**面向生态学研究的本地 AI-Agent 工作台**

**简体中文** · [English](README.en.md)

把研究问题、数据、R / Python、文献与分析结果连接在同一个工作空间。

[下载最新发布](https://github.com/Jiawang1209/EcoAI-Science/releases/latest) · [从源码运行](#从源码运行) · [使用文档](#使用文档) · [DAWN-Science](https://github.com/Jiawang1209/DAWN-Science)

</div>

![EcoAI-Science App 主页](docs/images/ecoai-home.png)

## EcoAI 是什么

EcoAI-Science（简称 EcoAI）是一款面向生态学研究的本地 AI-Agent 工作台。它把自然语言对话、代码执行、Notebook、文件管理、文献阅读和结果交付放在一个桌面应用中，帮助研究人员从“我想研究什么”，走到“结果是怎样得到的”。

你可以与 Agent 讨论分析思路，让它在本地或 SSH 服务器上使用 R / Python 处理数据、绘图和运行脚本，也可以随时打开代码、查看输出、接管终端，并整理可供合作者检查和重跑的文件。

**EcoAI 借鉴并基于 DAWN-Science 的代码与设计发展，是 DAWN-Science 的姐妹产品。** 两者共享科研工作台的技术基础；EcoAI 聚焦生态学研究场景，围绕生态数据分析、科研绘图、文献证据与分析交付组织使用体验。项目保留原有开发历史与来源记录。

## 为什么选择 EcoAI

- **围绕研究过程工作。** 问题讨论、分析方案、实际计算、结果查看和文件交付在同一工作区衔接，减少在聊天工具、脚本编辑器和文件夹之间来回切换。
- **R 与 Python 共处一个工作台。** 使用你配置的解释器和 Jupyter 内核，连续执行代码、保留运行中的变量，并通过 Notebook 查看和手动运行代码单元。
- **本地优先，数据由你管理。** 项目对应自己的文件夹，会话、设置和执行记录存放在本机；服务器文件通过 SSH 管理。使用在线模型或科研检索时，相关请求仍会发送到所选服务。
- **过程可以检查。** 对话中能看到工具调用、代码、运行输出和生成文件；已有文件变更观察、执行记录与独立交付验证，便于发现问题和复查结果。
- **模型与工具可以选择。** 可配置不同模型服务，也能接入已有的 Claude Code / Codex 等外部运行时，并按需要启用 MCP、技能和工具插件。MCP 支持结果保留、独立取消和响应续传，详见[调用与连接恢复](docs/mcp.md)。

## 可以做什么

| 能力 | 你可以怎样使用 |
|---|---|
| 分析讨论与方案 | 围绕研究设计、变量、样本与统计方法讨论，使用“先出方案”在执行前审阅分析步骤 |
| R / Python 数据分析 | 读取表格、整理数据、执行统计与建模代码，查看输出，并继续使用同一运行中内核 |
| 科研绘图 | 用自己的数据生成图表，查看图片和脚本；可通过配置的 MLAI-science 案例库寻找绘图与分析参考 |
| Notebook 与终端 | 查看代码单元、手动执行、导出 Notebook；在原 Shell 与 EcoAI Agent 模式之间切换 |
| SSH 科研工作区 | 连接服务器，管理远端文件、运行命令、使用已安装的解释器，并上传或下载文件与目录 |
| 文献检索 | 通过 OpenAlex / Crossref 检索题录、核对 DOI 元数据，保存实际查询到的文献清单 |
| 多篇论文对照 | 阅读可提取文字的 PDF，记录物理页码和短摘，对照设计、样本量、方法与结论，整理 Excel 和 Markdown |
| 公开科研数据查询 | 通过 GEO、NCBI SRA、UniProt 查询记录、核验编号并保存清单；UniProt 支持所选记录的 FASTA 保存 |
| 成果来源与版本保留 | 查看已记录的代码、输入声明及环境；保留选定结果的固定副本，原文件变化后仍可查看旧版本 |
| 分析结果交付 | 从整个项目或留存版本显式选文件，沿用分步脚本生成分析报告与调用说明；可另行启动独立进程验证 |
| Office 与文件预览 | 使用 Word、Excel、PowerPoint、PDF 工具，预览 Markdown 相对图片与脚本链接、表格、PDF 和其他工作文件 |
| 工作台状态与导航 | 切换最近或默认目录，直接打开终端，查看当前模型、R/Python、已启用扩展及快捷键速查 |
| 科研流水线与批量 | 按已确认路线固定执行数据核查、分析与独立审阅，绑定实际文件版本；批量最多两项并发，显式恢复中断并派生复用已验收项，查看重跑原因与审阅预算预留 |
| 多 Agent 与专业 Bot | 后台委派、续发与中断；可冻结父对话正文交接，在团队面板查看运行状态、背景来源和原子任务过程；普通子任务、团队与 Bot 共用并发管理 |
| 委派预算与运行解释 | 在团队面板设置父会话的累计轮次、总历时及 token 限额；查看实际阶段、产物锁等待、已结算用量和关键历史，重开保留消费记录 |
| 任务契约与宿主验收 | 冻结委派的输入/输出声明及工具范围，核对正式提交、实际工具证据及内容版本；团队面板区分验收通过、阻塞和无效回执，显示已执行的宿主检查 |
| 科研条件与批准执行 | 在团队面板确认方法、单位、缺失值和核验要求；先只读生成可调整方案，采纳后冻结任务/模型/权限和输入版本，按真实依赖执行并验收；缺失信息阻止执行，中断后明确恢复 |
| 技能、记忆与连接器 | 管理可复用技能，搜索、预览并按固定提交安装[公开 GitHub 技能](docs/skills.md)，确认长期记忆，接入 MCP 服务和浏览器工具 |
| 定时任务与远程助理 | 在应用运行期间按计划启动任务；按需配置微信 / 飞书通道查看进展并继续交流 |

生态学研究中，EcoAI 可协助整理样方和观测表格、探索环境梯度与响应变量、编写群落或多样性分析代码、制作科研图表，以及比较论文中的研究设计。具体方法由研究问题、数据条件与所配置的 R / Python 软件包决定。

## 一个典型的研究过程

1. **打开项目文件夹。** 保留原始数据，用 `@` 引用相关表格、脚本或研究材料。
2. **说明研究问题。** 告诉 EcoAI 研究对象、变量、重复单位与希望获得的结果；需要时先生成方案。
3. **执行与查看。** 在已配置的 R / Python 内核或服务器中运行代码，检查日志、图表、Notebook 与实际文件。
4. **调整与复核。** 修改分析步骤、接管终端或手动运行代码，核对统计前提与结果解释。
5. **整理交付。** 导出脚本和说明，对所选结果进行独立验证，留下便于自己或合作者继续工作的材料。

例如：

> 先阅读这个样方数据表，说明缺失值、采样层级和重复单位。围绕群落组成与环境梯度的关系提出分析方案，等我确认后再运行。

> 比较这几篇论文的实验设计、独立样本量和主要结论。每项事实注明 PDF 页码，缺失的信息不要补猜，最后整理成论文对照表。

## 安装与准备

从 [EcoAI-Science Releases](https://github.com/Jiawang1209/EcoAI-Science/releases) 查看可用安装包。项目处于 **0.0.x 早期开发阶段**，具体平台和架构以当次发布附件为准。

| 平台 | 安装方式与当前边界 |
|---|---|
| macOS | 打开 `.dmg`，拖入 Applications。当前使用 ad-hoc 签名，尚无 Developer ID 公证；首次打开可能需要在“隐私与安全性”中允许 |
| Windows | 使用安装器或便携版；可能出现 SmartScreen 提示。仍需 Windows 真机验收，不能把生成安装包等同于已验证兼容 |
| Linux | 使用对应架构的 AppImage 或 `.deb`；具体系统依赖见[打包与发布](docs/打包与发布.md) |

首次启动通过四张居中卡片依次介绍 EcoAI、主要功能、API 连接和可选的 Python/R 计算环境，背景界面虚化。向导可切换中文或 English，并沿用到工作台。默认选择 DeepSeek；切换服务商自动填入目录地址，也可手填 URL、模型和协议，并在保存前测试连通。解释器可检测或手填路径，配置失败在卡片内提示；两项配置都可稍后到设置中补充。已完成或跳过设置的用户不会重复看到介绍。

First launch introduces EcoAI through four centered cards: welcome, features, AI connection, and optional Python/R setup. Choose 中文 or English; the workbench keeps that preference. Provider URLs fill automatically, custom endpoints support model and protocol selection, and you can test connectivity before saving. Interpreter setup is optional, with errors shown in the guide. Both configurations can be completed later in Settings.

完成引导后进入首页，可以查看项目、最近会话及远端工作区地址，直接新建对话、打开或新建项目、进入工作台，或选择会话/本地终端模式。返回首页保留草稿和运行状态；从引导切换语言也保留工作台状态。远端会话可从首页继续，在会话内打开终端后，Normal Shell 与 EcoAI 模式共享原会话、SSH 连接、目录和导出变量；返回会话只解除终端呈现，运行中的任务继续。详见 [CLI 说明](docs/CLI.md)。

After onboarding, Home lists projects, recent conversations, and remote workspace addresses. Start a conversation, open or create a project, or enter the conversation/local terminal workspace. Returning Home and changing language preserve workspace state. In a remote conversation, open its terminal to share the original conversation, SSH connection, directory, and exported environment between Normal Shell and EcoAI mode. Returning to the conversation detaches the terminal presentation while active work continues; see [CLI usage](docs/CLI.md).

终端模式支持先连服务器再创建会话。点击 **SSH** 或在本地 Shell 运行 `ecoai ssh [服务器名]`，确认服务器后在新标签里切换目录，进入 EcoAI 模式时再创建 AI 任务。具体操作见 [CLI 说明](docs/CLI.md#从终端连接-ssh-服务器)。

In Terminal mode, select **SSH** or run `ecoai ssh [server name]` in the local shell. Confirm a server, choose a directory in the new tab, then enter EcoAI mode to start a task in that shell.

新建项目可先查看保存路径和科研目录预览，目录已存在时保留原文件并提示打开项目。首页支持收藏、显示名称和说明；项目说明仅用于显示，不发送给 AI。工作台项目菜单可打开信息卡，查看目录和最近会话。修改显示名称不会重命名文件夹。

New projects show the destination and optional research folder preview before creation. Existing folders are preserved and can be opened as projects. Home supports favorites, display names, and descriptions; descriptions stay out of AI context. Open project information from the workbench project menu to view its folder and recent conversations. Changing a display name does not rename the folder.

在「设置 → 内核」或导航栏的环境页，可检测并明确选择 uv、pixi、Conda、Mamba、Node.js、npm 和 Git；检测不会自动保存或安装。工具用于 AI 本地命令与新开的本地终端，已有终端保留原环境。R/Python 解释器独立配置，不影响纯对话；Node.js 选择不替换应用内置运行时。

Use Settings → Kernels or the navigation guide to detect and explicitly select uv, pixi, Conda, Mamba, Node.js, npm, and Git. Detection does not save choices or install tools. Choices apply to AI local commands and new local terminals; existing terminals retain their environment. R/Python interpreter choices are separate and optional for chat; selecting Node.js preserves the bundled application runtime.

完整代码块可点「在旁边编辑」，脚本预览可点「编辑脚本」，在原对话旁修改代码。编辑区支持 Python/R 高亮、缩进、离线补全、查找、折叠与换行；全文或选区可在当前会话内核运行，运行不自动保存。保存已有文件时会检查外部修改；冲突保留草稿，明确重读后才替换。支持本地及 SSH 脚本，远端原子覆盖需服务器提供相应扩展。草稿在同一应用窗口内保留，不承诺重启恢复。

Choose Edit beside from a complete code block or Edit script from a preview. The side editor supports Python/R highlighting, indentation, local completion, search, folding, and wrapping. Execute a full draft or selection in the current conversation kernel without saving automatically. Saves detect external changes and keep conflicting drafts until you explicitly reload. Local and SSH scripts are supported; atomic remote replacement requires the server extension. Drafts remain within the current application window and are not promised across restarts.

在原生对话中打开脚本编辑器后，会话会持续关联该脚本。每次发送附上当前完整草稿；“带入对话”还会标明选区。AI 代码回复可先查看差异，再应用回原草稿并撤销；保存和运行仍需单独操作。关闭编辑器后可从会话顶栏返回，或在编辑器中结束联动。草稿已改变、请求过期或语言不匹配时会阻止应用。

Opening a script editor in a native conversation connects that script to the conversation. Each message carries the current full draft; selection handoff also identifies the selected range. Review an AI reply's diff before applying it to the original draft, with undo available. Save and run remain separate actions. Return from the conversation header after closing the editor, or end the connection from the editor. Changed drafts, expired requests, and mismatched languages block application.

内核输出的 PNG、JPEG 和 SVG 可点击放大，在实际尺寸与适应窗口之间切换，并导出原图。脚本结果区汇集当前会话的图形历史，支持前后切换、历史列表和绘图代码查看；选中旧图后会保持该图，选回最新一张后继续跟随新结果。对话和 Notebook 共用图片预览。

Click a kernel PNG, JPEG, or SVG to enlarge it, switch between original size and fit to window, or export the original image. Script results include conversation figure history with navigation, a history list, and plotting code. Selecting an older figure pins it; selecting the latest resumes following new output. Conversation and Notebook images share the viewer.

侧栏和右侧面板随窗口宽度协调变化，拖动或键盘调整的比例可在重载、重启后恢复；临时缩窄窗口不覆盖偏好。顶栏箭头返回首页并保留草稿，品牌按钮回到新任务入口。关闭页签保留会话与草稿；归档需要明确选择。

The sidebar and right panel adapt together as the window changes. Drag or use the keyboard to save preferred proportions; temporary window constraints do not overwrite them. The header arrow returns Home with drafts preserved, while the brand opens the new task entry. Closing a tab keeps its conversation and draft; archiving remains an explicit action.

桌面安装包自带应用运行时，日常使用不要求另装 Node.js。按功能准备外部环境：

| 使用场景 | 需要准备 |
|---|---|
| 模型对话 | 在首次设置或设置页选择模型服务并填写相应凭证 |
| Python 计算 | Python 3、`ipykernel`，以及研究所需的软件包 |
| R 计算 | R、`IRkernel`，以及研究所需的软件包 |
| SSH 工作区 | 服务器 SSH 访问权限；运行 Python / R 时，服务器仍需相应解释器、内核与软件包 |
| 外部 Agent | 对应 CLI 或 ACP 适配器及其自己的认证配置 |
| 案例检索 | 单独配置 MLAI-science MCP 服务 |

## 从源码运行

需要 Node.js 22.22.2+（22.x）、24.15.0+（24.x）或 26+ 与 npm。Linux 上部分原生模块还需要编译工具和 Python，详见[打包文档](docs/打包与发布.md)。

```bash
git clone https://github.com/Jiawang1209/EcoAI-Science.git
cd EcoAI-Science
npm ci
npm run app
```

首次启动可在界面中配置模型与解释器，无需先把真实凭证写进仓库。

常用开发命令：

```bash
npm run dev:mock       # 隔离数据目录，真实应用链路与确定性模型替身
npm run typecheck     # 类型检查
npm test -- --project node --project ui --maxWorkers=4 # 单元与组件/本地集成
npm test -- --project kernel --maxWorkers=1           # 再单独运行真实内核集成
npm run build         # 构建桌面主进程、CLI 与界面
npm run test:e2e      # 构建后运行 Electron 测试
npm run dist          # 为当前平台打包到 release/
```

真实内核组需要本机解释器和 kernelspec；条件跳过应单列。本轮混合 project 曾出现 worker 等待，以上按项目分开运行的完整结果与诊断见[验收记录](docs/reviews/2026-11-01-audit-remediation/README.md)。

命令行 Agent：

```bash
npm run build:cli
./bin/ecoai --help
./bin/ecoai
```

为兼容已有项目，内部协议、`.dawn` 工作区目录、`DAWN_*` 环境变量和原 `dawn` 命令别名继续保留。打包版沿用既有数据目录，品牌替换不会自动搬移或清理历史会话与配置。CLI 配置方式见 [CLI 文档](docs/CLI.md)。

当前源码和平台的验证范围见 [能力与验收台账](docs/quality/capability-ledger-2026-11-01.md)。源码可能领先已发布安装包，请按台账中的版本和证据判断。

## 能力边界

- **本地工作台不代表离线模型。** 是否联网取决于你选择的模型、检索服务和工具；发送给服务的内容取决于当前任务与工具调用。
- **内核保持运行时，变量可以跨代码单元和会话使用。** 应用退出、内核退出或机器重启后，不承诺自动恢复内存中的变量。
- **工具权限控制不等同于操作系统沙箱。** 执行范围仍需要结合工作目录、账户权限和实际工具判断。
- **API、外部 CLI 和 ACP 的能力不同。** 内置科研插件不会自动为外部运行时增加同样的工具。
- **文献索引不等于全文证据。** 扫描 PDF 不承诺 OCR；元数据查询也不等于已下载或分析原始科研数据。
- **测试、来源记录与科学正确性分别判断。** 已保存副本及来源记录只证明其记录范围，完整输入/变量依赖仍可能缺失；代码成功运行或文件通过比较，不能替代研究者对实验设计、统计方法与结论的审查。

## 使用文档

| 文档 | 内容 |
|---|---|
| [产物来源与留存](docs/产物来源与留存-怎么用.md) | 保留结果版本、查看来源、Markdown 与分步脚本交付 |
| [文献调研](docs/文献调研-怎么用.md) | 多论文精读、证据与对照表 |
| [科研文献](docs/科研文献-怎么用.md) | OpenAlex / Crossref 检索与清单保存 |
| [科研数据](docs/科研数据-怎么用.md) | GEO / SRA / UniProt 查询与保存 |
| [案例与绘图](docs/照着文献画图-怎么装.md) | 配置 MLAI-science 案例检索 |
| [CLI](docs/CLI.md) | 命令行 Agent、配置与历史恢复 |
| [打包与发布](docs/打包与发布.md) | 安装包、平台依赖与发布流程 |
| [项目约定](CLAUDE.md) | 开发入口与验证规则 |
| [开发历史](docs/DEVELOPMENT_HISTORY.md) | 功能变更与验证记录 |

部分历史文档沿用 DAWN 名称，保留其原始设计与开发背景；当前项目与完整品牌名称为 EcoAI-Science，简称 EcoAI。

## Logo 与品牌资源

本项目使用作者提供、经细化后适配应用的 EcoAI 三叶 Logo。完整标识保留三片绿叶、金色弧线和 EcoAI 字样；App 内的小尺寸图标使用三叶标识，顶栏显示完整名称 **EcoAI-Science**。

[完整 Logo（透明 PNG）](packaging/brand/ecoai-logo.png) · [三叶标识（透明 PNG）](packaging/brand/ecoai-mark.png) · [App 图标](packaging/icon.png) · [资源来源与生成说明](packaging/brand/README.md)

## 技术基础与致谢

EcoAI 采用 TypeScript / Node.js、Electron、React / Vite、SQLite、Jupyter 协议、SSH 与 MCP 构建。模型和 Agent 能力建立在 `pi` 运行依赖之上。

感谢 [DAWN-Science](https://github.com/Jiawang1209/DAWN-Science) 提供代码与设计基础。EcoAI 作为其面向生态学研究的姐妹产品，继续保留来源、原有贡献与开发历史。其他设计参考见 [参考项目说明](docs/REFERENCES.md)。

## 许可证

[AGPL-3.0-or-later](LICENSE)。使用、修改和分发时，请保留原有版权、许可证与来源说明，并遵守相应开源义务。

## 会话目标

原生 API 主会话可用 `/goal 目标与验收要求` 启动持续目标。目标面板展示任务清单和复核状态，支持暂停、编辑、恢复和清除。重启后的目标需明确恢复执行。

提交完成时由当前模型发起独立的无工具复核。复核使用现有执行证据，对需要补验的地方给出返修项；自动继续沿用当前会话已授予的权限。
