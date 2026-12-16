'use strict';
/* FatiBillets — lot 55 : événements plus simples pour l'organisateur.
   1. Statut public juste : « Ventes dès le … » tant qu'aucun billet n'est encore en vente (au lieu de « Billetterie ouverte »).
   2. Page « Modifier » : historique des modifications retiré de l'écran (les données restent en base),
      champs repris à l'identique (public concerné en cases à cocher), même ordre que la création.
   3. Brouillon : boutons « Publier » et « Aperçu » (liste + page Modifier) ; « Voir en ligne » une fois publié.
   4. Après « Enregistrer l'événement » ou « Enregistrer les modifications » : retour à « Mes événements ».
   Aucune base à installer. Chargé après modules43.js. */

/* ---------- 1. STATUT « VENTES DÈS LE … » ---------- */
const _evStatus44 = evStatus;
evStatus = function (ev) {
  const st = _evStatus44(ev);
  try {
    if (!st || st[0] !== 'Billetterie ouverte') return st;
    const now = Date.now(), T = ev.dates.filter(d => d.end > now).flatMap(d => d.tiers || []);
    if (!T.length || T.some(t => t.onsale !== false && +t.avail > 0)) return st;
    const next = T.map(t => t.sales_start ? ts(t.sales_start) : 0).filter(s => s > now).sort((a, b) => a - b)[0];
    if (next) return ['Ventes dès le ' + dFmt(next), 'blue'];
    return ['Ventes en ligne terminées', 'gray'];
  } catch (e) { return st; }
};

/* ---------- 2. PAGE « MODIFIER » ---------- */
const AUD44 = typeof AUD !== 'undefined' && Array.isArray(AUD) ? AUD : ['Tout public', 'Enfants', 'Adolescents', 'Jeunes', 'Adultes', 'Famille', 'Groupe', 'Professionnels'];
const AUD44_OLD = { 'Enfant': 'Enfants', 'Adolescent': 'Adolescents', 'Jeune': 'Jeunes', 'Adulte': 'Adultes' };
const ed44Head = (n, title, sub) => `<div class="ev-sec-h"><span class="ev-n">${n}</span><div><h2 style="margin:0">${title}</h2>${sub ? `<p class="xs mut" style="margin:2px 0 0">${sub}</p>` : ''}</div></div>`;
const ed44Node = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

