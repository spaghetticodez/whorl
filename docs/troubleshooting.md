# Troubleshooting WHORL

Run commands from the installed checkout or a matching reviewed source tree. Do not paste full configs, catalogs, private URLs, tokens, home paths, or unredacted desktop captures into reports.

## Setup reports a missing command

`install.sh` requires `omarchy`, `omarchy-shell`, `python3`, and `hyprctl`. A source-copy installation also requires `rsync`. Use the packages supplied for the supported Omarchy tuple; do not replace the helper with `curl | sh` or an ad-hoc root install.

## Validation fails

Validate source without installing:

    omarchy plugin validate .
    python3 tools/validate_config.py --schema config.schema.json defaults.json

For a user config:

    python3 tools/validate_config.py --schema config.schema.json "${XDG_CONFIG_HOME:-$HOME/.config}/omarchy/spiral-launcher.json"

The CLI validator intentionally requires a complete schema-valid document. Runtime normalization accepts valid partial objects and fills missing fields, but malformed JSON, a non-object top level, or an unsupported explicit `version` retains the last-good in-memory config.

## There is no shortcut

This is the safe default. WHORL never replaces `SUPER+SPACE`. Summon it with:

    omarchy-shell shell summon spaghetticodez.spiral-launcher '{}'

To add the optional `SUPER+CTRL+ALT+SPACE` chord, rerun the reviewed installed helper:

    ./install.sh --with-keybind

The helper changes exact marked blocks and restarts the shell. Do not hand-copy an unreviewed marker.

## The launcher is empty, loading, or shows an error

These states differ:

- Loading: wait for catalog warmup.
- No matches: clear the query with `Ctrl+Backspace` or Escape.
- Empty catalog: configured actions can still appear after a successful empty catalog load.
- Provider error: launch rows are withheld. Press `Ctrl+R` to retry.

Hidden apps do not appear in the unfiltered view but remain searchable by name, alias, or exact ID so they can be selected and unhidden with `Ctrl+H`. `Ctrl+C` copies the selected exact ID.

A source/offscreen run without the supported installer is not a supported catalog or permissions diagnostic. Validate an installed runtime before filing a provider issue.

## An icon is missing

WHORL uses the scoped provider icon when available and otherwise a typed desktop-entry icon path, with `application-x-executable` as a local fallback. Record only the affected desktop ID, install mode, provider path, and package tuple. Do not upload an unrestricted catalog or private filesystem listing. Absolute-path icons passed an isolated fixture; live theme invalidation and arbitrary user icons are not blanket-supported claims.

## An app does not launch

Record whether the scoped provider or typed fallback was active and whether the target is native, Flatpak, Terminal=true, DBus-activated, or uses field codes. Quickshell 0.3.1's typed fallback ignores terminal execution and field codes; a nonthrowing dispatch is not proof that a GUI opened. WHORL will not parse raw desktop `Exec` or add a shell-command workaround.

### Known Omarchy manifest-transport defect

The inspected Omarchy 4.0.4 shell can provide a null scoped app library and later revoke the scoped shell because Qt model transport changes the representation of nested manifest arrays. This mechanism was reproduced with the actual host kind/profile/pruning functions and Qt `Instantiator`, not inferred from a failed application launch. WHORL then uses its constrained typed fallback; on Quickshell 0.3.1 that is not complete Terminal=true support.

Retrying with `Ctrl+R`, reinstalling WHORL, changing permissions, or parsing desktop command fields does not correct this host defect. A local host-source correction passed its isolated regression and was integrated into the tested operator's `omarchy 4.0.4-1.1` package; no fixed upstream version is claimed. Use only a reviewed Omarchy-supported correction path, never a hand edit under `/usr/share/omarchy`. The operator's corrected host subsequently passed scoped native, Flatpak and Terminal=true launch checks for the 1.0 implementation using process-local Qt input. That does not establish compatibility for an affected stock host or every desktop-entry case. Record the exact host/source tuple and the closed `host` / `fallback` / `none` selector attempt, not full logs or catalog contents. See `docs/compatibility.md` for verification limits.

Configured actions support only validated `http`/`https` URLs and Omarchy theme names. The conservative URL grammar rejects whitespace, control characters, shell metacharacters, quotes, backslashes, semicolons, ampersands, and pipes. Ordinary multi-parameter URLs containing `&` are therefore unsupported. Widening this requires a separate security-reviewed code change.

## A preference save fails

WHORL applies pin/hide changes only after atomic save confirmation. A failure leaves the last persisted config active and displays feedback. WHORL guarantees private modes for new files through a short-lived `/usr/bin/python3` helper. A missing config is normal until the first save. Confirm that the state directory is owned by you and has mode 0700, that config/history/cache are regular files rather than links, and that the Omarchy config directory is not writable by other users. Do not fix this with broad world-writable permissions.

## Reset configuration safely

From the installed checkout:

    ./tools/reset-config.sh

The helper creates a unique private `spiral-launcher.json.bak-<timestamp>.<suffix>` containing the prior config, then installs complete defaults as mode 0600. Usage history is preserved. If backup creation fails, reset refuses to continue. Inspect the printed backup path before removing anything.

## Recover from a failed update

The copied-runtime installer stages and validates a candidate before replacement. If a later setup step fails, it restores the prior payload where safe. Any failed or concurrently changed candidate is retained in a uniquely named sibling recovery quarantine and its path is printed to stderr; it is not silently deleted. Marker rollback occurs only when the installed bytes are unchanged, so concurrent edits are left for review.

Read the original error, preserve the recovery path, correct the bounded cause, and rerun `install.sh`. Do not recursively delete hidden sibling directories or overwrite a different Git checkout. Omarchy-managed checkouts keep `.git`; update them with `omarchy plugin update spaghetticodez.spiral-launcher`, review before confirming or adding `--yes`, and only rerun `install.sh` if you want its optional setup.

## Uninstall while preserving state

Run this before deleting the checkout, because it contains the exact marker tool:

    ./uninstall.sh

This disables WHORL, removes its installed checkout/copy and exact marker blocks, restarts the shell, and preserves config/history. Ambiguous or modified markers fail closed.

To intentionally remove preferences and history too:

    ./uninstall.sh --purge

`--purge` is destructive and removes only WHORL's config and state paths. Back up anything needed first.

## The checkout was already deleted

Restore the exact reviewed source/version that installed WHORL, then run its `uninstall.sh` so marker validation uses matching definitions. Do not paste guessed Lua edits into the host config. If the exact source cannot be restored or markers were modified, stop and request maintainer/operator review; fail-closed behavior is intentional.

## Reporting a bounded bug

Include the WHORL version, short reproduction steps and expected/actual behavior using the [bug report form](https://github.com/spaghetticodez/whorl/issues/new?template=bug-report.yml). Add the setup details you know; an exact source commit is only needed for development checkouts. For visual bugs, include display scale and motion/appearance mode; for launch bugs, state the app type and whether a window appeared. A small redacted config fragment or validation result can help but is optional. See [support](../SUPPORT.md) for guidance and follow `SECURITY.md` for suspected vulnerabilities.
