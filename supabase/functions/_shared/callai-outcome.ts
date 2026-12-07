// Only a configured CallAI source can mark a contact as handled by AI.
// Keep the event's outcome separate from the contact's latest outcome.
const OUTCOMES: Record<string, string> = {
  rejection: "Non interessato",
  confirmed: "Appuntamento fissato",
  to_callback: "Da ricontattare",
  appointment_cancelled: "Appuntamento annullato",
  appointment_modified: "Modifica appuntamento",
  interrupted: "Chiamata interrotta",
};
const SOURCE_OUTCOMES: Record<string, string> = {
  "non interessato": "Non interessato",
  "appuntamento fissato": "Appuntamento fissato",
  "da ricontattare": "Da ricontattare",
  "appuntamento annullato": "Appuntamento annullato",
  "modifica appuntamento": "Modifica appuntamento",
  "chiamata interrotta": "Chiamata interrotta",
};

export function getCallAiOutcome(sourceName: string | null | undefined, payload: Record<string, unknown>): string | null {
  const match = sourceName?.trim().match(/^callai\s*-\s*(.+)$/i);
  if (!match) return null;
  const raw = typeof payload.call_outcome === "string" ? payload.call_outcome.trim().toLowerCase() : "";
  return OUTCOMES[raw] ?? SOURCE_OUTCOMES[match[1].trim().toLowerCase()] ?? null;
}

export function getSheetLeadReason(sourceName: string | null | undefined, payload: Record<string, unknown>, leadReason: string | null | undefined): string {
  const outcome = getCallAiOutcome(sourceName, payload);
  return outcome ? `Gestito da AI — ${outcome}` : leadReason || "";
}

export function getSheetCallMessage(sourceName: string | null | undefined, payload: Record<string, unknown>, message: string): string {
  const outcome = getCallAiOutcome(sourceName, payload);
  return outcome ? [`Gestito da AI — ${outcome}`, message].filter(Boolean).join(" | ") : message;
}