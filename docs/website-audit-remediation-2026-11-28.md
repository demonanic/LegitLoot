# Website Auditor remediation notes — 2026-11-28

## Implemented in this branch
- Homepage Organization JSON-LD identifies LegitLoot and its official URL and logo.

## Verified
- Repository robots.txt currently allows all crawlers (`User-agent: * / Allow: /`) and publishes the sitemap. The prior auditor recommendation to unblock crawlers does not match this repository file, so no robots change was made.

## Cloudflare security headers
The Cloudflare API connection could read the zone but was unable to create the response-header ruleset (API returned method-not-allowed for this auth scheme). Configure the following at Cloudflare manually via Rules > Transform Rules > Modify Response Header:

- `X-Frame-Options: SAMEORIGIN`
- `Strict-Transport-Security: max-age=31536000`
- `Content-Security-Policy: frame-ancestors 'self'; base-uri 'self'; upgrade-insecure-requests`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

Do not add CSP resource restrictions without validating the site first. Do not add HSTS includeSubDomains or preload until all subdomains are confirmed HTTPS.

## Remaining audit items
- The /cdn-cgi/l/email-protection finding is likely an email-protection crawl artifact, not a normal site link. Inspect the report's specific source page before changing contact links.
- Auditor package reports additional standalone-button and latency findings on multiple pages. These need page-by-page review and browser testing before fixes.
- CORS wildcard finding requires inspection of backend CORS policy and API use; don't tighten blindly as it can break the site.
