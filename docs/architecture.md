# WHORL architecture

WHORL (`spaghetticodez.spiral-launcher`) is a third-party Omarchy `menu` plugin whose visual surface is a fullscreen `PanelWindow` in the `spaghetticodez-spiral-launcher` layer namespace. `menu` is intentional because scoped `shell.appLibrary` is the preferred catalog, icon, and launch service. A read-only trace of the Omarchy 4.0.4 loader identified its injected `PluginAppLibraryApi`. Focused real-host checks on the local corrected 4.0.4-1.1 package verified scoped native, Flatpak and Terminal=true launches with a private process-local Qt input adapter. WHORL retains a constrained typed Quickshell fallback; Quickshell 0.3.1 ignores terminal execution and field codes on that path. `keepLoaded` avoids process startup and catalog rescanning on every open.

## Data flow and safety boundaries

1. On open, a deterministic fingerprint of desktop ids and inert display/search fields (name, generic name, keywords, icon) selects a versioned persistent catalog snapshot or rebuilds it from the sources below. The snapshot contains only inert display/search fields and a typed-launch marker, never raw `Exec` strings or executable launch data.
2. Scoped `shell.appLibrary` is the preferred app catalog source; otherwise WHORL reads `DesktopEntries.applications.values`. Validated config actions are converted to inert catalog rows and mixed with apps before pin, hidden, alias, query, frecency, and 40-item cap processing. The fallback resolves a cached app id to its typed `DesktopEntry` only at launch.
3. Activation hides the layer and schedules dispatch on the next event-loop turn. Apps use `appLibrary.launch(id, name)` or typed `DesktopEntry.execute()`; usage is recorded after a dispatch call returns without throwing (not after application-level success). Actions pass through a pure closed-kind decision: `url` becomes `xdg-open` plus one validated HTTP(S) argv item; `omarchy-theme` becomes `omarchy theme set` plus one validated theme argv item. Action usage is recorded only when Quickshell `Process.started` confirms startup, not on selection or process exit; a late start after the two-second timeout is intentionally not counted. `custom-command` and every unknown kind are rejected. No path accepts a free-form shell command, and raw desktop `Exec` strings never cross the model boundary.
4. Core gates are a constant set of seven top-level Omarchy menu sections (`root`, `install`, `update`, `setup`, `system`, `appearance`, `remove`). They are not catalog rows, config, pins or usage. Activation uses the same hide-then-dispatch path and starts `omarchy menu summon <route>`. Gates do not depend on the app catalog, so they still work when the provider fails.
   - `CoreMenuSource.qml` reads Omarchy's menu files (`$OMARCHY_PATH/default/omarchy/omarchy-menu.jsonc` and `~/.config/omarchy/extensions/omarchy-menu.jsonc`, user rows replacing default rows per id). `parseCoreMenuText` keeps only id, parent, kind, a has-condition flag, label and icon; `action`, `when`, `checked` and `disabled` strings are never stored. A read that is not a menu keeps the previous rows.
   - The first activation of Install, Remove, Update, Setup or Style replaces the spiral rows with that section: direct submenus, reviewed openers (`CORE_OPENERS`: single actions that only open a picker or terminal) and an "All of …" row. Rows with a `when` condition and links are hidden because WHORL never runs Omarchy's shell conditions. Activating the active gate again, System or the root opens the whole section.
   - `coreRouteDecision` allows a section from the gate set, a direct submenu matching `<section>.<id>`, or an id in `CORE_OPENERS`. Any other single item is unreachable: `omarchy menu summon <leaf>` runs the leaf immediately and skips its condition. An opener id redefined in the user extension file is hidden, because only the shipped definition was reviewed. A host-conditional test re-checks every opener's shipped action string so an Omarchy change forces a new review. Inside an unwound section, search never lights gates and a no-match Enter does nothing.
5. QML catalog text uses `Text.PlainText`; catalog strings are never QML, HTML, Lua, or shell source.
6. Config and usage parsing are pure, tested model functions. Invalid reloads retain the last good normalized values.

## Language

`LanguageSource.qml` reads Omarchy's language file (`OMARCHY_LANGUAGE_FILE`, else `$XDG_CONFIG_HOME/omarchy/language`, else English) with the same code rule as Omarchy's `I18n`, and reloads it on every open. It never writes the file and does not depend on the `I18n` singleton, so older shells without it still load WHORL. For a non-English language it also reads Omarchy's `default/i18n/<code>/shell.json` and `menu.json`.

`WhorlStrings.buildStrings` layers, lowest first: WHORL's English catalog; for non-English languages a short list of Omarchy shell words (`common.search`, `common.loading`, `common.noMatches`, `common.noMatchesFor`, `common.apply`, `common.cancel`) and Omarchy's menu labels for the Core sections; then WHORL's own catalog for the language or its base code. Each string falls back to English on its own. Catalog values are plain text: control characters are stripped, `%1`..`%9` are filled once, and a missing or malformed catalog leaves English. Omarchy's `menu.json` labels are applied to the default menu rows before the user extension merge, as Omarchy does; the English label stays searchable, and gate search matches both.

