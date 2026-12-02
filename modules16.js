'use strict';
/* FatiBillets — v21 : nouvelle page d'accueil (héros avec diaporama, recherche à onglets, services, événements à la une,
   trajets populaires, 3 étapes, application et espace pro, moyens de paiement) et menu latéral repliable
   pour l'espace organisateur. Aucune donnée n'est modifiée : uniquement l'affichage.
   Chargé après modules15.js. */

Object.assign(ICONS, {
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  chev: '<path d="m9 18 6-6-6-6"/>',
  chevl: '<path d="m15 18-6-6 6-6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  brief: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
});

/* =====================================================================
   1. PAGE D'ACCUEIL
   ===================================================================== */
UI.hs = UI.hs || 'transport';
const HS_TABS = [['transport', 'bus', 'Transport'], ['events', 'ticket', 'Événements'], ['votes', 'vote', 'Votes'], ['cagnottes', 'heart', 'Cagnottes'], ['inscriptions', 'form', 'Inscriptions']];
const upcomingEvents = () => (DATA ? DATA.events.filter(e => !['Terminé', 'Annulé'].includes(evStatus(e)[0])) : []);
function featuredEvents() {
  const L = upcomingEvents(), f = DATA && DATA.site && DATA.site.featured_events;
  const sel = Array.isArray(f) ? f.map(id => L.find(e => e.id === id)).filter(Boolean) : [];
  return [...sel, ...L.filter(e => !sel.includes(e))];
}
const nextDate = e => (e.dates.find(d => d.end > Date.now()) || e.dates[0]).start;

