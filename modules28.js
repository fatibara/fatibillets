/* FatiBillets — modules28.js
   1. Statistiques d'un événement : graphiques (ventes par jour, catégories, canaux, entrées), lisibles sur téléphone et ordinateur.
   2. Billets physiques : l'organisateur réserve une partie des places pour la vente sur papier (lots), les imprime
      avec son modèle (souche, bracelet, badge…) puis les découpe. Historique de chaque lot.
   3. Centre d'aide : public « Transport ».
   Nécessite schema_v27.sql pour les billets physiques et le public « Transport » (sinon un message l'indique). */

const ST28_CHAN = { en_ligne: 'En ligne', vendeur: 'Guichet', guichet: 'Guichet', physique: 'Physique' };
const st28Chan = c => ST28_CHAN[c] || c || '—';
const st28Day = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

/* ---------- 1. graphiques ---------- */
function st28Charts(S) {
  const cur = S.event.currency, P = (S.participants || []).filter(k => k.status !== 'rembourse');
  // Ventes par jour (les lots physiques sont exclus : leur création n'est pas une vente).
  const sales = P.filter(k => k.channel !== 'physique');
  const today = st28Day(Date.now()), first = sales.length ? Math.min(...sales.map(k => st28Day(ts(k.created_at)))) : today;
  const lastSale = sales.length ? Math.max(...sales.map(k => st28Day(ts(k.created_at)))) : today;
  const end = Math.min(today, Math.max(lastSale, first)), start = Math.max(first, end - 29 * DAY);
  const days = []; for (let t = start; t <= end; t += DAY) days.push({ t, n: 0, a: 0, on: 0, gu: 0 });
  const idx = new Map(days.map((d, i) => [d.t, i]));
  for (const k of sales) { const i = idx.get(st28Day(ts(k.created_at))); if (i == null) continue; const d = days[i]; d.n++; d.a += +k.price || 0; if (k.channel === 'en_ligne') d.on++; else d.gu++; }
  const maxN = Math.max(1, ...days.map(d => d.n)), totN = days.reduce((a, d) => a + d.n, 0), totA = days.reduce((a, d) => a + d.a, 0);
  const best = days.reduce((b, d) => (d.n > b.n ? d : b), days[0] || { n: 0 });
  const step = Math.max(1, Math.ceil(days.length / 7));
  const bars = days.map((d, i) => `<div class="es28-col" title="${esc(dFmt(d.t))} : ${d.n} billet(s) · ${esc(money(d.a, cur))}"><div class="es28-stack" style="height:${d.n ? Math.max(3, d.n / maxN * 100) : 0}%">${d.gu ? `<i class="es28-gu" style="flex:${d.gu}"></i>` : ''}${d.on ? `<i class="es28-on" style="flex:${d.on}"></i>` : ''}</div><small>${i % step === 0 || i === days.length - 1 ? esc(new Date(d.t).toLocaleDateString(LOC(), { day: 'numeric', month: 'short' })) : ''}</small></div>`).join('');
  // Catégories (toutes dates confondues, par nom).
  const byTier = new Map();
  for (const d of S.dates) for (const t of d.tiers) { const x = byTier.get(t.name) || { name: t.name, quota: 0, sold: 0, scanned: 0, revenue: 0 }; x.quota += +t.quota; x.sold += +t.sold; x.scanned += +t.scanned; x.revenue += +t.revenue; byTier.set(t.name, x); }
  const physByTier = {}; for (const k of P) if (k.channel === 'physique') physByTier[k.tier] = (physByTier[k.tier] || 0) + 1;
  const tierRows = [...byTier.values()].map(x => {
    const ph = Math.min(physByTier[x.name] || 0, x.sold), so = x.sold - ph, q = Math.max(1, x.quota), pct = Math.round(x.sold / q * 100);
    return `<div class="es28-tier"><div class="es28-tl"><b>${esc(x.name)}</b><span>${num(x.sold)} / ${num(x.quota)} · ${pct} %</span></div><div class="es28-track"><i class="es28-on" style="width:${so / q * 100}%"></i><i class="es28-ph" style="width:${ph / q * 100}%"></i></div><small>${money(x.revenue, cur)}${ph ? ` · dont ${num(ph)} physique(s)` : ''}</small></div>`;
  }).join('') || '<p class="sm mut">Aucune catégorie.</p>';
  // Canaux.
  const ch = { en_ligne: 0, guichet: 0, physique: 0 }; for (const k of P) { if (k.channel === 'en_ligne') ch.en_ligne++; else if (k.channel === 'physique') ch.physique++; else ch.guichet++; }
  const chT = ch.en_ligne + ch.guichet + ch.physique, a1 = chT ? ch.en_ligne / chT * 360 : 0, a2 = chT ? a1 + ch.guichet / chT * 360 : 0;
  const donut = chT ? `conic-gradient(var(--o) 0 ${a1}deg, var(--blue) ${a1}deg ${a2}deg, #9A8E84 ${a2}deg 360deg)` : 'conic-gradient(var(--line) 0 360deg)';
  const scanned = P.filter(k => k.status === 'utilise').length, sc = P.length ? Math.round(scanned / P.length * 100) : 0;
  return `<div class="es28">
  <div class="card pad es28-card es28-wide"><div class="es28-h"><div><h3>Ventes par jour</h3><p>${days.length > 1 ? `Du ${esc(dFmt(start))} au ${esc(dFmt(end))}` : esc(dFmt(end))}</p></div><div class="es28-sum"><b>${num(totN)}</b><span>billet(s) · ${esc(money(totA, cur))}</span></div></div>
    ${totN ? `<div class="es28-bars" style="--n:${days.length}">${bars}</div>` : '<div class="es28-empty">Aucune vente sur cette période pour le moment.</div>'}
    <div class="es28-leg"><span><i class="es28-on"></i>En ligne</span><span><i class="es28-gu"></i>Guichet</span>${best && best.n ? `<span class="es28-best">Meilleur jour : ${esc(dFmt(best.t))} (${num(best.n)})</span>` : ''}</div></div>
  <div class="card pad es28-card"><div class="es28-h"><div><h3>Par catégorie</h3><p>Billets vendus sur les places disponibles</p></div></div>${tierRows}<div class="es28-leg"><span><i class="es28-on"></i>Vendus</span><span><i class="es28-ph"></i>Physiques</span><span><i class="es28-free"></i>Restant</span></div></div>
  <div class="card pad es28-card"><div class="es28-h"><div><h3>Canaux de vente</h3><p>Répartition des billets émis</p></div></div>
    <div class="es28-dn"><div class="es28-donut" style="background:${donut}"><span><b>${num(chT)}</b><small>billets</small></span></div>
    <div class="es28-dl">${[['en_ligne', 'En ligne', 'var(--o)'], ['guichet', 'Guichet', 'var(--blue)'], ['physique', 'Physique', '#9A8E84']].map(([k, l, c]) => `<div><i style="background:${c}"></i><span>${l}</span><b>${num(ch[k])}</b><small>${chT ? Math.round(ch[k] / chT * 100) : 0} %</small></div>`).join('')}</div></div>
    <div class="es28-scan"><div class="es28-tl"><b>Entrées scannées</b><span>${num(scanned)} / ${num(P.length)} · ${sc} %</span></div><div class="es28-track"><i class="es28-ok" style="width:${sc}%"></i></div></div></div>
  </div>`;
}

