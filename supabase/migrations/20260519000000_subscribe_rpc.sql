-- Allow email signup via anon key without exposing service role to the app tier.
-- Called only from server routes; confirmation_token is returned to the API, not the browser.

create extension if not exists citext;
create extension if not exists "uuid-ossp";

-- Token helper: no pgcrypto required (Supabase projects often lack gen_random_bytes).
create or replace function public.random_hex_token()
returns text
language sql
volatile
as $$
  select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
$$;

create or replace function public.request_subscription(p_email text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email citext;
  v_token text;
  v_unsub text;
  v_existing subscribers%rowtype;
begin
  v_email := lower(trim(p_email))::citext;
  if v_email is null or length(v_email::text) < 3 or position('@' in v_email::text) < 2 then
    raise exception 'invalid_email' using errcode = '22023';
  end if;

  select * into v_existing from subscribers where email = v_email;

  if found and v_existing.confirmed_at is not null and v_existing.status = 'active' then
    return jsonb_build_object('status', 'already_subscribed');
  end if;

  v_token := public.random_hex_token();
  v_unsub := public.random_hex_token();

  if found then
    update subscribers
    set status = 'active', confirmation_token = v_token
    where id = v_existing.id;
  else
    -- Set unsubscribe_token explicitly (table default uses gen_random_bytes).
    insert into subscribers (email, status, confirmation_token, unsubscribe_token)
    values (v_email, 'active', v_token, v_unsub);
  end if;

  return jsonb_build_object(
    'status', 'pending_confirmation',
    'confirmation_token', v_token
  );
end;
$$;

create or replace function public.confirm_subscription(p_token text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub subscribers%rowtype;
begin
  if p_token is null or length(trim(p_token)) < 16 then
    return false;
  end if;

  select * into v_sub
  from subscribers
  where confirmation_token = trim(p_token);

  if not found then
    return false;
  end if;

  update subscribers
  set
    confirmed_at = coalesce(v_sub.confirmed_at, now()),
    confirmation_token = null
  where id = v_sub.id;

  return true;
end;
$$;

revoke all on function public.request_subscription(text) from public;
revoke all on function public.confirm_subscription(text) from public;
grant execute on function public.request_subscription(text) to anon, authenticated, service_role;
grant execute on function public.confirm_subscription(text) to anon, authenticated, service_role;
