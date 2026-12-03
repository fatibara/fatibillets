'use strict';
/* FatiBillets — v30 : inscriptions professionnelles (maquette « Formulaire d'inscription professionnel »).
   Page de l'appel, candidature en 4 étapes (Identité, Profil, Documents, Validation) adaptée au type d'appel
   (casting, concours, recrutement, formation), page « Candidature envoyée » avec suivi et récépissé.
   Organisateur : réglages de la page de l'appel. L'envoi passe par submit_application (inchangé), le paiement par LengoPay.
   Nécessite la base v23 pour les réglages de page et le suivi détaillé. Chargé après modules23.js. */

const AP_KIND = { casting: ['Casting', 'cam'], concours: ['Concours', 'trophy'], recrutement: ['Recrutement', 'brief'], formation: ['Formation', 'form'], autre: ['Appel', 'form'] };
const AP_REG = ['Conakry', 'Kindia', 'Boké', 'Mamou', 'Labé', 'Faranah', 'Kankan', 'N\'Zérékoré', 'Hors de Guinée'];
const AP_NAT = ['Guinéenne', 'Sénégalaise', 'Malienne', 'Ivoirienne', 'Sierra-léonaise', 'Libérienne', 'Autre'];
const AP_LVL = ['Aucun diplôme', 'Brevet', 'Baccalauréat', 'BTS / DUT', 'Licence', 'Master', 'Doctorat', 'Autre'];
const AP_LBL = { first_name: 'Prénom', last_name: 'Nom', gender: 'Genre', birth_date: 'Date de naissance', nationality: 'Nationalité', whatsapp: 'Joignable sur WhatsApp', region: 'Région', city: 'Ville', address: 'Quartier ou adresse', id_type: 'Type de pièce', id_number: 'Numéro de pièce', height: 'Taille (cm)', shoe: 'Pointure', size: 'Vêtement', chest: 'Poitrine', waist: 'Taille (tour)', hips: 'Hanches', skills: 'Talents / compétences', level_exp: 'Expérience', experiences: 'Expériences', languages: 'Langues', instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', availability: 'Disponibilité', category: 'Catégorie', stage_name: 'Nom de scène', profession: 'Profession', discipline: 'Discipline', presentation: 'Présentation', awards: 'Prix et distinctions', sample: 'Extrait de prestation', publish_ok: 'Accepte la publication du profil', post: 'Poste visé', contract: 'Contrat souhaité', level: 'Niveau d\'études', field_of_study: 'Diplôme ou domaine', institution: 'Établissement', years: 'Années d\'expérience', last_job: 'Dernière expérience', salary: 'Prétentions salariales', session: 'Session', mode: 'Mode', slot: 'Créneau préféré', situation: 'Situation actuelle', domain_level: 'Niveau dans le domaine', goals: 'Attentes', funding: 'Financement', certificate: 'Attestation demandée', video_link: 'Lien vidéo', motivation: 'Motivation', source: 'Comment avez-vous connu l\'appel', newsletter: 'Souhaite être informé(e)', consents: 'Engagements acceptés' };
Object.assign(FIELD_L, AP_LBL, { full_photo: 'Photo en pied', parental: 'Autorisation parentale' });
const apPage = f => { const p = (f && f.page) || {}; return { kind: AP_KIND[p.kind] ? p.kind : 'autre', city: p.city || '', selection_dates: p.selection_dates || '', rules: p.rules || '', about: p.about || '', cover_url: p.cover_url || '', docs: Array.isArray(p.docs) ? p.docs : [], posts: p.posts || [], sessions: p.sessions || [], categories: p.categories || [] }; };
const apAge = d => { if (!d) return 99; const b = new Date(d), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return a; };
const apSt = f => f.closed || ts(f.ends_at) < Date.now() ? ['Inscriptions clôturées', 'off'] : ts(f.starts_at || 0) > Date.now() ? ['Bientôt ouvertes', 'soon'] : ['Inscriptions ouvertes', 'on'];
async function apOrg(f) { try { return await rpc2('organizer_public', { p_id: f.organizer_id }); } catch (e) { return null; } }

