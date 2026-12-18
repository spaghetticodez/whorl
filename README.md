# WHORL

A spiral application launcher for Omarchy, built with Quickshell.

Search apps, navigate with the keyboard or mouse, and launch with Enter. Includes favorites, hidden apps, aliases, usage-based ranking and URL/theme actions. The full catalog is searchable; up to 40 icons appear on the spiral.

**No AI, accounts or extra background services. Just launch apps quickly and look good doing it.**

![WHORL with a sample application catalog](preview.png)

[Watch the spiral and Core menu in motion](preview.gif) · Captured from WHORL with sample apps and icons.

## Install

Requires Omarchy with Quickshell, `/usr/bin/python3` and Git access to this repository. Review the source before enabling it. No setup script is required:

```sh
omarchy plugin add https://github.com/spaghetticodez/whorl.git --enable
```

**`SUPER+SPACE` stays the Omarchy menu.** Open WHORL directly:

```sh
omarchy-shell shell toggle spaghetticodez.spiral-launcher '{}'
```

WHORL reads application metadata and Omarchy menu labels locally. It writes preferences, usage history and a catalog cache under your [XDG config and state directories](docs/configuration.md). Apps launch through typed APIs. Core opens reviewed Omarchy routes; configured actions can open HTTP(S) links or switch themes.

For optional Hyprland integration, run `./install.sh` from the plugin directory with `--with-keybind` for `SUPER+CTRL+ALT+SPACE`, `--with-layer-rule` for blur and compositor animation suppression, or both. The helper restarts the shell and reloads Hyprland.

For a copied installation, run `./install.sh` from an extracted source archive or separate checkout (`rsync` required). It preserves config/history and refuses to overwrite a different Git checkout.

## Controls

| Input | Action |
|---|---|
| Type | Search |
| Arrows / Tab / Shift+Tab | Navigate |
| Enter / click selected icon | Launch |
| Mouse wheel | Navigate |
| Ctrl+P / selected app's star | Favorite / unfavorite |
| Alt (hold) / Alt+1–9 | Show favorite numbers / quick-launch |
| Ctrl+F | All apps / Favorites |
| Alt+I / R / U / S / A / X | Core: unwind Install, Remove, Update, Setup, Style; open System. Again: open the whole menu |
| Alt+O | Core: Omarchy menu |
| F1 | Appearance and presets |
| F2 | Reorder / remove favorites |
| Ctrl+H | Hide / unhide |
| Ctrl+C | Copy app ID |
| Ctrl+Backspace | Clear search |
| Escape | Clear search, then close |

Hidden apps remain searchable. Pin/hide changes apply after the config save succeeds.

The honeycomb at the centre of the spiral is the **Core**: Omarchy's Install, Remove, Update, Setup, Style and System menus, plus the Omarchy menu itself in the middle. Click a cell, press Alt+its letter (hold Alt to see them) or search (`upd`, `uninstall`, `power`) and press Enter when no app matches. The spiral unwinds into that menu: its submenus (Install › Gaming, AI, Editor…), a few reviewed shortcuts (Install Package/AUR/Web App/TUI, Remove Package, Update Omarchy, Theme, Background) and **All of …**. Enter hands the choice to Omarchy's own menu and WHORL closes; pressing the same cell again opens the whole menu; Esc goes back to apps. System and the centre cell open straight away. Other single menu items and items Omarchy only shows conditionally stay in Omarchy's menu.

## Language

WHORL follows Omarchy's display language (**Setup › Language**). English and Estonian are fully translated. Other Omarchy languages get Omarchy's own words for search, loading and apply/cancel, and Omarchy's translated menu names in the Core; everything else falls back to English. App names come from the apps themselves.

## Configuration

Open **Appearance / F1** for Compact, Comfortable and Showcase presets, live appearance controls and **Off / Subtle / Full** motion. Apply saves; Cancel/Escape discards the preview. **Favorites ↕ / F2** lets you reorder or remove favorites. Hold Alt to reveal favorite numbers; **Alt+1–9** quick-launches them. Existing pins are your favorites—no migration needed.

For other settings, edit `~/.config/omarchy/spiral-launcher.json`. Colors and fonts follow Omarchy's theme.

[Configuration reference](docs/configuration.md) · [Example config](docs/examples/spiral-launcher.json)

## Update or uninstall

For managed installations, update with `omarchy plugin update spaghetticodez.spiral-launcher`. To remove a managed install **without Hyprland markers**, run `omarchy plugin remove spaghetticodez.spiral-launcher`.

For copied installs or if you added either Hyprland marker (including older releases), run `./uninstall.sh` from the plugin directory instead. It removes the markers and preserves preferences/history. Use `./uninstall.sh --purge` **only if you also want to delete that data**. Uninstall a copied installation without `--purge` before switching to a managed checkout.

## Compatibility

The 1.5.0 runtime was installed through Omarchy’s plugin manager on **Omarchy 4.6.1-1** with Quickshell 0.3.2 (r7), Qt 6.12.1 and Hyprland 0.57.2. Native, Flatpak and terminal launches were verified on this setup with the 1.4 series.

Stock Omarchy 4.0.4 can lose the app-library capability; 4.0.4 needs a host fix that WHORL does not include. Without it, the fallback does not fully support terminal apps or desktop-entry field codes. Multi-monitor, mixed-scale and IME support are not established. See [compatibility](docs/compatibility.md).

Plugins run unsandboxed inside Omarchy. WHORL uses typed app-launch APIs, not raw desktop commands. Releases are unsigned; verify `SHA256SUMS` from the download directory. Checksums detect changes but do not independently authenticate the publisher.

## More

[Help & bug reports](SUPPORT.md) · [Troubleshooting](docs/troubleshooting.md) · [Architecture](docs/architecture.md) · [Development](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md) · [MIT license](LICENSE)
