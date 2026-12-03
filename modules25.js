'use strict';
/* FatiBillets — v31 : portefeuille de chaque utilisateur.
   Mon portefeuille (#/compte/portefeuille) : solde, recharge par LengoPay, historique, demande de retrait.
   Paiement avec le solde : commandes de billets, votes, contributions, trajets, frais de candidature.
   Remboursements des billets et places de transport payés avec le portefeuille : recrédités automatiquement (base).
   Direction : rubrique « Portefeuilles » (soldes, retraits à payer ou refuser).
   Nécessite la base v24. Chargé après modules24.js. */

const WK = { recharge: ['Recharge', 'download', 'w-in'], paiement: ['Paiement', 'cash', 'w-out'], remboursement: ['Remboursement', 'arrow', 'w-in'], retrait: ['Retrait', 'arrow', 'w-out'], retrait_annule: ['Retrait annulé', 'arrow', 'w-in'], ajustement: ['Ajustement', 'sliders', 'w-in'] };
const WM = { orange_money: 'Orange Money', mtn_momo: 'MTN MoMo' };
const WST = { en_attente: ['En cours de traitement', 'orange'], payee: ['Payé', 'green'], rejetee: ['Refusé, montant recrédité', 'gray'] };
const v24Err = e => /my_wallet|wallet_|schema cache|Could not find/i.test(String(e && e.message)) ? new Error('Le portefeuille n\'est pas encore activé : la mise à jour de la base (v24) doit être installée.') : e;
let WAL = { at: 0, d: null };
async function myWallet(force) {
  if (!ME) return null;
  if (force || !WAL.d || Date.now() - WAL.at > 15000) { try { WAL = { at: Date.now(), d: await rpc2('my_wallet') }; } catch (e) { WAL = { at: Date.now(), d: null }; } }
  return WAL.d;
}

/* =====================================================================
   1. MON PORTEFEUILLE
   ===================================================================== */