/* ---------- 2. billets physiques (organisateur) ---------- */
async function bt28Section(id) {
  let B;
  try { B = await rpc2('org_ticket_batches', { p_event: id }); }
  catch (e) { return `<div class="card pad"><h2 style="margin:0 0 6px">Billets physiques</h2><p class="sm mut" style="margin:0">${esc(e.message)}</p></div>`; }
  window.__bt28 = B;
  const cur = (window.__statsEv && window.__statsEv.currency) || 'GNF';
  const sellable = B.tiers.filter(t => !t.ended && !t.seating && +t.available > 0);
  const rows = B.tiers.map(t => { const q = Math.max(1, +t.quota); return `<tr><td><b>${esc(t.name)}</b><div class="xs mut">${dFmt(t.date)}</div></td><td class="n">${num(t.quota)}</td><td class="n">${num(t.online)}</td><td class="n">${num(t.counter)}</td><td class="n"><b>${num(t.physical)}</b></td><td class="n">${num(t.available)}</td><td style="min-width:120px"><div class="es28-track sm"><i class="es28-on" style="width:${(+t.online + +t.counter) / q * 100}%"></i><i class="es28-ph" style="width:${+t.physical / q * 100}%"></i></div></td></tr>`; }).join('');
  const actL = { creation: 'Création', impression: 'Impression', annulation: 'Annulation des non utilisés' };
  const hist = B.batches.map(b => `<div class="bt28-b">
    <div class="bt28-bh"><div><b>Lot ${b.number}${b.label ? ' · ' + esc(b.label) : ''}</b><div class="xs mut">${esc(b.tier)} · ${dFmt(b.date)} · créé le ${dtFmt(b.created_at)}</div></div>
      <div class="bt28-nums"><span><b>${num(b.qty)}</b><small>billets</small></span><span><b>${num(b.used)}</b><small>utilisés</small></span><span><b>${num(b.valid)}</b><small>valables</small></span>${b.cancelled ? `<span><b>${num(b.cancelled)}</b><small>annulés</small></span>` : ''}</div></div>
    <div class="bt28-bf"><span class="xs mut">Valeur faciale : ${money(b.face_price, cur)} × ${num(b.qty)} = <b>${money(b.face_price * b.qty, cur)}</b> · ${b.printed ? `imprimé ${b.printed} fois (dernière : ${dtFmt(b.last_printed_at)})` : 'jamais imprimé'}</span>
      <div class="row"><a class="btn s" href="#/org/impression/${id}/${b.id}">Imprimer / PDF</a>${+b.valid ? `<button class="btn s ghost danger" data-a="bt28Cancel" data-id="${b.id}" data-n="${b.valid}" data-l="${b.number}">Annuler les non utilisés</button>` : ''}</div></div>
    <details class="bt28-log"><summary>Historique (${b.log.length})</summary>${b.log.map(l => `<div><span>${dtFmt(l.at)}</span><b>${esc(actL[l.action] || l.action)}</b><span>${l.qty != null ? num(l.qty) + ' billet(s)' : ''}${l.note ? ' · ' + esc(l.note) : ''}${l.by ? ' · ' + esc(l.by) : ''}</span></div>`).join('')}</details></div>`).join('');
  return `<div class="card pad stack" id="bt28"><div class="row between"><div><h2 style="margin:0">Billets physiques</h2><p class="sm mut" style="margin:4px 0 0">Réservez une partie des places pour les vendre sur papier. Exemple : 500 places, un lot de 200 billets physiques → il reste 300 places en ligne. Chaque billet a son QR code et passe au contrôle comme un billet en ligne.</p></div></div>
    <div class="tw"><table><tr><th>Catégorie</th><th class="n">Places</th><th class="n">En ligne</th><th class="n">Guichet</th><th class="n">Physiques</th><th class="n">Disponibles</th><th>Partage</th></tr>${rows || '<tr><td colspan="7" class="mut">Aucune catégorie.</td></tr>'}</table></div>
    ${sellable.length ? `<form class="bt28-form" data-f="bt28New" data-ev="${id}"><label class="f">Catégorie<select name="tier" required>${sellable.map(t => `<option value="${t.id}" data-max="${Math.min(500, +t.available)}">${esc(t.name)} · ${dFmt(t.date)} — ${num(t.available)} disponible(s)</option>`).join('')}</select></label>
      <label class="f">Nombre de billets<input name="qty" type="number" min="1" max="500" required placeholder="ex. 200"></label><label class="f">Nom du lot (facultatif)<input name="label" maxlength="60" placeholder="ex. Point de vente Kaloum"></label><button class="btn">Créer le lot</button></form>
      <p class="xs mut" style="margin:0">500 billets maximum par lot. Les catégories à plan de salle ne peuvent pas encore être vendues en physique. L'argent des billets physiques est encaissé par vous : il n'entre pas dans les recettes en ligne.</p>` : '<p class="sm mut" style="margin:0">Aucune place disponible pour créer un lot (catégories complètes, terminées ou à plan de salle).</p>'}
    <h3 style="margin:8px 0 0">Historique des lots (${B.batches.length})</h3>${hist || '<p class="sm mut" style="margin:0">Aucun lot créé pour le moment.</p>'}</div>`;
}

