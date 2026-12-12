# Source navigation supersession

Goal: A quote-source jump must retain its requested conversation and terminal when an earlier main conversation creation finishes on the same workbench page.

Evidence: The baseline Electron case retains the requested terminal initially but later shows an empty Shell. A deterministic App test defers createTask, jumps to a cross-project terminal source, then completes creation; old code replaces the requested project and conversation.

Design: Use the existing window navigation revision to supersede pending creation before capturing the source navigation guard. Creation may finish and remain in the catalog; its late result cannot replace current navigation. Keep the terminal-specific intent guard from f92c320d and existing explicit-user supersession checks. No protocol change.

Validation: deterministic red/green App test, complete terminal-state suite, typecheck/build, original Electron dock source assertions with target-id check, and terminal context-return/trimmed snapshot neighbors.
