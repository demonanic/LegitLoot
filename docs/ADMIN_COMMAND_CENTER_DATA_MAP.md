# LegitLoot Admin Command Center — Data & Permission Map

Date: 2026-11-27  
Environment reviewed: Supabase project `legitloot-staging`  
Code branch: `feature/admin-cockpit-p1-foundation`  
Status: discovery document; no schema or runtime changes made.

## Purpose

Map proposed admin modules to confirmed data sources before expanding privileged read endpoints. Missing sources must be reported as unavailable, not replaced by fabricated metrics.

## Confirmed source map

| Module | Existing source(s) confirmed | First read-only scope | Gaps / cautions |
|---|---|---|---|
| Overview | `public.profiles`, `private.ledger_accounts`, `private.journal_entries`, `private.journal_transactions`, `private.reward_allocations`, `private.provider_events`, `private.payout_requests`, `private.audit_log` | Registered profiles, user registration trend, independent ledger totals, reward/event counts, requested payout status counts, recent audit events | Need define exact semantics for "active users", net balances and provider earnings before showing derived metrics. |
| Users | `auth.users`, `public.profiles`, `private.admin_users`, `private.account_policy_acceptances`, `private.account_deletion_requests` | Profile, account creation, last sign-in, confirmed email, policy acceptance indicators, deletion state | Admin/owner distinction and PII minimization. Account suspensions/restrictions source not yet confirmed. |
| Wallet & Ledger | `private.ledger_accounts`, `private.journal_entries`, `private.journal_transactions`, `private.earned_loot_lots`, `private.moonetix_reward_events`, `private.game_lootcoin_issuance`, `private.reward_allocations` | Separate USD cash, EL and LC account balances; pending/eligible EL from reward lifecycle; journal source/history; LC issuance source events | Confirm each wallet_kind, currency scale, liability interpretation and reversal semantics. Never edit posted history. |
| Redemptions | `private.payout_requests`, `private.providers` | Read request/status/amount/reason history with payout switch clearly OFF | No payout execution or approval actions until separate owner approval; request workflow may be simulator/incomplete. |
| Support | None confirmed in inspected schema | Show "not instrumented" | Discover any external helpdesk/inbox integration before creating a new source. |
| Security & Risk | `private.provider_events`, `private.moonetix_reward_events`, `private.audit_log`, `private.account_deletion_requests`, auth sessions/logs where appropriate | Read event validation outcomes, duplicates, invalid signatures, account lifecycle alerts and admin events | No unified risk flag/case system confirmed. Do not infer fraud from a single signal or auto-restrict accounts. |
| Website Analytics | Cloudflare Pages Web Analytics project settings are available; `private.game_events` exists for game-specific events | Distinguish edge traffic/performance analytics from product funnel/user analytics | Pages Web Analytics tag/token currently null in deployment metadata. No generic website product-event table confirmed. Need confirm analytics project configuration and data access before exposing KPIs. |
| Provider Operations | `private.providers`, `private.provider_events`, `private.offers`, `private.moonetix_reward_events`, legacy provider event tables | Provider statuses, callback validation/status counts, event discrepancy views | Provider records include disabled/testing/approved/active states; never change activation. Provider-specific semantics must be preserved. |
| Audit & Administration | `private.admin_users`, `private.audit_log` | Role/capability visibility and recent immutable audit history | Owner-only role management actions require separate approval; no access changes in this task. |
| Finance & Reconciliation | Ledger/journal, earned lots, provider events/rewards, payout requests | Read-only separate cash/EL/LC exposures and source discrepancies | Expenses, realized profit, partner receivables, reserves and settlement statements require source discovery; do not infer profit from gross events. |

## Existing admin APIs requiring reconciliation

### `admin-cockpit`
- Active Supabase Edge Function version 2; JWT verification enabled.
- Routes search/detail through `admin_search_users` and `admin_user_detail`.
- Both RPCs are SECURITY DEFINER with empty search_path, check service_role claim and active owner membership; EXECUTE grants are service_role only.
- Transactional audit events are written in these RPCs.
- This is the current branch’s owner-only foundation.

### `admin-dashboard`
- Separate active Edge Function version 15.
- `public.admin_dashboard_payload(p_actor_user_id, p_section)` is SECURITY DEFINER with empty search_path and EXECUTE restricted to postgres/service_role.
- It validates service_role and active admin membership. The overview query currently returns profile count for any active admin role (including any future non-owner admin roles), so do not use it as an owner-only aggregate source without explicit permission analysis.
- The function source has a separate accounts path gated by owner. The function is not yet reconciled with the current branch UI and current audit semantics.
- Preserve as evidence; do not deploy/replace it as part of this task.

## Security review items

