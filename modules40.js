'use strict';
/* FatiBillets — lot 51 : page du concours, section « Statistiques en direct ».
   Les barres sont remplacées par l'historique public des votes de TOUS les candidats :
   qui a voté (prénom + initiale, ou « Anonyme »), pour qui, combien de votes et quand.
   Filtre par candidat, « Voir plus » par 30, nouveaux votes ajoutés en direct toutes les 30 secondes.
   L'onglet « Répartition » (camembert) reste. Si l'organisateur masque l'historique des votants,
   seule la répartition s'affiche. Base v37 conseillée (supabase/schema_v37.sql) ; sans elle, l'historique
   est assemblé candidat par candidat avec la fonction v30. Chargé après modules39.js. */

UI.vs40 = UI.vs40 || { camp: '', cand: '' };
const vs40C = id => (window.__vs32R || []).find(x => x.candidate_id === id) || {};
const vs40Cand = camp => UI.vs40.camp === camp ? UI.vs40.cand : '';

async function vs40Load(camp, cand, before) {
  try {
    const r = await rpc2('vote_history_campaign', { p_campaign: camp, p_candidate: cand || null, p_before: before || null });
    return r && typeof r === 'object' ? r : { enabled: false };
  } catch (e) {
    if (!/activé|schema|function|PGRST202/i.test((e && e.message) || '')) return { enabled: false };
    // Base v37 pas encore installée : historique assemblé candidat par candidat (fonction v30, mêmes règles).
    let ids = [cand];
    if (!cand) { try { ids = (await q(sb.from('vote_candidates').select('id').eq('campaign_id', camp))).map(x => x.id).slice(0, 40); } catch (e2) { return { enabled: false }; } }
    const L = await Promise.all(ids.map(id => vh36Load(id, before).then(r => r && r.enabled ? (r.items || []).map(it => ({ ...it, candidate_id: id })) : null)));
    if (!L.length || L.every(x => x === null)) return { enabled: false };
    return { enabled: true, items: L.flat().filter(Boolean).sort((a, b) => ts(b.at) - ts(a.at)).slice(0, 30) };
  }
}

function vs40Row(camp, x, fresh) {
  const c = vs40C(x.candidate_id), q = +x.qty || 0;
  return `<li class="vs40-i${fresh ? ' new' : ''}" data-at="${esc(x.at)}"><span class="vh36-av ${x.name === 'Anonyme' ? 'anon' : ''}">${esc(vh36Ini(x.name))}</span>
    <div class="vs40-t"><p><b>${esc(x.name)}</b> <span>a voté pour</span> <a href="#/candidat/${esc(camp)}/${esc(x.candidate_id)}">${esc(c.name || 'un(e) candidat(e)')}</a>${c.number ? ` <em>N° ${nn(c.number)}</em>` : ''}</p><small class="vs40-ago">${vh36Ago(x.at)}</small></div>
    <a class="vs40-ph" href="#/candidat/${esc(camp)}/${esc(x.candidate_id)}" aria-label="${esc(c.name || '')}">${gvPhoto({ ...c, name: c.name || '?', number: 0 }, 'vs40-cph')}</a>
    <span class="vs40-q"><b>+${num(q)}</b><small>vote${q > 1 ? 's' : ''}</small></span></li>`;
}
function vs40More(camp, L) {
  return L.length >= 30 ? `<div class="vs40-more"><button class="gv-btn o s" data-a="vs40More" data-camp="${esc(camp)}" data-before="${esc(L[L.length - 1].at)}">Voir plus de votes</button></div>` : '';
}
function vs40Body(camp, R) {
  const L = R.items || [], cand = vs40Cand(camp);
  if (!L.length) return `<div class="vs40-empty">${ic('heart')}<p>${cand ? 'Aucun vote confirmé pour ' + esc(vs40C(cand).name || 'ce candidat') + ' pour le moment.' : 'Aucun vote confirmé pour le moment.'}<br><b>Soyez le premier à voter !</b></p></div>`;
  return `<ul class="vs40-l">${L.map(x => vs40Row(camp, x)).join('')}</ul>${vs40More(camp, L)}`;
}
function vs40Chips(camp) {
  const R = window.__vs32R || [], cand = vs40Cand(camp);
  if (R.length < 2) return '';
  return `<div class="vs40-chips" role="tablist" aria-label="Filtrer par candidat"><button class="vs40-chip all ${cand ? '' : 'on'}" data-a="vs40Cand" data-camp="${esc(camp)}" data-id="">Tous les candidats</button>${R.map(x => `<button class="vs40-chip ${cand === x.candidate_id ? 'on' : ''}" data-a="vs40Cand" data-camp="${esc(camp)}" data-id="${esc(x.candidate_id)}">${gvPhoto({ ...x, number: 0 }, 'vs40-cph')}<span>${esc(x.name)}</span><em>${num(x.votes)}</em></button>`).join('')}</div>`;
}
function vs40Block(camp, R) {
  return `<div class="vs40" id="vs40" data-camp="${esc(camp)}">${vs40Chips(camp)}
    <div class="vs40-box"><div class="vs40-head"><b><span class="vs32-live"></span> Derniers votes</b><small>Nouveaux votes ajoutés en direct</small></div><div class="vs40-b">${vs40Body(camp, R)}</div></div>
    <p class="gv-mut vs40-p">${ic('shield')} Seuls le prénom et l'initiale du nom sont affichés. Les votants anonymes apparaissent comme « Anonyme ».</p></div>`;
}

