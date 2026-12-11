CREATE OR REPLACE FUNCTION public.is_sileads_initial_deal_event(p_url text, p_event_type public.webhook_event_type, p_payload jsonb)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $function$
  SELECT COALESCE(
    p_url ~* '^https?://sileads\.siseco\.it(:[0-9]+)?(/|\?|$)'
    AND p_event_type = 'pipeline.stage_changed'::public.webhook_event_type
    AND (p_payload -> 'stage') ? 'from_stage_id'
    AND p_payload #>> '{stage,from_stage_id}' IS NULL
    AND p_payload #>> '{stage,to_stage_id}' IS NOT NULL,
    false
  );
$function$;
REVOKE ALL ON FUNCTION public.is_sileads_initial_deal_event(text, public.webhook_event_type, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_sileads_initial_deal_event(text, public.webhook_event_type, jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.enqueue_webhook_delivery(p_brand_id uuid, p_event_type public.webhook_event_type, p_event_id uuid, p_payload jsonb)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_webhook RECORD;
  v_count INTEGER := 0;
BEGIN
  -- Only suppress automatic deal creation for the exact SiLeads host.
  -- Initial lead events and subsequent stage updates remain distinct deliveries.
  FOR v_webhook IN
    SELECT id, brand_id
    FROM outbound_webhooks
    WHERE brand_id = p_brand_id
      AND is_active = true
      AND p_event_type = ANY(event_types)
      AND NOT public.is_sileads_initial_deal_event(url, p_event_type, p_payload)
  LOOP
    INSERT INTO outbound_webhook_deliveries (
      webhook_id, brand_id, event_type, event_id, payload, status, next_attempt_at
    ) VALUES (
      v_webhook.id, p_brand_id, p_event_type, p_event_id, p_payload, 'pending', now()
    )
    ON CONFLICT (webhook_id, event_id) DO NOTHING;
    IF FOUND THEN
      v_count := v_count + 1;
    END IF;
  END LOOP;
  RETURN v_count;
END;
$function$;