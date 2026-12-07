/* =====================================================================
   FatiBillets — modules30.js (lot 40)
   1. Page « Modifier » : chaque date se règle avec Début + Fin
      (au lieu de Début + Durée en heures)
   2. Formulaire « Créer un événement » : l'essentiel en haut
      (nom, catégorie, date, lieu, ville, description), le reste dessous
   ===================================================================== */

/* ---------- 1. DATES : DÉBUT + FIN ---------- */
// Si la fin est vide ou avant le début, elle est proposée à début + 4 h.
window.ed30Sync = inp => {
  const f = inp.form; if (!f || !f.elements.end) return;
  const s = new Date(inp.value), e = new Date(f.elements.end.value);
  if (isNaN(+s)) return;
  if (isNaN(+e) || +e <= +s) f.elements.end.value = isoL(new Date(+s + 4 * 36e5).toISOString());
  f.elements.end.min = inp.value;
};
const _modifier30 = ORG_R.modifier;
ORG_R.modifier = async (...args) => {
  let h = await _modifier30(...args);
  const id = (location.hash.match(/modifier\/([0-9a-f-]{36})/) || [])[1];
  if (!id || !/name="dur"/.test(h)) return h;
  let D = []; try { D = await q(sb.from('event_dates').select('id,starts_at,ends_at').eq('event_id', id)); } catch (e) { return h; }
  const byId = Object.fromEntries(D.map(d => [d.id, d]));
  return h.replace(/<form class="date-edit([^"]*)" data-f="evDate" data-ev="[^"]*" data-id="([^"]*)">[\s\S]*?<\/form>/g, (m, cls, did) => {
    const d = byId[did], end = d ? isoL(d.ends_at) : '';
    return m
      .replace(/<label class="f">Début<input name="start" type="datetime-local" required/, '<label class="f">Début<input name="start" type="datetime-local" required onchange="ed30Sync(this)"')
      .replace(/<label class="f">Durée \(heures\)<input name="dur"[^>]*><\/label>/, `<label class="f">Fin<input name="end" type="datetime-local" required value="${end}"${d ? ` min="${isoL(d.starts_at)}"` : ''}></label>`);
  });
};
const _evDate30 = F.evDate;
F.evDate = async (f, form) => {
  if (!form.elements.end) return _evDate30(f, form);
  const s = new Date(f.get('start')), e = new Date(f.get('end'));
  if (isNaN(+s) || isNaN(+e)) throw new Error('Indiquez la date et l\'heure de début et de fin.');
  if (+e <= +s) throw new Error('La fin doit être après le début.');
  if (+s <= Date.now()) throw new Error('La date doit être dans le futur.');
  await rpc2('save_event_date', { p_event: form.dataset.ev, p_date: form.dataset.id || null, p_starts: s.toISOString(), p_ends: e.toISOString() });
  DATA = null; toast(form.dataset.id ? 'Date modifiée. Les acheteurs déjà servis sont prévenus.' : 'Date ajoutée avec les mêmes billets.'); await render();
};

/* ---------- 2. CRÉER UN ÉVÉNEMENT : L'ESSENTIEL EN HAUT ---------- */
// Les champs sont seulement déplacés : mêmes noms, même enregistrement.
function ne30Sec(n, title, sub) {
  const s = document.createElement('section'); s.className = 'card pad stack ev-sec';
  s.innerHTML = `<div class="ev-sec-h"><span class="ev-n">${n}</span><div><h2 style="margin:0">${title}</h2>${sub ? `<p class="xs mut" style="margin:2px 0 0">${sub}</p>` : ''}</div></div>`;
  return s;
}
function ne30Reorder(h) {
  const t = document.createElement('template'); t.innerHTML = h;
  const form = t.content.querySelector('form[data-f="newEvent2"]'); if (!form) return h;
  const S = [...form.children].filter(x => x.matches('section.ev-sec')); if (S.length !== 6) return h;
  const [sInfo, sLieu, sDates, sTk, sAcc, sPub] = S, el = n => form.querySelector(`[name="${n}"]`), lab = n => { const x = el(n); return x ? x.closest('label') : null; };
  const nameRow = el('name') && el('name').closest('.g2'), desc = lab('description'), venue = lab('venue'), addr = lab('address'), cityRow = el('city') && el('city').closest('.g2'), saved = lab('venue_id');
  const dates = sDates.querySelector('[data-list="evd"]'), addDate = sDates.querySelector('[data-a="evdAdd"]');
  if (!nameRow || !desc || !venue || !cityRow || !dates || !addDate) return h;
  const ess = ne30Sec(1, 'L\'essentiel', 'Les informations principales de votre événement. Le reste est plus bas.');
  const g = (title, ...nodes) => { const d = document.createElement('div'); d.className = 'stack ne30-g'; d.innerHTML = `<div class="ne30-l">${title}</div>`; nodes.filter(Boolean).forEach(x => d.appendChild(x)); return d; };
  ess.appendChild(nameRow);
  ess.appendChild(g('Date et heure', dates, addDate.parentElement));
  ess.appendChild(g('Lieu', saved, venue, addr, cityRow));
  ess.appendChild(desc);
  // Lieu : il reste la position et la carte.
  const lh = sLieu.querySelector('.ev-sec-h h2'); if (lh) lh.textContent = 'Position sur la carte';
  // Présentation : slogan, public, mots-clés, affiche.
  const ih = sInfo.querySelector('.ev-sec-h h2'); if (ih) ih.textContent = 'Présentation';
  const ip = sInfo.querySelector('.ev-sec-h p'); if (ip) ip.remove();
  sInfo.querySelector('.ev-sec-h div').insertAdjacentHTML('beforeend', '<p class="xs mut" style="margin:2px 0 0">Facultatif : slogan, public concerné, mots-clés et affiche.</p>');
  sDates.remove();
  [ess, sTk, sInfo, sLieu, sAcc, sPub].forEach((s, i) => { const n = s.querySelector('.ev-n'); if (n) n.textContent = i + 1; form.insertBefore(s, form.querySelector('.ev-save')); });
  return t.innerHTML;
}
const _org30 = VIEWS.org;
VIEWS.org = async p => {
  const h = await _org30(p);
  if (p[1] !== 'nouveau') return h;
  try { return ne30Reorder(h); } catch (e) { return h; }
};
if (typeof EN === 'object') Object.assign(EN, { 'L\'essentiel': 'Essentials', 'Date et heure': 'Date and time', 'Présentation': 'Presentation', 'Position sur la carte': 'Location on the map' });

// boot() est désormais appelé par modules31.js.
