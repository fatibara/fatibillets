'use strict';
/* FatiBillets — v26 : guichets des gares et infos pratiques des événements.
   - Guichetier (agent de la compagnie rattaché à une ou plusieurs gares) : écran « Guichet » pour vendre des places
     au comptoir (départ, siège, passager, moyen de paiement), impression immédiate de la carte d'embarquement,
     caisse du jour. La compagnie et ses responsables de gare peuvent aussi l'utiliser.
   - Compagnie : profil « Guichetier » pour ses agents, onglet « Guichets et caisses » (ventes du jour par guichetier,
     par gare et par moyen de paiement).
   - Organisateur : infos pratiques de l'événement (ouverture des portes, entrée, objets interdits, accès, parking,
     mobilité réduite, âge, tenue, programme), affichées sur la page de l'événement et sur les billets.
   Nécessite la base v19. Chargé après modules19.js. */

/* =====================================================================
   1. GUICHET DES GARES
   ===================================================================== */
const PAY_M = { especes: 'Espèces', orange_money: 'Orange Money', mtn_momo: 'MTN MoMo', carte: 'Carte bancaire' };
const isGuichetier = () => typeof AG14 !== 'undefined' && AG14.v && AG14.v.active && AG14.v.kind === 'guichetier';
const v19Err = e => `<div class="card pad"><h2>Fonction indisponible</h2><p class="mut">${esc(e.message)}</p><p class="sm">Si le message parle d'une fonction introuvable, la base <b>v19</b> (supabase/schema_v19.sql) n'est pas encore installée.</p></div>`;
UI.g = UI.g || { trip: null, seats: [] };

