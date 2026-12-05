# Recovered credential update handoff

The fixed DAWN reference iterates both normal and temporarily undecryptable credential IDs during update export. EcoAI's `get()` can already read a recovered `undecrypted` value, but export still iterates only `entries`. After a temporary safe-storage outage and a new saved key, an otherwise readable older key can therefore be omitted from the update handoff.

The authorized scope is one independent `codex/credential-recovered-handoff` branch, synthetic red evidence, minimal implementation, appropriate isolated acceptance, independent review, local main merge and revalidation. No push, release, installed-app replacement, real credentials or system Keychain access for tests.

Use the union of IDs from `entries` and `undecrypted`, deduplicated with a Set, and resolve every value through the existing `get()`. This retains normal-entry precedence, readable empty strings, deleted-entry absence and omission of values that are still unreadable. Export remains a read-only operation on the credential file. Do not migrate storage as part of export, force another warm-up or change the handoff box or receiver.

Alternative designs considered: first migrate recovered values into the normal table, or enumerate only currently configured model IDs. Migration adds unnecessary writes and encryption-mode changes; configured model IDs omit SSH, MCP, vision and channel secrets. The union keeps the existing public contract and matches the fixed reference behavior.

Tests will create a temporary storage outage with a fake safe-storage port, preserve the old encrypted values in the quarantine table, restore that port, then export and hand off to a simulated new binary key. Verify positive recovered values and controls for still-unreadable, deleted, duplicate and empty values. Files and handoff encryption are real, all secret values and machine IDs are synthetic.

Actual runtime acceptance will also execute the compiled product helpers in an isolated Electron Node process with injected fake storage, real private files and the real encrypted handoff box/receiver. This validates the Electron runtime of the changed helper without contacting the OS Keychain. It does not claim a full installed-binary update, native Keychain ACL migration or package/platform acceptance. The full application build and type/credential checks remain required.

The other 37 source differences from the read-only preflight remain deferred. Upgrade only the credentials source record after main acceptance, preserving its new SHA and all other source identities. Product branding, dawn compatibility and existing installation identity/onboarding protections remain intact.
