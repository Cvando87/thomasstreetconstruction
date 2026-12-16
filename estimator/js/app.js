import {
  MARKS,
  SYMBOL_LIST,
  SYMBOLS,
  TRADES,
  beamTemplate,
  boardTemplate,
  floorDefaults,
  floorMaterial,
  floorTemplate,
  framingTemplate,
  planToolFamilies,
  railingTemplate,
  stairTemplate,
  toolPanels,
  kindDepth,
  markDefaults,
  symbolTemplate,
  wallTemplate,
} from "./catalog.js";
import { drawPlan, paintSymbolIcon } from "./draw.js";
import {
  billableWallLength,
  clamp,
  dist,
  distToSegment,
  formatFeet,
  frameView,
  floorRotateHandle,
  hitPolygonEdge,
  hitPolygonVertex,
  hitSymbol,
  hitSymbolHandle,
  hitWall,
  movePolygonEdge,
  polygonArea,
  polygonCentroid,
  pointInPolygon,
  splitPolygon,
  resizeSymbol,
  rotatePoints,
  roundQty,
  snapAngleToWalls,
  snapFloorPoint,
  snapInteriorWall,
  snapPoint,
  snapPolygonToWalls,
  snapSymbolPose,
  snapToExteriorPoint,
  snapValue,
  wallLength,
  worldToLocal,
} from "./geometry.js";
import { exportQuotePdf } from "./pdf.js";
import { buildQuoteContext, placeholderDraft } from "./quote-context.js";

const STORAGE_KEY = "tsc-estimator-v1";

const doc = loadProject();
const ui = {
  tool: "select",
  armed: null,
  selection: null,
  draft: null,
  cursor: null,
  pendingPhoto: null,
  space: false,
  drag: null,
  pan: null,
  gesture: null,
  focusLineId: null,
  snapLabel: "",
  wallRole: "exterior",
  floorMaterial: "deck",
  deckStyle: null,
  boardInches: 6,
  boardAcross: false,
  stairWidth: 3,
  joistInches: 16,
  sideTab: "quote",
  openFamily: null,
  openMenu: null,
  openPanel: null,
  openChoice: null,
};
const past = [];
const scopeRows = new Map();
const photoRows = new Map();

const canvas = document.getElementById("plan");
const stage = document.getElementById("stage");
const ctx = canvas.getContext("2d");

function uid(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}

function defaultProject() {
  return {
    version: 1,
    projectName: "",
    clientName: "",
    jobType: "remodel",
    sheet: "floor",
    snap: true,
    view: { panX: 48, panY: 48, zoom: 16 },
    walls: [],
    floors: [],
    symbols: [],
    lines: [],
    photos: [],
    beams: [],
    boards: [],
    stairs: [],
    railings: [],
    framing: [],
  };
}

function loadProject() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProject();
    return normalize(JSON.parse(raw));
  } catch {
    return defaultProject();
  }
}

function normalize(raw) {
  const project = defaultProject();
  if (!raw || typeof raw !== "object") return project;
  project.projectName = String(raw.projectName || "");
  project.clientName = String(raw.clientName || "");
  project.jobType = TRADES.some((trade) => trade.id === raw.jobType) ? raw.jobType : "remodel";
  project.sheet = raw.sheet === "exterior" ? "exterior" : "floor";
  project.snap = raw.snap !== false;
  const view = raw.view || {};
  project.view = {
    panX: Number.isFinite(view.panX) ? view.panX : 48,
    panY: Number.isFinite(view.panY) ? view.panY : 48,
    zoom: clamp(Number.isFinite(view.zoom) ? view.zoom : 16, 6, 80),
  };
  project.walls = Array.isArray(raw.walls) ? raw.walls.map(cleanWall).filter(Boolean) : [];
  project.floors = Array.isArray(raw.floors) ? raw.floors.map(cleanFloor).filter(Boolean) : [];
  project.symbols = Array.isArray(raw.symbols) ? raw.symbols.map(cleanSymbol).filter(Boolean) : [];
  project.lines = Array.isArray(raw.lines) ? raw.lines.filter((line) => line && line.id).map(cleanLine) : [];
  project.photos = Array.isArray(raw.photos) ? raw.photos.filter(validPhoto) : [];
  project.beams = Array.isArray(raw.beams) ? raw.beams.map(cleanSpan).filter(Boolean) : [];
  project.boards = Array.isArray(raw.boards) ? raw.boards.map(cleanBoard).filter(Boolean) : [];
  project.stairs = Array.isArray(raw.stairs) ? raw.stairs.map(cleanStair).filter(Boolean) : [];
  project.railings = Array.isArray(raw.railings) ? raw.railings.map(cleanSpan).filter(Boolean) : [];
  project.framing = Array.isArray(raw.framing) ? raw.framing.map(cleanFrame).filter(Boolean) : [];
  return project;
}

function cleanPoint(point) {
  if (!Number.isFinite(point?.x) || !Number.isFinite(point?.y)) return null;
  return { x: point.x, y: point.y };
}

function cleanSpan(mark) {
  const a = cleanPoint(mark?.a);
  const b = cleanPoint(mark?.b);
  if (!mark?.id || !a || !b) return null;
  return { id: String(mark.id), a, b };
}

function cleanBoard(mark) {
  const span = cleanSpan(mark);
  if (!span) return null;
  const inches = [4, 6, 8].includes(mark.inches) ? mark.inches : 6;
  return { ...span, kind: mark.kind === "splitter" ? "splitter" : "single", inches, floorId: mark.floorId ? String(mark.floorId) : null };
}

function cleanStair(mark) {
  const span = cleanSpan(mark);
  if (!span) return null;
  return { ...span, width: mark.width === 4 ? 4 : 3 };
}

function cleanFrame(mark) {
  if (!mark?.id || !mark.floorId) return null;
  return { id: String(mark.id), floorId: String(mark.floorId), inches: mark.inches === 12 ? 12 : 16 };
}

function validWall(wall) {
  if (!wall?.id) return false;
  if (wall.kind === "rect") {
    return [wall.x, wall.y, wall.w, wall.h].every(Number.isFinite) && wall.w > 0 && wall.h > 0;
  }
  return (
    wall.kind === "poly" &&
    Array.isArray(wall.points) &&
    wall.points.length >= 2 &&
    wall.points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))
  );
}

function cleanWall(wall) {
  if (!validWall(wall)) return null;
  const role = wall.role === "interior" || wall.role === "exterior" ? wall.role : wall.kind === "rect" ? "interior" : "exterior";
  if (wall.kind === "rect") {
    return { id: String(wall.id), kind: "rect", x: wall.x, y: wall.y, w: wall.w, h: wall.h, role };
  }
  return {
    id: String(wall.id),
    kind: "poly",
    role,
    closed: Boolean(wall.closed),
    points: wall.points.map((point) => ({ x: point.x, y: point.y })),
  };
}

function cleanFloor(floor) {
  const material = floorMaterial(floor?.material);
  const points = Array.isArray(floor?.points)
    ? floor.points.filter((point) => Number.isFinite(point?.x) && Number.isFinite(point?.y))
    : [];
  if (!floor?.id || points.length < 3) return null;
  const defaults = floorDefaults(material.id);
  return {
    id: String(floor.id),
    material: material.id,
    points: points.map((point) => ({ x: point.x, y: point.y })),
    style: material.styles.includes(floor.style) ? floor.style : defaults.style,
    variant: material.kinds.includes(floor.variant) ? floor.variant : defaults.variant,
    brand: typeof floor.brand === "string" ? floor.brand : defaults.brand,
    boardInches: [4, 6, 8].includes(floor.boardInches) ? floor.boardInches : 6,
    boardAcross: Boolean(floor.boardAcross),
  };
}

function validSymbol(sym) {
  return (
    sym?.id &&
    SYMBOLS[sym.type] &&
    [sym.x, sym.y, sym.w, sym.h].every(Number.isFinite) &&
    sym.w > 0 &&
    sym.h > 0
  );
}

function cleanSymbol(sym) {
  if (!validSymbol(sym)) return null;
  const mark = MARKS[sym.type];
  const defaults = markDefaults(sym.type);
  let rot = Number(sym.rot);
  if (!Number.isFinite(rot)) rot = 0;
  rot = ((rot % 360) + 360) % 360;
  return {
    id: String(sym.id),
    type: sym.type,
    x: sym.x,
    y: sym.y,
    w: sym.w,
    h: sym.h,
    rot,
    style: mark.styles.includes(sym.style) ? sym.style : defaults.style,
    variant: mark.kinds.some((item) => item.id === sym.variant) ? sym.variant : defaults.variant,
    brand: typeof sym.brand === "string" ? sym.brand : defaults.brand,
  };
}

function validPhoto(photo) {
  return photo?.id && typeof photo.dataUrl === "string" && photo.dataUrl.startsWith("data:image/");
}

function cleanLine(line) {
  return {
    id: String(line.id),
    sourceKind: line.sourceKind === "wall" || line.sourceKind === "symbol" || line.sourceKind === "floor" ? line.sourceKind : null,
    sourceId: line.sourceId ? String(line.sourceId) : null,
    detached: Boolean(line.detached),
    trade: TRADES.some((trade) => trade.id === line.trade) ? line.trade : "remodel",
    description: String(line.description || ""),
    qty: line.qty === "" || line.qty == null ? "" : roundQty(line.qty),
    unit: String(line.unit || "ea"),
    price: String(line.price || ""),
    notes: String(line.notes || ""),
    symbolType: line.symbolType || null,
    kind: line.kind === "coordination" ? "coordination" : "trade",
    touched: Boolean(line.touched),
    qtyLocked: Boolean(line.qtyLocked),
    wordingLocked: Boolean(line.wordingLocked),
    style: String(line.style || ""),
    variant: String(line.variant || ""),
    brand: String(line.brand || ""),
  };
}

function saveNow() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
    return true;
  } catch {
    setStatus("This browser could not store the whole project. Try fewer photos.");
    return false;
  }
}

let saveTimer = 0;
function scheduleSave() {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(saveNow, 200);
}

function snapshot() {
  return JSON.stringify({
    projectName: doc.projectName,
    clientName: doc.clientName,
    jobType: doc.jobType,
    sheet: doc.sheet,
    snap: doc.snap,
    walls: doc.walls,
    floors: doc.floors,
    symbols: doc.symbols,
    lines: doc.lines,
    photos: doc.photos,
    beams: doc.beams,
    boards: doc.boards,
    stairs: doc.stairs,
    railings: doc.railings,
    framing: doc.framing,
  });
}

function remember() {
  past.push(snapshot());
  if (past.length > 25) past.shift();
}

function restore(raw) {
  const data = JSON.parse(raw);
  doc.projectName = data.projectName || "";
  doc.clientName = data.clientName || "";
  doc.jobType = data.jobType || "remodel";
  doc.sheet = data.sheet || "floor";
  doc.snap = data.snap !== false;
  doc.walls = data.walls || [];
  doc.floors = data.floors || [];
  doc.symbols = data.symbols || [];
  doc.lines = data.lines || [];
  doc.photos = data.photos || [];
  doc.beams = data.beams || [];
  doc.boards = data.boards || [];
  doc.stairs = data.stairs || [];
  doc.railings = data.railings || [];
  doc.framing = data.framing || [];
}

function undo() {
  const raw = past.pop();
  if (!raw) {
    setStatus("Nothing to undo.");
    return;
  }
  restore(raw);
  ui.selection = null;
  ui.draft = null;
  ui.drag = null;
  saveNow();
  syncAll();
  setStatus("Undid the last plan change.");
}

function setStatus(message) {
  const el = document.getElementById("status");
  if (el) el.textContent = message || "";
}

function lineById(id) {
  return doc.lines.find((line) => line.id === id) || null;
}
function symbolById(id) {
  return doc.symbols.find((sym) => sym.id === id) || null;
}
function floorById(id) {
  return doc.floors.find((floor) => floor.id === id) || null;
}
function wallById(id) {
  return doc.walls.find((wall) => wall.id === id) || null;
}
function photoById(id) {
  return doc.photos.find((photo) => photo.id === id) || null;
}

function baseLine(fields) {
  return cleanLine({
    id: uid("line"),
    sourceKind: fields.sourceKind || null,
    sourceId: fields.sourceId || null,
    detached: false,
    trade: fields.trade,
    description: fields.description,
    qty: fields.qty,
    unit: fields.unit,
    price: "",
    notes: fields.notes || "",
    symbolType: fields.symbolType || null,
    kind: fields.kind || "trade",
    touched: false,
    qtyLocked: false,
    style: fields.style || "",
    variant: fields.variant || "",
    brand: fields.brand || "",
  });
}

