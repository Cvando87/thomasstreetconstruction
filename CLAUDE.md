# Thomas Street Construction website

Custom builder site for Thomas Street Construction (West Michigan). Static HTML under `site/`, generated from Python copy in this repo. Deployed via Cloudflare Workers (`wrangler.jsonc`) with quote API at `POST /api/quote`.

## Source of truth

| Change | Edit | Then run |
|--------|------|----------|
| Copy, services, nav groups | `content.py` | `python build.py` |
| Page layout / HTML structure | `build.py` | `python build.py` |
| Quote API | `src/quote.js`, `src/index.js` | `node --test test/quote.test.mjs` |
| Quote form in browser | `site/js/quote.js` | (no build step) |
| Styles | `site/css/*.css` or regenerate if tied to build | refresh browser |

After editing `content.py` or `build.py`, always run `python build.py` before committing. Do not hand-edit generated files under `site/` except `site/js/quote.js` and CSS when intentionally bypassing the generator.

## Four primary services (marketing)

Home page and `/services/` list only: decks & front entries, new construction, interiors & remodeling, inspections. See `SERVICES_PRIMARY` and `SERVICE_NAV` in `content.py`. Millwork, tile/stone, and windows are child pages under interiors or new construction. Individual URLs remain for SEO.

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
- Active dev branch may be `hero-real-photos` with unmerged work (quotes, services grouping, stock photos).

## Quote email

See `QUOTE-SETUP.md`. Requires `RESEND_API_KEY` on the Worker. Do not commit secrets.

## Conventions

- Match existing tone: finish carpenter, shop-built millwork, no hype.
- Yellow `.todo` tags in HTML come from `OPEN` in `content.py`; clear only when Chris confirms.
- Stock photos are atmosphere only; real jobs live in `site/assets/projects/`.