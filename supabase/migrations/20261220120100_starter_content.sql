-- Starter content, so the site works from the first visit. All of it can be edited in the admin.

insert into public.site_settings (
  announcement_nl, announcement_en, message_template_nl, message_template_en, copyright_nl, copyright_en
) values (
  'Elke week nieuwe shirts. Stuur ons een DM op Instagram',
  'New jerseys every week. DM us on Instagram',
  E'Hoi! Is dit shirt nog beschikbaar?\n{jersey}\n{url}',
  E'Hi! Is this jersey still available?\n{jersey}\n{url}',
  '© {year} BodhiTcg',
  '© {year} BodhiTcg'
);

insert into public.list_options (list, slug, name_nl, name_en, position) values
  ('type', 'home', 'Thuis', 'Home', 0),
  ('type', 'away', 'Uit', 'Away', 1),
  ('type', 'third', 'Derde', 'Third', 2),
  ('type', 'goalkeeper', 'Keeper', 'Goalkeeper', 3),
  ('type', 'training', 'Training', 'Training', 4),
  ('condition', 'new-with-tags', 'Nieuw met kaartje', 'New with tags', 0),
  ('condition', 'like-new', 'Gebruikt, zo goed als nieuw', 'Used, like new', 1),
  ('condition', 'very-good', 'Gebruikt, zeer goed', 'Used, very good', 2),
  ('condition', 'good', 'Gebruikt, goed', 'Used, good', 3),
  ('size', 'xs', 'XS', 'XS', 0),
  ('size', 's', 'S', 'S', 1),
  ('size', 'm', 'M', 'M', 2),
  ('size', 'l', 'L', 'L', 3),
  ('size', 'xl', 'XL', 'XL', 4),
  ('size', 'xxl', 'XXL', 'XXL', 5);

insert into public.list_options (list, slug, name_nl, name_en, color, position) values
  ('badge', 'player-issue', 'Player issue', 'Player issue', '#1f3dff', 0),
  ('badge', 'rare', 'Zeldzaam', 'Rare', '#0e0f12', 1);

-- 2026/27 down to 1980/81, newest first.
insert into public.list_options (list, slug, name_nl, name_en, position)
select 'season',
  y || '-' || lpad(((y + 1) % 100)::text, 2, '0'),
  y || '/' || lpad(((y + 1) % 100)::text, 2, '0'),
  y || '/' || lpad(((y + 1) % 100)::text, 2, '0'),
  2026 - y
from generate_series(1980, 2026) as y;

insert into public.categories (slug, name_nl, name_en, rule, rule_option_id, show_in_menu, show_on_home, position) values
  ('retro', 'Retro', 'Retro', 'retro', null, false, true, 0),
  ('sale', 'Sale', 'Sale', 'sale', null, false, true, 1),
  ('national-teams', 'Landenteams', 'National teams', null, null, true, true, 2),
  ('new-with-tags', 'Nieuw met kaartje', 'New with tags', 'condition',
    (select id from public.list_options where list = 'condition' and slug = 'new-with-tags'), false, true, 3),
  ('new-in', 'Nieuw binnen', 'New in', 'new_in', null, false, false, 4);

insert into public.pages (system_key, slug, title_nl, title_en, meta_description_nl, meta_description_en) values
  ('home', 'home', 'Home', 'Home',
    'Nieuwe en tweedehands voetbalshirts. Bekijk wat er op voorraad is.',
    'New and second-hand football jerseys. See what is in stock.'),
  ('jerseys', 'jerseys', 'Alle shirts', 'All jerseys',
    'Bekijk alle voetbalshirts op club, seizoen, maat en staat.',
    'Browse all football jerseys by club, season, size and condition.');

insert into public.menu_items (label_nl, label_en, link, position) values
  ('Home', 'Home', jsonb_build_object('type', 'page', 'id', (select id from public.pages where system_key = 'home')), 0),
  ('Alle shirts', 'All jerseys', jsonb_build_object('type', 'page', 'id', (select id from public.pages where system_key = 'jerseys')), 1),
  ('Competities', 'Competitions', '{"type":"competitions"}', 2),
  ('Nieuw binnen', 'New in', jsonb_build_object('type', 'category', 'id', (select id from public.categories where slug = 'new-in')), 3),
  ('Retro', 'Retro', jsonb_build_object('type', 'category', 'id', (select id from public.categories where slug = 'retro')), 4),
  ('Sale', 'Sale', jsonb_build_object('type', 'category', 'id', (select id from public.categories where slug = 'sale')), 5);

insert into public.home_sections (type, title_nl, title_en, body_nl, body_en, button_nl, button_en, link, position) values
  ('hero', '', '', null, null, '', '', '{"type":"none"}', 0),
  ('new_in', 'Nieuw binnen', 'New in', null, null, 'Alles bekijken', 'View all',
    jsonb_build_object('type', 'category', 'id', (select id from public.categories where slug = 'new-in')), 1),
  ('category_tiles', 'Bekijk per categorie', 'Browse by category', null, null, '', '', '{"type":"none"}', 2),
  ('featured', 'Uitgelicht', 'Featured', null, null, '', '', '{"type":"none"}', 3),
  ('about', 'Over BodhiTcg', 'About BodhiTcg',
    '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"BodhiTcg koopt en verkoopt nieuwe en tweedehands voetbalshirts. Zie je iets moois? Stuur een bericht en vraag of het nog beschikbaar is."}]}]}',
    '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"BodhiTcg buys and sells new and second-hand football jerseys. See something you like? Send a message and ask if it is still available."}]}]}',
    '', '', '{"type":"none"}', 4),
  ('contact', 'Interesse in een shirt?', 'Interested in a jersey?', null, null, '', '', '{"type":"none"}', 5);

with col as (
  insert into public.footer_columns (title_nl, title_en, position) values ('Shirts', 'Jerseys', 0) returning id
)
insert into public.footer_links (column_id, label_nl, label_en, link, position)
select col.id, v.label_nl, v.label_en, v.link, v.position
from col, (values
  ('Alle shirts', 'All jerseys', jsonb_build_object('type', 'page', 'id', (select id from public.pages where system_key = 'jerseys')), 0),
  ('Retro', 'Retro', jsonb_build_object('type', 'category', 'id', (select id from public.categories where slug = 'retro')), 1),
  ('Sale', 'Sale', jsonb_build_object('type', 'category', 'id', (select id from public.categories where slug = 'sale')), 2)
) as v (label_nl, label_en, link, position);
