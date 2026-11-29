-- FatiBillets — v18 : statistiques de l'administration (lecture seule).
--   Une seule fonction qui calcule des totaux : événements, billets, commandes, recettes, catégories, villes,
--   meilleurs événements et organisateurs, votes, cagnottes, inscriptions, transport et comptes.
--   Aucune donnée personnelle n'est renvoyée (seulement des nombres, des noms d'événements et d'organisations).
-- À exécuter APRÈS v17. Relançable. Ne crée aucune table et ne modifie aucune donnée.

create or replace function public.admin_dashboard_stats(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  n int := greatest(1, least(coalesce(p_days, 30), 365));
  v_from timestamptz := date_trunc('day', now()) - make_interval(days => n - 1);
begin
  if not has_perm('evenements') then raise exception 'Permission « événements » requise'; end if;
  return jsonb_build_object(
    'days', n,
    'events', (select jsonb_build_object(
        'total', count(*),
        'published', count(*) filter (where e.published and not e.cancelled and not e.archived),
        'drafts', count(*) filter (where not e.published and not e.archived),
        'cancelled', count(*) filter (where e.cancelled),
        'archived', count(*) filter (where e.archived),
        'upcoming', count(*) filter (where not e.cancelled and not e.archived and exists (select 1 from event_dates d where d.event_id = e.id and d.ends_at > now())),
        'new', count(*) filter (where e.created_at >= v_from)) from events e),
    'tickets', (select jsonb_build_object(
        'sold', count(*) filter (where k.status <> 'rembourse'),
        'scanned', count(*) filter (where k.status = 'utilise'),
        'refunded', count(*) filter (where k.status = 'rembourse'),
        'period', count(*) filter (where k.status <> 'rembourse' and k.created_at >= v_from),
        'capacity', (select coalesce(sum(t.quota), 0) from tiers t join events e on e.id = t.event_id where not e.cancelled and not e.archived)) from tickets k),
    'orders', (select jsonb_build_object(
        'confirmed', count(*) filter (where o.status = 'confirme'),
        'pending', count(*) filter (where o.status in ('en_attente', 'a_verifier') and (o.expires_at is null or o.expires_at > now() or o.status = 'a_verifier')),
        'online', count(*) filter (where o.status = 'confirme' and o.channel = 'en_ligne'),
        'counter', count(*) filter (where o.status = 'confirme' and o.channel <> 'en_ligne'),
        'to_refund', count(*) filter (where o.status = 'a_rembourser')) from orders o),
    -- Recettes confirmées en GNF sur la période.
    'revenue', jsonb_build_object(
        'tickets', coalesce((select sum(total) from orders where status = 'confirme' and currency = 'GNF' and confirmed_at >= v_from), 0),
        'votes', coalesce((select sum(amount) from purchases where kind = 'vote' and status = 'confirme' and currency = 'GNF' and confirmed_at >= v_from), 0),
        'contributions', coalesce((select sum(amount) from purchases where kind = 'contribution' and status = 'confirme' and currency = 'GNF' and confirmed_at >= v_from), 0),
        'transport', coalesce((select sum(amount) from purchases where kind = 'transport' and status = 'confirme' and currency = 'GNF' and confirmed_at >= v_from), 0),
        'applications', coalesce((select sum(amount) from purchases where kind = 'application' and status = 'confirme' and currency = 'GNF' and confirmed_at >= v_from), 0)),
    'series', (select coalesce(jsonb_agg(jsonb_build_object('d', g::date,
        'tickets', coalesce((select sum(total) from orders where status = 'confirme' and currency = 'GNF' and confirmed_at >= g and confirmed_at < g + interval '1 day'), 0),
        'other', coalesce((select sum(amount) from purchases where status = 'confirme' and currency = 'GNF' and confirmed_at >= g and confirmed_at < g + interval '1 day'), 0),
        'n', (select count(*) from tickets where status <> 'rembourse' and created_at >= g and created_at < g + interval '1 day')) order by g), '[]'::jsonb)
      from generate_series(v_from, date_trunc('day', now()), interval '1 day') g),
    'categories', (select coalesce(jsonb_agg(to_jsonb(x) order by x.tickets desc, x.events desc), '[]'::jsonb) from (
        select coalesce(nullif(e.category, ''), 'Sans catégorie') as name, count(distinct e.id) as events,
          count(k.id) filter (where k.status <> 'rembourse') as tickets,
          coalesce(sum(k.price) filter (where k.status <> 'rembourse' and e.currency = 'GNF'), 0) as revenue
        from events e left join tickets k on k.event_id = e.id where not e.archived group by 1) x),
    'cities', (select coalesce(jsonb_agg(to_jsonb(x) order by x.tickets desc, x.events desc), '[]'::jsonb) from (
        select coalesce(nullif(e.city, ''), '—') as name, count(distinct e.id) as events, count(k.id) filter (where k.status <> 'rembourse') as tickets
        from events e left join tickets k on k.event_id = e.id where not e.archived group by 1 order by 3 desc, 2 desc limit 10) x),
    'top_events', (select coalesce(jsonb_agg(to_jsonb(x) order by x.sold desc), '[]'::jsonb) from (
        select e.id, e.name, e.org_name, e.city, e.currency, e.cancelled,
          (select count(*) from tickets k where k.event_id = e.id and k.status <> 'rembourse') as sold,
          (select count(*) from tickets k where k.event_id = e.id and k.status = 'utilise') as scanned,
          (select coalesce(sum(k.price), 0) from tickets k where k.event_id = e.id and k.status <> 'rembourse') as revenue,
          (select coalesce(sum(t.quota), 0) from tiers t where t.event_id = e.id) as capacity,
          (select min(d.starts_at) from event_dates d where d.event_id = e.id and d.ends_at > now()) as next_at
        from events e where not e.archived order by 7 desc limit 10) x),
    'top_organizers', (select coalesce(jsonb_agg(to_jsonb(x) order by x.tickets desc), '[]'::jsonb) from (
        select coalesce(max(e.org_name), '—') as name, count(distinct e.id) as events,
          count(k.id) filter (where k.status <> 'rembourse') as tickets,
          coalesce(sum(k.price) filter (where k.status <> 'rembourse' and e.currency = 'GNF'), 0) as revenue
        from events e left join tickets k on k.event_id = e.id where not e.archived group by e.organizer_id order by 3 desc, 2 desc limit 10) x),
    'votes', jsonb_build_object(
        'campaigns', (select count(*) from vote_campaigns),
        'open', (select count(*) from vote_campaigns where not suspended and now() between starts_at and ends_at),
        'votes', coalesce((select sum(qty) from purchases where kind = 'vote' and status = 'confirme'), 0),
        'revenue', coalesce((select sum(amount) from purchases where kind = 'vote' and status = 'confirme' and currency = 'GNF'), 0)),
    'pots', jsonb_build_object(
        'pots', (select count(*) from pots),
        'open', (select count(*) from pots where not suspended and now() between starts_at and ends_at),
        'contributions', (select count(*) from purchases where kind = 'contribution' and status = 'confirme'),
        'collected', coalesce((select sum(amount) from purchases where kind = 'contribution' and status = 'confirme' and currency = 'GNF'), 0)),
    'forms', jsonb_build_object(
        'forms', (select count(*) from forms),
        'open', (select count(*) from forms where ends_at > now()),
        'applications', (select count(*) from applications),
        'accepted', (select count(*) from applications where status = 'acceptee')),
    'transport', jsonb_build_object(
        'carriers', (select count(*) from carriers where status = 'actif'),
        'trips', (select count(*) from trips),
        'upcoming', (select count(*) from trips where departs_at > now() and status not in ('annule', 'termine')),
        'seats', (select count(*) from trip_bookings where status in ('confirme', 'embarque')),
        'boarded', (select count(*) from trip_bookings where status = 'embarque'),
        'revenue', coalesce((select sum(amount) from purchases where kind = 'transport' and status = 'confirme' and currency = 'GNF'), 0)),
    'users', jsonb_build_object(
        'total', (select count(*) from profiles),
        'new', (select count(*) from profiles where created_at >= v_from),
        'roles', (select coalesce(jsonb_object_agg(role, c), '{}'::jsonb) from (select role, count(*) c from profiles group by role) r)));
end $$;
grant execute on function public.admin_dashboard_stats(int) to authenticated;