/* ---------- page Statistiques ---------- */
async function st28View(id, isAdmin) {
  const S = await rpc2('event_stats', { p_event: id }), cur = S.event.currency; window.__parts = S.participants; window.__statsEv = S.event;
  const T = S.dates.flatMap(d => d.tiers), sold = T.reduce((a, t) => a + +t.sold, 0), rev = T.reduce((a, t) => a + +t.revenue, 0), scanned = T.reduce((a, t) => a + +t.scanned, 0), quota = T.reduce((a, t) => a + +t.quota, 0);
  const phys = S.participants.filter(k => k.channel === 'physique' && k.status !== 'rembourse').length;
  const chanK = S.channels.filter(c => c.channel !== 'physique').map(c => `<div class="kpi"><small>Commandes ${esc(st28Chan(c.channel))}</small><b>${num(c.orders)} · ${money(c.amount, cur)}</b></div>`).join('');
  return `<div class="stack"><div class="row between"><h2 style="margin:0">${esc(S.event.name)}</h2><div class="row">${isAdmin ? '' : `<a class="btn s" href="#/org/impression/${id}">Imprimer billets et bracelets</a><button class="btn s ghost" data-a="bt28Go">Billets physiques</button><a class="btn s ghost" href="#/org/modifier/${id}">Modifier</a>`}</div></div>
  <div class="kpis"><div class="kpi hot"><small>Recettes</small><b>${money(rev, cur)}</b></div><div class="kpi"><small>Billets vendus</small><b>${num(sold)} / ${num(quota)}</b></div><div class="kpi"><small>Taux de remplissage</small><b>${quota ? Math.round(sold / quota * 100) : 0} %</b></div><div class="kpi"><small>Entrées scannées</small><b>${num(scanned)}</b></div>${phys ? `<div class="kpi"><small>Billets physiques</small><b>${num(phys)}</b></div>` : ''}${chanK}</div>
  ${st28Charts(S)}
  ${S.dates.map(d => `<div class="card pad"><h3>${dFmt(d.start)} · ${hFmt(d.start)}</h3><div class="tw"><table><tr><th>Catégorie</th><th class="n">Prix</th><th class="n">Places</th><th class="n">Vendus</th><th class="n">Scannés</th><th class="n">Remboursés / annulés</th><th class="n">Disponibles</th><th class="n">Recettes</th><th style="min-width:110px">Remplissage</th></tr>${d.tiers.map(t => `<tr><td><b>${esc(t.name)}</b></td><td class="n">${t.promo != null && +t.promo < +t.price ? `<s class="mut">${money(t.price, cur)}</s> ${money(t.promo, cur)}` : money(t.price, cur)}</td><td class="n">${num(t.quota)}</td><td class="n">${num(t.sold)}</td><td class="n">${num(t.scanned)}</td><td class="n">${num(t.refunded)}</td><td class="n">${num(t.available)}</td><td class="n"><b>${money(t.revenue, cur)}</b></td><td><div class="bar"><i style="width:${t.quota ? Math.min(100, t.sold / t.quota * 100) : 0}%"></i></div></td></tr>`).join('')}</table></div></div>`).join('')}
  ${isAdmin ? '' : await bt28Section(id)}
  <div class="card pad"><div class="row between"><h2 style="margin:0">Participants (${S.participants.length})</h2><div class="row"><input class="in" style="max-width:260px;margin:0" data-i="pq" placeholder="Nom, code, téléphone…"><button class="btn s ghost" data-a="csvParts">Exporter (Excel/CSV)</button></div></div>${S.participants.length ? `<div class="tw"><table><tr><th>Code</th><th>Titulaire</th><th>Catégorie</th><th>Date</th><th>Contact</th><th>Canal</th><th>Statut</th></tr>${S.participants.map(k => `<tr data-row="${esc(norm([k.code, k.holder, k.phone, k.email, k.tier, st28Chan(k.channel)].join(' ')))}"><td class="tk-code">${esc(k.code)}</td><td>${esc(k.holder || (k.channel === 'physique' ? 'Billet au porteur' : ''))}</td><td>${esc(k.tier)}${k.seat ? `<div class="xs mut">Place ${esc(k.seat)}</div>` : ''}</td><td class="sm nowrap">${dFmt(k.date)}</td><td class="xs">${esc(k.phone && k.phone !== '—' ? k.phone : '')}<br>${esc(k.email || '')}</td><td class="sm">${esc(st28Chan(k.channel))}</td><td>${k.channel === 'physique' && k.status === 'rembourse' ? badge(['Annulé', 'gray']) : badge(tkBadge(k.status))}${k.scanned_at ? `<div class="xs mut">${dtFmt(k.scanned_at)}</div>` : ''}</td></tr>`).join('')}</table></div>` : '<p class="mut sm">Aucun billet émis.</p>'}<p class="xs mut">Les coordonnées des participants ne doivent servir qu'à l'organisation de l'événement.</p></div></div>`;
}
ORG_R.stats = async () => `<div class="wrap sec" style="padding-top:22px">${await st28View(location.hash.split('/')[3], false)}</div>`;
ADMIN_R.stats = async () => st28View(location.hash.split('/')[3], true);

