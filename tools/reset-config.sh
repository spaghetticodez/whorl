#!/usr/bin/env bash
set -euo pipefail

# Reset the WHORL launcher config to the shipped defaults.
#
# Backs up the existing config (only if it exists) to
# spiral-launcher.json.bak-<timestamp>, then writes defaults.json to the
# config path with mode 0600. Idempotent; no other side effects (no
# marker, layer, or shell changes).
#
# Usage: tools/reset-config.sh

SOURCE_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
CONFIG_HOME=${XDG_CONFIG_HOME:-}
[[ $CONFIG_HOME == /* && $CONFIG_HOME != / ]] || CONFIG_HOME="${HOME}/.config"
CONFIG_FILE="${CONFIG_HOME}/omarchy/spiral-launcher.json"
DEFAULTS_FILE="${SOURCE_DIR}/defaults.json"

if [[ ! -f $DEFAULTS_FILE ]]; then
  printf 'Missing defaults file: %s\n' "$DEFAULTS_FILE" >&2
  exit 1
fi

mkdir -p "$(dirname -- "$CONFIG_FILE")"

if [[ -e $CONFIG_FILE ]]; then
  timestamp="$(date +%Y%m%d-%H%M%S)"
  backup="${CONFIG_FILE}.bak-${timestamp}"
  # A same-second re-run must not clobber the previous backup.
  while [[ -e $backup ]]; do
    timestamp="$(date +%Y%m%d-%H%M%S)-$$"
    backup="${CONFIG_FILE}.bak-${timestamp}"
  done
  cp -p -- "$CONFIG_FILE" "$backup"
  printf 'Backed up config: %s\n' "$backup"
fi

install -m 0600 "$DEFAULTS_FILE" "$CONFIG_FILE"
printf 'Reset config to defaults: %s\n' "$CONFIG_FILE"