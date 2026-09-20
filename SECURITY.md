# Security policy

## Supported versions

WHORL 0.1.x receives security fixes while it is the current release line.

## Reporting a vulnerability

Do not open a public issue for a suspected vulnerability. Use a private GitHub security advisory in `spaghetticodez/whorl`, or contact the repository owner through the private collaborator channel that granted access. Include affected versions, impact, reproduction steps, and any suggested mitigation. Avoid including secrets or unrelated personal data.

The maintainer will acknowledge a complete report, assess severity, and coordinate a fix and disclosure timeline through the same private channel.

## Trust model

Omarchy plugins run as unsandboxed code inside `omarchy-shell`. Review every update before enabling it. WHORL prefers Omarchy's scoped application-library facade and otherwise calls only Quickshell's typed `DesktopEntry.execute()` API; it does not parse or execute raw desktop-entry commands.
