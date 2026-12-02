-- FatiBillets — v20 : train dans Fati-Transport, retrait d'un candidat, plan de salle fiable à la création d'un événement.
-- À exécuter APRÈS v19. Relançable. N'efface aucune donnée.

/* 1. TRAIN : nouveau type de véhicule */
alter table public.vehicles drop constraint if exists vehicles_type_check;
alter table public.vehicles add constraint vehicles_type_check check (type in ('bus', 'minibus', 'taxi', 'voiture', 'location', 'prive', 'bateau', 'train', 'autre'));

/* 2. CANDIDATS : retrait du concours sans rien effacer */
alter table public.vote_candidates add column if not exists withdrawn boolean not null default false;

-- Un candidat retiré ne peut plus recevoir de votes.
create or replace function public.trg_vote_withdrawn() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'vote' and new.candidate_id is not null and exists (select 1 from vote_candidates where id = new.candidate_id and withdrawn) then
    raise exception 'Ce candidat a été retiré du concours : il ne peut plus recevoir de votes.';
  end if;
  return new;
end $$;
drop trigger if exists purchases_vote_withdrawn on public.purchases;
create trigger purchases_vote_withdrawn before insert on public.purchases for each row execute function public.trg_vote_withdrawn();
revoke execute on function public.trg_vote_withdrawn() from public, anon, authenticated;

-- Retirer / réintégrer un candidat (l'organisateur du concours). Ses votes et paiements sont conservés.
create or replace function public.withdraw_candidate(p_id uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
declare c vote_candidates; k vote_campaigns;
begin
  select * into c from vote_candidates where id = p_id; select * into k from vote_campaigns where id = c.campaign_id;
  if c.id is null or k.organizer_id <> auth.uid() or coalesce(my_role(), '') <> 'organisateur' then raise exception 'Non autorisé'; end if;
  update vote_candidates set withdrawn = coalesce(p_on, true) where id = p_id;
  perform log_action('Candidat ' || case when coalesce(p_on, true) then 'retiré du concours' else 'réintégré' end || ' : ' || c.name || ' — ' || k.name);
end $$;
grant execute on function public.withdraw_candidate(uuid, boolean) to authenticated;

-- Résultats : un candidat retiré n'apparaît plus pour le public (l'organisateur le voit toujours pour pouvoir le réintégrer).
create or replace function public.vote_results(p_campaign uuid) returns table (candidate_id uuid, name text, city text, votes bigint)
language sql stable security definer set search_path = public as $$
  select c.id, c.name, c.city,
    (coalesce((select sum(qty) from purchases where candidate_id = c.id and status = 'confirme'), 0)
     - coalesce((select sum(qty) from vote_cancellations where candidate_id = c.id), 0))::bigint
  from vote_candidates c where c.campaign_id = p_campaign
    and (not c.withdrawn or exists (select 1 from vote_campaigns k where k.id = p_campaign and (k.organizer_id = auth.uid() or public.has_perm('activites')))) $$;

/* 3. PLAN DE SALLE : catégories d'un événement lues par l'organisateur (même en brouillon) */
create or replace function public.event_tier_ids(p_event uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'date_id', t.date_id, 'seating', t.seating) order by t.position), '[]'::jsonb)
  from tiers t join events e on e.id = t.event_id where t.event_id = p_event and e.organizer_id = auth.uid() $$;
grant execute on function public.event_tier_ids(uuid) to authenticated;