AC.portefeuille = async () => {
  let W; try { W = await rpc2('my_wallet'); WAL = { at: Date.now(), d: W }; } catch (e) { return acShell('portefeuille', 'Mon portefeuille', '', `<div class="card pad"><p class="mut">${esc(v24Err(e).message)}</p></div>`); }
  const pend = (W.withdrawals || []).find(w => w.status === 'en_attente'), tab = UI.wTab || 'tout';
  const L = (W.tx || []).filter(t => tab === 'tout' || (tab === 'in' ? t.amount > 0 : t.amount < 0));
  return acShell('portefeuille', 'Mon portefeuille', 'Rechargez une fois, payez ensuite vos billets, votes, cagnottes et trajets en un clic.', `<div class="stack">
  <div class="wl-card"><div><small>Solde disponible</small><b>${money(W.balance)}</b><span>${pend ? 'Retrait en cours : ' + money(pend.amount) : 'Utilisable sur tout FatiBillets'}</span></div><div class="wl-acts"><button class="btn" data-a="wTop">${ic('plus')} Recharger</button><button class="btn wl-o" data-a="wOut" ${W.balance >= 5000 && !pend ? '' : 'disabled'}>${ic('arrow')} Retirer</button></div></div>
  <div class="wl-how">${[['download', 'Rechargez', 'Orange Money, MTN MoMo ou carte, dès 1 000 GNF.'], ['ticket', 'Payez en un clic', 'Billets, votes, cagnottes, trajets, inscriptions.'], ['arrow', 'Remboursé ici', 'Un billet remboursé revient sur votre solde.']].map(([i, t, s]) => `<div><span class="ac-ri">${ic(i)}</span><b>${t}</b><small>${s}</small></div>`).join('')}</div>
  ${(W.withdrawals || []).length ? `<div class="card pad"><h2 style="margin:0 0 8px">Mes retraits</h2>${W.withdrawals.map(w => `<div class="wl-row"><span class="ac-ri">${ic('arrow')}</span><span class="wl-t"><b>${esc(w.ref)} · ${money(w.amount)}</b><small>${esc(WM[w.method] || '')} ${esc(w.phone)} · ${dtFmt(w.created_at)}${w.reason ? ' · ' + esc(w.reason) : ''}</small></span>${badge(WST[w.status] || [w.status, 'gray'])}</div>`).join('')}</div>` : ''}
  <div class="card pad"><div class="row between"><h2 style="margin:0">Historique</h2><div class="chips">${[['tout', 'Tout'], ['in', 'Entrées'], ['out', 'Sorties']].map(([k, l]) => `<button class="chip ${tab === k ? 'on' : ''}" data-a="wTab" data-v="${k}">${l}</button>`).join('')}</div></div>
    ${L.length ? L.map(t => { const k = WK[t.kind] || [t.kind, 'cash', t.amount > 0 ? 'w-in' : 'w-out']; return `<div class="wl-row"><span class="ac-ri ${k[2]}">${ic(k[1])}</span><span class="wl-t"><b>${esc(t.label || k[0])}</b><small>${esc(k[0])} · ${dtFmt(t.created_at)}</small></span><span class="wl-a ${t.amount > 0 ? 'w-in' : 'w-out'}"><b>${t.amount > 0 ? '+' : '−'} ${money(Math.abs(t.amount))}</b><small>Solde ${money(t.balance_after)}</small></span></div>`; }).join('') : '<p class="sm mut">Aucun mouvement pour le moment. Rechargez votre portefeuille pour commencer.</p>'}</div>
  <p class="xs mut">Le portefeuille est en GNF. Une recharge est créditée dès la confirmation du paiement. Les retraits sont vérifiés puis envoyés à la main par l'équipe FATIGLOBAL sur votre numéro Orange Money ou MTN MoMo.</p></div>`);
};
AC_ACT.splice(1, 0, ['portefeuille', 'card', 'Mon portefeuille', '#/compte/portefeuille']);
Object.assign(A, {
  wTab(el) { UI.wTab = el.dataset.v; render(); },
  wTop() { modal(`<h2>Recharger mon portefeuille</h2><form class="stack" data-f="wTop"><div class="chips">${[5000, 10000, 25000, 50000, 100000].map(v => `<button type="button" class="chip" data-a="wPreset" data-v="${v}">${num(v)}</button>`).join('')}</div><label class="f">Montant (GNF)<input name="amount" type="number" min="1000" max="5000000" step="500" required placeholder="Ex. 20 000"></label><p class="xs mut" style="margin:0">Vous serez redirigé vers la page de paiement sécurisée LengoPay (Orange Money, MTN MoMo ou carte). Le montant est crédité dès la confirmation.</p><div class="row"><button class="btn" style="flex:1">${ic('lock')} Recharger</button><button type="button" class="btn ghost" data-a="close">Annuler</button></div></form>`); },
  wPreset(el) { const i = el.closest('form').elements.amount; i.value = el.dataset.v; el.closest('.chips').querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === el)); },
  async wOut() {
    const W = await myWallet(true); if (!W) return;
    modal(`<h2>Retirer de l'argent</h2><p class="sm mut">Solde disponible : <b>${money(W.balance)}</b>. Le montant est bloqué pendant la vérification, puis envoyé sur votre numéro. En cas de refus, il revient sur votre solde.</p><form class="stack" data-f="wOut"><label class="f">Montant (GNF, minimum 5 000)<input name="amount" type="number" min="5000" max="${W.balance}" step="500" required></label><label class="f">Recevoir sur<select name="method"><option value="orange_money">Orange Money</option><option value="mtn_momo">MTN MoMo</option></select></label><label class="f">Numéro<input name="phone" required pattern="[+0-9 ]{8,20}" inputmode="tel" value="${esc(ME.phone || '')}"></label><div class="row"><button class="btn" style="flex:1">Envoyer la demande</button><button type="button" class="btn ghost" data-a="close">Annuler</button></div></form>`);
  },
});
Object.assign(F, {
  async wTop(f) { let id; try { id = await rpc2('wallet_topup', { p_amount: +f.get('amount') }); } catch (e) { throw v24Err(e); } closeModal(); await payLengo(id); },
  async wOut(f) { let r; try { r = await rpc2('wallet_withdraw', { p_amount: +f.get('amount'), p_method: f.get('method'), p_phone: f.get('phone') }); } catch (e) { throw v24Err(e); } closeModal(); WAL.at = 0; toast('Demande ' + r + ' envoyée. L\'équipe FATIGLOBAL vous prévient dès le paiement.'); await render(); },
});

