# F14a Composer Failure Recovery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. 延续已授权的当前会话执行与本地main合并流程。

**Goal:** 发送或首句创建失败后按原owner保留新旧草稿和附件，并在IME结束后领取一次。

**Architecture:** 扩展现有窗口级草稿store；会话composer从owner队列领取，首页composer维护本地队列。保持脚本请求仅恢复要求、稳定callback与输入渲染隔离。

**Tech Stack:** React/nanostores、TypeScript、Vitest、Electron/Playwright；无新增依赖。

## Task 1: 保存失败复现

Files: 新增 `tests/ui/composer-send-recovery.test.tsx`，扩展 `tests/ui/linked-script-recovery.test.tsx`。

- [x] 干净基线 `npx vitest run --project ui tests/ui/linked-script-recovery.test.tsx tests/ui/composer-linked-script.test.tsx --maxWorkers=2`：实际2文件19项通过。
- [ ] 迁入固定参考的恢复测试；补延迟脚本请求在IMЕ期间失败、重新挂载后仅恢复要求和附件的断言。使用延迟promise：`await submit('first'); change('new'); reject(); expect(box.value).toBe('first\n\nnew')`，切换owner后B草稿和附件应保持，返回A领取一次。
- [ ] 运行 `npx vitest run --project ui tests/ui/composer-send-recovery.test.tsx tests/ui/linked-script-recovery.test.tsx --maxWorkers=2`，保存`red-recovery.log`；预期原实现覆盖新草稿、丢附件或组词恢复失败，不能因夹具错误计红灯。

## Task 2: owner队列及界面接线

Files: `src/ui/state/view.ts`, `src/ui/state/index.ts`, `src/ui/views.tsx`。

- [ ] 新增共享附件类型和store；入队`$failedDrafts.set({...previous,[id]:{texts:[...old.texts,text],images:[...old.images,...images],files:[...old.files,...files]}})`；领取先删除id再`setDraft(id,[...failed.texts,draftOf(id)].filter(v=>v.trim()).join('\n\n'))`。resetAllState清理新store。
- [ ] 会话用`useStore($failedDrafts)[session.sessionId]`订阅，`restoreFailures`先检查`input.dataset.composing==='true'`，领取后用函数式state前插旧附件并补预览。失败出口统一`restoreFailedDraft(session.sessionId,preparedScript?preparedScript.instruction:原话,这次的图,这次的文件)`；plan/compact分别入原话/text。IME结束后调用restoreFailures。
- [ ] 首页用ref保存`{text,images,files}[]`；`flushWelcomeRecoveries`组词中返回，否则清空ref并函数式合并新旧草稿/附件。三种开场失败都进入该队列，onCompositionEnd刷新。保留原稳定callback、language指纹、取消/方案代次与F08脚本保护。
- [ ] 重跑Task1及`tests/ui/composer-{paste,compact,redirect,linked-script,render}.test.*`、`latest-callback.test.tsx`、代码编辑AI/恢复和类型检查；核对实际通过后按store/接线/回归切片提交。

## Task 3: 桌面、审查及本地main

Files: 新增 `e2e/composer-send-recovery.spec.ts`；本切片review、主台账、差距追加与唯一DEVELOPMENT_HISTORY。

- [ ] 先在旧构建经真实IPC延迟拒绝附件保存，保存失败现场。修复构建验证旧输入/新输入/新旧附件、切会话后正确返回、领取一次和成功重发；截图到仓库外f14a目录。
- [ ] 完整UI、类型/构建、相关旧编辑与协作桌面、14原视觉及3原性能；原门限不变。只有此项相关实际失败才扩展检查，内核无改动不重复串行内核套件。
- [ ] 按requesting-code-review独立只读审查，复现并修复明确问题；记录实际/替身和未验证边界。完成文档、多次提交后no-ff合本地main，核对源码树，main定向及真实桌面复验。
- [ ] 只清理已合并干净的本轮worktree，保留分支/外部证据；继续F14其余全部适用变化，不提前完成F14或总goal。

计划自查：每个设计要求映射到Task1–3；实际路径已核对，正文脚本与附件身份保留，不迁移无关参考文件。基线证据在外部`2026-12-03-catchup/f14a/baseline.log`。
