-- Counts and records a login attempt in one step, so attempts sent at the same
-- moment cannot slip past the limit. Returns false when the attempt is refused.
create function public.register_login_attempt(
  p_ip_hash text,
  p_per_ip integer,
  p_site_wide integer,
  p_window interval
) returns boolean
language plpgsql set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(hashtext('register_login_attempt'));

  delete from public.login_attempts where created_at < now() - p_window;

  if (select count(*) from public.login_attempts) >= p_site_wide
    or (select count(*) from public.login_attempts where ip_hash = p_ip_hash) >= p_per_ip
  then
    return false;
  end if;

  insert into public.login_attempts (ip_hash) values (p_ip_hash);
  return true;
end;
$$;

revoke all on function public.register_login_attempt(text, integer, integer, interval)
  from public, anon, authenticated;
grant execute on function public.register_login_attempt(text, integer, integer, interval)
  to service_role;
