# Security policy

## Supported versions

WHORL 0.3.x is the current release line and receives security fixes. The next release line is under development in `[Unreleased]`.

## Reporting a vulnerability

Do not open a public issue for a suspected vulnerability. Use a private GitHub security advisory in `spaghetticodez/whorl`, or contact the repository owner through the private collaborator channel that granted access. Include affected versions, impact, reproduction steps, and any suggested mitigation. Avoid including secrets or unrelated personal data.

The maintainer will acknowledge a complete report, assess severity, and coordinate a fix and disclosure timeline through the same private channel.

## Trust model

Omarchy plugins run as unsandboxed code inside `omarchy-shell`. Review every update before enabling it. WHORL prefers Omarchy's scoped application-library facade and otherwise calls only Quickshell's typed `DesktopEntry.execute()` API; it does not parse or execute raw desktop-entry commands.

## Release verification policy

WHORL v0.2.0, v0.3.0, and v0.4.0 are published unsigned: no GPG key, signed tag, or detached signature exists for these releases, and none should be assumed. Release integrity is verified with SHA-256 checksums only.

`tools/build-release.sh` produces a deterministic, allowlisted source bundle plus `SHA256SUMS`. `tools/sign-release.sh` remains available for a future release that uses a dedicated OpenPGP key; until such a key is published and its full fingerprint documented here, no release artifact is signed and no fingerprint is published.

## Verifying a release

From the directory containing the downloaded artifacts:

    sha256sum --check SHA256SUMS

Do not install if the checksum differs. A future signed release will document its full release-key fingerprint here before publication.
