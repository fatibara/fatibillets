'use strict';
/* FatiBillets — lot 45 : modèles de billets par catégorie et impression corrigée.
   - 6 nouveaux modèles (170 × 60 mm, inspirés de la planche « 6 modèles de billets ») : Gala / VIP, Concert / Festival,
     Spectacle / Humour, Conférence / Forum, Sport / Match, Cinéma (pellicule), plus « Automatique selon la catégorie ».
   - Impression : la page s'adapte au billet (A4 paysage pour les bracelets et les grands formats) ou « une page par billet,
     au format exact » pour les imprimantes de tickets et de bracelets. Les couleurs de fond sont toujours imprimées
     et plus rien n'est coupé par la fenêtre d'aperçu.
   - Aperçu : le billet entier est affiché, réduit si besoin (bracelets de 250 mm compris).
   Chargé après modules34.js. */

/* ---------- 1. MODÈLES PAR CATÉGORIE ---------- */
const TK35 = {
  gala: { l: 'Gala / VIP — noir et or', bg: '#0d0d12', fg: '#f3e9d2', accent: '#c9a45c' },
  concert: { l: 'Concert / Festival — bandeau date', bg: '#fbf5ec', fg: '#16213e', accent: '#e8562a' },
  spectacle: { l: 'Spectacle / Humour / Théâtre — bordeaux', bg: '#5a1628', fg: '#f6dccd', accent: '#e9bfa8' },
  conference: { l: 'Conférence / Forum / Formation — vert et or', bg: '#0f3d2e', fg: '#f3ead2', accent: '#c9a45c' },
  sport: { l: 'Sport / Match — porte, tribune, siège', bg: '#161c36', fg: '#f3ead2', accent: '#f26a0f' },
  cinema_film: { l: 'Cinéma — pellicule', bg: '#f3ebdd', fg: '#141414', accent: '#7a5a1e' },
};
Object.entries(TK35).forEach(([k, t]) => { PRINT_PRESETS[k] = { l: 'Modèle ' + t.l, w: 170, h: 60, bg: t.bg, fg: t.fg, accent: t.accent, theme: k }; });
PRINT_PRESETS.categorie = { l: 'Modèle automatique selon la catégorie de l\'événement', w: 170, h: 60, theme: 'auto' };