/* ---------- briques de formulaire ---------- */
const V = k => (UI.ap && UI.ap.v[k]) || '';
const ia = (k, l, req, attrs = '', ph = '') => `<label class="ap-f"><span>${l}${req ? ' <i>*</i>' : ''}</span><input name="${k}" value="${esc(V(k))}" ${req ? 'required' : ''} placeholder="${esc(ph)}" ${attrs}></label>`;
const ta = (k, l, req, max, ph = '') => `<label class="ap-f"><span>${l}${req ? ' <i>*</i>' : ''}</span><textarea name="${k}" rows="4" maxlength="${max}" ${req ? 'required' : ''} placeholder="${esc(ph)}" oninput="this.nextElementSibling.textContent=this.value.length+' / ${max}'">${esc(V(k))}</textarea><small class="ap-cnt">${V(k).length} / ${max}</small></label>`;
const sel = (k, l, req, opts, ph = 'Choisir') => `<label class="ap-f"><span>${l}${req ? ' <i>*</i>' : ''}</span><select name="${k}" ${req ? 'required' : ''}><option value="">${esc(ph)}</option>${opts.map(o => `<option ${V(k) === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
const seg = (k, l, req, opts) => `<div class="ap-f"><span>${l}${req ? ' <i>*</i>' : ''}</span><div class="ap-seg">${opts.map((o, i) => `<label><input type="radio" name="${k}" value="${esc(o)}" ${V(k) === o ? 'checked' : ''} ${req && !i ? 'required' : ''}><b>${esc(o)}</b></label>`).join('')}</div></div>`;
const chips = (k, l, opts, hint) => { const cur = String(V(k)).split(', '); return `<div class="ap-f"><span>${l}</span>${hint ? `<small class="ap-h">${hint}</small>` : ''}<div class="ap-chips">${opts.map(o => `<label><input type="checkbox" name="${k}" value="${esc(o)}" ${cur.includes(o) ? 'checked' : ''}><b>${ic('check')} ${esc(o)}</b></label>`).join('')}</div></div>`; };
const tel = (k, l, req) => `<label class="ap-f"><span>${l}${req ? ' <i>*</i>' : ''}</span><span class="ap-tel"><em>+224</em><input name="${k}" inputmode="tel" pattern="[0-9 ]{8,}" ${req ? 'required' : ''} value="${esc(V(k))}" placeholder="6XX XX XX XX"></span></label>`;
const soc = () => `<div class="ap-sec"><h4>Réseaux sociaux <small>(facultatif)</small></h4><div class="ap-soc">${[['instagram', 'Instagram', '@votre_compte'], ['tiktok', 'TikTok', '@votre_compte'], ['facebook', 'Facebook', 'Lien de votre page']].map(([k, l, p]) => `<label><b>${l}</b><input name="${k}" value="${esc(V(k))}" placeholder="${p}"></label>`).join('')}</div></div>`;
const fileBox = (k, l, s, req, accept, max) => { const f = UI.ap.files[k]; return `<div class="ap-doc ${f ? 'ok' : ''}"><span class="ap-di">${ic(k === 'id_doc' ? 'card' : k === 'video' ? 'cam' : k === 'cv' ? 'form' : k === 'parental' ? 'users' : 'user')}</span><div><b>${l}</b> <em class="${req ? 'req' : ''}">${req ? 'Obligatoire' : 'Facultatif'}</em><small>${s}</small>${f ? `<div class="ap-up">${ic('check')} <span>${esc(f.name)}</span><small>${(f.size / 1048576).toFixed(1).replace('.', ',')} Mo · ajouté</small><label class="ap-rep">Remplacer<input type="file" data-apf="${k}" data-max="${max}" accept="${accept}" hidden></label></div>` : `<label class="ap-add">${ic('download')} Ajouter un fichier<input type="file" data-apf="${k}" data-max="${max}" accept="${accept}" hidden></label>`}</div></div>`; };

/* ---------- étapes ---------- */
function apStep1(f) {
  const ph = UI.ap.files.photo;
  return `<div class="ap-sec"><h4>Photo portrait</h4><label class="ap-photo ${ph ? 'ok' : ''}">${ph ? `<img src="${URL.createObjectURL(ph)}" alt="">` : `<span class="ap-di">${ic('cam')}</span>`}<span><b>${ph ? 'Photo ajoutée' : 'Ajouter ma photo'} <i>*</i></b><small>Visage dégagé, fond neutre, sans filtre. JPG ou PNG, 5 Mo max.</small></span><input type="file" data-apf="photo" data-max="5" accept="image/jpeg,image/png,image/webp" hidden></label></div>
  <div class="ap-sec"><h4>Identité</h4><div class="ap-2">${ia('first_name', 'Prénom', 1, 'minlength="2" autocomplete="given-name"', 'Votre prénom')}${ia('last_name', 'Nom', 1, 'minlength="2" autocomplete="family-name"', 'Votre nom')}</div>
    ${seg('gender', 'Genre', 1, ['Femme', 'Homme'])}<div class="ap-2">${ia('birth_date', 'Date de naissance', 1, 'type="date"')}${sel('nationality', 'Nationalité', 0, AP_NAT, 'Guinéenne')}</div>
    <div class="ap-info">${ic('help')} Moins de 18 ans ? Une autorisation parentale signée vous sera demandée à l'étape 3.</div></div>
  <div class="ap-sec"><h4>Coordonnées</h4>${tel('phone', 'Téléphone', 1)}<label class="ap-ck"><input type="checkbox" name="whatsapp" value="Oui" ${V('whatsapp') !== 'Non' ? 'checked' : ''}> Joignable sur WhatsApp à ce numéro</label>
    ${ia('email', 'E-mail', 1, 'type="email" autocomplete="email"', 'nom@exemple.com')}<small class="ap-h">Votre numéro de candidature sera envoyé à cette adresse.</small>
    <div class="ap-2">${sel('region', 'Région', 0, AP_REG, 'Conakry')}${ia('city', 'Ville', 1, '', 'Ex. Ratoma')}</div>${ia('address', 'Quartier ou adresse', 0, '', 'Quartier, secteur, repère')}</div>
  <div class="ap-sec"><h4>Pièce d'identité</h4><div class="ap-2">${sel('id_type', 'Type', 1, ['Carte d\'identité', 'Passeport', 'Permis de conduire', 'Extrait de naissance'])}${ia('id_number', 'Numéro', 1, '', 'N° de la pièce')}</div></div>`;
}
function apStep2(f) {
  const P = apPage(f), k = P.kind, cfg = formCfg(f);
  let h;
  if (k === 'casting') h = `<div class="ap-sec"><h4>Morphologie</h4><div class="ap-3">${ia('height', 'Taille', 1, 'type="number" min="100" max="230"', 'cm')}${ia('shoe', 'Pointure', 0, 'type="number" min="20" max="50"', 'Ex. 39')}${sel('size', 'Vêtement', 0, ['XS', 'S', 'M', 'L', 'XL', 'XXL'], 'M')}</div><span class="ap-lb">Mensurations en cm <small>(facultatif)</small></span><div class="ap-3">${ia('chest', '', 0, 'type="number"', 'Poitrine')}${ia('waist', '', 0, 'type="number"', 'Taille')}${ia('hips', '', 0, 'type="number"', 'Hanches')}</div></div>
    <div class="ap-sec"><h4>Talents</h4>${chips('skills', '', ['Mannequinat', 'Comédie', 'Chant', 'Danse', 'Présentation', 'Humour', 'Musique', 'Sport', 'Autre'], 'Choisissez tout ce que vous savez faire.')}</div>
    <div class="ap-sec"><h4>Expérience</h4>${seg('level_exp', '', 0, ['Débutant', 'Amateur', 'Professionnel'])}${ta('experiences', 'Vos expériences', 0, 400, 'Défilés, tournages, publicités, concours… avec l\'année.')}</div>
    <div class="ap-sec"><h4>Langues parlées</h4>${chips('languages', '', ['Français', 'Soussou', 'Pular', 'Malinké', 'Kissi', 'Guerzé', 'Toma', 'Anglais', 'Arabe'])}</div>${soc()}
    <div class="ap-sec"><h4>Disponibilité</h4>${seg('availability', 'Serez-vous disponible aux dates des sélections' + (P.selection_dates ? ', ' + esc(P.selection_dates) : '') + ' ?', 1, ['Oui', 'En partie', 'Non'])}</div>`;
  else if (k === 'concours') h = `<div class="ap-sec"><h4>Votre participation</h4>${sel('category', 'Catégorie', 1, P.categories.length ? P.categories : ['Chant', 'Danse', 'Slam / poésie', 'Humour', 'Mannequinat', 'Autre'], 'Choisir une catégorie')}<div class="ap-2">${ia('stage_name', 'Nom de scène', 0, '', 'Facultatif')}${ia('profession', 'Profession', 0, '', 'Ex. étudiante')}</div></div>
    <div class="ap-sec"><h4>Votre talent</h4>${ia('discipline', 'Discipline présentée', 1, '', 'Ex. chant, slam, danse traditionnelle')}${ta('presentation', 'Présentez-vous en quelques lignes', 1, 500, 'Qui êtes-vous, d\'où venez-vous, pourquoi ce concours ?')}${ta('awards', 'Prix et distinctions', 0, 400, 'Facultatif : concours déjà remportés, scènes, titres')}</div>
    <div class="ap-sec"><h4>Extrait de prestation <small>(facultatif)</small></h4>${ia('sample', '', 0, 'type="url"', 'Lien YouTube, TikTok ou Google Drive')}</div>${soc()}
    <div class="ap-warn"><b>Si vous êtes retenu(e)</b>, votre photo, votre nom, votre ville et votre présentation pourront apparaître sur la page de vote du concours.<label class="ap-ck"><input type="checkbox" name="publish_ok" value="Oui" ${V('publish_ok') !== 'Non' ? 'checked' : ''}> J'accepte que mon profil soit publié sur la page de vote.</label></div>`;
  else if (k === 'recrutement') h = `<div class="ap-sec"><h4>Le poste</h4>${P.posts.length ? sel('post', 'Poste visé', 1, P.posts) : ia('post', 'Poste visé', 1, '', 'Intitulé du poste')}${chips('contract', 'Contrat souhaité', ['CDI', 'CDD', 'Stage', 'Freelance'])}${sel('availability', 'Disponibilité', 1, ['Immédiate', 'Sous 2 semaines', 'Sous 1 mois', 'À convenir'])}</div>
    <div class="ap-sec"><h4>Formation</h4>${sel('level', 'Niveau d\'études', 1, AP_LVL)}${ia('field_of_study', 'Diplôme ou domaine', 1, '', 'Ex. Licence en gestion')}${ia('institution', 'Établissement', 0, '', 'Université, institut, école')}</div>
    <div class="ap-sec"><h4>Expérience</h4>${seg('years', 'Années d\'expérience', 1, ['Aucune', '1 à 3 ans', '3 à 5 ans', '5 ans +'])}<div class="ap-box"><b>Dernière expérience</b><div class="ap-2">${ia('job_title', '', 0, '', 'Poste occupé')}${ia('job_company', '', 0, '', 'Employeur')}${ia('job_start', '', 0, '', 'Début MM/AAAA')}${ia('job_end', '', 0, '', 'Fin ou « en cours »')}</div></div></div>
    <div class="ap-sec"><h4>Compétences</h4>${ia('skills', '', 0, '', 'Ex. Comptabilité, Excel, relation client')}</div><div class="ap-sec"><h4>Langues</h4>${ia('languages', '', 0, '', 'Ex. Français (courant), Anglais (notions)')}</div>
    <div class="ap-sec"><h4>Prétentions salariales <small>(facultatif)</small></h4><span class="ap-tel r"><input name="salary" type="number" min="0" value="${esc(V('salary'))}" placeholder="Montant"><em>GNF / mois</em></span></div>`;
  else if (k === 'formation') h = `<div class="ap-sec"><h4>Votre choix</h4>${P.sessions.length ? sel('session', 'Session', 1, P.sessions) : ia('session', 'Session souhaitée', 1, '', 'Dates ou session')}${seg('mode', 'Mode', 1, ['Présentiel', 'En ligne'])}${chips('slot', 'Créneau préféré', ['Matin', 'Après-midi', 'Soir', 'Week-end'])}</div>
    <div class="ap-sec"><h4>Votre situation</h4>${seg('situation', 'Situation actuelle', 1, ['Élève ou étudiant', 'Salarié', 'Demandeur d\'emploi', 'Entrepreneur', 'Autre'])}${sel('level', 'Niveau d\'études', 1, AP_LVL)}<div class="ap-2">${ia('institution', 'École ou entreprise', 0, '', 'Nom')}${ia('field_of_study', 'Domaine', 0, '', 'Ex. informatique')}</div></div>
    <div class="ap-sec"><h4>Vos objectifs</h4>${seg('domain_level', 'Votre niveau dans ce domaine', 0, ['Débutant', 'Intermédiaire', 'Avancé'])}${ta('goals', 'Qu\'attendez-vous de cette formation ?', 1, 500, 'Compétences visées, projet professionnel…')}</div>
    <div class="ap-sec"><h4>Financement</h4>${seg('funding', '', 0, ['Personnel', 'Employeur', 'Bourse ou sponsor'])}<label class="ap-ck"><input type="checkbox" name="certificate" value="Oui" ${V('certificate') === 'Oui' ? 'checked' : ''}> J'ai besoin d'une attestation d'inscription pour mon employeur ou mon école.</label></div>`;
  else h = `<div class="ap-sec"><h4>Votre profil</h4>${sel('level', 'Niveau d\'études', 0, AP_LVL)}${ia('field_of_study', 'Domaine ou spécialité', 0)}${ia('profession', 'Profession', 0)}${ia('skills', 'Compétences', 0)}${ia('languages', 'Langues parlées', 0)}</div>${soc()}`;
  // Champs rendus obligatoires par l'organisateur et absents de ce formulaire.
  const have = new Set([...h.matchAll(/name="(\w+)"/g)].map(m => m[1]).concat(['birth_date', 'gender', 'nationality', 'region', 'city', 'address', 'id_type', 'motivation', 'photo', 'cv', 'id_doc', 'video']));
  const extra = FIELDS.flatMap(([, L]) => L).filter(([kk, , t]) => cfg[kk] === 'req' && !have.has(kk) && t !== 'file');
  return h + (extra.length ? `<div class="ap-sec"><h4>Demandé par l'organisateur</h4>${extra.map(([kk, l, t, x]) => t === 'select' ? sel(kk, l, 1, x) : t === 'area' ? ta(kk, l, 1, 1500) : ia(kk, l, 1, t === 'date' ? 'type="date"' : '')).join('')}</div>` : '');
}
function apStep3(f) {
  const P = apPage(f), k = P.kind, cfg = formCfg(f), minor = apAge(V('birth_date')) < 18;
  const img = 'image/jpeg,image/png,image/webp', doc = img + ',application/pdf';
  return `<div class="ap-sec"><h4>Documents</h4><small class="ap-h">JPG, PNG ou PDF, 5 Mo maximum par fichier. Photos nettes, sans filtre.</small>
    ${k === 'casting' ? fileBox('full_photo', 'Photo en pied', 'De la tête aux pieds, tenue simple.', 1, img, 5) : ''}
    ${fileBox('id_doc', 'Pièce d\'identité', 'Recto et verso, bien lisibles.', k === 'casting' || cfg.id_doc === 'req', doc, 5)}
    ${fileBox('cv', k === 'casting' ? 'CV ou book' : 'CV', 'PDF, deux pages maximum.', cfg.cv === 'req' || k === 'recrutement', doc + ',.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document', 5)}
    ${k === 'formation' ? '' : `<div class="ap-doc ${UI.ap.files.video ? 'ok' : ''}"><span class="ap-di">${ic('cam')}</span><div><b>Vidéo de présentation</b> <em class="${cfg.video === 'req' ? 'req' : ''}">${cfg.video === 'req' ? 'Obligatoire' : 'Facultatif'}</em><small>Une minute : présentez-vous et montrez votre talent.</small>${UI.ap.files.video ? `<div class="ap-up">${ic('check')} <span>${esc(UI.ap.files.video.name)}</span><label class="ap-rep">Remplacer<input type="file" data-apf="video" data-max="50" accept="video/mp4,video/quicktime,video/webm" hidden></label></div>` : `<label class="ap-add">${ic('download')} Importer (50 Mo max)<input type="file" data-apf="video" data-max="50" accept="video/mp4,video/quicktime,video/webm" hidden></label>`}<input class="ap-link" name="video_link" value="${esc(V('video_link'))}" placeholder="ou collez un lien YouTube, TikTok, Drive"></div></div>`}
    ${fileBox('parental', 'Autorisation parentale', 'Obligatoire si vous avez moins de 18 ans, signée par un parent ou tuteur.', minor, doc, 5)}${minor ? '<div class="ap-info">' + ic('help') + ' Vous avez moins de 18 ans : l\'autorisation parentale est obligatoire.</div>' : ''}</div>
  <div class="ap-sec"><h4>Motivation</h4>${ta('motivation', k === 'recrutement' ? 'Pourquoi ce poste vous intéresse-t-il ?' : k === 'formation' ? 'Pourquoi cette formation ?' : 'Pourquoi souhaitez-vous participer ?', 1, 600, 'Parlez de vous, de votre parcours et de ce que vous apporterez.')}
    ${seg('source', 'Comment avez-vous connu cet appel ?', 0, ['Facebook', 'Instagram', 'TikTok', 'WhatsApp', 'Radio ou TV', 'Bouche-à-oreille', 'Autre'])}</div>`;
}
function apStep4(f) {
  const v = UI.ap.v, price = +f.price || 0, P = apPage(f), docs = Object.keys(UI.ap.files).map(k => FIELD_L[k] || k);
  const prof = [v.skills, v.level_exp, v.languages, v.availability ? 'disponible : ' + v.availability : '', v.post, v.session, v.category, v.discipline].filter(Boolean).join(' · ');
  const blk = (t, s, n) => `<div class="ap-rv"><div><b>${t}</b><small>${s || '—'}</small></div><a href="#" data-a="apGo" data-v="${n}">Modifier</a></div>`;
  return `<div class="ap-sec"><h4>Vérifiez votre dossier</h4><div class="ap-card">${blk('Identité', esc([[v.first_name, v.last_name].join(' '), v.phone ? '+224 ' + v.phone : '', v.email, v.city].filter(Boolean).join(' · ')), 1)}${blk('Profil', esc(prof), 2)}${blk('Documents et motivation', esc(docs.join(', ')) + (v.motivation ? '<br>Lettre de motivation rédigée' : ''), 3)}</div></div>
  ${price ? `<div class="ap-sec"><h4>Frais de candidature</h4><div class="ap-card pad"><div class="ap-pay"><span>À payer</span><b>${money(price, f.currency)}</b></div><span class="ap-lb">Moyens de paiement acceptés</span>${[['phone', 'Orange Money', 'Confirmation sur votre téléphone'], ['phone', 'MTN MoMo', 'Confirmation sur votre téléphone'], ['card', 'Carte Visa / Mastercard', 'Paiement par carte bancaire']].map(([i, t, s]) => `<div class="ap-pm"><span class="ap-di">${ic(i)}</span><span><b>${t}</b><small>${s}</small></span></div>`).join('')}<small class="ap-h">Vous choisirez votre moyen de paiement sur la page sécurisée LengoPay, juste après l'envoi.</small></div></div>` : `<div class="ap-info">${ic('check')} Candidature gratuite : aucun frais à payer.</div>`}
  <div class="ap-sec"><h4>Engagements</h4>${[['c1', 'Je certifie que les informations et documents fournis sont exacts.'], ['c2', P.rules ? 'J\'ai lu et j\'accepte le <a href="#" data-a="apRules">règlement de l\'appel</a>.' : 'J\'accepte les conditions de l\'appel.'], ...(P.kind === 'casting' || P.kind === 'concours' ? [['c3', 'J\'autorise l\'organisateur à utiliser mes photos et vidéos pour les besoins de cet appel.']] : []), ['c4', 'J\'accepte que mon dossier soit transmis à l\'organisateur et traité par FatiBillets selon les <a href="#/page/conditions-utilisation" target="_blank">Conditions d\'utilisation</a>.']].map(([n, t]) => `<label class="ap-ck"><input type="checkbox" name="${n}" required> <span>${t} <i>*</i></span></label>`).join('')}
    <label class="ap-ck"><input type="checkbox" name="newsletter" value="Oui"> <span>Je souhaite être informé(e) des prochains appels de cet organisateur.</span></label>
    <div class="ap-info">${ic('help')} Une fois envoyé, votre dossier ne peut plus être modifié.</div></div>`;
}

/* ---------- pages publiques ---------- */
const apHead = (f, n) => `<div class="ap-top"><a class="ap-ib" href="#" data-a="apBack" aria-label="Retour">${ic('chevl')}</a><b>Candidature</b><span>${n}/4</span></div>
  <div class="ap-mini"><span class="ap-th" style="${safeUrl(apPage(f).cover_url || f.image_url) ? `background-image:url('${esc(apPage(f).cover_url || f.image_url)}')` : ''}">${safeUrl(apPage(f).cover_url || f.image_url) ? '' : ic(AP_KIND[apPage(f).kind][1])}</span><span><b>${esc(AP_KIND[apPage(f).kind][0])} — ${esc(f.title)}</b><small>Clôture le ${dFmt(f.ends_at)} · ${+f.price ? 'frais : ' + money(f.price, f.currency) : 'candidature gratuite'}</small></span></div>
  <div class="ap-steps">${['Identité', 'Profil', 'Documents', 'Validation'].map((t, i) => `<div class="${i + 1 < n ? 'ok' : i + 1 === n ? 'on' : ''}"><span>${i + 1 < n ? ic('check') : i + 1}</span><small>${t}</small></div>`).join('<i></i>')}</div>`;
VIEWS.inscription = async p => {
  const f = await q(sb.from('forms').select('*').eq('id', p[1]).maybeSingle()); if (!f) return vNotFound();
  const P = apPage(f), st = apSt(f), open = st[1] === 'on', O = await apOrg(f);
  if (!UI.ap || UI.ap.fid !== f.id) UI.ap = { fid: f.id, step: 0, v: { email: ME && ME.email || '', phone: ME && ME.phone ? ME.phone.replace(/^\+?224\s*/, '') : '', first_name: ME && ME.full_name ? ME.full_name.split(' ')[0] : '', last_name: ME && ME.full_name ? ME.full_name.split(' ').slice(1).join(' ') : '' }, files: {} };
  const s = UI.ap.step;
  if (s && open) {
    const body = [apStep1, apStep2, apStep3, apStep4][s - 1](f);
    return `<div class="ap"><form class="ap-in" data-f="apNext" data-id="${f.id}" novalidate>${apHead(f, s)}${body}
      <div class="ap-bar">${s === 1 ? '<small><i>*</i> Champs obligatoires</small>' : `<button type="button" class="ap-btn o" data-a="apGo" data-v="${s - 1}">Retour</button>`}<button class="ap-btn">${s === 4 ? `${ic('lock')} ${+f.price ? 'Envoyer et payer ' + money(f.price, f.currency) : 'Envoyer ma candidature'}` : `Continuer ${ic('arrow')}`}</button></div>
      ${s === 4 ? '<p class="ap-h" style="text-align:center">Paiement sécurisé par FatiBillets</p>' : ''}</form></div>`;
  }
  const docs = P.docs.length ? P.docs : P.kind === 'casting' ? ['Une photo portrait récente', 'Une photo en pied', 'Votre pièce d\'identité (CNI ou passeport)', 'Une vidéo de présentation (facultatif)', 'Une autorisation parentale si vous avez moins de 18 ans'] : P.kind === 'recrutement' ? ['Une photo récente', 'Votre CV', 'Votre pièce d\'identité'] : ['Une photo récente', 'Votre pièce d\'identité', 'Une autorisation parentale si vous avez moins de 18 ans'];
  const cover = P.cover_url || f.image_url;
  return `<div class="ap"><div class="ap-in land"><div class="ap-cover" style="${safeUrl(cover) ? `background-image:url('${esc(cover)}')` : ''}"><a class="ap-ib" href="#/inscriptions" aria-label="Retour">${ic('chevl')}</a><button class="ap-ib" data-a="shareLink" data-url="${esc(location.origin + location.pathname + '#/inscription/' + f.id)}" data-title="${esc(f.title)}" aria-label="Partager">${ic('arrow')}</button></div>
    <div class="ap-body"><div class="ap-tags"><span class="ap-kind">${esc(AP_KIND[P.kind][0])}</span><span class="ap-st ${st[1]}"><i></i>${st[0]}</span></div><h1>${P.kind !== 'autre' ? esc(AP_KIND[P.kind][0]) + ' — ' : ''}${esc(f.title)}</h1>
      <div class="ap-org">${O && safeUrl(O.logo) ? `<img src="${esc(O.logo)}" alt="">` : `<span>${esc(initials(f.org_name || 'FB'))}</span>`}<span><b>Organisé par ${esc(f.org_name || (O && O.name) || '')}</b><small>${ic('shield')} Organisateur vérifié par FatiBillets</small></span></div>
      <div class="ap-facts">${[['cal', 'Clôture', dFmt(f.ends_at) + ' ' + hFmt(f.ends_at)], ['ticket', 'Frais', +f.price ? money(f.price, f.currency) : 'Gratuit'], ['users', 'Places', f.max_applicants ? num(f.max_applicants) + ' candidats' : 'Illimitées'], ['pin', 'Lieu', P.city || '—']].map(([i, l, v]) => `<div><small>${ic(i)} ${l}</small><b>${esc(v)}</b></div>`).join('')}</div>
      ${P.about || f.description ? `<h3>À propos de l'appel</h3><div class="ap-txt">${paras(P.about || f.description)}</div>` : ''}
      <h3>Préparez votre dossier</h3><div class="ap-card list">${docs.map(d => `<div>${ic('check')} ${esc(d)}</div>`).join('')}</div>
      <h3>Comment ça se passe</h3><ol class="ap-how">${[['Remplissez le formulaire', 'en 4 étapes, depuis votre téléphone.'], +f.price ? ['Réglez les frais', 'par Orange Money, MTN MoMo ou carte bancaire.'] : ['Aucun frais', ': la candidature est gratuite.'], ['Recevez votre numéro', 'de candidature à l\'écran et par e-mail.'], ['Suivez la réponse', 'de l\'organisateur dans l\'application.']].map(([b, s], i) => `<li><span>${i + 1}</span><p><b>${b}</b> ${s}</p></li>`).join('')}</ol>
      ${P.rules ? `<button class="ap-card ap-rules" data-a="apRules"><span class="ap-di">${ic('form')}</span><span><b>Règlement de l'appel</b><small>À lire avant de postuler</small></span><em>Lire</em></button>` : ''}
      <p class="ap-h">${ic('shield')} Votre dossier est transmis uniquement à l'organisateur de cet appel et protégé par FatiBillets.</p></div>
    <div class="ap-bar col">${open ? `<button class="ap-btn" data-a="apGo" data-v="1">Commencer ma candidature ${ic('arrow')}</button>` : `<span class="ap-btn dis">${st[0]}${st[1] === 'soon' ? ' le ' + dFmt(f.starts_at) : ''}</span>`}<a class="ap-link2" href="#/candidature">Déjà candidat ? Suivre ma candidature</a></div></div></div>`;
};
Object.assign(A, {
  apGo(el) { const n = +el.dataset.v, form = $('[data-f="apNext"]'); if (form) apSave(form); UI.ap.step = n; render().then(() => scrollTo(0, 0)); },
  apBack() { UI.ap.step = Math.max(0, UI.ap.step - 1); render().then(() => scrollTo(0, 0)); },
  async apRules() { const f = await q(sb.from('forms').select('title,page').eq('id', UI.ap.fid).maybeSingle()).catch(() => null); modal(`<h2>Règlement — ${esc(f ? f.title : '')}</h2><div class="sm" style="max-height:60vh;overflow:auto">${paras(apPage(f).rules)}</div><div class="row" style="margin-top:14px"><button class="btn" data-a="print">Imprimer</button><button class="btn ghost" data-a="close">Fermer</button></div>`); },
});
function apSave(form) {
  const v = UI.ap.v, names = new Set([...form.elements].map(e => e.name).filter(Boolean));
  names.forEach(n => { const els = form.querySelectorAll(`[name="${n}"]`); const e0 = els[0];
    if (e0.type === 'checkbox' && els.length > 1) v[n] = [...els].filter(x => x.checked).map(x => x.value).join(', ');
    else if (e0.type === 'checkbox') v[n] = e0.checked ? (e0.value === 'on' ? 'Oui' : e0.value) : 'Non';
    else if (e0.type === 'radio') { const c = [...els].find(x => x.checked); v[n] = c ? c.value : (v[n] || ''); }
    else if (e0.type !== 'file') v[n] = e0.value.trim(); });
}
document.addEventListener('change', e => {
  const i = e.target; if (!i.dataset || !i.dataset.apf) return; const file = i.files && i.files[0]; if (!file) return;
  if (file.size > +i.dataset.max * 1048576) { i.value = ''; return toast('Fichier trop lourd : ' + i.dataset.max + ' Mo maximum.'); }
  const form = i.closest('form'); if (form) apSave(form); UI.ap.files[i.dataset.apf] = file; render();
});
F.apNext = async (f, form) => {
  const s = UI.ap.step, fobj = await q(sb.from('forms').select('*').eq('id', form.dataset.id).maybeSingle());
  apSave(form);
  // Contrôle des champs de l'étape (le navigateur affiche le premier champ manquant).
  if (!form.checkValidity()) { form.reportValidity(); const bad = form.querySelector(':invalid'); throw new Error('Complétez : ' + ((bad && bad.closest('.ap-f') && bad.closest('.ap-f').querySelector('span') || {}).textContent || 'les champs obligatoires').replace(/\s*\*$/, '')); }
  const P = apPage(fobj), cfg = formCfg(fobj), fl = UI.ap.files, minor = apAge(UI.ap.v.birth_date) < 18;
  if (s === 1 && !fl.photo) throw new Error('Ajoutez votre photo portrait.');
  if (s === 3) {
    const need = [P.kind === 'casting' && 'full_photo', (P.kind === 'casting' || cfg.id_doc === 'req') && 'id_doc', (cfg.cv === 'req' || P.kind === 'recrutement') && 'cv', cfg.video === 'req' && !UI.ap.v.video_link && 'video', minor && 'parental'].filter(Boolean);
    const miss = need.filter(k => !fl[k]); if (miss.length) throw new Error('Document manquant : ' + miss.map(k => FIELD_L[k] || k).join(', ') + '.');
  }
  if (s < 4) { UI.ap.step = s + 1; await render(); scrollTo(0, 0); return; }
  await apSubmit(fobj);
};
async function apSubmit(fo) {
  const v = UI.ap.v, fid = fo.id, folder = fid + '/' + crypto.randomUUID();
  const data = { files: {} };
  Object.entries(v).forEach(([k, x]) => { if (x && !['c1', 'c2', 'c3', 'c4'].includes(k)) data[k] = String(x).slice(0, 3000); });
  data.name = [v.first_name, v.last_name].filter(Boolean).join(' ').trim(); data.phone = '+224 ' + String(v.phone || '').trim(); data.email = String(v.email || '').trim();
  data.consents = 'Exactitude, règlement, conditions d\'utilisation' + (v.c3 === 'Oui' || v.c3 === 'on' ? ', droit à l\'image' : '');
  if (v.job_title || v.job_company) data.last_job = [v.job_title, v.job_company, [v.job_start, v.job_end].filter(Boolean).join(' – ')].filter(Boolean).join(' · ');
  ['job_title', 'job_company', 'job_start', 'job_end', 'first_name', 'last_name'].forEach(k => delete data[k]);
  for (const [k, file] of Object.entries(UI.ap.files)) {
    toast('Envoi du document : ' + (FIELD_L[k] || k) + '…');
    const path = folder + '/' + k + '.' + ((file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'bin');
    const up = await sb.storage.from('candidatures').upload(path, file, { contentType: file.type || undefined });
    if (up.error) throw new Error('Envoi impossible (' + (FIELD_L[k] || k) + ') : ' + up.error.message);
    data.files[k] = path;
  }
  const n = await rpc2('submit_application', { p_form: fid, p_data: data });
  try { sessionStorage.setItem('fatibillets-cand', JSON.stringify({ number: n, email: data.email })); } catch (e) { /* stockage indisponible */ }
  UI.ap = null;
  if (+fo.price > 0) { let pid = null; try { pid = await rpc2('application_payment', { p_number: n, p_email: data.email }); } catch (e) { toast(e.message); } if (pid) { await startPay(pid); return; } }
  location.hash = '#/candidature/' + n;
}

/* ---------- candidature envoyée / suivi ---------- */
VIEWS.candidature = async p => {
  let saved = {}; try { saved = JSON.parse(sessionStorage.getItem('fatibillets-cand')) || {}; } catch (e) { /* vide */ }
  const num0 = p[1] || saved.number || '', email = (UI.candEmail || saved.email || ''); let r = null;
  if (num0 && email) { try { r = await rpc2('track_application23', { p_number: num0, p_email: email }); } catch (e) { try { r = await rpc2('track_application13', { p_number: num0, p_email: email }); } catch (x) { r = null; } } }
  if (!r) return `<div class="ap"><form class="ap-in land ap-body" data-f="candFind"><h1>Suivre ma candidature</h1><p class="ap-h">Saisissez votre numéro de candidature et l'e-mail utilisé lors de l'envoi.</p><label class="ap-f"><span>Numéro de candidature</span><input name="num" required value="${esc(num0)}" placeholder="CAND-2026-…"></label><label class="ap-f"><span>E-mail</span><input name="email" type="email" required value="${esc(email)}"></label>${num0 && email ? '<div class="ap-info">Aucun dossier ne correspond à ce numéro et cet e-mail.</div>' : ''}<button class="ap-btn">Suivre</button></form></div>`;
  const fresh = saved.number === r.number && Date.now() - ts(r.created_at) < 36e5, paidStep = +r.price > 0, dec = r.status !== 'en_attente';
  const tl = [['ok', 'Dossier reçu', 'Le ' + dFmt(r.created_at) + ' à ' + hFmt(r.created_at)], ...(paidStep ? [[r.paid ? 'ok' : 'cur', r.paid ? 'Frais payés' : 'Frais à payer', r.paid ? money(r.price, r.currency) + (r.paid_at ? ' · le ' + dFmt(r.paid_at) : '') : 'Votre dossier sera examiné après le paiement.']] : []), [dec ? 'ok' : (!paidStep || r.paid ? 'cur' : ''), 'Examen par l\'organisateur', dec ? 'Terminé' : 'En cours. Vous serez prévenu(e) dans l\'application et par e-mail.'], [dec ? (r.status === 'acceptee' ? 'ok' : 'ko') : '', 'Décision', r.status === 'acceptee' ? 'Candidature retenue' + (r.decided_at ? ' · le ' + dFmt(r.decided_at) : '') : r.status === 'refusee' ? 'Candidature non retenue' : 'Candidature retenue ou non retenue']];
  window.__cand = r;
  return `<div class="ap"><div class="ap-in land ap-body ap-done"><a class="ap-ib x" href="${r.form_id ? '#/inscription/' + r.form_id : '#/inscriptions'}" aria-label="Fermer">×</a><div class="ap-okc">${ic('check')}</div><h1>${fresh ? 'Candidature envoyée' : 'Suivi de candidature'}</h1><p class="ap-h c">${fresh ? 'Votre dossier a bien été transmis à l\'organisateur' : 'Dossier'} : ${esc(r.title)}.</p>
    <div class="ap-card pad"><small class="ap-lb">VOTRE NUMÉRO DE CANDIDATURE</small><div class="ap-num"><b>${esc(r.number)}</b><button class="ap-ib" data-a="gvCopy" data-v="${esc(r.number)}" aria-label="Copier">${ic('list')}</button></div><small class="ap-h">Gardez-le : avec votre e-mail, il permet de suivre votre dossier.</small></div>
    <small class="ap-lb">SUIVI DU DOSSIER</small><div class="ap-tl">${tl.map(([c, t, s]) => `<div class="${c}"><span>${c === 'ok' ? ic('check') : c === 'ko' ? '×' : ''}</span><p><b>${t}</b><small>${esc(s)}</small></p></div>`).join('')}</div>
    ${paidStep && !r.paid ? `<button class="ap-btn" data-a="candPay">${ic('lock')} Payer les frais (${money(r.price, r.currency)})</button>` : ''}
    <button class="ap-btn" data-a="refresh">Actualiser le suivi</button><button class="ap-btn o" data-a="candPdf">${ic('download')} Télécharger mon récépissé</button>${r.form_id ? `<a class="ap-link2" href="#/inscription/${r.form_id}">Retour à l'appel</a>` : ''}</div></div>`;
};
F.candFind = async f => { UI.candEmail = f.get('email').trim(); location.hash = '#/candidature/' + f.get('num').trim().toUpperCase(); if (location.hash === '#/candidature/' + f.get('num').trim().toUpperCase()) await render(); };
Object.assign(A, {
  async candPay() { const r = window.__cand; try { const pid = await rpc2('application_payment', { p_number: r.number, p_email: r.email || UI.candEmail || JSON.parse(sessionStorage.getItem('fatibillets-cand') || '{}').email }); if (pid) await startPay(pid); } catch (e) { toast(e.message); } },
  candPdf() { const r = window.__cand; modal(`<div class="ap-rec"><img src="logo.png" alt="FatiBillet" style="height:34px"><h2>Récépissé de candidature</h2><p><b>${esc(r.title)}</b></p><table>${[['Numéro', r.number], ['Candidat', r.name || ''], ['Déposée le', dtFmt(r.created_at)], ['Frais', +r.price ? money(r.price, r.currency) + (r.paid ? ' — payés' : ' — non payés') : 'Gratuit'], ['Statut', aStatus(r.status)[0]]].map(([a, b]) => `<tr><td>${a}</td><td><b>${esc(b)}</b></td></tr>`).join('')}</table><div style="width:120px;margin:12px auto">${qrSvg(r.number)}</div><p class="xs mut">Document édité le ${dtFmt(Date.now())} par FatiBillets. Suivi : ${esc(location.origin + location.pathname)}#/candidature</p></div><div class="row noprint" style="margin-top:12px"><button class="btn" data-a="print">Imprimer / PDF</button><button class="btn ghost" data-a="close">Fermer</button></div>`); },
});
// Retour du paiement des frais : direction le suivi de la candidature.
const _pay24 = VIEWS.paiement;
VIEWS.paiement = async p => {
  let x = null; try { x = await rpc2('get_purchase', { p_id: p[1] }); } catch (e) { return _pay24(p); }
  if (x && x.kind === 'application' && x.status === 'confirme') { const m = String(x.label || '').match(/\((CAND-[\w-]+)\)/); if (m) { location.hash = '#/candidature/' + m[1]; return ''; } }
  return _pay24(p);
};

