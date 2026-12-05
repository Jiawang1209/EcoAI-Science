# Packaged smoke mock-keychain opt-in

F14bt follows main d66ee304 and fixed DAWN f8f0caab. The fixed packaged smoke entry recognizes DAWN_PACKAGED_MOCK_KEYCHAIN=1 on macOS; the EcoAI entry currently ignores it. Preserve all stronger EcoAI identity, native-module, terminal-output and UI checks.

Restore that explicit opt-in by adding --use-mock-keychain to the actual Electron launch arguments only for darwin and value 1. Default launches remain unchanged. This is an acceptance-script capability, not a new product UI or proof of native Keychain behavior. Do not add global switches to the shipped App, change dependency versions, or use installed-App data.

Alternatives are to force mock storage for every invocation or build a second smoke runner. The first would change the default acceptance contract; the second would leave the public script ignoring the reference option. Restore the narrow option in the existing entry instead.

Test the actual module launch boundary with a launch interceptor that stops before any app starts. Only child-probe execution, Playwright launch and model service are substituted; filesystem/profile creation uses an owned temporary root. Value 1 must request the macOS switch; absent/0 must not. Genuine red precedes the minimal fix.

Then create one native macOS package in an owned external directory, verify package-only CLI/module resolution, and run the actual smoke script with the opt-in. A passive monitor must refuse to launch unless the switch is present, verify app.isPackaged/private userData/the live command-line switch, and record normal exit. Run actual installation/onboarding acceptance on a private clone with synthetic credentials/mock keychain, preserving its source package. No formal App, system credentials, production data, external models, installer replacement, publication or other-platform acceptance.

Only the smoke script and its regression test are implementation changes. Full package-source audit is deferred: attach partial packaged-smoke acceptance to its queue row and keep the 81 broader source records pending. Review independently, merge locally, revalidate main, preserve evidence and archive the feature worktree.

## Actual packaged-entry follow-up

The first real native package run confirms the live mock switch and normal process exit, package-only CLI and ZeroMQ, but the existing public entry fails four of seven checks. The new home surface and hidden workbench each have app-shell; its unscoped locator is ambiguous, and after creating a task/reloading the script remains at home, so sidebar/chat/terminal checks cannot act. Preserve that failed run and screenshots. Keep all seven checks, select the visible shell and use the actual home Enter Workbench button after reload before selecting the project session. This is an acceptance-entry navigation repair; runtime/UI implementation stays unchanged. Reuse the identical signed private package because only the external acceptance script/test/docs change.
