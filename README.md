# WHORL Spiral Launcher

WHORL is a keep-loaded Omarchy Quickshell application and typed-action launcher. It renders a true Archimedean spiral with real application icons, fuzzy search, frecency ranking, and keyboard, pointer, and wheel controls.

WHORL prefers the shell's scoped `appLibrary` for discovery, icons, and launching. If that service is unavailable, it uses Quickshell's typed `DesktopEntries` catalog and calls `DesktopEntry.execute()`. It never reads, parses, or evaluates desktop-entry `Exec` strings.

## Compatibility

WHORL 0.6.0 is the private, unsigned release identity. The 0.5.0 baseline added pin/hide/copy controls and two-step Escape. The 0.6 live overlay smoke was partial: search, zero results, pin/hide/copy, and Escape were checked at 3440×1440 and the operator confirmed a Stremio Flatpak GUI launch, but the captures were not independently human visually reviewed. The 0.2.0 baseline remains the last fully reviewed live capture. These versions were checked against:

- Omarchy 4.0.4
- Quickshell 0.3.1
- Hyprland 0.56.2 with Lua config

The setup helper requires `omarchy`, `omarchy-shell`, `python3`, and `hyprctl`. Archive/source-copy installation also requires `rsync`.

## Security notice

Omarchy plugins run as unsandboxed code inside `omarchy-shell` and can reach the ordinary shared QML scene. Review the repository before enabling it. The scoped host interface is a capability boundary, not a sandbox.

This repository is private. Access to `https://github.com/spaghetticodez/whorl` and authenticated Git access are required.

## Install from the private repository

Authenticate a collaborator account, configure Git credentials, and let Omarchy clone the repository into its managed plugin path:

    gh auth status
    gh auth setup-git
    omarchy plugin add https://github.com/spaghetticodez/whorl.git --yes
    cd ~/.config/omarchy/plugins/spaghetticodez.spiral-launcher
    ./install.sh

`omarchy plugin add` clones and validates plugins but deliberately does not run plugin hooks. Running `install.sh` afterward is required: it initializes private config/state, adds the layer-rule marker, rescans, enables WHORL, and restarts the shell. When run from the Omarchy-managed checkout, the helper validates in place and preserves `.git`.

The default setup never changes `SUPER+SPACE`. To opt in to the additional `SUPER + CTRL + ALT + SPACE` binding, use:

    ./install.sh --with-keybind

Summon or toggle without a binding:

    omarchy-shell shell summon spaghetticodez.spiral-launcher '{}'
    omarchy-shell shell toggle spaghetticodez.spiral-launcher '{}'

## Install from a reviewed source directory

A collaborator may instead clone to a separate source directory and copy the allowlisted runtime payload into Omarchy:

    gh repo clone spaghetticodez/whorl ~/src/whorl
    cd ~/src/whorl
    ./install.sh

This path atomically replaces an existing non-Git plugin copy after validating a staging directory. It refuses to overwrite a different Git checkout. Do not extract or clone unreviewed source and execute its setup helper.

## Update and migration

For an Omarchy-managed checkout:

    omarchy plugin update spaghetticodez.spiral-launcher --yes
    cd ~/.config/omarchy/plugins/spaghetticodez.spiral-launcher
    ./install.sh

Run the helper after every update because Omarchy does not run hooks. WHORL is keep-loaded, so source changes require `omarchy restart shell`; the helper performs that restart.

To migrate an older copied installation while preserving preferences and history, run its `./uninstall.sh` without `--purge`, install from the private repository as above, and then run the new `./install.sh`. Existing config and usage files are preserved.

## Files changed by setup

- plugin checkout/copy: `~/.config/omarchy/plugins/spaghetticodez.spiral-launcher/`
- config, created only when absent with mode `0600`: `$XDG_CONFIG_HOME/omarchy/spiral-launcher.json` (fallback `~/.config/omarchy/spiral-launcher.json`)
- usage and catalog state: `$XDG_STATE_HOME/spiral-launcher/{usage.json,catalog-cache.json}` (fallback `~/.local/state/spiral-launcher/`; directory `0700`, files `0600`)
- exact marked layer-rule block: `~/.config/hypr/looknfeel.lua`
- optional exact marked keybind block: `~/.config/hypr/bindings.lua`

The Lua marker files are Hyprland-owned and intentionally do not follow `XDG_CONFIG_HOME`. The plugin checkout remains in Omarchy's fixed `~/.config/omarchy/plugins/` location. Relative or root XDG values are ignored in favor of the fallbacks. No setup path writes under `/usr/share/omarchy` or `~/.local/share/omarchy`.

