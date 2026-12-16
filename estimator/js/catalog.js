import { billableWallLength, formatFeet, polygonArea, roundQty } from "./geometry.js";

/** Trades Chris prices. A remodel job may use any of them on one sheet. */
export const TRADES = [
  { id: "cabinets", label: "Cabinets" },
  { id: "windows", label: "Windows" },
  { id: "decking", label: "Decking" },
  { id: "front-entries", label: "Front entries" },
  { id: "garage-doors", label: "Garage doors" },
  { id: "remodel", label: "Whole-home remodels" },
];

export function tradeLabel(id) {
  return TRADES.find((trade) => trade.id === id)?.label || "Whole-home remodels";
}

/**
 * Trade components are the shop's work. Electrical and plumbing are
 * coordination marks only — they are not priced as a Thomas Street trade.
 */
export const SYMBOL_LIST = [
  {
    type: "cabinet",
    group: "trade",
    label: "Cabinet",
    plural: "cabinets",
    trade: "cabinets",
    description: "Shop-built cabinet",
    unit: "lf",
    w: 3,
    h: 2,
    minW: 1,
    minH: 1,
    notes: "",
    qty: (sym) => roundQty(sym.w),
  },
  {
    type: "window",
    group: "trade",
    label: "Window",
    plural: "windows",
    trade: "windows",
    description: "Window",
    unit: "ea",
    w: 3,
    h: 1,
    minW: 1,
    minH: 0.5,
    notes: "",
    qty: () => 1,
  },
  {
    type: "door",
    group: "trade",
    label: "Door",
    plural: "doors",
    trade: "remodel",
    description: "Door",
    unit: "ea",
    w: 3,
    h: 3,
    minW: 2,
    minH: 2,
    notes: "Swing is shown on the plan.",
    qty: () => 1,
  },
  {
    type: "garage",
    group: "trade",
    label: "Garage door",
    plural: "garage doors",
    trade: "garage-doors",
    description: "Garage door",
    unit: "ea",
    w: 9,
    h: 1.5,
    minW: 8,
    minH: 1,
    notes: "",
    qty: () => 1,
  },
  {
    type: "entry",
    group: "trade",
    label: "Front entry",
    plural: "front entries",
    trade: "front-entries",
    description: "Front entry",
    unit: "ea",
    w: 6,
    h: 5,
    minW: 4,
    minH: 3,
    notes: "Door, sidelights, and stoop.",
    qty: () => 1,
  },
  {
    type: "deck",
    group: "trade",
    label: "Decking",
    one: "deck",
    plural: "decks",
    trade: "decking",
    description: "Deck",
    unit: "sf",
    w: 12,
    h: 10,
    minW: 2,
    minH: 2,
    notes: "",
    qty: (sym) => roundQty(sym.w * sym.h),
  },
  {
    type: "outlet",
    group: "electrical",
    label: "Outlet",
    plural: "outlets",
    trade: "remodel",
    description: "Electrical outlet",
    unit: "ea",
    w: 2,
    h: 2,
    minW: 1,
    minH: 1,
    notes: "Coordination mark. Not a shop trade.",
    qty: () => 1,
  },
  {
    type: "switch",
    group: "electrical",
    label: "Switch",
    plural: "switches",
    trade: "remodel",
    description: "Electrical switch",
    unit: "ea",
    w: 2,
    h: 2,
    minW: 1,
    minH: 1,
    notes: "Coordination mark. Not a shop trade.",
    qty: () => 1,
  },
  {
    type: "light",
    group: "electrical",
    label: "Light",
    plural: "lights",
    trade: "remodel",
    description: "Light",
    unit: "ea",
    w: 2,
    h: 2,
    minW: 1,
    minH: 1,
    notes: "Coordination mark. Not a shop trade.",
    qty: () => 1,
  },
  {
    type: "sink",
    group: "plumbing",
    label: "Sink",
    plural: "sinks",
    trade: "remodel",
    description: "Sink",
    unit: "ea",
    w: 3,
    h: 2,
    minW: 1.5,
    minH: 1.5,
    notes: "Coordination mark. Not a shop trade.",
    qty: () => 1,
  },
  {
    type: "toilet",
    group: "plumbing",
    label: "Toilet",
    plural: "toilets",
    trade: "remodel",
    description: "Toilet",
    unit: "ea",
    w: 2,
    h: 3,
    minW: 1.5,
    minH: 2,
    notes: "Coordination mark. Not a shop trade.",
    qty: () => 1,
  },
  {
    type: "bib",
    group: "plumbing",
    label: "Hose bib",
    plural: "hose bibs",
    trade: "remodel",
    description: "Hose bib",
    unit: "ea",
    w: 2,
    h: 2,
    minW: 1,
    minH: 1,
    notes: "Coordination mark. Not a shop trade.",
    qty: () => 1,
  },
];

