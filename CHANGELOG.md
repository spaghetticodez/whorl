# Changelog

All notable changes to WHORL are documented here. This project follows Semantic Versioning.

## [Unreleased]

No changes recorded.

## [1.0.0] - 2026-10-16 (private, unsigned)

### Changed

- Unicode-safe search, exact desktop identity, suffix-equivalent action collision handling, and synchronous query updates preserve the visible selection contract.
- Structurally invalid config/history reloads retain last-good state; installed-equivalent offscreen coverage now exercises watched malformed/null recovery, rapid saves, failed-save retry, pending-save external edits, and private modes.
- Copied runtimes include reviewed recovery/schema/operator documentation through an explicit runtime allowlist; reproducible source bundles include matching host fixtures, portable tests, contribution guidance, and privacy-safe issue templates.
- Installer recovery retains failed candidates in a unique quarantine before restoring the prior payload; reset backups are unique/private and release signing preflight is bound to exact reproducible clean-HEAD archive bytes.

### Checks and limits

- Product version is 1.0.0; configuration schema remains version 1. This is a solo private, unsigned release, not a public-product launch or independently reviewed beta.
- On the local corrected Omarchy 4.0.4-1.1 tuple, focused full-launcher checks verified scoped native/Flatpak/Terminal=true launches, process-local Qt key/pointer/wheel navigation, rapid search→Enter, zero-result safety, Unicode alias ranking, Escape, pin/hide persistence and corrupt-cache recovery.
- Physical external-input routing, independent visual sign-off, multi-monitor/mixed-scale/theme matrices, live URL/theme actions and idle/full-input-latency budgets remain unverified; compatibility is deliberately limited. Private diagnostics and captures are not included in release assets.

## [0.6.0] - 2026-09-27 (private, unsigned)

### Fixed

- Distinct apps with identical display names remain separate; duplicate normalized desktop ids still collapse deterministically to one node per app.
- Configured actions whose ids collide with app ids are rejected with a visible warning rather than shadowing an app.
- Catalog cache freshness includes inert generic name, keywords, and icon as well as id and name; it does not read desktop `Exec`.
- Action usage counts only after Quickshell confirms `Process.started`, not when a process was merely requested. App dispatch continues to count after the typed call returns without throwing, not after application success.
- Pin/hide list caps reject writes before saving; changes become active only on confirmed atomic save, with visible failure feedback.
- Loading, genuinely empty, and failed catalog-provider states are distinct. Failed providers withhold action and app launch rows and offer `Ctrl+R` retry; successfully loaded empty app catalogs retain action usability.

### Checks and limits

- Host-only offscreen Quickshell regressions cover process start and config save success/failure/reload; compact/dense deterministic model geometry coverage is not QML pixel or live-desktop evidence.
- A partial live 3440×1440 overlay smoke checked search/zero results and pin/hide/copy/Escape; the operator confirmed a Stremio Flatpak GUI launch. Captures were OCR/pixel-checked but not independently human visually reviewed. Scoped host appLibrary/cache dispatch, pointer/wheel, focus loss, loading/retry, compact QML, and multi-monitor placement remain unverified live. Neither full live acceptance nor public-release readiness is claimed.

## [0.5.0] - 2026-09-27

### Added

- `Ctrl+P` pins / unpins the selected app or action from the launcher.
- `Ctrl+H` hides / unhides the selected app or action from the launcher.
- `Ctrl+C` copies the selected desktop id to the clipboard, with a brief "COPIED TO CLIPBOARD" hint in the detail column.
- Two-line footer hint row for navigation and the new pin/hide/copy controls.

### Changed

- Escape clears an active filter first and only dismisses when the filter is empty. `behaviour.clearFilterOnEscapeFirst` is deprecated and no longer read by the launcher (the key remains in the schema and defaults for old configs).
- Hidden apps are excluded from the unfiltered view only; a typed query still ranks them so they can be found and unhidden.

### Security

- No launch-path, action-allowlist, or marker change.

## [0.4.0] - 2026-09-26

### Added

- Config denylist `hidden` (up to 200 desktop ids), applied before ranking and before the 40-item cap.
- Detail column shows the desktop id.
- Detail counter appends `N MATCHED` when the cap hides matches.

### Fixed

- Orbit position follows the spiral shift. Node x/y are no longer chord-lerped.
- Wrapping selection snaps instead of rewinding the spiral.
- A typed query ranks by match before pins.
- Usage is recorded only after a real app or action dispatch.
- A failed icon falls back once to `application-x-executable`.
- The empty state does not say the catalog is empty while warmup is still running.
- Catalog cache fingerprint includes the display name and ignores `Exec`.

### Security

