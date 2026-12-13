"""ALL site copy lives here (single source of truth).
Source: Beacon's plan v2, /workspace/brand/final/web/beacon-copy-canvas-source-v2.txt.
Lines marked  # design copy  are written by Chisel from Beacon's language where Beacon's plan has no copy yet
(process steps, what's-included list, FAQ, tile blurbs shortened to equal length). Beacon may replace them.
OPEN = items still waiting on Chris; each renders with a yellow tag.
build.py also exports this as site/content.json for the Astro build.
"""
BUSINESS = {
    "name": "Thomas Street Construction LLC",
    "phone": "616-375-1252", "phone_display": "(616) 375-1252", "tel": "+16163751252",
    "email": "chris.vandomelen@ts-contracting.com",
    "office": "Wayland, MI",
    "area_long": "Grand Rapids and West Michigan, with an office in Wayland, plus Florida.",
    "area_short": "Grand Rapids & West Michigan + Florida",
}

# Yellow "open item" tags. Delete an entry's tag (set to "") once Chris confirms.
OPEN = {
    "veteran": "",                   # Veteran-owned: confirmed by Chris, Nov 29, 2026, 7:53 PM Eastern
    "since": "",                     # Since 2010: confirmed by Chris, Nov 29, 2026, 7:53 PM Eastern
    "phone": "Confirm phone for site",
    "review": "Chris to paste the 5-star two-tier deck review word for word, with client attribution",
    "materials": "Chris: confirm materials offered",
    "permits": "Answer: Chris to confirm",
    "shop_photo": "Photo needed: Chris in the shop",
    "patch": "Crew patch image needed",
}

META = {
    "home": ("Custom Deck Builder & Finish Carpenter | Grand Rapids",
             "Custom decks, front entries, framing, and high-end interiors in Grand Rapids, West Michigan, and Florida. Finish carpentry, millwork from our shop, tile, and stone."),
    "decks": ("Custom Deck Builder | Grand Rapids, MI",
              "Custom decks and front entries built by a finish carpenter in Grand Rapids, West Michigan, and Florida. Designed to belong to the house."),
    "framing": ("Custom Framing | Grand Rapids",
                "Precise structural framing for custom homes, additions, and complex rooflines, done by a finish carpenter in Grand Rapids, West Michigan, and Florida."),
    "new-construction": ("Custom Homes & Additions | Grand Rapids",
                         "New construction of custom homes and additions in Grand Rapids, West Michigan, and Florida, from the structure through the finish."),
    "interiors": ("Custom Interiors & Remodels | Grand Rapids",
                  "High-end interior remodels, kitchens, and baths in Grand Rapids, West Michigan, and Florida, including custom millwork, tile, and stone."),
    "millwork": ("Custom Millwork & Cabinetry | West Michigan",
                 "Custom cabinetry, crown, and interior millwork from our own shop, serving Grand Rapids, West Michigan, and Florida."),
    "tile-stone": ("Custom Tile, Stone & Marble | Grand Rapids",
                   "Custom tile, granite, and marble for kitchens and baths in Grand Rapids, West Michigan, and Florida, including hand-finished edge profiles and polishing."),
    "windows-doors": ("Window & Door Installation | Grand Rapids",
                      "Window and door installation in Grand Rapids, West Michigan, and Florida. Pella and Andersen certified, plus major big-box supplier certification."),
    "inspections": ("Home Inspections | Grand Rapids & West Michigan",
                    "Home inspections in Grand Rapids, West Michigan, and Florida, from the owner of Thomas Street Construction."),
    "services": ("Custom Building & Finish Carpentry Services | Grand Rapids",
                 "Custom decks and entries, framing and new construction, interiors and remodels, millwork, tile and stone, windows and doors, and home inspections in Grand Rapids, West Michigan, and Florida."),
    "craftsmanship": ("The Shop | Thomas Street Construction",
                      "A custom millwork shop and a luthier’s bench. Chris VanDomelen builds hand-built violins and cellos, and brings that same precision to every deck, entry, and interior in Grand Rapids, West Michigan, and Florida."),
    "projects": ("Projects | Thomas Street Construction",
                 "Photographs of recent Thomas Street Construction projects in Grand Rapids and West Michigan: decks, entries, windows, and work in progress."),
    "designers": ("For Designers & Architects | Thomas Street Construction",
                  "A West Michigan millwork shop and finish carpentry company that fabricates from plans for designers and architects, serving Grand Rapids, West Michigan, and Florida."),
    "about": ("About Chris VanDomelen | Thomas Street Construction",
              "Chris VanDomelen is a finish carpenter and luthier with his own millwork shop, serving Grand Rapids, West Michigan, and Florida."),
    "project": ("Start Your Project | Thomas Street Construction",
                "Tell us about your custom deck, entry, remodel, framing, or millwork project in Grand Rapids, West Michigan, or Florida. We will follow up to see if it is a fit."),
    "thankyou": ("Thank You | Thomas Street Construction",
                 "Thank you. We have your note and will be in touch."),
    "privacy": ("Privacy | Thomas Street Construction",
                "How Thomas Street Construction LLC handles information sent through this website."),
    "notfound": ("Page not found | Thomas Street Construction",
                 "This page is not here. It may have been moved, or the link might be wrong."),
}

NAV = [  # (label, href)  -- Beacon's primary navigation; Services opens the dropdown
    ("The Shop", "/craftsmanship"), ("Services", "/services"), ("Projects", "/projects"),
    ("Designers & Architects", "/for-designers"), ("About", "/about"),
]
CTA_PRIMARY, CTA_SECONDARY = "Start a project", "See projects"
CTA_DESIGNERS = "Start a Conversation"

