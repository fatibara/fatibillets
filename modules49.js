'use strict';
/* FatiBillets — lot 62.
   1. Barre d'adresse sans chiffres : « fatibillet.com/#/vote/miss-guinee » au lieu de « ?p=vote/…#/vote/1b62e445-… ».
      En interne, les pages continuent de recevoir l'identifiant pendant leur affichage (rien d'autre ne change).
   2. Déconnexion : l'accueil s'ouvre sans l'écran « Commencer / J'ai déjà un compte » (téléphone).
   3. Direction : « Concours et votes » et « Cagnottes » séparés ; images des concours ; la Direction peut modifier,
      masquer ou supprimer un concours d'organisateur (base v44, motif obligatoire, organisateur prévenu).
   Chargé après modules48.js. */

/* =====================================================================
   1. ADRESSES LISIBLES
   ===================================================================== */
const H49_RE = new RegExp('^#/(' + LK46_KINDS + ')/([^/?#]+)(?:/([^/?#]+))?(.*)$', 'i');
const H49 = new Map(); // « vote/miss-guinee » ou « candidat/miss-guinee/awa » → « #/vote/<id> » ou « #/candidat/<id>/<id> »
const h49Clean = s => { let x = s || ''; try { x = decodeURIComponent(x); } catch (e) { /* tel quel */ } return x.trim().toLowerCase().replace(/[^a-z0-9]+$/, ''); };
function h49Parse(h) {
  const m = H49_RE.exec(h || ''); if (!m) return null;
  const kind = m[1].toLowerCase(), a = h49Clean(m[2]), b = m[3] ? h49Clean(m[3]) : '';
  return { kind, a, b, sub: kind === 'candidat' && !!b, raw3: m[3] || '', tail: m[4] || '' };
}
const h49Ids = P => LK46_ID.test(P.a) && (!P.sub || LK46_ID.test(P.b));
const h49Key = P => P.kind + '/' + P.a + (P.sub ? '/' + P.b : '');
const h49Rest = P => (P.sub ? '' : P.raw3 ? '/' + P.raw3 : '') + P.tail;

// Adresse « interne » (avec identifiants), pour le code qui lit l'adresse en dehors d'un affichage.
function hash49() {
  const h = location.hash, P = h49Parse(h); if (!P || h49Ids(P)) return h;
  const hit = H49.get(h49Key(P)); return hit ? hit + h49Rest(P) : h;
}

// Ouverture d'une adresse lisible : identifiant gardé en mémoire, la base n'est interrogée qu'une fois.
lk46Open = async function () {
  const h = location.hash, P = h49Parse(h); if (!P || !READY || h49Ids(P)) return true;
  let hit = H49.get(h49Key(P));
  if (!hit) {
    const app = document.getElementById('app'); app.innerHTML = '<div class="wrap sec"><div class="empty">Chargement…</div></div>';
    const ask = () => sb.rpc('open_link', { p_kind: LK46_T[P.kind], p_slug: P.a, p_sub: P.sub ? P.b : null });
    let r = await ask(); if (r.error && !r.error.code) r = await ask(); // coupure réseau : un deuxième essai
    if (location.hash !== h) return false; // le visiteur est déjà parti ailleurs
    const d = r.data; if (r.error || !d || !d.id) return true; // page « introuvable » habituelle
    hit = '#/' + P.kind + '/' + d.id + (P.sub && d.sub ? '/' + d.sub : '');
    if (!P.sub || d.sub) H49.set(h49Key(P), hit);
    LK46.set(LK46_T[P.kind] + ':' + String(d.id).toLowerCase(), P.a);
    if (P.sub && d.sub) LK46.set('candidat:' + String(d.sub).toLowerCase(), P.b);
  }
  history.replaceState(history.state, '', location.pathname + location.search + hit + h49Rest(P));
  return true;
};

