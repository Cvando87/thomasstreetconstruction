#!/usr/bin/env python3
"""Thomas Street Construction site generator.
Copy lives in content.py. Output is pretty-URL folders under site/.
"""
import json
from html import escape
from pathlib import Path
import content as C

ROOT = Path(__file__).parent
SITE = ROOT / "site"
B = C.BUSINESS
# Public site. The Worker still answers on workers.dev; canonical URLs use this host.
SITE_ORIGIN = "https://ts-contracting.com"

def href(path):
    if not path or path.startswith(("http://", "https://", "mailto:", "tel:", "#")):
        return path
    if path == "/":
        return "/"
    last = path.rstrip("/").rpartition("/")[2]
    if "." in last:
        return path
    return path.rstrip("/") + "/"

def e(t):
    return escape(t, quote=False)

I = {
 "phone": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg>',
 "arrow": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
 "menu": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 8h18M3 16h18"/></svg>',
 "prev": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
 "next": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
 "close": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>',
 "caret": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
}

def tag(key, sm=False):
    t = C.OPEN.get(key, "")
    return f' <span class="todo{" todo-sm" if sm else ""}" data-open="{key}">{e(t)}</span>' if t else ""

def photo_spec(spec):
    """(filename, alt) is stock; (filename, alt, "project") is a real job photo."""
    fn, alt = spec[0], spec[1]
    kind = spec[2] if len(spec) > 2 else "stock"
    return fn, alt, kind

def photo_img(filename, alt, kind="stock", cls=""):
    cl = f' class="{cls}"' if cls else ""
    folders = {"project": "projects", "planning": "planning", "stock": "stock"}
    folder = folders.get(kind, "stock")
    note = ""
    if kind == "stock":
        note = "<!-- STOCK PHOTO: atmospheric image, not a Thomas Street project. Source logged in assets/stock/SOURCES.md -->"
    elif kind == "planning":
        note = "<!-- PLANNING STUDY: drawing, model, or render. Not a photograph of a finished Thomas Street project. -->"
    return f'{note}<img src="/assets/{folder}/{filename}" alt="{escape(alt)}"{cl}>'

def head(key, noindex=False, path=None):
    title, desc = key if isinstance(key, (tuple, list)) else C.META[key]
    robots_meta = '<meta name="robots" content="noindex, nofollow">\n' if noindex else ""
    canon = f'<link rel="canonical" href="{public_url(path)}">\n' if path and not noindex else ""
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{escape(desc)}">
{robots_meta}{canon}
<link rel="icon" href="/assets/favicon.ico" sizes="any">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Jost:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/tokens.css">
<link rel="stylesheet" href="/css/base.css">
<link rel="stylesheet" href="/css/site.css">
</head>
"""

def service_lookup():
    return {s[0]: s for s in C.SERVICES}

def service_nav_items(sub_class="dropdown-sub"):
    by = service_lookup()
    parts = []
    for slug, children in C.SERVICE_NAV:
        s = by[slug]
        parts.append(f'<li><a href="{href(s[4])}">{e(s[1])}</a></li>')
        for child in children:
            c = by[child]
            parts.append(f'<li class="{sub_class}"><a href="{href(c[4])}">{e(c[1])}</a></li>')
    return "".join(parts)

def header(current_path="/", over_hero=False):
    dd = service_nav_items()
    items = ""
    for label, path in C.NAV:
        on = (current_path == path) or (label == "Services" and current_path.startswith("/services")) or (label == "Projects" and current_path.startswith("/projects"))
        cur = ' aria-current="page"' if on else ""
        if label == "Services":
            items += f'<li class="has-dd"><a href="{href(path)}"{cur} aria-haspopup="true">{e(label)} {I["caret"]}</a><ul class="dropdown">{dd}</ul></li>'
        else:
            items += f'<li><a href="{href(path)}"{cur}>{e(label)}</a></li>'
    mob = service_nav_items("mm-sub-item")
    mm = ""
    for label, path in C.NAV:
        if label == "Services":
            mm += f'<li><span class="mm-label">Services</span><ul class="mm-sub">{mob}</ul></li>'
        elif label == "Designers & Architects":
            mm += f'<li><a href="{href(path)}">For Designers &amp; Architects</a></li>'
        else:
            mm += f'<li><a href="{href(path)}">{e(label)}</a></li>'
    state = " over-hero" if over_hero else " is-solid"
    return f"""<!-- component: SiteHeader -->