/* =====================================================================
   2. PAYER AVEC LE PORTEFEUILLE
   ===================================================================== */
const payLengo = startPay;
// Avant chaque paiement en ligne d'un achat (vote, contribution, trajet, candidature) : proposer le portefeuille si le solde suffit.
startPay = async function (purchaseId) {
  if (!ME) return payLengo(purchaseId);
  let x = null, W = null; try { [x, W] = await Promise.all([rpc2('get_purchase', { p_id: purchaseId }), myWallet(true)]); } catch (e) { return payLengo(purchaseId); }
  if (!x || !W || x.kind === 'wallet' || x.currency !== 'GNF' || +x.amount <= 0) return payLengo(purchaseId);
  return new Promise(res => { wChoose.res = res; modal(wChoice(x.amount, W.balance, 'p', purchaseId, x.label)); $('#dlg').addEventListener('close', () => res(), { once: true }); });
};
function wChoice(amount, bal, kind, id, label) {
  const ok = bal >= amount;
  return `<h2>Comment voulez-vous payer ?</h2><p class="sm mut" style="margin:0 0 12px">${esc(label || '')} · <b>${money(amount)}</b></p>
  <button class="wl-opt ${ok ? '' : 'dis'}" data-a="wPayWallet" data-k="${kind}" data-id="${id}" ${ok ? '' : 'disabled'}><span class="ac-ri">${ic('card')}</span><span><b>Mon portefeuille FatiBillets</b><small>${ok ? 'Solde : ' + money(bal) + ' · paiement immédiat' : 'Solde insuffisant (' + money(bal) + ')'}</small></span>${ic('chev')}</button>
  ${ok ? '' : `<button class="link sm" data-a="wTopGo">Recharger mon portefeuille</button>`}
  <button class="wl-opt" data-a="wPayLengo" data-k="${kind}" data-id="${id}"><span class="ac-ri">${ic('phone')}</span><span><b>Orange Money, MTN MoMo ou carte</b><small>Page de paiement sécurisée LengoPay</small></span>${ic('chev')}</button>
  <div class="row" style="margin-top:8px"><button class="btn ghost" data-a="close" style="flex:1">Annuler</button></div>`;
}
const wChoose = {};
Object.assign(A, {
  async wPayWallet(el) {
    if (el.disabled) return; el.disabled = true; const k = el.dataset.k, id = el.dataset.id;
    try { await rpc2(k === 'o' ? 'wallet_pay_order' : 'wallet_pay_purchase', k === 'o' ? { p_order: id } : { p_id: id }); }
    catch (e) { el.disabled = false; return toast(v24Err(e).message); }
    closeModal(); WAL.at = 0; DATA = null; toast('Payé avec votre portefeuille.');
    location.hash = k === 'o' ? '#/commande/' + id : '#/paiement/' + id; if (wChoose.res) wChoose.res(); await render();
  },
  async wPayLengo(el) {
    el.disabled = true; closeModal();
    try { if (el.dataset.k === 'o') await A.lengopayRaw({ disabled: false, dataset: { order: el.dataset.id }, textContent: '' }); else await payLengo(el.dataset.id); } catch (e) { toast(e.message); }
    if (wChoose.res) wChoose.res();
  },
  wTopGo() { closeModal(); location.hash = '#/compte/portefeuille'; setTimeout(() => A.wTop(), 600); },
});
// Commande de billets : le bouton « Payer » propose aussi le portefeuille.
A.lengopayRaw = A.lengopay;
A.lengopay = async el => {
  if (!ME) return A.lengopayRaw(el);
  let o = null, W = null; try { [o, W] = await Promise.all([rpc('get_order', { p_id: el.dataset.order }), myWallet(true)]); } catch (e) { return A.lengopayRaw(el); }
  if (!o || !W || o.currency !== 'GNF' || o.pay_started) return A.lengopayRaw(el);
  modal(wChoice(o.total, W.balance, 'o', o.id, o.event && o.event.name));
};
// Achats déjà créés (page de paiement d'un vote, d'une contribution, d'un trajet) : même choix.
A.payPurchase = el => { if (el.disabled) return; startPay(el.dataset.id).catch(e => toast(e.message)); };

