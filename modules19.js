'use strict';
/* FatiBillets — v25 : billets détaillés (modèles « Billets FatiBillet 210×74 » et « Site & application » 2).
   - Billet d'événement à l'écran (« Mon billet ») : affiche, catégorie, date, horaires, lieu, placement, titulaire, QR.
   - E-billet A4 à imprimer ou enregistrer en PDF.
   - Planche officielle 210 × 74 mm recto-verso (coupon de contrôle) dans l'impression de l'organisateur.
   - Billet de car à l'écran (« Mon voyage ») et carte d'embarquement 80 mm avec coupon bagage.
   Seules des informations réelles sont affichées : rien n'est inventé (pas de porte, rang ou quai tant qu'ils n'existent pas).
   Chargé après modules18.js. */

/* =====================================================================
   0. OUTILS
   ===================================================================== */
const PR = ev => (ev && ev.practical && typeof ev.practical === 'object' ? ev.practical : {});
const doorsTxt = ev => PR(ev).doors ? 'Portes ' + PR(ev).doors : '';
const evOf = id => (DATA && DATA.events ? DATA.events.find(e => e.id === id) : null) || null;
const dateOf = (ev, at) => ev ? ev.dates.find(d => Math.abs(d.start - ts(at)) < 6e4) || null : null;
const SITE = () => (DATA && DATA.site) || {};
const supportLine = () => { const S = SITE(); return [S.contact_phone, S.contact_email].filter(Boolean).map(esc).join(' · '); };
const mapsUrl = (...parts) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(parts.filter(Boolean).join(', '));
const band = txt => `<div class="tkb-band" aria-hidden="true"><span>${Array(8).fill(esc(txt)).join(' · ')} ·</span></div>`;
const fld = (l, v, s) => v ? `<div class="tkf"><small>${l}</small><b>${v}</b>${s ? `<span>${s}</span>` : ''}</div>` : '';
const ACCESS_RULES = ev => [
  'Billet nominatif : une pièce d\'identité peut être demandée à l\'entrée.',
  'Un seul passage par billet : toute copie est refusée après le premier contrôle.',
  'Non remboursable, sauf annulation de l\'événement.',
  ...(PR(ev).forbidden ? ['Objets interdits : ' + PR(ev).forbidden + '.'] : []),
  ...(PR(ev).age ? ['Âge : ' + PR(ev).age + '.'] : []),
  ...(PR(ev).dress ? ['Tenue : ' + PR(ev).dress + '.'] : []),
  ...(ev && ev.access ? [ev.access] : []),
];
const logoImg = (cls = '') => `<img src="logo.png" alt="FatiBillet" class="tk-logo ${cls}" width="1002" height="326">`;

/* =====================================================================
   1. BILLET D'ÉVÉNEMENT À L'ÉCRAN
   ===================================================================== */
