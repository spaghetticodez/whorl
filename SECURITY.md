# Security policy

## Supported versions

WHORL 0.6.x is the current release line in the private repository; 0.5.x is the previous published baseline. Report suspected vulnerabilities against the applicable version through the private channel below. Private access is required; this policy does not imply public distribution.

## Reporting a vulnerability

Do not open a public issue for a suspected vulnerability. Use a private GitHub security advisory in `spaghetticodez/whorl`, or contact the repository owner through the private collaborator channel that granted access. Include affected versions, impact, reproduction steps, and any suggested mitigation. Avoid including secrets or unrelated personal data.

The maintainer will acknowledge a complete report, assess severity, and coordinate a fix and disclosure timeline through the same private channel.

## Trust model

Omarchy plugins run as unsandboxed code inside `omarchy-shell`. Review every update before enabling it. WHORL prefers Omarchy's scoped application-library facade and otherwise calls only Quickshell's typed `DesktopEntry.execute()` API; it does not parse or execute raw desktop-entry commands.

## Release verification policy

WHORL v0.2.0 through v0.6.0 are unsigned private releases. No signature, signed tag, or release-key fingerprint should be assumed. For published unsigned artifacts, a matching SHA-256 checksum detects a mismatch against `SHA256SUMS` but cannot independently authenticate the publisher when the archive and checksum are obtained from the same potentially compromised source.

`tools/build-release.sh` can produce a deterministic, allowlisted source bundle plus `SHA256SUMS` locally; running it is not publication. `tools/sign-release.sh` remains available for a future release using a dedicated OpenPGP key; until such a key and full fingerprint are independently communicated and documented here, do not treat any bundle as signed.

## Verifying a release

From the directory containing the downloaded artifacts:

    sha256sum --check SHA256SUMS

Do not install if the checksum differs. Matching checksums alone do not establish the publisher's identity; verify the source through your trusted private collaborator channel before running plugin code. A future signed release will document its full release-key fingerprint here before publication.