export const SYMBOLS = Object.fromEntries(SYMBOL_LIST.map((spec) => [spec.type, spec]));

/**
 * Choices in the mark menu. `mount` tells the plan how the mark meets a wall:
 * back = the far edge sits on the wall, swing = the hinge sits on the wall,
 * center = the mark is centered on the wall line.
 */
export const MARKS = {
  cabinet: {
    mount: "back",
    noun: "cabinet",
    kind: "Base",
    style: "Shaker",
    brand: "Shop-built",
    kinds: [
      { id: "Base", depth: 2 },
      { id: "Wall", depth: 1 },
      { id: "Tall", depth: 2 },
      { id: "Vanity", depth: 1.75 },
      { id: "Island", depth: 3.5 },
    ],
    styles: ["Shaker", "Slab", "Beadboard", "Inset"],
    brands: ["Shop-built", "Client's choice"],
  },
  window: {
    mount: "center",
    noun: "window",
    kind: "Double-hung",
    style: "White",
    brand: "Unspecified",
    kinds: [{ id: "Double-hung" }, { id: "Casement" }, { id: "Awning" }, { id: "Slider" }, { id: "Picture" }],
    styles: ["White", "Black", "Wood interior"],
    brands: ["Unspecified", "Andersen", "Marvin", "Pella"],
  },
  door: {
    mount: "swing",
    noun: "door",
    kind: "Passage",
    style: "Shaker",
    brand: "Shop-built",
    kinds: [{ id: "Passage" }, { id: "Pocket" }, { id: "Bifold" }, { id: "Barn" }],
    styles: ["Shaker", "Slab", "Two-panel"],
    brands: ["Shop-built", "Client's choice"],
  },
  garage: {
    mount: "center",
    noun: "garage door",
    kind: "Raised panel",
    style: "Insulated",
    brand: "Unspecified",
    kinds: [{ id: "Raised panel" }, { id: "Flush" }, { id: "Carriage" }],
    styles: ["Insulated", "Uninsulated"],
    brands: ["Unspecified", "Clopay", "Amarr"],
  },
  entry: {
    mount: "swing",
    noun: "front entry",
    kind: "Single",
    style: "Painted",
    brand: "Shop-built",
    kinds: [{ id: "Single" }, { id: "With sidelights" }, { id: "Double" }],
    styles: ["Painted", "Stained", "Natural"],
    brands: ["Shop-built", "Client's choice"],
  },
  deck: {
    mount: "back",
    noun: "deck",
    kind: "On grade",
    style: "Picture frame",
    brand: "Cedar",
    kinds: [{ id: "On grade" }, { id: "Raised" }, { id: "With stairs" }],
    styles: ["Picture frame", "Straight lay"],
    brands: ["Cedar", "Pressure-treated", "Composite"],
  },
  outlet: {
    mount: "center",
    noun: "outlet",
    kind: "Duplex",
    style: "Standard",
    brand: "Unspecified",
    kinds: [{ id: "Duplex" }, { id: "GFCI" }, { id: "Dedicated" }],
    styles: ["Standard", "Weatherproof"],
    brands: ["Unspecified"],
  },
  switch: {
    mount: "center",
    noun: "switch",
    kind: "Single",
    style: "Standard",
    brand: "Unspecified",
    kinds: [{ id: "Single" }, { id: "3-way" }, { id: "Dimmer" }],
    styles: ["Standard", "Weatherproof"],
    brands: ["Unspecified"],
  },
  light: {
    mount: "center",
    noun: "light",
    kind: "Ceiling",
    style: "Standard",
    brand: "Unspecified",
    kinds: [{ id: "Ceiling" }, { id: "Recessed" }, { id: "Sconce" }],
    styles: ["Standard"],
    brands: ["Unspecified"],
  },
  sink: {
    mount: "back",
    noun: "sink",
    kind: "Kitchen",
    style: "Standard",
    brand: "Unspecified",
    kinds: [{ id: "Kitchen" }, { id: "Bath" }, { id: "Prep" }],
    styles: ["Standard"],
    brands: ["Unspecified"],
  },
  toilet: {
    mount: "back",
    noun: "toilet",
    kind: "Standard",
    style: "Standard",
    brand: "Unspecified",
    kinds: [{ id: "Standard" }],
    styles: ["Standard"],
    brands: ["Unspecified"],
  },
  bib: {
    mount: "center",
    noun: "hose bib",
    kind: "Hose bib",
    style: "Standard",
    brand: "Unspecified",
    kinds: [{ id: "Hose bib" }],
    styles: ["Standard", "Frost-free"],
    brands: ["Unspecified"],
  },
};