const tkStatus = k => k.status === 'valide' ? ['Valide · non scanné', 'ok'] : k.status === 'utilise' ? ['Utilisé' + (k.scanned_at ? ' le ' + dtFmt(k.scanned_at) : ''), 'used'] : ['Remboursé', 'ko'];
ticketCard = function (k, o, actions = true) {
  const ev = evOf(o.event.id), d = dateOf(ev, o.starts_at), i = o.tickets.indexOf(k) + 1, n = o.tickets.length, [st, sc] = tkStatus(k);
  const img = ev ? bg(ev, 160) : 'background:linear-gradient(135deg,#1E2647,#141A33)';
  const holder = k.holder || o.buyer_name || '';
  return `<div class="etk-wrap"><article class="etk ${k.status !== 'valide' ? 'is-off' : ''}">
    <div class="etk-top" style="${img}"><div class="etk-org"><span>${esc(o.event.org_name || 'FatiBillets')} présente</span><span class="etk-cat">${esc(k.tier)}</span></div>
      <div class="etk-tt">${ev && (ev.category || ev.slogan) ? `<small>${esc(ev.slogan || ev.category)}</small>` : ''}<h3>${esc(o.event.name)}</h3></div></div>
    <div class="etk-grid">${fld('Date', esc(dFmt(o.starts_at)), new Date(ts(o.starts_at)).getFullYear())}${fld('Horaires', doorsTxt(ev) || 'Début ' + hFmt(o.starts_at), doorsTxt(ev) ? 'Début ' + hFmt(o.starts_at) : d && d.end ? 'Fin ' + hFmt(d.end) : '')}${PR(ev).entrance ? fld('Entrée', esc(PR(ev).entrance)) : ''}
      ${fld('Lieu', esc(o.event.venue || '—'), esc([o.event.city, ev && ev.country].filter(Boolean).join(', ')))}${fld('Placement', k.seat ? 'Place ' + esc(k.seat) : 'Placement libre', esc(k.tier))}
      ${fld('Titulaire', esc(holder))}${fld('Prix', fmt(k.price, o.currency))}</div>
    <div class="etk-cut"></div>
    <div class="etk-qr"><p>Présentez ce code à l'entrée</p><div class="etk-qrbox">${qrSvg(k.code)}</div><b>N° ${esc(k.code)}</b><small>Billet ${i} sur ${n} · Commande ${esc(o.id.slice(0, 8).toUpperCase())}</small></div>
    ${band('FATIBILLET · BILLET AUTHENTIQUE · ' + holder.toUpperCase())}
  </article>
  <div class="etk-meta"><span class="etk-st ${sc}"><i></i>${esc(st)}</span><span class="xs mut">${ic('user')} Billet nominatif : une pièce d'identité peut être demandée à l'entrée.</span></div>
  ${actions ? tkInfos(ev) : ''}
  ${actions ? `<div class="etk-acts noprint"><button class="tka" data-a="tkPdf" data-order="${o.id}" data-code="${esc(k.code)}">${ic('download')} Billet PDF</button>
    ${o.event.venue || o.event.city ? `<a class="tka" href="${mapsUrl(o.event.venue, o.event.city, ev && ev.country)}" target="_blank" rel="noopener noreferrer">${ic('pin')} Itinéraire</a>` : ''}
    ${ev ? `<button class="tka" data-a="ics" data-id="${ev.id}">${ic('cal')} Calendrier</button>${ev.organizer_id ? `<a class="tka" href="#/organisateur/${ev.organizer_id}">${ic('user')} Organisateur</a>` : ''}` : ''}</div>` : ''}
  </div>`;
};

function tkInfos(ev) {
  const P = PR(ev), L = [['clock', 'Ouverture des portes', P.doors], ['pin', 'Entrée', P.entrance], ['pin', 'Accès et parking', [P.access, P.parking].filter(Boolean).join(' · ')], ['users', 'Personnes à mobilité réduite', P.pmr], ['shield', 'Objets interdits', P.forbidden], ['user', 'Âge et tenue', [P.age, P.dress].filter(Boolean).join(' · ')]].filter(x => x[2]);
  return L.length ? `<div class="tki"><b>Infos pratiques</b>${L.map(([i, l, v]) => `<div class="tki-r">${ic(i)}<span><b>${l}</b><small>${esc(v)}</small></span></div>`).join('')}</div>` : '';
}

/* =====================================================================
   2. E-BILLET A4 (PDF)
   ===================================================================== */
