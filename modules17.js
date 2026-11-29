'use strict';
/* FatiBillets — v22 : Mon compte et Paramètres (maquette « Site & application »).
   En-tête : barre du haut, « Mes billets », menu du compte déroulant. Barre du bas sur mobile : Accueil, Billets,
   Transport, Réservations (ou l'espace pro), Compte. Mon compte : tableau de bord, Mes réservations, Mes votes,
   Mes cagnottes, Mes inscriptions, favoris. Paramètres : profil et photo, sécurité, moyens de paiement,
   notifications, préférences, confidentialité, aide, espace professionnel.
   Nécessite la base v17 pour la photo et les préférences (le reste fonctionne sans).
   Chargé après modules16.js. */

Object.assign(ICONS, {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20M6 15h4"/>',
  headset: '<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><rect x="2" y="14" width="5" height="7" rx="2"/><rect x="17" y="14" width="5" height="7" rx="2"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>',
  flag: '<path d="M4 22V4M4 4h13l-2 4 2 4H4"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m3 6 9 7 9-7"/>',
  msg: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  wa: '<path d="M3 21l1.6-4.6A9 9 0 1 1 8 20z"/><path d="M9 9c0 3 3 6 6 6l1.2-1.6-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2z"/>',
  device: '<rect x="2" y="4" width="14" height="11" rx="1.5"/><path d="M6 19h6M9 15v4"/><rect x="17" y="8" width="5" height="12" rx="1"/>',
  data: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  pinr: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
});

/* =====================================================================
   0. OUTILS
   ===================================================================== */
const PREF_DEF = { alerts: { achats: { sms: true, whatsapp: false, email: true }, rappels: { sms: true, whatsapp: false, email: false }, departs: { sms: true, whatsapp: false, email: false }, votes: { sms: false, whatsapp: false, email: false }, cagnottes: { sms: false, whatsapp: false, email: false }, promos: { sms: false, whatsapp: false, email: false } }, quiet: false, default_city: '', wallets: [] };
const prefs17 = () => { const u = (ME && ME.user_prefs) || {}; return { ...PREF_DEF, ...u, alerts: { ...PREF_DEF.alerts, ...(u.alerts || {}) }, wallets: Array.isArray(u.wallets) ? u.wallets : [] }; };
const maskTel = t => { const s = String(t || '').replace(/\s+/g, ''); if (s.length < 6) return esc(t || ''); return esc(s.startsWith('+') ? s.slice(0, 4) + ' ' + s[4] : s[0]) + '•• •• •• ' + esc(s.slice(-2)); };
const firstName = () => (ME && (ME.full_name || ME.email || '').trim().split(/\s+/)[0]) || '';
const av17h = (cls = '') => ME && safeUrl(ME.avatar_url) ? `<span class="av17 ${cls}"><img src="${esc(ME.avatar_url)}" alt=""></span>` : `<span class="av17 ${cls}">${ic('user')}</span>`;
const v17Err = e => /set_user_prefs|set_my_avatar|schema cache|Could not find the function|bucket/i.test(String(e && e.message)) ? new Error('La mise à jour de la base (v17) n\'est pas encore installée.') : e;
const LITE_KEY = 'fatibillets-lite';
const liteOn = () => { try { return localStorage.getItem(LITE_KEY) === '1'; } catch (e) { return false; } };
document.body.classList.toggle('lite', liteOn());
const PRO = () => {
  const r = role(), L = [];
  if (r === 'organisateur') L.push(['#/org', 'Espace organisateur', 'grid'], ['#/scan', 'Scanner les billets', 'cam']);
  if (r === 'transporteur') L.push(['#/transporteur', 'Espace transporteur', 'bus']);
  if (r === 'chauffeur') L.push(['#/chauffeur', 'Mes missions', 'bus']);
  if (['transporteur', 'chauffeur'].includes(r) || (typeof AG14 !== 'undefined' && AG14.v && AG14.v.active)) L.push(['#/controle', 'Contrôle transport', 'cam']);
  if (r === 'scanner' && !(typeof AG14 !== 'undefined' && AG14.v && AG14.v.active)) L.push(['#/scan', 'Scanner les billets', 'cam']);
  if (r === 'vendeur') L.push(['#/vente', 'Vente au guichet', 'cash']);
  if (r === 'admin') L.push(['#/admin', 'Administration', 'shield'], ['#/scan', 'Scanner les billets', 'cam']);
  if (r === 'admin_secondaire') L.push(['#/admin', 'Administration', 'shield']);
  return L;
};

/* =====================================================================
   1. EN-TÊTE ET NAVIGATION
   ===================================================================== */
