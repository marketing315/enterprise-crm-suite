# SiLeads initial-delivery correction

- [x] Apply a destination-specific initial-deal filter without changing CRM records or later stage updates.
- [x] Verify nine regression cases and real Cesare/Ines payloads against the deployed filter; all assertions passed without external sends. No new incoming lead was generated for an end-to-end send test.

# CallAI outcome restoration

- [x] Recover remaining historical accepted CallAI outcomes: 642 additional empty contact fields and 859 additional calls across LEADS/ALL_RAW/source RAW tabs (2,577 cells); all 872 accepted calls matched, zero remaining changes or unmatched rows, row counts and unrelated cells preserved; 7 recovery tests passed and historical contact verified in signed-in UI.
- [x] Restore CallAI outcome updates in standard ingestion and event-specific AI outcomes in Google Sheets; deploy and run regression tests (88 Deno tests passed).
- [x] Fill 12 missing December contact outcomes without overwriting existing values; correct 39 sheet cells for 13 December CallAI events, with zero rows appended.
- [x] Verify received outcomes through the CRM and Google Sheet (3 outcome types visible in contact details; sheet reread matched).

# Cloud reactivation after credit replenishment

- [x] Resume Lovable Cloud after the user confirms credits are available.
- [x] Confirm backend health (database and auth responding normally).
- [x] Fix ambiguous find_or_create_deal calls in all sibling ingestion/contact paths (8 contract tests passed), deploy 5 affected functions, and restore 9 affected Meta deal links without deleting data; zero missing deal links remain since 4 December.
- [x] Inspect pending lead receipt/export recovery: dispatcher exported 14/14 recovered leads successfully; no pending/failed/dead-letter Sheets jobs remain.
- [x] Recover missing Meta leads from 4 December through 5 December 17:54 UTC: MyMed 14 recovered, 9 already present; Sonimed/Excell had zero leads in the discovered forms. Read actual LEADS rows and matched all 23 CRM Meta events one-to-one with zero missing; no duplicate backfill inserts. Website requests never received by Cloud during downtime remain outside this verification.

# Requested test-lead deletion and CallAI explanation

- [x] Identify only today's Sonimed TEST Claude contacts, their related records and exact rows in all three sheet tabs (11 website submissions; 8 exported events, 3 suppressed duplicates).
- [x] Permanently remove the confirmed test data, then verify no targeted CRM records or sheet rows remain (7 contacts and deals created today; 11 events; related receipt/export/AI records and notifications; 8 rows per requested tab removed).
- [x] Also remove the explicitly confirmed 5 November test and its shared contact/deal, including any sheet row for that test (1 additional contact/deal/event; 1 additional row each in LEADS and ALL_RAW; 26 sheet rows total; all unrelated captured rows unchanged).
- [x] Explain the inactive CallAI source using retained evidence, without changing its settings (986 rejected requests at latest check, 219 distinct phone numbers, 212 matching MyMed contacts by normalized phone suffix; last configuration update 21 September; cause/author of deactivation not present in retained audit).

# Lead export repair and incident audit

- [x] Repair webhook-ingest durable Google Sheets enqueue and run regression tests (31 Deno tests passed; function deployed).
- [x] Compare real website leads with the sheet; recover missing rows without duplicates, excluding TEST/PROVA (38 real events matched; zero missing; no rows appended; 5 recovery-policy tests passed).
- [x] Audit retained lead receipt/processing records from 20 September 2026 through today and report recovery status and evidence limits (report delivered in Files; unresolved unrelated integration incidents documented, not modified).
- [x] Verify deployed behavior and save the requested source changes; never delete business data (HTTP export check returned already_exported for a real Sonimed lead; a new signed website submission was not made).