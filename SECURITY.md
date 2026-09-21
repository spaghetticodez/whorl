# Security policy

## Supported versions

WHORL 0.1.x receives security fixes while it is the current release line. The next release line is under development in `[Unreleased]`.

## Reporting a vulnerability

Do not open a public issue for a suspected vulnerability. Use a private GitHub security advisory in `spaghetticodez/whorl`, or contact the repository owner through the private collaborator channel that granted access. Include affected versions, impact, reproduction steps, and any suggested mitigation. Avoid including secrets or unrelated personal data.

The maintainer will acknowledge a complete report, assess severity, and coordinate a fix and disclosure timeline through the same private channel.

## Trust model

Omarchy plugins run as unsandboxed code inside `omarchy-shell`. Review every update before enabling it. WHORL prefers Omarchy's scoped application-library facade and otherwise calls only Quickshell's typed `DesktopEntry.execute()` API; it does not parse or execute raw desktop-entry commands.

## Release signing policy

Release tags and source tarballs are signed with the same dedicated OpenPGP release key. The private key is not stored in this repository. For local releases it remains in the operator's GPG keyring, with its protected backup in KeePassXC. The release-key fingerprint is:

`<RELEASE_KEY_FINGERPRINT — replace during publication after operator confirmation>`

`tools/sign-release.sh` creates the signed tag and the tarball's detached armored signature. Its `--dry-run` mode requires no key and prints the exact operations without changing the repository. A future release-only CI environment may import `WHORL_GPG_PRIVATE_KEY` into a temporary `GNUPGHOME` and select it with `WHORL_GPG_FINGERPRINT`; those GitHub secrets are intentionally not configured by this repository change and must never be printed or persisted.

## Verifying a release

Import the release public key from a trusted maintainer-provided channel, compare its full fingerprint with the value above, and then verify all three release properties from the directory containing the downloaded artifacts:

    git verify-tag v0.2.0
    gpg --verify whorl-v0.2.0.tar.gz.asc whorl-v0.2.0.tar.gz
    sha256sum --check SHA256SUMS

Do not install if the tag or detached-signature check fails, if the checksum differs, or while the published fingerprint remains a placeholder.
