# Compatibility

WHORL compatibility is stated as tested tuples, not inferred minimum versions. A source check, model benchmark, successful IPC call, or nonthrowing dispatch is not equivalent to live application acceptance.

## Tested tuples

| Product/source | Omarchy | Quickshell / Qt | Hyprland | Display | Coverage | Result |
|---|---|---|---|---|---|---|
| 0.2.0 historical release | 4.0.4 | Quickshell 0.3.1 | 0.56.2 Lua config | single 3440×1440 | Independently reviewed live capture; keyboard/pointer/wheel, theme switch, typed native launch; 30 warm opens measured 51.2 ms median, 54.0 ms nearest-rank p95, 54.4 ms max | Historical accepted baseline only |
| 0.6.0 historical private unsigned release | 4.0.4 | Quickshell 0.3.1 | 0.56.2 Lua config | single 3440×1440 | Partial live smoke: search/zero results, pin/hide/copy/Escape and operator-confirmed Stremio Flatpak GUI launch; captures were not independently visually reviewed | PARTIAL; not a 1.0 PASS |
| Current local 1.0-preparation source | 4.0.4-1 | Quickshell 0.3.1-1 / Qt 6.11.2-3; qmllint 6.11.2 | not re-accepted live | offscreen fixtures; display acceptance NOT RUN | Node/QML model and persistence characterization, typed provider source trace, absolute-path fixture icon; exact cumulative candidate gate pending | PARTIAL local evidence; NOT RELEASE ACCEPTED |

No compatibility is claimed for other Omarchy, Quickshell, Qt, Hyprland, desktop, operating-system, display, scale, font, theme, GPU, or input-method tuples until the relevant contract is repeated and recorded against an exact commit.

## Catalog and launch contract

The supported route prefers Omarchy's scoped `appLibrary` for catalog, icon, refresh, and launch callbacks. A read-only trace of the installed Omarchy 4.0.4 loader found a scoped `PluginAppLibraryApi`, but real provider callback and launch behavior has not been accepted for the 1.0 candidate.

The fallback uses Quickshell's typed `DesktopEntries` objects and `DesktopEntry.execute()`. It never reads or parses desktop `Exec`. Quickshell 0.3.1 documents that this execute path ignores terminal execution and field codes, so fallback dispatch is not advertised as complete support for Terminal=true, field-code, DBus-activation, or every desktop-entry case. A started scope/process or a nonthrowing call proves dispatch only, not that a GUI opened or an existing single-instance client activated.

Before 1.0, the supported scoped route must launch an approved native GUI app, Flatpak GUI app, and Terminal=true desktop app on the exact tuple, or the operator must explicitly narrow the public scope. No raw-command fallback may be added to manufacture compatibility.

The catalog deliberately excludes entries matching the existing helper/client/server/url-handler heuristic. This is project policy rather than a complete implementation of the Desktop Entry Specification and can hide a legitimate app with one of those suffixes. Changing that policy requires model fixtures and compatibility review.

Absolute local icon paths worked in an isolated fixture. Arbitrary live user icons and theme invalidation are not yet accepted.

## Search, identity, and capacity

- Desktop identity preserves punctuation and case and folds only a trailing `.desktop` suffix. Config pins, hidden IDs, aliases, copied IDs, and dispatch IDs are exact.
- Unicode labels and queries are preserved by the model and Qt characterization. Backspace removes one Unicode codepoint, not necessarily one grapheme cluster.
- IME composition, dead keys, full localization, and grapheme-aware editing are not claimed.
- The complete catalog is searched. `spiral.maxItems` renders at most 40 ranked app/action nodes; this is not a 40-app installation limit. Apps beyond the initial 40 must remain searchable before release acceptance.
- Pins accept 40 unique exact IDs; hidden accepts 200; runtime aliases accept 200 strings total across all IDs.

## Output behavior

`behaviour.monitor` accepts:

- `focused` (default): the output selected by the current focus behavior.
- a nonnegative integer: the current zero-based screen enumeration index; a missing index falls back to focused.
- `primary`: compatibility spelling for `screens[0]` in config version 1. This means first enumerated output, not a proven compositor primary.

Focused-screen changes, output reordering/hotplug, mixed scale, numeric fallback, compact logical sizes, high-contrast/large-font themes, and multiple physical outputs remain NOT RUN for the candidate. Do not infer them from geometry SVGs or model clamps.

## Persistence and installation scope

The supported installation paths are a reviewed Omarchy-managed checkout followed by `install.sh`, or `install.sh` from a reviewed source/archive directory to create an allowlisted copied runtime. The helper creates the state directory as 0700 and config/history/cache files as 0600. Actual FileView saves preserved those modes in an installed-style fixture.

Direct source execution without the installer is unsupported: isolated first creation produced ordinary 0755 directories and 0644 files. It must not be promoted as an install shortcut.

Malformed, structurally invalid, and unsupported-version documents retain last-good model state. Installed-equivalent offscreen tests exercise watched malformed/null config and history reloads, rapid exact-ID saves, failed-save retry in one process, an external edit during a pending save, and preservation of 0600 files/0700 state directories across actual FileView saves. Full cache-corruption recovery through the launcher's complete QML warmup path remains pending.

## Evidence needed for a new tuple

Record the exact source commit and package versions, provider path, installation mode, logical resolution and scale, theme/font/input method, focused/numeric/first-output behavior, real native/Flatpak/Terminal=true activation, config/history recovery, and reviewed UI/input captures. Add a tuple only after the applicable gates pass; never replace missing evidence with a lower-bound claim.
