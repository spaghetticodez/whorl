#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
TMP="$(mktemp -d "${TMPDIR:-/tmp}/whorl-install.XXXXXX")"
trap 'rm -rf "$TMP"' EXIT
HOME_DIR="$TMP/home"
BIN_DIR="$TMP/bin"
LOG="$TMP/commands.log"
mkdir -p "$HOME_DIR/.config/hypr" "$BIN_DIR"
printf '%s' '-- user binding bytes without final newline' > "$HOME_DIR/.config/hypr/bindings.lua"
printf '%s\n' '-- user look and feel' > "$HOME_DIR/.config/hypr/looknfeel.lua"
cp "$HOME_DIR/.config/hypr/bindings.lua" "$TMP/bindings.before"
cp "$HOME_DIR/.config/hypr/looknfeel.lua" "$TMP/looknfeel.before"

for name in omarchy omarchy-shell hyprctl; do
  cat > "$BIN_DIR/$name" <<'MOCK'
#!/usr/bin/env bash
printf '%s %s\n' "$(basename "$0")" "$*" >> "$WHORL_TEST_LOG"
if [[ $(basename "$0") == omarchy && ${WHORL_FAIL_VALIDATE:-0} == 1 && ${1:-} == plugin && ${2:-} == validate ]]; then
  exit 1
fi
failure=${WHORL_FAIL_COMMAND:-}
if [[ $failure == rescan && $(basename "$0") == omarchy-shell && ${1:-} == shell && ${2:-} == rescanPlugins ]] ||
   [[ $failure == enable && $(basename "$0") == omarchy && ${1:-} == plugin && ${2:-} == enable ]] ||
   [[ $failure == restart && $(basename "$0") == omarchy && ${1:-} == restart && ${2:-} == shell ]] ||
   [[ $failure == reload && $(basename "$0") == hyprctl && ${1:-} == reload ]]; then
  if [[ ${WHORL_MUTATE_PAYLOAD:-0} == 1 ]]; then
    printf 'concurrent edit\n' > "$WHORL_TEST_DEST/concurrent-edit"
  fi
  exit 1
fi
exit 0
MOCK
  chmod +x "$BIN_DIR/$name"
done

export HOME="$HOME_DIR"
export PATH="$BIN_DIR:$PATH"
export WHORL_TEST_LOG="$LOG"
export WHORL_TEST_DEST="$HOME/.config/omarchy/plugins/spaghetticodez.spiral-launcher"
unset XDG_CONFIG_HOME XDG_STATE_HOME

"$ROOT/install.sh"
cmp "$TMP/looknfeel.before" "$HOME/.config/hypr/looknfeel.lua"
"$ROOT/install.sh" --with-keybind
cmp "$TMP/looknfeel.before" "$HOME/.config/hypr/looknfeel.lua"
"$ROOT/install.sh" --with-layer-rule --with-keybind
INSTALLED="$HOME/.config/omarchy/plugins/spaghetticodez.spiral-launcher"
for path in config.schema.json docs/architecture.md tools/reset-config.sh tools/validate_config.py tools/runtime-files.txt; do
  [[ -f "$INSTALLED/$path" ]] || { printf 'installed helper missing: %s\n' "$path" >&2; exit 1; }