function syncDerivedQty() {
  for (const line of doc.lines) {
    if (line.detached || !line.sourceId) continue;
    if (line.sourceKind === "symbol") {
      const sym = symbolById(line.sourceId);
      if (!sym) continue;
      const next = symbolTemplate(sym);
      if (!line.qtyLocked) line.qty = next.qty;
      if (!line.wordingLocked) {
        line.description = next.description;
        line.notes = next.notes;
        line.style = next.style;
        line.variant = next.variant;
        line.brand = next.brand;
      }
    } else if (line.sourceKind === "wall") {
      const wall = wallById(line.sourceId);
      if (!wall) continue;
      const next = wallTemplate(wall, doc.jobType, doc.walls);
      if (!line.qtyLocked) line.qty = next.qty;
      if (!line.wordingLocked) {
        line.description = next.description;
        line.notes = next.notes;
      }
    } else if (line.sourceKind === "floor") {
      const floor = floorById(line.sourceId);
      if (!floor) continue;
      const next = floorTemplate(floor);
      if (!line.qtyLocked) line.qty = next.qty;
      if (!line.wordingLocked) {
        line.description = next.description;
        line.notes = next.notes;
        line.trade = next.trade;
        line.unit = next.unit;
        line.style = next.style;
        line.variant = next.variant;
        line.brand = next.brand;
      }
    } else if (line.sourceKind === "beam") {
      const beam = doc.beams.find((item) => item.id === line.sourceId);
      if (!beam) continue;
      const next = beamTemplate(beam);
      if (!line.qtyLocked) line.qty = next.qty;
      if (!line.wordingLocked) {
        line.description = next.description;
        line.notes = next.notes;
      }
    } else if (line.sourceKind === "board") {
      const board = doc.boards.find((item) => item.id === line.sourceId);
      if (!board) continue;
      const next = boardTemplate(board);
      if (!line.qtyLocked) line.qty = next.qty;
      if (!line.wordingLocked) {
        line.description = next.description;
        line.notes = next.notes;
      }
    } else if (line.sourceKind === "stair") {
      const stair = doc.stairs.find((item) => item.id === line.sourceId);
      if (!stair) continue;
      const next = stairTemplate(stair);
      if (!line.qtyLocked) line.qty = next.qty;
      if (!line.wordingLocked) {
        line.description = next.description;
        line.notes = next.notes;
      }
    } else if (line.sourceKind === "framing") {
      const frame = doc.framing.find((item) => item.id === line.sourceId);
      if (!frame) continue;
      const next = framingTemplate(frame, floorById(frame.floorId));
      if (!line.qtyLocked) line.qty = next.qty;
      if (!line.wordingLocked) {
        line.description = next.description;
        line.notes = next.notes;
      }
    } else if (line.sourceKind === "railing") {
      const rail = doc.railings.find((item) => item.id === line.sourceId);
      if (!rail) continue;
      const next = railingTemplate(rail);
      if (!line.qtyLocked) line.qty = next.qty;
      if (!line.wordingLocked) {
        line.description = next.description;
        line.notes = next.notes;
      }
    }
  }
}

function poseFor(sym, point) {
  return snapSymbolPose(sym, point, {
    walls: doc.walls,
    symbols: doc.symbols,
    grid: doc.snap,
    mount: MARKS[sym.type]?.mount || "center",
    selfId: sym.id,
  });
}

function snapStatus(pose) {
  if (pose?.snapped === "wall") return "Snapped to the wall.";
  if (pose?.snapped === "symbol") {
    const label = SYMBOLS[pose.symbolType]?.label || "mark";
    return `Snapped to the ${label.toLowerCase()}.`;
  }
  return "";
}

function reseatSymbol(sym) {
  const pose = poseFor(sym, { x: sym.x, y: sym.y });
  if (!pose.snapped) return;
  sym.x = pose.x;
  sym.y = pose.y;
  sym.rot = pose.rot;
}

function unlockWording(sym) {
  const line = doc.lines.find((item) => item.sourceKind === "symbol" && item.sourceId === sym.id && !item.detached);
  if (line) line.wordingLocked = false;
}

function unlockFloor(floor) {
  const line = doc.lines.find((item) => item.sourceKind === "floor" && item.sourceId === floor.id && !item.detached);
  if (line) line.wordingLocked = false;
}

function placeSymbol(type, point) {
  const spec = SYMBOLS[type];
  if (!spec) return;
  const defaults = markDefaults(type);
  const pose = poseFor({ id: "new", type, w: spec.w, h: spec.h, rot: 0 }, point);
  remember();
  const sym = {
    id: uid("sym"),
    type,
    x: pose.x,
    y: pose.y,
    w: spec.w,
    h: spec.h,
    rot: pose.rot,
    ...defaults,
  };
  doc.symbols.push(sym);
  const line = baseLine({ ...symbolTemplate(sym), sourceKind: "symbol", sourceId: sym.id });
  doc.lines.push(line);
  ui.selection = { kind: "symbol", id: sym.id };
  ui.focusLineId = line.id;
  saveNow();
  syncAll();
  const snapped = snapStatus(pose);
  setStatus(snapped || `Placed ${spec.label.toLowerCase()}. Click to place another, or Esc to stop.`);
}

function addWall(wall) {
  if (wall.role === "interior") snapInteriorWall(wall, doc.walls, doc.snap);
  remember();
  doc.walls.push(wall);
  const line = baseLine({ ...wallTemplate(wall, doc.jobType, doc.walls), sourceKind: "wall", sourceId: wall.id });
  doc.lines.push(line);
  ui.selection = { kind: "wall", id: wall.id };
  ui.focusLineId = line.id;
  ui.draft = null;
  saveNow();
  syncAll();
  const overlap = wall.role === "interior" && wallLength(wall) - billableWallLength(wall, doc.walls) > 0.05;
  setStatus(
    overlap
      ? "Interior wall snapped to the exterior. The shared edge stays on the exterior run."
      : wall.kind === "rect"
        ? "Room added to the scope."
        : wall.role === "interior"
          ? "Interior wall added to the scope."
          : "Exterior wall added to the scope.",
  );
}

function addWallPoint(point) {
  point = ui.wallRole === "interior" ? snapToExteriorPoint(point, doc.walls, doc.snap) : snapPoint(point, doc.snap);
  if (!ui.draft || ui.draft.kind !== "poly") {
    ui.draft = { kind: "poly", points: [point], cursor: point };
    syncChrome();
    draw();
    return;
  }
  const points = ui.draft.points;
  const last = points[points.length - 1];
  if (dist(last, point) < 0.25) return;
  const first = points[0];
  if (points.length >= 3 && dist(first, point) < 0.75) {
    ui.draft.closed = true;
    finishWall();
    return;
  }
  points.push(point);
  ui.draft.cursor = point;
  syncChrome();
  draw();
}

function finishWall() {
  const draft = ui.draft;
  if (!draft || draft.kind !== "poly") return;
  const points = draft.points.filter((point, index, all) => {
    if (index === 0) return true;
    return dist(point, all[index - 1]) >= 0.2;
  });
  ui.draft = null;
  if (points.length < 2) {
    syncChrome();
    draw();
    setStatus("A wall needs two points.");
    return;
  }
  addWall({
    id: uid("wall"),
    kind: "poly",
    role: ui.wallRole === "interior" ? "interior" : "exterior",
    points,
    closed: Boolean(draft.closed),
  });
}

function roomClick(point) {
  point = snapToExteriorPoint(point, doc.walls, doc.snap);
  if (!ui.draft || ui.draft.kind !== "rect") {
    ui.draft = { kind: "rect", anchor: point, cursor: point };
    syncChrome();
    draw();
    return;
  }
  const anchor = ui.draft.anchor;
  const x = Math.min(anchor.x, point.x);
  const y = Math.min(anchor.y, point.y);
  const w = Math.abs(point.x - anchor.x);
  const h = Math.abs(point.y - anchor.y);
  ui.draft = null;
  if (w < 1 || h < 1) {
    syncChrome();
    draw();
    setStatus("A room needs at least a foot each way.");
    return;
  }
  addWall({ id: uid("wall"), kind: "rect", role: "interior", x, y, w, h });
}

function addFloor(floor) {
  remember();
  doc.floors.push(floor);
  const line = baseLine({ ...floorTemplate(floor), sourceKind: "floor", sourceId: floor.id });
  doc.lines.push(line);
  ui.selection = { kind: "floor", id: floor.id };
  ui.focusLineId = line.id;
  ui.draft = null;
  ui.tool = "select";
  saveNow();
  syncAll();
  setStatus(`${floorMaterial(floor.material).label} added to the scope. Drag a corner or a side to change the area.`);
}

function addFloorPoint(point) {
  point = snapFloorPoint(point, { walls: doc.walls, floors: doc.floors, grid: doc.snap });
  if (!ui.draft || ui.draft.kind !== "floor") {
    ui.draft = { kind: "floor", material: ui.floorMaterial, points: [point], cursor: point };
    syncChrome();
    draw();
    return;
  }
  const points = ui.draft.points;
  const last = points[points.length - 1];
  if (dist(last, point) < 0.25) return;
  if (points.length >= 3 && dist(points[0], point) < 0.75) {
    finishFloor();
    return;
  }
  points.push(point);
  ui.draft.cursor = point;
  syncChrome();
  draw();
}

function finishFloor() {
  const draft = ui.draft;
  if (!draft || draft.kind !== "floor") return;
  const points = draft.points.filter((point, index, all) => index === 0 || dist(point, all[index - 1]) >= 0.2);
  ui.draft = null;
  if (points.length < 3 || polygonArea(points) < 1) {
    syncChrome();
    draw();
    setStatus("A floor needs a closed outline with some area.");
    return;
  }
  const material = draft.material || ui.floorMaterial;
  const defaults = floorDefaults(material);
  if (material === "deck") {
    defaults.boardInches = ui.boardInches;
    defaults.boardAcross = ui.boardAcross;
    if (ui.deckStyle) defaults.style = ui.deckStyle;
  }
  ui.deckStyle = null;
  addFloor({
    id: uid("floor"),
    material,
    points,
    ...defaults,
  });
}

function pushMark(listName, mark, template, sourceKind, status) {
  remember();
  doc[listName].push(mark);
  const line = baseLine({ ...template, sourceKind, sourceId: mark.id });
  doc.lines.push(line);
  ui.selection = { kind: sourceKind === "board" ? "board" : sourceKind, id: mark.id };
  ui.focusLineId = line.id;
  ui.draft = null;
  saveNow();
  syncAll();
  setStatus(status);
}

function twoPointDraft(kind, point) {
  point = snapPoint(point, doc.snap);
  if (!ui.draft || ui.draft.kind !== kind) {
    ui.draft = { kind, a: point, cursor: point };
    syncChrome();
    draw();
    return null;
  }
  const start = ui.draft.a;
  ui.draft = null;
  if (dist(start, point) < 0.5) {
    syncChrome();
    draw();
    setStatus("That run is too short.");
    return null;
  }
  return { a: start, b: point };
}

function deckUnder(point) {
  for (let i = doc.floors.length - 1; i >= 0; i -= 1) {
    const floor = doc.floors[i];
    if (floor.material === "deck" && pointInPolygon(point, floor.points)) return floor;
  }
  return null;
}

function placeSplitter(point) {
  const span = twoPointDraft("deck-board", point);
  if (!span) return;
  let cut = null;
  let floor = null;
  for (let i = doc.floors.length - 1; i >= 0; i -= 1) {
    const candidate = doc.floors[i];
    if (candidate.material !== "deck") continue;
    const next = splitPolygon(candidate.points, span.a, span.b);
    if (next) {
      floor = candidate;
      cut = next;
      break;
    }
  }
  if (!cut || !floor) {
    syncChrome();
    draw();
    setStatus("Lay the splitter across a deck.");
    return;
  }
  remember();
  floor.points = cut.parts[0];
  unlockFloor(floor);
  const other = {
    id: uid("floor"),
    material: floor.material,
    points: cut.parts[1],
    style: floor.style,
    variant: floor.variant,
    brand: floor.brand,
    boardInches: floor.boardInches,
    boardAcross: floor.boardAcross,
  };
  doc.floors.push(other);
  doc.lines.push(baseLine({ ...floorTemplate(other), sourceKind: "floor", sourceId: other.id }));
  const board = {
    id: uid("board"),
    kind: "splitter",
    a: cut.a,
    b: cut.b,
    inches: ui.boardInches,
    floorId: floor.id,
  };
  doc.boards.push(board);
  doc.lines.push(baseLine({ ...boardTemplate(board), sourceKind: "board", sourceId: board.id }));
  syncDerivedQty();
  ui.selection = { kind: "board", id: board.id };
  ui.draft = null;
  saveNow();
  syncAll();
  setStatus("Splitter laid. The deck span is now two sections.");
}

function placeOneBoard(point) {
  const span = twoPointDraft("deck-one", point);
  if (!span) return;
  const deck = deckUnder(span.a);
  if (!deck || !pointInPolygon(span.b, deck.points)) {
    syncChrome();
    draw();
    setStatus("Lay the board inside the deck.");
    return;
  }
  const board = { id: uid("board"), kind: "single", a: span.a, b: span.b, inches: ui.boardInches, floorId: deck.id };
  pushMark("boards", board, boardTemplate(board), "board", "Board placed in the deck.");
}

function placeBeam(point) {
  const span = twoPointDraft("beam", point);
  if (!span) return;
  const beam = { id: uid("beam"), ...span };
  pushMark("beams", beam, beamTemplate(beam), "beam", "Beam added to the scope.");
}

