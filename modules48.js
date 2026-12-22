'use strict';
/* FatiBillets — lot 61 : billets visibles seulement par leur propriétaire connecté, et liens avec aperçu.
   1. Achat avec un compte : il faut être connecté à ce compte pour voir les billets et leurs QR codes.
   2. Achat sans compte : jamais de billet à l'écran, ils partent par e-mail. « Renvoyer mes billets » les renvoie à la même adresse.
   3. Liens partagés « fatibillet.com/vote/… » : WhatsApp affiche le nom et la photo (fonction api/apercu.js).
   La vraie protection est dans la base (schema_v43.sql) ; ici, l'affichage. Chargé après modules46.js et modules47.js. */

/* =====================================================================
   1. QUI VOIT LES BILLETS
   ===================================================================== */
// 'ok' | 'guest' (sans compte) | 'guichet' | 'locked'. Base v43 absente : rien n'est montré à un visiteur non connecté.
const acc48 = o => (o && o.access) || (ME ? 'ok' : 'guest');
const MAILRE48 = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const logBtn48 = (t = 'Se connecter') => `<button class="btn" data-a="login48">${t}</button>`;
let POLL48 = { k: '', n: 0 };
// Tant que l'e-mail n'est pas parti, la page se met à jour toute seule (8 fois au plus).
function poll48(id, mail) {
  if (POLL48.k !== id) POLL48 = { k: id, n: 0 };
  if ((mail === 'en_attente' || mail === 'envoi') && POLL48.n++ < 8) vOrder.poll = id;
}
// Encadré affiché à la place des billets. email : seulement pour un achat sans compte.
function gate48(a, { email, mail, n, free, what = 'vos billets' } = {}) {
  if (a === 'locked') return `<div class="card pad stack g48"><h2>${ic('shield')} Billets protégés</h2><p style="margin:0">${ME ? 'Ces billets ont été achetés avec un autre compte. Connectez-vous avec le compte utilisé pour l\'achat.' : `L'achat est confirmé. Connectez-vous avec le compte utilisé pour l'achat pour voir ${what} et leurs QR codes.`}</p>${ME ? '' : `<div>${logBtn48()}</div>`}</div>`;
  if (a === 'guichet') return `<div class="card pad stack g48"><h2>${ic('check')} Billet vendu au guichet</h2><p style="margin:0">Votre billet vous a été remis par le vendeur. Si vous l'avez perdu, retournez au point de vente.</p></div>`;
  const to = email ? `<b class="g48-m">${esc(email)}</b>` : 'l\'adresse e-mail donnée à l\'achat', none = mail === null || mail === 'annule', ko = mail === 'echec', many = !n || n > 1;
  const msg = ko ? `L'envoi à ${to} n'a pas réussi. Cliquez sur « Renvoyer mes billets » ; si rien n'arrive, contactez l'assistance.`
    : none ? `Cliquez sur « Renvoyer mes billets » pour les recevoir à ${to}.`
    : mail === 'envoye' ? `${many ? 'Vos billets ont été envoyés' : 'Votre billet a été envoyé'} à ${to}.`
    : `${many ? 'Vos billets sont envoyés' : 'Votre billet est envoyé'} à ${to}. L'e-mail arrive en général en quelques minutes.`;
  return `<div class="card pad stack g48"><h2>${ic('check')} ${free ? 'Réservation confirmée' : 'Paiement confirmé'}</h2><p style="margin:0">${msg}</p>
    <p class="sm mut" style="margin:0">Le QR code est dans le PDF joint à l'e-mail. Regardez aussi dans « Spam » et « Promotions ».</p>
    <div class="row">${email ? `<button class="btn ghost" data-a="resend48" data-email="${esc(email)}">Renvoyer mes billets</button>` : '<a class="btn ghost" href="#/billets">Renvoyer mes billets</a>'}<a class="btn ghost" href="#/aide">Assistance</a></div>
    <p class="xs mut" style="margin:0">Achat fait sans compte : pour votre sécurité, les billets ne s'affichent pas sur le site.</p></div>`;
}