function hsBody() {
  const T = UI.tr || {}, today = isoDay(Date.now());
  if (UI.hs === 'transport') return `<form class="hs-form hs-tr" data-f="hsTr"><datalist id="hsCities">${(TR_CITIES || LINE_EX.flat()).filter((c, i, a) => a.indexOf(c) === i).map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    <label class="hs-f"><small>Départ</small><input name="from" list="hsCities" required value="${esc(T.from || 'Conakry')}" placeholder="Ville de départ"></label>
    <button type="button" class="hs-swap" data-a="hsSwap" aria-label="Inverser départ et arrivée">${ic('swap')}</button>
    <label class="hs-f"><small>Arrivée</small><input name="to" list="hsCities" value="${esc(T.to || '')}" placeholder="Choisir une ville"></label>
    <label class="hs-f"><small>Date de départ</small><input name="date" type="date" min="${today}" value="${esc(T.date && T.date >= today ? T.date : today)}"></label>
    <label class="hs-f"><small>Passagers</small><select name="pax">${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${+(T.pax || 1) === n ? 'selected' : ''}>${n} passager${n > 1 ? 's' : ''}</option>`).join('')}</select></label>
    <button class="btn hs-go">${ic('arrow')} Rechercher</button></form>`;
  if (UI.hs === 'events') return `<form class="hs-form hs-ev" data-f="hsEv"><label class="hs-f hs-wide"><small>Événement, artiste, ville…</small><input name="q" value="${esc(UI.q || '')}" placeholder="Ex. concert, Conakry, festival"></label>
    <label class="hs-f"><small>Quand ?</small><select name="when">${[['', 'Toutes les dates'], ['today', "Aujourd'hui"], ['tomorrow', 'Demain'], ['week', 'Cette semaine'], ['weekend', 'Ce week-end'], ['month', 'Ce mois']].map(([v, l]) => `<option value="${v}" ${UI.when === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <button class="btn hs-go">${ic('arrow')} Rechercher</button></form>`;
  if (UI.hs === 'cagnottes') return `<div class="hs-form hs-cta"><div><b>Cagnottes solidaires</b><span class="sm mut">Soutenez un projet, une famille ou une association par paiement mobile.</span></div><a class="btn hs-go" href="#/cagnottes">${ic('heart')} Voir les cagnottes</a></div>`;
  if (UI.hs === 'votes') return `<div class="hs-form hs-cta"><div><b>Concours et votes en ligne</b><span class="sm mut">Soutenez votre candidat préféré en quelques secondes, par paiement mobile.</span></div><a class="btn hs-go" href="#/votes">${ic('vote')} Voir les concours</a></div>`;
  return `<div class="hs-form hs-cta"><div><b>Inscriptions et candidatures</b><span class="sm mut">Castings, concours, formations : inscrivez-vous en ligne, sans papier.</span></div><a class="btn hs-go" href="#/inscriptions">${ic('form')} Voir les inscriptions</a></div>`;
}
const hsCard = () => `<div class="hs-card" id="hs"><div class="hs-tabs" role="tablist">${HS_TABS.map(([k, i, l]) => `<button type="button" role="tab" aria-selected="${UI.hs === k}" class="${UI.hs === k ? 'on' : ''}" data-a="hsTab" data-v="${k}">${ic(i)} ${l}</button>`).join('')}</div><div id="hsBody">${hsBody()}</div></div>`;

function heroVisual(F) {
  const S = F.filter(e => safeUrl(e.image_url)).slice(0, 5), L = S.length ? S : F.slice(0, 5);
  const slides = L.length ? L.map((e, i) => `<a class="hm-slide ${i ? '' : 'on'}" href="#/e/${e.id}" style="${bg(e, 150)}" data-name="${esc(e.name)}" data-when="${esc(dFmt(nextDate(e)) + ' · ' + (e.city || ''))}" aria-label="${esc(e.name)}"></a>`).join('')
    : `<div class="hm-slide on hm-empty"><img src="logo.png" alt="" width="1002" height="326"></div>`;
  const first = L[0];
  return `<div class="hm-vis"><div class="hm-frame">${slides}</div>
    <div class="hm-badge hm-pay"><span class="hm-bi">${ic('shield')}</span><span><small>Paiement sécurisé</small><b>Orange Money · MTN</b></span></div>
    <div class="hm-badge hm-tk"><span class="hm-qr" aria-hidden="true">${qrSvg('https://fatibillets.vercel.app')}</span><span class="hm-tk-m"><small class="hm-ok">${ic('check')} Billet confirmé</small><b id="hmName">${esc(first ? first.name : 'Votre billet QR')}</b><small id="hmWhen">${esc(first ? dFmt(nextDate(first)) + ' · ' + (first.city || '') : 'En quelques secondes')}</small></span></div>
    <div class="hm-badge hm-tk-m2"><span class="hm-bi">${ic('ticket')}</span><span><small>En quelques secondes</small><b>Billet QR instantané</b></span></div>
    ${L.length > 1 ? `<div class="hm-dots">${L.map((_, i) => `<button type="button" class="${i ? '' : 'on'}" data-hmdot="${i}" aria-label="Image ${i + 1}"></button>`).join('')}</div>` : ''}</div>`;
}

function featuredBlock(F) {
  if (!F.length) return '';
  const [m, ...rest] = F, p = minPrice(m);
  return `<section class="sec hm-sec"><div class="wrap"><div class="hm-h"><div><span class="hm-kicker">À l'affiche</span><h2>Événements à la une</h2></div><a class="hm-more" href="#" data-a="goResults">Voir tout ${ic('arrow')}</a></div>
  <div class="hm-feat"><a class="hm-main" href="#/e/${m.id}" style="${bg(m, 150)}"><span class="hm-pill">${esc(m.category || 'Événement')}</span><span class="hm-main-b"><b>${esc(m.name)}</b>${m.slogan ? `<span class="hm-slogan">${esc(m.slogan)}</span>` : ''}<span class="hm-meta">${ic('cal')} ${dFmt(nextDate(m))} · ${hFmt(nextDate(m))}<i></i>${ic('pin')} ${esc([m.venue, m.city].filter(Boolean).join(', '))}</span><span class="hm-main-a"><span class="btn">${ic('ticket')} ${p === 0 ? 'Réserver gratuitement' : 'Acheter un billet · dès ' + money(p, m.currency)}</span></span></span></a>
  ${rest.length ? `<div class="hm-list">${rest.slice(0, 4).map(e => `<a class="hm-item" href="#/e/${e.id}"><span class="hm-th" style="${bg(e, 150)}"></span><span class="hm-it"><small>${esc(e.category || 'Événement')}</small><b>${esc(e.name)}</b><span>${dFmt(nextDate(e))} · ${esc(e.city || '')}</span></span>${ic('chev')}</a>`).join('')}</div>` : ''}</div></div></section>`;
}

async function popularTrips() {
  let U = []; try { U = await trUpcoming('', '', 60); } catch (e) { U = []; }
  const pairs = {}; U.forEach(t => { const k = t.from_city + '|' + t.to_city; const x = pairs[k] || (pairs[k] = { from: t.from_city, to: t.to_city, n: 0, min: Infinity, cur: t.currency, type: t.vehicle?.type }); x.n++; x.min = Math.min(x.min, +t.price); });
  const L = Object.values(pairs).sort((a, b) => b.n - a.n).slice(0, 4);
  return L.length ? L : LINE_EX.slice(0, 4).map(([from, to]) => ({ from, to }));
}
const tripCard = x => `<button type="button" class="hm-trip" data-a="trRoute" data-from="${esc(x.from)}" data-to="${esc(x.to)}"><span class="hm-trip-h"><span class="hm-bi">${ic('bus')}</span>${x.type ? `<span class="hm-tag">${esc(VT[x.type] || x.type)}</span>` : ''}</span><small>${esc(x.from)}</small><b>${ic('arrow')} ${esc(x.to)}</b><span class="hm-trip-f"><span>${x.n ? `<small>dès</small> <b>${fmt(x.min, x.cur)}</b>` : '<small>Voir les départs</small>'}</span><span class="hm-res">Réserver</span></span></button>`;

// Cagnottes ouvertes au public, les plus récentes d'abord (4 maximum).
async function homePots() {
  try {
    const [P, T] = await Promise.all([q(sb.from('pots').select('*').eq('is_public', true).gt('ends_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(12)), rpc2('pot_totals').catch(() => [])]);
    const tot = Object.fromEntries(T.map(t => [t.pot_id, +t.collected]));
    return P.filter(x => x.published !== false && !x.suspended && ts(x.starts_at) <= Date.now()).slice(0, 4).map(x => ({ ...x, collected: tot[x.id] || 0 }));
  } catch (e) { return []; }
}
const _home16 = VIEWS[''];
VIEWS[''] = async p => {
  const [h, trips, , pots] = await Promise.all([_home16(p), popularTrips(), trCities().catch(() => []), homePots()]);
  const S = (DATA && DATA.site) || {}, F = featuredEvents();
  const i = h.indexOf('<section class="sec" id="results-sec">'), results = i >= 0 ? h.slice(i) : '';
  const title = S.home_title ? esc(S.home_title) : 'Vos billets.<br>Vos voyages.<br><span>Votre destination.</span>';
  const lead = S.home_subtitle ? esc(S.home_subtitle) : 'Concerts, trajets en bus, votes, cagnottes et inscriptions : réservez, payez par mobile money et recevez votre billet QR en quelques secondes.';
  const svc = [['#/', 'ticket', 'Billetterie', 'Concerts, festivals, spectacles : vos places en quelques clics.', 'goResults'], ['#/transport', 'bus', 'Transport', 'Bus et minibus interurbains : réservez votre siège avant le départ.'], ['#/votes', 'vote', 'Votes', 'Soutenez vos candidats dans les concours Miss, talents et awards.'], ['#/cagnottes', 'heart', 'Cagnottes', 'Collectez pour un projet, une famille ou une association.'], ['#/inscriptions', 'form', 'Inscriptions', 'Candidatures, concours et formulaires en ligne, sans papier.']];
  return `<section class="hm-hero"><div class="wrap hm-hero-in"><div class="hm-copy">
    <span class="hm-eyebrow"><i></i> Plateforme 100 % guinéenne</span>
    <h1 class="hm-title">${title}</h1><p class="hm-lead">${lead}</p>
    <div class="hm-cta hm-d"><a class="btn" href="#" data-a="goResults">Découvrir les événements ${ic('arrow')}</a><a class="btn ghost" href="#/transport">${ic('bus')} Réserver un trajet</a></div>
    <ul class="hm-trust hm-d"><li>${ic('check')} Paiement mobile sécurisé</li><li>${ic('check')} Billet QR instantané</li><li>${ic('check')} Aucun compte obligatoire</li></ul>
  </div>${heroVisual(F)}
  <div class="hm-cta hm-m"><a class="btn" href="#" data-a="hsStart">Commencer ${ic('arrow')}</a>${ME ? `<a class="btn ghost" href="#/billets">${ic('ticket')} Mes billets</a>` : `<a class="btn ghost" href="#/connexion">J'ai déjà un compte</a><p class="xs mut">En continuant, vous acceptez les <a href="#/page/conditions-utilisation">Conditions d'utilisation</a>.</p>`}</div>
  </div></section>
  <div class="wrap hs-wrap">${hsCard()}</div>
  <section class="sec hm-sec"><div class="wrap"><div class="hm-h hm-h2"><div><span class="hm-kicker">Nos services</span><h2>Tout ce dont vous avez besoin, sur une seule plateforme</h2></div><p class="mut">Un compte, un paiement mobile, et tous vos billets réunis au même endroit.</p></div>
    <div class="hm-svcs">${svc.map(([u, i, t, s, a]) => `<a class="hm-svc" href="${u}" ${a ? `data-a="${a}"` : ''}><span class="hm-bi">${ic(i)}</span><b>${t}</b><span class="sm mut">${s}</span><span class="hm-go">Découvrir ${ic('arrow')}</span></a>`).join('')}</div></div></section>
  ${featuredBlock(F)}
  ${pots.length ? `<section class="sec hm-sec"><div class="wrap"><div class="hm-h"><div><span class="hm-kicker">Solidarité</span><h2>Cagnottes en cours</h2></div><a class="hm-more" href="#/cagnottes">Toutes les cagnottes ${ic('arrow')}</a></div>
    <div class="hm-pots">${pots.map(x => `<a class="hm-pot" href="#/cagnotte/${x.id}"><span class="hm-pot-img" style="${safeUrl(x.image_url) ? `background-image:url('${esc(x.image_url)}')` : ''}"></span><span class="hm-pot-b"><small>${esc(x.org_name || '')}</small><b>${esc(x.name)}</b><span class="hm-pot-bar"><i style="width:${Math.min(100, x.collected / x.goal * 100).toFixed(1)}%"></i></span><span class="hm-pot-f"><b>${money(x.collected, x.currency)}</b><small>sur ${money(x.goal, x.currency)}</small></span><span class="btn s">${ic('heart')} Contribuer</span></span></a>`).join('')}</div></div></section>` : ''}
  ${results}
  <section class="sec hm-sec hm-warm"><div class="wrap"><div class="hm-h"><div><span class="hm-kicker">Transport interurbain</span><h2>Trajets populaires</h2></div><a class="hm-more" href="#/transport">Tous les trajets ${ic('arrow')}</a></div>
    <div class="hm-trips">${trips.map(tripCard).join('')}</div></div></section>
  <section class="sec hm-sec"><div class="wrap"><div class="hm-h hm-c"><div><span class="hm-kicker">Simple et rapide</span><h2>Votre billet en 3 étapes</h2></div></div>
    <div class="hm-steps">${[['Choisissez', 'Un événement, un trajet, un vote ou une cagnotte.'], ['Payez en toute sécurité', 'Orange Money, MTN MoMo ou carte bancaire.'], ['Recevez votre billet QR', 'Directement sur votre téléphone, prêt à être scanné à l\'entrée.']].map(([t, s], n) => `<div class="hm-step ${n === 2 ? 'hot' : ''}"><span class="hm-n">${n + 1}</span><b>${t}</b><span class="sm mut">${s}</span></div>`).join('')}</div></div></section>
  <section class="sec hm-sec"><div class="wrap"><div class="hm-dark"><div class="hm-app"><span class="hm-kicker">Application mobile</span><h2>Votre billet, toujours dans votre poche</h2><p>Installez FatiBillets sur votre téléphone : vos billets restent disponibles, même sans connexion.</p><div class="row"><button class="btn" data-a="instNow">${ic('phone')} Installer l'application</button><a class="btn hm-btn-o" href="#/billets">${ic('ticket')} Mes billets</a></div></div>
    <div class="hm-pro"><span class="hm-kicker">Professionnels</span><b>Organisateurs, transporteurs, logisticiens</b><p>Créez votre espace et vendez vos billets en ligne, au guichet et par vos vendeurs, avec contrôle par QR code.</p><a href="${ME ? '#/compte' : '#/connexion'}">Ouvrir un espace pro ${ic('arrow')}</a></div></div></div></section>
  <div class="wrap hm-payrow"><span>${ic('lock')} Paiements acceptés</span><span class="hm-pays"><span>Orange Money</span><span>MTN MoMo</span><span>Carte bancaire</span></span></div>`;
};

// Diaporama du héros : change d'image toutes les 5 secondes (en pause si l'onglet est caché).
function hmGo(n) {
  const S = document.querySelectorAll('.hm-slide'), D = document.querySelectorAll('[data-hmdot]'); if (S.length < 2) return;
  const i = ((n % S.length) + S.length) % S.length;
  S.forEach((s, k) => s.classList.toggle('on', k === i)); D.forEach((d, k) => d.classList.toggle('on', k === i));
  const nm = $('#hmName'), wh = $('#hmWhen'); if (nm) nm.textContent = S[i].dataset.name || ''; if (wh) wh.textContent = S[i].dataset.when || '';
}
setInterval(() => { if (document.hidden) return; const S = [...document.querySelectorAll('.hm-slide')]; if (S.length > 1) hmGo(S.findIndex(s => s.classList.contains('on')) + 1); }, 5000);
document.addEventListener('click', e => { const d = e.target.closest('[data-hmdot]'); if (d) hmGo(+d.dataset.hmdot); });

Object.assign(A, {
  hsTab(el) { UI.hs = el.dataset.v; const c = $('#hs'); if (!c) return; c.querySelectorAll('.hs-tabs button').forEach(b => { const on = b.dataset.v === UI.hs; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); $('#hsBody').innerHTML = hsBody(); },
  hsSwap() { const f = $('[data-f="hsTr"]'); if (f) { const a = f.elements.from.value; f.elements.from.value = f.elements.to.value; f.elements.to.value = a; } },
  hsStart() { const c = $('#hs'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
});
Object.assign(F, {
  async hsTr(f) {
    const from = f.get('from').trim(), to = f.get('to').trim(); if (!from) throw new Error('Indiquez la ville de départ.');
    Object.assign(UI.tr, { from, to, date: f.get('date') || isoDay(Date.now()), back: '', type: '', step: 'out', legs: [], pick: null, seats: [], pass: [], pax: +f.get('pax') || 1 });
    location.hash = '#/transport';
  },
  async hsEv(f) {
    UI.q = f.get('q').trim(); UI.when = f.get('when'); await render();
    const s = $('#results-sec'); if (s) s.scrollIntoView({ behavior: 'smooth' });
  },
});
// Classe sur la page pour adapter l'en-tête à l'accueil.
const _render16 = render;
render = async function () { document.body.classList.toggle('is-home', /^#?\/?$/.test(location.hash || '')); await _render16(); };

/* =====================================================================
   2. ESPACE ORGANISATEUR : MENU LATÉRAL REPLIABLE
   ===================================================================== */
const ORG_ICON = { '': 'grid', evenements: 'cal', votes: 'vote', candidats: 'users', cagnottes: 'heart', inscriptions: 'form', vendeurs: 'cash', scanners: 'cam', transactions: 'list', finances: 'chart', lieux: 'pin', avis: 'star', profil: 'user' };
const ORG_GROUPS = [['Pilotage', ['', 'evenements']], ['Activités', ['votes', 'candidats', 'cagnottes', 'inscriptions']], ['Ventes et contrôle', ['vendeurs', 'scanners', 'transactions', 'finances']], ['Mon organisation', ['lieux', 'avis', 'profil']]];
const ORG_ALIAS = { stats: 'evenements', modifier: 'evenements', impression: 'evenements', nouveau: 'evenements' };
const ORGM_KEY = 'fatibillets-orgmenu';
const orgCollapsed = () => { try { return localStorage.getItem(ORGM_KEY) === 'replie'; } catch (e) { return false; } };
function orgShell(tab, body) {
  const cur = ORG_ALIAS[tab] || tab || '', known = new Set(ORG_GROUPS.flatMap(g => g[1]));
  const tabs = Object.fromEntries(ORG_TABS.map(([k, l]) => [k, l]));
  const link = k => tabs[k] === undefined ? '' : `<a href="#/org${k ? '/' + k : ''}" class="${cur === k ? 'on' : ''}" title="${esc(tabs[k])}">${ic(ORG_ICON[k] || 'grid')}<span>${esc(tabs[k])}</span></a>`;
  const others = ORG_TABS.map(t => t[0]).filter(k => !known.has(k));
  const groups = [...ORG_GROUPS, ...(others.length ? [['Autres', others]] : [])].map(([t, K]) => { const L = K.map(link).join(''); return L ? `<div class="os-g"><small>${t}</small>${L}</div>` : ''; }).join('');
  const label = tabs[cur] || 'Menu';
  const name = ME.org_name || ME.full_name || 'Mon organisation';
  return `<div class="org-shell ${orgCollapsed() ? 'collapsed' : ''}" id="orgShell">
    <aside class="org-side" aria-label="Menu de l'espace organisateur">
      <div class="os-top"><span class="os-av">${safeUrl(ME.org_logo) ? `<img src="${esc(ME.org_logo)}" alt="">` : esc(initials(name))}</span><span class="os-n"><b>${esc(name)}</b><small>Espace organisateur</small></span><button type="button" class="os-close" data-a="orgMenuClose" aria-label="Fermer le menu">×</button></div>
      <a class="btn os-new" href="#/org/nouveau" title="Créer un événement">${ic('plus')}<span>Créer un événement</span></a>
      <nav class="os-nav">${groups}</nav>
      <div class="os-foot"><a href="#/scan" title="Scanner les billets">${ic('cam')}<span>Scanner les billets</span></a><a href="#/organisateur/${ME.id}" title="Voir ma page publique">${ic('eye')}<span>Voir ma page publique</span></a>
      <button type="button" class="os-fold" data-a="orgMenuFold" title="Replier / déplier le menu">${ic('chevl')}<span>Replier le menu</span></button></div>
    </aside>
    <div class="os-scrim" data-a="orgMenuClose"></div>
    <div class="org-main"><div class="os-bar"><button type="button" class="btn s ghost" data-a="orgMenuOpen">${ic('menu')} Menu</button><b>${esc(label)}</b></div>${body}</div>
  </div>`;
}
vOrg = async function (tab = '') {
  if (!ME) return needLogin(); if (role() !== 'organisateur') return denied();
  const inner = ORG_R[tab] ? await ORG_R[tab]() : await orgTickets();
  return orgShell(tab, head('Espace organisateur — ' + esc(ME.org_name || ME.full_name || ''), 'Vous ne voyez que vos propres activités et données.') + inner);
};
const _org16 = VIEWS.org;
VIEWS.org = async p => { const h = await _org16(p); return ME && role() === 'organisateur' && !h.includes('id="orgShell"') ? orgShell(p[1] || '', h) : h; };
Object.assign(A, {
  orgMenuFold() { const s = $('#orgShell'); if (!s) return; const c = s.classList.toggle('collapsed'); try { localStorage.setItem(ORGM_KEY, c ? 'replie' : 'ouvert'); } catch (e) { /* stockage indisponible */ } },
  orgMenuOpen() { const s = $('#orgShell'); if (s) s.classList.add('open'); },
  orgMenuClose() { const s = $('#orgShell'); if (s) s.classList.remove('open'); },
});
addEventListener('keydown', e => { if (e.key === 'Escape') A.orgMenuClose(); });

Object.assign(EN, { 'Événements à la une': 'Featured events', 'Trajets populaires': 'Popular routes', 'Votre billet en 3 étapes': 'Your ticket in 3 steps', 'Paiements acceptés': 'Accepted payments', 'Créer un événement': 'Create an event', 'Replier le menu': 'Collapse menu', 'Commencer': 'Get started', "J'ai déjà un compte": 'I already have an account' });

// boot() est désormais appelé par modules17.js.
