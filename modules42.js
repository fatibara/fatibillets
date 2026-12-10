'use strict';
/* FatiBillets — lot 53 : commissions.
   1. Accueil : section « Commissions » (votes, billets, postulations, cagnottes). Les pourcentages viennent TOUJOURS des
      taux généraux fixés dans Administration > Paramètres (ce qui est annoncé = ce qui est prélevé). Les textes, badges,
      l'ordre et l'affichage sont modifiables par l'administrateur général (site_settings.comm_showcase).
   2. Administration > Paramètres : taux promo par organisateur (billets, votes, cagnottes), avec date de fin facultative.
      Le taux promo ne vaut que pour les ventes faites pendant la promo (calcul dans la base, org_balance).
   3. Espace organisateur > Finances : rappel de la promo en cours.
   Nécessite la base v40 (supabase/schema_v40.sql) pour les promos et l'enregistrement des textes. Chargé après modules41.js. */

const CM42_KEYS = { votes: 'commission_votes', tickets: 'commission_tickets_online', applications: 'commission_applications', donations: 'commission_donations' };
const CM42_ICON = { votes: 'vote', tickets: 'ticket', applications: 'form', donations: 'heart' };
const CM42_DEF = {
  enabled: true, kicker: 'Tarifs', title: 'Des commissions réduites pour maximiser vos revenus',
  subtitle: 'Une seule plateforme pour vos événements, concours et collectes, avec des frais clairs et sans surprise.',
  cards: {
    votes: { show: true, order: 1, title: 'Votes en ligne', text: 'Système de vote sécurisé et transparent pour vos concours et élections.', badge: '', label: 'Frais' },
    tickets: { show: true, order: 2, title: 'Vente de billets', text: 'Billetterie digitale, contrôle d\'accès par QR code et gestion des participants.', badge: 'Populaire', label: 'Commission' },
    applications: { show: true, order: 3, title: 'Postulations', text: 'Inscriptions et dossiers de candidature simplifiés, sans papier.', badge: '', label: 'Frais' },
    donations: { show: true, order: 4, title: 'Cagnottes & dons', text: 'Collectez en toute sécurité avec une tarification transparente : seulement {taux} de frais, appliqués au moment du retrait.', badge: 'Seulement {taux} au retrait', label: 'Commission' }
  }
};
const CM42_SVC = { tickets: 'Billets', votes: 'Votes', donations: 'Cagnottes' };

// Réglages de la section, complétés par les valeurs par défaut (un champ vide reprend le texte par défaut).
function cm42Cfg() {
  const S = (DATA && DATA.site && DATA.site.comm_showcase) || {}, o = typeof S === 'object' && S ? S : {};
  const pick = (v, d) => typeof v === 'string' && v.trim() ? v.trim() : d;
  const cards = {};
  for (const k of Object.keys(CM42_DEF.cards)) {
    const d = CM42_DEF.cards[k], c = (o.cards && o.cards[k]) || {};
    cards[k] = { show: c.show !== false, order: +c.order || d.order, title: pick(c.title, d.title), text: pick(c.text, d.text),
      badge: typeof c.badge === 'string' ? c.badge.trim() : d.badge, label: pick(c.label, d.label) };
  }
  return { enabled: o.enabled !== false, kicker: pick(o.kicker, CM42_DEF.kicker), title: pick(o.title, CM42_DEF.title), subtitle: pick(o.subtitle, CM42_DEF.subtitle), cards };
}
const cm42Pct = r => (Math.round(r * 1000) / 10).toLocaleString('fr-FR') + ' %';
function cm42Rate(k) { const S = (DATA && DATA.settings) || {}, v = S[CM42_KEYS[k]]; return typeof v === 'number' ? v : null; }