## Controls

- arrows or Tab / Shift+Tab: next / previous application
- typing: filter by name, generic name, keywords, or desktop id
- Backspace: remove one Unicode codepoint
- Ctrl+Backspace: clear the filter
- Ctrl+P: pin / unpin the selected app or action
- Ctrl+H: hide / unhide the selected app or action
- Ctrl+C: copy the selected desktop id to the clipboard
- Enter: close WHORL, then launch through scoped `appLibrary` or typed `DesktopEntry.execute()`
- pointer move + hover: select; click selected app: launch
- wheel: move one selection per threshold
- Escape: clear the filter if one is active, otherwise close; click outside: close

Apps and typed actions can be pinned or hidden directly from the launcher: select one and press `Ctrl+P` or `Ctrl+H` to toggle it in the `pinned` / `hidden` config lists. A change takes effect only after the atomic config save is confirmed; save failures and full lists show feedback instead of silently accepting a change. Hidden apps stay out of the unfiltered view but remain searchable, so typing their name brings them back for unhiding. `Ctrl+C` copies the selected desktop id to the clipboard for use in the config file. A configured action whose id collides with an app id is rejected with a visible warning; the app remains available. If the catalog provider fails, launch rows are withheld and `Ctrl+R` retries; a successfully loaded but empty app catalog still allows configured actions.

## Configuration and state

The config lives at `$XDG_CONFIG_HOME/omarchy/spiral-launcher.json`, falling back to `~/.config/omarchy/spiral-launcher.json` (mode `0600`). Usage state similarly follows `XDG_STATE_HOME`, with `~/.local/state` as its fallback. When an override is set and its target file is absent or empty, `install.sh` copies a non-empty legacy file into the XDG location without deleting the legacy copy. This one-time write-through migration preserves config and usage data and reapplies file mode `0600` and state-directory mode `0700`.

The config shape is declared in `config.schema.json` (JSON Schema, draft 2020-12); the shipped defaults are in `defaults.json`. Invalid fields fall back independently. Malformed JSON leaves the last good in-memory config active and logs one warning.

### Typed actions

The optional `actions` array adds reviewed records to the same ranked spiral. Actions can be pinned or aliased by id and show an `A` badge. At most 40 actions are accepted:

    "actions": [
      { "id": "theme-catppuccin", "label": "Use Catppuccin", "kind": "omarchy-theme", "target": "catppuccin" },
      { "id": "whorl-docs", "label": "Open WHORL docs", "kind": "url", "target": "https://github.com/spaghetticodez/whorl" }
    ]

The allowlist is closed: only `omarchy-theme` and `url` are accepted. Theme actions call `omarchy theme set` with a validated name as one argv item; URL actions call `xdg-open` with one validated `http://` or `https://` URL. `custom-command`, `file://`, control characters, shell metacharacters, unknown fields, and unknown kinds are rejected. No action accepts or evaluates a free-form shell command.

### Configuration reference

Every key, its type, allowed range, and default. Ranges are enforced by `normalizeConfig` in `SpiralModel.js` and declared in `config.schema.json`; keep the two in sync when either changes (the model test `config schema matches normalizeConfig defaults and ranges` fails otherwise).

| Key | Type | Range | Default |
| --- | --- | --- | --- |
| `version` | integer | `1` | `1` |
| `actions` | typed action array | up to 40 `url` / `omarchy-theme` records | `[]` |
| `hidden` | string array | up to 200 desktop ids | `[]` |
| `spiral.turns` | number | 0.25 – 8 | `2.15` |
| `spiral.startRadius` | number | 0 – 1000 | `88` |
| `spiral.endRadiusRatio` | number | 0.1 – 0.9 | `0.42` |
| `spiral.startAngleDeg` | number | -3600 – 3600 | `210` |
| `spiral.direction` | string | `cw`, `ccw` | `cw` |
| `spiral.maxItems` | integer | 1 – 40 | `40` |
| `appearance.iconSize` | number | 24 – 160 | `64` |
| `appearance.outerIconScale` | number | 0.25 – 1 | `0.65` |
| `appearance.dimOpacity` | number | 0 – 0.95 | `0.55` |
| `appearance.showArm` | boolean | — | `true` |
| `appearance.scanlines` | boolean | — | `false` |
| `animation.openMs` | integer | 0 – 2000 | `180` |
| `animation.closeMs` | integer | 0 – 2000 | `120` |
| `animation.orbitMs` | integer | 0 – 2000 | `180` |
| `behaviour.closeOnFocusLoss` | boolean | — | `true` |
| `behaviour.clearFilterOnEscapeFirst` | boolean | — (deprecated, no effect since 0.5.0) | `false` |
| `behaviour.monitor` | string or integer | `focused`, `primary`, or zero-based monitor index | `focused` |

