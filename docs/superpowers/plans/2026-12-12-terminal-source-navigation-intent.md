# Terminal source navigation intent

Goal: Preserve the requested terminal when opening a quote source while an automatic terminal creation or selection is pending.

Evidence: Baseline 482c07c1 reproduces the Electron source marker failure. Raw PTY still contains the marker, but a late automatic creation selects a different Shell during getTerminalControl. The navigation guard then aborts the explicit source jump. A deterministic App test holds that control read, finishes pending creation, then verifies the requested owner and terminal; it fails before the fix.

Design: Advance the existing terminal intent generation synchronously before the source navigation's first await. Existing generation guards discard late automatic selections; source navigation retains its current scope and user supersession checks. No protocol change or keyboard/PTY mutation is required.

Validation: App terminal navigation suite, typecheck/build, original Electron source-navigation assertions, and neighboring terminal return/trimmed keyframe behavior. The unsuccessful repaint RPC experiment is saved externally and excluded from this branch.
