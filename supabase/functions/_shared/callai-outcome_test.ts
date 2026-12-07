import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { getCallAiOutcome, getSheetLeadReason, getSheetCallMessage } from "./callai-outcome.ts";

for (const [raw, expected] of [
  ["rejection", "Non interessato"],
  ["confirmed", "Appuntamento fissato"],
  ["to_callback", "Da ricontattare"],
  ["appointment_cancelled", "Appuntamento annullato"],
  ["appointment_modified", "Modifica appuntamento"],
  ["interrupted", "Chiamata interrotta"],
]) {
  Deno.test(`CallAI ${raw} becomes ${expected}`, () => {
    assertEquals(getCallAiOutcome("CallAI - Non interessato", { call_outcome: raw }), expected);
  });
}
Deno.test("configured source provides outcome for legacy payloads", () => {
  assertEquals(getCallAiOutcome("CallAi - Appuntamento Fissato", {}), "Appuntamento fissato");
});
Deno.test("an unrelated source cannot mark a lead as handled by CallAI", () => {
  assertEquals(getCallAiOutcome("Meta", { call_outcome: "rejection" }), null);
  assertEquals(getSheetLeadReason("Meta", {}, "Prova gratuita"), "Prova gratuita");
});
Deno.test("unknown CallAI outcomes do not invent an outcome", () => {
  assertEquals(getCallAiOutcome("CallAI - Altro", { call_outcome: { invalid: true } }), null);
});
Deno.test("sheet outcome belongs to this event, not a later contact update", () => {
  assertEquals(getSheetLeadReason("CallAI - Da ricontattare", { call_outcome: "to_callback" }, "Altro motivo"), "Gestito da AI — Da ricontattare");
});
Deno.test("RAW rows show AI handling and keep the call notes", () => {
  assertEquals(getSheetCallMessage("CallAi - Non interessato", { call_outcome: "rejection" }, "Già in cura"), "Gestito da AI — Non interessato | Già in cura");
  assertEquals(getSheetCallMessage("Sonimed", {}, "Richiesta informazioni"), "Richiesta informazioni");
});