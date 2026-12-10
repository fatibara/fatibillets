'use strict';
/* FatiBillets — lot 52 : l'organisateur peut supprimer un de ses événements (même en ligne) depuis « Mes événements »,
   tant qu'aucun billet n'est payé. Avec des billets payés, la base refuse et invite à contacter FATIGLOBAL.
   Nécessite la base v38 (supabase/schema_v38.sql). Chargé après modules40.js. */

const _orgEv41 = ORG_R.evenements;
ORG_R.evenements = async (...args) => {
  const h = await _orgEv41(...args);
  try {
    // Après le bouton « Lien » de chaque événement : bouton « Supprimer » (l'identifiant vient du lien « Modifier » de la même carte).
    return h.replace(/(<a class="btn s" href="#\/org\/modifier\/([0-9a-f-]{36})">Modifier<\/a>[\s\S]*?data-title="([^"]*)">Lien<\/button>)/g,
      (m, all, id, name) => `${all}<button class="btn s ghost ev41-del" data-a="evDel41" data-id="${id}" data-name="${name}">${ic('trash') || ''} Supprimer</button>`);
  } catch (e) { return h; }
};
A.evDel41 = el => {
  const name = el.dataset.name || 'cet événement';
  modal(`<form class="stack" data-f="evDel41" data-id="${esc(el.dataset.id)}"><h2 style="margin:0">Supprimer « ${esc(name)} » ?</h2>
    <p class="sm" style="margin:0">L'événement disparaît du site et de votre espace, avec ses dates, ses catégories de billets, les commandes non payées et les billets gratuits.</p>
    <div class="note"><b>Action définitive.</b> Si des billets ont déjà été payés, la suppression est refusée : contactez FATIGLOBAL pour annuler l'événement et rembourser les clients.</div>
    <label class="f">Pour confirmer, tapez <b>SUPPRIMER</b><input name="ok" required autocomplete="off" placeholder="SUPPRIMER"></label>
    <div class="row"><button class="btn danger">Supprimer définitivement</button><button type="button" class="btn ghost" data-a="close">Annuler</button></div></form>`);
};
F.evDel41 = async (f, form) => {
  if (String(f.get('ok') || '').trim().toUpperCase() !== 'SUPPRIMER') throw new Error('Tapez SUPPRIMER pour confirmer.');
  try { await rpc2('org_delete_event', { p_event: form.dataset.id }); }
  catch (e) { throw new Error(/pas encore activé|function|schema/i.test(e.message) && !/Impossible|Seul/.test(e.message) ? 'La suppression n\'est pas encore activée : la base v38 doit être installée.' : e.message); }
  $('#dlg').close(); DATA = null; toast('Événement supprimé.'); await render();
};

// boot() est désormais appelé par modules42.js.
