# Estimator build log

This file is the log for the browser plan-and-estimate prototype. A later reader with no chat history should be able to open the build, see what is in the code, and check unfinished work.

Recorded 2026-12-19 from the code on `cursor/home-design-estimator-bc75` (through commit `5ab426b`) and from opening the served page. Features that were requested and are not in the code are marked unverified. Do not treat a request as shipped unless a check below still passes.

## What this build is

A static 2D drafting sheet for Thomas Street Construction. Draw a floor plan or exterior, place marks, keep a scope of work, attach photos, and export a PDF quote. There is no 3D view and no sign-in.

It is not the marketing website and it is not deployed. `wrangler.jsonc` publishes only `./site`.

### Open it

From the repo root:

```
npx serve estimator
```

There is no build step. Open the URL that command prints. The project is stored in this browser only.

Do not open it with `npx wrangler dev` if the goal is the estimator: Wrangler serves `site/`, and `POST /api/quote` is the marketing quote form, not this app.

## File map

| Owns | File |
| --- | --- |
| Page shell, menus, canvas element, side tabs | `estimator/index.html` |
| Look of the sheet | `estimator/css/estimator.css` |
| Canvas input, selection, undo, scope list, photo tray, save and reload, tool bar | `estimator/js/app.js` (`#plan` canvas) |
| Drawing the plan, floor patterns, joists, photo markers, PDF plan image | `estimator/js/draw.js` (`drawPlan`, `renderPlanImage`) |
| Plan math: snap, area, hit tests, split, resize, rotate | `estimator/js/geometry.js` |
| Catalog: trades, marks, flooring products, templates, tool families, tool option panels | `estimator/js/catalog.js` |
| Scope wording and quantities | Templates in `catalog.js`; list editing and derived quantities in `app.js` |
| PDF quote | `estimator/js/pdf.js` (`exportQuotePdf`) |
| Quote serializer for Draft with Grok | `estimator/js/quote-context.js` (`buildQuoteContext`, `placeholderDraft`) |
| jsPDF | `estimator/vendor/jspdf.umd.min.js` |

Add a tool family in `planToolFamilies()` or an icon panel in `toolPanels()`, both in `catalog.js`. `app.js` builds the bar from those functions.

## Constraints

- `site/` is the marketing source of truth. Edit those pages in place. Do not run `archive/build.py`, `python build.py`, or `python3 build.py`. Do not edit `site/` or `src/` for estimator work.
- Do not publish or deploy this prototype with the Worker.
- Local storage key: `tsc-estimator-v1`. A failed parse opens a blank project. A failed save says the browser could not store the whole project.
- Photos are resized to a 1280 px long edge and stored as JPEG data URLs. The cap is 16 photos. Files stay in the browser.
- No API keys in this app. Draft with Grok builds JSON and a placeholder draft with status `not_called`. It does not call a model.
- Price on a scope line is a placeholder. An empty price prints as TBD.
- Tone of any copy: finish carpenter, shop-built millwork, no hype.

## Current UI facts

Checked in the browser on 2026-12-19 against `npx serve estimator` at a 1440 by 900 sheet:

- One tool bar. Tabs, left to right: Select, Walls, Flooring, Components, View, Photos.
- Photos is on that bar. Its flyout item is “Photo on the plan.” The header still has a separate Photos menu with the same action.
- The lower Products grid and the Trade components grid are gone. The left list now holds only Electrical (outlet, switch, light) and Plumbing (sink, toilet, hose bib).
- Flooring’s flyout still offers Decking, Hardwood, Tile, and Stone.
- Components’ flyout still offers Cabinet, Window, Door, Garage door, and Front entry, so those marks can still be placed after the grids were removed.
- Right side tabs are Quote and Edit. There is no Notes tab.

Not re-checked in this pass: phone and tablet sheet switching, hover tooltips, herringbone drawing, deck split, PDF page contents. Those items are listed from the code and from earlier commits.

## Notes log

### 2026-12-16 — Prototype

Commit `ca33145`. Static app under `estimator/`. Walls, rooms, marks, scope lines, photos, local storage, and a PDF quote. Draft with Grok is a stub.

### 2026-12-16 — Handles and snap

Commit `bcac3c1`. Selected marks resize and rotate. Marks snap to walls and to each other. Interior walls snap to exterior walls. A shared edge stays on the exterior length and is not counted twice.

### 2026-12-16 — Kind and variant

Commit `190a78e`. The scope line kind stays separate from the mark variant (for example Base or Casement).

### 2026-12-16 — Herringbone and the 2D sheet

Commit `a6f7727`. `drawFloorPattern` in `draw.js` draws herringbone when the floor style is Herringbone and the material is hardwood or deck. Otherwise deck and hardwood draw straight boards. The sheet moved toward a white plan, black walls, File / Estimate / Photos menus, and tool families.

### 2026-12-16 — Deck boards, stairs, beams, framing, railing

Commit `9ff3c66`. Icon panels from `toolPanels()`:

- Decking: splitter board, board size 4, 6, or 8 inches, orientation along or across, one board inside the deck, herringbone. A splitter uses `splitPolygon` and leaves two deck sections plus a board line.
- Stairs: straight run, 3 or 4 feet wide.
- Beam: two-point span. Quantity is length.
- Framing: one joist layout on a deck, 16 or 12 inches on center. Not one object per joist. Quantity follows the deck area.
- Railing: guard line. Quantity is length.

### 2026-12-16 — One tool bar

Commit `5ab426b`. Removed the Products grid and the Trade components grid. Added Photos to the same bar as Select, Walls, Flooring, and View. Moved cabinet, window, door, garage door, and front entry onto a Components tab so they can still be placed. Electrical and plumbing stayed in the side list.

