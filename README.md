<div align="center">

<img src="packaging/brand/ecoai-logo.png" width="225" alt="EcoAI-Science">

# EcoAI-Science v1.0.4

**面向生态学研究的本地开源工作台，支持 R、Python 和多智能体协作。**

从野外样方记录到群落分析，在同一项目里读论文、运行脚本，沿着图表回查代码和数据。

[English](README.en.md) · [官网预览](website/) · [下载桌面版](https://github.com/Jiawang1209/EcoAI-Science/releases) · [快速开始](website/guide/start.md) · [使用手册](website/guide/index.md) · [科研示例](website/guide/biomass.md)

</div>

![EcoAI-Science 实机界面，左侧为项目，中间为研究会话，右侧为文件和图表预览](website/assets/workbench.png)

*EcoAI 实机截图。草地生物量使用模拟样方数据，模型回复为演示预设。文档版本可能领先安装包，下载时请核对发行页。*

## 第一次使用，先核对一个算得清的结果

1. [安装桌面版](https://github.com/Jiawang1209/EcoAI-Science/releases)，通过首次引导或「设置 → 模型服务」连接模型。
2. 将[练习目录](website/examples/biomass/)中的两个 CSV 复制到新文件夹。在首页选择「打开项目」，选中这个文件夹。
3. 检查工作目录、工具权限和解释器，在会话中发送以下任务。

> 用 Python 读取 plots-a.csv，用 R 读取 plots-b.csv。分别统计 biomass 列的有效数、缺失数和平均生物量，单位为 g/m²。跳过 NA，保留真实零值。原表保持不变，另存两份脚本和结果表。

A 组有 2 条有效记录，均值为 **15 g/m²**。B 组有 4 条，均值为 **21 g/m²**。如果 A 组算出 10，先看缺失值有没有计入分母。[查看计算过程和参考脚本](website/guide/biomass.md)

## 按研究任务使用 EcoAI

| 你想做什么 | 在工作台里怎么做 |
| --- | --- |
| [跟踪多步研究任务](website/guide/goals.md) | 在会话中核对任务清单，用 `/goal` 写清交付物和验收条件，暂停后可继续。 |
| [检查一段分析代码](website/guide/ide.md) | 从会话打开脚本，修改并运行选区。内核运行期间，可以在[笔记本](website/guide/notebook.md)里继续检查变量。 |
| [核对一条文献引用](website/guide/reading.md) | 选中 PDF 原文，把引文和页码带回会话，再回到原页核对数字、单位和研究条件。 |
| [安排多位成员协作](website/guide/team.md) | 在「团队」坞生成安排，回到会话的方案卡批准。跟踪并行执行、退回和复审，在原会话查看汇总。 |
| [交付可复查的结果](website/guide/results.md) | 查看执行记录，保留文件版本，整理分析脚本、图表和说明。 |
| [使用服务器计算](website/guide/remote.md) | 打开 SSH 项目，选择远端解释器，让计算在数据所在的服务器上运行。 |

**四角色科研协作**　Planner 根据依赖安排一条或两条分支。用户批准后，Orchestrator 调度 Worker，Reviewer 分支审阅并可要求返工。各角色默认沿用当前会话的模型，也可以单独指定。此流程中的隔离代码执行目前依赖 macOS 进程沙箱。

原生 API 主会话可用 `/goal 目标与验收要求` 启动持续目标。目标面板展示任务清单和复核状态，支持暂停、编辑、恢复和清除。重启后的目标需明确恢复执行。

提交完成时由当前模型发起独立的无工具复核。复核使用现有执行证据，对需要补验的地方给出返修项；自动继续沿用当前会话已授予的权限。

## 运行环境和数据

- 桌面版无需单独安装 Node.js。按[发行页](https://github.com/Jiawang1209/EcoAI-Science/releases)列出的系统、处理器架构和签名说明选择安装包。
- 使用笔记本或从编辑器运行代码时，在对应环境安装 `ipykernel` 或 `IRkernel`。远端计算需要在服务器上准备相应环境。
- 本地项目的文件保存在本机。使用外部模型和在线工具时，消息、附件内容或工具结果可能发给相关服务。处理受限数据前，先检查[模型与权限](website/guide/models.md)。
- 使用 Claude Code、Codex 等外部运行时时，请单独配置对应的 CLI 或 ACP 适配器与认证。案例检索需要另行配置 MLAI-science MCP 服务。

## 从样方记录到群落分析

比较群落多样性前，先核对样方面积、调查日期、重复测量和物种名称。未调查与调查后未发现要分开记录。在[研究项目](website/guide/projects.md)中分开存放原表、清洗脚本和派生结果，再用[流水线](website/guide/pipeline.md)复算受变更影响的步骤。

## 从源码运行

使用 Node.js 22.22.2 及以上的 22.x、24.15.0 及以上的 24.x，或 26 及以上版本。

```sh
git clone https://github.com/Jiawang1209/EcoAI-Science.git
cd EcoAI-Science
npm ci
npm run app
```

用 `npm run dev:mock` 启动隔离的模拟模型会话，用 `npm test` 运行自动化测试，用 `npm run test:e2e` 验证桌面流程。

[官网与手册源码](website/README.md) · [终端与 CLI](docs/CLI.md) · [Skills](docs/skills.md) · [MCP](docs/mcp.md) · [反馈问题](https://github.com/Jiawang1209/EcoAI-Science/issues)

## 桌面与终端操作

完成引导后进入首页，可以查看项目、最近会话及远端工作区地址，直接新建对话、打开或新建项目、进入工作台，或选择会话/本地终端模式。返回首页保留草稿和运行状态；从引导切换语言也保留工作台状态。远端会话可从首页继续，在会话内打开终端后，Normal Shell 与 EcoAI 模式共享原会话、SSH 连接、目录和导出变量；返回会话只解除终端呈现，运行中的任务继续。详见 [CLI 说明](docs/CLI.md)。

终端模式支持先连服务器再创建会话。点击 **SSH** 或在本地 Shell 运行 `ecoai ssh [服务器名]`，确认服务器后在新标签里切换目录，进入 EcoAI 模式时再创建 AI 任务。具体操作见 [CLI 说明](docs/CLI.md#从终端连接-ssh-服务器)。

新建项目可先查看保存路径和科研目录预览，目录已存在时保留原文件并提示打开项目。首页支持收藏、显示名称和说明；项目说明仅用于显示，不发送给 AI。工作台项目菜单可打开信息卡，查看目录和最近会话。修改显示名称不会重命名文件夹。

在「设置 → 内核」或导航栏的环境页，可检测并明确选择 uv、pixi、Conda、Mamba、Node.js、npm 和 Git；检测不会自动保存或安装。工具用于 AI 本地命令与新开的本地终端，已有终端保留原环境。R/Python 解释器独立配置，不影响纯对话；Node.js 选择不替换应用内置运行时。

### 在会话中编辑代码与核对图形

完整代码块可点「在旁边编辑」，脚本预览可点「编辑脚本」，在原对话旁修改代码。编辑区支持 Python/R 高亮、缩进、离线补全、查找、折叠与换行；全文或选区可在当前会话内核运行，运行不自动保存。保存已有文件时会检查外部修改；冲突保留草稿，明确重读后才替换。支持本地及 SSH 脚本，远端原子覆盖需服务器提供相应扩展。草稿在同一应用窗口内保留，不承诺重启恢复。

在原生对话中打开脚本编辑器后，会话会持续关联该脚本。每次发送附上当前完整草稿；“带入对话”还会标明选区。AI 代码回复可先查看差异，再应用回原草稿并撤销；保存和运行仍需单独操作。关闭编辑器后可从会话顶栏返回，或在编辑器中结束联动。草稿已改变、请求过期或语言不匹配时会阻止应用。

内核输出的 PNG、JPEG 和 SVG 可点击放大，在实际尺寸与适应窗口之间切换，并导出原图。脚本结果区汇集当前会话的图形历史，支持前后切换、历史列表和绘图代码查看；选中旧图后会保持该图，选回最新一张后继续跟随新结果。对话和 Notebook 共用图片预览。

侧栏和右侧面板随窗口宽度协调变化，拖动或键盘调整的比例可在重载、重启后恢复；临时缩窄窗口不覆盖偏好。顶栏箭头返回首页并保留草稿，品牌按钮回到新任务入口。关闭页签保留会话与草稿；归档需要明确选择。

### 命令行与兼容性

```bash
npm run build:cli
./bin/ecoai --help
./bin/ecoai
```

为兼容已有项目，内部协议、`.dawn` 工作区目录、`DAWN_*` 环境变量和原 `dawn` 命令别名继续保留。打包版沿用既有数据目录，品牌替换不会自动搬移或清理历史会话与配置。CLI 配置方式见 [CLI 文档](docs/CLI.md)。

历史版本的验证范围见 [能力与验收台账](docs/quality/capability-ledger-2026-11-01.md)。源码可能领先已发布安装包，请按台账中的版本和证据判断。

完整的内核测试需要本机解释器和 kernelspec。可分开运行 `npm test -- --project node --project ui --maxWorkers=4` 和 `npm test -- --project kernel --maxWorkers=1`。历史测试结果见[验收记录](docs/reviews/2026-11-01-audit-remediation/README.md)。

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

EcoAI 采用 TypeScript / Node.js、Electron、React / Vite、SQLite、Jupyter 协议、SSH 与 MCP 构建。模型和 Agent 能力建立在 [pi](https://github.com/earendil-works/pi) 运行依赖之上。

感谢 [DAWN-Science](https://github.com/Jiawang1209/DAWN-Science) 提供代码与设计基础。EcoAI 作为其面向生态学研究的姐妹产品，继续保留来源、原有贡献与开发历史。其他设计参考见 [参考项目说明](docs/REFERENCES.md)。

## 许可证

[AGPL-3.0-or-later](LICENSE)。使用、修改和分发时，请保留原有版权、许可证与来源说明，并遵守相应开源义务。
