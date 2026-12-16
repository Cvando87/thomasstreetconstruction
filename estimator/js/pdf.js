import { tradeLabel } from "./catalog.js";
import { renderPlanImage } from "./draw.js";
import { roundQty } from "./geometry.js";
import { buildQuoteContext } from "./quote-context.js";

function parsePrice(value) {
  if (value == null) return null;
  const raw = String(value).trim();
  if (!raw) return null;
  const n = Number(raw.replace(/[$,\s]/g, ""));
  return Number.isFinite(n) ? n : null;
}

function money(n) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function priceCell(value) {
  const n = parsePrice(value);
  if (n != null) return money(n);
  const raw = String(value || "").trim();
  return raw || "TBD";
}

function qtyCell(value) {
  if (value === "" || value == null) return "—";
  const n = Number(value);
  return Number.isFinite(n) ? String(roundQty(n)) : String(value);
}

function notesCell(line) {
  const parts = [];
  if (line.notes) parts.push(line.notes);
  if (line.detached) parts.push("Detached from the plan.");
  if (line.kind === "coordination" && !parts.some((part) => part.includes("Coordination"))) {
    parts.push("Coordination mark.");
  }
  return parts.join(" ");
}

function photoWhere(photo, lines) {
  if (photo.target === "plan") return "On the plan";
  if (photo.lineId) {
    const line = lines.find((item) => item.id === photo.lineId);
    return line ? `With "${line.description || "scope line"}"` : "With a scope line";
  }
  return "Not attached";
}

function slug(value) {
  const text = String(value || "quote")
    .trim()
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "");
  return text || "quote";
}

/**
 * Build a letter-size quote and start the browser download.
 * Returns the filename.
 */
