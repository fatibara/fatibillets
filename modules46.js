'use strict';
/* FatiBillets — lot 58 : liens de partage lisibles.
   Avant : fatibillet.com/#/e/e7e618aa-13d9-4afb-… — maintenant : fatibillet.com/#/e/la-couronne-d-afrique
   - Boutons « Lien », « Partager », « Copier », WhatsApp et adresses affichées : le lien long est remplacé par le lien lisible.
   - À l'ouverture d'un lien lisible, la base (v42) redonne l'identifiant, puis la page s'ouvre exactement comme avant.
   - Les anciens liens restent valables. Sans la base v42 : liens longs, comme avant. Chargé après modules45.js. */

const LK46_T = { e: 'e', vote: 'vote', classement: 'vote', ceremonie: 'vote', candidat: 'vote', cagnotte: 'cagnotte', inscription: 'inscription', lieu: 'lieu', organisateur: 'organisateur', compagnie: 'compagnie' };
const LK46_U = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', LK46_ID = new RegExp('^' + LK46_U + '$', 'i');
const LK46_KINDS = Object.keys(LK46_T).join('|');
const lk46Esc = s => s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
const LK46_BASE = location.host + location.pathname;
const LK46_RAW = new RegExp('(' + lk46Esc(LK46_BASE) + ')#/(' + LK46_KINDS + ')/(' + LK46_U + ')(?:/(' + LK46_U + '))?(?![0-9a-f-])', 'gi');
const LK46_ENC = new RegExp('(' + lk46Esc(encodeURIComponent(LK46_BASE)) + ')%23%2F(' + LK46_KINDS + ')%2F(' + LK46_U + ')(?:%2F(' + LK46_U + '))?(?![0-9a-f-])', 'gi');
const LK46 = new Map(); // "e:identifiant" → nom lisible
let LK46_OFF = false;   // base v42 absente

// Éléments cités dans un texte : [type, identifiant]
function lk46Find(txt, set) {
  for (const re of [LK46_RAW, LK46_ENC]) { re.lastIndex = 0; let m; while ((m = re.exec(txt))) { set.add(LK46_T[m[2].toLowerCase()] + ':' + m[3].toLowerCase()); if (m[2].toLowerCase() === 'candidat' && m[4]) set.add('candidat:' + m[4].toLowerCase()); } }
}
function lk46Nice(txt) {
  const one = (sep, hash) => (all, base, kind, id, sub) => {
    const k = kind.toLowerCase(), a = LK46.get(LK46_T[k] + ':' + id.toLowerCase()); if (!a) return all;
    let s = ''; if (sub) { s = k === 'candidat' ? LK46.get('candidat:' + sub.toLowerCase()) : sub; if (!s) return all; }
    return base + hash + sep + kind + sep + a + (s ? sep + s : '');
  };
  return String(txt).replace(LK46_RAW, one('/', '#')).replace(LK46_ENC, one('%2F', '%23'));
}
async function lk46Load(keys) {
  const L = [...keys].filter(k => !LK46.has(k)); if (!L.length || LK46_OFF || !READY) return;
  for (let i = 0; i < L.length; i += 150) {
    const part = L.slice(i, i + 150), r = await sb.rpc('share_links', { p: part.map(k => ({ k: k.slice(0, k.indexOf(':')), id: k.slice(k.indexOf(':') + 1) })) });
    if (r.error) { if (/PGRST202|42883/.test(r.error.code || '')) LK46_OFF = true; return; }
    part.forEach(k => LK46.set(k, (r.data && typeof r.data[k] === 'string' && r.data[k]) || null));
  }
}
// Lien lisible d'une adresse, sans faire attendre plus de 1,5 s (sinon le lien long, toujours valable).
async function lk46Url(url) {
  const s = new Set(); lk46Find(url, s);
  if ([...s].some(k => !LK46.has(k))) { try { await Promise.race([lk46Load(s), new Promise(r => setTimeout(r, 1500))]); } catch (e) { /* lien long */ } }
  return lk46Nice(url);
}

