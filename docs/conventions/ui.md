# UI

- UI code lives in `src/ui`: `app/` composes the screen, `features/` holds one folder per screen feature (`features/api-key/`).
- Shared UI code goes to `src/ui/components/`, `src/ui/hooks/`, `src/ui/browser-apis/` (adapters for browser APIs, such as saving a file) or `src/ui/messages/` (the text shown for codes from the layers below the UI), created only when something is shared.
- Global styles live in `src/ui/theme/`: the CSS variables derived from the design tokens, the font declarations and the page basics. Feature styles use only those variables.
- Static files, such as fonts and images, live in `src/ui/assets/`.
- A feature never imports another feature; `app/` composes them.
- Imports flow one way: shared → features → app.
- A feature folder keeps together its components, hooks, plain logic, styles and tests.
- One exported component per file; a small private subcomponent may stay in the same file until it grows.
- A component gets its own file when it is a distinct block on screen, has its own state, or has more than one parent.
- `app/` only lays out and composes features: no loose text or logic of its own.
- Import files directly; no barrel `index.ts` files.