function tk35Pick(cat, name) {
  const s = norm([cat, name].filter(Boolean).join(' '));
  if (/foot|sport|match|tournoi|basket|lutte|combat|boxe|championnat|stade|course|marathon/.test(s)) return 'sport';
  if (/cine|film|projection|avant-premiere/.test(s)) return 'cinema_film';
  if (/confer|forum|seminaire|formation|atelier|salon|business|congres|sommet|colloque|panel|masterclass/.test(s)) return 'conference';
  if (/humour|rire|stand|theatre|spectacle|comedie|danse|ballet|piece|one man/.test(s)) return 'spectacle';
  if (/gala|miss|mister|vip|diner|soiree|awards|ceremonie|mariage|bal\b|prestige/.test(s)) return 'gala';
  return 'concert';
}
const tk35Up = s => tk35e(String(s || '').toLocaleUpperCase('fr-FR'));
const tk35e = s => esc(s == null ? '' : String(s));
function tk35Data(k, d, ev) {
  const e = (typeof evOf === 'function' && ev && ev.id ? evOf(ev.id) : null) || ev || {}, at = ts(k.date || Date.now()), D0 = new Date(at);
  const P = typeof PR === 'function' ? PR(e) : {};
  const pr = +k.price > 0 ? money(k.price, ev.currency || e.currency) : +k.face_price > 0 ? money(k.face_price, ev.currency || e.currency) : '';
  const cat = e.category || ev.category || '';
  return {
    e, cat, title: d.title || ev.name || e.name || '', kicker: d.subtitle || [cat, ev.city || e.city].filter(Boolean).join(' · '),
    day: D0.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''), dnum: D0.getDate(), mon: D0.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', ''), year: D0.getFullYear(),
    date: D0.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }), hour: hFmt(at), doors: P.doors || '', entrance: P.entrance || '',
    place: [ev.venue || e.venue, ev.city || e.city].filter(Boolean).join(', '), tier: k.tier || 'Entrée', seat: k.seat || '',
    holder: d.showHolder && k.holder ? k.holder : '', code: k.code || '', price: pr,
  };
}
function tk35Cells(x, d, theme) {
  const L = [];
  if (d.showDates) {
    if (theme === 'concert') L.push(['Horaires', (x.doors ? 'Portes ' + x.doors + ' · ' : '') + 'Début ' + x.hour]);
    else { L.push(['Date', x.date]); L.push([theme === 'cinema_film' ? 'Séance' : 'Heure', x.hour]); }
  }
  if (x.place) L.push([theme === 'spectacle' ? 'Salle' : 'Lieu', x.place]);
  if (theme !== 'sport') L.push([theme === 'conference' ? 'Pass' : 'Place', x.seat ? 'Place ' + x.seat : theme === 'conference' ? x.tier : 'Placement libre']);
  return L;
}
function tk35(theme, k, d, ev, W, H) {
  const x = tk35Data(k, d, ev);
  if (theme === 'auto') theme = tk35Pick(x.cat, x.title);
  const fs = Math.max(1.6, Math.min(3.4, H / 24)), stubW = Math.round(Math.min(W * .29, 58)), qr = d.showQR ? Math.max(12, Math.min(H * .46, stubW - 12)) : 0;
  const tl = x.title.length, tsz = tl > 34 ? 1.9 : tl > 24 ? 2.3 : tl > 16 ? 2.8 : 3.2;
  const logo = d.showLogo ? `<img src="logo.png" alt="FatiBillet" class="tk35-logo">` : '';
  const catTxt = x.cat || TK35[theme].l.split(' ')[0];
  const cells = tk35Cells(x, d, theme).map(([a, b]) => `<div class="${/^(Lieu|Salle)$/.test(a) ? 'tk35-lieu' : ''}"><small>${tk35Up(a)}</small><b>${tk35e(b)}</b></div>`).join('');
  const who = [x.holder ? `<div class="tk35-lieu"><small>${theme === 'conference' ? 'PARTICIPANT' : 'TITULAIRE'}</small><b>${tk35e(x.holder)}</b></div>` : '', x.price ? `<div class="tk35-pd"><small>PRIX</small><b class="tk35-pr">${tk35e(x.price)}</b></div>` : ''].join('');
  const foot = { gala: 'Billet authentique', concert: 'Billet authentique · contrôlé à l\'entrée par QR code', spectacle: 'Billet authentique · non cessible', conference: 'Pass nominatif · pièce d\'identité', sport: x.doors ? '' : 'Billet authentique · contrôle QR', cinema_film: 'Billet authentique · contrôle QR' }[theme];
  const boxes = theme === 'sport' ? `<div class="tk35-bx">${x.entrance ? `<div><small>PORTE</small><b>${tk35e(x.entrance)}</b></div>` : ''}<div><small>TRIBUNE</small><b>${tk35e(x.tier)}</b></div><div class="on"><small>SIÈGE</small><b>${tk35e(x.seat || 'Libre')}</b></div></div>` : '';
  const sportRow = theme === 'sport' ? `<div class="tk35-g tk35-g2">${d.showDates ? `<div><small>DATE</small><b>${tk35e(x.date + ' · ' + x.hour)}</b></div>` : ''}${x.place ? `<div class="tk35-lieu"><small>LIEU</small><b>${tk35e(x.place)}</b></div>` : ''}${who}</div>` : '';
  const main = `<div class="tk35-m"><div class="tk35-top">${logo}<span class="tk35-cat">${tk35Up(catTxt)}</span></div>
    ${x.kicker ? `<div class="tk35-k">${tk35Up(x.kicker)}</div>` : ''}<div class="tk35-t" style="font-size:${tsz}em">${tk35e(x.title)}</div><i class="tk35-ln"></i>
    ${theme === 'sport' ? boxes + sportRow : `<div class="tk35-g">${cells}</div><div class="tk35-g tk35-g2">${who}${foot ? `<span class="tk35-ft">${tk35Up(foot)}</span>` : ''}</div>`}</div>`;
  const stubTop = { gala: 'Admission', concert: x.tier, spectacle: 'Entrée', conference: 'Pass ' + x.tier, sport: x.entrance ? 'Entrée porte ' + x.entrance : 'Entrée', cinema_film: 'Entrée unique' }[theme];
  const stubBot = theme === 'cinema_film' || theme === 'spectacle' ? (x.seat ? x.tier + ' · ' + x.seat : x.tier) : theme === 'sport' ? (x.doors ? 'Ouverture des portes à ' + x.doors : x.tier) : x.tier + ' · 1 personne';
  const stub = `<div class="tk35-s" style="width:${stubW}mm"><div class="tk35-sh"><small>${tk35Up(stubTop)}</small>${d.showCode ? `<b>N° ${tk35e(x.code)}</b>` : ''}</div>
    ${qr ? `<div class="tk35-qr" style="width:${qr.toFixed(1)}mm;height:${qr.toFixed(1)}mm">${qrSvg(x.code)}</div>` : ''}<div class="tk35-sf"><b>${tk35Up(stubBot)}</b>${theme === 'sport' ? '' : `<span>${theme === 'concert' ? 'www.fatibillet.com' : 'Scannez à l\'entrée'}</span>`}</div></div>`;
  const date = theme === 'concert' ? `<div class="tk35-dt"><small>${tk35Up(x.day)}.</small><b>${x.dnum}</b><small>${tk35Up(x.mon)}.</small><span>${x.year}</span></div>` : '';
  const body = theme === 'spectacle' ? stub + '<i class="tk35-cut"></i>' + main : date + main + '<i class="tk35-cut"></i>' + stub;
  return `<div class="print-tk tk35 tk35-${theme}" style="width:${W}mm;height:${H}mm;font-size:${fs.toFixed(2)}mm">${body}</div>`;
}
const _ticketHTML35 = ticketHTML;
ticketHTML = function (k, d, ev) {
  const P = d && PRINT_PRESETS[d.format];
  if (!P || !P.theme) return _ticketHTML35(k, d, ev);
  try { return tk35(P.theme, k, d, ev || {}, Math.max(120, +d.w || 170), Math.max(42, +d.h || 60)); } catch (e) { return _ticketHTML35(k, Object.assign({}, d, { format: 'classique' }), ev); }
};

