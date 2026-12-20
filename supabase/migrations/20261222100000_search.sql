-- Live search suggestions: one prepared text per product, with an index for matching parts of words.

create extension if not exists pg_trgm with schema extensions;

-- Makes text comparable: "Flabébé 004/102" becomes "flabebe 4/102". Used for products and for queries.
create function public.search_fold(p_text text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select btrim(regexp_replace(
    regexp_replace(
      regexp_replace(
        normalize(replace(replace(translate(lower(coalesce(p_text, '')), 'øłđı', 'oldi'), 'ß', 'ss'), 'æ', 'ae'), nfd),
        E'[\u0300-\u036f]', '', 'g'
      ),
      '[^a-z0-9/]+', ' ', 'g'
    ),
    '(^|[ /])([a-z]*)0+(?=[0-9])', '\1\2', 'g'
  ));
$$;

alter table public.products add column search_text text not null default '';
comment on column public.products.search_text is
  'Name, set and card number, kept up to date by triggers. Starts and ends with a space, so " 19" finds the start of a word.';

create function public.fill_search_text() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.search_text := ' ' || public.search_fold(concat_ws(' ', new.name, new.card_number, (
    select concat_ws(' ', c.name_nl, c.name_en) from public.categories c where c.id = new.set_id
  ))) || ' ';
  return new;
end;
$$;
create trigger products_search_text before insert or update of name, card_number, set_id on public.products
  for each row execute function public.fill_search_text();

-- A renamed set has to be found by its new name.
create function public.refresh_search_text() returns trigger
language plpgsql set search_path = '' as $$
begin
  update public.products set name = name where set_id = new.id;
  return null;
end;
$$;
create trigger categories_search_text after update of name_nl, name_en on public.categories
  for each row when (old.name_nl is distinct from new.name_nl or old.name_en is distinct from new.name_en)
  execute function public.refresh_search_text();

update public.products set name = name;
create index products_search_idx on public.products using gin (search_text extensions.gin_trgm_ops)
  where deleted_at is null;

revoke all on function public.search_fold(text) from public, anon, authenticated;
revoke all on function public.fill_search_text() from public, anon, authenticated;
revoke all on function public.refresh_search_text() from public, anon, authenticated;
-- Saving a product in the admin runs it through the trigger.
grant execute on function public.search_fold(text) to service_role;
