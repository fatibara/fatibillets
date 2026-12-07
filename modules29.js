/* =====================================================================
   FatiBillets — modules29.js (lot 39)
   1. Bouton « Retour » dans l'en-tête, sur ordinateur comme sur mobile
   2. Événements classés par date croissante (prochaine date d'abord)
   3. Nouveaux modèles de billets imprimables (classique, souche,
      bracelets, badge, cinéma, vertical)
   ===================================================================== */

/* ---------- 1. BOUTON RETOUR ---------- */
// Profondeur de navigation dans le site, gardée dans history.state :
// si on est arrivé directement sur une page (lien partagé, rechargement),
// le bouton mène à la page parente au lieu de quitter le site.
let bk29Depth = 0;
(function bk29Init() {
  try {
    const s = history.state;
    if (!s || typeof s.bk29 !== 'number') history.replaceState(Object.assign({}, s || {}, { bk29: 0 }), '');
    bk29Depth = history.state.bk29;
  } catch (e) { bk29Depth = 0; }
  addEventListener('hashchange', () => {
    try {
      const s = history.state;
      if (!s || typeof s.bk29 !== 'number') history.replaceState(Object.assign({}, s || {}, { bk29: bk29Depth + 1 }), '');
      bk29Depth = history.state.bk29;
    } catch (e) { bk29Depth++; }
  });
  const logo = document.querySelector('.top-in .logo');
  if (logo) logo.insertAdjacentHTML('beforebegin', '<button type="button" id="bk29" class="bk29" data-a="bk29" aria-label="Retour" title="Retour" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Retour</span></button>');
})();
function bk29Parent() {
  const p = (location.hash || '#/').slice(2).split('/').filter(Boolean), r = p[0] || '';
  const map = { e: '#/', commande: '#/billets', vote: '#/votes', cagnotte: '#/cagnottes', inscription: '#/inscriptions', candidature: '#/inscriptions', lieu: '#/lieux', compagnie: '#/transport', colis: '#/transport', organisateur: '#/', page: '#/', paiement: '#/' };
  if (['candidat', 'classement', 'ceremonie'].includes(r) && p[1]) return '#/vote/' + p[1];
  if (r === 'org' && ['stats', 'impression', 'modifier'].includes(p[1])) return '#/org/evenements';
  if (map[r]) return map[r];
  return p.length > 1 ? '#/' + r : '#/';
}
function bk29Sync() {
  const b = $('#bk29'); if (!b) return;
  const h = location.hash || '#/', home = h === '#/' || h === '#' || h === '';
  b.hidden = home;
  const top = document.querySelector('.top-in'); if (top) top.classList.toggle('bk29-on', !home);
}
const _render29 = render;
render = async function () { bk29Sync(); const r = await _render29.apply(this, arguments); bk29Sync(); return r; };
Object.assign(A, {
  bk29() {
    if (bk29Depth > 0) history.back();
    else location.hash = bk29Parent();
  },
});

/* ---------- 2. ÉVÉNEMENTS PAR DATE CROISSANTE ---------- */
// Prochaine date à venir d'abord ; les événements terminés passent en fin
// de liste (le plus récemment terminé en premier).
function ev29Next(e) { if (e.cancelled) return null; const now = Date.now(), d = (e.dates || []).find(x => (x.end || x.start) >= now); return d ? d.start : null; }
function ev29Sort(list) {
  return list.sort((a, b) => {
    const na = ev29Next(a), nb = ev29Next(b);
    if (na != null && nb != null) return na - nb;
    if (na != null) return -1;
    if (nb != null) return 1;
    const la = a.dates.length ? a.dates[a.dates.length - 1].start : 0, lb = b.dates.length ? b.dates[b.dates.length - 1].start : 0;
    return lb - la;
  });
}
A.evS = el => { UI.evS = el.dataset.v; render(); };
const _loadData29 = loadData;
loadData = async function (force) {
  const D = await _loadData29(force);
  if (D && Array.isArray(D.events)) ev29Sort(D.events);
  return D;
};

