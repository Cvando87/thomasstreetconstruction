# Thomas Street Construction website: design source (final = Direction A)

```
website/
  site/                  <- FINAL static mockup (open site/index.html in a browser)
    index.html             homepage
    services/*/index.html  all 8 service pages
    craftsmanship/, portfolio/, for-designers/, about/,
    start-your-project/, privacy/, 404.html
    assets/projects/       web-sized, EXIF-stripped project photos from the Photo Inbox
    assets/stock/          temporary Pexels stand-in photos (see SOURCES.md); HTML comments mark them, with no visible stock labels
    content.json           all copy as JSON, for Astro content/data files
    css/tokens.css         design tokens (CSS variables)
    css/base.css           base + shared components (buttons, gallery, lightbox, form, FAQ, nav mechanics)
    css/site.css           page layout, one block per component in page order
    js/gallery.js          gallery filter + lightbox (no dependencies)
    js/nav.js              mobile menu + Services dropdown
    assets/                logos, monogram, favicons (from /workspace/brand/final/logo/)
  content.py             THE single source of copy (Beacon v2 + open-item tags)
  build.py               content.py -> site/*.html + site/content.json
  render.py              PNGs -> /workspace/brand/final/web/mockups/final-A/
  make_overview.py       overview PNG for chat
  DESIGN-NOTES.md        fonts, colors (hex + CMYK), contrast, scale, components, states, gallery, form
  archive/round-1/       first-round A and B mockups as shown to Chris (B kept for reference)
```

## Rebuild
```bash
cd /workspace/brand/website
python3 build.py                 # regenerate HTML + content.json after editing content.py
python3 render.py && python3 make_overview.py   # needs: pip install --user playwright; Chrome at /usr/bin/google-chrome
```

## Porting to Astro (Netlify)
1. Put `tokens.css`, `base.css` and `site.css` in `src/styles/` and import them in `src/layouts/Base.astro`. Self-host the fonts with @fontsource.
2. Make one component per `<!-- component: Name -->` block: SiteHeader, Hero, Intro, ServicesGrid, Gallery, Lightbox, About, Process, Review, ServiceArea, StartYourProject, ServiceHero, Included, Materials, FAQ, CtaBand, SiteFooter, MobileCallBar. Class names are plain BEM-ish words with no framework, so the markup moves over as is.
3. Feed copy from `content.json` (or turn it into `src/data/*.ts`). `SERVICES[].path` gives the final routes (`/services/decks-and-entries` and so on). One `[slug].astro` service template can render all 8 services. In this static preview the same routes are built as folders with index.html so every nav and footer link resolves.
4. Swap every `.ph` placeholder for `<Image>` from `astro:assets` once photos are in the Photo Inbox, and keep the `data-label` text as alt-text guidance.
5. Delete every `.todo` tag before launch by clearing its entry in `content.py` `OPEN`.
6. The form is ready for Netlify Forms. Create the `/start-your-project/thank-you` page.
7. In the mockup, links between the two built pages are local `.html` files; all other links already use Beacon's final paths.
