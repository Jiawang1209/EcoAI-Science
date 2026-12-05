# F14bu — 图标生成等待图片解码与绘制

接续已接受main ca91d166和审计计划467e9abb，独立codex/icon-render-resource-readiness分支。19资源检查点发现真实生成缺口后暂停批量接受；本轮仅修复scripts/make-icon.mjs，新增实际生成器测试，未重写仓库品牌资源。

## 失败证据与根因

以原脚本精确副本、批准三叶PNG、专属Electron profile运行完整生成，图标仅有浅色圆角背景，绿色像素0；批准图177804。托盘字节相同，windows-only由现有批准PNG重建的ICO也字节相同。原图和空白结果均目视确认。

时序问题的反证也完整保留：最初两次普通Vitest基线均通过，不能把icon-red.json/icon-clean-red.json文件名当作失败结论。独立实际夹具两次捕获空白，第二次增加明确绿色前景判据的generator-semantic-red确实失败（0>100000不成立），发生在产品实现修改前；windows-only控制仍通过。没有用“脚本退出0”掩盖空白，也没有伪造单元红灯。

源SVG通过SVG image内嵌PNG；document.images仅枚举HTML图片，原等待没有覆盖内嵌图片及其完成绘制边界。01d9094e把同一完整SVG放入HTML img，先decode，再等待两次requestAnimationFrame，之后沿用原capture/resize。无固定sleep；SVG构图、底色、尺寸和ICO/托盘流程不变。

## 分支验证

两个原生Electron实际生成器测试加七个既有PE品牌测试，共9项通过，零失败/跳过；类型、凭据扫描和完整构建退出0。测试在全新自有目录运行精确脚本副本，显式设置userData/sessionData和mock keychain，HOME不改；完整生成校验绿色叶片、透明角、1024/36尺寸及七个ICO尺寸，windows-only以损坏ICO为输入并核恢复及其余五输出保持。

独立夹具在未提交工作字节转绿后，又于实现提交01d9094e重跑。两次不同原生进程完整生成均177662绿色像素，六输出字节全部相同；windows-only生成批准ICO且不动其他输出，托盘PNG与批准原件字节相同，私有根均清理。仓库19文件运行前后身份相同，各批准PNG/SVG/ICO未被生成器触碰。

完整新图与批准旧图没有逐像素相等：220878像素至少一通道不同，其中9775像素最大通道差>10，包括透明边界、抗锯齿和颜色值变化。两图已目视比较，三叶及构图正确；没有把旧素材重新生成或覆盖来迎合检查。语义验收是缺失标识得到修复，不声明既有批准图能按当前环境原字节重建。

这两项是实际Electron/offscreen/nativeImage生成，不是源字符串镜像测试；PE测试是合成资源验证，不是Windows原生安装或系统托盘像素验收。正式App、配置、凭据和科研数据不作材料，不涉及新图片创作或外部模型。

## 范围与接续

外部证据：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14bu/`。需独立审查、合本地main并复验后接受本修复。仅给make-icon来源新增SHA及限定范围generatorAcceptance，其他900行和81整体来源待办保留；19资源审阅计划仍为后续，原有部分验收字段不得覆盖。目标继续active，无推送/发布或正式App替换。

## main复验与环境前提

独立只读审查未见阻断，11bb529b经930eabbc合main。原9项测试、类型/凭据扫描/完整构建通过，原生夹具再次完整生成177662绿色像素，full和windows-only各自六输出与分支原字节相同，20个源/资源文件前后不变，已有evaluate-current-api.js开发产物也保全。

补查CI发现node项目包含这两条桌面Electron测试，Linux并无显式显示服务启动。独立复核同意只明确前置条件：2bead8cd使Linux未提供DISPLAY时显式报告两项skipped；Mac/Windows及有DISPLAY的Linux仍实际执行，任何启动或渲染错误仍失败，不在异常后改判跳过。此改动经5167cc95合main，原9项再次全通过（本机零跳过），类型/凭据/完整构建退出0；原生两模式再验与分支六输出逐字节相同，私有根清理。没有宣称Linux或Windows原生运行已验证。

最终2070输入逐项匹配main Git blob，审计树ff后输入相同，628份已接受dist原字节匹配，复用既有构建而未宣称新审计构建。候选仅更新make-icon行的SHA和限定generatorAcceptance，其余900行完整保留，旧字段/三类accepted statuses及81待办/raw586/269/35/11不变。canonical目前仍原基线，最终文档提交后备份再原子接续；实际验收头5167cc95，文档头另记。19资源整批审查仍待继续，功能分支归档在审计树重新附着后执行。

最终接续：bd3d95cd已ff进入main，原canonical原字节备份为f14z/current-consumer-queue-before-f14bu.json，再原子接续一行限定验收，落地版另存f14bu/canonical-after-generator-acceptance.json，81待办保持。功能附件已确认为archived_worktree，实际路径/Git worktree记录均无，codex/icon-render-resource-readiness保留2bead8cd。五份分支编译产物及所有生成图/失败证据外部保留，自有profile根均清理。最后文档提交只更新runtimeMain元数据，实际验收头仍5167cc95，19资源整批审查和整体goal继续进行。
