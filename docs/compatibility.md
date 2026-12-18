# Compatibility

## Tested setup

Stock **Omarchy 4.6.1-1**, Quickshell 0.3.2.r7, Qt 6.12.1 and Hyprland 0.57.2 with Lua configuration. The live checks used one 3440×1440 display at scale 1.

| WHORL | What was verified | Limits |
|---|---|---|
| 1.5.0 runtime | `omarchy plugin add … --enable`, opening and closing without `install.sh`, settings and history preserved | The live installation retained the existing layer rule and user profile. First-run behavior was tested separately. |
| 1.5.0 storage | Isolated Quickshell saves with and without XDG overrides, private modes, rapid writes, failed saves and retry | The clean-profile launcher check used a sample app library in a headless Wayland session. |
| 1.4 series | Calculator, Stremio (Flatpak) and btop (`Terminal=true`) launched through the scoped app library. The overlay closed before each new window appeared. | Launch tests were not repeated after the managed install. |

On Omarchy 4.6.0 the Install section opened with Alt+I and Escape returned to apps and closed the overlay. Style › Background opens an image picker and applies only on Enter. The 4.5 checks covered the catalog, settings, Core navigation, English/Estonian switching and manual pointer selection, not the launch provider.

## Host requirements

Stock Omarchy 4.0.4 can lose the scoped app library during Qt manifest transport. **That host requires a separate fix**. Earlier WHORL 1.0–1.2 checks used a corrected host and do not establish compatibility with stock 4.0.4. Use a supported Omarchy update, not manual edits under `/usr/share/omarchy`.

When the scoped service is absent, WHORL uses typed `DesktopEntry.execute()`. In Quickshell 0.3.1 that fallback ignores terminal execution and field codes. WHORL does not parse desktop commands to work around these limits.

## Other limits

- Multi-monitor, mixed scale, hotplug, IME, dead keys and full D-Bus/single-instance activation support are not established.
- `primary` selects the first enumerated screen. Missing numeric indices fall back to focused.
- Backspace removes a Unicode codepoint, not necessarily a grapheme cluster.
- Helper/client/server/URL-handler filtering is heuristic and may exclude a legitimate app.
- URL and theme actions have model and process-test coverage, not a live action check on this setup.

Managed installs do not require a setup script. See [configuration](configuration.md) for private storage and [troubleshooting](troubleshooting.md) for recovery.
