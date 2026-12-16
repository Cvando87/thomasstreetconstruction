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

export function hitHandle(sym, wx, wy, zoom) {
  const handle = localToWorld(sym, sym.w / 2, sym.h / 2);
  return Math.hypot(wx - handle.x, wy - handle.y) <= Math.max(0.4, 12 / (zoom || 16));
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
