'use strict';
/* FatiBillets — v28 : concours et cagnottes au style « gala » (maquette « Site & application-1 »).
   Public : page du concours (compte à rebours, chiffres, comment voter, candidates, podium et classement, partenaires,
   pied de page de l'organisateur), fiche candidate avec packs de votes, page « Merci ! », classement, écran cérémonie.
   Organisateur : tableau de bord du concours, recettes et transactions, réglages de la page publique (thème, couleur,
   slogan, sections, visibilité des résultats, partenaires). Cagnottes : même style.
   Les paiements passent toujours par les fonctions existantes (buy_votes, contribute, LengoPay).
   Nécessite la base v21 pour les réglages de page (le reste fonctionne sans). Chargé après modules21.js. */

/* =====================================================================
   0. OUTILS COMMUNS
   ===================================================================== */
const GV_ACC = { or: '#D4B26A', champagne: '#E8D3A8', argent: '#C9CDD6', corail: '#FF6B4A', emeraude: '#2BB673', rubis: '#E0475E' };
const GV_ACC_L = { or: 'Or', champagne: 'Champagne', argent: 'Argent', corail: 'Corail', emeraude: 'Émeraude', rubis: 'Rubis' };
const gvPage = x => { const p = (x && x.page) || {}; return { theme: p.theme === 'ivoire' ? 'ivoire' : 'gala', accent: GV_ACC[p.accent] ? p.accent : 'or', results: p.results || 'live', slogan: p.slogan || '', welcome: p.welcome || '', show: { countdown: true, ranking: true, votes: true, partners: true, whatsapp: true, ...(p.show || {}) }, partners: Array.isArray(p.partners) ? p.partners : [] }; };
const gvStyle = P => `--gacc:${GV_ACC[P.accent]}`;
const nn = n => String(n || 0).padStart(2, '0');
const gvNum = n => n ? `<span class="gv-no"><i>N°</i>${nn(n)}</span>` : '';
const waUrl = (txt, url) => 'https://wa.me/?text=' + encodeURIComponent(txt + ' ' + url);
const gvPhoto = (x, cls = 'gv-ph') => `<div class="${cls}">${safeUrl(x.photo_url) ? `<img src="${esc(x.photo_url)}" alt="${esc(x.name)}" loading="lazy">` : `<span class="gv-ini">${esc(initials(x.name || '?'))}</span>`}${gvNum(x.number)}</div>`;
const gvCd = (end, big) => `<div class="gv-cd ${big ? 'big' : ''}" data-gcd="${ts(end)}">${['JOURS', 'HEURES', big ? 'MINUTES' : 'MIN', big ? 'SECONDES' : 'SEC'].map(l => `<div><b>--</b><small>${l}</small></div>`).join('')}</div>`;
setInterval(() => document.querySelectorAll('[data-gcd]').forEach(el => {
  let s = Math.max(0, Math.floor((+el.dataset.gcd - Date.now()) / 1000)); const v = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60];
  el.querySelectorAll('b').forEach((b, i) => { b.textContent = nn(v[i]); });
}), 1000);
async function orgInfo(id) { try { return await rpc2('organizer_public', { p_id: id }); } catch (e) { return null; } }
const gvFoot = (O, name, kind) => `<footer class="gv-foot"><div class="gv-wrap gv-foot-in"><div><div class="gv-org">${O && safeUrl(O.logo) ? `<img src="${esc(O.logo)}" alt="">` : `<span>${esc(initials((O && O.name) || 'FB'))}</span>`}<b>${esc((O && O.name) || '')}</b></div><p>Organisateur officiel de ${esc(name)}.</p>${O && O.phone ? `<p>${ic('phone')} ${esc(O.phone)}</p>` : ''}${O && O.email ? `<p>${ic('mail')} ${esc(O.email)}</p>` : ''}</div>
  <div><small>INFORMATIONS</small><a href="#/page/conditions-utilisation">${kind === 'pot' ? 'Conditions de contribution' : 'Conditions de vote'}</a><a href="#/page/confidentialite">Confidentialité</a><a href="#/contact">Nous contacter</a></div>
  <div><small>${kind === 'pot' ? 'CONTRIBUTIONS SÉCURISÉES PAR' : 'VOTES SÉCURISÉS PAR'}</small><img src="logo.png" alt="FatiBillet" class="gv-flogo"><p>Paiements par Orange Money, MTN MoMo et carte bancaire, via LengoPay. Chaque paiement est enregistré et vérifié.</p></div></div>
  <div class="gv-wrap gv-copy">© ${new Date().getFullYear()} ${esc((O && O.name) || '')} · Billetterie, votes et cagnottes propulsés par FatiBillet</div></footer>`;

/* =====================================================================
   1. CONCOURS : PAGES PUBLIQUES
   ===================================================================== */
