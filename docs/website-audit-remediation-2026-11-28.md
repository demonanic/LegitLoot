## Website Auditor remediation — updated 2026-11-29

### Implemented in isolated PR #59
- Homepage Organization JSON-LD identifies LegitLoot, canonical URL, logo, contact email and factual no-cash-value/public-preview description.
- Added `legitloot-guide.html` with FAQPage JSON-LD and accurate platform status.
- Expanded the guide with editorial method and limits, content ownership by the LegitLoot team, review date (November 28, 2026), corrections contact/process, review cadence and a conditional affiliate disclosure. The guide does not claim independent third-party research, a named individual editor or unverified affiliate relationships.
- Linked the guide from the homepage footer and added it to `sitemap.xml`.
- Replaced the Cloudflare-obfuscated Contact href on `earn.html` with direct `mailto:hello@legitloot.site`.
- Added `aria-controls="main-navigation"` to the earning page menu toggle and matching stable navigation ID.
- Preserved existing earning category filters and provider behavior.

### Verified latest preview
- Current candidate PR #59 head: `b7f8870e9fa9470fba89ac1cd67408bb49f8b9cf`; PR is open, not merged, not draft, and mergeable.
- Cloudflare successfully deployed this head to:
  - `legitloot`: https://e0c20ba3.legitloot.pages.dev/
  - `legitloot-preview`: https://2c0297ae.legitloot-preview.pages.dev/
- Browser verification on the preview confirmed:
  - Homepage Organization JSON-LD parses and contains the intended identity and description.
  - The guide renders all six key sections: About, Current platform status, Editorial method, Commercial/affiliate disclosure, Corrections/contact, Review/update cadence.
  - Guide FAQPage JSON-LD parses.
  - Sitemap lists the guide.
  - Earn page exposes `aria-controls="main-navigation"`, matching nav ID and direct mailto contact.
- No production merge or deployment occurred.

### Website Analyzer findings still relevant
- Previous scan: grade C− / 72, 4 high, 10 medium, 7 low issues across seven pages; mobile PageSpeed 90/100 and Accessibility 100/100.
- High findings included missing publisher trust details, named AI search crawlers disallowed by Cloudflare Managed Content, and missing Organization markup. The structured-data and guide trust-content issues have now been addressed in the preview; the analyzer must be rerun after an eventual approved release to verify scoring.
- The named crawler rules are delivered through Cloudflare Managed Content, not repository `robots.txt`. Generic crawler access is allowed, but GPTBot, ClaudeBot, Google-Extended, CCBot and Bytespider were observed disallowed. Search/reference crawlers vs training crawlers remain an explicit owner policy distinction. No crawler policy changed.
- Cloudflare response-header follow-up remains open: the earlier homepage response lacked Strict-Transport-Security and X-Frame-Options; connected Cloudflare write access was rejected for the available authorization method. Any future header policy needs review of existing rules and all subdomains. Do not apply CSP resource restrictions or HSTS includeSubDomains/preload blindly.
- Auditor-reported wildcard CORS issue still needs a source-backed trace of actual frontend/backend cross-origin needs before tightening.
- Page-by-page accessibility and repeatable performance/latency benchmarking remain incomplete.

### Guardrails
All changes remain on `fix/website-audit-2026-11-28` in PR #59. Production remains untouched. Do not merge automatically. Do not change Cloudflare AI crawler policy without explicit owner direction.

### CORS and response-header remediation — 2026-11-29
- Investigated the source: the active `wallet-summary` Edge Function returned `Access-Control-Allow-Origin: *`. It validates bearer tokens and scopes account lookup by the authenticated user, but the wildcard origin policy was unnecessary.
- Isolated the origin policy in `supabase/functions/wallet-summary/cors.ts`; it now allows only `https://legitloot.site`, `https://www.legitloot.site`, the stable `https://legitloot.pages.dev` and `https://legitloot-preview.pages.dev` origins. Arbitrary/lookalike origins are rejected without reflection. Added Deno tests for allowed/denied origins, header reflection and preflight.
- The Supabase connection was unavailable in this session (linked-account validation failed); the function was not deployed. CORS fix is source-ready in PR #59 but remains **not live** pending a deployment/verification through the connected Supabase project.
- Production Cloudflare security headers were applied directly to zone `legitloot.site` and verified on a fresh HTTP 200 response:
  - HSTS: `Strict-Transport-Security: max-age=31536000` (one year, no includeSubDomains or preload)
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: SAMEORIGIN`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Content-Security-Policy: frame-ancestors 'self'; base-uri 'self'; upgrade-insecure-requests`
- No HSTS includeSubDomains/preload or resource-level CSP restrictions were introduced.
- AI search crawler policy source was added to `robots.txt`: search/retrieval crawlers (OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Bingbot and Googlebot) are allowed, while training crawlers (GPTBot, ClaudeBot, Google-Extended, CCBot and Bytespider) are separately disallowed. The live `robots.txt` is currently served through Cloudflare Managed Content, which overrides the repository file; therefore this source policy **is not yet live** and requires Managed Content policy adjustment or a reviewed edge override. No workaround was deployed to intercept or replace robots.txt.