/* ---------- section « Statistiques » : onglets « Historique des votes » et « Répartition » ---------- */
vs32Section = function (V) {
  const R = V.R, tot = V.tot; if (UI.vs32 !== 'donut') UI.vs32 = 'hist'; const v = UI.vs32;
  return `<section class="gv-sec2 alt" id="gv-stats"><div class="gv-wrap"><div class="gv-ht"><span class="gv-kick"><span class="vs32-live"></span> STATISTIQUES EN DIRECT</span><h2>Les votes de chaque candidat(e)</h2><p class="gv-mut">Mis à jour automatiquement toutes les 30 secondes.</p></div>
    <div class="vs32" id="vs32" data-id="${esc(V.c.id)}"><div class="vs32-sum">${vs32Sum(R, tot)}</div>
    <div class="vs32-tabs"><button class="${v === 'hist' ? 'on' : ''}" data-a="vs32" data-v="hist">Historique des votes</button><button class="${v === 'donut' ? 'on' : ''}" data-a="vs32" data-v="donut">Répartition</button></div>
    ${!tot ? '<p class="gv-mut" style="text-align:center">Les statistiques apparaîtront dès les premiers votes confirmés.</p>' : v === 'donut' ? `<div class="vs32-dw">${vs32Donut(R, tot)}</div>` : '<!--vs40-->'}</div></div></section>`;
};
const _vote40 = VIEWS.vote;
VIEWS.vote = async p => {
  const camp = p[1], pr = vs40Load(camp, vs40Cand(camp)).catch(() => ({ enabled: false }));
  let h = await _vote40(p);
  try {
    if (!h.includes('id="vs32"')) return h;
    const R = await pr; window.__vs40on = !!R.enabled;
    if (!R.enabled) { // historique masqué par l'organisateur : seule la répartition reste
      h = h.replace(/<button class="[^"]*" data-a="vs32" data-v="hist">[^<]*<\/button>/, '');
      if (h.includes('<!--vs40-->')) { const L = window.__vs32R || [], tot = L.reduce((a, x) => a + +x.votes, 0); UI.vs32 = 'donut'; h = h.replace('<!--vs40-->', `<div class="vs32-dw">${vs32Donut(L, tot)}</div>`).replace('<button class="" data-a="vs32" data-v="donut">', '<button class="on" data-a="vs32" data-v="donut">'); vs32Animate(); }
      return h;
    }
    return h.replace('<!--vs40-->', vs40Block(camp, R));
  } catch (e) { return h.replace('<!--vs40-->', ''); }
};

