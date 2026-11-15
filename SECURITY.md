# Security

WHORL runs unsandboxed inside `omarchy-shell`. Review the source before enabling it or running its installer.

- Apps launch through scoped `appLibrary` or typed `DesktopEntry.execute()`, never parsed desktop command strings.
- Actions are limited to validated HTTP(S) URLs and Omarchy themes. Arbitrary commands are not supported.
- The Core honeycomb only opens fixed top-level Omarchy menu sections (`omarchy menu summon <section>`). It never runs individual menu items; Omarchy's own menu handles every install, update or power action.
- Config/history/cache files use mode 0600 and the state directory 0700. The installer does not write system files.
- Normal uninstall preserves preferences/history; `--purge` deletes them.
- There is no AI, account system, analytics, extra background service, background network activity or credential storage.

## Releases

Releases are private and unsigned. Verify downloads with `sha256sum --check SHA256SUMS`. A checksum detects a mismatch but does not independently authenticate the publisher.

See [compatibility](docs/compatibility.md) for the tested setup and launch limitations.

## Reporting

Report vulnerabilities using **Security → Report a vulnerability** when that private route is available. If the button is unavailable, use an existing private channel with the repository owner; do not open an ordinary issue or assume a private repository is a suitable disclosure inbox. Include the version, affected setup and a minimal reproduction, without secrets, full configs/catalogs or unredacted screenshots. No response-time guarantee is offered.

GitHub private vulnerability reporting must be enabled when the repository becomes public; that GitHub feature is not currently enabled for this private repository.
