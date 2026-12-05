# Terminal English controls implementation plan

> **For agentic workers:** execute inline with superpowers:executing-plans; request independent code review before merge under the standing local-only workflow.

**Goal:** Complete the actual terminal content search/export chrome in English and prevent single-quoted UI messages escaping translation scans.
**Architecture:** Add the14 missing EN entries. Recognize single/double quoted static message literals and dictionary keys in the existing i18n tests, decoding escapes without evaluation. Keep all terminal/session/runtime behavior intact.
**Tech Stack:** TypeScript/React, Vitest/jsdom, Playwright/Electron, isolated real PTY and export files.

- [x] Add red UI tests for English action labels/tooltips/changed-binding error and find labels/placeholder/count/no-match/navigation/close. Enhance the existing scanner to accept both quote styles and test escaped apostrophe/double quote handling. On unchanged production dictionary expect the actual14 unique missing terms; current Chinese and binding safety controls pass. Commit tests first.
- [x] Add actual English terminal e2e coverage using existing terminal-search controls and private fixtures. Before source change build old product and prove visible/accessibility labels fail while real terminal initialization succeeds. Save red JSON/screenshots with normal parent exits and root cleanup, not fixture timeouts as evidence.
- [x] Add14 EN entries only, using pinned translations where present, preserving EcoAI-specific tips and all placeholder indices. Run i18n/current terminal UI tests, typecheck, full build and security:check. Commit the minimal dictionary fix after green evidence.
- [x] Run real English Normal search and bound EcoAI export/search controls, plus existing Chinese terminal-search cases. Verify real file contents, unsent drafts/turn counts/session identities, normal exits and no fixture leaks; inspect relevant red/green screenshots. Independent read-only source/test/evidence review, then acceptance commit.
- [x] Merge to clean local main, repeat related tests/type/fullbuild/security and the same desktop group. Compare branch/main source/UI and normalized bundles, preserving raw dependency-path differences. Commit main receipt, archive worktree and refresh source/translation evidence queue. Full goal remains active.
