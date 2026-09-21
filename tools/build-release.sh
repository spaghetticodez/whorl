#!/usr/bin/env bash
set -euo pipefail

ROOT=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
ALLOWLIST="$ROOT/tools/release-files.txt"
OUTPUT_DIR=${1:-"$ROOT/dist"}
cd -- "$ROOT"
VERSION=$(python3 -c 'import json, pathlib; print(json.loads(pathlib.Path("manifest.json").read_text())["version"])' < /dev/null)
BASENAME="whorl-v${VERSION}"
TARBALL="$OUTPUT_DIR/${BASENAME}.tar.gz"

export LC_ALL=C
[[ -f $ALLOWLIST ]] || { printf 'Missing release allowlist: %s\n' "$ALLOWLIST" >&2; exit 1; }
[[ -s $ALLOWLIST ]] || { printf 'Release allowlist is empty\n' >&2; exit 1; }
sort -c -u "$ALLOWLIST"

while IFS= read -r path; do
  [[ -n $path && $path != /* && $path != *..* ]] || {
    printf 'Unsafe release path: %s\n' "$path" >&2
    exit 1
  }
  [[ -f $ROOT/$path && ! -L $ROOT/$path ]] || {
    printf 'Release path is missing, not regular, or a symlink: %s\n' "$path" >&2
    exit 1
  }
done < "$ALLOWLIST"

mkdir -p "$OUTPUT_DIR"
rm -f -- "$TARBALL" "$OUTPUT_DIR/SHA256SUMS"

tar \
  --directory="$ROOT" \
  --create \
  --file=- \
  --verbatim-files-from \
  --files-from="$ALLOWLIST" \
  --format=gnu \
  --group=0 \
  --mtime='@0' \
  --numeric-owner \
  --owner=0 \
  --sort=name \
  --transform="s,^,${BASENAME}/," \
  | gzip --no-name --best > "$TARBALL"

(
  cd -- "$OUTPUT_DIR"
  sha256sum "${BASENAME}.tar.gz" > SHA256SUMS
  sha256sum --check SHA256SUMS
)
printf 'Built %s\n' "$TARBALL"
