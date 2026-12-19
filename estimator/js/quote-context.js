/**
 * Quote context for Draft with Grok.
 *
 * Future request: POST the object from buildQuoteContext() to an assistant
 * endpoint and use the JSON that comes back as refined scope language.
 * This module does not call the network and does not use an API key.
 * Photo bytes stay in the browser; the payload carries captions and
 * plan positions only. Mark lines also include style, variant, brand, and
 * size from the mark menu. Variant is the mark's kind, such as Base or Casement.
 *
 * Expected response:
 * {
 *   summary: string,
 *   lines: [{ id: string, description: string, notes: string }],
 *   closing: string
 * }
 * Each lines[].id matches a scope line id in the request.
 */

import { SYMBOL_LIST, TRADES, tradeLabel } from "./catalog.js";
import { billableWallLength, contentBounds, formatFeet, polygonArea, roundQty } from "./geometry.js";

function sheetLabel(sheet) {
  return sheet === "exterior" ? "Exterior" : "Floor plan";
}

function joinList(items) {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

function summarize(doc) {
  const walls = doc.walls || [];
  const wallRuns = walls.filter((wall) => wall.kind === "poly").length;
  const rooms = walls.filter((wall) => wall.kind === "rect").length;
  const wallLengthFt = roundQty(walls.reduce((sum, wall) => sum + billableWallLength(wall, walls), 0));
  const bounds = contentBounds(doc, 0);
  let extentFt = null;
  if (bounds) {
    const width = roundQty(bounds.maxX - bounds.minX);
    const depth = roundQty(bounds.maxY - bounds.minY);
    if (width > 0 || depth > 0) extentFt = { width, depth };
  }

  const symbols = {};
  for (const sym of doc.symbols || []) {
    symbols[sym.type] = (symbols[sym.type] || 0) + 1;
  }

  const tradeMarks = [];
  const coordination = [];
  for (const spec of SYMBOL_LIST) {
    const count = symbols[spec.type] || 0;
    if (!count) continue;
    const singular = spec.one || spec.label.toLowerCase();
    const bit = count === 1 ? `1 ${singular}` : `${count} ${spec.plural.toLowerCase()}`;
    if (spec.group === "trade") tradeMarks.push(bit);
    else coordination.push(bit);
  }

  const sentences = [sheetLabel(doc.sheet)];
  if (extentFt && extentFt.width > 0 && extentFt.depth > 0) {
    sentences[0] += `. Spans ${formatFeet(extentFt.width)} by ${formatFeet(extentFt.depth)}`;
  } else if (extentFt && (extentFt.width > 0 || extentFt.depth > 0)) {
    sentences[0] += `. Spans ${formatFeet(Math.max(extentFt.width, extentFt.depth))}`;
  }
  const structure = [];
  if (rooms) structure.push(rooms === 1 ? "1 room outline" : `${rooms} room outlines`);
  if (wallRuns) structure.push(wallRuns === 1 ? "1 wall run" : `${wallRuns} wall runs`);
  if (wallLengthFt) structure.push(`${formatFeet(wallLengthFt)} of wall`);
  let text = sentences[0];
  if (extentFt || structure.length || tradeMarks.length || coordination.length) text += ".";
  if (structure.length) text += ` ${joinList(structure)}.`;
  if (tradeMarks.length) text += ` Marks: ${joinList(tradeMarks)}.`;
  if (coordination.length) text += ` Coordination: ${joinList(coordination)}.`;
  const floorBits = [];
  for (const floor of doc.floors || []) {
    const area = roundQty(polygonArea(floor.points));
    if (area <= 0) continue;
    const name = floor.material === "deck" ? "deck" : floor.material || "floor";
    floorBits.push(`${area} sf ${name}`);
  }
  if (floorBits.length) {
    if (!text.endsWith(".")) text += ".";
    text += ` Floors: ${joinList(floorBits)}.`;
  }
  if (!walls.length && !Object.keys(symbols).length && !(doc.floors || []).length && !(doc.beams || []).length && !(doc.stairs || []).length && !(doc.boards || []).length && !(doc.railings || []).length) {
    text = `${sheetLabel(doc.sheet)}. Nothing drawn yet.`;
  }

  return { wallRuns, rooms, wallLengthFt, extentFt, symbols, text };
}

function sizeText(doc, id) {
  const sym = (doc.symbols || []).find((item) => item.id === id);
  if (!sym) return "";
  return `${formatFeet(sym.w)} x ${formatFeet(sym.h)}`;
}

function photoAttachment(photo) {
  if (photo.target === "plan") return "plan";
  if (photo.lineId) return "line";
  return "unassigned";
}

/**
 * @param {object} doc Current project. Photos may carry data URLs; they are omitted here.
 * @returns {object} JSON body for a future assistant request.
 */
export function buildQuoteContext(doc) {
  const lines = (doc.lines || []).map((line) => ({
    id: line.id,
    trade: line.trade,
    tradeLabel: tradeLabel(line.trade),
    kind: line.kind === "coordination" ? "coordination" : "trade",
    symbolType: line.symbolType || null,
    description: line.description || "",
    qty: line.qty === "" || line.qty == null ? null : roundQty(line.qty),
    unit: line.unit || "",
    price: line.price || "",
    notes: line.notes || "",
    style: line.style || "",
    variant: line.variant || "",
    brand: line.brand || "",
    size:
      line.sourceKind === "symbol" && line.sourceId
        ? sizeText(doc, line.sourceId)
        : "",
    onPlan: Boolean(line.sourceId) && !line.detached,
    detached: Boolean(line.detached),
    photoCaptions: (doc.photos || [])
      .filter((photo) => photo.lineId === line.id)
      .map((photo) => photo.caption || ""),
  }));

  const tradeIds = new Set([doc.jobType, ...lines.map((line) => line.trade)].filter(Boolean));
  const trades = TRADES.filter((trade) => tradeIds.has(trade.id)).map((trade) => ({
    id: trade.id,
    label: trade.label,
  }));

  const photos = (doc.photos || []).map((photo) => ({
    id: photo.id,
    caption: photo.caption || "",
    attachedTo: photoAttachment(photo),
    lineId: photo.lineId || null,
    planFt:
      photo.target === "plan" && Number.isFinite(photo.x) && Number.isFinite(photo.y)
        ? { x: roundQty(photo.x), y: roundQty(photo.y) }
        : null,
  }));

  return {
    business: "Thomas Street Construction",
    region: "West Michigan",
    phone: "(616) 375-1252",
    projectName: doc.projectName || "",
    clientName: doc.clientName || "",
    jobType: doc.jobType || "remodel",
    jobTypeLabel: tradeLabel(doc.jobType || "remodel"),
    sheet: doc.sheet === "exterior" ? "exterior" : "floor",
    sheetLabel: sheetLabel(doc.sheet),
    trades,
    planSummary: summarize(doc),
    lines,
    photos,
  };
}

/** Empty shell in the shape the assistant would return. Nothing has been sent. */
export function placeholderDraft(context) {
  return {
    status: "not_called",
    summary: "",
    lines: (context.lines || []).map((line) => ({
      id: line.id,
      description: "",
      notes: "",
    })),
    closing: "",
  };
}
