-- FatiBillets — v19 : guichets des gares (vente de places au comptoir par les guichetiers, caisse du jour)
--   et infos pratiques des événements (ouverture des portes, entrée, objets interdits, accès, programme).
-- À exécuter APRÈS v18. Relançable. N'efface aucune donnée : uniquement des ajouts.

/* =====================================================================
   1. GUICHETS DES GARES
   ===================================================================== */
-- Nouveau profil d'agent : « guichetier » (vend des places au guichet de sa gare ; peut aussi contrôler les billets).
alter table public.carrier_agents drop constraint if exists carrier_agents_kind_check;
alter table public.carrier_agents add constraint carrier_agents_kind_check check (kind in ('agent', 'responsable', 'guichetier'));

-- Vente au guichet : qui a vendu, dans quelle gare, avec quel moyen de paiement.
alter table public.purchases add column if not exists seller_id uuid references public.profiles on delete set null;
alter table public.purchases add column if not exists station_id uuid references public.stations on delete set null;
alter table public.purchases add column if not exists pay_method text;
create index if not exists purchases_counter_idx on public.purchases (seller_id, created_at) where channel = 'guichet';

-- Modification d'un agent : accepte le profil « guichetier » (reprise de v16, seule la liste des profils change).
create or replace function public.carrier_agent_save(p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v_c uuid := my_carrier(); a carrier_agents; v_st uuid[];
begin
  if v_c is null then raise exception 'Réservé aux transporteurs'; end if;
  select * into a from carrier_agents where profile_id = p_id and carrier_id = v_c;
  if not found then raise exception 'Agent introuvable'; end if;
  if p ? 'kind' and p->>'kind' not in ('agent', 'responsable', 'guichetier') then raise exception 'Profil invalide'; end if;
  if p ? 'station_ids' then
    select coalesce(array_agg(id), '{}') into v_st from stations where carrier_id = v_c and id::text in (select jsonb_array_elements_text(coalesce(p->'station_ids', '[]'::jsonb)));
  end if;
  update carrier_agents set name = coalesce(nullif(trim(p->>'name'), ''), name), phone = case when p ? 'phone' then nullif(trim(p->>'phone'), '') else phone end,
    kind = coalesce(p->>'kind', kind), station_ids = coalesce(v_st, station_ids), active = coalesce((p->>'active')::boolean, active)
  where profile_id = p_id;
  if p ? 'name' then update profiles set full_name = trim(p->>'name') where id = p_id and length(trim(p->>'name')) >= 2; end if;
  perform log_action('Agent transport modifié : ' || coalesce(nullif(trim(p->>'name'), ''), a.name) || case when p ? 'active' then case when (p->>'active')::boolean then ' (activé)' else ' (désactivé)' end else '' end);
end $$;
grant execute on function public.carrier_agent_save(uuid, jsonb) to authenticated;

-- Vente au guichet par la compagnie, un responsable de gare ou un guichetier (limité aux départs de ses gares).
create or replace function public.station_sell_trip(p_trip uuid, p_seats int[], p_name text, p_phone text, p_method text) returns uuid
language plpgsql security definer set search_path = public as $$
declare t trips; v_acc text := trip_access(p_trip); v_seat int; v_purchase uuid; v_owner uuid;
begin
  if v_acc is null or v_acc not in ('owner', 'responsable', 'guichetier') then raise exception 'Vous n''êtes pas autorisé à vendre des places pour ce départ'; end if;
  if coalesce(p_method, '') not in ('especes', 'orange_money', 'mtn_momo', 'carte') then raise exception 'Choisissez le moyen de paiement'; end if;
  select * into t from trips where id = p_trip for update;
  if t.status not in ('programme', 'embarquement') then raise exception 'Ce départ n''est plus ouvert à la vente'; end if;
  if t.departs_at < now() - interval '30 minutes' then raise exception 'Ce départ est déjà parti'; end if;
  if cardinality(coalesce(p_seats, '{}')) not between 1 and 20 then raise exception 'Choisissez entre 1 et 20 sièges'; end if;
  if length(trim(coalesce(p_name, ''))) < 3 then raise exception 'Nom du passager requis'; end if;
  select owner_id into v_owner from carriers where id = t.carrier_id;
  perform trip_release_expired(t.id);
  insert into purchases (kind, amount, currency, label, buyer_name, buyer_phone, qty, organizer_id, status, confirmed_at, channel, seller_id, station_id, pay_method)
  values ('transport', t.price * cardinality(p_seats), t.currency, 'Transport ' || t.from_city || ' → ' || t.to_city || ' (' || to_char(t.departs_at, 'DD/MM HH24:MI') || ') — guichet',
    trim(p_name), coalesce(nullif(trim(coalesce(p_phone, '')), ''), '—'), cardinality(p_seats), v_owner, 'en_attente', null, 'guichet', auth.uid(), t.from_station, p_method)
  returning id into v_purchase;
  foreach v_seat in array p_seats loop
    if v_seat < 1 or v_seat > t.seats then raise exception 'Le siège % n''existe pas', v_seat; end if;
    begin
      insert into trip_bookings (trip_id, purchase_id, seat, passenger_name, passenger_phone, code, status)
      values (t.id, v_purchase, v_seat, trim(p_name), nullif(trim(coalesce(p_phone, '')), ''), transport_code('TR'), 'confirme');
    exception when unique_violation then raise exception 'Le siège % est déjà réservé', v_seat;
    end;
  end loop;
  update purchases set status = 'confirme', confirmed_at = now() where id = v_purchase;
  return v_purchase;
end $$;
grant execute on function public.station_sell_trip(uuid, int[], text, text, text) to authenticated;

-- Écran du guichet : départs vendables (aujourd'hui et les 3 prochains jours) et caisse du jour de la personne connectée.
create or replace function public.guichet_home() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'me', (select jsonb_build_object('name', coalesce(a.name, p.full_name), 'kind', coalesce(a.kind, case when c2.id is not null then 'owner' end),
        'carrier', coalesce(c1.name, c2.name), 'stations', coalesce((select jsonb_agg(s.city || ' — ' || s.name) from stations s where s.id = any(a.station_ids)), '[]'::jsonb))
      from profiles p left join carrier_agents a on a.profile_id = p.id and a.active left join carriers c1 on c1.id = a.carrier_id
      left join carriers c2 on c2.owner_id = p.id where p.id = auth.uid()),
    'trips', coalesce((select jsonb_agg(x order by x->>'departs_at') from (
      select jsonb_build_object('id', t.id, 'from', t.from_city, 'to', t.to_city, 'departs_at', t.departs_at, 'arrives_at', t.arrives_at, 'status', t.status,
        'delay_min', t.delay_min, 'price', t.price, 'currency', t.currency, 'seats', t.seats, 'per_row', v.per_row, 'vehicle', v.name, 'vehicle_type', v.type, 'plate', v.plate,
        'station', (select name from stations where id = t.from_station), 'to_station', (select name from stations where id = t.to_station), 'carrier', c.name) || trip_counts(t.id) x
      from trips t join carriers c on c.id = t.carrier_id join vehicles v on v.id = t.vehicle_id
      where t.status in ('programme', 'embarquement') and t.departs_at > now() - interval '30 minutes' and t.departs_at < now() + interval '4 days'
        and trip_access(t.id) in ('owner', 'responsable', 'guichetier')) z), '[]'::jsonb),
    'today', (select jsonb_build_object('count', count(*), 'seats', coalesce(sum(qty), 0), 'amount', coalesce(sum(amount), 0),
        'by_method', coalesce((select jsonb_object_agg(m, a) from (select coalesce(pay_method, 'especes') m, sum(amount) a from purchases
          where seller_id = auth.uid() and channel = 'guichet' and status = 'confirme' and created_at >= date_trunc('day', now()) group by 1) bm), '{}'::jsonb))
      from purchases where seller_id = auth.uid() and channel = 'guichet' and status = 'confirme' and created_at >= date_trunc('day', now())),
    'sales', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'label', p.label, 'buyer', p.buyer_name, 'qty', p.qty, 'amount', p.amount, 'currency', p.currency,
        'method', p.pay_method, 'at', p.created_at) order by p.created_at desc)
      from purchases p where p.seller_id = auth.uid() and p.channel = 'guichet' and p.status = 'confirme' and p.created_at >= date_trunc('day', now())), '[]'::jsonb)) $$;
