# Thomas Street Construction

Public site for Thomas Street Construction. `site/` is edited directly. It is the source of truth for pages, styles, and pictures. The Cloudflare Worker in `src/` serves those files and handles quote requests at `POST /api/quote`.

Do not regenerate `site/`. The old generator is retired in `archive/`. See `archive/README.md`. Do not run it.

## Layout

- `site/` — pages, CSS, JavaScript, and images. Edit these files in place.
- `src/` — Worker (`src/index.js`, `src/quote.js`).
- `wrangler.jsonc` — publishes `./site` as assets and the Worker as they are. No build command.
- `archive/` — retired generator. Do not run.

## Preview and tests

```bash
npx wrangler dev
node --test test/quote.test.mjs
```

## Deploy

`npx wrangler deploy` publishes `site/` and the Worker as they are. There is no generate step. Keep the existing Worker secrets (`RESEND_API_KEY`). Quote email setup is in `QUOTE-SETUP.md`.
