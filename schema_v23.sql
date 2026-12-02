-- FatiBillets — v23 : inscriptions professionnelles (maquette « Formulaire d'inscription professionnel »).
--   Page de l'appel (type casting / concours / recrutement / formation, couverture, lieu, dates de sélection,
--   documents demandés, règlement, postes, sessions, catégories) et suivi de candidature détaillé.
-- À exécuter APRÈS v22. Relançable. N'efface aucune donnée : uniquement des ajouts.

alter table public.forms add column if not exists page jsonb not null default '{}'::jsonb;

create or replace function public.clean_form_page(p jsonb) returns jsonb
language plpgsql immutable as $$
declare v jsonb := '{}'; k text; L jsonb; x text; n int;
begin
  v := v || jsonb_build_object('kind', case when p->>'kind' in ('casting', 'concours', 'recrutement', 'formation', 'autre') then p->>'kind' else 'autre' end);
  foreach k in array array['city', 'selection_dates', 'rules', 'about', 'cover_url', 'contract_hint'] loop
    if nullif(trim(coalesce(p->>k, '')), '') is not null then
      v := v || jsonb_build_object(k, left(trim(p->>k), case when k in ('rules', 'about') then 4000 else 300 end));
    end if;
  end loop;
  if v ? 'cover_url' and (v->>'cover_url') !~ '^https://[A-Za-z0-9./_%-]+$' then v := v - 'cover_url'; end if;
  -- Listes : documents demandés, postes ouverts, sessions proposées, catégories du concours (20 éléments maximum).
  foreach k in array array['docs', 'posts', 'sessions', 'categories'] loop
    L := '[]'; n := 0;
    for x in select jsonb_array_elements_text(case when jsonb_typeof(p->k) = 'array' then p->k else '[]' end) loop
      exit when n >= 20;
      if length(trim(x)) between 1 and 120 then L := L || to_jsonb(trim(x)); n := n + 1; end if;
    end loop;
    v := v || jsonb_build_object(k, L);
  end loop;
  return v;
end $$;

create or replace function public.set_form_page(p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from forms where id = p_id and organizer_id = auth.uid()) or coalesce(my_role(), '') <> 'organisateur' then raise exception 'Non autorisé'; end if;
  update forms set page = clean_form_page(p) where id = p_id;
end $$;
grant execute on function public.set_form_page(uuid, jsonb) to authenticated;

-- Suivi détaillé (numéro + e-mail) : étape du dossier, frais, décision, lien vers l'appel.
create or replace function public.track_application23(p_number text, p_email text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('found', true, 'number', a.number, 'form_id', f.id, 'title', f.title, 'kind', coalesce(f.page->>'kind', 'autre'),
    'status', a.status, 'created_at', a.created_at, 'decided_at', a.decided_at, 'paid', a.paid, 'price', f.price, 'currency', f.currency,
    'paid_at', (select max(confirmed_at) from purchases where application_id = a.id and status = 'confirme'),
    'name', a.name, 'email', a.email)
  from applications a join forms f on f.id = a.form_id
  where a.number = upper(trim(coalesce(p_number, ''))) and lower(a.email) = lower(trim(coalesce(p_email, ''))) $$;
grant execute on function public.track_application23(text, text) to anon, authenticated;