<a class="skip" href="#main">Skip to content</a>
<header class="site-header{state}"><div class="container hdr">
<a class="brand" href="/" aria-label="Thomas Street Construction home">
<img class="logo-mono logo-light" src="/assets/tsc-monogram-white.svg" alt="" width="44" height="44">
<img class="logo-mono logo-dark" src="/assets/tsc-monogram-fullcolor.svg" alt="" width="44" height="44">
<img class="logo-full logo-light" src="/assets/tsc-logo-horizontal-reverse.svg" alt="Thomas Street Construction" width="250" height="63">
<img class="logo-full logo-dark" src="/assets/tsc-logo-horizontal-fullcolor.svg" alt="" width="250" height="63">
</a>
<div class="hdr-end">
<a class="call" href="tel:{B["tel"]}" aria-label="Call Thomas Street Construction at {B["phone_display"]}">{I["phone"]}<span>{B["phone_display"]}</span></a>
<button class="menu-btn" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-menu">{I["menu"]}</button>
</div>
<nav class="main-nav" aria-label="Primary"><ul>{items}</ul></nav>
</div>
<div class="mobile-menu" id="mobile-menu"><div class="container">
<ul class="mm-main">{mm}</ul>
<a class="btn btn-brass btn-block" href="{href("/start-your-project")}">{C.CTA_PRIMARY}</a>
<p class="mm-meta"><a href="tel:{B["tel"]}">{B["phone_display"]}</a>{tag("phone", True)}<br>{e(B["area_short"])}</p>
</div></div>
</header>"""

def gallery(filters, items):
    fb = ""
    if filters:
        fb = '<div class="filters" role="toolbar" aria-label="Filter projects by service">'
        fb += '<button class="filter" type="button" data-filter="all" aria-pressed="true">All work</button>'
        fb += "".join(f'<button class="filter" type="button" data-filter="{c}" aria-pressed="false">{e(n)}</button>' for c, n in filters)
        fb += "</div>"
    figs = []
    for row in items:
        c, title, cls, img = row[0], row[1], row[2], row[3]
        kind = row[4] if len(row) > 4 else "stock"
        media = f'<div class="photo">{photo_img(img, title, kind)}</div>'
        cap = f'<figcaption>{e(title)}</figcaption>' if title else ""
        figs.append(f'<figure class="{cls}" data-cat="{c}" data-title="{escape(title)}">{media}{cap}</figure>')
    return f"""<!-- component: Gallery -->
{fb}
<div class="gallery work-gallery">{''.join(figs)}</div><p class="gallery-count" aria-live="polite"></p>"""

def shop_photos(items):
    figs = []
    for row in items:
        fn, alt = row[0], row[1]
        kind = row[2] if len(row) > 2 else "stock"
        figs.append(
            f'<figure class="photo" data-cat="shop" data-title="{escape(alt)}">{photo_img(fn, alt, kind)}'
            f'<figcaption>{e(alt)}</figcaption></figure>'
        )
    return f'<div class="shop-photos gallery">{"".join(figs)}</div>'

LIGHTBOX = f"""<!-- component: Lightbox -->
<div class="lightbox" role="dialog" aria-modal="true" aria-label="Project photo viewer">
<button class="lb-btn lb-close" type="button" aria-label="Close">{I["close"]}</button>
<div class="lb-stage"></div>
<div class="lb-bar"><div class="lb-cap"></div><div class="lb-nav"><span class="lb-count"></span><button class="lb-btn lb-prev" type="button" aria-label="Previous photo">{I["prev"]}</button><button class="lb-btn lb-next" type="button" aria-label="Next photo">{I["next"]}</button></div></div>
<div class="lb-thumbs" aria-hidden="true"></div>
</div>"""

def field_select(id_, label, opts, note="", required=True):
    o = '<option value="">Choose one</option>' + "".join(f"<option>{e(x)}</option>" for x in opts)
    n = f'<small id="{id_}-note">{e(note)}</small>' if note else ""
    described = f' aria-describedby="{id_}-note"' if note else ""
    mark = ' <i aria-hidden="true">*</i>' if required else ' <span class="opt">optional</span>'
    req = " required" if required else ""
    return f'<div class="field"><label for="{id_}">{label}{mark}</label><select id="{id_}" name="{id_}"{req}{described}>{o}</select>{n}</div>'

def field_input(id_, label, typ="text", req=True, ph="", ac=""):
    star = ' <i aria-hidden="true">*</i>' if req else ' <span class="opt">optional</span>'
    extra = ""
    if ph:
        extra += f' placeholder="{e(ph)}"'
    if ac:
        extra += f' autocomplete="{ac}"'
    return f'<div class="field"><label for="{id_}">{label}{star}</label><input id="{id_}" name="{id_}" type="{typ}"{" required" if req else ""}{extra}></div>'

def form():
    F = C.FORM
    return f"""<!-- component: StartYourProjectForm -->