function cm42Section() {
  const C = cm42Cfg(); if (!C.enabled) return '';
  const list = Object.keys(C.cards).map(k => ({ k, ...C.cards[k], rate: cm42Rate(k) })).filter(c => c.show && c.rate != null).sort((a, b) => a.order - b.order);
  if (!list.length) return '';
  const fill = (s, r) => esc(s).replace(/\{taux\}/g, cm42Pct(r));
  return `<section class="sec hm-sec cm42"><div class="wrap"><div class="cm42-h"><span class="hm-kicker">${esc(C.kicker)}</span><h2>${esc(C.title)}</h2><p class="mut">${esc(C.subtitle)}</p></div>
    <div class="cm42-g">${list.map(c => `<div class="cm42-c cm42-${c.k}${c.badge ? ' hl' : ''}">${c.badge ? `<span class="cm42-b">${fill(c.badge, c.rate)}</span>` : ''}
      <span class="cm42-i">${ic(CM42_ICON[c.k])}</span><b class="cm42-t">${esc(c.title)}</b><p class="cm42-x">${fill(c.text, c.rate)}</p>
      <div class="cm42-f"><small>${esc(c.label)}</small><strong>${cm42Pct(c.rate)}</strong></div></div>`).join('')}</div></div></section>`;
}

const _home42 = VIEWS[''];
VIEWS[''] = async (...args) => {
  const h = await _home42(...args);
  try {
    const s = cm42Section(); if (!s) return h;
    for (const m of ['<section class="sec" id="results-sec">', '<section class="sec hm-sec hm-warm">']) { const i = h.indexOf(m); if (i >= 0) return h.slice(0, i) + s + h.slice(i); }
    return h + s;
  } catch (e) { return h; }
};

