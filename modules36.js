'use strict';
/* FatiBillets — lot 46 : historique public des votes et annulation d'un vote payé par la Direction.
   - Page d'un candidat : section « Ils ont voté pour … » (prénom + initiale, « Anonyme » si demandé, nombre de votes, heure),
     « Voir plus » par tranches de 30. Page du concours : lien « Historique » sur chaque carte (fenêtre).
   - Organisateur : interrupteur « Historique des votants » dans Résultats (affiché par défaut).
   - Direction : onglet « Tous les votes » (tous les concours de tous les organisateurs, filtres, recherche),
     « Annuler le vote » avec motif et remboursement sur le portefeuille du client ou à la main, puis « Remboursé ».
   Nécessite la base v30 (supabase/schema_v30.sql). Chargé après modules35.js. */

const vh36Ago = t => {
  const s = Math.max(0, (Date.now() - ts(t)) / 1000);
  if (s < 60) return 'à l\'instant'; if (s < 3600) return 'il y a ' + Math.floor(s / 60) + ' min'; if (s < 86400) return 'il y a ' + Math.floor(s / 3600) + ' h';
  if (s < 7 * 86400) return 'il y a ' + Math.floor(s / 86400) + ' j'; return dFmt(t);
};
const vh36Ini = n => n === 'Anonyme' ? '?' : String(n || '?').split(' ').map(w => w[0] || '').join('').slice(0, 2).toUpperCase();
const vh36Row = x => `<li class="vh36-i"><span class="vh36-av ${x.name === 'Anonyme' ? 'anon' : ''}">${esc(vh36Ini(x.name))}</span><span class="vh36-n"><b>${esc(x.name)}</b><small>${vh36Ago(x.at)}</small></span><span class="vh36-q">${num(x.qty)} vote${+x.qty > 1 ? 's' : ''}</span></li>`;
async function vh36Load(cand, before) { try { return await rpc2('vote_history', { p_candidate: cand, p_before: before || null }); } catch (e) { return { enabled: false }; } }
function vh36List(R, cand) {
  const L = R.items || [];
  if (!L.length) return '<p class="gv-mut vh36-empty">Aucun vote confirmé pour le moment. Soyez le premier !</p>';
  return `<ul class="vh36-l">${L.map(vh36Row).join('')}</ul>${L.length >= 30 ? `<div class="vh36-more"><button class="gv-btn o s" data-a="vh36More" data-id="${cand}" data-before="${esc(L[L.length - 1].at)}">Voir plus</button></div>` : ''}`;
}