VIEWS.guichet = async () => {
  if (!ME) return needLogin();
  let G; try { G = await rpc2('guichet_home'); } catch (e) { return head('Guichet', '') + `<div class="wrap sec">${v19Err(e)}</div>`; }
  const me = G.me || {};
  if (!['owner', 'responsable', 'guichetier'].includes(me.kind)) return denied();
  const T = G.trips || [], t = T.find(x => x.id === UI.g.trip) || null;
  let taken = []; if (t) { try { taken = await rpc2('trip_taken', { p_trip: t.id }); } catch (e) { taken = []; } }
  UI.g.seats = (UI.g.seats || []).filter(n => t && !taken.includes(n) && n <= t.seats);
  const tod = G.today || {}, bm = tod.by_method || {};
  const tripBtn = x => { const free = x.seats - (+x.valid || 0); return `<button type="button" class="g-trip ${t && t.id === x.id ? 'on' : ''}" data-a="gTrip" data-id="${x.id}" ${free <= 0 ? 'disabled' : ''}><span class="g-h"><b>${hFmt(x.departs_at)}</b><small>${dFmt(x.departs_at)}</small></span><span class="g-m"><b>${esc(x.from)} → ${esc(x.to)}</b><small>${esc(x.station || '')}${x.vehicle ? ' · ' + esc(x.vehicle) : ''}${x.plate ? ' · ' + esc(x.plate) : ''}</small></span><span class="g-r"><b>${fmt(x.price, x.currency)}</b><small class="${free <= 3 ? 'low' : ''}">${free > 0 ? free + ' place(s)' : 'Complet'}</small>${x.status === 'embarquement' ? '<em>Embarquement</em>' : ''}${+x.delay_min ? `<em>Retard ${x.delay_min} min</em>` : ''}</span></button>`; };
  const sell = t ? `<div class="cols g-cols"><div class="card pad stack"><div class="row between"><h2 style="margin:0">${esc(t.from)} → ${esc(t.to)} · ${hFmt(t.departs_at)}</h2><button class="btn s ghost" data-a="gTrip" data-id="">← Autres départs</button></div>
      <p class="sm mut" style="margin:0">${dFmt(t.departs_at)} · ${esc(t.station || '')} · ${esc(t.vehicle || '')} ${esc(t.plate || '')} · ${fmt(t.price, t.currency)} la place · ${t.seats - taken.length} place(s) libre(s)</p>
      ${busMap({ ...t, taken, vehicle: { per_row: t.per_row } }, UI.g.seats).replace(/data-a="trSeat"/g, 'data-a="gSeat"')}
      <div class="row sm" style="gap:14px"><span><i class="st-k"></i> Libre</span><span><i class="st-k on"></i> Choisi</span><span><i class="st-k tk"></i> Vendu</span></div></div>
    <form class="card pad stack sticky" data-f="gSell" data-id="${t.id}"><h3 style="margin:0">Encaissement</h3>
      <p class="sm" style="margin:0">${UI.g.seats.length ? 'Siège(s) ' + UI.g.seats.join(', ') : 'Touchez un siège libre sur le plan.'}</p>
      <div class="total"><span>Total à encaisser</span><span>${money(UI.g.seats.length * t.price, t.currency)}</span></div>
      <label class="f">Nom du passager<input name="name" required minlength="3" autocomplete="off"></label><label class="f">Téléphone (facultatif)<input name="phone" inputmode="tel" autocomplete="off"></label>
      <div class="f"><span>Paiement reçu</span><div class="g-pay">${Object.entries(PAY_M).map(([k, l], i) => `<label><input type="radio" name="method" value="${k}" ${i ? '' : 'checked'}><span>${l}</span></label>`).join('')}</div></div>
      <label class="row sm"><input type="checkbox" name="print" checked> Imprimer la carte d'embarquement après l'encaissement</label>
      <button class="btn xl" ${UI.g.seats.length ? '' : 'disabled'}>${ic('cash')} Encaisser et émettre</button>
      <p class="xs mut" style="margin:0">Vérifiez l'argent reçu (ou la confirmation Orange Money / MTN sur votre téléphone) avant de valider : les billets sont émis immédiatement.</p></form></div>`
    : `<div class="card pad"><div class="row between"><h2 style="margin:0">Départs à vendre</h2><button class="btn s ghost" data-a="refresh">Actualiser</button></div>${T.length ? `<div class="g-trips">${T.map(tripBtn).join('')}</div>` : '<p class="sm mut">Aucun départ ouvert à la vente dans les 4 prochains jours pour votre gare.</p>'}</div>`;
  return head('Guichet' + (me.carrier ? ' — ' + esc(me.carrier) : ''), esc([me.name, ...(me.stations || [])].filter(Boolean).join(' · ')) || 'Vente de places au comptoir') + `<div class="wrap sec stack">
    <div class="g-cash"><div><small>Ma caisse aujourd'hui</small><b>${money(tod.amount || 0)}</b><span>${num(tod.count || 0)} vente(s) · ${num(tod.seats || 0)} place(s)</span></div>${Object.entries(PAY_M).filter(([k]) => +bm[k]).map(([k, l]) => `<div><small>${l}</small><b>${money(bm[k])}</b></div>`).join('')}</div>
    ${sell}
    <div class="card pad"><h2>Mes ventes du jour</h2>${(G.sales || []).length ? `<div class="tw"><table><tr><th>Heure</th><th>Trajet</th><th>Passager</th><th class="n">Places</th><th class="n">Montant</th><th>Paiement</th><th></th></tr>${G.sales.map(s => `<tr><td class="sm nowrap">${hFmt(s.at)}</td><td class="sm">${esc(String(s.label || '').replace(/^Transport\s*/, '').replace(/\s*— guichet$/, ''))}</td><td>${esc(s.buyer)}</td><td class="n">${num(s.qty)}</td><td class="n"><b>${money(s.amount, s.currency)}</b></td><td class="sm">${esc(PAY_M[s.method] || 'Espèces')}</td><td class="r nowrap"><button class="btn s ghost" data-a="trPass" data-id="${s.id}">Réimprimer</button></td></tr>`).join('')}</table></div>` : '<p class="sm mut">Aucune vente aujourd\'hui.</p>'}</div></div>`;
};
Object.assign(A, {
  gTrip(el) { UI.g = { trip: el.dataset.id || null, seats: [] }; render().then(() => scrollTo(0, 0)); },
  gSeat(el) { const n = +el.dataset.n, s = UI.g.seats || []; if (s.includes(n)) UI.g.seats = s.filter(x => x !== n); else if (s.length >= 20) return toast('20 places au maximum par vente.'); else UI.g.seats = [...s, n].sort((a, b) => a - b); const keep = {}; document.querySelectorAll('[data-f="gSell"] input:not([type=radio]):not([type=checkbox])').forEach(i => { keep[i.name] = i.value; }); render().then(() => { Object.entries(keep).forEach(([k, v]) => { const i = $(`[data-f="gSell"] [name="${k}"]`); if (i) i.value = v; }); }); },
});
F.gSell = async (f, form) => {
  if (!(UI.g.seats || []).length) throw new Error('Choisissez au moins un siège.');
  const id = await rpc2('station_sell_trip', { p_trip: form.dataset.id, p_seats: UI.g.seats, p_name: f.get('name'), p_phone: f.get('phone'), p_method: f.get('method') });
  const print = !!f.get('print'); UI.g.seats = []; toast('Vente enregistrée, billets émis.'); await render();
  if (print && A.trPass) A.trPass({ dataset: { id } });
};