grant execute on function public.guichet_home() to authenticated;

-- Caisses des guichets pour la compagnie : ventes d'un jour par guichetier, par gare et par moyen de paiement.
create or replace function public.carrier_counter_report(p_day date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_c uuid := my_carrier(); d0 timestamptz := coalesce(p_day, current_date)::timestamptz;
begin
  if v_c is null then raise exception 'Réservé aux transporteurs'; end if;
  return jsonb_build_object('day', coalesce(p_day, current_date),
    'rows', coalesce((select jsonb_agg(to_jsonb(r) order by r.amount desc) from (
      select coalesce((select coalesce(a.name, pr.full_name) from profiles pr left join carrier_agents a on a.profile_id = pr.id where pr.id = p.seller_id), 'Compagnie (ancien guichet)') as seller,
        coalesce((select s.city || ' — ' || s.name from stations s where s.id = p.station_id), '—') as station,
        count(*) as sales, coalesce(sum(p.qty), 0) as seats, coalesce(sum(p.amount), 0) as amount,
        coalesce(sum(p.amount) filter (where coalesce(p.pay_method, 'especes') = 'especes'), 0) as especes,
        coalesce(sum(p.amount) filter (where p.pay_method = 'orange_money'), 0) as orange_money,
        coalesce(sum(p.amount) filter (where p.pay_method = 'mtn_momo'), 0) as mtn_momo,
        coalesce(sum(p.amount) filter (where p.pay_method = 'carte'), 0) as carte
      from purchases p
      where p.kind = 'transport' and p.channel = 'guichet' and p.status = 'confirme' and p.created_at >= d0 and p.created_at < d0 + interval '1 day'
        and exists (select 1 from trip_bookings b join trips t on t.id = b.trip_id where b.purchase_id = p.id and t.carrier_id = v_c)
      group by p.seller_id, p.station_id) r), '[]'::jsonb));
end $$;
grant execute on function public.carrier_counter_report(date) to authenticated;

/* =====================================================================
   2. INFOS PRATIQUES DES ÉVÉNEMENTS (affichées sur la page de l'événement et sur les billets)
   ===================================================================== */
alter table public.events add column if not exists practical jsonb not null default '{}'::jsonb;

create or replace function public.set_event_practical(p_event uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v jsonb := '{}'; k text; w jsonb; prog jsonb := '[]'; n int := 0;
begin
  if not exists (select 1 from events where id = p_event and (organizer_id = auth.uid() or has_perm('evenements'))) then raise exception 'Non autorisé'; end if;
  foreach k in array array['doors', 'entrance', 'forbidden', 'access', 'parking', 'pmr', 'dress', 'age'] loop
    if nullif(trim(coalesce(p->>k, '')), '') is not null then v := v || jsonb_build_object(k, left(trim(p->>k), case when k in ('doors', 'entrance', 'age') then 40 else 400 end)); end if;
  end loop;
  if v ? 'doors' and (v->>'doors') !~ '^[0-2][0-9]:[0-5][0-9]$' then raise exception 'Heure d''ouverture des portes invalide (HH:MM)'; end if;
  for w in select * from jsonb_array_elements(case when jsonb_typeof(p->'program') = 'array' then p->'program' else '[]' end) loop
    exit when n >= 8;
    if coalesce(w->>'time', '') ~ '^[0-2][0-9]:[0-5][0-9]$' and length(trim(coalesce(w->>'label', ''))) between 2 and 80 then
      prog := prog || jsonb_build_array(jsonb_build_object('time', w->>'time', 'label', trim(w->>'label'))); n := n + 1;
    end if;
  end loop;
  if n > 0 then v := v || jsonb_build_object('program', prog); end if;
  update events set practical = v where id = p_event;
end $$;
grant execute on function public.set_event_practical(uuid, jsonb) to authenticated;
