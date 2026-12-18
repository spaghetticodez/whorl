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
LEGACY_STATE_FILE="${HOME}/.local/state/spiral-launcher/usage.json"
BINDINGS_FILE="${HOME}/.config/hypr/bindings.lua"
LOOKNFEEL_FILE="${HOME}/.config/hypr/looknfeel.lua"
WITH_KEYBIND=false
IN_PLACE=false
STAGING_DIR=""
BACKUP_DIR=""
INSTALL_SUCCEEDED=false
PAYLOAD_REPLACED=false
FAILED_PAYLOAD_DIR=""
BINDINGS_SNAPSHOT=""
LOOKNFEEL_SNAPSHOT=""
BINDINGS_INSTALLED_HASH=""
LOOKNFEEL_INSTALLED_HASH=""

restore_marker_if_unchanged() {
  local file=$1 snapshot=$2 installed_hash=$3
  [[ -n $snapshot && -e $snapshot ]] || return 0
  if [[ -n $installed_hash && -f $file && $(sha256sum "$file" | cut -d' ' -f1) == "$installed_hash" ]]; then
    install -m "$(stat -c '%a' "$snapshot")" -- "$snapshot" "$file"
  elif [[ -n $installed_hash ]]; then
    printf 'Marker changed during failed install; left untouched: %s\n' "$file" >&2
  fi
}

cleanup() {
  local status=$?
  if [[ $status -ne 0 && $INSTALL_SUCCEEDED == false ]]; then
    restore_marker_if_unchanged "$BINDINGS_FILE" "$BINDINGS_SNAPSHOT" "$BINDINGS_INSTALLED_HASH"
    restore_marker_if_unchanged "$LOOKNFEEL_FILE" "$LOOKNFEEL_SNAPSHOT" "$LOOKNFEEL_INSTALLED_HASH"
    if ! $IN_PLACE && { $PAYLOAD_REPLACED || [[ -n $BACKUP_DIR ]]; }; then
      if [[ -e $DEST_DIR || -L $DEST_DIR ]]; then
        FAILED_PAYLOAD_DIR=$(mktemp -d "${DEST_PARENT}/.${PLUGIN_ID}.failed.XXXXXX")
        rmdir -- "$FAILED_PAYLOAD_DIR"
        mv -- "$DEST_DIR" "$FAILED_PAYLOAD_DIR"
        printf 'Retained failed or concurrently changed payload for recovery: %s\n' "$FAILED_PAYLOAD_DIR" >&2
      fi
      if [[ -n $BACKUP_DIR && -e $BACKUP_DIR ]]; then
        mv -- "$BACKUP_DIR" "$DEST_DIR"
        BACKUP_DIR=""
      fi
    fi
    printf 'Install failed; prior payload was restored where safe. Review the error and rerun install.sh.\n' >&2
  fi
  [[ -z $STAGING_DIR || ! -e $STAGING_DIR ]] || rm -rf -- "$STAGING_DIR"
  [[ -z $BINDINGS_SNAPSHOT || ! -e $BINDINGS_SNAPSHOT ]] || rm -f -- "$BINDINGS_SNAPSHOT"
  [[ -z $LOOKNFEEL_SNAPSHOT || ! -e $LOOKNFEEL_SNAPSHOT ]] || rm -f -- "$LOOKNFEEL_SNAPSHOT"
  exit "$status"
}
trap cleanup EXIT

WITH_LAYER_RULE=false
for option in "$@"; do
  case $option in
    --with-keybind) WITH_KEYBIND=true ;;
    --with-layer-rule) WITH_LAYER_RULE=true ;;
    *) printf 'Usage: %s [--with-keybind] [--with-layer-rule]\n' "$0" >&2; exit 2 ;;
  esac
done

for command in omarchy omarchy-shell python3 hyprctl; do
  command -v "$command" >/dev/null 2>&1 || { printf 'Missing required command: %s\n' "$command" >&2; exit 1; }
done
if $WITH_LAYER_RULE; then
  [[ -f $LOOKNFEEL_FILE && ! -L $LOOKNFEEL_FILE ]] || { printf 'Missing or unsafe looknfeel.lua\n' >&2; exit 1; }
  python3 "$SOURCE_DIR/tools/marker_edit.py" check-add looknfeel "$LOOKNFEEL_FILE"
fi
if $WITH_KEYBIND; then
  [[ -f $BINDINGS_FILE && ! -L $BINDINGS_FILE ]] || { printf 'Missing or unsafe bindings.lua\n' >&2; exit 1; }
  python3 "$SOURCE_DIR/tools/marker_edit.py" check-add bindings "$BINDINGS_FILE"
fi
if [[ -L $DEST_DIR ]]; then
  printf 'Refusing symlink plugin destination: %s\n' "$DEST_DIR" >&2
  exit 1
fi

# Refuse redirected paths before copying, migrating or changing modes.
for dir in "${CONFIG_FILE%/*}" "$STATE_DIR"; do
  if [[ -L $dir || ( -e $dir && ( ! -d $dir || ! -O $dir ) ) ]]; then
    printf 'Unsafe WHORL storage directory: %s\n' "$dir" >&2
    exit 1
  fi
done
for file in "$CONFIG_FILE" "$STATE_DIR/usage.json" "$STATE_DIR/catalog-cache.json"; do
  if [[ -L $file || ( -e $file && ( ! -f $file || ! -O $file || $(stat -c %h -- "$file") != 1 ) ) ]]; then
    printf 'Unsafe WHORL storage file: %s\n' "$file" >&2
    exit 1
  fi
