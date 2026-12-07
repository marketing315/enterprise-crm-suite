# CallAI outcome restoration

## Rule

Every accepted CallAI call outcome must be visible in the contact and in that call's Google Sheets row. A later call must not rewrite the outcome of an earlier exported event. Non-CallAI leads and inactive source settings remain unchanged.

## Checked paths

| Place | Evidence read or executed | Result |
| --- | --- | --- |
| Standard CallAI receipt | `webhook-ingest/index.ts`; live source configurations have no specialized handler | Fixed: normalize `call_outcome` and persist `contacts.esito_chiamata`, scoped by contact and brand, excluding archived contacts. Database errors fail processing rather than reporting success. |
| Contact creation RPC | Live `find_or_create_contact` definition | Preserves existing fields, but never wrote outcomes. No schema or RPC changes needed. |
| Contact detail on desktop/mobile | `ContactDetailSheet`, `ContactLeadDataSection`, `useContact` | Already reads the stored outcome. Verified three real contacts signed in: Non interessato, Appuntamento fissato, Da ricontattare. |
| Open-detail updates | `useGlobalRealtime`, `useContactsRealtime`, desktop and mobile contact-list callers | Local contact subscription already refreshes the detail; added the same invalidation to global events, reconnect catch-up and fallback so details opened elsewhere also refresh. |
| Lead-incoming screen and contact event history | `Events.tsx`, `LeadEventCard.tsx`, `useLeadEvents` | Already displays each CallAI source name/outcome and retains the raw call result. No change. |
| Automatic Google Sheets exports | `sheets-export/index.ts` | Fixed LEADS Motivo to show AI handling and this event's outcome. RAW message preserves notes and includes the same outcome. |
| Full and single-row LEADS exports | `sheets-leads-export/index.ts`; existing row-builder tests | Fixed to use the same event-specific normalization. |
| Durable export and retries | `_shared/webhook-ingest/sheets-enqueue.ts`, `sheets-export-dispatcher/index.ts` | Already delegates to corrected exporter. Retry and successful-job state left unchanged. |
| Google Sheets settings export command | `GoogleSheetsSettings.tsx` | Calls corrected LEADS exporter. Sales/deal/KPI exports have no call-outcome column and are outside this rule. |
| Keplero and automations | `keplero-webhook`, `keplero-contact-lookup`, `automation-runner` relevant outcome paths | Different contract (`args.esito_chiamata`), already stores its own interaction/custom field and reads contact outcomes. No CallAI routing/settings or appointment automation changes. |
| Transcription analysis | `call-transcribe` outcome storage | Stores transcription analysis separately; not the external CallAI event receipt path. Left unchanged. |

## Recovery and validation

- Filled only empty contact outcomes for accepted CallAI events received from 1 December, using each contact's latest event: 12 contacts (9 Non interessato, 2 Da ricontattare, 1 Appuntamento fissato).
- Enriched 13 December call rows in LEADS, ALL_RAW and their respective CallAI RAW tabs: 39 cells, zero rows appended/deleted. Each row matched by Rome minute, brand, source and actual sheet/contact identity. One call's client_phone differs from its primary CRM phone; the latter matched the existing row. No phone numbers were changed.
- Reread all affected sheet tabs and compared every cell against the expected snapshot: row counts and unrelated cells unchanged.
- Ran 88 Deno regression tests covering outcome normalization, export rows, and existing ingestion helpers.
- Ran the focused Vitest realtime regression: a contact update invalidates an already open detail (1 passed).
- Deployed webhook-ingest, sheets-export and sheets-leads-export.
- Called the deployed exporter with a previously exported real CallAI event: HTTP 200, `already_exported`; no duplicate appended.
- Existing successful export jobs, source activation settings, appointments, deals, notes, and older outcomes were not reset or reprocessed. No synthetic lead was submitted to the live CRM.