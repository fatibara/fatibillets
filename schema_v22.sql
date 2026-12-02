-- FatiBillets — v22 : réglages de page des concours et cagnottes, compléments
--   (catégorie du concours, date et lieu de la finale). Remplace seulement la fonction de nettoyage de v21.
-- À exécuter APRÈS v21. Relançable. Ne touche à aucune donnée.

create or replace function public.clean_page(p jsonb) returns jsonb
language plpgsql immutable as $$
declare v jsonb := '{}'; k text; w jsonb; L jsonb := '[]'; n int := 0;
begin
  v := v || jsonb_build_object('theme', case when p->>'theme' = 'ivoire' then 'ivoire' else 'gala' end);
  v := v || jsonb_build_object('accent', case when p->>'accent' in ('or', 'champagne', 'argent', 'corail', 'emeraude', 'rubis') then p->>'accent' else 'or' end);
  v := v || jsonb_build_object('results', case when p->>'results' in ('live', 'rank', 'hidden') then p->>'results' else 'live' end);
  if p->>'category' in ('Miss', 'Mister', 'Miss & Mister', 'Talents', 'Musique', 'Awards', 'Autre') then v := v || jsonb_build_object('category', p->>'category'); end if;
  if coalesce(p->>'finale_at', '') ~ '^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$' then v := v || jsonb_build_object('finale_at', p->>'finale_at'); end if;
  foreach k in array array['slogan', 'welcome', 'finale_place'] loop
    if nullif(trim(coalesce(p->>k, '')), '') is not null then v := v || jsonb_build_object(k, left(trim(p->>k), case when k = 'welcome' then 600 else 120 end)); end if;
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
