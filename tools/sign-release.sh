#!/usr/bin/env bash
set -euo pipefail

usage() {
  printf 'Usage: %s [--dry-run] <tag> <tarball>\n' "$0" >&2
  exit 2
}

DRY_RUN=false
if [[ ${1:-} == "--dry-run" ]]; then
  DRY_RUN=true
  shift
fi
[[ $# -eq 2 ]] || usage

TAG=$1
TARBALL=$2
[[ $TAG =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || { printf 'Invalid release tag: %s\n' "$TAG" >&2; exit 1; }
[[ -f $TARBALL ]] || { printf 'Missing release tarball: %s\n' "$TARBALL" >&2; exit 1; }

if $DRY_RUN; then
  printf 'Would create signed tag %q with: git tag --sign --local-user <RELEASE_KEY_FINGERPRINT> --message %q %q\n' \
    "$TAG" "WHORL $TAG" "$TAG"
  printf 'Would create detached signature %q with: gpg --armor --detach-sign --local-user <RELEASE_KEY_FINGERPRINT> %q\n' \
    "${TARBALL}.asc" "$TARBALL"
  exit 0
fi

: "${WHORL_GPG_FINGERPRINT:?Set WHORL_GPG_FINGERPRINT to the full release-key fingerprint}"
[[ $WHORL_GPG_FINGERPRINT =~ ^[[:xdigit:]]{40}([[:xdigit:]]{24})?$ ]] || {
  printf 'WHORL_GPG_FINGERPRINT must be a full 40- or 64-hex-character fingerprint\n' >&2
  exit 1
}
command -v git >/dev/null 2>&1 || { printf 'Missing required command: git\n' >&2; exit 1; }
command -v gpg >/dev/null 2>&1 || { printf 'Missing required command: gpg\n' >&2; exit 1; }
[[ -z $(git tag --list "$TAG") ]] || { printf 'Refusing existing tag: %s\n' "$TAG" >&2; exit 1; }
gpg --batch --list-secret-keys "$WHORL_GPG_FINGERPRINT" >/dev/null 2>&1 || {
  printf 'No secret key found for WHORL_GPG_FINGERPRINT\n' >&2
  exit 1
}

git tag --sign --local-user "$WHORL_GPG_FINGERPRINT" --message "WHORL $TAG" "$TAG"
gpg --batch --yes --armor --detach-sign --local-user "$WHORL_GPG_FINGERPRINT" --output "${TARBALL}.asc" "$TARBALL"
printf 'Signed tag %s and tarball %s\n' "$TAG" "$TARBALL"
