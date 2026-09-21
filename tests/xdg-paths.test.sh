#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
TMP="$(mktemp -d "${TMPDIR:-/tmp}/whorl-xdg.XXXXXX")"
trap 'rm -rf "$TMP"' EXIT
BIN_DIR="$TMP/bin"
mkdir -p "$BIN_DIR"

for name in omarchy omarchy-shell hyprctl; do
  printf '#!/usr/bin/env bash\nexit 0\n' > "$BIN_DIR/$name"
  chmod +x "$BIN_DIR/$name"
done
export PATH="$BIN_DIR:$PATH"

prepare_home() {
  HOME=$1
  export HOME
  mkdir -p "$HOME/.config/hypr"
  printf '%s\n' '-- user bindings' > "$HOME/.config/hypr/bindings.lua"
  printf '%s\n' '-- user look and feel' > "$HOME/.config/hypr/looknfeel.lua"
}

# Unset XDG variables retain the historical fallback paths.
prepare_home "$TMP/fallback-home"
unset XDG_CONFIG_HOME XDG_STATE_HOME
"$ROOT/install.sh" >/dev/null
[[ $(stat -c '%a' "$HOME/.config/omarchy/spiral-launcher.json") == 600 ]]
[[ $(stat -c '%a' "$HOME/.local/state/spiral-launcher") == 700 ]]
[[ $(stat -c '%a' "$HOME/.local/state/spiral-launcher/usage.json") == 600 ]]
[[ $(stat -c '%a' "$HOME/.local/state/spiral-launcher/catalog-cache.json") == 600 ]]

# Explicit absolute XDG roots receive new files while Hyprland markers stay fixed.
prepare_home "$TMP/xdg-home"
export XDG_CONFIG_HOME="$TMP/xdg-config"
export XDG_STATE_HOME="$TMP/xdg-state"
"$ROOT/install.sh" >/dev/null
[[ $(stat -c '%a' "$XDG_CONFIG_HOME/omarchy/spiral-launcher.json") == 600 ]]
[[ $(stat -c '%a' "$XDG_STATE_HOME/spiral-launcher") == 700 ]]
[[ $(stat -c '%a' "$XDG_STATE_HOME/spiral-launcher/usage.json") == 600 ]]
[[ $(stat -c '%a' "$XDG_STATE_HOME/spiral-launcher/catalog-cache.json") == 600 ]]
[[ -f "$HOME/.config/hypr/looknfeel.lua" ]]
[[ ! -e "$HOME/.config/omarchy/spiral-launcher.json" ]]

# A non-empty legacy file wins over an absent or empty XDG target on migration.
prepare_home "$TMP/migration-home"
mkdir -p "$HOME/.config/omarchy" "$HOME/.local/state/spiral-launcher"
printf '%s\n' '{"legacyConfig":true}' > "$HOME/.config/omarchy/spiral-launcher.json"
printf '%s\n' '{"legacy.desktop":{"count":4,"lastLaunch":10}}' > "$HOME/.local/state/spiral-launcher/usage.json"
export XDG_CONFIG_HOME="$TMP/migration-config"
export XDG_STATE_HOME="$TMP/migration-state"
mkdir -p "$XDG_CONFIG_HOME/omarchy"
: > "$XDG_CONFIG_HOME/omarchy/spiral-launcher.json"
"$ROOT/install.sh" >/dev/null
cmp -s "$HOME/.config/omarchy/spiral-launcher.json" "$XDG_CONFIG_HOME/omarchy/spiral-launcher.json"
cmp -s "$HOME/.local/state/spiral-launcher/usage.json" "$XDG_STATE_HOME/spiral-launcher/usage.json"
[[ $(stat -c '%a' "$XDG_CONFIG_HOME/omarchy/spiral-launcher.json") == 600 ]]
[[ $(stat -c '%a' "$XDG_STATE_HOME/spiral-launcher") == 700 ]]
[[ $(stat -c '%a' "$XDG_STATE_HOME/spiral-launcher/usage.json") == 600 ]]
[[ $(stat -c '%a' "$XDG_STATE_HOME/spiral-launcher/catalog-cache.json") == 600 ]]

printf 'xdg-paths.test.sh: PASS (override, fallback, migration, modes)\n'