/* ---------- 2. APERÇU : BILLET ENTIER, RÉDUIT SI BESOIN ---------- */
const _pdPreview35 = pdPreview;
pdPreview = function () {
  _pdPreview35();
  const box = $('#pdPreview'), sc = box && box.querySelector('.pd-scale'), tk = sc && sc.firstElementChild; if (!tk) return;
  tk.style.transform = ''; sc.style.height = ''; sc.style.width = ''; sc.style.overflow = '';
  const avail = box.clientWidth - 28, w = tk.offsetWidth, h = tk.offsetHeight;
  if (w > avail && avail > 50) { const r = avail / w; tk.style.transformOrigin = '0 0'; tk.style.transform = `scale(${r})`; sc.style.width = (w * r) + 'px'; sc.style.height = (h * r) + 'px'; sc.style.overflow = 'hidden'; }
  const f = $('#pdForm'), P = UI.pd && PRINT_PRESETS[UI.pd.format];
  const note = $('#pd35Note'); if (note) note.hidden = !(P && P.theme);
  if (f) ['bg', 'fg', 'accent'].forEach(n => { const i = f.elements[n]; if (i && i.closest('label')) i.closest('label').style.opacity = P && P.theme ? '.45' : ''; });
};

/* ---------- 3. FORMULAIRE : PAPIER D'IMPRESSION ---------- */
UI.pd35Paper = UI.pd35Paper || 'auto';
const _impression35 = ORG_R.impression;
ORG_R.impression = async () => {
  const h = await _impression35();
  const paper = `<label class="f">Papier<select data-i="pd35Paper"><option value="auto" ${UI.pd35Paper === 'auto' ? 'selected' : ''}>Feuille A4 — orientation automatique (paysage pour bracelets et grands formats)</option><option value="exact" ${UI.pd35Paper === 'exact' ? 'selected' : ''}>Un billet par page, au format exact (imprimante de tickets ou de bracelets)</option></select></label>
    <p class="xs mut" id="pd35Note" style="margin:-4px 0 0" hidden>Les modèles par catégorie ont leurs propres couleurs : les réglages Fond, Texte et Accent ne s'appliquent pas.</p>`;
  return h.replace(/(<label class="f">Format<select[\s\S]*?<\/select><\/label>)/, '$1' + paper)
    .replace('Désactivez les marges et en-têtes du navigateur pour respecter les dimensions.', 'Dans la fenêtre d\'impression : Marges « Aucune » ou « Par défaut », Échelle 100 %, cochez « Graphiques d\'arrière-plan » et décochez « En-têtes et pieds de page ».');
};
I.pd35Paper = v => { UI.pd35Paper = v; };

