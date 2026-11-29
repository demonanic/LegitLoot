# LegitLoot unified-stack schema reconciliation baseline

**Status: inventory only — no database changes applied.**  
**Target:** Supabase `scmnxcsggquwtuyyjnnj`  
**Legacy production:** Supabase `gkbqderyjcuxnjbsiffb`  
**Captured:** 2026-11-29

## Observed application tables

### Intended canonical target

The target database contains 40 `private` tables and 2 `public` tables.

Private objects observed:

- `account_age_verifications`, `account_deletion_requests`, `account_policy_acceptances`, `admin_users`, `audit_log`
- `cpagrip_attribution_tokens`, `cpagrip_conversions`, `cpagrip_offer_policies`
- `earned_loot_lot_movements`, `earned_loot_lots`, `earned_loot_reversal_cases`, `earned_loot_reward_audit`
- `game_events`, `game_handoff_tickets`, `game_lootcoin_issuance`, `game_saves`
- `journal_entries`, `journal_transactions`, `ledger_accounts`
- `lootcoin_package_purchases`, `lootcoin_packages`
- `moonetix_reconciliation_gaps`, `moonetix_reward_config_versions`, `moonetix_reward_events`
- `offers`, `offerwall_gg_callback_events`, `offerwall_gg_conversions`
- `payout_requests`, `payout_simulator_events`, `payout_simulator_fund_issues`, `payout_simulator_wallets`, `payout_simulator_withdrawals`
- `platform_settings`, `provider_events`, `providers`, `retention_policy_registry`, `reward_allocations`
- `reward_dispute_events`, `reward_disputes`, `signup_policy_consent`, `tapresearch_rewards`

Public tables: `game_registry`, `profiles`.

### Legacy live database

12 private tables: `audit_log`, `journal_entries`, `journal_transactions`, `ledger_accounts`, `offers`, `offerwall_gg_callback_events`, `offerwall_gg_conversions`, `payout_requests`, `platform_settings`, `provider_events`, `providers`, `reward_allocations`.

Public table: `profiles`.

### Snapshot counts (not an accounting attestation)

- Target Auth users: 6
- Target ledger accounts: 83
- Target journal transactions: 1

These counts must be reconciled and preserved. They do not establish wallet balances, completeness, or migration safety.

## Read-only catalog queries for future reconciliation

### Tables and columns

```sql
select table_schema, table_name, column_name, data_type, is_nullable,
       column_default, ordinal_position
from information_schema.columns
where table_schema in ('public','private')
order by table_schema, table_name, ordinal_position;
```

### Constraints

```sql
select n.nspname as schema_name, c.relname as table_name,
       con.conname, con.contype, pg_get_constraintdef(con.oid) as definition
from pg_constraint con
join pg_class c on c.oid=con.conrelid
join pg_namespace n on n.oid=c.relnamespace
where n.nspname in ('public','private')
order by n.nspname,c.relname,con.conname;
```

### Indexes

```sql
select schemaname, tablename, indexname, indexdef
from pg_indexes where schemaname in ('public','private')
order by schemaname,tablename,indexname;
```

### Functions and security mode

```sql
select n.nspname as schema_name, p.proname,
       pg_get_function_identity_arguments(p.oid) as arguments,
       pg_get_functiondef(p.oid) as definition,
       p.prosecdef as security_definer,
       p.proconfig as configuration
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname in ('public','private')
order by n.nspname,p.proname;
```

### Grants

```sql
select routine_schema, routine_name, grantee, privilege_type
from information_schema.routine_privileges
where routine_schema in ('public','private')
order by routine_schema,routine_name,grantee,privilege_type;
```

### Migration tracking

Inspect the migration table's exact schema first, then read the records. Do not alter, insert, delete, or mark migration versions until each corresponding object and migration is verified.

## Reconciliation rules

1. The intended target already contains application state and materially exceeds the legacy schema. It is not a blank database.
2. The legacy production schema must not be dropped, overwritten, or assumed empty.
3. Never blindly replay migrations or repair migration history by marking files applied.
4. Preserve identity ownership, ledger invariants, idempotency, append-only audit semantics, and separate wallet kinds/currencies.
5. Produce a reviewed object-level diff and migration baseline before any database-changing deployment.
6. Record tests, affected objects, rollback approach, and resulting state before the next cutover step.
