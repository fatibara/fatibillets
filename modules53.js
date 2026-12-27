'use strict';
/* FatiBillets — lot 66 : MOHTRA AI, l'assistant intelligent (base v46 + fonction serveur « mohtra »).
   1. Bouton flottant sur toutes les pages (sauf le scanner) → fenêtre de discussion, en français ou en anglais.
   2. « Parler à un conseiller » : dossier d'assistance (client connecté) ou message de contact (visiteur), avec la conversation.
   3. Administration > MOHTRA AI : allumer / éteindre, modèle, limite de coût, conversations.
   Le bouton n'apparaît que si la Direction a allumé l'assistant. Si l'assistant ne répond pas, le reste du site
   fonctionne normalement (aucune page n'en dépend). Chargé après modules52.js. */

const MH = { on: false, open: false, busy: false, checked: 0, view: 'chat' };
const mhEN = () => window.FB_LANG === 'en';
const mhT = (fr, en) => mhEN() ? en : fr;
const MH_KEY = 'mohtra-v1';
const mhVisitor = () => {
  try { let v = localStorage.getItem('mohtra-visitor'); if (!v || !/^[A-Za-z0-9-]{16,64}$/.test(v)) { v = (crypto.randomUUID ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2))).replace(/[^A-Za-z0-9-]/g, ''); localStorage.setItem('mohtra-visitor', v); } return v; }
  catch (e) { return MH.tmpV || (MH.tmpV = 'tmp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12)); }
};
const mhLoad = () => { try { const s = JSON.parse(localStorage.getItem(MH_KEY)); if (s && Array.isArray(s.msgs)) return s; } catch (e) { /* rien */ } return { conv: null, msgs: [], sent: false }; };
const mhSave = s => { try { localStorage.setItem(MH_KEY, JSON.stringify({ conv: s.conv, msgs: s.msgs.slice(-40), sent: !!s.sent })); } catch (e) { /* stockage indisponible */ } };
let MHS = mhLoad();

// Texte de l'assistant → HTML sûr : gras, liens du site seulement, listes, retours à la ligne.
function mhRich(t) {
  const link = (txt, url) => {
    let u = String(url).trim().replace(/^https?:\/\/(www\.)?fatibillet\.com\/?/i, '');
    if (!/^#\/[\w\-/%.?=&]*$/.test(u)) return esc(txt);
    return `<a href="${esc(u)}" data-mhlink="1">${txt}</a>`;
  };
  let out = '', inList = false;
  for (const line of String(t || '').split(/\n/)) {
    let h = esc(line);
    h = h.replace(/\[([^\]]{1,120})\]\(([^)\s]{1,300})\)/g, (m, a, u) => link(a, u.replace(/&amp;/g, '&')));
    h = h.replace(/\*\*([^*]{1,200})\*\*/g, '<b>$1</b>');
    const li = /^\s*(?:[-•*]|\d+\.)\s+(.*)$/.exec(h);
    if (li) { if (!inList) { out += '<ul>'; inList = true; } out += `<li>${li[1]}</li>`; continue; }
    if (inList) { out += '</ul>'; inList = false; }
    if (h.trim()) out += `<p>${h}</p>`;
  }
  return out + (inList ? '</ul>' : '');
}

const MH_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>';
if (typeof ICONS === 'object' && !ICONS.spark) ICONS.spark = '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>';
const mhWelcome = () => mhT('Bonjour et bienvenue sur FatiBillets ! Je suis **MOHTRA AI**, votre assistant intelligent. Je suis là pour vous accompagner dans vos achats de billets, vos voyages, vos événements, vos inscriptions et toutes vos démarches sur FatiBillets. Comment puis-je vous aider aujourd\'hui ?',
  'Hello and welcome to FatiBillets! I\'m **MOHTRA AI**, your smart assistant. I\'m here to help you with tickets, trips, events, registrations and everything you do on FatiBillets. How can I help you today?');
