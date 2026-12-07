/* =====================================================================
   FatiBillets — modules31.js (lot 41)
   Scanner : résultat très visible « ACCEPTÉ » (vert) / « REFUSÉ » (rouge)
   - écran plein qui s'affiche à chaque scan (billets d'événement et
     contrôle transport), se ferme seul ou d'un toucher ;
   - le résultat sous la caméra commence aussi par ACCEPTÉ / REFUSÉ.
   ===================================================================== */
let sc31Timer = null;
function sc31Flash(ok, reason, lines) {
  let o = $('#sc31');
  if (!o) { document.body.insertAdjacentHTML('beforeend', '<div id="sc31" class="sc31" role="alert" aria-live="assertive" hidden></div>'); o = $('#sc31'); o.addEventListener('click', sc31Close); }
  const L = (lines || []).filter(Boolean).slice(0, 4);
  o.className = 'sc31 ' + (ok ? 'ok' : 'ko');
  o.innerHTML = `<div class="sc31-in"><div class="sc31-ic">${ok ? '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'}</div>
    <b class="sc31-v">${ok ? 'ACCEPTÉ' : 'REFUSÉ'}</b>${reason ? `<div class="sc31-r">${esc(reason)}</div>` : ''}${L.length ? `<div class="sc31-l">${L.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}<small>Touchez l'écran pour continuer</small></div>`;
  o.hidden = false;
  clearTimeout(sc31Timer); sc31Timer = setTimeout(sc31Close, ok ? 2200 : 4000);
}
function sc31Close() { clearTimeout(sc31Timer); const o = $('#sc31'); if (o) o.hidden = true; }
addEventListener('hashchange', sc31Close);
addEventListener('keydown', e => { if (e.key === 'Escape') sc31Close(); });
// Bandeau ACCEPTÉ / REFUSÉ en tête du résultat affiché sous la caméra.
function sc31Tag(box) {
  if (!box || box.querySelector('.sc31-tag')) return;
  const ok = box.classList.contains('ok');
  box.insertAdjacentHTML('afterbegin', `<div class="sc31-tag">${ok ? '✓ ACCEPTÉ' : '✕ REFUSÉ'}</div>`);
}
function sc31Lines(box) {
  const d = box && box.querySelector(':scope > div:not(.sc31-tag)');
  return d ? d.innerText.split('\n').map(s => s.trim()).filter(Boolean) : [];
}

/* ---------- billets d'événement ---------- */
const _doScan31 = doScan;
doScan = async function (raw) {
  const r = await _doScan31.apply(this, arguments);
  const box = document.querySelector('#scanres .res');
  if (box) {
    const big = box.querySelector('big');
    sc31Flash(box.classList.contains('ok'), big ? big.textContent : '', sc31Lines(box));
    sc31Tag(box);
  }
  return r;
};

/* ---------- contrôle transport ---------- */
if (typeof ctShow === 'function') {
  const _ctShow31 = ctShow;
  ctShow = function (r) {
    const out = _ctShow31.apply(this, arguments);
    try {
      const i = (r && r.info) || {};
      const lines = [i.passenger, i.from && i.to ? i.from + ' → ' + i.to : '', i.seat ? 'Siège ' + i.seat : '', r && r.prev_at ? 'Déjà utilisé le ' + dtFmt(r.prev_at) : '', r && r.offline ? 'Contrôle hors connexion' : ''];
      sc31Flash(!!(r && r.ok), r && r.title ? String(r.title).replace(/^[✓✕]\s*/, '') : '', lines);
      sc31Tag(document.querySelector('#ctRes .ct-res'));
    } catch (e) { /* l'affichage d'origine reste */ }
    return out;
  };
}

// boot() est désormais appelé par modules32.js.