async function ebPage(k, o, i, n, orgPhone) {
  const ev = evOf(o.event.id), d = dateOf(ev, o.starts_at), holder = k.holder || o.buyer_name || '';
  return `<section class="eb">
    <header class="eb-h">${logoImg()}<div><b>E-BILLET</b><span>Commande ${esc(o.id.slice(0, 8).toUpperCase())} · Billet ${i} sur ${n}</span></div></header>
    <p class="eb-note">Imprimez cette page ou présentez le billet dans votre espace FatiBillets (« Mes billets »).</p>
    <div class="eb-tk"><div class="eb-l"><div class="eb-img" style="${ev ? bg(ev, 160) : 'background:#141A33'}"><small>${esc((o.event.org_name || 'FatiBillets') + ' présente' + (ev && ev.category ? ' · ' + ev.category : ''))}</small><h2>${esc(o.event.name)}</h2></div>
      <div class="eb-grid">${fld('Date', esc(dFmt(o.starts_at)) + ' ' + new Date(ts(o.starts_at)).getFullYear())}${fld('Horaires', (doorsTxt(ev) ? doorsTxt(ev) + ' · ' : '') + 'Début ' + hFmt(o.starts_at) + (d && d.end ? ' · Fin ' + hFmt(d.end) : ''))}${fld('Lieu', esc([o.event.venue, o.event.city].filter(Boolean).join(', ')))}
      ${fld('Catégorie', esc(k.tier))}${fld('Placement', (PR(ev).entrance ? esc(PR(ev).entrance) + ' · ' : '') + (k.seat ? 'Place ' + esc(k.seat) : 'Placement libre'))}${fld('Titulaire', esc(holder))}${fld('Prix', fmt(k.price, o.currency))}${fld('Billet N°', esc(k.code))}${fld('Statut', esc(tkStatus(k)[0]))}</div></div>
      <div class="eb-r"><b class="eb-cat">${esc(k.tier)}</b><div class="eb-qr">${qrSvg(k.code)}</div><b class="eb-code">${esc(k.code)}</b><span>${k.seat ? 'Place ' + esc(k.seat) : 'Placement libre'}</span><small>Valable pour 1 personne</small></div></div>
    ${band('FATIBILLET · BILLET AUTHENTIQUE · ' + k.code)}
    <div class="eb-cols"><div><h3>Informations importantes</h3><ul class="eb-ul">${ACCESS_RULES(ev).map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>
      <div><h3>Accès</h3><div class="eb-map">${ic('pin')} ${esc([o.event.venue, o.event.city, ev && ev.country].filter(Boolean).join(', ') || 'Lieu communiqué par l\'organisateur')}</div>${[PR(ev).access, PR(ev).parking ? 'Parking : ' + PR(ev).parking : '', PR(ev).pmr ? 'Personnes à mobilité réduite : ' + PR(ev).pmr : ''].filter(Boolean).map(x => `<p class="sm" style="margin:6px 0 0">${esc(x)}</p>`).join('')}<p class="sm mut">Itinéraire : ouvrez « Itinéraire » sur votre billet dans l'application.</p></div></div>
    ${(PR(ev).program || []).length ? `<h3 class="eb-ph">Programme</h3><div class="eb-prog">${PR(ev).program.map(x => `<div><b>${esc(x.time)}</b><span>${esc(x.label)}</span></div>`).join('')}</div>` : ''}
    <footer class="eb-f"><span>Organisateur : ${esc(o.event.org_name || '—')}${orgPhone ? ' · ' + esc(orgPhone) : ''}</span><span>${supportLine() ? 'Assistance FatiBillets : ' + supportLine() : 'Assistance : fatibillets.vercel.app/#/aide'}</span></footer>
  </section>`;
}
async function tkPdf(orderId, code) {
  let o; try { o = await rpc('get_order', { p_id: orderId }); } catch (e) { return toast(e.message); }
  if (!o || o.status !== 'confirme') return toast('Ce billet n\'est pas encore disponible.');
  await loadData().catch(() => null);
  const ev = evOf(o.event.id); let phone = '';
  if (ev && ev.organizer_id) { try { const O = await rpc2('organizer_public', { p_id: ev.organizer_id }); phone = (O && O.phone) || ''; } catch (e) { /* facultatif */ } }
  const L = o.tickets.map((k, j) => ({ k, j })).filter(x => !code || x.k.code === code), n = o.tickets.length;
  const pages = (await Promise.all(L.map(x => ebPage(x.k, o, x.j + 1, n, phone)))).join('');
  modal(`<style>@page{size:A4;margin:10mm}</style><div class="noprint row between eb-bar"><b>${L.length > 1 ? L.length + ' billets' : 'Billet ' + esc(code || '')}</b><div class="row">${code && n > 1 ? `<button class="btn s ghost" data-a="tkPdfAll" data-order="${o.id}">Toute la commande (${n})</button>` : ''}<button class="btn s" data-a="print">Imprimer / PDF</button><button class="btn s ghost" data-a="close">Fermer</button></div></div><div class="eb-pages">${pages}</div><p class="xs mut noprint" style="margin:10px 0 0">Pour un PDF : choisissez « Enregistrer au format PDF » dans la fenêtre d'impression.</p>`);
  const dl = $('#dlg'); if (dl) dl.classList.add('dlg-wide');
}
Object.assign(A, {
  tkPdf(el) { tkPdf(el.dataset.order, el.dataset.code); },
  tkPdfAll(el) { tkPdf(el.dataset.order, ''); },
  showTicket(el) { tkPdf(el.dataset.order, el.dataset.code); },
});
$('#dlg').addEventListener('close', () => { const d = $('#dlg'); if (!d.open) d.classList.remove('dlg-wide'); });