/* ---------- 1. PAGE DU CANDIDAT : SECTION HISTORIQUE ---------- */
async function vh36Candidate() {
  const m = /^#\/candidat\/([^/]+)\/([^/?]+)/.exec(location.hash || ''); if (!m) return;
  const host = $('.gv-cp-in'); if (!host || $('#vh36')) return;
  const R = await vh36Load(m[2]); if (!R.enabled || $('#vh36')) return;
  const name = ($('.gv-cp-m .gv-h1') || {}).textContent || '';
  host.insertAdjacentHTML('afterend', `<section class="vh36" id="vh36"><div class="vh36-h"><div><span class="gv-kick">HISTORIQUE DES VOTES</span><h2>Ils ont voté pour ${esc(name.split(' ')[0] || 'ce candidat')}</h2></div><span class="vh36-c"><b>${num(R.voters || 0)}</b> votant${+R.voters > 1 ? 's' : ''}</span></div>
    <div class="vh36-b" id="vh36-b">${vh36List(R, m[2])}</div><p class="gv-mut xs vh36-p">${ic('shield')} Seuls le prénom et l'initiale du nom sont affichés. Les votants anonymes apparaissent comme « Anonyme ».</p></section>`);
}
/* ---------- 2. PAGE DU CONCOURS : LIEN « HISTORIQUE » SUR LES CARTES ---------- */
function vh36Cards() {
  if (!/^#\/vote\//.test(location.hash || '')) return;
  document.querySelectorAll('.gv-card:not(.mini) .gv-ca').forEach(ca => {
    if (ca.querySelector('.vh36-btn')) return;
    const a = ca.closest('.gv-card').querySelector('a[href^="#/candidat/"]'), id = a && a.getAttribute('href').split('/')[3]; if (!id) return;
    ca.insertAdjacentHTML('beforeend', `<button class="gv-ib vh36-btn" data-a="vh36Open" data-id="${esc(id)}" title="Historique des votes" aria-label="Historique des votes">${ic('clock') || '⏱'}</button>`);
  });
}
const _render36 = render;
render = async function () {
  const r = await _render36.apply(this, arguments);
  try { vh36Cards(); await vh36Candidate(); } catch (e) { /* section facultative */ }
  return r;
};
Object.assign(A, {
  async vh36Open(el) {
    const R = await vh36Load(el.dataset.id);
    if (!R.enabled) return toast('L\'organisateur a choisi de ne pas afficher l\'historique des votes.');
    const card = el.closest('.gv-card'), nm = card ? (card.querySelector('.gv-cn') || {}).textContent : '';
    modal(`<div class="vh36 vh36-m"><div class="vh36-h"><div><span class="gv-kick">HISTORIQUE DES VOTES</span><h2 style="margin:4px 0 0">${esc(nm || 'Candidat')}</h2></div><span class="vh36-c"><b>${num(R.voters || 0)}</b> votant${+R.voters > 1 ? 's' : ''}</span></div>
      <div class="vh36-b" id="vh36-b">${vh36List(R, el.dataset.id)}</div><div class="row between" style="margin-top:12px"><a class="btn s" href="#/candidat/${esc((location.hash.split('/')[2] || ''))}/${esc(el.dataset.id)}" data-a="close">Voir le profil et voter</a><button class="btn s ghost" data-a="close">Fermer</button></div></div>`);
  },
  async vh36More(el) {
    el.disabled = true; const R = await vh36Load(el.dataset.id, el.dataset.before), box = el.closest('.vh36-b'), ul = box && box.querySelector('.vh36-l');
    el.parentElement.remove(); if (!ul || !R.enabled) return;
    ul.insertAdjacentHTML('beforeend', (R.items || []).map(vh36Row).join(''));
    if ((R.items || []).length >= 30) box.insertAdjacentHTML('beforeend', `<div class="vh36-more"><button class="gv-btn o s" data-a="vh36More" data-id="${esc(el.dataset.id)}" data-before="${esc(R.items[R.items.length - 1].at)}">Voir plus</button></div>`);
  },
});

/* ---------- 3. ORGANISATEUR : INTERRUPTEUR « HISTORIQUE DES VOTANTS » ---------- */
const _orgVotes36 = ORG_R.votes;
ORG_R.votes = async (...args) => {
  const h = await _orgVotes36(...args);
  if (!/name="show_votes"/.test(h) || /name="show_voters"/.test(h)) return h;
  let on = true;
  const id = (/data-f="gvcSave"[^>]*data-id="([^"]+)"/.exec(h) || [])[1];
  if (id) { try { const r = await q(sb.from('vote_campaigns').select('page').eq('id', id).maybeSingle()); on = !(r && r.page && r.page.show && r.page.show.voters === false); } catch (e) { /* défaut */ } }
  const sw = gvcSw('show_voters', on, 'Historique des votants', 'Liste publique des votes de chaque candidat : prénom + initiale, nombre de votes, heure. Seulement si le nombre de votes est affiché.');
  return h.replace(/(<div class="gvo-sw">(?:(?!<div class="gvo-sw">)[\s\S])*?name="show_votes"[\s\S]*?<\/label><\/div>)/, '$1' + sw);
};
const _gvcSave36 = F.gvcSave;
F.gvcSave = async (f, form) => {
  const want = !!f.get('show_voters'), had = !!form.querySelector('[name="show_voters"]'), id0 = form.dataset.id;
  let since = null; if (!id0) since = new Date(Date.now() - 10 * 60000).toISOString();
  await _gvcSave36(f, form);
  if (!had) return;
  try {
    let id = id0;
    if (!id) { const L = await q(sb.from('vote_campaigns').select('id,created_at').eq('organizer_id', ME.id).order('created_at', { ascending: false }).limit(1)); id = L[0] && ts(L[0].created_at) >= ts(since) ? L[0].id : null; }
    if (!id) return;
    const r = await q(sb.from('vote_campaigns').select('page').eq('id', id).maybeSingle()), page = (r && r.page) || {};
    if (((page.show || {}).voters !== false) === want) return;
    page.show = { ...(page.show || {}), voters: want };
    await rpc2('set_vote_page', { p_id: id, p: page });
  } catch (e) { toast('Historique des votants : ' + (/function|schema/i.test(e.message) ? 'base v30 à installer.' : e.message)); }
};