export function markDefaults(type) {
  const mark = MARKS[type];
  if (!mark) return { style: "", variant: "", brand: "" };
  return { style: mark.style, variant: mark.kind, brand: mark.brand };
}

export function kindDepth(type, variant) {
  const kind = MARKS[type]?.kinds.find((item) => item.id === variant);
  return kind && Number.isFinite(kind.depth) ? kind.depth : null;
}

export function symbolTemplate(sym) {
  const spec = SYMBOLS[sym.type];
  const mark = MARKS[sym.type];
  const style = sym.style || mark.style;
  const variant = sym.variant || mark.kind;
  const brand = String(sym.brand == null ? mark.brand : sym.brand).trim();
  const kindPhrase = variant ? variant.charAt(0).toLowerCase() + variant.slice(1) : "";
  const name = [style, kindPhrase, mark.noun].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  let description = name.charAt(0).toUpperCase() + name.slice(1);
  description += `, ${formatFeet(sym.w)} x ${formatFeet(sym.h)}`;
  if (brand && brand.toLowerCase() !== "unspecified") description += `, ${brand}`;
  return {
    trade: spec.trade,
    description,
    qty: spec.qty(sym),
    unit: spec.unit,
    notes: spec.notes || "",
    symbolType: sym.type,
    kind: spec.group === "trade" ? "trade" : "coordination",
    style,
    variant,
    brand,
  };
}

export const FLOOR_MATERIALS = [
  {
    id: "deck",
    label: "Decking",
    trade: "decking",
    noun: "deck",
    kind: "On grade",
    style: "Picture frame",
    brand: "Cedar",
    kinds: ["On grade", "Raised", "With stairs"],
    styles: ["Picture frame", "Straight lay", "Herringbone"],
    brands: ["Cedar", "Pressure-treated", "Composite"],
  },
  {
    id: "hardwood",
    label: "Hardwood",
    trade: "remodel",
    noun: "hardwood floor",
    kind: "Site-finished",
    style: "Straight lay",
    brand: "Client's choice",
    kinds: ["Site-finished", "Prefinished"],
    styles: ["Straight lay", "Herringbone"],
    brands: ["Client's choice", "Shop-selected"],
  },
  {
    id: "tile",
    label: "Tile",
    trade: "remodel",
    noun: "tile floor",
    kind: "Field tile",
    style: "Straight lay",
    brand: "Client's choice",
    kinds: ["Field tile", "Large format"],
    styles: ["Straight lay", "Diagonal"],
    brands: ["Client's choice", "Shop-selected"],
  },
  {
    id: "stone",
    label: "Stone",
    trade: "remodel",
    noun: "stone floor",
    kind: "Cut stone",
    style: "Random",
    brand: "Client's choice",
    kinds: ["Cut stone", "Slab"],
    styles: ["Random", "Stacked"],
    brands: ["Client's choice", "Shop-selected"],
  },
];

