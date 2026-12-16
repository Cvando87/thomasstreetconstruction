/** Plan geometry in feet. The canvas y axis points down. */

export function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

export function snapValue(n, on = true) {
  if (!Number.isFinite(n)) return 0;
  if (!on) return Math.round(n * 100) / 100;
  return Math.round(n * 2) / 2;
}

export function snapPoint(point, on = true) {
  return { x: snapValue(point.x, on), y: snapValue(point.y, on) };
}

export function dist(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function roundQty(n) {
  if (!Number.isFinite(Number(n))) return 0;
  return Math.round(Number(n) * 100) / 100;
}

/** Nearest inch, written the way a carpenter marks a board. */
export function formatFeet(ft) {
  if (!Number.isFinite(ft)) return "";
  const sign = ft < 0 ? "-" : "";
  const abs = Math.abs(ft);
  let feet = Math.floor(abs + 1e-9);
  let inches = Math.round((abs - feet) * 12);
  if (inches === 12) {
    feet += 1;
    inches = 0;
  }
  if (feet === 0) return `${sign}${inches}"`;
  if (inches === 0) return `${sign}${feet}'`;
  return `${sign}${feet}'-${inches}"`;
}

export function segments(wall) {
  if (!wall) return [];
  if (wall.kind === "rect") {
    const p = [
      { x: wall.x, y: wall.y },
      { x: wall.x + wall.w, y: wall.y },
      { x: wall.x + wall.w, y: wall.y + wall.h },
      { x: wall.x, y: wall.y + wall.h },
    ];
    return [
      [p[0], p[1]],
      [p[1], p[2]],
      [p[2], p[3]],
      [p[3], p[0]],
    ];
  }
  const pts = wall.points || [];
  const segs = [];
  for (let i = 1; i < pts.length; i += 1) segs.push([pts[i - 1], pts[i]]);
  if (wall.closed && pts.length > 2) segs.push([pts[pts.length - 1], pts[0]]);
  return segs;
}

export function wallLength(wall) {
  return segments(wall).reduce((sum, [a, b]) => sum + dist(a, b), 0);
}

export function worldToLocal(sym, wx, wy) {
  const dx = wx - sym.x;
  const dy = wy - sym.y;
  const angle = (-(sym.rot || 0) * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: dx * cos - dy * sin, y: dx * sin + dy * cos };
}

export function localToWorld(sym, lx, ly) {
  const angle = ((sym.rot || 0) * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: sym.x + lx * cos - ly * sin,
    y: sym.y + lx * sin + ly * cos,
  };
}

export function hitSymbol(sym, wx, wy, zoom) {
  const local = worldToLocal(sym, wx, wy);
  const pad = Math.max(0.45, 10 / (zoom || 16));
  return Math.abs(local.x) <= sym.w / 2 + pad && Math.abs(local.y) <= sym.h / 2 + pad;
}

const SYMBOL_HANDLE_LAYOUT = [
  { kind: "corner", sx: -1, sy: -1 },
  { kind: "corner", sx: 1, sy: -1 },
  { kind: "corner", sx: 1, sy: 1 },
  { kind: "corner", sx: -1, sy: 1 },
  { kind: "side", sx: 0, sy: -1 },
  { kind: "side", sx: 1, sy: 0 },
  { kind: "side", sx: 0, sy: 1 },
  { kind: "side", sx: -1, sy: 0 },
];

function axisOf(rot) {
  const rad = ((rot || 0) * Math.PI) / 180;
  return {
    x: { x: Math.cos(rad), y: Math.sin(rad) },
    y: { x: -Math.sin(rad), y: Math.cos(rad) },
  };
}

/** Corners, side midpoints, and the rotate grip, in world feet. */
export function symbolHandleList(sym, zoom = 16) {
  const gap = Math.max(0.9, 22 / (zoom || 16));
  const handles = SYMBOL_HANDLE_LAYOUT.map((handle) => {
    const lx = handle.sx * sym.w / 2;
    const ly = handle.sy * sym.h / 2;
    return { ...handle, lx, ly, ...localToWorld(sym, lx, ly) };
  });
  const lx = 0;
  const ly = -sym.h / 2 - gap;
  handles.push({ kind: "rotate", sx: 0, sy: -1, lx, ly, ...localToWorld(sym, lx, ly) });
  return handles;
}

export function hitSymbolHandle(sym, wx, wy, zoom) {
  const radius = Math.max(0.35, 10 / (zoom || 16));
  const handles = symbolHandleList(sym, zoom);
  let best = null;
  let bestD = radius;
  for (const handle of handles) {
    const gap = Math.hypot(wx - handle.x, wy - handle.y);
    if (gap <= bestD) {
      bestD = gap;
      best = handle;
    }
  }
  if (!best || best.kind === "rotate") return best;
  const local = worldToLocal(sym, wx, wy);
  const inside = Math.abs(local.x) <= sym.w / 2 && Math.abs(local.y) <= sym.h / 2;
  if (!inside) return best;
  const fromCenter = Math.hypot(local.x, local.y);
  const fromHandle = Math.hypot(local.x - best.lx, local.y - best.ly);
  return fromCenter < fromHandle ? null : best;
}

/**
 * Resize or rotate a mark from a handle. The opposite corner or edge stays put.
 * Rotation snaps to 15 degrees. Width and depth snap to the 6 inch grid when asked.
 */
export function resizeSymbol(origin, handle, cursor, grid) {
  const rot = origin.rot || 0;
  const axis = axisOf(rot);
  if (!handle || handle.kind === "rotate") {
    const angle = Math.atan2(cursor.y - origin.y, cursor.x - origin.x);
    let deg = (angle * 180) / Math.PI + 90;
    deg = Math.round(deg / 15) * 15;
    deg = ((deg % 360) + 360) % 360;
    return { x: origin.x, y: origin.y, w: origin.w, h: origin.h, rot: deg };
  }
  const sx = handle.sx;
  const sy = handle.sy;
  if (handle.kind === "corner") {
    const fixed = localToWorld(origin, (-sx * origin.w) / 2, (-sy * origin.h) / 2);
    const relx = cursor.x - fixed.x;
    const rely = cursor.y - fixed.y;
    const newW = snapValue(Math.max((relx * axis.x.x + rely * axis.x.y) * sx, 0.5), grid);
    const newH = snapValue(Math.max((relx * axis.y.x + rely * axis.y.y) * sy, 0.5), grid);
    return {
      x: fixed.x + axis.x.x * sx * (newW / 2) + axis.y.x * sy * (newH / 2),
      y: fixed.y + axis.x.y * sx * (newW / 2) + axis.y.y * sy * (newH / 2),
      w: newW,
      h: newH,
      rot,
    };
  }
  if (sx !== 0) {
    const fixed = localToWorld(origin, (-sx * origin.w) / 2, 0);
    const relx = cursor.x - fixed.x;
    const rely = cursor.y - fixed.y;
    const newW = snapValue(Math.max((relx * axis.x.x + rely * axis.x.y) * sx, 0.5), grid);
    return {
      x: fixed.x + axis.x.x * sx * (newW / 2),
      y: fixed.y + axis.x.y * sx * (newW / 2),
      w: newW,
      h: origin.h,
      rot,
    };
  }
  const fixed = localToWorld(origin, 0, (-sy * origin.h) / 2);
  const relx = cursor.x - fixed.x;
  const rely = cursor.y - fixed.y;
  const newH = snapValue(Math.max((relx * axis.y.x + rely * axis.y.y) * sy, 0.5), grid);
  return {
    x: fixed.x + axis.y.x * sy * (newH / 2),
    y: fixed.y + axis.y.y * sy * (newH / 2),
    w: origin.w,
    h: newH,
    rot,
  };
}

export function angleDiff(a, b) {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return Math.min(d, 360 - d);
}

/** Pull a rotation onto a nearby wall when the mark is already close to parallel. */
export function snapAngleToWalls(rot, center, walls) {
  let best = null;
  for (const wall of walls || []) {
    for (const [a, b] of segments(wall)) {
      if (dist(a, b) < 0.5) continue;
      const proj = projectOnSegment(center, a, b);
      if (!proj || proj.gap > 2.75) continue;
      const wallRot = ((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 360) % 360;
      const alt = (wallRot + 180) % 360;
      const pick = angleDiff(rot, wallRot) <= angleDiff(rot, alt) ? wallRot : alt;
      const delta = Math.min(angleDiff(rot, wallRot), angleDiff(rot, alt));
      if (delta > 22) continue;
      if (!best || proj.gap < best.gap) best = { rot: pick, gap: proj.gap };
    }
  }
  return best ? Math.round(best.rot * 1000) / 1000 : rot;
}

function projectOnSegment(point, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return null;
  let t = ((point.x - a.x) * dx + (point.y - a.y) * dy) / (len * len);
  t = clamp(t, 0, 1);
  const x = a.x + t * dx;
  const y = a.y + t * dy;
  return { x, y, t, len, tx: dx / len, ty: dy / len, ax: a.x, ay: a.y, gap: Math.hypot(point.x - x, point.y - y) };
}

export function polygonArea(points) {
  if (!points || points.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

export function polygonCentroid(points) {
  if (!points?.length) return { x: 0, y: 0 };
  let area2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const cross = a.x * b.y - b.x * a.y;
    area2 += cross;
    cx += (a.x + b.x) * cross;
    cy += (a.y + b.y) * cross;
  }
  if (Math.abs(area2) < 1e-6) {
    const avg = points.reduce((sum, point) => ({ x: sum.x + point.x, y: sum.y + point.y }), { x: 0, y: 0 });
    return { x: avg.x / points.length, y: avg.y / points.length };
  }
  return { x: cx / (3 * area2), y: cy / (3 * area2) };
}

export function pointInPolygon(point, points) {
  if (!points || points.length < 3) return false;
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const a = points[i];
    const b = points[j];
    const crosses = a.y > point.y !== b.y > point.y;
    if (!crosses) continue;
    const x = ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y || 1e-9) + a.x;
    if (point.x < x) inside = !inside;
  }
  return inside;
}

export function hitPolygonVertex(points, point, zoom) {
  const radius = Math.max(0.48, 13 / (zoom || 16));
  for (let i = 0; i < points.length; i += 1) {
    if (dist(points[i], point) <= radius) return i;
  }
  return -1;
}

export function hitPolygonEdge(points, point, zoom) {
  const vertex = Math.max(0.48, 13 / (zoom || 16));
  const limit = Math.max(0.42, 11 / (zoom || 16));
  let best = -1;
  let bestD = limit;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    if (dist(point, a) <= vertex || dist(point, b) <= vertex) continue;
    const gap = distToSegment(point, a, b);
    if (gap <= bestD) {
      bestD = gap;
      best = i;
    }
  }
  return best;
}

