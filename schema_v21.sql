-- FatiBillets — v21 : réglages de la page publique des concours et des cagnottes
--   (thème, couleur d'accent, slogan, message d'accueil, sections affichées, visibilité des résultats, partenaires).
-- À exécuter APRÈS v20. Relançable. N'efface aucune donnée : uniquement des ajouts.

alter table public.vote_campaigns add column if not exists page jsonb not null default '{}'::jsonb;
alter table public.pots add column if not exists page jsonb not null default '{}'::jsonb;

-- Nettoie et vérifie les réglages envoyés (seules les clés connues sont gardées).
create or replace function public.clean_page(p jsonb) returns jsonb
language plpgsql immutable as $$
declare v jsonb := '{}'; k text; w jsonb; L jsonb := '[]'; n int := 0;
begin
  v := v || jsonb_build_object('theme', case when p->>'theme' = 'ivoire' then 'ivoire' else 'gala' end);
  v := v || jsonb_build_object('accent', case when p->>'accent' in ('or', 'champagne', 'argent', 'corail', 'emeraude', 'rubis') then p->>'accent' else 'or' end);
  v := v || jsonb_build_object('results', case when p->>'results' in ('live', 'rank', 'hidden') then p->>'results' else 'live' end);
  foreach k in array array['slogan', 'welcome'] loop
    if nullif(trim(coalesce(p->>k, '')), '') is not null then v := v || jsonb_build_object(k, left(trim(p->>k), case when k = 'slogan' then 120 else 600 end)); end if;
  end loop;
  v := v || jsonb_build_object('show', jsonb_build_object(
    'countdown', coalesce((p->'show'->>'countdown')::boolean, true), 'ranking', coalesce((p->'show'->>'ranking')::boolean, true),
    'votes', coalesce((p->'show'->>'votes')::boolean, true), 'partners', coalesce((p->'show'->>'partners')::boolean, true),
    'whatsapp', coalesce((p->'show'->>'whatsapp')::boolean, true)));
  for w in select * from jsonb_array_elements(case when jsonb_typeof(p->'partners') = 'array' then p->'partners' else '[]' end) loop
    exit when n >= 12;
    if coalesce(w->>'logo', '') ~ '^https://[A-Za-z0-9./_%-]+$' then
      L := L || jsonb_build_array(jsonb_build_object('logo', w->>'logo', 'name', left(trim(coalesce(w->>'name', '')), 60))); n := n + 1;
    end if;
  end loop;
  return v || jsonb_build_object('partners', L);
end $$;

create or replace function public.set_vote_page(p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from vote_campaigns where id = p_id and organizer_id = auth.uid()) or coalesce(my_role(), '') <> 'organisateur' then raise exception 'Non autorisé'; end if;
  update vote_campaigns set page = clean_page(p) where id = p_id;
end $$;
grant execute on function public.set_vote_page(uuid, jsonb) to authenticated;

create or replace function public.set_pot_page(p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from pots where id = p_id and organizer_id = auth.uid()) or coalesce(my_role(), '') <> 'organisateur' then raise exception 'Non autorisé'; end if;
  update pots set page = clean_page(p) where id = p_id;
end $$;
grant execute on function public.set_pot_page(uuid, jsonb) to authenticated;