export function floorMaterial(id) {
  return FLOOR_MATERIALS.find((item) => item.id === id) || FLOOR_MATERIALS[0];
}

function spanLength(mark) {
  if (!mark?.a || !mark?.b) return 0;
  return Math.hypot(mark.b.x - mark.a.x, mark.b.y - mark.a.y);
}

export function beamTemplate(beam) {
  const length = roundQty(spanLength(beam));
  return {
    trade: "remodel",
    description: `Beam, ${formatFeet(length)}`,
    qty: length,
    unit: "lf",
    notes: "One beam on the plan.",
    symbolType: null,
    kind: "trade",
  };
}

export function boardTemplate(board) {
  const length = roundQty(spanLength(board));
  const splitter = board?.kind === "splitter";
  return {
    trade: "decking",
    description: splitter ? `Splitter board, ${formatFeet(length)}` : `Decking board, ${formatFeet(length)}`,
    qty: length,
    unit: "lf",
    notes: splitter ? "Breaker board. The deck span is split along it." : "One board in the deck area.",
    symbolType: null,
    kind: "trade",
  };
}

export function stairTemplate(stair) {
  const length = spanLength(stair);
  const tread = 10 / 12;
  const treads = Math.max(1, Math.round(length / tread));
  const width = stair?.width || 3;
  return {
    trade: "remodel",
    description: `Straight stair, ${treads} treads, ${formatFeet(width)} wide`,
    qty: 1,
    unit: "ea",
    notes: `${formatFeet(roundQty(length))} run. Treads are about 10 inches.`,
    symbolType: null,
    kind: "trade",
  };
}

export function framingTemplate(frame, floor) {
  const area = floor ? roundQty(polygonArea(floor.points)) : 0;
  const inches = frame?.inches || 16;
  return {
    trade: "decking",
    description: `Deck joist framing, ${inches} in. on center`,
    qty: area,
    unit: "sf",
    notes: "Joists are one layout under the deck, not separate pieces.",
    symbolType: null,
    kind: "trade",
  };
}

export function railingTemplate(rail) {
  const length = roundQty(spanLength(rail));
  return {
    trade: "decking",
    description: `Deck railing, ${formatFeet(length)}`,
    qty: length,
    unit: "lf",
    notes: "Guard along the deck.",
    symbolType: null,
    kind: "trade",
  };
}

/**
 * Icon tools and the options panel each one opens.
 * Add a panel, or an option inside a panel, when a new tool is ready.
 * `tool` draws. `choices` only change a setting. `floor` and `style` start a floor outline.
 */
export function toolPanels() {
  return [
    {
      id: "decking",
      label: "Decking",
      options: [
        { id: "splitter", label: "Splitter board", tool: "deck-board" },
        {
          id: "board-size",
          label: "Board size",
          choices: [
            { id: "4", label: "4 inch board", inches: 4 },
            { id: "6", label: "6 inch board", inches: 6 },
            { id: "8", label: "8 inch board", inches: 8 },
          ],
        },
        {
          id: "orientation",
          label: "Board orientation",
          choices: [
            { id: "along", label: "Boards along the edge", across: false },
            { id: "across", label: "Boards across the edge", across: true },
          ],
        },
        { id: "one-board", label: "Individual board", tool: "deck-one" },
        { id: "herringbone", label: "Herringbone", tool: "floor", floor: "deck", style: "Herringbone" },
      ],
    },
    {
      id: "stairs",
      label: "Stairs",
      options: [
        { id: "straight", label: "Straight run", tool: "stairs" },
        {
          id: "stair-width",
          label: "Stair width",
          choices: [
            { id: "3", label: "3 foot width", width: 3 },
            { id: "4", label: "4 foot width", width: 4 },
          ],
        },
      ],
    },
    {
      id: "beam",
      label: "Beam",
      options: [{ id: "beam", label: "Place beam", tool: "beam" }],
    },
    {
      id: "framing",
      label: "Framing",
      options: [
        { id: "joists", label: "Joist layout", tool: "framing" },
        {
          id: "spacing",
          label: "Joist spacing",
          choices: [
            { id: "16", label: "16 inch spacing", inches: 16 },
            { id: "12", label: "12 inch spacing", inches: 12 },
          ],
        },
      ],
    },
    {
      id: "railing",
      label: "Railing",
      options: [{ id: "railing", label: "Deck railing", tool: "railing" }],
    },
  ];
}