function placeStair(point) {
  const span = twoPointDraft("stairs", point);
  if (!span) return;
  const stair = { id: uid("stair"), ...span, width: ui.stairWidth };
  pushMark("stairs", stair, stairTemplate(stair), "stair", "Straight stair added to the scope.");
}

function placeRailing(point) {
  const span = twoPointDraft("railing", point);
  if (!span) return;
  const rail = { id: uid("rail"), ...span };
  pushMark("railings", rail, railingTemplate(rail), "railing", "Railing added to the scope.");
}

function placeFraming(point) {
  const snapped = snapPoint(point, doc.snap);
  const deck = deckUnder(snapped);
  if (!deck) {
    setStatus("Click a deck to show the joists under it.");
    return;
  }
  if (doc.framing.some((frame) => frame.floorId === deck.id)) {
    setStatus("That deck already has one joist layout.");
    return;
  }
  const frame = { id: uid("frame"), floorId: deck.id, inches: ui.joistInches };
  pushMark("framing", frame, framingTemplate(frame, deck), "framing", "Joists shown as one layout under the deck.");
}

function deckTargets() {
  if (ui.selection?.kind === "floor") {
    const floor = floorById(ui.selection.id);
    if (floor?.material === "deck") return [floor];
  }
  const decks = doc.floors.filter((floor) => floor.material === "deck");
  return decks.length ? decks : [];
}

function applyBoardSetting(choice) {
  remember();
  if (choice.inches) ui.boardInches = choice.inches;
  if (typeof choice.across === "boolean") ui.boardAcross = choice.across;
  const targets = deckTargets();
  for (const floor of targets) {
    if (choice.inches) floor.boardInches = choice.inches;
    if (typeof choice.across === "boolean") floor.boardAcross = choice.across;
    unlockFloor(floor);
  }
  saveNow();
  syncAll();
  if (choice.inches) setStatus(`Board size is ${choice.inches} inches.`);
  else setStatus(choice.across ? "Boards run across the first edge." : "Boards run along the first edge.");
}

function applyStairWidth(choice) {
  ui.stairWidth = choice.width === 4 ? 4 : 3;
  setStatus(`Straight stairs will be ${ui.stairWidth} feet wide.`);
}

function applyJoistSpacing(choice) {
  remember();
  ui.joistInches = choice.inches === 12 ? 12 : 16;
  for (const frame of doc.framing) frame.inches = ui.joistInches;
  syncDerivedQty();
  saveNow();
  syncAll();
  setStatus(`Joists are ${ui.joistInches} inches on center.`);
}

function floorRect(material, center) {
  const w = material === "deck" ? 12 : 10;
  const h = material === "deck" ? 10 : 8;
  return {
    id: uid("floor"),
    material,
    ...floorDefaults(material),
    points: [
      { x: center.x - w / 2, y: center.y - h / 2 },
      { x: center.x + w / 2, y: center.y - h / 2 },
      { x: center.x + w / 2, y: center.y + h / 2 },
      { x: center.x - w / 2, y: center.y + h / 2 },
    ],
  };
}

function releaseLine(line) {
  if (!line) return;
  if (line.touched || line.qtyLocked) {
    line.detached = true;
    line.sourceId = null;
    line.sourceKind = null;
    setStatus("Mark removed. The edited line stays, detached from the plan.");
    return;
  }
  for (const photo of doc.photos) {
    if (photo.lineId === line.id) {
      photo.lineId = null;
      if (photo.target === "line") photo.target = "loose";
    }
  }
  doc.lines = doc.lines.filter((item) => item.id !== line.id);
  setStatus("Removed the mark and its scope line.");
}

function deleteSelection() {
  const sel = ui.selection;
  if (!sel) return;
  remember();
  if (sel.kind === "photo") {
    doc.photos = doc.photos.filter((photo) => photo.id !== sel.id);
    setStatus("Photo removed.");
  } else if (sel.kind === "wall") {
    const line = doc.lines.find((item) => item.sourceKind === "wall" && item.sourceId === sel.id && !item.detached);
    doc.walls = doc.walls.filter((wall) => wall.id !== sel.id);
    if (line) releaseLine(line);
    else setStatus("Mark removed.");
  } else if (sel.kind === "floor") {
    const line = doc.lines.find((item) => item.sourceKind === "floor" && item.sourceId === sel.id && !item.detached);
    const frames = doc.framing.filter((frame) => frame.floorId === sel.id);
    doc.floors = doc.floors.filter((floor) => floor.id !== sel.id);
    doc.framing = doc.framing.filter((frame) => frame.floorId !== sel.id);
    if (line) releaseLine(line);
    for (const frame of frames) {
      const frameLine = doc.lines.find((item) => item.sourceKind === "framing" && item.sourceId === frame.id && !item.detached);
      if (frameLine) releaseLine(frameLine);
    }
    if (!line && !frames.length) setStatus("Floor removed.");
  } else if (sel.kind === "symbol") {
    const line = doc.lines.find((item) => item.sourceKind === "symbol" && item.sourceId === sel.id && !item.detached);
    doc.symbols = doc.symbols.filter((sym) => sym.id !== sel.id);
    if (line) releaseLine(line);
    else setStatus("Mark removed.");
  } else if (sel.kind === "beam" || sel.kind === "board" || sel.kind === "stair" || sel.kind === "railing" || sel.kind === "framing") {
    const listName = sel.kind === "stair" ? "stairs" : sel.kind === "beam" ? "beams" : sel.kind === "board" ? "boards" : sel.kind === "railing" ? "railings" : "framing";
    const line = doc.lines.find((item) => item.sourceKind === sel.kind && item.sourceId === sel.id && !item.detached);
    doc[listName] = doc[listName].filter((item) => item.id !== sel.id);
    if (line) releaseLine(line);
    else setStatus("Mark removed.");
  }
  ui.selection = null;
  saveNow();
  syncAll();
}

function removeLine(id) {
  const line = lineById(id);
  if (!line) return;
  remember();
  for (const photo of doc.photos) {
    if (photo.lineId === id) {
      photo.lineId = null;
      if (photo.target === "line") photo.target = "loose";
    }
  }
  doc.lines = doc.lines.filter((item) => item.id !== id);
  saveNow();
  syncAll();
  setStatus(line.sourceId ? "Line removed. The mark is still on the plan." : "Line removed.");
}

function rotateSelection(delta) {
  if (ui.selection?.kind !== "symbol") return;
  const sym = symbolById(ui.selection.id);
  if (!sym) return;
  remember();
  sym.rot = (((sym.rot || 0) + delta) % 360 + 360) % 360;
  saveNow();
  syncAll();
}

function hitTest(world) {
  const zoom = doc.view.zoom;
  const photos = doc.photos.filter((photo) => photo.target === "plan");
  for (let i = photos.length - 1; i >= 0; i -= 1) {
    const photo = photos[i];
    if (Math.hypot(world.x - photo.x, world.y - photo.y) <= Math.max(1.3, 16 / zoom)) {
      return { kind: "photo", id: photo.id };
    }
  }
  const spanHit = (list, kind) => {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const mark = list[i];
      if (mark.a && mark.b && distToSegment(world, mark.a, mark.b) <= Math.max(0.45, 12 / zoom)) {
        return { kind, id: mark.id };
      }
    }
    return null;
  };
  const span = spanHit(doc.stairs, "stair") || spanHit(doc.beams, "beam") || spanHit(doc.railings, "railing") || spanHit(doc.boards, "board");
  if (span) return span;
  for (let i = doc.symbols.length - 1; i >= 0; i -= 1) {
    if (hitSymbol(doc.symbols[i], world.x, world.y, zoom)) {
      return { kind: "symbol", id: doc.symbols[i].id };
    }
  }
  for (let i = doc.floors.length - 1; i >= 0; i -= 1) {
    const floor = doc.floors[i];
    if (
      pointInPolygon(world, floor.points) ||
      hitPolygonVertex(floor.points, world, zoom) >= 0 ||
      hitPolygonEdge(floor.points, world, zoom) >= 0
    ) {
      return { kind: "floor", id: floor.id };
    }
  }
  for (let i = doc.walls.length - 1; i >= 0; i -= 1) {
    if (hitWall(doc.walls[i], world, zoom)) return { kind: "wall", id: doc.walls[i].id };
  }
  return null;
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const width = canvas.clientWidth || rect.width || 1;
  const height = canvas.clientHeight || rect.height || 1;
  return {
    x: ((event.clientX - rect.left) * width) / (rect.width || 1),
    y: ((event.clientY - rect.top) * height) / (rect.height || 1),
  };
}

function eventToWorld(event) {
  const point = canvasPoint(event);
  return {
    x: (point.x - doc.view.panX) / doc.view.zoom,
    y: (point.y - doc.view.panY) / doc.view.zoom,
  };
}

function beginPan(event, origin) {
  ui.pan = {
    pointerId: event.pointerId,
    x: origin ? origin.x : event.clientX,
    y: origin ? origin.y : event.clientY,
    panX: doc.view.panX,
    panY: doc.view.panY,
  };
  syncCursor();
}

function spanByKind(kind, id) {
  const list = kind === "beam" ? doc.beams : kind === "board" ? doc.boards : kind === "stair" ? doc.stairs : kind === "railing" ? doc.railings : null;
  return list?.find((item) => item.id === id) || null;
}

function beginDrag(event, hit, mode) {
  const item =
    hit.kind === "symbol"
      ? symbolById(hit.id)
      : hit.kind === "wall"
        ? wallById(hit.id)
        : hit.kind === "floor"
          ? floorById(hit.id)
          : spanByKind(hit.kind, hit.id) || photoById(hit.id);
  if (!item) return;
  ui.drag = {
    mode,
    pointerId: event.pointerId,
    kind: hit.kind,
    id: hit.id,
    start: eventToWorld(event),
    origin: JSON.parse(JSON.stringify(item)),
    snapshot: snapshot(),
    moved: false,
    handle: hit.handle || null,
    vertex: hit.vertex,
    edge: hit.edge,
    center: hit.kind === "floor" ? polygonCentroid(item.points) : null,
  };
}

function applyDrag(world) {
  const drag = ui.drag;
  if (!drag) return;
  const dx = world.x - drag.start.x;
  const dy = world.y - drag.start.y;
  if (drag.mode === "resize" || drag.mode === "rotate") {
    const sym = symbolById(drag.id);
    const spec = SYMBOLS[sym.type];
    const cursor = drag.mode === "resize" ? snapPoint(world, doc.snap) : world;
    const next = resizeSymbol(drag.origin, drag.handle, cursor, doc.snap);
    if (drag.mode === "rotate") next.rot = snapAngleToWalls(next.rot, drag.origin, doc.walls);
    sym.x = next.x;
    sym.y = next.y;
    sym.rot = next.rot;
    sym.w = clamp(next.w, spec.minW, 80);
    sym.h = clamp(next.h, spec.minH, 80);
    drag.moved = true;
    unlockWording(sym);
    syncDerivedQty();
    return;
  }
  if (drag.mode === "vertex" || drag.mode === "edge" || drag.mode === "floor-rotate") {
    const floor = floorById(drag.id);
    if (!floor) return;
    if (drag.mode === "vertex") {
      const point = snapFloorPoint(world, { walls: doc.walls, floors: doc.floors, selfId: floor.id, grid: doc.snap });
      floor.points[drag.vertex] = point;
    } else if (drag.mode === "edge") {
      const cursor = snapFloorPoint(world, { walls: doc.walls, floors: doc.floors, selfId: floor.id, grid: doc.snap });
      floor.points = movePolygonEdge(drag.origin.points, drag.edge, cursor, doc.snap);
    } else {
      const center = drag.center;
      const start = Math.atan2(drag.start.y - center.y, drag.start.x - center.x);
      const now = Math.atan2(world.y - center.y, world.x - center.x);
      const delta = Math.round((((now - start) * 180) / Math.PI) / 15) * 15;
      floor.points = rotatePoints(drag.origin.points, center, delta);
    }
    drag.moved = true;
    unlockFloor(floor);
    syncDerivedQty();
    return;
  }
  if (Math.hypot(dx, dy) > 0.08) drag.moved = true;
  if (drag.kind === "symbol") {
    const sym = symbolById(drag.id);
    const free = { x: drag.origin.x + dx, y: drag.origin.y + dy };
    const pose = poseFor({ ...drag.origin, type: sym.type }, free);
    sym.x = pose.x;
    sym.y = pose.y;
    sym.rot = pose.rot;
    ui.snapLabel = snapStatus(pose);
  } else if (drag.kind === "photo") {
    const photo = photoById(drag.id);
    photo.x = snapValue(drag.origin.x + dx, doc.snap);
    photo.y = snapValue(drag.origin.y + dy, doc.snap);
  } else if (drag.kind === "floor") {
    const floor = floorById(drag.id);
    const moved = drag.origin.points.map((point) => ({
      x: point.x + dx,
      y: point.y + dy,
    }));
    floor.points = snapPolygonToWalls(moved, doc.walls);
    const shifted = floor.points.some((point, index) => dist(point, moved[index]) > 0.05);
    ui.snapLabel = shifted ? "Snapped to the wall." : "";
  } else if (drag.kind === "wall") {
    const wall = wallById(drag.id);
    if (wall.kind === "rect") {
      wall.x = snapValue(drag.origin.x + dx, doc.snap);
      wall.y = snapValue(drag.origin.y + dy, doc.snap);
    } else {
      wall.points = drag.origin.points.map((point) => ({
        x: snapValue(point.x + dx, doc.snap),
        y: snapValue(point.y + dy, doc.snap),
      }));
    }
    if (wall.role === "interior") {
      snapInteriorWall(wall, doc.walls, doc.snap);
      ui.snapLabel = "Snapped to the exterior wall.";
    }
  } else if (drag.kind === "beam" || drag.kind === "board" || drag.kind === "stair" || drag.kind === "railing") {
    const mark = spanByKind(drag.kind, drag.id);
    if (!mark || !drag.origin.a) return;
    mark.a = { x: snapValue(drag.origin.a.x + dx, doc.snap), y: snapValue(drag.origin.a.y + dy, doc.snap) };
    mark.b = { x: snapValue(drag.origin.b.x + dx, doc.snap), y: snapValue(drag.origin.b.y + dy, doc.snap) };
    syncDerivedQty();
  }
}

