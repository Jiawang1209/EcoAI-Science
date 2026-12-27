# EcoAI-Science 官网与手册

[中文使用手册](guide/index.md) · [英文快速开始](guide/quickstart-en.md) · [样地练习](examples/biomass/)

官网和手册按 [VERSION](VERSION) 中指定的桌面版本编写，可以在发布前预览。网站独立构建，只需要 Node.js 22.22.2 或兼容的较新版本及 npm。阅读网站无需启动 Electron，也不需要模型密钥。

![EcoAI-Science 官网首页预览](assets/homepage.png)

## 在本机预览

在仓库根目录运行以下命令。

```sh
npm --prefix website ci --ignore-scripts
npm --prefix website test
npm --prefix website run preview
```

浏览器打开 `http://127.0.0.1:4173/EcoAI-Science/`。预览服务只监听本机，按 Ctrl+C 退出。需要换端口时设置 `PORT`。直接打开构建后的 `website/dist/index.html` 也可以离线阅读、搜索和下载练习包。外部发行页和代码仓库需要联网。

浏览器回归测试复用仓库根目录的 Playwright。开发环境已在根目录安装依赖后，运行以下命令。

```sh
npx playwright install chromium
npm --prefix website run test:browser
```

## 更新内容

- 修改 `guide/` 中的 Markdown。新增中文章节时，在 [目录](guide/index.md) 的分组中加入相对链接，并在 `src/icons.mjs` 添加同名导航图标。网站导航、上一篇与下一篇、章节搜索索引据此生成。
- 截图放在 `assets/`，使用隔离的演示项目和合成数据。检查项目名、用户名、会话文本、终端路径和凭据。新增文件需显式列入 `scripts/build.mjs`。
- 更新文档版本时，用对应版本的隔离构建重新截取亮色和深色工作台、脚本绘图和 PDF 阅读界面。逐张核对右下角的版本号，修改 `website/VERSION` 不会更新图片。构建网站后，同步更新本页的 `assets/homepage.png` 预览。
- 官网示例使用 [两组模拟样地数据](examples/biomass/)。改动数据时同步修订教学简报、参考表、示例算式、正文和首页交互。使用练习目录的副本运行参考脚本。
- 模板放在 `src/`，站内路径相对于当前页面。`npm --prefix website run build` 会重建 `website/dist/`。不要在生成目录里手改内容。
- 准备新版文档时，将 `website/VERSION` 写成不带 `v` 的版本号，同步更新根目录中英文 README 标题、手册目录、快速开始和常见问题。运行 `npm --prefix website test` 核对版本。桌面端的 `release:tag` 命令只更新应用清单与锁文件、提交并打标签，不改动文档版本。
- 发布前核对平台、签名、模型配置与团队执行限制。下载按钮始终指向正式发行页。

## 复算和更新演示

在安装了 Python 3 和 R 的环境中运行 `npm --prefix website run test:exercise`。测试在临时目录里核对均值、零值和缺测，可用 `ECOAI_TEST_KERNEL_PYTHON` 和 `ECOAI_TEST_RSCRIPT` 指定解释器。

从仓库根目录用装有 ReportLab 的 Python 运行 `python3 website/scripts/field-note.py` 可重建教学简报。更换截图前请核对[演示数据与实机来源](assets/README.md)。

## GitHub Pages 工作流

[网站工作流](../.github/workflows/pages.yml)与桌面应用的发布流程分开。拉取请求只做网站构建和检查。推送、合并与桌面应用标签均不会自动部署网站。

需要单独发布网站时，先确认公开范围、安装包和版本信息。在仓库的 **Settings → Pages** 中选择 **GitHub Actions**，并将 `github-pages` 环境限制为 `main`。仅在明确决定发布后，从 **Actions → EcoAI-Science Pages → Run workflow** 手动选择 `main`。检查通过后只上传 `website/dist/`。

以工作流返回的实际网址为准。中英文 README 的「官网预览」在仓库内打开本目录，在网站和离线版中返回首页。首次部署后，先确认首页和手册地址均可访问，再把 README 页首的预览及手册入口改为正式网址。默认项目路径为 `https://jiawang1209.github.io/EcoAI-Science/`。如果使用自定义域名，请一并更新 `src/frame.mjs` 中的 `site`，以便离线构建把站内链接转回相对路径。首次发布后核验项目子路径、手机菜单、手册搜索、图像预览、练习包及发行页链接，再更新对外入口。