Out-of-range, wrong-type, or unknown values are normalized back to the defaults per field; a whole missing section falls back to its defaults. Hidden ids are removed before ranking and before the 40-item cap. A listed pin that is also hidden stays hidden. A missing `hidden` key is an empty list, so older config files keep loading.

### Reset to defaults

From the installed checkout or a matching source tree:

    ./tools/reset-config.sh

This backs up the existing config to `spiral-launcher.json.bak-<timestamp>` (only if a config exists) and then writes the shipped `defaults.json` content to the config path with mode `0600`. It is idempotent and touches nothing else: no marker, layer, or shell changes. Usage history is preserved.

### Validate a config

`tools/validate_config.py` checks a config file against `config.schema.json` with no third-party dependencies (it cross-checks against the `jsonschema` package when one is installed):

    python3 tools/validate_config.py --schema config.schema.json "${XDG_CONFIG_HOME:-$HOME/.config}/omarchy/spiral-launcher.json"

Frecency, the catalog cache, and launch dispatch are specified in `docs/architecture.md`. The cache stores display fields and a typed-launch marker only — never a raw desktop `Exec` string.

Colors and dimensions bind to Omarchy's live `Color` and `Style` singletons. WHORL does not parse a palette file.

## Uninstall

From the installed checkout or a matching source tree:

    ./uninstall.sh

This disables WHORL, removes its installed checkout/copy and exact Lua marker blocks, and preserves config and usage state. Ambiguous or modified marker blocks fail closed. To remove preferences and history too:

    ./uninstall.sh --purge

Do not use `--purge` unless loss of launcher preferences and history is intended.

## Development and release checks

Portable checks (the offscreen Quickshell regressions below require a host with `qs` and Qt installed; they are not run by the portable GitHub CI runner):

    node --test tests/spiral-model.test.js
    node tests/visual/visual-regression.test.js
    bash tests/install.test.sh
    bash tests/xdg-paths.test.sh
    bash -n install.sh uninstall.sh tools/build-release.sh tools/reset-config.sh tools/sign-release.sh tests/install.test.sh tests/xdg-paths.test.sh
    PYTHONPYCACHEPREFIX="${TMPDIR:-/tmp}/whorl-pycache" python3 -m py_compile tools/marker_edit.py tools/validate_config.py
    python3 tools/validate_config.py --schema config.schema.json defaults.json

Operator-run QML host preflight, from a reviewed source checkout on an Omarchy/Quickshell host (no install, shell restart, live config, or keybind change):

    node --test tests/spiral-model.test.js tests/config-store.test.js tests/process-start.test.js
    /usr/lib/qt6/bin/qmllint -I /usr/share/omarchy/shell *.qml
    omarchy plugin validate .

The offscreen regressions use isolated temporary homes and root-level `*Harness.qml` test fixtures; these fixtures are excluded from the runtime copy and release allowlists. The deterministic SVG golden and compact/dense geometry tests assert model geometry, not QML pixels or a live desktop capture. Review QML lint diagnostics rather than treating an exit code alone as proof of host integration. Live summon, visual, action, and monitor acceptance require a separate operator-approved session; do not run an untrusted CI runner against the live shell.

Build and inspect the reproducible source bundle:

    tools/build-release.sh
    sha256sum --check dist/SHA256SUMS

The bundle contains only the explicit, sorted paths in `tools/release-files.txt`. A matching `SHA256SUMS` detects accidental or malicious changes relative to that checksum file, but is not independent authentication if both files come from the same compromised source. The private 0.6 release is unsigned; verify publisher identity through a trusted private channel. See `SECURITY.md`.

Standalone `qmllint` reports expected unresolved `qs.Commons` singleton warnings and may report `PanelWindow` as uncreatable outside the shell root. Missing properties and QML syntax errors are not expected.

## Known limits

- WHORL opens on the focused monitor by default; `behaviour.monitor` can select the primary monitor or a zero-based monitor index. Missing indices fall back to the focused monitor. Scoped host appLibrary/cache dispatch, pointer/wheel, focus loss, loading/retry, compact QML, and multi-monitor placement have not been validated live for 0.6.
- Rendering is capped at 40 mixed applications/actions; the full catalog is ranked before the cap.
- Compatibility beyond the tested stack above is not yet established.

See `docs/architecture.md`, `CHANGELOG.md`, `SECURITY.md`, and the MIT `LICENSE` for more detail.
