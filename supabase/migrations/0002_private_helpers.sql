-- Pomocné funkcie presunuté do schémy "private", aby neboli dostupné cez verejné API.
create schema if not exists private;
grant usage on schema private to authenticated;

alter function public.my_worker_id() set schema private;
alter function public.is_admin() set schema private;
alter function public.can_approve() set schema private;
alter function public.link_worker_on_signup() set schema private;
alter function public.guard_timesheet() set schema private;

create or replace function private.guard_timesheet() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if private.is_admin() then return new; end if;
  if tg_op = 'UPDATE' then
    if private.can_approve() and old.worker_id <> private.my_worker_id() then
      if (new.worker_id, new.project_id, new.iso_year, new.iso_week, new.note, new.signature, new.signed_at)
         is distinct from
         (old.worker_id, old.project_id, old.iso_year, old.iso_week, old.note, old.signature, old.signed_at) then
        raise exception 'Vedúci môže iba schváliť výkaz.';
      end if;
      return new;
    end if;
    if old.signed_at is not null then
      raise exception 'Podpísaný výkaz už nie je možné meniť.';
    end if;
  end if;
  if new.approved_at is not null or new.approved_by is not null then
    raise exception 'Výkaz môže schváliť iba vedúci partie.';
  end if;
  return new;
end $$;

revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.my_worker_id(), private.is_admin(), private.can_approve() to authenticated;
