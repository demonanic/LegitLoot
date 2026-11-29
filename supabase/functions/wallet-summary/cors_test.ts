import { corsHeadersFor, corsOriginAllowed } from "./cors.ts";

Deno.test("allows only explicit LegitLoot production and stable Pages origins", () => {
  for (const origin of [
    "https://legitloot.site",
    "https://www.legitloot.site",
    "https://legitloot.pages.dev",
    "https://legitloot-preview.pages.dev",
  ]) {
    if (!corsOriginAllowed(origin)) throw new Error("Expected allowed origin: " + origin);
  }
});

Deno.test("rejects arbitrary and lookalike origins", () => {
  for (const origin of [
    "https://evil.example",
    "https://legitloot.site.evil.example",
    "http://legitloot.site",
    "https://random-legitloot.pages.dev",
    "null",
  ]) {
    if (corsOriginAllowed(origin)) throw new Error("Unexpected allowed origin: " + origin);
  }
});

Deno.test("does not reflect disallowed origins into Access-Control-Allow-Origin", () => {
  const headers = corsHeadersFor("https://evil.example");
  if ("Access-Control-Allow-Origin" in headers) throw new Error("Disallowed origin reflected");
  if (headers["Vary"] !== "Origin") throw new Error("Vary: Origin is missing");
});

Deno.test("returns exact allowed origin and preflight methods", () => {
  const headers = corsHeadersFor("https://legitloot.site");
  if (headers["Access-Control-Allow-Origin"] !== "https://legitloot.site") throw new Error("Origin mismatch");
  if (headers["Access-Control-Allow-Methods"] !== "GET, POST, OPTIONS") throw new Error("Methods mismatch");
  if (headers["Access-Control-Allow-Headers"] !== "authorization, x-client-info, apikey, content-type") throw new Error("Headers mismatch");
});