<form class="project-form" name="{F["name"]}" method="POST" action="/api/quote">
<p class="hp" aria-hidden="true"><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
<div class="form-row">{field_input("name","Name",ac="name")}{field_input("phone","Phone","tel",ac="tel")}</div>
<div class="form-row">{field_input("email","Email","email",ac="email")}{field_input("town","Town",ph=F["town_placeholder"],ac="address-level2")}</div>
{field_select("project-type","Project type",F["project_types"])}
<div class="form-row">{field_select("budget","Budget range",F["budgets"], required=False)}{field_select("timeline","Timeline",F["timelines"])}</div>
<div class="field"><label for="message">Message <i aria-hidden="true">*</i></label><textarea id="message" name="message" required placeholder="What you want built, and any constraints"></textarea></div>
<div class="field"><label for="photos">Project photos <span class="opt">optional</span></label><input id="photos" name="photos" type="file" accept="image/jpeg,image/png,image/gif,image/webp,image/heic,image/heif,.heic,.heif" multiple aria-describedby="photos-note"><small id="photos-note">Up to 8 photos. You can pick large phone pictures (25&nbsp;MB each). The form automatically resizes and compresses them before sending—about 5&nbsp;MB each after compression, 20&nbsp;MB total. JPG, PNG, or HEIC.</small></div>
{field_input("photo-link","Link to more photos","text",req=False,ph="https://drive.google.com/... or Dropbox link")}
<button class="btn btn-navy" type="submit">{F["button"]} {I["arrow"]}</button>
<p class="form-status" role="status" aria-live="polite"></p>
<p class="form-note">Upload photos here or paste a share link for bigger albums. We email everything to {B["email"]} and send you a confirmation.</p>
</form>
<script src="/js/quote.js"></script>"""

def footer():
    by = service_lookup()
    svc = "".join(f'<li><a href="{href(by[s][4])}">{e(by[s][1])}</a></li>' for s in C.SERVICES_PRIMARY)
    return f"""<!-- component: SiteFooter -->
<footer class="site-footer on-dark"><div class="container">
<div class="ft-grid">
<div class="ft-brand">
<img src="/assets/tsc-logo-horizontal-reverse.svg" alt="Thomas Street Construction" width="220" height="56">
<p class="ft-mark">Veteran-owned  ·  Since 2010</p>
</div>
<div><p class="ft-h">Services</p><ul>{svc}</ul></div>
<div><p class="ft-h">Company</p><ul><li><a href="{href("/craftsmanship")}">The Shop</a></li><li><a href="{href("/projects")}">Projects</a></li><li><a href="{href("/for-designers")}">For Designers &amp; Architects</a></li><li><a href="{href("/about")}">About Us</a></li><li><a href="{href("/start-your-project")}">{C.CTA_PRIMARY}</a></li></ul></div>
<div><p class="ft-h">Contact</p><ul><li><a href="mailto:{B["email"]}">{B["email"]}</a></li><li><a href="tel:{B["tel"]}">{B["phone_display"]}</a>{tag("phone", True)}</li><li class="ft-area">{e(B["area_short"])}<br>Office in {B["office"]}</li></ul></div>
</div>
<div class="ft-bottom"><span>&copy; 2026 {B["name"]}</span><span>Pella &amp; Andersen certified &middot; <a href="{href("/privacy")}">Privacy</a></span></div>
</div></footer>"""

def tail():
    return f'{LIGHTBOX}\n<script src="/js/gallery.js"></script>\n<script src="/js/nav.js"></script>\n</body></html>'

def crumbs(*parts):
    bits = ['<a href="/">Home</a>']
    for label, path, current in parts:
        bits.append('<span aria-hidden="true">/</span>')
        if current:
            bits.append(f'<span aria-current="page">{label}</span>')
        else:
            bits.append(f'<a href="{href(path)}">{label}</a>')
    return f'<nav class="crumbs" aria-label="Breadcrumb">{"".join(bits)}</nav>'

def service_rows():
    by = service_lookup()
    rows = []
    for i, slug in enumerate(C.SERVICES_PRIMARY, 1):
        k, n, short, blurb, p, _ = by[slug]
        rows.append(
            f'<a class="svc-row" href="{href(p)}">'
            f'<span class="svc-num">{i:02d}</span>'
            f'<span class="svc-name">{e(short)}</span>'
            f'<span class="svc-blurb">{e(blurb)}</span>'
            f'<span class="svc-go" aria-hidden="true">{I["arrow"]}</span>'
            f'</a>'
        )
    return '<nav class="svc-list" aria-label="Services">' + "".join(rows) + "</nav>"

def related_services(D):
    items = D.get("related") or []
    if not items:
        return ""
    h2 = D.get("related_h2") or "Related work"
    links = "".join(
        f'<li><a href="{href(p)}">{e(label)} {I["arrow"]}</a></li>' for label, p in items
    )
    return f"""<!-- component: RelatedServices -->
<section class="section related-svc reveal"><div class="container narrow-mid">
<p class="eyebrow">{e(h2)}</p>
<ul class="related-svc-list">{links}</ul>
</div></section>"""

def cta_band(h2, mark=True):
    mark_html = f'<p class="signoff-mark">{e(C.HOME["signoff_mark"])}</p>' if mark else '<p class="eyebrow">Start a project</p>'
    return f"""<!-- component: CtaBand -->
