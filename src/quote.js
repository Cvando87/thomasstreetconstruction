const CHRIS = "chris.vandomelen@ts-contracting.com";
const DEFAULT_FROM = "Thomas Street Construction <quotes@ts-contracting.com>";
const FALLBACK = "Email delivery is being finished—please call (616) 375-1252 or email chris.vandomelen@ts-contracting.com directly.";
const CONFIRM_SUBJECT = "We got your project request — Thomas Street Construction";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_FILES = 10;
const MAX_FILE_BYTES = 8 * 1024 * 1024;
const MAX_TOTAL_BYTES = 20 * 1024 * 1024;
const B64_CHUNK = 8192;

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "application/pdf",
]);

const ALLOWED_EXT = new Set(["jpg", "jpeg", "png", "webp", "heic", "heif", "pdf"]);

export function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function field(data, ...keys) {
  for (const key of keys) {
    const value = data[key];
    if (value != null && String(value).trim()) return String(value).trim();
  }
  return "";
}

export function readFields(data) {
  return {
    honeypot: field(data, "bot-field", "company_website"),
    name: field(data, "name"),
    email: field(data, "email"),
    phone: field(data, "phone"),
    service: field(data, "project-type", "projectType", "service"),
    location: field(data, "town", "city", "location"),
    timeline: field(data, "timeline"),
    budget: field(data, "budget"),
    details: field(data, "message", "details", "project"),
    photoLink: field(data, "photo-link", "photoLink"),
  };
}

