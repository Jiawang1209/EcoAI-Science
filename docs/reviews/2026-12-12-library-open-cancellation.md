# Library-open cancellation follow-up

Independent branch codex/library-open-cancellation, baseline c9280d6d; upstream DAWN 0154a712. Library UI now passes its active UUID to the actual open job. The optional protocol field is backward compatible; this branch advances protocol 8.56 to 8.57. Cancellation reaches PDF copying, queued reading-record writes and merge cursor handling. Only this attempt's unchanged file copy can be removed.

Root and independent review found two cleanup races before integration and added effective failing regressions: concurrent opens could reuse a copy then lose it to another cancelled opener; replacement files/parent symlinks could be deleted by blind cleanup. Same canonical workspace/paper/fingerprint opens now serialize, queued cancellation does not consume an active four-job slot, and cleanup checks the actual output file and canonical parent identities. Replacement files and external symlink targets are preserved. Metadata already committed by atomic rename is not rolled back; cancelled jobs do not acknowledge the reading cursor or navigate.

Author evidence: initial Node 6 failing/UI 1 failing regressions, queue 2 failing regressions and replacement 2 failing regressions, then final Node 45/45 and UI 12/12, TypeScript and diff checks pass. Independent reviewers accepted the revised queue and identity protection. Root additionally ran private complete build, TypeScript, Node protocol/service 7 files / 78 passed, and combined service/UI neighbors after integration.

Clean runtime HEAD 73dd2e612bbbc83ac06dd146f30916c22bf67a49: real Electron library-open-integrated-desktop passed 10/10, zero failures/skips/retries/global errors, exercising actual library import/open/figures/quotes and neighboring OCR/preview lifecycle paths. Held-copy cancellation and replacement/queue cases are verified in real filesystem/service Node tests plus UI UUID/unmount tests; they are not claimed as a single Electron injected-copy scenario. Full integrated gates follow in the overall report.

No push, release, installed-App replacement, formal configuration/data edits or main/dist writes.
