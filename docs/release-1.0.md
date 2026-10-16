# WHORL 1.0

Released on 2026-10-16 as a private, unsigned release. Configuration schema remains version 1.

## Included

- Archimedean spiral, synchronous search, exact app identities and Unicode-aware matching.
- Pins, hidden apps, aliases and usage-based ranking.
- Validated URL/theme actions; typed application launching.
- Last-good config/history handling, private state and corrupt-cache recovery.
- Recovery tools, installer rollback and reproducible source archives.

## Verification

81 tests passed, with no failures or skips. Lifecycle/XDG checks, geometry, syntax, QML lint, source/runtime validation and reproducible archive checks passed.

On the corrected host, focused live checks verified new native, Flatpak and terminal-app windows, search→Enter, navigation, Escape, pin/hide persistence and full-launcher cache recovery. Input checks used process-local Qt test events, not physical input or independent visual review.

See [compatibility](compatibility.md) for the tested setup and remaining limits.