The theme comes from Omarchy's `Color.menu`, core `Color` values, and `Style` tokens. WHORL has no theme parser.

## Geometry and rendering

`SpiralModel.spiralPoint` uses `r = r0 + ((r1-r0)/thetaMax) * theta`, with a responsive center and end radius. `SpiralCanvas.qml` samples the same Archimedean equation. `Repeater.model` is a stable count and each `AppNode` looks up its row by index, avoiding delegate destruction during orbit motion.

`CoreHub.qml` draws the Core: a fixed seven-cell pointy-top honeycomb centred on the spiral origin (`coreLayout`). It does not follow the orbit shift. `coreStartRadius` only ever grows the effective `r0` so the selected node (scale 1.2 plus its ring) clears the honeycomb; the Archimedean equation is unchanged.

The left orbit, centered search pill, right detail block, and footer adapt from 16:10 through 21:9. Pure model calculations clamp node centers to the active viewport.

## Lifecycle and input

`open`, `close`, `dismiss`, and `toggle` implement the Omarchy plugin contract. Opening clears search and selection, refreshes icons, rebuilds from the cached catalog, and focuses the key catcher on the next QML turn. Search filtering rebuilds synchronously; provider/catalog changes use their bounded lifecycle paths.

Keyboard, hover after real pointer motion, click, and thresholded wheel controls update one selection index. Search ranking is synchronous so Enter/pin/hide/copy cannot target the previous query result. Escape clears a non-empty query first, otherwise dismisses; the deprecated `clearFilterOnEscapeFirst` key remains accepted but has no effect. Focus-loss closing is configurable. Pin/hide writes do not become active until the atomic `FileView.saved` confirmation; failed saves retain the last persisted config and display an error, and full pin/hide lists are rejected before writing. Duplicate action ids that collide with app ids are rejected with an on-screen warning, preserving the app. Provider failure withholds all launch rows (including actions), shows an error and offers `Ctrl+R` retry; a successfully loaded empty app catalog still supports configured actions.

## Files and persistence

- repository/install root: the repository root containing `manifest.json`
- installed plugin: `~/.config/omarchy/plugins/spaghetticodez.spiral-launcher/`
- config: `~/.config/omarchy/spiral-launcher.json`
- state: `~/.local/state/spiral-launcher/{usage.json,catalog-cache.json}` (or the corresponding `XDG_STATE_HOME` path)
- exact optional/required Lua markers: `~/.config/hypr/bindings.lua`, `~/.config/hypr/looknfeel.lua`

The config shape is declared in `config.schema.json` (JSON Schema, draft 2020-12). Its ranges and defaults mirror `normalizeConfig` in `SpiralModel.js`; the model test `config schema matches normalizeConfig defaults and ranges` fails if the two drift. The strict validator requires a complete valid document, while runtime normalization accepts valid partial objects and supplies field defaults; malformed, structurally invalid, and unsupported-version reloads retain last-good state. `tools/validate_config.py` has no third-party dependency (and cross-checks `jsonschema` when installed). `tools/reset-config.sh` restores shipped defaults after creating a unique private `spiral-launcher.json.bak-<timestamp>.<suffix>` when a config exists. The reset is idempotent and has no marker, layer, or shell side effects.

No install path targets `/usr/share/omarchy` or `~/.local/share/omarchy`. Marker insertion/removal is exact and fails closed on ambiguous or modified blocks. Source-copy setup validates an allowlisted staging tree before atomically replacing a non-Git destination; in-place setup preserves Omarchy-managed Git metadata.

Installed runtime copies and release bundles use separate explicit allowlists. The runtime contains operator-facing recovery/schema/docs but excludes QML harnesses and tests; the source bundle includes matching test-only fixtures so extracted source can reproduce its checks. GNU tar fixes path order, modification time, ownership, and archive format; gzip omits timestamps. Signing preflight binds an exact clean tracked HEAD to a freshly reproduced archive before mutation. The release key remains outside the repository, and no tag/signature/key operation is implied by `--dry-run`.

## Accepted baseline and limits

Version 1.2 adds a bounded, fading trail sampled from the same spiral geometry, a captured-target launch pulse cancelled on close/focus loss, launcher-local favorite slots and persisted motion profiles. Off disables transitions and decoration; Full rotation is gated by actual overlay visibility. Apps still launch through the same typed APIs only after hiding the overlay.

Historical checks include model/geometry tests, disposable-HOME lifecycle cases, FileView config/history/save-race tests, QML lint and clean-payload validation. Version 1.0 established scoped native/Flatpak/terminal launches and full-launcher cache recovery on the corrected host. Version 1.1 adds process-local Qt checks for favorite scope/order/removal, preset/slider preview, Cancel/Apply/reopening and a native launch from Favorites. `SettingsPanelHarness.qml` exercises the real Qt controls in isolation and is excluded from installed runtimes. These checks do not imply physical-input, independent visual, broad display/theme or performance-budget acceptance. See `docs/compatibility.md` for the tested tuple and limits.

Multi-monitor placement still follows Quickshell fullscreen layer-surface behavior and was not established by the accepted single-monitor sign-off. In config version 1, `primary` selects `screens[0]` (first enumerated output), not a proven compositor primary.
