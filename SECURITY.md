# Security policy

## Supported versions

WHORL 0.6.x is the current private, unsigned release line. The local 1.0 preparation is not a release and has no public support claim. Exact supported tuples are listed in `docs/compatibility.md`; compatibility is not inferred for newer or older stacks.

## Reporting a vulnerability

Do not open a public issue containing an unpatched vulnerability, secret, private URL, unrestricted config/catalog, or unredacted desktop capture.

The currently proven route is the private collaborator channel through which the repository owner granted access. A GitHub private security advisory is acceptable only if the owner confirms private vulnerability reporting is enabled for the selected repository. No public security address or response-time commitment has been approved; establishing a proven public private-reporting channel and a practical acknowledgment target (proposed: seven calendar days) is BLOCKED on owner decision before public release.

Include the affected WHORL version and source SHA, exact Omarchy/Quickshell/Qt/Hyprland tuple, impact, a bounded redacted reproduction, and suggested mitigation if known. Do not include credentials or unrelated personal data. Coordinate disclosure through the same proven private channel.

## Trust model

Omarchy plugins run as unsandboxed code inside `omarchy-shell` and can access the ordinary shared QML scene. Review every exact source revision and helper before enabling it. The scoped application-library facade is a capability boundary, not a sandbox.

WHORL launches applications only through Omarchy's scoped `appLibrary` or Quickshell's typed `DesktopEntry.execute()`. It does not read, parse, interpolate, or execute raw desktop `Exec`, `execString`, or command data. Typed fallback does not imply complete desktop-entry compatibility: Quickshell 0.3.1 ignores terminal execution and field codes.

Configured actions are limited to validated `http`/`https` URLs and Omarchy theme names, converted to fixed program/argv. There is no custom-command or shell action. The conservative URL grammar intentionally rejects `&` and other shell metacharacters, so many ordinary multi-parameter URLs are unsupported. Do not weaken the grammar without cross-schema/model/validator/dispatch security tests.

WHORL has no analytics, update daemon, stored secrets, credential integration, root writes, or background network activity. Setup never writes under `/usr/share/omarchy` or `~/.local/share/omarchy`.

## Installation and recovery

`omarchy plugin add` clones and validates source but does not execute WHORL's helper. Running `install.sh` is a separate privileged-by-user trust decision because it changes the installed plugin, private config/state, exact Hyprland Lua marker blocks, plugin enablement, and shell lifecycle. Review source before using `--yes` or running the helper. Never use `curl | sh`.

Copied installs use an explicit runtime allowlist and staged validation. Failed later setup retains a candidate recovery quarantine and restores the previous payload where safe; marker rollback refuses to overwrite concurrent edits. Omarchy-managed checkouts preserve `.git`. Direct source execution is unsupported because it bypasses installer-established private modes.

Ordinary uninstall preserves config and usage. `uninstall.sh --purge` intentionally removes WHORL config/history and must be treated as destructive. See `docs/troubleshooting.md`.

## Release verification policy

WHORL v0.2.0 through v0.6.0 are unsigned private releases. The approved target for the next 1.0 candidate is also private and unsigned, distributed through trusted collaborator access; it remains pre-release until acceptance and beta gates pass. No signature, signed tag, or release-key fingerprint should be assumed. A matching SHA-256 checksum detects a mismatch against `SHA256SUMS` but cannot independently authenticate the publisher when archive and checksum come from the same compromised source.

`tools/build-release.sh` produces a deterministic, allowlisted source bundle plus `SHA256SUMS` locally; running it is not publication. Verify checksums from the artifact directory:

    (cd dist && sha256sum --check SHA256SUMS)

Signing preflight requires an exact checksum entry, a clean tracked HEAD, and byte equality with a freshly reproduced archive before any mutation. `tools/sign-release.sh --dry-run` creates no tag or signature. This does not authorize key access, tagging, signing, pushing, or publication.

A future signed release requires an owner-approved dedicated OpenPGP key whose full fingerprint is communicated independently of the release assets. Verification order is: obtain the expected full fingerprint from a trusted independent channel; verify the detached archive signature; verify the checksum; review source; then install. A public key or fingerprint delivered only beside the archive is not an independent trust anchor. If the owner chooses unsigned publication, the weaker authentication must be explicitly documented rather than implying signatures.

## Public-release boundary

Repository visibility, history/assets privacy review, support policy, vulnerability channel, key/fingerprint, tag, signature, push, release assets, and screenshot all require explicit owner approval. Local builds and green CI are not publication evidence. After any authorized publication, the public tag/head, metadata, downloadable bytes, digests, signature, and unauthenticated outsider path must be read back and compared with the reviewed local artifacts.