done
python3 "$INSTALLED/tools/validate_config.py" --schema "$INSTALLED/config.schema.json" "$HOME/.config/omarchy/spiral-launcher.json"
[[ ! -e "$INSTALLED/ConfigStoreHarness.qml" ]]
[[ ! -e "$INSTALLED/ProcessStartHarness.qml" ]]
[[ ! -e "$INSTALLED/ModelRuntimeHarness.qml" ]]
# Exercise the installed reset helper in a separate XDG root so lifecycle
# assertions below keep their original config and state.
installed_reset="$TMP/installed-reset"
mkdir -p "$installed_reset/omarchy"
printf '{"pinned":["keep"]}\n' > "$installed_reset/omarchy/spiral-launcher.json"
XDG_CONFIG_HOME="$installed_reset" "$INSTALLED/tools/reset-config.sh"
cmp -s "$INSTALLED/defaults.json" "$installed_reset/omarchy/spiral-launcher.json"
grep -l 'keep' "$installed_reset"/omarchy/spiral-launcher.json.bak-* >/dev/null
[[ $(stat -c '%a' "$HOME/.local/state/spiral-launcher") == 700 ]]
[[ $(stat -c '%a' "$HOME/.local/state/spiral-launcher/usage.json") == 600 ]]
[[ $(stat -c '%a' "$HOME/.local/state/spiral-launcher/catalog-cache.json") == 600 ]]
[[ $(stat -c '%a' "$HOME/.config/omarchy/spiral-launcher.json") == 600 ]]
first_bindings=$(sha256sum "$HOME/.config/hypr/bindings.lua")
first_look=$(sha256sum "$HOME/.config/hypr/looknfeel.lua")
first_plugin=$(find "$HOME/.config/omarchy/plugins/spaghetticodez.spiral-launcher" -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum)
"$ROOT/install.sh" --with-keybind
[[ $first_bindings == "$(sha256sum "$HOME/.config/hypr/bindings.lua")" ]]
[[ $first_look == "$(sha256sum "$HOME/.config/hypr/looknfeel.lua")" ]]
[[ $first_plugin == "$(find "$HOME/.config/omarchy/plugins/spaghetticodez.spiral-launcher" -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum)" ]]
[[ $(grep -c 'BEGIN SPAGHETTICODEZ SPIRAL LAUNCHER' "$HOME/.config/hypr/bindings.lua") -eq 1 ]]
[[ $(grep -c 'BEGIN SPAGHETTICODEZ SPIRAL LAUNCHER' "$HOME/.config/hypr/looknfeel.lua") -eq 1 ]]
grep -F 'SUPER + CTRL + ALT + SPACE' "$HOME/.config/hypr/bindings.lua" >/dev/null
! grep -F 'SUPER + SPACE"' "$HOME/.config/hypr/bindings.lua" >/dev/null

grep -F 'omarchy plugin validate' "$LOG" >/dev/null
grep -F 'omarchy plugin enable spaghetticodez.spiral-launcher' "$LOG" >/dev/null

# Post-swap failures restore the previous copied payload and exact marker bytes.
printf 'prior payload\n' > "$INSTALLED/prior-payload-sentinel"
config_before_failure=$(sha256sum "$HOME/.config/omarchy/spiral-launcher.json")
usage_before_failure=$(sha256sum "$HOME/.local/state/spiral-launcher/usage.json")
bindings_before_failure=$(sha256sum "$HOME/.config/hypr/bindings.lua")
look_before_failure=$(sha256sum "$HOME/.config/hypr/looknfeel.lua")
for boundary in rescan enable restart reload; do
  failure_output="$TMP/failure-$boundary.log"
  if WHORL_FAIL_COMMAND=$boundary "$ROOT/install.sh" --with-keybind >"$failure_output" 2>&1; then
    printf 'installer accepted injected %s failure\n' "$boundary" >&2
    exit 1
  fi
  ! grep -F 'Installed spaghetticodez.spiral-launcher' "$failure_output" >/dev/null
  grep -F 'prior payload was restored where safe' "$failure_output" >/dev/null
  [[ $(<"$INSTALLED/prior-payload-sentinel") == 'prior payload' ]]
  [[ $config_before_failure == "$(sha256sum "$HOME/.config/omarchy/spiral-launcher.json")" ]]
  [[ $usage_before_failure == "$(sha256sum "$HOME/.local/state/spiral-launcher/usage.json")" ]]
  [[ $bindings_before_failure == "$(sha256sum "$HOME/.config/hypr/bindings.lua")" ]]
  [[ $look_before_failure == "$(sha256sum "$HOME/.config/hypr/looknfeel.lua")" ]]
done

# A concurrent edit to the failed candidate is quarantined, never deleted.
failure_output="$TMP/failure-concurrent.log"
if WHORL_FAIL_COMMAND=reload WHORL_MUTATE_PAYLOAD=1 "$ROOT/install.sh" --with-keybind >"$failure_output" 2>&1; then
  printf 'installer accepted injected concurrent-edit failure\n' >&2
  exit 1
fi
failed_payload=$(grep -F 'Retained failed or concurrently changed payload for recovery:' "$failure_output" | sed 's/^.*: //')
[[ -f $failed_payload/concurrent-edit ]]
[[ $(<"$INSTALLED/prior-payload-sentinel") == 'prior payload' ]]

# Failed validation leaves the previously installed tree untouched.
before_failed_update=$(find "$HOME/.config/omarchy/plugins/spaghetticodez.spiral-launcher" -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum)
if WHORL_FAIL_VALIDATE=1 "$ROOT/install.sh" >/dev/null 2>&1; then
  printf 'installer accepted a staging tree that failed validation\n' >&2
  exit 1
fi
[[ $before_failed_update == "$(find "$HOME/.config/omarchy/plugins/spaghetticodez.spiral-launcher" -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum)" ]]

