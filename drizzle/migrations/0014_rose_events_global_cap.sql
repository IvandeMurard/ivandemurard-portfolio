CREATE INDEX IF NOT EXISTS rose_events_created_at_idx ON public.rose_events (created_at);
CREATE OR REPLACE FUNCTION public.limit_rose_events()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$ BEGIN
PERFORM pg_advisory_xact_lock(hashtext(NEW.session_id));
IF (SELECT count(*) FROM public.rose_events WHERE session_id=NEW.session_id AND created_at > now()-interval '1 hour') >= 120 THEN RAISE EXCEPTION 'session event limit' USING ERRCODE='P0001'; END IF;
IF (SELECT count(*) FROM public.rose_events WHERE created_at > now()-interval '1 hour') >= 3000 THEN RAISE EXCEPTION 'global event limit' USING ERRCODE='P0001'; END IF;
IF NEW.kind = 'history_rejected' AND (SELECT count(*) FROM public.rose_events WHERE kind='history_rejected' AND created_at > now()-interval '1 hour') >= 200 THEN RAISE EXCEPTION 'history_rejected limit' USING ERRCODE='P0001'; END IF;
RETURN NEW; END $function$;