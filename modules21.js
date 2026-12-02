'use strict';
/* FatiBillets — v27 : corrections.
   - Barre du haut : chaque compte ne voit que l'espace qui le concerne (un transporteur ne voit plus « Espace organisateur »).
   - Fati-Transport : type de véhicule « Train ».
   - Concours : retirer un candidat du concours (même s'il a reçu des votes payés : rien n'est effacé) ou le réintégrer.
   - Plan de salle : à la création d'un événement, le plan des places numérotées est vérifié et réessayé ;
     toute erreur reste affichée avec son message exact.
   Nécessite la base v20. Chargé après modules20.js. */

/* =====================================================================
   1. BARRE DU HAUT : ESPACES SELON LE COMPTE
   ===================================================================== */
const _topbar21 = topbarSync;
topbarSync = function () {
  _topbar21();
  const r = role(), box = $('#topbar .tb-r'); if (!box) return;
  const org = box.querySelector('a[href="#/org"]'), car = box.querySelector('a[href="#/transporteur"]');
  // Visiteur ou participant : les deux liens restent (pour devenir organisateur ou transporteur).
  if (!r || r === 'participant') return;
  if (org && r !== 'organisateur') org.remove();
  if (car && !['transporteur', 'chauffeur'].includes(r)) car.remove();
  if (r === 'chauffeur' && car) { car.href = '#/chauffeur'; car.textContent = 'Mes missions'; }
};

/* =====================================================================
   2. TRAIN
   ===================================================================== */
