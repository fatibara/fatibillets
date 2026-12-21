'use strict';
/* FatiBillets — lot 59 : impression des billets et bracelets.
   1. Tous les modèles (bracelets et badges compris) portent le prix, le logo de l'organisateur et le petit logo FatiBillet.
      Billet à 0 : « Gratuit ». Le prix et le logo peuvent être masqués.
   2. L'organisateur fait glisser son logo et le prix sur l'aperçu, et règle leur taille. Le QR code ne peut jamais être couvert.
   3. Feuille au choix (A4, A5, A3, Lettre US ou autre taille) et nombre de billets par feuille, avec traits de coupe.
      Le site dit ce qui est possible ; au-delà (billets trop petits, bracelet trop long), il prévient et propose une solution.
   Réglages gardés avec le modèle de l'événement (events.print_design) : aucune modification de la base.
   Chargé après modules46.js. */

/* ---------- 1. PRIX ---------- */
let PX47 = new Map(); // "catégorie|date" → prix de la catégorie (billets physiques sans valeur faciale)
const px47Key = (tier, at) => norm(String(tier || '')) + '|' + Math.round(ts(at) / 6e4);
// Impression d'un lot : batch_tickets ne renvoie ni prix, ni valeur faciale, ni canal → on prend la valeur faciale du lot.
let BF47 = null; // valeur faciale du lot en cours d'impression (null = inconnue)
const phys47 = k => k.channel === 'physique' || !!UI.pdBatch;
function px47(k, ev) {
  const v = +k.price > 0 ? +k.price : +k.face_price > 0 ? +k.face_price : 0, cur = ev.currency;
  if (v) return money(v, cur);
  if (phys47(k) && k.face_price == null) {
    if (UI.pdBatch && BF47 != null) return BF47 > 0 ? money(BF47, cur) : 'Gratuit';
    const t = PX47.get(px47Key(k.tier, k.date)); return t > 0 ? money(t, cur) : t === 0 ? 'Gratuit' : '';
  }
  return 'Gratuit';
}
async function px47Load(id) {
  PX47 = new Map(); BF47 = null;
  if (UI.pdBatch) {
    const find = () => (((window.__bt28 && window.__bt28.batches) || []).find(x => x.id === UI.pdBatch) || null);
    let b = find();
    if (!b) { try { window.__bt28 = await rpc2('org_ticket_batches', { p_event: id }); b = find(); } catch (e) { /* repli : prix de la catégorie */ } }
    if (b && b.face_price != null && isFinite(+b.face_price)) BF47 = +b.face_price;
  }
  if (!(window.__parts || []).some(k => phys47(k) && !(+k.price > 0) && k.face_price == null)) return;
  try {
    const r = await sb.from('event_dates').select('starts_at,tiers!tiers_date_id_fkey(name,price)').eq('event_id', id);
    (r.data || []).forEach(d => (d.tiers || []).forEach(t => PX47.set(px47Key(t.name, d.starts_at), +t.price || 0)));
  } catch (e) { /* prix laissé vide plutôt que faux */ }
}

/* ---------- 2. FEUILLE ET NOMBRE DE BILLETS PAR FEUILLE ---------- */
const SH47 = { A4: ['A4', 210, 297], A5: ['A5', 148, 210], A3: ['A3', 297, 420], LETTER: ['Lettre US', 215.9, 279.4] };
const MAX47 = 60, BAND47 = 200; // bracelets : jamais plus courts que 200 mm (tour de poignet + zone adhésive)
const mm47 = v => String(Math.round(v * 10) / 10).replace('.', ',');
function sheet47(d) {
  if (d.sheet === 'custom') { const w = Math.min(500, Math.max(50, +d.sheetW || 100)), h = Math.min(500, Math.max(50, +d.sheetH || 150)); return { name: mm47(w) + ' × ' + mm47(h) + ' mm', w, h, custom: true }; }
  const s = SH47[d.sheet] || SH47.A4; return { name: s[0], w: s[1], h: s[2], key: d.sheet in SH47 ? d.sheet : 'A4' };
}
const isBand47 = (P, H) => !!(P.band || H < 35);
// Billet ramené à la forme d'une case : la forme change peu (au plus 1,8 fois), la taille est réduite si besoin.
function fit47(W, H, cw, ch, minW, minH) {
  if (W <= cw + .01 && H <= ch + .01) return { W, H, z: 1, w: W, h: H };
  const R = W / H, a = Math.min(R * 1.8, Math.max(R / 1.8, cw / ch));
  let Wi = Math.sqrt(W * H * a), Hi = Wi / a; const k = Math.max(1, minW / Wi, minH / Hi); Wi *= k; Hi *= k;
  const z = Math.min(1, cw / Wi, ch / Hi); return { W: Wi, H: Hi, z, w: Wi * z, h: Hi * z };
}
// Meilleure disposition de n billets sur la feuille (portrait ou paysage), ou null si impossible.
function grid47(n, S, W, H, band, minW, minH) {
  const m = Math.min(S.w, S.h) < 100 ? 3 : 5; let best = null;
  for (const land of [false, true]) {
    const pw = (land ? S.h : S.w) - 2 * m, ph = (land ? S.w : S.h) - 2 * m;
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols), cw = pw / cols, ch = ph / rows; let g;
      if (band) { if (cw < W - .01) continue; const h = Math.min(H, ch); if (h < Math.min(H, 19) - .01) continue; g = { W, H: h, z: 1, w: W, h, q: h }; }
      else { // le plus grand possible, en gardant au mieux la forme d'origine
        const f = fit47(W, H, cw, ch, minW, minH), s = Math.sqrt(f.w * f.h / (W * H)); if (s < .45 || Math.min(f.w, f.h) < 30) continue;
        g = Object.assign(f, { q: Math.min(1, s) - .3 * Math.abs(Math.log((f.W / f.H) / (W / H))) });
      }
      if (!best || g.q > best.q + 1e-6) best = Object.assign(g, { cols, rows, land, m });
    }
  }
  return best;
}
let L47C = null;
function lay47(d) {
  const P = PRINT_PRESETS[d.format] || {}, W = Math.max(P.theme ? 120 : 20, +d.w || 150), H = Math.max(P.theme ? 42 : 15, +d.h || 60);
  if (d.format === 'officiel') return { ok: true, W: 210, H: 74, w: 210, h: 74, z: 1 };
  if ((d.paper || 'sheet') === 'exact') return { ok: true, W, H, w: W, h: H, z: 1 };
  const S = sheet47(d), band = isBand47(P, H), n = Math.max(1, Math.min(MAX47, Math.round(+d.per || 10))), key = [d.format, W, H, S.w, S.h, n].join('|');
  if (L47C && L47C.key === key) return L47C.v;
  const minW = P.theme ? 120 : 20, minH = P.theme ? 42 : 15, ok = [];
  for (let i = 1; i <= MAX47; i++) if (grid47(i, S, W, H, band, minW, minH)) ok.push(i);
  const g = grid47(n, S, W, H, band, minW, minH), max = ok.length ? ok[ok.length - 1] : 0, v = { S, n, max, list: ok, band, Wn: W, Hn: H };
  if (g) Object.assign(v, g, { ok: true });
  else if (band && !max) {
    const fits = Object.entries(SH47).filter(([, s]) => Math.max(s[1], s[2]) - 10 >= W && grid47(1, { w: s[1], h: s[2] }, W, H, true, 0, 0)).map(([k, s]) => [k, s[0]]);
    const cut = Math.floor(Math.max(S.w, S.h) - 2 * (Math.min(S.w, S.h) < 100 ? 3 : 5));
    v.msg = `Un bracelet de ${mm47(W)} mm ne tient pas sur une feuille ${S.name}.`; v.fix = { sheets: fits.filter(x => x[0] !== S.key), cut: cut >= BAND47 && cut < W ? cut : 0 };
  } else if (!max) v.msg = `Ce billet de ${mm47(W)} × ${mm47(H)} mm ne tient pas sur une feuille ${S.name}. Choisissez une feuille plus grande.`;
  else v.msg = `Impossible : ${max} billet${max > 1 ? 's' : ''} au maximum sur une feuille ${S.name}${band ? '' : ' (au-delà, ils seraient trop petits pour être lus et scannés)'}.`;
  L47C = { key, v }; return v;
}
const geo47 = d => { const g = lay47(d); return g.ok ? g : Object.assign({}, g, { W: g.Wn, H: g.Hn, w: g.Wn, h: g.Hn, z: 1, cols: 0 }); };
const pos47Key = d => { const g = geo47(d); return d.format + '_r' + (g.W / g.H).toFixed(1); };
const pos47 = d => ((d.pos || {})[pos47Key(d)]) || {};

