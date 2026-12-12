# Attachment reference boundaries

Reference: dawn-science 0154a712. Both projects used substring matching and one replacement per queued file. Electron reproduction on 57893153 fails for reordered prefix names, removed short-name references and repeated references, in both welcome and conversation composers.

Use the shared mention parser for exact active-file selection and original-offset replacement of all occurrences. Keep default mention deduplication, protected paste and linked-script behavior. Same-name queued files keep FIFO assignment; later repeated mentions reuse the last saved file. Preserve literal dollar signs and punctuation. Reject incomplete save results.

Validation plan: parser/storage/composer unit regressions, typecheck and build, all attachment Electron tests including six failing reproductions. No installed-app state or main dist writes.

Results: six Electron baseline cases fail for the intended business assertions; final focused unit/composer run 79/79, typecheck and build pass, Electron attachment/home/send-recovery 21/21. Independent review found a reserved-kernel-name regression during implementation; added scan opt-in and six red/green unit cases, then two real Electron reserved-name/FIFO cases. Final review found no remaining issue. Evidence: `reference-followup-20261212-080216` under the external audit-report directory.
