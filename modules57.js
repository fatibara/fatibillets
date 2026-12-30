'use strict';
/* FatiBillets — lot 70 : Espace organisateur > Finances : les frais d'inscription (candidatures) payés en ligne
   apparaissent dans le solde, avec la commission « Candidatures » retenue (base v49, org_balance).
   Sans la base v49, la page reste exactement comme avant. Chargé après modules56.js. */

const _fin57 = ORG_R.finances;
ORG_R.finances = async (...a) => {
  const h = await _fin57(...a);
  try {
    const b = (await extras()).balance || {};
    if (b.applications === undefined) return h; // base v49 pas encore installée
    const ra = b.rates && b.rates.applications != null ? ` (frais ${(+b.rates.applications * 100).toLocaleString(LOC())} %)` : '';
    const kpi = `<div class="kpi"><small>Inscriptions${ra}</small><b>${money(b.applications || 0)}</b></div>`;
    return h.replace(/(<div class="kpi"><small>Cagnottes<\/small><b>[^<]*<\/b><\/div>)/, `$1${kpi}`)
      .replace('Les ventes au guichet et les paiements reçus directement par vous n\'y figurent pas.',
        'Il comprend les billets, votes, cagnottes et frais d\'inscription payés en ligne. Les ventes au guichet et les paiements reçus directement par vous n\'y figurent pas.');
  } catch (e) { return h; }
};

boot();
