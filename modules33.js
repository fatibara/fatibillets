/* =====================================================================
   FatiBillets — modules33.js (lot 43)
   Colis : e-mails de suivi (base v28 + fonction send-email mise à jour)
   - formulaire « Enregistrer un colis » : e-mails de l'expéditeur et du
     destinataire (facultatifs) ;
   - liste des colis : bouton « E-mail » pour ajouter ou corriger les
     adresses d'un colis déjà enregistré ;
   - lien de suivi #/colis/CODE : le code est déjà rempli.
   ===================================================================== */
const pc33Mail = '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$';
const _car33 = VIEWS.transporteur;
VIEWS.transporteur = async p => {
  let h = await _car33(p);
  if ((p[1] || '') !== 'colis' || !/data-f="parcel"/.test(h)) return h;
  // Champs e-mail juste après les téléphones.
  h = h.replace(/(<label class="f">Téléphone expéditeur<input name="sender_phone"[^>]*><\/label>)/, `$1<label class="f">E-mail expéditeur <span class="xs mut">(facultatif)</span><input name="sender_email" type="email" inputmode="email" autocomplete="off" placeholder="pour recevoir le suivi"></label>`)
    .replace(/(<label class="f">Téléphone destinataire<input name="recipient_phone"[^>]*><\/label>)/, `$1<label class="f">E-mail destinataire <span class="xs mut">(facultatif)</span><input name="recipient_email" type="email" inputmode="email" autocomplete="off" placeholder="pour recevoir le suivi"></label>`)
    .replace('<div><button class="btn">Enregistrer le colis</button></div>', '<p class="xs mut" style="margin:0">Avec un e-mail, la personne reçoit automatiquement un message à chaque étape : enregistré, en route, arrivé, livré ou annulé.</p><div><button class="btn">Enregistrer le colis</button></div>');
  // Bouton « E-mail » sur chaque colis de la liste.
  const P = (window.__car && window.__car.parcels) || [];
  const by = Object.fromEntries(P.map(x => [x.code, x]));
  h = h.replace(/<tr><td class="tk-code">([^<]+)<\/td>([\s\S]*?)<td class="r">([\s\S]*?)<\/td><\/tr>/g, (m, code, mid, act) => {
    const x = by[code.replace(/&amp;/g, '&')] || {}, has = x.sender_email || x.recipient_email;
    return `<tr><td class="tk-code">${code}${has ? '<div class="xs mut" title="Suivi par e-mail activé">✉ suivi par e-mail</div>' : ''}</td>${mid}<td class="r nowrap">${act} <button type="button" class="btn s ghost" data-a="pc33Mail" data-code="${code}">${has ? 'E-mail ✓' : 'E-mail'}</button></td></tr>`;
  });
  return h;
};
// La liste des colis vient du tableau de bord transporteur (window.__car n'est rempli que par certains onglets).
const _car33b = VIEWS.transporteur;
VIEWS.transporteur = async p => {
  if ((p[1] || '') === 'colis' && ME && role() === 'transporteur') { try { window.__car = await rpc2('carrier_dashboard'); } catch (e) { /* liste sans e-mails */ } }
  return _car33b(p);
};
F.parcel = async (f, form) => {
  const keys = ['sender_name', 'sender_phone', 'sender_email', 'recipient_name', 'recipient_phone', 'recipient_email', 'from_city', 'to_city', 'description', 'weight_kg', 'price', 'trip_id'];
  const p = Object.fromEntries(keys.map(k => [k, (f.get(k) || '').toString().trim()]));
  for (const k of ['sender_email', 'recipient_email']) if (p[k] && !new RegExp(pc33Mail).test(p[k])) throw new Error(k === 'sender_email' ? 'E-mail de l\'expéditeur invalide.' : 'E-mail du destinataire invalide.');
  const code = await rpc2('save_parcel', { p });
  form.reset();
  modal(`<h2>Colis enregistré</h2><p>Code à remettre à l'expéditeur :</p><p class="tk-code" style="font-size:1.4rem;color:var(--o-d)">${esc(code)}</p><div style="width:140px">${qrSvg(code)}</div>${p.sender_email || p.recipient_email ? `<p class="sm" style="margin:10px 0 0">✉ Un e-mail de confirmation part vers ${esc([p.sender_email, p.recipient_email].filter(Boolean).join(' et '))}, puis à chaque changement de statut.</p>` : ''}<div class="row" style="margin-top:12px"><button class="btn" data-a="print">Imprimer l'étiquette</button><button class="btn ghost" data-a="close">Fermer</button></div>`);
  await render();
};
A.pc33Mail = el => {
  const code = el.dataset.code, x = ((window.__car && window.__car.parcels) || []).find(y => y.code === code) || {};
  modal(`<h2>Suivi par e-mail</h2><p class="sm mut">Colis <b class="tk-code">${esc(code)}</b> · ${esc(x.from_city || '')} → ${esc(x.to_city || '')}. Les personnes indiquées recevront un e-mail à chaque prochain changement de statut.</p>
    <form class="stack" data-f="pc33Mail" data-code="${esc(code)}"><label class="f">E-mail expéditeur (${esc(x.sender_name || '')})<input name="se" type="email" value="${esc(x.sender_email || '')}"></label><label class="f">E-mail destinataire (${esc(x.recipient_name || '')})<input name="re" type="email" value="${esc(x.recipient_email || '')}"></label>
    <div class="row"><button class="btn">Enregistrer</button><button type="button" class="btn ghost" data-a="close">Annuler</button></div><p class="xs mut" style="margin:0">Laissez un champ vide pour ne plus envoyer d'e-mail à cette personne.</p></form>`);
};
F.pc33Mail = async (f, form) => {
  const se = (f.get('se') || '').trim(), re = (f.get('re') || '').trim(), rx = new RegExp(pc33Mail);
  if (se && !rx.test(se)) throw new Error('E-mail de l\'expéditeur invalide.');
  if (re && !rx.test(re)) throw new Error('E-mail du destinataire invalide.');
  await rpc2('set_parcel_emails', { p_code: form.dataset.code, p_sender_email: se || null, p_recipient_email: re || null });
  closeModal(); toast('E-mails du colis enregistrés.'); await render();
};
// Lien de suivi direct : #/colis/COL-XXXX remplit le code.
const _colis33 = VIEWS.colis;
VIEWS.colis = async p => {
  const h = await _colis33(p), code = (p[1] || '').toUpperCase().replace(/[^A-Z0-9-]/g, '');
  return code && !UI.parcel ? h.replace(/(<input name="code"[^>]*value=")(")/, `$1${esc(code)}$2`) : h;
};

// boot() est désormais appelé par modules34.js.
