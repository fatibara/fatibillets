'use strict';
/* FatiBillets — lot 68 (suite) : BILLET AVEC SON PROPRE DESSIN.
   L'organisateur a dessiné son billet ailleurs (Canva, une autre application…) et l'a enregistré sur son téléphone.
   Dans « Imprimer billets et bracelets », format « Mon propre dessin » :
   - il envoie son image (photo PNG, JPG, WebP… ou un PDF : la 1re page est utilisée). Les grands fichiers sont
     réduits automatiquement sur le téléphone avant l'envoi (plus de blocage à 3 Mo) ;
   - FatiBillet pose dessus un bloc blanc avec le VRAI QR code du billet, son numéro, la catégorie et le petit logo
     FatiBillet. Ce bloc ne peut pas être retiré : un billet imprimé depuis FatiBillet porte toujours le logo FatiBillet
     et un QR code contrôlable à l'entrée. L'organisateur choisit seulement la place et la taille du bloc.
   Réglages gardés avec le modèle de l'événement (events.print_design) : aucune modification de la base.
   Chargé après modules54.js. */

PRINT_PRESETS.dessin = { l: 'Mon propre dessin (image faite sur Canva ou une autre application)', w: 170, h: 60 };
const DS55_POS = [['d', 'À droite, au milieu'], ['g', 'À gauche, au milieu'], ['bd', 'En bas à droite'], ['hd', 'En haut à droite'], ['bg', 'En bas à gauche'], ['hg', 'En haut à gauche']];
const DS55_SZ = [['s', 'Petit'], ['m', 'Moyen'], ['l', 'Grand']];
const ds55Url = d => safeUrl(d && d.dsg) || '';

/* ---------- 1. LE BILLET ---------- */
function tk55(k, d, W, H) {
  const pos = DS55_POS.some(p => p[0] === d.dsgQ) ? d.dsgQ : 'd', sz = { s: .42, m: .55, l: .7 }[d.dsgQs] || .55;
  const vert = H > W * 1.15, side = vert ? W : H;
  let sub = [k.tier, k.seat ? 'Place ' + k.seat : ''].filter(Boolean).join(' · '), holder = d.showHolder && k.holder ? k.holder : '';
  const code = d.showCode !== false;
  // Le bloc (QR + numéro + catégorie + titulaire + logo FatiBillet) doit tenir ENTIER dans le billet : le logo n'est jamais coupé.
  const fit = () => {
    let q = Math.min(side * sz, (vert ? W : W * .42) - 6, 60), f = 2, p = 1.2;
    for (let i = 0; i < 4; i++) {
      f = Math.max(1.5, Math.min(3.2, q / 11)); p = Math.max(1, q * .06);
      const lines = (code ? 1 : 0) + (sub ? 1 : 0) + (holder ? 1 : 0), extra = f * 1.2 * lines + f * 1.9 + .5 * (lines + 1) + .6;
      q = Math.min(q, H * (pos === 'd' || pos === 'g' ? .92 : .86) - 2 * p - extra);
    }
    return { q, f, p };
  };
  let z = fit();
  if (z.q < 12 && holder) { holder = ''; z = fit(); }
  if (z.q < 12 && sub) { sub = ''; z = fit(); }
  const qr = Math.max(10, z.q), pad = z.p, fs = z.f;
  const url = ds55Url(d);
  const bg = url ? `<img class="tk55-bg" src="${esc(url)}" alt="">` : `<div class="tk55-vide"><b>Votre dessin ici</b><span>Envoyez l'image de votre billet dans « Mon dessin de billet ».</span></div>`;
  if (H < 32 && !vert) { // billet très plat (bracelet…) : QR code à gauche, numéro, catégorie et logo FatiBillet à côté
    const p2 = .8, q2 = Math.max(8, H * (pos === 'd' || pos === 'g' ? .88 : .82) - 2 * p2), f2 = Math.max(1.2, Math.min(2.4, q2 / 4.8));
    return `<div class="print-tk tk55" style="width:${W}mm;height:${H}mm">${bg}
    <div class="tk55-q tk55-row tk55-p-${pos}" style="padding:${p2}mm;font-size:${f2.toFixed(2)}mm">
      <div class="tk55-qr" style="width:${q2.toFixed(2)}mm;height:${q2.toFixed(2)}mm">${qrSvg(k.code)}</div>
      <div class="tk55-c">${code ? `<b class="tk55-n">N° ${esc(k.code)}</b>` : ''}${k.tier ? `<span class="tk55-t">${esc(k.tier)}</span>` : ''}<img class="tk55-fb" src="logo.png" alt="FatiBillet"></div>
    </div></div>`;
  }
  return `<div class="print-tk tk55" style="width:${W}mm;height:${H}mm">${bg}
    <div class="tk55-q tk55-p-${pos}" style="width:${(qr + 2 * pad).toFixed(2)}mm;padding:${pad.toFixed(2)}mm;font-size:${fs.toFixed(2)}mm">
      <div class="tk55-qr" style="width:${qr.toFixed(2)}mm;height:${qr.toFixed(2)}mm">${qrSvg(k.code)}</div>
      ${code ? `<b class="tk55-n">N° ${esc(k.code)}</b>` : ''}
      ${sub ? `<span class="tk55-t">${esc(sub)}</span>` : ''}
      ${holder ? `<span class="tk55-t">${esc(holder)}</span>` : ''}
      <img class="tk55-fb" src="logo.png" alt="FatiBillet">
    </div></div>`;
}
const _ticketHTML55 = ticketHTML;
ticketHTML = function (k, d, ev) {
  if (!d || d.format !== 'dessin') return _ticketHTML55(k, d, ev);
  try {
    const g = geo47(d), t = tk55(k, d, g.W, g.H);
    if (!g.cols) return t;
    return `<div class="s47-c" style="width:${g.w}mm;height:${g.h}mm"><div class="s47-z" style="width:${g.W.toFixed(2)}mm;height:${g.H.toFixed(2)}mm;${g.z === 1 ? '' : `transform:scale(${g.z.toFixed(4)})`}">${t}</div></div>`;
  } catch (e) { console.error(e); return tk55(k, d, Math.max(20, +d.w || 170), Math.max(15, +d.h || 60)); }
};