if (!$('#topbar')) $('header.top').insertAdjacentHTML('beforebegin', '<div id="topbar" class="topbar"><div class="wrap topbar-in"></div></div>');
if (!$('#hdTk')) $('#bell').insertAdjacentHTML('beforebegin', `<a id="hdTk" class="hd-tk" href="#/billets">${ic('ticket')}<span>Mes billets</span></a>`);
function topbarSync() {
  const t = $('#topbar .topbar-in'); if (!t) return; const en = window.FB_LANG === 'en';
  t.innerHTML = `<button type="button" class="tb-l" data-a="langSwitch" data-v="${en ? 'fr' : 'en'}" title="${en ? 'Passer en français' : 'Switch to English'}">${ic('pinr')} Guinée · ${en ? 'English' : 'Français'}</button><span class="tb-r">${isStaff() ? '<a href="#/admin">Administration</a>' : ''}<a href="#/org">Espace organisateur</a><a href="#/transporteur">Espace transporteur</a><a href="#/aide">Aide</a></span>`;
}
function umMenu() {
  const pro = PRO();
  const g1 = [['#/compte', 'grid', 'Tableau de bord'], ['#/billets', 'ticket', 'Mes billets'], ['#/compte/reservations', 'bus', 'Mes réservations'], ['#/compte/votes', 'trophy', 'Mes votes'], ['#/compte/cagnottes', 'heart', 'Mes cagnottes'], ['#/compte/inscriptions', 'form', 'Mes inscriptions']];
  const g2 = [['#/compte/paiements', 'card', 'Moyens de paiement'], ['#/compte/parametres', 'sliders', 'Paramètres'], ['#/compte/aide', 'headset', 'Aide et support']];
  const li = ([u, i, l]) => `<a href="${u}">${ic(i)}<span>${l}</span></a>`;
  return `<div class="um-h">${av17h()}<span><b>${esc(ME.full_name || ME.email || '')}</b><small>${esc(ME.phone || ME.email || '')}</small></span></div>
    <div class="um-g">${g1.map(li).join('')}</div><div class="um-g">${g2.map(li).join('')}</div>
    <div class="um-g">${pro.length ? pro.map(([u, l, i]) => li([u, i, l])).join('') : `<a href="#/compte/pro">${ic('brief')}<span>Espace professionnel</span><em>Pro</em></a>`}</div>
    <div class="um-g"><button type="button" class="um-out" data-a="signout">${ic('logout')}<span>Se déconnecter</span></button></div>`;
}
function hdAuth() {
  const a = $('#auth'); if (!a) return;
  // En haut, sur téléphone comme sur ordinateur, il ne reste que la cloche : le compte et « Mes billets » sont dans le menu.
  a.innerHTML = '';
  const tk = $('#hdTk'); if (tk) tk.hidden = true;
  topbarSync();
}
const _nav17 = nav;
nav = function (p, h) {
  _nav17(p, h);
  if (role() === 'vendeur') { hdAuth(); return; }
  const r = role(), ag = typeof AG14 !== 'undefined' && AG14.v && AG14.v.active;
  const proM = r === 'organisateur' ? ['#/org', 'Espace organisateur', 'Espace', 'grid', ['org']] : r === 'transporteur' ? ['#/transporteur', 'Espace transporteur', 'Espace', 'grid', ['transporteur']]
    : r === 'chauffeur' ? ['#/chauffeur', 'Mes missions', 'Missions', 'grid', ['chauffeur']] : ag ? ['#/controle', 'Contrôle transport', 'Contrôle', 'cam', ['controle']]
    : r === 'scanner' ? ['#/scan', 'Scanner', 'Scanner', 'cam', ['scan']] : isStaff() ? ['#/admin', 'Administration', 'Admin', 'shield', ['admin']] : null;
  const L = [['#/', 'Billetterie', 'Accueil', 'home', '', ['', 'e']], ['#/billets', 'Mes billets', 'Billets', 'ticket', 'm-only', ['billets', 'commande']], ['#/transport', 'Transport', 'Transport', 'bus', '', ['transport', 'voyage', 'colis', 'compagnie']],
    ['#/votes', 'Votes', 'Votes', 'vote', 'd-only', ['votes', 'vote']], ['#/cagnottes', 'Cagnottes', 'Cagnottes', 'heart', 'd-only', ['cagnottes', 'cagnotte']], ['#/inscriptions', 'Inscriptions', 'Inscriptions', 'form', 'd-only', ['inscriptions', 'inscription']],
    proM ? [proM[0], proM[1], proM[2], proM[3], 'm-only', proM[4]] : ['#/compte/reservations', 'Mes réservations', 'Réservations', 'list', 'm-only', ['__res']],
    ['#/billets', 'Mes billets', 'Billets', 'ticket', 'd-only', ['billets', 'commande']],
    ME ? ['#/compte', 'Mon compte', 'Compte', 'user', '', ['compte']] : ['#/connexion', 'Se connecter', 'Compte', 'user', '', ['connexion']]];
  const cur = p[0] === 'compte' && p[1] === 'reservations' ? '__res' : p[0];
  $('#nav').innerHTML = L.map(([u, t, s, i, c, m]) => `<a href="${u}" class="${c || ''} ${m.includes(cur) && !(cur === 'compte' && u !== '#/compte') ? 'on' : ''}">${ic(i)}<span class="n-full">${t}</span><span class="n-short">${s}</span></a>`).join('');
  hdAuth();
};
Object.assign(A, {
  umToggle(el) { const m = el.closest('.um'), on = !m.classList.contains('open'); m.classList.toggle('open', on); el.setAttribute('aria-expanded', on); },
  goSignup() { UI.authTab = 'up'; if (location.hash === '#/connexion') render(); else location.hash = '#/connexion'; },
});
document.addEventListener('click', e => { const m = $('.um.open'); if (m && (!m.contains(e.target) || e.target.closest('.um-menu a'))) { m.classList.remove('open'); const b = m.querySelector('.um-btn'); if (b) b.setAttribute('aria-expanded', 'false'); } });
addEventListener('keydown', e => { if (e.key === 'Escape') { const m = $('.um.open'); if (m) m.classList.remove('open'); } });

/* =====================================================================
   2. CADRE « MON COMPTE »
   ===================================================================== */
const AC_ACT = [['', 'grid', 'Tableau de bord', '#/compte'], ['billets', 'ticket', 'Mes billets', '#/billets'], ['reservations', 'bus', 'Mes réservations', '#/compte/reservations'], ['votes', 'trophy', 'Mes votes', '#/compte/votes'], ['cagnottes', 'heart', 'Mes cagnottes', '#/compte/cagnottes'], ['inscriptions', 'form', 'Mes inscriptions', '#/compte/inscriptions'], ['favoris', 'star', 'Favoris et abonnements', '#/compte/favoris']];
const AC_SET = [['parametres', 'sliders', 'Paramètres', '#/compte/parametres'], ['paiements', 'card', 'Moyens de paiement', '#/compte/paiements'], ['notifications', 'bell', 'Notifications', '#/compte/notifications'], ['aide', 'headset', 'Aide et support', '#/compte/aide']];
const AC_SUB = { profil: 'parametres', securite: 'parametres', preferences: 'parametres', confidentialite: 'parametres', pro: 'parametres', historique: 'paiements' };
const AC_ROOTS = ['', 'billets', 'reservations'];
function acShell(key, title, sub, body, back) {
  const act = AC_SUB[key] || key, li = ([k, i, l, u]) => `<a href="${u}" class="${act === k ? 'on' : ''}">${ic(i)}<span>${l}</span></a>`;
  const crumbs = key === '' ? 'Accueil / <b>Mon compte</b>' : `<a href="#/">Accueil</a> / <a href="#/compte">Mon compte</a> / <b>${esc(title)}</b>`;
  const backTo = back || (AC_SUB[key] === 'parametres' ? '#/compte/parametres' : AC_SUB[key] === 'paiements' ? '#/compte/paiements' : '#/compte');
  return `<div class="ac"><div class="wrap ac-in">
    <div class="ac-head ac-d"><div class="ac-crumbs">${crumbs}</div><h1>${esc(title)}</h1>${sub ? `<p class="mut">${sub}</p>` : ''}</div>
    <div class="ac-mhead ac-m">${AC_ROOTS.includes(key) ? '' : `<a class="ac-back" href="${backTo}" aria-label="Retour">${ic('chevl')}</a>`}<h1>${esc(title)}</h1>${key === '' ? `<a class="ac-back" href="#/compte/parametres" aria-label="Paramètres">${ic('sliders')}</a>` : AC_ROOTS.includes(key) ? '' : '<span class="ac-back ghost"></span>'}</div>
    <div class="ac-grid"><aside class="ac-side ac-d"><div class="ac-who">${av17h()}<span><b>${esc(ME.full_name || '')}</b><small>${esc(ME.phone || ME.email || '')}</small></span></div>
      <small class="ac-gt">Mon activité</small>${AC_ACT.map(li).join('')}<small class="ac-gt">Compte</small>${AC_SET.map(li).join('')}
      ${PRO().length ? `<small class="ac-gt">Espace professionnel</small>${PRO().map(([u, l, i]) => li(['__pro', i, l, u])).join('')}` : ''}
      <button type="button" class="ac-out" data-a="signout">${ic('logout')}<span>Se déconnecter</span></button></aside>
    <div class="ac-main">${body}</div></div></div></div>`;
}
const row17 = (u, i, l, extra = '', cls = '') => `<a class="ac-row ${cls}" href="${u}"><span class="ac-ri">${ic(i)}</span><span class="ac-rl">${l}</span>${extra ? `<span class="ac-rx">${extra}</span>` : ''}${ic('chev')}</a>`;
const group17 = (t, rows) => `<div class="ac-group">${t ? `<small class="ac-gt">${t}</small>` : ''}<div class="ac-list">${rows}</div></div>`;
const empty17 = (t, a) => `<div class="card pad ac-empty"><p class="mut" style="margin:0 0 10px">${t}</p>${a || ''}</div>`;

