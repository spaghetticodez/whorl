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
command -v gpg >/dev/null 2>&1 || { printf 'Missing required command: gpg\n' >&2; exit 1; }
gpg --batch --list-secret-keys "$WHORL_GPG_FINGERPRINT" >/dev/null 2>&1 || {
  printf 'No secret key found for WHORL_GPG_FINGERPRINT\n' >&2
  exit 1
}

TEMP_SIGNATURE=$(mktemp "${TARBALL}.asc.tmp.XXXXXX")
cleanup_signature() { rm -f -- "$TEMP_SIGNATURE"; }
trap cleanup_signature EXIT
gpg --batch --yes --armor --detach-sign --local-user "$WHORL_GPG_FINGERPRINT" --output "$TEMP_SIGNATURE" "$TARBALL"
git -C "$ROOT" tag --sign --local-user "$WHORL_GPG_FINGERPRINT" --message "WHORL $TAG" "$TAG" HEAD
mv -- "$TEMP_SIGNATURE" "${TARBALL}.asc"
TEMP_SIGNATURE=""
trap - EXIT
printf 'Signed tag %s and tarball %s\n' "$TAG" "$TARBALL"
