# F14df：科研目录初始化与远端上传的验收

独立 `codex/project-upload-regression-contracts`，基线main `da5da95a`。原完整普通1071通过/32失败/3跳过保持；累计定向覆盖15项，其余17项及最终全量待办，本项处理原609/669。

科研初始化仅对项目根开放，旧测试却建临时会话；根目录地址入口已改为“输入目录路径”。上传旧用例同样未打开地址编辑框，并写固定全局/tmp文件。先隔离输入，再按当前界面验证原能力。

- [x] 提交计划；单独提交上传picker夹具准备：每次testInfo自有输出下创建同basename/同payload输入，dawnOptions fixture在dawn前传pickFiles，保留输入作可复查证据；不在模块导入/--list时建目录，不读写或清理全局/tmp旧路径。此项先改夹具，旧路径入口定位和science原流程保留，按两个受影响用例筛选跑真实红灯，不称两文件完全未改。
- [x] 只维护science-layout与remote-connections原上传用例。科研用项目会话及canonical完整地址，Escape退出地址编辑，保留primary初始化按钮、可见完成反馈及figures/results/data/AGENTS落盘；保留自有输入canary及约定内容证据。
- [x] 上传保留真实UI入口和picker夹具、实际传输完成、树文件、重名三选一、另存完成及file_upload账本，打开地址编辑后再跳到/home/dawn。验证内容/字节与源保持，保存实际批次及证据。覆盖只按原用例检查选项存在，不冒称已执行覆盖二次确认或真实OS文件选择/真实SSH服务。
- [ ] 两个受影响用例及相关目录传输/上传体验实际复验，类型/凭据/完整隔离构建、最终fresh全UI及独立只读审查；多次提交合本地main，同头audit复验。相关历史模块级tmp夹具仅在runner自有TMPDIR内运行，finally根清理，不新增同类模式。
- [ ] 池外来源单列，固定901及22旧组保持；恢复audit附着，托管归档后实际观察路径/Git消失及分支保留，再关闭资源。

不改产品、配置、依赖、原门限及视觉基线，不构建main原631及保护文件，不用正式App配置/凭据/数据，不替换安装App、不推送发布。合成文件只验软件流程，不称科研质量，整体goal继续active。