/* =====================================================================
   3. PAGES DE « MON COMPTE »
   ===================================================================== */
async function acData() {
  const [o, a, t] = await Promise.all([ME ? rpc('my_orders').catch(() => []) : [], rpc2('my_activity').catch(() => ({ purchases: [], applications: [] })), rpc2('my_transport').catch(() => [])]);
  return { orders: o || [], purchases: (a && a.purchases) || [], applications: (a && a.applications) || [], transport: t || [] };
}
const purchaseRow = (p, i) => `<a class="ac-item" href="#/paiement/${p.id}"><span class="ac-ri">${ic(i)}</span><span class="ac-it"><b>${esc(p.label || '')}</b><small>${money(p.amount, p.currency)} · ${dtFmt(p.created_at)}</small></span>${badge(puStatus(p.status))}</a>`;

const AC = {};
AC[''] = async () => {
  const D = await acData(), S = await social(true).catch(() => null), now = Date.now();
  const tk = D.orders.filter(o => o.status === 'confirme').flatMap(o => o.tickets.filter(k => k.status === 'valide' && ts(o.starts_at) > now - DAY).map(k => ({ k, o })));
  const next = D.orders.filter(o => o.status === 'confirme' && ts(o.starts_at) > now - DAY).sort((a, b) => ts(a.starts_at) - ts(b.starts_at)).slice(0, 3);
  const nV = D.purchases.filter(p => p.kind === 'vote' && p.status === 'confirme').length, nC = D.purchases.filter(p => p.kind === 'contribution' && p.status === 'confirme').length;
  const favs = S && DATA ? DATA.events.filter(e => S.favorites.includes(e.id)) : [];
  const pro = PRO();
  const mobile = `<div class="ac-m"><div class="ac-card">${av17h('lg')}<span class="ac-cn"><b>${esc(ME.full_name || '')}</b><small>${esc(ME.phone || ME.email || '')}</small></span><a class="btn s ac-edit" href="#/compte/profil">Modifier</a></div>
    ${group17('Mon activité', AC_ACT.filter(x => x[0]).map(([, i, l, u]) => row17(u, i, l)).join(''))}
    ${pro.length ? group17('Espace professionnel', pro.map(([u, l, i]) => row17(u, i, l, '', 'dark')).join('')) : ''}
    ${group17('Compte et réglages', row17('#/compte/paiements', 'card', 'Moyens de paiement', '', 'gray') + row17('#/compte/notifications', 'bell', 'Notifications', 'Activées', 'gray') + row17('#/compte/parametres', 'sliders', 'Paramètres', '', 'gray') + row17('#/compte/aide', 'headset', 'Aide et support', '', 'gray'))}
    <button type="button" class="ac-logout" data-a="signout">${ic('logout')} Se déconnecter</button></div>`;
  const desk = `<div class="ac-d stack"><div class="ac-hello">${av17h('lg')}<span><small>Bonjour</small><b>${esc(ME.full_name || '')}</b><small>${esc(ME.phone || '')}${ME.email ? ' · ' + esc(ME.email) : ''}</small></span><span class="row"><a class="btn s" href="#/billets">${ic('ticket')} Mes billets</a><a class="btn s ac-ghost" href="#/compte/profil">Modifier le profil</a></span></div>
    <div class="ac-kpis">${[['#/billets', 'ticket', tk.length, 'Billet(s) valable(s)'], ['#/compte/reservations', 'bus', D.transport.length, 'Réservation(s) de transport'], ['#/compte/votes', 'trophy', nV, 'Vote(s)'], ['#/compte/cagnottes', 'heart', nC, 'Contribution(s)'], ['#/compte/inscriptions', 'form', D.applications.length, 'Inscription(s)']].map(([u, i, n, l]) => `<a class="ac-kpi" href="${u}"><span class="ac-ri">${ic(i)}</span><b>${num(n)}</b><small>${l}</small></a>`).join('')}</div>
    <div class="card pad"><div class="row between"><h2 style="margin:0">Mes prochains événements</h2><a class="hm-more" href="#/billets">Tous mes billets ${ic('arrow')}</a></div>${next.length ? `<div class="ac-list flat" style="margin-top:10px">${next.map(o => `<a class="ac-item" href="#/commande/${o.id}"><span class="ac-ri">${ic('cal')}</span><span class="ac-it"><b>${esc(o.event.name)}</b><small>${dFmt(o.starts_at)} · ${hFmt(o.starts_at)} · ${esc(o.event.city || '')}</small></span>${badge([o.tickets.length + ' billet(s)', 'green'])}</a>`).join('')}</div>` : '<p class="sm mut">Aucun événement à venir. <a href="#/">Découvrir les événements</a></p>'}</div>
    ${favs.length ? `<div class="card pad"><h2>Mes favoris</h2><div class="grid">${favs.slice(0, 6).map(evCard).join('')}</div></div>` : ''}</div>`;
  return acShell('', 'Mon compte', 'Vos billets, vos réservations et vos réglages au même endroit.', mobile + desk);
};
AC.reservations = async () => {
  const L = await rpc2('my_transport').catch(() => []);
  return acShell('reservations', 'Mes réservations', 'Vos trajets réservés avec Fati-Transport.', L.length ? `<div class="ac-list flat">${L.map(p => `<a class="ac-item" href="#/paiement/${p.id}"><span class="ac-ri">${ic('bus')}</span><span class="ac-it"><b>${esc(p.label || 'Trajet')}</b><small>${p.departs_at ? 'Départ ' + dFmt(p.departs_at) + ' à ' + hFmt(p.departs_at) + ' · ' : ''}${num(p.seats || 0)} place(s) · ${money(p.amount, p.currency)}</small></span>${badge(puStatus(p.status))}</a>`).join('')}</div><p class="sm mut">Vos billets à QR code de transport se trouvent aussi dans <a href="#/billets">Mes billets</a>.</p>`
    : empty17('Vous n\'avez pas encore réservé de trajet.', `<a class="btn" href="#/transport">${ic('bus')} Réserver un trajet</a>`));
};
const acPurchases = (key, kind, title, sub, i, none, cta) => async () => {
  const D = await acData(), L = D.purchases.filter(p => p.kind === kind);
  return acShell(key, title, sub, L.length ? `<div class="ac-list flat">${L.map(p => purchaseRow(p, i)).join('')}</div>` : empty17(none, cta));
};
AC.votes = acPurchases('votes', 'vote', 'Mes votes', 'Les votes que vous avez payés dans les concours.', 'trophy', 'Vous n\'avez pas encore voté.', `<a class="btn" href="#/votes">${ic('vote')} Voir les concours</a>`);
AC.cagnottes = acPurchases('cagnottes', 'contribution', 'Mes cagnottes', 'Vos contributions aux cagnottes.', 'heart', 'Vous n\'avez pas encore contribué à une cagnotte.', `<a class="btn" href="#/cagnottes">${ic('heart')} Voir les cagnottes</a>`);
AC.inscriptions = async () => {
  const D = await acData();
  return acShell('inscriptions', 'Mes inscriptions', 'Vos candidatures et inscriptions en ligne.', D.applications.length ? `<div class="ac-list flat">${D.applications.map(x => `<div class="ac-item"><span class="ac-ri">${ic('form')}</span><span class="ac-it"><b>${esc(x.title)}</b><small>${esc(x.number)} · ${dtFmt(x.created_at)}</small></span>${badge(aStatus(x.status))}</div>`).join('')}</div>` : empty17('Vous n\'avez envoyé aucune inscription.', `<a class="btn" href="#/inscriptions">${ic('form')} Voir les inscriptions</a>`));
};
AC.favoris = async () => {
  const S = await social(true).catch(() => null), D = await loadData(), favs = S ? D.events.filter(e => S.favorites.includes(e.id)) : [];
  return acShell('favoris', 'Favoris et abonnements', 'Vos événements favoris, les organisateurs suivis et vos avis.', `<div class="stack"><div class="card pad"><h2>Mes favoris</h2>${favs.length ? `<div class="grid">${favs.map(evCard).join('')}</div>` : '<p class="sm mut">Ajoutez des événements à vos favoris depuis leur page.</p>'}</div>
  <div class="card pad"><h2>Organisateurs suivis</h2>${S && S.follows.length ? S.follows.map(o => `<div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line)"><a href="#/organisateur/${o.id}"><b>${esc(o.name)}</b></a><button class="btn s ghost" data-a="follow" data-id="${o.id}">Ne plus suivre</button></div>`).join('') : '<p class="sm mut">Vous ne suivez aucun organisateur.</p>'}</div>
  <div class="card pad"><h2>Mes avis</h2>${S && S.reviews.length ? S.reviews.map(r => `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><a href="#/e/${r.event_id}"><b>${esc(r.event)}</b></a> <span class="stars">${stars(r.rating)}</span>${r.hidden ? ' ' + badge(['Masqué par la modération', 'gray']) : ''}${r.comment ? `<div class="sm">${esc(r.comment)}</div>` : ''}</div>`).join('') : '<p class="sm mut">Aucun avis publié.</p>'}</div></div>`);
};

/* ---------- sections des paramètres (une carte chacune) ---------- */
const sw17f = (name, on, dis) => `<label class="sw17"><input type="checkbox" name="${name}" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''}><i></i></label>`;
const setRow17 = (title, sub, right) => `<div class="set-row"><span><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="set-r">${right}</span></div>`;
const card17 = (id, title, sub, body) => `<section class="card pad set-card" id="ac-${id}"><h2>${title}</h2>${sub ? `<p class="mut set-sub">${sub}</p>` : ''}${body}</section>`;
const SEC = {};
SEC.profil = () => { const parts = (ME.full_name || '').trim().split(/\s+/), fn = parts.shift() || '', ln = parts.join(' ');
  return card17('profil', 'Profil', 'Ces informations apparaissent sur vos billets et vos reçus.', `<div class="pf17">${av17h('xl')}<label class="btn s ghost">Changer la photo<input type="file" accept="image/jpeg,image/png,image/webp" data-ch="acPhoto" hidden></label>${ME.avatar_url ? '<button type="button" class="link sm" data-a="acPhotoDel">Supprimer</button>' : ''}</div>
  <form class="set-form" data-f="acProfile"><div class="g3"><label class="f">Prénom<input name="fn" required value="${esc(fn)}" placeholder="Votre prénom" autocomplete="given-name"></label><label class="f">Nom<input name="ln" value="${esc(ln)}" placeholder="Votre nom" autocomplete="family-name"></label><label class="f">Téléphone<input name="phone" required pattern="[+0-9 ]{8,}" inputmode="tel" value="${esc(ME.phone || '')}" placeholder="+224 6XX XX XX XX" autocomplete="tel"></label>
  <label class="f">Adresse e-mail<input value="${esc(ME.email || '')}" disabled title="Pour changer d'adresse e-mail, contactez le support."></label><label class="f">Ville<input name="city" list="acCities" value="${esc(ME.city || '')}" placeholder="Conakry"></label><label class="f">Date de naissance<input name="birth_date" type="date" value="${esc(ME.birth_date || '')}"></label></div>
  <datalist id="acCities">${(TR_CITIES || LINE_EX.flat()).filter((c, i, a) => a.indexOf(c) === i).map(c => `<option value="${esc(c)}">`).join('')}</datalist>
  <div class="set-act"><button type="reset" class="link">Annuler</button><button class="btn">Enregistrer</button></div></form>`); };
SEC.securite = () => card17('securite', 'Sécurité', 'Protégez votre compte.', `${setRow17('Mot de passe', 'Pour vous connecter sur le site et l\'application.', '<button type="button" class="btn s ghost" data-a="acPwd">Modifier</button>')}
  <div id="acPwdBox"></div>
  <div class="set-row col"><b>Appareils connectés</b><div class="dev17"><span class="ac-ri">${ic('device')}</span><span><b>Ce navigateur</b><small>Connecté maintenant</small></span>${badge(['Actuel', 'green'])}</div>
  <div class="row between"><small class="mut">Vous avez perdu un téléphone ou utilisé un appareil partagé ?</small><button type="button" class="btn s ghost" data-a="acOthers">Déconnecter mes autres appareils</button></div></div>`);
SEC.paiements = () => { const W = prefs17().wallets, K = { om: 'Orange Money', momo: 'MTN MoMo' };
  return card17('paiements', 'Moyens de paiement', 'Vos numéros mobile money enregistrés.', `<div class="wal17">${W.length ? W.map((w, i) => `<div class="wal-row"><span class="ac-ri dark">${ic('phone')}</span><span class="wal-t"><b>${K[w.kind] || ''}</b><small>${maskTel(w.phone)}</small></span>${w.default ? '<span class="pill17">Par défaut</span>' : `<button type="button" class="link sm" data-a="acWDef" data-i="${i}">Définir par défaut</button>`}<button type="button" class="link sm" data-a="acWDel" data-i="${i}">Retirer</button></div>`).join('') : '<p class="sm mut">Aucun numéro enregistré.</p>'}
  <div class="wal-row"><span class="ac-ri">${ic('card')}</span><span class="wal-t"><b>Carte bancaire</b><small>Saisie sur la page de paiement sécurisée, jamais enregistrée par FatiBillets</small></span></div></div>
  <button type="button" class="add17" data-a="acWAdd">${ic('plus')} Ajouter un moyen de paiement</button>
  <small class="ac-gt">Moyens acceptés</small><div class="chips17"><span>Orange Money</span><span>MTN MoMo</span><span>Carte bancaire</span></div>
  ${setRow17('Historique et reçus', 'Tous vos paiements et leurs reçus.', `<a class="btn s ghost" href="#/compte/historique">Voir</a>`)}
  <p class="xs mut">${ic('phone')} Chaque paiement mobile money se confirme sur votre téléphone.</p>`); };
const AL = [['achats', 'ticket', 'Achats et billets'], ['rappels', 'clock', 'Rappels d\'événements'], ['departs', 'bus', 'Départs et retards'], ['votes', 'trophy', 'Résultats des votes'], ['cagnottes', 'heart', 'Suivi des cagnottes'], ['promos', 'star', 'Offres et promotions']];
SEC.notifications = () => { const P = prefs17();
  return card17('notifications', 'Notifications', 'Choisissez comment FatiBillets vous prévient.', `<form data-f="acNotif"><div class="nt17"><div class="nt-h"><span>Alerte</span><span>Appli</span><span>SMS</span><span>WhatsApp</span><span>E-mail</span></div>
  ${AL.map(([k, i, l]) => `<div class="nt-r"><span class="nt-l"><span class="ac-ri">${ic(i)}</span>${l}</span><span><input type="checkbox" checked disabled title="Toujours actif dans l'application"></span>${['sms', 'whatsapp', 'email'].map(c => `<span><input type="checkbox" name="${k}.${c}" ${P.alerts[k] && P.alerts[k][c] ? 'checked' : ''} aria-label="${l} par ${c}"></span>`).join('')}</div>`).join('')}</div>
  ${setRow17('Heures calmes', 'Aucune notification de 22:00 à 07:00, sauf billets et départs.', sw17f('quiet', P.quiet))}
  <p class="xs mut">Les notifications dans l'application (cloche) sont toujours actives. L'envoi par SMS, WhatsApp et e-mail démarrera dès que FATIGLOBAL aura branché son service d'envoi : vos choix seront alors appliqués.</p>
  <div class="set-act"><a class="link" href="#/notifications">Voir mes notifications</a><button class="btn">Enregistrer</button></div></form>`); };
SEC.preferences = () => { const P = prefs17(), en = window.FB_LANG === 'en';
  return card17('preferences', 'Préférences', 'Langue, affichage et ville par défaut.', `${setRow17('Langue', 'Langue du site et de l\'application.', `<select class="in" data-i="acLang"><option value="fr" ${en ? '' : 'selected'}>Français</option><option value="en" ${en ? 'selected' : ''}>English</option></select>`)}
  ${setRow17('Économie de données', 'Images allégées sur ce téléphone (utile sur réseau mobile).', `<label class="sw17"><input type="checkbox" data-ch="acLite" ${liteOn() ? 'checked' : ''}><i></i></label>`)}
  <form data-f="acCity">${setRow17('Ville de départ par défaut', 'Pré-remplie dans vos recherches de trajets.', `<span class="row" style="gap:6px"><input class="in" name="city" list="acCities2" value="${esc(P.default_city || '')}" placeholder="Conakry" style="max-width:170px;margin:0"><button class="btn s">OK</button></span>`)}<datalist id="acCities2">${(TR_CITIES || LINE_EX.flat()).filter((c, i, a) => a.indexOf(c) === i).map(c => `<option value="${esc(c)}">`).join('')}</datalist></form>`); };
SEC.confidentialite = () => card17('confidentialite', 'Confidentialité', 'Vos données vous appartiennent.', `${setRow17('Télécharger mes données', 'Recevez tout de suite une copie de vos informations et de vos achats (fichier).', `<button type="button" class="btn s ghost" data-a="acExport">${ic('download')} Télécharger</button>`)}
  ${setRow17('Conditions d\'utilisation', '', '<a class="btn s ghost" href="#/page/conditions-utilisation">Lire</a>')}${setRow17('Politique de confidentialité', '', '<a class="btn s ghost" href="#/page/confidentialite">Lire</a>')}
  ${setRow17('<span class="red17">Supprimer mon compte</span>', 'Demande traitée par l\'équipe FATIGLOBAL. Vos billets à venir restent valables jusqu\'à leur date.', `<button type="button" class="btn s ghost red17b" data-a="acDelete">${ic('trash')} Demander la suppression</button>`)}`);

AC.profil = async () => acShell('profil', 'Informations personnelles', '', SEC.profil());
AC.securite = async () => acShell('securite', 'Sécurité', '', SEC.securite());
AC.paiements = async () => acShell('paiements', 'Moyens de paiement', 'Choisissez le moyen utilisé par défaut pour vos achats.', SEC.paiements());
AC.notifications = async () => acShell('notifications', 'Notifications', '', SEC.notifications());
AC.preferences = async () => acShell('preferences', 'Préférences', '', SEC.preferences());
AC.confidentialite = async () => acShell('confidentialite', 'Confidentialité et légal', '', SEC.confidentialite());
AC.historique = async () => {
  const D = await acData();
  const L = [...D.orders.map(o => ({ at: o.created_at, u: '#/commande/' + o.id, i: 'ticket', l: o.event.name, a: o.total, c: o.currency, b: oStatus(o.status) })), ...D.purchases.map(p => ({ at: p.created_at, u: '#/paiement/' + p.id, i: { vote: 'trophy', contribution: 'heart', transport: 'bus', application: 'form' }[p.kind] || 'cash', l: p.label, a: p.amount, c: p.currency, b: puStatus(p.status) }))].sort((x, y) => ts(y.at) - ts(x.at));
  return acShell('historique', 'Historique et reçus', 'Tous vos paiements. Ouvrez une ligne pour voir le reçu ou le billet.', L.length ? `<div class="ac-list flat">${L.map(x => `<a class="ac-item" href="${x.u}"><span class="ac-ri">${ic(x.i)}</span><span class="ac-it"><b>${esc(x.l || '')}</b><small>${money(x.a, x.c)} · ${dtFmt(x.at)}</small></span>${badge(x.b)}</a>`).join('')}</div>` : empty17('Aucun paiement pour le moment.'));
};
AC.aide = async () => {
  let until = null; if (role() === 'organisateur') { try { until = await rpc2('my_assistance'); } catch (e) { /* base pas à jour */ } }
  const remote = role() === 'organisateur' ? `<div class="card pad stack"><h2>Assistance à distance</h2>${until ? `<div class="note">L'équipe FATIGLOBAL peut consulter votre espace, en lecture seule, jusqu'au <b>${dtFmt(until)}</b>.</div><div><button class="btn s danger" data-a="revokeAssist">Retirer l'autorisation</button></div>` : `<p class="sm mut" style="margin:0">Autorisez temporairement FATIGLOBAL à consulter votre espace pour vous aider. Aucun mot de passe n'est partagé, l'accès est en lecture seule et chaque consultation est enregistrée.</p><form class="row" data-f="grantAssist"><select class="in" name="hours" style="width:auto;margin:0"><option value="1">Pendant 1 heure</option><option value="4">Pendant 4 heures</option><option value="24">Pendant 24 heures</option></select><button class="btn s">Autoriser</button></form>`}</div>` : '';
  return acShell('aide', 'Aide et support', 'Une question, un problème de paiement ou de billet ?', `<div class="stack">${group17('', row17('#/aide', 'help', 'Centre d\'aide') + row17('#/assistance', 'headset', 'Contacter le support', 'Dossier suivi') + row17('#/assistance', 'flag', 'Signaler un problème') + row17('#/contact', 'mail', 'Nous écrire'))}${remote}</div>`);
};
AC.pro = async () => {
  const pro = PRO(), orgReq = ME.org_requested, carReq = !!ME.carrier_request;
  return acShell('pro', 'Espace professionnel', 'Organisateurs, transporteurs, logisticiens.', pro.length ? group17('Mes espaces', pro.map(([u, l, i]) => row17(u, i, l, '', 'dark')).join(''))
    : group17('', row17('#/org', 'brief', 'Devenir organisateur<small>Vendre des billets, gérer des votes et des cagnottes</small>', orgReq ? 'En examen' : '', 'dark') + row17('#/transporteur', 'bus', 'Devenir transporteur<small>Vendre des places de bus et minibus, gérer des colis</small>', carReq ? 'En examen' : '', 'dark')));
};
AC.parametres = async () => {
  const P = prefs17();
  const list = `<div class="ac-m"><label class="ac-search">${ic('search')}<input data-i="acSearch" placeholder="Rechercher un réglage"></label>
    ${group17('Compte', row17('#/compte/profil', 'user', 'Informations personnelles<small>Nom, photo, date de naissance</small>') + row17('#/compte/profil', 'phone', 'Téléphone', maskTel(ME.phone)) + row17('#/compte/profil', 'mail', 'Adresse e-mail', ME.email ? '' : 'Ajouter') + row17('#/compte/profil', 'pinr', 'Ville', esc(ME.city || '')))}
    ${group17('Sécurité', row17('#/compte/securite', 'lock', 'Mot de passe', 'Modifier') + row17('#/compte/securite', 'device', 'Appareils connectés'))}
    ${group17('Paiements', row17('#/compte/paiements', 'card', 'Moyens de paiement', '', 'gray') + row17('#/compte/historique', 'list', 'Historique et reçus', '', 'gray'))}
    ${group17('Notifications', row17('#/compte/notifications', 'bell', 'Notifications', [Object.values(P.alerts).some(a => a.sms) && 'SMS', Object.values(P.alerts).some(a => a.email) && 'E-mail'].filter(Boolean).join(', ') || 'Appli', 'gray'))}
    ${group17('Préférences', row17('#/compte/preferences', 'globe', 'Langue', window.FB_LANG === 'en' ? 'English' : 'Français', 'gray') + row17('#/compte/preferences', 'data', 'Économie de données', liteOn() ? 'Activée' : 'Désactivée', 'gray') + row17('#/compte/preferences', 'bus', 'Ville de départ par défaut', esc(P.default_city || ''), 'gray'))}
    ${group17('Espace professionnel', PRO().length ? PRO().map(([u, l, i]) => row17(u, i, l, '', 'dark')).join('') : row17('#/org', 'brief', 'Devenir organisateur<small>Vendre des billets, gérer des votes</small>', '', 'dark') + row17('#/transporteur', 'bus', 'Devenir transporteur<small>Vendre des places de bus et minibus</small>', '', 'dark'))}
    ${group17('Aide', row17('#/aide', 'help', 'Centre d\'aide', '', 'gray') + row17('#/assistance', 'headset', 'Contacter le support', '', 'gray') + row17('#/assistance', 'flag', 'Signaler un problème', '', 'gray'))}
    ${group17('Confidentialité et légal', row17('#/page/conditions-utilisation', 'form', 'Conditions d\'utilisation', '', 'gray') + row17('#/page/confidentialite', 'shield', 'Politique de confidentialité', '', 'gray') + `<button type="button" class="ac-row" data-a="acExport"><span class="ac-ri gray">${ic('download')}</span><span class="ac-rl">Télécharger mes données</span>${ic('chev')}</button><button type="button" class="ac-row red" data-a="acDelete"><span class="ac-ri">${ic('trash')}</span><span class="ac-rl">Supprimer mon compte</span>${ic('chev')}</button>`)}
    <button type="button" class="ac-logout boxed" data-a="signout">${ic('logout')} Se déconnecter</button><p class="xs mut" style="text-align:center">FatiBillets · version web 22</p></div>`;
  const desk = `<div class="ac-d stack"><div class="set-tabs">${[['profil', 'Profil'], ['securite', 'Sécurité'], ['paiements', 'Paiements'], ['notifications', 'Notifications'], ['preferences', 'Préférences'], ['confidentialite', 'Confidentialité']].map(([k, l], i) => `<a href="#" class="${i ? '' : 'on'}" data-a="acJump" data-v="${k}">${l}</a>`).join('')}</div>
    ${SEC.profil()}${SEC.securite()}${SEC.paiements()}${SEC.notifications()}${SEC.preferences()}${SEC.confidentialite()}</div>`;
  return acShell('parametres', 'Paramètres', 'Gérez votre profil, votre sécurité, vos paiements et vos préférences.', list + desk);
};

const _compte17 = VIEWS.compte;
VIEWS.compte = async p => {
  if (!ME) return needLogin();
  const k = p[1] || '';
  return AC[k] ? AC[k](p) : (k ? vNotFound() : _compte17(p));
};
const _billets17 = VIEWS.billets;
VIEWS.billets = async p => {
  const h = await _billets17(p); if (!ME) return h;
  return acShell('billets', 'Mes billets', 'Vos commandes et billets à QR code. Un billet payé n\'est jamais supprimé.', h.replace(/^\s*<div class="pagehead">[\s\S]*?<\/div><\/div>/, ''));
};

/* =====================================================================
   4. ACTIONS
   ===================================================================== */
async function savePrefs(patch, msg) {
  try { const v = await rpc2('set_user_prefs', { p: patch }); ME.user_prefs = v; if (msg) toast(msg); } catch (e) { throw v17Err(e); }
}
Object.assign(F, {
  async acProfile(f) {
    const name = [f.get('fn').trim(), f.get('ln').trim()].filter(Boolean).join(' ');
    await rpc2('update_my_profile', { p: { full_name: name, phone: f.get('phone'), birth_date: f.get('birth_date'), city: f.get('city'), country: ME.country || '' } });
    await loadMe(); toast('Profil enregistré.'); await render();
  },
  async acNotif(f) {
    const alerts = {}; AL.forEach(([k]) => { alerts[k] = { sms: !!f.get(k + '.sms'), whatsapp: !!f.get(k + '.whatsapp'), email: !!f.get(k + '.email') }; });
    await savePrefs({ alerts, quiet: !!f.get('quiet') }, 'Préférences de notification enregistrées.');
  },
  async acCity(f) { const c = f.get('city').trim(); await savePrefs({ default_city: c }, c ? 'Ville par défaut : ' + c : 'Ville par défaut retirée.'); if (c && UI.tr) UI.tr.from = c; },
  async acWallet(f) {
    const W = prefs17().wallets.slice(), d = !!f.get('default') || !W.length;
    if (W.length >= 4) throw new Error('4 numéros au maximum.');
    W.forEach(w => { if (d) w.default = false; }); W.push({ kind: f.get('kind'), phone: f.get('phone').trim(), default: d });
    await savePrefs({ wallets: W }, 'Moyen de paiement ajouté.'); closeModal(); await render();
  },
  async acPwd2(f, form) { await F.password(f, form); $('#acPwdBox').innerHTML = ''; },
  async acDel(f) {
    const n = await rpc2('open_ticket', { p_subject: 'Demande de suppression de compte', p_body: 'Je demande la suppression de mon compte FatiBillets (' + (ME.email || ME.phone || '') + ').\nMotif : ' + (f.get('why') || 'non précisé') });
    closeModal(); toast('Demande ' + n + ' envoyée. L\'équipe FATIGLOBAL vous répondra dans vos dossiers d\'assistance.'); location.hash = '#/assistance';
  },
});
Object.assign(A, {
  acJump(el) { document.querySelectorAll('.set-tabs a').forEach(a => a.classList.toggle('on', a === el)); const s = $('#ac-' + el.dataset.v); if (s) scrollTo({ top: s.getBoundingClientRect().top + scrollY - 84, behavior: 'smooth' }); },
  acPwd() { const b = $('#acPwdBox'); if (!b) return; b.innerHTML = b.innerHTML ? '' : `<form class="set-form card17in" data-f="acPwd2"><div class="g3"><label class="f">Mot de passe actuel<input name="current" type="password" required autocomplete="current-password"></label><label class="f">Nouveau mot de passe<input name="next" type="password" required minlength="8" autocomplete="new-password"></label><label class="f">Répéter le nouveau<input name="again" type="password" required minlength="8" autocomplete="new-password"></label></div><div class="set-act"><button type="button" class="link" data-a="acPwd">Annuler</button><button class="btn s">Modifier le mot de passe</button></div></form>`; },
  acOthers() { modal(`<h2>Déconnecter vos autres appareils ?</h2><p>Tous les autres téléphones et navigateurs connectés à votre compte devront se reconnecter. Ce navigateur reste connecté.</p><div class="row"><button class="btn" style="flex:1" data-a="acOthersGo">Déconnecter les autres</button><button class="btn ghost" data-a="close">Annuler</button></div>`); },
  async acOthersGo() { try { const { error } = await sb.auth.signOut({ scope: 'others' }); if (error) throw error; closeModal(); toast('Vos autres appareils ont été déconnectés.'); } catch (e) { toast(e.message || 'Opération impossible.'); } },
  acWAdd() { modal(`<h2>Ajouter un moyen de paiement</h2><form class="stack" data-f="acWallet"><label class="f">Moyen<select name="kind"><option value="om">Orange Money</option><option value="momo">MTN MoMo</option></select></label><label class="f">Numéro<input name="phone" required pattern="[+0-9 ]{8,20}" inputmode="tel" value="${esc(ME.phone || '')}" placeholder="+224 6XX XX XX XX"></label><label class="row sm"><input type="checkbox" name="default"> Utiliser par défaut</label><p class="xs mut" style="margin:0">Les cartes bancaires ne sont jamais enregistrées : elles se saisissent sur la page de paiement sécurisée.</p><div class="row"><button class="btn" style="flex:1">Ajouter</button><button type="button" class="btn ghost" data-a="close">Annuler</button></div></form>`); },
  async acWDef(el) { const W = prefs17().wallets.map((w, i) => ({ ...w, default: i === +el.dataset.i })); try { await savePrefs({ wallets: W }, 'Moyen par défaut modifié.'); await render(); } catch (e) { toast(e.message); } },
  acWDel(el) { const w = prefs17().wallets[+el.dataset.i]; if (!w) return; modal(`<h2>Retirer ce numéro ?</h2><p>${w.kind === 'om' ? 'Orange Money' : 'MTN MoMo'} · ${maskTel(w.phone)}<br><span class="sm mut">Vous pourrez l'ajouter à nouveau plus tard.</span></p><div class="row"><button class="btn" style="flex:1" data-a="acWDelGo" data-i="${el.dataset.i}">Retirer</button><button class="btn ghost" data-a="close">Annuler</button></div>`); },
  async acWDelGo(el) { const W = prefs17().wallets.filter((_, i) => i !== +el.dataset.i); if (W.length && !W.some(w => w.default)) W[0].default = true; try { await savePrefs({ wallets: W }, 'Numéro retiré.'); closeModal(); await render(); } catch (e) { toast(e.message); } },
  async acPhotoDel() { try { await rpc2('set_my_avatar', { p_url: null }); await loadMe(); toast('Photo retirée.'); await render(); } catch (e) { toast(v17Err(e).message); } },
  async acExport(el) {
    if (el) el.disabled = true;
    try {
      const [o, a, t, n, s] = await Promise.all([rpc('my_orders').catch(() => []), rpc2('my_activity').catch(() => null), rpc2('my_transport').catch(() => []), rpc2('my_notifications').catch(() => null), social(true).catch(() => null)]);
      const data = { exporte_le: new Date().toISOString(), profil: { nom: ME.full_name, email: ME.email, telephone: ME.phone, ville: ME.city, pays: ME.country, date_de_naissance: ME.birth_date, role: ROLE_L[ME.role], preferences: ME.user_prefs || {} }, commandes_de_billets: o, votes_contributions_inscriptions: a, reservations_de_transport: t, notifications: n && n.list, favoris_et_abonnements: s };
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })), x = document.createElement('a');
      x.href = url; x.download = 'fatibillets-mes-donnees-' + isoDay(Date.now()) + '.json'; document.body.appendChild(x); x.click(); x.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast('Vos données ont été téléchargées.');
    } catch (e) { toast(e.message || 'Téléchargement impossible.'); }
    if (el) el.disabled = false;
  },
  acDelete() { modal(`<h2>Supprimer mon compte</h2><p>Votre demande sera envoyée à l'équipe FATIGLOBAL, qui la traite et vous répond dans vos dossiers d'assistance. Vos billets payés et à venir restent valables jusqu'à leur date.</p><form class="stack" data-f="acDel"><label class="f">Motif (facultatif)<textarea name="why" rows="3" maxlength="1000"></textarea></label><div class="row"><button class="btn danger" style="flex:1">Envoyer la demande</button><button type="button" class="btn ghost" data-a="close">Annuler</button></div></form>`); },
});
Object.assign(I, {
  acLang(v) { langSwitch(v); },
  acSearch(v) { const f = norm(v.trim()); document.querySelectorAll('.ac-m .ac-group').forEach(g => { let any = false; g.querySelectorAll('.ac-row').forEach(r => { const ok = !f || norm(r.textContent).includes(f); r.hidden = !ok; any = any || ok; }); g.hidden = !any; }); },
});
document.addEventListener('change', async e => {
  const el = e.target, k = el.dataset && el.dataset.ch; if (!k) return;
  if (k === 'acLite') { try { localStorage.setItem(LITE_KEY, el.checked ? '1' : '0'); } catch (x) { /* stockage indisponible */ } document.body.classList.toggle('lite', el.checked); toast(el.checked ? 'Économie de données activée sur ce téléphone.' : 'Économie de données désactivée.'); }
  if (k === 'acPhoto') {
    const file = el.files && el.files[0]; if (!file) return;
    try {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Choisissez une image JPG, PNG ou WebP.');
      if (file.size > 1024 * 1024) throw new Error('L\'image dépasse 1 Mo.');
      const path = ME.id + '/' + Date.now() + '.' + ({ 'image/png': 'png', 'image/webp': 'webp' }[file.type] || 'jpg');
      const up = await sb.storage.from('avatars').upload(path, file, { contentType: file.type }); if (up.error) throw new Error(up.error.message);
      await rpc2('set_my_avatar', { p_url: sb.storage.from('avatars').getPublicUrl(path).data.publicUrl });
      await loadMe(); toast('Photo enregistrée.'); await render();
    } catch (x) { toast(v17Err(x).message || 'Envoi impossible.'); }
  }
});

