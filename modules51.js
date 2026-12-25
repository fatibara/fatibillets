'use strict';
/* FatiBillets — lot 64 (base v45 : supabase/schema_v45.sql).
   1. Direction > Cagnottes : modifier (motif), masquer, supprimer sans contribution payée.
   2. Direction > Inscriptions (nouvel onglet) : voir, modifier (motif), masquer, supprimer sans inscription payée.
   3. Organisateur : « Retirer de ma liste » quand un événement ne peut pas être supprimé (billets payés).
   Chargé après modules50.js. */

const ad64V45 = e => /function|schema|PGRST202|42883/i.test((e && (e.code || e.message)) || '');
const ad64Id = r => (hash49().match(new RegExp('^#/admin/' + r + '/([0-9a-f-]{36})', 'i')) || [])[1];
const ad64Need = `<div class="note sm">La base <b>v45</b> (supabase/schema_v45.sql) n'est pas encore installée : affichage seulement.</div>`;
const ad64Box = (f, label, url) => `<div class="ac49-img"><b class="sm">${label}</b><div class="pv" ${safeUrl(url) ? `style="background-image:url('${esc(url)}')"` : ''}>${safeUrl(url) ? '' : 'Aucune image'}</div>
  <input type="file" name="f_${f}" accept="image/png,image/jpeg,image/webp" aria-label="Nouvelle image">${safeUrl(url) ? `<label class="ac49-rm"><input type="checkbox" name="rm_${f}"> Retirer cette image</label>` : ''}</div>`;
const ad64Mot = (id, extra = '') => `<label class="f">Motif de la modification <span class="xs mut">(obligatoire : envoyé à l'organisateur et gardé dans le journal)</span><textarea name="reason" required minlength="4" maxlength="500" rows="2" placeholder="Ex. Correction d'une faute, image non conforme…">${esc(UI.mot49[id] || '')}</textarea></label>${extra}`;
const ad64Img = async (f, k) => { const file = f.get('f_' + k); if (file && file.size) return await uploadImage(file); if (f.get('rm_' + k)) return ''; return undefined; };
const ad64St = k => k.suspended ? ['Masqué par la Direction', 'red'] : k.published === false ? ['Hors ligne (organisateur)', 'gray'] : null;

/* =====================================================================
   1. CAGNOTTES
   ===================================================================== */
const _cag64 = ADMIN_R.cagnottes;
ADMIN_R.cagnottes = async (...a) => {
  const id = ad64Id('cagnottes');
  let L; try { L = await rpc2('admin_pots'); } catch (e) { if (!ad64V45(e)) throw e; return ad64Need + await _cag64(...a); }
  if (id) return cag64Edit(id, L.find(x => x.id === id));
  window.__cag64 = L;
  const tot = L.reduce((s, x) => s + (+x.collected || 0), 0);
  const card = k => {
    const st = ad64St(k) || pStatus(k, +k.collected);
    return `<div class="ac49-c" data-s="${esc((k.name + ' ' + (k.org || '')).toLowerCase())}">
    <div class="ac49-im">${ac49Img(k.image_url, 'Image de la cagnotte') || `<span class="ac49-no">${ic('heart')}<small>Aucune image</small></span>`}</div>
    <div class="ac49-b"><b>${esc(k.name)}</b><span class="xs mut">${[k.org ? esc(k.org) : '', `${dFmt(k.starts_at)} → ${dFmt(k.ends_at)}`, 'objectif ' + money(k.goal, k.currency)].filter(Boolean).join(' · ')}</span><div>${badge(st)}</div>
      <span class="xs mut">${money(k.collected, k.currency)} collectés · ${num(k.paid)} contribution${+k.paid > 1 ? 's' : ''} payée${+k.paid > 1 ? 's' : ''}</span></div>
    <div class="ac49-a"><a class="btn s ghost" href="#/cagnotte/${k.id}" target="_blank" rel="noopener">${ic('eye')} Voir</a>
      <a class="btn s" href="#/admin/cagnottes/${k.id}">${ic('form')} Modifier</a>
      <button type="button" class="btn s ${k.suspended ? 'ok' : 'ghost'}" data-a="cag64Hide" data-id="${k.id}" data-on="${k.suspended ? 0 : 1}">${k.suspended ? 'Remettre en ligne' : 'Masquer'}</button>
      <button type="button" class="btn s danger" data-a="cag64Del" data-id="${k.id}">${ic('trash')} Supprimer</button></div></div>`;
  };
  return `<div class="stack"><div class="kpis"><div class="kpi"><small>Cagnottes</small><b>${num(L.length)}</b></div><div class="kpi"><small>Total collecté</small><b>${money(tot)}</b></div></div>
  <div class="card pad stack"><div class="row between" style="align-items:end;gap:12px;flex-wrap:wrap"><div><h2 style="margin:0">Cagnottes de tous les organisateurs</h2>
    <p class="sm mut" style="margin:2px 0 0">Toute modification demande un motif : il est gardé dans le journal et l'organisateur est prévenu.</p></div>
    <input class="in ac49-s" data-i="ac49q" placeholder="Rechercher une cagnotte ou un organisateur" aria-label="Rechercher"></div>
    ${L.length ? `<div class="ac49-l">${L.map(card).join('')}</div>` : '<p class="mut sm">Aucune cagnotte.</p>'}</div></div>`;
};