/* ---------- impression d'un lot : #/org/impression/<événement>/<lot> ---------- */
const _impr28 = ORG_R.impression;
ORG_R.impression = async (...args) => {
  const seg = location.hash.split('/'), ev = seg[3], batch = /^[0-9a-f-]{36}$/i.test(seg[4] || '') ? seg[4] : null;
  if (!batch) { UI.pdBatch = null; return _impr28(...args); }
  const L = await rpc2('batch_tickets', { p_batch: batch }), b = ((window.__bt28 && window.__bt28.batches) || []).find(x => x.id === batch);
  let h = await _impr28(...args);
  window.__parts = L; UI.pdBatch = batch; UI.pdBatchN = b ? b.number : '';
  setTimeout(pdPreview, 60);
  h = h.replace(/(<h2 style="margin:0">Impression — )([^<]*)(<\/h2>)/, (m, a, n, c) => `${a}${n} · lot ${esc(String(UI.pdBatchN || ''))}${c}`)
    .replace(/<a class="btn s ghost" href="#\/org\/stats\/[^"]*">Statistiques<\/a>/, `<a class="btn s ghost" href="#/org/stats/${ev}">Retour aux billets physiques</a>`);
  return `<div class="wrap" style="padding-top:16px"><div class="note">Impression du <b>lot ${esc(String(UI.pdBatchN || ''))}</b> : ${num(L.filter(k => k.status === 'valide').length)} billet(s) valable(s). Choisissez le format (ticket avec souche, bracelet, badge…), puis « Imprimer / PDF » et « Enregistrer au format PDF ». Découpez ensuite les billets en suivant les bords.</div></div>` + h;
};
const _pdPrint28 = A.pdPrint;
A.pdPrint = function (...args) {
  const r = _pdPrint28.apply(this, args);
  if (UI.pdBatch && /^#\/org\/impression\/[^/]+\/[0-9a-f-]{36}/i.test(location.hash)) {
    const n = pdFiltered().slice(0, 500).length;
    if (n) rpc2('batch_printed', { p_batch: UI.pdBatch, p_count: n }).catch(() => {});
  }
  return r;
};