// Ville de départ par défaut : appliquée une fois par compte aux recherches de trajets.
let city17 = null;
const _render17 = render;
render = async function () {
  if (ME && city17 !== ME.id) { city17 = ME.id; const c = prefs17().default_city; if (c && UI.tr && !UI.tr.pick) UI.tr.from = c; }
  return _render17.apply(this, arguments);
};

/* =====================================================================
   5. CRÉATION DE COMPTE : MOT DE PASSE SAISI DEUX FOIS
   ===================================================================== */
const PWD2 = '<label class="f">Confirmer le mot de passe<input name="password2" type="password" required minlength="8" autocomplete="new-password" placeholder="Saisissez-le une deuxième fois"></label>';
const _cnx17 = VIEWS.connexion;
VIEWS.connexion = async p => {
  const h = await _cnx17(p); if (!/data-f="signup"/.test(h) || h.includes('name="password2"')) return h;
  const pw = '<label class="f">Mot de passe<input name="password" type="password" required minlength="8" autocomplete="new-password"></label>';
  // Formulaire complet (profils) : e-mail sur toute la largeur, puis les deux mots de passe côte à côte.
  const g = `<div class="g2"><label class="f">E-mail<input name="email" type="email" required autocomplete="email"></label>${pw}</div>`;
  if (h.includes(g)) return h.replace(g, `<label class="f">E-mail<input name="email" type="email" required autocomplete="email"></label><div class="g2">${pw}${PWD2}</div>`);
  return h.replace(pw, pw + PWD2);
};
const _signup17 = F.signup;
F.signup = async (f, form) => {
  if ((f.get('password') || '') !== (f.get('password2') || '')) { const i = form && form.querySelector('[name="password2"]'); if (i) { i.value = ''; i.focus(); } throw new Error('Les deux mots de passe ne sont pas identiques. Saisissez-les à nouveau.'); }
  return _signup17(f, form);
};

Object.assign(EN, { 'Confirmer le mot de passe': 'Confirm password', 'Mon compte': 'My account', 'Paramètres': 'Settings', 'Moyens de paiement': 'Payment methods', 'Aide et support': 'Help and support', 'Mes réservations': 'My bookings', 'Mes votes': 'My votes', 'Mes cagnottes': 'My fundraisers', 'Mes inscriptions': 'My registrations', 'Tableau de bord': 'Dashboard', 'Se déconnecter': 'Sign out', 'Se connecter': 'Sign in', 'Créer un compte': 'Create an account', 'Préférences': 'Preferences', 'Confidentialité': 'Privacy', 'Sécurité': 'Security', 'Profil': 'Profile' });

// boot() est désormais appelé par modules18.js.
