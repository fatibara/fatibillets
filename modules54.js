'use strict';
/* FatiBillets — lot 68 : MESSAGES GLOBAUX de l'administration.
   1. Bandeau en haut du site : les messages en cours pour la personne qui regarde (visiteur, client, organisateur,
      transporteur). Chaque message peut être fermé (gardé fermé sur cet appareil). Il disparaît tout seul à la fin
      de sa durée ou quand l'administration l'arrête.
   2. Administration > Messages globaux : écrire un message, choisir le public, la durée, l'importance, un lien,
      et l'envoyer aussi dans la cloche des comptes visés. Liste des messages avec bouton « Arrêter ».
   Base : supabase/schema_v47.sql. Sans la base v47, rien ne s'affiche et le site marche comme avant.
   Chargé après modules53.js. */

/* ---------- 1. BANDEAU ---------- */
const AN54 = { list: [], who: undefined, at: 0 };
const AN54_KEY = 'ann54-closed';
const an54Closed = () => { try { const v = JSON.parse(localStorage.getItem(AN54_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const an54Link = u => (typeof u === 'string' && /^(#\/|https:\/\/)[^\s<>"']*$/.test(u)) ? u : '';
const AN54_LV = { info: ['Information', 'b54-info'], important: ['Important', 'b54-imp'], urgent: ['Urgent', 'b54-urg'] };

function an54Dom() {
  let el = document.getElementById('ann54');
  if (!el) { el = document.createElement('div'); el.id = 'ann54'; el.className = 'ann54'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Messages de FatiBillet'); const h = document.querySelector('header.top'); if (h) h.insertAdjacentElement('afterend', el); else document.body.prepend(el); }
  return el;
}
function an54Paint() {
  const el = an54Dom(), shut = an54Closed();
  const L = (/^#\/scan/.test(location.hash) ? [] : AN54.list.filter(a => a && a.id && !shut.includes(a.id))).slice(0, 3);
  el.hidden = !L.length;
  el.innerHTML = L.map(a => {
    const lv = AN54_LV[a.level] || AN54_LV.info, url = an54Link(a.link), ext = /^https:/.test(url);
    return `<div class="ann54-i ${lv[1]}"><div class="wrap ann54-in"><span class="ann54-ic" aria-hidden="true">${ic('bell')}</span>
      <div class="ann54-t"><b>${esc(a.title)}</b><span>${esc(a.body)}</span>${url ? ` <a href="${esc(url)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${ext ? 'En savoir plus' : 'Voir'} →</a>` : ''}</div>
      <button type="button" class="ann54-x" data-a="ann54Close" data-id="${esc(a.id)}" aria-label="Fermer ce message" title="Fermer">×</button></div></div>`;
  }).join('');
}
async function an54Load(force) {
  const who = (typeof ME !== 'undefined' && ME && ME.id) || null;
  if (!force && who === AN54.who && Date.now() - AN54.at < 5 * 60e3) return an54Paint();
  AN54.who = who; AN54.at = Date.now();
  try { const r = await sb.rpc('active_announcements'); AN54.list = !r.error && Array.isArray(r.data) ? r.data : []; }
  catch (e) { AN54.list = []; } // base v47 absente ou réseau coupé : pas de bandeau
  an54Paint();
}
A.ann54Close = el => {
  const id = el.dataset.id; if (!id) return;
  const shut = an54Closed().filter(x => x !== id).concat(id).slice(-60);
  try { localStorage.setItem(AN54_KEY, JSON.stringify(shut)); } catch (e) { /* stockage bloqué : fermé jusqu'au rechargement */ AN54.list = AN54.list.filter(a => a.id !== id); }
  an54Paint();
};
const _render54 = render;
render = async function () {
  const r = await _render54.apply(this, arguments);
  try { an54Load(false); } catch (e) { /* le bandeau ne doit jamais gêner le site */ }
  return r;
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) an54Load(false); });

/* ---------- 2. ADMINISTRATION > MESSAGES GLOBAUX ---------- */
if (!ADMIN_TABS.some(t => t[0] === 'annonces')) ADMIN_TABS.push(['annonces', 'Messages globaux']);
TAB_PERM.annonces = 'assistance'; ADM_ICON.annonces = 'bell';
try { const g = ADM_GROUPS.find(x => x[1].includes('assist')); if (g && !g[1].includes('annonces')) g[1].push('annonces'); } catch (e) { /* menu par défaut */ }

const AN54_AUD = [['public', 'Tous les visiteurs du site', 'Toute personne qui ouvre le site, même sans compte'], ['client', 'Clients', 'Comptes clients'], ['organisateur', 'Organisateurs', 'Comptes organisateurs'], ['transporteur', 'Transporteurs', 'Comptes transporteurs']];
const AN54_DUR = [[1, '1 heure'], [3, '3 heures'], [6, '6 heures'], [12, '12 heures'], [24, '1 jour'], [48, '2 jours'], [72, '3 jours'], [168, '7 jours'], [336, '14 jours'], [720, '30 jours'], [0, "Jusqu'à une date précise…"]];
const an54Aud = a => (a || []).map(x => (AN54_AUD.find(y => y[0] === x) || [x, x])[1]).join(', ');
const AN54_ST = { en_cours: ['Affiché', 'green'], termine: ['Terminé', 'gray'], arrete: ['Arrêté', 'red'] };

ADMIN_R.annonces = async () => {
  let L;
  try { L = await rpc2('admin_announcements'); }
  catch (e) {
    if (/pas encore activé|function|schema|PGRST202|42883/i.test(e.message || '')) return `<div class="card pad stack"><h2 style="margin:0">Messages globaux</h2><div class="note sm">La base <b>v47</b> (supabase/schema_v47.sql) n'est pas encore installée.</div></div>`;
    throw e;
  }
  const live = L.filter(a => a.state === 'en_cours').length;
  const rows = L.map(a => `<div class="ann54-row"><div class="stack" style="gap:4px;min-width:0">
      <div class="row" style="gap:6px;flex-wrap:wrap">${badge(AN54_ST[a.state] || [a.state, 'gray'])}${badge([(AN54_LV[a.level] || AN54_LV.info)[0], a.level === 'urgent' ? 'red' : a.level === 'important' ? 'orange' : 'blue'])}<b>${esc(a.title)}</b></div>
      <p class="sm" style="margin:0;white-space:pre-wrap">${esc(a.body)}</p>
      <small class="xs mut">Pour : ${esc(an54Aud(a.audience))} · du ${dtFmt(a.starts_at)} au ${dtFmt(a.stopped_at || a.ends_at)}${a.notified ? ' · cloche : ' + num(a.notified) + ' compte(s)' : ''}${a.by ? ' · par ' + esc(a.by) : ''}${a.link ? ' · lien : ' + esc(a.link) : ''}</small></div>
      ${a.state === 'en_cours' ? `<button type="button" class="btn s ghost" data-a="ann54Stop" data-id="${esc(a.id)}">Arrêter</button>` : ''}</div>`).join('');
  return `<div class="stack">
  <div class="kpis"><div class="kpi"><small>Affichés en ce moment</small><b>${num(live)}</b></div><div class="kpi"><small>Envoyés (60 derniers)</small><b>${num(L.length)}</b></div></div>
  <div class="card pad stack"><h2 style="margin:0">Envoyer un message</h2>
    <p class="sm mut" style="margin:0">Le message s'affiche en bandeau en haut du site pour le public choisi, pendant la durée choisie. Chaque personne peut le fermer. Vous pouvez l'arrêter à tout moment.</p>
    <form class="stack" data-f="ann54Send">
      <label class="f">Titre<input name="title" required minlength="3" maxlength="120" placeholder="Ex. Maintenance ce soir"></label>
      <label class="f">Message<textarea name="body" required minlength="3" maxlength="1000" rows="3" placeholder="Ex. Le site sera indisponible entre 22 h et 23 h. Merci de votre compréhension."></textarea></label>
      <fieldset class="f ann54-aud"><legend>Pour qui ?</legend>${AN54_AUD.map(([v, l, d]) => `<label class="ann54-ck"><input type="checkbox" name="aud" value="${v}"> <span><b>${esc(l)}</b><small class="xs mut">${esc(d)}</small></span></label>`).join('')}</fieldset>
      <div class="g2"><label class="f">Durée d'affichage<select name="dur" data-i="ann54Dur">${AN54_DUR.map(([h, l]) => `<option value="${h}" ${h === 24 ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
        <label class="f">Importance<select name="level"><option value="info">Information (bleu)</option><option value="important">Important (orange)</option><option value="urgent">Urgent (rouge)</option></select></label></div>
      <label class="f" id="ann54Until" hidden>Afficher jusqu'au<input name="until" type="datetime-local"></label>
      <label class="f">Lien <span class="xs mut">(facultatif : une page du site comme #/votes, ou une adresse https://…)</span><input name="link" maxlength="300" placeholder="#/votes"></label>
      <label class="ann54-ck"><input type="checkbox" name="bell" checked> <span><b>Envoyer aussi dans la cloche</b><small class="xs mut">Une notification pour chaque compte visé (les visiteurs sans compte ne voient que le bandeau).</small></span></label>
      <div class="row"><button class="btn">Envoyer le message</button></div>
    </form></div>
  <div class="card pad stack"><h2 style="margin:0">Messages envoyés</h2>${rows ? `<div class="ann54-list">${rows}</div>` : '<p class="mut sm" style="margin:0">Aucun message pour l\'instant.</p>'}</div></div>`;
};
I.ann54Dur = v => { const u = document.getElementById('ann54Until'); if (u) { u.hidden = v !== '0'; const i = u.querySelector('input'); if (i) i.required = v === '0'; } };
F.ann54Send = async (f, form) => {
  const aud = f.getAll('aud'), title = (f.get('title') || '').trim(), body = (f.get('body') || '').trim(), link = (f.get('link') || '').trim();
  if (!aud.length) throw new Error('Cochez au moins un public (« Pour qui ? »).');
  if (link && !an54Link(link)) throw new Error('Lien : commencez par #/ (page du site) ou https://');
  let hours = +f.get('dur');
  if (!hours) {
    const t = new Date(f.get('until') || '').getTime();
    if (!t || t <= Date.now()) throw new Error('Choisissez une date de fin dans le futur.');
    hours = Math.ceil((t - Date.now()) / 36e5);
  }
  if (hours > 2160) throw new Error('Durée maximale : 90 jours.');
  const r = await rpc2('admin_announce', { p: { title, body, level: f.get('level'), audience: aud, hours, link: link || null, bell: !!f.get('bell') } });
  toast('Message envoyé' + (r && r.notified ? ' (cloche : ' + num(r.notified) + ' compte(s))' : '') + '.');
  if (form) form.reset();
  await an54Load(true); await render();
};
A.ann54Stop = el => askReason('Arrêter ce message', async reason => {
  await rpc2('admin_announce_stop', { p_id: el.dataset.id, p_reason: reason });
  toast('Message arrêté : il n\'est plus affiché.'); await an54Load(true); await render();
});

if (typeof EN === 'object') Object.assign(EN, { 'Messages globaux': 'Global messages', 'Fermer ce message': 'Close this message' });

// boot() est désormais appelé par modules55.js.
