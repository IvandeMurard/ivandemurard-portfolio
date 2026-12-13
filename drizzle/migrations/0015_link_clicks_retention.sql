-- Link clicks: same retention as the other visitor records. Rows older than 90 days are deleted every night.
-- Until this job, link_clicks had no purge (oldest rows from May 2026). The first run deletes them.
CREATE EXTENSION IF NOT EXISTS pg_cron;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'purge-old-link-clicks') THEN
    PERFORM cron.unschedule('purge-old-link-clicks');
  END IF;
END
$$;
SELECT cron.schedule('purge-old-link-clicks', '20 3 * * *', $$DELETE FROM public.link_clicks WHERE created_at < now() - interval '90 days'$$);
COMMENT ON TABLE public.link_clicks IS 'Site link clicks: label, link, page, referring site, tab session number. Purged after 90 days.';
