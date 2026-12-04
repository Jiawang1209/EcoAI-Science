# Artifact refresh fencing

Base main a022e707; reference f8f0caab, associated db07895f.

Within one active session, the latest artifact load owns the visible list/error. An older success or failure must not overwrite a newer response, including an explicit clear. Keep active-session isolation, visible current failures, scientific acceptance/source distinctions and all backend ownership/file guards. Add request generation only in the existing loader; no new backend/protocol and no model changes.

Verify deferred response order and owner controls, then actual isolated Electron: deterministic inference invokes real writes and listArtifacts; hold the exact old backend list, generate a newer artifact, observe the newer list and release the old result. Preserve actual files, receipts and private-root cleanup; any simulated transport failure is explicitly labelled. Independent review, multiple commits and local main merge/acceptance under standing authorization, no push/release/formal App data.
