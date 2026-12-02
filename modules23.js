'use strict';
/* FatiBillets — v29 : espace organisateur « Votes » et « Cagnottes » au style gala (maquette « Site & application-1 »).
   Votes : liste des concours en cartes, création / modification en 5 étapes (informations, calendrier, votes et tarifs,
   résultats, paiements) avec aperçu de la carte, récapitulatif et « Avant de publier ».
   Cagnottes : liste en cartes, contributions, création / modification en étapes avec aperçu.
   L'enregistrement passe par les fonctions existantes (voteSave, potSave13) ; le style de page par set_vote_page / set_pot_page.
   Chargé après modules22.js. */

const GVC_CATS = ['Miss', 'Mister', 'Miss & Mister', 'Talents', 'Musique', 'Awards', 'Autre'];
const gvcRate = k => { const S = (DATA && DATA.settings) || {}; return typeof S[k] === 'number' ? S[k] : null; };
const gvcSec = (n, id, t, s, body, done) => `<section class="gvo-c gvc-sec" id="${id}"><div class="gvc-sh"><span class="gv-rn">${n}</span><div><h2>${t}</h2><p class="gv-mut">${s}</p></div><span class="gvc-badge ${done ? 'ok' : ''}">● ${done ? 'Terminé' : 'À compléter'}</span></div>${body}</section>`;
const gvcSw = (name, on, t, s) => `<div class="gvo-sw"><span><b>${t}</b><small>${s}</small></span><label class="sw17"><input type="checkbox" name="${name}" ${on ? 'checked' : ''}><i></i></label></div>`;
const gvcFile = (name, label, url, hint) => `<div class="gvc-file">${safeUrl(url) ? `<img src="${esc(url)}" alt="">` : `<span class="gvc-ph">${ic('plus')}</span>`}<span><b>${label}</b><small>${hint}</small></span><label class="gv-btn o s">${ic('download')} ${url ? 'Remplacer' : 'Importer'}<input type="file" name="${name}" accept="image/jpeg,image/png,image/webp" hidden onchange="gvcPrev(this)"></label></div>`;
window.gvcPrev = inp => { const f = inp.files && inp.files[0], box = inp.closest('.gvc-file'); if (!f || !box) return; const u = URL.createObjectURL(f); let i = box.querySelector('img'); if (!i) { box.querySelector('.gvc-ph').outerHTML = '<img alt="">'; i = box.querySelector('img'); } i.src = u; gvcSum(inp.form); };
const stepsBar = (L, cur) => `<div class="gvc-steps">${L.map(([id, t], i) => `<a href="#" data-a="gvcGo" data-v="${id}" class="${cur[i] ? 'ok' : ''}"><span>${cur[i] ? ic('check') : ['I', 'II', 'III', 'IV', 'V'][i]}</span><b>${t}</b><small>${cur[i] ? 'Terminé' : 'À compléter'}</small></a>`).join('')}</div>`;

/* =====================================================================
   1. VOTES
   ===================================================================== */