/* ---------- 3. LOGO, PRIX ET LOGO FATIBILLET SUR LE BILLET ---------- */
const logo47 = d => safeUrl(d.orgLogo) || (typeof ME !== 'undefined' && ME && safeUrl(ME.org_logo)) || '';
const FB47 = '<span class="tk47-fb"><img src="logo.png" alt="FatiBillet"></span>';
function frag47(h) { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstElementChild; }
const PH47 = 3; // photos en plus du logo
const photos47 = d => (Array.isArray(d.photos) ? d.photos : []).map(u => safeUrl(u)).filter(Boolean).slice(0, PH47);
const def47 = i => ({ x: 10 + i * 14, y: 84, s: .9 }); // place de départ ; corrigée sur l'aperçu si elle touche le QR code
const base47 = (W, H) => Math.max(5, Math.min(14, Math.min(W, H) * .2)); // hauteur de référence du logo déplacé, en mm
function deco47(html, k, d, ev, W, H) {
  const r = frag47(html); if (!r) return html;
  const $1 = s => r.querySelector(s), kind = r.classList.contains('tk35') ? 'th' : ['bd', 'cl', 'bg', 'cn', 'vt'].find(c => r.classList.contains('tk29-' + c)) || (r.classList.contains('off') ? 'off' : ''); if (!kind) return html;
  const price = d.showPrice === false ? '' : px47(k, ev), url = d.showOrg === false ? '' : logo47(d), P = pos47(d), cls = d.orgBg === false ? '' : ' tk47-w';
  const put = (o, h) => { const e = frag47(h); o(e); return e; };
  const abs = (p, t, inner, c) => { const s = Math.max(.4, Math.min(3, +p.s || 1)), b = base47(W, H); return `<div class="tk47-a ${c}" data-m47="${t}" style="left:${+p.x}%;top:${+p.y}%;${t !== 'p' ? `height:${(b * s).toFixed(2)}mm` : `font-size:${(b * .42 * s).toFixed(2)}mm`}">${inner}</div>`; };
  // logo FatiBillet, toujours présent en petit
  if (kind === 'cn') { const q = $1('.tk29-qc'); (q || $1('.tk29-cn-m')).appendChild(frag47(FB47)); }
  else { const br = $1('.tk29-br'); if (br) br.replaceWith(frag47(FB47)); else if (kind === 'cl' || kind === 'vt') ($1('.tk29-main') || $1('.tk29-vt-b')).appendChild(frag47(FB47)); }
  // logo de l'organisateur
  if (url) {
    const img = `<img src="${esc(url)}" alt="">`;
    if (P.l) r.appendChild(frag47(abs(P.l, 'l', img, 'tk47-al' + cls)));
    else {
      const h = kind === 'bd' ? H * .66 : kind === 'cl' ? Math.min(11, H * .15) : kind === 'bg' ? Math.min(9, H * .1) : kind === 'vt' ? Math.min(13, H * .11) : kind === 'cn' ? Math.min(8, H * .15) : kind === 'off' ? 9 : 0;
      put(e => {
        if (kind === 'bd') $1('.tk29-bd-tier').after(e);
        else if (kind === 'cl') { const m = $1('.tk29-main'), o = m.querySelector('.tk29-k'), w = frag47('<div class="tk47-row"></div>'); m.prepend(w); w.append(o || frag47('<span></span>'), e); }
        else if (kind === 'bg') { const i = $1('.tk29-bg-img'); if (i) i.replaceWith(e); else $1('.tk29-bg-h').after(e); }
        else if (kind === 'cn') { const o = $1('.tk29-cn-h'), w = frag47('<div class="tk47-row"></div>'); o.replaceWith(w); w.append(o, e); }
        else if (kind === 'vt') { const i = $1('.tk29-vt-img'); if (i) i.after(e); else $1('.tk29-vt-h').prepend(e); }
        else if (kind === 'off') $1('.off-cat').before(e);
        else { const o = $1('.tk35-logo'); if (o) o.after(e); else $1('.tk35-top').prepend(e); }
      }, `<div class="tk47-l tk47-l-${kind}${cls}" data-m47="l" style="height:${h ? h.toFixed(2) + 'mm' : '2.7em'}">${img}</div>`);
    }
  }
  // photos en plus du logo (3 au maximum), toujours déplaçables
  photos47(d).forEach((u, i) => { const t = 'f' + i; r.appendChild(frag47(abs(P[t] || def47(i), t, `<img src="${esc(u)}" alt="">`, 'tk47-al tk47-af' + cls))); });
  // prix
  if (price) {
    const t = esc(price);
    if (kind === 'bd') { const s = frag47(`<div class="tk47-bp">${P.p ? '' : `<b data-m47="p">${t}</b>`}${FB47}</div>`), q = $1('.tk29-qr') || $1('.tk29-bd-tab'); q.before(s); }
    if (P.p) r.appendChild(frag47(abs(P.p, 'p', t, 'tk47-ap tk47-ap-' + (kind === 'th' ? 'th' : kind === 'off' ? 'off' : 'tk'))));
    else if (kind === 'cl') $1('.tk29-foot').appendChild(frag47(`<b class="tk29-price" data-m47="p">${t}</b>`));
    else if (kind === 'bg') { const o = $1('.tk29-bg-tier'); o.after(frag47(`<b class="tk47-gp" data-m47="p">${t}</b>`)); }
    else if (kind === 'cn') { const o = $1('.tk29-cn-s'); o.append(' · '); o.appendChild(frag47(`<span data-m47="p">${t}</span>`)); }
    else if (kind === 'vt') { let f = $1('.tk29-foot'); if (!f) { f = frag47('<div class="tk29-foot"><span class="tk29-who"></span></div>'); const b = $1('.tk29-vt-b'), x = b.querySelector('.tk47-fb'); if (x) x.before(f); else b.appendChild(f); } f.appendChild(frag47(`<b class="tk29-price" data-m47="p">${t}</b>`)); }
    else if (kind === 'off') $1('.off-b').append(' · ', frag47(`<span data-m47="p">${t}</span>`));
    else if (kind === 'th') { const g = $1('.tk35-g2'), f = g && g.querySelector('.tk35-ft'), e = frag47(`<div class="tk35-pd" data-m47="p"><small>PRIX</small><b class="tk35-pr">${t}</b></div>`); if (f) f.before(e); else if (g) g.appendChild(e); }
    const st = $1('.tk29-st'); if (st) { const c = st.querySelector('.tk29-code'), e = frag47(`<b>${t}</b>`); if (c) c.before(e); else st.appendChild(e); }
  } else if (kind === 'bd') ($1('.tk29-qr') || $1('.tk29-bd-tab')).before(frag47(`<div class="tk47-bp">${FB47}</div>`));
  return r.outerHTML;
}
const bare47 = k => Object.assign({}, k, { price: 0, face_price: 0 }); // le prix est posé par deco47, pas par le modèle d'origine
const _ticketHTML47 = ticketHTML;
ticketHTML = function (k, d, ev) {
  if (!d || d.format === 'officiel') return _ticketHTML47(k, d, ev); // passe par offRecto, plus bas
  ev = ev || {};
  try {
    const g = geo47(d), P = PRINT_PRESETS[d.format] || {}, x = Object.assign({}, d, { w: g.W, h: g.H }, P.theme ? { showLogo: true } : {});
    const t = deco47(_ticketHTML47(bare47(k), x, ev), k, d, ev, g.W, g.H);
    if (!g.cols) return t;
    return `<div class="s47-c" style="width:${g.w}mm;height:${g.h}mm"><div class="s47-z" style="width:${g.W.toFixed(2)}mm;height:${g.H.toFixed(2)}mm;${g.z === 1 ? '' : `transform:scale(${g.z.toFixed(4)})`}">${t}</div></div>`;
  } catch (e) { console.error(e); return _ticketHTML47(k, d, ev); }
};
const _offRecto47 = offRecto;
offRecto = function (k, ev) {
  try { return deco47(_offRecto47(Object.assign({}, k, { price: null }), ev), k, UI.pd || {}, ev || {}, 210, 74); } catch (e) { console.error(e); return _offRecto47(k, ev); }
};

