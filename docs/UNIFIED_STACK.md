# LegitLoot Unified Stack

**Architecture authority:** This file records the intended unified stack. It does not authorize production cutover, migration, release, provider activation, or credential changes.

## Canonical component map

| Layer | Canonical resource | Responsibility |
|---|---|---|
| Public frontend | `https://legitloot.site` | Static pages and browser UI |
| Source control | `https://github.com/demonanic/LegitLoot` | Canonical source, PRs, tests, release history |
| Edge/CDN | Cloudflare Pages project `legitloot` | Domain, TLS, preview and production deployments |
| Application backend | Supabase project `scmnxcsggquwtuyyjnnj` | Auth, Postgres, RLS, RPCs, Edge Functions, ledgers |
| Automation/runtime | Existing Contabo Cloud VPS 4 (2026), reported purchased | n8n orchestration and separately reviewed agent runtime |
| Operations control plane | Notion Business Operations Center | Roadmap, approval gates, tasks, evidence, operational notes |

The Supabase project above is the owner-designated authoritative target. It is currently named `legitloot-staging`; the name and current configuration must be reconciled before treating it as the production environment.

## Frontend client configuration

All browser pages must load `supabase-config.js` before any page script that constructs a Supabase client. The file declares `environment: staging` and contains only the designated project's public URL and publishable key. The account and earning client code must fail closed unless the page hostname matches the exact Cloudflare branch-preview format (`8-hex-digits.legitloot.pages.dev`) and the config is the designated staging project. `legitloot.site`, `www.legitloot.site`, the Pages apex alias and other hosts must not initialize against staging. A publishable key is not authorization: database exposure remains controlled by grants, RLS, authenticated RPC logic, and Edge Function authorization.

Never place a Supabase service-role key, secret API key, database password, Moonetix signing salt, provider secret, SMTP secret, or VPS credentials in static files, Git history, Notion, or browser storage.

## Signup and account constraints

The target backend exposes the JWT-protected `signup-with-consent` Edge Function. It currently requires:
- valid email, password, and display name;
- a valid date of birth and minimum age of 18;
- explicit acceptance of the current Terms and Privacy versions;
- server-configured terms/privacy versions, signup enabled flag, and confirmation redirect.

The current account form does not collect all of these inputs and currently calls `auth.signUp()` directly. Therefore signup cannot safely be considered unified until the account form calls this function and records the required inputs. Do not bypass the function or relax age/consent checks to make signup appear to work.

## Wallet contract

The target database exposes `public.get_wallet_summary()`. Read-only SQL verified it is SECURITY DEFINER, configured with an empty search_path, executable by authenticated and service_role, and not executable by anon. Its actual JSONB response uses `gameCredits.available` for LootCoins plus `cash.{availableCents,pendingCents,withdrawalReservedCents,paidCents,heldCents}`. The branch frontend now reads `gameCredits` first and retains `lootCoins` as a compatibility fallback. An authenticated disposable-account end-to-end read is still required before wallet UI acceptance. No balances or ledger entries are changed by this integration branch.

## Provider policy

Moonetix backend components exist on the designated project, but the website's current provider registry does not expose Moonetix. The Moonetix wall-link function currently allowlists preview hosts but not `https://legitloot.site`. Do not activate or expose Moonetix until publisher approval, callback/signature verification, reward and reversal lifecycle tests, CORS, provider reporting, reconciliation, and owner approval are complete. Keep all earning providers gated.

## VPS and automation

Notion records a Contabo Cloud VPS 4 (2026) order as paid and states n8n was listed in the provisioning email. Current Gateway inventory has no registered SSH server, so server reachability, OS, resources, n8n installation, firewall, SSH key, TLS, backup and monitoring state remain unverified. Do not provision a second VPS. Register the existing host through secure Gateway setup after its hostname/IP and SSH account are obtained through the owner-controlled provider console. Keep secrets out of Notion.

The VPS is an automation and persistent runtime layer, not a replacement for Cloudflare Pages or Supabase. n8n handles deterministic orchestration; AI-agent runtimes receive only scoped permissions after review.

## Environments and release gates

- **Local/branch:** code changes, static checks, isolated testing.
- **Cloudflare preview:** branch preview only; never proof that production is cut over.
- **Designated Supabase project:** authoritative development/staging target until its environment classification and production readiness are reconciled.
- **Live production:** `legitloot.site` currently serves the main-branch deployment and still points its account code at the legacy Supabase project until an approved cutover.

Before cutover: reconcile migration lineage, test registration/confirmation/reset/sign-in/sign-out, test wallet response and ownership isolation, verify admin owner/non-owner access, test account deletion/export, check redirect URL and SMTP, confirm Edge Function secrets and CORS, complete provider approvals, and obtain explicit owner release approval.

## Known legacy dependencies

The current production branch hardcodes the former Supabase project in `account-auth.js`. The repository `main` tree currently has 9 SQL migration files (2026-11-08 through 2026-11-24), while the designated Supabase project has 46 applied migration records (2026-11-09 through 2026-11-28) with different version identifiers and additional wallet, earned-loot, Moonetix, consent, account lifecycle, dispute, and admin-cockpit changes. These histories are not a safe direct replay pair. Establish a reviewed schema baseline and reconcile each migration's intent before any deployment or migration-history repair. The target's `private.platform_settings` currently contains only seven unrelated settings, all disabled; no signup, Terms, Privacy, or redirect policy settings were found. Do not point registration to this backend until the current legal policy versions and signup configuration are approved and established. The legacy project must not be paused or deleted until users/data/secrets/functions/domain callbacks have been reconciled and migration/cutover verified.

## Evidence recorded

- Cloudflare Pages project `legitloot` is connected to GitHub `demonanic/LegitLoot`, production branch `main`; `legitloot.site` custom domain is active.
- Designated Supabase project `scmnxcsggquwtuyyjnnj` is ACTIVE_HEALTHY in us-east-1, Postgres 17.
- Target migration history includes wallet, Moonetix, account consent/deletion/export, and admin-cockpit migrations through 2026-11-28.
- Target security advisor (2026-11-29) currently reports 29 RLS-enabled/no-policy informational findings for private schema tables, 12 authenticated SECURITY DEFINER function warnings, and leaked-password protection disabled. Review each function's intended access and grants; do not apply blanket changes.
- Shotlane checked live and branch-preview pages at Galaxy, iPad, and desktop sizes: HTTP 200, no horizontal overflow or broken images. The tagline has been removed from the header markup on the integration branch; latest visual retest is pending. Hero copy overlap on iPad remains identified for design review.
- Gateway inventory has no registered server. The Notion purchase record indicates the existing Contabo VPS should be connected rather than replaced. Gateway inbox access currently requires owner acceptance of updated Gateway Terms before its mailbox can be inspected.
