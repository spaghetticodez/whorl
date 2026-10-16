# Compatibility

WHORL records tested tuples rather than inferred minimum versions. A successful IPC call or nonthrowing dispatch is not application launch proof. Version 1.0.0 is a private, unsigned solo-project release, not a universal desktop-compatibility claim.

## Tested tuples

| Product/source | Omarchy | Quickshell / Qt | Hyprland | Display | Coverage |
|---|---|---|---|---|---|
| 1.0.0 implementation (unchanged from `cda05c5`, with release version/docs reconciled) | local corrected 4.0.4-1.1 | 0.3.1-1 / 6.11.2 | 0.56.2-2 Lua config | single 3440×1440, scale 1 | Focused real-host scoped native/Flatpak/Terminal=true GUI launches; process-local Qt key/pointer/wheel events; search/zero results/Escape; pin/hide persistence; full-launcher corrupt-cache recovery. Private diagnostic adapter; not physical-input or independent visual acceptance. |
| 0.6.0 historical private release | 4.0.4 | 0.3.1 | 0.56.2 Lua config | single 3440×1440 | Partial search/zero results/pin/hide/copy/Escape smoke and operator-confirmed Stremio launch; no independent visual review. |
| 0.2.0 historical release | 4.0.4 | 0.3.1 | 0.56.2 Lua config | single 3440×1440 | Reviewed live capture, keyboard/pointer/wheel/theme switch and native launch. Historical warm-open figures are not a 1.0 performance guarantee. |

No compatibility is claimed for untested versions, outputs, scales or input methods. See `docs/release-1.0.md` for the verification route and explicit remaining limits.

## Catalog and launch contract

The preferred route is Omarchy's scoped `appLibrary` for catalog, icon, refresh and launch callbacks. On the corrected tuple, the real host injected the library and native, Flatpak and Terminal=true activation produced genuinely new compositor clients. The terminal fixture also produced an execution marker. Those checks exercised existing production input/dispatch bodies through a private process-local Qt adapter; the adapter is not shipped.

The fallback uses typed `DesktopEntries` objects and `DesktopEntry.execute()`, never raw desktop `Exec`. Quickshell 0.3.1 ignores terminal execution and field codes on this path. Fallback dispatch is not complete support for Terminal=true, field codes, DBus activation, single-instance activation or every desktop-entry case. No raw-command parser is permitted to manufacture compatibility.

The helper/client/server/url-handler exclusion heuristic is project policy, not complete Desktop Entry Specification coverage, and can hide legitimate entries. Absolute local icons passed an isolated fixture; arbitrary icons and live theme invalidation are not blanket-tested claims.

## Known host issue: manifest transport

The inspected stock Omarchy 4.0.4 snapshot has a reproducible Qt delegate-transport defect: nested manifest `kinds` can fail `Array.isArray`, omitting the app library and causing later scoped-shell revocation. A production-function Qt regression reproduced this and verified an internal manifest-normalization correction while retaining mismatch revocation and malformed/unknown-kind denial.

The operator's local package `omarchy 4.0.4-1.1` integrates that host correction. Its payload differs from the original package only in `shell/shell.qml`, and installed integrity checks report zero altered files. The correction is **not an upstream fixed-version claim and is not bundled in WHORL**. Affected stock hosts are not equivalent to the tested tuple. WHORL does not patch `/usr/share/omarchy`, bypass capabilities or parse desktop command data. Use a separately reviewed package/source correction path, not hand edits to system files.

The earlier live attempt stopped because an active-window-based safety check could not attest layer keyboard ownership. The 1.0 smoke used process-local Qt events instead of weakening that gate or injecting global input. Physical keyboard routing remains outside that automated evidence.

## Search, identity and capacity

- Desktop identity preserves case and punctuation and folds only a trailing `.desktop` suffix for identity comparison. Use the exact displayed/copied ID for config pins, hidden entries and aliases.
- Unicode model/query matching is verified, including a full-QML Unicode alias query. Physical Unicode typing, IME composition, dead keys and full localization are not claimed. Backspace removes one codepoint, not necessarily one grapheme cluster.
- Ranking searches the complete catalog before rendering at most 40 nodes. Pins accept 40 IDs, hidden accepts 200, and runtime aliases accept 200 strings total.
- Fuzzy queries can legitimately match several apps; exact alias quality determines ranking, not an assumption of one result.

## Output and appearance limits

`behaviour.monitor` accepts `focused` (default), a zero-based enumeration index (missing indices fall back to focused), or `primary` (schema-1 spelling for `screens[0]`, **not a proven compositor primary**).

Multiple physical outputs, mixed scale, focus changes between outputs, enumeration/hotplug, compact real-QML layouts and theme/font matrices were not exercised in the 1.0 smoke. Geometry SVG/model tests do not establish QML pixels. Captures remain private and have no independent visual sign-off.

## Persistence and installation

Use a reviewed Omarchy-managed checkout followed by `install.sh`, or the helper's allowlisted copied runtime. State directories are 0700; config/history/cache files are 0600. Direct source execution without installer-established private modes is unsupported.

Model and isolated FileView tests cover malformed/non-object/unsupported-version retention, watched invalid config/history, rapid saves, failed-save retry, pending-save external edits and private modes. The focused real-host smoke additionally rebuilt an invalid cache through the complete launcher and saved pin/hide changes across reopening. Disposable-HOME lifecycle tests cover copied/managed setup, rollback, reset, uninstall, purge and XDG paths; they are not a live destructive uninstall or outsider onboarding claim.

URL/theme actions retain closed validation and process-fixture coverage; no live network/theme-changing action session was performed for 1.0. No full input-latency, 30-open or idle-resource guarantee is made.
