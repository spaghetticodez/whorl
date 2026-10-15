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

The supported route prefers Omarchy's scoped `appLibrary` for catalog, icon, refresh, and launch callbacks. The installed Omarchy 4.0.4 source declares that API, but live diagnostics received a null direct app-library capability. WHORL's derived binding correctly matched that null value; an existing API type is not evidence of a usable injected instance. Real scoped-provider callbacks and launch behavior have not been accepted for the 1.0 candidate.

The fallback uses Quickshell's typed `DesktopEntries` objects and `DesktopEntry.execute()`. It never reads or parses desktop `Exec`. Quickshell 0.3.1 documents that this execute path ignores terminal execution and field codes, so fallback dispatch is not advertised as complete support for Terminal=true, field-code, DBus-activation, or every desktop-entry case. A started scope/process or a nonthrowing call proves dispatch only, not that a GUI opened or an existing single-instance client activated.

Before 1.0, the supported scoped route must launch an approved native GUI app, Flatpak GUI app, and Terminal=true desktop app on the exact tuple, or the operator must explicitly narrow the public scope. No raw-command fallback may be added to manufacture compatibility.

The catalog deliberately excludes entries matching the existing helper/client/server/url-handler heuristic. This is project policy rather than a complete implementation of the Desktop Entry Specification and can hide a legitimate app with one of those suffixes. Changing that policy requires model fixtures and compatibility review.

Absolute local icon paths worked in an isolated fixture. Arbitrary live user icons and theme invalidation are not yet accepted.

## Known host issue: manifest transport and capability revocation

The inspected Omarchy 4.0.4 host snapshot has a reproducible Qt model/delegate representation defect. Registry `kinds` starts as a JavaScript Array, but the nested value transported through `Instantiator.modelData` fails `Array.isArray`. The host can therefore omit the scoped app library while the JSON-cloned public manifest still identifies a menu. A later profile comparison against the original registry can revoke the scoped shell. Native diagnostic timestamps established null direct/derived app-library values and shell-reference loss before the diagnostic's restoration began.

An isolated Qt 6.11.2 experiment reproduced both symptoms using the actual production kind/profile/cache/prune functions. A host-source patch normalizing the internal delegate manifest passed a RED/GREEN regression: the app library exists, the shell survives unchanged-registry pruning, deliberately mismatched profiles are still revoked, and malformed/unknown kinds remain denied. The matching `v4.0.4` source checkout was corrected and rebuilt as local package `omarchy 4.0.4-1.1`; comparison with the original cached package found only the expected `shell/shell.qml` content change across 1,730 payload entries, with metadata modes/owners preserved. The package was installed through the package manager, and its integrity check reported zero altered files. A root snapshot and the original signed cached package provide rollback. No upstream fixed version is claimed.

The single live acceptance attempt was stopped before input because exclusive launcher keyboard ownership could not be attested by the chosen focus check. No target application was launched, so native, Flatpak and Terminal=true acceptance remain open. WHORL's original runtime/config/state were restored; the local corrective host package remains installed. This outcome does not establish that the launcher lacks keyboard focus; it establishes that the automated safety gate could not prove ownership.

The advertised supported-provider and Terminal=true gates remain blocked until the exact WHORL candidate passes real launch acceptance on the corrected host. WHORL does not patch `/usr/share/omarchy`, replace the shell's capability checks, or parse application command data to hide incompatibility. These host findings do not revoke historical acceptance claims for earlier exact captures, but they prohibit treating an uncorrected affected tuple or an unaccepted corrected tuple as a new 1.0 PASS.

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