/* ---------- 3. MODÈLES DE BILLETS IMPRIMABLES ---------- */
const tk29e = s => esc(s == null ? '' : String(s));
function tk29Lum(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '')); if (!m) return 1;
  const n = parseInt(m[1], 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
}
function tk29Data(k, d, ev) {
  const at = k.date || Date.now(), year = new Date(ts(at)).getFullYear();
  const pr = +k.price > 0 ? money(k.price, ev.currency) : +k.face_price > 0 ? money(k.face_price, ev.currency) : '';
  return {
    title: d.title || ev.name || '', sub: d.subtitle || '', org: ev.org_name || (typeof ME !== 'undefined' && ME && ME.org_name) || '',
    date: dFmt(at) + ' ' + year, hour: hFmt(at), place: [ev.venue, ev.city].filter(Boolean).join(', '),
    tier: k.tier || '', seat: k.seat ? 'Place ' + k.seat : '', holder: d.showHolder && k.holder ? k.holder : '', code: k.code || '', price: pr,
    img: d.showLogo && safeUrl(ev.image_url) ? ev.image_url : '',
  };
}
function tk29Qr(code, mm) { return `<div class="tk29-qr" style="width:${mm}mm;height:${mm}mm">${qrSvg(code)}</div>`; }
function tk29Vars(d, W, H, fs) {
  const onac = tk29Lum(d.accent) > .55 ? '#1a1a1a' : '#ffffff';
  return `width:${W}mm;height:${H}mm;font-size:${fs.toFixed(2)}mm;--bg:${tk29e(d.bg)};--fg:${tk29e(d.fg)};--ac:${tk29e(d.accent)};--onac:${onac}`;
}
const tk29Brand = '<span class="tk29-br">fatibillet.com</span>';
function tk29Grid(x, d, cells) {
  const all = { date: d.showDates ? ['Date', x.date] : null, hour: d.showDates ? ['Heure', x.hour] : null, place: x.place ? ['Lieu', x.place] : null, tier: ['Catégorie', x.tier] };
  const L = cells.filter(c => all[c]), cols = L.map(c => c === 'date' || c === 'hour' ? 'max-content' : 'minmax(0,1fr)').join(' ');
  return L.length ? `<div class="tk29-g" style="grid-template-columns:${cols}">${L.map(c => `<div><small>${all[c][0]}</small><b>${tk29e(all[c][1])}</b></div>`).join('')}</div>` : '';
}

// Ticket horizontal : classique, avec souche, et formats personnalisés.
function tk29Classic(k, d, ev, W, H, stub) {
  const x = tk29Data(k, d, ev), fs = Math.max(2.3, Math.min(3.5, H / 18));
  const qr = d.showQR ? Math.max(14, Math.min(H - 20, 34)) : 0, qcol = qr || d.showCode ? Math.max(qr, 24) + 8 : 0;
  const side = x.img ? `<div class="tk29-side" style="width:${Math.round(Math.min(W * .2, stub ? 24 : 32))}mm;background-image:linear-gradient(180deg,rgba(0,0,0,0) 45%,rgba(0,0,0,.55)),url('${tk29e(x.img)}')"></div>` : `<div class="tk29-band"><span>${tk29e(x.tier)}</span></div>`;
  const main = `<div class="tk29-main">${x.org ? `<div class="tk29-k">${tk29e(x.org)} présente</div>` : ''}<div class="tk29-t" style="font-size:1.95em">${tk29e(x.title)}</div>${x.sub ? `<div class="tk29-sub">${tk29e(x.sub)}</div>` : ''}${tk29Grid(x, d, ['date', 'hour', 'place'])}
    <div class="tk29-foot"><span class="tk29-pill">${tk29e(x.tier)}</span><span class="tk29-who">${tk29e([x.seat, x.holder].filter(Boolean).join(' · '))}</span>${x.price ? `<b class="tk29-price">${tk29e(x.price)}</b>` : ''}</div></div>`;
  const q = qcol ? `<div class="tk29-cut"></div><div class="tk29-qc" style="width:${qcol}mm">${qr ? tk29Qr(x.code, qr) : ''}${d.showCode ? `<b class="tk29-code">${tk29e(x.code)}</b>` : ''}${tk29Brand}</div>` : '';
  const souche = stub ? `<div class="tk29-cut"></div><div class="tk29-st"><div class="tk29-k">Souche · contrôle</div><b class="tk29-st-t">${tk29e(x.title)}</b><span class="tk29-pill">${tk29e(x.tier)}</span>${d.showDates ? `<span>${tk29e(x.date)}<br>${tk29e(x.hour)}</span>` : ''}${x.price ? `<b>${tk29e(x.price)}</b>` : ''}${d.showCode ? `<b class="tk29-code">${tk29e(x.code)}</b>` : ''}</div>` : '';
  return `<div class="print-tk tk29 tk29-cl" style="${tk29Vars(d, W, H, fs)}">${side}${main}${q}${souche}</div>`;
}

// Bracelet : bande avec zone adhésive.
function tk29Band(k, d, ev, W, H, P) {
  const x = tk29Data(k, d, ev), fs = Math.max(2, Math.min(2.8, H / 9.5)), qr = d.showQR ? Math.max(10, H - 5) : 0;
  const star = /vvip/i.test(P.l || '') ? '★★' : /vip/i.test(P.l || '') ? '★' : '';
  const info = [d.showDates ? x.date + ' · ' + x.hour : '', x.place].filter(Boolean).join(' · ');
  return `<div class="print-tk tk29 tk29-bd" style="${tk29Vars(d, W, H, fs)}"><div class="tk29-bd-tier">${star ? `<i>${star}</i>` : ''}<b>${tk29e(x.tier)}</b></div>
    <div class="tk29-bd-main"><b class="tk29-bd-t">${tk29e(x.title)}</b><span>${tk29e(info)}</span><span class="tk29-bd-c">${d.showCode ? 'N° ' + tk29e(x.code) : ''}${x.holder ? ' · ' + tk29e(x.holder) : ''}</span></div>
    ${qr ? tk29Qr(x.code, qr) : ''}<div class="tk29-bd-tab"><span>Zone adhésive</span></div></div>`;
}

