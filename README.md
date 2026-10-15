# WHORL Spiral Launcher

WHORL is an Omarchy application launcher arranged on an Archimedean spiral. Type to search, move through real application icons with the keyboard, pointer, or wheel, and press Enter to launch through a typed application API. It also supports exact-ID pins, hidden apps, aliases, frecency, and two narrowly validated action types.

WHORL is a keep-loaded, unsandboxed Quickshell plugin. Review the exact source you intend to enable. It prefers Omarchy's scoped `appLibrary`; if that service is unavailable, it uses Quickshell's typed `DesktopEntries` catalog and `DesktopEntry.execute()`. It never reads, parses, or evaluates desktop-entry `Exec` strings, and it never accepts arbitrary command actions.

No public 1.0 screenshot is included yet. The required real-desktop image must be captured from the exact candidate and independently reviewed/redacted before it enters `docs/images/`; a geometry SVG or private capture is not a product screenshot.

## Compatibility

WHORL 0.6.0 is the current private, unsigned release identity; the tracked manifest has not been bumped to 1.0. The 0.6 live overlay smoke was partial: search, zero results, pin/hide/copy, and Escape were checked at 3440×1440 and the operator confirmed a Stremio Flatpak GUI launch, but the captures were not independently human visually reviewed. The 0.2.0 baseline remains the last fully reviewed live capture. These historical versions were checked against:

- Omarchy 4.0.4
- Quickshell 0.3.1
- Hyprland 0.56.2 with Lua config

The setup helper requires `omarchy`, `omarchy-shell`, `python3`, and `hyprctl`. Archive/source-copy installation also requires `rsync`. See `docs/compatibility.md` for exact tested tuples, fallback limits, and current 1.0 blockers.

**Known host blocker:** the inspected stock Omarchy 4.0.4 shell can lose a menu's scoped app-library capability when its manifest crosses Qt's model/delegate boundary. A local corrective package, `omarchy 4.0.4-1.1`, integrates the offline-regression-tested source correction and has passed installed-package integrity checks. It is not an upstream compatibility guarantee: the exact WHORL candidate's real native, Flatpak and Terminal=true gates are still unaccepted. On an affected uncorrected host, the typed fallback is not complete Terminal=true support. Do not treat successful installation as supported-provider acceptance or manually patch `/usr/share/omarchy`; see the known-host-issue section in `docs/compatibility.md`.

The intended 1.0 distribution remains private and unsigned, using trusted collaborator access. The current candidate remains pre-release until the live and non-maintainer beta gates pass; no public release or signature is implied.

## Security notice

Omarchy plugins run as unsandboxed code inside `omarchy-shell` and can reach the ordinary shared QML scene. Review the repository before enabling it. The scoped host interface is a capability boundary, not a sandbox.

This repository is private. Access to `https://github.com/spaghetticodez/whorl` and authenticated Git access are required.

## Install from the private repository

Authenticate a collaborator account, configure Git credentials, and let Omarchy clone the repository into its managed plugin path:

    gh auth status
    gh auth setup-git
    omarchy plugin add https://github.com/spaghetticodez/whorl.git
    cd ~/.config/omarchy/plugins/spaghetticodez.spiral-launcher
    ./install.sh

Do not add `--yes` until you have reviewed the exact checkout and understand the prompt it bypasses. A moving branch name is not a cryptographic pin. For a release, verify a versioned archive/checksum and, only when one is actually published, its independently trusted signature/fingerprint before running code.

`omarchy plugin add` clones and validates plugins but deliberately does not run plugin hooks. Running `install.sh` afterward is a separate trust boundary: it initializes private config/state, adds the exact layer-rule marker, rescans, enables WHORL, and restarts the shell. Review both the plugin source and helper before execution. When run from the Omarchy-managed checkout, the helper validates in place and preserves `.git`.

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

This path atomically replaces an existing non-Git plugin copy after validating a staging directory. It refuses to overwrite a different Git checkout. Do not extract or clone unreviewed source and execute its setup helper. Running QML directly from a source directory is not a supported installation mode; use the helper so private config/state modes and the allowlisted runtime are established.

## Update and migration

For an Omarchy-managed checkout:

    omarchy plugin update spaghetticodez.spiral-launcher
    cd ~/.config/omarchy/plugins/spaghetticodez.spiral-launcher
    ./install.sh

Review the resulting exact checkout before confirming the update or adding `--yes`, then review and run the helper. Omarchy does not run hooks. WHORL is keep-loaded, so source changes require `omarchy restart shell`; the helper performs that restart.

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

The config shape is declared in `config.schema.json` (JSON Schema, draft 2020-12); the shipped defaults are in `defaults.json`, and a complete inert example is in `docs/examples/spiral-launcher.json`. The CLI validator is deliberately strict: it rejects incomplete, unknown-field, wrong-type, out-of-range, and unsupported-version documents. At runtime, valid partial objects are accepted and missing/invalid fields fall back independently. Malformed JSON, structurally invalid top levels, and unsupported explicit versions retain the entire last-good in-memory config.

### Typed actions

The optional `actions` array adds reviewed records to the same ranked spiral. Actions can be pinned or aliased by id and show an `A` badge. At most 40 actions are accepted:

    "actions": [
      { "id": "theme-catppuccin", "label": "Use Catppuccin", "kind": "omarchy-theme", "target": "catppuccin" },
      { "id": "whorl-docs", "label": "Open WHORL docs", "kind": "url", "target": "https://github.com/spaghetticodez/whorl" }
    ]