// Après l'affichage : identifiants remplacés par les noms lisibles, « ?p=… » retiré.
let BUSY49 = 0;
async function show49() {
  const h = location.hash, U = '(' + LK46_U + ')';
  const m = new RegExp('^#/(' + LK46_KINDS + ')/' + U + '(?:/' + U + ')?((?:[/?].*)?)$', 'i').exec(h); let disp = '';
  if (m && !LK46_OFF) {
    const k = m[1].toLowerCase(), A = LK46_T[k] + ':' + m[2].toLowerCase(), B = k === 'candidat' && m[3] ? 'candidat:' + m[3].toLowerCase() : '';
    await lk46Load(new Set([A, ...(B ? [B] : [])]));
    const sa = LK46.get(A), sb2 = B ? LK46.get(B) : '';
    if (sa && (!B || sb2)) {
      const key = k + '/' + sa + (B ? '/' + sb2 : '');
      H49.set(key, '#/' + k + '/' + m[2] + (B ? '/' + m[3] : ''));
      disp = '#/' + key + (B ? '' : m[3] ? '/' + m[3] : '') + m[4];
    }
  }
  if (BUSY49 || location.hash !== h) return; // une page est en cours d'affichage : on attend la suivante
  const s = location.search.replace(/^\?/, '').split('&').filter(x => x && !/^p=/.test(x)).join('&');
  const url = location.pathname + (s ? '?' + s : '') + (disp || h);
  if (url !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', url);
}
addr48 = async function () { /* remplacé par show49 : plus de « ?p=… » dans la barre d'adresse */ };

/* =====================================================================
   2. DÉCONNEXION : ACCUEIL SANS L'ÉCRAN DE BIENVENUE
   ===================================================================== */
const OUT49 = 'fb-out49';
const _signout49 = A.signout;
A.signout = function (el) { try { sessionStorage.setItem(OUT49, '1'); } catch (e) { /* navigation privée */ } return _signout49.call(this, el); };
const _home49 = VIEWS[''];
VIEWS[''] = async function (p) {
  const h = await _home49.apply(this, arguments);
  let out = false; try { out = !ME && sessionStorage.getItem(OUT49) === '1'; } catch (e) { /* navigation privée */ }
  return out ? String(h).replace(/<div class="hm-cta hm-m">[\s\S]*?<\/div>/, '') : h;
};

const _render49 = render;
render = async function () {
  if (ME) { try { sessionStorage.removeItem(OUT49); } catch (e) { /* navigation privée */ } }
  BUSY49++;
  try { return await _render49.apply(this, arguments); } finally { BUSY49--; if (!BUSY49) show49().catch(() => { /* adresse inchangée */ }); }
};

/* =====================================================================
   3. DIRECTION : CONCOURS ET CAGNOTTES
   ===================================================================== */
for (let i = ADMIN_TABS.length - 1; i >= 0; i--) if (['activites', 'votes'].includes(ADMIN_TABS[i][0])) ADMIN_TABS.splice(i, 1);
ADMIN_TABS.push(['concours', 'Concours et votes'], ['cagnottes', 'Cagnottes']);
TAB_PERM.concours = 'activites'; TAB_PERM.cagnottes = 'activites';
ADM_ICON.concours = 'vote'; ADM_ICON.cagnottes = 'heart';
try {
  const g = ADM_GROUPS.find(x => x[1].includes('activites'));
  if (g) { g[1].splice(g[1].indexOf('activites'), 1, 'concours', 'cagnottes'); const j = g[1].indexOf('votes'); if (j >= 0) g[1].splice(j, 1); }
} catch (e) { /* menu par défaut */ }
const AV49 = ADMIN_R.votes;
UI.ac49 = UI.ac49 || 'liste'; UI.mot49 = UI.mot49 || {};
// Anciennes adresses : redirigées.
ADMIN_R.activites = async () => { location.hash = '#/admin/concours'; return ''; };
ADMIN_R.votes = async () => { UI.ac49 = 'votes'; location.hash = '#/admin/concours'; return ''; };
const _creer49 = ADMIN_R.creer;
if (_creer49) ADMIN_R.creer = async (...a) => String(await _creer49(...a)).replace('« Tous les votes » et « Votes et cagnottes »', '« Concours et votes » et « Cagnottes »');

const IMG49 = [['image_url', 'Image principale'], ['banner_url', 'Bannière'], ['logo_url', 'Logo']];
const ac49Img = (u, label) => safeUrl(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener" title="${esc(label)}"><img src="${esc(u)}" alt="${esc(label)}" loading="lazy"></a>` : '';
const ac49St = k => k.suspended ? ['Masqué par la Direction', 'red'] : k.published === false ? ['Hors ligne (organisateur)', 'gray'] : cStatus(k);
const ac49Iso = v => { if (!v) return ''; const d = new Date(v); return isNaN(d) ? '' : d.toISOString(); };
const ac49V44 = e => /function|schema|PGRST202|42883/i.test((e && (e.code || e.message)) || '');

async function ac49List() {
  let L, v44 = true;
  try { L = await rpc2('admin_campaigns'); }
  catch (e) {
    if (!ac49V44(e)) throw e; v44 = false;
    L = (await q(sb.from('vote_campaigns').select('id,name,org_name,organizer_id,image_url,banner_url,logo_url,published,suspended,starts_at,ends_at,price,currency,created_at').order('created_at', { ascending: false }))).map(k => ({ ...k, org: k.org_name }));
  }
  return { L, v44 };
}

ADMIN_R.concours = async (D, me) => {
  const id = (location.hash.match(/^#\/admin\/concours\/([0-9a-f-]{36})/i) || [])[1];
  if (id) return ac49Edit(id);
  const sub = UI.ac49 === 'votes' ? 'votes' : 'liste';
  const tabs = `<div class="tabs ac49-t"><a href="#" data-a="ac49Tab" data-v="liste" class="${sub === 'liste' ? 'on' : ''}">${ic('vote')} Concours</a><a href="#" data-a="ac49Tab" data-v="votes" class="${sub === 'votes' ? 'on' : ''}">${ic('list')} Tous les votes</a></div>`;
  if (sub === 'votes') return tabs + await AV49(D, me);
  const [{ L, v44 }, X] = await Promise.all([ac49List(), rpc2('admin_extras').catch(() => null)]);
  window.__ac49L = L; window.__ac49v44 = v44;
  const kpi = X ? `<div class="kpis"><div class="kpi"><small>Concours</small><b>${num(L.length)}</b></div><div class="kpi"><small>Votes confirmés</small><b>${num(X.votes)}</b></div><div class="kpi"><small>Recettes votes</small><b>${money(X.vote_revenue)}</b></div><div class="kpi"><small>Candidatures</small><b>${num(X.applications)}</b></div></div>` : '';
  const card = k => {
    const imgs = IMG49.map(([f, l]) => ac49Img(k[f], l)).join('');
    const facts = [k.org ? esc(k.org) : '', `${dFmt(k.starts_at)} → ${dFmt(k.ends_at)}`, +k.price ? money(k.price, k.currency) + ' le vote' : 'Vote gratuit'].filter(Boolean).join(' · ');
    const nums = v44 ? `${num(k.candidates)} candidat${+k.candidates > 1 ? 's' : ''} · ${num(k.photos)} photo${+k.photos > 1 ? 's' : ''} · ${num(k.votes)} vote${+k.votes > 1 ? 's' : ''}${+k.paid ? ` (${num(k.paid)} paiement${+k.paid > 1 ? 's' : ''})` : ''}` : '';
    return `<div class="ac49-c" data-s="${esc((k.name + ' ' + (k.org || '')).toLowerCase())}">
      <div class="ac49-im">${imgs || `<span class="ac49-no">${ic('vote')}<small>Aucune image</small></span>`}</div>
      <div class="ac49-b"><b>${esc(k.name)}</b><span class="xs mut">${facts}</span><div>${badge(ac49St(k))}</div>${nums ? `<span class="xs mut">${nums}</span>` : ''}</div>
      <div class="ac49-a"><a class="btn s ghost" href="#/vote/${k.id}" target="_blank" rel="noopener">${ic('eye')} Voir</a>
        <a class="btn s" href="#/admin/concours/${k.id}" ${v44 ? '' : 'data-a="ac49Need"'}>${ic('form')} Modifier</a>
        <button type="button" class="btn s ${k.suspended ? 'ok' : 'ghost'}" data-a="ac49Hide" data-id="${k.id}" data-on="${k.suspended ? 0 : 1}">${k.suspended ? 'Remettre en ligne' : 'Masquer'}</button>
        <button type="button" class="btn s danger" data-a="ac49Del" data-id="${k.id}">${ic('trash')} Supprimer</button></div></div>`;
  };
  return `${tabs}<div class="stack">${kpi}<div class="card pad stack"><div class="row between" style="align-items:end;gap:12px;flex-wrap:wrap"><div><h2 style="margin:0">Concours de tous les organisateurs</h2>
    <p class="sm mut" style="margin:2px 0 0">Images envoyées par l'organisateur, état et votes. Toute modification demande un motif : il est gardé dans le journal et l'organisateur est prévenu.</p></div>
    <input class="in ac49-s" data-i="ac49q" placeholder="Rechercher un concours ou un organisateur" aria-label="Rechercher"></div>
    ${v44 ? '' : '<div class="note sm">La base <b>v44</b> (supabase/schema_v44.sql) n\'est pas encore installée : affichage et masquage seulement.</div>'}
    ${L.length ? `<div class="ac49-l">${L.map(card).join('')}</div>` : '<p class="mut sm">Aucun concours.</p>'}</div></div>`;
};
I.ac49q = v => { const s = String(v || '').trim().toLowerCase(); document.querySelectorAll('.ac49-c').forEach(c => { c.hidden = !!s && !c.dataset.s.includes(s); }); };

async function ac49Edit(id) {
  const [k, C, all] = await Promise.all([q(sb.from('vote_campaigns').select('*').eq('id', id).maybeSingle()), q(sb.from('vote_candidates').select('*').eq('campaign_id', id).order('number')), rpc2('admin_campaigns').catch(e => { if (ac49V44(e)) return null; throw e; })]);
  const back = `<a class="btn s ghost" href="#/admin/concours">${ic('chevl')} Tous les concours</a>`;
  if (!k) return `<div class="stack">${back}<div class="card pad"><h2>Concours introuvable</h2><p class="mut">Il a peut-être été supprimé.</p></div></div>`;
  if (!all) return `<div class="stack">${back}<div class="card pad"><h2>Base v44 à installer</h2><p class="mut">Pour modifier un concours d'organisateur, installez d'abord supabase/schema_v44.sql.</p></div></div>`;
  const info = all.find(x => x.id === id) || {}, paid = +info.paid || 0;
  window.__ac49 = { k, C, paid };
  const mot = esc(UI.mot49[id] || '');
  const imgBox = ([f, l]) => `<div class="ac49-img"><b class="sm">${l}</b><div class="pv" ${safeUrl(k[f]) ? `style="background-image:url('${esc(k[f])}')"` : ''}>${safeUrl(k[f]) ? '' : 'Aucune image'}</div>
    <input type="file" name="f_${f}" accept="image/png,image/jpeg,image/webp" aria-label="Nouvelle ${l.toLowerCase()}">${safeUrl(k[f]) ? `<label class="ac49-rm"><input type="checkbox" name="rm_${f}"> Retirer cette image</label>` : ''}</div>`;
  const cand = c => `<div class="ac49-cd"><div class="ph" ${safeUrl(c.photo_url) ? `style="background-image:url('${esc(c.photo_url)}')"` : ''}>${safeUrl(c.photo_url) ? '' : esc(initials(c.name))}</div>
    <div class="bd"><b>${c.number ? `<span class="xs mut">N° ${c.number}</span> ` : ''}${esc(c.name)}</b><span class="xs mut">${esc([c.city, c.profession, c.age ? c.age + ' ans' : ''].filter(Boolean).join(' · '))}</span>${c.withdrawn ? badge(['Retiré', 'gray']) : ''}
    <div class="row"><button type="button" class="btn s ghost" data-a="ac49Cand" data-id="${c.id}">Modifier</button><button type="button" class="btn s danger" data-a="ac49CandDel" data-id="${c.id}" aria-label="Supprimer ${esc(c.name)}">${ic('trash')}</button></div></div></div>`;
  return `<div class="stack">${back}
  <div class="card pad stack"><div class="row between" style="gap:10px;flex-wrap:wrap"><div><h2 style="margin:0">Modifier « ${esc(k.name)} »</h2><p class="sm mut" style="margin:2px 0 0">Organisateur : <b>${esc(k.org_name || '—')}</b> · ${badge(ac49St(k))} · ${num(C.length)} candidat${C.length > 1 ? 's' : ''} · ${num(info.votes || 0)} vote${+info.votes > 1 ? 's' : ''}</p></div><a class="btn s ghost" href="#/vote/${k.id}" target="_blank" rel="noopener">${ic('eye')} Voir la page</a></div>
  <form class="stack" data-f="ac49Save" data-id="${k.id}">
    <label class="f">Motif de la modification <span class="xs mut">(obligatoire : envoyé à l'organisateur et gardé dans le journal)</span><textarea name="reason" required minlength="4" maxlength="500" rows="2" placeholder="Ex. Correction d'une faute dans le titre, image non conforme…">${mot}</textarea></label>
    <div class="g2"><label class="f">Titre du concours<input name="name" required minlength="3" maxlength="150" value="${esc(k.name)}"></label><label class="f">Nom affiché de l'organisateur<input name="org_name" maxlength="120" value="${esc(k.org_name || '')}"></label></div>
    <label class="f">Phrase courte<input name="short_desc" maxlength="200" value="${esc(k.short_desc || '')}"></label>
    <label class="f">Description<textarea name="description" rows="6">${esc(k.description || '')}</textarea></label>
    <div class="g2"><label class="f">Début des votes<input name="starts" type="datetime-local" required value="${isoL(k.starts_at)}"></label><label class="f">Fin des votes<input name="ends" type="datetime-local" required value="${isoL(k.ends_at)}"></label></div>
    <div class="g2"><label class="f">Prix d'un vote (${esc(k.currency || 'GNF')})<input name="price" type="number" min="0" step="1" value="${+k.price || 0}" ${paid ? 'readonly' : ''}>${paid ? '<span class="xs mut">Des votes payés existent : le prix ne peut plus changer.</span>' : ''}</label><label class="f">Votes maximum par achat<input name="max_per_purchase" type="number" min="1" max="10000" value="${k.max_per_purchase || 1000}"></label></div>
    <div class="ac49-imgs">${IMG49.map(imgBox).join('')}</div>
    <div class="row"><button class="btn">Enregistrer les modifications</button></div>
  </form></div>
  <div class="card pad stack"><div class="row between" style="gap:10px;flex-wrap:wrap"><h2 style="margin:0">Candidats (${num(C.length)})</h2><button type="button" class="btn s" data-a="ac49Cand" data-camp="${k.id}">${ic('plus')} Ajouter un candidat</button></div>
    ${C.length ? `<div class="ac49-cs">${C.map(cand).join('')}</div>` : '<p class="mut sm">Aucun candidat.</p>'}</div>
  <div class="card pad stack"><h2 style="margin:0">Masquer ou supprimer</h2>
    <p class="sm mut" style="margin:0">« Masquer » retire le concours du site et ferme les votes ; l'argent et l'historique restent. ${paid ? `<b>Ce concours a ${num(paid)} paiement${paid > 1 ? 's' : ''} : il peut seulement être masqué.</b>` : 'Sans vote payé, il peut aussi être supprimé définitivement.'}</p>
    <div class="row"><button type="button" class="btn ${k.suspended ? 'ok' : 'ghost'}" data-a="ac49Hide" data-id="${k.id}" data-on="${k.suspended ? 0 : 1}">${k.suspended ? 'Remettre en ligne' : 'Masquer le concours'}</button>${paid ? '' : `<button type="button" class="btn danger" data-a="ac49Del" data-id="${k.id}">${ic('trash')} Supprimer définitivement</button>`}</div></div></div>`;
}

F.ac49Save = async (f, form) => {
  const id = form.dataset.id, reason = (f.get('reason') || '').trim();
  if (reason.length < 4) throw new Error('Indiquez le motif de la modification (4 caractères minimum).');
  UI.mot49[id] = reason;
  const p = { name: (f.get('name') || '').trim(), org_name: (f.get('org_name') || '').trim(), short_desc: (f.get('short_desc') || '').trim(), description: f.get('description') || '',
    starts_at: ac49Iso(f.get('starts')), ends_at: ac49Iso(f.get('ends')), price: f.get('price'), max_per_purchase: f.get('max_per_purchase') };
  for (const [k] of IMG49) { const file = f.get('f_' + k); if (file && file.size) p[k] = await uploadImage(file); else if (f.get('rm_' + k)) p[k] = ''; }
  await rpc2('admin_campaign_save', { p_id: id, p, p_reason: reason });
  toast('Concours modifié. L\'organisateur est prévenu.'); await render();
};

const ac49Find = id => (window.__ac49L || []).find(x => x.id === id) || (window.__ac49 && window.__ac49.k.id === id ? { ...window.__ac49.k, paid: window.__ac49.paid } : null);
Object.assign(A, {
  ac49Tab(el) { UI.ac49 = el.dataset.v; render(); },
  ac49Need() { toast('Installez d\'abord la base v44 (supabase/schema_v44.sql).'); },
  ac49Hide(el) {
    const on = el.dataset.on === '1', id = el.dataset.id, k = ac49Find(id) || {};
    askReason(on ? `Masquer « ${k.name || 'ce concours'} » ?` : `Remettre « ${k.name || 'ce concours'} » en ligne ?`, m => act(async () => {
      try { await rpc2('admin_campaign_hide', { p_id: id, p_hide: on, p_reason: m }); }
      catch (e) { if (!ac49V44(e)) throw e; await rpc2('set_suspended', { p_kind: 'vote', p_id: id, p_suspended: on, p_reason: m }); }
      XC = null;
    }, on ? 'Concours masqué : il n\'apparaît plus sur le site.' : 'Concours remis en ligne.'));
  },
  ac49Del(el) {
    const id = el.dataset.id, k = ac49Find(id) || {};
    if (!window.__ac49v44 && !window.__ac49) return A.ac49Need();
    if (+k.paid) return modal(`<h2>Suppression impossible</h2><p>« ${esc(k.name || '')} » a reçu des votes payés (${num(k.paid)} paiement${+k.paid > 1 ? 's' : ''}). Pour garder la trace de l'argent, il ne peut pas être supprimé.</p><p class="sm mut">Utilisez « Masquer » : le concours disparaît du site et les votes sont fermés.</p><div class="row"><button type="button" class="btn" data-a="close">Compris</button></div>`);
    askReason(`Supprimer définitivement « ${k.name || 'ce concours'} » ? Cette action est irréversible.`, m => act(async () => {
      await rpc2('admin_campaign_delete', { p_id: id, p_reason: m }); XC = null;
      if (/^#\/admin\/concours\/./.test(location.hash)) history.replaceState(history.state, '', location.pathname + location.search + '#/admin/concours');
    }, 'Concours supprimé.'));
  },
  ac49Cand(el) {
    const S = window.__ac49; if (!S) return;
    const c = el.dataset.id ? S.C.find(x => x.id === el.dataset.id) : null, camp = S.k.id; if (el.dataset.id && !c) return;
    const v = (k, d = '') => esc(c && c[k] != null ? c[k] : d);
    modal(`<form class="stack" data-f="ac49CandSave" data-camp="${camp}" data-id="${c ? c.id : ''}"><h2 style="margin:0">${c ? 'Modifier ' + esc(c.name) : 'Ajouter un candidat'}</h2>
      <label class="f">Motif <span class="xs mut">(obligatoire, envoyé à l'organisateur)</span><textarea name="reason" required minlength="4" maxlength="500" rows="2">${esc(UI.mot49[camp] || '')}</textarea></label>
      <div class="g2"><label class="f">Nom<input name="name" required minlength="2" maxlength="120" value="${v('name')}"></label><label class="f">Numéro<input name="number" type="number" min="1" max="9999" value="${v('number')}"></label></div>
      <div class="g2"><label class="f">Ville<input name="city" maxlength="80" value="${v('city')}"></label><label class="f">Profession<input name="profession" maxlength="80" value="${v('profession')}"></label></div>
      <div class="g2"><label class="f">Âge<input name="age" type="number" min="1" max="120" value="${v('age')}"></label><label class="f">Réseau social<input name="social" maxlength="200" value="${v('social')}"></label></div>
      <label class="f">Présentation<textarea name="bio" rows="3">${v('bio')}</textarea></label>
      <div class="ac49-img"><b class="sm">Photo</b>${c && safeUrl(c.photo_url) ? `<div class="pv" style="background-image:url('${esc(c.photo_url)}')"></div>` : ''}<input type="file" name="photo" accept="image/png,image/jpeg,image/webp" aria-label="Photo">${c && safeUrl(c.photo_url) ? '<label class="ac49-rm"><input type="checkbox" name="rm_photo"> Retirer la photo</label>' : ''}</div>
      <div class="row"><button class="btn">${c ? 'Enregistrer' : 'Ajouter'}</button><button type="button" class="btn ghost" data-a="close">Annuler</button></div></form>`);
  },
  ac49CandDel(el) {
    const S = window.__ac49, c = S && S.C.find(x => x.id === el.dataset.id); if (!c) return;
    askReason(`Supprimer le candidat « ${c.name} » ?`, m => act(async () => { await rpc2('admin_candidate_delete', { p_id: c.id, p_reason: m }); }, 'Candidat supprimé.'));
  }
});
F.ac49CandSave = async (f, form) => {
  const camp = form.dataset.camp, reason = (f.get('reason') || '').trim();
  if (reason.length < 4) throw new Error('Indiquez le motif (4 caractères minimum).');
  UI.mot49[camp] = reason;
  const p = { campaign_id: camp, id: form.dataset.id || null, name: (f.get('name') || '').trim(), number: f.get('number') || null, city: f.get('city') || '', profession: f.get('profession') || '',
    age: f.get('age') || null, social: f.get('social') || '', bio: f.get('bio') || '' };
  const file = f.get('photo'); if (file && file.size) p.photo_url = await uploadImage(file); else if (f.get('rm_photo')) p.photo_url = '';
  await rpc2('admin_candidate_save', { p, p_reason: reason });
  closeModal(); toast(form.dataset.id ? 'Candidat modifié.' : 'Candidat ajouté.'); await render();
};

ADMIN_R.cagnottes = async () => {
  const [X, P] = await Promise.all([rpc2('admin_extras'), q(sb.from('pots').select('id,name,org_name,image_url,published,suspended,starts_at,ends_at,goal,currency,created_at').order('created_at', { ascending: false })).catch(() => [])]);
  const img = Object.fromEntries(P.map(x => [x.id, x]));
  const card = k => { const x = img[k.id] || {}; return `<div class="ac49-c" data-s="${esc((k.name + ' ' + (k.org || '')).toLowerCase())}">
    <div class="ac49-im">${ac49Img(x.image_url, 'Image de la cagnotte') || `<span class="ac49-no">${ic('heart')}<small>Aucune image</small></span>`}</div>
    <div class="ac49-b"><b>${esc(k.name)}</b><span class="xs mut">${esc(k.org || '')} · fin ${dFmt(k.ends_at)}${+x.goal ? ' · objectif ' + money(x.goal, x.currency) : ''}</span><div>${badge(k.suspended ? ['Suspendue', 'red'] : x.published === false ? ['Hors ligne (organisateur)', 'gray'] : ['Active', 'green'])}</div></div>
    <div class="ac49-a"><a class="btn s ghost" href="#/cagnotte/${k.id}" target="_blank" rel="noopener">${ic('eye')} Voir</a><button class="btn s ${k.suspended ? 'ok' : 'danger'}" data-a="suspend" data-kind="pot" data-id="${k.id}" data-on="${k.suspended ? 0 : 1}">${k.suspended ? 'Rouvrir' : 'Suspendre'}</button></div></div>`; };
  return `<div class="stack"><div class="kpis"><div class="kpi"><small>Cagnottes</small><b>${num(X.pots.length)}</b></div><div class="kpi"><small>Cagnottes collectées</small><b>${money(X.pot_revenue)}</b></div></div>
    <div class="card pad stack"><div class="row between" style="align-items:end;gap:12px;flex-wrap:wrap"><h2 style="margin:0">Cagnottes de tous les organisateurs</h2><input class="in ac49-s" data-i="ac49q" placeholder="Rechercher une cagnotte" aria-label="Rechercher"></div>
    ${X.pots.length ? `<div class="ac49-l">${X.pots.map(card).join('')}</div>` : '<p class="mut sm">Aucune cagnotte.</p>'}</div></div>`;
};

if (typeof EN === 'object') Object.assign(EN, { 'Concours et votes': 'Contests and votes', 'Cagnottes': 'Pots', 'Tous les votes': 'All votes', 'Masquer': 'Hide', 'Remettre en ligne': 'Put back online', 'Masqué par la Direction': 'Hidden by management' });

// boot() est désormais appelé par modules50.js.