function ed44Layout(h) {
  const t = document.createElement('template'); t.innerHTML = h;
  const R = t.content, main = R.querySelector('form[data-f="editEvent"]');
  if (!main) return h;
  const id = main.dataset.id, ev = window.__evEdit && window.__evEdit.id === id ? window.__evEdit : null;
  const byH2 = txt => { const x = [...R.querySelectorAll('h2')].find(e => e.textContent.trim() === txt); return x ? x.closest('.card') : null; };

  // Historique : retiré de l'écran seulement.
  const hist = byH2('Historique des modifications'); if (hist) hist.remove();
  main.querySelectorAll('p.xs.mut').forEach(p => { if (/historique/i.test(p.textContent)) p.textContent = 'Les dates, les billets et les infos pratiques se règlent plus bas, chacun avec son bouton « Enregistrer ».'; });

  const datesC = byH2('Dates de l\'événement'), billetsC = byH2('Billets'), promoC = byH2('Prix promotionnels'), seatC = byH2('Plan de salle');
  const flagsC = R.querySelector('form[data-f="evFlags"]'), pracC = R.querySelector('form[data-f="evPractical"]') || [...R.querySelectorAll('.note')].find(n => /Infos pratiques/.test(n.textContent));
  const used = [main, datesC, billetsC, promoC, seatC, flagsC, pracC].filter(Boolean);
  // Blocs ajoutés par d'autres modules : gardés à la fin, rien ne se perd.
  const others = [...R.querySelectorAll('.card, .note')].filter(x => !used.includes(x) && !used.some(u => u.contains(x)) && !(x.parentElement && x.parentElement.closest('.card, .note')));

  // Formulaire principal : l'essentiel, présentation, accès et artistes.
  const lab = n => { const x = main.querySelector(`[name="${n}"]`); return x ? x.closest('label') : null; };
  const headRow = main.querySelector(':scope > .row.between'); if (headRow) headRow.remove();
  const L = { name: lab('name'), category: lab('category'), city: lab('city'), venue: lab('venue'), slogan: lab('slogan'), audience: lab('audience'), description: lab('description'), keywords: lab('keywords'), access: lab('access'), image: lab('image') };
  if (!L.name || !L.description || !L.city || !L.venue) return ed44Strip(h);
  const note = [...main.querySelectorAll(':scope > p.xs.mut')][0], submit = main.querySelector(':scope > div > button:not([type="button"])');
  const submitBox = submit ? submit.parentElement : null;
  const artH = [...main.querySelectorAll(':scope > h3')].find(x => /Artistes/.test(x.textContent)), artL = main.querySelector('#artists'), artAdd = main.querySelector('[data-a="addArtist"]');

  // Public concerné : cases à cocher comme à la création (valeur actuelle reprise).
  let audBox = null;
  if (L.audience) {
    const cur = String((ev && ev.audience) || L.audience.querySelector('select').value || '').split(/\s*,\s*/).filter(Boolean).map(a => AUD44_OLD[a] || a);
    const list = [...AUD44, ...cur.filter(a => !AUD44.includes(a))];
    audBox = ed44Node(`<div><div class="sm" style="font-weight:650;margin-bottom:6px">Public concerné <span class="xs mut">(un ou plusieurs)</span></div><div class="aud">${list.map(a => `<label class="chip-ck"><input type="checkbox" name="aud" value="${esc(a)}" ${cur.includes(a) ? 'checked' : ''}><span>${esc(a)}</span></label>`).join('')}</div><input type="hidden" name="audience" value="${esc((ev && ev.audience) || '')}"></div>`);
    L.audience.remove();
  }
  const g2 = (...n) => { const d = document.createElement('div'); d.className = 'g2'; n.filter(Boolean).forEach(x => d.appendChild(x)); return d; };
  const sub = txt => ed44Node(`<h3 style="margin:8px 0 0">${txt}</h3>`);
  const geo = ed44Node(`<div class="geo-bar"><button type="button" class="btn s ghost geo-btn" data-a="geo">${ic('pin')} Utiliser ma position actuelle</button><span class="xs mut geo-msg">Remplit automatiquement l'adresse et la ville, et enregistre la position exacte pour la carte.</span><input type="hidden" name="lat"><input type="hidden" name="lng"></div>`);
  const blocks = [ed44Node(ed44Head(1, 'L\'essentiel', 'Nom, catégorie, lieu, ville et description.')), g2(L.name, L.category), g2(L.venue, L.city), geo, L.description,
    sub('Présentation'), L.slogan, audBox, g2(L.keywords, L.image), sub('Accès et artistes'), L.access, artH, artL, artAdd ? artAdd.parentElement : null].filter(Boolean);
  blocks.forEach(b => main.appendChild(b));
  // Restes inconnus (s'il y en a) puis la note et le bouton, tout en bas.
  [...main.children].forEach(c => { if (c.classList.contains('g2') && !c.children.length) c.remove(); });
  [...main.children].filter(c => !blocks.includes(c) && c !== note && c !== submitBox).forEach(c => main.appendChild(c));
  if (note) main.appendChild(note);
  if (submitBox) { main.appendChild(submitBox); submit.textContent = 'Enregistrer les modifications'; }
  main.style.maxWidth = '';

  // Numéros des parties suivantes, comme à la création.
  let n = 2;
  const number = (card, title, subTxt) => { if (!card) return; const h2 = [...card.querySelectorAll('h2')][0]; const head = ed44Node(ed44Head(n++, title, subTxt)); if (h2 && h2.parentElement === card) h2.replaceWith(head);
    else if (h2 && h2.parentElement.parentElement === card && h2.parentElement.tagName === 'DIV') h2.parentElement.replaceWith(head);
    else card.insertBefore(head, card.firstChild); card.style.maxWidth = ''; };
  number(datesC, 'Dates', '');
  number(billetsC, 'Billets', 'Places, limite par commande, début et fin de la vente.');
  number(pracC && pracC.matches('form') ? pracC : null, 'Infos pratiques', 'Affichées sur la page de l\'événement et imprimées sur les billets.');
  number(flagsC, 'Publication et réglages', 'Statut, avis des participants et lieu enregistré.');
  [promoC, seatC].forEach(c => { if (c) c.style.maxWidth = ''; });

  const pub = ev ? ev.published !== false : true, canc = ev && ev.cancelled;
  const top = `<div class="card pad row between" style="gap:10px;align-items:center"><div><div class="xs mut"><a href="#/org/evenements">← Mes événements</a></div><h1 style="margin:2px 0 0;font-size:1.45rem">Modifier « ${esc((ev && ev.name) || (L.name.querySelector('input') || {}).value || '')} »</h1></div>
    <div class="row" style="gap:6px;align-items:center">${badge(canc ? ['Annulé', 'gray'] : pub ? ['En ligne', 'green'] : ['Brouillon', 'gray'])}${!pub && !canc ? `<button type="button" class="btn s" data-a="evPub44" data-id="${esc(id)}">Publier</button><a class="btn s ghost" href="#/e/${esc(id)}">Aperçu</a>` : `<a class="btn s ghost" href="#/e/${esc(id)}">Voir en ligne</a>`}</div></div>
    ${!pub && !canc ? '<div class="note">Cet événement est un <b>brouillon</b> : il est invisible du public. Cliquez sur <b>Publier</b> quand il est prêt.</div>' : ''}`;
  const wrap = document.createElement('div'); wrap.className = 'wrap sec stack ed44'; wrap.style.cssText = 'padding-top:22px;max-width:948px';
  wrap.innerHTML = top;
  [main, datesC, billetsC, promoC, seatC, pracC, flagsC, ...others].filter(Boolean).forEach(x => wrap.appendChild(x));
  return wrap.outerHTML;
}
// Secours : on retire seulement l'historique, sans rien réorganiser.
function ed44Strip(h) {
  try {
    const t = document.createElement('template'); t.innerHTML = h;
    const x = [...t.content.querySelectorAll('h2')].find(e => e.textContent.trim() === 'Historique des modifications');
    if (x && x.closest('.card')) x.closest('.card').remove();
    return t.innerHTML;
  } catch (e) { return h; }
}
const _modifier44 = ORG_R.modifier;
ORG_R.modifier = async (...args) => {
  const h = await _modifier44(...args);
  try { return ed44Layout(h); } catch (e) { return ed44Strip(h); }
};