export function floorRotateHandle(points) {
  const center = polygonCentroid(points);
  let minY = center.y;
  for (const point of points) minY = Math.min(minY, point.y);
  return { x: center.x, y: minY - 1.2, center };
}

export function movePolygonEdge(points, index, cursor, grid) {
  const next = points.map((point) => ({ x: point.x, y: point.y }));
  const a = points[index];
  const b = points[(index + 1) % points.length];
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const nx = -(b.y - a.y) / len;
  const ny = (b.x - a.x) / len;
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  let shift = (cursor.x - mid.x) * nx + (cursor.y - mid.y) * ny;
  if (grid) shift = Math.round(shift * 2) / 2;
  const j = (index + 1) % points.length;
  next[index] = { x: a.x + nx * shift, y: a.y + ny * shift };
  next[j] = { x: b.x + nx * shift, y: b.y + ny * shift };
  return next;
}

export function rotatePoints(points, center, deltaDeg) {
  const rad = (deltaDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return points.map((point) => {
    const dx = point.x - center.x;
    const dy = point.y - center.y;
    return {
      x: center.x + dx * cos - dy * sin,
      y: center.y + dx * sin + dy * cos,
    };
  });
}

export function snapFloorPoint(point, { walls, floors, selfId, grid }) {
  let best = null;
  const consider = (x, y, bonus) => {
    const gap = Math.hypot(point.x - x, point.y - y);
    if (gap > 1.35) return;
    const score = gap - bonus;
    if (!best || score < best.score) best = { x, y, score };
  };
  for (const wall of walls || []) {
    for (const [a, b] of segments(wall)) {
      consider(a.x, a.y, 0.35);
      consider(b.x, b.y, 0.35);
      const proj = projectOnSegment(point, a, b);
      if (proj) consider(proj.x, proj.y, 0);
    }
  }
  for (const floor of floors || []) {
    if (!floor || floor.id === selfId) continue;
    for (const vertex of floor.points || []) consider(vertex.x, vertex.y, 0.15);
  }
  if (!best) return snapPoint(point, grid);
  return { x: Math.round(best.x * 1000) / 1000, y: Math.round(best.y * 1000) / 1000 };
}

function parallelAngle(a, b) {
  const cross = Math.abs(Math.sin(a - b));
  return cross <= Math.sin((12 * Math.PI) / 180);
}

/** Slide a whole outline so a near-parallel edge sits on a wall, and turn it to match. */
export function snapPolygonToWalls(points, walls) {
  const copy = points.map((point) => ({ x: point.x, y: point.y }));
  let best = null;
  for (let i = 0; i < copy.length; i += 1) {
    const a = copy[i];
    const b = copy[(i + 1) % copy.length];
    if (dist(a, b) < 0.4) continue;
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    for (const wall of walls || []) {
      for (const [c, d] of segments(wall)) {
        if (dist(c, d) < 0.4) continue;
        const wang = Math.atan2(d.y - c.y, d.x - c.x);
        if (!parallelAngle(ang, wang)) continue;
        const proj = projectOnSegment(mid, c, d);
        if (!proj || proj.gap > 1.35) continue;
        if (!best || proj.gap < best.gap) best = { i, ang, wang, c, d, gap: proj.gap };
      }
    }
  }
  if (!best) return copy;
  let delta = best.wang - best.ang;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  const flipped = delta > 0 ? delta - Math.PI : delta + Math.PI;
  if (Math.abs(flipped) < Math.abs(delta)) delta = flipped;
  const rotated = rotatePoints(copy, polygonCentroid(copy), (delta * 180) / Math.PI);
  const a = rotated[best.i];
  const b = rotated[(best.i + 1) % rotated.length];
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const proj = projectOnSegment(mid, best.c, best.d);
  if (!proj) return rotated;
  return rotated.map((point) => ({ x: point.x + proj.x - mid.x, y: point.y + proj.y - mid.y }));
}

function exteriorSegments(walls, skipId) {
  const found = [];
  for (const wall of walls || []) {
    if (!wall || wall.id === skipId || wall.role === "interior") continue;
    found.push(...segments(wall));
  }
  return found;
}

function unionLength(intervals) {
  const sorted = intervals
    .filter((span) => span[1] - span[0] > 0.02)
    .sort((a, b) => a[0] - b[0]);
  let total = 0;
  let end = -Infinity;
  for (const [lo, hi] of sorted) {
    if (lo > end) total += hi - lo;
    else if (hi > end) total += hi - end;
    end = Math.max(end, hi);
  }
  return total;
}

/** Length of an interior segment that already lies on an exterior wall. */
export function sharedExteriorLength(segment, walls, skipId) {
  const [a, b] = segment;
  const span = dist(a, b);
  if (span < 1e-6) return 0;
  const ux = (b.x - a.x) / span;
  const uy = (b.y - a.y) / span;
  const intervals = [];
  for (const [c, d] of exteriorSegments(walls, skipId)) {
    const run = dist(c, d);
    if (run < 1e-6) continue;
    const vx = (d.x - c.x) / run;
    const vy = (d.y - c.y) / run;
    if (Math.abs(ux * vy - uy * vx) > Math.sin((8 * Math.PI) / 180)) continue;
    const off = (point) => Math.abs((point.x - c.x) * vy - (point.y - c.y) * vx);
    if (off(a) > 0.2 || off(b) > 0.2) continue;
    const tc = (c.x - a.x) * ux + (c.y - a.y) * uy;
    const td = (d.x - a.x) * ux + (d.y - a.y) * uy;
    const lo = Math.max(0, Math.min(tc, td));
    const hi = Math.min(span, Math.max(tc, td));
    if (hi - lo > 0.02) intervals.push([lo, hi]);
  }
  return unionLength(intervals);
}

export function billableWallLength(wall, walls) {
  const full = wallLength(wall);
  if (!wall || wall.role !== "interior") return roundQty(full);
  let shared = 0;
  for (const segment of segments(wall)) shared += sharedExteriorLength(segment, walls, wall.id);
  return roundQty(Math.max(0, full - shared));
}

function alignInteriorSegment(a, b, segs) {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const len = Math.hypot(abx, aby);
  if (len < 0.2) return;
  const ang = Math.atan2(aby, abx);
  let best = null;
  for (const [c, d] of segs) {
    const run = dist(c, d);
    if (run < 0.2) continue;
    const wang = Math.atan2(d.y - c.y, d.x - c.x);
    if (!parallelAngle(ang, wang)) continue;
    const vx = (d.x - c.x) / run;
    const vy = (d.y - c.y) / run;
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const gap = Math.abs((mid.x - c.x) * vy - (mid.y - c.y) * vx);
    if (gap > 1.35) continue;
    if (!best || gap < best.gap) best = { c, vx, vy, gap };
  }
  if (best) {
    const project = (point) => {
      const t = (point.x - best.c.x) * best.vx + (point.y - best.c.y) * best.vy;
      return { x: best.c.x + best.vx * t, y: best.c.y + best.vy * t };
    };
    const pa = project(a);
    const pb = project(b);
    a.x = pa.x;
    a.y = pa.y;
    b.x = pb.x;
    b.y = pb.y;
    return;
  }
  for (const point of [a, b]) {
    let near = null;
    for (const [c, d] of segs) {
      const proj = projectOnSegment(point, c, d);
      if (!proj || proj.gap > 1.35) continue;
      if (!near || proj.gap < near.gap) near = proj;
    }
    if (near) {
      point.x = near.x;
      point.y = near.y;
    }
  }
}

/** Pull an interior wall onto the exterior. A shared edge stays the exterior wall. */
export function snapInteriorWall(wall, walls, grid) {
  if (!wall || wall.role !== "interior") return wall;
  const segs = exteriorSegments(walls, wall.id);
  if (!segs.length) return wall;
  if (wall.kind === "poly") {
    const pts = wall.points.map((point) => ({ x: point.x, y: point.y }));
    for (let i = 1; i < pts.length; i += 1) alignInteriorSegment(pts[i - 1], pts[i], segs);
    if (wall.closed && pts.length > 2) alignInteriorSegment(pts[pts.length - 1], pts[0], segs);
    wall.points = pts.map((point) => snapPoint(point, false));
    return wall;
  }
  if (wall.kind === "rect") {
    const edges = segments(wall);
    let best = null;
    for (const [a, b] of edges) {
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      for (const [c, d] of segs) {
        const wang = Math.atan2(d.y - c.y, d.x - c.x);
        if (!parallelAngle(ang, wang)) continue;
        const proj = projectOnSegment(mid, c, d);
        if (!proj || proj.gap > 1.35) continue;
        if (!best || proj.gap < best.gap) best = { mid, proj };
      }
    }
    if (best) {
      wall.x += best.proj.x - best.mid.x;
      wall.y += best.proj.y - best.mid.y;
    }
  }
  void grid;
  return wall;
}

export function snapToExteriorPoint(point, walls, grid = true) {
  const segs = exteriorSegments(walls);
  let best = null;
  for (const [a, b] of segs) {
    const proj = projectOnSegment(point, a, b);
    if (!proj || proj.gap > 1.35) continue;
    if (!best || proj.gap < best.gap) best = proj;
  }
  if (!best) return snapPoint(point, grid);
  let t = best.t;
  if (grid && best.len >= 0.5) t = clamp(Math.round(best.t * best.len * 2) / 2 / best.len, 0, 1);
  return {
    x: Math.round((best.ax + best.tx * t * best.len) * 1000) / 1000,
    y: Math.round((best.ay + best.ty * t * best.len) * 1000) / 1000,
  };
}

export function distToSegment(point, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(point.x - a.x, point.y - a.y);
  let t = ((point.x - a.x) * dx + (point.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy));
}

export function hitWall(wall, point, zoom) {
  const limit = Math.max(0.5, 8 / (zoom || 16));
  return segments(wall).some(([a, b]) => distToSegment(point, a, b) <= limit);
}

export function contentBounds(doc, pad = 2) {
  const pts = [];
  const add = (x, y) => {
    if (Number.isFinite(x) && Number.isFinite(y)) pts.push({ x, y });
  };
  for (const wall of doc.walls || []) {
    if (wall.kind === "rect") {
      add(wall.x, wall.y);
      add(wall.x + wall.w, wall.y + wall.h);
    } else {
      for (const point of wall.points || []) add(point.x, point.y);
    }
  }
  for (const sym of doc.symbols || []) {
    const corners = [
      [-sym.w / 2, -sym.h / 2],
      [sym.w / 2, -sym.h / 2],
      [sym.w / 2, sym.h / 2],
      [-sym.w / 2, sym.h / 2],
    ];
    for (const [lx, ly] of corners) {
      const world = localToWorld(sym, lx, ly);
      add(world.x, world.y);
    }
  }
  for (const floor of doc.floors || []) {
    for (const point of floor.points || []) add(point.x, point.y);
  }
  for (const mark of [...(doc.beams || []), ...(doc.boards || []), ...(doc.stairs || []), ...(doc.railings || [])]) {
    add(mark.a?.x, mark.a?.y);
    add(mark.b?.x, mark.b?.y);
  }
  for (const photo of doc.photos || []) {
    if (photo.target === "plan") add(photo.x, photo.y);
  }
  if (!pts.length) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of pts) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }
  return {
    minX: minX - pad,
    minY: minY - pad,
    maxX: maxX + pad,
    maxY: maxY + pad,
  };
}

