-- FatiBillets — v25 : statistiques d'une cagnotte pour son organisateur (lecture seule)
--   et date de création des événements dans « Mes événements » (pour afficher les derniers ajoutés en premier).
-- À exécuter APRÈS v24. Relançable. Ne modifie aucune donnée.

create or replace function public.org_pot_stats(p_pot uuid, p_days int default 14) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare x pots; n int := greatest(1, least(coalesce(p_days, 14), 365));
begin
  select * into x from pots where id = p_pot;
  if not found or x.organizer_id <> auth.uid() or coalesce(my_role(), '') <> 'organisateur' then raise exception 'Non autorisé'; end if;
  return jsonb_build_object(
    'collected', coalesce((select sum(amount) from purchases where pot_id = p_pot and status = 'confirme'), 0),
    'count', (select count(*) from purchases where pot_id = p_pot and status = 'confirme'),
    'week', (select count(*) from purchases where pot_id = p_pot and status = 'confirme' and confirmed_at > now() - interval '7 days'),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('d', d::date, 'amount', coalesce(s.a, 0), 'n', coalesce(s.c, 0)) order by d), '[]'::jsonb)
      from generate_series((now() at time zone 'Africa/Conakry')::date - (n - 1), (now() at time zone 'Africa/Conakry')::date, interval '1 day') d
      left join (select (confirmed_at at time zone 'Africa/Conakry')::date dd, sum(amount) a, count(*) c from purchases
        where pot_id = p_pot and status = 'confirme' and confirmed_at > now() - make_interval(days => n + 1) group by 1) s on s.dd = d::date),
    -- Moyen de paiement : portefeuille FatiBillets ou paiement en ligne LengoPay (Orange Money, MTN MoMo, carte).
    'methods', jsonb_build_object(
      'wallet', coalesce((select sum(amount) from purchases where pot_id = p_pot and status = 'confirme' and pay_id like 'WALLET:%'), 0),
      'online', coalesce((select sum(amount) from purchases where pot_id = p_pot and status = 'confirme' and pay_id is not null and pay_id not like 'WALLET:%'), 0),
      'other', coalesce((select sum(amount) from purchases where pot_id = p_pot and status = 'confirme' and pay_id is null), 0)),
    'messages', coalesce((select jsonb_agg(m) from (select jsonb_build_object('name', case when is_anonymous then 'Anonyme' else buyer_name end, 'anon', is_anonymous,
        'amount', amount, 'message', message, 'at', confirmed_at) m from purchases
        where pot_id = p_pot and status = 'confirme' and nullif(trim(coalesce(message, '')), '') is not null order by confirmed_at desc limit 12) z), '[]'::jsonb),
    'recent', coalesce((select jsonb_agg(r) from (select jsonb_build_object('name', case when is_anonymous then 'Anonyme' else buyer_name end, 'anon', is_anonymous,
        'phone', case when is_anonymous then null else buyer_phone end, 'amount', amount, 'status', status, 'at', coalesce(confirmed_at, created_at),
        'method', case when pay_id like 'WALLET:%' then 'Portefeuille' when pay_id is not null then 'Paiement en ligne' else '—' end) r
        from purchases where pot_id = p_pot and status in ('confirme', 'en_attente') and (status = 'confirme' or pay_id is not null)
        order by coalesce(confirmed_at, created_at) desc limit 100) z), '[]'::jsonb));
end $$;
grant execute on function public.org_pot_stats(uuid, int) to authenticated;

-- Événements de l'organisateur avec leur date de création (lecture, ses propres événements uniquement).
create or replace function public.org_event_created() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(id, created_at), '{}'::jsonb) from events where organizer_id = auth.uid() $$;
grant execute on function public.org_event_created() to authenticated;
