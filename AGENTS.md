# Slide Craft

An ai-space spec-2 app for generating, editing, presenting, and exporting Gamma-style card presentations. This directory is its source; what runs is the installed package made by `space app build slide-craft`.

## Repository Map

- `space.yaml` - spec-2 app manifest (`i18n.zh`, `model` tags `outline`/`generate`/`rewrite`/`slide-art`, `widgets`, `backup`, `offline`, `launch`). Never bump `version` by hand: `space app build` bumps the patch version.
- `server.ts` - loopback Bun HTTP server (`127.0.0.1`, `PORT`, `idleTimeout: 255`, `development: false`, `/healthz`, Bun HTML import for `/`).
- `model.ts` - Space model service helpers: `ask(prompt, { tag })` (`POST /api/model/run`) and `generateImage(prompt, { tag })` (`POST /api/model/image`).
- `src/types.ts` - slide layouts (`hero`, `bullets`, `two-column`, `stat-grid`, `timeline`, `comparison`, `chart-bars`, `quote`, `closing`), 5 curated editorial slide themes (`editorial`, `swiss`, `midnight`, `forest`, `sand`), and normalization helpers.
- `src/db.ts` - SQLite storage (`bun:sqlite`) in `SPACE_APP_DATA_DIR/slide-craft.db` and generated slide visuals in `SPACE_APP_DATA_DIR/media/` (fallback `./.data`), plus first-boot demo deck seeding.
- `src/ai.ts` - outline generation, full deck generation, single-slide AI refinement, slide image prompting, and resilient JSON parsing.
- `src/pptx.ts` - zero-dependency pure-TypeScript OOXML `.pptx` exporter (CRC-32 + deflate/store ZIP writer, themed DrawingML slide layouts, speaker notes, and embedded PNG visuals).
- `src/html-export.ts` - standalone offline-playable `.html` deck exporter with inline base64 images and keyboard presentation mode.
- `src/api.ts` - HTTP API router (`/healthz`, `/api/widget`, `/api/decks*`, `/api/ai/*`, `/api/media/*`, `/api/decks/:id/export.pptx`, `/api/decks/:id/export.html`).
- `public/` - Keynote / Architectural Gallery Studio UI (`index.html`, `style.css`, `app.ts`, `slide-renderer.ts`): full-bleed 3-zone desktop workspace collapsing cleanly at 375 px, live 16:9 scaled stage, visual wireframe layout tiles, AI generator modal with `.txt`/`.md`/`.csv` attachment chips, and full-screen presentation mode.
- `test/slide-craft.test.ts` - `bun:test` suite covering SQLite CRUD, media safety, AI JSON parsing/workflows, OOXML `.pptx` ZIP/XML integrity, standalone HTML export, and HTTP routes.

## Rules & Checks

- **Zero external dependencies.** Bun built-ins only (`Bun.serve`, `bun:sqlite`, `Bun.file`, `fetch`, `node:fs`, `node:path`, `node:zlib`). No `node_modules`.
- **Portable paths.** Use `import.meta.dir`, never `new URL(..., import.meta.url).pathname`.
- **Data location.** Keep all persistent state under `SPACE_APP_DATA_DIR` (fallback `./.data`).
- **Usage & Fix this.** Keep `/_space/usage.js` and `/_space/feedback.js` in `public/index.html`.
- **Models.** Always route model calls through `model.ts` with a `tag`; never hardcode a model name.
- **Full-bleed, i18n, and theme.** Keep full-bleed edge-to-edge layout, complete `zh`/`en` dictionaries with `中 / EN` toggle, `system → light → dark` chrome theme toggle + `<head>` pre-paint script, and responsive layout at 375 px and 1440 px.
- **System bar.** Inside ai-space the page's header folds away and the panel's one bar stands over it.
  Every control in the header the person needs carries `data-space-item` (`="main"` for the main
  action, `="back"` for the way out of what is open), or it cannot be reached there; the logo, the name,
  中 / EN and the theme button do not. Keep the `bar.js` line in `<head>` and the `space-bar` listener in
  `app.ts` (docs/app-spec.md#the-system-bar in ai-space). The deck title and the slide
  themes are not in that bar: `app.ts` puts them beside the deck switcher there.
- **Validation.** Run `bun test` before building or committing.