export async function exportQuotePdf(doc) {
  const lib = window.jspdf;
  if (!lib?.jsPDF) throw new Error("The PDF library did not load.");
  const pdf = new lib.jsPDF({ unit: "pt", format: "letter", compress: true });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 40;
  const contentW = pageW - margin * 2;
  const context = buildQuoteContext(doc);
  let y = 0;

  function header(label) {
    pdf.setFillColor(27, 42, 65);
    pdf.rect(0, 0, pageW, 48, "F");
    pdf.setFillColor(173, 139, 85);
    pdf.rect(0, 48, pageW, 3, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFont("times", "bold");
    pdf.setFontSize(16);
    pdf.text("Thomas Street Construction", margin, 30);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(199, 169, 119);
    pdf.text(label, pageW - margin, 30, { align: "right" });
    return 72;
  }

  function newPage(label) {
    pdf.addPage();
    y = header(label);
  }

  function need(height, label) {
    if (y + height > pageH - 46) newPage(label);
  }

  y = header(context.sheetLabel);

  const project = doc.projectName.trim() || "Untitled project";
  const client = doc.clientName.trim() || "Client not named";
  const date = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  pdf.setTextColor(27, 42, 65);
  pdf.setFont("times", "bold");
  pdf.setFontSize(20);
  const titleLines = pdf.splitTextToSize(project, contentW - 150);
  pdf.text(titleLines, margin, y + 4);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(91, 99, 110);
  pdf.text(date, margin + contentW, y + 4, { align: "right" });
  y += Math.max(22, titleLines.length * 22);

  pdf.setTextColor(30, 30, 30);
  pdf.setFontSize(10);
  pdf.text(`Client: ${client}`, margin, y);
  y += 14;
  pdf.text(`Trade: ${tradeLabel(doc.jobType)}`, margin, y);
  y += 16;

  const image = renderPlanImage(doc);
  let drawW = contentW;
  let drawH = drawW * (image.height / image.width);
  const maxH = 360;
  if (drawH > maxH) {
    drawH = maxH;
    drawW = maxH * (image.width / image.height);
  }
  const imageX = margin + (contentW - drawW) / 2;
  pdf.addImage(image.dataUrl, "PNG", imageX, y, drawW, drawH);
  pdf.setDrawColor(217, 210, 198);
  pdf.setLineWidth(0.75);
  pdf.rect(imageX, y, drawW, drawH);
  y += drawH + 14;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(58, 64, 73);
  const summary = pdf.splitTextToSize(context.planSummary.text, contentW);
  pdf.text(summary, margin, y);
  y += summary.length * 12 + 4;
  pdf.setTextColor(91, 99, 110);
  const caveat = pdf.splitTextToSize(
    "Dimensions follow the drawing. Confirm them on site before the work is priced.",
    contentW,
  );
  pdf.text(caveat, margin, y);
  y += caveat.length * 12 + 8;

  const cols = [
    { key: "trade", label: "Trade", w: 102, align: "left" },
    { key: "description", label: "Description", w: 146, align: "left" },
    { key: "qty", label: "Qty", w: 36, align: "right" },
    { key: "unit", label: "Unit", w: 36, align: "left" },
    { key: "price", label: "Price", w: 68, align: "right" },
  ];
  const used = cols.reduce((sum, col) => sum + col.w, 0);
  cols.push({ key: "notes", label: "Notes", w: contentW - used, align: "left" });

  function rowValues(line) {
    return {
      trade: tradeLabel(line.trade),
      description: line.description || "—",
      qty: qtyCell(line.qty),
      unit: line.unit || "—",
      price: priceCell(line.price),
      notes: notesCell(line),
    };
  }

  function drawTableHead() {
    pdf.setFillColor(236, 231, 223);
    pdf.rect(margin, y, contentW, 16, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(27, 42, 65);
    let x = margin;
    for (const col of cols) {
      const tx = col.align === "right" ? x + col.w - 4 : x + 4;
      pdf.text(col.label, tx, y + 11, { align: col.align });
      x += col.w;
    }
    y += 16;
  }

  function startScope() {
    newPage("Scope of work");
    pdf.setFont("times", "italic");
    pdf.setFontSize(16);
    pdf.setTextColor(27, 42, 65);
    pdf.text("Scope of work", margin, y);
    y += 8;
    pdf.setDrawColor(173, 139, 85);
    pdf.setLineWidth(0.8);
    pdf.line(margin, y, margin + 72, y);
    y += 14;
    drawTableHead();
  }

  if (y > pageH - 160) startScope();
  else {
    pdf.setFont("times", "italic");
    pdf.setFontSize(16);
    pdf.setTextColor(27, 42, 65);
    pdf.text("Scope of work", margin, y);
    y += 8;
    pdf.setDrawColor(173, 139, 85);
    pdf.setLineWidth(0.8);
    pdf.line(margin, y, margin + 72, y);
    y += 14;
    drawTableHead();
  }

  if (!doc.lines.length) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(91, 99, 110);
    pdf.text("No scope lines yet.", margin, y + 14);
    y += 28;
  }

  for (const line of doc.lines) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    const values = rowValues(line);
    const wrapped = cols.map((col) => {
      const bits = pdf.splitTextToSize(String(values[col.key] || " "), Math.max(12, col.w - 8));
      return bits.length ? bits : [" "];
    });
    const rowH = Math.max(...wrapped.map((bits) => bits.length)) * 11 + 8;
    if (y + rowH > pageH - 46) {
      newPage("Scope of work");
      drawTableHead();
    }
    let x = margin;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(30, 30, 30);
    wrapped.forEach((bits, index) => {
      const col = cols[index];
      const tx = col.align === "right" ? x + col.w - 4 : x + 4;
      pdf.text(bits, tx, y + 12, { align: col.align });
      x += col.w;
    });
    y += rowH;
    pdf.setDrawColor(217, 210, 198);
    pdf.setLineWidth(0.4);
    pdf.line(margin, y, margin + contentW, y);
  }

  const priced = doc.lines
    .map((line) => parsePrice(line.price))
    .filter((n) => n != null);
  y += 14;
  need(28, "Scope of work");
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(27, 42, 65);
  if (priced.length) {
    const sum = priced.reduce((total, n) => total + n, 0);
    pdf.text(
      `Entered prices: ${money(sum)} on ${priced.length} of ${doc.lines.length} lines. Blank prices are still open.`,
      margin,
      y,
    );
  } else {
    pdf.text("No prices entered. The price column is a placeholder until the shop prices the work.", margin, y);
  }
  y += 22;

  function startPhotos() {
    if (y > pageH - 220) newPage("Photos");
    else need(36, "Photos");
    pdf.setFont("times", "italic");
    pdf.setFontSize(16);
    pdf.setTextColor(27, 42, 65);
    pdf.text("Photos", margin, y);
    y += 8;
    pdf.setDrawColor(173, 139, 85);
    pdf.setLineWidth(0.8);
    pdf.line(margin, y, margin + 48, y);
    y += 16;
  }

  startPhotos();
  const planIndex = new Map();
  doc.photos.forEach((photo) => {
    if (photo.target === "plan") planIndex.set(photo.id, planIndex.size + 1);
  });

  if (!doc.photos.length) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(91, 99, 110);
    pdf.text("No photos attached.", margin, y);
    y += 18;
  }

  for (const photo of doc.photos) {
    const boxW = 220;
    const boxH = 150;
    const caption = photo.caption || photo.name || "Photo";
    const whereBits = [];
    if (planIndex.has(photo.id)) whereBits.push(`Plan mark ${planIndex.get(photo.id)}`);
    whereBits.push(photoWhere(photo, doc.lines));
    const where = whereBits.join(" · ");
    const capLines = pdf.splitTextToSize(caption, boxW);
    const whereLines = pdf.splitTextToSize(where, boxW);
    let imgW = boxW;
    let imgH = boxH;
    if (photo.width && photo.height) {
      const scale = Math.min(boxW / photo.width, boxH / photo.height);
      imgW = photo.width * scale;
      imgH = photo.height * scale;
    }
    const blockH = imgH + 14 + capLines.length * 11 + whereLines.length * 11 + 12;
    if (y + blockH > pageH - 46) {
      newPage("Photos");
    }
    const format = String(photo.dataUrl || "").includes("image/png") ? "PNG" : "JPEG";
    try {
      pdf.addImage(photo.dataUrl, format, margin, y, imgW, imgH);
      pdf.setDrawColor(217, 210, 198);
      pdf.rect(margin, y, imgW, imgH);
    } catch {
      pdf.setFont("helvetica", "italic");
      pdf.setFontSize(9);
      pdf.setTextColor(91, 99, 110);
      pdf.text("This photo could not be embedded.", margin, y + 12);
    }
    let textY = y + imgH + 12;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(30, 30, 30);
    pdf.text(capLines, margin, textY);
    textY += capLines.length * 11;
    pdf.setTextColor(91, 99, 110);
    pdf.setFontSize(8);
    pdf.text(whereLines, margin, textY);
    y += blockH;
  }

  need(36, "Photos");
  pdf.setFont("helvetica", "italic");
  pdf.setFontSize(9);
  pdf.setTextColor(58, 64, 73);
  const close = pdf.splitTextToSize(
    "Working estimate from Thomas Street Construction. Scope and price are confirmed before the work starts.",
    contentW,
  );
  pdf.text(close, margin, y);
  y += close.length * 12;

  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i += 1) {
    pdf.setPage(i);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(91, 99, 110);
    pdf.text("Thomas Street Construction  ·  West Michigan  ·  (616) 375-1252", margin, pageH - 26);
    pdf.text("Shop-built millwork.", margin, pageH - 14);
    pdf.text(`${i} / ${pages}`, pageW - margin, pageH - 20, { align: "right" });
  }

  pdf.setProperties({
    title: `${project} — Thomas Street Construction`,
    author: "Thomas Street Construction",
    subject: "Plan and estimate",
  });

  const filename = `Thomas-Street-${slug(doc.projectName)}.pdf`;
  pdf.save(filename);
  return filename;
}
