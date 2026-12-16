'use strict';
/* FatiBillets — lot 57 : un seul bouton « ⋮ » par ligne à la place de Modifier / Supprimer / Suspendre…
   Les boutons existants sont DÉPLACÉS dans un petit menu juste à côté, sans être recréés : mêmes actions, mêmes
   confirmations, mêmes droits. Le menu reste dans la même case du tableau ou le même formulaire.
   Boutons non concernés : création, formulaires, suivi d'un départ (transporteur), compte personnel.
   Aucune base à installer. Chargé après modules44.js. */

// Une ligne reçoit un menu si elle contient au moins un de ces boutons.
const MN45_TRIG = new Set(['vEdit', 'pEdit', 'del13', 'suspend', 'setStatus', 'deleteUser', 'archive', 'cancelEvent', 'evDel41', 'cEdit', 'candOut', 'candDel',
  'formEdit', 'scEdit', 'scDel', 'posEdit', 'posDel12', 'selEdit', 'selDel', 'sellerActive', 'venueEdit', 'ct34Edit', 'lineEdit', 'lineDel', 'vehEdit', 'drvEdit', 'staEdit',
  'agEdit', 'agDel', 'admAgent', 'carStatus', 'pageEdit', 'helpEdit', 'blogEdit']);
// Boutons qui restent à leur place : « Enregistrer le rôle » valide la liste déroulante de la même ligne.
const MN45_KEEP = new Set(['setRole']);
const MN45_POP = typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype;
let MN45_N = 0;

function mn45Trigger(el) {
  if (el.matches('a')) return !!el.closest('td, .ev-item');
  if (!MN45_TRIG.has(el.dataset.a)) return false;
  const id = el.dataset.id || el.dataset.v;
  return !!id && id !== 'new'; // « Créer… » et « Annuler » d'un formulaire ne sont pas des lignes
}
const mn45Item = el => (el.matches('button[data-a]') && !MN45_KEEP.has(el.dataset.a)) || el.matches('a.btn[href], a.gv-btn[href]');
const mn45Danger = el => el.matches('.danger, .red17, .ev41-del') || /^(del13|deleteUser|evDel41|candDel|scDel|posDel12|selDel|lineDel|agDel)$/.test(el.dataset.a || '');

function mn45Build(box) {
  const items = [];
  [...box.children].forEach(x => {
    if (x.matches('details.gvc-more')) { items.push(...x.querySelectorAll('button[data-a], a[href]')); x.remove(); }
    else if (mn45Item(x)) items.push(x);
  });
  if (!items.length) return;
  const id = 'mn45-' + (++MN45_N), btn = document.createElement('button'), pan = document.createElement('div');
  btn.type = 'button'; btn.className = 'mn45-b'; btn.setAttribute('aria-label', 'Actions'); btn.title = 'Actions';
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';
  pan.id = id; pan.className = 'mn45-p';
  [...items.filter(x => !mn45Danger(x)), ...items.filter(mn45Danger)].forEach(x => { x.classList.toggle('mn45-d', mn45Danger(x)); x.classList.remove('btn', 's', 'ghost', 'danger', 'ok', 'gv-btn', 'o', 'red17'); pan.appendChild(x); });
  if (MN45_POP) { pan.setAttribute('popover', 'auto'); btn.setAttribute('popovertarget', id); }
  else { pan.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
  box.append(btn, pan); box.classList.add('mn45-box');
}
function mn45Scan() {
  const app = document.getElementById('app'); if (!app) return;
  const boxes = new Set();
  app.querySelectorAll('button[data-a], a[href^="#/org/modifier/"]').forEach(el => {
    if (el.closest('.mn45-p') || !mn45Trigger(el)) return;
    const more = el.closest('details.gvc-more'); boxes.add(more ? more.parentElement : el.parentElement);
  });
  boxes.forEach(b => { try { mn45Build(b); } catch (e) { console.error('menu actions', e); } });
}

// Place le menu sous le bouton (au-dessus s'il manque de place), toujours dans l'écran.
function mn45Place(pan) {
  const btn = document.querySelector(`[popovertarget="${pan.id}"]`); if (!btn) return;
  const b = btn.getBoundingClientRect(), w = pan.offsetWidth, h = pan.offsetHeight, m = 8;
  const below = b.bottom + 4 + h <= innerHeight - m, top = below ? b.bottom + 4 : b.top - 4 - h;
  pan.style.left = Math.max(m, Math.min(b.right - w, innerWidth - w - m)) + 'px';
  pan.style.top = Math.max(m, Math.min(top, innerHeight - h - m)) + 'px';
}
const mn45Close = () => document.querySelectorAll(MN45_POP ? '.mn45-p:popover-open' : '.mn45-p:not([hidden])').forEach(p => {
  if (MN45_POP) p.hidePopover(); else { p.hidden = true; if (p.previousElementSibling) p.previousElementSibling.setAttribute('aria-expanded', 'false'); }
});
if (MN45_POP) {
  document.addEventListener('beforetoggle', e => { if (e.newState === 'open' && e.target.matches && e.target.matches('.mn45-p')) e.target.style.visibility = 'hidden'; }, true);
  document.addEventListener('toggle', e => { if (e.newState === 'open' && e.target.matches && e.target.matches('.mn45-p')) { mn45Place(e.target); e.target.style.visibility = ''; } }, true);
  document.addEventListener('scroll', e => { if (!(e.target.closest && e.target.closest('.mn45-p'))) mn45Close(); }, { passive: true, capture: true });
  addEventListener('resize', mn45Close);
}
document.addEventListener('click', e => {
  const t = e.target.closest ? e.target : null; if (!t) return;
  if (t.closest('.mn45-p button, .mn45-p a')) return mn45Close();
  if (MN45_POP) return;
  const b = t.closest('.mn45-b'), p = b && b.nextElementSibling, open = p && p.hidden;
  mn45Close(); if (open) { p.hidden = false; b.setAttribute('aria-expanded', 'true'); }
});

// Appliqué avant chaque affichage : on ne voit jamais les anciens boutons passer.
{
  const app = document.getElementById('app');
  if (app) new MutationObserver(mn45Scan).observe(app, { childList: true, subtree: true });
}

// boot() est désormais appelé par modules46.js.
