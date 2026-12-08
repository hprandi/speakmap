# Visual design

How Speakmap looks and why. The values live in the [design tokens](#tokens); this guide explains what they are for.

- **Tokens**: [`tokens/`](tokens/), in the [Design Tokens Community Group format](https://www.designtokens.org/).
- **Logo**: [`logo/`](logo/).

## Principles

- **The map is the protagonist.** People look at the map while they speak. It fills the window; every other control floats over it, stays small and competes with it as little as possible.
- **Calm base, living layer.** At rest the interface is quiet. Color and motion appear when something happens: the user speaks, the app thinks, the map changes.
- **Color has a role, not a mood.** Green is the user's voice, violet is the app's intelligence and what it just changed, red is an error. Nothing else in the interface uses these colors.
- **Fluid, not busy.** Changes move instead of jumping: new nodes grow out of their parent, the status pill fades between states. Motion is short and never loops on content that is not alive.
- **Keyboard first.** `Space` speaks and `Esc` cancels. The interface shows the keys instead of buttons for them.

## Themes

Speakmap has a dark and a light theme and follows the system setting. A manual switch comes later.

Both themes share everything in `base.tokens.json`: type, spacing, radii, sizes and motion. Only colors and shadows change, with the same names in `dark.tokens.json` and `light.tokens.json`. The dark theme separates layers with borders; the light theme with soft shadows.

## Tokens

| File | Holds |
|---|---|
| [`base.tokens.json`](tokens/base.tokens.json) | Font families, weights and sizes, spacing, radii, component sizes, motion, the logo gradient |
| [`dark.tokens.json`](tokens/dark.tokens.json) | Colors and shadows of the dark theme |
| [`light.tokens.json`](tokens/light.tokens.json) | Colors and shadows of the light theme |

Each token has a `$description` with its use. The color roles:

| Token | Role |
|---|---|
| `color.background.*` | Window and map background, dot grid |
| `color.surface.panel` | Floating header panels, slightly translucent |
| `color.surface.raised` | Status pill |
| `color.surface.control` | Buttons, selects and key hints inside panels |
| `color.text.primary` / `secondary` | Main text / hints and inactive controls |
| `color.voice.*` | The user speaking: listening state, wave bars, focused node |
| `color.intelligence.*` | The app thinking and what it changed: interpreting and added states, new nodes |
| `color.error.*` | Errors in the status pill |

The app reads these values as CSS variables from [`src/ui/theme/Tokens.css`](../../src/ui/theme/Tokens.css), derived by hand from the token files: a token `color.surface.panel` becomes `--color-surface-panel`. Change the token files and that CSS file together.

## Typography

[Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) for every interface text and the wordmark; [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) only for key hints and the masked API key. Sizes stay between 12 and 15 px: the interface is small next to the map.

## Layout

- **Map**: fills the whole window, on a dot grid.
- **Header**: two floating panels at the top. Left: logo, app name, Load and Save. The Save button shows the save state in its label: **Save**, emphasized, while there are unsaved changes, and **✓ Saved**, quiet, when there are none. Right: speech language, API key, theme switch (once it exists), utterance log toggle.
- **Status pill**: floats at the bottom center.
- **Utterance log**: hidden by default. A header button opens it as a side panel over the map. It is a diagnostic tool, not part of the main experience.

## Status pill

The pill tells the user what the app is doing. It sits at the bottom center, 24 px above the edge.

| State | Indicator | Label | Detail | Key hint |
|---|---|---|---|---|
| `idle` | Grey dot | Ready | Hold | `Space` |
| `listening` | Animated wave bars, voice border and halo | Listening | — | `Esc` |
| `transcribing` | Pulsing voice dots | Transcribing | — | `Esc` |
| `interpreting` | Pulsing intelligence dots, intelligence border | Mapping | — | `Esc` |
| `added` | Intelligence check mark | Added | What changed, such as `+ Fado dinner under Food` | — |
| `error` | Error icon, error border and halo | — | The error message | Dismiss button |

Rules:
- **Standard width.** The pill is at least 320 px wide (`size.status-pill.min-width`), so every normal state fits and the pill does not move during a cycle. It only grows, up to 560 px, for content that does not fit: errors and long summaries.
- **Two lines at most.** Past the maximum width, text wraps to two lines in a smaller size and the pill grows taller. The full text stays in the utterance log.
- **Smooth changes.** Content fades in when the state changes; width changes are animated (`motion.duration.resize`).

## Logo

The symbol is the **Delta**: one line that starts as a wave (the voice) and opens into two branches (the map), like a river delta. Its gradient goes from violet to mint (`brand.gradient`).

| File | Use |
|---|---|
| [`speakmap-icon.svg`](logo/speakmap-icon.svg) | Symbol on a gradient tile. App icon, favicon, README. |
| [`speakmap-symbol.svg`](logo/speakmap-symbol.svg) | Symbol alone, as a gradient line. Inside the interface, next to the app name. |

Rules:

- The tile version works down to 16 px; use it wherever the logo stands alone, such as a browser tab.
- Next to the name, use the symbol alone, at about the height of the capital letters plus a third, followed by "Speakmap" in Plus Jakarta Sans semibold.
- On light backgrounds the mint end of the symbol alone has low contrast; prefer the tile version there when the logo must stand out.
- Do not recolor the symbol, reverse the gradient or use the brand gradient on interface elements.
