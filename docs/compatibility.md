# Compatibility

## Tested setup

| Component | Current smoke | 1.0–1.2 acceptance |
|---|---|---|
| Omarchy | 4.6.1-1 (stock) | local corrected 4.0.4-1.1 |
| Quickshell | 0.3.2.r7 | 0.3.1-1 |
| Qt | 6.12.1 | 6.11.2 |
| Hyprland | 0.57.2, Lua configuration | 0.56.2-2, Lua configuration |
| Display | Single 3440×1440 output, scale 1 | same |

On stock Omarchy 4.6.1, the installed 1.4.0 launcher (unchanged in 1.4.1) launched Calculator, Stremio (Flatpak) and btop (`Terminal=true`) through the scoped app library with operator input. The overlay disappeared before each new window appeared. We confirmed btop was running inside the new Alacritty window. One opening closed before input and was retried. Pointer input and multi-monitor behavior were not retested.

On 4.6.0, Alt+I unwound Install with `wtype` input. The first Escape restored a pixel-identical apps frame and the second closed WHORL. The shell logged no WHORL QML errors. Style › Background opens an image picker that applies only on Enter, so it remains a reviewed shortcut.

On Omarchy 4.5 the installed copy was summoned on the real display. It showed the full catalog, opened Appearance with F1 and closed with Escape, and the shell logged no WHORL QML errors. Launches, Flatpak/terminal apps and the scoped-vs-fallback provider were not re-checked on 4.5. Qt 6.12 adds a QtQuick `Color` singleton that shadows Omarchy's theme colors, so WHORL uses `Commons.Color` like the 4.5 shell; older builds show uncolored buttons and settings on Qt 6.12.

The 1.3 Core smoke used the same 4.5 stack with virtual-keyboard (`wtype`) input on the real display: the honeycomb drew all seven cells, `upd` lit only Update, holding Alt showed the gate letters, Alt+I unwound Install, filtering and Escape worked, Enter on Gaming opened Omarchy's Install › Gaming menu, and an unmatched search inside a section stayed in WHORL. After the release, frames captured 69 ms and 118 ms after Alt+I differed from both the apps and the settled Install frames and from each other, the view settled within 0.6 s, and Escape restored a pixel-identical apps frame. Pointer clicks on gates and the reviewed shortcuts (which open package/update terminals) were not checked live. Core labels follow Omarchy's display language from 1.4 (see the architecture notes). A live 1.4 check switched Omarchy's language file to Estonian and back: search, view chips, footer and the unwound Install section ("Pakett · Paigalda · Avaneb Omarchys") showed Estonian, and English returned on the next open. With 240 ms steps, frames 325 ms after Alt+I still differed from the settled Install frame and frames at 625 ms did not, matching the 420 ms unwind. Magnetic pointer selection was not checked live: Hyprland 0.56 cursor warps (`hl.dsp.cursor.move`) do not send pointer motion to the overlay, so automated evidence is model tests plus a Qt 6.12 check that hover passes through click-only node areas to the panel. The operator then tried 1.4 by hand on the real display: clicking Install unwound it, the highlight followed the mouse, pausing turned the spiral, and the result was accepted.

The 1.0 checks verified scoped native, Flatpak and terminal-app launches with new GUI windows, plus search, navigation, Escape, pin/hide persistence and corrupt-cache recovery. The 1.1 checks additionally exercised Favorites-only search, star toggling, saved reorder/stale removal, the empty state, preset/slider preview, Cancel/Apply/reopening and a native launch from Favorites. The 1.2 process-local Qt smoke verified a fading comet on the real spiral, Full ring rotation, Off preview/Cancel/save/reopening, Alt press/release badges, and separate native GUI launches through Enter and Alt+2 (including a query selecting a different app). Input checks used process-local Qt events; physical input/IME and independent visual review remain outside that evidence.

## Host requirement

The inspected stock Omarchy 4.0.4 shell can lose a menu plugin's scoped app library because of Qt manifest transport. The operator's local 4.0.4-1.1 package corrects this; **the fix is not included in WHORL**. Use a reviewed host package/source correction, not manual edits under `/usr/share/omarchy`. The Omarchy 4.5 loader reads the manifest from the plugin registry rather than the list model; a 4.5 launch through the scoped service has not been re-verified.

Without the scoped service, WHORL uses typed `DesktopEntry.execute()`. In Quickshell 0.3.1 that fallback ignores terminal execution and field codes. Complete DBus/single-instance activation support is not established. WHORL does not parse desktop command strings to work around these limits.

## Other limits

- Multi-monitor, mixed scale, hotplug and compact/theme/font matrices are not established for 1.0.
- `primary` selects the first enumerated screen, not a compositor-defined primary. Missing numeric indices fall back to focused.
- Backspace removes a Unicode codepoint, not necessarily a grapheme cluster. IME/dead-key support is not established.
- Helper/client/server/url-handler filtering is a heuristic and may exclude a legitimate app.
- URL/theme actions have model/process-test coverage, not a 1.0 live action session. No full input-latency or idle-resource guarantee is made.

Use the installer to establish private config/state modes; direct source execution is unsupported. Recovery and XDG behavior are covered by disposable-HOME tests. Historical 0.2/0.6 checks do not extend the 1.0 compatibility claim.