# slug, full name (nav/footer/page title), tile title (short, equal length), tile blurb (design copy: ~80-90 chars, from Beacon), path, Beacon's full service paragraph
SERVICES = [  # order per Chris/Beacon
    ("decks-entries", "Custom Decks & Front Entries", "Decks & Entries",
     "Decks and front entries designed and built to belong to the house, not added to it.",
     "/services/decks-and-entries",
     "A deck or a front entry should look like it belongs to the house, not like it was added later. We design and build custom decks and front entries with the same attention we give to interior trim: proportions, materials, railings, stairs, and the way the new work meets the existing house."),
    ("framing", "Custom Framing", "Custom Framing",
     "Precise framing for custom homes, additions, and complex rooflines, ready for finish.",
     "/services/custom-framing",
     "We do precise structural framing for custom homes, additions, and complex rooflines. The work is done by a finish carpenter, so the structure is laid out for fine finish work: square, true, and ready for trim, millwork, and interiors to land cleanly. This is custom framing, not volume production."),
    ("new-construction", "New Construction", "New Construction",
     "Custom homes and additions built as a whole, from the structure through the finish.",
     "/services/new-construction",
     "We build custom homes and additions as a whole, from the structure through the finish. Framing, millwork, interiors, and the exterior details stay to the same standard, so the new work feels like one house, not a collection of trades. This page is for custom or high-end new work, not production building."),
    ("interiors", "Interiors & Remodels", "Interiors & Remodels",
     "High-end interiors, kitchens, and baths, with millwork, tile, and stone as one job.",
     "/services/interiors-and-remodels",
     "We take on high-end interiors, kitchens, and baths as a whole, not as a list of leftover trades. Millwork, tile, and stone are part of the same job, so the details line up from the cabinets to the shower to the trim."),
    ("millwork", "Custom Millwork & Cabinetry", "Millwork & Cabinetry",
     "Cabinetry, crown, and interior trim built in our own shop, to the room they live in.",
     "/services/millwork-and-cabinetry",
     "Custom cabinetry, crown, and interior millwork are built in our own shop, to the room they will live in. That includes cabinets, custom crown, and the interior trim that ties a house together. Finished painting is done by an outside paint shop so the coat is even and durable."),
    ("tile-stone", "Tile, Stone & Marble", "Tile, Stone & Marble",
     "Tile showers and floors, granite and marble tops, and hand-finished edge profiles.",
     "/services/tile-stone-marble",
     "We do custom tile, granite, and marble work, especially as part of high-end bathroom and kitchen remodels: tile showers and floors, granite and marble vanity tops, hand-finished edge profiles, and polishing. We have the tooling for custom edges and polishing. For large slabs, we do custom stone work; full fabrication of large slabs may be completed with a trusted partner or rented tooling."),
    ("windows-doors", "Windows & Doors", "Windows & Doors",
     "Clean, weather-tight installs as a Pella and Andersen certified window and door installer.",
     "/services/windows-and-doors",
     "We install windows and doors, including work as a Pella and Andersen certified installer, and we are certified with the major big-box suppliers. The goal is a clean, weather-tight install that sits well with the trim and the rest of the house."),
    ("inspections", "Home Inspections", "Home Inspections",
     "Home inspections on their own, and a careful look that also informs our remodels.",
     "/services/home-inspections",
     "Chris performs home inspections. Inspections are available on their own, and that training also shapes how we look at a house when we take on a remodel. If you need an inspection, tell us about the property and the timing."),
]

HOME = {
    "eyebrow": "Thomas Street Construction",
    "h1": "Built to belong to the house.",
    "lead": "Custom decks, entries, and interiors, by a finish carpenter with his own millwork shop.",
    "intro": "We take on custom decks and front entries, precise framing and new construction of custom homes and additions, high-end interiors and remodels, and the millwork, tile, and stone that give a house its character. The work is built in our own shop, or finished there, so the details belong to the house.",
    "credentials": ["20 years of fine finish work", "Hand-built violins and cellos", "Our own milling shop for custom cabinetry, crown, and interior millwork"],
    "hero_creds": [("20 years", "of fine finish work"), ("A luthier", "hand-built violins & cellos"), ("Pella & Andersen", "certified installer")],
    "hero_image": ("01-hero-a-bungalow-dusk-lawn.jpg", "A craftsman-style brick home at dusk, with warm windows and a wide lawn"),
    "hero_kicker": "West Michigan · Custom builder",
    "hero_sub": "Custom decks, entries, and interiors for West Michigan homes.",
    "hero_cta": "Request a quote",
    "atmosphere_eyebrow": "Decks, interiors, and custom homes",
    "atmosphere": [
        ("02_066_decks-hero-alt.jpg", "A sunlit composite deck", "g-a", "/services/decks-and-entries", "Decks & Entries", "project"),
        ("01-pool-deck-full-overview.jpg", "A multi-level composite deck surrounding a pool", "g-b", "/projects/multi-level-pool-deck", "Decks & Entries", "project"),
        ("04-newconstruction-suburban-craftsman.jpg", "A craftsman house, shown as atmosphere. Not a Thomas Street project.", "g-c", "/services/new-construction", "New Construction", "stock"),
    ],
    "projects_teaser_eyebrow": "Projects",
    "projects_teaser_cta": "See all projects",
    "signoff_h2": "If you have a project in mind, tell us about it.",
    "signoff_mark": "Veteran-owned  ·  Since 2010",

    "services_h2": "The work we take on.",
    "services_lead": "These are the kinds of work we take on, outside the house and in. Each service has its own page.",
    "projects_h2": "Projects",
    "projects_lead": "Photographs from recent jobs, grouped by project.",
    "about_h2": "Built by a finish carpenter, in his own shop.",
    "shop_h2": "A luthier’s bench, and a millwork shop.",
    "shop_lead": "Chris VanDomelen is a luthier. He builds hand-built violins and cellos, work that depends on joints, grain, and a precise fit. He also runs his own milling shop for custom cabinetry, crown, and interior millwork. That same care goes into every deck, entry, and interior we build.",
    "shop_photos": [
        ("24_083_violin.jpg", "A violin on the bench. Chris builds instruments by hand.", "project"),
        ("08_074_craft-detail.jpg", "Joinery detail from the shop", "project"),
    ],
    "about": [
        "Thomas Street Construction LLC is owned by Chris VanDomelen. Chris has spent 20 years in fine finish work. He is a luthier who builds hand-built violins and cellos, and he runs his own milling shop for custom cabinetry, crown, and interior millwork. That bench and that shop are the work of artisans.",
        "Thomas Street Construction is a shop of West Michigan artisans. The company focuses on custom decks and front entries, custom framing, new construction of custom homes and additions, high-end interiors and remodels, custom millwork, tile and stone, and window and door installation. Chris is Pella and Andersen certified, and certified with the major big-box suppliers for windows and doors. He also performs home inspections, and he holds certifications for tile and custom granite and marble work.",
        "We work with homeowners, designers, and architects in Grand Rapids and West Michigan, and in Florida. The office is in Wayland.",
    ],
    "about_image": ("shop-carpenter.jpg", "A carpenter at a workbench, standing in for a portrait of Chris in the shop"),
    "process_h2": "From first note to final detail.",
    "process": [  # design copy, from Beacon's form and closing language
        ("Tell us about it", "Send a few details through the form. We read every note."),
        ("A conversation", "We follow up to talk it through and see whether it is a fit."),
        ("Built with care", "Work is built on site and in our own shop, so the details line up."),
        ("The final details", "We walk the finished work with you before we call it done."),
    ],
    "review_placeholder": "Client review placeholder. The 5-star two-tier deck review goes here, word for word.",
    "form_h2": "Tell us about the project.",
    "form_lead": "Share a few details and we will follow up to see whether it is a fit. Most of our work starts around $25,000. If your project is under that, you are still welcome to write; we will read it and be honest about whether we are the right shop.",
    "closing": "We will follow up to see whether it is a fit.",
}