/* =====================================================================
   3. PLANCHE OFFICIELLE 210 × 74 MM (IMPRESSION ORGANISATEUR)
   ===================================================================== */
PRINT_PRESETS.officiel = { l: 'Billet officiel FatiBillet, recto-verso', w: 210, h: 74 };
const guilloche = `<svg class="off-g" viewBox="0 0 120 120" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<ellipse cx="60" cy="60" rx="54" ry="22" transform="rotate(${i * 10} 60 60)"/>`).join('')}<circle cx="60" cy="60" r="16"/></svg>`;
function offRecto(k, ev) {
  const e = evOf(ev.id), d = dateOf(e, k.date), price = k.price != null ? money(k.price, ev.currency) : '';
  return `<div class="off off-r"><div class="off-m">${guilloche}<div class="off-h"><span>${esc((ev.org_name || ME && ME.org_name || '') + ' présente').toUpperCase()}</span><b class="off-cat">${esc(k.tier)}</b></div>
    <h2>${esc(ev.name)}</h2>${e && (e.slogan || e.category) ? `<em>${esc(e.slogan || e.category)}</em>` : ''}
    <div class="off-c"><div><small>DATE</small><b>${esc(dFmt(k.date))} ${new Date(ts(k.date)).getFullYear()}</b></div><div><small>HORAIRES</small><b>${doorsTxt(e) ? doorsTxt(e) + '<br>' : ''}Début ${hFmt(k.date)}${!doorsTxt(e) && d && d.end ? '<br>Fin ' + hFmt(d.end) : ''}</b></div><div><small>LIEU</small><b>${esc([ev.venue, ev.city].filter(Boolean).join(', '))}</b></div></div>
    <div class="off-b"><b>${PR(e).entrance ? esc(PR(e).entrance) + ' · ' : ''}${k.seat ? 'Place ' + esc(k.seat) : 'Placement libre'}${k.holder ? ' · ' + esc(k.holder) : ''}</b>${price ? ` · <span>${price}</span>` : ''}</div><i class="off-holo"></i></div>
    <div class="off-s">${logoImg('w')}<div class="off-qr">${qrSvg(k.code)}</div><b>N° ${esc(k.code)}</b><span>${esc(k.tier)}</span></div></div>`;
}
function offVerso(k, ev) {
  const e = evOf(ev.id), orgPhone = ME && ME.id === (e && e.organizer_id) ? (ME.org_public_phone || '') : '';
  return `<div class="off off-v"><div class="off-s">${logoImg('w')}<b class="off-cc">COUPON DE<br>CONTRÔLE</b><b>N° ${esc(k.code)}</b><span>Détaché par le personnel à l'entrée.</span></div>
    <div class="off-m"><div class="off-vh"><h3>Conditions d'accès</h3>${logoImg()}</div><ul>${ACCESS_RULES(e).slice(0, 5).map(r => `<li>${esc(r)}</li>`).join('')}</ul>
    <div class="off-vf"><span>${esc(ev.org_name || (ME && ME.org_name) || '')}${orgPhone ? ' · ' + esc(orgPhone) : ''}</span><span>${supportLine() ? 'Assistance FatiBillets : ' + supportLine() : ''}</span></div></div></div>`;
}
const _ticketHTML19 = ticketHTML;
ticketHTML = function (k, d, ev) { return d && d.format === 'officiel' ? offRecto(k, ev) : _ticketHTML19(k, d, ev); };
const _pdPrint19 = A.pdPrint;
A.pdPrint = async function (el) {
  pdRead(); if (UI.pd.format !== 'officiel') return _pdPrint19.call(this, el);
  const L = pdFiltered().slice(0, 500), ev = window.__statsEv; if (!L.length) return toast('Aucun billet à imprimer avec ces critères.');
  await loadData().catch(() => null);
  const pages = []; for (let i = 0; i < L.length; i += 4) { const P = L.slice(i, i + 4); pages.push(`<div class="off-page">${P.map(k => offRecto(k, ev)).join('')}</div><div class="off-page">${P.map(k => offVerso(k, ev)).join('')}</div>`); }
  modal(`<style>@page{size:A4;margin:0}</style><div class="noprint row between eb-bar"><b>${L.length} billet(s) · ${Math.ceil(L.length / 4)} feuille(s) recto-verso</b><div class="row"><button class="btn s" data-a="print">Imprimer</button><button class="btn s ghost" data-a="close">Fermer</button></div></div><p class="xs mut noprint">Format A4, 4 billets de 210 × 74 mm par page. Imprimez en recto-verso (retournement bord long), sans marges ni en-têtes du navigateur. Chaque page impaire est un recto, la suivante son verso.</p><div class="off-sheet">${pages.join('')}</div>`);
  const dl = $('#dlg'); if (dl) dl.classList.add('dlg-wide');
  setTimeout(() => window.print(), 400);
};

/* =====================================================================
   4. BILLET DE CAR À L'ÉCRAN ET CARTE D'EMBARQUEMENT
   ===================================================================== */
const trLeft = at => { const h = Math.round((ts(at) - Date.now()) / 36e5); return h > 48 ? 'Départ dans ' + Math.round(h / 24) + ' jours' : h >= 1 ? 'Départ dans ' + h + ' h' : h >= 0 ? 'Départ imminent' : ''; };
function trCard(k, x) {
  const ok = k.status === 'confirme' && k.trip_status !== 'annule', vt = VT[k.vehicle_type] || 'Véhicule';
  const st = k.trip_status === 'annule' ? ['Trajet annulé par le transporteur', 'ko'] : k.status === 'confirme' ? ['Valide', 'ok'] : k.status === 'embarque' ? ['Embarqué' + (k.boarded_at ? ' le ' + dtFmt(k.boarded_at) : ''), 'used'] : k.status === 'en_attente' ? ['En attente de paiement', 'wait'] : ['Annulé', 'ko'];
  return `<div class="etk-wrap"><article class="etk trk ${ok ? '' : 'is-off'}">
    <div class="etk-top trk-top"><div class="etk-org"><span>${esc(k.carrier)}</span><span class="etk-cat">${esc(vt)}</span></div><div class="etk-tt"><small>BILLET DE ${esc(vt.toUpperCase())}</small></div></div>
    <div class="trk-route"><div><small>DÉPART</small><b>${esc(k.from)}</b><i>${hFmt(k.departs_at)}</i><span>${esc(k.from_station || '')}</span></div><div class="trk-mid">${ic('bus')}<span>${k.arrives_at ? dur(k.departs_at, k.arrives_at) : ''}</span></div><div class="r"><small>ARRIVÉE</small><b>${esc(k.to)}</b><i>${k.arrives_at ? hFmt(k.arrives_at) : '—'}</i><span>${esc(k.to_station || '')}</span></div></div>
    <div class="etk-grid">${fld('Date', esc(dFmt(k.departs_at)), new Date(ts(k.departs_at)).getFullYear())}${fld('Départ', hFmt(k.departs_at), esc(k.from_station || ''))}${fld('Véhicule', esc(k.vehicle || vt), esc(k.plate || ''))}${fld('Siège', String(k.seat))}${fld('Passager', esc(k.passenger))}${fld('Prix', fmt(k.price, k.currency))}</div>
    <div class="etk-cut"></div>
    <div class="etk-qr"><p>Montrez ce code au contrôleur à l'embarquement</p><div class="etk-qrbox">${qrSvg(k.code)}</div><b>N° ${esc(k.code)}</b></div>
    ${band('FATIBILLET · BILLET DE ' + vt.toUpperCase() + ' · ' + String(k.passenger || '').toUpperCase())}
  </article>
  <div class="etk-meta"><span class="etk-st ${st[1]}"><i></i>${esc(st[0])}</span>${ok && trLeft(k.departs_at) ? `<span class="etk-st wait">${ic('clock')} ${trLeft(k.departs_at)}</span>` : ''}</div>
  ${ok ? `<div class="etk-acts noprint"><button class="tka" data-a="trPass" data-id="${x.id}" data-code="${esc(k.code)}">${ic('download')} Carte d'embarquement</button>${k.from_station || k.from ? `<a class="tka" href="${mapsUrl(k.from_station, k.from, 'Guinée')}" target="_blank" rel="noopener noreferrer">${ic('pin')} Gare de départ</a>` : ''}</div>` : ''}</div>`;
}
function trPassHTML(k) {
  return `<section class="bp"><div class="bp-c">${logoImg()}<b class="bp-t">CARTE D'EMBARQUEMENT</b><b>${esc(String(k.carrier).toUpperCase())}</b></div><hr>
    <div class="bp-route"><div><small>DÉPART</small><b>${esc(k.from)}</b><span>${hFmt(k.departs_at)}</span></div><span class="bp-arr">→</span><div class="r"><small>ARRIVÉE</small><b>${esc(k.to)}</b><span>${k.arrives_at ? hFmt(k.arrives_at) : '—'}</span></div></div>
    ${k.from_station || k.to_station ? `<p class="bp-s">${esc(k.from_station || k.from)} → ${esc(k.to_station || k.to)}</p>` : ''}<hr>
    <div class="bp-g"><div><small>DATE</small><b>${esc(dFmt(k.departs_at))}</b></div><div><small>DÉPART</small><b>${hFmt(k.departs_at)}</b></div><div><small>VÉHICULE</small><b>${esc(k.vehicle || VT[k.vehicle_type] || '')}</b></div><div><small>IMMATRICULATION</small><b>${esc(k.plate || '—')}</b></div></div><hr>
    <div class="bp-p"><div class="bp-seat"><small>SIÈGE</small><b>${k.seat}</b></div><div><small>PASSAGER</small><b>${esc(k.passenger)}</b><span>Tarif <b>${fmt(k.price, k.currency)}</b></span></div></div><hr>
    <div class="bp-qr">${qrSvg(k.code)}</div><b class="bp-code">N° ${esc(k.code)}</b>
    <p class="bp-n">Présentez-vous à la gare avant l'heure de départ. Billet valable pour ce trajet et cette date uniquement.</p>
    <div class="bp-cut">✂</div><b class="bp-t">COUPON BAGAGE · À ATTACHER AU SAC</b><b class="bp-dest">${esc(k.to)}</b><b class="bp-code">N° ${esc(k.code)}-B1</b><p class="bp-s">${esc(k.passenger)} · Siège ${k.seat} · ${esc(dFmt(k.departs_at))}</p></section>`;
}
Object.assign(A, {
  async trPass(el) {
    let K; try { K = await rpc2('get_trip_tickets', { p_purchase: el.dataset.id }); } catch (e) { return toast(e.message); }
    const L = K.filter(k => !el.dataset.code || k.code === el.dataset.code);
    modal(`<style>@page{size:80mm auto;margin:4mm}</style><div class="noprint row between eb-bar"><b>Carte d'embarquement</b><div class="row"><button class="btn s" data-a="print">Imprimer</button><button class="btn s ghost" data-a="close">Fermer</button></div></div><div class="bp-pages">${L.map(trPassHTML).join('')}</div><p class="xs mut noprint" style="margin:10px 0 0">Format ticket 80 mm (imprimante de caisse) ou A4. Pour un PDF : « Enregistrer au format PDF ».</p>`);
  },
});
// Page d'une réservation de transport : même logique qu'avant (paiement, suivi), avec le nouveau billet.
const _pay19 = VIEWS.paiement;
VIEWS.paiement = async p => {
  let x; try { x = await rpc2('get_purchase', { p_id: p[1] }); } catch (e) { return _pay19(p); }
  if (!x || x.kind !== 'transport') return _pay19(p);
  if (x.pay_started && x.status === 'en_attente') { try { await fn('lengopay-pay', { action: 'check', purchase_id: p[1] }); x = await rpc2('get_purchase', { p_id: p[1] }); } catch (e) { /* on réessaiera */ } }
  vOrder.poll = x.pay_started && x.status === 'en_attente' ? p[1] : null;
  if (typeof trRemember === 'function') trRemember(p[1]);
  const K = await rpc2('get_trip_tickets', { p_purchase: p[1] });
  let body;
  if (x.status === 'confirme') body = `<div class="note">${ic('check')} Réservation confirmée. Présentez le QR code au contrôleur à l'embarquement.</div><div class="etk-list">${K.map(k => trCard(k, x)).join('')}</div>${K.length > 1 ? `<button class="btn ghost" data-a="trPass" data-id="${x.id}">${ic('download')} Toutes les cartes d'embarquement (${K.length})</button>` : ''}`;
  else if (x.status === 'a_rembourser') body = '<div class="card pad"><h2>Remboursement en cours</h2><p>Votre paiement est arrivé après l\'expiration de la réservation et le siège avait été repris. FATIGLOBAL vous rembourse.</p></div>';
  else if (K.length && K.every(k => k.status === 'annule')) body = '<div class="card pad"><h2>Réservation expirée</h2><p class="mut">Les sièges ont été remis en vente.</p><a class="btn" href="#/transport">Nouvelle recherche</a></div>';
  else body = `<div class="card pad stack"><h2>${x.pay_started ? ic('clock') + ' Paiement en attente' : 'Paiement'}</h2><p style="margin:0">${x.pay_started ? 'Si vous avez payé, la confirmation arrive dans un instant : cette page se met à jour automatiquement.' : 'Payez en ligne par Orange Money, MTN MoMo ou carte. Les sièges sont bloqués 30 minutes.'}</p><button class="btn xl" data-a="payPurchase" data-id="${x.id}">${ic('phone')} Payer ${money(x.amount, x.currency)}</button></div><div class="etk-list">${K.map(k => trCard(k, x)).join('')}</div>`;
  return head('Billet de transport', esc(x.label || '')) + `<div class="wrap sec"><div class="stack" style="max-width:720px">${body}</div></div>`;
};

Object.assign(EN, { 'Billet PDF': 'PDF ticket', 'Itinéraire': 'Directions', 'Présentez ce code à l\'entrée': 'Show this code at the entrance', 'Carte d\'embarquement': 'Boarding pass' });

// boot() est désormais appelé par modules20.js.