- Keep service-role credentials exclusively server-side.
- Do not grant browser roles access to private schemas.
- Do not blanket-add RLS policies to private tables simply to silence advisor findings; inspect grants, exposure, and intended access for each.
- Review the 8 authenticated-callable SECURITY DEFINER functions flagged by current Supabase advisor, including account-deletion, account-export and wallet/catalog RPCs. They may be intentional; verify each body/grant contract.
- Leaked-password protection is currently reported disabled; document separately for owner security settings review.
- New owner data endpoints must independently verify the bearer user and active owner membership, use least privilege, no-store responses, schema-qualified SQL and strict input validation.
- Sensitive reads/actions should be audited server-side atomically when practical.

## Analytics distinction

- Cloudflare Pages Web Analytics measures website traffic/performance and is not equivalent to signed-in product analytics, event funnels, or retention cohorts.
- A product analytics layer requires documented events such as signup started/completed, login, offer viewed/started/completed, reward credited/reversed, game launched/session activity, support created, and redemption requested, subject to privacy/consent review.
- No synthetic counts, inferred activity, or estimates should be displayed as measured metrics.

## Implementation sequence

1. Build UI shell/navigation and truthful unavailable states.
2. Define owner-only overview RPC around confirmed source semantics, with separate currency panels and audited read behavior.
3. Add structured user/profile and ledger detail views using the owner-gated read functions.
4. Add provider and redemption read-only panels after validating each source’s semantic contract.
5. Discover support and analytics sources before implementing those panels.
6. Only after read-only acceptance, design write controls separately with scoped permissions, reason codes, idempotency and atomic audit logging.

## Explicit non-authorizations

This mapping does not authorize migrations, deployment of replacement functions, production changes, role/access changes, provider activation, payouts/withdrawals, or any cash/EL/LC ledger mutation.


## Current command-center implementation checkpoint (2026-11-27)

- UI shell and responsive navigation are implemented on the isolated P1 branch.
- Draft overview RPC migration: `20261127023000_admin_cockpit_overview.sql`.
- Draft Edge Function route: `overview` invokes the RPC with the authenticated actor ID; the SQL independently enforces service-role and active-owner membership.
- RPC outputs aggregate profile/reward/provider/payout/audit/game counts, payout/provider status breakdowns and user-account journal totals by wallet/currency/scale, excluding system accounts and closed accounts.
- Overview requests are audit logged within the read RPC transaction.
- Rollback test: simulated service-role + owner call succeeded; simulated authenticated claim and service-role with invalid actor both rejected. All test-created objects/rows rolled back.
- Frontend renders overview data if the endpoint is deployed; otherwise it shows an explicit unavailable state. It does not display simulated values.
- No migration or function deployed to staging/production.


## Operational read-only section endpoints — draft (2026-11-27)

- Draft SQL RPC `admin_cockpit_section(actor, section)` supports provider registry/events, redemption request history (recipient ciphertext excluded), security signal counts and flagged provider events, pending account-deletion requests, audit history, and game LC issuance/LC journal transaction trace.
- Whitelisted section names are enforced in SQL; service-role claim and active owner membership are independently required.
- Read requests insert an audit record inside the RPC.
- Draft Edge Function route `section` only accepts the five whitelisted section keys and calls the SQL RPC.
- UI containers and table renderers are prepared for these sections. Until the Edge Function/migration deployment, the UI reports unavailable rather than fabricate.
- Rollback test ran the RPC for providers, redemptions, security, audit and LC issuance with simulated owner/service-role; no errors. Transaction rolled back.
- Support tickets and web analytics remain unconnected/unavailable; user account suspend/ban controls are not implemented because no verified source or owner-approved control contract is established.


## Account status detail extension — draft (2026-11-27)

- Draft replacement migration `20261127025000_admin_user_status_detail.sql` extends owner-only user detail with email confirmation, age eligibility boolean only (no DOB), Terms/Privacy acceptance timestamps, latest account-deletion status and active-admin indicator.
- User details UI renders these indicators. It does not expose date of birth or implement suspend/ban controls; no verified account-restriction source is mapped yet.
- Rollback test with an active owner and non-owner target succeeded and returned structured status plus account/ledger detail. Test transaction rolled back.

## Wallet totals separation correction

- Overview wallet totals are grouped by `account_code` as well as wallet/currency/scale so available, pending, held, paid, provisional, deferred and reserved balances are not collapsed together.
- The current 86,000 EL atom balance is specifically in `earned_loot_pending`, not available EL; scale is 1,000. This is a pending reward, not a cash or LC balance.
- Updated overview migration was rollback-tested; test result included the account-code-separated aggregates.


## Wallet display correctness patch — 2026-11-27