- No launch-path, action-allowlist, or marker change.
- 0.4.0 is unsigned. Verify a tarball with `SHA256SUMS` only. No fingerprint is published.

## [0.3.0] - 2026-09-26

### Changed

- README no longer repeats the architecture essay or the unused signing walkthrough. The config table stays.

### Removed

- Catalog cache info logs on hit, rebuild, and ready. Warnings for failed config and state writes remain.

### Security

- No launch-path, action-allowlist, marker, or config-schema change.
- 0.3.0 is unsigned. Verify a tarball with `SHA256SUMS` only. No fingerprint is published.

## [0.2.0] - 2026-09-21

### Added

- `config.schema.json` (JSON Schema, draft 2020-12) declaring the launcher config shape, with ranges and defaults mirroring `normalizeConfig` in `SpiralModel.js`.
- `tools/validate_config.py`, a dependency-free config validator (cross-checks the `jsonschema` package when installed); CI now validates `defaults.json` against the schema.
- `tools/reset-config.sh`, a documented reset that backs up the existing config to `spiral-launcher.json.bak-<timestamp>` (only if present) and writes the shipped defaults with mode `0600`. Idempotent, with no marker/layer/shell side effects.
- README configuration reference (every key, type, range, default) and reset/validate instructions.
- XDG config/state overrides with one-time copy-forward migration from legacy paths, preserving the source and private file modes.
- Deterministic offscreen geometry regression coverage with a reviewable SVG golden.
- Focused-monitor placement by default, plus primary-monitor and numeric-screen configuration.
- Config-driven pinned apps in stable user order ahead of frecency ranking.
- Config-driven per-application aliases and keywords for fuzzy search.
- Versioned, XDG-aware cold-start catalog cache with deterministic desktop-id invalidation and no raw `Exec` data.
- Config-driven typed actions for validated HTTP(S) URLs and Omarchy themes, mixed into ranking, pins, aliases, usage, and the 40-item cap.
- Reproducible source bundles, SHA-256 checksums, and dry-runnable OpenPGP release-signing tooling.

### Security

- Action dispatch is a closed allowlist with fixed argv programs. Unknown kinds, `custom-command`, non-HTTP(S) URLs, shell metacharacters, and malformed records are rejected; no free-form shell execution was added.
- Release key material stays outside the repository. v0.2.0 is published unsigned; verify the tarball with `SHA256SUMS` (see `SECURITY.md`).

## [0.1.0] - 2026-09-20

### Added

- True responsive Archimedean spiral rendering with a 40-item render cap.
- Fuzzy application search, frecency ranking, keyboard, pointer, and wheel navigation.
- Preferred scoped Omarchy `appLibrary` integration with a typed Quickshell `DesktopEntry.execute()` fallback.
- Keep-loaded plugin lifecycle, configurable appearance/animation/behavior, and atomic usage-state writes.
- Idempotent setup and uninstall helpers with exact fail-closed Lua markers.
- Optional `SUPER + CTRL + ALT + SPACE` binding while preserving `SUPER+SPACE`.
- Portable model/lifecycle tests and least-privilege GitHub Actions CI.

### Security

- Raw desktop-entry `Exec` strings are never read, parsed, evaluated, or passed to a shell.
- Catalog text is rendered as plain text.
- Source-copy setup validates a staging tree, copies an explicit runtime allowlist, refuses symlink destinations, and refuses to overwrite a different Git checkout.
- Config and usage files use mode `0600`; the usage-state directory uses mode `0700`.
- Plugins remain unsandboxed Omarchy shell code and must be reviewed before enabling.

### Tested baseline

- Omarchy 4.0.4
- Quickshell 0.3.1
- Hyprland 0.56.2
- Single-monitor 3440x1440 live acceptance
- 30 warm opens: 51.2 ms median, 54.0 ms p95, 54.4 ms maximum

### Known limits

- Multi-monitor placement has not received equivalent live validation.
- Compatibility beyond the tested stack is not yet established.
- Rendering is capped at 40 applications after ranking the full catalog.

[1.0.0]: https://github.com/spaghetticodez/whorl/releases/tag/v1.0.0
[0.1.0]: https://github.com/spaghetticodez/whorl/releases/tag/v0.1.0
[0.2.0]: https://github.com/spaghetticodez/whorl/releases/tag/v0.2.0
[0.3.0]: https://github.com/spaghetticodez/whorl/releases/tag/v0.3.0
[0.4.0]: https://github.com/spaghetticodez/whorl/releases/tag/v0.4.0
[0.5.0]: https://github.com/spaghetticodez/whorl/releases/tag/v0.5.0
[0.6.0]: https://github.com/spaghetticodez/whorl/releases/tag/v0.6.0
