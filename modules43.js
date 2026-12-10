'use strict';
/* FatiBillets — lot 54 : taux promo TRANSPORT par compagnie.
   Administration > Paramètres : carte « Taux promo transport par compagnie » (date de fin facultative, arrêt possible).
   Espace transporteur > Paiements : bandeau de la promo en cours.
   Le taux promo ne vaut que pour les billets vendus en ligne pendant la promo (calcul dans la base, carrier_balance).
   Nécessite la base v41 (supabase/schema_v41.sql). Chargé après modules42.js. */

const cp43Gen = () => { const S = (DATA && DATA.settings) || {}; return typeof S.commission_transport === 'number' ? S.commission_transport : null; };
const cp43Off = m => /pas encore activé|function|schema/i.test(m || '') && !/Réservé|invalide|obligatoire|introuvable|futur|terminée/.test(m || '');

async function cp43Load() { try { return await rpc2('admin_carrier_promos'); } catch (e) { return { error: e.message }; } }
function cp43Card(P) {
  if (P.error) return `<div class="card pad stack"><h2>Taux promo transport par compagnie</h2><div class="note">${cp43Off(P.error) ? 'Les taux promo transport ne sont pas encore activés : la base v41 doit être installée.' : esc(P.error)}</div></div>`;
  const list = P.carriers || [], promos = P.promos || [], act = promos.filter(p => p.active), old = promos.filter(p => !p.active).slice(0, 30), g = cp43Gen();
  const row = p => `<tr><td><b>${esc(p.carrier || '')}</b></td><td><b>${cm42Pct(+p.rate)}</b><div class="xs mut">général : ${g == null ? '—' : cm42Pct(g)}</div></td>
    <td class="sm">du ${dFmt(ts(p.starts_at))}<br>${p.stopped_at ? 'arrêtée le ' + dFmt(ts(p.stopped_at)) : p.ends_at ? 'au ' + dFmt(ts(p.ends_at)) : 'sans date de fin'}</td><td class="sm">${esc(p.note || '')}</td>
    <td class="r">${p.active ? `<button class="btn s danger" data-a="cpStop43" data-id="${p.id}">Arrêter</button>` : badge(['Terminée', 'gray'])}</td></tr>`;
  const head = '<tr><th>Compagnie</th><th>Taux</th><th>Période</th><th>Motif</th><th></th></tr>';
  return `<div class="card pad stack cm42-adm" id="cpromos43"><h2>Taux promo transport par compagnie</h2>
    <p class="sm mut" style="margin:0">Le taux général « Transport » (${g == null ? 'non fixé' : cm42Pct(g)}) reste la règle. Ici, vous donnez à une compagnie un taux différent. Il ne s'applique qu'aux billets vendus en ligne <b>pendant</b> la promo ; à la date de fin (ou si vous l'arrêtez), le taux général revient tout seul. Une nouvelle promo remplace l'ancienne.</p>
    ${list.length ? `<form class="stack" data-f="cp43"><div class="g2"><label class="f">Compagnie<select name="carrier" required><option value="">Choisir…</option>${list.map(c => `<option value="${c.id}">${esc(c.name || '')}${c.status && c.status !== 'actif' ? ' (' + esc(c.status) + ')' : ''}</option>`).join('')}</select></label>
      <label class="f">Taux promo (%)<input name="rate" type="number" min="0" max="50" step="0.1" required placeholder="Ex. 3"></label>
      <label class="f">Date de fin (facultatif)<input name="ends" type="date"></label>
      <label class="f">Motif (journalisé)<input name="reason" required minlength="4" placeholder="Ex. Partenariat de lancement"></label></div>
      <div><button class="btn">Donner ce taux promo</button></div></form>` : '<p class="sm mut">Aucune compagnie de transport pour le moment.</p>'}
    <h3 style="margin:8px 0 0">Promos en cours (${act.length})</h3>${act.length ? `<div class="tw"><table>${head}${act.map(row).join('')}</table></div>` : '<p class="sm mut" style="margin:0">Aucune promo transport en cours.</p>'}
    ${old.length ? `<details><summary class="sm">Promos terminées (${old.length})</summary><div class="tw"><table>${head}${old.map(row).join('')}</table></div></details>` : ''}</div>`;
}

const _param43 = ADMIN_R.parametres;
ADMIN_R.parametres = async (...args) => {
  const [h, P] = await Promise.all([_param43(...args), cp43Load()]);
  return `${h}<div class="stack" style="margin-top:16px">${cp43Card(P)}</div>`;
};

F.cp43 = async f => {
  const rate = +f.get('rate'), ends = f.get('ends');
  if (!f.get('carrier')) throw new Error('Choisissez une compagnie.');
  if (!(rate >= 0 && rate <= 50)) throw new Error('Taux invalide (entre 0 et 50 %).');
  try {
    await rpc2('admin_set_carrier_promo', { p_carrier: f.get('carrier'), p_rate: Math.round(rate * 100) / 10000,
      p_ends: ends ? new Date(ends + 'T23:59:59Z').toISOString() : null, p_note: f.get('reason') });
  } catch (e) { throw new Error(cp43Off(e.message) ? 'Les taux promo transport ne sont pas encore activés : la base v41 doit être installée.' : e.message); }
  toast('Taux promo transport enregistré.'); await render();
};
A.cpStop43 = el => {
  modal(`<form class="stack" data-f="cpStop43" data-id="${esc(el.dataset.id)}"><h2 style="margin:0">Arrêter cette promo transport ?</h2>
    <p class="sm" style="margin:0">Les billets vendus pendant la promo gardent le taux promo. Les prochaines ventes repasseront au taux général.</p>
    <label class="f">Motif (journalisé)<input name="reason" required minlength="4"></label>
    <div class="row"><button class="btn danger">Arrêter la promo</button><button type="button" class="btn ghost" data-a="close">Annuler</button></div></form>`);
};
F.cpStop43 = async (f, form) => {
  await rpc2('admin_stop_carrier_promo', { p_id: form.dataset.id, p_reason: f.get('reason') });
  $('#dlg').close(); toast('Promo transport arrêtée.'); await render();
};

/* ---------- Espace transporteur > Paiements : promo en cours ---------- */
const _car43 = VIEWS.transporteur;
VIEWS.transporteur = async p => {
  const h = await _car43(p);
  if (!p || p[1] !== 'paiements' || !ME) return h;
  try {
    const B = await rpc2('carrier_balance'), pr = B && B.promo;
    if (!pr || pr.rate == null) return h;
    const note = `<div class="note cm42-promo">${ic('star')} <b>Taux promo FATIGLOBAL en cours : ${cm42Pct(+pr.rate)}</b>${pr.ends_at ? ' (jusqu\'au ' + dFmt(ts(pr.ends_at)) + ')' : ''} au lieu de ${B.rate == null ? 'taux général' : cm42Pct(+B.rate)} — il s'applique à vos billets vendus en ligne pendant la promo ; la commission ci-dessous en tient compte.</div>`;
    const i = h.indexOf('<div class="kpis">');
    return i >= 0 ? h.slice(0, i) + note + h.slice(i) : h;
  } catch (e) { return h; }
};

// boot() est désormais appelé par modules44.js.