// Page de retour d'une recharge.
const _pay25 = VIEWS.paiement;
VIEWS.paiement = async p => {
  let x = null; try { x = await rpc2('get_purchase', { p_id: p[1] }); } catch (e) { return _pay25(p); }
  if (!x || x.kind !== 'wallet') return _pay25(p);
  if (x.pay_started && x.status === 'en_attente') { try { await fn('lengopay-pay', { action: 'check', purchase_id: p[1] }); x = await rpc2('get_purchase', { p_id: p[1] }); } catch (e) { /* on réessaiera */ } }
  vOrder.poll = x.pay_started && x.status === 'en_attente' ? p[1] : null; WAL.at = 0;
  const body = x.status === 'confirme' ? `<h2>${ic('check')} Portefeuille rechargé</h2><p><b>${money(x.amount)}</b> ont été ajoutés à votre solde.</p><a class="btn" href="#/compte/portefeuille">Voir mon portefeuille</a>`
    : x.status === 'a_rembourser' ? '<h2>Recharge à vérifier</h2><p>Le montant reçu ne correspond pas : l\'équipe FATIGLOBAL vous contacte.</p>'
    : `<h2>${x.pay_started ? ic('clock') + ' Paiement en attente' : 'Recharge'}</h2><p>${x.pay_started ? 'Si vous avez payé, la confirmation arrive dans un instant : cette page se met à jour automatiquement.' : 'Finalisez la recharge par Orange Money, MTN MoMo ou carte.'}</p><button class="btn xl" data-a="wTopPay" data-id="${x.id}">${ic('phone')} Payer ${money(x.amount)}</button>`;
  return `<div class="wrap sec"><div class="card pad stack" style="max-width:520px;margin:0 auto">${body}<div class="note">Recharge du portefeuille · Réf. ${esc(x.id.slice(0, 8).toUpperCase())}</div></div></div>`;
};
A.wTopPay = el => { el.disabled = true; payLengo(el.dataset.id).catch(e => { toast(e.message); render(); }); };

// Solde visible dans le menu du compte et sur le tableau de bord.
const _um25 = umMenu;
umMenu = function () { const h = _um25(); return h.replace('<a href="#/billets">', `<a href="#/compte/portefeuille">${ic('card')}<span>Mon portefeuille</span>${WAL.d ? `<em class="wl-pill">${money(WAL.d.balance)}</em>` : ''}</a><a href="#/billets">`); };
const _acHome25 = AC[''];
AC[''] = async p => {
  const [h, W] = await Promise.all([_acHome25(p), myWallet(true)]); if (!W) return h;
  const card = `<a class="wl-mini" href="#/compte/portefeuille"><span class="ac-ri">${ic('card')}</span><span><small>Mon portefeuille</small><b>${money(W.balance)}</b></span><span class="btn s">Recharger</span></a>`;
  return h.replace('<div class="ac-kpis">', card + '<div class="ac-kpis">').replace('<div class="ac-group"><small class="ac-gt">Mon activité</small>', card + '<div class="ac-group"><small class="ac-gt">Mon activité</small>');
};
setTimeout(() => { if (ME) myWallet().then(() => { if (typeof hdAuth === 'function') hdAuth(); }); }, 1500);