const WALL_REACH = 1.35;
const OBJECT_REACH = 1.85;

function degFromRad(rad) {
  const deg = ((rad * 180) / Math.PI) % 360;
  return Math.round(((deg + 360) % 360) * 1000) / 1000;
}

function projectSegment(point, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return null;
  let t = ((point.x - a.x) * dx + (point.y - a.y) * dy) / (len * len);
  t = clamp(t, 0, 1);
  return {
    x: a.x + t * dx,
    y: a.y + t * dy,
    t,
    len,
    tx: dx / len,
    ty: dy / len,
    ax: a.x,
    ay: a.y,
  };
}

function edgeGap(sym, free, rot, a, b) {
  const probe = { x: free.x, y: free.y, rot: rot || 0 };
  const samples = [
    [0, 0],
    [-sym.w / 2, -sym.h / 2],
    [sym.w / 2, -sym.h / 2],
    [sym.w / 2, sym.h / 2],
    [-sym.w / 2, sym.h / 2],
  ];
  let best = Infinity;
  for (const [lx, ly] of samples) {
    const world = localToWorld(probe, lx, ly);
    best = Math.min(best, distToSegment(world, a, b));
  }
  return best;
}

function wallPose(sym, free, segment, mount, grid) {
  const proj = projectSegment(free, segment[0], segment[1]);
  if (!proj) return null;
  if (edgeGap(sym, free, sym.rot, segment[0], segment[1]) > WALL_REACH) return null;
  const n1 = { x: -proj.ty, y: proj.tx };
  let signed = (free.x - proj.ax) * n1.x + (free.y - proj.ay) * n1.y;
  if (Math.abs(signed) <= 0.05) {
    const rad = ((sym.rot || 0) * Math.PI) / 180;
    const facing = { x: -Math.sin(rad), y: Math.cos(rad) };
    signed = facing.x * n1.x + facing.y * n1.y >= 0 ? 1 : -1;
  }
  const room = signed >= 0 ? n1 : { x: -n1.x, y: -n1.y };
  const facing = mount === "swing" ? { x: -room.x, y: -room.y } : room;
  const offset = mount === "center" ? 0 : sym.h / 2;
  let t = proj.t;
  const half = Math.min(sym.w / 2, proj.len / 2);
  const minT = proj.len > 0 ? half / proj.len : 0;
  const maxT = 1 - minT;
  if (grid && proj.len >= 0.5) t = Math.round(t * proj.len * 2) / 2 / proj.len;
  t = minT <= maxT ? clamp(t, minT, maxT) : 0.5;
  const wallX = proj.ax + proj.tx * t * proj.len;
  const wallY = proj.ay + proj.ty * t * proj.len;
  return {
    x: wallX + room.x * offset,
    y: wallY + room.y * offset,
    rot: degFromRad(Math.atan2(-facing.x, facing.y)),
    snapped: "wall",
    gap: Math.hypot(wallX + room.x * offset - free.x, wallY + room.y * offset - free.y),
  };
}

