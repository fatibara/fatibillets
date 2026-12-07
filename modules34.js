'use strict';
/* FatiBillets — lot 44 : guichets des transporteurs et attribution des vendeurs.
   - Espace transporteur, onglet « Guichets et vendeurs » : créer un guichet (nom + gare), le modifier, l'ouvrir ou le fermer,
     y attribuer des vendeurs (ou les retirer), voir les ventes du jour de chaque guichet et les vendeurs sans guichet.
   - Écran « Guichet » du vendeur : nom de son guichet (et alerte si le guichet est fermé).
   Nécessite la base v29 (supabase/schema_v29.sql). Chargé après modules33.js. */

const ct34Err = e => `<div class="card pad"><h2>Guichets indisponibles</h2><p class="mut">${esc(e.message)}</p><p class="sm">Si le message parle d'une fonction introuvable, la base <b>v29</b> (supabase/schema_v29.sql) n'est pas encore installée.</p></div>`;
const CT34_KIND = { agent: 'Agent de contrôle', responsable: 'Responsable de gare', guichetier: 'Guichetier' };
UI.ct34 = UI.ct34 || { edit: null, day: null };

if (!CAR_TABS.some(t => t[0] === 'guichets')) {
  const i = CAR_TABS.findIndex(t => t[0] === 'caisses');
  CAR_TABS.splice(i >= 0 ? i : CAR_TABS.length, 0, ['guichets', 'Guichets et vendeurs']);
}