/* ---------- 4. PROTECTION DU QR CODE ---------- */
// Le logo ou le prix déplacé couvre-t-il le QR code, ou la partie collée du bracelet ?
const hit47 = (a, b, m) => a.left < b.right - m && a.right > b.left + m && a.top < b.bottom - m && a.bottom > b.top + m;
function bad47El(t, m) { // un élément déplacé (logo, prix, photo) touche-t-il une zone interdite ?
  const a = m.getBoundingClientRect(); if (!a.width) return null;
  for (const z of t.querySelectorAll('.tk29-qr, .tk35-qr, .off-qr')) if (hit47(a, z.getBoundingClientRect(), 0)) return 'qr';
  const c = t.querySelector('.tk29-bd-tab'); if (c && hit47(a, c.getBoundingClientRect(), 1)) return 'tab';
  return null;
}
function bad47(root) {
  const t = root.querySelector('.print-tk, .off') || root;
  for (const m of t.querySelectorAll('.tk47-a')) { const b = bad47El(t, m); if (b) return [b, m.dataset.m47]; }
  return null;
}
function text47(k) { // rectangles des textes du billet (hors logo, prix et photos déplacés)
  const R = [], w = document.createTreeWalker(k, NodeFilter.SHOW_TEXT), rg = document.createRange();
  for (let n; (n = w.nextNode());) { if (!n.nodeValue.trim() || n.parentElement.closest('.tk47-a')) continue; rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width) R.push(r); }
  k.querySelectorAll('img, svg').forEach(i => { if (!i.closest('.tk47-a') && !i.closest('.tk29-qr, .tk35-qr, .off-qr')) { const r = i.getBoundingClientRect(); if (r.width) R.push(r); } }); // logo FatiBillet, affiche…
  return R;
}
// Photo sans place choisie : on lui trouve une place libre (ni QR code, ni zone collée, ni sur le logo ou une autre photo).
function free47() {
  const k = tk47El(); if (!k) return false; let moved = false;
  for (const m of k.querySelectorAll('.tk47-af')) {
    const t = m.dataset.m47, im = m.querySelector('img'); if (pos47(UI.pd)[t]) continue;
    if (im && !(im.complete && im.naturalWidth)) { if (!im.complete) im.addEventListener('load', () => { if (!DG47) pdPreview(); }, { once: true }); continue; } // taille connue seulement une fois l'image chargée
    const others = [...k.querySelectorAll('.tk47-a, [data-m47="l"]')].filter(o => o !== m).map(o => o.getBoundingClientRect());
    const txt = text47(k); // le moins de texte caché possible
    const cost = () => { const a = m.getBoundingClientRect(); if (bad47El(k, m) || others.some(o => hit47(a, o, 0))) return Infinity; return txt.reduce((s, b) => s + Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)), 0); };
    const p0 = { x: parseFloat(m.style.left), y: parseFloat(m.style.top), s: def47(0).s };
    let best = p0, bc = cost(); const h0 = parseFloat(m.style.height) / p0.s;
    // billet petit et chargé : on essaie aussi la photo en plus petit
    for (const s of [p0.s, .6]) {
      if (bc <= 0) break; m.style.height = (h0 * s).toFixed(2) + 'mm';
      for (let y = 84; bc > 0 && y >= 16; y -= 17) for (let x = 10; bc > 0 && x <= 90; x += 10) { const p = in47(m, k, { x, y, s }); m.style.left = p.x + '%'; m.style.top = p.y + '%'; const c = cost(); if (c < bc * (s < p0.s ? .5 : 1) - .5) { bc = c; best = p; } }
    }
    m.style.height = (h0 * best.s).toFixed(2) + 'mm'; m.style.left = best.x + '%'; m.style.top = best.y + '%';
    setPos47(t, best); moved = true;
  }
  return moved;
}
const BAD47 = { qr: 'Impossible ici : le QR code doit rester visible pour le contrôle à l\'entrée.', tab: 'Impossible ici : cette partie du bracelet sera collée.' };
function setPos47(t, p) {
  const d = UI.pd, K = pos47Key(d), A0 = Object.assign({}, d.pos || {}), o = Object.assign({}, A0[K] || {});
  if (p) o[t] = { x: +(+p.x).toFixed(1), y: +(+p.y).toFixed(1), s: +(+p.s || 1).toFixed(2) }; else delete o[t];
  if (Object.keys(o).length) A0[K] = o; else delete A0[K];
  d.pos = A0;
}

