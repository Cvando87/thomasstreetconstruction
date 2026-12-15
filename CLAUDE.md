# Thomas Street Construction website

Custom builder site for Thomas Street Construction (West Michigan). Pages, styles, and pictures live in `site/` and are edited directly. A Cloudflare Worker (`wrangler.jsonc`, `src/`) serves those files and the quote API at `POST /api/quote`.

## Source of truth

`site/` is the source of truth. Edit HTML, CSS, JavaScript, and images there. Do not regenerate pages.

The Python generator is retired in `archive/`. Do not run `archive/build.py`, `python build.py`, or `python3 build.py`. Running it would overwrite hand-edited pages.

| Change | Edit |
|--------|------|
| Pages, copy, nav, layout | files under `site/` |
| Styles | `site/css/*.css` |
| Quote form in the browser | `site/js/quote.js` |
| Quote API | `src/quote.js`, `src/index.js`, then `node --test test/quote.test.mjs` |

Deploy publishes `site/` and the Worker as they are (`npx wrangler deploy`). There is no build step.

## Four primary services (marketing)

Home page and `/services/` list only: decks & front entries, new construction, interiors & remodeling, inspections. Edit those pages in `site/`. Millwork, tile/stone, and windows are child pages under interiors or new construction. Individual URLs remain for SEO.

## Local preview

```powershell
# Static files only (no quote API):
npx serve site --listen 5500

# Site + quote API (matches production):
npx wrangler dev
```

Open `http://localhost:5500/` or the URL Wrangler prints. Quote form needs Wrangler or production; it posts multipart with auto-resized photos.

## Git

- Remote: `https://github.com/Cvando87/thomasstreetconstruction.git`
- Default branch on GitHub: `main`

## Quote email

See `QUOTE-SETUP.md`. Requires `RESEND_API_KEY` on the Worker. Do not commit secrets.

## Conventions

- Match existing tone: finish carpenter, shop-built millwork, no hype.
- Yellow `.todo` tags, if any remain, are edited in the HTML under `site/`. Clear one only when Chris confirms.
- Stock photos are atmosphere only; real jobs live in `site/assets/projects/`.
