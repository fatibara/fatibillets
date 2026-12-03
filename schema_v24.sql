-- FatiBillets — v24 : portefeuille de chaque utilisateur.
--   Recharge par LengoPay (achat de type « wallet », confirmé par le circuit LengoPay existant), paiement des billets,
--   votes, contributions, trajets et frais de candidature avec le solde, remboursement des billets et des places
--   de transport directement sur le portefeuille, demandes de retrait validées à la main par la Direction.
--   Chaque mouvement est inscrit dans un journal (aucune suppression possible) ; le solde ne peut jamais être négatif.
-- À exécuter APRÈS v23. Relançable. N'efface et ne modifie aucune donnée existante.

/* =====================================================================
   1. TABLES
   ===================================================================== */
create table if not exists public.wallets (
  user_id uuid primary key references public.profiles on delete restrict,
  balance bigint not null default 0 check (balance >= 0),
  currency text not null default 'GNF',
  updated_at timestamptz not null default now());
alter table public.wallets enable row level security;
drop policy if exists wallets_read on public.wallets;
create policy wallets_read on public.wallets for select using (user_id = auth.uid());

create table if not exists public.wallet_tx (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete restrict,
  kind text not null check (kind in ('recharge', 'paiement', 'remboursement', 'retrait', 'retrait_annule', 'ajustement')),
  amount bigint not null check (amount <> 0),
  balance_after bigint not null check (balance_after >= 0),
  label text,
  ref_type text, ref_id uuid,
  created_at timestamptz not null default now());
create index if not exists wallet_tx_user_idx on public.wallet_tx (user_id, created_at desc);
create index if not exists wallet_tx_ref_idx on public.wallet_tx (ref_type, ref_id);
-- Une recharge n'est créditée qu'une seule fois, même si LengoPay notifie plusieurs fois.
create unique index if not exists wallet_tx_recharge_once on public.wallet_tx (ref_id) where kind = 'recharge';
alter table public.wallet_tx enable row level security;
drop policy if exists wallet_tx_read on public.wallet_tx;
create policy wallet_tx_read on public.wallet_tx for select using (user_id = auth.uid());

create table if not exists public.wallet_withdrawals (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  user_id uuid not null references public.profiles on delete restrict,
  amount bigint not null check (amount > 0),
  method text not null check (method in ('orange_money', 'mtn_momo')),
  phone text not null,
  status text not null default 'en_attente' check (status in ('en_attente', 'payee', 'rejetee')),
  reason text, created_at timestamptz not null default now(), decided_at timestamptz, decided_by uuid);
alter table public.wallet_withdrawals enable row level security;
drop policy if exists wallet_withdrawals_read on public.wallet_withdrawals;
create policy wallet_withdrawals_read on public.wallet_withdrawals for select using (user_id = auth.uid());

-- Recharge = achat de type « wallet ».
alter table public.purchases drop constraint if exists purchases_kind_check;
alter table public.purchases add constraint purchases_kind_check check (kind in ('vote', 'contribution', 'transport', 'application', 'wallet'));

/* =====================================================================
   2. MOUVEMENT DU SOLDE (fonction interne, jamais appelable directement)
   ===================================================================== */
