# Preserve route PDF reading height

Baseline c9280d6d switched the PDF preview to a full reader. The old route test queried a removed visual-preview-stage; measuring the actual PDF-reader viewport reveals only 118.83 CSS pixels against the existing >180px reading requirement. The real Electron failure screenshot confirms the small reading area beneath route context and reader controls.

Keep the route map, return navigation, source path, draft, PDF controls, close/reopen focus, image fit, and new reader functions. Investigate actual container metrics first; then allocate vertical space to the PDF while keeping the overview scrollable and the route/draft usable in normal and short windows. Use a CSS change scoped to route PDF previews where possible. Retain >180px and add bounds assertions so height is not obtained by hiding the reader outside the panel.

Validation: red Electron test on actual PDF viewport; minimal CSS fix; same real runtime with no weaker thresholds or snapshots, route UI/typecheck, focused neighboring desktop cases, then full integrated suite.