const mhSuggest = () => mhEN() ? ['Events this weekend', 'Buses to Kindia', 'How do I pay?', 'Where is my ticket?'] : ['Événements ce week-end', 'Départs pour Kindia', 'Comment payer ?', 'Où est mon billet ?'];

function mhDom() {
  if ($('#mh53')) return;
  document.body.insertAdjacentHTML('beforeend', `<div id="mh53" class="mh53" hidden>
    <button type="button" class="mh53-fab" data-a="mh53Toggle" aria-label="MOHTRA AI">${MH_ICON}<span>MOHTRA AI</span></button>
    <section class="mh53-p" role="dialog" aria-label="MOHTRA AI" hidden>
      <header class="mh53-h"><span class="mh53-logo">${MH_ICON}</span><div><b>MOHTRA AI</b><small class="mh53-sub"></small></div>
        <button type="button" class="mh53-x" data-a="mh53New" title="" aria-label=""><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>
        <button type="button" class="mh53-x" data-a="mh53Toggle" aria-label="Fermer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></header>
      <div class="mh53-b" aria-live="polite"></div>
      <div class="mh53-f"></div>
    </section></div>`);
}

function mhPaint() {
  const root = $('#mh53'); if (!root) return;
  const p = root.querySelector('.mh53-p'), b = root.querySelector('.mh53-b'), f = root.querySelector('.mh53-f');
  root.querySelector('.mh53-sub').textContent = mhT('Votre assistant intelligent · IA', 'Your smart assistant · AI');
  const nb = root.querySelector('[data-a="mh53New"]'); nb.title = nb.ariaLabel = mhT('Nouvelle conversation', 'New conversation');
  p.hidden = !MH.open; root.classList.toggle('open', MH.open);
  if (!MH.open) return;
  if (MH.view === 'help') { b.innerHTML = mhHelpForm(); b.scrollTop = 0; f.innerHTML = `<button type="button" class="btn s ghost" data-a="mh53Back">${mhT('← Revenir à la discussion', '← Back to chat')}</button>`; return; }
  const msgs = [{ r: 'a', t: mhWelcome() }, ...MHS.msgs];
  b.innerHTML = msgs.map(m => `<div class="mh53-m ${m.r === 'u' ? 'u' : m.r === 'e' ? 'e' : 'a'}">${m.r === 'u' ? `<p>${esc(m.t)}</p>` : mhRich(m.t)}</div>`).join('')
    + (MH.busy ? `<div class="mh53-m a mh53-dots" aria-label="${mhT('MOHTRA AI écrit', 'MOHTRA AI is typing')}"><i></i><i></i><i></i></div>` : '')
    + (!MHS.msgs.length && !MH.busy ? `<div class="mh53-sg">${mhSuggest().map(s => `<button type="button" data-a="mh53Ask" data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : '');
  if (!f.querySelector('form')) f.innerHTML = `<form class="mh53-in" data-f="mh53Send"><textarea name="m" rows="1" maxlength="800" placeholder="${mhT('Écrivez votre question…', 'Type your question…')}" aria-label="${mhT('Votre question', 'Your question')}"></textarea><button class="mh53-go" aria-label="${mhT('Envoyer', 'Send')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg></button></form>
    <div class="mh53-ft"><button type="button" class="mh53-hb" data-a="mh53Help">${typeof ic === 'function' && ICONS.headset ? ic('headset') : ''} ${mhT('Parler à un conseiller', 'Talk to an advisor')}</button><small>${mhT('IA : ne partagez jamais mot de passe, code PIN ou code reçu par SMS.', 'AI: never share your password, PIN or SMS code.')}</small></div>`;
  const ta = f.querySelector('textarea'); if (ta) { ta.disabled = MH.busy; f.querySelector('.mh53-go').disabled = MH.busy; }
  b.scrollTop = b.scrollHeight;
}