FORM = {  # Beacon's Start Your Project form (Netlify Forms)
    "name": "start-your-project", "action": "/start-your-project/thank-you", "button": "Send Your Project",
    "project_types": ["Decks & entries", "Custom framing", "New construction", "Interiors & remodels", "Millwork & cabinetry",
                      "Tile, stone & marble", "Windows & doors", "Home inspection", "More than one", "Not sure"],
    "budgets": ["Under $25k", "$25k to $50k", "$50k to $100k", "$100k and up", "Not sure yet"],
    "budget_note": "Most of our work starts around $25,000.",
    "timelines": ["As soon as possible", "1 to 3 months", "3 to 6 months", "6 to 12 months", "Just exploring"],
    "town_placeholder": "e.g. Grand Rapids",
}

STOCK_DISCLAIMER = "Some photographs are Pexels stock, used as atmosphere. They are not Thomas Street projects. Real job photographs are Chris's camera photos. Drawings, models, and renders are planning studies, not finished projects."

# Gallery: (category, caption, span class, filename, optional kind). kind='project' for real job photos; omit for stock.

# Real Thomas Street photographs only. One entry per project; add a new dict to
# publish a new project index card and /projects/<slug> detail page.
# Do not put client names or street addresses in title, summary, or alt text.
# 01-pool-deck-full-overview.jpg is the fascia-corrected wide overview Chris sent
# in December 2026. Do not swap it for the earlier file from the asset bundle.
PROJECTS = [
    {
        "slug": "multi-level-pool-deck",
        "title": "Multi-Level Pool-Surround Composite Deck",
        "date_label": "2026",
        "summary": "A finished multi-level composite deck built around a pool, with railings, stairs, and a lattice skirt.",
        "hero": "01-pool-deck-full-overview.jpg",
        "photos": [
            ("01-pool-deck-full-overview.jpg", "Multi-level composite deck surrounding a pool, with railings and a lattice skirt"),
            ("02-pool-deck-multilevel-lattice.jpg", "Upper and lower levels of the pool-surround deck, with lattice under the rail"),
            ("03-pool-deck-walkway-railing.jpg", "Walkway and railing on the pool-surround deck"),
            ("04-pool-deck-exterior-railing.jpg", "Exterior railing along the pool-surround deck"),
        ],
    },
    {
        "slug": "composite-deck-rebuild-oct-2026",
        "title": "Composite Deck Rebuild",
        "date_label": "Oct 2026",
        "summary": "A sunlit composite deck rebuilt with stairs, a finished corner, and new structural deck framing.",
        "hero": "02_066_decks-hero-alt.jpg",
        "photos": [
            ("02_066_decks-hero-alt.jpg", "Sunlit tan composite deck"),
            ("05_075_decks-stairs.jpg", "Stairs on the composite deck rebuild"),
            ("06_070_decks-corner.jpg", "Corner of the composite deck rebuild"),
            ("11_061_deck-framing.jpg", "Structural deck framing for the composite deck rebuild"),
        ],
    },
    {
        "slug": "grey-composite-deck-aug-2026",
        "title": "Grey Composite Deck & Stairs",
        "date_label": "Aug 2026",
        "summary": "A grey composite deck and stairs, with the structural deck framing shown before the boards went down.",
        "hero": "01_054_decks-hero.jpg",
        "photos": [
            ("01_054_decks-hero.jpg", "Grey composite deck and stairs"),
            ("10_053_deck-stair-framing.jpg", "Deck stair framing, before the treads and boards"),
            ("13_051_floor-framing.jpg", "Structural deck framing: beam, joists, and posts"),
        ],
    },
    {
        "slug": "deck-and-entry-nov-2026",
        "title": "Deck & Entry",
        "date_label": "Nov 2026",
        "summary": "A finished composite deck, stairs, railing, and a new front entry.",
        "hero": "04_078_decks-wide.jpg",
        "photos": [
            ("04_078_decks-wide.jpg", "Wide view of the finished composite deck"),
            ("03_079_decks-detail.jpg", "Detail of the finished composite deck and railing"),
            ("deck-and-entry.jpg", "Finished composite deck with black metal rail, stairs, and a black entry door"),
            ("deck-corner.jpg", "Finished deck, railing, and decorative skirt"),
            ("deck-skirt.jpg", "Decorative deck skirt and post"),
            ("deck-stairs.jpg", "Deck stairs and black metal rail"),
            ("deck-skirt-run.jpg", "Railing, post, and decorative skirt along the deck"),
            ("deck-living.jpg", "Finished deck off the living area"),
            ("entry-door.jpg", "Black entry door and sidelights"),
        ],
    },
    {
        "slug": "entry-door-replacement",
        "title": "Entry Door Replacement",
        "date_label": "2026",
        "summary": "A new entry door and sidelights, shown from the outside and from inside the house.",
        "hero": "07_046_entry-door.jpg",
        "photos": [
            ("07_046_entry-door.jpg", "New entry door and sidelights"),
            ("19_045_door-int.jpg", "Entry door replacement, from inside"),
            ("20_049_door-int2.jpg", "Entry door replacement, interior view"),
        ],
    },
    {
        "slug": "egress-window-well",
        "title": "Egress Window & Well Install",
        "date_label": "2026",
        "summary": "An egress window and window well, from the excavation through the finished opening.",
        "hero": "15_026_egress.jpg",
        "photos": [
            ("15_026_egress.jpg", "Egress window and window well"),
            ("16_030_egress-close.jpg", "Egress window well, close view"),
            ("17_029_egress-int.jpg", "Egress window from the interior"),
            ("18_021_egress-wip.jpg", "Egress window install, in progress"),
        ],
    },
    {
        "slug": "window-replacement-march-2026",
        "title": "Window Replacement",
        "date_label": "March 2026",
        "summary": "New windows and patio doors, with trim and casing at the openings.",
        "hero": "windows-brick-corner.jpg",
        "photos": [
            ("windows-brick-corner.jpg", "Corner windows in brick"),
            ("windows-bay.jpg", "Bay windows in brick"),
            ("windows-row.jpg", "Windows in a brick wall"),
            ("window-interior.jpg", "New window from the interior, with trim"),
            ("window-trim.jpg", "Interior window trim"),
            ("window-casing.jpg", "Window casing at the opening"),
            ("window-brick.jpg", "Window in a brick wall"),
            ("patio-doors.jpg", "Patio doors"),
        ],
    },
    {
        "slug": "roof-work-oct-nov-2026",
        "title": "Roof work",
        "date_label": "Oct–Nov 2026",
        "summary": "Roof work in progress: valley, sheathing, shingles, and flashing.",
        "process": True,
        "hero": "roof-valley.jpg",
        "photos": [
            ("roof-valley.jpg", "Roof valley and underlayment, in progress"),
            ("roof-sheathing.jpg", "Roof sheathing and underlayment, in progress"),
            ("roof-shingles.jpg", "Shingles and ice-and-water shield, in progress"),
            ("flashing-siding.jpg", "Roof-to-siding flashing, in progress"),
        ],
    },
]