export function validate(quote) {
  const errors = [];
  if (!quote.name) errors.push("Name is required.");
  if (!quote.email || !EMAIL_RE.test(quote.email)) errors.push("A valid email is required.");
  if (!quote.details) errors.push("Project details are required.");
  return errors;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function lines(quote) {
  return [
    ["Name", quote.name],
    ["Email", quote.email],
    ["Phone", quote.phone],
    ["Project type", quote.service],
    ["Location", quote.location],
    ["Timeline", quote.timeline],
    ["Budget", quote.budget],
    ["Photo link", quote.photoLink],
    ["Project details", quote.details],
  ].filter(([, value]) => value);
}

function plainBlock(quote) {
  return lines(quote).map(([label, value]) => `${label}: ${value}`).join("\n");
}

function htmlBlock(quote) {
  return lines(quote)
    .map(([label, value]) => `<p><strong>${escapeHtml(label)}</strong><br>${escapeHtml(value).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

function extensionOf(name) {
  const match = /\.([a-z0-9]+)$/i.exec(String(name || "").split(/[/\\]/).pop() || "");
  return match ? match[1].toLowerCase() : "";
}

function extFromType(type) {
  switch ((type || "").toLowerCase().split(";")[0].trim()) {
    case "image/jpeg":
    case "image/jpg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/heic":
      return "heic";
    case "image/heif":
      return "heif";
    case "application/pdf":
      return "pdf";
    default:
      return "";
  }
}

function fileAllowed(file) {
  const type = (file.type || "").toLowerCase().split(";")[0].trim();
  const ext = extensionOf(file.name);
  if (ALLOWED_TYPES.has(type)) return true;
  if ((!type || type === "application/octet-stream") && ALLOWED_EXT.has(ext)) return true;
  return false;
}

function safeFilename(file, index, used) {
  const raw = String(file.name || "").split(/[/\\]/).pop() || "";
  const ext = extensionOf(raw);
  const nameExt = ALLOWED_EXT.has(ext) ? (ext === "jpeg" ? "jpg" : ext) : "";
  const typeExt = extFromType(file.type);
  const useExt = typeExt && nameExt && typeExt !== nameExt ? typeExt : (nameExt || typeExt || "bin");
  let base = raw.replace(/\.[^.]+$/u, "");
  base = base.replace(/[^\p{L}\p{N}._ -]+/gu, "").replace(/\s+/g, " ").replace(/^\.+/g, "").trim().slice(0, 80);
  if (!base) base = `photo-${index + 1}`;
  let name = `${base}.${useExt}`;
  let n = 2;
  while (used.has(name.toLowerCase())) {
    name = `${base}-${n}.${useExt}`;
    n += 1;
  }
  used.add(name.toLowerCase());
  return name;
}

function bytesToBase64(bytes) {
  const parts = [];
  for (let i = 0; i < bytes.length; i += B64_CHUNK) {
    const slice = bytes.subarray(i, i + B64_CHUNK);
    parts.push(String.fromCharCode.apply(null, Array.from(slice)));
  }
  return btoa(parts.join(""));
}

function isUploadedFile(value) {
  return value != null && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.size === "number";
}

async function prepareAttachments(files) {
  const list = [];
  for (const file of files || []) {
    if (isUploadedFile(file) && file.size > 0) list.push(file);
  }
  if (list.length > MAX_FILES) return { error: "Please send 10 photos or fewer." };

  let total = 0;
  for (const file of list) {
    if (!fileAllowed(file)) return { error: "Please send JPEG, PNG, WebP, HEIC, or PDF files." };
    if (file.size > MAX_FILE_BYTES) return { error: "Each file must be about 8 MB or smaller." };
    total += file.size;
    if (total > MAX_TOTAL_BYTES) return { error: "Those files are over 20 MB together. Please remove a few and try again." };
  }

  const used = new Set();
  const attachments = [];
  for (let i = 0; i < list.length; i++) {
    const file = list[i];
    const filename = safeFilename(file, i, used);
    const content = bytesToBase64(new Uint8Array(await file.arrayBuffer()));
    attachments.push({ filename, content });
  }
  return { attachments };
}

function photoSummary(attachments) {
  if (!attachments.length) return { text: "", html: "" };
  const names = attachments.map((file) => file.filename).join(", ");
  const label = `Photos (${attachments.length})`;
  return {
    text: `\n${label}: ${names}`,
    html: `<p><strong>${escapeHtml(label)}</strong><br>${escapeHtml(names)}</p>`,
  };
}

function receivedLine(count) {
  if (!count) return "";
  return count === 1 ? "We received 1 photo." : `We received ${count} photos.`;
}

async function parseBody(request) {
  const type = (request.headers.get("content-type") || "").toLowerCase();
  if (type.includes("application/json")) {
    const data = await request.json();
    return { data: data && typeof data === "object" ? data : {}, files: [] };
  }
  if (type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data")) {
    const form = await request.formData();
    const data = {};
    const files = [];
    for (const [key, value] of form.entries()) {
      if (typeof value === "string") data[key] = value;
      else if (key === "photos") files.push(value);
    }
    return { data, files };
  }
  const text = await request.text();
  if (!text) return { data: {}, files: [] };
  try {
    const data = JSON.parse(text);
    return { data: data && typeof data === "object" ? data : {}, files: [] };
  } catch {
    const data = {};
    new URLSearchParams(text).forEach((value, key) => {
      data[key] = value;
    });
    return { data, files: [] };
  }
}

async function sendEmail(fetchImpl, apiKey, payload) {
  const response = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `Resend returned ${response.status}`);
  }
}

export async function handleQuote(request, env, fetchImpl = fetch) {
  let parsed;
  try {
    parsed = await parseBody(request);
  } catch {
    return json(400, { ok: false, error: "We could not read that form. Please try again." });
  }

  const quote = readFields(parsed.data);
  if (quote.honeypot) return json(200, { ok: true });

  const errors = validate(quote);
  if (errors.length) return json(400, { ok: false, error: errors.join(" ") });

  let prepared;
  try {
    prepared = await prepareAttachments(parsed.files);
  } catch {
    return json(400, { ok: false, error: "We could not read those photos. Please try again." });
  }
  if (prepared.error) return json(400, { ok: false, error: prepared.error });

  const attachments = prepared.attachments;
  quote.photoCount = attachments.length;

  if (!env.RESEND_API_KEY) return json(503, { ok: false, error: FALLBACK });

  const toChris = env.QUOTE_TO_EMAIL || CHRIS;
  const from = env.QUOTE_FROM_EMAIL || DEFAULT_FROM;
  const service = quote.service || "Project";
  const summary = plainBlock(quote);
  const summaryHtml = htmlBlock(quote);
  const photos = photoSummary(attachments);
  const chrisPayload = {
    from,
    to: [toChris],
    reply_to: quote.email,
    subject: `New Quote Request: ${service} — ${quote.name}`,
    text: `New quote request for Thomas Street Construction.\n\n${summary}${photos.text}`,
    html: `<h1>New quote request</h1>${summaryHtml}${photos.html}`,
  };
  if (attachments.length) chrisPayload.attachments = attachments.map(({ filename, content }) => ({ filename, content }));

  try {
    await sendEmail(fetchImpl, env.RESEND_API_KEY, chrisPayload);
    await sendEmail(fetchImpl, env.RESEND_API_KEY, {
      from,
      to: [quote.email],
      reply_to: CHRIS,
      subject: CONFIRM_SUBJECT,
      text: confirmationText(quote),
      html: confirmationHtml(quote),
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error(JSON.stringify({ event: "resend_send_failed", detail }));
    return json(502, { ok: false, error: FALLBACK });
  }

  return json(200, { ok: true });
}

function confirmationText(quote) {
  const parts = [
    `Hi ${quote.name},`,
    "",
    "This is Chris VanDomelen at Thomas Street Construction. Your project details came through, and I have them.",
    "",
  ];
  const received = receivedLine(quote.photoCount);
  if (received) parts.push(received, "");
  parts.push(
    "Here is what you sent:",
    plainBlock(quote),
    "",
    "I review every request personally and will reach out within 1–2 business days.",
    "If you want to talk sooner, call (616) 375-1252.",
    "",
    "Chris VanDomelen",
    "Thomas Street Construction",
    "Wayland, Michigan",
  );
  return parts.join("\n");
}

function confirmationHtml(quote) {
  const received = receivedLine(quote.photoCount);
  return [
    `<p>Hi ${escapeHtml(quote.name)},</p>`,
    "<p>This is Chris VanDomelen at Thomas Street Construction. Your project details came through, and I have them.</p>",
    received ? `<p>${escapeHtml(received)}</p>` : "",
    "<p>Here is what you sent:</p>",
    htmlBlock(quote),
    "<p>I review every request personally and will reach out within 1–2 business days.</p>",
    "<p>If you want to talk sooner, call <a href=\"tel:+16163751252\">(616) 375-1252</a>.</p>",
    "<p>Chris VanDomelen<br>Thomas Street Construction<br>Wayland, Michigan</p>",
  ].filter(Boolean).join("");
}
