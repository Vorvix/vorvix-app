-- Keď konateľ doplní alebo zmení e-mail montéra a ten už má účet, spárujú sa automaticky.
create or replace function private.link_user_on_worker_email() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email is distinct from coalesce(old.email, '') or tg_op = 'INSERT' then
    new.email := lower(nullif(trim(new.email), ''));
    if new.email is null then
      new.user_id := null;
    else
      new.user_id := (select id from auth.users u where lower(u.email) = new.email limit 1);
    end if;
  end if;
  return new;
end $$;

create trigger link_user_on_worker_email
  before insert or update of email on public.workers
  for each row execute function private.link_user_on_worker_email();

revoke all on function private.link_user_on_worker_email() from public, anon, authenticated;
