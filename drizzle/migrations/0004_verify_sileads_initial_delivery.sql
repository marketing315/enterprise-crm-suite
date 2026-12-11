DO $test$
DECLARE
  c RECORD;
BEGIN
  FOR c IN
    WITH cases(name, url, event_type, payload, expected) AS (
      VALUES
        ('initial deal suppressed', 'http://sileads.siseco.it/send', 'pipeline.stage_changed', '{"stage":{"from_stage_id":null,"to_stage_id":"new"}}'::jsonb, true),
        ('initial lead preserved', 'http://sileads.siseco.it/send', 'lead_event.created', '{}'::jsonb, false),
        ('later stage update preserved', 'http://sileads.siseco.it/send', 'pipeline.stage_changed', '{"stage":{"from_stage_id":"new","to_stage_id":"callback"}}'::jsonb, false),
        ('other destination preserved', 'https://partner.example/send', 'pipeline.stage_changed', '{"stage":{"from_stage_id":null,"to_stage_id":"new"}}'::jsonb, false),
        ('lookalike host preserved', 'https://sileads.siseco.it.example/send', 'pipeline.stage_changed', '{"stage":{"from_stage_id":null,"to_stage_id":"new"}}'::jsonb, false),
        ('missing stage preserved', 'http://sileads.siseco.it/send', 'pipeline.stage_changed', '{}'::jsonb, false),
        ('missing origin preserved', 'http://sileads.siseco.it/send', 'pipeline.stage_changed', '{"stage":{"to_stage_id":"new"}}'::jsonb, false),
        ('missing destination preserved', 'http://sileads.siseco.it/send', 'pipeline.stage_changed', '{"stage":{"from_stage_id":null}}'::jsonb, false),
        ('https initial deal suppressed', 'https://sileads.siseco.it/send', 'pipeline.stage_changed', '{"stage":{"from_stage_id":null,"to_stage_id":"new"}}'::jsonb, true)
    )
    SELECT name, public.is_sileads_initial_deal_event(url, event_type::public.webhook_event_type, payload) = expected AS passed
    FROM cases
  LOOP
    IF c.passed IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'SiLeads regression failed: %', c.name;
    END IF;
  END LOOP;
  IF NOT EXISTS (
    SELECT 1 FROM public.outbound_webhook_deliveries d
    JOIN public.outbound_webhooks w ON w.id = d.webhook_id
    WHERE d.payload #>> '{contact_snapshot,last_name}' = 'Capelli'
      AND d.created_at >= '2026-12-11T00:00:00Z'
      AND public.is_sileads_initial_deal_event(w.url, d.event_type, d.payload)
  ) THEN
    RAISE EXCEPTION 'Cesare initial deal fixture was not suppressed';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.outbound_webhook_deliveries d
    JOIN public.outbound_webhooks w ON w.id = d.webhook_id
    WHERE d.id IN ('3cf8fa75-6469-48cb-8fa4-4f824187c661', 'c7f00a3b-c503-4092-9265-c30edc1f0310')
      AND public.is_sileads_initial_deal_event(w.url, d.event_type, d.payload)
  ) THEN
    RAISE EXCEPTION 'Ines lead or later stage update was suppressed';
  END IF;
END;
$test$;