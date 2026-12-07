/* =====================================================================
   FatiBillets — modules32.js (lot 42)
   Concours : statistiques publiques de tous les candidats
   - barres animées (tous les candidats) et camembert de répartition ;
   - mise à jour automatique toutes les 30 secondes, en douceur ;
   - affiché seulement si l'organisateur montre les votes
     (résultats « En direct » et nombre de votes visible).
   ===================================================================== */
const VS32_COL = ['var(--gacc)', '#E0475E', '#2BB673', '#4F8EF7', '#F59E0B', '#A855F7', '#14B8A6', '#64748B'];
UI.vs32 = UI.vs32 || 'bars';
function vs32Rows(R) {
  const max = R.length && +R[0].votes ? +R[0].votes : 0;
  return R.map((x, i) => {
    const w = max ? +x.votes / max * 100 : 0;
    return `<div class="vs32-row ${i < 3 && +x.votes ? 'top' : ''}" data-cid="${esc(x.candidate_id)}"><em class="vs32-rk">${i + 1}</em>${gvPhoto({ ...x, number: 0 }, 'vs32-av')}<div class="vs32-mid"><div class="vs32-nm"><b>${esc(x.name)}</b><small>${x.number ? 'N° ' + nn(x.number) : ''}</small></div><div class="vs32-tr"><i class="vs32-fill" data-w="${w.toFixed(2)}" style="width:0"></i></div></div><div class="vs32-val"><b class="vs32-v">${num(x.votes)}</b><small class="vs32-p">${(x.pct || 0).toFixed(1)} %</small></div></div>`;
  }).join('');
}
function vs32Donut(R, tot) {
  const top = R.slice(0, 7), rest = R.slice(7).reduce((a, x) => a + +x.votes, 0);
  const parts = top.map((x, i) => ({ n: x.name, v: +x.votes, c: VS32_COL[i] })).concat(rest ? [{ n: 'Autres candidat(e)s', v: rest, c: VS32_COL[7] }] : []).filter(p => p.v > 0);
  const C = 2 * Math.PI * 42; let off = 0;
  const arcs = parts.map(p => { const len = tot ? p.v / tot * C : 0, s = `<circle class="vs32-arc" r="42" cx="60" cy="60" fill="none" stroke="${p.c}" stroke-width="16" stroke-dasharray="0 ${C.toFixed(2)}" data-len="${len.toFixed(2)}" data-c="${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 60 60)"/>`; off += len; return s; }).join('');
  return `<div class="vs32-donut"><svg viewBox="0 0 120 120" aria-hidden="true"><circle r="42" cx="60" cy="60" fill="none" stroke="var(--gline)" stroke-width="16"/>${arcs}</svg><div class="vs32-dc"><b>${num(tot)}</b><small>votes</small></div></div>
    <div class="vs32-leg">${parts.map(p => `<div><i style="background:${p.c}"></i><span>${esc(p.n)}</span><b>${tot ? (p.v / tot * 100).toFixed(1) : 0} %</b></div>`).join('')}</div>`;
}
function vs32Sum(R, tot) {
  const a = R[0], b = R[1];
  return `<div><b class="vs32-tot">${num(tot)}</b><small>votes au total</small></div><div><b>${a && +a.votes ? esc(a.name) : '—'}</b><small>en tête${a && +a.votes ? ' · ' + (a.pct || 0).toFixed(1) + ' %' : ''}</small></div><div><b>${a && b && +a.votes ? num(a.votes - b.votes) : '—'}</b><small>votes d'avance sur le 2e</small></div><div><b>${R.length}</b><small>candidat(e)s</small></div>`;
}
function vs32Section(V) {
  const R = V.R, tot = V.tot, v = UI.vs32;
  return `<section class="gv-sec2 alt" id="gv-stats"><div class="gv-wrap"><div class="gv-ht"><span class="gv-kick"><span class="vs32-live"></span> STATISTIQUES EN DIRECT</span><h2>Les votes de chaque candidat(e)</h2><p class="gv-mut">Mis à jour automatiquement toutes les 30 secondes.</p></div>
    <div class="vs32" id="vs32" data-id="${esc(V.c.id)}"><div class="vs32-sum">${vs32Sum(R, tot)}</div>
    <div class="vs32-tabs"><button class="${v === 'bars' ? 'on' : ''}" data-a="vs32" data-v="bars">Barres</button><button class="${v === 'donut' ? 'on' : ''}" data-a="vs32" data-v="donut">Répartition</button></div>
    ${!tot ? '<p class="gv-mut" style="text-align:center">Les statistiques apparaîtront dès les premiers votes confirmés.</p>' : v === 'donut' ? `<div class="vs32-dw">${vs32Donut(R, tot)}</div>` : `<div class="vs32-list">${vs32Rows(R)}</div>`}</div></div></section>`;
}
// Animation : barres et arcs partent de zéro puis glissent jusqu'à leur valeur.
function vs32Animate(n = 0) {
  const box = $('#vs32'); if (!box) { if (n < 30) setTimeout(() => vs32Animate(n + 1), 60); return; }
  requestAnimationFrame(() => requestAnimationFrame(() => {
    box.querySelectorAll('.vs32-fill').forEach(el => { el.style.width = el.dataset.w + '%'; });
    box.querySelectorAll('.vs32-arc').forEach(el => { el.setAttribute('stroke-dasharray', el.dataset.len + ' ' + el.dataset.c); });
  }));
}
// Mise à jour en direct sans recharger la page (déplacement fluide des lignes).
async function vs32Refresh() {
  const box = $('#vs32'); if (!box || document.hidden) return;
  const id = box.dataset.id; if (!location.hash.startsWith('#/vote/' + id)) return;
  let R; try { R = await rpc2('vote_results', { p_campaign: id }); } catch (e) { return; }
  if (!document.body.contains(box)) return;
  R.sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name));
  const tot = R.reduce((a, x) => a + +x.votes, 0), old = Object.fromEntries((window.__vs32R || []).map(x => [x.candidate_id, x]));
  R.forEach(x => Object.assign(x, old[x.candidate_id] ? { photo_url: old[x.candidate_id].photo_url, number: old[x.candidate_id].number, city: old[x.candidate_id].city } : {}, { pct: tot ? x.votes / tot * 100 : 0 }));
  window.__vs32R = R;
  box.querySelector('.vs32-sum').innerHTML = vs32Sum(R, tot);
  const list = box.querySelector('.vs32-list');
  if (list && R.every(x => list.querySelector(`[data-cid="${x.candidate_id}"]`))) {
    const before = new Map([...list.children].map(el => [el.dataset.cid, el.getBoundingClientRect().top])), max = +R[0].votes || 0;
    R.forEach((x, i) => {
      const el = list.querySelector(`[data-cid="${x.candidate_id}"]`);
      el.querySelector('.vs32-rk').textContent = i + 1; el.classList.toggle('top', i < 3 && +x.votes > 0);
      el.querySelector('.vs32-v').textContent = num(x.votes); el.querySelector('.vs32-p').textContent = x.pct.toFixed(1) + ' %';
      el.querySelector('.vs32-fill').style.width = (max ? +x.votes / max * 100 : 0).toFixed(2) + '%';
      list.appendChild(el);
    });
    [...list.children].forEach(el => { const d = (before.get(el.dataset.cid) || 0) - el.getBoundingClientRect().top; if (d) { el.style.transition = 'none'; el.style.transform = `translateY(${d}px)`; requestAnimationFrame(() => { el.style.transition = 'transform .6s ease'; el.style.transform = ''; }); } });
  } else if (box.querySelector('.vs32-dw')) {
    box.querySelector('.vs32-dw').innerHTML = vs32Donut(R, tot); vs32Animate();
  }
}
setInterval(vs32Refresh, 30000);