/**
 * One toolbar. Add an item, or a family, here when a new tool type is ready.
 * Icon tools with option panels live in toolPanels().
 */
export function planToolFamilies() {
  return [
    {
      id: "select",
      label: "Select",
      items: [{ id: "select", label: "Select objects", tool: "select", hotkey: "V" }],
    },
    {
      id: "walls",
      label: "Walls",
      items: [
        { id: "exterior", label: "Exterior wall", tool: "wall", wallRole: "exterior", hotkey: "W" },
        { id: "interior", label: "Interior wall", tool: "wall", wallRole: "interior" },
        { id: "room", label: "Room", tool: "room", hotkey: "R" },
      ],
    },
    {
      id: "flooring",
      label: "Flooring",
      items: FLOOR_MATERIALS.map((material) => ({
        id: material.id,
        label: material.label,
        tool: "floor",
        floor: material.id,
        hotkey: material.id === "deck" ? "D" : "",
      })),
    },
    {
      id: "components",
      label: "Components",
      items: ["cabinet", "window", "door", "garage", "entry"].map((type) => ({
        id: type,
        label: SYMBOLS[type].label,
        tool: "symbol",
        symbol: type,
      })),
    },
    {
      id: "view",
      label: "View",
      items: [
        { id: "pan", label: "Pan", tool: "pan", hotkey: "H" },
        { id: "fit", label: "Fit the sheet", action: "fit", hotkey: "F" },
        { id: "zoom-in", label: "Zoom in", action: "zoom-in" },
        { id: "zoom-out", label: "Zoom out", action: "zoom-out" },
        { id: "snap", label: "Snap 6 inches", action: "snap" },
      ],
    },
    {
      id: "photos",
      label: "Photos",
      items: [{ id: "plan-photo", label: "Photo on the plan", action: "plan-photo" }],
    },
  ];
}

export function floorDefaults(id) {
  const material = floorMaterial(id);
  return { style: material.style, variant: material.kind, brand: material.brand };
}

export function floorTemplate(floor) {
  const material = floorMaterial(floor.material);
  const style = floor.style || material.style;
  const variant = floor.variant || material.kind;
  const brand = String(floor.brand == null ? material.brand : floor.brand).trim();
  const area = roundQty(polygonArea(floor.points));
  const kindPhrase = variant ? variant.charAt(0).toLowerCase() + variant.slice(1) : "";
  const name = [style, kindPhrase, material.noun].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  let description = `${name.charAt(0).toUpperCase()}${name.slice(1)}, ${area} sf`;
  if (brand && brand.toLowerCase() !== "unspecified") description += `, ${brand}`;
  return {
    trade: material.trade,
    description,
    qty: area,
    unit: "sf",
    notes: "Area follows the outline.",
    symbolType: floor.material === "deck" ? "deck" : null,
    kind: "trade",
    style,
    variant,
    brand,
  };
}

export function wallTemplate(wall, jobType, walls) {
  const trade = TRADES.some((item) => item.id === jobType) ? jobType : "remodel";
  const exterior = wall.role !== "interior";
  const qty = billableWallLength(wall, walls || []);
  const full = billableWallLength({ ...wall, role: "exterior" }, []);
  const overlap = exterior ? 0 : roundQty(Math.max(0, full - qty));
  return {
    trade,
    description: exterior
      ? wall.kind === "rect"
        ? "Exterior walls"
        : "Exterior wall"
      : wall.kind === "rect"
        ? "Interior walls"
        : "Interior wall",
    qty,
    unit: "lf",
    notes: overlap > 0.05 ? "Shared edge stays on the exterior wall." : exterior ? "Exterior run." : "Length follows the plan.",
    symbolType: null,
    kind: "trade",
  };
}
