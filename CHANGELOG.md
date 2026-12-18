# Changelog

All notable changes to WHORL are documented here. This project follows Semantic Versioning.

## [1.5.0] - 2026-12-18 (unsigned)

- Managed installs run directly after `omarchy plugin add … --enable`. The optional helper only adds a layer rule or shortcut when requested.
- Preferences, usage and catalog cache are saved atomically with private permissions, even on first use. Unset XDG paths now fall back to the home directory.
- Added a screenshot and animated preview with a sample catalog.

## [1.4.1] - 2026-12-18 (private, unsigned)

### Changed

- Verified native, Flatpak and terminal launches through Omarchy’s scoped app library on 4.6.1. The overlay closed before each new window appeared.

- Compatibility: checked on Omarchy 4.6.0 (Qt 6.12.1, Hyprland 0.57.2) with no plugin code changes. Omarchy 4.6 opens Style › Background through its image picker; the host-menu test accepts it alongside Theme.

## [1.4.0] - 2026-11-15 (private, unsigned)

### Added

- Languages: WHORL follows Omarchy's display language. English and Estonian are complete; other Omarchy languages get Omarchy's own words for search, loading and apply/cancel plus its translated Core menu names, with English for the rest. A language switch applies on the next open without restarting the shell.
- Magnetic pointer: while the mouse moves, the spiral holds still and the nearest icon within reach is selected, so targets no longer slide away from the cursor. The selected icon leans slightly toward the pointer, and the gap between two icons does not flicker between them. Clicking near (not only on) the selected icon opens it. Keyboard, Tab and wheel still turn the spiral to the selection.
- Turn on pause: rest the pointer on an icon for about a third of a second and the spiral turns it to the front; rest on empty space for about 0.7 s and the spiral turns home, so every entry is reachable again.

### Changed

- Calmer motion: one navigation step now takes 240 ms (was 180 ms) and opening or leaving a Core section takes its own 420 ms with a softer ease. The Appearance transition slider scales both; the presets move to 180 / 240 / 320 ms. A config that sets `animation.orbitMs` keeps its value.

### Fixed

- Opening a Core section no longer selects its last entry when the mouse pointer happens to sit where the spiral nodes slide past. Hover selection now needs the pointer itself to move.
- With the last item selected the mouse could not reach earlier items, because they had faded into the centre. The spiral now holds still while the mouse moves, and resting on empty space turns it home.

## [1.3.0] - 2026-11-15 (private, unsigned)

### Added

- Core: a fixed honeycomb at the spiral centre opens Omarchy's Install, Remove, Update, Setup, Style and System menus, or the Omarchy menu itself. Click a cell, press Alt+I/R/U/S/A/X (Alt+O for the Omarchy menu) or search for it and press Enter when no app matches.
- Unwind: Install, Remove, Update, Setup and Style replace the spiral with that menu's submenus, a few reviewed shortcuts (Install Package/AUR/Web App/TUI, Remove Package, Update Omarchy, Theme, Background) and "All of …". Enter hands the choice to Omarchy's menu; the same cell again opens the whole menu; Esc returns to apps. Other single items and conditional items stay in Omarchy's menu.

### Changed

- The spiral starts slightly further out so the selected app clears the Core.

## [1.2.1] - 2026-11-07 (private, unsigned)

### Fixed

- Omarchy 4.5 / Qt 6.12: buttons and the Appearance/Favorites panel lost their theme colors because QtQuick's new `Color` singleton shadowed Omarchy's. WHORL now uses `Commons.Color`, like the 4.5 shell.

### Changed

- Simpler bug reports, feature/help forms, triage labels and support guidance.
- Compatibility now records an Omarchy 4.5.0 / Quickshell 0.3.2 / Qt 6.12 smoke.

## [1.2.0] - 2026-10-16 (private, unsigned)

### Added

- A short, fading comet trail follows navigation along the existing spiral, without duplicate icons.
- A quick launch pulse confirms activation intent; closing cancels it and repeated activation cannot dispatch twice.
- Hold Alt for favorite number badges; Alt+1–9 launches the corresponding favorite while WHORL is open. Missing/hidden entries keep their slots and do not launch.
- Off / Subtle / Full motion modes in Appearance, including selection-ring rotation. Compact/Comfortable use Subtle; Showcase uses Full. Off removes transition and launch-pulse delays.

## [1.1.0] - 2026-10-16 (private, unsigned)

### Added

- All apps / Favorites views, star badges and a subtle favorites divider on the same spiral; no duplicate app icons.
- Favorite toggle beside the selected app and a manager for reordering/removing favorites, including stale entries.
- Live-preview appearance controls for icon size, spiral turns, dimming and transition duration, with Apply / Cancel.
- Compact, Comfortable and Showcase presets; Reset look preserves favorites and other preferences.
- Ctrl+F switches views, F1 opens Appearance and F2 opens the favorites manager. Existing pins migrate without a schema change.

### Fixed

- Pinning or reordering favorites preserves the selected app rather than jumping to another result.

## [1.0.0] - 2026-10-16 (private, unsigned)

### Changed

- Fixed Unicode search, desktop identity, app/action collisions and rapid search→activation.
- Invalid config/history reloads retain last-good values; pin/hide saves remain atomic.
- Added recovery tools to copied installs and matching tests to reproducible source bundles.
- Hardened reset backups, failed-install rollback and release verification.

### Compatibility

- Schema remains version 1. Tested on local corrected Omarchy 4.0.4-1.1 with Quickshell 0.3.1 and Hyprland 0.56.2.
- Scoped native/Flatpak/terminal launches and focused Qt input/persistence checks passed. See [compatibility](docs/compatibility.md) for remaining limits.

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

[1.4.0]: https://github.com/spaghetticodez/whorl/releases/tag/v1.4.0
[1.3.0]: https://github.com/spaghetticodez/whorl/releases/tag/v1.3.0
[1.2.1]: https://github.com/spaghetticodez/whorl/releases/tag/v1.2.1
[1.2.0]: https://github.com/spaghetticodez/whorl/releases/tag/v1.2.0
[1.1.0]: https://github.com/spaghetticodez/whorl/releases/tag/v1.1.0
[1.0.0]: https://github.com/spaghetticodez/whorl/releases/tag/v1.0.0
[0.1.0]: https://github.com/spaghetticodez/whorl/releases/tag/v0.1.0
[0.2.0]: https://github.com/spaghetticodez/whorl/releases/tag/v0.2.0
[0.3.0]: https://github.com/spaghetticodez/whorl/releases/tag/v0.3.0
[0.4.0]: https://github.com/spaghetticodez/whorl/releases/tag/v0.4.0
[0.5.0]: https://github.com/spaghetticodez/whorl/releases/tag/v0.5.0
[0.6.0]: https://github.com/spaghetticodez/whorl/releases/tag/v0.6.0