const _vote32 = VIEWS.vote;
VIEWS.vote = async p => {
  let h = await _vote32(p);
  try {
    const V = await voteData(p[1]); if (!V) return h;
    const P = gvPage(V.c); if (!gvShowVotes(P)) return h;
    window.__vs32R = V.R;
    const i = h.indexOf('<section class="gv-sec2" id="gv-rank">'); if (i < 0) return h;
    h = h.slice(0, i) + vs32Section(V) + h.slice(i);
    h = h.replace('data-v="gv-rank">Classement</a>', 'data-v="gv-rank">Classement</a><a href="#" data-a="gvJump" data-v="gv-stats">Statistiques</a>');
    vs32Animate();
  } catch (e) { /* page d'origine */ }
  return h;
};
A.vs32 = el => {
  UI.vs32 = el.dataset.v; const box = $('#vs32'), R = window.__vs32R || [], tot = R.reduce((a, x) => a + +x.votes, 0); if (!box) return;
  box.querySelectorAll('.vs32-tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === UI.vs32));
  const cur = box.querySelector('.vs32-list, .vs32-dw'); if (!cur || !tot) return;
  cur.outerHTML = UI.vs32 === 'donut' ? `<div class="vs32-dw">${vs32Donut(R, tot)}</div>` : `<div class="vs32-list">${vs32Rows(R)}</div>`;
  vs32Animate();
};

// boot() est désormais appelé par modules33.js.
