import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/index.js";
import { handleQuote } from "../src/quote.js";

const valid = {
  name: "Ada Homeowner",
  email: "ada@example.com",
  phone: "616-555-0100",
  "project-type": "Decks & entries",
  town: "Wayland",
  timeline: "1 to 3 months",
  budget: "$15k–$25k",
  message: "A deck off the back of the house.",
  "photo-link": "https://example.com/photos",
};

function post(body, headers = { "content-type": "application/json" }) {
  const payload = headers["content-type"].includes("json") ? JSON.stringify(body) : body;
  return new Request("https://ts.test/api/quote", { method: "POST", headers, body: payload });
}

test("missing Resend key returns the call-or-email fallback", async () => {
  const response = await handleQuote(post(valid), {}, async () => {
    throw new Error("should not send");
  });
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.match(body.error, /\(616\) 375-1252/);
  assert.match(body.error, /chris\.vandomelen@ts-contracting\.com/);
});

test("honeypot submissions are accepted and not emailed", async () => {
  let called = false;
  const response = await handleQuote(
    post({ ...valid, "bot-field": "http://spam.test" }),
    { RESEND_API_KEY: "re_test" },
    async () => {
      called = true;
      return new Response("{}", { status: 200 });
    },
  );
  assert.equal(response.status, 200);
  assert.equal(called, false);
});

test("required fields are validated", async () => {
  const response = await handleQuote(
    post({ name: "Ada", email: "not-an-email", message: "" }),
    { RESEND_API_KEY: "re_test" },
    async () => new Response("{}", { status: 200 }),
  );
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.match(body.error, /email/i);
  assert.match(body.error, /details/i);
});

test("a valid request emails Chris and confirms to the homeowner", async () => {
  const sent = [];
  const response = await handleQuote(post(valid), { RESEND_API_KEY: "re_test" }, async (url, init) => {
    sent.push({ url, body: JSON.parse(init.body), auth: init.headers.authorization });
    return new Response("{}", { status: 200 });
  });
  assert.equal(response.status, 200);
  assert.equal(sent.length, 2);
  assert.equal(sent[0].url, "https://api.resend.com/emails");
  assert.equal(sent[0].auth, "Bearer re_test");
  assert.deepEqual(sent[0].body.to, ["chris.vandomelen@ts-contracting.com"]);
  assert.equal(sent[0].body.from, "Thomas Street Construction <quotes@ts-contracting.com>");
  assert.equal(sent[0].body.reply_to, "ada@example.com");
  assert.equal(sent[0].body.subject, "New Quote Request: Decks & entries — Ada Homeowner");
  assert.match(sent[0].body.text, /Wayland/);
  assert.match(sent[0].body.text, /\$15k–\$25k/);
  assert.match(sent[1].body.text, /\$15k–\$25k/);
  assert.match(sent[0].body.html, /A deck off the back of the house/);
  assert.deepEqual(sent[1].body.to, ["ada@example.com"]);
  assert.equal(sent[1].body.reply_to, "chris.vandomelen@ts-contracting.com");
  assert.equal(sent[1].body.subject, "We got your project request — Thomas Street Construction");
  assert.match(sent[1].body.text, /1–2 business days/);
  assert.match(sent[1].body.text, /\(616\) 375-1252/);
  assert.equal(sent[0].body.attachments, undefined);
  assert.equal(sent[1].body.attachments, undefined);
  assert.equal(/licen/i.test(sent[0].body.text + sent[1].body.text), false);
  assert.equal(/google review/i.test(sent[0].body.text + sent[1].body.text), false);
});

test("form-encoded requests are accepted", async () => {
  const body = new URLSearchParams(valid).toString();
  const sent = [];
  const response = await handleQuote(
    post(body, { "content-type": "application/x-www-form-urlencoded" }),
    { RESEND_API_KEY: "re_test", QUOTE_TO_EMAIL: "desk@example.com" },
    async (_url, init) => {
      sent.push(JSON.parse(init.body));
      return new Response("{}", { status: 200 });
    },
  );
  assert.equal(response.status, 200);
  assert.deepEqual(sent[0].to, ["desk@example.com"]);
});

function jpeg(name, bytes) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (data.length >= 2) {
    data[0] = 0xff;
    data[1] = 0xd8;
  }
  if (data.length >= 4) data[data.length - 1] = 0xd9;
  return new File([data], name, { type: "image/jpeg" });
}

function multipart(fields, files) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  for (const file of files) form.append("photos", file, file.name);
  return new Request("https://ts.test/api/quote", { method: "POST", body: form });
}

async function capture(request, env = { RESEND_API_KEY: "re_test" }) {
  const sent = [];
  const response = await handleQuote(request, env, async (_url, init) => {
    sent.push(JSON.parse(init.body));
    return new Response("{}", { status: 200 });
  });
  return { response, sent, body: await response.json() };
}

