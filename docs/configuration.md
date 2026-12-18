# Configuration

Config: `$XDG_CONFIG_HOME/omarchy/spiral-launcher.json` (default `~/.config/omarchy/spiral-launcher.json`). Usage and cache: `$XDG_STATE_HOME/spiral-launcher/` (default `~/.local/state/spiral-launcher/`). WHORL uses defaults until you save settings. On first write it creates private files (0600) and a private state directory (0700). Existing state directories must already be private. No installer is needed.

Start with [defaults.json](../defaults.json) or the [complete example](examples/spiral-launcher.json). The schema version is **1**, independent of the launcher version.

## Favorites and appearance

Use **All apps / Favorites** beneath search, or **Ctrl+F**, to choose the active view. Search stays inside that view; clearing it does not switch views. The choice lasts for the current shell session. Favorites use the existing `pinned` list, appear first when All apps is unfiltered, and are never drawn twice.

Use **Ctrl+P** or the selected app's star to add/remove a favorite. **Favorites ↕ / F2** opens the manager: move entries up/down or remove them, including apps no longer installed. Changes save immediately after atomic confirmation. Hidden favorites stay out of unfiltered results but remain searchable.

**Appearance / F1** opens live preview. Choose **Compact**, **Comfortable** or **Showcase**, or adjust icon size, spiral turns, dimming and transition duration. **Apply** saves; **Cancel / Escape** discards the preview without closing WHORL. Clicking outside closes WHORL and discards an unapplied preview. Reset look previews Comfortable values without resetting favorites, aliases, actions or monitor behavior. Save errors leave the draft available for retry.

**Alt+1–9** launches favorites in their configured order, regardless of the current search or view. Hold Alt to see numbers on visible favorite nodes. Missing or hidden favorites leave gaps instead of redirecting a shortcut to another app. These are launcher-local keys, not global bindings.

Appearance includes **Off / Subtle / Full** motion. Off is instant and stops the decorative rotation; Subtle uses a brief comet and static ring; Full adds a longer comet and rotating ring. Compact/Comfortable select Subtle, Showcase selects Full. The transition slider still controls opening, closing and navigation durations in either animated mode. Launch pulses are 50 ms in Subtle, 100 ms in Full, and absent in Off. They show activation intent, not proof that an app started; closing or losing focus during the pulse cancels dispatch.

The optional `animation.motion` field defaults to `subtle` for older configuration. Existing schema-1 configuration and pins are preserved.

## Reference

| Key | Type | Allowed values | Default |
|---|---|---|---|
| `version` | integer | `1` | `1` |
| `actions` | typed action array | up to 40 `url` / `omarchy-theme` records | `[]` |
| `pinned` | string array | up to 40 unique exact IDs | `[]` |
| `hidden` | string array | up to 200 IDs | `[]` |
| `aliases` | object of string arrays by exact ID | 200 alias strings total at runtime | `{}` |
| `spiral.turns` | number | 0.25–8 | `2.15` |
| `spiral.startRadius` | number | 0–1000 | `88` |
| `spiral.endRadiusRatio` | number | 0.1–0.9 | `0.42` |
| `spiral.startAngleDeg` | number | -3600–3600 | `210` |
| `spiral.direction` | string | `cw`, `ccw` | `cw` |
| `spiral.maxItems` | integer | 1–40 | `40` |
| `appearance.iconSize` | number | 24–160 | `64` |
| `appearance.outerIconScale` | number | 0.25–1 | `0.65` |
| `appearance.dimOpacity` | number | 0–0.95 | `0.55` |
| `appearance.showArm` | boolean | — | `true` |
| `appearance.scanlines` | boolean | — | `false` |
| `animation.motion` | string | `off`, `subtle`, `full` | `subtle` |
| `animation.openMs` | integer | 0–2000 | `180` |
| `animation.closeMs` | integer | 0–2000 | `120` |
| `animation.orbitMs` | integer | 0–2000 | `240` (one navigation step; a Core section unwinds in 1.75×) |
| `behaviour.closeOnFocusLoss` | boolean | — | `true` |
| `behaviour.clearFilterOnEscapeFirst` | boolean | deprecated; accepted but ignored | `false` |
| `behaviour.monitor` | string or integer | `focused`, `primary`, zero-based screen index | `focused` |

Use the exact displayed/copied ID for pins, hidden apps and aliases. Pins lead the unfiltered list; query quality leads search results. Hidden apps stay searchable so they can be unhidden. Ranking searches the full catalog before the 40-node render cap. A pin that is also hidden stays hidden.

`primary` means the first enumerated screen, not a compositor-defined primary. Missing screen indices fall back to focused. Colors and fonts follow Omarchy's theme.

`spiral.startRadius` is a minimum: WHORL grows it as needed so the selected app clears the Core honeycomb at the spiral centre. The Core itself is fixed and has no config keys.

## Actions

Only HTTP(S) URLs and Omarchy theme names are supported:

```json
"actions": [
  { "id": "theme-catppuccin", "label": "Use Catppuccin", "kind": "omarchy-theme", "target": "catppuccin" },
  { "id": "whorl-docs", "label": "Open WHORL docs", "kind": "url", "target": "https://github.com/spaghetticodez/whorl" }
]
```

Actions share ranking, pins and aliases with apps. An action ID colliding with an app is rejected. Arbitrary commands, `file://` URLs, control characters and shell metacharacters are rejected. The conservative URL grammar also rejects `&`, so multi-parameter URLs using it are unsupported.

## Validation and reset

Run from the installed plugin or a matching source checkout:

```sh
python3 tools/validate_config.py --schema config.schema.json "${XDG_CONFIG_HOME:-$HOME/.config}/omarchy/spiral-launcher.json"
./tools/reset-config.sh
```

Validation requires a complete schema-valid document. Runtime accepts valid partial objects and supplies defaults; malformed JSON, invalid top-level shapes and unsupported versions retain the last-good config. Reset creates a unique private backup before restoring defaults and preserves usage history.

## Paths and migration

Native installation does not edit Hyprland files. The optional helper adds a layer-rule block to `~/.config/hypr/looknfeel.lua` only with `--with-layer-rule` and a shortcut to `~/.config/hypr/bindings.lua` only with `--with-keybind`. Omitting either flag leaves existing blocks in place. These Hyprland paths and the installed plugin path do not follow XDG overrides. Relative or root XDG values fall back to the defaults.

When an XDG target is absent or empty, setup copies non-empty legacy config/history into it without deleting the legacy files. Ordinary updates and uninstall preserve preferences and history. See [troubleshooting](troubleshooting.md) for recovery.