/* ---------- 4. IMPRESSION : PAGE ADAPTÉE, RIEN DE COUPÉ ---------- */
function pd35Page(W, H, paper) {
  if (paper === 'exact') return `@page{size:${W}mm ${H}mm;margin:0}`;
  return W > 196 && W <= 285 ? '@page{size:A4 landscape;margin:6mm}' : W > 285 ? `@page{size:${W + 12}mm ${Math.max(H + 12, 100)}mm;margin:6mm}` : '@page{size:A4 portrait;margin:6mm}';
}
const _pdPrint35 = A.pdPrint;
A.pdPrint = async function (el) {
  pdRead(); if (UI.pd.format === 'officiel') return _pdPrint35.call(this, el);
  const L = pdFiltered().slice(0, 500), ev = window.__statsEv;
  if (!L.length) return toast('Aucun billet à imprimer avec ces critères.');
  await loadData().catch(() => null);
  const P = PRINT_PRESETS[UI.pd.format] || {}, W = Math.max(P.theme ? 120 : 20, +UI.pd.w || 150), H = Math.max(P.theme ? 42 : 15, +UI.pd.h || 60), paper = UI.pd35Paper || 'auto';
  const land = paper === 'auto' && W > 196 && W <= 285;
  modal(`<style>${pd35Page(W, H, paper)}</style><div class="noprint row between eb-bar"><b>${L.length} billet(s) · ${W} × ${H} mm</b><div class="row"><button class="btn s" data-a="print">Imprimer</button><button class="btn s ghost" data-a="close">Fermer</button></div></div>
    <p class="xs mut noprint" style="margin:0 0 10px">${paper === 'exact' ? `Une page de ${W} × ${H} mm par billet : choisissez ce format de papier (ou « Personnalisé ») sur votre imprimante.` : land ? 'Feuille A4 en paysage : le bracelet ou le billet est imprimé en entier.' : 'Feuille A4.'} Cochez « Graphiques d'arrière-plan » pour imprimer les couleurs.</p>
    <div class="print-sheet pd35-sheet ${paper === 'exact' ? 'pd35-exact' : ''}">${L.map(k => ticketHTML(k, UI.pd, ev)).join('')}</div>`);
  const dl = $('#dlg'); if (dl) dl.classList.add('dlg-wide', 'pd35-dlg');
  setTimeout(() => window.print(), 400);
};
$('#dlg').addEventListener('close', () => { const d = $('#dlg'); if (!d.open) d.classList.remove('pd35-dlg'); });

// boot() est désormais appelé par modules36.js.
