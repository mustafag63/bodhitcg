-- BodhiTcg schema.
-- Visitors (anon) can only read live content. All writes use the secret key on the server.

-- Nothing in public is reachable unless this file grants it.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated, service_role;

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Dropdown lists ---------------------------------------------------------------

create table public.list_options (
  id uuid primary key default gen_random_uuid(),
  list text not null check (list in ('type', 'condition', 'size', 'season', 'badge')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_nl text not null check (btrim(name_nl) <> ''),
  name_en text not null default '',
  color text check (color ~ '^#[0-9a-fA-F]{6}$'),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (list, slug)
);
comment on column public.list_options.slug is 'Stable value used in filter links.';

-- Categories -------------------------------------------------------------------

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_nl text not null check (btrim(name_nl) <> ''),
  name_en text not null default '',
  image_path text,
  rule text check (rule in ('new_in', 'retro', 'sale', 'condition')),
  rule_option_id uuid references public.list_options (id) on delete restrict,
  show_in_menu boolean not null default true,
  show_on_home boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (parent_id <> id),
  check ((rule is not distinct from 'condition') = (rule_option_id is not null))
);
comment on column public.categories.rule is
  'Set for categories that fill themselves. Null means jerseys are added by hand.';
create index categories_parent_idx on public.categories (parent_id);
create index categories_rule_option_idx on public.categories (rule_option_id);

-- Two levels only (country or league, then club), which also rules out loops.
create function public.check_category_depth() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.parent_id is null then
    return new;
  end if;
  if exists (select 1 from public.categories where id = new.parent_id and parent_id is not null) then
    raise exception 'A category can only be placed under a main category' using errcode = 'check_violation';
  end if;
  if exists (select 1 from public.categories where parent_id = new.id) then
    raise exception 'A category with subcategories cannot be placed under another one' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger categories_depth before insert or update of parent_id on public.categories
  for each row execute function public.check_category_depth();
create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

-- Jerseys ----------------------------------------------------------------------

create table public.jerseys (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  club_id uuid not null references public.categories (id) on delete restrict,
  type_id uuid references public.list_options (id) on delete restrict,
  season_id uuid references public.list_options (id) on delete restrict,
  condition_id uuid references public.list_options (id) on delete restrict,
  size_id uuid references public.list_options (id) on delete restrict,
  is_retro boolean not null default false,
  price_eur numeric(8, 2) check (price_eur >= 0),
  sale_price_eur numeric(8, 2) check (sale_price_eur >= 0),
  status text not null default 'available' check (status in ('available', 'reserved', 'sold')),
  featured boolean not null default false,
  player_name text,
  player_number text,
  condition_notes_nl text not null default '',
  condition_notes_en text not null default '',
  description_nl text not null default '',
  description_en text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint sale_price_below_price check (
    sale_price_eur is null or (price_eur is not null and sale_price_eur < price_eur)
  )
);
comment on column public.jerseys.price_eur is 'Null means price on request.';
create index jerseys_live_idx on public.jerseys (created_at desc) where deleted_at is null;
create index jerseys_club_idx on public.jerseys (club_id);
create index jerseys_type_idx on public.jerseys (type_id);
create index jerseys_season_idx on public.jerseys (season_id);
create index jerseys_condition_idx on public.jerseys (condition_id);
create index jerseys_size_idx on public.jerseys (size_id);
create trigger jerseys_updated_at before update on public.jerseys
  for each row execute function public.set_updated_at();

create table public.jersey_categories (
  jersey_id uuid not null references public.jerseys (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  primary key (jersey_id, category_id)
);
create index jersey_categories_category_idx on public.jersey_categories (category_id);

create table public.jersey_badges (
  jersey_id uuid not null references public.jerseys (id) on delete cascade,
  badge_id uuid not null references public.list_options (id) on delete cascade,
  primary key (jersey_id, badge_id)
);
create index jersey_badges_badge_idx on public.jersey_badges (badge_id);

create table public.jersey_images (
  id uuid primary key default gen_random_uuid(),
  jersey_id uuid not null references public.jerseys (id) on delete cascade,
  storage_path text not null,
  preview_path text,
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  position integer not null default 0,
  created_at timestamptz not null default now()
);
comment on column public.jersey_images.position is '0 is the cover.';
comment on column public.jersey_images.preview_path is
  'Small JPEG for link previews, because the preview generator cannot read WebP.';
create index jersey_images_jersey_idx on public.jersey_images (jersey_id, position);

-- Pages and site content -------------------------------------------------------
-- "link" columns share one shape, checked by the server actions:
--   {"type":"none"} | {"type":"competitions"} | {"type":"url","url":"https://..."}
--   {"type":"category"|"page","id":"<uuid>"}  | {"type":"filter","query":"size=l"}

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  system_key text unique check (system_key in ('home', 'jerseys')),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title_nl text not null check (btrim(title_nl) <> ''),
  title_en text not null default '',
  body_nl jsonb,
  body_en jsonb,
  meta_title_nl text not null default '',
  meta_title_en text not null default '',
  meta_description_nl text not null default '',
  meta_description_en text not null default '',
  og_image_path text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  -- The homepage and the jersey list always exist.
  check (system_key is null or (deleted_at is null and active))
);
comment on column public.pages.system_key is
  'Built-in pages: the owner edits their title and SEO, but cannot delete them.';