/* ---------- Administration > Paramètres ---------- */
async function cm42AdminPromos() {
  try { return await rpc2('admin_promos'); } catch (e) { return { error: e.message }; }
}
function cm42PromoCard(P) {
  if (P.error) return `<div class="card pad stack"><h2>Taux promo par organisateur</h2><div class="note">${/pas encore activé|function|schema/i.test(P.error) ? 'Les taux promo ne sont pas encore activés : la base v40 doit être installée.' : esc(P.error)}</div></div>`;
  const orgs = P.orgs || [], promos = P.promos || [], act = promos.filter(p => p.active), old = promos.filter(p => !p.active).slice(0, 30);
  const row = p => `<tr><td><b>${esc(p.org || '')}</b><div class="xs mut">${esc(p.email || '')}</div></td><td>${CM42_SVC[p.service] || esc(p.service)}</td><td><b>${cm42Pct(+p.rate)}</b><div class="xs mut">général : ${cm42Rate(p.service) == null ? '—' : cm42Pct(cm42Rate(p.service))}</div></td>
    <td class="sm">du ${dFmt(ts(p.starts_at))}<br>${p.stopped_at ? 'arrêtée le ' + dFmt(ts(p.stopped_at)) : p.ends_at ? 'au ' + dFmt(ts(p.ends_at)) : 'sans date de fin'}</td><td class="sm">${esc(p.note || '')}</td>
    <td class="r">${p.active ? `<button class="btn s danger" data-a="promoStop42" data-id="${p.id}">Arrêter</button>` : badge(['Terminée', 'gray'])}</td></tr>`;
  return `<div class="card pad stack cm42-adm" id="promos42"><h2>Taux promo par organisateur</h2>
    <p class="sm mut" style="margin:0">Les taux généraux ci-dessus restent la règle. Ici, vous donnez à un organisateur un taux différent pour un service. Il ne s'applique qu'aux ventes faites <b>pendant</b> la promo ; à la date de fin (ou si vous l'arrêtez), le taux général revient tout seul. Une nouvelle promo sur le même service remplace l'ancienne.</p>
    ${orgs.length ? `<form class="stack" data-f="promo42"><div class="g2"><label class="f">Organisateur<select name="org" required><option value="">Choisir…</option>${orgs.map(o => `<option value="${o.id}">${esc(o.name || '')}${o.email && o.email !== o.name ? ' — ' + esc(o.email) : ''}</option>`).join('')}</select></label>
      <label class="f">Service<select name="service" required>${Object.entries(CM42_SVC).map(([k, l]) => `<option value="${k}">${l} (général : ${cm42Rate(k) == null ? 'non fixé' : cm42Pct(cm42Rate(k))})</option>`).join('')}</select></label>
      <label class="f">Taux promo (%)<input name="rate" type="number" min="0" max="50" step="0.1" required placeholder="Ex. 2"></label>
      <label class="f">Date de fin (facultatif)<input name="ends" type="date"></label></div>
      <label class="f">Motif (journalisé)<input name="reason" required minlength="4" placeholder="Ex. Lancement — partenariat du …"></label><div><button class="btn">Donner ce taux promo</button></div></form>` : '<p class="sm mut">Aucun organisateur pour le moment.</p>'}
    <h3 style="margin:8px 0 0">Promos en cours (${act.length})</h3>${act.length ? `<div class="tw"><table><tr><th>Organisateur</th><th>Service</th><th>Taux</th><th>Période</th><th>Motif</th><th></th></tr>${act.map(row).join('')}</table></div>` : '<p class="sm mut" style="margin:0">Aucune promo en cours.</p>'}
    ${old.length ? `<details><summary class="sm">Promos terminées (${old.length})</summary><div class="tw"><table><tr><th>Organisateur</th><th>Service</th><th>Taux</th><th>Période</th><th>Motif</th><th></th></tr>${old.map(row).join('')}</table></div></details>` : ''}</div>`;
}
function cm42ShowcaseCard() {
  const C = cm42Cfg(), S = (DATA && DATA.site && DATA.site.comm_showcase) || {}, raw = (S.cards) || {};
  const v = (k, f) => { const c = raw[k] || {}; return typeof c[f] === 'string' ? c[f] : ''; };
  return `<form class="card pad stack cm42-adm" data-f="showcase42"><h2>Section « Commissions » de l'accueil</h2>
    <p class="sm mut" style="margin:0">Les pourcentages affichés sont <b>toujours</b> les taux généraux ci-dessus (jamais les taux promo). Laissez un champ vide pour garder le texte par défaut. Écrivez <b>{taux}</b> dans un texte ou un badge pour y afficher le pourcentage.</p>
    <label class="cm42-ck"><input type="checkbox" name="enabled" ${C.enabled ? 'checked' : ''}> Afficher la section sur l'accueil</label>
    <div class="g2"><label class="f">Petit titre<input name="kicker" maxlength="40" value="${esc(S.kicker || '')}" placeholder="${esc(CM42_DEF.kicker)}"></label>
    <label class="f">Titre<input name="title" maxlength="120" value="${esc(S.title || '')}" placeholder="${esc(CM42_DEF.title)}"></label></div>
    <label class="f">Sous-titre<input name="subtitle" maxlength="300" value="${esc(S.subtitle || '')}" placeholder="${esc(CM42_DEF.subtitle)}"></label>
    <div class="cm42-ed">${Object.keys(CM42_DEF.cards).map(k => { const d = CM42_DEF.cards[k], c = C.cards[k], r = cm42Rate(k); return `<fieldset class="cm42-fs"><legend>${ic(CM42_ICON[k])} ${esc(d.title)} — ${r == null ? '<span class="mut">taux non fixé : carte cachée</span>' : cm42Pct(r)}</legend>
      <div class="row between"><label class="cm42-ck"><input type="checkbox" name="${k}_show" ${c.show ? 'checked' : ''}> Afficher</label><label class="f cm42-ord">Position<input name="${k}_order" type="number" min="1" max="9" value="${c.order}"></label></div>
      <label class="f">Titre<input name="${k}_title" maxlength="60" value="${esc(v(k, 'title'))}" placeholder="${esc(d.title)}"></label>
      <label class="f">Texte<textarea name="${k}_text" rows="2" maxlength="300" placeholder="${esc(d.text)}">${esc(v(k, 'text'))}</textarea></label>
      <div class="g2"><label class="f">Badge (vide = aucun)<input name="${k}_badge" maxlength="40" value="${esc(typeof (raw[k] || {}).badge === 'string' ? raw[k].badge : d.badge)}"></label>
      <label class="f">Mot devant le taux<input name="${k}_label" maxlength="20" value="${esc(v(k, 'label'))}" placeholder="${esc(d.label)}"></label></div></fieldset>`; }).join('')}</div>
    <label class="f">Motif (journalisé)<input name="reason" required minlength="4" placeholder="Ex. Campagne de lancement"></label>
    <div class="row"><button class="btn">Enregistrer la section</button><a class="btn ghost" href="#/" target="_blank" rel="noopener">Voir l'accueil</a></div></form>`;
}