CARV.guichets = async D => {
  const day = UI.ct34.day || isoDay(Date.now()); let R;
  try { R = await rpc2('carrier_counters', { p_day: day }); } catch (e) { return ct34Err(e); }
  const C = R.counters || [], AG = R.agents || [], ST = ((D && D.stations) || []).filter(s => s.active !== false);
  const cur = C.find(c => c.id === UI.ct34.edit) || null;
  const stName = c => c.station || 'Toutes les gares';
  const free = AG.filter(a => a.active && !a.counter_id);
  const assigned = AG.filter(a => a.counter_id).length;
  const stSel = v => `<label class="f">Gare<select name="station_id"><option value="">— Aucune gare précise —</option>${ST.map(s => `<option value="${s.id}" ${v === s.id ? 'selected' : ''}>${esc(s.city + ' — ' + s.name)}</option>`).join('')}</select></label>`;

  const form = `<form class="card pad stack" data-f="ct34Save" data-id="${cur ? cur.id : ''}"><h2 style="margin:0">${cur ? 'Modifier ' + esc(cur.name) : 'Créer un guichet'}</h2>
    <label class="f">Nom du guichet<input name="name" required minlength="2" maxlength="60" value="${esc(cur ? cur.name : '')}" placeholder="Ex. Guichet 1 — Gare de Madina"></label>
    ${ST.length ? stSel(cur ? cur.station_id : '') : '<p class="xs mut" style="margin:0">Ajoutez vos gares dans l\'onglet <a href="#/transporteur/gares">Gares et arrêts</a> pour rattacher le guichet à une gare.</p>'}
    <p class="xs mut" style="margin:0">Les vendeurs attribués à ce guichet ne vendent que les départs de sa gare. Chaque vente est enregistrée au nom du vendeur et du guichet.</p>
    <div class="row"><button class="btn">${cur ? 'Enregistrer' : 'Créer le guichet'}</button>${cur ? '<button type="button" class="btn ghost" data-a="ct34Edit" data-id="">Annuler</button>' : ''}</div></form>`;

  const card = c => {
    const others = AG.filter(a => a.active && a.counter_id !== c.id);
    return `<div class="ct34-c ${c.active ? '' : 'ct34-off'}">
      <div class="ct34-h"><div><b>${esc(c.name)}</b> ${c.active ? badge(['Ouvert', 'green']) : badge(['Fermé', 'gray'])}<div class="xs mut">${esc(stName(c))}</div></div>
        <div class="ct34-k"><b>${money(c.amount || 0)}</b><small>${num(c.sales || 0)} vente(s) · ${num(c.seats || 0)} place(s)</small></div></div>
      <div class="ct34-s">${(c.sellers || []).length ? c.sellers.map(s => `<span class="ct34-chip ${s.active ? '' : 'ct34-off'}">${ic('user')}<span>${esc(s.name)}<small>${esc(CT34_KIND[s.kind] || '')}${s.active ? '' : ' · désactivé'}</small></span><button type="button" title="Retirer de ce guichet" data-a="ct34Un" data-id="${s.id}" data-name="${esc(s.name)}">✕</button></span>`).join('') : '<span class="xs mut">Aucun vendeur attribué.</span>'}</div>
      ${c.active ? (others.length ? `<form class="ct34-a" data-f="ct34Assign" data-id="${c.id}"><select name="agent" required><option value="">Attribuer un vendeur…</option>${others.map(a => `<option value="${a.id}">${esc(a.name)} — ${esc(CT34_KIND[a.kind] || a.kind)}${a.counter_id ? ' (déjà à ' + esc((C.find(x => x.id === a.counter_id) || {}).name || 'un autre guichet') + ')' : ''}</option>`).join('')}</select><button class="btn s">Attribuer</button></form>` : '<p class="xs mut" style="margin:0">Tous vos comptes sont déjà à ce guichet. Créez un compte vendeur dans <a href="#/transporteur/agents">Agents et appareils</a>.</p>')
        : '<p class="xs mut" style="margin:0">Guichet fermé : ses vendeurs ne peuvent plus encaisser. Ouvrez-le pour reprendre les ventes.</p>'}
      <div class="row"><button class="btn s ghost" data-a="ct34Edit" data-id="${c.id}">Modifier</button><button class="btn s ${c.active ? 'ghost' : 'ok'}" data-a="ct34Tog" data-id="${c.id}" data-on="${c.active ? 0 : 1}" data-name="${esc(c.name)}">${c.active ? 'Fermer le guichet' : 'Ouvrir le guichet'}</button></div></div>`;
  };

  const list = `<div class="card pad stack"><div class="row between"><div><h2 style="margin:0">Vos guichets (${C.length})</h2><p class="sm mut" style="margin:2px 0 0">Ventes du ${dFmt(day + 'T12:00')}</p></div><input class="in" type="date" data-i="ct34Day" value="${esc(day)}" max="${isoDay(Date.now())}" style="margin:0;width:auto"></div>
    ${C.length ? `<div class="ct34-g">${C.map(card).join('')}</div>` : '<p class="sm mut">Aucun guichet pour l\'instant. Créez votre premier guichet avec le formulaire.</p>'}</div>`;

  const freeBox = `<div class="card pad"><h2>Vendeurs sans guichet (${free.length})</h2>${free.length ? `<div class="tw"><table><tr><th>Nom</th><th>Profil</th><th>Téléphone</th>${C.some(c => c.active) ? '<th>Attribuer à</th>' : ''}</tr>${free.map(a => `<tr><td><b>${esc(a.name)}</b></td><td class="sm">${esc(CT34_KIND[a.kind] || a.kind)}</td><td class="sm">${esc(a.phone || '')}</td>${C.some(c => c.active) ? `<td><form class="ct34-a" data-f="ct34Assign" data-agent="${a.id}"><select name="counter" required><option value="">Choisir un guichet…</option>${C.filter(c => c.active).map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select><button class="btn s">Attribuer</button></form></td>` : ''}</tr>`).join('')}</table></div>` : '<p class="sm mut">Tous vos vendeurs actifs ont un guichet.</p>'}
    <p class="xs mut" style="margin:8px 0 0">Pour ajouter un vendeur : onglet <a href="#/transporteur/agents">Agents et appareils</a> → créer un compte avec le profil <b>Guichetier</b>, puis attribuez-le ici. Un agent de contrôle attribué à un guichet devient guichetier (il peut toujours scanner).</p></div>`;

  const kpi = `<div class="kpis"><div class="kpi hot"><small>Encaissé aux guichets</small><b>${money(C.reduce((s, c) => s + +(c.amount || 0), 0))}</b><span class="xs">${num(C.reduce((s, c) => s + +(c.sales || 0), 0))} vente(s)</span></div><div class="kpi"><small>Guichets ouverts</small><b>${num(C.filter(c => c.active).length)} / ${num(C.length)}</b></div><div class="kpi"><small>Vendeurs attribués</small><b>${num(assigned)}</b></div><div class="kpi"><small>Sans guichet</small><b>${num(free.length)}</b></div></div>`;
  return `<div class="stack">${kpi}<div class="cols ct34-cols">${list}${form}</div>${freeBox}<p class="xs mut">Le détail des caisses par vendeur et moyen de paiement est dans l'onglet <a href="#/transporteur/caisses">Guichets et caisses</a>.</p></div>`;
};

I.ct34Day = v => { UI.ct34.day = v; render(); };
Object.assign(A, {
  ct34Edit(el) { UI.ct34.edit = el.dataset.id || null; render().then(() => { const f = $('[data-f="ct34Save"]'); if (f && UI.ct34.edit) f.scrollIntoView({ behavior: 'smooth', block: 'center' }); }); },
  async ct34Tog(el) {
    const on = el.dataset.on === '1';
    if (!on && !confirm(`Fermer « ${el.dataset.name} » ? Ses vendeurs ne pourront plus encaisser tant qu'il est fermé (rien n'est supprimé).`)) return;
    try { await rpc2('counter_save', { p_id: el.dataset.id, p: { active: on } }); toast(on ? 'Guichet ouvert.' : 'Guichet fermé.'); await render(); } catch (e) { toast(e.message); }
  },
  async ct34Un(el) {
    if (!confirm(`Retirer ${el.dataset.name} de ce guichet ? Son compte reste actif.`)) return;
    try { await rpc2('counter_assign', { p_agent: el.dataset.id, p_counter: null }); toast('Vendeur retiré du guichet.'); await render(); } catch (e) { toast(e.message); }
  },
});
F.ct34Save = async (f, form) => {
  const id = form.dataset.id || null, p = { name: (f.get('name') || '').trim() };
  if (form.elements.station_id) p.station_id = f.get('station_id') || '';
  await rpc2('counter_save', { p_id: id, p });
  UI.ct34.edit = null; toast(id ? 'Guichet modifié.' : 'Guichet créé. Attribuez-lui maintenant ses vendeurs.'); await render();
};
F.ct34Assign = async (f, form) => {
  const agent = form.dataset.agent || f.get('agent'), counter = form.dataset.id || f.get('counter');
  if (!agent || !counter) throw new Error('Choisissez un vendeur et un guichet.');
  await rpc2('counter_assign', { p_agent: agent, p_counter: counter });
  toast('Vendeur attribué au guichet.'); await render();
};

// Écran de vente : le vendeur voit son guichet (et une alerte s'il est fermé).
const _guichet34 = VIEWS.guichet;
VIEWS.guichet = async p => {
  const h = await _guichet34(p);
  if (!ME || !/class="g-cash"/.test(h)) return h;
  let G = null; try { G = await rpc2('guichet_counter'); } catch (e) { return h; }
  if (!G || !G.name) return h;
  const box = `<div class="ct34-me ${G.active ? '' : 'ct34-off'}">${ic('cash')}<div><small>Mon guichet</small><b>${esc(G.name)}</b>${G.station ? `<span>${esc(G.station)}</span>` : ''}</div>${G.active ? '' : '<em>Guichet fermé : vous ne pouvez pas encaisser. Contactez votre compagnie.</em>'}</div>`;
  return h.replace('<div class="g-cash">', box + '<div class="g-cash">');
};

// boot() est désormais appelé par modules35.js.
