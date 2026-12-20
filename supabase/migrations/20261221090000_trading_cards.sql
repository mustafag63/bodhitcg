-- BodhiTcg sells trading cards. Replaces the first version of the catalog, which held jerseys.
-- Login, trash, menus, pages, slides and contact details keep their tables.

-- Remove the old catalog and its starter content --------------------------------

drop function public.save_jersey(uuid, jsonb, jsonb, uuid[], uuid[]);
drop function public.purge_trash(integer);
drop function public.unused_files();
drop table public.jersey_images, public.jersey_badges, public.jersey_categories, public.jerseys;

delete from public.footer_links;
delete from public.footer_columns;
delete from public.menu_items;
delete from public.home_sections;
delete from public.hero_slides;
delete from public.pages;
delete from public.categories;
delete from public.list_options;

-- Lists -------------------------------------------------------------------------

alter table public.list_options drop constraint list_options_list_check;
alter table public.list_options
  add constraint list_options_list_check
    check (list in ('type', 'sealed_kind', 'language', 'rarity', 'condition', 'grader', 'badge')),
  add column form text check (form in ('single', 'graded', 'sealed', 'lot')),
  add constraint list_options_form_for_types check ((list = 'type') = (form is not null));
comment on column public.list_options.form is
  'Only for product types: decides which fields the product form shows.';

-- Categories: era or series, with sets below it. Or a rule that fills it. --------

alter table public.categories drop constraint categories_rule_check;
alter table public.categories drop constraint categories_check1;
alter table public.categories
  add constraint categories_rule_check check (rule in ('new_in', 'sale', 'type', 'language')),
  add constraint categories_rule_option_check
    check ((coalesce(rule, '') in ('type', 'language')) = (rule_option_id is not null));
comment on column public.categories.rule is
  'Set for categories that fill themselves. Null means products are added by hand.';

-- Products ----------------------------------------------------------------------

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (btrim(name) <> ''),
  type_id uuid not null references public.list_options (id) on delete restrict,
  set_id uuid references public.categories (id) on delete restrict,
  card_number text,
  language_id uuid references public.list_options (id) on delete restrict,
  rarity_id uuid references public.list_options (id) on delete restrict,
  condition_id uuid references public.list_options (id) on delete restrict,
  sealed_kind_id uuid references public.list_options (id) on delete restrict,
  grader_id uuid references public.list_options (id) on delete restrict,
  grade numeric(3, 1) check (grade between 1 and 10),
  cert_number text,
  is_holo boolean not null default false,
  is_reverse_holo boolean not null default false,
  is_first_edition boolean not null default false,
  is_shadowless boolean not null default false,
  quantity integer not null default 1 check (quantity between 0 and 99999),
  reserved_quantity integer not null default 0,
  status text not null generated always as (
    case when quantity = 0 then 'sold' when reserved_quantity >= quantity then 'reserved' else 'available' end
  ) stored,
  price_eur numeric(8, 2) check (price_eur >= 0),
  sale_price_eur numeric(8, 2) check (sale_price_eur >= 0),
  featured boolean not null default false,
  condition_notes_nl text not null default '',
  condition_notes_en text not null default '',
  description_nl text not null default '',
  description_en text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint sale_price_below_price check (
    sale_price_eur is null or (price_eur is not null and sale_price_eur < price_eur)
  ),
  constraint reserved_within_stock check (reserved_quantity between 0 and quantity)
);
comment on column public.products.price_eur is 'Null means price on request.';
comment on column public.products.quantity is 'Everything the owner still has, including reserved items.';
comment on column public.products.reserved_quantity is 'The part of quantity that is held for a customer.';
comment on column public.products.status is 'Follows from the two quantities, so it can never disagree with them.';
create index products_live_idx on public.products (created_at desc) where deleted_at is null;
create index products_set_idx on public.products (set_id);
create index products_type_idx on public.products (type_id);
create index products_language_idx on public.products (language_id);
create index products_rarity_idx on public.products (rarity_id);
create index products_condition_idx on public.products (condition_id);
create index products_sealed_kind_idx on public.products (sealed_kind_id);
create index products_grader_idx on public.products (grader_id);
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create table public.product_categories (
  product_id uuid not null references public.products (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  primary key (product_id, category_id)
);
create index product_categories_category_idx on public.product_categories (category_id);

create table public.product_badges (
  product_id uuid not null references public.products (id) on delete cascade,
  badge_id uuid not null references public.list_options (id) on delete cascade,
  primary key (product_id, badge_id)
);
create index product_badges_badge_idx on public.product_badges (badge_id);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  storage_path text not null,
  preview_path text,
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  position integer not null default 0,
  created_at timestamptz not null default now()
);
comment on column public.product_images.position is '0 is the cover.';
comment on column public.product_images.preview_path is
  'Small JPEG for link previews, because the preview generator cannot read WebP.';