create or replace function public.wallet_move(p_user uuid, p_kind text, p_amount bigint, p_label text, p_ref_type text, p_ref_id uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare w wallets; v_id uuid;
begin
  if p_user is null then raise exception 'Compte requis'; end if;
  insert into wallets (user_id) values (p_user) on conflict (user_id) do nothing;
  select * into w from wallets where user_id = p_user for update;
  if w.balance + p_amount < 0 then raise exception 'Solde du portefeuille insuffisant (% GNF disponibles)', w.balance; end if;
  update wallets set balance = balance + p_amount, updated_at = now() where user_id = p_user;
  insert into wallet_tx (user_id, kind, amount, balance_after, label, ref_type, ref_id)
  values (p_user, p_kind, p_amount, w.balance + p_amount, left(coalesce(p_label, ''), 200), p_ref_type, p_ref_id) returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.wallet_move(uuid, text, bigint, text, text, uuid) from public, anon, authenticated;

/* =====================================================================
   3. RECHARGE
   ===================================================================== */
create or replace function public.wallet_topup(p_amount bigint) returns uuid
language plpgsql security definer set search_path = public as $$
declare pr profiles; v uuid;
begin
  if auth.uid() is null then raise exception 'Connectez-vous pour recharger votre portefeuille'; end if;
  perform buyer_guard();
  select * into pr from profiles where id = auth.uid() and status = 'actif';
  if not found then raise exception 'Compte inactif'; end if;
  if p_amount is null or p_amount < 1000 or p_amount > 5000000 then raise exception 'Montant de recharge : entre 1 000 et 5 000 000 GNF'; end if;
  insert into purchases (kind, amount, currency, label, buyer_id, buyer_name, buyer_phone, buyer_email, qty)
  values ('wallet', p_amount, 'GNF', 'Recharge du portefeuille FatiBillets', pr.id, coalesce(nullif(trim(pr.full_name), ''), 'Client FatiBillets'), coalesce(nullif(trim(pr.phone), ''), '—'), pr.email, 1)
  returning id into v;
  return v;
end $$;
grant execute on function public.wallet_topup(bigint) to authenticated;

-- Crédit automatique quand LengoPay confirme la recharge (purchase_paid passe l'achat à « confirme »).
create or replace function public.trg_wallet_topup() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'wallet' and new.status = 'confirme' and old.status is distinct from 'confirme' and new.buyer_id is not null
     and not exists (select 1 from wallet_tx where kind = 'recharge' and ref_id = new.id) then
    perform wallet_move(new.buyer_id, 'recharge', new.amount, 'Recharge par paiement mobile ou carte', 'purchase', new.id);
  end if;
  return new;
end $$;
revoke execute on function public.trg_wallet_topup() from public, anon, authenticated;
drop trigger if exists purchases_wallet_topup on public.purchases;
create trigger purchases_wallet_topup after update of status on public.purchases for each row execute function public.trg_wallet_topup();

/* =====================================================================
   4. PAYER AVEC LE PORTEFEUILLE
   ===================================================================== */
-- Commande de billets : débit puis émission des billets par le même circuit qu'un paiement en ligne.
create or replace function public.wallet_pay_order(p_order uuid) returns text
language plpgsql security definer set search_path = public as $$
declare o orders; e events; v_tx uuid; v_res text;
begin
  if auth.uid() is null then raise exception 'Connectez-vous pour payer avec votre portefeuille'; end if;
  perform buyer_guard();
  select * into o from orders where id = p_order for update;
  if not found then raise exception 'Commande introuvable'; end if;
  if o.cart_id is not null then raise exception 'Cette commande fait partie d''un panier'; end if;
  if o.status <> 'en_attente' or o.expires_at <= now() then raise exception 'Réservation expirée ou déjà traitée'; end if;
  if o.pay_id is not null then raise exception 'Un paiement en ligne est déjà en cours pour cette commande'; end if;
  if o.currency <> 'GNF' then raise exception 'Le portefeuille sert uniquement aux paiements en GNF'; end if;
  if o.total <= 0 then raise exception 'Rien à payer'; end if;
  select * into e from events where id = o.event_id;
  v_tx := wallet_move(auth.uid(), 'paiement', -o.total, 'Billets — ' || coalesce(e.name, ''), 'order', o.id);
  update orders set pay_id = 'WALLET:' || v_tx, payment_method = 'Portefeuille', payment_ref = 'WALLET-' || upper(left(v_tx::text, 8)),
    buyer_id = coalesce(buyer_id, auth.uid()) where id = o.id;
  v_res := lengopay_paid(o.id, o.total);
  if v_res <> 'confirme' then raise exception 'Paiement impossible (%)', v_res; end if;
  return v_res;
end $$;
grant execute on function public.wallet_pay_order(uuid) to authenticated;

-- Votes, contributions, trajets, frais de candidature.
create or replace function public.wallet_pay_purchase(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare x purchases; v_tx uuid; v_res text;
begin
  if auth.uid() is null then raise exception 'Connectez-vous pour payer avec votre portefeuille'; end if;
  perform buyer_guard();
  select * into x from purchases where id = p_id for update;
  if not found then raise exception 'Paiement introuvable'; end if;
  if x.kind not in ('vote', 'contribution', 'transport', 'application') then raise exception 'Ce paiement ne peut pas être réglé avec le portefeuille'; end if;
  if x.status <> 'en_attente' then raise exception 'Ce paiement a déjà été traité'; end if;
  if x.pay_id is not null then raise exception 'Un paiement en ligne est déjà en cours'; end if;
  if x.currency <> 'GNF' then raise exception 'Le portefeuille sert uniquement aux paiements en GNF'; end if;
  if x.amount <= 0 then raise exception 'Rien à payer'; end if;
  if x.kind = 'transport' and exists (select 1 from trip_bookings where purchase_id = x.id and status = 'en_attente' and expires_at <= now()) then
    raise exception 'La réservation a expiré : recommencez la réservation'; end if;
  v_tx := wallet_move(auth.uid(), 'paiement', -x.amount, coalesce(x.label, 'Paiement'), 'purchase', x.id);
  update purchases set pay_id = 'WALLET:' || v_tx, buyer_id = coalesce(buyer_id, auth.uid()) where id = x.id;
  v_res := purchase_paid(x.id, x.amount);
  if v_res <> 'confirme' then raise exception 'Paiement impossible (%)', v_res; end if;
  return v_res;
end $$;
grant execute on function public.wallet_pay_purchase(uuid) to authenticated;

/* =====================================================================
   5. REMBOURSEMENTS SUR LE PORTEFEUILLE
   ===================================================================== */
-- Billet remboursé (par l'organisateur ou la Direction) : si la commande a été payée avec le portefeuille, le prix revient sur le solde.
create or replace function public.trg_wallet_ticket_refund() returns trigger
language plpgsql security definer set search_path = public as $$
declare o orders; v_user uuid; v_price bigint;
begin
  if new.status = 'rembourse' and old.status is distinct from 'rembourse' then
    select * into o from orders where id = new.order_id;
    if found and o.pay_id like 'WALLET:%' then
      select user_id into v_user from wallet_tx where kind = 'paiement' and ref_type = 'order' and ref_id = o.id order by created_at limit 1;
      v_price := coalesce(new.price, (select price from tiers where id = new.tier_id), 0);
      if v_user is not null and v_price > 0 and not exists (select 1 from wallet_tx where kind = 'remboursement' and ref_type = 'ticket' and ref_id = new.id) then
        perform wallet_move(v_user, 'remboursement', v_price, 'Billet remboursé ' || new.code, 'ticket', new.id);
        perform notify(v_user, 'Remboursement sur votre portefeuille', v_price || ' GNF — billet ' || new.code, '#/compte/portefeuille');
      end if;
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.trg_wallet_ticket_refund() from public, anon, authenticated;
drop trigger if exists tickets_wallet_refund on public.tickets;
create trigger tickets_wallet_refund after update of status on public.tickets for each row execute function public.trg_wallet_ticket_refund();

-- Place de transport remboursée : même principe.
create or replace function public.trg_wallet_trip_refund() returns trigger
language plpgsql security definer set search_path = public as $$
declare x purchases; v_user uuid; v_price bigint;
begin
  if new.status = 'rembourse' and old.status is distinct from 'rembourse' and new.purchase_id is not null then
    select * into x from purchases where id = new.purchase_id;
    if found and x.pay_id like 'WALLET:%' then
      select user_id into v_user from wallet_tx where kind = 'paiement' and ref_type = 'purchase' and ref_id = x.id order by created_at limit 1;
      select price into v_price from trips where id = new.trip_id;
      if v_user is not null and coalesce(v_price, 0) > 0 and not exists (select 1 from wallet_tx where kind = 'remboursement' and ref_type = 'trip_booking' and ref_id = new.id) then
        perform wallet_move(v_user, 'remboursement', v_price, 'Place de transport remboursée ' || new.code, 'trip_booking', new.id);
        perform notify(v_user, 'Remboursement sur votre portefeuille', v_price || ' GNF — billet ' || new.code, '#/compte/portefeuille');
      end if;
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.trg_wallet_trip_refund() from public, anon, authenticated;
drop trigger if exists trip_bookings_wallet_refund on public.trip_bookings;
create trigger trip_bookings_wallet_refund after update of status on public.trip_bookings for each row execute function public.trg_wallet_trip_refund();

/* =====================================================================
   6. RETRAITS (validés par la Direction)
   ===================================================================== */
create or replace function public.wallet_withdraw(p_amount bigint, p_method text, p_phone text) returns text
language plpgsql security definer set search_path = public as $$
declare v_ref text; v_id uuid := gen_random_uuid();
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  if p_method not in ('orange_money', 'mtn_momo') then raise exception 'Choisissez Orange Money ou MTN MoMo'; end if;
  if coalesce(p_phone, '') !~ '^[+0-9 ]{8,20}$' then raise exception 'Numéro de téléphone invalide'; end if;
  if p_amount is null or p_amount < 5000 then raise exception 'Retrait minimum : 5 000 GNF'; end if;
  if exists (select 1 from wallet_withdrawals where user_id = auth.uid() and status = 'en_attente') then raise exception 'Vous avez déjà une demande de retrait en cours'; end if;
  v_ref := 'RET-' || to_char(now(), 'YYMMDD') || '-' || upper(left(replace(v_id::text, '-', ''), 6));
  perform wallet_move(auth.uid(), 'retrait', -p_amount, 'Demande de retrait ' || v_ref, 'withdrawal', v_id);
  insert into wallet_withdrawals (id, ref, user_id, amount, method, phone) values (v_id, v_ref, auth.uid(), p_amount, p_method, trim(p_phone));
  perform notify_staff('paiements', 'Demande de retrait du portefeuille', v_ref || ' — ' || p_amount || ' GNF', '#/admin/portefeuilles');
  return v_ref;
end $$;
grant execute on function public.wallet_withdraw(bigint, text, text) to authenticated;

create or replace function public.admin_withdrawal_decide(p_id uuid, p_status text, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare w wallet_withdrawals;
begin
  if not has_perm('paiements') then raise exception 'Permission « paiements » requise'; end if;
  if p_status not in ('payee', 'rejetee') then raise exception 'Décision invalide'; end if;
  if length(trim(coalesce(p_reason, ''))) < 4 then raise exception 'Motif ou référence du transfert obligatoire'; end if;
  select * into w from wallet_withdrawals where id = p_id for update;
  if not found or w.status <> 'en_attente' then raise exception 'Demande introuvable ou déjà traitée'; end if;
  update wallet_withdrawals set status = p_status, reason = trim(p_reason), decided_at = now(), decided_by = auth.uid() where id = p_id;
  if p_status = 'rejetee' then perform wallet_move(w.user_id, 'retrait_annule', w.amount, 'Retrait refusé ' || w.ref || ' : montant recrédité', 'withdrawal', w.id); end if;
  perform notify(w.user_id, 'Retrait ' || w.ref || case when p_status = 'payee' then ' payé' else ' refusé' end, trim(p_reason), '#/compte/portefeuille');
  perform log_action('Retrait du portefeuille ' || w.ref || ' (' || w.amount || ' GNF) : ' || case when p_status = 'payee' then 'payé' else 'refusé et recrédité' end, p_reason);
end $$;
grant execute on function public.admin_withdrawal_decide(uuid, text, text) to authenticated;

/* =====================================================================
   7. LECTURE
   ===================================================================== */
create or replace function public.my_wallet() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'balance', coalesce((select balance from wallets where user_id = auth.uid()), 0),
    'tx', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at desc) from (select id, kind, amount, balance_after, label, ref_type, ref_id, created_at from wallet_tx where user_id = auth.uid() order by created_at desc limit 60) t), '[]'::jsonb),
    'withdrawals', coalesce((select jsonb_agg(to_jsonb(w) order by w.created_at desc) from (select id, ref, amount, method, phone, status, reason, created_at, decided_at from wallet_withdrawals where user_id = auth.uid() order by created_at desc limit 20) w), '[]'::jsonb))
  where auth.uid() is not null $$;
grant execute on function public.my_wallet() to authenticated;

create or replace function public.admin_wallets() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not has_perm('paiements') then raise exception 'Permission « paiements » requise'; end if;
  return jsonb_build_object(
    'total_balance', coalesce((select sum(balance) from wallets), 0),
    'wallets', (select count(*) from wallets where balance > 0),
    'recharges_30', coalesce((select sum(amount) from wallet_tx where kind = 'recharge' and created_at > now() - interval '30 days'), 0),
    'payments_30', coalesce((select -sum(amount) from wallet_tx where kind = 'paiement' and created_at > now() - interval '30 days'), 0),
    'withdrawals', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'ref', w.ref, 'amount', w.amount, 'method', w.method, 'phone', w.phone, 'status', w.status, 'reason', w.reason,
        'created_at', w.created_at, 'decided_at', w.decided_at, 'user', p.full_name, 'email', p.email, 'balance', (select balance from wallets where user_id = w.user_id)) order by (w.status = 'en_attente') desc, w.created_at desc)
      from wallet_withdrawals w join profiles p on p.id = w.user_id), '[]'::jsonb));
