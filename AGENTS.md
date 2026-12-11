# Architecture rules

- Meta lead brand = active rule in `meta_form_brand_routes` for (meta_app, form_id), else the Meta App's brand, resolved via `_shared/meta-form-routing.ts` (fail-open to app brand) — lets one page feed multiple brands without ever losing leads.
- Webhook Sheets jobs are enqueued through `_shared/webhook-ingest/sheets-enqueue.ts` with the caller's admin client; duplicate jobs remain untouched so retries are durable without resetting successful exports.
- Recovery manifests use `scripts/lead-sheet-audit.mjs` to compare actual sheet rows one-to-one by Rome minute, brand, source and identity; expired export logs alone never justify appending a row.
- Every Data API call to `find_or_create_deal` must explicitly pass `p_stage_id` (null for the default stage), because the legacy two-argument overload otherwise makes dispatch ambiguous.
- CallAI outcomes use `_shared/callai-outcome.ts` in standard webhook ingestion and Sheets export; sheet outcomes come from each event, never the contact's latest outcome, to preserve call history.
- Historical CallAI sheet recovery uses `scripts/callai-sheet-recovery.ts` to match existing rows one-to-one by event minute, brand, source and phone; it changes only outcome cells and never appends rows.
- `enqueue_webhook_delivery` uses `is_sileads_initial_deal_event` to suppress only explicit initial-deal stage events for the exact SiLeads host; keep lead events, later updates, other destinations and CRM history unchanged.