<section id="contact" class="section signoff reveal"><div class="container narrow-mid">
{mark_html}
<h2>{e(h2)}</h2>
<p class="sec-lead">{e(C.HOME["closing"])}</p>
<p class="btn-row"><a class="btn btn-navy" href="{href("/start-your-project")}">{C.CTA_PRIMARY} {I["arrow"]}</a></p>
<p class="signoff-area">{e(B["area_long"])}</p>
</div></section>"""

def wrap(meta_key, current_path, main, body_class="", over_hero=False, noindex=False):
    classes = " ".join(x for x in (body_class, "has-hero" if over_hero else "page-plain") if x)
    bc = f' class="{classes}"' if classes else ""
    return head(meta_key, noindex=noindex, path=current_path) + f"<body{bc}>\n{header(current_path, over_hero=over_hero)}\n<main id=\"main\">\n{main}\n</main>\n{footer()}\n{tail()}"

def photo_hero(spec, inner, variant=""):
    cls = "hero has-photo" + (f" {variant}" if variant else "")
    fn, alt, kind = photo_spec(spec)
    return f"""<section class="{cls}">
<div class="hero-photo">{photo_img(fn, alt, kind)}</div>
<div class="hero-shade"></div>
<div class="container hero-inner on-dark">
{inner}
</div>
</section>"""

def type_hero(inner):
    return f"""<section class="page-hero">
<div class="container hero-inner">
{inner}
</div>
</section>"""

def atmosphere_band():
    H = C.HOME
    figs = []
    for row in H["atmosphere"]:
        fn, alt, cls, href_s, label = row[:5]
        kind = row[5] if len(row) > 5 else "stock"
        figs.append(
            f'<figure class="{cls}">'
            f'<a href="{href(href_s)}">'
            f'<div class="photo">{photo_img(fn, alt, kind)}</div>'
            f'<figcaption>{e(label)}</figcaption>'
            f'</a>'
            f'</figure>'
        )
    return f"""<!-- component: Atmosphere -->
<section id="look" class="section featured-sec reveal">
<div class="container">
<div class="editorial">{''.join(figs)}</div>
</div>
</section>"""

def projects_teaser():
    H = C.HOME
    pr = C.PROJECTS[0]
    fn, alt = next((ph for ph in pr["photos"] if ph[0] == pr["hero"]), pr["photos"][0])
    href_p = href(f"/projects/{pr['slug']}")
    return f"""<!-- component: ProjectsTeaser -->
<section id="projects-teaser" class="section projects-teaser reveal">
<div class="container projects-teaser-grid">
<a class="photo" href="{href_p}">{photo_img(fn, alt, "project")}</a>
<div class="projects-teaser-copy">
<p class="eyebrow">{e(H["projects_teaser_eyebrow"])}</p>
<h2>{e(pr["title"])}, {e(pr["date_label"])}</h2>
<span class="brass-rule" aria-hidden="true"></span>
<p>{e(pr["summary"])}</p>
<p class="band-link"><a href="{href("/projects")}">{e(H["projects_teaser_cta"])} {I["arrow"]}</a></p>
</div>
</div>
</section>"""

def trust_strip():
    return """<!-- component: TrustStrip -->
<div class="trust">
<ul>
<li>
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5.5c0 4.4-3 7.8-7 9.5-4-1.7-7-5.1-7-9.5V6l7-3z"/><path d="M8.8 12l2.3 2.3 4.2-4.6"/></svg>
<span>Fully insured and owner-led</span>
</li>
<li>
<!-- Quote line stays "Free written quotes" until Chris publishes a client review. -->
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4.5" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5"/><path d="M8.8 13l2.2 2.2 4.2-4.4"/></svg>
<span>Free written quotes</span>
</li>
<li>
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="5.5"/><path d="M8.7 13.6L7.5 21.5l4.5-2.6 4.5 2.6-1.2-7.9"/></svg>
<span>20+ years experience</span>
</li>
</ul>
</div>"""

def home():
    H = C.HOME
    s0 = H["shop_photos"][0]
    shop_img = photo_img(s0[0], s0[1], s0[2] if len(s0) > 2 else "stock")
    # Desktop source is an editorial concept. The phone source is a real deck photograph.
    hero_photo = """<picture>