// Enregistrement du formulaire principal : public concerné repris des cases, puis retour à la liste.
const _editEvent44 = F.editEvent;
F.editEvent = async (f, form) => {
  if (form.querySelector('[name="aud"]')) f.set('audience', f.getAll('aud').join(', ') || 'Tout public');
  await _editEvent44(f, form);
  if (!ed44DlgOpen()) location.hash = '#/org/evenements';
};
function ed44DlgOpen() { const d = document.getElementById('dlg'); return !!(d && d.open); }

/* ---------- 3. PUBLIER UN BROUILLON ---------- */
A.evPub44 = async el => {
  if (el.disabled) return; el.disabled = true;
  try {
    await rpc2('set_event_flags', { p_event: el.dataset.id, p: { published: true } });
    DATA = null; toast('Événement publié : il est maintenant visible en ligne.'); await render();
  } catch (e) { el.disabled = false; toast(e.message || 'Une erreur est survenue.'); }
};
const _orgEv44 = ORG_R.evenements;
ORG_R.evenements = async (...args) => {
  const h = await _orgEv44(...args);
  try {
    const t = document.createElement('template'); t.innerHTML = h;
    t.content.querySelectorAll('.ev-item').forEach(card => {
      const mod = card.querySelector('a[href^="#/org/modifier/"]'); if (!mod) return;
      const id = mod.getAttribute('href').split('/').pop();
      const draft = [...card.querySelectorAll('.badge')].some(b => b.textContent.trim() === 'Brouillon');
      const view = [...card.querySelectorAll(`a[href="#/e/${id}"]`)].find(a => a.textContent.trim() === 'Voir la page');
      if (draft) {
        if (view) view.textContent = 'Aperçu';
        mod.insertAdjacentHTML('beforebegin', `<button class="btn s" data-a="evPub44" data-id="${esc(id)}">Publier</button>`);
        mod.className = 'btn s ghost';
      } else if (view) view.textContent = 'Voir en ligne';
    });
    return t.innerHTML;
  } catch (e) { return h; }
};

/* ---------- 4. APRÈS LA CRÉATION : RETOUR À « MES ÉVÉNEMENTS » ---------- */
const _newEvent44 = F.newEvent2;
F.newEvent2 = async (f, form) => {
  await _newEvent44(f, form);
  // Une fenêtre d'alerte ouverte (ex. plan de salle) reste visible : pas de redirection dans ce cas.
  if (ed44DlgOpen()) return;
  if (/^#\/(e|org\/modifier)\/[0-9a-f-]{36}/.test(location.hash)) location.hash = '#/org/evenements';
};

if (typeof EN === 'object') Object.assign(EN, { 'Publier': 'Publish', 'Aperçu': 'Preview', 'Voir en ligne': 'View online', 'Ventes en ligne terminées': 'Online sales ended', 'Publication et réglages': 'Publishing and settings', 'Accès et artistes': 'Access and artists' });

// boot() est désormais appelé par modules45.js.