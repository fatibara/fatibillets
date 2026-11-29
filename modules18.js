'use strict';
/* FatiBillets — v24 : administration avec menu latéral repliable (comme l'espace organisateur)
   et page « Statistiques » (événements, billets, recettes, catégories, villes, meilleurs événements et organisateurs,
   votes, cagnottes, inscriptions, transport, comptes). Nécessite la base v18 pour les statistiques.
   Chargé après modules17.js. */

/* =====================================================================
   1. MENU LATÉRAL DE L'ADMINISTRATION
   ===================================================================== */
ADMIN_TABS.push(['statistiques', 'Statistiques']);
TAB_PERM.statistiques = 'evenements';
const ADM_ICON = { vue: 'grid', statistiques: 'chart', journal: 'list', comptes: 'users', reclamations: 'help', assist: 'headset', evenements: 'cal', activites: 'vote', categories: 'form', lieux: 'pin', avis: 'star', transactions: 'cash', paiements: 'card', transport: 'bus', parametres: 'sliders', contenus: 'form', blog: 'msg', pays: 'globe' };
const ADM_GROUPS = [['Pilotage', ['vue', 'statistiques', 'journal']], ['Comptes et assistance', ['comptes', 'reclamations', 'assist']], ['Billetterie et activités', ['evenements', 'activites', 'categories', 'lieux', 'avis']], ['Argent', ['transactions', 'paiements']], ['FATI-TRANSPORT', ['transport']], ['Site et réglages', ['parametres', 'contenus', 'blog', 'pays']]];
const ADM_ALIAS = { stats: 'evenements' };
function adShell(tab, tabs, body) {
  const cur = ADM_ALIAS[tab] || tab || 'vue', T = Object.fromEntries(tabs), known = new Set(ADM_GROUPS.flatMap(g => g[1]));
  const link = k => T[k] === undefined ? '' : `<a href="#/admin/${k}" class="${cur === k ? 'on' : ''}" title="${esc(T[k])}">${ic(ADM_ICON[k] || 'grid')}<span>${esc(T[k])}</span></a>`;
  const others = tabs.map(t => t[0]).filter(k => !known.has(k));
  const groups = [...ADM_GROUPS, ...(others.length ? [['Autres', others]] : [])].map(([t, K]) => { const L = K.map(link).join(''); return L ? `<div class="os-g"><small>${t}</small>${L}</div>` : ''; }).join('');
  const label = T[cur] || 'Administration';
  return `<div class="org-shell adm-shell ${orgCollapsed() ? 'collapsed' : ''}" id="orgShell">
    <aside class="org-side" aria-label="Menu de l'administration">
      <div class="os-top"><span class="os-av adm-av">${ic('shield')}</span><span class="os-n"><b>Direction FATIGLOBAL</b><small>${role() === 'admin' ? 'Administrateur général' : 'Administrateur secondaire'}</small></span><button type="button" class="os-close" data-a="orgMenuClose" aria-label="Fermer le menu">×</button></div>
      <nav class="os-nav">${groups}</nav>
      <div class="os-foot"><a href="#/" title="Voir le site">${ic('home')}<span>Voir le site</span></a>${role() === 'admin' ? `<a href="#/scan" title="Scanner les billets">${ic('cam')}<span>Scanner les billets</span></a>` : ''}
      <button type="button" class="os-fold" data-a="orgMenuFold" title="Replier / déplier le menu">${ic('chevl')}<span>Replier le menu</span></button></div>
    </aside>
    <div class="os-scrim" data-a="orgMenuClose"></div>
    <div class="org-main"><div class="os-bar"><button type="button" class="btn s ghost" data-a="orgMenuOpen">${ic('menu')} Menu</button><b>${esc(label)}</b></div>${body}</div>
  </div>`;
}
const _vAdmin18 = vAdmin;
vAdmin = async function (tab = 'vue') {
  const h = await _vAdmin18(tab);
  const m = h.match(/<div class="tabs admin-tabs">([\s\S]*?)<\/div>/); if (!m) return h;
  const tabs = [...m[1].matchAll(/<a class="[^"]*" href="#\/admin\/([\w-]+)">([\s\S]*?)<\/a>/g)].map(x => [x[1], x[2].replace(/^⚙\s*/, '')]);
  return adShell(tab, tabs, h.replace(m[0], ''));
};

/* =====================================================================
   2. STATISTIQUES
   ===================================================================== */
const pctS = (a, b) => (+b ? Math.round(+a / +b * 100) : 0);
const hbars = (L, val, lab, fmtV) => { const max = Math.max(1, ...L.map(val)); return L.length ? `<div class="hb">${L.map(x => `<div class="hb-r"><span class="hb-l">${esc(lab(x))}</span><span class="hb-b"><i style="width:${(val(x) / max * 100).toFixed(1)}%"></i></span><span class="hb-v">${fmtV(x)}</span></div>`).join('')}</div>` : '<p class="sm mut">Aucune donnée.</p>'; };
function stSeries(S) {
  let P = S.series || [];
  // Au-delà de 90 jours, regroupement par semaine pour rester lisible.
  if (P.length > 90) { const W = []; P.forEach((x, i) => { if (i % 7 === 0) W.push({ d: x.d, tickets: 0, other: 0, n: 0 }); const w = W[W.length - 1]; w.tickets += +x.tickets; w.other += +x.other; w.n += +x.n; }); P = W; }
  const max = Math.max(1, ...P.map(x => +x.tickets + +x.other));
  return `<div class="st-chart" role="img" aria-label="Recettes confirmées par jour">${P.map(x => `<span title="${dFmt(x.d)} : billets ${money(x.tickets)} · votes, cagnottes, transport ${money(x.other)} · ${num(x.n)} billet(s)"><i class="o" style="height:${(+x.other / max * 100).toFixed(1)}%"></i><i class="t" style="height:${(+x.tickets / max * 100).toFixed(1)}%"></i></span>`).join('')}</div>
    <div class="chart-x"><span>${P[0] ? dFmt(P[0].d) : ''}</span><span>${P.length ? dFmt(P[P.length - 1].d) : ''}</span></div>
    <div class="row xs mut" style="gap:14px"><span><i class="lg st-t"></i> Billets d'événements</span><span><i class="lg st-o"></i> Votes, cagnottes, transport, inscriptions</span></div>`;
}
ADMIN_R.statistiques = async () => {
  const days = UI.stDays || 30; let S;
  try { S = await rpc2('admin_dashboard_stats', { p_days: days }); }
  catch (e) { return `<div class="card pad"><h2>Statistiques indisponibles</h2><p class="mut">${esc(e.message)}</p><p class="sm">Si le message parle d'une fonction introuvable, la base <b>v18</b> (supabase/schema_v18.sql) n'est pas encore installée.</p></div>`; }
  const E = S.events, K = S.tickets, O = S.orders, R = S.revenue, tot = Object.values(R).reduce((a, x) => a + +x, 0);
  const kpi = (l, v, sub, hot) => `<div class="kpi ${hot ? 'hot' : ''}"><small>${l}</small><b>${v}</b>${sub ? `<span class="xs ${hot ? '' : 'mut'}">${sub}</span>` : ''}</div>`;
  const RL = [['tickets', 'Billets d\'événements'], ['votes', 'Votes'], ['contributions', 'Cagnottes'], ['transport', 'Transport'], ['applications', 'Inscriptions payantes']];
  const roles = Object.entries(S.users.roles || {}).sort((a, b) => b[1] - a[1]);
  return `<div class="stack">
  <div class="row between"><div><h2 style="margin:0">Statistiques de la plateforme</h2><p class="sm mut" style="margin:2px 0 0">Recettes confirmées en GNF sur les ${S.days} derniers jours. Les autres chiffres portent sur toute la durée.</p></div>
    <div class="chips">${[[7, '7 jours'], [30, '30 jours'], [90, '90 jours'], [365, '12 mois']].map(([n, l]) => `<button class="chip ${days === n ? 'on' : ''}" data-a="stDays" data-v="${n}">${l}</button>`).join('')}</div></div>
  <div class="kpis">${kpi('Recettes de la période', money(tot), tot ? 'dont billets ' + money(R.tickets) : 'aucune vente confirmée', true)}
    ${kpi('Billets vendus', num(K.sold), num(K.period) + ' sur la période · ' + pctS(K.sold, K.capacity) + ' % des places')}
    ${kpi('Entrées contrôlées', num(K.scanned), pctS(K.scanned, K.sold) + ' % des billets vendus')}
    ${kpi('Commandes payées', num(O.confirmed), num(O.online) + ' en ligne · ' + num(O.counter) + ' au guichet')}
    ${kpi('Événements', num(E.total), num(E.upcoming) + ' à venir · ' + num(E.new) + ' créés sur la période')}
    ${kpi('Comptes', num(S.users.total), num(S.users.new) + ' nouveaux sur la période')}</div>
  <div class="card pad"><h2>Évolution des recettes</h2>${stSeries(S)}</div>
  <div class="cols"><div class="card pad"><h2>Recettes par activité</h2>${hbars(RL.map(([k, l]) => ({ l, v: +R[k] })), x => x.v, x => x.l, x => money(x.v))}</div>
    <div class="card pad"><h2>État des événements</h2>${hbars([['Publiés', E.published], ['À venir', E.upcoming], ['Brouillons', E.drafts], ['Annulés', E.cancelled], ['Dans la corbeille', E.archived]].map(([l, v]) => ({ l, v: +v })), x => x.v, x => x.l, x => num(x.v))}
    <p class="xs mut" style="margin:10px 0 0">Billets remboursés : ${num(K.refunded)} · Commandes en attente : ${num(O.pending)} · À rembourser : ${num(O.to_refund)}</p></div></div>
  <div class="card pad"><h2>Meilleurs événements</h2>${S.top_events.length ? `<div class="tw"><table><tr><th>Événement</th><th>Organisateur</th><th>Prochaine date</th><th style="min-width:150px">Billets vendus</th><th class="n">Recettes</th><th class="n">Entrées</th><th></th></tr>${S.top_events.map(e => `<tr><td><a href="#/e/${e.id}"><b>${esc(e.name)}</b></a><div class="xs mut">${esc(e.city || '')}${e.cancelled ? ' · annulé' : ''}</div></td><td class="sm">${esc(e.org_name || '')}</td><td class="sm nowrap">${e.next_at ? dFmt(e.next_at) : '—'}</td><td><b>${num(e.sold)}</b> / ${num(e.capacity)}<div class="bar"><i style="width:${Math.min(100, pctS(e.sold, e.capacity))}%"></i></div></td><td class="n"><b>${money(e.revenue, e.currency)}</b></td><td class="n">${num(e.scanned)}</td><td class="r"><a class="btn s ghost" href="#/admin/stats/${e.id}">Détail</a></td></tr>`).join('')}</table></div>` : '<p class="sm mut">Aucun billet vendu pour le moment.</p>'}</div>
  <div class="cols"><div class="card pad"><h2>Par catégorie</h2>${hbars(S.categories, x => +x.tickets, x => x.name + ' (' + x.events + ')', x => num(x.tickets) + ' billet(s)')}</div>
    <div class="card pad"><h2>Par ville</h2>${hbars(S.cities, x => +x.tickets, x => x.name + ' (' + x.events + ')', x => num(x.tickets) + ' billet(s)')}</div></div>
  <div class="card pad"><h2>Meilleurs organisateurs</h2>${S.top_organizers.length ? `<div class="tw"><table><tr><th>Organisateur</th><th class="n">Événements</th><th class="n">Billets vendus</th><th class="n">Recettes (GNF)</th></tr>${S.top_organizers.map(o => `<tr><td><b>${esc(o.name)}</b></td><td class="n">${num(o.events)}</td><td class="n">${num(o.tickets)}</td><td class="n"><b>${money(o.revenue)}</b></td></tr>`).join('')}</table></div>` : '<p class="sm mut">Aucune donnée.</p>'}</div>
  <div class="st-grid">
    <div class="card pad"><h3>${ic('vote')} Votes</h3><div class="st-nums"><span><b>${num(S.votes.campaigns)}</b><small>concours</small></span><span><b>${num(S.votes.open)}</b><small>ouverts</small></span><span><b>${num(S.votes.votes)}</b><small>votes payés</small></span><span><b>${money(S.votes.revenue)}</b><small>recettes</small></span></div><a class="hm-more" href="#/admin/activites">Gérer ${ic('arrow')}</a></div>
    <div class="card pad"><h3>${ic('heart')} Cagnottes</h3><div class="st-nums"><span><b>${num(S.pots.pots)}</b><small>cagnottes</small></span><span><b>${num(S.pots.open)}</b><small>ouvertes</small></span><span><b>${num(S.pots.contributions)}</b><small>contributions</small></span><span><b>${money(S.pots.collected)}</b><small>collectés</small></span></div><a class="hm-more" href="#/admin/activites">Gérer ${ic('arrow')}</a></div>
    <div class="card pad"><h3>${ic('form')} Inscriptions</h3><div class="st-nums"><span><b>${num(S.forms.forms)}</b><small>formulaires</small></span><span><b>${num(S.forms.open)}</b><small>ouverts</small></span><span><b>${num(S.forms.applications)}</b><small>candidatures</small></span><span><b>${num(S.forms.accepted)}</b><small>acceptées</small></span></div></div>
    <div class="card pad"><h3>${ic('bus')} Fati-Transport</h3><div class="st-nums"><span><b>${num(S.transport.carriers)}</b><small>compagnies actives</small></span><span><b>${num(S.transport.upcoming)}</b><small>départs à venir</small></span><span><b>${num(S.transport.seats)}</b><small>places vendues</small></span><span><b>${money(S.transport.revenue)}</b><small>recettes</small></span></div><a class="hm-more" href="#/admin/transport">Superviser ${ic('arrow')}</a></div>
  </div>
  <div class="card pad"><h2>Comptes par rôle</h2>${hbars(roles.map(([r, c]) => ({ l: ROLE_L[r] || r, v: +c })), x => x.v, x => x.l, x => num(x.v))}</div>
  </div>`;
};
Object.assign(A, { stDays(el) { UI.stDays = +el.dataset.v; render(); } });

Object.assign(EN, { 'Statistiques': 'Statistics', 'Statistiques de la plateforme': 'Platform statistics', 'Meilleurs événements': 'Top events', 'Meilleurs organisateurs': 'Top organizers', 'Par catégorie': 'By category', 'Par ville': 'By city' });

// boot() est désormais appelé par modules19.js.