end $$;
grant execute on function public.admin_wallets() to authenticated;


/* =====================================================================
   8. STATISTIQUES : LES RECHARGES DE PORTEFEUILLE NE SONT PAS DES VENTES (sinon comptées deux fois)
   ===================================================================== */
create or replace function public.admin_stats(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare n int := greatest(1, least(coalesce(p_days, 30), 365));
begin
  if not is_staff() then raise exception 'Réservé à l''administration'; end if;
  return jsonb_build_object(
    'days', coalesce((select jsonb_agg(jsonb_build_object('d', d, 'amount', a, 'n', c) order by d) from (
      select g::date as d,
        coalesce((select sum(total) from orders where status = 'confirme' and currency = 'GNF' and confirmed_at >= g and confirmed_at < g + interval '1 day'), 0)
        + coalesce((select sum(amount) from purchases where kind <> 'wallet' and status = 'confirme' and currency = 'GNF' and confirmed_at >= g and confirmed_at < g + interval '1 day'), 0) as a,
        (select count(*) from orders where status = 'confirme' and confirmed_at >= g and confirmed_at < g + interval '1 day') as c
      from generate_series(date_trunc('day', now()) - make_interval(days => n - 1), date_trunc('day', now()), interval '1 day') g) s), '[]'::jsonb),
    'countries', coalesce((select jsonb_agg(jsonb_build_object('country', coalesce(country, '—'), 'events', ev, 'tickets', tk) order by tk desc, ev desc) from (
      select e.country, count(distinct e.id) as ev, (select count(*) from tickets k join events e2 on e2.id = k.event_id where e2.country is not distinct from e.country and k.status <> 'rembourse') as tk
      from events e group by e.country) c), '[]'::jsonb));
end $$;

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
        'other', coalesce((select sum(amount) from purchases where kind <> 'wallet' and status = 'confirme' and currency = 'GNF' and confirmed_at >= g and confirmed_at < g + interval '1 day'), 0),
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
