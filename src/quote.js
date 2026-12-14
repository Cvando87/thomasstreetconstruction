const CHRIS = "chris.vandomelen@ts-contracting.com";
const DEFAULT_FROM = "Thomas Street Construction <quotes@ts-contracting.com>";
const FALLBACK = "Email delivery is being finished—please call (616) 375-1252 or email chris.vandomelen@ts-contracting.com directly.";
const CONFIRM_SUBJECT = "We got your project request — Thomas Street Construction";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PHOTOS = 8;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS_TOTAL_BYTES = 20 * 1024 * 1024;
const IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/heic",
  "image/heif",
]);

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
  const photoFiles =
    quote.photoCount > 0
      ? `${quote.photoCount} image${quote.photoCount === 1 ? "" : "s"} attached to this email`
      : "";
  return [
    ["Name", quote.name],
    ["Email", quote.email],
    ["Phone", quote.phone],
    ["Project type", quote.service],
    ["Location", quote.location],
    ["Timeline", quote.timeline],
    ["Budget", quote.budget],
    ["Photo link", quote.photoLink],
    ["Photos uploaded", photoFiles],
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

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function isImageFile(file) {
  if (!file || typeof file.arrayBuffer !== "function") return false;
  const type = (file.type || "").toLowerCase();
  if (IMAGE_TYPES.has(type)) return true;
  const name = (file.name || "").toLowerCase();
  return /\.(jpe?g|png|gif|webp|heic|heif)$/.test(name);
}

export async function readPhotosFromForm(form) {
  const photos = [];
  for (const [key, value] of form.entries()) {
    if (key !== "photos" || typeof value === "string" || !value.size) continue;
    if (!isImageFile(value)) {
      throw new Error("Photos must be JPG, PNG, GIF, WEBP, or HEIC.");
    }
    if (value.size > MAX_PHOTO_BYTES) {
      throw new Error("Each photo must be 5 MB or smaller.");
    }
    photos.push(value);
  }
  if (photos.length > MAX_PHOTOS) {
    throw new Error(`Please send up to ${MAX_PHOTOS} photos at a time.`);
  }
  const total = photos.reduce((sum, file) => sum + file.size, 0);
  if (total > MAX_PHOTOS_TOTAL_BYTES) {
    throw new Error("Those photos are too large together. Try fewer images or smaller files.");
  }
  return photos;
}

export async function photosToAttachments(photos) {
  const attachments = [];
  for (const file of photos) {
    const content = arrayBufferToBase64(await file.arrayBuffer());
    attachments.push({
      filename: file.name || "photo.jpg",
      content,
    });
  }
  return attachments;
}

async function parseBody(request) {
  const type = (request.headers.get("content-type") || "").toLowerCase();
  if (type.includes("application/json")) {
    const data = await request.json();
    return { data: data && typeof data === "object" ? data : {}, photos: [] };
  }
  if (type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data")) {
    const form = await request.formData();
    const data = {};
    for (const [key, value] of form.entries()) {
      if (typeof value === "string") data[key] = value;
    }
    let photos = [];
    try {
      photos = await readPhotosFromForm(form);
    } catch (error) {
      return { data, photos: [], photoError: error.message };
    }
    return { data, photos };
  }
  const text = await request.text();
  if (!text) return { data: {}, photos: [] };
  try {
    const data = JSON.parse(text);
    return { data: data && typeof data === "object" ? data : {}, photos: [] };
  } catch {
    const data = {};
    new URLSearchParams(text).forEach((value, key) => {
      data[key] = value;
    });
    return { data, photos: [] };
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

  if (parsed.photoError) return json(400, { ok: false, error: parsed.photoError });

  const quote = readFields(parsed.data);
  quote.photoCount = parsed.photos.length;
  if (quote.honeypot) return json(200, { ok: true });

  const errors = validate(quote);
  if (errors.length) return json(400, { ok: false, error: errors.join(" ") });

  if (!env.RESEND_API_KEY) return json(503, { ok: false, error: FALLBACK });

  const toChris = env.QUOTE_TO_EMAIL || CHRIS;
  const from = env.QUOTE_FROM_EMAIL || DEFAULT_FROM;
  const service = quote.service || "Project";
  const summary = plainBlock(quote);
  const summaryHtml = htmlBlock(quote);

  let attachments = [];
  try {
    attachments = await photosToAttachments(parsed.photos);
  } catch {
    return json(400, { ok: false, error: "We could not read one of the photos. Please try again or use a photo link." });
  }

  const chrisPayload = {
    from,
    to: [toChris],
    reply_to: quote.email,
    subject: `New Quote Request: ${service} — ${quote.name}`,
    text: `New quote request for Thomas Street Construction.\n\n${summary}`,
    html: `<h1>New quote request</h1>${summaryHtml}`,
  };
  if (attachments.length) chrisPayload.attachments = attachments;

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
  } catch {
    return json(502, { ok: false, error: FALLBACK });
  }

  return json(200, { ok: true });
}

function confirmationText(quote) {
  return [
    `Hi ${quote.name},`,
    "",
    "This is Chris VanDomelen at Thomas Street Construction. Your project details came through, and I have them.",
    "",
    "Here is what you sent:",
    plainBlock(quote),
    "",
    "I review every request personally and will reach out within 1–2 business days.",
    "If you want to talk sooner, call (616) 375-1252.",
    "",
    "Chris VanDomelen",
    "Thomas Street Construction",
    "Wayland, Michigan",
  ].join("\n");
}

function confirmationHtml(quote) {
  return [
    `<p>Hi ${escapeHtml(quote.name)},</p>`,
    "<p>This is Chris VanDomelen at Thomas Street Construction. Your project details came through, and I have them.</p>",
    "<p>Here is what you sent:</p>",
    htmlBlock(quote),
    "<p>I review every request personally and will reach out within 1–2 business days.</p>",
    "<p>If you want to talk sooner, call <a href=\"tel:+16163751252\">(616) 375-1252</a>.</p>",
    "<p>Chris VanDomelen<br>Thomas Street Construction<br>Wayland, Michigan</p>",
  ].join("");
}