test("multipart posts attach two JPEGs for Chris and tell the homeowner the count", async () => {
  const porch = new Uint8Array(9000);
  porch[0] = 0xff;
  porch[1] = 0xd8;
  porch[100] = 0xff;
  porch[porch.length - 1] = 0xd9;
  const fields = { ...valid, "photo-link": "drive.google.com/folder" };
  const { response, sent, body } = await capture(multipart(fields, [
    jpeg("deck.jpg", 64),
    jpeg("porch.jpg", porch),
  ]));
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(sent.length, 2);
  assert.equal(sent[0].attachments.length, 2);
  assert.deepEqual(sent[0].attachments.map((file) => file.filename), ["deck.jpg", "porch.jpg"]);
  assert.equal(Object.keys(sent[0].attachments[0]).sort().join(), "content,filename");
  const decoded = Buffer.from(sent[0].attachments[1].content, "base64");
  assert.equal(decoded.length, porch.length);
  assert.equal(decoded[100], 0xff);
  assert.match(sent[0].text, /Photos \(2\): deck\.jpg, porch\.jpg/);
  assert.match(sent[0].html, /Photos \(2\)/);
  assert.match(sent[0].text, /drive\.google\.com\/folder/);
  assert.match(sent[1].text, /We received 2 photos\./);
  assert.match(sent[1].html, /We received 2 photos\./);
  assert.equal(sent[1].attachments, undefined);
  assert.equal(/licen/i.test(sent[0].text + sent[1].text), false);
});

test("HEIC and PDF files are accepted and empty file parts are ignored", async () => {
  const heic = new File([new Uint8Array([1, 2, 3, 4])], "room.HEIC", { type: "" });
  const pdf = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "plan.pdf", { type: "application/pdf" });
  const empty = new File([new Uint8Array()], "empty.jpg", { type: "image/jpeg" });
  const { response, sent } = await capture(multipart(valid, [heic, pdf, empty]));
  assert.equal(response.status, 200);
  assert.deepEqual(sent[0].attachments.map((file) => file.filename), ["room.heic", "plan.pdf"]);
  assert.match(sent[1].text, /We received 2 photos\./);
});

test("a single photo uses the singular confirmation line", async () => {
  const { sent } = await capture(multipart(valid, [jpeg("only.jpg", 32)]));
  assert.match(sent[1].text, /We received 1 photo\./);
  assert.equal(sent[0].attachments.length, 1);
});

test("duplicate photo names are made unique", async () => {
  const { sent } = await capture(multipart(valid, [jpeg("photo.jpg", 16), jpeg("photo.jpg", 16)]));
  assert.deepEqual(sent[0].attachments.map((file) => file.filename), ["photo.jpg", "photo-2.jpg"]);
});

test("more than 10 photos is a friendly 400", async () => {
  const files = Array.from({ length: 11 }, (_, i) => jpeg(`p${i}.jpg`, 8));
  const { response, body, sent } = await capture(multipart(valid, files));
  assert.equal(response.status, 400);
  assert.match(body.error, /10 photos or fewer/);
  assert.equal(sent.length, 0);
});

test("a file over about 8 MB is a friendly 400", async () => {
  const { response, body, sent } = await capture(multipart(valid, [jpeg("big.jpg", 8 * 1024 * 1024 + 1)]));
  assert.equal(response.status, 400);
  assert.match(body.error, /8 MB/);
  assert.equal(sent.length, 0);
});

test("photos over about 20 MB together are a friendly 400", async () => {
  const size = 7 * 1024 * 1024;
  const files = [jpeg("a.jpg", size), jpeg("b.jpg", size), jpeg("c.jpg", size)];
  const { response, body, sent } = await capture(multipart(valid, files));
  assert.equal(response.status, 400);
  assert.match(body.error, /20 MB/);
  assert.equal(sent.length, 0);
});

test("other file types are rejected", async () => {
  const gif = new File([new Uint8Array([1, 2, 3])], "anim.gif", { type: "image/gif" });
  const { response, body } = await capture(multipart(valid, [gif]));
  assert.equal(response.status, 400);
  assert.match(body.error, /JPEG, PNG, WebP, HEIC, or PDF/);
});

test("Resend errors are logged and the visitor gets the fallback", async () => {
  const lines = [];
  const original = console.error;
  console.error = (...args) => lines.push(args.map(String).join(" "));
  try {
    const response = await handleQuote(post(valid), { RESEND_API_KEY: "re_test" }, async () => {
      return new Response("domain is not verified", { status: 403 });
    });
    assert.equal(response.status, 502);
    const body = await response.json();
    assert.match(body.error, /\(616\) 375-1252/);
    assert.match(lines.join("\n"), /domain is not verified/);
  } finally {
    console.error = original;
  }
});

test("GET pages are served from the asset binding", async () => {
  const response = await worker.fetch(new Request("https://ts.test/about/"), {
    ASSETS: {
      async fetch(request) {
        return new Response("page " + new URL(request.url).pathname, { status: 200 });
      },
    },
  });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "page /about/");
});