/* ---------- liste des appels ---------- */
VIEWS.inscriptions = async () => {
  const F0 = (await q(sb.from('forms').select('*').order('ends_at'))).filter(f => f.published !== false), k = UI.apK || '';
  const L = F0.filter(f => !k || apPage(f).kind === k).sort((a, b) => (apSt(a)[1] !== 'on') - (apSt(b)[1] !== 'on'));
  return `<div class="ap"><div class="ap-wrap"><div class="ap-lh"><div><span class="hm-kicker">Inscriptions</span><h1>Castings, concours, recrutements et formations</h1><p class="ap-h">Déposez votre dossier en ligne en 4 étapes et suivez la réponse de l'organisateur.</p></div><a class="ap-btn o" href="#/candidature">${ic('search')} Suivre ma candidature</a></div>
    <div class="ap-chips f">${[['', 'Tous'], ['casting', 'Castings'], ['concours', 'Concours'], ['recrutement', 'Recrutements'], ['formation', 'Formations']].map(([v, l]) => `<button class="${k === v ? 'on' : ''}" data-a="apK" data-v="${v}">${l}</button>`).join('')}</div>
    ${L.length ? `<div class="ap-grid">${L.map(f => { const P = apPage(f), st = apSt(f), c = P.cover_url || f.image_url; return `<a class="ap-item" href="#/inscription/${f.id}"><span class="ap-ii" style="${safeUrl(c) ? `background-image:url('${esc(c)}')` : ''}">${safeUrl(c) ? '' : ic(AP_KIND[P.kind][1])}</span><span class="ap-ib2"><span class="ap-tags"><span class="ap-kind">${esc(AP_KIND[P.kind][0])}</span><span class="ap-st ${st[1]}"><i></i>${st[0]}</span></span><b>${esc(f.title)}</b><small>${esc(f.org_name || '')}${P.city ? ' · ' + esc(P.city) : ''}</small><span class="ap-if"><span>${ic('cal')} Clôture ${dFmt(f.ends_at)}</span><span>${+f.price ? money(f.price, f.currency) : 'Gratuit'}</span></span></span></a>`; }).join('')}</div>` : '<div class="empty"><b>Aucun appel pour le moment.</b></div>'}</div></div>`;
};
A.apK = el => { UI.apK = el.dataset.v; render(); };

