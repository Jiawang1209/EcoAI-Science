# MCP shared fixture parity

F14cm completes the concrete F14cl candidate against fixed DAWN f8f0caabc0ba138c389b3b1edf1cc618c55acb42. Base main8d369a9b. User already authorized feature branches, incremental local commits/merge and isolated runtime checks. Continue inline without another approval gate.

The existing shared scripts/mcp-test-server.mjs remains the single fixture for stdio and streamable HTTP. A nonblank DAWN_MCP_HTTP_PORT whose numeric value is finite and >=0 selects HTTP. Zero asks the OS for an ephemeral port, and stderr reports server.address().port after listening. Absent/empty/whitespace keeps stdio. Existing nonzero HTTP, tool annotations, auth/reliability modes and gallery remain.

large-case-cards returns both its existing text JSON and structuredContent.result with the same complete42 entries. Ordinary searches keep their current result shape. The local multi-block-case-cards branch retains its long non-JSON diagnostic, DESeq2 text block and separate structured Mantel match.

Options considered: a local patch to the shared fixture; replacement with the complete reference file; separate HTTP/stdio fixtures. Choose the local patch because it restores both fixed-reference behaviors while preserving the local multi-block scenario and one shared tool set. No client/UI algorithm change is proposed; if a real consumer fails, diagnose and record it before broadening implementation.

Dependencies stay on existing @modelcontextprotocol/sdk Client, StdioClientTransport and StreamableHTTPClientTransport. They exercise actual processes and wire protocol; no mocked SDK transport or independent mock service. Own temporary cwd/profiles/model/data only, no formal App/key/data, HOME unchanged, no publish/push. Inputs are current fixture source and synthetic tool queries.

Acceptance: six new real-protocol cases first yield two expected failures and four controls on old source; green after the patch. Existing MCP/case consumers, type/security/full build, actual Electron case-card spec (including history/restart/multi-block/large results) pass. Use HTTP0 in that actual spec after durable regression red/green, so the visible consumer exercises the new startup. Verify current source/bundle continuity and normal cleanup, fresh readonly review, local main checks, then archive managed feature tree. Preserve old canonical evidence/unknown MCP timing boundary; source index counts are not completion percentages.
