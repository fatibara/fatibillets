'use strict';
/* FatiBillets — v32 : « Mes événements » trié du plus récent au plus ancien (le dernier créé en premier),
   et espace organisateur des cagnottes au style gala (maquette « Tableau de bord · Cagnottes ») :
   tableau de bord, contributions et reversements, page publique de la cagnotte.
   Nécessite la base v25 pour les statistiques de cagnotte. Chargé après modules25.js. */

/* =====================================================================
   1. MES ÉVÉNEMENTS : LE DERNIER CRÉÉ EN PREMIER
   ===================================================================== */
UI.evF = UI.evF || 'tous';
ORG_R.evenements = async () => {
  let O; try { O = await rpc2('org_overview'); } catch (e) { return box('Événements indisponibles', `<p class="mut">${esc(e.message)}</p>`); }
  let C = {}; try { C = Object.fromEntries((await q(sb.from('events').select('id,created_at').eq('organizer_id', ME.id))).map(x => [x.id, x.created_at])); } catch (e) { try { C = await rpc2('org_event_created'); } catch (x) { C = {}; } }
  const f = UI.evF || 'tous', s = (UI.evQ || '').toLowerCase(), now = Date.now();
  const kind = e => e.cancelled ? 'annule' : !e.published ? 'brouillon' : e.next_at ? 'avenir' : 'passe';
  // Tri par défaut : date de l'événement croissante (prochain à venir d'abord, terminés en fin de liste).
  // Option « Derniers ajoutés » : le dernier événement créé en premier.
  const srt = UI.evS || 'date', byDate = (a, b) => (a.next_at ? 0 : 1) - (b.next_at ? 0 : 1) || (a.next_at ? ts(a.next_at) - ts(b.next_at) : ts(b.starts_at || 0) - ts(a.starts_at || 0));
  const all = [...O.events].sort(srt === 'recent' ? (a, b) => ts(C[b.id] || 0) - ts(C[a.id] || 0) || ts(b.starts_at || 0) - ts(a.starts_at || 0) : byDate);
  const L = all.filter(e => (f === 'tous' || kind(e) === f) && (!s || e.name.toLowerCase().includes(s)));
  const cnt = k => all.filter(e => k === 'tous' || kind(e) === k).length;
  return `<div class="wrap sec stack" style="padding-top:22px"><div class="row between"><h2 style="margin:0">Mes événements</h2><a class="btn" href="#/org/nouveau">+ Créer un événement</a></div>
  <div class="row between" style="gap:10px"><div class="chips">${[['tous', 'Tous'], ['avenir', 'À venir'], ['brouillon', 'Brouillons'], ['passe', 'Passés'], ['annule', 'Annulés']].map(([k, l]) => `<button class="chip ${f === k ? 'on' : ''}" data-a="evF" data-v="${k}">${l} <span class="mut">${cnt(k)}</span></button>`).join('')}</div><input class="in" style="margin:0;max-width:260px" data-i="evQ" value="${esc(UI.evQ || '')}" placeholder="Rechercher un événement…"></div>
  <div class="row" style="gap:8px;align-items:center"><span class="xs mut">Trier :</span><div class="chips">${[['date', 'Par date (prochain d\'abord)'], ['recent', 'Derniers ajoutés']].map(([k, l]) => `<button class="chip ${srt === k ? 'on' : ''}" data-a="evS" data-v="${k}">${l}</button>`).join('')}</div></div>
  ${L.length ? `<div class="ev-list">${L.map(e => { const isNew = C[e.id] && now - ts(C[e.id]) < 2 * DAY; return `<div class="card ev-item ${isNew ? 'ev-new' : ''}">${safeUrl(e.image_url) ? `<img src="${esc(e.image_url)}" alt="" class="thumb">` : `<div class="thumb ph">${ic('cal')}</div>`}<div class="ev-main"><div class="row between" style="align-items:flex-start"><div><a href="#/e/${e.id}"><h3 style="margin:0">${esc(e.name)}</h3></a><div class="xs mut">${esc(e.city || '')} · ${e.dates} date(s) · ${e.next_at ? 'prochaine le ' + dFmt(e.next_at) + ' à ' + hFmt(e.next_at) : e.starts_at ? 'le ' + dFmt(e.starts_at) : ''}${C[e.id] ? ' · créé le ' + dFmt(C[e.id]) : ''}</div></div><span class="row" style="gap:6px">${isNew ? badge(['Nouveau', 'orange']) : ''}${badge(e.cancelled ? ['Annulé', 'gray'] : !e.published ? ['Brouillon', 'gray'] : e.next_at ? ['En vente', 'green'] : ['Terminé', 'gray'])}</span></div>
    <div class="ev-nums"><span><small>Billets vendus</small><b>${num(e.sold)} / ${num(e.capacity)}</b>${bar(+e.sold, +e.capacity)}</span><span><small>Recettes</small><b>${money(e.revenue, e.currency)}</b></span><span><small>Commandes</small><b>${num(e.orders)}</b> <span class="xs mut">${num(e.paid)} payées</span></span><span><small>Entrées</small><b>${num(e.scanned)}</b></span></div>
    <div class="row" style="gap:6px"><a class="btn s" href="#/org/modifier/${e.id}">Modifier</a><a class="btn s ghost" href="#/org/stats/${e.id}">Statistiques</a><a class="btn s ghost" href="#/org/impression/${e.id}">Imprimer les billets</a><a class="btn s ghost" href="#/e/${e.id}">Voir la page</a><button class="btn s ghost" data-a="shareLink" data-url="${esc(location.origin + location.pathname + '#/e/' + e.id)}" data-title="${esc(e.name)}">Lien</button></div></div></div>`; }).join('')}</div>` : `<div class="empty"><b>Aucun événement ${f === 'tous' ? '' : 'dans cette catégorie'}.</b><br><a class="btn" style="margin-top:12px" href="#/org/nouveau">Créer un événement</a></div>`}</div>`;
};

