import { handleQuote, json } from "./quote.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/quote") {
      if (request.method !== "POST") return json(405, { ok: false, error: "Use POST." });
      return handleQuote(request, env);
    }
    if (request.method === "GET" || request.method === "HEAD") {
      return env.ASSETS.fetch(request);
    }
    return json(404, { ok: false, error: "Not found." });
  },
};