/* ---------- 4. DIRECTION : TOUS LES VOTES ---------- */
ADMIN_TABS.push(['votes', 'Tous les votes']); TAB_PERM.votes = 'activites';
try { const g = ADM_GROUPS.find(x => x[1].includes('activites')); if (g && !g[1].includes('votes')) g[1].splice(g[1].indexOf('activites') + 1, 0, 'votes'); } catch (e) { /* menu par défaut */ }
UI.av36 = UI.av36 || { campaign: '', candidate: '', status: 'tous', q: '' };
const AV36_ST = x => x.cancelled_at ? (x.status === 'a_rembourser' ? ['Annulé · à rembourser', 'red'] : x.refund_method === 'portefeuille' ? ['Annulé · remboursé (portefeuille)', 'gray'] : x.refund_method === 'aucun' ? ['Annulé (gratuit)', 'gray'] : ['Annulé · remboursé', 'gray']) : ['Payé', 'green'];
ADMIN_R.votes = async () => {
  const F0 = UI.av36; let X;
  try { X = await rpc2('admin_votes', { p: F0 }); } catch (e) { return `<div class="card pad"><h2>Votes indisponibles</h2><p class="mut">${esc(e.message)}</p><p class="sm">Si le message parle d'une fonction introuvable, la base <b>v30</b> (supabase/schema_v30.sql) n'est pas encore installée.</p></div>`; }
  window.__av36 = X.rows;
  const L = X.rows || [], tot = L.filter(x => !x.cancelled_at).reduce((s, x) => s + +x.amount, 0), nv = L.filter(x => !x.cancelled_at).reduce((s, x) => s + +x.qty, 0);
  const filters = `<form class="av36-f" data-f="av36Filter"><select name="campaign" data-i="av36Camp"><option value="">Tous les concours</option>${X.campaigns.map(k => `<option value="${k.id}" ${F0.campaign === k.id ? 'selected' : ''}>${esc(k.name)}${k.org ? ' — ' + esc(k.org) : ''}</option>`).join('')}</select>
    <select name="candidate" ${F0.campaign ? '' : 'disabled'}><option value="">Tous les candidats</option>${(X.candidates || []).map(c => `<option value="${c.id}" ${F0.candidate === c.id ? 'selected' : ''}>${c.number ? 'N° ' + c.number + ' — ' : ''}${esc(c.name)}</option>`).join('')}</select>
    <select name="status">${[['tous', 'Payés et annulés'], ['confirme', 'Payés'], ['annule', 'Annulés'], ['a_rembourser', 'À rembourser']].map(([k, l]) => `<option value="${k}" ${F0.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <input name="q" value="${esc(F0.q)}" placeholder="Nom, téléphone, e-mail, réf. paiement"><button class="btn s">Filtrer</button>${L.length ? '<button type="button" class="btn s ghost" data-a="av36Csv">Exporter (Excel/CSV)</button>' : ''}</form>`;
  const kpi = `<div class="kpis"><div class="kpi hot"><small>Votes payés (liste)</small><b>${num(nv)}</b><span class="xs">${money(tot)}</span></div><div class="kpi"><small>Votes à rembourser</small><b>${num(X.to_refund || 0)}</b><span class="xs">${money(X.to_refund_amount || 0)}</span></div></div>`;
  const rows = L.map(x => `<tr class="${x.cancelled_at ? 'av36-off' : ''}"><td class="sm nowrap">${dtFmt(x.at)}</td><td><b>${esc(x.campaign)}</b><div class="xs mut">${esc(x.org || '')}</div></td><td>${x.number ? `<span class="xs mut">N° ${x.number}</span> ` : ''}${esc(x.candidate || '')}</td>
    <td><b>${esc(x.buyer)}</b>${x.anon ? ' <span class="xs mut">(anonyme en public)</span>' : ''}<div class="xs mut">${esc(x.phone || '')}${x.email ? ' · ' + esc(x.email) : ''}</div></td>
    <td class="n">${num(x.qty)}</td><td class="n"><b>${money(x.amount, x.currency)}</b><div class="xs mut">${x.wallet ? 'Portefeuille' : x.pay_id ? 'LengoPay' : +x.amount ? '' : 'Gratuit'}</div></td>
    <td>${badge(AV36_ST(x))}${x.cancel_reason ? `<div class="xs mut">« ${esc(x.cancel_reason)} »</div>` : ''}${x.refund_ref ? `<div class="xs mut">Réf. ${esc(x.refund_ref)}</div>` : ''}</td>
    <td class="r nowrap">${!x.cancelled_at ? `<button class="btn s danger" data-a="av36Cancel" data-id="${x.id}">Annuler le vote</button>` : x.status === 'a_rembourser' ? `<button class="btn s ok" data-a="av36Done" data-id="${x.id}">Marquer remboursé</button>` : ''}</td></tr>`).join('');
  return `<div class="stack">${kpi}<div class="card pad stack"><div><h2 style="margin:0">Tous les votes</h2><p class="sm mut" style="margin:2px 0 0">Votes payés de tous les concours et de tous les organisateurs (300 plus récents selon les filtres). Annuler un vote le retire aussitôt du classement ; rien n'est supprimé.</p></div>${filters}
    ${L.length ? `<div class="tw"><table class="av36-t"><tr><th>Date</th><th>Concours</th><th>Candidat</th><th>Votant</th><th class="n">Votes</th><th class="n">Montant</th><th>Statut</th><th></th></tr>${rows}</table></div>` : '<p class="sm mut">Aucun vote ne correspond.</p>'}</div></div>`;
};
I.av36Camp = v => { UI.av36 = { ...UI.av36, campaign: v, candidate: '' }; render(); };
F.av36Filter = async f => { UI.av36 = { campaign: f.get('campaign') || '', candidate: f.get('candidate') || '', status: f.get('status') || 'tous', q: (f.get('q') || '').trim() }; await render(); };
Object.assign(A, {
  av36Cancel(el) {
    const x = (window.__av36 || []).find(r => r.id === el.dataset.id); if (!x) return;
    const free = !+x.amount, canW = x.account && x.currency === 'GNF';
    modal(`<form class="stack" data-f="av36DoCancel" data-id="${x.id}"><h2 style="margin:0">Annuler ce vote ?</h2>
      <div class="av36-sum"><div><small>Votant</small><b>${esc(x.buyer)}</b><span>${esc(x.phone || '')}</span></div><div><small>Pour</small><b>${esc(x.candidate || '')}</b><span>${esc(x.campaign)}</span></div><div><small>Votes · montant</small><b>${num(x.qty)} · ${money(x.amount, x.currency)}</b><span>${dtFmt(x.at)}</span></div></div>
      <label class="f">Motif (obligatoire, journalisé)<textarea name="reason" required minlength="4" rows="2" placeholder="Ex. Fraude signalée, paiement contesté, erreur de candidat…"></textarea></label>
      ${free ? '<p class="sm mut" style="margin:0">Vote gratuit : rien à rembourser.</p><input type="hidden" name="refund" value="manuel">' : `<div class="f"><span>Remboursement de ${money(x.amount, x.currency)}</span>
        <label class="av36-r ${canW ? '' : 'dis'}"><input type="radio" name="refund" value="portefeuille" ${canW ? '' : 'disabled'}><span><b>Sur le portefeuille FatiBillets du client</b><small>${canW ? 'Immédiat : le client est prévenu et peut réutiliser ou retirer son solde.' : 'Impossible : ce votant n\'a pas de compte FatiBillets' + (x.currency !== 'GNF' ? ' (ou le montant n\'est pas en GNF)' : '') + '.'}</small></span></label>
        <label class="av36-r"><input type="radio" name="refund" value="manuel" checked><span><b>À la main (Orange Money / MTN)</b><small>Le vote passe en « à rembourser » : envoyez ${money(x.amount, x.currency)} au ${esc(x.phone || 'numéro du votant')}, puis cliquez « Marquer remboursé ».</small></span></label></div>`}
      <p class="xs mut" style="margin:0">Les ${num(x.qty)} vote(s) sont retirés du classement immédiatement. Le paiement n'est pas supprimé : il reste visible ici et dans le journal.</p>
      <div class="row"><button class="btn danger">Annuler le vote</button><button type="button" class="btn ghost" data-a="close">Retour</button></div></form>`);
  },
  av36Done(el) {
    const x = (window.__av36 || []).find(r => r.id === el.dataset.id); if (!x) return;
    modal(`<form class="stack" data-f="av36DoDone" data-id="${x.id}"><h2 style="margin:0">Remboursement effectué ?</h2><p class="sm" style="margin:0">Confirmez que ${money(x.amount, x.currency)} ont été envoyés à <b>${esc(x.buyer)}</b> (${esc(x.phone || '')}).</p>
      <label class="f">Référence du transfert (facultatif)<input name="ref" maxlength="80" placeholder="Ex. ID de transaction Orange Money"></label><div class="row"><button class="btn ok">Marquer remboursé</button><button type="button" class="btn ghost" data-a="close">Retour</button></div></form>`);
  },
  av36Csv() { download('votes.csv', [['Date', 'Concours', 'Organisateur', 'Candidat', 'Votant', 'Téléphone', 'E-mail', 'Votes', 'Montant', 'Devise', 'Paiement', 'Statut', 'Motif', 'Réf. remboursement'], ...(window.__av36 || []).map(x => [dtFmt(x.at), x.campaign, x.org, x.candidate, x.buyer, x.phone, x.email, x.qty, x.amount, x.currency, x.wallet ? 'Portefeuille' : x.pay_id || '', AV36_ST(x)[0], x.cancel_reason || '', x.refund_ref || ''])]); },
});
F.av36DoCancel = async (f, form) => {
  const how = f.get('refund') || 'manuel';
  const r = await rpc2('admin_cancel_vote', { p_id: form.dataset.id, p_reason: (f.get('reason') || '').trim(), p_refund: how });
  $('#dlg').close(); toast(r === 'portefeuille' ? 'Vote annulé et remboursé sur le portefeuille du client.' : r === 'aucun' ? 'Vote annulé.' : 'Vote annulé : remboursement à faire à la main.'); await render();
};
F.av36DoDone = async (f, form) => {
  await rpc2('admin_vote_refunded', { p_id: form.dataset.id, p_ref: (f.get('ref') || '').trim() });
  $('#dlg').close(); toast('Remboursement enregistré.'); await render();
};

// boot() est désormais appelé par modules37.js.