async function cag64Edit(id, info) {
  const back = `<a class="btn s ghost" href="#/admin/cagnottes">${ic('chevl')} Toutes les cagnottes</a>`;
  const x = await q(sb.from('pots').select('*').eq('id', id).maybeSingle());
  if (!x || !info) return `<div class="stack">${back}<div class="card pad"><h2>Cagnotte introuvable</h2><p class="mut">Elle a peut-être été supprimée.</p></div></div>`;
  window.__cag64x = { ...x, paid: info.paid };
  const paid = +info.paid || 0, cur = esc(x.currency || 'GNF');
  return `<div class="stack">${back}
  <div class="card pad stack"><div class="row between" style="gap:10px;flex-wrap:wrap"><div><h2 style="margin:0">Modifier « ${esc(x.name)} »</h2><p class="sm mut" style="margin:2px 0 0">Organisateur : <b>${esc(x.org_name || '—')}</b> · ${badge(ad64St(info) || pStatus(x, +info.collected))} · ${money(info.collected, x.currency)} collectés · ${num(paid)} contribution${paid > 1 ? 's' : ''} payée${paid > 1 ? 's' : ''}</p></div><a class="btn s ghost" href="#/cagnotte/${x.id}" target="_blank" rel="noopener">${ic('eye')} Voir la page</a></div>
  <form class="stack" data-f="cag64Save" data-id="${x.id}">
    ${ad64Mot(x.id)}
    <div class="g2"><label class="f">Titre de la cagnotte<input name="name" required minlength="3" maxlength="150" value="${esc(x.name)}"></label><label class="f">Nom affiché de l'organisateur<input name="org_name" maxlength="120" value="${esc(x.org_name || '')}"></label></div>
    <label class="f">Description<textarea name="description" rows="6">${esc(x.description || '')}</textarea></label>
    <div class="g2"><label class="f">Début de la collecte<input name="starts" type="datetime-local" required value="${isoL(x.starts_at)}"></label><label class="f">Fin de la collecte<input name="ends" type="datetime-local" required value="${isoL(x.ends_at)}"></label></div>
    <div class="g3"><label class="f">Objectif (${cur})<input name="goal" type="number" min="1" step="1" required value="${+x.goal || ''}"></label><label class="f">Montant minimum (${cur})<input name="min_amount" type="number" min="0" step="1" value="${+x.min_amount || 0}"></label><label class="f">Montant maximum (${cur}) <span class="xs mut">(vide = sans limite)</span><input name="max_amount" type="number" min="1" step="1" value="${x.max_amount ? +x.max_amount : ''}"></label></div>
    <p class="xs mut" style="margin:0">La devise (${cur}) ne change pas.</p>
    <div class="ac49-imgs">${ad64Box('image_url', 'Image principale', x.image_url)}</div>
    <div class="row"><button class="btn">Enregistrer les modifications</button></div>
  </form></div>
  <div class="card pad stack"><h2 style="margin:0">Masquer ou supprimer</h2>
    <p class="sm mut" style="margin:0">« Masquer » suspend la cagnotte : plus aucune contribution ; l'argent et l'historique restent. ${paid ? `<b>Cette cagnotte a ${num(paid)} contribution${paid > 1 ? 's' : ''} payée${paid > 1 ? 's' : ''} : elle peut seulement être masquée.</b>` : 'Sans contribution payée, elle peut aussi être supprimée définitivement.'}</p>
    <div class="row"><button type="button" class="btn ${x.suspended ? 'ok' : 'ghost'}" data-a="cag64Hide" data-id="${x.id}" data-on="${x.suspended ? 0 : 1}">${x.suspended ? 'Remettre en ligne' : 'Masquer la cagnotte'}</button>${paid ? '' : `<button type="button" class="btn danger" data-a="cag64Del" data-id="${x.id}">${ic('trash')} Supprimer définitivement</button>`}</div></div></div>`;
}

