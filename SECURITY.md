# Security

WHORL runs unsandboxed inside `omarchy-shell`. Review the source before enabling it or running its installer.

- Apps launch through scoped `appLibrary` or typed `DesktopEntry.execute()`, never parsed desktop command strings.
- Actions are limited to validated HTTP(S) URLs and Omarchy themes. Arbitrary commands are not supported.
- The Core honeycomb opens Omarchy menu sections and their submenus (`omarchy menu summon <route>`). The only single items it can start are a short reviewed list that just open a picker or terminal (package install/remove, AUR, web app, TUI, Omarchy update, theme, background), and only as shipped by Omarchy: if your menu extension redefines one of them, WHORL hides it. WHORL reads Omarchy's menu files for names and icons only; it never stores or runs their command or condition strings.
- WHORL writes config/history/cache through a short-lived isolated Python process. Only the store name is passed as an argument; JSON travels over stdin. The helper creates a 0600 file before writing, then atomically replaces the destination. It refuses linked files, symlinked destination directories, and non-private state directories. The state directory must be 0700. Use trusted user-owned XDG roots. Neither the plugin nor the installer changes the shell’s umask.
- Normal uninstall preserves preferences/history; `--purge` deletes them.
- There is no AI, account system, analytics, extra background service, background network activity or credential storage.

## Releases

Releases are unsigned unless explicitly marked otherwise. Verify downloads with `sha256sum --check SHA256SUMS`. A checksum detects a mismatch but does not independently authenticate the publisher.

See [compatibility](docs/compatibility.md) for the tested setup and launch limitations.

## Reporting

Report vulnerabilities using **Security → Report a vulnerability** when that private route is available. If the button is unavailable, use an existing private channel with the repository owner; do not open an ordinary issue or assume a private repository is a suitable disclosure inbox. Include the version, affected setup and a minimal reproduction, without secrets, full configs/catalogs or unredacted screenshots. No response-time guarantee is offered.

Do not include full logs, personal paths, configuration files or screenshots with private data. Share only the minimum details needed to reproduce the issue.