<source media="(max-width: 719px)" srcset="/assets/projects/02_066_decks-hero-alt.jpg">
<!-- Desktop hero is an AI-generated editorial concept, logged in assets/stock/SOURCES.md. It is not a Thomas Street project. The phone image is a Thomas Street deck photograph. -->
<img src="/assets/stock/hero-concept-deck-porch.jpg" alt="A sunlit composite deck">
</picture>"""
    return head("home", path="/") + f"""<body class="has-hero">
{header("/", over_hero=True)}
<main id="main">
<!-- component: Hero -->
<section class="hero has-photo hero-home">
<div class="hero-photo">{hero_photo}</div>
<div class="hero-shade" aria-hidden="true"></div>
<div class="container hero-inner on-dark">
<p class="hero-kicker">{e(H["hero_kicker"])}</p>
<h1>{e(H["h1"])}</h1>
<span class="hero-rule" aria-hidden="true"></span>
<p class="hero-sub">{e(H["hero_sub"])}</p>
<p class="hero-cta"><a class="btn btn-brass hero-quote" href="{href("/start-your-project")}">{e(H["hero_cta"])}</a></p>
</div>
{trust_strip()}
</section>

<!-- component: ServicesIndex -->
<section id="services" class="section services-index"><div class="container">
<div class="sec-head">
<p class="eyebrow">What we build</p>
<h2>{e(H["services_h2"])}</h2>
<p class="sec-lead">{e(H["services_lead"])}</p>
</div>
{service_rows()}
</div></section>

{atmosphere_band()}

<!-- component: TheShop -->
<section id="shop" class="shop-band on-dark reveal">
<div class="shop-visual"><div class="photo">{shop_img}</div></div>
<div class="shop-copy">
<p class="eyebrow">The Shop</p>
<h2>{e(H["shop_h2"])}</h2>
<span class="brass-rule" aria-hidden="true"></span>
<p>{e(H["shop_lead"])}</p>
<p class="btn-row"><a class="btn btn-ghost-light" href="{href("/craftsmanship")}">Visit The Shop {I["arrow"]}</a></p>
</div>
</section>

{projects_teaser()}

{cta_band(H["signoff_h2"])}
</main>
{footer()}
{tail()}"""

def plan_showcase():
    P = C.PLAN_SHOWCASE
    studies = []
    for fn, alt, cls, kind in P["studies"]:
        studies.append(
            f'<figure class="{cls}" data-cat="planning" data-title="{escape(alt)}">'
            f'<div class="photo">{photo_img(fn, alt, kind)}</div>'
            f'<figcaption>{e(alt)}</figcaption></figure>'
        )
    frames = []
    for fn, alt in P["framing"]:
        frames.append(
            f'<figure data-cat="framing" data-title="{escape(alt)}">'
            f'<div class="photo">{photo_img(fn, alt, "project")}</div>'
            f'<figcaption>{e(alt)}</figcaption></figure>'
        )
    return f"""<!-- component: PlanShowcase -->
<section class="section plan-showcase reveal"><div class="container">
<div class="sec-head">
<p class="eyebrow">{e(P["eyebrow"])}</p>
<h2>{e(P["h2"])}</h2>
<p class="sec-lead">{e(P["lead"])}</p>
</div>
<div class="gallery plan-board">{''.join(studies)}</div>
<h3 class="plan-sub">{e(P["framing_h3"])}</h3>
<p class="sec-lead plan-note">{e(P["framing_lead"])}</p>
<div class="gallery plan-photos">{''.join(frames)}</div>
</div></section>"""

def service_page(slug):
    D = C.SERVICE_PAGES[slug]
    svc = next(s for s in C.SERVICES if s[0] == slug)
    path = svc[4]
    inc = "".join(
        f'<li><h3>{e(t)}</h3><p>{e(p)}</p></li>' for t, p in D["included"]
    )
    mat_sec = ""
    if D.get("materials"):
        mats = ""
        for row in D["materials"]:
            t, p_, tags = row[0], row[1], row[2]
            mats += (f'<article class="mat">'
                     f'<h3>{e(t)}</h3><p>{e(p_)}</p>'
                     f'<ul>{"".join(f"<li>{e(x)}</li>" for x in tags)}</ul>'
                     f'</article>')
        mat_sec = f"""
<!-- component: Materials -->
<section class="section materials reveal"><div class="container">
<div class="sec-head"><p class="eyebrow">Materials</p><h2>Choosing materials.</h2>
<p class="sec-lead">{e(D["materials_lead"])}{tag("materials")}</p></div>
<div class="mat-grid">{mats}</div>
<p class="mat-more">{D["materials_more"]}</p>
</div></section>"""
    faq = ""
    for i, (q, a, k) in enumerate(D["faq"]):
        faq += f'<details{" open" if i == 0 else ""}><summary>{e(q)}</summary><p>{e(a)}{tag(k) if k else ""}</p></details>'
    plan = plan_showcase() if D.get("plan") else ""
    gal = ""
    if D.get("gallery"):
        note = f'<p class="sec-lead">{e(D["gallery_note"])}</p>' if D.get("gallery_note") else ""
        gal = f"""
