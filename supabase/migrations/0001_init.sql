-- VORVIX Workforce – základná schéma databázy
-- Spúšťa sa raz v Supabase: SQL Editor → New query → vložiť celý súbor → Run.
--
-- Roly:
--   admin   – konatelia (plný prístup ku všetkému)
--   monter  – vidí a mení iba svoje údaje
-- Príznak can_approve (vedúci partie / Vorarbeiter) dovoľuje schvaľovať výkazy
-- a generovať Stundenzettel. Admin môže mať can_approve zároveň.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tabuľky
-- ---------------------------------------------------------------------------

create table public.projects (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  client      text,
  place       text,
  contact     text,
  manager     text,                       -- Bauleiter klienta
  start_date  date,
  end_date    date,
  sell_rate   numeric(10,2) not null default 0,   -- €/h fakturované klientovi
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.workers (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid unique references auth.users(id) on delete set null,
  full_name   text not null,
  email       text unique,
  phone       text,
  position    text,
  role        text not null default 'monter' check (role in ('admin','monter')),
  can_approve boolean not null default false,
  rate        numeric(10,2) not null default 0,   -- €/h, ktoré montér fakturuje VORVIXu
  start_date  date,
  project_id  uuid references public.projects(id) on delete set null,
  lang        text not null default 'sk' check (lang in ('sk','cs')),
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.certificates (
  id           uuid primary key default gen_random_uuid(),
  worker_id    uuid not null references public.workers(id) on delete cascade,
  name         text not null,
  valid_until  date,
  file_path    text,                      -- súbor v bucket 'documents'
  created_at   timestamptz not null default now()
);

create table public.timesheets (
  id           uuid primary key default gen_random_uuid(),
  worker_id    uuid not null references public.workers(id) on delete cascade,
  project_id   uuid references public.projects(id) on delete set null,
  iso_year     int not null,
  iso_week     int not null check (iso_week between 1 and 53),
  note         text,
  signature    text,                      -- PNG data URL podpisu montéra (malý)
  signed_at    timestamptz,
  approved_by  uuid references public.workers(id) on delete set null,
  approved_at  timestamptz,
  created_at   timestamptz not null default now(),
  unique (worker_id, iso_year, iso_week)
);

create table public.time_entries (
  id            uuid primary key default gen_random_uuid(),
  timesheet_id  uuid not null references public.timesheets(id) on delete cascade,
  work_date     date not null,
  start_time    time,
  end_time      time,
  pause_min     int not null default 0 check (pause_min >= 0),
  unique (timesheet_id, work_date)
);

create table public.deductions (
  id           uuid primary key default gen_random_uuid(),
  worker_id    uuid not null references public.workers(id) on delete cascade,
  ded_date     date not null default current_date,
  type         text not null,
  amount       numeric(10,2) not null check (amount > 0),
  description  text,
  basis        text,                      -- na základe čoho (zmluva, protokol…)
  approved     boolean not null default false,
  created_at   timestamptz not null default now()
);

create table public.invoices (
  id           uuid primary key default gen_random_uuid(),
  worker_id    uuid not null references public.workers(id) on delete cascade,
  period       text not null check (period ~ '^\d{4}-\d{2}$'),   -- 'YYYY-MM'
  file_path    text not null,             -- súbor v bucket 'invoices'
  amount       numeric(10,2),
  status       text not null default 'prijatá' check (status in ('prijatá','skontrolovaná','uhradená')),
  uploaded_at  timestamptz not null default now(),
  unique (worker_id, period)
);

create table public.sheet_signoffs (
  id                 uuid primary key default gen_random_uuid(),
  project_id         uuid not null references public.projects(id) on delete cascade,
  iso_year           int not null,
  iso_week           int not null,
  vorvix_signature   text,
  vorvix_signed_at   timestamptz,
  client_name        text,
  client_signature   text,
  client_signed_at   timestamptz,
  scan_path          text,                -- podpísaný sken v bucket 'scans'
  unique (project_id, iso_year, iso_week)
);

create table public.photos (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references public.projects(id) on delete cascade,
  file_path    text not null,             -- súbor v bucket 'photos'
  kind         text not null default 'Priebeh prác',
  description  text,
  taken_by     uuid references public.workers(id) on delete set null,
  created_at   timestamptz not null default now()
);

create table public.tools (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  inv_no      text,
  serial      text,
  holder_id   uuid references public.workers(id) on delete set null,
  state       text not null default 'v poriadku',
  handed_at   date,
  note        text,
  created_at  timestamptz not null default now()
);

create index on public.timesheets (iso_year, iso_week);
create index on public.time_entries (work_date);
create index on public.deductions (worker_id, ded_date);
create index on public.photos (project_id);

-- ---------------------------------------------------------------------------
-- Pomocné funkcie pre prístupové práva
-- ---------------------------------------------------------------------------

create or replace function public.my_worker_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.workers where user_id = auth.uid() and active
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.workers where user_id = auth.uid() and active and role = 'admin')
$$;

create or replace function public.can_approve() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.workers where user_id = auth.uid() and active and (role = 'admin' or can_approve))
$$;

-- Po prihlásení sa účet automaticky spáruje s montérom podľa e-mailu.
create or replace function public.link_worker_on_signup() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.workers set user_id = new.id
   where lower(email) = lower(new.email) and user_id is null;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.link_worker_on_signup();