done

DEST_PARENT=$(dirname -- "$DEST_DIR")
mkdir -p "$DEST_PARENT" "$(dirname -- "$CONFIG_FILE")"
if [[ -d $DEST_DIR && $SOURCE_DIR == "$(cd -- "$DEST_DIR" && pwd -P)" ]]; then
  IN_PLACE=true
elif [[ -e $DEST_DIR/.git ]]; then
  printf 'Refusing to overwrite a different Git checkout: %s\n' "$DEST_DIR" >&2
  printf 'Update it with "omarchy plugin update %s --yes", then run its install.sh in place.\n' "$PLUGIN_ID" >&2
  exit 1
fi

if $IN_PLACE; then
  omarchy plugin validate "$DEST_DIR"
else
  command -v rsync >/dev/null 2>&1 || { printf 'Missing required command: rsync\n' >&2; exit 1; }
  STAGING_DIR=$(mktemp -d "${DEST_PARENT}/.${PLUGIN_ID}.install.XXXXXX")
  while IFS= read -r path; do
    [[ -n $path && $path != /* && $path != *..* && -f $SOURCE_DIR/$path && ! -L $SOURCE_DIR/$path ]] || {
      printf 'Unsafe or missing runtime path: %s\n' "$path" >&2
      exit 1
    }
  done < "$SOURCE_DIR/tools/runtime-files.txt"
  rsync -a --files-from="$SOURCE_DIR/tools/runtime-files.txt" "$SOURCE_DIR/" "$STAGING_DIR/"
  omarchy plugin validate "$STAGING_DIR"

  if [[ -e $DEST_DIR ]]; then
    BACKUP_DIR="${DEST_PARENT}/.${PLUGIN_ID}.backup.$$"
    [[ ! -e $BACKUP_DIR ]] || { printf 'Refusing existing backup path: %s\n' "$BACKUP_DIR" >&2; exit 1; }
    mv -- "$DEST_DIR" "$BACKUP_DIR"
  fi
  mv -- "$STAGING_DIR" "$DEST_DIR"
  STAGING_DIR=""
  PAYLOAD_REPLACED=true
fi

install -d -m 0700 "$STATE_DIR"

if [[ $CONFIG_FILE != "$LEGACY_CONFIG_FILE" && ! -s $CONFIG_FILE && -s $LEGACY_CONFIG_FILE ]]; then
  install -m 0600 "$LEGACY_CONFIG_FILE" "$CONFIG_FILE"
  printf 'Migrated config: %s -> %s\n' "$LEGACY_CONFIG_FILE" "$CONFIG_FILE"
elif [[ ! -e $CONFIG_FILE ]]; then
  install -m 0600 "$DEST_DIR/defaults.json" "$CONFIG_FILE"
  printf 'Created config: %s\n' "$CONFIG_FILE"
else
  printf 'Preserved existing config: %s\n' "$CONFIG_FILE"
fi
chmod 0600 "$CONFIG_FILE"
if [[ $STATE_DIR/usage.json != "$LEGACY_STATE_FILE" && ! -s $STATE_DIR/usage.json && -s $LEGACY_STATE_FILE ]]; then
  install -m 0600 "$LEGACY_STATE_FILE" "$STATE_DIR/usage.json"
  printf 'Migrated usage state: %s -> %s\n' "$LEGACY_STATE_FILE" "$STATE_DIR/usage.json"
elif [[ ! -e $STATE_DIR/usage.json ]]; then
  (umask 077; printf '{}\n' > "$STATE_DIR/usage.json")
fi
chmod 0600 "$STATE_DIR/usage.json"
if [[ ! -e $STATE_DIR/catalog-cache.json ]]; then
  (umask 077; printf '{}\n' > "$STATE_DIR/catalog-cache.json")
fi
chmod 0600 "$STATE_DIR/catalog-cache.json"

if $WITH_LAYER_RULE; then
  LOOKNFEEL_SNAPSHOT=$(mktemp "${DEST_PARENT}/.${PLUGIN_ID}.looknfeel.XXXXXX")
  cp -p -- "$LOOKNFEEL_FILE" "$LOOKNFEEL_SNAPSHOT"
  python3 "$DEST_DIR/tools/marker_edit.py" add looknfeel "$LOOKNFEEL_FILE"
  LOOKNFEEL_INSTALLED_HASH=$(sha256sum "$LOOKNFEEL_FILE" | cut -d' ' -f1)
fi
if $WITH_KEYBIND; then
  BINDINGS_SNAPSHOT=$(mktemp "${DEST_PARENT}/.${PLUGIN_ID}.bindings.XXXXXX")
  cp -p -- "$BINDINGS_FILE" "$BINDINGS_SNAPSHOT"
  python3 "$DEST_DIR/tools/marker_edit.py" add bindings "$BINDINGS_FILE"
  BINDINGS_INSTALLED_HASH=$(sha256sum "$BINDINGS_FILE" | cut -d' ' -f1)
else
  printf 'Keybind not installed; SUPER+SPACE remains unchanged. Use --with-keybind for SUPER+CTRL+ALT+SPACE.\n'
fi

omarchy-shell shell rescanPlugins >/dev/null
omarchy plugin enable "$PLUGIN_ID"
omarchy restart shell
hyprctl reload >/dev/null
INSTALL_SUCCEEDED=true
if [[ -n $BACKUP_DIR ]]; then
  rm -rf -- "$BACKUP_DIR"
  BACKUP_DIR=""
fi
printf 'Installed %s\n' "$PLUGIN_ID"
