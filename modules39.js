/* FatiBillets — lot 49 : chargement plus rapide.
   1. Toute image envoyée (affiche, photo de candidat, bannière…) est réduite dans le navigateur avant l'envoi :
      1600 px maximum, format WebP (ou JPEG). Une affiche de 2,4 Mo passe à ~150 Ko, sans perte visible.
   2. Direction → « Optimiser les images » : allège les images déjà en ligne. Chaque image est recompressée,
      envoyée sous un nouveau nom, puis l'ancienne adresse est remplacée. L'ancien fichier n'est PAS supprimé. */

const IMG39_MAX = 1600, IMG39_Q = 0.82, IMG39_MIN = 250 * 1024;
let IMG39_WEBP = null;
function img39Webp() { if (IMG39_WEBP === null) { try { IMG39_WEBP = document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp'); } catch (e) { IMG39_WEBP = false; } } return IMG39_WEBP; }

// Réduit une image (Blob/File). Renvoie le fichier d'origine si la réduction n'apporte rien ou échoue.
async function img39Compress(file, force) {
  if (!file || !file.size || !/^image\/(jpeg|png|webp)$/.test(file.type || '')) return file;
  if (!force && file.size < IMG39_MIN) return file;
  let bmp = null; try { bmp = await createImageBitmap(file); } catch (e) { return file; }
  const s = Math.min(1, IMG39_MAX / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * s)), h = Math.max(1, Math.round(bmp.height * s));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), type = img39Webp() ? 'image/webp' : 'image/jpeg';
  if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); } // JPEG sans transparence : fond blanc
  g.drawImage(bmp, 0, 0, w, h); if (bmp.close) bmp.close();
  const blob = await new Promise(r => c.toBlob(r, type, IMG39_Q));
  if (!blob || blob.size >= file.size * 0.9) return file;
  return new File([blob], 'image.' + (type === 'image/webp' ? 'webp' : 'jpg'), { type });
}

// Même envoi qu'avant (modules2.js), avec réduction préalable et mise en cache longue (le nom du fichier est unique).
uploadImage = async function (file) {
  if (!file || !file.size) return null;
  file = await img39Compress(file);
  if (file.size > 3 * 1024 * 1024) throw new Error('Une image dépasse 3 Mo.');
  const path = ME.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ({ 'image/png': 'png', 'image/webp': 'webp' }[file.type] || 'jpg');
  const r = await sb.storage.from('affiches').upload(path, file, { contentType: file.type, cacheControl: '31536000' });
  if (r.error) throw new Error('Envoi d\'image impossible : ' + r.error.message);
  return sb.storage.from('affiches').getPublicUrl(path).data.publicUrl;
};

/* ---------- Direction : optimiser les images déjà en ligne ---------- */
const IMG39_FIELDS = [['events', 'image_url', 'Affiche', r => r.name], ['vote_campaigns', 'image_url', 'Image du concours', r => r.name], ['vote_campaigns', 'banner_url', 'Bannière du concours', r => r.name],
  ['vote_campaigns', 'logo_url', 'Logo du concours', r => r.name], ['pots', 'image_url', 'Image de la cagnotte', r => r.name], ['vote_candidates', 'photo_url', 'Photo de candidat', r => r.name]];
const img39Ours = u => typeof u === 'string' && u.includes('/storage/v1/object/public/affiches/');
async function img39Scan() {
  const L = [];
  for (const [table, field, kind, label] of IMG39_FIELDS) {
    let R = []; try { R = await q(sb.from(table).select(`id,name,${field}`).not(field, 'is', null).limit(1000)); } catch (e) { continue; }
    R.filter(r => img39Ours(r[field])).forEach(r => L.push({ table, field, kind, id: r.id, name: label(r) || '', url: r[field], size: null }));
  }
  // Tailles lues 6 par 6 (en-têtes seulement, rien n'est téléchargé).
  for (let i = 0; i < L.length; i += 6) {
    await Promise.all(L.slice(i, i + 6).map(async x => { try { const h = await fetch(x.url, { method: 'HEAD', cache: 'no-store' }); x.size = +h.headers.get('content-length') || 0; } catch (e) { x.size = 0; } }));
    const b = $('#img39Prog'); if (b) b.textContent = `Analyse : ${Math.min(i + 6, L.length)} / ${L.length} image(s)…`;
  }
  return L;
}
const kb39 = n => n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' Mo' : Math.round(n / 1024) + ' Ko';