A.vs32 = async el => {
  UI.vs32 = el.dataset.v; const box = $('#vs32'); if (!box) return;
  box.querySelectorAll('.vs32-tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === UI.vs32));
  const cur = box.querySelector('.vs32-list, .vs32-dw, .vs40'); if (!cur) return;
  const L = window.__vs32R || [], tot = L.reduce((a, x) => a + +x.votes, 0), camp = box.dataset.id;
  if (UI.vs32 === 'donut') { cur.outerHTML = `<div class="vs32-dw">${vs32Donut(L, tot)}</div>`; vs32Animate(); return; }
  cur.outerHTML = `<div class="vs40" id="vs40" data-camp="${esc(camp)}"><div class="vs40-box"><div class="vs40-empty">Chargement de l'historique…</div></div></div>`;
  const R = await vs40Load(camp, vs40Cand(camp)), ph = $('#vs40');
  if (ph && UI.vs32 === 'hist') ph.outerHTML = R.enabled ? vs40Block(camp, R) : '<div class="vs40" id="vs40"><div class="vs40-box"><div class="vs40-empty">L\'organisateur a choisi de ne pas afficher l\'historique des votes.</div></div></div>';
};
Object.assign(A, {
  async vs40Cand(el) {
    const camp = el.dataset.camp; UI.vs40 = { camp, cand: el.dataset.id || '' };
    const box = $('#vs40'); if (!box) return;
    box.querySelectorAll('.vs40-chip').forEach(b => b.classList.toggle('on', (b.dataset.id || '') === UI.vs40.cand));
    const b = box.querySelector('.vs40-b'); if (b) b.style.opacity = '.45';
    const R = await vs40Load(camp, UI.vs40.cand), b2 = $('#vs40 .vs40-b');
    if (b2 && (UI.vs40.cand || '') === (el.dataset.id || '')) { b2.innerHTML = R.enabled ? vs40Body(camp, R) : vs40Body(camp, { items: [] }); b2.style.opacity = ''; }
  },
  async vs40More(el) {
    el.disabled = true; el.textContent = 'Chargement…';
    const camp = el.dataset.camp, R = await vs40Load(camp, vs40Cand(camp), el.dataset.before), ul = $('#vs40 .vs40-l'), L = R.items || [];
    el.parentElement.remove(); if (!ul || !R.enabled) return;
    ul.insertAdjacentHTML('beforeend', L.map(x => vs40Row(camp, x)).join(''));
    ul.insertAdjacentHTML('afterend', vs40More(camp, L));
  },
});

/* ---------- en direct : nouveaux votes ajoutés en haut, heures relatives rafraîchies ---------- */
async function vs40Refresh() {
  const box = $('#vs40'); if (!box || document.hidden || !box.dataset.camp) return;
  const camp = box.dataset.camp; if (!location.hash.startsWith('#/vote/' + camp)) return;
  const cand = vs40Cand(camp), R = await vs40Load(camp, cand); if (!R.enabled || !document.body.contains(box) || vs40Cand(camp) !== cand) return;
  const ul = box.querySelector('.vs40-l'), b = box.querySelector('.vs40-b'), L = R.items || [];
  if (!ul) { if (L.length && b) b.innerHTML = vs40Body(camp, R); return; }
  const first = ul.firstElementChild ? ts(ul.firstElementChild.dataset.at) : 0, fresh = L.filter(x => ts(x.at) > first);
  if (fresh.length) ul.insertAdjacentHTML('afterbegin', fresh.map(x => vs40Row(camp, x, true)).join(''));
  ul.querySelectorAll('.vs40-i').forEach(li => { const s = li.querySelector('.vs40-ago'); if (s) s.textContent = vh36Ago(li.dataset.at); });
  const chips = box.querySelectorAll('.vs40-chip[data-id]'); chips.forEach(ch => { const e = ch.querySelector('em'), x = vs40C(ch.dataset.id); if (e && ch.dataset.id) e.textContent = num(x.votes || 0); });
}
setInterval(vs40Refresh, 30000);

// boot() est désormais appelé par modules41.js.