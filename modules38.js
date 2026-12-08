/* FatiBillets — lot 48 : l'administration crée ses propres votes, cagnottes et inscriptions.
   L'administrateur (ou l'administrateur secondaire qui a la permission « Votes et cagnottes »)
   utilise exactement les mêmes écrans que les organisateurs, limités à ces trois activités.
   La base (schema_v32.sql) n'ouvre que les fonctions de ces activités. */

const ACT48 = ['concours', 'votes', 'candidats', 'recettes', 'pagevote', 'cagdash', 'cagnottes', 'cagcontrib', 'pagepot', 'inscriptions'];
const act48 = () => !!ME && ME.status === 'actif' && (ME.role === 'admin' || (ME.role === 'admin_secondaire' && (ME.permissions || []).includes('activites')));
const act48Mode = () => act48() && role() !== 'organisateur';

// Menu de l'espace organisateur réduit aux activités, avec retour vers la Direction.
function act48Shell(tab, body) {
  const t = document.createElement('template'); t.innerHTML = orgShell(tab, body);
  const s = t.content.querySelector('#orgShell'); if (!s) return t.innerHTML;
  s.querySelectorAll('.os-nav a').forEach(a => { const k = (a.getAttribute('href') || '').replace(/^#\/org\/?/, ''); if (!ACT48.includes(k)) a.remove(); });
  s.querySelectorAll('.os-nav .os-g').forEach(g => { if (!g.querySelector('a')) g.remove(); });
  const nw = s.querySelector('.os-new'); if (nw) { nw.setAttribute('href', '#/admin/creer'); nw.setAttribute('title', 'Retour à la Direction'); nw.innerHTML = `${ic('chevl')}<span>Retour à la Direction</span>`; }
  const sm = s.querySelector('.os-n small'); if (sm) sm.textContent = 'Activités FATIGLOBAL';
  const nm = s.querySelector('.os-n b'); if (nm && !ME.org_name) nm.textContent = 'FATIGLOBAL';
  s.querySelectorAll('.os-foot a').forEach(a => a.remove());
  return t.innerHTML;
}

const _vOrg48 = vOrg;
vOrg = async function (tab = '') {
  if (!act48Mode()) return _vOrg48.apply(this, arguments);
  if (!ACT48.includes(tab)) { location.hash = '#/admin/creer'; return ''; }
  const inner = String(await ORG_R[tab]()).replace(/>ESPACE ORGANISATEUR</g, '>ESPACE FATIGLOBAL<');
  return act48Shell(tab, head('Activités FATIGLOBAL', 'Vos concours de votes, cagnottes et formulaires d\'inscription. Vous ne gérez que ce que vous avez créé.') + inner);
};

// Nom d'organisateur affiché par défaut : FATIGLOBAL (rpc et rpc2 passent tous deux par sb.rpc).
const ORGNAME48 = ['save_campaign', 'create_campaign', 'save_pot', 'create_pot', 'create_form', 'save_form_meta'];
const _sbrpc48 = sb.rpc.bind(sb);
sb.rpc = function (name, args, o) {
  if (act48Mode() && ORGNAME48.includes(name) && args && args.p && typeof args.p === 'object' && !String(args.p.org_name || '').trim())
    args = { ...args, p: { ...args.p, org_name: ME.org_name || 'FATIGLOBAL' } };
  return _sbrpc48(name, args, o);
};

// Direction : rubrique « Créer une activité ».
ADMIN_TABS.push(['creer', 'Créer votes, cagnottes, inscriptions']); TAB_PERM.creer = 'activites';
try { const g = ADM_GROUPS.find(x => x[1].includes('activites')); if (g && !g[1].includes('creer')) g[1].splice(g[1].indexOf('activites'), 0, 'creer'); } catch (e) { /* menu par défaut */ }
ADMIN_R.creer = async () => {
  const card = (href, icon, t, d, b) => `<a class="card pad stack ac48-c" href="${href}"><span class="ac48-i">${ic(icon)}</span><h3 style="margin:0">${t}</h3><p class="sm mut" style="margin:0">${d}</p><span class="btn s">${b}</span></a>`;
  return `<div class="stack"><div class="card pad"><h2 style="margin:0">Créer une activité FATIGLOBAL</h2><p class="sm mut" style="margin:4px 0 0">La Direction peut lancer ses propres concours, cagnottes et inscriptions, avec les mêmes outils que les organisateurs. Les activités des organisateurs ne changent pas : elles restent dans « Tous les votes » et « Votes et cagnottes ».</p></div>
  <div class="ac48-g">${card('#/org/votes', 'vote', 'Concours de votes', 'Créez un concours, ajoutez les candidats, suivez les votes et les recettes.', 'Ouvrir les concours')}
  ${card('#/org/cagnottes', 'heart', 'Cagnottes', 'Collectez des contributions pour une cause ou un projet.', 'Ouvrir les cagnottes')}
  ${card('#/org/inscriptions', 'form', 'Inscriptions', 'Formulaires de candidature ou d\'inscription, avec ou sans frais.', 'Ouvrir les inscriptions')}</div></div>`;
};
if (typeof EN === 'object') Object.assign(EN, { 'Activités FATIGLOBAL': 'FATIGLOBAL activities', 'Retour à la Direction': 'Back to management', 'Créer votes, cagnottes, inscriptions': 'Create votes, pots, registrations' });

// boot() est désormais appelé par modules39.js.