VT.train = 'Train';
Object.assign(ICONS, { train: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 21l-2-4M15 21l2-4M9 14h.01M15 14h.01"/>' });

/* =====================================================================
   3. CONCOURS : RETIRER / RÉINTÉGRER UN CANDIDAT
   ===================================================================== */
const _cands21 = ORG_R.candidats;
ORG_R.candidats = async () => {
  let h = await _cands21(); const id = (location.hash.match(/candidats\/([0-9a-f-]{36})/) || [])[1]; if (!id) return h;
  let W = []; try { W = await q(sb.from('vote_candidates').select('id,withdrawn').eq('campaign_id', id)); } catch (e) { return h; }
  const out = new Set(W.filter(x => x.withdrawn).map(x => x.id));
  // Bouton dans chaque ligne du classement + badge « Retiré ».
  h = h.replace(/<button class="btn s ghost" data-a="cEdit" data-id="([0-9a-f-]{36})">Modifier<\/button>/g, (m, cid) => m + ` <button class="btn s ${out.has(cid) ? 'ok' : 'danger'}" data-a="candOut" data-id="${cid}" data-on="${out.has(cid) ? 0 : 1}">${out.has(cid) ? 'Réintégrer' : 'Retirer'}</button>`);
  out.forEach(cid => { h = h.replace(new RegExp(`(<tr class="[^"]*">(?:(?!<\\/tr>)[\\s\\S])*?)(<b>)((?:(?!<\\/tr>)[\\s\\S])*?data-id="${cid}")`), `$1${badge(['Retiré du concours', 'gray'])} $2$3`); });
  // Dans la fiche : « Retirer du concours » à côté de « Retirer ce candidat ».
  h = h.replace(/<button type="button" class="btn danger" data-a="candDel" data-id="([0-9a-f-]{36})" data-name="([^"]*)" style="margin-left:auto">Retirer ce candidat<\/button>/, (m, cid, nm) => `<button type="button" class="btn ${out.has(cid) ? 'ok' : 'ghost'}" data-a="candOut" data-id="${cid}" data-on="${out.has(cid) ? 0 : 1}" style="margin-left:auto">${out.has(cid) ? 'Réintégrer au concours' : 'Retirer du concours'}</button><button type="button" class="btn danger" data-a="candDel" data-id="${cid}" data-name="${nm}">Supprimer définitivement</button>`);
  return h + (out.size ? `<div class="wrap" style="padding-bottom:20px"><p class="xs mut">${out.size} candidat(s) retiré(s) : invisibles sur la page publique, ils ne peuvent plus recevoir de votes. Leurs votes et paiements sont conservés.</p></div>` : '');
};
Object.assign(A, {
  candOut(el) {
    const on = el.dataset.on === '1';
    if (on && !confirm('Retirer ce candidat du concours ?\n\nIl disparaît de la page publique et du classement, et ne peut plus recevoir de votes. Ses votes et paiements sont conservés : vous pourrez le réintégrer.')) return;
    act(async () => { try { await rpc2('withdraw_candidate', { p_id: el.dataset.id, p_on: on }); } catch (e) { throw /function|schema cache/i.test(e.message) ? new Error('La base v20 n\'est pas encore installée.') : e; } UI.cEdit = null; XC = null; }, on ? 'Candidat retiré du concours.' : 'Candidat réintégré.');
  },
  candDel(el) {
    if (!confirm('Supprimer définitivement « ' + el.dataset.name + ' » ?\n\nPossible seulement s\'il n\'a reçu aucun vote payé. Sinon, utilisez « Retirer du concours ».')) return;
    act(async () => {
      try { await rpc2('delete_candidate', { p_id: el.dataset.id }); }
      catch (e) { if (/votes payés/i.test(e.message)) { modal(`<h2>Suppression impossible</h2><p>« ${esc(el.dataset.name)} » a reçu des votes payés : il ne peut pas être effacé (les paiements doivent rester traçables).</p><p>Vous pouvez le <b>retirer du concours</b> : il disparaît de la page publique et ne peut plus recevoir de votes.</p><div class="row"><button class="btn" style="flex:1" data-a="candOut" data-id="${el.dataset.id}" data-on="1">Retirer du concours</button><button class="btn ghost" data-a="close">Annuler</button></div>`); return; } throw e; }
      UI.cEdit = null; XC = null;
    }, 'Candidat supprimé.');
  },
});

/* =====================================================================
   4. PLAN DE SALLE FIABLE À LA CRÉATION D'UN ÉVÉNEMENT
   ===================================================================== */
function seatErrModal(errs) {
  modal(`<h2>Plan de salle non enregistré</h2><p>L'événement est bien créé, mais le plan des places numérotées n'a pas pu être enregistré :</p><ul class="sm">${errs.map(x => `<li><b>${esc(x.name)}</b> : ${esc(x.msg)}</li>`).join('')}</ul><p class="sm mut">Ouvrez « Modifier » sur l'événement, section « Plan de salle », pour le régler à nouveau. Si le message se répète, envoyez-le à l'assistance FatiBillets.</p><button class="btn" data-a="close">Compris</button>`);
}
async function tiersOf(id) {
  try { return await rpc2('event_tier_ids', { p_event: id }); } catch (e) { /* base v20 absente : lecture directe */ }
  try { return await q(sb.from('tiers').select('id,name,date_id,seating').eq('event_id', id)); } catch (e) { return []; }
}
const _newEvent21 = F.newEvent2;
F.newEvent2 = async (f, form) => {
  // Plans demandés, lus avant l'envoi (le formulaire disparaît ensuite).
  const want = [...form.querySelectorAll('.tk-row')].map(r => {
    const v = k => (r.querySelector(`[data-k="${k}"]`) || {}).value || '', on = (r.querySelector('[data-k="seat"]') || {}).checked;
    return on ? { name: v('name').trim(), rows: parseRows(v('rows')), seats: +v('seats'), aisles: String(v('aisles')).split(/[\s,;]+/).filter(Boolean).map(Number) } : null;
  }).filter(x => x && x.name && x.rows.length && x.seats > 0);
  await _newEvent21(f, form);
  if (!want.length) return;
  const id = (location.hash.match(/([0-9a-f]{8}-[0-9a-f-]{27})/) || [])[1]; if (!id) return;
  const errs = []; let T = await tiersOf(id);
  for (const w of want) for (const t of T.filter(x => x.name === w.name && !x.seating)) {
    try { await rpc2('set_tier_seating', { p_id: t.id, p_rows: w.rows, p_seats: w.seats, p_aisles: w.aisles }); }
    catch (e) { errs.push({ name: w.name, msg: e.message }); }
  }
  T = await tiersOf(id);
  for (const w of want) { const L = T.filter(x => x.name === w.name); if (!L.length) errs.push({ name: w.name, msg: 'catégorie introuvable après la création' }); else if (L.some(x => !x.seating) && !errs.some(e => e.name === w.name)) errs.push({ name: w.name, msg: 'le plan n\'a pas été pris en compte' }); }
  DATA = null; await render();
  if (errs.length) seatErrModal(errs); else toast('Événement enregistré avec son plan de salle (' + want.map(w => w.name + ' : ' + w.rows.length * w.seats + ' places').join(', ') + ').');
};
// Page « Modifier » : l'erreur du plan de salle reste affichée.
const _seating21 = F.seating;
F.seating = async (f, form) => {
  try { await _seating21(f, form); }
  catch (e) { const t = form.querySelector('b'); seatErrModal([{ name: t ? t.textContent : 'Catégorie', msg: e.message }]); }
};

// boot() est désormais appelé par modules22.js.