create trigger pages_updated_at before update on public.pages
  for each row execute function public.set_updated_at();

create table public.hero_slides (
  id uuid primary key default gen_random_uuid(),
  image_path text,
  title_nl text not null default '',
  title_en text not null default '',
  subtitle_nl text not null default '',
  subtitle_en text not null default '',
  button_nl text not null default '',
  button_en text not null default '',
  link jsonb not null default '{"type":"none"}' check (link ? 'type'),
  position integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create trigger hero_slides_updated_at before update on public.hero_slides
  for each row execute function public.set_updated_at();

create table public.home_sections (
  id uuid primary key default gen_random_uuid(),
  type text not null check (
    type in ('hero', 'new_in', 'category_tiles', 'featured', 'about', 'contact', 'text_image')
  ),
  title_nl text not null default '',
  title_en text not null default '',
  body_nl jsonb,
  body_en jsonb,
  image_path text,
  button_nl text not null default '',
  button_en text not null default '',
  link jsonb not null default '{"type":"none"}' check (link ? 'type'),
  position integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create trigger home_sections_updated_at before update on public.home_sections
  for each row execute function public.set_updated_at();

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  label_nl text not null check (btrim(label_nl) <> ''),
  label_en text not null default '',
  link jsonb not null check (link ? 'type'),
  position integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.footer_columns (
  id uuid primary key default gen_random_uuid(),
  title_nl text not null default '',
  title_en text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.footer_links (
  id uuid primary key default gen_random_uuid(),
  column_id uuid not null references public.footer_columns (id) on delete cascade,
  label_nl text not null check (btrim(label_nl) <> ''),
  label_en text not null default '',
  link jsonb not null check (link ? 'type'),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index footer_links_column_idx on public.footer_links (column_id, position);

create table public.site_settings (
  id boolean primary key default true check (id),
  site_name text not null default 'BodhiTcg' check (btrim(site_name) <> ''),
  logo_path text,
  favicon_path text,
  default_og_image_path text,
  accent_color text not null default '#ffd60a' check (accent_color ~ '^#[0-9a-fA-F]{6}$'),
  display_font text not null default 'bebas' check (display_font in ('bebas', 'oswald')),
  announcement_active boolean not null default true,
  announcement_nl text not null default '',
  announcement_en text not null default '',
  whatsapp_number text not null default '' check (whatsapp_number ~ '^[0-9]{0,15}$'),
  instagram_handle text not null default '' check (instagram_handle ~ '^[A-Za-z0-9._]{0,30}$'),
  email text not null default '',
  message_template_nl text not null default '',
  message_template_en text not null default '',
  social_links jsonb not null default '[]' check (jsonb_typeof(social_links) = 'array'),
  footer_contact_nl text not null default '',
  footer_contact_en text not null default '',
  copyright_nl text not null default '',
  copyright_en text not null default '',
  new_in_days integer not null default 14 check (new_in_days between 1 and 365),
  updated_at timestamptz not null default now()
);
comment on column public.site_settings.whatsapp_number is
  'Country code and digits only, such as 31612345678.';
create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

-- Login protection: server only, never readable by visitors --------------------

create table public.login_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index login_attempts_time_idx on public.login_attempts (created_at);
create index login_attempts_ip_idx on public.login_attempts (ip_hash, created_at);

-- Access rules -----------------------------------------------------------------

do $$
declare
  t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
    if t <> 'login_attempts' then
      execute format('grant select on public.%I to anon', t);
    end if;
  end loop;
end;
$$;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.check_category_depth() from public, anon, authenticated;

create policy "live options" on public.list_options for select to anon using (deleted_at is null);
create policy "live categories" on public.categories for select to anon using (deleted_at is null);
create policy "live jerseys" on public.jerseys for select to anon using (deleted_at is null);
-- These follow their jersey: the subquery only sees jerseys the visitor may see.
create policy "images of live jerseys" on public.jersey_images for select to anon
  using (exists (select 1 from public.jerseys j where j.id = jersey_id));
create policy "categories of live jerseys" on public.jersey_categories for select to anon
  using (exists (select 1 from public.jerseys j where j.id = jersey_id));
create policy "badges of live jerseys" on public.jersey_badges for select to anon
  using (exists (select 1 from public.jerseys j where j.id = jersey_id));
create policy "live pages" on public.pages for select to anon using (active and deleted_at is null);
create policy "live slides" on public.hero_slides for select to anon using (active and deleted_at is null);
create policy "live sections" on public.home_sections for select to anon using (active and deleted_at is null);
create policy "live menu items" on public.menu_items for select to anon using (active and deleted_at is null);
create policy "live footer columns" on public.footer_columns for select to anon using (deleted_at is null);
create policy "live footer links" on public.footer_links for select to anon
  using (deleted_at is null and exists (select 1 from public.footer_columns c where c.id = column_id));
create policy "settings" on public.site_settings for select to anon using (true);

-- Images -----------------------------------------------------------------------
-- Public to view by address. No policies on storage.objects, so visitors cannot
-- list, upload, change or delete files. SVG is left out because it can hold scripts.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('jerseys', 'jerseys', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