/* =====================================================================
   2. CAGNOTTES : TABLEAU DE BORD
   ===================================================================== */
ORG_TABS.splice(ORG_TABS.findIndex(t => t[0] === 'cagnottes'), 0, ['cagdash', 'Cagnottes · tableau de bord']);
ORG_TABS.splice(ORG_TABS.findIndex(t => t[0] === 'cagnottes') + 1, 0, ['cagcontrib', 'Contributions & reversements'], ['pagepot', 'Page publique de la cagnotte']);
Object.assign(ORG_ICON, { cagdash: 'grid', cagcontrib: 'cash', pagepot: 'eye' });
{ const g = (ORG_GROUPS.find(g => g[0] === 'Activités') || [0, []])[1], i = g.indexOf('cagnottes'); g.splice(i, 0, 'cagdash'); g.splice(g.indexOf('cagnottes') + 1, 0, 'cagcontrib', 'pagepot'); }
const v25Err = e => `<div class="gv gv-gala gvo"><div class="gvo-in"><div class="gvo-c"><h3>Statistiques indisponibles</h3><p class="gv-mut">${esc(e.message)}</p><p class="gv-mut xs">Si le message parle d'une fonction introuvable, la base <b>v25</b> (supabase/schema_v25.sql) n'est pas encore installée.</p></div></div></div>`;
async function gpData(tab) {
  let P = []; try { P = await rpc2('org_pots'); } catch (e) { return { err: e }; }
  if (!P.length) return { empty: `<div class="gv gv-gala gvo"><div class="gvo-in">${gvoHead('ESPACE ORGANISATEUR · CAGNOTTES', 'Tableau de bord', 'Créez votre première cagnotte pour suivre les contributions en temps réel.', `<a class="gv-btn" href="#/org/cagnottes" data-a="pEdit2" data-id="new">${ic('plus')} Créer une cagnotte</a>`)}</div></div>` };
  const id = location.hash.split('/')[3], cur = P.find(x => x.id === id) || P.find(x => pStatus(x, +x.collected)[0] === 'En cours') || P[0];
  return { P, cur };
}
const gpChips = (P, cur, tab) => `<div class="gvo-chips">${P.map(x => { const st = x.published === false ? ['Brouillon', ''] : pStatus(x, +x.collected)[0] === 'En cours' ? ['En cours', 'ok'] : ts(x.starts_at) > Date.now() ? ['À venir', 'b'] : ['Clôturée', 'b']; return `<a class="${x.id === cur.id ? 'on' : ''}" href="#/org/${tab}/${x.id}">${esc(x.name)} <span class="gvo-st ${st[1]}">● ${st[0]}</span></a>`; }).join('')}</div>`;
const gpAgo = at => { const m = Math.round((Date.now() - ts(at)) / 6e4); return m < 1 ? 'À l\'instant' : m < 60 ? 'Il y a ' + m + ' min' : m < 1440 ? 'Il y a ' + Math.round(m / 60) + ' h' : dFmt(at) + ' ' + hFmt(at); };
ORG_R.cagdash = async () => {
  const D = await gpData('cagdash'); if (D.err) return v25Err(D.err); if (D.empty) return D.empty; const { P, cur: x } = D;
  const N = UI.gpDays || 14; let S; try { S = await rpc2('org_pot_stats', { p_pot: x.id, p_days: N === 'all' ? 365 : N }); } catch (e) { return v25Err(e); }
  const pg = gvPage(x), pct = x.goal ? S.collected / x.goal * 100 : 0, avg = S.count ? Math.round(S.collected / S.count) : 0, open = pStatus(x, S.collected)[0] === 'En cours' && x.published !== false;
  const days = Math.max(0, Math.ceil((ts(x.ends_at) - Date.now()) / DAY)), url = location.origin + location.pathname + '#/cagnotte/' + x.id;
  const pts = N === 'all' ? S.days.filter((d, i) => S.days.slice(0, i + 1).some(z => +z.n)) : S.days, mx = Math.max(1, ...pts.map(d => +d.amount));
  const M = S.methods, mt = Math.max(1, +M.wallet + +M.online + +M.other);
  return `<div class="gv gv-gala gvo" style="${gvStyle(pg)}"><div class="gvo-in">${gvoHead('ESPACE ORGANISATEUR · CAGNOTTES', 'Tableau de bord', 'Bonjour ' + esc(firstName()) + ', voici où en sont vos cagnottes.', `<a class="gv-btn o" href="#/cagnotte/${x.id}">${ic('eye')} Voir la page publique</a><a class="gv-btn" href="#/org/cagnottes" data-a="pEdit2" data-id="new">${ic('plus')} Créer une cagnotte</a>`)}
  ${gpChips(P, x, 'cagdash')}
  <div class="gvo-top gp-top"><div class="gvo-img" style="${safeUrl(x.image_url) ? `background-image:url('${esc(x.image_url)}')` : ''}"><span>${esc(x.org_name || '')}</span></div>
    <div class="gvo-tm"><div class="gv-tags"><span class="gv-tag ${open ? '' : 'd'}">● ${open ? 'Collecte ouverte' : esc(x.published === false ? 'Brouillon' : pStatus(x, S.collected)[0])}</span><span class="gv-tag d">${ic('eye')} ${x.is_public ? 'Publique' : 'Privée (lien seulement)'}</span></div>
      <h2 class="gv-h1 s">${esc(x.name)}</h2><p class="gv-mut">${ic('cal')} Clôture le ${dFmt(x.ends_at)} · ${ic('users')} ${num(S.count)} contributeur(s)</p>
      <div class="gp-goalrow"><b>${money(S.collected, x.currency)}</b><small>collectés</small><span>sur ${money(x.goal, x.currency)} · <b>${Math.round(pct)} %</b></span></div><div class="gv-bar2 big"><i style="width:${Math.min(100, pct).toFixed(1)}%"></i></div>
      <div class="gvo-link"><span>${esc(url.replace(/^https?:\/\//, ''))}</span><button class="gv-ib" data-a="gvCopy" data-v="${esc(url)}" aria-label="Copier">${ic('list')}</button></div>
      <div class="row"><button class="gv-btn o s" data-a="gvQr" data-v="${esc(url)}" data-t="${esc(x.name)}">QR code</button><button class="gv-btn o s" data-a="shareLink" data-url="${esc(url)}" data-title="${esc(x.name)}">Partager</button></div></div>
    <div class="gvo-cd"><small>TEMPS RESTANT</small>${open ? `<b class="gp-days">${days}</b><span class="gv-mut">jour${days > 1 ? 's' : ''}</span>` : '<b class="gv-tag d">Terminé</b>'}<span class="gv-mut xs">Clôture le ${dFmt(x.ends_at)} à ${hFmt(x.ends_at)}</span>
      <a class="gv-btn full" href="${waUrl('Merci pour votre soutien ! Il reste ' + days + ' jours pour « ' + x.name + ' » :', url)}" target="_blank" rel="noopener noreferrer">${ic('msg')} Relancer sur WhatsApp</a><button class="gv-link" data-a="pEdit2" data-id="${x.id}">Modifier la cagnotte</button></div></div>
  <div class="gvo-k">${[['card', 'Montant collecté', money(S.collected, x.currency), 'Toutes contributions confirmées', 1], ['users', 'Contributeurs', num(S.count), 'dont ' + num(S.week) + ' cette semaine'], ['chart', 'Contribution moyenne', money(avg, x.currency), 'Par contributeur'], ['trophy', 'Objectif atteint', Math.round(pct) + ' %', 'sur ' + money(x.goal, x.currency)]].map(([i, l, v, s, hot]) => `<div class="${hot ? 'hot' : ''}"><span class="gvo-ki">${ic(i)}</span><small>${l}</small><b>${v}</b><span>${s}</span></div>`).join('')}</div>
  <div class="gvo-2"><div class="gvo-c"><div class="row between"><div><h3>Contributions par jour</h3><small class="gv-mut">${N === 'all' ? 'Depuis le début' : 'Les ' + N + ' derniers jours'}</small></div><div class="gvo-seg">${[[7, '7 j'], [14, '14 j'], ['all', 'Tout']].map(([n, l]) => `<button class="${N === n ? 'on' : ''}" data-a="gpDays" data-v="${n}">${l}</button>`).join('')}</div></div>
      <div class="gvo-ch">${pts.map((d, i) => `<span title="${dFmt(d.d + 'T12:00')} : ${money(d.amount)} · ${num(d.n)} contribution(s)"><i class="${i === pts.length - 1 ? 'on' : ''}" style="height:${(d.amount / mx * 100).toFixed(1)}%"></i><small>${pts.length > 16 ? '' : i === pts.length - 1 ? 'Auj.' : new Date(d.d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'narrow' }).toUpperCase()}</small></span>`).join('')}</div></div>
    <div class="gvo-c"><h3>Moyens de paiement</h3><small class="gv-mut">Part des montants collectés</small>${[['Paiement mobile ou carte (LengoPay)', M.online], ['Portefeuille FatiBillets', M.wallet], ...(+M.other ? [['Autre', M.other]] : [])].map(([l, v]) => `<div class="gvo-m"><span>${l}</span><b>${Math.round(v / mt * 100)} %</b><div class="gv-bar2"><i style="width:${(v / mt * 100).toFixed(1)}%"></i></div></div>`).join('')}<p class="gv-mut xs">Le détail Orange Money, MTN MoMo ou carte est choisi par le contributeur sur la page LengoPay.</p></div></div>
  <div class="gvo-2 b"><div class="gvo-c"><h3>Mots de soutien récents</h3>${S.messages.length ? `<span class="gv-tag d" style="align-self:flex-start">${num(S.messages.length)} message(s)</span>${S.messages.slice(0, 4).map(m => `<div class="gp-msg"><span class="gv-lav"><span class="gv-ini">${m.anon ? ic('user') : esc(initials(m.name))}</span></span><span><b>${esc(m.name)}</b><small>${gpAgo(m.at)}</small><em>« ${esc(m.message)} »</em></span><span class="gv-tag d">${m.anon ? 'Montant masqué' : money(m.amount)}</span></div>`).join('')}` : '<p class="gv-mut">Aucun message pour le moment. Les contributeurs peuvent laisser un mot au moment de payer.</p>'}</div>
    <div class="gvo-c"><div class="row between"><h3>Dernières contributions</h3><a class="gv-link" href="#/org/cagcontrib/${x.id}">Tout voir ›</a></div>${S.recent.length ? `<div class="tw"><table class="gvo-t"><tr><th>Heure</th><th>Contributeur</th><th class="n">Montant</th><th>Moyen</th><th>Statut</th></tr>${S.recent.slice(0, 6).map(r => `<tr><td class="nowrap">${gpAgo(r.at)}</td><td><b>${esc(r.anon ? 'Anonyme' : r.name)}</b></td><td class="n">${money(r.amount, x.currency)}</td><td>${esc(r.method)}</td><td><span class="gvo-st ${r.status === 'confirme' ? 'ok' : 'b'}">● ${r.status === 'confirme' ? 'Confirmée' : 'En attente'}</span></td></tr>`).join('')}</table></div>` : '<p class="gv-mut">Aucune contribution pour le moment.</p>'}</div></div></div></div>`;
};