function finishDrag() {
  const drag = ui.drag;
  const snapped = ui.snapLabel;
  ui.drag = null;
  ui.snapLabel = "";
  if (drag?.moved) {
    past.push(drag.snapshot);
    if (past.length > 25) past.shift();
    syncDerivedQty();
    saveNow();
  }
  syncCursor();
  syncAll();
  if (drag?.moved && snapped) setStatus(snapped);
}

function onPointerDown(event) {
  if (!event.isPrimary) return;
  canvas.focus({ preventScroll: true });
  if (event.button === 1 || ui.space || (ui.tool === "pan" && event.button === 0)) {
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    beginPan(event);
    return;
  }
  if (event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  const world = eventToWorld(event);
  ui.gesture = { x: event.clientX, y: event.clientY, pointerId: event.pointerId, world };

  const placing = ui.pendingPhoto || ui.armed || ui.tool === "wall" || ui.tool === "room" || ui.tool === "floor" || ui.tool === "deck-board" || ui.tool === "deck-one" || ui.tool === "beam" || ui.tool === "stairs" || ui.tool === "railing" || ui.tool === "framing";
  if (placing) return;

  if (ui.selection?.kind === "symbol") {
    const sym = symbolById(ui.selection.id);
    const handle = sym && hitSymbolHandle(sym, world.x, world.y, doc.view.zoom);
    if (handle) {
      beginDrag(event, { kind: "symbol", id: sym.id, handle }, handle.kind === "rotate" ? "rotate" : "resize");
      return;
    }
  }
  if (ui.selection?.kind === "floor") {
    const floor = floorById(ui.selection.id);
    if (floor) {
      const grip = floorRotateHandle(floor.points);
      const radius = Math.max(0.48, 13 / doc.view.zoom);
      if (Math.hypot(world.x - grip.x, world.y - grip.y) <= radius) {
        beginDrag(event, { kind: "floor", id: floor.id }, "floor-rotate");
        return;
      }
      const vertex = hitPolygonVertex(floor.points, world, doc.view.zoom);
      if (vertex >= 0) {
        beginDrag(event, { kind: "floor", id: floor.id, vertex }, "vertex");
        return;
      }
      const edge = hitPolygonEdge(floor.points, world, doc.view.zoom);
      if (edge >= 0) {
        beginDrag(event, { kind: "floor", id: floor.id, edge }, "edge");
        return;
      }
    }
  }
  const hit = hitTest(world);
  if (hit) {
    ui.selection = { kind: hit.kind, id: hit.id };
    beginDrag(event, hit, "move");
    syncChrome();
    syncScope();
    draw();
    return;
  }
  ui.gesture.empty = true;
}

function onPointerMove(event) {
  const world = eventToWorld(event);
  ui.cursor = world;
  const cursor = document.getElementById("cursorLabel");
  if (cursor) cursor.textContent = `${formatFeet(world.x)}, ${formatFeet(world.y)}`;
  if (ui.pan && ui.pan.pointerId === event.pointerId) {
    doc.view.panX = ui.pan.panX + (event.clientX - ui.pan.x);
    doc.view.panY = ui.pan.panY + (event.clientY - ui.pan.y);
    draw();
    return;
  }
  if (ui.drag && ui.drag.pointerId === event.pointerId) {
    applyDrag(world);
    draw();
    syncInspector();
    syncScope();
    syncSummary();
    const hint = ui.snapLabel || hintText();
    const hintEl = document.getElementById("hint");
    if (hintEl.textContent !== hint) hintEl.textContent = hint;
    return;
  }
  if (ui.gesture?.empty && ui.gesture.pointerId === event.pointerId) {
    if (Math.hypot(event.clientX - ui.gesture.x, event.clientY - ui.gesture.y) > 4) {
      beginPan(event, ui.gesture);
      ui.gesture = null;
    }
    return;
  }
  if (ui.draft) {
    if (ui.draft.kind === "floor") {
      ui.draft.cursor = snapFloorPoint(world, { walls: doc.walls, floors: doc.floors, grid: doc.snap });
    } else if (ui.tool === "wall" && ui.wallRole === "interior" || ui.tool === "room") {
      ui.draft.cursor = snapToExteriorPoint(world, doc.walls, doc.snap);
    } else {
      ui.draft.cursor = snapPoint(world, doc.snap);
    }
    draw();
  }
}

function onPointerUp(event) {
  if (ui.pan && ui.pan.pointerId === event.pointerId) {
    ui.pan = null;
    ui.gesture = null;
    scheduleSave();
    syncCursor();
    syncMeta();
    return;
  }
  if (ui.drag && ui.drag.pointerId === event.pointerId) {
    ui.gesture = null;
    finishDrag();
    return;
  }
  const gesture = ui.gesture;
  ui.gesture = null;
  if (!gesture || gesture.pointerId !== event.pointerId) return;
  if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 6) return;
  const point = snapPoint(eventToWorld(event), doc.snap);
  if (ui.pendingPhoto) {
    commitPendingPhoto(point);
    return;
  }
  if (ui.armed) {
    placeSymbol(ui.armed, point);
    return;
  }
  if (ui.tool === "wall") {
    addWallPoint(point);
    return;
  }
  if (ui.tool === "room") {
    roomClick(point);
    return;
  }
  if (ui.tool === "floor") {
    addFloorPoint(point);
    return;
  }
  if (ui.tool === "deck-board") {
    placeSplitter(point);
    return;
  }
  if (ui.tool === "deck-one") {
    placeOneBoard(point);
    return;
  }
  if (ui.tool === "beam") {
    placeBeam(point);
    return;
  }
  if (ui.tool === "stairs") {
    placeStair(point);
    return;
  }
  if (ui.tool === "railing") {
    placeRailing(point);
    return;
  }
  if (ui.tool === "framing") {
    placeFraming(point);
    return;
  }
  if (gesture.empty) {
    ui.selection = null;
    syncAll();
  }
}

function onWheel(event) {
  event.preventDefault();
  const point = canvasPoint(event);
  const world = {
    x: (point.x - doc.view.panX) / doc.view.zoom,
    y: (point.y - doc.view.panY) / doc.view.zoom,
  };
  const factor = event.deltaY < 0 ? 1.1 : 1 / 1.1;
  const next = clamp(doc.view.zoom * factor, 6, 80);
  doc.view.zoom = next;
  doc.view.panX = point.x - world.x * next;
  doc.view.panY = point.y - world.y * next;
  draw();
  scheduleSave();
  syncMeta();
}

function zoomBy(factor) {
  const width = canvas.clientWidth || 1;
  const height = canvas.clientHeight || 1;
  const cx = width / 2;
  const cy = height / 2;
  const worldX = (cx - doc.view.panX) / doc.view.zoom;
  const worldY = (cy - doc.view.panY) / doc.view.zoom;
  const next = clamp(doc.view.zoom * factor, 6, 80);
  doc.view.zoom = next;
  doc.view.panX = cx - worldX * next;
  doc.view.panY = cy - worldY * next;
  draw();
  scheduleSave();
  syncMeta();
}

function fitView() {
  doc.view = frameView(doc, canvas.clientWidth || 800, canvas.clientHeight || 600, 64);
  draw();
  scheduleSave();
  syncMeta();
}

function overlay() {
  let snapCursor = null;
  if (ui.cursor && (ui.pendingPhoto || ui.armed || ui.tool === "wall" || ui.tool === "room" || ui.tool === "floor")) {
    snapCursor = snapPoint(ui.cursor, doc.snap);
  }
  return {
    selection: ui.selection,
    draft: ui.draft,
    snapCursor,
  };
}

function draw() {
  drawPlan(ctx, canvas.clientWidth, canvas.clientHeight, doc.view, doc, overlay());
}

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  if (width < 2 || height < 2) return;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

function hintText() {
  if (ui.pendingPhoto) return "Click the plan where the photo belongs.";
  if (ui.armed) {
    const label = SYMBOLS[ui.armed]?.label.toLowerCase() || "mark";
    return `Click the plan to place a ${label}.`;
  }
  if (ui.tool === "wall") {
    if (ui.wallRole === "interior") {
      return ui.draft
        ? "Click the next point. It snaps to the exterior wall."
        : "Click to start an interior wall. A shared edge stays on the exterior run.";
    }
    return ui.draft ? "Click the next point. Finish closes the run." : "Click to start an exterior wall.";
  }
  if (ui.tool === "room") {
    return ui.draft ? "Click the opposite corner." : "Click the first corner of a room. Edges on the exterior wall are not counted twice.";
  }
  if (ui.tool === "floor") {
    const label = floorMaterial(ui.floorMaterial).label.toLowerCase();
    return ui.draft ? `Click the next corner of the ${label}. Enter closes it.` : `Click to start a ${label} outline.`;
  }
  if (ui.tool === "deck-board") return ui.draft ? "Click the other side of the deck." : "Click one side of the deck. The board splits the span.";
  if (ui.tool === "deck-one") return ui.draft ? "Click the other end of the board, inside the deck." : "Click the first end of a board inside the deck.";
  if (ui.tool === "beam") return ui.draft ? "Click the other end of the beam." : "Click the first end of a beam.";
  if (ui.tool === "stairs") return ui.draft ? "Click the bottom of the run." : "Click the top of a straight stair run.";
  if (ui.tool === "railing") return ui.draft ? "Click the other end of the railing." : "Click the first end of a railing.";
  if (ui.tool === "framing") return "Click a deck. Joists show as one layout.";
  if (ui.tool === "pan") return "Drag the sheet. The wheel zooms.";
  if (ui.selection?.kind === "floor") return "Drag a corner or a side to change the area. The circle turns it.";
  if (ui.selection?.kind === "symbol") return "Drag a corner, a side, or the circle. Drag the middle to move it.";
  return "Drag a mark onto a wall or another mark. It snaps and turns to match.";
}

function selectionName() {
  const sel = ui.selection;
  if (!sel) return "Nothing selected";
  if (sel.kind === "floor") return floorMaterial(floorById(sel.id)?.material).label;
  if (sel.kind === "symbol") return SYMBOLS[symbolById(sel.id)?.type]?.label || "Mark";
  if (sel.kind === "wall") return wallById(sel.id)?.role === "interior" ? "Interior wall" : "Exterior wall";
  if (sel.kind === "photo") return "Photo";
  if (sel.kind === "beam") return "Beam";
  if (sel.kind === "board") return "Decking board";
  if (sel.kind === "stair") return "Stairs";
  if (sel.kind === "railing") return "Railing";
  if (sel.kind === "framing") return "Joist layout";
  return "Selected";
}

function syncMeta() {
  const zoom = Math.round(doc.view.zoom);
  document.getElementById("zoomLabel").textContent = doc.snap ? `${zoom} px/ft · snap 6"` : `${zoom} px/ft · snap off`;
  document.getElementById("hint").textContent = hintText();
  const cursor = document.getElementById("cursorLabel");
  if (cursor) {
    cursor.textContent = ui.cursor ? `${formatFeet(ui.cursor.x)}, ${formatFeet(ui.cursor.y)}` : "";
  }
  const selected = document.getElementById("selectionLabel");
  if (selected) selected.textContent = selectionName();
}

function showSideTab(tab) {
  ui.sideTab = tab === "edit" ? "edit" : "quote";
  if (window.matchMedia("(max-width: 1100px)").matches) document.body.dataset.sheet = ui.sideTab;
  syncTabs();
}

function syncTabs() {
  const edit = ui.sideTab === "edit";
  const quoteTab = document.getElementById("tabQuote");
  const editTab = document.getElementById("tabEdit");
  const quotePanel = document.getElementById("panelQuote");
  const editPanel = document.getElementById("panelEdit");
  if (!quoteTab || !editTab || !quotePanel || !editPanel) return;
  quoteTab.setAttribute("aria-selected", edit ? "false" : "true");
  editTab.setAttribute("aria-selected", edit ? "true" : "false");
  quotePanel.hidden = edit;
  editPanel.hidden = !edit;
  const sheet = document.body.dataset.sheet || "plan";
  for (const button of document.querySelectorAll(".sheet-nav [data-sheet]")) {
    const on = button.dataset.sheet === sheet;
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  }
}

