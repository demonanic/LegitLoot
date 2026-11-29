const allowedOrigins = new Set([
  "https://legitloot.site",
  "https://www.legitloot.site",
  "https://legitloot.pages.dev",
  "https://legitloot-preview.pages.dev",
]);

export const corsOriginAllowed = (origin: string) => allowedOrigins.has(origin);

export const corsHeadersFor = (origin: string | null) => {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
  };
  if (origin && corsOriginAllowed(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
};