/* ---------- 2. FORMULAIRE ---------- */
function ds55Box(d) {
  const o = (L, v) => L.map(([k, l]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${l}</option>`).join('');
  return `<fieldset class="pd47 ds55" id="ds55Box" ${d.format === 'dessin' ? '' : 'hidden'}><legend>Mon dessin de billet</legend>
    <div class="ds55-cur" id="ds55Cur"></div>
    <label class="f">Envoyer l'image de mon billet <span class="xs mut">(photo PNG, JPG ou WebP, ou un PDF ; jusqu'à 20 Mo, réduite automatiquement)</span><input type="file" id="ds55File" accept="image/*,application/pdf"></label>
    <div class="g2"><label class="f">Place du QR code<select data-i="ds55Q">${o(DS55_POS, d.dsgQ || 'd')}</select></label>
      <label class="f">Taille du QR code<select data-i="ds55S">${o(DS55_SZ, d.dsgQs || 'm')}</select></label></div>
    <p class="xs mut" style="margin:0">FatiBillet ajoute sur votre dessin un bloc blanc avec le <b>vrai QR code</b> de chaque billet, son numéro, la catégorie et le <b>petit logo FatiBillet</b>. Ce bloc est obligatoire : c'est lui qui est scanné à l'entrée. Prévoyez une zone libre sur votre dessin et choisissez sa place ici. La hauteur du billet suit la forme de votre image.</p>
  </fieldset>`;
}
function ds55Sync() {
  const d = UI.pd || {}, on = d.format === 'dessin', f = $('#pdForm'); if (!f) return;
  const b = $('#ds55Box'); if (b) b.hidden = !on;
  // réglages sans effet sur ce format : estompés
  ['bg', 'fg', 'accent', 'title', 'subtitle'].forEach(n => { const i = f.elements[n], l = i && i.closest('label'); if (l) l.style.opacity = on ? '.45' : ''; });
  const lp = f.querySelector('fieldset.pd47:not(.ds55)'); if (lp) lp.hidden = on;
  const c = $('#ds55Cur'); if (c) { const u = ds55Url(d); c.innerHTML = u ? `<img src="${esc(u)}" alt="Votre dessin"><span class="sm">Dessin envoyé${d.dsgR ? ` · forme ${(+d.dsgR).toFixed(2)} : 1` : ''}</span><button type="button" class="btn s ghost" data-a="ds55Off">Retirer</button>` : '<span class="sm mut">Aucun dessin pour le moment : envoyez l\'image de votre billet.</span>'; }
}
const _impression55 = ORG_R.impression;
ORG_R.impression = async (...a) => {
  const h = await _impression55(...a), d = UI.pd || {};
  setTimeout(ds55Sync, 0);
  return h.replace(/(<label class="f">Titre \(vide)/, ds55Box(d) + '$1');
};
const _pdPreview55 = pdPreview;
pdPreview = function () { _pdPreview55.apply(this, arguments); try { ds55Sync(); } catch (e) { /* aperçu seulement */ } };
const _pdFormat55 = I.pdFormat;
I.pdFormat = v => {
  _pdFormat55(v);
  if (v === 'dessin' && +UI.pd.dsgR > 0) { ds55Size(+UI.pd.dsgR); pdPreview(); }
};
// Hauteur (ou largeur) calculée d'après la forme de l'image, dans les limites du formulaire (20 à 300 mm).
function ds55Size(r) {
  const d = UI.pd; let w = Math.max(40, Math.min(300, +d.w || 170)), h = Math.round(w / r);
  if (h > 300) { h = 300; w = Math.round(h * r); } if (h < 15) { h = 15; w = Math.min(300, Math.round(h * r)); }
  Object.assign(d, { w, h }); const f = $('#pdForm'); if (f) { f.elements.w.value = w; f.elements.h.value = h; }
}
Object.assign(I, {
  ds55Q(v) { pdRead(); UI.pd.dsgQ = v; pdPreview(); },
  ds55S(v) { pdRead(); UI.pd.dsgQs = v; pdPreview(); },
});
A.ds55Off = () => { pdRead(); UI.pd.dsg = ''; UI.pd.dsgR = 0; pdPreview(); };

/* ---------- 3. ENVOI DE L'IMAGE (réduite sur le téléphone) ---------- */
let PDF55 = null;
function pdf55() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (PDF55) return PDF55;
  PDF55 = new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'; s.async = true;
    s.onload = () => { try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; ok(window.pdfjsLib); } catch (e) { ko(e); } };
    s.onerror = () => { PDF55 = null; ko(new Error('Lecture du PDF impossible (connexion ?). Essayez avec une image.')); };
    document.head.appendChild(s);
  });
  return PDF55;
}
async function ds55Source(file) { // → canvas ou image prête à dessiner, avec sa taille
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '')) {
    const lib = await pdf55(), doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise, pg = await doc.getPage(1);
    const v0 = pg.getViewport({ scale: 1 }), sc = Math.min(4, 2600 / Math.max(v0.width, v0.height)), v = pg.getViewport({ scale: sc });
    const c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: x, viewport: v }).promise;
    return { el: c, w: c.width, h: c.height };
  }
  const u = URL.createObjectURL(file);
  try {
    const im = new Image(); im.decoding = 'async';
    await new Promise((ok, ko) => { im.onload = ok; im.onerror = () => ko(new Error('Image illisible sur cet appareil. Enregistrez-la en PNG ou JPG, puis réessayez.')); im.src = u; });
    if (!im.naturalWidth) throw new Error('Image illisible.');
    return { el: im, w: im.naturalWidth, h: im.naturalHeight, u };
  } catch (e) { URL.revokeObjectURL(u); throw e; }
}
async function ds55Shrink(file) {
  const s = await ds55Source(file);
  try {
    const k = Math.min(1, 2600 / Math.max(s.w, s.h)), w = Math.max(1, Math.round(s.w * k)), h = Math.max(1, Math.round(s.h * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(s.el, 0, 0, w, h);
    let blob = null;
    for (const q of [.9, .82, .72, .6]) { blob = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); if (blob && blob.size <= 2.8 * 1024 * 1024) break; }
    if (!blob) throw new Error('Préparation de l\'image impossible.');
    if (blob.size > 3 * 1024 * 1024) throw new Error('Image trop lourde, même réduite. Essayez une image plus simple.');
    return { file: new File([blob], 'billet.jpg', { type: 'image/jpeg' }), r: w / h };
  } finally { if (s.u) URL.revokeObjectURL(s.u); }
}
document.addEventListener('change', async e => {
  if (e.target.id !== 'ds55File') return; const i = e.target, f = i.files && i.files[0], id = UI.pdFor; if (!f) return;
  if (f.size > 20 * 1024 * 1024) { i.value = ''; return toast('Fichier trop lourd (20 Mo au maximum).'); }
  if (!/^image\//.test(f.type) && f.type !== 'application/pdf' && !/\.(pdf|png|jpe?g|webp|heic|heif|gif|bmp)$/i.test(f.name || '')) { i.value = ''; return toast('Choisissez une image (PNG, JPG…) ou un PDF.'); }
  i.disabled = true; toast('Préparation de votre dessin…');
  try {
    const x = await ds55Shrink(f); toast('Envoi de votre dessin…');
    const u = await uploadImage(x.file); if (UI.pdFor !== id || !safeUrl(u)) return;
    pdRead(); Object.assign(UI.pd, { format: 'dessin', dsg: u, dsgR: +x.r.toFixed(4) });
    const fm = $('#pdForm'); if (fm && fm.elements.format) fm.elements.format.value = 'dessin';
    ds55Size(x.r); pdPreview();
    toast('Dessin ajouté. Vérifiez la place du QR code, puis cliquez sur « Enregistrer le modèle ».');
  } catch (x) { toast(x.message || 'Envoi impossible.'); }
  if (i.isConnected) { i.disabled = false; i.value = ''; }
});

/* ---------- 4. ENREGISTREMENT DU MODÈLE (avec le dessin) ---------- */
F.pdSave = async (f, form) => {
  pdRead(); const d = UI.pd, p = {};
  ['format', 'w', 'h', 'bg', 'fg', 'accent', 'title', 'subtitle', 'showLogo', 'showQR', 'showCode', 'showHolder', 'showDates', 'showPrice', 'showOrg', 'orgBg', 'orgLogo', 'photos', 'paper', 'sheet', 'sheetW', 'sheetH', 'per', 'pos', 'dsg', 'dsgR', 'dsgQ', 'dsgQs'].forEach(k => { if (d[k] !== undefined) p[k] = d[k]; });
  if (p.photos) p.photos = photos47(p);
  if (p.dsg && !safeUrl(p.dsg)) delete p.dsg;
  if (JSON.stringify(p).length > 4800 && p.pos) { const K = pos47Key(d); p.pos = p.pos[K] ? { [K]: p.pos[K] } : {}; }
  if (JSON.stringify(p).length > 5000) return toast('Modèle trop chargé pour être enregistré : retirez une photo.');
  if (p.format === 'dessin' && !p.dsg) toast('Pensez à envoyer l\'image de votre billet.');
  await rpc2('save_print_design', { p_event: form.dataset.id, p }); toast('Modèle enregistré pour cet événement.');
};
// Impression : le format « dessin » sans image n'imprime rien de faux.
const _pdPrint55 = A.pdPrint;
A.pdPrint = async function (el) {
  pdRead(); if (UI.pd.format === 'dessin' && !ds55Url(UI.pd)) return toast('Envoyez d\'abord l\'image de votre billet (« Mon dessin de billet »).');
  return _pdPrint55.call(this, el);
};

// boot() est désormais appelé par modules56.js.
