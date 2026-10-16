# WHORL 1.0 release record

## Scope

WHORL 1.0.0 is the operator's **solo hobby-project release**, distributed through the existing **private GitHub repository**, unsigned. Configuration schema stays version 1. On 2026-10-16 the operator explicitly removed collaborator onboarding, two external beta testers, a fixed soak and independent review as release prerequisites, and authorized the version bump, commit, push, tag and private release. This supersedes the earlier public-product readiness plan; its historical evidence is not erased or relabelled.

No public visibility change, signing-key access, support SLA, universal Linux compatibility or new feature work is part of this release. Self-review is not independent review.

## Focused real-host verification

Tested tuple: local corrected Omarchy 4.0.4-1.1, Quickshell 0.3.1-1, Qt 6.11.2, Hyprland 0.56.2-2 with Lua configuration; single 3440×1440 output at scale 1.

The implementation from `cda05c56da1ff0d687ce24ba951f9ece7e67b22d` was temporarily installed with a private, closed-input diagnostic adapter. The adapter added IPC telemetry and `QtTest.TestEvent`; it did not replace catalog, ranking, input handlers, persistence or dispatch. The release changes version/documentation, not those production QML/JS bodies. The adapter and fixtures are excluded from both runtime and release payloads.

Verified on 2026-10-16:

- Real scoped `appLibrary` injection and a populated host catalog.
- Corrupt catalog-cache startup through the complete launcher's actual Wayland `PanelWindow`; cache rebuilt with a host fingerprint and retained mode 0600.
- Process-local Qt key navigation, wheel navigation, rapid ASCII search followed by Enter, no-match activation safety, and two-step Escape.
- Unicode alias ranking through the complete QML query path. This is not physical Unicode typing or IME acceptance; fuzzy queries may validly match several apps.
- Pin/hide atomic persistence and hidden-app search after reopening.
- Native fixture launch by Enter and by process-local Qt pointer click; genuinely new native clients appeared.
- `Terminal=true` fixture launch: a new terminal client and task marker proved execution.
- Flatpak Stremio launch: a genuinely new GUI client appeared. It was left open for the operator, not force-closed.
- Five warm-open samples to **polled QML ready/focused state**, with polling and IPC overhead. This is characterization, not a 30-sample input-latency benchmark or a performance guarantee.

All original installed launcher bytes, recursive ownership/modes and six protected configuration/state files were restored; fixtures were removed and the launcher layer closed. The corrected host package was retained and its integrity check reported zero altered files. Private receipts are retained locally under `.hermes/evidence/v1-solo-20261016/`, not in the release payload.

The first smoke attempt used an over-strict assertion that a Unicode fuzzy query must have only one match. The diagnostic follow-up recorded six valid matches with the intended fixture first; no product change was required. Initial screenshot OCR did not recognize the exact fixture label. A normalized heading check recognized WHORL, but there is **no independent visual sign-off** or shipped screenshot.

## Final source and artifact checks

Before tagging, verify the final source with:

- All Node tests, including isolated QML config/history/save-race/process/model tests.
- Geometry golden; disposable-HOME lifecycle, rollback/failure injection and XDG cases.
- Shell/Python syntax, complete config examples and shared release-identity tests.
- QML lint, reviewing expected standalone shell-import warnings.
- Actual Omarchy validation of clean extracted source and the separate runtime allowlist.
- Two byte-identical source builds, checksums, exact committed source bytes and extracted-source regressions.
- Explicit sensitive-contract review: typed launch only, closed action kinds, plain-text catalog display, private state and unchanged `SUPER+SPACE`.

The authoritative version is the manifest in the `v1.0.0` tagged tree. Freeze the exact commit before building final assets. Keep evidence, diagnostic adapters, credentials, captures and workspace material outside the allowlists.

## Known limits, not hidden release blockers

- The host correction is local, not a claimed upstream fix. Stock affected Omarchy 4.0.4 can lose the scoped app library; fallback does not provide complete Terminal=true/field-code semantics.
- Process-local Qt events do not attest physical keyboard focus, native external-input routing or IME behavior. Unicode model/query support is narrower than complete input-method support.
- No new independent visual review, mixed-scale/multi-monitor/hotplug matrix, compact real-QML/theme/font matrix, live URL/theme action session, clipboard mutation test, focus-loss test or idle-resource benchmark is claimed.
- Install/update/recovery/uninstall fault paths are covered in disposable-HOME tests, not an outsider onboarding programme or destructive daily-driver uninstall.
- Existing closed URL/theme actions remain available with model/process-fixture coverage; arbitrary command actions remain prohibited.
- `primary` means first enumerated screen in schema version 1. Backspace removes a codepoint, not necessarily a grapheme cluster.

## Private publication

Create an unsigned annotated `v1.0.0` tag on the verified source commit; push `main` and that tag without rewriting history. Publish a non-draft, non-prerelease GitHub release in the existing private repository with `whorl-v1.0.0.tar.gz` and `SHA256SUMS`. Read back the exact remote commit/tag, release metadata and downloaded asset bytes before reporting success. Checksums detect mismatches but do not independently authenticate the publisher. No signature is implied.