/* ---------- contributions & reversements ---------- */
ORG_R.cagcontrib = async () => {
  const D = await gpData('cagcontrib'); if (D.err) return v25Err(D.err); if (D.empty) return D.empty; const { P, cur: x } = D;
  let S; try { S = await rpc2('org_pot_stats', { p_pot: x.id, p_days: 30 }); } catch (e) { return v25Err(e); }
  await loadData().catch(() => null); const rate = gvcRate('commission_donations'), comm = rate == null ? null : Math.round(S.collected * rate);
  const f = norm(UI.gpQ || ''), L = S.recent.filter(r => !f || norm([r.name, r.phone, r.method].join(' ')).includes(f)), pg = Math.max(1, Math.ceil(L.length / 12)), cp = Math.min(UI.gpPg || 1, pg);
  window.__gpRecent = { x, L: S.recent };
  return `<div class="gv gv-gala gvo"><div class="gvo-in">${gvoHead(esc(x.name).toUpperCase(), 'Contributions &amp; reversements', 'Chaque contribution confirmée, et ce qui vous revient.', `<button class="gv-btn o" data-a="gpCsv">${ic('download')} Exporter (Excel)</button>`)}${gpChips(P, x, 'cagcontrib')}
  <div class="gvo-2"><div class="gvo-c bal"><small class="gv-kick">MONTANT COLLECTÉ</small><b class="gvo-big">${money(S.collected, x.currency)}</b><p class="gv-mut">${num(S.count)} contribution(s) confirmée(s)</p><div class="row"><a class="gv-btn" href="#/org/finances">${ic('arrow')} Demander un reversement</a><a class="gv-btn o" href="#/org/finances">Historique des reversements</a></div><p class="gv-mut xs">Les reversements se demandent dans « Finances » : solde disponible pour toutes vos activités.</p></div>
    <div class="gvo-c"><h3>Détail</h3><div class="gvo-split"><i style="flex:${rate == null ? 1 : 1 - rate}"></i>${rate ? `<i class="c" style="flex:${rate}"></i>` : ''}</div><div class="gvo-dl"><span>Montant collecté</span><b>${money(S.collected, x.currency)}</b><span>Commission FatiBillet${rate != null ? ' (' + Math.round(rate * 1000) / 10 + ' %)' : ''}</span><b>${comm == null ? 'à définir' : '− ' + money(comm, x.currency)}</b><span class="t">Net pour vous</span><b class="t">${comm == null ? '—' : money(S.collected - comm, x.currency)}</b></div></div></div>
  <div class="gvo-c"><div class="row between"><div><h3>Contributions</h3><small class="gv-mut">Confirmées et en attente de paiement</small></div><label class="gv-search">${ic('search')}<input data-i="gpQ" value="${esc(UI.gpQ || '')}" placeholder="Nom, numéro ou moyen"></label></div>
    ${L.length ? `<div class="tw"><table class="gvo-t"><tr><th>Date</th><th>Contributeur</th><th>Téléphone</th><th class="n">Montant</th><th>Moyen</th><th>Statut</th></tr>${L.slice((cp - 1) * 12, cp * 12).map(r => `<tr><td class="nowrap">${dFmt(r.at)} · ${hFmt(r.at)}</td><td><b>${esc(r.anon ? 'Anonyme' : r.name)}</b></td><td>${r.phone ? maskP(r.phone) : '—'}</td><td class="n"><b>${money(r.amount, x.currency)}</b></td><td>${esc(r.method)}</td><td><span class="gvo-st ${r.status === 'confirme' ? 'ok' : 'b'}">● ${r.status === 'confirme' ? 'Confirmée' : 'En attente'}</span></td></tr>`).join('')}</table></div>
    <div class="row between"><small class="gv-mut">${L.length} contribution(s)</small>${pg > 1 ? `<div class="gvo-seg">${Array.from({ length: pg }, (_, i) => `<button class="${cp === i + 1 ? 'on' : ''}" data-a="gpPg" data-v="${i + 1}">${i + 1}</button>`).join('')}</div>` : ''}</div>` : '<p class="gv-mut">Aucune contribution.</p>'}</div></div></div>`;
};