### 2026-12-19 — This log

Added `estimator/BUILD.md` and a pointer in `estimator/index.html`. No estimator behavior change.

### Requested, not in the code

These were asked for on this prototype. The code on this branch does not implement them. Treat them as unverified until a later pass adds them and this log is updated.

- Photo camera cone. A plan photo is a numbered circle. `draw.js` has no cone.
- Clicking a photo opens the picture. Selecting a photo opens Edit with the caption note. The picture itself shows in the Quote photo tray, not from the plan mark.
- Picture note spots and scope-of-work spots on a photo.
- Freeform notes tab under a selected object. Scope lines have a Notes field. That field is a scope line, not an object notes tab.
- Landscape PDF. `pdf.js` builds `format: "letter"`, which is portrait. Order is header, plan image, summary, scope table, then photos. There is no landscape layout and no photo cones, picture scope entries, or freeform object notes on the PDF.

## Task list

### Done

| Item | How to check |
| --- | --- |
| Open with no build step | `npx serve estimator`, load the page, see the grid. |
| Draw walls and rooms | Walls, Exterior wall or Room. Enter finishes. A scope line appears with a length. |
| Place a trade mark | Components, Cabinet, click the plan. Edit shows kind, style, size, brand. The scope line follows a resize. |
| Place electrical or plumbing | Left list, Outlet. The line is a coordination mark. |
| Draw flooring | Flooring, Hardwood, click corners, Enter. Change style to Herringbone on Edit and confirm the pattern. Switch back to Straight lay. |
| Deck board options | Click the decking icon. Splitter divides a drawn deck. Size and orientation change the boards. One board places inside the deck. Herringbone starts the next deck. |
| Stairs, beam, framing, railing | Use each icon panel. Each adds one scope line. Framing on a deck draws joists as one layout. |
| Snap and handles | Drag a cabinet onto a wall. Drag a corner handle. `[` and `]` rotate. |
| Photos | Photos on the tool bar, choose an image, click the plan. A numbered mark appears. Reload the page and confirm it is still there. |
| One tool bar, Photos on it, product grid gone | Count `.tool-bar`. Tabs are Select, Walls, Flooring, Components, View, Photos. The left list has no Products or Trade components heading. |
| PDF | File, Export PDF. The file is letter portrait, with the plan, then the scope, then photos. |
| Grok stub | Estimate, Draft with Grok. The dialog shows request JSON and a draft with `not_called`. Nothing is sent. |
| Reload | Draw a mark, reload. The plan and the scope return from `tsc-estimator-v1`. |
| Delete rules | Delete an untouched mark: its line goes. Edit the line, then delete the mark: the line stays, marked detached. |

### Open

| Item | How to check when it is done |
| --- | --- |
| Voice notes | A later reader can record or attach a voice note in the build, reload, and hear or read it back. Not in the code now. |
| Expandable stickers | A later reader can place a sticker, expand it, and see the extra content. Not in the code now. |
| Emailed Gmail link access | A later reader can open a project from a link sent by Gmail. Not in the code now. The app has no account, no mail, and no share link. |
| Photo camera cone | Place a photo, draw the direction it was taken from, reload, and see the cone on the plan. |
| Picture opens on click | Click a plan photo mark and see the picture. |
| Picture note and scope spots | On a photo, add a note and a scope entry about what is in the picture. |
| Freeform notes tab | Select any plan object and edit notes that are not scope lines. |
| Landscape PDF | Export and confirm a landscape page, plan at the top, scope, pictures with cones, photo notes and scope entries, and object notes on the right. |

## Troubleshooting

### The plan is blank or does not draw

- Confirm the page is served from `estimator/`, not opened as a `file://` URL. ES modules need HTTP.
- In the browser console, look for a failed import of `js/app.js`, `draw.js`, or `geometry.js`.
- Press F to fit the sheet. A drawing can sit outside the current view.
- `loadProject()` returns a blank project if `tsc-estimator-v1` is missing or is not valid JSON.

### The scope does not match the plan

- Each wall, floor, mark, beam, board, stair, railing, and framing layout should have a line whose `sourceId` matches, unless the line is detached.
- Editing quantity locks the quantity (`qtyLocked`). Editing description or notes locks the wording (`wordingLocked`). Later size changes then leave that field alone.
- Interior wall length uses `billableWallLength`. A shared exterior edge is not billed twice.
- Floor quantity is `polygonArea` of the outline, in square feet.

### Photos fail

- The file must be an image. A bad file sets “Could not read that image.”
- After choosing a plan photo, the next click on the plan places the mark. Esc cancels.
- Sixteen photos is the limit. The status line says so.
- The photo tray and the plan mark are separate: the mark is numbered; the picture is in the Quote tray.
- A full storage quota sets “This browser could not store the whole project. Try fewer photos.”

### The PDF fails

- The console or status should say “The PDF library did not load” if `vendor/jspdf.umd.min.js` did not run. Confirm `index.html` loads that file before `js/app.js`.
- Export uses `renderPlanImage` in `draw.js`, then `exportQuotePdf` in `pdf.js`. A thrown error becomes the status text.
- The current PDF is portrait letter. A landscape page is not in this code.

### Reload loses the work

- The save runs about 200 ms after a change, and again on `pagehide`.
- The key must be `tsc-estimator-v1` in this origin. A different host or port is a different store.
- Private windows and blocked storage will not keep the project.
- Clear plan removes the drawing, scope, and photos from this browser. Undo can restore that once, in the same session.
