# F14ad 输入栏同排与窄宽标签

状态：5次分步提交以`e8f3823a`合本地main并复验；合并树`20d52c0e`与分支`f0186cf7`一致。基线`31787cc1`，分支`codex/composer-single-row`；固定参考DAWN `f8f0caab`，关联来源`6c4253ee`。

## 实现与边界

本仓原本有自适应同排和主侧行数同步，不是所有宽度固定两行。实际缺口是开脚本编辑器后，中等主区仍被600px默认回退强制分排，且未接入参考的窄宽权限/上下文视觉文字适配。

生产仅3文件7增5删：上下文数字包span；权限短名包span并用同一短名作显式ARIA名称；底栏模型组flex-basis为0，440px以下隐藏两类视觉文字并收窄权限间距，原默认回退阈值由600px降至320px。保留本仓data-follow-main同步、440px以下侧栏退回分组、360px以下多配置/status换行和5rem模型按钮保护，没有替换整份CSS。菜单/权限/模型/发送实现、协议、品牌和草稿存储不改。

## 实际证据

外部证据根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ad/`。

- 基线3文件40项UI通过（2.83s），绿色同组40项通过；相关15文件147项通过（4.92s）。类型、完整Electron/CLI/UI构建、凭据扫描通过，保留原direct-eval/大chunk提示。独立只读复核生产及测试修正均无阻塞P0/P1/P2。
- 新真实Electron两例旧版皆失败（7.91s）：侧编辑器打开后，1600px窗口原本同排，1280/1080px六控制中心差44px；280px实际侧栏中权限和上下文文字未隐藏。旧版无横向溢出不等于已满足同排需求。首轮用body变量设置宽度被真实布局覆盖成421px，单列`desktop-initial-red-421`；最终改为原ACP测试相同的aside宽/maxWidth方式，并明确断言实际280px（内部footer232px）才计作280验收。
- 绿色新两例通过（7.03s）：六控制同排、边界/最小点击区和模型/权限菜单；窄宽完整可访问名称、权限/上下文菜单、草稿与暗色均通过。原图/trace及`red-summary.json`、`green-summary.json`保留；未作Python/R执行，代码只作为实际回复打开编辑器，推理为localhost确定性提供器。
- 完整相关真实桌面最终29项通过：包括新2例、原280px ACP模型/推理/会话配置、输入尺寸/换行、主侧菜单与8组窗口/面板宽度、附件/文件/图片流程。`regression-summary.json`核对正常退出和所有fixture/外层根清理。截图已实际检查，无快照更新。

## 旧拖动脚本调查

初次完整组28通过/1失败：旧测试在1180px窗口仍精确要求480px，而公开separator上限436；未改的main上单独复现同样的480/393失败（`legacy-baseline-red`），不能归因本次CSS。

按公开ARIA夹取target后，临时trusted指针探针发现pointerdown落到body；两次测量间拖柄仍随body的grid-template-columns动画移动。仅等innerWidth/两帧不足。最终等真实两帧及getAnimations.finished，再量位置、真实鼠标steps8、等dragging确认事件生效，抬手后精确等目标及动画结束才核对fit。单例通过10.6s，原8组宽度、菜单、非溢出和草稿断言全保留；新几何测试也等待真实动画。没有关动画、伪造store/响应或扩大时限。中间clamp/命中/无pointerdown/移动目标诊断按目录保留，临时DOM探针未提交。

实际平台macOS arm64，不宣称Windows/Linux实测；配置、工作区、数据库和profile仅为隔离fixture，未使用正式App或Keychain。不推送、发布或替换安装版。

## 后续

本片闭环后继续F14z完整来源矩阵；剩余Team未知用量证据、组合调度顺序及其他路径仍未全部关闭，总goal保持active。

main最终验收：15文件147项通过（4.96s），类型/完整重建/全库及暂存区凭据扫描通过；完整29项真实桌面再次通过。`main-summary.json`确认3个源码指纹与已验收分支相同、正常退出29次、所有fixture及外层根删除；稳定几何三宽度六控制同排，280px标签/菜单/草稿及原多配置保护再次成立。本次补记仅文档，本片关闭、保留分支；总goal和F14z完整矩阵仍active。