const _orderBody48 = orderBody;
orderBody = function (o) {
  const a = acc48(o); if (a === 'ok') return _orderBody48(o);
  const h = _orderBody48({ ...o, tickets: [] });
  if (o.status === 'confirme') { poll48(o.id, o.mail); return h.replace(/<div class="note">[\s\S]*?<\/div>/, () => gate48(a, { email: a === 'guest' && o.buyer_email, mail: o.mail, n: o.tickets_count, free: !+o.total })); }
  if (a !== 'guest') return h;
  const to = o.buyer_email ? 'à <b class="g48-m">' + esc(o.buyer_email) + '</b>' : 'par e-mail';
  return h.replace('Vos billets sont émis automatiquement dès que le paiement est confirmé.', () => `Dès que le paiement est confirmé, vos billets sont envoyés ${to}.`)
    .replace('S\'il a abouti, vos billets vont apparaître ici.', () => `S'il a abouti, vos billets vont être envoyés ${to}.`)
    .replace('L\'organisateur vérifie le paiement puis vos billets apparaissent sur cette page.', () => `L'organisateur vérifie le paiement, puis vos billets sont envoyés ${to}.`)
    .replace('Gardez le lien de cette page : vos billets s\'y afficheront dès la confirmation.', () => `Vos billets seront envoyés ${to} dès la confirmation.`);
};

const _cartPage48 = cartPage;
cartPage = async function (id) {
  const h = await _cartPage48(id); if (!h.includes('Panier payé.')) return h;
  const c = await rpc2('get_cart', { p_id: id }), hid = c.orders.filter(o => o.status === 'confirme' && acc48(o) !== 'ok'); if (!hid.length) return h;
  const open = c.orders.filter(o => o.status === 'confirme' && acc48(o) === 'ok'), a = acc48(hid[0]), wait = hid.find(o => ['en_attente', 'envoi'].includes(o.mail)) || hid[0];
  poll48(id, wait.mail);
  const side = (/<aside class="sticky">[\s\S]*?<\/aside>/.exec(h) || [''])[0];
  return head('Mon panier', 'Référence ' + esc(c.id.slice(0, 8).toUpperCase())) + `<div class="wrap sec"><div class="cols"><div class="stack">${gate48(a, { email: a === 'guest' && hid[0].buyer_email, mail: wait.mail })}${open.map(o => o.tickets.map(k => ticketCard(k, o)).join('')).join('')}${c.orders.some(o => o.status === 'a_rembourser') ? '<div class="note">Une partie du paiement est arrivée après l\'expiration de la réservation et n\'a pas pu être honorée : elle vous sera remboursée.</div>' : ''}</div>${side}</div></div>`;
};

// Transport : carte sans QR code pour qui n'y a pas droit, puis page « envoyés par e-mail » une fois payé.
const _trCard48 = trCard;
trCard = function (k, x) {
  const h = _trCard48(k, x); if (acc48(k) === 'ok') return h;
  return h.replace(/<div class="etk-qr">[\s\S]*?<div class="etk-qrbox">[\s\S]*?<\/div><b>[\s\S]*?<\/b><\/div>/, '').replace(/<div class="etk-acts noprint">[\s\S]*?<\/div>(?=<\/div>$)/, '');
};
const _pay48 = VIEWS.paiement;
VIEWS.paiement = async p => {
  const h = await _pay48(p); if (!h.includes('Billet de transport') || !h.includes('Réservation confirmée')) return h;
  let K = []; try { K = await rpc2('get_trip_tickets', { p_purchase: p[1] }); } catch (e) { K = []; }
  const k = K[0], a = acc48(k); if (a === 'ok') return h;
  if (k) poll48(p[1], k.mail);
  const legs = [...new Map(K.map(x => [x.from + x.to + x.departs_at, x])).values()];
  return head('Billet de transport', '') + `<div class="wrap sec"><div class="stack" style="max-width:720px">${gate48(a, { email: a === 'guest' && k && k.mail_to, mail: k && k.mail, n: K.length })}${legs.map(x => `<div class="card pad"><b>${esc(x.from)} → ${esc(x.to)}</b><p class="sm mut" style="margin:4px 0 0">${ic('cal')} ${dFmt(x.departs_at)} · ${hFmt(x.departs_at)} · ${esc(x.carrier)}<br>${K.filter(y => y.departs_at === x.departs_at && y.from === x.from).length} place(s)</p></div>`).join('')}</div></div>`;
};
const _trPass48 = A.trPass;
A.trPass = async el => {
  try { const K = await rpc2('get_trip_tickets', { p_purchase: el.dataset.id }); if (acc48(K[0]) !== 'ok') return toast('Connectez-vous pour voir vos billets.'); } catch (e) { return toast(e.message); }
  return _trPass48(el);
};
const _tkPdf48 = tkPdf;
tkPdf = async function (id, code) {
  try { const o = await rpc('get_order', { p_id: id }); if (o && acc48(o) !== 'ok') return toast('Connectez-vous pour voir vos billets.'); } catch (e) { return toast(e.message); }
  return _tkPdf48(id, code);
};