<section id="projects" class="section gallery-sec"><div class="container">
<div class="sec-head"><p class="eyebrow">{e(D["gallery_eyebrow"])}</p><h2>{e(D["gallery_h2"])}</h2>{note}</div>
{gallery(D.get("gallery_filters") or [], D["gallery"])}
</div></section>"""
    crumb_parts = [("Services", "/services", False)]
    if D.get("parent"):
        _pslug, plabel, ppath = D["parent"]
        crumb_parts.append((plabel, ppath, False))
    crumb_parts.append((e(D["crumb"]), path, True))
    inner = f"""{crumbs(*crumb_parts)}
<h1>{e(D["h1"])}</h1>
<p class="lead">{e(D["lead"])}</p>
<p class="hero-cta"><a class="btn {"btn-ghost-light" if D.get("hero") else "btn-navy"}" href="{href("/start-your-project")}">{C.CTA_PRIMARY} {I["arrow"]}</a></p>"""
    if D.get("hero"):
        hero = photo_hero(D["hero"], inner, "hero-page")
        over = True
    else:
        hero = type_hero(inner)
        over = False
    main = f"""{hero}
<section class="section included reveal"><div class="container inc-split">
<div class="sec-head"><p class="eyebrow">The work</p><h2>{e(D["included_h2"])}</h2><p class="sec-lead">{e(D["intro"])}</p></div>
<ul class="inc-list">{inc}</ul>
</div></section>
{related_services(D)}
{plan}
{gal}
{mat_sec}
<section class="section faq-sec reveal"><div class="container faq-grid">
<div class="sec-head"><p class="eyebrow">Questions</p><h2>{e(D["faq_h2"])}</h2></div>
<div class="faq">{faq}</div>
</div></section>
{cta_band(D["cta_h2"], mark=False)}"""
    return wrap(D["meta"], path, main, "page-service", over_hero=over)

def page_services():
    P = C.PAGES["services"]
    inner = f"""{crumbs(("Services", "/services", True))}
<p class="eyebrow">{e(P["eyebrow"])}</p>
<h1>{e(P["h1"])}</h1>
<p class="lead">{e(P["lead"])}</p>"""
    main = f"""{type_hero(inner)}
<section class="section services-index reveal"><div class="container">
{service_rows()}
</div></section>
{cta_band("Planning a project?", mark=False)}"""
    return wrap("services", "/services", main, "page-services", over_hero=False)

def page_craftsmanship():
    P = C.PAGES["craftsmanship"]
    body = "".join(f"<p>{e(x)}</p>" for x in P["body"])
    inner = f"""{crumbs(("The Shop", "/craftsmanship", True))}
<p class="eyebrow">{e(P["eyebrow"])}</p>
<h1>{e(P["h1"])}</h1>"""
    main = f"""{photo_hero(P["hero"], inner, "hero-page")}
<section class="section shop-page reveal"><div class="container shop-page-grid">
<div class="prose">{body}</div>
</div></section>
<section class="section shop-stills reveal"><div class="container">
{shop_photos(P["shop_photos"])}
</div></section>
{cta_band("Planning custom millwork, or a project that needs this kind of care?", mark=False)}"""
    return wrap("craftsmanship", "/craftsmanship", main, "page-shop", over_hero=True)

def page_projects():
    P = C.PAGES["projects"]
    inner = f"""{crumbs(("Projects", "/projects", True))}
<p class="eyebrow">{e(P["eyebrow"])}</p>
<h1>{e(P["h1"])}</h1>
<p class="lead">{e(P["lead"])}</p>"""
    cards = []
    for pr in C.PROJECTS:
        fn, alt = next((ph for ph in pr["photos"] if ph[0] == pr["hero"]), pr["photos"][0])
        flag = '<p class="proj-flag">Work in progress</p>' if pr.get("process") else ""
        cards.append(
            f'<a class="proj-card" href="{href("/projects/" + pr["slug"])}">'
            f'<div class="photo">{photo_img(fn, alt, "project")}</div>'
            f'<div class="proj-card-copy">'
            f'<p class="eyebrow">{e(pr["date_label"])}</p>'
            f'<h2>{e(pr["title"])}</h2>'
            f'{flag}'
            f'<p>{e(pr["summary"])}</p>'
            f'</div></a>'
        )
    pending = f'<p class="pending">{e(P["pending"])}</p>' if P.get("pending") else ""
    main = f"""{type_hero(inner)}
<section class="section projects-index reveal"><div class="container">
<div class="proj-list">{''.join(cards)}</div>
{pending}
</div></section>
{cta_band("If you have a project in mind, tell us about it.")}"""
    return wrap("projects", "/projects", main, "page-projects", over_hero=False)

def page_project_detail(pr):
    path = f"/projects/{pr['slug']}"
    hero_fn, hero_alt = next((ph for ph in pr["photos"] if ph[0] == pr["hero"]), pr["photos"][0])
    inner = f"""{crumbs(("Projects", "/projects", False), (e(pr["title"]), path, True))}