GALLERY_FILTERS = [("decks-entries", "Decks & Entries"), ("windows-doors", "Windows & Doors"),
                   ("framing", "Deck framing"), ("new-construction", "In progress")]
GALLERY = [
    ("decks-entries", "Multi-level composite deck surrounding a pool", "w2 h2", "01-pool-deck-full-overview.jpg", "project"),
    ("decks-entries", "Sunlit tan composite deck", "h2", "02_066_decks-hero-alt.jpg", "project"),
    ("decks-entries", "Grey composite deck and stairs", "", "01_054_decks-hero.jpg", "project"),
    ("decks-entries", "Wide view of a finished composite deck", "w2", "04_078_decks-wide.jpg", "project"),
    ("decks-entries", "Stairs on a composite deck rebuild", "", "05_075_decks-stairs.jpg", "project"),
    ("decks-entries", "Joinery detail from the shop", "", "08_074_craft-detail.jpg", "project"),
    ("framing", "Structural deck framing", "h2", "11_061_deck-framing.jpg", "project"),
    ("framing", "Deck stair framing", "", "10_053_deck-stair-framing.jpg", "project"),
    ("framing", "Structural deck framing: beam, joists, and posts", "", "13_051_floor-framing.jpg", "project"),
    ("windows-doors", "New entry door and sidelights", "h2", "07_046_entry-door.jpg", "project"),
    ("windows-doors", "Egress window and window well", "w2", "15_026_egress.jpg", "project"),
    ("windows-doors", "Egress window from the interior", "", "17_029_egress-int.jpg", "project"),
    ("new-construction", "Roof valley and underlayment, in progress", "", "roof-valley.jpg", "project"),
    ("new-construction", "Roof sheathing and underlayment, in progress", "", "roof-sheathing.jpg", "project"),
    ("new-construction", "Shingles and ice-and-water shield, in progress", "", "roof-shingles.jpg", "project"),
    ("new-construction", "Roof-to-siding flashing, in progress", "", "flashing-siding.jpg", "project"),
]

