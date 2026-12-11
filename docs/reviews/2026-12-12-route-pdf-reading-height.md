# Route PDF reading height regression

Reference DAWN 0154a712; EcoAI baseline c9280d6d. Separate branch codex/route-pdf-reading-height. The old PDF height assertion used a removed visual-preview-stage. Against the actual reader viewport, real Electron measured 118.83 CSS pixels, below the existing >180px requirement. This was a product layout regression as well as a stale selector.

The final change keeps the route overview at its original 32% maximum. Step context and the return action share a wrapping row, the full source path remains below them, and the route PDF header uses a compact height. No controls, history notices, source data, focus actions, or draft state are removed.

Validation in a private HOME/build: route-pdf-height-red failed the real viewport height assertion; route-pdf-height-compact-green passed all 3 route-map Electron cases with zero skips/retries/errors. Final viewport 183.88px; overview 179.34px, matching baseline. Added panel bounds assertions prevent passing via an off-panel viewport. Original map visibility, close/reopen, focus, draft and short-window image-fit checks remain. Root visually inspected both failed and final screenshots. Related route UI: 2 files, 24 tests pass; TypeScript pass. Complete integration regression follows separately.

Complex historical notices and unusually long titles/paths have static review coverage, not a separate height guarantee. The change has no minimum fixed reader height and does not claim >180px for every possible window/content combination. No installed App or main build artifacts changed.
