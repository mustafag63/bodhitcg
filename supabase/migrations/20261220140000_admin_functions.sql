-- Functions for the admin. Only the server can call them.

-- Saves a jersey with its photos, categories and badges in one step: all of it or none.
-- The slug of an existing jersey never changes, so links that were shared keep working.
create function public.save_jersey(
  p_id uuid,
  p_jersey jsonb,
  p_images jsonb,
  p_category_ids uuid[],
  p_badge_ids uuid[]
) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_row public.jerseys := jsonb_populate_record(null::public.jerseys, p_jersey);
  v_id uuid;
begin
  if exists (
    select 1
    from (values
      (v_row.type_id, 'type'), (v_row.season_id, 'season'),
      (v_row.condition_id, 'condition'), (v_row.size_id, 'size')
    ) as picked (id, list)
    where picked.id is not null and not exists (
      select 1 from public.list_options o
      where o.id = picked.id and o.list = picked.list and o.deleted_at is null
    )
  ) then
    raise exception 'One of the chosen options no longer exists' using errcode = 'foreign_key_violation';
  end if;

  if p_id is null then
    insert into public.jerseys (
      slug, club_id, type_id, season_id, condition_id, size_id, is_retro, price_eur, sale_price_eur,
      status, featured, player_name, player_number, condition_notes_nl, condition_notes_en,
      description_nl, description_en
    ) values (
      v_row.slug, v_row.club_id, v_row.type_id, v_row.season_id, v_row.condition_id, v_row.size_id,
      v_row.is_retro, v_row.price_eur, v_row.sale_price_eur, v_row.status, v_row.featured,
      v_row.player_name, v_row.player_number, v_row.condition_notes_nl, v_row.condition_notes_en,
      v_row.description_nl, v_row.description_en
    ) returning id into v_id;
  else
    update public.jerseys set
      club_id = v_row.club_id, type_id = v_row.type_id, season_id = v_row.season_id,
      condition_id = v_row.condition_id, size_id = v_row.size_id, is_retro = v_row.is_retro,
      price_eur = v_row.price_eur, sale_price_eur = v_row.sale_price_eur, status = v_row.status,
      featured = v_row.featured, player_name = v_row.player_name, player_number = v_row.player_number,
      condition_notes_nl = v_row.condition_notes_nl, condition_notes_en = v_row.condition_notes_en,
      description_nl = v_row.description_nl, description_en = v_row.description_en
    where id = p_id and deleted_at is null
    returning id into v_id;
    if v_id is null then
      raise exception 'This jersey no longer exists' using errcode = 'no_data_found';
    end if;
  end if;

  delete from public.jersey_images where jersey_id = v_id;
  insert into public.jersey_images (jersey_id, storage_path, preview_path, width, height, position)
  select v_id, i.value ->> 'storage_path', i.value ->> 'preview_path',
    (i.value ->> 'width')::integer, (i.value ->> 'height')::integer, i.ordinality - 1
  from jsonb_array_elements(p_images) with ordinality as i;

  delete from public.jersey_categories where jersey_id = v_id;
  insert into public.jersey_categories (jersey_id, category_id)
  select distinct v_id, c from unnest(p_category_ids) as c;

  delete from public.jersey_badges where jersey_id = v_id;
  insert into public.jersey_badges (jersey_id, badge_id)
  select distinct v_id, b from unnest(p_badge_ids) as b;

  return v_id;
end;
$$;

-- Stores a new drag-and-drop order.
create function public.save_order(p_table text, p_ids uuid[]) returns void
language plpgsql set search_path = '' as $$
begin
  if p_table not in (
    'list_options', 'categories', 'hero_slides', 'home_sections', 'menu_items', 'footer_columns', 'footer_links'
  ) then
    raise exception 'This list cannot be reordered' using errcode = 'invalid_parameter_value';
  end if;
  execute format(
    'update public.%I t set position = o.ordinality - 1 from unnest($1) with ordinality as o (id, ordinality) where t.id = o.id',
    p_table
  ) using p_ids;
end;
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
  foreach t in array array['jerseys', 'hero_slides', 'home_sections', 'menu_items', 'footer_links', 'footer_columns', 'pages'] loop
    execute format('delete from public.%I where deleted_at < $1', t) using v_before;
    get diagnostics v_count = row_count;
    v_total := v_total + v_count;
  end loop;

  delete from public.categories c
  where c.deleted_at < v_before
    and not exists (select 1 from public.jerseys j where j.club_id = c.id);
  get diagnostics v_count = row_count;
  v_total := v_total + v_count;

  delete from public.list_options o
  where o.deleted_at < v_before
    and not exists (
      select 1 from public.jerseys j where o.id in (j.type_id, j.season_id, j.condition_id, j.size_id)
    )
    and not exists (select 1 from public.categories c where c.rule_option_id = o.id);
  get diagnostics v_count = row_count;
  return v_total + v_count;
end;
$$;

-- Files nothing refers to any more. Recent ones are skipped: they may belong to a form
-- that is still open. Files shared by a duplicated jersey stay as long as one of them uses them.
create function public.unused_files() returns setof text
language sql stable set search_path = '' as $$
  with used as (
    select storage_path as path from public.jersey_images
    union select preview_path from public.jersey_images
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
  where o.bucket_id = 'jerseys'
    and o.created_at < now() - interval '1 day'
    and not exists (select 1 from used where used.path = o.name)
    and not exists (select 1 from texts where strpos(texts.body, o.name) > 0)
  limit 1000;
$$;

revoke all on function public.save_jersey(uuid, jsonb, jsonb, uuid[], uuid[]) from public, anon, authenticated;
revoke all on function public.save_order(text, uuid[]) from public, anon, authenticated;
revoke all on function public.purge_trash(integer) from public, anon, authenticated;
revoke all on function public.unused_files() from public, anon, authenticated;
grant execute on function public.save_jersey(uuid, jsonb, jsonb, uuid[], uuid[]) to service_role;
grant execute on function public.save_order(text, uuid[]) to service_role;
grant execute on function public.purge_trash(integer) to service_role;
grant execute on function public.unused_files() to service_role;
