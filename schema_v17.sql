-- FatiBillets — v17 : Mon compte et Paramètres.
--   Photo de profil, préférences du compte (notifications par type et par canal, heures calmes,
--   ville de départ par défaut, numéros mobile money enregistrés).
-- À exécuter APRÈS v16. Relançable. N'efface et ne modifie aucune donnée existante : uniquement des ajouts.

alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists user_prefs jsonb not null default '{}'::jsonb;

-- Photos de profil : dossier personnel de chaque compte (avatars/<id du compte>/…), 1 Mo maximum, lecture publique.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 1048576, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists avatars_read on storage.objects;
create policy avatars_read on storage.objects for select using (bucket_id = 'avatars');
drop policy if exists avatars_insert on storage.objects;
create policy avatars_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Enregistre (ou retire) la photo du compte connecté : seule une image de son propre dossier est acceptée.
create or replace function public.set_my_avatar(p_url text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  if p_url is not null and p_url <> '' and position('/storage/v1/object/public/avatars/' || auth.uid()::text || '/' in p_url) = 0 then
    raise exception 'Image non autorisée';
  end if;
  update profiles set avatar_url = nullif(p_url, '') where id = auth.uid();
end $$;
grant execute on function public.set_my_avatar(text) to authenticated;

-- Préférences du compte connecté. Seules les clés connues sont gardées, avec des valeurs vérifiées.
create or replace function public.set_user_prefs(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_old jsonb; v jsonb; k text; c text; v_alerts jsonb := '{}'; v_row jsonb; v_w jsonb := '[]'; w jsonb; n int := 0;
  v_email boolean := false; v_sms boolean := false;
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  select coalesce(user_prefs, '{}') into v_old from profiles where id = auth.uid();
  v := v_old;
  if p ? 'alerts' then
    foreach k in array array['achats','rappels','departs','votes','cagnottes','promos'] loop
      v_row := '{}';
      foreach c in array array['sms','whatsapp','email'] loop
        v_row := v_row || jsonb_build_object(c, coalesce((p->'alerts'->k->>c)::boolean, false));
      end loop;
      v_alerts := v_alerts || jsonb_build_object(k, v_row);
      v_email := v_email or (v_row->>'email')::boolean; v_sms := v_sms or (v_row->>'sms')::boolean;
    end loop;
    v := v || jsonb_build_object('alerts', v_alerts);
    -- Compatibilité avec les préférences existantes (notifications dans l'application toujours actives).
    update profiles set notif_prefs = jsonb_build_object('interne', true, 'email', v_email, 'sms', v_sms) where id = auth.uid();
  end if;
  if p ? 'quiet' then v := v || jsonb_build_object('quiet', coalesce((p->>'quiet')::boolean, false)); end if;
  if p ? 'default_city' then v := v || jsonb_build_object('default_city', left(trim(coalesce(p->>'default_city', '')), 60)); end if;
  if p ? 'wallets' then
    for w in select * from jsonb_array_elements(case when jsonb_typeof(p->'wallets') = 'array' then p->'wallets' else '[]' end) loop
      exit when n >= 4;
      if (w->>'kind') in ('om', 'momo') and coalesce(w->>'phone', '') ~ '^[+0-9 ]{8,20}$' then
        v_w := v_w || jsonb_build_array(jsonb_build_object('kind', w->>'kind', 'phone', trim(w->>'phone'), 'default', coalesce((w->>'default')::boolean, false)));
        n := n + 1;
      end if;
    end loop;
    v := v || jsonb_build_object('wallets', v_w);
  end if;
  update profiles set user_prefs = v where id = auth.uid();
  return v;
end $$;
grant execute on function public.set_user_prefs(jsonb) to authenticated;