function nearestWallPose(sym, free, walls, mount, grid) {
  let best = null;
  for (const wall of walls || []) {
    for (const segment of segments(wall)) {
      const pose = wallPose(sym, free, segment, mount, grid);
      if (!pose) continue;
      if (!best || pose.gap < best.gap) best = pose;
    }
  }
  return best;
}

function objectPose(sym, free, other) {
  const docks = [
    { lx: (other.w + sym.w) / 2, ly: 0 },
    { lx: -(other.w + sym.w) / 2, ly: 0 },
    { lx: 0, ly: (other.h + sym.h) / 2 },
    { lx: 0, ly: -(other.h + sym.h) / 2 },
  ];
  const local = worldToLocal(other, free.x, free.y);
  const inside =
    Math.abs(local.x) <= other.w / 2 + 0.35 && Math.abs(local.y) <= other.h / 2 + 0.35;
  let best = null;
  for (const dock of docks) {
    const world = localToWorld(other, dock.lx, dock.ly);
    const gap = Math.hypot(world.x - free.x, world.y - free.y);
    if (!best || gap < best.gap) {
      best = {
        x: world.x,
        y: world.y,
        rot: ((Number(other.rot) || 0) % 360 + 360) % 360,
        snapped: "symbol",
        symbolType: other.type,
        gap,
        inside,
      };
    }
  }
  if (!best) return null;
  if (!best.inside && best.gap > OBJECT_REACH) return null;
  if (best.inside) best.gap = 0;
  return best;
}