/* ---------- 5. APERÇU : GLISSER LE LOGO ET LE PRIX ---------- */
pdPreview = function () {
  const box = $('#pdPreview'), d = UI.pd; if (!box || !d) return;
  const L = pdFiltered(), ev = window.__statsEv || {}, g = geo47(d), P = PRINT_PRESETS[d.format] || {};
  const sample = L[0] || { code: 'FB-EXEMPLE00000', holder: 'Nom du titulaire', tier: 'Standard', date: Date.now() + 7 * DAY, created_at: Date.now(), status: 'valide', price: 50000 };
  const n = Math.min(500, L.length), sh = g.cols ? Math.ceil(n / (g.n)) : 0;
  box.innerHTML = `<div class="pd-scale">${ticketHTML(sample, d, ev)}</div>
    <p class="sm mut" style="margin:10px 0 0">${L.length} billet(s) correspondant(s) à imprimer${L.length ? '' : ' — l\'aperçu montre un exemple fictif'}${sh ? ` · <b>${sh} feuille(s) ${esc(g.S.name)}</b>, ${g.n} par feuille` : ''}.${L.length > 500 ? ' Les 500 premiers seront imprimés.' : ''}</p>`;
  const sc = box.firstElementChild, tk = sc.firstElementChild, avail = box.clientWidth - 28, w = tk.offsetWidth, h = tk.offsetHeight;
  if (w && avail > 50) { const z = Math.max(Math.min(avail / w, 2.4, (innerWidth < 700 ? 170 : 280) / h), Math.min(1, 46 / h)); tk.style.transformOrigin = '0 0'; tk.style.transform = `scale(${z})`; sc.style.width = (w * z) + 'px'; sc.style.height = (h * z) + 'px'; sc.style.overflow = 'hidden'; }
  if (!DG47) free47();
  sc.querySelectorAll('[data-m47]').forEach(e => { const t = e.dataset.m47; e.tabIndex = 0; e.setAttribute('role', 'button'); e.setAttribute('aria-label', (t === 'l' ? 'Logo' : t === 'p' ? 'Prix' : 'Photo ' + (+t.slice(1) + 1)) + ' : faire glisser, ou déplacer avec les flèches du clavier'); });
  const pl = $('#pd47Ph'), ph = photos47(d), q0 = pos47(d);
  const sig = ph.join('|') + '#' + pos47Key(d); // ne pas reconstruire la liste pendant qu'un curseur de taille bouge
  if (pl && pl.dataset.sig !== sig) pl.dataset.sig = sig, pl.innerHTML = ph.map((u, i) => `<div class="pd47-p"><img src="${esc(u)}" alt="Photo ${i + 1}"><b class="sm">Photo ${i + 1}</b><label class="f">Taille<input type="range" min="40" max="300" step="5" value="${Math.round(((q0['f' + i] && q0['f' + i].s) || def47(i).s) * 100)}" data-f47="${i}"></label><button type="button" class="btn s ghost" data-a="ph47Off" data-v="${i}">Retirer</button></div>`).join('') + (ph.length < PH47 ? `<label class="f">Ajouter une photo (${ph.length}/${PH47}) : sponsor, artiste, partenaire… (PNG, JPG ou WebP, 3 Mo maximum)<input type="file" id="pd47PhFile" accept="image/png,image/jpeg,image/webp"></label>` : `<p class="xs mut" style="margin:0">${PH47} photos au maximum : retirez-en une pour en mettre une autre.</p>`);
  const note = $('#pd35Note'); if (note) note.hidden = !P.theme;
  const f = $('#pdForm'); if (f) ['bg', 'fg', 'accent'].forEach(m => { const i = f.elements[m]; if (i && i.closest('label')) i.closest('label').style.opacity = P.theme ? '.45' : ''; });
  msg47(d);
  const q = pos47(d); ['l', 'p'].forEach(t => { const i = $('#pd47S' + t); if (i) i.value = Math.round(((q[t] && q[t].s) || 1) * 100); });
  const lg = $('#pd47Logo'); if (lg) { const u = logo47(d); lg.innerHTML = u ? `<img src="${esc(u)}" alt="Logo de l'organisateur"><span class="sm">${d.orgLogo ? 'Logo envoyé pour cet événement' : 'Logo de votre profil'}</span>${d.orgLogo ? `<button type="button" class="btn s ghost" data-a="logo47Off">${ME && safeUrl(ME.org_logo) ? 'Reprendre le logo du profil' : 'Retirer'}</button>` : ''}` : '<span class="sm mut">Aucun logo pour le moment : envoyez le vôtre.</span>'; }
};
const tk47El = () => { const b = $('#pdPreview'); return b && b.querySelector('.print-tk, .off'); };
// Position actuelle d'un élément, en % du billet (centre), pour partir de sa place normale.
function now47(t) {
  const q = pos47(UI.pd)[t]; if (q) return Object.assign({}, q);
  const k = tk47El(), e = k && k.querySelector(`[data-m47="${t}"]`); if (!e) return null;
  const a = e.getBoundingClientRect(), b = k.getBoundingClientRect();
  return { x: (a.left + a.width / 2 - b.left) / b.width * 100, y: (a.top + a.height / 2 - b.top) / b.height * 100, s: 1 };
}
function in47(e, k, p) { // reste entier dans le billet
  const a = e.getBoundingClientRect(), b = k.getBoundingClientRect(), mx = Math.min(50, a.width / b.width * 50), my = Math.min(50, a.height / b.height * 50);
  p.x = Math.max(mx, Math.min(100 - mx, p.x)); p.y = Math.max(my, Math.min(100 - my, p.y)); return p;
}
function try47(t, p) { // applique une position ; l'annule si elle couvre le QR code
  const old = UI.pd.pos; setPos47(t, p); pdPreview();
  const k = tk47El(), e = k && k.querySelector(`.tk47-a[data-m47="${t}"]`); if (!e) return false;
  const c = in47(e, k, Object.assign({}, p)); if (Math.abs(c.x - p.x) > .05 || Math.abs(c.y - p.y) > .05) { setPos47(t, c); pdPreview(); }
  const b = bad47($('#pdPreview')); if (b && b[1] === t) { UI.pd.pos = old; pdPreview(); toast(BAD47[b[0]]); return false; }
  return true;
}
let DG47 = null;
document.addEventListener('pointerdown', e => {
  const m = e.target.closest && e.target.closest('#pdPreview [data-m47]'); if (!m || e.button > 0 || DG47) return;
  const t = m.dataset.m47, p = now47(t); if (!p) return;
  e.preventDefault(); DG47 = { t, p0: p, x: e.clientX, y: e.clientY, id: e.pointerId, old: UI.pd.pos, on: false };
});
document.addEventListener('pointermove', e => {
  const D = DG47; if (!D || e.pointerId !== D.id) return;
  if (!D.on) { if (Math.hypot(e.clientX - D.x, e.clientY - D.y) < 4) return; D.on = true; setPos47(D.t, D.p0); pdPreview(); }
  const k = tk47El(), m = k && k.querySelector(`.tk47-a[data-m47="${D.t}"]`); if (!m) return;
  const b = k.getBoundingClientRect(); D.p = in47(m, k, { x: D.p0.x + (e.clientX - D.x) / b.width * 100, y: D.p0.y + (e.clientY - D.y) / b.height * 100, s: D.p0.s });
  m.style.left = D.p.x + '%'; m.style.top = D.p.y + '%'; const x = bad47($('#pdPreview')); m.classList.toggle('tk47-no', !!(x && x[1] === D.t));
});
const end47 = e => {
  const D = DG47; if (!D || e.pointerId !== D.id) return; DG47 = null; if (!D.on) return;
  UI.pd.pos = D.old; if (e.type === 'pointercancel' || !D.p) return pdPreview();
  if (!try47(D.t, D.p)) { UI.pd.pos = D.old; pdPreview(); }
};
document.addEventListener('pointerup', end47); document.addEventListener('pointercancel', end47);
// Doigt sur le logo ou le prix : la page ne défile pas pendant le déplacement.
document.addEventListener('touchmove', e => { if (DG47) e.preventDefault(); }, { passive: false });
document.addEventListener('keydown', e => {
  const m = e.target.closest && e.target.closest('#pdPreview [data-m47]'), v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]; if (!m || !v) return;
  e.preventDefault(); const t = m.dataset.m47, p = now47(t); if (!p) return; p.x += v[0]; p.y += v[1]; try47(t, p);
  const n = $(`#pdPreview [data-m47="${t}"]`); if (n) n.focus();
});