function gvBar(V, O) {
  const c = V.c;
  return `<div class="gv-bar"><div class="gv-wrap gv-bar-in"><a class="gv-org" href="#/vote/${c.id}">${safeUrl(c.logo_url || (O && O.logo)) ? `<img src="${esc(c.logo_url || O.logo)}" alt="">` : `<span>${esc(initials(c.org_name || 'FB'))}</span>`}<span><b>${esc(c.org_name || '')}</b><small>${esc(c.name)}</small></span></a>
    <nav class="gv-nav"><a href="#" data-a="gvJump" data-v="gv-cands">Candidates</a><a href="#" data-a="gvJump" data-v="gv-rank">Classement</a><a href="#" data-a="gvJump" data-v="gv-how">Comment voter</a>${c.description ? '<a href="#" data-a="gvJump" data-v="gv-rules">Règlement</a>' : ''}</nav>
    <button class="gv-ib" data-a="shareLink" data-url="${esc(voteUrl(c.id))}" data-title="${esc(c.name)}" aria-label="Partager">${ic('arrow')}</button>${V.st[0] === 'Ouvert' ? `<a class="gv-btn s" href="#" data-a="gvJump" data-v="gv-cands">${ic('heart')} Voter</a>` : ''}</div></div>`;
}
const gvShowVotes = P => P.results === 'live' && P.show.votes;
const gvShowRank = P => P.results !== 'hidden' && P.show.ranking;
function gvCard(V, x, P) {
  const open = V.st[0] === 'Ouvert', top = V.R[0] && V.R[0].votes ? x.votes / V.R[0].votes * 100 : 0;
  return `<div class="gv-card"><a href="#/candidat/${V.c.id}/${x.candidate_id}">${gvPhoto(x)}</a><div class="gv-cb"><a href="#/candidat/${V.c.id}/${x.candidate_id}" class="gv-cn">${esc(x.name)}</a><small>${esc(x.city || '')}</small>
    ${gvShowVotes(P) || gvShowRank(P) ? `<div class="gv-cv">${gvShowVotes(P) ? `<b>${num(x.votes)} votes</b>` : '<span></span>'}${gvShowRank(P) && V.tot ? `<small>${x.rank}${x.rank === 1 ? 're' : 'e'} place</small>` : ''}</div>${gvShowVotes(P) ? `<div class="gv-bar2"><i style="width:${top.toFixed(1)}%"></i></div>` : ''}` : ''}
    <div class="gv-ca"><a class="gv-btn" href="#/candidat/${V.c.id}/${x.candidate_id}">${open ? 'Voter' : 'Voir le profil'}</a><button class="gv-ib" data-a="shareLink" data-url="${esc(voteUrl(V.c.id, x.candidate_id))}" data-title="${esc(x.name + ' — ' + V.c.name)}" aria-label="Partager">${ic('arrow')}</button></div></div></div>`;
}
function gvPodium(V, P, full) {
  const R = V.R, pod = R.slice(0, 3), rest = R.slice(3, full ? R.length : 8), sv = gvShowVotes(P), open = V.st[0] === 'Ouvert';
  if (!V.tot) return '<p class="gv-mut" style="text-align:center">Le classement apparaîtra dès les premiers votes confirmés.</p>';
  const p = (x, k) => x ? `<a class="gv-pod p${k}" href="#/candidat/${V.c.id}/${x.candidate_id}">${k === 1 ? `<span class="gv-crown">${ic('star')}</span>` : ''}${gvPhoto({ ...x, number: 0 }, 'gv-pav')}<em>${k}</em><b>${esc(x.name)}</b><small>N° ${nn(x.number)}${x.city ? ' · ' + esc(x.city) : ''}</small>${sv ? `<span class="gv-pv"><b>${num(x.votes)}</b> votes</span>` : ''}<div class="gv-step">${k}</div></a>` : '<div></div>';
  return `<div class="gv-podium">${p(pod[1], 2)}${p(pod[0], 1)}${p(pod[2], 3)}</div>${rest.length ? `<div class="gv-list">${rest.map((x, i) => `<div class="gv-li"><em>${i + 4}</em>${gvPhoto({ ...x, number: 0 }, 'gv-lav')}<span class="gv-ln"><b>${esc(x.name)}</b><small>N° ${nn(x.number)}${x.city ? ' · ' + esc(x.city) : ''}</small></span>${sv ? `<span class="gv-bar2 wide"><i style="width:${(R[0].votes ? x.votes / R[0].votes * 100 : 0).toFixed(1)}%"></i></span><span class="gv-lv">${num(x.votes)} votes</span>` : ''}${open ? `<a class="gv-btn o s" href="#/candidat/${V.c.id}/${x.candidate_id}">Voter</a>` : ''}</div>`).join('')}</div>` : ''}`;
}
VIEWS.vote = async p => {
  const V = await voteData(p[1]); if (!V) return vNotFound();
  const c = V.c, P = gvPage(c), O = await orgInfo(c.organizer_id), f = norm(UI.vq || ''), all = UI.gvAll === c.id;
  const L = [...V.R].sort((a, b) => (a.number || 9999) - (b.number || 9999)).filter(x => !f || norm(x.name).includes(f) || String(x.number || '') === f.replace(/^0+/, ''));
  const shown = all || f ? L : L.slice(0, 8), title = esc(c.name).replace(/^(\S+\s+\S+)\s+(.+)$/, '$1 <em>$2</em>');
  return `<div class="gv gv-${P.theme}" style="${gvStyle(P)}">${gvBar(V, O)}
  <section class="gv-hero" style="${safeUrl(c.banner_url || c.image_url) ? `background-image:linear-gradient(180deg,rgba(11,17,36,.55),rgba(11,17,36,.92)),url('${esc(c.banner_url || c.image_url)}')` : ''}"><div class="gv-wrap gv-hero-in">
    <div class="gv-pres">${safeUrl(c.logo_url || (O && O.logo)) ? `<img src="${esc(c.logo_url || O.logo)}" alt="">` : ''}<span>${esc(c.org_name || '')} présente</span></div><div class="gv-orn"><i></i>◆<i></i></div>
    <span class="gv-kick">CONCOURS OFFICIEL · ÉDITION ${new Date(ts(c.ends_at)).getFullYear()}</span><h1 class="gv-h1">${title}</h1>
    <p class="gv-lead">${esc(P.slogan || c.short_desc || 'Votez pour votre candidate préférée. Chaque vote compte.')}</p>
    ${P.show.countdown && ts(c.ends_at) > Date.now() ? gvCd(ts(c.starts_at) > Date.now() ? c.starts_at : c.ends_at, true) + (ts(c.starts_at) > Date.now() ? '<p class="gv-mut">avant l\'ouverture des votes</p>' : '') : ''}
    <div class="gv-hb">${V.st[0] === 'Ouvert' ? `<a class="gv-btn l" href="#" data-a="gvJump" data-v="gv-cands">${ic('heart')} Voter maintenant</a>` : `<span class="gv-tag">${esc(V.st[0])}</span>`}${gvShowRank(P) ? `<a class="gv-btn o l" href="#/classement/${c.id}">${ic('star')} Voir le classement</a>` : ''}</div>
    <p class="gv-sec">${ic('shield')} Paiement sécurisé · Orange Money · MTN MoMo · Carte bancaire</p></div></section>
  <div class="gv-wrap"><div class="gv-stats"><div><b>${V.R.length}</b><small>candidat(e)s en compétition</small></div>${gvShowVotes(P) ? `<div><b>${num(V.tot)}</b><small>votes enregistrés</small></div>` : ''}<div><b>${dFmt(c.ends_at)}</b><small>clôture des votes à ${hFmt(c.ends_at)}</small></div>${(c.page || {}).finale_at || (c.page || {}).finale_place ? `<div><b>${(c.page || {}).finale_at ? dFmt(c.page.finale_at + 'T12:00') : 'Finale'}</b><small>grande finale${(c.page || {}).finale_place ? ' à ' + esc(c.page.finale_place) : ''}</small></div>` : ''}<div><b>${+c.price ? money(c.price, c.currency) : 'Gratuit'}</b><small>${+c.price ? 'par vote' : 'vote libre'}</small></div></div></div>
  ${P.welcome ? `<div class="gv-wrap"><p class="gv-welcome">${esc(P.welcome)}</p></div>` : ''}
  <section class="gv-sec2" id="gv-how"><div class="gv-wrap"><div class="gv-ht"><span class="gv-kick">COMMENT VOTER</span><h2>Trois gestes, une couronne</h2></div>
    <div class="gv-steps">${[['I', 'Choisissez votre candidate', 'Parcourez les profils et ouvrez celui de votre favorite.'], ['II', 'Sélectionnez un pack', 'De 1 à 100 votes : plus vous votez, plus elle progresse au classement.'], ['III', 'Payez en toute sécurité', 'Orange Money, MTN MoMo ou carte bancaire. Vos votes comptent dès la confirmation.']].map(([n, t, s]) => `<div><span class="gv-rn">${n}</span><b>${t}</b><p>${s}</p></div>`).join('')}</div></div></section>
  <section class="gv-sec2 alt" id="gv-cands"><div class="gv-wrap"><div class="gv-ht row2"><div><span class="gv-kick">LES CANDIDAT(E)S</span><h2>Choisissez votre favori(te)</h2></div><label class="gv-search">${ic('search')}<input data-i="vq" value="${esc(UI.vq || '')}" placeholder="Nom ou numéro"></label></div>
    ${shown.length ? `<div class="gv-grid">${shown.map(x => gvCard(V, x, P)).join('')}</div>` : '<p class="gv-mut">Aucun candidat ne correspond.</p>'}
    ${!f && !all && L.length > 8 ? `<div class="gv-more"><button class="gv-btn o" data-a="gvAll" data-id="${c.id}">Voir les ${L.length} candidat(e)s ⌄</button></div>` : ''}</div></section>
  ${gvShowRank(P) ? `<section class="gv-sec2" id="gv-rank"><div class="gv-wrap"><div class="gv-ht"><span class="gv-kick">${P.results === 'live' ? 'EN DIRECT' : 'CLASSEMENT'}</span><h2>Classement</h2><p class="gv-mut">Mis à jour à chaque vote confirmé. Le résultat final sera proclamé le soir de la cérémonie.</p></div>${gvPodium(V, P, false)}${V.R.length > 8 ? `<div class="gv-more"><a class="gv-link" href="#/classement/${c.id}">Voir le classement complet ›</a></div>` : ''}</div></section>`
    : `<section class="gv-sec2" id="gv-rank"><div class="gv-wrap"><div class="gv-ht"><span class="gv-kick">CLASSEMENT</span><h2>Résultats révélés le soir de la cérémonie</h2><p class="gv-mut">L'organisateur a choisi de garder le suspense : votez pour votre favori(te) !</p></div></div></section>`}
  ${c.description ? `<section class="gv-sec2 alt" id="gv-rules"><div class="gv-wrap gv-narrow"><span class="gv-kick">À PROPOS</span><h2>Le concours et son règlement</h2><div class="gv-prose">${paras(c.description)}</div></div></section>` : ''}
  ${P.show.partners && P.partners.length ? `<section class="gv-sec2"><div class="gv-wrap"><div class="gv-ht"><span class="gv-kick">PARTENAIRES</span><h2>Ils soutiennent le concours</h2></div><div class="gv-partners">${P.partners.map(x => `<div><img src="${esc(x.logo)}" alt="${esc(x.name || 'Partenaire')}"></div>`).join('')}</div></div></section>` : ''}
  ${gvFoot(O, c.name, 'vote')}</div>`;
};
VIEWS.candidat = async p => {
  const V = await voteData(p[1]); if (!V) return vNotFound(); const x = V.R.find(r => r.candidate_id === p[2]); if (!x) return VIEWS.vote(['vote', p[1]]);
  const c = V.c, P = gvPage(c), O = await orgInfo(c.organizer_id), open = V.st[0] === 'Ouvert', price = +c.price, fn0 = (x.name || '').split(' ')[0];
  const packs = [1, 5, 10, 50, 100].filter(n => n <= V.max), sel = UI.gvPack && UI.gvPack.c === x.candidate_id ? UI.gvPack.n : (packs.includes(10) ? 10 : packs[0]);
  const days = Math.max(0, Math.ceil((ts(c.ends_at) - Date.now()) / DAY)), others = V.R.filter(r => r.candidate_id !== x.candidate_id).slice(0, 4);
  const social = (x.social || '').split(/[\s,]+/).filter(u => safeUrl(u));
  const voteBox2 = !open ? `<div class="gv-box"><h3>Votes ${esc(V.st[0].toLowerCase())}</h3><p class="gv-mut">${ts(c.starts_at) > Date.now() ? 'Le vote ouvre le ' + dFmt(c.starts_at) + ' à ' + hFmt(c.starts_at) + '.' : 'Merci à tous les votants !'}</p></div>`
    : `<form class="gv-box" data-f="gvVote" data-cand="${x.candidate_id}" data-price="${price}" data-cur="${esc(c.currency)}" data-name="${esc(x.name)}" id="gv-vote"><h3>Votez pour ${esc(fn0)}</h3><p class="gv-mut">Chaque vote ${price ? 'payé ' : ''}fait progresser ${x.number ? 'le N° ' + nn(x.number) : esc(fn0)} au classement.</p>
      ${price ? `<b class="gv-lbl">Choisissez un pack</b><div class="gv-packs">${packs.map(n => `<label class="gv-pack ${n === sel ? 'on' : ''}"><input type="radio" name="qty" value="${n}" ${n === sel ? 'checked' : ''} onchange="gvQty(this)"><b>${n}</b><small>vote${n > 1 ? 's' : ''}</small><span>${money(n * price, c.currency)}</span>${n === 10 ? '<em>Populaire</em>' : ''}</label>`).join('')}<label class="gv-pack other ${packs.includes(sel) ? '' : 'on'}"><input type="radio" name="qty" value="other" ${packs.includes(sel) ? '' : 'checked'} onchange="gvQty(this)"><b>+</b><small>Autre quantité</small><input type="number" name="custom" min="1" max="${V.max}" value="${packs.includes(sel) ? '' : sel}" placeholder="Nombre" oninput="gvQty(this)"></label></div>` : '<input type="hidden" name="qty" value="1">'}
      <label class="gv-f">Votre numéro (pour le paiement)<span class="gv-tel"><i>+224</i><input name="phone" required pattern="[+0-9 ]{8,}" inputmode="tel" value="${esc((ME && ME.phone || '').replace(/^\+?224\s*/, ''))}" placeholder="6XX XX XX XX"></span></label>
      <label class="gv-f">Votre nom <span class="gv-mut">(facultatif)</span><input name="name" value="${esc(ME && ME.full_name || '')}" placeholder="Prénom et nom"></label>
      <label class="gv-ck"><input type="checkbox" name="anon"> Voter de façon anonyme (votre nom ne sera affiché nulle part)</label>
      <div class="gv-total"><span><small>Total à payer</small><span id="gv-tl">${num(sel)} vote${sel > 1 ? 's' : ''} pour ${x.number ? 'N° ' + nn(x.number) : esc(fn0)}</span></span><b id="gv-tt">${price ? money(sel * price, c.currency) : 'Gratuit'}</b></div>
      <button class="gv-btn l full">${ic('lock')} ${price ? 'Payer et voter' : 'Voter gratuitement'}</button>
      <div class="gv-trust"><span>${ic('shield')} Paiement sécurisé</span><span>${ic('phone')} Orange Money · MoMo · carte</span><span>${ic('check')} Votes comptés à la confirmation</span></div></form>`;
  return `<div class="gv gv-${P.theme}" style="${gvStyle(P)}">${gvBar(V, O)}<div class="gv-wrap gv-cp"><a class="gv-back" href="#/vote/${c.id}">‹ Toutes les candidates</a>
    <div class="gv-cp-in"><div class="gv-cp-ph">${gvPhoto(x, 'gv-big')}</div>
    <div class="gv-cp-m"><div class="gv-tags"><span class="gv-tag">${ic('check')} Candidat(e) officiel(le)</span>${gvShowRank(P) && V.tot ? `<span class="gv-tag d">${ic('star')} ${x.rank}${x.rank === 1 ? 're' : 'e'} au classement</span>` : ''}</div>
      <h1 class="gv-h1 s">${esc(x.name)}</h1><p class="gv-mut">${ic('pin')} ${esc([x.city, x.number ? 'N° ' + nn(x.number) : '', c.name].filter(Boolean).join(' · '))}</p>
      <div class="gv-stats in">${gvShowVotes(P) ? `<div><b>${num(x.votes)}</b><small>votes reçus</small></div>` : ''}${gvShowRank(P) && V.tot ? `<div><b>${x.rank}<sup>${x.rank === 1 ? 're' : 'e'}</sup></b><small>place au classement</small></div>` : ''}${open ? `<div><b>${days} j</b><small>avant la clôture</small></div>` : ''}</div>
      ${x.bio ? `<div class="gv-prose">${paras(x.bio)}</div>` : ''}${social.length ? `<div class="gv-soc">${social.map(u => `<a class="gv-btn o s" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${ic('arrow')} ${/instagram/i.test(u) ? 'Instagram' : /tiktok/i.test(u) ? 'TikTok' : /facebook|fb\./i.test(u) ? 'Facebook' : 'Lien'}</a>`).join('')}</div>` : ''}
      ${voteBox2}
      ${P.show.whatsapp ? `<div class="gv-share"><span><b>Faites voter vos proches</b><small>Partagez le profil de ${esc(fn0)} en un clic.</small></span><a class="gv-btn o s" href="${waUrl('Votez pour ' + x.name + ' — ' + c.name + ' :', voteUrl(c.id, x.candidate_id))}" target="_blank" rel="noopener noreferrer">WhatsApp</a><button class="gv-btn o s" data-a="shareLink" data-url="${esc(voteUrl(c.id, x.candidate_id))}" data-title="${esc(x.name)}">Copier le lien</button></div>` : ''}
    </div></div>
    ${others.length ? `<div class="gv-ht row2" style="margin-top:40px"><div><span class="gv-kick">LE CONCOURS</span><h2>Les autres candidat(e)s</h2></div><a class="gv-btn o" href="#/vote/${c.id}">Toutes les candidat(e)s ›</a></div><div class="gv-grid sm">${others.map(o => `<a class="gv-card mini" href="#/candidat/${c.id}/${o.candidate_id}">${gvPhoto(o)}<div class="gv-cb"><span class="gv-cn">${esc(o.name)}</span><small>${esc(o.city || '')}${gvShowVotes(P) ? ' · ' + num(o.votes) + ' votes' : ''}</small></div></a>`).join('')}</div>` : ''}</div>
  ${open ? `<div class="gv-sticky"><span><small>Total</small><b id="gv-st">${price ? money(sel * price, c.currency) : 'Gratuit'}</b></span><a class="gv-btn" href="#" data-a="gvJump" data-v="gv-vote">${ic('heart')} Voter</a></div>` : ''}
  ${gvFoot(O, c.name, 'vote')}</div>`;
};
window.gvQty = el => {
  const f = el.form, price = +f.dataset.price, cur = f.dataset.cur, r = f.querySelector('[name="qty"]:checked');
  f.querySelectorAll('.gv-pack').forEach(l => l.classList.toggle('on', l.contains(r)));
  if (el.name === 'custom') { const o = f.querySelector('[name="qty"][value="other"]'); if (o) { o.checked = true; f.querySelectorAll('.gv-pack').forEach(l => l.classList.toggle('on', l.contains(o))); } }
  const n = gvQtyOf(f), lbl = $('#gv-tl'), tt = $('#gv-tt'), st = $('#gv-st');
  if (lbl) lbl.textContent = lbl.textContent.replace(/^[\d\s ]+vote(s)?/, num(n || 0) + ' vote' + (n > 1 ? 's' : ''));
  [tt, st].forEach(e => { if (e) e.textContent = price ? money((n || 0) * price, cur) : 'Gratuit'; });
};
const gvQtyOf = f => { const r = f.querySelector('[name="qty"]:checked') || f.querySelector('[name="qty"]'); return r && r.value === 'other' ? Math.floor(+f.elements.custom.value || 0) : +(r ? r.value : 1); };
F.gvVote = async (f, form) => {
  const qty = gvQtyOf(form), price = +form.dataset.price, max = +(form.querySelector('[name="custom"]') || { max: 1000 }).max || 1000;
  if (!(qty >= 1) || qty > max) throw new Error('Indiquez un nombre de votes entre 1 et ' + num(max) + '.');
  const anon = !!f.get('anon'), name = anon ? 'Anonyme' : (f.get('name') || '').trim() || 'Votant', raw = f.get('phone').trim(), phone = raw.startsWith('+') ? raw : '+224 ' + raw;
  const id = await rpc2('buy_votes', { p_candidate: form.dataset.cand, p_qty: qty, p_name: name.length >= 3 ? name : 'Votant', p_phone: phone, p_email: ME && ME.email && !anon ? ME.email : null, p_anonymous: anon });
  UI.gvPack = { c: form.dataset.cand, n: qty };
  if (qty * price > 0) await startPay(id); else { DATA = null; location.hash = '#/paiement/' + id; }
};
VIEWS.classement = async p => {
  const V = await voteData(p[1]); if (!V) return vNotFound(); const c = V.c, P = gvPage(c), O = await orgInfo(c.organizer_id);
  if (!gvShowRank(P)) return VIEWS.vote(['vote', c.id]);
  return `<div class="gv gv-${P.theme}" style="${gvStyle(P)}">${gvBar(V, O)}<section class="gv-sec2"><div class="gv-wrap gv-narrow"><a class="gv-back" href="#/vote/${c.id}">‹ ${esc(c.name)}</a><div class="gv-ht"><span class="gv-live"><i></i> ${P.results === 'live' ? 'En direct · mis à jour à chaque vote' : 'Classement'}</span><h2>Classement</h2></div>${gvPodium(V, P, true)}
    <p class="gv-mut" style="text-align:center;margin-top:18px">Le résultat final sera proclamé le soir de la cérémonie.</p>${V.st[0] === 'Ouvert' ? `<a class="gv-btn l full" href="#/vote/${c.id}">${ic('heart')} Voter pour mon/ma favori(te)</a>` : ''}</div></section>${gvFoot(O, c.name, 'vote')}</div>`;
};
VIEWS.ceremonie = async p => {
  const V = await voteData(p[1]); if (!V) return vNotFound(); const P = gvPage(V.c);
  setTimeout(() => { if (location.hash.startsWith('#/ceremonie/' + p[1])) render(); }, 15000);
  return `<div class="gv gv-gala gv-cer" style="${gvStyle(P)}"><div class="gv-wrap"><div class="gv-ht"><span class="gv-kick">${esc(V.c.org_name || '')} · ÉCRAN CÉRÉMONIE</span><h1 class="gv-h1">${esc(V.c.name)}</h1>${ts(V.c.ends_at) > Date.now() ? gvCd(V.c.ends_at, true) : '<span class="gv-tag">Votes clôturés</span>'}<p class="gv-mut">${num(V.tot)} votes · actualisation automatique toutes les 15 secondes</p></div>${gvPodium(V, { ...P, results: 'live', show: { ...P.show, votes: true } }, true).replace(/<a class="gv-btn o s"[^>]*>Voter<\/a>/g, '')}</div></div>`;
};
// Merci ! (vote ou contribution confirmés)
const _pay22 = VIEWS.paiement;
VIEWS.paiement = async p => {
  let x = null; try { x = await rpc2('get_purchase', { p_id: p[1] }); } catch (e) { return _pay22(p); }
  if (!x || !['vote', 'contribution'].includes(x.kind) || x.status !== 'confirme') return _pay22(p);
  const vote = x.kind === 'vote', back = vote ? '#/vote/' + x.campaign_id : '#/cagnotte/' + x.pot_id;
  let P = gvPage({}); try { const r = await q(sb.from(vote ? 'vote_campaigns' : 'pots').select('page').eq('id', vote ? x.campaign_id : x.pot_id).maybeSingle()); P = gvPage(r); } catch (e) { /* défaut */ }
  const url = location.origin + location.pathname + back;
  return `<div class="gv gv-${P.theme}" style="${gvStyle(P)}"><div class="gv-wrap gv-thanks"><div class="gv-ok">${ic('check')}</div><span class="gv-kick">${vote ? 'VOTE CONFIRMÉ' : 'CONTRIBUTION CONFIRMÉE'}</span><h1 class="gv-h1">Merci !</h1>
    <p>${vote ? `Vos <b>${num(x.qty)} vote${x.qty > 1 ? 's' : ''}</b> ont bien été comptés.` : 'Votre contribution est bien enregistrée.'}<br><span class="gv-mut">${esc(x.label || '')}</span></p>
    <div class="gv-rec"><div><span>Référence</span><b>FB-${vote ? 'V' : 'C'}-${esc(x.id.slice(0, 8).toUpperCase())}</b></div><div><span>Montant</span><b>${+x.amount ? money(x.amount, x.currency) : 'Gratuit'}</b></div><div><span>Payé avec</span><b>${+x.amount ? 'Paiement mobile ou carte (LengoPay)' : '—'}</b></div></div>
    ${vote ? `<a class="gv-rank-l" href="#/classement/${x.campaign_id}">${ic('star')}<span><b>Voir le classement en direct</b><small>Suivez la progression de votre favori(te)</small></span>›</a>` : ''}
    <a class="gv-btn l full" href="${waUrl(vote ? 'J\'ai voté ! Votez aussi :' : 'J\'ai contribué ! Participez aussi :', url)}" target="_blank" rel="noopener noreferrer">Partager sur WhatsApp</a><a class="gv-btn o l full" href="${back}">${ic('heart')} ${vote ? 'Voter encore' : 'Retour à la cagnotte'}</a></div></div>`;
};
// Liste des concours
VIEWS.votes = async () => {
  const [C, T] = await Promise.all([q(sb.from('vote_campaigns').select('*').order('ends_at', { ascending: true })), rpc2('vote_totals').catch(() => [])]);
  const tot = Object.fromEntries(T.map(t => [t.campaign_id, t])), L = C.filter(c => c.published !== false && !c.suspended).sort((a, b) => (cStatus(a)[0] === 'Clôturé') - (cStatus(b)[0] === 'Clôturé'));
  return `<div class="gv gv-gala"><section class="gv-hero sm"><div class="gv-wrap gv-hero-in"><span class="gv-kick">VOTES ET CONCOURS</span><h1 class="gv-h1">Soutenez vos <em>favoris</em></h1><p class="gv-lead">Miss, talents, awards : votez en quelques secondes par paiement mobile.</p></div></section>
  <div class="gv-wrap gv-sec2">${L.length ? `<div class="gv-grid">${L.map(c => { const st = cStatus(c), P = gvPage(c); return `<a class="gv-card camp" href="#/vote/${c.id}" style="${gvStyle(P)}"><div class="gv-ph" style="${safeUrl(c.banner_url || c.image_url) ? `background-image:url('${esc(c.banner_url || c.image_url)}')` : ''}"><span class="gv-tag ${st[0] === 'Ouvert' ? '' : 'd'}">${st[0] === 'Ouvert' ? '● Votes ouverts' : esc(st[0])}</span></div><div class="gv-cb"><small>${esc(c.org_name || '')}</small><span class="gv-cn">${esc(c.name)}</span><small>${tot[c.id] ? tot[c.id].candidates + ' candidat(e)s · ' : ''}clôture ${dFmt(c.ends_at)}</small><span class="gv-btn s">${st[0] === 'Ouvert' ? 'Voter' : 'Voir'}</span></div></a>`; }).join('')}</div>` : '<p class="gv-mut">Aucun concours pour le moment.</p>'}</div></div>`;
};
Object.assign(A, {
  gvJump(el) { const t = $('#' + el.dataset.v); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); else if (el.dataset.v === 'gv-cands') location.hash = location.hash.replace(/^#\/(candidat|classement)\/([^/]+).*/, '#/vote/$2'); },
  gvAll(el) { UI.gvAll = el.dataset.id; render(); },
});

/* =====================================================================
   2. ORGANISATEUR : TABLEAU DE BORD, RECETTES, PAGE PUBLIQUE
   ===================================================================== */
ORG_TABS.splice(ORG_TABS.findIndex(t => t[0] === 'votes'), 0, ['concours', 'Concours · tableau de bord']);
ORG_TABS.splice(ORG_TABS.findIndex(t => t[0] === 'candidats') + 1, 0, ['recettes', 'Recettes des votes'], ['pagevote', 'Page publique du concours']);
Object.assign(ORG_ICON, { concours: 'trophy', recettes: 'cash', pagevote: 'eye' });
(ORG_GROUPS.find(g => g[0] === 'Activités') || [0, []])[1].splice(0, 0, 'concours');
{ const g = (ORG_GROUPS.find(g => g[0] === 'Activités') || [0, []])[1], i = g.indexOf('candidats'); g.splice(i + 1, 0, 'recettes', 'pagevote'); }
async function gvMine() { return q(sb.from('vote_campaigns').select('*').eq('organizer_id', ME.id).order('created_at', { ascending: false })); }
const gvChips = (C, cur, tab) => `<div class="gvo-chips">${C.map(c => { const st = cStatus(c); return `<a class="${c.id === cur.id ? 'on' : ''}" href="#/org/${tab}/${c.id}">${esc(c.name)} <span class="gvo-st ${st[0] === 'Ouvert' ? 'ok' : st[0] === 'À venir' ? 'b' : ''}">● ${c.published === false ? 'Brouillon' : esc(st[0] === 'Ouvert' ? 'En cours' : st[0])}</span></a>`; }).join('')}</div>`;
const gvoHead = (k, t, s, act) => `<div class="gvo-h"><div><span class="gv-kick">${k}</span><h1 class="gv-h1 s">${t}</h1>${s ? `<p class="gv-mut">${s}</p>` : ''}</div><div class="row">${act || ''}</div></div>`;
const maskP = t => { const s = String(t || '').replace(/\s+/g, ''); return s.length > 6 ? s.slice(0, 4) + ' ' + s[4] + '•• •• •• ' + s.slice(-2) : esc(t || '—'); };
async function gvoData(tab) {
  const C = await gvMine(); if (!C.length) return { empty: `<div class="gv gv-gala gvo"><div class="gvo-in">${gvoHead('ESPACE ORGANISATEUR', 'Concours', 'Créez votre premier concours pour suivre les votes en temps réel.', '<a class="gv-btn" href="#/org/votes">+ Créer un concours</a>')}</div></div>` };
  const id = location.hash.split('/')[3], cur = C.find(c => c.id === id) || C.find(c => cStatus(c)[0] === 'Ouvert') || C[0];
  return { C, cur };
}
ORG_R.concours = async () => {
  const D = await gvoData('concours'); if (D.empty) return D.empty; const { C, cur: c } = D;
  const [V, Rp, X, Dt] = await Promise.all([voteData(c.id), rpc2('vote_report', { p_campaign: c.id }).catch(() => null), rpc2('vote_export', { p_campaign: c.id }).catch(() => []), loadData().catch(() => null)]);
  const rate = Dt && typeof Dt.settings.commission_votes === 'number' ? Dt.settings.commission_votes : null, gross = X.reduce((a, t) => a + +t.amount, 0), net = rate == null ? null : Math.round(gross * (1 - rate));
  const today = day0(), vToday = X.filter(t => ts(t.at) >= today).reduce((a, t) => a + +t.qty, 0), voters = new Set(X.map(t => t.phone || ('anon' + t.ref))).size;
  const N = UI.gvoDays || 14, days = Array.from({ length: N }, (_, i) => today - (N - 1 - i) * DAY), per = days.map(d => X.filter(t => ts(t.at) >= d && ts(t.at) < d + DAY).reduce((a, t) => a + +t.qty, 0)), mx = Math.max(1, ...per);
  const url = location.origin + location.pathname + '#/vote/' + c.id, st = cStatus(c), byAmt = (Rp ? Rp.results : []).filter(r => +r.amount).sort((a, b) => b.amount - a.amount).slice(0, 4), totAmt = byAmt.reduce((a, r) => a + +r.amount, 0) || 1;
  return `<div class="gv gv-gala gvo"><div class="gvo-in">${gvoHead('ESPACE ORGANISATEUR', 'Tableau de bord', 'Bonjour ' + esc(firstName()) + ', voici l\'état de vos concours en temps réel.', `<a class="gv-btn o" href="#/vote/${c.id}">${ic('eye')} Voir la page publique</a><a class="gv-btn" href="#/org/votes">+ Créer un concours</a>`)}
  ${gvChips(C, c, 'concours')}
  <div class="gvo-top"><div class="gvo-img" style="${safeUrl(c.banner_url || c.image_url) ? `background-image:url('${esc(c.banner_url || c.image_url)}')` : ''}"><span>${esc(c.org_name || '')}</span></div>
    <div class="gvo-tm"><div class="gv-tags"><span class="gv-tag ${st[0] === 'Ouvert' ? '' : 'd'}">● ${st[0] === 'Ouvert' ? 'Votes ouverts' : esc(st[0])}</span><span class="gv-tag d">${ic('eye')} Résultats ${{ live: 'en direct', rank: 'classement seul', hidden: 'masqués' }[gvPage(c).results]}</span></div><h2 class="gv-h1 s">${esc(c.name)}</h2>
      <p class="gv-mut">${ic('cal')} Votes du ${dFmt(c.starts_at)} au ${dFmt(c.ends_at)} · ${V.R.length} candidat(e)s</p>
      <div class="gvo-link"><span>${esc(url.replace(/^https?:\/\//, ''))}</span><button class="gv-ib" data-a="gvCopy" data-v="${esc(url)}" aria-label="Copier">${ic('list')}</button></div>
      <div class="row"><button class="gv-btn o s" data-a="gvQr" data-v="${esc(url)}" data-t="${esc(c.name)}">QR code</button><button class="gv-btn o s" data-a="shareLink" data-url="${esc(url)}" data-title="${esc(c.name)}">Partager</button></div></div>
    <div class="gvo-cd"><small>${ts(c.starts_at) > Date.now() ? 'OUVERTURE DES VOTES DANS' : 'CLÔTURE DES VOTES DANS'}</small>${ts(c.ends_at) > Date.now() ? gvCd(ts(c.starts_at) > Date.now() ? c.starts_at : c.ends_at) : '<b class="gv-tag d">Clôturé</b>'}<a class="gv-btn o full" href="#/ceremonie/${c.id}" target="_blank">${ic('device')} Écran cérémonie</a><button class="gv-link" data-a="online13" data-kind="vote" data-id="${c.id}" data-on="${c.published === false ? 1 : 0}">${c.published === false ? 'Remettre en ligne' : 'Mettre hors ligne'}</button></div></div>
  <div class="gvo-k">${[['trophy', 'Votes reçus', num(V.tot), 'dont ' + num(vToday) + ' aujourd\'hui'], ['chart', 'Recettes brutes', money(gross, c.currency), 'paiements confirmés'], ['cash', 'Net organisateur', net == null ? '—' : money(net, c.currency), rate == null ? 'commission à définir par la Direction' : 'après commission FatiBillet (' + Math.round(rate * 1000) / 10 + ' %)', 1], ['users', 'Votants uniques', num(voters), 'numéros de téléphone distincts']].map(([i, l, v, s, hot]) => `<div class="${hot ? 'hot' : ''}"><span class="gvo-ki">${ic(i)}</span><small>${l}</small><b>${v}</b><span>${s}</span></div>`).join('')}</div>
  <div class="gvo-2"><div class="gvo-c"><div class="row between"><div><h3>Votes par jour</h3><small class="gv-mut">Les ${N} derniers jours</small></div><div class="gvo-seg">${[[7, '7 j'], [14, '14 j'], [30, '30 j']].map(([n, l]) => `<button class="${N === n ? 'on' : ''}" data-a="gvoDays" data-v="${n}">${l}</button>`).join('')}</div></div>
      <div class="gvo-ch">${per.map((v, i) => `<span title="${dFmt(days[i])} : ${num(v)} vote(s)"><i class="${i === N - 1 ? 'on' : ''}" style="height:${(v / mx * 100).toFixed(1)}%"></i><small>${i === N - 1 ? 'Auj.' : new Date(days[i]).toLocaleDateString('fr-FR', { weekday: 'narrow' }).toUpperCase()}</small></span>`).join('')}</div></div>
    <div class="gvo-c"><h3>Recettes par candidat(e)</h3><small class="gv-mut">Part des montants confirmés</small>${byAmt.length ? byAmt.map(r => `<div class="gvo-m"><span>${esc(r.name)}</span><b>${Math.round(r.amount / totAmt * 100)} %</b><div class="gv-bar2"><i style="width:${(r.amount / totAmt * 100).toFixed(1)}%"></i></div></div>`).join('') : '<p class="gv-mut">Aucun paiement confirmé pour le moment.</p>'}<p class="gv-mut xs">${ic('help')} Chaque vote est crédité dès la confirmation du paiement.</p></div></div>
  <div class="gvo-2 b"><div class="gvo-c"><div class="row between"><h3>Classement en direct</h3><span class="gv-live"><i></i> En direct</span></div>${V.R.slice(0, 5).map(x => `<div class="gvo-r"><em>${x.rank}</em>${gvPhoto({ ...x, number: 0 }, 'gv-lav')}<span><b>${esc(x.name)}</b><small>N° ${nn(x.number)}${x.city ? ' · ' + esc(x.city) : ''}</small><span class="gv-bar2"><i style="width:${(V.R[0].votes ? x.votes / V.R[0].votes * 100 : 0).toFixed(1)}%"></i></span></span><b class="gvo-rv">${num(x.votes)}<small>votes</small></b></div>`).join('') || '<p class="gv-mut">Aucun candidat.</p>'}<a class="gv-link" href="#/org/candidats/${c.id}">Voir tous les candidats ›</a></div>
    <div class="gvo-c"><div class="row between"><h3>Dernières transactions</h3><a class="gv-link" href="#/org/recettes/${c.id}">Tout voir ›</a></div>${X.length ? `<div class="tw"><table class="gvo-t"><tr><th>Heure</th><th>Votant</th><th>Candidat</th><th class="n">Votes</th><th class="n">Montant</th></tr>${X.slice(0, 6).map(t => `<tr><td class="nowrap">${Date.now() - ts(t.at) < 6e4 ? 'À l\'instant' : Date.now() - ts(t.at) < 36e5 ? 'Il y a ' + Math.round((Date.now() - ts(t.at)) / 6e4) + ' min' : dFmt(t.at) + ' ' + hFmt(t.at)}</td><td>${t.phone ? maskP(t.phone) : 'Anonyme'}</td><td>${esc(t.candidate)}</td><td class="n"><b>${num(t.qty)}</b></td><td class="n">${money(t.amount, t.currency)}</td></tr>`).join('')}</table></div>` : '<p class="gv-mut">Aucune transaction pour le moment.</p>'}</div></div></div></div>`;
};
ORG_R.recettes = async () => {
  const D = await gvoData('recettes'); if (D.empty) return D.empty; const { C, cur: c } = D;
  const [X, Dt] = await Promise.all([rpc2('vote_export', { p_campaign: c.id }).catch(() => []), loadData().catch(() => null)]);
  const rate = Dt && typeof Dt.settings.commission_votes === 'number' ? Dt.settings.commission_votes : null, gross = X.reduce((a, t) => a + +t.amount, 0), comm = rate == null ? null : Math.round(gross * rate);
  const f = norm(UI.gvoQ || ''), L = X.filter(t => !f || norm([t.ref, t.phone, t.candidate, t.voter].join(' ')).includes(f)), pg = Math.max(1, Math.ceil(L.length / 10)), cp = Math.min(UI.gvoPg || 1, pg);
  return `<div class="gv gv-gala gvo"><div class="gvo-in">${gvoHead(esc(c.name).toUpperCase(), 'Recettes &amp; reversements', 'Suivez chaque paiement de votes confirmé.', `<button class="gv-btn o" data-a="voteCsv" data-id="${c.id}" data-name="${esc(c.name)}">${ic('download')} Exporter (Excel)</button>`)}${gvChips(C, c, 'recettes')}
  <div class="gvo-2"><div class="gvo-c bal"><small class="gv-kick">RECETTES CONFIRMÉES</small><b class="gvo-big">${money(gross, c.currency)}</b><p class="gv-mut">${num(X.length)} paiement(s) · ${num(X.reduce((a, t) => a + +t.qty, 0))} vote(s)</p><div class="row"><a class="gv-btn" href="#/org/finances">${ic('arrow')} Demander un reversement</a><a class="gv-btn o" href="#/org/finances">Coordonnées et historique</a></div><p class="gv-mut xs">Les reversements sont gérés dans « Finances » : solde disponible, demandes et historique, pour tous vos concours, cagnottes et billets.</p></div>
    <div class="gvo-c"><h3>Détail des recettes</h3><small class="gv-mut">Depuis l'ouverture des votes</small><div class="gvo-split"><i style="flex:${rate == null ? 1 : 1 - rate}"></i>${rate ? `<i class="c" style="flex:${rate}"></i>` : ''}</div>
      <div class="gvo-dl"><span>Recettes brutes</span><b>${money(gross, c.currency)}</b><span>Commission FatiBillet${rate != null ? ' (' + Math.round(rate * 1000) / 10 + ' %)' : ''}</span><b>${comm == null ? 'à définir' : '− ' + money(comm, c.currency)}</b><span class="t">Net organisateur</span><b class="t">${comm == null ? '—' : money(gross - comm, c.currency)}</b></div></div></div>
  <div class="gvo-c"><div class="row between"><div><h3>Transactions</h3><small class="gv-mut">Chaque vote payé et confirmé</small></div><label class="gv-search">${ic('search')}<input data-i="gvoQ" value="${esc(UI.gvoQ || '')}" placeholder="Référence, numéro ou candidat"></label></div>
    ${L.length ? `<div class="tw"><table class="gvo-t"><tr><th>Date</th><th>Référence</th><th>Votant</th><th>Candidat</th><th class="n">Votes</th><th class="n">Montant</th><th>Statut</th></tr>${L.slice((cp - 1) * 10, cp * 10).map(t => `<tr><td class="nowrap">${dFmt(t.at)} · ${hFmt(t.at)}</td><td class="tk-code">${esc(t.ref || '—')}</td><td>${t.phone ? maskP(t.phone) : 'Anonyme'}</td><td>${esc(t.candidate)}</td><td class="n"><b>${num(t.qty)}</b></td><td class="n">${money(t.amount, t.currency)}</td><td><span class="gvo-st ok">● Confirmé</span></td></tr>`).join('')}</table></div>
    <div class="row between"><small class="gv-mut">Affichage de ${(cp - 1) * 10 + 1} à ${Math.min(cp * 10, L.length)} sur ${L.length} transaction(s)</small>${pg > 1 ? `<div class="gvo-seg">${Array.from({ length: pg }, (_, i) => `<button class="${cp === i + 1 ? 'on' : ''}" data-a="gvoPg" data-v="${i + 1}">${i + 1}</button>`).join('')}</div>` : ''}</div>` : '<p class="gv-mut">Aucune transaction.</p>'}</div></div></div>`;
};
ORG_R.pagevote = async () => {
  const D = await gvoData('pagevote'); if (D.empty) return D.empty; const { C, cur: c } = D, P = UI.gvoP && UI.gvoP.id === c.id ? UI.gvoP.p : gvPage(c);
  UI.gvoP = { id: c.id, p: P }; const url = location.origin + location.pathname + '#/vote/' + c.id;
  const sw = (k, t, s, i) => `<div class="gvo-sw">${ic(i)}<span><b>${t}</b><small>${s}</small></span><label class="sw17"><input type="checkbox" data-ch="gvoShow" data-k="${k}" ${P.show[k] ? 'checked' : ''}><i></i></label></div>`;
  return `<div class="gv gv-gala gvo"><div class="gvo-in">${gvoHead(esc(c.name).toUpperCase(), 'Page publique', 'Personnalisez la page de vote de votre concours.', `<a class="gv-btn o" href="#/vote/${c.id}">${ic('eye')} Voir la page</a><button class="gv-btn" data-a="gvoSave" data-id="${c.id}">${ic('check')} Publier les modifications</button>`)}${gvChips(C, c, 'pagevote')}
  <div class="gvo-pp"><div class="stack">
    <div class="gvo-c"><h3>Adresse de la page</h3><small class="gv-mut">Partagez ce lien sur WhatsApp, Facebook et vos affiches.</small><div class="gvo-link"><span>${esc(url.replace(/^https?:\/\//, ''))}</span></div><div class="row"><button class="gv-btn o s" data-a="gvCopy" data-v="${esc(url)}">Copier</button><button class="gv-btn o s" data-a="gvQr" data-v="${esc(url)}" data-t="${esc(c.name)}">QR code</button></div></div>
    <div class="gvo-c"><h3>Style de la page</h3><b class="gv-lbl">Thème</b><div class="gvo-th">${[['gala', 'Gala nuit', 'Bleu nuit et détails dorés'], ['ivoire', 'Ivoire classique', 'Fond clair et encre marine']].map(([k, t, s]) => `<button class="${P.theme === k ? 'on' : ''}" data-a="gvoSet" data-k="theme" data-v="${k}"><i class="${k}"></i><span><b>${t}</b><small>${s}</small></span></button>`).join('')}</div>
      <b class="gv-lbl">Couleur d'accent</b><div class="gvo-acc">${Object.entries(GV_ACC).map(([k, v]) => `<button class="${P.accent === k ? 'on' : ''}" data-a="gvoSet" data-k="accent" data-v="${k}"><i style="background:${v}"></i><small>${GV_ACC_L[k]}</small></button>`).join('')}</div></div>
    <div class="gvo-c"><h3>Identité</h3><small class="gv-mut">Le logo et la couverture se règlent dans « Votes » (modifier le concours).</small><label class="gv-f">Slogan<input data-i="gvoTxt" data-k="slogan" maxlength="120" value="${esc(P.slogan)}" placeholder="Votre slogan"></label><label class="gv-f">Message d'accueil<textarea data-i="gvoTxt" data-k="welcome" maxlength="600" rows="3" placeholder="Un mot pour inviter le public à voter">${esc(P.welcome)}</textarea></label></div>
    <div class="gvo-c"><h3>Résultats</h3><div class="gvo-th">${[['live', 'En direct', 'Classement et nombre de votes visibles.'], ['rank', 'Classement seul', 'Positions visibles, nombre de votes masqué.'], ['hidden', 'Masqués', 'Résultats révélés le soir de la cérémonie.']].map(([k, t, s]) => `<button class="${P.results === k ? 'on' : ''}" data-a="gvoSet" data-k="results" data-v="${k}"><span><b>${t}</b><small>${s}</small></span></button>`).join('')}</div><small class="gv-mut">Ce choix règle ce qui est affiché sur la page publique.</small></div>
    <div class="gvo-c"><h3>Sections affichées</h3>${sw('countdown', 'Compte à rebours', 'Temps restant avant la clôture des votes.', 'clock')}${sw('ranking', 'Classement en direct', 'Le podium et les positions des candidats.', 'trophy')}${sw('votes', 'Nombre de votes', 'Affiché sous chaque candidat.', 'chart')}${sw('partners', 'Partenaires et sponsors', 'Logos en bas de la page.', 'star')}${sw('whatsapp', 'Bouton « Partager sur WhatsApp »', 'Pour faire voter vos proches en un clic.', 'msg')}</div>
    <div class="gvo-c"><div class="row between"><h3>Partenaires et sponsors</h3><label class="gv-btn o s">${ic('plus')} Ajouter<input type="file" accept="image/jpeg,image/png,image/webp" data-ch="gvoLogo" hidden></label></div><div class="gvo-ptn">${P.partners.length ? P.partners.map((x, i) => `<div><img src="${esc(x.logo)}" alt=""><button class="gv-ib" data-a="gvoPtnDel" data-i="${i}" aria-label="Retirer">×</button></div>`).join('') : '<p class="gv-mut">Aucun logo.</p>'}</div></div>
  </div><aside class="gvo-c gvo-prev"><small class="gv-kick">APERÇU</small><div class="gvo-phone"><div class="gvo-phone-in gv gv-${P.theme}" style="${gvStyle(P)}"><div class="gv-hero mini" style="${safeUrl(c.banner_url || c.image_url) ? `background-image:linear-gradient(180deg,rgba(11,17,36,.5),rgba(11,17,36,.9)),url('${esc(c.banner_url || c.image_url)}')` : ''}"><span class="gv-kick">CONCOURS OFFICIEL</span><b class="gv-h1 xs">${esc(c.name)}</b>${P.slogan ? `<small>${esc(P.slogan)}</small>` : ''}${P.show.countdown ? gvCd(c.ends_at) : ''}<span class="gv-btn s full">Voter maintenant</span></div><div class="gv-grid mini">${[1, 2, 3, 4].map(n => `<div class="gv-card"><div class="gv-ph">${gvNum(n)}</div><div class="gv-cb"><span class="gv-cn">Candidat(e)</span>${P.show.votes && P.results === 'live' ? '<small>[N] votes</small>' : ''}<span class="gv-btn s">Voter</span></div></div>`).join('')}</div></div></div><small class="gv-mut">Touchez un thème, une couleur ou une section pour voir le résultat, puis « Publier les modifications ».</small></aside></div></div></div>`;
};
Object.assign(A, {
  gvoDays(el) { UI.gvoDays = +el.dataset.v; render(); },
  gvoPg(el) { UI.gvoPg = +el.dataset.v; render(); },
  gvCopy(el) { navigator.clipboard.writeText(el.dataset.v).then(() => toast('Lien copié.'), () => toast(el.dataset.v)); },
  gvQr(el) { modal(`<h2>${esc(el.dataset.t || 'QR code')}</h2><div style="background:#fff;padding:16px;border-radius:14px;max-width:280px;margin:0 auto">${qrSvg(el.dataset.v)}</div><p class="xs mut" style="text-align:center;word-break:break-all">${esc(el.dataset.v)}</p><div class="row"><button class="btn" style="flex:1" data-a="print">Imprimer</button><button class="btn ghost" data-a="close">Fermer</button></div>`); },
  gvoSet(el) { UI.gvoP.p = { ...UI.gvoP.p, [el.dataset.k]: el.dataset.v }; render(); },
  gvoPtnDel(el) { const L = [...UI.gvoP.p.partners]; L.splice(+el.dataset.i, 1); UI.gvoP.p = { ...UI.gvoP.p, partners: L }; render(); },
  async gvoSave(el) { try { await rpc2('set_vote_page', { p_id: el.dataset.id, p: UI.gvoP.p }); XC = null; UI.gvoP = null; toast('Page publique mise à jour.'); await render(); } catch (e) { toast(/function|schema cache/i.test(e.message) ? 'La base v21 n\'est pas encore installée.' : e.message); } },
});
Object.assign(I, {
  gvoQ(v) { UI.gvoQ = v; UI.gvoPg = 1; const el = document.activeElement, pos = el && el.selectionStart; render().then(() => { const n = $('[data-i="gvoQ"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* champ */ } } }); },
  gvoTxt(v) { const k = document.activeElement && document.activeElement.dataset.k; if (k && UI.gvoP) UI.gvoP.p = { ...UI.gvoP.p, [k]: v }; },
});
document.addEventListener('change', async e => {
  const el = e.target, k = el.dataset && el.dataset.ch;
  if (k === 'gvoShow' && UI.gvoP) { UI.gvoP.p = { ...UI.gvoP.p, show: { ...UI.gvoP.p.show, [el.dataset.k]: el.checked } }; render(); }
  if (k === 'gvoLogo' && UI.gvoP) { const file = el.files && el.files[0]; if (!file) return; try { const u = await uploadImage(file); UI.gvoP.p = { ...UI.gvoP.p, partners: [...UI.gvoP.p.partners, { logo: u, name: '' }].slice(0, 12) }; render(); toast('Logo ajouté : pensez à publier les modifications.'); } catch (x) { toast(x.message); } }
});

/* =====================================================================
   3. CAGNOTTES AU MÊME STYLE
   ===================================================================== */
VIEWS.cagnotte = async p => {
  const [x, T, R] = await Promise.all([q(sb.from('pots').select('*').eq('id', p[1]).maybeSingle()), rpc2('pot_totals').catch(() => []), rpc2('pot_recent', { p_pot: p[1] }).catch(() => [])]);
  if (!x) return vNotFound(); const t = T.find(z => z.pot_id === x.id) || {}, s = +(t.collected || 0), st = pStatus(x, s), open = st[0] === 'En cours' || st[0] === 'Objectif atteint', P = gvPage(x), O = await orgInfo(x.organizer_id);
  const pct = Math.min(100, s / x.goal * 100), days = Math.max(0, Math.ceil((ts(x.ends_at) - Date.now()) / DAY)), url = location.origin + location.pathname + '#/cagnotte/' + x.id, presets = [5000, 10000, 25000, 50000, 100000].filter(v => v >= (+x.min_amount || 0) && (!x.max_amount || v <= x.max_amount));
  return `<div class="gv gv-${P.theme}" style="${gvStyle(P)}"><div class="gv-bar"><div class="gv-wrap gv-bar-in"><a class="gv-org" href="#/cagnottes">${O && safeUrl(O.logo) ? `<img src="${esc(O.logo)}" alt="">` : `<span>${esc(initials(x.org_name || 'FB'))}</span>`}<span><b>${esc(x.org_name || '')}</b><small>Cagnotte</small></span></a><nav class="gv-nav"><a href="#/cagnottes">Toutes les cagnottes</a></nav><button class="gv-ib" data-a="shareLink" data-url="${esc(url)}" data-title="${esc(x.name)}" aria-label="Partager">${ic('arrow')}</button>${open ? `<a class="gv-btn s" href="#" data-a="gvJump" data-v="gp-give">${ic('heart')} Contribuer</a>` : ''}</div></div>
  <section class="gv-hero" style="${safeUrl(x.image_url) ? `background-image:linear-gradient(180deg,rgba(11,17,36,.55),rgba(11,17,36,.92)),url('${esc(x.image_url)}')` : ''}"><div class="gv-wrap gv-hero-in"><div class="gv-pres"><span>${esc(x.org_name || '')} présente</span></div><div class="gv-orn"><i></i>◆<i></i></div><span class="gv-kick">CAGNOTTE SOLIDAIRE</span><h1 class="gv-h1">${esc(x.name)}</h1>${P.slogan ? `<p class="gv-lead">${esc(P.slogan)}</p>` : ''}
    <div class="gp-goal"><div class="row between"><b>${money(s, x.currency)}</b><span>sur ${money(x.goal, x.currency)}</span></div><div class="gv-bar2 big"><i style="width:${pct.toFixed(1)}%"></i></div><div class="row between"><small>${Math.round(s / x.goal * 100)} % de l'objectif</small><small>${num(t.contributors || 0)} contribution(s)</small></div></div>
    ${P.show.countdown && open && ts(x.ends_at) > Date.now() ? gvCd(x.ends_at, true) : `<span class="gv-tag ${open ? '' : 'd'}">${esc(st[0])}</span>`}
    ${open ? `<div class="gv-hb"><a class="gv-btn l" href="#" data-a="gvJump" data-v="gp-give">${ic('heart')} Contribuer maintenant</a></div>` : ''}<p class="gv-sec">${ic('shield')} Paiement sécurisé · Orange Money · MTN MoMo · Carte bancaire</p></div></section>
  <div class="gv-wrap"><div class="gv-stats"><div><b>${money(s, x.currency)}</b><small>collectés</small></div><div><b>${Math.round(pct)} %</b><small>de l'objectif</small></div><div><b>${num(t.contributors || 0)}</b><small>contributions</small></div><div><b>${open ? days + ' j' : '—'}</b><small>${open ? 'avant la fin' : 'collecte terminée'}</small></div></div></div>
  <section class="gv-sec2"><div class="gv-wrap gv-cp-in gp">
    <div class="stack">${P.welcome ? `<p class="gv-welcome">${esc(P.welcome)}</p>` : ''}${x.description ? `<div><span class="gv-kick">LE PROJET</span><div class="gv-prose">${paras(x.description)}</div></div>` : ''}
      ${(x.gallery || []).length ? `<div class="gp-gal">${x.gallery.map(u => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer"><img src="${esc(u)}" alt="" loading="lazy"></a>`).join('')}</div>` : ''}
      <div class="gv-box"><h3>Dernières contributions</h3>${R.length ? R.map(c => `<div class="gp-r"><span class="gv-lav"><span class="gv-ini">${esc(initials(c.name))}</span></span><span><b>${esc(c.name)}</b>${c.message ? `<small>« ${esc(c.message)} »</small>` : ''}<small>${dtFmt(c.at)}</small></span><b>${money(c.amount)}</b></div>`).join('') : '<p class="gv-mut">Soyez le premier à contribuer !</p>'}</div></div>
    <div>${open ? `<form class="gv-box sticky2" data-f="contrib3" data-pot="${x.id}" data-name="${esc(x.name)}" data-cur="${esc(x.currency)}" id="gp-give"><h3>Je contribue</h3><p class="gv-mut">Choisissez un montant${+x.min_amount ? ' (minimum ' + money(x.min_amount, x.currency) + ')' : ''}.</p>
      <div class="gv-packs chips">${presets.map(v => `<button type="button" class="gv-pack chip" data-a="preset" data-v="${v}"><b>${num(v)}</b><small>${esc(x.currency)}</small></button>`).join('')}</div>
      <label class="gv-f">Autre montant<input name="amount" type="number" min="${Math.max(1, x.min_amount)}" ${x.max_amount ? `max="${x.max_amount}"` : ''} step="1" required placeholder="Montant (${esc(x.currency)})"></label>
      <button class="gv-btn l full">${ic('lock')} Contribuer</button><div class="gv-trust"><span>${ic('shield')} Paiement sécurisé</span><span>${ic('check')} Contribution tracée</span><span>${ic('user')} Anonymat possible</span></div></form>`
      : `<div class="gv-box"><h3>${esc(st[0])}</h3><p class="gv-mut">Cette collecte n'accepte plus de contributions. Merci à tous les contributeurs !</p></div>`}
      ${P.show.whatsapp ? `<div class="gv-share"><span><b>Faites connaître la cagnotte</b><small>Chaque partage compte.</small></span><a class="gv-btn o s" href="${waUrl('Soutenez « ' + x.name + ' » :', url)}" target="_blank" rel="noopener noreferrer">WhatsApp</a></div>` : ''}</div></div></section>
  ${gvFoot(O, x.name, 'pot')}</div>`;
};
VIEWS.cagnottes = async () => {
  const [Pt, T] = await Promise.all([q(sb.from('pots').select('*').eq('is_public', true).order('created_at', { ascending: false })), rpc2('pot_totals').catch(() => [])]);
  const tot = Object.fromEntries(T.map(t => [t.pot_id, t])), L = Pt.filter(x => x.published !== false && !x.suspended);
  return `<div class="gv gv-gala"><section class="gv-hero sm"><div class="gv-wrap gv-hero-in"><span class="gv-kick">CAGNOTTES</span><h1 class="gv-h1">Participez à un projet <em>qui compte</em></h1><p class="gv-lead">Chaque contribution est confirmée et tracée.</p></div></section>
  <div class="gv-wrap gv-sec2">${L.length ? `<div class="gv-grid">${L.map(x => { const s = +(tot[x.id]?.collected || 0), st = pStatus(x, s); return `<a class="gv-card camp" href="#/cagnotte/${x.id}" style="${gvStyle(gvPage(x))}"><div class="gv-ph" style="${safeUrl(x.image_url) ? `background-image:url('${esc(x.image_url)}')` : ''}"><span class="gv-tag ${st[0] === 'En cours' ? '' : 'd'}">● ${esc(st[0])}</span></div><div class="gv-cb"><small>${esc(x.org_name || '')}</small><span class="gv-cn">${esc(x.name)}</span><div class="gv-cv"><b>${money(s, x.currency)}</b><small>sur ${money(x.goal, x.currency)}</small></div><div class="gv-bar2"><i style="width:${Math.min(100, s / x.goal * 100).toFixed(1)}%"></i></div><span class="gv-btn s">Contribuer</span></div></a>`; }).join('')}</div>` : '<p class="gv-mut">Aucune cagnotte pour le moment.</p>'}</div></div>`;
};
// La page publique pleine largeur : sans les marges de la page normale.
const _render22 = render;
render = async function () { document.body.classList.toggle('gv-page', /^#\/(vote|candidat|classement|ceremonie|votes|cagnotte|cagnottes)(\/|$)/.test(location.hash || '')); return _render22.apply(this, arguments); };

Object.assign(EN, { 'Voter maintenant': 'Vote now', 'Voir le classement': 'See ranking', 'Comment voter': 'How to vote', 'Classement': 'Ranking', 'Merci !': 'Thank you!', 'Contribuer': 'Contribute' });

// boot() est désormais appelé par modules23.js.
