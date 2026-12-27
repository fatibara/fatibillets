// FatiBillets — aperçu des liens partagés (WhatsApp, Facebook, Telegram, X…), version Cloudflare Workers (fichier principal du Worker « fatibillets », voir wrangler.jsonc).
// Même logique que api/apercu.js (Vercel). Ne tourne QUE sur les adresses listées dans wrangler.jsonc (run_worker_first) :
// /api/apercu et les liens courts (/e/…, /vote/…, /cagnotte/…). Tout le reste du site est servi directement.
const SITE = 'https://fatibillet.com';
const API = 'https://kifqplrxzpwjynpbmpfb.supabase.co';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpZnFwbHJ4enB3anlucGJtcGZiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NTk2NTcsImV4cCI6MjExMDIzNTY1N30.TdtH1yJjUsTlDMDogSENGHQ5jQ6LNN_vHIDSYm-karA';

// adresse → type d'élément dans la base (open_link, schema_v42.sql)
const KIND = { e: 'e', vote: 'vote', classement: 'vote', ceremonie: 'vote', candidat: 'vote', cagnotte: 'cagnotte', inscription: 'inscription', lieu: 'lieu', organisateur: 'organisateur', compagnie: 'compagnie' };
const DEF = { title: 'FatiBillet — Billetterie en ligne', desc: 'Réservez vos billets de concerts, festivals et spectacles, votez pour vos candidats et voyagez avec FatiBillet.', img: SITE + '/apercu.png' };
const PAGES = {
  votes: ['Votes et concours — FatiBillet', 'Découvrez les concours en cours et votez pour vos candidats préférés sur FatiBillet.'],
  cagnottes: ['Cagnottes — FatiBillet', 'Soutenez les projets et les causes qui vous tiennent à cœur sur FatiBillet.'],
  inscriptions: ['Inscriptions et candidatures — FatiBillet', 'Déposez votre candidature en ligne sur FatiBillet.'],
  transport: ['Billets de transport — FatiBillet', 'Réservez votre place de bus en ligne et recevez votre billet à QR code.'],
  lieux: ['Lieux et salles — FatiBillet', 'Trouvez une salle ou un espace pour votre événement sur FatiBillet.'],
};

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cut = (s, n) => { const t = String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; };
const pic = (...L) => L.find(u => typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/.test(u));
const day = d => { try { return new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Conakry', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(d)); } catch (e) { return ''; } };

async function call(path, body) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
  try {
    const r = await fetch(API + '/rest/v1/' + path, { method: body ? 'POST' : 'GET', signal: ctl.signal, headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    return r.ok ? await r.json() : null;
  } catch (e) { return null; } finally { clearTimeout(t); }
}
const one = async (table, cols, id) => { const r = await call(`${table}?select=${encodeURIComponent(cols)}&id=eq.${id}&limit=1`); return Array.isArray(r) ? r[0] : null; };

// Titre, texte et photo d'un élément ; null s'il n'existe pas ou n'est pas public.
async function info(kind, id, sub) {
  if (kind === 'e') {
    const [x, D] = await Promise.all([one('events', 'name,slogan,description,image_url,city,venue,cancelled', id), call(`event_dates?select=starts_at&event_id=eq.${id}&order=starts_at.asc`)]); if (!x) return null;
    const L = Array.isArray(D) ? D : [], d = L.find(k => new Date(k.starts_at) > Date.now()) || L[L.length - 1];
    const w = [d && day(d.starts_at), [x.venue, x.city].filter(Boolean).join(', ')].filter(Boolean).join(' · ');
    return { title: x.name + (x.cancelled ? ' — Événement annulé' : ' — Billets'), desc: [w, cut(x.slogan || x.description, 120) || 'Réservez vos billets en ligne.'].filter(Boolean).join(' — '), img: pic(x.image_url) };
  }
  if (KIND[kind] === 'vote') {
    const c = await one('vote_campaigns', 'name,short_desc,description,image_url,banner_url,logo_url,ends_at', id); if (!c) return null;
    const over = c.ends_at && new Date(c.ends_at) < Date.now(), img = pic(c.banner_url, c.image_url, c.logo_url), txt = cut(c.short_desc || c.description, 150);
    if (kind === 'candidat' && sub) {
      const k = await one('vote_candidates', 'name,photo_url,bio,city,profession,campaign_id,withdrawn', sub);
      if (k && k.campaign_id === id) return { title: (over || k.withdrawn ? k.name : 'Votez pour ' + k.name) + ' — ' + c.name, desc: [[k.profession, k.city].filter(Boolean).join(' · '), cut(k.bio, 120) || (over ? 'Découvrez le résultat du concours.' : 'Soutenez ce candidat : chaque vote compte.')].filter(Boolean).join(' — '), img: pic(k.photo_url) || img };
    }
    if (kind === 'classement') return { title: 'Classement — ' + c.name, desc: txt || 'Suivez le classement des candidats en direct.', img };
    if (kind === 'ceremonie') return { title: 'Cérémonie — ' + c.name, desc: txt || 'Suivez la cérémonie et les résultats.', img };
    return { title: (over ? 'Résultats du vote — ' : 'Votez — ') + c.name, desc: txt || (over ? 'Découvrez les résultats du concours.' : 'Découvrez les candidats et votez pour votre préféré.'), img };
  }
  if (kind === 'cagnotte') { const x = await one('pots', 'name,description,image_url', id); return x && { title: 'Cagnotte — ' + x.name, desc: cut(x.description, 160) || 'Participez à cette cagnotte.', img: pic(x.image_url) }; }
  if (kind === 'inscription') { const x = await one('forms', 'title,description,page', id); return x && { title: 'Inscription — ' + x.title, desc: cut(x.description, 160) || 'Déposez votre candidature en ligne.', img: pic(x.page && x.page.cover_url) }; }
  if (kind === 'lieu') { const x = await one('venues', 'name,description,city,image_url', id); return x && { title: x.name + (x.city ? ' — ' + x.city : ''), desc: cut(x.description, 160) || 'Découvrez ce lieu sur FatiBillet.', img: pic(x.image_url) }; }
  if (kind === 'organisateur') { const x = await call('rpc/organizer_public', { p_id: id }); return x && x.name ? { title: x.name + ' — Organisateur', desc: cut(x.about, 160) || 'Tous ses événements et concours sur FatiBillet.', img: pic(x.cover, x.logo) } : null; }
  if (kind === 'compagnie') { const x = await one('carriers', 'name,description,logo_url', id); return x && { title: x.name + ' — Transport', desc: cut(x.description, 160) || 'Horaires et réservation des billets en ligne.', img: pic(x.logo_url) }; }
  return null;
}

const LINK = /^\/((?:e|vote|classement|ceremonie|candidat|cagnotte|inscription|lieu|organisateur|compagnie)\/[^/]+(?:\/[^/]+)?)\/?$/;

async function apercu(context) {
  const u = new URL(context.request.url);
  let asked = null;
  if (u.pathname === '/api/apercu' || u.pathname === '/api/apercu/') asked = u.searchParams.get('p') || '';
  else { const m = LINK.exec(u.pathname); if (m) asked = m[1]; }
  if (asked === null) return context.next();
  // Le site vérifie que cette fonction est bien en ligne avant de partager des liens courts.
  if (asked === 'ok') return new Response('apercu-ok', { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  const P = asked.split('/').map(s => { try { return decodeURIComponent(s); } catch (e) { return s; } }).map(s => s.trim().toLowerCase().replace(/[^a-z0-9-]/g, '')).filter(Boolean).slice(0, 3);
  const [kind, a, b] = P, known = Object.prototype.hasOwnProperty.call(KIND, kind || ''), list = Object.prototype.hasOwnProperty.call(PAGES, kind || '');
  let m = null;
  try {
    if (known && a) { const r = await call('rpc/open_link', { p_kind: KIND[kind], p_slug: a, p_sub: kind === 'candidat' ? b || null : null }); if (r && r.id) m = await info(kind, r.id, r.sub); }
    else if (list) m = { title: PAGES[kind][0], desc: PAGES[kind][1] };
  } catch (e) { m = null; }
  const M = { title: (m && m.title) || DEF.title, desc: (m && m.desc) || DEF.desc, img: (m && m.img) || DEF.img };
  const path = known && a ? P.join('/') : list ? kind : '', page = '/' + (path ? '#/' + path : ''), url = SITE + '/' + (list && !a ? '?p=' + kind : path);
  const tag = (k, v, n = 'property') => `<meta ${n}="${k}" content="${esc(v)}">`;
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(M.title)}</title>
${tag('description', M.desc, 'name')}
${tag('og:site_name', 'FatiBillet')}
${tag('og:type', 'website')}
${tag('og:locale', 'fr_FR')}
${tag('og:title', M.title)}
${tag('og:description', M.desc)}
${tag('og:url', url)}
${tag('og:image', M.img)}
${tag('og:image:alt', M.title)}
${tag('twitter:card', 'summary_large_image', 'name')}
${tag('twitter:title', M.title, 'name')}
${tag('twitter:description', M.desc, 'name')}
${tag('twitter:image', M.img, 'name')}
<script>location.replace(${JSON.stringify(page)});</script>
</head><body style="font-family:sans-serif;text-align:center;padding:60px 20px"><p>Ouverture de FatiBillet…</p><p><a href="${esc(page)}">${esc(M.title)}</a></p></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': m ? 'public, max-age=300' : 'public, max-age=30' } });
}
export default {
  async fetch(request, env) {
    const u = new URL(request.url);
    // « /index.html » servi directement (la copie hors connexion du service worker en a besoin).
    if (u.pathname === '/index.html') { u.pathname = '/'; return env.ASSETS.fetch(new Request(u.toString(), request)); }
    return apercu({ request, next: () => env.ASSETS.fetch(request) });
  },
};