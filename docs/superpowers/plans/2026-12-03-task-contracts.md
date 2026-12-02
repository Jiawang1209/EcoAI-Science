# F12 Task Contracts Implementation Plan

> Agentic workers: use superpowers:executing-plans inline, TDD and the existing authorized local-main workflow. Implementation stays on this single mainline; request a read-only reviewer before integration.

**Goal:** 实现冻结任务范围、本轮真实证据/正式提交和内容/科学宿主验收，接入所有现有本地子级后端及可见回执。

**Architecture:** 协议纯schema；任务工具包装与提交独占拥有本轮证据；既有artifact worker/表格/解释器提供有界验证；协调器只负责原子准入、持久回执和实际清理。精确迁移DAWN当前独立模块，保留EcoAI品牌及F10/F11修复，不整体替换runtime/store/backend。

**Tech Stack:** 现有 TypeScript/Zod/Typebox/Pi/React/Vitest/Playwright；DOMParser、artifact worker及R/Python，无新包。

## 1. 纯契约与核验基础

- [x] 保存orchestration/subagent/Team/Bot基线。移植并审阅当前protocol/task-contract、orchestration/task-contract、task-submission、task-tools、task-versions、science-acceptance/environment/execution测试，先验证能力缺失失败，不删后续独立修复的断言。
- [x] 新增protocol/task-contract、file-versions、task-trace及必要tool-record引用类型；science-environment/acceptance独立schema与science-check-label。新增runtime/route-evidence-rules并与已有分析路线统一正向证据规则；保留EcoAI已有证据增强和失败路径。
- [x] 新增orchestration/task-contract、task-trace、task-submission；严格唯一ID、结果类型和输入读取、正式提交时冻结结果/证据，阻塞结果也是终态。有界反馈/状态查询不授予工具能力。定向转绿并提交。

## 2. 内容与宿主科学检查

- [x] 新增artifacts/task-versions，复用fileIdentity和DEFAULT_LIMITS；取消、预算、别名、版本匹配和不可安全核验先红后绿。
- [x] 新增team/science-environment、science-python-bootstrap、science-execution、science-acceptance；输入/脚本/环境绑定，固定规则真实表格/图形检查。使用隔离小数据和实际指定解释器，不读取外部科学数据。
- [x] 科学就绪信息缺失、数值/单位/n不符、脚本或输入变化、额外依赖/环境漂移、超时与后代进程清理有失败证据和实际执行验收。提交阶段保持互斥并保留用量。

## 3. 冻结工具与所有子级后端

- [x] 新增subagent/task-tools；read-only/限定写入/exec与父档交集、物理路径及输入/原始数据保护、别名/消息扩权和异步提交竞态先测试再实现。
- [x] 增量修改subagent/tool、executor、protocol、child、child-task、run-dir、orchestration；settings先冻结、排队后/实际spawn前重验，不覆盖交接；子端用真正包装工具。控制工具携带契约，后台/续问保留receipt/trace/observation且结算一次。
- [x] store的可选settings、receipt、resultEpoch与纯parser校验；不可变设置绑定，不重建旧任务范围。service传递epoch回执，不吞取消/验收失败后的实际用量，lock贯穿host验收。
- [x] team/types/state/runner/scheduler/task-snapshot/tools同步契约和快照；下游只从真实验收放行。BotRuntimeBridge/NativeRuntime/backend按独占任务scope包装既有本地Bot回合，不给其他回合扩权；远端明确能力拒绝。
- [x] 定向Node/真实Pi子进程、后台续问、Team/Bot、权限/预算/启停/交接回归通过，提交。

## 4. 协议与可见回执

- [x] 既有TeamSnapshot/RunOverview增量扩展、实际epoch绑定、冷热只读回执/有界trace；协议8.46→8.47，所有严格mock与版本断言同步。若需要新操作，同次接线完整mock。
- [x] 在现有概览/团队入口显示accepted/blocked/invalid和具体宿主检查/版本/产物；明确进程结束不等于验收通过，未执行科学检查不能显示通过。中英文、窄屏、迟到owner响应先测试再实现。
- [x] 更新确定性推理服务的契约交互，与dev:mock共用；实际Electron验证真实Pi工具声明、只读/限定写入/真实执行、提交冻结、输入变化、重开和预算取消，查看截图和真实产物。

## 5. 复核、集成与后续

- [x] 类型/完整构建、全量Node/UI；适当Electron、14视觉和3原门限性能；检查失败实图后才判断基线。只读审查并修复有证据问题。
- [x] 更新README、开发历史、验收、gap和主计划；分步提交后no-ff合本地main，源码/测试/包清单一致、main构建/定向与实际主路径复验，移除本轮worktree保留分支/外部证据。无推送/发布/正式App替换。
- [ ] F12完成后F13流水线/增量恢复→F11c完整协作/实时纠偏/证据交接→F14逐项最终审计；包含科学方案来源/批准派单/就绪入口等所有引用需求，不以底层schema当作完整功能。总目标保持原范围。

阶段记录：普通/后台/续问与Team/Bot定向58文件445通过；提交指南4文件22通过；旧续问兼容修复后通过；独立审查2项P1有红绿和独立复验，修复后Native/Pi等5文件17通过。类型与完整构建通过。4项契约Electron及组合7项已通过；最终全量Node/UI、78项桌面、14视觉和3性能仍在进行，main未改变。

最终分支验收：Node/UI666文件6755通过、10既有条件跳过；真实内核显式解释器串行10文件47通过。完整78桌面先76通过，保守锁语义与并行R干扰的两项原失败场景在不降低PID/清理/等待断言下补验3通过；最终5契约场景通过，累计80不同桌面场景。14视觉（33.7秒）不改基线、3性能（1.5分钟）通过，输入p95 30.9ms/IPC40356bytes/输入重画最多4，原门限不变。接着本地main合并复验，F13/F11c/F14仍未完成。

本地main完成：25次提交经no-ff合并408ee7eb，源码/测试/e2e/scripts/包清单一致；main类型、完整重建、68文件484项定向通过，5契约/2退出/3预算共10项真实Electron再次通过。worktree已移除，保留分支及外部证据。后续仅docs完成记录；不推送/发布。F13→F11c→F14继续，总目标未完成。
