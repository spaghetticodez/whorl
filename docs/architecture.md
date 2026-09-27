# WHORL architecture

WHORL (`spaghetticodez.spiral-launcher`) is a third-party Omarchy `menu` plugin whose visual surface is a fullscreen `PanelWindow` in the `spaghetticodez-spiral-launcher` layer namespace. `menu` is intentional because scoped `shell.appLibrary` is the preferred catalog, icon, and launch service. On the tested Omarchy 4.0.4 stack that property can be null for a third-party menu plugin, so WHORL includes an approved typed Quickshell fallback. `keepLoaded` avoids process startup and catalog rescanning on every open.

## Data flow and safety boundaries

1. On open, a deterministic fingerprint of desktop ids and inert display/search fields (name, generic name, keywords, icon) selects a versioned persistent catalog snapshot or rebuilds it from the sources below. The snapshot contains only inert display/search fields and a typed-launch marker, never raw `Exec` strings or executable launch data.
2. Scoped `shell.appLibrary` is the preferred app catalog source; otherwise WHORL reads `DesktopEntries.applications.values`. Validated config actions are converted to inert catalog rows and mixed with apps before pin, hidden, alias, query, frecency, and 40-item cap processing. The fallback resolves a cached app id to its typed `DesktopEntry` only at launch.
3. Activation hides the layer and schedules dispatch on the next event-loop turn. Apps use `appLibrary.launch(id, name)` or typed `DesktopEntry.execute()`; usage is recorded after a dispatch call returns without throwing (not after application-level success). Actions pass through a pure closed-kind decision: `url` becomes `xdg-open` plus one validated HTTP(S) argv item; `omarchy-theme` becomes `omarchy theme set` plus one validated theme argv item. Action usage is recorded only when Quickshell `Process.started` confirms startup, not on selection or process exit; a late start after the two-second timeout is intentionally not counted. `custom-command` and every unknown kind are rejected. No path accepts a free-form shell command, and raw desktop `Exec` strings never cross the model boundary.
4. QML catalog text uses `Text.PlainText`; catalog strings are never QML, HTML, Lua, or shell source.
5. Config and usage parsing are pure, tested model functions. Invalid reloads retain the last good normalized values.

The theme comes from Omarchy's `Color.menu`, core `Color` values, and `Style` tokens. WHORL has no theme parser.

## Geometry and rendering

`SpiralModel.spiralPoint` uses `r = r0 + ((r1-r0)/thetaMax) * theta`, with a responsive center and end radius. `SpiralCanvas.qml` samples the same Archimedean equation. `Repeater.model` is a stable count and each `AppNode` looks up its row by index, avoiding delegate destruction during orbit motion.

The left orbit, centered search pill, right detail block, and footer adapt from 16:10 through 21:9. Pure model calculations clamp node centers to the active viewport.

## Lifecycle and input

`open`, `close`, `dismiss`, and `toggle` implement the Omarchy plugin contract. Opening clears search and selection, refreshes icons, rebuilds from the cached catalog, and focuses the key catcher on the next QML turn. Catalog changes and filtering are debounced.

Keyboard, hover after real pointer motion, click, and thresholded wheel controls update one selection index. Escape clears a non-empty query first, otherwise dismisses. Focus-loss closing is configurable. Pin/hide writes do not become active until the atomic `FileView.saved` confirmation; failed saves retain the last persisted config and display an error, and full pin/hide lists are rejected before writing. Duplicate action ids that collide with app ids are rejected with an on-screen warning, preserving the app. Provider failure withholds all launch rows (including actions), shows an error and offers `Ctrl+R` retry; a successfully loaded empty app catalog still supports configured actions.

## Files and persistence

- repository/install root: the repository root containing `manifest.json`
- installed plugin: `~/.config/omarchy/plugins/spaghetticodez.spiral-launcher/`
- config: `~/.config/omarchy/spiral-launcher.json`
- state: `~/.local/state/spiral-launcher/{usage.json,catalog-cache.json}` (or the corresponding `XDG_STATE_HOME` path)
- exact optional/required Lua markers: `~/.config/hypr/bindings.lua`, `~/.config/hypr/looknfeel.lua`

The config shape is declared in `config.schema.json` (JSON Schema, draft 2020-12). Its ranges and defaults mirror `normalizeConfig` in `SpiralModel.js`; the model test `config schema matches normalizeConfig defaults and ranges` fails if the two drift. `tools/validate_config.py` validates a config file against the schema with no third-party dependencies (cross-checking the `jsonschema` package when installed), and CI runs it against `defaults.json`. `tools/reset-config.sh` restores the shipped defaults: it backs up the existing config to `spiral-launcher.json.bak-<timestamp>` (only if one exists) and writes `defaults.json` to the config path with mode `0600`. The reset is idempotent and has no marker, layer, or shell side effects.

No install path targets `/usr/share/omarchy` or `~/.local/share/omarchy`. Marker insertion/removal is exact and fails closed on ambiguous or modified blocks. Source-copy setup validates an allowlisted staging tree before atomically replacing a non-Git destination; in-place setup preserves Omarchy-managed Git metadata.

Release bundles use a separate explicit source allowlist. GNU tar fixes path order, modification time, ownership, and archive format; gzip omits timestamps. The release key remains outside the repository, and signing tooling can be exercised without key access using `--dry-run`.

## Accepted baseline and limits

Source acceptance includes Node model and deterministic geometry checks, isolated temp-home lifecycle tests, host-only offscreen Quickshell config/Process tests, `qmllint`, and `omarchy plugin validate`. The root `*Harness.qml` files are test-only, absent from the runtime copy and release allowlists. The geometry SVG golden is not a QML pixel capture. Omarchy 4.0.4 live acceptance passed visual, theme-switch, keyboard/pointer/wheel, typed native launch, and Flatpak dispatch checks at 3440x1440 for the 0.2.0 baseline. Thirty warm opens then measured a 51.2 ms median, 54.0 ms p95, and 54.4 ms maximum. The 0.6.0 development worktree has no corresponding installed/live acceptance or published release; multi-monitor, catalog-provider failure injection, and current-theme action dispatch still need operator-approved live checks. See README host preflight commands.

Multi-monitor placement still follows Quickshell fullscreen layer-surface behavior and was not established by the accepted single-monitor sign-off.
