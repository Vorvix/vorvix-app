-- Prihlasovanie menom a heslom: účty zakladá konateľ cez Edge funkciu set-login.
alter table public.workers add column if not exists login text unique;
-- automatické párovanie podľa e-mailu už nie je potrebné (párovanie robí funkcia set-login)
drop trigger if exists link_user_on_worker_email on public.workers;