/* =====================================================================
   3. DIRECTION : PORTEFEUILLES ET RETRAITS
   ===================================================================== */
ADMIN_TABS.push(['portefeuilles', 'Portefeuilles']); TAB_PERM.portefeuilles = 'paiements';
ADM_ICON.portefeuilles = 'card'; (ADM_GROUPS.find(g => g[0] === 'Argent') || [0, []])[1].push('portefeuilles');
ADMIN_R.portefeuilles = async () => {
  let D; try { D = await rpc2('admin_wallets'); } catch (e) { return `<div class="card pad"><p class="mut">${esc(v24Err(e).message)}</p></div>`; }
  const P = D.withdrawals.filter(w => w.status === 'en_attente');
  return `<div class="stack"><div class="kpis"><div class="kpi hot"><small>Soldes des portefeuilles</small><b>${money(D.total_balance)}</b><span class="xs">argent des clients à garder disponible</span></div><div class="kpi"><small>Portefeuilles avec solde</small><b>${num(D.wallets)}</b></div><div class="kpi"><small>Recharges (30 jours)</small><b>${money(D.recharges_30)}</b></div><div class="kpi"><small>Paiements (30 jours)</small><b>${money(D.payments_30)}</b></div><div class="kpi"><small>Retraits à traiter</small><b>${num(P.length)}</b></div></div>
  <div class="card pad"><h2>Demandes de retrait</h2>${D.withdrawals.length ? `<div class="tw"><table><tr><th>Demande</th><th>Client</th><th class="n">Montant</th><th>Envoyer sur</th><th>Statut</th><th></th></tr>${D.withdrawals.map(w => `<tr><td><b>${esc(w.ref)}</b><div class="xs mut">${dtFmt(w.created_at)}</div></td><td>${esc(w.user || '')}<div class="xs mut">${esc(w.email || '')}</div></td><td class="n"><b>${money(w.amount)}</b></td><td class="sm">${esc(WM[w.method] || '')}<br><b>${esc(w.phone)}</b></td><td>${badge(WST[w.status] || [w.status, 'gray'])}${w.reason ? `<div class="xs mut">${esc(w.reason)}</div>` : ''}</td><td class="r nowrap">${w.status === 'en_attente' ? `<button class="btn s ok" data-a="wDecide" data-id="${w.id}" data-v="payee" data-ref="${esc(w.ref)}">Marquer payé</button> <button class="btn s danger" data-a="wDecide" data-id="${w.id}" data-v="rejetee" data-ref="${esc(w.ref)}">Refuser</button>` : ''}</td></tr>`).join('')}</table></div>` : '<p class="sm mut">Aucune demande de retrait.</p>'}
  <p class="xs mut">Envoyez d'abord l'argent sur le numéro indiqué (depuis le compte marchand), puis « Marquer payé » avec la référence du transfert. « Refuser » recrédite automatiquement le portefeuille du client.</p></div></div>`;
};
A.wDecide = el => askReason((el.dataset.v === 'payee' ? 'Retrait payé — référence du transfert ' : 'Refuser le retrait ') + el.dataset.ref, m => act(() => rpc2('admin_withdrawal_decide', { p_id: el.dataset.id, p_status: el.dataset.v, p_reason: m }), el.dataset.v === 'payee' ? 'Retrait marqué payé.' : 'Retrait refusé, montant recrédité.'));

Object.assign(EN, { 'Mon portefeuille': 'My wallet', 'Recharger': 'Top up', 'Retirer': 'Withdraw', 'Portefeuilles': 'Wallets' });

// boot() est désormais appelé par modules26.js.
