/* FatiBillets — lot 47 : photo des artistes dès la création de l'événement.
   Le formulaire « Créer un événement » reprend les mêmes fiches artiste que
   « Modifier » (nom, rôle, profession, pays, date, lien, biographie, photo).
   Rien n'est changé côté base : create_event enregistre déjà la liste telle quelle. */

// Dates saisies dans le formulaire, pour la liste « Date de prestation ».
function art37Dates(form) {
  return [...form.querySelectorAll('.ev-date')].map(r => {
    const v = k => (r.querySelector(`[data-k="${k}"]`) || {}).value || '';
    return { start: v('ds') ? v('ds') + 'T' + (v('hs') || '12:00') : null };
  }).filter(d => d.start && !isNaN(+new Date(d.start)));
}

const _vNewEvent37 = vNewEvent2;
vNewEvent2 = async function () {
  const h = await _vNewEvent37.apply(this, arguments);
  if (typeof h !== 'string') return h;
  const t = document.createElement('template'); t.innerHTML = h;
  const ta = t.content.querySelector('form[data-f="newEvent2"] textarea[name="artists"]'), lab = ta && ta.closest('label');
  if (!lab) return h;
  const box = document.createElement('div'); box.className = 'stack art37';
  box.innerHTML = `<div><div class="sm" style="font-weight:650">Artistes et invités <span class="xs mut">(facultatif)</span></div><p class="xs mut" style="margin:2px 0 0">Ajoutez chaque artiste avec sa photo : elle s'affichera sur la page de l'événement.</p></div>
    <div id="art37" class="stack"></div><div><button type="button" class="btn s ghost" data-a="addArtist37">+ Ajouter un artiste ou un invité</button></div>
    <textarea name="artists" hidden></textarea>`;
  lab.replaceWith(box);
  return t.innerHTML;
};

Object.assign(A, {
  addArtist37(el) {
    const form = el.closest('form'), L = form && form.querySelector('#art37'); if (!L) return;
    if (L.children.length >= 40) return toast('40 artistes maximum.');
    L.insertAdjacentHTML('beforeend', artistRow({}, { dates: art37Dates(form) }));
    const n = L.lastElementChild.querySelector('[data-k="name"]'); if (n) n.focus();
  },
});

// Fiches lues avant l'envoi (le formulaire disparaît ensuite) ; photos envoyées
// seulement au moment de la création, une fois toutes les vérifications passées.
let ART37 = null;
const _newEvent37 = F.newEvent2;
F.newEvent2 = async (f, form) => {
  const rows = [...form.querySelectorAll('#art37 .artist-row')], nd = art37Dates(form).length;
  ART37 = rows.length ? rows.map(row => {
    const g = k => row.querySelector(`[data-k="${k}"]`) || {}, day = g('day').value;
    const file = g('file').files && g('file').files[0];
    if (file && file.size > 3 * 1024 * 1024) throw new Error('Photo de « ' + (g('name').value || 'artiste') + ' » : 3 Mo maximum.');
    return { name: (g('name').value || '').trim(), role: g('role').value || 'Invité', profession: (g('profession').value || '').trim(), country: (g('country').value || '').trim(),
      day: day === '' || +day >= nd ? null : +day, link: (g('link').value || '').trim(), bio: (g('bio').value || '').trim(), file };
  }).filter(a => a.name) : null;
  try { await _newEvent37(f, form); } finally { ART37 = null; }
};

const _rpc37 = rpc;
rpc = async function (name, args) {
  if (name === 'create_event' && ART37 && args && args.p) {
    const list = ART37; ART37 = null; const out = [];
    for (const a of list) { const { file, ...x } = a; x.photo = file ? (await uploadImage(file)) || null : null; out.push(x); }
    args = { ...args, p: { ...args.p, artists: out } };
  }
  return _rpc37.call(this, name, args);
};

// boot() est désormais appelé par modules38.js.
