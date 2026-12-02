# F14a Composer Failure Recovery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. 延续已授权的当前会话执行与本地main合并流程。

**Goal:** 发送或首句创建失败后按原owner保留新旧草稿和附件，并在IME结束后领取一次。

**Architecture:** 扩展现有窗口级草稿store；会话composer从owner队列领取，首页composer维护本地队列。保持脚本请求仅恢复要求、稳定callback与输入渲染隔离。

**Tech Stack:** React/nanostores、TypeScript、Vitest、Electron/Playwright；无新增依赖。

## Task 1: 保存失败复现

Files: 新增 `tests/ui/composer-send-recovery.test.tsx`，扩展 `tests/ui/linked-script-recovery.test.tsx`。

- [x] 干净基线 `npx vitest run --project ui tests/ui/linked-script-recovery.test.tsx tests/ui/composer-linked-script.test.tsx --maxWorkers=2`：实际2文件19项通过。
- [x] 迁入固定参考的恢复测试；补延迟脚本请求在IME期间失败、重新挂载后仅恢复要求和附件的断言。使用延迟promise：`await submit('first'); change('new'); reject(); expect(box.value).toBe('first\n\nnew')`，切换owner后B草稿和附件应保持，返回A领取一次。
- [x] 运行 `npx vitest run --project ui tests/ui/composer-send-recovery.test.tsx tests/ui/linked-script-recovery.test.tsx --maxWorkers=2`，保存`red-recovery.log`；预期原实现覆盖新草稿、丢附件或组词恢复失败，不能因夹具错误计红灯。

## Task 2: owner队列及界面接线

Files: `src/ui/state/view.ts`, `src/ui/state/index.ts`, `src/ui/views.tsx`；桌面补验新增 `src/ui/state/composer-attachments.ts`, `src/ui/use-composer-attachments.ts`。

- [x] 新增共享附件类型和store；入队`$failedDrafts.set({...previous,[id]:{texts:[...old.texts,text],images:[...old.images,...images],files:[...old.files,...files]}})`；领取先删除id再`setDraft(id,[...failed.texts,draftOf(id)].filter(v=>v.trim()).join('\n\n'))`。resetAllState清理新store。
- [x] 会话用`useStore($failedDrafts)[session.sessionId]`订阅，`restoreFailures`先检查`input.dataset.composing==='true'`，领取后用函数式state前插旧附件并补预览。失败出口统一`restoreFailedDraft(session.sessionId,preparedScript?preparedScript.instruction:原话,这次的图,这次的文件)`；plan/compact分别入原话/text。IME结束后调用restoreFailures。
- [x] 首页用ref保存`{text,images,files}[]`；`flushWelcomeRecoveries`组词中返回，否则清空ref并函数式合并新旧草稿/附件。三种开场失败都进入该队列，onCompositionEnd刷新。保留原稳定callback、language指纹、取消/方案代次与F08脚本保护。
- [x] 重跑Task1及`tests/ui/composer-{paste,compact,redirect,linked-script,render}.test.*`、`latest-callback.test.tsx`、代码编辑AI/恢复和类型检查；核对实际通过后按store/接线/回归切片提交。

## Task 3: 桌面、审查及本地main

Files: 新增 `e2e/composer-send-recovery.spec.ts`；本切片review、主台账、差距追加与唯一DEVELOPMENT_HISTORY。

- [x] 先在旧构建经真实IPC延迟拒绝附件保存，保存失败现场。修复构建验证旧输入/新输入/新旧附件、切会话后正确返回、领取一次和成功重发；截图到仓库外f14a目录。
- [x] 完整UI、类型/构建、相关旧编辑与协作桌面、14原视觉及3原性能；原门限不变。只有此项相关实际失败才扩展检查，内核无改动不重复串行内核套件。
- [x] 按requesting-code-review独立只读审查，复现并修复明确问题；记录实际/替身和未验证边界。完成文档、多次提交后no-ff合本地main，核对源码树，main定向及真实桌面复验。
- [x] 只清理已合并干净的本轮worktree，保留分支/外部证据；继续F14其余全部适用变化，不提前完成F14或总goal。

计划自查：每个设计要求映射到Task1–3；实际路径已核对，正文脚本与附件身份保留，不迁移无关参考文件。基线证据在外部`2026-12-03-catchup/f14a/baseline.log`。

## 桌面扩展发现的附件生命周期补充

实际 `owner-probe` 在A领取失败附件后再次切B/A重发，原 handler 未收到File、磁盘CSV为0、请求仍是裸 `@old.csv`。新增两项组件反例均红（`red-attachment-owner.log`）；`059d0624`增加 `src/ui/state/composer-attachments.ts` 及 `src/ui/use-composer-attachments.ts`，以owner窗口附件草稿替代两个局部useState。函数式setter绑定原owner、预览迟到只更新该owner，发送清空后恢复队列领取一次，空附件项删除；resetAllState清理。9文件102项/类型/构建通过，完整UI与实际桌面复验进行中，独立增量复核已请求。

完整UI首轮245文件通过/1旧引导候选等待失败，失败DOM仍显示正在检测；原测试只等提前出现的“重新检测”按钮。原文件隔离24项通过。仅把该等待改为实际 `/a/python` 候选，不改产品引导；修正后完整246文件2383通过（83.67秒）。包含附件生命周期补丁的最终完整UI另行记录。

最终等待状态补丁：实际截图仍有残留“正在等模型回话”，新增两项先红后绿；5de961ab的symbol只清除本提交的乐观等待，不覆盖较晚pending。6文件41项及独立6文件74项通过，类型/构建通过。包含补丁完整UI246文件2385通过（86.14秒），最新9桌面与14视觉（32.6秒）通过；累计27不同桌面场景有通过证据，3原性能和本地main待结束。

原3性能全通过：输入p95 16.5ms/IPC36378字节/6组重画均3，原门限不变；4xCPU长历史604ms最长任务与p95 176ms帧间隔保留。分支验收完成，本地main复验待完成。

本地main验收：7次分步提交以c88f3121合入、合并树一致；类型/重建、16文件173项、6真实Electron全部通过。已移除干净已合并worktree，分支075be09d与外部证据保留。F14a完成，F14b外部CLI和其余审计继续。