/* ---------- liens déjà présents dans la page ---------- */
const LK46_ATTR = ['data-url', 'data-v', 'href'];
function lk46Spots() {
  const app = document.getElementById('app'), out = []; if (!app) return out;
  const sel = LK46_ATTR.flatMap(a => [`[${a}*="${LK46_BASE}#/"]`, `[${a}*="${encodeURIComponent(LK46_BASE)}%23"]`]).join(',');
  app.querySelectorAll(sel).forEach(el => LK46_ATTR.forEach(a => { const v = el.getAttribute(a); if (v) out.push([v, n => el.setAttribute(a, n)]); }));
  app.querySelectorAll('input[readonly]').forEach(el => { if (el.value.includes(LK46_BASE + '#/')) out.push([el.value, n => { el.value = n; }]); });
  const w = document.createTreeWalker(app, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const t = w.currentNode; if (t.nodeValue.includes(LK46_BASE + '#/') && !t.parentElement.closest('textarea, script, style')) out.push([t.nodeValue, n => { t.nodeValue = n; }]); }
  return out;
}
let LK46_TM = 0;
async function lk46Scan() {
  try {
    const s = new Set(); lk46Spots().forEach(([v]) => lk46Find(v, s));
    if (/^#\/e\//.test(location.hash)) lk46Find(LK46_BASE + location.hash, s); // bouton « Partager » de la page d'un événement
    if (!s.size) return;
    await lk46Load(s);
    lk46Spots().forEach(([v, set]) => { const n = lk46Nice(v); if (n !== v) set(n); }); // relu : la page a pu changer entre-temps
  } catch (e) { /* liens longs, toujours valables */ }
}
{
  const app = document.getElementById('app');
  if (app) new MutationObserver(() => { clearTimeout(LK46_TM); LK46_TM = setTimeout(lk46Scan, 200); }).observe(app, { childList: true, subtree: true });
}
const _shareLink46 = A.shareLink;
A.shareLink = async el => { const u = el.dataset.url || '', n = await lk46Url(u); if (n !== u) el.dataset.url = n; return _shareLink46(el); };
A.share = async el => {
  const url = await lk46Url(location.origin + location.pathname + location.hash);
  try { if (navigator.share) await navigator.share({ title: el.dataset.title, url }); else { await navigator.clipboard.writeText(url); toast('Lien copié.'); } } catch (e) { /* partage annulé */ }
};

/* ---------- ouverture d'un lien lisible ---------- */
async function lk46Open() {
  const h = location.hash, m = new RegExp('^#/(' + LK46_KINDS + ')/([^/?#]+)(?:/([^/?#]+))?').exec(h); if (!m || !READY) return true;
  const clean = s => { let x = s || ''; try { x = decodeURIComponent(x); } catch (e) { /* tel quel */ } return x.trim().toLowerCase().replace(/[^a-z0-9]+$/, ''); };
  const kind = m[1], a = clean(m[2]), b = clean(m[3]), sub = kind === 'candidat' && b;
  if (LK46_ID.test(a) && (!sub || LK46_ID.test(b))) return true;
  const app = document.getElementById('app'); app.innerHTML = '<div class="wrap sec"><div class="empty">Chargement…</div></div>';
  const ask = () => sb.rpc('open_link', { p_kind: LK46_T[kind], p_slug: a, p_sub: sub || null });
  let r = await ask(); if (r.error && !r.error.code) r = await ask(); // coupure réseau : un deuxième essai
  if (location.hash !== h) return false; // le visiteur est déjà parti ailleurs : sa page s'affiche
  const d = r.data; if (r.error || !d || !d.id) return true; // page « introuvable » habituelle
  const rest = sub ? (d.sub ? '/' + d.sub : '') : m[3] ? '/' + m[3] : '';
  history.replaceState(history.state, '', location.pathname + location.search + '#/' + kind + '/' + d.id + rest);
  return true;
}
const _render46 = render;
render = async function () {
  let go = true; try { go = await lk46Open(); } catch (e) { /* affichage normal */ }
  return go ? _render46.apply(this, arguments) : undefined;
};

// boot() est désormais appelé par modules47.js.