<p class="eyebrow">{e(pr["date_label"])}</p>
<h1>{e(pr["title"])}</h1>"""
    if pr.get("process"):
        inner += '\n<p class="hero-sub">Work in progress</p>'
    figs = []
    for i, (fn, alt) in enumerate(pr["photos"]):
        cls = "g-hero" if i == 0 else ""
        figs.append(
            f'<figure class="{cls}" data-cat="project" data-title="{escape(alt)}">'
            f'<div class="photo">{photo_img(fn, alt, "project")}</div>'
            f'<figcaption>{e(alt)}</figcaption>'
            f'</figure>'
        )
    meta = (f'{pr["title"]}, {pr["date_label"]} | Thomas Street Construction', pr["summary"])
    main = f"""{photo_hero((hero_fn, hero_alt, "project"), inner, "hero-page")}
<section class="section project-detail reveal"><div class="container">
<p class="lead">{e(pr["summary"])}</p>
<div class="proj-gallery gallery">{''.join(figs)}</div>
<p class="band-link"><a href="{href("/projects")}">All projects {I["arrow"]}</a></p>
</div></section>
{cta_band("If you have a project in mind, tell us about it.")}"""
    return wrap(meta, path, main, "page-project", over_hero=True)

def page_designers():
    P = C.PAGES["designers"]
    body = "".join(f"<p>{e(x)}</p>" for x in P["body"])
    inner = f"""{crumbs(("For Designers &amp; Architects", "/for-designers", True))}
<p class="eyebrow">{e(P["eyebrow"])}</p>
<h1>{e(P["h1"])}</h1>
<p class="lead">{e(P["lead"])}</p>"""
    main = f"""{type_hero(inner)}
<section class="section reveal"><div class="container">
<div class="prose">{body}</div>
<p class="btn-row" style="margin-top:var(--s-7)"><a class="btn btn-navy" href="{href("/start-your-project")}">{C.CTA_DESIGNERS} {I["arrow"]}</a></p>
</div></section>
{plan_showcase()}"""
    return wrap("designers", "/for-designers", main, "page-designers", over_hero=False)

def page_about():
    P = C.PAGES["about"]
    H = C.HOME
    opening = "".join(f"<p>{e(x)}</p>" for x in P["story"][:2])
    rest = "".join(f"<p>{e(x)}</p>" for x in P["story"][2:])
    diffs = "".join(
        f'<li><h3>{e(title)}</h3><p>{e(body)}</p></li>' for title, body in P["different"]
    )
    photos = shop_photos(P["photos"]) if P.get("photos") else ""
    port = P["portrait"]
    portrait = (
        f'<figure class="about-portrait">'
        f'<img src="/assets/{port["file"]}" alt="{e(port["alt"])}">'
        f'<figcaption>{e(port["caption"])}</figcaption>'
        f'</figure>'
    )
    inner = f"""{crumbs(("About Us", "/about", True))}
<p class="eyebrow">{e(P["eyebrow"])}</p>
<h1>{e(P["h1"])}</h1>"""
    main = f"""{type_hero(inner)}
<section class="section about-story"><div class="container">
<div class="about-open">
{portrait}
<div class="prose">{opening}</div>
</div>
<div class="prose about-rest">{rest}</div>
</div></section>
<section class="section shop-stills about-photos"><div class="container">
{photos}
<p class="band-link"><a href="{href("/craftsmanship")}">Visit The Shop {I["arrow"]}</a></p>
</div></section>
<section class="section about-standard"><div class="container">
<p class="eyebrow">{e(P["standard_h2"])}</p>
<blockquote class="standard-line"><p>{e(P["standard_line"])}</p></blockquote>
</div></section>
<section class="section about-diff"><div class="container">
<div class="sec-head"><h2>{e(P["diff_h2"])}</h2></div>
<ul class="diff-list">{diffs}</ul>
</div></section>
{cta_band(H["signoff_h2"])}"""
    return wrap("about", "/about", main, "page-about", over_hero=False)

def page_project():
    P = C.PAGES["project"]
    H = C.HOME
    inner = f"""{crumbs(("Start a project", "/start-your-project", True))}
<p class="eyebrow">{e(P["eyebrow"])}</p>
<h1>{e(P["h1"])}</h1>
<p class="lead">{e(P["lead"])}</p>"""
    main = f"""{type_hero(inner)}
<section class="section reveal"><div class="container contact-grid">
<div class="contact-copy">
<ul class="contact-list">
<li><span>Email</span><a href="mailto:{B["email"]}">{B["email"]}</a></li>
<li><span>Phone</span><a href="tel:{B["tel"]}">{B["phone_display"]}</a>{tag("phone", True)}</li>
<li><span>Service area</span>{e(B["area_long"])}</li>
</ul>
</div>
<div class="form-card">{form()}</div>
</div></section>"""
    return wrap("project", "/start-your-project", main, "page-project", over_hero=False)

def page_thankyou():
    P = C.PAGES["thankyou"]
    inner = f"""{crumbs(("Start a project", "/start-your-project", False), ("Thank you", "/start-your-project/thank-you", True))}
