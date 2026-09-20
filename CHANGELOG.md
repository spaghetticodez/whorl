# Changelog

All notable changes to WHORL are documented here. This project follows Semantic Versioning.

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

[0.1.0]: https://github.com/spaghetticodez/whorl/releases/tag/v0.1.0
