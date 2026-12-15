# Thomas Street Construction website: final design notes (Direction A, "Workshop Navy")

Chris picked Direction A on Nov 29, 2026. This is the design handoff for Beacon's Astro + Netlify build. Nothing is live.
- Copy lives in the HTML under `site/`, which is edited directly. The old generator in `archive/` is retired. Do not run it.
- Renders: `/workspace/brand/final/web/mockups/final-A/`.

## Look and feel
Calm, established, craftsman. The home hero is a full-bleed project photo under a navy gradient, with a white Cormorant headline and brass details. Sections alternate paper → white → navy, the corners are square like joinery, the rules are thin, and the logo's mitered frame shows up in the brass accents. There is no condensed athletic type and no clip art.

## Fonts (Google Fonts, SIL OFL)
| Role | Font | Weights | Notes |
|---|---|---|---|
| Display, headings, numbers, quotes, FAQ questions | Cormorant Garamond | 500, 600, italic 500 | `--f-display` |
| Body, nav, buttons, labels, eyebrows | Jost | 400, 500 | `--f-ui`; eyebrows are 12 px tracked caps (0.2em) |
In Astro, self-host with `@fontsource/cormorant-garamond` and `@fontsource/jost` (or use the static files in `/workspace/brand/final/fonts/`) so the site doesn't depend on Google at runtime.

## Colors
| Token | Hex | CMYK (approx.) | Use |
|---|---|---|---|
| `--c-navy` | #1B2A41 | C90 M78 Y48 K51 | Primary surfaces; headings on light |
| `--c-brass` | #AD8B55 | C31 M42 Y76 K6 | Primary button on navy, rules, frames. Decorative or large on light only |
| `--c-slate` | #6B7480 | C61 M49 Y39 K10 | Quiet text on white |
| `--c-black` | #1E1E1E | C70 M67 Y66 K76 | Body text |
| `--c-olive` | #55603A | C62 M44 Y84 K32 | Veteran-owned badge only (crew patch accent) |
| `--c-navy-deep` | #131E30 | web only | Footer, review band, overlays |
| `--c-brass-light` | #C7A977 | web only | Brass text on navy |
| `--c-brass-text` | #7D6134 | web only | Small brass text on light (eyebrows, numbers) |
| `--c-slate-text` | #5B636E | web only | Secondary text on paper and stone |
| `--c-paper` / `--c-stone` | #F6F3EE / #ECE7DF | web only | Backgrounds |
CMYK uses the same Ghostscript conversion as the brand guide and is approximate.

### Contrast (WCAG AA, checked)
| Text | Background | Ratio |
|---|---|---|
| on-dark #E9ECF0 | navy | 12.2 |
| on-dark-2 #B9C1CC | navy | 8.0 |
| on-dark-3 #9AA4B1 (small print) | navy-deep | 6.6 |
| brass-light #C7A977 | navy | 6.4 |
| navy-deep on brass (button) | brass | 5.3 |
| white on olive (badge) | olive | 6.7 |
| brass-text #7D6134 | white / paper / stone | 5.8 / 5.2 / 4.7 |
| slate-text #5B636E | paper / stone | 5.5 / 4.9 |
| navy | paper | 13.1 |
Brass #AD8B55 on light (2.9:1) is never used for text. Focus rings are navy on light and brass-light on navy (3:1 or more).

## Type scale and spacing (`tokens.css`)
- Fluid from 390 px to 1440 px:
  - Display (home hero) 36 → 64
  - H1 (service hero) 36 → 60
  - H2 30 → 46
  - H3 22 → 24
  - Quote and intro 24 → 36
  - Lead 17 → 19
  - Body 16, small 14, xs 13, eyebrow 12
- Spacing is on an 8 px rhythm (`--s-1` 4 … `--s-10` 128). Section padding is `--section-y` (64 → 112) and heading-to-content is `--head-gap` (32 → 48). The container is 1240 px with a 20–56 px gutter.
- Radii: square by default (`--r-0`), 2 px on buttons and inputs, a pill shape on filter chips.

