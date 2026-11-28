# LegitLoot Production Readiness — Release Branch

Status: pre-launch hardening; this checklist is evidence-driven.

## Release scope
- Production remains on main until reviewed and accepted changes are merged.
- No payout execution, cash withdrawal, provider activation, production identity deletion, or live ledger writes during readiness work.
- Public website may be published as informational/game content only while earning, account, and payout services remain gated.

## P0 — Launch blockers
- [ ] Publish owner-approved Terms of Service and Privacy Notice (drafts are not legal approval).
- [ ] Verify production signup/account behavior and correct host allowlist/redirects.
- [ ] Confirm data inventory, processors, retention, and deletion/export scope.
- [ ] Enable breached-password protection in production auth settings.
- [ ] Verify wallet RPC/function auth and exact production ledger accounting semantics.
- [ ] Remove or retire remaining production references/functions for retired Offerwall.GG; verify public DB function privileges and Edge endpoints remain inert.
- [ ] Validate migration history is reproducible from clean state; review dependency/branch stack.
- [ ] Full auth, export, consent, dispute and deletion testing on disposable accounts (destructive deletion only after an approved test protocol).
- [ ] Verify admin access controls, authenticated denial, audit integrity, and mobile UX.
- [ ] Resolve high severity security findings; triage warnings and indexes with evidence.

## P1 — operational readiness
- [ ] Confirm analytics/monitoring/crash reporting and alerting.
- [ ] Verify worker schedules and secret availability; fail-safe behavior on worker errors.
- [ ] Provider contracts/approval, tracking, postbacks, reconciliation, and dispute processes documented before any activation.
- [ ] Test account support, abuse, moderation, rate limiting, fraud response, appeals, and incident process.
- [ ] Accessibility/mobile layout, page consistency, broken links, SEO/robots, and domain redirects.
- [ ] Release rollback plan, change log and smoke test.

## Current evidence (2026-11-28)
- Production migrations: eight migration records, covering the initial platform schema, profile trigger, RLS, wallet RPC, standard LC wallet, legacy Offerwall.GG callback pipeline, secure callback tables, and retired provider execution revocation.
- Production security advisor reports 12 private RLS tables without policies (private-schema isolation needs contextual review, not blanket policies), one authenticated SECURITY DEFINER function warning for get_wallet_summary(), and leaked-password protection disabled. Read-only function-definition and privilege review confirms get_wallet_summary() uses an empty search_path, requires auth.uid(), scopes accounts to that user, and includes posted transactions only. authenticated execute is granted; anon is not. The advisor warning remains under review, not treated as an automatic vulnerability.
- Production performance advisor reported 10 unindexed foreign keys and two unused indexes.
- Validated the proposed ten FK indexes on staging (all ten created/read back); staging unindexed-FK advisor count dropped from 41 to 31. The new indexes are not yet workload-used, as expected immediately after creation. Production remains unchanged.
- Production Edge Functions: retired Offerwall.GG postback handler returns HTTP 410; launcher returns HTTP 410. wallet-summary verifies the bearer token via auth.getUser() despite verify_jwt metadata false; review function auth/config and narrow CORS.
- Terms and Privacy pages on main remain placeholders, expressly not complete legal documents.
- Phase 1 admin cockpit and Phase 2 legal/user protection are open draft PRs and remain staging-focused. Neither has production E2E acceptance.
- Payouts/providers are not confirmed launch-ready. No provider activation or payout activation authorized here.

## Migration reconciliation finding (2026-11-28)
- Production history has 8 records. Staging history has 38 records, including reward-earning, Moonetix, TapResearch, game, payout-simulator, admin-cockpit, account-export/deletion, and Phase 2 changes absent from production history.
- Repository main currently exposes 9 migration files, not a complete representation of staging's applied schema. Staging migration versions use identifiers different from the filenames in main.
- This is a serious migration lineage/reproducibility mismatch. Do not use a blanket migration-history repair, migration replay, or production apply to make the counts look aligned.
- PR #54 (Phase 1) and #56 (Phase 2) are stacked drafts, dependent on one another, and not accepted. They must be tested and then their migration lineage carefully consolidated/reconciled before production.
- PR #57 is mergeable, but its index migration remains unmerged/unapplied to production. Index evidence is staging-only.

## Evidence to add
- Production smoke tests and authenticated account journey.
- Detailed security findings and fixes.
- Legal/operator approval and launch decisions.
- Release PR and rollback confirmation.