// Un guichetier arrive directement sur son guichet ; son menu mobile affiche « Guichet ».
const _render20 = render;
render = async function () {
  if (ME && role() === 'scanner' && typeof agentSync === 'function') { await agentSync(); if (isGuichetier() && /^(#\/?|#\/controle)?$/.test(location.hash || '') && !render.__g) { render.__g = true; location.hash = '#/guichet'; return; } }
  return _render20.apply(this, arguments);
};
const _nav20 = nav;
nav = function (p, h) {
  _nav20(p, h);
  const n = $('#nav'); if (!n) return;
  if (isGuichetier()) { const a = n.querySelector('a[href="#/controle"]'); if (a) { a.href = '#/guichet'; a.classList.toggle('on', p[0] === 'guichet'); a.innerHTML = `${ic('cash')}<span class="n-full">Guichet</span><span class="n-short">Guichet</span>`; } }
};

/* ---------- espace transporteur : profil Guichetier et caisses ---------- */
CAR_TABS.splice(CAR_TABS.findIndex(t => t[0] === 'guichet') + 1, 0, ['caisses', 'Guichets et caisses']);
CARV.caisses = async () => {
  const day = UI.cashDay || isoDay(Date.now()); let R;
  try { R = await rpc2('carrier_counter_report', { p_day: day }); } catch (e) { return v19Err(e); }
  const L = R.rows || [], tot = k => L.reduce((a, r) => a + +r[k], 0);
  window.__cash = L;
  return `<div class="stack"><div class="card pad stack"><div class="row between"><div><h2 style="margin:0">Caisses des guichets</h2><p class="sm mut" style="margin:2px 0 0">Ventes au comptoir du ${dFmt(day + 'T12:00')}, par guichetier, gare et moyen de paiement. À rapprocher de l'argent remis par chaque guichetier.</p></div>
    <div class="row"><input class="in" type="date" data-i="cashDay" value="${esc(day)}" max="${isoDay(Date.now())}" style="margin:0;width:auto"><button class="btn s ghost" data-a="cashCsv">Exporter (Excel/CSV)</button><a class="btn s" href="#/guichet">${ic('cash')} Ouvrir le guichet</a></div></div>
    <div class="kpis"><div class="kpi hot"><small>Total encaissé</small><b>${money(tot('amount'))}</b><span class="xs">${num(tot('sales'))} vente(s) · ${num(tot('seats'))} place(s)</span></div>${Object.entries(PAY_M).map(([k, l]) => `<div class="kpi"><small>${l}</small><b>${money(tot(k))}</b></div>`).join('')}</div>
    ${L.length ? `<div class="tw"><table><tr><th>Guichetier</th><th>Gare</th><th class="n">Ventes</th><th class="n">Places</th>${Object.values(PAY_M).map(l => `<th class="n">${l}</th>`).join('')}<th class="n">Total</th></tr>${L.map(r => `<tr><td><b>${esc(r.seller)}</b></td><td class="sm">${esc(r.station)}</td><td class="n">${num(r.sales)}</td><td class="n">${num(r.seats)}</td>${Object.keys(PAY_M).map(k => `<td class="n">${money(r[k])}</td>`).join('')}<td class="n"><b>${money(r.amount)}</b></td></tr>`).join('')}</table></div>` : '<p class="sm mut">Aucune vente au guichet ce jour-là.</p>'}</div>
    <div class="card pad"><h2>Créer un guichet</h2><p class="sm" style="margin:0">Dans l'onglet <a href="#/transporteur/agents">Agents et appareils</a>, créez un compte avec le profil <b>Guichetier</b> et cochez sa ou ses gares. Il se connecte avec son téléphone et arrive directement sur l'écran de vente. Chaque vente est enregistrée à son nom, avec la gare et le moyen de paiement.</p></div></div>`;
};
I.cashDay = v => { UI.cashDay = v; render(); };
A.cashCsv = () => download('caisses-guichets-' + (UI.cashDay || isoDay(Date.now())) + '.csv', [['Guichetier', 'Gare', 'Ventes', 'Places', ...Object.values(PAY_M), 'Total'], ...(window.__cash || []).map(r => [r.seller, r.station, r.sales, r.seats, ...Object.keys(PAY_M).map(k => r[k]), r.amount])]);
const _agents20 = CARV.agents;
CARV.agents = async (D, p) => {
  const h = await _agents20(D, p), cur = UI.agEdit ? null : null;
  return h.replace(/(Responsable de gare — contrôle \+ gestion des départs de sa gare<\/option>)<\/select>/g, (m, a) => a + '<option value="guichetier">Guichetier — vente des places au guichet de sa gare (+ contrôle)</option></select>')
    .replace('Agents de contrôle (', 'Agents de contrôle et guichetiers (').replace('Créer un compte de contrôle', 'Créer un compte (contrôle ou guichet)');
};
// Sélectionne « Guichetier » dans le formulaire de modification quand c'est le profil de l'agent.
const _agEdit20 = A.agEdit;
A.agEdit = el => { const r = _agEdit20(el); setTimeout(async () => { const f = $('[data-f="agentSave"]'); if (!f) return; try { const a = await q(sb.from('carrier_agents').select('kind').eq('profile_id', f.dataset.id).maybeSingle()); if (a && a.kind === 'guichetier') f.elements.kind.value = 'guichetier'; } catch (e) { /* facultatif */ } }, 400); return r; };
// Création d'un guichetier : le compte est créé comme agent, puis passé au profil « guichetier » (base v19).
const _agentNew20 = F.agentNew;
F.agentNew = async (f, form) => {
  if (f.get('kind') !== 'guichetier') return _agentNew20(f, form);
  const r = await fn('carrier-agent', { action: 'create', name: f.get('name'), phone: f.get('phone'), email: f.get('email'), password: f.get('password'), kind: 'agent', station_ids: f.getAll('st') });
  try { await rpc2('carrier_agent_save', { p_id: r.agent_id, p: { kind: 'guichetier' } }); } catch (e) { toast('Compte créé comme agent de contrôle : ' + e.message); }
  form.reset(); modal(`<h2>Compte de guichet créé</h2><p>Transmettez ces informations au guichetier :</p><p>Identifiant : <b class="tk-code">${esc(r.login)}</b><br>Mot de passe : celui que vous venez de saisir.</p><p class="sm mut">Il se connecte sur ${esc(location.origin)} avec « Téléphone » puis arrive directement sur l'écran du guichet.</p><button class="btn" data-a="close">Fermer</button>`); await render();
};

/* =====================================================================
   2. INFOS PRATIQUES DES ÉVÉNEMENTS
   ===================================================================== */
const PR_F = [['doors', 'Ouverture des portes', 'time', ''], ['entrance', 'Entrée / porte', 'text', 'Ex. Porte B'], ['forbidden', 'Objets interdits', 'text', 'Ex. armes, bouteilles en verre, drones'], ['access', 'Accès', 'text', 'Ex. entrée principale, côté corniche'], ['parking', 'Parking', 'text', 'Ex. parking gratuit de 300 places'], ['pmr', 'Accès personnes à mobilité réduite', 'text', 'Ex. porte A, rampe d\'accès'], ['age', 'Âge minimum', 'text', 'Ex. interdit aux moins de 16 ans'], ['dress', 'Tenue', 'text', 'Ex. tenue de soirée exigée']];
async function practicalOf(id) { try { const r = await q(sb.from('events').select('practical').eq('id', id).maybeSingle()); return (r && r.practical) || {}; } catch (e) { return null; } }
const _modifier20 = ORG_R.modifier;
ORG_R.modifier = async () => {
  const h = await _modifier20(), ev = window.__evEdit; if (!ev || !ME || ev.organizer_id !== ME.id) return h;
  const P = await practicalOf(ev.id); if (P === null) return h + `<div class="wrap" style="padding-bottom:34px"><div class="note" style="max-width:900px">Infos pratiques indisponibles : la base <b>v19</b> n'est pas encore installée.</div></div>`;
  const prog = Array.from({ length: 6 }, (_, i) => (P.program || [])[i] || { time: '', label: '' });
  return h + `<div class="wrap" style="padding-bottom:34px"><form class="card pad stack" data-f="evPractical" data-id="${ev.id}" style="max-width:900px"><div><h2 style="margin:0">Infos pratiques</h2><p class="sm mut" style="margin:4px 0 0">Affichées sur la page de l'événement et imprimées sur les billets. Laissez vide ce qui ne s'applique pas.</p></div>
    <div class="g2">${PR_F.map(([k, l, ty, ph]) => `<label class="f">${l}<input name="${k}" type="${ty}" value="${esc(P[k] || '')}" placeholder="${esc(ph)}" maxlength="${ty === 'time' ? 5 : 400}"></label>`).join('')}</div>
    <div><b class="sm">Programme</b><div class="pr-prog">${prog.map(x => `<div class="pr-row"><input class="in" name="pt" type="time" value="${esc(x.time)}"><input class="in" name="pl" maxlength="80" value="${esc(x.label)}" placeholder="Ex. Ouverture des portes, Début du concert…"></div>`).join('')}</div></div>
    <div><button class="btn">Enregistrer les infos pratiques</button></div></form></div>`;
};
F.evPractical = async (f, form) => {
  const p = {}; PR_F.forEach(([k]) => { p[k] = (f.get(k) || '').trim(); });
  const T = f.getAll('pt'), Lb = f.getAll('pl'); p.program = T.map((t, i) => ({ time: t, label: (Lb[i] || '').trim() })).filter(x => x.time && x.label);
  try { await rpc2('set_event_practical', { p_event: form.dataset.id, p }); } catch (e) { throw /function|schema cache/i.test(e.message) ? new Error('La base v19 n\'est pas encore installée.') : e; }
  DATA = null; toast('Infos pratiques enregistrées.'); await render();
};
// Page de l'événement : bloc « Infos pratiques ».
const _ev20 = VIEWS.e;
VIEWS.e = async p => {
  const h = await _ev20(p), ev = evOf(p[1]); const P = PR(ev); if (!Object.keys(P).length) return h;
  const box2 = tkInfos(ev).replace('class="tki"', 'class="tki tki-page"');
  const prog = (P.program || []).length ? `<div class="card pad"><h2>Programme</h2><div class="eb-prog">${P.program.map(x => `<div><b>${esc(x.time)}</b><span>${esc(x.label)}</span></div>`).join('')}</div></div>` : '';
  const block = `<div class="wrap" style="padding-bottom:20px"><div class="cols">${box2 ? `<div class="card pad">${box2}</div>` : ''}${prog}</div></div>`;
  const i = h.indexOf('<button class="btn m-cta"'); return i > 0 ? h.slice(0, i) + block + h.slice(i) : h + block;
};

Object.assign(EN, { 'Guichet': 'Box office', 'Guichets et caisses': 'Box offices and cash', 'Infos pratiques': 'Practical info', 'Programme': 'Programme' });

// boot() est désormais appelé par modules21.js.
