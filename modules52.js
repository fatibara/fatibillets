'use strict';
/* FatiBillets — lot 65 (ancien lot 56) : page Transport plus rapide.
   Avant : 3 demandes l'une après l'autre (départs du jour → prochains départs → prochains départs vers la destination).
   Maintenant : les prochains départs et les compagnies partent en même temps que la recherche du jour, et la liste
   « prochains départs vers la destination » est tirée de la liste déjà reçue quand elle est complète.
   Mêmes filtres, même ordre, même résultat. Aucune base à installer. Chargé après modules51.js. */

// Compagnies : une seule demande à la fois (avant, deux appels simultanés faisaient deux demandes).
const _trCarriers45 = trCarriers;
let TRC45 = null;
trCarriers = async function () {
  if (TR15.carriers && Date.now() - TR15.at < 3e5) return TR15.carriers;
  if (!TRC45) TRC45 = _trCarriers45().finally(() => { TRC45 = null; });
  return TRC45;
};

// Prochains départs : réponse lancée en avance réutilisée (10 s max, une seule fois).
const _trUpcoming45 = trUpcoming;
const TRU45 = {};
const tru45Key = (from, to, limit) => JSON.stringify([String(from || '').trim().toLowerCase(), String(to || '').trim().toLowerCase(), limit]);
function tru45Start(from, to, limit) {
  const k = tru45Key(from, to, limit);
  if (!TRU45[k] || Date.now() - TRU45[k].at > 1e4) TRU45[k] = { at: Date.now(), p: _trUpcoming45(from, to, limit), list: null };
  return TRU45[k];
}
trUpcoming = async function (from, to, limit = 12) {
  try {
    const k = tru45Key(from, to, limit), e = TRU45[k];
    if (e && Date.now() - e.at <= 1e4) { delete TRU45[k]; const L = await e.p; TRU45['last'] = { at: Date.now(), from, limit, L }; return L; }
    // « Vers la destination » : tiré de la liste des départs de la même ville, si elle est complète.
    const last = TRU45['last'], dest = String(to || '').trim();
    // Sans destination : même demande avec une limite plus petite → les premiers départs de la liste déjà reçue.
    if (!dest && last && Date.now() - last.at <= 1e4 && limit <= last.limit && String(last.from || '').trim().toLowerCase() === String(from || '').trim().toLowerCase() && Array.isArray(last.L)) return last.L.slice(0, limit);
    if (dest && !/[%_\\]/.test(dest) && last && Date.now() - last.at <= 1e4 && String(last.from || '').trim().toLowerCase() === String(from || '').trim().toLowerCase() && Array.isArray(last.L) && last.L.length < last.limit) {
      const d = dest.toLowerCase();
      return last.L.filter(t => String(t.to_city || '').toLowerCase() === d).slice(0, limit);
    }
  } catch (x) { /* demande normale ci-dessous */ }
  return _trUpcoming45(from, to, limit);
};

const _tr45 = VIEWS.transport;
VIEWS.transport = async (...args) => {
  try {
    const T = UI.tr;
    if (T && !T.pick) { trCarriers().catch(() => {}); tru45Start(T.step === 'ret' ? T.to : T.from, '', 40); }
  } catch (e) { /* rien lancé en avance : la page fait ses demandes normales */ }
  return _tr45(...args);
};

// boot() est désormais appelé par modules53.js.