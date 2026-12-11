# PDF Gallery Crop Implementation Plan

> **For agentic workers:** Execute inline using superpowers:executing-plans. The parent task explicitly delegated this independent branch; no further delegation or main integration in this task.

**Goal:** Provide a stable manual PDF crop collection path while preserving automatic screenshot question staging.

**Architecture:** Replace the reader boolean crop state with an explicit ask/gallery intent. The existing gallery requests a crop through an onCrop callback and receives its completed region through initialRegion. Keep the existing explicit save protocol.

**Tech Stack:** React, TypeScript, Vitest/jsdom, Playwright Electron.

## Task 1: Red behavior coverage

- [x] Add tests/ui/pdf-gallery-crop.test.tsx using real reader/gallery/page/selector, fake PDF engine/render layer and WorkbenchClient.
- [x] Click the existing PDF options/gallery entry, assert the new crop action is present; drag via pointer events and assert pending image, no onMainAsk and no library writes.
- [x] Verify explicit save uses the source document and chosen region; verify screenshot question still auto stages without writes.
- [x] Run `node_modules/.bin/vitest run --project ui tests/ui/pdf-gallery-crop.test.tsx`; record expected missing-entry failures and passing control. Commit tests.

## Task 2: Minimal implementation

- [x] src/ui/pdf-reader.tsx: useState<'ask'|'gallery'|undefined>(); existing action toggles ask; onCrop sets gallery, clears stale selection, hides gallery; onRegion branches gallery to pending without stageQuote; retain ask route. Reset pending/gallery on document or scope change.
- [x] src/ui/pdf-gallery.tsx: accept onCrop:()=>void; render Button outline/sm disabled while busy or no session, with `onClick={onCrop}`.
- [x] src/ui/i18n/en.ts: translate the new entry and gallery-specific active crop hint.
- [x] Re-run red suite and existing crop/reading tests; commit implementation after green.

## Task 3: Integration evidence and self-review

- [x] Extend e2e/pdf-advanced-literature.spec.ts with real pointer crop, unchanged composer draft, no model requests, pending preview before explicit save, then source crop persistence. Do not launch Electron here.
- [x] Run targeted UI PDF tests, Node PDF library/read-only tests, i18n/design contracts, and `node_modules/.bin/tsc --noEmit` with isolated HOME/TMPDIR/JUPYTER_CONFIG_DIR.
- [x] Inspect git diff, record failures and execution limitations in external evidence folder, commit final docs/tests, report branch HEAD to parent. Parent owns build/Electron/full-suite and integration.


## Task 4: Close independent review blockers

- [x] Red tests rerender the same PDF/provider with another session/client; cover pending, selected target, active crop and unchanged reading position.
- [x] Hold each save boundary (create library/add PDF/save figure), switch owner and release; no subsequent old-owner request or new-owner UI overwrite. Hold automatic library creation and late refresh too.
- [x] Add owner generation and active operation checks to gallery refresh/save/scan/operate. Keep per-run original cancellation ownership and explicitly document submitted-operation boundary.
- [x] Route gallery menu close, alternate library panels and Escape through cancelCrop, clearing both active crop and pending region.
- [x] Verify original red suite (9 failed/8 passed) plus isolated old Gallery replay (4 failed/15 passed), then 20 behavior cases and related i18n/design/reading/crop tests; run typecheck and self-review.