/* ---------- organisateur : réglages de la page de l'appel ---------- */
const _orgIns24 = ORG_R.inscriptions;
ORG_R.inscriptions = async () => {
  const h = await _orgIns24(); const id = UI.formEdit && UI.formEdit !== 'new' ? UI.formEdit : null; if (!id) return h;
  const f = (window.__apps || []).find(x => x.id === id); let page = {}; try { const r = await q(sb.from('forms').select('page').eq('id', id).maybeSingle()); page = (r && r.page) || {}; } catch (e) { return h + '<div class="wrap"><div class="note">Réglages de la page de l\'appel : base v23 à installer.</div></div>'; }
  const P = apPage({ page }), list = k => esc((P[k] || []).join('\n'));
  const card = `<form class="card pad stack" data-f="apPage" data-id="${id}" style="max-width:960px"><h2 style="margin:0">Page de l'appel « ${esc(f ? f.title : '')} »</h2><p class="sm mut" style="margin:0">Type d'appel, couverture, lieu, documents demandés et règlement : le formulaire du candidat s'adapte au type choisi.</p>
    <div class="g2"><label class="f">Type d'appel<select name="kind">${Object.entries(AP_KIND).map(([k, [l]]) => `<option value="${k}" ${P.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label class="f">Ville / lieu<input name="city" value="${esc(P.city)}" placeholder="Ex. Conakry"></label>
    <label class="f">Dates des sélections <span class="xs mut">(castings)</span><input name="selection_dates" value="${esc(P.selection_dates)}" placeholder="Ex. du 10 au 12 janvier"></label><label class="f">Image de couverture${P.cover_url ? ' (remplacer)' : ''}<input name="cover" type="file" accept="image/jpeg,image/png,image/webp"></label></div>
    <label class="f">À propos de l'appel <span class="xs mut">(profil recherché, déroulement, récompenses)</span><textarea name="about" rows="4">${esc(P.about)}</textarea></label>
    <label class="f">Règlement de l'appel<textarea name="rules" rows="4">${esc(P.rules)}</textarea></label>
    <div class="g2"><label class="f">Documents à préparer <span class="xs mut">(un par ligne, vide = liste par défaut)</span><textarea name="docs" rows="4">${list('docs')}</textarea></label><label class="f">Postes ouverts <span class="xs mut">(recrutement, un par ligne)</span><textarea name="posts" rows="4">${list('posts')}</textarea></label>
    <label class="f">Sessions proposées <span class="xs mut">(formation, une par ligne)</span><textarea name="sessions" rows="3">${list('sessions')}</textarea></label><label class="f">Catégories <span class="xs mut">(concours, une par ligne)</span><textarea name="categories" rows="3">${list('categories')}</textarea></label></div>
    <div class="row"><button class="btn">Enregistrer la page de l'appel</button><a class="btn ghost" href="#/inscription/${id}">Voir la page</a></div></form>`;
  return h.replace(/(<\/form>)/, '$1' + card);
};
F.apPage = async (f, form) => {
  const lines = k => String(f.get(k) || '').split('\n').map(s => s.trim()).filter(Boolean);
  let cover = null; try { cover = await uploadImage(f.get('cover')); } catch (e) { throw e; }
  let old = {}; try { const r = await q(sb.from('forms').select('page').eq('id', form.dataset.id).maybeSingle()); old = (r && r.page) || {}; } catch (e) { /* défaut */ }
  try { await rpc2('set_form_page', { p_id: form.dataset.id, p: { kind: f.get('kind'), city: f.get('city'), selection_dates: f.get('selection_dates'), about: f.get('about'), rules: f.get('rules'), cover_url: cover || old.cover_url || '', docs: lines('docs'), posts: lines('posts'), sessions: lines('sessions'), categories: lines('categories') } }); }
  catch (e) { throw /function|schema/i.test(e.message) ? new Error('La base v23 n\'est pas encore installée.') : e; }
  toast('Page de l\'appel enregistrée.'); await render();
};

// boot() est désormais appelé par modules25.js.