- Admin overview, user search, and user detail wallet aggregates include only journal entries attached to transactions with status `posted`. Non-posted entries are excluded consistently.
- Wallet categories are rendered as separate currency buckets with explicit Pending, Held, Provisional/Deferred, Reserved, Paid, or Available/other labels derived from the persisted account code. No currency is combined with another.
- The current staging sample was read-only reconciled: the only posted transaction is a Moonetix pending EL event. It credits 86,000 EL atoms to a test user's `earned_loot_pending` account and debits the platform issuance account by the same amount; the transaction balances to zero. At the configured scale of 1,000 atoms per EL, this is 86 pending EL, not available EL or USD cash. No user cash or LC entries were present in the inspected sample.
- This sample-level reconciliation is not a complete historical accounting attestation; dashboard labels remain bucket-specific and read-only.


## UEP v1.2 continuation checkpoint — staging and mobile access review (2026-11-28)

### Branch and preview
- PR #54 remains OPEN / DRAFT / UNMERGED, targeting `main`; current branch head: `842d8b993f79ab8094253a6350f0b1ce843d07b8`.
- The mobile accessibility code changes are commit `937f953177769560beeb5301ce865164adbbc4cf`. Both Cloudflare Pages projects deployed that code head successfully.
- The following documentation-only checkpoint commit `842d8b9` also deployed successfully on both projects:
  - `legitloot` preview: `https://e8ab52b0.legitloot.pages.dev/admin`
  - `legitloot-preview` preview: `https://a118d7da.legitloot-preview.pages.dev/admin`
- No production deployment or merge was performed.

### Staging authorization evidence
- Supabase project `legitloot-staging` is `ACTIVE_HEALTHY`; deployed `admin-cockpit` Edge Function is version 5 with JWT verification enabled.
- All four cockpit RPCs (`admin_cockpit_overview`, `admin_cockpit_section`, `admin_search_users`, `admin_user_detail`) are SECURITY DEFINER with empty search_path; the observed definitions include service-role claim and active-owner membership checks.
- Each RPC denies EXECUTE to `anon` and `authenticated`, and permits `service_role` only.
- `private` schema USAGE is denied to `anon` and `authenticated`; granted to `service_role`. One active owner membership was observed.
- The deployed Edge Function CORS preflight was checked: the exact approved preview origin receives its matching `Access-Control-Allow-Origin`; an unrelated origin receives no such header. A POST with a deliberately invalid bearer token returned HTTP 401.
- Current observed staging audit counts: overview 22, section view 9, user detail view 4, user search 2. These are audit-row counts, not platform usage KPIs.

### Mobile unauthenticated access fix
- Reproduced that the mobile drawer and sign-out/topbar controls were visible on the login screen, the toggle lacked expanded/control relationships, and Escape did not close it.
- Updated `admin.html`, `admin-cockpit.css` and `admin-cockpit.js` on this branch. The login state now hides the application navigation/topbar, sets the drawer inert, and exposes `aria-expanded` / `aria-controls` on the toggle. Authenticated mobile drawer logic now updates state, closes on Escape/outside click/view change/resize, and restores focus on Escape.
- The latest deployed preview was inspected at 390px width. Login content is visible; the application and navigation are hidden; the sidebar is inert; the page has no horizontal overflow. A keyboard Tab cycle through the visible login controls did not focus anything within the drawer.
- This does **not** verify authenticated drawer behavior. No authenticated owner browser profile was available to this execution, and no owner credentials were requested or used.

### Migration lineage / no-write finding
- The branch migration `20261127030000_private_operational_rls_hardening.sql` is not present in the current staging migration history.
- The ten `service_role_backend_access` policies named by that migration are already present on the corresponding staging tables, with `service_role` as the only role and true USING / WITH CHECK predicates. The private schema itself denies USAGE to browser roles.
- The migration uses plain `CREATE POLICY`; applying it to this current staging state without reconciliation would conflict with already existing policy names. Do not apply it or mark it applied simply to align history. Reconcile the source migration lineage first.
- The broader staging/repository migration version mismatch remains unresolved. No migrations were applied during this checkpoint.

### Remaining P1 acceptance
- Obtain a secure owner-authenticated staging browser session; verify actual overview data, all owner module read paths, user search/detail and audit results.
- Verify authenticated mobile drawer open / Escape / outside close / view selection, and desktop navigation behavior.
- Run genuine non-owner, invalid-session and expired-session API denial tests. The invalid-token 401 check is complete, but non-owner and expired-session HTTP tests are not.
- Reconcile branch migration history against the already deployed staging policies without reapplying existing RLS policies.
- Reconcile the latest evidence into Notion and re-evaluate P1 acceptance. **P1 remains In Progress and is not accepted; P2 remains locked.**

### Guardrails
No production merge/deployment, staging migration application, access or credential changes, provider activation, payout/withdrawal, account deletion, or cash/EL/LC ledger mutation occurred.