function mhHelpForm() {
  const done = MH.helpDone;
  if (done) return `<div class="mh53-m a">${done}</div>`;
  const guest = !ME;
  return `<form class="stack mh53-hf" data-f="mh53Handoff">
    <h3 style="margin:0">${mhT('Parler à un conseiller', 'Talk to an advisor')}</h3>
    <p class="sm mut" style="margin:0">${mhT('Un membre de l\'équipe FatiBillets (une vraie personne) lira votre demande et la conversation avec MOHTRA AI.', 'A member of the FatiBillets team (a real person) will read your request and your conversation with MOHTRA AI.')}</p>
    <label class="f">${mhT('Votre demande', 'Your request')}<textarea name="note" required minlength="4" maxlength="2000" rows="3" placeholder="${mhT('Ex. Mon paiement est passé mais je n\'ai pas reçu mon billet.', 'E.g. I paid but did not receive my ticket.')}"></textarea></label>
    ${guest ? `<label class="f">${mhT('Votre nom', 'Your name')}<input name="name" required minlength="2" maxlength="120" autocomplete="name"></label>
    <label class="f">${mhT('Votre e-mail (pour la réponse)', 'Your e-mail (for the reply)')}<input name="email" type="email" required maxlength="160" autocomplete="email"></label>
    <label class="f">${mhT('Téléphone (facultatif)', 'Phone (optional)')}<input name="phone" type="tel" maxlength="40" autocomplete="tel"></label>` : `<p class="xs mut" style="margin:0">${mhT('Vous êtes connecté : un dossier de suivi sera ouvert dans « Assistance ».', 'You are signed in: a support case will be opened in « Assistance ».')}</p>`}
    <button class="btn">${mhT('Envoyer au conseiller', 'Send to an advisor')}</button>
    <p class="xs mut" style="margin:0">${mhT('Ne mettez jamais de mot de passe, code PIN ni numéro de carte.', 'Never include a password, PIN or card number.')}</p></form>`;
}

async function mhCheck(force) {
  if (!READY || !sb) return;
  if (!force && Date.now() - MH.checked < 6e5) return;
  MH.checked = Date.now();
  try { const s = await rpc2('mohtra_status'); MH.on = !!(s && s.enabled); } catch (e) { MH.on = false; }
  mhPlace();
}
function mhPlace() {
  const root = $('#mh53'); if (!root) return;
  const scan = /^#\/scan/.test(location.hash || '');
  root.hidden = !(MH.on || MH.open) || scan;
  const up = [...document.querySelectorAll('.m-cta:not(.hide), .cp-sticky, .gv-sticky')].some(x => x.getClientRects().length > 0 && getComputedStyle(x).display !== 'none' && getComputedStyle(x).visibility !== 'hidden');
  root.classList.toggle('up', up);
}

async function mhAsk(text) {
  text = String(text || '').trim().slice(0, 800);
  if (!text || MH.busy) return;
  MHS.msgs.push({ r: 'u', t: text }); MH.busy = true; mhSave(MHS); mhPaint();
  try {
    const r = await fn('mohtra', { visitor: mhVisitor(), conversation_id: MHS.conv, message: text, lang: mhEN() ? 'en' : 'fr', page: (location.hash || '#/').slice(0, 100) });
    if (r && r.conversation_id) { if (r.conversation_id !== MHS.conv) MHS.sent = false; MHS.conv = r.conversation_id; }
    MHS.msgs.push({ r: 'a', t: (r && r.reply) || mhT('Désolé, je n\'ai pas de réponse.', 'Sorry, I have no answer.') });
  } catch (e) {
    MHS.msgs.push({ r: 'e', t: (e && e.message && !/paiement/.test(e.message) ? e.message : mhT('MOHTRA AI est momentanément indisponible. Réessayez dans un instant ou parlez à un conseiller.', 'MOHTRA AI is temporarily unavailable. Try again shortly or talk to an advisor.')) });
    if (/pause|configuré|limite du mois/i.test((e && e.message) || '')) { MH.checked = 0; }
  }
  MH.busy = false; mhSave(MHS); mhPaint();
  const ta = $('#mh53 textarea'); if (ta && matchMedia('(min-width:721px)').matches) ta.focus();
}

