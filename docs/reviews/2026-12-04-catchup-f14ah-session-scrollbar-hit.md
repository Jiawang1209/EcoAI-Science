# F14ah 会话滚轮命中验收修正

基线main `99b0007f`，分支`codex/session-scrollbar-hit`。三次提交以`6f22d85e`合本地main，树`37a35798`与分支`513369f4`一致。F14z滚轮失败已定位并修复验收前提，生产实现保持；main验收通过。

## 根因与修正

原测试在窗口缩放后的网格动画期间缓存railLeft，按钮/tooltip检查结束后仍用旧横坐标滚轮。隔离真实事件探针证明：900px旧rail 578.648、当前561，旧点命中不滚动的外层turns；1512px旧1089.164、当前949，旧点命中右坞按钮。两者都未进入会话滚动层。当前原生gutter点命中thread-scroll，实际scrollTop分别181.5→61.5、66→0；不是生产原生滚动区域或贴底锁故障。

E2E现在复用既有两帧+getAnimations().finished同步方式，不关闭动画、不加固定sleep；发滚轮前读取当前轨道，断言命中真实滚动层及当前位置可向上滚。经典gutter仍rail+2；无保留gutter时留在滚动盒内。原按钮/tooltip避让、键盘返回、bounds、转录高度>48和真实wheel后scrollTop减少的所有断言保留，没有放宽容差、跳过或注入滚动实现。新增session-wheel.json记录两个宽度的真实坐标与前后位置。

## 证据

外部目录：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14ah/`。

- 当前main原样重建后，旧验收再次失败（28.97s，181.5保持）；诊断探针6.16s，原始JSON逐帧记录旧点/当前原生gutter/当前内容边缘各两种宽度。探针源码完整保留外部并从repo移除，不进入产品或正式测试；不根据诊断探针通过宣称业务已绿。
- 正式修正用例5.14s通过；完整相关15真实桌面34.29s通过（无跳过/重试），覆盖对齐/留白、窗口宽度/封顶、原生自动输入高度/换行、窄侧工具菜单、Markdown/引用镜像滚动及会话操作。已查看最终实际截图。
- red/diagnostic/green/regression-summary逐一对账：五个生产源码指纹完全相同，每次Electron正常退出，所有fixture/外层自有根删除。生产源码未修改；相关实际环境gutter=11，不宣称真实切换OS滚动条模式或overlay实测。
- 类型、初始完整Electron/CLI/UI重建、全库及暂存凭据扫描通过；独立只读复核无P0/P1/P2，核对全部诊断、正式绿及15项回归证据与当前源码指纹。未重复宣称复核方独立跑过桌面组。

仅使用私有profile/配置/DB/工作区及localhost确定性推理，未访问正式App/Keychain/科研数据，无推送发布或安装替换。实际macOS arm64。

## 后续

main最终复验：类型/完整Electron、CLI、UI重建及凭据扫描通过；15真实桌面再次通过（35.34s），15次正常退出与全部私有根删除。五个生产源码指纹与旧红例、诊断、分支绿例完全一致；两个窗口真实gutter落点及向上滚动再次成立。F14z滚轮失败待查项关闭；styles/views全部语义差异、其余来源矩阵和整体追平goal仍active，不推送发布。