/* ---------- page publique de la cagnotte ---------- */
ORG_R.pagepot = async () => {
  const D = await gpData('pagepot'); if (D.err) return v25Err(D.err); if (D.empty) return D.empty; const { P, cur: x } = D;
  let page = {}; try { const r = await q(sb.from('pots').select('page').eq('id', x.id).maybeSingle()); page = (r && r.page) || {}; } catch (e) { /* base v21 absente */ }
  const Pp = UI.gpP && UI.gpP.id === x.id ? UI.gpP.p : gvPage({ page }); UI.gpP = { id: x.id, p: Pp }; const url = location.origin + location.pathname + '#/cagnotte/' + x.id;
  const sw = (k, t, s, i) => `<div class="gvo-sw">${ic(i)}<span><b>${t}</b><small>${s}</small></span><label class="sw17"><input type="checkbox" data-ch="gpShow" data-k="${k}" ${Pp.show[k] ? 'checked' : ''}><i></i></label></div>`;
  return `<div class="gv gv-gala gvo"><div class="gvo-in">${gvoHead(esc(x.name).toUpperCase(), 'Page publique', 'Personnalisez la page de votre cagnotte.', `<a class="gv-btn o" href="#/cagnotte/${x.id}">${ic('eye')} Voir la page</a><button class="gv-btn" data-a="gpSave" data-id="${x.id}">${ic('check')} Publier les modifications</button>`)}${gpChips(P, x, 'pagepot')}
  <div class="gvo-pp"><div class="stack">
    <div class="gvo-c"><h3>Adresse de la page</h3><small class="gv-mut">Partagez ce lien sur WhatsApp, Facebook et vos affiches.</small><div class="gvo-link"><span>${esc(url.replace(/^https?:\/\//, ''))}</span></div><div class="row"><button class="gv-btn o s" data-a="gvCopy" data-v="${esc(url)}">Copier</button><button class="gv-btn o s" data-a="gvQr" data-v="${esc(url)}" data-t="${esc(x.name)}">QR code</button></div></div>
    <div class="gvo-c"><h3>Style de la page</h3><b class="gv-lbl">Thème</b><div class="gvo-th">${[['gala', 'Gala nuit', 'Bleu nuit et détails dorés'], ['ivoire', 'Ivoire classique', 'Fond clair et encre marine']].map(([k, t, s]) => `<button class="${Pp.theme === k ? 'on' : ''}" data-a="gpSet" data-k="theme" data-v="${k}"><i class="${k}"></i><span><b>${t}</b><small>${s}</small></span></button>`).join('')}</div>
      <b class="gv-lbl">Couleur d'accent</b><div class="gvo-acc">${Object.entries(GV_ACC).map(([k, v]) => `<button class="${Pp.accent === k ? 'on' : ''}" data-a="gpSet" data-k="accent" data-v="${k}"><i style="background:${v}"></i><small>${GV_ACC_L[k]}</small></button>`).join('')}</div></div>
    <div class="gvo-c"><h3>Message</h3><small class="gv-mut">L'affiche et les photos se règlent dans « Cagnottes » (modifier).</small><label class="gv-f">Slogan<input data-i="gpTxt" data-k="slogan" maxlength="120" value="${esc(Pp.slogan)}" placeholder="Ensemble, faisons la différence"></label><label class="gv-f">Message d'accueil<textarea data-i="gpTxt" data-k="welcome" maxlength="600" rows="3">${esc(Pp.welcome)}</textarea></label></div>
    <div class="gvo-c"><h3>Sections affichées</h3>${sw('countdown', 'Compte à rebours', 'Jours restants avant la clôture.', 'clock')}${sw('whatsapp', 'Bouton « Partager sur WhatsApp »', 'Pour faire connaître la cagnotte en un clic.', 'msg')}</div>
  </div><aside class="gvo-c gvo-prev"><small class="gv-kick">APERÇU</small><div class="gvo-phone"><div class="gvo-phone-in gv gv-${Pp.theme}" style="${gvStyle(Pp)}"><div class="gv-hero mini" style="${safeUrl(x.image_url) ? `background-image:linear-gradient(180deg,rgba(11,17,36,.5),rgba(11,17,36,.9)),url('${esc(x.image_url)}')` : ''}"><span class="gv-kick">CAGNOTTE SOLIDAIRE</span><b class="gv-h1 xs">${esc(x.name)}</b>${Pp.slogan ? `<small>${esc(Pp.slogan)}</small>` : ''}<div class="gp-goal"><div class="row between"><b>${money(x.collected, x.currency)}</b><span>sur ${money(x.goal, x.currency)}</span></div><div class="gv-bar2 big"><i style="width:${Math.min(100, x.goal ? x.collected / x.goal * 100 : 0).toFixed(1)}%"></i></div></div>${Pp.show.countdown ? gvCd(x.ends_at) : ''}<span class="gv-btn s full">Contribuer maintenant</span></div></div></div><small class="gv-mut">Touchez un thème, une couleur ou une section pour voir le résultat, puis « Publier les modifications ».</small></aside></div></div></div>`;
};