ADMIN_TABS.push(['images', 'Optimiser les images']); TAB_PERM.images = '__admin';
try { const g = ADM_GROUPS.find(x => x[1].includes('parametres')); if (g && !g[1].includes('images')) g[1].push('images'); } catch (e) { /* menu par défaut */ }
ADMIN_R.images = async () => {
  const L = UI.img39;
  if (!L) return `<div class="card pad stack"><h2 style="margin:0">Optimiser les images</h2>
    <p class="sm mut" style="margin:0">Les grosses images ralentissent le site, surtout sur mobile. Cet outil cherche les affiches, bannières et photos de plus de ${kb39(IMG39_MIN)}, puis les allège (1600 px, WebP) sans perte visible.</p>
    <p class="xs mut" style="margin:0">Sécurité : chaque image allégée est enregistrée sous un nouveau nom ; l'ancien fichier n'est jamais supprimé. Les nouvelles images envoyées sont maintenant allégées automatiquement.</p>
    <div><button class="btn" data-a="img39Scan">Analyser les images</button></div><p class="sm" id="img39Prog"></p></div>`;
  const big = L.filter(x => x.size >= IMG39_MIN).sort((a, b) => b.size - a.size), tot = L.reduce((a, x) => a + x.size, 0), totBig = big.reduce((a, x) => a + x.size, 0);
  return `<div class="stack"><div class="kpis"><div class="kpi"><small>Images analysées</small><b>${num(L.length)}</b></div><div class="kpi"><small>Poids total</small><b>${kb39(tot)}</b></div><div class="kpi hot"><small>Trop lourdes</small><b>${num(big.length)} · ${kb39(totBig)}</b></div></div>
  <div class="card pad stack"><div class="row between"><h2 style="margin:0">Images à alléger</h2>${big.length ? `<button class="btn" data-a="img39Run">Alléger les ${big.length} image(s)</button>` : ''}</div><p class="sm" id="img39Prog"></p>
  ${big.length ? `<div class="tw"><table><tr><th>Type</th><th>Nom</th><th class="n">Poids</th><th>État</th></tr>${big.map((x, i) => `<tr><td class="sm">${esc(x.kind)}</td><td><b>${esc(x.name)}</b></td><td class="n">${kb39(x.size)}</td><td class="sm" id="img39-${i}">${x.done ? esc(x.done) : '—'}</td></tr>`).join('')}</table></div>` : '<p class="mut sm">Toutes les images sont déjà légères. 👍</p>'}
  <div><button class="btn s ghost" data-a="img39Reset">Analyser à nouveau</button></div></div></div>`;
};
Object.assign(A, {
  async img39Scan(el) { el.disabled = true; try { UI.img39 = await img39Scan(); } catch (e) { toast(e.message); } await render(); },
  img39Reset() { UI.img39 = null; render(); },
  async img39Run(el) {
    const big = (UI.img39 || []).filter(x => x.size >= IMG39_MIN && !x.ok).sort((a, b) => b.size - a.size);
    if (!big.length || !confirm(`Alléger ${big.length} image(s) ? Les anciens fichiers sont conservés.`)) return;
    el.disabled = true; let ok = 0, saved = 0;
    for (let i = 0; i < big.length; i++) {
      const x = big[i], cell = $('#img39-' + i), prog = $('#img39Prog'), set = t => { x.done = t; if (cell) cell.textContent = t; };
      if (prog) prog.textContent = `Image ${i + 1} / ${big.length}…`;
      try {
        const res = await fetch(x.url, { cache: 'no-store' }); if (!res.ok) throw new Error('lecture impossible');
        const src = await res.blob(), small = await img39Compress(new File([src], 'x', { type: src.type || 'image/jpeg' }), true);
        if (small.size >= src.size * 0.9) { set('Déjà optimisée'); x.ok = true; continue; }
        const url = await uploadImage(small);
        const done = await rpc2('admin_replace_image', { p_table: x.table, p_field: x.field, p_id: x.id, p_old: x.url, p_new: url });
        if (!done) { set('Modifiée entre-temps : ignorée'); continue; }
        saved += src.size - small.size; ok++; x.ok = true; x.url = url; x.size = small.size; set(`✓ ${kb39(src.size)} → ${kb39(small.size)}`);
      } catch (e) { set('Erreur : ' + e.message); }
    }
    DATA = null; toast(`${ok} image(s) allégée(s) · ${kb39(saved)} économisés.`);
    const prog = $('#img39Prog'); if (prog) prog.textContent = `Terminé : ${ok} image(s) allégée(s), ${kb39(saved)} économisés.`;
  },
});
/* ---------- Listes de villes : demandées dès l'ouverture, en même temps que les événements ---------- */
// Avant, elles attendaient la fin du premier chargement. Une seule demande à la fois (pas de doublon).
if (typeof citiesLoad === 'function') { const _cl39 = citiesLoad; let p39 = null; citiesLoad = function () { if (CITIES) return Promise.resolve(CITIES); return p39 || (p39 = _cl39().finally(() => { p39 = null; })); }; }
if (typeof trCities === 'function') { const _tc39 = trCities; let t39 = null; trCities = function () { if (TR_CITIES) return Promise.resolve(TR_CITIES); return t39 || (t39 = _tc39().finally(() => { t39 = null; })); }; }
try { citiesLoad(); trCities(); } catch (e) { /* préchargement facultatif */ }

if (typeof EN === 'object') Object.assign(EN, { 'Optimiser les images': 'Optimize images', 'Chargement de FatiBillets…': 'Loading FatiBillets…' });

// boot() est désormais appelé par modules40.js.