create index product_images_product_idx on public.product_images (product_id, position);

-- Access: visitors read live products only --------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array['products', 'product_categories', 'product_badges', 'product_images'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
    execute format('grant select on public.%I to anon', t);
  end loop;
end;
$$;

create policy "live products" on public.products for select to anon using (deleted_at is null);
-- These follow their product: the subquery only sees products the visitor may see.
create policy "images of live products" on public.product_images for select to anon
  using (exists (select 1 from public.products p where p.id = product_id));
create policy "categories of live products" on public.product_categories for select to anon
  using (exists (select 1 from public.products p where p.id = product_id));
create policy "badges of live products" on public.product_badges for select to anon
  using (exists (select 1 from public.products p where p.id = product_id));

-- Functions for the admin. Only the server can call them. -----------------------

-- Saves a product with its photos, categories and badges in one step: all of it or none.
-- The slug of an existing product never changes, so links that were shared keep working.
create function public.save_product(
  p_id uuid,
  p_product jsonb,
  p_images jsonb,
  p_category_ids uuid[],
  p_badge_ids uuid[]
) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_row public.products := jsonb_populate_record(null::public.products, p_product);
  v_id uuid;
begin
  if exists (
    select 1
    from (values
      (v_row.type_id, 'type'), (v_row.language_id, 'language'), (v_row.rarity_id, 'rarity'),
      (v_row.condition_id, 'condition'), (v_row.sealed_kind_id, 'sealed_kind'), (v_row.grader_id, 'grader')
    ) as picked (id, list)
    where picked.id is not null and not exists (
      select 1 from public.list_options o
      where o.id = picked.id and o.list = picked.list and o.deleted_at is null
    )
  ) then
    raise exception 'One of the chosen options no longer exists' using errcode = 'foreign_key_violation';
  end if;

  if p_id is null then
    insert into public.products (
      slug, name, type_id, set_id, card_number, language_id, rarity_id, condition_id, sealed_kind_id,
      grader_id, grade, cert_number, is_holo, is_reverse_holo, is_first_edition, is_shadowless,
      quantity, reserved_quantity, price_eur, sale_price_eur, featured,
      condition_notes_nl, condition_notes_en, description_nl, description_en
    ) values (
      v_row.slug, v_row.name, v_row.type_id, v_row.set_id, v_row.card_number, v_row.language_id, v_row.rarity_id,
      v_row.condition_id, v_row.sealed_kind_id, v_row.grader_id, v_row.grade, v_row.cert_number, v_row.is_holo,
      v_row.is_reverse_holo, v_row.is_first_edition, v_row.is_shadowless, v_row.quantity, v_row.reserved_quantity,
      v_row.price_eur, v_row.sale_price_eur, v_row.featured, v_row.condition_notes_nl, v_row.condition_notes_en,
      v_row.description_nl, v_row.description_en
    ) returning id into v_id;
  else
    update public.products set
      name = v_row.name, type_id = v_row.type_id, set_id = v_row.set_id, card_number = v_row.card_number,
      language_id = v_row.language_id, rarity_id = v_row.rarity_id, condition_id = v_row.condition_id,
      sealed_kind_id = v_row.sealed_kind_id, grader_id = v_row.grader_id, grade = v_row.grade,
      cert_number = v_row.cert_number, is_holo = v_row.is_holo, is_reverse_holo = v_row.is_reverse_holo,
      is_first_edition = v_row.is_first_edition, is_shadowless = v_row.is_shadowless,
      quantity = v_row.quantity, reserved_quantity = v_row.reserved_quantity,
      price_eur = v_row.price_eur, sale_price_eur = v_row.sale_price_eur, featured = v_row.featured,
      condition_notes_nl = v_row.condition_notes_nl, condition_notes_en = v_row.condition_notes_en,
      description_nl = v_row.description_nl, description_en = v_row.description_en
    where id = p_id and deleted_at is null
    returning id into v_id;
    if v_id is null then
      raise exception 'This product no longer exists' using errcode = 'no_data_found';
    end if;
  end if;

  delete from public.product_images where product_id = v_id;
  insert into public.product_images (product_id, storage_path, preview_path, width, height, position)
  select v_id, i.value ->> 'storage_path', i.value ->> 'preview_path',
    (i.value ->> 'width')::integer, (i.value ->> 'height')::integer, i.ordinality - 1
  from jsonb_array_elements(p_images) with ordinality as i;

  delete from public.product_categories where product_id = v_id;
  insert into public.product_categories (product_id, category_id)
  select distinct v_id, c from unnest(p_category_ids) as c;

  delete from public.product_badges where product_id = v_id;
  insert into public.product_badges (product_id, badge_id)
  select distinct v_id, b from unnest(p_badge_ids) as b;

  return v_id;
end;
$$;

-- Adds to or takes from the stock in one step, so two quick taps both count.
-- Never below zero, and never more reserved than there is.
create function public.adjust_stock(p_id uuid, p_stock integer, p_reserved integer)
returns table (quantity integer, reserved_quantity integer)
language sql set search_path = '' as $$
  update public.products p set
    quantity = least(99999, greatest(0, p.quantity + p_stock)),
    reserved_quantity = least(
      least(99999, greatest(0, p.quantity + p_stock)),
      greatest(0, p.reserved_quantity + p_reserved)
    )
  where p.id = p_id and p.deleted_at is null
  returning p.quantity, p.reserved_quantity;
$$;

-- Permanently removes what has been in the trash for longer than p_days.
-- Anything still in use by something that stays is kept.
create function public.purge_trash(p_days integer) returns integer
language plpgsql set search_path = '' as $$
declare
  v_before timestamptz := now() - make_interval(days => greatest(p_days, 1));
  v_total integer := 0;
  v_count integer;
  t text;
begin
  foreach t in array array['products', 'hero_slides', 'home_sections', 'menu_items', 'footer_links', 'footer_columns', 'pages'] loop
    execute format('delete from public.%I where deleted_at < $1', t) using v_before;
    get diagnostics v_count = row_count;
    v_total := v_total + v_count;
  end loop;

  delete from public.categories c
  where c.deleted_at < v_before
    and not exists (select 1 from public.products p where p.set_id = c.id);
  get diagnostics v_count = row_count;
  v_total := v_total + v_count;

  delete from public.list_options o
  where o.deleted_at < v_before
    and not exists (
      select 1 from public.products p
      where o.id in (p.type_id, p.language_id, p.rarity_id, p.condition_id, p.sealed_kind_id, p.grader_id)
    )
    and not exists (select 1 from public.categories c where c.rule_option_id = o.id);
  get diagnostics v_count = row_count;
  return v_total + v_count;
end;
$$;

-- Files nothing refers to any more. Recent ones are skipped: they may belong to a form
-- that is still open. Files shared by a duplicated product stay as long as one of them uses them.
create function public.unused_files() returns setof text
language sql stable set search_path = '' as $$
  with used as (
    select storage_path as path from public.product_images
    union select preview_path from public.product_images
    union select image_path from public.categories
    union select image_path from public.hero_slides
    union select image_path from public.home_sections
    union select og_image_path from public.pages
    union select unnest(array[logo_path, favicon_path, default_og_image_path]) from public.site_settings
  ),
  texts as (
    select concat(body_nl::text, body_en::text) as body from public.pages
    union all select concat(body_nl::text, body_en::text) from public.home_sections
  )
  select o.name from storage.objects o
  where o.bucket_id = 'products'
    and o.created_at < now() - interval '1 day'
    and not exists (select 1 from used where used.path = o.name)
    and not exists (select 1 from texts where strpos(texts.body, o.name) > 0)
  limit 1000;
$$;

revoke all on function public.save_product(uuid, jsonb, jsonb, uuid[], uuid[]) from public, anon, authenticated;
revoke all on function public.adjust_stock(uuid, integer, integer) from public, anon, authenticated;
revoke all on function public.purge_trash(integer) from public, anon, authenticated;
revoke all on function public.unused_files() from public, anon, authenticated;
grant execute on function public.save_product(uuid, jsonb, jsonb, uuid[], uuid[]) to service_role;
grant execute on function public.adjust_stock(uuid, integer, integer) to service_role;
grant execute on function public.purge_trash(integer) to service_role;
grant execute on function public.unused_files() to service_role;

-- Image storage. The old bucket is removed through the storage API, not from here. -

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Site settings: contact details stay, texts and look become those of a card shop ---

alter table public.pages drop constraint pages_system_key_check;
alter table public.pages add constraint pages_system_key_check check (system_key in ('home', 'cards'));

alter table public.site_settings drop constraint site_settings_display_font_check;
alter table public.site_settings
  add column disclaimer_nl text not null default '',
  add column disclaimer_en text not null default '',
  alter column display_font set default 'archivo';
update public.site_settings set
  display_font = 'archivo',
  accent_color = '#ffd60a',
  announcement_nl = 'Elke week nieuwe kaarten. Stuur ons een DM op Instagram',
  announcement_en = 'New cards every week. DM us on Instagram',
  message_template_nl = E'Hoi! Is dit nog beschikbaar?\n{product}\n{url}',
  message_template_en = E'Hi! Is this still available?\n{product}\n{url}',
  disclaimer_nl = 'BodhiTcg is een onafhankelijke verkoper en is niet verbonden aan Nintendo of The Pokémon Company.',
  disclaimer_en = 'BodhiTcg is an independent seller and is not affiliated with Nintendo or The Pokémon Company.';
alter table public.site_settings
  add constraint site_settings_display_font_check check (display_font in ('archivo', 'bricolage', 'bebas'));

-- Starter content. All of it can be edited in the admin. ---------------------------

insert into public.list_options (list, slug, name_nl, name_en, form, position) values
  ('type', 'single', 'Losse kaart', 'Single card', 'single', 0),
  ('type', 'graded', 'Gegradeerde kaart', 'Graded card', 'graded', 1),
  ('type', 'sealed', 'Sealed product', 'Sealed product', 'sealed', 2),
  ('type', 'lot', 'Lot of bundel', 'Lot or bundle', 'lot', 3);

insert into public.list_options (list, slug, name_nl, name_en, position) values
  ('sealed_kind', 'booster-pack', 'Booster pack', 'Booster pack', 0),
  ('sealed_kind', 'booster-box', 'Booster box', 'Booster box', 1),
  ('sealed_kind', 'elite-trainer-box', 'Elite Trainer Box', 'Elite Trainer Box', 2),
  ('sealed_kind', 'collection-box', 'Collection box', 'Collection box', 3),
  ('sealed_kind', 'tin', 'Tin', 'Tin', 4),
  ('language', 'en', 'Engels', 'English', 0),
  ('language', 'jp', 'Japans', 'Japanese', 1),
  ('language', 'nl', 'Nederlands', 'Dutch', 2),
  ('language', 'de', 'Duits', 'German', 3),
  ('language', 'fr', 'Frans', 'French', 4),
  ('language', 'other', 'Andere taal', 'Other language', 5),
  ('rarity', 'common', 'Common', 'Common', 0),
  ('rarity', 'uncommon', 'Uncommon', 'Uncommon', 1),
  ('rarity', 'rare', 'Rare', 'Rare', 2),
  ('rarity', 'holo-rare', 'Holo Rare', 'Holo Rare', 3),
  ('rarity', 'double-rare', 'Double Rare', 'Double Rare', 4),
  ('rarity', 'ultra-rare', 'Ultra Rare', 'Ultra Rare', 5),
  ('rarity', 'illustration-rare', 'Illustration Rare', 'Illustration Rare', 6),
  ('rarity', 'special-illustration-rare', 'Special Illustration Rare', 'Special Illustration Rare', 7),
  ('rarity', 'hyper-secret-rare', 'Hyper / Secret Rare', 'Hyper / Secret Rare', 8),
  ('rarity', 'promo', 'Promo', 'Promo', 9),
  ('condition', 'mint', 'Mint', 'Mint', 0),
  ('condition', 'near-mint', 'Near Mint', 'Near Mint', 1),
  ('condition', 'lightly-played', 'Lightly Played', 'Lightly Played', 2),
  ('condition', 'moderately-played', 'Moderately Played', 'Moderately Played', 3),
  ('condition', 'heavily-played', 'Heavily Played', 'Heavily Played', 4),
  ('condition', 'damaged', 'Damaged', 'Damaged', 5),
  ('grader', 'psa', 'PSA', 'PSA', 0),
  ('grader', 'bgs', 'BGS', 'BGS', 1),
  ('grader', 'cgc', 'CGC', 'CGC', 2),
  ('grader', 'other', 'Ander bedrijf', 'Other company', 3);

insert into public.list_options (list, slug, name_nl, name_en, color, position) values
  ('badge', 'showpiece', 'Topstuk', 'Showpiece', '#6d3bff', 0),
  ('badge', 'last-chance', 'Laatste kans', 'Last chance', '#d92d4a', 1);

insert into public.categories (slug, name_nl, name_en, rule, rule_option_id, show_in_menu, show_on_home, position)
select c.slug, c.nl, c.en, c.rule,
  (select id from public.list_options o where o.list = c.rule and o.slug = c.option_slug),
  false, c.on_home, c.position
from (values
  ('singles', 'Losse kaarten', 'Singles', 'type', 'single', true, 0),
  ('graded', 'Gegradeerd', 'Graded', 'type', 'graded', true, 1),
  ('sealed', 'Sealed', 'Sealed', 'type', 'sealed', true, 2),
  ('japanese', 'Japans', 'Japanese', 'language', 'jp', true, 3),
  ('sale', 'Sale', 'Sale', 'sale', null, false, 4),
  ('new-in', 'Nieuw binnen', 'New in', 'new_in', null, false, 5)
) as c (slug, nl, en, rule, option_slug, on_home, position);

insert into public.categories (slug, name_nl, name_en, position) values
  ('mega-evolution', 'Mega Evolution', 'Mega Evolution', 6),
  ('scarlet-violet', 'Scarlet & Violet', 'Scarlet & Violet', 7),
  ('sword-shield', 'Sword & Shield', 'Sword & Shield', 8),
  ('sun-moon', 'Sun & Moon', 'Sun & Moon', 9),
  ('xy', 'XY', 'XY', 10),
  ('vintage', 'Vintage (WotC)', 'Vintage (WotC)', 11);

insert into public.pages (system_key, slug, title_nl, title_en, meta_description_nl, meta_description_en) values
  ('home', 'home', 'Home', 'Home',
    'Losse kaarten, gegradeerde kaarten en sealed producten voor Pokémon-verzamelaars. Nieuw en tweedehands.',
    'Single cards, graded cards and sealed products for Pokémon collectors. New and second-hand.'),
  ('cards', 'cards', 'Alle kaarten', 'All cards',
    'Bekijk alle kaarten en sealed producten op set, zeldzaamheid, taal, staat en gradering.',
    'Browse all cards and sealed products by set, rarity, language, condition and grade.');

insert into public.menu_items (label_nl, label_en, link, position)
select m.nl, m.en,
  case m.kind
    when 'page' then jsonb_build_object('type', 'page', 'id', (select id from public.pages where system_key = m.target))
    when 'category' then jsonb_build_object('type', 'category', 'id', (select id from public.categories where slug = m.target))
    else jsonb_build_object('type', m.kind)
  end,
  m.position
from (values
  ('Home', 'Home', 'page', 'home', 0),
  ('Alle kaarten', 'All cards', 'page', 'cards', 1),
  ('Sets', 'Sets', 'sets', null, 2),
  ('Nieuw binnen', 'New in', 'category', 'new-in', 3),
  ('Losse kaarten', 'Singles', 'category', 'singles', 4),
  ('Gegradeerd', 'Graded', 'category', 'graded', 5),
  ('Sealed', 'Sealed', 'category', 'sealed', 6),
  ('Sale', 'Sale', 'category', 'sale', 7)
) as m (nl, en, kind, target, position);

insert into public.home_sections (type, title_nl, title_en, body_nl, body_en, button_nl, button_en, link, position) values
  ('hero', '', '', null, null, '', '', '{"type":"none"}', 0),
  ('new_in', 'Nieuw binnen', 'New in', null, null, 'Alles bekijken', 'View all',
    jsonb_build_object('type', 'category', 'id', (select id from public.categories where slug = 'new-in')), 1),
  ('category_tiles', 'Waar ben je naar op zoek?', 'What are you looking for?', null, null, '', '', '{"type":"none"}', 2),
  ('featured', 'Uitgelicht', 'Featured', null, null, '', '', '{"type":"none"}', 3),
  ('about', 'Over BodhiTcg', 'About BodhiTcg',
    '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"BodhiTcg koopt en verkoopt Pokémon-kaarten, nieuw en tweedehands. Zie je iets voor je verzameling? Stuur een bericht en vraag of het nog beschikbaar is."}]}]}',
    '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"BodhiTcg buys and sells Pokémon cards, new and second-hand. See something for your collection? Send a message and ask if it is still available."}]}]}',
    '', '', '{"type":"none"}', 4),
  ('contact', 'Iets voor je verzameling gezien?', 'Found something for your collection?', null, null, '', '', '{"type":"none"}', 5);

with col as (
  insert into public.footer_columns (title_nl, title_en, position) values ('Kaarten', 'Cards', 0) returning id
)
insert into public.footer_links (column_id, label_nl, label_en, link, position)
select col.id, v.nl, v.en, v.link, v.position
from col, (values
  ('Alle kaarten', 'All cards', jsonb_build_object('type', 'page', 'id', (select id from public.pages where system_key = 'cards')), 0),
  ('Losse kaarten', 'Singles', jsonb_build_object('type', 'category', 'id', (select id from public.categories where slug = 'singles')), 1),
  ('Gegradeerd', 'Graded', jsonb_build_object('type', 'category', 'id', (select id from public.categories where slug = 'graded')), 2),
  ('Sealed', 'Sealed', jsonb_build_object('type', 'category', 'id', (select id from public.categories where slug = 'sealed')), 3)
) as v (nl, en, link, position);
