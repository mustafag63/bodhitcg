-- A small lock in the footer that leads to the admin login. The owner can switch it off.
alter table public.site_settings add column show_admin_link boolean not null default true;
