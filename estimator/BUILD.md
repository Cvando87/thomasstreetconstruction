# Estimator build log

This file is the log for the browser plan-and-estimate prototype. A later reader with no chat history should be able to open the build, see what is in the code, and check unfinished work.

Recorded 2026-12-19 from the code on `cursor/home-design-estimator-bc75` and from opening the served page. A click-through of the phone requests was done the same day, through commit `d6ca0cb`. Items that check marked missing or partial are recorded below with that date. Do not treat a request as shipped unless a check below still passes.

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
- Flooring’s flyout still offers Decking, Hardwood, Tile, and Stone. Those items are text labels. Partial, checked 2026-12-19.
- Components’ flyout still offers Cabinet, Window, Door, Garage door, and Front entry as text labels, so those marks can still be placed after the grids were removed. Partial, checked 2026-12-19.
- Right side tabs are Quote and Edit. There is no Notes tab.
- The sheet is a white 2D plan with black walls and no 3D view. The Chief Architect look is only partly matched, checked 2026-12-19.
- Phone editing was checked at 390 width only, on 2026-12-19. Plan, Tools, Quote, and Edit switched the sheet, and an outlet placed from Tools snapped to a wall. Tablet width was not checked on its own.

Also checked on 2026-12-19 by using the tools: snap and auto-rotate, the Edit menu, interior walls on an exterior run, floor corner and side drags, herringbone hardwood, the decking options panel, splitter, beam, framing joists, stairs, hover names on the icon tools, and a portrait PDF that can include a plan photo.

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

### 2026-12-19 — Phone requests checked on the served page

The served estimator was opened and the tools were used. Results below replace the earlier unverified marks.

Missing, checked 2026-12-19:

- Camera cone. A plan photo is a numbered circle. Placing one and clicking it showed no direction cone.
- Click a photo mark to open the picture. Selecting the mark opened Edit with “Photo mark” and no picture. The Quote photo tray did show the image. The exported PDF listed the photo as plan mark 1.
- Picture note and scope spots. Clicking the photo mark showed no note spot and no scope-of-work spot for what is in the picture.
- Freeform notes tab on a selected object. A selected cabinet, floor, and photo still showed only Quote and Edit. Scope lines still have a Notes field. That field is a scope line.
- Landscape PDF. File, Export PDF wrote letter portrait, 612 by 792 points. The plan is above the scope. There is no landscape page.
- Gmail link access. No Gmail field and no share link. There is also no sign-in.
- Voice notes. No record control.
- Expandable stickers. No sticker control.

Partial, checked 2026-12-19:

- Flooring and Components still use text labels. Flooring opens Decking, Hardwood, Tile, and Stone. Components opens Cabinet, Window, Door, Garage door, and Front entry. The decking, stairs, beam, framing, and railing icons do show a name on hover.
- The Chief Architect look is only partly matched. The sheet is a white 2D plan with a foot grid, black walls, and gray fills, and there is no 3D view. It is not a full Chief Architect workspace.
- Phone editing was checked at 390 width only. The sheet switched among Plan, Tools, Quote, and Edit, and an outlet placed from Tools snapped to a wall. A physical phone and a separate tablet pass were not used.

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
| Voice notes | Missing, checked 2026-12-19. No record control. Done when a later reader can record or attach a voice note, reload, and hear or read it back. |
| Expandable stickers | Missing, checked 2026-12-19. No sticker control. Done when a later reader can place a sticker, expand it, and see the extra content. |
| Emailed Gmail link access | Missing, checked 2026-12-19. No Gmail field and no share link. Done when a later reader can open a project from a link sent by Gmail. |
| Photo camera cone | Missing, checked 2026-12-19. The plan mark is a numbered circle. Done when placing a photo draws the direction it was taken from, and the cone is still there after reload. |
| Picture opens on click | Missing, checked 2026-12-19. Clicking the plan mark did not open the picture. The tray shows the image. Done when a click on the plan mark opens the picture. |
| Picture note and scope spots | Missing, checked 2026-12-19. Done when a photo has a place for a note and a scope entry about what is in the picture. |
| Freeform notes tab | Missing, checked 2026-12-19. Selected objects showed Quote and Edit only. Done when selecting a plan object opens notes that are not scope lines. |
| Landscape PDF | Missing, checked 2026-12-19. Export was letter portrait, 612 by 792. Done when export is landscape, with the plan at the top and scope, pictures, and notes on the right. |
| Product icons | Partial, checked 2026-12-19. Flooring and Components still use text labels. Done when those labels are icons and hover shows the product name. |
| Chief Architect look | Partial, checked 2026-12-19. The sheet is a 2D plan with no 3D view, and the Chief Architect look is only partly matched. |
| Phone and tablet editing | Partial, checked 2026-12-19 at 390 width only. Done when the same editing is checked on a tablet width as well. |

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
