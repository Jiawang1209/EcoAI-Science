# Desktop regression fixture alignment

The full c9280d6d baseline is running unchanged. New PDF rendering replaces the former PDF visual-preview stage with a PDF-reader viewport: the route-map case already renders a real canvas, then waits for a removed class. Its failure screenshot confirms the document, map and draft remain visible. Update only that height measurement to the actual reading viewport and retain its height threshold, reopen, focus, draft and image-fit checks.

Tool-collapse and elapsed-time cases address the inner tool row directly although the unified outer process is now intentionally closed. Open the visible outer disclosure first, verify that it opens, and retain all existing inner default-collapse, whole-row toggle, failure/exit-code, ticking/stopped timer and animation assertions. No production behavior, timeouts, snapshots or thresholds change.

Validation: baseline failure evidence, TypeScript, then real Electron cases after the immutable full baseline releases its single desktop worker. Review all diffs before local-main integration.