F.cag64Save = async (f, form) => {
  const id = form.dataset.id, reason = (f.get('reason') || '').trim();
  if (reason.length < 4) throw new Error('Indiquez le motif de la modification (4 caractères minimum).');
  UI.mot49[id] = reason;
  const p = { name: (f.get('name') || '').trim(), org_name: (f.get('org_name') || '').trim(), description: f.get('description') || '',
    starts_at: ac49Iso(f.get('starts')), ends_at: ac49Iso(f.get('ends')), goal: f.get('goal'), min_amount: f.get('min_amount') || '0', max_amount: f.get('max_amount') || '' };
  const im = await ad64Img(f, 'image_url'); if (im !== undefined) p.image_url = im;
  await rpc2('admin_pot_save', { p_id: id, p, p_reason: reason });
  toast('Cagnotte modifiée. L\'organisateur est prévenu.'); await render();
};

const cag64Find = id => (window.__cag64 || []).find(x => x.id === id) || (window.__cag64x && window.__cag64x.id === id ? window.__cag64x : {});
Object.assign(A, {
  cag64Hide(el) {
    const on = el.dataset.on === '1', id = el.dataset.id, k = cag64Find(id);
    askReason(on ? `Masquer « ${k.name || 'cette cagnotte'} » ?` : `Remettre « ${k.name || 'cette cagnotte'} » en ligne ?`, m => act(async () => {
      await rpc2('admin_pot_hide', { p_id: id, p_hide: on, p_reason: m }); XC = null;
    }, on ? 'Cagnotte masquée : plus aucune contribution possible.' : 'Cagnotte remise en ligne.'));
  },
  cag64Del(el) {
    const id = el.dataset.id, k = cag64Find(id);
    if (+k.paid) return modal(`<h2>Suppression impossible</h2><p>« ${esc(k.name || '')} » a reçu des contributions payées (${num(k.paid)}). Pour garder la trace de l'argent, elle ne peut pas être supprimée.</p><p class="sm mut">Utilisez « Masquer » : la cagnotte est suspendue et plus personne ne peut contribuer.</p><div class="row"><button type="button" class="btn" data-a="close">Compris</button></div>`);
    askReason(`Supprimer définitivement « ${k.name || 'cette cagnotte'} » ? Cette action est irréversible.`, m => act(async () => {
      await rpc2('admin_pot_delete', { p_id: id, p_reason: m }); XC = null;
      if (/^#\/admin\/cagnottes\/./.test(hash49())) history.replaceState(history.state, '', location.pathname + location.search + '#/admin/cagnottes');
    }, 'Cagnotte supprimée.'));
  }
});

/* =====================================================================
   2. INSCRIPTIONS
   ===================================================================== */
if (!ADMIN_TABS.some(t => t[0] === 'inscriptions')) {
  const j = ADMIN_TABS.findIndex(t => t[0] === 'cagnottes');
  ADMIN_TABS.splice(j >= 0 ? j + 1 : ADMIN_TABS.length, 0, ['inscriptions', 'Inscriptions']);
}
TAB_PERM.inscriptions = 'activites'; ADM_ICON.inscriptions = 'form';
try {
  const g = ADM_GROUPS.find(x => x[1].includes('cagnottes'));
  if (g && !g[1].includes('inscriptions')) g[1].splice(g[1].indexOf('cagnottes') + 1, 0, 'inscriptions');
} catch (e) { /* menu par défaut */ }

const fm64St = k => ad64St(k) || (k.closed ? ['Clôturé', 'gray'] : Date.now() > ts(k.ends_at) ? ['Terminé', 'gray'] : k.starts_at && Date.now() < ts(k.starts_at) ? ['À venir', 'blue'] : ['Ouvert', 'green']);
ADMIN_R.inscriptions = async () => {
  const id = ad64Id('inscriptions');
  let L, v45 = true;
  try { L = await rpc2('admin_forms'); }
  catch (e) {
    if (!ad64V45(e)) throw e; v45 = false;
    L = (await q(sb.from('forms').select('id,title,org_name,organizer_id,page,published,closed,starts_at,ends_at,price,currency,max_applicants,created_at').order('created_at', { ascending: false })))
      .map(f => ({ ...f, org: f.org_name, cover_url: f.page && f.page.cover_url }));
  }
  if (id) return v45 ? fm64Edit(id, L.find(x => x.id === id)) : `<div class="stack"><a class="btn s ghost" href="#/admin/inscriptions">${ic('chevl')} Toutes les inscriptions</a>${ad64Need}</div>`;
  window.__fm64 = L;
  const card = k => `<div class="ac49-c" data-s="${esc(((k.title || '') + ' ' + (k.org || '')).toLowerCase())}">
    <div class="ac49-im">${ac49Img(k.cover_url, 'Image') || `<span class="ac49-no">${ic('form')}<small>Aucune image</small></span>`}</div>
    <div class="ac49-b"><b>${esc(k.title)}</b><span class="xs mut">${[k.org ? esc(k.org) : '', `${dFmt(k.starts_at || k.created_at)} → ${dFmt(k.ends_at)}`, +k.price ? money(k.price, k.currency) : 'Gratuit'].filter(Boolean).join(' · ')}</span><div>${badge(fm64St(k))}</div>
      ${v45 ? `<span class="xs mut">${num(k.count)} inscrit${+k.count > 1 ? 's' : ''}${k.max_applicants ? ' / ' + num(k.max_applicants) : ''}${+k.paid ? ` · ${num(k.paid)} payée${+k.paid > 1 ? 's' : ''} (${money(k.revenue, k.currency)})` : ''}</span>` : ''}</div>
    <div class="ac49-a"><a class="btn s ghost" href="#/inscription/${k.id}" target="_blank" rel="noopener">${ic('eye')} Voir</a>
      ${v45 ? `<a class="btn s" href="#/admin/inscriptions/${k.id}">${ic('form')} Modifier</a>
      <button type="button" class="btn s ${k.suspended ? 'ok' : 'ghost'}" data-a="fm64Hide" data-id="${k.id}" data-on="${k.suspended ? 0 : 1}">${k.suspended ? 'Remettre en ligne' : 'Masquer'}</button>
      <button type="button" class="btn s danger" data-a="fm64Del" data-id="${k.id}">${ic('trash')} Supprimer</button>` : ''}</div></div>`;
  const tot = L.reduce((s, x) => s + (+x.count || 0), 0);
  return `<div class="stack"><div class="kpis"><div class="kpi"><small>Formulaires</small><b>${num(L.length)}</b></div>${v45 ? `<div class="kpi"><small>Inscrits</small><b>${num(tot)}</b></div>` : ''}</div>
  <div class="card pad stack"><div class="row between" style="align-items:end;gap:12px;flex-wrap:wrap"><div><h2 style="margin:0">Inscriptions de tous les organisateurs</h2>
    <p class="sm mut" style="margin:2px 0 0">Castings, concours, recrutements, formations. Toute modification demande un motif : l'organisateur est prévenu.</p></div>
    <input class="in ac49-s" data-i="ac49q" placeholder="Rechercher un formulaire ou un organisateur" aria-label="Rechercher"></div>
    ${v45 ? '' : ad64Need}
    ${L.length ? `<div class="ac49-l">${L.map(card).join('')}</div>` : '<p class="mut sm">Aucun formulaire d\'inscription.</p>'}</div></div>`;
};

async function fm64Edit(id, info) {
  const back = `<a class="btn s ghost" href="#/admin/inscriptions">${ic('chevl')} Toutes les inscriptions</a>`;
  const x = await q(sb.from('forms').select('*').eq('id', id).maybeSingle());
  if (!x || !info) return `<div class="stack">${back}<div class="card pad"><h2>Formulaire introuvable</h2><p class="mut">Il a peut-être été supprimé.</p></div></div>`;
  window.__fm64x = { ...x, paid: info.paid };
  const n = +info.count || 0, paid = +info.paid || 0, cover = x.page && x.page.cover_url;
  return `<div class="stack">${back}
  <div class="card pad stack"><div class="row between" style="gap:10px;flex-wrap:wrap"><div><h2 style="margin:0">Modifier « ${esc(x.title)} »</h2><p class="sm mut" style="margin:2px 0 0">Organisateur : <b>${esc(x.org_name || '—')}</b> · ${badge(fm64St(info))} · ${num(n)} inscrit${n > 1 ? 's' : ''}${paid ? ` · ${num(paid)} payée${paid > 1 ? 's' : ''}` : ''}</p></div><a class="btn s ghost" href="#/inscription/${x.id}" target="_blank" rel="noopener">${ic('eye')} Voir la page</a></div>
  <form class="stack" data-f="fm64Save" data-id="${x.id}">
    ${ad64Mot(x.id)}
    <div class="g2"><label class="f">Titre<input name="title" required minlength="3" maxlength="150" value="${esc(x.title)}"></label><label class="f">Nom affiché de l'organisateur<input name="org_name" maxlength="120" value="${esc(x.org_name || '')}"></label></div>
    <label class="f">Description<textarea name="description" rows="6">${esc(x.description || '')}</textarea></label>
    <div class="g2"><label class="f">Ouverture des inscriptions<input name="starts" type="datetime-local" required value="${isoL(x.starts_at || x.created_at)}"></label><label class="f">Fin des inscriptions<input name="ends" type="datetime-local" required value="${isoL(x.ends_at)}"></label></div>
    <div class="g2"><label class="f">Frais d'inscription (${esc(x.currency || 'GNF')}) <span class="xs mut">(0 = gratuit)</span><input name="price" type="number" min="0" step="1" value="${+x.price || 0}" ${n ? 'readonly' : ''}>${n ? '<span class="xs mut">Des inscriptions existent : le prix ne peut plus changer.</span>' : ''}</label><label class="f">Nombre maximum d'inscrits <span class="xs mut">(vide = sans limite)</span><input name="max_applicants" type="number" min="1" step="1" value="${x.max_applicants || ''}"></label></div>
    <div class="ac49-imgs">${ad64Box('cover_url', 'Image de couverture', cover)}</div>
    <div class="row"><button class="btn">Enregistrer les modifications</button></div>
  </form></div>
  <div class="card pad stack"><h2 style="margin:0">Masquer ou supprimer</h2>
    <p class="sm mut" style="margin:0">« Masquer » retire le formulaire du site : plus aucune inscription ; les dossiers et l'argent restent. ${paid ? `<b>Ce formulaire a ${num(paid)} inscription${paid > 1 ? 's' : ''} payée${paid > 1 ? 's' : ''} : il peut seulement être masqué.</b>` : n ? `Sans inscription payée, il peut être supprimé : les ${num(n)} dossier${n > 1 ? 's' : ''} gratuit${n > 1 ? 's' : ''} seront effacés.` : 'Sans inscription, il peut aussi être supprimé définitivement.'}</p>
    <div class="row"><button type="button" class="btn ${x.suspended ? 'ok' : 'ghost'}" data-a="fm64Hide" data-id="${x.id}" data-on="${x.suspended ? 0 : 1}">${x.suspended ? 'Remettre en ligne' : 'Masquer le formulaire'}</button>${paid ? '' : `<button type="button" class="btn danger" data-a="fm64Del" data-id="${x.id}">${ic('trash')} Supprimer définitivement</button>`}</div></div></div>`;
}

F.fm64Save = async (f, form) => {
  const id = form.dataset.id, reason = (f.get('reason') || '').trim();
  if (reason.length < 4) throw new Error('Indiquez le motif de la modification (4 caractères minimum).');
  UI.mot49[id] = reason;
  const p = { title: (f.get('title') || '').trim(), org_name: (f.get('org_name') || '').trim(), description: f.get('description') || '',
    starts_at: ac49Iso(f.get('starts')), ends_at: ac49Iso(f.get('ends')), price: f.get('price') || '0', max_applicants: f.get('max_applicants') || '' };
  const im = await ad64Img(f, 'cover_url'); if (im !== undefined) p.cover_url = im;
  await rpc2('admin_form_save', { p_id: id, p, p_reason: reason });
  toast('Formulaire modifié. L\'organisateur est prévenu.'); await render();
};

const fm64Find = id => (window.__fm64 || []).find(x => x.id === id) || (window.__fm64x && window.__fm64x.id === id ? window.__fm64x : {});
Object.assign(A, {
  fm64Hide(el) {
    const on = el.dataset.on === '1', id = el.dataset.id, k = fm64Find(id);
    askReason(on ? `Masquer « ${k.title || 'ce formulaire'} » ?` : `Remettre « ${k.title || 'ce formulaire'} » en ligne ?`, m => act(async () => {
      await rpc2('admin_form_hide', { p_id: id, p_hide: on, p_reason: m }); XC = null;
    }, on ? 'Formulaire masqué : il n\'apparaît plus sur le site.' : 'Formulaire remis en ligne.'));
  },
  fm64Del(el) {
    const id = el.dataset.id, k = fm64Find(id);
    if (+k.paid) return modal(`<h2>Suppression impossible</h2><p>« ${esc(k.title || '')} » a des inscriptions payées (${num(k.paid)}). Pour garder la trace de l'argent, il ne peut pas être supprimé.</p><p class="sm mut">Utilisez « Masquer » : le formulaire disparaît du site.</p><div class="row"><button type="button" class="btn" data-a="close">Compris</button></div>`);
    askReason(`Supprimer définitivement « ${k.title || 'ce formulaire'} »${+k.count ? ` et ses ${num(k.count)} dossier(s) gratuit(s)` : ''} ? Cette action est irréversible.`, m => act(async () => {
      await rpc2('admin_form_delete', { p_id: id, p_reason: m }); XC = null;
      if (/^#\/admin\/inscriptions\/./.test(hash49())) history.replaceState(history.state, '', location.pathname + location.search + '#/admin/inscriptions');
    }, 'Formulaire supprimé.'));
  }
});

/* =====================================================================
   3. ORGANISATEUR : RETIRER UN ÉVÉNEMENT DE SA LISTE
   ===================================================================== */
const _evDel64 = F.evDel41;
F.evDel41 = async (f, form) => {
  try { return await _evDel64(f, form); }
  catch (e) {
    if (!/payée|payées/i.test(e.message || '')) throw e;
    const id = form.dataset.id, name = (form.querySelector('h2') || {}).textContent || '';
    $('#dlg').close();
    modal(`<div class="stack"><h2 style="margin:0">Suppression impossible</h2>
      <p class="sm" style="margin:0">${esc(e.message)}</p>
      <div class="note sm">Vous pouvez quand même <b>retirer cet événement de votre liste</b> s'il est terminé, en brouillon ou annulé. Rien n'est effacé : les billets vendus, l'argent et l'historique sont gardés par FATIGLOBAL.</div>
      <div class="row"><button type="button" class="btn" data-a="evArch64" data-id="${esc(id)}">Retirer de ma liste</button><button type="button" class="btn ghost" data-a="close">Annuler</button></div></div>`);
    return undefined;
  }
};
A.evArch64 = el => {
  el.disabled = true;
  rpc2('org_archive_event', { p_event: el.dataset.id }).then(async () => {
    $('#dlg').close(); DATA = null; toast('Événement retiré de votre liste.'); await render();
  }).catch(e => {
    el.disabled = false;
    toast(ad64V45(e) && !/Seul|encore/.test(e.message) ? 'Cette option n\'est pas encore activée (base v45 à installer).' : e.message);
  });
};

if (typeof EN === 'object') Object.assign(EN, { 'Inscriptions': 'Registrations', 'Retirer de ma liste': 'Remove from my list', 'Suppression impossible': 'Cannot delete', 'Toutes les cagnottes': 'All pots', 'Toutes les inscriptions': 'All registrations' });

// boot() est désormais appelé par modules52.js.