## Components (each marked `<!-- component: Name -->` in the HTML, one Astro component each)
| Component | Notes |
|---|---|
| SiteHeader | Transparent over the hero, with the reverse horizontal logo. Desktop (1100 px and up): 5 links, a Services dropdown listing all 8 services, and a "Start Your Project" button. Mobile: a 48 px menu button opens a full-height navy panel |
| Hero / ServiceHero | Photo + navy gradient. The home hero has a credentials strip (Veteran-owned badge, 20 years, own shop, Pella & Andersen) |
| Intro | Beacon's intro paragraph in Cormorant beside the 3 credential lines |
| ServicesGrid | All 8 services as equal tiles: short title (`tile_title`), an 80–90 character blurb, "Learn more". Grid is 1 column on mobile, 2 from 700 px, 4 from 1000 px. Home Inspections uses the monogram, not a photo |
| Gallery + Lightbox | See below |
| About | Photo of Chris, crew-patch placeholder circle, Beacon's About copy, Veteran-owned and Since 2010 (both tagged "Confirm") |
| Process | 4 numbered steps |
| Review | Placeholder until Chris pastes the review |
| ServiceArea | "Grand Rapids and West Michigan, with an office in Wayland, plus Florida." |
| StartYourProject | Beacon's form, ready for Netlify Forms |
| Included, Materials, FAQ, CtaBand | Service-page sections. FAQ uses native `<details>` |
| SiteFooter | Stacked reverse logo, all 8 services, company links, contact, Privacy |
| MobileCallBar | Fixed Call / Start Your Project bar under 900 px, hidden while the menu is open |
| Buttons | `.btn-brass` (primary on navy), `.btn-navy` (primary on light), `.btn-ghost-light` (secondary on navy). 52 px tall, 44 px in the header |
| `.vet` | Olive Veteran-owned badge |
| `.ph[data-label]` | Gray photo placeholder; swap for Astro `<Image>` |
| `.todo` | Yellow open-item tag in the HTML. Remove the tag in `site/` when Chris confirms. Do not regenerate pages |

## Interaction states
- **Hover:**
  - Buttons lighten and the arrow nudges right.
  - Service tiles lift 2 px, gain a shadow and a brass border, and the arrow slides.
  - Gallery photos zoom 3% and brighten.
  - Filter chips get a brass border; nav links get a brass underline.
  - Dropdown items get a paper background; footer and contact links turn brass or underline.
  - FAQ questions turn brass; inputs darken their border.
- **Focus:** a visible 2 px `:focus-visible` ring everywhere, navy on light and brass-light on navy. The header, footer, lightbox and call bar use the dark ring. There is also a skip link.
- **Motion:** `--dur` is 0.2 s and drops to 0 under `prefers-reduced-motion`.

## Touch targets
Every interactive element is at least 44 × 44 px at 390 px wide, checked with an automated audit:
- Filter chips, footer, breadcrumb and contact links, dropdown and mobile-menu items, FAQ questions and file inputs are all 44 px or more.
- Buttons are 52 px, the menu and lightbox buttons 48 px, and the call bar 56 px.

## Gallery behavior (`site/js/gallery.js`, no dependencies)
- The filters are `All work` plus every service category, 8 in all: Decks & Entries, Interiors, Millwork, Tile & Stone, Windows & Doors, Framing, New Construction, Inspections. Chips use `aria-pressed`. They scroll sideways on mobile and fit one row at 1440.
- Choosing a filter hides the figures that don't match. The count line, an `aria-live` region, reads e.g. "Showing 2 of 16 projects · Framing".
- The grid is 2 columns on mobile and 4 on desktop, with `grid-auto-flow: dense`. `.w2` and `.h2` make a tile span two columns or two rows; the lead project gets both.
- Clicking a tile or pressing Enter opens the lightbox:
  - A large photo, the service label and caption, a 01 / 02 counter, and prev/next and close buttons (48 px).
  - A thumbnail strip on desktop.
  - Esc closes it and the arrow keys step through photos. Navigation stays inside the active filter.
- URL states for QA: `?filter=millwork`, `?lightbox=0`, `?menu=open`, `?dropdown=open`.
- For Astro, build the gallery from a content collection (`category`, `caption`, `image`, optional `span`) and load `gallery.js` as a client script.

## Form (Beacon's Start Your Project spec)
| Field | Required | Details |
|---|---|---|
| Name, Phone, Email, Town | Yes | |
| Project type | Yes | Decks & entries, Custom framing, New construction, Interiors & remodels, Millwork & cabinetry, Tile, stone & marble, Windows & doors, Home inspection, More than one, Not sure |
| Budget range | No | The homeowner’s own range: Under $15k, $15k–$25k, $25k–$45k, $45k and up, Not sure yet. No project-minimum note. |
| Timeline | Yes | |
| Message | Yes | |
| Photos | No | 3 file fields, 8 MB total |
| Link to photos | No | |
- Netlify setup already on the form: `data-netlify`, a honeypot (`bot-field`), a hidden `form-name` and multipart encoding.
- The button reads "Send Your Project" and the form posts to `/start-your-project/thank-you`.