The allowlist is closed: only `omarchy-theme` and `url` are accepted. Theme actions call `omarchy theme set` with a validated name as one argv item; URL actions call `xdg-open` with one validated `http://` or `https://` URL. `custom-command`, `file://`, control characters, shell metacharacters, quotes, backslashes, semicolons, ampersands, pipes, unknown fields, and unknown kinds are rejected. Consequently, ordinary multi-parameter URLs containing `&` are unsupported even though fixed argv itself does not invoke a shell. Widening this conservative grammar requires separate security-reviewed schema/model/validator/dispatch tests. No action accepts or evaluates a free-form shell command.

### Configuration reference

Every key, its type, allowed range, and default. Ranges are enforced by `normalizeConfig` in `SpiralModel.js` and declared in `config.schema.json`; keep the two in sync when either changes (the model test `config schema matches normalizeConfig defaults and ranges` fails otherwise).

| Key | Type | Range | Default |
| --- | --- | --- | --- |
| `version` | integer | `1` | `1` |
| `actions` | typed action array | up to 40 `url` / `omarchy-theme` records | `[]` |
| `pinned` | string array | up to 40 unique exact app/action ids | `[]` |
| `hidden` | string array | up to 200 desktop ids | `[]` |
| `aliases` | object of string arrays by exact id | unique non-empty strings; 200 aliases total at runtime | `{}` |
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

Runtime out-of-range or wrong-type fields normalize to defaults per field; a whole missing section falls back to its defaults. The strict CLI schema rejects unknown fields and incomplete documents instead. Hidden ids are removed from the unfiltered view but remain searchable; a listed pin that is also hidden stays hidden. IDs remain exact (case and punctuation are significant, except a trailing `.desktop` suffix is identity-equivalent). The full catalog is ranked before the 40-node render cap, so the cap is not an installation limit. The existing helper/client/server/url-handler exclusion is a conservative project heuristic, not complete Desktop Entry Specification coverage, and can exclude a legitimate app with one of those suffixes.

### Reset to defaults

From the installed checkout or a matching source tree:

    ./tools/reset-config.sh

This backs up the existing config to a unique private `spiral-launcher.json.bak-<timestamp>.<suffix>` (only if a config exists) and then writes the shipped `defaults.json` content to the config path with mode `0600`. It is idempotent and touches nothing else: no marker, layer, or shell changes. Usage history is preserved. See `docs/troubleshooting.md` for failed-update recovery.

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
    node --test tests/launcher-input.test.js tests/reset-config.test.js tests/release-identity.test.js tests/source-bundle.test.js
    node tests/visual/visual-regression.test.js
    bash tests/install.test.sh
    bash tests/xdg-paths.test.sh
    bash -n install.sh uninstall.sh tools/build-release.sh tools/reset-config.sh tools/sign-release.sh tests/install.test.sh tests/xdg-paths.test.sh
    PYTHONPYCACHEPREFIX="${TMPDIR:-/tmp}/whorl-pycache" python3 -m py_compile tools/marker_edit.py tools/validate_config.py
    python3 tools/validate_config.py --schema config.schema.json defaults.json docs/examples/spiral-launcher.json

Operator-run QML host preflight, from a reviewed source checkout on an Omarchy/Quickshell host (no install, shell restart, live config, or keybind change):

    node --test tests/config-store.test.js tests/process-start.test.js tests/model-runtime.test.js
    /usr/lib/qt6/bin/qmllint -I /usr/share/omarchy/shell *.qml
    omarchy plugin validate .

The offscreen regressions use isolated temporary homes and root-level `*Harness.qml` test fixtures. These fixtures are excluded from the installed runtime copy but included in the source-bundle allowlist with their tests so an extracted source bundle can reproduce host checks. The deterministic SVG golden and compact/dense geometry tests assert model geometry, not QML pixels or a live desktop capture. Review QML lint diagnostics rather than treating an exit code alone as proof of host integration. Live summon, visual, action, and monitor acceptance require a separate operator-approved session; do not run an untrusted CI runner against the live shell.

Build and inspect the reproducible source bundle:

    tools/build-release.sh
    (cd dist && sha256sum --check SHA256SUMS)

The bundle contains only the explicit, sorted paths in `tools/release-files.txt`. A matching `SHA256SUMS` detects accidental or malicious changes relative to that checksum file, but is not independent authentication if both files come from the same compromised source. The private 0.6 release is unsigned; verify publisher identity through a trusted private channel. See `SECURITY.md`.

Standalone `qmllint` reports expected unresolved `qs.Commons` singleton warnings and may report `PanelWindow` as uncreatable outside the shell root. Missing properties and QML syntax errors are not expected.

## Known limits

- WHORL opens on the focused monitor by default; a numeric `behaviour.monitor` selects the current zero-based screen enumeration and missing indices fall back to focused. For config version 1, `"primary"` is a compatibility spelling for `screens[0]`, the first enumerated output—not a proven compositor primary. Current scoped-provider launch, pointer/wheel, focus loss, loading/retry, compact QML, mixed-scale, and multi-monitor behavior still require exact-candidate live acceptance.
- Rendering is capped at 40 mixed applications/actions; the full catalog is ranked before the cap.
- Compatibility beyond the tested stack above is not yet established.

See `docs/release-1.0.md`, `docs/compatibility.md`, `docs/troubleshooting.md`, `docs/architecture.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, `SECURITY.md`, and the MIT `LICENSE` for more detail.
