'use strict';
/* FatiBillets — lot 69 : Administration → Événements.
   1. RECHERCHE : une barre filtre tout de suite la liste par nom d'événement, organisateur ou ville
      (sans tenir compte des accents ni des majuscules), dans l'onglet choisi (Actifs, Brouillons, Corbeille, Tous).
   2. SUPPRESSION DÉFINITIVE depuis la corbeille, pour l'administrateur principal seulement : bouton à côté de
      « Statistiques » et « Restaurer ». Motif + mot SUPPRIMER obligatoires. La base (v48, admin_purge_event) refuse
      si des billets ont été payés : l'événement reste alors dans la corbeille.
   Chargé après modules55.js. */

const ev56Norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.'’-]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const _adminEv56 = ADMIN_R.evenements;
ADMIN_R.evenements = async (...a) => {
  let h = await _adminEv56(...a);
  try {
    // Bouton « Supprimer définitivement » sur chaque ligne de la corbeille (administrateur principal).
    if (ME && ME.role === 'admin') {
      h = h.replace(/(<button class="btn s ok" data-a="archive" data-id="([0-9a-f-]{36})" data-v="0">Restaurer<\/button>)/g,
        (m, all, id) => `${all} <button class="btn s danger" data-a="ev56Purge" data-id="${id}">${ic('trash') || ''} Supprimer définitivement</button>`)
        .replace('et il peut être restauré.</p>', 'et il peut être restauré. Depuis la corbeille, « Supprimer définitivement » l\'efface pour de bon s\'il n\'a aucun billet payé.</p>');
    }
    // Barre de recherche juste sous les onglets.
    const qv = UI.eq56 || '';
    const bar = `<div class="ev56-s"><label class="ev56-in">${ic('search') || ''}<input type="search" data-i="ev56Q" value="${esc(qv)}" placeholder="Rechercher un événement : nom, organisateur ou ville…" aria-label="Rechercher un événement" autocomplete="off" enterkeyhint="search"></label><span class="xs mut" id="ev56N" role="status" aria-live="polite"></span></div>`;
    h = h.replace(/(<div class="chips" style="margin-bottom:12px">[\s\S]*?<\/div>)/, `$1${bar}`);
    setTimeout(() => ev56Filter(qv), 0);
  } catch (e) { console.error(e); }
  return h;
};
function ev56Filter(v) {
  const box = $('#ev56N'); if (!box) return; const tb = box.closest('.card'), rows = tb ? [...tb.querySelectorAll('.tw table tr')].slice(1) : [];
  const words = ev56Norm(v).split(' ').filter(Boolean); let n = 0;
  rows.forEach(r => {
    // On cherche dans le nom, la ville (1re colonne) et l'organisateur (2e colonne), pas dans les boutons.
    const c = r.cells, txt = ev56Norm((c[0] ? c[0].textContent : '') + ' ' + (c[1] ? c[1].textContent : ''));
    const ok = words.every(w => txt.includes(w)); r.hidden = !ok; if (ok) n++;
  });
  let empty = tb && tb.querySelector('.ev56-vide');
  if (words.length && rows.length && !n) {
    if (!empty && tb) { empty = document.createElement('p'); empty.className = 'ev56-vide mut sm'; const t = tb.querySelector('.tw'); if (t) t.after(empty); }
    if (empty) empty.textContent = `Aucun événement ne correspond à « ${String(v).trim()} » dans cet onglet. Essayez l'onglet « Tous » ou un autre mot.`;
  } else if (empty) empty.remove();
  box.textContent = words.length ? `${n} résultat${n > 1 ? 's' : ''} sur ${rows.length}` : rows.length ? `${rows.length} événement${rows.length > 1 ? 's' : ''}` : '';
}
I.ev56Q = v => { UI.eq56 = v; ev56Filter(v); };

A.ev56Purge = el => {
  const id = el.dataset.id, tr = el.closest('tr'), name = tr && tr.cells[0] ? (tr.cells[0].querySelector('b') || tr.cells[0]).textContent.trim() : 'cet événement';
  modal(`<form class="stack" data-f="ev56Purge" data-id="${esc(id)}"><h2 style="margin:0">Supprimer définitivement « ${esc(name)} » ?</h2>
    <p class="sm" style="margin:0">L'événement est effacé pour de bon, avec ses dates, ses catégories de billets, les billets gratuits et les commandes non payées. <b>Il ne pourra pas être restauré.</b></p>
    <div class="note">Si des billets ont été payés, la suppression est refusée pour garder l'historique des paiements : l'événement reste dans la corbeille, invisible sur le site.</div>
    <label class="f">Motif (gardé dans le journal)<input name="reason" required minlength="4" maxlength="300" placeholder="Ex. : doublon créé par erreur"></label>
    <label class="f">Pour confirmer, tapez <b>SUPPRIMER</b><input name="ok" required autocomplete="off" placeholder="SUPPRIMER"></label>
    <div class="row"><button class="btn danger">Supprimer définitivement</button><button type="button" class="btn ghost" data-a="close">Annuler</button></div></form>`);
};
F.ev56Purge = async (f, form) => {
  if (String(f.get('ok') || '').trim().toUpperCase() !== 'SUPPRIMER') throw new Error('Tapez SUPPRIMER pour confirmer.');
  const reason = String(f.get('reason') || '').trim(); if (reason.length < 4) throw new Error('Indiquez un motif (4 caractères au moins).');
  const b = form.querySelector('button.danger'); if (b) b.disabled = true;
  try { await rpc2('admin_purge_event', { p_event: form.dataset.id, p_reason: reason }); }
  catch (e) {
    if (b) b.disabled = false;
    throw new Error(/admin_purge_event|schema cache|could not find the function/i.test(e.message) ? 'La suppression définitive n\'est pas encore activée : la base v48 doit être installée.' : e.message);
  }
  $('#dlg').close(); DATA = null; toast('Événement supprimé définitivement.'); await render();
};

// boot() est désormais appelé par modules57.js.
