-- Usage log for AI requests. Never stores what the user wrote.
create table public.ai_usage (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  task text not null,
  ok boolean,
  input_tokens integer,
  output_tokens integer,
  error text
);

create index ai_usage_task_created_at on public.ai_usage (task, created_at);

-- No policies: only the secret key used by Edge Functions can read or write.
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

create function public.ai_usage_reserve(p_task text, p_daily_limit integer)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id bigint;
begin
  -- Serialises concurrent requests so the limit cannot be exceeded.
  perform pg_advisory_xact_lock(hashtext('ai_usage:' || p_task));
  if (select count(*) from public.ai_usage
      where task = p_task and created_at >= date_trunc('day', now())) >= p_daily_limit then
    return null;
  end if;
  insert into public.ai_usage (task) values (p_task) returning id into v_id;
  return v_id;
end;
$$;

create function public.ai_usage_finish(
  p_id bigint, p_ok boolean, p_input_tokens integer, p_output_tokens integer, p_error text
)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.ai_usage
  set ok = p_ok, input_tokens = p_input_tokens, output_tokens = p_output_tokens, error = p_error
  where id = p_id;
$$;

revoke execute on function public.ai_usage_reserve(text, integer) from public, anon, authenticated;
revoke execute on function public.ai_usage_finish(bigint, boolean, integer, integer, text) from public, anon, authenticated;
grant execute on function public.ai_usage_reserve(text, integer) to service_role;
grant execute on function public.ai_usage_finish(bigint, boolean, integer, integer, text) to service_role;
grant select, insert, update on public.ai_usage to service_role;