function syncCursor() {
  if (ui.pan) canvas.style.cursor = "grabbing";
  else if (ui.drag) canvas.style.cursor = "grabbing";
  else if (ui.space || ui.tool === "pan") canvas.style.cursor = "grab";
  else if (ui.pendingPhoto || ui.armed || ui.tool === "wall" || ui.tool === "room" || ui.tool === "floor" || ui.tool === "deck-board" || ui.tool === "deck-one" || ui.tool === "beam" || ui.tool === "stairs" || ui.tool === "railing" || ui.tool === "framing") canvas.style.cursor = "crosshair";
  else canvas.style.cursor = "default";
}

function toolItemOn(item) {
  if (item.action === "snap") return doc.snap;
  if (item.action) return false;
  if (ui.armed) return false;
  if (item.tool === "wall") return ui.tool === "wall" && ui.wallRole === item.wallRole;
  if (item.tool === "floor") {
    const styleOn = item.style ? ui.deckStyle === item.style : !ui.deckStyle;
    return ui.tool === "floor" && ui.floorMaterial === item.floor && styleOn;
  }
  return ui.tool === item.tool;
}

function applyToolItem(item) {
  ui.openFamily = null;
  ui.openMenu = null;
  ui.openPanel = null;
  ui.openChoice = null;
  if (item.wallRole) ui.wallRole = item.wallRole;
  if (item.floor) ui.floorMaterial = item.floor;
  if (item.action === "fit") fitView();
  else if (item.action === "zoom-in") zoomBy(1.15);
  else if (item.action === "zoom-out") zoomBy(1 / 1.15);
  else if (item.action === "snap") {
    doc.snap = !doc.snap;
    scheduleSave();
    syncMeta();
  } else if (item.tool === "floor") {
    ui.deckStyle = item.style || null;
    setTool("floor");
    const label = floorMaterial(ui.floorMaterial).label.toLowerCase();
    setStatus(item.style ? `Click the corners of a ${item.style.toLowerCase()} deck.` : `Click the corners of the ${label}. Enter closes the outline.`);
  } else if (item.tool) setTool(item.tool);
  syncTools();
}

function buildToolbar() {
  const bar = document.getElementById("toolBar");
  bar.replaceChildren();
  for (const family of planToolFamilies()) {
    const wrap = document.createElement("div");
    wrap.className = "tool-family";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tool-family-btn";
    button.dataset.family = family.id;
    button.textContent = family.label;
    button.setAttribute("aria-haspopup", "menu");
    button.setAttribute("aria-expanded", "false");
    const menu = document.createElement("div");
    menu.className = "tool-flyout";
    menu.hidden = true;
    menu.setAttribute("role", "menu");
    for (const item of family.items) {
      const choice = document.createElement("button");
      choice.type = "button";
      choice.className = "tool-flyout-item";
      choice.dataset.family = family.id;
      choice.dataset.item = item.id;
      if (item.tool) choice.dataset.tool = item.tool;
      if (item.wallRole) choice.dataset.wallRole = item.wallRole;
      if (item.floor) choice.dataset.floor = item.floor;
      if (item.action) choice.dataset.action = item.action;
      choice.textContent = item.hotkey ? `${item.label}  ${item.hotkey}` : item.label;
      choice.addEventListener("click", (event) => {
        event.stopPropagation();
        applyToolItem(item);
      });
      menu.append(choice);
    }
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      ui.openMenu = null;
      ui.openFamily = ui.openFamily === family.id ? null : family.id;
      syncTools();
    });
    wrap.append(button, menu);
    bar.append(wrap);
  }
  buildToolIcons();
}

