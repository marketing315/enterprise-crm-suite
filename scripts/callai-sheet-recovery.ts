import { getCallAiOutcome } from "../supabase/functions/_shared/callai-outcome.ts";

interface CallEvent {
  id: string;
  brand: string;
  source_name: string;
  received_at: string;
  raw_payload: Record<string, unknown>;
  primary_phone?: string | null;
  client_phone?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  payload_first_name?: string | null;
  payload_last_name?: string | null;
  archived?: boolean;
}
interface SheetRange { range: string; values?: string[][] }
interface SheetSnapshot { valueRanges: SheetRange[] }
interface CellChange { range: string; values: string[][] }

function romeMinute(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date(iso));
  const get = (key: string) => parts.find(p => p.type === key)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}`;
}
const digits = (value: string | null | undefined) => String(value ?? "").replace(/\D/g, "").replace(/^39(?=\d{10}$)/, "");
const tabTitle = (range: string) => range.split("!")[0].replace(/^'|'$/g, "").replace(/''/g, "'");
function sheetMinute(stamp: string): string {
  if (stamp.includes("T") && Number.isFinite(Date.parse(stamp))) {
    return new Date(stamp).toISOString().replace("T", " ").slice(0, 16);
  }
  return stamp;
}

// Recovery only: no appends, deletions, timestamps, phone or note edits.
// Match the original event's identity and consume every sheet row once.
export function planCallAiSheetRecovery(events: CallEvent[], sheet: SheetSnapshot) {
  const changes: CellChange[] = [];
  const matched: { eventId: string; tab: string; rowNumber: number; timestampKind: string; changed: boolean }[] = [];
  const unresolved: { eventId: string; tab: string; reason: string }[] = [];
  const consumed = new Set<string>();
  for (const event of events) {
    const outcome = getCallAiOutcome(event.source_name, event.raw_payload);
    const names = [event.first_name, event.payload_first_name];
    if (event.archived || names.some(n => /^(TEST|PROVA)/i.test(n?.trim() || "")) || !outcome) continue;
    const label = `Gestito da AI — ${outcome}`;
    const phones = [digits(event.primary_phone), digits(event.client_phone)].filter(Boolean);
    const rome = romeMinute(event.received_at);
    const utc = new Date(event.received_at).toISOString().replace("T", " ").slice(0, 16);
    for (const tab of ["LEADS", "ALL_RAW", `${event.source_name}_RAW`]) {
      const range = sheet.valueRanges.find(r => tabTitle(r.range) === tab);
      if (!range) { unresolved.push({ eventId: event.id, tab, reason: "tab_missing" }); continue; }
      const leads = tab === "LEADS", sourceColumn = leads ? 7 : 2, phoneColumn = leads ? 4 : 8;
      const candidates = (range.values || []).map((row, index) => ({ row, index }))
        .filter(({ row, index }) => !consumed.has(`${tab}|${index}`)
          && row[1] === event.brand && row[sourceColumn] === event.source_name
          && [rome, utc].includes(sheetMinute(row[0]))
          && (phones.length
            ? phones.includes(digits(row[phoneColumn]))
            : Boolean(event.first_name || event.last_name) && row[leads ? 2 : 6] === (event.first_name || "")
              && row[leads ? 3 : 7] === (event.last_name || "")));
      const preferred = candidates.filter(c => sheetMinute(c.row[0]) === rome);
      const matches = preferred.length ? preferred : candidates;
      if (matches.length !== 1) {
        unresolved.push({ eventId: event.id, tab, reason: matches.length ? "ambiguous_identity" : "row_not_matched" });
        continue;
      }
      const { row, index } = matches[0];
      consumed.add(`${tab}|${index}`);
      const col = leads ? 9 : 11;
      const old = row[col] || "";
      if (old.startsWith("Gestito da AI — ") && old !== label && !old.startsWith(label + " | ")) {
        unresolved.push({ eventId: event.id, tab, reason: "existing_outcome_preserved" });
        continue;
      }
      const value = leads ? label : old.startsWith(label) ? old : [label, old].filter(Boolean).join(" | ");
      if (value !== old) changes.push({ range: `'${tab.replace(/'/g, "''")}'!${leads ? "J" : "L"}${index + 1}`, values: [[value]] });
      matched.push({ eventId: event.id, tab, rowNumber: index + 1, timestampKind: sheetMinute(row[0]) === rome ? "Rome" : "legacy_UTC", changed: value !== old });
    }
  }
  return { changes, matched, unresolved };
}