/**
 * Move a mark onto the nearest wall or neighboring mark.
 * Walls set the long side along the wall. Neighbors copy that mark's rotation.
 * `mount` is "back" (edge against the wall), "swing" (hinge on the wall), or "center".
 */
export function snapSymbolPose(sym, free, { walls, symbols, grid, mount, selfId }) {
  const fallback = {
    x: snapValue(free.x, grid),
    y: snapValue(free.y, grid),
    rot: ((Number(sym.rot) % 360) + 360) % 360 || 0,
    snapped: null,
    symbolType: null,
  };
  const wall = nearestWallPose(sym, free, walls, mount || "center", grid);
  let neighbor = null;
  for (const other of symbols || []) {
    if (!other || other.id === selfId) continue;
    const pose = objectPose(sym, free, other);
    if (!pose) continue;
    if (!neighbor || pose.gap < neighbor.gap) neighbor = pose;
  }
  let pose = null;
  if (wall && neighbor) pose = neighbor.gap <= wall.gap ? neighbor : wall;
  else pose = neighbor || wall;
  if (!pose) return fallback;
  const jump = Math.max(3.5, (sym.h || 0) / 2 + 1.25);
  if (Math.hypot(pose.x - free.x, pose.y - free.y) > jump) return fallback;
  return {
    x: Math.round(pose.x * 1000) / 1000,
    y: Math.round(pose.y * 1000) / 1000,
    rot: Math.round((((pose.rot % 360) + 360) % 360) * 1000) / 1000,
    snapped: pose.snapped,
    symbolType: pose.symbolType || null,
  };
}