Object.assign(A, {
  mh53Toggle() { MH.open = !MH.open; if (MH.open) MH.view = MH.view === 'help' && MH.helpDone ? 'chat' : MH.view; mhPaint(); mhPlace(); if (MH.open) { const ta = $('#mh53 textarea'); if (ta && matchMedia('(min-width:721px)').matches) ta.focus(); } },
  mh53Ask(el) { mhAsk(el.dataset.q); },
  mh53New() { if (MH.busy) return; MHS = { conv: null, msgs: [], sent: false }; mhSave(MHS); MH.view = 'chat'; MH.helpDone = null; mhPaint(); },
  mh53Help() { MH.view = 'help'; MH.helpDone = null; mhPaint(); },
  mh53Back() { MH.view = 'chat'; MH.helpDone = null; const f = $('#mh53 .mh53-f'); if (f) f.innerHTML = ''; mhPaint(); },
});
F.mh53Send = async (f, form) => { const t = (f.get('m') || '').trim(); if (!t) return; form.reset(); await mhAsk(t); };
F.mh53Handoff = async f => {
  const r = await rpc2('mohtra_handoff', { p_conversation: MHS.sent ? null : MHS.conv, p_visitor: mhVisitor(), p_note: (f.get('note') || '').trim(),
    p_name: (f.get('name') || '').trim() || null, p_email: (f.get('email') || '').trim() || null, p_phone: (f.get('phone') || '').trim() || null });
  MHS.sent = true; mhSave(MHS);
  MH.helpDone = r && r.kind === 'ticket'
    ? mhRich(mhT(`Votre demande est transmise. **Dossier ${r.number}**. Un conseiller vous répondra ici : [Assistance](#/assistance). Vous recevrez une notification.`, `Your request has been sent. **Case ${r.number}**. An advisor will reply here: [Assistance](#/assistance). You will get a notification.`))
    : mhRich(mhT('Votre message est transmis à l\'équipe FatiBillets. Un conseiller vous répondra par e-mail.', 'Your message has been sent to the FatiBillets team. An advisor will reply by e-mail.'));
  mhPaint();
};

// Entrée = envoyer (Maj+Entrée = nouvelle ligne) ; la zone de saisie grandit avec le texte.
document.addEventListener('keydown', e => {
  const ta = e.target; if (!ta || !ta.closest || !ta.closest('.mh53-in')) return;
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ta.form.requestSubmit(); }
});
document.addEventListener('input', e => { const ta = e.target; if (ta && ta.closest && ta.closest('.mh53-in')) { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; } });
// Sur téléphone, un lien de la réponse ferme la fenêtre pour montrer la page.
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-mhlink]'); if (a && matchMedia('(max-width:720px)').matches) { MH.open = false; mhPaint(); } });
addEventListener('hashchange', () => setTimeout(mhPlace, 50));
setInterval(() => { if (!document.hidden) mhPlace(); }, 800);
document.addEventListener('visibilitychange', () => { if (!document.hidden) mhCheck(); });

const _boot53 = boot;
boot = async function () {
  const r = await _boot53();
  try { mhDom(); mhPaint(); setTimeout(() => mhCheck(true), 1500); } catch (e) { /* l'assistant ne doit jamais gêner le site */ }
  return r;
};

/* =====================================================================
   ADMINISTRATION > MOHTRA AI
   ===================================================================== */