Object.assign(A, {
  gpDays(el) { UI.gpDays = el.dataset.v === 'all' ? 'all' : +el.dataset.v; render(); },
  gpPg(el) { UI.gpPg = +el.dataset.v; render(); },
  gpSet(el) { UI.gpP.p = { ...UI.gpP.p, [el.dataset.k]: el.dataset.v }; render(); },
  async gpSave(el) { try { await rpc2('set_pot_page', { p_id: el.dataset.id, p: UI.gpP.p }); UI.gpP = null; toast('Page de la cagnotte mise à jour.'); await render(); } catch (e) { toast(/function|schema/i.test(e.message) ? 'La base v21 n\'est pas encore installée.' : e.message); } },
  pEdit2(el) { UI.pEdit = el.dataset.id; location.hash = '#/org/cagnottes'; },
  gpCsv() { const D = window.__gpRecent; if (!D) return; download('contributions-' + D.x.name.replace(/[^\w-]+/g, '-').slice(0, 40) + '.csv', [['Date', 'Contributeur', 'Téléphone', 'Montant', 'Devise', 'Moyen', 'Statut'], ...D.L.map(r => [dtFmt(r.at), r.anon ? 'Anonyme' : r.name, r.phone || '', r.amount, D.x.currency, r.method, r.status === 'confirme' ? 'Confirmée' : 'En attente'])]); },
});
Object.assign(I, {
  gpQ(v) { UI.gpQ = v; UI.gpPg = 1; const el = document.activeElement, pos = el && el.selectionStart; render().then(() => { const n = $('[data-i="gpQ"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* champ */ } } }); },
  gpTxt(v) { const k = document.activeElement && document.activeElement.dataset.k; if (k && UI.gpP) UI.gpP.p = { ...UI.gpP.p, [k]: v }; },
});
document.addEventListener('change', e => { const el = e.target; if (el.dataset && el.dataset.ch === 'gpShow' && UI.gpP) { UI.gpP.p = { ...UI.gpP.p, show: { ...UI.gpP.p.show, [el.dataset.k]: el.checked } }; render(); } });

// boot() est désormais appelé par modules27.js.
