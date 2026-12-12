# Attachment rollback directory ownership

A shared reference/project defect: a failed attachment write recursively removed the batch pathname without checking that it still denoted the created directory. Replacing the batch, replacing its parent, or retargeting a parent symlink could remove replacement data. A generated-name collision could also adopt an older completed batch, then delete it on marker EEXIST.

Plan: create only the parent recursively; create the batch exclusively. Capture batch and parent device/inode and the canonical parent. On failure, remove only unchanged ordinary directories in that same parent; missing/inaccessible/replaced targets are left intact while the original error is rethrown. These synchronous guards cover the reproduced substitutions; they do not claim an atomic filesystem transaction against arbitrary native concurrent renames.

Red evidence: five filesystem cases fail and an unchanged-owned rollback positive passes. Real Electron IPC red-v2 restores the draft but replacement-owned.txt has been deleted; the first exploratory run waited for an overly exact IPC error label and is kept separately.

Validation: actual temporary filesystem substitutions/collision/ordinary rollback, attachment storage/reference regressions, typecheck/build and actual Electron failure/draft restore/retry. Tests patch only their disposable app's native write and restore builtin ESM bindings in finally.

Results: focused rollback/storage/reference unit tests 33/33; typecheck/build pass; entire attachment/send-recovery Electron set 14/14, including real write failure, replacement data preservation, restored draft and successful retry. Independent read-only review found no blocking issue. Evidence retained in external reference-followup-20261212-080216.