if (!ADMIN_TABS.some(t => t[0] === 'mohtra')) ADMIN_TABS.push(['mohtra', 'MOHTRA AI']);
TAB_PERM.mohtra = 'reclamations'; ADM_ICON.mohtra = 'spark';
try { const g = ADM_GROUPS.find(x => x[1].includes('assist')); if (g && !g[1].includes('mohtra')) g[1].push('mohtra'); } catch (e) { /* menu par défaut */ }
UI.mh53q = UI.mh53q || '';
const mhUsd = n => '$' + (+n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MH_MODELS = [['claude-opus-5-6', 'Claude Opus 5.6 — le plus intelligent (≈ 4 $ / 20 $ par million de jetons)'], ['claude-sonnet-5-6', 'Claude Sonnet 5.6 — équilibré (≈ 2 $ / 10 $)'], ['claude-haiku-5-5', 'Claude Haiku 5.5 — le moins cher (≈ 0,10 $ / 0,50 $)']];

ADMIN_R.mohtra = async () => {
  const id = (hash49().match(/^#\/admin\/mohtra\/([0-9a-f-]{36})/i) || [])[1];
  let D;
  try { D = await rpc2('admin_mohtra', { p_q: UI.mh53q || null }); }
  catch (e) {
    if (/pas encore activé|function|schema|PGRST202|42883/i.test(e.message || '')) return `<div class="card pad stack"><h2 style="margin:0">MOHTRA AI</h2><div class="note sm">La base <b>v46</b> (supabase/schema_v46.sql) n'est pas encore installée.</div></div>`;
    throw e;
  }
  if (id) {
    const M = await rpc2('admin_mohtra_conv', { p_id: id }), c = (D.conversations || []).find(x => x.id === id) || {};
    return `<div class="stack"><a class="btn s ghost" href="#/admin/mohtra">${ic('chevl')} Toutes les conversations</a>
    <div class="card pad stack"><h2 style="margin:0">Conversation du ${c.created_at ? dtFmt(c.created_at) : '—'}</h2>
      <p class="sm mut" style="margin:0">${[c.user ? 'Client connecté : <b>' + esc(c.user) + '</b>' : 'Visiteur non connecté', c.lang === 'en' ? 'anglais' : 'français', 'coût ' + mhUsd(c.cost_usd), c.escalated ? 'transmise au conseiller' + (c.escalated !== 'MSG' ? ' (dossier ' + esc(c.escalated) + ')' : ' (message de contact)') : ''].filter(Boolean).join(' · ')}</p>
      <div class="mh53-adm">${M.map(m => `<div class="mh53-m ${m.role === 'user' ? 'u' : 'a'}">${m.role === 'user' ? `<p>${esc(m.body)}</p>` : mhRich(m.body)}<small class="xs mut">${hFmt(m.at)}${m.tools && m.tools.length ? ' · données consultées : ' + esc(m.tools.join(', ')) : ''}</small></div>`).join('') || '<p class="mut sm">Aucun message.</p>'}</div></div></div>`;
  }
  const S = D.settings || {}, Mo = D.month || {}, To = D.today || {};
  const pct = +S.monthly_limit_usd > 0 ? Math.min(100, Math.round(100 * (+Mo.cost_usd || 0) / +S.monthly_limit_usd)) : 100;
  const list = (D.conversations || []).map(c => `<a class="mh53-row" href="#/admin/mohtra/${c.id}"><span><b>${esc(c.first || '(sans question)')}</b><small class="xs mut">${dtFmt(c.updated_at)} · ${num(Math.ceil((+c.messages || 0) / 2))} question(s) · ${c.user ? esc(c.user) : 'visiteur'} · ${mhUsd(c.cost_usd)}</small></span>${c.escalated ? badge(['Conseiller', 'blue']) : ''}</a>`).join('');
  return `<div class="stack">
  <div class="kpis"><div class="kpi"><small>État</small><b>${S.enabled ? (pct >= 100 ? 'Limite atteinte' : 'Allumé') : 'Éteint'}</b></div><div class="kpi"><small>Coût du mois</small><b>${mhUsd(Mo.cost_usd)} / ${mhUsd(S.monthly_limit_usd)}</b></div><div class="kpi"><small>Questions ce mois</small><b>${num(Mo.questions || 0)}</b></div><div class="kpi"><small>Conversations ce mois</small><b>${num(Mo.conversations || 0)}</b></div><div class="kpi"><small>Transmises au conseiller</small><b>${num(Mo.escalated || 0)}</b></div><div class="kpi"><small>Aujourd'hui</small><b>${num(To.questions || 0)} · ${mhUsd(To.cost_usd)}</b></div></div>
  <div class="card pad stack"><h2 style="margin:0">Réglages de MOHTRA AI</h2>
    <p class="sm mut" style="margin:0">L'assistant répond avec Claude (Anthropic) à partir des informations publiques du site : événements, billets et places restantes, votes, cagnottes, inscriptions, départs FATI-TRANSPORT, aide. Il ne voit aucune commande ni aucun compte. Quand la limite du mois est atteinte, le bouton disparaît tout seul jusqu'au mois suivant.</p>
    <div class="note sm">La clé Anthropic se met dans <b>Supabase → Edge Functions → Secrets</b> sous le nom <b>ANTHROPIC_API_KEY</b>. Elle n'apparaît jamais sur le site.</div>
    ${D.can_edit ? `<form class="stack" data-f="mh53Save">
      <label class="f" style="flex-direction:row;align-items:center;gap:10px"><input type="checkbox" name="enabled" ${S.enabled ? 'checked' : ''} style="width:auto"> <b>MOHTRA AI allumé</b> <span class="xs mut">(le bouton apparaît sur le site)</span></label>
      <label class="f">Modèle<select name="model">${MH_MODELS.map(([v, l]) => `<option value="${v}" ${S.model === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <div class="g2"><label class="f">Limite de coût par mois (dollars US)<input name="monthly_limit_usd" type="number" min="0" max="5000" step="1" required value="${+S.monthly_limit_usd}"></label>
      <label class="f">Questions par jour et par visiteur<input name="daily_per_visitor" type="number" min="5" max="300" step="1" required value="${+S.daily_per_visitor}"></label></div>
      <label class="f">Motif <span class="xs mut">(obligatoire, gardé dans le journal)</span><input name="reason" required minlength="4" maxlength="300" placeholder="Ex. Lancement, changement de budget…"></label>
      <div class="row"><button class="btn">Enregistrer</button></div></form>`
      : `<p class="sm" style="margin:0">Modèle : <b>${esc(S.model || '')}</b> · limite ${mhUsd(S.monthly_limit_usd)} par mois · ${num(S.daily_per_visitor || 0)} questions par jour et par visiteur. <span class="mut">(Seul l'administrateur général peut modifier.)</span></p>`}
  </div>
  <div class="card pad stack"><div class="row between" style="align-items:end;gap:12px;flex-wrap:wrap"><div><h2 style="margin:0">Conversations</h2><p class="sm mut" style="margin:2px 0 0">Les 100 plus récentes. Les demandes de conseiller arrivent aussi dans « Réclamations ».</p></div>
    <form class="row" data-f="mh53Find" style="gap:6px"><input class="in" name="q" value="${esc(UI.mh53q)}" placeholder="Rechercher un mot" aria-label="Rechercher"><button class="btn s ghost">Rechercher</button></form></div>
    ${list ? `<div class="mh53-list">${list}</div>` : '<p class="mut sm" style="margin:0">Aucune conversation pour l\'instant.</p>'}</div></div>`;
};
F.mh53Save = async f => {
  const reason = (f.get('reason') || '').trim();
  if (reason.length < 4) throw new Error('Indiquez le motif (4 caractères minimum).');
  await rpc2('admin_mohtra_save', { p: { enabled: !!f.get('enabled'), model: f.get('model'), monthly_limit_usd: f.get('monthly_limit_usd'), daily_per_visitor: f.get('daily_per_visitor') }, p_reason: reason });
  toast('Réglages de MOHTRA AI enregistrés.'); MH.checked = 0; mhCheck(true); await render();
};
F.mh53Find = async f => { UI.mh53q = (f.get('q') || '').trim().slice(0, 80); await render(); };

if (typeof EN === 'object') Object.assign(EN, { 'MOHTRA AI': 'MOHTRA AI', 'Parler à un conseiller': 'Talk to an advisor', 'Toutes les conversations': 'All conversations' });

// boot() est désormais appelé par modules54.js.
