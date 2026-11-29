## Website Auditor remediation

### Implemented in this branch
- Add homepage Organization JSON-LD (added in follow-up commit `0ee1993`; the earlier branch head was missing it despite this note).
- Publish `legitloot-guide.html` with factual platform status and FAQ JSON-LD. Follow-up commit `c363ec1` adds a transparent editorial method, correction contact/process description, and conditional affiliate disclosure phrased so it does not claim unverified affiliations or review systems.
- Link the guide from the homepage footer and add it to `sitemap.xml`.
- Replace the Cloudflare-obfuscated Contact href on `earn.html` with a direct `mailto:` link. The previous exact href returned Cloudflare's Email Protection 404 page when fetched directly.
- Add an explicit navigation control association to the earning page menu toggle (`aria-controls="main-navigation"`) and matching stable nav id.
- Preserve the earning page's existing category filter buttons and provider behavior.

### Live verification (2026-11-28)
- Production `robots.txt` is served from Cloudflare Managed Content. It allows generic crawlers, but explicitly disallows training/extended crawlers including GPTBot, ClaudeBot, Google-Extended, CCBot and Bytespider. This is a Cloudflare configuration issue, not a repository `robots.txt` issue. The user must decide which crawler classes are permitted; do not change without policy approval.
- Production homepage returns HTTP 200. Response headers include `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`, but no `Strict-Transport-Security` or `X-Frame-Options` header on the homepage response.
- The exact Cloudflare email-protection href previously on the earning page returns HTTP 404 with a Cloudflare Email Protection interstitial. Replaced the href with direct `mailto:hello@legitloot.site` in this branch.
- Production `legitloot-guide.html` returned the site's 404 page, and production `sitemap.xml` did not yet list the guide. Expected because the branch is not deployed/merged.
- Homepage static mark asset returns HTTP 200.
- Browser accessibility snapshot of the earning page exposes the category filters as named buttons (All, Offerwalls, Surveys, CPA offers, Direct offers). These are intentional category controls, not defects.
- `earn.html` menu toggle now includes `aria-controls`; additional page-by-page accessibility review remains.

### Cloudflare response-header follow-up
The connected Cloudflare API read the zone but its write operation was rejected for the current authorization method. Proposed headers, to be applied only after checking existing rules and all subdomain requirements:
- `X-Frame-Options: SAMEORIGIN`
- `Strict-Transport-Security: max-age=31536000`
- `Content-Security-Policy: frame-ancestors 'self'; base-uri 'self'; upgrade-insecure-requests`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

Do not add CSP resource restrictions without validating the site first. Do not add HSTS `includeSubDomains` or `preload` until every subdomain is confirmed HTTPS.

### Updated review after Website Analyzer scan
- Reconciled the analyzer's missing Organization finding: homepage JSON-LD is now present in `index.html`, with factual brand identity, logo, URL, contact email and non-cash status description.
- The standalone guide now discloses the basis and limits of platform-status statements, distinguishes live vs planned features, states the current absence of active earning-provider offers and cash withdrawals, and explains how to submit corrections. It identifies LegitLoot as the content owner, records the November 28, 2026 review date, explains that content is maintained by the LegitLoot team (not independent third-party research), and describes the stated review cadence. It does not invent a named individual editor or affiliate relationship.
- Sitemap already includes the guide URL. The earning page uses a direct `mailto:` contact link. This branch remains an isolated candidate pending build and live preview verification.

### Still outstanding
- Decide whether AI answer/search crawlers (as distinct from model-training crawlers) should be allowed through Cloudflare Managed Content. Generic `User-agent: *` currently allows search/reference access, while named AI/training bots are disallowed.
- Cloudflare response-header policy still requires an authorized dashboard or API path.
- Auditor's reported wildcard CORS issue requires tracing actual backend/frontend cross-origin needs before tightening; do not blindly change CORS.
- Performance/latency requires repeatable browser measurements and asset/network analysis.
- Accessibility needs page-by-page review; no generic removal of standalone buttons.
- Keep all changes on this branch until reviewed; do not merge to production automatically.