const _param42 = ADMIN_R.parametres;
ADMIN_R.parametres = async (...args) => {
  const [h, P] = await Promise.all([_param42(...args), cm42AdminPromos()]);
  return `${h}<div class="stack" style="margin-top:16px">${cm42PromoCard(P)}${cm42ShowcaseCard()}</div>`;
};

F.promo42 = async f => {
  const rate = +f.get('rate'), ends = f.get('ends');
  if (!f.get('org')) throw new Error('Choisissez un organisateur.');
  if (!(rate >= 0 && rate <= 50)) throw new Error('Taux invalide (entre 0 et 50 %).');
  try {
    await rpc2('admin_set_promo', { p_org: f.get('org'), p_service: f.get('service'), p_rate: Math.round(rate * 100) / 10000,
      p_ends: ends ? new Date(ends + 'T23:59:59Z').toISOString() : null, p_note: f.get('reason') });
  } catch (e) { throw new Error(/pas encore activé|function|schema/i.test(e.message) && !/Réservé|invalide|obligatoire|introuvable|futur/.test(e.message) ? 'Les taux promo ne sont pas encore activés : la base v40 doit être installée.' : e.message); }
  XC = null; toast('Taux promo enregistré.'); await render();
};
A.promoStop42 = el => {
  modal(`<form class="stack" data-f="promoStop42" data-id="${esc(el.dataset.id)}"><h2 style="margin:0">Arrêter cette promo ?</h2>
    <p class="sm" style="margin:0">Les ventes faites pendant la promo gardent le taux promo. Les prochaines ventes repasseront au taux général.</p>
    <label class="f">Motif (journalisé)<input name="reason" required minlength="4"></label>
    <div class="row"><button class="btn danger">Arrêter la promo</button><button type="button" class="btn ghost" data-a="close">Annuler</button></div></form>`);
};
F.promoStop42 = async (f, form) => {
  await rpc2('admin_stop_promo', { p_id: form.dataset.id, p_reason: f.get('reason') });
  $('#dlg').close(); XC = null; toast('Promo arrêtée.'); await render();
};
F.showcase42 = async f => {
  const cards = {};
  for (const k of Object.keys(CM42_DEF.cards)) cards[k] = { show: f.get(k + '_show') === 'on', order: +f.get(k + '_order') || CM42_DEF.cards[k].order,
    title: f.get(k + '_title') || '', text: f.get(k + '_text') || '', badge: f.get(k + '_badge') || '', label: f.get(k + '_label') || '' };
  const value = { enabled: f.get('enabled') === 'on', kicker: f.get('kicker') || '', title: f.get('title') || '', subtitle: f.get('subtitle') || '', cards };
  try { await rpc2('set_comm_showcase', { p_value: value, p_reason: f.get('reason') }); }
  catch (e) { throw new Error(/pas encore activé|function|schema/i.test(e.message) && !/Réservé|obligatoire|invalide/.test(e.message) ? 'L\'enregistrement n\'est pas encore activé : la base v40 doit être installée.' : e.message); }
  DATA = null; toast('Section Commissions enregistrée.'); await render();
};

/* ---------- Espace organisateur > Finances : promo en cours ---------- */
const _fin42 = ORG_R.finances;
ORG_R.finances = async (...args) => {
  const h = await _fin42(...args);
  try {
    const b = (await extras()).balance || {}, P = Array.isArray(b.promos) ? b.promos : [];
    if (!P.length) return h;
    const note = `<div class="note cm42-promo">${ic('star') || ''} <b>Taux promo FATIGLOBAL en cours :</b> ${P.map(p => `${CM42_SVC[p.service] || esc(p.service)} <b>${cm42Pct(+p.rate)}</b>${p.ends_at ? ' (jusqu\'au ' + dFmt(ts(p.ends_at)) + ')' : ''}`).join(' · ')} — il s'applique à vos ventes faites pendant la promo ; la commission ci-dessous en tient compte.</div>`;
    const i = h.indexOf('<div class="kpis">');
    return i >= 0 ? h.slice(0, i) + note + h.slice(i) : note + h;
  } catch (e) { return h; }
};

// boot() est désormais appelé par modules43.js.