/* =====================================================================
   2. « MES BILLETS »
   ===================================================================== */
// Réservations sans compte faites sur cet appareil et pas encore payées. Le reste n'est plus gardé dans le navigateur.
async function pending48() {
  const O = [], T = [], keep = { o: [], t: [] };
  await Promise.all([...guestOrders().slice(0, 15).map(async id => {
    let o; try { o = await rpc('get_order', { p_id: id }); } catch (e) { keep.o.push(id); return; }
    if (!o) return; if (ME && !o.access) { keep.o.push(id); return; }
    if (acc48(o) === 'guest' && ['en_attente', 'a_verifier'].includes(o.status)) { O.push(o); keep.o.push(id); }
  }), ...trIds().slice(0, 15).map(async id => {
    let x, K; try { [x, K] = await Promise.all([rpc2('get_purchase', { p_id: id }), rpc2('get_trip_tickets', { p_purchase: id })]); } catch (e) { keep.t.push(id); return; }
    if (!x || x.kind !== 'transport') return; if (ME && !(K[0] && K[0].access)) { keep.t.push(id); return; }
    if (acc48(K[0]) === 'guest' && x.status === 'en_attente' && K.some(k => k.status === 'en_attente')) { T.push(x); keep.t.push(id); }
  })]);
  try { localStorage.setItem(GUEST_KEY, JSON.stringify(guestOrders().filter(i => keep.o.includes(i)))); localStorage.setItem(TR_KEY, JSON.stringify(trIds().filter(i => keep.t.includes(i)))); } catch (e) { /* stockage indisponible */ }
  return { O, T };
}
const _billets48 = VIEWS.billets;
VIEWS.billets = async p => {
  if (ME) { try { await pending48(); } catch (e) { /* liste habituelle */ } return _billets48(p); }
  const { O, T } = await pending48().catch(() => ({ O: [], T: [] })), sent = UI.sent48; UI.sent48 = null;
  const row = (u, t, s) => `<a class="card pad" href="${u}" style="display:block;color:inherit"><div class="row between"><b>${t}</b>${badge(['À payer', 'orange'])}</div><div class="sm mut">${s} · ouvrir la réservation →</div></a>`;
  return head('Mes billets', 'Connectez-vous pour voir vos billets et leurs QR codes.') + `<div class="wrap sec"><div class="stack" style="max-width:720px">
    ${sent ? `<div class="note">${ic('check')} Réservation confirmée. Vos billets sont envoyés à <b class="g48-m">${esc(sent)}</b>.</div>` : ''}
    <div class="card pad stack g48"><h2>${ic('user')} J'ai acheté avec un compte</h2><p style="margin:0">Vos billets sont dans votre compte. Connectez-vous pour les afficher.</p><div class="row">${logBtn48()}<a class="btn ghost" href="#/connexion/participant">Créer un compte</a></div></div>
    <form class="card pad stack g48" data-f="resend48"><h2>${ic('ticket')} J'ai acheté sans compte</h2><p style="margin:0">Vos billets ont été envoyés à l'adresse e-mail donnée à l'achat. Vous ne les trouvez pas ? Écrivez cette adresse : nous les renvoyons.</p>
      <label class="f">Votre e-mail<input name="email" type="email" required maxlength="200" autocomplete="email" placeholder="nom@gmail.com"></label><button class="btn">Renvoyer mes billets</button><p class="xs mut" style="margin:0">Les billets partent uniquement vers cette adresse. Rien n'est affiché sur le site.</p></form>
    ${O.length + T.length ? `<h2 style="margin:10px 0 0">Réservations à terminer sur cet appareil</h2>${O.map(o => row('#/commande/' + o.id, esc(o.event.name), dFmt(o.starts_at) + ' · ' + fmt(o.total, o.currency))).join('')}${T.map(x => row('#/paiement/' + x.id, esc(x.label || 'Transport'), money(x.amount, x.currency))).join('')}` : ''}</div></div>`;
};
async function resend48(email) {
  const m = String(email || '').trim(); if (!MAILRE48.test(m)) throw new Error('Indiquez une adresse e-mail valide.');
  try { await rpc2('resend_my_tickets', { p_email: m }); } catch (e) { throw /resend_my_tickets|schema cache/i.test(e.message || '') ? new Error('Le renvoi n\'est pas encore disponible. Contactez l\'assistance.') : e; }
  modal(`<h2>${ic('check')} Demande reçue</h2><p>Si des billets à venir ont été achetés avec <b class="g48-m">${esc(m)}</b>, ils arrivent dans quelques minutes à cette adresse.</p><p class="sm mut">Regardez aussi dans « Spam » et « Promotions ». Toujours rien ? Vérifiez l'adresse ou contactez l'assistance.</p><button class="btn" data-a="close">Compris</button>`);
}
F.resend48 = async f => resend48(f.get('email'));
A.resend48 = async el => { if (el.disabled) return; el.disabled = true; try { await resend48(el.dataset.email); } catch (e) { toast(e.message); } setTimeout(() => { el.disabled = false; }, 4000); };

