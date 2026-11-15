# Contributing to WHORL

WHORL is a small, security-sensitive Omarchy menu plugin. Propose the smallest behavior-first change, keep release claims tied to observed evidence, and do not use a contribution to redesign unrelated launcher behavior.

## Trust and invariants

- Keep `SUPER+SPACE` as the Omarchy menu. A WHORL chord is opt-in.
- Never read or dispatch desktop `Exec`, `execString`, or command strings. Applications launch only through scoped `appLibrary.launch()` or typed `DesktopEntry.execute()`.
- Actions are exactly `url` and `omarchy-theme`, validated into fixed programs and argv. Do not add arbitrary commands, scripts, or shell interpolation.
- Core gates are a constant list of top-level Omarchy menu sections in `SpiralModel.js`; unwound rows come from Omarchy's menu files reduced to inert fields. Only sections, direct submenus and the reviewed `CORE_OPENERS` may be summoned: `omarchy menu summon <leaf>` runs that item immediately. Adding an opener needs a review of its action and an update to the host-conditional opener test. Gates and openers are not configurable.
- Catalog-controlled visible text uses `Text.PlainText`.
- Preserve one node per exact app ID, a larger selected hex, and the Archimedean equation documented in `docs/architecture.md`.
- Do not write host runtime files under `/usr/share/omarchy` or `~/.local/share/omarchy`.
- Do not include private URLs, catalogs, configs, credentials, window titles, home paths, or unredacted desktop captures in issues, commits, CI logs, or pull requests.

## Source map

- `SpiralLauncher.qml`: plugin lifecycle, provider integration, input, dispatch, and status.
- `SpiralModel.js`: pure normalization, identity, ranking, actions, and geometry.
- `AppNode.qml` / `SpiralCanvas.qml`: node and spiral rendering.
- `LauncherSettings.qml` / `WhorlButton.qml`: favorites management and the appearance preview panel.
- `ConfigStore.qml`, `UsageStore.qml`, `CatalogCache.qml`: user-owned persistence.
- `defaults.json` / `config.schema.json`: schema version 1 defaults and strict complete-document validation.
- `install.sh`, `uninstall.sh`, `tools/marker_edit.py`, `tools/reset-config.sh`: lifecycle and recovery.
- `tools/runtime-files.txt`: files copied into an installed runtime.
- `tools/release-files.txt`: files included in a reproducible source bundle, including test-only fixtures.
- `tests/`: portable model/input/lifecycle tests, deterministic SVG geometry, and host-only offscreen QML fixtures.

Runtime and source allowlists have different contracts. Add a path only when its intended payload needs it; do not ship QML harnesses, tests, evidence, local plans, or captures in the installed runtime. Never add `.hermes`, `.worktrees`, `design`, `AGENTS.md`, `.env`, or operator data to a release.

## Behavior-first workflow

1. Reproduce one behavior with the narrowest existing test or a new focused test.
2. For a defect, observe a meaningful failing assertion before changing production code. Missing dependencies are not RED evidence.
3. Make the smallest patch that preserves the invariants above.
4. Run the focused test, inspect the exact diff, and run the applicable cumulative gate once at integration.
5. Document live or hardware-dependent behavior only after exact-commit acceptance; label every skipped gate NOT RUN.

Useful focused commands include:

    node --test tests/spiral-model.test.js
    node --test tests/launcher-input.test.js tests/favorites-appearance.test.js tests/motion-feel.test.js tests/i18n.test.js
    node --test tests/reset-config.test.js
    node --test tests/release-identity.test.js
    node --test tests/source-bundle.test.js
    node tests/visual/visual-regression.test.js
    python3 tools/validate_config.py --schema config.schema.json defaults.json docs/examples/spiral-launcher.json

Host-only offscreen checks require the declared Omarchy/Quickshell/Qt stack:

    node --test tests/config-store.test.js tests/process-start.test.js tests/model-runtime.test.js tests/settings-panel.test.js tests/language-source.test.js
    /usr/lib/qt6/bin/qmllint -I /usr/share/omarchy/shell *.qml
    omarchy plugin validate .

These checks must use isolated temporary homes and must not install into, summon, or mutate a contributor's live shell. Public CI intentionally does not run live-host acceptance or access release keys. A geometry SVG, model test, IPC `ok`, or nonthrowing dispatch is not a screenshot or successful GUI launch.

## Translations

Display strings live in `WhorlStrings.js`. English (`en`) is the source; add a language as a catalog keyed by Omarchy's language code with any subset of the English keys, keeping each `%n` placeholder. `tests/i18n.test.js` rejects unknown keys, mismatched placeholders and hard-coded English in the QML. Estonian copy avoids the em dash.

## Configuration changes

Keep `SpiralModel.normalizeConfig`, `defaults.json`, `config.schema.json`, `docs/configuration.md`, and the complete example synchronized. The validator is intentionally stricter than runtime normalization: it requires a complete supported document, while runtime accepts valid partial objects and supplies per-field defaults. Structurally invalid, malformed, or unsupported-version reloads retain last-good state.

Any widening of the URL grammar or action kinds requires separate security-reviewed tests across schema, model, validator, and dispatch. Do not weaken the conservative contract as a drive-by fix.

## Review and compatibility

Keep changes small and verify them with focused tests. Review sensitive launch, action, persistence and install changes explicitly; self-review is not independent review. Document the tested setup and real limitations without adding internal task logs or release-process commentary. Live desktop checks require operator authorization.

Do not commit generated artifacts, release signatures, tags, keys, local evidence, or screenshots unless the release owner has approved their exact public content. See `docs/release-1.0.md`, `docs/compatibility.md`, `docs/troubleshooting.md`, and `SECURITY.md`.
