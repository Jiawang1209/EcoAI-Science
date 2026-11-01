# EcoAI Skill management and retrieval integration

**Goal:** Adapt DAWN commits `7c74045d` and `9a5836a4` to EcoAI without overwriting local product changes.

**Architecture:** Share a bounded local Skill catalog across native, ACP and child reads; expose installed package management and explicit idle-session refresh. Record observed successful instruction reads in transcript metadata. Keep EcoAI paths, branding, Markdown layout and existing runtime gates.

**Tech stack:** TypeScript, Electron, React, pi, Zod, Vitest and Playwright.

## Design decisions

- Prefer capability-scoped patches over whole-file replacement or merging unrelated DAWN history. The source commits provide the reference implementation; local divergent hunks require adaptation.
- Preserve project > global > builtin precedence, deduplicate before invocation filtering, exclude manual/off from automatic search, and permit manual reads only following explicit user invocation.
- Use read-only bounded package inspection, local per-manifest tags and partial-result bulk updates. Skill reads never execute package code.
- Refresh only Skill resources and the current prompt while idle; keep messages, model, tool permissions and kernel. Catalog refresh and session refresh are distinct actions.
- Successful observable reads carry scope, route, delivered-text SHA-256 and partial/full status. Search, denied reads and unrelated JSON never create read records. Resume preserves records.
- Include the source file/artifact refresh improvements, preserving current navigation and previews. Keep EcoAI-specific file UI and transcript table fixes.
- Keep existing SDK exports and resource-loader interfaces; add `ignore` as a direct runtime dependency for shared catalog ignore rules. No SDK upgrade or replacement.

## Execution and verification

- [x] Import source regression tests first; run focused suites and confirm missing behavior fails.
- [x] Adapt management, catalog, runtime, ACP/child and UI patches; register deterministic mock-agent behavior for search/read.
- [x] Reconcile EcoAI localization, protocol version and dependency/script changes.
- [x] Run focused and full unit tests, typecheck, build and offline retrieval evaluation.
- [x] Exercise real Electron + mock-model management, refresh, search/read and resume flows; inspect screenshots.
- [x] Review the final diff for EcoAI isolation and existing Markdown/layout regressions. Record current verification and limitations in a local review document.

No release, push, installed-app replacement or user-data migration is part of this integration.

Verification results and preserved UI evidence: [integration review](../../reviews/2026-11-01-ecoai-skills-integration.md).
