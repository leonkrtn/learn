-- Answers given without a connection (phone and offline app) are uploaded later with the time they were given, so
-- study activity counts them on the right day. Same as record_attempt, plus the time; a time in the future or more
-- than 60 days back is replaced by now().
create or replace function public.record_attempt_at(
  p_subject text, p_type text, p_topic text, p_mode text,
  p_total integer, p_correct integer, p_detail jsonb default null, p_at timestamptz default null
) returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  err real := (p_total - p_correct)::real / greatest(p_total, 1);
  t_at timestamptz := case when p_at is null or p_at > now() or p_at < now() - interval '60 days' then now() else p_at end;
begin
  if uid is null then raise exception 'not signed in'; end if;

  insert into public.attempts (user_id, subject_slug, type_key, topic, mode, parts_total, parts_correct, detail, created_at)
  values (uid, p_subject, p_type, p_topic, p_mode, p_total, p_correct, p_detail, t_at);

  insert into public.type_stats as s (user_id, subject_slug, type_key, topic, answers, correct, ema, updated_at)
  values (uid, p_subject, p_type, p_topic, p_total, p_correct, 0.4 * err, now())
  on conflict (user_id, subject_slug, type_key) do update
    set answers = s.answers + excluded.answers,
        correct = s.correct + excluded.correct,
        ema = 0.6 * s.ema + 0.4 * err,
        updated_at = now();
end $$;

revoke execute on function public.record_attempt_at(text, text, text, text, integer, integer, jsonb, timestamptz) from public, anon;
grant execute on function public.record_attempt_at(text, text, text, text, integer, integer, jsonb, timestamptz) to authenticated;
