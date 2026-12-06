# F14cr：剩余公开消费者来源核对

> 按既有 F14 审计计划用 superpowers:executing-plans 执行。复用 codex/remaining-source-audit；若发现产品缺陷，再单开 codex 功能分支。审查仅只读，不委派实现。

**Goal:** 为 smoke-native、evaluate-research、writing-skills 及两组 spike 的四份包文件补当前、可定位的消费者证据。

**Architecture:** 固定901池锚点不变，逐份完整差异与消费者追踪；现有测试和自有源码副本运行公开本机入口。只在实际证明后更新对应状态，保留旧接受和开放边界。

**Tech Stack:** TypeScript、Vitest、NativeRuntime/Pi、共享localhost模型、JSON锁文件。

## 1. 当前源码与完整差异

- [ ] 冻结 main/audit 1e397be5 的 tracked 输入、dist/受保护额外bundle和canonical，提取固定f8 Git对象完整差异。
- [ ] smoke-native逐项确认内存凭据、自有模型/会话、关闭及finally清理；研究脚本确认缓存写入列与evaluation-scope进入候选指纹。
- [ ] 技能说明仅品牌不同，保留刷新范围/空闲/ACP边界；spike清单和锁完整比较，定位postinstall、engines、undici/uuid覆盖与实际产品导入/分发边界，不运行历史spike或安装依赖。

## 2. 当前消费者验证

- [ ] 私有环境运行现有smoke-native、research-runner/fixture/readiness/usage/manifest/CLI、skill-refresh及skills测试，等待实际完成；无源码或测试修改期间保持输入冻结。
- [ ] 自有git源码导出（不含.env）中运行原公开npm smoke:native -- --mock，观察真实事件与正文、退出和临时会话清理。
- [ ] 同副本运行真实research fixture CLI；验证五合格配对、缺单位不执行、输入/宿主验收/缓存写入报告列及source fingerprint、请求排空与报告留存，结束清自有执行根。
- [ ] 类型和凭据扫描；若当前源/测试未改，不重复构建或声称新增Electron验收。全部日志和报告保留在外部f14cr。

## 3. 登记与本地主线

- [ ] 为七行写限定范围消费者记录，独立只读审查当前证据及901对象保留；有未证明项就保留pending，不按数量强行关闭。
- [ ] 提交审计报告/台账，本地main fast-forward并重验适当检查；原canonical备份并原子接续，保留两原边界、全部旧嵌套证据/outside及四已解决候选。
- [ ] 最终核对main/audit干净、所有源码/测试/构建未变、自有运行根清理、无新功能工作树待归档；整体goal active，不推送发布。