// Badge vertical avec fente pour cordon.
function tk29Badge(k, d, ev, W, H) {
  const x = tk29Data(k, d, ev), fs = Math.max(2.2, Math.min(3.4, W / 16)), qr = d.showQR ? Math.max(14, Math.min(W - 22, H * .36)) : 0;
  return `<div class="print-tk tk29 tk29-bg" style="${tk29Vars(d, W, H, fs)}"><div class="tk29-bg-h"><i class="tk29-slot"></i><b class="tk29-t" style="color:var(--onac)">${tk29e(x.title)}</b>${d.showDates ? `<span>${tk29e(x.date)} · ${tk29e(x.hour)}</span>` : ''}</div>
    ${x.img ? `<div class="tk29-bg-img" style="background-image:url('${tk29e(x.img)}')"></div>` : ''}<b class="tk29-bg-tier">${tk29e(x.tier)}</b>${x.holder ? `<b class="tk29-bg-who">${tk29e(x.holder)}</b>` : ''}${x.seat ? `<span>${tk29e(x.seat)}</span>` : ''}
    ${qr ? tk29Qr(x.code, qr) : ''}${d.showCode ? `<b class="tk29-code">${tk29e(x.code)}</b>` : ''}${tk29Brand}</div>`;
}

// Ticket cinéma : compact, date et heure en grand.
function tk29Cinema(k, d, ev, W, H) {
  const x = tk29Data(k, d, ev), fs = Math.max(2.1, Math.min(3, H / 18)), qr = d.showQR ? Math.max(14, Math.min(H - 16, 26)) : 0;
  return `<div class="print-tk tk29 tk29-cn" style="${tk29Vars(d, W, H, fs)}"><div class="tk29-cn-m"><div class="tk29-cn-h">ENTRÉE · ${tk29e(x.tier)}</div><div class="tk29-t" style="font-size:1.6em">${tk29e(x.title)}</div>
    ${d.showDates ? `<div class="tk29-cn-d"><b>${tk29e(dFmt(k.date || Date.now()))}</b><b>${tk29e(x.hour)}</b></div>` : ''}<div class="tk29-cn-s">${tk29e(x.seat || 'Placement libre')}${x.price ? ' · ' + tk29e(x.price) : ''}</div>${x.place ? `<div class="tk29-sub">${tk29e(x.place)}</div>` : ''}</div>
    ${qr || d.showCode ? `<div class="tk29-cut"></div><div class="tk29-qc" style="width:${Math.max(qr, 18) + 6}mm">${qr ? tk29Qr(x.code, qr) : ''}${d.showCode ? `<b class="tk29-code">${tk29e(x.code)}</b>` : ''}</div>` : ''}</div>`;
}

// Ticket vertical (format « transport » et formats plus hauts que larges).
function tk29Vertical(k, d, ev, W, H) {
  const x = tk29Data(k, d, ev), fs = Math.max(2.2, Math.min(3.5, W / 23)), qr = d.showQR ? Math.max(16, Math.min(W - 24, H * .38)) : 0;
  return `<div class="print-tk tk29 tk29-vt" style="${tk29Vars(d, W, H, fs)}"><div class="tk29-vt-h">${x.img ? `<div class="tk29-vt-img" style="background-image:url('${tk29e(x.img)}')"></div>` : ''}${x.org ? `<div class="tk29-k">${tk29e(x.org)} présente</div>` : ''}<b class="tk29-t" style="color:var(--onac);font-size:1.7em">${tk29e(x.title)}</b>${x.sub ? `<span>${tk29e(x.sub)}</span>` : ''}</div>
    <div class="tk29-vt-b">${tk29Grid(x, d, ['date', 'hour', 'place', 'tier'])}${x.seat || x.holder || x.price ? `<div class="tk29-foot"><span class="tk29-who">${tk29e([x.seat, x.holder].filter(Boolean).join(' · '))}</span>${x.price ? `<b class="tk29-price">${tk29e(x.price)}</b>` : ''}</div>` : ''}</div>
    ${qr || d.showCode ? `<div class="tk29-hcut"></div><div class="tk29-vt-q">${qr ? tk29Qr(x.code, qr) : ''}${d.showCode ? `<b class="tk29-code">${tk29e(x.code)}</b>` : ''}${tk29Brand}</div>` : ''}</div>`;
}

const _ticketHTML29 = ticketHTML;
ticketHTML = function (k, d, ev) {
  if (!d || d.format === 'officiel') return _ticketHTML29(k, d, ev);
  try {
    const P = PRINT_PRESETS[d.format] || {}, W = Math.max(20, +d.w || 150), H = Math.max(15, +d.h || 60);
    ev = ev || {};
    if (P.band || H < 35) return tk29Band(k, d, ev, W, H, P);
    if (d.format === 'badge') return tk29Badge(k, d, ev, W, H);
    if (d.format === 'cinema') return tk29Cinema(k, d, ev, W, H);
    if (P.vertical || H > W) return tk29Vertical(k, d, ev, W, H);
    return tk29Classic(k, d, ev, W, H, !!P.stub);
  } catch (e) { return _ticketHTML29(k, d, ev); }
};

// boot() est désormais appelé par modules30.js.