# An unsafe marker is rejected before the installed payload changes.
printf '%s\n' '-- BEGIN SPAGHETTICODEZ SPIRAL LAUNCHER' >> "$HOME/.config/hypr/looknfeel.lua"
before_marker_rejection=$(find "$HOME/.config/omarchy/plugins/spaghetticodez.spiral-launcher" -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum)
if "$ROOT/install.sh" --with-layer-rule >/dev/null 2>&1; then
  printf 'installer accepted an ambiguous marker during preflight\n' >&2
  exit 1
fi
[[ $before_marker_rejection == "$(find "$HOME/.config/omarchy/plugins/spaghetticodez.spiral-launcher" -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum)" ]]
cp "$TMP/looknfeel.before" "$HOME/.config/hypr/looknfeel.lua"
python3 "$ROOT/tools/marker_edit.py" add looknfeel "$HOME/.config/hypr/looknfeel.lua"

# A native `omarchy plugin add` checkout runs this helper from the managed
# destination. In-place setup must preserve Git metadata and skip rsync.
MANAGED="$HOME/.config/omarchy/plugins/spaghetticodez.spiral-launcher"
mkdir "$MANAGED/.git"
printf 'managed checkout\n' > "$MANAGED/.git/sentinel"
PATH=${PATH//"$BIN_DIR":/}
if command -v rsync >/dev/null 2>&1; then
  NO_RSYNC_BIN="$TMP/no-rsync-bin"
  mkdir "$NO_RSYNC_BIN"
  for name in omarchy omarchy-shell hyprctl; do ln -s "$BIN_DIR/$name" "$NO_RSYNC_BIN/$name"; done
  printf '#!/usr/bin/env bash\nexit 99\n' > "$NO_RSYNC_BIN/rsync"
  chmod +x "$NO_RSYNC_BIN/rsync"
  PATH="$NO_RSYNC_BIN:/usr/bin:/bin" "$MANAGED/install.sh" --with-keybind
else
  "$MANAGED/install.sh" --with-keybind
fi
export PATH="$BIN_DIR:$PATH"
[[ $(<"$MANAGED/.git/sentinel") == 'managed checkout' ]]

# A modified marker in either file rejects uninstall before any cross-file or
# plugin lifecycle side effects occur.
cp "$HOME/.config/hypr/looknfeel.lua" "$TMP/looknfeel.installed"
python3 - "$HOME/.config/hypr/looknfeel.lua" <<'PY'
from pathlib import Path
import sys

path = Path(sys.argv[1])
data = path.read_text(encoding="utf-8")
expected = "blur = true"
assert data.count(expected) == 1
path.write_text(data.replace(expected, "blur = false"), encoding="utf-8")
PY
cp "$HOME/.config/hypr/bindings.lua" "$TMP/bindings.rejected-uninstall"
cp "$HOME/.config/hypr/looknfeel.lua" "$TMP/looknfeel.rejected-uninstall"
before_rejected_uninstall=$(find "$MANAGED" -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum)
: > "$LOG"
if "$MANAGED/uninstall.sh" >/dev/null 2>&1; then
  printf 'uninstaller accepted a modified marker during preflight\n' >&2
  exit 1
fi
cmp -s "$TMP/bindings.rejected-uninstall" "$HOME/.config/hypr/bindings.lua"
cmp -s "$TMP/looknfeel.rejected-uninstall" "$HOME/.config/hypr/looknfeel.lua"
[[ -d $MANAGED ]]
[[ $before_rejected_uninstall == "$(find "$MANAGED" -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum)" ]]
if grep -E 'shell hide|plugin disable|restart shell' "$LOG" >/dev/null; then
  printf 'rejected uninstall emitted a hide, disable, or restart command\n' >&2
  exit 1
fi
cp "$TMP/looknfeel.installed" "$HOME/.config/hypr/looknfeel.lua"

"$MANAGED/uninstall.sh"
cmp -s "$TMP/bindings.before" "$HOME/.config/hypr/bindings.lua"
cmp -s "$TMP/looknfeel.before" "$HOME/.config/hypr/looknfeel.lua"
[[ ! -e "$HOME/.config/omarchy/plugins/spaghetticodez.spiral-launcher" ]]
[[ -f "$HOME/.config/omarchy/spiral-launcher.json" ]]
[[ -f "$HOME/.local/state/spiral-launcher/usage.json" ]]

grep -F 'omarchy plugin disable spaghetticodez.spiral-launcher' "$LOG" >/dev/null

# A source/archive install must not overwrite an unrelated managed checkout.
mkdir -p "$MANAGED/.git"
printf 'other checkout\n' > "$MANAGED/.git/sentinel"
if "$ROOT/install.sh" >/dev/null 2>&1; then
  printf 'installer overwrote a different Git checkout\n' >&2
  exit 1
fi
[[ $(<"$MANAGED/.git/sentinel") == 'other checkout' ]]
if "$ROOT/uninstall.sh" >/dev/null 2>&1; then
  printf 'uninstaller removed a different Git checkout\n' >&2
  exit 1
fi
[[ $(<"$MANAGED/.git/sentinel") == 'other checkout' ]]
rm -rf -- "$MANAGED"

before_unbound=$(sha256sum "$HOME/.config/hypr/bindings.lua")
"$ROOT/install.sh"
[[ $before_unbound == "$(sha256sum "$HOME/.config/hypr/bindings.lua")" ]]
"$ROOT/uninstall.sh" --purge
[[ ! -e "$HOME/.config/omarchy/spiral-launcher.json" ]]
[[ ! -e "$HOME/.local/state/spiral-launcher" ]]

# A helper run must not chmod an unrelated file through a redirected state path.
mkdir -p "$HOME/.local/state/spiral-launcher"
printf 'outside\n' > "$TMP/outside"
chmod 0640 "$TMP/outside"
ln -s "$TMP/outside" "$HOME/.local/state/spiral-launcher/usage.json"
if "$ROOT/install.sh" >/dev/null 2>&1; then
  printf 'installer followed redirected usage state\n' >&2
  exit 1
fi
[[ $(stat -c '%a' "$TMP/outside") == 640 && $(<"$TMP/outside") == outside ]]
[[ ! -e $INSTALLED ]]
unlink "$HOME/.local/state/spiral-launcher/usage.json"

duplicate_markers="$TMP/duplicate-markers.lua"
printf '%s\n%s\n%s\n%s\n' \
  '-- BEGIN SPAGHETTICODEZ SPIRAL LAUNCHER' \
  'user data' \
  '-- END SPAGHETTICODEZ SPIRAL LAUNCHER' \
  '-- BEGIN SPAGHETTICODEZ SPIRAL LAUNCHER' > "$duplicate_markers"
if python3 "$ROOT/tools/marker_edit.py" remove bindings "$duplicate_markers" 2>/dev/null; then
  printf 'marker editor accepted ambiguous duplicate markers\n' >&2
  exit 1
fi

assert_rejected_unchanged() {
  local kind=$1
  local path=$2
  local description=$3
  local before
  before=$(sha256sum "$path")
  if python3 "$ROOT/tools/marker_edit.py" remove "$kind" "$path" 2>/dev/null; then
    printf 'marker editor accepted %s\n' "$description" >&2
    exit 1
  fi
  [[ $before == "$(sha256sum "$path")" ]] || {
    printf 'marker editor changed %s after rejecting it\n' "$description" >&2
    exit 1
  }
}

modified_marker="$TMP/modified-marker.lua"
printf '%s\n%s\n%s\n' \
  '-- BEGIN SPAGHETTICODEZ SPIRAL LAUNCHER' \
  'USER MODIFICATION THAT MUST NOT BE DELETED' \
  '-- END SPAGHETTICODEZ SPIRAL LAUNCHER' > "$modified_marker"
assert_rejected_unchanged bindings "$modified_marker" 'a modified marker block'

wrong_kind_marker="$TMP/wrong-kind-marker.lua"
printf '%s\n%s\n%s\n' \
  '-- BEGIN SPAGHETTICODEZ SPIRAL LAUNCHER' \
  'hl.layer_rule({ match = { namespace = "^spaghetticodez-spiral-launcher$" }, no_anim = true, animation = "none", blur = true, ignore_alpha = 0.2 })' \
  '-- END SPAGHETTICODEZ SPIRAL LAUNCHER' > "$wrong_kind_marker"
assert_rejected_unchanged bindings "$wrong_kind_marker" 'a marker block for the wrong kind'

mode_marker="$TMP/mode-marker.lua"
printf '%s\n' '-- mode must survive atomic marker writes' > "$mode_marker"
chmod 0640 "$mode_marker"
python3 "$ROOT/tools/marker_edit.py" add bindings "$mode_marker"
[[ $(stat -c '%a' "$mode_marker") == 640 ]]
python3 "$ROOT/tools/marker_edit.py" remove bindings "$mode_marker"
[[ $(stat -c '%a' "$mode_marker") == 640 ]]

(cd "$ROOT" && node --test tests/release-identity.test.js)

grep -F 'enabled: root.panelVisible' "$ROOT/SpiralLauncher.qml" >/dev/null || {
  printf 'visual layer is not kept enabled through close animation\n' >&2
  exit 1
}

grep -F 'property var config: SpiralModel.normalizeConfig({})' "$ROOT/SpiralLauncher.qml" >/dev/null || {
  printf 'launcher config has no safe startup value\n' >&2
  exit 1
}
grep -F 'onAppLibraryChanged: if (root.opened) root.warmCatalog()' "$ROOT/SpiralLauncher.qml" >/dev/null || {
  printf 'launcher does not rebuild after host appLibrary injection\n' >&2
  exit 1
}
grep -F 'DesktopEntries.applications.values' "$ROOT/SpiralLauncher.qml" >/dev/null || {
  printf 'launcher has no plugin-local DesktopEntries fallback\n' >&2
  exit 1
}
grep -F 'SpiralModel.dispatchLaunch(launchEntry, root.appLibrary)' "$ROOT/SpiralLauncher.qml" >/dev/null || {
  printf 'launcher does not use tested typed launch dispatch\n' >&2
  exit 1
}
if grep -E 'execDetached|execString|bash -c|sh -c' "$ROOT/SpiralLauncher.qml" "$ROOT/SpiralModel.js" >/dev/null; then
  printf 'launcher fallback shells a desktop Exec path\n' >&2
  exit 1
fi
outside="$TMP/outside-plugin"
mkdir -p "$outside" "$(dirname -- "$HOME/.config/omarchy/plugins/spaghetticodez.spiral-launcher")"
printf 'keep\n' > "$outside/sentinel"
ln -s "$outside" "$HOME/.config/omarchy/plugins/spaghetticodez.spiral-launcher"
if "$ROOT/install.sh" >/dev/null 2>&1; then
  printf 'installer accepted a symlink plugin destination\n' >&2
  exit 1
fi
[[ $(<"$outside/sentinel") == keep ]]

# Reset restores the shipped defaults, backs up the existing config once per
# run, keeps mode 0600, and is idempotent without extra side effects.
reset_home="$TMP/reset-home"
mkdir -p "$reset_home/.config/omarchy"
printf '{"version":1,"spiral":{"turns":3.5},"appearance":{"iconSize":96}}\n' > "$reset_home/.config/omarchy/spiral-launcher.json"
chmod 0600 "$reset_home/.config/omarchy/spiral-launcher.json"
HOME="$reset_home" "$ROOT/tools/reset-config.sh"
[[ $(stat -c '%a' "$reset_home/.config/omarchy/spiral-launcher.json") == 600 ]]
cmp -s "$ROOT/defaults.json" "$reset_home/.config/omarchy/spiral-launcher.json"
python3 "$ROOT/tools/validate_config.py" --schema "$ROOT/config.schema.json" "$reset_home/.config/omarchy/spiral-launcher.json" >/dev/null
backups_after_first=$(find "$reset_home/.config/omarchy" -maxdepth 1 -name 'spiral-launcher.json.bak-*' | sort)
[[ $(printf '%s\n' "$backups_after_first" | grep -c .) -eq 1 ]]
first_backup=$(grep -l '"turns":3.5' "$reset_home/.config/omarchy"/spiral-launcher.json.bak-*)
[[ $(printf '%s\n' "$first_backup" | grep -c .) -eq 1 ]]
grep -F '"turns":3.5' "$first_backup" >/dev/null
HOME="$reset_home" "$ROOT/tools/reset-config.sh"
[[ $(stat -c '%a' "$reset_home/.config/omarchy/spiral-launcher.json") == 600 ]]
cmp -s "$ROOT/defaults.json" "$reset_home/.config/omarchy/spiral-launcher.json"
backups_after_second=$(find "$reset_home/.config/omarchy" -maxdepth 1 -name 'spiral-launcher.json.bak-*' | sort)
[[ $(printf '%s\n' "$backups_after_second" | grep -c .) -eq 2 ]]
[[ -f $first_backup ]]
grep -F '"turns":3.5' "$first_backup" >/dev/null
# Reset with no existing config writes the defaults and creates no backup.
empty_home="$TMP/reset-empty-home"
mkdir -p "$empty_home"
HOME="$empty_home" "$ROOT/tools/reset-config.sh"
[[ $(stat -c '%a' "$empty_home/.config/omarchy/spiral-launcher.json") == 600 ]]
cmp -s "$ROOT/defaults.json" "$empty_home/.config/omarchy/spiral-launcher.json"
[[ -z "$(find "$empty_home/.config/omarchy" -maxdepth 1 -name 'spiral-launcher.json.bak-*')" ]]
printf 'install.test.sh: PASS (archive and in-place install, checkout refusal, modes, idempotency, markers, opt-in bind, purge, config reset)\n'
