#!/usr/bin/env bash
set -euo pipefail

PLUGIN_ID="spaghetticodez.spiral-launcher"
SOURCE_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
DEST_DIR="${HOME}/.config/omarchy/plugins/${PLUGIN_ID}"
CONFIG_HOME=${XDG_CONFIG_HOME:-}
STATE_HOME=${XDG_STATE_HOME:-}
[[ $CONFIG_HOME == /* && $CONFIG_HOME != / ]] || CONFIG_HOME="${HOME}/.config"
[[ $STATE_HOME == /* && $STATE_HOME != / ]] || STATE_HOME="${HOME}/.local/state"
CONFIG_FILE="${CONFIG_HOME}/omarchy/spiral-launcher.json"
STATE_DIR="${STATE_HOME}/spiral-launcher"
LEGACY_CONFIG_FILE="${HOME}/.config/omarchy/spiral-launcher.json"
LEGACY_STATE_DIR="${HOME}/.local/state/spiral-launcher"
BINDINGS_FILE="${HOME}/.config/hypr/bindings.lua"
LOOKNFEEL_FILE="${HOME}/.config/hypr/looknfeel.lua"
PURGE=false

if [[ ${1:-} == "--purge" ]]; then
  PURGE=true
  shift
fi
if [[ $# -ne 0 ]]; then
  printf 'Usage: %s [--purge]\n' "$0" >&2
  exit 2
fi

for command in omarchy omarchy-shell python3 hyprctl; do
  command -v "$command" >/dev/null 2>&1 || { printf 'Missing required command: %s\n' "$command" >&2; exit 1; }
done

if [[ -L $DEST_DIR ]]; then
  printf 'Refusing symlink plugin destination: %s\n' "$DEST_DIR" >&2
  exit 1
fi
if [[ -e $DEST_DIR/.git && (! -d $DEST_DIR || $SOURCE_DIR != "$(cd -- "$DEST_DIR" && pwd -P)") ]]; then
  printf 'Refusing to remove a different Git checkout: %s\n' "$DEST_DIR" >&2
  printf 'Run uninstall.sh from that managed checkout instead.\n' >&2
  exit 1
fi

# Validate every managed marker before disabling WHORL or changing any files.
for spec in "bindings:$BINDINGS_FILE" "looknfeel:$LOOKNFEEL_FILE"; do
  kind=${spec%%:*}
  file=${spec#*:}
  [[ -f $file ]] && python3 "$SOURCE_DIR/tools/marker_edit.py" check-remove "$kind" "$file"
done

omarchy-shell shell hide "$PLUGIN_ID" >/dev/null 2>&1 || true
omarchy plugin disable "$PLUGIN_ID" || true
for spec in "bindings:$BINDINGS_FILE" "looknfeel:$LOOKNFEEL_FILE"; do
  kind=${spec%%:*}
  file=${spec#*:}
  [[ -f $file ]] && python3 "$SOURCE_DIR/tools/marker_edit.py" remove "$kind" "$file"
done
rm -rf -- "$DEST_DIR"

if $PURGE; then
  rm -f -- "$CONFIG_FILE" "$LEGACY_CONFIG_FILE"
  rm -rf -- "$STATE_DIR" "$LEGACY_STATE_DIR"
  printf 'Purged WHORL config and usage state.\n'
else
  printf 'Preserved WHORL config and usage state.\n'
fi

omarchy restart shell
hyprctl reload >/dev/null
printf 'Uninstalled %s\n' "$PLUGIN_ID"
