const CHRIS = "chris.vandomelen@ts-contracting.com";
const DEFAULT_FROM = "Thomas Street Construction <quotes@ts-contracting.com>";
const FALLBACK = "Email delivery is being finished—please call (616) 375-1252 or email chris.vandomelen@ts-contracting.com directly.";
const CONFIRM_SUBJECT = "We got your project request — Thomas Street Construction";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

async function parseBody(request) {
  const type = (request.headers.get("content-type") || "").toLowerCase();
  if (type.includes("application/json")) {
    const data = await request.json();
    return data && typeof data === "object" ? data : {};
  }
  if (type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data")) {
    const form = await request.formData();
    const data = {};
    for (const [key, value] of form.entries()) {
      if (typeof value === "string") data[key] = value;
    }
    return data;
  }
  const text = await request.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    const data = {};
    new URLSearchParams(text).forEach((value, key) => {
      data[key] = value;
    });
    return data;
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
  let data;
  try {
    data = await parseBody(request);
  } catch {
    return json(400, { ok: false, error: "We could not read that form. Please try again." });
  }

  const quote = readFields(data);
  if (quote.honeypot) return json(200, { ok: true });

  const errors = validate(quote);
  if (errors.length) return json(400, { ok: false, error: errors.join(" ") });

  if (!env.RESEND_API_KEY) return json(503, { ok: false, error: FALLBACK });

  const toChris = env.QUOTE_TO_EMAIL || CHRIS;
  const from = env.QUOTE_FROM_EMAIL || DEFAULT_FROM;
  const service = quote.service || "Project";
  const summary = plainBlock(quote);
  const summaryHtml = htmlBlock(quote);

  try {
    await sendEmail(fetchImpl, env.RESEND_API_KEY, {
      from,
      to: [toChris],
      reply_to: quote.email,
      subject: `New Quote Request: ${service} — ${quote.name}`,
      text: `New quote request for Thomas Street Construction.\n\n${summary}`,
      html: `<h1>New quote request</h1>${summaryHtml}`,
    });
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
