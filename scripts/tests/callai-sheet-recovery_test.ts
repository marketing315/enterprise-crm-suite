import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { planCallAiSheetRecovery } from "../callai-sheet-recovery.ts";

const event = {
  id: "call-1", brand: "MyMed", source_name: "CallAi - Non interessato",
  received_at: "2026-04-03T16:10:14Z", raw_payload: { call_outcome: "rejection" },
  primary_phone: "3403928630", client_phone: "+393403928630",
};
function snapshot(stamp = "2026-04-03 18:10", phone = "3403928630") {
  return { valueRanges: [
    { range: "LEADS!A1:X2", values: [[], [stamp, "MyMed", "", "", phone, "", "", event.source_name, "", "Prova gratuita"]] },
    ...["ALL_RAW", `${event.source_name}_RAW`].map(tab => ({ range: `'${tab}'!A1:T2`, values: [[], [stamp, "MyMed", event.source_name, "", "", "", "", "", phone, "", "", "Note originali"]] })),
  ] };
}
Deno.test("updates exactly the outcome cells in all three tabs, preserving RAW notes", () => {
  const plan = planCallAiSheetRecovery([event], snapshot());
  assertEquals(plan.unresolved, []);
  assertEquals(plan.changes, [
    { range: "'LEADS'!J2", values: [["Gestito da AI — Non interessato"]] },
    { range: "'ALL_RAW'!L2", values: [["Gestito da AI — Non interessato | Note originali"]] },
    { range: "'CallAi - Non interessato_RAW'!L2", values: [["Gestito da AI — Non interessato | Note originali"]] },
  ]);
});
Deno.test("supports legacy UTC rows without changing their timestamps", () => {
  const plan = planCallAiSheetRecovery([event], snapshot("2026-04-03 16:10"));
  assertEquals(plan.matched.map(m => m.timestampKind), ["legacy_UTC", "legacy_UTC", "legacy_UTC"]);
});
Deno.test("matches legacy ISO timestamps without changing dates or other cells", () => {
  const plan = planCallAiSheetRecovery([event], snapshot("2026-04-03T16:10:14.000+00:00"));
  assertEquals(plan.unresolved, []);
  assertEquals(plan.changes.length, 3);
});
Deno.test("never writes on an identity mismatch", () => {
  assertEquals(planCallAiSheetRecovery([event], snapshot("2026-04-03 18:10", "1111111111")).changes, []);
});
Deno.test("never consumes one sheet row for two calls", () => {
  const plan = planCallAiSheetRecovery([event, { ...event, id: "call-2" }], snapshot());
  assertEquals(plan.changes.length, 3);
  assertEquals(plan.unresolved.length, 3);
});
Deno.test("already recovered calls are left unchanged", () => {
  const sheet = snapshot();
  sheet.valueRanges[0].values[1][9] = "Gestito da AI — Non interessato";
  sheet.valueRanges[1].values[1][11] = "Gestito da AI — Non interessato | Note originali";
  sheet.valueRanges[2].values[1][11] = "Gestito da AI — Non interessato | Note originali";
  assertEquals(planCallAiSheetRecovery([event], sheet).changes, []);
});
Deno.test("test submissions and unrelated sources are excluded", () => {
  assertEquals(planCallAiSheetRecovery([{ ...event, first_name: "TEST Claude" }], snapshot()).changes, []);
  assertEquals(planCallAiSheetRecovery([{ ...event, source_name: "Meta" }], snapshot()).changes, []);
});