/* ---------- 6. FORMULAIRE ---------- */
const _impression47 = ORG_R.impression;
ORG_R.impression = async (...a) => {
  const id = location.hash.split('/')[3]; let h = await _impression47(...a); const d = UI.pd;
  if (UI.pd47For !== id) { UI.pd47For = id; if (d.paper !== 'exact') d.paper = 'sheet'; if (!(d.sheet in SH47) && d.sheet !== 'custom') d.sheet = 'A4'; if (!(+d.per >= 1)) d.per = 10; }
  UI.pd35Paper = d.paper;
  await px47Load(id);
  const o = (v, l) => `<option value="${v}" ${d.paper === v ? 'selected' : ''}>${l}</option>`, ck = (n, l, on) => `<label class="row sm"><input type="checkbox" name="${n}" ${on ? 'checked' : ''} data-i="pd"> ${l}</label>`;
  h = h.replace(/<select data-i="pd35Paper">[\s\S]*?<\/select><\/label>/, `<select data-i="pd35Paper">${o('sheet', 'Plusieurs billets par feuille, à découper')}${o('exact', 'Un billet par page, au format exact (imprimante de tickets ou de bracelets)')}</select></label>${sheetBox47(d)}`);
  const box = `<fieldset class="pd47"><legend>Logo et prix</legend><div class="row">${ck('showOrg', 'Logo de l\'organisateur', d.showOrg !== false)}${ck('orgBg', 'Fond blanc derrière le logo', d.orgBg !== false)}${ck('showPrice', 'Prix', d.showPrice !== false)}</div>
    <div class="pd47-l" id="pd47Logo"></div>
    <label class="f">Envoyer un logo (PNG, JPG ou WebP, 3 Mo maximum)<input type="file" id="pd47File" accept="image/png,image/jpeg,image/webp"></label>
    <div class="g2"><label class="f">Taille du logo<input type="range" min="40" max="300" step="5" value="100" id="pd47Sl"></label><label class="f">Taille du prix<input type="range" min="40" max="300" step="5" value="100" id="pd47Sp"></label></div>
    <h4 style="margin:6px 0 0">Photos en plus du logo</h4><div class="stack" id="pd47Ph"></div>
    <p class="xs mut" style="margin:0"><b>Sur l'aperçu, faites glisser le logo, les photos et le prix</b> avec le doigt ou la souris. Rien ne peut couvrir le QR code. Le logo FatiBillet reste affiché en petit.</p>
    <div><button type="button" class="btn s ghost" data-a="reset47">Remettre à leur place</button></div></fieldset>`;
  return h.replace(/(<label class="f">Titre \(vide)/, box + '$1').replace('<div class="cols"><form class="card pad stack" id="pdForm"', '<div class="pd47-cols"><form class="card pad stack" id="pdForm"').replace('<div class="card pad sticky"><h3>Aperçu</h3>', '<div class="card pad pd47-ap"><h3>Aperçu</h3>');
};
const _pdRead47 = pdRead;
pdRead = function () {
  _pdRead47(); const f = $('#pdForm'); if (!f || !UI.pd) return;
  ['showOrg', 'orgBg', 'showPrice'].forEach(n => { if (f.elements[n]) UI.pd[n] = f.elements[n].checked; });
};
I.pd35Paper = v => { UI.pd35Paper = v; pdRead(); UI.pd.paper = v; const b = $('#pd47Sheet'); if (b) b.hidden = v === 'exact'; pdPreview(); };
// Choix de la feuille et du nombre de billets par feuille, avec ce qui est possible sur cette feuille.
function sheetBox47(d) {
  const o = (v, l) => `<option value="${v}" ${d.sheet === v ? 'selected' : ''}>${l}</option>`;
  return `<div id="pd47Sheet" class="pd47s" ${d.paper === 'exact' ? 'hidden' : ''}><div class="g2"><label class="f">Feuille<select data-i="pd47Sh">${Object.entries(SH47).map(([k, s]) => o(k, `${s[0]} (${mm47(s[1])} × ${mm47(s[2])} mm)`)).join('')}${o('custom', 'Autre taille…')}</select></label>
    <label class="f">Billets par feuille<input type="number" min="1" max="${MAX47}" step="1" inputmode="numeric" value="${esc(String(d.per || 10))}" data-i="pd47N"></label></div>
    <div class="g2" id="pd47Cu" ${d.sheet === 'custom' ? '' : 'hidden'}><label class="f">Largeur de la feuille (mm)<input type="number" min="50" max="500" value="${esc(String(d.sheetW || 100))}" data-i="pd47W"></label><label class="f">Hauteur de la feuille (mm)<input type="number" min="50" max="500" value="${esc(String(d.sheetH || 150))}" data-i="pd47H"></label></div>
    <div id="pd47Msg" class="pd47m" role="status" aria-live="polite"></div></div>`;
}
function msg47(d) {
  const m = $('#pd47Msg'); if (!m) return; const g = lay47(d);
  if (d.format === 'officiel') { m.className = 'pd47m ok'; m.innerHTML = 'Le billet officiel s\'imprime toujours à 4 par feuille A4, recto-verso : la feuille choisie ici ne s\'applique pas.'; return; }
  if ((d.paper || 'sheet') === 'exact') { m.className = 'pd47m'; m.innerHTML = ''; return; }
  const poss = g.max ? `Possible sur ${esc(g.S.name)} : ${g.max === 1 ? '1 billet' : '1 à ' + g.max + ' billets'} par feuille.` : '';
  if (g.ok) { m.className = 'pd47m ok'; m.innerHTML = `<b>${g.n} par feuille ${esc(g.S.name)}</b> (${g.land ? 'paysage' : 'portrait'}) : chaque ${g.band ? 'bracelet' : 'billet'} mesure <b>${mm47(g.w)} × ${mm47(g.h)} mm</b>${g.z < .999 || g.h < g.Hn - .01 ? ', réduit pour tenir' : ''}. ${poss}`; return; }
  const F = g.fix || {}, btn = (a, v, l) => `<button type="button" class="btn s ${a === 'per47' ? '' : 'ghost'}" data-a="${a}" data-v="${esc(String(v))}">${l}</button>`;
  m.className = 'pd47m ko'; m.innerHTML = `<b>${esc(g.msg)}</b>${poss ? ' ' + poss : ''}<div class="row">${g.max ? btn('per47', g.max, `Mettre ${g.max} par feuille`) : ''}${(F.sheets || []).map(([k, l]) => btn('sheet47', k, `Choisir ${esc(l)}`)).join('')}${F.cut ? btn('cut47', F.cut, `Raccourcir le bracelet à ${F.cut} mm`) : ''}</div>`;
}
function set47(o) {
  pdRead(); Object.assign(UI.pd, o); const f = $('#pdForm');
  if (f) { const q = s => f.querySelector(s); if (q('[data-i="pd47Sh"]')) q('[data-i="pd47Sh"]').value = UI.pd.sheet; if (q('[data-i="pd47N"]') && document.activeElement !== q('[data-i="pd47N"]')) q('[data-i="pd47N"]').value = UI.pd.per; if (f.elements.w) f.elements.w.value = UI.pd.w; const c = $('#pd47Cu'); if (c) c.hidden = UI.pd.sheet !== 'custom'; }
  pdPreview();
}
Object.assign(I, {
  pd47Sh(v) { set47({ sheet: v }); },
  pd47N(v) { if (v === '') return; set47({ per: Math.max(1, Math.min(MAX47, Math.round(+v) || 1)) }); },
  pd47W(v) { if (+v >= 50) set47({ sheetW: Math.min(500, +v) }); },
  pd47H(v) { if (+v >= 50) set47({ sheetH: Math.min(500, +v) }); },
});
Object.assign(A, {
  per47(el) { set47({ per: +el.dataset.v }); const i = $('[data-i="pd47N"]'); if (i) i.value = el.dataset.v; },
  sheet47(el) { set47({ sheet: el.dataset.v }); },
  cut47(el) { set47({ w: +el.dataset.v }); toast(`Bracelet raccourci à ${el.dataset.v} mm. La zone adhésive reste au bout.`); },
});
document.addEventListener('input', e => {
  const t = { pd47Sl: 'l', pd47Sp: 'p' }[e.target.id] || (e.target.dataset && e.target.dataset.f47 != null && e.target.closest('#pd47Ph') ? 'f' + e.target.dataset.f47 : ''); if (!t) return; const p = now47(t), v = e.target.value; if (!p) return;
  p.s = v / 100; try47(t, p);
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'pd47File') return; const i = e.target, f = i.files && i.files[0], id = UI.pdFor; if (!f) return;
  if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { i.value = ''; return toast('Choisissez une image PNG, JPG ou WebP.'); }
  i.disabled = true; toast('Envoi du logo…');
  try { const u = await uploadImage(f); if (UI.pdFor !== id) return; pdRead(); Object.assign(UI.pd, { orgLogo: u, showOrg: true }); const c = $('#pdForm'); if (c && c.elements.showOrg) c.elements.showOrg.checked = true; pdPreview(); toast('Logo ajouté. Cliquez sur « Enregistrer le modèle » pour le garder.'); }
  catch (x) { toast(x.message || 'Envoi impossible.'); }
  i.disabled = false; i.value = '';
});
// Photos en plus du logo : chaque envoi s'ajoute (il ne remplace plus le logo).
document.addEventListener('change', async e => {
  if (e.target.id !== 'pd47PhFile') return; const i = e.target, f = i.files && i.files[0], id = UI.pdFor; if (!f) return;
  if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { i.value = ''; return toast('Choisissez une image PNG, JPG ou WebP.'); }
  if (photos47(UI.pd).length >= PH47) { i.value = ''; return toast(`${PH47} photos au maximum.`); }
  i.disabled = true; toast('Envoi de la photo…');
  try {
    const u = await uploadImage(f); if (UI.pdFor !== id || !safeUrl(u)) return;
    pdRead(); const ph = photos47(UI.pd); if (ph.length >= PH47) return toast(`${PH47} photos au maximum.`);
    UI.pd.photos = ph.concat(u); pdPreview(); toast('Photo ajoutée : faites-la glisser sur l\'aperçu, puis « Enregistrer le modèle ».');
  } catch (x) { toast(x.message || 'Envoi impossible.'); }
  if (i.isConnected) { i.disabled = false; i.value = ''; }
});
// Retire la photo n° i ; les places des photos suivantes suivent (f2 → f1…), pour tous les formats.
function ph47Del(i) {
  const d = UI.pd, ph = photos47(d); if (!(i >= 0 && i < ph.length)) return;
  ph.splice(i, 1); d.photos = ph;
  const P = {}; for (const [K, o] of Object.entries(d.pos || {})) {
    const n = {}; for (const [t, v] of Object.entries(o)) { const m = /^f(\d)$/.exec(t); if (!m) n[t] = v; else if (+m[1] < i) n[t] = v; else if (+m[1] > i) n['f' + (m[1] - 1)] = v; }
    if (Object.keys(n).length) P[K] = n;
  }
  d.pos = P;
}
Object.assign(A, {
  ph47Off(el) { ph47Del(+el.dataset.v); pdPreview(); },
  logo47Off() { UI.pd.orgLogo = ''; pdPreview(); },
  reset47() { const p = Object.assign({}, UI.pd.pos || {}); delete p[pos47Key(UI.pd)]; UI.pd.pos = p; pdPreview(); },
});
F.pdSave = async (f, form) => {
  pdRead(); const d = UI.pd, p = {};
  ['format', 'w', 'h', 'bg', 'fg', 'accent', 'title', 'subtitle', 'showLogo', 'showQR', 'showCode', 'showHolder', 'showDates', 'showPrice', 'showOrg', 'orgBg', 'orgLogo', 'photos', 'paper', 'sheet', 'sheetW', 'sheetH', 'per', 'pos'].forEach(k => { if (d[k] !== undefined) p[k] = d[k]; });
  if (p.photos) p.photos = photos47(p);
  // La base garde 5000 caractères au plus : si besoin, on ne garde que les places du format affiché.
  if (JSON.stringify(p).length > 4800 && p.pos) { const K = pos47Key(d); p.pos = p.pos[K] ? { [K]: p.pos[K] } : {}; }
  if (JSON.stringify(p).length > 5000) return toast('Modèle trop chargé pour être enregistré : retirez une photo.');
  await rpc2('save_print_design', { p_event: form.dataset.id, p }); toast('Modèle enregistré pour cet événement.');
};

