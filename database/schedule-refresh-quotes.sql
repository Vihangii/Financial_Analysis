-- Before running this file, add these named secrets in Supabase Dashboard > Integrations > Vault:
--   refresh_quotes_url         = https://<project-ref>.supabase.co/functions/v1/refresh-quotes
--   refresh_quotes_apikey      = the project's publishable key
--   refresh_quotes_cron_secret = the same random value configured as QUOTES_CRON_SECRET
-- Do not put secret values in this SQL file or paste them into SQL.

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

do $schedule$
declare
  request_sql text := $request$
    select net.http_post(
      url := (
        select decrypted_secret
        from vault.decrypted_secrets
        where name = 'refresh_quotes_url'
      ),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'refresh_quotes_apikey'
        ),
        'x-cron-secret', (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'refresh_quotes_cron_secret'
        )
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 20000
    );
  $request$;
begin
  if (
    select count(*)
    from vault.decrypted_secrets
    where name in (
      'refresh_quotes_url',
      'refresh_quotes_apikey',
      'refresh_quotes_cron_secret'
    )
  ) <> 3 then
    raise exception 'Add the three refresh-quotes secrets to Supabase Vault before scheduling.';
  end if;

  perform cron.unschedule(jobid)
  from cron.job
  where jobname in (
    'refresh-sgx-quotes-minutely',
    'refresh-sgx-quotes-close-minute'
  );

  perform cron.schedule(
    'refresh-sgx-quotes-minutely',
    '* 1-8 * * 1-5',
    request_sql
  );
  perform cron.schedule(
    'refresh-sgx-quotes-close-minute',
    '0 9 * * 1-5',
    request_sql
  );
end
$schedule$;

-- Inspect recent scheduler runs. pg_net HTTP responses are asynchronous; a successful
-- cron run means the request was queued. Inspect net._http_response for the HTTP result.
select
  j.jobid,
  j.jobname,
  d.status,
  d.return_message,
  d.start_time,
  d.end_time
from cron.job_run_details d
join cron.job j on j.jobid = d.jobid
where j.jobname in (
  'refresh-sgx-quotes-minutely',
  'refresh-sgx-quotes-close-minute'
)
order by d.start_time desc
limit 25;

select
  id,
  status_code,
  error_msg,
  created
from net._http_response
where created > now() - interval '1 day'
order by created desc
limit 25;