-- Montér nesmie meniť podpísaný výkaz ani si sám schváliť.
create or replace function public.guard_timesheet() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if tg_op = 'UPDATE' then
    if public.can_approve() and old.worker_id <> public.my_worker_id() then
      -- vedúci mení iba schválenie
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

create trigger guard_timesheet
  before insert or update on public.timesheets
  for each row execute function public.guard_timesheet();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.projects        enable row level security;
alter table public.workers         enable row level security;
alter table public.certificates    enable row level security;
alter table public.timesheets      enable row level security;
alter table public.time_entries    enable row level security;
alter table public.deductions      enable row level security;
alter table public.invoices        enable row level security;
alter table public.sheet_signoffs  enable row level security;
alter table public.photos          enable row level security;
alter table public.tools           enable row level security;

-- Admin smie všetko vo všetkých tabuľkách
do $$
declare t text;
begin
  foreach t in array array['projects','workers','certificates','timesheets','time_entries',
                           'deductions','invoices','sheet_signoffs','photos','tools'] loop
    execute format('create policy admin_all on public.%I for all to authenticated
                    using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Stavby: každý prihlásený montér vidí zoznam stavieb (bez úprav)
create policy read_projects on public.projects for select to authenticated
  using (public.my_worker_id() is not null);

-- Montéri: každý vidí seba; vedúci vidí mená ostatných kvôli schvaľovaniu
create policy read_self on public.workers for select to authenticated
  using (user_id = auth.uid() or public.can_approve());

-- Certifikáty: vlastné čítať a pridávať
create policy own_certs_read on public.certificates for select to authenticated
  using (worker_id = public.my_worker_id());
create policy own_certs_insert on public.certificates for insert to authenticated
  with check (worker_id = public.my_worker_id());

-- Výkazy: vlastné; vedúci číta a schvaľuje všetky
create policy ts_read on public.timesheets for select to authenticated
  using (worker_id = public.my_worker_id() or public.can_approve());
create policy ts_insert on public.timesheets for insert to authenticated
  with check (worker_id = public.my_worker_id());
create policy ts_update on public.timesheets for update to authenticated
  using (worker_id = public.my_worker_id() or public.can_approve())
  with check (worker_id = public.my_worker_id() or public.can_approve());

-- Dni výkazu: podľa výkazu; meniť len kým nie je podpísaný
create policy te_read on public.time_entries for select to authenticated
  using (exists (select 1 from public.timesheets t where t.id = timesheet_id
                 and (t.worker_id = public.my_worker_id() or public.can_approve())));
create policy te_write on public.time_entries for all to authenticated
  using (exists (select 1 from public.timesheets t where t.id = timesheet_id
                 and t.worker_id = public.my_worker_id() and t.signed_at is null))
  with check (exists (select 1 from public.timesheets t where t.id = timesheet_id
                 and t.worker_id = public.my_worker_id() and t.signed_at is null));

-- Zrážky: montér iba číta svoje
create policy ded_read on public.deductions for select to authenticated
  using (worker_id = public.my_worker_id());

-- Faktúry: montér číta, nahrá a mení svoju, kým nie je skontrolovaná
create policy inv_read on public.invoices for select to authenticated
  using (worker_id = public.my_worker_id());
create policy inv_insert on public.invoices for insert to authenticated
  with check (worker_id = public.my_worker_id() and status = 'prijatá');
create policy inv_update on public.invoices for update to authenticated
  using (worker_id = public.my_worker_id() and status = 'prijatá')
  with check (worker_id = public.my_worker_id() and status = 'prijatá');

-- Podpisy Stundenzettelu: vedúci
create policy so_approver on public.sheet_signoffs for all to authenticated
  using (public.can_approve()) with check (public.can_approve());

-- Fotky: všetci prihlásení vidia, každý pridáva svoje
create policy ph_read on public.photos for select to authenticated
  using (public.my_worker_id() is not null);
create policy ph_insert on public.photos for insert to authenticated
  with check (taken_by = public.my_worker_id());

-- Náradie: montér vidí, čo má pridelené
create policy tools_read on public.tools for select to authenticated
  using (holder_id = public.my_worker_id());

-- ---------------------------------------------------------------------------
-- Úložisko súborov (Supabase Storage) – všetko súkromné
-- Cesta súboru začína ID montéra: '<worker_id>/nazov.pdf'
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public) values
  ('invoices','invoices',false),
  ('documents','documents',false),
  ('photos','photos',false),
  ('scans','scans',false)
on conflict (id) do nothing;

create policy st_admin on storage.objects for all to authenticated
  using (bucket_id in ('invoices','documents','photos','scans') and public.is_admin())
  with check (bucket_id in ('invoices','documents','photos','scans') and public.is_admin());

create policy st_own_read on storage.objects for select to authenticated
  using (bucket_id in ('invoices','documents')
         and (storage.foldername(name))[1] = public.my_worker_id()::text);

create policy st_own_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('invoices','documents','photos')
              and (storage.foldername(name))[1] = public.my_worker_id()::text);

create policy st_photos_read on storage.objects for select to authenticated
  using (bucket_id = 'photos' and public.my_worker_id() is not null);

create policy st_scans_approver on storage.objects for all to authenticated
  using (bucket_id = 'scans' and public.can_approve())
  with check (bucket_id = 'scans' and public.can_approve());
