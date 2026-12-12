# Gallery library selection ownership

Both project/reference galleries lack library-selection ownership. EcoAI already protects session/transport/PDF owner changes, but not a later library selection in the same gallery. Deferred figure edits can repopulate the new library view with old figures; deferred source/discussion reads can navigate or stage a quote after the user leaves that library. Returning to the original library must not revive the old request.

Plan: give each library selection generation an identity in addition to the existing owner. Check it before/after refresh, edit continuations and figure read/navigation/quote actions. Keep already-issued database edits, scans, cancellation and current-selection behavior intact.

Reproduction on c60c35ca: component tests fail for held updates/removes/discussion; expanded tests cover source jumps, A-to-B-to-A and unchanged positive controls. Actual Electron keeps the new selected-library value but incorrectly repopulates its empty view with two old-library cards after a held real edit response. The edit is delegated to the actual IPC handler before the test delays its response. Early unit fixture failure (missing jsdom IntersectionObserver) is separately retained; corrected semantic red is v2/v3.

Validation: gallery/reading owner component tests, typecheck/build, actual multi-library gallery extraction/edit/manual crop/discussion flows. Preserve the committed edit and suppress only obsolete UI continuations.

Results: corrected expanded baseline has eight semantic failures and four unchanged-selection positive passes. Final gallery component file 32/32; adjacent reader-fit/record/question/model tests 25/25; typecheck/build pass. Entire advanced-literature Electron file 6/6, including delayed real edit, committed database contents, manual crop, automatic extraction, metadata/copy/import and Word export. Inspected final new-library screenshot: chosen new library has zero old cards. Independent review found no blocking issue. A hypothetical same-selection refresh-error ordering edge remains an audit lead, not a reproduced defect or this change's scope. Evidence: external reference-followup-20261212-080216.