function toolIcon(id) {
  const marks = {
    decking: '<rect x="3" y="5" width="18" height="14"/><path d="M3 9.5h18M3 14h18"/>',
    splitter: '<rect x="3" y="4" width="18" height="16"/><path d="M12 4v16"/>',
    "board-size": '<path d="M4 7h16M4 12h16M4 17h16"/><path d="M7 5v4M17 5v4"/>',
    orientation: '<rect x="4" y="4" width="16" height="16"/><path d="M4 15 15 4M8 20 20 8"/>',
    "one-board": '<rect x="3" y="9" width="18" height="6"/>',
    herringbone: '<path d="M3 17 9 8l4 6 8-9"/>',
    stairs: '<path d="M4 19h5v-5h5V9h6"/>',
    beam: '<path d="M3 9h18M3 15h18"/>',
    framing: '<path d="M6 4v16M12 4v16M18 4v16M4 4h16"/>',
    railing: '<path d="M4 16h16M7 16V8M12 16V8M17 16V8M5 8h14"/>',
    along: '<path d="M5 7h14M5 12h14M5 17h14"/>',
    across: '<path d="M7 5v14M12 5v14M17 5v14"/>',
    4: '<text x="12" y="16" text-anchor="middle" font-size="13" fill="currentColor" stroke="none">4</text>',
    6: '<text x="12" y="16" text-anchor="middle" font-size="13" fill="currentColor" stroke="none">6</text>',
    8: '<text x="12" y="16" text-anchor="middle" font-size="13" fill="currentColor" stroke="none">8</text>',
    3: '<text x="12" y="16" text-anchor="middle" font-size="13" fill="currentColor" stroke="none">3</text>',
    16: '<text x="12" y="16" text-anchor="middle" font-size="10" fill="currentColor" stroke="none">16</text>',
    12: '<text x="12" y="16" text-anchor="middle" font-size="10" fill="currentColor" stroke="none">12</text>',
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${marks[id] || marks.decking}</svg>`;
}

function iconButton(tip, iconId) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tip-btn";
  button.dataset.tip = tip;
  button.setAttribute("aria-label", tip);
  button.innerHTML = toolIcon(iconId);
  return button;
}

function choiceSelected(panelId, optionId, choice) {
  if (panelId === "decking" && optionId === "board-size") return ui.boardInches === choice.inches;
  if (panelId === "decking" && optionId === "orientation") return Boolean(ui.boardAcross) === Boolean(choice.across);
  if (panelId === "stairs" && optionId === "stair-width") return ui.stairWidth === choice.width;
  if (panelId === "framing" && optionId === "spacing") return ui.joistInches === choice.inches;
  return false;
}

function buildToolIcons() {
  const bar = document.getElementById("toolBar");
  const row = document.createElement("div");
  row.className = "tool-icon-row";
  for (const panel of toolPanels()) {
    const nest = document.createElement("div");
    nest.className = "tool-nest";
    const button = iconButton(panel.label, panel.id);
    button.classList.add("tool-panel-btn");
    button.dataset.panel = panel.id;
    button.setAttribute("aria-haspopup", "menu");
    button.setAttribute("aria-expanded", "false");
    const menu = document.createElement("div");
    menu.className = "tool-options";
    menu.hidden = true;
    menu.dataset.panel = panel.id;
    for (const option of panel.options) {
      const choice = iconButton(option.label, option.id);
      choice.classList.add("tool-option");
      choice.dataset.panel = panel.id;
      choice.dataset.option = option.id;
      choice.addEventListener("click", (event) => {
        event.stopPropagation();
        if (option.choices) {
          ui.openChoice = ui.openChoice === option.id ? null : option.id;
          syncTools();
          return;
        }
        ui.openChoice = null;
        ui.openPanel = null;
        applyToolItem(option);
      });
      menu.append(choice);
      if (!option.choices) continue;
      const picks = document.createElement("div");
      picks.className = "tool-choice-row";
      picks.dataset.option = option.id;
      picks.hidden = true;
      for (const item of option.choices) {
        const pick = iconButton(item.label, item.id);
        pick.classList.add("tool-choice");
        pick.dataset.panel = panel.id;
        pick.dataset.option = option.id;
        pick.dataset.choice = item.id;
        pick.addEventListener("click", (event) => {
          event.stopPropagation();
          if (panel.id === "decking") applyBoardSetting(item);
          else if (panel.id === "stairs") applyStairWidth(item);
          else if (panel.id === "framing") applyJoistSpacing(item);
          syncTools();
        });
        picks.append(pick);
      }
      menu.append(picks);
    }
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      ui.openFamily = null;
      ui.openMenu = null;
      ui.openChoice = null;
      ui.openPanel = ui.openPanel === panel.id ? null : panel.id;
      syncTools();
    });
    nest.append(button, menu);
    row.append(nest);
  }
  bar.append(row);
}

function syncTools() {
  for (const family of planToolFamilies()) {
    const button = document.querySelector(`.tool-family-btn[data-family="${family.id}"]`);
    const menu = button?.parentElement?.querySelector(".tool-flyout");
    if (!button || !menu) continue;
    const open = ui.openFamily === family.id;
    const active = family.items.some(toolItemOn);
    button.classList.toggle("is-on", active);
    button.setAttribute("aria-expanded", open ? "true" : "false");
    menu.hidden = !open;
    for (const item of family.items) {
      const choice = menu.querySelector(`[data-item="${item.id}"]`);
      if (!choice) continue;
      const on = toolItemOn(item);
      choice.classList.toggle("is-on", on);
      choice.setAttribute("aria-pressed", on ? "true" : "false");
    }
  }
  for (const button of document.querySelectorAll(".symbol-btn")) {
    const on = button.dataset.type ? button.dataset.type === ui.armed : button.dataset.floor === ui.floorMaterial && ui.tool === "floor";
    button.classList.toggle("is-armed", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  }
  for (const panel of toolPanels()) {
    const button = document.querySelector(`.tool-panel-btn[data-panel="${panel.id}"]`);
    const menu = button?.parentElement?.querySelector(".tool-options");
    if (!button || !menu) continue;
    const open = ui.openPanel === panel.id;
    button.classList.toggle("is-on", open || panel.options.some((option) => !option.choices && toolItemOn(option)));
    button.setAttribute("aria-expanded", open ? "true" : "false");
    menu.hidden = !open;
    for (const option of panel.options) {
      const choice = menu.querySelector(`.tool-option[data-option="${option.id}"]`);
      if (choice) {
        const on = option.choices ? ui.openChoice === option.id : toolItemOn(option);
        choice.classList.toggle("is-on", on);
        choice.setAttribute("aria-pressed", on ? "true" : "false");
      }
      const picks = menu.querySelector(`.tool-choice-row[data-option="${option.id}"]`);
      if (picks) picks.hidden = ui.openChoice !== option.id;
      for (const item of option.choices || []) {
        const pick = menu.querySelector(`.tool-choice[data-option="${option.id}"][data-choice="${item.id}"]`);
        if (!pick) continue;
        const on = choiceSelected(panel.id, option.id, item);
        pick.classList.toggle("is-on", on);
        pick.setAttribute("aria-pressed", on ? "true" : "false");
      }
    }
  }
  for (const panel of document.querySelectorAll(".menu-panel")) {
    const menu = panel.parentElement;
    const label = menu.querySelector(".menu-label");
    const open = ui.openMenu === label?.textContent;
    panel.hidden = !open;
    if (label) label.setAttribute("aria-expanded", open ? "true" : "false");
  }
  syncTabs();
}

function syncBanner() {
  const banner = document.getElementById("banner");
  const done = document.getElementById("bannerDone");
  let text = "";
  let showDone = false;
  if (ui.pendingPhoto) text = "Click the plan where this photo belongs.";
  else if (ui.draft?.kind === "poly") {
    text = ui.draft.points.length >= 2 ? "Click the next point, or finish the wall." : "Click the next point.";
    showDone = ui.draft.points.length >= 2;
  } else if (ui.draft?.kind === "floor") {
    text = ui.draft.points.length >= 3 ? "Click the next corner, or finish the outline." : "Click the next corner.";
    showDone = ui.draft.points.length >= 3;
  } else if (ui.draft?.kind === "rect") text = "Click the opposite corner.";
  else if (ui.armed) text = `Click the plan to place a ${SYMBOLS[ui.armed].label.toLowerCase()}.`;
  done.textContent = ui.draft?.kind === "floor" ? "Finish floor" : "Finish wall";
  banner.classList.toggle("is-on", Boolean(text));
  document.getElementById("bannerText").textContent = text;
  done.hidden = !showDone;
}

function syncFields() {
  const fields = [
    ["projectName", "projectName"],
    ["clientName", "clientName"],
  ];
  for (const [id, key] of fields) {
    const el = document.getElementById(id);
    if (document.activeElement !== el && el.value !== doc[key]) el.value = doc[key];
  }
  const job = document.getElementById("jobType");
  if (document.activeElement !== job && job.value !== doc.jobType) job.value = doc.jobType;
  const sheet = document.getElementById("sheet");
  if (document.activeElement !== sheet && sheet.value !== doc.sheet) sheet.value = doc.sheet;
}

function syncSummary() {
  document.getElementById("planSummary").textContent = buildQuoteContext(doc).planSummary.text;
}

function syncInspector() {
  const root = document.getElementById("inspector");
  const sel = ui.selection;
  const key = sel ? `${sel.kind}:${sel.id}` : "";
  if (root.dataset.key !== key && sel && (sel.kind === "floor" || sel.kind === "symbol")) {
    ui.sideTab = "edit";
    if (window.matchMedia("(max-width: 1100px)").matches) document.body.dataset.sheet = "edit";
    syncTabs();
  }
  if (root.dataset.key === key) {
    patchInspector(root);
    return;
  }
  root.dataset.key = key;
  root.replaceChildren();
  const title = document.createElement("p");
  title.className = "group-label";
  title.textContent = "Selected";
  root.append(title);
  if (!sel) {
    const note = document.createElement("p");
    note.className = "group-note";
    note.textContent = "Select a mark to set its style, size, kind, and brand.";
    root.append(note);
    return;
  }
  if (sel.kind === "symbol") buildSymbolInspector(root, sel.id);
  else if (sel.kind === "floor") buildFloorInspector(root, sel.id);
  else if (sel.kind === "wall") buildWallInspector(root, sel.id);
  else if (sel.kind === "photo") buildPhotoInspector(root, sel.id);
  else if (sel.kind === "beam") buildSpanInspector(root, "Beam", "One beam. Drag it to move the span.");
  else if (sel.kind === "board") buildSpanInspector(root, "Decking board", "A board in the deck. A splitter divides the span.");
  else if (sel.kind === "stair") buildSpanInspector(root, "Stairs", "A straight run. Treads are about 10 inches.");
  else if (sel.kind === "railing") buildSpanInspector(root, "Railing", "A guard along the deck.");
  else if (sel.kind === "framing") buildSpanInspector(root, "Joist layout", "One framing layout under the deck. Joists are not separate pieces.");
}

function buildSpanInspector(root, title, detail) {
  const name = document.createElement("p");
  name.className = "inspector-name";
  name.textContent = title;
  const note = document.createElement("p");
  note.className = "group-note";
  note.textContent = detail;
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "text-btn";
  remove.textContent = "Delete";
  remove.addEventListener("click", deleteSelection);
  root.append(name, note, remove);
}

function patchInspector(root) {
  if (ui.selection?.kind === "symbol") {
    const sym = symbolById(ui.selection.id);
    if (!sym) return;
    for (const name of ["w", "h"]) {
      const input = root.querySelector(`[data-bind="${name}"]`);
      if (input && document.activeElement !== input) input.value = String(roundQty(sym[name]));
    }
    const readout = root.querySelector("[data-size]");
    if (readout) readout.textContent = `${formatFeet(sym.w)} x ${formatFeet(sym.h)}`;
    for (const name of ["style", "variant", "brand"]) {
      const field = root.querySelector(`[data-field="${name}"]`);
      if (field && document.activeElement !== field && field.value !== sym[name]) field.value = sym[name];
    }
  }
  if (ui.selection?.kind === "floor") {
    const floor = floorById(ui.selection.id);
    const readout = root.querySelector("[data-size]");
    if (floor && readout) readout.textContent = `${roundQty(polygonArea(floor.points))} sf`;
  }
  if (ui.selection?.kind === "wall") {
    const wall = wallById(ui.selection.id);
    const read = root.querySelector("[data-readout]");
    if (wall && read) read.textContent = formatFeet(billableWallLength(wall, doc.walls));
  }
}

function buildSymbolInspector(root, id) {
  const sym = symbolById(id);
  const spec = sym && SYMBOLS[sym.type];
  const mark = sym && MARKS[sym.type];
  if (!spec || !mark) return;
  const name = document.createElement("p");
  name.className = "inspector-name";
  name.textContent = spec.label;
  const menu = document.createElement("div");
  menu.className = "mark-menu";
  menu.append(
    choiceField(id, "variant", "Kind", mark.kinds.map((item) => item.id), true),
    choiceField(id, "style", "Style", mark.styles, false),
  );
  const sizeLabel = document.createElement("p");
  sizeLabel.className = "group-note";
  sizeLabel.textContent = "Size";
  const readout = document.createElement("p");
  readout.className = "size-readout";
  readout.dataset.size = "1";
  readout.textContent = `${formatFeet(sym.w)} x ${formatFeet(sym.h)}`;
  const grid = document.createElement("div");
  grid.className = "inspector-grid";
  grid.append(sizeField(id, "w", "Width"), sizeField(id, "h", "Depth"));
  menu.append(sizeLabel, readout, grid, brandField(id, mark));
  const actions = document.createElement("div");
  actions.className = "line-actions";
  const rotate = document.createElement("button");
  rotate.type = "button";
  rotate.className = "text-btn";
  rotate.textContent = "Rotate";
  rotate.addEventListener("click", () => rotateSelection(90));
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "text-btn";
  remove.textContent = "Delete";
  remove.addEventListener("click", deleteSelection);
  actions.append(rotate, remove);
  root.append(name, menu, actions);
}

function choiceField(id, key, label, options, adjustsDepth) {
  const wrap = document.createElement("label");
  wrap.textContent = label;
  const select = document.createElement("select");
  select.dataset.field = key;
  for (const option of options) {
    const item = document.createElement("option");
    item.value = option;
    item.textContent = option;
    select.append(item);
  }
  select.value = symbolById(id)?.[key] || options[0];
  select.addEventListener("change", () => {
    const sym = symbolById(id);
    if (!sym) return;
    remember();
    if (adjustsDepth) {
      const prevDepth = kindDepth(sym.type, sym.variant);
      const nextDepth = kindDepth(sym.type, select.value);
      const spec = SYMBOLS[sym.type];
      const stillDefault = prevDepth == null ? Math.abs(sym.h - spec.h) < 0.02 : Math.abs(sym.h - prevDepth) < 0.02;
      sym.variant = select.value;
      if (nextDepth != null && stillDefault) sym.h = Math.max(nextDepth, spec.minH);
    } else {
      sym[key] = select.value;
    }
    unlockWording(sym);
    reseatSymbol(sym);
    syncDerivedQty();
    saveNow();
    syncAll();
  });
  wrap.append(select);
  return wrap;
}

function brandField(id, mark) {
  const wrap = document.createElement("label");
  wrap.textContent = "Brand";
  const input = document.createElement("input");
  input.type = "text";
  input.dataset.field = "brand";
  input.autocomplete = "off";
  input.setAttribute("aria-label", "Brand");
  input.value = symbolById(id)?.brand || "";
  const listId = `brands-${id}`;
  input.setAttribute("list", listId);
  const list = document.createElement("datalist");
  list.id = listId;
  for (const brand of mark.brands) {
    const option = document.createElement("option");
    option.value = brand;
    list.append(option);
  }
  let before = "";
  let edited = false;
  input.addEventListener("focus", () => {
    before = snapshot();
    edited = false;
  });
  input.addEventListener("input", () => {
    const sym = symbolById(id);
    if (!sym) return;
    if (!edited) {
      past.push(before);
      if (past.length > 25) past.shift();
      edited = true;
    }
    sym.brand = input.value;
    unlockWording(sym);
    syncDerivedQty();
    syncScope();
    syncSummary();
    scheduleSave();
  });
  wrap.append(input, list);
  return wrap;
}

function sizeField(id, name, label) {
  const wrap = document.createElement("label");
  wrap.textContent = label;
  const input = document.createElement("input");
  input.type = "number";
  input.min = "0.5";
  input.step = "0.5";
  input.dataset.bind = name;
  input.value = String(symbolById(id)[name]);
  let before = "";
  let edited = false;
  input.addEventListener("focus", () => {
    before = snapshot();
    edited = false;
  });
  input.addEventListener("input", () => {
    const sym = symbolById(id);
    const spec = SYMBOLS[sym.type];
    const value = Number(input.value);
    if (!sym || !Number.isFinite(value)) return;
    if (!edited) {
      past.push(before);
      if (past.length > 25) past.shift();
      edited = true;
    }
    const min = name === "w" ? spec.minW : spec.minH;
    sym[name] = clamp(value, min, 80);
    unlockWording(sym);
    reseatSymbol(sym);
    syncDerivedQty();
    draw();
    syncScope();
    syncSummary();
    const readout = document.querySelector("#inspector [data-size]");
    if (readout) readout.textContent = `${formatFeet(sym.w)} x ${formatFeet(sym.h)}`;
    scheduleSave();
  });
  input.addEventListener("change", () => {
    const sym = symbolById(id);
    const spec = SYMBOLS[sym.type];
    if (!sym) return;
    const min = name === "w" ? spec.minW : spec.minH;
    sym[name] = clamp(snapValue(sym[name], doc.snap), min, 80);
    input.value = String(sym[name]);
    syncDerivedQty();
    saveNow();
    syncScope();
    draw();
  });
  wrap.append(input);
  return wrap;
}

function buildFloorInspector(root, id) {
  const floor = floorById(id);
  const material = floor && floorMaterial(floor.material);
  if (!floor || !material) return;
  const name = document.createElement("p");
  name.className = "inspector-name";
  name.textContent = material.label;
  const menu = document.createElement("div");
  menu.className = "mark-menu";
  menu.append(
    floorChoice(id, "variant", "Kind", material.kinds),
    floorChoice(id, "style", "Style", material.styles),
  );
  const sizeLabel = document.createElement("p");
  sizeLabel.className = "group-note";
  sizeLabel.textContent = "Size";
  const readout = document.createElement("p");
  readout.className = "size-readout";
  readout.dataset.size = "1";
  readout.textContent = `${roundQty(polygonArea(floor.points))} sf`;
  menu.append(sizeLabel, readout, floorBrand(id, material));
  const actions = document.createElement("div");
  actions.className = "line-actions";
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "text-btn";
  remove.textContent = "Delete";
  remove.addEventListener("click", deleteSelection);
  actions.append(remove);
  root.append(name, menu, actions);
}

function floorChoice(id, key, label, options) {
  const wrap = document.createElement("label");
  wrap.textContent = label;
  const select = document.createElement("select");
  select.dataset.field = key;
  for (const option of options) {
    const item = document.createElement("option");
    item.value = option;
    item.textContent = option;
    select.append(item);
  }
  select.value = floorById(id)?.[key] || options[0];
  select.addEventListener("change", () => {
    const floor = floorById(id);
    if (!floor) return;
    remember();
    floor[key] = select.value;
    unlockFloor(floor);
    syncDerivedQty();
    saveNow();
    syncAll();
  });
  wrap.append(select);
  return wrap;
}

function floorBrand(id, material) {
  const wrap = document.createElement("label");
  wrap.textContent = "Brand";
  const input = document.createElement("input");
  input.type = "text";
  input.dataset.field = "brand";
  input.setAttribute("aria-label", "Brand");
  input.value = floorById(id)?.brand || "";
  const listId = `floor-brands-${id}`;
  input.setAttribute("list", listId);
  const list = document.createElement("datalist");
  list.id = listId;
  for (const brand of material.brands) {
    const option = document.createElement("option");
    option.value = brand;
    list.append(option);
  }
  input.addEventListener("input", () => {
    const floor = floorById(id);
    if (!floor) return;
    floor.brand = input.value;
    unlockFloor(floor);
    syncDerivedQty();
    syncScope();
    scheduleSave();
  });
  wrap.append(input, list);
  return wrap;
}

function buildWallInspector(root, id) {
  const wall = wallById(id);
  if (!wall) return;
  const name = document.createElement("p");
  name.className = "inspector-name";
  name.textContent = wall.role === "interior" ? (wall.kind === "rect" ? "Interior walls" : "Interior wall") : "Exterior wall";
  const read = document.createElement("p");
  read.className = "group-note";
  read.dataset.readout = "length";
  read.textContent = formatFeet(billableWallLength(wall, doc.walls));
  const actions = document.createElement("div");
  actions.className = "line-actions";
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "text-btn";
  remove.textContent = "Delete";
  remove.addEventListener("click", deleteSelection);
  actions.append(remove);
  root.append(name, read, actions);
}

function buildPhotoInspector(root, id) {
  const photo = photoById(id);
  if (!photo) return;
  const name = document.createElement("p");
  name.className = "inspector-name";
  name.textContent = "Photo mark";
  const note = document.createElement("p");
  note.className = "group-note";
  note.textContent = "Drag the mark to move it. The caption sits with the photo.";
  const actions = document.createElement("div");
  actions.className = "line-actions";
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "text-btn";
  remove.textContent = "Delete";
  remove.addEventListener("click", deleteSelection);
  actions.append(remove);
  root.append(name, note, actions);
}

function setIfIdle(el, value) {
  if (document.activeElement === el) return;
  const next = value == null ? "" : String(value);
  if (el.value !== next) el.value = next;
}

function syncScope() {
  const list = document.getElementById("scopeList");
  const seen = new Set();
  for (const line of doc.lines) {
    seen.add(line.id);
    let row = scopeRows.get(line.id);
    if (!row) {
      row = buildScopeRow(line);
      scopeRows.set(line.id, row);
    }
    updateScopeRow(row, line);
    list.appendChild(row);
  }
  for (const [id, row] of scopeRows) {
    if (seen.has(id)) continue;
    row.remove();
    scopeRows.delete(id);
  }
  document.getElementById("scopeEmpty").hidden = doc.lines.length > 0;
  if (ui.focusLineId) {
    scopeRows.get(ui.focusLineId)?.scrollIntoView({ block: "nearest" });
    ui.focusLineId = null;
  }
  syncTotals();
}

function buildScopeRow(line) {
  const row = document.createElement("article");
  row.className = "line";
  row.dataset.id = line.id;

  const trade = document.createElement("select");
  trade.className = "line-trade";
  trade.setAttribute("aria-label", "Trade");
  for (const item of TRADES) {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.label;
    trade.append(option);
  }
  trade.addEventListener("change", () => {
    const current = lineById(row.dataset.id);
    if (!current) return;
    current.trade = trade.value;
    current.touched = true;
    scheduleSave();
    syncSummary();
  });

  const description = document.createElement("input");
  description.className = "line-desc";
  description.type = "text";
  description.setAttribute("aria-label", "Description");
  description.autocomplete = "off";
  description.addEventListener("input", () => {
    const current = lineById(row.dataset.id);
    if (!current) return;
    current.description = description.value;
    current.touched = true;
    current.wordingLocked = true;
    scheduleSave();
    syncSummary();
  });

  const qty = document.createElement("input");
  qty.className = "line-qty";
  qty.type = "number";
  qty.min = "0";
  qty.step = "0.01";
  qty.setAttribute("aria-label", "Quantity");
  qty.addEventListener("input", () => {
    const current = lineById(row.dataset.id);
    if (!current) return;
    current.qtyLocked = true;
    current.qty = qty.value === "" ? "" : Number(qty.value);
    scheduleSave();
    syncTotals();
  });

  const unit = document.createElement("input");
  unit.className = "line-unit";
  unit.type = "text";
  unit.setAttribute("aria-label", "Unit");
  unit.autocomplete = "off";
  unit.addEventListener("input", () => {
    const current = lineById(row.dataset.id);
    if (!current) return;
    current.unit = unit.value;
    current.touched = true;
    scheduleSave();
  });

  const price = document.createElement("input");
  price.className = "line-price";
  price.type = "text";
  price.placeholder = "TBD";
  price.setAttribute("aria-label", "Price");
  price.autocomplete = "off";
  price.addEventListener("input", () => {
    const current = lineById(row.dataset.id);
    if (!current) return;
    current.price = price.value;
    current.touched = true;
    scheduleSave();
    syncTotals();
  });

  const notes = document.createElement("textarea");
  notes.className = "line-notes";
  notes.rows = 2;
  notes.placeholder = "Notes";
  notes.setAttribute("aria-label", "Notes");
  notes.addEventListener("input", () => {
    const current = lineById(row.dataset.id);
    if (!current) return;
    current.notes = notes.value;
    current.touched = true;
    current.wordingLocked = true;
    scheduleSave();
  });

  const photos = document.createElement("div");
  photos.className = "line-photos";
  const badge = document.createElement("p");
  badge.className = "line-badge";
  const actions = document.createElement("div");
  actions.className = "line-actions";
  const addPhoto = document.createElement("button");
  addPhoto.type = "button";
  addPhoto.className = "text-btn";
  addPhoto.textContent = "Add photo";
  addPhoto.addEventListener("click", () => {
    ui.photoLineId = row.dataset.id;
    document.getElementById("linePhotoInput").click();
  });
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "text-btn";
  remove.textContent = "Remove line";
  remove.addEventListener("click", () => removeLine(row.dataset.id));
  actions.append(addPhoto, remove);

  row.append(trade, description, qty, unit, price, notes, photos, badge, actions);
  row.addEventListener("click", (event) => {
    if (event.target.closest("input, select, textarea, button")) return;
    const current = lineById(row.dataset.id);
    if (!current?.sourceId || current.detached) return;
    ui.selection = { kind: current.sourceKind, id: current.sourceId };
    revealSelection();
    syncAll();
  });
  return row;
}

function updateScopeRow(row, line) {
  setIfIdle(row.querySelector(".line-trade"), line.trade);
  setIfIdle(row.querySelector(".line-desc"), line.description);
  setIfIdle(row.querySelector(".line-qty"), line.qty);
  setIfIdle(row.querySelector(".line-unit"), line.unit);
  setIfIdle(row.querySelector(".line-price"), line.price);
  setIfIdle(row.querySelector(".line-notes"), line.notes);
  const onPlan = Boolean(line.sourceId) && !line.detached;
  row.classList.toggle("is-current", Boolean(ui.selection && onPlan && ui.selection.kind === line.sourceKind && ui.selection.id === line.sourceId));
  const badge = row.querySelector(".line-badge");
  if (line.detached) badge.textContent = "Detached from the plan";
  else if (line.sourceId) badge.textContent = "On the plan";
  else badge.textContent = "Not on the plan";
  const sig = doc.photos.filter((photo) => photo.lineId === line.id).map((photo) => photo.id).join("|");
  if (row.dataset.photos !== sig) {
    const box = row.querySelector(".line-photos");
    box.replaceChildren();
    for (const photo of doc.photos.filter((item) => item.lineId === line.id)) {
      const img = document.createElement("img");
      img.src = photo.dataUrl;
      img.alt = photo.caption || "Photo on this line";
      box.append(img);
    }
    row.dataset.photos = sig;
  }
}

function parsePrice(value) {
  if (value == null) return null;
  const raw = String(value).trim();
  if (!raw) return null;
  const n = Number(raw.replace(/[$,\s]/g, ""));
  return Number.isFinite(n) ? n : null;
}

function syncTotals() {
  const el = document.getElementById("totals");
  if (!doc.lines.length) {
    el.textContent = "";
    return;
  }
  const priced = doc.lines.map((line) => parsePrice(line.price)).filter((n) => n != null);
  if (!priced.length) {
    el.textContent = `${doc.lines.length} ${doc.lines.length === 1 ? "line" : "lines"}. No prices entered.`;
    return;
  }
  const sum = priced.reduce((total, n) => total + n, 0);
  const money = sum.toLocaleString("en-US", { style: "currency", currency: "USD" });
  el.textContent = `${priced.length} of ${doc.lines.length} priced · ${money} entered`;
}

function photoMeta(photo) {
  if (photo.target === "plan") {
    const index = doc.photos.filter((item) => item.target === "plan").findIndex((item) => item.id === photo.id);
    return `On the plan · mark ${index + 1}`;
  }
  if (photo.lineId) {
    const line = lineById(photo.lineId);
    return line ? `With “${line.description || "a line"}”` : "With a scope line";
  }
  return "Not attached";
}

function syncPhotos() {
  const list = document.getElementById("photoTray");
  const seen = new Set();
  for (const photo of doc.photos) {
    seen.add(photo.id);
    let row = photoRows.get(photo.id);
    if (!row) {
      row = buildPhotoRow(photo);
      photoRows.set(photo.id, row);
    }
    updatePhotoRow(row, photo);
    list.appendChild(row);
  }
  for (const [id, row] of photoRows) {
    if (seen.has(id)) continue;
    row.remove();
    photoRows.delete(id);
  }
  document.getElementById("photoEmpty").hidden = doc.photos.length > 0;
}

function buildPhotoRow(photo) {
  const row = document.createElement("article");
  row.className = "photo-row";
  row.dataset.id = photo.id;
  const img = document.createElement("img");
  img.alt = "";
  const caption = document.createElement("input");
  caption.type = "text";
  caption.placeholder = "Caption";
  caption.setAttribute("aria-label", "Photo caption");
  caption.autocomplete = "off";
  caption.addEventListener("input", () => {
    const current = photoById(row.dataset.id);
    if (!current) return;
    current.caption = caption.value;
    scheduleSave();
  });
  const meta = document.createElement("p");
  meta.className = "photo-meta";
  const actions = document.createElement("div");
  actions.className = "line-actions";
  const place = document.createElement("button");
  place.type = "button";
  place.className = "text-btn";
  place.dataset.action = "place";
  place.textContent = "Place on plan";
  place.addEventListener("click", () => {
    ui.pendingPhoto = { mode: "existing", id: row.dataset.id };
    ui.tool = "select";
    ui.armed = null;
    ui.draft = null;
    syncChrome();
    draw();
    setStatus("Click the plan where this photo belongs.");
  });
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "text-btn";
  remove.textContent = "Remove photo";
  remove.addEventListener("click", () => {
    remember();
    doc.photos = doc.photos.filter((item) => item.id !== row.dataset.id);
    if (ui.selection?.kind === "photo" && ui.selection.id === row.dataset.id) ui.selection = null;
    saveNow();
    syncAll();
    setStatus("Photo removed.");
  });
  actions.append(place, remove);
  row.append(img, caption, meta, actions);
  row.addEventListener("click", (event) => {
    if (event.target.closest("input, button")) return;
    const current = photoById(row.dataset.id);
    if (current?.target !== "plan") return;
    ui.selection = { kind: "photo", id: current.id };
    revealSelection();
    syncAll();
  });
  return row;
}

function updatePhotoRow(row, photo) {
  const img = row.querySelector("img");
  if (img.dataset.src !== photo.dataUrl) {
    img.src = photo.dataUrl;
    img.dataset.src = photo.dataUrl;
  }
  img.alt = photo.caption || "Project photo";
  setIfIdle(row.querySelector("input"), photo.caption || "");
  row.querySelector(".photo-meta").textContent = photoMeta(photo);
  row.querySelector("[data-action=place]").hidden = photo.target === "plan";
  row.classList.toggle("is-current", ui.selection?.kind === "photo" && ui.selection.id === photo.id);
}

function revealSelection() {
  const sel = ui.selection;
  if (!sel) return;
  let x = null;
  let y = null;
  if (sel.kind === "symbol") {
    const sym = symbolById(sel.id);
    if (sym) {
      x = sym.x;
      y = sym.y;
    }
  } else if (sel.kind === "photo") {
    const photo = photoById(sel.id);
    if (photo?.target === "plan") {
      x = photo.x;
      y = photo.y;
    }
  } else if (sel.kind === "floor") {
    const floor = floorById(sel.id);
    if (floor?.points?.length) {
      const center = polygonCentroid(floor.points);
      x = center.x;
      y = center.y;
    }
  } else if (sel.kind === "wall") {
    const wall = wallById(sel.id);
    if (wall?.kind === "rect") {
      x = wall.x + wall.w / 2;
      y = wall.y + wall.h / 2;
    } else if (wall?.points?.length) {
      x = wall.points[0].x;
      y = wall.points[0].y;
    }
  }
  if (x == null) return;
  const sx = x * doc.view.zoom + doc.view.panX;
  const sy = y * doc.view.zoom + doc.view.panY;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const margin = 48;
  if (sx < margin || sy < margin || sx > width - margin || sy > height - margin) {
    doc.view.panX = width / 2 - x * doc.view.zoom;
    doc.view.panY = height / 2 - y * doc.view.zoom;
  }
}

function syncChrome() {
  syncTools();
  syncBanner();
  syncMeta();
  syncCursor();
  syncInspector();
  syncFields();
}

function syncAll() {
  syncChrome();
  syncScope();
  syncPhotos();
  syncSummary();
  draw();
  if (ui.selection) document.getElementById("inspector")?.scrollIntoView({ block: "start" });
}

function setTool(tool) {
  ui.tool = tool;
  ui.armed = null;
  ui.draft = null;
  syncChrome();
  draw();
}

function arm(type) {
  ui.draft = null;
  ui.tool = "select";
  ui.armed = ui.armed === type ? null : type;
  syncChrome();
  draw();
  if (ui.armed) setStatus(`Click the plan to place a ${SYMBOLS[type].label.toLowerCase()}.`);
}

function cancelTransient() {
  if (ui.draft) {
    ui.draft = null;
    setStatus("Canceled the line in progress.");
  } else if (ui.pendingPhoto) {
    ui.pendingPhoto = null;
    setStatus("Photo placement canceled.");
  } else if (ui.armed) {
    ui.armed = null;
    setStatus("Placement canceled.");
  } else {
    ui.selection = null;
  }
  syncChrome();
  draw();
}

function hasContent() {
  return Boolean(
    doc.walls.length ||
      doc.floors.length ||
      doc.symbols.length ||
      doc.lines.length ||
      doc.photos.length ||
      doc.beams.length ||
      doc.boards.length ||
      doc.stairs.length ||
      doc.railings.length ||
      doc.framing.length ||
      doc.projectName ||
      doc.clientName,
  );
}

function clearPlan() {
  remember();
  const fresh = defaultProject();
  fresh.view = { ...doc.view };
  restore(JSON.stringify({
    projectName: "",
    clientName: "",
    jobType: "remodel",
    sheet: "floor",
    snap: true,
    walls: [],
    floors: [],
    symbols: [],
    lines: [],
    photos: [],
  }));
  doc.view = fresh.view;
  ui.selection = null;
  ui.draft = null;
  ui.armed = null;
  ui.pendingPhoto = null;
  saveNow();
  syncAll();
  setStatus("Plan cleared.");
}

function captionFrom(name) {
  const text = String(name || "Photo")
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[_-]+/g, " ")
    .trim();
  return text || "Photo";
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Choose an image file."));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const maxEdge = 1280;
      const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const surface = document.createElement("canvas");
      surface.width = width;
      surface.height = height;
      const g = surface.getContext("2d");
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, width, height);
      g.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve({
        dataUrl: surface.toDataURL("image/jpeg", 0.72),
        width,
        height,
        name: file.name || "Photo",
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image."));
    };
    img.src = url;
  });
}

function tooManyPhotos() {
  if (doc.photos.length < 16) return false;
  setStatus("Sixteen photos is the limit for this browser copy.");
  return true;
}

async function commitPendingPhoto(point) {
  const pending = ui.pendingPhoto;
  if (!pending) return;
  if (pending.mode !== "existing" && tooManyPhotos()) return;
  ui.pendingPhoto = null;
  if (pending.mode === "existing") {
    const photo = photoById(pending.id);
    if (!photo) return;
    remember();
    photo.target = "plan";
    photo.x = point.x;
    photo.y = point.y;
    photo.lineId = null;
    ui.selection = { kind: "photo", id: photo.id };
  } else {
    if (tooManyPhotos()) return;
    remember();
    const photo = {
      id: uid("photo"),
      name: pending.image.name,
      dataUrl: pending.image.dataUrl,
      width: pending.image.width,
      height: pending.image.height,
      caption: pending.caption,
      target: "plan",
      x: point.x,
      y: point.y,
      lineId: null,
    };
    doc.photos.push(photo);
    ui.selection = { kind: "photo", id: photo.id };
  }
  saveNow();
  syncAll();
  setStatus("Photo marked on the plan.");
}

async function onPlanPhoto(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try {
    const image = await readImage(file);
    ui.pendingPhoto = { mode: "new", image, caption: captionFrom(file.name) };
    ui.tool = "select";
    ui.armed = null;
    ui.draft = null;
    syncChrome();
    draw();
    setStatus("Click the plan where this photo belongs.");
  } catch (error) {
    setStatus(error.message || "Could not read that image.");
  }
}

async function onLinePhoto(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  const lineId = ui.photoLineId;
  if (!file || !lineId) return;
  if (!lineById(lineId)) return;
  if (tooManyPhotos()) return;
  try {
    const image = await readImage(file);
    remember();
    doc.photos.push({
      id: uid("photo"),
      name: image.name,
      dataUrl: image.dataUrl,
      width: image.width,
      height: image.height,
      caption: captionFrom(file.name),
      target: "line",
      x: null,
      y: null,
      lineId,
    });
    saveNow();
    syncAll();
    setStatus("Photo added to the line.");
  } catch (error) {
    setStatus(error.message || "Could not read that image.");
  }
}

function buildLibrary() {
  const root = document.getElementById("library");
  const productHead = document.createElement("p");
  productHead.className = "group-label";
  productHead.textContent = "Products";
  const productNote = document.createElement("p");
  productNote.className = "group-note";
  productNote.textContent = "Flooring is a product. Choose one, then click the outline on the plan.";
  const productGrid = document.createElement("div");
  productGrid.className = "symbol-grid";
  for (const material of planToolFamilies().find((family) => family.id === "flooring").items) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "symbol-btn product-btn";
    button.dataset.floor = material.floor;
    button.draggable = true;
    button.setAttribute("aria-pressed", "false");
    const name = document.createElement("span");
    name.textContent = material.label;
    button.append(name);
    button.addEventListener("dragstart", (event) => {
      event.dataTransfer.setData("application/x-tsc-symbol", material.floor);
      event.dataTransfer.setData("text/plain", material.floor);
      event.dataTransfer.effectAllowed = "copy";
    });
    button.addEventListener("click", () => {
      applyToolItem({ tool: "floor", floor: material.floor });
    });
    productGrid.append(button);
  }
  root.append(productHead, productNote, productGrid);
  const groups = [
    ["trade", "Trade components", "Drag onto the plan, or select one and click the sheet."],
    ["electrical", "Electrical", "Coordination marks, kept apart from the shop trades."],
    ["plumbing", "Plumbing", "Coordination marks, kept apart from the shop trades."],
  ];
  for (const [group, title, note] of groups) {
    const heading = document.createElement("p");
    heading.className = "group-label";
    heading.textContent = title;
    const copy = document.createElement("p");
    copy.className = "group-note";
    copy.textContent = note;
    const grid = document.createElement("div");
    grid.className = "symbol-grid";
    for (const spec of SYMBOL_LIST.filter((item) => item.group === group && item.type !== "deck")) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "symbol-btn";
      button.draggable = true;
      button.dataset.type = spec.type;
      button.setAttribute("aria-pressed", "false");
      const icon = document.createElement("canvas");
      icon.setAttribute("aria-hidden", "true");
      const label = document.createElement("span");
      label.textContent = spec.label;
      button.append(icon, label);
      paintSymbolIcon(icon, spec.type);
      button.addEventListener("dragstart", (event) => {
        button.dataset.dragged = "1";
        event.dataTransfer.setData("application/x-tsc-symbol", spec.type);
        event.dataTransfer.setData("text/plain", spec.type);
        event.dataTransfer.effectAllowed = "copy";
      });
      button.addEventListener("dragend", () => {
        window.setTimeout(() => {
          button.dataset.dragged = "";
        }, 0);
      });
      button.addEventListener("click", () => {
        if (button.dataset.dragged) {
          button.dataset.dragged = "";
          return;
        }
        if (spec.type === "deck") {
          applyToolItem({ tool: "floor", floor: "deck" });
          return;
        }
        arm(spec.type);
      });
      grid.append(button);
    }
    root.append(heading, copy, grid);
  }
}

function fillJobTypes() {
  const select = document.getElementById("jobType");
  for (const trade of TRADES) {
    const option = document.createElement("option");
    option.value = trade.id;
    option.textContent = trade.label;
    select.append(option);
  }
}

function onKeyDown(event) {
  if (document.querySelector("dialog[open]")) return;
  const typing = event.target.closest("input, textarea, select");
  if (event.key === "Escape") {
    event.preventDefault();
    cancelTransient();
    return;
  }
  if (event.code === "Space") {
    if (typing || event.target.closest("button, a, summary")) return;
    event.preventDefault();
    if (!event.repeat) {
      ui.space = true;
      syncCursor();
    }
    return;
  }
  if (typing) return;
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z" && !event.shiftKey) {
    event.preventDefault();
    undo();
    return;
  }
  if (event.key === "Delete" || event.key === "Backspace") {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    deleteSelection();
    return;
  }
  if (event.key === "Enter") {
    if (event.target.closest("button, a")) return;
    if (ui.draft?.kind === "poly") {
      event.preventDefault();
      finishWall();
    } else if (ui.draft?.kind === "floor") {
      event.preventDefault();
      finishFloor();
    }
    return;
  }
  if (event.key === "[") {
    rotateSelection(-90);
    return;
  }
  if (event.key === "]") {
    rotateSelection(90);
    return;
  }
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === "v" || key === "1") setTool("select");
  else if (key === "w" || key === "2") setTool("wall");
  else if (key === "r" || key === "3") setTool("room");
  else if (key === "d") setTool("floor");
  else if (key === "h" || key === "4") setTool("pan");
  else if (key === "f") fitView();
}

function onKeyUp(event) {
  if (event.code === "Space") {
    ui.space = false;
    syncCursor();
  }
}

async function onExport() {
  const button = document.getElementById("exportBtn");
  button.disabled = true;
  setStatus("Building the PDF…");
  try {
    const filename = await exportQuotePdf(doc);
    setStatus(`Saved ${filename}.`);
  } catch (error) {
    setStatus(error.message || "Could not build the PDF.");
  } finally {
    button.disabled = false;
  }
}

function openGrok() {
  const context = buildQuoteContext(doc);
  const draft = placeholderDraft(context);
  document.getElementById("grokRequest").textContent = JSON.stringify(context, null, 2);
  document.getElementById("grokDraft").textContent = JSON.stringify(draft, null, 2);
  document.getElementById("grokDialog").showModal();
}

function bind() {
  buildToolbar();
  document.body.dataset.sheet = "plan";
  for (const label of document.querySelectorAll(".menu-label")) {
    label.addEventListener("click", (event) => {
      event.stopPropagation();
      ui.openFamily = null;
      ui.openMenu = ui.openMenu === label.textContent ? null : label.textContent;
      syncTools();
    });
  }
  document.addEventListener("click", () => {
    if (!ui.openFamily && !ui.openMenu && !ui.openPanel) return;
    ui.openFamily = null;
    ui.openMenu = null;
    ui.openPanel = null;
    ui.openChoice = null;
    syncTools();
  });
  document.getElementById("tabQuote").addEventListener("click", () => showSideTab("quote"));
  document.getElementById("tabEdit").addEventListener("click", () => showSideTab("edit"));
  for (const button of document.querySelectorAll(".sheet-nav [data-sheet]")) {
    button.addEventListener("click", () => {
      document.body.dataset.sheet = button.dataset.sheet;
      if (button.dataset.sheet === "quote" || button.dataset.sheet === "edit") ui.sideTab = button.dataset.sheet;
      syncTabs();
    });
  }
  document.querySelector("[data-show-tab='quote']")?.addEventListener("click", () => showSideTab("quote"));
  document.getElementById("menuPlanPhoto").addEventListener("click", () => {
    document.getElementById("addPlanPhoto").click();
  });
  document.getElementById("bannerDone").addEventListener("click", () => {
    if (ui.draft?.kind === "floor") finishFloor();
    else finishWall();
  });
  document.getElementById("bannerCancel").addEventListener("click", cancelTransient);
  document.getElementById("projectName").addEventListener("input", (event) => {
    doc.projectName = event.target.value;
    scheduleSave();
  });
  document.getElementById("clientName").addEventListener("input", (event) => {
    doc.clientName = event.target.value;
    scheduleSave();
  });
  document.getElementById("jobType").addEventListener("change", (event) => {
    doc.jobType = event.target.value;
    for (const line of doc.lines) {
      if (line.sourceKind === "wall" && !line.touched && !line.detached) line.trade = doc.jobType;
    }
    scheduleSave();
    syncScope();
    syncSummary();
  });
  document.getElementById("sheet").addEventListener("change", (event) => {
    doc.sheet = event.target.value;
    scheduleSave();
    syncSummary();
  });
  document.getElementById("addLine").addEventListener("click", () => {
    remember();
    const line = baseLine({
      trade: doc.jobType,
      description: "Additional work",
      qty: 1,
      unit: "ea",
      notes: "",
      kind: "trade",
    });
    doc.lines.push(line);
    ui.focusLineId = line.id;
    saveNow();
    syncAll();
  });
  document.getElementById("addPlanPhoto").addEventListener("click", () => {
    document.getElementById("planPhotoInput").click();
  });
  document.getElementById("planPhotoInput").addEventListener("change", onPlanPhoto);
  document.getElementById("linePhotoInput").addEventListener("change", onLinePhoto);
  document.getElementById("clearBtn").addEventListener("click", () => {
    if (!hasContent()) {
      clearPlan();
      return;
    }
    document.getElementById("clearDialog").showModal();
  });
  document.getElementById("clearDialog").addEventListener("close", () => {
    if (document.getElementById("clearDialog").returnValue === "clear") clearPlan();
  });
  document.getElementById("grokBtn").addEventListener("click", openGrok);
  document.getElementById("exportBtn").addEventListener("click", onExport);

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("dragover", (event) => {
    event.preventDefault();
    stage.classList.add("is-drop");
  });
  canvas.addEventListener("dragleave", () => stage.classList.remove("is-drop"));
  canvas.addEventListener("drop", onDrop);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("pagehide", saveNow);
}

async function onDrop(event) {
  event.preventDefault();
  stage.classList.remove("is-drop");
  const point = snapPoint(eventToWorld(event), doc.snap);
  const file = [...(event.dataTransfer.files || [])].find((item) => item.type.startsWith("image/"));
  if (file) {
    if (tooManyPhotos()) return;
    try {
      const image = await readImage(file);
      remember();
      const photo = {
        id: uid("photo"),
        name: image.name,
        dataUrl: image.dataUrl,
        width: image.width,
        height: image.height,
        caption: captionFrom(file.name),
        target: "plan",
        x: point.x,
        y: point.y,
        lineId: null,
      };
      doc.photos.push(photo);
      ui.selection = { kind: "photo", id: photo.id };
      saveNow();
      syncAll();
      setStatus("Photo marked on the plan.");
    } catch (error) {
      setStatus(error.message || "Could not read that image.");
    }
    return;
  }
  const type = event.dataTransfer.getData("application/x-tsc-symbol") || event.dataTransfer.getData("text/plain");
  if (planToolFamilies().some((family) => family.id === "flooring" && family.items.some((item) => item.floor === type))) {
    addFloor(floorRect(type, point));
    return;
  }
  if (SYMBOLS[type]) placeSymbol(type, point);
}

buildLibrary();
fillJobTypes();
bind();
new ResizeObserver(() => resizeCanvas()).observe(stage);
resizeCanvas();
syncAll();
document.fonts?.ready.then(() => draw());
setStatus("Draw a wall, or drag a mark onto the sheet.");
