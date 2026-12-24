'use strict';
/* FatiBillets — lot 63 : cagnottes.
   1. Avant la date de début : « À venir » (pStatus, modules.js), dates de début et de fin visibles,
      pas de bouton « Contribuer » (la base refusait la contribution : le paiement échouait).
   2. Fenêtre de contribution : plus de case e-mail. « Rester anonyme » retire seulement le nom ;
      le téléphone (nécessaire au paiement mobile, jamais affiché) et le message restent.
   Les votes gardent leur fenêtre actuelle. Chargé après modules49.js. */

const pot50Date = v => { const d = new Date(ts(v)); return d.toLocaleDateString(LOC(), { day: 'numeric', month: 'long', year: 'numeric' }) + ' à ' + d.toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' }); };

/* ---------- 1. page d'une cagnotte : dates et « À venir » ---------- */
const _pot50 = VIEWS.cagnotte;
VIEWS.cagnotte = async function (p) {
  let h = await _pot50.apply(this, arguments);
  let x = null; try { x = await q(sb.from('pots').select('id,starts_at,ends_at').eq('id', p[1]).maybeSingle()); } catch (e) { return h; }
  if (!x || typeof h !== 'string') return h;
  const soon = x.starts_at && Date.now() < ts(x.starts_at);
  const dates = `<p class="gp50-d">${ic('cal')} <span>Du <b>${pot50Date(x.starts_at || x.ends_at)}</b> au <b>${pot50Date(x.ends_at)}</b></span></p>`;
  h = h.replace('<p class="gv-sec">', dates + '<p class="gv-sec">');
  if (soon) {
    const days = Math.max(1, Math.ceil((ts(x.starts_at) - Date.now()) / DAY));
    h = h.replace(/<div class="gv-box"><h3>À venir<\/h3><p class="gv-mut">[^<]*<\/p><\/div>/,
      `<div class="gv-box gp50-soon"><h3>${ic('clock')} Bientôt ouverte</h3><p class="gv-mut">La collecte commence le <b>${pot50Date(x.starts_at)}</b>. Vous pourrez contribuer à partir de cette date.</p><p class="gv-mut xs">Fin de la collecte : ${pot50Date(x.ends_at)}.</p></div>`)
      .replace('<b>—</b><small>collecte terminée</small>', `<b>${days} j</b><small>avant le début</small>`);
  } else {
    h = h.replace('<h3>Je contribue</h3>', `<h3>Je contribue</h3><p class="gv-mut xs" style="margin:-4px 0 2px">${ic('cal')} Collecte ouverte jusqu'au ${pot50Date(x.ends_at)}.</p>`);
  }
  return h;
};

/* ---------- 2. fenêtre de contribution sans e-mail ---------- */
function pot50Modal(title, sub, cb) {
  payerModal.cb = cb; // même envoi que la fenêtre existante (F.payer)
  modal(`<h2>${esc(title)}</h2><p class="mut">${sub}</p><form data-f="payer" class="stack gp50-f">
  <label class="row sm anon-ck"><input type="checkbox" name="anon" data-ch="gp50Anon"> <span><b>Rester anonyme</b><br><span class="xs mut">Votre nom et votre message ne seront affichés nulle part publiquement.</span></span></label>
  <label class="f gp50-name">Nom complet<input name="name" required minlength="3" maxlength="120" autocomplete="name" value="${esc(ME?.full_name || '')}"></label>
  <div class="note sm gp50-note" hidden>${ic('shield')} Vous restez anonyme : seul le téléphone est demandé, pour le paiement. Il n'est jamais affiché.</div>
  <label class="f">Téléphone (pour le paiement)<input name="phone" required pattern="[+0-9 ]{8,}" inputmode="tel" autocomplete="tel" value="${esc(ME?.phone || '')}" placeholder="Ex. 620 00 00 00"></label>
  <label class="f">Message de soutien <span class="xs mut">(facultatif)</span><textarea name="message" rows="2" maxlength="500"></textarea></label>
  <div class="row"><button class="btn" style="flex:1">Continuer vers le paiement</button><button type="button" class="btn ghost" data-a="close">Annuler</button></div></form>`);
}
document.addEventListener('change', e => {
  const c = e.target; if (!c.dataset || c.dataset.ch !== 'gp50Anon') return;
  const f = c.form, n = f.elements.name, on = c.checked;
  f.querySelector('.gp50-name').hidden = on; f.querySelector('.gp50-note').hidden = !on;
  if (on) { n.dataset.v = n.value; n.value = 'Anonyme'; } else { n.value = n.dataset.v || ''; n.focus(); }
});
F.contrib3 = async (f, form) => {
  const amount = +f.get('amount');
  pot50Modal('Contribution — ' + form.dataset.name, `Montant : <b style="color:var(--o-d)">${money(amount, form.dataset.cur)}</b>`, async b => {
    const anon = !!b.anon, name = anon ? 'Anonyme' : b.name;
    const id = await rpc2('contribute', { p_pot: form.dataset.pot, p_amount: amount, p_name: name, p_phone: b.phone, p_email: !anon && ME && ME.email ? ME.email : null, p_anonymous: anon, p_message: b.message || null });
    await startPay(id);
  });
};

if (typeof EN === 'object') Object.assign(EN, { 'Bientôt ouverte': 'Opening soon', 'À venir': 'Upcoming', 'Message de soutien': 'Message of support' });

// boot() est désormais appelé par modules51.js.
