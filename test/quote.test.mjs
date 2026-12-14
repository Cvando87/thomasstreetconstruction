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
  assert.equal(/licen/i.test(sent[0].body.text + sent[1].body.text), false);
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

test("multipart request with photos attaches images to Chris email only", async () => {
  const form = new FormData();
  for (const [key, value] of Object.entries(valid)) form.append(key, value);
  form.append(
    "photos",
    new File([new Uint8Array([0xff, 0xd8, 0xff, 0x00])], "deck.jpg", { type: "image/jpeg" }),
  );
  const sent = [];
  const response = await handleQuote(
    new Request("https://ts.test/api/quote", { method: "POST", body: form }),
    { RESEND_API_KEY: "re_test" },
    async (_url, init) => {
      sent.push(JSON.parse(init.body));
      return new Response("{}", { status: 200 });
    },
  );
  assert.equal(response.status, 200);
  assert.equal(sent.length, 2);
  assert.equal(sent[0].attachments?.length, 1);
  assert.equal(sent[0].attachments[0].filename, "deck.jpg");
  assert.match(sent[0].text, /1 image attached/);
  assert.equal(sent[1].attachments, undefined);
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