function gvcContestForm(ed, nCands) {
  const P = gvPage(ed), pg = ed.page || {}, paid = !ed.id || +ed.price > 0, rate = gvcRate('commission_votes');
  const done = [!!ed.name, !!ed.id, !!ed.id, !!ed.id, !!ed.id];
  const L = [['gvc-1', 'Informations'], ['gvc-2', 'Calendrier'], ['gvc-3', 'Votes & tarifs'], ['gvc-4', 'Résultats'], ['gvc-5', 'Paiements']];
  return `<form class="gvc" data-f="gvcSave" data-id="${ed.id || ''}" oninput="gvcSum(this)" onchange="gvcSum(this)">
  ${gvoHead('<a href="#" data-a="vEdit" data-id="" class="gv-link">‹ Concours</a> / ' + (ed.id ? 'MODIFIER LE CONCOURS' : 'NOUVEAU CONCOURS'), ed.id ? esc(ed.name) : 'Créer un concours', 'Cinq étapes pour mettre votre concours en ligne. Seul le nom est obligatoire : tout le reste se modifie à tout moment.', `${ed.id ? `<a class="gv-btn o" href="#/vote/${ed.id}">${ic('eye')} Aperçu</a>` : ''}<button type="button" class="gv-btn o" data-a="gvcDraft">${ic('form')} Enregistrer le brouillon</button>`)}
  ${stepsBar(L, done)}
  <div class="gvc-grid"><div class="stack">
  ${gvcSec('I', 'gvc-1', 'Informations générales', 'Le nom, la catégorie et les visuels qui présentent votre concours.', `
    <label class="gv-f">Nom du concours<input name="name" required minlength="3" value="${esc(ed.name || '')}" placeholder="Ex. La Couronne d'Afrique 2027"></label>
    <b class="gv-lbl">Catégorie</b><div class="gvc-cats">${GVC_CATS.map(c => `<label><input type="radio" name="category" value="${esc(c)}" ${(pg.category || 'Miss') === c ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('')}</div>
    <label class="gv-f">Nom de l'organisateur affiché<input name="org_name" value="${esc(ed.org_name || ME.org_name || '')}"></label>
    <label class="gv-f">Description courte <span class="gv-mut">(affichée sous le titre)</span><input name="short_desc" maxlength="200" value="${esc(ed.short_desc || '')}" placeholder="Votez pour votre candidate préférée…"></label>
    <label class="gv-f">Description et règlement du concours<textarea name="description" rows="4" placeholder="Présentez votre concours : son histoire, le déroulé des votes, les récompenses, le règlement…">${esc(ed.description || '')}</textarea></label>
    <div class="gvc-files">${gvcFile('logo', 'Logo de l\'organisateur', ed.logo_url, 'PNG ou JPG carré, 3 Mo maximum')}${gvcFile('banner', 'Image de couverture', ed.banner_url, 'Format 16:9 conseillé, 1920 × 1080 px')}${gvcFile('image', 'Affiche (carte du concours)', ed.image_url, 'Affichée dans la liste des concours')}</div>`, !!ed.name)}
  ${gvcSec('II', 'gvc-2', 'Calendrier', 'Les votes s\'ouvrent et se ferment automatiquement aux heures choisies.', `
    <div class="gvc-3"><div><small class="gv-kick">OUVERTURE</small><label class="gv-f">Date et heure<input name="starts" type="datetime-local" value="${ed.id ? isoL(ed.starts_at) : ''}"></label><small class="gv-mut">Vide = maintenant</small></div>
    <div><small class="gv-kick">CLÔTURE</small><label class="gv-f">Date et heure<input name="ends" type="datetime-local" value="${ed.id ? isoL(ed.ends_at) : ''}"></label><small class="gv-mut">Vide = dans 30 jours</small></div>
    <div><small class="gv-kick">FINALE</small><label class="gv-f">Date de la cérémonie<input name="finale_at" type="date" value="${esc(String(pg.finale_at || '').slice(0, 10))}"></label><label class="gv-f">Lieu<input name="finale_place" maxlength="120" value="${esc(pg.finale_place || '')}" placeholder="Lieu de la cérémonie"></label></div></div>
    <p class="gv-mut xs">Fuseau horaire : Conakry (GMT+0).</p>
    ${gvcSw('countdown', P.show.countdown, 'Afficher le compte à rebours', 'Visible en haut de la page publique jusqu\'à la clôture.')}`, !!ed.id)}
  ${gvcSec('III', 'gvc-3', 'Votes & tarifs', 'Le prix d\'un vote et les règles qui protègent votre concours.', `
    <div class="gvc-cats two"><label><input type="radio" name="paid_only" value="1" ${paid ? 'checked' : ''} onchange="this.form.elements.price.readOnly=false"><span>Vote payant</span></label><label><input type="radio" name="paid_only" value="0" ${paid ? '' : 'checked'} onchange="const p=this.form.elements.price;p.readOnly=true;p.value=0"><span>Vote gratuit</span></label></div>
    <div class="gvc-2"><label class="gv-f">Prix d'un vote<span class="gv-tel"><input name="price" type="number" min="0" step="100" value="${ed.id ? ed.price : 1000}" ${paid ? '' : 'readonly'}><i>GNF</i></span></label><label class="gv-f">Maximum de votes par paiement<input name="max" type="number" min="1" max="10000" value="${ed.max_per_purchase || 1000}"></label></div>
    <b class="gv-lbl">Packs proposés aux votants</b><div class="gvc-packs" id="gvcPacks"></div>
    <div class="gvc-note" id="gvcNote"></div>`, !!ed.id)}
  ${gvcSec('IV', 'gvc-4', 'Résultats', 'Ce que le public voit pendant les votes.', `
    <div class="gvo-th">${[['live', 'En direct', 'Classement et nombre de votes visibles par tous.'], ['rank', 'Classement seul', 'Positions visibles, nombre de votes masqué.'], ['hidden', 'Masqués', 'Résultats révélés le soir de la cérémonie.']].map(([k, t, s]) => `<label class="gvc-opt"><input type="radio" name="results" value="${k}" ${P.results === k ? 'checked' : ''}><span><b>${t}</b><small>${s}</small></span></label>`).join('')}</div>
    ${gvcSw('show_ranking', P.show.ranking, 'Classement en direct', 'Le podium et les positions sur la page publique.')}${gvcSw('show_votes', P.show.votes, 'Nombre de votes sous chaque candidat', 'Seulement si les résultats sont « En direct ».')}
    <p class="gv-mut xs">${ic('help')} Rapport officiel des résultats (PDF) disponible à tout moment depuis la liste de vos concours. Le vote du jury arrivera dans une prochaine version.</p>`, !!ed.id)}
  ${gvcSec('V', 'gvc-5', 'Paiements & publication', 'Les moyens de paiement proposés aux votants et la mise en ligne.', `
    <b class="gv-lbl">Moyens de paiement acceptés</b><div class="gvc-cats">${['Orange Money', 'MTN MoMo', 'Carte bancaire'].map(m => `<label class="on"><input type="checkbox" checked disabled><span>${ic('check')} ${m}</span></label>`).join('')}</div>
    <p class="gv-mut xs">Les paiements passent par LengoPay. Vos recettes s'ajoutent à votre solde : demandez vos reversements dans <a class="gv-link" href="#/org/finances">Finances</a>.</p>
    ${gvcSw('published', ed.published !== false, 'Concours en ligne', 'Visible du public dès l\'enregistrement. Décochez pour le garder en brouillon.')}`, !!ed.id)}
  <div class="row between gvc-act"><button type="button" class="gv-btn o" data-a="vEdit" data-id="">‹ Annuler</button><button class="gv-btn l">${ic('check')} ${ed.id ? 'Enregistrer les modifications' : 'Enregistrer et ajouter les candidats'}</button></div>
  </div>
  <aside class="gvc-side"><div class="gvo-c"><small class="gv-kick">APERÇU DE LA CARTE</small><div class="gvc-card" id="gvcCard" style="${safeUrl(ed.banner_url || ed.image_url) ? `background-image:linear-gradient(180deg,transparent 30%,rgba(8,13,28,.92)),url('${esc(ed.banner_url || ed.image_url)}')` : ''}"><span class="gv-tag">● Votes ouverts</span><b id="gvcCardT">${esc(ed.name || 'Nom du concours')}</b><small id="gvcCardO">Organisé par ${esc(ed.org_name || ME.org_name || '')}</small></div></div>
    <div class="gvo-c"><h3>Récapitulatif</h3><div class="gvo-dl" id="gvcSum"></div></div>
    <div class="gvo-c"><h3>Avant de publier</h3><div class="gvc-chk" id="gvcChk" data-cands="${nCands}"></div><button class="gv-btn full">${ic('check')} ${ed.id ? 'Enregistrer' : 'Enregistrer le concours'}</button><p class="gv-mut xs" style="text-align:center">Vous pourrez tout modifier ensuite.</p></div></aside></div></form>`;
}
window.gvcSum = form => {
  if (!form || !form.elements) return; const g = n => form.elements[n], val = n => (g(n) && g(n).value) || '';
  const paid = (form.querySelector('[name="paid_only"]:checked') || {}).value !== '0', price = paid ? +val('price') || 0 : 0, max = +val('max') || 1000, rate = gvcRate('commission_votes');
  const cat = (form.querySelector('[name="category"]:checked') || {}).value || '—', res = { live: 'En direct', rank: 'Classement seul', hidden: 'Masqués' }[(form.querySelector('[name="results"]:checked') || {}).value || 'live'];
  const dt = v => v ? dFmt(v) : '';
  const t = $('#gvcCardT'), o = $('#gvcCardO'); if (t) t.textContent = val('name') || 'Nom du concours'; if (o) o.textContent = 'Organisé par ' + (val('org_name') || '');
  const packs = [1, 5, 10, 50, 100].filter(n => n <= max), pk = $('#gvcPacks'); if (pk) pk.innerHTML = paid ? packs.map(n => `<div class="gv-pack ${n === 10 ? 'on' : ''}"><b>${n}</b><small>vote${n > 1 ? 's' : ''}</small><span>${money(n * price)}</span>${n === 10 ? '<em>Populaire</em>' : ''}</div>`).join('') : '<p class="gv-mut">Vote gratuit : un vote à la fois.</p>';
  const nt = $('#gvcNote'); if (nt) nt.innerHTML = paid && price ? `${ic('help')} Pour un vote à <b>${money(price)}</b>, vous recevez <b>${rate == null ? '—' : money(Math.round(price * (1 - rate)))}</b> après la commission FatiBillet${rate == null ? ' (taux fixé par la Direction)' : ' de <b>' + Math.round(rate * 1000) / 10 + ' %</b>'}.` : '';
  const s = $('#gvcSum'); if (s) s.innerHTML = [['Catégorie', cat], ['Votes', val('starts') || val('ends') ? 'Du ' + (dt(val('starts')) || 'maintenant') + ' au ' + (dt(val('ends')) || '+30 jours') : 'Dès maintenant, 30 jours'], ['Finale', [dt(val('finale_at')), val('finale_place')].filter(Boolean).join(' · ') || '—'], ['Prix du vote', price ? money(price) : 'Gratuit'], ['Packs', paid ? packs.join(', ') + ' votes' : '—'], ['Résultats', res], ['Paiements', '3 moyens acceptés']].map(([a, b]) => `<span>${a}</span><b>${esc(b)}</b>`).join('');
  const ck = $('#gvcChk'); if (ck) { const n = +ck.dataset.cands; ck.innerHTML = [['Informations générales', val('name').trim().length >= 3], ['Calendrier', true], ['Votes & tarifs', !paid || price > 0], ['Au moins 2 candidats (' + n + ' ajouté' + (n > 1 ? 's' : '') + ')', n >= 2], ['Image de couverture', !!form.querySelector('.gvc-file img')]].map(([l, ok]) => `<span class="${ok ? 'ok' : ''}">${ok ? ic('check') : ''}</span><em>${esc(l)}</em>`).join(''); }
};
F.gvcSave = async (f, form) => {
  const draft = form.dataset.draft === '1'; delete form.dataset.draft;
  if (draft) f.delete('published');
  const page = { ...gvPage({}), category: f.get('category') || '', finale_at: f.get('finale_at') || '', finale_place: (f.get('finale_place') || '').trim(), results: f.get('results') || 'live' };
  const id0 = form.dataset.id;
  if (id0) { const ed = await q(sb.from('vote_campaigns').select('page').eq('id', id0).maybeSingle()).catch(() => null); Object.assign(page, { ...gvPage(ed), category: page.category, finale_at: page.finale_at, finale_place: page.finale_place, results: page.results }); }
  page.show = { ...page.show, countdown: !!f.get('countdown'), ranking: !!f.get('show_ranking'), votes: !!f.get('show_votes') };
  await F.voteSave(f, form);
  let id = id0; if (!id) { try { const L = await q(sb.from('vote_campaigns').select('id').eq('organizer_id', ME.id).order('created_at', { ascending: false }).limit(1)); id = L[0] && L[0].id; } catch (e) { /* sans réglages */ } }
  if (id) { try { await rpc2('set_vote_page', { p_id: id, p: page }); } catch (e) { toast('Concours enregistré. Réglages de page : ' + (/function|schema/i.test(e.message) ? 'base v21/v22 à installer.' : e.message)); } }
  if (draft) toast('Brouillon enregistré.');
};
ORG_R.votes = async () => {
  const [C, X] = await Promise.all([q(sb.from('vote_campaigns').select('*').eq('organizer_id', ME.id).order('created_at', { ascending: false })), extras().catch(() => ({ campaigns: [] }))]);
  await loadData().catch(() => null);
  const ids = C.map(c => c.id), CD = ids.length ? await q(sb.from('vote_candidates').select('id,campaign_id').in('campaign_id', ids)).catch(() => []) : [];
  const stats = Object.fromEntries((X.campaigns || []).map(c => [c.id, c])), ed = UI.vEdit === 'new' ? {} : C.find(c => c.id === UI.vEdit);
  if (ed) return `<div class="gv gv-gala gvo"><div class="gvo-in">${gvcContestForm(ed, CD.filter(x => x.campaign_id === ed.id).length)}</div></div>`;
  const card = c => { const s = stats[c.id] || {}, R = s.results || [], tot = R.reduce((a, x) => a + +x.votes, 0), n = CD.filter(x => x.campaign_id === c.id).length, st = cStatus(c), cat = (c.page || {}).category;
    return `<div class="gvc-item"><div class="gvc-img" style="${safeUrl(c.banner_url || c.image_url) ? `background-image:url('${esc(c.banner_url || c.image_url)}')` : ''}"><span class="gv-tag ${c.published === false ? 'd' : st[0] === 'Ouvert' ? '' : 'd'}">● ${c.published === false ? 'Brouillon' : st[0] === 'Ouvert' ? 'En cours' : esc(st[0])}</span>${cat ? `<em>${esc(cat)}</em>` : ''}</div>
    <div class="gvc-ib"><h3>${esc(c.name)}</h3><small class="gv-mut">${ic('cal')} Du ${dFmt(c.starts_at)} au ${dFmt(c.ends_at)} · ${+c.price ? money(c.price, c.currency) + ' / vote' : 'vote gratuit'}</small>
      <div class="gvc-k"><span><b>${num(tot)}</b><small>votes</small></span><span><b>${money(s.revenue || 0, c.currency)}</b><small>recettes</small></span><span><b>${n}</b><small>candidats</small></span><span><b>${R[0] && +R[0].votes ? esc(R[0].name) : '—'}</b><small>en tête</small></span></div>
      <div class="gvc-a"><a class="gv-btn s" href="#/org/concours/${c.id}">${ic('chart')} Tableau de bord</a><a class="gv-btn o s" href="#/org/candidats/${c.id}">${ic('users')} Candidats (${n})</a><button class="gv-btn o s" data-a="vEdit" data-id="${c.id}">Modifier</button><a class="gv-btn o s" href="#/org/pagevote/${c.id}">Page publique</a>
      <details class="gvc-more"><summary class="gv-btn o s">•••</summary><div><a href="#/vote/${c.id}">${ic('eye')} Voir la page</a><button data-a="shareLink" data-url="${esc(location.origin + location.pathname + '#/vote/' + c.id)}" data-title="${esc(c.name)}">${ic('arrow')} Copier le lien</button><button data-a="voteReport" data-id="${c.id}">${ic('form')} Rapport PDF</button><button data-a="voteCsv" data-id="${c.id}" data-name="${esc(c.name)}">${ic('download')} Excel / CSV</button><button data-a="online13" data-kind="vote" data-id="${c.id}" data-on="${c.published === false ? 1 : 0}">${ic('eye')} ${c.published === false ? 'Mettre en ligne' : 'Mettre hors ligne'}</button><button class="red17" data-a="del13" data-kind="vote" data-id="${c.id}" data-name="${esc(c.name)}">${ic('trash')} Supprimer</button></div></details></div></div></div>`; };
  return `<div class="gv gv-gala gvo"><div class="gvo-in">${gvoHead('ESPACE ORGANISATEUR', 'Concours', 'Créez et gérez vos concours de vote : miss, talents, awards…', `<button class="gv-btn" data-a="vEdit" data-id="new">${ic('plus')} Créer un concours</button>`)}
  ${C.length ? `<div class="gvc-list">${C.map(card).join('')}</div>` : `<div class="gvo-c gvc-empty"><span class="gv-rn">${ic('trophy')}</span><h2>Aucun concours pour le moment</h2><p class="gv-mut">Créez votre premier concours en quelques minutes : seul le nom est obligatoire.</p><button class="gv-btn l" data-a="vEdit" data-id="new">${ic('plus')} Créer un concours</button></div>`}</div></div>`;
};

/* =====================================================================
   2. CAGNOTTES
   ===================================================================== */
function gvcPotForm(ed) {
  const P = gvPage(ed), L = [['gpc-1', 'Informations'], ['gpc-2', 'Calendrier'], ['gpc-3', 'Montants'], ['gpc-4', 'Page & publication']], done = [!!ed.name, !!ed.id, !!ed.id, !!ed.id];
  return `<form class="gvc" data-f="gvcPot" data-id="${ed.id || ''}" oninput="gvcPotSum(this)" onchange="gvcPotSum(this)">
  ${gvoHead('<a href="#" data-a="pEdit" data-id="" class="gv-link">‹ Cagnottes</a> / ' + (ed.id ? 'MODIFIER LA CAGNOTTE' : 'NOUVELLE CAGNOTTE'), ed.id ? esc(ed.name) : 'Créer une cagnotte', 'Quatre étapes pour lancer votre collecte.', ed.id ? `<a class="gv-btn o" href="#/cagnotte/${ed.id}">${ic('eye')} Aperçu</a>` : '')}
  ${stepsBar(L, done)}
  <div class="gvc-grid"><div class="stack">
  ${gvcSec('I', 'gpc-1', 'Informations', 'Le titre, l\'histoire et les visuels de votre collecte.', `
    <label class="gv-f">Titre de la cagnotte<input name="name" required minlength="3" value="${esc(ed.name || '')}" placeholder="Ex. Soutien aux sinistrés de Kaloum"></label>
    <label class="gv-f">Le projet<textarea name="description" rows="5" required placeholder="Expliquez pourquoi vous collectez, à quoi servira l'argent…">${esc(ed.description || '')}</textarea></label>
    <div class="gvc-files">${gvcFile('image', 'Affiche / couverture', ed.image_url, 'Format 16:9 conseillé, 3 Mo maximum')}</div>
    <b class="gv-lbl">Photos (12 maximum)</b>${(ed.gallery || []).length ? `<div class="gal-edit">${ed.gallery.map(u => `<label><img src="${esc(u)}" alt=""><span class="xs"><input type="checkbox" name="keep" value="${esc(u)}" checked> garder</span></label>`).join('')}</div>` : ''}<label class="gv-f">Ajouter des photos<input name="photos" type="file" multiple accept="image/jpeg,image/png,image/webp"></label>`, !!ed.name)}
  ${gvcSec('II', 'gpc-2', 'Calendrier', 'La collecte s\'ouvre et se ferme automatiquement.', `
    <div class="gvc-2"><label class="gv-f">Début de la collecte<input name="starts" type="datetime-local" required value="${ed.id ? isoL(ed.starts_at) : isoL(Date.now())}"></label><label class="gv-f">Fin de la collecte<input name="ends" type="datetime-local" required value="${ed.id ? isoL(ed.ends_at) : isoL(Date.now() + 30 * DAY)}"></label></div>
    ${gvcSw('countdown', P.show.countdown, 'Afficher le compte à rebours', 'Visible en haut de la page de la cagnotte.')}`, !!ed.id)}
  ${gvcSec('III', 'gpc-3', 'Montants', 'L\'objectif et les limites de chaque contribution.', `
    <div class="gvc-3"><label class="gv-f">Objectif<span class="gv-tel"><input name="goal" type="number" min="1000" step="1000" required value="${ed.goal || ''}"><i>GNF</i></span></label><label class="gv-f">Contribution minimum<span class="gv-tel"><input name="min" type="number" min="0" step="500" value="${ed.id ? ed.min_amount : 5000}"><i>GNF</i></span></label><label class="gv-f">Contribution maximum<span class="gv-tel"><input name="max" type="number" min="0" step="500" value="${ed.max_amount || ''}" placeholder="Sans limite"><i>GNF</i></span></label></div>
    <div class="gvc-note" id="gpcNote"></div>`, !!ed.id)}
  ${gvcSec('IV', 'gpc-4', 'Page & publication', 'Le style de la page et sa visibilité.', `
    <b class="gv-lbl">Thème</b><div class="gvc-cats two">${[['gala', 'Gala nuit'], ['ivoire', 'Ivoire classique']].map(([k, t]) => `<label><input type="radio" name="theme" value="${k}" ${P.theme === k ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
    <b class="gv-lbl">Couleur d'accent</b><div class="gvc-acc">${Object.entries(GV_ACC).map(([k, v]) => `<label title="${GV_ACC_L[k]}"><input type="radio" name="accent" value="${k}" ${P.accent === k ? 'checked' : ''}><i style="background:${v}"></i><small>${GV_ACC_L[k]}</small></label>`).join('')}</div>
    <label class="gv-f">Slogan<input name="slogan" maxlength="120" value="${esc(P.slogan)}" placeholder="Ensemble, faisons la différence"></label><label class="gv-f">Message d'accueil<textarea name="welcome" rows="2" maxlength="600">${esc(P.welcome)}</textarea></label>
    ${gvcSw('whatsapp', P.show.whatsapp, 'Bouton « Partager sur WhatsApp »', 'Pour faire connaître la cagnotte en un clic.')}
    ${gvcSw('public', ed.is_public !== false, 'Visible dans la liste publique', 'Sinon, accessible seulement par le lien.')}${gvcSw('published', ed.published !== false, 'Cagnotte en ligne', 'Décochez pour la garder en brouillon.')}`, !!ed.id)}
  <div class="row between gvc-act"><button type="button" class="gv-btn o" data-a="pEdit" data-id="">‹ Annuler</button><button class="gv-btn l">${ic('check')} ${ed.id ? 'Enregistrer les modifications' : 'Créer la cagnotte'}</button></div></div>
  <aside class="gvc-side"><div class="gvo-c"><small class="gv-kick">APERÇU</small><div class="gvc-card" style="${safeUrl(ed.image_url) ? `background-image:linear-gradient(180deg,transparent 30%,rgba(8,13,28,.92)),url('${esc(ed.image_url)}')` : ''}"><span class="gv-tag">● En cours</span><b id="gpcT">${esc(ed.name || 'Titre de la cagnotte')}</b><div class="gv-bar2"><i style="width:${ed.goal ? Math.min(100, (+ed.collected || 0) / ed.goal * 100) : 0}%"></i></div><small id="gpcG">${money(+ed.collected || 0)} sur ${money(ed.goal || 0)}</small></div></div>
    <div class="gvo-c"><h3>Récapitulatif</h3><div class="gvo-dl" id="gpcSum"></div></div><div class="gvo-c"><button class="gv-btn full">${ic('check')} Enregistrer</button></div></aside></div></form>`;
}
window.gvcPotSum = form => {
  if (!form || !form.elements) return; const val = n => (form.elements[n] && form.elements[n].value) || '', rate = gvcRate('commission_donations');
  const t = $('#gpcT'); if (t) t.textContent = val('name') || 'Titre de la cagnotte'; const g = $('#gpcG'); if (g) g.textContent = 'Objectif : ' + money(+val('goal') || 0);
  const n = $('#gpcNote'); if (n) n.innerHTML = `${ic('help')} Sur une contribution de <b>${money(10000)}</b>, vous recevez <b>${rate == null ? '—' : money(Math.round(10000 * (1 - rate)))}</b> après la commission FatiBillet${rate == null ? ' (taux fixé par la Direction)' : ' de ' + Math.round(rate * 1000) / 10 + ' %'}.`;
  const s = $('#gpcSum'); if (s) s.innerHTML = [['Objectif', money(+val('goal') || 0)], ['Minimum', money(+val('min') || 0)], ['Maximum', +val('max') ? money(+val('max')) : 'Sans limite'], ['Du', val('starts') ? dFmt(val('starts')) : '—'], ['Au', val('ends') ? dFmt(val('ends')) : '—'], ['Paiements', 'Orange Money · MoMo · carte']].map(([a, b]) => `<span>${a}</span><b>${esc(b)}</b>`).join('');
};
F.gvcPot = async (f, form) => {
  const page = { ...gvPage({}), theme: f.get('theme') || 'gala', accent: f.get('accent') || 'or', slogan: (f.get('slogan') || '').trim(), welcome: (f.get('welcome') || '').trim() };
  page.show = { ...page.show, countdown: !!f.get('countdown'), whatsapp: !!f.get('whatsapp') };
  await F.potSave13(f, form);
  let id = form.dataset.id; if (!id) { try { const L = await q(sb.from('pots').select('id').eq('organizer_id', ME.id).order('created_at', { ascending: false }).limit(1)); id = L[0] && L[0].id; } catch (e) { /* sans réglages */ } }
  if (id) { try { await rpc2('set_pot_page', { p_id: id, p: page }); await render(); } catch (e) { toast('Cagnotte enregistrée. Réglages de page : ' + (/function|schema/i.test(e.message) ? 'base v21 à installer.' : e.message)); } }
};
ORG_R.cagnottes = async () => {
  let P = []; try { P = await rpc2('org_pots'); } catch (e) { return box('Cagnottes indisponibles', `<p class="mut">${esc(e.message)}</p>`); }
  await loadData().catch(() => null);
  let pages = {}; try { const R = await q(sb.from('pots').select('id,page').eq('organizer_id', ME.id)); pages = Object.fromEntries(R.map(x => [x.id, x.page])); } catch (e) { /* base v21 absente */ }
  P.forEach(x => { x.page = pages[x.id] || {}; }); window.__pots = P;
  const ed = UI.pEdit === 'new' ? {} : P.find(x => x.id === UI.pEdit), open = UI.pOpen;
  if (ed) return `<div class="gv gv-gala gvo"><div class="gvo-in">${gvcPotForm(ed)}</div></div>`;
  const tot = P.reduce((a, x) => a + +x.collected, 0);
  const card = x => { const st = pStatus(x, +x.collected), pc = x.goal ? Math.min(100, x.collected / x.goal * 100) : 0;
    return `<div class="gvc-item"><div class="gvc-img" style="${safeUrl(x.image_url) ? `background-image:url('${esc(x.image_url)}')` : ''}"><span class="gv-tag ${x.published === false || st[0] !== 'En cours' ? 'd' : ''}">● ${x.published === false ? 'Brouillon' : esc(st[0])}</span>${x.is_public ? '' : '<em>Privée</em>'}</div>
    <div class="gvc-ib"><h3>${esc(x.name)}</h3><small class="gv-mut">${ic('cal')} Du ${dFmt(x.starts_at)} au ${dFmt(x.ends_at)} · minimum ${money(x.min_amount, x.currency)}</small>
      <div class="gvc-goal"><div class="row between"><b>${money(x.collected, x.currency)}</b><small class="gv-mut">sur ${money(x.goal, x.currency)} · ${Math.round(pc)} %</small></div><div class="gv-bar2 big"><i style="width:${pc.toFixed(1)}%"></i></div><small class="gv-mut">${num(x.contributors)} contribution(s)</small></div>
      <div class="gvc-a"><button class="gv-btn s" data-a="pOpen" data-id="${x.id}">${ic('list')} ${open === x.id ? 'Masquer' : 'Contributions (' + num(x.contributors) + ')'}</button><button class="gv-btn o s" data-a="pEdit" data-id="${x.id}">Modifier</button><a class="gv-btn o s" href="#/cagnotte/${x.id}">${ic('eye')} Voir la page</a>
      <details class="gvc-more"><summary class="gv-btn o s">•••</summary><div><button data-a="shareLink" data-url="${esc(location.origin + location.pathname + '#/cagnotte/' + x.id)}" data-title="${esc(x.name)}">${ic('arrow')} Copier le lien</button>${x.last.length ? `<button data-a="potCsv" data-id="${x.id}">${ic('download')} Excel / CSV</button>` : ''}<button data-a="online13" data-kind="pot" data-id="${x.id}" data-on="${x.published === false ? 1 : 0}">${ic('eye')} ${x.published === false ? 'Mettre en ligne' : 'Mettre hors ligne'}</button><button class="red17" data-a="del13" data-kind="pot" data-id="${x.id}" data-name="${esc(x.name)}">${ic('trash')} Supprimer</button></div></details></div>
      ${open === x.id ? (x.last.length ? `<div class="tw"><table class="gvo-t"><tr><th>Contributeur</th><th>Téléphone</th><th class="n">Montant</th><th>Date</th></tr>${x.last.map(l => `<tr><td>${esc(l.name)}</td><td>${l.phone ? maskP(l.phone) : '—'}</td><td class="n"><b>${money(l.amount, x.currency)}</b></td><td class="nowrap">${dtFmt(l.at)}</td></tr>`).join('')}</table></div><p class="gv-mut xs">Les 50 dernières contributions. Le nom d'un contributeur anonyme n'est jamais affiché publiquement.</p>` : '<p class="gv-mut">Aucune contribution pour le moment.</p>') : ''}</div></div>`; };
  return `<div class="gv gv-gala gvo"><div class="gvo-in">${gvoHead('ESPACE ORGANISATEUR', 'Cagnottes', 'Créez vos collectes et suivez chaque contribution.', `<button class="gv-btn" data-a="pEdit" data-id="new">${ic('plus')} Créer une cagnotte</button>`)}
  ${P.length ? `<div class="gvo-k">${[['heart', 'Cagnottes', num(P.length), num(P.filter(x => pStatus(x, +x.collected)[0] === 'En cours').length) + ' en cours'], ['cash', 'Total collecté', money(tot), 'contributions confirmées', 1], ['users', 'Contributions', num(P.reduce((a, x) => a + +x.contributors, 0)), 'toutes cagnottes'], ['chart', 'Objectifs atteints', num(P.filter(x => +x.collected >= +x.goal).length), 'sur ' + num(P.length)]].map(([i, l, v, s, hot]) => `<div class="${hot ? 'hot' : ''}"><span class="gvo-ki">${ic(i)}</span><small>${l}</small><b>${v}</b><span>${s}</span></div>`).join('')}</div><div class="gvc-list">${P.map(card).join('')}</div>`
    : `<div class="gvo-c gvc-empty"><span class="gv-rn">${ic('heart')}</span><h2>Aucune cagnotte pour le moment</h2><p class="gv-mut">Lancez votre première collecte en quelques minutes.</p><button class="gv-btn l" data-a="pEdit" data-id="new">${ic('plus')} Créer une cagnotte</button></div>`}</div></div>`;
};

Object.assign(A, {
  gvcDraft(el) { const f = el.closest('form'); if (!f) return; f.dataset.draft = '1'; const p = f.elements.published; if (p) p.checked = false; f.requestSubmit(); },
  gvcGo(el) { const s = $('#' + el.dataset.v); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  vEdit(el) { UI.vEdit = el.dataset.id || null; render().then(() => { scrollTo(0, 0); const f = $('[data-f="gvcSave"]'); if (f) gvcSum(f); }); },
  pEdit(el) { UI.pEdit = el.dataset.id || null; render().then(() => { scrollTo(0, 0); const f = $('[data-f="gvcPot"]'); if (f) gvcPotSum(f); }); },
});
// Remplit l'aperçu et le récapitulatif dès l'affichage du formulaire.
const _render23 = render;
render = async function () { const r = await _render23.apply(this, arguments); const a = $('[data-f="gvcSave"]'), b = $('[data-f="gvcPot"]'); if (a) gvcSum(a); if (b) gvcPotSum(b); return r; };
document.addEventListener('click', e => { document.querySelectorAll('details.gvc-more[open]').forEach(d => { if (!d.contains(e.target) || e.target.closest('.gvc-more div button, .gvc-more div a')) d.open = false; }); });

// boot() est désormais appelé par modules24.js.
