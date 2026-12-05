import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const callers = [
  'supabase/functions/meta-leads-webhook/index.ts',
  'supabase/functions/meta-leads-recover/index.ts',
  'supabase/functions/meta-sheet-reconcile/index.ts',
  'supabase/functions/webhook-ingest/index.ts',
  'supabase/functions/keplero-webhook/index.ts',
  'supabase/functions/automation-runner/index.ts',
  'src/hooks/useContactDeal.ts',
  'src/components/contacts/NewContactDialog.tsx',
];

for (const path of callers) {
  test(`${path}: deal creation selects the explicit three-argument overload`, () => {
    const source = readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
    const calls = [...source.matchAll(/\.rpc\(\s*["']find_or_create_deal["']\s*,\s*\{([^}]+)\}/g)];
    assert.ok(calls.length > 0, 'expected at least one deal creation call');
    for (const [, args] of calls) {
      assert.match(args, /p_brand_id\s*:/);
      assert.match(args, /p_contact_id\s*:/);
      assert.match(args, /p_stage_id\s*:/, 'stage argument is required to prevent PGRST203');
    }
  });
}