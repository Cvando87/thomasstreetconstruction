import { SYMBOLS } from "./catalog.js";
import {
  dist,
  floorRotateHandle,
  formatFeet,
  frameView,
  localToWorld,
  polygonArea,
  segments,
  symbolHandleList,
} from "./geometry.js";

const NAVY = "#1B2A41";
const INK = "#1A1A1A";
const BRASS = "#AD8B55";
const PAPER = "#FFFFFF";
const SELECT = "#1D4E89";
const ELECTRICAL = "#24516E";
const PLUMBING = "#1F5C57";

const TAGS = {
  cabinet: "CAB",
  door: "DR",
  garage: "GD",
  entry: "ENTRY",
  deck: "DECK",
};

function strokeWidth(zoom) {
  return Math.max(0.055, 1.15 / zoom);
}

function drawLabel(ctx, zoom, text, x, y, color = NAVY) {
  ctx.save();
  ctx.font = `500 ${12 / zoom}px Jost, Helvetica, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.setLineDash([]);
  ctx.lineWidth = 4 / zoom;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.94)";
  ctx.lineJoin = "round";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawSegmentLabel(ctx, zoom, a, b) {
  const length = dist(a, b);
  if (length < 0.4) return;
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const nx = -(b.y - a.y) / length;
  const ny = (b.x - a.x) / length;
  drawLabel(ctx, zoom, formatFeet(length), mx + nx * 1.05, my + ny * 1.05);
}

function floorFill(floor) {
  if (floor.material === "deck") return "#F4F1EC";
  if (floor.material === "tile") return "#F7F5F2";
  if (floor.material === "stone") return "#E7E4DE";
  return "#F3E6D4";
}

function pointBounds(points) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }
  return { minX, minY, maxX, maxY };
}

function drawStraightBoards(ctx, points, floor) {
  ctx.beginPath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.045;
  const a = points[0];
  const b = points[1];
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const deck = floor?.material === "deck";
  const across = deck && floor.boardAcross;
  const nx = across ? (b.x - a.x) / len : -(b.y - a.y) / len;
  const ny = across ? (b.y - a.y) / len : (b.x - a.x) / len;
  const spacing = deck ? Math.max(0.25, (floor.boardInches || 6) / 12) : 0.5;
  let min = Infinity;
  let max = -Infinity;
  for (const point of points) {
    const t = point.x * nx + point.y * ny;
    min = Math.min(min, t);
    max = Math.max(max, t);
  }
  for (let t = min + spacing; t < max; t += spacing) {
    ctx.moveTo(nx * t - ny * 80, ny * t + nx * 80);
    ctx.lineTo(nx * t + ny * 80, ny * t - nx * 80);
  }
  ctx.stroke();
}

/** Short boards turned to meet at 45 degrees, clipped to the floor outline. */
function drawHerringbone(ctx, points) {
  const box = pointBounds(points);
  const length = 1.7;
  const width = 0.42;
  const step = (length + width) / Math.SQRT2;
  const rowStep = width * Math.SQRT2;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.035;
  ctx.fillStyle = "rgba(27, 42, 65, 0.05)";
  let row = 0;
  for (let y = box.minY - step; y <= box.maxY + step; y += rowStep) {
    const angle = row % 2 === 0 ? Math.PI / 4 : -Math.PI / 4;
    const shift = row % 2 === 0 ? 0 : step / 2;
    for (let x = box.minX - step + shift; x <= box.maxX + step; x += step) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.rect(-length / 2, -width / 2, length, width);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    row += 1;
  }
}

function drawFloorPattern(ctx, floor, points) {
  const style = String(floor.style || "").toLowerCase();
  if (style === "herringbone" && (floor.material === "hardwood" || floor.material === "deck")) {
    drawHerringbone(ctx, points);
    return;
  }
  if (floor.material === "deck" || floor.material === "hardwood") drawStraightBoards(ctx, points, floor);
}

function hatchLines(ctx, points, dirX, dirY, spacing, style) {
  const len = Math.hypot(dirX, dirY) || 1;
  const jx = dirX / len;
  const jy = dirY / len;
  const sx = -jy;
  const sy = jx;
  let min = Infinity;
  let max = -Infinity;
  for (const point of points) {
    const t = point.x * sx + point.y * sy;
    min = Math.min(min, t);
    max = Math.max(max, t);
  }
  ctx.beginPath();
  ctx.strokeStyle = style.stroke;
  ctx.lineWidth = style.width;
  for (let t = min + spacing; t < max; t += spacing) {
    ctx.moveTo(sx * t - jx * 80, sy * t - jy * 80);
    ctx.lineTo(sx * t + jx * 80, sy * t + jy * 80);
  }
  ctx.stroke();
}

function drawJoistLayout(ctx, floor, inches) {
  const points = floor.points || [];
  if (points.length < 2) return;
  const a = points[0];
  const b = points[1];
  const edgeX = b.x - a.x;
  const edgeY = b.y - a.y;
  const dirX = floor.boardAcross ? edgeX : -edgeY;
  const dirY = floor.boardAcross ? edgeY : edgeX;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
  ctx.clip();
  hatchLines(ctx, points, dirX, dirY, Math.max(0.75, (inches || 16) / 12), { stroke: "#3E4C5E", width: 0.07 });
  ctx.restore();
}

function drawSpanBoard(ctx, board) {
  const a = board.a;
  const b = board.b;
  if (!a || !b) return;
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  if (len < 0.05) return;
  const w = Math.max(0.2, (board.inches || 6) / 12) / 2;
  const nx = (-(b.y - a.y) / len) * w;
  const ny = ((b.x - a.x) / len) * w;
  ctx.beginPath();
  ctx.moveTo(a.x + nx, a.y + ny);
  ctx.lineTo(b.x + nx, b.y + ny);
  ctx.lineTo(b.x - nx, b.y - ny);
  ctx.lineTo(a.x - nx, a.y - ny);
  ctx.closePath();
  ctx.fillStyle = board.kind === "splitter" ? "#C4B29A" : "#E7D7C3";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.04;
  ctx.stroke();
}

function drawBeamMark(ctx, beam, selected) {
  const a = beam.a;
  const b = beam.b;
  if (!a || !b) return;
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const nx = (-(b.y - a.y) / len) * 0.16;
  const ny = ((b.x - a.x) / len) * 0.16;
  ctx.beginPath();
  ctx.moveTo(a.x + nx, a.y + ny);
  ctx.lineTo(b.x + nx, b.y + ny);
  ctx.moveTo(a.x - nx, a.y - ny);
  ctx.lineTo(b.x - nx, b.y - ny);
  ctx.strokeStyle = selected ? SELECT : INK;
  ctx.lineWidth = 0.08;
  ctx.stroke();
}

function drawStairMark(ctx, stair, selected) {
  const a = stair.a;
  const b = stair.b;
  if (!a || !b) return;
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const tx = (b.x - a.x) / len;
  const ty = (b.y - a.y) / len;
  const half = (stair.width || 3) / 2;
  const nx = -ty * half;
  const ny = tx * half;
  ctx.beginPath();
  ctx.moveTo(a.x + nx, a.y + ny);
  ctx.lineTo(b.x + nx, b.y + ny);
  ctx.lineTo(b.x - nx, b.y - ny);
  ctx.lineTo(a.x - nx, a.y - ny);
  ctx.closePath();
  ctx.fillStyle = "#F4F1EC";
  ctx.fill();
  ctx.strokeStyle = selected ? SELECT : INK;
  ctx.lineWidth = selected ? 0.1 : 0.06;
  ctx.stroke();
  ctx.beginPath();
  for (let d = 10 / 12; d < len - 0.05; d += 10 / 12) {
    ctx.moveTo(a.x + tx * d + nx, a.y + ty * d + ny);
    ctx.lineTo(a.x + tx * d - nx, a.y + ty * d - ny);
  }
  ctx.stroke();
}

function drawRailingMark(ctx, rail, selected) {
  if (!rail.a || !rail.b) return;
  ctx.beginPath();
  ctx.moveTo(rail.a.x, rail.a.y);
  ctx.lineTo(rail.b.x, rail.b.y);
  ctx.strokeStyle = selected ? SELECT : NAVY;
  ctx.lineWidth = 0.12;
  ctx.stroke();
}

function drawFloor(ctx, floor, zoom, selected) {
  const points = floor.points || [];
  if (points.length < 3) return;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
  ctx.fillStyle = floorFill(floor);
  ctx.fill();
  ctx.save();
  ctx.clip();
  drawFloorPattern(ctx, floor, points);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
  ctx.strokeStyle = selected ? SELECT : INK;
  ctx.lineWidth = selected ? 0.16 : 0.1;
  ctx.stroke();
  const center = floorRotateHandle(points).center;
  drawLabel(ctx, zoom, `${Math.round(polygonArea(points))} sf`, center.x, center.y);
  if (selected) {
    const size = 9 / zoom;
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = 1.2 / zoom;
    for (const point of points) {
      ctx.fillRect(point.x - size / 2, point.y - size / 2, size, size);
      ctx.strokeRect(point.x - size / 2, point.y - size / 2, size, size);
    }
    const mid = 7 / zoom;
    for (let i = 0; i < points.length; i += 1) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      const x = (a.x + b.x) / 2;
      const y = (a.y + b.y) / 2;
      ctx.fillRect(x - mid / 2, y - mid / 2, mid, mid);
      ctx.strokeRect(x - mid / 2, y - mid / 2, mid, mid);
    }
    const rotate = floorRotateHandle(points);
    ctx.beginPath();
    ctx.moveTo(rotate.center.x, rotate.center.y);
    ctx.lineTo(rotate.x, rotate.y);
    ctx.strokeStyle = SELECT;
    ctx.lineWidth = 1.25 / zoom;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rotate.x, rotate.y, 7 / zoom, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = 1.4 / zoom;
    ctx.stroke();
  }
  ctx.restore();
}

function drawWall(ctx, wall, zoom, selected) {
  ctx.beginPath();
  if (wall.kind === "rect") {
    ctx.rect(wall.x, wall.y, wall.w, wall.h);
  } else {
    const pts = wall.points || [];
    if (pts.length < 2) return;
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
    if (wall.closed) ctx.closePath();
  }
  ctx.lineJoin = "miter";
  ctx.lineCap = "square";
  ctx.miterLimit = 2;
  const closed = wall.kind === "rect" || wall.closed;
  if (closed) {
    ctx.fillStyle = wall.role === "interior" ? "#EEF1F4" : "#D5DAE1";
    ctx.fill();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = wall.role === "interior" ? 0.14 : 0.34;
  ctx.stroke();
  if (selected) {
    ctx.strokeStyle = SELECT;
    ctx.lineWidth = 0.08;
    ctx.stroke();
  }
  if (wall.kind === "rect") {
    drawLabel(ctx, zoom, formatFeet(wall.w), wall.x + wall.w / 2, wall.y + wall.h + 0.95);
    drawLabel(ctx, zoom, formatFeet(wall.h), wall.x + wall.w + 1.05, wall.y + wall.h / 2);
  } else {
    for (const [a, b] of segments(wall)) drawSegmentLabel(ctx, zoom, a, b);
  }
}

function drawDoorSwing(ctx, hingeX, hingeY, leaf, zoom) {
  ctx.save();
  ctx.lineWidth = strokeWidth(zoom);
  ctx.strokeStyle = NAVY;
  ctx.fillStyle = "rgba(27, 42, 65, 0.06)";
  ctx.beginPath();
  ctx.moveTo(hingeX, hingeY);
  ctx.arc(hingeX, hingeY, leaf, 0, -Math.PI / 2, true);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hingeX, hingeY);
  ctx.lineTo(hingeX + leaf, hingeY);
  ctx.moveTo(hingeX, hingeY);
  ctx.lineTo(hingeX, hingeY - leaf);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hingeX, hingeY, leaf, 0, -Math.PI / 2, true);
  ctx.stroke();
  ctx.restore();
}

function drawSymbolShape(ctx, sym, zoom) {
  const { w, h, type } = sym;
  const lw = strokeWidth(zoom);
  ctx.lineJoin = "miter";
  ctx.lineCap = "butt";
  ctx.lineWidth = lw;

  if (type === "cabinet") {
    ctx.fillStyle = "rgba(173, 139, 85, 0.22)";
    ctx.strokeStyle = NAVY;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    const lip = Math.min(0.16, h * 0.16);
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2 + lip);
    ctx.lineTo(w / 2, -h / 2 + lip);
    const doors = Math.max(1, Math.round(w / 1.5));
    for (let i = 1; i < doors; i += 1) {
      const x = -w / 2 + (w * i) / doors;
      ctx.moveTo(x, -h / 2 + lip);
      ctx.lineTo(x, h / 2);
    }
    ctx.stroke();
    return;
  }

  if (type === "window") {
    ctx.fillStyle = "#F4F8F8";
    ctx.strokeStyle = NAVY;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h * 0.16);
    ctx.lineTo(w / 2, -h * 0.16);
    ctx.moveTo(-w / 2, h * 0.16);
    ctx.lineTo(w / 2, h * 0.16);
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(0, h / 2);
    ctx.stroke();
    return;
  }

  if (type === "door") {
    const leaf = Math.min(w, h) - 0.2;
    const hingeX = -w / 2 + 0.1;
    const hingeY = h / 2 - 0.1;
    drawDoorSwing(ctx, hingeX, hingeY, leaf, zoom);
    return;
  }

  if (type === "garage") {
    ctx.fillStyle = "#F7F5F2";
    ctx.strokeStyle = NAVY;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.beginPath();
    const panels = 4;
    for (let i = 1; i < panels; i += 1) {
      const y = -h / 2 + (h * i) / panels;
      ctx.moveTo(-w / 2, y);
      ctx.lineTo(w / 2, y);
    }
    ctx.stroke();
    ctx.strokeRect(-0.4, -0.12, 0.8, 0.24);
    return;
  }

  if (type === "entry") {
    ctx.fillStyle = "rgba(27, 42, 65, 0.04)";
    ctx.strokeStyle = NAVY;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    const doorW = Math.min(3, w * 0.46);
    const side = Math.min(0.55, Math.max(0.25, (w - doorW) / 6));
    const sideH = Math.min(0.7, h * 0.16);
    const sill = h / 2 - sideH;
    ctx.strokeRect(-doorW / 2 - side - 0.15, sill, side, sideH);
    ctx.strokeRect(doorW / 2 + 0.15, sill, side, sideH);
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 0.25, sill);
    ctx.lineTo(w / 2 - 0.25, sill);
    ctx.stroke();
    const leaf = Math.min(doorW * 0.92, sill - (-h / 2) - 0.2);
    drawDoorSwing(ctx, -doorW / 2, sill, Math.max(leaf, 1), zoom);
    return;
  }

  if (type === "deck") {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
    ctx.clip();
    ctx.fillStyle = "#F3EFE8";
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let y = -h / 2 + 0.5; y < h / 2 - 0.05; y += 0.5) {
      ctx.moveTo(-w / 2, y);
      ctx.lineTo(w / 2, y);
    }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = lw;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    return;
  }

  if (type === "outlet" || type === "switch" || type === "light" || type === "bib") {
    const color = type === "bib" ? PLUMBING : ELECTRICAL;
    const r = Math.min(w, h) * 0.32;
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    if (type === "outlet") {
      ctx.moveTo(-r * 0.28, -r * 0.38);
      ctx.lineTo(-r * 0.28, r * 0.38);
      ctx.moveTo(r * 0.28, -r * 0.38);
      ctx.lineTo(r * 0.28, r * 0.38);
      ctx.stroke();
    } else if (type === "light") {
      const k = r * 0.55;
      ctx.moveTo(-k, -k);
      ctx.lineTo(k, k);
      ctx.moveTo(k, -k);
      ctx.lineTo(-k, k);
      ctx.stroke();
    } else if (type === "bib") {
      ctx.moveTo(r * 0.7, 0);
      ctx.lineTo(r * 1.35, 0);
      ctx.moveTo(r * 1.35, -r * 0.32);
      ctx.lineTo(r * 1.35, r * 0.32);
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.font = `600 ${r * 1.15}px Jost, Helvetica, Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("S", 0, r * 0.04);
    }
    return;
  }

  if (type === "sink") {
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = PLUMBING;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.beginPath();
    ctx.ellipse(0, h * 0.06, w * 0.3, h * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -h * 0.28, Math.max(0.08, 2.2 / zoom), 0, Math.PI * 2);
    ctx.fillStyle = PLUMBING;
    ctx.fill();
    return;
  }

  if (type === "toilet") {
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = PLUMBING;
    ctx.fillRect(-w * 0.34, -h / 2, w * 0.68, h * 0.28);
    ctx.strokeRect(-w * 0.34, -h / 2, w * 0.68, h * 0.28);
    ctx.beginPath();
    ctx.ellipse(0, h * 0.08, w * 0.38, h * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawSymbol(ctx, sym, zoom, { selected, showTag, showSize }) {
  ctx.save();
  ctx.translate(sym.x, sym.y);
  ctx.rotate(((sym.rot || 0) * Math.PI) / 180);
  drawSymbolShape(ctx, sym, zoom);
  if (showTag && TAGS[sym.type] && sym.w * zoom > 34 && sym.h * zoom > 16) {
    drawLabel(ctx, zoom, TAGS[sym.type], 0, 0);
  }
  ctx.restore();

  if (showSize) {
    const spec = SYMBOLS[sym.type];
    if (spec && spec.group === "trade") {
      const point = localToWorld(sym, 0, sym.h / 2 + 0.85);
      drawLabel(ctx, zoom, `${formatFeet(sym.w)} × ${formatFeet(sym.h)}`, point.x, point.y);
    }
  }

  if (selected) {
    ctx.save();
    ctx.translate(sym.x, sym.y);
    ctx.rotate(((sym.rot || 0) * Math.PI) / 180);
    const pad = 0.15;
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 1.5 / zoom;
    ctx.setLineDash([5 / zoom, 4 / zoom]);
    ctx.strokeRect(-sym.w / 2 - pad, -sym.h / 2 - pad, sym.w + pad * 2, sym.h + pad * 2);
    ctx.setLineDash([]);
    const handles = symbolHandleList(sym, zoom);
    const rotate = handles.find((handle) => handle.kind === "rotate");
    ctx.beginPath();
    ctx.moveTo(0, -sym.h / 2);
    ctx.lineTo(rotate.lx, rotate.ly);
    ctx.lineWidth = 1.25 / zoom;
    ctx.strokeStyle = BRASS;
    ctx.stroke();
    for (const handle of handles) {
      if (handle.kind === "rotate") {
        ctx.beginPath();
        ctx.arc(handle.lx, handle.ly, 7 / zoom, 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.lineWidth = 1.4 / zoom;
        ctx.strokeStyle = NAVY;
        ctx.stroke();
      } else {
        const size = (handle.kind === "corner" ? 9 : 7) / zoom;
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = NAVY;
        ctx.lineWidth = 1.2 / zoom;
        ctx.fillRect(handle.lx - size / 2, handle.ly - size / 2, size, size);
        ctx.strokeRect(handle.lx - size / 2, handle.ly - size / 2, size, size);
      }
    }
    ctx.restore();
  }
}

function drawDraft(ctx, draft, zoom) {
  if (!draft) return;
  ctx.save();
  ctx.strokeStyle = NAVY;
  ctx.fillStyle = "rgba(27, 42, 65, 0.04)";
  ctx.lineWidth = 0.28;
  ctx.setLineDash([0.35, 0.22]);
  if (draft.a && draft.cursor && draft.kind !== "poly" && draft.kind !== "floor" && draft.kind !== "rect") {
    ctx.beginPath();
    ctx.moveTo(draft.a.x, draft.a.y);
    ctx.lineTo(draft.cursor.x, draft.cursor.y);
    ctx.stroke();
    drawSegmentLabel(ctx, zoom, draft.a, draft.cursor);
  }
  if ((draft.kind === "poly" || draft.kind === "floor") && draft.points.length) {
    ctx.beginPath();
    ctx.moveTo(draft.points[0].x, draft.points[0].y);
    for (let i = 1; i < draft.points.length; i += 1) {
      ctx.lineTo(draft.points[i].x, draft.points[i].y);
    }
    if (draft.cursor) ctx.lineTo(draft.cursor.x, draft.cursor.y);
    ctx.stroke();
    const pts = draft.cursor ? [...draft.points, draft.cursor] : draft.points;
    for (let i = 1; i < pts.length; i += 1) drawSegmentLabel(ctx, zoom, pts[i - 1], pts[i]);
  }
  if (draft.kind === "rect" && draft.anchor && draft.cursor) {
    const x = Math.min(draft.anchor.x, draft.cursor.x);
    const y = Math.min(draft.anchor.y, draft.cursor.y);
    const w = Math.abs(draft.cursor.x - draft.anchor.x);
    const h = Math.abs(draft.cursor.y - draft.anchor.y);
    ctx.strokeRect(x, y, w, h);
    ctx.fillRect(x, y, w, h);
    if (w >= 0.5) drawLabel(ctx, zoom, formatFeet(w), x + w / 2, y + h + 0.95);
    if (h >= 0.5) drawLabel(ctx, zoom, formatFeet(h), x + w + 1.05, y + h / 2);
  }
  ctx.restore();
}

function drawMarker(ctx, photo, number, zoom, selected) {
  const radius = Math.max(1.15, 16 / zoom);
  ctx.beginPath();
  ctx.arc(photo.x, photo.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = selected ? BRASS : NAVY;
  ctx.fill();
  ctx.lineWidth = Math.max(0.08, 2 / zoom);
  ctx.strokeStyle = PAPER;
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.font = `600 ${radius * 0.95}px Jost, Helvetica, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(number), photo.x, photo.y + radius * 0.04);
}

function drawGrid(ctx, width, height, view) {
  const x0 = -view.panX / view.zoom;
  const y0 = -view.panY / view.zoom;
  const x1 = (width - view.panX) / view.zoom;
  const y1 = (height - view.panY) / view.zoom;
  let step = view.zoom < 8 ? 5 : 1;
  const span = Math.max(x1 - x0, y1 - y0);
  if (span / step > 240) step = 5;
  if (span / step > 240) step = 10;
  const major = 5;
  const i0 = Math.floor(x0 / step);
  const i1 = Math.ceil(x1 / step);
  const j0 = Math.floor(y0 / step);
  const j1 = Math.ceil(y1 / step);
  const majorLine = (index) => Math.round(index * step) % major === 0;

  ctx.lineWidth = 1 / view.zoom;
  ctx.beginPath();
  ctx.strokeStyle = "#E6E8EC";
  for (let i = i0; i <= i1; i += 1) {
    if (majorLine(i)) continue;
    const x = i * step;
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y1);
  }
  for (let j = j0; j <= j1; j += 1) {
    if (majorLine(j)) continue;
    const y = j * step;
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
  }
  ctx.stroke();

  ctx.beginPath();
  ctx.strokeStyle = "#C5CAD3";
  for (let i = i0; i <= i1; i += 1) {
    if (!majorLine(i)) continue;
    const x = i * step;
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y1);
  }
  for (let j = j0; j <= j1; j += 1) {
    if (!majorLine(j)) continue;
    const y = j * step;
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
  }
  ctx.stroke();
}

function drawRuler(ctx, width, height, view) {
  ctx.save();
  ctx.font = "11px Jost, Helvetica, Arial, sans-serif";
  ctx.fillStyle = "#8A8175";
  const x0 = -view.panX / view.zoom;
  const x1 = (width - view.panX) / view.zoom;
  const y0 = -view.panY / view.zoom;
  const y1 = (height - view.panY) / view.zoom;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (let n = Math.ceil(x0 / 5) * 5; n <= x1; n += 5) {
    const sx = n * view.zoom + view.panX;
    if (sx < 36 || sx > width - 12) continue;
    ctx.fillText(String(n), sx, 6);
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  for (let n = Math.ceil(y0 / 5) * 5; n <= y1; n += 5) {
    const sy = n * view.zoom + view.panY;
    if (sy < 18 || sy > height - 36) continue;
    ctx.fillText(String(n), 6, sy);
  }
  ctx.restore();
}

function drawScaleBar(ctx, width, height, view) {
  const choices = [1, 2, 5, 10, 20, 40];
  const want = 110 / view.zoom;
  let feet = choices[0];
  for (const choice of choices) {
    if (Math.abs(choice - want) < Math.abs(feet - want)) feet = choice;
  }
  const px = feet * view.zoom;
  const x = 16;
  const y = height - 18;
  ctx.save();
  ctx.strokeStyle = NAVY;
  ctx.fillStyle = NAVY;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + px, y);
  ctx.moveTo(x, y - 5);
  ctx.lineTo(x, y + 5);
  ctx.moveTo(x + px, y - 5);
  ctx.lineTo(x + px, y + 5);
  ctx.stroke();
  ctx.font = "500 12px Jost, Helvetica, Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";
  ctx.fillText(formatFeet(feet), x, y - 7);
  ctx.restore();
}

function drawSnapMark(ctx, point, zoom) {
  if (!point) return;
  const arm = 7 / zoom;
  ctx.save();
  ctx.strokeStyle = "#7D6134";
  ctx.lineWidth = 1.25 / zoom;
  ctx.beginPath();
  ctx.moveTo(point.x - arm, point.y);
  ctx.lineTo(point.x + arm, point.y);
  ctx.moveTo(point.x, point.y - arm);
  ctx.lineTo(point.x, point.y + arm);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw the sheet. `width` and `height` are in the same pixels as `view`.
 * Selection chrome is omitted when `options.exportMode` is set.
 */
export function drawPlan(ctx, width, height, view, doc, options = {}) {
  if (width < 2 || height < 2) return;
  const zoom = view.zoom;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(view.panX, view.panY);
  ctx.scale(zoom, zoom);
  drawGrid(ctx, width, height, view);

  const selection = options.exportMode ? null : options.selection;
  for (const floor of doc.floors || []) {
    drawFloor(ctx, floor, zoom, selection?.kind === "floor" && selection.id === floor.id);
  }
  for (const frame of doc.framing || []) {
    const floor = (doc.floors || []).find((item) => item.id === frame.floorId);
    if (floor) drawJoistLayout(ctx, floor, frame.inches);
  }
  for (const board of doc.boards || []) drawSpanBoard(ctx, board);
  for (const beam of doc.beams || []) {
    drawBeamMark(ctx, beam, selection?.kind === "beam" && selection.id === beam.id);
  }
  for (const stair of doc.stairs || []) {
    drawStairMark(ctx, stair, selection?.kind === "stair" && selection.id === stair.id);
  }
  for (const rail of doc.railings || []) {
    drawRailingMark(ctx, rail, selection?.kind === "railing" && selection.id === rail.id);
  }
  for (const wall of doc.walls || []) {
    drawWall(ctx, wall, zoom, selection?.kind === "wall" && selection.id === wall.id);
  }
  for (const sym of doc.symbols || []) {
    const selected = selection?.kind === "symbol" && selection.id === sym.id;
    const sized = selected || (options.exportMode && SYMBOLS[sym.type]?.group === "trade" && sym.w >= 2);
    drawSymbol(ctx, sym, zoom, {
      selected,
      showTag: !options.icon,
      showSize: sized,
    });
  }
  if (!options.exportMode) drawDraft(ctx, options.draft, zoom);

  const planPhotos = (doc.photos || []).filter((photo) => photo.target === "plan");
  planPhotos.forEach((photo, index) => {
    drawMarker(
      ctx,
      photo,
      index + 1,
      zoom,
      selection?.kind === "photo" && selection.id === photo.id,
    );
  });
  if (!options.exportMode) drawSnapMark(ctx, options.snapCursor, zoom);
  ctx.restore();

  drawRuler(ctx, width, height, view);
  drawScaleBar(ctx, width, height, view);

  const empty = !(doc.walls || []).length && !(doc.floors || []).length && !(doc.symbols || []).length && !(doc.beams || []).length && !(doc.stairs || []).length && !(doc.boards || []).length && !(doc.railings || []).length && !planPhotos.length && !options.draft;
  if (empty && !options.exportMode) {
    ctx.save();
    ctx.fillStyle = "#5B636E";
    ctx.font = "500 15px Jost, Helvetica, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Walls, rooms, and marks land on this sheet.", width / 2, height / 2);
    ctx.restore();
  }
}

export function renderPlanImage(doc) {
  const width = 1600;
  const height = 1000;
  const view = frameView(doc, width, height, 78);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  drawPlan(ctx, width, height, view, doc, { exportMode: true });
  return { dataUrl: canvas.toDataURL("image/png"), width, height };
}

export function paintSymbolIcon(canvas, type) {
  const spec = SYMBOLS[type];
  if (!spec) return;
  const cssW = 56;
  const cssH = 40;
  const dpr = 2;
  canvas.width = cssW * dpr;
  canvas.height = cssH * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);
  const sym = { type, x: 0, y: 0, w: spec.w, h: spec.h, rot: 0 };
  const zoom = Math.min((cssW - 8) / spec.w, (cssH - 8) / spec.h);
  ctx.save();
  ctx.translate(cssW / 2, cssH / 2);
  ctx.scale(zoom, zoom);
  drawSymbolShape(ctx, sym, zoom);
  ctx.restore();
}