/* ---------- actions ---------- */
Object.assign(F, {
  async bt28New(f, form) {
    const sel = form.querySelector('[name="tier"]'), max = +(sel.selectedOptions[0] && sel.selectedOptions[0].dataset.max) || 500, n = +f.get('qty');
    if (!(n >= 1 && n <= max)) throw new Error(`Nombre de billets invalide : entre 1 et ${max} pour cette catégorie.`);
    await rpc2('create_ticket_batch', { p_tier: f.get('tier'), p_qty: n, p_label: f.get('label') || '' });
    toast(`Lot de ${n} billet(s) physique(s) créé. Imprimez-le depuis l'historique.`); DATA = null; await render();
    setTimeout(() => { const el = $('#bt28'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }, 80);
  },
});
Object.assign(A, {
  bt28Go() { const t = $('#bt28'); if (t) t.scrollIntoView({ behavior: 'smooth' }); },
  bt28Cancel(el) {
    askReason(`Annuler les ${el.dataset.n} billet(s) non utilisé(s) du lot ${el.dataset.l} ? Ces billets papier seront refusés au contrôle et leurs places reviendront à la vente en ligne.`,
      m => act(() => rpc2('cancel_ticket_batch', { p_batch: el.dataset.id, p_reason: m }), 'Billets non utilisés annulés : les places sont de nouveau en vente.'));
  },
});

/* ---------- 3. centre d'aide : public « Transport » ---------- */
VIEWS.aide = async () => {
  const H = await q(sb.from('help_articles').select('*').eq('published', true).order('position'));
  const sec = (k, t) => { const L = H.filter(a => a.audience === k); return `<div class="card pad stack"><h2>${t}</h2>${L.length ? L.map(a => `<details class="faq"><summary>${esc(a.title)}</summary><div class="sm">${paras(a.body)}</div></details>`).join('') : '<p class="sm mut">Les articles seront bientôt publiés.</p>'}</div>`; };
  return head('Centre d\'aide', 'Participants, organisateurs, transport : les réponses aux questions fréquentes.') + `<div class="wrap sec stack"><div class="help28">${sec('participant', 'Participants')}${sec('organisateur', 'Organisateurs')}${sec('transport', 'Transport')}</div><div class="card pad row between"><span>Vous n'avez pas trouvé de réponse ?</span><div class="row"><a class="btn s" href="#/contact">Nous contacter</a>${ME ? '<a class="btn s ghost" href="#/assistance">Ouvrir un dossier d\'assistance</a>' : ''}</div></div></div>`;
};
const _contenus28 = ADMIN_R.contenus;
ADMIN_R.contenus = async (...args) => {
  let h = await _contenus28(...args);
  let L = []; try { L = await q(sb.from('help_articles').select('id,audience')); } catch (e) { /* liste indisponible */ }
  const cur = L.find(a => a.id === UI.helpEdit);
  h = h.replace(/(<option value="organisateur"[^>]*>Organisateurs<\/option>)(<\/select>)/, `$1<option value="transport" ${cur && cur.audience === 'transport' ? 'selected' : ''}>Transport</option>$2`);
  for (const a of L.filter(x => x.audience === 'transport')) {
    h = h.replace(new RegExp(`Organisateurs((?:(?!</span>).)*</div></span><button class="btn s ghost" data-a="helpEdit" data-v="${a.id}")`), 'Transport$1');
  }
  return h;
};

// boot() est désormais appelé par modules29.js.