# Card images for the services grid (Home Inspections keeps the monogram, not a photo).
SERVICE_CARDS = {
    "decks-entries": ("02_066_decks-hero-alt.jpg", "A sunlit composite deck", "project"),
    "framing": ("11_061_deck-framing.jpg", "Structural deck framing", "project"),
    "new-construction": ("04-newconstruction-suburban-craftsman.jpg", "A craftsman house, shown as atmosphere", "stock"),
    "interiors": ("06-interiors-wood-living-room.jpg", "A wood living room, shown as atmosphere", "stock"),
    "millwork": ("05-millwork-builtin-shelving.jpg", "Built-in shelving, shown as atmosphere", "stock"),
    "tile-stone": ("bath-marble.jpg", "A marble tile shower", "stock"),
    "windows-doors": ("07_046_entry-door.jpg", "A new entry door and sidelights", "project"),
}

# Planning studies plus real deck-framing photographs. Shown on Custom Framing,
# New Construction, and For Designers. Caption deck framing as deck framing.
PLAN_SHOWCASE = {
    "eyebrow": "3D modeling & framing plans",
    "h2": "From plan to frame to finish.",
    "lead": "A roof and truss framing plan, a three-dimensional model, and an exterior study. The drawings are planning studies. The photographs are deck framing from Thomas Street jobs.",
    "studies": [
        ("05-2d-roof-framing-plan.png", "Two-dimensional roof and truss framing plan", "wide is-drawing", "planning"),
        ("02-3d-framing-isometric-a.png", "Three-dimensional framing model", "is-model", "planning"),
        ("03-3d-framing-isometric-b.png", "Three-dimensional framing model, second view", "is-model", "planning"),
        ("04-3d-framing-top-down.png", "Three-dimensional framing model, from above", "is-model", "planning"),
        ("01-3d-exterior-mockup.png", "Three-dimensional exterior model", "half is-model", "planning"),
        ("06-realistic-exterior-render.jpg", "Photorealistic exterior study. A planning render, not a finished project.", "half is-render", "planning"),
    ],
    "framing_h3": "Deck framing, on the job.",
    "framing_lead": "These photographs show deck framing: beams, joists, posts, and stair structure. They are not the frame of a house.",
    "framing": [
        ("10_053_deck-stair-framing.jpg", "Deck stair framing"),
        ("11_061_deck-framing.jpg", "Structural deck framing"),
        ("13_051_floor-framing.jpg", "Structural deck framing: beam, joists, and posts"),
        ("12_093_pool-deck-wip.jpg", "Pool-surround deck framing, in progress"),
    ],
}

# Shared FAQ lines (Beacon / existing decks copy)
FAQ_WHERE = ("Where do you work?", "Grand Rapids and West Michigan, with an office in Wayland, plus Florida.", None)
FAQ_MINIMUM = ("Is there a project minimum?", "Most of our work starts around $25,000. If your project is under that, you are still welcome to write; we will read it and be honest about whether we are the right shop.", None)
FAQ_PERMITS = ("Do you handle permits?", "", "permits")