// Après la connexion, retour à la page du billet demandée.
A.login48 = () => { UI.back48 = { h: location.hash, at: Date.now() }; UI.authTab = 'in'; location.hash = '#/connexion'; };
for (const k of ['signin', 'signup']) {
  const old = F[k];
  F[k] = async (f, form) => { await old(f, form); const b = UI.back48; UI.back48 = null; if (ME && b && Date.now() - b.at < 18e5 && b.h && location.hash !== b.h) location.hash = b.h; };
}
// Achats faits avec un compte : plus aucun numéro de commande gardé dans le navigateur (ils sont dans le compte).
const _remember48 = rememberOrder;
rememberOrder = function (id) { if (!ME) _remember48(id); };
const _cartCheckout48 = F.cartCheckout;
F.cartCheckout = async (f, form) => { if (!ME) UI.sent48 = (f.get('email') || '').trim(); try { await _cartCheckout48(f, form); } catch (e) { UI.sent48 = null; throw e; } if (location.hash !== '#/billets') UI.sent48 = null; };

/* ---------- formulaires d'achat sans compte : l'e-mail est indispensable ---------- */
const NOTE48 = `${ic('ticket')} <span>Sans compte, vos billets sont envoyés <b>uniquement à cette adresse</b>. Vérifiez-la bien.</span>`;
const TYPO48 = { 'gmial.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gmil.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmaill.com': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.fr': 'gmail.com', 'gmail.comm': 'gmail.com', 'yaho.fr': 'yahoo.fr', 'yahoo.con': 'yahoo.com', 'yaho.com': 'yahoo.com', 'hotmial.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com' };
const _mail48 = mail27Inject;
mail27Inject = function () {
  if (ME) { document.querySelectorAll('.g48-n').forEach(n => n.remove()); return _mail48(); }
  document.querySelectorAll(MAIL27_FORMS + ',[data-f="trBook"]').forEach(form => {
    if (form.querySelector('.g48-n')) return; form.querySelectorAll('.mail27').forEach(n => n.remove());
    const lab = form.querySelector('[name="email"]') && form.querySelector('[name="email"]').closest('label');
    if (lab) lab.insertAdjacentHTML('afterend', `<div class="note sm mail27 g48-n">${NOTE48}</div>`);
  });
};
document.addEventListener('change', e => {
  const i = e.target, form = !ME && i.name === 'email' && i.closest && i.closest(MAIL27_FORMS + ',[data-f="trBook"]'), n = form && form.querySelector('.g48-n'); if (!n) return;
  const [u, d] = i.value.trim().split('@'), ok = d && Object.prototype.hasOwnProperty.call(TYPO48, d.toLowerCase()) && TYPO48[d.toLowerCase()];
  n.innerHTML = ok ? `<span>Vouliez-vous écrire <b class="g48-m">${esc(u + '@' + ok)}</b> ? <button type="button" class="link" data-a="fix48" data-v="${esc(u + '@' + ok)}">Corriger</button></span>` : NOTE48;
});
A.fix48 = el => { const n = el.closest('.g48-n'), i = n.closest('form').querySelector('[name="email"]'); i.value = el.dataset.v; n.innerHTML = NOTE48; };
document.addEventListener('submit', e => { // avant l'envoi : adresse complète exigée (nom@domaine.com)
  const i = !ME && e.target.matches && e.target.matches(MAIL27_FORMS + ',[data-f="trBook"]') && e.target.querySelector('[name="email"]');
  if (i && !MAILRE48.test(i.value.trim())) { e.preventDefault(); e.stopImmediatePropagation(); toast('Écrivez une adresse e-mail complète : vos billets y seront envoyés.'); i.focus(); }
}, true);

/* =====================================================================
   3. LIENS PARTAGÉS AVEC APERÇU
   ===================================================================== */
// Actif seulement si la fonction d'aperçu répond : sinon les liens restent exactement comme avant.
const PUB48 = { on: false, base: ['fatibillet.com', 'www.fatibillet.com', 'fatibillets.vercel.app'].includes(location.hostname) ? 'https://fatibillet.com' : location.origin };
const PUB48_H = PUB48.base.replace(/^https?:\/\//, ''), LIST48 = ['votes', 'cagnottes', 'inscriptions', 'transport', 'lieux'];
const PUB48_RAW = new RegExp('(https?:\\/\\/)?' + lk46Esc(LK46_BASE) + '#/(' + LK46_KINDS + ')/([a-z0-9-]+)(?:/([a-z0-9-]+))?(?![\\w-])', 'gi');
const PUB48_ENC = new RegExp('(https?%3A%2F%2F)?' + lk46Esc(encodeURIComponent(LK46_BASE)) + '%23%2F(' + LK46_KINDS + ')%2F([a-z0-9-]+)(?:%2F([a-z0-9-]+))?(?![\\w-])', 'gi');
function pub48(txt) {
  if (!PUB48.on) return txt;
  // Un concours entier est partagé par « candidat/concours » sans candidat : même page que « vote/concours ».
  const mk = (s, k, a, b) => (s ? PUB48.base : PUB48_H) + '/' + (k.toLowerCase() === 'candidat' && !b ? 'vote' : k.toLowerCase()) + '/' + a + (b ? '/' + b : '');
  return String(txt).replace(PUB48_RAW, (_, s, k, a, b) => mk(s, k, a, b)).replace(PUB48_ENC, (_, s, k, a, b) => encodeURIComponent(mk(s, k, a, b)));
}
const _nice48 = lk46Nice;
lk46Nice = function (txt) { return pub48(_nice48(txt)); };

// Barre d'adresse : « fatibillet.com/?p=vote/miss-guinee#/vote/… ». Copiée telle quelle, elle a aussi le bon aperçu.
async function addr48() {
  if (!PUB48.on) return;
  const h = location.hash, m = new RegExp('^#/(' + LK46_KINDS + ')/(' + LK46_U + ')(?:/(' + LK46_U + '))?(?:$|[/?])', 'i').exec(h); let q = '';
  if (m) {
    const k = m[1].toLowerCase(), a = LK46_T[k] + ':' + m[2].toLowerCase(), b = k === 'candidat' && m[3] ? 'candidat:' + m[3].toLowerCase() : '';
    await lk46Load(new Set([a, ...(b ? [b] : [])]));
    q = k + '/' + (LK46.get(a) || m[2]) + (b ? '/' + (LK46.get(b) || m[3]) : '');
  } else { const l = /^#\/([a-z]+)\/?$/.exec(h); if (l && LIST48.includes(l[1])) q = l[1]; }
  if (location.hash !== h) return;
  const rest = location.search.replace(/^\?/, '').split('&').filter(x => x && !/^p=/.test(x)), s = [...(q ? ['p=' + q] : []), ...rest].join('&'), now = location.search.replace(/^\?/, '');
  if (s !== now) history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + h);
}
const _render48 = render;
render = async function () { const r = await _render48.apply(this, arguments); addr48().catch(() => { /* adresse inchangée */ }); return r; };
(async () => {
  try {
    let ok = sessionStorage.getItem('fb-apercu') === '1';
    if (!ok) { const r = await fetch('/api/apercu?p=ok', { cache: 'no-store' }); ok = r.ok && (await r.text()) === 'apercu-ok'; if (ok) sessionStorage.setItem('fb-apercu', '1'); }
    if (ok) { PUB48.on = true; lk46Scan(); addr48().catch(() => {}); }
  } catch (e) { /* liens comme avant */ }
})();

Object.assign(EN, { 'Billets protégés': 'Protected tickets', 'Paiement confirmé': 'Payment confirmed', 'Renvoyer mes billets': 'Resend my tickets', 'J\'ai acheté avec un compte': 'I bought with an account', 'J\'ai acheté sans compte': 'I bought without an account', 'Votre e-mail': 'Your email', 'Billet vendu au guichet': 'Ticket sold at the counter' });

// boot() est désormais appelé par modules49.js.
