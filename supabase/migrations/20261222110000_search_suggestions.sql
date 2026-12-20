-- Up to 6 products and 3 sets or categories for what someone is typing.
-- Runs as the owner, because the index cannot be used underneath row level security.
-- So it must filter out the trash itself, and return only what the site shows anyway.
create or replace function public.search_suggestions(p_query text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_query text := public.search_fold(left(p_query, 100));
  v_patterns text[];
  v_longest text;
  v_products jsonb;
  v_categories jsonb;
begin
  if length(v_query) < 2 then
    return '{"products": [], "categories": []}';
  end if;

  -- A number matches from its start, so "4" does not find card 14. Letters match anywhere.
  select array_agg(case when w ~ '[0-9]' then '% ' || w || '%' else '%' || w || '%' end)
    into v_patterns
    from unnest(string_to_array(v_query, ' ')) as w;
  -- The index narrows it down with the most specific word, the other words follow.
  select p into v_longest from unnest(v_patterns) as p order by length(p) desc limit 1;

  select coalesce(jsonb_agg(to_jsonb(hit) - 'n' order by hit.n), '[]') into v_products
  from (
    select
      row_number() over (
        order by
          p.status = 'sold',
          p.search_text like '% ' || v_query || '/%' or p.search_text like '% ' || v_query || ' %' desc,
          p.search_text like ' ' || v_query || '%' desc,
          p.created_at desc,
          p.id
      ) as n,
      p.slug, p.name, p.card_number, p.status, p.grade,
      coalesce(p.sale_price_eur, p.price_eur) as price,
      s.name_nl as set_nl, s.name_en as set_en,
      q.name_nl as quality_nl, q.name_en as quality_en,
      g.name_nl as grader_nl, g.name_en as grader_en,
      (select i.storage_path from public.product_images i where i.product_id = p.id order by i.position limit 1) as image
    from public.products p
    left join public.categories s on s.id = p.set_id and s.deleted_at is null
    left join public.list_options q on q.id = coalesce(p.condition_id, p.sealed_kind_id) and q.deleted_at is null
    left join public.list_options g on g.id = p.grader_id and g.deleted_at is null
    where p.deleted_at is null and p.search_text like v_longest and p.search_text like all (v_patterns)
    order by n
    limit 6
  ) as hit;

  select coalesce(jsonb_agg(to_jsonb(hit) - 'n' order by hit.n), '[]') into v_categories
  from (
    select
      row_number() over (
        order by names.text like '% ' || v_query || ' %' desc, names.text like '% ' || v_query || '%' desc, c.position, c.id
      ) as n,
      c.slug, c.name_nl, c.name_en, c.parent_id is not null as is_set
    from public.categories c
    cross join lateral (
      select ' ' || public.search_fold(c.name_nl) || ' ' || public.search_fold(c.name_en) || ' ' as text
    ) as names
    where c.deleted_at is null
      and (c.rule is not null or c.show_in_menu)
      and names.text like all (v_patterns)
      -- Only when there is something inside.
      and exists (
        select 1 from public.products p
        where p.deleted_at is null and case c.rule
          when 'new_in' then p.created_at > now() - make_interval(days => (select new_in_days from public.site_settings))
          when 'sale' then p.sale_price_eur is not null
          when 'type' then p.type_id = c.rule_option_id
          when 'language' then p.language_id = c.rule_option_id
          else p.set_id = c.id
            or p.set_id in (select child.id from public.categories child where child.parent_id = c.id)
            or exists (select 1 from public.product_categories l where l.product_id = p.id and l.category_id = c.id)
        end
      )
    order by n
    limit 3
  ) as hit;

  return jsonb_build_object('products', v_products, 'categories', v_categories);
end;
$$;

revoke all on function public.search_suggestions(text) from public, anon, authenticated;
grant execute on function public.search_suggestions(text) to anon, service_role;