# Per-service page content. Body/lead come from Beacon; included lists and extra FAQs are design copy from that language.
SERVICE_PAGES = {
    "decks-entries": {
        "meta": "decks",
        "crumb": "Decks & Entries",
        "h1": "Custom Decks & Front Entries",
        "lead": "A deck or a front entry should look like it belongs to the house, not like it was added later.",
        "intro": "We design and build custom decks and front entries with the same attention we give to interior trim: proportions, materials, railings, stairs, and the way the new work meets the existing house.",
        "hero": ("02_066_decks-hero-alt.jpg", "A sunlit composite deck", "project"),
        "included_h2": "One standard, outside and in.",
        "included": [  # design copy, built from Beacon's service paragraph
            ("Design & proportion", "Layout, size, and levels drawn to suit the house, so the new work belongs to it."),
            ("Footings & structure", "Footings, beams, and joists sized and built for the deck they carry."),
            ("Decking, stairs & railings", "Boards, stairs, and rail systems detailed with the same care as interior trim."),
            ("Front entries", "Entry doors, surrounds, steps, and trim, installed as a Pella and Andersen certified installer."),
            ("Where new meets old", "Careful transitions where the deck or entry ties into the existing house."),
            ("Shop-built details", "Custom trim, posts, and finish pieces made in our own millwork shop."),
        ],
        "gallery_eyebrow": "Decks & entries",
        "gallery_h2": "Outside work, in photographs.",
        "gallery_filters": [("decks", "Decks"), ("details", "Details")],
        "gallery": [
            ("decks", "Multi-level composite deck surrounding a pool", "w2", "01-pool-deck-full-overview.jpg", "project"),
            ("decks", "Upper and lower levels of the pool-surround deck", "", "02-pool-deck-multilevel-lattice.jpg", "project"),
            ("decks", "Walkway and railing on the pool-surround deck", "", "03-pool-deck-walkway-railing.jpg", "project"),
            ("decks", "Exterior railing along the pool-surround deck", "", "04-pool-deck-exterior-railing.jpg", "project"),
            ("decks", "Grey composite deck and stairs", "", "01_054_decks-hero.jpg", "project"),
            ("details", "Detail of a finished composite deck and railing", "", "03_079_decks-detail.jpg", "project"),
            ("decks", "Wide view of a finished composite deck", "w2", "04_078_decks-wide.jpg", "project"),
            ("decks", "Stairs on a composite deck", "", "05_075_decks-stairs.jpg", "project"),
            ("decks", "Corner of a composite deck", "", "06_070_decks-corner.jpg", "project"),
            ("details", "Joinery detail from the shop", "", "08_074_craft-detail.jpg", "project"),
            ("details", "Rail joinery detail", "", "09_065_craft-rail.jpg", "project"),
        ],
        "materials_lead": "We will talk through the trade-offs for your house and how you use it.",
        "materials": [  # OPEN: materials list not yet confirmed by Chris
            ("Cedar", "Warm color and grain, naturally weather resistant.", ["Look: rich, natural", "Upkeep: periodic stain"]),
            ("Hardwood", "Dense, long-wearing boards with a fine finished look.", ["Look: refined", "Upkeep: oil or let silver"]),
            ("Composite", "The look of wood with low upkeep, in many colors.", ["Look: uniform", "Upkeep: wash only"]),
            ("PVC / capped", "The lowest-upkeep option; resists moisture and fading.", ["Look: clean, modern", "Upkeep: wash only"]),
        ],
        "materials_more": "<strong>Railings:</strong> wood, metal, composite, or cable. <strong>Entry doors:</strong> Pella and Andersen, installed by a certified installer.",
        "faq_h2": "Decks & entries FAQ",
        "faq": [  # (q, a, open_tag_key)  design copy except the minimum answer (Beacon)
            FAQ_WHERE,
            FAQ_MINIMUM,
            ("Can the new deck or entry match my house?", "Yes. We design the proportions, materials, railings, and trim so the new work belongs to the house.", None),
            FAQ_PERMITS,
            ("How long does a custom deck take?", "It depends on size, levels, and materials. We will talk through timing when we follow up on your project.", None),
        ],
        "cta_h2": "Planning a deck or front entry?",
    },
    "framing": {
        "meta": "framing",
        "crumb": "Custom Framing",
        "h1": "Custom Framing",
        "lead": "We do precise structural framing for custom homes, additions, and complex rooflines.",
        "intro": "The work is done by a finish carpenter, so the structure is laid out for fine finish work: square, true, and ready for trim, millwork, and interiors to land cleanly. This is custom framing, not volume production.",
        "hero": ("11_061_deck-framing.jpg", "Structural deck framing", "project"),
        "plan": True,
        "included_h2": "Framing laid out for the finish.",
        "included": [  # design copy, from Beacon's framing paragraph
            ("Custom homes and additions", "Precise structural framing for custom homes and additions, not volume production."),
            ("Complex rooflines", "Careful layout for complex rooflines, so the structure is square and true."),
            ("Ready for finish", "The frame is laid out so trim, millwork, and interiors can land cleanly."),
            ("A finish carpenter’s eye", "The work is done by a finish carpenter, to the same standard as the finish that follows."),
        ],
        "gallery_eyebrow": "Custom framing",
        "gallery_h2": "Structure, in photographs.",
        "gallery_filters": [],
        "gallery": [],
        "faq_h2": "Framing FAQ",
        "faq": [
            FAQ_WHERE,
            FAQ_MINIMUM,
            ("Is this volume or production framing?", "No. This is custom framing, not volume production. The work is done by a finish carpenter, so the structure is laid out for fine finish work.", None),
            FAQ_PERMITS,
        ],
        "cta_h2": "Planning custom framing?",
    },
    "new-construction": {
        "meta": "new-construction",
        "crumb": "New Construction",
        "h1": "New Construction",
        "lead": "We build custom homes and additions as a whole, from the structure through the finish.",
        "intro": "Framing, millwork, interiors, and the exterior details stay to the same standard, so the new work feels like one house, not a collection of trades. This page is for custom or high-end new work, not production building.",
        "hero": ("04-newconstruction-suburban-craftsman.jpg", "A craftsman house, shown as atmosphere. Not a Thomas Street project.", "stock"),
        "plan": True,
        "included_h2": "One house, one standard.",
        "included": [  # design copy, from Beacon's new-construction paragraph
            ("Structure through finish", "We build custom homes and additions as a whole, from the structure through the finish."),
            ("Framing, millwork, and interiors", "These stay to the same standard, so the new work feels like one house."),
            ("Exterior details", "The outside of the house is held to the same care as the inside."),
            ("Custom, not production", "This is custom or high-end new work, not production building."),
        ],
        "gallery_eyebrow": "New construction",
        "gallery_h2": "Work in progress.",
        "gallery_filters": [("process", "In progress")],
        "gallery": [],
        "faq_h2": "New construction FAQ",
        "faq": [
            FAQ_WHERE,
            FAQ_MINIMUM,
            ("Do you build production homes?", "No. This page is for custom or high-end new work, not production building.", None),
            FAQ_PERMITS,
        ],
        "cta_h2": "Planning a custom home or addition?",
    },
    "interiors": {
        "meta": "interiors",
        "crumb": "Interiors & Remodels",
        "h1": "Interiors & Remodels",
        "lead": "We take on high-end interiors, kitchens, and baths as a whole, not as a list of leftover trades.",
        "intro": "Millwork, tile, and stone are part of the same job, so the details line up from the cabinets to the shower to the trim.",
        "hero": ("06-interiors-wood-living-room.jpg", "A wood living room, shown as atmosphere. Not a Thomas Street project.", "stock"),
        "included_h2": "The room as one job.",
        "included": [  # design copy, from Beacon's interiors paragraph
            ("Kitchens and baths", "High-end interiors, kitchens, and baths, taken on as a whole."),
            ("Millwork, tile, and stone", "These are part of the same job, so the details line up."),
            ("From cabinets to trim", "The work is consistent from the cabinets to the shower to the trim."),
            ("Built with the shop", "Custom millwork is built in our own shop, to the room it will live in."),
        ],
        "gallery_eyebrow": "Interiors",
        "gallery_h2": "Kitchens and baths, in photographs.",
        "gallery_filters": [],
        "gallery": [],
        "faq_h2": "Interiors FAQ",
        "faq": [
            FAQ_WHERE,
            FAQ_MINIMUM,
            ("Do you handle the millwork, tile, and stone together?", "Yes. Millwork, tile, and stone are part of the same job, so the details line up from the cabinets to the shower to the trim.", None),
        ],
        "cta_h2": "Planning an interior or remodel?",
    },
    "millwork": {
        "meta": "millwork",
        "crumb": "Millwork & Cabinetry",
        "h1": "Custom Millwork & Cabinetry",
        "lead": "Custom cabinetry, crown, and interior millwork are built in our own shop, to the room they will live in.",
        "intro": "That includes cabinets, custom crown, and the interior trim that ties a house together. Finished painting is done by an outside paint shop so the coat is even and durable.",
        "hero": ("05-millwork-builtin-shelving.jpg", "Built-in shelving, shown as atmosphere. Not a Thomas Street project.", "stock"),
        "included_h2": "Built in our shop, for the room.",
        "included": [  # design copy, from Beacon's millwork paragraph
            ("Custom cabinetry", "Cabinets are built in our own shop, to the room they will live in."),
            ("Crown and interior trim", "Custom crown and the interior millwork that ties a house together."),
            ("Made for the job", "The work is built to the job, not off a catalog page."),
            ("Finish painting", "Finished painting is done by an outside paint shop so the coat is even and durable."),
        ],
        "gallery_eyebrow": "Millwork",
        "gallery_h2": "Shop and finish work, in photographs.",
        "gallery_filters": [],
        "gallery": [],
        "faq_h2": "Millwork FAQ",
        "faq": [
            FAQ_WHERE,
            FAQ_MINIMUM,
            ("Do you paint the millwork in the shop?", "Finished painting is done by an outside paint shop so the coat is even and durable.", None),
        ],
        "cta_h2": "Planning custom millwork or cabinetry?",
    },
    "tile-stone": {
        "meta": "tile-stone",
        "crumb": "Tile, Stone & Marble",
        "h1": "Tile, Stone & Marble",
        "lead": "We do custom tile, granite, and marble work, especially as part of high-end bathroom and kitchen remodels.",
        "intro": "That includes tile showers and floors, granite and marble vanity tops, hand-finished edge profiles, and polishing. We have the tooling for custom edges and polishing. For large slabs, we do custom stone work; full fabrication of large slabs may be completed with a trusted partner or rented tooling.",
        "hero": ("bath-marble.jpg", "A bathroom with marble tile and a glass shower."),
        "included_h2": "Custom stone work, as part of the room.",
        "included": [  # design copy, from Beacon's tile/stone paragraph. Do not promise large-slab fabrication.
            ("Tile showers and floors", "Custom tile work for showers and floors, especially in high-end bathroom and kitchen remodels."),
            ("Granite and marble tops", "Granite and marble vanity tops, with hand-finished edge profiles and polishing."),
            ("Tooling for edges", "We have the tooling for custom edges and polishing."),
            ("Custom stone work", "For large slabs, we do custom stone work. Full fabrication of large slabs may be completed with a trusted partner or rented tooling."),
        ],
        "gallery_eyebrow": "Tile & stone",
        "gallery_h2": "Tile and stone, in photographs.",
        "gallery_filters": [],
        "gallery": [],
        "faq_h2": "Tile & stone FAQ",
        "faq": [
            FAQ_WHERE,
            FAQ_MINIMUM,
            ("Do you fabricate large slabs?", "We do custom stone work. Full fabrication of large slabs may be completed with a trusted partner or rented tooling.", None),
        ],
        "cta_h2": "Planning tile or custom stone work?",
    },
    "windows-doors": {
        "meta": "windows-doors",
        "crumb": "Windows & Doors",
        "h1": "Windows & Doors",
        "lead": "We install windows and doors, including work as a Pella and Andersen certified installer, and we are certified with the major big-box suppliers.",
        "intro": "The goal is a clean, weather-tight install that sits well with the trim and the rest of the house.",
        "hero": ("07_046_entry-door.jpg", "A new entry door and sidelights", "project"),
        "included_h2": "A clean, weather-tight install.",
        "included": [  # design copy, from Beacon's windows & doors paragraph
            ("Clean, weather-tight installs", "The goal is a clean, weather-tight install that sits well with the trim and the rest of the house."),
            ("Pella and Andersen", "We install windows and doors, including work as a Pella and Andersen certified installer."),
            ("Big-box supplier certification", "We are also certified with the major big-box suppliers."),
            ("Trim and the house", "The new windows and doors are detailed to sit well with the trim."),
        ],
        "gallery_eyebrow": "Windows & doors",
        "gallery_h2": "Windows and doors, in photographs.",
        "gallery_filters": [("windows", "Windows"), ("entries", "Entries")],
        "gallery": [
            ("entries", "New entry door and sidelights", "w2", "07_046_entry-door.jpg", "project"),
            ("entries", "Entry door replacement, from inside", "", "19_045_door-int.jpg", "project"),
            ("entries", "Entry door replacement, interior view", "", "20_049_door-int2.jpg", "project"),
            ("windows", "Egress window and window well", "w2", "15_026_egress.jpg", "project"),
            ("windows", "Egress window well, close view", "", "16_030_egress-close.jpg", "project"),
            ("windows", "Egress window from the interior", "", "17_029_egress-int.jpg", "project"),
            ("windows", "Egress window install, in progress", "", "18_021_egress-wip.jpg", "project"),
        ],
        "faq_h2": "Windows & doors FAQ",
        "faq": [
            FAQ_WHERE,
            FAQ_MINIMUM,
            ("Do you install Pella and Andersen?", "Yes. We install windows and doors, including work as a Pella and Andersen certified installer, and we are certified with the major big-box suppliers.", None),
        ],
        "cta_h2": "Planning a window or door project?",
    },
    "inspections": {
        "meta": "inspections",
        "crumb": "Home Inspections",
        "h1": "Home Inspections",
        "lead": "Chris performs home inspections. Inspections are available on their own, and that training also shapes how we look at a house when we take on a remodel.",
        "intro": "If you need an inspection, tell us about the property and the timing.",
        "hero": ("window-detail.jpg", "A window frame in afternoon light."),
        "included_h2": "A careful look at the house.",
        "included": [  # design copy, from Beacon's inspections paragraph. No invented scope or fees.
            ("Home inspections", "Inspections are available on their own, and that training also shapes how we look at a house when we take on a remodel."),
            ("A careful look at the house", "That training also shapes how we look at a house when we take on a remodel."),
            ("Tell us about the property", "If you need an inspection, tell us about the property and the timing."),
        ],
        "gallery_eyebrow": "Inspections",
        "gallery_h2": "Inspections, in photographs.",
        "gallery_filters": [],
        "gallery": [],
        "faq_h2": "Inspections FAQ",
        "faq": [
            FAQ_WHERE,
            ("How do I request an inspection?", "If you need an inspection, tell us about the property and the timing.", None),
            ("Are inspections only part of a remodel?", "No. Inspections are available on their own, and that training also shapes how we look at a house when we take on a remodel.", None),
        ],
        "cta_h2": "Need a home inspection?",
    },
}