/* ---------- 7. IMPRESSION ---------- */
// Attend les images (logo, affiche) : sur une connexion lente, elles manqueraient sur le papier.
const imgs47 = root => Promise.race([Promise.all([...new Map([...root.querySelectorAll('img')].map(i => [i.src, i])).values()].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))), new Promise(r => setTimeout(r, 12000))]);
const _pdPrint47 = A.pdPrint;
A.pdPrint = async function (el) {
  pdRead(); const d = UI.pd; if (d.format === 'officiel') return _pdPrint47.call(this, el);
  const all = pdFiltered(), L = all.slice(0, 500), ev = window.__statsEv; if (!L.length) return toast('Aucun billet à imprimer avec ces critères.');
  await loadData().catch(() => null);
  const g = lay47(d), paper = d.paper || 'sheet', dl = $('#dlg'), S = g.S;
  if (!g.ok) { msg47(d); const m = $('#pd47Msg'); if (m) m.scrollIntoView({ behavior: 'smooth', block: 'center' }); return toast(g.msg); }
  const sheet = (d = UI.pd) => {
    if (!g.cols) return `<div class="print-sheet pd35-sheet ${paper === 'exact' ? 'pd35-exact' : ''}">${L.map(k => ticketHTML(k, d, ev)).join('')}</div>`;
    const pg = [], per = g.n; for (let i = 0; i < L.length; i += per) pg.push(`<section class="s47-pg" style="grid-template-columns:repeat(${g.cols},${g.w.toFixed(2)}mm);grid-auto-rows:${g.h.toFixed(2)}mm">${L.slice(i, i + per).map(k => ticketHTML(k, d, ev)).join('')}</section>`);
    return `<div class="s47">${pg.join('')}</div>`;
  };
  const pmm = v => (Math.round(v * 10) / 10) + 'mm';
  const css = g.cols ? `@page{size:${S.custom ? pmm(g.land ? S.h : S.w) + ' ' + pmm(g.land ? S.w : S.h) : (S.key === 'LETTER' ? 'letter' : S.key) + ' ' + (g.land ? 'landscape' : 'portrait')};margin:${g.m}mm}` : pd35Page(g.w, g.h, paper);
  const info = g.cols ? `${Math.ceil(L.length / (g.n))} feuille(s) ${esc(S.name)} en ${g.land ? 'paysage' : 'portrait'}, ${g.n} par feuille. Mettez ce papier dans l'imprimante${S.custom ? ' (format « Personnalisé »)' : ''}. Coupez le long des traits pointillés. Dans la fenêtre d'impression, choisissez « Échelle 100 % » ou « Par défaut ».` : `Une page de ${mm47(g.w)} × ${mm47(g.h)} mm par billet : choisissez ce format de papier (ou « Personnalisé ») sur votre imprimante.`;
  modal(`<style>${css}</style><div class="noprint row between eb-bar"><b>${L.length} billet(s)${all.length > 500 ? ' sur ' + all.length : ''} · ${mm47(g.w)} × ${mm47(g.h)} mm</b><div class="row"><button class="btn s" data-a="print">Imprimer</button><button class="btn s ghost" data-a="close">Fermer</button></div></div>
    <p class="xs mut noprint" style="margin:0 0 10px">${info} Cochez « Graphiques d'arrière-plan » pour imprimer les couleurs.</p><div id="s47Out">${sheet()}</div>`);
  if (dl) dl.classList.add('dlg-wide', 'pd35-dlg');
  const out = $('#s47Out'); await imgs47(out); if (!out.isConnected || !dl.open) return;
  // Dernière sécurité : aucun QR code couvert, sur aucun billet.
  const badAll = () => [...out.querySelectorAll('.print-tk')].some(t => bad47(t));
  if (badAll()) {
    const p = Object.assign({}, d.pos); delete p[pos47Key(d)]; d.pos = p; pdPreview(); out.innerHTML = sheet(); await imgs47(out);
    if (badAll()) { out.innerHTML = sheet(Object.assign({}, d, { photos: [] })); await imgs47(out); toast('Une photo couvrait un QR code : les billets sont imprimés sans les photos. Replacez-les sur l\'aperçu.'); }
    else toast('Le logo, le prix ou une photo couvrait un QR code : ils ont été remis à leur place.');
    if (!out.isConnected || !dl.open) return;
  }
  if (UI.pdBatch && /^#\/org\/impression\/[^/]+\/[0-9a-f-]{36}/i.test(location.hash)) rpc2('batch_printed', { p_batch: UI.pdBatch, p_count: L.length }).catch(() => {});
  setTimeout(() => { if (out.isConnected && dl.open) window.print(); }, 300);
};

// boot() est désormais appelé par modules48.js.
