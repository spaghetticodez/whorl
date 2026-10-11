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
ROOT=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
VERSION=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$ROOT/manifest.json")
EXPECTED_TAG="v${VERSION}"
EXPECTED_ARCHIVE="whorl-v${VERSION}.tar.gz"
[[ $TAG == "$EXPECTED_TAG" ]] || { printf 'Tag does not match manifest version: %s (expected %s)\n' "$TAG" "$EXPECTED_TAG" >&2; exit 1; }
[[ $(basename -- "$TARBALL") == "$EXPECTED_ARCHIVE" ]] || { printf 'Archive does not match manifest version: %s\n' "$TARBALL" >&2; exit 1; }
CHECKSUMS=$(dirname -- "$TARBALL")/SHA256SUMS
[[ -f $CHECKSUMS ]] || { printf 'Missing archive checksum file: %s\n' "$CHECKSUMS" >&2; exit 1; }
ARCHIVE_HASH=$(sha256sum "$TARBALL" | cut -d' ' -f1)
[[ $(grep -Fxc "$ARCHIVE_HASH  $EXPECTED_ARCHIVE" "$CHECKSUMS") -eq 1 ]] || {
  printf 'Checksum file does not uniquely cover archive: %s\n' "$TARBALL" >&2
  exit 1
}
(cd -- "$(dirname -- "$TARBALL")" && sha256sum --check --status SHA256SUMS) || {
  printf 'Archive checksum verification failed: %s\n' "$TARBALL" >&2
  exit 1
}
command -v git >/dev/null 2>&1 || { printf 'Missing required command: git\n' >&2; exit 1; }
git -C "$ROOT" rev-parse --verify HEAD >/dev/null
git -C "$ROOT" diff --quiet -- && git -C "$ROOT" diff --cached --quiet -- || {
  printf 'Refusing to sign with tracked release-tree changes\n' >&2
  exit 1
}
[[ -z $(git -C "$ROOT" tag --list "$TAG") ]] || { printf 'Refusing existing tag: %s\n' "$TAG" >&2; exit 1; }
PREFLIGHT_DIR=$(mktemp -d "${TMPDIR:-/tmp}/whorl-sign-preflight.XXXXXX")
"$ROOT/tools/build-release.sh" "$PREFLIGHT_DIR" >/dev/null
if ! cmp -s -- "$TARBALL" "$PREFLIGHT_DIR/$EXPECTED_ARCHIVE"; then
  rm -f -- "$PREFLIGHT_DIR/$EXPECTED_ARCHIVE" "$PREFLIGHT_DIR/SHA256SUMS"
  rmdir -- "$PREFLIGHT_DIR"
  printf 'Archive does not reproduce the exact clean HEAD contents: %s\n' "$TARBALL" >&2
  exit 1
fi
rm -f -- "$PREFLIGHT_DIR/$EXPECTED_ARCHIVE" "$PREFLIGHT_DIR/SHA256SUMS"
rmdir -- "$PREFLIGHT_DIR"

if $DRY_RUN; then
  printf 'Would create signed tag %q with: git tag --sign --local-user <RELEASE_KEY_FINGERPRINT> --message %q %q\n' \
    "$TAG" "WHORL $TAG" "$TAG"
  printf 'Would create detached signature %q with: gpg --armor --detach-sign --local-user <RELEASE_KEY_FINGERPRINT> %q\n' \
    "${TARBALL}.asc" "$TARBALL"
  exit 0
fi

FINAL_SIGNATURE="${TARBALL}.asc"
if [[ -e $FINAL_SIGNATURE || -L $FINAL_SIGNATURE ]]; then
  printf 'Refusing existing signature path: %s\n' "$FINAL_SIGNATURE" >&2
  exit 1
fi

: "${WHORL_GPG_FINGERPRINT:?Set WHORL_GPG_FINGERPRINT to the full release-key fingerprint}"
[[ $WHORL_GPG_FINGERPRINT =~ ^[[:xdigit:]]{40}([[:xdigit:]]{24})?$ ]] || {
  printf 'WHORL_GPG_FINGERPRINT must be a full 40- or 64-hex-character fingerprint\n' >&2
  exit 1
}
command -v gpg >/dev/null 2>&1 || { printf 'Missing required command: gpg\n' >&2; exit 1; }
gpg --batch --list-secret-keys "$WHORL_GPG_FINGERPRINT" >/dev/null 2>&1 || {
  printf 'No secret key found for WHORL_GPG_FINGERPRINT\n' >&2
  exit 1
}

TEMP_SIGNATURE=$(mktemp "${FINAL_SIGNATURE}.tmp.XXXXXX")
cleanup_signature() { [[ -z $TEMP_SIGNATURE ]] || rm -f -- "$TEMP_SIGNATURE"; }
trap cleanup_signature EXIT
gpg --batch --yes --armor --detach-sign --local-user "$WHORL_GPG_FINGERPRINT" --output "$TEMP_SIGNATURE" "$TARBALL"
[[ -f $TEMP_SIGNATURE && ! -L $TEMP_SIGNATURE ]] || {
  printf 'Signing did not produce a regular temporary signature: %s\n' "$TEMP_SIGNATURE" >&2
  exit 1
}
gpg --batch --verify "$TEMP_SIGNATURE" "$TARBALL" >/dev/null 2>&1 || {
  printf 'Temporary signature verification failed: %s\n' "$TEMP_SIGNATURE" >&2
  exit 1
}
if ! mv --no-clobber --no-target-directory -- "$TEMP_SIGNATURE" "$FINAL_SIGNATURE"; then
  printf 'Could not finalize signature at absent path: %s\n' "$FINAL_SIGNATURE" >&2
  exit 1
fi
if [[ -e $TEMP_SIGNATURE || -L $TEMP_SIGNATURE || ! -f $FINAL_SIGNATURE || -L $FINAL_SIGNATURE ]]; then
  printf 'Signature finalization did not create the exact regular file: %s\n' "$FINAL_SIGNATURE" >&2
  exit 1
fi
TEMP_SIGNATURE=""
gpg --batch --verify "$FINAL_SIGNATURE" "$TARBALL" >/dev/null 2>&1 || {
  printf 'Final signature verification failed: %s\n' "$FINAL_SIGNATURE" >&2
  exit 1
}
git -C "$ROOT" tag --sign --local-user "$WHORL_GPG_FINGERPRINT" --message "WHORL $TAG" "$TAG" HEAD
trap - EXIT
printf 'Signed tag %s and tarball %s\n' "$TAG" "$TARBALL"