function cutHit(p, q, a, b) {
  const rx = q.x - p.x;
  const ry = q.y - p.y;
  const sx = b.x - a.x;
  const sy = b.y - a.y;
  const denom = rx * sy - ry * sx;
  if (Math.abs(denom) < 1e-9) return null;
  const t = ((a.x - p.x) * sy - (a.y - p.y) * sx) / denom;
  const u = ((a.x - p.x) * ry - (a.y - p.y) * rx) / denom;
  if (t <= 1e-4 || t >= 1 - 1e-4 || u < -1e-4 || u > 1 + 1e-4) return null;
  return { t, u, x: p.x + t * rx, y: p.y + t * ry };
}

/** Split a simple polygon with a segment that crosses it. Returns null when the segment does not span the shape. */
export function splitPolygon(points, a, b) {
  if (!points || points.length < 3 || !a || !b) return null;
  const hits = [];
  const n = points.length;
  for (let i = 0; i < n; i += 1) {
    const hit = cutHit(points[i], points[(i + 1) % n], a, b);
    if (!hit) continue;
    if (hits.some((other) => Math.hypot(other.x - hit.x, other.y - hit.y) < 0.05)) continue;
    hits.push({ i, ...hit });
  }
  if (hits.length < 2) return null;
  hits.sort((left, right) => left.u - right.u);
  const enter = hits[0];
  const exit = hits[hits.length - 1];
  if (enter.i === exit.i) return null;
  const walk = (fromEdge, toEdge, start, end) => {
    const poly = [{ x: start.x, y: start.y }];
    let index = (fromEdge + 1) % n;
    let guard = 0;
    while (index !== (toEdge + 1) % n && guard < n + 1) {
      poly.push({ x: points[index].x, y: points[index].y });
      index = (index + 1) % n;
      guard += 1;
    }
    poly.push({ x: end.x, y: end.y });
    return poly;
  };
  const first = walk(enter.i, exit.i, enter, exit);
  const second = walk(exit.i, enter.i, exit, enter);
  if (polygonArea(first) < 0.5 || polygonArea(second) < 0.5) return null;
  return {
    parts: [first, second],
    a: { x: enter.x, y: enter.y },
    b: { x: exit.x, y: exit.y },
  };
}

export function frameView(doc, width, height, padPx = 56) {
  const bounds = contentBounds(doc, 2);
  if (!bounds || width < 40 || height < 40) {
    return { panX: 48, panY: 48, zoom: 16 };
  }
  const worldW = Math.max(bounds.maxX - bounds.minX, 1);
  const worldH = Math.max(bounds.maxY - bounds.minY, 1);
  const zoom = clamp(
    Math.min((width - padPx * 2) / worldW, (height - padPx * 2) / worldH),
    6,
    80,
  );
  const usedW = worldW * zoom;
  const usedH = worldH * zoom;
  return {
    zoom,
    panX: padPx + (width - padPx * 2 - usedW) / 2 - bounds.minX * zoom,
    panY: padPx + (height - padPx * 2 - usedH) / 2 - bounds.minY * zoom,
  };
}