<p class="eyebrow">{e(P["eyebrow"])}</p>
<h1>{e(P["h1"])}</h1>
<p class="lead">{e(P["lead"])}</p>
<p class="btn-row"><a class="btn btn-navy" href="/">Back to the home page</a></p>"""
    return wrap("thankyou", "/start-your-project/thank-you", type_hero(inner), "page-thanks", over_hero=False)

def page_privacy():
    P = C.PAGES["privacy"]
    body = "".join(f"<p>{e(x)}</p>" for x in P["body"])
    inner = f"""{crumbs(("Privacy", "/privacy", True))}
<p class="eyebrow">{e(P["eyebrow"])}</p>
<h1>{e(P["h1"])}</h1>"""
    main = f"""{type_hero(inner)}
<section class="section reveal"><div class="container"><div class="prose">{body}</div></div></section>"""
    return wrap("privacy", "/privacy", main, "page-privacy", over_hero=False)

def page_404():
    P = C.PAGES["notfound"]
    inner = f"""<p class="eyebrow">{e(P["eyebrow"])}</p>
<h1>{e(P["h1"])}</h1>
<p class="lead">{e(P["lead"])}</p>
<p class="btn-row"><a class="btn btn-navy" href="/">Back to the home page</a></p>"""
    return wrap("notfound", "/404", type_hero(inner), "page-404", over_hero=False, noindex=True)

def write(path, html):
    if path == "/":
        dest = SITE / "index.html"
    elif path == "/404":
        dest = SITE / "404.html"
    else:
        dest = SITE / path.strip("/") / "index.html"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(html, encoding="utf-8")
    return dest

def public_url(path):
    if path == "/":
        return SITE_ORIGIN + "/"
    return SITE_ORIGIN + path.rstrip("/") + "/"

def write_crawl_files(paths):
    locs = [public_url(p) for p in paths]
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    lines += [f"  <url><loc>{escape(loc)}</loc></url>" for loc in locs]
    lines.append("</urlset>")
    (SITE / "sitemap.xml").write_text("\n".join(lines) + "\n")
    robots = "User-agent: *\nAllow: /\n\nSitemap: " + SITE_ORIGIN + "/sitemap.xml\n"
    (SITE / "robots.txt").write_text(robots)
    (ROOT / "robots.txt").write_text(robots)

def redirect(from_file, to_path):
    html = (
        "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">"
        "<meta name=\"robots\" content=\"noindex, nofollow\">"
        f"<meta http-equiv=\"refresh\" content=\"0;url={href(to_path)}\">"
        f"<link rel=\"canonical\" href=\"{public_url(to_path)}\"><title>Moved</title></head><body>"
        f"<p>This page has moved to <a href=\"{href(to_path)}\">{href(to_path)}</a>.</p>\n"
        "</body></html>\n"
    )
    dest = SITE / from_file
    dest.write_text(html, encoding="utf-8")
    return dest

if __name__ == "__main__":
    SITE.mkdir(exist_ok=True)
    written = []
    public_paths = []

    def publish(path, html):
        public_paths.append(path)
        return write(path, html)

    written.append(publish("/", home()))
    written.append(publish("/services", page_services()))
    for slug, *rest in C.SERVICES:
        path = rest[3]
        written.append(publish(path, service_page(slug)))
    written.append(publish("/craftsmanship", page_craftsmanship()))
    written.append(publish("/projects", page_projects()))
    for pr in C.PROJECTS:
        written.append(publish(f"/projects/{pr['slug']}", page_project_detail(pr)))
    written.append(redirect("portfolio/index.html", "/projects"))
    written.append(publish("/for-designers", page_designers()))
    written.append(publish("/about", page_about()))
    written.append(publish("/start-your-project", page_project()))
    written.append(publish("/start-your-project/thank-you", page_thankyou()))
    written.append(publish("/privacy", page_privacy()))
    written.append(write("/404", page_404()))
    written.append(redirect("decks-entries.html", "/services/decks-and-entries"))
    write_crawl_files(public_paths)
    data = {k: getattr(C, k) for k in (
        "BUSINESS", "OPEN", "META", "NAV", "SERVICES", "SERVICES_PRIMARY", "SERVICE_NAV", "HOME", "FORM",
        "GALLERY_FILTERS", "GALLERY", "PROJECTS", "DECKS", "SERVICE_PAGES", "PAGES",
        "SERVICE_CARDS", "STOCK_DISCLAIMER", "PLAN_SHOWCASE",
    )}
    data["SERVICES"] = [dict(zip(("slug", "name", "tile_title", "tile_blurb", "path", "body"), s)) for s in C.SERVICES]
    (SITE / "content.json").write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    rels = [str(p.relative_to(SITE)) for p in written]
    print("built", len(rels), "pages:")
    for r in rels:
        print(" ", r)