# Keep the original DECKS alias for content.json / older references.
DECKS = SERVICE_PAGES["decks-entries"]

PAGES = {
    "services": {
        "eyebrow": "Services",
        "h1": "The work we take on.",
        "lead": "Custom work outside the house and in, including framing and new construction, with a large share of the finish built in our own millwork shop.",
        "hero": None,
    },
    "craftsmanship": {
        "eyebrow": "The Shop",
        "h1": "A custom millwork shop, and a luthier’s bench.",
        "lead": "Chris VanDomelen is a luthier. He builds hand-built violins and cellos, work that depends on joints, grain, and a precise fit. He also runs his own milling shop for custom cabinetry, crown, and interior millwork. That same care goes into every deck, entry, and interior we build.",
        "body": [
            "Custom cabinetry, crown, and interior millwork are built here by artisans, to the room they will live in, not off a catalog page. Cabinets, custom crown, and trim are made so they fit the house they are going into.",
            "Painting is sent to an outside paint shop. A dedicated finish shop gives cabinetry and millwork a more even, durable coat than we can get by spraying on site.",
            "The instrument bench and the construction shop share a standard: careful layout, honest materials, and details that feel right in the hand. When we build a deck, a front entry, or an interior, we bring that same precision to the job.",
        ],
        "hero": ("24_083_violin.jpg", "A violin on the bench. Chris builds instruments by hand.", "project"),
        "shop_photos": [
            ("08_074_craft-detail.jpg", "Joinery detail from the shop", "project"),
            ("09_065_craft-rail.jpg", "Rail joinery detail", "project"),
            ("07-stairs-hardwood-staircase.jpg", "A hardwood staircase, shown as atmosphere. Not a Thomas Street project.", "stock"),
        ],
    },
    "projects": {
        "eyebrow": "Projects",
        "h1": "Projects.",
        "lead": "Photographs from recent jobs, grouped by project. These are Thomas Street photographs.",
        "pending": "Photographs of interiors, millwork, and stone will be added as those jobs are photographed.",
        "hero": None,
    },
    "designers": {
        "eyebrow": "For designers & architects",
        "h1": "A shop that can build what is on the page.",
        "lead": "We work with designers and architects who want a carpenter and a millwork shop in the same place. We fabricate custom cabinetry, crown, and interior millwork from drawings, and we will say so when something should be built a different way.",
        "body": [
            "What we can fabricate includes custom cabinets, crown and interior trim, entries, and finish details for interiors, kitchens, and baths, along with tile and custom stone work. We also take on custom framing and new construction of homes and additions when a project calls for it. Painting of millwork is handled by an outside paint shop.",
            "Send plans or a short note about the project. We will follow up directly. You can use the Start Your Project form, or email chris.vandomelen@ts-contracting.com.",
        ],
        "hero": None,
    },
    "about": {
        "eyebrow": "About",
        "h1": "Built by a finish carpenter, in his own shop.",
        "hero": None,
        "photos": [
            ("24_083_violin.jpg", "A violin on the bench. Chris builds instruments by hand.", "project"),
            ("08_074_craft-detail.jpg", "Joinery detail from the shop", "project"),
            ("09_065_craft-rail.jpg", "Rail joinery detail", "project"),
        ],
    },
    "project": {
        "eyebrow": "Start your project",
        "h1": "Tell us about the project.",
        "lead": "Share a few details and we will follow up to see whether it is a fit. Most of our work starts around $25,000. If your project is under that, you are still welcome to write; we will read it and be honest about whether we are the right shop.",
        "hero": None,
    },
    "thankyou": {
        "eyebrow": "Start your project",
        "h1": "Thank you.",
        "lead": "We have your note and will be in touch.",
    },
    "privacy": {
        "eyebrow": "Privacy",
        "h1": "How we handle what you send us.",
        "body": [
            "Thomas Street Construction LLC operates this website. If you use the Start Your Project form, we collect the name, phone, email, town, project type, budget range, timeline, message, and any photos or links you choose to include. That information is emailed to us and stored by our form host so we can reply.",
            "We do not sell your information. We do not add marketing or advertising pixels at launch. The site may use only the cookies or similar tools needed for the form and the site to work. If we later add usage analytics, that change will be described here first.",
            "For a privacy question, email chris.vandomelen@ts-contracting.com.",
        ],
    },
    "notfound": {
        "eyebrow": "404",
        "h1": "This page is not here.",
        "lead": "It may have been moved, or the link might be wrong.",
    },
}
